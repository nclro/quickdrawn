import type { Point } from '../geometry';
import { mainPath, type UprightPoint, type Wall } from '../lines/wall';

/** A stretch by its two ends: the point it starts from, or null for the disc of its line, and the point it goes up to. */
export interface StretchEnds {
  below: number | null;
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
  return `${below ?? 'disc'}-${top}`;
}

/** The stretches along a path, by their ends, from the disc up: the one at the index of a point goes up to it. */
export function endsOfPath(path: number[]): StretchEnds[] {
  return path.map((top, index) => ({ below: index === 0 ? null : path[index - 1]!, top }));
}

/** The stretches along a path, by their keys, from the disc up. */
export function keysOfPath(path: number[]): string[] {
  return endsOfPath(path).map(stretchKey);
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
    for (const { below, top } of endsOfPath(path)) {
      const key = stretchKey({ below, top });
      const to = upright.get(top)?.at;
      const from = below === null ? discs.get(line.id) : upright.get(below)?.at;
      if (stretches.has(key) || to === undefined || from === undefined) continue;
      stretches.set(key, { key, below, top, lineId: line.id, from, to });
    }
  }
  return [...stretches.values()];
}
