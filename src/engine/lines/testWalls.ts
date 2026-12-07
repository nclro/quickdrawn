/** Small walls made up for the tests of the lines: columns of quickdraws, 60 pixels apart, under a row of anchors. */
import type { PointKind, ShownPoint } from '../detection/detection';
import { initialFraming } from '../framing/framing';
import type { Point } from '../geometry';
import { withKindChanged, withLinkedBelow, withPathContinued, type PathPoint } from './corrections';
import { measuresWithDiscs } from './discs';
import { suspectsOf, type Suspect } from './suspects';
import { tracedWall } from './trace';
import { idsOnLines, mainPath, type FramedImage, type Line, type Wall } from './wall';

export const IMAGE = { width: 1000, height: 800 };
export const FRAMED: FramedImage = { image: IMAGE, framing: initialFraming(IMAGE) };
/** The height of the anchors, and of the quickdraws from the top down: 60 pixels apart. */
export const ANCHOR_ROW = 200;
export const QUICKDRAW_ROWS = [260, 320, 380, 440, 500];

const SIZES: Record<PointKind, { width: number; height: number }> = {
  quickdraw: { width: 10, height: 26 },
  anchor: { width: 20, height: 26 },
};

export function shown(kind: PointKind, x: number, y: number, isDoubtful = false): ShownPoint {
  return { kind, centre: { x, y }, size: SIZES[kind], isDoubtful, isDrawn: false };
}

/** A straight column of quickdraws at a place across the wall, and its anchor above it unless told otherwise. */
export function column(x: number, { withAnchor = true, rows = QUICKDRAW_ROWS } = {}): ShownPoint[] {
  return [...rows.map((y) => shown('quickdraw', x, y)), ...(withAnchor ? [shown('anchor', x, ANCHOR_ROW)] : [])];
}

/** The id of the point at a place. */
export function idAt(wall: Wall, x: number, y: number): number {
  const point = wall.points.find(({ centre }) => centre.x === x && centre.y === y);
  if (point === undefined) throw new Error(`No point at ${x}, ${y}`);
  return point.id;
}

export function lineNumbered(wall: Wall, number: number): Line {
  const line = wall.lines.find((other) => other.number === number);
  if (line === undefined) throw new Error(`No line ${number}`);
  return line;
}

/** Three lines, at 100, 200 and 300 across. */
export function threeLines(): Wall {
  return tracedWall([...column(100), ...column(200), ...column(300)], FRAMED);
}

/** Lines 1 and 2, and the top-rope line 3, on the anchor at 300. */
export function twoLinesAndTopRope(): Wall {
  return tracedWall([...column(100), ...column(200), shown('anchor', 300, ANCHOR_ROW)], FRAMED);
}

/** A top-rope line, by its number, linked down from its anchor through waypoints, at places of the image, from the top down. */
export function topRopeThrough(wall: Wall, number: number, ...waypoints: Point[]): Wall {
  const line = lineNumbered(wall, number);
  const anchorId = mainPath(line).at(-1)!;
  return waypoints.reduce((linked, centre) => withLinkedBelow(linked, line.id, anchorId, { what: 'added', kind: 'waypoint', centre }, FRAMED)!.wall, wall);
}

/** Points of the wall linked one after the other to a path. */
export function clicked(...ids: number[]): PathPoint[] {
  return ids.map((id) => ({ what: 'point', id }));
}

/** A new path, a branch or a detour, leaves a line at one of its points. */
export function branched(wall: Wall, lineId: number, from: number, following: PathPoint[]): Wall {
  return withPathContinued(wall, { lineId, from, pathIndex: null }, following, FRAMED)!.wall;
}

/** A detour from a line, at a place of its column, up the quickdraws of the line at 200 to its anchor. */
export function withDetourUp200(wall: Wall, lineNumber: number, forkX: number): Wall {
  return branched(wall, lineNumbered(wall, lineNumber).id, idAt(wall, forkX, 380), clicked(idAt(wall, 200, 320), idAt(wall, 200, 260), idAt(wall, 200, ANCHOR_ROW)));
}

/** Lines 1 to 4, and the top-rope line 5, on the anchor at 500. */
export function columnsAndTopRope(): Wall {
  return tracedWall([...column(100), ...column(200), ...column(300), ...column(400), shown('anchor', 500, ANCHOR_ROW)], FRAMED);
}

/** The wall, the line of the second number gone, and its column a branch of the line of the first, from its second quickdraw. */
export function withBranch(wall: Wall, number: number, branchTo: number): Wall {
  const [line, gone] = [lineNumbered(wall, number), lineNumbered(wall, branchTo)];
  const branch = [...mainPath(line).slice(0, 2), ...mainPath(gone).slice(2)];
  const lines = wall.lines.filter(({ id }) => id !== gone.id).map((other) => (other.id === line.id ? { ...other, paths: [...other.paths, branch] } : other));
  return { ...wall, lines };
}

/** Lines 1 to 3, the third with a branch to the right, up to the anchor at 400, where line 4 was, and the top-rope line 5, on the anchor at 500. */
export function wallWithEveryKindOfPath(): Wall {
  return withBranch(columnsAndTopRope(), 3, 4);
}

/** The same wall, line 1 stopped under its anchor: it has no disc. */
export function withLineOneWithoutAnchor(wall: Wall): Wall {
  return { ...wall, lines: wall.lines.map((line) => (line.number === 1 ? { ...line, paths: [mainPath(line).slice(0, -1)] } : line)) };
}

/** The paths of a line as places, "x,y", from the bottom up. */
export function pathPlaces(wall: Wall, line: Line): string[][] {
  const places = new Map(wall.points.map(({ id, centre }) => [id, `${Math.round(centre.x)},${Math.round(centre.y)}`]));
  return line.paths.map((path) => path.map((id) => places.get(id)!));
}

/** The discs of the lines of a wall, by the id of their line, as they are shown, in the upright image. */
export function discsOf(wall: Wall, framed = FRAMED): Map<number, Point> {
  return measuresWithDiscs(wall, framed).discs;
}

/** The places worth a look on a wall. */
export function suspectsFound(wall: Wall, framed = FRAMED): Suspect[] {
  const { upright, spacing, discs } = measuresWithDiscs(wall, framed);
  return suspectsOf(wall, upright, spacing!, discs);
}

/** The places of a straight column, "x,y", from the bottom up, with its anchor. */
export function columnPlaces(x: number, { withAnchor = true, rows = QUICKDRAW_ROWS } = {}): string[] {
  return [...[...rows].reverse().map((y) => `${x},${y}`), ...(withAnchor ? [`${x},${ANCHOR_ROW}`] : [])];
}

/** The points at these places made anchors in the middle of their paths: their lines go on through them, a pitch after another. */
export function withMiddleAnchors(wall: Wall, ...places: [number, number][]): Wall {
  return places.reduce((changed, [x, y]) => withKindChanged(changed, idAt(changed, x, y), 'anchor', FRAMED), wall);
}

/**
 * Multi-pitch lines: line 1, at 100, of two pitches, with an anchor at 380; line 2 from its foot,
 * at 200, across to this anchor, then up line 1, its second pitch the same section as that of line
 * 1; line 3, at 300, of two pitches, with an anchor at 440, and a branch from it up to the anchor at
 * 360: a variant of its second pitch.
 */
export function multiPitchWall(): Wall {
  const traced = tracedWall([...column(100), ...column(200), ...column(300), ...column(360, { rows: [260, 320] })], FRAMED);
  const wall = withMiddleAnchors(traced, [100, 380], [300, 440]);
  const [first, second, third, variant] = [1, 2, 3, 4].map((number) => lineNumbered(wall, number));
  const across = [...mainPath(second!).slice(0, 2), ...mainPath(first!).slice(2)];
  const branch = [...mainPath(third!).slice(0, 2), ...mainPath(variant!)];
  const lines = wall.lines
    .filter(({ id }) => id !== variant!.id)
    .map((line) => (line.id === second!.id ? { ...line, paths: [across] } : line.id === third!.id ? { ...line, paths: [...line.paths, branch] } : line));
  const used = idsOnLines(lines);
  return { ...wall, lines, points: wall.points.filter(({ id }) => used.has(id)) };
}
