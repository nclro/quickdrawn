import { clamp, type Point, type Rectangle, type Size } from '../engine/geometry';

/** Between what is laid over the image and what it is about, in screen pixels. */
const GAP = 6;

/**
 * The side of what it is about that a box laid over the image goes on, when there is room: above,
 * or on the right, which leaves a line going up and down through it in sight.
 */
export type Side = 'above' | 'right';

/**
 * Where a box laid over the image goes, by its top left corner, in pixels of the canvas: beside what
 * it is about, on the side wanted, or on the other one when there is no room there, and always
 * inside the canvas.
 */
export function placeBeside(about: Rectangle, size: Size, canvasSize: Size, side: Side): Point {
  const place = side === 'right' ? rightOrLeft(about, size, canvasSize) : aboveOrBelow(about, size);
  return {
    x: clamp(place.x, 0, Math.max(0, canvasSize.width - size.width)),
    y: clamp(place.y, 0, Math.max(0, canvasSize.height - size.height)),
  };
}

/** On the right, lined up with its top, or on the left when there is no room there. */
function rightOrLeft(about: Rectangle, size: Size, canvasSize: Size): Point {
  const right = about.left + about.width + GAP;
  return { x: right + size.width <= canvasSize.width ? right : about.left - GAP - size.width, y: about.top };
}

/** Above, lined up with its left, or below when there is no room there. */
function aboveOrBelow(about: Rectangle, size: Size): Point {
  const above = about.top - GAP - size.height;
  return { x: about.left, y: above >= 0 ? above : about.top + about.height + GAP };
}
