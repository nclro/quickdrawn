<script lang="ts">
  import { initialFraming, type Framing } from './engine/framing/framing';
  import { openFile } from './engine/open/openFile';
  import type { PdfFile } from './engine/open/pdf';
  import { OpenFileError, type OpenFileFailure, type WallImage } from './engine/open/wallImage';
  import { languageName, languages, translation } from './i18n/translation.svelte';
  import OpenFilePanel from './ui/OpenFilePanel.svelte';
  import PdfPagePicker from './ui/PdfPagePicker.svelte';
  import FramingEditor from './ui/FramingEditor.svelte';

  /** What the main area shows: the choice of a file, the pages of a PDF, or the framing of the wall image. */
  type Screen =
    | { name: 'openFile' }
    | { name: 'pdfPages'; pdf: PdfFile }
    | { name: 'framing'; wallImage: WallImage; framing: Framing };
  type Failure = OpenFileFailure | { reason: 'unexpected'; message: string };
  type Task = 'opening' | 'extracting';

  let screen: Screen = $state({ name: 'openFile' });
  let runningTask: Task | null = $state(null);
  let failure: Failure | null = $state(null);

  $effect(() => {
    document.documentElement.lang = translation.language;
  });

  /** Runs a task of the engine, and shows its failure instead of losing it. */
  async function run(task: Task, work: () => Promise<Screen>) {
    failure = null;
    runningTask = task;
    try {
      screen = await work();
    } catch (error) {
      showFailure(error);
    } finally {
      runningTask = null;
    }
  }

  function showFailure(error: unknown) {
    console.error(error);
    failure = error instanceof OpenFileError ? error.failure : { reason: 'unexpected', message: String(error) };
  }

  function openChosenFile(file: File) {
    run('opening', async () => {
      const opened = await openFile(file);
      return opened.kind === 'image' ? framingScreen(opened.wallImage) : { name: 'pdfPages', pdf: opened.pdf };
    });
  }

  /** Once the image is taken, the PDF is closed: another page of it makes another project. */
  function takeFromPdf(pdf: PdfFile, takeImage: () => Promise<WallImage>) {
    run('extracting', async () => {
      const wallImage = await takeImage();
      pdf.close();
      return framingScreen(wallImage);
    });
  }

  function framingScreen(wallImage: WallImage): Screen {
    return { name: 'framing', wallImage, framing: initialFraming(wallImage) };
  }

  /** The pages are taken off the screen first, so that they stop asking the PDF for thumbnails. */
  function startAgain() {
    const previousScreen = screen;
    failure = null;
    screen = { name: 'openFile' };
    if (previousScreen.name === 'pdfPages') previousScreen.pdf.close();
  }

  /** Firefox would open a file dropped beside the drop zone in place of QuickDrawn, losing the work. */
  function refuseDrop(event: DragEvent) {
    if (event.defaultPrevented) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'none';
  }

  function progressText(task: Task): string {
    const texts: Record<Task, string> = {
      opening: translation.texts.openFile.opening,
      extracting: translation.texts.pdf.extracting,
    };
    return texts[task];
  }

  /** Only the failures that carry a detail need a case: the others are named after their text. */
  function failureText(failure: Failure): string {
    const texts = translation.texts.failures;
    switch (failure.reason) {
      case 'unsupportedFormat':
        return texts.unsupportedFormat(failure.format);
      case 'unexpected':
        return texts.unexpected(failure.message);
      default:
        return texts[failure.reason];
    }
  }
</script>

<svelte:window ondragover={refuseDrop} ondrop={refuseDrop} />

<header>
  <h1>QuickDrawn</h1>
  <p>{translation.texts.tagline}</p>
  {#if screen.name !== 'openFile' && runningTask === null}
    <button onclick={startAgain}>{translation.texts.openFile.anotherFile}</button>
  {/if}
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

<main>
  {#if failure}
    <p class="failure" role="alert">{failureText(failure)}</p>
  {/if}
  {#if runningTask}
    <p class="progress">{progressText(runningTask)}</p>
  {/if}
  <!-- Kept while a task runs, so that a failed extraction does not read the pages of the PDF again. -->
  <div class="screen" inert={runningTask !== null}>
    {#if screen.name === 'openFile'}
      <OpenFilePanel onFile={openChosenFile} />
    {:else if screen.name === 'pdfPages'}
      {@const pdf = screen.pdf}
      <PdfPagePicker
        {pdf}
        onImage={(pageNumber, imageIndex) => takeFromPdf(pdf, () => pdf.extractImage(pageNumber, imageIndex))}
        onWholePage={(pageNumber) => takeFromPdf(pdf, () => pdf.drawPage(pageNumber))}
      />
    {:else}
      <FramingEditor wallImage={screen.wallImage} bind:framing={screen.framing} onFailure={showFailure} />
    {/if}
  </div>
</main>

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

  header p {
    flex: 1;
    margin: 0;
    color: #555;
  }

  nav button[aria-pressed='true'] {
    font-weight: bold;
  }

  main {
    flex: 1;
    min-height: 0;
    overflow: auto;
    padding: 1rem 1.5rem;
  }

  .failure {
    padding: 0.75rem 1rem;
    border-radius: 0.4rem;
    background: #fdecea;
    color: #8a1c14;
  }

  .progress {
    color: #666;
  }

  /* Only there to make the screen inert: it must not change the layout. */
  .screen {
    display: contents;
  }
</style>
