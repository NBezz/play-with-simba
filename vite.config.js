import {resolve} from 'node:path';
import {nativeBuild, outputDir} from './scripts/build-target.mjs';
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
// Training by theme is one generated file too (src/theme-puzzles.js: every puzzle once, and per theme the places of its
// puzzles). The build serves each theme as its own part (virtual:theme-<name>) and a small index of how many each has.
export const THEME_NAMES = ['mateIn1', 'mateIn2', 'backRankMate', 'smotheredMate', 'hangingPiece', 'fork', 'pin', 'skewer', 'discoveredAttack', 'doubleCheck', 'deflection', 'attraction', 'sacrifice', 'trappedPiece', 'capturingDefender', 'promotion', 'pawnEndgame', 'rookEndgame'];
const themeParts = () => {
  const data = () => { const text = readFileSync(resolve(import.meta.dirname, 'src/theme-puzzles.js'), 'utf8');
    const a = text.indexOf('export const PUZ = ') + 19, b = text.indexOf('export const THEMES = ');
    return {puz: JSON.parse(text.slice(a, text.lastIndexOf(']', b) + 1)), themes: JSON.parse(text.slice(b + 22, text.lastIndexOf('}') + 1))}; };
  return {
    name: 'theme-parts',
    resolveId(id) { return /^virtual:theme-[A-Za-z0-9]+$/.test(id) ? '\0' + id.slice(8) + '.js' : null; },
    load(id) {
      const m = /^\0theme-([A-Za-z0-9]+)\.js$/.exec(id); if (!m) return null;
      this.addWatchFile(resolve(import.meta.dirname, 'src/theme-puzzles.js'));
      const d = data();
      if (m[1] === 'index') return 'export const COUNTS = ' + JSON.stringify(Object.fromEntries(Object.entries(d.themes).map(([k, v]) => [k, v.length]))) + ';';
      if (!d.themes[m[1]]) throw new Error('no such theme: ' + m[1]);
      return 'export const LIST = ' + JSON.stringify(d.themes[m[1]].map(i => d.puz[i])) + ';';
    }
  };
};
export default {
  // the real-device check (test/real_devices.py) reaches the local preview from iPhones as bs-local.com
  preview: {allowedHosts: ['bs-local.com']},
  plugins: [dailyBands(), themeParts(), {
    name: 'simba-output',
    apply: 'build',
    configResolved(config) {
      if (resolve(config.root, config.build.outDir) !== resolve(outputDir))
        throw new Error('Wrong Simba output directory for this edition. Use npm run build or npm run build:mobile.');
    }
  }],
  publicDir: false,
  // Browser builds have neither the extra game nor the app's artwork in the module graph.
  define: {__SIMBA_NATIVE__: JSON.stringify(nativeBuild)},
  resolve: {alias: nativeBuild ? [] : [
    {find: /^\.\/mobile-edition\.js$/, replacement: resolve(import.meta.dirname, 'src/web-edition.js')},
    {find: /^\.\/echo188\.js$/, replacement: resolve(import.meta.dirname, 'src/web-arcade.js')},
    {find: /^\.\/star-knight\.js$/, replacement: resolve(import.meta.dirname, 'src/web-arcade.js')}
  ]},
  build: {
    assetsInlineLimit: file => (file.endsWith('.mp3') ? false : undefined),
    outDir: outputDir, emptyOutDir: true, assetsDir: 'play-with-simba', target: 'es2020', modulePreload: {polyfill: false},
    rollupOptions: {
      input: Object.fromEntries(pages.map(p => [p, resolve(import.meta.dirname, p + '.html')])),
      output: {
        // The lazy arcade and progress transfer share this parser. Keep it out of the localized page entry.
        ...(nativeBuild ? {manualChunks(id) { if (id.endsWith('/feat/galaxy189-store.js')) return 'galaxy-store'; }} : {}),
        entryFileNames: 'play-with-simba/[name].js', chunkFileNames: c => 'play-with-simba/' + c.name.replace(/^_+/, '') + '.js' /* no leading underscore: some hosts skip such files */, assetFileNames: 'play-with-simba/[name][extname]'}
    }
  },
  worker: {format: 'es', rollupOptions: {output: {entryFileNames: 'play-with-simba/[name].js'}}}
};
