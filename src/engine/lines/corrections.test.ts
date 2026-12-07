import { describe, expect, it } from 'vitest';
import {
  adaptedToDetection,
  kindsToChangeTo,
  topRopeLineOf,
  withAnchorAdded,
  withDiscPlace,
  withDiscsAligned,
  withKindChanged,
  withLineCut,
  withLineDeleted,
  withLineComment,
  withLinesMerged,
  withOthersRenumbered,
  withPathContinued,
  withPathDeleted,
  withLinkedBelow,
  withNumber,
  withLinePointAdded,
  withPointComment,
  withPointDeleted,
  withPointMovedToLine,
  type PathPoint,
} from './corrections';
import {
  ANCHOR_ROW,
  branched,
  clicked,
  column,
  columnPlaces,
  discsOf,
  FRAMED,
  idAt,
  lineNumbered,
  pathPlaces,
  QUICKDRAW_ROWS,
  shown,
  threeLines,
  topRopeThrough,
  twoLinesAndTopRope,
  withDetourUp200,
} from './testWalls';
import { tracedWall } from './trace';
import { isTopRope, isTopRopePath, lineById, mainPath, pointById, uprightPoints, type Wall } from './wall';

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
    const added = withLinePointAdded(wall, 'quickdraw', { x: 302, y: 470 }, FRAMED, onSegment);
    for (const path of pathPlaces(added, lineNumbered(added, 3))) expect(path.slice(0, 3)).toEqual(['300,500', '302,470', '300,440']);
  });

  it('starts a line of its own elsewhere, numbered after the others, even next to a line: it is linked by hand', () => {
    const added = withLinePointAdded(threeLines(), 'quickdraw', { x: 205, y: 410 }, FRAMED);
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
    const wall = twoLinesAndTopRope();
    expect(withPointDeleted(wall, idAt(wall, 300, ANCHOR_ROW), FRAMED).lines).toHaveLength(2);
  });
});

describe('changing the kind of a point', () => {
  it('ends the paths at a quickdraw made an anchor: the points above make a line of their own', () => {
    const wall = threeLines();
    const changed = withKindChanged(wall, idAt(wall, 200, 380), 'anchor', FRAMED);
    expect(mainPlaces(changed, 2)).toEqual(['200,500', '200,440', '200,380']);
    expect(mainPlaces(changed, 4)).toEqual(['200,320', '200,260', `200,${ANCHOR_ROW}`]);
  });

  it('offers an anchor only at the top of a path or on no line, and a waypoint only on a line', () => {
    const wall = withAnchorAdded(threeLines(), { x: 700, y: ANCHOR_ROW }, FRAMED);
    expect(kindsToChangeTo(wall, idAt(wall, 200, 380))).toEqual(['waypoint']);
    expect(kindsToChangeTo(wall, idAt(wall, 200, ANCHOR_ROW))).toEqual(['quickdraw', 'waypoint']);
    expect(kindsToChangeTo(wall, idAt(wall, 700, ANCHOR_ROW))).toEqual(['quickdraw']);
    // No anchor on the wall: no row of anchors, and no anchor proposed.
    const open = tracedWall(column(100, { withAnchor: false }), FRAMED);
    expect(kindsToChangeTo(open, idAt(open, 100, 260))).toEqual(['waypoint', 'anchor']);
  });
});

describe('moving a quickdraw to another line', () => {
  it('takes it off its line and puts it where it makes the other one the least longer', () => {
    const wall = threeLines();
    const moved = withPointMovedToLine(wall, idAt(wall, 200, 380), lineNumbered(wall, 3).id, FRAMED);
    expect(mainPlaces(moved, 2)).toHaveLength(QUICKDRAW_ROWS.length);
    expect(mainPlaces(moved, 3)).toContain('200,380');
  });
});

describe('the waypoints', () => {
  it('go between the two points of the segment they are put on, as quickdraws do', () => {
    const wall = threeLines();
    const onSegment = { below: idAt(wall, 200, 440), above: idAt(wall, 200, 380) };
    const added = withLinePointAdded(wall, 'waypoint', { x: 215, y: 410 }, FRAMED, onSegment);
    expect(mainPlaces(added, 2)).toEqual(['200,500', '200,440', '215,410', '200,380', '200,320', '200,260', `200,${ANCHOR_ROW}`]);
    expect(pointById(added, idAt(added, 215, 410))!.kind).toBe('waypoint');
  });

  it('start a line of their own elsewhere, and join another line where they make it the least longer', () => {
    const wall = threeLines();
    const added = withLinePointAdded(wall, 'waypoint', { x: 100, y: 540 }, FRAMED);
    expect(mainPlaces(added, 4)).toEqual(['100,540']);
    const moved = withPointMovedToLine(added, idAt(added, 100, 540), lineNumbered(added, 1).id, FRAMED);
    expect(moved.lines).toHaveLength(3);
    expect(mainPlaces(moved, 1)).toEqual(['100,540', ...columnPlaces(100)]);
  });

  it('change kind on their paths: a quickdraw made a waypoint and back stays where it was', () => {
    const wall = threeLines();
    const id = idAt(wall, 200, 380);
    const waypoint = withKindChanged(wall, id, 'waypoint', FRAMED);
    expect(pointById(waypoint, id)!.kind).toBe('waypoint');
    expect(mainPlaces(waypoint, 2)).toEqual(columnPlaces(200));
    expect(mainPlaces(withKindChanged(waypoint, id, 'quickdraw', FRAMED), 2)).toEqual(columnPlaces(200));
  });

  it('let a line go on above them: an anchor added above a waypoint at the top ends the line', () => {
    // No anchor on the wall: no row of anchors, and no anchor proposed.
    const wall = tracedWall([...column(100, { withAnchor: false }), ...column(400, { withAnchor: false })], FRAMED);
    const line = lineNumbered(wall, 1);
    const withWaypoint = extended(wall, line.id, [{ what: 'added', kind: 'waypoint', centre: { x: 110, y: 230 } }]);
    const ended = withAnchorAdded(withWaypoint, { x: 100, y: ANCHOR_ROW }, FRAMED);
    expect(mainPlaces(ended, 1)).toEqual([...columnPlaces(100, { withAnchor: false }), '110,230', `100,${ANCHOR_ROW}`]);
  });

  it('are deleted when the path they are on is deleted, while its quickdraws are linked again', () => {
    const branch = [shown('quickdraw', 330, 320), shown('quickdraw', 330, 260), shown('anchor', 330, ANCHOR_ROW)];
    const wall = tracedWall([...column(100), ...column(200), ...column(300), ...branch], FRAMED);
    const onSegment = { below: idAt(wall, 330, 320), above: idAt(wall, 330, 260) };
    const added = withLinePointAdded(wall, 'waypoint', { x: 335, y: 290 }, FRAMED, onSegment);
    const deleted = withPathDeleted(added, lineNumbered(added, 3).id, 1, FRAMED);
    expect(mainPlaces(deleted, 4)).toEqual(['330,320', '330,260', `330,${ANCHOR_ROW}`]);
    expect(deleted.points.some(({ kind }) => kind === 'waypoint')).toBe(false);
  });

  it('left on no line, make no top-rope line with the anchor left alone: a branch of a waypoint up to its anchor, deleted', () => {
    const wall = threeLines();
    const following: PathPoint[] = [
      { what: 'added', kind: 'waypoint', centre: { x: 240, y: 250 } },
      { what: 'added', kind: 'anchor', centre: { x: 250, y: 150 } },
    ];
    const branch = branched(wall, lineNumbered(wall, 2).id, idAt(wall, 200, 320), following);
    expect(lineNumbered(branch, 2).paths).toHaveLength(2);
    const deleted = withPathDeleted(branch, lineNumbered(branch, 2).id, 1, FRAMED);
    expect(deleted.lines).toHaveLength(3);
    expect(deleted.points.some(({ kind }) => kind === 'waypoint')).toBe(false);
  });

  it('leave the detection when made of a quickdraw found: no longer found, the waypoint stays, and no quickdraw comes back there', () => {
    const points = [...column(100), ...column(200), ...column(300)];
    const wall = tracedWall(points, FRAMED);
    const id = idAt(wall, 200, 380);
    const waypoint = withKindChanged(wall, id, 'waypoint', FRAMED);
    expect(pointById(waypoint, id)!.found).toBeNull();
    const isThere = ({ centre }: { centre: { x: number; y: number } }) => centre.x === 200 && centre.y === 380;
    const notFound = adaptedToDetection(waypoint, points.filter((point) => !isThere(point)), FRAMED);
    expect(mainPlaces(notFound, 2)).toEqual(columnPlaces(200));
    const stillFound = adaptedToDetection(waypoint, points, FRAMED);
    expect(stillFound.points.filter(isThere).map(({ kind }) => kind)).toEqual(['waypoint']);
  });

  it('make a top-rope line that does not go straight up: still a top-rope line, its disc under its lowest waypoint', () => {
    const wall = topRopeThrough(twoLinesAndTopRope(), 3, { x: 330, y: 300 }, { x: 310, y: 420 });
    const topRope = lineNumbered(wall, 3);
    expect(mainPlaces(wall, 3)).toEqual(['310,420', '330,300', `300,${ANCHOR_ROW}`]);
    const upright = uprightPoints(wall.points, FRAMED);
    expect(isTopRope(topRope, upright)).toBe(true);
    expect(discsOf(wall).get(topRope.id)!.x).toBe(upright.get(idAt(wall, 310, 420))!.at.x);
  });

  it('make a top-rope line with a branch through a quickdraw: only its routes are not climbed top-rope, and the disc stays in the row', () => {
    const wall = topRopeThrough(twoLinesAndTopRope(), 3, { x: 320, y: 350 });
    const following: PathPoint[] = [
      { what: 'added', kind: 'quickdraw', centre: { x: 360, y: 290 } },
      { what: 'added', kind: 'anchor', centre: { x: 380, y: ANCHOR_ROW } },
    ];
    const withBranch = branched(wall, lineNumbered(wall, 3).id, idAt(wall, 320, 350), following);
    const line = lineNumbered(withBranch, 3);
    const upright = uprightPoints(withBranch.points, FRAMED);
    expect(line.paths.map((path) => isTopRopePath(path, upright))).toEqual([true, false]);
    expect(isTopRope(line, upright)).toBe(true);
    const discs = discsOf(withBranch);
    expect(discs.get(line.id)!.y).toBeCloseTo(discs.get(lineNumbered(withBranch, 2).id)!.y);
  });

  it('make a top-rope line that goes lower than the row of discs: its disc stays under its lowest waypoint', () => {
    const wall = topRopeThrough(twoLinesAndTopRope(), 3, { x: 330, y: 400 }, { x: 310, y: 620 });
    const lowest = uprightPoints(wall.points, FRAMED).get(idAt(wall, 310, 620))!.at;
    expect(discsOf(wall).get(lineNumbered(wall, 3).id)!.y).toBeGreaterThan(lowest.y);
  });

  it('put the disc of a line under them when they are its lowest point, with the gap seen under a quickdraw', () => {
    const wall = threeLines();
    const added = withLinePointAdded(wall, 'waypoint', { x: 100, y: 540 }, FRAMED);
    const moved = withPointMovedToLine(added, idAt(added, 100, 540), lineNumbered(added, 1).id, FRAMED);
    const upright = uprightPoints(moved.points, FRAMED);
    const [lowest, lowestBeside] = [idAt(moved, 100, 540), idAt(moved, 200, 500)].map((id) => upright.get(id)!.at);
    const [disc, discBeside] = [1, 2].map((number) => discsOf(moved).get(lineNumbered(moved, number).id)!);
    expect(disc!.x).toBe(lowest!.x);
    // The frame of a quickdraw reaches half its height, 13 pixels, below its centre; a waypoint is a dot.
    expect(disc!.y - lowest!.y).toBeCloseTo(discBeside!.y - lowestBeside!.y - 13);
  });

  it('put the disc under the quickdraw above them when its frame reaches lower: the gap under the frame stays', () => {
    const wall = threeLines();
    const under = withLinePointAdded(wall, 'waypoint', { x: 100, y: 505 }, FRAMED, { below: null, above: idAt(wall, 100, 500) });
    expect(mainPlaces(under, 1)[0]).toBe('100,505');
    const [disc, discBeside] = [1, 2].map((number) => discsOf(under).get(lineNumbered(under, number).id)!);
    expect(disc!.y).toBeCloseTo(discBeside!.y);
  });
});

describe('the paths', () => {
  it('adds a detour by the quickdraws of the next line, which keep their line', () => {
    const detour = withDetourUp200(threeLines(), 1, 100);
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
    const added = withLinePointAdded(wall, 'quickdraw', { x: 302, y: 320 }, FRAMED);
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
    const wall = twoLinesAndTopRope();
    const topRope = lineNumbered(wall, 3);
    expect(mainPlaces(wall, 3)).toEqual([`300,${ANCHOR_ROW}`]);
    const anchorId = idAt(wall, 300, ANCHOR_ROW);
    const once = withLinkedBelow(wall, topRope.id, anchorId, { what: 'added', kind: 'quickdraw', centre: { x: 300, y: 260 } }, FRAMED)!.wall;
    const alone = withLinePointAdded(once, 'quickdraw', { x: 302, y: 320 }, FRAMED);
    expect(alone.lines).toHaveLength(4);
    const twice = withLinkedBelow(alone, topRope.id, anchorId, { what: 'point', id: idAt(alone, 302, 320) }, FRAMED)!.wall;
    expect(twice.lines).toHaveLength(3);
    expect(mainPlaces(twice, 3)).toEqual(['302,320', '300,260', `300,${ANCHOR_ROW}`]);
    expect(withLinkedBelow(twice, topRope.id, anchorId, { what: 'point', id: idAt(twice, 300, 260) }, FRAMED)).toBeNull();
  });

  it('goes on down the top-rope line of an anchor, with a single path, but no other line up to it', () => {
    const wall = topRopeThrough(twoLinesAndTopRope(), 3, { x: 320, y: 350 });
    expect(topRopeLineOf(wall, idAt(wall, 300, ANCHOR_ROW), FRAMED)?.id).toBe(lineNumbered(wall, 3).id);
    expect(topRopeLineOf(wall, idAt(wall, 200, ANCHOR_ROW), FRAMED)).toBeUndefined();
  });

  it('starts a line of its own down from an anchor on no line, numbered after the others', () => {
    const wall = withAnchorAdded(threeLines(), { x: 700, y: ANCHOR_ROW }, FRAMED);
    const linked = withLinkedBelow(wall, null, idAt(wall, 700, ANCHOR_ROW), { what: 'added', kind: 'quickdraw', centre: { x: 700, y: 260 } }, FRAMED)!;
    expect(mainPlaces(linked.wall, 4)).toEqual(['700,260', `700,${ANCHOR_ROW}`]);
    expect(linked.lineId).toBe(lineNumbered(linked.wall, 4).id);
  });

  it('makes the points linked down from an anchor a branch of the line it reaches', () => {
    const wall = twoLinesAndTopRope();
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

describe('the comments', () => {
  it('are written on a point or on the disc of a line, without the spaces around them, and an empty one takes them away', () => {
    const wall = threeLines();
    const pointId = idAt(wall, 200, 440);
    const commented = withPointComment(wall, pointId, '  Maillon usé ');
    expect(pointById(commented, pointId)!.comment).toBe('Maillon usé');
    expect(pointById(withPointComment(commented, pointId, '  '), pointId)!.comment).toBeNull();
    const lineId = lineNumbered(wall, 2).id;
    expect(lineById(withLineComment(wall, lineId, 'Voie école'), lineId)!.comment).toBe('Voie école');
  });

  it('leave the wall as it is when they do not change, or are written on nothing: there is nothing to undo', () => {
    const wall = threeLines();
    const pointId = idAt(wall, 200, 440);
    const commented = withPointComment(wall, pointId, 'Maillon usé');
    expect(withPointComment(commented, pointId, 'Maillon usé ')).toBe(commented);
    expect(withPointComment(wall, pointId, '')).toBe(wall);
    expect(withLineComment(wall, lineNumbered(wall, 2).id, ' ')).toBe(wall);
    expect(withPointComment(wall, wall.nextId, 'Maillon usé')).toBe(wall);
    expect(withLineComment(wall, wall.nextId, 'Voie école')).toBe(wall);
  });

  it('stay on a point made of another kind', () => {
    const wall = threeLines();
    const pointId = idAt(wall, 200, 440);
    const changed = withKindChanged(withPointComment(wall, pointId, 'Maillon usé'), pointId, 'waypoint', FRAMED);
    expect(pointById(changed, pointId)).toMatchObject({ kind: 'waypoint', comment: 'Maillon usé' });
  });

  it('go with the disc to the part above a cut, which goes up to the anchor', () => {
    const wall = threeLines();
    const lineId = lineNumbered(wall, 2).id;
    const cut = withLineCut(withLineComment(wall, lineId, 'Voie école'), lineId, { below: idAt(wall, 200, 440), above: idAt(wall, 200, 380) });
    expect(lineNumbered(cut, 2).comment).toBeNull();
    expect(lineNumbered(cut, 4).comment).toBe('Voie école');
    expect([...discsOf(cut).keys()]).toContain(lineNumbered(cut, 4).id);
    expect([...discsOf(cut).keys()]).not.toContain(lineId);
  });

  it('of two lines merged are both kept, the one of the line whose disc stays first, and once when they are the same', () => {
    const wall = threeLines();
    const lineId = lineNumbered(wall, 2).id;
    const cut = withLineCut(withLineComment(wall, lineId, 'Voie école'), lineId, { below: idAt(wall, 200, 440), above: idAt(wall, 200, 380) });
    const lower = withLineComment(cut, lineId, 'Pied abîmé');
    expect(lineNumbered(withLinesMerged(lower, lineId, lineNumbered(lower, 4).id, FRAMED), 4).comment).toBe('Voie école / Pied abîmé');
    const same = withLineComment(cut, lineId, 'Voie école');
    expect(lineNumbered(withLinesMerged(same, lineId, lineNumbered(same, 4).id, FRAMED), 4).comment).toBe('Voie école');
  });

  it('of a line taken whole by a path linked go to the line linked to, after its own', () => {
    // Too far aside to be found as a branch of the line at 300.
    const high = [shown('quickdraw', 420, 320), shown('quickdraw', 420, 260), shown('anchor', 420, ANCHOR_ROW)];
    const traced = tracedWall([...column(100), ...column(300, { withAnchor: false, rows: QUICKDRAW_ROWS.slice(2) }), ...high], FRAMED);
    const highLine = traced.lines.find((line) => line.paths[0]![0] === idAt(traced, 420, 320))!;
    const lineOf300 = traced.lines.find((line) => line.paths[0]![0] === idAt(traced, 300, 500))!;
    const wall = withLineComment(withLineComment(traced, highLine.id, 'Branche'), lineOf300.id, 'Pied abîmé');
    const joined = branched(wall, lineOf300.id, idAt(wall, 300, 380), clicked(...highLine.paths[0]!));
    expect(lineById(joined, lineOf300.id)!.comment).toBe('Pied abîmé / Branche');
  });

  it('of a line taken whole linking down from an anchor go to the line made', () => {
    const withAnchor = withAnchorAdded(threeLines(), { x: 700, y: ANCHOR_ROW }, FRAMED);
    const alone = withLinePointAdded(withAnchor, 'quickdraw', { x: 700, y: 260 }, FRAMED);
    const wall = withLineComment(alone, lineNumbered(alone, 4).id, 'Dégaine seule');
    const linked = withLinkedBelow(wall, null, idAt(wall, 700, ANCHOR_ROW), { what: 'point', id: idAt(wall, 700, 260) }, FRAMED)!;
    expect(lineById(linked.wall, linked.lineId)!.comment).toBe('Dégaine seule');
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
