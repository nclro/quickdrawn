import type { Rectangle } from '../engine/geometry';

/** What is drawn alike on the canvas of every step. */

/** A doubtful point: an orange far from the colours of the kinds and of the lines. */
export const DOUBTFUL_COLOUR = '#fb8c00';
/** What a menu is about, or a box being drawn: dashed, in white, which shows on the dark drawings of a plan. */
const MARKED_COLOUR = 'white';
const MARKED_DASH = [4, 3];
const MARKED_LINE_WIDTH = 1.5;

export function strokeBox(context: CanvasRenderingContext2D, box: Rectangle, colour: string, lineWidth: number): void {
  context.strokeStyle = colour;
  context.lineWidth = lineWidth;
  context.strokeRect(box.left, box.top, box.width, box.height);
}

/** Marks what a menu is about, or the box being drawn. */
export function strokeMarkedBox(context: CanvasRenderingContext2D, box: Rectangle): void {
  context.setLineDash(MARKED_DASH);
  strokeBox(context, box, MARKED_COLOUR, MARKED_LINE_WIDTH);
  context.setLineDash([]);
}
