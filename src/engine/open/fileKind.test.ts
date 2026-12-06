import { describe, expect, it } from 'vitest';
import { recogniseFileKind } from './fileKind';

/** Bytes from pieces of text (one byte per character) and lists of numbers. */
function bytes(...pieces: (string | number[])[]): Uint8Array {
  return new Uint8Array(
    pieces.flatMap((piece) => (typeof piece === 'string' ? [...piece].map((character) => character.charCodeAt(0)) : piece)),
  );
}

/** The start of an AVIF or HEIC file: box size, "ftyp", main brand, version, one other brand. */
function isoMediaHeader(mainBrand: string, otherBrand: string): Uint8Array {
  return bytes([0, 0, 0, 20], 'ftyp', mainBrand, [0, 0, 0, 0], otherBrand);
}

describe('recogniseFileKind', () => {
  it.each([
    ['project', bytes('{"format":"quickdrawn-project","version":1,')],
    ['project', bytes('{\n  "format": "quickdrawn-project",')],
    ['jpeg', bytes([0xff, 0xd8, 0xff, 0xe0])],
    ['png', bytes([0x89], 'PNG\r\n\x1a\n')],
    ['gif', bytes('GIF89a')],
    ['webp', bytes('RIFF', [0, 0, 0, 0], 'WEBPVP8 ')],
    ['bmp', bytes('BM')],
    ['tiff', bytes('II*\0')],
    ['tiff', bytes('MM\0*')],
    ['pdf', bytes('%PDF-1.7')],
    ['pdf', bytes('some junk, then %PDF-1.4')],
    ['avif', isoMediaHeader('avif', 'mif1')],
    ['avif', isoMediaHeader('mif1', 'avif')],
    ['heic', isoMediaHeader('heic', 'mif1')],
  ])('recognises %s', (kind, header) => {
    expect(recogniseFileKind(header)).toBe(kind);
  });

  it('recognises nothing in other files', () => {
    expect(recogniseFileKind(bytes('{"format": "quickdrawn-routes"}'))).toBeNull();
    expect(recogniseFileKind(bytes([0, 0, 0, 20], 'ftyp', 'mp42'))).toBeNull();
  });
});
