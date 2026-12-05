// Every built-in homework position: legal, its solution is legal; a mate task's solution mates (and how many
// mates there are); a fork task's solution is the engine's choice or as good, and keeps the task's result.
import {Chess} from 'chess.js';
import {Searcher} from '../src/engine.js';
import {HOMEWORK, TOPICS, taskOf, encodeSet, decodeSet, fullFen} from '../src/homework.js';
let fails = 0, n = 0;
const fail = (...a) => { fails++; console.log('FAIL', ...a); };
const s = new Searcher(); s.noBook = true;
const THR = {w: 150, a: 60, d: -80};
const ids = new Set();
for (const set of HOMEWORK) {
  if (ids.has(set.id)) fail('duplicate id', set.id); ids.add(set.id);
  if (!TOPICS[set.topic]) fail(set.id, 'no topic', set.topic);
  for (const p of set.positions) {
    n++;
    const task = taskOf(set, p), fen = fullFen(p[0]);
    let c; try { c = new Chess(fen); } catch (e) { fail(set.id, p[1], 'illegal', e.message); continue; }
    const other = new Chess(fen.replace(/ ([wb]) /, (_, x) => x === 'w' ? ' b ' : ' w '));
    if (other.inCheck()) fail(set.id, p[1], 'side not to move is in check');
    let m; try { m = c.move(p[2]); } catch { fail(set.id, p[1], 'solution is not legal', p[2]); continue; }
    if (task === 'm1') {
      if (!c.isCheckmate()) fail(set.id, p[1], 'solution does not mate', p[2]);
      c.undo();
      const mates = c.moves({verbose: true}).filter(x => { c.move(x); const k = c.isCheckmate(); c.undo(); return k; });
      if (mates.length > 1) console.log('note', set.id, '#' + p[1], 'mates:', mates.map(x => x.san).join(' '));
    } else {
      c.undo();
      const r = s.choose(fen, 'master');
      if (r.move !== m.from + m.to + (m.promotion || '')) fail(set.id, p[1], 'engine prefers', r.move, r.score, 'to', p[2]);
      if (r.score < THR[task]) fail(set.id, p[1], 'score below the task', task, r.score);
    }
  }
}
// a link set survives the trip, with its tasks
const code = encodeSet({title: 'Тест ♞ задание', date: '2026-12-05', positions: [['4k3/8/4K3/8/8/8/R7/8 w', 'm1'], ['8/8/2pkp3/3p4/3R1K2/5P2/8/8 b', 'w']]});
const back = decodeSet(code);
if (!back || back.title !== 'Тест ♞ задание' || back.date !== '2026-12-05' || back.positions.length !== 2 || back.positions[1][1] !== 'w') fail('link round trip', JSON.stringify(back));
if (decodeSet('not-a-set!') !== null || decodeSet(encodeSet({title: 'x', date: 'bad', positions: [['xx w', 'm1']]})) !== null) fail('bad links rejected');
console.log(fails ? `${fails} failed` : `homework: ${HOMEWORK.length} sets, ${n} positions — all good`);
process.exit(fails ? 1 : 0);
