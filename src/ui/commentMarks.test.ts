import { describe, expect, it } from 'vitest';
import { commentMarkAt, fadedFirst, markOnRound } from './commentMarks';

describe('the comments shown on the plan', () => {
  it('show their text when the pointer is over their point or disc, within the reach of a click, or over their bubble, up to the right', () => {
    const mark = markOnRound('Voie école', { x: 100, y: 100 }, 11, 1);
    expect(commentMarkAt([mark], { x: 95, y: 105 }, 0)).toBe(mark);
    expect(commentMarkAt([mark], { x: 100, y: 114 }, 5)).toBe(mark);
    expect(commentMarkAt([mark], { x: 100, y: 114 }, 0)).toBeNull();
    expect(commentMarkAt([mark], { x: 120, y: 80 }, 0)).toBe(mark);
    expect(commentMarkAt([mark], { x: 100, y: 130 }, 5)).toBeNull();
  });

  it('are drawn those that fade first, under the others, and the one on top answers the pointer', () => {
    const [kept, faded] = [markOnRound('Pied abîmé', { x: 100, y: 100 }, 11, 1), markOnRound('Voie école', { x: 105, y: 100 }, 11, 0.5)];
    const drawn = fadedFirst([kept, faded]);
    expect(drawn).toEqual([faded, kept]);
    expect(commentMarkAt(drawn, { x: 102, y: 100 }, 0)).toBe(kept);
  });
});
