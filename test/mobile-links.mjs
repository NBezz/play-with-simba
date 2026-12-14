// Run with node test/mobile-links.mjs. The bridge, history and local WebView are simulated.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {watchGameLinks} from '../src/app-links.js';

const site = 'https://tsamerethashivyon.com', base = 'https://localhost';
const lang = ['','ru-','he-','fr-'], routes = lang.map(l => '/' + l + 'play-with-simba');
const manifest = readFileSync('mobile/android/app/src/main/AndroidManifest.xml','utf8');
assert.deepEqual([...manifest.matchAll(/android:path="([^"]+)"/g)].map(m => m[1]).sort(), [...routes].sort());
const ru = routes[1], he = routes[2], fr = routes[3];
const link = (path, hash='#hw=Q1ab_x-B') => ({url:site + path + hash});
let passed = 0;
function mark(name) { console.log('PASS', name); passed++; }
function launch(initial, get, store = new Map()) {
  const routesSeen = [], redirects = [], listeners = {};
  const location = new URL(initial, base);
  const page = Object.assign(new EventTarget(), {
    location, history:{replaceState:(_a,_b,path) => { location.href = new URL(path,location).href; }},
    sessionStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}
  });
  location.replace = path => redirects.push(path);
  const App = {
    addListener(name,cb){listeners[name]=cb; return Promise.resolve({remove(){}});},
    getLaunchUrl:get
  };
  const ready = watchGameLinks(App,site,()=>routesSeen.push(location.hash),page);
  return {page, routesSeen, redirects, ready, send: event=>listeners.appUrlOpen(event)};
}
for (const path of routes) {
  const game = launch(path+'.html',async()=>link(path));
  await game.ready;
  assert.deepEqual(game.routesSeen,['#hw=Q1ab_x-B']);
  game.send(link(path)); // duplicate delivery of the cold link
  assert.equal(game.routesSeen.length,1);
  game.send(link(path,'?utm_source=club#daily'));
  assert.deepEqual(game.routesSeen,['#hw=Q1ab_x-B','#daily']);
  assert.equal(game.page.location.search,'');
  assert.equal(game.page.location.origin,base);
  assert.deepEqual(game.redirects,[]);
  mark('cold homework and warm daily '+path);
}
{
  const store = new Map();
  let reads = 0;
  const get = async()=>{reads++;return link(he);};
  const first=launch(ru+'.html',get,store);
  await first.ready;
  assert.deepEqual(first.redirects,[he+'.html#hw=Q1ab_x-B']);
  const hebrew=launch(first.redirects[0],get,store);
  await hebrew.ready;
  const french=launch(fr+'.html',get,store);
  await french.ready;
  assert.deepEqual(french.redirects,[]);
  assert.deepEqual(french.routesSeen,[]);
  assert.equal(reads,1);
  assert.deepEqual([...store.values()],['1']);
  french.send(link(ru,'#hw-class'));
  assert.deepEqual(french.redirects,[ru+'.html#hw-class']);
  mark('one cold read across language changes, fresh links still work');
}
{
  let resolve;
  const game=launch(ru+'.html',()=>new Promise(done=>{resolve=done;}));
  game.send(link(ru,'#hw=NEW'));
  resolve(link(he,'#hw=OLD'));
  await game.ready;
  assert.deepEqual(game.routesSeen,['#hw=NEW']);
  assert.deepEqual(game.redirects,[]);
  mark('newer event wins over slow launch intent');
}
for (const change of ['navigation','pagehide']) {
  let resolve;
  const game=launch(ru+'.html',()=>new Promise(done=>{resolve=done;}));
  if(change==='navigation') game.page.location.hash='#play';
  else game.page.dispatchEvent(new Event('pagehide'));
  resolve(link(ru));
  await game.ready;
  assert.deepEqual(game.routesSeen,[]);
  mark('ignore slow launch after '+change);
}
for(const get of [undefined,()=>undefined,()=>{throw Error('bridge offline');},()=>Promise.reject(Error('offline'))]) {
  const game=launch(ru+'.html',get);
  await game.ready;
  assert.deepEqual(game.routesSeen,[]);
  game.send(link(ru));
  assert.deepEqual(game.routesSeen,['#hw=Q1ab_x-B']);
}
mark('unavailable or empty launch data still allows warm links');
const invalid = [
  'http://tsamerethashivyon.com'+ru, 'https://tsamerethashivyon.com.example.org'+ru,
  'https://user@tsamerethashivyon.com'+ru, site+':8443'+ru, site+ru+'.html',
  site+'/de-play-with-simba',site+'/en-play-with-simba',site+ru+'/', site+'/ru-coach',
  '//tsamerethashivyon.com'+ru, 'simba://open'+ru, 'not a URL', null
];
for(const url of invalid){
  const event={url:typeof url==='string'?url+'#hw=UNTRUSTED':url};
  const game=launch(ru+'.html',async()=>event);
  await game.ready;
  game.send(event);
  assert.deepEqual(game.routesSeen,[]);
  assert.deepEqual(game.redirects,[]);
}
mark('reject '+invalid.length+' untrusted origins or non-manifest paths both cold and warm');
console.log('TOTAL',passed,'PASS',passed,'FAIL 0');
