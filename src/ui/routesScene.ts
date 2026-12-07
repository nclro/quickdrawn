import { best, distance, distanceToSegment, type Point, type Rectangle } from '../engine/geometry';
import { discSizesAround, type DiscSizes, type PitchLabel, type RouteSizes, type RouteTrait } from '../engine/routes/sideBySide';
import {
  anchorDiamondSquare,
  DISC_RADIUS,
  DOUBTFUL_COLOUR,
  drawAnchorDiamond,
  drawAnchorName,
  drawPitchName,
  fillCircle,
  strokeLine,
  TOP_ROPE_DASH,
} from './canvasDrawing';
import { drawCommentMarks, markOnDiamond, markOnRound, type CommentMark } from './commentMarks';
import { rectangleToScreen, toScreen, type View } from './viewTransform';

/**
 * The step of the routes as drawn on the canvas, in its pixels, as the site of the club draws them:
 * a trait for each route, pitch by pitch, side by side, with a dark edge, and a disc under each
 * line, ringed with the colours of its routes from the foot. Under them, the paths of the lines,
 * thin, show those a route can take; the anchors are diamonds, as at the step of the lines, with
 * their names. Beside the traits, the names of the pitches the plan does not show otherwise, which
 * the list of the routes gives.
 * It is what is drawn and what answers the clicks.
 */

/** The paths of the lines, under the routes: thin, in a grey that leaves the colours to the routes. */
const PATH_COLOUR = '#546e7a';
const PATH_WIDTH = 1.5;
/** An anchor is a diamond in the grey of the paths, as at the other steps, over the ends of the traits that reach it. */
const ANCHOR_COLOUR = PATH_COLOUR;
const ANCHOR_OPACITY = 1;
const PATH_OPACITY = 0.8;
/** The dark edge of the traits, see-through, and the traits, a little see-through, as on the site. */
const EDGE_COLOUR = 'rgba(0, 0, 0, 0.55)';
const TRAIT_OPACITY = 0.85;
/** The routes other than the one chosen in the menu fade, while the menu is open. */
const FADED_OPACITY = 0.25;
/** A dash of a two-coloured route, or of a route of a top-rope line, is this many trait widths long. */
const DASH_WIDTHS = 3;
const DISC_COLOUR = 'white';
const DISC_SHADOW = 'rgba(0, 0, 0, 0.45)';
const DISC_SHADOW_BLUR = 3;
const DISC_NUMBER_COLOUR = '#263238';
/** A route or a disc answers a click this close to it, in screen pixels, however thin it is drawn; a comment shows its text as close. */
export const HIT_DISTANCE = 6;
/** The place an alert is about is ringed in orange, as the places worth a look of the step of the lines; at least this large, in screen pixels. */
const ALERT_RING_MIN_RADIUS = 16;
/** The ring goes this many times as far out as the edge of the disc, so as to leave the disc seen. */
const ALERT_RING_DISC_SHARE = 1.5;
const ALERT_RING_WIDTH = 3;
/** A full turn, in radians; the rings of the discs start at the top, clockwise. */
const TURN = 2 * Math.PI;
const TOP_ANGLE = -Math.PI / 2;
/** A quickdraw or a waypoint is not drawn, only the traits through it: the bubble of its comment is this far from its centre, in screen pixels. */
const POINT_REACH = 3;

export interface SceneTrait {
  routeKey: string;
  lineId: number;
  places: Point[];
  /** One colour code, or two for a two-coloured route. */
  colours: string[];
  /** Its pitch has no quickdraw, climbed top-rope: the trait is dashed. */
  isTopRope: boolean;
  /** Its pitch starts at the foot of its line: the trait starts from the disc. */
  isFromDisc: boolean;
  isFaded: boolean;
}

export interface SceneDisc {
  lineId: number;
  number: number;
  /** In the upright image, then on the canvas. */
  centre: Point;
  /** The colours of each of its routes, in their order around the ring. */
  routes: string[][];
  /** That of its line. */
  comment: string | null;
}

/** A path of a line, under the routes: thin, and dashed for a path without a quickdraw. */
export interface ScenePath {
  places: Point[];
  isTopRope: boolean;
}

export interface RoutesScene {
  paths: ScenePath[];
  /** The one chosen last: drawn over the others, and found first. */
  traits: SceneTrait[];
  discs: SceneDisc[];
  anchors: SceneAnchor[];
  pitchLabels: PitchLabel[];
  traitWidths: TraitWidths;
  discSizes: DiscSizes;
  /** The place an alert is about, if one is shown. */
  alertPlace: Point | null;
  /** On the points, the anchors and the discs, in the order they are drawn and found. */
  comments: CommentMark[];
}

/** The widths of the traits, in screen pixels: at the scale of the view. */
export interface TraitWidths {
  traitWidth: number;
  /** The dark edge of a trait, wider than it. */
  edgeWidth: number;
}

/** An anchor, by its box in the upright image. */
export interface RouteAnchor {
  box: Rectangle;
  /** Its name, written over it. */
  name: string;
  comment: string | null;
}

/** An anchor on the canvas, by the square of its diamond. */
export interface SceneAnchor {
  square: Rectangle;
  name: string;
  comment: string | null;
}

/** What the routes are drawn from, in the upright image. */
export interface RoutesDrawing {
  /** The traits of the routes, dashed for those whose pitch has no quickdraw, climbed top-rope. */
  traits: (RouteTrait & { isTopRope: boolean })[];
  pitchLabels: PitchLabel[];
  /** The paths of the lines, from the disc of each line that has one up to its anchor. */
  paths: ScenePath[];
  discs: SceneDisc[];
  /** The anchors the paths of the lines go up to. */
  anchors: RouteAnchor[];
  /** The other points of the lines that have a comment: they are not drawn, only the traits through them. */
  commentedPoints: { at: Point; comment: string }[];
  sizes: RouteSizes;
}

export function routesSceneOf(drawing: RoutesDrawing, view: View, chosenRouteKey: string | null, alertPlace: Point | null): RoutesScene {
  const traitWidths = { traitWidth: drawing.sizes.traitWidth * view.scale, edgeWidth: drawing.sizes.edgeWidth * view.scale };
  const discSizes = discSizesOnScreen(drawing.sizes, view.scale);
  const discs = drawing.discs.map((disc) => ({ ...disc, centre: toScreen(view, disc.centre) }));
  const anchors = drawing.anchors.map(({ box, name, comment }) => ({ square: anchorDiamondSquare(rectangleToScreen(view, box)), name, comment }));
  const traits = drawing.traits.map(({ route, places, isTopRope }) => ({
    routeKey: route.key,
    lineId: route.lineId,
    places: places.map((place) => toScreen(view, place)),
    colours: route.colours.map(({ hex }) => hex),
    isTopRope,
    isFromDisc: route.isFromDisc,
    isFaded: chosenRouteKey !== null && route.key !== chosenRouteKey,
  }));
  return {
    paths: drawing.paths.map(({ places, isTopRope }) => ({ places: places.map((place) => toScreen(view, place)), isTopRope })),
    traits: startingUnderDiscs(traits, discs, discSizes.discRadius - traitWidths.edgeWidth / 2).sort(
      (first, second) => Number(second.isFaded) - Number(first.isFaded),
    ),
    discs,
    anchors,
    pitchLabels: drawing.pitchLabels.map(({ at, text }) => ({ at: toScreen(view, at), text })),
    traitWidths,
    discSizes,
    alertPlace: alertPlace === null ? null : toScreen(view, alertPlace),
    // Beside the points, on the edge of the anchors and of the discs, as they are drawn.
    comments: [
      ...drawing.commentedPoints.map(({ at, comment }) => markOnRound(comment, toScreen(view, at), POINT_REACH, 1)),
      ...anchors.flatMap(({ square, comment }) => (comment === null ? [] : [markOnDiamond(comment, square, 1)])),
      ...discs.flatMap(({ centre, comment }) => (comment === null ? [] : [markOnRound(comment, centre, discSizes.discRadius + discSizes.discEdge, 1)])),
    ],
  };
}

/**
 * A disc is drawn at the scale of the view, as on the site, but never larger on the screen than
 * those of the other steps, whose radius is that of its white centre: on a photo taken close, a
 * disc at the scale of the wall would hide its foot; seen from afar, it does not cover its neighbours.
 */
function discSizesOnScreen(wallSizes: RouteSizes, scale: number): DiscSizes {
  return discSizesAround(Math.min(DISC_RADIUS, wallSizes.centreRadius * scale));
}

/**
 * The traits of the pitches of a line from its foot start side by side from its disc. Zoomed in,
 * they grow wider than the disc, which keeps its size: their starts then draw in towards its centre,
 * all in the same proportion, so as to stay under it, the farthest within this reach.
 */
function startingUnderDiscs(traits: SceneTrait[], discs: SceneDisc[], reach: number): SceneTrait[] {
  const widest = new Map<number, number>();
  const centres = new Map(discs.map(({ lineId, centre }) => [lineId, centre]));
  for (const { lineId, places, isFromDisc } of traits) {
    const centre = centres.get(lineId);
    if (centre !== undefined && isFromDisc) widest.set(lineId, Math.max(widest.get(lineId) ?? 0, distance(centre, places[0]!)));
  }
  return traits.map((trait) => {
    if (!trait.isFromDisc) return trait;
    const centre = centres.get(trait.lineId);
    const farthest = widest.get(trait.lineId) ?? 0;
    if (centre === undefined || farthest <= reach) return trait;
    const share = Math.max(0, reach) / farthest;
    const [start, ...rest] = trait.places;
    return { ...trait, places: [{ x: centre.x + (start!.x - centre.x) * share, y: centre.y + (start!.y - centre.y) * share }, ...rest] };
  });
}

export function drawRoutesScene(context: CanvasRenderingContext2D, scene: RoutesScene): void {
  context.lineCap = 'butt';
  for (const { places, isTopRope } of scene.paths) {
    context.setLineDash(isTopRope ? TOP_ROPE_DASH : []);
    strokeLine(context, places, PATH_COLOUR, PATH_WIDTH, PATH_OPACITY);
  }
  context.setLineDash([]);
  // The edges first, under all the colours, as on the site.
  for (const trait of scene.traits) drawTraitEdge(context, trait, scene.traitWidths);
  for (const trait of scene.traits) drawTraitColours(context, trait, scene.traitWidths);
  context.setLineDash([]);
  context.lineDashOffset = 0;
  for (const { square, name } of scene.anchors) {
    drawAnchorDiamond(context, square, ANCHOR_COLOUR, ANCHOR_OPACITY);
    drawAnchorName(context, square, name);
  }
  context.globalAlpha = 1;
  for (const { at, text } of scene.pitchLabels) drawPitchName(context, at, text);
  for (const disc of scene.discs) drawRingedDisc(context, disc, scene.discSizes);
  drawCommentMarks(context, scene.comments);
  if (scene.alertPlace !== null) drawAlertRing(context, scene.alertPlace, scene.discSizes);
}

/** The length of a dash, and of the gap between two dashes of a route of a top-rope line. */
function dashLength(widths: TraitWidths): number {
  return DASH_WIDTHS * widths.traitWidth;
}

function drawTraitEdge(context: CanvasRenderingContext2D, trait: SceneTrait, widths: TraitWidths) {
  const dash = dashLength(widths);
  context.setLineDash(trait.isTopRope ? [dash, dash] : []);
  context.lineDashOffset = 0;
  strokeLine(context, trait.places, EDGE_COLOUR, widths.edgeWidth, trait.isFaded ? FADED_OPACITY : 1);
}

/**
 * The colours of a trait: one, whole; or two, in dashes that take turns. A trait of a top-rope line
 * leaves a gap after each dash.
 */
function drawTraitColours(context: CanvasRenderingContext2D, trait: SceneTrait, widths: TraitWidths) {
  const dash = dashLength(widths);
  const step = trait.isTopRope ? 2 * dash : dash;
  const period = step * trait.colours.length;
  const opacity = (trait.isFaded ? FADED_OPACITY : 1) * TRAIT_OPACITY;
  trait.colours.forEach((colour, index) => {
    const isWhole = trait.colours.length === 1 && !trait.isTopRope;
    context.setLineDash(isWhole ? [] : [dash, period - dash]);
    context.lineDashOffset = -index * step;
    strokeLine(context, trait.places, colour, widths.traitWidth, opacity);
  });
}

/** A disc as on the site: white, ringed with a part for each route, its number in its centre. */
function drawRingedDisc(context: CanvasRenderingContext2D, disc: SceneDisc, sizes: DiscSizes) {
  const { x, y } = disc.centre;
  context.save();
  context.shadowColor = DISC_SHADOW;
  context.shadowBlur = DISC_SHADOW_BLUR;
  fillCircle(context, disc.centre, sizes.discRadius + sizes.discEdge, DISC_COLOUR);
  context.restore();
  const part = TURN / Math.max(1, disc.routes.length);
  disc.routes.forEach((colours, index) => {
    // A two-coloured route has its part cut in two halves.
    const share = part / colours.length;
    colours.forEach((colour, half) => {
      const start = TOP_ANGLE + index * part + half * share;
      context.beginPath();
      context.arc(x, y, sizes.discRadius, start, start + share);
      context.arc(x, y, sizes.centreRadius, start + share, start, true);
      context.closePath();
      context.fillStyle = colour;
      context.fill();
    });
  });
  fillCircle(context, disc.centre, sizes.centreRadius, DISC_COLOUR);
  context.fillStyle = DISC_NUMBER_COLOUR;
  context.font = `bold ${sizes.numberSize}px system-ui, sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(String(disc.number), x, y);
}

function drawAlertRing(context: CanvasRenderingContext2D, { x, y }: Point, sizes: DiscSizes) {
  context.beginPath();
  context.arc(x, y, Math.max(ALERT_RING_MIN_RADIUS, ALERT_RING_DISC_SHARE * (sizes.discRadius + sizes.discEdge)), 0, TURN);
  context.strokeStyle = DOUBTFUL_COLOUR;
  context.lineWidth = ALERT_RING_WIDTH;
  context.stroke();
}

/** What a click is on: a disc, for its line, or else the trait of a route nearest to it. */
export type ClickedRoute = { kind: 'disc'; lineId: number } | { kind: 'route'; routeKey: string; lineId: number };

export function clickedAt(scene: RoutesScene, place: Point): ClickedRoute | null {
  const discReach = Math.max(HIT_DISTANCE, scene.discSizes.discRadius + scene.discSizes.discEdge);
  const disc = scene.discs.find(({ centre }) => distance(centre, place) <= discReach);
  if (disc !== undefined) return { kind: 'disc', lineId: disc.lineId };
  const reach = Math.max(HIT_DISTANCE, scene.traitWidths.traitWidth / 2);
  const nearest = best([...scene.traits].reverse(), (trait) => {
    const away = distanceToPolyline(place, trait.places);
    return away <= reach ? away : null;
  })?.candidate;
  return nearest === undefined ? null : { kind: 'route', routeKey: nearest.routeKey, lineId: nearest.lineId };
}

function distanceToPolyline(place: Point, places: Point[]): number {
  return Math.min(...places.slice(1).map((end, index) => distanceToSegment(place, places[index]!, end)));
}
