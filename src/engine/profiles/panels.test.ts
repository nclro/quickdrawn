import { describe, expect, it } from 'vitest';
import { panelAt, panelMap, panelsOfStretches, type PanelImage } from './panels';
import { stretchKey, type Stretch } from './stretches';

type Colour = [number, number, number];

const LIGHT: Colour = [238, 232, 218];
const BROWN: Colour = [167, 129, 92];
const DARK: Colour = [40, 40, 40];
const WIDTH = 60;
const HEIGHT = 40;
/** Large enough for a panel to be a square of 10 pixels: a panel holds half of it at least. */
const SPACING = 10;

/** An image of a plan: a colour for each pixel, from its place. */
function planImage(colourAt: (x: number, y: number) => Colour): PanelImage {
  const rgba = new Uint8ClampedArray(WIDTH * HEIGHT * 4);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) rgba.set([...colourAt(x, y), 255], (y * WIDTH + x) * 4);
  }
  return { rgba, width: WIDTH, height: HEIGHT, origin: { x: 0, y: 0 }, scale: 1 };
}

/** Holes in rows, every 6 pixels, as on the panels of a plan. */
function isHole(x: number, y: number): boolean {
  return x % 6 === 3 && y % 6 === 3;
}

/** The point that all the stretches of these tests start from: each is known by its top point alone. */
const BOTTOM = 0;

function stretch(top: number, fromX: number, fromY: number, toX: number, toY: number): Stretch {
  return { key: keyOf(top), below: BOTTOM, top, lineId: 1, from: { x: fromX, y: fromY }, to: { x: toX, y: toY } };
}

function keyOf(top: number): string {
  return stretchKey({ below: BOTTOM, top });
}

describe('panels', () => {
  it('tells two panels of different shades apart, through their holes and the edge between them', () => {
    const map = panelMap(planImage((x, y) => (x === 30 || isHole(x, y) ? DARK : x < 30 ? LIGHT : BROWN)));
    const panels = panelsOfStretches(map, [stretch(1, 10, 35, 10, 5), stretch(2, 20, 35, 20, 5), stretch(3, 45, 35, 45, 5)], SPACING);
    expect(panels.get(keyOf(1))).not.toBeNull();
    expect(panels.get(keyOf(1))).toBe(panels.get(keyOf(2)));
    expect(panels.get(keyOf(3))).not.toBeNull();
    expect(panels.get(keyOf(3))).not.toBe(panels.get(keyOf(1)));
  });

  it('makes one panel of two of the same shade that only an edge parts', () => {
    const map = panelMap(planImage((x) => (x === 30 ? DARK : LIGHT)));
    const panels = panelsOfStretches(map, [stretch(1, 10, 35, 10, 5), stretch(2, 50, 35, 50, 5)], SPACING);
    expect(panels.get(keyOf(1))).toBe(panels.get(keyOf(2)));
  });

  it('puts a stretch across two panels on the one that covers most of it', () => {
    const map = panelMap(planImage((x) => (x < 30 ? LIGHT : BROWN)));
    const panels = panelsOfStretches(map, [stretch(1, 25, 20, 55, 20), stretch(2, 50, 35, 50, 5)], SPACING);
    expect(panels.get(keyOf(1))).toBe(panels.get(keyOf(2)));
  });

  it('puts a stretch on no panel when it lies on a speck, too small for a panel', () => {
    const isSpeck = (x: number, y: number) => x >= 10 && x < 15 && y >= 10 && y < 15;
    const map = panelMap(planImage((x, y) => (isSpeck(x, y) ? BROWN : LIGHT)));
    expect(panelsOfStretches(map, [stretch(1, 12, 14, 12, 10)], SPACING).get(keyOf(1))).toBeNull();
  });

  it('find the panel at a place, none on a speck or outside the image', () => {
    const isSpeck = (x: number, y: number) => x >= 10 && x < 15 && y >= 10 && y < 15;
    const map = panelMap(planImage((x, y) => (x === 30 || isHole(x, y) ? DARK : isSpeck(x, y) ? BROWN : x < 30 ? LIGHT : BROWN)));
    const panels = panelsOfStretches(map, [stretch(1, 20, 35, 20, 25), stretch(2, 45, 35, 45, 5)], SPACING);
    expect(panelAt(map, { x: 22, y: 30 }, SPACING)).toBe(panels.get(keyOf(1)));
    expect(panelAt(map, { x: 50, y: 20 }, SPACING)).toBe(panels.get(keyOf(2)));
    expect(panelAt(map, { x: 12, y: 12 }, SPACING)).toBeNull();
    expect(panelAt(map, { x: -5, y: 12 }, SPACING)).toBeNull();
  });
});
