import type { Project } from '../project/project';
import { readProjectFile } from '../project/projectFile';
import { HEADER_LENGTH, recogniseFileKind } from './fileKind';
import type { PdfFile } from './pdf';
import { OpenFileError, wallImageFromBlob, type WallImage } from './wallImage';

/**
 * An image file gives the wall image at once; a PDF first needs the user to choose a page; a project
 * file gives back the work on its image.
 */
export type OpenedFile = { kind: 'image'; wallImage: WallImage } | { kind: 'pdf'; pdf: PdfFile } | { kind: 'project'; project: Project };

export async function openFile(file: File): Promise<OpenedFile> {
  const header = await file.slice(0, HEADER_LENGTH).bytes();
  const kind = recogniseFileKind(header);
  switch (kind) {
    case null:
      throw new OpenFileError({ reason: 'unknownFormat' });
    case 'project':
      return { kind: 'project', project: await readProjectFile(file) };
    case 'heic':
    case 'tiff':
      throw new OpenFileError({ reason: 'unsupportedFormat', format: kind.toUpperCase() });
    case 'pdf': {
      // pdf.js is loaded only when a PDF is opened.
      const { openPdf } = await import('./pdf');
      return { kind: 'pdf', pdf: await openPdf(file) };
    }
    default:
      return { kind: 'image', wallImage: await wallImageFromBlob(file, { fileName: file.name, pdfPageNumber: null }) };
  }
}
