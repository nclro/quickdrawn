import { describe, expect, it } from 'vitest';
import { initialFraming } from '../framing/framing';
import type { Rectangle } from '../geometry';
import {
  compareExample,
  DEFAULT_SENSITIVITY,
  findBoxes,
  initialDetectionSettings,
  keptByCrop,
  LOOSEST_THRESHOLD,
  shownPoints,
  similarPlaces,
  similarityThreshold,
  withDecision,
  withDoubtfulValidated,
  withoutDecision,
  type ComparedExample,
  type DecidedPoint,
  type DetectedPoint,
  type ExampleBox,
  type PointKind,
  type ShownPoint,
} from './detection';
import { cutOut, type GrayImage } from './grayImage';
import { comparableImage, NO_SIMILARITY, similarityMap } from './similarity';

const LIGHT = 200;
const DARK = 40;

/** A light image with dark boxes painted on it, of the given shades. */
function paintedImage(width: number, height: number, boxes: (Rectangle & { shade?: number })[]): GrayImage {
  const pixels = new Float32Array(width * height).fill(LIGHT);
  for (const { left, top, width: boxWidth, height: boxHeight, shade = DARK } of boxes) {
    for (let y = top; y < top + boxHeight; y++) pixels.fill(shade, y * width + left, y * width + left + boxWidth);
  }
  return { width, height, pixels };
}

/** A small quickdraw: a dark stem with a darker knot at the bottom. */
function quickdraw(left: number, top: number): Rectangle[] {
  return [
    { left, top, width: 2, height: 8 },
    { left: left - 1, top: top + 8, width: 4, height: 3 },
  ];
}

describe('similarity', () => {
  it('ignores how bright and how contrasted a place is, and leaves out what is flat', () => {
    const image = paintedImage(40, 40, [
      ...quickdraw(8, 8),
      // The same shape, less contrasted, on a darker panel.
      { left: 20, top: 0, width: 20, height: 40, shade: 120 },
      { left: 28, top: 8, width: 2, height: 8, shade: 60 },
      { left: 27, top: 16, width: 4, height: 3, shade: 60 },
    ]);
    const template = cutOut(image, { left: 4, top: 5, width: 10, height: 17 });
    const map = similarityMap(comparableImage(image), template, LOOSEST_THRESHOLD);
    const at = (x: number, y: number) => map[y * image.width + x]!;
    expect(at(9, 13)).toBeCloseTo(1);
    expect(at(29, 13)).toBeCloseTo(1);
    // Over the plain panel, there is nothing to compare.
    expect(at(25, 30)).toBe(NO_SIMILARITY);
  });
});

function compared(image: GrayImage, examples: ExampleBox[]): ComparedExample[] {
  const comparable = comparableImage(image);
  return examples.map((example) => compareExample(comparable, example));
}

const SIZE = { width: 10, height: 17 };
const DEFAULT_SENSITIVITIES = initialDetectionSettings().sensitivity;
const point = (kind: PointKind, x: number, similarity: number): DetectedPoint => ({ kind, centre: { x, y: 20 }, size: SIZE, similarity });
/** A point shown, in a few words, to compare lists of points at a glance. */
const pointText = ({ kind, centre, isDoubtful }: ShownPoint) => `${kind} ${centre.x}${isDoubtful ? ' doubtful' : ''}`;

describe('detection', () => {
  const quickdrawBox = (left: number, top: number) => ({ left: left - 4, top: top - 3, width: 10, height: 17 });

  it('finds what resembles the examples, once each', () => {
    const image = paintedImage(80, 40, [
      ...quickdraw(10, 10),
      ...quickdraw(30, 12),
      ...quickdraw(50, 9),
      // A long dark line, like the edge of a panel: it resembles a quickdraw a little.
      { left: 70, top: 2, width: 2, height: 36 },
    ]);
    const example: ExampleBox = { kind: 'quickdraw', box: quickdrawBox(10, 10) };
    const centresX = findBoxes(image, compared(image, [example]))
      .filter(({ similarity }) => similarity >= similarityThreshold(DEFAULT_SENSITIVITY))
      .map(({ box }) => box.left + 4);
    // The line resembles a quickdraw all along: it gives several points.
    expect(new Set(centresX)).toEqual(new Set([10, 30, 50, 70]));
  });

  it('keeps, of the comparison with an example, only the places alike enough to matter', () => {
    const image = paintedImage(40, 30, [...quickdraw(10, 10), ...quickdraw(30, 10)]);
    const places = similarPlaces(comparableImage(image), { kind: 'quickdraw', box: quickdrawBox(10, 10) });
    expect(places.indices.length).toBeLessThan(image.width * image.height / 10);
    expect(Math.min(...places.similarities)).toBeGreaterThanOrEqual(LOOSEST_THRESHOLD);
    const similarityAt = (x: number, y: number) => places.similarities[places.indices.indexOf(y * image.width + x)];
    expect(similarityAt(10 + 1, 10 + 5)).toBeCloseTo(1);
    expect(similarityAt(30 + 1, 10 + 5)).toBeCloseTo(1);
  });

  it('shows more points of a kind as its sensitivity grows, doubtful when close to the threshold', () => {
    const points = [point('quickdraw', 10, 0.95), point('quickdraw', 30, 0.7), point('quickdraw', 50, 0.5), point('anchor', 70, 0.7)];
    const count = (shown: ShownPoint[], kind: PointKind) => shown.filter((shownPoint) => shownPoint.kind === kind).length;
    const strictest = shownPoints(points, [], { quickdraw: 0, anchor: 1 });
    expect([count(strictest, 'quickdraw'), count(strictest, 'anchor')]).toEqual([1, 1]);
    const loosest = shownPoints(points, [], { quickdraw: 1, anchor: 0 });
    expect([count(loosest, 'quickdraw'), count(loosest, 'anchor')]).toEqual([3, 0]);
    const threshold = similarityThreshold(DEFAULT_SENSITIVITY);
    const shown = shownPoints([point('quickdraw', 10, threshold + 0.01), point('quickdraw', 30, 0.95)], [], DEFAULT_SENSITIVITIES);
    expect(shown.map(({ isDoubtful }) => isDoubtful)).toEqual([true, false]);
  });

  it('keeps the decisions of the user after a new search, whatever the sensitivity', () => {
    const shownQuickdraw = (x: number): ShownPoint => ({ kind: 'quickdraw', centre: { x, y: 20 }, size: SIZE, isDoubtful: false, isDrawn: false });
    let decided = withDecision([], shownQuickdraw(10), 'removed');
    decided = withDecision(decided, shownQuickdraw(30), 'validated');
    decided = withDecision(decided, shownQuickdraw(30), 'doubtful');
    decided = withDecision(decided, shownQuickdraw(50), 'validated');
    decided = withDecision(decided, { kind: 'anchor', centre: { x: 70, y: 20 }, size: SIZE, isDrawn: false }, 'validated');
    expect(decided).toHaveLength(4);
    // Found again a little apart, the point validated now below the threshold. Where an anchor was
    // validated, a quickdraw is now found, and another at its edge, as on an anchor made of two
    // quickdraws; one further away stays. Where a quickdraw was validated, an anchor is now found;
    // where a quickdraw was removed, an anchor.
    const foundAgain = [
      point('quickdraw', 12, 0.95),
      point('anchor', 10, 0.95),
      point('quickdraw', 32, 0.95),
      point('quickdraw', 52, 0.45),
      point('anchor', 51, 0.95),
      point('quickdraw', 71, 0.95),
      point('quickdraw', 78, 0.95),
      point('quickdraw', 90, 0.95),
    ];
    const shown = shownPoints(foundAgain, decided, DEFAULT_SENSITIVITIES).map(pointText);
    expect(shown).toEqual(['anchor 10', 'quickdraw 90', 'quickdraw 30 doubtful', 'quickdraw 50', 'anchor 70']);
  });

  it('validates at once every doubtful point of a kind, and only those', () => {
    const threshold = similarityThreshold(DEFAULT_SENSITIVITY);
    const found = [
      point('quickdraw', 10, threshold + 0.01),
      point('quickdraw', 30, 0.85),
      point('quickdraw', 50, threshold + 0.02),
      point('anchor', 70, threshold + 0.01),
    ];
    const decided = withDoubtfulValidated([], shownPoints(found, [], DEFAULT_SENSITIVITIES), 'quickdraw');
    expect(shownPoints(found, decided, DEFAULT_SENSITIVITIES).map(pointText)).toEqual([
      'quickdraw 30',
      'anchor 70 doubtful',
      'quickdraw 10',
      'quickdraw 50',
    ]);
    // Validated, they hold whatever the sensitivity; the point that was sure does not.
    expect(shownPoints(found, decided, { quickdraw: 0, anchor: DEFAULT_SENSITIVITY }).map(pointText)).toEqual([
      'anchor 70 doubtful',
      'quickdraw 10',
      'quickdraw 50',
    ]);
  });

  it('leaves out what the crop leaves out, without forgetting it', () => {
    const image = { width: 100, height: 40 };
    const leftHalf = { ...initialFraming(image), crop: { left: -50, top: -20, width: 50, height: 40 } };
    const anchorAt = (x: number): DecidedPoint => ({ kind: 'anchor', centre: { x, y: 20 }, size: SIZE, decision: 'validated', isDrawn: true });
    const decided = [anchorAt(30), anchorAt(70)];
    const kept = keptByCrop(decided, leftHalf, image);
    expect(kept).toEqual([anchorAt(30)]);
    // The anchor out of the crop no longer keeps a quickdraw found beside it from being shown.
    expect(shownPoints([point('quickdraw', 76, 0.95)], kept, DEFAULT_SENSITIVITIES).map(pointText)).toEqual([
      'quickdraw 76',
      'anchor 30',
    ]);
  });

  it('takes a decision about one point only, even inside the box of another', () => {
    const small = { kind: 'anchor' as const, centre: { x: 100, y: 100 }, size: { width: 10, height: 10 }, isDrawn: true };
    const large = { kind: 'anchor' as const, centre: { x: 115, y: 100 }, size: { width: 40, height: 40 }, isDrawn: true };
    const decided = withDecision(withDecision([], small, 'validated'), large, 'validated');
    expect(withoutDecision(decided, small)).toEqual([{ ...large, decision: 'validated' }]);
    expect(withDecision(decided, small, 'doubtful')).toHaveLength(2);
    // Two doubtful quickdraws found, the second inside the box of the first.
    const threshold = similarityThreshold(DEFAULT_SENSITIVITY);
    const found: DetectedPoint[] = [
      { kind: 'quickdraw', centre: { x: 100, y: 20 }, size: { width: 20, height: 34 }, similarity: threshold + 0.01 },
      { kind: 'quickdraw', centre: { x: 109, y: 20 }, size: SIZE, similarity: threshold + 0.02 },
    ];
    const validated = withDoubtfulValidated([], shownPoints(found, [], DEFAULT_SENSITIVITIES), 'quickdraw');
    expect(shownPoints(found, validated, DEFAULT_SENSITIVITIES).map(({ isDoubtful }) => isDoubtful)).toEqual([false, false]);
  });

  it('shows the points drawn by the user, and forgets them once removed', () => {
    const drawn = { kind: 'anchor' as const, centre: { x: 40, y: 20 }, size: SIZE, isDrawn: true };
    const decided = withDecision([], drawn, 'validated');
    expect(shownPoints([], decided, DEFAULT_SENSITIVITIES)).toEqual([{ ...drawn, isDoubtful: false }]);
    expect(withoutDecision(decided, drawn)).toEqual([]);
  });
});
