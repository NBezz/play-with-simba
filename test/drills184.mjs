// Offline Node regression checks for four timed games. No browser, server, storage or phone is needed.
import assert from 'node:assert/strict';
import {Chess} from 'chess.js';
import {PUZ, THEMES} from '../src/theme-puzzles.js';
import arcade from '../src/feat/arcade.js';
import {isLight, squareDeck, positionDeck, hangingTargets} from '../src/feat/arcade-drills.js';
let checks = 0;
function pass(name) { checks++; console.log('PASS', name); }

const original = new Map();
function mock(name, value) {
  original.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
  Object.defineProperty(globalThis, name, {configurable: true, value});
}
const initialRandom = Math.random;
let seed = 184, now = 0, modal = false, nextTimer = 0;
const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const intervals = new Map(), timers = new Map();
const nextTick = ms => {
  now += ms;
  for (const [id, {when, fn}] of timers) if (when <= now) { timers.delete(id); fn(); }
  for (const fn of intervals.values()) fn();
};
const doc = Object.assign(new EventTarget(), {documentElement:{dataset:{}}, hidden:false, querySelector: () => modal ? {} : null});
const hide = value => { doc.hidden = value; doc.dispatchEvent(new Event('visibilitychange')); };
const noop = () => {};
function h(tag, props, ...children) {
  return Object.assign(new EventTarget(), {
    tag, props, children, style:{}, dataset:{}, classList:{add:noop, remove:noop, toggle:noop},
    replaceChildren(...kids) { this.children=kids; }, querySelectorAll:()=>[], querySelector:()=>null
  });
}
const controls = h(), notes = new Map(), bursts = [];
const x = {
  Chess, h, app:h(), head:h(), panel:h(), boardHost:h(), $:()=>controls, ic:k=>k, t:k=>k,
  board:{marks:notes,set:noop,clearMarks:()=>notes.clear(),clearArrows:noop,arrow:noop,
    mark:(sq,kind)=>kind ? notes.set(sq,kind) : notes.delete(sq),burst:(sq,kind)=>bursts.push(kind)},
  sound:{play:noop},respect:{add:noop},confetti:noop,
  loadTheme:k=>THEMES[k].map(i=>PUZ[i]),
  uciMove:s=>({from:s.slice(0,2),to:s.slice(2,4),promotion:s[4]})
};
const {ArcadeController} = arcade(x);
async function start(game) {
  x.controller?.destroy();
  assert.equal(intervals.size + timers.size,0);
  const c = x.controller = new ArcadeController(game);
  await c.start(game);
  assert.equal(c.running,true);
  assert.equal(intervals.size,1);
  return c;
}

try {
  mock('document',doc);
  mock('window',new EventTarget());
  mock('matchMedia',()=>({matches:false}));
  mock('performance',{now:()=>now});
  mock('setInterval',fn=>{intervals.set(++nextTimer,fn);return nextTimer;});
  mock('clearInterval',id=>intervals.delete(id));
  mock('setTimeout',(fn,ms)=>{timers.set(++nextTimer,{when:now+ms,fn});return nextTimer;});
  mock('clearTimeout',id=>timers.delete(id));
  mock('localStorage',{getItem:()=>null,setItem:noop});
  for (const rng of [()=>0, random]) {
    Math.random = rng;
    const draw=squareDeck();
    let last;
    for (let k=0;k<4;k++) {
      const board=Array.from({length:64},draw);
      assert.notEqual(last,board[0]);
      assert.equal(new Set(board).size,64);
      for (let i=0;i<64;i+=8) {
        const block = board.slice(i,i+8);
        assert.equal(block.filter(isLight).length,4);
        assert.equal(new Set(block.map(s=>[s[0]>'d',s[1]>'4',isLight(s)].join())).size,8);
      }
      last=board[63];
    }
  }
  assert.equal(isLight('a1'),false); assert.equal(isLight('h1'),true);
  pass('512 draws: every block of eight covers all quadrants and both colours, no repeats in 64');
  const deck = positionDeck([PUZ[0],PUZ[0],PUZ[2]]);
  assert.equal(deck.size,2); assert.notEqual(deck.draw()[0],deck.draw()[0]);
  pass('overlapping theme lists cannot repeat a puzzle ID');
  // The knight on e7 geometrically attacks c6, but its king on e8 pins it to the e-file.
  for (const turn of ['w','b']) {
    const c = new Chess('4k3/4n3/2P5/8/8/8/8/4R1K1 '+turn+' - - 0 1');
    assert.deepEqual(c.attackers('c6','b'),['e7']);
    assert.deepEqual(hangingTargets(c,Chess),[]);
  }
  pass('Sharp Eye rejects pinned-only attacks on either side');
  const mate=await start('mate'), positions=new Set();
  let yes=0;
  for(let i=0;i<64;i++){
    assert.ok(mate.chess.inCheck());
    assert.equal(mate.isMate,mate.chess.isCheckmate());
    yes+=Number(mate.isMate);
    if ((i+1)%8===0) assert.equal(yes,(i+1)/2);
    const fen=mate.chess.fen().split(' ')[0];
    assert.ok(!positions.has(fen));positions.add(fen);
    const button=controls.children[mate.isMate?0:1].props.onclick;
    button();button();assert.equal(mate.right,i+1);
    nextTick(400);
    button();assert.equal(mate.right,i+1,'stale choice must not apply to a new position');
  }
  assert.equal(mate.left,60000);
  pass('64 unique check diagrams, 32 mates and 32 escapes verified by chess.js, stale and duplicate inputs ignored');
  const eye=await start('eye'), seen=new Set();
  for(let i=0;i<60;i++){
    const fen=eye.chess.fen().split(' ')[0];
    assert.ok(!seen.has(fen));seen.add(fen);
    assert.ok(eye.targets.size>=1 && eye.targets.size<=3);
    for (const target of eye.targets) {
      const side=eye.chess.get(target).color;
      assert.equal(eye.chess.attackers(target,side).length,0);
      const c = side===eye.chess.turn() ? new Chess(fen+' '+(side==='w'?'b':'w')+' - - 0 1') : eye.chess;
      assert.ok(c.moves({verbose:true}).some(m=>m.to===target && m.captured));
      eye.onSquare(target);eye.onSquare(target);
    }
    assert.equal(eye.right,i+1);nextTick(400);
  }
  pass('60 distinct Sharp Eye diagrams, legal captures for both sides, no points for duplicate taps');
  const coord=await start('coord');
  nextTick(1400); const remaining=coord.left; assert.equal(remaining,28600);
  hide(true);nextTick(61000);coord.onSquare(coord.want);assert.equal(coord.right,0);
  hide(false);assert.equal(coord.left,remaining);
  doc.dispatchEvent(new Event('pause')); nextTick(33000);doc.dispatchEvent(new Event('resume'));
  assert.equal(coord.left,remaining);
  window.dispatchEvent(new Event('pagehide'));nextTick(40000);window.dispatchEvent(new Event('pageshow'));
  assert.equal(coord.left,remaining);
  modal=true;coord.clockVis();nextTick(45000);coord.onSquare(coord.want);
  modal=false;coord.clockVis();assert.equal(coord.right,0);assert.equal(coord.left,remaining);
  nextTick(500);assert.equal(coord.left,remaining-500);
  pass('background, native pause, pagehide and modal dialogs freeze the timer and input');
  const wrong=coord.want==='a1'?'a2':'a1';
  coord.onSquare(wrong);assert.equal(coord.left,remaining-2500);
  assert.equal(notes.get(wrong),'defend');
  const prompt=coord.want;
  coord.onSquare(prompt);coord.onSquare(prompt);
  assert.equal(coord.right,1);assert.equal(notes.size,0);assert.equal(timers.size,0);
  assert.equal(coord.left,remaining-2500,'duplicated tap does not penalise the next square');
  coord.left=40;now+=41;coord.onSquare(coord.want);
  assert.equal(coord.running,false);assert.equal(coord.right,1);
  pass('two-second penalty, stale feedback removed, no late tap between ticks');
  const color=await start('color');
  const sq=color.want, answer=controls.children[isLight(sq)?1:0].props.onclick;
  answer();nextTick(400);hide(true);nextTick(44000);hide(false);
  assert.equal(color.want,sq);assert.equal(color.locked,true);
  nextTick(800);assert.notEqual(color.want,sq);assert.equal(color.left,30000);
  answer();assert.equal(color.locked,false);
  pass('feedback survives interruption and does not consume the next round');
  doc.documentElement.dataset.lite='test';
  const before=bursts.length;
  controls.children[isLight(color.want)?0:1].props.onclick();
  assert.equal(color.right,1);assert.equal(bursts.length,before);
  await color.start('color');assert.equal(intervals.size,1);assert.equal(color.locked,false);
  color.destroy();assert.equal(intervals.size+timers.size,0);
  pass('lite mode skips effects, restart and exit dispose old timers');
  console.log('TOTAL', checks, 'PASS', checks, 'FAIL 0');
} finally {
  x.controller?.destroy();
  Math.random=initialRandom;
  for(const [key,old] of original) { if(old) Object.defineProperty(globalThis,key,old); else delete globalThis[key]; }
}
