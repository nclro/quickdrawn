import { toUpright } from '../framing/framing';
import { distance, type Point } from '../geometry';
import { rowHeight } from './columns';
import { endsAtAnchor, isTopRope, mainPath, measuresOf, quickdrawHeight, type FramedImage, type Line, type Measures, type UprightPoint, type Wall } from './wall';

/** How far below the lowest point of its line a disc is placed, in spacings. */
const DISC_DROP_SPACINGS = 1.2;
/**
 * The room kept around a disc when discs are placed, as a radius in spacings: about the size a disc
 * is drawn at, in screen pixels, when the whole wall is shown.
 */
const DISC_RADIUS_SPACINGS = 0.3;
/** Two discs placed automatically keep at least this between them, in spacings. */
const DISC_GAP_SPACINGS = 0.1;
/** Discs pushed apart may then touch others: they are pushed again, at most this many times. */
const SPREAD_ROUNDS = 20;

/**
 * Whether a line has its disc: only once its main path goes up to an anchor, where its routes end.
 * Before, it is a column still to be corrected, and its disc would stand for a line that is not one.
 */
function hasDisc(line: Line, points: Map<number, UprightPoint>): boolean {
  return endsAtAnchor(mainPath(line), points);
}

/** The measures of a wall, with the place of the disc of each line: what its lines are drawn from. A wall with no point has no disc. */
export function measuresWithDiscs(wall: Wall, framed: FramedImage): Measures & { discs: Map<number, Point> } {
  const { upright, spacing } = measuresOf(wall.points, framed);
  return { upright, spacing, discs: spacing === null ? new Map() : discPlaces(wall.lines, upright, spacing, framed) };
}

/**
 * Where the disc of each line that has one is, in the upright image, by the id of the line: where
 * it was put by hand, or under the lowest point of its main path under the anchor at its top, a
 * quickdraw, a waypoint or an anchor at its foot, where its first pitch starts. A quickdraw is drawn as a frame that reaches half its height below its centre, a
 * waypoint as a dot: under a waypoint, the disc is half a quickdraw higher, to show the same gap as
 * under a quickdraw; the lowest point is the one the disc goes lowest under. The disc of a top-rope
 * line, which has no quickdraw to be placed under, is under its lowest waypoint, or its anchor
 * alone, at the height of the discs of the lines around it, or lower when its lowest waypoint is.
 * Discs placed automatically that touch are pushed apart, across; those put by hand stay where they
 * are, and push nothing.
 */
export function discPlaces(lines: Line[], points: Map<number, UprightPoint>, spacing: number, framed: FramedImage): Map<number, Point> {
  const withDisc = lines.filter((line) => hasDisc(line, points));
  const byHand = new Map(withDisc.flatMap(({ id, discPlace }) => (discPlace === null ? [] : [[id, toUpright(discPlace, framed.framing, framed.image)] as const])));
  const halfQuickdraw = (quickdrawHeight(points.values()) ?? 0) / 2;
  const under = ({ kind, at }: UprightPoint): Point => ({
    x: at.x,
    y: at.y + DISC_DROP_SPACINGS * spacing - (kind === 'waypoint' ? halfQuickdraw : 0),
  });
  const lowestUnder = (line: Line): Point => {
    const pathPoints = mainPath(line).flatMap((id) => points.get(id) ?? []);
    const underTop = pathPoints.slice(0, -1);
    return (underTop.length > 0 ? underTop : pathPoints).map(under).reduce((lowest, place) => (place.y > lowest.y ? place : lowest));
  };
  const places = new Map<number, Point>();
  const topRopes: { id: number; place: Point }[] = [];
  for (const line of withDisc.filter(({ id }) => !byHand.has(id))) {
    if (isTopRope(line, points)) topRopes.push({ id: line.id, place: lowestUnder(line) });
    else places.set(line.id, lowestUnder(line));
  }
  const discRow = [...places.values(), ...byHand.values()];
  for (const { id, place } of topRopes) {
    // At the height of the row, unless its lowest waypoint goes lower: the disc stays under it.
    places.set(id, { x: place.x, y: Math.max(rowHeight(discRow, place.x) ?? -Infinity, place.y) });
  }
  spreadApart(places, spacing);
  return new Map(withDisc.flatMap(({ id }) => {
    const place = byHand.get(id) ?? places.get(id);
    return place === undefined ? [] : [[id, place] as const];
  }));
}

/** The lines from the left to the right of where they stand: their disc, or, without one, their lowest point. */
export function linesFromLeft(lines: Line[], discs: Map<number, Point>, points: Map<number, UprightPoint>): Line[] {
  return [...lines].sort((first, second) => footOf(first, discs, points).x - footOf(second, discs, points).x);
}

/** Where a line stands across the wall, in the upright image: its disc, or, without one, its lowest point. */
function footOf(line: Line, discs: Map<number, Point>, points: Map<number, UprightPoint>): Point {
  const disc = discs.get(line.id);
  if (disc !== undefined) return disc;
  const places = mainPath(line).flatMap((id) => points.get(id)?.at ?? []);
  return places.reduce((lowest, place) => (place.y > lowest.y ? place : lowest));
}

/**
 * The lines in the order of their numbers: the row of the discs from the left, then the lines
 * without a disc, from the left. The numbers shown on the discs follow each other; those of the
 * lines without a disc, unseen, come after them.
 */
export function numberingOrder(lines: Line[], discs: Map<number, Point>, points: Map<number, UprightPoint>): { row: Line[]; withoutDisc: Line[] } {
  const fromLeft = linesFromLeft(lines, discs, points);
  return { row: fromLeft.filter(({ id }) => discs.has(id)), withoutDisc: fromLeft.filter(({ id }) => !discs.has(id)) };
}

/** Pushes apart, across, the discs that touch: each moves half the way. */
function spreadApart(places: Map<number, Point>, spacing: number) {
  const minDistance = (2 * DISC_RADIUS_SPACINGS + DISC_GAP_SPACINGS) * spacing;
  for (let round = 0; round < SPREAD_ROUNDS; round++) {
    const fromLeft = [...places.entries()].sort(([, first], [, second]) => first.x - second.x);
    let hasMoved = false;
    for (let index = 1; index < fromLeft.length; index++) {
      const [leftId, left] = fromLeft[index - 1]!;
      const [rightId, right] = fromLeft[index]!;
      const across = right.x - left.x;
      if (Math.abs(right.y - left.y) >= minDistance || distance(left, right) >= minDistance) continue;
      const push = (Math.sqrt(minDistance ** 2 - (right.y - left.y) ** 2) - across) / 2;
      const movedLeft = { x: left.x - push, y: left.y };
      const movedRight = { x: right.x + push, y: right.y };
      places.set(leftId, movedLeft);
      places.set(rightId, movedRight);
      fromLeft[index - 1] = [leftId, movedLeft];
      fromLeft[index] = [rightId, movedRight];
      hasMoved = true;
    }
    if (!hasMoved) return;
  }
}
