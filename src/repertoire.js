// The opening repertoire: a few sound openings for a club pupil, as lines to learn by heart. The coach picks one
// and sends its link; the pupil learns the lines with repetition, and Simba plays that opening in real games.
// side: the pupil's colour. Lines are SAN from the start position. Texts are [en, ru, he, fr].
import {Chess} from 'chess.js';
export const REPERTOIRE = [
  {id: 'italian', side: 'w', name: ['Italian Game', 'Итальянская партия', 'הפתיחה האיטלקית', 'Partie italienne'],
    idea: ['Bishop to c4 looks at f7, the knights come out, then you castle. Pawns c3 and d3 keep the centre steady.', 'Слон на c4 смотрит на f7, кони выходят, затем рокировка. Пешки c3 и d3 держат центр.', 'הרץ ב־c4 מכוון ל־f7, הפרשים יוצאים, ואז מצריחים. הרגלים c3 ו־d3 שומרים על המרכז.', 'Le fou en c4 vise f7, les cavaliers sortent, puis on roque. Les pions c3 et d3 tiennent le centre.'],
    lines: ['e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O', 'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7 O-O O-O Re1 d6']},
  {id: 'london', side: 'w', name: ['London System', 'Лондонская система', 'שיטת לונדון', 'Système de Londres'],
    idea: ['The same set-up against almost anything: pawn d4, bishop f4, pawns e3 and c3, knights f3 and d2.', 'Одна расстановка почти против всего: пешка d4, слон f4, пешки e3 и c3, кони на f3 и d2.', 'אותו מערך כמעט מול הכול: רגלי d4, רץ f4, רגלים e3 ו־c3, פרשים ב־f3 וב־d2.', 'Le même schéma contre presque tout : pion d4, fou f4, pions e3 et c3, cavaliers f3 et d2.'],
    lines: ['d4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3 Nc6 Nbd2 Bd6 Bg3', 'd4 Nf6 Bf4 g6 e3 Bg7 Nf3 O-O Be2 d6 h3']},
  {id: 'qg', side: 'w', name: ['Queen’s Gambit', 'Ферзевый гамбит', 'גמביט המלכה', 'Gambit dame'],
    idea: ['The pawn on c4 attacks the centre. If Black takes it, you win it back and get a strong centre.', 'Пешка c4 нападает на центр. Если чёрные её возьмут, ты отыграешь её и получишь сильный центр.', 'הרגלי ב־c4 תוקף את המרכז. אם השחור אוכל אותו, מחזירים אותו ומקבלים מרכז חזק.', 'Le pion c4 attaque le centre. Si les Noirs le prennent, tu le regagnes avec un centre fort.'],
    lines: ['d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3', 'd4 d5 c4 dxc4 e3 Nf6 Bxc4 e6 Nf3 c5 O-O']},
  {id: 'e5', side: 'b', name: ['Black against 1.e4: the open game', 'Чёрными на 1.e4: открытая игра', 'בשחור מול 1.e4: משחק פתוח', 'Avec les Noirs contre 1.e4 : jeu ouvert'],
    idea: ['Answer e4 with e5, bring out the knights and the bishop, castle. Against an early queen: defend first, then chase her.', 'На e4 отвечай e5, выводи коней и слона, делай рокировку. Против раннего ферзя: сначала защита, потом гони его.', 'על e4 עונים e5, מוציאים פרשים ורץ ומצריחים. מול מלכה מוקדמת: קודם מגינים, אחר כך מגרשים אותה.', 'Réponds e5 à e4, sors les cavaliers et le fou, roque. Contre une dame sortie tôt : défends d’abord, puis chasse-la.'],
    lines: ['e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O', 'e4 e5 Qh5 Nc6 Bc4 g6 Qf3 Nf6 Ne2 Bg7', 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7']},
  {id: 'qgd', side: 'b', name: ['Black against 1.d4: a solid centre', 'Чёрными на 1.d4: крепкий центр', 'בשחור מול 1.d4: מרכז יציב', 'Avec les Noirs contre 1.d4 : un centre solide'],
    idea: ['Hold the pawn on d5 with e6, bring out the knight and the bishop, castle early.', 'Держи пешку d5 ходом e6, выводи коня и слона, рано делай рокировку.', 'מחזיקים את הרגלי ב־d5 עם e6, מוציאים פרש ורץ ומצריחים מוקדם.', 'Soutiens le pion d5 par e6, sors le cavalier et le fou, roque tôt.'],
    lines: ['d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6', 'd4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nf3 e6']}
];
export const repById = id => REPERTOIRE.find(r => r.id === id) || null;
export const lineMoves = line => line.split(' ');
// In a real game: the chosen opening's next move for Simba (he plays the other side of the pupil's repertoire),
// while the game still follows one of its lines. history: SAN moves so far. Returns SAN or null.
export function simbaLineMove(rep, history, simbaColour, rng = Math.random) {
  if (!rep || rep.side === simbaColour) return null;
  const next = rep.lines.map(lineMoves).filter(l => l.length > history.length && history.every((m, i) => l[i] === m)).map(l => l[history.length]);
  return next.length ? next[Math.floor(rng() * next.length)] : null;
}
// every line is legal chess (used by the tests)
export function checkLines() {
  const bad = [];
  for (const r of REPERTOIRE) for (const line of r.lines) { const c = new Chess(); for (const m of lineMoves(line)) { try { c.move(m); } catch { bad.push(r.id + ': ' + m); break; } } }
  return bad;
}
