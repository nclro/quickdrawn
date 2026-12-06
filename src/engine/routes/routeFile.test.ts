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
    "26": {"instructions": ["Laissez la moulinette"]}
  },
  "routes": [
    {"line": 24, "grade": "5a", "color": "orange", "name": "Premier envol", "setter": "Camille", "date": "2026-08", "instructions": ["Clipper à droite avant le volume"]},
    {"line": 24, "anchor": "24b", "grade": "6b", "color": "#73339c", "name": "Coin tranquille", "setter": "Dominique", "date": "2026-08"},
    {"line": 26, "grade": "5c", "color": ["noir", "blanc"], "setter": "Morgan"},
    {"line": 26, "color": "rouge"}
  ]
}`;

/** The example with a route written in place of its last one. */
function withLastRoute(route: string): string {
  return EXAMPLE.replace('{"line": 26, "color": "rouge"}', route);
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
    expect(file.lines).toEqual(new Map([[26, { instructions: ['Laissez la moulinette'], fileLine: 12 }]]));
    expect(file.routes.map(({ fileLine }) => fileLine)).toEqual([15, 16, 17, 18]);
    expect(file.routes[0]).toEqual({
      line: 24,
      anchor: null,
      colours: ['orange'],
      grade: '5a',
      name: 'Premier envol',
      setter: 'Camille',
      date: '2026-08',
      instructions: ['Clipper à droite avant le volume'],
      fileLine: 15,
    });
    expect(file.routes[1]!.anchor).toBe('24b');
    expect(file.routes[2]!.colours).toEqual(['noir', 'blanc']);
    expect(file.routes[3]).toMatchObject({ grade: null, name: null, setter: null, date: null, instructions: [] });
  });

  it('reads a file without lines nor wall', () => {
    const file = readRouteFile('{"format": "quickdrawn-routes", "version": 1, "colors": {}, "routes": []}');
    expect(file).toEqual({ wall: null, palette: [], lines: new Map(), routes: [] });
  });

  it('tells a mistake of JSON at its line and column', () => {
    expect(failureOf(withLastRoute('{"line": 26, "color": "rouge"},'))).toEqual({ problem: { kind: 'syntax', problem: { kind: 'trailingComma' }, column: 35 }, line: 18 });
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
    expect(failureOf(withLastRoute('{"line": 26, "color": 3}'))).toEqual({ problem: wrong({ part: 'route', rank: 4, field: 'color' }), line: 18 });
    expect(failureOf(withLastRoute('{"color": "rouge"}'))).toEqual({ problem: wrong({ part: 'route', rank: 4, field: 'line' }, true), line: 18 });
    expect(failureOf(withLastRoute('{"line": 0, "color": "rouge"}'))).toEqual({ problem: wrong({ part: 'route', rank: 4, field: 'line' }), line: 18 });
    expect(failureOf(withLastRoute('{"line": 26, "color": ["noir", "blanc", "rouge"]}'))).toMatchObject({ problem: wrong({ part: 'route', rank: 4, field: 'color' }) });
    expect(failureOf(withLastRoute('{"line": 26, "color": "rouge", "date": "08/2026"}'))).toMatchObject({ problem: wrong({ part: 'route', rank: 4, field: 'date' }) });
    expect(failureOf(withLastRoute('{"line": 26, "color": "rouge", "instructions": "Sans colo"}'))).toMatchObject({
      problem: wrong({ part: 'route', rank: 4, field: 'instructions' }),
    });
    expect(failureOf(withLastRoute('"rouge"'))).toMatchObject({ problem: wrong({ part: 'route', rank: 4, field: null }) });
    expect(failureOf(withLastRoute('{"line": 26, "anchor": "", "color": "rouge"}'))).toMatchObject({ problem: wrong({ part: 'route', rank: 4, field: 'anchor' }) });
    expect(readRouteFile(withLastRoute('{"line": 26, "anchor": 25, "color": "rouge"}')).routes[3]!.anchor).toBe('25');
  });

  it('tells a wrong colour of the palette, one named twice or with an empty name, and a wrong group of a line', () => {
    const wrong = (place: object, isMissing = false) => ({ kind: 'wrongValue', place, isMissing });
    expect(failureOf(EXAMPLE.replace('"#f79132"', '"f79132"'))).toEqual({ problem: wrong({ part: 'colour', name: 'orange' }), line: 7 });
    expect(failureOf(EXAMPLE.replace('"orange": "#f79132"', '"Rouge": "#f79132"'))).toEqual({ problem: wrong({ part: 'colour', name: 'Rouge' }), line: 7 });
    expect(failureOf(EXAMPLE.replace('"orange": "#f79132"', '" ": "#f79132"'))).toEqual({ problem: wrong({ part: 'colour', name: ' ' }), line: 7 });
    expect(failureOf(EXAMPLE.replace('"26": {', '"vingt-six": {'))).toEqual({ problem: wrong({ part: 'line', key: 'vingt-six' }), line: 12 });
    expect(failureOf(EXAMPLE.replace('["Laissez la moulinette"]', '"Laissez la moulinette"'))).toEqual({ problem: wrong({ part: 'line', key: '26' }), line: 12 });
  });

  it('tells a field the format does not have, misspelt most likely, at its line', () => {
    const KNOWN_ROUTE_FIELDS = ['line', 'anchor', 'color', 'grade', 'name', 'setter', 'date', 'instructions'];
    expect(failureOf(withLastRoute('{"line": 26, "ancor": "25", "color": "rouge"}'))).toEqual({
      problem: { kind: 'unknownField', field: 'ancor', group: { part: 'route', rank: 4, field: null }, known: KNOWN_ROUTE_FIELDS },
      line: 18,
    });
    expect(failureOf(EXAMPLE.replace('["Laissez la moulinette"]}', '["Laissez la moulinette"], "note": "x"}'))).toMatchObject({
      problem: { kind: 'unknownField', field: 'note', group: { part: 'line', key: '26' }, known: ['instructions'] },
      line: 12,
    });
    expect(failureOf(EXAMPLE.replace('"colors"', '"colours"'))).toMatchObject({ problem: { kind: 'unknownField', field: 'colours', group: null }, line: 5 });
  });
});
