// Original studies. The quiz always scores one observable goal, never a
// claim about the engine's best move. Each drill gives the other side a turn.
const mate = ['Find mate in one.', 'Найди мат в один ход.', 'מצאו מט במסע אחד.', 'Trouve le mat en un coup.'];
const queen = ['Capture the queen.', 'Забери ферзя.', 'לכדו את המלכה.', 'Prends la dame.'];

export const films194 = [
  {
    title: ['Behind the wall', 'За стеной', 'מאחורי החומה', 'Derrière le mur'],
    fen: '3r2k1/5ppp/8/3q4/8/8/5PPP/R5K1 b - - 0 28',
    moves: ['Qd1+', 'Rxd1', 'Rxd1#'], choices: ['Re8', 'Rd2', 'Rxd1#'],
    rule: 'mate', goal: mate,
    end: [
      'The queen drew the rook to d1. Three white pawns block their own king.',
      'Ферзь заманил ладью на d1. Три белые пешки заперли своего короля.',
      'המלכה משכה את הצריח ל־d1. שלושת הרגלים הלבנים חסמו את המלך שלהם.',
      'La dame a attiré la tour en d1. Les trois pions blancs enferment leur roi.'
    ],
    drill: {
      fen: '1k2r3/ppp5/8/8/4R3/P7/KPP5/8 w - - 0 28',
      moves: ['Rxe8#'], choices: ['Rb4', 'Rxe8#', 'Re7'],
      rule: 'mate', goal: mate,
      end: [
        'The rook controls the back rank. The king cannot get past his pawns.',
        'Ладья держит восьмой ряд. Свои пешки мешают королю уйти.',
        'הצריח שולט בשורה השמינית. הרגלים של המלך חוסמים לו את הדרך.',
        'La tour contrôle la dernière rangée. Les pions du roi le bloquent.'
      ]
    }
  },
  {
    title: ['One behind the other', 'Друг за другом', 'זה מאחורי זה', 'À la queue leu leu'],
    fen: '8/pp1q4/2k5/8/P7/8/4BPPP/6K1 w - - 0 28',
    moves: ['Bb5+', 'Kc5', 'Bxd7'], choices: ['Bxd7', 'Bc4', 'Ba6'],
    rule: 'queen', goal: queen,
    end: [
      'The king had to move out of check. The bishop can now reach the queen behind him.',
      'Король ушёл из-под шаха. За ним на той же диагонали стоял ферзь.',
      'המלך זז כדי לצאת משח. מאחוריו, על אותו אלכסון, עמדה המלכה.',
      'Le roi a dû sortir de l’échec. La dame était derrière lui, sur la même diagonale.'
    ],
    drill: {
      fen: '6k1/5ppp/8/6b1/8/4Q3/PP2K3/8 b - - 0 28',
      moves: ['Bxe3'], choices: ['Bh4', 'Bf6', 'Bxe3'],
      rule: 'queen', goal: queen,
      end: [
        'The bishop passes through f4 to capture the queen on e3.',
        'Слон прошёл через f4 и забрал ферзя на e3.',
        'הרץ עבר דרך f4 ולכד את המלכה ב־e3.',
        'Le fou passe par f4 et prend la dame en e3.'
      ]
    }
  },
  {
    title: ['A fleeting chance', 'Лови момент', 'הזדמנות חולפת', 'Une occasion à saisir'],
    fen: '8/6p1/7p/5P1k/R7/6K1/2B5/8 w - - 0 28',
    moves: ['Ra5', 'g5', 'fxg6#'], choices: ['Bd1+', 'fxg6#', 'f6'],
    rule: 'mate', goal: mate,
    end: [
      'En passant! Both pawns leave the fifth rank and the rook gives mate.',
      'Взятие на проходе! Обе пешки ушли с пятого ряда, и ладья поставила мат.',
      'הכאה דרך הילוכו! שני הרגלים עזבו את השורה החמישית והצריח נתן מט.',
      'Prise en passant ! Les deux pions quittent la cinquième rangée et la tour fait mat.'
    ],
    drill: {
      fen: '8/5b2/1k6/8/KPp4r/P7/8/8 b - b3 0 28',
      moves: ['cxb3#'], choices: ['cxb3#', 'c3', 'Be8+'],
      rule: 'mate',
      goal: [
        'White just played b2–b4. Find mate in one.',
        'Белые только что сыграли b2–b4. Найди мат в один ход.',
        'הלבן שיחק עכשיו b2–b4. מצאו מט במסע אחד.',
        'Les blancs viennent de jouer b2–b4. Trouve le mat en un coup.'
      ],
      end: [
        'Only now can the pawn take en passant. It clears the fourth rank for the rook.',
        'Только сейчас можно взять на проходе. Для ладьи открылся четвёртый ряд.',
        'רק עכשיו אפשר להכות דרך הילוכו. השורה הרביעית נפתחה לצריח.',
        'La prise en passant est possible à cet instant seulement. Elle ouvre la ligne de la tour.'
      ]
    }
  },
  {
    title: ['Two steps', 'Два шага', 'שני צעדים', 'Deux pas'],
    fen: 'r2nk3/1p3p2/1p6/4K3/8/8/P7/8 b q - 0 28',
    moves: ['Nc6+', 'Kd6', 'O-O-O#'], choices: ['Rd8+', 'Ne5', 'O-O-O#'],
    rule: 'mate', goal: mate,
    end: [
      'After queenside castling the rook gives check and the king covers the last escape on c7.',
      'После длинной рокировки ладья даёт шах, а король закрывает последний выход на c7.',
      'אחרי הצרחה ארוכה הצריח נותן שח והמלך חוסם את המפלט האחרון ב־c7.',
      'Après le grand roque, la tour donne échec et le roi ferme la dernière issue en c7.'
    ],
    drill: {
      fen: '8/p7/8/8/8/5kNP/3P3P/4K2R w K - 0 28',
      moves: ['O-O#'], choices: ['Nf5', 'O-O#', 'Rf1+'],
      rule: 'mate', goal: mate,
      end: [
        'The rook alone would leave g2 open. Kingside castling covers it too.',
        'После хода одной ладьёй осталось бы поле g2. При короткой рокировке его закрыл король.',
        'מסע בצריח בלבד היה משאיר את g2 פנויה. בהצרחה קצרה המלך שולט גם בה.',
        'Si la tour jouait seule, le roi noir filerait en g2. Le petit roque ferme aussi cette case.'
      ]
    }
  },
  {
    title: ['On the edge', 'На краю доски', 'בקצה הלוח', 'Au bord de l’échiquier'],
    fen: '6k1/8/8/7q/r4n2/8/6PP/6K1 b - - 0 28',
    moves: ['Ne2+', 'Kh1', 'Qxh2+', 'Kxh2', 'Rh4#'], choices: ['Ng3', 'Rh4#', 'Ra2'],
    rule: 'mate', goal: mate,
    end: [
      'The knight covers g1 and g3. The white pawn blocks g2. The rook seals the edge.',
      'Конь держит g1 и g3. На g2 мешает своя пешка. Ладья запирает короля у края.',
      'הפרש שולט ב־g1 וב־g3. הרגלי הלבן חוסם את g2. הצריח סוגר את הקצה.',
      'Le cavalier garde g1 et g3. Le pion blanc bloque g2. La tour ferme le bord.'
    ],
    drill: {
      fen: '8/kp1N4/8/4R3/8/8/8/6K1 w - - 0 28',
      moves: ['Ra5#'], choices: ['Ra5#', 'Re7', 'Nb6'],
      rule: 'mate', goal: mate,
      end: [
        'The knight guards b6 and b8. The pawn on b7 fills the gap.',
        'Конь держит b6 и b8. Между ними на b7 стоит пешка самого короля.',
        'הפרש שולט ב־b6 וב־b8. ביניהן, ב־b7, עומד רגלי שחור.',
        'Le cavalier garde b6 et b8. Entre les deux, le pion noir bloque b7.'
      ]
    }
  },
  {
    title: ['A surprise guest', 'Неожиданный гость', 'אורח מפתיע', 'Un invité surprise'],
    fen: '2q1kr2/1N3p2/8/8/8/8/4B3/4R1K1 w - - 0 28',
    moves: ['Nd8', 'Qxd8', 'Bb5#'], choices: ['Bb5#', 'Bc4+', 'Bh5+'],
    rule: 'mate', goal: mate,
    end: [
      'Double check! The bishop attacks the king and clears the file for the rook.',
      'Двойной шах! Слон сам напал на короля и открыл вертикаль для ладьи.',
      'שח כפול! הרץ תוקף את המלך ופותח את הטור לצריח.',
      'Échec double ! Le fou attaque le roi et ouvre la colonne à la tour.'
    ],
    drill: {
      fen: '3r2k1/3b4/8/8/8/8/2P5/2RKQ3 b - - 0 28',
      moves: ['Bg4#'], choices: ['Be6+', 'Ba4+', 'Bg4#'],
      rule: 'mate', goal: mate,
      end: [
        'The bishop and rook both give check. The king has nowhere to go.',
        'Шах дают и слон, и ладья. Королю некуда уйти.',
        'גם הרץ וגם הצריח נותנים שח. למלך אין לאן לברוח.',
        'Le fou et la tour donnent échec en même temps. Le roi ne peut pas fuir.'
      ]
    }
  },
  {
    title: ['A new shape', 'Новый облик', 'צורה חדשה', 'Une nouvelle silhouette'],
    fen: '6k1/8/8/8/8/5Q2/PP2K1p1/8 b - - 0 28',
    moves: ['g1=N+', 'Kd2', 'Nxf3+'], choices: ['Nh3', 'Ne2', 'Nxf3+'],
    rule: 'queen', goal: queen,
    end: [
      'The pawn became a knight and forked the king and queen. Now the knight gives check again.',
      'Пешка стала конём и напала на короля и ферзя. Теперь конь забрал ферзя с шахом.',
      'הרגלי הוכתר לפרש ותקף את המלך ואת המלכה. עכשיו הפרש לכד את המלכה ושוב נתן שח.',
      'Le pion est devenu cavalier et a attaqué le roi et la dame. Il prend la dame avec échec.'
    ],
    drill: {
      fen: '2N5/5pkp/3q4/8/8/8/P7/K7 w - - 0 28',
      moves: ['Nxd6'], choices: ['Na7', 'Nxd6', 'Ne7'],
      rule: 'queen', goal: queen,
      end: [
        'From c8 the knight jumps two ranks down and one file across to d6.',
        'С c8 конь прыгает на два ряда вниз и на одно поле вправо, на d6.',
        'מ־c8 הפרש קופץ שתי שורות למטה ומשבצת אחת ימינה, אל d6.',
        'Depuis c8, le cavalier descend de deux rangées et va d’une case à droite, en d6.'
      ]
    }
  },
  {
    title: ['Crossroads', 'Перекрёсток', 'צומת דרכים', 'À la croisée des chemins'],
    fen: '5bk1/8/5q2/5b2/8/2P5/PP1N4/2KR4 b - - 0 28',
    moves: ['Qxc3+', 'bxc3', 'Ba3#'], choices: ['Ba3#', 'Bb4', 'Bc2'],
    rule: 'mate', goal: mate,
    end: [
      'The pawn left b2. One bishop now gives check through b2, the other guards b1 and c2.',
      'Пешка ушла с b2. Один слон даёт шах через b2, другой держит b1 и c2.',
      'הרגלי עזב את b2. רץ אחד נותן שח דרך b2 והשני שולט ב־b1 וב־c2.',
      'Le pion a quitté b2. Un fou donne échec par b2, l’autre garde b1 et c2.'
    ],
    drill: {
      fen: '4rk2/4n2p/6p1/8/2B5/8/8/2B3K1 w - - 0 28',
      moves: ['Bh6#'], choices: ['Bg5', 'Bf7', 'Bh6#'],
      rule: 'mate', goal: mate,
      end: [
        'One bishop gives check through g7. The other guards the exits on f7 and g8.',
        'Один слон даёт шах через g7. Другой закрывает выходы на f7 и g8.',
        'רץ אחד נותן שח דרך g7. השני חוסם את דרכי המילוט ב־f7 וב־g8.',
        'Un fou donne échec par g7. L’autre ferme les issues en f7 et g8.'
      ]
    }
  }
];
