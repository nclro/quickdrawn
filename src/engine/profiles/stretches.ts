import type { Point } from '../geometry';
import { pathLinks, pathsMainFirst, type UprightPoint, type Wall } from '../lines/wall';

/**
 * A stretch by its two ends: a point of a path, and the next one above it. The disc of a line is
 * on no path: it shows the number of the line, wherever it is put, and starts no stretch.
 */
export interface StretchEnds {
  below: number;
  top: number;
}

/** A stretch of a line, from a point up to the next one. */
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
  return `${below}-${top}`;
}

/**
 * The stretches along a path, by their ends, from the bottom up: the one at an index starts from
 * the point at that index. A path of its anchor alone, a top rope without waypoints, has none.
 */
export function endsOfPath(path: number[]): StretchEnds[] {
  return pathLinks(path).map(({ below, above }) => ({ below, top: above }));
}

/** The stretches along a path, by their keys, from the bottom up. */
export function keysOfPath(path: number[]): string[] {
  return endsOfPath(path).map(stretchKey);
}

/** The stretches of the lines of a wall, each once: a stretch on several paths belongs to the first of them, the main paths of the lines first. */
export function stretchesOf(wall: Wall, upright: Map<number, UprightPoint>): Stretch[] {
  const stretches = new Map<string, Stretch>();
  for (const { line, path } of pathsMainFirst(wall.lines)) {
    for (const { below, top } of endsOfPath(path)) {
      const key = stretchKey({ below, top });
      const from = upright.get(below)?.at;
      const to = upright.get(top)?.at;
      if (stretches.has(key) || from === undefined || to === undefined) continue;
      stretches.set(key, { key, below, top, lineId: line.id, from, to });
    }
  }
  return [...stretches.values()];
}
