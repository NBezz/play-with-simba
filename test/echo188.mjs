// Run with node test/echo188.mjs. No renderer, network, or real-time sleeps.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from 'chess.js';
import {LANGS, T, pick} from '../src/content.js';
import {echoRoute} from '../src/feat/echo-routes188.js';
import {EchoMoves} from '../src/feat/echo188.js';

test('10,000 reproducible solo routes, legal geometry and gradual difficulty', () => {
  const unique = new Set();
  for (let level = 1; level <= 10000; level++) {
    const route = echoRoute(level);
    assert.deepEqual(route, echoRoute(level));
    unique.add(JSON.stringify(route));
    const {path, type} = route;
    assert.equal(path.length, Math.min(8, 3 + Math.floor((level - 1)/5)));
    assert.equal(new Set(path).size, path.length);
    for (const sq of path) assert.match(sq, /^[a-h][1-8]$/);
    for (let i = 1; i < path.length; i++) {
      const a = path[i-1], b = path[i];
      const x = Math.abs(a.charCodeAt(0) - b.charCodeAt(0)), y = Math.abs(a[1]-b[1]);
      assert.ok(({r:!x || !y, b:x === y, q:!x || !y || x === y,
        n:x*y === 2, k:Math.max(x,y) === 1})[type], JSON.stringify(route));
    }
  }
  assert.ok(unique.size > 9900);
  for (const level of [0, -1, 1.1, '1', Infinity, NaN]) assert.throws(() => echoRoute(level));
});

class Element extends EventTarget {
  constructor() { super(); this.children = []; this.dataset = {}; this.style = {}; this.attrs = new Map(); }
  setAttribute(k,v) { this.attrs.set(k, String(v)); }
  getAttribute(k) { return this.attrs.get(k) ?? null; }
  replaceChildren(...nodes) { this.children = []; this.append(...nodes); }
  append(...nodes) {
    for (const n of nodes) {
      if (n instanceof Element) n.parent = this;
      if (n != null) this.children.push(n);
    }
  }
  insertBefore(n, target) {
    n.parent = this;
    this.children.splice(this.children.indexOf(target), 0, n);
  }
  remove() { this.parent.children = this.parent.children.filter(n => n !== this); }
  focus() { this.focused = true; }
  fire(kind, properties = {}) { this.dispatchEvent(Object.assign(new Event(kind), properties)); }
}
function h(tag, attrs = {}, ...kids) {
  const node = new Element();
  for (const [k,v] of Object.entries(attrs)) {
    if (k.startsWith('on')) node.addEventListener(k.slice(2),v);
    else if (k === 'text') node.textContent = v;
    else node.setAttribute(k,v);
  }
  node.append(...kids);
  return node;
}
function game(t, lang = 'en', state = '{}') {
  const doc = new Element(), win = new Element(), jobs = new Map();
  doc.querySelector = () => doc.covered;
  const saved = new Map([['simba-arcade',state]]);
  const storage = {getItem:k => saved.get(k),setItem:(k,v) => saved.set(k,v)};
  const globals = {document:doc,window:win,localStorage:storage,
    setTimeout:(fn,ms) => {jobs.set(fn,ms);return fn;},clearTimeout:id => jobs.delete(id)};
  for (const [key,value] of Object.entries(globals)) {
    const prior = Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,configurable:true});
    t.after(() => prior ? Object.defineProperty(globalThis,key,prior) : Reflect.deleteProperty(globalThis,key));
  }
  const rewards = [], sounds = [], modes = [];
  const cells = new Map(), root = h('div'), layer = h('div'), controls = h('div');
  root.append(layer);
  for (const f of 'abcdefgh') for (let r=1;r<=8;r++) {
    const sq = f + r, cell = h('button',{'aria-label':sq+' empty'});
    cell.dataset.square = sq;
    cells.set(sq, cell);
  }
  const X = {lang,pick,h,Chess,app:h('main'),boardHost:h('div'),head:h('div'),panel:h('div'),
    board:{root, layer, cells, set(opts){Object.assign(this,opts);}, clearMarks(){}, clearArrows(){},
      xy:s => [s.charCodeAt(0)-97,8-s[1]], cellOf:e => cells.get(e.sq),focus:sq => cells.get(sq).focus()},
    $:sel => {assert.equal(sel,'#board-controls'); return controls;},
    t:(k,vars = {}) => pick(T[k],lang).replace('{n}',vars.n), pieceSVG:k => k, pieceLabel:p => 'piece '+p.type,
    sound:{play:key => sounds.push(key)}, respect:{add:n => rewards.push(n)}, setMode:s => modes.push(s)};
  const c = new EchoMoves(X);
  function tick() {
    assert.equal(jobs.size,1);
    const [[fn,ms]] = jobs;
    jobs.delete(fn); fn();
    return ms;
  }
  function watch() { for (const _ of c.route.path) tick(); assert.equal(c.phase,'play'); assert.equal(c.index,0); }
  function tap(sq,detail = 1) { X.boardHost.fire('click',{sq,detail}); }
  return {c,tick,tap,watch,doc,win,rewards,sounds,modes,jobs,saved,storage,cells,...X};
}

for (const lang of LANGS) test(lang + ': watch, recall, keyboard, replay, next level, menu and cleanup', t => {
  const g = game(t,lang,'{"stars":{"best":9,"day":"2026-12-14"}}');
  const {c,app,cells,board,tap,watch,jobs,rewards} = g;
  assert.equal(c.hash(),'#arcade-echo');
  assert.equal(c.phase,'watch');
  assert.equal(app.dataset.level,'echo');
  assert.equal(board.interactive,false);
  assert.equal(board.chess.board().flat().filter(Boolean).length,0);
  assert.ok(c.note.textContent.length && c.levelTag.textContent.includes('1'));
  assert.deepEqual(c.route.path,['d3','d5','f5']);
  tap('d5'); assert.equal(c.index,0);
  watch();
  assert.equal(c.track.innerHTML,'');
  tap('d3'); tap('d5'); tap('d5');
  assert.equal(c.index,1);
  assert.match(c.track.innerHTML,/polyline/);
  tap('f5',0);
  assert.equal(c.phase,'won');
  assert.ok(c.advance.focused && !c.advance.hidden);
  tap('f5');
  assert.deepEqual(rewards,[5]);
  const saved = JSON.parse(g.saved.get('simba-arcade'));
  assert.deepEqual(saved.echo,{best:1,n:2,runs:1});
  assert.deepEqual(saved.stars,{best:9,day:'2026-12-14'});
  c.again.fire('click',{detail:0});
  assert.ok(cells.get('d3').focused);
  watch(); tap('d5'); tap('f5');
  assert.deepEqual(rewards,[5]);
  c.advance.fire('click');
  assert.equal(c.level,2); assert.equal(c.route.type,'b');
  g.panel.children[1].fire('click');
  assert.deepEqual(g.modes,['arcade']);
  assert.equal(jobs.size,1);
  const [stale] = jobs.keys();
  c.destroy(); c.destroy(); stale(); tap('c7'); c.replay();
  assert.equal(jobs.size,0);
  assert.deepEqual(board.root.children,[board.layer]);
  assert.ok(!app.dataset.arcade && !app.dataset.level && !app.dataset.echo);
  for (const [sq,el] of cells) {
    assert.equal(el.getAttribute('aria-label'),sq+' empty');
    assert.deepEqual(el.dataset,{square:sq});
  }
});

test('hints stay local to one step, persist best, and a repeated tap never skips a beat', t => {
  const {c,watch,tap,rewards,cells,saved} = game(t,'he','{"echo":{"best":8,"n":3,"runs":8}}');
  assert.equal(c.level,9);
  watch();
  const next = c.route.path[1];
  const bad = [...cells.keys()].find(sq => !c.route.path.includes(sq));
  tap(bad); assert.equal(cells.get(bad).dataset.echoMark,'miss');
  tap(bad); assert.equal(cells.get(next).dataset.echoMark,'hint');
  assert.equal(c.index,0);
  tap(next); assert.equal(cells.get(next).dataset.echoMark,undefined);
  for (const sq of c.route.path.slice(2)) tap(sq);
  assert.deepEqual(rewards,[2]);
  assert.deepEqual(JSON.parse(saved.get('simba-arcade')).echo,{best:9,n:3,runs:9});
});

test('suspend and overlays restart demonstration without skipping, never erase recall', t => {
  const {c,tap,doc,win,tick,watch,jobs} = game(t);
  c.slow.fire('click');
  assert.ok(tick() >= 1500); assert.equal(c.index,1);
  doc.hidden = true; doc.fire('visibilitychange'); doc.fire('pause');
  assert.equal(jobs.size,0);
  doc.hidden = false; doc.fire('resume'); doc.fire('visibilitychange');
  assert.equal(c.index,0);
  doc.covered = true; tick(); assert.equal(c.index,0);
  doc.covered = false; tick(); assert.equal(c.index,0);
  watch(); tap('d5');
  win.fire('pagehide'); tap('f5'); assert.equal(c.index,1);
  win.fire('pageshow'); tap('f5'); assert.equal(c.phase,'won');
  assert.equal(jobs.size,0);
});

test('corrupt save or full device storage never blocks play', t => {
  const {c,tap,watch,storage,rewards} = game(t,'ru','{{');
  storage.setItem = () => { throw Error('full'); };
  watch(); tap('d5'); tap('f5'); c.next();
  assert.equal(c.level,2);
  assert.deepEqual(rewards,[]);
});
