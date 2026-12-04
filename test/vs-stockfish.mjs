// Our engine against Stockfish 19 lite with UCI_LimitStrength at a given Elo.
// usage: node test/vs-stockfish.mjs <elo> <games> [level] [enginePath] [offset]
import {createRequire} from 'module';
import {Chess} from 'chess.js';
const require = createRequire(import.meta.url);
const elo = +process.argv[2] || 1800, games = +process.argv[3] || 4, level = process.argv[4] || 'expert', offset = +process.argv[6] || 0;
const {Searcher} = await import(process.argv[5] || '../src/engine.js');
const sfPath = process.env.SF || 'stockfish';

function makeSF() {
  let waiter = null; const buf = [];
  const sf = require(sfPath)('lite-single', line => { buf.push(line); pump(); });
  function pump() { while (waiter && buf.length) { const l = buf.shift(); if (waiter.re.test(l)) { const w = waiter; waiter = null; w.done(l); } } }
  const send = c => sf.processCommand(c);
  const until = re => new Promise(done => { waiter = {re, done}; pump(); });
  return {send, until, sf};
}

const openings = ['e4 e5 Nf3 Nc6', 'd4 d5 c4 e6', 'e4 c5 Nf3 d6', 'd4 Nf6 c4 g6', 'e4 e6 d4 d5', 'c4 e5 Nc3 Nf6', 'e4 c6 d4 d5', 'Nf3 d5 g3 Nf6'];
const S = makeSF();
S.send('uci'); await S.until(/uciok/);
S.send('setoption name UCI_LimitStrength value true');
S.send(`setoption name UCI_Elo value ${elo}`);
S.send('isready'); await S.until(/readyok/);
let score = 0;
for (let g = offset; g < offset + games; g++) {
  const c = new Chess(); for (const m of openings[(g >> 1) % openings.length].split(' ')) c.move(m);
  const oursWhite = g % 2 === 0; const ours = new Searcher();
  S.send('ucinewgame'); S.send('isready'); await S.until(/readyok/);
  const start = c.history({verbose: true})[0].before;
  while (!c.isGameOver() && c.history().length < 240) {
    const ourTurn = (c.turn() === 'w') === oursWhite;
    let mv;
    if (ourTurn) {
      mv = ours.choose(c.fen(), level, c.history({verbose: true}).map(m => m.before)).move;
    } else {
      const ucis = c.history({verbose: true}).map(m => m.from + m.to + (m.promotion || ''));
      S.send(`position fen ${start} moves ${ucis.join(' ')}`);
      S.send('go movetime ' + (process.env.SFT || 1000) + '');
      mv = (await S.until(/^bestmove/)).split(' ')[1];
    }
    c.move({from: mv.slice(0, 2), to: mv.slice(2, 4), promotion: mv[4]});
  }
  let res = .5; if (c.isCheckmate()) res = (c.turn() === 'b') === oursWhite ? 1 : 0;
  score += res; console.log('game', g, oursWhite ? 'ours=W' : 'ours=B', res, c.history().length);
}
console.log(`vs SF elo ${elo} level ${level}: ${score} / ${games}`);
S.sf.terminate?.();
process.exit(0);
