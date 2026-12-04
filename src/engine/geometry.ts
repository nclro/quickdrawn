/** A position, in pixels. */
export interface Point {
  x: number;
  y: number;
}

/** A size, in pixels. */
export interface Size {
  width: number;
  height: number;
}

/** A rectangle with sides parallel to the axes, in pixels. */
export interface Rectangle {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function degreesToRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function sameRectangle(first: Rectangle, second: Rectangle): boolean {
  return (
    first.left === second.left &&
    first.top === second.top &&
    first.width === second.width &&
    first.height === second.height
  );
}
