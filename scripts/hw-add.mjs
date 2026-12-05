// Adds a set the coach made in the game's editor to the dated archive.
//   node scripts/hw-add.mjs '<link with #hw=… or the code>' [--date YYYY-MM-DD] [--title "…"] [--dry]
// Every position is checked: legal; mate in one has a mate; mate in two has a key move; the other tasks
// get Simba's best move (master level) as the solution, and must keep the task's result.
import {readFileSync, writeFileSync} from 'node:fs';
import {Chess} from 'chess.js';
import {Searcher} from '../src/engine.js';
import {decodeSet, fullFen, matesIn1, keysIn2, HOMEWORK} from '../src/homework.js';

const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const raw = args.find(a => !a.startsWith('--') && !Object.values({d: opt('--date'), t: opt('--title')}).includes(a));
if (!raw) { console.error('usage: node scripts/hw-add.mjs <link or code> [--date YYYY-MM-DD] [--title "…"] [--dry]'); process.exit(2); }
const code = raw.includes('#hw=') ? raw.split('#hw=')[1] : raw.trim();
const set = decodeSet(code);
if (!set) { console.error('not a homework link'); process.exit(1); }
const date = opt('--date') || set.date;
if (!/^\d{4}-\d\d-\d\d$/.test(date || '')) { console.error('the set has no date: pass --date YYYY-MM-DD'); process.exit(1); }
const KEEP = {w: 150, a: 60, d: -80};
const s = new Searcher(); s.noBook = true;
const positions = [], problems = [];
set.positions.forEach(([fen, task], k) => {
  let c; try { c = new Chess(fullFen(fen)); } catch (e) { problems.push(`${k + 1}: illegal (${e.message})`); return; }
  let sol = null;
  if (task === 'm1') sol = matesIn1(c)[0]?.san;
  else if (task === 'm2') sol = keysIn2(c, 1)[0]?.san;
  else {
    const r = s.choose(fullFen(fen), 'master');
    if (r.score < KEEP[task]) problems.push(`${k + 1}: Simba scores the best move ${r.score}, below the task (${task})`);
    sol = c.move({from: r.move.slice(0, 2), to: r.move.slice(2, 4), promotion: r.move[4]}).san;
  }
  if (!sol) problems.push(`${k + 1}: no ${task === 'm2' ? 'mate in two' : 'mate in one'}`);
  positions.push([fen, 0, sol, task]);
});
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
const ids = new Set(HOMEWORK.map(x => x.id));
let id = date; for (let i = 2; ids.has(id); i++) id = date + '-' + i;
const entry = {id, date, title: opt('--title') || set.title || '', task: positions[0][3], range: '1–' + positions.length, link: code, positions};
console.log(JSON.stringify(entry, null, 1));
if (args.includes('--dry')) process.exit(0);
const file = new URL('../src/homework-added.js', import.meta.url);
const src = readFileSync(file, 'utf8');
const list = JSON.parse(src.slice(src.indexOf('[', src.indexOf('export const ADDED')), src.lastIndexOf(']') + 1) || '[]');
list.push(entry);
writeFileSync(file, src.slice(0, src.indexOf('export const ADDED')) + 'export const ADDED = ' + JSON.stringify(list, null, 1) + ';\n');
console.log(`added ${id}: ${positions.length} positions`);
