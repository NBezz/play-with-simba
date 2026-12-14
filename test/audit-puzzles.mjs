// Run from the game root with installed dependencies: node test/audit-puzzles.mjs
// Exercise the actual Sharp Eye selector once for each distinct source position.
// A single-position pool and a high score remove randomness and the early piece cap.
// The number flagged is a count of candidate positions, not a player error rate.
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const root = process.cwd();
const { Chess } = createRequire(join(root, 'package.json'))('chess.js');
const load = name => import(pathToFileURL(join(root, 'src', name)));
const { PUZ, THEMES } = await load('theme-puzzles.js');
const { default: arcade } = await load('feat/arcade.js');
const uciMove = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const { ArcadeController } = arcade({ Chess, board: { set() {} }, uciMove });
const tests = new Set(['hangingPiece','fork','capturingDefender'].flatMap(k => THEMES[k]));
let eligible = 0, ok = 0, errors = 0, plies = 0;
const flags = [];
for (const i of tests) {
  const row = PUZ[i];
  const trial = Object.assign(Object.create(ArcadeController.prototype), {
    pool: { eye: [row] }, right: 64, end() {}, eyeHead() {}
  });
  trial.nextEye();
  if (!trial.targets?.size) continue;
  eligible++;
  const c = trial.chess;
  const moves = c.moves({verbose:true});
  // The drill also asks about the mover's own loose pieces. Only opposing
  // pieces can be compared to the legal captures on this particular turn.
  for (const sq of trial.targets) {
    if (c.get(sq).color === c.turn() || moves.some(m => m.to === sq)) continue;
    flags.push({ id: row[0], fen: c.fen(), target: sq, attackers: c.attackers(sq, c.turn()), inCheck: c.inCheck() });
    break;
  }
}
console.log(JSON.stringify({ distinctCandidates: tests.size, eligible, flagged: flags.length,
  flaggedWhileInCheck: flags.filter(x => x.inCheck).length }));
for (const entry of flags) console.log(JSON.stringify(entry));
for (const [id, fen, seq] of PUZ) {
  try {
    const c = new Chess(fen);
    for (const u of seq.split(' ')) { c.move(uciMove(u)); plies++; }
    ok++;
  } catch(e) {
    errors++;
    console.log('FAILED sequence', id, e.message);
  }
}
console.log(JSON.stringify({ validSequences: ok, invalidSequences: errors, plies }));
process.exitCode = errors || flags.length || !eligible ? 1 : 0;
