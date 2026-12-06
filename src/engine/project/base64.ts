/**
 * Bytes written as text, in base64, and read back. Uint8Array.toBase64 would do it, but Node, where
 * the tests run, does not have it yet; btoa and atob are in both. Neither spreads nor copies the
 * bytes into an array: that would take seconds for a photo of twenty megabytes, instead of a fifth.
 */

/** String.fromCharCode takes a limited number of arguments: the bytes are given a piece at a time. */
const PIECE_LENGTH = 0x8000;

export function base64FromBytes(bytes: Uint8Array): string {
  let binary = '';
  for (let start = 0; start < bytes.length; start += PIECE_LENGTH) {
    const piece: string = Reflect.apply(String.fromCharCode, null, bytes.subarray(start, start + PIECE_LENGTH));
    binary += piece;
  }
  return btoa(binary);
}

/** Throws if the text is not base64. */
export function bytesFromBase64(text: string): Uint8Array<ArrayBuffer> {
  const binary = atob(text);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
  return bytes;
}
