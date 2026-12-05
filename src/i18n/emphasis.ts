/**
 * A text can mark what stands out: **…** for gestures, keys and what matters, *…* for the names of
 * buttons and menu entries.
 */
export interface TextPart {
  text: string;
  style: 'plain' | 'strong' | 'emphasis';
}

/** The marked parts, kept by the split: they come at the odd places of what it gives. */
const MARKED = /(\*\*[^*]+\*\*|\*[^*]+\*)/;

/** The parts of a text, plain or marked, in their order, without their marks. */
export function emphasisedParts(text: string): TextPart[] {
  return text
    .split(MARKED)
    .map((piece, index): TextPart => {
      if (index % 2 === 0) return { text: piece, style: 'plain' };
      return piece.startsWith('**') ? { text: piece.slice(2, -2), style: 'strong' } : { text: piece.slice(1, -1), style: 'emphasis' };
    })
    .filter(({ text }) => text !== '');
}
