import type { Point } from '../geometry';
import { wallPitches, type LinePitches, type Pitch } from '../lines/pitches';
import type { Line, Wall } from '../lines/wall';
import { foundColours, plainName, type RouteColour } from './colours';
import { isExampleText, readRouteFile, type RouteFile, type WrittenRoute } from './routeFile';

/**
 * The name of a pitch, and what it goes between: its line, the anchor it starts from (null for a
 * pitch from the foot of its line), and the point it ends on, its anchor. A point added or taken
 * away on the way leaves it the same pitch; an anchor moved, or another line, makes it another.
 */
export interface PitchName {
  name: string;
  lineId: number;
  from: number | null;
  to: number;
}

/** A list of routes as it was loaded: its file, and the names of the pitches then. */
export interface LoadedRouteFile {
  name: string;
  text: string;
  /**
   * The names are given anew from the lines each time: a correction of the lines, a line
   * renumbered or an anchor added, can give a name the list writes to another pitch. Kept, they
   * tell what each name meant when the list was loaded.
   */
  pitchNames: PitchName[];
}

/** What the step of the routes keeps with the project. */
export interface WallRoutes {
  /** The list of the routes loaded last; null until one is. */
  file: LoadedRouteFile | null;
}

export function initialRoutes(): WallRoutes {
  return { file: null };
}

/** A list of routes loaded now, on a wall: with the names its pitches have now. */
export function loadedRouteFile(file: { name: string; text: string }, wall: Wall): LoadedRouteFile {
  return { ...file, pitchNames: wallPitches(wall).flatMap(({ pitches }) => pitches.map(pitchName)) };
}

function pitchName({ name, lineId, points, isFromFoot }: Pitch): PitchName {
  return { name, lineId, from: isFromFoot ? null : points[0]!, to: points.at(-1)! };
}

/** What a pitch goes between as one text, to tell whether it is the same pitch. */
function endsKey({ lineId, from, to }: PitchName): string {
  return `${lineId} ${from ?? 'foot'} ${to}`;
}

/**
 * The list of routes loaded, read again, and its routes placed on the pitches of the wall with what
 * is wrong with them: what the step of the routes shows, and what keeps the list from being
 * exported. Nothing without a list.
 */
export function routesOfList(
  loaded: LoadedRouteFile | null,
  linePitches: LinePitches[],
  discs: Map<number, Point>,
): { file: RouteFile | null; placed: PlacedRoute[]; alerts: RouteAlert[] } {
  if (loaded === null) return { file: null, placed: [], alerts: [] };
  const file = readRouteFile(loaded.text);
  return { file, ...placedRoutes(file, linePitches, discs, loaded.pitchNames) };
}

/** A route of the list, on its pitch. */
export interface PlacedRoute {
  /** Its pitch and its colours: what tells it from the others. */
  key: string;
  written: WrittenRoute;
  colours: RouteColour[];
  lineId: number;
  /** The name of its pitch, as the plan has it. */
  pitch: string;
  /** The points of its pitch, from the bottom up to its anchor, by their ids. */
  path: number[];
  /** Whether its pitch starts at the foot of its line: its trait starts from the disc. */
  isFromDisc: boolean;
}

/**
 * What is wrong with the routes on the wall. The errors make routes shown wrong, so they keep the
 * list from being exported: two lines with the same number, whose pitches all go to one; a route on
 * a pitch that the wall does not have; a colour still to choose, left empty, or one that is neither
 * in the palette nor a code; two routes of a colour on a pitch; a pitch whose name is now that of
 * another, or of none, since the list was loaded; a text of a route or of a line still between
 * brackets, an example of the template to replace. The warnings are worth a look, and do not keep
 * it: a code the palette does not name; a pitch with no route; traits, or discs, that overlap, at
 * the size chosen.
 */
export type RouteAlert =
  | { kind: 'sameNumber'; number: number; lineIds: number[] }
  | { kind: 'noPitch'; route: WrittenRoute }
  | { kind: 'colourToChoose'; route: WrittenRoute; lineId: number | null }
  | { kind: 'unknownColour'; route: WrittenRoute; colour: string; lineId: number | null }
  | { kind: 'exampleText'; fileLine: number; text: string; lineId: number | null }
  | { kind: 'unnamedColour'; hex: string; lineIds: number[] }
  | { kind: 'sameColour'; lineId: number; routes: PlacedRoute[] }
  | { kind: 'pitchChanged'; route: WrittenRoute; lineId: number | null; nameNow: string | null }
  | { kind: 'pitchWithoutRoute'; lineId: number; pitch: string }
  | { kind: 'overlap'; at: Point; lineIds: number[] };

const WARNINGS = new Set<RouteAlert['kind']>(['unnamedColour', 'pitchWithoutRoute', 'overlap']);

export function isError(alert: RouteAlert): boolean {
  return !WARNINGS.has(alert.kind);
}

/** The number a pitch name starts with: that of its line, 21 for 21.2, 6 for 6b.3. */
const LINE_OF_PITCH_NAME = /^\d+/;

/**
 * How many routes a list gives, those in error too. A multi-pitch route has a route on each of its
 * pitches, all of one colour: a route is told by its line, the number its pitch name starts with,
 * and its colours as written.
 */
export function routeCount(routes: WrittenRoute[]): number {
  const lineAndColours = routes.map(({ pitch, colours }) => {
    const plain = plainName(pitch);
    return `${LINE_OF_PITCH_NAME.exec(plain)?.[0] ?? plain} ${colours.map(plainName).join('+')}`;
  });
  return new Set(lineAndColours).size;
}

/** What tells a route from the others: its pitch and the codes of its colours. */
function routeKey(pitch: string, colourCodes: string[]): string {
  return `${pitch} ${colourCodes.join('+')}`;
}

/**
 * The routes of the list on the pitches of the wall, and what is wrong with them. A pitch is found by
 * its name, among those of the lines with a disc: the others go up to no anchor yet. The routes come
 * from the left of the wall, by their disc, then, on a line, in the order of the list, which its
 * writer chooses: their traits are side by side in this order, from the left, and the colours of
 * those that start from the foot go round the disc in it.
 */
export function placedRoutes(
  file: RouteFile,
  linePitches: LinePitches[],
  discs: Map<number, Point>,
  /** The names of the pitches when the list was loaded. */
  pitchNamesAtLoad: PitchName[],
): { placed: PlacedRoute[]; alerts: RouteAlert[] } {
  const withDisc = linePitches.filter(({ line }) => discs.has(line.id));
  const lineOfNumber = new Map(withDisc.map(({ line }) => [line.number, line]));
  const numberOfLine = new Map(withDisc.map(({ line }) => [line.id, line.number]));
  const pitches = withDisc.flatMap(({ pitches: ofLine }) => ofLine);
  const pitchOfName = new Map(pitches.map((pitch) => [plainName(pitch.name), pitch]));
  const nameOfEnds = new Map(pitches.map((pitch) => [endsKey(pitchName(pitch)), pitch.name]));
  const endsAtLoad = new Map(pitchNamesAtLoad.map((named) => [plainName(named.name), endsKey(named)]));
  const placed: PlacedRoute[] = [];
  const alerts: RouteAlert[] = [];
  for (const written of file.routes) {
    const pitch = pitchOfName.get(plainName(written.pitch));
    const lineId = pitch?.lineId ?? null;
    const found = foundColours(written.colours, file.palette);
    if (!found.isKnown) {
      alerts.push(plainName(found.unknown) === '' ? { kind: 'colourToChoose', route: written, lineId } : { kind: 'unknownColour', route: written, colour: found.unknown, lineId });
    }
    // A name that stands for another pitch than when the list was loaded tells it, rather than what follows from it.
    const atLoad = endsAtLoad.get(plainName(written.pitch));
    if (atLoad !== undefined && (pitch === undefined || atLoad !== endsKey(pitchName(pitch)))) {
      alerts.push({ kind: 'pitchChanged', route: written, lineId, nameNow: nameOfEnds.get(atLoad) ?? null });
    } else if (pitch === undefined) alerts.push({ kind: 'noPitch', route: written });
    if (pitch === undefined || !found.isKnown) continue;
    const key = routeKey(pitch.name, found.colours.map(({ hex }) => hex));
    placed.push({ key, written, colours: found.colours, lineId: pitch.lineId, pitch: pitch.name, path: pitch.points, isFromDisc: pitch.isFromFoot });
  }
  // A sort keeps the order of what it finds equal: that of the list, on a line.
  placed.sort(
    (first, second) => discs.get(first.lineId)!.x - discs.get(second.lineId)!.x || numberOfLine.get(first.lineId)! - numberOfLine.get(second.lineId)!,
  );
  return {
    placed,
    alerts: [
      ...sameNumberAlerts(withDisc.map(({ line }) => line)),
      ...exampleAlerts(file, lineOfNumber, pitchOfName),
      ...alerts,
      ...sameColourAlerts(placed),
      ...unnamedColourAlerts(placed),
      ...pitchesWithoutRoute(withDisc, file),
    ],
  };
}

/** The numbers that several lines with a disc have: the pitches of such a number all go to one of them. */
function sameNumberAlerts(linesWithDisc: Line[]): RouteAlert[] {
  const linesOfNumber = new Map<number, number[]>();
  for (const { id, number } of linesWithDisc) linesOfNumber.set(number, [...(linesOfNumber.get(number) ?? []), id]);
  return [...linesOfNumber].filter(([, lineIds]) => lineIds.length > 1).map(([number, lineIds]) => ({ kind: 'sameNumber', number, lineIds }));
}

/** The texts of the lines and of the routes still between brackets, examples of the file template left in place. */
function exampleAlerts(file: RouteFile, lineOfNumber: Map<number, Line>, pitchOfName: Map<string, Pitch>): RouteAlert[] {
  const groups = [
    ...[...file.lines].map(([number, { grade, instructions, fileLine }]) => ({ lineId: lineOfNumber.get(number)?.id ?? null, fileLine, texts: [grade, ...instructions] })),
    ...file.routes.map(({ pitch, fileLine, grade, name, setter, instructions }) => ({
      lineId: pitchOfName.get(plainName(pitch))?.lineId ?? null,
      fileLine,
      texts: [grade, name, setter, ...instructions],
    })),
  ];
  return groups.flatMap(({ lineId, fileLine, texts }) =>
    texts.filter((text): text is string => text !== null && isExampleText(text)).map((text) => ({ kind: 'exampleText' as const, fileLine, text, lineId })),
  );
}

/** A code the palette does not name, once, with the lines of its routes. */
function unnamedColourAlerts(placed: PlacedRoute[]): RouteAlert[] {
  const linesOfCode = new Map<string, Set<number>>();
  for (const { colours, lineId } of placed) {
    for (const { name, hex } of colours) if (name === null) linesOfCode.set(hex, (linesOfCode.get(hex) ?? new Set()).add(lineId));
  }
  return [...linesOfCode].map(([hex, lineIds]) => ({ kind: 'unnamedColour', hex, lineIds: [...lineIds] }));
}

function sameColourAlerts(placed: PlacedRoute[]): RouteAlert[] {
  const byKey = new Map<string, PlacedRoute[]>();
  for (const route of placed) byKey.set(route.key, [...(byKey.get(route.key) ?? []), route]);
  return [...byKey.values()]
    .filter((same) => same.length > 1)
    .map((same) => ({ kind: 'sameColour', lineId: same[0]!.lineId, routes: same }));
}

/** The pitches of the lines with a disc that no route of the list is on, whatever its colour, line by line. */
function pitchesWithoutRoute(withDisc: LinePitches[], file: RouteFile): RouteAlert[] {
  const named = new Set(file.routes.map(({ pitch }) => plainName(pitch)));
  return [...withDisc]
    .sort((first, second) => first.line.number - second.line.number)
    .flatMap(({ line, pitches }) =>
      pitches.filter(({ name }) => !named.has(plainName(name))).map(({ name }) => ({ kind: 'pitchWithoutRoute' as const, lineId: line.id, pitch: name })),
    );
}
