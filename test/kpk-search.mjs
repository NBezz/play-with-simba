// How often a short search judges king-and-pawn endings correctly, with and without the exact table.
import {Searcher, FLAGS, kpkWins} from '../src/engine.js';
let seed = 777; const rnd = n => Math.floor((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff * n);
const dist = (a, b) => Math.max(Math.abs((a & 7) - (b & 7)), Math.abs((a >> 3) - (b >> 3)));
const cases = [];
while (cases.length < +(process.argv[2] || 150)) {
  const wtm = rnd(2) === 0, K = rnd(64), k = rnd(64), P = 8 + rnd(40);
  if (dist(K, k) <= 1 || K === P || k === P) continue;
  if (wtm && [P + 7, P + 9].some(x => x === k && Math.abs((x & 7) - (P & 7)) === 1)) continue;
  // keep the hard ones: the defender's king is near the pawn
  if (dist(k, P) > 3) continue;
  const b = Array(64).fill(''); b[K] = 'K'; b[k] = 'k'; b[P] = 'P';
  let fen = ''; for (let r = 7; r >= 0; r--) { let e = 0; for (let f = 0; f < 8; f++) { const c = b[r * 8 + f]; if (c) { if (e) fen += e; e = 0; fen += c; } else e++; } if (e) fen += e; if (r) fen += '/'; }
  cases.push({fen: fen + (wtm ? ' w' : ' b') + ' - - 0 1', win: kpkWins(true, wtm, K, k, P), wtm});
}
for (const on of [false, true]) {
  FLAGS.kpk = on; let right = 0;
  for (const c of cases) { const s = new Searcher(); s.timeScale = .01; const r = s.choose(c.fen, 'expert', []); const forWhite = c.wtm ? r.score : -r.score; if ((forWhite > 300) === c.win) right++; }
  console.log('table', on ? 'on ' : 'off', 'correct', right, 'of', cases.length);
}
