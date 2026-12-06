import type { Size } from '../geometry';
import { wallImageFromBlob, type ImageSource, type WallImage } from '../open/wallImage';
import { readFields, readNumber, readString, WrongValueError, type Reader } from './checkedReading';
import type { Project, Step } from './project';
import { ProjectReadingError, readProjectValue, readWrittenProject, writtenProject, type ProjectReadingFailure } from './projectFormat';

const DATABASE_NAME = 'quickdrawn';
const DATABASE_VERSION = 1;
/** The work on each project: small, written again soon after each change. */
const WORKS = 'works';
/** The image of each project, and its thumbnail: large, written once. */
const IMAGES = 'images';
/** The thumbnail of a project fits in this box, in pixels: twice the size shown, to stay sharp on fine screens. */
const THUMBNAIL_BOX: Size = { width: 240, height: 180 };
const THUMBNAIL_JPEG_QUALITY = 0.8;

interface StoredWork {
  id: string;
  /** When the work was written, in milliseconds, as given by Date.now(). */
  savedAt: number;
  /** The project as written, by writtenProject: read back by readWrittenProject, from any version. */
  project: unknown;
}

interface StoredImage {
  id: string;
  image: Blob;
  thumbnail: Blob;
}

/** A project kept in the browser, as listed to be taken up again. */
export interface ReadableProjectSummary {
  id: string;
  isReadable: true;
  /** When the project was last changed, in milliseconds, as given by Date.now(). */
  savedAt: number;
  source: ImageSource;
  step: Step;
  thumbnail: Blob;
}

/** A project kept in the browser that cannot be read: it can only be removed. */
export interface UnreadableProjectSummary {
  id: string;
  isReadable: false;
  failure: ProjectReadingFailure;
}

export type BrowserProjectSummary = ReadableProjectSummary | UnreadableProjectSummary;

const readBlob: Reader<Blob> = (value, place) => {
  if (!(value instanceof Blob)) throw new WrongValueError(place);
  return value;
};
/** The id of a record: always there, the database keeps each record under it. */
const readStoredId = readFields<Pick<StoredWork, 'id'>>({ id: readString });
const readStoredWork = readFields<StoredWork>({ id: readString, savedAt: readNumber, project: (value) => value });
const readStoredImage = readFields<StoredImage>({ id: readString, image: readBlob, thumbnail: readBlob });

/**
 * The projects kept in the browser, in its database (IndexedDB): the work on a project is written
 * apart from its image, so that writing it after each change does not write the image again.
 */
export class BrowserProjects {
  /** Opened at first need, and again after a failure: the browser may allow it since. */
  #database: Promise<IDBDatabase> | null = null;

  #opened(): Promise<IDBDatabase> {
    this.#database ??= openDatabase().catch((error: unknown) => {
      this.#database = null;
      throw error;
    });
    return this.#database;
  }

  /**
   * The projects, the last changed first, then those that cannot be read: one of them, damaged or
   * written by a newer QuickDrawn, does not hide the others.
   */
  async list(): Promise<BrowserProjectSummary[]> {
    const transaction = (await this.#opened()).transaction([WORKS, IMAGES], 'readonly');
    const [works, images]: [unknown[], unknown[]] = await Promise.all([
      requestResult(transaction.objectStore(WORKS).getAll()),
      requestResult(transaction.objectStore(IMAGES).getAll()),
    ]);
    const imagesById = new Map(images.map((stored) => [readProjectValue(readStoredId, stored).id, stored]));
    const lastChange = (summary: BrowserProjectSummary) => (summary.isReadable ? summary.savedAt : -Infinity);
    return works.map((stored) => summaryOf(stored, imagesById)).sort((first, second) => lastChange(second) - lastChange(first));
  }

  /** Keeps a new project, and gives the id it is kept under. */
  async create(project: Project): Promise<string> {
    const id = crypto.randomUUID();
    const database = await this.#opened();
    // Made before the transaction: a transaction ends as soon as it has nothing left to do.
    const thumbnail = await thumbnailOf(project.wallImage);
    const transaction = database.transaction([WORKS, IMAGES], 'readwrite');
    transaction.objectStore(IMAGES).put({ id, image: project.wallImage.blob, thumbnail } satisfies StoredImage);
    transaction.objectStore(WORKS).put(storedWork(id, project));
    await transactionDone(transaction);
    return id;
  }

  /** Writes the work on a project kept, in place of the one written before. */
  async saveWork(id: string, project: Project): Promise<void> {
    const transaction = (await this.#opened()).transaction(WORKS, 'readwrite');
    transaction.objectStore(WORKS).put(storedWork(id, project));
    return transactionDone(transaction);
  }

  async load(id: string): Promise<Project> {
    const transaction = (await this.#opened()).transaction([WORKS, IMAGES], 'readonly');
    const [storedWorkValue, storedImageValue]: [unknown, unknown] = await Promise.all([
      requestResult(transaction.objectStore(WORKS).get(id)),
      requestResult(transaction.objectStore(IMAGES).get(id)),
    ]);
    const { source, work } = readWrittenProject(readProjectValue(readStoredWork, storedWorkValue).project);
    const { image } = readProjectValue(readStoredImage, storedImageValue);
    return { wallImage: await wallImageFromBlob(image, source), work };
  }

  async remove(id: string): Promise<void> {
    const transaction = (await this.#opened()).transaction([WORKS, IMAGES], 'readwrite');
    transaction.objectStore(WORKS).delete(id);
    transaction.objectStore(IMAGES).delete(id);
    return transactionDone(transaction);
  }
}

async function openDatabase(): Promise<IDBDatabase> {
  const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
  request.onupgradeneeded = () => {
    request.result.createObjectStore(WORKS, { keyPath: 'id' });
    request.result.createObjectStore(IMAGES, { keyPath: 'id' });
  };
  return requestResult(request);
}

/** A record of a work, with the image of the same project, as listed: unreadable rather than failing. */
function summaryOf(stored: unknown, imagesById: Map<string, unknown>): BrowserProjectSummary {
  const { id } = readProjectValue(readStoredId, stored);
  try {
    const { savedAt, project } = readProjectValue(readStoredWork, stored);
    const { source, work } = readWrittenProject(project);
    const { thumbnail } = readProjectValue(readStoredImage, imagesById.get(id));
    return { id, isReadable: true, savedAt, source, step: work.step, thumbnail };
  } catch (error) {
    if (!(error instanceof ProjectReadingError)) throw error;
    return { id, isReadable: false, failure: error.failure };
  }
}

function storedWork(id: string, project: Project): StoredWork {
  return { id, savedAt: Date.now(), project: writtenProject(project) };
}

/** The whole image, made small enough to fit in THUMBNAIL_BOX. */
async function thumbnailOf({ blob, width, height }: WallImage): Promise<Blob> {
  const scale = Math.min(1, THUMBNAIL_BOX.width / width, THUMBNAIL_BOX.height / height);
  const bitmap = await createImageBitmap(blob, {
    resizeWidth: Math.max(1, Math.round(width * scale)),
    resizeHeight: Math.max(1, Math.round(height * scale)),
    resizeQuality: 'medium',
  });
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const context = canvas.getContext('2d');
  if (context === null) throw new Error('No 2D context for the thumbnail');
  context.drawImage(bitmap, 0, 0);
  bitmap.close();
  return canvas.convertToBlob({ type: 'image/jpeg', quality: THUMBNAIL_JPEG_QUALITY });
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
  });
}

/**
 * A failed request aborts its transaction: the error is taken then, when the transaction carries it,
 * such as a quota exceeded.
 */
function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error ?? new Error('IndexedDB transaction aborted'));
  });
}
