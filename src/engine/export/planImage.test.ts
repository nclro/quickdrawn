import { describe, expect, it } from 'vitest';
import { fitsWebp, WEBP_LONGEST_SIDE } from './planImage';

describe('fitsWebp', () => {
  it('takes an image up to the longest side of WebP, on each side', () => {
    expect(fitsWebp({ width: WEBP_LONGEST_SIDE, height: WEBP_LONGEST_SIDE })).toBe(true);
    expect(fitsWebp({ width: WEBP_LONGEST_SIDE + 1, height: 1000 })).toBe(false);
    expect(fitsWebp({ width: 1000, height: WEBP_LONGEST_SIDE + 1 })).toBe(false);
  });
});
