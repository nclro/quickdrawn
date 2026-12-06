<script lang="ts" module>
  import type { Point } from '../engine/geometry';
  import type { RouteAlert } from '../engine/routes/wallRoutes';

  /** An alert as the list shows it: its text, and the place it is about on the plan, if any. */
  export interface ListedAlert {
    alert: RouteAlert;
    text: string;
    place: Point | null;
  }
</script>

<script lang="ts">
  import { translation } from '../i18n/translation.svelte';

  /**
   * What is wrong with the routes: the list of routes that could not be loaded, then the errors and
   * the warnings. A click on an alert shows its place.
   */
  let {
    failure,
    errors,
    warnings,
    onShow,
    onClose,
  }: {
    /** Why the list of routes chosen last could not be loaded; the routes before stay. */
    failure: string | null;
    errors: ListedAlert[];
    warnings: ListedAlert[];
    onShow: (listed: ListedAlert) => void;
    onClose: () => void;
  } = $props();

  const texts = $derived(translation.texts.routes.alertList);
</script>

<section class="route-alerts" aria-labelledby="route-alerts-title">
  <h3 id="route-alerts-title">{texts.title}</h3>
  {#if failure !== null}
    <p class="failure" role="alert">{failure}</p>
  {/if}
  {#each [{ title: texts.errors, listed: errors, isError: true }, { title: texts.warnings, listed: warnings, isError: false }] as group (group.isError)}
    {#if group.listed.length > 0}
      <h4 class:error={group.isError}>{group.title}</h4>
      <ul>
        {#each group.listed as listed (listed)}
          <li>
            {#if listed.place === null}
              <span>{listed.text}</span>
            {:else}
              <button class="show" title={texts.showTitle} onclick={() => onShow(listed)}>{listed.text}</button>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
  {/each}
  <button onclick={onClose}>{texts.close}</button>
</section>

<style>
  /* Over the top right of the image, like the list of the profiles. */
  .route-alerts {
    position: absolute;
    top: 0.5rem;
    right: 0.5rem;
    max-width: min(30rem, 90%);
    max-height: calc(100% - 1rem);
    overflow-y: auto;
    padding: 0.75rem 1rem;
    border-radius: 6px;
    background: white;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
  }

  h3 {
    margin: 0 0 0.5rem;
    font-size: 1rem;
  }

  h4 {
    margin: 0.75rem 0 0.25rem;
    font-size: 0.95rem;
  }

  /* The colour of the failures shown by the application. */
  h4.error,
  .failure {
    color: #8a1c14;
  }

  ul {
    margin: 0 0 0.5rem;
    padding-left: 1.2rem;
  }

  li {
    margin: 0.2rem 0;
  }

  /* An alert reads as text, and shows its place when clicked; its bullet stays by its first line. */
  .show {
    vertical-align: top;
    padding: 0;
    border: none;
    background: none;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }

  .show:hover,
  .show:focus-visible {
    text-decoration: underline;
  }
</style>
