import { defineConfig } from 'vite';

export default defineConfig({
  // Относительный base: сайт одинаково работает и в корне домена,
  // и в подпапке вида username.github.io/repo/ на GitHub Pages.
  base: './',
  build: {
    chunkSizeWarningLimit: 1200,
  },
});
