import { describe, expect, it } from 'vitest';
import { ANCHOR_ROW, column, FRAMED, idAt, lineNumbered, QUICKDRAW_ROWS, topRopeThrough, twoLinesAndTopRope } from '../lines/testWalls';
import { tracedWall } from '../lines/trace';
import { mainPath, measuresOf, type Wall } from '../lines/wall';
import { stretchesOf, stretchKey, type Stretch } from './stretches';

function stretches(wall: Wall): Stretch[] {
  return stretchesOf(wall, measuresOf(wall.points, FRAMED).upright);
}

describe('stretches', () => {
  it('cut each line from its lowest point up to its anchor, a stretch from each point to the next: none from the disc', () => {
    const wall = tracedWall([...column(100), ...column(200)], FRAMED);
    const found = stretches(wall);
    expect(found.map(({ below }) => below).sort()).toEqual(wall.lines.flatMap((line) => mainPath(line).slice(0, -1)).sort());
    const line = lineNumbered(wall, 1);
    const [bottom, above] = mainPath(line);
    const upright = measuresOf(wall.points, FRAMED).upright;
    expect(found.find(({ below }) => below === bottom)).toEqual({
      key: stretchKey({ below: bottom!, top: above! }),
      below: bottom,
      top: above,
      lineId: line.id,
      from: upright.get(bottom!)!.at,
      to: upright.get(above!)!.at,
    });
    expect(found.map(({ top }) => top)).not.toContain(bottom);
  });

  it('give a top-rope line up to its anchor alone no stretch, and one through waypoints a stretch from each', () => {
    const wall = twoLinesAndTopRope();
    const anchor = idAt(wall, 300, ANCHOR_ROW);
    expect(stretches(wall).filter(({ top }) => top === anchor)).toEqual([]);
    const throughWaypoints = topRopeThrough(wall, 3, { x: 300, y: 380 }, { x: 310, y: 300 });
    expect(stretches(throughWaypoints).filter(({ lineId }) => lineId === lineNumbered(throughWaypoints, 3).id)).toHaveLength(2);
  });

  it('give the detour of a line its own stretch up to the points of the other, and share those above', () => {
    const traced = tracedWall([...column(100), ...column(200)], FRAMED);
    const [first, second] = [lineNumbered(traced, 1), lineNumbered(traced, 2)];
    const leaving = idAt(traced, 100, 440);
    const joined = idAt(traced, 200, 380);
    const detour = [...mainPath(first).slice(0, 2), ...mainPath(second).slice(2)];
    const wall = { ...traced, lines: traced.lines.map((line) => (line.id === first.id ? { ...line, paths: [...line.paths, detour] } : line)) };
    const found = stretches(wall);
    expect(found).toHaveLength(mainPath(first).length - 1 + mainPath(second).length - 1 + 1);
    expect(found.find(({ key }) => key === stretchKey({ below: leaving, top: joined }))?.lineId).toBe(first.id);
    expect(found.filter(({ top }) => top === joined).map(({ lineId }) => lineId)).toEqual([second.id, first.id]);
  });

  it('cut a line without disc as the others: its stretches do not start from it', () => {
    const wall = tracedWall(column(100, { withAnchor: false }), FRAMED);
    const lowest = idAt(wall, 100, QUICKDRAW_ROWS.at(-1)!);
    expect(stretches(wall).map(({ below }) => below)).toContain(lowest);
    expect(stretches(wall)).toHaveLength(QUICKDRAW_ROWS.length - 1);
  });
});
