<script lang="ts">
  import type { WallImage } from '../engine/open/wallImage';
  import { translation } from '../i18n/translation.svelte';

  let { wallImage }: { wallImage: WallImage } = $props();

  let imageUrl = $state('');

  $effect(() => {
    const url = URL.createObjectURL(wallImage.blob);
    imageUrl = url;
    return () => URL.revokeObjectURL(url);
  });

  const sourceText = $derived(
    wallImage.source.pdfPageNumber === null
      ? translation.texts.wallImage.fromFile(wallImage.source.fileName)
      : translation.texts.wallImage.fromPdfPage(wallImage.source.fileName, wallImage.source.pdfPageNumber),
  );
</script>

<figure>
  <img src={imageUrl} alt={sourceText} />
  <figcaption>{sourceText} — {translation.texts.wallImage.size(wallImage.width, wallImage.height)}</figcaption>
</figure>

<style>
  figure {
    display: flex;
    flex-direction: column;
    height: 100%;
    margin: 0;
  }

  img {
    flex: 1;
    min-height: 0;
    object-fit: contain;
  }

  figcaption {
    padding-top: 0.5rem;
    color: #555;
    text-align: center;
  }
</style>
