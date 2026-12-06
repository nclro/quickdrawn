<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import type { BrowserProjectSummary } from '../engine/project/browserProjects';
  import { translation } from '../i18n/translation.svelte';
  import { failureText } from './failureText';
  import { sourceText } from './wallImageText';

  let {
    projects,
    onResume,
    onRemove,
  }: {
    projects: BrowserProjectSummary[];
    onResume: (id: string) => void;
    onRemove: (id: string) => void;
  } = $props();

  /** The project whose removal waits for a confirmation: removed, it cannot be taken up again. */
  let confirmingId: string | null = $state(null);

  const dateFormat = $derived(new Intl.DateTimeFormat(translation.language, { dateStyle: 'long', timeStyle: 'short' }));

  /** Shows an image kept as a blob, for as long as the element is there. */
  function showing(blob: Blob): Attachment<HTMLImageElement> {
    return (image) => {
      const url = URL.createObjectURL(blob);
      image.src = url;
      return () => URL.revokeObjectURL(url);
    };
  }

  function remove(id: string) {
    confirmingId = null;
    onRemove(id);
  }
</script>

{#if projects.length > 0}
  {@const texts = translation.texts.savedProjects}
  <section aria-labelledby="saved-projects-title">
    <h2 id="saved-projects-title">{texts.title}</h2>
    <ul>
      {#each projects as project (project.id)}
        <li>
          {#if project.isReadable}
            <img {@attach showing(project.thumbnail)} alt="" />
            <div class="about">
              <strong>{sourceText(project.source)}</strong>
              <span>{texts.savedAt(dateFormat.format(project.savedAt))}</span>
              <span>{texts.step(translation.texts.steps[project.step])}</span>
            </div>
          {:else}
            <div class="no-thumbnail"></div>
            <div class="about">
              <strong>{texts.unreadable}</strong>
              <span class="unreadable">{failureText(project.failure)}</span>
            </div>
          {/if}
          <div class="actions">
            {#if confirmingId === project.id}
              <span>{texts.confirmRemove}</span>
              <button class="danger" onclick={() => remove(project.id)}>{texts.remove}</button>
              <button onclick={() => (confirmingId = null)}>{texts.cancel}</button>
            {:else}
              {#if project.isReadable}
                <button class="main" onclick={() => onResume(project.id)}>{texts.resume}</button>
              {/if}
              <button onclick={() => (confirmingId = project.id)}>{texts.remove}</button>
            {/if}
          </div>
        </li>
      {/each}
    </ul>
  </section>
{/if}

<style>
  section {
    max-width: 40rem;
    margin: 0 auto 3rem;
  }

  h2 {
    font-size: 1.1rem;
  }

  ul {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    padding: 0;
    list-style: none;
  }

  /* The buttons go under the rest when they need more room, as for the confirmation of a removal. */
  li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 1rem;
    padding: 0.6rem;
    border: 1px solid #ddd;
    border-radius: 0.5rem;
  }

  /* The thumbnail is made twice this size, to stay sharp on fine screens. */
  img,
  .no-thumbnail {
    flex: none;
    width: 120px;
    height: 90px;
    object-fit: contain;
    background: #f3f3f3;
  }

  .about {
    display: flex;
    flex: 1 1 14rem;
    flex-direction: column;
    gap: 0.2rem;
    min-width: 0;
    color: #555;
  }

  .about strong {
    overflow: hidden;
    color: #222;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .unreadable {
    color: #8a1c14;
  }

  .actions {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-left: auto;
  }

  button {
    padding: 0.4rem 0.8rem;
    cursor: pointer;
  }

  button.main,
  button.danger {
    border: none;
    border-radius: 0.3rem;
    color: white;
  }

  button.main {
    background: #2a6fdb;
  }

  button.danger {
    background: #c62828;
  }
</style>
