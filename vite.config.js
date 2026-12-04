import {resolve} from 'node:path';
const pages = ['play-with-simba', 'ru-play-with-simba', 'he-play-with-simba', 'fr-play-with-simba'];
// Stable file names (play-with-simba/app.js …): scripts/stamp.mjs adds ?v=<content hash> to the page links,
// the same way the rest of the site versions its files.
export default {
  publicDir: false,
  build: {
    assetsInlineLimit: file => (file.endsWith('.mp3') ? false : undefined),
    outDir: 'dist', emptyOutDir: true, assetsDir: 'play-with-simba', target: 'es2020', modulePreload: {polyfill: false},
    rollupOptions: {
      input: Object.fromEntries(pages.map(p => [p, resolve(import.meta.dirname, p + '.html')])),
      output: {entryFileNames: 'play-with-simba/[name].js', chunkFileNames: 'play-with-simba/[name].js', assetFileNames: 'play-with-simba/[name][extname]'}
    }
  },
  worker: {format: 'es', rollupOptions: {output: {entryFileNames: 'play-with-simba/[name].js'}}}
};
