import { describe, expect, it } from 'vitest';
import { column, FRAMED, idAt, lineNumbered, multiPitchWall } from '../lines/testWalls';
import { tracedWall } from '../lines/trace';
import { mainPath, measuresOf, type Wall } from '../lines/wall';
import { measuresWithDiscs } from '../lines/discs';
import { stretchKey } from '../profiles/stretches';
import type { RouteFile, WrittenRoute } from './routeFile';
import { lineSpacing, offsetOn, offsetPolyline, overlaps, pitchLabels, routedStretches, routeSizes, routeTraits, scaledSizes } from './sideBySide';
import { anchorNames } from '../lines/anchorNames';
import { sectionNames, wallPitches } from '../lines/pitches';
import { placedRoutes, type PlacedRoute } from './wallRoutes';

const PALETTE = [
  { name: 'rouge', hex: '#d22027' },
  { name: 'blanc', hex: '#ffffff' },
  { name: 'noir', hex: '#231f20' },
];
const SPACING = 5;

function route(pitch: string, colour: string, grade: string): WrittenRoute {
  return { pitch, colours: [colour], grade, name: null, setter: null, date: null, instructions: [], fileLine: 1 };
}

function placedOn(wall: Wall, ...routes: WrittenRoute[]): PlacedRoute[] {
  const file: RouteFile = { wall: null, palette: PALETTE, lines: new Map(), routes };
  return placedRoutes(file, wallPitches(wall), measuresWithDiscs(wall, FRAMED).discs, []).placed;
}

/** The names of the pitches of a wall written beside their traits, and the sections they are written for. */
function labelsOf(wall: Wall, routes: PlacedRoute[]) {
  const { upright, discs } = measuresWithDiscs(wall, FRAMED);
  const sections = sectionNames(wallPitches(wall), discs, anchorNames(wall), upright);
  return { sections, labels: pitchLabels(sections, routedStretches(routes, upright, discs), SPACING) };
}

/** Line 1, with two routes, one on a detour to the points of line 2, the pitch 1b, and line 2, with one route. */
function routedWall(): { wall: Wall; routes: PlacedRoute[] } {
  const traced = tracedWall([...column(100), ...column(200)], FRAMED);
  const first = lineNumbered(traced, 1);
  const detour = [...mainPath(first).slice(0, 2), ...mainPath(lineNumbered(traced, 2)).slice(2)];
  const wall = { ...traced, lines: traced.lines.map((line) => (line.id === first.id ? { ...line, paths: [...line.paths, detour] } : line)) };
  return { wall, routes: placedOn(wall, route('1', 'rouge', '5c'), route('1b', 'blanc', '6a'), route('2', 'noir', '6b')) };
}

describe('routes side by side', () => {
  it('scale the sizes of the site by the spacing between discs, and by the factor chosen', () => {
    const discs = new Map([
      [1, { x: 0, y: 500 }],
      [2, { x: 104, y: 500 }],
      [3, { x: 208, y: 500 }],
    ]);
    expect(lineSpacing(discs)).toBe(104);
    const sizes = routeSizes(discs, null);
    expect(sizes.discRadius).toBe(38);
    expect([sizes.traitWidth, sizes.edgeWidth, sizes.traitSpacing].map((size) => size.toFixed(1))).toEqual(['7.0', '10.6', '14.6']);
    expect(routeSizes(new Map([[1, { x: 0, y: 0 }]]), 26)).toMatchObject({ discRadius: 9.5 });
  });

  it('centre the traits on each stretch on the routes there, whatever their line', () => {
    const { wall, routes } = routedWall();
    const { upright, discs } = measuresWithDiscs(wall, FRAMED);
    const stretches = routedStretches(routes, upright, discs);
    const [red, white, black] = routes;
    const first = mainPath(lineNumbered(wall, 1));
    const second = mainPath(lineNumbered(wall, 2));
    const byKey = new Map(stretches.map((stretch) => [stretch.key, stretch]));
    const shared = byKey.get(stretchKey({ below: first[0]!, top: first[1]! }))!;
    expect(shared.routes).toEqual([red, white]);
    expect([offsetOn(shared, red!, SPACING), offsetOn(shared, white!, SPACING)]).toEqual([-2.5, 2.5]);
    const joined = byKey.get(stretchKey({ below: second[2]!, top: second[3]! }))!;
    expect(joined.routes).toEqual([white, black]);
    expect(offsetOn(byKey.get(stretchKey({ below: first[1]!, top: first[2]! }))!, red!, SPACING)).toBe(0);
    expect(stretches.find(({ below, top }) => below === null && top === first[0])!.from).toEqual(discs.get(lineNumbered(wall, 1).id));
    const disc = discs.get(lineNumbered(wall, 1).id)!;
    const anchor = upright.get(second.at(-1)!)!.at;
    const ends = routeTraits(routes, stretches, SPACING).map(({ places }) => [places[0], places.at(-1)]);
    expect(ends[0]![0]).toEqual({ x: disc.x - 2.5, y: disc.y });
    expect(ends[1]![1]).toEqual({ x: anchor.x - 2.5, y: anchor.y });
    expect(ends[2]![1]).toEqual({ x: anchor.x + 2.5, y: anchor.y });
  });

  it('start the routes of each line from its own disc, even when two lines start from one point', () => {
    const anchor = { id: 1, kind: 'anchor' as const, at: { x: 100, y: 100 }, size: { width: 20, height: 20 } };
    const discs = new Map([
      [10, { x: 80, y: 500 }],
      [20, { x: 120, y: 500 }],
    ]);
    const topRope = (lineId: number): PlacedRoute => ({
      key: String(lineId),
      written: route(String(lineId), 'rouge', '5c'),
      colours: [PALETTE[0]!],
      lineId,
      pitch: String(lineId),
      path: [anchor.id],
      isFromDisc: true,
    });
    const stretches = routedStretches([topRope(10), topRope(20)], new Map([[anchor.id, anchor]]), discs);
    expect(stretches.map(({ from, routes }) => [from, routes.length])).toEqual([
      [discs.get(10), 1],
      [discs.get(20), 1],
    ]);
  });

  it('start a pitch from an anchor at the anchor, and put side by side the routes of two lines up the same section', () => {
    const wall = multiPitchWall();
    const routes = placedOn(wall, route('1.1', 'rouge', '5c'), route('1.2', 'rouge', '6a'), route('2.1', 'blanc', '5b'), route('2.2', 'blanc', '6a'));
    const { upright, discs } = measuresWithDiscs(wall, FRAMED);
    const stretches = routedStretches(routes, upright, discs);
    expect(routes.map(({ pitch, isFromDisc }) => [pitch, isFromDisc])).toEqual([
      ['1.1', true],
      ['1.2', false],
      ['2.1', true],
      ['2.2', false],
    ]);
    const relay = upright.get(idAt(wall, 100, 380))!.at;
    const traits = routeTraits(routes, stretches, SPACING);
    expect(traits.map(({ places }) => places[0])).toEqual([
      discs.get(lineNumbered(wall, 1).id),
      { x: relay.x - 2.5, y: relay.y },
      discs.get(lineNumbered(wall, 2).id),
      { x: relay.x + 2.5, y: relay.y },
    ]);
  });

  it('write the name of a pitch to the right of its traits, where one more would go beside its widest stretch', () => {
    const { wall, routes } = routedWall();
    const { sections, labels } = labelsOf(wall, routes);
    expect(labels.map(({ text }) => text)).toEqual(['1b']);
    // Two routes on each of its stretches: the outer trait is half a spacing right of the points, a third would be one further.
    expect(labels[0]!.at.x - sections[0]!.middle.x).toBeCloseTo(1.5 * SPACING);
    // With no route, half a spacing right of the points.
    const withoutRoutes = labelsOf(multiPitchWall(), []);
    expect(withoutRoutes.labels[0]!.at.x - withoutRoutes.sections[0]!.middle.x).toBeCloseTo(SPACING / 2);
  });

  it('turn a trait moved across at the meeting of its sides, or step across where they meet far', () => {
    const corner = offsetPolyline(
      [
        [{ x: 0, y: 100 }, { x: 0, y: 0 }],
        [{ x: 0, y: 0 }, { x: 100, y: 0 }],
      ],
      [2, 2],
    );
    expect(corner).toEqual([{ x: 2, y: 100 }, { x: 2, y: 2 }, { x: 100, y: 2 }]);
    const straight = offsetPolyline(
      [
        [{ x: 0, y: 100 }, { x: 0, y: 50 }],
        [{ x: 0, y: 50 }, { x: 0, y: 0 }],
      ],
      [0, 3],
    );
    expect(straight).toEqual([{ x: 0, y: 100 }, { x: 0, y: 50 }, { x: 3, y: 50 }, { x: 3, y: 0 }]);
  });

  it('tell the traits and the discs that overlap, at the size of the site or larger', () => {
    const { wall, routes } = routedWall();
    const { upright, discs } = measuresWithDiscs(wall, FRAMED);
    const stretches = routedStretches(routes, upright, discs);
    const spacing = measuresOf(wall.points, FRAMED).spacing;
    expect(overlaps(stretches, discs, routeSizes(discs, spacing))).toEqual([]);
    const found = overlaps(stretches, discs, scaledSizes(routeSizes(discs, spacing), 5));
    expect(found.map(({ lineIds }) => lineIds)).toContainEqual([lineNumbered(wall, 1).id, lineNumbered(wall, 2).id]);
  });
});
