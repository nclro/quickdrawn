import { clamp, distance, type Point, type Size } from '../geometry';
import type { Stretch } from './stretches';

/**
 * The panels of a wall, found in its image. On a plan, each flat panel is of one even shade, edged
 * with a thin line, and dotted with holes: a panel is the area of one shade around a place, once the
 * holes and the edges are taken away. Two panels of the same shade side by side, that only an edge
 * parts, make one: of the same shade, they lean alike.
 */

/** The image the panels are looked for in: the crop of the upright image, in red, green, blue and alpha. */
export interface PanelImage {
  rgba: Uint8ClampedArray;
  width: number;
  height: number;
  /** Where it is in the upright image: an upright point p is at (p - origin) × scale in it. */
  origin: Point;
  scale: number;
}

/** The panel of each pixel of a panel image. */
export interface PanelMap {
  width: number;
  height: number;
  origin: Point;
  scale: number;
  /** Row by row, from 1: each area of one shade gets its number, a panel or a speck. */
  areaOfPixel: Int32Array;
  /** The size of each area, in pixels, by its number. */
  areaSizes: number[];
}

/**
 * The panels are looked for in an image of about this many pixels at most: they are large, and the
 * time it takes grows with the size of the image.
 */
const MAX_PANEL_IMAGE_PIXELS = 400_000;
/**
 * The holes of the panels, their edges and the small marks drawn on them are this wide at most, in
 * pixels of the panel image: a median of this width takes them away, and leaves larger shapes as they are.
 */
const SMOOTHING_WIDTH = 7;
/**
 * The pixels of an area differ from the one it was started from by this much at most, as the sum
 * of their differences of red, green and blue (from 0 to 765). The shades of the panels of a plan
 * differ by 20 at least, those of one panel by 5 at most.
 */
const SHADE_TOLERANCE = 12;
/** A panel is at least as large as this share of a square of the side of a spacing: smaller, it is a speck. */
const MIN_PANEL_AREA_SPACINGS = 0.5;
/** A stretch is on the panel that covers this share of it at least; else it is on none. */
const MIN_STRETCH_SHARE = 1 / 3;
const RGBA_CHANNELS = 4;
const RGB_CHANNELS = 3;

/** How much smaller than the upright image the panels are looked for in, for a crop of this size. */
export function panelScale(crop: Size): number {
  return Math.min(1, Math.sqrt(MAX_PANEL_IMAGE_PIXELS / (crop.width * crop.height)));
}

export function panelMap({ rgba, width, height, origin, scale }: PanelImage): PanelMap {
  const shades = smoothed(rgba, width, height);
  const areaOfPixel = new Int32Array(width * height);
  // The area 0 is none: the areas are numbered from 1.
  const areaSizes = [0];
  const waiting = new Int32Array(width * height);
  for (let start = 0; start < width * height; start++) {
    if (areaOfPixel[start] !== 0) continue;
    const area = areaSizes.length;
    const red = shades[start * RGB_CHANNELS]!;
    const green = shades[start * RGB_CHANNELS + 1]!;
    const blue = shades[start * RGB_CHANNELS + 2]!;
    const isAlike = (pixel: number) =>
      Math.abs(shades[pixel * RGB_CHANNELS]! - red) + Math.abs(shades[pixel * RGB_CHANNELS + 1]! - green) + Math.abs(shades[pixel * RGB_CHANNELS + 2]! - blue) <=
      SHADE_TOLERANCE;
    let size = 0;
    let waitingCount = 0;
    areaOfPixel[start] = area;
    waiting[waitingCount++] = start;
    const reach = (neighbour: number) => {
      if (areaOfPixel[neighbour] !== 0 || !isAlike(neighbour)) return;
      areaOfPixel[neighbour] = area;
      waiting[waitingCount++] = neighbour;
    };
    while (waitingCount > 0) {
      const pixel = waiting[--waitingCount]!;
      size++;
      const x = pixel % width;
      if (x > 0) reach(pixel - 1);
      if (x < width - 1) reach(pixel + 1);
      if (pixel >= width) reach(pixel - width);
      if (pixel < width * (height - 1)) reach(pixel + width);
    }
    areaSizes.push(size);
  }
  return { width, height, origin, scale, areaOfPixel, areaSizes };
}

/**
 * The panel of each stretch, by its key: the panel that covers most of it, if it covers enough;
 * null for a stretch on none.
 * @param spacing The scale of the wall, in pixels of the upright image: a panel is large next to it.
 */
export function panelsOfStretches(map: PanelMap, stretches: Stretch[], spacing: number): Map<string, number | null> {
  const minSize = minPanelSize(map, spacing);
  return new Map(stretches.map((stretch) => [stretch.key, panelUnder(map, stretch, minSize)]));
}

/**
 * The panel at a place of the upright image: null on a speck, or outside the image.
 * @param spacing The scale of the wall, in pixels of the upright image: a panel is large next to it.
 */
export function panelAt(map: PanelMap, place: Point, spacing: number): number | null {
  return panelAtPlace(map, inMap(map, place), minPanelSize(map, spacing));
}

/** The size of the smallest panel, in pixels of the panel map: an area smaller is a speck. */
function minPanelSize(map: PanelMap, spacing: number): number {
  return MIN_PANEL_AREA_SPACINGS * (spacing * map.scale) ** 2;
}

function panelUnder(map: PanelMap, { from, to }: Stretch, minSize: number): number | null {
  const start = inMap(map, from);
  const end = inMap(map, to);
  const samples = Math.ceil(distance(start, end)) + 1;
  const counts = new Map<number, number>();
  for (let index = 0; index < samples; index++) {
    const share = samples === 1 ? 0 : index / (samples - 1);
    const panel = panelAtPlace(map, { x: start.x + (end.x - start.x) * share, y: start.y + (end.y - start.y) * share }, minSize);
    if (panel !== null) counts.set(panel, (counts.get(panel) ?? 0) + 1);
  }
  const [panel, count] = [...counts].reduce((most, entry) => (entry[1] > most[1] ? entry : most), [0, 0]);
  return count >= MIN_STRETCH_SHARE * samples ? panel : null;
}

/** The panel at a place of the map: null on a speck, or outside the map. */
function panelAtPlace(map: PanelMap, { x, y }: Point, minSize: number): number | null {
  // A pixel covers the square from its corner to the next: a place is in the pixel below it.
  const [column, row] = [Math.floor(x), Math.floor(y)];
  if (column < 0 || row < 0 || column >= map.width || row >= map.height) return null;
  const area = map.areaOfPixel[row * map.width + column]!;
  return map.areaSizes[area]! >= minSize ? area : null;
}

function inMap({ origin, scale }: PanelMap, upright: Point): Point {
  return { x: (upright.x - origin.x) * scale, y: (upright.y - origin.y) * scale };
}

/** Red, green and blue, each through a median along the rows then along the columns: what is narrower than SMOOTHING_WIDTH goes. */
function smoothed(rgba: Uint8ClampedArray, width: number, height: number): Uint8Array {
  const pixels = width * height;
  const shades = new Uint8Array(pixels * RGB_CHANNELS);
  for (let pixel = 0; pixel < pixels; pixel++) {
    for (let channel = 0; channel < RGB_CHANNELS; channel++) shades[pixel * RGB_CHANNELS + channel] = rgba[pixel * RGBA_CHANNELS + channel]!;
  }
  const alongRows = medianAlong(shades, width, height, RGB_CHANNELS, RGB_CHANNELS * width);
  return medianAlong(alongRows, height, width, RGB_CHANNELS * width, RGB_CHANNELS);
}

/**
 * Each value made the median of SMOOTHING_WIDTH values along one way of the image, its own in the
 * middle; near the edges, the values at the edge stand for those beyond.
 * @param length How many pixels each run of the image has, along the way of the median.
 * @param runs How many runs: the rows, or the columns.
 * @param step From one pixel of a run to the next, in values.
 * @param runStep From one run to the next, in values.
 */
function medianAlong(values: Uint8Array, length: number, runs: number, step: number, runStep: number): Uint8Array {
  const result = new Uint8Array(values.length);
  const reach = (SMOOTHING_WIDTH - 1) / 2;
  // The values around the pixel, kept sorted as they slide along: one goes out, one comes in.
  const window = new Uint8Array(SMOOTHING_WIDTH);
  for (let run = 0; run < runs; run++) {
    for (let channel = 0; channel < RGB_CHANNELS; channel++) {
      const first = run * runStep + channel;
      const last = first + (length - 1) * step;
      for (let offset = -reach; offset <= reach; offset++) window[offset + reach] = values[first + clamp(offset, 0, length - 1) * step]!;
      window.sort();
      let outgoing = first - reach * step;
      let incoming = first + (reach + 1) * step;
      for (let at = first; at <= last; at += step) {
        result[at] = window[reach]!;
        replaceSorted(window, values[Math.max(first, outgoing)]!, values[Math.min(last, incoming)]!);
        outgoing += step;
        incoming += step;
      }
    }
  }
  return result;
}

/** Takes a value out of a sorted window, and puts another in, keeping it sorted. */
function replaceSorted(window: Uint8Array, outgoing: number, incoming: number): void {
  // A loop over the few values of the window, rather than indexOf: run for each pixel, it takes a third of the time.
  let index = 0;
  while (window[index] !== outgoing) index++;
  while (index > 0 && window[index - 1]! > incoming) {
    window[index] = window[index - 1]!;
    index--;
  }
  while (index < window.length - 1 && window[index + 1]! < incoming) {
    window[index] = window[index + 1]!;
    index++;
  }
  window[index] = incoming;
}
