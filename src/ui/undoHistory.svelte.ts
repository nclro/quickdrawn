/** At most this many actions of a step can be undone: the oldest are forgotten. */
const MAX_UNDOABLE = 100;
/**
 * Changes made by the same control less than this apart, in milliseconds, make one action: the drag
 * of a slider, a turn of the wheel on it, an arrow key held down.
 */
const JOINING_DELAY_MS = 1000;

/**
 * The actions of one step that can be undone, and those undone that can be done again, kept as the
 * states of the step around them, plain values. Kept with the project, it lasts while another step
 * is shown.
 */
export class UndoHistory<State> {
  #undoable: State[] = $state.raw([]);
  #redoable: State[] = $state.raw([]);
  /** The control that made the last change, and when: a change it makes soon after joins that one. */
  #lastChange: { control: string; time: number } | null = null;

  get canUndo(): boolean {
    return this.#undoable.length > 0;
  }

  get canRedo(): boolean {
    return this.#redoable.length > 0;
  }

  /**
   * Keeps the state before a change, to come back to it; what was undone can no longer be done
   * again. A change made by a control, such as a slider, joins the one it has just made: undoing
   * them goes back to the state before both. The state is only taken when a new action starts.
   */
  record(takeBefore: () => State, control?: string): void {
    const now = Date.now();
    const last = this.#lastChange;
    const joinsLast = control !== undefined && last?.control === control && now - last.time < JOINING_DELAY_MS;
    this.#lastChange = control === undefined ? null : { control, time: now };
    if (joinsLast) return;
    this.#undoable = [...this.#undoable, takeBefore()].slice(-MAX_UNDOABLE);
    this.#redoable = [];
  }

  /** The state before the last action, or null when there is none; the current one is then taken, to redo it. */
  undo(takeCurrent: () => State): State | null {
    const previous = this.#undoable.at(-1);
    if (previous === undefined) return null;
    this.#undoable = this.#undoable.slice(0, -1);
    this.#redoable = [...this.#redoable, takeCurrent()];
    this.#lastChange = null;
    return previous;
  }

  /** The state after the last action undone, or null when there is none; the current one is then taken, to undo it again. */
  redo(takeCurrent: () => State): State | null {
    const next = this.#redoable.at(-1);
    if (next === undefined) return null;
    this.#redoable = this.#redoable.slice(0, -1);
    this.#undoable = [...this.#undoable, takeCurrent()];
    this.#lastChange = null;
    return next;
  }
}
