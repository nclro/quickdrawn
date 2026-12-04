import { describe, expect, it } from 'vitest';
import { initialFraming, straighten, turnQuarter } from '../framing/framing';
import type { Example } from './detection';
import { detectedPoint, exampleBoxes, pointFromUprightBox, workingArea } from './workingArea';

const IMAGE = { width: 400, height: 201 };
const example = (width: number, height: number): Example => ({
  kind: 'quickdraw',
  centre: { x: 100, y: 50 },
  size: { width, height },
});

describe('working area', () => {
  it('is the crop, at the size of the image, on its pixels, while the examples are small', () => {
    const area = workingArea([example(10, 26)], initialFraming(IMAGE), IMAGE);
    expect(area).toEqual({ origin: { x: -200, y: -100.5 }, cropWidth: 400, cropHeight: 201, scale: 1, width: 400, height: 201 });
    expect(exampleBoxes([example(10, 26)], area, initialFraming(IMAGE), IMAGE)).toEqual([
      { kind: 'quickdraw', box: { left: 95, top: 37, width: 10, height: 26 } },
    ]);
  });

  it('is made smaller when the examples are large, so that the smallest keeps a few pixels across', () => {
    const area = workingArea([example(48, 100), example(24, 60)], initialFraming(IMAGE), IMAGE);
    expect(area.scale).toBe(0.5);
    expect(area.width).toBe(200);
  });

  it('keeps every pixel of the crop once the image is turned upside down', () => {
    const image = { width: 1700, height: 1203 };
    const framing = turnQuarter(turnQuarter(initialFraming(image), 1), 1);
    const area = workingArea([example(10, 26)], framing, image);
    expect([area.cropWidth, area.cropHeight]).toEqual([1700, 1203]);
  });

  it('gives back the boxes of the image as opened, to a pixel of the area, whatever the framing', () => {
    const framing = straighten(turnQuarter(initialFraming(IMAGE), 1), 4, IMAGE);
    const area = workingArea([example(20, 52)], framing, IMAGE);
    const [box] = exampleBoxes([example(20, 52)], area, framing, IMAGE);
    const back = detectedPoint({ ...box!, similarity: 1 }, area, framing, IMAGE);
    const pixelOfArea = 1 / area.scale;
    expect(Math.abs(back.centre.x - 100)).toBeLessThan(pixelOfArea);
    expect(Math.abs(back.centre.y - 50)).toBeLessThan(pixelOfArea);
  });

  it('takes a box drawn over the upright image as a point, cut to the crop, unless too little is left', () => {
    const framing = turnQuarter(initialFraming(IMAGE), 1);
    const drawn = { left: -20, top: -5, width: 26, height: 10 };
    expect(pointFromUprightBox('anchor', drawn, framing, IMAGE)).toMatchObject({ kind: 'anchor', size: { width: 10, height: 26 } });
    expect(pointFromUprightBox('anchor', { ...drawn, width: 2 }, framing, IMAGE)).toBeNull();
    const acrossTheEdge = { ...framing, crop: { left: -10, top: -200, width: 100, height: 400 } };
    expect(pointFromUprightBox('anchor', drawn, acrossTheEdge, IMAGE)).toMatchObject({ size: { width: 10, height: 16 } });
    const outOfCrop = { ...framing, crop: { left: 50, top: -200, width: 50, height: 400 } };
    expect(pointFromUprightBox('anchor', drawn, outOfCrop, IMAGE)).toBeNull();
  });

  it('turns the boxes with the image, and back', () => {
    const framing = turnQuarter(initialFraming(IMAGE), 1);
    const area = workingArea([example(10, 26)], framing, IMAGE);
    const [box] = exampleBoxes([example(10, 26)], area, framing, IMAGE);
    expect(box?.box).toMatchObject({ width: 26, height: 10 });
    const point = detectedPoint({ kind: 'quickdraw', box: box!.box, similarity: 1 }, area, framing, IMAGE);
    expect(point.size).toEqual({ width: 10, height: 26 });
    expect(point.centre.x).toBeCloseTo(100);
    expect(point.centre.y).toBeCloseTo(50);
  });
});
