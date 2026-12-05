import { clamp, type Point, type Rectangle, type Size } from '../engine/geometry';

/** Where the image is in the view: screen position = offset + scale × position in the image. */
export interface View {
  /** Screen pixels per image pixel. */
  scale: number;
  offsetX: number;
  offsetY: number;
}

/** Below this distance between pressing and letting go, in screen pixels, the pointer clicked: it did not drag. */
export const CLICK_DISTANCE = 4;

/** The view before it is fitted to the size of the window, once known. */
export const INITIAL_VIEW: View = { scale: 1, offsetX: 0, offsetY: 0 };

/** Zoom limits, in screen pixels per image pixel. */
const MIN_SCALE = 0.01;
const MAX_SCALE = 8;
/** Free space kept around the image when it is fitted in the view, in screen pixels. */
const FIT_MARGIN = 24;
/** Zoom factor for one notch of a mouse wheel. */
const ZOOM_PER_NOTCH = 1.15;
/** What one notch of a mouse wheel scrolls, in pixels; a touchpad sends small parts of it. */
export const PIXELS_PER_NOTCH = 100;
/** Firefox counts a notch as 3 lines. */
const LINES_PER_NOTCH = 3;
/** The units of a wheel event (WheelEvent.deltaMode), other than pixels. */
const DELTA_IN_LINES = 1;
const DELTA_IN_PAGES = 2;

/** The view that shows the whole content, centred. */
export function fitView(content: Rectangle, viewport: Size): View {
  const scale = clamp(
    Math.min((viewport.width - 2 * FIT_MARGIN) / content.width, (viewport.height - 2 * FIT_MARGIN) / content.height),
    MIN_SCALE,
    MAX_SCALE,
  );
  return {
    scale,
    offsetX: viewport.width / 2 - scale * (content.left + content.width / 2),
    offsetY: viewport.height / 2 - scale * (content.top + content.height / 2),
  };
}

export function toScreen(view: View, imagePoint: Point): Point {
  return { x: view.offsetX + view.scale * imagePoint.x, y: view.offsetY + view.scale * imagePoint.y };
}

export function toImage(view: View, screenPoint: Point): Point {
  return { x: (screenPoint.x - view.offsetX) / view.scale, y: (screenPoint.y - view.offsetY) / view.scale };
}

export function rectangleToScreen(view: View, rectangle: Rectangle): Rectangle {
  const topLeft = toScreen(view, { x: rectangle.left, y: rectangle.top });
  return { left: topLeft.x, top: topLeft.y, width: rectangle.width * view.scale, height: rectangle.height * view.scale };
}

/**
 * The view centred on a place of the image, zoomed in until a square of the given side around it
 * fills the smaller side of the view; a view closer already keeps its zoom.
 */
export function viewAround(view: View, place: Point, side: number, viewport: Size): View {
  const scale = clamp(Math.max(view.scale, Math.min(viewport.width, viewport.height) / side), MIN_SCALE, MAX_SCALE);
  return { scale, offsetX: viewport.width / 2 - scale * place.x, offsetY: viewport.height / 2 - scale * place.y };
}

/** Zooms by a factor, keeping the point under the cursor where it is. */
export function zoomAt(view: View, screenPoint: Point, factor: number): View {
  const imagePoint = toImage(view, screenPoint);
  const scale = clamp(view.scale * factor, MIN_SCALE, MAX_SCALE);
  return { scale, offsetX: screenPoint.x - scale * imagePoint.x, offsetY: screenPoint.y - scale * imagePoint.y };
}

/**
 * The zoom factor for a turn of the wheel or a pinch of the touchpad, in proportion to it: a mouse
 * sends a few large turns, a touchpad many small ones. Turning the wheel down zooms out.
 */
export function wheelZoomFactor(deltaY: number, deltaMode: number, pageHeight: number): number {
  return ZOOM_PER_NOTCH ** (-wheelPixels(deltaY, deltaMode, pageHeight) / PIXELS_PER_NOTCH);
}

/** How far a turn of the wheel scrolls, in pixels, whatever the unit of the event. */
export function wheelPixels(deltaY: number, deltaMode: number, pageHeight: number): number {
  const pixelsPerUnit =
    deltaMode === DELTA_IN_LINES ? PIXELS_PER_NOTCH / LINES_PER_NOTCH : deltaMode === DELTA_IN_PAGES ? pageHeight : 1;
  return deltaY * pixelsPerUnit;
}

export function panBy(view: View, dx: number, dy: number): View {
  return { ...view, offsetX: view.offsetX + dx, offsetY: view.offsetY + dy };
}
