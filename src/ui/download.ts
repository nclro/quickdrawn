/**
 * How long the browser may read a file handed over for download, in milliseconds: the click only
 * starts the download, and Firefox fails it if the address of the file is revoked too soon.
 */
const DOWNLOAD_ADDRESS_LIFETIME_MS = 60_000;

/** Hands a file to the browser, which saves it with the downloads, or asks where. */
export function downloadFile(file: Blob, fileName: string): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), DOWNLOAD_ADDRESS_LIFETIME_MS);
}
