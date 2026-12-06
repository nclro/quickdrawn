import { describe, expect, it } from 'vitest';
import {
  byAngle,
  chosenProfiles,
  initialProfiles,
  newProfileAngle,
  withProfileAdded,
  withProfileChanged,
  withProfileChosen,
  withProfileRemoved,
  type WallProfiles,
} from './profiles';
import { stretchKey, type StretchEnds } from './stretches';

const SLAB = 1;
const VERTICAL = 2;
const OVERHANG = 3;

/** Two stretches of a line from its disc, and a detour of another line from its point 20 to the point 11. */
const FIRST: StretchEnds = { below: { discOf: 1 }, top: 10 };
const SECOND: StretchEnds = { below: 10, top: 11 };
const DETOUR: StretchEnds = { below: 20, top: 11 };

/** A slab, a vertical and an overhang, added as they were met. */
function threeProfiles(): WallProfiles {
  return withProfileAdded(withProfileAdded(withProfileAdded(initialProfiles(), 'dalle', -18), 'vertical', 0), 'dévers', 16);
}

describe('profiles', () => {
  it('start with none, and none chosen', () => {
    expect(initialProfiles()).toEqual({ list: [], chosen: [] });
  });

  it('get the vertical first, then each profile added steeper than the steepest, as far as a wall can lean', () => {
    expect(newProfileAngle([])).toBe(0);
    expect(newProfileAngle(threeProfiles().list)).toBe(31);
    expect(newProfileAngle([{ id: 1, label: 'toit', angle: 85 }])).toBe(90);
  });

  it('are shown from the least steep', () => {
    const list = [
      { id: 1, label: 'toit', angle: 80 },
      { id: 2, label: 'léger dévers', angle: 8 },
      { id: 3, label: 'dalle', angle: -12 },
    ];
    expect(byAngle(list).map(({ label }) => label)).toEqual(['dalle', 'léger dévers', 'toit']);
  });

  it('give each stretch the profile chosen for it, and none to the others', () => {
    const profiles = withProfileChosen(threeProfiles(), [FIRST], OVERHANG);
    expect(chosenProfiles(profiles)).toEqual(new Map([[stretchKey(FIRST), OVERHANG]]));
  });

  it('replace the choices of the stretches chosen again, and keep the others', () => {
    const first = withProfileChosen(threeProfiles(), [FIRST, SECOND], SLAB);
    const second = withProfileChosen(first, [SECOND], OVERHANG);
    expect(second.chosen).toEqual([
      { ...FIRST, profileId: SLAB },
      { ...SECOND, profileId: OVERHANG },
    ]);
  });

  it('stay the same when nothing changes: nothing to undo', () => {
    const profiles = withProfileChosen(threeProfiles(), [FIRST, SECOND], SLAB);
    expect(withProfileChosen(profiles, [SECOND], SLAB)).toBe(profiles);
    expect(withProfileChosen(profiles, [], OVERHANG)).toBe(profiles);
    expect(withProfileChanged(profiles, { ...profiles.list[0]! })).toBe(profiles);
    expect(withProfileChanged(profiles, { ...profiles.list[0]!, angle: -20 }).list[0]!.angle).toBe(-20);
  });

  it('tell apart two stretches up to the same point from different points', () => {
    const profiles = withProfileChosen(withProfileChosen(threeProfiles(), [SECOND], SLAB), [DETOUR], OVERHANG);
    expect(chosenProfiles(profiles)).toEqual(new Map([[stretchKey(SECOND), SLAB], [stretchKey(DETOUR), OVERHANG]]));
  });

  it('get a profile added under a new id, and let go of the choices of one removed, down to none', () => {
    const added = withProfileAdded(threeProfiles(), 'toit', 80);
    expect(added.list.at(-1)).toEqual({ id: 4, label: 'toit', angle: 80 });
    const chosen = withProfileChosen(added, [FIRST, SECOND], 4);
    const removed = withProfileRemoved(chosen, 4);
    expect(removed.list.map(({ id }) => id)).toEqual([SLAB, VERTICAL, OVERHANG]);
    expect(removed.chosen).toEqual([]);
    const single = withProfileChosen(withProfileAdded(initialProfiles(), 'mur', 0), [FIRST], 1);
    expect(withProfileRemoved(single, 1)).toEqual(initialProfiles());
  });
});
