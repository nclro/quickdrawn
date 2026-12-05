/**
 * The images of _exemples/, for the tests that measure QuickDrawn on them: a folder kept on this
 * computer only, so that these tests are skipped elsewhere. For each `<name>.examples.json` (the
 * framing and the examples a user would give), `<name>.png` is the image, and `<name>.json` its
 * reference tracing, in the format of the site of the club.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { DEFAULT_SENSITIVITY, compareExample, similarityThreshold, type DetectedPoint, type Example, type PointKind } from '../detection/detection';
import { cutOut, grayFromRgba } from '../detection/grayImage';
import { readPng } from '../detection/readPng';
import { comparableImage } from '../detection/similarity';
import { detectedPoints, exampleBoxes, scaledToArea, workingArea } from '../detection/workingArea';
import { fromUpright, rotationDegrees, type Framing } from '../framing/framing';
import type { Point, Size } from '../geometry';

const EXAMPLES_FOLDER = new URL('../../../_exemples/', import.meta.url);
const SETTINGS_SUFFIX = '.examples.json';
/** Where a PNG file gives the width of its image, then its height. */
const PNG_WIDTH_OFFSET = 16;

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
  const png = readPng(readFileSync(new URL(`${name}.png`, EXAMPLES_FOLDER)));
  const image = { width: png.width, height: png.height };
  const area = workingArea(examples, framing, image);
  if (rotationDegrees(framing) !== 0) throw new Error('Without a canvas, the test only searches an image not turned');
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

/** The points found that the default sensitivity keeps. */
export function keptAtDefaultSensitivity(found: DetectedPoint[]): DetectedPoint[] {
  return found.filter((point) => point.similarity >= similarityThreshold(DEFAULT_SENSITIVITY));
}

/** The quickdraws and the anchors of a tracing of the site, each once. */
export function referencePoints(tracing: SiteTracing): Record<PointKind, Point[]> {
  const anchors: Point[] = [];
  const quickdraws = new Map<string, Point>();
  const addQuickdraws = (points: [number, number][]) => {
    for (const [x, y] of points) quickdraws.set(`${x},${y}`, { x, y });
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
