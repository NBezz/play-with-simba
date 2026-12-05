// Games between Simba's levels, to see how the human-like levels compare with the old noise levels.
//   node scripts/human-match.mjs <a> <b> <games>    a, b: novice | club | novice-old | club-old | expert | novice@900 ...
import {Chess} from 'chess.js';
import {Searcher} from '../src/engine.js';
const [A, B, G] = [process.argv[2], process.argv[3], +(process.argv[4] || 20)];
const make = spec => {
  const [name, r] = spec.split('@'), s = new Searcher(); s.timeScale = .5;
  if (name.endsWith('-old')) s.oldNoise = true;
  return {spec, level: name.replace('-old', ''), s, tweak: r ? {human: +r} : null};
};
let x = 12345; const rng = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 1e9) / 1e9; };
const pa = make(A), pb = make(B);
let score = 0, w = 0, d = 0, l = 0, plies = 0;
for (let g = 0; g < G; g++) {
  const c = new Chess(), white = g % 2 ? pb : pa, history = [];
  while (!c.isGameOver() && c.history().length < 240) {
    const p = c.turn() === 'w' ? white : (white === pa ? pb : pa);
    const r = p.s.choose(c.fen(), p.level, history, rng, p.tweak);
    history.push(c.fen());
    c.move({from: r.move.slice(0, 2), to: r.move.slice(2, 4), promotion: r.move[4]});
  }
  plies += c.history().length;
  const res = c.isCheckmate() ? (c.turn() === 'w' ? 0 : 1) : .5;   // from white's side
  const forA = white === pa ? res : 1 - res;
  score += forA; if (forA === 1) w++; else if (forA === 0) l++; else d++;
}
const pct = score / G, elo = pct <= 0 || pct >= 1 ? (pct <= 0 ? -800 : 800) : Math.round(-400 * Math.log10(1 / pct - 1));
console.log(JSON.stringify({a: A, b: B, games: G, win: w, draw: d, loss: l, score: +pct.toFixed(3), eloDiff: elo, avgPlies: Math.round(plies / G)}));
