// A self-contained projector. Chess.js supplies every position and special move.
// Never replay by making moves on the player's controller, board or clock.
import {films194} from './films194.js';
import {practice194, cinemaRecord} from './practice194.js';
import {Chess} from 'chess.js';
import {animateMove, cell, extras} from './lesson189.js';

const copy = {
  title:['Chess cinema','Шахматное кино','קולנוע שחמט','Cinéma des échecs'],
  invite:['12 films and 12 practice puzzles','12 фильмов и 12 заданий','12 סרטים ו־12 תרגילים','12 films et 12 exercices'],
  practice:['Try a new position','Новая позиция','עמדה חדשה','Nouvelle position'],
  drill:['Practice','Закрепление','תרגול','Exercice'],
  back:['Back to film','К фильму','בחזרה לסרט','Revoir le film'],
  solved:['Solved','Решено','פתרתם','Résolus'],
  again:['Try again','Решить снова','ניסיון נוסף','Réessayer'],
  own:['Watch my game','Посмотреть мою партию','לצפות במשחק שלי','Revoir ma partie'],
  close:['Close','Закрыть','סגירה','Fermer'],
  first:['Starting position','Начальная позиция','עמדת פתיחה','Position initiale'],
  next:['Step forward','Ход вперёд','מסע קדימה','Avancer'],
  prev:['Step back','Ход назад','מסע אחורה','Reculer'],
  start:['Play','Смотреть','הפעלה','Lecture'],
  repeat:['Replay','Ещё раз','שידור חוזר','Rejouer'],
  pause:['Pause','Пауза','השהיה','Pause'],
  seek:['Move number','Номер полухода','מספר המסע','Demi-coup'],
  slow:['Slow motion','Замедлить','הילוך איטי','Au ralenti'],
  white:['White to move','Ход белых','תור הלבן','Aux blancs'],
  black:['Black to move','Ход чёрных','תור השחור','Aux noirs'],
  retry:['Look again. Try another move.','Присмотрись и попробуй другой ход.','נסו מסע אחר.','Regarde encore. Essaie un autre coup.'],
  right:['Exactly!','Верно!','כל הכבוד!','Bravo !'],
  reveal:['Show move','Показать ход','הצגת המסע','Voir le coup'],
  another:['Next film','Следующий фильм','הסרט הבא','Film suivant'],
  library:['Choose a film','Выбери фильм','בחירת סרט','Choisis un film']
};
// Distractors are legal alternatives. Only the stated goal is scored, never a best-move claim.
const classics=[
  {
    title:['The queen trap','Ловушка для ферзя','מלכודת למלכה','Piège à la dame'],
    fen:'6k1/pp1q1p1p/6p1/3N4/2P5/5P2/PP4PP/6K1 w - - 0 1',
    moves:['Nf6+','Kh8','Nxd7'],choices:['Ne4','Nxd7','Ng4'],
    goal:['Take the queen.','Как забрать ферзя?','איך לוכדים את המלכה?','Comment prendre la dame ?'],
    end:['The knight checked the king and attacked the queen.','Конь дал шах и одновременно напал на ферзя.','הפרש נתן שח ותקף גם את המלכה.','Le cavalier a donné échec et attaqué la dame.']
  },{
    title:['The pawn race','Гонка пешек','מרוץ הרגלים','La course des pions'],
    fen:'8/P7/8/8/8/6K1/4p3/7k w - - 0 1',
    moves:['a8=Q+','Kg1','Qg2#'],choices:['Qg2#','Qh1+','Qa1+'],
    goal:['Find mate in one.','Найди мат в один ход.','מצאו מט במסע אחד.','Trouve le mat en un coup.'],
    end:['The new queen is protected by her king on g3.','Нового ферзя защищает король с g3.','המלך ב־g3 מגן על המלכה החדשה.','Le roi en g3 protège la nouvelle dame.']
  },{
    title:['An open diagonal','Открытая диагональ','אלכסון פתוח','Diagonale ouverte'],
    fen:'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    moves:['f3','e5','g4','Qh4#'],choices:['Qe7','Qf6','Qh4#'],
    goal:['How can Black give mate?','Как чёрным поставить мат?','איך השחור נותן מט?','Comment les noirs font-ils mat ?'],
    end:['The pawn left f2. The queen reaches the king along h4–e1.','Пешка ушла с f2. Ферзь добрался до короля по диагонали h4–e1.','הרגלי עזב את f2. המלכה נותנת מט באלכסון h4–e1.','Le pion a quitté f2. La dame donne mat sur la diagonale h4–e1.']
  },{
    title:['The trapped king','Спёртый мат','מט חנק','Mat à l’étouffée'],
    fen:'5r1k/6pp/8/4N3/2Q5/8/8/6K1 w - - 0 1',
    moves:['Nf7+','Kg8','Nh6+','Kh8','Qg8+','Rxg8','Nf7#'],choices:['Nxg8','Nf7#','Ng4'],
    goal:['Which knight move gives mate?','Какой ход коня ставит мат?','איזה מסע פרש נותן מט?','Quel coup de cavalier fait mat ?'],
    end:['His own rook and pawns block every escape.','Свои ладья и пешки отняли у короля все поля для отступления.','הצריח והרגלים שלו חוסמים כל דרך מילוט.','Sa tour et ses pions bloquent toutes les sorties.']
  }
];

export const stories = [
  ...classics.map((s,i)=>({...s, rule:i===0?'queen':'mate', drill:practice194[i]})),
  ...films194
];

export function filmFor(story) {
  const chess=new Chess(story.fen);
  const moves=story.moves.map(san=>chess.move(san,{strict:true}));
  const final=moves.at(-1);
  const answers=story.choices.map(san=>{
    const m=new Chess(final.before).move(san,{strict:true});
    return {to:m.to,text:m.from+' → '+m.to+(m.promotion?'='+m.promotion.toUpperCase():''),correct:m.lan===final.lan};
  });
  return {moves,answers,flipped:final.color==='b'};
}
const canAnimate=()=>!document.hidden && !document.documentElement.dataset.lite &&
  !matchMedia('(prefers-reduced-motion: reduce)').matches;
export function installCinema(X,makeCompanion) {
  const record=cinemaRecord(stories.length);
  const {h,pick,lang,miniBoard,pieceSVG,app}=X;
  const tr=k=>pick(copy[k],lang);
  const btn=(label,fn,cls='')=>h('button',{type:'button',class:'cine-key '+cls,onclick:fn,text:label});
  function createLauncher(chess,fromBlack=false) {
    const name=tr(chess?'own':'title');
    const launch=btn('',open,'cine-launch');
    launch.append(h('i',{'aria-hidden':'true'}),h('span',{},h('strong',{text:name}),
      chess?null:h('small',{text:tr('invite')})));
    function open() {
      if(document.querySelector('.cine190[open]'))return;
      const history=chess?.history({verbose:true});
      if(history&&!history.length)return;
      const dialog=h('dialog',{class:'cine190 td-film',dir:lang==='he'?'rtl':'ltr','aria-label':name});
      const cat=history ? null : makeCompanion?.();
      const title=h('strong',{text:name});
      const score=h('small',{class:'cine-score',dir:lang==='he'?'rtl':'ltr'});
      const heading=h('div',{class:'cine-heading'},title,history?null:score);
      const stage=h('div',{class:'td-stage cine-stage',dir:'ltr'});
      const count=h('bdi',{dir:'ltr',class:'cine-count'});
      const legend=h('div',{class:'cine-legend','aria-live':'polite'});
      const moveText=h('bdi',{dir:'ltr'}),caption=h('span');
      legend.append(moveText,caption);
      const choices=h('div',{class:'cine-choices',dir:'ltr'});
      const progress=h('input',{type:'range',min:0,step:1,'aria-label':tr('seek'),dir:'ltr'});
      const select=h('select',{'aria-label':tr('library')},...stories.map((s,i)=>h('option',{value:i,text:(i+1)+' · '+pick(s.title,lang)})));
      const prev=btn('◀',()=>seek(index-1),'cine-prev'),next=btn('▶',()=>seek(index+1),'cine-next');
      prev.setAttribute('aria-label',tr('prev'));next.setAttribute('aria-label',tr('next'));
      const play=btn('',toggle,'cine-play');
      const slower=btn('1×',()=>{
        factor=factor===1?2:1;
        slower.textContent=factor===1?'1×':'½×';
        slower.setAttribute('aria-pressed',String(factor===2));
        if(running)plan();
      },'cine-slow');
      slower.setAttribute('aria-label',tr('slow'));slower.setAttribute('aria-pressed','false');
      const close=btn('×',()=>dialog.close(),'cine-close');close.setAttribute('aria-label',tr('close'));
      const toolbar=h('div',{class:'cine-keys',dir:'ltr'},prev,play,next,slower);
      let moves,flipped,quiz,story,index=0,running=false,timer,factor=1,correct=false;
      let board,position,stopMotion,filmIndex=0,practice=false;
      function syncScore(){
        if(history)return;
        score.textContent=tr('solved')+' '+record.count()+' / '+(stories.length*2);
        for(const [i,s] of stories.entries()){
          const a=record.has(i,false),b=record.has(i,true);
          select.children[i].textContent=(i+1)+' · '+pick(s.title,lang)+(a||b?'   '+(a&&b?'✓✓':'✓'):'');
        }
      }
      const marks=[],candidates=[];
      function settle() {
        stopMotion?.();stopMotion=undefined;cat?.reset();
      }
      function clearFrame(){
        settle();
        for(const square of marks)square.classList.remove('td-source','td-dest','td-king');
        marks.length=0;
        for(const {target,choose} of candidates){
          target.removeAttribute('data-candidate');
          target.classList.remove('cine-miss');
          target.removeEventListener('click',choose);
        }
        candidates.length=0;
      }
      const question=()=>!!quiz&&index===moves.length-1;
      const finished=()=>index===moves.length;
      function update() {
        prev.disabled=!index;next.disabled=finished();
        play.textContent=tr(running?'pause':question()?'reveal':finished()?(practice?'again':'repeat'):'start');
        progress.value=index;
        count.textContent=index+' / '+moves.length;
      }
      function pause(){
        clearTimeout(timer);running=false;settle();update();
      }
      function plan(){
        clearTimeout(timer);
        if(!running)return;
        if(document.hidden||!dialog.open){pause();return}
        if(finished()||question()){running=false;update();return}
        timer=setTimeout(()=>{
          if(!running||document.hidden||!dialog.open){pause();return}
          draw(index+1,true);plan();
        },(index?1550:620)*factor);
      }
      function toggle() {
        if(running){pause();return}
        if(question()){seek(index+1);return}
        if(finished()){
          draw(0,false);
          if(practice){choices.firstElementChild?.focus({preventScroll:true});return}
        }
        running=true;update();plan();
      }
      function seek(pos,animate=true,won=false){
        if(pos===index){pause();return}
        clearTimeout(timer);running=false;
        draw(Math.max(0,Math.min(moves.length,pos)),animate&&pos===index+1,won);
      }
      function draw(pos,animate,won=false){
        clearFrame();
        index=pos;correct=won;
        if(won && story && finished()){
          record.solved(filmIndex,practice);
          syncScore();
        }
        const m=moves[index-1], fen=m?.after||moves[0].before;
        const side=tr(fen.split(' ')[1]==='w'?'white':'black');
        const notation=m?m.from+' → '+m.to+'  ·  '+m.san:tr(practice?'drill':'first');
        const label=finished()?notation:notation+' · '+side;
        // Compare recorded positions in FEN order. A seek can jump in either
        // direction, so never assume that the previous frame precedes this move.
        const nextPosition=fen.slice(0,fen.indexOf(' ')).replace(/[1-8/]/g,c=>c==='/'?'':' '.repeat(+c));
        const extra=m&&extras(m);
        let former;
        if(!board||!pieceSVG){
          board=miniBoard(fen,{flipped,label});
          stage.replaceChildren(board);
        }else{
          // Preserve only the outgoing nodes needed for a one-step animation.
          if(animate&&(extra.victim||m.promotion)){
            const victim=extra.victim&&board.children[cell(extra.victim,flipped)].firstElementChild;
            const pawn=m.promotion&&board.children[cell(m.from,flipped)].firstElementChild;
            former=sq=>sq===m.from?pawn:victim;
          }
          for(let i=0;i<64;i++){
            const c=nextPosition[i];
            if(position[i]===c)continue;
            const sq=board.children[flipped?63-i:i];
            if(c===' ')sq.replaceChildren();
            else sq.innerHTML=pieceSVG((c===c.toLowerCase()?'b':'w')+c.toLowerCase());
          }
          board.setAttribute('aria-label',label);
        }
        position=nextPosition;
        if(m){
          const mark=(square,cls)=>{
            square.classList.add('td-'+cls);
            if(pieceSVG)marks.push(square);
          };
          const highlight=(sq,cls)=>mark(board.children[cell(sq,flipped)],cls);
          highlight(m.from,'source');highlight(m.to,'dest');
          if(extra.rook){highlight(extra.rook[0],'source');highlight(extra.rook[1],'dest')}
          if(extra.victim&&extra.victim!==m.to)highlight(extra.victim,'source');
          if(animate){
            const mood=won?(m.san.endsWith('#')?'mate':'cheer'):question()?'focus':null;
            const watch=cat?(path,ms)=>cat.watch(path,ms,mood):null;
            stopMotion=animateMove(board,m,flipped,miniBoard,extra,factor,former,watch);
          }
          if(/[+#]$/.test(m.san)){
            const king=position.indexOf(m.color==='w'?'k':'K');
            if(king!==-1)mark(board.children[flipped?63-king:king],'king');
          }
        }
        if(choices.firstElementChild)choices.replaceChildren();
        moveText.textContent=notation;
        caption.textContent=finished()&&story?(correct?tr('right')+' ':'')+pick(story.end,lang):
          question()?side+' · '+pick(story.goal,lang):finished()?'':side;
        if(question()){
          for(const [j,answer] of quiz.entries()){
            const target=board.children[cell(answer.to,flipped)];
            const marker=String.fromCharCode(65+j);
            target.setAttribute('data-candidate',marker);
            const key=btn(answer.text,()=>{
              if(answer.correct){seek(index+1,true,true);play.focus({preventScroll:true})}
              else {
                settle();cat?.react('kind');
                key.disabled=true;target.classList.add('cine-miss');
                caption.textContent=tr('retry')+' '+pick(story.goal,lang);
              }
            },'cine-option');
            key.setAttribute('data-choice',marker);
            const choose=()=>key.click();
            target.addEventListener('click',choose);
            if(pieceSVG)candidates.push({target,choose});
            choices.append(key);
          }
        }else if(story&&finished()){
          choices.append(
            btn(tr(practice?'back':'practice'),()=>load(filmIndex,!practice),'cine-practice'),
            btn(tr('another'),()=>load((filmIndex+1)%stories.length),'cine-another'));

        }
        update();
      }
      function load(i,drill=false) {
        clearTimeout(timer);running=false;
        board=null; // A new story can change orientation.
        filmIndex=i;practice=drill;
        story=history?null:drill?stories[i].drill:stories[i];
        title.textContent=drill?tr('drill'):name;
        dialog.setAttribute('data-part',history?'replay':drill?'practice':'film');
        if(history){moves=history;flipped=fromBlack}
        else {
          select.value=String(i);
          ({moves,flipped,answers:quiz}=filmFor(story));
        }
        progress.max=moves.length;
        draw(0,false);
        if(drill)choices.firstElementChild?.focus({preventScroll:true});
        else if(canAnimate()&&!history)toggle();
      }
      function hide(){if(document.hidden)pause()}
      progress.addEventListener('input',()=>seek(Number(progress.value),false));
      select.addEventListener('change',()=>load(Number(select.value)));
      dialog.append(h('header',{},cat?h('span',{class:'cine-cat','aria-hidden':'true'},cat.el):null,heading,count,close),...(history?[]:[select]),stage,
        h('div',{class:'cine-transport'},progress,toolbar),legend,choices);
      document.body.append(dialog);
      dialog.addEventListener('close',()=>{
        clearTimeout(timer);running=false;clearFrame();
        cat?.destroy();
        document.removeEventListener('visibilitychange',hide);
        document.removeEventListener('pause',pause);
        globalThis.window?.removeEventListener('simba-lite',pause);
        media.removeEventListener?.('change',pause);
        dialog.remove();if(launch.isConnected)launch.focus({preventScroll:true});
      },{once:true});
      document.addEventListener('visibilitychange',hide);
      const media=matchMedia('(prefers-reduced-motion: reduce)');
      media.addEventListener?.('change',pause);
      document.addEventListener('pause',pause);
      globalThis.window?.addEventListener('simba-lite',pause);
      syncScore();
      dialog.showModal();load(0);
    }
    return launch;
  }
  X.cinemaButton=createLauncher;
  const home=app.querySelector('.hero-text .start-buttons');
  if(home)home.before(createLauncher());
}
