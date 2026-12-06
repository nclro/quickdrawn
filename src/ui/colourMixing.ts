import { clamp } from '../engine/geometry';

/**
 * Colours mixed as the eye sees them, in OKLab (Björn Ottosson, 2020): there, a straight line
 * between two colours changes their lightness and their hue evenly, without the dull, greyish
 * middles of a mix of red, green and blue.
 */

/** Red, green and blue, from 0 to 255. */
export type Rgb = [number, number, number];

type Triple = [number, number, number];
type Matrix = [Triple, Triple, Triple];

/** The sRGB curve (IEC 61966-2-1), between a channel on the screen and its light: straight near black, then a power. */
const SRGB_STRAIGHT_LIMIT = 0.04045;
const SRGB_STRAIGHT_SLOPE = 12.92;
const SRGB_OFFSET = 0.055;
const SRGB_EXPONENT = 2.4;
const CHANNEL_MAX = 255;

/** The matrices of OKLab: from light to the responses of the three cones, then from their cube roots to lightness and two axes of hue. */
const LIGHT_TO_CONES: Matrix = [
  [0.4122214708, 0.5363325363, 0.0514459929],
  [0.2119034982, 0.6806995451, 0.1073969566],
  [0.0883024619, 0.2817188376, 0.6299787005],
];
const CONES_TO_LAB: Matrix = [
  [0.2104542553, 0.793617785, -0.0040720468],
  [1.9779984951, -2.428592205, 0.4505937099],
  [0.0259040371, 0.7827717662, -0.808675766],
];
const LAB_TO_CONES: Matrix = [
  [1, 0.3963377774, 0.2158037573],
  [1, -0.1055613458, -0.0638541728],
  [1, -0.0894841775, -1.291485548],
];
const CONES_TO_LIGHT: Matrix = [
  [4.0767416621, -3.3077115913, 0.2309699292],
  [-1.2684380046, 2.6097574011, -0.3413193965],
  [-0.0041960863, -0.7034186147, 1.707614701],
];

/** The colour a share of the way from one colour to another: the first at 0, the second at 1. */
export function mixedColour(first: Rgb, second: Rgb, share: number): Rgb {
  const [from, to] = [labOf(first), labOf(second)];
  return rgbOf([0, 1, 2].map((index) => from[index]! + share * (to[index]! - from[index]!)) as Triple);
}

function labOf(colour: Rgb): Triple {
  const cones = times(LIGHT_TO_CONES, colour.map(lightOfChannel) as Triple);
  return times(CONES_TO_LAB, cones.map(Math.cbrt) as Triple);
}

/** A mix of two colours the screen shows may fall just out of what it can show: each channel is kept within it. */
function rgbOf(lab: Triple): Rgb {
  const cones = times(LAB_TO_CONES, lab).map((root) => root ** 3) as Triple;
  return times(CONES_TO_LIGHT, cones).map(channelOfLight) as Rgb;
}

function lightOfChannel(channel: number): number {
  const value = channel / CHANNEL_MAX;
  return value <= SRGB_STRAIGHT_LIMIT ? value / SRGB_STRAIGHT_SLOPE : ((value + SRGB_OFFSET) / (1 + SRGB_OFFSET)) ** SRGB_EXPONENT;
}

function channelOfLight(light: number): number {
  const kept = clamp(light, 0, 1);
  const value =
    kept <= SRGB_STRAIGHT_LIMIT / SRGB_STRAIGHT_SLOPE ? kept * SRGB_STRAIGHT_SLOPE : (1 + SRGB_OFFSET) * kept ** (1 / SRGB_EXPONENT) - SRGB_OFFSET;
  return Math.round(value * CHANNEL_MAX);
}

function times(matrix: Matrix, vector: Triple): Triple {
  return matrix.map((row) => row[0] * vector[0] + row[1] * vector[1] + row[2] * vector[2]) as Triple;
}
