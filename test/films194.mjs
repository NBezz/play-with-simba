// Exercise the studies independently of the projector's choice scorer.
import assert from 'node:assert/strict';
import {Chess, validateFen} from 'chess.js';
import {films194} from '../src/feat/films194.js';

const positions=new Set(), quizKeys=new Set();
let legal=0, options=0, plies=0, black=0;
const opposite=side=>side==='w'?'b':'w';
const squareOf=(c,type,color)=>c.findPiece({type,color})[0];

function translated(words) {
  assert.equal(words.length,4);
  assert.ok(words.every(w=>w.trim()===w && w.length));
  assert.match(words[1],/[а-яё]/i);
  assert.match(words[2],/[א-ת]/);
}
function verify(fen) {
  assert.equal(validateFen(fen).ok,true,fen);
  const c=new Chess(fen);
  assert.equal(c.fen(),fen,'FEN lost a right or an en passant square');
  for(const side of ['w','b']){
    assert.equal(c.findPiece({type:'k',color:side}).length,1);
  }
  const offTurn=squareOf(c,'k',opposite(c.turn()));
  assert.equal(c.isAttacked(offTurn,c.turn()),false,'Opponent already in check: '+fen);
  return c;
}
function validate(study) {
  const {fen,moves,choices,rule,goal,end}=study;
  translated(goal); translated(end);
  assert.ok(['mate','queen'].includes(rule));
  const c=verify(fen);
  const line=moves.map(san=>{
    assert.equal(c.isGameOver(),false);
    const m=c.move(san,{strict:true});
    assert.equal(m.san,san);
    verify(m.after);
    return m;
  });
  plies+=line.length;
  const last=line.at(-1);
  const before=verify(last.before), after=verify(last.after);
  const positionKey=last.before.split(' ').slice(0,4).join(' ');
  assert.ok(!quizKeys.has(positionKey),'Repeated quiz: '+positionKey);
  quizKeys.add(positionKey);
  assert.ok(!positions.has(fen));
  positions.add(fen);
  const all=before.moves({verbose:true});
  // Replay each candidate. Never infer checkmate from the displayed SAN,
  // from the selected answer or from the subset offered in the interface.
  const hits=[];
  for(const m of all) {
    const test=new Chess(last.before);
    const target=test.get(m.to);
    const result=test.move({from:m.from,to:m.to,promotion:m.promotion});
    assert.equal(result.lan,m.lan);
    const win=rule==='mate'?test.isCheckmate():
      target?.type==='q'&&target.color!==before.turn()&&result.captured==='q';
    if(win) hits.push(result.lan);
    legal++;
  }
  assert.deepEqual(hits,[last.lan],positionKey);
  assert.equal(choices.length,3);
  const answers=choices.map(san=>{
    const m=new Chess(last.before).move(san,{strict:true});
    assert.equal(m.san,san); options++;
    return m;
  });
  assert.equal(new Set(answers.map(m=>m.to)).size,3,'Touch targets must be distinct');
  assert.equal(answers.filter(m=>m.lan===last.lan).length,1);
  assert.equal(after.isCheckmate(),rule==='mate');
  return {before,after,last,line};
}
function controls(c,from,...squares) {
  for(const sq of squares)
    assert.ok(c.attackers(sq,c.get(from).color).includes(from),from+' does not cover '+sq);
}
function verifyTheme(i,{line,before,after,last},drill) {
  const own=last.color, opponent=opposite(own);
  const king=squareOf(after,'k',opponent);
  switch(i) {
    case 0: { // sealed back rank
      assert.equal(last.piece,'r');
      assert.equal(last.captured,'r');
      for(const sq of (drill?['a7','b7','c7']:['f2','g2','h2']))
        assert.deepEqual(before.get(sq),{color:opponent,type:'p'});
      if(!drill)assert.equal(line[1].captured,'q');
      break;
    }
    case 1: {
      assert.equal(last.piece,'b');
      assert.equal(last.captured,'q');
      if(!drill){
        const check=new Chess(line[0].after);
        assert.equal(check.inCheck(),true);
        assert.equal(check.isAttacked('d7','w'),false);
        controls(check,'a4','b5');
        assert.equal(check.get('c6').type,'k');
        assert.equal(check.get('d7').type,'q');
        controls(before,'b5','d7');
      }else controls(before,'g5','f4','e3');
      break;
    }
    case 2: { // legally reconstruct the otherwise invisible last move
      assert.equal(last.isEnPassant(),true);
      if(drill){
        const earlier=verify('8/5b2/1k6/8/K1p4r/P7/1P6/8 w - - 0 28');
        assert.equal(earlier.move('b4',{strict:true}).after,last.before);
      }else assert.equal(line[1].lan,'g7g5');
      controls(after,drill?'h4':'a5',king);
      assert.equal(after.get(drill?'b4':'g5'),undefined);
      break;
    }
    case 3: {
      assert.ok(drill?last.isKingsideCastle():last.isQueensideCastle());
      const escape=drill?'g2':'c7';
      controls(after,last.to,escape);
      const sameRook=new Chess(last.before);
      sameRook.move(drill?'Rf1+':'Rd8+',{strict:true});
      assert.deepEqual(sameRook.moves(),['K'+escape]);
      break;
    }
    case 4: {
      const [a,b,pawn]=drill?['b6','b8','b7']:['g1','g3','g2'];
      controls(after,squareOf(after,'n',own),a,b);
      assert.deepEqual(after.get(pawn),{color:opponent,type:'p'});
      assert.equal(last.piece,'r');
      break;
    }
    case 5: {
      const checkers=after.attackers(king,own).map(sq=>after.get(sq).type);
      assert.deepEqual(checkers.sort(),['b','r']);
      break;
    }
    case 6: {
      assert.equal(last.piece,'n');
      assert.equal(last.captured,'q');
      if(!drill){
        assert.equal(line[0].promotion,'n');
        controls(new Chess(line[0].after),'g1','f3','e2');
        assert.equal(after.inCheck(),true);
      }else assert.equal(last.lan,'c8d6');
      break;
    }
    case 7: {
      controls(after,drill?'h6':'a3',drill?'g7':'b2',king);
      if(drill)controls(after,'c4','f7','g8');
      else{
        controls(after,'f5','b1','c2');
        assert.equal(line[1].from,'b2');
      }
      break;
    }
  }
}
assert.equal(films194.length,8);
for(const [i,s] of films194.entries()) {
  translated(s.title);
  assert.ok(s.moves.length>=3&&s.moves.length<=6);
  assert.equal(s.drill.moves.length,1);
  assert.equal(s.rule,s.drill.rule);
  const film=validate(s), drill=validate(s.drill);
  assert.notEqual(film.last.color,drill.last.color);
  assert.notEqual(s.choices.indexOf(film.last.san),s.drill.choices.indexOf(drill.last.san));
  black+=Number(film.last.color==='b');
  verifyTheme(i,film,false);
  verifyTheme(i,drill,true);
}
assert.equal(black,5);
assert.equal(options,48);
assert.equal(positions.size,16);
console.log('PASS films194: 8 films + 8 drills, '+plies+' plies, '+options+' choices, '+legal+' legal moves tested, 16 unique solutions, theme checks, 4 languages.');
