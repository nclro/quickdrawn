import { initialDetectionSettings, type DetectionSettings } from '../detection/detection';
import { initialFraming, type Framing } from '../framing/framing';
import type { Wall } from '../lines/wall';
import type { WallImage } from '../open/wallImage';
import { initialProfiles, type WallProfiles } from '../profiles/profiles';
import { initialRoutes, type WallRoutes } from '../routes/wallRoutes';

/** The steps of the work on a wall image, in their order. */
export const STEPS = ['framing', 'detection', 'lines', 'profiles', 'routes'] as const;
export type Step = (typeof STEPS)[number];

/** What the work on a wall image made: kept with the project, beside the image. */
export interface ProjectWork {
  /** The step shown last: the project opens again at it. */
  step: Step;
  framing: Framing;
  detection: DetectionSettings;
  /** Null until the lines are first traced. */
  wall: Wall | null;
  /**
   * Whether the lines follow the framing and the detection as they are: the step of the lines
   * adapts them whenever it is shown, and only then. Until it is, they are not exported.
   */
  areLinesUpToDate: boolean;
  profiles: WallProfiles;
  routes: WallRoutes;
}

/** A wall image and the work on it: what a project file holds, and what the browser keeps. */
export interface Project {
  wallImage: WallImage;
  work: ProjectWork;
}

/** A project on an image just opened: the whole image framed, no example yet, no line traced. */
export function newProject(wallImage: WallImage): Project {
  return {
    wallImage,
    work: {
      step: 'framing',
      framing: initialFraming(wallImage),
      detection: initialDetectionSettings(),
      wall: null,
      areLinesUpToDate: true,
      profiles: initialProfiles(),
      routes: initialRoutes(),
    },
  };
}

/**
 * What the lines are adapted to, the framing and the detection, as a text that changes whenever
 * one of them does: kept when the lines are adapted, it tells later whether they still follow them.
 */
export function linesBasis(framing: Framing, detection: DetectionSettings): string {
  return JSON.stringify({ framing, detection });
}
