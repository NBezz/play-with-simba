// Player rating, daily-puzzle streak and the adaptive Simba. Everything stays in this browser (localStorage):
// no account, no server, nothing leaves the device — the players are often children.

const read = (key, fallback) => { try { return {...fallback, ...JSON.parse(localStorage.getItem(key) || '{}')}; } catch { return {...fallback}; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };

// Approximate playing strength of each Simba level, measured on the same scale as Lichess puzzle ratings.
// Beginner and club (version 152): they play like Lichess rapid players of about 700 and 1200 (src/human.js),
// and in 30 games each against Stockfish 19 limited to 1320 they scored 5% and 32%, that is about 810 and 1190;
// the values below sit between the two measures.
export const LEVEL_ELO = {novice: 750, club: 1200, expert: 1550, master: 1850, gm1800: 1800, gm2200: 2200, gm2400: 2400, gmmax: 2900};
export const levelElo = (level, gmElo) => level === 'gm' ? LEVEL_ELO['gm' + (gmElo || 'max')] : LEVEL_ELO[level] ?? 1150;

// Glicko-2 (Glickman 2012): a rating with its uncertainty (rd). A new player's rating moves fast and settles as
// results come in; a long pause makes it less certain again. Simba's levels and the puzzles are the opponents,
// with a fixed uncertainty: a level is well known (60), a puzzle's rating less so (puzzles count about half).
const SCALE = 173.7178, TAU = .5, RD_MIN = 45, RD_MAX = 350;
const dayNo = d => Math.floor(Date.parse(d + 'T12:00:00Z') / 864e5);
export function glicko(me, opponent, oppRd, score) {
  const mu = (me.r - 1500) / SCALE, phi = me.rd / SCALE, sigma = me.vol;
  const muJ = (opponent - 1500) / SCALE, phiJ = oppRd / SCALE;
  const g = 1 / Math.sqrt(1 + 3 * phiJ * phiJ / Math.PI ** 2), E = 1 / (1 + Math.exp(-g * (mu - muJ)));
  const v = 1 / (g * g * E * (1 - E)), delta = v * g * (score - E);
  // the new volatility, by the Illinois method
  const a = Math.log(sigma * sigma), f = x => (Math.exp(x) * (delta * delta - phi * phi - v - Math.exp(x))) / (2 * (phi * phi + v + Math.exp(x)) ** 2) - (x - a) / (TAU * TAU);
  let A = a, B;
  if (delta * delta > phi * phi + v) B = Math.log(delta * delta - phi * phi - v);
  else { let k = 1; while (f(a - k * TAU) < 0 && k < 50) k++; B = a - k * TAU; }
  let fA = f(A), fB = f(B);
  for (let i = 0; i < 60 && Math.abs(B - A) > 1e-6; i++) { const C = A + (A - B) * fA / (fB - fA), fC = f(C); if (fC * fB <= 0) { A = B; fA = fB; } else fA /= 2; B = C; fB = fC; }
  const vol = Math.exp(A / 2), phiStar = Math.sqrt(phi * phi + vol * vol);
  const phiNew = 1 / Math.sqrt(1 / (phiStar * phiStar) + 1 / v), muNew = mu + phiNew * phiNew * g * (score - E);
  return {r: SCALE * muNew + 1500, rd: Math.max(RD_MIN, Math.min(RD_MAX, SCALE * phiNew)), vol: Math.min(.2, vol)};
}

export const rating = {
  get(day = today()) {
    const s = read('simba-rating', {r: 800, n: 0, games: 0, puzzles: 0});
    // a rating kept before Glicko gets an uncertainty from how many results stand behind it
    if (!Number.isFinite(s.rd)) s.rd = s.n >= 20 ? 110 : s.n >= 10 ? 150 : s.n >= 3 ? 220 : RD_MAX;
    if (!Number.isFinite(s.vol)) s.vol = .06;
    // each day without results makes the rating a little less certain
    if (s.last && day > s.last) s.rd = Math.min(RD_MAX, Math.sqrt(s.rd ** 2 + (dayNo(day) - dayNo(s.last)) * 2.5 ** 2 * 10));
    return s;
  },
  update(opponent, score, kind = 'game') {
    const s = this.get(), before = Math.round(s.r);
    const n = glicko(s, opponent, kind === 'puzzle' ? 150 : 60, score);
    s.r = Math.round(Math.max(100, Math.min(2900, n.r))); s.rd = Math.round(n.rd * 10) / 10; s.vol = n.vol; s.last = today();
    s.n++; s[kind === 'puzzle' ? 'puzzles' : 'games']++;
    write('simba-rating', s);
    return {before, after: s.r, change: s.r - before, rd: Math.round(s.rd)};
  },
  // how sure the rating is, as a plus-minus a child can read (about two thirds of the time within it)
  spread(s = this.get()) { return Math.round(s.rd / 10) * 10; },
  // Which level suits a player of this rating: the strongest one he can still beat about a third of the time.
  suggest(r = this.get().r) { return r < 900 ? 'novice' : r < 1350 ? 'club' : r < 1700 ? 'expert' : r < 2050 ? 'master' : 'gm'; },
  known() { const s = this.get(); return s.n >= 3 && s.rd < 300; }
};

// The adaptive Simba (novice and club only) chooses the rating of the person Simba plays like (src/human.js):
// 700 for the beginner level and 1200 for the club level, more when the player is stronger than the level or
// winning easily, less when Simba is far ahead, so a lost game can turn round.
// (base: the rating chosen on the strength slider, when the player set one)
export const HUMAN_MIN = 500, HUMAN_MAX = 1700;
// what a human-model rating is worth in games, by the matches against Stockfish (700 scored like 810, 1200 like 1190)
export const humanElo = r => Math.round(810 + (r - 700) * .76);
export function tweakFor(level, playerR, simbaScore, base = null) {
  if (level !== 'novice' && level !== 'club') return null;
  const centre = base || (level === 'novice' ? 700 : 1200);
  const gap = playerR - (base ? humanElo(base) : LEVEL_ELO[level]);       // > 0: the player is stronger than the level
  let r = centre + Math.max(-250, Math.min(400, gap * (gap < 0 ? 1 : .6)));
  if (typeof simbaScore === 'number') {
    if (simbaScore > 300) r -= 250;            // Simba far ahead: let the player back in
    else if (simbaScore < -300) r += 200;      // the player cruising: try harder
  }
  const [lo, hi] = base ? [Math.max(450, base - 200), Math.min(1700, base + 300)] : level === 'novice' ? [450, 1100] : [900, 1700];
  return {human: Math.round(Math.max(lo, Math.min(hi, r)))};
}

// Israel calendar day, so the puzzle changes at midnight in Ashdod wherever the server is.
export const today = (d = new Date()) => new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Jerusalem'}).format(d);
const dayBefore = day => { const d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); };

// The puzzle of the day: chosen from the band around the player's rating, the same all day.
export function pickDaily(list, day, r) {
  let hash = 2166136261;
  for (const ch of day) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619) >>> 0;
  const target = r + 50;
  let near = list.filter(p => Math.abs(p[3] - target) <= 150);
  if (near.length < 10) near = [...list].sort((a, b) => Math.abs(a[3] - target) - Math.abs(b[3] - target)).slice(0, 40);
  return near[hash % near.length];
}

export const streak = {
  get() { return read('simba-daily', {day: '', id: '', state: '', streak: 0, best: 0, lastSolved: ''}); },
  // today's record; a new day forgets yesterday's puzzle but keeps the streak until a day is missed
  forToday(day = today()) {
    const s = this.get();
    if (s.day !== day) { s.day = day; s.id = ''; s.state = ''; }
    if (s.lastSolved && s.lastSolved !== day && s.lastSolved !== dayBefore(day)) s.streak = 0;
    return s;
  },
  save(s) { write('simba-daily', s); },
  // a solved puzzle counts the day; returns the record after it
  solve(s, day = today()) {
    if (s.lastSolved === day) return s;
    s.streak = s.lastSolved === dayBefore(day) ? s.streak + 1 : 1;
    s.best = Math.max(s.best, s.streak);
    s.lastSolved = day;
    this.save(s);
    return s;
  }
};
