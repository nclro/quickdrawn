import { withLinePointAdded } from '../lines/corrections';
import { tracedWall } from '../lines/trace';
import { column, FRAMED, idAt, IMAGE } from '../lines/testWalls';
import type { Wall } from '../lines/wall';
import { loadedRouteFile } from '../routes/wallRoutes';
import type { Project } from './project';
import { ProjectReadingError, type ProjectReadingFailure } from './projectFormat';

/** The bytes of the image of the sample project: any bytes do, the image is not decoded. */
export const SAMPLE_IMAGE_BYTES = new Uint8Array([0, 1, 127, 128, 254, 255]);

/** A list of routes, one of them of a colour named in QuickDrawn. */
const SAMPLE_ROUTES_TEXT = `{
  "format": "quickdrawn-routes",
  "version": 1,
  "colors": {"rouge": "#d22027"},
  "routes": [{"line": 1, "color": "rouge"}, {"line": 2, "anchor": "2", "color": "#40e0d0"}]
}`;

/**
 * A wall traced, with something in each of its parts: a waypoint, a disc placed by hand, comments
 * on a point and on a disc, points removed or set aside, places found right.
 */
function sampleWall(): Wall {
  const column200 = tracedWall([...column(100), ...column(200)], FRAMED);
  const onSegment = { below: idAt(column200, 200, 440), above: idAt(column200, 200, 380) };
  const traced = withLinePointAdded(column200, 'waypoint', { x: 215, y: 410 }, FRAMED, onSegment);
  const [firstLine, secondLine] = traced.lines;
  const [bottom, above] = firstLine!.paths[0]!;
  return {
    ...traced,
    points: traced.points.map((point) => (point.id === above ? { ...point, comment: 'Maillon usé' } : point)),
    lines: [{ ...firstLine!, discPlace: { x: 105, y: 560 }, comment: 'Voie école' }, secondLine!],
    removedFound: [{ kind: 'quickdraw', centre: { x: 400, y: 300 }, size: { width: 10, height: 26 } }],
    setAside: [{ kind: 'anchor', centre: { x: 600, y: 650 }, size: { width: 20, height: 20 } }],
    dismissedSuspects: [
      { kind: 'gap', below: bottom!, above: above! },
      { kind: 'shortLine', lineId: secondLine!.id },
    ],
  };
}

/** A project with something in each part of its work. */
export function sampleProject(): Project {
  const wall = sampleWall();
  return {
    wallImage: {
      blob: new Blob([SAMPLE_IMAGE_BYTES], { type: 'image/png' }),
      ...IMAGE,
      source: { fileName: 'grand-mur.pdf', pdfPageNumber: 2 },
    },
    work: {
      step: 'lines',
      framing: { quarterTurns: 1, straightening: -2.5, crop: { left: -300, top: -350, width: 600, height: 700 } },
      detection: {
        examples: [{ kind: 'anchor', centre: { x: 100, y: 200 }, size: { width: 20, height: 20 } }],
        decidedPoints: [{ kind: 'quickdraw', centre: { x: 400, y: 300 }, size: { width: 10, height: 26 }, decision: 'removed', isDrawn: false }],
        sensitivity: { quickdraw: 0.55, anchor: 0.7 },
      },
      wall,
      areLinesUpToDate: false,
      profiles: {
        list: [
          { id: 1, label: 'vertical', angle: 0 },
          { id: 3, label: 'toit', angle: 80 },
        ],
        chosen: [
          { below: 1, top: 2, profileId: 3 },
          { below: 2, top: 4, profileId: 1 },
        ],
      },
      routes: {
        file: loadedRouteFile({ name: 'voies.json', text: SAMPLE_ROUTES_TEXT }, wall),
      },
    },
  };
}

/** The failure that reading gives, whether it reads at once or later: a failure of another kind is no answer. */
export async function readingFailure(read: () => unknown): Promise<ProjectReadingFailure> {
  try {
    await read();
  } catch (error) {
    if (error instanceof ProjectReadingError) return error.failure;
    throw error;
  }
  throw new Error('Read without failure');
}
