import { initialProfiles, type WallProfiles } from '../engine/profiles/profiles';

/**
 * The profiles of a project, kept as a plain value, out of the proxies of Svelte, as its wall is:
 * replaced whole at each change, they are neither copied nor watched one by one.
 */
export class ProjectProfiles {
  current: WallProfiles = $state.raw(initialProfiles());

  constructor(current: WallProfiles) {
    this.current = current;
  }
}
