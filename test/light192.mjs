import assert from 'node:assert/strict';
import {impact, reflect, captureSlot} from '../src/feat/light192.js';
import {flightPlan} from '../src/feat/choreography190.js';

class Node {
  attrs = {};
  children = [];
  setAttribute(k,v) { this.attrs[k] = v; }
  append(n) { this.children.push(n); }
}
globalThis.document = {createElementNS:()=>new Node()};
let hits = 0;
for (const flip of [false, true]) {
  const board = {
    xy(sq) {
      const x = sq.charCodeAt(0)-97, y = 8-Number(sq[1]);
      return flip ? [7-x,7-y] : [x,y];
    },
    tf(sq) { return 'square-'+sq; }
  };
  for (const [type,from,to,sq=to,promote] of [
    ['p','a7','b8','b8','q'],['n','b6','a8'],['r','h1','h8'],
    ['b','a8','h1'],['k','e3','f3'],['q','h7','a7'],['p','e5','d6','d5'],
    ['p','d4','e3','e4'],['p','b2','a1','a1','n']
  ]) for (const side of ['w','b']) for (const victimType of 'prnbq') {
    const svg = new Node();
    const el = {dataset:{code:side+type}, querySelector:q=>q === '.pc-svg' ? svg : null};
    const move = {from,to,el,code:promote && side+promote};
    const victim = {dataset:{code:(side === 'w' ? 'b' : 'w') + victimType}};
    const {duration} = flightPlan(board, move, false, true);
    const contact = duration * .78;
    const calls = [], fx = [];
    reflect(board, move, duration, 0, (...args)=>calls.push(args));
    impact(board, move, sq, victim, contact, (...args)=>fx.push(args), (...args)=>calls.push(args));
    assert.equal(calls.length,2);
    const [[strip, sweep, ms, delay,,mask],[defender,fade,span,start,wait,remove]] = calls;
    assert.equal(mask,svg.children[0]);
    assert.equal(mask.attrs['clip-path'],'url(#en192-clip-'+type+')');
    assert.equal(mask.children[0],strip);
    assert.ok(ms+delay <= duration);
    const [x,y] = board.xy(sq);
    const [a,b] = board.xy(from), [u,v] = board.xy(to);
    const sign = Math.sign(u-a) || Math.sign(b-v);
    assert.equal(Math.sign(parseFloat(sweep[2].transform.slice(11))),sign);
    assert.equal(defender,victim);
    assert.equal(wait,false);
    assert.equal(remove,true);
    assert.equal(fade[0].transform,board.tf(sq));
    assert.equal(fade[1].opacity,1);
    assert.ok(Math.abs(start + span * fade[1].offset - contact) < 1e-6);
    assert.equal(fade.at(-1).opacity,0);
    assert.deepEqual(fx.map(x=>x[0]),['land','facets']);
    for (const [,kind,frames,life,at] of fx) {
      assert.ok(kind.endsWith('hit-'+(sq !== to ? 'pass' : promote ? 'crown' : type)));
      assert.ok(at <= contact && at+life <= 580);
      assert.ok(frames[0].transform.startsWith('translate('+100*x+'%,'+100*y+'%)'));
      assert.equal(frames[0].opacity,0);
      assert.equal(frames.at(-1).opacity,0);
      assert.doesNotMatch(JSON.stringify(frames),/NaN|Infinity/);
    }
    hits++;
  }
}
const board = {};
for (const early of [true,false]) for (const interrupted of [true,false]) {
  let started=0, stopped=0;
  const slot = captureSlot(board,{from:'e5',to:'d6'},'d5');
  const register = () => { slot.onLand = () => { started++; return () => stopped++; }; };
  if (early) register();
  if (interrupted) slot.dispose();
  slot.land(); register(); slot.land(); slot.dispose(); register();
  assert.equal(started,Number(!interrupted));
  assert.equal(stopped,started);
  assert.ok(!board.capture192);
}
console.log('PASS',hits,'reflection and impact plans, contact timing, masking, orientation and tray lifetime');
