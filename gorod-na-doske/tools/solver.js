// Проверочный решатель головоломок «Город на доске».
const path = require('path');
const BC = require(path.join(__dirname, '../src/logic.js'));

const sq = (s) => ({ x: s.charCodeAt(0) - 97, y: +s[1] - 1 });
const name = (x, y) => String.fromCharCode(97 + x) + (y + 1);

// level: { fixed: [{k,x,y,wc?}], tray: ['K','N',...], ramps: n, goal: {type:'all', min} }
function solve(level, limit = 50) {
  const fixed = level.fixed;
  const occupied = new Set(fixed.map(o => BC.key(o.x, o.y)));
  const free = [];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (!occupied.has(BC.key(x, y))) free.push([x, y]);
  const tray = level.tray;
  const sols = [];
  const placed = [];
  const used = new Set();
  function rampAssign(i, rampsLeft) {
    if (i === placed.length) {
      const board = BC.boardFrom(fixed.concat(placed));
      if (BC.goalMet(level, board)) sols.push(placed.map(p => p.k + name(p.x, p.y) + (p.ramp ? '♿' : '')).join(' '));
      return;
    }
    placed[i].ramp = false; rampAssign(i + 1, rampsLeft);
    if (rampsLeft > 0) { placed[i].ramp = true; rampAssign(i + 1, rampsLeft - 1); placed[i].ramp = false; }
  }
  function rec(i, minIdx) {
    if (sols.length >= limit) return;
    if (i === tray.length) { rampAssign(0, level.ramps || 0); return; }
    // одинаковые здания подряд — без перестановок
    const start = (i > 0 && tray[i] === tray[i - 1]) ? minIdx : 0;
    for (let j = start; j < free.length; j++) {
      const k = BC.key(free[j][0], free[j][1]);
      if (used.has(k)) continue;
      used.add(k); placed.push({ k: tray[i], x: free[j][0], y: free[j][1] });
      rec(i + 1, j + 1);
      placed.pop(); used.delete(k);
    }
  }
  rec(0, 0);
  // убрать дубли с разной расстановкой пандуса, если он не нужен (оставляем как есть — пандус часть решения)
  return sols;
}

module.exports = { solve, sq, name };

if (require.main === module) {
  const levels = require(path.join(__dirname, '../src/levels.json'));
  for (const L of levels) {
    const lv = {
      fixed: L.fixed.map(o => Object.assign({ k: o.k }, sq(o.at), o.wc ? { wc: true } : {})),
      tray: L.tray, ramps: L.ramps || 0, goal: L.goal
    };
    const t = Date.now();
    const s = solve(lv, 20);
    console.log(`#${L.id} ${L.title}: решений ${s.length}${s.length >= 20 ? '+' : ''} (${Date.now() - t} мс)`, s.slice(0, 6).join(' | '));
  }
}
