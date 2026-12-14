// node test/board184.mjs — board feedback with a synthetic DOM and deterministic timers.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

let reduced = false, arcade = false, animations = 0, timer = 0;
const timers = new Map();
function node() {
  return {
    children: [], style: {}, dataset: {}, classList: {contains: () => false},
    append(child) { child.parent = this; this.children.push(child); },
    remove() { if (this.parent) this.parent.children = this.parent.children.filter(n => n !== this); },
    animate() { animations++; return {finished: Promise.resolve()}; }
  };
}
function expire() {
  for (const [id, fn] of [...timers]) { timers.delete(id); fn(); }
}
const document = {createElement: node, hidden: false};
const source = readFileSync('src/board.js', 'utf8');
const css = readFileSync('src/style.css', 'utf8');
// Skip the Vite-only imports as in mobile-promotion.mjs.
const Board = vm.runInNewContext(source.slice(source.indexOf('const FILES ='))
  .replaceAll('export function', 'function').replace('export class', 'class') + '\nBoard', {
    document, matchMedia: () => ({matches: reduced}),
    setTimeout(fn) { timers.set(++timer, fn); return timer; },
    clearTimeout: id => timers.delete(id)
  });
const b = Object.assign(Object.create(Board.prototype), {
  root: Object.assign(node(), {closest: s => arcade && s === '[data-arcade="run"]'}),
  fx: node(), orientation: 'w', first: false, els: new Map(), promo: {hidden: true},
  chess: {isCheckmate: () => false}, layout() {}, render() {}, makePiece: node
});

// The effect must never pick up styles of the modal picker.
b.burst('a8', 'promo');
assert.equal(b.fx.children[0].className, 'burst crown');
assert.ok(animations > 0);
assert.doesNotMatch(css, /\.burst\.promo\b/);
assert.match(css, /\.burst\.crown \.ring/);
assert.match(css, /\.promo \.promo-choice/);
expire();
animations = 0;
arcade = true;
b.burst('a8', 'promo');
assert.equal(b.cue.className, 'board-cue earned');
assert.equal(b.cue.style.top, '0%');
for (let i = 0; i < 32; i++) b.burst('h1', 'hit');
assert.equal(b.cue.className, 'board-cue hit');
assert.equal(b.cue.style.left, '87.5%');
assert.equal(b.fx.children.length, 1);
assert.equal(timers.size, 1);
b.els.set('e2', node());
b.set({orientation: 'b'});
assert.equal(b.fx.children.length, 0);
assert.equal(timers.size, 0);
b.reset = true;
b.reconcile(new Map([['a8', 'wq']]));
assert.ok(b.els.has('a8'));
assert.equal(animations, 0, 'No spin, entrance or particles during timed drills');

arcade = false;
reduced = true;
b.burst('a8', 'promo');
assert.equal(b.fx.children.length, 0);
b.burst('a8', 'reward');
assert.equal(b.cue.className, 'board-cue earned');
assert.equal(b.cue.style.left, '87.5%');
assert.equal(b.cue.style.top, '87.5%');
assert.equal(animations, 0);
assert.match(css, /@media \(prefers-reduced-motion:no-preference\)\{\s*html:not\(\[data-lite\]\) \.fx-layer \.board-cue\{animation:boardCue/);
expire();
assert.equal(b.fx.children.length, 0);
reduced = false;
b.set({orientation: 'w'});
assert.equal(animations, 1, 'Normal board rotation still runs');
b.burst('d4', 'reward');
b.set({chess: {}});
assert.equal(b.fx.children.length, 0);
document.hidden = true;
b.burst('a8', 'hit');
assert.equal(timers.size, 0);
console.log('PASS board184: promotion, rapid cues, orientation, timers, motion preferences and timed drills');
