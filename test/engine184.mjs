// node test/engine184.mjs [path-to-an-older-engine.js relative to this test]
// Deterministic work counts, no elapsed-time assertions or network access.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Chess} from 'chess.js';
import * as current from '../src/engine.js';

const {Position, Searcher} = current;
const previous = process.argv[2] ? await import(new URL(process.argv[2], import.meta.url)) : null;
const mates = [
  ['6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 99 51', 'a1a8'],
  ['r5k1/5ppp/8/8/8/8/5PPP/6K1 b - - 99 51', 'a8a1'],
  ['7k/8/5K2/8/8/8/8/6Q1 w - - 99 51', 'g1g7']
];
function countMates(engine) {
  const s = new engine.Searcher();
  let found = 0;
  for (const [fen, move] of mates) {
    const p = new engine.Position(fen);
    s.prepare(p);
    const score = s.search(p, 1, -30000, 30000, 0);
    if (score === 29999) found++;
    if (engine !== current) continue;
    const r = s.choose(fen, 'hint');
    assert.equal(r.move, move);
    assert.equal(r.score, 29999);
    const c = new Chess(fen);
    c.move({from: move.slice(0, 2), to: move.slice(2)});
    assert.equal(c.isCheckmate(), true);
    assert.equal(c.fen().split(' ')[4], '100');
  }
  return found;
}
const solved = countMates(current);
assert.equal(solved, mates.length);
console.log('Mate at halfmove 100, fixed depth 1:', previous ? countMates(previous) + ' ->' : '', solved, 'of', mates.length);

const s = new Searcher();
for (const [fen, check, reply] of [
  ['7k/8/8/8/8/8/8/5K1R b - - 100 51', true, true], // check, can escape
  ['7k/5K2/6Q1/8/8/8/8/8 b - - 100 51', false, false], // stalemate
  ['7k/8/8/8/8/8/8/5KR1 b - - 100 51', false, true] // ordinary draw
]) {
  const p = new Position(fen);
  assert.equal(p.inCheck(), check);
  assert.equal(p.hasLegalMove(), reply);
  s.prepare(p);
  assert.ok(s.search(p, 1, -30000, 30000, 1) === 0);
}

const fens = readFileSync(new URL('./fixtures/human-positions.jsonl', import.meta.url), 'utf8')
  .trim().split('\n').map(line => JSON.parse(line).fen);
const extra = [
  ...mates.map(([fen]) => fen),
  'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1',
  '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 10',
  '7k/P7/8/8/8/8/8/7K w - - 0 39'
];
function verifyReplies(fen) {
  const p = new Position(fen);
  for (const m of p.legalMoves()) {
    assert.ok(p.make(m));
    const before = JSON.stringify(p);
    assert.equal(p.hasLegalMove(), p.legalMoves().length > 0);
    assert.equal(JSON.stringify(p), before, 'reply check changed state: ' + fen + ' ' + Position.uci(m));
    p.unmake();
  }
}
for (const fen of [...fens, ...extra]) verifyReplies(fen);
console.log('Reply checks preserve state after each legal move in', fens.length + extra.length, 'positions');

// Count only the attempts to find a reply, excluding the root moves. Without
// a second checkout, use the old exhaustive check as the control.
function probe(engine, full) {
  let attempts = 0;
  class Counted extends engine.Position {
    make(m) { if (this.stack.length === 1) attempts++; return super.make(m); }
    hasLegalMove() { return full ? this.legalMoves().length > 0 : super.hasLegalMove(); }
  }
  const searcher = new engine.Searcher();
  const scores = fens.map(fen => {
    const p = new Counted(fen);
    searcher.prepare(p);
    return searcher.rootScores(p, p.legalMoves(), 1);
  });
  return {scores, attempts};
}
const before = probe(previous || current, true), after = probe(current, false);
assert.deepEqual(after.scores, before.scores);
assert.ok(after.attempts < before.attempts);
console.log('Same', after.scores.flat().length, 'root scores, reply attempts:', before.attempts, '->', after.attempts);

if (previous) {
  function choices(engine) {
    let x = 184;
    const rng = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; };
    const bot = new engine.Searcher();
    bot.noBook = true;
    bot.timeScale = Infinity;
    return fens.flatMap(fen => ['novice', 'club'].map(level => bot.choose(fen, level, [], rng)));
  }
  assert.deepEqual(choices(current), choices(previous));
  console.log('Same seeded novice/club decisions:', 2 * fens.length);
}
