// Run from the root of the Claude v183 project with npm dependencies installed.
// This harness invokes actual controllers/functions with simulated storage & platform globals.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {Chess} from 'chess.js';
import {prefix} from '../src/content.js';
import makeHomework from '../src/feat/hw.js';
import {snapshot, merge, encode, decode, apply, restore, rawCopy} from '../src/transfer.js';
let pass=0, fail=0;
async function check(name, fn) {
  try {await fn(); pass++; console.log('PASS',name)}
  catch (e) {fail++; console.log('FAIL',name,String(e.message).slice(0,200))}
}
function storage(data={}) {
  const m = new Map(Object.entries(data).map(([k,v])=>[k,JSON.stringify(v)]));
  return {getItem:k=>m.get(k)??null, setItem:(k,v)=>m.set(k,v), removeItem:k=>m.delete(k)};
}
const day={date:'2026-12-14',run:6,stars:2,n:15};
const city={stars:{L18:3},last:'L18',town:[[9,'cafe']],day};
const arcade={mate:{best:70,n:5,runs:3},eye:{best:20,n:2,runs:1}};
const own = Array.from({length:24},(_,i)=>({date:'2026-12-14',code:'abcdef012345_'+i,n:4}));
const src=storage({'simba-city':city,'simba-arcade':arcade,'simba-own':own.slice(0,8)});
const imported=await decode(await encode(snapshot(src)));
await check('city daily history and last level travel',()=>assert.deepEqual(imported['simba-city'],city));
await check('arcade records travel',()=>assert.deepEqual(imported['simba-arcade'],arcade));
await check('eight custom sets travel',()=>assert.equal(imported['simba-own'].length,8));
await check('repeat import is idempotent',()=>assert.deepEqual(merge(imported,imported),imported));
await check('receiving device keeps its 24 sets',()=>{
  const d=merge({'simba-own':own},{'simba-own':[{code:'other1234',date:'2026-12-15',n:1}]});
  assert.deepEqual(d['simba-own'],own);
});
await check('an older day cannot overwrite the new streak',()=>{
  const a={'simba-city':{day:{date:'2026-12-10',run:12,stars:3,n:20},last:'L3'}};
  assert.deepEqual(merge(a,imported)['simba-city'].day,{...day,n:20});
  assert.equal(merge(a,imported)['simba-city'].last,'L3');
});
await check('best same-day stars, larger count per metric',()=>{
  const d=merge(imported,{'simba-city':{day:{...day,stars:3,run:1}},'simba-arcade':{mate:{best:80,n:2,runs:1}}});
  assert.deepEqual(d['simba-city'].day,{...day,stars:3});
  assert.deepEqual(d['simba-arcade'].mate,{...arcade.mate,best:80});
});
await check('invalid date and negative scores',()=>{
  const d=merge({}, {'simba-city':{day:{date:'2026-02-30',run:10}},'simba-arcade':{eye:{best:-5}}});
  assert.deepEqual(d['simba-city'].day,{});assert.equal(d['simba-arcade'].eye.best,0);
});
await check('undo restores the original storage',()=>{
  const dst=storage({'simba-city':{stars:{L1:2}},'simba-arcade':{mate:{best:5}}});
  const old=rawCopy(dst); apply(merge(snapshot(dst),imported),dst);
  restore(old,dst);assert.deepEqual(rawCopy(dst),old);
});
await check('old backups without arcade keep the local record',()=>{
  const dst=storage({'simba-arcade':arcade});restore({'simba-hw':null},dst);
  assert.deepEqual(JSON.parse(dst.getItem('simba-arcade')),arcade);
});
await check('damaged link is rejected',async()=>assert.equal(await decode('broken!'),null));
const read=f=>readFileSync('src/'+f,'utf8');
const a=read('app.js'), play=read('feat/play.js');
const siteCode=a.slice(a.indexOf('const IN_APP ='),a.indexOf('const ic = '));
for(const lang of ['en','ru','fr','he']) for(const platform of ['android','ios','web']){
  await check(platform+' '+lang+' external homework link',()=>{
    const base='https://tsamerethashivyon.com',file='/'+prefix(lang)+'play-with-simba';
    const location={origin:({android:'https://localhost',ios:'capacitor://localhost',web:base})[platform],pathname:file+(platform==='web'?'':'.html')};
    globalThis.location=location;
    const cap={isNativePlatform:()=>platform!=='web',getPlatform:()=>platform};
    const sharePage=vm.runInNewContext(siteCode+"\n;typeof sharePage==='string'?sharePage:undefined",{window:{Capacitor:cap},document:{documentElement:{dataset:{}}},location,lang,prefix});
    const {HomeworkController}=makeHomework({sharePage});
    const url=HomeworkController.prototype.link.call({hash:()=> '#hw=TEST'});
    assert.equal(url,base+file+'#hw=TEST');
  });
}
const moves='1.e4 e5 2.Nf3 Nc6';
const parse=vm.runInNewContext(a.match(/const sheetToSan = .*/)[0]+'\n'+play.slice(play.indexOf('function parseGame'),play.indexOf('async function lichessGames'))+'\nparseGame',{Chess});
await check('unfinished PGN has no winner',()=>assert.equal(parse(moves+' *').result,''));
await check('reject illegal fifth ply',()=>assert.equal(parse(moves+' 3.Qa8 1-0'),null));
await check('finished game',()=>assert.equal(parse(moves+' 1-0').result,'1-0'));
await check('draw',()=>assert.equal(parse(moves+' 1/2-1/2').result,'1/2-1/2'));
await check('do not silently truncate a long PGN',()=>assert.equal(parse(moves+' '.repeat(20000)+'1-0'),null));
const copySrc=a.slice(a.indexOf('async function copyText('),a.indexOf('const waLink ='));
for(const [api,fallback] of [[false,false],[false,true],[true,false]]) {
  await check('clipboard '+api+' fallback '+fallback, async()=>{
    const copy=vm.runInNewContext(copySrc+'\ncopyText',{navigator:{clipboard:{writeText:async()=>{if(!api)throw Error('denied')}}},document:{body:{append(){}},execCommand:()=>fallback},h:()=>({select(){},remove(){}})});
    assert.equal(await copy('example'),api||fallback);
  });
}
console.log('TOTAL',pass+fail,'PASS',pass,'FAIL',fail);
process.exitCode=Number(fail>0);
