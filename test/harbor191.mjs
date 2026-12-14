// Node 24+. Optionally pass the path to a previous checkout to compare the
// actual controller's SVG writes and save reads. No browser, build or network.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {LEVELS, DAILY} from '../src/city-levels.js';
import {nextStory} from '../src/feat/port189.js';

const hooks = registerHooks({load(url, context, next) {
  if (!/\.webp\?url$|\.css$/.test(url)) return next(url, context);
  return {format:'module', shortCircuit:true, source:'export default '+JSON.stringify(url.split('/').pop())};
}});
const {default: city} = await import('../src/feat/city.js');
const baseline = process.argv[2] && (await import(pathToFileURL(resolve(process.argv[2], 'src/feat/city.js')))).default;
hooks.deregister();

function visit(factory, current) {
  let saved = '', day = '2026-12-01', reduced = false;
  const dataset = {}, digest = createHash('sha256');
  const cost = {frames:0, full:0, bytes:0, tiles:0, reads:0};
  Object.defineProperty(globalThis, 'localStorage', {configurable:true, value:{
    getItem(k) { assert.equal(k,'simba-city'); cost.reads++; return saved; },
    setItem(k,v) { assert.equal(k,'simba-city'); saved=v; }
  }});
  Object.assign(globalThis, {document:{documentElement:{dataset}, getElementById:()=>null},
    history:{replaceState(){}}, Image:class {}, matchMedia:()=>({matches:reduced})});

  // The SVG sink counts only markup written by the controller. Keep the
  // scene and play groups separate, without simulating browser render time.
  function record(s, full) {
    cost.frames++; cost.full += +full; cost.bytes += Buffer.byteLength(s);
    cost.tiles += (s.match(/class="sq"/g)||[]).length;
  }
  function h(tag,props={},...children) {
    return {props,children,classList:{toggle(){}}, get firstChild(){return this.children[0];},
      after(){},remove(){},append(...x){this.children.push(...x);},replaceChildren(...x){this.children=x;},
      setAttribute(k,v){this.props[k]=v;},querySelector(q){assert.equal(q,'.city-aim');return this.aim;},
      set innerHTML(s) {
        if (props.class==='city-stage') this.children=[h('svg')];
        if (tag!=='svg') return;
        record(s,true); this.aim=h('g'); this.markup=s;
        const match=/<\/g><g data-port-play="([^"]+)">/.exec(s);
        if (!match) return;
        const prefix=s.slice(0,match.index+match[0].length), svg=this;
        this.lastElementChild={
          getAttribute(k){assert.equal(k,'data-port-play');return match[1];},
          set innerHTML(play){record(play,false);svg.markup=prefix+play+'</g>';svg.aim=h('g');}
        };
      }
    };
  }
  const {CityController} = factory({mobileEdition:true,h,$:()=>h('div'),head:h('div'),panel:h('div'),
    lang:'en',ic:x=>x,t:x=>x,today:()=>day,addDays:(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10),
    banner(){},sound:{play(){}},badges:{has:()=>false},learnStore:{done:()=>0},
    solvedCount:()=>({s:0}),streak:{get:()=>({})},cityEarn:{get:()=>({wins:{},days:[]})}});
  const c = new CityController('L1');
  function capture() {
    // Ignore only the grouping boundary and the retained one-off ride flag.
    const picture=c.svg.markup.replace(/<\/g><g data-port-play="[^"]+">/,'')
      .replace(/(<g class="confetti">.*<\/g>)<\/g>$/, '</g>$1').replace(' data-port-ride="once"', '');
    assert.equal((picture.match(/class="sq"/g)||[]).length,64);
    digest.update(picture);
  }
  capture();
  const initial=c.svg.lastElementChild;
  c.press(30); capture(); assert.match(c.svg.markup,/selected-base/);
  c.hint(); capture(); assert.match(c.svg.markup,/class="blink"/);
  if(current) { assert.ok(initial); assert.equal(c.svg.lastElementChild,initial); }
  for (const [k,level] of [...LEVELS,...DAILY].entries()) {
    if(k<LEVELS.length) c.start(k);
    else {
      day=new Date(Date.UTC(2026,11,1+k-LEVELS.length)).toISOString().slice(0,10);
      c.start('day');
    }
    assert.equal(c.level.id,level.id); capture();
    for(const [i,kind] of level.answer) {c.pick(kind); c.press(i); capture();}
    assert.ok(c.done);
    if(k===3) assert.match(c.svg.markup,/data-port-ride="once"/);
  }
  c.startTown();capture();
  const town=c.svg.lastElementChild, reads=cost.reads;
  for(const [i,kind] of [[58,'house'],[49,'cafe'],[34,'tram'],[51,'library']]) {
    c.pick(kind);c.press(i);capture();
  }
  assert.match(c.svg.markup,/city-gift-villa-d/);
  c.press(51);capture();assert.doesNotMatch(c.svg.markup,/city-gift-villa-d/);
  if(current) {assert.equal(c.svg.lastElementChild,town);assert.ok(cost.reads-reads<=20);}
  dataset.light='night';c.paint();capture();assert.match(c.svg.markup,/city-tile-walk-n/);
  dataset.hanukkahNight='4';c.paint();capture();assert.match(c.svg.markup,/city-hanukkiah-4-n/);
  dataset.lite='chosen';c.paint();capture();assert.doesNotMatch(c.svg.markup,/hm-gulls/);
  delete dataset.lite;reduced=true;c.pick('library');c.press(51);capture();
  assert.match(c.svg.markup,/hm-gulls/);assert.doesNotMatch(c.svg.markup,/hm-(dock|spark|package)/);
  const progress=JSON.parse(saved);
  progress.stars={L1:1,L2:2,L3:3,L4:'2'};saved=JSON.stringify(progress);c.paint();capture();
  assert.doesNotMatch(c.svg.markup,/data-port-park/);
  progress.stars.L4=1;saved=JSON.stringify(progress);c.paint();capture();
  assert.match(c.svg.markup,/data-port-park="open"/);
  const lit=c.svg.lastElementChild;
  progress.stars.L4=3;saved=JSON.stringify(progress);c.paint();capture();
  if(current) assert.equal(c.svg.lastElementChild,lit);
  c.destroy();
  return {cost,hash:digest.update(saved).digest('hex')};
}

for (let i=0;i<=LEVELS.length;i++) {
  const progress=Object.fromEntries(LEVELS.slice(0,i).map(l=>[l.id,1]));
  assert.equal(nextStory(progress),i%LEVELS.length);
}
const result=visit(city,true);
assert.ok(result.cost.full < result.cost.frames/2);
assert.equal(result.cost.tiles,result.cost.full*64);
console.log('PASS story, daily, town, hints, undo, lighting, holiday, lite, reduced motion, imported progress',result.cost);
if(baseline) {
  const old=visit(baseline,false);
  assert.equal(result.hash,old.hash);
  assert.equal(result.cost.frames,old.cost.frames);
  for(const k of ['bytes','full','tiles','reads']) assert.ok(result.cost[k]<old.cost[k],k);
  console.log('PASS identical scene content and saves, baseline',old.cost);
}
