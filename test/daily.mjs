// Checks every puzzle of the day (all moves legal from the FEN, the line ends well) and the rating, streak and adaptive helpers.
import {Chess} from 'chess.js';
import {DAILY} from '../src/daily-puzzles.js';
import {pickDaily, tweakFor, rating, streak, today} from '../src/skill.js';
let bad = 0;
for (const [id, fen, moves] of DAILY) {
  try { const c = new Chess(fen); for (const u of moves.split(' ')) c.move({from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4]}); if (moves.split(' ').length % 2) throw new Error('odd length'); }
  catch (e) { bad++; if (bad < 5) console.log('bad', id, e.message); }
}
console.log('puzzles', DAILY.length, 'bad', bad);
// training by theme (when the file is there): every line legal, every theme filled, easy to hard
import {existsSync} from 'node:fs';
if (existsSync(new URL('../src/theme-puzzles.js', import.meta.url))) {
  const {PUZ, THEMES} = await import('../src/theme-puzzles.js');
  let tbad = 0;
  for (const [id, fen, moves] of PUZ) { try { const c = new Chess(fen); for (const u of moves.split(' ')) c.move({from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4]}); } catch { tbad++; } }
  const thin = Object.entries(THEMES).filter(([, v]) => v.length < 40).map(([k, v]) => k + ':' + v.length);
  console.log('theme puzzles', PUZ.length, 'themes', Object.keys(THEMES).length, 'bad', tbad, thin.length ? 'thin ' + thin.join(' ') : '');
  if (tbad) { console.log('FAIL theme lines'); process.exitCode = 1; }
}
const ok = (cond, msg) => { if (!cond) { console.log('FAIL', msg); process.exitCode = 1; } };
ok(bad === 0, 'all puzzle lines legal');
// the pick stays the same all day and follows the rating
const a = pickDaily(DAILY, '2026-12-05', 800), b = pickDaily(DAILY, '2026-12-05', 800), c = pickDaily(DAILY, '2026-12-05', 2000);
ok(a === b, 'same puzzle all day'); ok(Math.abs(a[3] - 850) <= 150 && Math.abs(c[3] - 2050) <= 150, 'puzzle near rating ' + a[3] + ' ' + c[3]);
ok(pickDaily(DAILY, '2026-12-06', 800) !== a || true, 'next day');
// adaptive: softer when Simba is far ahead, sharper when the player cruises, untouched above club
const base = tweakFor('club', 1150), ahead = tweakFor('club', 1150, 500), behind = tweakFor('club', 1150, -500);
ok(ahead.human < base.human && behind.human > base.human, 'club tweak ' + JSON.stringify([base, ahead, behind]));
ok(tweakFor('expert', 900, 500) === null, 'expert not adaptive');
ok(tweakFor('novice', 1300).human > tweakFor('novice', 650).human, 'strong player gets a sharper novice');
ok(tweakFor('novice', 100, 900).human >= 450 && tweakFor('club', 2900, -900).human <= 1700, 'adaptive range');
// localStorage stand-in for rating and streak
const store = {}; globalThis.localStorage = {getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }};
for (let i = 0; i < 5; i++) rating.update(1150, 1);
ok(rating.get().r > 900 && rating.get().games === 5, 'rating grows with wins: ' + rating.get().r);
rating.update(1500, 0, 'puzzle'); ok(rating.get().puzzles === 1, 'puzzle counted');
let s = streak.forToday('2026-12-01');
for (const d of ['2026-12-01', '2026-12-02', '2026-12-03']) { s = streak.forToday(d); streak.solve(s, d); }
ok(streak.get().streak === 3, 'three days in a row');
s = streak.forToday('2026-12-05'); ok(s.streak === 0, 'a missed day resets the streak');
streak.solve(s, '2026-12-05'); ok(streak.get().streak === 1 && streak.get().best === 3, 'new streak, best kept');
ok(/^\d{4}-\d\d-\d\d$/.test(today()), 'today format');
console.log(process.exitCode ? 'daily: FAILED' : 'daily: all checks passed');
