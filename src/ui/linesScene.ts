import type { PointBox } from '../engine/detection/detection';
import { toUprightBox } from '../engine/framing/framing';
import { centredBox, distance, distanceToSegment, grown, rectangleAround, rectangleContains, type Point, type Rectangle } from '../engine/geometry';
import { anchorNames } from '../engine/lines/anchorNames';
import { linesFromLeft } from '../engine/lines/discs';
import { sectionNames, wallPitches, type SectionName } from '../engine/lines/pitches';
import { keysOfPath, stretchKey } from '../engine/profiles/stretches';
import { isProposed, isTopRope, isTopRopePath, lineById, mainPath, type FramedImage, type Line, type UprightPoint, type Wall, type WallPoint, type WallPointKind } from '../engine/lines/wall';
import {
  anchorDiamondSquare,
  DISC_RADIUS,
  DISC_STRING_WIDTH,
  DOUBTFUL_COLOUR,
  drawAnchorDiamond,
  drawAnchorName,
  drawNumberedDisc,
  drawPitchName,
  strokeBox,
  strokeCircle,
  strokeLine,
  strokeMarkedBox,
  TOP_ROPE_DASH,
} from './canvasDrawing';
import { drawCommentMarks, fadedFirst, markOnBox, markOnDiamond, markOnRound, type CommentMark } from './commentMarks';
import { rectangleToScreen, toScreen, type View } from './viewTransform';

/**
 * The step of the lines as drawn on the canvas, in its pixels: the paths of the lines, their points
 * and their discs. It is what is drawn and what answers the clicks.
 */

/**
 * Neighbour lines take the next colour, from the left. Six hues of one palette, of the same
 * lightness and as vivid as each hue allows, up to a limit (OKLCH: lightness 0.54, chroma up to
 * 0.145): blue, raspberry, teal, violet, green and magenta. They are deep enough to stand out on
 * the light panels of a plan and to carry the white number of a disc, and far from the orange of
 * what is doubtful and from the grey of lone points. In this order, two neighbours never have
 * close hues, nor the last and the first. On a photo, where the holds come in every colour and the
 * shadows are dark, a white edge along the traces and a white ring around the discs set them apart.
 */
const LINE_COLOURS = ['#1371bf', '#b34353', '#09816b', '#7659b9', '#398227', '#a04990'];
/** A point on no line. */
export const LONE_COLOUR = '#9e9e9e';
/** A point or a segment answers a click this close to it, in screen pixels; a comment shows its text as close. */
export const HIT_DISTANCE = 5;
/** A trace that goes along another is drawn beside it, this far, in screen pixels: a gap of 4 pixels between two paths. */
const BESIDE_OFFSET = 7;
/** The name of a pitch is written this far to the right of what is drawn of its section, in screen pixels. */
const PITCH_NAME_GAP = 4;
/**
 * A waypoint is a dot of this radius, in screen pixels, at every zoom: nothing on the wall gives it
 * a size. It is larger than the dot at the centre of the other points.
 */
const WAYPOINT_RADIUS = 4;

/**
 * How a part of the scene stands out: when a line is highlighted, its parts are drawn over the
 * others, which fade, and its points are grabbed first.
 */
export type Emphasis = 'normal' | 'highlighted' | 'faded';

export interface ScenePoint {
  id: number;
  kind: WallPointKind;
  /** Where it is drawn and clicked: the box of a quickdraw, the square of the diamond of an anchor, the square of the dot of a waypoint. */
  box: Rectangle;
  colour: string;
  isDoubtful: boolean;
  /** Proposed by the tracing where an anchor is likely: drawn dashed, until validated. */
  isProposed: boolean;
  /** The name of an anchor of the paths, written over it, as at the step of the routes: the instructions of a route can cite it. */
  name: string | null;
  comment: string | null;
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
  /** On a path climbed top-rope, through waypoints only: drawn dashed, as its routes are. */
  isTopRope: boolean;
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
  /** Its line is a top-rope line: its string is dashed, the start of its main path. */
  isTopRope: boolean;
  /** That of its line. */
  comment: string | null;
  emphasis: Emphasis;
}

/** A name of a pitch, or of pitches that go up the same section, written beside it, as at the step of the routes. */
export interface ScenePitchName {
  at: Point;
  text: string;
  emphasis: Emphasis;
}

export interface Scene {
  /** The colour of each line, by its id. */
  lineColours: Map<number, string>;
  points: ScenePoint[];
  segments: SceneSegment[];
  pitchNames: ScenePitchName[];
  discs: SceneDisc[];
  setAside: { box: PointBox; rectangle: Rectangle; emphasis: Emphasis }[];
  /** On the points and the discs, in the order they are drawn and found. */
  comments: CommentMark[];
}

/** The names written beside the paths: those of the anchors and of the pitches. They do not change with the view. */
export interface PathNames {
  anchors: Map<number, string>;
  sections: SectionName[];
}

/** The names written beside the paths of a wall. */
export function pathNamesOf(wall: Wall, upright: Map<number, UprightPoint>, discs: Map<number, Point>): PathNames {
  const anchors = anchorNames(wall);
  return { anchors, sections: sectionNames(wallPitches(wall, anchors), discs, anchors, upright) };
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
  /** Computed once for a wall, rather than at each move of the view. */
  names: PathNames = pathNamesOf(wall, upright, discs),
): Scene {
  const fromLeft = linesFromLeft(wall.lines, discs, upright);
  const colours = lineColours(fromLeft);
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
  const points = wall.points.map((point) => ({
    id: point.id,
    kind: point.kind,
    box: pointBox(point, view, framed),
    colour: colourOfPoint.get(point.id) ?? LONE_COLOUR,
    isDoubtful: point.isDoubtful,
    isProposed: isProposed(point),
    name: names.anchors.get(point.id) ?? null,
    comment: point.comment,
    emphasis: emphasisOf(highlightedPoints.has(point.id)),
  }));
  const byNumber = [...wall.lines].sort((first, second) => first.number - second.number);
  const segments = byNumber.flatMap((line) =>
    line.paths.flatMap((path, pathIndex) => {
      // The other paths are drawn from where they leave the main path: before, they are the same trace.
      const firstOwn = pathIndex === 0 ? 1 : Math.max(1, sharedStartLength(path, mainPath(line)));
      const topRope = isTopRopePath(path, upright);
      return path.slice(firstOwn).map((above, index) => {
        const below = path[firstOwn + index - 1]!;
        const emphasis = emphasisOf(line === highlighted);
        const colour = colours.get(line.id)!;
        return { lineId: line.id, pathIndex, below, above, start: screenOf(below), end: screenOf(above), colour, isOtherPath: pathIndex > 0, isTopRope: topRope, emphasis };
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
    return [{ lineId: line.id, number: line.number, centre: toScreen(view, place), radius: DISC_RADIUS, colour, bottom, isTopRope: isTopRope(line, upright), comment: line.comment, emphasis }];
  });
  const setAside = wall.setAside.map((box) => ({
    box,
    rectangle: rectangleToScreen(view, toUprightBox(box, framed.framing, framed.image)),
    emphasis: emphasisOf(false),
  }));
  const sortedPoints = byEmphasis(points);
  const sortedDiscs = byEmphasis(sceneDiscs);
  // The bubbles of the points over those of the discs, as a click finds a point first.
  const comments = fadedFirst([
    ...sortedDiscs.flatMap(({ comment, centre, radius, emphasis }) => (comment === null ? [] : [markOnRound(comment, centre, radius, EMPHASIS_OPACITY[emphasis])])),
    ...sortedPoints.flatMap((point) => (point.comment === null ? [] : [commentOnPoint(point.comment, point)])),
  ]);
  const drawnSegments = sideBySide(segments, fromLeft);
  const isOnHighlighted = (lineIds: number[]) => highlighted !== undefined && lineIds.includes(highlighted.id);
  const pitchNames = pitchNamesBeside(names.sections, drawnSegments, points, view, screenOf).map(({ lineIds, ...name }) => ({
    ...name,
    emphasis: emphasisOf(isOnHighlighted(lineIds)),
  }));
  return { lineColours: colours, points: sortedPoints, segments: byEmphasis(drawnSegments), pitchNames: byEmphasis(pitchNames), discs: sortedDiscs, setAside, comments };
}

/**
 * Where the names of the sections are written, in pixels of the canvas, with their lines: halfway up
 * each, to the right of the frames of its quickdraws and of the traces drawn beside its points.
 */
function pitchNamesBeside(
  sections: SectionName[],
  segments: SceneSegment[],
  points: ScenePoint[],
  view: View,
  screenOf: (id: number) => Point,
): { at: Point; text: string; lineIds: number[] }[] {
  if (sections.length === 0) return [];
  // How far right of its points each stretch is drawn, by its key: by its trace the furthest right.
  const rightOf = new Map<string, number>();
  for (const { below, above, start } of segments) {
    const key = stretchKey({ below, top: above });
    rightOf.set(key, Math.max(rightOf.get(key) ?? 0, start.x - screenOf(below).x));
  }
  const pointOf = new Map(points.map((point) => [point.id, point]));
  return sections.map(({ points: ids, middle, text, lineIds }) => {
    const traces = Math.max(0, ...keysOfPath(ids).map((key) => rightOf.get(key) ?? 0)) + PATH_WIDTH / 2 + EDGE_WIDTH;
    const frames = Math.max(0, ...ids.flatMap((id) => {
      const point = pointOf.get(id);
      return point?.kind === 'quickdraw' ? [point.box.width / 2] : [];
    }));
    const at = toScreen(view, middle);
    return { at: { x: at.x + Math.max(traces, frames) + PITCH_NAME_GAP, y: at.y }, text, lineIds };
  });
}

/** A comment on a point, its bubble on the edge of the shape of its kind. */
function commentOnPoint(text: string, { kind, box, emphasis }: ScenePoint): CommentMark {
  const opacity = EMPHASIS_OPACITY[emphasis];
  switch (kind) {
    case 'quickdraw':
      return markOnBox(text, box, opacity);
    case 'anchor':
      return markOnDiamond(text, box, opacity);
    case 'waypoint':
      return markOnRound(text, centredBox(box).centre, WAYPOINT_RADIUS, opacity);
  }
}

/** Where a point is drawn and clicked, in pixels of the canvas. */
function pointBox(point: WallPoint, view: View, framed: FramedImage): Rectangle {
  const box = rectangleToScreen(view, toUprightBox(point, framed.framing, framed.image));
  switch (point.kind) {
    case 'quickdraw':
      return box;
    case 'anchor':
      return anchorDiamondSquare(box);
    case 'waypoint':
      return rectangleAround({ centre: centredBox(box).centre, size: { width: 2 * WAYPOINT_RADIUS, height: 2 * WAYPOINT_RADIUS } });
  }
}

function byEmphasis<Part extends { emphasis: Emphasis }>(parts: Part[]): Part[] {
  return [...parts].sort((first, second) => EMPHASIS_ORDER.indexOf(first.emphasis) - EMPHASIS_ORDER.indexOf(second.emphasis));
}

/** The colour of each line: one after the other from the left, by their disc, or their lowest point without one. */
function lineColours(fromLeft: Line[]): Map<number, string> {
  return new Map(fromLeft.map((line, index) => [line.id, LINE_COLOURS[index % LINE_COLOURS.length]!]));
}

/** How many points a path shares with another from their start. */
function sharedStartLength(path: number[], other: number[]): number {
  let length = 0;
  while (length < path.length && path[length] === other[length]) length++;
  return length;
}

/**
 * The traces that go between the same two points, drawn side by side, never one over the other: the
 * first stays on the points, the others go beside it on the side of their line, those of the lines on
 * its left on its left, the others on its right, the nearest first. A main path comes before the
 * other paths, then the lines by their number; a trace keeps its side from one segment to the next.
 */
function sideBySide(segments: SceneSegment[], fromLeft: Line[]): SceneSegment[] {
  const placeOf = new Map(fromLeft.map(({ id }, index) => [id, index]));
  const onSamePoints = new Map<string, SceneSegment[]>();
  for (const segment of segments) {
    const { below, above } = segment;
    const key = below < above ? `${below}-${above}` : `${above}-${below}`;
    onSamePoints.set(key, [...(onSamePoints.get(key) ?? []), segment]);
  }
  return [...onSamePoints.values()].flatMap((traces) => {
    const sorted = traces.sort((one, other) => Number(one.isOtherPath) - Number(other.isOtherPath));
    const first = sorted[0]!;
    const others = sorted.slice(1);
    const place = (trace: SceneSegment) => placeOf.get(trace.lineId)!;
    const onLeft = others.filter((trace) => place(trace) < place(first)).sort((one, other) => place(other) - place(one));
    const onRight = others.filter((trace) => place(trace) >= place(first)).sort((one, other) => place(one) - place(other));
    return [first, ...onLeft.map((trace, index) => besideBy(trace, index + 1)), ...onRight.map((trace, index) => besideBy(trace, -(index + 1)))];
  });
}

/** A trace drawn beside the points, by its rank across them: on the left for a rank above 0, on the right below. */
function besideBy(trace: SceneSegment, rank: number): SceneSegment {
  const [start, end] = movedAcross(trace.start, trace.end, rank * BESIDE_OFFSET);
  return { ...trace, start, end };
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
  const point = scene.points.findLast(({ box }) => rectangleContains(grown(box, HIT_DISTANCE), place));
  if (point) return { about: 'point', point };
  const setAside = scene.setAside.find(({ rectangle }) => rectangleContains(grown(rectangle, HIT_DISTANCE), place));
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

/** What is drawn over the scene: what the menu is about, the path being linked, the places worth a look. */
export interface SceneMarks {
  marked: Rectangle | null;
  /** The path the linking goes on from, up to the last point linked, the pointer, and the colour of its line. */
  linking: { places: Point[]; pointer: Point | null; colour: string } | null;
  suspects: { at: Point; isCurrent: boolean }[];
}

const PATH_WIDTH = 3;
const PATH_OPACITY = 0.85;
/** The white edge of the traces and of the strings of the discs, this wide on each side of them; the ring of the discs. */
const EDGE_WIDTH = 1;
const EDGE_COLOUR = 'white';
const EDGE_OPACITY = 0.8;
const DISC_RING_WIDTH = 1.5;
const OTHER_PATH_DASH = [6, 4];
const QUICKDRAW_LINE_WIDTH = 1.5;
/** The centre of a point, the place kept for it, is a dot of its colour, ringed with white to show on the dark drawings of the plan. */
const CENTRE_DOT_RADIUS = 2.5;
const CENTRE_RING_WIDTH = 1;
const CENTRE_RING_COLOUR = 'white';
const SET_ASIDE_DASH = [3, 3];
const PROPOSED_DASH = [5, 3];
const SUSPECT_RADIUS = 14;
const CURRENT_SUSPECT_RADIUS = 20;
const SUSPECT_LINE_WIDTH = 2;
const CURRENT_SUSPECT_LINE_WIDTH = 4;
const LINKING_WIDTH = 6;
const LINKING_OPACITY = 0.5;
/** How much of each part shows, by how it stands out: a line highlighted stands out by the others fading. */
const EMPHASIS_OPACITY: Record<Emphasis, number> = { normal: 1, highlighted: 1, faded: 0.5 };

export function drawScene(context: CanvasRenderingContext2D, scene: Scene, marks: SceneMarks): void {
  const strokes = [
    ...scene.discs.map(({ centre, bottom, colour, isTopRope, emphasis }) => ({
      places: [centre, bottom],
      colour,
      width: isTopRope ? PATH_WIDTH : DISC_STRING_WIDTH,
      dash: isTopRope ? TOP_ROPE_DASH : [],
      emphasis,
    })),
    ...scene.segments.map(({ start, end, colour, isOtherPath, isTopRope, emphasis }) => ({
      places: [start, end],
      colour,
      width: PATH_WIDTH,
      dash: isOtherPath ? OTHER_PATH_DASH : isTopRope ? TOP_ROPE_DASH : [],
      emphasis,
    })),
  ];
  // All the edges first: one drawn over a trace would cut it where two traces meet.
  for (const { places, width, dash, emphasis } of strokes) {
    context.setLineDash(dash);
    strokeLine(context, places, EDGE_COLOUR, width + 2 * EDGE_WIDTH, EDGE_OPACITY * EMPHASIS_OPACITY[emphasis]);
  }
  for (const { places, colour, width, dash, emphasis } of strokes) {
    context.setLineDash(dash);
    strokeLine(context, places, colour, width, PATH_OPACITY * EMPHASIS_OPACITY[emphasis]);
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
    const centreRadius = drawShape(context, point, colour, opacity);
    context.setLineDash([]);
    drawCentre(context, centredBox(point.box).centre, centreRadius, colour);
    if (point.name !== null) drawAnchorName(context, point.box, point.name);
  }
  for (const { at, text, emphasis } of scene.pitchNames) {
    context.globalAlpha = EMPHASIS_OPACITY[emphasis];
    drawPitchName(context, at, text);
  }
  for (const disc of scene.discs) {
    context.globalAlpha = EMPHASIS_OPACITY[disc.emphasis];
    drawNumberedDisc(context, disc.centre, disc.radius, disc.colour, disc.number);
    strokeCircle(context, disc.centre, disc.radius, EDGE_COLOUR, DISC_RING_WIDTH);
  }
  context.globalAlpha = 1;
  drawCommentMarks(context, scene.comments);
  for (const { at, isCurrent } of marks.suspects) {
    strokeCircle(context, at, isCurrent ? CURRENT_SUSPECT_RADIUS : SUSPECT_RADIUS, DOUBTFUL_COLOUR, isCurrent ? CURRENT_SUSPECT_LINE_WIDTH : SUSPECT_LINE_WIDTH);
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

/** The shape of a point around its centre, by its kind; the radius of the dot of its centre. */
function drawShape(context: CanvasRenderingContext2D, { kind, box }: ScenePoint, colour: string, opacity: number): number {
  switch (kind) {
    case 'quickdraw':
      strokeBox(context, box, colour, QUICKDRAW_LINE_WIDTH);
      return CENTRE_DOT_RADIUS;
    case 'anchor':
      drawAnchorDiamond(context, box, colour, opacity);
      return CENTRE_DOT_RADIUS;
    case 'waypoint':
      // Its centre alone, larger: there is no quickdraw nor anchor there.
      return WAYPOINT_RADIUS;
  }
}

function drawCentre(context: CanvasRenderingContext2D, { x, y }: Point, radius: number, colour: string) {
  context.beginPath();
  context.arc(x, y, radius, 0, 2 * Math.PI);
  context.fillStyle = colour;
  context.fill();
  context.strokeStyle = CENTRE_RING_COLOUR;
  context.lineWidth = CENTRE_RING_WIDTH;
  context.stroke();
}

/** Whether a place of the canvas is in the circle drawn around a place worth a look, however large it is drawn. */
export function isInSuspectMark(markCentre: Point, place: Point): boolean {
  return distance(markCentre, place) <= CURRENT_SUSPECT_RADIUS;
}

/** The box of a disc, in pixels of the canvas: to mark it. */
export function discBox({ centre, radius }: SceneDisc): Rectangle {
  return rectangleAround({ centre, size: { width: 2 * radius, height: 2 * radius } });
}
