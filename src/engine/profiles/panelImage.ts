import { drawnCrop } from '../framing/drawUpright';
import { pixelCrop, type Framing } from '../framing/framing';
import type { Size } from '../geometry';
import { panelScale, type PanelImage } from './panels';

/** The crop of the upright image, drawn smaller, as the panels are looked for in it. */
export function panelImageOf(bitmap: ImageBitmap, framing: Framing, image: Size): PanelImage {
  const crop = pixelCrop(framing, image);
  const scale = panelScale(crop);
  return { ...drawnCrop(bitmap, framing, crop, scale), origin: crop.origin, scale };
}
