import { describe, expect, it } from 'vitest';
import { withLinePointAdded, withNumber, withPointDeleted, withSuspectsDismissed } from './corrections';
import { otherDismissals } from './suspects';
import {
  ANCHOR_ROW,
  column,
  FRAMED,
  idAt,
  lineNumbered,
  shown,
  suspectsFound,
  threeLines,
  topRopeThrough,
  twoLinesAndTopRope,
  withDetourUp200,
} from './testWalls';
import { tracedWall } from './trace';
import { uprightPoints, type Wall } from './wall';

/** The places worth a look on a wall, as "number kind". */
function suspects(wall: Wall): string[] {
  return suspectsFound(wall).map(({ kind, lineNumber }) => `${lineNumber} ${kind}`);
}

describe('suspectsOf', () => {
  it('finds nothing on lines that go up to their anchor without a gap', () => {
    expect(suspects(tracedWall([...column(100), ...column(200)], FRAMED))).toEqual([]);
  });

  it('tells a large gap, where a quickdraw was missed', () => {
    const wall = tracedWall([...column(100), ...column(200)], FRAMED);
    expect(suspects(withPointDeleted(wall, idAt(wall, 200, 380), FRAMED))).toEqual(['2 gap']);
  });

  it('tells a large gap between two quickdraws, even with a waypoint between them: it is no quickdraw', () => {
    const wall = tracedWall([...column(100), ...column(200)], FRAMED);
    const gap = withPointDeleted(wall, idAt(wall, 200, 380), FRAMED);
    const onSegment = { below: idAt(gap, 200, 440), above: idAt(gap, 200, 320) };
    expect(suspects(withLinePointAdded(gap, 'waypoint', { x: 210, y: 380 }, FRAMED, onSegment))).toEqual(['2 gap']);
  });

  it('tells no gap between the waypoints of a top-rope line', () => {
    expect(suspects(topRopeThrough(twoLinesAndTopRope(), 3, { x: 360, y: 340 }, { x: 300, y: 500 }))).toEqual([]);
  });

  it('tells a line that goes up to no anchor, where no row of anchors tells where it would be', () => {
    expect(suspects(tracedWall(column(100, { withAnchor: false }), FRAMED))).toEqual(['1 noAnchor']);
  });

  it('tells a doubtful point kept, a very short line, and the anchor proposed for it, far above', () => {
    const doubtful = column(100).map((point) => (point.centre.y === 380 ? { ...point, isDoubtful: true } : point));
    const short = [shown('quickdraw', 600, 500), shown('quickdraw', 600, 440)];
    const wall = tracedWall([...doubtful, ...short], FRAMED);
    expect(suspects(wall)).toEqual(['1 doubtfulPoint', '2 gap', '2 shortLine', '2 doubtfulPoint']);
  });

  it('no longer tells a gap or a short line found right, but still tells the errors', () => {
    const short = [shown('quickdraw', 600, 500), shown('quickdraw', 600, 440)];
    const wall = tracedWall([...column(100, { withAnchor: false }), ...short], FRAMED);
    const dismissed = withSuspectsDismissed(wall, suspectsFound(wall).flatMap(({ dismissal }) => (dismissal === null ? [] : [dismissal])));
    expect(suspects(wall)).toEqual(['1 noAnchor', '2 noAnchor', '2 shortLine']);
    expect(suspects(dismissed)).toEqual(['1 noAnchor', '2 noAnchor']);
  });

  it('dismisses all the gaps told at once, and nothing else', () => {
    const short = [shown('quickdraw', 600, 500), shown('quickdraw', 600, 440)];
    const wall = tracedWall([...column(100), ...column(200), ...column(300), ...short], FRAMED);
    const twoGaps = withPointDeleted(withPointDeleted(wall, idAt(wall, 100, 380), FRAMED), idAt(wall, 300, 380), FRAMED);
    const { dismissal } = suspectsFound(twoGaps)[0]!;
    const dismissed = withSuspectsDismissed(twoGaps, [dismissal!, ...otherDismissals(suspectsFound(twoGaps), dismissal!)]);
    expect(suspects(twoGaps)).toEqual(['1 gap', '3 gap', '4 gap', '4 shortLine', '4 doubtfulPoint']);
    expect(suspects(dismissed)).toEqual(['4 shortLine', '4 doubtfulPoint']);
  });

  it('counts a gap on a stretch two lines share once: dismissed on one line, it is not among the others', () => {
    const detour = withDetourUp200(threeLines(), 1, 100);
    const gap = withPointDeleted(detour, idAt(detour, 200, 260), FRAMED);
    const [below, above] = [idAt(gap, 200, 320), idAt(gap, 200, ANCHOR_ROW)];
    const shared = suspectsFound(gap).filter(({ dismissal }) => dismissal?.kind === 'gap' && dismissal.below === below && dismissal.above === above);
    expect(shared.map(({ lineNumber }) => lineNumber)).toEqual([1, 2]);
    const others = otherDismissals(suspectsFound(gap), shared[1]!.dismissal!);
    expect(others).not.toContainEqual({ kind: 'gap', below, above });
    expect(new Set(others.map((other) => JSON.stringify(other))).size).toBe(others.length);
  });

  it('puts the circle of a gap on the trace drawn, through a waypoint aside', () => {
    const wall = tracedWall([...column(100), ...column(200)], FRAMED);
    const withGap = withPointDeleted(wall, idAt(wall, 200, 380), FRAMED);
    const onSegment = { below: idAt(withGap, 200, 440), above: idAt(withGap, 200, 320) };
    const aside = withLinePointAdded(withGap, 'waypoint', { x: 260, y: 380 }, FRAMED, onSegment);
    const [gap] = suspectsFound(aside).filter(({ kind }) => kind === 'gap');
    expect(gap!.at).toEqual(uprightPoints(aside.points, FRAMED).get(idAt(aside, 260, 380))!.at);
  });

  it('keys each place by what it is about: corrected before it, another place keeps its key', () => {
    const wall = threeLines();
    const twoGaps = withPointDeleted(withPointDeleted(wall, idAt(wall, 200, 380), FRAMED), idAt(wall, 300, 380), FRAMED);
    const [, gapOf3] = suspectsFound(twoGaps);
    const onSegment = { below: idAt(twoGaps, 200, 440), above: idAt(twoGaps, 200, 320) };
    const filled = withLinePointAdded(twoGaps, 'quickdraw', { x: 200, y: 380 }, FRAMED, onSegment);
    expect(suspectsFound(filled).map(({ key }) => key)).toEqual([gapOf3!.key]);
  });

  it('tells two lines with the same number', () => {
    const wall = tracedWall([...column(100), ...column(200)], FRAMED);
    expect(suspects(withNumber(wall, lineNumbered(wall, 2).id, 1))).toEqual(['1 sameNumber', '1 sameNumber']);
  });
});
