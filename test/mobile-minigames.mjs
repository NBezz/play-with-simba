// From the game root with its npm dependencies installed: node test/mobile-minigames.mjs
// No server, browser or real profile. The controls and local storage below are in memory.
import {Chess} from 'chess.js';
import {survey, solve, sqName} from '../src/city-rules.js';
import {LEVELS, DAILY} from '../src/city-levels.js';
import {PUZ, THEMES} from '../src/theme-puzzles.js';
import arcade from '../src/feat/arcade.js';
let failures = 0;
function check(ok, detail) {
  if (!ok) failures++;
  console.log(ok ? 'PASS' : 'FAIL', detail);
}
function legal(level, placed) {
  if (!placed) return false;
  const stock = {...level.kit};
  const busy = new Set([...level.houses, ...Object.keys(level.blocks || {}).map(Number)]);
  for (const [i, kind] of placed) {
    if (!Number.isInteger(i) || i < 0 || i > 63 || busy.has(i) || !(stock[kind] > 0)) return false;
    stock[kind]--; busy.add(i);
  }
  return survey(level, placed).all;
}
const levels = LEVELS.concat(DAILY);
const good = levels.filter(l => legal(l, l.answer) && legal(l, solve(l, 1)[0]));
check(good.length === levels.length, 'City answer and computed solution: ' + good.length + '/' + levels.length);
for (const [name, group] of [['levels', LEVELS], ['daily', DAILY]]) {
  let checked = 0, missing = 0, invalid = 0;
  for (const l of group) {
    if (l.answer.length < 2) continue;
    // Picking any of the official solution's buildings first must leave a legal continuation.
    for (const [i, kind] of l.answer) {
      checked++;
      const [solution] = solve(l, 1, [[i, kind]]);
      if (!solution) missing++;
      else if (solution[0][0] !== i || solution[0][1] !== kind || !legal(l, solution)) invalid++;
    }
  }
  check(missing + invalid === 0, name + ': ' + checked + ' first placements, missing=' + missing + ', invalid=' + invalid);
}
const [continuation] = solve(LEVELS.find(l => l.id === 'L18'), 1, [[61, 'cafe']]);
check(continuation?.[1]?.[0] === 42 && continuation[1][1] === 'stadium',
      'L18 cafe f8 -> ' + (continuation ? continuation[1][1] + ' ' + sqName(continuation[1][0]) : 'no hint'));

// Exercise the real button callbacks. Both taps happen before the next question's 550 ms timer.
const h = (tag, props, ...children) => ({
  tag, props, children, dataset: {}, style: {}, addEventListener() {}, removeEventListener() {},
  querySelectorAll() { return []; }, replaceChildren(...next) { this.children = next; },
  classList: {toggle() {}, add() {}, remove() {}}
});
const mem = new Map(), control = h('div');
const store = {getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v))};
const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
Object.defineProperty(globalThis, 'localStorage', {configurable: true, value: store});
const oldMedia = globalThis.matchMedia;
globalThis.matchMedia = () => ({matches: false});
const X = {
  Chess, h, app: h(), head: h(), panel: h(), boardHost: h(), $: () => control, ic: x => x, t: x => x,
  board: {set() {}, clearArrows() {}, clearMarks() {}, burst() {}, stamp() {}},
  sound: {play() {}}, respect: {add() {}}, confetti() {},
  loadTheme: k => k === 'mateIn1' ? [PUZ[THEMES.mateIn1[0]]] : [],
  uciMove: s => ({from: s.slice(0, 2), to: s.slice(2, 4), promotion: s[4]})
};
const {ArcadeController} = arcade(X);
const originalRandom = Math.random;
try {
  Math.random = () => 0.125;
  // Each simulated visit starts a fresh controller and shares only local progress.
  for (const taps of [2, 1]) {
    const c = X.controller = new ArcadeController('mate');
    try {
      await c.start('mate');
      const fen = c.chess.fen(), choice = control.children[c.chess.isCheckmate() ? 0 : 1];
      for (let i = 0; i < taps; i++) choice.props.onclick();
      check(c.chess.fen() === fen && c.score === 10 && c.right === 1,
            'Mate: taps=' + taps + ', score=' + c.score + ', right=' + c.right);
      c.end();
    } finally { c.destroy(); }
  }
  const saved = JSON.parse(mem.get('simba-arcade')).mate;
  check(saved.runs === 2, 'Mate: two completed rounds, stored runs=' + saved.runs);
} finally {
  Math.random = originalRandom;
  if (oldMedia === undefined) delete globalThis.matchMedia; else globalThis.matchMedia = oldMedia;
  if (previous) Object.defineProperty(globalThis, 'localStorage', previous); else delete globalThis.localStorage;
}
console.log('Failures:', failures);
if (failures) process.exitCode = 1;
