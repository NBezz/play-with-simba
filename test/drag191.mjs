// node test/drag191.mjs • production Board event handlers with a manual display clock
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {Chess} from 'chess.js';
const hook = registerHooks({load(url, ctx, next) {
  if (/\.(mp3|webp)\?url$/.test(url)) return {format:'module', shortCircuit:true, source:'export default ""'};
  return next(url, ctx);
}});
Object.defineProperty(globalThis, 'localStorage', {configurable:true,value:{getItem:()=>null}});
globalThis.__SIMBA_NATIVE__ = true;
const {Board} = await import('../src/board.js');
hook.deregister();
globalThis.matchMedia = () => ({matches:false});
let id = 0;
const frames = new Map();
globalThis.requestAnimationFrame = fn => {frames.set(++id,fn); return id;};
globalThis.cancelAnimationFrame = k => frames.delete(k);
function frame() {
  for (const [k,f] of [...frames]) if (frames.delete(k)) f();
}
function board(tilt = false, orient = 'w') {
  const chess = new Chess();
  if (orient === 'b') chess.move('d4');
  const from = orient === 'w' ? 'e2' : 'e7', to = orient === 'w' ? 'e4' : 'e5';
  globalThis.window = new EventTarget();
  let writes = 0, lookups = 0;
  globalThis.document = Object.assign(new EventTarget(), {hidden:false,documentElement:{dataset:{}},
    elementFromPoint(x,y) {
      lookups++;
      return {closest:()=>({dataset:{square:y === 180 ? to : 'c4'}})};
    }
  });
  const moves = [], classes = new Set();
  const piece = {style:new Proxy({}, {set(o,k,v){if (k==='transform') writes++; o[k]=v; return true;}}),
    getAnimations:()=>[], classList:{add:s=>classes.add(s),remove:s=>classes.delete(s)}};
  const b = Object.assign(Object.create(Board.prototype), {
    chess, mover:orient, orientation:orient, is3d:tilt, promo:{hidden:true}, interactive:true,
    root:{animate(){},getBoundingClientRect:()=>({width:320,top:0,left:0})}, cellOf:()=>({dataset:{square:from}}),
    els:new Map([[from,piece]]), onMove:m=>moves.push(m), render(){}, layout(){}, run(){}
  });
  function start() { b.dragStart({button:0, pointerId:1, isPrimary:true, clientX:180,clientY:260}); }
  function send(type='pointermove', y=163, pointerId=1) {
    window.dispatchEvent(Object.assign(new Event(type, {cancelable:true}), {pointerId,clientX:180,clientY:y}));
  }
  return {b,from,to,piece,moves,classes,start,send,writes:()=>writes,lookups:()=>lookups};
}
for (const tilt of [true,false]) for (const side of ['w','b']) {
  const f = board(tilt,side);
  f.start(); f.send('pointermove',256);
  assert.equal(f.writes(),0);
  f.send();
  assert.equal(f.writes(),1,'first drag is immediate');
  for (let i=0; i<240; ++i) f.send('pointermove', 200-i%20);
  assert.equal(frames.size,1);
  f.send('pointermove',180); frame();
  assert.equal(f.writes(),2,'only one extra transform in a burst');
  if (tilt) { assert.equal(f.lookups(),2); assert.equal(f.piece.style.transform, f.b.tf(f.to,22,1.12)); }
  else assert.ok(f.piece.style.transform.includes('385%'));
  f.send(); f.send('pointerup',180,2);
  assert.equal(frames.size,1);
  f.send('pointerup',180); frame(); f.send('pointerup',180);
  assert.deepEqual(f.moves,[{from:f.from,to:f.to}]);
  assert.equal(f.writes(),2,'no stale transform after drop');
  assert.ok(!f.b.cancelDrag && !f.classes.has('dragging'));
  for (const end of ['pointercancel','blur','pagehide','pause','visibilitychange','rotation','disabled','replacement','invalid']) {
    const g = board(tilt,side);
    g.start(); g.send(); g.send();
    if (end === 'pause' || end === 'visibilitychange') document.dispatchEvent(new Event(end));
    else if (end === 'rotation') g.b.set({orientation:side==='w'?'b':'w'});
    else if (end === 'disabled') g.b.set({interactive:false});
    else if (end === 'replacement') g.b.set({chess:new Chess()});
    else if (end === 'invalid') g.send('pointerup',111);
    else g.send(end);
    assert.ok(!g.b.cancelDrag && !g.classes.has('dragging'), end);
    assert.equal(frames.size,0,end);
    g.send('pointerup',180); frame();
    assert.deepEqual(g.moves,[],end);
    assert.equal(g.writes(),2,end);
  }
}
console.log('PASS drag burst, newest sample, actual drop, 2D / 3D and both orientations, multitouch and 9 interruptions');
