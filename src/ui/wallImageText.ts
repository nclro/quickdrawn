import type { ImageSource } from '../engine/open/wallImage';
import { translation } from '../i18n/translation.svelte';

/** Where the wall image comes from, to remind the user: its file, and its page for a PDF. */
export function sourceText(source: ImageSource): string {
  const texts = translation.texts.wallImage;
  return source.pdfPageNumber === null
    ? texts.fromFile(source.fileName)
    : texts.fromPdfPage(source.fileName, source.pdfPageNumber);
}
