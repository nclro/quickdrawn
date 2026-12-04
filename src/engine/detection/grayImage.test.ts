import { describe, expect, it } from 'vitest';
import { grayFromRgba, shrunk } from './grayImage';

describe('gray image', () => {
  it('sees what is transparent on white', () => {
    const blackOpaque = [0, 0, 0, 255];
    const blackTransparent = [0, 0, 0, 0];
    const blackHalfTransparent = [0, 0, 0, 128];
    const rgba = Uint8Array.from([...blackOpaque, ...blackTransparent, ...blackHalfTransparent]);
    const { pixels } = grayFromRgba(rgba, 3, 1);
    expect(pixels[0]).toBe(0);
    expect(pixels[1]).toBe(255);
    expect(pixels[2]).toBeCloseTo(255 * (1 - 128 / 255));
  });

  it('is made smaller by taking the mean of the pixels each new pixel covers', () => {
    const image = { width: 4, height: 2, pixels: Float32Array.from([0, 100, 200, 200, 100, 0, 200, 200]) };
    expect([...shrunk(image, 0.5, 2, 1).pixels]).toEqual([50, 200]);
    // At two thirds, a new pixel covers one pixel and a half.
    const row = { width: 3, height: 1, pixels: Float32Array.from([30, 60, 90]) };
    expect([...shrunk(row, 2 / 3, 2, 1).pixels]).toEqual([40, 80]);
  });
});
