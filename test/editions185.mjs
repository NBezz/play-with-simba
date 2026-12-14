// Run after npm run build && npm run build:mobile. Does not start a browser.
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, existsSync} from 'node:fs';
import {T, LANGS, prefix, pick} from '../src/content.js';
const read = path => readFileSync(path, 'utf8');
const web = 'dist/', native = 'mobile/www/', assets = 'play-with-simba/';
const file = (root, name) => read(root + assets + name);
for (const lang of LANGS) {
  const name = prefix(lang) + 'play-with-simba.html', code = 'app-'+lang+'.js';
  const a = read(web + name), b = read(native + name);
  assert.ok(a.includes(pick(T.miniSub, lang)) && !a.includes(pick(T.miniAppSub, lang)),lang);
  assert.ok(b.includes(pick(T.miniAppSub, lang)) && !b.includes(pick(T.miniSub, lang)),lang);
  assert.match(a, /rel="manifest"/);
  assert.doesNotMatch(b, /rel="manifest"|giving\.js|smoke\.js/);
  assert.match(b, /viewport-fit=cover/);
  const script = file(native, code);
  for (const key of ['skTitle','skKitten','skComet','cityReview','arcGoalEye','miniFirst']) {
    assert.ok(script.includes(pick(T[key], lang)), lang+' '+key);
    assert.ok(!file(web,code).includes(pick(T.skTitle,lang)));
  }
  assert.ok(script.includes('data-first') && script.includes('miniInvite'));
}
const webSkin = file(web,'app.css'), mobileSkin = file(native,'app.css');
for (const marker of ['.sk-sky','.arc-goal','.sk-journey','.arc-study','.arc-art']) {
  assert.ok(mobileSkin.includes(marker),marker);
  assert.ok(!webSkin.includes(marker),marker);
}
const webPaths = readdirSync(web+assets).filter(f=>/\.(css|js)$/.test(f));
for (const f of webPaths) {
  assert.doesNotMatch(file(web,f), /Star Knight|Звёздный конь|sk-sky|skTitle|arcQuestCoord|g-stars|arc185-|smoke\.js/, f);
}
assert.ok(file(native,'arcade.js').includes('g-stars'));
assert.ok(!existsSync(native+'simba-sw.js') && !existsSync(native+'smoke.js'));
assert.ok(existsSync(web+'simba-sw.js') && existsSync(native+'index.html'));
assert.deepEqual(readFileSync(native+assets+'bot.worker.js'),readFileSync(web+assets+'bot.worker.js'));
console.log('PASS four languages. Web has the five-game menu, app has Star Knight, new goals, and its own first visit. Shared engine bytes match.');
