// Version marks: adds ?v=<content hash> to every link to a game file, so a browser never keeps an old copy
// after an update. File names stay stable (play-with-simba/app.js …), the same way the rest of the site
// versions its files.
//  1. inside app.js, app.css and the worker: pictures, sounds, fonts, the engine worker, and the parts
//     loaded on demand (import("./daily-puzzles.js") …); those parts import nothing back, so a mark cannot
//     load a module twice;
//  2. then in the four pages: app.js and app.css with their final hashes, and any other game file.
import {readFileSync, writeFileSync, readdirSync, existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
const dir = new URL('../dist/', import.meta.url);
const game = new URL('play-with-simba/', dir);
const hash = f => createHash('sha256').update(readFileSync(new URL(f, game))).digest('hex').slice(0, 10);
const has = f => existsSync(new URL(f, game));
const absolute = s => s.replace(/(\/play-with-simba\/)([\w.-]+\.(?:webp|png|jpg|svg|mp3|woff2?|js|css|wasm))(?:\?v=\w+)?/g,
  (m, base, f) => (has(f) ? `${base}${f}?v=${hash(f)}` : m));
const lazy = s => s.replace(/import\("\.\/([\w.-]+\.js)(?:\?v=\w+)?"\)/g, (m, f) => (has(f) ? `import("./${f}?v=${hash(f)}")` : m))
  .replace(/bot\.worker\.js(\?v=\w+)?/g, () => 'bot.worker.js?v=' + hash('bot.worker.js'));
// (app-en.js … app-fr.js are the per-language copies written by scripts/split-lang.mjs)
for (const f of ['bot.worker.js', 'app.css', ...readdirSync(game).filter(f => /^app(-\w\w)?\.js$/.test(f))]) {
  const u = new URL(f, game);
  const src = readFileSync(u, 'utf8');
  writeFileSync(u, f.endsWith('.js') && f !== 'bot.worker.js' ? lazy(absolute(src)) : absolute(src));
}
for (const page of readdirSync(dir).filter(f => f.endsWith('.html'))) {
  const u = new URL(page, dir);
  writeFileSync(u, absolute(readFileSync(u, 'utf8')));
}
console.log('stamped');
