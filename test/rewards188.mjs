// No Playwright. Reuse real daily storage, gallery handlers and board action rendering.
import assert from 'node:assert/strict';
import {badgeProgress, rewardButton} from '../src/feat/rewards188.js';
import daily from '../src/feat/daily.js';
import {streak, today} from '../src/skill.js';
import {merge} from '../src/transfer.js';
const days = Array.from({length:23},(_,n) => '2026-01-' + String(n+1).padStart(2,'0'));
const store = new Map();
globalThis.localStorage = {getItem:k => store.get(k) ?? null, setItem:(k,v) => store.set(k,v)};
const setDays = list => store.set('simba-city-earn',JSON.stringify({days:list}));
const yesterday = days[11], day = days[12];
assert.equal(today(new Date('2026-01-12T22:01:00Z')), day);
assert.equal(today(new Date('2026-01-12T21:59:00Z')), yesterday);
assert.equal(badgeProgress(day, [day, day, false, '2026-02-30', {}, 'x', ''], {lastSolved:day}).count,1);
assert.equal(badgeProgress(day,null,null).count,0);
for (let n=0;n<=days.length;n++) {
  const p = badgeProgress('2026-06-13',days.slice(0,n));
  assert.equal(p.count,Math.min(n,18));
  assert.equal(p.focus,Math.min(n,17));
  assert.equal(p.full,n>=18);
  if (n) assert.equal(badgeProgress(days[n-1],days.slice(0,n)).gained,n<=18);
  if (n) assert.equal(badgeProgress(days[n-1],days.slice(0,n)).focus,Math.min(n-1,17));
}
const joined = merge({'simba-city-earn':{days:[day,yesterday]}},{'simba-city-earn':{days:[days[0],yesterday]}});
assert.equal(badgeProgress(day, joined['simba-city-earn'].days).count,3);
const attempted = streak.forToday(yesterday);
attempted.state = 'solved'; streak.solve(attempted,yesterday);
const revealed = streak.forToday(day);
revealed.state = 'revealed'; streak.save(revealed);
const peeked = badgeProgress(day,[yesterday],streak.get());
assert.ok(peeked.viewed && !peeked.won && peeked.count===1);
const later = days[18];
assert.equal(badgeProgress(later,[yesterday],streak.forToday(later)).count,1);
assert.equal(streak.forToday(later).streak,0);
console.log('PASS distinct solved dates, Israel midnight, tier boundaries, merge, skipped days and revealed solution');

function h(tag,attrs={},...children) {
  const n = {tag,attrs:{...attrs},dataset:{},children:[],listeners:{},
    addEventListener(name,fn){this.listeners[name] = fn;},
    setAttribute(k,v){this.attrs[k]=v;},
    append(...els){this.children.push(...els.filter(x => x && typeof x==='object'));},
    replaceChildren(...els){this.children=[]; this.append(...els);},
    showModal(){this.open=true;},
    close(){this.open=false; this.listeners.close?.();},
    remove(){document.body.children=document.body.children.filter(el=>el!==this);}
  };
  for (const [key,value] of Object.entries(attrs)) if (key.startsWith('data-')) n.dataset[key.slice(5)] = String(value);
  n.append(...children);
  return n;
}
const all = el => [el,...el.children.flatMap(all)];
const find = (el,c) => all(el).find(n => n.attrs.class?.split(' ').includes(c));
globalThis.document={body:h('body'),querySelector(s){
  if (s === '.rw188-home') return find(this.body,'rw188-home');
  if (s === '.rw188-gallery[open]') return find(this.body,'rw188-gallery');
  throw Error('unexpected selector ' + s);
}};
const opened = () => document.querySelector('.rw188-gallery[open]');
for (const lang of ['en','ru','he','fr']) {
  store.clear();
  const modes = [], ctx = {h, lang, today:() => day, setMode:v=>modes.push(v), ic:()=>'', t:x=>x, rewardButton};
  const b = rewardButton(ctx);
  document.body.replaceChildren(b);
  assert.equal(b.children.at(-1).attrs.text,'0/18');
  b.attrs.onclick(); b.attrs.onclick();
  const dlg = opened();
  assert.equal(document.body.children.length,2);
  assert.equal(dlg.attrs.dir,lang==='he'?'rtl':'ltr');
  const arts = new Set();
  for (const row of find(dlg,'rw188-tiers').children) {
    row.attrs.onclick();
    const grid = find(dlg,'rw188-grid');
    assert.equal(grid.children.length,6);
    for(const pin of grid.children){
      pin.attrs.onclick();
      assert.ok(pin.attrs['aria-label'] && pin.attrs['aria-pressed']==='true');
      assert.ok(find(dlg,'rw188-tip').children[1].attrs.text.length>5);
      const icon = pin.children[0].innerHTML;
      assert.doesNotMatch(icon,/url\(|href|<image|<script|undefined|NaN/);
      arts.add(icon);
    }
  }
  assert.equal(arts.size,18);
  find(dlg,'rw188-go').attrs.onclick();
  assert.deepEqual(modes,['daily']); assert.equal(opened(),undefined);
  const ctrl = Object.create(daily(ctx).DailyController.prototype);
  Object.assign(ctrl,{actions:h('div'),feedback:h('div'),day,rec:{state:''}});
  globalThis.__SIMBA_NATIVE__ = false;
  ctrl.renderActions(); assert.equal(ctrl.actions.children.length,2);
  globalThis.__SIMBA_NATIVE__ = true;
  ctrl.renderActions(); assert.equal(ctrl.actions.children.length,3);
  assert.equal(ctrl.actions.children[2].dataset.earned,'false');
  setDays([day]); ctrl.rec.state='solved'; ctrl.finished=true;
  ctrl.renderActions(true);
  const won = ctrl.actions.children[2];
  assert.equal(won.dataset.earned,'true'); assert.equal(b.children.at(-1).attrs.text,'1/18');
  assert.equal(ctrl.feedback.children.length,1);
  won.attrs.onclick();
  assert.equal(find(opened(),'rw188-go'),undefined);
  assert.equal(find(opened(),'rw188-grid').children.filter(el=>el.dataset.state==='owned').length,1);
  find(opened(),'rw188-close').attrs.onclick();
  assert.equal(opened(),undefined);
  ctrl.replay=true; ctrl.renderActions(true);
  assert.equal(ctrl.actions.children[2].dataset.earned,'false'); assert.equal(ctrl.feedback.children.length,1);
  ctrl.practice=true; ctrl.renderActions(true);
  assert.equal(ctrl.actions.children.length,2);
  setDays(days); b.refreshBadges(); assert.equal(b.children.at(-1).attrs.text,'18/18');
  store.set('simba-city-earn','bad'); b.refreshBadges(); assert.equal(b.children.at(-1).attrs.text,'0/18');
}
console.log('PASS 4 languages, RTL, 18 pins, home refresh, earned/replay/practice, gallery close, tier switching, no web control');
