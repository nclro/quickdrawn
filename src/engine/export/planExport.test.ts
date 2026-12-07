import { describe, expect, it } from 'vitest';
import { withLineComment, withLinePointAdded, withPointComment } from '../lines/corrections';
import {
  ANCHOR_ROW,
  column,
  discsOf,
  FRAMED,
  idAt,
  IMAGE,
  lineNumbered,
  QUICKDRAW_ROWS,
  threeLines,
  topRopeThrough,
  wallWithEveryKindOfPath,
  withLineOneWithoutAnchor,
} from '../lines/testWalls';
import type { Rectangle } from '../geometry';
import { tracedWall } from '../lines/trace';
import { idsOnLines, mainPath, type FramedImage, type Wall } from '../lines/wall';
import { initialProfiles, withProfileAdded, withProfileChosen } from '../profiles/profiles';
import { endsOfPath } from '../profiles/stretches';
import { newProject, type Project, type ProjectWork } from '../project/project';
import { initialRoutes, loadedRouteFile, type WallRoutes } from '../routes/wallRoutes';
import { exportBlocks, exportCheck, exportedPlan, planText, PLAN_FORMAT, routeErrorCount, type ExportedPlan } from './planExport';

/** A list of routes, a red one on each line given. */
function routesOn(wall: Wall, lineNumbers: number[]): WallRoutes {
  const text = JSON.stringify({
    format: 'quickdrawn-routes',
    version: 1,
    colors: { rouge: '#d22027' },
    routes: lineNumbers.map((line) => ({ line, color: 'rouge' })),
  });
  return { ...initialRoutes(), file: loadedRouteFile({ name: 'voies.json', text }, wall) };
}

function placesOfPath(plan: ExportedPlan, number: number, pathIndex = 0): [number, number][] {
  const at = new Map(plan.points.map(({ id, at }) => [id, at]));
  return plan.lines.find(({ id }) => id === number)!.paths[pathIndex]!.points.map((id) => at.get(id)!);
}

describe('the plan exported', () => {
  it('gives each line its disc, apart from its paths, and its paths up to an anchor with its name, each point once, in the places of the image', () => {
    // The framing of FRAMED keeps the whole image: the places exported are those of the image.
    const wall = wallWithEveryKindOfPath();
    const plan = exportedPlan(wall, initialProfiles(), FRAMED);
    expect(plan).toMatchObject({ format: PLAN_FORMAT, version: 1, image: { file: 'plan.webp', ...IMAGE }, profiles: [] });
    const pointById = new Map(plan.points.map((point) => [point.id, point]));
    const anchorName = (id: number) => {
      const point = pointById.get(id)!;
      return point.kind === 'anchor' ? point.name : null;
    };
    expect(plan.lines.map(({ id, paths }) => ({ id, anchors: paths.map(({ points }) => anchorName(points.at(-1)!)) }))).toEqual([
      { id: 1, anchors: ['1'] },
      { id: 2, anchors: ['2'] },
      { id: 3, anchors: ['3', '3b'] },
      { id: 5, anchors: ['5'] },
    ]);
    const discPlace = (number: number): [number, number] => {
      const disc = discsOf(wall).get(lineNumbered(wall, number).id)!;
      return [Math.round(disc.x + IMAGE.width / 2), Math.round(disc.y + IMAGE.height / 2)];
    };
    expect(placesOfPath(plan, 1)).toEqual([...QUICKDRAW_ROWS.map((y): [number, number] => [100, y]).reverse(), [100, ANCHOR_ROW]]);
    expect(placesOfPath(plan, 3, 1)).toEqual([[300, 500], [300, 440], [400, 380], [400, 320], [400, 260], [400, ANCHOR_ROW]]);
    expect(placesOfPath(plan, 5)).toEqual([[500, ANCHOR_ROW]]);
    expect(plan.lines.map(({ id, disc }) => ({ id, disc: pointById.get(disc) }))).toEqual(
      [1, 2, 3, 5].map((id) => ({ id, disc: { id: expect.any(Number), kind: 'disc', at: discPlace(id) } })),
    );
    expect(plan.lines.flatMap(({ paths }) => paths.flatMap(({ points }) => points)).map((id) => pointById.get(id)!.kind)).not.toContain('disc');
    // Lines 1 to 3 have a disc and 6 points each, the branch 4 more, the top rope a disc and its
    // anchor: the points the branch shares with its line are given once, the two lowest of the
    // fourth column, on no path, not at all.
    expect(plan.points.map(({ id }) => id)).toEqual(Array.from({ length: 3 * 7 + 4 + 2 }, (_, index) => index + 1));
    expect(plan.points.filter(({ kind }) => kind === 'disc')).toHaveLength(plan.lines.length);
    expect(plan.points.filter((point) => 'name' in point).map(({ kind }) => kind)).toEqual(['anchor', 'anchor', 'anchor', 'anchor', 'anchor']);
  });

  it('gives each path the profile of each of its stretches, from the bottom up, numbered from the least steep', () => {
    const wall = wallWithEveryKindOfPath();
    const first = lineNumbered(wall, 1);
    let profiles = withProfileAdded(withProfileAdded(initialProfiles(), 'vertical', 0), 'dalle', -10);
    const [lowest, , third] = endsOfPath(mainPath(first));
    profiles = withProfileChosen(profiles, [lowest!], 1);
    profiles = withProfileChosen(profiles, [third!], 2);
    const plan = exportedPlan(wall, profiles, FRAMED);
    expect(plan.profiles).toEqual([
      { id: 1, label: 'dalle', angle: -10 },
      { id: 2, label: 'vertical', angle: 0 },
    ]);
    const path = plan.lines[0]!.paths[0]!;
    expect(path.profiles).toEqual([2, null, 1, null, null]);
    expect(path.profiles).toHaveLength(path.points.length - 1);
    expect(plan.lines.find(({ id }) => id === 5)!.paths[0]!.profiles).toEqual([]);
  });

  it('gives the waypoints of the paths, a stretch up to each, and those of a top-rope line, which has no quickdraw', () => {
    const wall = wallWithEveryKindOfPath();
    const onSegment = { below: idAt(wall, 100, 440), above: idAt(wall, 100, 380) };
    const bent = withLinePointAdded(wall, 'waypoint', { x: 115, y: 410 }, FRAMED, onSegment);
    const withWaypoints = topRopeThrough(bent, 5, { x: 520, y: 320 });
    expect(exportBlocks(withWaypoints, FRAMED)).toEqual([]);
    const plan = exportedPlan(withWaypoints, initialProfiles(), FRAMED);
    const kindOf = new Map(plan.points.map(({ id, kind }) => [id, kind]));
    const lineOf = (number: number) => plan.lines.find(({ id }) => id === number)!;
    expect(lineOf(1).paths[0]!.points.map((id) => kindOf.get(id))).toEqual(['quickdraw', 'quickdraw', 'waypoint', 'quickdraw', 'quickdraw', 'quickdraw', 'anchor']);
    expect(lineOf(1).paths[0]!.profiles).toEqual([null, null, null, null, null, null]);
    expect(lineOf(5).paths[0]!.points.map((id) => kindOf.get(id))).toEqual(['waypoint', 'anchor']);
    expect(lineOf(5).paths[0]!.profiles).toEqual([null]);
  });

  it('gives the comments of the lines and of their points, last of their fields, and none of a point on no line', () => {
    const wall = wallWithEveryKindOfPath();
    const anchor = mainPath(lineNumbered(wall, 2)).at(-1)!;
    const alone = wall.points.find(({ id }) => !idsOnLines(wall.lines).has(id))!.id;
    const commented = withLineComment(
      withPointComment(withPointComment(wall, anchor, 'Relais à resserrer'), alone, 'Dégaine seule'),
      lineNumbered(wall, 3).id,
      'Voie école',
    );
    expect(exportBlocks(commented, FRAMED)).toEqual([]);
    const plan = exportedPlan(commented, initialProfiles(), FRAMED);
    expect(plan.lines.filter((line) => 'comment' in line)).toEqual([expect.objectContaining({ id: 3, comment: 'Voie école' })]);
    expect(Object.keys(plan.lines.find(({ id }) => id === 3)!).at(-1)).toBe('comment');
    const anchorOfLine2 = plan.lines.find(({ id }) => id === 2)!.paths[0]!.points.at(-1)!;
    expect(plan.points.filter((point) => 'comment' in point)).toEqual([
      { id: anchorOfLine2, kind: 'anchor', name: '2', at: expect.any(Array), comment: 'Relais à resserrer' },
    ]);
  });

  it('is written as JSON, a profile, a line or a point on each line of text', () => {
    const plan = exportedPlan(wallWithEveryKindOfPath(), initialProfiles(), FRAMED);
    const text = planText(plan);
    expect(JSON.parse(text)).toEqual(plan);
    expect(text).toContain('\n  "profiles": [],\n');
    expect(text.split('\n').filter((line) => line.startsWith('    {"id":'))).toHaveLength(plan.profiles.length + plan.lines.length + plan.points.length);
  });
});

describe('what keeps a wall from being exported', () => {
  it('is nothing for a wall whose lines all go up to an anchor, under numbers of their own', () => {
    expect(exportBlocks(wallWithEveryKindOfPath(), FRAMED)).toEqual([]);
  });

  it('is a wall with no line, lines without an anchor, or numbers that several lines have', () => {
    expect(exportBlocks(null, FRAMED)).toEqual([{ kind: 'noLines' }]);
    const traced = threeLines();
    // Line 2 stops under its anchor; line 3 takes the number of line 1.
    const lines = traced.lines.map((line) => {
      if (line.number === 2) return { ...line, paths: [mainPath(line).slice(0, -1)] };
      return line.number === 3 ? { ...line, number: 1 } : line;
    });
    expect(exportBlocks({ ...traced, lines }, FRAMED)).toEqual([
      { kind: 'noAnchor', lineNumbers: [2] },
      { kind: 'sameNumber', lineNumbers: [1] },
    ]);
  });

  it('is lines up to an anchor the tracing proposed, until it is validated', () => {
    // The column at 200 goes up to no anchor: the tracing proposes one.
    const wall = tracedWall([...column(100), ...column(200, { withAnchor: false })], FRAMED);
    expect(exportBlocks(wall, FRAMED)).toEqual([{ kind: 'proposedAnchor', lineNumbers: [2] }]);
    const proposed = mainPath(lineNumbered(wall, 2)).at(-1)!;
    const validated = { ...wall, points: wall.points.map((point) => (point.id === proposed ? { ...point, isDoubtful: false } : point)) };
    expect(exportBlocks(validated, FRAMED)).toEqual([]);
  });

  it('is lines whose disc or a point is out of the image exported: the site would not draw them', () => {
    const wall = threeLines();
    const framedIn = (crop: Partial<Rectangle>): FramedImage => ({ ...FRAMED, framing: { ...FRAMED.framing, crop: { ...FRAMED.framing.crop, ...crop } } });
    // The frame leaves out the column of line 1, at 100 pixels from the left of the image.
    const left = 150 - IMAGE.width / 2;
    expect(exportBlocks(wall, framedIn({ left, width: IMAGE.width / 2 - left }))).toEqual([{ kind: 'outsideImage', lineNumbers: [1] }]);
    // The frame ends between the lowest quickdraws and the discs, under them: in the upright image, from its centre.
    const lowestQuickdraw = Math.max(...QUICKDRAW_ROWS) - IMAGE.height / 2;
    const highestDisc = Math.min(...[...discsOf(wall).values()].map(({ y }) => y));
    const top = FRAMED.framing.crop.top;
    expect(exportBlocks(wall, framedIn({ height: (lowestQuickdraw + highestDisc) / 2 - top }))).toEqual([{ kind: 'outsideImage', lineNumbers: [1, 2, 3] }]);
  });
});

describe('the errors of the list of the routes, that keep a wall from being exported', () => {
  it('are none without a list, or with a list whose routes all find their line', () => {
    const wall = wallWithEveryKindOfPath();
    expect(routeErrorCount(wall, FRAMED, initialRoutes())).toBe(0);
    // Lines 2, 3 and 5 have no route: a warning, not an error.
    expect(routeErrorCount(wall, FRAMED, routesOn(wall, [1]))).toBe(0);
  });

  it('count the routes on no line, as the alerts of the step of the routes tell them', () => {
    const wall = wallWithEveryKindOfPath();
    expect(routeErrorCount(wall, FRAMED, routesOn(wall, [1, 4, 9]))).toBe(2);
  });
});

describe('what refuses the export of a project', () => {
  function projectWith(work: Partial<ProjectWork>, width = IMAGE.width): Project {
    const project = newProject({ blob: new Blob([]), width, height: IMAGE.height, source: { fileName: 'grand-mur.png', pdfPageNumber: null } });
    return { ...project, work: { ...project.work, ...work } };
  }

  it('is nothing for lines up to date and without errors: the wall is exported, over the image framed', () => {
    const wall = wallWithEveryKindOfPath();
    expect(exportCheck(projectWith({ wall, routes: routesOn(wall, [1]) }))).toEqual({ refusal: null, wall, framed: FRAMED });
  });

  it('is first an image too large for WebP, whatever the lines', () => {
    const project = projectWith({ wall: wallWithEveryKindOfPath(), areLinesUpToDate: false }, 20000);
    expect(exportCheck(project).refusal).toEqual({ reason: 'imageTooLarge', size: { width: 20000, height: IMAGE.height } });
  });

  it('is then lines not up to date, told alone, with whether their step is shown', () => {
    const wall = withLineOneWithoutAnchor(wallWithEveryKindOfPath());
    expect(exportCheck(projectWith({ wall, areLinesUpToDate: false, step: 'lines' })).refusal).toEqual({ reason: 'linesOutdated', isLinesStepShown: true });
    expect(exportCheck(projectWith({ wall, areLinesUpToDate: false, step: 'routes' })).refusal).toEqual({ reason: 'linesOutdated', isLinesStepShown: false });
  });

  it('is then the errors of the lines, and last those of the list of the routes', () => {
    const wall = wallWithEveryKindOfPath();
    const withoutAnchor = withLineOneWithoutAnchor(wall);
    const routes = routesOn(wall, [1, 9]);
    expect(exportCheck(projectWith({ wall: null })).refusal).toEqual({ reason: 'exportBlocked', blocks: [{ kind: 'noLines' }] });
    expect(exportCheck(projectWith({ wall: withoutAnchor, routes })).refusal).toEqual({
      reason: 'exportBlocked',
      blocks: [{ kind: 'noAnchor', lineNumbers: [1] }],
    });
    expect(exportCheck(projectWith({ wall, routes })).refusal).toEqual({ reason: 'routeErrors', count: 1 });
  });
});
