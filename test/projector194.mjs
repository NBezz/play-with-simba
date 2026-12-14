// Exercise the production film path and the companion together. No rendering,
// finger latency or timing measurements are inferred from this virtual clock.
import assert from 'node:assert/strict';
import {getEventListeners} from 'node:events';
import {filmFor,stories} from '../src/feat/cinema190.js';
import {cinemaRecord} from '../src/feat/practice194.js';
import {createCompanion} from '../src/feat/companion193.js';
import {cell,extras,animateMove} from '../src/feat/lesson189.js';
import {pupil} from '../src/feat/gaze193.js';

globalThis.window=new EventTarget();
const media=Object.assign(new EventTarget(),{matches:false});
globalThis.matchMedia=()=>media;
let active;
const pupilNode={animate(frames,opts){
  const {promise,resolve,reject}=Promise.withResolvers();
  active={frames,opts,finished:promise,finish:resolve,cancel:reject};
  return active;
}};
globalThis.document=Object.assign(new EventTarget(),{
  hidden:false,documentElement:{dataset:{}},
  createElement:()=>({dataset:{},setAttribute(){},isConnected:true,closest:()=>null,
    querySelector:selector=>selector==='.s193-pupils'?pupilNode:null})
});
const cat=createCompanion();
const piece=()=>({style:{},animate(){return {cancel(){}}},remove(){}});
const board={children:Array.from({length:64},()=>({firstElementChild:piece(),append(){}}))};
let paths=0,cancelled=0;
for (const story of stories) for(const film of [story,story.drill]) {
  const {moves,flipped}=filmFor(film);
  for(const [i,m] of moves.entries()) for(const rate of [1,2]) {
    const won=i===moves.length-1;
    const mood=won?(m.san.endsWith('#')?'mate':'cheer'):null;
    const play=()=>animateMove(board,m,flipped,null,extras(m),rate,piece,
      (path,duration)=>cat.watch(path,duration,mood));
    active=null;
    const stop=play();
    assert.ok(active);
    const {frames,opts}=active;
    assert.equal(opts.duration,(extras(m).rook?720:m.promotion?700:570)*rate);
    const target=cell(m.to,flipped);
    assert.deepEqual(frames.at(-1),pupil(1,target%8,Math.floor(target/8)));
    assert.ok(frames.every((f,j)=>!j||frames[j-1].offset<f.offset));
    assert.equal(cat.el.dataset.feeling,'calm');
    assert.equal(cat.el.dataset.tracking,'yes');
    active.finish();await Promise.resolve();paths++;
    assert.equal(cat.el.dataset.tracking,undefined);
    assert.equal(cat.el.dataset.feeling,mood||'calm');
    stop();cat.reset();
    const undo=play();
    active.finish();undo();cat.reset(); // Cancel between landing and microtask.
    await Promise.resolve();cancelled++;
    assert.equal(cat.el.dataset.feeling,'calm');
  }
}
for (const [target,type] of [[window,'simba-lite'],[document,'pause'],[media,'change']]) {
  cat.watch([[0,1,2],[1,5,7]],100,'mate');
  target.dispatchEvent(new Event(type));
  await Promise.resolve();
  assert.equal(cat.el.dataset.tracking,undefined);
  assert.equal(cat.el.dataset.feeling,'calm');
}
cat.destroy();
assert.equal(getEventListeners(document,'pause').length,0);
assert.equal(getEventListeners(window,'simba-lite').length,0);
for (const value of ['-1','1.5','garbage','16777216','Infinity','']) {
  globalThis.localStorage={getItem:()=>value,setItem(){throw Error('disabled')}};
  const r=cinemaRecord(12);
  assert.equal(r.count(),0);
  r.solved(11,true);r.solved(11,true);assert.equal(r.count(),1);
  assert.ok(r.has(11,true));assert.ok(!r.has(11,false));
}
console.log('PASS 194 film companion: regular and half speed, gaze paths',paths,'interrupted reactions',cancelled,'storage fallback OK');
