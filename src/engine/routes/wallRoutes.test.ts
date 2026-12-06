import { describe, expect, it } from 'vitest';
import { anchorNames, branchAnchorNames } from '../lines/anchorNames';
import { ANCHOR_ROW, column, discsOf, FRAMED, idAt, lineNumbered } from '../lines/testWalls';
import { tracedWall } from '../lines/trace';
import { mainPath, type Wall } from '../lines/wall';
import { foundColours, hexCode, plainName } from './colours';
import type { RouteFile, WrittenColours, WrittenRoute } from './routeFile';
import { initialRoutes, isError, loadedRouteFile, placedRoutes, withColourNamed, type RouteAlert, type WallRoutes } from './wallRoutes';

const PALETTE = [
  { name: 'rouge', hex: '#d22027' },
  { name: 'Gris foncé', hex: '#6b6e74' },
  { name: 'blanc', hex: '#ffffff' },
];

function route(line: number, colour: string | WrittenColours, { grade = null, anchor = null, fileLine = 1 }: { grade?: string | null; anchor?: string | null; fileLine?: number } = {}): WrittenRoute {
  return { line, anchor, colours: typeof colour === 'string' ? [colour] : colour, grade, name: null, setter: null, date: null, instructions: [], fileLine };
}

function file(...routes: WrittenRoute[]): RouteFile {
  return { wall: null, palette: PALETTE, lineInstructions: new Map(), routes };
}

/**
 * Three lines, 1 to 3 from the left: line 1 with a detour that joins the points of line 2 up to its
 * anchor, and line 3 with a branch, from its second quickdraw up to an anchor of its own.
 */
function wallWithBranches(): Wall {
  const traced = tracedWall([...column(100), ...column(200), ...column(300), ...column(360, { rows: [260, 320] })], FRAMED);
  const [first, second, third, branch] = [1, 2, 3, 4].map((number) => lineNumbered(traced, number));
  const detour = [...mainPath(first!).slice(0, 2), ...mainPath(second!).slice(2)];
  const branchPath = [...mainPath(third!).slice(0, 2), ...mainPath(branch!)];
  const lines = traced.lines
    .filter(({ id }) => id !== branch!.id)
    .map((line) => (line.id === first!.id ? { ...line, paths: [...line.paths, detour] } : line.id === third!.id ? { ...line, paths: [...line.paths, branchPath] } : line));
  return { ...traced, lines };
}

function placed(wall: Wall, routeFile: RouteFile, routes: WallRoutes = initialRoutes()) {
  return placedRoutes(routeFile, wall.lines, discsOf(wall), anchorNames(wall), routes.file?.anchorNames ?? [], routes.colourNames);
}

function kinds(alerts: RouteAlert[]): string[] {
  return alerts.map(({ kind }) => kind);
}

describe('colours of the routes', () => {
  it('compare names without capitals nor accents, and read codes short or long', () => {
    expect(plainName('  Gris   Foncé ')).toBe('gris fonce');
    expect(hexCode('#D22')).toBe('#dd2222');
    expect(hexCode('#d22027')).toBe('#d22027');
    expect(hexCode('d22027')).toBeNull();
    expect(hexCode('#d2202')).toBeNull();
  });

  it('find a name of the palette, a code with the name of the palette or of the user, or tell a name unknown', () => {
    const names = [{ hex: '#40e0d0', name: 'turquoise' }];
    expect(foundColours(['gris fonce'], PALETTE, names)).toEqual({ isKnown: true, colours: [{ name: 'Gris foncé', hex: '#6b6e74' }] });
    expect(foundColours(['#FFF', 'rouge'], PALETTE, names)).toEqual({ isKnown: true, colours: [{ name: 'blanc', hex: '#ffffff' }, { name: 'rouge', hex: '#d22027' }] });
    expect(foundColours(['#40e0d0'], PALETTE, names)).toEqual({ isKnown: true, colours: [{ name: 'turquoise', hex: '#40e0d0' }] });
    expect(foundColours(['#123456'], PALETTE, names)).toEqual({ isKnown: true, colours: [{ name: null, hex: '#123456' }] });
    expect(foundColours(['rouge', 'vret'], PALETTE, names)).toEqual({ isKnown: false, unknown: 'vret' });
  });
});

describe('routes on the wall', () => {
  it('name the anchors: by the number of their line, and the anchor of a branch by a letter after it', () => {
    const wall = wallWithBranches();
    const names = anchorNames(wall);
    expect([100, 200, 300, 360].map((x) => names.get(idAt(wall, x, ANCHOR_ROW)))).toEqual(['1', '2', '3', '3b']);
    expect(names.size).toBe(4);
    expect([...branchAnchorNames(wall.lines, names).values()]).toEqual(['3b']);
  });

  it('place the routes on their lines, from the left, then in the order of the list, whatever their grade, on the main path', () => {
    const wall = wallWithBranches();
    const { placed: routes, alerts } = placed(wall, file(route(2, 'rouge', { grade: '6a' }), route(1, 'blanc', { grade: '7a' }), route(1, 'rouge', { grade: '5c' }), route(3, 'gris foncé')));
    expect(routes.map(({ key }) => key)).toEqual(['1 #ffffff', '1 #d22027', '2 #d22027', '3 #6b6e74']);
    expect(routes.map(({ path }) => path)).toEqual([1, 1, 2, 3].map((number) => mainPath(lineNumbered(wall, number))));
    expect(alerts).toEqual([]);
  });

  it('take the path of a line up to the anchor a route names, capitals aside', () => {
    const wall = wallWithBranches();
    const [first, , third] = [1, 2, 3].map((number) => lineNumbered(wall, number));
    const { placed: routes, alerts } = placed(
      wall,
      file(route(1, 'rouge', { anchor: '2' }), route(2, 'rouge'), route(3, 'rouge', { anchor: '3' }), route(3, 'blanc', { anchor: '3B' })),
    );
    expect(routes.map(({ path }) => path)).toEqual([first!.paths[1], mainPath(lineNumbered(wall, 2)), mainPath(third!), third!.paths[1]]);
    expect(alerts).toEqual([]);
  });

  it('take the anchor of the main path of a line for its number, even when it is shared with a line of a lower number', () => {
    const wall = wallWithBranches();
    const [second, third] = [2, 3].map((number) => lineNumbered(wall, number));
    const sharedTop = [...mainPath(third!).slice(0, -1), mainPath(second!).at(-1)!];
    const shared = { ...wall, lines: wall.lines.map((line) => (line.id === third!.id ? { ...line, paths: [sharedTop, ...line.paths.slice(1)] } : line)) };
    expect(anchorNames(shared).get(sharedTop.at(-1)!)).toBe('2');
    const { placed: routes, alerts } = placed(shared, file(route(1, 'rouge', { anchor: '3' }), route(3, 'rouge', { anchor: '3' }), route(3, 'blanc', { anchor: '2' })));
    expect(routes.map(({ path }) => path)).toEqual([lineNumbered(shared, 1).paths[1], sharedTop, sharedTop]);
    expect(kinds(alerts)).toEqual(['lineWithoutRoute']);
  });

  it('tell an anchor that no path of the line goes up to, or that several do, and draw the route on the main path', () => {
    const wall = wallWithBranches();
    const first = lineNumbered(wall, 1);
    const { placed: routes, alerts } = placed(wall, file(route(1, 'rouge', { anchor: '3b' }), route(1, 'blanc', { anchor: '9' })));
    expect(routes.map(({ path }) => path)).toEqual([mainPath(first), mainPath(first)]);
    expect(alerts.map((alert) => [alert.kind, 'anchor' in alert ? alert.anchor : null])).toEqual([
      ['noPath', '3b'],
      ['noPath', '9'],
      ['lineWithoutRoute', null],
      ['lineWithoutRoute', null],
    ]);
    const [bottom, second, , fourth, fifth, anchor] = first.paths[1]!;
    const otherDetour = [bottom!, second!, idAt(wall, 100, 380), fourth!, fifth!, anchor!];
    const twoDetours = { ...wall, lines: wall.lines.map((line) => (line.id === first.id ? { ...line, paths: [...line.paths, otherDetour] } : line)) };
    expect(kinds(placed(twoDetours, file(route(1, 'rouge', { anchor: '2' }))).alerts)).toEqual(['severalPaths', 'lineWithoutRoute', 'lineWithoutRoute']);
  });

  it('tell a route whose anchor name is no longer that of the same anchor as when the list was loaded, rather than what follows', () => {
    const wall = wallWithBranches();
    const [first, third] = [1, 3].map((number) => lineNumbered(wall, number));
    const branchTop = third!.paths[1]!.at(-1)!;
    const list = file(route(3, 'rouge', { anchor: '3b' }), route(1, 'rouge', { anchor: '2' }));
    const loadedOn = (loadedWall: Wall): WallRoutes => ({ ...initialRoutes(), file: loadedRouteFile({ name: 'voies.json', text: '' }, loadedWall) });
    const changes = (alerts: RouteAlert[]) => alerts.flatMap((alert) => (alert.kind === 'anchorChanged' ? [[alert.anchor, alert.nameNow]] : []));
    expect(placed(wall, list, loadedOn(wall)).alerts.filter(isError)).toEqual([]);
    // A detour of line 1 up to the anchor of the branch of line 3: line 1 comes first, and names it.
    const detour = [...mainPath(first!).slice(0, 2), branchTop];
    const renamed = { ...wall, lines: wall.lines.map((line) => (line.id === first!.id ? { ...line, paths: [...line.paths, detour] } : line)) };
    expect(anchorNames(renamed).get(branchTop)).toBe('1b');
    const { alerts } = placed(renamed, list, loadedOn(wall));
    expect(kinds(alerts.filter(isError))).toEqual(['anchorChanged']);
    expect(changes(alerts)).toEqual([['3b', '1b']]);
    const withoutBranch = { ...wall, lines: wall.lines.map((line) => (line.id === third!.id ? { ...line, paths: [mainPath(line)] } : line)) };
    expect(changes(placed(withoutBranch, list, loadedOn(wall)).alerts)).toEqual([['3b', null]]);
    // Loaded again, the list writes the names of now: what is wrong is told as such.
    expect(kinds(placed(renamed, list, loadedOn(renamed)).alerts.filter(isError))).toEqual(['noPath']);
    // The number of a line written for its anchor shared with line 2: line 3 since has an anchor of its own.
    const sharedTop = mainPath(lineNumbered(wall, 2)).at(-1)!;
    const shared = { ...wall, lines: wall.lines.map((line) => (line.id === third!.id ? { ...line, paths: [[...mainPath(line).slice(0, -1), sharedTop], ...line.paths.slice(1)] } : line)) };
    expect(changes(placed(wall, file(route(1, 'rouge', { anchor: '3' })), loadedOn(shared)).alerts)).toEqual([['3', '2']]);
  });

  it('tell the routes of no line, of an unknown colour, of a code without a name, two of a colour on a line, and the lines without a route', () => {
    const wall = wallWithBranches();
    const second = lineNumbered(wall, 2);
    const { placed: routes, alerts } = placed(
      wall,
      file(route(4, 'rouge', { fileLine: 3 }), route(2, 'vret', { fileLine: 4 }), route(2, '#123456'), route(2, 'rouge'), route(2, '#D22027')),
    );
    expect(routes.map(({ written }) => written)).toEqual([route(2, '#123456'), route(2, 'rouge'), route(2, '#D22027')]);
    expect(alerts).toEqual([
      { kind: 'noLine', route: route(4, 'rouge', { fileLine: 3 }) },
      { kind: 'unknownColour', route: route(2, 'vret', { fileLine: 4 }), colour: 'vret', lineId: second.id },
      { kind: 'unnamedColour', hex: '#123456', lineIds: [second.id] },
      { kind: 'sameColour', lineId: second.id, routes: routes.filter(({ key }) => key === '2 #d22027') },
      { kind: 'lineWithoutRoute', lineId: lineNumbered(wall, 1).id },
      { kind: 'lineWithoutRoute', lineId: lineNumbered(wall, 3).id },
    ]);
    expect(alerts.map(isError)).toEqual([true, true, true, true, false, false]);
    const twoNumberedTwo = { ...wall, lines: wall.lines.map((line) => (line.number === 3 ? { ...line, number: 2 } : line)) };
    expect(placed(twoNumberedTwo, file(route(2, 'rouge'))).alerts[0]).toEqual({ kind: 'sameNumber', number: 2, lineIds: [second.id, lineNumbered(wall, 3).id] });
    const named = withColourNamed(initialRoutes(), '#123456', 'turquoise');
    expect(kinds(placed(wall, file(route(2, '#123456')), named).alerts)).not.toContain('unnamedColour');
  });
});
