<script lang="ts">
  import type { Framing } from '../engine/framing/framing';
  import { rectangleAround, type Point, type Size } from '../engine/geometry';
  import { anchorNames } from '../engine/lines/anchorNames';
  import { measuresWithDiscs } from '../engine/lines/discs';
  import { sectionNames, wallPitches } from '../engine/lines/pitches';
  import { EMPTY_WALL, idsOnLines, isTopRopePath, pointById, type FramedImage, type Wall } from '../engine/lines/wall';
  import { sourceBaseName, type WallImage } from '../engine/open/wallImage';
  import { readRouteFile, RouteFileError } from '../engine/routes/routeFile';
  import { routeTemplate } from '../engine/routes/routeTemplate';
  import { overlaps, pitchLabels, routedStretches, routeSizes, routeTraits } from '../engine/routes/sideBySide';
  import { isError, loadedRouteFile, routeCount, routesOfList, type RouteAlert, type WallRoutes } from '../engine/routes/wallRoutes';
  import { translation } from '../i18n/translation.svelte';
  import { markedSquare } from './canvasDrawing';
  import CommentTip from './CommentTip.svelte';
  import { downloadFile } from './download';
  import PlanMenu from './PlanMenu.svelte';
  import type { ProjectRoutes } from './projectRoutes.svelte';
  import RouteAlerts, { type ListedAlert } from './RouteAlerts.svelte';
  import { colourText, routeDetails, routeFileFailureText, routeText } from './routeTexts';
  import { clickedAt, drawRoutesScene, HIT_DISTANCE, routesSceneOf, type RoutesDrawing } from './routesScene';
  import RouteSwatch from './RouteSwatch.svelte';
  import UndoButtons from './UndoButtons.svelte';
  import type { UndoHistory } from './undoHistory.svelte';
  import { INITIAL_VIEW, toImage, toScreen, type View } from './viewTransform';
  import WallView from './WallView.svelte';

  let {
    wallImage,
    picture,
    framing,
    wall,
    routes,
    history,
  }: {
    wallImage: WallImage;
    /** The wall image decoded, once for the project. */
    picture: Promise<ImageBitmap>;
    framing: Framing;
    /** The lines traced and corrected at the step of the lines; null when they never were. */
    wall: Wall | null;
    /** Kept with the project. */
    routes: ProjectRoutes;
    history: UndoHistory<WallRoutes>;
  } = $props();

  /** The place of an alert is shown with this many spacings of the wall around it. */
  const SHOWN_SPACINGS = 5;

  /** The menu of the routes of a line, opened on its disc or on one of its routes, and the route chosen in it. */
  type Menu = { lineId: number; routeKey: string | null; at: Point };

  let wallView: WallView;
  let fileInput: HTMLInputElement;
  let view: View = $state.raw(INITIAL_VIEW);
  let pointer = $state.raw<Point | null>(null);
  let menu = $state.raw<Menu | null>(null);
  let isAlertsOpen = $state(false);
  /** The place of the alert shown last, ringed on the plan. */
  let alertPlace = $state.raw<Point | null>(null);
  /** The list of routes chosen last, when it could not be loaded: what was wrong in it, or why the browser could not read it. */
  let loadFailure = $state.raw<{ fileName: string; problem: RouteFileError | { unreadable: string } } | null>(null);

  const framed: FramedImage = $derived({ image: { width: wallImage.width, height: wallImage.height }, framing: $state.snapshot(framing) });
  const current = $derived(wall ?? EMPTY_WALL);
  const { upright, spacing, discs } = $derived(measuresWithDiscs(current, framed));
  const lineById = $derived(new Map(current.lines.map((line) => [line.id, line])));
  const names = $derived(anchorNames(current));
  const pitchesOfWall = $derived(wallPitches(current, names));
  /** The pitches of each line, by the id of the line. */
  const pitchesOfLine = $derived(new Map(pitchesOfWall.map(({ line, pitches }) => [line.id, pitches])));
  const loaded = $derived(routes.current.file);
  // The text was read when it was loaded, and when the project was opened: it reads again.
  const placedNow = $derived(routesOfList(loaded, pitchesOfWall, discs));
  const menuRoute = $derived(menu === null || menu.routeKey === null ? undefined : placedNow.placed.find(({ key }) => key === menu?.routeKey));
  const sizes = $derived(routeSizes(discs, spacing));
  const stretches = $derived(routedStretches(placedNow.placed, upright, discs));
  const alerts: RouteAlert[] = $derived([
    ...placedNow.alerts,
    ...overlaps(stretches, discs, sizes).map(({ at, lineIds }) => ({ kind: 'overlap' as const, at, lineIds })),
  ]);
  const listedAlerts = $derived(alerts.map((alert) => ({ alert, text: alertText(alert), place: placeOf(alert) })));
  const errorAlerts = $derived(listedAlerts.filter(({ alert }) => isError(alert)));
  const warningAlerts = $derived(listedAlerts.filter(({ alert }) => !isError(alert)));
  /** The list of the alerts shows only when there is something to tell: an alert, or a list of routes that could not be loaded. */
  const hasAlerts = $derived(loadFailure !== null || listedAlerts.length > 0);
  const isAlertsShown = $derived(isAlertsOpen && hasAlerts);
  /** The names of the pitches, beside their traits. */
  const labels = $derived(pitchLabels(sectionNames(pitchesOfWall, discs, names, upright), stretches, sizes.traitSpacing));
  // What is drawn, in the upright image: a move or a zoom of the view only puts it on the screen again.
  const drawing: RoutesDrawing = $derived.by(() => {
    const paths = current.lines.flatMap((line) => {
      const disc = discs.get(line.id);
      return line.paths.map((path) => ({
        places: [...(disc === undefined ? [] : [disc]), ...path.flatMap((id) => upright.get(id)?.at ?? [])],
        isTopRope: isTopRopePath(path, upright),
      }));
    });
    const sceneDiscs = current.lines.flatMap(({ id, number, comment }) => {
      const centre = discs.get(id);
      const fromFoot = placedNow.placed.filter(({ lineId, isFromDisc }) => lineId === id && isFromDisc);
      return centre === undefined ? [] : [{ lineId: id, number, centre, routes: fromFoot.map(({ colours }) => colours.map(({ hex }) => hex)), comment }];
    });
    const anchors = [...names].flatMap(([id, name]) => {
      const anchor = upright.get(id);
      if (anchor === undefined) return [];
      return [{ box: rectangleAround({ centre: anchor.at, size: anchor.size }), name, comment: pointById(current, id)?.comment ?? null }];
    });
    const onLines = idsOnLines(current.lines);
    const commentedPoints = current.points.flatMap(({ id, comment }) => {
      const at = upright.get(id)?.at;
      return comment === null || at === undefined || !onLines.has(id) || names.has(id) ? [] : [{ at, comment }];
    });
    const traits = routeTraits(placedNow.placed, stretches, sizes.traitSpacing).map((trait) => ({ ...trait, isTopRope: isTopRopePath(trait.route.path, upright) }));
    return { traits, pitchLabels: labels, paths, discs: sceneDiscs, anchors, commentedPoints, sizes };
  });
  const scene = $derived(routesSceneOf(drawing, view, menuRoute?.key ?? null, alertPlace));
  const statusText = $derived.by(() => {
    const texts = translation.texts.routes;
    if (discs.size === 0) return texts.noLines;
    if (loaded === null || placedNow.file === null) return texts.noFile;
    return texts.loaded(loaded.name, routeCount(placedNow.file.routes));
  });
  const toolCursor = $derived(pointer !== null && clickedAt(scene, pointer) !== null ? 'pointer' : 'grab');

  /** The routes now, kept as they are in the history: they are never changed, only replaced. */
  function currentRoutes(): WallRoutes {
    return routes.current;
  }

  /** Takes new routes, if they are new, and keeps those before to undo. */
  function change(next: WallRoutes) {
    if (next === routes.current) return;
    history.record(currentRoutes);
    routes.current = next;
  }

  /** A list of routes to fill in, for the lines as they are, named after the image as the list of the sample is. */
  function downloadTemplate() {
    const imageName = sourceBaseName(wallImage.source);
    const text = routeTemplate(current, { upright, discs }, placedNow.file, imageName, translation.texts.routes.templateExamples, new Date());
    downloadFile(new Blob([text], { type: 'application/json' }), `${imageName}.routes.json`);
  }

  /** Routes undone or done again: the menu about those of now is closed. */
  function restore(previous: WallRoutes) {
    routes.current = previous;
    closeMenu();
  }

  function closeMenu() {
    menu = null;
  }

  /**
   * Loads the list of routes chosen, in place of the one before, with the names of the anchors now.
   * A list that cannot be read is not taken, and the alerts tell why; one that can opens them only
   * if they have something to tell.
   */
  async function load(input: HTMLInputElement) {
    const file = input.files?.[0];
    // Emptied, the field takes the same file again, once changed.
    input.value = '';
    if (file === undefined) return;
    let text: string;
    try {
      text = await file.text();
    } catch (error) {
      // The file was moved, or changed, since it was chosen.
      loadFailure = { fileName: file.name, problem: { unreadable: String(error) } };
      isAlertsOpen = true;
      return;
    }
    try {
      readRouteFile(text);
    } catch (error) {
      if (!(error instanceof RouteFileError)) throw error;
      loadFailure = { fileName: file.name, problem: error };
      isAlertsOpen = true;
      return;
    }
    loadFailure = null;
    change({ ...routes.current, file: loadedRouteFile({ name: file.name, text }, current) });
    isAlertsOpen = listedAlerts.length > 0;
  }

  /** A click on a disc opens the menu of its line; on a route, the same menu, the route chosen. */
  function click(place: Point) {
    closeMenu();
    alertPlace = null;
    const clicked = clickedAt(scene, place);
    if (clicked !== null) menu = { lineId: clicked.lineId, routeKey: clicked.kind === 'route' ? clicked.routeKey : null, at: toImage(view, place) };
  }

  function lineNumber(lineId: number): number {
    return lineById.get(lineId)!.number;
  }

  function alertText(alert: RouteAlert): string {
    const texts = translation.texts.routes.alertList;
    switch (alert.kind) {
      case 'sameNumber':
        return texts.sameNumber(alert.number, alert.lineIds.length);
      case 'noPitch':
        return texts.noPitch(alert.route.fileLine, routeText(alert.route, null), alert.route.pitch);
      case 'colourToChoose':
        return texts.colourToChoose(alert.route.fileLine);
      case 'unknownColour':
        return texts.unknownColour(alert.route.fileLine, alert.colour);
      case 'exampleText':
        return texts.exampleText(alert.fileLine, alert.text);
      case 'unnamedColour':
        return texts.unnamedColour(alert.hex);
      case 'sameColour': {
        const [route] = alert.routes;
        return texts.sameColour(route!.pitch, colourText(route!.colours), alert.routes.map(({ written }) => written.fileLine));
      }
      case 'pitchChanged':
        return texts.pitchChanged(alert.route.fileLine, routeText(alert.route, null), alert.route.pitch, alert.nameNow);
      case 'pitchWithoutRoute': {
        const number = lineNumber(alert.lineId);
        return alert.pitch === String(number) ? texts.lineWithoutRoute(number) : texts.pitchWithoutRoute(alert.pitch);
      }
      case 'overlap':
        return texts.overlap(alert.lineIds.map(lineNumber).sort((first, second) => first - second));
    }
  }

  /** The place of the plan an alert is about: the disc of its line, or where traits overlap; none for a pitch the plan does not have. */
  function placeOf(alert: RouteAlert): Point | null {
    switch (alert.kind) {
      case 'noPitch':
        return null;
      case 'colourToChoose':
      case 'unknownColour':
      case 'exampleText':
      case 'pitchChanged':
        return alert.lineId === null ? null : (discs.get(alert.lineId) ?? null);
      case 'sameNumber':
      case 'unnamedColour':
        return discs.get(alert.lineIds[0]!) ?? null;
      case 'sameColour':
      case 'pitchWithoutRoute':
        return discs.get(alert.lineId) ?? null;
      case 'overlap':
        return alert.at;
    }
  }

  /** Shows the place of an alert, ringed. */
  function showAlert({ place }: ListedAlert) {
    if (place === null || spacing === null) return;
    wallView.showAround(place, SHOWN_SPACINGS * spacing);
    alertPlace = place;
    closeMenu();
  }

  /** Escape closes the menu, or else the alerts. A field keeps it. */
  function handleKeyDown(event: KeyboardEvent) {
    if (event.target instanceof HTMLInputElement || event.key !== 'Escape') return;
    if (menu !== null) closeMenu();
    else if (isAlertsShown) isAlertsOpen = false;
    else return;
    event.preventDefault();
  }

  // Made anew whenever what it draws changes: the view paints it at its next frame.
  const drawOverlay = $derived.by(() => {
    const drawnScene = scene;
    return (context: CanvasRenderingContext2D) => drawRoutesScene(context, drawnScene);
  });
</script>

<svelte:window onkeydown={handleKeyDown} />

<WallView
  bind:this={wallView}
  {wallImage}
  {picture}
  {framing}
  fitContent={framing.crop}
  bind:view
  bind:pointer
  {toolCursor}
  {drawOverlay}
  onToolPress={() => false}
  onToolDrag={() => undefined}
  onToolRelease={() => undefined}
  onClick={click}
>
  {#snippet toolbar()}
    {@const texts = translation.texts.routes}
    <UndoButtons {history} current={currentRoutes} onRestore={restore} />
    <button title={texts.loadTitle} onclick={() => fileInput.click()}>{texts.load}</button>
    <input bind:this={fileInput} type="file" accept=".json,application/json" hidden onchange={(event) => load(event.currentTarget)} />
    <button disabled={discs.size === 0} title={texts.templateTitle} onclick={downloadTemplate}>{texts.template}</button>
    <button onclick={() => wallView.fitToWindow()}>{texts.fitToWindow}</button>
    <!-- A list of routes that could not be loaded counts as an error, until another is. -->
    <button
      class:has-errors={errorAlerts.length > 0 || loadFailure !== null}
      disabled={!hasAlerts}
      aria-expanded={isAlertsShown}
      title={texts.alertsTitle}
      onclick={() => (isAlertsOpen = !isAlertsShown)}>{texts.alerts(errorAlerts.length + (loadFailure === null ? 0 : 1), warningAlerts.length)}</button
    >
    <span class="status" role="status" title={statusText}>{statusText}</span>
  {/snippet}

  {#snippet overImage(canvasSize: Size)}
    {@const texts = translation.texts.routes}
    <CommentTip marks={scene.comments} reach={HIT_DISTANCE} pointer={menu === null ? pointer : null} {canvasSize} />
    {#if menu !== null}
      {@const target = menu}
      {@const line = lineById.get(target.lineId)}
      {#if line !== undefined}
        {@const lineRoutes = placedNow.placed.filter(({ lineId }) => lineId === line.id)}
        {@const linePitches = pitchesOfLine.get(line.id) ?? []}
        {@const writtenLine = placedNow.file?.lines.get(line.number)}
        {#key target}
          <PlanMenu label={texts.menu} about={markedSquare(toScreen(view, target.at))} {canvasSize}>
            <p class="caption">{texts.lineCaption(line.number, routeCount(lineRoutes.map(({ written }) => written)))}</p>
            {#if writtenLine !== undefined && writtenLine.grade !== null}
              <p class="caption">{texts.lineGrade(writtenLine.grade)}</p>
            {/if}
            {#if writtenLine !== undefined && writtenLine.instructions.length > 0}
              <p class="caption">{texts.lineInstructions(writtenLine.instructions)}</p>
            {/if}
            <!-- The routes pitch by pitch, a line of several pitches with the name of each. -->
            {#each linePitches as pitch (pitch.name)}
              {@const pitchRoutes = lineRoutes.filter((route) => route.pitch === pitch.name)}
              {#if linePitches.length > 1 && pitchRoutes.length > 0}
                <p class="caption pitch">{texts.pitchCaption(pitch.name)}</p>
              {/if}
              {#each pitchRoutes as route, index (index)}
                <button class="route" aria-pressed={route.key === target.routeKey} onclick={() => (menu = { ...target, routeKey: route.key })}>
                  <span class="summary">
                    <RouteSwatch colours={route.colours.map(({ hex }) => hex)} />
                    {routeText(route.written, route.colours)}
                    {#if route.written.name !== null}<span class="detail">{route.written.name}</span>{/if}
                  </span>
                  {#each routeDetails(route.written) as detail, detailIndex (detailIndex)}
                    <span class="detail more">{detail}</span>
                  {/each}
                </button>
              {/each}
            {/each}
            <button onclick={closeMenu}>{texts.close}</button>
          </PlanMenu>
        {/key}
      {/if}
    {/if}
    {#if isAlertsShown}
      <RouteAlerts
        failure={loadFailure === null ? null : routeFileFailureText(loadFailure.fileName, loadFailure.problem)}
        errors={errorAlerts}
        warnings={warningAlerts}
        onShow={showAlert}
        onClose={() => (isAlertsOpen = false)}
      />
    {/if}
  {/snippet}
</WallView>

<style>
  .caption {
    max-width: 20rem;
    margin: 0;
    padding: 0.3rem 0.8rem;
    color: #555;
    font-size: 0.9rem;
  }

  /* The name of a pitch, over its routes: in italics, as on the plan. */
  .pitch {
    font-style: italic;
    font-weight: bold;
  }

  /* Each route a little apart from the next: its details are under it, on a line each. */
  .route {
    display: flex;
    flex-direction: column;
    gap: 0.1rem;
  }

  .route + .route {
    margin-top: 0.2rem;
  }

  .summary {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .detail {
    color: #555;
  }

  /* Under the name, after the colour swatch and its gap. */
  .more {
    padding-left: 1.4em;
    font-size: 0.9rem;
  }

  .route[aria-pressed='true'] {
    font-weight: bold;
  }

  /* The colour of the failures shown by the application. */
  .has-errors {
    color: #8a1c14;
  }

  .status {
    flex: 1 0 14em;
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    text-align: right;
    color: #555;
  }
</style>
