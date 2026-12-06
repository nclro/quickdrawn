<script lang="ts">
  import { BackgroundDetection } from './engine/detection/backgroundDetection';
  import type { DetectionSettings } from './engine/detection/detection';
  import type { Framing } from './engine/framing/framing';
  import { openFile } from './engine/open/openFile';
  import type { PdfFile } from './engine/open/pdf';
  import { OpenFileError, sourceBaseName, type WallImage } from './engine/open/wallImage';
  import { BrowserProjects, type BrowserProjectSummary } from './engine/project/browserProjects';
  import { linesBasis, newProject, STEPS, type Project, type Step } from './engine/project/project';
  import { projectFile, projectFileName } from './engine/project/projectFile';
  import { exportCheck, exportedPlan, planArchive } from './engine/export/planExport';
  import { planImage } from './engine/export/planImage';
  import type { Wall } from './engine/lines/wall';
  import type { WallProfiles } from './engine/profiles/profiles';
  import type { WallRoutes } from './engine/routes/wallRoutes';
  import { ProjectReadingError } from './engine/project/projectFormat';
  import { emphasisedParts } from './i18n/emphasis';
  import { languageName, languages, translation } from './i18n/translation.svelte';
  import OpenFilePanel from './ui/OpenFilePanel.svelte';
  import PdfPagePicker from './ui/PdfPagePicker.svelte';
  import DetectionEditor from './ui/DetectionEditor.svelte';
  import FramingEditor from './ui/FramingEditor.svelte';
  import LinesEditor from './ui/LinesEditor.svelte';
  import ProfilesEditor from './ui/ProfilesEditor.svelte';
  import RoutesEditor from './ui/RoutesEditor.svelte';
  import SavedProjects from './ui/SavedProjects.svelte';
  import { downloadFile } from './ui/download';
  import { exportRefusalText, failureText, type Failure, type StorageFailureReason } from './ui/failureText';
  import { ProjectLines } from './ui/projectLines.svelte';
  import { ProjectProfiles } from './ui/projectProfiles.svelte';
  import { ProjectRoutes } from './ui/projectRoutes.svelte';
  import { ProjectPanels } from './ui/projectPanels';
  import { ProjectSaver, type SaveReport } from './ui/projectSaver';
  import { UndoHistory } from './ui/undoHistory.svelte';

  /**
   * What the steps share, made once for the project: the wall image decoded, the search that keeps
   * what it has compared, and the panels found, so that coming back to a step does not do it again.
   */
  type ProjectTools = { picture: Promise<ImageBitmap>; backgroundDetection: BackgroundDetection; panels: ProjectPanels };
  type ProjectScreen = {
    name: 'project';
    step: Step;
    wallImage: WallImage;
    tools: ProjectTools;
    /** The writing of the project in the browser: null when the browser refused to keep it. */
    saver: ProjectSaver | null;
    framing: Framing;
    detection: DetectionSettings;
    /** The lines traced from the points of the detection, then corrected. */
    lines: ProjectLines;
    profiles: ProjectProfiles;
    routes: ProjectRoutes;
    /** One for each step: undoing in a step only undoes what was done in it. */
    histories: {
      framing: UndoHistory<Framing>;
      detection: UndoHistory<DetectionSettings>;
      lines: UndoHistory<Wall>;
      profiles: UndoHistory<WallProfiles>;
      routes: UndoHistory<WallRoutes>;
    };
  };
  /** What the main area shows: the choice of a file, the pages of a PDF, or a step of the work on the wall image. */
  type Screen = { name: 'openFile' } | { name: 'pdfPages'; pdf: PdfFile } | ProjectScreen;
  type Task = 'opening' | 'extracting';

  let screen: Screen = $state({ name: 'openFile' });
  let runningTask: Task | null = $state(null);
  let failure: Failure | null = $state(null);
  /** Whether the help of the step shown is open, under the header. */
  let isHelpShown = $state(false);
  const browserProjects = new BrowserProjects();
  /** The projects kept in the browser, listed on the screen where a file is chosen. */
  let savedProjects: BrowserProjectSummary[] = $state([]);
  /** Whether the project file is being made: a second click would download it twice. */
  let isPreparingDownload = $state(false);
  /** Whether the export is being made, its image above all: a second click would export it twice. */
  let isPreparingExport = $state(false);
  /** Whether the export was refused: what refuses it is told, as it is corrected, until nothing does. */
  let isExportRefused = $state(false);
  const exportRefusal = $derived.by(() => (isExportRefused && screen.name === 'project' ? exportCheck(projectNow(screen)).refusal : null));
  const saveReport: SaveReport = {
    onWritten: () => {
      if (failure?.reason === 'saveFailed') failure = null;
    },
    onFailure: (error) => showStorageFailure('saveFailed', error),
  };

  listSavedProjects();

  // The project open is written in the browser soon after each change, the step shown included.
  $effect(() => {
    if (screen.name === 'project') screen.saver?.later(projectNow(screen));
  });

  $effect(() => {
    document.documentElement.lang = translation.language;
  });

  // Once nothing refuses the export, a refusal no longer comes back without a click: the step of
  // the lines, for one, brings them up to date when shown.
  $effect(() => {
    if (exportRefusal === null) isExportRefused = false;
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
    failure =
      error instanceof OpenFileError || error instanceof ProjectReadingError
        ? error.failure
        : { reason: 'unexpected', message: String(error) };
  }

  function showStorageFailure(reason: StorageFailureReason, error: unknown) {
    console.error(error);
    failure = { reason, message: String(error) };
  }

  function openChosenFile(file: File) {
    run('opening', async () => {
      const opened = await openFile(file);
      switch (opened.kind) {
        case 'image':
          return keptProjectScreen(newProject(opened.wallImage));
        case 'project':
          return keptProjectScreen(opened.project);
        case 'pdf':
          return { name: 'pdfPages', pdf: opened.pdf };
      }
    });
  }

  /**
   * Once the project is made, the PDF is closed: another page of it makes another project. Until
   * then, a failure leaves its pages to choose from.
   */
  function takeFromPdf(pdf: PdfFile, takeImage: () => Promise<WallImage>) {
    run('extracting', async () => {
      const wallImage = await takeImage();
      const next = await keptProjectScreen(newProject(wallImage));
      pdf.close();
      return next;
    });
  }

  function resume(id: string) {
    run('opening', async () => projectScreen(await browserProjects.load(id), id));
  }

  function removeSavedProject(id: string) {
    browserProjects.remove(id).then(listSavedProjects, showFailure);
  }

  function listSavedProjects() {
    browserProjects.list().then(
      (list) => (savedProjects = list),
      (error: unknown) => showStorageFailure('listFailed', error),
    );
  }

  /**
   * A new project, or one opened from a file, is first kept in the browser, as a project of its own.
   * If the browser refuses, the work goes on all the same, without being kept: it can be downloaded.
   */
  async function keptProjectScreen(project: Project): Promise<Screen> {
    try {
      return projectScreen(project, await browserProjects.create(project));
    } catch (error) {
      showStorageFailure('keepFailed', error);
      return projectScreen(project, null);
    }
  }

  /** Under the id it is kept under in the browser, or null when the browser refused to keep it. */
  function projectScreen(project: Project, id: string | null): Screen {
    const { wallImage, work } = project;
    return {
      name: 'project',
      step: work.step,
      wallImage,
      tools: projectTools(wallImage),
      saver: id === null ? null : new ProjectSaver(browserProjects, id, project, saveReport),
      framing: work.framing,
      detection: work.detection,
      lines: new ProjectLines(work.wall, work.areLinesUpToDate ? linesBasis(work.framing, work.detection) : null),
      profiles: new ProjectProfiles(work.profiles),
      routes: new ProjectRoutes(work.routes),
      histories: {
        framing: new UndoHistory(),
        detection: new UndoHistory(),
        lines: new UndoHistory(),
        profiles: new UndoHistory(),
        routes: new UndoHistory(),
      },
    };
  }

  /**
   * The project as it is now, out of the proxies of Svelte: it is written as it is. Its lines are up
   * to date when they follow the framing and the detection as they are now.
   */
  function projectNow(project: ProjectScreen): Project {
    const framing = $state.snapshot(project.framing);
    const detection = $state.snapshot(project.detection);
    return {
      wallImage: $state.snapshot(project.wallImage),
      work: {
        step: project.step,
        framing,
        detection,
        wall: project.lines.wall,
        areLinesUpToDate: project.lines.adaptedTo === linesBasis(framing, detection),
        profiles: project.profiles.current,
        routes: project.routes.current,
      },
    };
  }

  async function downloadProject(project: ProjectScreen) {
    const now = projectNow(project);
    isPreparingDownload = true;
    try {
      downloadFile(await projectFile(now), projectFileName(now.wallImage.source));
    } catch (error) {
      showFailure(error);
    } finally {
      isPreparingDownload = false;
    }
  }

  /** The plan and its lines for the site, in one archive: the plan, the image it is drawn over, and the list of the routes loaded. */
  async function exportPlan(project: ProjectScreen) {
    const { wallImage, work } = projectNow(project);
    const check = exportCheck({ wallImage, work });
    if (check.refusal !== null) {
      isExportRefused = true;
      return;
    }
    isPreparingExport = true;
    try {
      const image = await planImage(await project.tools.picture, work.framing, check.framed.image);
      const archive = await planArchive(exportedPlan(check.wall, work.profiles, check.framed), image, work.routes, new Date());
      downloadFile(archive, `${sourceBaseName(wallImage.source)}.zip`);
    } catch (error) {
      showFailure(error);
    } finally {
      isPreparingExport = false;
    }
  }

  /** Written at once when the page is hidden: the tab may be closed next. */
  function saveWhenHidden() {
    if (document.visibilityState === 'hidden' && screen.name === 'project') screen.saver?.now();
  }

  /**
   * The previous screen is taken off first, so that it stops using what is then closed. The list of
   * the projects kept waits for the project closed to be written: taken up before, it would come
   * back as it was before its last change.
   */
  async function startAgain() {
    const previousScreen = screen;
    failure = null;
    savedProjects = [];
    screen = { name: 'openFile' };
    if (previousScreen.name === 'pdfPages') previousScreen.pdf.close();
    if (previousScreen.name === 'project') {
      closeTools(previousScreen.tools);
      await previousScreen.saver?.now();
    }
    listSavedProjects();
  }

  function projectTools(wallImage: WallImage): ProjectTools {
    const picture = createImageBitmap(wallImage.blob);
    // Reported here, once: each step shows the image, and would report it again whenever shown.
    picture.catch(showFailure);
    return { picture, backgroundDetection: new BackgroundDetection(), panels: new ProjectPanels(picture, { width: wallImage.width, height: wallImage.height }) };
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
</script>

<svelte:window ondragover={refuseDrop} ondrop={refuseDrop} />
<svelte:document onvisibilitychange={saveWhenHidden} />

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
  {#if screen.name === 'project' && runningTask === null}
    {@const project = screen}
    <button title={translation.texts.project.downloadTitle} disabled={isPreparingDownload} onclick={() => downloadProject(project)}>
      {translation.texts.project.download}
    </button>
    <button title={translation.texts.project.exportTitle} disabled={isPreparingExport} onclick={() => exportPlan(project)}>
      {translation.texts.project.export}
    </button>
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
  {#if exportRefusal}
    <p class="failure" role="alert">{exportRefusalText(exportRefusal)}</p>
  {/if}
  {#if runningTask}
    <p class="progress">{progressText(runningTask)}</p>
  {/if}
  <!-- Kept while a task runs, so that a failed extraction does not read the pages of the PDF again. -->
  <div class="screen" inert={runningTask !== null}>
    {#if screen.name === 'openFile'}
      <OpenFilePanel onFile={openChosenFile} />
      <SavedProjects projects={savedProjects} onResume={resume} onRemove={removeSavedProject} />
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
        {:else if project.step === 'lines'}
          <LinesEditor
            wallImage={project.wallImage}
            picture={project.tools.picture}
            framing={project.framing}
            detection={project.detection}
            backgroundDetection={project.tools.backgroundDetection}
            lines={project.lines}
            history={project.histories.lines}
          />
        {:else if project.step === 'profiles'}
          <ProfilesEditor
            wallImage={project.wallImage}
            picture={project.tools.picture}
            framing={project.framing}
            wall={project.lines.wall}
            panels={project.tools.panels}
            profiles={project.profiles}
            history={project.histories.profiles}
          />
        {:else}
          <RoutesEditor
            wallImage={project.wallImage}
            picture={project.tools.picture}
            framing={project.framing}
            wall={project.lines.wall}
            routes={project.routes}
            history={project.histories.routes}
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
