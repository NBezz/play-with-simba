// node test/mobile-touch.mjs — Node 22.15+. Actual Board input handlers, simulated events and hit testing.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {Chess} from 'chess.js';
import {test} from 'node:test';

// Vite normally turns these media imports into URLs.
const hook = registerHooks({load(url, context, next) {
  if (url.endsWith('.webp?url') || url.endsWith('.mp3?url')) return {shortCircuit:true, format:'module', source:'export default "";'};
  return next(url, context);
}});
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>null}});
const {Board} = await import('../src/board.js');
hook.deregister();

const noop = () => {};
function fixture(lang, mover) {
  globalThis.window = new EventTarget();
  const from = mover === 'w' ? 'e2' : 'e7', to = mover === 'w' ? 'e4' : 'e5';
  const moves = [], chess = new Chess();
  if (mover === 'b') chess.move('d4');
  const el = {style:{}, classList:{add:noop, remove:noop, toggle:noop}};
  const cell = square => ({
    dataset:{square}, style:{setProperty:noop}, attributes:new Set(), focus:noop,
    toggleAttribute(name, yes) { if (yes) this.attributes.add(name); else this.attributes.delete(name); },
    removeAttribute:noop, getAttribute:noop, setAttribute:noop,
    closest(s) {return s === '.square' ? this : (s === '.board' ? b.root : null);}
  });
  const b = Object.assign(Object.create(Board.prototype), {
    lang, mover, chess, orientation:mover, interactive:true, selected:null, targets:[], promo:{hidden:true},
    root:{getBoundingClientRect:()=>({left:0,top:0,width:320})},
    cells:new Map([from,to,'a8','a1'].map(s=>[s,cell(s)])), els:new Map([[from,el]]),
    marks:new Map(), alerts:new Map(), running:new Set(), reconcile:noop, run:noop, onMove:m=>moves.push(m)
  });
  globalThis.document = {elementFromPoint:()=>b.cells.get(to)};
  const start = (id=1, primary=true) => b.dragStart({button:0, pointerId:id, isPrimary:primary, target:b.cells.get(from), clientX:180, clientY:260});
  const fire = (type, id=1) => window.dispatchEvent(Object.assign(new Event(type), {pointerId:id, clientX:180, clientY:180}));
  return {b, from, to, moves, start, fire};
}
for (const [lang,mover] of [['ru','w'],['he','b']]) {
  test(lang+' tap twice and drag each produce one move', () => {
    const {b,from,to,moves} = fixture(lang,mover);
    b.activate(from); b.activate(to); assert.deepEqual(moves,[{from,to}]);
    const f = fixture(lang,mover);
    f.start(); f.fire('pointermove'); f.fire('pointerup'); f.fire('pointerup');
    assert.deepEqual(f.moves,[{from,to}]);
  });
  test(lang+' cancelled drag over a legal square does not play it', () => {
    const {start,fire,moves,b} = fixture(lang,mover);
    start(); fire('pointermove'); fire('pointercancel'); fire('pointerup');
    assert.deepEqual(moves,[]); assert.equal(b.selected,null);
  });
  test(lang+' second finger cannot finish or cancel the drag', () => {
    const {start,fire,moves,from,to} = fixture(lang,mover);
    start(); fire('pointermove'); fire('pointerup',2); fire('pointercancel',2);
    assert.deepEqual(moves,[]);
    fire('pointerup'); assert.deepEqual(moves,[{from,to}]);
  });
  test(lang+' secondary touch cannot start a new drag', () => {
    const {start,fire,moves} = fixture(lang,mover);
    start(2,false); fire('pointermove',2); fire('pointerup',2); assert.deepEqual(moves,[]);
  });
  test(lang+' reserve drags only for the side to play, keep empty squares scrollable', () => {
    const {b,from,to} = fixture(lang,mover);
    const active = s => b.cells.get(s).attributes.has('data-draggable');
    b.render();
    assert.ok(active(from)); assert.ok(!active(to)); assert.ok(!active(mover==='w'?'a8':'a1'));
    b.set({interactive:false}); assert.ok(!active(from));
  });
}
