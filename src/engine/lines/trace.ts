import { POINT_KINDS, type ShownPoint } from '../detection/detection';
import { fromUpright } from '../framing/framing';
import { best, distance, type Point } from '../geometry';
import { attachAnchors, columnPath, columnsOf, columnsOfQuickdraws, linkColumns, linkCost, rowHeight, UP, type Column, type Placed } from './columns';
import { discPlaces, numberingOrder } from './discs';
import {
  EMPTY_WALL,
  foundPoint,
  measuresOf,
  medianSize,
  placedOfKind,
  uprightPoints,
  type FramedImage,
  type Line,
  type UprightPoint,
  type Wall,
  type WallPoint,
} from './wall';

/** A doubtful quickdraw is kept when its column holds at least this many quickdraws: it is aligned with others. */
const MIN_COLUMN_OF_DOUBTFUL = 3;
/** A quickdraw at the top of a column, this close to the height of the anchors, in spacings, is an anchor. */
const ANCHOR_ROW_TOLERANCE_SPACINGS = 0.5;
/**
 * A point found this close to another of its kind, in spacings, is a second find of it: a quickdraw
 * found twice, a few pixels apart, or an anchor that looks like two quickdraws.
 */
const SAME_POINT_SPACINGS = 0.5;
/**
 * A column with its own anchor, whose bottom is at least this high above the feet of the lines
 * around it, in spacings, is a branch of the line under it.
 */
const BRANCH_RISE_SPACINGS = 2;

/**
 * The lines traced from the points of the detection: the quickdraws linked into columns, each
 * column with the anchor it goes up to, the branches, the top-rope lines, then the lines numbered
 * from left to right, from 1. A doubtful quickdraw is kept when it is aligned with others. A column
 * that goes up to no anchor gets its top point as anchor, when it is at the height of the others,
 * or else an anchor proposed as doubtful where it would meet their row. The ids start from firstId:
 * traced anew, a wall takes ids the wall before never gave, so that what is still about its lines
 * and points, but the undo history, is about none of the new ones.
 */
export function tracedWall(found: ShownPoint[], framed: FramedImage, firstId = EMPTY_WALL.nextId): Wall {
  const foundPoints = found.map((point, index) => foundPoint(firstId + index, point, point.isDoubtful));
  const { upright, spacing } = measuresOf(foundPoints, framed);
  if (spacing === null) return { ...EMPTY_WALL, nextId: firstId };
  const doubtful = new Set(foundPoints.filter(({ isDoubtful }) => isDoubtful).map(({ id }) => id));

  const secondFinds = new Set(
    POINT_KINDS.flatMap((kind) => doubtfulNearSure(placedOfKind(upright, kind), doubtful, spacing)),
  );
  const allQuickdraws = placedOfKind(upright, 'quickdraw').filter(({ id }) => !secondFinds.has(id));
  const anchors = placedOfKind(upright, 'anchor').filter(({ id }) => !secondFinds.has(id));
  const unaligned = unalignedDoubtful(allQuickdraws, anchors, doubtful, spacing);
  const columns = columnsOfQuickdraws(
    allQuickdraws.filter(({ id }) => !unaligned.has(id)),
    anchors,
    spacing,
  );
  attachAnchors(columns, anchors, spacing);
  const turnedToAnchors = turnTopsAtAnchorRow(columns, anchors, spacing);
  const attached = new Set(columns.flatMap(({ anchor }) => (anchor === null ? [] : [anchor.id])));
  const loneAnchors = [...anchors, ...turnedToAnchors].filter(({ id }) => !attached.has(id));
  const extraAnchors = loneAnchors.filter((anchor) => doubtful.has(anchor.id) || isNearAnyAttached(anchor, columns, spacing));
  const leftOut = new Set([...secondFinds, ...unaligned, ...extraAnchors.map(({ id }) => id)]);
  for (const anchor of loneAnchors) {
    if (!leftOut.has(anchor.id)) columns.push({ quickdraws: [], anchor, topDirection: UP });
  }

  const anchorSize = medianSize(foundPoints.filter(({ kind }) => kind === 'anchor').map(({ size }) => size));
  const sizes = new Map(foundPoints.map(({ id, size }) => [id, size]));
  let nextId = firstId + foundPoints.length;
  // With no anchor found, there is no row of anchors either, and nothing is proposed.
  const anchorWidth = medianSize(anchors.map(({ id }) => upright.get(id)!.size))?.width ?? 0;
  const proposedPoints: WallPoint[] = proposedAnchors(columns, anchors, spacing, anchorWidth).map(({ column, at }) => {
    const id = nextId++;
    column.anchor = { id, at };
    const size = anchorSize ?? sizes.get(column.quickdraws[0]!.id)!;
    return { id, kind: 'anchor', centre: fromUpright(at, framed.framing, framed.image), size, found: null, isDoubtful: true, comment: null };
  });

  const turned = new Set(turnedToAnchors.map(({ id }) => id));
  const points: WallPoint[] = [
    ...foundPoints.filter(({ id }) => !leftOut.has(id)).map((point) => (turned.has(point.id) ? { ...point, kind: 'anchor' as const } : point)),
    ...proposedPoints,
  ];
  const lines = linesOfColumns(columns, spacing, () => nextId++);
  numberFromLeft(lines, uprightPoints(points, framed), spacing, framed);
  const setAside = foundPoints.filter(({ id }) => leftOut.has(id)).map(({ found }) => found);
  return { points, lines, removedFound: [], setAside, dismissedSuspects: [], nextId };
}

/** The doubtful points closer to a sure point of their kind than two points of a line can be: second finds of it. */
function doubtfulNearSure(points: Placed[], doubtful: Set<number>, spacing: number): number[] {
  const sure = points.filter(({ id }) => !doubtful.has(id));
  return points
    .filter(({ id, at }) => doubtful.has(id) && sure.some((other) => distance(other.at, at) < SAME_POINT_SPACINGS * spacing))
    .map(({ id }) => id);
}

/** The doubtful quickdraws that, linked with all the others, end in a column too short to be a line. */
function unalignedDoubtful(quickdraws: Placed[], anchors: Placed[], doubtful: Set<number>, spacing: number): Set<number> {
  const columns = columnsOf(quickdraws, linkColumns(quickdraws, anchors, spacing));
  return new Set(
    columns
      .filter((column) => column.length < MIN_COLUMN_OF_DOUBTFUL)
      .flat()
      .filter(({ id }) => doubtful.has(id))
      .map(({ id }) => id),
  );
}

/**
 * The quickdraws at the top of a column without anchor, at the height of the anchors around them:
 * anchors that look like quickdraws, taken off their column and made its anchor. A column left with
 * no quickdraw is no column: its anchor is alone.
 */
function turnTopsAtAnchorRow(columns: Column[], anchors: Placed[], spacing: number): Placed[] {
  const row = anchors.map(({ at }) => at);
  const turned: Placed[] = [];
  for (const column of columns) {
    const top = column.quickdraws.at(-1)!;
    const rowY = rowHeight(row, top.at.x);
    if (column.anchor !== null || rowY === null || Math.abs(top.at.y - rowY) >= ANCHOR_ROW_TOLERANCE_SPACINGS * spacing) continue;
    column.quickdraws.pop();
    turned.push(top);
    if (column.quickdraws.length > 0) column.anchor = top;
  }
  const emptied = columns.filter(({ quickdraws }) => quickdraws.length === 0);
  for (const column of emptied) {
    column.anchor = null;
    columns.splice(columns.indexOf(column), 1);
  }
  return turned;
}

function isNearAnyAttached(anchor: Placed, columns: Column[], spacing: number): boolean {
  return columns.some((column) => column.anchor !== null && distance(column.anchor.at, anchor.at) < SAME_POINT_SPACINGS * spacing);
}

/**
 * For the columns that go up to no anchor and stop under the row of the anchors: an anchor where
 * they would meet it. None is proposed on an anchor there already, found or proposed for another
 * column, closer than the width of an anchor: such columns go up to anchors the detection missed,
 * and are told without anchor, to be corrected by hand.
 */
function proposedAnchors(columns: Column[], anchors: Placed[], spacing: number, anchorWidth: number): { column: Column; at: Point }[] {
  const row = anchors.map(({ at }) => at);
  const taken = [...row, ...columns.flatMap(({ anchor }) => (anchor === null ? [] : [anchor.at]))];
  const proposals: { column: Column; at: Point }[] = [];
  for (const column of columns) {
    const at = meetingWithRow(column, row, spacing);
    if (at === null || taken.some((other) => distance(other, at) < anchorWidth)) continue;
    taken.push(at);
    proposals.push({ column, at });
  }
  return proposals;
}

/** Where a column that goes up to no anchor, and stops under the row of the anchors, would meet it. */
function meetingWithRow(column: Column, row: Point[], spacing: number): Point | null {
  const top = column.quickdraws.at(-1);
  const rowY = top === undefined ? null : rowHeight(row, top.at.x);
  if (column.anchor !== null || top === undefined || rowY === null || column.topDirection.y >= 0) return null;
  if (top.at.y - rowY < ANCHOR_ROW_TOLERANCE_SPACINGS * spacing) return null;
  const reach = (top.at.y - rowY) / -column.topDirection.y;
  return { x: top.at.x + reach * column.topDirection.x, y: rowY };
}

/**
 * The lines of the columns. A column with an anchor of its own, whose bottom is high above the
 * feet of the others, is a branch: a path of the line of the quickdraw just under it, which it
 * leaves there. Every other column is a line. The columns are taken from the lowest bottom up, so
 * that the line under a branch is known when the branch is reached.
 */
function linesOfColumns(columns: Column[], spacing: number, newId: () => number): Line[] {
  const feet = columns.flatMap(({ quickdraws }) => (quickdraws.length > 0 ? [quickdraws[0]!] : []));
  const lines: Line[] = [];
  const reached: ReachedQuickdraw[] = [];
  for (const column of [...columns].sort((first, second) => bottomY(second) - bottomY(first))) {
    const fork = column.anchor !== null && isHigh(column, feet, spacing) ? forkUnder(column.quickdraws[0]!, reached, spacing) : null;
    const line = fork?.line ?? { id: newId(), number: 0, paths: [], discPlace: null, comment: null };
    const start = fork?.path ?? [];
    const path = [...start, ...columnPath(column)];
    if (fork === null) lines.push(line);
    line.paths.push(path);
    column.quickdraws.forEach(({ at }, index) => reached.push({ at, line, path: path.slice(0, start.length + index + 1) }));
  }
  return lines;
}

/** A quickdraw already on a line: where it is, its line, and the path that leads up to it. */
interface ReachedQuickdraw {
  at: Point;
  line: Line;
  path: number[];
}

function bottomY({ quickdraws, anchor }: Column): number {
  return (quickdraws[0] ?? anchor)!.at.y;
}

/** Whether a column of quickdraws starts high above the feet of the others. */
function isHigh({ quickdraws }: Column, feet: Placed[], spacing: number): boolean {
  const bottom = quickdraws[0];
  if (bottom === undefined) return false;
  const footY = rowHeight(
    feet.filter(({ id }) => id !== bottom.id).map(({ at }) => at),
    bottom.at.x,
  );
  return footY !== null && bottom.at.y < footY - BRANCH_RISE_SPACINGS * spacing;
}

/** The quickdraw of a line just under the bottom of a branch, where the branch leaves it. */
function forkUnder(bottom: Placed, reached: ReachedQuickdraw[], spacing: number): ReachedQuickdraw | null {
  return best(reached, (fork) => linkCost(fork.at, bottom.at, UP, spacing))?.candidate ?? null;
}

/** Numbers the lines from 1, from the left to the right of their discs, then those without a disc. */
function numberFromLeft(lines: Line[], upright: Map<number, UprightPoint>, spacing: number, framed: FramedImage) {
  const { row, withoutDisc } = numberingOrder(lines, discPlaces(lines, upright, spacing, framed), upright);
  [...row, ...withoutDisc].forEach((line, index) => (line.number = index + 1));
}
