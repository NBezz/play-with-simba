// Node 24+, no network, browser or disk writes. Exercise the real city controller
// with a small in-memory SVG surface and the same level data as the app.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
import {T, pick} from '../src/content.js';
import {LEVELS, DAILY} from '../src/city-levels.js';
import {survey, sqName} from '../src/city-rules.js';
import {waterfront} from '../src/city-art.js';
const loader = registerHooks({
  load(url, context, next) {
    if (!/\.webp\?url$|\.css$/.test(url)) return next(url, context);
    return {format:'module', shortCircuit:true, source:'export default '+JSON.stringify(url)};
  }
});
const {default: city} = await import('../src/feat/city.js');
loader.deregister();
const dataset = {}, progress = new Map();
let motionOff = false, today = '2026-12-01', token = 0;
const callbacks = new Map();
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem(k) { return progress.get(k) ?? null; }, setItem(k,v) { progress.set(k,v); }
}});
Object.assign(globalThis, {
  document:{documentElement:{dataset},getElementById:()=>null},
  matchMedia:()=>({matches:motionOff}), history:{replaceState(){}}, Image:class {},
  DOMPoint:class {constructor(x,y){this.x=x;this.y=y;} matrixTransform(){return this;}},
  requestAnimationFrame(fn) { callbacks.set(++token,fn);return token; },
  cancelAnimationFrame(id) { callbacks.delete(id); }
});
function h(tag,props={},...children) {
  return {
    tag,props,children,writes:0,classList:{toggle(){}},
    setAttribute(k,v){this.props[k]=v;},
    get firstChild(){return this.children[0];},
    set innerHTML(v){
      this.markup=v;this.writes++;
      if(props.class==='city-stage') this.children=[h('svg')];
      if(tag==='svg') this.aim=h('g');
    },
    querySelector(q) {assert.equal(q,'.city-aim');return this.aim;},
    getScreenCTM(){return {inverse(){return null;}};},
    setPointerCapture(){},after(){},remove(){},
    replaceChildren(...v){this.children=v;this.markup='';},
    append(...v){this.children.push(...v);}
  };
}
const make = (lang, mobileEdition) => {
  const t = (k,vars={}) => {
    const s = pick(T[k],lang);
    assert.equal(typeof s,'string',lang+' '+k);
    return s.replace(/\{(\w+)\}/g,(_,p)=>vars[p] ?? '');
  };
  const {CityController} = city({
    mobileEdition,lang,h,t,head:h('div'),panel:h('div'),$:()=>h('div'),ic:x=>x,
    today:()=>today,addDays:(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),
    banner(){},sound:{play(){}},badges:{has:()=>false},learnStore:{done:()=>0},
    solvedCount:()=>({s:0}),streak:{get:()=>({})},cityEarn:{get:()=>({wins:{},days:[]})}
  });
  return new CityController('L1');
};
function solve(c) {
  for(const [i,kind] of c.level.answer) { c.pick(kind); c.press(i); }
  assert.ok(c.done,c.level.id);
}
function tap(c,i) {
  const e = {pointerId:1,pointerType:'touch',button:0,clientX:90+i%8*100,clientY:172+(7-(i>>3))*80};
  c.svg.onpointerdown(e); c.svg.onpointerup(e);
}
const read = () => progress.get('simba-city');
let boards=0, checks=0;
for(const lang of ['en','he','fr','ru']){
  progress.clear();
  dataset.theme = ['he','fr'].includes(lang)?'night':'beach';
  if (lang==='he') dataset.lite='chosen'; else delete dataset.lite;
  motionOff = lang==='fr';
  const c=make(lang,lang==='ru'?undefined:true);
  const maps=new Set();
  for(const [k,level] of [...LEVELS,...DAILY].entries()){
    if(k<LEVELS.length)c.start(k);
    else {
      today=new Date(Date.parse('2026-12-01')+(k-LEVELS.length)*86400000).toISOString().slice(0,10);
      c.start('day');
    }
    assert.equal(c.level.id,level.id);
    maps.add(c.svg.markup.match(/data-view="(\d)"/)[1]);
    solve(c);
    const state=survey(level,c.placed), before=read(), writes=c.svg.writes, pieces=JSON.stringify(c.placed);
    assert.equal(c.bar.props['aria-label'],pick(T.cityReview,lang));
    assert.equal(c.reviewText.children[0],pick(T.cityInspect,lang));
    assert.equal(c.reviewButtons.size,c.placed.length);
    assert.equal(c.svg.markup.includes('class="confetti"'),!(motionOff || dataset.lite));
    assert.doesNotMatch(c.svg.markup,/NaN|undefined/);
    for(const [i,button] of c.reviewButtons){
      button.props.onclick();
      const homes=state.reach.get(i).filter(j=>level.houses.includes(j));
      assert.equal((c.svg.aim.markup.match(/data-city-route=/g)||[]).length,homes.length);
      for (const j of homes) {
        assert.ok(c.svg.aim.markup.includes('data-city-route="'+sqName(i)+'-'+sqName(j)+'"'));
        checks++;
      }
      assert.equal(button.props['aria-pressed'],String(homes.length>0));
      button.props.onclick();
      assert.equal(c.svg.aim.markup,'');
    }
    for(const j of level.houses){
      tap(c,j);
      assert.equal(c.focusCell,j);
      const serving=c.placed.filter(([i])=>state.reach.get(i).includes(j));
      assert.equal(c.reviewText.children.length,serving.length+1);
      for(const [i] of serving)assert.ok(c.svg.aim.markup.includes(sqName(i)+'-'+sqName(j)));
      assert.equal(c.reviewText.children[0].children.at(-1).props.dir,'ltr');
      tap(c,j);
      assert.equal(c.focusCell,null);
    }
    assert.equal(c.svg.writes,writes); assert.equal(read(),before); assert.equal(JSON.stringify(c.placed),pieces);
    boards++;
  }
  assert.equal(maps.size,4);
  assert.equal(JSON.parse(read()).day.run,60);
  const before=read();
  c.start('day'); solve(c); assert.equal(read(),before);
  assert.ok(!c.say.children[1].includes(pick(T.cityDayWon,lang).split('{')[0]));
  c.start(0); c.hint(); solve(c); assert.equal(c.stars,2); assert.equal(JSON.parse(read()).stars.L1,3);
  assert.equal(c.say.children[1],pick(T.cityWhy,lang));
  c.destroy(); assert.equal(callbacks.size,0);
}
console.log('PASS',boards,'completed maps across EN HE FR RU,',checks,'building-to-house links verified both ways');
progress.clear();
const web=make('ru',false);
solve(web); tap(web,29); web.inspect(20);
assert.equal(web.reviewButtons,undefined); assert.equal(web.routes,undefined);
assert.doesNotMatch(web.svg.markup,/city-waterfront/); assert.equal(web.svg.aim.markup,undefined);
web.destroy();
assert.notEqual(waterfront(1,false,false),waterfront(2,false,false));
assert.notEqual(waterfront(2,true,false),waterfront(2,false,false));
assert.ok(waterfront(2,true,true).length<waterfront(2,true,false).length);
const css=readFileSync(new URL('../src/feat/city184.css',import.meta.url),'utf8');
assert.doesNotMatch(css,/infinite|filter:/);
assert.match(css,/prefers-reduced-motion/);assert.match(css,/data-lite/);
console.log('PASS mobile-only review, lite and reduced motion, replay rewards and preserved progress');
