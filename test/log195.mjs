import assert from 'node:assert/strict';
import {test} from 'node:test';
import {log195} from '../src/feat/log195.js';
import {missions,plan195} from '../src/feat/routes195.js';
import {jumps} from '../src/feat/star-routes.js';

const key = 'simba-expeditions-195';
const legacy = ['simba-arcade','simba-cinema-194','simba-respect','simba-city'];
const backup = Object.getOwnPropertyDescriptor(globalThis,'localStorage');
function tab(state) {
  const area = {
    getItem(k) {
      if (area.noRead) throw new Error('blocked');
      return state.data.get(k) ?? null;
    },
    setItem(k,v) {
      if (area.full) throw new Error('quota');
      state.writes.push(k);
      state.data.set(k,v);
    }
  };
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:area});
  return {area,log:log195()};
}
function start(raw) {
  const data = new Map(legacy.map(k => [k,'original '+k]));
  if (raw !== undefined) data.set(key,raw);
  const state = {data,writes:[]};
  return {...state,...tab(state)};
}
function alternateRoutes(r) {
  const results = [];
  function visit(path) {
    if (results.length === 4) return;
    const rest = plan195(r,path);
    if (!rest || path.length + rest.length !== r.budget + 2) return;
    if (rest.length === 1) { results.push(path); return; }
    for (const dest of jumps(path.at(-1),r.blocked)) visit([...path,dest]);
  }
  visit([r.start]);
  return results;
}
const originalPath = missions[0].path;
const oneStep = originalPath.slice(0,2);

test('all missions in order, actual alternatives and no more than one award per mission',()=>{
  const state = start();
  let log = state.log, many = 0, four = 0;
  assert.equal(log.count(),0);
  assert.equal(log.draft(),null);
  assert.equal(state.writes.length,0);
  for (const [i,r] of missions.entries()) {
    assert.equal(log.unlocked(i),true);
    assert.equal(log.unlocked(i+1),false);
    assert.deepEqual(log.rows(i),[]);
    const paths = alternateRoutes(r);
    assert.ok(paths.length);
    many += Number(paths.length > 1);
    four += Number(paths.length === 4);
    const runs = [];
    for (const [nth,path] of paths.entries()) {
      for (let n=1; n<path.length; n++) {
        const trail = path.slice(0,n);
        assert.equal(log.save(i,trail,nth>0),true);
        const draft = log.draft();
        assert.deepEqual(draft,{index:i,trail,used:nth>0});
        trail.length = 0;
        draft.trail.length = 0;
        assert.deepEqual(log.draft().trail,path.slice(0,n));
      }
      assert.equal(log.finish(i,path,nth>0),nth===0);
      runs.unshift(path);
      log = tab(state).log;
      assert.equal(log.draft(),null);
      assert.equal(log.count(),i+1);
      assert.equal(log.clean(i),true);
      const rows = log.rows(i);
      assert.deepEqual(rows,runs.slice(0,3));
      rows[0][0] = 'z9';
      assert.deepEqual(log.rows(i),runs.slice(0,3));
      const before = state.writes.length;
      assert.equal(log.finish(i,path,nth>0),false);
      assert.equal(state.writes.length,before);
    }
    if (paths.length > 1) {
      assert.equal(log.finish(i,paths[1],true),false);
      assert.deepEqual(log.rows(i),[paths[1],...runs.filter(p=>p!==paths[1])].slice(0,3));
    }
  }
  assert.ok(many>0);
  assert.ok(four>0);
  assert.equal(log.unlocked(missions.length),false);
  assert.equal(log.count(),missions.length);
  assert.ok(state.data.get(key).length<4096);
  assert.deepEqual([...new Set(state.writes)],[key]);
  for (const k of legacy) assert.equal(state.data.get(k),'original '+k);
});

test('a saved hint and an off-route move survive a restart, undo and assisted replay',()=>{
  const state = start();
  const a = state.log;
  assert.ok(a.save(0,oneStep,true));
  assert.ok(a.save(0,oneStep,true));
  assert.equal(state.writes.length,1);
  const detour = [...oneStep,oneStep[0],oneStep[1]];
  assert.equal(detour.length,missions[0].budget+1);
  assert.ok(a.save(0,detour,true));
  const b = tab(state).log;
  assert.deepEqual(b.draft(),{index:0,trail:detour,used:true});
  assert.equal(b.finish(0,detour,true),false);
  assert.ok(b.save(0,oneStep,true));
  assert.ok(b.finish(0,originalPath,true));
  assert.equal(a.clean(0),false);
  assert.equal(a.draft(),null);
  assert.ok(a.save(1,missions[1].path.slice(0,2),false));
  assert.equal(b.finish(0,originalPath,false),false);
  assert.equal(a.clean(0),true);
  assert.equal(a.draft().index,1);
  assert.equal(a.finish(0,originalPath,true),false);
  assert.equal(a.clean(0),true);
});

test('locked missions, malformed arrays, invalid squares, illegal jump order and wrong lengths',()=>{
  const {log,writes} = start();
  for (const i of [null,undefined,'0',false,{},NaN,0.5,-1,1,12,1e9,'__proto__',Symbol('i')]) {
    assert.equal(log.unlocked(i),false);
    assert.equal(log.finish(i,originalPath,false),false);
    assert.equal(log.save(i,oneStep,false),false);
    assert.equal(log.clean(i),false);
    assert.deepEqual(log.rows(i),[]);
  }
  for (const path of [null,true,1,{},[],new Array(2),[null],[[originalPath[0]]],
      originalPath.join(''),['j4'],['a0'],[originalPath[0],'e9'],[originalPath[0],originalPath[0]],
      ['x2',...originalPath.slice(1)],[...originalPath,'a1'],[originalPath.join('')]]) {
    assert.equal(log.save(0,path,true),false);
    assert.equal(log.finish(0,path,true),false);
  }
  for (const bad of [null,undefined,0,1,'false',{},[]]) {
    assert.equal(log.finish(0,originalPath,bad),false);
    assert.equal(log.save(0,oneStep,bad),false);
  }
  assert.equal(log.finish(0,oneStep,false),false);
  assert.equal(log.save(0,originalPath,false),false);
  assert.equal(writes.length,0);
});

test('legal knight geometry alone cannot bypass the starting star, finish flag or reefs',()=>{
  const {log} = start();
  function reject(i,str) {
    const trail = str.split(' ');
    assert.ok(trail.slice(1).every((sq,n)=>jumps(trail[n]).includes(sq)));
    assert.equal(log.save(i,trail,false),false);
    assert.equal(log.finish(i,trail,false),false);
    assert.equal(log.draft(),null);
    assert.equal(log.count(),i);
  }
  reject(0,'b1 d2 e4 f6'); // right length, skips the first beacon
  assert.ok(log.finish(0,originalPath,true));
  reject(1,'d1 e3');
  reject(1,'d1 f2');
  for (let i=1;i<3;i++) assert.ok(log.finish(i,missions[i].path,false));
  reject(3,'a8 c7 d5');
  reject(3,'a8 c7 a6 c5');
});

test('corrupted progress keeps its verified prefix, discards isolated missions and false evidence',()=>{
  const encoded = missions.map(r=>r.path.join(''));
  for (const bad of ['','[','{}','null','[[]]',JSON.stringify({runs:{}}),
      JSON.stringify({runs:[['',encoded[0]]],long:'z'.repeat(4200)})]) {
    const {log} = start(bad);
    assert.equal(log.count(),0);
    assert.equal(log.draft(),null);
  }
  const raw = JSON.stringify({runs:[
    ['bad',null,encoded[0],encoded[0]],['',encoded[1]],['',encoded[1]],['',encoded[3]]],
    draft:[3,missions[3].start,false]});
  const {log} = start(raw);
  assert.equal(log.count(),2);
  assert.equal(log.clean(0),false);
  assert.deepEqual(log.rows(0),[originalPath]);
  assert.equal(log.draft(),null);
  assert.ok(log.finish(2,missions[2].path,false));
  assert.equal(log.count(),3);
  assert.deepEqual(log.rows(3),[]);
  for (const draft of [[0,encoded[0],false],[0,missions[0].start,'false'],[0,'a0',false],[0,{},false],true]) {
    assert.equal(start(JSON.stringify({runs:[],draft})).log.draft(),null);
  }
});

test('stale tabs reread wins before rewarding, including after a quota failure',()=>{
  const state = start();
  const a = state.log, b = tab(state).log;
  assert.equal(a.count(),0); assert.equal(b.count(),0);
  const [first,other] = alternateRoutes(missions[0]);
  assert.ok(first && other);
  assert.equal(a.finish(0,first,true),true);
  assert.equal(b.finish(0,other,false),false);
  assert.deepEqual(a.rows(0),[other,first]);
  state.area.full=true;
  assert.ok(a.save(1,[missions[1].start],true));
  assert.equal(log195().draft(),null); // active tab b cannot see a's private draft
  assert.ok(b.finish(1,missions[1].path,false));
  assert.equal(a.count(),2);
  assert.equal(a.finish(1,missions[1].path,false),false);
  state.area.full=false;
  assert.ok(a.save(2,[missions[2].start],false));
  assert.equal(tab(state).log.count(),2);
  assert.deepEqual(b.rows(0),[other,first]);
});

test('blocked reads do not overwrite disk. Private mode survives controller recreation',()=>{
  const state = start();
  const a = state.log;
  assert.ok(a.finish(0,originalPath,true));
  const {area,log:b} = tab(state);
  area.noRead=true;
  assert.ok(b.save(0,oneStep,true));
  assert.equal(state.writes.length,1);
  area.noRead=false;
  assert.equal(b.count(),1);
  area.full=true;
  assert.ok(b.finish(1,missions[1].path,false));
  assert.equal(log195().count(),2);
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw new Error('private');}});
  assert.ok(log195().finish(0,originalPath,true));
  assert.equal(log195().finish(0,originalPath,true),false);
  assert.deepEqual(log195().rows(0),[originalPath]);
});

test.after(()=>{
  if (backup) Object.defineProperty(globalThis,'localStorage',backup);
  else delete globalThis.localStorage;
});
