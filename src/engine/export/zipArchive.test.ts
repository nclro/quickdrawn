import { describe, expect, it } from 'vitest';
import { crc32, zipArchive } from './zipArchive';

const MODIFIED = new Date(2026, 11, 6, 18, 30, 42);

/** The files of an archive, read back from its central directory, as a program that opens it does. */
async function filesOf(archive: Blob): Promise<{ name: string; text: string; crc: number; date: number; time: number }[]> {
  const bytes = await archive.bytes();
  const view = new DataView(bytes.buffer);
  const end = bytes.length - 22;
  expect(view.getUint32(end, true)).toBe(0x06054b50);
  const count = view.getUint16(end + 10, true);
  let central = view.getUint32(end + 16, true);
  const files = [];
  for (let index = 0; index < count; index++) {
    expect(view.getUint32(central, true)).toBe(0x02014b50);
    const size = view.getUint32(central + 24, true);
    const nameLength = view.getUint16(central + 28, true);
    const local = view.getUint32(central + 42, true);
    expect(view.getUint32(local, true)).toBe(0x04034b50);
    const name = new TextDecoder().decode(bytes.subarray(central + 46, central + 46 + nameLength));
    const start = local + 30 + view.getUint16(local + 26, true);
    files.push({
      name,
      text: new TextDecoder().decode(bytes.subarray(start, start + size)),
      crc: view.getUint32(central + 16, true),
      time: view.getUint16(central + 12, true),
      date: view.getUint16(central + 14, true),
    });
    central += 46 + nameLength;
  }
  return files;
}

describe('a zip archive', () => {
  it('checks the bytes of its files with CRC-32', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
  });

  it('keeps its files as they are, with their names, their checks and their date', async () => {
    const files = [
      { name: 'plan.json', text: '{"format":"quickdrawn-plan"}\n' },
      { name: 'dévers.txt', text: 'toit' },
    ];
    const archive = zipArchive(
      files.map(({ name, text }) => ({ name, bytes: new TextEncoder().encode(text) })),
      MODIFIED,
    );
    expect(archive.type).toBe('application/zip');
    expect(await filesOf(archive)).toEqual(
      files.map(({ name, text }) => ({
        name,
        text,
        crc: crc32(new TextEncoder().encode(text)),
        time: (18 << 11) | (30 << 5) | 21,
        date: ((2026 - 1980) << 9) | (12 << 5) | 6,
      })),
    );
  });
});
