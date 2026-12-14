// node test/flight192.mjs (Node 22.15+). Production Board + phoneMove + chess.js.
// Manual WAAPI clock. Counts are calls and live elements, never measured FPS.
import assert from 'node:assert/strict';
import {getEventListeners} from 'node:events';
import {registerHooks} from 'node:module';
import {Chess} from 'chess.js';

globalThis.__SIMBA_NATIVE__ = true;
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>null}});
const hook = registerHooks({load(url, ctx, next) {
  return url.endsWith('?url') ? {format:'module',shortCircuit:true,source:'export default ""'} : next(url,ctx);
}});
const {Board} = await import('../src/board.js');
const {sound} = await import('../src/sound.js');
hook.deregister();

let time = 0, seq = 0, stall = false, pending = 0;
const live = new Set(), timers = new Map(), sounds = [];
const counts = {
  moves:0, undos:0, interrupted:0, animations:0, cancelled:0,
  peakLayerExtras:0, peakLayerAnimations:0, peakBoardExtras:0, peakBoardAnimations:0
};
sound.play = kind => sounds.push(kind);
globalThis.setTimeout = (fn, ms = 0) => {
  assert.ok(Number.isFinite(ms) && ms >= 0);
  timers.set(++seq,{fn, at:time + ms});
  return seq;
};
globalThis.clearTimeout = id => timers.delete(id);
const drain = () => new Promise(resolve=>setImmediate(resolve));
async function advance(ms) {
  const until = time + ms;
  await drain();
  for (let i=0; ; i++) {
    const next = [...timers].sort((a,b) => a[1].at - b[1].at)[0];
    if (!next || next[1].at > until) break;
    assert.ok(i < 1000,'runaway timer');
    timers.delete(next[0]); time = next[1].at; next[1].fn();
    await drain();
  }
  time = until;
}

class El extends EventTarget {
  constructor(tag) {
    super(); this.tag = tag; this.children = []; this.dataset = {}; this.attrs = new Map();
    this.style = {setProperty(k,v){this[k] = v;}, removeProperty(k){delete this[k];}};
    this.cls = new Set();
    this.classList = {
      add:(...names)=>names.forEach(k=>this.cls.add(k)), remove:(...names)=>names.forEach(k=>this.cls.delete(k)),
      contains:k=>this.cls.has(k), toggle:(k,yes=!this.cls.has(k))=>yes?this.cls.add(k):this.cls.delete(k)
    };
  }
  set className(s) { this.cls = new Set(s.split(/\s+/).filter(Boolean)); }
  get className() { return [...this.cls].join(' '); }
  set innerHTML(html) {
    // Retain the SVG root from pieceSVG so a light strip inside a piece
    // participates in the budget. The static <use> needs no DOM behaviour.
    for (const [,tag,cl] of html.matchAll(/<(small|i|line|svg) class="([^"]+)"/g)) {
      const el = new El(tag); el.className = cl; this.append(el);
    }
  }
  setAttribute(k,v) { if (k === 'class') this.className = v; this.attrs.set(k,String(v)); }
  getAttribute(k) { return this.attrs.get(k) ?? null; }
  hasAttribute(k) { return this.attrs.has(k); }
  removeAttribute(k) { this.attrs.delete(k); }
  toggleAttribute(k,on) { if (on) this.setAttribute(k,''); else this.removeAttribute(k); }
  append(...kids) { for (const el of kids) { el.remove(); el.parentElement = this; this.children.push(el); } }
  prepend(el) { el.remove(); el.parentElement = this; this.children.unshift(el); }
  remove() {
    const arr = this.parentElement?.children;
    if (arr) arr.splice(arr.indexOf(this),1);
    this.parentElement = null;
  }
  contains(el) { return el === this || !!el?.parentElement && this.contains(el.parentElement); }
  closest() { return null; }
  querySelectorAll(sel) {
    const hit = el => sel.startsWith('.') ? el.cls.has(sel.slice(1)) : el.tag === sel;
    return this.children.flatMap(c=>hit(c)?[c,...c.querySelectorAll(sel)]:c.querySelectorAll(sel));
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] ?? null; }
  getAnimations() { return [...live].filter(a=>a.el === this); }
  animate(frames, opts) {
    const start = time, endTime = opts.duration + (opts.delay ?? 0);
    assert.ok(Number.isFinite(endTime) && endTime > 0);
    assert.ok(frames.length >= 2 && !/NaN|Infinity|undefined/.test(JSON.stringify(frames)));
    let offset = 0;
    for (const f of frames) {
      if (f.offset != null) { assert.ok(f.offset >= offset && f.offset <= 1); offset = f.offset; }
      if (f.opacity != null) assert.ok(f.opacity >= 0 && f.opacity <= 1);
    }
    let done, abort, id;
    const a = {
      el:this, opts, frames, get currentTime(){return time - start;},
      effect:{getComputedTiming:()=>({endTime})},
      finished:new Promise((resolve,reject)=>{done=resolve;abort=reject;}),
      cancel() {
        if (!live.delete(a)) return;
        clearTimeout(id); counts.cancelled++;
        abort(new DOMException('Cancelled','AbortError')); a.oncancel?.();
      }
    };
    live.add(a); counts.animations++;
    if (!stall) id = setTimeout(()=>{ live.delete(a); done(); a.onfinish?.(); },endTime);
    return a;
  }
}
const preference = Object.assign(new EventTarget(),{matches:false});
globalThis.matchMedia = () => preference;
globalThis.window = new EventTarget();
globalThis.document = Object.assign(new EventTarget(),{
  documentElement:{dataset:{pieces:'enamel'}}, hidden:false, body:new El('body'),
  createElement:tag=>new El(tag), createElementNS:(_,tag)=>new El(tag)
});
const events = [[document,'visibilitychange'],[document,'pause'],[window,'pagehide'],[window,'simba-lite'],[preference,'change']];
function reset() {
  preference.matches = document.hidden = false;
  delete document.documentElement.dataset.lite;
}
function interrupt([host,type]) {
  if (type === 'visibilitychange') document.hidden = true;
  if (type === 'change') preference.matches = true;
  if (type === 'simba-lite') document.documentElement.dataset.lite = 'on';
  host.dispatchEvent(new Event(type));
  counts.interrupted++;
}
async function make(fen, orientation) {
  const host = new El('section'), root = new El('div');
  host.append(root);
  const b = new Board(root,{lang:'ru',onMove:assert.fail});
  const chess = new Chess(fen);
  await b.set({chess, orientation, mover:chess.turn(), interactive:true});
  sounds.length = 0;
  return b;
}
function verify(b, idle=false) {
  const pos = b.chess.board().flat().filter(Boolean);
  assert.equal(b.els.size,pos.length);
  for (const p of pos) {
    const el = b.els.get(p.square);
    assert.equal(el?.dataset.code,p.color+p.type,p.square);
    assert.equal(el.parentElement,b.layer);
    assert.equal(el.style.transform,b.tf(p.square));
    assert.equal(b.cells.get(p.square).dataset.piece,el.dataset.code);
    if (idle) {
      assert.ok(!el.classList.contains('moving') && !el.dragFrom);
      if (p.type === 'k' && !b.chess.isCheckmate()) assert.ok(!el.classList.contains('toppled'),'king down after undo');
      assert.ok(!el.hidden && el.style.visibility !== 'hidden' && el.style.display !== 'none','hidden survivor');
      const opacity = el.style.opacity;
      assert.ok(opacity == null || opacity === '' || Number(opacity) === 1, 'translucent survivor');
    }
  }
  const masks = b.layer.querySelectorAll('svg').reduce((n,svg)=>n+svg.children.length,0);
  assert.ok(masks <= 1,'old reflection still on a piece');
  const extras = b.layer.children.length - pos.length + masks;
  const allExtras = extras + b.fx.children.length + b.arrows.children.length;
  const inLayer = [...live].filter(a=>b.layer.contains(a.el));
  counts.peakLayerExtras = Math.max(counts.peakLayerExtras,extras);
  counts.peakLayerAnimations = Math.max(counts.peakLayerAnimations,inLayer.length);
  counts.peakBoardExtras = Math.max(counts.peakBoardExtras,allExtras);
  counts.peakBoardAnimations = Math.max(counts.peakBoardAnimations,live.size);
  assert.ok(extras <= 12 && inLayer.length <= 12, 'flight layers accumulated');
  assert.ok(allExtras <= 15 && live.size <= 17, 'board effects accumulated'); // caption + up to two beams
  if (!idle) return;
  assert.equal(extras,0,'orphan flight layers');
  assert.equal(b.fx.children.length,0,'orphan check caption');
  assert.equal(b.arrows.children.length,0,'orphan beam');
  assert.ok(!b.root.parentElement.classList.contains('danger'));
  assert.equal(live.size,0,'live animation after cleanup');
  assert.equal(pending,0,'unresolved Board.set');
  assert.equal(b.running.size,0);
  assert.equal(b.stopFlight,undefined);
  assert.equal(b.capture192,undefined,'capture still reserved for the tray');
  assert.equal(b.check192,undefined,'unreleased check effects');
  assert.equal(timers.size,0,'timer leak');
  for (const [host,type] of events) assert.equal(getEventListeners(host,type).length,0,'listener leak '+type);
}
function step(b,san) {
  if (san) counts.moves++; else counts.undos++;
  const m = san ? b.chess.move(san) : b.chess.undo();
  assert.ok(m);
  pending++;
  b.set({mover:b.chess.turn(), last:san ? m : null}).then(()=>pending--);
  verify(b);
  return m;
}
const cases = [
  ['4k3/8/8/3p4/8/2N5/8/4K3 w - - 0 1','Nxd5'],
  ['4k3/8/2n5/8/3P4/8/8/4K3 b - - 0 1','Nxd4'],
  ['4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 12','exd6'],
  ['4k3/8/8/8/3Pp3/8/8/4K3 b - d3 0 12','exd3'],
  ['1r2k3/P7/8/8/8/8/8/4K3 w - - 0 12','axb8=N'],
  ['4k3/8/8/8/8/8/p7/1R2K3 b - - 0 12','axb1=B'],
  ['r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1','O-O'],
  ['r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1','O-O-O'],
  ['1r2k3/P7/8/8/8/8/8/4K3 w - - 0 12','axb8=Q+'],
  ['4k3/8/8/8/8/8/p7/1R2K3 b - - 0 12','axb1=Q+'],
  ['4k3/8/8/1p6/8/8/4B3/K3R3 w - - 0 1','Bxb5+'], // bishop + discovered rook check
  ['7k/6r1/5KQ1/8/8/8/8/8 w - - 0 1','Qxg7#'],
  ['8/8/8/8/8/5kq1/6R1/7K b - - 0 1','Qxg2#']
];
for (const orientation of ['w','b']) for (const [fen,san] of cases) {
  const b = await make(fen,orientation);
  const move = step(b,san);
  const reflections = b.layer.querySelectorAll('svg').filter(svg=>svg.children.length);
  assert.equal(reflections.length,1,'missing enamel reflection');
  const slot = b.capture192;
  let transfers = 0, disposed = 0;
  const register = () => { slot.onLand = () => { transfers++; return () => disposed++; }; };
  if (move.captured) {
    assert.equal(slot.from,move.from);
    assert.equal(slot.to,move.to);
    assert.equal(slot.square,move.isEnPassant() ? move.to[0]+move.from[1] : move.to);
    if (orientation === 'w') register();
  } else assert.equal(slot,undefined);
  // Reconciliation can insert the rook first, but contact follows the king.
  const hit = [...b.running].find(a=>!a.opts.delay).opts.duration * .78;
  assert.ok(hit > 0);
  const flight = b.stopFlight, n = counts.animations;
  b.mark('d4','hint'); b.clearMarks();
  assert.equal(b.stopFlight,flight);
  assert.equal(counts.animations,n,'mark replayed the move');
  assert.equal(transfers,0,'premature handoff');
  await advance(hit+1); verify(b);
  if (move.captured) {
    if (orientation === 'b') register(); // tray installed after contact
    register();
    assert.equal(transfers,1,'capture must transfer once');
  }
  if (b.chess.inCheck()) {
    assert.equal(b.fx.children.length,1,'missing check caption');
    const rays = b.chess.isCheckmate() ? 0 : san === 'Bxb5+' ? 2 : 1;
    assert.equal(b.arrows.children.length,rays,'wrong number of check beams');
  }
  await advance(2000); verify(b,true);
  if (move.captured) {
    assert.equal(disposed,1,'capture handoff not released exactly once');
    register();
    assert.equal(transfers,1,'late subscriber revived capture');
  }
  const soundName = san.includes('=')?'promote':san.startsWith('O')?'castle':'capture';
  assert.deepEqual(sounds,b.chess.inCheck()?[soundName,'check']:[soundName]);
  step(b); await advance(2000); verify(b,true);
  assert.equal(b.chess.fen(),fen);

  for (const event of [events[0],events[3],events[4]]) {
    interrupt(event);
    const start = counts.animations;
    step(b,san); step(b); await drain(); verify(b,true);
    assert.equal(counts.animations,start,'effects started in reduced mode');
    reset();
  }
  for (const when of [0, hit-1, hit+1, hit+95, 900]) {
    for (const event of events) {
      sounds.length = 0;
      step(b,san);
      let sent = 0, removed = 0;
      if (move.captured) b.capture192.onLand = () => { sent++; return () => removed++; };
      await advance(when); verify(b);
      const atStop = sounds.slice();
      assert.equal(atStop[0],when < hit ? undefined : soundName,'sound out of sync with contact');
      interrupt(event); interrupt(event);
      await drain(); verify(b,true);
      reset(); await advance(2000);
      assert.deepEqual(sounds,atStop,'stale sound '+event[1]);
      assert.equal(sent,Number(!!move.captured && when >= hit),'stale or lost transfer');
      assert.equal(removed,sent,'orphan tray transfer');
      step(b); await advance(2000); verify(b,true);
    }
    step(b,san); await advance(when); step(b);
    assert.equal(b.fx.children.length,0,'stale caption after undo at '+when);
    assert.equal(b.arrows.children.length,0,'stale beam after undo at '+when);
    assert.ok(!b.root.parentElement.classList.contains('danger'));
    await advance(2000); verify(b,true);
  }
  for (let i=0; i<16; ++i) { step(b,san); step(b); }
  await advance(2000); verify(b,true);
}

for (const orientation of ['w','b']) {
  const b = await make(undefined,orientation);
  const line = ['e4','d5','exd5','Qxd5','Nc3','Qe5+'];
  for (let pass=0; pass<8; ++pass) {
    for (const move of line) { step(b,move); await advance(21); }
    for (const move of line) { step(b); await advance(12); }
  }
  await advance(2000); verify(b,true);
  assert.equal(b.chess.fen(),new Chess().fen());
}
// If the browser suspends WAAPI but timers continue, the flight watchdog
// must release even the pawn and victim in a capture with promotion.
{
  const b = await make(cases[4][0],'w');
  stall = true; step(b,cases[4][1]); await advance(1000); stall=false;
  verify(b,true);
}
console.log('PASS both colours/orientations, interrupted captures, promotion, en passant, castling, double check, mate, suspended WAAPI', counts);
