import { describe, expect, it } from 'vitest';
import { emphasisedParts } from './emphasis';

describe('the parts of a text marked', () => {
  it('tells the gestures, in **…**, and the buttons, in *…*, from the plain text', () => {
    expect(emphasisedParts('**Molette** : zoomer ; *Tout garder* reprend toute l’image.')).toEqual([
      { text: 'Molette', style: 'strong' },
      { text: ' : zoomer ; ', style: 'plain' },
      { text: 'Tout garder', style: 'emphasis' },
      { text: ' reprend toute l’image.', style: 'plain' },
    ]);
  });

  it('keeps a text without marks whole', () => {
    expect(emphasisedParts('Rien à mettre en avant.')).toEqual([{ text: 'Rien à mettre en avant.', style: 'plain' }]);
  });
});
