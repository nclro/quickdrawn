import { describe, expect, it } from 'vitest';
import { withPathContinued } from '../engine/lines/corrections';
import { ANCHOR_ROW, column, FRAMED, IMAGE, idAt, lineNumbered } from '../engine/lines/testWalls';
import { tracedWall } from '../engine/lines/trace';
import { uprightPoints, type Wall } from '../engine/lines/wall';
import { sceneOf } from './linesScene';
import { INITIAL_VIEW } from './viewTransform';

/** A detour from a line, at a place of its column, up the quickdraws of the line at 200 to its anchor. */
function withDetourUp200(wall: Wall, lineNumber: number, forkX: number): Wall {
  const following = [idAt(wall, 200, 320), idAt(wall, 200, 260), idAt(wall, 200, ANCHOR_ROW)].map((id) => ({ what: 'point' as const, id }));
  return withPathContinued(wall, { lineId: lineNumbered(wall, lineNumber).id, from: idAt(wall, forkX, 380), pathIndex: null }, following, FRAMED)!.wall;
}

describe('the scene of the lines', () => {
  it('draws the traces between the same two points side by side: the main path on them, the detours on each side', () => {
    const wall = tracedWall([...column(100), ...column(200), ...column(300)], FRAMED);
    const detours = withDetourUp200(withDetourUp200(wall, 1, 100), 3, 300);
    const scene = sceneOf(detours, uprightPoints(detours.points, FRAMED), new Map(), INITIAL_VIEW, FRAMED, null);
    const [below, above] = [idAt(detours, 200, 320), idAt(detours, 200, 260)];
    const acrossOf = (number: number) =>
      scene.segments.find((segment) => segment.lineId === lineNumbered(detours, number).id && segment.below === below && segment.above === above)!.start.x -
      (200 - IMAGE.width / 2);
    expect([acrossOf(2), acrossOf(1), acrossOf(3)]).toEqual([0, -7, 7]);
  });
});
