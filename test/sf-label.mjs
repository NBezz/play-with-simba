// Positions from quick, slightly random self-play, each scored by Stockfish (cp from White's side) → data/sf-<k>.txt
// usage: SF=<path to stockfish package> node test/sf-label.mjs <seconds> <k> [nodes]
import {createRequire} from 'module';
import {appendFileSync} from 'fs';
import {Chess} from 'chess.js';
import {Searcher, BOOK_LINES} from '../src/engine.js';
const require = createRequire(import.meta.url);
const seconds = +process.argv[2] || 60, k = +process.argv[3] || 0, nodes = +process.argv[4] || 3000;
const out = new URL(`../data/sf-${k}.txt`, import.meta.url).pathname;
let waiter = null; const buf = [];
const sf = require(process.env.SF || 'stockfish')('lite-single', line => { buf.push(line); pump(); });
function pump() { while (waiter && buf.length) { const l = buf.shift(); waiter.seen(l); if (waiter.re.test(l)) { const w = waiter; waiter = null; w.done(l); } } }
const until = (re, seen = () => {}) => new Promise(done => { waiter = {re, done, seen}; pump(); });
sf.processCommand('uci'); await until(/uciok/); sf.processCommand('isready'); await until(/readyok/);
let seed = (Date.now() ^ (k * 7919 + 13)) & 0x7fffffff; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const lines = BOOK_LINES.map(l => l.split(' ')), end = Date.now() + seconds * 1000;
let n = 0, games = 0, chunk = '';
while (Date.now() < end) {
  const c = new Chess(), line = lines[Math.floor(rnd() * lines.length)];
  for (const u of line.slice(0, 2 + Math.floor(rnd() * 6))) { try { c.move({from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4]}); } catch { break; } }
  for (let j = 0; j < 2 + Math.floor(rnd() * 3) && !c.isGameOver(); j++) { const ms = c.moves(); c.move(ms[Math.floor(rnd() * ms.length)]); }
  const a = new Searcher(); a.timeScale = .004; games++;
  let ply = 0;
  while (!c.isGameOver() && ply++ < 160 && Date.now() < end) {
    let mv;
    if (rnd() < .07) { const ms = c.moves({verbose: true}); mv = ms[Math.floor(rnd() * ms.length)]; mv = c.move(mv); }
    else { const r = a.choose(c.fen(), 'club', [], rnd); mv = c.move({from: r.move.slice(0, 2), to: r.move.slice(2, 4), promotion: r.move[4]}); }
    if (ply % 3 || c.inCheck() || mv.captured || mv.promotion || c.isGameOver()) continue;
    const fen = c.fen(); let cp = null;
    sf.processCommand('position fen ' + fen); sf.processCommand('go nodes ' + nodes);
    await until(/^bestmove/, l => { const m = /score (cp|mate) (-?\d+)/.exec(l); if (m) cp = m[1] === 'cp' ? +m[2] : null; });
    if (cp === null || Math.abs(cp) > 1500) { if (cp === null) break; continue; }
    chunk += (c.turn() === 'w' ? cp : -cp) + '|' + fen + '\n'; n++;
    if (n % 200 === 0) { appendFileSync(out, chunk); chunk = ''; }
  }
}
appendFileSync(out, chunk);
console.log('k', k, 'games', games, 'positions', n);
process.exit(0);
