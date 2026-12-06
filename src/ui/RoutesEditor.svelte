<script lang="ts">
  import type { Framing } from '../engine/framing/framing';
  import { rectangleAround, type Point, type Size } from '../engine/geometry';
  import { anchorNames, branchAnchorNames } from '../engine/lines/anchorNames';
  import { measuresWithDiscs } from '../engine/lines/discs';
  import { EMPTY_WALL, isTopRope, mainPath, type FramedImage, type Wall } from '../engine/lines/wall';
  import type { WallImage } from '../engine/open/wallImage';
  import { readRouteFile, RouteFileError } from '../engine/routes/routeFile';
  import { overlaps, routedStretches, routeSizes, routeTraits } from '../engine/routes/sideBySide';
  import { isError, loadedRouteFile, placedRoutes, withColourNamed, type PlacedRoute, type RouteAlert, type WallRoutes } from '../engine/routes/wallRoutes';
  import { translation } from '../i18n/translation.svelte';
  import { markedSquare } from './canvasDrawing';
  import PlanMenu from './PlanMenu.svelte';
  import type { ProjectRoutes } from './projectRoutes.svelte';
  import RouteAlerts, { type ListedAlert } from './RouteAlerts.svelte';
  import { colourText, routeDetails, routeFileFailureText, routeText } from './routeTexts';
  import { clickedAt, drawRoutesScene, routesSceneOf, type RoutesDrawing } from './routesScene';
  import RouteSwatch from './RouteSwatch.svelte';
  import Slider from './Slider.svelte';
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

  /** The size of the discs and of the traits can be chosen from half that of the site to twice it. */
  const MIN_SIZE_FACTOR = 0.5;
  const MAX_SIZE_FACTOR = 2;
  const SIZE_FACTOR_STEP = 0.05;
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
  // Each part of the routes apart, as the history keeps them: a change of the size alone places no route again.
  const loaded = $derived(routes.current.file);
  const colourNames = $derived(routes.current.colourNames);
  // The text was read when it was loaded, and when the project was opened: it reads again.
  const routeFile = $derived(loaded === null ? null : readRouteFile(loaded.text));
  const placedNow = $derived(
    loaded === null || routeFile === null ? { placed: [], alerts: [] } : placedRoutes(routeFile, current.lines, discs, names, loaded.anchorNames, colourNames),
  );
  const menuRoute = $derived(menu === null || menu.routeKey === null ? undefined : placedNow.placed.find(({ key }) => key === menu?.routeKey));
  const sizes = $derived(routeSizes(discs, spacing, routes.current.sizeFactor));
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
  const topRopeLines = $derived(new Set(current.lines.filter((line) => isTopRope(line, upright)).map(({ id }) => id)));
  // What is drawn, in the upright image: a move or a zoom of the view only puts it on the screen again.
  const drawing: RoutesDrawing = $derived.by(() => {
    const paths = current.lines.flatMap((line) => {
      const disc = discs.get(line.id);
      return line.paths.map((path) => ({
        places: [...(disc === undefined ? [] : [disc]), ...path.flatMap((id) => upright.get(id)?.at ?? [])],
        isTopRope: topRopeLines.has(line.id),
      }));
    });
    const sceneDiscs = current.lines.flatMap(({ id, number }) => {
      const centre = discs.get(id);
      const lineRoutes = placedNow.placed.filter(({ lineId }) => lineId === id);
      return centre === undefined ? [] : [{ lineId: id, number, centre, routes: lineRoutes.map(({ colours }) => colours.map(({ hex }) => hex)) }];
    });
    const branchNames = branchAnchorNames(current.lines, names);
    const anchors = [...names.keys()].flatMap((id) => {
      const anchor = upright.get(id);
      return anchor === undefined ? [] : [{ box: rectangleAround({ centre: anchor.at, size: anchor.size }), name: branchNames.get(id) ?? null }];
    });
    const traits = routeTraits(placedNow.placed, stretches, sizes.traitSpacing);
    return { traits, paths, discs: sceneDiscs, anchors, topRopeLines, sizes };
  });
  const scene = $derived(routesSceneOf(drawing, view, menuRoute?.key ?? null, alertPlace));
  const statusText = $derived.by(() => {
    const texts = translation.texts.routes;
    if (discs.size === 0) return texts.noLines;
    if (loaded === null || routeFile === null) return texts.noFile;
    return texts.loaded(loaded.name, routeFile.routes.length);
  });
  const toolCursor = $derived(pointer !== null && clickedAt(scene, pointer) !== null ? 'pointer' : 'grab');

  /** The routes now, kept as they are in the history: they are never changed, only replaced. */
  function currentRoutes(): WallRoutes {
    return routes.current;
  }

  /** Takes new routes, if they are new, and keeps those before to undo. Changes by the same control, such as the slider, make one action. */
  function change(next: WallRoutes, control?: string) {
    if (next === routes.current) return;
    history.record(currentRoutes, control);
    routes.current = next;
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

  /** The name of the anchor a route ends on, when it is not that of the main path of its line. */
  function endingOf(route: PlacedRoute): string | null {
    const line = lineById.get(route.lineId)!;
    return route.path === mainPath(line) ? null : (names.get(route.path.at(-1)!) ?? null);
  }

  function lineNumber(lineId: number): number {
    return lineById.get(lineId)!.number;
  }

  function alertText(alert: RouteAlert): string {
    const texts = translation.texts.routes.alertList;
    switch (alert.kind) {
      case 'sameNumber':
        return texts.sameNumber(alert.number, alert.lineIds.length);
      case 'noLine':
        return texts.noLine(alert.route.fileLine, routeText(alert.route, null), alert.route.line);
      case 'unknownColour':
        return texts.unknownColour(alert.route.fileLine, alert.colour);
      case 'unnamedColour':
        return texts.unnamedColour(alert.hex);
      case 'sameColour':
        return texts.sameColour(lineNumber(alert.lineId), colourText(alert.routes[0]!.colours), alert.routes.map(({ written }) => written.fileLine));
      case 'noPath':
      case 'severalPaths': {
        const { written, colours, lineId } = alert.route;
        return texts[alert.kind](written.fileLine, routeText(written, colours), lineNumber(lineId), alert.anchor);
      }
      case 'anchorChanged':
        return texts.anchorChanged(alert.route.written.fileLine, routeText(alert.route.written, alert.route.colours), alert.anchor, alert.nameNow);
      case 'lineWithoutRoute':
        return texts.lineWithoutRoute(lineNumber(alert.lineId));
      case 'overlap':
        return texts.overlap(alert.lineIds.map(lineNumber).sort((first, second) => first - second));
    }
  }

  /** The place of the plan an alert is about: the disc of its line, or where traits overlap; none for a line the plan does not have. */
  function placeOf(alert: RouteAlert): Point | null {
    switch (alert.kind) {
      case 'noLine':
        return null;
      case 'unknownColour':
        return alert.lineId === null ? null : (discs.get(alert.lineId) ?? null);
      case 'sameNumber':
      case 'unnamedColour':
        return discs.get(alert.lineIds[0]!) ?? null;
      case 'sameColour':
      case 'lineWithoutRoute':
        return discs.get(alert.lineId) ?? null;
      case 'anchorChanged':
      case 'noPath':
      case 'severalPaths':
        return discs.get(alert.route.lineId) ?? null;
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
    <button onclick={() => wallView.fitToWindow()}>{texts.fitToWindow}</button>
    <span title={texts.sizeTitle}>
      <Slider
        label={texts.size}
        min={MIN_SIZE_FACTOR}
        max={MAX_SIZE_FACTOR}
        step={SIZE_FACTOR_STEP}
        value={routes.current.sizeFactor}
        valueText={texts.sizeValue(routes.current.sizeFactor)}
        onChange={(sizeFactor) => change({ ...routes.current, sizeFactor }, 'size')}
      />
    </span>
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
    {#if menu !== null}
      {@const target = menu}
      {@const line = lineById.get(target.lineId)}
      {#if line !== undefined}
        {@const lineRoutes = placedNow.placed.filter(({ lineId }) => lineId === line.id)}
        {@const instructions = routeFile?.lineInstructions.get(line.number) ?? []}
        {#key target}
          <PlanMenu label={texts.menu} about={markedSquare(toScreen(view, target.at))} {canvasSize}>
            <p class="caption">{texts.lineCaption(line.number, lineRoutes.length)}</p>
            {#if instructions.length > 0}
              <p class="caption">{texts.lineInstructions(instructions)}</p>
            {/if}
            {#each lineRoutes as route, index (index)}
              {@const ending = endingOf(route)}
              <button class="route" aria-pressed={route.key === target.routeKey} onclick={() => (menu = { ...target, routeKey: route.key })}>
                <span class="summary">
                  <RouteSwatch colours={route.colours.map(({ hex }) => hex)} />
                  {routeText(route.written, route.colours)}
                  {#if route.written.name !== null}<span class="detail">{route.written.name}</span>{/if}
                </span>
                {#each routeDetails(route.written, ending) as detail, detailIndex (detailIndex)}
                  <span class="detail more">{detail}</span>
                {/each}
              </button>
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
        onName={(hex, name) => change(withColourNamed(routes.current, hex, name))}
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
