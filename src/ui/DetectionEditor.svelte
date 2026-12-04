<script lang="ts">
  import type { BackgroundDetection } from '../engine/detection/backgroundDetection';
  import {
    isSameBox,
    keptByCrop,
    shownPoints,
    withDecision,
    withDoubtfulValidated,
    withoutDecision,
    withoutExample,
    type DecidedPoint,
    type DetectedPoint,
    type DetectionSettings,
    type Example,
    type PointBox,
    type PointKind,
    type ShownPoint,
  } from '../engine/detection/detection';
  import { pointFromUprightBox } from '../engine/detection/workingArea';
  import { toUprightBox, type Framing } from '../engine/framing/framing';
  import { clamp, rectangleContains, rectangleFromCorners, type CentredBox, type Point, type Rectangle, type Size } from '../engine/geometry';
  import type { WallImage } from '../engine/open/wallImage';
  import { translation } from '../i18n/translation.svelte';
  import Slider from './Slider.svelte';
  import UndoButtons from './UndoButtons.svelte';
  import type { UndoHistory } from './undoHistory.svelte';
  import { INITIAL_VIEW, rectangleToScreen, toImage, type View } from './viewTransform';
  import WallView from './WallView.svelte';

  let {
    wallImage,
    picture,
    framing,
    settings = $bindable(),
    backgroundDetection,
    history,
  }: {
    wallImage: WallImage;
    /** The wall image decoded, once for the project. */
    picture: Promise<ImageBitmap>;
    framing: Framing;
    settings: DetectionSettings;
    /** Kept with the project: coming back to this step finds what it has already compared. */
    backgroundDetection: BackgroundDetection;
    history: UndoHistory<DetectionSettings>;
  } = $props();

  /** The colour of each kind, on the image and on the button that chooses it, where white is written on it. */
  const KIND_COLOURS: Record<PointKind, string> = {
    quickdraw: '#1976d2',
    anchor: '#8e24aa',
  };
  /** The buttons that choose the kind worked on, in their order. */
  const KIND_BUTTONS: PointKind[] = ['anchor', 'quickdraw'];
  const DOUBTFUL_COLOUR = '#fb8c00';
  const REMOVED_COLOUR = '#757575';
  const POINT_LINE_WIDTH = 1.5;
  const EXAMPLE_LINE_WIDTH = 3;
  /** The box being drawn, or the one the menu is about. */
  const MARKED_BOX_COLOUR = 'white';
  const MARKED_BOX_DASH = [4, 3];
  /** A box drawn narrower than this, in screen pixels, is a slip of the mouse. */
  const MIN_DRAWN_SIDE = 3;
  /** Between the menu and the box it is about, in screen pixels. */
  const MENU_GAP = 6;
  /** The sensitivity is a share, from 0 to 1, moved by hundredths: one step per percent shown. */
  const SENSITIVITY_STEP = 0.01;

  /** What a click is on, of the kind chosen: an example, a point removed, or a point shown. */
  type ClickTarget =
    | { about: 'example'; box: Example }
    | { about: 'removedPoint'; box: DecidedPoint }
    | { about: 'point'; box: ShownPoint };
  /** What the menu asks about: what was clicked, or a box just drawn, to add as a point or as an example. */
  type MenuTarget = ClickTarget | { about: 'drawnBox'; box: PointBox };

  let wallView: WallView;
  let view: View = $state.raw(INITIAL_VIEW);
  let pointer = $state.raw<Point | null>(null);
  /**
   * The kind chosen: the boxes drawn are of this kind, the slider sets its sensitivity, and only
   * its boxes answer the clicks. The points of the other kind stay as they are.
   */
  let chosenKind: PointKind = $state('anchor');
  /** Shift held: the main button draws a box instead of moving the plan. */
  let isShiftHeld = $state(false);
  /** Everything that resembles the examples, from the last search. */
  let points = $state.raw<DetectedPoint[]>([]);
  let isSearching = $state(false);
  /**
   * How far the search under way has gone, from 0 to 1, once it has compared one of several
   * examples; otherwise null. A search that compares a single example has nothing to count.
   */
  let searchShare = $state<number | null>(null);
  /** Why the last search failed, until one succeeds. */
  let searchFailure = $state<string | null>(null);
  /** The box being drawn, from its first corner to the pointer, in pixels of the canvas. */
  let drawnBox = $state.raw<{ start: Point; end: Point } | null>(null);
  /** What the menu over the image is about, while it is shown. */
  let menu = $state.raw<MenuTarget | null>(null);
  let menuWidth = $state(0);
  let menuHeight = $state(0);

  // What the crop keeps of the settings, as plain values: read many times for each drawing and at
  // each step of the slider, they are not read through the proxies of Svelte, which costs.
  const examples = $derived(keptByCrop($state.snapshot(settings.examples), framing, wallImage));
  const decidedPoints = $derived(keptByCrop($state.snapshot(settings.decidedPoints), framing, wallImage));
  const removedPoints = $derived(decidedPoints.filter(({ decision }) => decision === 'removed'));
  const shown = $derived(shownPoints(points, decidedPoints, settings.sensitivity));
  const percent = $derived(new Intl.NumberFormat(translation.language, { style: 'percent' }));
  const statusText = $derived.by(() => {
    const texts = translation.texts.detection;
    if (isSearching) return searchShare === null ? texts.searching : texts.searchingShare(percent.format(searchShare));
    if (searchFailure !== null) return texts.searchFailed(searchFailure);
    if (examples.length === 0 && shown.length === 0) return texts.noExamples;
    const count = (kind: PointKind) => shown.filter((point) => point.kind === kind).length;
    const doubtful = shown.filter((point) => point.isDoubtful).length;
    return texts.counts(count('quickdraw'), count('anchor'), doubtful);
  });
  /** Shift held or a box being drawn: a cross. Over a box that answers the click: a hand pointing. Elsewhere, the plan moves. */
  const toolCursor = $derived.by(() => {
    if (isShiftHeld || drawnBox !== null) return 'crosshair';
    if (pointer !== null && clickTarget(pointer) !== null) return 'pointer';
    return 'grab';
  });

  // Searched again whenever the examples kept by the crop or the framing change, and when this step
  // is shown again, which finds at once what the last search found; the sensitivity only chooses
  // among the points found, at once.
  $effect(() => {
    const request = {
      blob: wallImage.blob,
      image: { width: wallImage.width, height: wallImage.height },
      framing: $state.snapshot(framing),
      examples,
    };
    searchShare = null;
    if (request.examples.length === 0) {
      points = [];
      isSearching = false;
      searchFailure = null;
      return;
    }
    isSearching = true;
    backgroundDetection
      .search(request, (done, total) => (searchShare = total > 1 ? done / total : null))
      .then((found) => {
        if (found === null) return;
        points = found;
        isSearching = false;
        searchFailure = null;
      })
      .catch((error: unknown) => {
        console.error(error);
        // Found for other examples: shown, they could be validated or removed by mistake.
        points = [];
        isSearching = false;
        searchFailure = String(error);
      });
    return () => backgroundDetection.stop();
  });

  // The menu closes once what it is about is no longer there as it was: after a new search, when
  // another kind is chosen, or when the sensitivity changes that point.
  $effect(() => {
    if (menu !== null && !isStillOffered(menu)) menu = null;
  });

  function isStillOffered(target: MenuTarget): boolean {
    if (target.box.kind !== chosenKind) return false;
    switch (target.about) {
      case 'drawnBox':
        return true;
      case 'example':
        return examples.some((example) => isSameBox(example, target.box));
      case 'removedPoint':
        return removedPoints.some((point) => isSameBox(point, target.box));
      case 'point':
        return shown.some(
          (point) => isSameBox(point, target.box) && point.isDoubtful === target.box.isDoubtful && point.isDrawn === target.box.isDrawn,
        );
    }
  }

  /** The box of an example or of a point, in pixels of the canvas. */
  function screenBox(box: CentredBox): Rectangle {
    return rectangleToScreen(view, toUprightBox(box, framing, wallImage));
  }

  /** Shift held, the main button draws a box; otherwise it moves the plan. */
  function startBox(point: Point, withShift: boolean): boolean {
    if (!withShift) return false;
    menu = null;
    drawnBox = { start: point, end: point };
    return true;
  }

  function extendBox(end: Point) {
    if (drawnBox !== null) drawnBox = { ...drawnBox, end };
  }

  function finishBox(end: Point) {
    if (drawnBox === null) return;
    const { start } = drawnBox;
    drawnBox = null;
    const onScreen = rectangleFromCorners(start, end);
    if (onScreen.width < MIN_DRAWN_SIDE || onScreen.height < MIN_DRAWN_SIDE) return;
    const uprightBox = rectangleFromCorners(toImage(view, start), toImage(view, end));
    const point = pointFromUprightBox(chosenKind, uprightBox, framing, wallImage);
    if (point !== null) menu = { about: 'drawnBox', box: point };
  }

  /** Under a place of the canvas, of the kind chosen: an example first, then a point removed, then a point shown. */
  function clickTarget(place: Point): ClickTarget | null {
    const isUnder = (box: PointBox) => box.kind === chosenKind && rectangleContains(screenBox(box), place);
    const example = examples.find(isUnder);
    if (example) return { about: 'example', box: example };
    const removedPoint = removedPoints.find(isUnder);
    if (removedPoint) return { about: 'removedPoint', box: removedPoint };
    const point = shown.find(isUnder);
    return point ? { about: 'point', box: point } : null;
  }

  /** A click elsewhere closes the menu. */
  function openMenu(place: Point) {
    menu = clickTarget(place);
  }

  /** The settings now, as a plain value: kept in the history, they must not follow the later changes. */
  function currentSettings(): DetectionSettings {
    return $state.snapshot(settings);
  }

  /** Does what was chosen in the menu, then closes it. */
  function choose(action: () => void) {
    history.record(currentSettings);
    action();
    menu = null;
  }

  function addDrawnPoint(point: PointBox) {
    settings.decidedPoints = withDecision(settings.decidedPoints, { ...point, isDrawn: true }, 'validated');
  }

  function addExample(example: Example) {
    settings.examples = [...settings.examples, example];
  }

  function removeExample(example: Example) {
    settings.examples = withoutExample(settings.examples, example);
  }

  /** A doubtful point is validated, a sure one becomes doubtful. */
  function switchDoubt(point: ShownPoint) {
    settings.decidedPoints = withDecision(settings.decidedPoints, point, point.isDoubtful ? 'validated' : 'doubtful');
  }

  function validateDoubtful(kind: PointKind) {
    settings.decidedPoints = withDoubtfulValidated(settings.decidedPoints, shown, kind);
  }

  /** Forgets that the point was removed: it is shown again if found. */
  function putBack(point: DecidedPoint) {
    settings.decidedPoints = withoutDecision(settings.decidedPoints, point);
  }

  /** A point drawn is forgotten; a point found stays removed, and shown so, to be put back if need be. */
  function removePoint(point: ShownPoint) {
    settings.decidedPoints = point.isDrawn
      ? withoutDecision(settings.decidedPoints, point)
      : withDecision(settings.decidedPoints, point, 'removed');
  }

  function setSensitivity(sensitivity: number) {
    history.record(currentSettings, `sensitivity of ${chosenKind}`);
    settings.sensitivity = { ...settings.sensitivity, [chosenKind]: sensitivity };
  }

  /** Under the box it is about, or above it when there is no room below, always inside the canvas. */
  function menuPlace(box: Rectangle, canvasSize: Size): Point {
    const below = box.top + box.height + MENU_GAP;
    const top = below + menuHeight <= canvasSize.height ? below : box.top - MENU_GAP - menuHeight;
    return {
      x: clamp(box.left, 0, Math.max(0, canvasSize.width - menuWidth)),
      y: clamp(top, 0, Math.max(0, canvasSize.height - menuHeight)),
    };
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') menu = null;
    if (event.key === 'Shift') isShiftHeld = true;
  }

  function handleKeyUp(event: KeyboardEvent) {
    if (event.key === 'Shift') isShiftHeld = false;
  }

  /** The first choice of the menu takes the keyboard: Enter chooses it, Tab goes to the next ones. */
  function takeFocus(button: HTMLButtonElement) {
    button.focus();
  }

  // Made anew whenever what it draws changes: the view paints it at its next frame.
  const drawOverlay = $derived.by(() => {
    const pointBoxes = shown.map((point) => ({
      box: screenBox(point),
      colour: point.isDoubtful ? DOUBTFUL_COLOUR : KIND_COLOURS[point.kind],
    }));
    const removedBoxes = removedPoints.map(screenBox);
    const exampleBoxes = examples.map((example) => ({ box: screenBox(example), colour: KIND_COLOURS[example.kind] }));
    const markedBox = drawnBox !== null ? rectangleFromCorners(drawnBox.start, drawnBox.end) : menu !== null ? screenBox(menu.box) : null;
    return (context: CanvasRenderingContext2D) => {
      for (const { box, colour } of pointBoxes) strokeBox(context, box, colour, POINT_LINE_WIDTH);
      for (const box of removedBoxes) {
        strokeBox(context, box, REMOVED_COLOUR, POINT_LINE_WIDTH);
        drawCross(context, box);
      }
      for (const { box, colour } of exampleBoxes) strokeBox(context, box, colour, EXAMPLE_LINE_WIDTH);
      if (markedBox !== null) {
        context.setLineDash(MARKED_BOX_DASH);
        strokeBox(context, markedBox, MARKED_BOX_COLOUR, POINT_LINE_WIDTH);
        context.setLineDash([]);
      }
    };
  });

  function strokeBox(context: CanvasRenderingContext2D, box: Rectangle, colour: string, lineWidth: number) {
    context.strokeStyle = colour;
    context.lineWidth = lineWidth;
    context.strokeRect(box.left, box.top, box.width, box.height);
  }

  function drawCross(context: CanvasRenderingContext2D, box: Rectangle) {
    context.beginPath();
    context.moveTo(box.left, box.top);
    context.lineTo(box.left + box.width, box.top + box.height);
    context.moveTo(box.left + box.width, box.top);
    context.lineTo(box.left, box.top + box.height);
    context.stroke();
  }
</script>

<!-- Shift let go in another window is never seen here. -->
<svelte:window onkeydown={handleKeyDown} onkeyup={handleKeyUp} onblur={() => (isShiftHeld = false)} />

<WallView
  bind:this={wallView}
  help={translation.texts.detection.help}
  {wallImage}
  {picture}
  {framing}
  fitContent={framing.crop}
  bind:view
  bind:pointer
  {toolCursor}
  {drawOverlay}
  onToolPress={startBox}
  onToolDrag={extendBox}
  onToolRelease={finishBox}
  onClick={openMenu}
>
  {#snippet toolbar()}
    <UndoButtons {history} current={currentSettings} onRestore={(previous) => (settings = previous)} />
    <div class="kinds" role="group" aria-label={translation.texts.detection.kindButtons}>
      {#each KIND_BUTTONS as kind (kind)}
        <button class="kind" style:--kind-colour={KIND_COLOURS[kind]} aria-pressed={chosenKind === kind} onclick={() => (chosenKind = kind)}>
          {translation.texts.detection[kind]}
        </button>
      {/each}
    </div>
    <Slider
      label={translation.texts.detection.sensitivity}
      min={0}
      max={1}
      step={SENSITIVITY_STEP}
      value={settings.sensitivity[chosenKind]}
      valueText={percent.format(settings.sensitivity[chosenKind])}
      accentColour={KIND_COLOURS[chosenKind]}
      onChange={setSensitivity}
    />
    <button onclick={() => wallView.fitToWindow()}>{translation.texts.detection.fitToWindow}</button>
    <span class="status" class:failed={searchFailure !== null} role="status" title={statusText}>{statusText}</span>
  {/snippet}

  {#snippet overImage(canvasSize: Size)}
    {#if isSearching}
      <!-- The status in the toolbar says it to screen readers. -->
      <div class="searching" aria-hidden="true"></div>
    {/if}
    {#if menu !== null}
      {@const target = menu}
      {@const texts = translation.texts.detection}
      {@const place = menuPlace(screenBox(target.box), canvasSize)}
      {#key target}
        <div
          class="menu"
          role="group"
          aria-label={texts.menu}
          style:left="{place.x}px"
          style:top="{place.y}px"
          bind:offsetWidth={menuWidth}
          bind:offsetHeight={menuHeight}
        >
          {#if target.about === 'drawnBox'}
            <button {@attach takeFocus} onclick={() => choose(() => addDrawnPoint(target.box))}>{texts.addPoint[target.box.kind]}</button>
            <button onclick={() => choose(() => addExample(target.box))}>{texts.addExample}</button>
          {:else if target.about === 'point'}
            {@const kind = target.box.kind}
            {@const doubtfulCount = shown.filter((point) => point.kind === kind && point.isDoubtful).length}
            <button {@attach takeFocus} onclick={() => choose(() => switchDoubt(target.box))}>
              {target.box.isDoubtful ? texts.validate : texts.makeDoubtful}
            </button>
            {#if target.box.isDoubtful && doubtfulCount > 1}
              <button onclick={() => choose(() => validateDoubtful(kind))}>{texts.validateDoubtful[kind](doubtfulCount)}</button>
            {/if}
            <button onclick={() => choose(() => removePoint(target.box))}>{texts.remove}</button>
          {:else if target.about === 'removedPoint'}
            <button {@attach takeFocus} onclick={() => choose(() => putBack(target.box))}>{texts.putBack}</button>
          {:else}
            <button {@attach takeFocus} onclick={() => choose(() => removeExample(target.box))}>{texts.removeExample}</button>
          {/if}
          <button onclick={() => (menu = null)}>{texts.close}</button>
        </div>
      {/key}
    {/if}
  {/snippet}
</WallView>

<style>
  .kinds {
    display: flex;
    gap: 0.4rem;
  }

  /* Chosen, filled with the colour of its kind; otherwise only edged with it. */
  .kind {
    padding: 0.2rem 0.8rem;
    border: 2px solid var(--kind-colour);
    border-radius: 4px;
    background: white;
    color: #333;
    font: inherit;
    cursor: pointer;
  }

  .kind[aria-pressed='true'] {
    background: var(--kind-colour);
    color: white;
    font-weight: bold;
  }

  .menu {
    position: absolute;
    display: flex;
    flex-direction: column;
    padding: 0.25rem;
    border-radius: 6px;
    background: white;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
  }

  .menu button {
    padding: 0.3rem 0.8rem;
    border: none;
    border-radius: 4px;
    background: none;
    font: inherit;
    text-align: left;
    white-space: nowrap;
    cursor: pointer;
  }

  .menu button:hover,
  .menu button:focus-visible {
    background: #e3f2fd;
  }

  /* Slides along the top of the image while the search runs, where the eyes are. Only shown after a
     moment: a search that needs no new comparison would end with a flash. */
  .searching {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 8px;
    overflow: hidden;
    background: rgba(255, 255, 255, 0.3);
    pointer-events: none;
    animation: appear 0.2s 0.3s both;
  }

  .searching::before {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    left: -30%;
    width: 30%;
    background: #1e88e5;
    animation: slide 1.2s ease-in-out infinite;
  }

  @keyframes appear {
    from {
      opacity: 0;
    }
  }

  @keyframes slide {
    to {
      left: 100%;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .searching::before {
      left: 0;
      width: 100%;
      animation: none;
    }
  }

  /* Its text changes with the search, its place does not: otherwise the toolbar could wrap or unwrap,
     and move the image under the pointer while a box is being drawn. */
  .status {
    flex: 1 0 22em;
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    text-align: right;
    color: #555;
    font-variant-numeric: tabular-nums;
  }
  /* The colour of the failures shown by the application. */
  .status.failed {
    color: #8a1c14;
  }
</style>
