import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UndoHistory } from './undoHistory.svelte';

describe('undo history', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('goes back to the state before each action, then forward again', () => {
    const history = new UndoHistory<number>();
    expect(history.canUndo).toBe(false);
    history.record(() => 1);
    history.record(() => 2);
    expect(history.undo(() => 3)).toBe(2);
    expect(history.undo(() => 2)).toBe(1);
    expect(history.undo(() => 1)).toBeNull();
    expect(history.redo(() => 1)).toBe(2);
    expect(history.redo(() => 2)).toBe(3);
    expect(history.redo(() => 3)).toBeNull();
  });

  it('forgets what was undone once something else is done', () => {
    const history = new UndoHistory<number>();
    history.record(() => 1);
    history.undo(() => 2);
    expect(history.canRedo).toBe(true);
    history.record(() => 1);
    expect(history.canRedo).toBe(false);
  });

  it('makes one action of the changes a control makes in a row, not of those made after a pause or by another', () => {
    const history = new UndoHistory<number>();
    history.record(() => 10, 'slider');
    vi.advanceTimersByTime(500);
    history.record(() => 11, 'slider');
    vi.advanceTimersByTime(500);
    history.record(() => 12, 'slider');
    expect(history.undo(() => 13)).toBe(10);
    expect(history.canUndo).toBe(false);

    history.record(() => 10, 'slider');
    vi.advanceTimersByTime(1500);
    history.record(() => 11, 'slider');
    history.record(() => 12, 'other slider');
    history.record(() => 13);
    history.record(() => 14, 'slider');
    expect([history.undo(() => 15), history.undo(() => 14), history.undo(() => 13), history.undo(() => 12), history.undo(() => 11)]).toEqual([14, 13, 12, 11, 10]);
  });

  it('starts a new action after an undo, even from the same control', () => {
    const history = new UndoHistory<number>();
    history.record(() => 10, 'slider');
    history.undo(() => 11);
    history.record(() => 10, 'slider');
    history.record(() => 11, 'slider');
    expect(history.undo(() => 12)).toBe(10);
  });

  it('forgets the oldest actions beyond a hundred', () => {
    const history = new UndoHistory<number>();
    for (let state = 0; state < 150; state++) history.record(() => state);
    let undone = 0;
    while (history.undo(() => -1) !== null) undone++;
    expect(undone).toBe(100);
  });
});
