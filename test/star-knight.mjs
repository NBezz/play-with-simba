// node test/star-knight.mjs — exercise the real controller with in-memory game surfaces.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Chess} from 'chess.js';
import {LANGS, T, pick} from '../src/content.js';
import {StarKnight} from '../src/feat/star-knight.js';
import {jumps} from '../src/feat/star-routes.js';

const noop = () => {};
const date = '2026-12-14';
function h(tag, attrs = {}, ...children) {
  const listeners = new Map();
  const el = {
    tag, children: [], dataset: {}, style: {}, className: '', textContent: '',
    append(...nodes) {
      for (const node of nodes) {
        if (node == null || node === false) continue;
        if (typeof node === 'object') node.parentElement = this;
        this.children.push(node);
      }
    },
    replaceChildren(...nodes) { this.children = []; this.append(...nodes); },
    insertBefore(node, anchor) {
      const at = this.children.indexOf(anchor);
      assert.ok(at >= 0);
      this.children.splice(at, 0, node);
      node.parentElement = this;
    },
    remove() {
      if (this.parentElement) this.parentElement.children = this.parentElement.children.filter(n => n !== this);
      this.parentElement = null;
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) { listeners.get(type)?.delete(fn); },
    fire(type, target = this) { for (const fn of listeners.get(type) || []) fn({target}); },
    click() { if (!this.disabled) this.fire('click'); },
    setAttribute(k, v) { this[k] = String(v); },
    getAttribute(k) { return this[k] ?? null; },
    removeAttribute(k) { delete this[k]; }
  };
  for (const [key, value] of Object.entries(attrs)) {
    if (value == null || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key === 'class') el.className = value;
    else if (key === 'text') el.textContent = value;
    else el.setAttribute(key, value);
  }
  el.append(...children);
  return el;
}

function game(lang = 'ru', data = new Map()) {
  const store = {getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v))};
  Object.defineProperty(globalThis, 'localStorage', {configurable: true, value: store});
  const root = h('div', {class: 'board'}), layer = h('div', {class: 'piece-layer'});
  const boardHost = h('div', {}, root), controls = h('div');
  const cells = new Map();
  for (const f of 'abcdefgh') for (let r = 1; r <= 8; r++) {
    const cell = h('button', {class: 'square', 'aria-label': 'Board ' + f + r});
    cell.dataset.square = f + r;
    cells.set(f + r, cell);
    root.append(cell);
  }
  root.append(layer);
  const board = {
    root, cells, layer,
    xy: s => ['abcdefgh'.indexOf(s[0]), 8 - Number(s[1])],
    tf(s) { const [x, y] = this.xy(s); return 'translate(' + x * 100 + '%, ' + y * 100 + '%)'; },
    cellOf: e => cells.get(e.target.dataset.square),
    clearArrows: noop, clearMarks: noop,
    set(state) { Object.assign(this, state); }
  };
  const rewards = [], modes = [];
  const X = {
    app: h('main'), board, boardHost, controls, head: h('div'), panel: h('div'), Chess, lang, h,
    $: sel => ({'#board-controls': controls, '#board-host': boardHost})[sel],
    t: (key, vars = {}) => pick(T[key], lang).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? ''),
    today: () => date, sound: {play: noop},
    respect: {add: points => rewards.push(points)}, setMode: mode => modes.push(mode)
  };
  return {c: new StarKnight(X), ...X, rewards, modes, data,
    tap: square => boardHost.fire('click', cells.get(square))};
}

function finish(c) {
  for (const sq of c.route.path.slice(c.trail.length)) {
    assert.equal(c.done, false);
    c.play(sq);
  }
  assert.deepEqual(c.trail, c.route.path);
  assert.equal(c.done, true);
}

for (const lang of LANGS) {
  test(lang + ' starts immediately, accepts exactly one move per tap and releases the board', () => {
    const {c, boardHost, board, tap, app, panel, modes, t} = game(lang);
    const {start, path} = c.route;
    assert.equal(c.level, 1);
    assert.equal(c.day, '');
    assert.equal(board.interactive, false);
    assert.equal(board.orientation, 'w');
    assert.equal(c.hash(), '#arcade-stars');
    assert.equal(board.chess.board().flat().filter(Boolean).length, 0);
    assert.ok(board.cells.get(start).getAttribute('aria-label').includes(t('skHorse')));
    assert.ok(board.root.children.includes(c.sky));
    boardHost.fire('click');
    tap(start);
    tap(path[2]); // Two legal jumps away, never one.
    c.undo();
    assert.deepEqual(c.trail, [start]);
    tap(path[1]);
    tap(path[1]);
    assert.deepEqual(c.trail, path.slice(0, 2));
    assert.equal(c.collected.textContent, '1/3');
    assert.equal(c.tokens.get(path[1]).hidden, true);
    c.undo();
    assert.deepEqual(c.trail, [start]);
    assert.equal(c.tokens.get(path[1]).hidden, false);
    c.light.click();
    assert.ok(c.note.textContent.includes(path[1]));
    assert.equal(board.cells.get(path[1]).dataset.skHint, '1');
    panel.children[1].children[1].click();
    assert.deepEqual(modes, ['arcade']);
    c.destroy();
    assert.ok(!board.root.children.includes(c.sky));
    assert.ok(!app.dataset.arcade && !app.dataset.level);
    for (const [sq, cell] of board.cells) {
      assert.equal(cell.getAttribute('aria-label'), 'Board ' + sq);
      assert.deepEqual(cell.dataset, {square: sq});
    }
    tap(path[1]);
    assert.deepEqual(c.trail, [start]);
  });
}

test('a blocked landing is rejected even if it is a knight move', () => {
  const {c, tap} = game();
  for (let level = 2; level <= 12; level++) {
    c.open(level);
    const {path, blocked} = c.route;
    for (const next of path.slice(1)) {
      const hit = jumps(c.trail.at(-1)).find(s => blocked.includes(s));
      if (hit) {
        const before = c.trail.slice();
        tap(hit);
        assert.deepEqual(c.trail, before);
        finish(c);
        c.destroy();
        return;
      }
      c.play(next);
    }
  }
  assert.fail('No adjacent obstacle in the test levels');
});

test('returning to a collected star spends a move and cannot win the level', () => {
  const {c, rewards, t} = game();
  const [start, next, third] = c.route.path;
  c.play(next);
  c.play(start);
  c.play(next);
  assert.deepEqual(c.trail, [start, next, start, next]);
  assert.equal(c.done, false);
  assert.equal(c.sky.dataset.state, 'out');
  assert.equal(c.collected.textContent, '1/3');
  assert.equal(c.left.textContent, '0');
  c.hint();
  assert.equal(c.note.textContent, t('skBack'));
  assert.equal(c.usedHint, false);
  c.play(third);
  assert.equal(c.trail.length, c.route.budget + 1);
  assert.deepEqual(rewards, []);
  c.undo();
  c.undo();
  assert.deepEqual(c.trail, [start, next]);
  finish(c);
  c.destroy();
});

test('solving a level cannot be rewarded twice by tapping after victory', () => {
  const {c, rewards, data} = game();
  finish(c);
  const saved = new Map(data);
  const awarded = rewards.slice();
  assert.ok(awarded.length && awarded[0] > 0);
  c.play(c.route.path.at(-2));
  c.undo();
  c.hint();
  assert.deepEqual(c.trail, c.route.path);
  assert.deepEqual(rewards, awarded);
  assert.deepEqual(data, saved);
  c.destroy();
});

test('hints show the next jump without moving, and replay preserves the highest score', () => {
  const other = {best: 70, n: 4, runs: 8};
  const data = new Map([['simba-arcade', JSON.stringify({mate: other})]]);
  const {c, board, rewards} = game('ru', data);
  const {start, path} = c.route;
  c.light.click();
  c.light.click();
  assert.deepEqual(c.trail, [start]);
  assert.equal(board.cells.get(path[1]).dataset.skHint, '1');
  c.play(path[1]);
  assert.equal(board.cells.get(path[1]).dataset.skHint, undefined);
  c.light.click();
  assert.equal(board.cells.get(path[2]).dataset.skHint, '1');
  c.back.click();
  assert.deepEqual(c.trail, [start]);
  assert.equal(c.usedHint, true);
  finish(c);
  assert.deepEqual(rewards, [2]);
  c.reset.click();
  assert.equal(c.usedHint, false);
  assert.deepEqual(c.route.path, path);
  finish(c);
  assert.deepEqual(rewards, [2]);
  c.next.click();
  assert.equal(c.level, 2);
  finish(c);
  assert.deepEqual(rewards, [2, 5]);
  c.destroy();
  const saved = JSON.parse(data.get('simba-arcade'));
  assert.deepEqual(saved.mate, other);
  assert.equal(saved.stars.best, 2);
  assert.equal(saved.stars.runs, 3);
  const fresh = game('he', data);
  assert.equal(fresh.c.level, 3);
  fresh.c.open(2);
  finish(fresh.c);
  assert.deepEqual(fresh.rewards, []);
  fresh.c.destroy();
});

test('both daily resume buttons restore the interrupted campaign, including hints', () => {
  const {c, panel, rewards, data} = game();
  c.play(c.route.path[1]);
  c.hint();
  const progress = c.trail.slice();
  const daily = () => panel.children[1].children[0].click();
  daily();
  assert.equal(c.day, date);
  const dailyPath = c.route.path.slice();
  c.play(dailyPath[1]);
  c.reset.click();
  assert.deepEqual(c.route.path, dailyPath);
  assert.deepEqual(c.trail, dailyPath.slice(0, 1));
  finish(c);
  assert.equal(JSON.parse(data.get('simba-arcade')).stars.day, date);
  assert.equal(c.best, 0);
  c.next.click();
  assert.equal(c.day, '');
  assert.deepEqual(c.trail, progress);
  assert.equal(c.usedHint, true);
  daily();
  assert.deepEqual(c.route.path, dailyPath);
  finish(c);
  assert.deepEqual(rewards, [5]);
  daily();
  assert.deepEqual(c.trail, progress);
  assert.equal(c.usedHint, true);
  finish(c);
  assert.deepEqual(rewards, [5, 2]);
  assert.equal(JSON.parse(data.get('simba-arcade')).stars.day, date);
  c.destroy();
  const fresh = game('en', data);
  fresh.c.dailyButton.click();
  assert.equal(fresh.c.day, date);
  assert.deepEqual(fresh.c.route.path, dailyPath);
  finish(fresh.c);
  assert.deepEqual(fresh.rewards, []);
  fresh.c.destroy();
});

test('all twelve stages, including six-star puzzles, can be finished without hints', () => {
  const {c, rewards} = game('fr', new Map([['simba-arcade', 'corrupted']]));
  for (let level = 1; level <= 12; level++) {
    assert.equal(c.level, level);
    assert.equal(c.left.textContent, String(c.route.budget));
    finish(c);
    assert.equal(c.remaining.length, 0);
    assert.equal(c.left.textContent, '0');
    assert.equal(c.sky.dataset.state, 'won');
    assert.equal(c.next.hidden, false);
    c.next.click();
  }
  assert.deepEqual(rewards, Array(12).fill(5));
  c.destroy();
});

test('campaign progress preserves a newer daily solve in another window and survives a merge', async () => {
  const {merge} = await import('../src/transfer.js');
  const data = new Map(), a = game('en', data), b = game('fr', data);
  b.c.toggle(); finish(b.c); finish(a.c);
  const record = JSON.parse(data.get('simba-arcade'));
  assert.equal(record.stars.day, date);
  const older = {stars: {best: 2, n: 3, runs: 1, day: '2026-12-10'}};
  for (const pair of [[record, older], [older, record]]) {
    const combined = merge(...pair.map(v => ({'simba-arcade':v})))['simba-arcade'].stars;
    assert.equal(combined.day, date);
    assert.equal(combined.best, 2);
  }
});
