import { describe, expect, it } from 'vitest';
import { withNumber, withPointDeleted, withQuickdrawAdded, withSuspectDismissed } from './corrections';
import { column, FRAMED, idAt, lineNumbered, shown, suspectsFound } from './testWalls';
import { tracedWall } from './trace';
import type { Wall } from './wall';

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
    const dismissed = suspectsFound(wall).reduce(
      (dismissing, { dismissal }) => (dismissal === null ? dismissing : withSuspectDismissed(dismissing, dismissal)),
      wall,
    );
    expect(suspects(wall)).toEqual(['1 noAnchor', '2 noAnchor', '2 shortLine']);
    expect(suspects(dismissed)).toEqual(['1 noAnchor', '2 noAnchor']);
  });

  it('keys each place by what it is about: corrected before it, another place keeps its key', () => {
    const wall = tracedWall([...column(100), ...column(200), ...column(300)], FRAMED);
    const twoGaps = withPointDeleted(withPointDeleted(wall, idAt(wall, 200, 380), FRAMED), idAt(wall, 300, 380), FRAMED);
    const [, gapOf3] = suspectsFound(twoGaps);
    const onSegment = { below: idAt(twoGaps, 200, 440), above: idAt(twoGaps, 200, 320) };
    const filled = withQuickdrawAdded(twoGaps, { x: 200, y: 380 }, FRAMED, onSegment);
    expect(suspectsFound(filled).map(({ key }) => key)).toEqual([gapOf3!.key]);
  });

  it('tells two lines with the same number', () => {
    const wall = tracedWall([...column(100), ...column(200)], FRAMED);
    expect(suspects(withNumber(wall, lineNumbered(wall, 2).id, 1))).toEqual(['1 sameNumber', '1 sameNumber']);
  });
});
