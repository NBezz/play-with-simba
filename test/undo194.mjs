// node test/undo194.mjs. Production PlayController and chess.js with a
// synchronous board substitute, in-memory score counters and controlled timers.
import assert from 'node:assert/strict';
import {Chess} from 'chess.js';
import makePlay from '../src/feat/play.js';
const noop=()=>{}, none=()=>null;
globalThis.__SIMBA_NATIVE__=true;
globalThis.document={hidden:false,documentElement:{dataset:{}}};
globalThis.matchMedia=()=>({matches:true});
const timers=[];
globalThis.setTimeout=fn=>timers.push(fn);
const flush=()=>timers.splice(0).forEach(fn=>fn());
function h(tag,attrs={},...kids) {
  return {tag,...attrs,children:kids,querySelector:none,style:{setProperty:noop},
    classList:{add:noop,remove:noop,toggle:noop},
    replaceChildren(...nodes){this.children=nodes;},
    append(...nodes){this.children.push(...nodes);},
    prepend(node){this.children.unshift(node);node.remove=()=>this.children.splice(this.children.indexOf(node),1);},
    querySelectorAll(sel){
      return this.children.filter(el=>el.class?.split(' ').some(key=>sel.includes('.'+key)));
    },
    get scrollHeight(){return this.children.length;},
    get lastChild(){return this.children.at(-1);},
    removeChild(node){assert.equal(this.children.pop(),node);}
  };
}
function fixture() {
  const points=[],city=[],results=[],ratings=[],badges=[],games=[],days=[],best=new Map();
  const X = {
    Chess,h,$:()=>h('div'),app:{toggleAttribute:noop,dataset:{mode:'play'}},
    t:key=>key,board:{set:noop,setAlerts:noop,clearArrows:noop,startFx:noop,drawFx:noop},
    bot:{cancel:noop},renderHud:noop,figurine:san=>san,openingInfo:none,clearResult:noop,simbaPeek:noop,
    voice:{say:noop},catPop:noop,announce:noop,moveWords:noop,flyCapture:noop,stopReview:noop,
    respect:{add:n=>points.push(n)},badges:{earn:key=>badges.push(key)},cityEarn:{add:k=>city.push(k)},
    logStore:{game:(id,r)=>games.push(r),day:key=>days.push(key)},gameId:noop,
    winStore:{win:(id,n)=>best.set(id,Math.min(n,best.get(id)??Infinity))},
    showNextSteps:noop,showResult:(mood,detail,n)=>results.push([mood,n]),
    rating:{update:(level,n)=>{ratings.push(n);return {change:1};}},levelElo:()=>700,
    head:h('head'),panel:h('panel'),cinemaButton:()=>h('button',{class:'cine-key cine-launch'}),ic:noop
  };
  const {PlayController}=makePlay(X);
  const p=X.controller=Object.assign(Object.create(PlayController.prototype),{
    token:0,settings:{adaptive:false,threats:false,level:'novice',colour:'w'},napWatch:noop
  });
  const controls=n=>{
    for(const cls of ['.cine-launch','.review-open']) assert.equal(X.panel.querySelectorAll(cls).length,n,cls);
  };
  return {p,X,controls,points,city,results,ratings,badges,games,days,best};
}
for(const [fen,from,to,colour] of [
 ['7k/6r1/5KQ1/8/8/8/8/8 w - - 0 1','g6','g7','w'],
 ['8/8/8/8/8/5kq1/6R1/7K b - - 0 1','g3','g2','b']
]) {
  const {p,X,controls,points,city,results,badges,games}=fixture();
  p.start({fen,colour});
  for(let i=0;i<3;i++) {
    await p.onMove({from,to});
    assert.ok(p.chess.isCheckmate());
    assert.equal(p.undoBtn.disabled,false);
    controls(1);
    // Leave the first result pending, undo, then drain its stale callback.
    if(i) flush();
    p.undo();
    flush();
    assert.equal(p.chess.fen(),fen);
    assert.equal(X.app.dataset.result,undefined);
    assert.equal(p.over,null);
    controls(0);
  }
  assert.deepEqual(points,[100]);
  assert.deepEqual(city,['win']);
  assert.deepEqual(games,['w']);
  assert.deepEqual(badges,['firstWin','quick','noHints']);
  assert.deepEqual(results,[['youWin',0],['youWin',0]]);
}
// Ordinary undos before the first finish preserve the right to score.
// A new game after a replay is a distinct session even with the same moves.
{
  const {p,X,controls,points,ratings,games,results}=fixture();
  for(let game=0;game<2;game++) {
    p.start();flush();
    assert.equal(X.app.dataset.result,undefined);
    controls(0);
    p.chess.move('d4');p.chess.move('d5');p.undo();
    for(const move of ['e4','e5','Bc4','Nc6','Qh5','Nf6']) p.chess.move(move);
    p.update();
    for(let i=0;i<2;i++) {
      if(i) p.undo();
      await p.onMove({from:'h5',to:'f7'});flush();
      assert.equal(X.app.dataset.result,'youWin');
      assert.equal(results.at(-1)[1],i?0:100);
      if(i) assert.equal(p.ratingChange,null);
      controls(1);
    }
  }
  assert.deepEqual(points,[100,100]);
  assert.deepEqual(ratings,[1,1]);
  assert.deepEqual(games,['w','w']);
}
// A stalemate can be repaired for the lesson. The task counts once even
// when the same mate is reached twice, and no second match reward appears.
{
  const {p,controls,points,city,days,best,results}=fixture();
  p.start({fen:'7k/8/5KQ1/8/8/8/8/8 w - - 0 1',colour:'w',win:'study'});
  await p.onMove({from:'g6',to:'f7'});flush();
  assert.equal(p.chess.isStalemate(),true);
  assert.equal(best.size,0);
  for(let i=0;i<2;i++) {
    p.undo();controls(0);
    await p.onMove({from:'g6',to:'g7'});flush();controls(1);
    assert.ok(p.chess.isCheckmate());
  }
  assert.deepEqual(points,[30]);
  assert.deepEqual(city,[]);
  assert.deepEqual(days,['win']);
  assert.equal(best.get('study'),1);
  assert.deepEqual(results,[['draw',30],['youWin',0],['youWin',0]]);
}
for(const end of ['flag','resign']) {
  const {p,controls,points,games,ratings,results}=fixture();
  p.start();
  for(const move of ['e4','e5','Nf3','Nc6']) p.chess.move(move);
  for(let i=0;i<2;i++) {
    p.chess.move('Bc4');p.chess.move('Bc5');
    p[end]();flush();controls(1);
    p.undo();controls(0);
  }
  assert.deepEqual(points,end==='flag'?[]:[100]);
  assert.deepEqual(games,end==='flag'?['l']:['w']);
  assert.deepEqual(ratings,end==='flag'?[0]:[1]);
  assert.equal(results[1][1],0);
}
console.log('PASS 194 game undo: both sides, stale results, one award per game, rating, practice, rematch, clock and resignation');
