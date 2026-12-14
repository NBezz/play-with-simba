// Version marks: adds ?v=<content hash> to every link to a game file, so a browser never keeps an old copy
// after an update. File names stay stable (play-with-simba/app.js …), the same way the rest of the site
// versions its files.
//  1. inside app.js, app.css and the worker: pictures, sounds, fonts, the engine worker, and the parts
//     loaded on demand (import("./daily-puzzles.js") …); those parts import nothing back, so a mark cannot
//     load a module twice;
//  2. then in the four pages: app.js and app.css with their final hashes, and any other game file.
import {outputURL} from './build-target.mjs';
import {readFileSync, writeFileSync, readdirSync, existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
const dir = outputURL;
const game = new URL('play-with-simba/', dir);
const hash = f => createHash('sha256').update(readFileSync(new URL(f, game))).digest('hex').slice(0, 10);
const has = f => existsSync(new URL(f, game));
const absolute = s => s.replace(/(\/play-with-simba\/)([\w.-]+\.(?:webp|png|jpg|svg|mp3|woff2?|js|css|wasm))(?:\?v=\w+)?/g,
  (m, base, f) => (has(f) ? `${base}${f}?v=${hash(f)}` : m));
const lazy = s => s.replace(/import\("\.\/([\w.-]+\.js)(?:\?v=\w+)?"\)/g, (m, f) => (has(f) ? `import("./${f}?v=${hash(f)}")` : m))
  .replace(/bot\.worker\.js(\?v=\w+)?/g, () => 'bot.worker.js?v=' + hash('bot.worker.js'));
// the parts loaded on demand (learn.js, coach.js …) may load parts themselves: mark those links first, so that the
// marks on the parts in the page script are hashes of their final text
for (const f of readdirSync(game).filter(f => f.endsWith('.js') && !/^app(-\w\w)?\.js$/.test(f) && f !== 'bot.worker.js')) {
  const u = new URL(f, game), src = readFileSync(u, 'utf8'), out = lazy(absolute(src));
  // a part must never import the page script (it would load a second copy of the game under another address)
  if (/\bfrom\s*["']\.\/app/.test(src) || /\bimport\s*["']\.\/app/.test(src)) throw new Error(f + ' imports the page script');
  if (out !== src) writeFileSync(u, out);
}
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
