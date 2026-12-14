// Knight routes on a standard chessboard. Numeric IDs stay inside the solver.
const squares = Array.from({length: 64}, (_, i) => 'abcdefgh'[i % 8] + (1 + (i >> 3)));
const index = new Map(squares.map((s, i) => [s, i]));
const moves = squares.map((_, a) => {
  const result = [];
  for (let b = 0; b < 64; b++) {
    if (Math.abs(a % 8 - b % 8) * Math.abs((a >> 3) - (b >> 3)) === 2) result.push(b);
  }
  return result;
});

export function jumps(square, blocked = []) {
  const id = index.get(square);
  if (id === undefined || blocked.includes(square)) return [];
  return moves[id].map(i => squares[i]).filter(s => !blocked.includes(s));
}

// A state is (remaining stars, square). Visiting the same square after a pickup
// is a different state, so even a route that must double back is found by BFS.
export function solve(square, remainingStars, blocked = []) {
  const start = index.get(square);
  if (start === undefined || blocked.includes(square)) return null;
  const stars = [...new Set(remainingStars)].filter(s => s !== square);
  if (stars.some(s => !index.has(s) || blocked.includes(s))) return null;
  if (!stars.length) return [square];
  // Six stars in the game = at most 4096 states. Guard against accidental
  // exponential allocation if this function is called with untrusted input.
  if (stars.length > 12) throw new RangeError('Too many stars');
  const bits = new Int32Array(64);
  stars.forEach((star, i) => { bits[index.get(star)] = 64 << i; });
  for (const s of blocked) if (index.has(s)) bits[index.get(s)] = -1;

  const size = 64 << stars.length;
  const parent = new Int32Array(size).fill(-1);
  const queue = new Int32Array(size);
  const origin = size - 64 + start;
  parent[origin] = origin;
  queue[0] = origin;
  let tail = 1;
  for (let head = 0; head < tail; head++) {
    const state = queue[head];
    if (state < 64) {
      const path = [];
      for (let p = state; p !== origin; p = parent[p]) path.push(squares[p & 63]);
      path.push(square);
      return path.reverse();
    }
    for (const dest of moves[state & 63]) {
      if (bits[dest] === -1) continue;
      const next = (state & ~63 & ~bits[dest]) | dest;
      if (parent[next] !== -1) continue;
      parent[next] = state;
      queue[tail++] = next;
    }
  }
  return null;
}

// A stage's example (start, stars) also guarantees a puzzle of exactly the
// requested length even if no random draw qualifies before the attempt limit.
// The first three stages start with a pickup. Each new trio adds one star.
const examples = [
  'b1 c3 d5 f6', 'e7 c3 d5 f6', 'c3 h5 a2 c1',
  'a1 a5 c1 e3 c2', 'c2 b5 g5 b3 a1', 'd1 a6 d7 g5 f2',
  'b1 e5 f4 e6 g1 d8', 'a1 e5 f4 e6 g1 d8', 'c1 f2 c5 f8 d8 a8',
  'h1 g7 g5 h3 d5 g1 c5', 'b1 d6 d5 d8 a1 a4 e3', 'g1 d6 d5 d8 a1 a4 e3'
];
const opening = [3, 2, 1, 2, 1, 0, 1, 0, 0, 0, 0, 0];

// FNV-1a seed followed by xorshift32. No clock, locale or global random state.
function makeDraw(key) {
  let x = 2166136261;
  for (let i = 0; i < key.length; i++) x = Math.imul(x ^ key.charCodeAt(i), 16777619);
  if (x === 0) x = 1;
  return max => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return (x >>> 0) % max;
  };
}

function shuffled(draw) {
  const cells = squares.slice();
  for (let i = cells.length - 1; i > 0; i--) {
    const j = draw(i + 1);
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  return cells;
}

export function routeFor(seed, level) {
  if (!Number.isSafeInteger(level) || level < 1) throw new RangeError('Invalid level');
  // After level twelve, cycle the three expert budgets on new boards.
  const stage = level <= 12 ? level : 10 + (level - 10) % 3;
  const budget = stage + 2;
  const count = 3 + Math.floor((stage - 1) / 3);
  const draw = makeDraw(seed + ':' + level);
  for (let attempt = 0; attempt < 32; attempt++) {
    const cells = shuffled(draw);
    const start = cells.pop();
    const stars = [];
    // Bias early boards toward a visible first move, then an unambiguous chain
    // on the tutorial board. Later boards can begin on an empty square.
    const chain = opening[stage - 1];
    for (let i = 0; i < chain; i++) {
      const options = jumps(i ? stars[i - 1] : start).filter(s => cells.includes(s));
      if (!options.length) break;
      const next = options[draw(options.length)];
      cells.splice(cells.indexOf(next), 1);
      stars.push(next);
    }
    if (stars.length !== chain) continue;
    while (stars.length < count) stars.push(cells.pop());
    if (stage === 1 && jumps(start).filter(s => stars.includes(s)).length !== 1) continue;
    const blocked = cells.slice(0, stage - 1);
    stars.sort();
    const path = solve(start, stars, blocked);
    if (path?.length !== budget + 1 || (stage <= 3 && !stars.includes(path[1]))) continue;
    return {start, stars, blocked, budget, path};
  }

  // Removing edges outside an optimal path cannot shorten or destroy it.
  const [start, ...stars] = examples[stage - 1].split(' ');
  stars.sort();
  const path = solve(start, stars);
  const blocked = shuffled(draw).filter(s => !path.includes(s)).slice(0, stage - 1);
  return {start, stars, blocked, budget, path};
}
