<script lang="ts">
  import { BackgroundDetection } from './engine/detection/backgroundDetection';
  import { initialDetectionSettings, type DetectionSettings } from './engine/detection/detection';
  import { initialFraming, type Framing } from './engine/framing/framing';
  import type { Wall } from './engine/lines/wall';
  import { openFile } from './engine/open/openFile';
  import type { PdfFile } from './engine/open/pdf';
  import { OpenFileError, type OpenFileFailure, type WallImage } from './engine/open/wallImage';
  import { emphasisedParts } from './i18n/emphasis';
  import { languageName, languages, translation } from './i18n/translation.svelte';
  import OpenFilePanel from './ui/OpenFilePanel.svelte';
  import PdfPagePicker from './ui/PdfPagePicker.svelte';
  import DetectionEditor from './ui/DetectionEditor.svelte';
  import FramingEditor from './ui/FramingEditor.svelte';
  import LinesEditor from './ui/LinesEditor.svelte';
  import { ProjectLines } from './ui/projectLines.svelte';
  import { UndoHistory } from './ui/undoHistory.svelte';

  /** The steps of the work on a wall image, in their order. */
  const STEPS = ['framing', 'detection', 'lines'] as const;
  type Step = (typeof STEPS)[number];
  /**
   * What the steps share, made once for the project: the wall image decoded, and the search that
   * keeps what it has compared, so that coming back to a step does not do it again.
   */
  type ProjectTools = { picture: Promise<ImageBitmap>; backgroundDetection: BackgroundDetection };
  /** What the main area shows: the choice of a file, the pages of a PDF, or a step of the work on the wall image. */
  type Screen =
    | { name: 'openFile' }
    | { name: 'pdfPages'; pdf: PdfFile }
    | {
        name: 'project';
        step: Step;
        wallImage: WallImage;
        tools: ProjectTools;
        framing: Framing;
        detection: DetectionSettings;
        /** The lines traced from the points of the detection, then corrected. */
        lines: ProjectLines;
        /** One for each step: undoing in a step only undoes what was done in it. */
        histories: { framing: UndoHistory<Framing>; detection: UndoHistory<DetectionSettings>; lines: UndoHistory<Wall> };
      };
  type Failure = OpenFileFailure | { reason: 'unexpected'; message: string };
  type Task = 'opening' | 'extracting';

  let screen: Screen = $state({ name: 'openFile' });
  let runningTask: Task | null = $state(null);
  let failure: Failure | null = $state(null);
  /** Whether the help of the step shown is open, under the header. */
  let isHelpShown = $state(false);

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
      return opened.kind === 'image' ? projectScreen(opened.wallImage) : { name: 'pdfPages', pdf: opened.pdf };
    });
  }

  /** Once the image is taken, the PDF is closed: another page of it makes another project. */
  function takeFromPdf(pdf: PdfFile, takeImage: () => Promise<WallImage>) {
    run('extracting', async () => {
      const wallImage = await takeImage();
      pdf.close();
      return projectScreen(wallImage);
    });
  }

  function projectScreen(wallImage: WallImage): Screen {
    return {
      name: 'project',
      step: 'framing',
      wallImage,
      tools: projectTools(wallImage),
      framing: initialFraming(wallImage),
      detection: initialDetectionSettings(),
      lines: new ProjectLines(),
      histories: { framing: new UndoHistory(), detection: new UndoHistory(), lines: new UndoHistory() },
    };
  }

  /** The previous screen is taken off first, so that it stops using what is then closed. */
  function startAgain() {
    const previousScreen = screen;
    failure = null;
    screen = { name: 'openFile' };
    if (previousScreen.name === 'pdfPages') previousScreen.pdf.close();
    if (previousScreen.name === 'project') closeTools(previousScreen.tools);
  }

  function projectTools(wallImage: WallImage): ProjectTools {
    const picture = createImageBitmap(wallImage.blob);
    // Reported here, once: each step shows the image, and would report it again whenever shown.
    picture.catch(showFailure);
    return { picture, backgroundDetection: new BackgroundDetection() };
  }

  function closeTools({ picture, backgroundDetection }: ProjectTools) {
    backgroundDetection.close();
    // An image that could not be decoded has nothing to close, and was reported when it failed.
    picture.then(
      (bitmap) => bitmap.close(),
      () => undefined,
    );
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
  {#if screen.name === 'project'}
    <button aria-expanded={isHelpShown} aria-controls="help" title={translation.texts.help.title} onclick={() => (isHelpShown = !isHelpShown)}>
      {translation.texts.help.button}
    </button>
  {/if}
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
  {#if screen.name === 'project' && isHelpShown}
    <section id="help" aria-label={translation.texts.help.title}>
      {#each translation.texts[screen.step].help as line (line)}
        <p>
          {#each emphasisedParts(line) as part, index (index)}
            {#if part.style === 'strong'}<strong>{part.text}</strong>{:else if part.style === 'emphasis'}<em>{part.text}</em>{:else}{part.text}{/if}
          {/each}
        </p>
      {/each}
      <button onclick={() => (isHelpShown = false)}>{translation.texts.help.close}</button>
    </section>
  {/if}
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
      {@const project = screen}
      <div class="project">
        <nav class="steps" aria-label={translation.texts.steps.label}>
          {#each STEPS as step (step)}
            <button aria-current={project.step === step ? 'step' : undefined} onclick={() => (project.step = step)}>
              {translation.texts.steps[step]}
            </button>
          {/each}
        </nav>
        {#if project.step === 'framing'}
          <FramingEditor
            wallImage={project.wallImage}
            picture={project.tools.picture}
            bind:framing={project.framing}
            history={project.histories.framing}
          />
        {:else if project.step === 'detection'}
          <DetectionEditor
            wallImage={project.wallImage}
            picture={project.tools.picture}
            framing={project.framing}
            backgroundDetection={project.tools.backgroundDetection}
            bind:settings={project.detection}
            history={project.histories.detection}
          />
        {:else}
          <LinesEditor
            wallImage={project.wallImage}
            picture={project.tools.picture}
            framing={project.framing}
            detection={project.detection}
            backgroundDetection={project.tools.backgroundDetection}
            lines={project.lines}
            history={project.histories.lines}
          />
        {/if}
      </div>
    {/if}
  </div>
</main>

<style>
  header {
    position: relative;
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

  /* Over the top of the step, under the button that opens it. */
  #help {
    position: absolute;
    top: calc(100% + 0.25rem);
    right: 1.5rem;
    z-index: 1;
    max-width: min(32rem, 90vw);
    padding: 0.75rem 1rem;
    border: 1px solid #ccc;
    border-radius: 6px;
    background: white;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
    text-align: right;
  }

  #help p {
    margin: 0 0 0.6rem;
    color: #333;
    line-height: 1.4;
    text-align: left;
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

  .project {
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  .steps {
    display: flex;
    gap: 0.25rem;
    margin-bottom: 0.75rem;
    border-bottom: 1px solid #ddd;
  }

  .steps button {
    padding: 0.4rem 1rem;
    border: none;
    border-bottom: 3px solid transparent;
    background: none;
    font: inherit;
    cursor: pointer;
  }

  .steps button[aria-current='step'] {
    border-bottom-color: #1e88e5;
    font-weight: bold;
  }
</style>
