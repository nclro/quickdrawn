import { describe, expect, it } from 'vitest';
import type { WallPoint } from '../lines/wall';
import { initialProfiles } from '../profiles/profiles';
import { initialRoutes } from '../routes/wallRoutes';
import { PROJECT_FORMAT_VERSION, readWrittenProject, writtenProject, type ProjectReadingFailure, type WrittenProject } from './projectFormat';
import { readingFailure, sampleProject } from './testProjects';

/** The sample project as written, through JSON, as it is read back from a file. */
function written(): WrittenProject {
  return JSON.parse(JSON.stringify(writtenProject(sampleProject()))) as WrittenProject;
}

function readingFailureOf(value: unknown): Promise<ProjectReadingFailure> {
  return readingFailure(() => readWrittenProject(value));
}

describe('written project', () => {
  it('is read back as it was written, through JSON', () => {
    const { wallImage, work } = sampleProject();
    expect(readWrittenProject(written())).toEqual({ source: wallImage.source, work });
  });

  it('is read back with lines never traced', () => {
    const value = { ...written(), wall: null };
    expect(readWrittenProject(value).work.wall).toBeNull();
  });

  it('tells the place of a value of the wrong kind, or missing', async () => {
    const value = written();
    Object.assign(value.wall!.points[1]!.centre, { x: '12' });
    expect(await readingFailureOf(value)).toEqual({ reason: 'damagedProject', place: 'wall.points[1].centre.x' });
    const { sensitivity: _left, ...detection } = written().detection;
    expect(await readingFailureOf({ ...written(), detection })).toEqual({ reason: 'damagedProject', place: 'detection.sensitivity' });
  });

  it('reads a waypoint of the wall, but refuses one in the detection, which finds none', async () => {
    expect(readWrittenProject(written()).work.wall!.points.filter(({ kind }) => kind === 'waypoint')).toHaveLength(1);
    const value = written();
    Object.assign(value.detection.examples[0]!, { kind: 'waypoint' });
    expect(await readingFailureOf(value)).toEqual({ reason: 'damagedProject', place: 'detection.examples[0].kind' });
  });

  it('refuses a path through a point the wall does not have', async () => {
    const value = written();
    value.wall!.lines[0]!.paths[0]!.push(value.wall!.nextId + 1);
    expect(await readingFailureOf(value)).toEqual({ reason: 'damagedProject', place: 'wall.lines[0].paths[0]' });
  });

  it('refuses a value out of its range: a frame without width, a sensitivity above 1, a point twice on a path', async () => {
    const withoutWidth = written();
    withoutWidth.framing.crop.width = 0;
    expect(await readingFailureOf(withoutWidth)).toEqual({ reason: 'damagedProject', place: 'framing.crop.width' });
    const tooSensitive = written();
    tooSensitive.detection.sensitivity.quickdraw = 1.5;
    expect(await readingFailureOf(tooSensitive)).toEqual({ reason: 'damagedProject', place: 'detection.sensitivity.quickdraw' });
    const twice = written();
    const path = twice.wall!.lines[0]!.paths[0]!;
    path.push(path[0]!);
    expect(await readingFailureOf(twice)).toEqual({ reason: 'damagedProject', place: 'wall.lines[0].paths[0]' });
  });

  it('refuses an id given twice, or not below the next one', async () => {
    const value = written();
    const [first, second] = value.wall!.points as [WallPoint, WallPoint];
    second.id = first.id;
    expect(await readingFailureOf(value)).toEqual({ reason: 'damagedProject', place: 'wall' });
    expect(await readingFailureOf({ ...written(), wall: { ...written().wall!, nextId: 1 } })).toEqual({ reason: 'damagedProject', place: 'wall.nextId' });
  });

  it('reads routes without a list, and refuses a list of routes that cannot be read again', async () => {
    expect(readWrittenProject({ ...written(), routes: initialRoutes() }).work.routes).toEqual(initialRoutes());
    const damaged = written();
    damaged.routes.file!.text = damaged.routes.file!.text.replace('"#40e0d0"}]', '"#40e0d0"},]');
    expect(await readingFailureOf(damaged)).toEqual({ reason: 'damagedProject', place: 'routes.file.text' });
  });

  it('reads profiles without any, and refuses a profile given twice, a stretch chosen twice, a choice of a profile the wall does not have, or a stretch from no point nor disc', async () => {
    expect(readWrittenProject({ ...written(), profiles: initialProfiles() }).work.profiles).toEqual(initialProfiles());
    const twice = written();
    twice.profiles.list[1]!.id = twice.profiles.list[0]!.id;
    expect(await readingFailureOf(twice)).toEqual({ reason: 'damagedProject', place: 'profiles.list' });
    const chosenTwice = written();
    chosenTwice.profiles.chosen.push({ ...chosenTwice.profiles.chosen[0]! });
    expect(await readingFailureOf(chosenTwice)).toEqual({ reason: 'damagedProject', place: 'profiles.chosen' });
    const unknown = written();
    unknown.profiles.chosen[0]!.profileId = 2;
    expect(await readingFailureOf(unknown)).toEqual({ reason: 'damagedProject', place: 'profiles.chosen[0].profileId' });
    const fromNowhere = written();
    Object.assign(fromNowhere.profiles.chosen[0]!, { below: null });
    expect(await readingFailureOf(fromNowhere)).toEqual({ reason: 'damagedProject', place: 'profiles.chosen[0].below' });
  });

  it('refuses a project of a newer version', async () => {
    expect(await readingFailureOf({ ...written(), version: PROJECT_FORMAT_VERSION + 1 })).toEqual({ reason: 'newerProject' });
  });

  it('refuses what is not a project', async () => {
    expect(await readingFailureOf({ format: 'quickdrawn-routes', version: 1 })).toEqual({ reason: 'damagedProject', place: 'format' });
    expect(await readingFailureOf([written()])).toEqual({ reason: 'damagedProject', place: null });
  });
});
