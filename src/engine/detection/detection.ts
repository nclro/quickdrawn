import { isInCrop, type Framing } from '../framing/framing';
import { rectangleAround, rectangleContains, type CentredBox, type Rectangle, type Size } from '../geometry';
import { cutOut, type GrayImage } from './grayImage';
import { NO_SIMILARITY, similarityMap, templateCentre, type ComparableImage } from './similarity';

export type PointKind = 'quickdraw' | 'anchor';
export const POINT_KINDS: PointKind[] = ['quickdraw', 'anchor'];

/**
 * A box around a quickdraw or an anchor. Its centre and size are in pixels of the image as opened,
 * along its sides: they hold whatever the framing.
 */
export interface PointBox extends CentredBox {
  kind: PointKind;
}

/** A box drawn by the user around a quickdraw or an anchor, to find those that resemble it. */
export type Example = PointBox;

/** A quickdraw or an anchor found in the image, at the size of the example it resembles most. */
export interface DetectedPoint extends PointBox {
  /** How much it resembles that example, from LOOSEST_THRESHOLD to 1. */
  similarity: number;
}

/** What the user decided about a point found. */
export const DECISIONS = ['removed', 'validated', 'doubtful'] as const;
export type Decision = (typeof DECISIONS)[number];

/**
 * A point found, as it was when the user took a decision about it, or a point the user drew. The
 * decision holds after a new search: a point found again at its place gives way to it.
 */
export interface DecidedPoint extends PointBox {
  decision: Decision;
  /** Drawn by the user rather than found: removing it leaves nothing to put back. */
  isDrawn: boolean;
}

/** A point shown over the image: found and alike enough to the examples, validated, or doubtful. */
export interface ShownPoint extends PointBox {
  isDoubtful: boolean;
  isDrawn: boolean;
}

/** An example, or a point found, as a box of whole pixels of the image searched. */
export interface ExampleBox {
  kind: PointKind;
  box: Rectangle;
}
export interface FoundBox extends ExampleBox {
  similarity: number;
}

/**
 * The places of the image searched that resemble an example at least as much as LOOSEST_THRESHOLD,
 * by their index in the image, row after row. The other places never make a point, nor leave one
 * out: keeping only these makes the comparison with an example small enough to be kept.
 */
export interface SimilarPlaces {
  indices: Int32Array;
  similarities: Float32Array;
}

/** An example, and the places that resemble it. */
export interface ComparedExample extends ExampleBox {
  similarPlaces: SimilarPlaces;
}

/** What the user sets for the detection of a wall image: it is kept with the project. */
export interface DetectionSettings {
  examples: Example[];
  decidedPoints: DecidedPoint[];
  /** For each kind, a share from 0 to 1, shown as a percentage: the higher, the more points of that kind are kept. */
  sensitivity: Record<PointKind, number>;
}

/** The resemblance needed at the lowest sensitivity, and at the highest: below it, nothing is kept. */
const STRICTEST_THRESHOLD = 0.9;
export const LOOSEST_THRESHOLD = 0.4;
/** Measured on the example images: most quickdraws and anchors are found, few other things. */
export const DEFAULT_SENSITIVITY = 0.6;
/** A point kept with a resemblance this close to the threshold is doubtful: it is worth a look. */
const DOUBT_MARGIN = 0.05;

export function initialDetectionSettings(): DetectionSettings {
  return { examples: [], decidedPoints: [], sensitivity: { quickdraw: DEFAULT_SENSITIVITY, anchor: DEFAULT_SENSITIVITY } };
}

/** The resemblance a point needs to be kept, for a sensitivity from 0 to 1. */
export function similarityThreshold(sensitivity: number): number {
  return STRICTEST_THRESHOLD - sensitivity * (STRICTEST_THRESHOLD - LOOSEST_THRESHOLD);
}

/**
 * The examples or the decisions that the crop keeps. The others are kept with the project, but
 * neither searched, shown, counted nor heeded: they come back if the crop grows again.
 */
export function keptByCrop<Box extends PointBox>(boxes: Box[], framing: Framing, image: Size): Box[] {
  return boxes.filter(({ centre }) => isInCrop(centre, framing, image));
}

/**
 * The points found that resemble the examples enough for the sensitivity of their kind, doubtful
 * when close to the threshold, and the points the user validated or marked as doubtful, whatever
 * their resemblance.
 *
 * A point found gives way to a point decided at its place. Of its kind, when its centre is inside
 * the box of that point: it is that point, found again. Of the other kind, as soon as it touches the
 * box of a point the user kept: an anchor validated is not a quickdraw, and what looks like one at its
 * edge is a part of it, such as the quickdraws some anchors are made of. A point removed leaves the
 * other kind alone: a quickdraw removed may be an anchor.
 */
export function shownPoints(
  points: DetectedPoint[],
  decidedPoints: DecidedPoint[],
  sensitivity: Record<PointKind, number>,
): ShownPoint[] {
  const threshold = (kind: PointKind) => similarityThreshold(sensitivity[kind]);
  const givesWay = (point: DetectedPoint) =>
    decidedPoints.some((decided) =>
      decided.kind === point.kind
        ? rectangleContains(rectangleAround(decided), point.centre)
        : decided.decision !== 'removed' && touches(point, decided),
    );
  const found = points
    .filter((point) => point.similarity >= threshold(point.kind) && !givesWay(point))
    .map(({ kind, centre, size, similarity }) => ({
      kind,
      centre,
      size,
      isDoubtful: similarity < threshold(kind) + DOUBT_MARGIN,
      isDrawn: false,
    }));
  const decided = decidedPoints
    .filter(({ decision }) => decision !== 'removed')
    .map(({ kind, centre, size, decision, isDrawn }) => ({ kind, centre, size, isDoubtful: decision === 'doubtful', isDrawn }));
  return [...found, ...decided];
}

/** The decisions, with the one taken about a point in place of the one it had, if any. */
export function withDecision(
  decidedPoints: DecidedPoint[],
  { kind, centre, size, isDrawn }: PointBox & { isDrawn: boolean },
  decision: Decision,
): DecidedPoint[] {
  return [...withoutDecision(decidedPoints, { kind, centre, size }), { kind, centre, size, decision, isDrawn }];
}

/** The decisions, with every doubtful point of a kind validated: the points of the other kind stay as they are. */
export function withDoubtfulValidated(decidedPoints: DecidedPoint[], shown: ShownPoint[], kind: PointKind): DecidedPoint[] {
  return shown
    .filter((point) => point.kind === kind && point.isDoubtful)
    .reduce((decided, point) => withDecision(decided, point, 'validated'), decidedPoints);
}

/**
 * The decisions, but the one taken about a point, if any. The point is that decision, as shown, or a
 * point found that has none: one found inside the box of a decision of its kind gives way to it.
 */
export function withoutDecision(decidedPoints: DecidedPoint[], point: PointBox): DecidedPoint[] {
  return decidedPoints.filter((decided) => !isSameBox(decided, point));
}

export function withoutExample(examples: Example[], example: Example): Example[] {
  return examples.filter((other) => !isSameBox(other, example));
}

/** The box of a point alone, without what else it tells: as found, or as kept with a wall. */
export function boxOf({ kind, centre, size }: PointBox): PointBox {
  return { kind, centre, size };
}

/** Whether two boxes are the same, of the same kind: a box keeps its values from where it is found to where it is shown. */
export function isSameBox(first: PointBox, second: PointBox): boolean {
  return (
    first.kind === second.kind &&
    first.centre.x === second.centre.x &&
    first.centre.y === second.centre.y &&
    first.size.width === second.size.width &&
    first.size.height === second.size.height
  );
}

function touches({ centre, size }: DetectedPoint, decided: DecidedPoint): boolean {
  return (
    Math.abs(centre.x - decided.centre.x) < (size.width + decided.size.width) / 2 &&
    Math.abs(centre.y - decided.centre.y) < (size.height + decided.size.height) / 2
  );
}

/** For each pixel, the best resemblance to the examples of a kind, and which example gives it. */
interface BestMatch {
  similarity: Float32Array;
  exampleIndex: Int32Array;
}

/** Compares an example to every place of the image: the long part of the work, done once per example. */
export function similarPlaces(image: ComparableImage, example: ExampleBox): SimilarPlaces {
  const map = similarityMap(image, cutOut(image.image, example.box), LOOSEST_THRESHOLD);
  const indices: number[] = [];
  map.forEach((similarity, index) => {
    if (similarity >= LOOSEST_THRESHOLD) indices.push(index);
  });
  return { indices: Int32Array.from(indices), similarities: Float32Array.from(indices, (index) => map[index]!) };
}

export function compareExample(image: ComparableImage, example: ExampleBox): ComparedExample {
  return { ...example, similarPlaces: similarPlaces(image, example) };
}

/**
 * Everything in the image that resembles the examples of quickdraws and anchors at least as much as
 * LOOSEST_THRESHOLD, most alike first: the sensitivity then only chooses how many to keep.
 *
 * A place is a point where the resemblance is highest around it. It keeps the kind it resembles
 * most: an anchor seen from the side looks a little like a quickdraw.
 */
export function findBoxes(image: GrayImage, examples: ComparedExample[]): FoundBox[] {
  const candidates = POINT_KINDS.flatMap((kind) => {
    const kindExamples = examples.filter((example) => example.kind === kind);
    return peaks(image, bestMatch(image, kindExamples), kindExamples).map(({ box, similarity }) => ({ kind, box, similarity }));
  });
  return withoutOverlaps(candidates);
}

function bestMatch(image: GrayImage, examples: ComparedExample[]): BestMatch {
  const pixelCount = image.width * image.height;
  const match = { similarity: new Float32Array(pixelCount).fill(NO_SIMILARITY), exampleIndex: new Int32Array(pixelCount) };
  examples.forEach(({ similarPlaces }, exampleIndex) => {
    similarPlaces.indices.forEach((index, position) => {
      const similarity = similarPlaces.similarities[position]!;
      if (similarity > match.similarity[index]!) {
        match.similarity[index] = similarity;
        match.exampleIndex[index] = exampleIndex;
      }
    });
  });
  return match;
}

/** The places where the resemblance is highest within the box of the example that gives it. */
function peaks(image: GrayImage, match: BestMatch, examples: ExampleBox[]): { box: Rectangle; similarity: number }[] {
  const found = [];
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      const index = y * image.width + x;
      const similarity = match.similarity[index]!;
      if (similarity < LOOSEST_THRESHOLD) continue;
      const { width, height } = examples[match.exampleIndex[index]!]!.box;
      const centre = templateCentre({ width, height });
      const box = { left: x - centre.x, top: y - centre.y, width, height };
      if (isHighestInBox(image, match.similarity, similarity, box)) found.push({ box, similarity });
    }
  }
  return found;
}

function isHighestInBox(image: GrayImage, similarities: Float32Array, similarity: number, box: Rectangle): boolean {
  const bottom = Math.min(image.height, box.top + box.height);
  const right = Math.min(image.width, box.left + box.width);
  for (let y = Math.max(0, box.top); y < bottom; y++) {
    for (let x = Math.max(0, box.left); x < right; x++) {
      if (similarities[y * image.width + x]! > similarity) return false;
    }
  }
  return true;
}

/**
 * Most alike first, each box is kept unless it overlaps one already kept, whatever its kind: two
 * boxes overlap when their centres are closer than half their mean size, across and along.
 *
 * A small example on a textured photo gives thousands of places: the boxes kept are filed in a grid
 * of cells as large as the largest box, and each place is only compared with those of the cells
 * around its own.
 */
function withoutOverlaps(candidates: FoundBox[]): FoundBox[] {
  const cellSide = candidates.reduce((largest, { box }) => Math.max(largest, box.width, box.height), 1);
  const cellOf = (box: Rectangle) => ({ column: Math.floor(centreX(box) / cellSide), row: Math.floor(centreY(box) / cellSide) });
  const keptByCell = new Map<string, FoundBox[]>();
  const kept: FoundBox[] = [];
  for (const candidate of [...candidates].sort((first, second) => second.similarity - first.similarity)) {
    const { column, row } = cellOf(candidate.box);
    const around = NEIGHBOUR_SHIFTS.flatMap((rowShift) =>
      NEIGHBOUR_SHIFTS.flatMap((columnShift) => keptByCell.get(cellKey(column + columnShift, row + rowShift)) ?? []),
    );
    if (around.some(({ box }) => overlap(box, candidate.box))) continue;
    kept.push(candidate);
    const key = cellKey(column, row);
    const cell = keptByCell.get(key);
    if (cell) cell.push(candidate);
    else keptByCell.set(key, [candidate]);
  }
  return kept;
}

/** Two boxes that overlap are less than a cell apart: in the same cell, or in one next to it. */
const NEIGHBOUR_SHIFTS = [-1, 0, 1];

function cellKey(column: number, row: number): string {
  return `${column},${row}`;
}

function overlap(first: Rectangle, second: Rectangle): boolean {
  const across = Math.abs(centreX(first) - centreX(second)) < (first.width + second.width) / 4;
  const along = Math.abs(centreY(first) - centreY(second)) < (first.height + second.height) / 4;
  return across && along;
}

function centreX(box: Rectangle): number {
  return box.left + box.width / 2;
}

function centreY(box: Rectangle): number {
  return box.top + box.height / 2;
}
