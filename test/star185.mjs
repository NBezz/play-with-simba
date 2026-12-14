// node test/star185.mjs — chart, reward and hint regressions, no DOM or profile.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from 'chess.js';
import {LANGS, T, pick} from '../src/content.js';
import {StarKnight} from '../src/feat/star-knight.js';
import {routeFor} from '../src/feat/star-routes.js';

const date = '2026-12-14';
const empty = () => {};
const h = (tag, props = {}, ...children) => ({
  tag, props, children, style:{}, dataset:{}, textContent:props.text ?? '',
  append(...nodes) { this.children.push(...nodes); },
  replaceChildren(...nodes) { this.children = nodes; },
  getAttribute(name) { return this.props[name]; },
  setAttribute(name, value) { this.props[name] = value; },
  insertBefore:empty, remove:empty, addEventListener:empty, removeEventListener:empty
});

function fixture(lang, saved = {}) {
  let record = JSON.stringify({stars:saved});
  Object.defineProperty(globalThis, 'localStorage', {configurable:true, value:{
    getItem:() => record,
    setItem(key, value) { assert.equal(key, 'simba-arcade'); record = value; }
  }});
  const app = h('main'), earnings = [], cells = new Map();
  const xy = s => ['abcdefgh'.indexOf(s[0]), 8 - Number(s[1])];
  for (const f of 'abcdefgh') for (let r = 1; r <= 8; r++) cells.set(f+r, h('button'));
  const board = {cells, xy, tf:s => s, root:h('div'), layer:h('div'),
    set:empty, clearMarks:empty, clearArrows:empty};
  const t = (key, vars = {}) => {
    const raw = pick(T[key], lang);
    assert.ok(raw, 'Missing translation ' + lang + ' / ' + key);
    return raw.replace(/\{(\w+)\}/g, (_, k) => {
      assert.ok(k in vars, 'Missing interpolation ' + k);
      return vars[k];
    });
  };
  const c = new StarKnight({app, board, boardHost:h('div'), h, lang, t, Chess, today:() => date,
    $:() => h('div'), head:h('div'), panel:h('div'), sound:{play:empty}, respect:{add:n => earnings.push(n)}});
  return {c, board, app, earnings, t, saved:() => JSON.parse(record).stars};
}

function finish(c) {
  for (const square of c.route.path.slice(c.trail.length)) c.play(square);
  assert.equal(c.done, true);
  assert.equal(c.strip.dataset.state, 'won');
  assert.equal(c.note.children.length, c.reward ? 3 : 2);
  if (c.reward) assert.equal(c.note.children[2].children[0].textContent, '+' + c.reward);
}
const stages = c => c.chart.steps.map(step => step.dataset.step);

for (const lang of LANGS) test(lang + ' advances through four skies and continues on the same routes', () => {
  const {c, app, earnings, t, saved} = fixture(lang);
  const art = new Set();
  for (let level = 1; level <= 13; level++) {
    const index = Math.floor((level-1)/3) % 4;
    assert.equal(c.level, level);
    assert.equal(app.dataset.skSky, ['kitten','whale','butterfly','rocket'][index]);
    assert.deepEqual(c.route, routeFor('simba', level));
    assert.deepEqual(stages(c), ['current', 'later', 'later'].map((_, i) =>
      i < (level-1)%3 ? 'done' : i === (level-1)%3 ? 'current' : 'later'));
    art.add(c.chart.art.innerHTML);
    assert.equal(c.chart.chain.getAttribute('aria-label'), t('skJourney',{n:(level-1)%3, total:3}));
    finish(c);
    assert.equal(c.note.children[0].textContent, level%3 === 0 ?
      t('skSkyWon', {name:t(c.constellation.label)}) : t('skLevelWon'));
    assert.equal(c.strip.dataset.complete, String(level%3 === 0));
    assert.equal(stages(c).filter(s => s === 'done').length, (level-1)%3+1);
    assert.equal(saved().best, level);
    c.next.props.onclick();
  }
  assert.equal(art.size, 4);
  assert.deepEqual(earnings, Array(13).fill(5));
  c.destroy();
  assert.equal(app.dataset.skSky, undefined);
});

test('the daily comet keeps the campaign intact and the display only shows actual new points', () => {
  const {c, app, earnings, saved} = fixture('he', {best:8});
  c.play(c.route.path[1]);
  const trail = c.trail.slice();
  c.toggle();
  assert.equal(app.dataset.skSky, 'comet');
  assert.deepEqual(c.route, routeFor('sky-' + date, 5));
  assert.deepEqual(stages(c), ['current']);
  c.hint();
  finish(c);
  assert.equal(c.reward, 2);
  assert.deepEqual(stages(c), ['done']);
  c.reset.props.onclick();
  assert.deepEqual(stages(c), ['done']);
  finish(c);
  assert.equal(c.reward, 0);
  c.next.props.onclick();
  assert.deepEqual(c.trail, trail);
  assert.equal(app.dataset.skSky, 'butterfly');
  assert.deepEqual(stages(c), ['done','done','current']);
  finish(c);
  c.reset.props.onclick();
  assert.deepEqual(stages(c), ['done','done','done']);
  finish(c);
  assert.equal(c.reward, 0);
  assert.deepEqual(earnings, [2,5]);
  assert.equal(saved().day, date);
  const reboot = fixture('ru', saved());
  assert.equal(reboot.app.dataset.skSky, 'rocket');
  assert.deepEqual(stages(reboot.c), ['current','later','later']);
  reboot.c.toggle();
  assert.deepEqual(stages(reboot.c), ['done']);
});

test('the L guide shows only the requested jump, two squares then one, in all eight directions', () => {
  const {c, board} = fixture('en');
  const directions = new Set();
  for (let level=1; level<=12; level++) {
    c.open(level);
    for (const dest of c.route.path.slice(1)) {
      c.hint();
      const [x,y] = board.xy(c.trail.at(-1));
      const [u,v] = board.xy(dest);
      directions.add([u-x, v-y].join());
      const corner = Math.abs(u-x) === 2 ? [u,y] : [x,v];
      const points = [[x,y],corner,[u,v]].map(pair => pair.map(n => n*10+5).join(',')).join(' ');
      assert.ok(c.track.innerHTML.includes('points="' + points + '"'));
      c.play(dest);
      assert.ok(!c.track.innerHTML.includes('points="' + points + '"'));
    }
    assert.equal(c.reward, 2);
    assert.ok(!c.track.innerHTML.includes('stroke-dasharray'));
  }
  assert.equal(directions.size, 8);
});

test('Android positions every token by square bounds; the selected 3D angle is untouched', () => {
  const old = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', {configurable:true, value:{documentElement:{dataset:{app:'android'}}}});
  try {
    const {c, board} = fixture('he');
    function check(token, sq) {
      const [x,y] = board.xy(sq);
      assert.equal(token.style.left, x * 12.5 + '%');
      assert.equal(token.style.top, y * 12.5 + '%');
      assert.equal(token.style.transform, undefined);
    }
    for (let i=1; i<=12; i++) {
      c.open(i);
      for (const [sq, token] of c.tokens) check(token, sq);
      for (const [j,sq] of c.route.path.entries()) {
        if (j) c.play(sq);
        check(c.knight, sq);
        assert.doesNotMatch(c.track.innerHTML, /stroke-dasharray/);
      }
      assert.ok(c.done);
    }
  } finally {
    if (old) Object.defineProperty(globalThis,'document',old);
    else delete globalThis.document;
  }
});
