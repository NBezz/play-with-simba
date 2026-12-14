// A read-only filmstrip built from moves which really occurred. Never run an engine or write scores.
import {Chess} from 'chess.js';
import {explain,sentence} from '../explain.js';
import {VALUE} from '../alerts.js';

const words={
  replay:['Show the moves','Разобрать ходы','הצגת המסעים','Revoir les coups'],
  sample:['How a fork works','Как работает вилка','איך עובד מזלג','La fourchette'],
  close:['Close','Закрыть','סגירה','Fermer'],
  next:['Next','Дальше','הבא','Suite'],
  prev:['Back','Назад','הקודם','Retour'],
  same:['Replay','Повторить','שוב','Rejouer'],
  tactic:['Two targets','Две цели','שתי מטרות','Deux cibles'],
  escape:['The king steps out of check. The knight still attacks the queen.','Король уходит из-под шаха. Конь по-прежнему нападает на ферзя.','המלך יוצא מהשח. הפרש עדיין מאיים על המלכה.','Le roi se met à l’abri. Le cavalier attaque toujours la dame.'],
  look:['Watch the highlighted piece.','Проследи за выделенной фигурой.','עקבו אחרי הכלי המסומן.','Observe la pièce en surbrillance.'],
  move:['Move','Ход','מסע','Coup']
};
export function exampleLine(){
  const c=new Chess('6k1/pp1q1p1p/6p1/3N4/2P5/5P2/PP4PP/6K1 w - - 0 1');
  return ['Nf6+','Kh8','Nxd7'].map(s=>c.move(s));
}
export function describe(move,lang){
  const c=new Chess(move.after);
  const ideas=explain(move.before,move.lan);
  const targets=[];
  if(ideas.some(i=>i.k==='fork')){
    const value=VALUE[move.promotion||move.piece];
    for (const p of c.board().flat()) if (p && p.color!==move.color &&
      c.attackers(p.square,move.color).includes(move.to) &&
      (p.type==='k'||VALUE[p.type]>value||!c.attackers(p.square,p.color).length))targets.push(p);
    targets.sort((a,b)=>VALUE[b.type]-VALUE[a.type]);
  }
  return {why:ideas.map(i=>sentence(i,lang)).join(' '),targets:targets.slice(0,2).map(p=>p.square)};
}
export function cell(sq,flipped){
  const n=(8-Number(sq[1]))*8+sq.charCodeAt(0)-97;
  return flipped?63-n:n;
}
// Chess.js records the king's leg of castling and the capturing pawn's
// destination. The other two squares are also useful in the still diagram.
export function extras(m) {
  const rank=m.from[1];
  const rook=m.flags.includes('k')?['h'+rank,'f'+rank]:
    m.flags.includes('q')?['a'+rank,'d'+rank]:null;
  const victim=m.flags.includes('e')?m.to[0]+rank:m.captured?m.to:null;
  return {rook,victim};
}

export function animateMove(diagram,m,flipped,miniBoard,{rook,victim},factor=1,former,watch) {
  if(document.hidden || document.documentElement.dataset.lite || matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const square=s=>diagram.children[cell(s,flipped)];
  const mover=square(m.to).firstElementChild;
  if(!mover?.animate)return;
  // Cinema supplies detached pieces from the preceding frame. A standalone
  // lesson can also replay a move from its recorded position.
  const before=!former&&(victim||m.promotion)?miniBoard(m.before,{flipped}):null;
  const duration=(rook?720:m.promotion?700:570)*factor;
  const active=[],ghosts=[];
  const play=(node,frames)=>{
    const anim=node.animate(frames,{duration});
    active.push(anim);
    return anim;
  };
  const glide=(node,from,to,arc,finish=1)=>{
    const a=cell(from,flipped),b=cell(to,flipped);
    const dx=a%8-b%8,dy=Math.floor(a/8)-Math.floor(b/8);
    // Move the top player's king towards the centre too, clear of the frame.
    const sign=a<8&&b<8?-1:1;
    const samples=watch && from===m.from ? [] : null;
    const frames=Array.from({length:17},(_,j)=>{
      const t=j/16,f=1-t*t*(3-2*t),rise=4*t*(1-t)*arc;
      // The diagram SVG spans 98% of a cell. Translate whole cell widths.
      samples?.push([t*finish, b%8 + dx*f, Math.floor(b/8) + dy*f - sign*rise]);
      return {offset:t*finish,transform:'translate('+dx*f*100/.98+'%,'+(dy*f-sign*rise)*100/.98+'%) scale('+(1+rise*.19)+')',opacity:1};
    });
    if(samples)watch(samples,duration);
    if(finish<1)frames.push({offset:1,transform:'none',opacity:0});
    return play(node,frames);
  };
  // Temporary pieces are invisible by default, so even a cancelled animation
  // or a jump to another frame can never leave a pawn on the final board.
  const temporary=(from,to,depth,run)=>{
    const node=former?former(from):before.children[cell(from,flipped)].firstElementChild;
    if(!node?.animate)return;
    node.style.zIndex=depth;
    node.style.opacity='0';
    square(to).append(node);ghosts.push(node);
    const anim=run(node);
    anim.onfinish=anim.oncancel=()=>node.remove();
  };
  if(victim)temporary(victim,victim,'0',node=>play(node,[
    {opacity:1,offset:0},{opacity:1,offset:m.promotion?.42:.54},
    {opacity:0,transform:'scale(.76)',offset:m.promotion?.71:.88}
  ]));
  if(m.promotion) {
    temporary(m.from,m.to,'2',node=>glide(node,m.from,m.to,.08,.78));
    play(mover,[{opacity:0},{opacity:0,offset:.78},{opacity:1}]);
  } else {
    glide(mover,m.from,m.to,rook?.8:m.piece==='n'?.58:.09);
    if(rook)glide(square(rook[1]).firstElementChild,rook[0],rook[1],0);
  }
  // Cancel synchronously on a seek. WAAPI's cancel event can arrive after
  // the next position has already been painted into these same cells.
  return ()=>{
    for(const anim of active)anim.cancel?.();
    for(const node of ghosts)node.remove();
  };
}
export function replayButton(X,chess,skip=0){
  const {pick,h,lang,miniBoard,POSE}=X;
  const tr=k=>pick(words[k],lang),title=tr(chess?'replay':'sample');
  const button=(label,fn,cls='')=>h('button',{type:'button',class:'ctl td-action '+cls,text:label,onclick:fn});
  const open=()=>{
    const moves=chess?chess.history({verbose:true}).slice(skip):exampleLine();
    if(!moves.length)return;
    const flipped=moves[0].color==='b';
    const stage=h('div',{class:'td-stage',dir:'ltr'});
    const line=h('div',{class:'td-text',role:'status','aria-live':'polite'});
    const count=h('bdi',{dir:'ltr'});
    const dlg=h('dialog',{class:'td-film',dir:lang==='he'?'rtl':'ltr','aria-label':title});
    let index=0,stopMotion;
    const settle=()=>{stopMotion?.();stopMotion=undefined};
    const hide=()=>{if(document.hidden)settle()};
    const previous=button(tr('prev'),()=>show(index-1));
    const forward=button(tr('next'),()=>show((index+1)%moves.length),'strong');
    const repeat=button(tr('same'),()=>show(index));
    const close=()=>{settle();if(dlg.open)dlg.close();dlg.remove();if(launch.isConnected)launch.focus({preventScroll:true})};
    const show=i=>{
      settle();index=i;
      const m=moves[i];
      const {rook,victim}=extras(m);
      const path=m.from+' → '+m.to+(rook?' + '+rook.join(' → '):victim&&victim!==m.to?' × '+victim:'')+' · '+m.san;
      const label=tr('move')+' '+(i+1)+' · '+path;
      const diagram=miniBoard(m.after,{flipped,label});
      const a=cell(m.from,flipped),b=cell(m.to,flipped);
      diagram.children[a].classList.add('td-source');diagram.children[b].classList.add('td-dest');
      if(rook){
        diagram.children[cell(rook[0],flipped)].classList.add('td-source');
        const landing=diagram.children[cell(rook[1],flipped)];
        landing.classList.add('td-dest');
        landing.style.zIndex='1';
      }
      if(victim&&victim!==m.to)diagram.children[cell(victim,flipped)].classList.add('td-source');
      stage.replaceChildren(diagram);
      // A replay can start at any move. Render its missing pieces individually.
      const former=X.pieceSVG&&(victim||m.promotion)?sq=>{
        const piece=sq===m.from?m.color+'p':(m.color==='w'?'b':'w')+m.captured;
        const holder=h('span');
        holder.innerHTML=X.pieceSVG(piece);
        return holder.firstElementChild;
      }:null;
      stopMotion=animateMove(diagram,m,flipped,miniBoard,{rook,victim},1,former);
      let why='',targets=[];
      try{({why,targets}=describe(m,lang))}catch{} // Setup lessons may have no kings.
      if(!chess && i===1)why=tr('escape');
      if(targets.length){
        const rays=targets.map((sq,j)=>{
          const target=cell(sq,flipped);
          const x=50+100*(b%8),y=50+100*Math.floor(b/8),u=50+100*(target%8),v=50+100*Math.floor(target/8);
          const scale=35/Math.hypot(x-u,y-v),colour=j?'#ffcb39':'#ff7155';
          return `<g style="--delay:${j?1.08:.55}s"><path d="M${x+(u-x)*scale} ${y+(v-y)*scale}L${u+(x-u)*scale} ${v+(y-v)*scale}" stroke="#442347" stroke-width="17"/><path d="M${x+(u-x)*scale} ${y+(v-y)*scale}L${u+(x-u)*scale} ${v+(y-v)*scale}" stroke="${colour}" stroke-width="10"/><circle cx="${u}" cy="${v}" r="44" stroke="${colour}" stroke-width="8"/></g>`;
        });
        const overlay=h('div',{class:'td-rays','aria-hidden':'true'});
        overlay.innerHTML='<svg viewBox="0 0 800 800" fill="none" stroke-linecap="round">'+rays.join('')+'</svg>';
        diagram.append(overlay);
      }
      line.replaceChildren(h('bdi',{dir:'ltr',text:path}),
        h('p',{text:why||tr('look')}));
      if(targets.length)line.append(h('small',{text:tr('tactic')+' · '+targets.join(' + ')}));
      previous.disabled=!i;forward.textContent=tr(i+1===moves.length?'same':'next');
      repeat.hidden=moves.length===1||i===moves.length-1;
      count.textContent=(i+1)+' / '+moves.length;
    };
    dlg.addEventListener('cancel',e=>{e.preventDefault();close()});
    document.addEventListener('visibilitychange',hide);
    dlg.addEventListener('close',()=>{
      settle();document.removeEventListener('visibilitychange',hide);dlg.remove();
    },{once:true});
    dlg.addEventListener('click',e=>{if(e.target===dlg)close()});
    dlg.append(h('header',{},h('img',{src:POSE('idea'),alt:''}),h('strong',{text:title}),count,button(tr('close'),close,'td-close')),
      stage,line,h('div',{class:'td-row'},previous,repeat,forward));
    document.body.append(dlg);show(0);dlg.showModal();
  };
  const launch=button(title,open,'td-launch');
  return launch;
}
