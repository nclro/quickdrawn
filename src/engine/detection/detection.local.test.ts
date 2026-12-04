/**
 * Measures the detection on the images of _exemples/, a folder kept on this computer only: without
 * it, the test is skipped. For each `<name>.examples.json` (the framing and the examples a user
 * would give), it searches `<name>.png` and compares what it keeps with the reference tracing
 * `<name>.json`, in the format of the site of the club. It counts the quickdraws and anchors found,
 * missed, and found in excess.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fromUpright, rotationDegrees, type Framing } from '../framing/framing';
import { rectangleAround, rectangleContains, type Point } from '../geometry';
import {
  compareExample,
  DEFAULT_SENSITIVITY,
  POINT_KINDS,
  similarityThreshold,
  type DetectedPoint,
  type Example,
  type PointKind,
} from './detection';
import { cutOut, grayFromRgba } from './grayImage';
import { readPng } from './readPng';
import { comparableImage } from './similarity';
import { detectedPoints, exampleBoxes, scaledToArea, workingArea } from './workingArea';

const EXAMPLES_FOLDER = new URL('../../../_exemples/', import.meta.url);
const SETTINGS_SUFFIX = '.examples.json';
/** Comparing a large image to a few examples takes a few seconds. */
const TIMEOUT_MS = 120_000;
/** What the detection must at least find, and at most find in excess, as shares of the reference. */
const MIN_FOUND: Record<PointKind, number> = { quickdraw: 0.9, anchor: 0.7 };
const MAX_EXCESS = 0.1;

interface Settings {
  framing: Framing;
  examples: Example[];
}

/** The tracing of the site: for each line, its anchor then its quickdraws, from the top. */
interface SiteTracing {
  lignes: Record<string, { points: [number, number][]; moulinette: boolean; branches?: { points: [number, number][] }[] }>;
}

const settingsFiles = existsSync(EXAMPLES_FOLDER)
  ? readdirSync(EXAMPLES_FOLDER).filter((fileName) => fileName.endsWith(SETTINGS_SUFFIX))
  : [];

describe.skipIf(settingsFiles.length === 0)('detection on the example images', () => {
  it.each(settingsFiles)('%s', (fileName) => {
    const name = fileName.slice(0, -SETTINGS_SUFFIX.length);
    const { framing, examples }: Settings = JSON.parse(readFileSync(new URL(fileName, EXAMPLES_FOLDER), 'utf-8'));
    const tracing: SiteTracing = JSON.parse(readFileSync(new URL(`${name}.json`, EXAMPLES_FOLDER), 'utf-8'));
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
    const found = detectedPoints(working, compared, area, framing, image);
    const kept = found.filter((point) => point.similarity >= similarityThreshold(DEFAULT_SENSITIVITY));

    const reference = referencePoints(tracing);
    for (const kind of POINT_KINDS) {
      const count = compare(
        kept.filter((point) => point.kind === kind),
        reference[kind],
      );
      console.info(`${name}, ${kind}: ${count.found} found of ${reference[kind].length}, ${count.excess} in excess`);
      expect(count.found).toBeGreaterThanOrEqual(MIN_FOUND[kind] * reference[kind].length);
      expect(count.excess).toBeLessThanOrEqual(MAX_EXCESS * reference[kind].length);
    }
  }, TIMEOUT_MS);
});

function referencePoints(tracing: SiteTracing): Record<PointKind, Point[]> {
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

/** Most alike first, each point found takes the nearest reference point inside its box, if one is left. */
function compare(found: DetectedPoint[], reference: Point[]): { found: number; excess: number } {
  const taken = new Set<Point>();
  let excess = 0;
  for (const point of [...found].sort((first, second) => second.similarity - first.similarity)) {
    const box = rectangleAround(point);
    const inside = reference.filter((candidate) => !taken.has(candidate) && rectangleContains(box, candidate));
    const nearest = inside.sort((first, second) => distance(first, point.centre) - distance(second, point.centre))[0];
    if (nearest) taken.add(nearest);
    else excess++;
  }
  return { found: taken.size, excess };
}

function distance(first: Point, second: Point): number {
  return Math.hypot(first.x - second.x, first.y - second.y);
}
