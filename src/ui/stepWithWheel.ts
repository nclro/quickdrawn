import type { Attachment } from 'svelte/attachments';
import { PIXELS_PER_NOTCH, wheelPixels } from './viewTransform';

/**
 * The turn of the wheel that moves a slider by a step: a quarter of a notch, less than any mouse
 * sends for one, so that each notch makes a step; since one event never makes more, a notch is one
 * step whatever the mouse. A touchpad sends many small events, which add up.
 */
const PIXELS_PER_STEP = PIXELS_PER_NOTCH / 4;

/**
 * Lets the mouse wheel move a slider, towards the top for more: Firefox leaves the wheel to the page.
 * The slider then tells of its change as when it is dragged.
 */
export const stepWithWheel: Attachment<HTMLInputElement> = (slider) => {
  /** The turn of the wheel not yet made into a step. */
  let pendingPixels = 0;
  function handleWheel(event: WheelEvent) {
    event.preventDefault();
    pendingPixels += wheelPixels(event.deltaY, event.deltaMode, window.innerHeight);
    if (Math.abs(pendingPixels) < PIXELS_PER_STEP) return;
    const before = slider.value;
    if (pendingPixels < 0) slider.stepUp();
    else slider.stepDown();
    pendingPixels = 0;
    // At either end, the slider does not move: dragged, it would tell of no change either.
    if (slider.value !== before) slider.dispatchEvent(new Event('input', { bubbles: true }));
  }
  // Not passive: the page must not scroll as well.
  slider.addEventListener('wheel', handleWheel, { passive: false });
  return () => slider.removeEventListener('wheel', handleWheel);
};
