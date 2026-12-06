import { describe, expect, it } from 'vitest';
import type { RouteSizes } from '../engine/routes/sideBySide';
import type { PlacedRoute } from '../engine/routes/wallRoutes';
import { clickedAt, routesSceneOf } from './routesScene';
import { INITIAL_VIEW } from './viewTransform';

const SIZES: RouteSizes = { discRadius: 19, centreRadius: 12.5, discEdge: 1.5, numberSize: 16, traitSpacing: 5.5, traitWidth: 4.5, edgeWidth: 6.3 };

function route(key: string, lineId: number): PlacedRoute {
  const written = { line: lineId, anchor: null, colours: ['#d22027'] as [string], grade: null, name: null, setter: null, date: null, instructions: [], fileLine: 1 };
  return { key, written, colours: [{ name: 'rouge', hex: '#d22027' }], lineId, path: [] };
}

describe('the scene of the routes', () => {
  it('gives a click to a disc first, else to the nearest trait, and fades the routes other than the one chosen', () => {
    const traits = [
      { route: route('1 left', 1), places: [{ x: 97, y: 500 }, { x: 97, y: 200 }] },
      { route: route('1 right', 1), places: [{ x: 103, y: 500 }, { x: 103, y: 200 }] },
    ];
    const discs = [{ lineId: 1, number: 1, centre: { x: 100, y: 560 }, routes: [['#d22027'], ['#d22027']] }];
    const scene = routesSceneOf({ traits, paths: [], discs, anchors: [], topRopeLines: new Set(), sizes: SIZES }, INITIAL_VIEW, '1 right', null);
    expect(clickedAt(scene, { x: 110, y: 570 })).toEqual({ kind: 'disc', lineId: 1 });
    expect(clickedAt(scene, { x: 101, y: 300 })).toEqual({ kind: 'route', routeKey: '1 right', lineId: 1 });
    expect(clickedAt(scene, { x: 96, y: 300 })).toEqual({ kind: 'route', routeKey: '1 left', lineId: 1 });
    expect(clickedAt(scene, { x: 130, y: 300 })).toBeNull();
    expect(scene.traits.map(({ routeKey, isFaded }) => [routeKey, isFaded])).toEqual([
      ['1 left', true],
      ['1 right', false],
    ]);
  });
});
