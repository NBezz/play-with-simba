// Count actual miniBoard and piece SVG insertions, without a browser or FPS estimates.
// Optional A/B comparison from review191: node test/cinema191.mjs --compare190
import {registerHooks} from 'node:module';
import {getEventListeners} from 'node:events';
import assert from 'node:assert/strict';
import {Chess} from 'chess.js';
import {pick} from '../src/content.js';
const hooks=registerHooks({load(url,ctx,next){
  if(/\.(webp|mp3)(\?|$)/.test(url))return {format:'module',source:"export default ''",shortCircuit:true};
  return next(url,ctx);
}});
const timers=new Set(),active=new Set();
globalThis.setTimeout=fn=>{timers.add(fn);return fn};
globalThis.clearTimeout=fn=>timers.delete(fn);
globalThis.matchMedia=()=>({matches:false});
let stats,dialog;
function h(tag,attrs={},...children){
  const n=Object.assign(new EventTarget(),{tag,attrs:{...attrs},children:[],style:{},
    classList:new Set((attrs.class||'').split(' ')),
    setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]},
    remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this);this.parent=null},
    append(...nodes){for(const c of nodes.filter(Boolean)){c.remove();c.parent=this;this.children.push(c)}},
    replaceChildren(...nodes){for(const c of this.children)c.parent=null;this.children=[];this.append(...nodes)},
    showModal(){dialog=this;this.open=true},close(){this.open=false;dialog=null;this.dispatchEvent(new Event('close'))},
    click(){if(!this.disabled){attrs.onclick?.();this.dispatchEvent(new Event('click'))}},focus(){},
    animate(){const a={cancel:()=>active.delete(a)};active.add(a);return a}
  });
  n.classList.remove=(...names)=>names.forEach(s=>n.classList.delete(s));
  Object.defineProperties(n,{
    firstElementChild:{get(){return this.children[0]}},
    innerHTML:{set(html){
      if(this.classList.has('td-rays'))return;
      const code=html.match(/href="#pc-(\w\w)"/)[1];
      stats.svg++;this.replaceChildren(h('svg',{code}));
    }}
  });
  n.append(...children);return n;
}
globalThis.document=Object.assign(new EventTarget(),{hidden:false,documentElement:{dataset:{}},body:h('body'),
  createElement:h,createElementNS:()=>({setAttribute(){},style:{}}),querySelector:()=>dialog});
document.body.prepend=()=>{};
const find=(key,n=dialog)=>n.tag===key||n.classList.has('cine-'+key)?n:n.children.map(c=>find(key,c)).find(Boolean);
const grid=()=>find('stage').firstElementChild;
const seek=i=>{const input=find('input');input.value=i;input.dispatchEvent(new Event('input'))};
function verify(fen,flip){
  const expected=new Chess(fen).board().flat().map(p=>p?p.color+p.type:undefined);
  const cells=grid().children;
  assert.deepEqual(cells.map(c=>c.firstElementChild?.attrs.code),flip?expected.reverse():expected);
  assert.ok(cells.every(c=>c.children.length<=1));
  assert.ok(grid().attrs['aria-label']);
}
async function setup(src){
  const {miniBoard}=await import(src+'board.js');
  const {pieceSVG}=await import(src+'pieces.js');
  const {installCinema,stories,filmFor}=await import(src+'feat/cinema190.js');
  const X={h,pieceSVG,lang:'en',pick,app:{querySelector:()=>null},
    miniBoard(...args){stats.boards++;return miniBoard(...args)}};
  installCinema(X);
  return {...X,stories,filmFor};
}
function workload(X){
  stats={boards:0,svg:0};
  const chess=new Chess();
  const line='e4 e5 Nf3 Nc6 Bc4 Bc5 O-O Nf6 d3 d6 Nc3 O-O Bg5 h6 Bh4 g5 Nxg5 hxg5 Bxg5 Be6'.split(' ');
  const positions=[chess.fen(),...line.map(s=>chess.move(s).after)];
  X.cinemaButton(chess,true).click();verify(positions[0],true);
  for(let pass=0;pass<10;pass++){
    for(let j=1;j<=40;j++){
      const i=j>20?40-j:j;
      seek(i);verify(positions[i],true);
    }
  }
  const counts={...stats};
  for(const i of [20,12,19,2,2,8,7,0,19,18,20,0]){
    seek(i);verify(positions[i],true);
  }
  find('close').click();
  stats={boards:0,svg:0};
  X.cinemaButton(chess,false).click();find('play').click();
  for(const fen of positions.slice(1)){
    assert.equal(timers.size,1);
    const [tick]=timers;timers.delete(tick);tick();
    assert.ok(active.size);
    for(const a of active)a.onfinish?.();
    active.clear();
    verify(fen,false);
  }
  assert.equal(timers.size,0);
  find('close').click();
  return {scrub:counts,playback:stats};
}
const X=await setup('../src/');
const current=workload(X);
assert.equal(current.scrub.boards,1);assert.ok(current.scrub.svg<550);
assert.equal(current.playback.boards,1);assert.ok(current.playback.svg<=54);
console.log('400 seeks and 20-ply replay, each with opening position, 191:',current);
if(process.argv.includes('--compare190')){
  const prior=workload(await setup('../../review190/src/'));
  console.log('Same workload, 190:',prior);
  assert.ok(prior.scrub.svg>current.scrub.svg*10);
  assert.ok(prior.playback.svg>current.playback.svg*10);
}
hooks.deregister();
for(const [fen,san] of [
  ['4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2','exd6'],
  ['4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1','O-O-O'],
  ['4k3/2P5/8/8/8/8/8/4K3 w - - 0 1','c8=N'],
  ['1r2k3/P7/8/8/8/8/8/4K3 w - - 0 1','axb8=Q+']
])for(const flip of [true,false]){
  stats={boards:0,svg:0};
  const c=new Chess(fen),m=c.move(san);
  X.cinemaButton(c,flip).click();
  const board=grid();
  find('next').click();assert.ok(active.size>=2);
  seek(0);assert.equal(active.size,0);verify(m.before,flip);
  find('next').click();
  document.hidden=true;document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(active.size,0);verify(m.after,flip);
  assert.equal(board.children.filter(s=>s.classList.has('td-king')).length,san.includes('+')?1:0);
  document.hidden=false;
  find('prev').click();find('next').click();find('close').click();
  assert.equal(active.size,0);assert.equal(stats.boards,1);
}
X.cinemaButton().click();
for(const [i,story] of X.stories.entries()){
  const select=find('select');
  select.value=i;select.dispatchEvent(new Event('change'));
  const {moves,answers,flipped}=X.filmFor(story);
  const target=()=>grid().children.filter(c=>c.attrs['data-candidate']);
  for(let j=0;j<3;j++){
    seek(moves.length-1);assert.equal(target().length,3);
    assert.ok(target().every(c=>getEventListeners(c,'click').length===1));
    target().find(c=>answers[c.attrs['data-candidate'].charCodeAt(0)-65].correct===false).click();
    seek(0);verify(moves[0].before,flipped);
    assert.ok(grid().children.every(c=>!c.classList.has('cine-miss')&&!getEventListeners(c,'click').length));
  }
  find('play').click();
  const [tick]=timers;timers.delete(tick);tick();assert.ok(active.size);
  find('play').click();assert.equal(active.size,0);assert.equal(timers.size,0);
}
find('close').click();
assert.equal(getEventListeners(document,'visibilitychange').length,0);
const {replayButton}=await import('../src/feat/lesson189.js');
stats={boards:0,svg:0};
replayButton({...X,POSE:()=>''}).click();
const forward=dialog.children.at(-1).children.at(-1);
forward.click();forward.click();
assert.equal(active.size,2);
assert.equal(stats.boards,3);
document.hidden=true;document.dispatchEvent(new Event('visibilitychange'));
assert.equal(active.size,0);
document.hidden=false;
forward.click();assert.equal(active.size,1);
dialog.close();assert.equal(active.size,0);
assert.equal(getEventListeners(document,'visibilitychange').length,0);
console.log('PASS special moves, orientations, seek during animation, quizzes, pause, hide, close');
