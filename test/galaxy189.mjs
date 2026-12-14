// Node-only exercise of the real controller, saved chart import and atlas.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from 'chess.js';
import {StarKnight} from '../src/feat/star-knight.js';
import {decodeChart, mergeCharts} from '../src/feat/galaxy189-store.js';
import {verifiedRoutes, skyText} from '../src/feat/galaxy189.js';
import {routeFor, solve} from '../src/feat/star-routes.js';
import {LANGS,T,pick} from '../src/content.js';

const date = '2026-12-14';
const noop = () => {};
function h(tag, props = {}, ...children) {
  return {tag, props, children, dataset:{}, style:{}, textContent:props.text ?? '',
    getAttribute(k) { return props[k]; }, setAttribute(k,v) { props[k]=v; },
    append(...c) { this.children.push(...c); }, replaceChildren(...c) { this.children=c; },
    insertBefore:noop, remove() { this.removed=true; }, addEventListener:noop,
    removeEventListener:noop, showModal() { this.open=true; }, close() { this.open=false; }};
}
function fixture(lang, record = {}) {
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:()=>JSON.stringify(record), setItem:(k,v)=>{record=JSON.parse(v)}
  }});
  const body = h('body');
  Object.defineProperty(globalThis,'document',{configurable:true,value:{body,documentElement:{dataset:{app:'android'}}}});
  const cells = new Map();
  for (const f of 'abcdefgh') for (let i=1;i<=8;i++) cells.set(f+i,h('button'));
  const board = {root:h('div'),cells,set:noop,clearMarks:noop,clearArrows:noop,
    xy:s=>['abcdefgh'.indexOf(s[0]),8-Number(s[1])]};
  const t = (k,o={})=>pick(T[k],lang).replace(/\{(\w+)\}/g,(_,key)=>o[key]);
  const game = new StarKnight({lang, t, board, Chess, h, app:h('main'), $:()=>h('div'),
    boardHost:h('div'), head:h('div'), panel:h('div'), today:()=>date, sound:{play:noop},respect:{add:noop}});
  return {game, record:()=>record};
}
const finish = g=>g.route.path.slice(1).forEach(s=>g.play(s));
const encode = n=>n+':'+routeFor('simba',n).path.join('');
const comet = day=>day+':'+routeFor('sky-'+day,5).path.join('');

for (const lang of LANGS) test(lang+' collects only solved paths and browses them with no gameplay side effects',()=>{
  const {game:g, record} = fixture(lang);
  assert.equal(g.school.children[1],'TSAMERET-DUNA');
  assert.equal(g.atlas.props['aria-label'],skyText(lang,'title'));
  g.play(g.route.path[1]); g.undo(); g.hint();
  assert.deepEqual(record(),{});
  assert.doesNotMatch(g.track.innerHTML,/sk-galaxy/);
  for (let i=1;i<=12;i++) {
    finish(g);
    assert.equal(g.done,true);
    assert.equal(g.sky.dataset.name,g.X.t(g.constellation.label));
    assert.match(g.track.innerHTML,/class="sk-galaxy"/);
    assert.equal(g.track.innerHTML.match(/class="sk-gem"/g).length,g.route.stars.length+1);
    assert.equal(g.charts.at(-1),encode(i));
    g.next.props.onclick();
    assert.doesNotMatch(g.track.innerHTML,/sk-galaxy/);
  }
  g.toggle(); finish(g);
  const snapshot = structuredClone(record());
  const charts = snapshot.stars.charts;
  assert.deepEqual(charts,[3,6,9,12].map(encode).concat(comet(date)));
  const reboot = fixture(lang,snapshot);
  const c = reboot.game;
  c.atlas.props.onclick();
  assert.equal(c.atlasDialog.props.dir,lang==='he'?'rtl':'ltr');
  const [header, preview, caption, menu,, close] = c.atlasDialog.children;
  assert.equal(header.children[1].textContent,'5/5');
  for (const [i,b] of menu.children.entries()) {
    b.props.onclick();
    assert.equal(b.props['aria-pressed'],'true');
    assert.equal(preview.dataset.earned,'true');
    assert.match(preview.innerHTML,/sk-galaxy/);
    assert.doesNotMatch(preview.innerHTML,/undefined|NaN/);
    assert.ok(caption.children[0].textContent);
    assert.deepEqual(decodeChart(charts[i]).slot,i);
  }
  close.props.onclick();
  assert.equal(c.atlasDialog,null);
  assert.deepEqual(reboot.record(),snapshot);
  c.destroy(); g.destroy();
});

test('an alternate optimal solution keeps the actual order, not a route from the generator',()=>{
  const {game:g,record} = fixture('en');
  const level=2;
  g.open(level);
  const {start,stars,blocked,path}=g.route;
  const solution=[start,'c3','d5','e7','g6'];
  assert.notDeepEqual(solution,path);
  assert.equal(solution.length,solve(start,stars,blocked).length);
  solution.slice(1).forEach(s=>g.play(s));
  assert.equal(g.done,true);
  assert.deepEqual(verifiedRoutes(record().stars.charts,level,'')[0].trail,solution);
  g.reset.props.onclick(); assert.equal(g.done,false);
  assert.equal(g.school.dataset.state,'go');
});

test('corrupt, unsolved, malformed and future records cannot render a saved route',()=>{
  for (const x of [null,{},0,'x', '1:a1a1a1a1','1:a1b3c5d7<script>', '2026-02-30:f6d5f4d3e5d7b6a8']) {
    assert.equal(decodeChart(x),undefined);
  }
  assert.deepEqual(verifiedRoutes(['1:a1b3c5d7',encode(7),comet('2026-12-15')],1,date),[]);
  assert.deepEqual(mergeCharts([encode(12),encode(1),comet(date)],[encode(3),encode(10),comet('2026-12-13')]),
    [encode(3),encode(12),comet(date)]);
  const {game:g}=fixture('fr',{stars:{best:3,day:date}});
  g.atlas.props.onclick();
  const [header,preview,,menu]=g.atlasDialog.children;
  assert.equal(header.children[1].textContent,'2/5');
  assert.doesNotMatch(preview.innerHTML,/sk-galaxy/);
  menu.children[1].props.onclick(); assert.equal(preview.dataset.earned,'false');
  const dialog=g.atlasDialog;
  g.destroy(); assert(dialog.removed);
});

test('a short hop leaves Android square coordinates in place and stops for undo, lite and reduced motion',()=>{
  const {game:g} = fixture('ru');
  let starts=0, cancels=0, allowed=true;
  globalThis.matchMedia = () => ({matches:allowed});
  g.knight.firstElementChild = {animate(frames, timing) {
    starts++;
    assert.equal(frames.length,9);
    assert.match(frames.at(-1).transform,/translate\(0%,0%\)/);
    assert.ok(timing.duration<300);
    return {cancel(){cancels++}};
  }};
  const next=g.route.path[1];
  g.play(next);
  assert.equal(starts,1);
  assert.equal(g.knight.style.transform,undefined);
  g.undo();
  assert.equal(cancels,1);
  document.documentElement.dataset.lite='';
  g.play(next); g.undo();
  delete document.documentElement.dataset.lite;
  allowed=false;
  g.play(next);
  assert.equal(starts,1);
  allowed=true;
  g.play(g.route.path[2]); g.destroy();
  assert.equal(starts,2);assert.equal(cancels,2);
});
