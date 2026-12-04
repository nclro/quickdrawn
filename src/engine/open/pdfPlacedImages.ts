import { OPS } from 'pdfjs-dist';

/** An image drawn on a PDF page. */
export interface PlacedImage {
  /**
   * Its id among the objects of the page, to fetch its pixels. It holds only for the operator list
   * it was found in: pdf.js gives new ids each time it reads the page again.
   */
  objectId: string;
  /** Its own size in pixels, whatever the size it is drawn at. */
  width: number;
  height: number;
  /** The share of the page it covers, from 0 to 1. */
  coverage: number;
}

/** The drawing operations of a page, as listed by pdf.js. */
export interface OperatorList {
  fnArray: number[];
  argsArray: unknown[];
}

/** Below this share of the page, an image is a logo or an inset, not the picture of the wall. */
export const MIN_COVERAGE = 0.2;

type Matrix = [number, number, number, number, number, number];

/** What a group of pdf.js carries that matters here; it is followed by the form it groups. */
interface GroupOptions {
  /** Set when the group is a soft mask: it shapes what is drawn next, and is never seen itself. */
  smask: object | null;
}

/** What is in force at a point of the drawing. */
interface DrawingState {
  /** The area that a square of side 1 covers once transformed, in square points. */
  areaScale: number;
  /** Inside a soft mask: what is drawn there is never seen. */
  isHidden: boolean;
}

const PAGE_STATE: DrawingState = { areaScale: 1, isHidden: false };

/**
 * The images that cover a large part of the page, largest first.
 *
 * An image is drawn on a square of side 1, stretched by the transformations in force. The area it
 * covers is the determinant of these transformations, and the determinant of a product is the
 * product of the determinants: following that one number is enough. Every operation that opens a
 * part of the drawing (save, form, group, annotation) keeps the state in force, and the one that
 * closes it gives it back.
 *
 * @param pageView the page box in points: [left, bottom, right, top]
 */
export function findPlacedImages(operatorList: OperatorList, pageView: number[]): PlacedImage[] {
  const [left = 0, bottom = 0, right = 0, top = 0] = pageView;
  const pageArea = (right - left) * (top - bottom);
  const savedStates: DrawingState[] = [];
  let state = PAGE_STATE;
  const coverageById = new Map<string, PlacedImage>();

  operatorList.fnArray.forEach((operation, index) => {
    const args = operatorList.argsArray[index];
    switch (operation) {
      case OPS.save:
        savedStates.push(state);
        break;
      case OPS.restore:
      case OPS.paintFormXObjectEnd:
      case OPS.endGroup:
      case OPS.endAnnotation:
        state = savedStates.pop() ?? PAGE_STATE;
        break;
      case OPS.transform:
        state = { ...state, areaScale: state.areaScale * determinant(args as Matrix) };
        break;
      case OPS.paintFormXObjectBegin: {
        const [matrix] = args as [Matrix | null];
        savedStates.push(state);
        state = { ...state, areaScale: state.areaScale * (matrix ? determinant(matrix) : 1) };
        break;
      }
      case OPS.beginGroup: {
        // The matrix of a group only bounds it: the form that follows applies that same matrix.
        const [group] = args as [GroupOptions];
        savedStates.push(state);
        state = { ...state, isHidden: state.isHidden || group.smask !== null };
        break;
      }
      case OPS.beginAnnotation: {
        // An annotation is drawn from the page itself, whatever the transformations of its content.
        const [, , transform, matrix] = args as [string, unknown, Matrix, Matrix];
        savedStates.push(state);
        state = { ...state, areaScale: determinant(transform) * determinant(matrix) };
        break;
      }
      case OPS.paintImageXObject: {
        if (state.isHidden) break;
        const [objectId, width, height] = args as [string, number, number];
        const coverage = state.areaScale / pageArea;
        const known = coverageById.get(objectId);
        if (!known || known.coverage < coverage) {
          coverageById.set(objectId, { objectId, width, height, coverage });
        }
        break;
      }
    }
  });

  return [...coverageById.values()]
    .filter((image) => image.coverage >= MIN_COVERAGE)
    .sort((first, second) => second.width * second.height - first.width * first.height);
}

/** Absolute value: a mirrored image covers as much as the other way round. */
function determinant([a, b, c, d]: Matrix): number {
  return Math.abs(a * d - b * c);
}
