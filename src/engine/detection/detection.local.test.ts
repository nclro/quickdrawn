/**
 * Measures the detection on the images of _exemples/ (see testing/exampleImages): it compares the
 * points kept at the default sensitivity with the reference tracing, and counts the quickdraws and
 * anchors found, missed, and found in excess.
 */
import { describe, expect, it } from 'vitest';
import { distance, rectangleAround, rectangleContains, type Point } from '../geometry';
import { exampleImageNames, detectOnExampleImage, keptAtDefaultSensitivity, referencePoints, referenceTracing } from '../testing/exampleImages';
import { POINT_KINDS, type DetectedPoint, type PointKind } from './detection';

/** Comparing a large image to a few examples takes a few seconds. */
const TIMEOUT_MS = 120_000;
/** What the detection must at least find, and at most find in excess, as shares of the reference. */
const MIN_FOUND: Record<PointKind, number> = { quickdraw: 0.9, anchor: 0.7 };
const MAX_EXCESS = 0.1;

const names = exampleImageNames();

describe.skipIf(names.length === 0)('detection on the example images', () => {
  it.each(names)('%s', (name) => {
    const kept = keptAtDefaultSensitivity(detectOnExampleImage(name).found);
    const reference = referencePoints(referenceTracing(name));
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
