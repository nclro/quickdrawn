import type { PointBox, PointKind } from '../engine/detection/detection';
import { toUprightBox } from '../engine/framing/framing';
import { centredBox, distance, distanceToSegment, rectangleAround, rectangleContains, type Point, type Rectangle } from '../engine/geometry';
import { linesFromLeft } from '../engine/lines/discs';
import { isProposed, isTopRope, lineById, mainPath, type FramedImage, type Line, type UprightPoint, type Wall } from '../engine/lines/wall';
import { DOUBTFUL_COLOUR, strokeBox, strokeMarkedBox } from './canvasDrawing';
import { rectangleToScreen, toScreen, type View } from './viewTransform';

/**
 * The step of the lines as drawn on the canvas, in its pixels: the paths of the lines, their points
 * and their discs. It is what is drawn and what answers the clicks.
 */

/**
 * Neighbour lines take the next colour: three are enough to tell a line from those on each side.
 * Night blue, violet and emerald: deep enough to stand out on light panels and to carry the white
 * number of a disc, and far from the orange of what is doubtful and from the grey of lone points.
 */
const LINE_COLOURS = ['#3b5ba5', '#9c27b0', '#00897b'];
/** A point on no line. */
export const LONE_COLOUR = '#9e9e9e';
/**
 * An anchor is drawn as a diamond, filled, and a quickdraw as a thin box: the shape tells them apart
 * even when the whole wall is shown. The square of the diamond is this many times the longer side
 * of the box of the anchor.
 */
const ANCHOR_DIAMOND_SHARE = 1.15;
/** The radius of a disc, in screen pixels, at every zoom, like the width of the paths: its number is always read the same. */
const DISC_RADIUS = 11;
/** A point or a segment answers a click this close to it, in screen pixels. */
const HIT_DISTANCE = 5;
/** A trace that goes along another is drawn beside it, this far, in screen pixels: a gap of 4 pixels between two paths. */
const BESIDE_OFFSET = 7;

/**
 * How a part of the scene stands out: when a line is highlighted, its parts are drawn over the
 * others, which fade, and its points are grabbed first.
 */
export type Emphasis = 'normal' | 'highlighted' | 'faded';

export interface ScenePoint {
  id: number;
  kind: PointKind;
  /** Where it is drawn and clicked: the box of a quickdraw, the square of the diamond of an anchor. */
  box: Rectangle;
  colour: string;
  isDoubtful: boolean;
  /** Proposed by the tracing where an anchor is likely: drawn dashed, until validated. */
  isProposed: boolean;
  emphasis: Emphasis;
}

/** A segment of a path, between two points next to each other. */
export interface SceneSegment {
  lineId: number;
  pathIndex: number;
  below: number;
  above: number;
  start: Point;
  end: Point;
  colour: string;
  /** On a path other than the main path of its line: a branch or a detour, drawn dashed. */
  isOtherPath: boolean;
  emphasis: Emphasis;
}

export interface SceneDisc {
  lineId: number;
  number: number;
  centre: Point;
  radius: number;
  colour: string;
  /** The point of the line it hangs from: its lowest point. */
  bottom: Point;
  isTopRope: boolean;
  emphasis: Emphasis;
}

export interface Scene {
  /** The colour of each line, by its id. */
  lineColours: Map<number, string>;
  points: ScenePoint[];
  segments: SceneSegment[];
  discs: SceneDisc[];
  setAside: { box: PointBox; rectangle: Rectangle; emphasis: Emphasis }[];
}

/** What a click is on. */
export type SceneTarget =
  | { about: 'point'; point: ScenePoint }
  | { about: 'setAside'; box: PointBox; rectangle: Rectangle }
  | { about: 'disc'; disc: SceneDisc }
  | { about: 'segment'; segment: SceneSegment };

/** The parts of the scene are listed in this order: what stands out is drawn last, over the others, and found first. */
const EMPHASIS_ORDER: Emphasis[] = ['faded', 'normal', 'highlighted'];

export function sceneOf(
  wall: Wall,
  upright: Map<number, UprightPoint>,
  discs: Map<number, Point>,
  view: View,
  framed: FramedImage,
  highlightedLineId: number | null,
): Scene {
  const colours = lineColours(wall.lines, discs, upright);
  const screenOf = (id: number) => toScreen(view, upright.get(id)!.at);
  const highlighted = lineById(wall, highlightedLineId);
  const emphasisOf = (isOnHighlighted: boolean): Emphasis =>
    highlighted === undefined ? 'normal' : isOnHighlighted ? 'highlighted' : 'faded';
  // A point on several lines takes the colour of the lowest number, or of the line highlighted.
  const colourOfPoint = new Map<number, string>();
  const byColourPriority = [...wall.lines].sort((first, second) => second.number - first.number);
  for (const line of highlighted === undefined ? byColourPriority : [...byColourPriority, highlighted]) {
    for (const id of line.paths.flat()) colourOfPoint.set(id, colours.get(line.id)!);
  }
  const highlightedPoints = new Set(highlighted?.paths.flat() ?? []);
  const points = wall.points.map((point) => {
    const box = rectangleToScreen(view, toUprightBox(point, framed.framing, framed.image));
    return {
      id: point.id,
      kind: point.kind,
      box: point.kind === 'anchor' ? diamondSquare(box) : box,
      colour: colourOfPoint.get(point.id) ?? LONE_COLOUR,
      isDoubtful: point.isDoubtful,
      isProposed: isProposed(point),
      emphasis: emphasisOf(highlightedPoints.has(point.id)),
    };
  });
  const byNumber = [...wall.lines].sort((first, second) => first.number - second.number);
  const segments = byNumber.flatMap((line) =>
    line.paths.flatMap((path, pathIndex) => {
      // The other paths are drawn from where they leave the main path: before, they are the same trace.
      const firstOwn = pathIndex === 0 ? 1 : Math.max(1, sharedStartLength(path, mainPath(line)));
      return path.slice(firstOwn).map((above, index) => {
        const below = path[firstOwn + index - 1]!;
        const emphasis = emphasisOf(line === highlighted);
        return { lineId: line.id, pathIndex, below, above, start: screenOf(below), end: screenOf(above), colour: colours.get(line.id)!, isOtherPath: pathIndex > 0, emphasis };
      });
    }),
  );
  const sceneDiscs = wall.lines.flatMap((line) => {
    const place = discs.get(line.id);
    const main = mainPath(line);
    if (place === undefined || main.length === 0) return [];
    const colour = colours.get(line.id)!;
    const emphasis = emphasisOf(line === highlighted);
    const bottom = screenOf(main[0]!);
    return [{ lineId: line.id, number: line.number, centre: toScreen(view, place), radius: DISC_RADIUS, colour, bottom, isTopRope: isTopRope(line, upright), emphasis }];
  });
  const setAside = wall.setAside.map((box) => ({
    box,
    rectangle: rectangleToScreen(view, toUprightBox(box, framed.framing, framed.image)),
    emphasis: emphasisOf(false),
  }));
  return { lineColours: colours, points: byEmphasis(points), segments: byEmphasis(sideBySide(segments)), discs: byEmphasis(sceneDiscs), setAside };
}

/** The square an anchor is drawn in, as a diamond, around its box: a little larger, so that the diamond covers the anchor drawn on the plan. */
function diamondSquare(box: Rectangle): Rectangle {
  const side = Math.max(box.width, box.height) * ANCHOR_DIAMOND_SHARE;
  return rectangleAround({ centre: centredBox(box).centre, size: { width: side, height: side } });
}

function byEmphasis<Part extends { emphasis: Emphasis }>(parts: Part[]): Part[] {
  return [...parts].sort((first, second) => EMPHASIS_ORDER.indexOf(first.emphasis) - EMPHASIS_ORDER.indexOf(second.emphasis));
}

/** The colour of each line: one after the other from the left, by their disc, or their lowest point without one. */
function lineColours(lines: Line[], discs: Map<number, Point>, upright: Map<number, UprightPoint>): Map<number, string> {
  return new Map(linesFromLeft(lines, discs, upright).map((line, index) => [line.id, LINE_COLOURS[index % LINE_COLOURS.length]!]));
}

/** How many points a path shares with another from their start. */
function sharedStartLength(path: number[], other: number[]): number {
  let length = 0;
  while (length < path.length && path[length] === other[length]) length++;
  return length;
}

/**
 * The traces that go between the same two points, drawn side by side, never one over the other: the
 * first stays on the points, the next ones go beside it, on one side then the other. A main path
 * comes before the other paths, then the lines by their number, so that a path along another keeps
 * its side from one segment to the next.
 */
function sideBySide(segments: SceneSegment[]): SceneSegment[] {
  const onSamePoints = new Map<string, SceneSegment[]>();
  for (const segment of segments) {
    const { below, above } = segment;
    const key = below < above ? `${below}-${above}` : `${above}-${below}`;
    onSamePoints.set(key, [...(onSamePoints.get(key) ?? []), segment]);
  }
  return [...onSamePoints.values()].flatMap((traces) =>
    traces
      .sort((first, second) => Number(first.isOtherPath) - Number(second.isOtherPath))
      .map((trace, rank) => {
        const [start, end] = movedAcross(trace.start, trace.end, besideOffset(rank));
        return { ...trace, start, end };
      }),
  );
}

/** How far a trace is drawn from the points, across the segment, by its rank on it: 0, then 1, -1, 2, -2… times the offset. */
function besideOffset(rank: number): number {
  return (rank % 2 === 1 ? 1 : -1) * Math.ceil(rank / 2) * BESIDE_OFFSET;
}

/** A segment moved across its direction, the same way whichever way it goes: to the left going up, for an offset above 0. */
function movedAcross(start: Point, end: Point, offset: number): [Point, Point] {
  const length = distance(start, end);
  if (offset === 0 || length === 0) return [start, end];
  const [low, high] = start.y >= end.y ? [start, end] : [end, start];
  const across = { x: ((high.y - low.y) / length) * offset, y: (-(high.x - low.x) / length) * offset };
  return [
    { x: start.x + across.x, y: start.y + across.y },
    { x: end.x + across.x, y: end.y + across.y },
  ];
}

/**
 * What is under a place of the canvas: a point first, then a point set aside, a disc, a segment.
 * Among points, discs or segments, the one drawn on top: those of the line highlighted.
 */
export function targetAt(scene: Scene, place: Point): SceneTarget | null {
  const point = scene.points.findLast(({ box }) => rectangleContains(grown(box), place));
  if (point) return { about: 'point', point };
  const setAside = scene.setAside.find(({ rectangle }) => rectangleContains(grown(rectangle), place));
  if (setAside) return { about: 'setAside', box: setAside.box, rectangle: setAside.rectangle };
  const disc = scene.discs.findLast(({ centre, radius }) => distance(place, centre) <= radius);
  if (disc) return { about: 'disc', disc };
  const segment = scene.segments
    .map((candidate) => ({ candidate, distance: distanceToSegment(place, candidate.start, candidate.end) }))
    .filter(({ distance }) => distance <= HIT_DISTANCE)
    .sort(
      (first, second) =>
        EMPHASIS_ORDER.indexOf(second.candidate.emphasis) - EMPHASIS_ORDER.indexOf(first.candidate.emphasis) ||
        first.distance - second.distance ||
        Number(first.candidate.isOtherPath) - Number(second.candidate.isOtherPath),
    )[0];
  return segment ? { about: 'segment', segment: segment.candidate } : null;
}

/** A box made a little larger, so that a small point is easy to click. */
function grown(box: Rectangle): Rectangle {
  return { left: box.left - HIT_DISTANCE, top: box.top - HIT_DISTANCE, width: box.width + 2 * HIT_DISTANCE, height: box.height + 2 * HIT_DISTANCE };
}

/** What is drawn over the scene: what the menu is about, the path being linked, the places worth a look. */
export interface SceneMarks {
  marked: Rectangle | null;
  /** The path the linking goes on from, up to the last point linked, the pointer, and the colour of its line. */
  linking: { places: Point[]; pointer: Point | null; colour: string } | null;
  suspects: { at: Point; isCurrent: boolean }[];
}

const PATH_WIDTH = 3;
const PATH_OPACITY = 0.85;
const OTHER_PATH_DASH = [6, 4];
/** A top-rope line has no quickdraw: it is drawn dashed from its disc to its anchor, like on the site. */
const TOP_ROPE_DASH = [3, 4];
const DISC_STRING_WIDTH = 1.5;
const QUICKDRAW_LINE_WIDTH = 1.5;
const ANCHOR_LINE_WIDTH = 3;
/** The diamond of an anchor is filled with the colour of its line, see-through: the plan shows under it. */
const ANCHOR_FILL_OPACITY = 0.45;
/** The centre of a point, the place kept for it, is a dot of its colour, ringed with white to show on the dark drawings of the plan. */
const CENTRE_DOT_RADIUS = 2.5;
const CENTRE_RING_WIDTH = 1;
const CENTRE_RING_COLOUR = 'white';
const SET_ASIDE_DASH = [3, 3];
const PROPOSED_DASH = [5, 3];
const DISC_NUMBER_COLOUR = 'white';
/** The number of a disc is written this high, as a share of its radius. */
const DISC_NUMBER_SHARE = 1.1;
const SUSPECT_RADIUS = 14;
const CURRENT_SUSPECT_RADIUS = 20;
const SUSPECT_LINE_WIDTH = 2;
const CURRENT_SUSPECT_LINE_WIDTH = 4;
const LINKING_WIDTH = 6;
const LINKING_OPACITY = 0.5;
/** How much of each part shows, by how it stands out: a line highlighted stands out by the others fading. */
const EMPHASIS_OPACITY: Record<Emphasis, number> = { normal: 1, highlighted: 1, faded: 0.5 };

export function drawScene(context: CanvasRenderingContext2D, scene: Scene, marks: SceneMarks): void {
  for (const disc of scene.discs) {
    context.setLineDash(disc.isTopRope ? TOP_ROPE_DASH : []);
    const width = disc.isTopRope ? PATH_WIDTH : DISC_STRING_WIDTH;
    strokeLine(context, [disc.centre, disc.bottom], disc.colour, width, PATH_OPACITY * EMPHASIS_OPACITY[disc.emphasis]);
  }
  for (const segment of scene.segments) {
    context.setLineDash(segment.isOtherPath ? OTHER_PATH_DASH : []);
    strokeLine(context, [segment.start, segment.end], segment.colour, PATH_WIDTH, PATH_OPACITY * EMPHASIS_OPACITY[segment.emphasis]);
  }
  context.setLineDash(SET_ASIDE_DASH);
  for (const { rectangle, emphasis } of scene.setAside) {
    context.globalAlpha = EMPHASIS_OPACITY[emphasis];
    strokeBox(context, rectangle, LONE_COLOUR, QUICKDRAW_LINE_WIDTH);
  }
  for (const point of scene.points) {
    const opacity = EMPHASIS_OPACITY[point.emphasis];
    const colour = point.isDoubtful ? DOUBTFUL_COLOUR : point.colour;
    context.globalAlpha = opacity;
    context.setLineDash(point.isProposed ? PROPOSED_DASH : []);
    if (point.kind === 'anchor') drawDiamond(context, point.box, colour, opacity);
    else strokeBox(context, point.box, colour, QUICKDRAW_LINE_WIDTH);
    context.setLineDash([]);
    drawCentre(context, centredBox(point.box).centre, colour);
  }
  for (const disc of scene.discs) {
    context.globalAlpha = EMPHASIS_OPACITY[disc.emphasis];
    drawDisc(context, disc);
  }
  context.globalAlpha = 1;
  for (const { at, isCurrent } of marks.suspects) {
    context.beginPath();
    context.arc(at.x, at.y, isCurrent ? CURRENT_SUSPECT_RADIUS : SUSPECT_RADIUS, 0, 2 * Math.PI);
    context.strokeStyle = DOUBTFUL_COLOUR;
    context.lineWidth = isCurrent ? CURRENT_SUSPECT_LINE_WIDTH : SUSPECT_LINE_WIDTH;
    context.stroke();
  }
  if (marks.linking !== null) {
    const { places, pointer, colour } = marks.linking;
    strokeLine(context, places, colour, LINKING_WIDTH, LINKING_OPACITY);
    const last = places.at(-1);
    if (pointer !== null && last !== undefined) {
      context.setLineDash(OTHER_PATH_DASH);
      strokeLine(context, [last, pointer], colour, PATH_WIDTH, PATH_OPACITY);
      context.setLineDash([]);
    }
  }
  if (marks.marked !== null) strokeMarkedBox(context, marks.marked);
}

function strokeLine(context: CanvasRenderingContext2D, places: Point[], colour: string, width: number, opacity: number) {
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

function drawDiamond(context: CanvasRenderingContext2D, { left, top, width, height }: Rectangle, colour: string, opacity: number) {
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

function drawCentre(context: CanvasRenderingContext2D, { x, y }: Point, colour: string) {
  context.beginPath();
  context.arc(x, y, CENTRE_DOT_RADIUS, 0, 2 * Math.PI);
  context.fillStyle = colour;
  context.fill();
  context.strokeStyle = CENTRE_RING_COLOUR;
  context.lineWidth = CENTRE_RING_WIDTH;
  context.stroke();
}

function drawDisc(context: CanvasRenderingContext2D, { centre, radius, colour, number }: SceneDisc) {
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

/** Whether a place of the canvas is in the circle drawn around a place worth a look, however large it is drawn. */
export function isInSuspectMark(markCentre: Point, place: Point): boolean {
  return distance(markCentre, place) <= CURRENT_SUSPECT_RADIUS;
}

/** The box of a disc, in pixels of the canvas: to mark it. */
export function discBox({ centre, radius }: SceneDisc): Rectangle {
  return rectangleAround({ centre, size: { width: 2 * radius, height: 2 * radius } });
}
