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

/** A rectangle given by its centre and its size, in pixels. */
export interface CentredBox {
  centre: Point;
  size: Size;
}

/** The candidate that costs the least, if any can be reached (its cost is then not null). */
export function best<Candidate>(candidates: Candidate[], costTo: (candidate: Candidate) => number | null): { candidate: Candidate; cost: number } | null {
  let found: { candidate: Candidate; cost: number } | null = null;
  for (const candidate of candidates) {
    const cost = costTo(candidate);
    if (cost !== null && (found === null || cost < found.cost)) found = { candidate, cost };
  }
  return found;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function degreesToRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function rectangleAround({ centre, size }: CentredBox): Rectangle {
  return { left: centre.x - size.width / 2, top: centre.y - size.height / 2, width: size.width, height: size.height };
}

export function centredBox({ left, top, width, height }: Rectangle): CentredBox {
  return { centre: { x: left + width / 2, y: top + height / 2 }, size: { width, height } };
}

export function rectangleFromCorners(corner: Point, oppositeCorner: Point): Rectangle {
  return {
    left: Math.min(corner.x, oppositeCorner.x),
    top: Math.min(corner.y, oppositeCorner.y),
    width: Math.abs(oppositeCorner.x - corner.x),
    height: Math.abs(oppositeCorner.y - corner.y),
  };
}

/** Whether a point is inside a rectangle, or on its edges. */
export function rectangleContains(rectangle: Rectangle, point: Point): boolean {
  return (
    point.x >= rectangle.left &&
    point.x <= rectangle.left + rectangle.width &&
    point.y >= rectangle.top &&
    point.y <= rectangle.top + rectangle.height
  );
}

/** A rectangle made larger by a margin on each side: a small shape is then easy to point at. */
export function grown({ left, top, width, height }: Rectangle, margin: number): Rectangle {
  return { left: left - margin, top: top - margin, width: width + 2 * margin, height: height + 2 * margin };
}

/** The part of a rectangle inside the bounds: of no width or no height when they do not meet. */
export function rectangleCutTo(rectangle: Rectangle, bounds: Rectangle): Rectangle {
  const left = Math.max(rectangle.left, bounds.left);
  const top = Math.max(rectangle.top, bounds.top);
  const right = Math.min(rectangle.left + rectangle.width, bounds.left + bounds.width);
  const bottom = Math.min(rectangle.top + rectangle.height, bounds.top + bounds.height);
  return { left, top, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
}

export function sameRectangle(first: Rectangle, second: Rectangle): boolean {
  return (
    first.left === second.left &&
    first.top === second.top &&
    first.width === second.width &&
    first.height === second.height
  );
}

export function distance(first: Point, second: Point): number {
  return Math.hypot(first.x - second.x, first.y - second.y);
}

/** The distance from a point to the nearest point of a segment. */
export function distanceToSegment(point: Point, start: Point, end: Point): number {
  return distance(point, nearestOnSegment(point, start, end));
}

/** The point of a segment nearest to a point. */
export function nearestOnSegment(point: Point, start: Point, end: Point): Point {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  const share = lengthSquared === 0 ? 0 : clamp(((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared, 0, 1);
  return { x: start.x + share * dx, y: start.y + share * dy };
}

/** The place halfway along a broken line, through places. */
export function middleAlong(places: Point[]): Point {
  const lengths = places.slice(1).map((place, index) => distance(places[index]!, place));
  let left = lengths.reduce((sum, length) => sum + length, 0) / 2;
  for (const [index, length] of lengths.entries()) {
    if (left <= length) {
      const [from, to] = [places[index]!, places[index + 1]!];
      const share = length === 0 ? 0 : left / length;
      return { x: from.x + share * (to.x - from.x), y: from.y + share * (to.y - from.y) };
    }
    left -= length;
  }
  return places.at(-1)!;
}
