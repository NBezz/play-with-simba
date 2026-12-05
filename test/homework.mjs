// Every built-in homework position: legal, its solution is legal; a mate task's solution mates (and how many
// mates there are); a fork task's solution is the engine's choice or as good, and keeps the task's result.
import {Chess} from 'chess.js';
import {Searcher} from '../src/engine.js';
import {HOMEWORK, TOPICS, taskOf, encodeSet, decodeSet, fullFen, matesIn1, keysIn2, forcesMate} from '../src/homework.js';
let fails = 0, n = 0;
const fail = (...a) => { fails++; console.log('FAIL', ...a); };
const s = new Searcher(); s.noBook = true;
const THR = {w: 150, a: 60, d: -80};
const ids = new Set();
for (const set of HOMEWORK) {
  if (ids.has(set.id)) fail('duplicate id', set.id); ids.add(set.id);
  if (!TOPICS[set.topic] && !set.title) fail(set.id, 'no topic or title', set.topic);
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
    } else if (task === 'm2') {
      c.undo();
      if (!keysIn2(c).some(k => k.san === p[2])) fail(set.id, p[1], 'solution is not a mate-in-two key', p[2]);
    } else {
      c.undo();
      let r = s.choose(fen, 'master');
      // a slow or busy machine searches less deep in the same time: a doubtful result is looked at again, longer
      if (r.move !== m.from + m.to + (m.promotion || '') || r.score < THR[task]) { const ts = s.timeScale; s.timeScale = ts * 3; r = s.choose(fen, 'master'); s.timeScale = ts; }
      if (r.move !== m.from + m.to + (m.promotion || '')) fail(set.id, p[1], 'engine prefers', r.move, r.score, 'to', p[2]);
      if (r.score < THR[task]) fail(set.id, p[1], 'score below the task', task, r.score);
    }
  }
}
// mate in two: a Lichess puzzle (CC0) after the opponent's first move; the key is the only one
{
  const c = new Chess('r5k1/ppq2ppp/n1p5/3b2BB/3P4/P3Q3/5PPP/4R1K1 b - - 2 22'); c.move('f6');
  const keys = keysIn2(c).map(m => m.san);
  if (keys.join() !== 'Qe8+' || matesIn1(c).length) fail('mate in two keys', keys);
  c.move('Qe8+'); if (!forcesMate(c)) fail('after the key every reply allows mate');
  c.move('Rxe8'); if (matesIn1(c).map(m => m.san).join() !== 'Rxe8#') fail('the mate after the reply');
  const d = new Chess('4k3/8/4K3/8/8/8/R7/8 w - - 0 1');
  if (keysIn2(d).length !== 0 && matesIn1(d).length !== 1) fail('mate in one is not a key');
  const t0 = Date.now(); keysIn2(new Chess('r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4')); const dt = Date.now() - t0;
  if (dt > 3000) fail('mate-in-two search too slow', dt);
}
// a link set survives the trip, with its tasks
const code = encodeSet({title: 'Тест ♞ задание', date: '2026-12-05', positions: [['4k3/8/4K3/8/8/8/R7/8 w', 'm1'], ['8/8/2pkp3/3p4/3R1K2/5P2/8/8 b', 'w'], ['r5k1/ppq3pp/n1p2p2/3b2BB/3P4/P3Q3/5PPP/4R1K1 w', 'm2']]});
const back = decodeSet(code);
if (!back || back.title !== 'Тест ♞ задание' || back.date !== '2026-12-05' || back.positions.length !== 3 || back.positions[1][1] !== 'w' || back.positions[2][1] !== 'm2') fail('link round trip', JSON.stringify(back));
if (decodeSet('not-a-set!') !== null || decodeSet(encodeSet({title: 'x', date: 'bad', positions: [['xx w', 'm1']]})) !== null) fail('bad links rejected');
console.log(fails ? `${fails} failed` : `homework: ${HOMEWORK.length} sets, ${n} positions — all good`);
process.exit(fails ? 1 : 0);
