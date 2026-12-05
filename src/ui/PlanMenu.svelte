<script lang="ts">
  import type { Snippet } from 'svelte';
  import { clamp, type Rectangle, type Size } from '../engine/geometry';

  /**
   * A menu laid over the image, of what can be done with what it is about: under it, or above it
   * when there is no room below, always inside the canvas.
   */
  let {
    label,
    about,
    canvasSize,
    children,
  }: {
    label: string;
    /** What the menu is about, in pixels of the canvas. */
    about: Rectangle;
    canvasSize: Size;
    children: Snippet;
  } = $props();

  /** Between the menu and what it is about, in screen pixels. */
  const MENU_GAP = 6;

  let width = $state(0);
  let height = $state(0);

  /** The first choice takes the keyboard: Enter chooses it, Tab goes to the next ones. */
  function focusFirst(menu: HTMLElement) {
    menu.querySelector<HTMLElement>('button, input')?.focus();
  }

  const place = $derived.by(() => {
    const below = about.top + about.height + MENU_GAP;
    const top = below + height <= canvasSize.height ? below : about.top - MENU_GAP - height;
    return {
      x: clamp(about.left, 0, Math.max(0, canvasSize.width - width)),
      y: clamp(top, 0, Math.max(0, canvasSize.height - height)),
    };
  });
</script>

<div
  class="menu"
  role="group"
  aria-label={label}
  style:left="{place.x}px"
  style:top="{place.y}px"
  bind:offsetWidth={width}
  bind:offsetHeight={height}
  {@attach focusFirst}
>
  {@render children()}
</div>

<style>
  .menu {
    position: absolute;
    display: flex;
    flex-direction: column;
    padding: 0.25rem;
    border-radius: 6px;
    background: white;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
  }

  .menu :global(button) {
    padding: 0.3rem 0.8rem;
    border: none;
    border-radius: 4px;
    background: none;
    font: inherit;
    text-align: left;
    white-space: nowrap;
    cursor: pointer;
  }

  .menu :global(button:hover),
  .menu :global(button:focus-visible) {
    background: #e3f2fd;
  }

  .menu :global(button:disabled) {
    color: #999;
    cursor: default;
  }
</style>
