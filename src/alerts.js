// The threat map for beginners: which of my pieces stand under attack without enough protection, and which of
// Simba's pieces I can take for free. Simple rules a child can check by eye, not an engine's verdict:
// a piece is in danger when it is attacked and either nobody defends it or a cheaper piece attacks it;
// a capture is free when the piece taken is undefended or worth more than the piece that takes it.
export const VALUE = {p: 1, n: 3, b: 3, r: 5, q: 9, k: 100};

export function alertsFor(chess, me) {
  const opp = me === 'w' ? 'b' : 'w', out = new Map();
  const caps = chess.turn() === me ? chess.moves({verbose: true}).filter(m => m.captured && !m.flags.includes('e')) : [];
  for (const row of chess.board()) for (const p of row) {
    if (!p || p.type === 'k') continue;
    const sq = p.square;
    if (p.color === me) {
      const att = chess.attackers(sq, opp);
      if (!att.length) continue;
      const cheapest = Math.min(...att.map(s => VALUE[chess.get(s).type]));
      if (!chess.attackers(sq, me).length || cheapest < VALUE[p.type]) out.set(sq, 'danger');
    } else {
      const takers = caps.filter(m => m.to === sq);
      if (!takers.length) continue;
      const cheapest = Math.min(...takers.map(m => VALUE[m.piece]));
      if (!chess.attackers(sq, opp).length || cheapest < VALUE[p.type]) out.set(sq, 'free');
    }
  }
  return out;
}
