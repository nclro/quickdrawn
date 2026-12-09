import { pixelCrop } from '../framing/framing';
import { rectangleContains, type Point, type Size } from '../geometry';
import { anchorNames } from '../lines/anchorNames';
import { measuresWithDiscs } from '../lines/discs';
import { hasNumberOfAnother, topsWithoutAnchor } from '../lines/suspects';
import { wallPitches } from '../lines/pitches';
import { isProposed, type FramedImage, type Line, type LinePointKind, type Wall } from '../lines/wall';
import { byAngle, chosenProfiles, type WallProfiles } from '../profiles/profiles';
import { keysOfPath } from '../profiles/stretches';
import type { Project } from '../project/project';
import { isError, routesOfList, type WallRoutes } from '../routes/wallRoutes';
import { fitsWebp } from './planImage';
import { zipArchive } from './zipArchive';

/**
 * The plan as Quickdrawn exports it for the site of the club: the lines, their pitches and the
 * profiles of their stretches, with the comments written on them, over an image of the wall, in one
 * zip archive with the list of the routes loaded. The plan holds no route: the site draws them along
 * their pitches, from the list. The format is described in docs/format-plan.md.
 */

/** The name of the format, written first: it tells an exported plan apart from any other file. */
export const PLAN_FORMAT = 'quickdrawn-plan';
/** The version of the format: the site reads the versions it knows. */
const PLAN_FORMAT_VERSION = 1;
/** The names of the files in the archive of the export: always the same, so that the site finds them whatever the archive is called. */
const PLAN_FILE = 'plan.json';
const IMAGE_FILE = 'plan.webp';
const ROUTES_FILE = 'routes.json';

/** A place in the image exported, in its pixels from its top left corner: x, then y. */
export type ExportedPlace = [number, number];

export interface ExportedPlan {
  format: typeof PLAN_FORMAT;
  version: number;
  /** The image of the wall, beside the plan in the archive: cropped and turned upright, at the size of the image opened. */
  image: { file: string; width: number; height: number };
  /** The profiles of the wall, from the least steep, numbered from 1 in this order. */
  profiles: ExportedProfile[];
  /** The lines, by their numbers. */
  lines: ExportedLine[];
  /** The pitches of the lines, line by line, in the order of their lines. */
  pitches: ExportedPitch[];
  /** The disc of each line, and each quickdraw, waypoint and anchor of the lines once, numbered from 1: line by line, its disc, then the points of its paths in the order they go through them. */
  points: ExportedPoint[];
}

export interface ExportedProfile {
  id: number;
  label: string;
  /** How far the wall leans from the vertical, in degrees: below 0 a slab, above 0 an overhang. */
  angle: number;
}

/** A line. No field tells whether its routes are climbed top-rope: the kinds of the points of their pitches do. */
export interface ExportedLine {
  /** Its number, written on its disc. */
  id: number;
  /**
   * Its disc, by its id: where its number is shown, wherever it was put, on none of its pitches. The
   * traits of the routes of its pitches from the foot start from it, up to the first point of their pitch.
   */
  disc: number;
  /**
   * Its pitches, by their ids: those of its main path from the bottom up, then those of its branches
   * and detours. A pitch that starts at an anchor follows the pitches of the line that end there.
   */
  pitches: string[];
  /** Written on its disc at the step of the lines; none when it has none. */
  comment?: string;
}

/** A pitch of a line, from its foot or from an anchor, up to an anchor. */
export interface ExportedPitch {
  /** Its name, which the list of the routes gives: 7, 21.2, 6b.3. */
  id: string;
  /**
   * Its points, by their ids, from the bottom up: the first quickdraw or waypoint of its line, or the
   * anchor the pitch under it ends on, up to its anchor. Each two points next to each other on it
   * make a stretch: a stretch that several pitches go through has the same two ids in each.
   */
  points: number[];
  /** The profile of each of its stretches, from the bottom up, by its id; null for a stretch without one. None for a pitch of its anchor alone. */
  profiles: (number | null)[];
}

/**
 * A disc, a quickdraw, a waypoint, or an anchor, with its name; numbered in the plan. A waypoint is
 * where the routes go with no quickdraw: the site draws them through it, and draws nothing of it.
 */
export type ExportedPoint = { id: number } & PlanPoint;
type PlanPoint = (
  | { kind: LinePointKind | 'disc'; at: ExportedPlace }
  | {
      kind: 'anchor';
      /** Its name on the plan: the number of a line, that number and a letter for a branch (24b), or its rank for an anchor between two pitches (21-1). */
      name: string;
      at: ExportedPlace;
    }
) & {
  /** Written on it at the step of the lines; none when it has none, nor on a disc, whose comment is that of its line. */
  comment?: string;
};

/**
 * The errors of the lines that keep a wall from being exported, in the order they are told: lines
 * without an anchor, lines up to an anchor the tracing proposed and no one validated, a guess that
 * the routes would end on, a number that several lines have, lines whose disc or a point is out of
 * the image exported, where the site would not draw it.
 */
const LINE_BLOCK_KINDS = ['noAnchor', 'proposedAnchor', 'sameNumber', 'outsideImage'] as const;
type LineBlockKind = (typeof LINE_BLOCK_KINDS)[number];

/** What keeps a wall from being exported: no line yet, or an error of some of its lines, by their numbers. */
export type ExportBlock = { kind: 'noLines' } | { kind: LineBlockKind; lineNumbers: number[] };

/**
 * What keeps a project from being exported, the first found: an image too large for WebP; lines
 * that do not follow the framing and the detection yet, told alone, as their errors may change once
 * they do; errors of the lines; errors of the list of the routes, which those of the lines often make.
 */
export type ExportRefusal =
  | { reason: 'imageTooLarge'; size: Size }
  | { reason: 'linesOutdated'; isLinesStepShown: boolean }
  | { reason: 'exportBlocked'; blocks: ExportBlock[] }
  | { reason: 'routeErrors'; count: number };

/** What refuses the export of a project, or, when nothing does, its wall and its image to export. */
export type ExportCheck = { refusal: ExportRefusal } | { refusal: null; wall: Wall; framed: FramedImage };

export function exportCheck({ wallImage, work }: Project): ExportCheck {
  const framed: FramedImage = { image: { width: wallImage.width, height: wallImage.height }, framing: work.framing };
  const { width, height } = pixelCrop(work.framing, framed.image);
  if (!fitsWebp({ width, height })) return { refusal: { reason: 'imageTooLarge', size: { width, height } } };
  if (work.wall !== null && !work.areLinesUpToDate) return { refusal: { reason: 'linesOutdated', isLinesStepShown: work.step === 'lines' } };
  const blocks = exportBlocks(work.wall, framed);
  if (blocks.length > 0 || work.wall === null) return { refusal: { reason: 'exportBlocked', blocks } };
  const count = routeErrorCount(work.wall, framed, work.routes);
  if (count > 0) return { refusal: { reason: 'routeErrors', count } };
  return { refusal: null, wall: work.wall, framed };
}

/** What keeps a wall from being exported, the errors of the step of the lines; none when it can be. */
export function exportBlocks(wall: Wall | null, framed: FramedImage): ExportBlock[] {
  if (wall === null || wall.lines.length === 0) return [{ kind: 'noLines' }];
  const { upright, discs } = measuresWithDiscs(wall, framed);
  const pointOfId = new Map(wall.points.map((point) => [point.id, point]));
  const crop = pixelCrop(framed.framing, framed.image);
  const image = { left: crop.origin.x, top: crop.origin.y, width: crop.width, height: crop.height };
  const isBlocked: Record<LineBlockKind, (line: Line) => boolean> = {
    noAnchor: (line) => topsWithoutAnchor(line, upright).length > 0,
    proposedAnchor: (line) => line.paths.some((path) => isProposed(pointOfId.get(path.at(-1)!)!)),
    sameNumber: (line) => hasNumberOfAnother(line, wall.lines),
    outsideImage: (line) => {
      const disc = discs.get(line.id);
      const places = [...(disc === undefined ? [] : [disc]), ...line.paths.flat().map((id) => upright.get(id)!.at)];
      return !places.every((place) => rectangleContains(image, place));
    },
  };
  return LINE_BLOCK_KINDS.flatMap((kind) => {
    const lineNumbers = sortedNumbers(wall.lines.filter(isBlocked[kind]).map(({ number }) => number));
    return lineNumbers.length === 0 ? [] : [{ kind, lineNumbers }];
  });
}

/**
 * How many errors the list of the routes loaded has on the wall, as the alerts of the step of the
 * routes tell them: none without a list. Its warnings do not keep it from being exported.
 */
export function routeErrorCount(wall: Wall, framed: FramedImage, routes: WallRoutes): number {
  const { discs } = measuresWithDiscs(wall, framed);
  return routesOfList(routes.file, wallPitches(wall), discs).alerts.filter(isError).length;
}

/** Numbers, each once, from the lowest. */
function sortedNumbers(numbers: number[]): number[] {
  return [...new Set(numbers)].sort((first, second) => first - second);
}

/**
 * The plan of a wall that exportBlocks lets through, its places in the pixels of the image
 * exported: the crop of the upright image.
 */
export function exportedPlan(wall: Wall, profiles: WallProfiles, framed: FramedImage): ExportedPlan {
  const crop = pixelCrop(framed.framing, framed.image);
  const { upright, discs } = measuresWithDiscs(wall, framed);
  const placeOf = ({ x, y }: Point): ExportedPlace => [Math.round(x - crop.origin.x), Math.round(y - crop.origin.y)];
  const names = anchorNames(wall);
  const byNumber = wallPitches(wall, names).sort((first, second) => first.line.number - second.line.number);
  const profileList = byAngle(profiles.list);
  const exportedProfileId = new Map(profileList.map(({ id }, index) => [id, index + 1]));
  const chosen = chosenProfiles(profiles);
  const points: ExportedPoint[] = [];
  /** Numbers a point after those of the plan, and adds it to them. */
  const addedId = (point: PlanPoint): number => {
    const id = points.length + 1;
    points.push({ id, ...point });
    return id;
  };
  const exportedIdOfWallPoint = new Map<number, number>();
  const commentOfPoint = new Map(wall.points.map(({ id, comment }) => [id, comment]));
  // Each anchor of the lines has a name.
  const addedWallPoint = (id: number): number => {
    const { kind, at } = upright.get(id)!;
    const comment = commentField(commentOfPoint.get(id)!);
    const exportedId = addedId(kind === 'anchor' ? { kind, name: names.get(id)!, at: placeOf(at), ...comment } : { kind, at: placeOf(at), ...comment });
    exportedIdOfWallPoint.set(id, exportedId);
    return exportedId;
  };
  const exportedPointId = (id: number): number => exportedIdOfWallPoint.get(id) ?? addedWallPoint(id);
  const lines = byNumber.map(({ line, pitches }) => {
    const disc = addedId({ kind: 'disc', at: placeOf(discs.get(line.id)!) });
    // The points are numbered as the paths go through them, before the pitches are cut.
    for (const path of line.paths) path.forEach(exportedPointId);
    return { id: line.number, disc, pitches: pitches.map(({ name }) => name), ...commentField(line.comment) };
  });
  // The points of the pitches are all on the paths: numbered already.
  const pitches = byNumber.flatMap(({ pitches: ofLine }) =>
    ofLine.map(
      ({ name, points: pitchPoints }): ExportedPitch => ({
        id: name,
        points: pitchPoints.map(exportedPointId),
        profiles: keysOfPath(pitchPoints).map((key) => {
          const profileId = chosen.get(key);
          return profileId === undefined ? null : exportedProfileId.get(profileId)!;
        }),
      }),
    ),
  );
  return {
    format: PLAN_FORMAT,
    version: PLAN_FORMAT_VERSION,
    image: { file: IMAGE_FILE, width: crop.width, height: crop.height },
    profiles: profileList.map(({ label, angle }, index) => ({ id: index + 1, label, angle })),
    lines,
    pitches,
    points,
  };
}

/** A comment as the plan writes it, last of its fields: none when there is none. */
function commentField(comment: string | null): { comment?: string } {
  return comment === null ? {} : { comment };
}

/**
 * The text of an exported plan: JSON, each profile, line, pitch and point on a line of its own, so that
 * a person can read it, and two exports of a wall can be compared line by line.
 */
export function planText(plan: ExportedPlan): string {
  const fields = Object.entries(plan).map(([name, value]) => {
    const isList = Array.isArray(value) && value.length > 0;
    const written = isList ? `[\n${value.map((item) => `    ${JSON.stringify(item)}`).join(',\n')}\n  ]` : JSON.stringify(value);
    return `  ${JSON.stringify(name)}: ${written}`;
  });
  return `{\n${fields.join(',\n')}\n}\n`;
}

/**
 * The export of a wall: one archive with the plan, the image it is drawn over, and the list of the
 * routes as it was loaded, when one was: they cannot get apart, nor be renamed one without the others.
 */
export async function planArchive(plan: ExportedPlan, image: Blob, routes: WallRoutes, modified: Date): Promise<Blob> {
  const encoder = new TextEncoder();
  const files = [
    { name: PLAN_FILE, bytes: encoder.encode(planText(plan)) },
    { name: IMAGE_FILE, bytes: await image.bytes() },
    ...(routes.file === null ? [] : [{ name: ROUTES_FILE, bytes: encoder.encode(routes.file.text) }]),
  ];
  return zipArchive(files, modified);
}
