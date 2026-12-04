<script lang="ts">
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
  import type { Point, Rectangle } from '../engine/geometry';
  import type { WallImage } from '../engine/open/wallImage';
  import { translation } from '../i18n/translation.svelte';
  import Slider from './Slider.svelte';
  import UndoButtons from './UndoButtons.svelte';
  import type { UndoHistory } from './undoHistory.svelte';
  import { INITIAL_VIEW, rectangleToScreen, toImage, type View } from './viewTransform';
  import WallView from './WallView.svelte';
  import { sourceText } from './wallImageText';

  let {
    wallImage,
    picture,
    framing = $bindable(),
    history,
  }: { wallImage: WallImage; picture: Promise<ImageBitmap>; framing: Framing; history: UndoHistory<Framing> } = $props();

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
  const STRAIGHTENING_STEP = 0.1;

  /** The frame moved by the part grabbed, from where it was when grabbed. */
  type FrameDrag = { grabbed: CropSide[] | 'inside'; start: Point; startFraming: Framing };

  let wallView: WallView;
  let view: View = $state.raw(INITIAL_VIEW);
  let pointer = $state.raw<Point | null>(null);
  let drag = $state.raw<FrameDrag | null>(null);
  /**
   * The framing before the straightening was last changed, and the framing it gave. As long as
   * nothing else changes the framing, a new straightening starts again from the one before: the
   * crop cut by a large angle comes back when the angle is made smaller.
   */
  let lastStraightening: { before: Framing; after: Framing } | null = null;

  const hovered: CropPart = $derived(pointer === null ? 'outside' : partAt(pointer));

  /** The framing now, as a plain value: kept in the history, it must not follow the later changes. */
  function currentFraming(): Framing {
    return $state.snapshot(framing);
  }

  /** A framing that stays the same is no action: undoing it would seem to do nothing. */
  function change(next: Framing, control?: string) {
    if (sameFraming(next, framing)) return;
    history.record(currentFraming, control);
    framing = next;
  }

  /**
   * Undone or redone: a quarter turn shows the whole image again, as the buttons do. A drag of the
   * frame under way stops, or it would carry on from where it started, and keep that as an action.
   */
  function restore(previous: Framing) {
    const isTurned = previous.quarterTurns !== framing.quarterTurns;
    drag = null;
    framing = previous;
    if (isTurned) wallView.fitToWindow();
  }

  function turn(direction: 1 | -1) {
    change(turnQuarter(framing, direction));
    wallView.fitToWindow();
  }

  function setStraightening(degrees: number, control?: string) {
    const start =
      lastStraightening !== null && sameFraming(lastStraightening.after, framing) ? lastStraightening.before : framing;
    const straightened = straighten(start, degrees, wallImage);
    lastStraightening = { before: start, after: straightened };
    change(straightened, control);
  }

  /** The part of the frame at a point of the canvas. */
  function partAt(point: Point): CropPart {
    return cropPartAt(rectangleToScreen(view, framing.crop), point, GRAB_DISTANCE);
  }

  /** Outside the frame, the main button moves the view. */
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

  function grabFrame(point: Point): boolean {
    const part = partAt(point);
    if (part === 'outside') return false;
    drag = { grabbed: part, start: toImage(view, point), startFraming: currentFraming() };
    return true;
  }

  function dragFrame(point: Point) {
    if (drag === null) return;
    const imagePoint = toImage(view, point);
    const dx = imagePoint.x - drag.start.x;
    const dy = imagePoint.y - drag.start.y;
    framing =
      drag.grabbed === 'inside'
        ? moveCrop(drag.startFraming, dx, dy, wallImage)
        : resizeCrop(drag.startFraming, drag.grabbed, dx, dy, wallImage);
  }

  /** A drag of the frame makes one action, kept when it is let go. */
  function releaseFrame() {
    if (drag === null) return;
    const { startFraming } = drag;
    drag = null;
    if (!sameFraming(startFraming, framing)) history.record(() => startFraming);
  }

  // Made anew whenever the frame moves on the screen: the view paints it at its next frame.
  const drawOverlay = $derived.by(() => {
    const frame = rectangleToScreen(view, framing.crop);
    return (context: CanvasRenderingContext2D) => {
      drawHelpLines(context, frame);
      drawFrame(context, frame);
    };
  });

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
</script>

<WallView
  bind:this={wallView}
  help={translation.texts.framing.help}
  {wallImage}
  {picture}
  {framing}
  fitContent={uprightBounds(wallImage, rotationDegrees(framing))}
  bind:view
  bind:pointer
  toolCursor={cursorFor(drag?.grabbed ?? hovered)}
  {drawOverlay}
  onToolPress={grabFrame}
  onToolDrag={dragFrame}
  onToolRelease={releaseFrame}
>
  {#snippet toolbar()}
    <UndoButtons {history} current={currentFraming} onRestore={restore} />
    <span class="source">{sourceText(wallImage.source)} — {translation.texts.wallImage.size(wallImage.width, wallImage.height)}</span>
    <button onclick={() => turn(-1)} title={translation.texts.framing.turnLeft} aria-label={translation.texts.framing.turnLeft}>↺</button>
    <button onclick={() => turn(1)} title={translation.texts.framing.turnRight} aria-label={translation.texts.framing.turnRight}>↻</button>
    <Slider
      label={translation.texts.framing.straighten}
      min={-MAX_STRAIGHTENING}
      max={MAX_STRAIGHTENING}
      step={STRAIGHTENING_STEP}
      value={framing.straightening}
      valueText="{framing.straightening.toFixed(1)}°"
      onChange={(degrees) => setStraightening(degrees, 'straightening')}
    />
    <button onclick={() => setStraightening(0)}>{translation.texts.framing.noStraightening}</button>
    <button onclick={() => change(keepAll(framing, wallImage))}>{translation.texts.framing.keepAll}</button>
    <button onclick={() => wallView.fitToWindow()}>{translation.texts.framing.fitToWindow}</button>
    <span class="crop-size">
      {translation.texts.framing.cropSize(Math.round(framing.crop.width), Math.round(framing.crop.height))}
    </span>
  {/snippet}
</WallView>

<style>
  .source {
    margin-right: auto;
    color: #555;
  }

  /* Room for the largest sizes: the toolbar must not change its layout while the frame is dragged. */
  .crop-size {
    min-width: 13em;
    text-align: right;
    color: #555;
    font-variant-numeric: tabular-nums;
  }
</style>
