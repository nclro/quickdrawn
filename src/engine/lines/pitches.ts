import { middleAlong, type Point } from '../geometry';
import { anchorNames, branchLetter, isBranchName } from './anchorNames';
import { anchorIds, type Line, type UprightPoint, type Wall } from './wall';

/**
 * The pitches of the lines. A multi-pitch route is climbed from its foot up to an anchor, then from
 * that anchor up to the next, and so on: each path of a line is cut after each of its anchors. A
 * pitch is named after its path, followed by its rank on it when the path has several: 7 for a line
 * of one pitch, 21.1, 21.2… for those of a multi-pitch line, 6b.3 for the third of a branch, 24b for
 * a branch of one pitch. The list of the routes gives the routes of each pitch by this name, and the
 * plan exported describes the lines by their pitches.
 */

export interface Pitch {
  name: string;
  lineId: number;
  /** Its points, by their ids, from the bottom up: the first of its path, or the anchor the pitch under it ends on, up to its anchor. */
  points: number[];
  /** Whether it starts at the foot of its line, the first of a path, rather than at an anchor. */
  isFromFoot: boolean;
}

/** A line and its pitches. */
export interface LinePitches {
  line: Line;
  /**
   * Each pitch of the line once: those of its main path from the bottom up, then, path after path,
   * those of its other paths that no path before goes through. A section of the wall that two lines
   * go up is a pitch of each, with its own name: 20.2 and 21.2.
   */
  pitches: Pitch[];
  /** The names of the pitches of each path of the line, from the bottom up, in the order of its paths. */
  paths: string[][];
}

/** The pitches of the lines of a wall, in the order of its lines, from the names of its anchors. */
export function wallPitches(wall: Wall, names: Map<number, string> = anchorNames(wall)): LinePitches[] {
  const anchors = anchorIds(wall);
  return wall.lines.map((line) => linePitches(line, anchors, names));
}

function linePitches(line: Line, anchors: Set<number>, anchorNames: Map<number, string>): LinePitches {
  const pathNames = pathNamesOf(line, anchorNames);
  const pitches: Pitch[] = [];
  const nameOfPoints = new Map<string, string>();
  const paths = line.paths.map((path, pathIndex) => {
    const cut = pitchesOfPath(path, anchors);
    return cut.map((points, rank) => {
      // Two paths of a line go through the same pitch before they part: it keeps the name of the first.
      const key = sectionKey(points);
      const known = nameOfPoints.get(key);
      if (known !== undefined) return known;
      const name = cut.length === 1 ? pathNames[pathIndex]! : `${pathNames[pathIndex]}.${rank + 1}`;
      nameOfPoints.set(key, name);
      pitches.push({ name, lineId: line.id, points, isFromFoot: rank === 0 });
      return name;
    });
  });
  return { line, pitches, paths };
}

/** The names of the pitches that go up a section of the wall, to write beside it: its points, its lines, and the place halfway up it, upright. */
export interface SectionName {
  points: number[];
  lineIds: number[];
  middle: Point;
  text: string;
}

/**
 * The names of the pitches of the lines with a disc that the plan does not show already, by their
 * sections: a pitch named as its line, or as the anchor it goes up to, has its name on the plan, on
 * its disc or over its anchor. The pitches of two lines up the same section are written together:
 * 4.2, 5.2.
 */
export function sectionNames(linePitches: LinePitches[], discs: Map<number, Point>, anchorNames: Map<number, string>, upright: Map<number, UprightPoint>): SectionName[] {
  const bySection = new Map<string, { points: number[]; lineIds: number[]; middle: Point; names: string[] }>();
  for (const { line, pitches } of linePitches.filter(({ line }) => discs.has(line.id))) {
    for (const { name, points } of pitches) {
      if (name === String(line.number) || name === anchorNames.get(points.at(-1)!)) continue;
      const places = points.flatMap((id) => upright.get(id)?.at ?? []);
      if (places.length < 2) continue;
      const section = sectionKey(points);
      const known = bySection.get(section);
      if (known === undefined) bySection.set(section, { points, lineIds: [line.id], middle: middleAlong(places), names: [name] });
      else {
        known.lineIds.push(line.id);
        known.names.push(name);
      }
    }
  }
  return [...bySection.values()].map(({ names, ...section }) => ({ ...section, text: names.join(', ') }));
}

/** What tells a section of the wall from the others, that pitches go up: its points, from the bottom up. */
function sectionKey(points: number[]): string {
  return points.join(' ');
}

/**
 * A path cut after each of its anchors, its pitches from the bottom up; the top of a path up to no
 * anchor yet is a pitch too. A path of its anchor alone, a top-rope line, is one pitch.
 */
export function pitchesOfPath(path: number[], anchors: Set<number>): number[][] {
  if (path.length === 0) return [];
  const pitches: number[][] = [];
  let start = 0;
  path.forEach((id, index) => {
    if (index > start && anchors.has(id)) {
      pitches.push(path.slice(start, index + 1));
      start = index;
    }
  });
  if (start < path.length - 1 || pitches.length === 0) pitches.push(path.slice(start));
  return pitches;
}

/**
 * The name of each path of a line: its number for the main path; for another path, the name of its
 * anchor when it is that of a branch of the line, 24b, or else its number and the first letter no
 * path of the line has yet, as a detour up to the anchor of another line has.
 */
function pathNamesOf(line: Line, anchorNames: Map<number, string>): string[] {
  const number = String(line.number);
  const taken = new Set<string>();
  const ofBranch = line.paths.map((path, index) => {
    const name = index === 0 ? number : anchorNames.get(path.at(-1)!);
    if (name === undefined || taken.has(name) || (index > 0 && !isBranchName(name, number))) return null;
    taken.add(name);
    return name;
  });
  let rank = 0;
  return ofBranch.map((name) => {
    if (name !== null) return name;
    let letterName = `${number}${branchLetter(rank)}`;
    while (taken.has(letterName)) letterName = `${number}${branchLetter(++rank)}`;
    taken.add(letterName);
    return letterName;
  });
}
