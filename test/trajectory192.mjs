// node test/trajectory192.mjs — inspect the actual WAAPI samples in square units.
import assert from 'node:assert/strict';
import {flightPlan} from '../src/feat/choreography190.js';

const near = (a,b) => assert.ok(Math.abs(a-b)<1e-7, a+' vs '+b);
const board = {
  xy(square) {
    const x = square.charCodeAt(0)-97, y = 8-Number(square[1]);
    return this.flipped ? [7-x,7-y] : [x,y];
  },
  tf(square) {
    const [x,y] = this.xy(square);
    return 'translate('+100*x+'%, '+100*y+'%) scale(1)';
  }
};
function read({transform, opacity}) {
  const [,a,b,w,h,r] = transform.match(/^translate\(([^%]+)%,([^%]+)%\) scale\(([^,]+),([^)]+)\) rotate\((.+)deg\)$/);
  return {x:+a/100, y:+b/100, w:+w, h:+h, r:+r, opacity};
}
function plan(kind,from,to,capture=false,dragFrom) {
  const vault = kind==='vault';
  return flightPlan(board,{el:{dataset:{code:'w'+(vault?'r':kind)},dragFrom},from,to},vault,capture);
}
const moves = [
  ['p','e2','e4',264], ['p','e5','d6',192+36*Math.SQRT2],
  ['n','b2','d3',330], ['r','a4','h4',380], ['b','b2','g7',380],
  ['q','a4','h4',380], ['k','d4','e4',264],
  ['vault','a8','d8',300], ['vault','h1','f1',300]
];
const drop = 'translate(350%, 425%) scale(1.22) rotate(-13deg)';
for (const flipped of [false,true]) {
  board.flipped = flipped;
  for (const [kind,from,to,ms] of moves) {
    const [x,y] = board.xy(from), [u,v] = board.xy(to);
    for (const capture of [false,true]) {
      const {piece,shadow,tail,duration} = plan(kind,from,to,capture);
      near(duration,ms);
      assert.deepEqual([piece.length,shadow.length,tail.length],[15,12,12]);
      const frames=piece.slice(0,-1).map(read), contact=frames[10];
      near(contact.x,u); near(contact.y,v); near(contact.w,1); near(contact.h,1); near(contact.r,0);
      near(piece[10].offset,.78);
      assert.equal(piece.at(-1).transform,board.tf(to));
      let prev=-1;
      for(let i=0;i<=10;i++){
        const p=frames[i], s=read(shadow[i]);
        near(piece[i].offset,shadow[i].offset); near(piece[i].offset,tail[i].offset);
        near(p.x,s.x);
        const q=x===u ? (s.y-y)/(v-y) : (s.x-x)/(u-x);
        assert.ok(q>=prev && q>=0 && q<=1);
        near(s.x,x+(u-x)*q); near(s.y,y+(v-y)*q);
        assert.ok(p.y>=-.07 && p.y<7.03);
        prev=q;
      }
      assert.equal(shadow.at(-1).opacity,0); assert.equal(tail.at(-1).opacity,0);
      // The base compresses, rocks backwards and rests without lateral drift.
      const [push,back,settle]=frames.slice(11);
      assert.ok(push.h<1 && push.w>1 && back.h>1 && back.w<1);
      assert.ok(push.r*back.r<0 && Math.abs(settle.r)<Math.abs(back.r));
      for(const f of [push,back,settle]) { near(f.w*f.h,1); near(f.x,u); }
      const dragged=plan(kind,from,to,capture,drop);
      assert.equal(dragged.duration,138);
      assert.equal(dragged.piece[0].transform,drop);
      assert.equal(dragged.piece.at(-1).transform,board.tf(to));
      assert.deepEqual([dragged.piece.length,dragged.shadow.length,dragged.tail.length],[5,0,0]);
    }
    const normal=plan(kind,from,to), taken=plan(kind,from,to,true);
    assert.ok(read(taken.piece[11]).h < read(normal.piece[11]).h);
  }
  const n=plan('n','b2','d3');
  const projected=n.shadow.slice(0,11).map(read);
  const [first,load]=n.piece.slice(0,2).map(read);
  near(load.x,first.x); assert.ok(load.h<first.h);
  for(let i=2;i<=5;i++){
    // At constant horizontal speed the knight rises. The shadow grows
    // lighter and narrower across the file while its penumbra spreads.
    const s=projected[i], prior=projected[i-1];
    near(Math.abs(s.x-prior.x),2/9);
    assert.ok(s.w<prior.w && s.h>prior.h && s.opacity<prior.opacity);
  }
  near(projected[5].opacity,projected[6].opacity);
  assert.ok(projected[9].opacity<projected[10].opacity);
  const pawn=plan('p','e2','e4');
  const middle=read(pawn.piece[5]);
  near(middle.y,board.xy('e3')[1]); assert.ok(middle.h<1);
  for(const i of [2,7])assert.ok(read(pawn.shadow[i]).opacity<read(pawn.shadow[5]).opacity);
  const progress = k=>Math.abs(read(plan(k,'a4','h4').shadow[5]).x-board.xy('a4')[0])/7;
  assert.ok(progress('q')>.55 && progress('r')<.5);
  const king=plan('k','d4','e4');
  assert.ok(read(king.shadow[0]).w>read(n.shadow[0]).w);
}
console.log('PASS 192 trajectory: contact, transfer of weight, double step, projection, shadow, braking, capture, release, drag, both orientations');
