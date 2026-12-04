/**
 * Checks the images found in the PDFs of _exemples/, a folder kept on this computer only: without
 * it, the test is skipped. The expected images are listed in _exemples/ouverture-pdf.json.
 */
import { existsSync, readFileSync } from 'node:fs';
import { getDocument } from 'pdfjs-dist';
import { describe, expect, it } from 'vitest';
import { findPlacedImages } from './pdfPlacedImages';

const EXAMPLES_FOLDER = new URL('../../../_exemples/', import.meta.url);
const EXPECTATIONS_FILE = new URL('ouverture-pdf.json', EXAMPLES_FOLDER);
/** Reading a PDF of a dozen large pages takes a few seconds under Node. */
const TIMEOUT_MS = 60_000;

/** For each PDF: for each page number, the expected images as [width, height]. */
type Expectations = Record<string, Record<string, [number, number][]>>;

describe.skipIf(!existsSync(EXPECTATIONS_FILE))('images of the example PDFs', () => {
  const expectations: Expectations = existsSync(EXPECTATIONS_FILE)
    ? JSON.parse(readFileSync(EXPECTATIONS_FILE, 'utf-8'))
    : {};
  const pdfFiles = Object.entries(expectations).filter(([fileName]) => !fileName.startsWith('_'));

  it.each(pdfFiles)('%s', async (fileName, expectedPages) => {
    const data = new Uint8Array(readFileSync(new URL(fileName, EXAMPLES_FOLDER)));
    const pdfDocument = await getDocument({ data }).promise;
    const foundPages: Record<string, [number, number][]> = {};
    for (let pageNumber = 1; pageNumber <= pdfDocument.numPages; pageNumber++) {
      const page = await pdfDocument.getPage(pageNumber);
      const images = findPlacedImages(await page.getOperatorList(), page.view);
      foundPages[pageNumber] = images.map((image) => [image.width, image.height]);
      page.cleanup();
    }
    expect(foundPages).toEqual(expectedPages);
  }, TIMEOUT_MS);
});
