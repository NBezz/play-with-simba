// No engine moves are scheduled by the animation layer. Exercise the six
// paths and real chess events with an interruptible Web Animations stub.
import assert from 'node:assert/strict';
import {getEventListeners} from 'node:events';
import {Chess} from 'chess.js';
import {flightPlan} from '../src/feat/choreography190.js';
import {phoneMove} from '../src/feat/motion188.js';

const board = {
  xy(sq) {
    const x = sq.charCodeAt(0)-97, y = 8 - Number(sq[1]);
    return this.flipped ? [7-x,7-y] : [x,y];
  },
  tf(sq) { const [x,y] = this.xy(sq); return `translate(${100*x}%,${100*y}%)`; }
};
function verify(frames) {
  let offset = -1;
  for (const frame of frames) {
    assert.doesNotMatch(frame.transform,/undefined|NaN|Infinity/);
    if (frame.offset != null) {
      assert.ok(frame.offset > offset && frame.offset <= 1);
      offset = frame.offset;
    }
    if (frame.opacity != null) assert.ok(frame.opacity >= 0 && frame.opacity <= 1);
    assert.ok(Object.keys(frame).every(key=>['offset','transform','opacity','easing'].includes(key)));
  }
}
const center = frame => frame.transform.match(/^translate\(([^%]+)%,([^%]+)%\)/).slice(1).map(x=>Number(x)/100);
const angle = frame => Number(frame.transform.match(/rotate\(([^)]+)rad\)/)[1]);
const plan = (type, from, to, vault=false, take=false) =>
  flightPlan(board, {from,to,el:{dataset:{code:'w'+type}}},vault,take);

const squares = Array.from({length:64}, (_,n)=>String.fromCharCode(97+n%8)+(1+Math.floor(n/8)));
let checked = 0;
for (const flipped of [false,true]) {
  board.flipped = flipped;
  const poses = new Set();
  for (const type of 'pnbrqk') {
    const {piece} = plan(type,'d4','e5');
    poses.add(piece[5].transform);
  }
  assert.equal(poses.size,6);
  // Cover the whole board, including projected edges, without a browser.
  for (const from of squares) for (const to of squares) {
    if (from===to) continue;
    const [x,y] = board.xy(from), [u,v] = board.xy(to);
    const dx = Math.abs(x-u), dy = Math.abs(y-v);
    const type = dx*dy === 2 ? 'n' : dx===dy ? 'b' : dx*dy===0 ? 'r' : null;
    if (!type) continue;
    const {piece,shadow,tail,duration} = plan(type,from,to,false,true);
    for (const list of [piece,shadow,tail]) verify(list);
    assert.equal(piece.at(-1).transform,board.tf(to));
    assert.ok(duration<=380);
    for (let i=1;i<=10;i++) {
      const [a,b] = center(shadow[i]), [c,d] = center(piece[i]);
      assert.ok(Math.abs(a-c)<1e-7 && d>-.11 && d<7.03);
      assert.ok(Math.abs((a-x)*(v-y)-(b-y)*(u-x)) < 1e-6);
      assert.ok(Math.abs(angle(tail[i])-angle(tail[i-1])) <= Math.PI + 1e-7);
    }
    checked++;
  }
  const pawn = plan('p','e2','e4');
  assert.deepEqual(center(pawn.piece[5]),board.xy('e3'));
  for (const [from,to] of [['a1','d1'],['h8','f8']]) {
    const {piece,shadow} = plan('r',from,to,true);
    const rim = board.xy(from)[1];
    assert.equal(center(shadow[5])[1],rim);
    assert.ok(Math.abs(center(piece[5])[1]-rim) > .4);
    assert.ok(piece.slice(0,11).every(f=>center(f)[1]>=0));
  }
}

const media = Object.assign(new EventTarget(),{matches:false});
globalThis.document = Object.assign(new EventTarget(),{
  documentElement:{dataset:{pieces:'enamel'}}, createElement:node, hidden:false
});
globalThis.window = new EventTarget();
globalThis.matchMedia = () => media;
let log = [], sounds = [];
const live = new Set(), wait = new Set();
function node(code) {
  const classes = new Set();
  return {style:{},dataset:{code}, className:'', remove(){live.delete(this);},
    classList:{add:n=>classes.add(n), remove:n=>classes.delete(n), contains:n=>classes.has(n)},
    animate(frames,opts) {
      verify(frames);
      assert.ok(opts.delay>=0 && opts.duration+opts.delay<=580);
      let cancel;
      const finished = new Promise((_,r)=>{cancel=r;});
      const a = {cancel:()=>{a.canceled=true;cancel();}, finished, node:this};
      log.push(a); return a;
    }
  };
}
Object.assign(board,{
  layer:{append(n){live.add(n);}},
  run(n,f,o){const a=n.animate(f,o); wait.add(a); return a;},
  makePiece(code){const el=node(code); live.add(el); return el;}
});
const events = [
  ['4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 12','exd6',['passant','facets']],
  ['4k3/8/3p4/4P3/8/8/8/4K3 w - - 0 12','exd6',['facets']],
  ['1r2k3/P7/8/8/8/8/8/4K3 w - - 0 12','axb8=Q+',['facets','ascend','check']],
  ['4k3/P7/8/8/8/8/8/4K3 w - - 0 12','a8=N',['ascend']],
  ['r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1','O-O',['clasp']],
  ['r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1','O-O-O',['clasp']],
  [undefined,'Nf3',[]]
];
for (const flipped of [false,true]) for (const animate of [true,false]) for (const [fen,san,effects] of events) {
  log=[]; live.clear(); wait.clear();
  board.flipped=flipped;
  const c=board.chess=new Chess(fen);
  const next=new Map(c.board().flat().filter(Boolean).map(p=>[p.square,board.makePiece(p.color+p.type)]));
  const m=c.move(san), taken=new Map(), promotions=[], moves=[];
  function move(from,to,code) {
    const el=next.get(from); next.delete(from); next.set(to,el);
    (code?promotions:moves).push({from,to,el,code});
  }
  if (m.captured) {
    const sq=m.isEnPassant()?m.to[0]+m.from[1]:m.to;
    taken.set(sq,next.get(sq)); next.delete(sq);
  }
  move(m.from,m.to,m.promotion&&m.color+m.promotion);
  if (m.isKingsideCastle()) move('h1','f1');
  if (m.isQueensideCastle()) move('a8','d8');
  phoneMove(board,next,moves,promotions,taken,new Map(),animate,{play:x=>sounds.push(x)});
  const names=log.map(a=>a.node.className.split(' ')[1]);
  for (const effect of ['ascend','passant','check','clasp','facets']) {
    assert.equal(names.includes('flight-'+effect),animate&&effects.includes(effect),san+' '+effect);
  }
  assert.equal(wait.size,animate?moves.length+promotions.length:0);
  assert.ok(log.length<=(animate?12:0));
  document.dispatchEvent(new Event('pause'));
  await new Promise(setImmediate);
  assert.ok(log.every(a=>a.canceled));
  assert.equal(board.stopFlight,undefined);
  assert.equal(getEventListeners(media,'change').length,0);
  assert.equal(getEventListeners(document,'pause').length,0);
  assert.equal(live.size,next.size);
  for (const [sq,n] of next) {
    assert.ok(live.has(n) && !n.classList.contains('moving'));
    const p=c.get(sq); assert.equal(n.dataset.code,p.color+p.type);
  }
}
assert.equal(sounds.length,0);
console.log('PASS 190 motion:',checked,'flight paths, six motion profiles, two orientations, checks, castles, captures, promotions, en passant, pause and reduced motion');
