// node test/city184.mjs (Node 24+). Use the real CityController, sprite registry and rules.
// Only the browser, WebP imports, storage and the frame clock are simulated.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {existsSync} from 'node:fs';
import {DAILY, LEVELS} from '../src/city-levels.js';
import {survey} from '../src/city-rules.js';

const assets = new Set();
const hooks = registerHooks({
  load(url, context, next) {
    if (!/\.webp\?url$|\.css$/.test(url)) return next(url, context);
    assert.ok(existsSync(new URL(url)), url); assets.add(url);
    return {format: 'module', shortCircuit: true, source: 'export default ' + JSON.stringify(url)};
  }
});
const {default: city} = await import('../src/feat/city.js');
hooks.deregister();
assert.equal([...assets].filter(a => a.endsWith('.webp?url')).length, 80);
const mem = new Map(), frames = new Map();
let seq = 0, scale = 360/858, today = '2026-12-01';
Object.defineProperty(globalThis, 'localStorage', {configurable: true, value: {
  getItem: k => mem.get(k) ?? null, setItem: (k,v) => mem.set(k,v)
}});
const dataset = {};
Object.assign(globalThis, {
  document: {documentElement: {dataset}, getElementById() { return null; }},
  history: {replaceState() {}}, matchMedia: () => ({matches: false}), Image: class {},
  DOMPoint: class {
    constructor(x,y) { this.x=x; this.y=y; }
    matrixTransform(m) { return {x:this.x*m,y:this.y*m}; }
  },
  requestAnimationFrame(fn) { frames.set(++seq, fn); return seq; },
  cancelAnimationFrame(id) { frames.delete(id); }
});
function flush() {
  for (const [id, fn] of frames) { frames.delete(id); fn(); }
}
function h(tag, props = {}, ...children) {
  return {
    tag, props, children, classList:{toggle() {}}, writes:0,
    set innerHTML(s) {
      this.markup = s; this.writes++;
      if (props.class === 'city-stage') this.children = [h('svg')];
      if (tag === 'svg') this.aim = h('g');
    },
    get firstChild() { return this.children[0]; },
    getScreenCTM() { return {inverse:()=>1/scale}; },
    setPointerCapture() {}, after() {}, remove() {},
    append(...els) { this.children.push(...els); },
    replaceChildren(...els) { this.children = els; this.markup = ''; this.writes++; },
    querySelector(s) { assert.equal(s,'.city-aim'); return this.aim; }
  };
}
const start = (id, lang='ru') => {
  const X = {h, $: () => h('div'), head:h('div'), panel:h('div'), lang, today:()=>today,
    ic: v=>v, t: k=>lang+'-'+k, addDays: (d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10),
    banner() {}, sound:{play() {}}, badges:{has:()=>false}, streak:{get:()=>({})},
    learnStore:{done:()=>0}, solvedCount:()=>({s:0}), cityEarn:{get:()=>({days:[],wins:{}})}
  };
  const {CityController} = city(X);
  return new CityController(id);
};
const event = (i, dy=0, dx=0, id=1) => ({
  pointerId:id, pointerType:'touch', button:0,
  clientX:(90+i%8*100+dx)*scale, clientY:(172+(7-(i>>3))*80+dy)*scale
});
function tap(c, i, dy=0) {
  c.svg.onpointerdown(event(i,dy));
  c.svg.onpointerup(event(i,dy));
}
let c = start('L1');
const svg = c.svg;
assert.equal((svg.markup.match(/class="sq"/g)||[]).length,64);
assert.ok(!svg.markup.includes('undefined'));
assert.equal(new Set([...svg.markup.matchAll(/city-tile-(pave|lawn)([01])-d/g)].slice(0,8).map(m=>m[2])).size,2);
assert.equal(c.hit(event(30,-48)),30);  // roof of g4, above its cell
assert.equal(c.hit(event(30,-48,46)),38); // transparent corner in g5
assert.equal(c.hit(event(30,-48),true),38);
assert.equal(c.hit(event(30,19)),30);
assert.equal(c.hit(event(38)),38);
tap(c,30,-48);
assert.equal(c.mark.house,30);
assert.match(svg.markup,/selected-base/);
const writes = svg.writes, bar = c.bar.writes;
svg.onpointerdown(event(0)); svg.onpointermove(event(1)); svg.onpointermove(event(29));
svg.onpointerup(event(2,0,0,2)); // stray second finger
assert.equal(frames.size,1);
flush();
assert.equal(c.aim,29); assert.match(svg.aim.markup,/ghost/);
assert.equal(svg.writes,writes); assert.equal(c.bar.writes,bar);
svg.onpointercancel(event(29)); flush();
assert.equal(c.placed.length,0); assert.equal(svg.aim.markup,'');
tap(c,0); assert.equal(c.placed.length,1);
svg.onpointerdown(event(1)); svg.onpointerup(event(0));
assert.equal(c.placed.length,1);
tap(c,0); assert.equal(c.placed.length,0);
c.hint(); assert.equal(c.mark.hint,29);
svg.onpointerdown(event(1)); svg.onpointermove(event(29)); svg.onpointerup(event(29));
assert.ok(c.done); assert.equal(JSON.parse(mem.get('simba-city')).stars.L1,2);
assert.equal(frames.size,0); c.destroy();
console.log('PASS roof, base, adjacent cell, hint, two fingers, drag, cancellation and one frame per preview');
let n=0, hits=0;
for (const lang of ['ru','he','fr','en']) {
  mem.clear();
  dataset.theme = lang === 'he' || lang === 'en' ? 'night' : 'beach';
  scale = ({ru:320,he:360,fr:402,en:820})[lang]/858;
  c=start('L1',lang);
  for (const [k, level] of [...LEVELS,...DAILY].entries()) {
    if (k<LEVELS.length) c.start(k);
    else {
      today = new Date(Date.parse('2026-12-01')+(k-LEVELS.length)*86400000).toISOString().slice(0,10);
      c.start('day');
    }
    assert.equal(c.level.id,level.id);
    for (const [i,kind] of level.answer) {
      for (let j=0;j<64;j++) { assert.equal(c.hit(event(j)),j); hits++; }
      c.pick(kind); tap(c,i);
    }
    assert.ok(c.done && survey(level,c.placed).all, level.id);
    assert.doesNotMatch(c.svg.markup,/undefined|NaN/); n++;
  }
  assert.equal(JSON.parse(mem.get('simba-city')).day.run,60);
  c.startTown();
  c.pick('house'); tap(c,58);
  assert.equal(c.hit(event(58,-50)),58);
  tap(c,58,-50); assert.equal(c.placed.length,0);
  c.pick('house'); tap(c,58); c.pick('cafe'); tap(c,49);
  c.pick('tram'); tap(c,34); c.pick('library'); tap(c,51);
  assert.match(c.svg.markup,new RegExp('city-gift-villa-'+(dataset.theme==='night'?'n':'d')));
  c.svg.onpointerdown(event(8)); c.destroy(); assert.equal(frames.size,0);
}
console.log('PASS '+n+' completed boards, '+hits+' square centres, four language contexts, day/night villas, all 80 images');
