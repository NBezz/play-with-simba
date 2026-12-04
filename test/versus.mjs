// New engine against the previous one, same level and time, alternating colours.
import {Searcher as NewS} from '../src/engine.js';
const {Searcher: OldS} = await import(process.argv[4] || './engine_v1.js');
import {Chess} from 'chess.js';
const level = process.argv[2] || 'expert', games = +process.argv[3] || 8, scale = +process.argv[5] || 1, offset = +process.argv[6] || 0;
const openings = ['e4 e5 Nf3 Nc6', 'd4 d5 c4 e6', 'e4 c5 Nf3 d6', 'd4 Nf6 c4 g6', 'e4 e6 d4 d5', 'c4 e5 Nc3 Nf6', 'e4 c6 d4 d5', 'Nf3 d5 g3 Nf6'];
let score = 0;
for (let g = offset; g < offset + games; g++) {
  const c = new Chess(); for (const m of openings[(g >> 1) % openings.length].split(' ')) c.move(m);
  const newWhite = g % 2 === 0; const eng = {w: newWhite ? new NewS() : new OldS(), b: newWhite ? new OldS() : new NewS()}; eng.w.timeScale = eng.b.timeScale = scale; const opt = process.env.OPT ? JSON.parse(process.env.OPT) : null; if (opt) (newWhite ? eng.w : eng.b).opt = {...(newWhite ? eng.w : eng.b).opt, ...opt};
  while (!c.isGameOver() && c.history().length < 240) {
    const r = eng[c.turn()].choose(c.fen(), level, c.history({verbose: true}).map(m => m.before));
    c.move({from: r.move.slice(0, 2), to: r.move.slice(2, 4), promotion: r.move[4]});
  }
  let res = .5; if (c.isCheckmate()) res = (c.turn() === 'b') === newWhite ? 1 : 0;
  score += res; console.log('game', g, newWhite ? 'new=W' : 'new=B', res, c.history().length);
}
console.log('new engine score', score, '/', games);
