import { describe, expect, it } from 'vitest';
import { withLineComment, withPointComment, withPointInserted } from '../lines/corrections';
import {
  ANCHOR_ROW,
  column,
  discsOf,
  FRAMED,
  idAt,
  IMAGE,
  lineNumbered,
  multiPitchWall,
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
import { exportBlocks, exportCheck, exportedPlan, planText, PLAN_FORMAT, routeErrorCount, type ExportedPitch, type ExportedPlan } from './planExport';

/** A list of routes, a red one on each pitch given, by the number of its line of one pitch. */
function routesOn(wall: Wall, lineNumbers: number[]): WallRoutes {
  const text = JSON.stringify({
    format: 'quickdrawn-routes',
    version: 1,
    colors: { rouge: '#d22027' },
    pitches: lineNumbers.map((pitch) => ({ pitch, color: 'rouge' })),
  });
  return { ...initialRoutes(), file: loadedRouteFile({ name: 'voies.json', text }, wall) };
}

function pitchOf(plan: ExportedPlan, id: string): ExportedPitch {
  return plan.pitches.find((pitch) => pitch.id === id)!;
}

function placesOfPitch(plan: ExportedPlan, id: string): [number, number][] {
  const at = new Map(plan.points.map((point) => [point.id, point.at]));
  return pitchOf(plan, id).points.map((pointId) => at.get(pointId)!);
}

/** The names of the anchors, in the order of their ids. */
function anchorNamesOf(plan: ExportedPlan): string[] {
  return plan.points.flatMap((point) => (point.kind === 'anchor' ? [point.name] : []));
}

describe('the plan exported', () => {
  it('gives each line its disc, apart from its pitches, and its pitches up to an anchor with its name, each point once, in the places of the image', () => {
    // The framing of FRAMED keeps the whole image: the places exported are those of the image.
    const wall = wallWithEveryKindOfPath();
    const plan = exportedPlan(wall, initialProfiles(), FRAMED);
    expect(plan).toMatchObject({ format: PLAN_FORMAT, version: 1, image: { file: 'plan.webp', ...IMAGE }, profiles: [] });
    const pointById = new Map(plan.points.map((point) => [point.id, point]));
    const anchorName = (id: number) => {
      const point = pointById.get(id)!;
      return point.kind === 'anchor' ? point.name : null;
    };
    expect(plan.lines.map(({ id, pitches }) => ({ id, pitches, anchors: pitches.map((pitch) => anchorName(pitchOf(plan, pitch).points.at(-1)!)) }))).toEqual([
      { id: 1, pitches: ['1'], anchors: ['1'] },
      { id: 2, pitches: ['2'], anchors: ['2'] },
      { id: 3, pitches: ['3', '3b'], anchors: ['3', '3b'] },
      { id: 5, pitches: ['5'], anchors: ['5'] },
    ]);
    expect(plan.pitches.map(({ id }) => id)).toEqual(['1', '2', '3', '3b', '5']);
    const discPlace = (number: number): [number, number] => {
      const disc = discsOf(wall).get(lineNumbered(wall, number).id)!;
      return [Math.round(disc.x + IMAGE.width / 2), Math.round(disc.y + IMAGE.height / 2)];
    };
    expect(placesOfPitch(plan, '1')).toEqual([...QUICKDRAW_ROWS.map((y): [number, number] => [100, y]).reverse(), [100, ANCHOR_ROW]]);
    expect(placesOfPitch(plan, '3b')).toEqual([[300, 500], [300, 440], [400, 380], [400, 320], [400, 260], [400, ANCHOR_ROW]]);
    expect(placesOfPitch(plan, '5')).toEqual([[500, ANCHOR_ROW]]);
    expect(plan.lines.map(({ id, disc }) => ({ id, disc: pointById.get(disc) }))).toEqual(
      [1, 2, 3, 5].map((id) => ({ id, disc: { id: expect.any(Number), kind: 'disc', at: discPlace(id) } })),
    );
    expect(plan.pitches.flatMap(({ points }) => points).map((id) => pointById.get(id)!.kind)).not.toContain('disc');
    // Lines 1 to 3 have a disc and 6 points each, the branch 4 more, the top rope a disc and its
    // anchor: the points the branch shares with its line are given once, the two lowest of the
    // fourth column, on no pitch, not at all.
    expect(plan.points.map(({ id }) => id)).toEqual(Array.from({ length: 3 * 7 + 4 + 2 }, (_, index) => index + 1));
    expect(plan.points.filter(({ kind }) => kind === 'disc')).toHaveLength(plan.lines.length);
    expect(plan.points.filter((point) => 'name' in point).map(({ kind }) => kind)).toEqual(['anchor', 'anchor', 'anchor', 'anchor', 'anchor']);
  });

  it('gives each pitch the profile of each of its stretches, from the bottom up, numbered from the least steep', () => {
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
    const pitch = pitchOf(plan, '1');
    expect(pitch.profiles).toEqual([2, null, 1, null, null]);
    expect(pitch.profiles).toHaveLength(pitch.points.length - 1);
    expect(pitchOf(plan, '5').profiles).toEqual([]);
  });

  it('gives the waypoints of the pitches, a stretch up to each, and those of a top-rope line, which has no quickdraw', () => {
    const wall = wallWithEveryKindOfPath();
    const onSegment = { below: idAt(wall, 100, 440), above: idAt(wall, 100, 380) };
    const bent = withPointInserted(wall, 'waypoint', { x: 115, y: 410 }, FRAMED, onSegment);
    const withWaypoints = topRopeThrough(bent, 5, { x: 520, y: 320 });
    expect(exportBlocks(withWaypoints, FRAMED)).toEqual([]);
    const plan = exportedPlan(withWaypoints, initialProfiles(), FRAMED);
    const kindOf = new Map(plan.points.map(({ id, kind }) => [id, kind]));
    expect(pitchOf(plan, '1').points.map((id) => kindOf.get(id))).toEqual(['quickdraw', 'quickdraw', 'waypoint', 'quickdraw', 'quickdraw', 'quickdraw', 'anchor']);
    expect(pitchOf(plan, '1').profiles).toEqual([null, null, null, null, null, null]);
    expect(pitchOf(plan, '5').points.map((id) => kindOf.get(id))).toEqual(['waypoint', 'anchor']);
    expect(pitchOf(plan, '5').profiles).toEqual([null]);
  });

  it('cuts the paths at their anchors: a pitch from an anchor starts on it, a section two lines go up is a pitch of each, with the same points and profiles', () => {
    const wall = multiPitchWall();
    const stretchAboveRelay = endsOfPath(mainPath(lineNumbered(wall, 1)))[2]!;
    const profiles = withProfileChosen(withProfileAdded(initialProfiles(), 'dévers', 20), [stretchAboveRelay], 1);
    const plan = exportedPlan(wall, profiles, FRAMED);
    expect(plan.lines.map(({ id, pitches }) => [id, pitches])).toEqual([
      [1, ['1.1', '1.2']],
      [2, ['2.1', '2.2']],
      [3, ['3.1', '3.2', '3b.2']],
    ]);
    expect(plan.pitches.map(({ id }) => id)).toEqual(['1.1', '1.2', '2.1', '2.2', '3.1', '3.2', '3b.2']);
    expect(placesOfPitch(plan, '1.1')).toEqual([[100, 500], [100, 440], [100, 380]]);
    expect(pitchOf(plan, '1.2').profiles).toEqual([1, null, null]);
    expect(pitchOf(plan, '2.2')).toEqual({ ...pitchOf(plan, '1.2'), id: '2.2' });
    expect(placesOfPitch(plan, '2.1')).toEqual([[200, 500], [200, 440], [100, 380]]);
    expect(placesOfPitch(plan, '3b.2')).toEqual([[300, 440], [360, 320], [360, 260], [360, ANCHOR_ROW]]);
    expect(pitchOf(plan, '3b.2').points[0]).toBe(pitchOf(plan, '3.1').points.at(-1));
    expect(anchorNamesOf(plan)).toEqual(['1-1', '1', '3-1', '3', '3b']);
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
    const anchorOfLine2 = pitchOf(plan, '2').points.at(-1)!;
    expect(plan.points.filter((point) => 'comment' in point)).toEqual([
      { id: anchorOfLine2, kind: 'anchor', name: '2', at: expect.any(Array), comment: 'Relais à resserrer' },
    ]);
  });

  it('is written as JSON, a profile, a line, a pitch or a point on each line of text', () => {
    const plan = exportedPlan(wallWithEveryKindOfPath(), initialProfiles(), FRAMED);
    const text = planText(plan);
    expect(JSON.parse(text)).toEqual(plan);
    expect(text).toContain('\n  "profiles": [],\n');
    expect(text.split('\n').filter((line) => line.startsWith('    {"id":'))).toHaveLength(plan.profiles.length + plan.lines.length + plan.pitches.length + plan.points.length);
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
  it('are none without a list, or with a list whose routes all find their pitch', () => {
    const wall = wallWithEveryKindOfPath();
    expect(routeErrorCount(wall, FRAMED, initialRoutes())).toBe(0);
    // Lines 2, 3 and 5 have no route: a warning, not an error.
    expect(routeErrorCount(wall, FRAMED, routesOn(wall, [1]))).toBe(0);
  });

  it('count the routes on no pitch, as the alerts of the step of the routes tell them', () => {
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
