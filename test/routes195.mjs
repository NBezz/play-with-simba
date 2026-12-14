// node test/routes195.mjs
import assert from 'node:assert/strict';
import {missions, moves195, plan195, valid195} from '../src/feat/routes195.js';

// Independent oracle. Build the knight graph from squared distance. Stop a
// leg at any uncollected star, then try every permitted order of pickups.
// Only shortest legs can form a shortest journey for that pickup order.
const cells = Array.from('abcdefgh', f => Array.from('12345678', r => f + r)).flat();
const graph = new Map(cells.map(s => [s, cells.filter(t =>
  (s.charCodeAt(0) - t.charCodeAt(0)) ** 2 + (s[1] - t[1]) ** 2 === 5)]));
function oracle(r) {
  const memo = new Map();
  const legal = (s, left) => left.length ? graph.get(s).filter(t =>
    !r.blocked.includes(t) &&
    (!left.includes(r.first) || !left.includes(t) || t === r.first) &&
    (t !== r.last || left.length === 1)) : [];
  function visit(s, left) {
    if (!left.length) return {cost:0, paths:() => [[s]]};
    const key = s + left.join('');
    if (memo.has(key)) return memo.get(key);
    const costs = new Map([[s,0]]), parents = new Map(), queue = [s];
    for (const here of queue) {
      for (const to of legal(here, left)) {
        const d = costs.get(here) + 1;
        if (!costs.has(to)) {
          costs.set(to, d);
          parents.set(to, []);
          if (!left.includes(to)) queue.push(to);
        }
        if (costs.get(to) === d) parents.get(to).push(here);
      }
    }
    function legs(t) {
      if (t === s) return [[s]];
      return parents.get(t).flatMap(p => legs(p).map(line => [...line, t]));
    }
    const options = left.filter(t => costs.has(t)).map(t => {
      const tail = visit(t, left.filter(u => u !== t));
      return {t, tail, cost:costs.get(t) + tail.cost};
    });
    const min = Math.min(...options.map(o => o.cost));
    const answer = {
      cost:min,
      paths:() => options.filter(o => o.cost === min).flatMap(({t, tail}) =>
        legs(t).flatMap(leg => tail.paths().map(path => [...leg, ...path.slice(1)])))
    };
    memo.set(key, answer);
    return answer;
  }
  return trail => {
    const s = trail.at(-1), left = r.stars.filter(t => !trail.includes(t));
    return {...visit(s, left), moves:legal(s, left)};
  };
}

assert.equal(missions.length, 12);
const counts = [], orders = [], layouts = new Set();
let checks = 0, detours = 0, blocked = 0, head = 0, tail = 0, loops = 0;
for (const [id, r] of missions.entries()) {
  const tag = 'Expedition ' + (id + 1);
  const all = [r.start, ...r.stars, ...r.blocked];
  assert.equal(new Set(all).size, all.length, tag);
  assert.ok(all.every(s => graph.has(s)), tag);
  layouts.add(r.start + r.stars.slice().sort().join('') + r.blocked.slice().sort().join(''));
  assert.equal(r.first, id < 3 || id >= 6 ? r.stars[0] : '', tag);
  assert.equal(r.last, id >= 3 ? r.stars.at(-1) : '', tag);
  assert.equal(r.budget, id + 3, tag);
  const check = oracle(r), best = check([r.start]);
  assert.equal(best.cost, r.budget, tag);
  const paths = best.paths();
  const solutions = new Set(paths.map(p => p.join('')));
  assert.equal(solutions.size, paths.length, tag);
  assert.ok(solutions.has(r.path.join('')), tag);
  assert.deepEqual(plan195(r, [r.start]), r.path, tag);
  counts.push(paths.length);
  orders.push(new Set(paths.map(p => [...new Set(p.filter(s => r.stars.includes(s)))].join(''))).size);
  const tested = new Set();
  for (const p of paths) {
    if (new Set(p).size < p.length) loops++;
    for (let end = 1; end <= p.length; end++) {
      const trail = p.slice(0, end);
      if (tested.has(trail.join(''))) continue;
      tested.add(trail.join(''));
      checks++;
      assert.equal(valid195(r, trail), true, tag);
      const {moves} = check(trail);
      assert.deepEqual(moves195(r, trail).sort(), moves.slice().sort(), tag);
      const hint = plan195(r, trail);
      assert.equal(hint[0], trail.at(-1), tag);
      assert.ok(solutions.has([...trail.slice(0, -1), ...hint].join('')), tag);
      if (end === p.length) {
        assert.deepEqual(hint, [p.at(-1)], tag);
        assert.deepEqual(moves, [], tag);
      } else {
        assert.ok(moves.includes(p[end]) && moves.includes(hint[1]), tag);
      }
      for (const to of graph.get(trail.at(-1))) {
        const longer = [...trail, to];
        if (!moves.includes(to)) {
          assert.equal(valid195(r, longer), false, tag);
          assert.equal(plan195(r, longer), null, tag);
          assert.deepEqual(moves195(r, longer), [], tag);
          if (end < p.length) {
            if (r.blocked.includes(to)) blocked++;
            else if (to === r.last) tail++;
            else head++;
          }
        } else if (!paths.some(s => s.slice(0, longer.length).join('') === longer.join(''))) {
          // A legal diversion must remain playable, even at the last jump.
          const remaining = check(longer).cost;
          assert.ok(remaining + end > r.budget, tag);
          assert.equal(valid195(r, longer), true, tag);
          const other = plan195(r, longer);
          if (remaining === Infinity) assert.equal(other, null, tag);
          else {
            assert.equal(other.length - 1, remaining, tag);
            assert.equal(other[0], to, tag);
            const full = [...trail, ...other];
            assert.ok(valid195(r, full) && r.stars.every(s => full.includes(s)), tag);
          }
          detours++;
        }
      }
    }
  }
}
assert.deepEqual(counts, [2,2,6,10,8,4,12,12,8,10,2,48]);
assert.equal(layouts.size, missions.length);
assert.equal(orders.at(-1), 4);
assert.ok(blocked && head && tail && loops && detours);
const first = missions[0];
for (const invalid of [null, 0, '', [], 'b1c3', ['a1'], ['b1','b1'], ['b1','g9'],
  ['b1','h8','c3'], ['b1','c3',null], ['b1','c3','d5','f6','d5']]) {
  assert.equal(valid195(first, invalid), false);
  assert.equal(plan195(first, invalid), null);
  assert.deepEqual(moves195(first, invalid), []);
}
// The knight is trapped. Its only geometrical exits are the reef and the
// finish flag, unavailable until the first star has been recovered.
const trap = {start:'a1', stars:['d4','b3'], first:'d4', last:'b3', blocked:['c2']};
assert.equal(plan195(trap, ['a1']), null);
assert.deepEqual(moves195(trap, ['a1']), []);
assert.equal(valid195(trap, ['a1','b3']), false);
assert.equal(valid195(trap, ['a1','c2']), false);
console.log('PASS routes195: 12 missions, minimum jumps 3-14, ' +
  counts.reduce((n,v) => n + v, 0) + ' optimal routes, ' + checks + ' prefixes, ' +
  detours + ' detours, ' + loops + ' routes revisiting a square.');
console.log('Optimal routes per mission: ' + counts.join(', '));
console.log('Optimal pickup orders per mission: ' + orders.join(', '));
