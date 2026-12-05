/**
 * The detection, run apart from the page. Comparing the image to an example is long, about a second
 * on a plan of a wall: the worker keeps, between searches, the image searched and the places that
 * resemble each example. Adding an example then costs one comparison, and removing one costs none,
 * as long as the scale holds: it follows the smallest example, on a large photo. A change of
 * framing, or of scale, starts again from nothing.
 */
import { drawUpright } from '../framing/drawUpright';
import type { Framing } from '../framing/framing';
import type { Rectangle, Size } from '../geometry';
import type { WorkerReply, WorkerRequest } from './backgroundDetection';
import { similarPlaces, type ComparedExample, type SimilarPlaces } from './detection';
import { grayFromRgba, type GrayImage } from './grayImage';
import { comparableImage, type ComparableImage } from './similarity';
import { detectedPoints, exampleBoxes, scaledToArea, workingArea, type WorkingArea } from './workingArea';

/** What was computed for one framing and one scale. */
interface Comparisons {
  key: string;
  workingImage: ComparableImage;
  /** The places that resemble each example, by its box, whatever its kind. */
  placesByBox: Map<string, SimilarPlaces>;
}

let wall: { bitmap: Promise<ImageBitmap>; image: Size } | null = null;
let comparisons: Comparisons | null = null;
/** The search to carry on: an older one gives up before its next comparison. */
let currentSearch: number | null = null;

self.addEventListener('message', (event: MessageEvent<WorkerRequest>) => {
  const request = event.data;
  switch (request.kind) {
    case 'open':
      wall = { bitmap: createImageBitmap(request.blob), image: request.image };
      break;
    case 'stop':
      currentSearch = null;
      break;
    case 'search':
      currentSearch = request.id;
      search(request).catch((error: unknown) => send({ kind: 'failed', id: request.id, message: String(error) }));
  }
});

function send(reply: WorkerReply): void {
  self.postMessage(reply);
}

async function search({ id, framing, examples }: Extract<WorkerRequest, { kind: 'search' }>): Promise<void> {
  if (wall === null) throw new Error('No image was given to the worker');
  const { image } = wall;
  const area = workingArea(examples, framing, image);
  const comparisonsKey = JSON.stringify({ framing, area });
  if (comparisons?.key !== comparisonsKey) {
    const bitmap = await wall.bitmap;
    if (id !== currentSearch) return;
    const workingImage = comparableImage(scaledToArea(drawCrop(bitmap, area, framing), area));
    comparisons = { key: comparisonsKey, workingImage, placesByBox: new Map() };
  }
  const { workingImage, placesByBox } = comparisons;

  const boxes = exampleBoxes(examples, area, framing, image);
  const keys = boxes.map(({ box }) => boxKey(box));
  const total = new Set(keys.filter((key) => !placesByBox.has(key))).size;
  let done = 0;
  const compared: ComparedExample[] = [];
  for (const [index, example] of boxes.entries()) {
    const key = keys[index]!;
    let places = placesByBox.get(key);
    if (places === undefined) {
      // Lets a newer search, or a stop, come in between two comparisons.
      await nextTask();
      if (id !== currentSearch) return;
      places = similarPlaces(workingImage, example);
      placesByBox.set(key, places);
      send({ kind: 'progress', id, done: ++done, total });
    }
    compared.push({ ...example, similarPlaces: places });
  }
  for (const key of placesByBox.keys()) if (!keys.includes(key)) placesByBox.delete(key);

  send({ kind: 'found', id, points: detectedPoints(workingImage.image, compared, area, framing, image) });
}

function boxKey({ left, top, width, height }: Rectangle): string {
  return `${left},${top},${width},${height}`;
}

function nextTask(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve));
}

/** The crop of the upright image, at the size of the image, in shades of grey. */
function drawCrop(bitmap: ImageBitmap, area: WorkingArea, framing: Framing): GrayImage {
  const canvas = new OffscreenCanvas(area.cropWidth, area.cropHeight);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('The worker has no 2D canvas');
  context.translate(-area.origin.x, -area.origin.y);
  drawUpright(context, bitmap, framing);
  return grayFromRgba(context.getImageData(0, 0, area.cropWidth, area.cropHeight).data, area.cropWidth, area.cropHeight);
}
