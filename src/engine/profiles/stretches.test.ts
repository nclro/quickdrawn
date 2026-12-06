import { describe, expect, it } from 'vitest';
import { withTopRopeLine } from '../lines/corrections';
import { ANCHOR_ROW, column, discsOf, FRAMED, idAt, lineNumbered, QUICKDRAW_ROWS, shown } from '../lines/testWalls';
import { tracedWall } from '../lines/trace';
import { mainPath, measuresOf, type Wall } from '../lines/wall';
import { stretchesOf, stretchKey, type Stretch } from './stretches';

function stretches(wall: Wall): Stretch[] {
  return stretchesOf(wall, measuresOf(wall.points, FRAMED).upright, discsOf(wall));
}

describe('stretches', () => {
  it('cut each line from its disc up to its anchor, a stretch under each point', () => {
    const wall = tracedWall([...column(100), ...column(200)], FRAMED);
    const found = stretches(wall);
    expect(found.map(({ top }) => top).sort()).toEqual(wall.lines.flatMap(mainPath).sort());
    const line = lineNumbered(wall, 1);
    const [bottom, above] = mainPath(line);
    const disc = discsOf(wall).get(line.id)!;
    const upright = measuresOf(wall.points, FRAMED).upright;
    expect(found.find(({ top }) => top === bottom)).toEqual({
      key: stretchKey({ below: { discOf: line.id }, top: bottom! }),
      below: { discOf: line.id },
      top: bottom,
      lineId: line.id,
      from: disc,
      to: upright.get(bottom!)!.at,
    });
    expect(found.find(({ top }) => top === above)?.from).toEqual(upright.get(bottom!)!.at);
  });

  it('give a top-rope line one stretch, from its disc to its anchor', () => {
    const traced = tracedWall([...column(100), shown('anchor', 300, ANCHOR_ROW)], FRAMED);
    const wall = withTopRopeLine(traced, idAt(traced, 300, ANCHOR_ROW));
    const anchor = idAt(wall, 300, ANCHOR_ROW);
    expect(stretches(wall).filter(({ top }) => top === anchor)).toHaveLength(1);
  });

  it('give two top-rope lines on the same anchor each their own stretch, from their own disc', () => {
    const traced = tracedWall([...column(100), shown('anchor', 300, ANCHOR_ROW)], FRAMED);
    const withOne = withTopRopeLine(traced, idAt(traced, 300, ANCHOR_ROW));
    const anchor = idAt(withOne, 300, ANCHOR_ROW);
    const second = { id: withOne.nextId, number: 3, paths: [[anchor]], discPlace: { x: 340, y: 560 } };
    const wall = { ...withOne, lines: [...withOne.lines, second], nextId: withOne.nextId + 1 };
    const fromDiscs = stretches(wall).filter(({ top }) => top === anchor);
    expect(fromDiscs.map(({ lineId }) => lineId)).toEqual([lineNumbered(wall, 2).id, second.id]);
    expect(fromDiscs[1]!.from).toEqual(discsOf(wall).get(second.id));
    expect(new Set(fromDiscs.map(({ key }) => key)).size).toBe(2);
  });

  it('give the detour of a line its own stretch up to the points of the other, and share those above', () => {
    const traced = tracedWall([...column(100), ...column(200)], FRAMED);
    const [first, second] = [lineNumbered(traced, 1), lineNumbered(traced, 2)];
    const leaving = idAt(traced, 100, 440);
    const joined = idAt(traced, 200, 380);
    const detour = [...mainPath(first).slice(0, 2), ...mainPath(second).slice(2)];
    const wall = { ...traced, lines: traced.lines.map((line) => (line.id === first.id ? { ...line, paths: [...line.paths, detour] } : line)) };
    const found = stretches(wall);
    expect(found).toHaveLength(mainPath(first).length + mainPath(second).length + 1);
    expect(found.find(({ key }) => key === stretchKey({ below: leaving, top: joined }))?.lineId).toBe(first.id);
    expect(found.filter(({ top }) => top === joined).map(({ lineId }) => lineId)).toEqual([second.id, first.id]);
  });

  it('leave the lowest point of a line without disc without a stretch: nothing is under it yet', () => {
    const wall = tracedWall(column(100, { withAnchor: false }), FRAMED);
    const lowest = idAt(wall, 100, QUICKDRAW_ROWS.at(-1)!);
    expect(stretches(wall).map(({ top }) => top)).not.toContain(lowest);
  });
});
