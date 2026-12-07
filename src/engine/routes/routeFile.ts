/**
 * Reading the list of the routes of a wall, a file its user writes (see docs/format-voies.md): a
 * mistake is told at its line of the file, with what the format expects there.
 */
import {
  fieldPlace,
  itemPlace,
  readArray,
  readFields,
  readInteger,
  readOnlyFields,
  readOneOf,
  readOptional,
  readRecord,
  readString,
  readWhere,
  UnknownFieldError,
  WrongValueError,
  type Reader,
} from '../project/checkedReading';
import { hexCode, plainName } from './colours';
import { JsonSyntaxError, parseJsonWithLines, type JsonSyntaxProblem, type JsonWithLines } from './jsonWithLines';

/** The name of the format, written first: it tells a list of routes apart from any other file. */
export const ROUTES_FORMAT = 'quickdrawn-routes';
/** The version of the format this QuickDrawn reads and writes. */
export const ROUTES_FORMAT_VERSION = 1;

/** A colour of the palette: its name, as written, and its code, as `#rrggbb` in small letters. */
export interface PaletteColour {
  name: string;
  hex: string;
}

/** The colour of a route as written: a name of the palette or a code; two for a two-coloured route. */
export type WrittenColours = [string] | [string, string];

/**
 * A route on a pitch, as the file gives it: a multi-pitch route has one on each of its pitches, of
 * the same colour, and so has a section two lines go up, on the pitch of each.
 */
export interface WrittenRoute {
  /** The name of its pitch, as written: 7, 21.2, 6b.3. */
  pitch: string;
  colours: WrittenColours;
  grade: string | null;
  name: string | null;
  setter: string | null;
  /** Year and month, as `2026-08`. */
  date: string | null;
  instructions: string[];
  /** The line of the file where it starts, from 1: what is told about it tells it too. */
  fileLine: number;
}

/** A line as the file gives it, in `lines`: what holds for the whole line. */
export interface WrittenLine {
  /** The grade of the whole of a multi-pitch line. */
  grade: string | null;
  instructions: string[];
  /** The line of the file where its group starts, from 1. */
  fileLine: number;
}

export interface RouteFile {
  /** The name of the wall, if the file gives it. */
  wall: string | null;
  palette: PaletteColour[];
  /** By the number of the line. */
  lines: Map<number, WrittenLine>;
  /** Written in `pitches`: the routes of each pitch. */
  routes: WrittenRoute[];
}

/** An example of the file template is a text between brackets, so that one left in place is told: "[Name of the route]". */
const EXAMPLE_OPENING = '[';
const EXAMPLE_CLOSING = ']';

/** A text written as an example, by the file template. */
export function exampleText(text: string): string {
  return `${EXAMPLE_OPENING}${text}${EXAMPLE_CLOSING}`;
}

/** Whether a text of a list is an example of the template left in place: one between brackets. */
export function isExampleText(text: string): boolean {
  const trimmed = text.trim();
  return trimmed.startsWith(EXAMPLE_OPENING) && trimmed.endsWith(EXAMPLE_CLOSING);
}

/** The fields of the whole file, and those of a route on a pitch, as written in it. */
const FILE_FIELDS = ['format', 'version', 'wall', 'colors', 'lines', 'pitches'] as const;
const ROUTE_FIELDS = ['pitch', 'color', 'grade', 'name', 'setter', 'date', 'instructions'] as const;
type FileField = (typeof FILE_FIELDS)[number];
type RouteField = (typeof ROUTE_FIELDS)[number];

/**
 * Where a value of the file is wrong: a field of the whole file, the code of a colour of the
 * palette, the group of a line in `lines`, or a field of a route of `pitches`, by its rank in the
 * list, from 1; null for a route that is not a group.
 */
export type RouteFilePlace =
  | { part: 'file'; field: FileField }
  | { part: 'colour'; name: string }
  | { part: 'line'; key: string }
  | { part: 'route'; rank: number; field: RouteField | null };

/**
 * Why a file cannot be read as a list of routes: it is not JSON; it is not a list of routes; it was
 * written for a newer QuickDrawn; a value is wrong, or missing; or a field is not one of the format,
 * misspelt most likely, in a group of the file: a route, a line, or the whole file for null.
 */
export type RouteFileProblem =
  | { kind: 'syntax'; problem: JsonSyntaxProblem; column: number }
  | { kind: 'notRoutes' }
  | { kind: 'newerVersion'; version: number }
  | { kind: 'wrongValue'; place: RouteFilePlace; isMissing: boolean }
  | { kind: 'unknownField'; field: string; group: RouteFilePlace | null; known: string[] };

export class RouteFileError extends Error {
  constructor(
    readonly problem: RouteFileProblem,
    /** The line of the file, from 1; null for the whole file. */
    readonly line: number | null,
  ) {
    super(`Cannot read the routes${line === null ? '' : ` at line ${line}`}: ${problem.kind}`);
  }
}

/** Year, then month, from 01 to 12. */
const DATE = /^\d{4}-(0[1-9]|1[0-2])$/;
/** The number of a line, written as a key of `lines`. */
const LINE_KEY = /^[1-9]\d*$/;
const TWO_COLOURS = 2;

const readText = readOptional(readString);
const readInstructions: Reader<string[]> = (value, place) => readOptional(readArray(readString))(value, place) ?? [];
/** The name of a pitch: a text, 21.2, or the number of a line of one pitch, written with quotes or not. */
const readPitchName: Reader<string> = (value, place) =>
  typeof value === 'number'
    ? String(readWhere(readInteger, (number) => number >= 1)(value, place))
    : readWhere(readString, (name) => name.trim() !== '')(value, place).trim();
const readColourCode: Reader<string> = (value, place) => {
  const hex = hexCode(readString(value, place));
  if (hex === null) throw new WrongValueError(place);
  return hex;
};
const readColours: Reader<WrittenColours> = (value, place) => {
  if (typeof value === 'string') return [value];
  const colours = readArray(readString)(value, place);
  if (colours.length !== TWO_COLOURS) throw new WrongValueError(place);
  return [colours[0]!, colours[1]!];
};

/**
 * The palette, each name once, whatever its capitals and accents: a route names one colour. None is
 * empty: a route whose colour is still to choose leaves it empty.
 */
const readPalette: Reader<PaletteColour[]> = (value, place) => {
  const palette = readRecord(readColourCode)(value, place).map(([name, hex]) => ({ name, hex }));
  const seen = new Set<string>();
  for (const { name } of palette) {
    const plain = plainName(name);
    if (plain === '' || seen.has(plain)) throw new WrongValueError(fieldPlace(place, name));
    seen.add(plain);
  }
  return palette;
};

const readLineGroups: Reader<Map<number, Omit<WrittenLine, 'fileLine'>>> = (value, place) => {
  const groups = readRecord(readOnlyFields({ grade: readText, instructions: readInstructions }))(value, place);
  return new Map(
    groups.map(([key, group]) => {
      if (!LINE_KEY.test(key)) throw new WrongValueError(fieldPlace(place, key));
      return [Number(key), group];
    }),
  );
};

const readRouteFields = readOnlyFields<Omit<WrittenRoute, 'colours' | 'fileLine'> & { color: WrittenColours }>({
  pitch: readPitchName,
  color: readColours,
  grade: readText,
  name: readText,
  setter: readText,
  date: readOptional(readWhere(readString, (date) => DATE.test(date))),
  instructions: readInstructions,
});

const readFormat = readFields({ format: readOneOf([ROUTES_FORMAT]), version: readWhere(readInteger, (version) => version >= 1) });

const readFileFields = readOnlyFields({
  format: readString,
  version: readInteger,
  wall: readText,
  colors: readPalette,
  lines: readOptional(readLineGroups),
  pitches: readArray(readRouteFields),
});

/** Reads a list of routes from the text of its file, or throws a RouteFileError. */
export function readRouteFile(text: string): RouteFile {
  const { value, lines } = parsedText(text);
  const version = formatVersion(value, lines);
  if (version > ROUTES_FORMAT_VERSION) throw new RouteFileError({ kind: 'newerVersion', version }, lineOfPlace(lines, 'version'));
  try {
    const { wall, colors, lines: lineGroups, pitches } = readFileFields(value, '');
    return {
      wall,
      palette: colors,
      lines: new Map(
        [...(lineGroups ?? [])].map(([number, group]) => [number, { ...group, fileLine: lineOfPlace(lines, fieldPlace('lines', String(number)))! }]),
      ),
      routes: pitches.map(({ color, ...route }, index) => ({ ...route, colours: color, fileLine: lineOfPlace(lines, itemPlace('pitches', index))! })),
    };
  } catch (error) {
    if (error instanceof UnknownFieldError) throw unknownField(error, lines);
    if (!(error instanceof WrongValueError)) throw error;
    throw new RouteFileError(wrongValue(error.place, lines), lineOfPlace(lines, error.place));
  }
}

function unknownField({ place, field, known }: UnknownFieldError, lines: Map<string, number>): RouteFileError {
  const group = place === '' ? null : placeInFile(place);
  return new RouteFileError({ kind: 'unknownField', field, group, known }, lineOfPlace(lines, fieldPlace(place, field)));
}

/** The version of the format the file is written in; a file without the name of the format is not a list of routes. */
function formatVersion(value: unknown, lines: Map<string, number>): number {
  try {
    return readFormat(value, '').version;
  } catch (error) {
    if (!(error instanceof WrongValueError)) throw error;
    // The format is read first: a wrong version comes after the right format.
    if (error.place === 'version') throw new RouteFileError(wrongValue('version', lines), lineOfPlace(lines, 'version'));
    throw new RouteFileError({ kind: 'notRoutes' }, null);
  }
}

function parsedText(text: string): JsonWithLines {
  try {
    return parseJsonWithLines(text);
  } catch (error) {
    if (!(error instanceof JsonSyntaxError)) throw error;
    throw new RouteFileError({ kind: 'syntax', problem: error.problem, column: error.column }, error.line);
  }
}

function wrongValue(place: string, lines: Map<string, number>): RouteFileProblem {
  return { kind: 'wrongValue', place: placeInFile(place), isMissing: !lines.has(place) };
}

/** The line of a value; for a value left out, that of the group it is missing from. */
function lineOfPlace(lines: Map<string, number>, place: string): number | null {
  for (let at: string | null = place; at !== null; at = parentPlace(at)) {
    const line = lines.get(at);
    if (line !== undefined) return line;
  }
  return null;
}

/** The place of the group a value is in: `pitches[3]` for `pitches[3].color`, null for the whole file. */
function parentPlace(place: string): string | null {
  if (place === '') return null;
  const last = Math.max(place.lastIndexOf('.'), place.lastIndexOf('['));
  return last === -1 ? '' : place.slice(0, last);
}

/** The place of a wrong value, as the reading writes it, told as a part of the file. */
function placeInFile(place: string): RouteFilePlace {
  const route = /^pitches\[(\d+)\](?:\.(\w+))?/.exec(place);
  if (route !== null) return { part: 'route', rank: Number(route[1]) + 1, field: route[2] === undefined ? null : knownField(ROUTE_FIELDS, route[2]) };
  const colour = /^colors\.(.+)$/.exec(place);
  if (colour !== null) return { part: 'colour', name: colour[1]! };
  const line = /^lines\.([^.]+)/.exec(place);
  if (line !== null) return { part: 'line', key: line[1]! };
  return { part: 'file', field: knownField(FILE_FIELDS, /^\w*/.exec(place)![0]) };
}

/** A field the reading read: the only ones it can tell wrong. */
function knownField<Field extends string>(fields: readonly Field[], name: string): Field {
  const field = fields.find((known) => known === name);
  if (field === undefined) throw new Error(`No field ${name} is read`);
  return field;
}
