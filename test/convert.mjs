// Can Simba finish a won ending? Random K+Q v K and K+R v K positions: Simba (given level) plays the strong side,
// Simba at full strength defends. Counts mates within 50 moves of the strong side.
import {Searcher} from '../src/engine.js';
import {Chess} from 'chess.js';
const level = process.argv[2] || 'club', N = +(process.argv[3] || 20), scale = +(process.argv[4] || .3);
const sq = i => 'abcdefgh'[i % 8] + (1 + (i >> 3));
let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
function randomPos(piece) {
  for (;;) {
    const c = new Chess(); c.clear();
    const s = new Set(); const pick = () => { let x; do { x = Math.floor(rnd() * 64); } while (s.has(x)); s.add(x); return sq(x); };
    c.put({type: 'k', color: 'w'}, pick()); c.put({type: piece, color: 'w'}, pick()); c.put({type: 'k', color: 'b'}, pick());
    const fen = c.fen().replace(' w ', ' w ').replace(/ - - \d+ \d+$/, ' - - 0 1');
    try { const d = new Chess(fen); if (d.isGameOver() || d.inCheck()) continue; const e = new Chess(fen.replace(' w ', ' b ')); if (e.inCheck()) continue; return fen; } catch {}
  }
}
const strong = new Searcher(), weak = new Searcher(); strong.timeScale = scale; weak.timeScale = scale;
for (const piece of ['q', 'r']) {
  let mates = 0, plies = 0;
  for (let i = 0; i < N; i++) {
    const c = new Chess(randomPos(piece)); const hist = [];
    let n = 0;
    while (!c.isGameOver() && n < 100) {
      const lv = c.turn() === 'w' ? level : 'master';
      const r = (c.turn() === 'w' ? strong : weak).choose(c.fen(), lv, hist);
      hist.push(c.fen());
      c.move({from: r.move.slice(0, 2), to: r.move.slice(2, 4), promotion: r.move[4]}); n++;
    }
    if (c.isCheckmate()) { mates++; plies += n; } else if (process.env.WHY) console.log('  no mate:', c.isStalemate() ? 'stalemate' : c.isThreefoldRepetition() ? 'repetition' : c.isInsufficientMaterial() ? 'insufficient' : 'limit', c.fen());
  }
  console.log(level, piece === 'q' ? 'KQK' : 'KRK', 'mated', mates, '/', N, mates ? 'avg moves ' + (plies / mates / 2).toFixed(1) : '');
}
