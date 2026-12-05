// "Living" Simba: on the beginner and club levels Simba chooses moves the way people of a given rating do,
// with a model fitted to real rapid games (Lichess database, CC0) by scripts/human-fit.mjs.
// A person, for one move: sometimes sees a mate in one at once; thinks it through k plies deep (1: only what
// the move takes; 2: also the reply; 3: one more); notices every capture and check but only some of the quiet
// moves (focus) and some of the captures (cap); and judges each move with some error (sigma, in centipawns).
export const BUCKETS = [30, 100, 300];
const pick = (rng, w1, w3) => { const u = rng(); return u < w1 ? 1 : u < w1 + w3 ? 3 : 2; };
const gauss = rng => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng());
// index of the move a person with parameters p chooses; score(k) gives every move's score seen k plies deep
// (mates: the moves that mate at once; a person who misses the mate does not play those moves either)
// (seen, when given, collects [value, index] of every move the person weighed: Simba's "thoughts" on the board)
export function humanChoice(n, score, caps, checks, mates, p, rng = Math.random, seen = null) {
  if (mates.length && rng() < p.mate) { seen?.push([1e9, mates[0]]); return mates[0]; }
  if (p.careless && rng() < p.careless) {
    // below the ratings in the data (a very young beginner): now and then a move made almost without looking,
    // only its immediate gain counted, as the old beginner level played every move
    const s1 = score(1); let best = -1, bestV = -Infinity;
    for (let i = 0; i < n; i++) { if (mates.includes(i) && n > mates.length) continue; const v = s1[i] + (rng() * 2 - 1) * 260; seen?.push([v, i]); if (v > bestV) { bestV = v; best = i; } }
    return best;
  }
  const k = pick(rng, p.w1, p.w3), sk = score(k);
  let best = -1, bestV = -Infinity;
  for (let i = 0; i < n; i++) {
    if (mates.includes(i) && n > mates.length) continue;
    if (!checks[i] && rng() > (caps[i] ? p.cap : p.focus)) continue;
    const v = sk[i] + gauss(rng) * p.sigma;
    seen?.push([v, i]);
    if (v > bestV) { bestV = v; best = i; }
  }
  return best >= 0 ? best : Math.floor(rng() * n);
}
// statistics of the choices on scored positions: share of moves in each loss bucket, average loss, how often a
// mate in one is played, how often a capture is played. p = null: the moves the people actually played.
export function simulate(rows, p, reps = 1, seed = 7) {
  let x = seed; const rng = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 1e9) / 1e9; };
  const b = [0, 0, 0, 0]; let total = 0, loss = 0, mateSeen = 0, mateOn = 0, caps = 0, punishOn = 0, punished = 0;
  for (const r of rows) {
    const ref = r.s[3], top = Math.max(...ref), mates = r.m1 || [];
    // a "free" capture: the best move takes something and is clearly better than any quiet move
    const quiet = Math.max(-1e9, ...ref.filter((v, j) => !r.caps[j])), free = !mates.length && r.caps[ref.indexOf(top)] && top - quiet >= 200;
    for (let t = 0; t < (p ? reps : 1); t++) {
      const i = p ? humanChoice(ref.length, k => r.s[k - 1], r.caps, r.checks, mates, p, rng) : r.played;
      const l = Math.max(0, Math.min(1000, top - ref[i]));
      b[l < BUCKETS[0] ? 0 : l < BUCKETS[1] ? 1 : l < BUCKETS[2] ? 2 : 3]++;
      total++; loss += l; caps += r.caps[i];
      if (mates.length) { mateOn++; if (mates.includes(i)) mateSeen++; }
      if (free) { punishOn++; if (l < 100) punished++; }
    }
  }
  const f = v => +(v / total).toFixed(3);
  return {buckets: b.map(f), acpl: Math.round(loss / total), mate: mateOn ? +(mateSeen / mateOn).toFixed(2) : null, captures: f(caps),
    punish: punishOn ? +(punished / punishOn).toFixed(3) : null, n: total, mates: mateOn, free: punishOn};
}
export function loss(sim, human) {
  let l = sim.buckets.reduce((a, v, i) => a + (v - human.buckets[i]) ** 2, 0);
  l += 0.05 * ((sim.acpl - human.acpl) / Math.max(1, human.acpl)) ** 2 + 0.5 * (sim.captures - human.captures) ** 2;
  if (human.punish !== null && sim.punish !== null) l += 0.5 * (sim.punish - human.punish) ** 2;
  return l;
}
export const GRID = [];
for (const w1 of [0, .15, .3, .5, .7]) for (const w3 of [0, .2, .4, .6]) if (w1 + w3 <= 1)
  for (const sigma of [0, 25, 50, 80, 120, 180, 260]) for (const focus of [.3, .45, .6, .75, .9, 1])
    GRID.push({w1, w3, sigma, focus});

// The fitted model (scripts/human-fit.mjs joint): every parameter changes linearly with t = (rating - 1200) / 400,
// fitted on 15,000 positions from 3,500 rated rapid games (Lichess, November 2026, players 700-1700).
// The chance to see a mate in one is measured on every move of the same games (2,337 positions with a mate in one).
// Below 800 and above 1600 the lines are extended; the levels use 450-1700, and below 700 careless moves are mixed in.
export const THETA = {"w1": [0.152, -0.081], "w3": [0.494, -0.253], "sigma": [58, -17.25], "focus": [0.91, 0.12], "cap": [0.85, 0.051]};
export const MATE_LINE = [.622, .116];
const LIM = {w1: [0, 1], w3: [0, 1], sigma: [0, 400], focus: [.15, 1], cap: [.3, 1]};
export function params(rating) {
  const t = (rating - 1200) / 400, p = {};
  for (const k of Object.keys(LIM)) p[k] = Math.max(LIM[k][0], Math.min(LIM[k][1], THETA[k][0] + THETA[k][1] * t));
  if (p.w1 + p.w3 > 1) { const z = p.w1 + p.w3; p.w1 /= z; p.w3 /= z; }
  p.mate = Math.max(.2, Math.min(.97, MATE_LINE[0] + MATE_LINE[1] * t));
  // no data below 700: there a share of moves (up to half at 450) is made carelessly, as by a very young beginner
  p.careless = Math.max(0, Math.min(.5, (700 - rating) / 500));
  return p;
}
