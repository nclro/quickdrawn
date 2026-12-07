<script lang="ts" generics="State">
  import { translation } from '../i18n/translation.svelte';
  import type { UndoHistory } from './undoHistory.svelte';

  /** Undoes and redoes the actions of a step: with its buttons, or with Ctrl+Z, then Ctrl+Y or Ctrl+Shift+Z. */
  let {
    history,
    current,
    onRestore,
  }: {
    history: UndoHistory<State>;
    /** Takes the state of the step now, as a plain value: only when there is something to undo or redo. */
    current: () => State;
    /** Puts the step back in a state undone or redone. */
    onRestore: (state: State) => void;
  } = $props();

  function undo() {
    const previous = history.undo(current);
    if (previous !== null) onRestore(previous);
  }

  function redo() {
    const next = history.redo(current);
    if (next !== null) onRestore(next);
  }

  /** Cmd stands for Ctrl on a Mac. In a field typed in, the keys undo the typing, as anywhere else. */
  function handleKeyDown(event: KeyboardEvent) {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || isTypedIn(event.target)) return;
    const key = event.key.toLowerCase();
    if (key === 'z' && !event.shiftKey) undo();
    else if (key === 'y' || key === 'z') redo();
    else return;
    // The browser would undo on its own as well, in a field of the page, such as a slider.
    event.preventDefault();
  }

  function isTypedIn(target: EventTarget | null): boolean {
    return target instanceof HTMLTextAreaElement || (target instanceof HTMLInputElement && (target.type === 'text' || target.type === 'number'));
  }
</script>

<svelte:window onkeydown={handleKeyDown} />

<div class="undo-buttons" role="group" aria-label={translation.texts.undo.label}>
  <button disabled={!history.canUndo} title={translation.texts.undo.undoTitle} onclick={undo}>{translation.texts.undo.undo}</button>
  <button disabled={!history.canRedo} title={translation.texts.undo.redoTitle} onclick={redo}>{translation.texts.undo.redo}</button>
</div>

<style>
  .undo-buttons {
    display: flex;
    gap: 0.25rem;
  }
</style>
