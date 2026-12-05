import { describe, expect, it } from 'vitest';
import { ANCHOR_ROW, column, columnPlaces, discsOf, FRAMED, lineNumbered, pathPlaces, QUICKDRAW_ROWS, shown } from './testWalls';
import { tracedWall } from './trace';

describe('tracedWall', () => {
  it('makes a line of each column, up to its anchor, numbered from the left', () => {
    const wall = tracedWall([...column(300), ...column(100), ...column(200)], FRAMED);
    expect(wall.lines.map((line) => line.number).sort()).toEqual([1, 2, 3]);
    expect(pathPlaces(wall, lineNumbered(wall, 1))).toEqual([columnPlaces(100)]);
    expect(pathPlaces(wall, lineNumbered(wall, 3))).toEqual([columnPlaces(300)]);
  });

  it('gives ids from the first one given, each once: traced anew, a wall takes ids the wall before never gave', () => {
    // The column at 200 goes up to no anchor: one is proposed for it, with an id of its own.
    const wall = tracedWall([...column(100), ...column(200, { withAnchor: false })], FRAMED, 50);
    const ids = [...wall.points.map(({ id }) => id), ...wall.lines.map(({ id }) => id)];
    expect(Math.min(...ids)).toBe(50);
    expect(new Set(ids).size).toBe(ids.length);
    expect(wall.nextId).toBeGreaterThan(Math.max(...ids));
  });

  it('makes a top-rope line of an anchor with no quickdraw under it', () => {
    const wall = tracedWall([...column(100), ...column(200), shown('anchor', 300, ANCHOR_ROW)], FRAMED);
    expect(pathPlaces(wall, lineNumbered(wall, 3))).toEqual([[`300,${ANCHOR_ROW}`]]);
  });

  it('follows a curved line, up to an anchor further aside than straight up allows', () => {
    const curve = [480, 445, 420, 405, 400].map((x, index) => shown('quickdraw', x, QUICKDRAW_ROWS[index]!));
    const wall = tracedWall([...column(100), ...curve, shown('anchor', 525, ANCHOR_ROW)], FRAMED);
    expect(pathPlaces(wall, lineNumbered(wall, 2))).toEqual([['400,500', '405,440', '420,380', '445,320', '480,260', `525,${ANCHOR_ROW}`]]);
  });

  it('makes an anchor of the top quickdraw of a column, at the height of the other anchors', () => {
    const wall = tracedWall([...column(100), ...column(200, { withAnchor: false, rows: [ANCHOR_ROW, ...QUICKDRAW_ROWS] }), ...column(300)], FRAMED);
    const anchor = wall.points.find(({ centre }) => centre.x === 200 && centre.y === ANCHOR_ROW)!;
    expect(anchor.kind).toBe('anchor');
    expect(pathPlaces(wall, lineNumbered(wall, 2))).toEqual([columnPlaces(200)]);
  });

  it('proposes a doubtful anchor where a column would meet the row of the anchors', () => {
    const wall = tracedWall([...column(100), ...column(200, { withAnchor: false }), ...column(300)], FRAMED);
    const top = wall.points.find(({ id }) => id === lineNumbered(wall, 2).paths[0]!.at(-1))!;
    expect(top).toMatchObject({ kind: 'anchor', centre: { x: 200, y: ANCHOR_ROW }, found: null, isDoubtful: true });
  });

  it('proposes no anchor on an anchor there already: the column is left without anchor', () => {
    // Heading for the anchor of the line at 100, too far below it to reach it.
    const slanted = [shown('quickdraw', 190, 500), shown('quickdraw', 175, 440), shown('quickdraw', 160, 380)];
    const wall = tracedWall([...column(100), ...slanted], FRAMED);
    expect(pathPlaces(wall, lineNumbered(wall, 2))).toEqual([['190,500', '175,440', '160,380']]);
    expect(wall.points.filter(({ found }) => found === null)).toEqual([]);
  });

  it('gives a disc only to the lines up to an anchor, numbered first, then the others', () => {
    // Heading for the anchor of the line at 300, too far below it to reach it: it goes up to no anchor.
    const slanted = [shown('quickdraw', 210, 500), shown('quickdraw', 225, 440), shown('quickdraw', 240, 380)];
    const wall = tracedWall([...column(300), ...slanted], FRAMED);
    expect(pathPlaces(wall, lineNumbered(wall, 1))).toEqual([columnPlaces(300)]);
    expect(pathPlaces(wall, lineNumbered(wall, 2))).toEqual([['210,500', '225,440', '240,380']]);
    expect([...discsOf(wall).keys()]).toEqual([lineNumbered(wall, 1).id]);
  });

  it('keeps a doubtful quickdraw aligned with others, and sets aside one aligned with nothing', () => {
    const doubtfulInColumn = column(100).map((point) => (point.centre.y === 380 ? { ...point, isDoubtful: true } : point));
    const wall = tracedWall([...doubtfulInColumn, ...column(200), shown('quickdraw', 600, 650, true)], FRAMED);
    expect(pathPlaces(wall, lineNumbered(wall, 1))).toEqual([columnPlaces(100)]);
    expect(wall.lines).toHaveLength(2);
    expect(wall.setAside).toEqual([{ kind: 'quickdraw', centre: { x: 600, y: 650 }, size: { width: 10, height: 26 } }]);
  });

  it('makes a column high on the wall, with its own anchor, a branch of the line under it', () => {
    const branch = [shown('quickdraw', 330, 320), shown('quickdraw', 330, 260), shown('anchor', 330, ANCHOR_ROW)];
    const wall = tracedWall([...column(100), ...column(200), ...column(300), ...branch], FRAMED);
    expect(wall.lines).toHaveLength(3);
    expect(pathPlaces(wall, lineNumbered(wall, 3))).toEqual([
      columnPlaces(300),
      ['300,500', '300,440', '300,380', '330,320', '330,260', `330,${ANCHOR_ROW}`],
    ]);
  });
});
