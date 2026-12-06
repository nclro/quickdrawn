import { wallImageFromBlob, type ImageSource } from '../open/wallImage';
import { base64FromBytes, bytesFromBase64 } from './base64';
import { readFields, readString } from './checkedReading';
import type { Project } from './project';
import { PROJECT_FORMAT, ProjectReadingError, readProjectValue, readWrittenProject, writtenProject } from './projectFormat';

export const PROJECT_FILE_EXTENSION = '.quickdrawn';
/**
 * How every project file starts: JSON keeps the fields in the order written, the format first. A
 * project spaced out by a text editor still starts so.
 */
export const PROJECT_FILE_START = new RegExp(String.raw`^\s*\{\s*"format"\s*:\s*"${PROJECT_FORMAT}"`);

/** The image of a project in its file: its bytes as they were opened, in base64. */
interface WrittenImage {
  type: string;
  base64: string;
}

const readImage = readFields<WrittenImage>({ type: readString, base64: readString });

/** A project file: one JSON text, with the image of the project in it. */
export async function projectFile(project: Project): Promise<Blob> {
  const { blob } = project.wallImage;
  const image: WrittenImage = { type: blob.type, base64: base64FromBytes(await blob.bytes()) };
  // The image last: what the project is about stays readable at the top of the file.
  return new Blob([JSON.stringify({ ...writtenProject(project), image })], { type: 'application/json' });
}

export async function readProjectFile(file: Blob): Promise<Project> {
  const content = parsedJson(await file.text());
  const { source, work } = readWrittenProject(content);
  return { wallImage: await wallImageFromBlob(imageOf(content), source), work };
}

/** The name of a project file: the name of its image, and its page for an image of a PDF. */
export function projectFileName({ fileName, pdfPageNumber }: ImageSource): string {
  const name = fileName.replace(/\.[^.]*$/, '');
  const page = pdfPageNumber === null ? '' : `-p${pdfPageNumber}`;
  return `${name}${page}${PROJECT_FILE_EXTENSION}`;
}

function parsedJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new ProjectReadingError({ reason: 'damagedProject', place: null }, { cause: error });
  }
}

function imageOf(content: unknown): Blob {
  const { image } = readProjectValue(readFields({ image: readImage }), content);
  try {
    return new Blob([bytesFromBase64(image.base64)], { type: image.type });
  } catch (error) {
    throw new ProjectReadingError({ reason: 'damagedProject', place: 'image.base64' }, { cause: error });
  }
}
