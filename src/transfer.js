// Moving a pupil's progress to another device without a server: everything travels inside one link
// (#sync=…). Only progress goes (homework, badges, rating, streak, trainers); the device's own look and
// sound settings stay as they are. Nothing in it names the pupil. Merging never loses anything: the better
// result of the two devices wins, position by position.

import {mergeCharts} from './feat/galaxy189-store.js';
export const SYNC_KEYS = ['simba-hw', 'simba-openings', 'simba-themes', 'simba-respect', 'simba-rating', 'simba-mates', 'simba-daily', 'simba-badges', 'simba-own', 'simba-repeat', 'simba-learn', 'simba-wins', 'simba-rep', 'simba-learn-log', 'simba-city', 'simba-city-earn', 'simba-arcade'];
const MAX_CODE = 60000;
// the most a link may unpack to: far above any real progress, far below what would freeze a phone
export const MAX_UNPACKED = 400000;
// a text that arrived in a link is shown as plain words: no addresses, no handles, no phone numbers, one line
export const safeText = (s, max = 60) => String(s ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\b(?:https?:\/\/|www\.)\S+/gi, ' ').replace(/\S+\.(?:com|net|org|ru|il|me|ly|io|xyz|info|site|top|link|click|app|co)(?:\/\S*)?(?=\s|$)/gi, ' ').replace(/@\S+/g, ' ').replace(/(?:\+?\d[\s().-]?){7,}/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const obj = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : null);
const arr = x => (Array.isArray(x) ? x.filter(v => typeof v === 'string' && v.length < 200) : null);
const num = x => (Number.isFinite(+x) && +x >= 0 ? +x : 0);
const parse = raw => { try { return raw == null ? null : JSON.parse(raw); } catch { return null; } };

// what this device holds now
export function snapshot(store = globalThis.localStorage) {
  const d = {};
  for (const k of SYNC_KEYS) {
    let raw = null; try { raw = store.getItem(k); } catch {}
    if (raw == null) continue;
    d[k] = k === 'simba-respect' ? num(raw) : parse(raw);
  }
  return d;
}

const RANK = {s: 3, m: 2, r: 1};
function mergeHomework(a = {}, b = {}) {
  const out = {};
  for (const id of new Set([...Object.keys(obj(a) || {}), ...Object.keys(obj(b) || {})])) {
    if (!/^[\w-]{1,40}$/.test(id)) continue;
    const x = obj(a[id]) || {}, y = obj(b[id]) || {}, r = {}, tm = {};
    for (const src of [x, y]) {
      for (const [i, v] of Object.entries(obj(src.r) || {})) if (RANK[v] && (!r[i] || RANK[v] > RANK[r[i]])) r[i] = v;
      for (const [i, v] of Object.entries(obj(src.tm) || {})) tm[i] = Math.max(tm[i] || 0, Math.min(num(v), 36000));
    }
    const meta = obj(x.meta) || obj(y.meta);
    out[id] = {r, tm, ...(meta ? {meta: {title: safeText(meta.title, 60), date: String(meta.date || '').slice(0, 10), n: Math.min(num(meta.n), 60)}} : {})};
  }
  return out;
}
const union = (a, b) => [...new Set([...(arr(a) || []), ...(arr(b) || [])])];
// two devices' progress as one; every rule keeps the better of the two
export function merge(a = {}, b = {}) {
  const d = {};
  d['simba-hw'] = mergeHomework(a['simba-hw'], b['simba-hw']);
  d['simba-openings'] = union(a['simba-openings'], b['simba-openings']);
  d['simba-badges'] = union(a['simba-badges'], b['simba-badges']);
  // Respect ownStore's 24-set capacity. An import must never evict a set already on this device.
  const ownSets = new Map();
  for (const x of [...(Array.isArray(a['simba-own']) ? a['simba-own'] : []), ...(Array.isArray(b['simba-own']) ? b['simba-own'] : [])])
    if (x && typeof x.code === 'string' && /^[A-Za-z0-9_-]{8,3000}$/.test(x.code) && !ownSets.has(x.code)) ownSets.set(x.code, {code: x.code, date: String(x.date || '').slice(0, 10), n: num(x.n)});
  d['simba-own'] = [...ownSets.values()].slice(0, 24).sort((x, y) => y.date.localeCompare(x.date));
  // repetition: for a position on both devices, the one that needs it sooner
  const rep = {};
  for (const src of [obj(a['simba-repeat']) || {}, obj(b['simba-repeat']) || {}])
    for (const [k, v] of Object.entries(src)) {
      if (!/^[\w-]{1,40}:\d{1,3}$/.test(k) || !v || typeof v !== 'object' || !/^\d{4}-\d\d-\d\d$/.test(v.due)) continue;
      const it = {id: String(v.id).slice(0, 40), k: num(v.k), box: Math.min(3, num(v.box)), due: v.due, ...(typeof v.code === 'string' && /^[A-Za-z0-9_-]{8,3000}$/.test(v.code) ? {code: v.code} : {})};
      if (!rep[k] || it.due < rep[k].due) rep[k] = it;
    }
  d['simba-repeat'] = rep;
  // the course: the better result of each step
  const learn = {};
  for (const src of [obj(a['simba-learn']) || {}, obj(b['simba-learn']) || {}])
    for (const [k, v] of Object.entries(src)) if (/^[a-z]{1,20}$/.test(k) && Array.isArray(v)) { const row = learn[k] || []; v.slice(0, 12).forEach((x, i) => { row[i] = Math.max(row[i] || 0, Math.min(3, num(x))); }); learn[k] = row; }
  d['simba-learn'] = learn;
  // the course's notes: the sooner revision of the two, the larger count of slips
  const la = obj(a['simba-learn-log']) || {}, lb = obj(b['simba-learn-log']) || {}, rev = {}, miss = {};
  for (const src of [obj(la.rev) || {}, obj(lb.rev) || {}]) for (const [k, v] of Object.entries(src))
    if (/^[a-z]{1,20}$/.test(k) && v && /^\d{4}-\d\d-\d\d$/.test(v.due) && (!rev[k] || v.due < rev[k].due)) rev[k] = {box: Math.max(0, Math.min(3, num(v.box))), due: v.due};
  for (const src of [obj(la.miss) || {}, obj(lb.miss) || {}]) for (const [k, v] of Object.entries(src))
    if (/^[a-z]{1,20}$/.test(k) && Array.isArray(v)) { const row = miss[k] || []; v.slice(0, 12).forEach((x, i) => { row[i] = Math.max(row[i] || 0, Math.min(99, num(x))); }); miss[k] = row; }
  d['simba-learn-log'] = {rev, miss};
  // "finish the won game": own positions of both devices (newest first), the best result of each
  const wa = obj(a['simba-wins']) || {}, wb = obj(b['simba-wins']) || {}, own = new Map(), done = {};
  for (const x of [...(Array.isArray(wa.own) ? wa.own : []), ...(Array.isArray(wb.own) ? wb.own : [])])
    if (x && typeof x.fen === 'string' && /^[1-8pnbrqkPNBRQK/]{10,80} [wb] [KQkq-]{1,4} [a-h1-8-]{1,2} \d+ \d+$/.test(x.fen) && !own.has(x.fen)) own.set(x.fen, {fen: x.fen, colour: x.colour === 'b' ? 'b' : 'w', d: String(x.d || '').slice(0, 10)});
  for (const src of [obj(wa.done) || {}, obj(wb.done) || {}]) for (const [k, v] of Object.entries(src)) if (/^\w{1,20}$/.test(k) && num(v) > 0) done[k] = Math.min(done[k] || 999, num(v));
  // the opening repertoire: the chosen opening of the receiving device (else the other's); for each line, the one learnt further
  const ra2 = obj(a['simba-rep']) || {}, rb2 = obj(b['simba-rep']) || {}, rl = {};
  for (const src of [obj(ra2.lines) || {}, obj(rb2.lines) || {}]) for (const [k, v] of Object.entries(src))
    if (/^[a-z0-9]{1,12}:\d{1,2}$/.test(k) && v && /^\d{4}-\d\d-\d\d$/.test(v.due) && (!rl[k] || num(v.n) > rl[k].n)) rl[k] = {box: Math.max(0, Math.min(3, num(v.box))), n: num(v.n), due: v.due};
  const chosen = [ra2.chosen, rb2.chosen].find(x => typeof x === 'string' && /^[a-z0-9]{1,12}$/.test(x)) || '';
  d['simba-rep'] = {chosen, lines: rl};
  d['simba-wins'] = {own: [...own.values()].sort((x, y) => y.d.localeCompare(x.d)).slice(0, 12), done};
  const themes = {};
  for (const src of [obj(a['simba-themes']) || {}, obj(b['simba-themes']) || {}])
    for (const [k, v] of Object.entries(src)) if (/^\w{1,40}$/.test(k)) themes[k] = union(themes[k], v);
  d['simba-themes'] = themes;
  d['simba-respect'] = Math.max(num(a['simba-respect']), num(b['simba-respect']));
  const mates = {};
  for (const src of [obj(a['simba-mates']) || {}, obj(b['simba-mates']) || {}])
    for (const [k, v] of Object.entries(src)) if (/^\w{1,10}$/.test(k)) mates[k] = Math.min(3, Math.max(mates[k] || 0, num(v)));
  d['simba-mates'] = mates;
  // the rating with more rated games and puzzles behind it is the better measure
  const ra = obj(a['simba-rating']), rb = obj(b['simba-rating']);
  const rating = [ra, rb].filter(x => x && Number.isFinite(+x.r)).sort((x, y) => num(y.n) - num(x.n))[0];
  if (rating) d['simba-rating'] = {r: Math.max(100, Math.min(3000, +rating.r)), n: num(rating.n), games: num(rating.games), puzzles: num(rating.puzzles),
    ...(Number.isFinite(+rating.rd) && rating.rd !== null ? {rd: Math.max(45, Math.min(350, +rating.rd))} : {}),
    ...(Number.isFinite(+rating.vol) && rating.vol !== null ? {vol: Math.max(.01, Math.min(.2, +rating.vol))} : {}),
    ...(/^\d{4}-\d\d-\d\d$/.test(rating.last || '') ? {last: rating.last} : {})};
  // «Город на доске»: the more stars of each level; the town of the receiving device, or the other's if it has none
  const ca = obj(a['simba-city']) || {}, cb = obj(b['simba-city']) || {}, cs = {};
  for (const src of [obj(ca.stars) || {}, obj(cb.stars) || {}]) for (const [k, v] of Object.entries(src)) if (/^L\d{1,3}$/.test(k)) cs[k] = Math.min(3, Math.max(cs[k] || 0, num(v)));
  const okTown = t => (Array.isArray(t) ? t.filter(p => Array.isArray(p) && Number.isInteger(p[0]) && p[0] >= 0 && p[0] < 64 && /^[a-z]{1,12}$/.test(p[1])).slice(0, 64).map(p => [p[0], p[1]]) : []);
  const town = okTown(ca.town).length ? okTown(ca.town) : okTown(cb.town);
  // Aggregate histories cannot be added: repeated imports must be idempotent.
  const count = v => Math.min(2147483647, Math.floor(num(v)));
  const cityDays = [ca.day, cb.day].filter(x => obj(x) && typeof x.date === 'string' &&
    /^\d{4}-\d\d-\d\d$/.test(x.date) && Number.isFinite(Date.parse(x.date)) &&
    new Date(x.date).toISOString().slice(0, 10) === x.date);
  const day = {};
  if (cityDays.length) {
    day.date = cityDays.map(x => x.date).sort().at(-1);
    const latest = cityDays.filter(x => x.date === day.date);
    day.run = Math.max(...latest.map(x => count(x.run)));
    day.stars = Math.min(3, Math.max(...latest.map(x => count(x.stars))));
    day.n = Math.max(day.run, ...cityDays.map(x => count(x.n)));
  }
  const last = [ca.last, cb.last].find(x => typeof x === 'string' && /^L\d{1,3}$/.test(x)) || '';
  d['simba-city'] = {stars: cs, last, town, day};
  const arcade = {};
  for (const game of (typeof __SIMBA_NATIVE__ === 'undefined' || __SIMBA_NATIVE__)
    ? ['eye', 'mate', 'coord', 'color', 'stars', 'echo'] : ['eye', 'mate', 'coord', 'color', 'stars']) {
    const records = [a['simba-arcade']?.[game], b['simba-arcade']?.[game]].filter(obj);
    if (records.length) arcade[game] = Object.fromEntries(['best', 'n', 'runs'].map(key =>
      [key, Math.max(...records.map(row => count(row[key])))]));
  }
  if (arcade.stars) {
    if (typeof __SIMBA_NATIVE__ === 'undefined' || __SIMBA_NATIVE__) {
      const charts = mergeCharts(a['simba-arcade']?.stars?.charts, b['simba-arcade']?.stars?.charts);
      if (charts.length) arcade.stars.charts = charts;
    }
    const daily = [a, b].map(v => v['simba-arcade']?.stars?.day).filter(date =>
      typeof date === 'string' && /^\d{4}-\d\d-\d\d$/.test(date) && Number.isFinite(Date.parse(date)) &&
      new Date(date).toISOString().slice(0, 10) === date);
    if (daily.length) arcade.stars.day = daily.sort().at(-1);
  }
  d['simba-arcade'] = arcade;
  // what was earned for the city in Simba: the days of both devices, the more wins of each level
  const ea = obj(a['simba-city-earn']) || {}, eb = obj(b['simba-city-earn']) || {}, wins = {};
  for (const src of [obj(ea.wins) || {}, obj(eb.wins) || {}]) for (const [k, v] of Object.entries(src)) if (/^[a-z]{1,10}$/.test(k)) wins[k] = Math.max(wins[k] || 0, Math.min(9999, num(v)));
  const days = union(ea.days, eb.days).filter(x => /^\d{4}-\d\d-\d\d$/.test(x)).sort().slice(-400);
  d['simba-city-earn'] = {days, wins};
  // the daily streak from the device that solved last; the best streak of both
  const da = obj(a['simba-daily']), db = obj(b['simba-daily']);
  const daily = [da, db].filter(Boolean).sort((x, y) => String(y.lastSolved || '').localeCompare(String(x.lastSolved || '')))[0];
  if (daily) d['simba-daily'] = {day: String(daily.day || ''), id: String(daily.id || ''), state: String(daily.state || ''), streak: num(daily.streak),
    best: Math.max(num(da?.best), num(db?.best), num(daily.streak)), lastSolved: String(daily.lastSolved || '')};
  return d;
}
// the progress exactly as it is stored now, key by key, to put back if a merge was a mistake
export function rawCopy(store = globalThis.localStorage) { const c = {}; for (const k of SYNC_KEYS) { try { c[k] = store.getItem(k); } catch { c[k] = null; } } return c; }
export function restore(c, store = globalThis.localStorage) { for (const k of SYNC_KEYS) { try { if (!Object.hasOwn(c || {}, k)) continue; if (typeof c?.[k] === 'string' && c[k].length < 400000) store.setItem(k, c[k]); else store.removeItem(k); } catch {} } }
export function apply(d, store = globalThis.localStorage) {
  for (const k of SYNC_KEYS) {
    if (!(k in d)) continue;
    try { store.setItem(k, k === 'simba-respect' ? String(d[k]) : JSON.stringify(d[k])); } catch {}
  }
}
// what a link carries, in a few numbers the pupil can recognise
export function summary(d) {
  let hw = 0;
  for (const rec of Object.values(obj(d['simba-hw']) || {})) for (const v of Object.values(obj(rec?.r) || {})) if (v === 's' || v === 'm') hw++;
  return {hw, badges: (arr(d['simba-badges']) || []).length, r: Math.round(+obj(d['simba-rating'])?.r || 800), streak: num(obj(d['simba-daily'])?.best)};
}

// the link's code: JSON, packed with deflate where the browser can, in base64url; 'z' packed, 'j' plain
const b64 = bytes => { let s = ''; for (const b of bytes) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64 = code => Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
// (unpacking stops as soon as the result grows past the limit: a small link cannot blow up into a huge text)
const pipe = async (bytes, stream, limit = Infinity) => {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader(), parts = []; let size = 0;
  for (;;) { const {done, value} = await reader.read(); if (done) break; size += value.length; if (size > limit) { try { await reader.cancel(); } catch {} throw new RangeError('too large'); } parts.push(value); }
  const out = new Uint8Array(size); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
};
// any small object as a link code, and back (the progress link and the coach's summary use it)
export async function pack(o) {
  const bytes = new TextEncoder().encode(JSON.stringify(o));
  if (typeof CompressionStream === 'function') { try { return 'z' + b64(await pipe(bytes, new CompressionStream('deflate-raw'))); } catch {} }
  return 'j' + b64(bytes);
}
export async function unpack(code, max = MAX_CODE) {
  try {
    if (typeof code !== 'string' || code.length > max || !/^[zj][A-Za-z0-9_-]+$/.test(code)) return null;
    let bytes = unb64(code.slice(1));
    if (code[0] === 'z') bytes = await pipe(bytes, new DecompressionStream('deflate-raw'), MAX_UNPACKED);
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch { return null; }
}
export const encode = d => pack({v: 1, d});
export async function decode(code) {
  const p = await unpack(code);
  if (!p || p.v !== 1 || !obj(p.d)) return null;
  // keep only known keys, cleaned by merging into nothing
  return merge({}, p.d);
}
