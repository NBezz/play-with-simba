// Exercise the exact handlers with local saves and no browser or services.
import assert from 'node:assert/strict';
import {makeStudio, collection} from '../src/feat/studio189.js';
const day = '2026-12-14', store = new Map();
Object.defineProperty(globalThis,'localStorage',{writable:true, configurable:true,
  value:{getItem:k=>store.get(k) ?? null, setItem:(k,v)=>store.set(k,v)}});
const save = (k,v) => store.set('simba-'+k,JSON.stringify(v));
const snapshot = () => collection(day);
function h(tag,attrs={},...children) {
  const element = {tag,attrs:{...attrs},dataset:{},children:[],listeners:{},
    append(...nodes){this.children.push(...nodes.filter(n=>n && typeof n === 'object'));},
    replaceChildren(...nodes){this.children=[]; this.append(...nodes);},
    setAttribute(k,v){this.attrs[k]=v;},
    addEventListener(k,v){this.listeners[k]=v;},
    showModal(){this.open=true;},
    close(){this.open=false; this.listeners.close();},
    remove(){document.body.children=document.body.children.filter(n=>n!==this);}
  };
  for (const [k,v] of Object.entries(attrs)) if(k.startsWith('data-')) element.dataset[k.slice(5)] = String(v);
  element.append(...children);
  return element;
}
const all = n => [n,...n.children.flatMap(all)];
const find = (n,cls) => all(n).find(el=>el.attrs.class === cls);
globalThis.document={body:h('body'), querySelector:s=>{
  assert.equal(s,'.st189-dialog[open]');
  return document.body.children.find(n=>n.open);
}};
const dialog = () => document.querySelector('.st189-dialog[open]');
const poke = n => n.attrs.onclick();
const look = (root,id) => all(root).find(n=>n.dataset.look===id);
const fig = (root,i) => all(root).find(n=>n.dataset.figure===String(i));
const pose = el => el.children[0].dataset.pose;
const start = (lang,setMode=()=>{}) => makeStudio({h,lang,today:()=>day,setMode,
  poses:{grandmaster:'gm',royal:'gm',detective:'x',coach:'c',trophy:'win',think:'how'},
  figures:['p','n','b','r','q','k']});
for (const lang of ['en','ru','he','fr']) {
  store.clear();
  save('studio189','royal');save('arcade',{stars:{best:'3'},echo:{best:-1}});
  save('city',{stars:{x:1,L1:5,L0:3}});save('daily',{state:'revealed',lastSolved:'2026-02-31'});
  assert.deepEqual(snapshot(),{won:[true,false,false,false,false,false],count:1,look:'grandmaster'});
  const modes=[], {portrait,chest} = start(lang,(...args)=>modes.push(args));
  assert.equal(find(portrait,'champ188').attrs.src,'gm');
  poke(chest);poke(chest);
  assert.equal(document.body.children.length,1);
  let dlg = dialog();
  assert.equal(dlg.attrs.dir,lang==='he'?'rtl':'ltr');
  assert.equal(all(dlg).filter(el=>el.dataset.figure).length,6);
  assert.equal(all(dlg).filter(el=>el.dataset.look).length,4);
  poke(look(dlg,'coach'));
  assert.equal(pose(portrait),'coach'); assert.equal(snapshot().look,'coach');
  poke(look(dlg,'royal'));
  assert.equal(pose(find(dlg,'st189-face')),'royal');
  assert.equal(snapshot().look,'coach');assert.equal(pose(portrait),'coach');
  poke(fig(dlg,0));
  assert.equal(pose(find(dlg,'st189-face')),'trophy');
  poke(fig(dlg,1));
  assert.equal(pose(find(dlg,'st189-face')),'think');
  poke(find(dlg,'st189-action').children[0]);
  assert.deepEqual(modes,[['arcade',{puzzle:'stars'}]]);
  assert.equal(dialog(),undefined);
  for(const [i,expected] of [[2,['arcade',{puzzle:'echo'}]],[3,['city']],[4,['daily']]]) {
    poke(chest);poke(fig(dialog(),i));poke(find(dialog(),'st189-action').children[0]);
    assert.deepEqual(modes.at(-1),expected);
  }
  save('city',{day:{stars:2,n:1}});
  assert.equal(snapshot().won[3],true);
  save('city',{});
  save('arcade',{stars:{runs:1,best:0}});
  assert.equal(snapshot().count,2);
  poke(chest);dlg=dialog();poke(look(dlg,'detective'));
  assert.equal(snapshot().look,'detective');assert.ok(find(portrait,'st189-costume'));
  dlg.close();
  save('arcade',{stars:{best:1},echo:{best:1}});save('city',{stars:{L1:2}});
  assert.equal(snapshot().count,4);
  save('city-earn',{days:[day,day]});
  assert.equal(snapshot().count,6);
  const before = new Map(store);
  poke(chest);dlg=dialog();poke(look(dlg,'royal'));
  assert.equal(snapshot().look,'royal');
  assert.equal(pose(start(lang).portrait),'royal');
  before.set('simba-studio189',JSON.stringify('royal')); assert.deepEqual(store,before);
  poke(find(dlg,'st189-close'));
  assert.equal(document.body.children.length,0);
}
store.clear();store.set('simba-arcade','{bad');
assert.equal(snapshot().count,1);
globalThis.localStorage = undefined;
const {portrait,chest} = start('ru');poke(chest);poke(look(dialog(),'coach'));
assert.equal(pose(portrait),'coach');dialog().close();
console.log('PASS native chest, 4 languages, RTL, 6 figures, locked previews, 4 looks, restored preference, game shortcut, malformed or missing storage');
