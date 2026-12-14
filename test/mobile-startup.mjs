// Run AFTER npm run build and node scripts/app-www.mjs. Simulated bridge. No network.
import vm from 'node:vm';
import {existsSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const base='mobile/www/';
const read=f=>readFileSync(base+f,'utf8');
const js=read('index.html').match(/<script>([\s\S]*?)<\/script>/)[1];
let passed=0;
async function launch(languages, stored={}, plugin, timeout=false, options={}){
  const kv=new Map(Object.entries(stored)),session=new Map(Object.entries(options.session || {})),out=[];
  let tick;
  const storage={get length(){return kv.size},key:i=>[...kv.keys()][i],getItem:k=>kv.get(k)??null,removeItem:k=>kv.delete(k),setItem:(k,v)=>{
    if(k === options.blockWrite) throw Error('unavailable');
    kv.set(k,v);
  }};
  const ctx={location:{hash:'#hw=alpha',replace:url=>out.push(url)},navigator:{languages},window:{Capacitor:{Plugins:{Preferences:plugin}}},localStorage:storage,sessionStorage:{removeItem:k=>session.delete(k),setItem:(k,v)=>session.set(k,v)},setTimeout:fn=>{tick=fn}};
  vm.runInNewContext(js,ctx);
  if(timeout)tick();
  await new Promise(fn=>setImmediate(fn));
  assert.equal(out.length,1);
  return {page:out[0],kv,session,out};
}
function mark(name){passed++;console.log('PASS',name)}
for(const [l,p] of [['ru-RU','ru-'],['he-IL','he-'],['iw','he-'],['fr-CA','fr-'],['en-US',''],['es-MX','']]){
  const expected=p+'play-with-simba.html';
  assert.equal((await launch([l])).page,expected+'#hw=alpha');
  mark(l+' default page and hash');
}
for(const lang of ['ru','en','fr','he']){
  const html=read((lang==='en'?'':lang+'-')+'play-with-simba.html');
  assert.ok(html.includes('viewport-fit=cover'));
  assert.ok(!html.includes('giving.js') && !html.includes('rel="manifest"'));
  const paths=[...html.matchAll(/(?:src|href)="(\/play-with-simba\/[^"?]+)(?:\?[^"]*)?"/g)].map(m=>m[1]);
  assert.ok(paths.some(p=>p.endsWith('app-'+lang+'.js')) && paths.some(p=>p.endsWith('app.css')));
  for(const path of paths)assert.ok(existsSync(base+path),path);
  mark(lang+' local JS, styles and HTML');
}
const backup={get:async()=>({value:JSON.stringify({'simba-app-lang':'he','simba-respect':'350',other:'outside'})})};
let r=await launch(['fr-FR'],{},backup);
assert.equal(r.kv.get('simba-respect'),'350');assert.equal(r.kv.has('other'),false);
assert.equal(r.page,'he-play-with-simba.html#hw=alpha');assert.equal(r.session.get('simba-kept'),'1');mark('restore from Preferences and use saved language');
r=await launch(['en'],{'simba-app-lang':'ru','simba-respect':'720'},backup);
assert.equal(r.page,'ru-play-with-simba.html#hw=alpha');assert.equal(r.kv.get('simba-respect'),'720');mark('existing progress remains');
r=await launch(['fr'],{},{get:()=>Promise.reject(Error('offline'))});
assert.equal(r.page,'fr-play-with-simba.html#hw=alpha');assert.ok(!r.session.has('simba-kept'));mark('bridge error does not enable backup on this page');
r=await launch(['fr'],{},{get:()=>new Promise(()=>{})},true);
assert.equal(r.page,'fr-play-with-simba.html#hw=alpha');assert.ok(!r.session.has('simba-kept'));mark('timeout on a clean session');
// A delayed read after navigation must not overwrite a move or trigger a second navigation.
let resolve;
r=await launch(['fr'],{},{get:()=>new Promise(done=>{resolve=done})},true);
r.kv.set('simba-respect','720');
resolve(await backup.get());
await new Promise(fn=>setImmediate(fn));
assert.equal(r.kv.get('simba-respect'),'720');assert.equal(r.out.length,1);
assert.ok(!r.session.has('simba-kept'));mark('ignore late native reply after timeout');
r=await launch(['fr'],{},{get:()=>Promise.reject(Error('offline'))},false,{session:{'simba-kept':'1'}});
assert.ok(!r.session.has('simba-kept'));mark('no stale permission after a bridge failure');
r.kv.set('simba-app-lang','ru'); // first screen chooses a language even when restore failed
r.kv.set('simba-welcome','1');
r=await launch(['fr'],Object.fromEntries(r.kv),backup);
assert.equal(r.page,'ru-play-with-simba.html#hw=alpha');assert.equal(r.kv.get('simba-respect'),'350');
assert.equal(r.session.get('simba-kept'),'1');mark('retry recovery on next launch without replacing new choices');
r=await launch(['en'],{'simba-app-lang':'ru'},backup);
assert.equal(r.page,'ru-play-with-simba.html#hw=alpha');assert.equal(r.kv.get('simba-respect'),'350');
mark('language alone does not count as existing progress');
r=await launch(['fr'],{},backup,false,{blockWrite:'simba-respect'});
assert.ok(!r.session.has('simba-kept'));
r=await launch(['fr'],Object.fromEntries(r.kv),backup);
assert.equal(r.kv.get('simba-respect'),'350');assert.equal(r.session.get('simba-kept'),'1');
mark('partial restore cannot replace the backup and is retried');
for(const value of ['{broken','null','[]','{"simba-respect":true}']){
  r=await launch(['fr'],{},{get:async()=>({value})});
  assert.ok(!r.session.has('simba-kept'));assert.equal(r.page,'fr-play-with-simba.html#hw=alpha');
}
mark('invalid native data cannot enable writes');
r=await launch(['fr'],{},{get:()=>{throw Error('bridge offline')}});
assert.equal(r.page,'fr-play-with-simba.html#hw=alpha');assert.ok(!r.session.has('simba-kept'));
mark('synchronous bridge failure still opens the game');
r=await launch(['fr'],{},{get:async()=>({value:null})});
assert.equal(r.session.get('simba-kept'),'1');mark('clean first launch enables future backup');
r=await launch(['fr'],{'simba-app-lang':'constructor'},backup);
assert.equal(r.page,'fr-play-with-simba.html#hw=alpha');mark('invalid saved language falls back to phone language');
console.log('TOTAL',passed,'PASS',passed,'FAIL 0');
