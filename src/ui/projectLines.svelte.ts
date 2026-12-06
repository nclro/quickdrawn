import type { Wall } from '../engine/lines/wall';

/**
 * The lines of a project: its wall, kept as a plain value, out of the proxies of Svelte. Replaced
 * whole at each change, even at each move of a drag, and read many times for each drawing, it is
 * neither copied nor watched point by point.
 */
export class ProjectLines {
  /** Null until the lines are first traced. */
  wall: Wall | null = $state.raw(null);
  /** What the lines were last adapted to, as linesBasis writes it; null when that is not known. */
  adaptedTo: string | null = $state.raw(null);

  constructor(wall: Wall | null, adaptedTo: string | null) {
    this.wall = wall;
    this.adaptedTo = adaptedTo;
  }
}
