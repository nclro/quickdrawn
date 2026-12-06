import { stretchKey, type StretchEnds } from './stretches';

/**
 * The profiles of a wall: how steep it is along each line. A line is cut into stretches, from one
 * point to the next, and each stretch has a profile; the profile of a route follows from the
 * stretches of its path.
 */

/** A wall leans this many degrees at most, either way: flat as a roof. */
export const MAX_PROFILE_ANGLE = 90;

/** A profile, as the site shows it: its label, in the language of the gym, and how steep it is. */
export interface Profile {
  id: number;
  label: string;
  /** How far the wall leans from the vertical, in degrees: below 0 a slab, above 0 an overhang. */
  angle: number;
}

/** The profile chosen for a stretch, known by its two ends. */
export interface ChosenProfile extends StretchEnds {
  profileId: number;
}

/** What the step of the profiles makes of a wall, kept with the project. */
export interface WallProfiles {
  /** The profiles of the wall, added as the wall needs them. */
  list: Profile[];
  /** The stretches whose profile was chosen; the others have none yet. */
  chosen: ChosenProfile[];
}

/**
 * A profile added is this many degrees steeper than the steepest: its colour, which follows its
 * angle, tells it from the others at once, until its angle is set.
 */
const NEW_PROFILE_STEP = 15;

/** A wall starts with no profile: each one is added as it is met, and a stretch has none until it is chosen for it. */
export function initialProfiles(): WallProfiles {
  return { list: [], chosen: [] };
}

/** The angle of a profile added to a list: the vertical for the first; then steeper than all the others, as far as a wall can lean. */
export function newProfileAngle(list: Profile[]): number {
  if (list.length === 0) return 0;
  return Math.min(MAX_PROFILE_ANGLE, Math.max(...list.map(({ angle }) => angle)) + NEW_PROFILE_STEP);
}

/** The profiles from the least steep to the steepest: the order they are shown and drawn in. */
export function byAngle(list: Profile[]): Profile[] {
  return [...list].sort((first, second) => first.angle - second.angle);
}

/** The profile chosen for each stretch that has one, by the key of the stretch. */
export function chosenProfiles(profiles: WallProfiles): Map<string, number> {
  return new Map(profiles.chosen.map(({ profileId, ...ends }) => [stretchKey(ends), profileId]));
}

/**
 * The profiles with one chosen for some stretches; the same profiles when they all have it already.
 * The choices of stretches no longer there are kept: such a stretch comes back with its profile,
 * when the correction that took it away is undone.
 */
export function withProfileChosen(profiles: WallProfiles, stretches: StretchEnds[], profileId: number): WallProfiles {
  const chosen = chosenProfiles(profiles);
  if (stretches.every((stretch) => chosen.get(stretchKey(stretch)) === profileId)) return profiles;
  const changed = new Set(stretches.map(stretchKey));
  const kept = profiles.chosen.filter((choice) => !changed.has(stretchKey(choice)));
  return { ...profiles, chosen: [...kept, ...stretches.map(({ below, top }) => ({ below, top, profileId }))] };
}

/** The profiles with one more, under an id above the others: no stretch has it, those of a removed profile were let go with it. */
export function withProfileAdded(profiles: WallProfiles, label: string, angle: number): WallProfiles {
  const id = Math.max(0, ...profiles.list.map((profile) => profile.id)) + 1;
  return { ...profiles, list: [...profiles.list, { id, label, angle }] };
}

/** The profiles with one changed; the same profiles when its label and angle are those it had. */
export function withProfileChanged(profiles: WallProfiles, changed: Profile): WallProfiles {
  const before = profiles.list.find(({ id }) => id === changed.id);
  if (before?.label === changed.label && before.angle === changed.angle) return profiles;
  return { ...profiles, list: profiles.list.map((profile) => (profile.id === changed.id ? changed : profile)) };
}

/** The profiles without one: the stretches it was chosen for have none again. */
export function withProfileRemoved(profiles: WallProfiles, id: number): WallProfiles {
  return { list: profiles.list.filter((profile) => profile.id !== id), chosen: profiles.chosen.filter(({ profileId }) => profileId !== id) };
}
