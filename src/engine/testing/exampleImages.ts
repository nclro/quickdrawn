/**
 * The images of _exemples/, for the tests that measure QuickDrawn on them: a folder kept on this
 * computer only, so that these tests are skipped elsewhere. For each `<name>.examples.json` (the
 * framing and the examples a user would give), `<name>.png` is the image, and `<name>.json` its
 * reference tracing, in the format of the site of the club.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { DEFAULT_SENSITIVITY, compareExample, similarityThreshold, type DetectedPoint, type Example, type PointKind, type ShownPoint } from '../detection/detection';
import { cutOut, grayFromRgba } from '../detection/grayImage';
import { readPng, type RgbaImage } from '../detection/readPng';
import { comparableImage } from '../detection/similarity';
import { detectedPoints, exampleBoxes, scaledToArea, workingArea } from '../detection/workingArea';
import { fromUpright, pixelCrop, rotationDegrees, type Framing } from '../framing/framing';
import { distance, type Point, type Size } from '../geometry';
import { panelScale, type PanelImage } from '../profiles/panels';
import { ROUTES_FORMAT } from '../routes/routeFile';

const EXAMPLES_FOLDER = new URL('../../../_exemples/', import.meta.url);
const SETTINGS_SUFFIX = '.examples.json';
/** Where a PNG file gives the width of its image, then its height. */
const PNG_WIDTH_OFFSET = 16;
/** The size given to the points of a reference, which only has their centres: about that of the examples. */
const REFERENCE_SIZES: Record<PointKind, Size> = { quickdraw: { width: 10, height: 26 }, anchor: { width: 22, height: 28 } };
/** A branch of the reference leaves its line at the point of the line this close to its first point, in pixels: they are written alike. */
const JOIN_TOLERANCE = 2;
const RGBA_CHANNELS = 4;

export interface ExampleSettings {
  framing: Framing;
  examples: Example[];
}

/** A line of the tracing of the site: its anchor, then its quickdraws from the top, and its branches, from their anchor to where they join it. */
export interface SiteLine {
  points: [number, number][];
  disque: [number, number];
  moulinette: boolean;
  branches?: { points: [number, number][] }[];
}

/** The tracing of the site: its lines, by their number. */
export interface SiteTracing {
  lignes: Record<string, SiteLine>;
}

/** The names of the images that have examples and a reference tracing. */
export function exampleImageNames(): string[] {
  return existsSync(EXAMPLES_FOLDER)
    ? readdirSync(EXAMPLES_FOLDER)
        .filter((fileName) => fileName.endsWith(SETTINGS_SUFFIX))
        .map((fileName) => fileName.slice(0, -SETTINGS_SUFFIX.length))
    : [];
}

/** The lists of routes of _exemples/: its JSON files in the format of the routes, by their names. */
export function exampleRouteTexts(): { fileName: string; text: string }[] {
  if (!existsSync(EXAMPLES_FOLDER)) return [];
  return readdirSync(EXAMPLES_FOLDER)
    .filter((fileName) => fileName.endsWith('.json'))
    .map((fileName) => ({ fileName, text: readFileSync(new URL(fileName, EXAMPLES_FOLDER), 'utf-8') }))
    .filter(({ text }) => text.includes(`"${ROUTES_FORMAT}"`));
}

export function exampleSettings(name: string): ExampleSettings {
  return JSON.parse(readFileSync(new URL(`${name}${SETTINGS_SUFFIX}`, EXAMPLES_FOLDER), 'utf-8'));
}

/** The size of the image, read in the header of its PNG file: width and height, on 4 bytes each, from byte 16. */
export function exampleImageSize(name: string): Size {
  const file = readFileSync(new URL(`${name}.png`, EXAMPLES_FOLDER));
  const header = new DataView(file.buffer, file.byteOffset, file.byteLength);
  return { width: header.getUint32(PNG_WIDTH_OFFSET), height: header.getUint32(PNG_WIDTH_OFFSET + 4) };
}

export function referenceTracing(name: string): SiteTracing {
  return JSON.parse(readFileSync(new URL(`${name}.json`, EXAMPLES_FOLDER), 'utf-8'));
}

/** Everything the detection finds in the image that resembles its examples, and the size of the image. */
export function detectOnExampleImage(name: string): { found: DetectedPoint[]; image: Size; settings: ExampleSettings } {
  const settings = exampleSettings(name);
  const { framing, examples } = settings;
  const { png, image } = examplePng(name, framing);
  const area = workingArea(examples, framing, image);
  const corner = fromUpright(area.origin, framing, image);
  const crop = cutOut(grayFromRgba(png.rgba, png.width, png.height), {
    left: corner.x,
    top: corner.y,
    width: area.cropWidth,
    height: area.cropHeight,
  });
  const working = scaledToArea(crop, area);
  const comparable = comparableImage(working);
  const compared = exampleBoxes(examples, area, framing, image).map((example) => compareExample(comparable, example));
  return { found: detectedPoints(working, compared, area, framing, image), image, settings };
}

/** The image of a name, as it is in its file: without a canvas, the tests can only crop an image that the framing does not turn. */
function examplePng(name: string, framing: Framing): { png: RgbaImage; image: Size } {
  if (rotationDegrees(framing) !== 0) throw new Error('Without a canvas, the tests only crop an image not turned');
  const png = readPng(readFileSync(new URL(`${name}.png`, EXAMPLES_FOLDER)));
  return { png, image: { width: png.width, height: png.height } };
}

/** The points found that the default sensitivity keeps. */
export function keptAtDefaultSensitivity(found: DetectedPoint[]): DetectedPoint[] {
  return found.filter((point) => point.similarity >= similarityThreshold(DEFAULT_SENSITIVITY));
}

/** The quickdraws and the anchors of a tracing of the site, each once. */
export function referencePoints(tracing: SiteTracing): Record<PointKind, Point[]> {
  const anchors: Point[] = [];
  const quickdraws = new Map<string, Point>();
  const addQuickdraws = (points: [number, number][]) => {
    for (const [x, y] of points) quickdraws.set(placeKey({ x, y }), { x, y });
  };
  for (const line of Object.values(tracing.lignes)) {
    const [anchor, ...rest] = line.points;
    if (anchor) anchors.push({ x: anchor[0], y: anchor[1] });
    if (!line.moulinette) addQuickdraws(rest);
    for (const branch of line.branches ?? []) {
      const [branchAnchor, ...branchRest] = branch.points;
      if (branchAnchor) anchors.push({ x: branchAnchor[0], y: branchAnchor[1] });
      addQuickdraws(branchRest);
    }
  }
  return { quickdraw: [...quickdraws.values()], anchor: anchors };
}

/** A path of the reference: its points from the bottom up, the anchor last. */
export interface ReferencePath {
  number: string;
  points: Point[];
}

/** A place, as a text that tells it apart from any other: to find places again in maps and sets. */
export function placeKey({ x, y }: Point): string {
  return `${x},${y}`;
}

/** The paths of the reference, from the bottom up: each line, then each of its branches, with the start of the line it leaves. */
export function referencePaths(tracing: SiteTracing): ReferencePath[] {
  return Object.entries(tracing.lignes).flatMap(([number, line]) => {
    const main = line.points.map(([x, y]) => ({ x, y })).reverse();
    const branches = (line.branches ?? []).map(({ points }) => {
      const [join, ...rest] = points.map(([x, y]) => ({ x, y })).reverse();
      const joinIndex = main.findIndex((point) => distance(point, join!) < JOIN_TOLERANCE);
      return { number, points: [...main.slice(0, joinIndex + 1), ...rest] };
    });
    return [{ number, points: main }, ...branches];
  });
}

/** The points of the reference, each once, as the detection would give them. */
export function uniquePoints(paths: ReferencePath[]): ShownPoint[] {
  const points = new Map<string, ShownPoint>();
  for (const { points: pathPoints } of paths) {
    pathPoints.forEach((point, index) => {
      const kind = index === pathPoints.length - 1 ? 'anchor' : 'quickdraw';
      points.set(placeKey(point), { kind, centre: point, size: REFERENCE_SIZES[kind], isDoubtful: false, isDrawn: false });
    });
  }
  return [...points.values()];
}

/** The names of the images that have a reference of the profiles of their lines, `<name>.profiles.json`. */
export function namesWithProfiles(): string[] {
  return exampleImageNames().filter((name) => existsSync(new URL(`${name}.profiles.json`, EXAMPLES_FOLDER)));
}

/** The profiles of each line of the reference, from the bottom up, by the number of the line: as the routes of the site give them. */
export function referenceProfiles(name: string): Record<string, string[]> {
  const reference: { lines: Record<string, string[]> } = JSON.parse(readFileSync(new URL(`${name}.profiles.json`, EXAMPLES_FOLDER), 'utf-8'));
  return reference.lines;
}

/** The crop of the image, made smaller as the panels are looked for in it: each pixel the average of those it covers. */
export function examplePanelImage(name: string): PanelImage {
  const { framing } = exampleSettings(name);
  const { png, image } = examplePng(name, framing);
  const { origin, width, height } = pixelCrop(framing, image);
  const { x: left, y: top } = fromUpright(origin, framing, image);
  const scale = panelScale({ width, height });
  const smallWidth = Math.floor(width * scale);
  const smallHeight = Math.floor(height * scale);
  const rgba = new Uint8ClampedArray(smallWidth * smallHeight * RGBA_CHANNELS);
  for (let row = 0; row < smallHeight; row++) {
    for (let column = 0; column < smallWidth; column++) {
      const sums = [0, 0, 0, 0];
      let count = 0;
      for (let y = Math.floor(row / scale); y < Math.floor((row + 1) / scale); y++) {
        for (let x = Math.floor(column / scale); x < Math.floor((column + 1) / scale); x++) {
          const start = ((top + y) * png.width + left + x) * RGBA_CHANNELS;
          for (let channel = 0; channel < RGBA_CHANNELS; channel++) sums[channel]! += png.rgba[start + channel]!;
          count++;
        }
      }
      sums.forEach((sum, channel) => (rgba[(row * smallWidth + column) * RGBA_CHANNELS + channel] = sum / count));
    }
  }
  return { rgba, width: smallWidth, height: smallHeight, origin, scale };
}
