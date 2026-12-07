import { describe, expect, it } from 'vitest';
import { readRouteFile, RouteFileError, type RouteFileProblem } from './routeFile';

/** The example of docs/format-voies.md. */
const EXAMPLE = `{
  "format": "quickdrawn-routes",
  "version": 1,
  "wall": "Grand mur",
  "colors": {
    "rouge": "#d22027",
    "orange": "#f79132",
    "noir": "#231f20",
    "blanc": "#fff"
  },
  "lines": {
    "26": {"instructions": ["Laissez la moulinette"]},
    "30": {"grade": "6a"}
  },
  "pitches": [
    {"pitch": 24, "grade": "5a", "color": "orange", "name": "Premier envol", "setter": "Camille", "date": "2026-08", "instructions": ["Clipper à droite avant le volume"]},
    {"pitch": "24b", "grade": "6b", "color": "#73339c", "name": "Coin tranquille", "setter": "Dominique", "date": "2026-08"},
    {"pitch": "30.1", "grade": "5c", "color": "noir", "name": "Les Dalles"},
    {"pitch": "30.2", "grade": "6a", "color": "noir", "name": "Les Dalles"},
    {"pitch": 26, "grade": "5c", "color": ["noir", "blanc"], "setter": "Morgan"},
    {"pitch": 26, "color": "rouge"}
  ]
}`;

/** The example with a route written in place of its last one. */
function withLastRoute(route: string): string {
  return EXAMPLE.replace('{"pitch": 26, "color": "rouge"}', route);
}

function failureOf(text: string): { problem: RouteFileProblem; line: number | null } {
  try {
    readRouteFile(text);
  } catch (error) {
    if (error instanceof RouteFileError) return { problem: error.problem, line: error.line };
    throw error;
  }
  throw new Error('The file was read');
}

const LAST_RANK = 6;
const LAST_LINE = 21;

describe('file of the routes', () => {
  it('reads the example of the format, with the line of each route', () => {
    const file = readRouteFile(EXAMPLE);
    expect(file.wall).toBe('Grand mur');
    expect(file.palette).toEqual([
      { name: 'rouge', hex: '#d22027' },
      { name: 'orange', hex: '#f79132' },
      { name: 'noir', hex: '#231f20' },
      { name: 'blanc', hex: '#ffffff' },
    ]);
    expect(file.lines).toEqual(
      new Map([
        [26, { grade: null, instructions: ['Laissez la moulinette'], fileLine: 12 }],
        [30, { grade: '6a', instructions: [], fileLine: 13 }],
      ]),
    );
    expect(file.routes.map(({ fileLine }) => fileLine)).toEqual([16, 17, 18, 19, 20, LAST_LINE]);
    expect(file.routes[0]).toEqual({
      pitch: '24',
      colours: ['orange'],
      grade: '5a',
      name: 'Premier envol',
      setter: 'Camille',
      date: '2026-08',
      instructions: ['Clipper à droite avant le volume'],
      fileLine: 16,
    });
    expect(file.routes.map(({ pitch }) => pitch)).toEqual(['24', '24b', '30.1', '30.2', '26', '26']);
    expect(file.routes[4]!.colours).toEqual(['noir', 'blanc']);
    expect(file.routes[5]).toMatchObject({ grade: null, name: null, setter: null, date: null, instructions: [] });
  });

  it('reads a file without lines nor wall', () => {
    const file = readRouteFile('{"format": "quickdrawn-routes", "version": 1, "colors": {}, "pitches": []}');
    expect(file).toEqual({ wall: null, palette: [], lines: new Map(), routes: [] });
  });

  it('tells a mistake of JSON at its line and column', () => {
    expect(failureOf(withLastRoute('{"pitch": 26, "color": "rouge"},'))).toEqual({
      problem: { kind: 'syntax', problem: { kind: 'trailingComma' }, column: 36 },
      line: LAST_LINE,
    });
  });

  it('tells a file that is not a list of routes, or of a newer version', () => {
    expect(failureOf('[1, 2]')).toEqual({ problem: { kind: 'notRoutes' }, line: null });
    expect(failureOf('{"format": "quickdrawn-project", "version": 2}')).toEqual({ problem: { kind: 'notRoutes' }, line: null });
    expect(failureOf(EXAMPLE.replace('"version": 1', '"version": 2'))).toEqual({ problem: { kind: 'newerVersion', version: 2 }, line: 3 });
    expect(failureOf(EXAMPLE.replace('"version": 1', '"version": "1"'))).toEqual({
      problem: { kind: 'wrongValue', place: { part: 'file', field: 'version' }, isMissing: false },
      line: 3,
    });
  });

  it('tells a wrong value of a route at its line, and a missing one at the line of its route', () => {
    const wrong = (place: object, isMissing = false) => ({ kind: 'wrongValue', place, isMissing });
    const last = (field: string | null) => ({ part: 'route', rank: LAST_RANK, field });
    expect(failureOf(withLastRoute('{"pitch": 26, "color": 3}'))).toEqual({ problem: wrong(last('color')), line: LAST_LINE });
    expect(failureOf(withLastRoute('{"color": "rouge"}'))).toEqual({ problem: wrong(last('pitch'), true), line: LAST_LINE });
    expect(failureOf(withLastRoute('{"pitch": 0, "color": "rouge"}'))).toEqual({ problem: wrong(last('pitch')), line: LAST_LINE });
    expect(failureOf(withLastRoute('{"pitch": " ", "color": "rouge"}'))).toMatchObject({ problem: wrong(last('pitch')) });
    expect(failureOf(withLastRoute('{"pitch": 26, "color": ["noir", "blanc", "rouge"]}'))).toMatchObject({ problem: wrong(last('color')) });
    expect(failureOf(withLastRoute('{"pitch": 26, "color": "rouge", "date": "08/2026"}'))).toMatchObject({ problem: wrong(last('date')) });
    expect(failureOf(withLastRoute('{"pitch": 26, "color": "rouge", "instructions": "Sans colo"}'))).toMatchObject({
      problem: wrong(last('instructions')),
    });
    expect(failureOf(withLastRoute('"rouge"'))).toMatchObject({ problem: wrong(last(null)) });
    expect(readRouteFile(withLastRoute('{"pitch": " 21.2 ", "color": "rouge"}')).routes[LAST_RANK - 1]!.pitch).toBe('21.2');
  });

  it('tells a wrong colour of the palette, one named twice or with an empty name, and a wrong group of a line', () => {
    const wrong = (place: object, isMissing = false) => ({ kind: 'wrongValue', place, isMissing });
    expect(failureOf(EXAMPLE.replace('"#f79132"', '"f79132"'))).toEqual({ problem: wrong({ part: 'colour', name: 'orange' }), line: 7 });
    expect(failureOf(EXAMPLE.replace('"orange": "#f79132"', '"Rouge": "#f79132"'))).toEqual({ problem: wrong({ part: 'colour', name: 'Rouge' }), line: 7 });
    expect(failureOf(EXAMPLE.replace('"orange": "#f79132"', '" ": "#f79132"'))).toEqual({ problem: wrong({ part: 'colour', name: ' ' }), line: 7 });
    expect(failureOf(EXAMPLE.replace('"26": {', '"vingt-six": {'))).toEqual({ problem: wrong({ part: 'line', key: 'vingt-six' }), line: 12 });
    expect(failureOf(EXAMPLE.replace('["Laissez la moulinette"]', '"Laissez la moulinette"'))).toEqual({ problem: wrong({ part: 'line', key: '26' }), line: 12 });
    expect(failureOf(EXAMPLE.replace('{"grade": "6a"}', '{"grade": 6}'))).toEqual({ problem: wrong({ part: 'line', key: '30' }), line: 13 });
  });

  it('tells a field the format does not have, misspelt most likely, at its line', () => {
    const KNOWN_ROUTE_FIELDS = ['pitch', 'color', 'grade', 'name', 'setter', 'date', 'instructions'];
    expect(failureOf(withLastRoute('{"pitch": 26, "colour": "rouge"}'))).toEqual({
      problem: { kind: 'unknownField', field: 'colour', group: { part: 'route', rank: LAST_RANK, field: null }, known: KNOWN_ROUTE_FIELDS },
      line: LAST_LINE,
    });
    expect(failureOf(EXAMPLE.replace('["Laissez la moulinette"]}', '["Laissez la moulinette"], "note": "x"}'))).toMatchObject({
      problem: { kind: 'unknownField', field: 'note', group: { part: 'line', key: '26' }, known: ['grade', 'instructions'] },
      line: 12,
    });
    expect(failureOf(EXAMPLE.replace('"colors"', '"colours"'))).toMatchObject({ problem: { kind: 'unknownField', field: 'colours', group: null }, line: 5 });
    expect(failureOf(EXAMPLE.replace('"pitches"', '"routes"'))).toMatchObject({ problem: { kind: 'unknownField', field: 'routes', group: null }, line: 15 });
  });
});
