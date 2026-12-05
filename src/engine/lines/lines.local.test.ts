/**
 * Measures the tracing of the lines on the images of _exemples/ (see testing/exampleImages), against
 * their reference tracing: from the points of the reference, it must find its lines again; from the
 * points of the detection, it counts the links between points that are right, wrong and missed.
 */
import { describe, expect, it } from 'vitest';
import { initialDetectionSettings, shownPoints, type ShownPoint } from '../detection/detection';
import { distance, rectangleAround, rectangleContains, type Point, type Size } from '../geometry';
import { detectOnExampleImage, exampleImageNames, exampleImageSize, exampleSettings, referenceTracing, type SiteTracing } from '../testing/exampleImages';
import { suspectsFound } from './testWalls';
import { tracedWall } from './trace';
import { mainPath, type FramedImage, type Wall } from './wall';

/** Detecting, then tracing, takes a few seconds. */
const TIMEOUT_MS = 120_000;
/** The size given to the points of a reference, which only has their centres: about that of the examples. */
const REFERENCE_SIZES: Record<ShownPoint['kind'], Size> = { quickdraw: { width: 10, height: 26 }, anchor: { width: 22, height: 28 } };
/** What the tracing must at least get right, and at most get wrong, as shares of the links of the reference. */
const MIN_RIGHT_LINKS = 0.9;
const MAX_WRONG_LINKS = 0.05;
/** A branch of the reference leaves its line at the point of the line this close to its first point, in pixels: they are written alike. */
const JOIN_TOLERANCE = 2;

const names = exampleImageNames();

/** A path of the reference: its points from the bottom up, the anchor last. */
interface ReferencePath {
  number: string;
  points: Point[];
}

describe.skipIf(names.length === 0)('tracing of the lines on the example images', () => {
  it.each(names)('%s, from the points of the reference', (name) => {
    const reference = referencePaths(referenceTracing(name));
    const framed = { image: exampleImageSize(name), framing: exampleSettings(name).framing };
    const wall = tracedWall(uniquePoints(reference), framed);
    expect(tracedPaths(wall)).toEqual(reference.map(({ number, points }) => ({ number, points: points.map(key) })).sort(byNumber));
    expect(suspects(wall, framed)).toEqual([]);
  });

  it.each(names)('%s, from the points of the detection', (name) => {
    const { found, image, settings } = detectOnExampleImage(name);
    const shown = shownPoints(found, [], initialDetectionSettings().sensitivity);
    const wall = tracedWall(shown, { image, framing: settings.framing });
    const reference = referencePaths(referenceTracing(name));
    const count = compareLinks(wall, reference);
    const numbers = compareNumbers(wall, reference, count.matched);
    console.info(`${name}: ${count.right} links right of ${count.reference}, ${count.wrong} wrong`);
    console.info(`${name}: ${wall.lines.length} lines, ${numbers.right} numbered right; ${wall.setAside.length} points set aside`);
    console.info(`${name}: suspects ${suspects(wall, { image, framing: settings.framing }).join(', ')}`);
    for (const link of count.wrongLinks) console.info(`  wrong: ${link}`);
    expect(count.right).toBeGreaterThanOrEqual(MIN_RIGHT_LINKS * count.reference);
    expect(count.wrong).toBeLessThanOrEqual(MAX_WRONG_LINKS * count.reference);
    expect(numbers.right).toBeGreaterThanOrEqual(MIN_RIGHT_LINKS * new Set(reference.map(({ number }) => number)).size);
  }, TIMEOUT_MS);
});

/** The places worth a look on a wall, as "number kind". */
function suspects(wall: Wall, framed: FramedImage): string[] {
  return suspectsFound(wall, framed).map(({ kind, lineNumber }) => `${lineNumber} ${kind}`);
}

function key({ x, y }: Point): string {
  return `${x},${y}`;
}

function byNumber(first: { number: string }, second: { number: string }): number {
  return first.number.localeCompare(second.number, 'en', { numeric: true });
}

/** The paths of the reference, from the bottom up: each line, then each of its branches, with the start of the line it leaves. */
function referencePaths(tracing: SiteTracing): ReferencePath[] {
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
function uniquePoints(paths: ReferencePath[]): ShownPoint[] {
  const points = new Map<string, ShownPoint>();
  for (const { points: pathPoints } of paths) {
    pathPoints.forEach((point, index) => {
      const kind = index === pathPoints.length - 1 ? 'anchor' : 'quickdraw';
      points.set(key(point), { kind, centre: point, size: REFERENCE_SIZES[kind], isDoubtful: false, isDrawn: false });
    });
  }
  return [...points.values()];
}

/** The paths of a wall, by the number of their line, as places of the image. */
function tracedPaths(wall: Wall): { number: string; points: string[] }[] {
  const places = new Map(wall.points.map(({ id, centre }) => [id, key(centre)]));
  return wall.lines
    .flatMap((line) => line.paths.map((path) => ({ number: String(line.number), points: path.map((id) => places.get(id)!) })))
    .sort(byNumber);
}

/**
 * The links of the wall (two points next to each other on a path) compared with those of the
 * reference, once each point of the wall is matched with the point of the reference inside its box.
 * A link of the reference is counted only between points found: a point missed leaves its
 * neighbours to be linked to each other.
 */
function compareLinks(
  wall: Wall,
  reference: ReferencePath[],
): { reference: number; right: number; wrong: number; wrongLinks: string[]; matched: Map<number, string> } {
  const referencePoints = [...new Map(reference.flatMap(({ points }) => points.map((point): [string, Point] => [key(point), point]))).values()];
  const matched = new Map<number, string>();
  for (const point of wall.points) {
    const box = rectangleAround(point);
    const inside = referencePoints.filter((candidate) => rectangleContains(box, candidate));
    const nearest = inside.sort((first, second) => distance(first, point.centre) - distance(second, point.centre))[0];
    if (nearest) matched.set(point.id, key(nearest));
  }
  const foundKeys = new Set(matched.values());
  const referenceLinks = new Set(
    reference.flatMap(({ points }) => {
      const found = points.map(key).filter((pointKey) => foundKeys.has(pointKey));
      return found.slice(1).map((upper, index) => `${found[index]} → ${upper}`);
    }),
  );
  const wallLinks = new Set(
    wall.lines.flatMap((line) =>
      line.paths.flatMap((path) => path.slice(1).map((upper, index) => `${matched.get(path[index]!) ?? '?'} → ${matched.get(upper) ?? '?'}`)),
    ),
  );
  const wrongLinks = [...wallLinks].filter((link) => !referenceLinks.has(link));
  return { reference: referenceLinks.size, right: wallLinks.size - wrongLinks.length, wrong: wrongLinks.length, wrongLinks, matched };
}

/** The lines of the wall whose number is that of the line of the reference their main path is mostly made of. */
function compareNumbers(wall: Wall, reference: ReferencePath[], matched: Map<number, string>): { right: number } {
  const numberOfPoint = new Map<string, string>();
  for (const { number, points } of reference) for (const point of points) if (!numberOfPoint.has(key(point))) numberOfPoint.set(key(point), number);
  const right = wall.lines.filter((line) => {
    const numbers = mainPath(line).flatMap((id) => numberOfPoint.get(matched.get(id) ?? '') ?? []);
    const mostOften = numbers.sort((first, second) => numbers.filter((number) => number === second).length - numbers.filter((number) => number === first).length)[0];
    return mostOften === String(line.number);
  });
  return { right: right.length };
}
