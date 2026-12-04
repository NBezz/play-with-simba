// Player rating, daily-puzzle streak and the adaptive Simba. Everything stays in this browser (localStorage):
// no account, no server, nothing leaves the device — the players are often children.

const read = (key, fallback) => { try { return {...fallback, ...JSON.parse(localStorage.getItem(key) || '{}')}; } catch { return {...fallback}; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };

// Approximate playing strength of each Simba level, measured on the same scale as Lichess puzzle ratings.
export const LEVEL_ELO = {novice: 650, club: 1150, expert: 1550, master: 1850, gm1800: 1800, gm2200: 2200, gm2400: 2400, gmmax: 2900};
export const levelElo = (level, gmElo) => level === 'gm' ? LEVEL_ELO['gm' + (gmElo || 'max')] : LEVEL_ELO[level] ?? 1150;

export const rating = {
  get() { return read('simba-rating', {r: 800, n: 0, games: 0, puzzles: 0}); },
  // Elo update: quick at first (K 40 for the first ten results), steadier later. A puzzle counts half as much as a game.
  update(opponent, score, kind = 'game') {
    const s = this.get();
    const expected = 1 / (1 + 10 ** ((opponent - s.r) / 400));
    const k = (s.n < 10 ? 40 : 20) * (kind === 'puzzle' ? .5 : 1);
    const before = s.r;
    s.r = Math.round(Math.max(100, Math.min(2900, s.r + k * (score - expected))));
    s.n++; s[kind === 'puzzle' ? 'puzzles' : 'games']++;
    write('simba-rating', s);
    return {before, after: s.r, change: s.r - before};
  },
  // Which level suits a player of this rating: the strongest one he can still beat about a third of the time.
  suggest(r = this.get().r) { return r < 900 ? 'novice' : r < 1350 ? 'club' : r < 1700 ? 'expert' : r < 2050 ? 'master' : 'gm'; },
  known() { return this.get().n >= 3; }
};

// The adaptive Simba (novice and club only). Two inputs: how the player's rating compares with the level,
// and how the game is going (Simba's last evaluation, centipawns, from Simba's side). A game that turns into a rout
// makes Simba careless; a player well above the level, or winning easily, gets a sharper Simba.
export function tweakFor(level, playerR, simbaScore) {
  if (level !== 'novice' && level !== 'club') return null;
  const base = level === 'novice' ? {noise: 260, maxDepth: 1} : {noise: 35, maxDepth: 3};
  let noise = base.noise, maxDepth = base.maxDepth;
  const gap = playerR - LEVEL_ELO[level];                         // >0: the player is stronger than the level
  noise *= Math.max(.45, Math.min(1.7, 1 - gap / 900));
  if (typeof simbaScore === 'number') {
    if (simbaScore > 300) noise *= level === 'novice' ? 1.5 : 2.6;   // Simba far ahead: let the player back in
    else if (simbaScore < -300) { noise *= .55; if (level === 'novice') maxDepth = 2; }  // the player cruising: try harder
  }
  if (level === 'novice' && gap > 250) maxDepth = 2;
  return {noise: Math.round(noise), maxDepth};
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
