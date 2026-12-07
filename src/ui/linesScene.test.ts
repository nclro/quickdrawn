import { describe, expect, it } from 'vitest';
import { withAnchorAdded, withLineComment, withPointComment, withPointInserted } from '../engine/lines/corrections';
import { column, discsOf, FRAMED, IMAGE, idAt, lineNumbered, multiPitchWall, threeLines, topRopeThrough, twoLinesAndTopRope, withDetourUp200 } from '../engine/lines/testWalls';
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

  it('draws a line up the points of another on the side where it stands: line 2 goes up line 1 on its right', () => {
    const wall = multiPitchWall();
    const scene = sceneOf(wall, uprightPoints(wall.points, FRAMED), discsOf(wall), INITIAL_VIEW, FRAMED, null);
    const [below, above] = [idAt(wall, 100, 320), idAt(wall, 100, 260)];
    const acrossOf = (number: number) =>
      scene.segments.find((segment) => segment.lineId === lineNumbered(wall, number).id && segment.below === below && segment.above === above)!.start.x -
      (100 - IMAGE.width / 2);
    expect([acrossOf(1), acrossOf(2)]).toEqual([0, 7]);
  });

  it('writes the names of the pitches beside them, as at the step of the routes: past a line drawn beside the points, fading with their lines', () => {
    const wall = multiPitchWall();
    const scene = sceneOf(wall, uprightPoints(wall.points, FRAMED), discsOf(wall), INITIAL_VIEW, FRAMED, lineNumbered(wall, 3).id);
    expect(scene.pitchNames.map(({ text, emphasis }) => [text, emphasis])).toEqual([
      ['1.1', 'faded'],
      ['1.2, 2.2', 'faded'],
      ['2.1', 'faded'],
      ['3.1', 'highlighted'],
      ['3.2', 'highlighted'],
      ['3b.2', 'highlighted'],
    ]);
    const [alone, shared] = scene.pitchNames.map(({ at }) => at.x - (100 - IMAGE.width / 2));
    // The name is 4 pixels right of the frames of the quickdraws, 10 wide, or of line 2, drawn 7 right of the points of line 1, 3 wide with an edge of 1.
    expect([alone, shared]).toEqual([5 + 4, 7 + 1.5 + 1 + 4]);
  });

  it('writes the name of every anchor beside it, that of the top of a line too', () => {
    const wall = multiPitchWall();
    const scene = sceneOf(wall, uprightPoints(wall.points, FRAMED), discsOf(wall), INITIAL_VIEW, FRAMED, null);
    expect(scene.points.filter(({ kind }) => kind === 'anchor').map(({ name }) => name).sort()).toEqual(['1', '1-1', '3', '3-1', '3b']);
  });

  it('draws a waypoint at the same size on the screen at every zoom, and answers a click on it', () => {
    const wall = tracedWall([...column(100), ...column(200)], FRAMED);
    const onSegment = { below: idAt(wall, 200, 440), above: idAt(wall, 200, 380) };
    const added = withPointInserted(wall, 'waypoint', { x: 215, y: 410 }, FRAMED, onSegment);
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
