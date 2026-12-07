<script lang="ts">
  import { untrack } from 'svelte';
  import type { BackgroundDetection } from '../engine/detection/backgroundDetection';
  import { isSameBox, keptByCrop, shownPoints, type DetectedPoint, type DetectionSettings, type PointBox, type ShownPoint } from '../engine/detection/detection';
  import { fromUpright, toUpright, type Framing } from '../engine/framing/framing';
  import { centredBox, distance, type Point, type Rectangle, type Size } from '../engine/geometry';
  import {
    adaptedToDetection,
    withAnchorAdded,
    withDiscPlace,
    withDiscsAligned,
    kindsToChangeTo,
    topRopeLineOf,
    withKindChanged,
    withLineCut,
    withLineDeleted,
    withLineComment,
    withLinePointAdded,
    withLinkedBelow,
    withNumber,
    withOthersRenumbered,
    withPathContinued,
    withPathDeleted,
    withPointComment,
    withPointDeleted,
    withPointInserted,
    withPointMoved,
    withPointMovedToLine,
    withPointValidated,
    withSetAsideKept,
    withSuspectsDismissed,
    withTopRopeLine,
    type PathPoint,
  } from '../engine/lines/corrections';
  import { measuresWithDiscs, numberingOrder } from '../engine/lines/discs';
  import { otherDismissals, suspectsOf, type Suspect } from '../engine/lines/suspects';
  import { tracedWall } from '../engine/lines/trace';
  import {
    EMPTY_WALL,
    hasLink,
    isUntraced,
    LINE_POINT_KINDS,
    lineById,
    linesOfPoint,
    pointById,
    WALL_POINT_KINDS,
    type DismissedSuspect,
    type FramedImage,
    type Line,
    type LinePointKind,
    type Wall,
    type WallPointKind,
  } from '../engine/lines/wall';
  import type { WallImage } from '../engine/open/wallImage';
  import { linesBasis } from '../engine/project/project';
  import { translation } from '../i18n/translation.svelte';
  import { markedSquare } from './canvasDrawing';
  import { discBox, drawScene, HIT_DISTANCE, isInSuspectMark, LONE_COLOUR, pathNamesOf, sceneOf, targetAt, type SceneMarks, type SceneTarget } from './linesScene';
  import CommentTip from './CommentTip.svelte';
  import PlanMenu from './PlanMenu.svelte';
  import UndoButtons from './UndoButtons.svelte';
  import type { ProjectLines } from './projectLines.svelte';
  import type { UndoHistory } from './undoHistory.svelte';
  import { CLICK_DISTANCE, INITIAL_VIEW, toImage, toScreen, type View } from './viewTransform';
  import WallView from './WallView.svelte';

  let {
    wallImage,
    picture,
    framing,
    detection,
    backgroundDetection,
    lines,
    history,
  }: {
    wallImage: WallImage;
    /** The wall image decoded, once for the project. */
    picture: Promise<ImageBitmap>;
    framing: Framing;
    /** The settings of the detection: the points it keeps are those the lines are traced from. */
    detection: DetectionSettings;
    /** Kept with the project: it finds at once what the step of the detection found. */
    backgroundDetection: BackgroundDetection;
    /** The lines traced and corrected, kept with the project. */
    lines: ProjectLines;
    history: UndoHistory<Wall>;
  } = $props();

  /** A place worth a look is shown with this many spacings around it: its line and those on each side. */
  const SUSPECT_VIEW_SPACINGS = 6;

  /** What the menu is about, by the ids of the wall: they outlive a change of the view or of the wall. */
  type MenuTarget =
    | { about: 'empty'; at: Point }
    | { about: 'point'; id: number }
    | { about: 'setAside'; box: PointBox }
    /** Just moved, a disc offers to align the others on it. */
    | { about: 'disc'; lineId: number; isJustMoved: boolean }
    | { about: 'segment'; lineId: number; pathIndex: number; below: number; above: number; at: Point };
  /** What a comment is written on: a point, or a line, on its disc or, without one, on its traits. */
  type Commented = { what: 'point'; id: number } | { what: 'line'; lineId: number };
  /** A field of the menu being typed in: the number of a disc, or a comment. The menu then offers nothing else. */
  type Draft = { field: 'number'; lineId: number; value: number } | { field: 'comment'; on: Commented; text: string };
  /** What a click does: open a menu, link the next point, or choose a line. */
  type Mode =
    | { name: 'editing' }
    | Linking
    | LinkingDown
    | { name: 'choosingLine'; pointId: number; kind: LinePointKind };
  /**
   * Points linked one after the other, up to an anchor: the line, the last point linked, and the
   * path it is the top of. From the middle of a path, there is none at first: the first link starts
   * a new one, a branch or a detour. The linking as it was before its last link is kept, to undo it:
   * before the first link up from an anchor, the linking from it, which goes either way.
   */
  type Linking = { name: 'linking'; lineId: number; from: number; pathIndex: number | null; previous: Linking | LinkingDown | null };
  /**
   * Points linked from an anchor: the first one, above it, links up from it instead. Below, points
   * linked one after the other down from the anchor: the line they make, none before the first link,
   * unless the anchor is a top-rope line, which goes on down. The linking as it was before its last
   * link is kept, to undo it.
   */
  type LinkingDown = { name: 'linkingDown'; anchorId: number; lineId: number | null; previous: LinkingDown | null };
  /** A point or a disc moved by the pointer, held where it was grabbed. */
  type Drag = ({ what: 'point'; id: number } | { what: 'disc'; lineId: number }) & { grab: Point; offset: Point; hasMoved: boolean };
  /** A place worth a look that can be found right, and no longer told. */
  type DismissableSuspect = Suspect & { dismissal: DismissedSuspect };

  let wallView: WallView;
  let view: View = $state.raw(INITIAL_VIEW);
  let pointer = $state.raw<Point | null>(null);
  /** The points the detection keeps, once read. */
  let detected = $state.raw<ShownPoint[] | null>(null);
  let isReading = $state(false);
  let readingFailure = $state<string | null>(null);
  let menu = $state.raw<MenuTarget | null>(null);
  let mode = $state.raw<Mode>({ name: 'editing' });
  let drag = $state.raw<Drag | null>(null);
  let draft = $state.raw<Draft | null>(null);
  /** The place worth a look shown last, by its key: corrected, it is no longer shown. */
  let shownSuspectKey = $state<string | null>(null);
  /** The places worth a look whose circle was clicked to open the menu: it offers to stop telling them. */
  let menuSuspects = $state.raw<DismissableSuspect[]>([]);
  /** The place dismissed from the menu while others of its kind are told, by its key: the menu asks whether to stop telling them too. */
  let dismissingKey = $state<string | null>(null);
  /** The line of what was clicked last, drawn over the others, which fade: its points are grabbed first. */
  let highlightedLineId = $state<number | null>(null);

  const framed: FramedImage = $derived({ image: { width: wallImage.width, height: wallImage.height }, framing: $state.snapshot(framing) });
  const current = $derived(lines.wall ?? EMPTY_WALL);
  const { upright, spacing, discs } = $derived(measuresWithDiscs(current, framed));
  const suspects = $derived(spacing === null ? [] : suspectsOf(current, upright, spacing, discs));
  /** The first points are being read, to trace the lines from: a point added before would keep them from being traced. */
  const isWaitingForTracing = $derived(isReading && isUntraced(current));
  /** Linking down, no anchor is added: it would end a line at its bottom. */
  const addableKinds = $derived<WallPointKind[]>(mode.name === 'linkingDown' ? LINE_POINT_KINDS : WALL_POINT_KINDS);
  const pathNames = $derived(pathNamesOf(current, upright, discs));
  const scene = $derived(sceneOf(current, upright, discs, view, framed, highlightedLineId, pathNames));
  /** The lines with a disc from the left to the right of their discs, then those without, by their ids. */
  const numbering = $derived.by(() => {
    const { row, withoutDisc } = numberingOrder(current.lines, discs, upright);
    return { row: row.map(({ id }) => id), withoutDisc: withoutDisc.map(({ id }) => id) };
  });
  /** The menu, while what it is about is there. */
  const shownMenu = $derived(menu !== null && isStillThere(menu) ? menu : null);
  const shownSuspect = $derived(suspects.find(({ key }) => key === shownSuspectKey) ?? null);
  /**
   * The question about the other places of the kind of the one dismissed, while it is told and so
   * are others: after a change undone, they are counted again.
   */
  const question = $derived.by(() => {
    const dismissal = suspects.find(({ key }) => key === dismissingKey)?.dismissal ?? null;
    const others = dismissal === null ? [] : otherDismissals(suspects, dismissal);
    return dismissal === null || others.length === 0 ? null : { dismissal, others };
  });
  const statusText = $derived.by(() => {
    const texts = translation.texts.lines;
    if (isReading) return texts.searching;
    if (readingFailure !== null) return texts.searchFailed(readingFailure);
    const status = texts.status(current.lines.length);
    return shownSuspect === null ? status : `${status} — ${suspectText(shownSuspect)}`;
  });
  const bannerText = $derived.by(() => {
    const texts = translation.texts.lines;
    if (mode.name === 'linking') return texts.linking(numberOfLine(mode.lineId));
    if (mode.name === 'linkingDown') return mode.previous === null ? texts.linkingFromAnchor : texts.linkingDown;
    if (mode.name === 'choosingLine') return texts.choosingLineFor[mode.kind];
    return null;
  });
  /** Choosing: a cross. Over a point or a disc: it can be moved. Over a segment: it has a menu. Elsewhere, the plan moves. */
  const toolCursor = $derived.by(() => {
    if (mode.name !== 'editing') return 'crosshair';
    const target = pointer === null ? null : targetAt(scene, pointer);
    if (target?.about === 'point' || target?.about === 'disc') return 'move';
    return target === null ? 'grab' : 'pointer';
  });

  // The points the detection keeps are read when the step is shown: the search finds at once what
  // the step of the detection found. The first time, the lines are traced from them; then, the
  // lines adapt to what changed in the detection since.
  $effect(() => {
    const examples = keptByCrop($state.snapshot(detection.examples), framing, wallImage);
    readingFailure = null;
    if (examples.length === 0) {
      untrack(() => receive([]));
      return;
    }
    isReading = true;
    backgroundDetection
      .search({ blob: wallImage.blob, image: framed.image, framing: framed.framing, examples }, () => undefined)
      .then((found) => {
        if (found !== null) receive(found);
      })
      .catch((error: unknown) => {
        console.error(error);
        isReading = false;
        readingFailure = String(error);
      });
    return () => backgroundDetection.stop();
  });

  // The menu closes once what it is about is no longer there, after an action undone for instance.
  $effect(() => {
    if (menu !== null && shownMenu === null) closeMenu();
  });

  function receive(found: DetectedPoint[]) {
    isReading = false;
    const decided = keptByCrop($state.snapshot(detection.decidedPoints), framing, wallImage);
    const shown = shownPoints(found, decided, detection.sensitivity);
    detected = shown;
    // A wall never traced is traced from the first points found: adapted, it would take them one by one.
    if (isUntraced(current)) {
      if (shown.length > 0) lines.wall = tracedWall(shown, framed);
    } else {
      change(adaptedToDetection(current, shown, framed));
    }
    lines.adaptedTo = linesBasis(framing, detection);
  }

  function isStillThere(target: MenuTarget): boolean {
    switch (target.about) {
      case 'empty':
        return true;
      case 'point':
        return upright.has(target.id);
      case 'setAside':
        return current.setAside.some((box) => isSameBox(box, target.box));
      case 'disc':
        return discs.has(target.lineId);
      case 'segment':
        return hasLink(lineById(current, target.lineId)?.paths[target.pathIndex] ?? [], target.below, target.above);
    }
  }

  function numberOfLine(lineId: number): number {
    return lineById(current, lineId)?.number ?? 0;
  }

  function suspectText({ kind, lineNumber }: Suspect): string {
    return translation.texts.lines.suspects[kind](lineNumber);
  }

  /** The wall now, kept as it is in the history: a wall is never changed, only replaced. */
  function currentWall(): Wall {
    return current;
  }

  /** Takes a new wall, if it is new, and keeps the one before to undo. */
  function change(next: Wall) {
    if (next === current) return;
    history.record(currentWall);
    lines.wall = next;
  }

  /** Does what was chosen in the menu, then closes it. */
  function choose(action: () => Wall) {
    change(action());
    closeMenu();
  }

  function closeMenu() {
    menu = null;
    draft = null;
    dismissingKey = null;
  }

  /** Starts what a click does next, from the menu, which closes. */
  function startMode(next: Mode) {
    closeMenu();
    mode = next;
  }

  function isLinking(value: Mode): value is Linking | LinkingDown {
    return value.name === 'linking' || value.name === 'linkingDown';
  }

  function restore(previous: Wall) {
    takeWall(previous);
    mode = { name: 'editing' };
    drag = null;
  }

  /**
   * Lines taken back follow the framing and the detection when adapting them to the points read on
   * showing the step would leave them as they are: the corrections by hand keep them so. Lines from
   * before their adaptation do not, and the export is refused until the step adapts them again.
   */
  function takeWall(wall: Wall) {
    lines.wall = wall;
    lines.adaptedTo = followsDetection(wall) ? linesBasis(framing, detection) : null;
  }

  /** Whether adapting the lines to the points the detection keeps now would leave them as they are. */
  function followsDetection(wall: Wall): boolean {
    return detected !== null && adaptedToDetection(wall, detected, framed) === wall;
  }

  /** A place of the canvas, in the image as opened. */
  function imagePlace(canvasPlace: Point): Point {
    return fromUpright(toImage(view, canvasPlace), framed.framing, framed.image);
  }

  /** A point or a disc pressed is grabbed, to be moved; elsewhere, the plan moves. */
  function pressTool(place: Point): boolean {
    if (mode.name !== 'editing' || isWaitingForTracing) return false;
    const target = targetAt(scene, place);
    if (target?.about === 'point') return grab({ what: 'point', id: target.point.id }, centredBox(target.point.box).centre, place);
    if (target?.about === 'disc') return grab({ what: 'disc', lineId: target.disc.lineId }, target.disc.centre, place);
    return false;
  }

  function grab(what: { what: 'point'; id: number } | { what: 'disc'; lineId: number }, centre: Point, place: Point): boolean {
    drag = { ...what, grab: place, offset: { x: centre.x - place.x, y: centre.y - place.y }, hasMoved: false };
    return true;
  }

  /** The point or the disc follows the pointer once it has gone further than a click: the move is one action to undo. */
  function dragTool(place: Point) {
    if (drag === null || (!drag.hasMoved && distance(place, drag.grab) < CLICK_DISTANCE)) return;
    if (!drag.hasMoved) {
      history.record(currentWall);
      drag = { ...drag, hasMoved: true };
      closeMenu();
    }
    const centre = imagePlace({ x: place.x + drag.offset.x, y: place.y + drag.offset.y });
    lines.wall = drag.what === 'point' ? withPointMoved(current, drag.id, centre) : withDiscPlace(current, drag.lineId, centre);
  }

  /** A disc moved offers to align the others on it. */
  function releaseTool() {
    if (drag?.what === 'disc' && drag.hasMoved) {
      menu = { about: 'disc', lineId: drag.lineId, isJustMoved: true };
      highlightedLineId = drag.lineId;
    }
    drag = null;
  }

  /**
   * A click opens the menu of what it is on, and highlights its line; a click elsewhere closes the
   * menu open, and puts the line highlighted back like the others.
   */
  function click(place: Point) {
    if (isWaitingForTracing) return;
    const target = targetAt(scene, place);
    if (isLinking(mode)) return linkClicked(target, place);
    if (mode.name === 'choosingLine') return chooseLine(target);
    highlightedLineId = target === null ? null : lineToHighlight(target);
    const next = target === null && shownMenu !== null ? null : menuFor(target, place);
    closeMenu();
    menu = next;
    menuSuspects = menu === null ? [] : suspects.filter(isDismissable).filter(({ at }) => isInSuspectMark(toScreen(view, at), place));
  }

  /**
   * Stops telling a place. When others of its kind are told, the menu first asks whether to stop
   * telling them too: on a wall with spaced quickdraws, many large gaps are no quickdraw missed.
   */
  function dismiss({ key, dismissal }: DismissableSuspect) {
    if (otherDismissals(suspects, dismissal).length === 0) choose(() => withSuspectsDismissed(current, [dismissal]));
    else dismissingKey = key;
  }

  function isDismissable(suspect: Suspect): suspect is DismissableSuspect {
    return suspect.dismissal !== null;
  }

  function menuFor(target: SceneTarget | null, place: Point): MenuTarget {
    const at = toImage(view, place);
    switch (target?.about) {
      case undefined:
        return { about: 'empty', at };
      case 'point':
        return { about: 'point', id: target.point.id };
      case 'setAside':
        return { about: 'setAside', box: target.box };
      case 'disc':
        return { about: 'disc', lineId: target.disc.lineId, isJustMoved: false };
      case 'segment': {
        const { lineId, pathIndex, below, above } = target.segment;
        return { about: 'segment', lineId, pathIndex, below, above, at };
      }
    }
  }

  /**
   * Starts linking from a quickdraw or a waypoint: the path it is the top of goes on, or else a new
   * path leaves its line there. For a point on several lines, the line highlighted comes first.
   */
  function startLinking(pointId: number) {
    startMode(linkingFrom(pointId, linesOfPointHighlightedFirst(pointId)) ?? mode);
  }

  /**
   * Starts linking from an anchor: the first point linked, above it or below it, tells the way. Down,
   * its top-rope line goes on down, or else the first link starts a line from it.
   */
  function startLinkingFromAnchor(anchorId: number) {
    startMode({ name: 'linkingDown', anchorId, lineId: topRopeLineOf(current, anchorId, framed)?.id ?? null, previous: null });
  }

  /** The lines of a point, the one highlighted first. */
  function linesOfPointHighlightedFirst(pointId: number): Line[] {
    return linesOfPoint(current, pointId).sort((first, second) => Number(second.id === highlightedLineId) - Number(first.id === highlightedLineId));
  }

  function linkingFrom(pointId: number, lines: Line[]): Linking | null {
    for (const line of lines) {
      const pathIndex = line.paths.findIndex((path) => path.at(-1) === pointId);
      if (pathIndex !== -1) return { name: 'linking', lineId: line.id, from: pointId, pathIndex, previous: null };
    }
    const line = lines[0];
    return line === undefined ? null : { name: 'linking', lineId: line.id, from: pointId, pathIndex: null, previous: null };
  }

  /**
   * While linking, a point clicked is linked to the last one, a point set aside too; a click
   * elsewhere, in the void, on a segment or on a disc, offers to add one there, where the detection
   * found none. Linking down, the disc of the line made sits right where the next point goes.
   */
  function linkClicked(target: SceneTarget | null, place: Point) {
    menuSuspects = [];
    if (target?.about === 'point') {
      closeMenu();
      link({ what: 'point', id: target.point.id }, target.point.kind);
    } else if (target?.about === 'setAside') {
      closeMenu();
      link({ what: 'setAside', box: target.box }, target.box.kind);
    } else {
      menu = shownMenu === null ? { about: 'empty', at: toImage(view, place) } : null;
    }
  }

  /**
   * Links a point to the last one linked: the path goes on to it, then from it; an anchor ends it.
   * Before the first link from the middle of a path, a point further up this path is no link: the
   * linking starts again from there. From an anchor, a first point above it links up: the path the
   * anchor is the top of goes on, or else a new path leaves its line there, a variant; with no line
   * through the anchor, it is linked down.
   */
  function link(point: PathPoint, kind: WallPointKind) {
    if (mode.name === 'linking') return linkUp(mode, point, kind);
    if (mode.name !== 'linkingDown') return;
    const up = isFirstLinkUp(mode, point) ? linkingFrom(mode.anchorId, linesOfPointHighlightedFirst(mode.anchorId)) : null;
    if (up === null) linkBelow(mode, point, kind);
    else linkUp(up, point, kind, mode);
  }

  /**
   * Links a point above the last one linked up. The linking goes on only once a point is linked, and
   * undoing that link gives back the linking before it: this one, or the linking from an anchor it
   * was started from.
   */
  function linkUp(linking: Linking, point: PathPoint, kind: WallPointKind, before: Linking | LinkingDown = linking) {
    const source = sourcePath(linking);
    if (linking.pathIndex === null && point.what === 'point' && source.indexOf(point.id) > source.indexOf(linking.from)) {
      // The path goes up to this anchor already: there is nothing left to link.
      if (kind === 'anchor') {
        mode = { name: 'editing' };
        return;
      }
      mode = { ...linkingFrom(point.id, [lineById(current, linking.lineId)!])!, previous: linking.previous };
      return;
    }
    const linked = withPathContinued(current, linking, [point], framed);
    // A point already on the path is not linked again.
    if (linked === null) return;
    change(linked.wall);
    mode = kind === 'anchor' ? { name: 'editing' } : { ...linking, from: linked.path.at(-1)!, pathIndex: linked.pathIndex, previous: before };
  }

  /** Whether a point is the first one linked from an anchor, and above it. */
  function isFirstLinkUp({ anchorId, previous }: LinkingDown, point: PathPoint): boolean {
    const anchor = upright.get(anchorId);
    return previous === null && anchor !== undefined && uprightPlace(point).y < anchor.at.y;
  }

  /** Where a point to link is, on the wall upright. */
  function uprightPlace(point: PathPoint): Point {
    switch (point.what) {
      case 'point':
        return upright.get(point.id)!.at;
      case 'setAside':
        return toUpright(point.box.centre, framed.framing, framed.image);
      case 'added':
        return toUpright(point.centre, framed.framing, framed.image);
    }
  }

  /**
   * Links a point under the last one linked down from an anchor. A point of another line, a
   * quickdraw, a waypoint or an anchor between two pitches or at the top of a path, ends the linking:
   * the points linked go on from it up to the anchor, a path of its line. Any other anchor is no link:
   * it would end the line made at its bottom.
   */
  function linkBelow(linking: LinkingDown, point: PathPoint, kind: WallPointKind) {
    const linkedDown = linkedDownPath(linking);
    if (point.what === 'point' && linkedDown.includes(point.id)) return;
    const reached = point.what === 'point' ? reachedLines(point.id, linking) : [];
    if (point.what === 'point' && reached.length > 0) {
      const following = linkedDown.map((id): PathPoint => ({ what: 'point', id }));
      const joined = withPathContinued(current, linkingFrom(point.id, reached)!, following, framed);
      if (joined !== null) change(joined.wall);
      mode = { name: 'editing' };
      return;
    }
    if (kind === 'anchor') return;
    const linked = withLinkedBelow(current, linking.lineId, linking.anchorId, point, framed);
    if (linked === null) return;
    change(linked.wall);
    mode = { ...linking, lineId: linked.lineId, previous: linking };
  }

  /** The points linked down from an anchor, from the bottom up: the path of their line, or the anchor alone. */
  function linkedDownPath({ anchorId, lineId }: LinkingDown): number[] {
    return lineById(current, lineId)?.paths[0] ?? [anchorId];
  }

  /**
   * The lines that a point reached linking down joins, the one highlighted first: not its own line,
   * nor a point alone, nor a line through the anchor linked from, whose points are being linked again.
   */
  function reachedLines(pointId: number, { anchorId, lineId }: LinkingDown): Line[] {
    return linesOfPointHighlightedFirst(pointId).filter((line) => {
      const ids = line.paths.flat();
      return line.id !== lineId && !ids.includes(anchorId) && ids.some((id) => id !== pointId);
    });
  }

  /** Undoes the last link, and goes on from the point before it. */
  function unlinkLast(linking: Linking | LinkingDown) {
    const previous = linking.previous === null ? null : history.undo(currentWall);
    if (previous === null) return;
    takeWall(previous);
    mode = linking.previous!;
  }

  /** The path the linking goes on from: the one its last point is the top of, or else the first one of its line through it. */
  function sourcePath({ lineId, from, pathIndex }: Linking): number[] {
    const paths = lineById(current, lineId)?.paths ?? [];
    return (pathIndex === null ? paths.find((path) => path.includes(from)) : paths[pathIndex]) ?? [];
  }

  /** The line clicked, by a point, a disc or a segment, is the one the point chosen moves to. */
  function chooseLine(target: SceneTarget | null) {
    const lineId = target === null ? undefined : lineOfTarget(target);
    if (mode.name !== 'choosingLine' || lineId === undefined) return;
    const { pointId } = mode;
    mode = { name: 'editing' };
    change(withPointMovedToLine(current, pointId, lineId, framed));
  }

  /** The line of what was clicked; for a point on several lines, the one highlighted already, if it is one of them. */
  function lineToHighlight(target: SceneTarget): number | null {
    if (target.about === 'point' && linesOfPoint(current, target.point.id).some(({ id }) => id === highlightedLineId)) return highlightedLineId;
    return lineOfTarget(target) ?? null;
  }

  function lineOfTarget(target: SceneTarget): number | undefined {
    switch (target.about) {
      case 'disc':
        return target.disc.lineId;
      case 'segment':
        return target.segment.lineId;
      case 'point':
        return linesOfPoint(current, target.point.id)[0]?.id;
      case 'setAside':
        return undefined;
    }
  }

  /** A point added at a place: while linking, it is linked to the last point. */
  function add(kind: WallPointKind, at: Point) {
    const centre = fromUpright(at, framed.framing, framed.image);
    if (isLinking(mode)) {
      closeMenu();
      link({ what: 'added', kind, centre }, kind);
    } else {
      choose(() => (kind === 'anchor' ? withAnchorAdded(current, centre, framed) : withLinePointAdded(current, kind, centre, framed)));
    }
  }

  function setNumber(lineId: number, number: number, renumberOthers: boolean) {
    choose(() => {
      const numbered = withNumber(current, lineId, number);
      return renumberOthers ? withOthersRenumbered(numbered, lineId, numbering.row, numbering.withoutDisc) : numbered;
    });
  }

  function submitNumber(event: SubmitEvent, lineId: number, value: number) {
    event.preventDefault();
    if (isWholeNumber(value)) setNumber(lineId, value, false);
  }

  function isWholeNumber(value: number): boolean {
    return Number.isInteger(value) && value >= 1;
  }

  /**
   * What the menu shows and writes the comment of: its point, or the line of its disc; a line without
   * disc, up to no anchor yet, on its traits.
   */
  function commentedOf(target: MenuTarget): Commented | null {
    switch (target.about) {
      case 'point':
        return { what: 'point', id: target.id };
      case 'disc':
        return { what: 'line', lineId: target.lineId };
      case 'segment':
        return discs.has(target.lineId) ? null : { what: 'line', lineId: target.lineId };
      default:
        return null;
    }
  }

  function commentOn(commented: Commented): string | null {
    return commented.what === 'point' ? pointById(current, commented.id)!.comment : lineById(current, commented.lineId)!.comment;
  }

  /** Writes the comment of a point or of a line; an empty one takes it away. */
  function writeComment(commented: Commented, text: string) {
    choose(() => (commented.what === 'point' ? withPointComment(current, commented.id, text) : withLineComment(current, commented.lineId, text)));
  }

  function submitComment(event: SubmitEvent, commented: Commented, text: string) {
    event.preventDefault();
    writeComment(commented, text);
  }

  /** The lines traced anew have ids never given: what is under way is given up, the line highlighted and the place shown are no longer there. */
  function retrace() {
    const points = detected;
    if (points === null) return;
    mode = { name: 'editing' };
    choose(() => tracedWall(points, framed, current.nextId));
  }

  /** The place after the one shown, or the first once the one shown is corrected: corrected in their order, none is skipped. */
  function showNextSuspect() {
    if (suspects.length === 0 || spacing === null) return;
    const next = suspects[shownSuspect === null ? 0 : (suspects.indexOf(shownSuspect) + 1) % suspects.length]!;
    shownSuspectKey = next.key;
    wallView.showAround(next.at, SUSPECT_VIEW_SPACINGS * spacing);
  }

  /**
   * Escape closes the menu, or else gives up what is under way, or else puts back the line
   * highlighted; Backspace undoes the last link; Delete deletes the point of the
   * menu; a letter adds the point it stands for, from the menu of a place.
   */
  function handleKeyDown(event: KeyboardEvent) {
    const isTyping = event.target instanceof HTMLInputElement && event.key !== 'Escape';
    if (isTyping || event.ctrlKey || event.metaKey || event.altKey) return;
    const keys = translation.texts.lines.keys;
    const key = event.key.toLowerCase();
    const keyedKind = WALL_POINT_KINDS.find((kind) => keys[kind] === key);
    if (event.key === 'Escape') {
      if (shownMenu !== null) closeMenu();
      else if (mode.name !== 'editing') mode = { name: 'editing' };
      else highlightedLineId = null;
    } else if (event.key === 'Backspace' && isLinking(mode)) {
      unlinkLast(mode);
    } else if (question !== null || draft !== null) {
      // The question hides the menu, a field leaves it nothing else: its keys do nothing until either is done.
      return;
    } else if (event.key === 'Delete' && shownMenu?.about === 'point') {
      const { id } = shownMenu;
      choose(() => withPointDeleted(current, id, framed));
    } else if (shownMenu?.about === 'empty' && keyedKind !== undefined && addableKinds.includes(keyedKind)) {
      add(keyedKind, shownMenu.at);
    } else if (shownMenu?.about === 'segment' && keyedKind !== undefined) {
      addOnSegment(shownMenu, keyedKind);
    } else return;
    event.preventDefault();
  }

  /** A point added on a segment goes between its two points; an anchor there ends a pitch. */
  function addOnSegment({ below, above, at }: { below: number; above: number; at: Point }, kind: WallPointKind) {
    const centre = fromUpright(at, framed.framing, framed.image);
    choose(() => withPointInserted(current, kind, centre, framed, { below, above }));
  }

  /** The field of the number, or of the comment, takes the keyboard as soon as it is shown. */
  function takeFocus(element: HTMLElement) {
    element.focus();
  }

  /** What the menu is about, in pixels of the canvas. */
  function markedBox(target: MenuTarget): Rectangle {
    switch (target.about) {
      case 'point':
        return scene.points.find(({ id }) => id === target.id)!.box;
      case 'setAside':
        return scene.setAside.find(({ box }) => isSameBox(box, target.box))!.rectangle;
      case 'disc':
        return discBox(scene.discs.find(({ lineId }) => lineId === target.lineId)!);
      case 'empty':
      case 'segment':
        return markedSquare(toScreen(view, target.at));
    }
  }

  /** The points linked so far, on the canvas, the last one linked last, and the colour of their line: grey for no line yet. */
  function linkingMarks(): SceneMarks['linking'] {
    if (!isLinking(mode)) return null;
    // Linked down, the last point linked is the bottom of the path.
    const linked = mode.name === 'linking' ? linkedUpPath(mode) : linkedDownPath(mode).toReversed();
    const colour = (mode.lineId === null ? undefined : scene.lineColours.get(mode.lineId)) ?? LONE_COLOUR;
    return { places: linked.filter((id) => upright.has(id)).map((id) => toScreen(view, upright.get(id)!.at)), pointer, colour };
  }

  /** The points linked up, from the bottom of their line up to the last one linked. */
  function linkedUpPath(linking: Linking): number[] {
    const source = sourcePath(linking);
    return source.slice(0, source.indexOf(linking.from) + 1);
  }

  // Made anew whenever what it draws changes: the view paints it at its next frame.
  const drawOverlay = $derived.by(() => {
    const drawn = scene;
    const marks: SceneMarks = {
      marked: shownMenu === null ? null : markedBox(shownMenu),
      linking: linkingMarks(),
      // A doubtful point is drawn orange already: a circle would tell it twice, but for the one shown.
      suspects: suspects
        .filter((suspect) => suspect.kind !== 'doubtfulPoint' || suspect === shownSuspect)
        .map((suspect) => ({ at: toScreen(view, suspect.at), isCurrent: suspect === shownSuspect })),
    };
    return (context: CanvasRenderingContext2D) => drawScene(context, drawn, marks);
  });
</script>

<svelte:window onkeydown={handleKeyDown} />

<WallView
  bind:this={wallView}
  {wallImage}
  {picture}
  {framing}
  fitContent={framing.crop}
  bind:view
  bind:pointer
  {toolCursor}
  {drawOverlay}
  onToolPress={pressTool}
  onToolDrag={dragTool}
  onToolRelease={releaseTool}
  onClick={click}
>
  {#snippet toolbar()}
    {@const texts = translation.texts.lines}
    <UndoButtons {history} current={currentWall} onRestore={restore} />
    <button onclick={() => wallView.fitToWindow()}>{texts.fitToWindow}</button>
    <button disabled={detected === null} title={texts.retraceTitle} onclick={retrace}>{texts.retrace}</button>
    <button disabled={suspects.length === 0} title={texts.nextSuspectTitle} onclick={showNextSuspect}>{texts.nextSuspect(suspects.length)}</button>
    <span class="status" class:failed={readingFailure !== null} role="status" title={statusText}>{statusText}</span>
  {/snippet}

  {#snippet overImage(canvasSize: Size)}
    {#if bannerText !== null}
      <p class="banner">{bannerText}</p>
    {/if}
    <!-- Nothing else under way: the menu shows a comment whole. -->
    <CommentTip marks={scene.comments} reach={HIT_DISTANCE} pointer={shownMenu === null && drag === null && mode.name === 'editing' ? pointer : null} {canvasSize} />
    {#if shownMenu !== null && question !== null}
      {@const { dismissal, others } = question}
      {@const texts = translation.texts.lines}
      {@const asked = texts.dismissOthers[dismissal.kind]}
      <!-- A menu of its own, in place of the one it was asked from: its first answer, the narrower, takes the keyboard. -->
      <PlanMenu label={texts.menu} about={markedBox(shownMenu)} {canvasSize}>
        <p class="question">{asked.ask(others.length)}</p>
        <button onclick={() => choose(() => withSuspectsDismissed(current, [dismissal]))}>{asked.one}</button>
        <button onclick={() => choose(() => withSuspectsDismissed(current, [dismissal, ...others]))}>{asked.all(others.length)}</button>
      </PlanMenu>
    {:else if shownMenu !== null}
      {@const target = shownMenu}
      {@const texts = translation.texts.lines}
      {#key target}
        <PlanMenu label={texts.menu} about={markedBox(target)} {canvasSize}>
          {#if draft?.field === 'comment'}
            {@const { on, text } = draft}
            <form onsubmit={(event) => submitComment(event, on, text)}>
              <label>
                {texts.comment}
                <input
                  {@attach takeFocus}
                  class="comment-field"
                  type="text"
                  value={text}
                  oninput={(event) => (draft = { field: 'comment', on, text: event.currentTarget.value })}
                />
              </label>
              <button type="submit">{texts.saveComment}</button>
              {#if commentOn(on) !== null}
                <button type="button" onclick={() => writeComment(on, '')}>{texts.removeComment}</button>
              {/if}
            </form>
          {:else if draft?.field === 'number'}
            {@const { lineId, value } = draft}
            {@const isAtEnd = numbering.row[0] === lineId || numbering.row.at(-1) === lineId}
            <form onsubmit={(event) => submitNumber(event, lineId, value)}>
              <label>
                {texts.number}
                <input
                  {@attach takeFocus}
                  type="number"
                  min="1"
                  step="1"
                  {value}
                  oninput={(event) => (draft = { field: 'number', lineId, value: event.currentTarget.valueAsNumber })}
                />
              </label>
              <button type="submit" disabled={!isWholeNumber(value)}>{texts.setNumber}</button>
              {#if isAtEnd}
                <button type="button" disabled={!isWholeNumber(value)} onclick={() => setNumber(lineId, value, true)}>{texts.renumberOthers}</button>
              {/if}
            </form>
          {:else if target.about === 'empty'}
            {#each addableKinds as kind (kind)}
              <button onclick={() => add(kind, target.at)}>{texts.add[kind]} ({texts.keys[kind].toUpperCase()})</button>
            {/each}
          {:else if target.about === 'point'}
            {@const point = pointById(current, target.id)!}
            {@const isOnLine = linesOfPoint(current, point.id).length > 0}
            {#if point.isDoubtful}
              <button onclick={() => choose(() => withPointValidated(current, point.id))}>{texts.validate}</button>
            {/if}
            {#if point.kind === 'anchor'}
              <button onclick={() => startLinkingFromAnchor(point.id)}>{texts.link}</button>
            {:else if isOnLine}
              <button onclick={() => startLinking(point.id)}>{texts.link}</button>
            {/if}
            {#each kindsToChangeTo(current, point.id) as kind (kind)}
              <button onclick={() => choose(() => withKindChanged(current, point.id, kind, framed))}>{texts.changeTo[kind]}</button>
            {/each}
            {#if point.kind !== 'anchor'}
              {@const kind = point.kind}
              <button onclick={() => startMode({ name: 'choosingLine', pointId: point.id, kind })}>{texts.moveToLine}</button>
            {:else if !isOnLine}
              <button onclick={() => choose(() => withTopRopeLine(current, point.id))}>{texts.topRope}</button>
            {/if}
            <button onclick={() => choose(() => withPointDeleted(current, point.id, framed))}>{texts.remove}</button>
          {:else if target.about === 'setAside'}
            <button onclick={() => choose(() => withSetAsideKept(current, target.box, framed))}>{texts.keep}</button>
          {:else if target.about === 'disc'}
            {@const line = lineById(current, target.lineId)!}
            {#if target.isJustMoved}
              <button onclick={() => choose(() => withDiscsAligned(current, line.id, discs, framed))}>{texts.alignDiscs}</button>
            {:else}
              <button onclick={() => (draft = { field: 'number', lineId: line.id, value: line.number })}>{texts.changeNumber}</button>
              {#if line.discPlace !== null}
                <button onclick={() => choose(() => withDiscPlace(current, line.id, null))}>{texts.resetDisc}</button>
                <button onclick={() => choose(() => withDiscsAligned(current, line.id, discs, framed))}>{texts.alignDiscs}</button>
              {/if}
              <button title={texts.removeLineTitle} onclick={() => choose(() => withLineDeleted(current, line.id))}>{texts.removeLine}</button>
            {/if}
          {:else}
            {#each WALL_POINT_KINDS as kind (kind)}
              <button onclick={() => addOnSegment(target, kind)}>{texts.addHere[kind]} ({texts.keys[kind].toUpperCase()})</button>
            {/each}
            {#if target.pathIndex === 0}
              <button onclick={() => choose(() => withLineCut(current, target.lineId, target))}>{texts.cutHere}</button>
            {:else}
              <button onclick={() => choose(() => withPathDeleted(current, target.lineId, target.pathIndex, framed))}>{texts.removePath}</button>
            {/if}
            <!-- A line without disc, up to no anchor yet, has no menu of its disc: its trait offers what it would. -->
            {#if !discs.has(target.lineId)}
              <button title={texts.removeLineTitle} onclick={() => choose(() => withLineDeleted(current, target.lineId))}>{texts.removeLine}</button>
            {/if}
          {/if}
          {#if draft === null}
            {@const commented = commentedOf(target)}
            {#each menuSuspects as suspect (suspect)}
              <button onclick={() => dismiss(suspect)}>{texts.dismissSuspect(suspectText(suspect))}</button>
            {/each}
            {#if commented !== null}
              {@const comment = commentOn(commented)}
              {#if comment !== null}
                <p class="comment">{comment}</p>
              {/if}
              <button onclick={() => (draft = { field: 'comment', on: commented, text: comment ?? '' })}>{comment === null ? texts.addComment : texts.editComment}</button>
            {/if}
          {/if}
          <button onclick={closeMenu}>{texts.close}</button>
        </PlanMenu>
      {/key}
    {/if}
  {/snippet}
</WallView>

<style>
  .question {
    max-width: 22rem;
    margin: 0.3rem 0.8rem;
  }

  /* The comment written on a point or a disc, in its menu, whole. */
  .comment {
    max-width: 22rem;
    margin: 0.3rem 0.8rem;
    font-style: italic;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  .banner {
    position: absolute;
    top: 0.5rem;
    left: 50%;
    max-width: 90%;
    margin: 0;
    padding: 0.4rem 0.8rem;
    border-radius: 6px;
    background: rgba(0, 0, 0, 0.75);
    color: white;
    transform: translateX(-50%);
    pointer-events: none;
  }

  form {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  label {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.3rem 0.8rem;
  }

  input {
    width: 5em;
    font: inherit;
  }

  .comment-field {
    width: 20em;
  }

  /* Its text changes with the reading of the detection and the place shown, its place does not. */
  .status {
    flex: 1 0 22em;
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    text-align: right;
    color: #555;
  }
  /* The colour of the failures shown by the application. */
  .status.failed {
    color: #8a1c14;
  }
</style>
