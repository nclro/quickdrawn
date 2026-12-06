import { PROJECT_FILE_START } from '../project/projectFile';

/** The kinds of file QuickDrawn recognises, from their first bytes rather than from their name. */
export type FileKind = 'project' | 'pdf' | 'jpeg' | 'png' | 'gif' | 'webp' | 'bmp' | 'avif' | 'heic' | 'tiff';

/** Number of bytes to read at the start of a file to recognise it: a PDF header may follow some junk. */
export const HEADER_LENGTH = 1024;

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG_SIGNATURE = [0xff, 0xd8, 0xff];
const AVIF_BRANDS = ['avif', 'avis'];
const HEIC_BRANDS = ['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'mif1', 'msf1'];

export function recogniseFileKind(header: Uint8Array): FileKind | null {
  const headerText = text(header, 0, header.length);
  if (PROJECT_FILE_START.test(headerText)) return 'project';
  if (JPEG_SIGNATURE.every((byte, index) => header[index] === byte)) return 'jpeg';
  if (PNG_SIGNATURE.every((byte, index) => header[index] === byte)) return 'png';
  if (['GIF87a', 'GIF89a'].includes(text(header, 0, 6))) return 'gif';
  if (text(header, 0, 4) === 'RIFF' && text(header, 8, 4) === 'WEBP') return 'webp';
  if (text(header, 0, 2) === 'BM') return 'bmp';
  if (['II*\0', 'MM\0*'].includes(text(header, 0, 4))) return 'tiff';
  if (text(header, 4, 4) === 'ftyp') return isoMediaKind(header);
  if (headerText.includes('%PDF-')) return 'pdf';
  return null;
}

/**
 * AVIF and HEIC files start with the same "ftyp" box: its size, "ftyp", a main brand of 4 letters,
 * a version number, then other brands. AVIF is checked first: an AVIF file may also carry the
 * generic HEIF brand "mif1".
 */
function isoMediaKind(header: Uint8Array): FileKind | null {
  const boxSize = new DataView(header.buffer, header.byteOffset, header.byteLength).getUint32(0);
  const brands = [text(header, 8, 4)];
  for (let offset = 16; offset + 4 <= Math.min(boxSize, header.length); offset += 4) {
    brands.push(text(header, offset, 4));
  }
  if (brands.some((brand) => AVIF_BRANDS.includes(brand))) return 'avif';
  if (brands.some((brand) => HEIC_BRANDS.includes(brand))) return 'heic';
  return null;
}

function text(bytes: Uint8Array, start: number, length: number): string {
  return String.fromCharCode(...bytes.subarray(start, start + length));
}
