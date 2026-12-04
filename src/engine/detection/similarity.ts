import type { Point, Size } from '../geometry';
import type { GrayImage } from './grayImage';

/** Where the template does not fit, or where the resemblance is too low to be measured. */
export const NO_SIMILARITY = -1;
/** Below this spread of grey, from 0 to 255, a part of the image is flat: it resembles nothing. */
const MIN_STANDARD_DEVIATION = 1;
/**
 * A place whose grey spreads less than this share of the spread of the template is too faint to be
 * what the template shows, such as the texture of a panel: it is not compared.
 */
const MIN_CONTRAST_SHARE = 1 / 3;
/**
 * Compared at half the size, a place that resembles the template at least as much as the floor
 * resembles it at least this share of the floor. Only such places are compared at full size.
 */
const HALF_SIZE_SHARE = 0.5;
/** A template narrower than this, once halved, is compared at full size everywhere. */
const MIN_HALVED_SIDE = 3;
/** How far around a place found at half the size the full size is compared, in pixels. */
const HALVING_MARGIN = 2;

/** An image and the summed-area tables of its pixels and of their squares. */
interface SummedImage {
  image: GrayImage;
  sums: Float64Array;
  squares: Float64Array;
}

/**
 * An image ready to be compared to templates, at full and at half size: what does not depend on
 * the template is computed once, whatever the number of templates.
 */
export interface ComparableImage extends SummedImage {
  halved: SummedImage;
}

export function comparableImage(image: GrayImage): ComparableImage {
  return { ...summed(image), halved: summed(halved(image)) };
}

/** Where in a template its resemblance to a place is given: its centre, rounded towards its top left corner. */
export function templateCentre({ width, height }: Size): Point {
  return { x: Math.floor(width / 2), y: Math.floor(height / 2) };
}

/**
 * How much each place of the image resembles the template, from -1 to 1: their normalised
 * cross-correlation. It ignores how bright and how contrasted each is, so that a quickdraw on a
 * dark panel resembles one on a light panel. Each value is given at the place of the centre of the
 * template, wherever the template fits whole in the image.
 *
 * Only the resemblances of at least `floor` are sure to be measured: the image is first compared at
 * half its size, sixteen times faster, to find the places worth comparing at full size.
 */
export function similarityMap(comparable: ComparableImage, template: GrayImage, floor: number): Float32Array {
  const { image } = comparable;
  const halvedTemplate = halved(template);
  if (Math.min(halvedTemplate.width, halvedTemplate.height) < MIN_HALVED_SIDE) {
    return correlate(comparable, template, null);
  }
  const halvedMap = correlate(comparable.halved, halvedTemplate, null);
  const halvedWidth = Math.floor(image.width / 2);
  const wanted = new Uint8Array(image.width * image.height);
  halvedMap.forEach((similarity, index) => {
    if (similarity < HALF_SIZE_SHARE * floor) return;
    const x = 2 * (index % halvedWidth);
    const y = 2 * Math.floor(index / halvedWidth);
    for (let row = Math.max(0, y - HALVING_MARGIN); row <= Math.min(image.height - 1, y + HALVING_MARGIN + 1); row++) {
      const start = row * image.width;
      wanted.fill(1, start + Math.max(0, x - HALVING_MARGIN), start + Math.min(image.width, x + HALVING_MARGIN + 2));
    }
  });
  return correlate(comparable, template, wanted);
}

/** The normalised cross-correlation, at every centre or only at the centres wanted. */
function correlate({ image, sums, squares }: SummedImage, template: GrayImage, wanted: Uint8Array | null): Float32Array {
  const { width, height, pixels } = image;
  const area = template.width * template.height;
  const map = new Float32Array(width * height).fill(NO_SIMILARITY);
  // The template minus its mean: the products then ignore the mean brightness of each window.
  const templateMean = template.pixels.reduce((sum, value) => sum + value, 0) / area;
  const centred = template.pixels.map((value) => value - templateMean);
  const templateNorm = Math.sqrt(centred.reduce((sum, value) => sum + value * value, 0));
  const flatNorm = MIN_STANDARD_DEVIATION * Math.sqrt(area);
  if (templateNorm < flatNorm) return map;
  const minNorm = Math.max(flatNorm, MIN_CONTRAST_SHARE * templateNorm);

  const centreInTemplate = templateCentre(template);
  // The indices stay inside the arrays: the loops only run where the template fits.
  for (let top = 0; top + template.height <= height; top++) {
    for (let left = 0; left + template.width <= width; left++) {
      const centre = (top + centreInTemplate.y) * width + left + centreInTemplate.x;
      if (wanted !== null && wanted[centre] === 0) continue;
      const windowSum = boxSum(sums, width, left, top, template.width, template.height);
      const windowSquares = boxSum(squares, width, left, top, template.width, template.height);
      const windowNorm = Math.sqrt(Math.max(0, windowSquares - (windowSum * windowSum) / area));
      if (windowNorm < minNorm) continue;
      let product = 0;
      for (let row = 0; row < template.height; row++) {
        const imageStart = (top + row) * width + left;
        const templateStart = row * template.width;
        for (let column = 0; column < template.width; column++) {
          product += centred[templateStart + column]! * pixels[imageStart + column]!;
        }
      }
      map[centre] = product / (windowNorm * templateNorm);
    }
  }
  return map;
}

/** The image at half its size: each pixel is the mean of four. */
function halved(image: GrayImage): GrayImage {
  const width = Math.floor(image.width / 2);
  const height = Math.floor(image.height / 2);
  const pixels = new Float32Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const topLeft = 2 * y * image.width + 2 * x;
      const bottomLeft = topLeft + image.width;
      pixels[y * width + x] =
        (image.pixels[topLeft]! + image.pixels[topLeft + 1]! + image.pixels[bottomLeft]! + image.pixels[bottomLeft + 1]!) / 4;
    }
  }
  return { width, height, pixels };
}

/**
 * The summed-area tables of the pixels and of their squares: the sum over any box then takes four
 * readings. They have one more row and one more column than the image, of zeros.
 */
function summed(image: GrayImage): SummedImage {
  const stride = image.width + 1;
  const sums = new Float64Array(stride * (image.height + 1));
  const squares = new Float64Array(sums.length);
  for (let y = 0; y < image.height; y++) {
    let rowSum = 0;
    let rowSquares = 0;
    for (let x = 0; x < image.width; x++) {
      const value = image.pixels[y * image.width + x]!;
      rowSum += value;
      rowSquares += value * value;
      const index = (y + 1) * stride + x + 1;
      sums[index] = sums[index - stride]! + rowSum;
      squares[index] = squares[index - stride]! + rowSquares;
    }
  }
  return { image, sums, squares };
}

function boxSum(table: Float64Array, imageWidth: number, left: number, top: number, width: number, height: number): number {
  const stride = imageWidth + 1;
  const bottom = top + height;
  const right = left + width;
  return table[bottom * stride + right]! - table[top * stride + right]! - table[bottom * stride + left]! + table[top * stride + left]!;
}
