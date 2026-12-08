// Simba explains a move in words: what it does (mate, a fork, a pin, a free capture, a threat of mate, saving a
// piece) and what is wrong with a move (it leaves a piece to be taken, it allows mate). Simple rules a child can
// check on the board, the same ones as the threat map (src/alerts.js); not an engine's verdict.
import {Chess} from 'chess.js';
import {alertsFor, VALUE} from './alerts.js';

const LANGS = ['en', 'ru', 'he', 'fr'];
// piece names as the subject of a sentence and as its object
const NAMES = {
  en: {s: {p: 'the pawn', n: 'the knight', b: 'the bishop', r: 'the rook', q: 'the queen', k: 'the king'}},
  ru: {s: {p: 'пешка', n: 'конь', b: 'слон', r: 'ладья', q: 'ферзь', k: 'король'}, o: {p: 'пешку', n: 'коня', b: 'слона', r: 'ладью', q: 'ферзя', k: 'короля'}},
  he: {s: {p: 'הרגלי', n: 'הפרש', b: 'הרץ', r: 'הצריח', q: 'המלכה', k: 'המלך'}},
  fr: {s: {p: 'le pion', n: 'le cavalier', b: 'le fou', r: 'la tour', q: 'la dame', k: 'le roi'}}
};
// {P} the piece that moves, {A} and {B} the pieces it concerns ({As}: as a subject), {sq} a square
const TEXT = {
  mate: ['This is checkmate.', 'Это мат.', 'זה מט.', 'C’est mat.'],
  backRank: ['Checkmate on the back rank: the king is shut in by his own pieces.', 'Мат по последней горизонтали: короля заперли свои же фигуры.', 'מט בשורה האחרונה: המלך כלוא מאחורי הכלים שלו.', 'Mat du couloir : le roi est enfermé par ses propres pièces.'],
  skewer: ['A skewer: {A} has to move away, and then {B} behind it is attacked.', 'Сквозной удар: уходит {As}, и под ударом оказывается {Bs} позади.', 'שיפוד: {A} חייב לזוז, ואז {B} שמאחוריו מותקף.', 'Une enfilade : {A} doit s’écarter, et {B} derrière lui est attaqué.'],
  pinWin: ['The pin wins {A}: it cannot move away, the king is behind it.', 'Связка выигрывает {A}: уйти нельзя, позади король.', 'הריתוק מרוויח את {A}: אי אפשר לזוז, המלך מאחור.', 'Le clouage gagne {A} : impossible de bouger, le roi est derrière.'],
  noGuard: ['The defender is taken: now {B} has no protection.', 'Защитник взят: теперь {Bs} без защиты.', 'המגן נאכל: עכשיו {B} בלי הגנה.', 'Le défenseur est pris : {B} n’a plus de protection.'],
  deflect: ['A deflection: if {A} takes, it leaves its post and mate follows.', 'Отвлечение: если {As} возьмёт, защита уйдёт и будет мат.', 'הסחה: אם {A} יאכל, ההגנה תיעלם ויבוא מט.', 'Une déviation : si {A} prend, il quitte son poste et le mat suit.'],
  fork: ['{P} attacks {A} and {B} at once: a fork.', '{P} нападает сразу на {A} и {B}: вилка.', 'מזלג של {P}: גם על {A} וגם על {B}.', '{P} attaque à la fois {A} et {B} : une fourchette.'],
  free: ['{P} takes {A} for free: nobody protects it.', '{P} берёт {A} даром: защиты нет.', 'אכילה בחינם של {A}: אין הגנה.', '{P} prend {A} gratuitement : rien ne le protège.'],
  win: ['{P} takes {A}, which is worth more.', '{P} берёт {A}: это выгодный размен.', 'חילוף משתלם: {A} שווה יותר.', '{P} prend {A}, qui vaut plus.'],
  pin: ['A pin: if {A} moves away, {B} comes under attack.', 'Связка: если уйдёт {As}, под ударом окажется {Bs}.', 'ריתוק: {A} ו{B} על קו אחד.', 'Un clouage : si {A} s’en va, {B} est attaqué.'],
  double: ['A double check: two pieces attack the king at once, so only a king move saves him.', 'Двойной шах: на короля нападают сразу две фигуры, спасает только ход королём.', 'שח כפול: שני כלים תוקפים את המלך בבת אחת, ורק מסע של המלך מציל.', 'Échec double : deux pièces attaquent le roi en même temps, seul un coup du roi le sauve.'],
  discover: ['A discovered attack: the piece steps aside and {P} behind it attacks {A}.', 'Вскрытое нападение: фигура отходит, и {P} позади неё нападает на {A}.', 'התקפה מתגלה: הכלי זז, ונפתחת התקפה של {P} על {A}.', 'Attaque à la découverte : la pièce s’écarte et {P}, derrière elle, attaque {A}.'],
  trap: ['A trap: {A} cannot get away, every square it can reach is attacked.', 'Ловушка: {As} не может уйти, все клетки под ударом.', 'מלכודת: {A} בלי אף משבצת בטוחה.', 'Un piège : {A} ne peut pas s’échapper, toutes ses cases sont attaquées.'],
  mateThreat: ['It threatens mate on the next move.', 'Грозит мат следующим ходом.', 'המסע מאיים במט במסע הבא.', 'Il menace mat au prochain coup.'],
  check: ['It gives check.', 'Это шах.', 'זה שח.', 'C’est échec.'],
  save: ['{P} gets away from the attack.', '{P} уходит из-под удара.', 'בריחה מהתקפה: {P}.', '{P} échappe à l’attaque.'],
  guard: ['The move protects {A}.', 'Ход защищает {A}.', 'המסע מגן על {A}.', 'Le coup protège {A}.'],
  promote: ['The pawn becomes a queen.', 'Пешка превращается в ферзя.', 'הרגלי הופך למלכה.', 'Le pion devient une dame.'],
  castle: ['The king hides behind the pawns and the rook comes into play.', 'Король прячется за пешки, а ладья входит в игру.', 'המלך מסתתר מאחורי הרגלים והצריח נכנס למשחק.', 'Le roi se cache derrière les pions et la tour entre en jeu.'],
  hangs: ['It leaves {A} on {sq} to be taken.', 'После него под ударом остаётся {As} на {sq}.', 'אחריו יש התקפה על {A} ב־{sq}.', 'Il laisse {A} en {sq} en prise.'],
  allowsMate: ['It allows mate in one.', 'Он пропускает мат в один ход.', 'הוא מאפשר מט במסע אחד.', 'Il permet un mat en un coup.']
};
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
export function sentence(item, lang) {
  const i = Math.max(0, LANGS.indexOf(lang)), n = NAMES[LANGS[i]], subj = t => n.s[t], obj = t => (n.o || n.s)[t];
  const first = TEXT[item.k][i].startsWith('{P}') || TEXT[item.k][i].startsWith('{A');
  const s = TEXT[item.k][i].replace('{P}', item.P ? subj(item.P) : '').replace('{As}', item.A ? subj(item.A) : '').replace('{Bs}', item.B ? subj(item.B) : '')
    .replace('{A}', item.A ? obj(item.A) : '').replace('{B}', item.B ? obj(item.B) : '').replace('{sq}', item.sq ? '⁦' + item.sq + '⁩' : '');
  return first ? cap(s) : s;
}
export const KEYS = Object.keys(TEXT);

const FILES = 'abcdefgh';
const step = (sq, df, dr) => { const f = FILES.indexOf(sq[0]) + df, r = +sq[1] + dr; return f < 0 || f > 7 || r < 1 || r > 8 ? null : FILES[f] + r; };
const RAYS = {b: [[1, 1], [1, -1], [-1, 1], [-1, -1]], r: [[1, 0], [-1, 0], [0, 1], [0, -1]]};
RAYS.q = [...RAYS.b, ...RAYS.r];
// a move given as e2e4, as SAN or as chess.js's own object
const uciMove = (c, uci) => c.move(typeof uci === 'string' && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci) ? {from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || undefined} : uci);
const matesNext = c => c.moves().some(s => s.endsWith('#'));
const piece0 = m => m.promotion || m.piece;

// what a move does, most important first (at most `max` items)
export function explain(fen, uci, max = 2) {
  const c = new Chess(fen), me = c.turn(), opp = me === 'w' ? 'b' : 'w';
  const before = alertsFor(c, me);
  // which of my pieces attacked which enemy piece before the move (to tell a discovered attack from an old one)
  const hitBefore = new Set();
  for (const row of c.board()) for (const p of row) if (p && p.color === opp) for (const a of c.attackers(p.square, me)) hitBefore.add(a + p.square);
  // which enemy piece guarded which before the move (to notice a defender being taken)
  const guardBefore = new Map();
  for (const row of c.board()) for (const p of row) if (p && p.color === opp && p.type !== 'k') guardBefore.set(p.square, c.attackers(p.square, opp));
  const mateBefore = matesNext(c);
  let m; try { m = uciMove(c, uci); } catch { return []; }
  if (c.isCheckmate()) {
    // the back rank: a rook or queen mates along the king's own first rank, and the squares in front of him hold his own pieces
    const k = c.board().flat().find(p => p && p.type === 'k' && p.color === opp), home = opp === 'w' ? '1' : '8', fwd = opp === 'w' ? 1 : -1;
    if (k.square[1] === home && (piece0(m) === 'r' || piece0(m) === 'q') && m.to[1] === home) {
      const front = [-1, 0, 1].map(df => step(k.square, df, fwd)).filter(Boolean);
      if (front.length && front.every(sq => c.get(sq)?.color === opp)) return [{k: 'backRank'}];
    }
    return [{k: 'mate'}];
  }
  const out = [], piece = m.promotion || m.piece;
  if (m.promotion) out.push({k: 'promote'});
  // a fork: the piece that moved attacks two things that matter
  const guarded = sq => c.attackers(sq, opp).length > 0;
  const loose = c.attackers(m.to, opp).length && !c.attackers(m.to, me).length;
  const hit = [];
  for (const row of c.board()) for (const p of row) {
    if (!p || p.color !== opp || !c.attackers(p.square, me).includes(m.to)) continue;
    if (p.type === 'k' || VALUE[p.type] > VALUE[piece] || !guarded(p.square)) hit.push(p);
  }
  hit.sort((a, b) => VALUE[b.type] - VALUE[a.type]);
  const fork = hit.length >= 2 && (!loose || c.inCheck());
  if (fork) out.push({k: 'fork', P: piece, A: hit[0].type, B: hit[1].type});
  if (m.captured) {
    if (!guarded(m.to)) out.push({k: 'free', P: m.piece, A: m.captured});
    else if (VALUE[m.captured] > VALUE[m.piece]) out.push({k: 'win', P: m.piece, A: m.captured});
  }
  // a pin or a skewer along the line of a bishop, rook or queen
  if (RAYS[piece] && !loose) {
    for (const [df, dr] of RAYS[piece]) {
      let sq = m.to, first = null;
      while ((sq = step(sq, df, dr))) {
        const p = c.get(sq);
        if (!p) continue;
        if (!first) { if (p.color !== opp) break; first = {type: p.type, square: sq}; continue; }
        if (p.color !== opp) break;
        if (first.type === 'k' || VALUE[first.type] > VALUE[p.type]) {
          // a skewer: the more valuable piece in front must step aside, and the one behind it falls
          if (p.type !== 'k' && (first.type === 'k' || VALUE[first.type] > VALUE[piece] || !guarded(first.square)) && (VALUE[p.type] > VALUE[piece] || !guarded(sq)) && VALUE[p.type] >= 3) out.push({k: 'skewer', A: first.type, B: p.type});
        } else if (VALUE[p.type] > VALUE[first.type] && (p.type === 'k' || VALUE[p.type] > VALUE[piece] || !guarded(sq))) {
          // pinned to the king and attacked by something cheaper, or not protected at all: the pin wins it
          if (p.type === 'k' && VALUE[first.type] >= 3 && (VALUE[first.type] > VALUE[piece] || !guarded(first.square))) out.push({k: 'pinWin', A: first.type});
          else out.push({k: 'pin', A: first.type, B: p.type});
        }
        break;
      }
    }
  }
  // the defender is taken: a piece the captured one guarded is now attacked and has no other protection
  if (m.captured) for (const [sq, guards] of guardBefore) {
    if (sq === m.to || !guards.includes(m.to)) continue;
    const p = c.get(sq);
    if (p && p.color === opp && VALUE[p.type] >= 3 && c.attackers(sq, me).length && !guarded(sq)) { out.push({k: 'noGuard', B: p.type}); break; }
  }
  // a deflection: the piece offers itself, and whichever piece takes it lets mate in
  if (!mateBefore && !m.captured || !mateBefore && guarded(m.to)) {
    const takes = c.moves({verbose: true}).filter(x => x.to === m.to && x.captured);
    if (takes.length && takes.every(x => { c.move(x); const yes = matesNext(c); c.undo(); return yes; })) out.unshift({k: 'deflect', A: takes[0].piece});
  }
  // a discovered attack: another piece of mine, standing still, now attacks something that matters
  let double = false;
  for (const row of c.board()) for (const p of row) {
    if (!p || p.color !== opp) continue;
    for (const a of c.attackers(p.square, me)) {
      if (a === m.to || hitBefore.has(a + p.square) || (m.captured && p.square === m.to)) continue;
      const by = c.get(a).type;
      if (p.type === 'k') { if (c.attackers(p.square, me).includes(m.to)) double = true; else out.unshift({k: 'discover', P: by, A: 'k'}); }
      else if (VALUE[p.type] > VALUE[by] || !guarded(p.square)) out.push({k: 'discover', P: by, A: p.type});
    }
  }
  if (double) out.unshift({k: 'double'});
  // a trap: the piece the move attacks has no safe square to go to
  if (!c.inCheck()) {
    const theirs = alertsFor(c, opp);
    for (const p of hit) {
      if (p.type === 'k' || VALUE[p.type] < 3 || theirs.get(p.square) !== 'danger' || !c.attackers(p.square, me).includes(m.to)) continue;
      const ways = c.moves({square: p.square, verbose: true});
      const safe = ways.some(w => { c.move(w); const ok = alertsFor(c, opp).get(w.to) !== 'danger'; c.undo(); return ok; });
      if (!safe && !fork && !out.some(x => x.k === 'pin' || x.k === 'pinWin' || x.k === 'skewer')) { out.push({k: 'trap', A: p.type}); break; }
    }
  }
  if (c.inCheck() && !double && !(fork && hit[0].type === 'k') && !out.some(x => x.k === 'skewer' && x.A === 'k') && !out.some(x => x.k === 'discover' && x.A === 'k')) out.push({k: 'check'});
  if (!c.inCheck()) {
    // would the same side mate if it could move again?
    try { const parts = c.fen().split(' '); parts[1] = me; parts[3] = '-'; if (matesNext(new Chess(parts.join(' ')))) out.push({k: 'mateThreat'}); } catch {}
  }
  if (m.flags.includes('k') || m.flags.includes('q')) out.push({k: 'castle'});
  const after = alertsFor(c, me);
  if (before.get(m.from) === 'danger' && after.get(m.to) !== 'danger' && !m.captured) out.push({k: 'save', P: m.piece});
  for (const [sq, v] of before) if (v === 'danger' && sq !== m.from && after.get(sq) !== 'danger' && c.get(sq)?.color === me) { out.push({k: 'guard', A: c.get(sq).type}); break; }
  return out.slice(0, max);
}
// what is wrong with a move: it allows mate in one, or leaves the most valuable piece it can to be taken
export function explainBad(fen, uci) {
  const c = new Chess(fen), me = c.turn();
  const before = alertsFor(c, me);
  let m; try { m = uciMove(c, uci); } catch { return []; }
  if (c.isGameOver()) return [];
  if (matesNext(c)) return [{k: 'allowsMate'}];
  const worst = [...alertsFor(c, me)].filter(([sq, v]) => v === 'danger' && (sq === m.to || before.get(sq) !== 'danger'))
    .map(([sq]) => ({sq, type: c.get(sq).type})).sort((a, b) => VALUE[b.type] - VALUE[a.type])[0];
  return worst ? [{k: 'hangs', A: worst.type, sq: worst.sq}] : [];
}
export const explainText = (fen, uci, lang, max = 2) => explain(fen, uci, max).map(x => sentence(x, lang)).join(' ');
export const explainBadText = (fen, uci, lang) => explainBad(fen, uci).map(x => sentence(x, lang)).join(' ');
// which "Training by theme" set trains what a moment of a game was about: the idea of the best move first (what was
// missed), then what was wrong with the move played (v177)
const THEME_OF = {mate: 'mateIn1', backRank: 'backRankMate', skewer: 'skewer', pinWin: 'pin', pin: 'pin', noGuard: 'capturingDefender',
  deflect: 'deflection', fork: 'fork', free: 'hangingPiece', win: 'hangingPiece', double: 'doubleCheck', discover: 'discoveredAttack',
  trap: 'trappedPiece', mateThreat: 'mateIn2', promote: 'promotion', hangs: 'hangingPiece', allowsMate: 'mateIn1'};
export function trainThemes(fen, best, played) {
  const out = [], add = k => { const th = THEME_OF[k]; if (th && !out.includes(th)) out.push(th); };
  if (best) for (const x of explain(fen, best, 3)) add(x.k);
  if (played) for (const x of explainBad(fen, played)) add(x.k);
  return out;
}
