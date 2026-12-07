import { describe, expect, it } from 'vitest';
import { withAnchorAdded, withLineComment, withLinePointAdded, withPointComment } from '../engine/lines/corrections';
import { column, discsOf, FRAMED, IMAGE, idAt, lineNumbered, threeLines, topRopeThrough, twoLinesAndTopRope, withDetourUp200 } from '../engine/lines/testWalls';
import { tracedWall } from '../engine/lines/trace';
import { uprightPoints } from '../engine/lines/wall';
import { sceneOf, targetAt } from './linesScene';
import { INITIAL_VIEW, toScreen, type View } from './viewTransform';

describe('the scene of the lines', () => {
  it('shows the comments of the points, on a line or alone, and of the discs, those that fade under the others', () => {
    const traced = withAnchorAdded(threeLines(), { x: 700, y: 200 }, FRAMED);
    const second = lineNumbered(traced, 2);
    const commented = withLineComment(
      withPointComment(withPointComment(traced, idAt(traced, 700, 200), 'Relais seul'), idAt(traced, 200, 440), 'Maillon usé'),
      second.id,
      'Voie école',
    );
    const scene = sceneOf(commented, uprightPoints(commented.points, FRAMED), discsOf(commented), INITIAL_VIEW, FRAMED, second.id);
    expect(scene.comments.map(({ text, opacity }) => [text, opacity])).toEqual([
      ['Relais seul', 0.5],
      ['Voie école', 1],
      ['Maillon usé', 1],
    ]);
  });

  it('draws a top-rope line dashed all along, through its waypoints', () => {
    const wall = topRopeThrough(twoLinesAndTopRope(), 3, { x: 320, y: 350 });
    const scene = sceneOf(wall, uprightPoints(wall.points, FRAMED), new Map(), INITIAL_VIEW, FRAMED, null);
    const isTopRopeOf = (number: number) => scene.segments.filter(({ lineId }) => lineId === lineNumbered(wall, number).id).map(({ isTopRope }) => isTopRope);
    expect(isTopRopeOf(3)).toEqual([true]);
    expect(new Set(isTopRopeOf(1))).toEqual(new Set([false]));
  });

  it('gives six lines side by side six colours, and the seventh the colour of the first', () => {
    const wall = tracedWall([100, 200, 300, 400, 500, 600, 700].flatMap((x) => column(x)), FRAMED);
    const scene = sceneOf(wall, uprightPoints(wall.points, FRAMED), new Map(), INITIAL_VIEW, FRAMED, null);
    const colours = [1, 2, 3, 4, 5, 6, 7].map((number) => scene.lineColours.get(lineNumbered(wall, number).id));
    expect(new Set(colours.slice(0, 6)).size).toBe(6);
    expect(colours[6]).toBe(colours[0]);
  });

  it('draws the traces between the same two points side by side: the main path on them, the detours on each side', () => {
    const detours = withDetourUp200(withDetourUp200(threeLines(), 1, 100), 3, 300);
    const scene = sceneOf(detours, uprightPoints(detours.points, FRAMED), new Map(), INITIAL_VIEW, FRAMED, null);
    const [below, above] = [idAt(detours, 200, 320), idAt(detours, 200, 260)];
    const acrossOf = (number: number) =>
      scene.segments.find((segment) => segment.lineId === lineNumbered(detours, number).id && segment.below === below && segment.above === above)!.start.x -
      (200 - IMAGE.width / 2);
    expect([acrossOf(2), acrossOf(1), acrossOf(3)]).toEqual([0, -7, 7]);
  });

  it('draws a waypoint at the same size on the screen at every zoom, and answers a click on it', () => {
    const wall = tracedWall([...column(100), ...column(200)], FRAMED);
    const onSegment = { below: idAt(wall, 200, 440), above: idAt(wall, 200, 380) };
    const added = withLinePointAdded(wall, 'waypoint', { x: 215, y: 410 }, FRAMED, onSegment);
    const id = idAt(added, 215, 410);
    const upright = uprightPoints(added.points, FRAMED);
    const zoomedIn: View = { scale: 4, offsetX: -300, offsetY: -200 };
    const [far, near] = [INITIAL_VIEW, zoomedIn].map((view) => {
      const scene = sceneOf(added, upright, new Map(), view, FRAMED, null);
      const target = targetAt(scene, toScreen(view, upright.get(id)!.at));
      return { box: scene.points.find((point) => point.id === id)!.box, target };
    });
    expect(near!.box.width).toBe(far!.box.width);
    expect(far!.target).toMatchObject({ about: 'point', point: { id, kind: 'waypoint' } });
    expect(near!.target).toMatchObject({ about: 'point', point: { id, kind: 'waypoint' } });
  });
});
