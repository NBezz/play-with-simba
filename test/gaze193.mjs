// Real motion plans, no DOM or browser. Check the visible piece centre, not
// the ground projection of the shadow or the identity of the moving side.
import assert from 'node:assert/strict';
import {flightPlan, pose} from '../src/feat/choreography190.js';
import {gazeFrames} from '../src/feat/gaze193.js';

const board = {
  xy(sq) {
    const x = sq.charCodeAt(0)-97, y = 8-Number(sq[1]);
    return this.flipped ? [7-x,7-y] : [x,y];
  },
  tf(sq) { return pose(...this.xy(sq)); }
};
const coords = f => /^translate\(([-.\d]+)px,([-.\d]+)px\)$/.exec(f.transform).slice(1).map(Number);
const center = f => /^translate\(([^%]+)%,\s*([^%]+)%\)/.exec(f.transform).slice(1).map(s=>+s/100);
const expect = (f,x,y) => {
  const [a,b] = coords(f);
  assert.ok(Math.abs(a-(Math.min(7,Math.max(0,x))-3.5)*13/7) <= .00051);
  assert.ok(Math.abs(b-(2+Math.min(7,Math.max(0,y))*5/7)) <= .00051);
};
function follow(type, from, to, {vault=false,capture=false,dragFrom}={}) {
  const el = {dataset:{code:'w'+type}, dragFrom};
  const move = {el,from,to};
  const plan = flightPlan(board,move,vault,capture);
  delete el.dragFrom;
  const frames = gazeFrames(board,move,plan);
  assert.equal(frames[0].offset,0);
  assert.deepEqual(coords(frames[0]),[0,2]);
  let prior=-1;
  for (const f of frames) {
    assert.ok(f.offset > prior && f.offset <= 1);
    prior=f.offset;
    const [dx,dy] = coords(f);
    assert.ok(Math.abs(dx)<=6.5 && dy>=2 && dy<=7);
  }
  assert.equal(frames.at(-2).offset,.78);
  assert.equal(frames.at(-1).offset,1);
  assert.equal(frames.at(-1).transform,frames.at(-2).transform);
  expect(frames.at(-1),...board.xy(to));
  if (!dragFrom) {
    // After acquisition, all actual trajectory samples must match, including
    // the inward vault on the far edge and the added lift on captures.
    for (const sample of plan.piece.slice(2,11)) {
      expect(frames.find(f=>f.offset===sample.offset),...center(sample));
    }
  }
  return {frames,plan,move};
}

const squares = Array.from({length:64},(_,n)=>'abcdefgh'[n%8]+(1+Math.floor(n/8)));
let total=0;
for (const flipped of [false,true]) {
  board.flipped=flipped;
  for (const from of squares) for (const to of squares) {
    if (from===to) continue;
    const [x,y]=board.xy(from),[u,v]=board.xy(to);
    const dx=Math.abs(u-x),dy=Math.abs(v-y);
    const type=dx*dy===2?'n':dx===dy?'b':dx*dy===0?'r':null;
    if (!type) continue;
    follow(type,from,to,{capture:true});
    ++total;
  }
  for (const [type,from,to] of [['q','b3','g8'],['k','e8','g8'],['p','e2','e4'],['p','e5','d6'],['p','g7','h8']])
    follow(type,from,to);
  for (const [from,to] of [['h1','f1'],['a8','d8']])
    follow('r',from,to,{vault:true});
  const {frames,plan,move}=follow('n','b2','d3');
  const apex=frames.find(f=>f.offset===plan.piece[5].offset);
  const ground=center(plan.shadow[5])[1];
  assert.ok(coords(apex)[1]<2+ground*5/7-.45,'eyes should lift above the shadow');
  // A plan with numeric samples must not read CSS, parse the piece path
  // again or consult the live DOM. Playback remains orientation independent.
  assert.equal(plan.points.length,11);
  const piece=plan.piece.map(({offset})=>({offset,get transform(){throw Error('redundant parsing')}}));
  assert.deepEqual(gazeFrames(board,move,{...plan,piece}),frames);
  // The stored drag pose lies on the opposite side of the screen from a1.
  // Even after the element's dragFrom has been cleared there is no snap back.
  const [x,y]=board.xy('h8');
  const dragFrom='translate('+((x+(flipped ? .23 : -.23))*100)+'%, '+((y-.2)*100)+'%) scale(1.22) rotate(3deg)';
  const drop=follow('r','a1','h8',{dragFrom});
  const [px]=coords(drop.frames[4]);
  assert.ok((flipped?-1:1)*px>5.9);
  assert.ok(Math.abs(px-coords(drop.frames.at(-1))[0])>.04);
  const stale=follow('r','a1','h8',{dragFrom:'matrix(1,0,0,1,0,0)'});
  expect(stale.frames[4],x,y);
}
assert.equal(total,3584);
console.log('PASS 193 gaze:',total,'directional paths, airborne gaze, castling, double step, drag and target hold');
