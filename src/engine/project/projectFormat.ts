import { DECISIONS, POINT_KINDS, type DecidedPoint, type DetectionSettings, type PointBox, type PointKind } from '../detection/detection';
import { POSSIBLE_QUARTER_TURNS, type Framing } from '../framing/framing';
import type { Point, Rectangle, Size } from '../geometry';
import { EMPTY_WALL, type DismissedSuspect, type Line, type Wall, type WallPoint } from '../lines/wall';
import type { ImageSource } from '../open/wallImage';
import { initialProfiles, MAX_PROFILE_ANGLE, type ChosenProfile, type Profile, type WallProfiles } from '../profiles/profiles';
import { stretchKey } from '../profiles/stretches';
import { hexCode, type ColourName } from '../routes/colours';
import { readRouteFile, RouteFileError } from '../routes/routeFile';
import { initialRoutes, loadedRouteFile, type AnchorName, type LoadedRouteFile, type WallRoutes } from '../routes/wallRoutes';
import {
  readArray,
  readBoolean,
  readFields,
  readInteger,
  readNullable,
  readNumber,
  readOneOf,
  readString,
  readWhere,
  WrongValueError,
  type FieldReaders,
  type Reader,
} from './checkedReading';
import { STEPS, type Project, type ProjectWork } from './project';

/** The name of the format, written first: it tells a project apart from any other file. */
export const PROJECT_FORMAT = 'quickdrawn-project';
/**
 * The version of the format. When the format changes, it goes up by one, and the reading turns a
 * project of an older version into one of the current version: older projects can still be opened.
 */
export const PROJECT_FORMAT_VERSION = 4;
/**
 * The first version had no step of the profiles, nor of the routes; the second, no step of the
 * routes; the third did not keep the names of the anchors with the list of the routes.
 */
const VERSION_WITHOUT_PROFILES = 1;
const VERSION_WITHOUT_ROUTES = 2;
const VERSION_WITHOUT_ANCHOR_NAMES = 3;

/**
 * A project as written, in a file or in the browser: its work, and where its image comes from. The
 * image is written beside it, as it is: its size is read again from it.
 */
export interface WrittenProject extends ProjectWork {
  format: typeof PROJECT_FORMAT;
  version: number;
  source: ImageSource;
}

/** A project read back: its work, and where its image comes from. */
export interface ReadProject {
  source: ImageSource;
  work: ProjectWork;
}

/**
 * Why a written project cannot be read: a value is wrong, at its place, or the whole file when the
 * place is null; or it was written by a newer QuickDrawn.
 */
export type ProjectReadingFailure = { reason: 'damagedProject'; place: string | null } | { reason: 'newerProject' };

export class ProjectReadingError extends Error {
  constructor(
    readonly failure: ProjectReadingFailure,
    options?: ErrorOptions,
  ) {
    super(`Cannot read the project: ${failure.reason}`, options);
  }
}

export function writtenProject({ wallImage, work }: Project): WrittenProject {
  return {
    format: PROJECT_FORMAT,
    version: PROJECT_FORMAT_VERSION,
    source: wallImage.source,
    step: work.step,
    framing: work.framing,
    detection: work.detection,
    wall: work.wall,
    profiles: work.profiles,
    routes: work.routes,
  };
}

const readPositive = readWhere(readNumber, (number) => number > 0);
/** A share from 0 to 1, such as a sensitivity. */
const readShare = readWhere(readNumber, (number) => number >= 0 && number <= 1);

const readPoint = readFields<Point>({ x: readNumber, y: readNumber });
const readSize = readFields<Size>({ width: readPositive, height: readPositive });
const readKind = readOneOf<PointKind>(POINT_KINDS);
/** Shared by the points of the detection and those of the wall, in the order of their fields: the text written follows it. */
const pointBoxReaders: FieldReaders<PointBox> = { kind: readKind, centre: readPoint, size: readSize };
const readPointBox = readFields(pointBoxReaders);

const readFraming = readFields<Framing>({
  quarterTurns: readOneOf(POSSIBLE_QUARTER_TURNS),
  straightening: readNumber,
  crop: readFields<Rectangle>({ left: readNumber, top: readNumber, width: readPositive, height: readPositive }),
});

const readDetection = readFields<DetectionSettings>({
  examples: readArray(readPointBox),
  decidedPoints: readArray(
    readFields<DecidedPoint>({ ...pointBoxReaders, decision: readOneOf(DECISIONS), isDrawn: readBoolean }),
  ),
  sensitivity: readFields<Record<PointKind, number>>({ quickdraw: readShare, anchor: readShare }),
});

const readGap = readFields<Extract<DismissedSuspect, { kind: 'gap' }>>({ kind: readOneOf(['gap']), below: readInteger, above: readInteger });
const readShortLine = readFields<Extract<DismissedSuspect, { kind: 'shortLine' }>>({ kind: readOneOf(['shortLine']), lineId: readInteger });
const readSuspectKind = readFields<Pick<DismissedSuspect, 'kind'>>({ kind: readOneOf(['gap', 'shortLine']) });
const readDismissedSuspect: Reader<DismissedSuspect> = (value, place) =>
  readSuspectKind(value, place).kind === 'gap' ? readGap(value, place) : readShortLine(value, place);

const readWallFields = readFields<Wall>({
  points: readArray(
    readFields<WallPoint>({ id: readInteger, ...pointBoxReaders, found: readNullable(readPointBox), isDoubtful: readBoolean }),
  ),
  lines: readArray(readFields<Line>({ id: readInteger, number: readInteger, paths: readArray(readArray(readInteger)), discPlace: readNullable(readPoint) })),
  removedFound: readArray(readPointBox),
  setAside: readArray(readPointBox),
  dismissedSuspects: readArray(readDismissedSuspect),
  nextId: readInteger,
});

/**
 * A wall whose lines have paths, through its points only and each point once, and whose ids are
 * each given once, below the next one: the step of the lines relies on it.
 */
const readWall: Reader<Wall> = (value, place) => {
  const wall = readWallFields(value, place);
  const ids = [...wall.points, ...wall.lines].map(({ id }) => id);
  if (new Set(ids).size !== ids.length) throw new WrongValueError(place);
  if (ids.some((id) => id >= wall.nextId)) throw new WrongValueError(`${place}.nextId`);
  const pointIds = new Set(wall.points.map(({ id }) => id));
  wall.lines.forEach((line, lineIndex) => {
    if (line.paths.length === 0) throw new WrongValueError(`${place}.lines[${lineIndex}].paths`);
    line.paths.forEach((path, pathIndex) => {
      const isRight = path.length > 0 && new Set(path).size === path.length && path.every((id) => pointIds.has(id));
      if (!isRight) throw new WrongValueError(`${place}.lines[${lineIndex}].paths[${pathIndex}]`);
    });
  });
  return wall;
};

const readProfile = readFields<Profile>({ id: readInteger, label: readString, angle: readWhere(readNumber, (angle) => Math.abs(angle) <= MAX_PROFILE_ANGLE) });
const readProfilesFields = readFields<WallProfiles>({
  // Each id once.
  list: readWhere(readArray(readProfile), (list) => new Set(list.map(({ id }) => id)).size === list.length),
  chosen: readArray(readFields<ChosenProfile>({ below: readNullable(readInteger), top: readInteger, profileId: readInteger })),
});

/** Profiles of a wall, and each stretch chosen once, for a profile of the list. */
const readProfiles: Reader<WallProfiles> = (value, place) => {
  const profiles = readProfilesFields(value, place);
  const keys = profiles.chosen.map(stretchKey);
  if (new Set(keys).size !== keys.length) throw new WrongValueError(`${place}.chosen`);
  const ids = new Set(profiles.list.map(({ id }) => id));
  profiles.chosen.forEach(({ profileId }, index) => {
    if (!ids.has(profileId)) throw new WrongValueError(`${place}.chosen[${index}].profileId`);
  });
  return profiles;
};

/** The list of the routes as it was loaded: it was read then, and must be read again. */
const routesFileReaders: FieldReaders<Omit<LoadedRouteFile, 'anchorNames'>> = {
  name: readString,
  text: (value, place) => {
    const text = readString(value, place);
    try {
      readRouteFile(text);
    } catch (error) {
      if (!(error instanceof RouteFileError)) throw error;
      throw new WrongValueError(place);
    }
    return text;
  },
};
const readRoutesFile = readFields<LoadedRouteFile>({
  ...routesFileReaders,
  anchorNames: readArray(readFields<AnchorName>({ pointId: readInteger, name: readString })),
});

const routesReaders: FieldReaders<Omit<WallRoutes, 'file'>> = {
  colourNames: readArray(readFields<ColourName>({ hex: readWhere(readString, (hex) => hexCode(hex) === hex), name: readString })),
  sizeFactor: readPositive,
};
const readRoutes = readFields<WallRoutes>({ file: readNullable(readRoutesFile), ...routesReaders });
const readRoutesWithoutAnchorNames = readFields({ file: readNullable(readFields(routesFileReaders)), ...routesReaders });

type WrittenWork = Omit<WrittenProject, 'format' | 'version'>;

const workReadersOfFirstVersion: FieldReaders<Omit<WrittenWork, 'profiles' | 'routes'>> = {
  source: readFields<ImageSource>({ fileName: readString, pdfPageNumber: readNullable(readInteger) }),
  step: readOneOf(STEPS),
  framing: readFraming,
  detection: readDetection,
  wall: readNullable(readWall),
};
const readWorkWithoutProfiles = readFields(workReadersOfFirstVersion);
const readWorkWithoutRoutes = readFields<Omit<WrittenWork, 'routes'>>({ ...workReadersOfFirstVersion, profiles: readProfiles });
const readWorkWithoutAnchorNames = readFields({ ...workReadersOfFirstVersion, profiles: readProfiles, routes: readRoutesWithoutAnchorNames });
const readWork = readFields<WrittenWork>({ ...workReadersOfFirstVersion, profiles: readProfiles, routes: readRoutes });

const readFormat = readFields({ format: readOneOf([PROJECT_FORMAT]), version: readWhere(readInteger, (version) => version >= 1) });

/** Reads a written project back, of the current version or of an older one, checking each value. */
export function readWrittenProject(value: unknown): ReadProject {
  const { version } = readProjectValue(readFormat, value);
  if (version > PROJECT_FORMAT_VERSION) throw new ProjectReadingError({ reason: 'newerProject' });
  const { source, ...work } = workOfVersion(version, value);
  return { source, work };
}

/** The work of a project of a version: an older one never came to the steps added since. */
function workOfVersion(version: number, value: unknown): WrittenWork {
  if (version === VERSION_WITHOUT_PROFILES) return { ...readProjectValue(readWorkWithoutProfiles, value), profiles: initialProfiles(), routes: initialRoutes() };
  if (version === VERSION_WITHOUT_ROUTES) return { ...readProjectValue(readWorkWithoutRoutes, value), routes: initialRoutes() };
  if (version === VERSION_WITHOUT_ANCHOR_NAMES) {
    const { routes, ...work } = readProjectValue(readWorkWithoutAnchorNames, value);
    // Its list of routes is taken as loaded with the names of now: a change since cannot be told.
    return { ...work, routes: { ...routes, file: routes.file === null ? null : loadedRouteFile(routes.file, work.wall ?? EMPTY_WALL) } };
  }
  return readProjectValue(readWork, value);
}

/** Reads a value of a project, or of what keeps it: a wrong value makes the project damaged, at its place. */
export function readProjectValue<T>(read: Reader<T>, value: unknown): T {
  try {
    return read(value, '');
  } catch (error) {
    if (!(error instanceof WrongValueError)) throw error;
    throw new ProjectReadingError({ reason: 'damagedProject', place: error.place === '' ? null : error.place }, { cause: error });
  }
}
