<script lang="ts">
  import type { Point, Size } from '../engine/geometry';
  import { commentMarkAt, markArea, type CommentMark } from './commentMarks';
  import { placeBeside } from './placeBeside';

  /** The text of the comment the pointer is over, above its point or disc: its first lines only. */
  let {
    marks,
    reach,
    pointer,
    canvasSize,
  }: {
    marks: CommentMark[];
    /** How far from a point or a disc the pointer still is over it: as far as a click of the step reaches. */
    reach: number;
    /** Null while something else is under way, such as a menu: no comment is shown then. */
    pointer: Point | null;
    canvasSize: Size;
  } = $props();

  let width = $state(0);
  let height = $state(0);

  const mark = $derived(pointer === null ? null : commentMarkAt(marks, pointer, reach));
</script>

{#if mark !== null}
  {@const place = placeBeside(markArea(mark), { width, height }, canvasSize, 'above')}
  <p class="comment-tip" style:left="{place.x}px" style:top="{place.y}px" bind:offsetWidth={width} bind:offsetHeight={height}>{mark.text}</p>
{/if}

<style>
  .comment-tip {
    position: absolute;
    display: -webkit-box;
    max-width: 20rem;
    margin: 0;
    padding: 0.3rem 0.6rem;
    overflow: hidden;
    border-radius: 6px;
    background: rgba(0, 0, 0, 0.75);
    color: white;
    overflow-wrap: anywhere;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    pointer-events: none;
  }
</style>
