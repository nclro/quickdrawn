<script lang="ts">
  import { PROJECT_FILE_EXTENSION } from '../engine/project/projectFile';
  import { translation } from '../i18n/translation.svelte';

  let { onFile }: { onFile: (file: File) => void } = $props();

  let isDraggedOver = $state(false);

  function handleChosen(event: Event & { currentTarget: HTMLInputElement }) {
    const file = event.currentTarget.files?.[0];
    // Emptied so that choosing the same file again, after closing it, still counts as a choice.
    event.currentTarget.value = '';
    if (file) onFile(file);
  }

  function handleDragOver(event: DragEvent) {
    event.preventDefault();
    isDraggedOver = true;
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    isDraggedOver = false;
    const file = event.dataTransfer?.files[0];
    if (file) onFile(file);
  }
</script>

<section
  aria-label={translation.texts.openFile.title}
  class:dragged-over={isDraggedOver}
  ondragover={handleDragOver}
  ondragleave={() => (isDraggedOver = false)}
  ondrop={handleDrop}
>
  <h2>{translation.texts.openFile.title}</h2>
  <label class="button">
    {translation.texts.openFile.button}
    <input type="file" accept="image/*,application/pdf,{PROJECT_FILE_EXTENSION}" onchange={handleChosen} />
  </label>
  <p>{translation.texts.openFile.dropHint}</p>
  <p class="hint">{translation.texts.openFile.formats}</p>
</section>

<style>
  section {
    max-width: 40rem;
    margin: 3rem auto;
    padding: 2.5rem;
    border: 2px dashed #bbb;
    border-radius: 0.75rem;
    text-align: center;
  }

  section.dragged-over {
    border-color: #2a6fdb;
    background: #eef4ff;
  }

  h2 {
    margin-top: 0;
    font-size: 1.2rem;
  }

  .button {
    display: inline-block;
    padding: 0.6rem 1.2rem;
    border-radius: 0.4rem;
    background: #2a6fdb;
    color: white;
    cursor: pointer;
  }

  .button:has(input:focus-visible) {
    outline: 2px solid #2a6fdb;
    outline-offset: 2px;
  }

  /* Hidden from sight only: the keyboard still reaches it, and Enter or Space opens the chooser. */
  input {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
  }

  .hint {
    color: #666;
    font-size: 0.9rem;
  }
</style>
