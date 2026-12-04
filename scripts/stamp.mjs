// Adds ?v=<content hash> to the game's script and style links in the four pages.
import {readFileSync, writeFileSync, readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const dir = new URL('../dist/', import.meta.url);
const hash = f => createHash('sha256').update(readFileSync(new URL(f, dir))).digest('hex').slice(0, 10);
// the engine file is named inside app.js
const appFile = new URL('play-with-simba/app.js', dir);
writeFileSync(appFile, readFileSync(appFile, 'utf8').replace(/bot\.worker\.js(\?v=\w+)?/g, 'bot.worker.js?v=' + hash('play-with-simba/bot.worker.js')));
for (const page of readdirSync(dir).filter(f => f.endsWith('.html'))) {
  let html = readFileSync(new URL(page, dir), 'utf8');
  html = html.replace(/(\/play-with-simba\/(app\.(?:js|css)))(?:\?v=\w+)?/g, (_, path, file) => `${path}?v=${hash('play-with-simba/' + file)}`);
  writeFileSync(new URL(page, dir), html);
}
console.log('stamped');
