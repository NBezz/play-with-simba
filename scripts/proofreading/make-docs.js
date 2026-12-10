// Four Word files for live proofreaders, one per language, with the same row numbers in all four.
const fs = require('fs');
const {Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ShadingType, BorderStyle,
  AlignmentType, HeadingLevel, Footer, PageNumber, LevelFormat, TableLayoutType} = require('docx');

const rows = JSON.parse(fs.readFileSync('/tmp/proof/rows.json', 'utf8'));
const L = ['en', 'ru', 'he', 'fr'];
const OUT = process.argv[2] || '/tmp/proof/out';
fs.mkdirSync(OUT, {recursive: true});

const PIECES = [['pawn', 'пешка', 'רגלי', 'pion'], ['knight', 'конь', 'פרש', 'cavalier'], ['bishop', 'слон', 'רץ', 'fou'],
  ['rook', 'ладья', 'צריח', 'tour'], ['queen', 'ферзь', 'מלכה', 'dame'], ['king', 'король', 'מלך', 'roi']];

const W = {
  file: ['Play with Simba - proofreading (English).docx', 'Играй с Симбой - вычитка (русский).docx',
    'משחקים עם סימבה - הגהה (עברית).docx', 'Joue avec Simba - relecture (français).docx'],
  title: ['Play with Simba: the game’s texts for proofreading', '«Играй с Симбой»: тексты игры для вычитки',
    '"משחקים עם סימבה": הטקסטים של המשחק להגהה', '« Joue avec Simba » : les textes du jeu à relire'],
  sub: n => [`English · version 171 · 8 December 2026 · ${n} lines`, `Русский язык · версия 171 · 8 декабря 2026 · ${n} строк`,
    `עברית · גרסה 171 · 8 בדצמבר 2026 · ${n} שורות`, `Français · version 171 · 8 décembre 2026 · ${n} lignes`],
  about: [
    'Play with Simba is a free chess game by the Tsameret-Duna chess club in Ashdod, for children aged 6 to 12: a website and an app for iPhone and Android. Simba, the club’s ginger cat, plays, explains and encourages.',
    '«Играй с Симбой» это бесплатная шахматная игра шахматного клуба «Цамерет-Дюна» в Ашдоде для детей от 6 до 12 лет: сайт и приложение для iPhone и Android. Играет, объясняет и подбадривает рыжий кот клуба Симба.',
    '"משחקים עם סימבה" הוא משחק שחמט חינמי של מועדון השחמט צמרת־דיונה באשדוד, לילדים בגילאי 6 עד 12: אתר ואפליקציה ל־iPhone ול־Android. סימבה, החתול הג׳ינג׳י של המועדון, משחק, מסביר ומעודד.',
    '« Joue avec Simba » est un jeu d’échecs gratuit du club Tsameret-Duna d’Ashdod, pour les enfants de 6 à 12 ans : un site et une application pour iPhone et Android. Simba, le chat roux du club, joue, explique et encourage.'],
  checkH: ['What to check', 'Что проверить', 'מה לבדוק', 'Ce qu’il faut vérifier'],
  check: [
    ['Spelling, grammar and punctuation.', 'Does it sound natural and clear to a child of 6 to 12? Simple words are better than correct but bookish ones.',
      'Chess words: the same term everywhere (the piece names the game uses are below).', 'The way the player is addressed: mark the places where it changes.'],
    ['Орфографию, грамматику и пунктуацию.', 'Звучит ли фраза естественно и понятно ребёнку от 6 до 12 лет? Простое слово лучше правильного, но книжного.',
      'Шахматные слова: один и тот же термин везде (названия фигур, принятые в игре, ниже).', 'Обращение к игроку (на «ты» или на «вы»): отметьте места, где оно меняется.'],
    ['כתיב, דקדוק ופיסוק.', 'האם המשפט נשמע טבעי וברור לילד בן 6 עד 12? מילה פשוטה עדיפה על מילה נכונה אבל גבוהה.',
      'מונחי שחמט: אותו מונח בכל מקום (שמות הכלים שבמשחק מופיעים למטה).', 'הפנייה לשחקן (זכר, נקבה או צורה כפולה): סמנו מקומות שבהם היא משתנה.'],
    ['L’orthographe, la grammaire et la ponctuation.', 'La phrase est-elle naturelle et claire pour un enfant de 6 à 12 ans ? Un mot simple vaut mieux qu’un mot correct mais livresque.',
      'Le vocabulaire des échecs : le même terme partout (les noms des pièces du jeu sont ci-dessous).', 'Le tutoiement ou le vouvoiement : signalez les endroits où il change.']],
  keepH: ['Please do not change', 'Что не менять', 'מה לא לשנות', 'À ne pas modifier'],
  keep: [
    ['Text in curly brackets, like {n}, {A} or {…}: the game puts a number, a piece or a square there. It is shown in blue.',
      'Chess moves and squares (e4, Nf3, 28...Qxc6), names of people and of tournaments.'],
    ['Текст в фигурных скобках, например {n}, {A} или {…}: туда игра подставляет число, фигуру или клетку. Он выделен синим.',
      'Шахматные ходы и клетки (e4, Nf3, 28...Qxc6), имена людей и названия турниров.'],
    ['טקסט בסוגריים מסולסלים, כמו {n}, {A} או {…}: במקום הזה המשחק מכניס מספר, כלי או משבצת. הוא מסומן בכחול.',
      'מסעים ומשבצות בשחמט (e4, Nf3, 28...Qxc6), שמות של אנשים ושל טורנירים.'],
    ['Le texte entre accolades, comme {n}, {A} ou {…} : le jeu y met un nombre, une pièce ou une case. Il est en bleu.',
      'Les coups et les cases (e4, Nf3, 28...Qxc6), les noms de personnes et de tournois.']],
  howH: ['How to mark corrections', 'Как отмечать исправления', 'איך לסמן תיקונים', 'Comment noter les corrections'],
  how: [
    ['If a line is fine, leave the right column empty.', 'If something should change, write the corrected line in full, or a comment, in the right column. Do not change the line numbers: they tell us where the text lives in the game.',
      'You may also edit the text itself with Track Changes switched on in Word.', 'Most urgent: sections 1 and 2 (store pages and privacy), needed before the game goes to the App Store and Google Play. The last section, the game archive, is optional.'],
    ['Если строка в порядке, оставьте правую колонку пустой.', 'Если нужно исправить, впишите в правую колонку исправленную строку целиком или комментарий. Номера строк не меняйте: по ним мы найдём текст в игре.',
      'Можно править и прямо в тексте, включив в Word режим исправлений.', 'Срочнее всего разделы 1 и 2 (страницы магазинов и конфиденциальность): они нужны до публикации в App Store и Google Play. Последний раздел, архив партий, необязательный.'],
    ['אם השורה תקינה, השאירו את העמודה השמאלית ריקה.', 'אם צריך לתקן, כתבו בעמודה השמאלית את השורה המתוקנת במלואה, או הערה. אל תשנו את מספרי השורות: לפיהם נמצא את הטקסט במשחק.',
      'אפשר גם לתקן ישירות בטקסט כשמצב "עקוב אחר שינויים" ב־Word פועל.', 'הכי דחוף: פרקים 1 ו־2 (דפי החנויות ומדיניות הפרטיות), שנדרשים לפני הפרסום ב־App Store וב־Google Play. הפרק האחרון, ארכיון המשחקים, הוא רשות.'],
    ['Si une ligne est correcte, laissez la colonne de droite vide.', 'S’il faut corriger, écrivez dans la colonne de droite la ligne corrigée en entier, ou un commentaire. Ne changez pas les numéros : ils nous indiquent où se trouve le texte dans le jeu.',
      'Vous pouvez aussi corriger directement dans le texte, avec le suivi des modifications de Word activé.', 'Le plus urgent : les parties 1 et 2 (pages des boutiques et confidentialité), nécessaires avant la publication sur l’App Store et Google Play. La dernière partie, les archives des parties, est facultative.']],
  piecesH: ['Piece names used in the game', 'Названия фигур, принятые в игре', 'שמות הכלים במשחק', 'Noms des pièces dans le jeu'],
  enNote: ['', '', 'מתחת לכל שורה מופיע באפור הנוסח באנגלית, רק להבנת ההקשר.', 'Sous chaque ligne figure en gris la version anglaise, seulement pour le contexte.'],
  thanks: ['Thank you! Your help makes the game better for the children of the club.', 'Спасибо! Ваша помощь делает игру лучше для детей клуба.',
    'תודה! העזרה שלכם הופכת את המשחק לטוב יותר בשביל ילדי המועדון.', 'Merci ! Votre aide rend le jeu meilleur pour les enfants du club.'],
  colN: ['No.', '№', 'מס׳', 'N°'],
  colText: ['Text', 'Текст', 'טקסט', 'Texte'],
  colFix: ['Correction or comment', 'Исправление или комментарий', 'תיקון או הערה', 'Correction ou commentaire'],
  page: ['Page', 'Стр.', 'עמוד', 'Page'],
  of: ['of', 'из', 'מתוך', 'sur'],
};
const SEC = {
  store: ['App Store and Google Play pages', 'Страницы в App Store и Google Play', 'דפי האפליקציה ב־App Store וב־Google Play', 'Pages de l’App Store et de Google Play'],
  privacy: ['Privacy policy', 'Политика конфиденциальности', 'מדיניות פרטיות', 'Politique de confidentialité'],
  ui: ['The game: buttons, messages and hints', 'Игра: кнопки, сообщения и подсказки', 'המשחק: כפתורים, הודעות ורמזים', 'Le jeu : boutons, messages et indices'],
  city: ['Mini game “City on the Board”', 'Мини-игра «Город на доске»', 'מיני משחק "עיר על הלוח"', 'Mini-jeu « La Ville sur l’échiquier »'],
  learn: ['Course “From zero”', 'Курс «С нуля»', 'קורס "מאפס"', 'Cours « De zéro »'],
  homework: ['Coach’s homework', 'Задания тренера', 'משימות מהמאמן', 'Devoirs de l’entraîneur'],
  simba: ['Simba speaks: stories and remarks', 'Симба говорит: истории и реплики', 'סימבה מדבר: סיפורים ומשפטים', 'Simba parle : histoires et répliques'],
  explain: ['Simba explains a move (with blanks the game fills in)', 'Симба объясняет ход (с пропусками, которые заполняет игра)', 'סימבה מסביר מסע (עם מקומות שהמשחק ממלא)', 'Simba explique un coup (avec des blancs que le jeu remplit)'],
  openings: ['Openings and chess themes', 'Дебюты и шахматные темы', 'פתיחות ונושאים בשחמט', 'Ouvertures et thèmes d’échecs'],
  archive: ['Game archive and tournament puzzles (optional)', 'Архив партий и задачи турнира (необязательно)', 'ארכיון משחקים וחידות מהטורניר (רשות)', 'Archives des parties et problèmes du tournoi (facultatif)'],
};
const ORDER = ['store', 'privacy', 'ui', 'city', 'learn', 'homework', 'simba', 'explain', 'openings', 'archive'];

const FONT = 'Arial';
const BLUE = '1F5FBF', GREY = '7A7A7A', LINE = 'BFC5CC', HEAD = 'E8EEF4';
const PAGE_W = 11906, MARGIN = 1134, CONTENT = PAGE_W - 2 * MARGIN;   // A4, 2 cm margins
const COLS = [760, 5200, CONTENT - 760 - 5200];

function build(li) {
  const rtl = L[li] === 'he';
  const lang = L[li];
  const P = (children, o = {}) => new Paragraph({bidirectional: rtl, alignment: rtl ? AlignmentType.START : AlignmentType.LEFT, ...o, children});
  const R = (text, o = {}) => new TextRun({text, font: FONT, rightToLeft: rtl, ...o});
  // a text with the game's blanks ({n}, {A}, {…}) in blue
  const runs = (text, o = {}) => text.split(/(\{[^}]*\})/).filter(Boolean).map(s => /^\{[^}]*\}$/.test(s)
    ? R(s, {...o, color: BLUE, bold: true}) : R(s, o));
  const border = {style: BorderStyle.SINGLE, size: 4, color: LINE};
  const borders = {top: border, bottom: border, left: border, right: border};
  const cell = (children, w, o = {}) => new TableCell({children, width: {size: w, type: WidthType.DXA}, borders,
    margins: {top: 60, bottom: 60, left: 100, right: 100}, ...o});

  const body = [];
  body.push(P([R(W.title[li], {bold: true, size: 36})], {spacing: {after: 120}}));
  body.push(P([R(W.sub(rows.length)[li], {color: GREY, size: 22})], {spacing: {after: 240}}));
  body.push(P([R(W.about[li], {size: 22})], {spacing: {after: 200}}));
  const list = (items) => items.map(t => new Paragraph({bidirectional: rtl, alignment: rtl ? AlignmentType.START : AlignmentType.LEFT,
    numbering: {reference: 'dots', level: 0}, spacing: {after: 60}, children: runs(t, {size: 22})}));
  for (const [h, items] of [[W.checkH, W.check], [W.keepH, W.keep], [W.howH, W.how]]) {
    body.push(new Paragraph({heading: HeadingLevel.HEADING_2, bidirectional: rtl, alignment: rtl ? AlignmentType.START : AlignmentType.LEFT, children: [R(h[li])]}));
    body.push(...list(items[li]));
  }
  body.push(new Paragraph({heading: HeadingLevel.HEADING_2, bidirectional: rtl, alignment: rtl ? AlignmentType.START : AlignmentType.LEFT, children: [R(W.piecesH[li])]}));
  body.push(P([R(PIECES.map(p => p[li]).join(' · '), {size: 22})], {spacing: {after: 120}}));
  if (W.enNote[li]) body.push(P([R(W.enNote[li], {color: GREY, size: 20})], {spacing: {after: 120}}));
  body.push(P([R(W.thanks[li], {italics: true, size: 22})], {spacing: {before: 120, after: 120}}));

  ORDER.forEach((sec, si) => {
    const part = rows.filter(r => r.sec === sec);
    if (!part.length) return;
    body.push(new Paragraph({heading: HeadingLevel.HEADING_1, bidirectional: rtl, alignment: rtl ? AlignmentType.START : AlignmentType.LEFT,
      pageBreakBefore: true, children: [R(`${si + 1}. ${SEC[sec][li]}`)]}));
    const head = new TableRow({tableHeader: true, children: [W.colN, W.colText, W.colFix].map((c, i) => cell([P([R(c[li], {bold: true, size: 20})])], COLS[i],
      {shading: {type: ShadingType.CLEAR, fill: HEAD, color: 'auto'}}))});
    const trs = part.map(r => {
      const text = r.texts[li] || '';
      const inner = [P(runs(text, {size: 22}))];
      // the English line under the text, only to show the meaning (Hebrew and French sets)
      if ((lang === 'he' || lang === 'fr') && r.texts[0] && r.texts[0] !== text)
        inner.push(new Paragraph({bidirectional: false, alignment: rtl ? AlignmentType.START : AlignmentType.LEFT, spacing: {before: 40},
          children: [new TextRun({text: 'EN: ' + r.texts[0], font: FONT, size: 17, color: GREY})]}));
      return new TableRow({cantSplit: true, children: [
        cell([P([R(String(r.id), {size: 18, color: GREY})])], COLS[0]),
        cell(inner, COLS[1]),
        cell([P([R('')])], COLS[2]),
      ]});
    });
    body.push(new Table({width: {size: CONTENT, type: WidthType.DXA}, columnWidths: COLS, layout: TableLayoutType.FIXED,
      visuallyRightToLeft: rtl, rows: [head, ...trs]}));
  });

  const footer = new Footer({children: [new Paragraph({alignment: AlignmentType.CENTER, bidirectional: rtl, children: [
    R(`${W.page[li]} `, {size: 18, color: GREY}), new TextRun({children: [PageNumber.CURRENT], font: FONT, size: 18, color: GREY, rightToLeft: rtl}),
    R(` ${W.of[li]} `, {size: 18, color: GREY}), new TextRun({children: [PageNumber.TOTAL_PAGES], font: FONT, size: 18, color: GREY, rightToLeft: rtl})]})]});

  return new Document({
    creator: 'Tsameret HaShivyon', title: W.title[li],
    styles: {
      default: {document: {run: {font: FONT, size: 22}}},
      paragraphStyles: [
        {id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true,
          run: {font: FONT, size: 30, bold: true, color: '1F3A5F'}, paragraph: {spacing: {before: 120, after: 200}, keepNext: true, outlineLevel: 0}},
        {id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true,
          run: {font: FONT, size: 24, bold: true, color: '1F3A5F'}, paragraph: {spacing: {before: 200, after: 80}, keepNext: true, outlineLevel: 1}},
      ],
    },
    numbering: {config: [{reference: 'dots', levels: [{level: 0, format: LevelFormat.BULLET, text: '•', alignment: rtl ? AlignmentType.START : AlignmentType.LEFT,
      style: {paragraph: {indent: {start: 400, hanging: 260}}}}]}]},
    sections: [{properties: {page: {margin: {top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN}}}, footers: {default: footer}, children: body}],
  });
}

(async () => {
  for (let li = 0; li < 4; li++) {
    const buf = await Packer.toBuffer(build(li));
    fs.writeFileSync(`${OUT}/${W.file[li]}`, buf);
    console.log(W.file[li], buf.length);
  }
})();
