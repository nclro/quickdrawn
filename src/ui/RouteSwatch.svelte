<script lang="ts">
  /** A small square of the colour of a route; cut in two for a two-coloured route, as on the site. */
  let { colours }: { colours: string[] } = $props();

  const background = $derived(colours.length === 1 ? colours[0] : `linear-gradient(90deg, ${colours[0]} 50%, ${colours[1]} 50%)`);
</script>

<span class="swatch" style:background aria-hidden="true"></span>

<style>
  .swatch {
    display: inline-block;
    flex: none;
    width: 0.9em;
    height: 0.9em;
    border: 1px solid rgba(0, 0, 0, 0.5);
    border-radius: 2px;
  }
</style>
