import { getDocument, GlobalWorkerOptions, PixelsPerInch, type PDFDocumentProxy, type PDFPageProxy } from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { findPlacedImages, type PlacedImage } from './pdfPlacedImages';
import { OpenFileError, type WallImage } from './wallImage';

/** Width of the page thumbnails, in pixels. */
const THUMBNAIL_WIDTH = 240;
/** Resolution of a page drawn in full, in dots per inch. */
const PAGE_RENDER_DPI = 300;
/** Longest side of a drawn page, in pixels: browsers refuse much larger canvases. */
const MAX_RENDERED_SIDE = 8192;

export interface ReadablePdfPage {
  pageNumber: number;
  isReadable: true;
  /** The page drawn small, as a PNG image. */
  thumbnail: Blob;
  /** The images that cover a large part of the page, largest first. */
  images: PlacedImage[];
}

export interface UnreadablePdfPage {
  pageNumber: number;
  isReadable: false;
  error: unknown;
}

export type PdfPageSummary = ReadablePdfPage | UnreadablePdfPage;

/**
 * An image as pdf.js hands it over. The bitmap is missing only where the worker of pdf.js has no
 * OffscreenCanvas, which every browser Quickdrawn runs in has.
 */
interface PdfImageObject {
  width: number;
  height: number;
  bitmap?: ImageBitmap;
}

export async function openPdf(file: File): Promise<PdfFile> {
  // pdf.js reads the file in a worker of its own, so that the page stays responsive.
  GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
  const loadingTask = getDocument({
    data: await file.bytes(),
    // Where vite.config.ts serves the decoders of pdf.js.
    wasmUrl: import.meta.env.BASE_URL,
  });
  try {
    return new PdfFile(file.name, await loadingTask.promise);
  } catch (error) {
    // Destroying the task stops its worker, which would otherwise keep a copy of the file.
    await release(() => loadingTask.destroy());
    throw new OpenFileError({ reason: 'unreadablePdf' }, { cause: error });
  }
}

/**
 * Frees memory or a worker of pdf.js. A failure leaves them taken, but harms neither a result nor
 * the work of the user, who could do nothing about it: it is only logged.
 */
async function release(freeing: () => Promise<void>): Promise<void> {
  try {
    await freeing();
  } catch (error) {
    console.warn('pdf.js could not free its memory', error);
  }
}

/** An open PDF, from which the user takes the image of the wall. */
export class PdfFile {
  private lastOperation: Promise<unknown> = Promise.resolve();

  constructor(
    readonly fileName: string,
    private readonly pdfDocument: PDFDocumentProxy,
  ) {}

  get pageCount(): number {
    return this.pdfDocument.numPages;
  }

  /**
   * Summarises the pages one after the other, so that each thumbnail shows as soon as it is ready.
   * A damaged page is given with its error, and the next pages are still read.
   */
  async *summarisePages(): AsyncGenerator<PdfPageSummary> {
    for (let pageNumber = 1; pageNumber <= this.pageCount; pageNumber++) {
      yield await this.runAlone(() => this.summarisePage(pageNumber)).catch(
        (error: unknown): UnreadablePdfPage => ({ pageNumber, isReadable: false, error }),
      );
    }
  }

  private async summarisePage(pageNumber: number): Promise<ReadablePdfPage> {
    const page = await this.pdfDocument.getPage(pageNumber);
    const images = findPlacedImages(await page.getOperatorList(), page.view);
    const scale = THUMBNAIL_WIDTH / page.getViewport({ scale: 1 }).width;
    const thumbnail = await canvasToPng(await renderPage(page, scale));
    return { pageNumber, isReadable: true, thumbnail, images };
  }

  /**
   * The image as stored in the PDF, at its full resolution, without the frame drawn around it.
   *
   * @param imageIndex the rank of the image among the images of the page summary
   */
  extractImage(pageNumber: number, imageIndex: number): Promise<WallImage> {
    return this.runAlone(async () => {
      const page = await this.pdfDocument.getPage(pageNumber);
      // Read again: it gives the images new ids, and makes their pixels available.
      const image = findPlacedImages(await page.getOperatorList(), page.view)[imageIndex];
      if (!image) throw new Error(`Page ${pageNumber} has no image number ${imageIndex}`);
      // Images that pdf.js shares between pages have an id starting with "g_".
      const objects = image.objectId.startsWith('g_') ? page.commonObjs : page.objs;
      // pdf.js gives null for an image it cannot decode.
      const imageObject = await new Promise<PdfImageObject | null>((resolve, reject) =>
        objects.get(image.objectId, resolve, reject),
      );
      if (!imageObject) throw new OpenFileError({ reason: 'unreadablePdfImage' });
      if (!imageObject.bitmap) throw new Error('pdf.js gave raw pixels: the browser lacks OffscreenCanvas');
      const canvas = createCanvas(imageObject.width, imageObject.height);
      // The transparent parts of the image show the white of the page, as in the PDF.
      canvas.context.fillStyle = 'white';
      canvas.context.fillRect(0, 0, imageObject.width, imageObject.height);
      canvas.context.drawImage(imageObject.bitmap, 0, 0);
      return wallImageFromCanvas(canvas.element, this.fileName, pageNumber);
    });
  }

  /** The whole page drawn as an image, for a plan made of lines rather than of a picture. */
  drawPage(pageNumber: number): Promise<WallImage> {
    return this.runAlone(async () => {
      const page = await this.pdfDocument.getPage(pageNumber);
      // PDF sizes are in points, PixelsPerInch.PDF to the inch.
      const { width, height } = page.getViewport({ scale: 1 });
      const scale = Math.min(PAGE_RENDER_DPI / PixelsPerInch.PDF, MAX_RENDERED_SIDE / Math.max(width, height));
      return wallImageFromCanvas(await renderPage(page, scale), this.fileName, pageNumber);
    });
  }

  /** Frees the memory and the worker of pdf.js, once the operation in progress is over. */
  close(): Promise<void> {
    return this.runAlone(() => release(() => this.pdfDocument.loadingTask.destroy()));
  }

  /**
   * Runs the operations on the PDF one at a time, and frees the memory after each: a page holds
   * its images, decoded, which take tens of megabytes. The whole document is cleaned, not only the
   * page: the worker of pdf.js would otherwise believe the page still has its images, and not
   * send them again when they are asked for.
   */
  private runAlone<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.lastOperation.then(async () => {
      try {
        return await operation();
      } finally {
        await this.freeMemory();
      }
    });
    this.lastOperation = result.catch(() => undefined);
    return result;
  }

  private async freeMemory(): Promise<void> {
    if (!this.pdfDocument.loadingTask.destroyed) await release(() => this.pdfDocument.cleanup());
  }
}

async function renderPage(page: PDFPageProxy, scale: number): Promise<HTMLCanvasElement> {
  const viewport = page.getViewport({ scale });
  const canvas = createCanvas(Math.round(viewport.width), Math.round(viewport.height));
  await page.render({ canvas: canvas.element, viewport }).promise;
  return canvas.element;
}

function createCanvas(width: number, height: number) {
  const element = document.createElement('canvas');
  element.width = width;
  element.height = height;
  const context = element.getContext('2d');
  if (!context) throw new Error('The browser gave no 2D canvas');
  return { element, context };
}

function canvasToPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The canvas could not be saved as PNG'))), 'image/png'),
  );
}

async function wallImageFromCanvas(canvas: HTMLCanvasElement, fileName: string, pageNumber: number): Promise<WallImage> {
  return {
    blob: await canvasToPng(canvas),
    width: canvas.width,
    height: canvas.height,
    source: { fileName, pdfPageNumber: pageNumber },
  };
}
