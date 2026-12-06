/**
 * A zip archive, as PKWARE's APPNOTE describes it, of files stored as they are: the image of the
 * export is compressed already, and the plan is small. Without what no export needs: no
 * compression, and no ZIP64, for archives under 4 GiB.
 */

/** A file of the archive: its name, with no folder, and what it holds. */
export interface ZipEntry {
  name: string;
  bytes: Uint8Array<ArrayBuffer>;
}

/** The local header, before each file: APPNOTE, section 4.3.7. Each field is at its place, in bytes. */
const LOCAL_HEADER = {
  signature: 0x04034b50,
  size: 30,
  signatureAt: 0,
  versionNeededAt: 4,
  fileAt: 6,
  nameLengthAt: 26,
} as const;
/** The central header of each file, all of them after the files: section 4.3.12. */
const CENTRAL_HEADER = {
  signature: 0x02014b50,
  size: 46,
  signatureAt: 0,
  versionMadeByAt: 4,
  versionNeededAt: 6,
  fileAt: 8,
  nameLengthAt: 28,
  localHeaderOffsetAt: 42,
} as const;
/** The end of the central directory, last of the archive: section 4.3.16. */
const END = {
  signature: 0x06054b50,
  size: 22,
  signatureAt: 0,
  entriesOnDiskAt: 8,
  entriesAt: 10,
  centralSizeAt: 12,
  centralOffsetAt: 16,
} as const;
/** The fields that describe a file, the same in both headers, from where they start. */
const FILE_FIELDS = { flagsAt: 0, methodAt: 2, timeAt: 4, dateAt: 6, crcAt: 8, compressedSizeAt: 12, sizeAt: 16 } as const;
/** Version 2.0: what any program that opens zip archives reads. */
const ZIP_VERSION = 20;
/** Bit 11 of the flags: the names are written in UTF-8. */
const UTF8_NAMES = 0x0800;
const STORED = 0;
/** The dates of a zip archive count their years from 1980, as MS-DOS did. */
const DOS_FIRST_YEAR = 1980;
const CRC_POLYNOMIAL = 0xedb88320;

/** The archive of the files, each dated as modified. */
export function zipArchive(entries: ZipEntry[], modified: Date): Blob {
  const { time, date } = dosDateTime(modified);
  const parts: Uint8Array<ArrayBuffer>[] = [];
  const centralHeaders: Uint8Array<ArrayBuffer>[] = [];
  let offset = 0;
  for (const { name, bytes } of entries) {
    const nameBytes = new TextEncoder().encode(name);
    const described = { crc: crc32(bytes), size: bytes.length, time, date };
    const local = header(LOCAL_HEADER.size, nameBytes, (view) => {
      view.setUint32(LOCAL_HEADER.signatureAt, LOCAL_HEADER.signature, true);
      view.setUint16(LOCAL_HEADER.versionNeededAt, ZIP_VERSION, true);
      describeFile(view, LOCAL_HEADER.fileAt, described);
      view.setUint16(LOCAL_HEADER.nameLengthAt, nameBytes.length, true);
    });
    centralHeaders.push(
      header(CENTRAL_HEADER.size, nameBytes, (view) => {
        view.setUint32(CENTRAL_HEADER.signatureAt, CENTRAL_HEADER.signature, true);
        view.setUint16(CENTRAL_HEADER.versionMadeByAt, ZIP_VERSION, true);
        view.setUint16(CENTRAL_HEADER.versionNeededAt, ZIP_VERSION, true);
        describeFile(view, CENTRAL_HEADER.fileAt, described);
        view.setUint16(CENTRAL_HEADER.nameLengthAt, nameBytes.length, true);
        view.setUint32(CENTRAL_HEADER.localHeaderOffsetAt, offset, true);
      }),
    );
    parts.push(local, bytes);
    offset += local.length + bytes.length;
  }
  const centralSize = centralHeaders.reduce((size, central) => size + central.length, 0);
  const end = header(END.size, new Uint8Array(0), (view) => {
    view.setUint32(END.signatureAt, END.signature, true);
    view.setUint16(END.entriesOnDiskAt, entries.length, true);
    view.setUint16(END.entriesAt, entries.length, true);
    view.setUint32(END.centralSizeAt, centralSize, true);
    view.setUint32(END.centralOffsetAt, offset, true);
  });
  return new Blob([...parts, ...centralHeaders, end], { type: 'application/zip' });
}

/** A header of a fixed size, followed by the name of its file, its fields written by fill; those not written stay 0. */
function header(size: number, nameBytes: Uint8Array, fill: (view: DataView) => void): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(size + nameBytes.length);
  fill(new DataView(bytes.buffer));
  bytes.set(nameBytes, size);
  return bytes;
}

/** The fields the local and the central headers share, in the same order: from the flags to the sizes. */
function describeFile(view: DataView, at: number, { crc, size, time, date }: { crc: number; size: number; time: number; date: number }) {
  view.setUint16(at + FILE_FIELDS.flagsAt, UTF8_NAMES, true);
  view.setUint16(at + FILE_FIELDS.methodAt, STORED, true);
  view.setUint16(at + FILE_FIELDS.timeAt, time, true);
  view.setUint16(at + FILE_FIELDS.dateAt, date, true);
  view.setUint32(at + FILE_FIELDS.crcAt, crc, true);
  view.setUint32(at + FILE_FIELDS.compressedSizeAt, size, true);
  view.setUint32(at + FILE_FIELDS.sizeAt, size, true);
}

/** A date as MS-DOS wrote it, in local time: the seconds by twos. */
function dosDateTime(moment: Date): { time: number; date: number } {
  return {
    time: (moment.getHours() << 11) | (moment.getMinutes() << 5) | Math.floor(moment.getSeconds() / 2),
    date: ((moment.getFullYear() - DOS_FIRST_YEAR) << 9) | ((moment.getMonth() + 1) << 5) | moment.getDate(),
  };
}

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, byte) => {
  let crc = byte;
  for (let bit = 0; bit < 8; bit++) crc = crc & 1 ? CRC_POLYNOMIAL ^ (crc >>> 1) : crc >>> 1;
  return crc >>> 0;
});

/** All the bits of a CRC-32 set: where it starts, and what it ends inverted by. */
const CRC_ALL_BITS = 0xffffffff;

/** The check of the bytes of a file that a zip archive keeps with it: CRC-32. */
export function crc32(bytes: Uint8Array): number {
  let crc = CRC_ALL_BITS;
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff]! ^ (crc >>> 8);
  return (crc ^ CRC_ALL_BITS) >>> 0;
}
