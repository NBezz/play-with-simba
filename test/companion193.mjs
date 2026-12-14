// node --unhandled-rejections=strict test/companion193.mjs
// Production chess.js, flightPlan and companion, synthetic DOM and WAAPI time.
import assert from 'node:assert/strict';
import {getEventListeners} from 'node:events';
import {Chess} from 'chess.js';
import {flightPlan} from '../src/feat/choreography190.js';
import {gazeFrames} from '../src/feat/gaze193.js';

let now=0, serial=0, flights=0, cancellations=0;
const timers=new Map(), live=new Set(), log=[];
globalThis.setTimeout=(fn,ms=0)=>{
  assert.ok(Number.isFinite(ms) && ms>=0);
  timers.set(++serial,{fn,at:now+ms});
  return serial;
};
globalThis.clearTimeout=id=>timers.delete(id);
const drain=()=>new Promise(resolve=>setImmediate(resolve));
async function tick(ms=0) {
  const until=now+ms;
  await drain();
  for(let i=0; ; i++) {
    const next=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];
    if(!next || next[1].at>until) break;
    assert.ok(i<200,'runaway companion timer');
    timers.delete(next[0]); now=next[1].at;
    next[1].fn(); await drain();
  }
  now=until;
}
class Element extends EventTarget {
  constructor(tag) {
    super();
    this.tagName=tag.toUpperCase(); this.dataset={}; this.style={}; this.children=[];
    this.className=''; this.classList={contains:k=>this.className.split(/\s+/).includes(k)};
  }
  setAttribute(k,v) { this[k==='class'?'className':k]=v; }
  append(...nodes) { for(const el of nodes) {this.children.push(el); el.parentElement=this;} }
  get isConnected() { return this===document.body || !!this.parentElement?.isConnected; }
  closest(sel) { return this.hidden && sel.includes('[hidden]') ? this : this.parentElement?.closest(sel) ?? null; }
  checkVisibility() { return this.isConnected && !this.closest('[hidden]'); }
  set innerHTML(html) {
    this.children=[];
    // Keep actual class names from the generated SVG, without a rendering engine.
    for(const [,tag,attrs] of html.matchAll(/<([\w-]+)\b([^>]*)>/g)) {
      const node=new Element(tag);
      node.className=attrs.match(/\bclass=["']([^"']+)["']/)?.[1] ?? '';
      this.append(node);
    }
  }
  querySelectorAll(sel) {
    return this.children.filter(el=>sel[0]==='.'?el.classList.contains(sel.slice(1)):el.tagName===sel.toUpperCase());
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] ?? null; }
  getAnimations() { return [...live].filter(a=>a.el===this); }
  animate(frames,opts) {
    assert.ok(Number.isFinite(opts.duration) && opts.duration>0);
    assert.doesNotMatch(JSON.stringify(frames),/NaN|Infinity|undefined/);
    const {promise,resolve,reject}=Promise.withResolvers();
    const a={el:this,frames,opts,finished:promise,cancel(){
      if(!live.delete(a)) return;
      clearTimeout(id); cancellations++;
      reject(new DOMException('Cancelled','AbortError')); a.oncancel?.();
    }};
    const id=setTimeout(()=>{live.delete(a); resolve(); a.onfinish?.();},opts.duration+(opts.delay||0));
    live.add(a); log.push(a); return a;
  }
}
const media=Object.assign(new EventTarget(),{matches:false});
globalThis.matchMedia=()=>media;
globalThis.window=new EventTarget();
globalThis.document=Object.assign(new EventTarget(),{
  createElement:tag=>new Element(tag), body:new Element('body'),
  hidden:false, documentElement:new Element('html')
});
const {createCompanion}=await import('../src/feat/companion193.js');
const cat=createCompanion(), {el}=cat;
document.body.append(el);
const feel=()=>el.dataset.feeling;
assert.equal(el.tagName,'SPAN');
assert.ok(el.querySelector('svg'));
const eyes=el.querySelector('.s193-pupils');
assert.ok(eyes);
assert.equal(feel(),'calm');
function idle() {
  assert.equal(feel(),'calm');
  assert.equal(el.dataset.tracking,undefined,'stale gaze indicator');
  assert.equal(live.size,0,'ongoing companion animation');
  assert.equal(timers.size,0,'pending companion timer');
}
function position(chess,san,flipped=false,drag=false) {
  const move=chess.move(san);
  const board={chess,xy(sq) {
    const x=sq.charCodeAt(0)-97,y=8-Number(sq[1]);
    return flipped?[7-x,7-y]:[x,y];
  },tf(sq) {const [x,y]=this.xy(sq); return 'translate('+100*x+'%,'+100*y+'%)';}};
  const piece={dataset:{code:move.color+move.piece}};
  const step={from:move.from,to:move.to,el:piece};
  if(move.promotion) step.code=move.color+move.promotion;
  if(drag) piece.dragFrom='translate(240%,352%) scale(1.2)';
  const plan=flightPlan(board,step,false,!!move.captured && !move.isEnPassant());
  delete piece.dragFrom;
  return {board,move,step,plan,hit:plan.duration*.78};
}
function start(p,player=true) {
  const {board,move,step,plan}=p;
  const prev=log.length;
  cat.prepare(board.chess,move,player);
  assert.equal(log.length,prev,'reaction before the move');
  const land=cat.follow(board,step,plan);
  assert.equal(log.length,prev+1,'expected one gaze animation');
  const a=log.at(-1);
  assert.equal(el.dataset.tracking,'yes');
  assert.equal(a.el,eyes,'only pupils move before contact');
  assert.equal(a.opts.duration,plan.duration);
  assert.deepEqual(a.frames,gazeFrames(board,step,plan));
  flights++;
  return land;
}
async function complete(p,player,expected) {
  const land=start(p,player);
  await tick(p.hit);
  assert.equal(feel(),'calm','early emotion');
  land?.();
  assert.equal(feel(),expected,p.move.san);
  const n=log.length, scheduled=[...timers.keys()];
  land?.();
  assert.equal(log.length,n,'duplicate reaction');
  assert.deepEqual([...timers.keys()],scheduled,'duplicate landing replayed a reaction');
  await tick(4000); idle();
  land?.(); idle();
  assert.equal(p.board.chess.fen(),p.move.after,'companion mutated the position');
}

cat.react('hello');
assert.equal(feel(),'hello');
cat.reset(); await tick(); idle();
const positions=[
  [undefined,'Nf3','calm','calm'],
  ['4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 12','exd6','spark','focus'],
  ['1r2k3/P7/8/8/8/8/8/4K3 w - - 0 12','axb8=Q+','cheer','kind'],
  ['r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1','O-O-O','spark','focus'],
  ['7k/6r1/5KQ1/8/8/8/8/8 w - - 0 1','Qxg7#','mate','kind'],
  ['8/8/8/8/8/5kq1/6R1/7K b - - 0 1','Qxg2#','mate','kind']
];
for(const [fen,san,own,opp] of positions) for(const flip of [false,true]) for(const player of [false,true]) {
  cat.reset();
  await complete(position(new Chess(fen),san,flip,!player),player,player?own:opp);
}
// The knight wins a rook two plies after the fork. Reset must forget the
// combination even though chess.js still knows the same complete game.
for(const forget of [false,true]) {
  cat.reset();
  const c=new Chess('3k4/r6p/8/8/1N6/8/8/4K3 w - - 0 1');
  await complete(position(c,'Nc6+'),true,'cheer');
  await complete(position(c,'Ke8'),false,'calm');
  if(forget) cat.reset();
  await complete(position(c,'Nxa7'),true,forget?'spark':'cheer');
}
const fixture=()=>position(new Chess(positions[2][0]),positions[2][1]);
function ignored({board,step,plan}) {
  const n=log.length;
  cat.follow(board,step,plan)?.();
  assert.equal(log.length,n,'unexpected animation');
  idle();
}
{
  const p=fixture();
  ignored(p);
  cat.prepare(p.board.chess,p.move,true);
  cat.reset(); ignored(p);
  cat.prepare(p.board.chess,p.move,true);
  ignored({...p,step:{...p.step,to:'c8'}});
  cat.prepare(p.board.chess,p.move,true);
  ignored({...p,board:{...p.board,chess:new Chess(p.move.after)}});
  const stale=start(p);
  p.board.chess.undo();
  stale?.(); await tick(); idle();
  cat.prepare(p.board.chess,p.move,true);
  ignored(p);
  cat.reset();
}
// Every attempt has the same FEN and endpoints. Old callbacks must still be
// invalid, including when a newer attempt is already on its way.
{
  const p=fixture(), stale=[];
  for(let i=0;i<20;i++) {
    stale.push(start(p));
    await tick(10);
    assert.equal(eyes.getAnimations().length,1,'gaze accumulated');
  }
  const current=stale.pop(), count=log.length;
  for(const old of stale) old?.();
  assert.equal(log.length,count,'stale landing started an animation');
  assert.equal(feel(),'calm');
  await tick(p.hit-10);
  current?.(); assert.equal(feel(),'cheer');
  cat.reset(); await tick(); idle();
}
const signals=[[document,'pause'],[window,'pagehide'],[window,'simba-lite'],[document,'visibilitychange'],[media,'change']];
for(const [host,type] of signals) for(const stage of ['waiting','flying','reacting']) {
  const p=fixture();
  let land;
  if(stage==='waiting') cat.prepare(p.board.chess,p.move,true);
  else {
    land=start(p);
    await tick(stage==='reacting'?p.hit:p.hit-1);
    if(stage==='reacting') {land?.(); assert.equal(feel(),'cheer');}
  }
  if(type==='visibilitychange') document.hidden=true;
  if(type==='simba-lite') document.documentElement.dataset.lite='on';
  if(type==='change') media.matches=true;
  host.dispatchEvent(new Event(type)); host.dispatchEvent(new Event(type));
  await tick(); idle();
  document.hidden=media.matches=false; delete document.documentElement.dataset.lite;
  land?.(); ignored(p);
  await tick(4000); idle();
}
for(const [object,key] of [[document,'hidden'],[el,'hidden'],[document.body,'hidden'],
                          [media,'matches'],[document.documentElement.dataset,'lite']]) {
  const p=fixture();
  const late=start(p);
  object[key]=true;
  late?.(); idle();
  cat.react('hello'); idle();
  cat.prepare(p.board.chess,p.move,true); ignored(p);
  if(key==='lite') delete object[key]; else object[key]=false;
  ignored(p);
}
{
  const p=fixture();
  const stale=start(p);
  cat.reset(); stale?.(); idle();
  const late=start(p);
  cat.destroy(); late?.(); await tick(); idle();
  cat.react('hello'); cat.prepare(p.board.chess,p.move,true); ignored(p);
  for(const [host,type] of signals)
    assert.equal(getEventListeners(host,type).length,0,'listener leak '+type);
}
console.log('PASS 193 companion: contact, six emotions, history, stale landings, background and disposal',
  {flights,animations:log.length,cancellations});
