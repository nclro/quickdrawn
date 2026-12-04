/**
 * Reads a PNG file into red, green, blue and alpha values, for the tests: they run under Node, which
 * has no image decoder of its own. Only the PNG files saved by most tools are read: 8 bits per
 * value, grey, RGB or RGBA, not interlaced.
 */
import { inflateSync } from 'node:zlib';

const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const BIT_DEPTH = 8;
/** The colour types of the PNG format, and the number of values per pixel of each. */
const CHANNELS_OF_COLOUR_TYPE: Record<number, number> = { 0: 1, 2: 3, 6: 4 };
const NOT_INTERLACED = 0;
const RGBA_CHANNELS = 4;
const OPAQUE = 255;
/** A chunk: the length of its data and its type, 4 bytes each, its data, then a checksum of 4 bytes. */
const CHUNK_TYPE_START = 4;
const CHUNK_DATA_START = 8;
const CHUNK_CHECKSUM_LENGTH = 4;
/** Where the header gives each value: width and height on 4 bytes, the others on one. */
const HEADER_FIELD = { width: 0, height: 4, bitDepth: 8, colourType: 9, interlace: 12 };
/** Before each row, a byte says how it was encoded from the row above and the pixel on its left. */
const ROW_FILTER = { none: 0, sub: 1, up: 2, average: 3, paeth: 4 };

/** What the header of a PNG file tells, that the tests need. */
interface PngHeader {
  width: number;
  height: number;
  /** Values per pixel. */
  channels: number;
}

export interface RgbaImage {
  width: number;
  height: number;
  rgba: Uint8Array;
}

export function readPng(file: Uint8Array): RgbaImage {
  if (!SIGNATURE.every((byte, index) => file[index] === byte)) throw new Error('Not a PNG file');
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  const compressed: Uint8Array[] = [];
  let header: PngHeader | null = null;
  for (let offset = SIGNATURE.length; offset < file.length; ) {
    const length = view.getUint32(offset);
    const type = new TextDecoder().decode(file.subarray(offset + CHUNK_TYPE_START, offset + CHUNK_DATA_START));
    const data = file.subarray(offset + CHUNK_DATA_START, offset + CHUNK_DATA_START + length);
    if (type === 'IHDR') header = readHeader(new DataView(data.buffer, data.byteOffset, data.byteLength));
    if (type === 'IDAT') compressed.push(data);
    offset += CHUNK_DATA_START + length + CHUNK_CHECKSUM_LENGTH;
  }
  if (header === null) throw new Error('PNG file without a header');
  const rows = inflateSync(Buffer.concat(compressed));
  return { width: header.width, height: header.height, rgba: unfilter(rows, header) };
}

function readHeader(header: DataView): PngHeader {
  const bitDepth = header.getUint8(HEADER_FIELD.bitDepth);
  const colourType = header.getUint8(HEADER_FIELD.colourType);
  const interlace = header.getUint8(HEADER_FIELD.interlace);
  const channels = CHANNELS_OF_COLOUR_TYPE[colourType];
  if (bitDepth !== BIT_DEPTH || channels === undefined || interlace !== NOT_INTERLACED) {
    throw new Error(`PNG not read by the tests: ${bitDepth} bits, colour type ${colourType}, interlace ${interlace}`);
  }
  return { width: header.getUint32(HEADER_FIELD.width), height: header.getUint32(HEADER_FIELD.height), channels };
}

function unfilter(rows: Uint8Array, { width, height, channels }: PngHeader): Uint8Array {
  const rowLength = width * channels;
  const values = new Uint8Array(rowLength * height);
  for (let y = 0; y < height; y++) {
    const filter = rows[y * (rowLength + 1)]!;
    const source = y * (rowLength + 1) + 1;
    const start = y * rowLength;
    for (let x = 0; x < rowLength; x++) {
      const left = x >= channels ? values[start + x - channels]! : 0;
      const up = y > 0 ? values[start + x - rowLength]! : 0;
      const upLeft = x >= channels && y > 0 ? values[start + x - rowLength - channels]! : 0;
      values[start + x] = rows[source + x]! + predictor(filter, left, up, upLeft);
    }
  }
  const rgba = new Uint8Array(width * height * RGBA_CHANNELS);
  for (let pixel = 0; pixel < width * height; pixel++) {
    const value = (channel: number) => values[pixel * channels + Math.min(channel, channels - 1)]!;
    rgba[pixel * RGBA_CHANNELS] = value(0);
    rgba[pixel * RGBA_CHANNELS + 1] = value(1);
    rgba[pixel * RGBA_CHANNELS + 2] = value(2);
    rgba[pixel * RGBA_CHANNELS + 3] = channels === RGBA_CHANNELS ? value(3) : OPAQUE;
  }
  return rgba;
}

function predictor(filter: number, left: number, up: number, upLeft: number): number {
  switch (filter) {
    case ROW_FILTER.none:
      return 0;
    case ROW_FILTER.sub:
      return left;
    case ROW_FILTER.up:
      return up;
    case ROW_FILTER.average:
      return Math.floor((left + up) / 2);
    case ROW_FILTER.paeth: {
      const estimate = left + up - upLeft;
      const toLeft = Math.abs(estimate - left);
      const toUp = Math.abs(estimate - up);
      const toUpLeft = Math.abs(estimate - upLeft);
      if (toLeft <= toUp && toLeft <= toUpLeft) return left;
      return toUp <= toUpLeft ? up : upLeft;
    }
    default:
      throw new Error(`Unknown PNG row filter: ${filter}`);
  }
}
