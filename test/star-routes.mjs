// Run with node test/star-routes.mjs. No DOM, storage or network needed.
import assert from 'node:assert/strict';
import {jumps, routeFor, solve} from '../src/feat/star-routes.js';

const board = Array.from('abcdefgh', f => Array.from('12345678', r => f + r)).flat();
const legal = new Map(board.map(a => [a, board.filter(b =>
  (a.charCodeAt(0) - b.charCodeAt(0)) ** 2 + (a[1] - b[1]) ** 2 === 5)]));
for (const s of board) assert.deepEqual(jumps(s).sort(), legal.get(s));
assert.deepEqual(jumps('a1', ['b3']), ['c2']);
assert.deepEqual(jumps('a1', ['a1']), []);
assert.deepEqual(jumps('a9'), []);
assert.deepEqual(solve('a1', []), ['a1']);
assert.deepEqual(solve('a1', ['b3', 'b3', 'a1']), ['a1', 'b3']);
assert.equal(solve('a1', ['d4'], ['b3', 'c2']), null);
assert.equal(solve('a1', ['h8'], ['h8']), null);
assert.equal(solve('h9', ['b3']), null);
assert.equal(solve('a1', ['b9']), null);
assert.throws(() => routeFor('a', 0), RangeError);
assert.throws(() => routeFor('a', 1.5), RangeError);

// Two dead ends: to reach the second star the knight has to revisit its origin.
const walls = board.filter(s => !['a1', 'b3', 'c2'].includes(s));
const returnTrip = solve('a1', ['c2', 'b3'], walls);
assert.equal(returnTrip.length, 4);
assert.equal(returnTrip[2], 'a1');
assert.deepEqual(returnTrip.filter(s => s !== 'a1').sort(), ['b3', 'c2']);

// Independent oracle: measure pairwise distances on the board, then compare
// every possible pickup order. No inventory states or solver moves are reused.
function optimum({start, stars, blocked}) {
  const points = [start, ...stars];
  const forbidden = new Set(blocked);
  const costs = points.map(from => {
    const dist = new Map([[from, 0]]);
    const queue = [from];
    for (const here of queue) {
      for (const next of legal.get(here)) {
        if (forbidden.has(next) || dist.has(next)) continue;
        dist.set(next, dist.get(here) + 1);
        queue.push(next);
      }
    }
    return points.map(to => dist.get(to) ?? Infinity);
  });
  let best = Infinity;
  const visited = [true];
  function visit(i, left, total) {
    if (total >= best) return;
    if (!left) { best = total; return; }
    for (let j = 1; j < points.length; j++) {
      if (visited[j]) continue;
      visited[j] = true;
      visit(j, left - 1, total + costs[i][j]);
      visited[j] = false;
    }
  }
  visit(0, stars.length, 0);
  return best;
}

const seeds = 256;
let tested = 0;
for (let level = 1; level <= 15; level++) {
  const stage = level > 12 ? level - 3 : level;
  const layouts = new Set();
  for (let i = 0; i < seeds; i++) {
    const seed = i ? 'Симба / סימבה ' + i : '';
    const route = routeFor(seed, level);
    const {start, stars, blocked, path, budget} = route;
    const label = JSON.stringify({seed, level, route});
    assert.deepEqual(routeFor(seed, level), route, label);
    const cells = [start, ...stars, ...blocked];
    assert.ok(cells.every(s => legal.has(s)), label);
    assert.equal(new Set(cells).size, cells.length, label);
    assert.equal(stars.length, Math.min(6, Math.ceil(level / 3) + 2), label);
    assert.equal(blocked.length, stage - 1, label);
    assert.equal(budget, stage + 2, label);
    assert.equal(budget, optimum(route), label);
    assert.equal(path[0], start, label);
    assert.equal(path.length, budget + 1, label);
    assert.deepEqual(solve(start, stars, blocked), path, label);
    if (level <= 3) assert.ok(stars.includes(path[1]), label);
    const left = new Set(stars);
    for (let k = 1; k <= budget; k++) {
      const prev = path[k - 1], next = path[k];
      assert.ok(legal.get(prev).includes(next) && !blocked.includes(next), label);
      if (level === 1) assert.deepEqual(legal.get(prev).filter(s => left.has(s)), [next], label);
      left.delete(next);
      assert.equal(left.size === 0, k === budget, label);
      if (i < 16) assert.equal(solve(next, [...left], blocked).length - 1, budget - k, label);
    }
    layouts.add(start + stars.join(''));
    tested++;
  }
  assert.ok(layouts.size >= seeds * 0.9, 'Insufficient variation at level ' + level);
}
assert.notDeepEqual(routeFor('same', 10), routeFor('same', 13));
assert.equal(routeFor('same', Number.MAX_SAFE_INTEGER).stars.length, 6);
console.log('PASS: 64 knight move sets, impossible and return routes, ' + tested +
  ' deterministic boards with independently verified shortest paths.');
