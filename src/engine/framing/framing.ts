import {
  centredBox,
  clamp,
  degreesToRadians,
  rectangleAround,
  rectangleContains,
  sameRectangle,
  type CentredBox,
  type Point,
  type Rectangle,
  type Size,
} from '../geometry';

/**
 * How the wall image is turned and cut. The image itself is never changed: the framing is a
 * setting, applied when the image is shown, searched or exported.
 *
 * The crop is measured in pixels of the upright image (the image once turned), from its centre:
 * turning the image around its centre leaves the crop where it was.
 */
export interface Framing {
  /** Quarter turns clockwise, from 0 to 3: for a photo taken lying down. */
  quarterTurns: number;
  /** A small turn clockwise, in degrees, to straighten a wall taken askew. */
  straightening: number;
  /** The part of the upright image that is kept, always inside its croppable area. */
  crop: Rectangle;
}

/** The quarter turns a framing can have: none, then one, two or three clockwise. */
export const POSSIBLE_QUARTER_TURNS = [0, 1, 2, 3];
/** The straightening goes from minus this to plus this, in degrees. */
export const MAX_STRAIGHTENING = 10;
/** The crop cannot be made smaller than this, in pixels of the image: it never shrinks to nothing nor turns inside out. */
export const MIN_CROP_SIDE = 16;

/** The whole image, not turned. */
export function initialFraming(image: Size): Framing {
  return { quarterTurns: 0, straightening: 0, crop: croppableArea(image, 0) };
}

/** The total turn, in degrees clockwise. */
export function rotationDegrees(framing: Framing): number {
  return framing.quarterTurns * 90 + framing.straightening;
}

export function sameFraming(first: Framing, second: Framing): boolean {
  return (
    first.quarterTurns === second.quarterTurns &&
    first.straightening === second.straightening &&
    sameRectangle(first.crop, second.crop)
  );
}

/** A point of the image as opened (from its top left corner), in the upright image (from its centre). */
export function toUpright(point: Point, framing: Framing, image: Size): Point {
  return turnPoint({ x: point.x - image.width / 2, y: point.y - image.height / 2 }, rotationDegrees(framing));
}

/** A point of the upright image (from its centre), in the image as opened (from its top left corner). */
export function fromUpright(point: Point, framing: Framing, image: Size): Point {
  const turnedBack = turnPoint(point, -rotationDegrees(framing));
  return { x: turnedBack.x + image.width / 2, y: turnedBack.y + image.height / 2 };
}

/**
 * A size measured along the sides of the image as opened, measured along the sides of the upright
 * image, or the other way round: an odd number of quarter turns swaps them. The straightening, a
 * few degrees, is too small to matter.
 */
export function turnSize(size: Size, framing: Framing): Size {
  return framing.quarterTurns % 2 === 0 ? size : { width: size.height, height: size.width };
}

/** A box of the image as opened, in the upright image: its centre follows the whole turn, its size only the quarter turns. */
export function toUprightBox({ centre, size }: CentredBox, framing: Framing, image: Size): Rectangle {
  return rectangleAround({ centre: toUpright(centre, framing, image), size: turnSize(size, framing) });
}

/** A rectangle of the upright image, as a box of the image as opened. */
export function fromUprightBox(rectangle: Rectangle, framing: Framing, image: Size): CentredBox {
  const { centre, size } = centredBox(rectangle);
  return { centre: fromUpright(centre, framing, image), size: turnSize(size, framing) };
}

/** Whether a point of the image as opened is kept by the crop. */
export function isInCrop(point: Point, framing: Framing, image: Size): boolean {
  return rectangleContains(framing.crop, toUpright(point, framing, image));
}

/** The crop of the upright image, in whole pixels of the image: where its top left corner is, and its size. */
export interface PixelCrop {
  origin: Point;
  width: number;
  height: number;
}

/**
 * The crop, its corners put on the pixels of the image, a little inside it: drawn there, an image
 * not straightened is not blurred by a shift of half a pixel.
 */
export function pixelCrop(framing: Framing, image: Size): PixelCrop {
  const bounds = uprightBounds(image, rotationDegrees(framing));
  const { crop } = framing;
  const left = Math.ceil(crop.left - bounds.left);
  const top = Math.ceil(crop.top - bounds.top);
  return {
    origin: { x: bounds.left + left, y: bounds.top + top },
    width: Math.floor(crop.left + crop.width - bounds.left) - left,
    height: Math.floor(crop.top + crop.height - bounds.top) - top,
  };
}

/** The rectangle that holds the turned image, from its centre. */
export function uprightBounds(image: Size, degrees: number): Rectangle {
  const { cos, sin } = absoluteCosAndSin(degrees);
  return centredRectangle(image.width * cos + image.height * sin, image.width * sin + image.height * cos);
}

/**
 * The largest upright rectangle that holds nothing but the turned image, from its centre. Once the
 * image is straightened, the corners of its bounds are empty: kept, they would be searched and
 * exported, and their slanted edges taken for something on the wall.
 */
export function croppableArea(image: Size, degrees: number): Rectangle {
  const { cos, sin } = absoluteCosAndSin(degrees);
  const isWide = image.width >= image.height;
  const longSide = isWide ? image.width : image.height;
  const shortSide = isWide ? image.height : image.width;
  if (shortSide <= 2 * sin * cos * longSide) {
    // Turned a lot: the rectangle touches the two long sides of the image, its other two corners
    // meet on the line halfway between them.
    const halfShortSide = shortSide / 2;
    return isWide
      ? centredRectangle(halfShortSide / sin, halfShortSide / cos)
      : centredRectangle(halfShortSide / cos, halfShortSide / sin);
  }
  // Turned a little: the rectangle touches the four sides of the image.
  const cosOfDouble = cos * cos - sin * sin;
  return centredRectangle(
    (image.width * cos - image.height * sin) / cosOfDouble,
    (image.height * cos - image.width * sin) / cosOfDouble,
  );
}

/**
 * Turns the image by a quarter, clockwise (+1) or anticlockwise (-1). The crop turns with it: it
 * keeps the same part of the wall, and stays inside the croppable area, which turns as well.
 */
export function turnQuarter(framing: Framing, direction: 1 | -1): Framing {
  const { left, top, width, height } = framing.crop;
  // With y going down, a clockwise quarter turn sends (x, y) to (-y, x).
  const crop =
    direction === 1
      ? { left: -(top + height), top: left, width: height, height: width }
      : { left: top, top: -(left + width), width: height, height: width };
  return { ...framing, quarterTurns: (framing.quarterTurns + direction + 4) % 4, crop };
}

/** Sets the straightening, within its limits; the crop is cut to what the image still fills. */
export function straighten(framing: Framing, degrees: number, image: Size): Framing {
  const straightened = { ...framing, straightening: clamp(degrees, -MAX_STRAIGHTENING, MAX_STRAIGHTENING) };
  return { ...straightened, crop: cutCrop(framing.crop, croppableArea(image, rotationDegrees(straightened))) };
}

/** Keeps all that the turned image fills. */
export function keepAll(framing: Framing, image: Size): Framing {
  return { ...framing, crop: croppableArea(image, rotationDegrees(framing)) };
}

/** Moves the whole crop by (dx, dy), as far as the image allows. */
export function moveCrop(framing: Framing, dx: number, dy: number, image: Size): Framing {
  const { crop } = framing;
  const area = croppableArea(image, rotationDegrees(framing));
  const left = clamp(crop.left + dx, area.left, area.left + area.width - crop.width);
  const top = clamp(crop.top + dy, area.top, area.top + area.height - crop.height);
  return { ...framing, crop: { ...crop, left, top } };
}

/** A side of the crop that the user drags. */
export type CropSide = 'left' | 'right' | 'top' | 'bottom';

/**
 * Moves some sides of the crop by (dx, dy). Each stops at the edge of the image, and at the
 * minimum distance from the opposite side, which never moves.
 */
export function resizeCrop(framing: Framing, sides: CropSide[], dx: number, dy: number, image: Size): Framing {
  const { crop } = framing;
  const area = croppableArea(image, rotationDegrees(framing));
  let left = crop.left;
  let right = crop.left + crop.width;
  let top = crop.top;
  let bottom = crop.top + crop.height;
  if (sides.includes('left')) left = clamp(left + dx, area.left, right - MIN_CROP_SIDE);
  if (sides.includes('right')) right = clamp(right + dx, left + MIN_CROP_SIDE, area.left + area.width);
  if (sides.includes('top')) top = clamp(top + dy, area.top, bottom - MIN_CROP_SIDE);
  if (sides.includes('bottom')) bottom = clamp(bottom + dy, top + MIN_CROP_SIDE, area.top + area.height);
  return { ...framing, crop: { left, top, width: right - left, height: bottom - top } };
}

/** What a point falls on: the sides of the crop within reach, its inside, or what lies outside it. */
export type CropPart = CropSide[] | 'inside' | 'outside';

/**
 * The part of the crop at a point, both measured in the same unit as the reach. On each axis, only
 * the nearer side is reached: on a small crop, both would be in reach.
 */
export function cropPartAt(crop: Rectangle, point: Point, reach: number): CropPart {
  const right = crop.left + crop.width;
  const bottom = crop.top + crop.height;
  const isAcross = point.y > crop.top - reach && point.y < bottom + reach;
  const isAlong = point.x > crop.left - reach && point.x < right + reach;
  const toLeft = Math.abs(point.x - crop.left);
  const toRight = Math.abs(point.x - right);
  const toTop = Math.abs(point.y - crop.top);
  const toBottom = Math.abs(point.y - bottom);
  const sides: CropSide[] = [];
  if (isAcross && Math.min(toLeft, toRight) <= reach) sides.push(toLeft <= toRight ? 'left' : 'right');
  if (isAlong && Math.min(toTop, toBottom) <= reach) sides.push(toTop <= toBottom ? 'top' : 'bottom');
  if (sides.length > 0) return sides;
  const isInside = point.x > crop.left && point.x < right && point.y > crop.top && point.y < bottom;
  return isInside ? 'inside' : 'outside';
}

/** The crop cut to the area; a crop left too small is widened back to the minimum, inside it. */
function cutCrop(crop: Rectangle, area: Rectangle): Rectangle {
  const [left, right] = cutSpan(crop.left, crop.left + crop.width, area.left, area.left + area.width);
  const [top, bottom] = cutSpan(crop.top, crop.top + crop.height, area.top, area.top + area.height);
  return { left, top, width: right - left, height: bottom - top };
}

function cutSpan(start: number, end: number, min: number, max: number): [number, number] {
  const cutStart = Math.max(start, min);
  const cutEnd = Math.min(end, max);
  if (cutEnd - cutStart >= MIN_CROP_SIDE) return [cutStart, cutEnd];
  const widenedStart = clamp(cutStart, min, max - MIN_CROP_SIDE);
  return [widenedStart, widenedStart + MIN_CROP_SIDE];
}

/** With y going down, a positive turn is clockwise, as on the canvas. */
function turnPoint(point: Point, degrees: number): Point {
  const { cos, sin } = cosAndSin(degrees);
  return { x: point.x * cos - point.y * sin, y: point.x * sin + point.y * cos };
}

/** The cosine and sine of a turn, without their sign: a turn either way takes up the same room. */
function absoluteCosAndSin(degrees: number): { cos: number; sin: number } {
  const { cos, sin } = cosAndSin(degrees);
  return { cos: Math.abs(cos), sin: Math.abs(sin) };
}

/** The cosine and sine of no turn, then of one, two and three quarter turns clockwise. */
const QUARTER_TURNS = [
  { cos: 1, sin: 0 },
  { cos: 0, sin: 1 },
  { cos: -1, sin: 0 },
  { cos: 0, sin: -1 },
];
const QUARTER_TURN_DEGREES = 90;

/**
 * The cosine and sine of a turn, exact for whole quarter turns: computed, the sine of a half turn
 * is not quite 0, and the image upside down would then lose a row of pixels where it is cut.
 */
function cosAndSin(degrees: number): { cos: number; sin: number } {
  if (degrees % QUARTER_TURN_DEGREES === 0) {
    const quarterTurns = degrees / QUARTER_TURN_DEGREES;
    return QUARTER_TURNS[((quarterTurns % QUARTER_TURNS.length) + QUARTER_TURNS.length) % QUARTER_TURNS.length]!;
  }
  const radians = degreesToRadians(degrees);
  return { cos: Math.cos(radians), sin: Math.sin(radians) };
}

function centredRectangle(width: number, height: number): Rectangle {
  return { left: -width / 2, top: -height / 2, width, height };
}
