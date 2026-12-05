import { describe, expect, it } from 'vitest';
import { fitView, panBy, rectangleToScreen, toImage, toScreen, viewAround, wheelZoomFactor, zoomAt } from './viewTransform';

describe('view', () => {
  it('fits the content in the middle of the view, with a margin', () => {
    const view = fitView({ left: -200, top: -100, width: 400, height: 200 }, { width: 848, height: 848 });
    expect(view.scale).toBe(2);
    expect(toScreen(view, { x: 0, y: 0 })).toEqual({ x: 424, y: 424 });
    expect(toScreen(view, { x: -200, y: -100 })).toEqual({ x: 24, y: 224 });
  });

  it('shows a place in the middle, zoomed in on a square around it, unless closer already', () => {
    const viewport = { width: 800, height: 400 };
    const around = viewAround({ scale: 0.5, offsetX: 0, offsetY: 0 }, { x: 100, y: 50 }, 200, viewport);
    expect(around.scale).toBe(2);
    expect(toScreen(around, { x: 100, y: 50 })).toEqual({ x: 400, y: 200 });
    expect(viewAround({ scale: 4, offsetX: 0, offsetY: 0 }, { x: 100, y: 50 }, 200, viewport).scale).toBe(4);
  });

  it('converts both ways', () => {
    const view = { scale: 0.5, offsetX: 10, offsetY: -20 };
    expect(toImage(view, toScreen(view, { x: 123, y: 45 }))).toEqual({ x: 123, y: 45 });
    const rectangle = rectangleToScreen(view, { left: 100, top: 40, width: 60, height: 30 });
    expect(rectangle).toEqual({ left: 60, top: 0, width: 30, height: 15 });
  });

  it('zooms around the cursor, and pans', () => {
    const view = { scale: 1, offsetX: 0, offsetY: 0 };
    const cursor = { x: 300, y: 200 };
    const zoomed = zoomAt(view, cursor, 2);
    expect(zoomed.scale).toBe(2);
    expect(toImage(zoomed, cursor)).toEqual(toImage(view, cursor));
    expect(panBy(zoomed, 5, -5)).toEqual({ scale: 2, offsetX: zoomed.offsetX + 5, offsetY: zoomed.offsetY - 5 });
  });

  it('zooms in proportion to the turn of the wheel, whatever its unit', () => {
    const pixels = 0;
    const lines = 1;
    const notchUp = wheelZoomFactor(-100, pixels, 800);
    expect(notchUp).toBeCloseTo(1.15);
    expect(wheelZoomFactor(-3, lines, 800)).toBeCloseTo(notchUp);
    expect(wheelZoomFactor(100, pixels, 800)).toBeCloseTo(1 / notchUp);
    // A touchpad sends small steps that add up to the same zoom.
    expect(wheelZoomFactor(-10, pixels, 800) ** 10).toBeCloseTo(notchUp);
  });
});
