// Tactics benchmark on Lichess puzzles (lichess_db_puzzle.csv, CC0): how many the engine solves, by rating band.
// A puzzle counts as solved when every one of the solver's moves matches the puzzle line
// (a different move that mates at once also counts, as Lichess allows).
// usage: [NNUE=weights.json] node test/puzzle-bench.mjs puzzles.csv [perBand=100] [scale=0.05] [level=expert]
import {readFileSync} from 'fs';
import {Chess} from 'chess.js';
import {Searcher, setNNUE} from '../src/engine.js';
if (process.env.NNUE) setNNUE(JSON.parse(readFileSync(process.env.NNUE, 'utf8')));
const [file, perBand = 100, scale = .05, level = 'expert'] = process.argv.slice(2);
const bands = [[600, 1200], [1200, 1600], [1600, 2000], [2000, 2400], [2400, 3200]];
const pick = bands.map(() => []);
for (const line of readFileSync(file, 'utf8').split('\n')) {
  const [id, fen, moves, rating] = line.split(',');
  const r = +rating; if (!r || !fen) continue;
  const b = bands.findIndex(([lo, hi]) => r >= lo && r < hi);
  if (b >= 0 && pick[b].length < +perBand) pick[b].push({id, fen, moves: moves.split(' '), r});
  if (pick.every(p => p.length >= +perBand)) break;
}
const out = [];
let total = 0, solved = 0;
for (let b = 0; b < bands.length; b++) {
  let ok = 0;
  for (const p of pick[b]) {
    const c = new Chess(p.fen);
    c.move({from: p.moves[0].slice(0, 2), to: p.moves[0].slice(2, 4), promotion: p.moves[0][4]});
    let good = true;
    for (let i = 1; i < p.moves.length; i += 2) {
      const s = new Searcher(); s.timeScale = +scale; s.noBook = true; // the book would answer known opening positions without thinking
      const r = s.choose(c.fen(), level, [], () => .5);
      const want = p.moves[i];
      if (r.move !== want) {
        const t = new Chess(c.fen()); t.move({from: r.move.slice(0, 2), to: r.move.slice(2, 4), promotion: r.move[4]});
        if (!t.isCheckmate()) { good = false; break; }
        break; // mate found another way: solved
      }
      c.move({from: want.slice(0, 2), to: want.slice(2, 4), promotion: want[4]});
      const reply = p.moves[i + 1];
      if (reply) c.move({from: reply.slice(0, 2), to: reply.slice(2, 4), promotion: reply[4]});
    }
    if (good) ok++;
  }
  out.push({band: bands[b].join('–'), puzzles: pick[b].length, solved: ok, rate: +(ok / Math.max(1, pick[b].length)).toFixed(3)});
  total += pick[b].length; solved += ok;
}
console.log(JSON.stringify({total, solved, rate: +(solved / total).toFixed(3), bands: out}));
