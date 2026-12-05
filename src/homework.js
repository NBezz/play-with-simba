// Coach's homework: the sets of positions senior coach Mikhail gives the pupils of the chess school,
// kept by date from the first one (27 October 2026), solved in the game and reported back to the coach.
// Two kinds: sets built into the game (below), and sets carried whole inside a link (#hw=…) that a coach makes
// in the coach's editor (#coach) and sends to the group: no server, no accounts, nothing stored outside the browser.
// No pupil's name is kept anywhere here.

// Topics, as the coach's book names them; [en, ru, he, fr].
export const TOPICS = {
  rook: ['The rook mates', 'Матует ладья', 'הצריח נותן מט', 'La tour fait mat'],
  queen: ['The queen mates', 'Матует ферзь', 'המלכה נותנת מט', 'La dame fait mat'],
  bishop: ['The bishop mates', 'Матует слон', 'הרץ נותן מט', 'Le fou fait mat'],
  queens: ['Mates with the queen', 'Маты ферзём', 'מטים במלכה', 'Mats avec la dame'],
  pawnFork: ['Pawn fork, level 2', 'Вилка пешкой, уровень 2', 'מזלג של רגלי, שלב 2', 'Fourchette de pion, niveau 2'],
  knightFork: ['Knight fork, level 2', 'Вилка конём, уровень 2', 'מזלג של פרש, שלב 2', 'Fourchette de cavalier, niveau 2']
};
// What each position asks: m1 mate in one; m2 mate in two; w play to win; a gain the advantage; d make a draw.
export const TASKS = ['m1', 'm2', 'w', 'a', 'd'];
export const isMate = task => task === 'm1' || task === 'm2';

// Exact mate search with chess.js (its SAN ends with # for a mate). matesIn1: the moves that mate now.
// keysIn2: the first moves after which every reply allows a mate (a mate at once is not counted as a key).
export const matesIn1 = c => c.moves({verbose: true}).filter(m => m.san.endsWith('#'));
export const forcesMate = c => {
  if (c.isGameOver()) return false;
  for (const r of c.moves({verbose: true})) {
    c.move(r);
    const ok = c.moves().some(x => x.endsWith('#'));
    c.undo();
    if (!ok) return false;
  }
  return true;
};
export function keysIn2(c, limit = Infinity) {
  const keys = [];
  for (const m of c.moves({verbose: true})) {
    if (m.san.endsWith('#')) continue;
    c.move(m);
    const ok = forcesMate(c);
    c.undo();
    if (ok) { keys.push(m); if (keys.length >= limit) break; }
  }
  return keys;
}

// Built-in sets, oldest first, dated by the day the coach sent them. `ch` is the chapter in the coach's book,
// `range` the place of these positions in it. Positions: [board and side to move, number in the coach's book,
// the book's solution (SAN), task if it differs from the set's]. Every one is checked by test/homework.mjs:
// a legal position; for a mate, the solution mates; for a fork, the engine finds the solution and wins with it.
import {safeText} from './transfer.js';
import {ADDED} from './homework-added.js';
const BUILT = [
  {id: '2026-10-27', date: '2026-10-27', ch: '1.1', topic: 'rook', task: 'm1', range: '1–5', positions: [
    ['4k3/8/4K3/8/8/8/R7/8 w', 3, 'Ra8#'], ['6k1/5ppp/8/8/8/6P1/5PK1/R7 w', 4, 'Ra8#'], ['6k1/5p1p/7P/8/8/6P1/2R4K/8 w', 5, 'Rc8#'],
    ['4k3/R7/8/8/8/3K4/8/7R w', 6, 'Rh8#'], ['k7/1pK5/8/8/8/7R/8/8 w', 7, 'Ra3#']]},
  {id: '2026-10-29', date: '2026-10-29', ch: '1.1', topic: 'rook', task: 'm1', range: '6–12', positions: [
    ['8/kppN4/8/8/8/1P6/1KP5/2R5 w', 8, 'Ra1#'], ['5rk1/5p2/5Bp1/8/8/8/5PK1/7R w', 9, 'Rh8#'], ['k1b5/p2R4/1pN5/8/8/1K6/8/8 w', 10, 'Rxa7#'],
    ['R7/8/8/8/8/5K2/7p/6k1 w', 11, 'Ra1#'], ['2r5/2p5/kpB5/8/2R5/1K6/8/8 w', 12, 'Ra4#'], ['2R5/5pkp/5Np1/6P1/8/8/6K1/8 w', 13, 'Rg8#'],
    ['4k3/7R/3KN3/8/8/8/8/8 w', 14, 'Re7#']]},
  {id: '2026-11-03', date: '2026-11-03', ch: '1.3', topic: 'bishop', task: 'm1', range: '1–6', positions: [
    ['7k/8/6K1/8/8/8/B6B/8 w', 35, 'Be5#'], ['kb6/8/1K6/8/8/7B/8/8 w', 36, 'Bg2#'], ['8/1K6/7B/2k5/2Pp4/3P4/8/q7 w', 37, 'Bf8#'],
    ['7k/8/6KN/B7/8/8/8/8 w', 38, 'Bc3#'], ['6bk/p6p/5b2/8/8/1P6/P1P4P/B6K w', 39, 'Bxf6#'],
    ['rnbqkbn1/ppppp3/8/6pr/3P1p2/3BPB2/PPP2PPP/R3K2R w', 40, 'Bg6#']]},
  {id: '2026-11-05-b', date: '2026-11-05', ch: '1.3', topic: 'bishop', task: 'm1', range: '7–12', positions: [
    ['8/7p/5B2/7P/3p4/3Pk1K1/8/q1N5 w', 42, 'Bg5#'], ['r2q1k1r/2p1nB1p/p2p1p2/bp2N3/4P3/2PP4/PP3PPP/R1Bb1RK1 w', 44, 'Bh6#'],
    ['3rb3/pqrk1ppB/1pp5/2P5/1P1P3N/P4R2/6PP/4R2K w', 45, 'Bf5#'], ['r1bk3r/p2p1pNp/n2B1n2/1p1NP2P/6P1/3P4/P1P1K3/q5b1 w', 41, 'Be7#'],
    ['r3R3/pppk2p1/7p/n4r2/8/3B2qP/P5P1/3R2K1 w', 43, 'Bb5#'], ['rnb2bkr/pppp3p/7B/3Pp3/2BP4/4KP2/PPP3q1/RN6 w', 46, 'd6#']]},
  {id: '2026-11-05-q', date: '2026-11-05', ch: '1.2', topic: 'queen', task: 'm1', range: '1–9', positions: [
    ['5k2/p7/5K2/8/8/8/Q7/8 w', 16, 'Qf7#'], ['5qk1/Q7/6K1/8/8/8/8/8 w', 17, 'Qh7#'], ['Q7/8/5pkp/8/4rqPK/8/8/8 w', 18, 'Qg8#'],
    ['4qrk1/5ppp/8/8/8/7P/1Q4PK/B7 w', 19, 'Qxg7#'], ['kr6/7Q/1P6/8/2K5/8/8/8 w', 20, 'Qa7#'], ['8/7K/Q7/4q3/8/7p/7p/7k w', 21, 'Qf1#'],
    ['7Q/8/8/8/4q3/3k4/1K2p3/8 w', 22, 'Qc3#'], ['1Q6/8/6p1/7p/6kP/6P1/5K2/q7 w', 23, 'Qc8#'],
    ['2r1R3/pbq2k1p/1p4pP/3pp3/B7/P1Q5/1P3PP1/6K1 w', 24, 'Qf3#']]},
  {id: '2026-11-10', date: '2026-11-10', ch: '1.2', topic: 'queen', task: 'm1', range: '10–18', positions: [
    ['2n2k2/p4pp1/Pp5r/1B4Q1/1q1p4/6Pp/1P3P1P/6K1 w', 25, 'Qd8#'], ['7r/1p1R3p/p3pkp1/Q7/2r1q2P/2P5/P4PP1/6K1 w', 26, 'Qg5#'],
    ['r1bqkbnr/1ppp1ppp/p1n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w', 30, 'Qxf7#'], ['r1bq2nr/pppnp1bp/3p1kp1/6N1/3PP3/8/PPP2PPP/RNBQK2R w', 32, 'Qf3#'],
    ['2Q5/8/8/1K1k4/8/p7/8/B5q1 w', 27, 'Qc6#'], ['r1b1k2r/4bppp/p1p2q2/8/8/8/PPPQ1P1P/2KRR3 w', 28, 'Qd8#'],
    ['q4rb1/3Q3r/6k1/8/Ppp5/1n2B1P1/1P5P/4RRK1 w', 29, 'Qg4#'], ['2rqk2N/1p3r2/4b2p/p5pQ/P2B4/8/1P3PPP/4R1K1 w', 31, 'Qxf7#'],
    ['r1bqr3/pppnbk1p/2p2ppB/8/3P4/5Q2/PPP1NPPP/R3K2R w', 33, 'Qb3#']]},
  {id: '2026-11-18', date: '2026-11-18', ch: '1.1.1', topic: 'pawnFork', task: 'w', range: '1–9', positions: [
    ['8/5p2/6p1/4kp2/8/4N1K1/r4P2/5R2 b', 121, 'f4+', 'a'], ['8/8/2pkp3/3p4/3R1K2/5P2/8/8 b', 135, 'e5+'],
    ['8/8/8/1p2rpkp/1R6/3K2P1/5P2/8 w', 164, 'f4+'], ['8/4r1k1/8/5PK1/6P1/8/8/8 w', 293, 'f6+'], ['8/4n1k1/1p2P3/4KP2/8/5N1p/8/8 w', 435, 'f6+'],
    ['2K5/8/5q1k/2P5/5PP1/8/8/8 w', 463, 'g5+'], ['8/8/1kp5/3p4/pK1R4/8/8/8 b', 619, 'c5+'], ['8/8/8/8/6k1/6pp/8/5R1K b', 826, 'g2+'],
    ['8/8/5p2/6pk/4P2p/5R1K/8/8 b', 979, 'g4+']]},
  {id: '2026-11-24', date: '2026-11-24', ch: '1.2.1', topic: 'knightFork', task: 'w', range: '2–11', positions: [
    ['8/bP6/5r2/8/8/2PKN3/5k2/8 w', 123, 'Ng4+'], ['8/8/p1p5/P1N3k1/3r4/1K6/8/8 w', 159, 'Ne6+'], ['8/8/7k/P4p2/3R1n2/1P6/8/6K1 b', 179, 'Ne2+'],
    ['Q7/8/1K6/8/5Np1/2k5/8/2q5 w', 814, 'Ne2+'], ['7k/1n5p/R7/P7/8/3K4/8/8 b', 931, 'Nc5+', 'd'], ['4n3/1k6/1p6/3P3R/P3K3/8/8/8 b', 1068, 'Nf6+', 'd'],
    ['8/8/8/6kp/6n1/3R3K/8/8 b', 1114, 'Nf2+'], ['8/6k1/3N4/8/3KP3/6r1/8/8 w', 1120, 'Nf5+'], ['3r4/8/3N4/2P1k3/8/5P2/4K3/8 w', 1125, 'Nf7+']]},
  {id: '2026-11-26', date: '2026-11-26', ch: '1.2.1', topic: 'knightFork', task: 'w', range: '12–22', positions: [
    ['8/3q3k/6p1/4p3/4N3/5P2/6K1/8 w', 1145, 'Nf6+'], ['8/8/2p5/4P1k1/5n2/2K5/6p1/6R1 b', 1204, 'Ne2+'], ['2n5/1R3p2/5k2/3P2p1/2K5/8/8/8 b', 1245, 'Nd6+'],
    ['8/8/8/1k1bR3/3n4/8/8/6K1 b', 1269, 'Nf3+'], ['8/8/7k/2R4p/1n6/4P1P1/5K2/8 b', 1393, 'Nd3+'], ['8/6k1/5n2/r7/5K1P/4R3/8/8 b', 1417, 'Nd5+'],
    ['8/8/5p2/8/2KPkP2/3N3r/8/8 w', 1457, 'Nf2+'], ['8/8/2r3k1/7p/7P/3N4/6PK/8 w', 1486, 'Ne5+'], ['6k1/1R3r2/6p1/8/6N1/8/2K5/8 w', 1507, 'Nh6+'],
    ['8/8/4k3/2pNB2r/4K1p1/8/8/8 w', 2050, 'Nf4+'], ['8/2nk4/4p3/8/1R4P1/4K3/8/8 b', 2096, 'Nd5+']]},
  {id: '2026-12-03', date: '2026-12-03', ch: '1.2', topic: 'queens', task: 'm1', range: '1–14', positions: [
    ['8/8/6q1/8/8/5k2/7K/8 b', 36, 'Qg2#'], ['2K5/1P6/2k5/q7/8/8/8/8 b', 37, 'Qc7#'], ['8/8/8/8/5Q2/8/p5K1/k7 w', 38, 'Qc1#'],
    ['1Q6/2K5/k7/8/8/8/8/8 w', 39, 'Qb6#'], ['8/8/8/8/8/4K3/5Q1p/7k w', 40, 'Qf1#'], ['8/8/6Q1/5K2/6nk/8/8/8 w', 41, 'Qxg4#'],
    ['8/8/8/7K/2Q5/8/p7/k7 w', 42, 'Qc1#'], ['7K/5q1P/8/8/8/8/k7/8 b', 43, 'Qf8#'], ['K7/3q4/2k5/8/8/8/8/8 b', 44, 'Qb7#'],
    ['8/K1k5/P7/1q6/8/8/8/8 b', 45, 'Qb8#'], ['8/8/8/8/4p3/5k2/1q6/6K1 b', 46, 'Qg2#'], ['6Q1/8/5k2/8/8/7K/4Q3/8 w', 47, 'Qee6#'],
    ['8/8/8/8/6Q1/5K2/7k/8 w', 50, 'Qg2#'], ['7k/Q7/5K2/8/8/8/8/8 w', 58, 'Qg7#']]}
];
// the built-in sets and the ones added from the coach's links, oldest first
export const HOMEWORK = [...BUILT, ...ADDED].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
export const taskOf = (set, p) => p[3] || set.task;
export const homeworkById = id => HOMEWORK.find(s => s.id === id) || null;

// A set carried in a link: {t: title, d: date, p: ["board side task", …]} as base64url of UTF-8 JSON.
const MAX = 60;
const POS = /^[1-8pnbrqkPNBRQK/]{15,71} [wb]$/;
export function encodeSet({title, date, positions}) {
  const p = positions.slice(0, MAX).map(([fen, task]) => fen + (task && task !== 'm1' ? ' ' + task : ''));
  const json = JSON.stringify({t: String(title || '').slice(0, 80), d: String(date || '').slice(0, 10), p});
  const bytes = new TextEncoder().encode(json);
  let bin = ''; for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
// Returns null for anything that is not a well-formed set; the positions are checked again when loaded.
export function decodeSet(code) {
  try {
    if (!/^[A-Za-z0-9_-]{8,8000}$/.test(code)) return null;
    const bin = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
    const d = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
    if (!d || !Array.isArray(d.p) || !d.p.length) return null;
    const positions = d.p.slice(0, MAX).map(x => {
      if (typeof x !== 'string') return null;
      const [board, side, task = 'm1'] = x.split(' ');
      return POS.test(board + ' ' + side) && TASKS.includes(task) ? [board + ' ' + side, task] : null;
    }).filter(Boolean);
    if (!positions.length) return null;
    return {title: typeof d.t === 'string' ? safeText(d.t, 60) : '', date: typeof d.d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d.d) ? d.d : '', positions};
  } catch { return null; }
}
export const fullFen = p => p + ' - - 0 1';

// A short article about the coach. His own results come from the federation's records and FIDE; the pupils'
// national first places and their World and European youth championships were stated by the club. No pupil is named.
export const COACH = {
  title: ['The coach: Michael Iskhakov', 'Тренер: Михаил Исхаков', 'המאמן: מיכאל איסחקוב', 'L’entraîneur : Mikhaïl Iskhakov'],
  paras: [
    ['Michael Iskhakov is the head coach of the Tsameret-Duna chess club in Ashdod and has been coaching for about 20 years. His pupils have taken first places at national competitions in Israel and played at the World and European championships in the children’s age groups.',
      'Михаил Исхаков работает старшим тренером шахматного клуба «Цамерет-Дюна» в Ашдоде и тренирует уже около 20 лет. Его ученики занимали первые места на всеизраильских соревнованиях и выступали на чемпионатах мира и Европы в детских категориях.',
      'מיכאל איסחקוב הוא המאמן הראשי של מועדון השחמט צמרת־דיונה באשדוד ומאמן כבר כ־20 שנה. תלמידיו זכו במקומות ראשונים בתחרויות ארציות בישראל והשתתפו באליפויות העולם ואירופה בקטגוריות הגיל של הילדים.',
      'Mikhaïl Iskhakov est l’entraîneur principal du club d’échecs Tsameret-Duna à Ashdod et entraîne depuis une vingtaine d’années. Ses élèves ont remporté des premières places dans des compétitions nationales en Israël et ont participé aux championnats du monde et d’Europe dans les catégories jeunes.'],
    ['In 2019 one of his pupils played at the European Youth Championship in Bratislava in the under-8 section. In 2020 she won the under-9 section of the southern semi-final of the Israeli championship and reached the national final. In October 2026, at the Autumn children’s tournament in Ashdod, three of the club’s pupils made the podium: one first place and two second places.',
      'В 2019 году ученица Михаила играла на чемпионате Европы среди юных шахматистов в Братиславе в категории до 8 лет. В 2020 году она выиграла категорию до 9 лет в южном полуфинале чемпионата Израиля и вышла в национальный финал. В октябре 2026 года на детском турнире «Осень» в Ашдоде трое учеников клуба поднялись на пьедестал: одно первое и два вторых места.',
      'ב־2019 שיחקה אחת מתלמידותיו באליפות אירופה לנוער בברטיסלבה בקטגוריה עד גיל 8. ב־2020 היא זכתה בקטגוריה עד גיל 9 בחצי הגמר הדרומי של אליפות ישראל ועלתה לגמר הארצי. באוקטובר 2026, בתחרות הסתיו לילדים באשדוד, עלו שלושה מתלמידי המועדון על הפודיום: מקום ראשון אחד ושני מקומות שניים.',
      'En 2019, l’une de ses élèves a disputé le championnat d’Europe de la jeunesse à Bratislava, chez les moins de 8 ans. En 2020, elle a remporté la catégorie des moins de 9 ans de la demi-finale sud du championnat d’Israël et s’est qualifiée pour la finale nationale. En octobre 2026, au tournoi d’automne pour enfants d’Ashdod, trois élèves du club sont montés sur le podium : une première place et deux deuxièmes.'],
    ['Since 2016 Michael has held the FIDE Instructor coaching title, and in Israel the national grade of senior candidate master. He still plays himself: he won the Ashkelon open youth championship and has twice won the main section of the Ashkelon open championship without losing a game, in 2022 with 8 points out of 9. His FIDE standard rating is 2205 (December 2026).',
      'С 2016 года у Михаила тренерское звание FIDE Instructor, в Израиле у него разряд старшего кандидата в мастера. Он и сам продолжает играть: выиграл открытое юношеское первенство Ашкелона, а потом дважды без единого поражения побеждал в основном турнире открытого чемпионата Ашкелона, в 2022 году с результатом 8 из 9. Рейтинг FIDE в классических шахматах 2205 (декабрь 2026 года).',
      'משנת 2016 מיכאל נושא בתואר המאמן FIDE Instructor, ובישראל בדרגה הלאומית מועמד בכיר לאמן. הוא ממשיך לשחק בעצמו: זכה באליפות אשקלון הפתוחה לנוער, ופעמיים ניצח בלי אף הפסד בתחרות הראשית של אליפות אשקלון הפתוחה, ב־2022 עם 8 נקודות מתוך 9. הדירוג שלו ב־FIDE בשחמט קלאסי הוא 2205 (דצמבר 2026).',
      'Depuis 2016, Mikhaïl porte le titre d’entraîneur FIDE Instructor et, en Israël, le grade national de candidat maître senior. Il joue toujours lui-même : il a gagné le championnat open jeunes d’Ashkelon, puis remporté deux fois sans aucune défaite le tournoi principal de l’open d’Ashkelon, en 2022 avec 8 points sur 9. Son classement FIDE en cadence classique est de 2205 (décembre 2026).'],
    ['Here you will find, by date, the homework Michael gives the school’s pupils, starting from 27 October 2026.',
      'Здесь по датам собраны задания, которые Михаил даёт ученикам школы, начиная с 27 октября 2026 года.',
      'כאן מרוכזות לפי תאריכים המשימות שמיכאל נותן לתלמידי בית הספר, החל מ־27 באוקטובר 2026.',
      'Retrouvez ici, par date, les devoirs que Mikhaïl donne aux élèves de l’école depuis le 27 octobre 2026.']
  ],
  fide: 'https://ratings.fide.com/profile/2807467',
  press: 'https://www.kan-ashdod.co.il/news/173378',
  page: 'chess-iskhakov'
};
