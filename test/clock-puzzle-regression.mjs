// Run from the game root after npm ci: node test/clock-puzzle-regression.mjs
// Optional first argument: root of an overlay containing src/feat/{play,puzzle}.js.
// Node-only controller tests. Fake time, a minimal view and a scripted bot reply.
// The two game controllers, chess.js and the three puzzle records are unmodified imports.
import { createRequire } from 'node:module';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const root = process.cwd();
const overlay = resolve(process.argv[2] || root);
const load = (dir, name) => import(pathToFileURL(join(dir, 'src', name)));
const { Chess } = createRequire(join(root, 'package.json'))('chess.js');
const { T, PUZZLES, PLAYERS, pick, prefix } = await load(root, 'content.js');

let now = 0, key = 0, animation = 0;
const timers = new Map(), intervals = new Map();
globalThis.performance = { now: () => now };
globalThis.setTimeout = (fn, ms) => {
  timers.set(++key, { fn, at: now + ms });
  return key;
};
globalThis.setInterval = fn => {
  intervals.set(++key, fn);
  return key;
};
globalThis.clearTimeout = id => timers.delete(id);
globalThis.clearInterval = id => intervals.delete(id);
// Advance time to a point of interest. Interval ticks are separate so a test can
// submit a move between the exact deadline and the next 250 ms display refresh.
async function advance(ms) {
  now += ms;
  for (const [id, task] of timers) {
    if (task.at > now) continue;
    timers.delete(id);
    task.fn();
  }
  for (let i = 0; i < 8; i++) await Promise.resolve();
}
function tick() { for (const fn of intervals.values()) fn(); }
const noop = () => {}, none = () => null;
const doc = globalThis.document = Object.assign(new EventTarget(), {
  hidden: false, querySelector: none, querySelectorAll: () => []
});
function hide(hidden) {
  doc.hidden = hidden;
  doc.dispatchEvent(new Event('visibilitychange'));
}
globalThis.matchMedia = () => ({ matches: true });
globalThis.history = { replaceState: noop };
globalThis.sessionStorage = { getItem: none };
const element = (tag, attrs = {}, ...children) => ({
  tag, ...attrs, children, dataset: {},
  replaceChildren(...list) { this.children = list; },
  append(...list) { this.children.push(...list); },
  prepend(...list) { this.children.unshift(...list); },
  scrollIntoView: noop, querySelector: none, querySelectorAll: () => [],
  setAttribute: noop, addEventListener: noop, toggleAttribute: noop,
  style: { setProperty: noop, getPropertyValue: none },
  classList: { add: noop, remove: noop, toggle: noop }
});
const nodes = new Map();
function $(name) {
  if (!nodes.has(name)) nodes.set(name, element('div'));
  return nodes.get(name);
}
const board = {
  set(properties) {
    Object.assign(this, properties);
    if (animation && properties.last) {
      const ms = animation;
      animation = 0;
      return new Promise(resolve => setTimeout(resolve, ms));
    }
  },
  setAlerts: noop, clearMarks: noop, setTension: noop, clearArrows: noop,
  render: noop, arrow: noop, startFx: noop, mark: noop
};
class Cancelled extends Error {}
const bot = {
  busy: false, ensure: noop,
  cancel() {
    if (this.busy) this.reject(new Cancelled());
    this.busy = false;
  },
  ask() {
    return new Promise((resolve, reject) => {
      this.busy = true;
      this.reject = reject;
      this.finish = move => {
        this.busy = false;
        resolve({ move, book: true });
      };
    });
  }
};
let points = 0;
const results = [];
const X = {
  Chess, Cancelled, lang: 'ru', t: k => pick(T[k], 'ru') || k, pick, prefix,
  PUZZLES, PLAYERS, COVERS: [], puzzleState: ['open', 'open', 'open'],
  app: $('app'), h: element, board, bot, $, head: $('head'), panel: $('panel'),
  rating: { get: () => ({ r: 1500 }), known: () => false, update: noop },
  repStore: { chosen: none }, respect: { add: n => { points += n; } },
  cityEarn: { add: noop }, badges: { earn: noop }, voice: { say: noop }, sound: { play: noop },
  logStore: { game: noop }, gameId: () => 'test-game', THUMB: {}, ic: noop, loadEco: noop, stopReview: noop,
  clearResult: noop, hideHud: noop, simbaPeek: noop, simbaNap: noop, renderHud: noop,
  openingInfo: none, catPop: noop, catLeap: noop, showNextSteps: noop, showResult: mood => results.push(mood),
  banner: noop, figurine: noop, moveWords: noop, announce: noop, sanText: noop,
  savePuzzles: noop, simbaLineMove: none
};
const { PlayController } = (await load(overlay, 'feat/play.js')).default(X);
const { PuzzleController } = (await load(overlay, 'feat/puzzle.js')).default(X);
function reset() {
  X.controller?.destroy();
  X.controller = null;
  timers.clear();
  intervals.clear();
  hide(false);
  now = points = animation = 0;
  results.length = 0;
  X.puzzleState.fill('open');
  delete X.app.dataset.verified;
}
function game(colour = 'w', clock = '5+3') {
  const c = X.controller = new PlayController();
  c.settings = { clock, colour, level: 'novice', thoughts: false, threats: false, adaptive: false };
  c.start();
  return c;
}
const puzzle = i => X.controller = new PuzzleController(i);
const e4 = c => c.onMove({ from: 'e2', to: 'e4' });
const knight = c => c.onMove({ from: 'g1', to: 'f3' });
const wrong = c => c.onMove({ from: 'c5', to: 'b5' });
async function reply(move = 'e7e5') {
  bot.finish(move);
  await advance(500);
}
async function opening(clock) {
  const c = game('w', clock);
  await e4(c);
  await reply();
  return c;
}
let passed = 0, failed = 0;
async function test(name, fn) {
  reset();
  try {
    await fn();
    console.log('PASS', name);
    passed++;
  } catch (e) {
    console.log('FAIL', name, '|', e.message.replace(/\s+/g, ' '));
    failed++;
  }
}
await test('5+3 starts after first human move and increments once', async () => {
  const c = await opening();
  assert.deepEqual([c.clock.run, c.clock.w, c.clock.b], ['w', 300000, 302500]);
});
await test('5+3 is idle before the first human move as Black', async () => {
  const c = game('b');
  await reply('e2e4');
  await advance(301000);
  tick();
  assert.deepEqual([c.over, c.clock.run, c.clockLeft('b')], [null, null, 300000]);
  await c.onMove({ from: 'e7', to: 'e5' });
  assert.equal(c.clock.run, 'w');
});
await test('visibility pause on player turn', async () => {
  const c = await opening();
  await advance(1000);
  hide(true);
  await advance(30000);
  tick();
  assert.deepEqual([c.clock.run, c.clock.held, c.clockLeft('w')], [null, 'w', 299000]);
  hide(false);
  assert.equal(c.clock.run, 'w');
});
await test('background reply can never flag a hidden player', async () => {
  const c = game();
  await e4(c);
  hide(true);
  await reply();
  await advance(301000);
  tick();
  assert.deepEqual([c.over, c.clock.run, c.clockLeft('w')], [null, null, 300000]);
});
await test('resume uses current chess turn after a background reply', async () => {
  const c = game();
  await e4(c);
  await advance(100);
  hide(true);
  await reply();
  await advance(5000);
  hide(false);
  assert.equal(c.clock.run, c.chess.turn());
  assert.equal(c.clockLeft('b'), 302900);
});
await test('move accepted 100 ms before timeout survives a 330 ms animation', async () => {
  const c = await opening();
  await advance(299900);
  animation = 330;
  const p = knight(c);
  await advance(250);
  tick();
  await advance(80);
  await p;
  assert.deepEqual([c.over, c.clock.w, c.clock.run], [null, 3100, 'b']);
});
await test('late move before next display refresh is rejected', async () => {
  const c = await opening();
  await advance(300001);
  await knight(c);
  assert.equal(c.chess.history().length, 2);
  assert.equal(c.over, X.t('timeOut'));
});
await test('ordinary timeout ends play', async () => {
  const c = await opening();
  await advance(300001);
  tick();
  assert.equal(c.over, X.t('timeOut'));
});
await test('a result remains visible when still on the same game', async () => {
  const c = game();
  c.resign();
  await advance(450);
  assert.deepEqual(results, ['youWin']);
});
await test('a timeout cannot cover the next screen', async () => {
  const c = game();
  c.flag(); c.destroy(); X.controller = null;
  await advance(500);
  assert.deepEqual(results, []);
});
await test('a resignation cannot cover the review of the same game', async () => {
  const c = game();
  c.resign(); X.app.dataset.phase = 'review';
  await advance(500);
  assert.deepEqual(results, []);
});
await test('mate followed by opening the daily puzzle never covers that puzzle', async () => {
  const c = game();
  c.chess.load('7k/8/5K2/8/8/8/8/6Q1 w - - 0 1');
  c.chess.move('Qg7#');
  assert.ok(c.checkOver());
  c.destroy(); X.controller = null; X.app.dataset.phase = 'puzzle';
  await advance(2000);
  assert.deepEqual(results, []);
});
await test('rematch with another result cannot show the previous result', async () => {
  const c = game();
  c.resign(); c.start(); c.flag();
  await advance(500);
  assert.deepEqual(results, ['simbaWins']);
});
await test('undo while engine is pending restores idle clocks', async () => {
  const c = game();
  await e4(c);
  c.undo();
  await advance(20000);
  assert.deepEqual([c.chess.history(), c.clock.run, c.clockLeft('b')], [[], null, 300000]);
});
await test('undo a full turn restores both clock balances', async () => {
  const c = await opening();
  await advance(8000);
  await knight(c);
  await reply('b8c6');
  c.undo();
  assert.deepEqual([c.chess.history(), c.clock.run, c.clock.w, c.clock.b], [['e4','e5'], 'w', 300000, 302500]);
});
await test('undo during the player animation cannot resurrect the bot', async () => {
  const c = await opening();
  animation = 330;
  const p = knight(c);
  c.undo();
  await advance(400);
  await p;
  assert.deepEqual([bot.busy, c.clock.run, c.chess.history()], [false, 'w', ['e4', 'e5']]);
});
await test('untimed game still supports undo', async () => {
  const c = await opening('none');
  c.undo();
  assert.deepEqual([c.clock, c.chess.history()], [null, []]);
});
for (let i = 0; i < PUZZLES.length; i++) {
  await test('Jerusalem position ' + (i + 1) + ' has the expected FEN and award', async () => {
    const x = puzzle(i);
    await x.onMove(PUZZLES[i]);
    assert.deepEqual([x.chess.fen(), X.puzzleState[i], points], [PUZZLES[i].after, 'solved', 50]);
  });
}
await test('wrong move reverts and accepts a correct retry', async () => {
  const x = puzzle(0);
  await wrong(x);
  await advance(1100);
  await x.onMove(PUZZLES[0]);
  assert.deepEqual([X.puzzleState[0], x.chess.fen()], ['solved', PUZZLES[0].after]);
});
await test('wrong queen capture then immediate reveal', async () => {
  const x = puzzle(0);
  await wrong(x);
  const result = x.reveal();
  await advance(650);
  await result;
  await advance(450);
  assert.deepEqual([x.chess.history(), X.puzzleState[0], points], [['Nxb5'], 'revealed', 10]);
});
await test('double reveal should reveal once', async () => {
  const x = puzzle(0);
  const first = x.reveal(), second = x.reveal();
  await advance(650);
  await Promise.all([first, second]);
  assert.deepEqual([x.chess.history(), points], [['Nxb5'], 10]);
});
await test('leave position 1 during reveal without touching position 2', async () => {
  const x = puzzle(0);
  const result = x.reveal();
  x.go(1);
  await advance(650);
  await result;
  assert.deepEqual([x.chess.history(), X.puzzleState[1], points], [[], 'open', 0]);
});
await test('leave position 1 during solving animation without crediting position 2', async () => {
  const x = puzzle(0);
  animation = 320;
  const result = x.onMove(PUZZLES[0]);
  x.go(1);
  await advance(400);
  await result;
  assert.deepEqual([x.chess.history(), X.puzzleState[1], points], [[], 'open', 0]);
});
await test('a stale wrong move cannot roll back the next puzzle', async () => {
  const x = puzzle(0);
  animation = 320;
  const result = wrong(x);
  x.go(1);
  await advance(400);
  await result;
  const reveal = x.reveal();
  await advance(650);
  await reveal;
  await advance(500);
  assert.deepEqual([x.chess.fen(), board.interactive], [PUZZLES[1].after, false]);
});
reset();
console.log('TOTAL', passed + failed, 'PASS', passed, 'FAIL', failed);
process.exitCode = failed ? 1 : 0;
