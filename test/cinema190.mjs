// Offline regression checks for the actual films, controls and animations.
// No browser, wall-clock delays, engine worker or saved game is required.
import assert from 'node:assert/strict';
import {getEventListeners} from 'node:events';
import {Chess} from 'chess.js';
import {LANGS,pick} from '../src/content.js';
import {filmFor,installCinema,stories} from '../src/feat/cinema190.js';

assert.deepEqual(LANGS,['en','ru','he','fr']);
assert.equal(stories.length,12);
const positions=new Set();
let evaluated=0;
for(const story of stories) {
  const film=filmFor(story),drill=filmFor(story.drill);
  assert.notEqual(film.flipped,drill.flipped);
  assert.equal(drill.moves.length,1);
  for(const s of [story,story.drill]) {
    const {moves,answers}=filmFor(s);
    const last=moves.at(-1),chess=new Chess(last.before);
    positions.add(last.before.split(' ').slice(0,4).join(' '));
    assert.equal(chess.isGameOver(),false);
    assert.equal(new Set(answers.map(a=>a.to)).size,3);
    assert.deepEqual(moves.map(x=>x.san),s.moves);
    assert.deepEqual(s.choices.map(x=>new Chess(last.before).move(x,{strict:true}).san),s.choices);
    assert.ok(['mate','queen'].includes(s.rule));
    for(const text of [s.goal,s.end])for(const l of LANGS)assert.ok(pick(text,l).trim());
    const solutions=[];
    for(const m of chess.moves({verbose:true})) {
      evaluated++;
      const old=chess.get(m.to);
      chess.move(m);
      if(s.rule==='queen'?old?.type==='q':chess.isCheckmate())solutions.push(m.lan);
      chess.undo();
    }
    assert.deepEqual(solutions,[last.lan]);
    assert.equal(answers.filter(a=>a.correct).length,1);
  }
}
assert.equal(positions.size,24);
console.log('Unique solutions across',positions.size,'positions and',evaluated,'legal moves');
const originals=JSON.stringify(stories);
for (const [i,s] of stories.entries()) {
  const {moves,answers,flipped}=filmFor(s);
  assert.deepEqual(moves.map(m=>m.san),s.moves);
  const chess=new Chess(s.fen);
  for (const m of moves) {
    assert.equal(m.before,chess.fen());
    assert.equal(chess.move(m.san,{strict:true}).after,m.after);
  }
  const final=moves.at(-1), before=new Chess(final.before);
  assert.equal(flipped,before.turn()==='b');
  assert.equal(chess.isCheckmate(),s.rule==='mate');
  // Verify the goal independently, including moves NOT offered as answers.
  const solutions=before.moves({verbose:true}).filter(m=>s.rule==='queen'?m.captured==='q':m.san.endsWith('#'));
  assert.deepEqual(solutions.map(m=>m.lan),[final.lan]);
  assert.equal(answers.length,3);
  assert.equal(new Set(answers.map(a=>a.text)).size,3);
  assert.equal(answers.filter(a=>a.correct).length,1);
  for (const [j,answer] of answers.entries()) {
    const option=new Chess(final.before).move(s.choices[j],{strict:true});
    assert.equal(answer.text,option.from+' → '+option.to);
    assert.equal(answer.correct,option.lan===solutions[0].lan);
  }
  for (const words of [s.title,s.goal,s.end]) {
    assert.equal(words.length,LANGS.length);
    for (const lang of LANGS) assert.ok(pick(words,lang)?.trim());
  }
}
assert.throws(()=>filmFor({...stories[0],choices:['O-O-O']}));

// Simulate h() separately from native append(), which stringifies null.
let focus,launcher,animations=[],reduced=false;
const timers=new Map();
let seq=0;
globalThis.setTimeout=(fn,ms)=>{timers.set(++seq,{fn,ms});return seq;};
globalThis.clearTimeout=id=>timers.delete(id);
function tick() {
  assert.equal(timers.size,1);
  const [id,{fn,ms}]=timers.entries().next().value;
  timers.delete(id); fn(); return ms;
}
function finishAnimations() {
  for (const a of animations) a.onfinish?.();
  animations=[];
}
function h(tag,attrs={},...children) {
  const n={tag,style:{},children:[],attrs:{...attrs},events:{},isConnected:true,
    textContent:attrs.text??'',classList:new Set((attrs.class||'').split(' ')),
    setAttribute(k,v){this.attrs[k]=String(v);},
    append(...list){
      for (let node of list) {
        if (!node||typeof node!=='object') node=h('#text',{text:String(node)});
        node.remove();node.parent=this;this.children.push(node);
      }
    },
    before(node){launcher=node;},after(node){launcher=node;},
    get firstElementChild(){return this.children[0];},
    replaceChildren(...list){this.children=[];this.append(...list);},
    remove(){if (this.parent) this.parent.children=this.parent.children.filter(c=>c!==this);this.parent=null;},
    showModal(){this.open=true;},
    addEventListener(name,handler){this.events[name]=handler;},
    click(){if (!this.disabled) this.attrs.onclick();},
    focus(){focus=this;},
    close(){this.open=false;this.events.close();},
    animate(frames,{duration}){
      assert.doesNotMatch(JSON.stringify(frames),/NaN|Infinity|undefined/);
      const a={duration}; animations.push(a); return a;
    }
  };
  n.append(...children.filter(c=>c!==null&&c!==undefined&&c!==false));
  return n;
}
function miniBoard(fen,{flipped,label}) {
  const grid=h('board',{fen,flipped,label});
  const pieces=new Chess(fen).board().flat();
  for (const p of flipped?pieces.reverse():pieces) grid.append(h('sq',{},p?h('svg',{piece:p.type}):null));
  return grid;
}
const dialog=()=>document.body.children.find(n=>n.open);
globalThis.document=Object.assign(new EventTarget(),{hidden:false,documentElement:{dataset:{}},
  body:h('body'),querySelector:()=>dialog()});
globalThis.matchMedia=()=>({matches:reduced});
const all=n=>[n,...n.children.flatMap(all)];
const find=key=>all(dialog()).find(n=>n.tag===key||n.classList.has('cine-'+key));
const board=()=>find('stage').firstElementChild;
const caption=()=>find('legend').children[1].textContent;
const click=key=>find(key).click();
function close(launch) {
  click('close'); finishAnimations();
  assert.equal(timers.size,0);
  assert.equal(document.body.children.length,0);
  assert.equal(getEventListeners(document,'visibilitychange').length,0);
  assert.equal(focus,launch);
}
for (const lang of LANGS) {
  let saved=null,writes=0;
  globalThis.localStorage={
    getItem:k=>saved,
    setItem(k,v){assert.equal(k,'simba-cinema-194');saved=v;writes++}
  };
  const X={h,miniBoard,pick,lang,app:{querySelector:()=>h('home')}};
  installCinema(X);
  launcher.click();launcher.click();
  assert.equal(dialog().attrs.dir,lang==='he'?'rtl':'ltr');
  assert.equal(document.body.children.length,1);
  assert.equal(getEventListeners(document,'visibilitychange').length,1);
  assert.equal(find('select').children.length,stories.length);
  for (const key of ['prev','next','slow','close','select','input']) assert.ok(find(key).attrs['aria-label']?.trim());
  for (const [i,s] of stories.entries()) {
    const {moves,answers,flipped}=filmFor(s);
    const select=find('select');
    select.value=String(i); select.events.change();
    assert.ok(select.children[i].textContent.includes(pick(s.title,lang)));
    assert.equal(board().attrs.fen,s.fen);
    assert.equal(board().attrs.flipped,flipped);
    assert.ok(find('prev').disabled);
    assert.equal(find('input').max,moves.length);
    click('slow');assert.equal(find('slow').attrs['aria-pressed'],'true');
    const delay=tick();
    assert.ok(animations.length && animations.every(a=>a.duration>1000));
    finishAnimations();
    click('play');assert.equal(timers.size,0);
    click('prev');assert.equal(board().attrs.fen,s.fen);
    click('slow');click('play');
    assert.equal(tick()*2,delay);
    for (let j=1;j<moves.length-1;j++) tick();
    finishAnimations();
    assert.equal(timers.size,0);
    assert.equal(board().attrs.fen,moves.at(-1).before);
    assert.ok(caption().includes(pick(s.goal,lang)));
    const keys=find('choices').children;
    assert.deepEqual(keys.map(k=>k.textContent),answers.map(a=>a.text));
    assert.equal(board().children.filter(c=>c.attrs['data-candidate']).length,3);
    assert.deepEqual(keys.map(k=>k.attrs['data-choice']),['A','B','C']);
    for (const [j,a] of answers.entries()) if (!a.correct) {
      keys[j].click();assert.ok(keys[j].disabled);
      assert.ok(caption().trim() && !caption().includes(pick(s.end,lang)));
      assert.equal(board().attrs.fen,moves.at(-1).before);
    }
    keys[answers.findIndex(a=>a.correct)].click();
    finishAnimations();
    assert.equal(focus,find('play'));
    assert.ok(caption().endsWith(pick(s.end,lang)) && caption()!==pick(s.end,lang));
    assert.equal(board().attrs.fen,moves.at(-1).after);
    assert.ok(find('next').disabled);
    assert.equal(board().children.filter(n=>n.classList.has('td-king')).length,/[+#]$/.test(moves.at(-1).san)?1:0);
    click('prev');click('play');finishAnimations();
    assert.equal(caption(),pick(s.end,lang)); // Revealing never counts as solving.
    assert.equal(writes,2*i+1);
    click('practice');
    const bonus=filmFor(s.drill);
    assert.equal(board().attrs.fen,s.drill.fen);
    assert.equal(board().attrs.flipped,bonus.flipped);
    assert.ok(caption().includes(pick(s.drill.goal,lang)));
    assert.equal(timers.size,0);
    // Reveal, then replay: no automatic solution, no unearned credit.
    click('play');finishAnimations();
    assert.equal(caption(),pick(s.drill.end,lang));
    click('play');assert.equal(timers.size,0);
    const options=find('choices').children;
    options[bonus.answers.findIndex(a=>!a.correct)].click();
    assert.ok(caption().includes(pick(s.drill.goal,lang)));
    assert.equal(writes,2*i+1);
    options[bonus.answers.findIndex(a=>a.correct)].click();finishAnimations();
    assert.equal(board().attrs.fen,bonus.moves[0].after);
    assert.ok(caption().endsWith(pick(s.drill.end,lang)));
    assert.equal(writes,2*i+2);
    assert.ok(find('score').textContent.endsWith((2*i+2)+' / 24'));
    assert.ok(select.children[i].textContent.endsWith('✓✓'));
    click('prev');
    find('choices').children[bonus.answers.findIndex(a=>a.correct)].click();
    finishAnimations();
    assert.equal(writes,2*i+2);
    click('another');
    assert.equal(board().attrs.fen,stories[(i+1)%stories.length].fen);
  }
  document.hidden=true;document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(timers.size,0);
  document.hidden=false;
  click('play');assert.equal(timers.size,1);
  close(launcher);

  assert.equal(Number(saved),2**24-1);
  installCinema(X);
  for (const policy of ['lite','reduced']) {
    reduced=policy==='reduced';document.documentElement.dataset.lite=policy==='lite'?'yes':'';
    launcher.click();assert.equal(timers.size,0);assert.ok(find('score').textContent.endsWith('24 / 24'));
    click('next');assert.equal(animations.length,0);
    const input=find('input');input.value=3;input.events.input();
    assert.equal(caption(),pick(stories[0].end,lang));
    close(launcher);
  }
  reduced=false;document.documentElement.dataset.lite='';
  X.cinemaButton(new Chess()).click();assert.equal(dialog(),undefined);
  for (const line of [['e4','e5','Nf3','Nc6','Bc4','Bc5','O-O'],['e4','a6','e5','d5','exd6']]) {
    const c=new Chess(), moves=line.map(san=>c.move(san)),before=c.pgn();
    const own=X.cinemaButton(c,true);
    own.click();
    assert.equal(find('select'),undefined);
    assert.ok(!all(dialog()).some(n=>n.tag==='#text'&&n.textContent==='null'),'own game contains literal null');
    assert.equal(timers.size,0);
    assert.equal(board().attrs.flipped,true);
    click('play');
    for (const m of moves) {
      tick();finishAnimations();
      assert.equal(board().attrs.fen,m.after);
      assert.equal(find('choices').children.length,0);
    }
    assert.equal(timers.size,0);
    assert.equal(board().children.filter(n=>n.classList.has('td-source')).length,2);
    assert.equal(board().children.filter(n=>n.classList.has('td-dest')).length,line.at(-1)==='O-O'?2:1);
    click('play');assert.equal(board().attrs.fen,moves[0].before);
    close(own);assert.equal(c.pgn(),before);
  }
}
assert.equal(JSON.stringify(stories),originals);
console.log('PASS cinema194: 12 films + 12 drills × 4 locales, unique goals, all 72 options, RTL, quiz, replay, speed, scrubbing, pause/close, lite, reduced, own game, castling and en passant.');
