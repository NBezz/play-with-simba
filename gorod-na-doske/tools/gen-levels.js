// Генератор головоломок «Город на доске»: по шаблону ставит задуманное решение, раскладывает дома
// и оставляет только головоломки с единственным решением (проверка полным перебором из solver.js).
// Запуск: node tools/gen-levels.js [seed]  → печатает JSON уровней.
const path = require('path');
const BC = require(path.join(__dirname, '../src/logic.js'));
const { solve, name } = require('./solver.js');

let seed = +(process.argv[2] || 7);
const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const ri = (n) => Math.floor(rnd() * n);
const K = (x, y) => BC.key(x, y);
const NEED = { K: 'food', N: 'sport', B: 'know', R: 'sport', Q: 'fest' };

// шаблоны по возрастанию сложности: здания в лотке, цель, домов, деревьев, дома у моря, пандус
const PLAN = [
  { tray: ['K'], min: 1, houses: [5, 6], trees: [0, 1] },
  { tray: ['N'], min: 1, houses: [5, 6], trees: [0, 0] },
  { tray: ['B'], min: 1, houses: [5, 5], trees: [1, 2] },
  { tray: ['R'], min: 1, houses: [5, 6], trees: [1, 2] },
  { tray: ['K', 'N'], min: 1, houses: [6, 7], trees: [0, 1] },
  { tray: ['B', 'R'], min: 1, houses: [6, 7], trees: [1, 2] },
  { tray: ['N', 'N'], min: 1, houses: [6, 7], trees: [0, 1] },
  { tray: ['R', 'R'], min: 1, houses: [6, 7], trees: [2, 3] },
  { tray: ['K', 'B'], min: 1, houses: [7, 8], trees: [1, 2] },
  { tray: ['K', 'N'], min: 2, houses: [3, 4], trees: [0, 1] },
  { tray: ['K', 'B'], min: 2, houses: [3, 4], trees: [0, 1], sea: 1 },
  { tray: ['B', 'N'], min: 2, houses: [3, 4], trees: [1, 2] },
  { tray: ['K', 'R'], min: 2, houses: [3, 4], trees: [1, 2] },
  { tray: ['B', 'R'], min: 2, houses: [4, 4], trees: [1, 2], sea: 1 },
  { tray: ['K', 'N', 'B'], min: 2, houses: [5, 5], trees: [0, 1] },
  { tray: ['K', 'B', 'R'], min: 2, houses: [5, 6], trees: [1, 2], sea: 1 },
  { tray: ['K', 'N', 'B'], min: 2, houses: [5, 6], trees: [1, 2], sea: 1 },
  { tray: ['K', 'N', 'R'], min: 2, houses: [5, 6], trees: [1, 2], sea: 2 },
  { tray: ['K', 'N'], min: 2, houses: [3, 4], trees: [0, 1], sea: 1, ramps: 1, wc: 1 },
  { tray: ['B', 'R'], min: 2, houses: [3, 4], trees: [1, 2], sea: 1, ramps: 1, wc: 1 }
];

function happyAll(fixed, blds, min) { return BC.goalMet({ goal: { type: 'all', min } }, BC.boardFrom(fixed.concat(blds))); }

function trial(P) {
  const used = new Set(), take = (x, y) => { used.add(K(x, y)); return { x, y }; };
  const pick = (cond) => { for (let t = 0; t < 300; t++) { const x = ri(8), y = ri(8); if (!used.has(K(x, y)) && cond(x, y)) return take(x, y); } return null; };
  const ramp = P.ramps ? P.tray[ri(P.tray.length)] : null;
  const blds = []; for (const k of P.tray) { const p = pick((x, y) => y < 7 && (k !== 'K' || (x > 0 && x < 7 && y > 0))); if (!p) return null; blds.push({ k, ...p, ramp: k === ramp && !blds.some(b => b.ramp) }); }
  const nT = P.trees[0] + ri(P.trees[1] - P.trees[0] + 1), trees = [];
  for (let i = 0; i < nT; i++) { const p = pick(() => true); if (!p) return null; trees.push({ k: 'T', ...p }); }
  // какие клетки получают какие нужды (без домов; дома добавляют блокировку, проверим после)
  const board0 = BC.boardFrom(trees.concat(blds)), at = new Map();
  for (const b of blds) for (const [x, y] of BC.cover(board0, b)) { const k = K(x, y); if (used.has(k)) continue; if (!at.has(k)) at.set(k, { x, y, need: new Set(), by: new Set() }); at.get(k).need.add(NEED[b.k]); at.get(k).by.add(b.k); }
  const sea = (c) => (c.y === 7 ? 1 : 0), score = (c) => c.need.size + sea(c);
  let cand = [...at.values()].filter((c) => score(c) >= P.min);
  // каждое здание должно быть кому-то нужно: дом, который радует только оно
  const nH = P.houses[0] + ri(P.houses[1] - P.houses[0] + 1), houses = [];
  const wantSea = P.sea || 0, wantWc = P.wc || 0;
  if (wantWc) { const w = cand.filter((c) => sea(c) && ramp && c.by.has(ramp)); if (!w.length) return null; const c = w[ri(w.length)]; houses.push({ k: 'H', x: c.x, y: c.y, wc: true }); cand = cand.filter((q) => q !== c); }
  for (let i = houses.filter((h) => h.y === 7).length; i < wantSea; i++) { const s = cand.filter((c) => sea(c)); if (!s.length) return null; const c = s[ri(s.length)]; houses.push({ k: 'H', x: c.x, y: c.y }); cand = cand.filter((q) => q !== c); }
  while (houses.length < nH && cand.length) { const c = cand.splice(ri(cand.length), 1)[0]; if (P.min === 1 || c.y < 7 || houses.filter((h) => h.y === 7).length < Math.max(1, wantSea)) houses.push({ k: 'H', x: c.x, y: c.y }); }
  if (houses.length < nH) return null;
  const fixed = trees.concat(houses);
  if (!happyAll(fixed, blds, P.min)) return null;
  // каждое здание незаменимо: без него цель не выполняется
  for (let i = 0; i < blds.length; i++) if (happyAll(fixed, blds.filter((_, j) => j !== i), P.min)) return null;
  const lv = { fixed, tray: P.tray, ramps: P.ramps || 0, goal: { type: 'all', min: P.min } };
  const sols = solve(lv, 2);
  if (sols.length !== 1) return null;
  return { fixed, sol: sols[0], blds };
}

const only = process.argv[3] ? process.argv[3].split(',').map(Number) : null, budget = +(process.argv[4] || 60000);
const out = []; const t0 = Date.now();
PLAN.forEach((P, idx) => {
  if (only && !only.includes(idx)) return;
  let r = null, n = 0; const tl = Date.now();
  while (!r && Date.now() - tl < budget) { r = trial(P); n++; }
  if (!r) { console.error('шаблон', idx, P.tray.join(''), 'не найден за', n, 'попыток'); return; }
  const id = 6 + idx;
  const sol = r.sol.split(' ').map((s) => s.replace('♿', 'r'));
  out.push({ id, fixed: r.fixed.map((o) => Object.assign({ k: o.k, at: name(o.x, o.y) }, o.wc ? { wc: true } : {})), tray: P.tray, ...(P.ramps ? { ramps: P.ramps } : {}), goal: { type: 'all', min: P.min }, sol });
  console.error(`#${id} ${P.tray.join('+')} цель ${P.min}: ${n} попыток, решение ${sol.join(' ')}`);
});
console.error('всего', out.length, 'за', ((Date.now() - t0) / 1000).toFixed(1), 'с');
console.log(JSON.stringify(out));
