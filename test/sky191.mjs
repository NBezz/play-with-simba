// Node only. Count cell API calls, not frames or wall time on a phone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { StarKnight } from '../src/feat/star-knight.js';
import { jumps, solve } from '../src/feat/star-routes.js';

const noop = () => {};
const h = (tag, props = {}, ...children) => ({
  props, children, dataset:{}, style:{}, textContent:props.text ?? '',
  setAttribute(k,v) { this.props[k] = v; },
  getAttribute(k) { return this.props[k]; },
  append(...nodes) { this.children.push(...nodes); },
  replaceChildren(...nodes) { this.children = nodes; },
  insertBefore:noop, remove:noop, addEventListener:noop, removeEventListener:noop
});

function fixture(t) {
  for (const [key,value] of Object.entries({
    localStorage:{getItem:noop,setItem:noop},
    document:{documentElement:{dataset:{app:'android'}}}
  })) {
    const old = Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{configurable:true,value});
    t.after(()=>{
      if (old) Object.defineProperty(globalThis,key,old);
      else delete globalThis[key];
    });
  }
  const calls = {reads:0, marks:0, labels:0, markers:0, traces:0};
  const cells = new Map();
  for (const f of 'abcdefgh') for (let r=1; r<=8; r++) {
    const cell = h('button', {'aria-label':'original '+f+r});
    cell.getAttribute = key => { calls.reads++; return cell.props[key]; };
    cell.setAttribute = (key,v) => { calls.labels++; cell.props[key] = v; };
    cell.dataset = new Proxy({}, {
      set(o,k,v) { calls.marks++; return Reflect.set(o,k,v); },
      deleteProperty(o,k) { calls.marks++; return Reflect.deleteProperty(o,k); }
    });
    cells.set(f+r,cell);
  }
  const board = {cells, root:h('div'), layer:h('div'), set:noop, clearArrows:noop, clearMarks:noop,
    xy:s=>['abcdefgh'.indexOf(s[0]),8-Number(s[1])], tf:s=>s};
  const game = new StarKnight({board, boardHost:h('div'), app:h('main'), head:h('div'), panel:h('div'),
    Chess, lang:'en', h, $:()=>h('div'), today:()=>'2026-12-14', t:key=>key,
    sound:{play:noop}, respect:{add:noop}});
  return {game,calls,cells};
}

// Rebuild the expected state independently, including cells untouched by the renderer.
function verify(g,cells) {
  const {stars,blocked,budget} = g.route;
  const current = g.trail.at(-1);
  const left = budget + 1 - g.trail.length;
  const remaining = stars.filter(s=>!g.trail.includes(s));
  const moves = left && remaining.length ? jumps(current,blocked) : [];
  assert.equal(g.sky.dataset.state, !remaining.length ? 'won' : left ? 'go' : 'out');
  assert.equal(g.left.textContent,String(left));
  assert.equal(g.back.disabled,left === budget);
  assert.equal(g.collected.textContent,(stars.length - remaining.length)+'/'+stars.length);
  for (const sq of stars) assert.equal(g.tokens.get(sq).hidden,!remaining.includes(sq));
  for (const [sq,c] of cells) {
    const key = sq === current ? 'skHorse' : remaining.includes(sq) ? 'skStar' : blocked.includes(sq) ? 'skRock' : '';
    const can = moves.includes(sq);
    assert.equal(c.dataset.skMove,can ? '1' : undefined);
    assert.equal(c.dataset.skHint,sq === g.tip ? '1' : undefined);
    assert.equal(c.props['aria-label'],[sq,key,can && 'skMove',sq === g.tip && 'hint'].filter(Boolean).join(', '));
  }
}

test('Star Knight refreshes only affected cells, including undo and daily resume', t=>{
  const {game:g,cells,calls} = fixture(t);
  let svg = g.track.innerHTML;
  Object.defineProperty(g.track,'innerHTML',{
    get:()=>svg,
    set(value) {
      calls.markers += (value.match(/fill="#(?:ffe171|eaffff)"/g) || []).length;
      calls.traces++;
      svg = value;
    }
  });
  const totals = {};
  function measure(action, fn) {
    for (const k of Object.keys(calls)) calls[k] = 0;
    fn();
    const sum = totals[action] ??= {count:0,reads:0,marks:0,labels:0,maxReads:0,markers:0,traces:0};
    sum.count++;
    for (const k of Object.keys(calls)) sum[k] += calls[k];
    sum.maxReads = Math.max(sum.maxReads,calls.reads);
    verify(g,cells);
  }
  for (let level=1; level<=12; level++) {
    g.open(level);
    verify(g,cells);
    for (const sq of g.route.path.slice(1)) {
      const expected = solve(g.trail.at(-1),g.remaining,g.route.blocked)[1];
      measure('hint',()=>g.hint());
      assert.equal(g.tip,expected);
      measure('repeat',()=>g.hint());
      measure('jump',()=>g.play(sq));
    }
    assert.ok(g.done);
  }
  g.open(8);
  for (const sq of g.route.path.slice(1,5)) g.play(sq);
  g.hint();
  const trail = g.trail.slice();
  g.toggle(); g.play(g.route.path[1]);
  measure('resume',()=>g.toggle());
  assert.deepEqual(g.trail,trail);
  assert.equal(g.usedHint,true);
  while (g.trail.length>1) measure('undo',()=>g.undo());
  // Jump back and forth until the budget runs out, then undo across revisits.
  const [a,b] = g.route.path;
  while (g.moves.length) measure('revisit',()=>g.play(g.trail.at(-1) === a ? b : a));
  while (g.trail.length>1) measure('undo',()=>g.undo());
  g.destroy();
  for (const [sq,c] of cells) {
    assert.equal(c.props['aria-label'],'original '+sq);
    assert.deepEqual(c.dataset,{});
  }
  t.diagnostic(JSON.stringify(totals));
  assert.ok(totals.jump.markers <= totals.jump.count * 2);
  assert.equal(totals.repeat.traces,0);
  assert.equal(totals.hint.maxReads,1);
  assert.equal(totals.repeat.reads + totals.repeat.marks,0);
  assert.equal(totals.resume.maxReads,64);
  // A knight has at most eight targets each before and after a move.
  for (const key of ['jump','undo','revisit']) assert.ok(totals[key].maxReads<=16);
});


test('each visited square keeps one correctly positioned marker per trace', t=>{
  const {game:g} = fixture(t);
  function check() {
    const actual = new Map();
    for (const [,path,colour] of g.track.innerHTML.matchAll(/<path d="([^"]+)" fill="#(ffe171|eaffff)"/g)) {
      for (const [,centre] of path.matchAll(/M(\d+ \d+)m/g)) {
        assert.ok(!actual.has(centre));
        actual.set(centre,colour);
      }
    }
    const expected = new Map(g.trail.slice(0,-1).map(sq=>[
      g.X.board.xy(sq).map(v=>10*v+5).join(' '),
      g.route.stars.includes(sq) ? 'ffe171' : 'eaffff'
    ]));
    assert.deepEqual(actual,expected);
  }
  g.open(12);
  for (const sq of g.route.path.slice(1)) { g.play(sq); check(); }
  g.open(12);
  for (const sq of [g.route.path[1],g.route.start,g.route.path[1],g.route.start]) {
    g.play(sq); check();
  }
  g.undo(); check();
  g.destroy();
});
