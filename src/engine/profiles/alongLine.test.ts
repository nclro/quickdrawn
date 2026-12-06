import { describe, expect, it } from 'vitest';
import type { Line } from '../lines/wall';
import { stretchesBetween, stretchesOfLine, stretchesReachable, stretchOfPlace } from './alongLine';
import { stretchKey, type LineDisc } from './stretches';

/** A line up the points 1 to 5, with a branch from 3 up to 7 and 8. */
const LINE: Line = { id: 1, number: 1, paths: [[1, 2, 3, 4, 5], [1, 2, 3, 7, 8]], discPlace: null };

/** The stretch up to a point, from the one given, or from the disc. */
function up(below: number | LineDisc, top: number): string {
  return stretchKey({ below, top });
}

const [DISC_1, S2, S3, S4, S5, S7, S8] = [up({ discOf: LINE.id }, 1), up(1, 2), up(2, 3), up(3, 4), up(4, 5), up(3, 7), up(7, 8)];
const ALL = new Set([DISC_1, S2, S3, S4, S5, S7, S8]);

describe('the stretches along a line', () => {
  it('go from a stretch up or down to the one reached, both included', () => {
    expect(stretchesBetween(LINE, ALL, { kind: 'stretch', key: S2 }, S4)).toEqual([S2, S3, S4]);
    expect(stretchesBetween(LINE, ALL, { kind: 'stretch', key: S4 }, S2)).toEqual([S2, S3, S4]);
    expect(stretchesBetween(LINE, ALL, { kind: 'stretch', key: S3 }, S3)).toEqual([S3]);
  });

  it('go from a point up or down, starting with the stretch on the side reached', () => {
    expect(stretchesBetween(LINE, ALL, { kind: 'point', pointId: 3 }, S5)).toEqual([S4, S5]);
    expect(stretchesBetween(LINE, ALL, { kind: 'point', pointId: 3 }, S2)).toEqual([S2, S3]);
    expect(stretchesBetween(LINE, ALL, { kind: 'point', pointId: 3 }, S3)).toEqual([S3]);
  });

  it('follow the branch of the stretch reached, down to the disc', () => {
    expect(stretchesBetween(LINE, ALL, { kind: 'stretch', key: DISC_1 }, S8)).toEqual([DISC_1, S2, S3, S7, S8]);
    expect(stretchesBetween(LINE, ALL, { kind: 'stretch', key: S8 }, S2)).toEqual([S2, S3, S7, S8]);
    expect(stretchesBetween(LINE, ALL, { kind: 'point', pointId: 1 }, DISC_1)).toEqual([DISC_1]);
  });

  it('reach only the paths through their place, and leave out stretches that are not there', () => {
    expect(stretchesReachable(LINE, ALL, { kind: 'stretch', key: S7 })).toEqual([DISC_1, S2, S3, S7, S8]);
    expect(stretchesBetween(LINE, ALL, { kind: 'stretch', key: S7 }, S5)).toEqual([]);
    const withoutDisc = new Set([S2, S3, S4, S5, S7, S8]);
    expect(stretchesBetween(LINE, withoutDisc, { kind: 'point', pointId: 2 }, DISC_1)).toEqual([S2]);
  });

  it('are all those of the paths of the line, for the whole line', () => {
    expect(stretchesOfLine(LINE, ALL)).toEqual([DISC_1, S2, S3, S4, S5, S7, S8]);
    expect(stretchesOfLine(LINE, new Set([S2, S7]))).toEqual([S2, S7]);
  });

  it('stand alone for the stretch of their place', () => {
    expect(stretchOfPlace(LINE, ALL, { kind: 'stretch', key: S3 })).toBe(S3);
    expect(stretchOfPlace(LINE, ALL, { kind: 'point', pointId: 4 })).toBe(S4);
    expect(stretchOfPlace(LINE, ALL, { kind: 'point', pointId: 7 })).toBe(S7);
    expect(stretchOfPlace(LINE, new Set([S2]), { kind: 'point', pointId: 4 })).toBeNull();
  });
});
