<script lang="ts">
  import type { PdfFile, ReadablePdfPage, UnreadablePdfPage } from '../engine/open/pdf';
  import { translation } from '../i18n/translation.svelte';

  let {
    pdf,
    onImage,
    onWholePage,
  }: {
    pdf: PdfFile;
    onImage: (pageNumber: number, imageIndex: number) => void;
    onWholePage: (pageNumber: number) => void;
  } = $props();

  let pages: ((ReadablePdfPage & { thumbnailUrl: string }) | UnreadablePdfPage)[] = $state([]);

  $effect(() => {
    let isClosed = false;
    const thumbnailUrls: string[] = [];
    pages = [];
    (async () => {
      for await (const summary of pdf.summarisePages()) {
        if (isClosed) break;
        if (summary.isReadable) {
          const thumbnailUrl = URL.createObjectURL(summary.thumbnail);
          thumbnailUrls.push(thumbnailUrl);
          pages.push({ ...summary, thumbnailUrl });
        } else {
          console.error(summary.error);
          pages.push(summary);
        }
      }
    })().catch(console.error);
    return () => {
      isClosed = true;
      thumbnailUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  });
</script>

<h2>{translation.texts.pdf.choosePage(pdf.fileName)}</h2>
{#if pages.length < pdf.pageCount}
  <p class="progress">{translation.texts.pdf.readingPages(pages.length, pdf.pageCount)}</p>
{/if}

<ul>
  {#each pages as page (page.pageNumber)}
    <li>
      {#if page.isReadable}
        <img src={page.thumbnailUrl} alt={translation.texts.pdf.page(page.pageNumber)} />
        <strong>{translation.texts.pdf.page(page.pageNumber)}</strong>
        {#each page.images as image, imageIndex (image.objectId)}
          <button class="main" onclick={() => onImage(page.pageNumber, imageIndex)}>
            {translation.texts.pdf.embeddedImage(image.width, image.height)}
          </button>
        {/each}
        <button onclick={() => onWholePage(page.pageNumber)}>{translation.texts.pdf.wholePage}</button>
      {:else}
        <strong>{translation.texts.pdf.page(page.pageNumber)}</strong>
        <p class="unreadable">{translation.texts.pdf.unreadablePage}</p>
      {/if}
    </li>
  {/each}
</ul>

<style>
  h2 {
    font-size: 1.2rem;
  }

  .progress {
    color: #666;
  }

  ul {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
    gap: 1rem;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    padding: 0.75rem;
    border: 1px solid #ddd;
    border-radius: 0.5rem;
  }

  img {
    width: 100%;
    border: 1px solid #eee;
  }

  .unreadable {
    margin: 0;
    color: #8a1c14;
  }

  button {
    padding: 0.4rem;
    cursor: pointer;
  }

  button.main {
    border: none;
    border-radius: 0.3rem;
    background: #2a6fdb;
    color: white;
  }
</style>
