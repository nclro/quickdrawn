import { describe, expect, it } from 'vitest';
import {
  adaptedToDetection,
  withAnchorAdded,
  withDiscPlace,
  withDiscsAligned,
  withKindChanged,
  withLineCut,
  withLineDeleted,
  withLinesMerged,
  withOthersRenumbered,
  withPathContinued,
  withPathDeleted,
  withLinkedBelow,
  withNumber,
  withPointDeleted,
  withQuickdrawAdded,
  withQuickdrawMovedToLine,
  type PathPoint,
} from './corrections';
import { ANCHOR_ROW, column, columnPlaces, discsOf, FRAMED, idAt, lineNumbered, pathPlaces, QUICKDRAW_ROWS, shown } from './testWalls';
import { tracedWall } from './trace';
import { lineById, mainPath, uprightPoints, type Wall } from './wall';

/** Three lines, at 100, 200 and 300 across. */
function threeLines(): Wall {
  return tracedWall([...column(100), ...column(200), ...column(300)], FRAMED);
}

/** Points of the wall linked one after the other to a path. */
function clicked(...ids: number[]): PathPoint[] {
  return ids.map((id) => ({ what: 'point', id }));
}

/** A new path, a branch or a detour, leaves a line at one of its points. */
function branched(wall: Wall, lineId: number, from: number, following: PathPoint[]): Wall {
  return withPathContinued(wall, { lineId, from, pathIndex: null }, following, FRAMED)!.wall;
}

/** The main path of a line goes on from its top. */
function extended(wall: Wall, lineId: number, following: PathPoint[]): Wall {
  const top = mainPath(lineById(wall, lineId)!).at(-1)!;
  return withPathContinued(wall, { lineId, from: top, pathIndex: 0 }, following, FRAMED)!.wall;
}

/** The places of the main path of a line. */
function mainPlaces(wall: Wall, number: number): string[] {
  return pathPlaces(wall, lineNumbered(wall, number))[0]!;
}

describe('adding a quickdraw', () => {
  it('puts it between the two points of the segment it is put on, in every path that has them', () => {
    const branch = [shown('quickdraw', 330, 320), shown('quickdraw', 330, 260), shown('anchor', 330, ANCHOR_ROW)];
    const wall = tracedWall([...column(100), ...column(200), ...column(300), ...branch], FRAMED);
    const onSegment = { below: idAt(wall, 300, 500), above: idAt(wall, 300, 440) };
    const added = withQuickdrawAdded(wall, { x: 302, y: 470 }, FRAMED, onSegment);
    for (const path of pathPlaces(added, lineNumbered(added, 3))) expect(path.slice(0, 3)).toEqual(['300,500', '302,470', '300,440']);
  });

  it('starts a line of its own elsewhere, numbered after the others, even next to a line: it is linked by hand', () => {
    const added = withQuickdrawAdded(threeLines(), { x: 205, y: 410 }, FRAMED);
    expect(mainPlaces(added, 2)).toEqual(columnPlaces(200));
    expect(mainPlaces(added, 4)).toEqual(['205,410']);
  });
});

describe('adding an anchor', () => {
  it('ends a line that goes up to no anchor, above its top', () => {
    const wall = tracedWall([...column(100, { withAnchor: false }), ...column(400, { withAnchor: false })], FRAMED);
    const added = withAnchorAdded(wall, { x: 100, y: ANCHOR_ROW }, FRAMED);
    expect(mainPlaces(added, 1)).toEqual(columnPlaces(100));
  });

  it('is on no line elsewhere', () => {
    const added = withAnchorAdded(threeLines(), { x: 700, y: ANCHOR_ROW }, FRAMED);
    expect(added.lines.flatMap((line) => line.paths.flat())).not.toContain(idAt(added, 700, ANCHOR_ROW));
  });
});

describe('deleting a point', () => {
  it('links its neighbours, and keeps a point of the detection as removed', () => {
    const wall = threeLines();
    const deleted = withPointDeleted(wall, idAt(wall, 200, 380), FRAMED);
    expect(mainPlaces(deleted, 2)).toEqual(['200,500', '200,440', '200,320', '200,260', `200,${ANCHOR_ROW}`]);
    expect(deleted.removedFound).toEqual([{ kind: 'quickdraw', centre: { x: 200, y: 380 }, size: { width: 10, height: 26 } }]);
  });

  it('removes a top-rope line with its anchor', () => {
    const wall = tracedWall([...column(100), ...column(200), shown('anchor', 300, ANCHOR_ROW)], FRAMED);
    expect(withPointDeleted(wall, idAt(wall, 300, ANCHOR_ROW), FRAMED).lines).toHaveLength(2);
  });
});

describe('changing the kind of a point', () => {
  it('ends the paths at a quickdraw made an anchor: the points above make a line of their own', () => {
    const wall = threeLines();
    const changed = withKindChanged(wall, idAt(wall, 200, 380), FRAMED);
    expect(mainPlaces(changed, 2)).toEqual(['200,500', '200,440', '200,380']);
    expect(mainPlaces(changed, 4)).toEqual(['200,320', '200,260', `200,${ANCHOR_ROW}`]);
  });
});

describe('moving a quickdraw to another line', () => {
  it('takes it off its line and puts it where it makes the other one the least longer', () => {
    const wall = threeLines();
    const moved = withQuickdrawMovedToLine(wall, idAt(wall, 200, 380), lineNumbered(wall, 3).id, FRAMED);
    expect(mainPlaces(moved, 2)).toHaveLength(QUICKDRAW_ROWS.length);
    expect(mainPlaces(moved, 3)).toContain('200,380');
  });
});

describe('the paths', () => {
  it('adds a detour by the quickdraws of the next line, which keep their line', () => {
    const wall = threeLines();
    const detour = branched(wall, lineNumbered(wall, 1).id, idAt(wall, 100, 380), clicked(idAt(wall, 200, 320), idAt(wall, 200, 260), idAt(wall, 200, ANCHOR_ROW)));
    expect(pathPlaces(detour, lineNumbered(detour, 1))[1]).toEqual(['100,500', '100,440', '100,380', '200,320', '200,260', `200,${ANCHOR_ROW}`]);
    expect(mainPlaces(detour, 2)).toEqual(columnPlaces(200));
  });

  it('makes a line taken whole by a new path a part of it: a branch taken for a line', () => {
    // Too far aside to be found as a branch of the line at 300.
    const high = [shown('quickdraw', 420, 320), shown('quickdraw', 420, 260), shown('anchor', 420, ANCHOR_ROW)];
    const wall = tracedWall([...column(100), ...column(300, { withAnchor: false, rows: QUICKDRAW_ROWS.slice(2) }), ...high], FRAMED);
    expect(wall.lines).toHaveLength(3);
    const highLine = wall.lines.find((line) => line.paths[0]![0] === idAt(wall, 420, 320))!;
    const lineOf300 = wall.lines.find((line) => line.paths[0]![0] === idAt(wall, 300, 500))!;
    const joined = branched(wall, lineOf300.id, idAt(wall, 300, 380), clicked(...highLine.paths[0]!));
    expect(joined.lines).toHaveLength(2);
    expect(lineById(joined, lineOf300.id)!.paths).toHaveLength(2);
  });

  it('adds a path through a point set aside, then points added where nothing was found, up to an anchor added', () => {
    const wall = tracedWall([...column(100), ...column(200), ...column(300), shown('quickdraw', 420, 320, true)], FRAMED);
    const [setAside] = wall.setAside;
    expect(setAside?.centre).toEqual({ x: 420, y: 320 });
    const following: PathPoint[] = [
      { what: 'setAside', box: setAside! },
      { what: 'added', kind: 'quickdraw', centre: { x: 420, y: 260 } },
      { what: 'added', kind: 'anchor', centre: { x: 420, y: ANCHOR_ROW } },
    ];
    const detour = branched(wall, lineNumbered(wall, 3).id, idAt(wall, 300, 380), following);
    expect(pathPlaces(detour, lineNumbered(detour, 3))[1]).toEqual(['300,500', '300,440', '300,380', '420,320', '420,260', `420,${ANCHOR_ROW}`]);
    expect(detour.setAside).toEqual([]);
    expect(detour.lines).toHaveLength(3);
    const madePoints = detour.points.filter(({ centre }) => centre.x === 420).map(({ kind, found, isDoubtful }) => ({ kind, isFound: found !== null, isDoubtful }));
    expect(madePoints).toEqual([
      { kind: 'quickdraw', isFound: true, isDoubtful: false },
      { kind: 'quickdraw', isFound: false, isDoubtful: false },
      { kind: 'anchor', isFound: false, isDoubtful: false },
    ]);
  });

  it('makes a line without anchor go on, point after point: a point alone becomes part of it, and an anchor ends it', () => {
    // No anchor on the wall: no row of anchors, and no anchor proposed.
    const wall = tracedWall([...column(100, { withAnchor: false }), ...column(300, { withAnchor: false, rows: QUICKDRAW_ROWS.slice(2) })], FRAMED);
    const line = wall.lines.find((other) => other.paths[0]![0] === idAt(wall, 300, 500))!;
    const added = withQuickdrawAdded(wall, { x: 302, y: 320 }, FRAMED);
    expect(added.lines).toHaveLength(wall.lines.length + 1);
    const linked = extended(added, line.id, clicked(idAt(added, 302, 320)));
    expect(linked.lines).toHaveLength(wall.lines.length);
    const ended = extended(linked, line.id, [{ what: 'added', kind: 'anchor', centre: { x: 300, y: ANCHOR_ROW } }]);
    expect(pathPlaces(ended, lineById(ended, line.id)!)).toEqual([['300,500', '300,440', '300,380', '302,320', `300,${ANCHOR_ROW}`]]);
  });

  it('takes no point twice on a path', () => {
    const wall = threeLines();
    const start = { lineId: lineNumbered(wall, 1).id, from: idAt(wall, 100, 380), pathIndex: null };
    expect(withPathContinued(wall, start, clicked(idAt(wall, 100, 440)), FRAMED)).toBeNull();
  });

  it('deletes a path: its own points make a line of their own', () => {
    const branch = [shown('quickdraw', 330, 320), shown('quickdraw', 330, 260), shown('anchor', 330, ANCHOR_ROW)];
    const wall = tracedWall([...column(100), ...column(200), ...column(300), ...branch], FRAMED);
    const deleted = withPathDeleted(wall, lineNumbered(wall, 3).id, 1, FRAMED);
    expect(lineNumbered(deleted, 3).paths).toHaveLength(1);
    expect(mainPlaces(deleted, 4)).toEqual(['330,320', '330,260', `330,${ANCHOR_ROW}`]);
  });
});

describe('linking down from an anchor', () => {
  it('makes a top-rope line go down, point after point: it keeps its number, and takes in a quickdraw alone', () => {
    const wall = tracedWall([...column(100), ...column(200), shown('anchor', 300, ANCHOR_ROW)], FRAMED);
    const topRope = lineNumbered(wall, 3);
    expect(mainPlaces(wall, 3)).toEqual([`300,${ANCHOR_ROW}`]);
    const anchorId = idAt(wall, 300, ANCHOR_ROW);
    const once = withLinkedBelow(wall, topRope.id, anchorId, { what: 'added', kind: 'quickdraw', centre: { x: 300, y: 260 } }, FRAMED)!.wall;
    const alone = withQuickdrawAdded(once, { x: 302, y: 320 }, FRAMED);
    expect(alone.lines).toHaveLength(4);
    const twice = withLinkedBelow(alone, topRope.id, anchorId, { what: 'point', id: idAt(alone, 302, 320) }, FRAMED)!.wall;
    expect(twice.lines).toHaveLength(3);
    expect(mainPlaces(twice, 3)).toEqual(['302,320', '300,260', `300,${ANCHOR_ROW}`]);
    expect(withLinkedBelow(twice, topRope.id, anchorId, { what: 'point', id: idAt(twice, 300, 260) }, FRAMED)).toBeNull();
  });

  it('starts a line of its own down from an anchor on no line, numbered after the others', () => {
    const wall = withAnchorAdded(threeLines(), { x: 700, y: ANCHOR_ROW }, FRAMED);
    const linked = withLinkedBelow(wall, null, idAt(wall, 700, ANCHOR_ROW), { what: 'added', kind: 'quickdraw', centre: { x: 700, y: 260 } }, FRAMED)!;
    expect(mainPlaces(linked.wall, 4)).toEqual(['700,260', `700,${ANCHOR_ROW}`]);
    expect(linked.lineId).toBe(lineNumbered(linked.wall, 4).id);
  });

  it('makes the points linked down from an anchor a branch of the line it reaches', () => {
    const wall = tracedWall([...column(100), ...column(200), shown('anchor', 300, ANCHOR_ROW)], FRAMED);
    const topRope = lineNumbered(wall, 3);
    const linked = withLinkedBelow(wall, topRope.id, idAt(wall, 300, ANCHOR_ROW), { what: 'added', kind: 'quickdraw', centre: { x: 300, y: 260 } }, FRAMED)!.wall;
    const reached = branched(linked, lineNumbered(linked, 2).id, idAt(linked, 200, 380), clicked(...lineNumbered(linked, 3).paths[0]!));
    expect(reached.lines).toHaveLength(2);
    expect(pathPlaces(reached, lineNumbered(reached, 2))[1]).toEqual(['200,500', '200,440', '200,380', '300,260', `300,${ANCHOR_ROW}`]);
  });
});

describe('cutting and merging lines', () => {
  it('cuts a line in two: what is above makes a new line', () => {
    const wall = threeLines();
    const cut = withLineCut(wall, lineNumbered(wall, 2).id, { below: idAt(wall, 200, 440), above: idAt(wall, 200, 380) });
    expect(mainPlaces(cut, 2)).toEqual(['200,500', '200,440']);
    expect(mainPlaces(cut, 4)).toEqual(['200,380', '200,320', '200,260', `200,${ANCHOR_ROW}`]);
  });

  it('deletes a line with its points, but not the points another line also uses', () => {
    const wall = threeLines();
    const detour = branched(wall, lineNumbered(wall, 1).id, idAt(wall, 100, 380), clicked(idAt(wall, 200, 320), idAt(wall, 200, 260), idAt(wall, 200, ANCHOR_ROW)));
    const deleted = withLineDeleted(detour, lineNumbered(detour, 2).id);
    expect(deleted.lines.map(({ number }) => number)).toEqual([1, 3]);
    const keptOfLine2 = deleted.points.map(({ centre }) => `${centre.x},${centre.y}`).filter((place) => place.startsWith('200,'));
    expect(keptOfLine2.sort()).toEqual(['200,320', '200,260', `200,${ANCHOR_ROW}`].sort());
    expect(deleted.removedFound.map(({ centre }) => `${centre.x},${centre.y}`).sort()).toEqual(['200,500', '200,440', '200,380'].sort());
  });

  it('merges a line cut in two back into one', () => {
    const wall = threeLines();
    const cut = withLineCut(wall, lineNumbered(wall, 2).id, { below: idAt(wall, 200, 440), above: idAt(wall, 200, 380) });
    const merged = withLinesMerged(cut, lineNumbered(cut, 4).id, lineNumbered(cut, 2).id, FRAMED);
    expect(mainPlaces(merged, 4)).toEqual(columnPlaces(200));
    expect(merged.lines).toHaveLength(3);
  });

  it('keeps the number seen when a line without disc is merged with a line that has one', () => {
    const wall = threeLines();
    const cut = withLineCut(wall, lineNumbered(wall, 2).id, { below: idAt(wall, 200, 440), above: idAt(wall, 200, 380) });
    // Below the cut, line 2 goes up to no anchor: it has no disc, and its number is unseen.
    const merged = withLinesMerged(cut, lineNumbered(cut, 2).id, lineNumbered(cut, 4).id, FRAMED);
    expect(mainPlaces(merged, 4)).toEqual(columnPlaces(200));
    expect(merged.lines.map(({ number }) => number).sort()).toEqual([1, 3, 4]);
  });
});

describe('the discs', () => {
  it('puts the others at the height of a disc moved, each under its own line', () => {
    const wall = threeLines();
    const placesOf = (shown: Wall) => {
      const discs = discsOf(shown);
      return [1, 2, 3].map((number) => discs.get(lineNumbered(shown, number).id)!);
    };
    const moved = withDiscPlace(wall, lineNumbered(wall, 2).id, { x: 205, y: 640 });
    const before = placesOf(moved);
    const aligned = placesOf(withDiscsAligned(moved, lineNumbered(moved, 2).id, discsOf(moved), FRAMED));
    expect(aligned.map(({ y }) => y)).toEqual([before[1]!.y, before[1]!.y, before[1]!.y]);
    expect(aligned.map(({ x }) => x)).toEqual(before.map(({ x }) => x));
  });

  it('does not push a disc aside for a disc moved away by hand', () => {
    const wall = tracedWall([...column(100), ...column(130)], FRAMED);
    const right = wall.lines.find((line) => line.paths[0]![0] === idAt(wall, 130, 500))!;
    const left = wall.lines.find((line) => line.paths[0]![0] === idAt(wall, 100, 500))!;
    const pushed = discsOf(wall).get(right.id)!.x;
    const moved = withDiscPlace(wall, left.id, { x: 100, y: 760 });
    const natural = uprightPoints(wall.points, FRAMED).get(idAt(wall, 130, 500))!.at.x;
    expect(pushed).toBeGreaterThan(natural);
    expect(discsOf(moved).get(right.id)!.x).toBe(natural);
  });
});

describe('merging lines that share points', () => {
  it('takes each point once on the merged path', () => {
    // No anchor on the wall: no row of anchors, and no anchor proposed.
    const wall = tracedWall([...column(100, { withAnchor: false }), ...column(300, { withAnchor: false, rows: QUICKDRAW_ROWS.slice(1, 3) })], FRAMED);
    const upper = wall.lines.find((line) => line.paths[0]![0] === idAt(wall, 300, 380))!;
    const lower = wall.lines.find((line) => line.paths[0]![0] === idAt(wall, 100, 500))!;
    const through = extended(wall, upper.id, clicked(idAt(wall, 100, 260)));
    const merged = withLinesMerged(through, lower.id, upper.id, FRAMED);
    const main = mainPath(lineById(merged, lower.id)!);
    expect(new Set(main).size).toBe(main.length);
  });
});

describe('numbering', () => {
  it('numbers the others from the leftmost line, to the right', () => {
    const wall = threeLines();
    const fromLeft = [1, 2, 3].map((number) => lineNumbered(wall, number).id);
    const renumbered = withOthersRenumbered({ ...wall, lines: wall.lines.map((line) => (line.number === 1 ? { ...line, number: 27 } : line)) }, fromLeft[0]!, fromLeft, []);
    expect(renumbered.lines.map(({ number }) => number).sort()).toEqual([27, 28, 29]);
    expect(mainPlaces(renumbered, 29)[0]).toBe('300,500');
  });

  it('numbers the others from the rightmost line, to the left', () => {
    const wall = threeLines();
    const fromLeft = [1, 2, 3].map((number) => lineNumbered(wall, number).id);
    const renumbered = withOthersRenumbered({ ...wall, lines: wall.lines.map((line) => (line.number === 3 ? { ...line, number: 1 } : line)) }, fromLeft[2]!, fromLeft, []);
    expect(mainPlaces(renumbered, 3)[0]).toBe('100,500');
  });

  it('numbers the lines without a disc after the row of discs', () => {
    const wall = threeLines();
    const [first, second, third] = [1, 2, 3].map((number) => lineNumbered(wall, number).id);
    const renumbered = withOthersRenumbered({ ...wall, lines: wall.lines.map((line) => (line.number === 3 ? { ...line, number: 1 } : line)) }, third!, [first!, third!], [second!]);
    expect(mainPlaces(renumbered, 2)[0]).toBe('100,500');
    expect(mainPlaces(renumbered, 3)[0]).toBe('200,500');
  });
});

describe('adaptedToDetection', () => {
  it('is the same wall when the detection gives the same points', () => {
    const points = [...column(100), ...column(200)];
    const wall = tracedWall(points, FRAMED);
    expect(adaptedToDetection(wall, points, FRAMED)).toBe(wall);
  });

  it('puts a point found in addition on the nearest line, where it makes it the least longer', () => {
    const points = [...column(100), ...column(200), ...column(300)];
    const adapted = adaptedToDetection(tracedWall(points, FRAMED), [...points, shown('quickdraw', 205, 410)], FRAMED);
    expect(mainPlaces(adapted, 2)).toEqual(['200,500', '200,440', '205,410', '200,380', '200,320', '200,260', `200,${ANCHOR_ROW}`]);
  });

  it('adds the points found in addition to the lines, and takes off those no longer found, but not those removed by hand', () => {
    const points = [...column(100), ...column(200)];
    const wall = withPointDeleted(tracedWall(points, FRAMED), 1, FRAMED);
    const found = [...points.filter(({ centre }) => !(centre.x === 200 && centre.y === 380)), shown('quickdraw', 100, 560)];
    const adapted = adaptedToDetection(wall, found, FRAMED);
    expect(mainPlaces(adapted, 1)[0]).toBe('100,560');
    expect(mainPlaces(adapted, 2)).not.toContain('200,380');
    expect(adapted.points.find(({ id }) => id === 1)).toBeUndefined();
  });

  it('keeps the corrections when the boxes of the points found shift a little: the points follow them', () => {
    const points = [...column(100), ...column(200), ...column(300)];
    const traced = tracedWall(points, FRAMED);
    const wall = withNumber(traced, lineNumbered(traced, 1).id, 11);
    const shifted = points.map((point) => ({ ...point, centre: { x: point.centre.x + 1, y: point.centre.y }, size: { width: point.size.width + 1, height: point.size.height + 1 } }));
    const adapted = adaptedToDetection(wall, shifted, FRAMED);
    expect(adapted.lines.map(({ number }) => number).sort((first, second) => first - second)).toEqual([2, 3, 11]);
    expect(mainPlaces(adapted, 11)).toEqual(columnPlaces(101));
  });

  it('keeps a point deleted by hand deleted, when the detection no longer finds it, then finds it again', () => {
    const points = [...column(100), ...column(200), ...column(300)];
    const wall = tracedWall(points, FRAMED);
    const deleted = withPointDeleted(wall, idAt(wall, 200, 380), FRAMED);
    const isDeletedOne = ({ centre }: { centre: { x: number; y: number } }) => centre.x === 200 && centre.y === 380;
    // A lower sensitivity drops it, with another point.
    const isDropped = ({ centre }: { centre: { x: number; y: number } }) => isDeletedOne({ centre }) || (centre.x === 300 && centre.y === 500);
    const back = adaptedToDetection(adaptedToDetection(deleted, points.filter((point) => !isDropped(point)), FRAMED), points, FRAMED);
    expect(back.points.some(({ centre }) => isDeletedOne({ centre }))).toBe(false);
    expect(back.lines).toHaveLength(deleted.lines.length);
  });
});
