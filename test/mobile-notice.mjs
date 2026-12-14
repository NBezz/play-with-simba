// Run after npm run build and node scripts/app-www.mjs. No browser, disk profile or live requests.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {Chess} from 'chess.js';
import {privacyText, showPrivacy} from '../src/privacy.js';
import makePlay from '../src/feat/play.js';
const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const app = read('src/app.js'), play = read('src/feat/play.js'), page = read('dist/play-with-simba/privacy.html');
assert.match(app, /const X = \{[^\n]*\bIN_APP\b/);
assert.match(app, /id: 'privacy-open'[\s\S]{0,180}showPrivacy\(/);
let dialog, now = 0;
globalThis.performance = {now: () => now};
globalThis.document = Object.assign(new EventTarget(), {
  hidden: false,
  querySelector(s) { return s === '.privacy-dialog[open]' && dialog?.open ? dialog : null; },
  body: {append(el) { dialog = el; }}
});
const h = (tag, attrs, ...children) => Object.assign(new EventTarget(), attrs, {
  tag, children, append(...items) { children.push(...items); },
  replaceChildren(...items) { children.splice(0, children.length, ...items); },
  showModal() { this.open=true; }, close() { this.open=false; this.dispatchEvent(new Event('close')); },
  remove() { if (dialog === this) dialog = null; }
});
const find = (el, tag) => el.tag === tag ? el : el.children?.map(e=>find(e,tag)).find(Boolean);
for (const [lang, [title, date, paragraphs]] of Object.entries(privacyText)) {
  const built = read('mobile/www/play-with-simba/app-'+lang+'.js');
  for (const text of [title,date,...paragraphs]) {
    assert.ok(page.includes(text), 'Missing on public page: '+lang);
    assert.ok(built.includes(text), 'Missing offline: '+lang);
  }
  const X = {IN_APP:true, $:()=>null}, {PlayController}=makePlay(X);
  const c=X.controller=Object.assign(Object.create(PlayController.prototype), {
    chess:new Chess(),colour:'w',settings:{clock:'5+3'}
  });
  c.chess.move('e4'); c.chess.move('e5'); const fen=c.chess.fen();
  c.clockStart(); c.clock.started = true; c.clockResume();
  try {
    let restored = false;
    now += 500;
    showPrivacy(h,lang,'Close',()=>c.clockVis?.(),{focus(){restored=true;}});
    assert.equal(dialog.dir,lang==='he'?'rtl':'ltr'); assert.equal(dialog.children[0].text,title);
    assert.equal(dialog.children[1].children.length,paragraphs.length+1);
    assert.equal(find(dialog,'a'),undefined); assert.equal(c.clock.run,null);
    const before = c.clockLeft('w'); now += 600000;
    document.dispatchEvent(new Event('visibilitychange'));
    assert.equal(c.clockLeft('w'),before);
    if (lang==='he') dialog.close(); else find(dialog,'button').onclick();
    assert.equal(dialog,null); assert.ok(restored); assert.equal(c.chess.fen(),fen);
    assert.equal(c.clock.run,'w'); now+=100; assert.equal(c.clockLeft('w'),before-100);
    console.log('PASS', lang, 'public and offline text, direction, clock pause, resume and same game');
  } finally { c.clockStop(); }
}
const own = play.slice(play.indexOf('function parseGame('),play.indexOf('class PlayController'));
for (const IN_APP of [true,false]) {
  let requests=0, reads=0, moves;
  const api = vm.runInNewContext(app.match(/const sheetToSan = .*/)[0]+'\n'+own+'\n;({ownGamesBox,lichessGames})',{
    h, X:{IN_APP}, Chess, t:k=>k, ic:()=>'', sessionStorage:{getItem(){reads++;return '';},setItem(){}},
    fetch:async url=>{requests++;assert.ok(url.startsWith('https://lichess.org/api/games/user/'));return {ok:true,text:async()=>''};}
  });
  const box=api.ownGamesBox({importGame:c=>{moves=c.history().join(' ');}});
  assert.equal(!!find(box,'input'),!IN_APP); assert.equal(reads,IN_APP?0:1);
  find(box,'textarea').value='1. e4 e5 2. Nf3 Nc6';
  find(box,'select').value='w'; find(box,'button').onclick();
  assert.equal(moves,'e4 e5 Nf3 Nc6'); assert.equal(requests,0);
  await api.lichessGames('sample'); assert.equal(requests,IN_APP?0:1);
  console.log('PASS', IN_APP?'native local PGN without username field or request':'web PGN and optional Lichess (mock request)');
}
