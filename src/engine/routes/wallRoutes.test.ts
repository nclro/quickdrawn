import { describe, expect, it } from 'vitest';
import { wallPitches } from '../lines/pitches';
import { withPointInserted } from '../lines/corrections';
import { column, discsOf, FRAMED, idAt, lineNumbered, multiPitchWall, withMiddleAnchors } from '../lines/testWalls';
import { tracedWall } from '../lines/trace';
import { mainPath, type Wall } from '../lines/wall';
import { foundColours, hexCode, plainName } from './colours';
import type { RouteFile, WrittenColours, WrittenRoute } from './routeFile';
import { initialRoutes, isError, loadedRouteFile, placedRoutes, routeCount, type RouteAlert, type WallRoutes } from './wallRoutes';

const PALETTE = [
  { name: 'rouge', hex: '#d22027' },
  { name: 'Gris foncé', hex: '#6b6e74' },
  { name: 'blanc', hex: '#ffffff' },
];

function route(pitch: string, colour: string | WrittenColours, { grade = null, fileLine = 1 }: { grade?: string | null; fileLine?: number } = {}): WrittenRoute {
  return { pitch, colours: typeof colour === 'string' ? [colour] : colour, grade, name: null, setter: null, date: null, instructions: [], fileLine };
}

function file(...routes: WrittenRoute[]): RouteFile {
  return { wall: null, palette: PALETTE, lines: new Map(), routes };
}

/** Three lines of one pitch, 1 to 3 from the left. */
function threeLines(): Wall {
  return tracedWall([...column(100), ...column(200), ...column(300)], FRAMED);
}

function placed(wall: Wall, routeFile: RouteFile, routes: WallRoutes = initialRoutes()) {
  return placedRoutes(routeFile, wallPitches(wall), discsOf(wall), routes.file?.pitchNames ?? []);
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

  it('find a name of the palette, a code with the name of the palette or without a name, or tell a name unknown', () => {
    expect(foundColours(['gris fonce'], PALETTE)).toEqual({ isKnown: true, colours: [{ name: 'Gris foncé', hex: '#6b6e74' }] });
    expect(foundColours(['#FFF', 'rouge'], PALETTE)).toEqual({ isKnown: true, colours: [{ name: 'blanc', hex: '#ffffff' }, { name: 'rouge', hex: '#d22027' }] });
    expect(foundColours(['#123456'], PALETTE)).toEqual({ isKnown: true, colours: [{ name: null, hex: '#123456' }] });
    expect(foundColours(['rouge', 'vret'], PALETTE)).toEqual({ isKnown: false, unknown: 'vret' });
  });
});

describe('routes on the wall', () => {
  it('place the routes on their pitches, from the left, then in the order of the list, whatever their grade', () => {
    const wall = threeLines();
    const { placed: routes, alerts } = placed(wall, file(route('2', 'rouge', { grade: '6a' }), route('1', 'blanc', { grade: '7a' }), route('1', 'rouge', { grade: '5c' }), route('3', 'gris foncé')));
    expect(routes.map(({ key }) => key)).toEqual(['1 #ffffff', '1 #d22027', '2 #d22027', '3 #6b6e74']);
    expect(routes.map(({ path }) => path)).toEqual([1, 1, 2, 3].map((number) => mainPath(lineNumbered(wall, number))));
    expect(routes.every(({ isFromDisc }) => isFromDisc)).toBe(true);
    expect(alerts).toEqual([]);
  });

  it('place the routes of a multi-pitch line on each of its pitches, by their names, capitals aside, and a section two lines go up once for each', () => {
    const wall = multiPitchWall();
    const pitchOf = new Map(wallPitches(wall).flatMap(({ pitches }) => pitches.map((pitch) => [pitch.name, pitch])));
    const list = file(
      ...['1.1', '1.2', '2.1', '2.2', '3.1', '3.2'].map((pitch) => route(pitch, 'rouge')),
      route('3.1', 'blanc'),
      route('3B.2', 'blanc'),
    );
    const { placed: routes, alerts } = placed(wall, list);
    expect(routes.map(({ pitch, isFromDisc }) => [pitch, isFromDisc])).toEqual([
      ['1.1', true],
      ['1.2', false],
      ['2.1', true],
      ['2.2', false],
      ['3.1', true],
      ['3.2', false],
      ['3.1', true],
      ['3b.2', false],
    ]);
    expect(routes.map(({ path }) => path)).toEqual(routes.map(({ pitch }) => pitchOf.get(pitch)!.points));
    expect(routes[3]!.path).toEqual(routes[1]!.path);
    expect(alerts).toEqual([]);
  });

  it('tell a route whose pitch name is no longer that of the same pitch as when the list was loaded, rather than what follows', () => {
    const wall = threeLines();
    const list = file(route('1', 'rouge'), route('2', 'rouge'), route('3', 'rouge'));
    const loadedOn = (loadedWall: Wall): WallRoutes => ({ ...initialRoutes(), file: loadedRouteFile({ name: 'voies.json', text: '' }, loadedWall) });
    const changes = (alerts: RouteAlert[]) => alerts.flatMap((alert) => (alert.kind === 'pitchChanged' ? [[alert.route.pitch, alert.nameNow]] : []));
    expect(placed(wall, list, loadedOn(wall)).alerts).toEqual([]);
    // Lines 1 and 2 numbered the other way round: each name stands for the pitch of the other.
    const swapped = { ...wall, lines: wall.lines.map((line) => (line.number <= 2 ? { ...line, number: 3 - line.number } : line)) };
    expect(changes(placed(swapped, list, loadedOn(wall)).alerts)).toEqual([
      ['1', '2'],
      ['2', '1'],
    ]);
    // An anchor in the middle of line 3: its pitch 3 is no more, cut in two.
    const cut = withMiddleAnchors(wall, [300, 380]);
    const { alerts } = placed(cut, list, loadedOn(wall));
    expect(changes(alerts)).toEqual([['3', null]]);
    expect(kinds(alerts)).toEqual(['pitchChanged', 'pitchWithoutRoute', 'pitchWithoutRoute']);
    // Loaded again, the list writes the names of now: what is wrong is told as such.
    expect(kinds(placed(cut, list, loadedOn(cut)).alerts)).toEqual(['noPitch', 'pitchWithoutRoute', 'pitchWithoutRoute']);
  });

  it('keep a pitch the same when a point is added on its way, and give the new name of a section of two lines on the line it was on', () => {
    const loadedOn = (loadedWall: Wall): WallRoutes => ({ ...initialRoutes(), file: loadedRouteFile({ name: 'voies.json', text: '' }, loadedWall) });
    const changes = (alerts: RouteAlert[]) => alerts.flatMap((alert) => (alert.kind === 'pitchChanged' ? [[alert.route.pitch, alert.nameNow]] : []));
    const lines = threeLines();
    const waypoint = withPointInserted(lines, 'waypoint', { x: 210, y: 410 }, FRAMED, { below: idAt(lines, 200, 440), above: idAt(lines, 200, 380) });
    expect(placed(waypoint, file(route('1', 'rouge'), route('2', 'rouge'), route('3', 'rouge')), loadedOn(lines)).alerts).toEqual([]);
    // Line 1 numbered 7: its second pitch has the same points as 2.2, but it is 7.2 now.
    const wall = multiPitchWall();
    const renumbered = { ...wall, lines: wall.lines.map((line) => (line.number === 1 ? { ...line, number: 7 } : line)) };
    const list = file(route('1.1', 'rouge'), route('1.2', 'rouge'), route('2.1', 'rouge'), route('2.2', 'rouge'));
    expect(changes(placed(renumbered, list, loadedOn(wall)).alerts)).toEqual([
      ['1.1', '7.1'],
      ['1.2', '7.2'],
    ]);
  });

  it('tell the routes of no pitch, of an unknown colour, two of a colour on a pitch, of a code the palette does not name, and the pitches without a route', () => {
    const wall = multiPitchWall();
    const [first, second, third] = [1, 2, 3].map((number) => lineNumbered(wall, number));
    const { placed: routes, alerts } = placed(
      wall,
      file(route('1', 'rouge', { fileLine: 3 }), route('1.1', 'vret', { fileLine: 4 }), route('1.1', '#123456'), route('1.1', 'rouge'), route('1.1', '#D22027'), route('2.2', 'rouge')),
    );
    expect(routes.map(({ written }) => written)).toEqual([route('1.1', '#123456'), route('1.1', 'rouge'), route('1.1', '#D22027'), route('2.2', 'rouge')]);
    expect(alerts).toEqual([
      { kind: 'noPitch', route: route('1', 'rouge', { fileLine: 3 }) },
      { kind: 'unknownColour', route: route('1.1', 'vret', { fileLine: 4 }), colour: 'vret', lineId: first!.id },
      { kind: 'sameColour', lineId: first!.id, routes: routes.filter(({ key }) => key === '1.1 #d22027') },
      { kind: 'unnamedColour', hex: '#123456', lineIds: [first!.id] },
      { kind: 'pitchWithoutRoute', lineId: first!.id, pitch: '1.2' },
      { kind: 'pitchWithoutRoute', lineId: second!.id, pitch: '2.1' },
      ...['3.1', '3.2', '3b.2'].map((pitch) => ({ kind: 'pitchWithoutRoute', lineId: third!.id, pitch })),
    ]);
    expect(alerts.map(isError)).toEqual([true, true, true, false, false, false, false, false, false]);
    const twoNumberedTwo = { ...wall, lines: wall.lines.map((line) => (line.number === 3 ? { ...line, number: 2 } : line)) };
    expect(placed(twoNumberedTwo, file(route('2.1', 'rouge'))).alerts[0]).toEqual({ kind: 'sameNumber', number: 2, lineIds: [second!.id, third!.id] });
  });
  it('count a multi-pitch route once, one only on a pitch higher up, and one in error, whatever the capitals and accents', () => {
    const routes = [route('3.1', 'rouge'), route('3.2', 'Rouge'), route('3b.2', 'rouge'), route('3.2', 'gris foncé'), route('3.3', 'Gris fonce'), route('2.1', ['blanc', 'rouge']), route('2.2', ['Blanc', 'rouge']), route('2.1', 'vret')];
    expect(routeCount(routes)).toBe(4);
    expect(routeCount([])).toBe(0);
  });
});
