import {Position, perft, Searcher} from '../src/engine.js';
import {Chess} from 'chess.js';
const cases = [
 ['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',4,197281],
 ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1',3,97862],
 ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1',5,674624],
 ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1',4,422333],
 ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8',3,62379],
];
for (const [f,d,exp] of cases){const t=performance.now();const n=perft(new Position(f),d);console.log(n===exp?'OK ':'BAD',n,exp,((performance.now()-t)|0)+'ms')}
// compare legal move sets with chess.js across random games
let bad=0;
for(let g=0;g<200;g++){const c=new Chess();for(let i=0;i<120&&!c.isGameOver();i++){
 const p=new Position(c.fen());const mine=p.legalMoves().map(Position.uci).sort().join();
 const theirs=c.moves({verbose:true}).map(m=>m.from+m.to+(m.promotion||'')).sort().join();
 if(mine!==theirs){bad++;console.log('MISMATCH',c.fen());break}
 const ms=c.moves();c.move(ms[Math.floor(Math.random()*ms.length)]);}}
console.log('random games mismatches',bad);
const s=new Searcher();
for(const lvl of ['novice','club','expert']){const t=performance.now();const r=s.choose('r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',lvl);console.log(lvl,r,(performance.now()-t)|0,'ms')}
console.log('mate in 1', new Searcher().choose('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1','novice'));
