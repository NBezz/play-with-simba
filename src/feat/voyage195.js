import {crest195,panorama195} from './art195.js';
import {missions} from './routes195.js';
import {constellation,skyText} from './galaxy189.js';

const names = ['beacon','sail','dolphin','pegasus'];
const copy = {
  title:['Expeditions','Экспедиции','מסעות','Expéditions'],
  coast:['Ashdod at night','Над Ашдодом','לילה באשדוד','Nuit à Ashdod'],
  map:['Map','Карта','מפה','Carte'],
  beacon:['Lighthouse','Маяк','מגדלור','Phare'],
  sail:['Sailboat','Парусник','מפרשית','Voilier'],
  dolphin:['Dolphin','Дельфин','דולפין','Dauphin'],
  pegasus:['Pegasus','Пегас','פגסוס','Pégase'],
  mission:['Mission {n}','Миссия {n}','משימה {n}','Mission {n}'],
  next:['Next mission','Дальше','המשימה הבאה','Mission suivante'],
  back:['Classic game','Обычная игра','משחק רגיל','Jeu classique'],
  play:['Start mission {n}','Начать миссию {n}','להתחיל משימה {n}','Jouer la mission {n}'],
  resume:['Resume mission {n}','Продолжить миссию {n}','להמשיך במשימה {n}','Reprendre la mission {n}'],
  again:['Play again','Сыграть ещё','לשחק שוב','Rejouer'],
  one:['First star','Первая звезда','כוכב ראשון','Première étoile'],
  flag:['Last star','Последняя звезда','כוכב אחרון','Dernière étoile'],
  first:['Collect all stars. Start with the one marked 1.','Собери все звёзды. Начни со звезды с цифрой 1.','אספו את כל הכוכבים. התחילו בכוכב עם הספרה 1.','Ramasse les étoiles en commençant par le numéro 1.'],
  last:['Collect all the stars. Save the flag for last.','Собери все звёзды. Оставь звезду с флажком напоследок.','אספו את כל הכוכבים. השאירו את הדגל לסוף.','Ramasse toutes les étoiles. Garde le drapeau pour la fin.'],
  both:['Start at star 1. Collect the others, then reach the flag.','Сначала возьми звезду с цифрой 1. Собери остальные и закончи у флажка.','התחילו בכוכב 1. אספו את השאר וסיימו בדגל.','Commence par le 1. Ramasse les autres étoiles et termine au drapeau.'],
  final:['Now reach the flag on {n}.','Теперь к флажку на {n}.','עכשיו לדגל ב־{n}.','Rejoins le drapeau en {n}.'],
  after:['Find the remaining stars. You can land on a square twice.','Собери оставшиеся звёзды. На одну клетку можно вернуться.','אספו את שאר הכוכבים. אפשר לחזור לאותה משבצת.','Ramasse les étoiles restantes. Tu peux repasser sur la même case.'],
  goal:['Jumps','Прыжков','קפיצות','Sauts'],
  available:['Ready','Можно играть','זמין','Disponible'],
  unlock:['Complete mission {n} to open this one.','Сначала пройди миссию {n}.','קודם השלימו את משימה {n}.','Termine la mission {n} pour continuer.'],
  success:['Mission complete','Миссия пройдена','המשימה הושלמה','Mission réussie'],
  lit:['{n} shines in the sky!','В небе сияет созвездие «{n}»!','קבוצת הכוכבים {n} זוהרת!','La constellation « {n} » brille !'],
  all:['All four constellations are shining!','Все четыре созвездия сияют над Ашдодом!','כל ארבע קבוצות הכוכבים זוהרות מעל אשדוד!','Les quatre constellations brillent sur Ashdod !'],
  clean:['No hints','Без подсказок','בלי רמזים','Sans indice'],
  record:['Route {n}','Путь {n}','מסלול {n}','Trajet {n}'],
  replay:['Your routes','Твои пути','המסלולים שלך','Tes trajets'],
  try:['Can you find another way?','Получится найти другой путь?','אפשר למצוא עוד דרך?','Trouveras-tu un autre chemin ?'],
  line0:['Light the way home','Зажги маяк','הדליקו את המגדלור','Allume le phare'],
  line1:['Sail past the reefs','Обойди рифы','עקפו את השוניות','Évite les récifs'],
  line2:['Follow the waves','Поймай волну','תפסו את הגל','Suis la vague'],
  line3:['Fly over the port','Пролети над портом','עופו מעל הנמל','Survole le port']
};
export function tripText(lang,key,n) {
  const list=copy[key];
  return (list[['en','ru','he','fr'].indexOf(lang)] || list[0]).replace('{n}',String(n));
}
export function tripBadge(i) {
  return {id:names[i],label:names[i],art:crest195(i)};
}

export function marker195(r,sq) {
  if (sq!==r.first && sq!==r.last) return '';
  return '<g class="sk195-marker"><circle cx="50" cy="55" r="25.5" fill="#112054" stroke="#fff5be" stroke-width="3"/>'+
    (sq===r.first ? '<path d="M42 48L51 40V69M42 69H60" stroke="#fff" stroke-width="7" fill="none" stroke-linejoin="round" stroke-linecap="round"/>' :
      '<path d="M41 70V40" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M43 40L68 48L43 57Z" fill="#86ffea" stroke="#edfff9" stroke-width="2"/>')+'</g>';
}
function rule(r) { return r.first ? (r.last ? 'both' : 'first') : 'last'; }
export function order195(g) {
  const {route:r,remaining,tr}=g;
  if (remaining.includes(r.first)) return tr(rule(r));
  if (!r.last) return tr('after');
  return remaining.length>1 ? tr('last') : tr('final','\u2066'+r.last+'\u2069');
}
const icon = i => '<svg viewBox="0 0 100 100" aria-hidden="true">'+crest195(i)+'</svg>';
export function entry195(g) {
  const {book,tr,X:{h}}=g, n=book.count();
  const art=h('span',{'aria-hidden':'true'});
  art.innerHTML=icon(Math.min(3,Math.floor(n/3)));
  return h('button',{type:'button',class:'sk195-enter','aria-haspopup':'dialog',onclick:()=>g.map()},
    art,h('strong',{text:tr('title')}),h('bdi',{dir:'ltr',text:n+' / 12'}),h('i',{'aria-hidden':'true',text:'›'}));
}

export function award195(g) {
  const {X:{h,t},tr,book,trip:i}=g;
  const title=i===11 ? tr('all') : i%3===2 ? tr('lit',tr(names[Math.floor(i/3)])) : tr('success');
  g.note.replaceChildren(h('strong',{class:'sk-won-title',text:title}),
    h('span',{text:!g.usedHint ? tr('clean') : tr('goal')+' · '+g.route.budget}));
  if (g.reward) g.note.append(h('span',{class:'sk-award'},h('bdi',{dir:'ltr',text:'+'+g.reward}),' ',t('respect')));
  g.note.append(h('button',{type:'button',class:'sk195-see',text:tr('replay')+' · '+book.rows(i).length,onclick:()=>g.map(i)}));
}

// One native modal for both the mission chart and the player's actual routes.
// Locked chapters can be browsed in advance. They never reveal a solution.
export function openMap(g,requested) {
  if (g.atlasDialog?.open) return;
  const {book,tr,X:{h,board,lang}}=g;
  const n=book.count(), draft=book.draft();
  let active=requested ?? draft?.index ?? Math.min(11,n);
  const dlg=h('dialog',{class:'sk195-dialog',dir:lang==='he'?'rtl':'ltr','aria-label':tr('title')});
  g.atlasDialog=dlg;
  const remove=()=>{dlg.remove();if (g.atlasDialog===dlg) g.atlasDialog=null;};
  const close=()=>{dlg.close?.();remove();};
  const btn=(name,onclick,...children)=>h('button',{class:'sk195-'+name,type:'button',onclick},...children);
  const x=btn('close',close,'×');
  x.setAttribute('aria-label',skyText(lang,'close'));
  const top=h('div',{class:'sk195-header'},h('h2',{text:tr('title')}),h('bdi',{dir:'ltr',text:n+' / 12'}),x);
  const hero=h('div',{class:'sk195-hero'});
  const tabs=names.map((key,i)=>{
    const item=h('span',{'aria-hidden':'true'});
    item.innerHTML=icon(i);
    const tab=btn('island',()=>select(3*i+Math.max(0,Math.min(2,n-3*i))),item,h('span',{text:tr(key)}));
    tab.dataset.complete=String(n >= (i+1)*3);
    return tab;
  });
  const steps=h('div',{class:'sk195-steps'});
  const detail=h('div',{class:'sk195-detail','aria-live':'polite'});
  const score=h('div',{class:'sk195-score'});
  const start=btn('go',()=>{
    if (!book.unlocked(active)) return;
    close();
    g.embark(active);
    const cell=board.cells.get(g.trail.at(-1));
    cell?.focus?.({preventScroll:true});
    g.X.boardHost.scrollIntoView?.({block:'nearest',behavior:'instant'});
  });
  function select(i) {
    const chapter=Math.floor(i/3);
    if (hero.dataset.chapter!==String(chapter)) {
      hero.dataset.chapter=String(chapter);
      const scene=h('div',{class:'sk195-scene','aria-hidden':'true'});
      scene.innerHTML=panorama195(chapter);
      hero.replaceChildren(scene,h('div',{class:'sk195-title'},h('small',{text:tr('coast')}),
        h('strong',{text:tr(names[chapter])}),h('span',{text:tr('line'+chapter)})));
      tabs.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===chapter)));
      const nodes=Array.from({length:3},(_,id)=>{
        const k=chapter*3+id;
        const label=tr('mission',k+1);
        const button=btn('step',()=>select(k),h('bdi',{text:String(k+1)}),
          h('small',{text:tr('goal')+' · '+missions[k].budget}));
        button.dataset.access=k<n?'done':k===n?'ready':'locked';
        button.setAttribute('aria-label',label+', '+(k<n ? tr('success') : k===n ? tr('available') : tr('unlock',k)));
        return button;
      });
      steps.replaceChildren(...nodes);
    }
    active=i;
    Array.from(steps.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i%3===j)));
    const saved=book.rows(i);
    const resume=draft?.index===i && draft.trail.length>1;
    start.disabled=i>n;
    start.textContent=i>n ? tr('unlock',i) : tr(resume?'resume':saved.length?'again':'play',i+1);
    detail.replaceChildren(h('strong',{text:tr('mission',i+1)}),
      h('span',{text:tr(rule(missions[i]))}));
    score.replaceChildren();
    score.hidden=!saved.length;
    if (!saved.length) return;
    const preview=h('div',{class:'sk195-track',dir:'ltr','aria-hidden':'true'});
    const trail=h('bdi',{dir:'ltr',class:'sk195-coords'});
    const actions=h('div',{class:'sk195-routes'});
    const replay=j=>{
      const path=saved[j];
      preview.innerHTML='<svg viewBox="0 17 80 59">'+constellation(path.map(s=>board.xy(s)),path,missions[i].stars)+'</svg>';
      trail.textContent=path.join(' → ');
      Array.from(actions.children).forEach((b,k)=>b.setAttribute('aria-pressed',String(j===k)));
    };
    saved.forEach((_,j)=>actions.append(btn('route',()=>replay(j),tr('record',j+1))));
    score.append(preview,h('div',{},h('strong',{text:tr('replay')+(book.clean(i)?' · '+tr('clean'):'')}),
      actions,trail,h('small',{text:tr('try')})));
    replay(0);
  }
  dlg.append(top,hero,h('div',{class:'sk195-islands'},...tabs),steps,detail,start,score);
  select(active);
  dlg.addEventListener('close',remove);
  document.body.append(dlg);
  if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open','');
}
