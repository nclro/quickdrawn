/**
 * Measures the finding of the panels on the images of _exemples/ that have a reference of the
 * profiles of their lines (see testing/exampleImages): the profile of a line can only change where
 * it goes from a panel to another, so each line must cross at least as many panels as its profile
 * has parts. The reference does not tell where a profile changes: only how many times. A top rope up
 * to its anchor alone has no stretch, and so no profile in Quickdrawn: it is left out.
 */
import { describe, expect, it } from 'vitest';
import { tracedWall } from '../lines/trace';
import { mainPath, measuresOf } from '../lines/wall';
import { examplePanelImage, exampleImageSize, exampleSettings, namesWithProfiles, referencePaths, referenceProfiles, referenceTracing, uniquePoints } from '../testing/exampleImages';
import { panelMap, panelsOfStretches } from './panels';
import { keysOfPath, stretchesOf } from './stretches';

/** The share of the lines whose profile changes can all be put where they change panel. */
const MIN_RIGHT_LINES = 0.9;

const names = namesWithProfiles();

describe.skipIf(names.length === 0)('panels on the example images', () => {
  it.each(names)('%s: each line crosses a panel for each part of its profile', (name) => {
    const framed = { image: exampleImageSize(name), framing: exampleSettings(name).framing };
    const wall = tracedWall(uniquePoints(referencePaths(referenceTracing(name))), framed);
    const { upright, spacing } = measuresOf(wall.points, framed);
    if (spacing === null) throw new Error('The reference has no point');
    const stretches = stretchesOf(wall, upright);

    const image = examplePanelImage(name);
    const start = performance.now();
    const map = panelMap(image);
    const panelOf = panelsOfStretches(map, stretches, spacing);
    console.info(`${name}: panels found in ${Math.round(performance.now() - start)} ms`);

    const profiles = referenceProfiles(name);
    const lineKeys = wall.lines.map((line) => ({ line, keys: keysOfPath(mainPath(line)) }));
    const measured = lineKeys.filter(({ keys }) => keys.length > 0);
    const leftOut = lineKeys.filter(({ keys }) => keys.length === 0).map(({ line }) => line.number);
    const wrongLines = measured.filter(({ line, keys }) => {
      const panels = keys.map((key) => panelOf.get(key) ?? null);
      const crossed = panels.filter((panel, index) => index === 0 || panel === null || panel !== panels[index - 1]);
      const parts = profiles[String(line.number)] ?? [];
      console.info(`  ${line.number}: panels ${panels.join(' ')} | profile ${parts.join(' → ')}`);
      return crossed.length < parts.length;
    });
    const panelCount = new Set([...panelOf.values()].filter((panel) => panel !== null)).size;
    const onNone = [...panelOf.values()].filter((panel) => panel === null).length;
    console.info(
      `${name}: ${panelCount} panels under ${stretches.length} stretches, ${onNone} on none; lines with too few panels: ${wrongLines.map(({ line }) => line.number).join(', ')}; without stretch, left out: ${leftOut.join(', ')}`,
    );
    expect(measured.length - wrongLines.length).toBeGreaterThanOrEqual(MIN_RIGHT_LINES * measured.length);
  });
});
