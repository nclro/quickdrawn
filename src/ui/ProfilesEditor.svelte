<script lang="ts">
  import type { Framing } from '../engine/framing/framing';
  import { best, distance, rectangleAround, type Point, type Size } from '../engine/geometry';
  import { measuresWithDiscs } from '../engine/lines/discs';
  import { EMPTY_WALL, endsAtAnchor, mainPath, type FramedImage, type Wall } from '../engine/lines/wall';
  import type { WallImage } from '../engine/open/wallImage';
  import { stretchesBetween, stretchesOfLine, stretchesReachable, stretchOfPlace, type LinePlace } from '../engine/profiles/alongLine';
  import { panelAt, panelsOfStretches, type PanelMap } from '../engine/profiles/panels';
  import { byAngle, chosenProfiles, newProfileAngle, withProfileAdded, withProfileChosen, type WallProfiles } from '../engine/profiles/profiles';
  import { stretchesOf } from '../engine/profiles/stretches';
  import { translation } from '../i18n/translation.svelte';
  import { markedSquare } from './canvasDrawing';
  import ColourSwatch from './ColourSwatch.svelte';
  import CommentTip from './CommentTip.svelte';
  import PlanMenu from './PlanMenu.svelte';
  import ProfileListEditor from './ProfileListEditor.svelte';
  import { drawProfilesScene, HIT_DISTANCE, lineAt, nearestStretch, panelMask, profilesSceneOf, stretchWithin } from './profilesScene';
  import type { ProjectPanels } from './projectPanels';
  import type { ProjectProfiles } from './projectProfiles.svelte';
  import UndoButtons from './UndoButtons.svelte';
  import type { UndoHistory } from './undoHistory.svelte';
  import { INITIAL_VIEW, toImage, toScreen, type View } from './viewTransform';
  import WallView from './WallView.svelte';

  let {
    wallImage,
    picture,
    framing,
    wall,
    panels,
    profiles,
    history,
  }: {
    wallImage: WallImage;
    /** The wall image decoded, once for the project. */
    picture: Promise<ImageBitmap>;
    framing: Framing;
    /** The lines traced and corrected at the step before; null when they never were. */
    wall: Wall | null;
    /** Kept with the project: the panels are found once. */
    panels: ProjectPanels;
    /** Kept with the project. */
    profiles: ProjectProfiles;
    history: UndoHistory<WallProfiles>;
  } = $props();

  /** A line shown by the button of those without a profile has this many spacings around its stretches. */
  const SHOWN_MARGIN_SPACINGS = 2;
  /** The profiles of the menu are chosen with the keys 1 to 9, in their order. */
  const KEYED_PROFILES = 9;

  /**
   * What the menu gives a profile to, and where it was clicked, in the upright image: a whole line,
   * from its disc or an anchor; a line from a place along it, as far as the pointer goes; or the
   * stretches of a panel selected.
   */
  type MenuTarget =
    | { mode: 'line'; lineId: number; at: Point }
    | { mode: 'along'; lineId: number; place: LinePlace; at: Point }
    | { mode: 'panel'; panel: number; at: Point };
  /** A profile given along a line, from a place of it as far as the pointer goes, until a click. */
  type Stroke = { lineId: number; place: LinePlace; profileId: number };

  let wallView: WallView;
  let view: View = $state.raw(INITIAL_VIEW);
  let pointer = $state.raw<Point | null>(null);
  let panelMap = $state.raw<PanelMap | null>(null);
  let findingFailure = $state<string | null>(null);
  let menu = $state.raw<MenuTarget | null>(null);
  let stroke = $state.raw<Stroke | null>(null);
  /** The panel clicked away from the lines: a click on one of its stretches chooses the profile of them all. */
  let selectedPanel = $state<number | null>(null);
  /** The line shown last: the button of those without a profile goes on to the next one. */
  let shownLineId = $state<number | null>(null);
  let isListOpen = $state(false);
  /** The profile added last: its label is selected in the list, to be typed over at once. */
  let addedProfileId = $state<number | null>(null);

  const framed: FramedImage = $derived({ image: { width: wallImage.width, height: wallImage.height }, framing: $state.snapshot(framing) });
  const current = $derived(wall ?? EMPTY_WALL);
  const { upright, spacing, discs } = $derived(measuresWithDiscs(current, framed));
  const stretches = $derived(stretchesOf(current, upright));
  const stretchByKey = $derived(new Map(stretches.map((stretch) => [stretch.key, stretch])));
  const existingKeys = $derived(new Set(stretchByKey.keys()));
  const lineById = $derived(new Map(current.lines.map((line) => [line.id, line])));
  /** The stretches of each line, along all its paths: those it shares with another line too. */
  const keysOfLine = $derived(new Map(current.lines.map((line) => [line.id, stretchesOfLine(line, existingKeys)])));
  /** Until the panels are found, or if they cannot be, each stretch is on none. */
  const panelOf = $derived(
    panelMap === null || spacing === null ? new Map(stretches.map(({ key }) => [key, null])) : panelsOfStretches(panelMap, stretches, spacing),
  );
  const keysOfPanel = $derived.by(() => {
    const byPanel = new Map<number, string[]>();
    for (const [key, panel] of panelOf) if (panel !== null) byPanel.set(panel, [...(byPanel.get(panel) ?? []), key]);
    return byPanel;
  });
  /** The anchors at the tops of the paths, in the upright image, each once. */
  const anchors = $derived.by(() => {
    const tops = new Set(current.lines.flatMap(({ paths }) => paths.filter((path) => endsAtAnchor(path, upright)).map((path) => path.at(-1)!)));
    return [...tops].map((pointId) => {
      const { at, size } = upright.get(pointId)!;
      return { box: rectangleAround({ centre: at, size }), pointId };
    });
  });
  /**
   * The discs, in the upright image, each hanging from the first point of its line: the view only
   * puts them on the screen. A top rope up to its anchor alone has no stretch to give a profile to.
   */
  const discList = $derived(
    current.lines.flatMap((line) => {
      const centre = discs.get(line.id);
      if (centre === undefined) return [];
      const bottom = upright.get(mainPath(line)[0]!)!.at;
      return [{ centre, number: line.number, lineId: line.id, bottom, hasStretches: keysOfLine.get(line.id)!.length > 0, comment: line.comment }];
    }),
  );
  const chosen = $derived(chosenProfiles(profiles.current));
  const menuProfiles = $derived(byAngle(profiles.current.list));
  const strokedLine = $derived(stroke === null ? undefined : lineById.get(stroke.lineId));
  /** The stretches a stroke can reach from its place: those of the paths of its line through it. */
  const reachableKeys = $derived(
    stroke === null || strokedLine === undefined ? new Set<string>() : new Set(stretchesReachable(strokedLine, existingKeys, stroke.place)),
  );
  /**
   * The stretch the stroke goes to: that of its line nearest to the pointer, or that of its place.
   * A text, the same until the pointer goes over another stretch: what follows from it is not made
   * again, nor the wall drawn again, at each move of the pointer.
   */
  const reachedKey = $derived.by(() => {
    if (stroke === null || strokedLine === undefined) return null;
    const nearest = pointer === null ? null : nearestStretch(stretches, toImage(view, pointer), reachableKeys);
    return nearest ?? stretchOfPlace(strokedLine, existingKeys, stroke.place);
  });
  /** The stretches the stroke goes over now: from its place to the stretch reached. */
  const strokeKeys = $derived(
    stroke === null || strokedLine === undefined || reachedKey === null ? [] : stretchesBetween(strokedLine, existingKeys, stroke.place, reachedKey),
  );
  /** The profiles drawn: those chosen, with the stroke going on laid over them. */
  const drawn = $derived.by(() => {
    const over = new Map(chosen);
    if (stroke !== null) for (const key of strokeKeys) over.set(key, stroke.profileId);
    return over;
  });
  /** The lines with a stretch without a profile, by their numbers. */
  const linesToSet = $derived(
    current.lines
      .map((line) => ({ lineId: line.id, number: line.number, keys: keysOfLine.get(line.id) ?? [] }))
      .filter(({ keys }) => keys.some((key) => !chosen.has(key)))
      .sort((first, second) => first.number - second.number),
  );
  const stretchesToSet = $derived(stretches.filter(({ key }) => !chosen.has(key)).length);
  /**
   * The profile the menu shows as there: along a line, that of the stretch of the place clicked;
   * for a whole line or a panel, that of all their stretches, if they have the same.
   */
  const menuProfileId = $derived.by(() => {
    if (menu === null) return null;
    if (menu.mode === 'along') {
      const key = stretchOfPlace(lineById.get(menu.lineId)!, existingKeys, menu.place);
      return key === null ? null : (chosen.get(key) ?? null);
    }
    const keys = menu.mode === 'line' ? keysOfLine.get(menu.lineId) : keysOfPanel.get(menu.panel);
    const ids = new Set((keys ?? []).map((key) => chosen.get(key)));
    const [only] = ids;
    return ids.size === 1 && only !== undefined ? only : null;
  });
  const panelTint = $derived(panelMap === null || selectedPanel === null ? null : panelMask(panelMap, selectedPanel));
  /** A panel selected shows its stretches; a menu or a stroke along a line, those of the line. */
  const highlighted = $derived.by(() => {
    if (selectedPanel !== null) return { keys: new Set(keysOfPanel.get(selectedPanel) ?? []), panel: panelTint };
    const lineId = stroke?.lineId ?? (menu === null || menu.mode === 'panel' ? undefined : menu.lineId);
    return lineId === undefined ? null : { keys: new Set(keysOfLine.get(lineId) ?? []), panel: null };
  });
  const pointComments = $derived(new Map(current.points.flatMap(({ id, comment }): [number, string][] => (comment === null ? [] : [[id, comment]]))));
  const scene = $derived(profilesSceneOf(stretches, drawn, profiles.current.list, anchors, discList, pointComments, view, highlighted));
  const statusText = $derived.by(() => {
    const texts = translation.texts.profiles;
    if (current.lines.length === 0) return texts.noLines;
    if (stroke !== null) return texts.strokeHint;
    if (selectedPanel !== null) return texts.panelSelected(keysOfPanel.get(selectedPanel)?.length ?? 0);
    if (findingFailure !== null) return texts.findFailed(findingFailure);
    if (panelMap === null) return texts.finding;
    const panelOfEach = [...panelOf.values()];
    const found = new Set(panelOfEach.filter((panel) => panel !== null));
    return texts.status(stretches.length, found.size, panelOfEach.filter((panel) => panel === null).length);
  });
  const toolCursor = $derived(stroke !== null ? 'crosshair' : pointer !== null && lineAt(scene, pointer) !== null ? 'pointer' : 'grab');

  // The panels are found once for each framing, and kept with the project.
  $effect(() => {
    let isCurrent = true;
    findingFailure = null;
    panels.of($state.snapshot(framing)).then(
      (found) => {
        if (isCurrent) panelMap = found;
      },
      (error: unknown) => {
        if (!isCurrent) return;
        console.error(error);
        findingFailure = String(error);
      },
    );
    return () => {
      isCurrent = false;
    };
  });

  /** The profiles now, kept as they are in the history: they are never changed, only replaced. */
  function currentProfiles(): WallProfiles {
    return profiles.current;
  }

  /** Takes new profiles, if they are new, and keeps those before to undo. A stroke with a profile removed is given up: it has nothing to give. */
  function change(next: WallProfiles) {
    if (next === profiles.current) return;
    history.record(currentProfiles);
    profiles.current = next;
    const strokeProfileId = stroke?.profileId;
    if (strokeProfileId !== undefined && !next.list.some(({ id }) => id === strokeProfileId)) stroke = null;
  }

  /** Profiles undone or done again: what was going on with those of now is given up. */
  function restore(previous: WallProfiles) {
    profiles.current = previous;
    stroke = null;
    menu = null;
  }

  /** Gives a profile to stretches, by their keys. */
  function give(keys: string[], profileId: number) {
    change(withProfileChosen(profiles.current, keys.map((key) => stretchByKey.get(key)!), profileId));
  }

  /** A profile chosen in the menu goes to a whole line, or to the stretches of a panel, or starts a stroke along a line from the place clicked. */
  function choose(profileId: number) {
    if (menu === null) return;
    const target = menu;
    menu = null;
    if (target.mode === 'line') give(keysOfLine.get(target.lineId) ?? [], profileId);
    else if (target.mode === 'along') stroke = { lineId: target.lineId, place: target.place, profileId };
    else {
      give(keysOfPanel.get(target.panel) ?? [], profileId);
      selectedPanel = null;
    }
  }

  /** Gives the profile of the stroke to the stretches it goes over. */
  function finishStroke() {
    if (stroke === null) return;
    give(strokeKeys, stroke.profileId);
    stroke = null;
  }

  /**
   * A profile added as the wall needs it, from the menu or from the list: the list opens, its label
   * selected to be typed over. From the menu, the menu stays open, to give it at once to what was clicked.
   */
  function addProfile() {
    const added = withProfileAdded(profiles.current, translation.texts.profiles.list.newLabel, newProfileAngle(profiles.current.list));
    change(added);
    // A profile is added last in the list.
    addedProfileId = added.list.at(-1)!.id;
    isListOpen = true;
  }

  function toggleList() {
    if (isListOpen) closeList();
    else isListOpen = true;
  }

  /** The list closed, the label of the profile added last is no longer to be typed: open again, the list selects none. */
  function closeList() {
    isListOpen = false;
    addedProfileId = null;
  }

  /**
   * A click ends a stroke. Else, on a disc or an anchor, it opens the menu of the whole line; on a
   * point or a stretch, that of a stroke from there; on a stretch of the panel selected, that of the
   * panel. Away from the lines, it closes what is open, or else selects the panel there, or lets
   * it go if it was selected.
   */
  function click(place: Point) {
    if (stroke !== null) {
      finishStroke();
      return;
    }
    const wasOpen = menu !== null;
    menu = null;
    const at = toImage(view, place);
    const clicked = lineAt(scene, place);
    const onPanel = selectedPanel === null ? null : stretchWithin(scene, place, new Set(keysOfPanel.get(selectedPanel)));
    if (selectedPanel !== null && onPanel !== null && clicked?.kind !== 'line') {
      menu = { mode: 'panel', panel: selectedPanel, at };
      return;
    }
    const wasSelected = selectedPanel;
    selectedPanel = null;
    if (clicked !== null) {
      menu = clicked.kind === 'line' ? { mode: 'line', lineId: clicked.lineId, at } : { mode: 'along', lineId: clicked.lineId, place: clicked.place, at };
      shownLineId = clicked.lineId;
    } else if (!wasOpen) {
      // A second click on the panel selected lets it go, as Escape does.
      const panel = panelWithStretchesAt(at);
      selectedPanel = panel === wasSelected ? null : panel;
    }
  }

  /** The panel at a place of the upright image, if it has stretches to give a profile to. */
  function panelWithStretchesAt(at: Point): number | null {
    const panel = panelMap === null || spacing === null ? null : panelAt(panelMap, at, spacing);
    return panel !== null && keysOfPanel.has(panel) ? panel : null;
  }

  /** Shows the line without a profile after the one shown, or the first, with the menu of the whole line open on the stretch nearest its middle. */
  function showNextToSet() {
    if (linesToSet.length === 0 || spacing === null) return;
    const shownIndex = linesToSet.findIndex(({ lineId }) => lineId === shownLineId);
    const next = linesToSet[(shownIndex + 1) % linesToSet.length]!;
    const middles = next.keys.map((key) => {
      const { from, to } = stretchByKey.get(key)!;
      return { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
    });
    const { centre, side } = squareAround(middles);
    wallView.showAround(centre, side + 2 * SHOWN_MARGIN_SPACINGS * spacing);
    const nearest = best(middles, (middle) => distance(middle, centre))!.candidate;
    shownLineId = next.lineId;
    stroke = null;
    selectedPanel = null;
    menu = { mode: 'line', lineId: next.lineId, at: nearest };
  }

  function captionOf(target: MenuTarget): string {
    const texts = translation.texts.profiles;
    if (target.mode === 'panel') {
      const keys = keysOfPanel.get(target.panel) ?? [];
      return texts.panelCaption(keys.length, keys.filter((key) => chosen.has(key)).length);
    }
    const number = lineById.get(target.lineId)!.number;
    return target.mode === 'line' ? texts.lineCaption(number, keysOfLine.get(target.lineId)?.length ?? 0) : texts.alongCaption(number);
  }

  /** The middle of places, and the side of the smallest square around them. */
  function squareAround(places: Point[]): { centre: Point; side: number } {
    const xs = places.map(({ x }) => x);
    const ys = places.map(({ y }) => y);
    const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    return { centre: { x: (left + right) / 2, y: (top + bottom) / 2 }, side: Math.max(right - left, bottom - top) };
  }

  /**
   * Escape gives up what goes on: the stroke, the menu, the panel selected, or else
   * the list of the profiles; Enter ends a stroke; a figure chooses the profile it stands for, from
   * the menu. A field keeps them all.
   */
  function handleKeyDown(event: KeyboardEvent) {
    if (event.target instanceof HTMLInputElement || event.ctrlKey || event.metaKey || event.altKey) return;
    const figure = figureOf(event.code);
    const keyed = figure === null ? undefined : menuProfiles.slice(0, KEYED_PROFILES)[figure - 1];
    if (event.key === 'Escape' && stroke !== null) stroke = null;
    else if (event.key === 'Escape' && menu !== null) menu = null;
    else if (event.key === 'Escape' && selectedPanel !== null) selectedPanel = null;
    else if (event.key === 'Escape' && isListOpen) closeList();
    else if (event.key === 'Enter' && stroke !== null) finishStroke();
    else if (menu !== null && keyed !== undefined) choose(keyed.id);
    else return;
    event.preventDefault();
  }

  /**
   * The figure of a key of the row of figures or of the keypad, from 1 to 9, by its place: on an
   * AZERTY keyboard, the row gives & é " … without Shift.
   */
  function figureOf(code: string): number | null {
    const figure = /^(?:Digit|Numpad)([1-9])$/.exec(code)?.[1];
    return figure === undefined ? null : Number(figure);
  }

  // Made anew whenever what it draws changes: the view paints it at its next frame.
  const drawOverlay = $derived.by(() => {
    const drawnScene = scene;
    const markedAt = menu?.at ?? null;
    const marked = markedAt === null ? null : toScreen(view, markedAt);
    return (context: CanvasRenderingContext2D) => drawProfilesScene(context, drawnScene, marked);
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
  onToolPress={() => false}
  onToolDrag={() => undefined}
  onToolRelease={() => undefined}
  onClick={click}
>
  {#snippet toolbar()}
    {@const texts = translation.texts.profiles}
    <UndoButtons {history} current={currentProfiles} onRestore={restore} />
    <button onclick={() => wallView.fitToWindow()}>{texts.fitToWindow}</button>
    <button disabled={linesToSet.length === 0} title={texts.nextToSetTitle} onclick={showNextToSet}>{texts.nextToSet(stretchesToSet)}</button>
    <button aria-expanded={isListOpen} title={texts.editListTitle} onclick={toggleList}>{texts.editList}</button>
    <ul class="legend">
      {#each menuProfiles as profile (profile.id)}
        <li><ColourSwatch angle={profile.angle} /> {profile.label}</li>
      {/each}
    </ul>
    <span
      class="status"
      class:failed={findingFailure !== null && stroke === null && selectedPanel === null}
      class:said={stroke !== null || selectedPanel !== null}
      role="status"
      title={statusText}>{statusText}</span>
  {/snippet}

  {#snippet overImage(canvasSize: Size)}
    {@const texts = translation.texts.profiles}
    <CommentTip marks={scene.comments} reach={HIT_DISTANCE} pointer={menu === null && stroke === null ? pointer : null} {canvasSize} />
    {#if menu !== null}
      {@const target = menu}
      {#key target}
        <PlanMenu label={texts.menu} about={markedSquare(toScreen(view, target.at))} {canvasSize}>
          <p class="caption">{captionOf(target)}</p>
          {#each menuProfiles as profile, index (profile.id)}
            <button class="profile" aria-pressed={menuProfileId === profile.id} onclick={() => choose(profile.id)}>
              <ColourSwatch angle={profile.angle} />
              {texts.profileName(profile.label, profile.angle)}
              {#if index < KEYED_PROFILES}<kbd>{index + 1}</kbd>{/if}
            </button>
          {/each}
          <button title={texts.newProfileTitle} onclick={addProfile}>{texts.newProfile}</button>
          <button onclick={() => (menu = null)}>{texts.close}</button>
        </PlanMenu>
      {/key}
    {/if}
    {#if isListOpen}
      <ProfileListEditor profiles={profiles.current} addedId={addedProfileId} onChange={change} onAdd={addProfile} onClose={closeList} />
    {/if}
  {/snippet}
</WallView>

<style>
  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 0.75rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .legend li {
    display: flex;
    align-items: center;
    gap: 0.3rem;
  }

  .caption {
    max-width: 18rem;
    margin: 0;
    padding: 0.3rem 0.8rem;
    color: #555;
    font-size: 0.9rem;
  }

  .profile {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  /* The profile the stretch has now. */
  .profile[aria-pressed='true'] {
    font-weight: bold;
  }

  kbd {
    margin-left: auto;
    padding-left: 1rem;
    color: #777;
    font: inherit;
  }

  /* Its text changes as the panels are found, its place does not. */
  .status {
    flex: 1 0 14em;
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
  /* What answers the last action, darker than the counts it stands for a while. */
  .status.said {
    color: inherit;
  }
</style>
