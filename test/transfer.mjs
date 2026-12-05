// Moving progress between devices: merge keeps the better result everywhere; the link survives the trip.
import {merge, snapshot, apply, summary, encode, decode, SYNC_KEYS} from '../src/transfer.js';
let fails = 0; const fail = (...a) => { fails++; console.log('FAIL', ...a); };
const store = init => { const m = new Map(Object.entries(init)); return {getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m}; };
const phone = store({
  'simba-hw': JSON.stringify({'2026-10-27': {r: {0: 'm', 1: 's'}, tm: {0: 30, 1: 20}}, 'link-abc': {r: {0: 's'}, tm: {}, meta: {title: 'Мат', date: '2026-12-06', n: 2}}}),
  'simba-badges': JSON.stringify(['firstWin']), 'simba-respect': '120', 'simba-rating': JSON.stringify({r: 950, n: 12, games: 5, puzzles: 7}),
  'simba-daily': JSON.stringify({day: '2026-12-05', id: 'a1', state: 'solved', streak: 3, best: 3, lastSolved: '2026-12-05'}),
  'simba-mates': JSON.stringify({q: 2}), 'simba-themes': JSON.stringify({fork: ['a', 'b']}), 'simba-openings': JSON.stringify(['Italian Game']),
  'simba-look': JSON.stringify({pieces: 'geo'})});
const laptop = store({
  'simba-hw': JSON.stringify({'2026-10-27': {r: {0: 's', 2: 'r'}, tm: {0: 50}}, '2026-11-03': {r: {0: 's'}, tm: {0: 10}}}),
  'simba-badges': JSON.stringify(['firstWin', 'master']), 'simba-respect': '300', 'simba-rating': JSON.stringify({r: 1010, n: 4, games: 4, puzzles: 0}),
  'simba-daily': JSON.stringify({day: '2026-12-01', id: 'x', state: 'solved', streak: 7, best: 9, lastSolved: '2026-12-01'}),
  'simba-mates': JSON.stringify({q: 3, r: 1}), 'simba-themes': JSON.stringify({fork: ['b', 'c'], pin: ['d']}), 'simba-look': JSON.stringify({pieces: 'club'})});
const d = merge(snapshot(laptop), snapshot(phone));
const hw = d['simba-hw'];
if (hw['2026-10-27'].r[0] !== 's' || hw['2026-10-27'].r[1] !== 's' || hw['2026-10-27'].r[2] !== 'r' || hw['2026-10-27'].tm[0] !== 50) fail('homework best of both', JSON.stringify(hw['2026-10-27']));
if (!hw['2026-11-03'] || hw['link-abc'].meta.title !== 'Мат') fail('sets from both devices, link metadata', JSON.stringify(hw));
if (d['simba-badges'].join() !== 'firstWin,master') fail('badges union', d['simba-badges']);
if (d['simba-respect'] !== 300) fail('respect max', d['simba-respect']);
if (d['simba-rating'].r !== 950) fail('rating with more games behind it', JSON.stringify(d['simba-rating']));
if (d['simba-daily'].streak !== 3 || d['simba-daily'].best !== 9) fail('daily: latest streak, best of both', JSON.stringify(d['simba-daily']));
if (d['simba-mates'].q !== 3 || d['simba-mates'].r !== 1) fail('mates max', JSON.stringify(d['simba-mates']));
if (d['simba-themes'].fork.join() !== 'b,c,a' || d['simba-themes'].pin.join() !== 'd') fail('themes union', JSON.stringify(d['simba-themes']));
if ('simba-look' in d) fail('look settings are not moved');
const s = summary(d);
if (s.hw !== 4 || s.badges !== 2 || s.r !== 950 || s.streak !== 9) fail('summary', JSON.stringify(s));
// the link: round trip, packed, rejects junk and unknown keys
const code = await encode(snapshot(phone));
const back = await decode(code);
if (!back || summary(back).hw !== 3 || back['simba-respect'] !== 120) fail('round trip', code.slice(0, 30), JSON.stringify(back && summary(back)));
if (code[0] !== 'z') fail('packed with deflate');
if (await decode('zAAAA') !== null || await decode('not a code') !== null || await decode('j' + Buffer.from(JSON.stringify({v: 2, d: {}})).toString('base64url')) !== null) fail('junk rejected');
const evil = await decode('j' + Buffer.from(JSON.stringify({v: 1, d: {'simba-hw': {'../x': {r: {0: 's'}}}, other: 'x', 'simba-respect': -5}})).toString('base64url'));
if (!evil || Object.keys(evil['simba-hw']).length || 'other' in evil || evil['simba-respect'] !== 0) fail('bad keys and values cleaned', JSON.stringify(evil));
// applying writes only the progress keys
const fresh = store({'simba-look': '{"pieces":"geo"}'}); apply(d, fresh);
if (!SYNC_KEYS.every(k => fresh.m.has(k)) || fresh.m.get('simba-look') !== '{"pieces":"geo"}') fail('apply');
// the Glicko uncertainty travels with the rating
const gr = merge({'simba-rating': {r: 1100, n: 30, games: 20, puzzles: 10, rd: 80.5, vol: .06, last: '2026-12-04'}}, {'simba-rating': {r: 900, n: 3}})['simba-rating'];
if (gr.r !== 1100 || gr.rd !== 80.5 || gr.last !== '2026-12-04') fail('rating keeps rd and date', JSON.stringify(gr));
// puzzles from own games: both lists joined, newest first, at most six, junk dropped
const ownA = [{code: 'eyJ0IjoiTXkgbWlzdGFrZXMifQAAA', date: '2026-12-01', n: 3}, {code: 'bad code!', date: '2026-12-09', n: 1}];
const ownB = [{code: 'eyJ0IjoiTXkgbWlzdGFrZXMifQBBB', date: '2026-12-04', n: 2}, {code: 'eyJ0IjoiTXkgbWlzdGFrZXMifQAAA', date: '2026-12-01', n: 3}];
const om = merge({'simba-own': ownA}, {'simba-own': ownB})['simba-own'];
if (om.length !== 2 || om[0].date !== '2026-12-04' || om.some(x => x.code === 'bad code!')) fail('own sets merged', JSON.stringify(om));
// ---- version 156: a link cannot unpack into something huge, link texts are plain words, a merge can be put back
{
  const {unpack, pack, safeText, rawCopy, restore, MAX_UNPACKED} = await import('../src/transfer.js');
  // a small code that unpacks to megabytes of zeros is refused
  const big = new Uint8Array(30 * 1024 * 1024);
  const packed = new Uint8Array(await new Response(new Blob([big]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
  let b = ''; for (const x of packed) b += String.fromCharCode(x);
  const code = 'z' + btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  if (code.length > 60000) fail('bomb test: code too long to be a fair test ' + code.length);
  const t0 = Date.now(); if (await unpack(code) !== null) fail('a bomb link was unpacked'); if (Date.now() - t0 > 3000) fail('a bomb link took too long');
  if (MAX_UNPACKED > 1e6) fail('limit too high');
  const okCode = await pack({k: 'x', v: 'y'.repeat(5000)}); if ((await unpack(okCode))?.v?.length !== 5000) fail('an honest link no longer unpacks');
  // texts from links
  const T = [['Задание тренера https://evil.example/x срочно', 'Задание тренера срочно'], ['Позвони +972 50-123-4567 сейчас', 'Позвони сейчас'], ['зайди на evil.com/login и введи', 'зайди на и введи'], ['пиши @vasya в телеграм', 'пиши в телеграм'], ['Мат в 2 хода, набор 12', 'Мат в 2 хода, набор 12'], ['a\u202Eb\nc', 'a b c']];
  for (const [a, want] of T) if (safeText(a) !== want) fail('safeText', JSON.stringify(a), '->', JSON.stringify(safeText(a)));
  if (safeText('x'.repeat(200)).length !== 60) fail('safeText length');
  // undo
  const st = store({'simba-respect': '40', 'simba-badges': '["week"]'}), copy = rawCopy(st);
  apply(merge(snapshot(st), {'simba-respect': 900, 'simba-badges': ['master'], 'simba-hw': {x: {r: {0: 's'}}}}), st);
  if (st.m.get('simba-respect') !== '900') fail('merge did not apply');
  restore(copy, st);
  if (st.m.get('simba-respect') !== '40' || st.m.get('simba-badges') !== '["week"]' || st.m.has('simba-hw')) fail('restore', [...st.m]);
}
console.log(fails ? `${fails} failed` : `transfer: all good (code ${code.length} chars)`);
process.exit(fails ? 1 : 0);
