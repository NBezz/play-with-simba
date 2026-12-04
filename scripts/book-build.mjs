// Turns data/book-san.txt (one opening line per row, in SAN) into checked lines for the engine's book:
// every move must be legal, and Stockfish must call the final position roughly level. → data/book-extra.json
import {createRequire} from 'module';
import {readFileSync, writeFileSync} from 'fs';
import {Chess} from 'chess.js';
import {BOOK_LINES} from '../src/engine.js';
const require = createRequire(import.meta.url);
let waiter = null; const buf = [];
const sf = require(process.env.SF || 'stockfish')('lite-single', l => { buf.push(l); pump(); });
function pump() { while (waiter && buf.length) { const l = buf.shift(); waiter.seen(l); if (waiter.re.test(l)) { const w = waiter; waiter = null; w.done(l); } } }
const until = (re, seen = () => {}) => new Promise(done => { waiter = {re, done, seen}; pump(); });
sf.processCommand('uci'); await until(/uciok/);
const rows = readFileSync(process.argv[3] || new URL('../data/book-san.txt', import.meta.url), 'utf8').trim().split('\n');
const have = new Set(BOOK_LINES), good = [], report = {illegal: [], lopsided: [], duplicate: 0};
for (const row of rows) {
  const c = new Chess(); let ok = true;
  for (const san of row.trim().split(/\s+/)) { try { c.move(san); } catch { ok = false; report.illegal.push(row + '  ✗ ' + san); break; } }
  if (!ok) continue;
  const uci = c.history({verbose: true}).map(m => m.from + m.to + (m.promotion || '')).join(' ');
  if (have.has(uci) || [...have].some(h => h.startsWith(uci))) { report.duplicate++; continue; }
  let cp = null;
  sf.processCommand('ucinewgame'); sf.processCommand('position fen ' + c.fen()); sf.processCommand('go nodes ' + (process.argv[2] || 60000));
  await until(/^bestmove/, l => { const m = /score cp (-?\d+)/.exec(l); if (m) cp = +m[1]; });
  const white = c.turn() === 'w' ? cp : -cp;
  if (cp === null || white > 110 || white < -75) { report.lopsided.push(row + '  (' + white + ')'); continue; }
  have.add(uci); good.push(uci);
}
writeFileSync(process.argv[4] || new URL('../data/book-extra.json', import.meta.url), JSON.stringify(good));
console.log('lines read', rows.length, 'kept', good.length, 'duplicates', report.duplicate, 'illegal', report.illegal.length, 'lopsided', report.lopsided.length);
for (const x of report.illegal) console.log('ILLEGAL', x);
for (const x of report.lopsided) console.log('LOPSIDED', x);
process.exit(0);
