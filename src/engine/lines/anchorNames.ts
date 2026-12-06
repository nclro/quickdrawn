import { mainPath, type Line, type Wall } from './wall';

/** The letters given to the anchors of the other paths of a line, after its number: 24b, 24c… */
const BRANCH_LETTERS = 'bcdefghijklmnopqrstuvwxyz';

/**
 * The name of each anchor a path goes up to, by the id of its point: what the list of the routes
 * writes to tell where a route ends. The anchor of the main path of a line takes its number; an
 * anchor that only other paths go up to, the number of the first line of them, by number, and a
 * letter, in the order its paths were traced. A correction of the lines can change names: a path
 * of a line of a lower number up to the anchor of a branch gives it the number of that line, and
 * shifts the letters of the branches of the other; a branch deleted shifts the letters of those
 * traced after it. The list of the routes keeps the names of when it was loaded, to tell it.
 */
export function anchorNames(wall: Wall): Map<number, string> {
  const anchors = new Set(wall.points.filter(({ kind }) => kind === 'anchor').map(({ id }) => id));
  const byNumber = [...wall.lines].sort((first, second) => first.number - second.number);
  const names = new Map<number, string>();
  for (const line of byNumber) {
    const top = mainPath(line).at(-1);
    if (top !== undefined && anchors.has(top) && !names.has(top)) names.set(top, String(line.number));
  }
  for (const line of byNumber) {
    let lettersGiven = 0;
    for (const path of line.paths.slice(1)) {
      const top = path.at(-1);
      if (top === undefined || !anchors.has(top) || names.has(top)) continue;
      names.set(top, `${line.number}${branchLetter(lettersGiven)}`);
      lettersGiven++;
    }
  }
  return names;
}

/** The letter of the anchor of a branch, from b; past z, its rank from 2, which no wall should need. */
function branchLetter(rank: number): string {
  return BRANCH_LETTERS[rank] ?? `-${rank + 2}`;
}

/**
 * The anchor each name stands for, by the name: the names of the anchors, and the number of each
 * line for the anchor of its main path, even when it is shared with a line of a lower number, whose
 * number is its name: a route of either line, or a detour, can write it. The names are in small
 * letters, as a name written by hand is compared.
 */
export function anchorOfName(lines: Line[], names: Map<number, string>): Map<string, number> {
  const anchors = new Map([...names].map(([id, name]) => [name, id]));
  for (const line of lines) {
    const top = mainPath(line).at(-1);
    if (top !== undefined && names.has(top)) anchors.set(String(line.number), top);
  }
  return anchors;
}

/**
 * The names written beside their anchors on the plan, by the id of their point: those of the
 * anchors only other paths go up to. That of a main path is the number on the disc of its line.
 */
export function branchAnchorNames(lines: Line[], names: Map<number, string>): Map<number, string> {
  const mainTops = new Set(lines.map((line) => mainPath(line).at(-1)));
  return new Map([...names].filter(([id]) => !mainTops.has(id)));
}
