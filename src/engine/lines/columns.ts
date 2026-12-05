import { degreesToRadians, distance, type Point } from '../geometry';

/**
 * The geometry of the columns of quickdraws, in pixels of the upright image, where up is up. Every
 * distance is measured in spacings, the usual distance between two quickdraws of a line: nothing
 * depends on the size of the image or on the wall.
 */

/** How far a link may lean from the direction of its column. */
const MAX_LINK_ANGLE_DEGREES = 35;
/** The longest link, in spacings: one quickdraw may be missed between two found. */
const MAX_LINK_SPACINGS = 2.2;
/**
 * Leaning costs this much more than going straight on: the next quickdraw of a column is above, a
 * quickdraw of the next column is beside.
 */
const SIDEWAYS_WEIGHT = 2;
/** Fewer links than this tell too little of the spacing: it is then taken from the size of the points. */
const MIN_LINKS_FOR_SPACING = 3;
/** On the walls tried, the quickdraws of a line are a little more than twice as far apart as they are high. */
const SPACINGS_PER_POINT_HEIGHT = 2.2;
/** The direction of a column, or of a path at its ends, is taken over this many links: one alone wobbles. */
export const DIRECTION_LINKS = 2;

/** Straight up, in the upright image. */
export const UP: Point = { x: 0, y: -1 };
const MAX_LEAN = Math.tan(degreesToRadians(MAX_LINK_ANGLE_DEGREES));

/** How a point lies from another, along a direction and across it. */
interface Offset {
  along: number;
  sideways: number;
}

export function offset(from: Point, to: Point, direction: Point): Offset {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  return { along: dx * direction.x + dy * direction.y, sideways: Math.abs(dx * direction.y - dy * direction.x) };
}

/**
 * What it costs to go from a point to another, following a direction: null when the other point is
 * not ahead, leans too much, or is too far to be the next point of the column. Run for each pair of
 * points, it measures the distance last, only for the points ahead.
 */
export function linkCost(from: Point, to: Point, direction: Point, spacing: number, maxSpacings = MAX_LINK_SPACINGS): number | null {
  const { along, sideways } = offset(from, to, direction);
  if (along <= 0 || sideways > along * MAX_LEAN || distance(from, to) > maxSpacings * spacing) return null;
  return along + SIDEWAYS_WEIGHT * sideways;
}

/** The unit vector from a point to another; up when they are at the same place. */
export function directionFrom(from: Point, to: Point): Point {
  const length = distance(from, to);
  return length === 0 ? UP : { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((first, second) => first - second);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

/**
 * The usual distance between two quickdraws of a line: the median distance from each quickdraw to
 * the nearest one above it. With too few quickdraws, it is guessed from the height of the points.
 */
export function typicalSpacing(quickdraws: Point[], pointHeight: number): number {
  const guess = SPACINGS_PER_POINT_HEIGHT * pointHeight;
  const nearestAbove: number[] = [];
  for (const point of quickdraws) {
    let nearest = Infinity;
    for (const other of quickdraws) {
      if (other !== point && linkCost(point, other, UP, guess, Infinity) !== null) nearest = Math.min(nearest, distance(point, other));
    }
    if (nearest < Infinity) nearestAbove.push(nearest);
  }
  return nearestAbove.length >= MIN_LINKS_FOR_SPACING ? median(nearestAbove)! : guess;
}

/** A point to link, by its id. */
export interface Placed {
  id: number;
  at: Point;
}

/**
 * Links the quickdraws into columns, from the bottom up: each to the best one above it that is not
 * taken yet, following the direction of the column below it, so that a curved line is followed. A
 * column stops where an anchor is better than any quickdraw: the anchor of a line is often the
 * point just above its top quickdraw, and the next quickdraw up, beyond it, is on another line.
 * Gives, for each quickdraw linked, the one above it.
 */
export function linkColumns(quickdraws: Placed[], anchors: Placed[], spacing: number): Map<number, Placed> {
  const above = new Map<number, Placed>();
  const below = new Map<number, Placed>();
  const fromBottom = [...quickdraws].sort((first, second) => second.at.y - first.at.y);
  for (const point of fromBottom) {
    const direction = columnDirection(point, below);
    const costTo = (candidate: Placed) => linkCost(point.at, candidate.at, direction, spacing);
    const bestQuickdraw = best(
      fromBottom.filter((candidate) => candidate !== point && !below.has(candidate.id)),
      costTo,
    );
    const bestAnchor = best(anchors, costTo);
    if (bestQuickdraw === null || (bestAnchor !== null && bestAnchor.cost < bestQuickdraw.cost)) continue;
    above.set(point.id, bestQuickdraw.candidate);
    below.set(bestQuickdraw.candidate.id, point);
  }
  return above;
}

/** The candidate that costs the least, if any can be reached (its cost is then not null). */
export function best<Candidate>(candidates: Candidate[], costTo: (candidate: Candidate) => number | null): { candidate: Candidate; cost: number } | null {
  let found: { candidate: Candidate; cost: number } | null = null;
  for (const candidate of candidates) {
    const cost = costTo(candidate);
    if (cost !== null && (found === null || cost < found.cost)) found = { candidate, cost };
  }
  return found;
}

/** The direction in which a column goes up at a point, from the links below it; up when it starts there. */
function columnDirection(point: Placed, below: Map<number, Placed>): Point {
  let lowest = point;
  for (let link = 0; link < DIRECTION_LINKS; link++) {
    const next = below.get(lowest.id);
    if (next === undefined) break;
    lowest = next;
  }
  return directionFrom(lowest.at, point.at);
}

/** The columns made by the links, each from its bottom up. */
export function columnsOf(quickdraws: Placed[], above: Map<number, Placed>): Placed[][] {
  const hasBelow = new Set([...above.values()].map(({ id }) => id));
  return quickdraws
    .filter(({ id }) => !hasBelow.has(id))
    .map((bottom) => {
      const column = [bottom];
      for (let next = above.get(bottom.id); next !== undefined; next = above.get(next.id)) column.push(next);
      return column;
    });
}

/**
 * The height of a row (of anchors, of feet) at a place across the wall, from the points of the row
 * nearest on each side: between them, on the line that joins them; beyond the last, at its height.
 * Null when the row has no point.
 */
export function rowHeight(row: Point[], x: number): number | null {
  const left = row.filter((point) => point.x <= x).sort((first, second) => second.x - first.x)[0];
  const right = row.filter((point) => point.x > x).sort((first, second) => first.x - second.x)[0];
  if (left === undefined || right === undefined) return (left ?? right)?.y ?? null;
  return left.y + ((right.y - left.y) * (x - left.x)) / (right.x - left.x);
}

/** A column of quickdraws, from its bottom up, and the anchor it goes up to, if any. */
export interface Column {
  quickdraws: Placed[];
  anchor: Placed | null;
  /** The direction in which it goes up at its top. */
  topDirection: Point;
}

/** The points of a column, by their ids, from its bottom up to its anchor, if any. */
export function columnPath({ quickdraws, anchor }: Column): number[] {
  return [...quickdraws.map(({ id }) => id), ...(anchor === null ? [] : [anchor.id])];
}

/** The columns of the quickdraws, each with the direction it goes up in at its top, and no anchor yet. */
export function columnsOfQuickdraws(quickdraws: Placed[], anchors: Placed[], spacing: number): Column[] {
  const links = linkColumns(quickdraws, anchors, spacing);
  const below = new Map([...links].map(([lowerId, upper]) => [upper.id, quickdraws.find(({ id }) => id === lowerId)!]));
  return columnsOf(quickdraws, links).map((column) => ({
    quickdraws: column,
    anchor: null,
    topDirection: columnDirection(column.at(-1)!, below),
  }));
}

/** Gives each column the anchor it goes up to: the best links first, each anchor to one column. */
export function attachAnchors(columns: Column[], anchors: Placed[], spacing: number): void {
  const links = columns.flatMap((column) =>
    anchors.flatMap((anchor) => {
      const cost = linkCost(column.quickdraws.at(-1)!.at, anchor.at, column.topDirection, spacing);
      return cost === null ? [] : [{ column, anchor, cost }];
    }),
  );
  const taken = new Set<number>();
  for (const { column, anchor } of links.sort((first, second) => first.cost - second.cost)) {
    if (column.anchor !== null || taken.has(anchor.id)) continue;
    column.anchor = anchor;
    taken.add(anchor.id);
  }
}
