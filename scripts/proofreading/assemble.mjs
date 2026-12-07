// The proofreading sets: one list of numbered rows, the same numbers in all four languages.
import fs from 'fs';
import * as acorn from 'acorn'; import * as walk from 'acorn-walk';
const REPO = '/home/claude/play-with-simba/';
const L = ['en', 'ru', 'he', 'fr'];
const rows = [];   // {sec, texts[4], note}
const add = (sec, texts, note = '') => rows.push({sec, texts, note});

// 1. the store pages (docs/store/listing.md), one section per language with the same fields
const md = fs.readFileSync(REPO + 'docs/store/listing.md', 'utf8');
const heads = {en: '## English', ru: '## Русский', he: '## עברית', fr: '## Français'};
const parts = {};
for (const [i, l] of L.entries()) {
  const start = md.indexOf(heads[l]); const next = L.slice(i + 1).map(x => md.indexOf(heads[x])).filter(x => x > start);
  parts[l] = md.slice(start + heads[l].length, next.length ? Math.min(...next) : undefined).split('\n').map(s => s.trim()).filter(Boolean);
}
const n = Math.max(...L.map(l => parts[l].length));
if (new Set(L.map(l => parts[l].length)).size !== 1) console.log('store parts differ', L.map(l => parts[l].length));
for (let i = 0; i < n; i++) add('store', L.map(l => (parts[l][i] || '').replace(/\*\*/g, '').replace(/^• /, '')));

// 2. the privacy page (scripts/privacy.mjs): the same strings in the same order in each language
const psrc = fs.readFileSync(REPO + 'scripts/privacy.mjs', 'utf8');
const past = acorn.parse(psrc, {ecmaVersion: 'latest', sourceType: 'module'});
walk.simple(past, {ObjectExpression(o) {
  const props = Object.fromEntries(o.properties.filter(p => p.key && L.includes(p.key.name)).map(p => [p.key.name, p.value]));
  if (Object.keys(props).length !== 4) return;
  const flat = node => { const a = []; walk.simple(node, {Literal(x) { if (typeof x.value === 'string') a.push(x.value); }}); return a; };
  const lists = L.map(l => flat(props[l]));
  if (new Set(lists.map(x => x.length)).size !== 1) { console.log('privacy lengths differ', lists.map(x => x.length)); return; }
  for (let i = 0; i < lists[0].length; i++) add('privacy', lists.map(x => x[i]));
}});

// 3. the game (scanned by scan.mjs)
const game = JSON.parse(fs.readFileSync('/tmp/proof/strings.json', 'utf8'));
const secOf = s => {
  const k = s.name;
  if (s.file === 'archive-data.js') return 'archive';
  if (s.file === 'explain.js') return 'explain';
  if (s.file.startsWith('learn')) return 'learn';
  if (s.file === 'homework.js') return 'homework';
  if (['openings-know.js', 'themes-know.js', 'repertoire.js'].includes(s.file) || /^OPENINGS/.test(k)) return 'openings';
  if (/^(STORIES|VOICE)/.test(k)) return 'simba';
  if (/^PUZZLES|^PLAYERS|^ARCHIVE_NAMES/.test(k)) return 'archive';
  if (/^T\.city/.test(k)) return 'city';
  if (/^T\.(hw|homework|coach)/i.test(k)) return 'homework';
  if (/^T\.(learn|lesson|course)/i.test(k)) return 'learn';
  return 'ui';
};
const ORDER = ['ui', 'city', 'learn', 'homework', 'simba', 'explain', 'openings', 'archive'];
for (const sec of ORDER) for (const s of game) if (secOf(s) === sec) { add(sec, s.texts, s.name.replace(/^T\./, '')); Object.assign(rows.at(-1), {file: s.file, line: s.line}); }
const counts = {}; rows.forEach(r => counts[r.sec] = (counts[r.sec] || 0) + 1);
rows.forEach((r, i) => r.id = i + 1);
fs.writeFileSync('/tmp/proof/rows.json', JSON.stringify(rows));
console.log(rows.length, counts);
