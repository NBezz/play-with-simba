// node --test test/knight186.mjs — controller only, no browser or saved profile.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from 'chess.js';
import {LANGS, T, pick} from '../src/content.js';
import {StarKnight} from '../src/feat/star-knight.js';
import {solve} from '../src/feat/star-routes.js';

const noop = () => {};
function setup(lang) {
  Object.defineProperty(globalThis, 'localStorage', {configurable:true,
    value:{getItem:() => null, setItem:noop}});
  const focus = [];
  const h = (tag, props = {}, ...children) => ({
    props, children, dataset:{}, style:{}, textContent:props.text ?? '',
    focus() { focus.push(this); },
    getAttribute(k) { return this.props[k]; },
    setAttribute(k,v) { this.props[k] = v; },
    append(...nodes) { this.children.push(...nodes); },
    replaceChildren(...nodes) { this.children = nodes; },
    insertBefore:noop, remove:noop, addEventListener:noop, removeEventListener:noop
  });
  const cells = new Map();
  for (const f of 'abcdefgh') for (let r = 1; r <= 8; r++) cells.set(f+r, h('button'));
  const board = {cells, root:h('div'), layer:h('div'), set:noop, clearArrows:noop, clearMarks:noop,
    xy:s => ['abcdefgh'.indexOf(s[0]), 8 - Number(s[1])], tf:s => s, focus:s => focus.push(s)};
  const t = (k, args = {}) => pick(T[k],lang).replace(/\{(\w+)\}/g, (_, p) => args[p]);
  const game = new StarKnight({app:h('main'), h, board, boardHost:h('div'), Chess, lang, t,
    $:() => h('div'), panel:h('div'), head:h('div'), today:() => '2026-12-14',
    sound:{play:noop}, respect:{add:noop}});
  return {game, board, focus, t};
}

const keyboard = button => button.props.onclick({detail:0});
for (const lang of LANGS) test(lang + ' keeps the hint, announces progress and restores focus', () => {
  const {game:g, board, focus} = setup(lang);
  const {path, stars} = g.route;
  const counters = g.strip.children.find(el => el.props.class === 'sk-metrics');
  assert.equal(counters.props['aria-live'], 'polite');
  assert.equal(counters.props['aria-atomic'], 'true');
  assert.equal(g.fill.style.width, '0%');
  g.light.props.onclick({detail:1});
  assert.deepEqual(focus, []);
  const hint = g.note.textContent;
  assert.ok(hint.includes(path[1]));
  g.play(path[0]);
  assert.equal(g.note.textContent, hint);
  keyboard(g.light);
  assert.deepEqual(focus, [path[1]]);
  assert.equal(board.cells.get(path[1]).dataset.skHint, '1');
  g.play(path[1]);
  assert.equal(parseFloat(g.fill.style.width), 100 / stars.length);
  assert.equal(board.cells.get(path[1]).dataset.skHint, undefined);
  keyboard(g.back);
  assert.equal(focus.at(-1), path[0]);
  assert.equal(g.fill.style.width, '0%');
  for (const sq of path.slice(1)) g.play(sq);
  assert.equal(g.fill.style.width, '100%');
  keyboard(g.next);
  assert.equal(focus.at(-1), g.route.start);
  assert.equal(g.fill.style.width, '0%');
  delete board.focus; // Standalone preview uses native grid-cell focus.
  keyboard(g.dailyButton);
  assert.equal(focus.at(-1), board.cells.get(g.route.start));
  for (const sq of g.route.path.slice(1)) g.play(sq);
  assert.equal(g.dailyButton.hidden, true);
  keyboard(g.next);
  assert.equal(g.dailyButton.hidden, false);
  g.destroy();
});

test('a dead end promotes undo, keeps its explanation and never spends a hint', () => {
  const {game:g, focus, t} = setup('ru');
  const [start, next] = g.route.path;
  g.play(next);
  g.play(start);
  assert.equal(g.light.disabled, true);
  assert.equal(g.back.dataset.recommended, 'true');
  g.play(start);
  assert.equal(g.note.textContent, t('skBack'));
  g.undo();
  assert.equal(g.light.disabled, false);
  assert.equal(g.back.dataset.recommended, 'false');
  g.open(2);
  const {stars, blocked, budget} = g.route;
  const bad = g.moves.find(sq => stars.filter(star => star !== sq).length <= budget - 1 &&
    solve(sq, stars, blocked)?.length > budget);
  assert.ok(bad);
  g.play(bad);
  assert.equal(g.light.disabled, false);
  keyboard(g.light);
  assert.equal(g.light.disabled, true);
  assert.equal(focus.at(-1), g.back);
  assert.equal(g.usedHint, false);
  assert.equal(g.note.textContent, t('skBack'));
  keyboard(g.reset);
  assert.equal(g.light.disabled, false);
  assert.equal(focus.at(-1), g.route.start);
  g.destroy();
});
