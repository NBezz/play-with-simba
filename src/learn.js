// The course "From zero": short lessons with mini-games for children who do not know the moves yet.
// Three kinds of step:
//   go      one side's pieces only (no kings, the other side never moves): reach the stars, eat everything
//   q       a real position and one task: give check, mate, get out of check, castle, take the free piece...
//   battle  the pawn battle against Simba: the first pawn to reach the far rank wins
// Texts are [en, ru, he, fr]. test/learn.mjs checks every step: the stored par, and that each task can be done.
// (the chess rules and the threat map are handed in by whoever loads this file, so that the course, loaded on demand,
// shares them with the page instead of importing its own copy)
let Chess, alertsFor;
export const useChess = (C, alerts) => { Chess = C; alertsFor = alerts; };

export const LESSONS = [
  {id: 'rook', piece: 'wr',
    title: ['The rook', 'Ладья', 'הצריח', 'La tour'],
    rule: ['The rook moves straight: forward, back, left and right, as far as it likes. It cannot jump over pieces.', 'Ладья ходит прямо: вперёд, назад, влево и вправо, на любое число клеток. Через фигуры она не прыгает.', 'הצריח נע ישר: קדימה, אחורה, שמאלה וימינה, כמה משבצות שרוצים. הוא לא קופץ מעל כלים.', 'La tour avance tout droit : en avant, en arrière, à gauche et à droite, d’autant de cases qu’elle veut. Elle ne saute pas par-dessus les pièces.'],
    steps: [{k: 'go', fen: '8/8/8/8/8/8/8/R7', stars: ['a8'], par: 1}, {k: 'go', fen: '8/8/8/8/3R4/8/8/8', stars: ['d8', 'h8', 'h1'], par: 3}, {k: 'go', fen: '8/8/8/p3p3/8/8/4p3/R7', stars: [], par: 3}]},
  {id: 'bishop', piece: 'wb',
    title: ['The bishop', 'Слон', 'הרץ', 'Le fou'],
    rule: ['The bishop moves diagonally, as far as it likes. It stays on squares of one colour all game long.', 'Слон ходит наискосок, на любое число клеток. Всю партию он остаётся на клетках одного цвета.', 'הרץ נע באלכסון, כמה משבצות שרוצים. כל המשחק הוא נשאר על משבצות בצבע אחד.', 'Le fou se déplace en diagonale, d’autant de cases qu’il veut. Il reste toute la partie sur les cases d’une seule couleur.'],
    steps: [{k: 'go', fen: '8/8/8/8/8/8/8/2B5', stars: ['h6'], par: 1}, {k: 'go', fen: '8/8/8/8/3B4/8/8/8', stars: ['a1', 'g7', 'a7'], par: 4}, {k: 'go', fen: '4p3/8/p7/8/2p5/8/8/5B2', stars: [], par: 4}]},
  {id: 'queen', piece: 'wq',
    title: ['The queen', 'Ферзь', 'המלכה', 'La dame'],
    rule: ['The queen is the strongest piece: she moves like a rook and like a bishop, straight and diagonally.', 'Ферзь самая сильная фигура: он ходит и как ладья, и как слон, прямо и наискосок.', 'המלכה היא הכלי החזק ביותר: היא נעה גם כמו צריח וגם כמו רץ, ישר ובאלכסון.', 'La dame est la pièce la plus forte : elle se déplace comme une tour et comme un fou, tout droit et en diagonale.'],
    steps: [{k: 'go', fen: '8/8/8/8/8/8/8/Q7', stars: ['h8', 'h1', 'a8'], par: 3}, {k: 'go', fen: '8/3p2p1/8/8/6p1/1p6/8/3Q4', stars: [], par: 5}]},
  {id: 'king', piece: 'wk',
    title: ['The king', 'Король', 'המלך', 'Le roi'],
    rule: ['The king moves one square in any direction. He is the most important piece: the whole game is about him.', 'Король ходит на одну клетку в любую сторону. Это главная фигура: вся игра идёт вокруг него.', 'המלך נע משבצת אחת לכל כיוון. הוא הכלי החשוב ביותר: כל המשחק סובב סביבו.', 'Le roi avance d’une case dans n’importe quelle direction. C’est la pièce la plus importante : toute la partie tourne autour de lui.'],
    steps: [{k: 'go', fen: '8/8/8/8/8/8/8/4K3', stars: ['e3'], par: 2}, {k: 'go', fen: '8/8/8/8/8/2K5/8/8', stars: ['a1', 'e5'], par: 6}]},
  {id: 'knight', piece: 'wn',
    title: ['The knight', 'Конь', 'הפרש', 'Le cavalier'],
    rule: ['The knight moves in an L: two squares straight and one to the side. Only the knight can jump over pieces.', 'Конь ходит буквой Г: две клетки прямо и одна вбок. Только конь умеет перепрыгивать через фигуры.', 'הפרש נע בצורת ר: שתי משבצות ישר ואחת הצידה. רק הפרש יכול לקפוץ מעל כלים.', 'Le cavalier se déplace en L : deux cases tout droit et une sur le côté. Lui seul peut sauter par-dessus les pièces.'],
    steps: [{k: 'go', fen: '8/8/8/8/8/8/8/1N6', stars: ['c3'], par: 1}, {k: 'go', fen: '8/8/8/8/8/8/5PPP/6N1', stars: ['e2'], par: 1}, {k: 'go', fen: '8/8/8/8/8/8/8/1N6', stars: ['e4'], par: 2}, {k: 'go', fen: '8/8/3p4/1p3p2/3N4/8/8/8', stars: [], par: 3}]},
  {id: 'pawn', piece: 'wp',
    title: ['The pawn', 'Пешка', 'הרגלי', 'Le pion'],
    rule: ['The pawn only goes forward, one square at a time; from its first square it may step two. It captures diagonally. At the far end it turns into any piece you choose.', 'Пешка идёт только вперёд на одну клетку, а с начального места может шагнуть на две. Бьёт она наискосок. Дойдя до конца доски, превращается в любую фигуру.', 'הרגלי הולך רק קדימה, משבצת אחת; מהמשבצת הראשונה שלו מותר לו לצעוד שתיים. הוא אוכל באלכסון. כשהוא מגיע לסוף הלוח הוא הופך לכל כלי שתבחרו.', 'Le pion avance seulement vers l’avant, d’une case ; depuis sa case de départ il peut avancer de deux. Il prend en diagonale. Au bout de l’échiquier, il se transforme en la pièce de ton choix.'],
    steps: [{k: 'go', fen: '8/8/8/8/8/8/4P3/8', stars: ['e4'], par: 1}, {k: 'go', fen: '8/8/8/3p4/4P3/8/8/8', stars: [], par: 1}, {k: 'go', fen: '8/P7/8/8/8/8/8/8', stars: ['a8'], par: 1}]},
  {id: 'take', piece: 'bn',
    title: ['Taking and keeping safe', 'Взятие и защита', 'אכילה והגנה', 'Prendre et protéger'],
    rule: ['You capture by moving onto an enemy piece. Before you take, look: is that piece protected? And are your own pieces safe?', 'Чтобы съесть фигуру, встань на её клетку. Перед взятием посмотри: защищена ли эта фигура? И не стоят ли под ударом твои?', 'כדי לאכול כלי, עוברים למשבצת שלו. לפני שאוכלים, בדקו: האם הכלי הזה מוגן? והאם הכלים שלכם בטוחים?', 'Pour prendre une pièce, on se place sur sa case. Avant de prendre, regarde : cette pièce est-elle protégée ? Et tes pièces sont-elles en sécurité ?'],
    steps: [{k: 'q', fen: '4k3/8/6p1/3n3r/8/8/8/3QK3 w - - 0 1', want: 'take', sq: 'd5'}, {k: 'q', fen: '4k3/8/8/4p3/3N4/8/8/4K3 w - - 0 1', want: 'safe'}, {k: 'q', fen: '4k3/6p1/7n/8/8/2r5/1P6/4K2R w - - 0 1', want: 'take', sq: 'c3'}]},
  {id: 'check', piece: 'bk',
    title: ['Check', 'Шах', 'שח', 'Échec'],
    rule: ['Check means the king is attacked. A king in check must be saved at once: step away, block the attack, or capture the attacker.', 'Шах значит, что на короля напали. От шаха нужно спастись сразу: уйти королём, закрыться фигурой или съесть того, кто шахует.', 'שח פירושו שתוקפים את המלך. חייבים להציל את המלך מיד: לזוז איתו, לחסום את ההתקפה או לאכול את התוקף.', 'Échec veut dire que le roi est attaqué. Il faut le sauver tout de suite : le déplacer, s’interposer ou prendre l’attaquant.'],
    steps: [{k: 'q', fen: '4k3/8/8/8/8/8/8/R3K3 w - - 0 1', want: 'check'}, {k: 'q', fen: '4k3/8/8/8/4N3/8/8/4K3 w - - 0 1', want: 'check'}, {k: 'q', fen: '4k3/8/8/8/8/8/8/r3K3 w - - 0 1', want: 'king'}, {k: 'q', fen: '4k3/8/8/8/8/8/3R4/r3K3 w - - 0 1', want: 'block'}, {k: 'q', fen: '4k3/8/8/8/3B4/8/8/r3K3 w - - 0 1', want: 'capture'}]},
  {id: 'mate', piece: 'wq',
    title: ['Checkmate', 'Мат', 'מט', 'Échec et mat'],
    rule: ['Checkmate is a check with no way out: the king cannot step away, nothing can block and nothing can capture. Whoever gives mate wins.', 'Мат это шах, от которого нет спасения: королю некуда уйти, закрыться нечем и съесть нападающего нельзя. Кто поставил мат, тот выиграл.', 'מט הוא שח שאין ממנו הצלה: למלך אין לאן לזוז, אי אפשר לחסום ואי אפשר לאכול את התוקף. מי שנותן מט מנצח.', 'Le mat est un échec sans issue : le roi ne peut pas fuir, rien ne peut s’interposer ni prendre l’attaquant. Celui qui fait mat gagne.'],
    steps: [{k: 'q', fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', want: 'mate'}, {k: 'q', fen: '7k/8/5K2/8/8/8/8/6Q1 w - - 0 1', want: 'mate'}, {k: 'q', fen: '7k/R7/8/8/8/8/8/1R4K1 w - - 0 1', want: 'mate'}]},
  {id: 'stale', piece: 'bk',
    title: ['Stalemate', 'Пат', 'פט', 'Le pat'],
    rule: ['Stalemate: the side to move has no legal move, but its king is not in check. The game is a draw. When you are winning, always leave the king a move or give mate.', 'Пат: у стороны, чей ход, нет ни одного хода, но шаха королю нет. Это ничья. Когда выигрываешь, оставляй королю ход или ставь мат.', 'פט: לצד שתורו לשחק אין אף מסע חוקי, אבל המלך שלו לא בשח. זה תיקו. כשאתם מנצחים, השאירו למלך מסע או תנו מט.', 'Pat : le camp qui doit jouer n’a aucun coup légal, mais son roi n’est pas en échec. La partie est nulle. Quand tu gagnes, laisse un coup au roi ou fais mat.'],
    steps: [{k: 'q', fen: '7k/8/5K2/6Q1/8/8/8/8 w - - 0 1', want: 'nostale'}, {k: 'q', fen: 'k7/8/1K6/8/8/8/8/2Q5 w - - 0 1', want: 'nostale'}]},
  {id: 'castle', piece: 'wk',
    title: ['Castling', 'Рокировка', 'הצרחה', 'Le roque'],
    rule: ['Castling hides the king: he steps two squares toward a rook, and the rook jumps over him. Allowed once, if neither has moved, nothing stands between them and the king is not in check.', 'Рокировка прячет короля: он шагает на две клетки к ладье, а ладья перепрыгивает через него. Можно один раз, если король и ладья ещё не ходили, между ними пусто и королю нет шаха.', 'ההצרחה מסתירה את המלך: הוא צועד שתי משבצות לכיוון הצריח, והצריח קופץ מעליו. מותר פעם אחת, אם המלך והצריח עוד לא זזו, אין כלום ביניהם והמלך לא בשח.', 'Le roque met le roi à l’abri : il avance de deux cases vers une tour, et la tour saute par-dessus lui. Permis une seule fois, si ni l’un ni l’autre n’a bougé, que rien ne les sépare et que le roi n’est pas en échec.'],
    steps: [{k: 'q', fen: '4k3/8/8/8/8/8/PPPPPPPP/R3K2R w KQ - 0 1', want: 'castle-k'}, {k: 'q', fen: '4k3/8/8/8/8/8/PPPPPPPP/R3K2R w KQ - 0 1', want: 'castle-q'}]},
  {id: 'battle', piece: 'bp',
    title: ['The pawn battle', 'Пешечный бой', 'קרב הרגלים', 'La bataille de pions'],
    rule: ['A game with pawns only, against Simba. Whoever gets a pawn to the far end first wins. Watch the diagonals: pawns capture there.', 'Игра одними пешками против Симбы. Побеждает тот, кто первым доведёт пешку до конца доски. Следи за диагоналями: там пешки бьют.', 'משחק ברגלים בלבד נגד סימבה. מי שמביא ראשון רגלי לסוף הלוח מנצח. שימו לב לאלכסונים: שם הרגלים אוכלים.', 'Une partie avec seulement des pions, contre Simba. Le premier qui amène un pion au bout gagne. Surveille les diagonales : c’est là que les pions prennent.'],
    steps: [{k: 'battle', fen: '8/3pp3/8/8/8/8/3PP3/8', depth: 1}, {k: 'battle', fen: '8/2pppp2/8/8/8/8/2PPPP2/8', depth: 2}]},
  // ----- after the rules: the first habits of a real game -----
  {id: 'start', piece: 'wp',
    title: ['How to start a game', 'Как начать партию', 'איך מתחילים משחק', 'Comment commencer une partie'],
    rule: ['Three habits for the first moves: put a pawn in the centre, bring out the knights and bishops, and castle to hide the king. The queen waits.', 'Три привычки для первых ходов: поставь пешку в центр, выведи коней и слонов, сделай рокировку и спрячь короля. Ферзь пока подождёт.', 'שלושה הרגלים למסעים הראשונים: רגלי למרכז, להוציא פרשים ורצים, ולהצריח כדי להסתיר את המלך. המלכה מחכה.', 'Trois habitudes pour les premiers coups : un pion au centre, sortir les cavaliers et les fous, puis roquer pour cacher le roi. La dame attend.'],
    steps: [{k: 'q', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', want: 'centre'},
      {k: 'q', fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', want: 'develop'},
      {k: 'q', fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', want: 'castle-k'}]},
  {id: 'guard', piece: 'wb',
    title: ['Do not give pieces away', 'Не зевай', 'לא מפקירים כלים', 'Ne donne pas tes pièces'],
    rule: ['Before every move, ask: what does my opponent attack? If a piece of yours is attacked, move it away or protect it. And check that he has no mate.', 'Перед каждым ходом спроси себя: на что напал соперник? Если на твою фигуру напали, уведи её или защити. И проверь, не грозит ли тебе мат.', 'לפני כל מסע שאלו: על מה היריב תוקף? אם תוקפים כלי שלכם, הזיזו אותו או הגנו עליו. ובדקו שאין לו מט.', 'Avant chaque coup, demande-toi : qu’attaque mon adversaire ? Si une de tes pièces est attaquée, déplace-la ou protège-la. Et vérifie qu’il n’a pas de mat.'],
    steps: [{k: 'q', fen: 'rnbqkbnr/p1pp1ppp/8/1p2p3/2B1P3/8/PPPP1PPP/RNBQK1NR w KQkq - 0 3', want: 'guard', sq: 'c4'},
      {k: 'q', fen: 'rnbqkb1r/pppp1ppp/5n2/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR w KQkq - 2 3', want: 'guard', sq: 'h5'},
      {k: 'q', fen: '4r1k1/R4ppp/8/8/8/8/5PPP/6K1 w - - 0 1', want: 'stopmate'}]},
  {id: 'mates', piece: 'wr',
    title: ['Simple mates', 'Простые маты', 'מטים פשוטים', 'Mats simples'],
    rule: ['Mates you will meet in every game: the queen next to the king with a friend behind her, the rook on the edge with your king in front, the queen on a square a bishop protects.', 'Маты, которые встретятся в каждой партии: ферзь рядом с королём при поддержке своей фигуры, ладья на краю при своём короле напротив, ферзь на поле под защитой слона.', 'מטים שתפגשו בכל משחק: מלכה ליד המלך עם כלי שתומך בה, צריח בקצה כשהמלך שלכם ממול, מלכה על משבצת שרץ מגן עליה.', 'Des mats que tu verras dans chaque partie : la dame près du roi avec une pièce derrière elle, la tour au bord avec ton roi en face, la dame sur une case protégée par un fou.'],
    steps: [{k: 'q', fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', want: 'mate'},
      {k: 'q', fen: 'k7/8/1K6/8/8/8/8/7R w - - 0 1', want: 'mate'},
      {k: 'q', fen: '5rk1/5ppp/8/7Q/8/3B4/8/6K1 w - - 0 1', want: 'mate'},
      {k: 'q', fen: '3r2k1/5ppp/8/8/8/8/8/3RR1K1 w - - 0 1', want: 'mate'}]}
];

// what a step asks, by its kind
export const TASK = {
  star: ['Reach the star', 'Дойди до звезды', 'הגיעו לכוכב', 'Va jusqu’à l’étoile'],
  stars: ['Collect all the stars', 'Собери все звёзды', 'אספו את כל הכוכבים', 'Ramasse toutes les étoiles'],
  eat: ['Eat all the black pieces', 'Съешь все чёрные фигуры', 'אכלו את כל הכלים השחורים', 'Mange toutes les pièces noires'],
  jump: ['Jump over the pawns to the star', 'Перепрыгни через пешки к звезде', 'קפצו מעל הרגלים אל הכוכב', 'Saute par-dessus les pions jusqu’à l’étoile'],
  promo: ['Take the pawn to the end and choose a piece', 'Доведи пешку до конца и выбери фигуру', 'הביאו את הרגלי לסוף ובחרו כלי', 'Amène le pion au bout et choisis une pièce'],
  take: ['Take the piece that nobody protects', 'Возьми фигуру, которую никто не защищает', 'אכלו את הכלי שאף אחד לא מגן עליו', 'Prends la pièce que personne ne protège'],
  safe: ['Your knight is attacked. Take it to a safe square', 'На твоего коня напали. Уведи его на безопасную клетку', 'תוקפים את הפרש שלכם. העבירו אותו למשבצת בטוחה', 'Ton cavalier est attaqué. Mets-le sur une case sûre'],
  check: ['Give check', 'Объяви шах', 'תנו שח', 'Donne échec'],
  king: ['You are in check. Step away with the king', 'Тебе шах. Уйди королём', 'אתם בשח. זוזו עם המלך', 'Tu es en échec. Déplace le roi'],
  block: ['You are in check. Block it with a piece', 'Тебе шах. Закройся фигурой', 'אתם בשח. חסמו עם כלי', 'Tu es en échec. Interpose une pièce'],
  capture: ['You are in check. Capture the piece that gives it', 'Тебе шах. Съешь фигуру, которая шахует', 'אתם בשח. אכלו את הכלי שנותן שח', 'Tu es en échec. Prends la pièce qui le donne'],
  mate: ['Give mate in one move', 'Поставь мат в один ход', 'תנו מט במסע אחד', 'Fais mat en un coup'],
  nostale: ['Give mate. Careful: one tempting move is stalemate', 'Поставь мат. Осторожно: один заманчивый ход даёт пат', 'תנו מט. זהירות: מסע מפתה אחד נותן פט', 'Fais mat. Attention : un coup tentant fait pat'],
  'castle-k': ['Castle short: move the king two squares to the right', 'Сделай короткую рокировку: король на две клетки вправо', 'בצעו הצרחה קצרה: המלך שתי משבצות ימינה', 'Fais le petit roque : le roi deux cases vers la droite'],
  'castle-q': ['Castle long: move the king two squares to the left', 'Сделай длинную рокировку: король на две клетки влево', 'בצעו הצרחה ארוכה: המלך שתי משבצות שמאלה', 'Fais le grand roque : le roi deux cases vers la gauche'],
  centre: ['Start the game: put a pawn in the centre', 'Начни партию: поставь пешку в центр', 'התחילו את המשחק: רגלי למרכז', 'Commence la partie : mets un pion au centre'],
  develop: ['Bring out a knight or a bishop', 'Выведи коня или слона', 'הוציאו פרש או רץ', 'Sors un cavalier ou un fou'],
  guard: ['A cheaper piece attacks yours. Take it to a safe square', 'На твою фигуру напала фигура дешевле. Уведи её на безопасную клетку', 'כלי זול יותר תוקף את הכלי שלכם. העבירו אותו למשבצת בטוחה', 'Une pièce moins chère attaque la tienne. Mets-la sur une case sûre'],
  stopmate: ['Black threatens mate in one. Stop it', 'Чёрные грозят матом в один ход. Защитись', 'השחור מאיים במט במסע אחד. עצרו אותו', 'Les noirs menacent mat en un coup. Pare la menace'],
  battle: ['Get a pawn to the far end before Simba does', 'Доведи пешку до конца раньше Симбы', 'הביאו רגלי לסוף לפני סימבה', 'Amène un pion au bout avant Simba']
};
// why a move was not the answer
export const WRONG = {
  take: ['That piece is protected: you would lose yours. Find the one nobody guards.', 'Эту фигуру защищают: в ответ съедят твою. Найди ту, которую никто не охраняет.', 'הכלי הזה מוגן: יאכלו את שלכם בחזרה. מצאו את זה שאף אחד לא שומר עליו.', 'Cette pièce est protégée : tu perdrais la tienne. Trouve celle que personne ne garde.'],
  takeNone: ['Take a piece: move onto its square.', 'Нужно взять фигуру: встань на её клетку.', 'צריך לאכול כלי: עברו למשבצת שלו.', 'Il faut prendre une pièce : va sur sa case.'],
  safe: ['A piece of yours is still under attack. Look where the pawn hits.', 'Твоя фигура всё ещё под ударом. Посмотри, куда бьёт пешка.', 'כלי שלכם עדיין מותקף. בדקו לאן הרגלי מכה.', 'Une de tes pièces est encore attaquée. Regarde où frappe le pion.'],
  check: ['That is not check: the king is not attacked. Try again.', 'Это не шах: на короля никто не нападает. Попробуй ещё.', 'זה לא שח: אף אחד לא תוקף את המלך. נסו שוב.', 'Ce n’est pas échec : le roi n’est pas attaqué. Essaie encore.'],
  king: ['That saves the king too, but here step away with the king himself.', 'Так тоже можно спастись, но здесь уйди самим королём.', 'גם זה מציל, אבל כאן זוזו עם המלך עצמו.', 'Cela sauve aussi le roi, mais ici déplace le roi lui-même.'],
  block: ['That saves the king too, but here put a piece between the king and the rook.', 'Так тоже можно спастись, но здесь поставь фигуру между королём и ладьёй.', 'גם זה מציל, אבל כאן שימו כלי בין המלך לצריח.', 'Cela sauve aussi le roi, mais ici place une pièce entre le roi et la tour.'],
  capture: ['That saves the king too, but here capture the attacker.', 'Так тоже можно спастись, но здесь съешь нападающего.', 'גם זה מציל, אבל כאן אכלו את התוקף.', 'Cela sauve aussi le roi, mais ici prends l’attaquant.'],
  mate: ['Not mate yet: the king still has a way out. Try again.', 'Это ещё не мат: у короля есть спасение. Попробуй ещё.', 'זה עוד לא מט: למלך יש הצלה. נסו שוב.', 'Pas encore mat : le roi a une issue. Essaie encore.'],
  stale: ['Stalemate! The king is not in check and has no move: a draw. Find the mate.', 'Пат! Шаха нет, а ходить королю некуда: ничья. Найди мат.', 'פט! אין שח ולמלך אין לאן לזוז: תיקו. מצאו את המט.', 'Pat ! Le roi n’est pas en échec et n’a aucun coup : nulle. Trouve le mat.'],
  castle: ['That is not castling. Take the king and move him two squares toward the rook.', 'Это не рокировка. Возьми короля и поставь его на две клетки ближе к ладье.', 'זו לא הצרחה. קחו את המלך והזיזו אותו שתי משבצות לכיוון הצריח.', 'Ce n’est pas le roque. Prends le roi et avance-le de deux cases vers la tour.'],
  centre: ['Start with a pawn to the middle of the board: e4 or d4.', 'Начни пешкой в середину доски: на e4 или d4.', 'התחילו ברגלי למרכז הלוח: e4 או d4.', 'Commence par un pion au milieu de l’échiquier : e4 ou d4.'],
  develop: ['Now it is time for a knight or a bishop from the back row. The queen and the pawns wait.', 'Сейчас время коня или слона с последнего ряда. Ферзь и пешки подождут.', 'עכשיו הזמן לפרש או לרץ מהשורה האחורית. המלכה והרגלים מחכים.', 'C’est le moment d’un cavalier ou d’un fou de la dernière rangée. La dame et les pions attendent.'],
  developHang: ['On that square the piece will be taken. Choose a safe square.', 'На этой клетке фигуру съедят. Выбери безопасную клетку.', 'במשבצת הזו יאכלו את הכלי. בחרו משבצת בטוחה.', 'Sur cette case la pièce sera prise. Choisis une case sûre.'],
  guard: ['The piece is still under attack. A defender does not help here: the attacker is cheaper. Move it to a safe square.', 'Фигура всё ещё под ударом. Защитник тут не поможет: нападает фигура дешевле. Уведи её на безопасную клетку.', 'הכלי עדיין מותקף. מגן לא יעזור כאן: התוקף זול יותר. העבירו אותו למשבצת בטוחה.', 'La pièce est encore attaquée. Un défenseur n’aide pas ici : l’attaquant vaut moins. Mets-la sur une case sûre.'],
  stopmate: ['The mate is still there: the rook comes down to your first row. Give the king air or guard that row.', 'Мат остался: ладья спустится на твой первый ряд. Дай королю форточку или защити этот ряд.', 'המט עדיין שם: הצריח יורד לשורה הראשונה שלכם. תנו למלך אוויר או שמרו על השורה.', 'Le mat est toujours là : la tour descend sur ta première rangée. Donne de l’air au roi ou garde cette rangée.'],
  stopHang: ['The mate is stopped, but now a piece of yours can be taken. Find a calmer way.', 'Мат ты закрыл, но теперь твою фигуру можно съесть. Найди ход спокойнее.', 'עצרתם את המט, אבל עכשיו אפשר לאכול כלי שלכם. מצאו דרך רגועה יותר.', 'Le mat est paré, mais une de tes pièces peut être prise. Trouve un coup plus calme.'],
  castleSide: ['That is castling, but to the other side.', 'Это рокировка, но в другую сторону.', 'זו הצרחה, אבל לצד השני.', 'C’est bien un roque, mais de l’autre côté.']
};

const white = fen => fen.split(' ')[0] + ' w - - 0 1';
export const goFen = white;
export const taskKey = (lesson, step) => step.k === 'battle' ? 'battle' : step.k === 'q' ? step.want
  : /[a-z]/.test(step.fen) ? 'eat' : lesson.id === 'pawn' && step.stars[0][1] === '8' ? 'promo' : /P.*N|N.*P/.test(step.fen) ? 'jump' : step.stars.length > 1 ? 'stars' : 'star';

// ----- go steps -----
// the fewest moves that collect every star and eat every black piece (breadth-first; small boards only)
export function minMoves(fen, stars, limit = 60000) {
  const start = white(fen), key = (f, s) => f.split(' ')[0] + '|' + s.join(',');
  let queue = [[start, [...stars].sort()]], seen = new Set([key(start, stars)]), depth = 0;
  const c = new Chess('8/8/8/8/8/8/8/8 w - - 0 1', {skipValidation: true});
  while (queue.length && seen.size < limit) {
    const next = [];
    for (const [f, s] of queue) {
      if (!s.length && !/[a-z]/.test(f.split(' ')[0])) return depth;
      c.load(f, {skipValidation: true});
      for (const m of c.moves({verbose: true})) {
        if (m.promotion && m.promotion !== 'q') continue;
        const nf = white(m.after), ns = s.filter(x => x !== m.to), k = key(nf, ns);
        if (!seen.has(k)) { seen.add(k); next.push([nf, ns]); }
      }
    }
    queue = next; depth++;
  }
  return Infinity;
}
// the first move of a shortest way (for the hint and the demonstration); null when there is none within the limit
export function firstMove(fen, stars, limit = 25000) {
  const start = white(fen), key = (f, s) => f.split(' ')[0] + '|' + s.join(',');
  let queue = [[start, [...stars].sort(), null]]; const seen = new Set([key(start, stars)]);
  const c = new Chess('8/8/8/8/8/8/8/8 w - - 0 1', {skipValidation: true});
  while (queue.length && seen.size < limit) {
    const next = [];
    for (const [f, s, first] of queue) {
      if (!s.length && !/[a-z]/.test(f.split(' ')[0])) return first;
      c.load(f, {skipValidation: true});
      for (const m of c.moves({verbose: true})) {
        if (m.promotion && m.promotion !== 'q') continue;
        const nf = white(m.after), ns = s.filter(x => x !== m.to), k = key(nf, ns);
        if (!seen.has(k)) { seen.add(k); next.push([nf, ns, first || {from: m.from, to: m.to}]); }
      }
    }
    queue = next;
  }
  return null;
}
export const starsFor = (moves, par) => (moves <= par ? 3 : moves <= par + 2 ? 2 : 1);

// ----- q steps: is this move (already made on c) what the step asks? returns null when right, else a WRONG key -----
export function judge(step, c, m) {
  switch (step.want) {
    case 'take': return m.to === step.sq ? null : m.captured ? 'take' : 'takeNone';
    case 'safe': return [...alertsFor(c, m.color).values()].includes('danger') ? 'safe' : null;
    case 'check': return c.inCheck() ? null : 'check';
    case 'king': return m.piece === 'k' ? null : 'king';
    case 'block': return m.piece !== 'k' && !m.captured ? null : 'block';
    case 'capture': return m.captured ? null : 'capture';
    case 'centre': return m.piece === 'p' && (m.to === 'e4' || m.to === 'd4') ? null : 'centre';
    case 'develop': return !((m.piece === 'n' || m.piece === 'b') && m.from[1] === '1') ? 'develop' : alertsFor(c, m.color).get(m.to) === 'danger' ? 'developHang' : null;
    // the named piece (wherever it stands now) must be out of danger
    case 'guard': return alertsFor(c, m.color).get(m.from === step.sq ? m.to : step.sq) === 'danger' ? 'guard' : null;
    case 'stopmate': return c.moves().some(x => x.endsWith('#')) ? 'stopmate' : [...alertsFor(c, m.color).values()].includes('danger') ? 'stopHang' : null;
    case 'mate': return c.isCheckmate() ? null : 'mate';
    case 'nostale': return c.isCheckmate() ? null : c.isStalemate() ? 'stale' : 'mate';
    case 'castle-k': return m.flags.includes('k') ? null : m.flags.includes('q') ? 'castleSide' : 'castle';
    case 'castle-q': return m.flags.includes('q') ? null : m.flags.includes('k') ? 'castleSide' : 'castle';
  }
  return null;
}
// the moves that solve a q step (for the hint and the tests)
export function answers(step) {
  const c = new Chess(step.fen);
  return c.moves({verbose: true}).filter(m => { c.move(m); const ok = judge(step, c, m) === null; c.undo(); return ok; });
}

// ----- the pawn battle -----
// 'w' or 'b' has won, 'draw', or null while the game goes on (c: position after a move; last: that move)
export function battleResult(c, last) {
  if (last && last.promotion) return last.color;
  const board = c.fen().split(' ')[0];
  if (!/P/.test(board)) return 'b';
  if (!/p/.test(board)) return 'w';
  return c.moves().length ? null : 'draw';
}
// Simba's move: looks a few plies ahead, but not perfectly (a beginner should win some games)
export function battleMove(fen, rng = Math.random, depth = 3, noise = 6) {
  const c = new Chess(fen, {skipValidation: true});
  const value = side => { // pawns count more the further they have marched
    let v = 0; const rows = c.fen().split(' ')[0].split('/');
    rows.forEach((row, r) => { for (const ch of row) { if (ch === 'P') v += (7 - r) ** 2 + 4; else if (ch === 'p') v -= r ** 2 + 4; } });
    return side === 'w' ? v : -v;
  };
  const search = (d, last) => {
    const res = battleResult(c, last);
    if (res) return res === 'draw' ? 0 : res === c.turn() ? 900 + d : -900 - d;
    if (!d) return value(c.turn());
    let best = -Infinity;
    for (const m of c.moves({verbose: true})) { if (m.promotion && m.promotion !== 'q') continue; const mv = c.move(m); best = Math.max(best, -search(d - 1, mv)); c.undo(); }
    return best;
  };
  let pick = null, bestV = -Infinity;
  for (const m of c.moves({verbose: true})) {
    if (m.promotion && m.promotion !== 'q') continue;
    const mv = c.move(m); const v = -search(depth - 1, mv) + rng() * noise; c.undo();
    if (v > bestV) { bestV = v; pick = m; }
  }
  return pick;
}
