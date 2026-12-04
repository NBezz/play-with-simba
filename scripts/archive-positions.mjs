// Builds candidate positions for "Find the grandmaster's move" from the club's game archive.
// Usage (from this folder):
//   node scripts/archive-positions.mjs <site>/content/game-analysis/jerusalem-masters-2026.json \
//        <site>/content/game-analysis/annotations.json [gameId:ply ...] > archive-positions.json
// Without gameId:ply pairs it takes every annotated moment (104 in the current archive).
// Each position is replayed with chess.js: the move from "before" must give exactly "after".
import {readFileSync} from 'node:fs';
import {Chess} from 'chess.js';

const [gamesFile, notesFile, ...picks] = process.argv.slice(2);
if (!gamesFile || !notesFile) { console.error('Usage: node scripts/archive-positions.mjs games.json annotations.json [id:ply ...]'); process.exit(1); }
const games = JSON.parse(readFileSync(gamesFile, 'utf8'));
const notes = JSON.parse(readFileSync(notesFile, 'utf8'));
const wanted = picks.length ? picks.map(p => { const [id, ply] = p.split(':'); return {id, ply: +ply}; })
  : Object.entries(notes).flatMap(([id, n]) => n.moments.map(m => ({id, ply: m.ply})));
const out = [], problems = [];
for (const {id, ply} of wanted) {
  const g = games[id];
  if (!g || !g.moves[ply - 1]) { problems.push(`${id}:${ply} not in the archive`); continue; }
  const move = g.moves[ply - 1];
  const before = ply === 1 ? new Chess().fen() : g.moves[ply - 2].fen;
  const chess = new Chess(before);
  let played;
  try { played = chess.move(move.san); } catch { problems.push(`${id}:${ply} ${move.san} is not legal`); continue; }
  if (chess.fen() !== move.fen) { problems.push(`${id}:${ply} result differs from the archive`); continue; }
  const note = notes[id]?.moments.find(m => m.ply === ply);
  out.push({
    id, ply, white: g.white, black: g.black, whiteId: g.whiteId, blackId: g.blackId,
    player: ply % 2 ? g.white : g.black, stage: g.stage, round: g.round, date: g.date, result: g.result,
    before, after: move.fen, san: move.san, from: played.from, to: played.to, promotion: played.promotion,
    // The archive note explains the moment and often names the move: use it after the answer, never as the question.
    noteAfterAnswer: note ? [note.en, note.ru, note.he, note.fr] : null,
    analysis: {en: `/game-analysis/jerusalem-masters-2026/${id}#ply-${ply}`, ru: `/ru-game-analysis/jerusalem-masters-2026/${id}#ply-${ply}`, he: `/he-game-analysis/jerusalem-masters-2026/${id}#ply-${ply}`, fr: `/fr-game-analysis/jerusalem-masters-2026/${id}#ply-${ply}`}
  });
}
if (problems.length) console.error(problems.join('\n'));
console.error(`${out.length} positions checked, ${problems.length} problems`);
process.stdout.write(JSON.stringify(out, null, 1) + '\n');
