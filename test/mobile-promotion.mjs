// Run with node test/mobile-promotion.mjs. Exercise the real picker and lesson with synthetic events.
// This checks input, not layout. The browser test in learn_e2e.py still checks hit testing.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {Chess} from 'chess.js';
import {LESSONS, goFen} from '../src/learn.js';
import {T, PIECE_NAMES, pick} from '../src/content.js';
import makeLearn from '../src/feat/learn.js';
const noop = () => {};
const el = () => Object.assign(new EventTarget(), {
  contains(node) { return this.children.includes(node); },
  focus:noop, setAttribute:noop, dataset:{}, children:[],
  append(...nodes) { this.children.push(...nodes); this.firstChild = this.children[0]; },
  set innerHTML(html) { this.children = []; },
  click() { this.dispatchEvent(new Event('click')); },
  querySelector(s) { return this.children.find(n => '.' + n.className === s); }
});
const document = {createElement: el, querySelectorAll:()=>[], querySelector:()=>null};
const source = readFileSync('src/board.js', 'utf8');
// Skip imports of sound and picture assets, loaded by Vite in the app.
const Board = vm.runInNewContext(source.slice(source.indexOf('const FILES =')).replaceAll('export function', 'function').replace('export class', 'class') + '\nBoard',
  {T, PIECE_NAMES, pick, pieceSVG:()=>'', document, matchMedia:()=>({matches:true})});
const appCode = readFileSync('src/app.js','utf8');
const back = appCode.slice(appCode.indexOf("P.App?.addListener?.('backButton'"), appCode.indexOf('// sharing (a homework result'));
function start(lang) {
  let press, pending, submitted=0, awarded=0;
  const mode = {dataset:{mode:'learn'}};
  const board = Object.assign(Object.create(Board.prototype), {
    lang, cells:new Map([['a7',el()],['a8',el()]]), promo:Object.assign(el(),{hidden:true}),
    selected:null, targets:[], orientation:'w', render:noop, mark:noop, clearArrows:noop,
    onMove(m) { submitted++; pending=c.onMove(m); }
  });
  const X = {Chess, board, sound:{play:noop}};
  const {LearnController} = makeLearn(X);
  const L = LESSONS.find(x=>x.id==='pawn'), step=L.steps[2];
  const position = () => new Chess(goFen(step.fen),{skipValidation:true});
  const c = X.controller = Object.assign(Object.create(LearnController.prototype), {
    L, step, i:2, chess:position(), token:1, moves:0, left:new Set(step.stars),
    finish(stars) { awarded+=stars; this.done=true; }
  });
  board.set({chess:c.chess, mover:'w', interactive:true});
  board.activate('a7'); board.activate('a8');
  assert.equal(board.promo.hidden,false);
  const row=board.promo.children[1];
  assert.deepEqual(row.children.map(b=>b.dataset.piece),['wq','wr','wb','wn']);
  vm.runInNewContext(back,{document,board,app:mode,setMode:m=>{mode.dataset.mode=m;},
    P:{App:{addListener:(event,fn)=>{if(event==='backButton')press=fn;}}}});
  return {board, c, mode, press, position, row, get submitted(){return submitted;},
    get awarded(){return awarded;}, get pending(){return pending;}};
}
let passed=0;
for(const lang of ['ru','he','en','fr']) for(const type of ['q','r','b','n']) {
  const game=start(lang);
  game.row.children.find(b=>b.dataset.piece==='w'+type).click();
  game.row.children.find(b=>b.dataset.piece==='w'+type).click(); // duplicate tap
  await game.pending;
  assert.equal(game.c.chess.get('a8').type,type);
  assert.equal(game.c.done,true);
  assert.equal(game.awarded,3);
  assert.equal(game.submitted,1);
  assert.equal(game.board.promo.hidden,true);
  passed++;
}
console.log('PASS',passed,'lesson promotions, including a7-a8=Q');
{
  const game=start('ru');
  game.press();
  assert.equal(game.mode.dataset.mode,'learn','Back closes the picker before leaving the lesson');
  assert.equal(game.board.promo.hidden,true);
  assert.equal(game.submitted,0);
  assert.equal(game.c.chess.get('a7').type,'p');
  game.press();
  assert.equal(game.mode.dataset.mode,'home');
  passed++;
}
for(const next of [g=>({chess:g.position()}),()=>({interactive:false}),g=>{g.c.chess.remove('a7');return {}; }]) {
  const game=start('he');
  game.board.set(next(game));
  assert.equal(game.board.promo.hidden,true,'changing step or disabling input closes picker');
  game.row.children[0].click(); // a stale tap from the old step
  assert.equal(game.submitted,0);
  passed++;
}
console.log('TOTAL',passed,'PASS',passed,'FAIL 0');
