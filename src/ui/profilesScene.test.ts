import { describe, expect, it } from 'vitest';
import type { Point } from '../engine/geometry';
import { stretchKey, type Stretch } from '../engine/profiles/stretches';
import { colourOfAngle, lineAt, profilesSceneOf, type ProfilesScene } from './profilesScene';
import { INITIAL_VIEW } from './viewTransform';

/** Where each point of the scenes of the clicks is, on the screen. */
const PLACES = new Map<number, Point>([
  [1, { x: 100, y: 500 }],
  [2, { x: 100, y: 400 }],
  [3, { x: 100, y: 300 }],
  [7, { x: 160, y: 400 }],
  [8, { x: 160, y: 300 }],
  [9, { x: 300, y: 330 }],
  [10, { x: 300, y: 260 }],
  [11, { x: 300, y: 295 }],
]);

function stretchOf(lineId: number, below: number, top: number): Stretch {
  return { key: stretchKey({ below, top }), below, top, lineId, from: PLACES.get(below)!, to: PLACES.get(top)! };
}

/**
 * Line 1, up the points 1 to 3, with a branch from its lowest point, 1, up to 7 and 8; line 3, from
 * the point 9 up to its anchor 10; and line 2, a top rope up to its anchor 11 alone, put there to be
 * clicked through: its disc lies over the branch of line 1, and its anchor over the stretch of line 3.
 */
function sceneWithTopRope(): ProfilesScene {
  const stretches = [stretchOf(1, 1, 2), stretchOf(1, 2, 3), stretchOf(1, 1, 7), stretchOf(1, 7, 8), stretchOf(3, 9, 10)];
  const anchors = [
    { box: { left: 290, top: 250, width: 20, height: 20 }, pointId: 10 },
    { box: { left: 290, top: 285, width: 20, height: 20 }, pointId: 11 },
  ];
  const discs = [
    { centre: { x: 130, y: 450 }, number: 1, lineId: 1, bottom: PLACES.get(1)!, hasStretches: true, comment: null },
    { centre: { x: 160, y: 350 }, number: 2, lineId: 2, bottom: PLACES.get(11)!, hasStretches: false, comment: null },
  ];
  return profilesSceneOf(stretches, new Map(), [], anchors, discs, new Map(), INITIAL_VIEW, null);
}

/**
 * A half degree never changes a channel by more than this, out of 255 (13 at most, from green
 * towards orange): the colours follow the angles with no jump, where green once went to orange at
 * once, 184 on the red.
 */
const MOST_CHANGE_BY_HALF_DEGREE = 15;

function channels(colour: string): number[] {
  return colour.match(/\d+/g)!.map(Number);
}

/** How light a colour is: the sum of its red, green and blue. */
function lightness(colour: string): number {
  return channels(colour).reduce((sum, channel) => sum + channel, 0);
}

describe('the colours of the profiles', () => {
  it('are green for the vertical, blue then violet for the slabs, orange, red then dark red for the overhangs', () => {
    expect(colourOfAngle(0)).toBe('rgb(67, 160, 71)');
    expect(colourOfAngle(-10)).toBe('rgb(30, 136, 229)');
    expect(colourOfAngle(-30)).toBe('rgb(74, 20, 140)');
    expect(colourOfAngle(12)).toBe('rgb(251, 140, 0)');
    expect(colourOfAngle(45)).toBe('rgb(211, 47, 47)');
    expect(colourOfAngle(90)).toBe('rgb(127, 0, 0)');
    expect(colourOfAngle(-60)).toBe(colourOfAngle(-30));
  });

  it('change little from an angle to the next, through the vertical too', () => {
    for (let angle = -40; angle < 90; angle += 0.5) {
      const [here, next] = [channels(colourOfAngle(angle)), channels(colourOfAngle(angle + 0.5))];
      const change = Math.max(...here.map((channel, index) => Math.abs(channel - next[index]!)));
      expect(change, `from ${angle}°`).toBeLessThanOrEqual(MOST_CHANGE_BY_HALF_DEGREE);
    }
  });

  it('grow deeper as the wall leans more', () => {
    expect(lightness(colourOfAngle(-20))).toBeLessThan(lightness(colourOfAngle(-10)));
    expect(lightness(colourOfAngle(40))).toBeLessThan(lightness(colourOfAngle(20)));
    expect(lightness(colourOfAngle(80))).toBeLessThan(lightness(colourOfAngle(50)));
  });
});

describe('a click at the step of the profiles', () => {
  it('finds the lowest point of a line, which is the top of no stretch, to go up any of its paths', () => {
    expect(lineAt(sceneWithTopRope(), { x: 101, y: 501 })).toEqual({ kind: 'along', lineId: 1, place: { kind: 'point', pointId: 1 } });
  });

  it('gives the whole line of the stretches up to an anchor, on its diamond', () => {
    expect(lineAt(sceneWithTopRope(), { x: 305, y: 255 })).toEqual({ kind: 'line', lineId: 3 });
  });

  it('goes through the disc and the anchor of a line with no stretch, to what is under them', () => {
    const scene = sceneWithTopRope();
    expect(lineAt(scene, { x: 160, y: 350 })).toEqual({ kind: 'along', lineId: 1, place: { kind: 'stretch', key: stretchKey({ below: 7, top: 8 }) } });
    expect(lineAt(scene, { x: 300, y: 295 })).toEqual({ kind: 'along', lineId: 3, place: { kind: 'stretch', key: stretchKey({ below: 9, top: 10 }) } });
    expect(lineAt(scene, { x: 130, y: 450 })).toEqual({ kind: 'line', lineId: 1 });
  });
});
