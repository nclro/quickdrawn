import type { BrowserProjects } from '../engine/project/browserProjects';
import type { Project } from '../engine/project/project';
import { writtenProject } from '../engine/project/projectFormat';

/** How long to wait after a change before writing the project, in milliseconds: a drag changes it at each move. */
export const SAVE_DELAY_MS = 500;

/** What is told of the writes: each one done, to take back the message of a failure; each one failed. */
export interface SaveReport {
  onWritten: () => void;
  onFailure: (error: unknown) => void;
}

/**
 * Writes the project open in the browser soon after each change: changes that come close together
 * make one write. A project as it was kept is not written again: opened and left as it was, it keeps
 * the date of its last change. The writes are done one after the other; a project that failed to be
 * written waits to be written again, at the next change or when the project is closed.
 */
export class ProjectSaver {
  readonly #projects: Pick<BrowserProjects, 'saveWork'>;
  readonly #id: string;
  readonly #report: SaveReport;
  /** The project last written, as text, to compare with: null after a failure, to write it again. */
  #lastWritten: string | null;
  #waiting: Project | null = null;
  #timer: ReturnType<typeof setTimeout> | undefined;
  #lastWrite: Promise<void> = Promise.resolve();

  constructor(projects: Pick<BrowserProjects, 'saveWork'>, id: string, kept: Project, report: SaveReport) {
    this.#projects = projects;
    this.#id = id;
    this.#lastWritten = writtenText(kept);
    this.#report = report;
  }

  /** Writes the project once no other change has come for SAVE_DELAY_MS. */
  later(project: Project): void {
    this.#waiting = project;
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => void this.now(), SAVE_DELAY_MS);
  }

  /** Writes at once what waits, before the project is closed or the page hidden; tells when every write is done. */
  now(): Promise<void> {
    clearTimeout(this.#timer);
    const project = this.#waiting;
    this.#waiting = null;
    if (project !== null) {
      const text = writtenText(project);
      if (text !== this.#lastWritten) {
        this.#lastWritten = text;
        this.#lastWrite = this.#lastWrite
          .then(() => this.#projects.saveWork(this.#id, project))
          .then(
            () => this.#report.onWritten(),
            (error: unknown) => {
              this.#lastWritten = null;
              this.#waiting ??= project;
              this.#report.onFailure(error);
            },
          );
      }
    }
    return this.#lastWrite;
  }
}

function writtenText(project: Project): string {
  return JSON.stringify(writtenProject(project));
}
