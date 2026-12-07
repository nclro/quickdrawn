import { describe, expect, it } from 'vitest';
import { discSizesAround, type RouteSizes } from '../engine/routes/sideBySide';
import type { PlacedRoute } from '../engine/routes/wallRoutes';
import { DISC_RADIUS } from './canvasDrawing';
import { clickedAt, routesSceneOf } from './routesScene';
import { INITIAL_VIEW } from './viewTransform';

const SIZES: RouteSizes = { discRadius: 19, centreRadius: 12.5, discEdge: 1.5, numberSize: 16, traitSpacing: 5.5, traitWidth: 4.5, edgeWidth: 6.3 };

function route(key: string, lineId: number, isFromDisc = true): PlacedRoute {
  const written = { pitch: String(lineId), colours: ['#d22027'] as [string], grade: null, name: null, setter: null, date: null, instructions: [], fileLine: 1 };
  return { key, written, colours: [{ name: 'rouge', hex: '#d22027' }], lineId, pitch: String(lineId), path: [], isFromDisc };
}

describe('the scene of the routes', () => {
  it('gives a click to a disc first, else to the nearest trait, and fades the routes other than the one chosen', () => {
    const traits = [
      { route: route('1 left', 1), places: [{ x: 97, y: 500 }, { x: 97, y: 200 }], isTopRope: false },
      { route: route('1 right', 1), places: [{ x: 103, y: 500 }, { x: 103, y: 200 }], isTopRope: false },
    ];
    const discs = [{ lineId: 1, number: 1, centre: { x: 100, y: 560 }, routes: [['#d22027'], ['#d22027']], comment: null }];
    const scene = routesSceneOf({ traits, pitchLabels: [], paths: [], discs, anchors: [], commentedPoints: [], sizes: SIZES }, INITIAL_VIEW, '1 right', null);
    expect(clickedAt(scene, { x: 110, y: 570 })).toEqual({ kind: 'disc', lineId: 1 });
    expect(clickedAt(scene, { x: 101, y: 300 })).toEqual({ kind: 'route', routeKey: '1 right', lineId: 1 });
    expect(clickedAt(scene, { x: 96, y: 300 })).toEqual({ kind: 'route', routeKey: '1 left', lineId: 1 });
    expect(clickedAt(scene, { x: 130, y: 300 })).toBeNull();
    expect(scene.traits.map(({ routeKey, isFaded }) => [routeKey, isFaded])).toEqual([
      ['1 left', true],
      ['1 right', false],
    ]);
  });

  it('draw a disc at the scale of the view, but never larger than at the other steps, and scale the traits', () => {
    const drawing = { traits: [], pitchLabels: [], paths: [], discs: [], anchors: [], commentedPoints: [], sizes: SIZES };
    const close = routesSceneOf(drawing, { ...INITIAL_VIEW, scale: 4 }, null, null);
    const far = routesSceneOf(drawing, { ...INITIAL_VIEW, scale: 0.25 }, null, null);
    expect(close.discSizes).toEqual(discSizesAround(DISC_RADIUS));
    expect(far.discSizes.centreRadius).toBe(SIZES.centreRadius / 4);
    expect([close.traitWidths.traitWidth, far.traitWidths.traitWidth]).toEqual([4 * SIZES.traitWidth, SIZES.traitWidth / 4]);
  });

  it('draw the starts of the traits in under their disc when they grow wider than it, but not those of a pitch from an anchor', () => {
    const traits = [-7.3, 0, 7.3].map((offset, index) => ({
      route: route(`1 ${index}`, 1),
      places: [{ x: 100 + offset, y: 560 }, { x: 100 + offset, y: 200 }],
      isTopRope: false,
    }));
    const fromAnchor = { route: route('1 above', 1, false), places: [{ x: 120, y: 200 }, { x: 120, y: 100 }], isTopRope: false };
    const discs = [{ lineId: 1, number: 1, centre: { x: 100, y: 560 }, routes: [['#d22027'], ['#d22027'], ['#d22027']], comment: null }];
    const drawing = { traits: [...traits, fromAnchor], pitchLabels: [], paths: [], discs, anchors: [], commentedPoints: [], sizes: SIZES };
    const whole = routesSceneOf(drawing, INITIAL_VIEW, null, null);
    expect(whole.traits.map(({ places }) => places[0])).toEqual([...traits, fromAnchor].map(({ places }) => places[0]));
    const close = routesSceneOf(drawing, { ...INITIAL_VIEW, scale: 4 }, null, null);
    const reach = close.discSizes.discRadius - close.traitWidths.edgeWidth / 2;
    const starts = close.traits.slice(0, traits.length).map(({ places }) => places[0]!.x - 400);
    expect(starts[0]).toBeCloseTo(-reach);
    expect(starts[1]).toBeCloseTo(0);
    expect(starts[2]).toBeCloseTo(reach);
    expect(close.traits.slice(0, traits.length).map(({ places }) => places[1]!.x - 400)).toEqual([-29.2, 0, 29.2].map((offset) => expect.closeTo(offset)));
    expect(close.traits.at(-1)!.places[0]).toEqual({ x: 480, y: 800 });
  });
});
