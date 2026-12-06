import { describe, expect, it } from 'vitest';
import { colourOfAngle } from './profilesScene';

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
