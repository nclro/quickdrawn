import { distance, middleAlong, type Point } from '../geometry';
import { endsAtAnchor, linesOfPoint, mainPath, pathLinks, type DismissedSuspect, type Line, type UprightPoint, type Wall } from './wall';

/**
 * Two quickdraws or anchors next to each other on a path, waypoints aside, farther apart than this
 * in spacings, likely have a quickdraw missed between them: the line goes straight past it. On the
 * walls tried, the anchor of a curved line is up to 1.6 spacings above its top quickdraw.
 */
const GAP_SPACINGS = 1.75;
/** A line with this many quickdraws or fewer is very short: a stray point, or a line cut in two. */
const SHORT_LINE_QUICKDRAWS = 2;

/** What is worth a look, in the order they are told. */
export const SUSPECT_KINDS = ['noAnchor', 'gap', 'shortLine', 'doubtfulPoint', 'sameNumber'] as const;
export type SuspectKind = (typeof SUSPECT_KINDS)[number];

export interface Suspect {
  kind: SuspectKind;
  /** Which place it is, by the ids of what it is about: it stays the same while the place is told, whatever else changes. */
  key: string;
  /** The number of the line it is on. */
  lineNumber: number;
  /** Where it is, in the upright image. */
  at: Point;
  /** What dismissing it records, when it can be found right; null for an error, told until corrected. */
  dismissal: DismissedSuspect | null;
}

/**
 * The places worth a look, line after line from the lowest number: a path that goes up to no
 * anchor, a large gap between two points, a very short line, a doubtful point kept, two lines with
 * the same number (the step of the routes could not tell to which one their routes go). Those
 * dismissed are left out.
 */
export function suspectsOf(wall: Wall, upright: Map<number, UprightPoint>, spacing: number, discs: Map<number, Point>): Suspect[] {
  const suspects = [
    ...wall.lines.flatMap((line) => [
      ...pathsWithoutAnchor(line, upright),
      ...gaps(line, upright, spacing),
      ...shortLine(line, upright),
      ...sameNumber(line, wall.lines, discs),
    ]),
    ...doubtfulPoints(wall),
  ];
  const placeOf = (id: number) => upright.get(id)!.at;
  return suspects
    .filter(({ dismissal }) => dismissal === null || !wall.dismissedSuspects.some((dismissed) => isSameDismissal(dismissed, dismissal)))
    .map(({ kind, line, about, at, dismissal }) => ({
      kind,
      key: [kind, line.id, ...about].join(' '),
      lineNumber: line.number,
      at: typeof at === 'number' ? placeOf(at) : at,
      dismissal,
    }))
    .sort((first, second) => first.lineNumber - second.lineNumber || SUSPECT_KINDS.indexOf(first.kind) - SUSPECT_KINDS.indexOf(second.kind));
}

/**
 * What dismissing the other places told now of the kind of one records, each once: a gap on a
 * stretch two lines share is told on each line. A place of that kind told later is told again.
 */
export function otherDismissals(suspects: Suspect[], dismissal: DismissedSuspect): DismissedSuspect[] {
  const others: DismissedSuspect[] = [];
  for (const { dismissal: other } of suspects) {
    if (other === null || other.kind !== dismissal.kind || isSameDismissal(other, dismissal)) continue;
    if (!others.some((kept) => isSameDismissal(kept, other))) others.push(other);
  }
  return others;
}

function isSameDismissal(first: DismissedSuspect, second: DismissedSuspect): boolean {
  if (first.kind === 'gap' && second.kind === 'gap') return first.below === second.below && first.above === second.above;
  return first.kind === 'shortLine' && second.kind === 'shortLine' && first.lineId === second.lineId;
}

/** A suspect found on a line, about some of its points (by their ids), at a point or at a place of the upright image. */
interface Found {
  kind: SuspectKind;
  line: Line;
  about: number[];
  at: number | Point;
  dismissal: DismissedSuspect | null;
}

function pathsWithoutAnchor(line: Line, upright: Map<number, UprightPoint>): Found[] {
  return topsWithoutAnchor(line, upright).map((top) => ({ kind: 'noAnchor', line, about: [top], at: top, dismissal: null }));
}

/** The tops of the paths of a line that are not an anchor, each once: an error, that keeps the wall from being exported. */
export function topsWithoutAnchor(line: Line, upright: Map<number, UprightPoint>): number[] {
  return [...new Set(line.paths.filter((path) => !endsAtAnchor(path, upright)).map((path) => path.at(-1)!))];
}

/**
 * The gaps of a line, each told once, even when several of its paths go through it. A waypoint is
 * no quickdraw: it hides none missed, and the waypoints of a top-rope line are no gap.
 */
function gaps(line: Line, upright: Map<number, UprightPoint>, spacing: number): Found[] {
  const found = new Map<string, Found>();
  for (const path of line.paths) {
    for (const { below, above } of pathLinks(path.filter((id) => upright.get(id)!.kind !== 'waypoint'))) {
      const start = upright.get(below)!.at;
      const end = upright.get(above)!.at;
      if (distance(start, end) > GAP_SPACINGS * spacing) {
        // Halfway along the trace drawn, which goes through the waypoints between the two points.
        const at = middleAlong(path.slice(path.indexOf(below), path.indexOf(above) + 1).map((id) => upright.get(id)!.at));
        found.set(`${below}-${above}`, { kind: 'gap', line, about: [below, above], at, dismissal: { kind: 'gap', below, above } });
      }
    }
  }
  return [...found.values()];
}

function shortLine(line: Line, upright: Map<number, UprightPoint>): Found[] {
  const main = mainPath(line);
  const quickdraws = main.filter((id) => upright.get(id)!.kind === 'quickdraw').length;
  return quickdraws > 0 && quickdraws <= SHORT_LINE_QUICKDRAWS
    ? [{ kind: 'shortLine', line, about: [], at: main[0]!, dismissal: { kind: 'shortLine', lineId: line.id } }]
    : [];
}

/** The doubtful points on lines, each told once, on the one of its lines with the lowest number. */
function doubtfulPoints(wall: Wall): Found[] {
  return wall.points
    .filter(({ isDoubtful }) => isDoubtful)
    .flatMap(({ id }): Found[] => {
      const [line] = linesOfPoint(wall, id).sort((first, second) => first.number - second.number);
      return line === undefined ? [] : [{ kind: 'doubtfulPoint', line, about: [id], at: id, dismissal: null }];
    });
}

function sameNumber(line: Line, lines: Line[], discs: Map<number, Point>): Found[] {
  const disc = discs.get(line.id);
  return disc !== undefined && hasNumberOfAnother(line, lines) ? [{ kind: 'sameNumber', line, about: [], at: disc, dismissal: null }] : [];
}

/** Whether another line has the number of this one: an error, that keeps the wall from being exported. */
export function hasNumberOfAnother(line: Line, lines: Line[]): boolean {
  return lines.some((other) => other.id !== line.id && other.number === line.number);
}
