import { best, distance, distanceToSegment, rectangleContains, type Point, type Rectangle } from '../engine/geometry';
import type { LinePlace } from '../engine/profiles/alongLine';
import type { PanelMap } from '../engine/profiles/panels';
import type { Profile } from '../engine/profiles/profiles';
import type { Stretch } from '../engine/profiles/stretches';
import { anchorDiamondSquare, DISC_RADIUS, DISC_STRING_WIDTH, drawAnchorDiamond, drawNumberedDisc, fillCircle, markedSquare, strokeLine, strokeMarkedBox } from './canvasDrawing';
import { mixedColour, type Rgb } from './colourMixing';
import { drawCommentMarks, fadedFirst, markOnDiamond, markOnRound, type CommentMark } from './commentMarks';
import { rectangleToScreen, toScreen, type View } from './viewTransform';

/**
 * The step of the profiles as drawn on the canvas, in its pixels: each stretch in the colour of its
 * profile, and the discs of the lines, to tell them apart, each hanging from the first point of its
 * line by a string, which has no profile. It is what is drawn and what answers the clicks.
 */

/** A colour of the scale of the profiles, and the angle it stands for, in degrees. */
type ColourStop = { angle: number; colour: Rgb };

/**
 * The colours of the profiles follow their angles, with no jump between two angles: green for the
 * vertical; blue at 10° of slab, then a dark violet at 30°, more than slabs lean; orange at 12° of
 * overhang, red at 45°, where most overhangs are, then a dark red at 90°, so that a roof stays
 * apart. All are deep enough to show on the light panels of a plan.
 */
const COLOUR_STOPS: ColourStop[] = [
  { angle: -30, colour: [0x4a, 0x14, 0x8c] },
  { angle: -10, colour: [0x1e, 0x88, 0xe5] },
  { angle: 0, colour: [0x43, 0xa0, 0x47] },
  { angle: 12, colour: [0xfb, 0x8c, 0x00] },
  { angle: 45, colour: [0xd3, 0x2f, 0x2f] },
  { angle: 90, colour: [0x7f, 0x00, 0x00] },
];
/** The discs and the anchors only tell the lines apart, and give them whole to a click, in a grey that leaves the colours to the profiles. */
const LINE_END_COLOUR = '#455a64';
/** A point or a stretch answers a click this close to it, in screen pixels; a comment shows its text as close. */
export const HIT_DISTANCE = 6;
/** Red, green, blue and alpha of a panel highlighted: a white veil, which lightens it under the stretches. */
const PANEL_TINT = [255, 255, 255, 110];

export interface SceneStretch {
  key: string;
  below: number;
  top: number;
  lineId: number;
  start: Point;
  end: Point;
  /** That of its profile; null when it has none yet. */
  colour: string | null;
  /** Other stretches are highlighted, a line or a panel: this one fades. */
  isFaded: boolean;
}

export interface SceneDisc {
  centre: Point;
  number: number;
  lineId: number;
  /** The first point of the main path of its line, where its string goes up to. */
  bottom: Point;
  /** Its line has stretches to give a profile to. A top rope up to its anchor alone has none: a click goes through its disc. */
  hasStretches: boolean;
  /** That of its line. */
  comment: string | null;
}

/**
 * The anchor at the top of a path of a line, drawn as a diamond in the square given. A click on it
 * gives the line of the stretches up to it, as near it; an anchor that is the top of none goes
 * through.
 */
export interface SceneAnchor {
  square: Rectangle;
  pointId: number;
  isFaded: boolean;
}

/** A point at an end of stretches, each once: that a click along a line starts from. */
export interface ScenePoint {
  pointId: number;
  /** The line of its first stretch not faded, or else of its first stretch. */
  lineId: number;
  at: Point;
  /** All its stretches fade. */
  isFaded: boolean;
}

/** What a click is on: a whole line, by its disc or one of its anchors, or a place along a line, a quickdraw or a stretch. */
export type ClickedLine = { kind: 'line'; lineId: number } | { kind: 'along'; lineId: number; place: LinePlace };

/** A panel tinted, laid over the image where the panel lies: the tint over the panel, the rest clear. */
export interface PanelTint {
  mask: OffscreenCanvas;
  /** Where the mask is laid. */
  rectangle: Rectangle;
}

export interface ProfilesScene {
  /** Those highlighted last: drawn over the others, and found first. */
  stretches: SceneStretch[];
  points: ScenePoint[];
  anchors: SceneAnchor[];
  discs: SceneDisc[];
  /** The panel highlighted, tinted over the image: where its profile applies. */
  panel: PanelTint | null;
  /** On the discs and the points drawn, in the order they are drawn and found. */
  comments: CommentMark[];
}

/** The colour of an angle, mixed between the two stops around it, as the eye sees colours; beyond the stops, the last one. */
export function colourOfAngle(angle: number): string {
  const nextIndex = COLOUR_STOPS.findIndex((stop) => stop.angle >= angle);
  if (nextIndex === -1) return rgb(COLOUR_STOPS.at(-1)!.colour);
  if (nextIndex === 0) return rgb(COLOUR_STOPS[0]!.colour);
  const [previous, next] = [COLOUR_STOPS[nextIndex - 1]!, COLOUR_STOPS[nextIndex]!];
  return rgb(mixedColour(previous.colour, next.colour, (angle - previous.angle) / (next.angle - previous.angle)));
}

function rgb([red, green, blue]: Rgb): string {
  return `rgb(${red}, ${green}, ${blue})`;
}

export function profilesSceneOf(
  stretches: Stretch[],
  /** The profile drawn on each stretch that has one, by its key. */
  drawn: Map<string, number>,
  list: Profile[],
  /** The anchors at the tops of the paths, each once, in the upright image. */
  anchors: { box: Rectangle; pointId: number }[],
  discs: SceneDisc[],
  /** The comments of the points, by their ids. */
  pointComments: Map<number, string>,
  view: View,
  /** In the upright image. */
  highlighted: { keys: Set<string>; panel: PanelTint | null } | null,
): ProfilesScene {
  // The colour of a profile follows its angle, and changes with it alone.
  const colours = new Map(list.map(({ id, angle }) => [id, colourOfAngle(angle)]));
  const sceneStretches = stretches.map(({ key, below, top, lineId, from, to }) => {
    const profileId = drawn.get(key);
    const colour = profileId === undefined ? null : colours.get(profileId)!;
    const isFaded = highlighted !== null && !highlighted.keys.has(key);
    return { key, below, top, lineId, start: toScreen(view, from), end: toScreen(view, to), colour, isFaded };
  });
  const points = pointsOf(sceneStretches);
  const pointById = new Map(points.map((point) => [point.pointId, point]));
  const panel = highlighted?.panel ?? null;
  // An anchor fades with the stretches up to it, or, with none, whenever something is highlighted.
  const sceneAnchors = anchors.map(({ box, pointId }) => ({
    square: anchorDiamondSquare(rectangleToScreen(view, box)),
    pointId,
    isFaded: pointById.get(pointId)?.isFaded ?? highlighted !== null,
  }));
  const sceneDiscs = discs.map((disc) => ({ ...disc, centre: toScreen(view, disc.centre), bottom: toScreen(view, disc.bottom) }));
  return {
    stretches: sceneStretches.sort((first, second) => Number(second.isFaded) - Number(first.isFaded)),
    points,
    anchors: sceneAnchors,
    discs: sceneDiscs,
    panel: panel === null ? null : { mask: panel.mask, rectangle: rectangleToScreen(view, panel.rectangle) },
    comments: commentMarks(points, sceneAnchors, sceneDiscs, pointComments),
  };
}

/**
 * The comments on the points, then on the discs, as they are drawn: an anchor is drawn as a
 * diamond, the other points as the joints of their stretches.
 */
function commentMarks(points: ScenePoint[], anchors: SceneAnchor[], discs: SceneDisc[], pointComments: Map<number, string>): CommentMark[] {
  const anchorIds = new Set(anchors.map(({ pointId }) => pointId));
  const opacityOf = (isFaded: boolean) => (isFaded ? FADED_OPACITY : 1);
  return fadedFirst([
    ...points.flatMap(({ pointId, at, isFaded }) => {
      const comment = pointComments.get(pointId);
      return comment === undefined || anchorIds.has(pointId) ? [] : [markOnRound(comment, at, JOINT_RADIUS, opacityOf(isFaded))];
    }),
    ...anchors.flatMap(({ pointId, square, isFaded }) => {
      const comment = pointComments.get(pointId);
      return comment === undefined ? [] : [markOnDiamond(comment, square, opacityOf(isFaded))];
    }),
    ...discs.flatMap(({ comment, centre }) => (comment === null ? [] : [markOnRound(comment, centre, DISC_RADIUS, 1)])),
  ]);
}

/** A panel of a map, tinted, and where its map lies in the upright image: laid over the image, it shows where the panel is. */
export function panelMask(map: PanelMap, panel: number): PanelTint {
  const pixels = new ImageData(map.width, map.height);
  map.areaOfPixel.forEach((area, pixel) => {
    if (area === panel) pixels.data.set(PANEL_TINT, pixel * PANEL_TINT.length);
  });
  const mask = new OffscreenCanvas(map.width, map.height);
  const context = mask.getContext('2d');
  if (context === null) throw new Error('The browser cannot draw the panel');
  context.putImageData(pixels, 0, 0);
  return { mask, rectangle: { left: map.origin.x, top: map.origin.y, width: map.width / map.scale, height: map.height / map.scale } };
}

/**
 * What of a line is under a place of the canvas: a disc or an anchor, for the whole line, if it has
 * stretches; else a point at an end of a stretch, else a stretch, for a place along it. The
 * nearest, those of what is highlighted first.
 */
export function lineAt(scene: ProfilesScene, place: Point): ClickedLine | null {
  const disc = scene.discs.find(({ centre, hasStretches }) => hasStretches && distance(place, centre) <= DISC_RADIUS);
  if (disc !== undefined) return { kind: 'line', lineId: disc.lineId };
  const anchor = scene.anchors.find(({ square }) => rectangleContains(square, place));
  const anchorPoint = anchor === undefined ? undefined : scene.points.find(({ pointId }) => pointId === anchor.pointId);
  if (anchorPoint !== undefined) return { kind: 'line', lineId: anchorPoint.lineId };
  const point = nearest(scene.points, ({ at }) => distance(place, at));
  if (point !== null && scene.anchors.some(({ pointId }) => pointId === point.pointId)) return { kind: 'line', lineId: point.lineId };
  if (point !== null) return { kind: 'along', lineId: point.lineId, place: { kind: 'point', pointId: point.pointId } };
  const stretch = stretchWithin(scene, place, null);
  return stretch === null ? null : { kind: 'along', lineId: stretch.lineId, place: { kind: 'stretch', key: stretch.key } };
}

/** The stretch within reach of a place of the canvas, among some by their keys, or among all. */
export function stretchWithin(scene: ProfilesScene, place: Point, keys: Set<string> | null): SceneStretch | null {
  const candidates = keys === null ? scene.stretches : scene.stretches.filter(({ key }) => keys.has(key));
  return nearest(candidates, (stretch) => distanceToSegment(place, stretch.start, stretch.end));
}

/** The key of the stretch nearest to a place of the upright image, among some, however far: the one the pointer follows along a line. */
export function nearestStretch(stretches: Stretch[], place: Point, keys: Set<string>): string | null {
  return best(stretches, ({ key, from, to }) => (keys.has(key) ? distanceToSegment(place, from, to) : null))?.candidate.key ?? null;
}

/** The stretch or the point within reach of a click by a distance, the nearest, those not faded first. */
function nearest<Candidate extends { isFaded: boolean }>(candidates: Candidate[], distanceTo: (candidate: Candidate) => number): Candidate | null {
  const near = candidates
    .map((candidate) => ({ candidate, distance: distanceTo(candidate) }))
    .filter(({ distance }) => distance <= HIT_DISTANCE)
    .sort((first, second) => Number(first.candidate.isFaded) - Number(second.candidate.isFaded) || first.distance - second.distance);
  return near[0]?.candidate ?? null;
}

/** The points at the ends of the stretches, each once: the lowest point of a line is the top of none. */
function pointsOf(stretches: SceneStretch[]): ScenePoint[] {
  const points = new Map<number, ScenePoint>();
  for (const { below, top, start, end, lineId, isFaded } of stretches) {
    for (const [pointId, at] of [
      [below, start],
      [top, end],
    ] as const) {
      const known = points.get(pointId);
      if (known === undefined || (known.isFaded && !isFaded)) points.set(pointId, { pointId, lineId, at, isFaded });
    }
  }
  return [...points.values()];
}

const STRETCH_WIDTH = 5;
/** Under each stretch, a white edge: it shows on the dark parts of a plan, and in the gaps of a dashed stretch. */
const EDGE_WIDTH = 9;
const EDGE_OPACITY = 0.85;
/** A stretch with no profile yet: a thin grey dashed trace, to show where the line is and where to click. */
const UNSET_COLOUR = '#607d8b';
const UNSET_WIDTH = 2;
const UNSET_EDGE_WIDTH = 5;
const UNSET_DASH = [6, 5];
const FADED_OPACITY = 0.3;
/** The ends of the stretches, the points of the lines. */
const JOINT_RADIUS = 3;
const JOINT_COLOUR = '#263238';
/** The string from a disc up to its line is in the colour of the disc, as it has no profile; on a white edge, as the stretches. */
const DISC_STRING_EDGE_WIDTH = 4.5;

export function drawProfilesScene(context: CanvasRenderingContext2D, scene: ProfilesScene, marked: Point | null): void {
  if (scene.panel !== null) {
    const { mask, rectangle } = scene.panel;
    context.drawImage(mask, rectangle.left, rectangle.top, rectangle.width, rectangle.height);
  }
  context.lineCap = 'round';
  context.setLineDash([]);
  for (const { centre, bottom } of scene.discs) {
    const ends = [centre, bottom];
    strokeLine(context, ends, 'white', DISC_STRING_EDGE_WIDTH, EDGE_OPACITY);
    strokeLine(context, ends, LINE_END_COLOUR, DISC_STRING_WIDTH, 1);
  }
  for (const stretch of scene.stretches) {
    const opacity = stretch.isFaded ? FADED_OPACITY : 1;
    const ends = [stretch.start, stretch.end];
    context.setLineDash([]);
    strokeLine(context, ends, 'white', stretch.colour === null ? UNSET_EDGE_WIDTH : EDGE_WIDTH, EDGE_OPACITY * opacity);
    if (stretch.colour === null) {
      context.setLineDash(UNSET_DASH);
      strokeLine(context, ends, UNSET_COLOUR, UNSET_WIDTH, opacity);
    } else {
      strokeLine(context, ends, stretch.colour, STRETCH_WIDTH, opacity);
    }
  }
  context.setLineDash([]);
  context.lineCap = 'butt';
  for (const { at, isFaded } of scene.points) {
    context.globalAlpha = isFaded ? FADED_OPACITY : 1;
    fillCircle(context, at, JOINT_RADIUS, JOINT_COLOUR);
  }
  for (const { square, isFaded } of scene.anchors) drawAnchorDiamond(context, square, LINE_END_COLOUR, isFaded ? FADED_OPACITY : 1);
  context.globalAlpha = 1;
  for (const { centre, number } of scene.discs) drawNumberedDisc(context, centre, DISC_RADIUS, LINE_END_COLOUR, number);
  drawCommentMarks(context, scene.comments);
  if (marked !== null) strokeMarkedBox(context, markedSquare(marked));
}
