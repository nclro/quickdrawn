import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [svelte({ configFile: false })],
  // pdf.js loads its decoders for JPEG 2000 and JBIG2 images, frequent in scanned plans, by URL and
  // under their own names: Vite serves this folder as it is, and copies it into the built site.
  publicDir: 'node_modules/pdfjs-dist/wasm',
  // Like every folder kept out of git, its name starts with "_".
  build: { outDir: '_dist' },
  test: {
    // The tests run under Node, where pdf.js asks for its "legacy" build.
    alias: [{ find: /^pdfjs-dist$/, replacement: 'pdfjs-dist/legacy/build/pdf.mjs' }],
  },
});
