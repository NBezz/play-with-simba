import {Searcher} from '../src/engine.js';
import {Chess} from 'chess.js';
const [a,b,games]=[process.argv[2],process.argv[3],+process.argv[4]||6];
let score={[a]:0,[b]:0};
const openings=['e4','d4','c4','Nf3','e4 e5','e4 c5','d4 d5','d4 Nf6'];
for(let g=0;g<games;g++){
 const c=new Chess(); for(const m of openings[g%openings.length].split(' ')) c.move(m);
 const white=g%2?b:a, black=g%2?a:b; const s={w:new Searcher(),b:new Searcher()};
 while(!c.isGameOver() && c.moveNumber()<120){
  const lvl=c.turn()==='w'?white:black;
  const hist=c.history({verbose:true}).map(m=>m.before);
  const r=s[c.turn()].choose(c.fen(),lvl,hist);
  c.move({from:r.move.slice(0,2),to:r.move.slice(2,4),promotion:r.move[4]});
 }
 let res='draw:'+(c.isStalemate()?'stalemate':c.isThreefoldRepetition()?'threefold':c.isInsufficientMaterial()?'insufficient':c.isDraw()?'50':'?')+' '+c.fen(); if(c.isCheckmate()){res=c.turn()==='w'?black:white; score[res]+=1} else {score[a]+=.5;score[b]+=.5}
 console.log('game',g,'W',white,'B',black,'->',res,c.moveNumber());
}
console.log(score);
