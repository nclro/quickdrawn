import type { Point } from '../geometry';
import { anchorNames, anchorOfName } from '../lines/anchorNames';
import { mainPath, type Line, type Wall } from '../lines/wall';
import { foundColours, plainName, type RouteColour } from './colours';
import { isExampleText, readRouteFile, type RouteFile, type WrittenRoute } from './routeFile';

/** A name and the anchor it stands for, by the id of its point. */
export interface AnchorName {
  pointId: number;
  name: string;
}

/** A list of routes as it was loaded: its file, and the names of the anchors then. */
export interface LoadedRouteFile {
  name: string;
  text: string;
  /**
   * The names are given anew from the lines each time: a correction of the lines can give a name
   * the list writes to another anchor. Kept, they tell what each name meant when the list was
   * written; the numbers of the lines are among them, for the anchors of their main paths.
   */
  anchorNames: AnchorName[];
}

/** What the step of the routes keeps with the project. */
export interface WallRoutes {
  /** The list of the routes loaded last; null until one is. */
  file: LoadedRouteFile | null;
}

export function initialRoutes(): WallRoutes {
  return { file: null };
}

/** A list of routes loaded now, on a wall: with the names its anchors have now. */
export function loadedRouteFile(file: { name: string; text: string }, wall: Wall): LoadedRouteFile {
  return { ...file, anchorNames: [...anchorOfName(wall.lines, anchorNames(wall))].map(([name, pointId]) => ({ pointId, name })) };
}

/**
 * The list of routes loaded, read again, and its routes placed on the lines of the wall with what is
 * wrong with them: what the step of the routes shows, and what keeps the list from being exported.
 * Nothing without a list.
 */
export function routesOfList(
  loaded: LoadedRouteFile | null,
  wall: Wall,
  discs: Map<number, Point>,
): { file: RouteFile | null; placed: PlacedRoute[]; alerts: RouteAlert[] } {
  if (loaded === null) return { file: null, placed: [], alerts: [] };
  const file = readRouteFile(loaded.text);
  return { file, ...placedRoutes(file, wall.lines, discs, anchorNames(wall), loaded.anchorNames) };
}

/** A route of the list, on its line. */
export interface PlacedRoute {
  /** Its line and its colours: what tells it from the others. */
  key: string;
  written: WrittenRoute;
  colours: RouteColour[];
  lineId: number;
  /** Its points, from the bottom up to its anchor, by their ids. */
  path: number[];
}

/**
 * What is wrong with the routes on the wall. The errors make routes shown wrong, so they keep the
 * list from being exported: two lines with the same number, whose routes all go on one; a route on
 * a line that the wall does not have; a colour still to choose, left empty, or one that is neither
 * in the palette nor a code; two
 * routes of a colour on a line; an anchor whose name is now that of another, or of none, since the
 * list was loaded; an anchor that no path of the line goes up to, or that several do; a text of a
 * route or of a line still between brackets, an example of the template to replace. The warnings
 * are worth a look, and do not keep it: a code the palette does not name; a line with no route;
 * traits, or discs, that overlap, at the size chosen.
 */
export type RouteAlert =
  | { kind: 'sameNumber'; number: number; lineIds: number[] }
  | { kind: 'noLine'; route: WrittenRoute }
  | { kind: 'colourToChoose'; route: WrittenRoute; lineId: number | null }
  | { kind: 'unknownColour'; route: WrittenRoute; colour: string; lineId: number | null }
  | { kind: 'exampleText'; fileLine: number; text: string; lineId: number | null }
  | { kind: 'unnamedColour'; hex: string; lineIds: number[] }
  | { kind: 'sameColour'; lineId: number; routes: PlacedRoute[] }
  | { kind: 'anchorChanged'; route: PlacedRoute; anchor: string; nameNow: string | null }
  | { kind: 'noPath'; route: PlacedRoute; anchor: string }
  | { kind: 'severalPaths'; route: PlacedRoute; anchor: string }
  | { kind: 'lineWithoutRoute'; lineId: number }
  | { kind: 'overlap'; at: Point; lineIds: number[] };

const WARNINGS = new Set<RouteAlert['kind']>(['unnamedColour', 'lineWithoutRoute', 'overlap']);

export function isError(alert: RouteAlert): boolean {
  return !WARNINGS.has(alert.kind);
}

/** What tells a route from the others: its line and the codes of its colours. */
function routeKey(line: number, colourCodes: string[]): string {
  return `${line} ${colourCodes.join('+')}`;
}

/**
 * The routes of the list on the lines of the wall, and what is wrong with them. A line is found by
 * its number, among those with a disc: the number of the others is not shown. A route goes up the
 * main path of its line, or the path of its line up to the anchor it names; when there is none, or
 * several, it is drawn on the main path. The routes come from the left of the wall, by their disc,
 * then, on a line, in the order of the list, which its writer chooses: their traits are side by
 * side in this order, from the left, and their colours go round the disc in it.
 */
export function placedRoutes(
  file: RouteFile,
  lines: Line[],
  discs: Map<number, Point>,
  /** The names of the anchors, by the id of their point. */
  anchorNames: Map<number, string>,
  /** Those when the list was loaded. */
  anchorNamesAtLoad: AnchorName[],
): { placed: PlacedRoute[]; alerts: RouteAlert[] } {
  const linesWithDisc = lines.filter(({ id }) => discs.has(id));
  const lineOfNumber = new Map(linesWithDisc.map((line) => [line.number, line]));
  const anchorNow = anchorOfName(lines, anchorNames);
  const anchorAtLoad = new Map(anchorNamesAtLoad.map(({ pointId, name }) => [plainName(name), pointId]));
  const placed: PlacedRoute[] = [];
  const alerts: RouteAlert[] = [];
  for (const written of file.routes) {
    const line = lineOfNumber.get(written.line);
    const lineId = line?.id ?? null;
    const found = foundColours(written.colours, file.palette);
    if (!found.isKnown) {
      alerts.push(plainName(found.unknown) === '' ? { kind: 'colourToChoose', route: written, lineId } : { kind: 'unknownColour', route: written, colour: found.unknown, lineId });
    }
    if (line === undefined) alerts.push({ kind: 'noLine', route: written });
    if (line === undefined || !found.isKnown) continue;
    const anchor = written.anchor;
    const anchorId = anchor === null ? undefined : anchorNow.get(plainName(anchor));
    const paths = anchor === null ? [mainPath(line)] : pathsUpTo(line, anchorId);
    const key = routeKey(line.number, found.colours.map(({ hex }) => hex));
    const route = { key, written, colours: found.colours, lineId: line.id, path: paths[0] ?? mainPath(line) };
    placed.push(route);
    if (anchor === null) continue;
    // A name that stands for another anchor than when the list was loaded tells it, rather than what follows from it.
    const idAtLoad = anchorAtLoad.get(plainName(anchor));
    if (idAtLoad !== undefined && idAtLoad !== anchorId) alerts.push({ kind: 'anchorChanged', route, anchor, nameNow: anchorNames.get(idAtLoad) ?? null });
    else if (paths.length !== 1) alerts.push({ kind: paths.length === 0 ? 'noPath' : 'severalPaths', route, anchor });
  }
  // A sort keeps the order of what it finds equal: that of the list, on a line.
  placed.sort((first, second) => discs.get(first.lineId)!.x - discs.get(second.lineId)!.x || first.written.line - second.written.line);
  return {
    placed,
    alerts: [...sameNumberAlerts(linesWithDisc), ...exampleAlerts(file, lineOfNumber), ...alerts, ...sameColourAlerts(placed), ...unnamedColourAlerts(placed), ...linesWithoutRoute(lineOfNumber, file)],
  };
}

/** The paths of a line up to an anchor: its main path alone, if it goes there; none for a name no anchor has. */
function pathsUpTo(line: Line, anchorId: number | undefined): number[][] {
  if (anchorId === undefined) return [];
  const main = mainPath(line);
  if (main.at(-1) === anchorId) return [main];
  return line.paths.filter((path) => path.at(-1) === anchorId);
}

/** The numbers that several lines with a disc have: the routes of such a number all go on one of them. */
function sameNumberAlerts(linesWithDisc: Line[]): RouteAlert[] {
  const linesOfNumber = new Map<number, number[]>();
  for (const { id, number } of linesWithDisc) linesOfNumber.set(number, [...(linesOfNumber.get(number) ?? []), id]);
  return [...linesOfNumber].filter(([, lineIds]) => lineIds.length > 1).map(([number, lineIds]) => ({ kind: 'sameNumber', number, lineIds }));
}

/** The texts of the lines and of the routes still between brackets, examples of the list template left in place. */
function exampleAlerts(file: RouteFile, lineOfNumber: Map<number, Line>): RouteAlert[] {
  const groups = [
    ...[...file.lines].map(([line, { instructions, fileLine }]) => ({ line, fileLine, texts: instructions })),
    ...file.routes.map(({ line, fileLine, grade, name, setter, instructions }) => ({ line, fileLine, texts: [grade, name, setter, ...instructions] })),
  ];
  return groups.flatMap(({ line, fileLine, texts }) =>
    texts
      .filter((text): text is string => text !== null && isExampleText(text))
      .map((text) => ({ kind: 'exampleText' as const, fileLine, text, lineId: lineOfNumber.get(line)?.id ?? null })),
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

/** The lines with a disc that no route of the list is on, whatever its colour. */
function linesWithoutRoute(lineOfNumber: Map<number, Line>, file: RouteFile): RouteAlert[] {
  const numbersWithRoute = new Set(file.routes.map(({ line }) => line));
  return [...lineOfNumber.values()]
    .filter(({ number }) => !numbersWithRoute.has(number))
    .sort((first, second) => first.number - second.number)
    .map(({ id }) => ({ kind: 'lineWithoutRoute', lineId: id }));
}
