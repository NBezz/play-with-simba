// node test/feel193.mjs
import assert from 'node:assert/strict';
import {Chess} from 'chess.js';
import {feeling} from '../src/feat/feel193.js';

class Match extends Chess {
  // The companion may ask about the result and current attacks only.
  history() { throw Error('history replay'); }
  moves() { throw Error('move search'); }
  move(san) {
    assert.equal(this.isGameOver(), false);
    const m = super.move(san, {strict:true});
    assert.equal(m.san, san);
    return Object.freeze(m);
  }
  undo() { throw Error('rewind'); }
}

const sample = '6k1/pp1q1p1p/6p1/3N4/2P5/5P2/PP4PP/6K1 w - - 0 1';
const cases = [
  // A normal start, a check without a second target, and a trade.
  [undefined, 'e4', 'calm', 'calm'],
  [undefined, 'e4 f6 Qh5+', 'spark', 'focus'],
  [undefined, 'e4 d5 exd5', 'focus', 'focus'],
  [undefined, 'e4 d5 exd5 Qxd5', 'spark', 'focus'],
  [undefined, 'e4 e5 Nf3 Nc6 Bc4 Bc5 O-O', 'spark', 'focus'],
  ['5k2/8/8/8/8/8/8/4K2R w K - 0 1', 'O-O+', 'spark', 'focus'],
  ['4k3/8/8/8/3Pp3/8/8/4K3 b - d3 0 12', 'exd3', 'spark', 'focus'],
  // Direct fork, a double check, and two discovered checks including en passant.
  [sample, 'Nf6+', 'cheer', 'focus'],
  ['4k3/8/8/1p6/8/8/4B3/K3R3 w - - 0 1', 'Bxb5+', 'cheer', 'focus'],
  ['4k3/8/8/8/8/8/4B3/K3R3 w - - 0 1', 'Bc4+', 'cheer', 'focus'],
  ['8/8/8/R2pP2k/8/8/8/7K w - d6 0 1', 'exd6+', 'cheer', 'focus'],
  // Either side can be the player. Forks need two meaningful targets.
  ['8/3n4/8/8/2Q3R1/8/8/4k2K b - - 0 1', 'Ne5', 'cheer', 'calm'],
  ['7k/8/8/2r3r1/8/8/3N4/4K3 w - - 0 1', 'Ne4', 'cheer', 'calm'],
  ['7k/8/8/2b1n3/8/2PP4/8/K7 w - - 0 1', 'd4', 'cheer', 'calm'],
  ['7k/8/1p3p2/2b3b1/8/8/3N4/4K3 w - - 0 1', 'Ne4', 'calm', 'calm'],
  ['7k/8/8/2r3r1/4N3/8/8/4K3 w - - 0 1', 'Kd2', 'calm', 'calm'],
  // A loose knight, a knight pinned to its king on a file or a diagonal,
  // and a second shield on e2 which makes both captures legal again.
  ['7k/8/8/2rp2r1/8/8/3N4/4K3 w - - 0 1', 'Ne4', 'calm', 'calm'],
  ['4r2k/8/8/2r3r1/8/3B4/3N4/4K3 w - - 0 1', 'Ne4', 'calm', 'calm'],
  ['6kb/8/8/1r1r4/8/8/4N3/K3B3 w - - 0 1', 'Nc3', 'calm', 'calm'],
  ['4r2k/8/8/2r3r1/8/3B4/3NR3/4K3 w - - 0 1', 'Ne4', 'cheer', 'calm'],
  // Promotions including underpromotion, an immediate draw, and stalemate by capture.
  ['4k3/8/8/8/8/8/2p5/R3K3 b Q - 0 12', 'c1=Q+', 'cheer', 'kind'],
  ['7k/8/4b3/8/8/8/p7/4K3 b - - 0 17', 'a1=N', 'cheer', 'kind'],
  ['7k/8/8/8/8/8/p7/4K3 b - - 0 17', 'a1=N', 'kind', 'kind'],
  ['7k/4Qr2/6K1/8/8/8/8/8 w - - 0 1', 'Qxf7', 'kind', 'kind'],
  ['7k/8/8/8/8/8/8/KR6 w - - 99 1', 'Rb8+', 'kind', 'kind'],
  [undefined, 'Nf3 Nf6 Ng1 Ng8 Nf3 Nf6 Ng1 Ng8', 'kind', 'kind'],
  [undefined, 'f3 e5 g4 Qh4#', 'mate', 'kind'],
  ['7k/5K2/6Q1/8/8/8/8/8 w - - 99 1', 'Qg7#', 'mate', 'kind']
];
for (const [fen,line,player,opponent] of cases) {
  const game = new Match(fen);
  const other = game.turn() === 'w' ? 'b' : 'w';
  assert.equal(game.isAttacked(game.findPiece({type:'k',color:other})[0],game.turn()),false);
  const move = line.split(' ').map(m=>game.move(m)).at(-1);
  const before = [game.fen(),game.hash(),game.isThreefoldRepetition()];
  assert.equal(feeling(game, move, true),player,line);
  assert.equal(feeling(game, move, false),opponent,line);
  assert.deepEqual([game.fen(),game.hash(),game.isThreefoldRepetition()],before);
}

const fork = new Match(sample);
const first = fork.move('Nf6+'), reply = fork.move('Kh8'), win = fork.move('Nxd7');
assert.equal(feeling(fork, win, true), 'spark');
assert.equal(feeling(fork, win, true, [first, reply]), 'cheer');
assert.equal(feeling(fork, win, false, [first, reply]), 'kind');
const branch = new Match(sample);
branch.move('Nf6+');
const otherReply = branch.move('Kf8');
assert.equal(feeling(fork, win, true, [first, otherReply]), 'spark');
assert.equal(feeling(fork, first, true), 'calm');
assert.equal(feeling(fork, null, true), 'calm');

// Play a fixed opening and a deterministic continuation. Measure query count
// and verify state without imposing a device-specific frame-rate threshold.
const opening = 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Nb8 d4 Nbd7'.split(' ');
const match = new Match(), ref = new Chess(), seen = [];
let maxQueries=0, queries=0;
for (const key of ['board','attackers','isAttacked','fen','findPiece','isDraw']) {
  const read = match[key].bind(match);
  match[key] = (...args) => { queries++; return read(...args); };
}
for (let i=0; i<50; i++) {
  const choices = ref.moves();
  const m = ref.move(opening[i] || choices[(i*17+i*i)%choices.length]);
  const actual = match.move(m.san);
  queries=0;
  const mood = feeling(match,actual,i%2===0,seen.slice(-2));
  maxQueries = Math.max(maxQueries,queries);
  assert.ok(['calm','kind','spark','cheer','focus','mate'].includes(mood));
  if (i%2) assert.ok(['calm','kind','focus'].includes(mood));
  assert.equal(match.fen(),ref.fen());
  assert.equal(match.hash(),ref.hash());
  seen.push(actual);
}
assert.ok(maxQueries<=25);
console.log('PASS',cases.length,'positions for both seats, linked fork, stale reply, 50 plies without replay, peak public queries',maxQueries);
