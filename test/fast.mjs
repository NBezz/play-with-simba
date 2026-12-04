// Many short games between the current engine (with an OPT override) and a reference copy, from varied openings.
// usage: OPT='{"improving":true}' node test/fast.mjs <games> <scale> <refEnginePath> <offset> <stride>
// Prints W/D/L for the candidate and an Elo estimate with a 95% interval.
import {Searcher as NewS, BOOK_LINES, EW, setNNUE} from '../src/engine.js';
import {readFileSync} from 'fs';
if (process.env.NNUE) setNNUE(JSON.parse(readFileSync(process.env.NNUE, 'utf8'))); // neural weights for the candidate only
if (process.env.EWJ) Object.assign(EW, JSON.parse(process.env.EWJ)); // evaluation multipliers to try
import {Chess} from 'chess.js';
const games = +process.argv[2] || 100, scale = +process.argv[3] || .05;
const {Searcher: OldS} = await import(process.argv[4] || '../src/engine.js');
const offset = +process.argv[5] || 0, stride = +process.argv[6] || 1;
const opt = process.env.OPT ? JSON.parse(process.env.OPT) : {};
const lines = BOOK_LINES.map(l => l.split(' '));
// each pass over the book cuts the lines at a different depth, so later games start from new positions
const opening = g => { const i = (g >> 1) % lines.length, pass = Math.floor((g >> 1) / lines.length); return lines[i].slice(0, Math.min(lines[i].length, [6, 7, 8, 4, 5, 9][pass % 6])); };
let w = 0, d = 0, l = 0;
for (let g = offset; g < games; g += stride) {
  const c = new Chess();
  for (const u of opening(g)) { try { c.move({from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4]}); } catch { break; } }
  const newWhite = g % 2 === 0;
  const a = new NewS(), b = new OldS(); a.opt = {...a.opt, ...opt}; a.timeScale = b.timeScale = scale;
  const eng = newWhite ? {w: a, b} : {w: b, b: a};
  while (!c.isGameOver() && c.history().length < 200) {
    const r = eng[c.turn()].choose(c.fen(), 'expert', c.history({verbose: true}).map(m => m.before), () => .5);
    c.move({from: r.move.slice(0, 2), to: r.move.slice(2, 4), promotion: r.move[4]});
  }
  if (c.isCheckmate()) ((c.turn() === 'b') === newWhite ? w++ : l++); else d++;
}
const n = w + d + l, s = (w + d / 2) / n;
const elo = x => -400 * Math.log10(1 / Math.min(Math.max(x, 1e-3), 1 - 1e-3) - 1);
const sd = Math.sqrt((w * (1 - s) ** 2 + l * s ** 2 + d * (.5 - s) ** 2) / n / n);
console.log(JSON.stringify({w, d, l, n, score: +s.toFixed(3), elo: Math.round(elo(s)), lo: Math.round(elo(s - 1.96 * sd)), hi: Math.round(elo(s + 1.96 * sd))}));
