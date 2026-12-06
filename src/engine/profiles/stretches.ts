import type { Point } from '../geometry';
import { mainPath, type UprightPoint, type Wall } from '../lines/wall';

/** The disc of a line, by the id of the line: where the paths of the line start from. */
export interface LineDisc {
  discOf: number;
}

/**
 * A stretch by its two ends: the point it starts from, or the disc of its line, and the point it
 * goes up to. Two lines up to the same first point, such as two top ropes on the same anchor,
 * have each their own stretch, from their own disc.
 */
export interface StretchEnds {
  below: number | LineDisc;
  top: number;
}

/** A stretch of a line, from the point below, or from the disc, up to a point. */
export interface Stretch extends StretchEnds {
  /** Tells it from any other: made of its two ends. */
  key: string;
  /** The line that draws it: the first through it, by its main path first. */
  lineId: number;
  /** Its ends, in the upright image. */
  from: Point;
  to: Point;
}

/**
 * The text that tells a stretch from any other, from its two ends: two paths through the same top
 * point, from two points below, are two stretches; the detour of a line that joins the points of
 * another one has its own stretch up to them.
 */
export function stretchKey({ below, top }: StretchEnds): string {
  return typeof below === 'number' ? `${below}-${top}` : `disc${below.discOf}-${top}`;
}

/** The stretches along a path of a line, by their ends, from its disc up: the one at the index of a point goes up to it. */
export function endsOfPath(lineId: number, path: number[]): StretchEnds[] {
  return path.map((top, index) => ({ below: index === 0 ? { discOf: lineId } : path[index - 1]!, top }));
}

/** The stretches along a path of a line, by their keys, from its disc up. */
export function keysOfPath(lineId: number, path: number[]): string[] {
  return endsOfPath(lineId, path).map(stretchKey);
}

/** Where a stretch starts, in the upright image: its point below, or the disc of its line; undefined when it is not there. */
export function placeBelow(below: number | LineDisc, upright: Map<number, UprightPoint>, discs: Map<number, Point>): Point | undefined {
  return typeof below === 'number' ? upright.get(below)?.at : discs.get(below.discOf);
}

/**
 * The stretches of the lines of a wall, each once: a stretch on several paths belongs to the first
 * of them, the main paths of the lines first. The lowest point of a line without a disc has none:
 * nothing is under it yet.
 */
export function stretchesOf(wall: Wall, upright: Map<number, UprightPoint>, discs: Map<number, Point>): Stretch[] {
  const mainPathsFirst = [
    ...wall.lines.map((line) => ({ line, path: mainPath(line) })),
    ...wall.lines.flatMap((line) => line.paths.slice(1).map((path) => ({ line, path }))),
  ];
  const stretches = new Map<string, Stretch>();
  for (const { line, path } of mainPathsFirst) {
    for (const { below, top } of endsOfPath(line.id, path)) {
      const key = stretchKey({ below, top });
      const to = upright.get(top)?.at;
      const from = placeBelow(below, upright, discs);
      if (stretches.has(key) || to === undefined || from === undefined) continue;
      stretches.set(key, { key, below, top, lineId: line.id, from, to });
    }
  }
  return [...stretches.values()];
}
