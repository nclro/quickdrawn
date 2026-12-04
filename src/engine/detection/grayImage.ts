import type { Rectangle } from '../geometry';

/** An image in shades of grey, from 0 (black) to 255 (white), row after row: what the detection compares. */
export interface GrayImage {
  width: number;
  height: number;
  pixels: Float32Array;
}

/** The share of red, green and blue in the brightness seen by the eye (ITU-R BT.601). */
const RED_WEIGHT = 0.299;
const GREEN_WEIGHT = 0.587;
const BLUE_WEIGHT = 0.114;
const CHANNELS = 4;
const ALPHA_CHANNEL = 3;
const OPAQUE = 255;
const WHITE = 255;

/**
 * From the red, green, blue and alpha values of a canvas, row after row. What is transparent is
 * seen on white, as on paper, like a page of a PDF: seen on black, black lines would be lost in it.
 */
export function grayFromRgba(rgba: Uint8ClampedArray | Uint8Array, width: number, height: number): GrayImage {
  const pixels = new Float32Array(width * height);
  for (let index = 0; index < pixels.length; index++) {
    const offset = index * CHANNELS;
    const gray = RED_WEIGHT * rgba[offset]! + GREEN_WEIGHT * rgba[offset + 1]! + BLUE_WEIGHT * rgba[offset + 2]!;
    const opacity = rgba[offset + ALPHA_CHANNEL]! / OPAQUE;
    pixels[index] = gray * opacity + WHITE * (1 - opacity);
  }
  return { width, height, pixels };
}

/** The part of the image inside a box of whole pixels, which must lie inside the image. */
export function cutOut(image: GrayImage, box: Rectangle): GrayImage {
  const pixels = new Float32Array(box.width * box.height);
  for (let row = 0; row < box.height; row++) {
    const start = (box.top + row) * image.width + box.left;
    pixels.set(image.pixels.subarray(start, start + box.width), row * box.width);
  }
  return { width: box.width, height: box.height, pixels };
}

/**
 * The image made smaller by a scale below 1, a pixel becoming 1 / scale pixels: each new pixel is
 * the mean of the pixels it covers, parts of pixels counted in proportion. Unlike the canvas, which
 * picks among the pixels, it keeps the thin shapes, such as quickdraws.
 */
export function shrunk(image: GrayImage, scale: number, width: number, height: number): GrayImage {
  const rows = new Float32Array(width * image.height);
  for (let y = 0; y < image.height; y++) {
    shrinkLine({ pixels: image.pixels, start: y * image.width, step: 1, length: image.width }, { pixels: rows, start: y * width, step: 1, length: width }, scale);
  }
  const pixels = new Float32Array(width * height);
  for (let x = 0; x < width; x++) {
    shrinkLine({ pixels: rows, start: x, step: width, length: image.height }, { pixels, start: x, step: width, length: height }, scale);
  }
  return { width, height, pixels };
}

/** A row or a column of an image: its pixels from the start, one step apart. */
interface PixelLine {
  pixels: Float32Array;
  start: number;
  step: number;
  length: number;
}

function shrinkLine(source: PixelLine, target: PixelLine, scale: number) {
  const span = 1 / scale;
  for (let index = 0; index < target.length; index++) {
    const from = index * span;
    const to = Math.min(source.length, (index + 1) * span);
    let sum = 0;
    for (let covered = Math.floor(from); covered < Math.ceil(to); covered++) {
      const share = Math.min(to, covered + 1) - Math.max(from, covered);
      sum += share * source.pixels[source.start + covered * source.step]!;
    }
    target.pixels[target.start + index * target.step] = sum / (to - from);
  }
}
