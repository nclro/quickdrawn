import type { Size } from '../geometry';

/** The image of the wall chosen by the user, and its size: what every later step works on. */
export interface WallImage extends Size {
  /** The image as opened, or as extracted from a PDF: kept unchanged in the project. */
  blob: Blob;
  source: ImageSource;
}

/** Where the image comes from, to remind the user. */
export interface ImageSource {
  fileName: string;
  /** For an image taken from a PDF: its page, counted from 1. */
  pdfPageNumber: number | null;
}

/** The name of the files made from an image, before their extension: the name of the image, and its page for an image of a PDF. */
export function sourceBaseName({ fileName, pdfPageNumber }: ImageSource): string {
  const name = fileName.replace(/\.[^.]*$/, '');
  const page = pdfPageNumber === null ? '' : `-p${pdfPageNumber}`;
  return `${name}${page}`;
}

/** Why a file could not be opened; the interface turns each reason into a sentence. */
export type OpenFileFailure =
  | { reason: 'unknownFormat' }
  | { reason: 'unsupportedFormat'; format: string }
  | { reason: 'unreadableImage' }
  | { reason: 'unreadablePdf' }
  | { reason: 'unreadablePdfImage' };

/** A failure to open a file; `cause` keeps the error of the browser or of pdf.js, if any. */
export class OpenFileError extends Error {
  constructor(
    readonly failure: OpenFileFailure,
    options?: ErrorOptions,
  ) {
    super(`Cannot open the file: ${failure.reason}`, options);
  }
}

/** Decodes the image once, to check that the browser can read it and to know its size. */
export async function wallImageFromBlob(blob: Blob, source: ImageSource): Promise<WallImage> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(blob);
  } catch (error) {
    throw new OpenFileError({ reason: 'unreadableImage' }, { cause: error });
  }
  const { width, height } = bitmap;
  bitmap.close();
  return { blob, width, height, source };
}
