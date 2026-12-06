import { describe, expect, it } from 'vitest';
import { mixedColour, type Rgb } from './colourMixing';

const BLACK: Rgb = [0, 0, 0];
const WHITE: Rgb = [255, 255, 255];
const GREEN: Rgb = [0x43, 0xa0, 0x47];
const ORANGE: Rgb = [0xfb, 0x8c, 0x00];

describe('the mix of two colours', () => {
  it('starts on the first colour and ends on the second', () => {
    expect(mixedColour(GREEN, ORANGE, 0)).toEqual(GREEN);
    expect(mixedColour(GREEN, ORANGE, 1)).toEqual(ORANGE);
  });

  it('goes halfway as the eye sees it: the grey between black and white is darker than their mean', () => {
    expect(mixedColour(BLACK, WHITE, 0.5)).toEqual([99, 99, 99]);
  });
});
