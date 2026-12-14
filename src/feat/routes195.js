import {jumps} from './star-routes.js';

// The printed line is one optimal example, used for instant hints at the
// start. A move never needs to match that line. Saved games use these stable
// positions, so new missions should be appended rather than shuffled.
function mission(gates, targets, reefs, example) {
  const stars = targets.split(' '), path = example.split(' ');
  return {
    start:path[0], stars, blocked:reefs ? reefs.split(' ') : [],
    first:gates === 'last' ? '' : stars[0],
    last:gates === 'first' ? '' : stars.at(-1),
    budget:path.length - 1, path
  };
}

export const missions = [
  // Lighthouse
  mission('first', 'c3 f6', '', 'b1 c3 e4 f6'),
  mission('first', 'c3 e3 g4', 'f2', 'd1 c3 d1 e3 g4'),
  mission('first', 'e7 f6 c3', 'd3 e5', 'g8 e7 d5 c3 e4 f6'),
  // Sailboat
  mission('last', 'b6 e4 d5', 'c5 d3 g8', 'a8 b6 a4 c3 e4 c3 d5'),
  mission('last', 'd2 e5 f7 g4', 'c5 d3 e6 f1', 'h2 f3 d2 f3 e5 f7 e5 g4'),
  mission('last', 'b4 e2 g6 c8', 'd4 d5 e4 e5 f7', 'a6 b4 a2 c1 e2 f4 g6 e7 c8'),
  // Dolphin
  mission('both', 'c3 e7 g2 h5', 'd3 d7 e2 e5', 'a3 b1 c3 d5 e7 d5 e3 g2 f4 h5'),
  mission('both', 'g6 g3 e4 c7 a6', 'b7 c4 d2 d6 e5 f3 f5', 'g8 e7 g6 f4 e2 g3 e4 c3 b5 c7 a6'),
  mission('both', 'a3 c6 e7 f6 h3', 'c4 d3 d4 e3 e4 e6 f4', 'd2 b1 a3 c2 b4 c6 e7 d5 f6 g4 f2 h3'),
  // Pegasus
  mission('both', 'b3 g3 c7 f7 h8', 'c4 c5 d3 d6 e3 e6 f4 f5', 'd4 b3 d4 b5 c7 b5 c3 e2 g3 e4 g5 f7 h8'),
  mission('both', 'h6 f2 c1 b5 f5 a7', 'a1 b2 c3 d4 d5 e4 e5 f6 g7 h8', 'c8 d6 f7 h6 g4 f2 d3 c1 e2 g3 f5 d6 b5 a7'),
  mission('both', 'c3 a7 c6 f6 h7 f3', 'b4 b5 c4 d4 d5 e5 e6 f4 f5 g5', 'b1 c3 a4 b6 c8 a7 c6 e7 g6 f8 h7 f6 e4 d2 f3')
];

const cells = Array.from({length:64}, (_, i) => 'abcdefgh'[i % 8] + (1 + (i >> 3)));
const index = new Map(cells.map((s, i) => [s, i]));
const edges = cells.map(s => jumps(s).map(to => index.get(to)));

// A reef blocks landing. A knight can still jump over one. Empty squares are
// always available and earlier stars can be visited again after collection.
function allowed(bit, left, first, last) {
  return bit === 0 || (bit > 0 && (!(left & first) || bit === first) &&
    (bit !== last || left === last));
}

// Rebuild the inventory by replaying the actual trail, including any loops.
// A detour can exceed the budget. This layer validates jumps only, so a hint
// can distinguish a route that needs more moves from an invalid save.
function replay(route, trail) {
  if (!route || !Array.isArray(trail) || !trail.length || trail[0] !== route.start) return null;
  const {start, stars, blocked = [], first = '', last = ''} = route;
  let at = index.get(start);
  if (at === undefined || !Array.isArray(stars) || !stars.length || stars.length > 6 ||
      !Array.isArray(blocked) || blocked.length > 64 || (first && !stars.includes(first)) ||
      (last && !stars.includes(last))) return null;
  const bits = new Int8Array(64);
  for (const sq of blocked) {
    if (!index.has(sq)) return null;
    bits[index.get(sq)] = -1;
  }
  for (let i = 0; i < stars.length; i++) {
    const sq = index.get(stars[i]);
    if (sq === undefined || bits[sq]) return null;
    bits[sq] = 1 << i;
  }
  if (bits[at]) return null;
  const head = first ? bits[index.get(first)] : 0;
  const tail = last ? bits[index.get(last)] : 0;
  let left = (1 << stars.length) - 1;
  for (let i = 1; i < trail.length; i++) {
    const to = index.get(trail[i]);
    if (!left || !edges[at].includes(to) || !allowed(bits[to], left, head, tail)) return null;
    at = to;
    left &= ~bits[at];
  }
  return {at, bits, left, head, tail};
}

export function valid195(route, trail) {
  return !!replay(route, trail);
}

export function moves195(route, trail) {
  const state = replay(route, trail);
  if (!state?.left) return [];
  const {at, bits, left, head, tail} = state;
  return edges[at].filter(to => allowed(bits[to], left, head, tail)).map(to => cells[to]);
}

// A state holds six bits of remaining stars and six bits of location. Breadth
// first search visits each state once, with at most 4096 states per hint.
export function plan195(route, trail) {
  const state = replay(route, trail);
  if (!state) return null;
  const {at, bits, left, head, tail} = state;
  if (!left) return [cells[at]];
  const origin = (left << 6) | at;
  const size = (left + 1) << 6;
  const parent = new Int16Array(size).fill(-1);
  const queue = new Uint16Array(size);
  queue[0] = parent[origin] = origin;
  let end = 1;
  for (let i = 0; i < end; i++) {
    const node = queue[i], remaining = node >> 6;
    for (const to of edges[node & 63]) {
      if (!allowed(bits[to], remaining, head, tail)) continue;
      const next = ((remaining & ~bits[to]) << 6) | to;
      if (parent[next] !== -1) continue;
      parent[next] = node;
      if (next < 64) {
        const path = [cells[to]];
        for (let n = node; ; n = parent[n]) {
          path.push(cells[n & 63]);
          if (n === origin) return path.reverse();
        }
      }
      queue[end++] = next;
    }
  }
  return null;
}
