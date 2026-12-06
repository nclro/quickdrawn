import type { Line } from '../lines/wall';
import { keysOfPath } from './stretches';

/**
 * The stretches along a line, by their keys, from a place of it: those a profile is given to as
 * the pointer goes up or down the line. A path of a line is a list of points from the bottom up;
 * the stretch at the index of a point goes up to it, from the point before or from the disc. Along
 * a path, the disc is at 0, the point at index k at k + 1, and the stretch up to it spans from k to
 * k + 1.
 */

/** Where a choice along a line starts: one of its points, or one of its stretches. */
export type LinePlace = { kind: 'point'; pointId: number } | { kind: 'stretch'; key: string };

/** The stretches of a line, along all its paths: those it shares with another line too. */
export function stretchesOfLine(line: Line, existingKeys: Set<string>): string[] {
  return keysAlong(line, line.paths, existingKeys);
}

/** The stretches of the paths of a line through a place: those the pointer can reach from it. */
export function stretchesReachable(line: Line, existingKeys: Set<string>, place: LinePlace): string[] {
  return keysAlong(line, line.paths.filter((path) => isOnPath(line, path, place)), existingKeys);
}

/**
 * The stretches from a place of a line to one of its stretches, both included, up or down a path
 * through both. From a point, they start with the stretch on the side of the one reached.
 */
export function stretchesBetween(line: Line, existingKeys: Set<string>, place: LinePlace, reached: string): string[] {
  const path = line.paths.find((points) => isOnPath(line, points, place) && keysOfPath(line.id, points).includes(reached));
  if (path === undefined) return [];
  const keys = keysOfPath(line.id, path);
  const [placeStart, placeEnd] = spanOnPath(line, path, place);
  const reachedIndex = keys.indexOf(reached);
  const first = Math.min(placeStart, reachedIndex);
  const last = Math.max(placeEnd, reachedIndex + 1) - 1;
  return keys.slice(first, last + 1).filter((key) => existingKeys.has(key));
}

/** The stretch a place stands for alone: a stretch itself, or the stretch up to a point. */
export function stretchOfPlace(line: Line, existingKeys: Set<string>, place: LinePlace): string | null {
  const key = place.kind === 'stretch' ? place.key : keyUpTo(line, place.pointId);
  return key !== undefined && existingKeys.has(key) ? key : null;
}

/** The stretches along some paths of a line, each once, those that are there. */
function keysAlong(line: Line, paths: number[][], existingKeys: Set<string>): string[] {
  return [...new Set(paths.flatMap((path) => keysOfPath(line.id, path)))].filter((key) => existingKeys.has(key));
}

/** The stretch up to a point, on the first path of the line through it. */
function keyUpTo(line: Line, pointId: number): string | undefined {
  const path = line.paths.find((points) => points.includes(pointId));
  return path === undefined ? undefined : keysOfPath(line.id, path)[path.indexOf(pointId)];
}

function isOnPath(line: Line, path: number[], place: LinePlace): boolean {
  return place.kind === 'point' ? path.includes(place.pointId) : keysOfPath(line.id, path).includes(place.key);
}

/** Where a place lies along a path of a line, from its start to its end: a stretch spans one, a point none. */
function spanOnPath(line: Line, path: number[], place: LinePlace): [number, number] {
  if (place.kind === 'point') {
    const position = path.indexOf(place.pointId) + 1;
    return [position, position];
  }
  const index = keysOfPath(line.id, path).indexOf(place.key);
  return [index, index + 1];
}
