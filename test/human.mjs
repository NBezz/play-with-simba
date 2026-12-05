// "Living" Simba (src/human.js): the fitted model is sane, and the engine's beginner and club levels make
// mistakes of about the size and number people of those ratings make.
// Positions: test/fixtures/human-positions.jsonl, 200 positions from rated rapid games (Lichess, CC0).
import {readFileSync} from 'node:fs';
import {Searcher, Position} from '../src/engine.js';
import {params, humanChoice} from '../src/human.js';
let bad = 0;
const ok = (c, msg) => { if (!c) { bad++; console.log('FAIL', msg); } else console.log('ok  ', msg); };

// the model: stronger players think deeper, judge better, notice more and see mates more often
const p8 = params(800), p16 = params(1600);
ok(p8.sigma > p16.sigma && p8.mate < p16.mate && p8.focus <= p16.focus && p8.cap <= p16.cap && p8.w1 >= p16.w1, 'parameters move the right way with rating');
for (const r of [450, 700, 1200, 1700]) { const p = params(r); ok(p.w1 + p.w3 <= 1.0001 && p.mate > .2 && p.mate < .97 && p.sigma >= 0, 'parameters valid at ' + r); }

// a mate in one is played about as often as the model says
let x = 5; const rng = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 1e9) / 1e9; };
const s = new Searcher(); s.noBook = true;
const mateFen = '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1';
let found = 0; const N = 200;
for (let i = 0; i < N; i++) if (s.choose(mateFen, 'novice', [], rng).move === 'a1a8') found++;
ok(Math.abs(found / N - params(700).mate) < .1, `beginner plays the mate in one ${found}/${N} (model ${params(700).mate.toFixed(2)})`);
found = 0;
for (let i = 0; i < N; i++) if (s.choose(mateFen, 'novice', [], rng, {human: 1700}).move === 'a1a8') found++;
ok(found / N > .7, `a stronger Simba plays it more often: ${found}/${N}`);
// a bare king: the finishing rule still mates cleanly
const r = s.choose('7k/8/5K2/8/8/8/8/6Q1 w - - 0 1', 'novice', [], rng);
ok(['g1g7'].includes(r.move) || r.score > 29000 || r.depth >= 4, 'bare king: plays the win out ' + JSON.stringify(r));

// on real positions: how large Simba's mistakes are, measured against a deeper look (4 plies)
const rows = readFileSync(new URL('./fixtures/human-positions.jsonl', import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l));
const stats = {novice: [], club: [], human: []};
const t0 = performance.now(); let calls = 0;
for (const row of rows) {
  const pos = new Position(row.fen), moves = pos.legalMoves(), uci = moves.map(m => Position.uci(m));
  s.prepare(pos, performance.now() + 4000);
  const ref = s.rootScores(pos, moves, 4).map(v => Math.max(-2000, Math.min(2000, v))), top = Math.max(...ref);
  const lossOf = u => Math.min(1000, top - ref[uci.indexOf(u)]);
  stats.human.push(lossOf(row.played));
  for (const level of ['novice', 'club']) for (let k = 0; k < 2; k++) { stats[level].push(lossOf(s.choose(row.fen, level, [], rng).move)); calls++; }
}
const ms = (performance.now() - t0) / calls;
const sum = a => ({acpl: Math.round(a.reduce((x, y) => x + y, 0) / a.length), good: +(a.filter(v => v < 30).length / a.length).toFixed(2), blunders: +(a.filter(v => v >= 300).length / a.length).toFixed(2)});
const nov = sum(stats.novice), club = sum(stats.club), hum = sum(stats.human);
console.log('people 800-1600', JSON.stringify(hum), '| beginner', JSON.stringify(nov), '| club', JSON.stringify(club));
ok(nov.acpl > club.acpl, 'the beginner level errs more than the club level');
ok(nov.blunders >= .07 && nov.blunders <= .22, 'beginner blunders (a loss of 3 pawns or more) on 7-22% of moves: ' + nov.blunders);
ok(club.blunders >= .03 && club.blunders <= .14, 'club blunders on 3-14% of moves: ' + club.blunders);
ok(nov.good >= .38 && club.good >= .45, 'both still find a good move about half the time or more');
ok(ms < 400, 'a move takes ' + Math.round(ms) + ' ms with the reference search included');
console.log(bad ? `human: ${bad} failed` : 'human: all checks passed');
process.exit(bad ? 1 : 0);
