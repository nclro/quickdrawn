import { clamp, type Point, type Rectangle, type Size } from '../engine/geometry';

/** Between what is laid over the image and what it is about, in screen pixels. */
const GAP = 6;

/**
 * Where a box laid over the image goes, by its top left corner, in pixels of the canvas: beside what
 * it is about, on the side wanted, or on the other one when there is no room there; lined up with
 * its left, and always inside the canvas.
 */
export function placeBeside(about: Rectangle, size: Size, canvasSize: Size, side: 'below' | 'above'): Point {
  const below = about.top + about.height + GAP;
  const above = about.top - GAP - size.height;
  const top = side === 'below' ? (below + size.height <= canvasSize.height ? below : above) : above >= 0 ? above : below;
  return {
    x: clamp(about.left, 0, Math.max(0, canvasSize.width - size.width)),
    y: clamp(top, 0, Math.max(0, canvasSize.height - size.height)),
  };
}
