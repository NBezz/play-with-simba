// Fits the evaluation multipliers (EW in src/engine.js) to game results by coordinate descent ("Texel tuning").
// usage: node test/tune.mjs positions.txt
import {readFileSync} from 'fs';
import {Position, EW} from '../src/engine.js';
const rows = readFileSync(process.argv[2], 'utf8').trim().split('\n').map(l => { const [r, fen] = l.split('|'); return {r: +r, pos: new Position(fen), w: fen.split(' ')[1] === 'w'}; });
console.log('positions', rows.length);
const err = k => { let e = 0; for (const x of rows) { const q = x.pos.evaluate() * (x.w ? 1 : -1); const p = 1 / (1 + Math.pow(10, -k * q / 400)); e += (x.r - p) ** 2; } return e / rows.length; };
let K = 1, best = err(K);
for (const step of [.5, .2, .1, .05]) for (let moved = true; moved;) { moved = false; for (const d of [step, -step]) { const e = err(K + d); if (K + d > .1 && e < best - 1e-9) { best = e; K += d; moved = true; } } }
console.log('K', K.toFixed(2), 'start error', best.toFixed(6));
const half = rows.length >> 1;
for (let pass = 0; pass < 6; pass++) {
  let improved = false;
  for (const key of Object.keys(EW)) for (const step of [.2, .1, .05]) {
    for (const d of [step, -step]) {
      const old = EW[key]; EW[key] = Math.max(.2, Math.min(3, old + d));
      const e = err(K);
      if (e < best - 2e-7) { best = e; improved = true; } else EW[key] = old;
    }
  }
  console.log('pass', pass, best.toFixed(6), JSON.stringify(Object.fromEntries(Object.entries(EW).map(([k, v]) => [k, +v.toFixed(2)]))));
  if (!improved) break;
}
