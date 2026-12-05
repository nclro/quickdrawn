import { boxOf, type PointBox, type PointKind } from '../detection/detection';
import { toUpright, turnSize, type Framing } from '../framing/framing';
import type { Point, Size } from '../geometry';
import { median, typicalSpacing, type Placed } from './columns';

/**
 * A quickdraw or an anchor of the wall, kept once whatever the number of lines it serves. Its centre
 * and size are in pixels of the image as opened, like the points of the detection.
 */
export interface WallPoint extends PointBox {
  id: number;
  /** The point of the detection it comes from, as found; null when placed by hand or proposed by the tracing. */
  found: PointBox | null;
  /** Worth a look: doubtful in the detection, or an anchor proposed by the tracing. */
  isDoubtful: boolean;
}

/**
 * A line of the wall: its number, written on its disc, and its paths. A path is a list of points,
 * by their id, from the bottom up to its anchor; the first is the main path, the column of the line.
 * The other paths are branches and detours: they share the start of the main path, then leave it.
 */
export interface Line {
  id: number;
  number: number;
  paths: number[][];
  /** Where the disc was put by hand, in pixels of the image as opened; null: placed automatically. */
  discPlace: Point | null;
}

/**
 * What the step of the lines makes of a wall image, kept with the project. The points the
 * detection found but that are not on the wall are kept, so that they do not come back with it.
 */
export interface Wall {
  points: WallPoint[];
  lines: Line[];
  /** Found by the detection, then removed at this step. */
  removedFound: PointBox[];
  /** Found by the detection as doubtful, and left out by the tracing: aligned with nothing. */
  setAside: PointBox[];
  /** The places worth a look that were looked at, and found right: they are no longer told. */
  dismissedSuspects: DismissedSuspect[];
  /** The id of the next point or line made. */
  nextId: number;
}

/**
 * A place worth a look that can be found right: a large gap between two points, by their ids, or a
 * very short line. The others are errors, told until corrected: a path up to no anchor, two lines
 * with the same number; a doubtful point is validated.
 */
export type DismissedSuspect = { kind: 'gap'; below: number; above: number } | { kind: 'shortLine'; lineId: number };

/** The wall image and how it is framed: the lines are traced on the upright image, where up is up. */
export interface FramedImage {
  image: Size;
  framing: Framing;
}

/** A point of the wall as the detection found it. */
export function foundPoint(id: number, box: PointBox, isDoubtful: boolean): WallPoint {
  const found = boxOf(box);
  return { id, ...found, found, isDoubtful };
}

export const EMPTY_WALL: Wall = { points: [], lines: [], removedFound: [], setAside: [], dismissedSuspects: [], nextId: 1 };

/**
 * Whether the lines of a wall were never traced: it has no point, and none removed or set aside. A
 * wall whose points were all removed was traced: traced anew, it would take them back.
 */
export function isUntraced({ points, removedFound, setAside }: Wall): boolean {
  return points.length === 0 && removedFound.length === 0 && setAside.length === 0;
}

/** A point of the wall, placed in the upright image, and its size there. */
export interface UprightPoint {
  id: number;
  kind: PointKind;
  at: Point;
  size: Size;
}

export function uprightPoints(points: WallPoint[], { image, framing }: FramedImage): Map<number, UprightPoint> {
  return new Map(
    points.map(({ id, kind, centre, size }) => [id, { id, kind, at: toUpright(centre, framing, image), size: turnSize(size, framing) }]),
  );
}

/** What the lines are measured with: the points in the upright image, and the scale of the wall. */
export interface Measures {
  upright: Map<number, UprightPoint>;
  /** Null on a wall with no point. */
  spacing: number | null;
}

export function measuresOf(points: WallPoint[], framed: FramedImage): Measures {
  const upright = uprightPoints(points, framed);
  return { upright, spacing: wallSpacing(upright.values()) };
}

/**
 * The usual distance between two quickdraws of a line, in pixels of the upright image: the scale of
 * the wall, by which the tracing measures every distance. Null on a wall with no point to measure.
 */
export function wallSpacing(points: Iterable<UprightPoint>): number | null {
  const all = [...points];
  const quickdraws = all.filter(({ kind }) => kind === 'quickdraw');
  const pointHeight = median((quickdraws.length > 0 ? quickdraws : all).map(({ size }) => size.height));
  return pointHeight === null ? null : typicalSpacing(quickdraws.map(({ at }) => at), pointHeight);
}

/** An anchor proposed by the tracing, not looked at yet: put by no one, and doubtful until validated. */
export function isProposed({ found, isDoubtful }: WallPoint): boolean {
  return found === null && isDoubtful;
}

export function mainPath(line: Line): number[] {
  return line.paths[0] ?? [];
}

/** A line by its id; none for no id. */
export function lineById(wall: Wall, id: number | null): Line | undefined {
  return wall.lines.find((line) => line.id === id);
}

export function pointById(wall: Wall, id: number): WallPoint | undefined {
  return wall.points.find((point) => point.id === id);
}

/** Whether a line is a top-rope line: an anchor, with no quickdraw under it. */
export function isTopRope(line: Line, points: Map<number, UprightPoint>): boolean {
  const main = mainPath(line);
  return main.length > 0 && main.every((id) => points.get(id)?.kind === 'anchor');
}

/** The links of a path: each two points next to each other on it, from the bottom up. */
export function pathLinks(path: number[]): { below: number; above: number }[] {
  return path.slice(1).map((above, index) => ({ below: path[index]!, above }));
}

/** Whether a path links two points: the one right above the other. */
export function hasLink(path: number[], below: number, above: number): boolean {
  const index = path.indexOf(below);
  return index !== -1 && path[index + 1] === above;
}

/** The lines a point is on, by any of their paths. */
export function linesOfPoint(wall: Wall, pointId: number): Line[] {
  return wall.lines.filter((line) => line.paths.some((path) => path.includes(pointId)));
}

/** The number a new line gets: one more than the highest, so that it is never taken already. */
export function nextNumber(lines: Line[]): number {
  return Math.max(0, ...lines.map((line) => line.number)) + 1;
}

/** The points of a kind, by their id and place in the upright image. */
export function placedOfKind(upright: Map<number, UprightPoint>, kind: PointKind): Placed[] {
  return [...upright.values()].filter((point) => point.kind === kind).map(({ id, at }) => ({ id, at }));
}

export function medianSize(sizes: Size[]): Size | null {
  const width = median(sizes.map(({ width }) => width));
  const height = median(sizes.map(({ height }) => height));
  return width === null || height === null ? null : { width, height };
}
