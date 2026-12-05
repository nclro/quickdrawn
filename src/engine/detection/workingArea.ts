import { fromUprightBox, rotationDegrees, toUprightBox, uprightBounds, type Framing } from '../framing/framing';
import { rectangleCutTo, type Point, type Rectangle, type Size } from '../geometry';
import {
  findBoxes,
  type ComparedExample,
  type DetectedPoint,
  type Example,
  type ExampleBox,
  type FoundBox,
  type PointBox,
  type PointKind,
} from './detection';
import { shrunk, type GrayImage } from './grayImage';

/**
 * The image the detection searches: the crop of the upright image, made smaller when the examples
 * are large, since the work grows with the size of the image times the size of the examples. An
 * upright point p is at (p - origin) × scale in it.
 */
export interface WorkingArea {
  /** Its top left corner, in the upright image, on a corner of its pixels. */
  origin: Point;
  /** The crop at the size of the image, in whole pixels: what is drawn before being made smaller. */
  cropWidth: number;
  cropHeight: number;
  scale: number;
  /** Once made smaller, in whole pixels. */
  width: number;
  height: number;
}

/**
 * The narrow side of the smallest example keeps at least this many pixels: a quickdraw is a thin
 * shape, and on the walls tried, narrower ones are found less well.
 */
const MIN_EXAMPLE_SIDE = 12;
/**
 * A box smaller than this, in pixels of the image, or cut out smaller on its edge of the area,
 * cannot be compared. Made smaller, an example keeps more: its narrow side keeps MIN_EXAMPLE_SIDE.
 */
const MIN_BOX_SIDE = 3;

export function workingArea(examples: Example[], framing: Framing, image: Size): WorkingArea {
  const smallestSide = Math.min(...examples.map(({ size }) => Math.min(size.width, size.height)));
  const scale = Math.min(1, MIN_EXAMPLE_SIDE / smallestSide);
  // The corners are put on the pixels of the image, so that an image not straightened is not
  // blurred by a shift of half a pixel.
  const bounds = uprightBounds(image, rotationDegrees(framing));
  const { crop } = framing;
  const left = Math.ceil(crop.left - bounds.left);
  const top = Math.ceil(crop.top - bounds.top);
  const cropWidth = Math.floor(crop.left + crop.width - bounds.left) - left;
  const cropHeight = Math.floor(crop.top + crop.height - bounds.top) - top;
  return {
    origin: { x: bounds.left + left, y: bounds.top + top },
    cropWidth,
    cropHeight,
    scale,
    width: Math.floor(cropWidth * scale),
    height: Math.floor(cropHeight * scale),
  };
}

/** The crop, drawn at the size of the image, brought to the scale of the area. */
export function scaledToArea(crop: GrayImage, area: WorkingArea): GrayImage {
  return area.scale < 1 ? shrunk(crop, area.scale, area.width, area.height) : crop;
}

/** The boxes of the examples in the working area; an example cut out too small is left out. */
export function exampleBoxes(examples: Example[], area: WorkingArea, framing: Framing, image: Size): ExampleBox[] {
  return examples.flatMap((example) => {
    const box = wholePixelBox(toWorking(toUprightBox(example, framing, image), area), area);
    return box.width >= MIN_BOX_SIDE && box.height >= MIN_BOX_SIDE ? [{ kind: example.kind, box }] : [];
  });
}

/** What resembles the examples compared, as points of the image as opened. */
export function detectedPoints(
  workingImage: GrayImage,
  compared: ComparedExample[],
  area: WorkingArea,
  framing: Framing,
  image: Size,
): DetectedPoint[] {
  return findBoxes(workingImage, compared).map((found) => detectedPoint(found, area, framing, image));
}

/** A box found in the working area, as a point of the image as opened. */
export function detectedPoint({ kind, box, similarity }: FoundBox, area: WorkingArea, framing: Framing, image: Size): DetectedPoint {
  return { kind, ...fromUprightBox(fromWorking(box, area), framing, image), similarity };
}

/**
 * A box drawn over the upright image, as a point of the image as opened. What lies out of the crop
 * is cut off, as the search would cut it: the box shown is the one compared. Null when what is left
 * holds too few pixels of the image to be compared to it.
 */
export function pointFromUprightBox(kind: PointKind, uprightBox: Rectangle, framing: Framing, image: Size): PointBox | null {
  const kept = rectangleCutTo(uprightBox, framing.crop);
  if (kept.width < MIN_BOX_SIDE || kept.height < MIN_BOX_SIDE) return null;
  return { kind, ...fromUprightBox(kept, framing, image) };
}

/** A rectangle of the upright image, in the working area. */
function toWorking(upright: Rectangle, area: WorkingArea): Rectangle {
  const { origin, scale } = area;
  return {
    left: (upright.left - origin.x) * scale,
    top: (upright.top - origin.y) * scale,
    width: upright.width * scale,
    height: upright.height * scale,
  };
}

/** A rectangle of the working area, in the upright image. */
function fromWorking(box: Rectangle, area: WorkingArea): Rectangle {
  const { origin, scale } = area;
  return { left: origin.x + box.left / scale, top: origin.y + box.top / scale, width: box.width / scale, height: box.height / scale };
}

/** A rectangle of the working area made of whole pixels around the same centre, then cut to the area. */
function wholePixelBox(rectangle: Rectangle, area: WorkingArea): Rectangle {
  const width = Math.round(rectangle.width);
  const height = Math.round(rectangle.height);
  const left = Math.round(rectangle.left + (rectangle.width - width) / 2);
  const top = Math.round(rectangle.top + (rectangle.height - height) / 2);
  return rectangleCutTo({ left, top, width, height }, { left: 0, top: 0, width: area.width, height: area.height });
}
