import { grown, rectangleAround, rectangleContains, type Point, type Rectangle } from '../engine/geometry';
import { fillCircle } from './canvasDrawing';

/**
 * The comments written at the step of the lines, shown at every step from it on: a bubble at the
 * top right of the point or the disc tells there is one, without its text, so as to hide nothing of
 * the other lines; hovering either shows the text. Each step puts its bubbles on what it draws.
 */

/** A comment on the canvas, in its pixels. */
export interface CommentMark {
  text: string;
  /** The point or the disc it is written on, as drawn. */
  about: Rectangle;
  /** The end of the tail of its bubble, on the edge of what it is written on, at its top right. */
  tip: Point;
  /** That of what it is written on: the bubble fades with it. */
  opacity: number;
}

/**
 * The bubble, in screen pixels at every zoom: large enough to be seen on the whole wall, small
 * enough to stay off the neighbour lines. Dark slate, edged with white and lifted by a soft shadow,
 * it shows on the light and the dark parts of a plan or of a photo, and has the colour of no line,
 * profile or route, nor of what is doubtful.
 */
const BUBBLE = { width: 16, height: 12, corner: 4, fill: '#37474f', edge: 'white', edgeWidth: 1.5 };
/**
 * The tail: its end is this far to the left of the bubble, and below it. It leaves the bottom side
 * over this width, comes back up the left side this high, and its sides curve this much.
 */
const TAIL = { across: 3, down: 4, base: 8, side: 5, bend: 1 };
const SHADOW = { colour: 'rgba(0, 0, 0, 0.4)', blur: 3, down: 1 };
/** The three dots written in the bubble, as in a speech bubble. */
const DOT = { radius: 1.4, gap: 4 };

/** A comment on a point drawn as a box, such as a quickdraw: its bubble at the top right corner. */
export function markOnBox(text: string, box: Rectangle, opacity: number): CommentMark {
  return { text, about: box, tip: { x: box.left + box.width, y: box.top }, opacity };
}

/** A comment on an anchor, drawn as a diamond in a square: its bubble on the middle of the top right side. */
export function markOnDiamond(text: string, square: Rectangle, opacity: number): CommentMark {
  return { text, about: square, tip: { x: square.left + (3 / 4) * square.width, y: square.top + square.height / 4 }, opacity };
}

/** A comment on something round, a disc or a dot: its bubble at 45°, up to the right. */
export function markOnRound(text: string, centre: Point, radius: number, opacity: number): CommentMark {
  const about = rectangleAround({ centre, size: { width: 2 * radius, height: 2 * radius } });
  return { text, about, tip: { x: centre.x + radius * Math.SQRT1_2, y: centre.y - radius * Math.SQRT1_2 }, opacity };
}

/**
 * The comments in the order they are drawn and found: those that fade first, under the others; in
 * the order given otherwise, what answers a click first last.
 */
export function fadedFirst(marks: CommentMark[]): CommentMark[] {
  return marks.toSorted((first, second) => first.opacity - second.opacity);
}

/** Where a bubble is drawn, around the end of its tail. */
function bubbleRectangle({ x, y }: Point): Rectangle {
  return { left: x + TAIL.across, top: y - TAIL.down - BUBBLE.height, width: BUBBLE.width, height: BUBBLE.height };
}

/** What a comment takes on the canvas: what it is written on and its bubble. Its text is shown beside it. */
export function markArea(mark: CommentMark): Rectangle {
  const bubble = bubbleRectangle(mark.tip);
  const left = Math.min(mark.about.left, bubble.left);
  const top = Math.min(mark.about.top, bubble.top);
  const right = Math.max(mark.about.left + mark.about.width, bubble.left + bubble.width);
  const bottom = Math.max(mark.about.top + mark.about.height, bubble.top + bubble.height);
  return { left, top, width: right - left, height: bottom - top };
}

/**
 * The comment whose bubble, point or disc is under a place of the canvas, within the reach of a
 * click of the step: the one drawn last, on top.
 */
export function commentMarkAt(marks: CommentMark[], place: Point, reach: number): CommentMark | null {
  return marks.findLast(({ about, tip }) => rectangleContains(grown(about, reach), place) || rectangleContains(bubbleRectangle(tip), place)) ?? null;
}

/** The bubbles of the comments, over the lines, the points and the discs. */
export function drawCommentMarks(context: CanvasRenderingContext2D, marks: CommentMark[]): void {
  context.save();
  context.setLineDash([]);
  for (const { tip, opacity } of marks) {
    context.globalAlpha = opacity;
    drawBubble(context, tip);
  }
  context.restore();
}

/** A speech bubble up and to the right of the end of its tail, which curves down to it from its bottom left. */
function drawBubble(context: CanvasRenderingContext2D, tip: Point) {
  const { left, top, width, height } = bubbleRectangle(tip);
  const [right, bottom, corner] = [left + width, top + height, BUBBLE.corner];
  context.beginPath();
  context.moveTo(left + corner, top);
  context.arcTo(right, top, right, bottom, corner);
  context.arcTo(right, bottom, left, bottom, corner);
  context.lineTo(left + TAIL.base, bottom);
  context.quadraticCurveTo(left + TAIL.base / 2, bottom + TAIL.bend, tip.x, tip.y);
  context.quadraticCurveTo(left + TAIL.bend, bottom - TAIL.bend, left, bottom - TAIL.side);
  context.arcTo(left, top, right, top, corner);
  context.closePath();
  context.save();
  context.shadowColor = SHADOW.colour;
  context.shadowBlur = SHADOW.blur;
  context.shadowOffsetY = SHADOW.down;
  context.fillStyle = BUBBLE.fill;
  context.fill();
  context.restore();
  context.strokeStyle = BUBBLE.edge;
  context.lineWidth = BUBBLE.edgeWidth;
  context.lineJoin = 'round';
  context.stroke();
  const middle = { x: left + width / 2, y: top + height / 2 };
  for (const shift of [-DOT.gap, 0, DOT.gap]) fillCircle(context, { x: middle.x + shift, y: middle.y }, DOT.radius, BUBBLE.edge);
}
