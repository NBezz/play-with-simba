// Adds up the JSON lines printed by several test/fast.mjs runs (one file each) and prints the total with an Elo interval.
import {readFileSync} from 'fs';
let w = 0, d = 0, l = 0;
for (const f of process.argv.slice(2)) { const r = JSON.parse(readFileSync(f, 'utf8').trim().split('\n').at(-1)); w += r.w; d += r.d; l += r.l; }
const n = w + d + l, s = (w + d / 2) / n;
const elo = x => -400 * Math.log10(1 / Math.min(Math.max(x, 1e-3), 1 - 1e-3) - 1);
const sd = Math.sqrt((w * (1 - s) ** 2 + l * s ** 2 + d * (.5 - s) ** 2) / n / n);
const out = {w, d, l, n, score: +s.toFixed(3), elo: Math.round(elo(s)), lo: Math.round(elo(s - 1.96 * sd)), hi: Math.round(elo(s + 1.96 * sd))};
console.log(JSON.stringify(out));
const verdict = out.lo > 0 ? 'stronger' : out.hi < 0 ? 'weaker' : 'not proven either way';
console.log(`### Match result\n\n| wins | draws | losses | games | score | Elo | 95% interval |\n|---|---|---|---|---|---|---|\n| ${w} | ${d} | ${l} | ${n} | ${(s * 100).toFixed(1)}% | ${out.elo} | ${out.lo} … ${out.hi} |\n\nVerdict: **${verdict}**`);
