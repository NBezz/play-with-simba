import {resolve} from 'node:path';
const pages = ['play-with-simba', 'ru-play-with-simba', 'he-play-with-simba', 'fr-play-with-simba'];
// Stable file names (play-with-simba/app.js …): scripts/stamp.mjs adds ?v=<content hash> to the page links,
// the same way the rest of the site versions its files.
// The puzzles of the day are one generated file of 3 000 puzzles (src/daily-puzzles.js, sorted by rating). A player
// needs only those near his rating, so the build serves them as eight parts of 300 rating points each
// (virtual:daily-band-0 … 7); the page loads the one or two parts around the player's rating.
import {readFileSync} from 'node:fs';
export const DAILY_BANDS = 8, bandOf = r => Math.max(0, Math.min(DAILY_BANDS - 1, Math.floor((r - 400) / 300)));
const dailyBands = () => ({
  name: 'daily-bands',
  resolveId(id) { return /^virtual:daily-band-\d$/.test(id) ? '\0daily-band-' + id.slice(-1) + '.js' : null; },
  async load(id) {
    const m = /^\0daily-band-(\d)\.js$/.exec(id); if (!m) return null;
    const file = resolve(import.meta.dirname, 'src/daily-puzzles.js'); this.addWatchFile(file);
    const text = readFileSync(file, 'utf8'), at = text.indexOf('export const DAILY = ') + 21, list = JSON.parse(text.slice(at, text.lastIndexOf(']') + 1));
    return 'export const DAILY = ' + JSON.stringify(list.filter(p => bandOf(p[3]) === +m[1])) + ';';
  }
});
export default {
  plugins: [dailyBands()],
  publicDir: false,
  build: {
    assetsInlineLimit: file => (file.endsWith('.mp3') ? false : undefined),
    outDir: 'dist', emptyOutDir: true, assetsDir: 'play-with-simba', target: 'es2020', modulePreload: {polyfill: false},
    rollupOptions: {
      input: Object.fromEntries(pages.map(p => [p, resolve(import.meta.dirname, p + '.html')])),
      output: {entryFileNames: 'play-with-simba/[name].js', chunkFileNames: c => 'play-with-simba/' + c.name.replace(/^_+/, '') + '.js' /* no leading underscore: some hosts skip such files */, assetFileNames: 'play-with-simba/[name][extname]'}
    }
  },
  worker: {format: 'es', rollupOptions: {output: {entryFileNames: 'play-with-simba/[name].js'}}}
};
