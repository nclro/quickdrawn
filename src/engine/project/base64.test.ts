import { describe, expect, it } from 'vitest';
import { base64FromBytes, bytesFromBase64 } from './base64';

describe('base64', () => {
  it('writes bytes as base64', () => {
    expect(base64FromBytes(new TextEncoder().encode('Grand mur'))).toBe('R3JhbmQgbXVy');
  });

  it('reads back every byte, beyond the length of a piece', () => {
    const bytes = Uint8Array.from({ length: 100_000 }, (_, index) => (index * 7) % 256);
    expect(bytesFromBase64(base64FromBytes(bytes))).toEqual(bytes);
    expect(bytesFromBase64(base64FromBytes(new Uint8Array()))).toEqual(new Uint8Array());
  });

  it('refuses a text that is not base64', () => {
    expect(() => bytesFromBase64('not base64!')).toThrow();
  });
});
