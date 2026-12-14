// node test/history191.mjs [../review190] — actual PlayController + chess.js,
// fake view, immediate scripted bot. Times exclude engine search and rendering.
import {strict as assert} from 'node:assert';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {Chess} from 'chess.js';
import makePlay from '../src/feat/play.js';

const noop = () => {}, none = () => null;
globalThis.document = {hidden: false, documentElement: {dataset: {}}};
globalThis.setTimeout = fn => { fn(); return 1; };
const start = new Chess().fen();
function fixture(factory, native = true) {
  globalThis.__SIMBA_NATIVE__ = native;
  const counts = {rows: 0, layouts: 0, engineReads: 0};
  class Engine extends Chess {
    history(...args) { counts.engineReads++; return super.history(...args); }
  }
  const h = (tag, attrs = {}, ...kids) => {
    if (tag === 'li') counts.rows++;
    return {
      tag, ...attrs, children: kids, querySelector: none, style: {setProperty: noop},
      classList: {add: noop, remove: noop, toggle: noop},
      replaceChildren(...nodes) { this.children = nodes; },
      append(...nodes) { this.children.push(...nodes); },
      get scrollHeight() { counts.layouts++; return this.children.length; },
      get lastChild() { return this.children.at(-1); },
      removeChild(node) { assert.equal(this.children.pop(), node); }
    };
  };
  const X = {
    Chess: Engine, h, $: () => h('div'), app: {toggleAttribute: noop, dataset: {}},
    t: key => key, board: {set: noop, setAlerts: noop, clearArrows: noop, pulse: noop, arrow: noop},
    bot: {cancel: noop, ask: async (fen, level, line) => {
      X.line = line;
      return {move: X.next, book: true};
    }},
    // Same history access as the capture HUD, no rendering work.
    renderHud: game => game.history({verbose: true}).filter(m => m.captured),
    figurine: san => san, openingInfo: none, clearResult: noop, simbaPeek: noop,
    voice: {say: noop}, sound: {play: noop}, catPop: noop, announce: noop, moveWords: noop,
    repStore: {chosen: none}, simbaLineMove: none, explainText: none, flyCapture: noop,
    hideHud: noop, openReview: noop
  };
  const {PlayController} = factory(X);
  const p = X.controller = Object.assign(Object.create(PlayController.prototype), {
    token: 0, settings: {adaptive: false, threats: false}, level: 'club',
    movesList: h('ol'), status: h('p'), undoBtn: {}, hintBtn: {}, whyEl: h('div'), napWatch: noop
  });
  p.testPosition(start, 'w');
  return {p, X, counts};
}
function same(p, ref) {
  const c = p.chess;
  assert.equal(c.fen(), ref.fen());
  assert.deepEqual(c.history(), ref.history());
  assert.deepEqual(c.history({verbose: true}), ref.history({verbose: true}));
  assert.equal(c.isThreefoldRepetition(), ref.isThreefoldRepetition());
  assert.equal(c.isGameOver(), ref.isGameOver());
  assert.equal(c.pgn(), ref.pgn());
}
const {p, X} = fixture(makePlay);
const c = p.chess;
for (const [fen, sequence] of [
  [start, 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7'],
  [start, 'e4 a6 e5 d5 exd6'],
  [start, 'Nf3 Nf6 Ng1 Ng8 Nf3 Nf6 Ng1 Ng8'],
  [start, 'f3 e5 g4 Qh4#'],
  ['4k3/P7/8/8/8/8/8/4K3 w - - 0 32', 'a8=Q+'],
  ['4k3/8/8/8/8/8/p7/4K3 b - - 0 17', 'a1=N']
]) {
  const ref = new Chess(fen);
  c.load(fen);
  same(p, ref);
  for (const san of sequence.split(' ')) {
    ref.move(san);
    const move = c.move(san);
    assert.equal(c.history({verbose: true}).at(-1).isCapture(), move.isCapture());
    move.san = c.history({verbose: true})[0].san = 'edited';
    c.history().pop();
    same(p, ref);
  }
  while (ref.undo()) { c.undo(); same(p, ref); }
  assert.equal(c.undo(), null);
}
c.reset(); c.move('e4'); c.move('e5'); p.update();
const oldRow = p.movesList.children[0];
c.move('Nf3'); p.update(); c.undo(); c.move('Bc4'); p.update();
assert.equal(p.movesList.children[0], oldRow);
assert.equal(p.movesList.children[1].children[1], 'Bc4');
assert.throws(() => c.move('a5a4'));
assert.deepEqual(c.history(), ['e4','e5','Bc4']);
X.next = 'b8c6';
await p.botTurn();
assert.deepEqual(X.line, c.history({verbose: true}).slice(0, -1).map(m => m.before));
assert.equal(c.history().at(-1), 'Nc6');
X.next = 'g1f3';
await p.hint();
assert.deepEqual(X.line, c.history({verbose: true}).map(m => m.before));
p.clock = {frames: Array.from({length: 5}, (_,i) => ({w: 12000-i, b: 10000-i, started: false}))};
p.undo();
assert.equal(p.clock.frames.length, 3);
assert.equal(p.clock.w, 11998);
assert.equal(p.movesList.children.length, 1);
p.clock = null;
c.move('Nf3'); p.undo();
assert.deepEqual(c.history(), ['e4','e5']);
c.loadPgn('1. c4 c5 2. Nc3 Nc6');
assert.deepEqual(c.history(), ['c4','c5','Nc3','Nc6']);
c.undo(); c.move('Nf6'); p.update();
assert.deepEqual(c.history(), ['c4','c5','Nc3','Nf6']);
// Two lines reaching the same FEN at the same ply must keep their own order.
c.reset();
for (const san of ['Nf3','Nf6','Nc3','Nc6']) c.move(san);
p.update();
const transposition = c.fen();
c.loadPgn('1. Nc3 Nc6 2. Nf3 Nf6');
p.update();
assert.equal(c.fen(), transposition);
assert.equal(p.movesList.children[0].children[1], 'Nc3');
assert.equal(p.movesList.children[1].children[2], 'Nf6');
p.testPosition(start,'w');
assert.equal(p.lastMove(), null);
assert.equal(p.movesList.children.length, 0);
const imported = new Chess();
imported.loadPgn('1. c4 c5 2. Nc3 Nc6');
p.importGame(imported,'w','Recorded game');
assert.equal(p.chess, imported);
assert.deepEqual(p.lastMove(), {from:'b8', to:'c6'});
assert.equal(fixture(makePlay, false).p.chess.constructor.name, 'Engine');
console.log('PASS legal moves, FEN, SAN, PGN, repetition, mate, castle, en passant, promotion, branches, clock, hints, bot, imports and web isolation');

const ref = new Chess(), sequence = [];
let seed = 191;
for (let i=0; i<80; i++) {
  assert(!ref.isGameOver());
  const legal = ref.moves();
  seed = (seed * 1664525 + 1013904223) >>> 0;
  sequence.push(ref.move(legal[seed % legal.length]).san);
}
async function measure(factory, native) {
  const {p, counts, X} = fixture(factory, native);
  for (const san of sequence) p.chess.move(san);
  p.update();
  const cases = {};
  async function run(name, n, task) {
    for (const key of Object.keys(counts)) counts[key] = 0;
    const at = performance.now();
    for (let i=0; i<n; i++) await task();
    cases[name] = {n, ms: +(performance.now()-at).toFixed(2), ...counts};
  }
  await run('refresh80', 12, () => p.update());
  X.next = ref.history({verbose:true}).at(-1).lan;
  await run('reply80', 8, () => { p.chess.undo(); return p.botTurn(); });
  assert.equal(p.chess.fen(), ref.fen());
  await run('undo80to0', 40, () => p.undo());
  assert.equal(p.chess.fen(), start);
  assert.equal(p.movesList.children.length, 0);
  return cases;
}
const old = process.argv[2] && (await import(pathToFileURL(resolve(process.argv[2], 'src/feat/play.js')))).default;
console.log(old ? '190 native' : 'Web baseline', await measure(old || makePlay, !!old));
const result = await measure(makePlay, true);
console.log('191 native', result);
for (const run of Object.values(result)) assert.equal(run.engineReads, 0);
assert.equal(result.refresh80.rows + result.refresh80.layouts, 0);
assert.equal(result.reply80.rows, 16);
assert.equal(result.undo80to0.rows, 0);
