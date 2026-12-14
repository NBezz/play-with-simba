// Node-only checks. Use real game data and button callbacks with an in-memory board.
import assert from 'node:assert/strict';
import {Chess} from 'chess.js';
import {LANGS, T, pick} from '../src/content.js';
import {PUZ, THEMES} from '../src/theme-puzzles.js';
import {drillGoal, isLight} from '../src/feat/arcade-drills.js';
import arcade from '../src/feat/arcade.js';

const saved = new Map(), originalRandom = Math.random;
function mock(key, value) {
  saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
  Object.defineProperty(globalThis, key, {configurable: true, value});
}
let checks = 0, seed = 185;
function pass(message) { checks++; console.log('PASS', message); }
const noop = () => {};
function h(tag, props = {}, ...children) {
  const classes = new Set((props.class || '').split(' '));
  return Object.assign(new EventTarget(), {
    tag, props, children, style: {}, dataset: {}, textContent: props.text,
    classList: {add: item => classes.add(item), remove: item => classes.delete(item),
      contains: item => classes.has(item), toggle: (item, on) => on ? classes.add(item) : classes.delete(item)},
    replaceChildren(...next) { this.children = next; }
  });
}
function find(root, cls) {
  if (!root?.children) return;
  if (root.classList.contains(cls)) return root;
  for (const child of root.children) { const found = find(child, cls); if (found) return found; }
}
const doc = Object.assign(new EventTarget(), {documentElement:{dataset:{lite:'1'}}});
const storage = new Map(), controls = h(), boardHost = h(), cells = new Map(), timers = new Set();
const marks = new Map(), arrows = [], routes = [], gains = [];
const board = {
  marks, set(options) { Object.assign(this, options); },
  clearArrows() { arrows.length = 0; }, clearMarks() { marks.clear(); },
  arrow(...args) { arrows.push(args); }, mark(sq, kind) { if (kind) marks.set(sq,kind); else marks.delete(sq); },
  burst: () => assert.fail('unexpected burst in Lite')
};
boardHost.querySelectorAll = () => [...cells.values()].filter(c => c.dataset.arcShow);
boardHost.querySelector = sel => {
  const sq = sel.match(/"([a-h][1-8])"/)[1];
  if (!cells.has(sq)) cells.set(sq, h());
  return cells.get(sq);
};
const x = {
  Chess, h, board, boardHost, app:h(), head:h(), panel:h(), $:()=>controls, ic:k=>k, arcadeArt:()=>'', lang:'he',
  t: (key, vars={}) => pick(T[key], x.lang).replace(/\{(\w+)\}/g, (_,k) => vars[k] ?? ''),
  sound:{play:noop}, respect:{add:n=>gains.push(n)}, confetti:()=>assert.fail('unexpected confetti'),
  setMode:(...route)=>routes.push(route), loadTheme:k=>THEMES[k].map(i=>PUZ[i]),
  uciMove:s=>({from:s.slice(0,2),to:s.slice(2,4),promotion:s[4]})
};
function create(game, edition = undefined) {
  x.controller?.destroy();
  assert.equal(timers.size,0);
  x.mobileEdition = edition;
  const {ArcadeController} = arcade(x);
  return x.controller = new ArcadeController(game);
}
async function start(game, edition) {
  const c = create(game, edition);
  const intro = find(x.panel,'arc-goal-intro');
  await c.start(game);
  assert.equal(c.running,true);
  assert.equal(!!intro, edition !== false);
  assert.equal(!!find(x.head, 'arc-goal'), edition !== false);
  return c;
}
const choose = yes => controls.children[yes ? 0 : 1].props.onclick();
const score = game => JSON.parse(storage.get('simba-arcade'))[game];
try {
  mock('document',doc);
  mock('localStorage',{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)});
  mock('performance',{now:()=>0});
  mock('matchMedia',()=>({matches:true}));
  mock('setInterval',fn=>{timers.add(fn);return fn;});
  mock('clearInterval',fn=>timers.delete(fn));
  Math.random = () => (seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 4294967296;

  for (const key of Object.keys(T).filter(k => /^arc(Quest|Goal|Study|Tip|Longest|TryNext)/.test(k))) {
    for (const lang of LANGS) {
      const text = pick(T[key],lang);
      assert.ok(text?.trim(),key+' '+lang);
      assert.deepEqual(text.match(/\{\w+\}/g), T[key][0].match(/\{\w+\}/g));
    }
  }
  pass('mission labels and placeholders in all four languages');
  for (const side of ['w','b']) {
    const goal = drillGoal('coord',side);
    assert.equal(goal.collect('a8'),true);
    assert.equal(goal.slots[side === 'w' ? 0 : 3],true);
    assert.equal(goal.collect('d5'),false);
    for (const sq of ['a1','h8','h1']) goal.collect(sq);
    assert.equal(goal.count,4);
  }
  const colour = drillGoal('color');
  for (const sq of ['a1','c1','e1','g1']) colour.collect(sq);
  assert.equal(colour.count,2);
  for (const sq of ['a2','c2','e2']) colour.collect(sq);
  assert.equal(colour.count,4);
  pass('rotated quarter map and two independent colour quotas');

  const c = await start('coord');
  for (let i=0; i<8; i++) c.onSquare(c.want);
  assert.equal(c.goal.count,4); assert.ok(c.goalEl.classList.contains('done'));
  assert.equal(find(x.head,'arc-goal-slots').props.dir,'ltr');
  assert.equal(c.longest,8);
  const wanted = c.want;
  c.onSquare(['a1','c2','g4'].find(s=>s!==wanted && s!==c.lastTap.sq));
  c.onSquare(wanted); c.end(); c.end();
  assert.equal(c.left,28000);
  assert.deepEqual(score('coord'),{best:310,n:9,runs:1});
  assert.deepEqual(gains,[18]); assert.equal(storage.size,1);
  assert.equal(marks.get(wanted),'escape');
  assert.ok(find(x.head,'arc-recap-study').textContent.includes('\u2066'+wanted+'\u2069'));
  assert.ok(find(x.panel,'arc-recap-longest').textContent.includes('8'));
  assert.equal(timers.size,0);
  find(x.panel,'arc-recap-next').props.onclick();
  assert.equal(c.side,'b'); assert.equal(board.orientation,'b');
  assert.equal(boardHost.classList.contains('arc-study'),false);
  await c.start('coord');
  assert.equal(c.longest,0); assert.equal(c.goal.count,0); assert.equal(c.study,null);
  pass('no change to stored scores, run counts or rewards, Hebrew review, side switch and restart');

  const color = await start('color'), missed = color.want;
  choose(!isLight(missed)); color.next();
  choose(isLight(color.want)); color.next(); color.end();
  assert.equal(cells.get(missed).dataset.arcShow,'1');
  assert.equal(boardHost.querySelectorAll().length,1);
  assert.ok(find(x.head,'arc-recap-study').textContent.includes(missed));
  await color.start('color');
  assert.equal(boardHost.querySelectorAll().length,0);
  for(let i=0;i<8;i++){ choose(isLight(color.want)); color.next(); }
  color.end();
  assert.equal(routes.length,0);
  find(x.panel,'arc-recap-next').props.onclick();
  assert.deepEqual(routes,[['arcade',{puzzle:'coord'}]]);
  pass('last missed square shown after later answers, replay clears it, perfect run offers an optional related game');

  const eye = await start('eye');
  for (let i=0; i<60 && eye.targets.size<2; i++) eye.next();
  assert.ok(eye.targets.size>=2);
  const [first,second] = eye.targets, diagram = eye.chess;
  eye.onSquare(first); eye.onSquare(first);
  assert.equal(eye.goal.count,1); assert.equal(eye.right,0); assert.equal(eye.score,0);
  eye.onSquare(['a1','b1','c1','d1'].find(s=>!eye.targets.has(s)));
  for (const target of eye.targets) eye.onSquare(target);
  assert.equal(eye.right,1); assert.equal(eye.score,10);
  assert.equal(eye.goal.count,eye.targets.size);
  eye.next(); eye.end();
  assert.equal(board.chess,diagram); assert.equal(marks.get(second),'escape');
  assert.ok(find(x.head,'arc-recap-study').textContent.includes(second));
  pass('partial Sharp Eye discoveries earn progress exactly once, no extra points, useful diagram restored');

  for (const isMate of [false,true]) {
    const mate = await start('mate');
    for(let i=0;i<8;i++) { choose(mate.isMate); mate.next(); }
    assert.equal(mate.goal.count,2);
    for(let i=0;i<8 && mate.isMate!==isMate;i++) mate.next();
    assert.equal(mate.isMate,isMate);
    const diagram = mate.chess, last=mate.checkMove;
    choose(!isMate); mate.next(); mate.end();
    assert.equal(board.chess,diagram); assert.deepEqual(board.last,last);
    if (isMate) {
      assert.equal(arrows.length,0);
      assert.equal(diagram.get([...marks.keys()][0]).type,'k');
    } else {
      const [from,to,options]=arrows[0];
      assert.equal(options.draw,false);
      assert.ok(diagram.moves({verbose:true}).some(m=>m.from===from && m.to===to));
    }
  }
  pass('mate and escape both required, static replay shows the exact king or a legal defence');
  create();
  assert.equal(find(x.panel,'arc-hub').children.filter(v=>v?.tag==='button').length,6);
  create(null,false);
  assert.equal(find(x.panel,'arc-hub').children.filter(v=>v?.tag==='button').length,5);
  for(const game of ['coord','color','eye','mate']){
    const site = await start(game,false);
    site.end();
    assert.equal(find(x.panel,'arc-recap'),undefined);
  }
  pass('six app cards, five web cards, web still runs the four original games without mobile rewards');
  console.log('TOTAL',checks,'PASS',checks,'FAIL 0');
} finally {
  x.controller?.destroy();
  Math.random=originalRandom;
  for (const [key,old] of saved) { if(old) Object.defineProperty(globalThis,key,old); else delete globalThis[key]; }
}
