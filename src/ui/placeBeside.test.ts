import { describe, expect, it } from 'vitest';
import { placeBeside } from './placeBeside';

const CANVAS = { width: 800, height: 600 };
const MENU = { width: 200, height: 150 };

describe('a box laid beside what it is about', () => {
  it('goes on its right, lined up with its top, which leaves a line through it in sight', () => {
    expect(placeBeside({ left: 100, top: 200, width: 20, height: 20 }, MENU, CANVAS, 'right')).toEqual({ x: 126, y: 200 });
  });

  it('goes on its left when there is no room on its right', () => {
    expect(placeBeside({ left: 700, top: 200, width: 20, height: 20 }, MENU, CANVAS, 'right')).toEqual({ x: 494, y: 200 });
  });

  it('stays inside the canvas, near its bottom', () => {
    expect(placeBeside({ left: 100, top: 560, width: 20, height: 20 }, MENU, CANVAS, 'right')).toEqual({ x: 126, y: 450 });
  });

  it('goes above, or below when there is no room above', () => {
    expect(placeBeside({ left: 100, top: 200, width: 20, height: 20 }, MENU, CANVAS, 'above')).toEqual({ x: 100, y: 44 });
    expect(placeBeside({ left: 100, top: 100, width: 20, height: 20 }, MENU, CANVAS, 'above')).toEqual({ x: 100, y: 126 });
  });
});
