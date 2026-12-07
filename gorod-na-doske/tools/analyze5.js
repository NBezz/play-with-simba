const path = require('path');
const BC = require(path.join(__dirname, '../src/logic.js'));
const { solve, sq } = require('./solver.js');
const C = {
  A: '★f5 ♿d8 f8 e3 f4 g3', B: '★g5 ♿b8 c8 c7 b6 e5 a3', C: '★b6 ♿f8 d8 d6 e1 a3',
  D: '★h6 ♿c8 h8 c6 b5 a5', E: '♿a8 g8 c5 d4', F: '★b7 ★h4 ♿e8 c8 f3 g2 g4'
};
const parse = (s, wc = true) => s.split(' ').map(t => {
  if (t[0] === '★') return Object.assign({ k: 'T' }, sq(t.slice(1)));
  if (t[0] === '♿') return Object.assign({ k: 'H' }, sq(t.slice(1)), wc ? { wc: true } : {});
  return Object.assign({ k: 'H' }, sq(t));
});
for (const [id, s] of Object.entries(C)) {
  const full = solve({ fixed: parse(s), tray: ['K', 'N', 'B'], ramps: 1, goal: { type: 'all', min: 2 } }, 10);
  const noWc = solve({ fixed: parse(s, false), tray: ['K', 'N', 'B'], ramps: 0, goal: { type: 'all', min: 2 } }, 50);
  const easy = solve({ fixed: parse(s, false), tray: ['K', 'N', 'B'], ramps: 0, goal: { type: 'all', min: 1 } }, 500);
  console.log(id, s, '| полное:', full.length, full[0], '| без ♿:', noWc.length, '| цель ≥1 без ♿:', easy.length + (easy.length >= 500 ? '+' : ''));
}
