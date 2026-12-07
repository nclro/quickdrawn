import { centredBox, rectangleAround, type Point, type Rectangle } from '../engine/geometry';

/** What is drawn alike on the canvas of every step. */

/** A doubtful point: an orange far from the colours of the kinds and of the lines. */
export const DOUBTFUL_COLOUR = '#fb8c00';
/** What a menu is about, or a box being drawn: dashed, in white, which shows on the dark drawings of a plan. */
const MARKED_COLOUR = 'white';
const MARKED_DASH = [4, 3];
const MARKED_LINE_WIDTH = 1.5;
/** A place clicked is marked by a square this large, in screen pixels. */
const MARK_SIDE = 12;
/** A top-rope line has no quickdraw: it is drawn dashed from its disc to its anchor, like on the site. */
export const TOP_ROPE_DASH = [3, 4];
/** The radius of a disc, in screen pixels, at every zoom, like the width of the paths: its number is always read the same. */
export const DISC_RADIUS = 11;
/** The string from a disc up to the first point of its line: thinner than the paths, as it is only there to tie the disc to its line. */
export const DISC_STRING_WIDTH = 1.5;
const DISC_NUMBER_COLOUR = 'white';
/** The number of a disc is written this high, as a share of its radius. */
const DISC_NUMBER_SHARE = 1.1;
/**
 * An anchor is drawn as a diamond, filled, and a quickdraw as a thin box: the shape tells them apart
 * even when the whole wall is shown. The square of the diamond is this many times the longer side
 * of the box of the anchor.
 */
const ANCHOR_DIAMOND_SHARE = 1.15;
const ANCHOR_LINE_WIDTH = 3;
/** The diamond of an anchor is filled with its colour, see-through: the plan shows under it. */
const ANCHOR_FILL_OPACITY = 0.45;
/** The name of an anchor of a branch: dark, ringed with white to show on the dark drawings of a plan, the same size at every zoom, in screen pixels. */
const ANCHOR_NAME_SIZE = 13;
const ANCHOR_NAME_COLOUR = '#263238';
const ANCHOR_NAME_HALO_COLOUR = 'white';
const ANCHOR_NAME_HALO_WIDTH = 3;
/** Between an anchor and its name, in screen pixels. */
const ANCHOR_NAME_GAP = 3;

export function strokeBox(context: CanvasRenderingContext2D, box: Rectangle, colour: string, lineWidth: number): void {
  context.strokeStyle = colour;
  context.lineWidth = lineWidth;
  context.strokeRect(box.left, box.top, box.width, box.height);
}

export function fillCircle(context: CanvasRenderingContext2D, centre: Point, radius: number, colour: string): void {
  context.beginPath();
  context.arc(centre.x, centre.y, radius, 0, 2 * Math.PI);
  context.fillStyle = colour;
  context.fill();
}

export function strokeCircle(context: CanvasRenderingContext2D, centre: Point, radius: number, colour: string, lineWidth: number): void {
  context.beginPath();
  context.arc(centre.x, centre.y, radius, 0, 2 * Math.PI);
  context.strokeStyle = colour;
  context.lineWidth = lineWidth;
  context.stroke();
}

/** Marks what a menu is about, or the box being drawn. */
export function strokeMarkedBox(context: CanvasRenderingContext2D, box: Rectangle): void {
  context.setLineDash(MARKED_DASH);
  strokeBox(context, box, MARKED_COLOUR, MARKED_LINE_WIDTH);
  context.setLineDash([]);
}

/** The square marking a place clicked, in pixels of the canvas: what a menu is about. */
export function markedSquare(place: Point): Rectangle {
  return rectangleAround({ centre: place, size: { width: MARK_SIDE, height: MARK_SIDE } });
}

/** A line through places of the canvas, see-through by the opacity given. */
export function strokeLine(context: CanvasRenderingContext2D, places: Point[], colour: string, width: number, opacity: number): void {
  if (places.length < 2) return;
  context.globalAlpha = opacity;
  context.strokeStyle = colour;
  context.lineWidth = width;
  context.lineJoin = 'round';
  context.beginPath();
  places.forEach(({ x, y }, index) => (index === 0 ? context.moveTo(x, y) : context.lineTo(x, y)));
  context.stroke();
  context.globalAlpha = 1;
}

/** A disc of a line, its number written on it in white. */
export function drawNumberedDisc(context: CanvasRenderingContext2D, centre: Point, radius: number, colour: string, number: number): void {
  context.beginPath();
  context.arc(centre.x, centre.y, radius, 0, 2 * Math.PI);
  context.fillStyle = colour;
  context.fill();
  context.fillStyle = DISC_NUMBER_COLOUR;
  context.font = `bold ${Math.round(radius * DISC_NUMBER_SHARE)}px system-ui, sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(String(number), centre.x, centre.y);
}

/** The square an anchor is drawn in, as a diamond, around its box: a little larger, so that the diamond covers the anchor drawn on the plan. */
export function anchorDiamondSquare(box: Rectangle): Rectangle {
  const side = Math.max(box.width, box.height) * ANCHOR_DIAMOND_SHARE;
  return rectangleAround({ centre: centredBox(box).centre, size: { width: side, height: side } });
}

export function drawAnchorDiamond(context: CanvasRenderingContext2D, { left, top, width, height }: Rectangle, colour: string, opacity: number): void {
  context.beginPath();
  context.moveTo(left + width / 2, top);
  context.lineTo(left + width, top + height / 2);
  context.lineTo(left + width / 2, top + height);
  context.lineTo(left, top + height / 2);
  context.closePath();
  context.globalAlpha = opacity * ANCHOR_FILL_OPACITY;
  context.fillStyle = colour;
  context.fill();
  context.globalAlpha = opacity;
  context.strokeStyle = colour;
  context.lineWidth = ANCHOR_LINE_WIDTH;
  context.stroke();
}

/** The name of an anchor, written over where it is drawn: on its sides, it would be taken for that of a neighbour line. */
export function drawAnchorName(context: CanvasRenderingContext2D, anchor: Rectangle, name: string): void {
  context.font = `bold ${ANCHOR_NAME_SIZE}px system-ui, sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'bottom';
  writeRinged(context, name, { x: anchor.left + anchor.width / 2, y: anchor.top - ANCHOR_NAME_GAP });
}

/** The name of a pitch, from a place beside its traits: like that of an anchor, in italics, so as not to be taken for one (21.1 and 21-1). */
export function drawPitchName(context: CanvasRenderingContext2D, at: Point, name: string): void {
  context.font = `italic bold ${ANCHOR_NAME_SIZE}px system-ui, sans-serif`;
  context.textAlign = 'left';
  context.textBaseline = 'middle';
  writeRinged(context, name, at);
}

/** A text in the colour of the names, ringed with white, in the font and alignment set. */
function writeRinged(context: CanvasRenderingContext2D, text: string, { x, y }: Point) {
  context.setLineDash([]);
  context.lineJoin = 'round';
  context.strokeStyle = ANCHOR_NAME_HALO_COLOUR;
  context.lineWidth = ANCHOR_NAME_HALO_WIDTH;
  context.strokeText(text, x, y);
  context.fillStyle = ANCHOR_NAME_COLOUR;
  context.fillText(text, x, y);
}
