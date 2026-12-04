import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [svelte()],
  // Like every folder kept out of git, its name starts with "_".
  build: { outDir: '_dist' },
});
