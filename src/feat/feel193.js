// Reactions describe a completed move. Never ask for a continuation, an
// evaluation or a replay of the game, and never point at a possible target.
import {VALUE} from '../alerts.js';

// chess.js counts pinned attackers. If a slider sees the landing square
// and our king is the first piece beyond it, this piece cannot fork:
// it could only move along the pin, with at most one enemy on that line.
function pinned(chess, move, threats) {
  const x = move.to.charCodeAt(0), y = Number(move.to[1]);
  for (const from of threats) {
    const type = chess.get(from).type;
    if (type !== 'b' && type !== 'r' && type !== 'q') continue;
    const dx = Math.sign(x - from.charCodeAt(0)), dy = Math.sign(y - from[1]);
    for (let a=x+dx, b=y+dy; a>=97 && a<=104 && b>=1 && b<=8; a+=dx, b+=dy) {
      const p = chess.get(String.fromCharCode(a) + b);
      if (!p) continue;
      if (p.type === 'k' && p.color === move.color) return true;
      break;
    }
  }
  return false;
}

function fork(chess, move, enemy, threats) {
  const value = VALUE[move.piece];
  if (threats.length && (!chess.isAttacked(move.to, move.color) ||
      threats.some(s => VALUE[chess.get(s).type] < value) || pinned(chess, move, threats))) return false;
  let hits = 0;
  for (const row of chess.board()) for (const p of row) {
    if (!p || p.color !== enemy || p.type === 'p') continue;
    if (!chess.attackers(p.square, move.color).includes(move.to)) continue;
    if (p.type !== 'k' && VALUE[p.type] <= value && chess.isAttacked(p.square, enemy)) continue;
    if (++hits === 2) return true;
  }
  return false;
}

// Optional pair of moves already seen by the companion. Verify both joins
// so a branch after undo can never be credited with an unrelated check.
function followUp(move, previous) {
  const first = previous?.[0], reply = previous?.[1];
  return first?.color === move.color && first.san?.endsWith('+') &&
    first.to === move.from && first.after === reply?.before &&
    reply?.after === move.before && VALUE[move.captured] > VALUE[move.piece];
}

export function feeling(chess, move, byPlayer, previous = null) {
  if (!move?.san || !move.after || chess?.fen() !== move.after) return 'calm';
  // SAN already records mate. It takes precedence even on halfmove 100.
  if (move.san.endsWith('#')) return byPlayer ? 'mate' : 'kind';
  if (chess.isDraw()) return 'kind';
  const check = move.san.endsWith('+'), castle = move.san.startsWith('O-O');
  if (!byPlayer) {
    if (move.captured === 'q' || move.promotion) return 'kind';
    return check || castle || move.captured ? 'focus' : 'calm';
  }
  if (move.promotion || followUp(move, previous)) return 'cheer';
  // A rook giving check after castling has moved too.
  if (castle) return 'spark';
  const enemy = chess.turn();
  if (check) {
    const king = chess.findPiece({type:'k', color:enemy})[0];
    if (king && chess.attackers(king, move.color).some(s => s !== move.to)) return 'cheer';
  }
  const threats = chess.attackers(move.to, enemy);
  if (fork(chess, move, enemy, threats)) return 'cheer';
  if (check || move.flags.includes('e')) return 'spark';
  if (move.captured) return !threats.length || VALUE[move.captured] > VALUE[move.piece] ? 'spark' : 'focus';
  return 'calm';
}
