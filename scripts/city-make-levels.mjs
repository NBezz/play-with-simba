// Makes the levels of «Город на доске» (src/city-levels.js): for each level a description of what it should teach
// (the buildings, how many houses, things in the way, what houses need) and how many solutions it may have; houses and
// obstacles are then tried at random, with a fixed seed, until the rules engine finds the wanted number of solutions.
// Every level that comes out is solvable; the first solution is kept for the hint button.
//   node scripts/city-make-levels.mjs
import {writeFileSync} from 'node:fs';
import {solve, sqName} from '../src/city-rules.js';
let seed = 20261207; const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
const pick = n => Math.floor(rnd() * n);
const OBST = ['palm', 'fountain', 'works'];
// ch: the chapter; kit: buildings to place; n: houses; b: obstacles; sol: allowed number of solutions [min, max];
// needs: for each house a list of what it needs (chosen at random from the kit's kinds); near: houses kept close together
const SPEC = [
  {ch: 'cafe', kit: {cafe: 1}, n: 3, b: 0, sol: [1, 1], near: 1, mid: true},
  {ch: 'cafe', kit: {cafe: 1}, n: 5, b: 0, sol: [1, 1], near: 1, mid: true},
  {ch: 'cafe', kit: {cafe: 2}, n: 6, b: 1, sol: [1, 2], near: 3},
  {ch: 'cafe', kit: {cafe: 3}, n: 8, b: 2, sol: [1, 2], near: 4},
  {ch: 'tram', kit: {tram: 1}, n: 3, b: 0, sol: [1, 2], mid: true},
  {ch: 'tram', kit: {tram: 1}, n: 3, b: 1, sol: [1, 1], line: true},
  {ch: 'tram', kit: {tram: 2}, n: 6, b: 2, sol: [1, 2], line: true},
  {ch: 'tram', kit: {tram: 2}, n: 6, b: 4, sol: [1, 2], line: true},
  {ch: 'library', kit: {library: 1}, n: 3, b: 0, sol: [1, 2], mid: true},
  {ch: 'library', kit: {library: 2}, n: 4, b: 0, sol: [1, 3], colours: true},
  {ch: 'library', kit: {library: 2}, n: 6, b: 3, sol: [1, 2], colours: true},
  {ch: 'library', kit: {library: 2, cafe: 1}, n: 7, b: 3, sol: [1, 2]},
  {ch: 'skate', kit: {skate: 1}, n: 3, b: 0, sol: [1, 2], mid: true},
  {ch: 'skate', kit: {skate: 1}, n: 3, b: 5, sol: [1, 1]},
  {ch: 'skate', kit: {skate: 2}, n: 6, b: 2, sol: [1, 2]},
  {ch: 'skate', kit: {skate: 2, tram: 1}, n: 8, b: 3, sol: [1, 1]},
  {ch: 'stadium', kit: {stadium: 1}, n: 5, b: 2, sol: [1, 1]},
  {ch: 'stadium', kit: {stadium: 1, cafe: 1}, n: 7, b: 3, sol: [1, 2]},
  {ch: 'stadium', kit: {stadium: 1, skate: 1}, n: 7, b: 3, sol: [1, 1], needs: ['tram+library', 'skate']},
  {ch: 'mix', kit: {cafe: 1, tram: 1}, n: 5, b: 2, sol: [1, 2], needs: ['cafe', 'tram']},
  {ch: 'mix', kit: {library: 1, skate: 1}, n: 5, b: 2, sol: [1, 1], needs: ['library', 'skate']},
  {ch: 'mix', kit: {cafe: 1, library: 1, tram: 1}, n: 6, b: 3, sol: [1, 1], needs: ['cafe', 'library', 'tram']},
  {ch: 'mix', kit: {tram: 1, skate: 1, cafe: 1}, n: 7, b: 3, sol: [1, 1], needs: ['tram', 'skate', 'cafe', 'tram+cafe']},
  {ch: 'mix', kit: {stadium: 1, skate: 1, cafe: 1}, n: 8, b: 4, sol: [1, 2], needs: ['tram+library', 'skate', 'cafe', 'library']},
  // v179: a seventh chapter for those who finished the town: bigger kits, more houses, more in the way (five buildings at once make the search too slow: four levels)
  {ch: 'pro', kit: {tram: 2, library: 1}, n: 8, b: 3, sol: [1, 2], needs: ['tram', 'library', 'tram']},
  {ch: 'pro', kit: {skate: 2, cafe: 1}, n: 8, b: 4, sol: [1, 2], needs: ['skate', 'cafe', 'skate']},
  {ch: 'pro', kit: {library: 2, tram: 1, cafe: 1}, n: 8, b: 4, sol: [1, 2], needs: ['library', 'tram', 'cafe']},
  {ch: 'pro', kit: {stadium: 1, tram: 1, skate: 1}, n: 9, b: 4, sol: [1, 2], needs: ['tram+library', 'tram', 'skate']}
];
const levels = [];
import {serves, survey, redundant} from '../src/city-rules.js';
function make(spec, levels) {
  let best = null; const until = spec.ms ? Date.now() + spec.ms : Infinity;
  for (let tries = 0; tries < (spec.ch === 'pro' ? 60000 : 20000) && !best && Date.now() < until; tries++) {
    // obstacles first, then the planted answer: the kit's buildings on free squares
    const used = new Set(), blocks = {};
    for (let nb = 0; nb < spec.b; nb++) { const i = pick(64); if (!used.has(i)) { used.add(i); blocks[i] = OBST[pick(3)]; } }
    const kit = Object.entries(spec.kit).flatMap(([kind, n]) => Array(n).fill(kind)), plant = [];
    for (const kind of kit) { let i; do i = spec.mid ? 9 + pick(6) + 8 * pick(6) : pick(64); while (used.has(i)); used.add(i); plant.push([i, kind]); }
    // houses only where the planted buildings reach (every building must serve at least one)
    const houses = [];
    const reach = plant.map(([i, kind]) => serves(kind, i, j => used.has(j)).filter(j => !used.has(j)));
    if (reach.some(r => !r.length)) continue;
    for (const r of reach) { const j = r[pick(r.length)]; if (!houses.includes(j)) houses.push(j); }
    let guard = 0;
    while (houses.length < spec.n && guard++ < 200) {
      const r = reach[pick(reach.length)], j = r[pick(r.length)];
      if (houses.includes(j) || used.has(j)) continue;
      if (spec.near && Math.max(...houses.map(h => Math.max(Math.abs(h % 8 - j % 8), Math.abs((h >> 3) - (j >> 3))))) > spec.near + 1) continue;
      houses.push(j);
    }
    if (houses.length < spec.n) continue;
    // houses take their squares, so the planted answer must still work with them in the way
    const level = {houses: houses.sort((a, b) => a - b), blocks, kit: spec.kit};
    const sv = survey(level, plant);
    if (!sv.all) continue;
    if (spec.needs) {
      level.needs = {};
      houses.forEach((h, x) => {
        const want = spec.needs[x % spec.needs.length].split('+'), have = [...sv.got.get(h)];
        const need = want.filter(w => have.includes(w));
        level.needs[h] = need.length ? need : [have.filter(c => c !== 'stadium')[0] || have[0]];
      });
    }
    if (spec.colours && new Set(houses.map(i => (i % 8 + (i >> 3)) % 2)).size < 2) continue;
    if (levels.some(l => houses.filter(h => l.houses.includes(h)).length * 2 > houses.length)) continue;
    // bigger sets may have a few answers; what matters is that none of the buildings is spare
    const kitSize = Object.values(spec.kit).reduce((a, b) => a + b, 0), hi = kitSize >= 3 ? Math.max(spec.sol[1], 6) : spec.sol[1];
    const sols = solve(level, hi + 1);
    if (sols.length >= spec.sol[0] && sols.length <= hi && !redundant(level)) best = {...level, sols: sols.length, answer: sols[0]};
  }
  return best;
}
for (const [k, spec] of SPEC.entries()) {
  const best = make(spec, levels);
  if (!best) { console.error('no level found for', k, spec); if (spec.ch === 'pro') continue; process.exit(1); }
  levels.push({id: 'L' + (levels.length + 1), ch: spec.ch, ...best});
}
// v182: the town of the day — sixty more levels, one for each day in turn, from kits of three or four buildings
// (the kinds the search finds in a moment), each with wishes on the houses
const DAY_KITS = [
  [{tram: 1, library: 1, cafe: 1}, 7, ['tram', 'library', 'cafe']], [{skate: 1, tram: 1, cafe: 1}, 7, ['skate', 'tram', 'cafe']],
  [{tram: 2, library: 1}, 8, ['tram', 'library', 'tram']], [{skate: 2, cafe: 1}, 8, ['skate', 'cafe', 'skate']],
  [{library: 2, tram: 1}, 8, ['library', 'tram', 'library']], [{stadium: 1, skate: 1, cafe: 1}, 8, ['tram+library', 'skate', 'cafe']],
  [{library: 2, tram: 1, cafe: 1}, 9, ['library', 'tram', 'cafe']], [{stadium: 1, tram: 1, skate: 1}, 9, ['tram+library', 'tram', 'skate']],
  [{tram: 1, skate: 2}, 8, ['tram', 'skate', 'skate']]
];
const daily = [];
for (let d = 0, t = 0; daily.length < 60 && t < 600; t++) {
  const [kit, n, needs] = DAY_KITS[(d + t) % DAY_KITS.length];
  const t0 = Date.now(), best = make({ch: 'day', kit, n: n - (t % 2), b: 3 + (t % 3), sol: [1, 2], needs, ms: 1500}, [...levels, ...daily]);
  if (!best) continue;
  daily.push({id: 'D' + (daily.length + 1), ch: 'day', ...best}); d++;
}
if (daily.length < 60) { console.error('only', daily.length, 'levels of the day'); process.exit(1); }
console.log('levels', levels.length, 'of the day', daily.length);
writeFileSync(new URL('../src/city-levels.js', import.meta.url), `// «Город на доске»: the levels, made by scripts/city-make-levels.mjs (do not edit by hand: change the description
// there and run it again). Squares are numbers (a1 = 0, h8 = 63); answer is one solution, used by the hint.
export const CHAPTERS = ['cafe', 'tram', 'library', 'skate', 'stadium', 'mix', 'pro'];
export const LEVELS = ${JSON.stringify(levels.map(({sols, ...l}) => l))};
// the town of the day: one of these for each day in turn
export const DAILY = ${JSON.stringify(daily.map(({sols, ...l}) => l))};
`);
