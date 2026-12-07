import { boxOf, isSameBox, type PointBox, type ShownPoint } from '../detection/detection';
import { fromUpright } from '../framing/framing';
import { distance, distanceToSegment, type Point, type Size } from '../geometry';
import { attachAnchors, columnPath, columnsOfQuickdraws, directionFrom, DIRECTION_LINKS, linkCost, offset, type Column, type Placed } from './columns';
import { hasDisc } from './discs';
import {
  endsAtAnchor,
  foundPoint,
  hasLink,
  idsOnLines,
  isTopRope,
  lineById,
  linesOfPoint,
  mainPath,
  measuresOf,
  medianSize,
  nextNumber,
  pathLinks,
  placedOfKind,
  pointById,
  uprightPoints,
  WALL_POINT_KINDS,
  type DismissedSuspect,
  type FramedImage,
  type Line,
  type LinePointKind,
  type UprightPoint,
  type Wall,
  type WallPoint,
  type WallPointKind,
} from './wall';

/**
 * The corrections made by hand to the lines: each gives a new wall, and only touches the lines it
 * is about. The tracing never runs again on its own: what was set by hand stays.
 */

/**
 * A point found again by the detection is the same point when its centre is this close to the one
 * known, as a share of the longer side of its box: the boxes shift a little when the examples or the
 * framing change, and two points of the wall are always farther apart.
 */
const SAME_POINT_SHARE = 0.5;
/** A quickdraw found this close to a line, in spacings, joins it; farther, it starts a line of its own. */
const JOIN_SPACINGS = 0.5;
/** A point added to a wall with no point yet is this large, as a share of the smaller side of the image. */
const FIRST_POINT_SHARE_OF_IMAGE = 1 / 60;
/** Between the comments of two lines merged, both kept. */
const MERGED_COMMENTS_SEPARATOR = ' / ';

/**
 * Where a quickdraw or a waypoint goes on the paths: between two points next to each other, under
 * the bottom of a path (below: null), or over its top when it has no anchor (above: null). It goes
 * into every path that has these points next to each other, whatever its line.
 */
export interface Insertion {
  below: number | null;
  above: number | null;
}

/** A place a point could take on a line: how far it is from the line, and how much longer it makes it. */
interface InsertionPlace extends Insertion {
  sideways: number;
  lengthening: number;
}

/**
 * Adds a quickdraw or a waypoint at a place of the image as opened. Put on a segment of a path, it
 * goes between its two points; elsewhere, it starts a line of its own, even next to a line: where
 * lines are close, the nearest one would be a guess. It is then linked by hand to the point under it.
 */
export function withLinePointAdded(wall: Wall, kind: LinePointKind, centre: Point, framed: FramedImage, onSegment?: Insertion): Wall {
  const point = newPoint(wall, kind, centre, framed);
  const added = { ...wall, points: [...wall.points, point], nextId: wall.nextId + 1 };
  return onSegment === undefined ? withNewLine(added, [point.id]) : withInserted(added, point.id, onSegment);
}

/**
 * Adds an anchor at a place of the image as opened. A line that goes up to no anchor takes it, when
 * it is above its top; otherwise it is on no line, until made a top-rope line or the end of a path.
 */
export function withAnchorAdded(wall: Wall, centre: Point, framed: FramedImage): Wall {
  const point = newPoint(wall, 'anchor', centre, framed);
  return settled({ ...wall, points: [...wall.points, point], nextId: wall.nextId + 1 }, framed);
}

/** A new point of a kind, placed by hand, as large as the other points of its kind. */
function newPoint(wall: Wall, kind: WallPointKind, centre: Point, framed: FramedImage): WallPoint {
  const ofKind = wall.points.filter((point) => point.kind === kind);
  const size = medianSize((ofKind.length > 0 ? ofKind : wall.points).map(({ size }) => size)) ?? firstPointSize(framed);
  return { id: wall.nextId, kind, centre, size, found: null, isDoubtful: false, comment: null };
}

function firstPointSize({ image }: FramedImage): Size {
  const side = FIRST_POINT_SHARE_OF_IMAGE * Math.min(image.width, image.height);
  return { width: side, height: side };
}

/** The place nearest to a point on all the lines, if it is near enough to join one. */
function nearestInsertion(lines: Line[], at: Point, upright: Map<number, UprightPoint>, spacing: number): Insertion | null {
  const places = lines.flatMap((line) => insertionPlaces(line, at, upright, spacing));
  const nearest = places.sort((first, second) => first.sideways - second.sideways || first.lengthening - second.lengthening)[0];
  return nearest !== undefined && nearest.sideways <= JOIN_SPACINGS * spacing ? nearest : null;
}

/**
 * The places a point could take on a line: between each two points next to each other on its
 * paths; under its bottom, and over the top of a path that has no anchor, when it is in the way of
 * the line, going on.
 */
function insertionPlaces(line: Line, at: Point, upright: Map<number, UprightPoint>, spacing: number): InsertionPlace[] {
  const placeOf = (id: number) => upright.get(id)!.at;
  const places: InsertionPlace[] = [];
  for (const path of line.paths) {
    for (const { below, above } of pathLinks(path)) {
      const [start, end] = [placeOf(below), placeOf(above)];
      places.push({ below, above, sideways: distanceToSegment(at, start, end), lengthening: distance(start, at) + distance(at, end) - distance(start, end) });
    }
    if (!endsAtAnchor(path, upright)) {
      const top = path.at(-1)!;
      const goingOn = extension(placeOf(top), pathDirectionAtTop(path, placeOf), at, spacing);
      if (goingOn !== null) places.push({ below: top, above: null, ...goingOn });
    }
  }
  const bottom = mainPath(line)[0];
  if (bottom !== undefined) {
    const upward = pathDirectionAtBottom(mainPath(line), placeOf);
    const goingOn = extension(placeOf(bottom), { x: -upward.x, y: -upward.y }, at, spacing);
    if (goingOn !== null) places.push({ below: null, above: bottom, ...goingOn });
  }
  return places;
}

/** How a point lies from the end of a line going on in a direction (up from its top, down from its bottom), if it is in its way. */
function extension(end: Point, direction: Point, at: Point, spacing: number): { sideways: number; lengthening: number } | null {
  if (linkCost(end, at, direction, spacing) === null) return null;
  return { sideways: offset(end, at, direction).sideways, lengthening: distance(end, at) };
}

/** The direction in which a path goes up at its top; up for a single point. */
function pathDirectionAtTop(path: number[], placeOf: (id: number) => Point): Point {
  return directionFrom(placeOf(path[Math.max(0, path.length - 1 - DIRECTION_LINKS)]!), placeOf(path.at(-1)!));
}

/** The direction in which a path goes up at its bottom; up for a single point. */
function pathDirectionAtBottom(path: number[], placeOf: (id: number) => Point): Point {
  return directionFrom(placeOf(path[0]!), placeOf(path[Math.min(path.length - 1, DIRECTION_LINKS)]!));
}

/** A point put into every path at an insertion. */
function withInserted(wall: Wall, id: number, insertion: Insertion): Wall {
  return { ...wall, lines: wall.lines.map((line) => lineWithInserted(line, id, insertion)) };
}

/** A point put into the paths of a line at an insertion: those that have its points next to each other. */
function lineWithInserted(line: Line, id: number, { below, above }: Insertion): Line {
  const inserted = (path: number[]): number[] => {
    if (below === null) return path[0] === above ? [id, ...path] : path;
    if (above === null) return path.at(-1) === below ? [...path, id] : path;
    if (!hasLink(path, below, above)) return path;
    const index = path.indexOf(below) + 1;
    return [...path.slice(0, index), id, ...path.slice(index)];
  };
  return { ...line, paths: line.paths.map(inserted) };
}

/** A new line, numbered after the others, its disc placed automatically. */
function withNewLine(wall: Wall, path: number[]): Wall {
  const line: Line = { id: wall.nextId, number: nextNumber(wall.lines), paths: [path], discPlace: null, comment: null };
  return { ...wall, lines: [...wall.lines, line], nextId: wall.nextId + 1 };
}

function withLineChanged(wall: Wall, lineId: number, change: (line: Line) => Line): Wall {
  return { ...wall, lines: wall.lines.map((line) => (line.id === lineId ? change(line) : line)) };
}

function withPointChanged(wall: Wall, id: number, change: (point: WallPoint) => WallPoint): Wall {
  return { ...wall, points: wall.points.map((point) => (point.id === id ? change(point) : point)) };
}

/** A point taken off every path: the points on each side of it are then linked. */
function withPointOffPaths(wall: Wall, id: number): Wall {
  return { ...wall, lines: wall.lines.map((line) => ({ ...line, paths: line.paths.map((path) => path.filter((other) => other !== id)) })) };
}

/** Moves a point to a place of the image as opened: its lines follow it. */
export function withPointMoved(wall: Wall, id: number, centre: Point): Wall {
  return withPointChanged(wall, id, (point) => ({ ...point, centre }));
}

/**
 * Deletes a point: it leaves its paths, which link its neighbours. A point of the detection is kept
 * as removed, so that it does not come back with it.
 */
export function withPointDeleted(wall: Wall, id: number, framed: FramedImage): Wall {
  const point = pointById(wall, id);
  return point === undefined ? wall : withoutPoint(withFoundRemoved(wall, point), id, framed);
}

/** A point of the detection taken off the wall is kept as removed, so that the detection does not bring it back. */
function withFoundRemoved(wall: Wall, { found }: WallPoint): Wall {
  return found === null ? wall : { ...wall, removedFound: [...wall.removedFound, found] };
}

function withoutPoint(wall: Wall, id: number, framed: FramedImage): Wall {
  return settled(tidied({ ...withPointOffPaths(wall, id), points: wall.points.filter((point) => point.id !== id) }), framed);
}

/**
 * A point becomes of another kind: a quickdraw, an anchor or a waypoint. An anchor ends its paths:
 * the points above it on a path leave it, and make a line of their own if they are on no other.
 */
export function withKindChanged(wall: Wall, id: number, kind: WallPointKind, framed: FramedImage): Wall {
  const point = pointById(wall, id);
  if (point === undefined || point.kind === kind) return wall;
  // A waypoint is placed by hand: one made of a point found leaves the detection, which no longer brings a quickdraw back there.
  const isWaypoint = kind === 'waypoint';
  const changed = withPointChanged(isWaypoint ? withFoundRemoved(wall, point) : wall, id, (other) => ({
    ...other,
    kind,
    isDoubtful: false,
    found: isWaypoint ? null : other.found,
  }));
  const endedAtAnchor = (path: number[]) => (kind === 'anchor' && path.includes(id) ? path.slice(0, path.indexOf(id) + 1) : path);
  const lines = changed.lines.map((line) => ({ ...line, paths: line.paths.map(endedAtAnchor) }));
  return settled(tidied({ ...changed, lines }), framed);
}

/**
 * The kinds a point can be made: an anchor only at the top of a path, or on no line (lower, it would
 * cut its line in two); a waypoint only on a line, since a waypoint on no line is deleted.
 */
export function kindsToChangeTo(wall: Wall, id: number): WallPointKind[] {
  const point = pointById(wall, id);
  const lines = linesOfPoint(wall, id);
  const isPossible = (kind: WallPointKind): boolean => {
    switch (kind) {
      case 'quickdraw':
        return true;
      case 'waypoint':
        return lines.length > 0;
      case 'anchor':
        return lines.length === 0 || lines.some((line) => line.paths.some((path) => path.at(-1) === id));
    }
  };
  return point === undefined ? [] : WALL_POINT_KINDS.filter((kind) => kind !== point.kind && isPossible(kind));
}

/** A doubtful point, looked at: it is no longer doubtful. */
export function withPointValidated(wall: Wall, id: number): Wall {
  return withPointChanged(wall, id, (point) => ({ ...point, isDoubtful: false }));
}

/** Places worth a look, looked at and found right, one or all those of a kind: they are no longer told. */
export function withSuspectsDismissed(wall: Wall, dismissals: DismissedSuspect[]): Wall {
  return { ...wall, dismissedSuspects: [...wall.dismissedSuspects, ...dismissals] };
}

/** A quickdraw or a waypoint leaves its lines for another, where it makes it the least longer. */
export function withPointMovedToLine(wall: Wall, id: number, lineId: number, framed: FramedImage): Wall {
  const left = tidied(withPointOffPaths(wall, id));
  const line = lineById(left, lineId);
  const { upright, spacing } = measuresOf(left.points, framed);
  if (line === undefined || spacing === null) return wall;
  const at = upright.get(id)!.at;
  const shortest = insertionPlaces(line, at, upright, spacing).sort((first, second) => first.lengthening - second.lengthening)[0];
  const insertion = shortest ?? { below: null, above: mainPath(line)[0] ?? null };
  return settled(withLineChanged(left, lineId, (other) => lineWithInserted(other, id, insertion)), framed);
}

/**
 * A point linked to a path: a point of the wall, by its id; a point set aside by the tracing, kept;
 * or a point added where the detection found none, at a place of the image as opened.
 */
export type PathPoint =
  | { what: 'point'; id: number }
  | { what: 'setAside'; box: PointBox }
  | { what: 'added'; kind: WallPointKind; centre: Point };

/**
 * Where points are linked from, up: a point of a line, and the path it is the top of, which goes
 * on; with none (pathIndex null), a new path, a branch or a detour, leaves the line at this point.
 */
export interface LinkStart {
  lineId: number;
  from: number;
  pathIndex: number | null;
}

/** Points linked to a path by hand: the wall they make, and the path, by its line and its index, with its points. */
export interface LinkedPath {
  wall: Wall;
  lineId: number;
  pathIndex: number;
  path: number[];
}

/**
 * Links points to a line from one of its points, up to an anchor: the path it is the top of goes
 * on, or else a new path leaves the first path of the line through it there. Null when nothing is
 * linked: the points are on the path already.
 */
export function withPathContinued(wall: Wall, { lineId, from, pathIndex }: LinkStart, following: PathPoint[], framed: FramedImage): LinkedPath | null {
  const line = lineById(wall, lineId);
  if (line === undefined) return null;
  if (pathIndex !== null) {
    const path = line.paths[pathIndex];
    return path === undefined ? null : withPathSet(wall, line, pathIndex, path, following, framed);
  }
  const source = line.paths.find((path) => path.includes(from));
  return source === undefined ? null : withPathSet(wall, line, line.paths.length, source.slice(0, source.indexOf(from) + 1), following, framed);
}

/**
 * The line that linking down from an anchor goes on: a top-rope line up to it, with a single path,
 * goes on down from its bottom, its anchor or its lowest waypoint. With none, the first point linked
 * makes a line from the anchor.
 */
export function topRopeLineOf(wall: Wall, anchorId: number, framed: FramedImage): Line | undefined {
  const upright = uprightPoints(wall.points, framed);
  return linesOfPoint(wall, anchorId).find((line) => line.paths.length === 1 && mainPath(line).at(-1) === anchorId && isTopRope(line, upright));
}

/**
 * Links a point under the bottom of a line made down from an anchor, point after point: the first
 * point makes it, from the anchor, unless the anchor is a top-rope line, which goes on down. Such a
 * line has a single path, and its disc goes back under its bottom. Null for a point on it already.
 */
export function withLinkedBelow(wall: Wall, lineId: number | null, anchorId: number, below: PathPoint, framed: FramedImage): LinkedPath | null {
  const line = lineById(wall, lineId);
  const path = line?.paths[0] ?? [anchorId];
  if (below.what === 'point' && path.includes(below.id)) return null;
  const { wall: withPoint, ids } = withPathPoints(wall, [below], framed);
  const linked = [...ids, ...path];
  const { lines, takenComment } = withoutLinesTakenWhole(withPoint.lines, line?.id, linked);
  if (line === undefined) {
    const made = withNewLine({ ...withPoint, lines }, linked);
    const madeId = made.lines.at(-1)!.id;
    return { wall: withLineChanged(made, madeId, (other) => ({ ...other, comment: takenComment })), lineId: madeId, pathIndex: 0, path: linked };
  }
  const changed = withLineChanged({ ...withPoint, lines }, line.id, (other) => ({
    ...other,
    paths: [linked],
    discPlace: null,
    comment: mergedComment(other.comment, takenComment),
  }));
  return { wall: changed, lineId: line.id, pathIndex: 0, path: linked };
}

/**
 * Sets a path of a line, at its index (a new one at the end): a start, then the points that follow.
 * The points set aside or added on the way become points of the wall, on this path only. A point
 * already on the path is not taken again.
 */
function withPathSet(wall: Wall, line: Line, pathIndex: number, start: number[], following: PathPoint[], framed: FramedImage): LinkedPath | null {
  const onStart = new Set(start);
  const { wall: withPoints, ids } = withPathPoints(wall, following.filter((point) => point.what !== 'point' || !onStart.has(point.id)), framed);
  if (ids.length === 0) return null;
  const path = [...start, ...ids];
  const paths = [...line.paths.slice(0, pathIndex), path, ...line.paths.slice(pathIndex + 1)];
  const { lines, takenComment } = withoutLinesTakenWhole(withPoints.lines, line.id, path);
  const changed = withLineChanged({ ...withPoints, lines }, line.id, (other) => ({ ...other, paths, comment: mergedComment(other.comment, takenComment) }));
  return { wall: changed, lineId: line.id, pathIndex, path };
}

/**
 * The lines but the one linked to that a path linked takes whole are no longer lines: each was a
 * quickdraw or a waypoint alone, or a branch taken for a line, now part of the line linked to. Their
 * comments, joined, are for it.
 */
function withoutLinesTakenWhole(lines: Line[], linkedLineId: number | undefined, path: number[]): { lines: Line[]; takenComment: string | null } {
  const onPath = new Set(path);
  const isTaken = (line: Line) => line.id !== linkedLineId && line.paths.flat().every((id) => onPath.has(id));
  const takenComment = lines.filter(isTaken).reduce<string | null>((joined, { comment }) => mergedComment(joined, comment), null);
  return { lines: lines.filter((line) => !isTaken(line)), takenComment };
}

/** The points linked to a path, by their ids: those set aside are kept, those added are placed. */
function withPathPoints(wall: Wall, following: PathPoint[], framed: FramedImage): { wall: Wall; ids: number[] } {
  let made = wall;
  const ids = following.map((point) => {
    if (point.what === 'point') return point.id;
    const madePoint: WallPoint =
      point.what === 'setAside'
        ? keptPoint(made, point.box)
        : newPoint(made, point.kind, point.centre, framed);
    const setAside = point.what === 'setAside' ? made.setAside.filter((box) => !isSameBox(box, point.box)) : made.setAside;
    made = { ...made, points: [...made.points, madePoint], setAside, nextId: made.nextId + 1 };
    return madePoint.id;
  });
  return { wall: made, ids };
}

/** Deletes a path that is not the main path of its line: its own points make a line of their own. */
export function withPathDeleted(wall: Wall, lineId: number, pathIndex: number, framed: FramedImage): Wall {
  if (pathIndex === 0) return wall;
  return settled(tidied(withLineChanged(wall, lineId, (line) => ({ ...line, paths: line.paths.filter((_, index) => index !== pathIndex) }))), framed);
}

/**
 * Deletes a line, with its points on no other line: taken for a line by mistake, they do not come
 * back with the detection. The other lines keep their points and their numbers.
 */
export function withLineDeleted(wall: Wall, lineId: number): Wall {
  const line = lineById(wall, lineId);
  if (line === undefined) return wall;
  const lines = wall.lines.filter((other) => other.id !== lineId);
  const onOtherLines = idsOnLines(lines);
  const deleted = new Set(line.paths.flat().filter((id) => !onOtherLines.has(id)));
  const left = { ...wall, points: wall.points.filter(({ id }) => !deleted.has(id)), lines };
  return wall.points.filter(({ id }) => deleted.has(id)).reduce(withFoundRemoved, left);
}

/**
 * Cuts a line between two points next to each other on its main path: the line keeps what is
 * below, with its number; what is above makes a new line, with the paths that go through the cut.
 * The new line goes up to the anchor, and so has the disc: the comment of the disc goes with it.
 */
export function withLineCut(wall: Wall, lineId: number, { below, above }: { below: number; above: number }): Wall {
  const line = lineById(wall, lineId);
  if (line === undefined || !hasLink(mainPath(line), below, above)) return wall;
  const main = mainPath(line);
  const goesThrough = (path: number[]) => hasLink(path, below, above);
  const lower: Line = {
    ...line,
    paths: [main.slice(0, main.indexOf(below) + 1), ...line.paths.slice(1).filter((path) => !goesThrough(path))],
    comment: null,
  };
  const upper: Line = {
    id: wall.nextId,
    number: nextNumber(wall.lines),
    paths: line.paths.filter(goesThrough).map((path) => path.slice(path.indexOf(above))),
    discPlace: null,
    comment: line.comment,
  };
  const cut = withLineChanged(wall, lineId, () => lower);
  return { ...cut, lines: [...cut.lines, upper], nextId: wall.nextId + 1 };
}

/**
 * Merges two lines into one, which keeps the number and the disc of the first, unless only the
 * second has a disc: the number seen on the wall stays, the one of a line without disc is unseen.
 * It keeps the comments of both, the one of the line whose disc it keeps first.
 * The merged line has the quickdraws and waypoints of the lower one, then those of the upper one,
 * up to the anchor of the upper one, or else of the lower one. The other paths of the upper line
 * now start from the bottom of the lower one.
 */
export function withLinesMerged(wall: Wall, firstId: number, secondId: number, framed: FramedImage): Wall {
  const first = lineById(wall, firstId);
  const second = lineById(wall, secondId);
  if (first === undefined || second === undefined || firstId === secondId) return wall;
  const upright = uprightPoints(wall.points, framed);
  const [kept, other] = hasDisc(first, upright) || !hasDisc(second, upright) ? [first, second] : [second, first];
  const bottomY = (line: Line) => upright.get(mainPath(line)[0]!)!.at.y;
  const [lower, upper] = bottomY(kept) >= bottomY(other) ? [kept, other] : [other, kept];
  const isAnchor = (id: number) => upright.get(id)?.kind === 'anchor';
  const lowerUnderAnchor = mainPath(lower).filter((id) => !isAnchor(id));
  // Lines that share points, a path linked through the other line, take each of them once.
  const onLower = new Set(lowerUnderAnchor);
  const upperPaths = upper.paths.map((path) => path.filter((id) => !onLower.has(id)));
  const upperMain = upperPaths[0] ?? [];
  const lowerAnchor = mainPath(lower).filter(isAnchor);
  const main = [...lowerUnderAnchor, ...upperMain, ...(upperMain.some(isAnchor) ? [] : lowerAnchor)];
  const merged: Line = {
    ...kept,
    paths: [main, ...lower.paths.slice(1), ...upperPaths.slice(1).map((path) => [...lowerUnderAnchor, ...path])],
    comment: mergedComment(kept.comment, other.comment),
  };
  const withoutOther = { ...wall, lines: wall.lines.filter((line) => line.id !== other.id) };
  return settled(tidied(withLineChanged(withoutOther, kept.id, () => merged)), framed);
}

/** Writes the comment of a point; an empty one takes it away. */
export function withPointComment(wall: Wall, id: number, text: string): Wall {
  const point = pointById(wall, id);
  const comment = commentOf(text);
  return point === undefined || point.comment === comment ? wall : withPointChanged(wall, id, (other) => ({ ...other, comment }));
}

/** Writes the comment of the disc of a line; an empty one takes it away. */
export function withLineComment(wall: Wall, lineId: number, text: string): Wall {
  const line = lineById(wall, lineId);
  const comment = commentOf(text);
  return line === undefined || line.comment === comment ? wall : withLineChanged(wall, lineId, (other) => ({ ...other, comment }));
}

/** A comment as kept: without the spaces around it, and none for an empty one. */
function commentOf(text: string): string | null {
  const trimmed = text.trim();
  return trimmed === '' ? null : trimmed;
}

/** The comments of two lines made one: both, the one of the line kept first; once when they are the same. */
function mergedComment(kept: string | null, other: string | null): string | null {
  if (kept === null || other === null || kept === other) return kept ?? other;
  return `${kept}${MERGED_COMMENTS_SEPARATOR}${other}`;
}

/** Gives a line another number. */
export function withNumber(wall: Wall, lineId: number, number: number): Wall {
  return withLineChanged(wall, lineId, (line) => ({ ...line, number }));
}

/**
 * Numbers the other lines from a line at one end of the row of discs, given from the left: from
 * the leftmost, the others follow to the right; from the rightmost, they follow to the left. The
 * lines without a disc come after them, so that their numbers, unseen, take none of the row.
 */
export function withOthersRenumbered(wall: Wall, lineId: number, row: number[], withoutDisc: number[]): Wall {
  const line = lineById(wall, lineId);
  const position = row.indexOf(lineId);
  if (line === undefined || (position !== 0 && position !== row.length - 1)) return wall;
  const order = [...(position === 0 ? row : [...row].reverse()), ...withoutDisc];
  const numbers = new Map(order.map((id, index) => [id, line.number + index]));
  return { ...wall, lines: wall.lines.map((other) => ({ ...other, number: numbers.get(other.id) ?? other.number })) };
}

/** Puts the disc of a line at a place of the image as opened, or back to its automatic place (null). */
export function withDiscPlace(wall: Wall, lineId: number, discPlace: Point | null): Wall {
  return withLineChanged(wall, lineId, (line) => ({ ...line, discPlace }));
}

/**
 * Puts the discs of the other lines at the height of the disc of a line, in the upright image,
 * each under its own line as it is now: they are then placed by hand. The discs are given as they
 * are shown, in the upright image.
 */
export function withDiscsAligned(wall: Wall, lineId: number, discs: Map<number, Point>, { framing, image }: FramedImage): Wall {
  const height = discs.get(lineId)?.y;
  if (height === undefined) return wall;
  const lines = wall.lines.map((line) => {
    const disc = discs.get(line.id);
    return line.id === lineId || disc === undefined ? line : { ...line, discPlace: fromUpright({ x: disc.x, y: height }, framing, image) };
  });
  return { ...wall, lines };
}

/** An anchor on no line becomes a top-rope line: the anchor alone, and a disc. */
export function withTopRopeLine(wall: Wall, anchorId: number): Wall {
  return linesOfPoint(wall, anchorId).length > 0 ? wall : withNewLine(wall, [anchorId]);
}

/**
 * The wall, after the detection changed: the points it found in addition join the lines, or start
 * one, like points added by hand (a doubtful one only when it joins a line); the points it no
 * longer finds leave them. A point found again is the same point, even if its box shifted a
 * little: it follows its box, unless it was moved by hand. What was set by hand stays: a point
 * removed or set aside stays so, even when the detection no longer finds it for a while.
 */
export function adaptedToDetection(wall: Wall, shown: ShownPoint[], framed: FramedImage): Wall {
  const foundPoints = wall.points.flatMap((point) => (point.found === null ? [] : [{ point, found: point.found }]));
  const known = [...foundPoints.map(({ found }) => found), ...wall.removedFound, ...wall.setAside];
  const pairs = pairedWithShown(known, shown);
  const foundAgain = (box: PointBox): PointBox | undefined => {
    const again = pairs.get(box);
    return again === undefined ? undefined : boxOf(again);
  };
  const hasShifted = known.some((box) => {
    const again = foundAgain(box);
    return again !== undefined && !isSameBox(again, box);
  });
  const gone = foundPoints.filter(({ found }) => !pairs.has(found));
  const pairedShown = new Set(pairs.values());
  const added = shown.filter((point) => !pairedShown.has(point));
  if (gone.length === 0 && added.length === 0 && !hasShifted) return wall;

  let adapted: Wall = {
    ...wall,
    points: wall.points.map((point) => {
      const again = point.found === null ? undefined : foundAgain(point.found);
      return again === undefined ? point : followingItsBox(point, again);
    }),
    removedFound: wall.removedFound.map((box) => foundAgain(box) ?? box),
    setAside: wall.setAside.map((box) => foundAgain(box) ?? box),
  };
  for (const { point } of gone) adapted = withoutPoint(adapted, point.id, framed);
  for (const point of added) adapted = withFoundPointAdded(adapted, foundPoint(adapted.nextId, point, point.isDoubtful), framed);
  return adapted;
}

/**
 * The boxes known to the wall that the points shown find again, each with the point that finds it.
 * The closest pairs come first, and each is paired once at most.
 */
function pairedWithShown(known: PointBox[], shown: ShownPoint[]): Map<PointBox, ShownPoint> {
  const candidates = known.flatMap((box) =>
    shown.flatMap((point) => (isFoundAgain(box, point) ? [{ box, point, apart: distance(box.centre, point.centre) }] : [])),
  );
  const pairs = new Map<PointBox, ShownPoint>();
  const pairedShown = new Set<ShownPoint>();
  for (const { box, point } of candidates.sort((first, second) => first.apart - second.apart)) {
    if (pairs.has(box) || pairedShown.has(point)) continue;
    pairs.set(box, point);
    pairedShown.add(point);
  }
  return pairs;
}

function isFoundAgain(known: PointBox, shown: PointBox): boolean {
  return known.kind === shown.kind && distance(known.centre, shown.centre) <= SAME_POINT_SHARE * Math.max(known.size.width, known.size.height);
}

/** A point found again: it takes its new box, and moves with it unless it was moved by hand. */
function followingItsBox(point: WallPoint, again: PointBox): WallPoint {
  const { centre, size, found } = point;
  const isWhereFound =
    found !== null &&
    centre.x === found.centre.x &&
    centre.y === found.centre.y &&
    size.width === found.size.width &&
    size.height === found.size.height;
  return isWhereFound ? { ...point, centre: again.centre, size: again.size, found: again } : { ...point, found: again };
}

/** A point set aside by the tracing, kept by hand: it joins a line, or starts one, like a point added. */
export function withSetAsideKept(wall: Wall, box: PointBox, framed: FramedImage): Wall {
  const kept = { ...wall, setAside: wall.setAside.filter((other) => !isSameBox(other, box)) };
  return withFoundPointAdded(kept, keptPoint(kept, box), framed);
}

/** A point set aside by the tracing, kept by hand: as found, and no longer doubtful. */
function keptPoint(wall: Wall, box: PointBox): WallPoint {
  return foundPoint(wall.nextId, box, false);
}

function withFoundPointAdded(wall: Wall, point: WallPoint, framed: FramedImage): Wall {
  const added = { ...wall, points: [...wall.points, point], nextId: wall.nextId + 1 };
  if (point.kind === 'anchor') return settled(added, framed);
  const { upright, spacing } = measuresOf(added.points, framed);
  const insertion = spacing === null ? null : nearestInsertion(wall.lines, upright.get(point.id)!.at, upright, spacing);
  if (insertion !== null) return withInserted(added, point.id, insertion);
  if (point.isDoubtful && point.found !== null) return { ...wall, setAside: [...wall.setAside, point.found] };
  return withNewLine(added, [point.id]);
}

/**
 * The wall without what is left of no use: empty paths, paths with no point of their own (the
 * start of another path of their line, or the same as an earlier one), lines with no path left. A
 * main path with no point of its own gives its place to the next path of its line.
 */
function tidied(wall: Wall): Wall {
  const lines = wall.lines.flatMap((line) => {
    const paths = line.paths.filter(
      (path, index) =>
        path.length > 0 &&
        !line.paths.some((other, otherIndex) => otherIndex !== index && startsWith(other, path) && (other.length > path.length || otherIndex < index)),
    );
    return paths.length === 0 ? [] : [{ ...line, paths }];
  });
  return { ...wall, lines };
}

/** Whether a path starts with all the points of another, in the same order. */
function startsWith(path: number[], start: number[]): boolean {
  return start.length <= path.length && start.every((id, index) => path[index] === id);
}

/**
 * The wall once settled: the waypoints left on no line are deleted, since a waypoint only tells
 * where a line goes; a path that goes up to no anchor takes an anchor on no line above its top; the
 * quickdraws left on no line are linked into columns, which make new lines.
 */
function settled(wall: Wall, framed: FramedImage): Wall {
  const kept = withLoneWaypointsDeleted(wall);
  const { upright, spacing } = measuresOf(kept.points, framed);
  return spacing === null ? kept : withLonelyQuickdrawsLined(withOpenTopsAnchored(kept, upright, spacing), upright, spacing);
}

function withLoneWaypointsDeleted(wall: Wall): Wall {
  const onLines = idsOnLines(wall.lines);
  const points = wall.points.filter(({ id, kind }) => kind !== 'waypoint' || onLines.has(id));
  return points.length === wall.points.length ? wall : { ...wall, points };
}

function onNoLine(wall: Wall, points: Placed[]): Placed[] {
  const onLines = idsOnLines(wall.lines);
  return points.filter(({ id }) => !onLines.has(id));
}

/** The paths that go up to no anchor take an anchor on no line above their top: the best links first. */
function withOpenTopsAnchored(wall: Wall, upright: Map<number, UprightPoint>, spacing: number): Wall {
  const loneAnchors = onNoLine(wall, placedOfKind(upright, 'anchor'));
  if (loneAnchors.length === 0) return wall;
  const placeOf = (id: number) => upright.get(id)!.at;
  const openPaths = wall.lines.flatMap((line) => line.paths).filter((path) => !endsAtAnchor(path, upright));
  const tops: Column[] = [...new Map(openPaths.map((path) => [path.at(-1)!, path])).entries()].map(([top, path]) => ({
    quickdraws: [{ id: top, at: placeOf(top) }],
    anchor: null,
    topDirection: pathDirectionAtTop(path, placeOf),
  }));
  attachAnchors(tops, loneAnchors, spacing);
  const anchorOfTop = new Map(tops.flatMap(({ quickdraws, anchor }) => (anchor === null ? [] : [[quickdraws[0]!.id, anchor.id]])));
  const anchored = (path: number[]) => {
    const anchor = anchorOfTop.get(path.at(-1)!);
    return anchor === undefined ? path : [...path, anchor];
  };
  return { ...wall, lines: wall.lines.map((line) => ({ ...line, paths: line.paths.map(anchored) })) };
}

/** The quickdraws on no line, linked into columns: each makes a new line, with the anchor on no line above it, if any. */
function withLonelyQuickdrawsLined(wall: Wall, upright: Map<number, UprightPoint>, spacing: number): Wall {
  const lonely = onNoLine(wall, placedOfKind(upright, 'quickdraw'));
  if (lonely.length === 0) return wall;
  const loneAnchors = onNoLine(wall, placedOfKind(upright, 'anchor'));
  const columns = columnsOfQuickdraws(lonely, loneAnchors, spacing);
  attachAnchors(columns, loneAnchors, spacing);
  return columns.reduce((lined, column) => withNewLine(lined, columnPath(column)), wall);
}
