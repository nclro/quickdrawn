/** Reads the lists of routes of _exemples/ (see testing/exampleImages): each one, and each colour of its routes in its palette. */
import { describe, expect, it } from 'vitest';
import { exampleRouteTexts } from '../testing/exampleImages';
import { foundColours } from './colours';
import { readRouteFile } from './routeFile';

const files = exampleRouteTexts();

describe.skipIf(files.length === 0)('lists of routes of the examples', () => {
  it.each(files.map(({ fileName, text }) => [fileName, text]))('%s', (_fileName, text) => {
    const file = readRouteFile(text);
    expect(file.routes.length).toBeGreaterThan(0);
    expect(file.routes.filter(({ colours }) => !foundColours(colours, file.palette, []).isKnown)).toEqual([]);
  });
});
