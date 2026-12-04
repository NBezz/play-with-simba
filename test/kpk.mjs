// Checks the king-and-pawn table: textbook positions, then random ones against Stockfish.
import {createRequire} from 'module';
import {kpkWins, Position} from '../src/engine.js';
const sq = n => (n.charCodeAt(0) - 97) + (n[1] - 1) * 8;
let t0 = Date.now(); kpkWins(true, true, sq('e1'), sq('e8'), sq('e2')); console.log('table built in', Date.now() - t0, 'ms');
const book = [ // strongWhite, whiteToMove, K, k, P, expected win
  ['key squares: Ke6 Pe5 vs Ke8, either side', true, true, 'e6', 'e8', 'e5', true], ['same, black to move', true, false, 'e6', 'e8', 'e5', true],
  ['opposition: Ke5 Pe4 vs Ke7, white to move', true, true, 'e5', 'e7', 'e4', false], ['opposition: black to move', true, false, 'e5', 'e7', 'e4', true],
  ['rook pawn, king in the corner', true, true, 'a6', 'a8', 'a5', false], ['rook pawn, defender on c8/c7', true, true, 'a7', 'c7', 'a6', false],
  ['square of the pawn: out of reach', true, true, 'a1', 'h8', 'b5', true], ['square of the pawn: black to move catches? b5 vs Kf5', true, false, 'a1', 'f6', 'b5', false],
  ['starting row: Ke1 Pe2 vs Ke8 white to move', true, true, 'e1', 'e8', 'e2', true], ['black pawn mirrored: Ke3(b) Pe4(b) vs Ke1, white to move', false, true, 'e3', 'e1', 'e4', true],
];
let bad = 0;
for (const [name, sw, wtm, K, k, P, want] of book) { const got = kpkWins(sw, wtm, sq(K), sq(k), sq(P)); if (got !== want) bad++; console.log(got === want ? 'ok  ' : 'FAIL', name, '→', got ? 'win' : 'draw'); }
// against Stockfish
const require = createRequire(import.meta.url);
let waiter = null; const buf = [];
const sf = require(process.env.SF || 'stockfish')('lite-single', l => { buf.push(l); pump(); });
function pump() { while (waiter && buf.length) { const l = buf.shift(); waiter.seen(l); if (waiter.re.test(l)) { const w = waiter; waiter = null; w.done(l); } } }
const until = (re, seen = () => {}) => new Promise(done => { waiter = {re, done, seen}; pump(); });
sf.processCommand('uci'); await until(/uciok/);
let seed = 4242; const rnd = n => Math.floor((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff * n);
const name = s => 'abcdefgh'[s & 7] + ((s >> 3) + 1);
let n = 0, diff = 0, wins = 0;
while (n < +(process.argv[2] || 300)) {
  const sw = rnd(2) === 0, wtm = rnd(2) === 0, K = rnd(64), k = rnd(64), P = 8 + rnd(48);
  const dist = (a, b) => Math.max(Math.abs((a & 7) - (b & 7)), Math.abs((a >> 3) - (b >> 3)));
  if (dist(K, k) <= 1 || K === P || k === P) continue;
  const b = Array(64).fill(''); b[K] = sw ? 'K' : 'k'; b[k] = sw ? 'k' : 'K'; b[P] = sw ? 'P' : 'p';
  let fen = ''; for (let r = 7; r >= 0; r--) { let e = 0; for (let f = 0; f < 8; f++) { const c = b[r * 8 + f]; if (c) { if (e) fen += e; e = 0; fen += c; } else e++; } if (e) fen += e; if (r) fen += '/'; }
  fen += (wtm ? ' w' : ' b') + ' - - 0 1';
  let pos; try { pos = new Position(fen); } catch { continue; }
  // skip positions where the side not to move is in check (illegal)
  const pa = sw ? [P + 7, P + 9] : [P - 7, P - 9]; const hit = pa.some(x => x === k && Math.abs((x & 7) - (P & 7)) === 1);
  if (hit && (sw === wtm)) continue;
  let cp = null, mate = null;
  sf.processCommand('ucinewgame'); sf.processCommand('position fen ' + fen); sf.processCommand('go nodes 60000');
  await until(/^bestmove/, l => { const m = /score (cp|mate) (-?\d+)/.exec(l); if (m) { if (m[1] === 'cp') { cp = +m[2]; mate = null; } else mate = +m[2]; } });
  const forStrong = (mate !== null ? (mate > 0 ? 9999 : -9999) : cp) * (sw === wtm ? 1 : -1);
  const sfWin = forStrong > 250, mine = kpkWins(sw, wtm, K, k, P);
  n++; if (mine) wins++;
  if (sfWin !== mine) { diff++; if (diff <= 8) console.log('differs:', fen, 'table', mine ? 'win' : 'draw', 'stockfish', forStrong); }
}
console.log('random positions', n, 'table wins', wins, 'disagreements with Stockfish', diff, 'book failures', bad);
process.exit(bad || diff ? 1 : 0);
