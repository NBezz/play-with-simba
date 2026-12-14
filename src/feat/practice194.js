// One new position for each of the four original films. Colours alternate
// between the example and the exercise. The follow-up starts at the question.
export const practice194 = [
  {
    rule:'queen', fen:'6k1/p4ppp/8/8/8/5n2/3Q2PP/7K b - - 1 30',
    moves:['Nxd2'],choices:['Nxh2','Ne5','Nxd2'],
    goal:['White escaped the check. Take the queen.','Белые ушли из-под шаха. Забери ферзя.','הלבן יצא מהשח. לכדו את המלכה.','Les blancs ont paré l’échec. Prends la dame.'],
    end:['From f3 the knight can take the queen on d2.','С f3 конь забирает ферзя на d2.','הפרש מ־f3 לוכד את המלכה ב־d2.','De f3, le cavalier prend la dame en d2.']
  },{
    rule:'mate',fen:'1K6/3P4/1k6/4p3/8/8/8/7q b - - 1 36',
    moves:['Qb7#'],choices:['Qa8+','Qb7#','Qh8+'],
    goal:['Find mate before White promotes.','Поставь мат, пока белая пешка не стала ферзём.','מצאו מט לפני שהרגלי הלבן יוכתר.','Trouve le mat avant la promotion du pion blanc.'],
    end:['The king on b6 protects the queen on b7.','Король с b6 защищает ферзя на b7.','המלך ב־b6 מגן על המלכה ב־b7.','Le roi en b6 protège la dame en b7.']
  },{
    rule:'mate',fen:'rnbqkbnr/ppppp2p/8/5pp1/4P3/2N5/PPPP1PPP/R1BQKBNR w KQkq - 0 3',
    moves:['Qh5#'],choices:['Qg4','Qf3','Qh5#'],
    goal:['Now White can give mate. How?','Теперь мат могут поставить белые. Как?','עכשיו הלבן יכול לתת מט. איך?','Cette fois, les blancs peuvent mater. Comment ?'],
    end:['The f-pawn moved. The queen uses the h5–e8 diagonal.','Пешка ушла с f7 и открыла ферзю диагональ h5–e8.','הרגלי עזב את f7 ופתח למלכה את האלכסון h5–e8.','Le pion a quitté f7. La dame passe par la diagonale h5–e8.']
  },{
    rule:'mate',fen:'5rk1/5ppp/8/8/3n4/8/PP6/KR6 b - - 0 31',
    moves:['Nc2#'],choices:['Nc2#','Nb3+','Ne2'],
    goal:['Which knight jump gives mate?','Каким прыжком коня поставить мат?','איזו קפיצה של הפרש נותנת מט?','Quel saut du cavalier donne mat ?'],
    end:['On c2 the knight gives check. The rook and pawns trap their own king.','Конь с c2 даёт шах. Белые ладья и пешки заперли своего короля.','הפרש נותן שח מ־c2. הצריח והרגלים הלבנים כלאו את המלך שלהם.','Le cavalier en c2 donne échec. La tour et les pions blancs bloquent leur roi.']
  }
];

// Each bit represents one exercise solved by choosing an answer. No scores,
// timestamps, game records or user identifiers. A film's replay is read-only.
export function cinemaRecord(size) {
  const key = 'simba-cinema-194';
  const limit = 2 ** (2 * size);
  let value = 0;
  try {
    const stored = Number(localStorage.getItem(key));
    if (Number.isSafeInteger(stored) && stored >= 0 && stored < limit) value = stored;
  } catch {}
  function bit(i, drill) { return 1 << (2 * i + Number(drill)); }
  return {
    has(i, drill) { return !!(value & bit(i,drill)); },
    count() { let n=0; for(let v=value;v;v >>>= 1) n+=v&1; return n; },
    solved(i, drill) {
      const next=value | bit(i,drill);
      if (value===next) return;
      value=next;
      try { localStorage.setItem(key,String(value)); } catch {}
    }
  };
}
