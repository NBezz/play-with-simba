import {createCompanion} from './companion193.js';
// Illustration and ambient score share one local setting. Never change the colour of puzzle squares.
import {configureScore, scoreCapabilities, accentScore} from './score189.js';
import {coastRail} from './coast190.js';
import {installCinema} from './cinema190.js';
import {replayButton} from './lesson189.js';

const names = {
  auto:['By game','По игре','לפי משחק','Selon le jeu'],
  coast:['Ashdod','Ашдод','אשדוד','Ashdod'],
  ocean:['Ocean','Океан','אוקיינוס','Océan'],
  jungle:['Jungle','Джунгли','ג׳ונגל','Jungle'],
  space:['Space','Космос','חלל','Espace'],
  castle:['Castle','Замок','טירה','Château'],
  worlds:['Game worlds','Игровые миры','עולמות המשחק','Mondes du jeu'],
  music:['Music','Музыка','מוזיקה','Musique'],
  haptics:['Haptics','Вибрация','רטט','Vibrations'],
  clock:['Local time','По времени','לפי השעה','Heure locale'],
  day:['Day','День','יום','Jour'],
  night:['Night','Ночь','לילה','Nuit'],
  light:['Lighting','Свет','תאורה','Éclairage'],
  club:['Chess club & school · Ashdod','Шахматный клуб и школа · Ашдод','מועדון ובית ספר לשחמט · אשדוד','Club et école d’échecs · Ashdod'],
  muted:['Turn on game sound for music and haptics.','Чтобы включить музыку и вибрацию, включите звук игры.','הפעילו את צלילי המשחק למוזיקה ולרטט.','Activez le son du jeu pour la musique et les vibrations.']
};
const region = {eye:'jungle',coord:'ocean',color:'jungle',mate:'castle',echo:'ocean',stars:'space'};
const palettes = {
  coast:['#462273','#ff9072','#ffd887','#342151','#fac780'],
  space:['#130e43','#4234a1','#79dfff','#171544','#8fffea'],
  ocean:['#028fae','#065484','#73fbfa','#06335d','#a4ffee'],
  castle:['#514288','#d47883','#ffd57e','#29204a','#ffda88'],
  jungle:['#126c70','#5ebb8b','#ffed9f','#0c3543','#beffc8']
};
const list = Object.keys(palettes);
export function sceneFor(mode,level,choice='auto') {
  if(mode==='city') return 'coast';
  if(mode==='arcade' && level==='stars') return 'space';
  if(list.includes(choice))return choice;
  if(mode==='arcade' && Object.prototype.hasOwnProperty.call(region,level))return region[level];
  return mode==='mate'?'castle':'coast';
}
export function daylight(setting,hour) {
  return setting==='day' || (setting!=='night' && hour>=7 && hour<19) ? 'day':'night';
}
const times=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
const pine=(x,y,h)=>`<path d="M${x} ${y}l${-h*.33} ${h}h${h*.66}z" fill="#112842"/>`;
const tower=(x,y,z)=>`<g transform="translate(${x} ${y}) scale(${z})"><path fill="#71619e" d="M-15 80V2H15V80"/><path fill="#ba82aa" d="M2 2H15V80H2Z"/><path d="M0 -38L19 4H-19Z" fill="#2f2250"/><path d="M0 -38L19 4H7Z" fill="#714399"/><path d="M0 -38V-53L17 -48L0 -43" stroke="#633064" fill="#ff8a67"/><path fill="#ffdc87" d="M-5 26V15A4 4 0 0 1 3 15V26Z"/></g>`;
const palm=(x,y,z)=>`<g transform="translate(${x} ${y}) scale(${z})" fill="#13344a"><path d="M0 0Q15 30 13 75H4Q11 30 0 0"/>${times(7,j=>`<path transform="rotate(${j*42-126})" d="M0 0Q10 -27 44 -15Q28 -16 21 -8L21 -14L17 -7Z"/>`)}</g>`;
const fish=(x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})"><path d="M-17 -9L-9 -3Q4 -17 19 0Q4 15 -9 3L-17 9Z" fill="#ffc358"/><path d="M4 -8Q-2 -2 4 7" stroke="#fff1c0" fill="none" stroke-width="4"/><circle cx="12" cy="-1" r="1.5" fill="#222146"/></g>`;
function landmark(world) {
  switch(world){
    case 'ocean':return `<path fill="#affbff" opacity=".23" d="M0 0H74L136 144H91ZM98 0H118L171 133H159Z"/>${times(16,i=>`<circle cx="${(i*171+8)%489}" cy="${(i*43+9)%111}" r="${2+i%6}" fill="none" stroke="#a3ffff" opacity=".42"/>`)}
      ${fish(58,72,.9)}${fish(92,48,.54)}${fish(123,65,.48)}<g transform="translate(488,0) scale(-1,1)">${fish(74,70,1.27)}${fish(119,44,.77)}</g>
      ${times(16,i=>`<path d="M${(i*37)%489} 142q-35 -30 0 -${29+i%6*7}q-8 21 16 51" fill="${i%2?'#07526b':'#083b60'}"/>`)}`;
    case 'space':return `<g transform="translate(404 63) rotate(-22)"><ellipse rx="75" ry="14" fill="none" stroke="#8ecae6" stroke-width="6"/><circle r="46" fill="url(#$-rim)"/><path d="M-75 0A75 14 0 0 0 75 0" fill="none" stroke="#f6d9ff" stroke-width="4"/></g><circle cx="61" cy="75" r="27" fill="url(#$-rim)"/><path d="M65 9L148 54L90 28Z" fill="#ffebba"/>`;
    case 'jungle':return `<path d="M0 112Q46 1 155 90T415 64T530 94V150H0Z" fill="#277872"/>${palm(42,43,1.6)}${palm(111,71,.82)}${palm(429,50,1.45)}${palm(369,66,.9)}
      ${times(18,i=>`<ellipse cx="${i*31}" cy="132" rx="14" ry="${22+i%3*9}" transform="rotate(${i%2?35:-32} ${i*31} 132)" fill="${i%2?'#174352':'#0d5e57'}"/>`)}`;
    case 'castle':return `<path d="M0 90Q122 68 270 92T510 82V147H0Z" fill="#513f67"/>${tower(395,53,.96)}${tower(429,75,.76)}${tower(362,78,.68)}${tower(88,67,.75)}${tower(59,94,.5)}
      ${times(20,i=>pine((i*77)%508,100-i%4*8,65))}`;
    default:return `<path d="M0 98H500V140H0Z" fill="#283c70"/><g fill="#242550">${times(13,i=>`<path d="M${12*i} 98v-${9+i*17%40}h10V98"/>`)}</g>
      <path d="M382 102L440 102L428 112H397Z" fill="#1e1844"/><path d="M412 42L385 98H412Z" fill="#fff6c9"/><path d="M415 50V98H438Z" fill="#ffbe68"/><path d="M348 115H390M393 122H447M24 116H116" stroke="#ffd491" stroke-width="2"/>`;
  }
}
export function panorama(world,night,id) {
  const [top,bottom,sun]=palettes[world];
  const moon=night || world==='space';
  return `<svg viewBox="0 0 500 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="${id}-sky" x2="0" y2="1"><stop stop-color="${night?'#0b103c':top}"/><stop offset="1" stop-color="${night?top:bottom}"/></linearGradient>
    <radialGradient id="${id}-rim" cx=".33" cy=".18" r=".8"><stop stop-color="#c6fff9"/><stop offset=".46" stop-color="#59b6ef"/><stop offset="1" stop-color="#37228a"/></radialGradient></defs>
    <path fill="url(#${id}-sky)" d="M0 0H500V140H0Z"/>
    ${moon?times(33,i=>`<circle cx="${(31+121*i)%499}" cy="${(21+47*i)%127}" r="${.48+i%4*.36}" fill="#fff9ca"/>`):''}
    ${world==='space'||world==='ocean'?'':`<circle cx="173" cy="48" r="48" fill="${sun}" opacity=".16"/><circle cx="173" cy="48" r="27" fill="${night?'#fff4cc':sun}"/>`}
    ${landmark(world).replace('$-rim',id+'-rim').replace('$-rim',id+'-rim')}</svg>`;
}
function read() {
  let v;
  try {v=JSON.parse(localStorage.getItem('simba-worlds'))} catch {}
  return {world:list.includes(v?.world)?v.world:'auto',light:['day','night'].includes(v?.light)?v.light:'clock',
    music:v?.music===true,haptics:v?.haptics!==false};
}
let state,env,signature='',clock;
function refresh(){
  const {app,boardHost}=env,root=document.documentElement;
  const world=sceneFor(app.dataset.mode,app.dataset.level,state.world);
  const light=daylight(state.light,new Date().getHours());
  const next=world+light;
  if(signature!==next){
    const relight=root.dataset.light!==light;
    root.dataset.world=world;root.dataset.light=light;
    const strip=boardHost.querySelector('.world-rail');
    if(strip)strip.innerHTML=world==='coast'?coastRail(light==='night'):panorama(world,light==='night','td-rail');
    const art=document.querySelector('.world-room');
    if(art)art.innerHTML=panorama(world,light==='night','td-room');
    const cover=document.querySelector('.world-cover');
    if(cover)cover.innerHTML=world==='coast'?'':panorama(world,light==='night','td-cover');
    root.style.setProperty('--td-gold',palettes[world][4]);
    root.style.setProperty('--td-deep',palettes[world][3]);
    root.style.setProperty('--td-tone',palettes[world][0]);
    signature=next;
    if(relight && app.dataset.mode==='city' && env.controller?.stage?.isConnected) env.controller.paint();
  }
  configureScore({world,music:state.music,haptics:state.haptics});
}
function schedule(){
  clearTimeout(clock);
  if(document.hidden)return;
  refresh();
  if(state.light==='clock'){
    const now=new Date(), next=new Date(now);
    next.setHours(now.getHours()<7?7:now.getHours()<19?19:31,0,0,0);
    clock=setTimeout(schedule,next-now+200);
  }
}
function choose(key,value){
  state[key]=value;
  try {localStorage.setItem('simba-worlds',JSON.stringify(state))}catch{}
  schedule();
  if(key==='haptics'&&value)accentScore('move');
}
function mount(X){
  env=X;state=read();
  installCinema(X,createCompanion);
  const panel = X.app.querySelector('.simba-face');
  if (panel) {
    tutor = createCompanion();
    panel.replaceChildren(tutor.el);
  }
  const {h,app,boardHost,lang}=X,word=k=>X.pick(names[k],lang);
  const header=boardHost.querySelector('.frame-label.top');
  header.prepend(h('i',{class:'world-rail','aria-hidden':'true'}));
  const tag=header.querySelector('span');
  tag.classList.add('td-name');
  boardHost.querySelector('.frame-label.bottom span').textContent=word('club');
  const scene=app.querySelector('.game-scene');
  scene.append(h('div',{class:'world-room','aria-hidden':'true'}));
  const cover=app.querySelector('.sunset188');
  if(cover){
    cover.prepend(h('div',{class:'world-cover','aria-hidden':'true'}));
    cover.querySelector('.kicker').textContent=X.pick(['Tsameret-Duna · Chess club & school','Цамерет-Дюна · Шахматный клуб и школа','צמרת־דיונה · מועדון ובית ספר לשחמט','Tsameret-Duna · Club et école d’échecs'],lang);
  }
  // One passive signature even on compact phones where Echo hides its board trim.
  const onMode=()=>{
    tutor?.reset();
    if(app.dataset.level==='echo'){
      const note=app.querySelector('.echo-note');
      if(note)note.dataset.club=tag.textContent;
    }
    refresh();
  };
  new MutationObserver(onMode).observe(app,{attributes:true,attributeFilter:['data-mode','data-level']});
  document.addEventListener('visibilitychange',schedule);
  document.addEventListener('resume',schedule);
  schedule();
}
function settings(){
  const {h,lang,pick,sound}=env,word=k=>pick(names[k],lang);
  const group=(key,values,heading)=>{
    const options=h('div',{class:'td-options td-'+key,role:'group','aria-label':word(heading)});
    for(const value of values){
      const chip=h('button',{type:'button','data-td':value,'aria-pressed':String(state[key]===value),onclick:()=>{
        choose(key,value);
        for(const b of options.children)b.setAttribute('aria-pressed',String(b===chip));
      }},h('span',{text:word(value)}));
      if(key==='world'){
        const cover=h('i',{'aria-hidden':'true'});
        if(value==='auto')cover.textContent='✦';
        else cover.innerHTML=panorama(value,false,'td-pref-'+value);
        chip.prepend(cover);
      }
      options.append(chip);
    }
    return [h('h3',{text:word(heading)}),options];
  };
  const options=h('div',{class:'td-options td-audio'});
  const cap=scoreCapabilities();
  for(const key of ['music','haptics'])if(cap[key]){
    const btn=h('button',{type:'button','data-td':key,'aria-pressed':String(state[key]),onclick:()=>{
      choose(key,!state[key]);btn.setAttribute('aria-pressed',String(state[key]));
    }},h('i',{'aria-hidden':'true'}),word(key));
    options.append(btn);
  }
  return h('section',{class:'world-prefs'},...group('world',['auto',...list],'worlds'),
    ...group('light',['clock','day','night'],'light'),options,
    !sound.on&&options.childElementCount?h('small',{text:word('muted')}):null);
}
// Keep the HUD face in the document. Replacing it on each clock tick
// would restart blinks and erase the reaction just as the reply begins.
let tutor;
function seat(board, hud) {
  if (!board.companion193) {
    const cat = board.companion193 = createCompanion();
    hud.replaceChildren(env.h('span',{class:'hud-face cat','aria-hidden':'true'},cat.el));
    cat.react('hello');
  } else {
    while (hud.childElementCount > 1) hud.lastElementChild.remove();
  }
}
function leave(board) {
  board?.companion193?.destroy();
  if (board) delete board.companion193;
}
function react(kind) {
  accentScore(kind);
  if (!tutor || env.app.dataset.mode === 'play') return;
  const streak = env.app.dataset.mode === 'arcade' && env.controller?.combo;
  if (kind === 'right') tutor.react(streak === 3 || (streak && streak % 5 === 0) ? 'cheer' : 'spark');
  if (kind === 'win') tutor.react('mate');
  if (kind === 'wrong') tutor.react('kind');
  if (kind === 'check') tutor.react('focus');
}
export const world189={mount,settings,accentScore:react,replayButton,seat,leave};
