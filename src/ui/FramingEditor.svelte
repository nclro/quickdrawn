<script lang="ts">
  import { devicePixelRatio } from 'svelte/reactivity/window';
  import {
    cropPartAt,
    keepAll,
    MAX_STRAIGHTENING,
    moveCrop,
    resizeCrop,
    rotationDegrees,
    sameFraming,
    straighten,
    turnQuarter,
    uprightBounds,
    type CropPart,
    type CropSide,
    type Framing,
  } from '../engine/framing/framing';
  import { degreesToRadians, type Point, type Rectangle } from '../engine/geometry';
  import type { WallImage } from '../engine/open/wallImage';
  import { translation } from '../i18n/translation.svelte';
  import { fitView, panBy, rectangleToScreen, toImage, wheelZoomFactor, zoomAt, type View } from './viewTransform';

  let {
    wallImage,
    framing = $bindable(),
    onFailure,
  }: { wallImage: WallImage; framing: Framing; onFailure: (error: unknown) => void } = $props();

  /** How close to a side of the frame the pointer grabs it, in screen pixels. */
  const GRAB_DISTANCE = 8;
  /** Side of the squares drawn on the frame to show where to grab it, in screen pixels. */
  const HANDLE_SIDE = 8;
  /** Spacing of the help lines drawn in the frame, in screen pixels: they show what is upright. */
  const GRID_SPACING = 48;
  const HELP_LINE_COLOUR = 'rgba(255, 255, 255, 0.4)';
  const HELP_LINE_WIDTH = 1;
  const FRAME_COLOUR = 'white';
  const FRAME_LINE_WIDTH = 2;
  /** Laid over what lies outside the frame, to show what will be left out. */
  const OUTSIDE_SHADE = 'rgba(0, 0, 0, 0.5)';
  const STRAIGHTENING_STEP = 0.1;
  /** Mouse buttons, as numbered by PointerEvent.button. */
  const MAIN_BUTTON = 0;
  const MIDDLE_BUTTON = 1;

  /** What the pointer is doing: moving the view, or moving the frame by the part it grabbed. */
  type Drag =
    | { kind: 'view'; last: Point }
    | { kind: 'frame'; grabbed: CropSide[] | 'inside'; start: Point; startFraming: Framing };

  let viewport: HTMLDivElement;
  let canvas: HTMLCanvasElement;
  let bitmap: ImageBitmap | null = $state(null);
  let viewportWidth = $state(0);
  let viewportHeight = $state(0);
  let view: View = $state.raw({ scale: 1, offsetX: 0, offsetY: 0 });
  let drag: Drag | null = $state.raw(null);
  /** Where the pointer is over the canvas, if it is. */
  let pointer: Point | null = $state.raw(null);
  let isSpaceHeld = $state(false);
  /**
   * The framing before the straightening was last changed, and the framing it gave. As long as
   * nothing else changes the framing, a new straightening starts again from the one before: the
   * crop cut by a large angle comes back when the angle is made smaller.
   */
  let lastStraightening: { before: Framing; after: Framing } | null = null;

  const hovered: CropPart = $derived(pointer === null ? 'outside' : partAt(pointer));
  const cursor = $derived.by(() => {
    if (drag?.kind === 'view') return 'grabbing';
    if (drag?.kind === 'frame') return cursorFor(drag.grabbed);
    return isSpaceHeld ? 'grab' : cursorFor(hovered);
  });

  const sourceText = $derived(
    wallImage.source.pdfPageNumber === null
      ? translation.texts.wallImage.fromFile(wallImage.source.fileName)
      : translation.texts.wallImage.fromPdfPage(wallImage.source.fileName, wallImage.source.pdfPageNumber),
  );

  $effect(() => {
    let isCurrent = true;
    createImageBitmap(wallImage.blob)
      .then((decoded) => {
        if (isCurrent) bitmap = decoded;
        else decoded.close();
      })
      .catch(onFailure);
    return () => {
      isCurrent = false;
      bitmap?.close();
      bitmap = null;
    };
  });

  // The whole image is shown once, when the size of the view is first known. Later changes of size
  // (window, toolbar, language) keep the zoom and the place the user chose.
  $effect(() => {
    let hasFitted = false;
    const observer = new ResizeObserver(() => {
      viewportWidth = viewport.clientWidth;
      viewportHeight = viewport.clientHeight;
      if (!hasFitted) {
        fitToWindow();
        hasFitted = true;
      }
    });
    observer.observe(viewport);
    return () => observer.disconnect();
  });

  // Drawn at the next frame of the screen, with the values read here: reading them in the effect
  // itself is what makes Svelte draw again when one of them changes. The pixel density changes when
  // the window moves to another screen: the canvas follows it, or it would turn blurry.
  $effect(() => {
    const drawing = {
      image: bitmap,
      view,
      framing,
      width: viewportWidth,
      height: viewportHeight,
      // Unknown only when the page is built on a server.
      pixelRatio: devicePixelRatio.current ?? 1,
    };
    const frame = requestAnimationFrame(() => draw(drawing));
    return () => cancelAnimationFrame(frame);
  });

  function fitToWindow() {
    view = fitView(uprightBounds(wallImage, rotationDegrees(framing)), { width: viewportWidth, height: viewportHeight });
  }

  function turn(direction: 1 | -1) {
    framing = turnQuarter(framing, direction);
    fitToWindow();
  }

  function setStraightening(degrees: number) {
    const start =
      lastStraightening !== null && sameFraming(lastStraightening.after, framing) ? lastStraightening.before : framing;
    const straightened = straighten(start, degrees, wallImage);
    lastStraightening = { before: start, after: straightened };
    framing = straightened;
  }

  function draw(drawing: {
    image: ImageBitmap | null;
    view: View;
    framing: Framing;
    width: number;
    height: number;
    pixelRatio: number;
  }) {
    const context = canvas.getContext('2d');
    if (!context || !drawing.image) return;
    canvas.width = Math.round(drawing.width * drawing.pixelRatio);
    canvas.height = Math.round(drawing.height * drawing.pixelRatio);
    context.setTransform(drawing.pixelRatio, 0, 0, drawing.pixelRatio, 0, 0);

    context.save();
    context.translate(drawing.view.offsetX, drawing.view.offsetY);
    context.scale(drawing.view.scale, drawing.view.scale);
    context.rotate(degreesToRadians(rotationDegrees(drawing.framing)));
    context.drawImage(drawing.image, -drawing.image.width / 2, -drawing.image.height / 2);
    context.restore();

    const frame = rectangleToScreen(drawing.view, drawing.framing.crop);
    shadeOutside(context, frame, drawing.width, drawing.height);
    drawHelpLines(context, frame);
    drawFrame(context, frame);
  }

  function shadeOutside(context: CanvasRenderingContext2D, frame: Rectangle, width: number, height: number) {
    context.fillStyle = OUTSIDE_SHADE;
    context.beginPath();
    context.rect(0, 0, width, height);
    context.rect(frame.left, frame.top, frame.width, frame.height);
    context.fill('evenodd');
  }

  function drawHelpLines(context: CanvasRenderingContext2D, frame: Rectangle) {
    // On the middle of a pixel, a line one pixel wide is drawn sharp instead of spread over two.
    const toPixelMiddle = (position: number) => Math.round(position) + HELP_LINE_WIDTH / 2;
    context.strokeStyle = HELP_LINE_COLOUR;
    context.lineWidth = HELP_LINE_WIDTH;
    context.beginPath();
    for (let x = frame.left + GRID_SPACING; x < frame.left + frame.width; x += GRID_SPACING) {
      context.moveTo(toPixelMiddle(x), frame.top);
      context.lineTo(toPixelMiddle(x), frame.top + frame.height);
    }
    for (let y = frame.top + GRID_SPACING; y < frame.top + frame.height; y += GRID_SPACING) {
      context.moveTo(frame.left, toPixelMiddle(y));
      context.lineTo(frame.left + frame.width, toPixelMiddle(y));
    }
    context.stroke();
  }

  /** The frame, and the squares to grab it by: at its corners and in the middle of its sides. */
  function drawFrame(context: CanvasRenderingContext2D, frame: Rectangle) {
    context.strokeStyle = FRAME_COLOUR;
    context.lineWidth = FRAME_LINE_WIDTH;
    context.strokeRect(frame.left, frame.top, frame.width, frame.height);
    context.fillStyle = FRAME_COLOUR;
    for (const x of [frame.left, frame.left + frame.width / 2, frame.left + frame.width]) {
      for (const y of [frame.top, frame.top + frame.height / 2, frame.top + frame.height]) {
        if (x !== frame.left + frame.width / 2 || y !== frame.top + frame.height / 2) {
          context.fillRect(x - HANDLE_SIDE / 2, y - HANDLE_SIDE / 2, HANDLE_SIDE, HANDLE_SIDE);
        }
      }
    }
  }

  /** The part of the frame at a point of the canvas. */
  function partAt(point: Point): CropPart {
    return cropPartAt(rectangleToScreen(view, framing.crop), point, GRAB_DISTANCE);
  }

  function cursorFor(part: CropPart): string {
    if (part === 'inside') return 'move';
    if (part === 'outside') return 'grab';
    const isHorizontal = part.includes('left') || part.includes('right');
    const isVertical = part.includes('top') || part.includes('bottom');
    if (isHorizontal && isVertical) {
      const isMainDiagonal = part.includes('left') === part.includes('top');
      return isMainDiagonal ? 'nwse-resize' : 'nesw-resize';
    }
    return isHorizontal ? 'ew-resize' : 'ns-resize';
  }

  function pointerPosition(event: MouseEvent): Point {
    const bounds = canvas.getBoundingClientRect();
    return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  }

  function handlePointerDown(event: PointerEvent) {
    if (event.button !== MAIN_BUTTON && event.button !== MIDDLE_BUTTON) return;
    // Keeps the drag from selecting the text of the page, and the middle button from scrolling it.
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    const point = pointerPosition(event);
    const movesView = event.button === MIDDLE_BUTTON || isSpaceHeld;
    const part = partAt(point);
    drag =
      movesView || part === 'outside'
        ? { kind: 'view', last: point }
        : { kind: 'frame', grabbed: part, start: toImage(view, point), startFraming: framing };
  }

  function handlePointerMove(event: PointerEvent) {
    const point = pointerPosition(event);
    pointer = point;
    // The button may have been let go where the canvas could not see it.
    if (drag !== null && event.buttons === 0) drag = null;
    if (drag?.kind === 'view') {
      view = panBy(view, point.x - drag.last.x, point.y - drag.last.y);
      drag = { ...drag, last: point };
    } else if (drag?.kind === 'frame') {
      const imagePoint = toImage(view, point);
      const dx = imagePoint.x - drag.start.x;
      const dy = imagePoint.y - drag.start.y;
      framing =
        drag.grabbed === 'inside'
          ? moveCrop(drag.startFraming, dx, dy, wallImage)
          : resizeCrop(drag.startFraming, drag.grabbed, dx, dy, wallImage);
    }
  }

  function handleWheel(event: WheelEvent) {
    // Keeps the page from scrolling.
    event.preventDefault();
    view = zoomAt(view, pointerPosition(event), wheelZoomFactor(event.deltaY, event.deltaMode, viewportHeight));
  }

  /** Space held over the image moves the view, as in most image editors; elsewhere it keeps its use. */
  function handleKeyDown(event: KeyboardEvent) {
    if (event.key !== ' ' || pointer === null) return;
    event.preventDefault();
    isSpaceHeld = true;
  }

  function handleKeyUp(event: KeyboardEvent) {
    if (event.key === ' ') isSpaceHeld = false;
  }
</script>

<!-- Space let go in another window is never seen here. -->
<svelte:window onkeydown={handleKeyDown} onkeyup={handleKeyUp} onblur={() => (isSpaceHeld = false)} />

<div class="framing">
  <div class="toolbar">
    <span class="source">{sourceText} — {translation.texts.wallImage.size(wallImage.width, wallImage.height)}</span>
    <button onclick={() => turn(-1)} title={translation.texts.framing.turnLeft} aria-label={translation.texts.framing.turnLeft}>↺</button>
    <button onclick={() => turn(1)} title={translation.texts.framing.turnRight} aria-label={translation.texts.framing.turnRight}>↻</button>
    <label>
      {translation.texts.framing.straighten}
      <input
        type="range"
        min={-MAX_STRAIGHTENING}
        max={MAX_STRAIGHTENING}
        step={STRAIGHTENING_STEP}
        value={framing.straightening}
        oninput={(event) => setStraightening(Number(event.currentTarget.value))}
      />
      <output>{framing.straightening.toFixed(1)}°</output>
    </label>
    <button onclick={() => setStraightening(0)}>{translation.texts.framing.noStraightening}</button>
    <button onclick={() => (framing = keepAll(framing, wallImage))}>{translation.texts.framing.keepAll}</button>
    <button onclick={fitToWindow}>{translation.texts.framing.fitToWindow}</button>
    <span class="crop-size">
      {translation.texts.framing.cropSize(Math.round(framing.crop.width), Math.round(framing.crop.height))}
    </span>
  </div>

  <div class="viewport" bind:this={viewport}>
    <canvas
      bind:this={canvas}
      style:cursor={cursor}
      onpointerdown={handlePointerDown}
      onpointermove={handlePointerMove}
      onlostpointercapture={() => (drag = null)}
      onpointerleave={() => (pointer = null)}
      onwheel={handleWheel}
    >
      <!-- Read by screen readers in place of the drawing. -->
      {sourceText}
    </canvas>
  </div>

  <p class="help">{translation.texts.framing.help}</p>
</div>

<style>
  .framing {
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 0.75rem;
    padding-bottom: 0.75rem;
  }

  .source {
    margin-right: auto;
    color: #555;
  }

  label {
    display: flex;
    align-items: center;
    gap: 0.4rem;
  }

  output {
    min-width: 3.5rem;
    font-variant-numeric: tabular-nums;
  }

  /* Room for the largest sizes: the toolbar must not change its layout while the frame is dragged. */
  .crop-size {
    min-width: 13em;
    text-align: right;
    color: #555;
    font-variant-numeric: tabular-nums;
  }

  .viewport {
    flex: 1;
    min-height: 0;
    overflow: hidden;
    background: #333;
  }

  canvas {
    display: block;
    width: 100%;
    height: 100%;
    touch-action: none;
  }

  .help {
    margin: 0.5rem 0 0;
    color: #666;
    font-size: 0.9rem;
  }
</style>
