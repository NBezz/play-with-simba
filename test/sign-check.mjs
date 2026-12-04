// Sanity check for a "cp|fen" file: its scores should agree in sign with Simba's own evaluation (both from White's side).
// usage: node test/sign-check.mjs file.txt [rows]
import {readFileSync} from 'fs';
import {Position} from '../src/engine.js';
const lines = readFileSync(process.argv[2], 'utf8').trim().split('\n').slice(0, +(process.argv[3] || 20000));
let agree = 0, n = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
for (const l of lines) {
  const i = l.indexOf('|'), cp = +l.slice(0, i), fen = l.slice(i + 1);
  const e = (new Position(fen).evaluate() - 12) * (fen.split(' ')[1] === 'w' ? 1 : -1);
  if (Math.abs(cp) > 60 && Math.abs(e) > 60) { n++; if (Math.sign(cp) === Math.sign(e)) agree++; }
  sx += cp; sy += e; sxx += cp * cp; syy += e * e; sxy += cp * e;
}
const N = lines.length, r = (N * sxy - sx * sy) / Math.sqrt((N * sxx - sx * sx) * (N * syy - sy * sy));
console.log(JSON.stringify({rows: N, correlation: +r.toFixed(3), signAgreement: +(agree / n).toFixed(3)}));
if (r < .3) { console.error('scores do not look like White-side centipawns'); process.exit(1); }
