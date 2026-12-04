// Fits the evaluation multipliers (EW) to Stockfish's scores instead of game results.
// Rows "cp|fen" (cp from White's side) come from test/sf-label.mjs. One position in five is held back to check the fit.
// usage: node test/tune-sf.mjs data/sf-0.txt data/sf-1.txt ...
import {readFileSync} from 'fs';
import {Position, EW} from '../src/engine.js';
const rows = process.argv.slice(2).flatMap(f => readFileSync(f, 'utf8').trim().split('\n')).map(l => { const i = l.indexOf('|'), fen = l.slice(i + 1); return {t: 1 / (1 + Math.pow(10, -(+l.slice(0, i)) / 400)), pos: new Position(fen), w: fen.split(' ')[1] === 'w'}; });
const train = rows.filter((_, i) => i % 5), hold = rows.filter((_, i) => i % 5 === 0);
console.log('positions', rows.length, 'train', train.length, 'held back', hold.length);
const err = (set, k) => { let e = 0; for (const x of set) { const q = (x.pos.evaluate() - 12) * (x.w ? 1 : -1); const p = 1 / (1 + Math.pow(10, -k * q / 400)); e += (x.t - p) ** 2; } return e / set.length; };
let K = 1, best = err(train, K);
for (const step of [.2, .1, .05, .02]) for (let moved = true; moved;) { moved = false; for (const d of [step, -step]) { const e = err(train, K + d); if (K + d > .1 && e < best - 1e-9) { best = e; K += d; moved = true; } } }
const hold0 = err(hold, K);
console.log('K', K.toFixed(2), 'train error', best.toFixed(6), 'held-back error', hold0.toFixed(6));
for (let pass = 0; pass < 8; pass++) {
  let improved = false;
  for (const key of Object.keys(EW)) for (const step of [.2, .1, .05]) for (const d of [step, -step]) {
    const old = EW[key]; EW[key] = Math.max(.2, Math.min(3, old + d));
    const e = err(train, K);
    if (e < best - 1e-7) { best = e; improved = true; } else EW[key] = old;
  }
  console.log('pass', pass, best.toFixed(6), 'held', err(hold, K).toFixed(6));
  if (!improved) break;
}
console.log('held-back error before', hold0.toFixed(6), 'after', err(hold, K).toFixed(6));
console.log('EWJ=' + JSON.stringify(Object.fromEntries(Object.entries(EW).map(([k, v]) => [k, +v.toFixed(2)]))));
