import { describe, expect, it } from 'vitest';
import { anchorNames } from './anchorNames';
import { measuresWithDiscs } from './discs';
import { pitchesOfPath, sectionNames, wallPitches } from './pitches';
import { ANCHOR_ROW, column, FRAMED, idAt, lineNumbered, multiPitchWall, withBranch, withDetourUp200, withMiddleAnchors } from './testWalls';
import { tracedWall } from './trace';
import type { Wall } from './wall';

/** The names of the pitches of each line, by its number, and of those of each of its paths. */
function namesOf(wall: Wall): Record<number, { pitches: string[]; paths: string[][] }> {
  return Object.fromEntries(wallPitches(wall).map(({ line, pitches, paths }) => [line.number, { pitches: pitches.map(({ name }) => name), paths }]));
}

describe('pitches', () => {
  it('cut a path after each of its anchors', () => {
    const anchors = new Set([3, 5, 9]);
    expect(pitchesOfPath([1, 2, 3, 4, 5], anchors)).toEqual([
      [1, 2, 3],
      [3, 4, 5],
    ]);
    expect(pitchesOfPath([1, 2, 4], anchors)).toEqual([[1, 2, 4]]);
    expect(pitchesOfPath([1, 3, 4], anchors)).toEqual([
      [1, 3],
      [3, 4],
    ]);
    expect(pitchesOfPath([9], anchors)).toEqual([[9]]);
    expect(pitchesOfPath([], anchors)).toEqual([]);
  });

  it('name a pitch after its line, a branch after its anchor, a detour after a letter of its own', () => {
    const traced = tracedWall([...column(100), ...column(200), ...column(300), ...column(360, { rows: [260, 320] })], FRAMED);
    const wall = withDetourUp200(withBranch(traced, 3, 4), 1, 100);
    expect(namesOf(wall)).toEqual({
      1: { pitches: ['1', '1b'], paths: [['1'], ['1b']] },
      2: { pitches: ['2'], paths: [['2']] },
      3: { pitches: ['3', '3b'], paths: [['3'], ['3b']] },
    });
    expect(wallPitches(wall).every(({ pitches }) => pitches.every(({ isFromFoot }) => isFromFoot))).toBe(true);
  });

  it('name the pitches of a multi-pitch line by their rank, each line its own, and those of a variant after its anchor', () => {
    const wall = multiPitchWall();
    expect(namesOf(wall)).toEqual({
      1: { pitches: ['1.1', '1.2'], paths: [['1.1', '1.2']] },
      2: { pitches: ['2.1', '2.2'], paths: [['2.1', '2.2']] },
      3: { pitches: ['3.1', '3.2', '3b.2'], paths: [['3.1', '3.2'], ['3.1', '3b.2']] },
    });
    const [first, second] = wallPitches(wall);
    expect(second!.pitches[1]!.points).toEqual(first!.pitches[1]!.points);
    expect(first!.pitches.map(({ isFromFoot }) => isFromFoot)).toEqual([true, false]);
  });

  it('name an anchor between two pitches after the first line through it and its rank on it', () => {
    const wall = multiPitchWall();
    const names = anchorNames(wall);
    const at = (x: number, y: number) => names.get(idAt(wall, x, y));
    expect([at(100, ANCHOR_ROW), at(100, 380), at(300, ANCHOR_ROW), at(300, 440), at(360, ANCHOR_ROW)]).toEqual(['1', '1-1', '3', '3-1', '3b']);
    expect(lineNumbered(wall, 2).paths[0]!.at(-1)).toBe(idAt(wall, 100, ANCHOR_ROW));
  });

  it('name an anchor between two pitches of a branch, at the rank of another on the main path, by the next rank free', () => {
    const wall = withMiddleAnchors(multiPitchWall(), [300, 320], [360, 320]);
    const names = anchorNames(wall);
    expect([idAt(wall, 300, 440), idAt(wall, 300, 320), idAt(wall, 360, 320)].map((id) => names.get(id))).toEqual(['3-1', '3-2', '3-3']);
    expect(namesOf(wall)[3]).toEqual({ pitches: ['3.1', '3.2', '3.3', '3b.2', '3b.3'], paths: [['3.1', '3.2', '3.3'], ['3.1', '3b.2', '3b.3']] });
  });

  it('name an anchor at the foot of a path rank 0: no pitch ends there, and those above keep their ranks', () => {
    const wall = withMiddleAnchors(tracedWall([...column(100), ...column(200)], FRAMED), [200, 500], [200, 380]);
    const names = anchorNames(wall);
    expect([idAt(wall, 200, 500), idAt(wall, 200, 380), idAt(wall, 200, ANCHOR_ROW)].map((id) => names.get(id))).toEqual(['2-0', '2-1', '2']);
    expect(namesOf(wall)[2]!.pitches).toEqual(['2.1', '2.2']);
  });

  it('give the names of the pitches the plan does not show, by section: those of a section that two lines go up together, with both lines', () => {
    const wall = multiPitchWall();
    const { upright, discs } = measuresWithDiscs(wall, FRAMED);
    const sections = sectionNames(wallPitches(wall), discs, anchorNames(wall), upright);
    expect(sections.map(({ text }) => text)).toEqual(['1.1', '1.2, 2.2', '2.1', '3.1', '3.2', '3b.2']);
    expect(sections[1]!.lineIds).toEqual([1, 2].map((number) => lineNumbered(wall, number).id));
    const oneLine = tracedWall([...column(100), ...column(200)], FRAMED);
    const measures = measuresWithDiscs(oneLine, FRAMED);
    expect(sectionNames(wallPitches(oneLine), measures.discs, anchorNames(oneLine), measures.upright)).toEqual([]);
  });
});
