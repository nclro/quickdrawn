import { OPS } from 'pdfjs-dist';
import { describe, expect, it } from 'vitest';
import { findPlacedImages, type OperatorList } from './pdfPlacedImages';

/** A page of 100 × 100 points. */
const PAGE_VIEW = [0, 0, 100, 100];

function operations(...steps: [number, unknown][]): OperatorList {
  return { fnArray: steps.map(([operation]) => operation), argsArray: steps.map(([, args]) => args) };
}

describe('findPlacedImages', () => {
  it('measures an image through the transformations in force', () => {
    const list = operations(
      [OPS.transform, [1, 0, 0, -1, 0, 100]], // the page turned upside down: same area
      [OPS.save, null],
      [OPS.transform, [2, 0, 0, 2, 0, 0]],
      [OPS.transform, [40, 0, 0, -30, 5, 5]],
      [OPS.paintImageXObject, ['plan', 4000, 3000]],
      [OPS.restore, null],
    );
    expect(findPlacedImages(list, PAGE_VIEW)).toEqual([{ objectId: 'plan', width: 4000, height: 3000, coverage: 0.48 }]);
  });

  it('leaves out small images, and forgets a transformation once restored', () => {
    const list = operations(
      [OPS.save, null],
      [OPS.transform, [10, 0, 0, 5, 0, 0]],
      [OPS.paintImageXObject, ['logo', 800, 200]],
      [OPS.restore, null],
      [OPS.save, null],
      [OPS.transform, [90, 0, 0, 60, 0, 0]],
      [OPS.paintImageXObject, ['plan', 3000, 2000]],
      [OPS.restore, null],
    );
    expect(findPlacedImages(list, PAGE_VIEW).map((image) => image.objectId)).toEqual(['plan']);
  });

  it('follows the matrix of a form, and gives the largest images first', () => {
    const list = operations(
      [OPS.paintFormXObjectBegin, [[2, 0, 0, 2, 0, 0], [0, 0, 50, 50]]],
      [OPS.transform, [25, 0, 0, 25, 0, 0]],
      [OPS.paintImageXObject, ['inside a form', 1000, 1000]],
      [OPS.paintFormXObjectEnd, null],
      [OPS.transform, [50, 0, 0, 50, 0, 0]],
      [OPS.paintImageXObject, ['larger', 2000, 2000]],
    );
    expect(findPlacedImages(list, PAGE_VIEW)).toEqual([
      { objectId: 'larger', width: 2000, height: 2000, coverage: 0.25 },
      { objectId: 'inside a form', width: 1000, height: 1000, coverage: 0.25 },
    ]);
  });

  it('counts once the matrix of a form drawn as a group', () => {
    const halfSize = [0.5, 0, 0, 0.5, 0, 0];
    const list = operations(
      [OPS.beginGroup, [{ matrix: halfSize, smask: null }]],
      [OPS.paintFormXObjectBegin, [halfSize, [0, 0, 200, 200]]],
      [OPS.transform, [100, 0, 0, 100, 0, 0]],
      [OPS.paintImageXObject, ['plan', 4000, 4000]],
      [OPS.paintFormXObjectEnd, null],
      [OPS.endGroup, [{ matrix: halfSize, smask: null }]],
    );
    expect(findPlacedImages(list, PAGE_VIEW)).toEqual([{ objectId: 'plan', width: 4000, height: 4000, coverage: 0.25 }]);
  });

  it('measures an annotation from the page, whatever the transformations of the content', () => {
    const identity = [1, 0, 0, 1, 0, 0];
    const list = operations(
      [OPS.transform, [0.24, 0, 0, 0.24, 0, 0]], // left in force by the content of the page
      [OPS.beginAnnotation, ['stamp', [0, 0, 100, 80], identity, identity, false]],
      [OPS.transform, [100, 0, 0, 80, 0, 0]],
      [OPS.paintImageXObject, ['photo', 3000, 2400]],
      [OPS.endAnnotation, null],
    );
    expect(findPlacedImages(list, PAGE_VIEW)).toEqual([{ objectId: 'photo', width: 3000, height: 2400, coverage: 0.8 }]);
  });

  it('leaves out the images of a soft mask, which are never seen', () => {
    const softMask = { matrix: null, smask: { subtype: 'Luminosity' } };
    const list = operations(
      [OPS.beginGroup, [softMask]],
      [OPS.paintFormXObjectBegin, [null, [0, 0, 100, 100]]],
      [OPS.transform, [100, 0, 0, 100, 0, 0]],
      [OPS.paintImageXObject, ['mask', 5000, 5000]],
      [OPS.paintFormXObjectEnd, null],
      [OPS.endGroup, [softMask]],
      [OPS.transform, [100, 0, 0, 100, 0, 0]],
      [OPS.paintImageXObject, ['photo', 4000, 4000]],
    );
    expect(findPlacedImages(list, PAGE_VIEW).map((image) => image.objectId)).toEqual(['photo']);
  });
});
