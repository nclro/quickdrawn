<script lang="ts">
  import { colourOfAngle } from './profilesScene';

  /** A dot of the colour a profile is drawn in, beside its label: that of its angle. */
  let { angle }: { angle: number } = $props();
</script>

<span style:background={colourOfAngle(angle)}></span>

<style>
  span {
    display: inline-block;
    flex: none;
    width: 0.9rem;
    height: 0.9rem;
    border-radius: 50%;
    vertical-align: middle;
  }
</style>
