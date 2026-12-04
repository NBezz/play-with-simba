// Engine speed: nodes per second over a fixed set of positions (middlegames and endgames from data/sf-0.txt).
// usage: node test/nps.mjs [positions=40] [ms per position=500]
import {readFileSync} from 'fs';
import {Searcher} from '../src/engine.js';
const n = +(process.argv[2] || 40), ms = +(process.argv[3] || 500);
const fens = readFileSync(new URL('../data/sf-0.txt', import.meta.url), 'utf8').trim().split('\n').filter((_, i) => i % 97 === 0).slice(0, n).map(l => l.slice(l.indexOf('|') + 1));
const s = new Searcher(); s.noBook = true; s.timeScale = ms / 3500;
let nodes = 0, t0 = performance.now(), depth = 0;
for (const f of fens) { const r = s.choose(f, 'master'); nodes += r.nodes; depth += r.depth; }
const sec = (performance.now() - t0) / 1000;
console.log(JSON.stringify({positions: fens.length, nps: Math.round(nodes / sec), avgDepth: +(depth / fens.length).toFixed(1), seconds: +sec.toFixed(1)}));
