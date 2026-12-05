// The course "From zero" (src/learn.js): every step can be done, the stored pars are right, the texts are complete.
import {Chess} from 'chess.js';
import {alertsFor} from '../src/alerts.js';
import {LESSONS, TASK, WRONG, minMoves, firstMove, answers, judge, taskKey, battleMove, battleResult, goFen, useChess} from '../src/learn.js';
import {LESSONS as INDEX} from '../src/learn-index.js';
useChess(Chess, alertsFor);
let bad = 0, steps = 0;
const fail = (...a) => { bad++; console.log('FAIL', ...a); };
// the short index the first screen uses must agree with the lessons
if (JSON.stringify(INDEX) !== JSON.stringify(LESSONS.map(L => ({id: L.id, piece: L.piece, title: L.title, steps: L.steps.map(st => ({k: st.k}))})))) fail('learn-index.js differs from learn.js');
const four = (x, what) => { if (!Array.isArray(x) || x.length !== 4 || x.some(s => typeof s !== 'string' || !s.trim() || s.includes('—'))) fail('text', what); };
for (const [k, v] of Object.entries(TASK)) four(v, 'TASK.' + k);
for (const [k, v] of Object.entries(WRONG)) four(v, 'WRONG.' + k);
for (const L of LESSONS) {
  four(L.title, L.id + ' title'); four(L.rule, L.id + ' rule');
  L.steps.forEach((s, i) => {
    steps++;
    const name = L.id + ' #' + (i + 1);
    if (!TASK[taskKey(L, s)]) fail(name, 'no task text', taskKey(L, s));
    if (s.k === 'go') {
      const par = minMoves(s.fen, s.stars);
      if (par !== s.par) fail(name, 'par', s.par, 'should be', par);
      const c = new Chess(goFen(s.fen), {skipValidation: true}), f = firstMove(s.fen, s.stars);
      if (!f) fail(name, 'no first move'); else { const m = c.move({...f, promotion: 'q'}); if (minMoves(m.after, s.stars.filter(x => x !== m.to)) !== par - 1) fail(name, 'first move is not on a shortest way'); }
    } else if (s.k === 'q') {
      const c = new Chess(s.fen), all = c.moves({verbose: true}), ok = answers(s);
      if (!ok.length) fail(name, 'no answer');
      if (ok.length === all.length && !['king'].includes(s.want)) fail(name, 'every move is an answer');
      for (const m of all) { c.move(m); const j = judge(s, c, m); c.undo(); if (j !== null && !WRONG[j]) fail(name, 'no text for', j); }
      if (s.want === 'nostale') { const st = all.filter(m => { c.move(m); const x = c.isStalemate(); c.undo(); return x; }); if (!st.length) fail(name, 'no stalemate trap'); if (ok.length !== 1) fail(name, 'mates', ok.map(m => m.san)); }
      if (s.want === 'take') { const prot = all.filter(m => m.captured && m.to !== s.sq); if (!prot.length) fail(name, 'no protected piece to tempt'); }
      console.log('  ', name, s.want, ok.map(m => m.san).join(' '));
    } else if (s.k === 'battle') {
      // Simba against a random player: the games end, and Simba, moving second, wins most of them
      let x = 9; const rng = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 1e6) / 1e6; };
      const tally = {w: 0, b: 0, draw: 0};
      for (let g = 0; g < 30; g++) {
        const c = new Chess(goFen(s.fen), {skipValidation: true}); let res = null, n = 0;
        while (!res && n++ < 80) {
          const ms = c.moves({verbose: true}).filter(m => !m.promotion || m.promotion === 'q');
          const m = c.turn() === 'w' ? ms[Math.floor(rng() * ms.length)] : battleMove(c.fen(), rng, 3);
          res = battleResult(c, c.move(m));
        }
        if (!res) fail(name, 'game did not end'); else tally[res]++;
      }
      if (tally.b < 18) fail(name, 'Simba too weak against random play', JSON.stringify(tally));
      console.log('  ', name, 'battle vs random', JSON.stringify(tally));
    }
  });
}
// the opening repertoire: every line is legal, and Simba follows the pupil's opening only from the other side
{ const R = await import('../src/repertoire.js'); const b = R.checkLines(); if (b.length) fail('repertoire lines', b.join('; '));
  if (R.simbaLineMove(R.repById('italian'), ['e4'], 'b', () => 0) !== 'e5' || R.simbaLineMove(R.repById('italian'), ['e4', 'c5'], 'w') !== null || R.simbaLineMove(R.repById('italian'), [], 'w') !== null) fail('simbaLineMove');
  for (const r of R.REPERTOIRE) { four(r.name, r.id + ' name'); four(r.idea, r.id + ' idea'); } }
console.log(bad ? `learn: ${bad} failed` : `learn: ${LESSONS.length} lessons, ${steps} steps, all good`);
process.exit(bad ? 1 : 0);
