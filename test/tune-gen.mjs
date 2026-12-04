// Self-play games → quiet positions with the game's result (for test/tune.mjs).
// usage: node test/tune-gen.mjs <games> <scale> <offset> <stride> > positions.txt
import {Searcher, BOOK_LINES} from '../src/engine.js';
import {Chess} from 'chess.js';
const games = +process.argv[2] || 100, scale = +process.argv[3] || .01, offset = +process.argv[4] || 0, stride = +process.argv[5] || 1;
const lines = BOOK_LINES.map(l => l.split(' '));
let seed = 12345 + offset; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
for (let g = offset; g < games; g += stride) {
  const c = new Chess(), line = lines[g % lines.length];
  for (const u of line.slice(0, 4 + (g % 5))) { try { c.move({from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4]}); } catch { break; } }
  // two random moves so games differ
  for (let k = 0; k < 2 && !c.isGameOver(); k++) { const ms = c.moves(); c.move(ms[Math.floor(rnd() * ms.length)]); }
  const a = new Searcher(), b = new Searcher(); a.timeScale = b.timeScale = scale;
  const fens = [];
  while (!c.isGameOver() && c.history().length < 220) {
    const r = (c.turn() === 'w' ? a : b).choose(c.fen(), 'expert', c.history({verbose: true}).map(m => m.before), rnd);
    const mv = c.move({from: r.move.slice(0, 2), to: r.move.slice(2, 4), promotion: r.move[4]});
    if (c.history().length > 10 && !mv.captured && !c.inCheck() && !mv.promotion && Math.abs(r.score) < 2000) fens.push(c.fen());
  }
  const res = c.isCheckmate() ? (c.turn() === 'b' ? 1 : 0) : .5;
  for (let i = 0; i < fens.length; i += 2) console.log(res + '|' + fens[i]);
}
