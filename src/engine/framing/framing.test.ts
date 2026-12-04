import { describe, expect, it } from 'vitest';
import { degreesToRadians, type Rectangle, type Size } from '../geometry';
import {
  cropPartAt,
  croppableArea,
  fromUprightBox,
  initialFraming,
  isInCrop,
  keepAll,
  MAX_STRAIGHTENING,
  MIN_CROP_SIDE,
  moveCrop,
  resizeCrop,
  straighten,
  toUprightBox,
  turnQuarter,
  uprightBounds,
} from './framing';

const IMAGE = { width: 400, height: 200 };
const LEFT_QUARTER = { left: -200, top: -100, width: 100, height: 200 };

describe('framing', () => {
  it('starts with the whole image, measured from its centre', () => {
    expect(initialFraming(IMAGE).crop).toEqual({ left: -200, top: -100, width: 400, height: 200 });
  });

  it('measures the image turned upside down exactly, to the pixel', () => {
    const image = { width: 1700, height: 1203 };
    const upsideDown = turnQuarter(turnQuarter(initialFraming(image), 1), 1);
    expect(keepAll(upsideDown, image).crop).toEqual({ left: -850, top: -601.5, width: 1700, height: 1203 });
  });

  it('turns a box with the image, its size by quarter turns only, and back', () => {
    const framing = straighten(turnQuarter(initialFraming(IMAGE), 1), 3, IMAGE);
    const box = { centre: { x: 120, y: 40 }, size: { width: 10, height: 26 } };
    const upright = toUprightBox(box, framing, IMAGE);
    expect(upright).toMatchObject({ width: 26, height: 10 });
    const back = fromUprightBox(upright, framing, IMAGE);
    expect(back.size).toEqual(box.size);
    expect(back.centre.x).toBeCloseTo(box.centre.x);
    expect(back.centre.y).toBeCloseTo(box.centre.y);
  });

  it('tells which points of the image the crop keeps', () => {
    const framing = { ...initialFraming(IMAGE), crop: LEFT_QUARTER };
    expect(isInCrop({ x: 50, y: 150 }, framing, IMAGE)).toBe(true);
    expect(isInCrop({ x: 150, y: 150 }, framing, IMAGE)).toBe(false);
  });

  it('measures the turned image', () => {
    expect(uprightBounds(IMAGE, 90)).toMatchObject({ width: expect.closeTo(200), height: expect.closeTo(400) });
    const bounds = uprightBounds({ width: 100, height: 100 }, 45);
    expect(bounds.width).toBeCloseTo(100 * Math.SQRT2);
  });

  it('keeps for cropping only what the turned image fills, as large as it can be', () => {
    expectRectangle(croppableArea(IMAGE, 90), { left: -100, top: -200, width: 200, height: 400 });
    // From 15° on, the area of this image is limited by its short side alone.
    for (const degrees of [MAX_STRAIGHTENING, -3, 45, 93, 180 + MAX_STRAIGHTENING]) {
      const area = croppableArea(IMAGE, degrees);
      expect(cornersInsideImage(area, IMAGE, degrees)).toBe(true);
      // A little larger, it would reach outside the image.
      const larger = { left: area.left - 1, top: area.top - 1, width: area.width + 2, height: area.height + 2 };
      expect(cornersInsideImage(larger, IMAGE, degrees)).toBe(false);
    }
  });

  it('turns the crop with the image, so that it keeps the same part of the wall', () => {
    const framing = { ...initialFraming(IMAGE), crop: LEFT_QUARTER };
    // The left quarter of the image is at the top once the image is turned clockwise.
    const turned = turnQuarter(framing, 1);
    expect(turned.quarterTurns).toBe(1);
    expectRectangle(turned.crop, { left: -100, top: -200, width: 200, height: 100 });
    // Four quarter turns, or one each way, give back the same crop.
    const fourTimes = [1, 2, 3, 4].reduce((current) => turnQuarter(current, 1), framing);
    expectRectangle(fourTimes.crop, framing.crop);
    expect(fourTimes.quarterTurns).toBe(0);
    expectRectangle(turnQuarter(turned, -1).crop, framing.crop);
  });

  it('keeps the straightening within its limits, and cuts the crop to what the image fills', () => {
    const framing = straighten(initialFraming(IMAGE), 25, IMAGE);
    expect(framing.straightening).toBe(MAX_STRAIGHTENING);
    expectRectangle(framing.crop, croppableArea(IMAGE, MAX_STRAIGHTENING));
    const smallCrop = { ...framing, crop: { left: -20, top: -10, width: 40, height: 20 } };
    expectRectangle(keepAll(smallCrop, IMAGE).crop, croppableArea(IMAGE, MAX_STRAIGHTENING));
  });

  it('moves the whole crop as far as the image allows', () => {
    const framing = { ...initialFraming(IMAGE), crop: LEFT_QUARTER };
    expect(moveCrop(framing, 30, 5, IMAGE).crop).toEqual({ ...LEFT_QUARTER, left: -170 });
    expect(moveCrop(framing, -30, 0, IMAGE).crop).toEqual(LEFT_QUARTER);
    expect(moveCrop(framing, 500, 0, IMAGE).crop).toEqual({ ...LEFT_QUARTER, left: 100 });
  });

  it('moves only the dragged sides, each stopped by the image and by the opposite side', () => {
    const framing = { ...initialFraming(IMAGE), crop: { left: -100, top: -50, width: 100, height: 50 } };
    expect(resizeCrop(framing, ['right', 'bottom'], 10, 5, IMAGE).crop).toEqual({ left: -100, top: -50, width: 110, height: 55 });
    // Dragged out of the image, the left side stops at its edge; the right side stays.
    expect(resizeCrop(framing, ['left'], -150, 0, IMAGE).crop).toEqual({ left: -200, top: -50, width: 200, height: 50 });
    // Dragged past the right side, it stops short of it; the right side stays.
    expect(resizeCrop(framing, ['left'], 130, 0, IMAGE).crop).toEqual({ left: -MIN_CROP_SIDE, top: -50, width: MIN_CROP_SIDE, height: 50 });
  });

  it('finds the part of the crop at a point: the nearer side on each axis, its inside or outside', () => {
    const crop = { left: 0, top: 0, width: 100, height: 50 };
    const reach = 8;
    expect(cropPartAt(crop, { x: 3, y: 25 }, reach)).toEqual(['left']);
    expect(cropPartAt(crop, { x: 104, y: 55 }, reach)).toEqual(['right', 'bottom']);
    expect(cropPartAt(crop, { x: 50, y: 25 }, reach)).toBe('inside');
    expect(cropPartAt(crop, { x: 50, y: 70 }, reach)).toBe('outside');
    // On a crop narrower than twice the reach, both sides are in reach: only the nearer is taken.
    const narrow = { left: 0, top: 0, width: 10, height: 50 };
    expect(cropPartAt(narrow, { x: 7, y: 25 }, reach)).toEqual(['right']);
  });
});

/** Whether the corners of a rectangle of the upright image fall inside the image, once turned back. */
function cornersInsideImage(rectangle: Rectangle, image: Size, degrees: number): boolean {
  const radians = degreesToRadians(-degrees);
  const tolerance = 1e-6;
  return [rectangle.left, rectangle.left + rectangle.width].every((x) =>
    [rectangle.top, rectangle.top + rectangle.height].every((y) => {
      const imageX = x * Math.cos(radians) - y * Math.sin(radians);
      const imageY = x * Math.sin(radians) + y * Math.cos(radians);
      return Math.abs(imageX) <= image.width / 2 + tolerance && Math.abs(imageY) <= image.height / 2 + tolerance;
    }),
  );
}

function expectRectangle(actual: Rectangle, expected: Rectangle) {
  expect(actual.left).toBeCloseTo(expected.left);
  expect(actual.top).toBeCloseTo(expected.top);
  expect(actual.width).toBeCloseTo(expected.width);
  expect(actual.height).toBeCloseTo(expected.height);
}
