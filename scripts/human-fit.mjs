// The human model behind Simba's beginner and club levels, fitted to real games (Lichess, CC0).
//   node scripts/human-fit.mjs sample games.jsonl > positions.jsonl     positions the players faced
//   node scripts/human-fit.mjs eval positions.jsonl <shard> <of> > scored-<shard>.jsonl
//   node scripts/human-fit.mjs fit scored-*.jsonl                       parameters per rating band
import {readFileSync} from 'node:fs';
import {Chess} from 'chess.js';
import {Searcher, Position} from '../src/engine.js';
import {simulate, loss, BUCKETS, GRID, params} from '../src/human.js';
const [cmd, ...args] = process.argv.slice(2);
const lines = f => readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
const BANDS = [800, 1000, 1200, 1400, 1600];
const bandOf = elo => BANDS.reduce((a, b) => (Math.abs(b - elo) < Math.abs(a - elo) ? b : a));

if (cmd === 'sample') {
  for (const g of lines(args[0])) {
    if (!g.moves) continue;
    const c = new Chess(), san = g.moves.split(' ');
    for (let ply = 0; ply < san.length && ply < 90; ply++) {
      if (ply >= 10 && (ply % 5) === (g.elo[0] % 5) && c.moves().length > 1) {
        const mover = c.turn() === 'w' ? g.elo[0] : g.elo[1];
        let mv; try { mv = new Chess(c.fen()).move(san[ply]); } catch { break; }
        console.log(JSON.stringify({fen: c.fen(), band: bandOf(mover), played: mv.from + mv.to + (mv.promotion || '')}));
      }
      try { c.move(san[ply]); } catch { break; }
    }
  }
} else if (cmd === 'eval') {
  const [file, shard, of] = [args[0], +args[1] || 0, +args[2] || 1];
  const s = new Searcher(); s.noBook = true;
  lines(file).forEach((p, i) => {
    if (i % of !== shard) return;
    const pos = new Position(p.fen), moves = pos.legalMoves(), uci = moves.map(m => Position.uci(m));
    const at = uci.indexOf(p.played);
    if (at < 0) return;
    const sc = [];
    for (const k of [1, 2, 3, 4]) { s.prepare(pos, performance.now() + 4000); sc.push(s.rootScores(pos, moves, k)); }
    const clip = x => Math.max(-2000, Math.min(2000, x));
    const m1 = sc[0].map((v, j) => (v > 29000 ? j : -1)).filter(j => j >= 0);
    console.log(JSON.stringify({band: p.band, played: at, uci, m1, caps: moves.map(m => (m >> 17) & 1), checks: moves.map(m => { pos.make(m); const c = pos.inCheck() ? 1 : 0; pos.unmake(); return c; }), s: sc.map(r => r.map(clip))}));
  });
} else if (cmd === 'current') {
  // how the old noise levels play the same positions: uniform noise over the scores k plies deep, mates always taken
  const data = args.flatMap(f => lines(f));
  let x = 3; const rng = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 1e9) / 1e9; };
  for (const [name, k, noise] of [['novice', 1, 260], ['club', 3, 35]]) {
    const rows = data.map(r => ({...r, played: (r.m1 && r.m1.length) ? r.m1[0] : r.s[k - 1].map((v, j) => [v + (rng() * 2 - 1) * noise, j]).sort((a, b) => b[0] - a[0])[0][1]}));
    console.log(name, JSON.stringify(simulate(rows, null)));
  }
} else if (cmd === 'joint') {
  // one smooth model for all ratings: every parameter changes linearly with t = (rating - 1200) / 400, and the
  // chance to see a mate in one comes from every move of every game (scripts: mate in one table in the README)
  const data = args.flatMap(f => lines(f));
  const bands = BANDS.map(b => { const rows = data.filter(d => d.band === b); return {b, rows, human: simulate(rows, null)}; });
  const MATE_A = .622, MATE_B = .116;
  const lim = {w1: [0, 1], w3: [0, 1], sigma: [0, 400], focus: [.15, 1], cap: [.3, 1]};
  const at = (th, b) => {
    const t = (b - 1200) / 400, p = {};
    for (const k of Object.keys(lim)) p[k] = Math.max(lim[k][0], Math.min(lim[k][1], th[k][0] + th[k][1] * t));
    if (p.w1 + p.w3 > 1) { const z = p.w1 + p.w3; p.w1 /= z; p.w3 /= z; }
    p.mate = Math.max(.2, Math.min(.97, MATE_A + MATE_B * t));
    return p;
  };
  const total = th => bands.reduce((a, {b, rows, human}) => a + loss(simulate(rows, at(th, b), 2), human), 0);
  let th = {w1: [.2, -.1], w3: [.2, 0], sigma: [70, -30], focus: [.75, 0], cap: [.9, .05]}, best = total(th);
  const steps = {w1: .08, w3: .08, sigma: 16, focus: .08, cap: .05};
  for (let round = 0; round < 24; round++) {
    let moved = false;
    for (const k of Object.keys(th)) for (const j of [0, 1]) for (const d of [1, -1]) {
      const tr = {...th, [k]: [...th[k]]}; tr[k][j] += d * steps[k] * (j ? .75 : 1);
      const l = total(tr); if (l < best) { best = l; th = tr; moved = true; }
    }
    if (!moved) for (const k in steps) steps[k] /= 2;
    console.error('round', round, best.toFixed(4), JSON.stringify(th));
  }
  const r = x => +x.toFixed(3);
  const out = {theta: Object.fromEntries(Object.entries(th).map(([k, v]) => [k, v.map(r)])), mate: [MATE_A, MATE_B], loss: r(best), bands: []};
  for (const {b, rows, human} of bands) { const p = at(th, b); out.bands.push({band: b, params: Object.fromEntries(Object.entries(p).map(([k, v]) => [k, r(v)])), human, fit: simulate(rows, p, 2)}); }
  console.log(JSON.stringify(out, null, 1));
} else if (cmd === 'fit') {
  const data = args.filter(a => !/^\d+$/.test(a)).flatMap(f => lines(f));
  const out = [];
  const only = args.find(a => /^\d+$/.test(a));
  for (const band of BANDS) {
    if (only && band !== +only) continue;
    const rows = data.filter(d => d.band === band);
    const human = simulate(rows, null), mate = human.mate ?? .8;
    const test = g => { const p = {...g, mate}; const sim = simulate(rows, p, 2); return {l: loss(sim, human), p, sim}; };
    let best = null;
    for (const g of GRID) { const t = test(g); if (!best || t.l < best.l) best = t; }
    for (let round = 0; round < 3; round++) {            // a finer look around the best point of the grid
      const b = best.p, step = [.05, .05, 10, .05].map(x => x / (round + 1));
      for (const dw1 of [-1, 0, 1]) for (const dw3 of [-1, 0, 1]) for (const ds of [-1, 0, 1]) for (const df of [-1, 0, 1]) {
        const g = {w1: b.w1 + dw1 * step[0], w3: b.w3 + dw3 * step[1], sigma: b.sigma + ds * step[2], focus: b.focus + df * step[3]};
        if (g.w1 < 0 || g.w3 < 0 || g.w1 + g.w3 > 1 || g.sigma < 0 || g.focus < .2 || g.focus > 1) continue;
        const t = test(g); if (t.l < best.l) best = t;
      }
    }
    const r = x => +x.toFixed(3);
    out.push({band, n: rows.length, human, fit: best.sim, params: Object.fromEntries(Object.entries(best.p).map(([k, v]) => [k, r(v)])), loss: r(best.l)});
  }
  console.log(JSON.stringify(out, null, 1));
}
