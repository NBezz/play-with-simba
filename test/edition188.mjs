// Read-only release checks. Run after building both editions.
import assert from 'node:assert/strict';
import {readFileSync as read, readdirSync} from 'node:fs';
import {T, LANGS, pick} from '../src/content.js';
import {merge} from '../src/transfer.js';
const app = 'mobile/www/play-with-simba/', web = 'dist/play-with-simba/';
for (const name of readdirSync(web).filter(n=>/\.(css|js)$/.test(n))) {
  assert.doesNotMatch(read(web+name,'utf8'), /g-echo|echo188|arcade-echo|rw188-|sunset188|champ188|flight-fx|echoTitle/,name);
}
for (const lang of LANGS) {
  const js = read(app+'app-'+lang+'.js','utf8');
  for (const key of ['echoTitle','echoSub','miniAppSub','arcLead']) assert.ok(js.includes(pick(T[key],lang)),lang+' '+key);
}
const css = read(app+'app.css','utf8');
for (const name of ['.champ188','.rw188-pin','.flight-fx','.echo-surface','.g-echo']) assert.ok(css.includes(name),name);
assert.ok(read(app+'arcade.js','utf8').includes('g-echo'));
const state = (best,n,runs)=>({'simba-arcade':{echo:{best,n,runs},stars:{best:5,n:4,runs:13}}});
const both = merge(state(13,4,3),state(10,3,7))['simba-arcade'];
assert.deepEqual(both.echo, {best:13, n:4, runs:7});
assert.equal(both.stars.best,5);
assert.deepEqual(merge({},state(-1,0,'bad'))['simba-arcade'].echo, {best:0,n:0,runs:0});
for (const name of readdirSync('mobile/www').filter(n=>n.endsWith('.html'))) {
  const html=read('mobile/www/'+name,'utf8');
  assert.match(html,/connect-src 'self' blob: data:/);
  assert.doesNotMatch(html,/smoke\.js/);
}
console.log('PASS mobile-only features, 4 languages, clean package and saved Echo progress');
