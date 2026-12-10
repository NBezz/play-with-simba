import { Chess } from 'chess.js';
import fs from 'fs';
const P = [
  { id: 'm1', title: 'Мат по последней горизонтали', fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', ideas: 1 },
  { id: 'm2', title: 'Две ладьи', fen: '7k/R7/8/8/8/8/8/1R4K1 w - - 0 1', ideas: 1 },
  { id: 'm3', title: 'Пешка становится ферзём', fen: '7k/4P3/6K1/8/8/8/8/8 w - - 0 1', ideas: 1 },
  { id: 'm4', title: 'Ферзь и король', fen: 'k7/8/1K6/8/8/8/7Q/8 w - - 0 1', ideas: 1 },
  { id: 'm5', title: 'Детский мат', fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', ideas: 1 },
  { id: 'm6', title: 'Спёртый мат', fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', ideas: 2 },
  { id: 'm7', title: 'Арабский мат', fen: '7k/R7/5N2/8/8/8/8/6K1 w - - 0 1', ideas: 2 },
];
const out = [];
for (const p of P) {
  const g = new Chess(p.fen);
  // соперник не должен быть под шахом при ходе белых
  const flipped = p.fen.replace(' w ', ' b ');
  let blackInCheck = false;
  try { blackInCheck = new Chess(flipped, { skipValidation: true }).inCheck(); } catch (e) { blackInCheck = 'err:' + e.message; }
  const moves = g.moves({ verbose: true });
  const mates = [];
  for (const m of moves) {
    const h = new Chess(p.fen); h.move(m);
    if (h.isCheckmate()) mates.push({ from: m.from, to: m.to, promotion: m.promotion || null, san: m.san });
  }
  console.log(p.id, p.title, '| ходов', moves.length, '| мат:', mates.map(m => m.san).join(', '), '| чёрные под шахом:', blackInCheck);
  out.push({ ...p, mates: mates.map(m => m.from + m.to + (m.promotion || '')), sans: mates.map(m => m.san), legal: moves.map(m => m.from + m.to) });
}
fs.writeFileSync(new URL('../src/mates.json', import.meta.url), JSON.stringify(out.map(({ id, title, fen, ideas, mates, sans, legal }) => ({ id, title, fen, ideas, mates, sans, legal: [...new Set(legal)] }))));
