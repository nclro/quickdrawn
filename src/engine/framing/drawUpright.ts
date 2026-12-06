import { degreesToRadians } from '../geometry';
import { rotationDegrees, type Framing, type PixelCrop } from './framing';

/**
 * Draws the image turned by the framing, its centre on the origin of the context. The view and the
 * detection both draw it so: a point found is where it is shown.
 */
export function drawUpright(
  context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  bitmap: ImageBitmap,
  framing: Framing,
): void {
  context.rotate(degreesToRadians(rotationDegrees(framing)));
  context.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
}

/**
 * The pixels of a crop of the upright image, in red, green, blue and alpha, drawn smaller by a
 * scale: 1 keeps the size of the image.
 */
export function drawnCrop(bitmap: ImageBitmap, framing: Framing, crop: PixelCrop, scale: number): { rgba: Uint8ClampedArray; width: number; height: number } {
  // The detection was measured with the smoothing browsers start with.
  const context = drawnCropContext(bitmap, framing, crop, scale, 'low');
  const { width, height } = context.canvas;
  return { rgba: context.getImageData(0, 0, width, height).data, width, height };
}

/** A canvas with a crop of the upright image drawn in it, smaller by a scale, smoothed as asked when it is turned or made smaller. */
export function drawnCropContext(
  bitmap: ImageBitmap,
  framing: Framing,
  crop: PixelCrop,
  scale: number,
  smoothing: ImageSmoothingQuality,
): OffscreenCanvasRenderingContext2D {
  const context = new OffscreenCanvas(Math.floor(crop.width * scale), Math.floor(crop.height * scale)).getContext('2d');
  if (context === null) throw new Error('The browser has no 2D canvas to draw the image in');
  context.imageSmoothingQuality = smoothing;
  context.scale(scale, scale);
  context.translate(-crop.origin.x, -crop.origin.y);
  drawUpright(context, bitmap, framing);
  return context;
}
