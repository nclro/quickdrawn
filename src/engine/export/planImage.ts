import { drawnCropContext } from '../framing/drawUpright';
import { pixelCrop, type Framing } from '../framing/framing';
import type { Size } from '../geometry';

const WEBP = 'image/webp';
/** Measured on the plan of the trials: the holds and the icons stay sharp, the file stays light. */
const WEBP_QUALITY = 0.85;
/** WebP writes each side on 14 bits: a larger image is not written, or written in another format. */
export const WEBP_LONGEST_SIDE = 16383;

/** Whether an image of this size can be written in WebP. */
export function fitsWebp({ width, height }: Size): boolean {
  return Math.max(width, height) <= WEBP_LONGEST_SIDE;
}

/** The image exported with the plan: the crop of the upright image, at the size of the image opened, in WebP. */
export async function planImage(bitmap: ImageBitmap, framing: Framing, image: Size): Promise<Blob> {
  const context = drawnCropContext(bitmap, framing, pixelCrop(framing, image), 1, 'high');
  const blob = await context.canvas.convertToBlob({ type: WEBP, quality: WEBP_QUALITY });
  // A browser that cannot write WebP gives a PNG instead, without a word.
  if (blob.type !== WEBP) throw new Error(`The browser cannot write WebP images (it gave ${blob.type})`);
  return blob;
}
