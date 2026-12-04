import { degreesToRadians } from '../geometry';
import { rotationDegrees, type Framing } from './framing';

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
