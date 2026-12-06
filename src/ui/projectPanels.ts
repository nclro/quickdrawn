import { sameFraming, type Framing } from '../engine/framing/framing';
import type { Size } from '../engine/geometry';
import { panelImageOf } from '../engine/profiles/panelImage';
import { panelMap, type PanelMap } from '../engine/profiles/panels';

/**
 * The panels of the wall image of a project, found once for each framing: it takes a moment, and
 * the step of the profiles is shown again and again.
 */
export class ProjectPanels {
  readonly #picture: Promise<ImageBitmap>;
  readonly #image: Size;
  #last: { framing: Framing; map: Promise<PanelMap> } | null = null;

  constructor(picture: Promise<ImageBitmap>, image: Size) {
    this.#picture = picture;
    this.#image = image;
  }

  of(framing: Framing): Promise<PanelMap> {
    if (this.#last !== null && sameFraming(this.#last.framing, framing)) return this.#last.map;
    const last = { framing, map: this.#find(framing) };
    this.#last = last;
    // A search that failed is not kept, to be tried again when the step is shown again; the step tells the failure.
    last.map.catch(() => {
      if (this.#last === last) this.#last = null;
    });
    return last.map;
  }

  async #find(framing: Framing): Promise<PanelMap> {
    const bitmap = await this.#picture;
    // Lets the page show that the panels are being looked for: the search holds it for a moment.
    await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
    return panelMap(panelImageOf(bitmap, framing, this.#image));
  }
}
