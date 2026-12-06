import { describe, expect, it } from 'vitest';
import { anchorNames } from '../lines/anchorNames';
import { measuresWithDiscs } from '../lines/discs';
import { columnsAndTopRope, discsOf, FRAMED, wallWithEveryKindOfPath, withBranch, withLineOneWithoutAnchor } from '../lines/testWalls';
import type { Wall } from '../lines/wall';
import { readRouteFile, type RouteFile } from './routeFile';
import { routeTemplate, type TemplateExamples } from './routeTemplate';
import { placedRoutes } from './wallRoutes';

const EXAMPLES: TemplateExamples = {
  routeName: 'Nom de la voie',
  setter: 'Prénom',
  instruction: 'Consigne',
  lineInstruction: 'Consigne de toute la ligne',
  colourNames: {
    red: 'rouge',
    orange: 'orange',
    yellow: 'jaune',
    green: 'vert',
    blue: 'bleu',
    purple: 'violet',
    pink: 'rose',
    white: 'blanc',
    grey: 'gris',
    black: 'noir',
  },
};
const TODAY = new Date(2026, 11, 6);

function template(wall: Wall, previous: RouteFile | null = null): string {
  return routeTemplate(wall, measuresWithDiscs(wall, FRAMED), previous, 'grand-mur', EXAMPLES, TODAY);
}

function lineAndAnchorOfRoutes(text: string): { line: number; anchor: string | null }[] {
  return readRouteFile(text).routes.map(({ line, anchor }) => ({ line, anchor }));
}

function instructionsOfLines(file: RouteFile): [number, string[]][] {
  return [...file.lines].map(([number, { instructions }]) => [number, instructions]);
}

/** The alerts of a list of routes loaded on a wall, by their kind. */
function alertKinds(wall: Wall, text: string): string[] {
  return placedRoutes(readRouteFile(text), wall.lines, discsOf(wall), anchorNames(wall), []).alerts.map(({ kind }) => kind);
}

/** The template filled in: a colour of the palette for each route, each its own, and the texts of its examples out of their brackets. */
function filledIn(text: string): string {
  const colours = Object.values(EXAMPLES.colourNames);
  let rank = 0;
  const coloured = text.replaceAll('"color": ""', () => `"color": "${colours[rank++]}"`);
  return coloured.replace(/"\[([^"\]]*)\]"/g, '"$1"');
}

describe('the template of a list of routes', () => {
  it('has a route to fill in for each path, the first with an example of every field, and its line an example of instruction', () => {
    const file = readRouteFile(template(wallWithEveryKindOfPath()));
    expect(file.wall).toBe('grand-mur');
    expect(file.palette.map(({ name }) => name)).toEqual(Object.values(EXAMPLES.colourNames));
    expect(instructionsOfLines(file)).toEqual([[1, ['[Consigne de toute la ligne]']]]);
    expect(file.routes.map(({ line, anchor, colours }) => ({ line, anchor, colours }))).toEqual([
      { line: 1, anchor: '1', colours: [''] },
      { line: 2, anchor: null, colours: [''] },
      { line: 3, anchor: null, colours: [''] },
      { line: 3, anchor: '3b', colours: [''] },
      { line: 5, anchor: null, colours: [''] },
    ]);
    expect(file.routes[0]).toMatchObject({ grade: '[5c]', name: '[Nom de la voie]', setter: '[Prénom]', date: '2026-12', instructions: ['[Consigne]'] });
  });

  it('writes the routes of a line from the left, where their paths part', () => {
    expect(lineAndAnchorOfRoutes(template(withBranch(columnsAndTopRope(), 3, 2)))).toEqual([
      { line: 1, anchor: '1' },
      { line: 3, anchor: '3b' },
      { line: 3, anchor: null },
      { line: 4, anchor: null },
      { line: 5, anchor: null },
    ]);
  });

  it('leaves out a line without a disc, which does not go up to an anchor yet, and puts the examples on the first line with one', () => {
    const text = template(withLineOneWithoutAnchor(columnsAndTopRope()));
    expect(lineAndAnchorOfRoutes(text)).toEqual([
      { line: 2, anchor: '2' },
      { line: 3, anchor: null },
      { line: 4, anchor: null },
      { line: 5, anchor: null },
    ]);
    expect([...readRouteFile(text).lines.keys()]).toEqual([2]);
  });

  it('loads with an error for each example left in place and each colour left to choose, and none else', () => {
    const wall = wallWithEveryKindOfPath();
    expect(alertKinds(wall, template(wall))).toEqual([...Array(5).fill('exampleText'), ...Array(5).fill('colourToChoose')]);
  });

  it('loads filled in with no alert: each route finds its path', () => {
    const wall = wallWithEveryKindOfPath();
    expect(alertKinds(wall, filledIn(template(wall)))).toEqual([]);
  });

  it('writes each route on a line of its own', () => {
    expect(template(wallWithEveryKindOfPath())).toContain('\n    {"line": 3, "anchor": "3b", "color": ""},\n');
  });

  it('takes from the list loaded before its name, its palette, and the instructions of the lines still there, in place of the example', () => {
    const previous = readRouteFile(
      JSON.stringify({
        format: 'quickdrawn-routes',
        version: 1,
        wall: 'Grand mur',
        colors: { 'gris foncé': '#333333' },
        lines: {
          '1': { instructions: ['Départ assis'] },
          '5': { instructions: ['Laissez la moulinette'] },
          '9': { instructions: ['Ligne démontée'] },
        },
        routes: [{ line: 1, color: 'gris foncé' }],
      }),
    );
    const file = readRouteFile(template(wallWithEveryKindOfPath(), previous));
    expect(file.wall).toBe('Grand mur');
    expect(file.palette).toEqual([{ name: 'gris foncé', hex: '#333333' }]);
    expect(instructionsOfLines(file)).toEqual([
      [1, ['Départ assis']],
      [5, ['Laissez la moulinette']],
    ]);
    expect(file.routes).toHaveLength(5);
  });
});
