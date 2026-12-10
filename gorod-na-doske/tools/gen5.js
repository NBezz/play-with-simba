// Поиск пятой головоломки: кафе + скейт + библиотека, один пандус, ♿-дом, два дома у моря, цель ≥2.
const path = require('path');
const BC = require(path.join(__dirname, '../src/logic.js'));
const { solve, name } = require('./solver.js');

let seed = +(process.argv[2] || 1);
const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const ri = (n) => Math.floor(rnd() * n);
const K = (x, y) => BC.key(x, y);

// Быстрый подсчёт решений для набора K,N,B с одним пандусом
function fastCount(fixed, limit = 3) {
  const occ = new Set(fixed.map(o => K(o.x, o.y)));
  const free = [];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (!occ.has(K(x, y))) free.push([x, y]);
  const houses = fixed.filter(o => o.k === 'H');
  const hIdx = new Map(houses.map((h, i) => [K(h.x, h.y), i]));
  const empty = BC.boardFrom(fixed);
  const covSet = (k, x, y, board) => {
    const s = new Set();
    for (const [cx, cy] of BC.cover(board, { k, x, y })) { const i = hIdx.get(K(cx, cy)); if (i !== undefined) s.add(i); }
    return s;
  };
  const cK = free.map(([x, y]) => covSet('K', x, y, empty));
  const cN = free.map(([x, y]) => covSet('N', x, y, empty));
  const sols = [];
  for (let a = 0; a < free.length; a++) for (let b = 0; b < free.length; b++) {
    if (a === b) continue;
    // отсечение: дом не у моря без ♿ должен иметь хотя бы 1 нужду от K/N
    let ok = true;
    for (let i = 0; i < houses.length; i++) {
      const h = houses[i]; if (h.wc) continue;
      const sea = h.y === 7;
      const n = (cK[a].has(i) ? 1 : 0) + (cN[b].has(i) ? 1 : 0);
      if (!sea && n < 1) { ok = false; break; }
    }
    if (!ok) continue;
    const board = BC.boardFrom(fixed.concat([{ k: 'K', x: free[a][0], y: free[a][1] }, { k: 'N', x: free[b][0], y: free[b][1] }]));
    for (let c = 0; c < free.length; c++) {
      if (c === a || c === b) continue;
      const cB = covSet('B', free[c][0], free[c][1], board);
      let good = true; const wcCover = [];
      for (let i = 0; i < houses.length && good; i++) {
        const h = houses[i]; const sea = h.y === 7 ? 1 : 0;
        const by = { K: cK[a].has(i), N: cN[b].has(i), B: cB.has(i) };
        if (h.wc) { wcCover.push(by); continue; }
        const needs = new Set(); if (by.K) needs.add('food'); if (by.N) needs.add('sport'); if (by.B) needs.add('know');
        if (needs.size + sea < 2) good = false;
      }
      if (!good) continue;
      // варианты пандуса: none, K, N, B
      for (const r of [null, 'K', 'N', 'B']) {
        let all = true;
        houses.forEach((h, i) => {
          if (!h.wc) return;
          const by = wcCover.shift ? null : null;
        });
        for (let i = 0; i < houses.length; i++) {
          const h = houses[i]; if (!h.wc) continue;
          const sea = h.y === 7 ? 1 : 0;
          const cov = r === 'K' ? cK[a].has(i) : r === 'N' ? cN[b].has(i) : r === 'B' ? cB.has(i) : false;
          if (sea + (cov ? 1 : 0) < 2) all = false;
        }
        if (all) {
          sols.push(`K${name(...free[a])}${r === 'K' ? '♿' : ''} N${name(...free[b])}${r === 'N' ? '♿' : ''} B${name(...free[c])}${r === 'B' ? '♿' : ''}`);
          if (sols.length >= limit) return sols;
        }
      }
    }
  }
  return sols;
}

function trial() {
  const cells = new Set();
  const pick = (cond) => { for (let t = 0; t < 200; t++) { const x = ri(8), y = ri(8); if (!cells.has(K(x, y)) && cond(x, y)) { cells.add(K(x, y)); return { x, y }; } } return null; };
  const kp = pick((x, y) => y < 7 && y > 0 && x > 0 && x < 7);
  const np = pick((x, y) => y < 7);
  const bp = pick((x, y) => y < 7);
  const nTrees = ri(3);
  const trees = []; for (let i = 0; i < nTrees; i++) trees.push(Object.assign({ k: 'T' }, pick(() => true)));
  const ramp = ['K', 'N', 'B'][ri(3)];
  const blds = [{ k: 'K', ...kp, ramp: ramp === 'K' }, { k: 'N', ...np, ramp: ramp === 'N' }, { k: 'B', ...bp, ramp: ramp === 'B' }];
  // покрытие без домов (дома добавят блокировку, проверим потом)
  const board0 = BC.boardFrom(trees.concat(blds));
  const needAt = new Map();
  for (const b of blds) for (const [x, y] of BC.cover(board0, b)) {
    const k = K(x, y); if (board0.has(k)) continue;
    if (!needAt.has(k)) needAt.set(k, { x, y, by: new Set() });
    needAt.get(k).by.add(b.k);
  }
  const cand = [...needAt.values()];
  const seaRamp = cand.filter(c => c.y === 7 && c.by.has(ramp));
  const sea = cand.filter(c => c.y === 7 && c.by.size >= 1);
  const inner = cand.filter(c => c.y < 7 && c.by.size >= 2);
  if (!seaRamp.length || sea.length < 2 || inner.length < 2) return null;
  const wcH = seaRamp[ri(seaRamp.length)];
  const sea2 = sea.filter(c => c !== wcH); if (!sea2.length) return null;
  const sH = sea2[ri(sea2.length)];
  const nInner = 2 + ri(Math.min(3, inner.length - 1));
  const pool = inner.slice(); const ins = [];
  for (let i = 0; i < nInner && pool.length; i++) ins.push(pool.splice(ri(pool.length), 1)[0]);
  const fixed = trees.concat([{ k: 'H', x: wcH.x, y: wcH.y, wc: true }, { k: 'H', x: sH.x, y: sH.y }], ins.map(c => ({ k: 'H', x: c.x, y: c.y })));
  // проверка, что задуманное решение работает с учётом блокировки домами
  const lv = { goal: { type: 'all', min: 2 } };
  if (!BC.goalMet(lv, BC.boardFrom(fixed.concat(blds)))) return null;
  const sols = fastCount(fixed, 2);
  if (sols.length !== 1) return null;
  return { fixed, sol: sols[0], trees: nTrees, houses: fixed.filter(o => o.k === 'H').length };
}

const found = [];
const t0 = Date.now();
for (let i = 0; i < 4000 && found.length < 12 && Date.now() - t0 < 100000; i++) {
  const r = trial();
  if (r) { found.push(r); }
}
console.log('найдено', found.length, 'за', Date.now() - t0, 'мс');
for (const f of found) {
  const desc = f.fixed.map(o => (o.k === 'T' ? '★' : o.wc ? '♿' : '') + name(o.x, o.y)).join(' ');
  console.log(`домов ${f.houses}, деревьев ${f.trees}: ${desc}  →  ${f.sol}`);
}
module.exports = { fastCount };
