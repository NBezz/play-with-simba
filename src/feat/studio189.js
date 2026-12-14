// Native only. Unlocks follow the existing, mergeable game saves.
// Trying on an outfit never writes a score or consumes a reward.
import {badgeProgress, titles} from './rewards188.js';

const wardrobe = [
  ['grandmaster', 1, ['Master','Мастер','אמן','Maître']],
  ['coach', 1, ['Coach','Тренер','מאמן','Coach']],
  ['detective', 2, ['Detective','Сыщик','בלש','Détective']],
  ['royal', 6, ['Royal','Король','מלך','Roi']]
];
const strings = {
  chest:['Chest','Сундук','תיבה','Coffre'],
  title:['Simba’s chest','Сундук Симбы','התיבה של סימבה','Coffre de Simba'],
  choose:['Choose an outfit','Выбери костюм','בחרו תלבושת','Choisis une tenue'],
  figures:['Figurines','Фигурки','פסלונים','Figurines'],
  welcome:['Your first figurine! Tap the others for a clue.','Первая фигурка твоя! Нажимай на другие для подсказки.','הפסלון הראשון שלך! לחצו על השאר לקבלת רמז.','Ta première figurine ! Touche les autres pour un indice.'],
  continue:['Tap a figurine to see its challenge.','Нажми на фигурку и узнай её задание.','לחצו על פסלון כדי לגלות את האתגר שלו.','Touche une figurine pour voir son défi.'],
  complete:['A full set! Try the crown.','Полный набор! Примерь корону.','האוסף הושלם! נסו את הכתר.','Collection complète ! Essaie la couronne.'],
  on:['Wearing','На Симбе','לובש','Tenue portée'],
  preview:['Preview. Figurines needed','Примерка. Нужно фигурок','תצוגה מקדימה. מספר הפסלונים הדרוש','Aperçu. Figurines nécessaires'],
  collected:['Collected','В коллекции','באוסף','Dans ta collection'],
  locked:['Locked','Пока закрыто','נעול','Verrouillé'],
  close:['Close','Закрыть','סגירה','Fermer'],
  play:['Play','Играть','למשחק','Jouer']
};
const goals = [
  ['A welcome gift from Simba.','Подарок от Симбы.','מתנת היכרות מסימבה.','Un cadeau de Simba.'],
  ['Finish a Star Knight route.','Пройди маршрут в «Звёздном коне».','סיימו מסלול בפרש הכוכבים.','Termine un parcours du Cavalier des étoiles.'],
  ['Finish a level in Echo Moves.','Пройди уровень в «Эхо ходов».','סיימו שלב בהד המסעים.','Termine un niveau d’Écho des coups.'],
  ['Finish a City on the Board level.','Пройди уровень в «Городе на доске».','סיימו שלב בעיר על הלוח.','Termine un niveau de La Ville sur l’échiquier.'],
  ['Solve a daily puzzle.','Реши задачу дня.','פתרו את החידה היומית.','Résous un défi du jour.'],
  ['Collect the other five figurines.','Собери остальные пять фигурок.','אספו את חמשת הפסלונים האחרים.','Réunis les cinq autres figurines.']
];
const missions = [null, ['arcade',{puzzle:'stars'}], ['arcade',{puzzle:'echo'}], ['city'], ['daily']];
const key = 'simba-studio189';
const positive = v => Number.isSafeInteger(v) && v > 0;
const read = name => { try { return JSON.parse(localStorage.getItem(name)); } catch { return null; } };
export function collection(day) {
  const arcade = read('simba-arcade'), city = read('simba-city');
  const won = [true,
    positive(arcade?.stars?.best) || positive(arcade?.stars?.runs),
    positive(arcade?.echo?.best),
    (positive(city?.day?.stars) && city.day.stars <= 3 && positive(city.day.n)) ||
      Object.entries(city?.stars || {}).some(([id,n]) => /^L[1-9]\d{0,2}$/.test(id) && positive(n) && n <= 3),
    badgeProgress(day, read('simba-city-earn')?.days, read('simba-daily')).count > 0];
  won.push(won.every(Boolean));
  const count = won.filter(Boolean).length;
  const stored = read(key);
  const look = wardrobe.find(([id,min]) => id === stored && min <= count)?.[0] || 'grandmaster';
  return {won, count, look};
}

// Each accessory is drawn in its own portrait's coordinates and bottom-aligned.
// All markup below is static, independent of saved data and translations.
const accessories = {
  royal: '<svg viewBox="0 0 240 278" preserveAspectRatio="xMidYMax" stroke="#39132f" stroke-width="3" stroke-linejoin="round"><path fill="#4d48ac" d="M73 173L100 191L72 250L47 243L62 189ZM172 176L146 191L165 262L188 230L182 202Z"/><path fill="#fff4c7" stroke="#d88a3c" d="M74 170Q89 184 107 187L99 200Q77 196 67 182ZM173 171Q157 184 139 187L146 201Q172 189 179 181Z"/><path fill="#3fffd0" stroke="#ffcf49" stroke-width="4" d="M121 187L134 199L122 214L109 199Z"/><path fill="#ffac2a" d="M77 15L104 35L122 5L141 36L169 16L155 65Q120 53 88 64Z"/><path fill="#fff794" stroke="none" d="M85 26L106 41L122 14L140 44L160 27L154 48Q118 38 91 50Z"/><path fill="#ffce32" d="M86 53Q120 44 158 54L157 65Q124 58 87 65Z"/><path fill="#15ddcc" d="M122 33L133 45L122 57L111 45Z"/><g fill="#fff289"><circle cx="77" cy="15" r="5"/><circle cx="122" cy="7" r="5"/><circle cx="169" cy="16" r="5"/></g></svg>',
  detective: '<svg viewBox="0 0 158 185" preserveAspectRatio="xMidYMax" stroke="#44243b" stroke-width="2.2" stroke-linejoin="round"><path fill="#226474" d="M57 129L83 151L105 130L117 185H51Z"/><path fill="#f0bc5f" d="M55 125L48 144L58 147L50 153L77 184L76 150ZM108 123L118 145L108 147L117 155L91 184L93 149Z"/><path fill="#cc4142" d="M71 143L84 150L95 143L89 156L94 171L83 182L76 170L79 156Z"/></svg>'
};
const treasure = '<svg viewBox="0 0 76 64" fill="#cc6631" stroke="#281941" stroke-width="3" stroke-linejoin="round"><path fill="#ab512d" d="M6 25H70V53Q70 60 64 60H12Q6 60 6 53Z"/><path fill="#ffce48" d="M11 25H22V59H11ZM54 25H65V59H54Z"/><g class="st189-lid"><path fill="#fd9253" d="M4 31V19Q4 6 17 6H59Q72 6 72 19V31Z"/><path fill="#ffdb54" d="M9 29V18Q9 6 21 6H27Q20 12 20 19V29ZM56 29V18Q56 6 44 6H55Q67 6 67 18V29Z"/><path fill="#fff4a6" stroke="none" d="M19 9H55Q58 9 59 13H16Z"/></g><path fill="#ffd046" d="M4 27H72V35H4Z"/><path fill="#59fee8" d="M38 22L50 32L38 45L26 32Z"/></svg>';
const lock = '<svg viewBox="0 0 20 20" stroke="#211735" stroke-width="2"><path d="M5 10V7A5 5 0 0115 7V10" fill="none" stroke="#fff4d0" stroke-width="2.4"/><rect x="2" y="8" width="16" height="11" rx="3" fill="#ffdb77"/><path d="M10 12V16"/></svg>';
function art(h, name, markup) {
  const span = h('span', {class:'st189-' + name, 'aria-hidden':'true'});
  span.innerHTML = markup;
  return span;
}
export function makeStudio({h, lang, today, setMode, poses, figures}) {
  const t = a => (typeof a === 'string' ? strings[a] : a)[{en:0,ru:1,he:2,fr:3}[lang] ?? 0];
  const image = (id, hero = false) => h('span', {class:'st189-portrait', 'data-pose':id, 'aria-hidden':'true'},
    h('img', {class:hero ? 'champ188' : undefined, src:poses[id], alt:'', draggable:'false',
      fetchpriority:hero ? 'high' : undefined, width:240, height:240}),
    accessories[id] && art(h,'costume',accessories[id]));
  const portrait = h('span', {class:'st189-hero'}, image(collection(today()).look,true));
  function open() {
    if (document.querySelector('.st189-dialog[open]')) return;
    const {won,count,look} = collection(today());
    const dlg = h('dialog',{class:'st189-dialog', dir:lang === 'he' ? 'rtl':'ltr', lang, 'aria-label':t('title')});
    const close = () => { dlg.close?.(); dlg.remove(); };
    const face = h('div', {class:'st189-face'}, image(look));
    const detail = h('p', {role:'status', 'aria-live':'polite', text:t(count === 6 ? 'complete':count > 1 ? 'continue':'welcome')});
    const action = h('div', {class:'st189-action'});
    const outfits = h('div', {class:'st189-outfits'});
    const shelf = h('div', {class:'st189-shelf'});
    const describe = (id, label, note) => {
      face.replaceChildren(image(id));
      detail.replaceChildren(h('strong', {text:label}), h('span', {text:note}));
      action.replaceChildren();
    };
    for (const [id,min,name] of wardrobe) {
      const ready = count >= min;
      const note = ready ? t('on') : t('preview') + ' · ' + min;
      outfits.append(h('button', {type:'button', 'data-look':id, 'aria-pressed':String(id === look),
        'aria-label': t(name) + (ready ? '' : ', ' + note), onclick:() => {
          describe(id, t(name), note);
          for (const b of shelf.children) b.setAttribute('aria-pressed','false');
          if (!ready) return;
          for (const b of outfits.children) b.setAttribute('aria-pressed',String(b.dataset.look === id));
          portrait.replaceChildren(image(id,true));
          try { localStorage.setItem(key, JSON.stringify(id)); } catch {}
        }}, image(id), h('span',{text:t(name)}), !ready && art(h,'lock',lock)));
    }
    titles.forEach((name,i) => {
      const label = t(name) + ' · ' + t(won[i] ? 'collected':'locked');
      shelf.append(h('button', {type:'button', 'data-figure':i, 'data-won':String(won[i]),
        'aria-label':label, 'aria-pressed':'false', onclick:() => {
          describe(won[i] ? 'trophy':'think',label,t(goals[i]));
          for (const b of shelf.children) b.setAttribute('aria-pressed',String(+b.dataset.figure === i));
          if (!won[i] && missions[i]) action.append(h('button', {type:'button', text:t('play'),
            onclick:() => { close(); setMode(...missions[i]); }}));
        }}, h('img',{src:figures[i], alt:'', width:88,height:88, draggable:'false'}),
        h('span',{text:t(name)}), !won[i] && art(h,'lock',lock)));
    });
    dlg.append(h('header',{}, art(h,'box',treasure), h('h2',{text:t('title')}),
        h('button',{type:'button',class:'st189-close',text:'×','aria-label':t('close'),onclick:close})),
      h('div',{class:'st189-stage'}, face, h('div',{}, detail, action)),
      h('h3',{text:t('choose')}), outfits,
      h('h3',{},t('figures'),h('bdi',{dir:'ltr',text:count+'/6'})), shelf);
    dlg.addEventListener('close', () => dlg.remove());
    document.body.append(dlg);
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open','');
  }
  const chest = h('button',{type:'button', class:'st189-open', 'aria-label':t('title'), 'aria-haspopup':'dialog', onclick:open},
    art(h,'box',treasure), h('span',{text:t('chest')}));
  return {portrait, chest};
}
