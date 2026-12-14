// node test/motion188.mjs. Real reconciliation + chess.js, synthetic Web Animations.
// No browser, network, DOM renderer or wall-clock delays.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {Chess} from 'chess.js';
globalThis.__SIMBA_NATIVE__ = true;
Object.defineProperty(globalThis, 'localStorage', {configurable:true, value:{getItem:()=>null}});
const hook = registerHooks({load(url, ctx, next) {
  return /\.(mp3|webp)\?url$/.test(url) ? {format:'module', shortCircuit:true, source:'export default ""'} : next(url, ctx);
}});
const {Board} = await import('../src/board.js');
const {sound} = await import('../src/sound.js');
hook.deregister();
const preference = Object.assign(new EventTarget(), {matches:false});
globalThis.matchMedia = () => preference;
globalThis.window = new EventTarget();
globalThis.document = Object.assign(new EventTarget(), {hidden:false, documentElement:{dataset:{}}, createElement:node});
const timers = new Map();
let seq = 0, log = [], played = [];
sound.play = name => played.push(name);
globalThis.setTimeout = (fn, ms) => { timers.set(++seq, {fn,ms}); return seq; };
globalThis.clearTimeout = id => timers.delete(id);
function tick(ms) {
  for (const [id, timer] of [...timers]) if (timer.ms <= ms && timers.delete(id)) timer.fn();
}
function node() {
  const list = new Set();
  return {
    children:[], style:{}, dataset:{}, classList:{add:c=>list.add(c), remove:c=>list.delete(c), contains:c=>list.has(c)},
    append(el) { el.parent = this; this.children.push(el); },
    remove() { this.parent.children = this.parent.children.filter(c=>c!==this); },
    animate(frames, opts) {
      assert.ok(!/NaN|Infinity|undefined/.test(JSON.stringify(frames)));
      assert.ok(opts.duration + opts.delay <= 580);
      let end, cancel;
      const finished = new Promise((yes,no) => { end = yes; cancel = no; });
      const a = {finished, cancel, end, frames, opts, el:this};
      log.push(a);
      return a;
    }
  };
}
const codeMap = chess => new Map(chess.board().flat().filter(Boolean).map(p => [p.square, p.color+p.type]));
function fixture(fen, orientation='w', arcade=false) {
  log = []; played = [];
  const chess = new Chess(fen);
  const b = Object.assign(Object.create(Board.prototype), {
    orientation, chess, running:new Set(), first:true, root:{closest:()=>arcade}, layer:node(), els:new Map(),
    makePiece(code,sq) {
      const el = node(); el.dataset.code = code; el.style.transform = this.tf(sq); this.layer.append(el); return el;
    },
    checkFx() { played.push('checkFx'); },
    render() { this.reconcile(codeMap(chess)); },
    move(san) { chess.move(san); this.render(); }
  });
  b.render();
  log.length = 0;
  return b;
}
async function clean(b) {
  for (const a of log) a.end();
  await new Promise(setImmediate);
  tick(1000);
  await new Promise(setImmediate);
  assert.equal(b.running.size, 0);
  assert.equal(b.stopFlight, undefined);
  assert.equal(b.layer.children.length, b.els.size);
  assert.equal(timers.size, 0);
  assert.deepEqual(new Map([...b.els].map(([sq, el])=>[sq,el.dataset.code])), codeMap(b.chess));
  for (const [sq,el] of b.els) {
    assert.equal(el.style.transform,b.tf(sq));
    assert.ok(!el.classList.contains('moving') && b.layer.children.includes(el));
  }
}
for (const side of ['w','b']) {
  const b = fixture(undefined, side);
  b.move('Nf3');
  assert.equal(b.running.size,1);
  const a = [...b.running][0];
  assert.equal(a.opts.duration,330);
  const shadow = log.find(a=>a.el.className.includes('flight-shadow'));
  const y = frame => parseFloat(frame.transform.split(',')[1]);
  assert.ok(y(shadow.frames[5])-y(a.frames[5]) >= 65);
  assert.ok(log.some(a=>a.el.className.includes('flight-tail')));
  const stop = b.stopFlight;
  b.render(); // mark repaint should not abort or start a second move
  assert.equal(stop, b.stopFlight);
  tick(300);
  assert.deepEqual(played,['move']);
  await clean(b);
}
for (const side of ['w','b']) {
  const b = fixture('r3k2r/8/8/8/8/8/8/R3K2R '+side+' KQkq - 0 1', side);
  b.move(side==='w' ? 'O-O' : 'O-O-O');
  assert.equal(b.running.size, 2);
  assert.ok([...b.running].find(a=>a.el.dataset.code[1]==='r').opts.delay > 0);
  tick(400);
  assert.equal(played[0], 'castle');
  await clean(b);
}
for (const [fen,san,taken] of [
  ['4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 12','exd6','d5'],
  ['4k3/8/3p4/4P3/8/8/8/4K3 w - - 0 12','exd6','d6'],
  ['1r2k3/P7/8/8/8/8/8/4K3 w - - 0 12','axb8=Q+','b8']
]) {
  const b = fixture(fen);
  const victim = b.els.get(taken);
  b.move(san);
  assert.ok(log.some(a=>a.el===victim));
  assert.ok(!log.some(a=>a.el.className==='shard'));
  tick(310);
  assert.equal(played[0], san.includes('=') ? 'promote' : 'capture');
  await clean(b);
}
{
  const b = fixture();
  const el = b.els.get('e2');
  const drop = el.dragFrom = 'translate(400%,380%) scale(1.2)';
  b.move('e4');
  assert.equal([...b.running][0].frames[0].transform,drop);
  assert.equal([...b.running][0].opts.duration,138);
  assert.equal(el.dragFrom,undefined);
  b.chess.undo(); b.render();
  tick(370);
  assert.deepEqual(played,['move']);
  await clean(b);
}
for (const what of ['hidden','pause','pagehide','preference','lite']) {
  const b = fixture('1r2k3/P7/8/8/8/8/8/4K3 w - - 0 12');
  b.move('axb8=N');
  if (what==='hidden') document.dispatchEvent(new Event('visibilitychange'));
  if (what==='pause') document.dispatchEvent(new Event('pause'));
  if (what==='pagehide') window.dispatchEvent(new Event('pagehide'));
  if (what==='lite') window.dispatchEvent(new Event('simba-lite'));
  if (what==='preference') preference.dispatchEvent(new Event('change'));
  assert.equal(b.stopFlight,undefined);
  assert.equal(b.layer.children.length,b.els.size);
  assert.equal(b.els.get('b8').dataset.code,'wn');
  await clean(b);
  assert.equal(played.length,0);
}
for (const what of ['hidden','preference','lite','drill']) {
  document.hidden = what==='hidden';
  preference.matches = what==='preference';
  document.documentElement.dataset.lite = what==='lite' ? 'chosen' : '';
  const b = fixture(undefined, 'w', what==='drill');
  b.els.get('e2').dragFrom = 'unused';
  b.move('e4');
  assert.equal(log.length,0);
  assert.equal(b.els.get('e4').dragFrom,undefined);
  await clean(b);
}
{
  const b = fixture();
  for (let i=0;i<80;i++) {
    b.move('Nf3');
    b.chess.undo(); b.render();
    assert.ok(b.layer.children.length <= 36);
  }
  await clean(b);
}
console.log('PASS 188 motion: both orientations, both castles, captures, en passant, promotion, drop, rapid undo, suspension, reduced motion, lite, timed drills.');
