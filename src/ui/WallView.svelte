<script lang="ts">
  import type { Snippet } from 'svelte';
  import { devicePixelRatio } from 'svelte/reactivity/window';
  import { drawUpright } from '../engine/framing/drawUpright';
  import type { Framing } from '../engine/framing/framing';
  import { distance, type Point, type Rectangle, type Size } from '../engine/geometry';
  import type { WallImage } from '../engine/open/wallImage';
  import { sourceText } from './wallImageText';
  import { CLICK_DISTANCE, fitView, panBy, rectangleToScreen, viewAround, wheelZoomFactor, zoomAt, type View } from './viewTransform';

  /**
   * The upright wall image on a canvas, with what lies outside the crop shaded: zoomed with the
   * wheel, moved with the middle button or while holding Space. The editor that shows it gives its
   * toolbar, its tool (what the main button does when dragged, and when clicked), draws over the
   * image, and may lay elements over it, such as a menu.
   */
  let {
    toolbar,
    overImage,
    wallImage,
    picture,
    framing,
    fitContent,
    view = $bindable(),
    pointer = $bindable(),
    toolCursor,
    drawOverlay,
    onToolPress,
    onToolDrag,
    onToolRelease,
    onClick,
  }: {
    toolbar: Snippet;
    /** Laid over the canvas, placed in its pixels; it is given the size of the canvas. */
    overImage?: Snippet<[Size]>;
    wallImage: WallImage;
    /** The wall image decoded, once for the project, which reports if it cannot be. */
    picture: Promise<ImageBitmap>;
    framing: Framing;
    /** What the view shows whole when it starts, and when fitted to the window again: in the upright image. */
    fitContent: Rectangle;
    /** Where the upright image is on the canvas. */
    view: View;
    /** Where the pointer is over the canvas, if it is. */
    pointer: Point | null;
    /** The cursor of the tool, while the view is not being moved. */
    toolCursor: string;
    /**
     * Draws over the image, in pixels of the canvas. It is painted at the next frame: made anew
     * whenever what it draws changes, as a $derived, it reads nothing when it is called.
     */
    drawOverlay: (context: CanvasRenderingContext2D) => void;
    /** The main button pressed at a point of the canvas: whether the tool takes the drag, or leaves it to move the view. */
    onToolPress: (point: Point, withShift: boolean) => boolean;
    onToolDrag: (point: Point) => void;
    onToolRelease: (point: Point) => void;
    /** The main button pressed and let go without moving, whoever took the drag. */
    onClick?: (point: Point) => void;
  } = $props();

  /** Laid over what lies outside the crop, to show what is left out. */
  const OUTSIDE_SHADE = 'rgba(0, 0, 0, 0.5)';
  /** Mouse buttons, as numbered by PointerEvent.button. */
  const MAIN_BUTTON = 0;
  const MIDDLE_BUTTON = 1;

  /** What the pointer is doing, from where it was pressed: moving the view, or what the tool does. */
  type Drag = { kind: 'view' | 'tool'; button: number; start: Point; last: Point };
  /** What a painting of the canvas shows, read when it was asked for. */
  type Drawing = {
    bitmap: ImageBitmap;
    framing: Framing;
    view: View;
    size: Size;
    pixelRatio: number;
    drawOverlay: (context: CanvasRenderingContext2D) => void;
  };

  let viewport: HTMLDivElement;
  let canvas: HTMLCanvasElement;
  let bitmap: ImageBitmap | null = $state(null);
  let viewportWidth = $state(0);
  let viewportHeight = $state(0);
  let drag = $state.raw<Drag | null>(null);
  let isSpaceHeld = $state(false);

  const cursor = $derived(drag?.kind === 'view' ? 'grabbing' : isSpaceHeld ? 'grab' : toolCursor);

  $effect(() => {
    let isCurrent = true;
    picture.then(
      (decoded) => {
        if (isCurrent) bitmap = decoded;
      },
      // Reported once by the project: each view of it waits for the same image.
      () => undefined,
    );
    return () => {
      isCurrent = false;
    };
  });

  // The content is shown whole once, when the size of the view is first known. Later changes of
  // size (window, toolbar, language) keep the zoom and the place the user chose.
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

  // Everything drawn is read here, so that any change draws again, the overlay included; it is
  // painted at the next frame, once, however many changes come before it. The pixel density
  // changes when the window moves to another screen: the canvas follows it, or it would turn blurry.
  $effect(() => {
    if (bitmap === null) return;
    const drawing: Drawing = {
      bitmap,
      framing: $state.snapshot(framing),
      view,
      size: { width: viewportWidth, height: viewportHeight },
      // Unknown only when the page is built on a server.
      pixelRatio: devicePixelRatio.current ?? 1,
      drawOverlay,
    };
    const frame = requestAnimationFrame(() => paint(drawing));
    return () => cancelAnimationFrame(frame);
  });

  function paint({ bitmap, framing, view, size, pixelRatio, drawOverlay }: Drawing) {
    const context = canvas.getContext('2d');
    if (!context) return;
    const width = Math.round(size.width * pixelRatio);
    const height = Math.round(size.height * pixelRatio);
    // Setting the size of the canvas empties it, even to the same size: only done when it changes.
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.clearRect(0, 0, size.width, size.height);

    context.save();
    context.translate(view.offsetX, view.offsetY);
    context.scale(view.scale, view.scale);
    drawUpright(context, bitmap, framing);
    context.restore();

    const crop = rectangleToScreen(view, framing.crop);
    context.fillStyle = OUTSIDE_SHADE;
    context.beginPath();
    context.rect(0, 0, size.width, size.height);
    context.rect(crop.left, crop.top, crop.width, crop.height);
    context.fill('evenodd');

    drawOverlay(context);
  }

  export function fitToWindow(): void {
    view = fitView(fitContent, { width: viewportWidth, height: viewportHeight });
  }

  /** Shows a place of the upright image in the middle, zoomed in on a square of the given side around it. */
  export function showAround(place: Point, side: number): void {
    view = viewAround(view, place, side, { width: viewportWidth, height: viewportHeight });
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
    const movesView = event.button === MIDDLE_BUTTON || isSpaceHeld || !onToolPress(point, event.shiftKey);
    drag = { kind: movesView ? 'view' : 'tool', button: event.button, start: point, last: point };
  }

  function handlePointerMove(event: PointerEvent) {
    const point = pointerPosition(event);
    pointer = point;
    // The button may have been let go where the canvas could not see it: whether it was a click is unknown.
    if (event.buttons === 0) endDrag(false);
    if (drag?.kind === 'view') view = panBy(view, point.x - drag.last.x, point.y - drag.last.y);
    if (drag?.kind === 'tool') onToolDrag(point);
    if (drag !== null) drag = { ...drag, last: point };
  }

  /** A click is the main button seen let go, near where it was pressed. */
  function endDrag(isSeenLetGo: boolean) {
    if (drag === null) return;
    const { kind, button, start, last } = drag;
    drag = null;
    if (kind === 'tool') onToolRelease(last);
    const isClick = isSeenLetGo && button === MAIN_BUTTON && distance(last, start) < CLICK_DISTANCE;
    if (isClick) onClick?.(start);
  }

  function handleWheel(event: WheelEvent) {
    // Keeps the page from scrolling.
    event.preventDefault();
    view = zoomAt(view, pointerPosition(event), wheelZoomFactor(event.deltaY, event.deltaMode, viewportHeight));
  }

  /**
   * Space held over the image moves the view, as in most image editors; elsewhere it keeps its use,
   * as on a button of a menu laid over the image.
   */
  function handleKeyDown(event: KeyboardEvent) {
    if (event.key !== ' ' || pointer === null || (event.target instanceof Node && viewport.contains(event.target))) return;
    event.preventDefault();
    isSpaceHeld = true;
  }

  function handleKeyUp(event: KeyboardEvent) {
    if (event.key === ' ') isSpaceHeld = false;
  }
</script>

<!-- Space let go in another window is never seen here. -->
<svelte:window onkeydown={handleKeyDown} onkeyup={handleKeyUp} onblur={() => (isSpaceHeld = false)} />

<div class="editor">
  <div class="toolbar">
    {@render toolbar()}
  </div>

  <div class="viewport" bind:this={viewport}>
    <canvas
      bind:this={canvas}
      style:cursor
      onpointerdown={handlePointerDown}
      onpointermove={handlePointerMove}
      onlostpointercapture={() => endDrag(true)}
      onpointerleave={() => (pointer = null)}
      onwheel={handleWheel}
    >
      <!-- Read by screen readers in place of the drawing. -->
      {sourceText(wallImage.source)}
    </canvas>
    {@render overImage?.({ width: viewportWidth, height: viewportHeight })}
  </div>
</div>

<style>
  .editor {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }

  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 0.75rem;
    padding-bottom: 0.75rem;
  }

  .viewport {
    position: relative;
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
</style>
