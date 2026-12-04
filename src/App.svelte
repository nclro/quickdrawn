<script lang="ts">
  import { languageName, languages, translation } from './i18n/translation.svelte';

  $effect(() => {
    document.documentElement.lang = translation.language;
  });
</script>

<header>
  <h1>QuickDrawn</h1>
  <p>{translation.texts.tagline}</p>
  <nav aria-label={translation.texts.languageChoice}>
    {#each languages as language (language)}
      <button
        lang={language}
        aria-label={languageName(language)}
        aria-pressed={language === translation.language}
        onclick={() => translation.choose(language)}
      >
        {language.toUpperCase()}
      </button>
    {/each}
  </nav>
</header>

<style>
  header {
    display: flex;
    align-items: baseline;
    gap: 1.5rem;
    padding: 0.75rem 1.5rem;
    border-bottom: 1px solid #ddd;
  }

  h1 {
    margin: 0;
    font-size: 1.4rem;
  }

  p {
    flex: 1;
    margin: 0;
    color: #555;
  }

  button[aria-pressed='true'] {
    font-weight: bold;
  }
</style>
