import type { Framing } from '../framing/framing';
import type { Size } from '../geometry';
import type { DetectedPoint, Example } from './detection';

/** What the detection needs: the image as opened, how it is framed, and the examples. */
export interface DetectionRequest {
  blob: Blob;
  image: Size;
  framing: Framing;
  examples: Example[];
}

/** What the page tells the worker: the image it works on, then searches, each replacing the last. */
export type WorkerRequest =
  | { kind: 'open'; blob: Blob; image: Size }
  | { kind: 'search'; id: number; framing: Framing; examples: Example[] }
  | { kind: 'stop' };

/** What the worker tells as a search goes on. */
export type WorkerReply =
  | { kind: 'progress'; id: number; done: number; total: number }
  | { kind: 'found'; id: number; points: DetectedPoint[] }
  | { kind: 'failed'; id: number; message: string };

interface RunningSearch {
  id: number;
  /** What it searches for, to know it again. */
  key: string;
  onProgress: (done: number, total: number) => void;
  resolve: (points: DetectedPoint[] | null) => void;
  reject: (error: Error) => void;
}

/**
 * Runs the detection in a worker, so that the page stays responsive during a search of several
 * seconds. The worker serves one image and keeps what it has computed for it between searches: a
 * new image gets a new worker. A new search replaces the one under way: the examples have changed
 * since.
 */
export class BackgroundDetection {
  #worker: Worker | null = null;
  #blob: Blob | null = null;
  #lastSearchId = 0;
  #running: RunningSearch | null = null;
  /** What the last search to end found, and what it searched for. */
  #lastFound: { key: string; points: DetectedPoint[] } | null = null;

  /** Everything that resembles the examples, most alike first; null when a newer search replaced this one. */
  search(request: DetectionRequest, onProgress: (done: number, total: number) => void): Promise<DetectedPoint[] | null> {
    this.stop();
    const key = JSON.stringify({ framing: request.framing, examples: request.examples });
    // Asked again the same, when the step is shown again or an action undone: found already.
    if (request.blob === this.#blob && key === this.#lastFound?.key) return Promise.resolve(this.#lastFound.points);
    const worker = this.#workerFor(request.blob, request.image);
    const id = ++this.#lastSearchId;
    return new Promise((resolve, reject) => {
      this.#running = { id, key, onProgress, resolve, reject };
      worker.postMessage({ kind: 'search', id, framing: request.framing, examples: request.examples } satisfies WorkerRequest);
    });
  }

  /** Stops the search under way, if any: its promise gives null. */
  stop(): void {
    if (this.#running === null) return;
    this.#running.resolve(null);
    this.#running = null;
    this.#worker?.postMessage({ kind: 'stop' } satisfies WorkerRequest);
  }

  /** Stops the search under way, and lets go of the worker and of all it keeps. */
  close(): void {
    this.stop();
    this.#worker?.terminate();
    this.#worker = null;
    this.#blob = null;
    this.#lastFound = null;
  }

  #workerFor(blob: Blob, image: Size): Worker {
    if (this.#worker !== null && blob === this.#blob) return this.#worker;
    this.close();
    const worker = new Worker(new URL('./detection.worker.ts', import.meta.url), { type: 'module' });
    worker.addEventListener('message', (event: MessageEvent<WorkerReply>) => this.#receive(event.data));
    // A worker that cannot load gives an error without a message.
    worker.addEventListener('error', (event) => this.#fail(event.message || 'The detection worker could not start'));
    worker.addEventListener('messageerror', () => this.#fail('A reply of the detection worker could not be read'));
    worker.postMessage({ kind: 'open', blob, image } satisfies WorkerRequest);
    this.#worker = worker;
    this.#blob = blob;
    return worker;
  }

  #receive(reply: WorkerReply): void {
    const running = this.#running;
    // A reply to a search replaced since is of no use.
    if (running === null || reply.id !== running.id) return;
    if (reply.kind === 'progress') {
      running.onProgress(reply.done, reply.total);
      return;
    }
    this.#running = null;
    if (reply.kind === 'failed') {
      running.reject(new Error(reply.message));
      return;
    }
    this.#lastFound = { key: running.key, points: reply.points };
    running.resolve(reply.points);
  }

  /** An error the worker could not report itself: it may be broken, so the next search starts a new one. */
  #fail(message: string): void {
    const running = this.#running;
    this.#running = null;
    this.close();
    running?.reject(new Error(message));
  }
}
