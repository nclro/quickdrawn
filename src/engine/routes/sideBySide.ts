/**
 * The routes drawn as on the site of the club: a trait for each, pitch by pitch, side by side, and a
 * disc under each line, ringed with the colours of its routes. The traits of a pitch from the foot
 * start from the disc, up to the first point of the pitch, those of a pitch from an anchor at the
 * anchor, then go up its stretches; they are side by side on each, centred on the number of routes
 * there, whatever their line.
 */
import { best, distance, nearestOnSegment, type Point } from '../geometry';
import { median } from '../lines/columns';
import type { SectionName } from '../lines/pitches';
import type { UprightPoint } from '../lines/wall';
import { endsOfPath, keysOfPath, stretchKey } from '../profiles/stretches';
import type { PlacedRoute } from './wallRoutes';

/** The sizes of a disc, ringed with the colours of its routes. */
export interface DiscSizes {
  /** The outer edge of the ring of the colours. */
  discRadius: number;
  /** The white centre of the disc, where its number is. */
  centreRadius: number;
  /** The white edge around the ring. */
  discEdge: number;
  numberSize: number;
}

/** The sizes the routes are drawn at, in pixels of the upright image. */
export interface RouteSizes extends DiscSizes {
  /** From the middle of a trait to that of the next one. */
  traitSpacing: number;
  traitWidth: number;
  /** The dark edge of a trait, wider than it. */
  edgeWidth: number;
}

/** The colour of a trait: a little thinner than on the site, where it is 4.5 wide. */
const TRAIT_WIDTH = 3.5;
/** The dark edge on each side of the colour of a trait, as on the site. */
const TRAIT_EDGE = 0.9;
/** A light gap between the edges of two traits side by side, where the plan shows: on the site, the edges overlap. */
const TRAIT_GAP = 2;
/** The sizes on a plan whose lines are SITE_LINE_SPACING apart: those of the site for the discs; the traits are thinner, and apart. */
const SITE_SIZES: RouteSizes = {
  discRadius: 19,
  centreRadius: 12.5,
  discEdge: 1.5,
  numberSize: 16,
  traitSpacing: TRAIT_WIDTH + 2 * TRAIT_EDGE + TRAIT_GAP,
  traitWidth: TRAIT_WIDTH,
  edgeWidth: TRAIT_WIDTH + 2 * TRAIT_EDGE,
};
/** The usual distance between the discs of two lines side by side, on the plan of the site: its sizes are chosen for it. */
const SITE_LINE_SPACING = 52;
/** Two stretches with offsets meet in a sharp corner only up to this many offsets from their point; past it, the trait steps across there. */
const MITER_LIMIT = 2;
/** Below this, two stretches are taken as parallel: they do not meet. */
const PARALLEL_SINE = 1e-6;

/**
 * The sizes for a wall: those of the site, scaled by the spacing between its lines. The spacing
 * between lines is that of the discs next to each other; on a wall with less than two discs, the
 * spacing between its quickdraws stands for it. The traits are drawn at these sizes, and the discs
 * too, but never larger on the screen than those of the other steps.
 */
export function routeSizes(discs: Map<number, Point>, wallSpacing: number | null): RouteSizes {
  return scaledSizes(SITE_SIZES, (lineSpacing(discs) ?? wallSpacing ?? SITE_LINE_SPACING) / SITE_LINE_SPACING);
}

/** All the sizes times a factor: those of the site, for a wall. */
export function scaledSizes(sizes: RouteSizes, factor: number): RouteSizes {
  return {
    discRadius: sizes.discRadius * factor,
    centreRadius: sizes.centreRadius * factor,
    discEdge: sizes.discEdge * factor,
    numberSize: sizes.numberSize * factor,
    traitSpacing: sizes.traitSpacing * factor,
    traitWidth: sizes.traitWidth * factor,
    edgeWidth: sizes.edgeWidth * factor,
  };
}

/** The sizes of a disc in the proportions of the site, its white centre of the radius given. */
export function discSizesAround(centreRadius: number): DiscSizes {
  const factor = centreRadius / SITE_SIZES.centreRadius;
  return {
    discRadius: SITE_SIZES.discRadius * factor,
    centreRadius,
    discEdge: SITE_SIZES.discEdge * factor,
    numberSize: SITE_SIZES.numberSize * factor,
  };
}

/** The usual distance between the discs of two lines next to each other, from the left; null with less than two discs. */
export function lineSpacing(discs: Map<number, Point>): number | null {
  const fromLeft = [...discs.values()].sort((first, second) => first.x - second.x);
  return median(fromLeft.slice(1).map((disc, index) => distance(fromLeft[index]!, disc)));
}

/**
 * A part of the trait of a route: the string from the disc of its line up to the first point of its
 * pitch, for a pitch from the foot, then each stretch of the pitch. The string has no profile: the
 * disc only shows the number of the line, wherever it is put. Two lines whose paths start from the
 * same point, such as two top ropes on the same anchor, have each their own string, from their own disc.
 */
interface TraitPart {
  key: string;
  /** The point it starts from; null for the string, which starts from the disc of the line. */
  below: number | null;
  top: number;
}

function partsOfTrait({ lineId, path, isFromDisc }: PlacedRoute): TraitPart[] {
  const stretches = endsOfPath(path).map((ends) => ({ key: stretchKey(ends), ...ends }));
  return isFromDisc ? [{ key: `disc${lineId}-${path[0]!}`, below: null, top: path[0]! }, ...stretches] : stretches;
}

/**
 * A stretch with routes, or the string from a disc with those of its line: its ends, in the
 * upright image, and its routes, in the order of their traits from the left.
 */
export interface RoutedStretch extends TraitPart {
  key: string;
  from: Point;
  to: Point;
  routes: PlacedRoute[];
}

/** The strings from the discs and the stretches the routes go over, with their routes in the order they come, from the left. */
export function routedStretches(placed: PlacedRoute[], upright: Map<number, UprightPoint>, discs: Map<number, Point>): RoutedStretch[] {
  const stretches = new Map<string, RoutedStretch>();
  for (const route of placed) {
    for (const { key, below, top } of partsOfTrait(route)) {
      const known = stretches.get(key);
      if (known !== undefined) {
        known.routes.push(route);
        continue;
      }
      const from = below === null ? discs.get(route.lineId) : upright.get(below)?.at;
      const to = upright.get(top)?.at;
      if (from !== undefined && to !== undefined) stretches.set(key, { key, below, top, from, to, routes: [route] });
    }
  }
  return [...stretches.values()];
}

/** How far across a route is drawn on a stretch, from the middle of the stretch, in pixels: to the right when positive. */
export function offsetOn(stretch: RoutedStretch, route: PlacedRoute, traitSpacing: number): number {
  return (stretch.routes.indexOf(route) - (stretch.routes.length - 1) / 2) * traitSpacing;
}

/** The trait of a route: its places from its disc, or from the anchor its pitch starts at, up to its anchor, beside the others on each stretch. */
export interface RouteTrait {
  route: PlacedRoute;
  places: Point[];
}

export function routeTraits(placed: PlacedRoute[], stretches: RoutedStretch[], traitSpacing: number): RouteTrait[] {
  const byKey = new Map(stretches.map((stretch) => [stretch.key, stretch]));
  return placed.flatMap((route) => {
    const parts = partsOfTrait(route);
    const along = parts.flatMap(({ key }) => byKey.get(key) ?? []);
    // A stretch with no place, its point gone, leaves the route undrawn.
    if (along.length !== parts.length) return [];
    return [{ route, places: offsetPolyline(along.map(({ from, to }) => [from, to]), along.map((stretch) => offsetOn(stretch, route, traitSpacing))) }];
  });
}

/**
 * A broken line moved across, each of its segments by its own offset: where two segments meet, the
 * trait turns at the meeting of their moved sides, or, if that is far, steps across at the point.
 */
export function offsetPolyline(segments: [Point, Point][], offsets: number[]): Point[] {
  const moved = segments.map(([from, to], index) => {
    const across = normalOf(from, to);
    const offset = offsets[index]!;
    return { from: shifted(from, across, offset), to: shifted(to, across, offset), offset };
  });
  const places = [moved[0]!.from];
  for (let index = 1; index < moved.length; index++) {
    const before = moved[index - 1]!;
    const after = moved[index]!;
    const point = segments[index]![0];
    const corner = meeting(before.from, before.to, after.from, after.to);
    const limit = MITER_LIMIT * Math.max(Math.abs(before.offset), Math.abs(after.offset));
    if (corner !== null && distance(corner, point) <= limit) places.push(corner);
    else places.push(before.to, after.from);
  }
  places.push(moved.at(-1)!.to);
  return places;
}

/** The unit vector across a segment, to its right as it goes up the wall. */
function normalOf(from: Point, to: Point): Point {
  const length = distance(from, to) || 1;
  return { x: -(to.y - from.y) / length, y: (to.x - from.x) / length };
}

function shifted(place: Point, direction: Point, length: number): Point {
  return { x: place.x + direction.x * length, y: place.y + direction.y * length };
}

/** Where the lines through two segments meet; null if they are parallel. */
function meeting(firstFrom: Point, firstTo: Point, secondFrom: Point, secondTo: Point): Point | null {
  const shares = meetingShares(firstFrom, firstTo, secondFrom, secondTo);
  if (shares === null) return distance(firstTo, secondFrom) === 0 ? firstTo : null;
  return { x: firstFrom.x + shares.first * (firstTo.x - firstFrom.x), y: firstFrom.y + shares.first * (firstTo.y - firstFrom.y) };
}

/** How far along each segment the lines through them meet, from 0 at its start to 1 at its end; null if they are parallel. */
function meetingShares(firstFrom: Point, firstTo: Point, secondFrom: Point, secondTo: Point): { first: number; second: number } | null {
  const first = { x: firstTo.x - firstFrom.x, y: firstTo.y - firstFrom.y };
  const second = { x: secondTo.x - secondFrom.x, y: secondTo.y - secondFrom.y };
  const cross = first.x * second.y - first.y * second.x;
  if (Math.abs(cross) <= PARALLEL_SINE * Math.hypot(first.x, first.y) * Math.hypot(second.x, second.y)) return null;
  const between = { x: secondFrom.x - firstFrom.x, y: secondFrom.y - firstFrom.y };
  return { first: (between.x * second.y - between.y * second.x) / cross, second: (between.x * first.y - between.y * first.x) / cross };
}

/** A name of a pitch, or of pitches that go up the same section, written beside their traits. */
export interface PitchLabel {
  at: Point;
  text: string;
}

/**
 * Where the names of the pitches are written on the plan, for the list of the routes to give them:
 * halfway up their section, to the right of its traits, where one more trait would go beside its
 * widest stretch.
 */
export function pitchLabels(sections: SectionName[], stretches: RoutedStretch[], traitSpacing: number): PitchLabel[] {
  const routesOn = new Map(stretches.map(({ key, routes }) => [key, routes.length]));
  return sections.map(({ points, middle, text }) => {
    const widest = Math.max(0, ...keysOfPath(points).map((key) => routesOn.get(key) ?? 0));
    return { at: { x: middle.x + ((widest + 1) / 2) * traitSpacing, y: middle.y }, text };
  });
}

/** Where traits or discs of two lines overlap, at the sizes chosen, and the lines whose they are. */
export interface Overlap {
  at: Point;
  lineIds: number[];
}

/**
 * The traits that overlap: those of two stretches closer than their half widths, unless they share a
 * point or a route, as the stretches along a line do; and the discs whose rings of colours overlap,
 * their white edges aside. Each group of lines is told once, from the left of the wall.
 */
export function overlaps(stretches: RoutedStretch[], discs: Map<number, Point>, sizes: RouteSizes): Overlap[] {
  const found = new Map<string, Overlap>();
  const tell = (at: Point, lineIds: Iterable<number>) => {
    const ids = [...new Set(lineIds)].sort((first, second) => first - second);
    const key = ids.join(' ');
    if (!found.has(key)) found.set(key, { at, lineIds: ids });
  };
  const halfWidth = (stretch: RoutedStretch) => ((stretch.routes.length - 1) / 2) * sizes.traitSpacing + sizes.edgeWidth / 2;
  for (let index = 0; index < stretches.length; index++) {
    const first = stretches[index]!;
    for (const second of stretches.slice(index + 1)) {
      const reach = halfWidth(first) + halfWidth(second);
      if (shareAPoint(first, second) || areBoxesApart(first, second, reach) || first.routes.some((route) => second.routes.includes(route))) continue;
      const closest = closestPlaces(first, second);
      if (closest.distance < reach) tell(closest.at, [...first.routes, ...second.routes].map(({ lineId }) => lineId));
    }
  }
  const discList = [...discs];
  const ringsApart = 2 * sizes.discRadius;
  discList.forEach(([firstId, first], index) => {
    for (const [secondId, second] of discList.slice(index + 1)) {
      if (distance(first, second) < ringsApart) tell({ x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 }, [firstId, secondId]);
    }
  });
  return [...found.values()].sort((first, second) => first.at.x - second.at.x);
}

function shareAPoint(first: RoutedStretch, second: RoutedStretch): boolean {
  const secondPoints = pointsOf(second);
  return pointsOf(first).some((id) => secondPoints.includes(id));
}

/** The points a stretch joins; the string from a disc, only the point it goes up to. */
function pointsOf({ below, top }: RoutedStretch): number[] {
  return below === null ? [top] : [below, top];
}

/**
 * Two stretches whose boxes are at least a reach apart, across or along the wall, cannot come
 * closer than it: most pairs of a wall are told apart so, before their closest places are sought.
 */
function areBoxesApart(first: RoutedStretch, second: RoutedStretch, reach: number): boolean {
  const gap = (firstFrom: number, firstTo: number, secondFrom: number, secondTo: number) =>
    Math.max(Math.min(firstFrom, firstTo) - Math.max(secondFrom, secondTo), Math.min(secondFrom, secondTo) - Math.max(firstFrom, firstTo));
  return gap(first.from.x, first.to.x, second.from.x, second.to.x) >= reach || gap(first.from.y, first.to.y, second.from.y, second.to.y) >= reach;
}

/** How close two stretches come, and the middle of their closest places: where they cross, if they do. */
function closestPlaces(first: RoutedStretch, second: RoutedStretch): { distance: number; at: Point } {
  const shares = meetingShares(first.from, first.to, second.from, second.to);
  if (shares !== null && isWithinSegment(shares.first) && isWithinSegment(shares.second)) {
    return { distance: 0, at: { x: first.from.x + shares.first * (first.to.x - first.from.x), y: first.from.y + shares.first * (first.to.y - first.from.y) } };
  }
  const candidates = [
    { place: first.from, segment: second },
    { place: first.to, segment: second },
    { place: second.from, segment: first },
    { place: second.to, segment: first },
  ].map(({ place, segment }) => {
    const nearest = nearestOnSegment(place, segment.from, segment.to);
    return { distance: distance(place, nearest), at: { x: (place.x + nearest.x) / 2, y: (place.y + nearest.y) / 2 } };
  });
  return best(candidates, (candidate) => candidate.distance)!.candidate;
}

function isWithinSegment(share: number): boolean {
  return share >= 0 && share <= 1;
}
