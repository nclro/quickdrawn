import { anchorIds, mainPath, type Wall } from './wall';

/** The letters given to the anchors of the other paths of a line, after its number: 24b, 24c… */
const BRANCH_LETTERS = 'bcdefghijklmnopqrstuvwxyz';

/**
 * The name of each anchor of the paths, by the id of its point, as the plan writes it beside the
 * anchor. The anchor of the main path of a line takes its number; an anchor that only other paths go
 * up to, the number of the first line of them, by number, and a letter, in the order its paths were
 * traced; an anchor in the middle of a path, between two pitches of a multi-pitch route, the number
 * of the first line through it and its rank on the path, from the bottom: 21-1, 21-2, or the next
 * rank free when another anchor has it; an anchor at the foot of a path, where its first pitch
 * starts, rank 0: 21-0. A correction of the lines can change names: a path of a
 * line of a lower number up to the anchor of a branch gives it the number of that line, and shifts
 * the letters of the branches of the other; a branch deleted shifts the letters of those traced
 * after it.
 */
export function anchorNames(wall: Wall): Map<number, string> {
  const anchors = anchorIds(wall);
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
  const taken = new Set(names.values());
  for (const line of byNumber) {
    for (const path of line.paths) {
      // An anchor at the foot ends no pitch: it is rank 0, and those a pitch ends on are ranked from 1.
      const firstRank = anchors.has(path[0]!) ? 0 : 1;
      const underTop = path.slice(0, -1).filter((id) => anchors.has(id));
      underTop.forEach((id, index) => {
        if (names.has(id)) return;
        // A branch through another anchor than its main path, at the same rank, takes the next rank free.
        let rank = index + firstRank;
        let name = `${line.number}-${rank}`;
        while (taken.has(name)) name = `${line.number}-${++rank}`;
        names.set(id, name);
        taken.add(name);
      });
    }
  }
  return names;
}

/** The letter of the anchor of a branch, from b; past z, its rank from 2, which no wall should need. */
export function branchLetter(rank: number): string {
  return BRANCH_LETTERS[rank] ?? `-${rank + 2}`;
}

/** Whether a name is that of the anchor of a branch of a line: its number and one of the letters of the branches. */
export function isBranchName(name: string, lineNumber: string): boolean {
  const letter = name.slice(lineNumber.length);
  return name.startsWith(lineNumber) && letter.length === 1 && BRANCH_LETTERS.includes(letter);
}
