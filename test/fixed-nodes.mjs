// Neural evaluation against the hand-written one at a fixed number of nodes per move (so speed does not count).
// usage: NNUE=net.json node test/fixed-nodes.mjs <games> <nodes> <offset> <stride>
import {readFileSync} from 'fs';
import {Chess} from 'chess.js';
import {Searcher as NewS, BOOK_LINES, setNNUE} from '../src/engine.js';
const {Searcher: OldS} = await import('./engine_v147.js');
setNNUE(JSON.parse(readFileSync(process.env.NNUE, 'utf8')));   // only the candidate module gets the net
const games = +process.argv[2] || 100, nodes = +process.argv[3] || 10000, offset = +process.argv[4] || 0, stride = +process.argv[5] || 1;
const fixed = s => { s.noBook = true; Object.defineProperty(s, 'deadline', {get() { return this.nodes >= nodes ? -Infinity : Infinity; }, set() {}}); return s; };
const lines = BOOK_LINES.map(l => l.split(' '));
const opening = g => { const i = (g >> 1) % lines.length, pass = Math.floor((g >> 1) / lines.length); return lines[i].slice(0, Math.min(lines[i].length, [6, 7, 8, 4, 5, 9][pass % 6])); };
let w = 0, d = 0, l = 0;
for (let g = offset; g < games; g += stride) {
  const c = new Chess();
  for (const u of opening(g)) { try { c.move({from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4]}); } catch { break; } }
  const newWhite = g % 2 === 0, a = fixed(new NewS()), b = fixed(new OldS());
  const eng = newWhite ? {w: a, b} : {w: b, b: a};
  while (!c.isGameOver() && c.history().length < 200) {
    const r = eng[c.turn()].choose(c.fen(), 'expert', c.history({verbose: true}).map(m => m.before), () => .5);
    c.move({from: r.move.slice(0, 2), to: r.move.slice(2, 4), promotion: r.move[4]});
  }
  if (c.isCheckmate()) ((c.turn() === 'b') === newWhite ? w++ : l++); else d++;
}
console.log(JSON.stringify({w, d, l}));
