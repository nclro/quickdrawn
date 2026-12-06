import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HEADER_LENGTH, recogniseFileKind } from '../open/fileKind';
import { projectFile, projectFileName, readProjectFile } from './projectFile';
import { readingFailure, SAMPLE_IMAGE_BYTES, sampleProject } from './testProjects';

/** The size the browser would find in the image of the sample project. */
const DECODED_SIZE = { width: 640, height: 480 };

describe('project file', () => {
  beforeEach(() => {
    // Node decodes no image: the browser would give the size of the image.
    vi.stubGlobal('createImageBitmap', async () => ({ ...DECODED_SIZE, close: () => undefined }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('starts as a project file, recognised as such', async () => {
    const start = (await projectFile(sampleProject()).then((file) => file.bytes())).subarray(0, HEADER_LENGTH);
    expect(recogniseFileKind(start)).toBe('project');
  });

  it('gives back the image as it was, with its size read from it, and the work', async () => {
    const { wallImage, work } = sampleProject();
    const project = await readProjectFile(await projectFile(sampleProject()));
    expect(await project.wallImage.blob.bytes()).toEqual(SAMPLE_IMAGE_BYTES);
    expect(project.wallImage).toMatchObject({ ...DECODED_SIZE, source: wallImage.source });
    expect(project.wallImage.blob.type).toBe('image/png');
    expect(project.work).toEqual(work);
  });

  it('tells a file that is not JSON, or whose image is not base64', async () => {
    expect(await readingFailure(() => readProjectFile(new Blob(['{"format":"quickdrawn-project",'])))).toEqual({ reason: 'damagedProject', place: null });
    const content = JSON.parse(await (await projectFile(sampleProject())).text()) as { image: { base64: string } };
    content.image.base64 = 'not base64!';
    expect(await readingFailure(() => readProjectFile(new Blob([JSON.stringify(content)])))).toEqual({ reason: 'damagedProject', place: 'image.base64' });
  });

  it('is named after its image, and its page for an image of a PDF', () => {
    expect(projectFileName({ fileName: 'grand-mur.png', pdfPageNumber: null })).toBe('grand-mur.quickdrawn');
    expect(projectFileName({ fileName: 'plan.v2.pdf', pdfPageNumber: 3 })).toBe('plan.v2-p3.quickdrawn');
  });
});
