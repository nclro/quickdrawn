import type { PaletteColour, WrittenColours } from './routeFile';

/** A colour code: `#` and 3 or 6 hexadecimal figures. */
const HEX_CODE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
/** A short code, `#rgb`, writes each figure once for two. */
const SHORT_HEX_LENGTH = 3;
/** Combining marks: the accents that NFD puts apart from their letter. */
const COMBINING_MARKS = /\p{M}/gu;

/**
 * A colour of a route: its name, as shown, and its code, as `#rrggbb` in small letters. The name is
 * null for a code that the palette does not have.
 */
export interface RouteColour {
  name: string | null;
  hex: string;
}

/** The colours of a route; or, for a name that is neither in the palette nor a code, that name. */
export type FoundColours = { isKnown: true; colours: RouteColour[] } | { isKnown: false; unknown: string };

/** A name as it is compared: without capitals, accents, nor spaces around or doubled. */
export function plainName(name: string): string {
  return name.normalize('NFD').replace(COMBINING_MARKS, '').toLowerCase().trim().replace(/\s+/g, ' ');
}

/** A colour code as `#rrggbb` in small letters, from `#rgb` or `#rrggbb`; null for a text that is not one. */
export function hexCode(text: string): string | null {
  const figures = HEX_CODE.exec(text.trim())?.[1]?.toLowerCase();
  if (figures === undefined) return null;
  return `#${figures.length === SHORT_HEX_LENGTH ? [...figures].map((figure) => figure + figure).join('') : figures}`;
}

/**
 * The colours of a route, from what is written: a name of the palette, whatever its capitals and
 * accents, or a code, with the name the palette gives it.
 */
export function foundColours(written: WrittenColours, palette: PaletteColour[]): FoundColours {
  const colours: RouteColour[] = [];
  for (const text of written) {
    const colour = foundColour(text, palette);
    if (colour === null) return { isKnown: false, unknown: text };
    colours.push(colour);
  }
  return { isKnown: true, colours };
}

function foundColour(text: string, palette: PaletteColour[]): RouteColour | null {
  const byName = palette.find(({ name }) => plainName(name) === plainName(text));
  if (byName !== undefined) return byName;
  const hex = hexCode(text);
  if (hex === null) return null;
  return { name: palette.find((colour) => colour.hex === hex)?.name ?? null, hex };
}
