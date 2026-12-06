/**
 * A list of routes to fill in, for the wall as traced, in the format of docs/format-voies.md. What
 * changes seldom comes from the list loaded before, when there is one: the name of the wall, its
 * palette, the instructions of the lines still there; for a new wall, the name of its image and a
 * palette of usual colours.
 */
import type { Point } from '../geometry';
import { anchorNames } from '../lines/anchorNames';
import { mainPath, type Line, type UprightPoint, type Wall } from '../lines/wall';
import { exampleText, ROUTES_FORMAT, ROUTES_FORMAT_VERSION, type PaletteColour, type RouteFile, type WrittenRoute } from './routeFile';

/** Hold colours that most walls have, for a wall whose palette is not written yet: their names come with the language. */
const EXAMPLE_COLOURS = [
  { colour: 'red', hex: '#d32f2f' },
  { colour: 'orange', hex: '#f57c00' },
  { colour: 'yellow', hex: '#fbc02d' },
  { colour: 'green', hex: '#388e3c' },
  { colour: 'blue', hex: '#1976d2' },
  { colour: 'purple', hex: '#7b1fa2' },
  { colour: 'pink', hex: '#ec407a' },
  { colour: 'white', hex: '#ffffff' },
  { colour: 'grey', hex: '#8d8d8d' },
  { colour: 'black', hex: '#212121' },
] as const;
type ExampleColour = (typeof EXAMPLE_COLOURS)[number]['colour'];
/** A grade from the middle of the scale, to show how one is written. */
const EXAMPLE_GRADE = '5c';
/** The month of a date is written with two figures: 2026-08. */
const MONTH_FIGURES = 2;

/** The examples the list is written with, in the language of the user. */
export interface TemplateExamples {
  routeName: string;
  setter: string;
  instruction: string;
  lineInstruction: string;
  colourNames: Record<ExampleColour, string>;
}

/**
 * The text of the list: one route for each path of each line with a disc, its colour left empty,
 * with the name of its anchor when it ends on another than its main path; two paths of a line up to
 * one anchor make one route. A line without a disc does not go up to an anchor yet: it has none. The
 * routes of a line come from the left, where their paths part, as the list is to write them. The
 * first route has every field, with examples of what they take, and its line an example of
 * instruction, unless it keeps its own. Each colour, line and route is on a line of text of its
 * own, so that a route is copied in one go.
 */
export function routeTemplate(
  wall: Wall,
  measures: { upright: Map<number, UprightPoint>; discs: Map<number, Point> },
  previous: RouteFile | null,
  imageName: string,
  examples: TemplateExamples,
  today: Date,
): string {
  const names = anchorNames(wall);
  const lines = wall.lines.filter(({ id }) => measures.discs.has(id)).sort((first, second) => first.number - second.number);
  const routes = lines.flatMap((line) => routeAnchors(line, names, measures.upright).map((anchor) => ({ line: line.number, anchor })));
  const palette: PaletteColour[] = previous?.palette ?? EXAMPLE_COLOURS.map(({ colour, hex }) => ({ name: examples.colourNames[colour], hex }));
  const lineInstructions = lines.flatMap(({ number }, index): [number, string[]][] => {
    const kept = previous?.lines.get(number)?.instructions ?? [];
    if (kept.length > 0) return [[number, kept]];
    return index === 0 ? [[number, [exampleText(examples.lineInstruction)]]] : [];
  });
  const fields = [
    `"format": ${inline(ROUTES_FORMAT)}`,
    `"version": ${ROUTES_FORMAT_VERSION}`,
    `"wall": ${inline(previous?.wall ?? imageName)}`,
    `"colors": ${block('{', '}', palette.map(({ name, hex }) => `${inline(name)}: ${inline(hex)}`))}`,
    `"lines": ${block('{', '}', lineInstructions.map(([number, instructions]) => `${inline(String(number))}: ${inline({ instructions })}`))}`,
    `"routes": ${block('[', ']', routes.map((route, index) => inline(index === 0 ? exampleRoute(route, examples, today) : emptyRoute(route))))}`,
  ];
  return `{\n${fields.map((field) => `  ${field}`).join(',\n')}\n}\n`;
}

/**
 * The anchors the routes of a line end on, from the left where its paths part: null for that of its
 * main path. A path up to the anchor of its main path, or of a path before it, adds no route.
 */
function routeAnchors(line: Line, names: Map<number, string>, upright: Map<number, UprightPoint>): (string | null)[] {
  const main = mainPath(line);
  const mainAnchor = names.get(main.at(-1)!);
  const anchors = [...line.paths]
    .sort((first, second) => leftFirst(first, second, upright))
    .flatMap((path) => {
      if (path === main) return [null];
      const name = names.get(path.at(-1)!);
      return name === undefined || name === mainAnchor ? [] : [name];
    });
  return [...new Set(anchors)];
}

/**
 * Which of two paths of a line is on the left, as a sort wants it: negative for the first. They
 * share their start; where they part, the one that turns more to the left is. Paths that do not
 * part keep their order.
 */
function leftFirst(first: number[], second: number[], upright: Map<number, UprightPoint>): number {
  const parting = first.findIndex((pointId, index) => pointId !== second[index]);
  if (parting <= 0 || parting >= second.length) return 0;
  const placeOf = (pointId: number): Point => upright.get(pointId)!.at;
  const from = placeOf(first[parting - 1]!);
  const towardsFirst = placeOf(first[parting]!);
  const towardsSecond = placeOf(second[parting]!);
  // The y of the image goes down: the first turns to the left of the second when this cross product is positive.
  const cross = (towardsFirst.x - from.x) * (towardsSecond.y - from.y) - (towardsFirst.y - from.y) * (towardsSecond.x - from.x);
  return -cross;
}

/** A route with every field: a colour to choose, the name of its anchor, and examples of the others. */
function exampleRoute({ line, anchor }: Pick<WrittenRoute, 'line' | 'anchor'>, examples: TemplateExamples, today: Date): object {
  return {
    line,
    anchor: anchor ?? String(line),
    color: '',
    grade: exampleText(EXAMPLE_GRADE),
    name: exampleText(examples.routeName),
    setter: exampleText(examples.setter),
    date: `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(MONTH_FIGURES, '0')}`,
    instructions: [exampleText(examples.instruction)],
  };
}

/** A route with its colour to choose, and the name of its anchor when it is not that of its main path. */
function emptyRoute({ line, anchor }: Pick<WrittenRoute, 'line' | 'anchor'>): object {
  return anchor === null ? { line, color: '' } : { line, anchor, color: '' };
}

/** Items one under the other, between their brackets. */
function block(open: string, close: string, items: string[]): string {
  return items.length === 0 ? `${open}${close}` : `${open}\n${items.map((item) => `    ${item}`).join(',\n')}\n  ${close}`;
}

/** A value on one line of text, spaced as the documentation writes it: {"line": 24, "color": "orange"}. */
function inline(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(inline).join(', ')}]`;
  if (typeof value === 'object' && value !== null) {
    return `{${Object.entries(value).map(([name, item]) => `${JSON.stringify(name)}: ${inline(item)}`).join(', ')}}`;
  }
  return JSON.stringify(value);
}
