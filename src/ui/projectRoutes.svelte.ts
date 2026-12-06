import { initialRoutes, type WallRoutes } from '../engine/routes/wallRoutes';

/**
 * The routes of a project, kept as a plain value, out of the proxies of Svelte, as its profiles are:
 * replaced whole at each change, they are neither copied nor watched one by one.
 */
export class ProjectRoutes {
  current: WallRoutes = $state.raw(initialRoutes());

  constructor(current: WallRoutes) {
    this.current = current;
  }
}
