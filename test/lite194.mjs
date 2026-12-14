// node test/lite194.mjs — the actual comfort menu handler and companion.
// No real profile, browser, WebView or operating-system settings are used.
import assert from 'node:assert/strict';
import {getEventListeners} from 'node:events';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {Chess} from 'chess.js';
import {createCompanion} from '../src/feat/companion193.js';
import {ownCheck} from '../src/feat/check192.js';
import {flightPlan} from '../src/feat/choreography190.js';

// Only extract the UI function. The rest of app.js would start the full app.
const source=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
const start=source.indexOf('function comfortMenu()'), end=source.indexOf('function problemText()',start);
assert.ok(start>=0 && end>start);
const buttons={}, noop=()=>{};
function h(tag,attrs,...children) {
  const el={...attrs,children,setAttribute(k,v){this[k]=v;}};
  for(const child of children) if(child && typeof child==='object') child.parentElement=el;
  if(attrs['data-lite-pref']) buttons[attrs['data-lite-pref']]=el;
  return el;
}
const media=Object.assign(new EventTarget(),{matches:false});
const live=new Set();
const pupils={animate(){
  const {promise,reject}=Promise.withResolvers();
  const flight={finished:promise,cancel(){
    if(live.delete(this)) reject(new DOMException('Cancelled','AbortError'));
  }};
  live.add(flight);
  return flight;
}};
globalThis.matchMedia=()=>media;
globalThis.window=new EventTarget();
globalThis.document=Object.assign(new EventTarget(),{
  hidden:false,documentElement:{dataset:{}},
  createElement:()=>({isConnected:true,closest:()=>null,dataset:{},querySelector:()=>pupils,setAttribute:noop})
});
const saved=new Map();
const menu=runInNewContext(source.slice(start,end)+'\ncomfortMenu;',{
  h,$:noop,t:x=>x,reminderRow:noop,IN_APP:true,mobileEdition:true,window,document,Event,
  dispatchEvent:window.dispatchEvent.bind(window),
  localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)},
  sessionStorage:{removeItem:noop}
});
const board={chess:new Chess(),xy(s){
  const x=s.charCodeAt(0)-97, y=8-Number(s[1]);
  return this.flipped?[7-x,7-y]:[x,y];
},tf(s){return 'translate('+this.xy(s).map(v=>v*100+'%').join(',')+')';}};
const cat=createCompanion();
menu();
const states=[];
const observe=()=>states.push(document.documentElement.dataset.lite);
window.addEventListener('simba-lite',observe);
for(const [fen,san] of [
  ['7k/6r1/5KQ1/8/8/8/8/8 w - - 0 1','Qxg7#'],
  ['8/8/8/8/8/5kq1/6R1/7K b - - 0 1','Qxg2#']
]) for(const flipped of [false,true]) for(const stage of ['tracking','reacting']) {
  board.flipped=flipped;
  board.chess.load(fen);
  const m=board.chess.move(san);
  const step={from:m.from,to:m.to,el:{dataset:{code:m.color+m.piece}}};
  const plan=flightPlan(board,step,false,true);
  cat.prepare(board.chess,m,true);
  const land=cat.follow(board,step,plan);
  assert.equal(cat.el.dataset.tracking,'yes');
  assert.equal(live.size,1);
  if(stage==='reacting') {
    land(); ownCheck(board);
    assert.equal(cat.el.dataset.feeling,'mate');
    assert.ok(board.check192);
  }
  // Click the actual button. Do not dispatch the event from the test.
  const n=states.length;
  buttons.on.onclick();
  assert.equal(saved.get('simba-lite-pref'),'on');
  assert.equal(buttons.on['aria-pressed'],'true');
  assert.equal(states.length,n+1,'manual lite must notify active animations');
  assert.equal(states.at(-1),'chosen','flag must be set before dispatch');
  assert.equal(live.size,0);
  assert.equal(cat.el.dataset.tracking,undefined);
  assert.equal(cat.el.dataset.feeling,'calm');
  assert.equal(board.check192,undefined);
  cat.react('hello');
  assert.equal(cat.el.dataset.feeling,'calm');
  buttons.off.onclick();
  assert.equal(document.documentElement.dataset.lite,undefined);
  land(); // An overdue contact must stay cancelled after leaving lite mode.
  await Promise.resolve();
  assert.equal(cat.el.dataset.feeling,'calm');
  assert.equal(board.chess.fen(),m.after);
}
cat.destroy();
window.removeEventListener('simba-lite',observe);
assert.equal(getEventListeners(window,'simba-lite').length,0);
console.log('PASS 194 manual lite: both colours, both orientations, 8 interruptions, no stale reactions');
