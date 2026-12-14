import {decodeChart} from './galaxy189-store.js';
import {routeFor} from './star-routes.js';

const copy = {
  atlas: ['Atlas', 'Атлас', 'אטלס', 'Atlas'],
  title: ['My constellations', 'Мои созвездия', 'קבוצות הכוכבים שלי', 'Mes constellations'],
  rules: ['Finish a level in each sky to save your route. Solve the Daily Sky to light up the Comet.',
    'Пройди уровень в каждом небе, чтобы сохранить маршрут. Реши «Небо дня», чтобы зажечь Комету.',
    'השלימו שלב בכל רקיע כדי לשמור את המסלול. פתרו את אתגר שמי היום כדי להדליק את השביט.',
    'Termine un niveau dans chaque ciel pour conserver ton trajet. Résous le ciel du jour pour illuminer la comète.'],
  replay: ['Tap a constellation to replay your route.', 'Нажми на созвездие, чтобы повторить свой путь.',
    'לחצו על קבוצת כוכבים כדי לראות שוב את המסלול שלכם.', 'Touche une constellation pour revoir ton trajet.'],
  closed: ['Locked', 'Ещё закрыто', 'נעול', 'À découvrir'],
  close: ['Close', 'Закрыть', 'סגירה', 'Fermer']
};
export function skyText(lang, key) {
  return copy[key][['en','ru','he','fr'].indexOf(lang)] || copy[key][0];
}

// Check imported paths against the puzzle, not just the shape of its solution.
// Different shortest solutions are valid and retain their own pickup order.
export function verifiedRoutes(charts, best, lastDay) {
  const valid = [];
  for (const value of Array.isArray(charts) ? charts.slice(0,5) : []) {
    const row = decodeChart(value);
    if (!row || (row.day ? row.day !== lastDay : row.level > best)) continue;
    const {day, level, trail} = row;
    const route = routeFor(day ? 'sky-' + day : 'simba', level);
    if (trail[0] !== route.start || !route.stars.every(s => trail.includes(s)) ||
      route.blocked.some(s => trail.includes(s))) continue;
    valid[row.slot] = {...row, route};
  }
  return valid;
}

// A low-cost ringed world. Split the rings at the equator so that the far
// arcs pass behind the planet and the near arcs occlude its cloud bands.
export const planet = `<g class="sk-planet" transform="rotate(-19)" fill="none">
  <ellipse rx="15" ry="3.4" stroke="#7cb4fd" stroke-width=".55"/>
  <ellipse rx="13.6" ry="2.97" stroke="currentColor" stroke-width="1.25"/>
  <circle r="9.4" fill="#161963" stroke="#90cfff" stroke-width=".24"/>
  <circle cx="-.68" cy="-.7" r="8.72" fill="#3f49b4"/>
  <circle cx="-1.39" cy="-1.65" r="7.37" fill="#397bde"/>
  <circle cx="-2.7" cy="-2.9" r="5.75" fill="#58bee9"/>
  <path d="M-7.2-5.4Q-2-3 6-6.5M-8.8-2.4Q-1 .3 8-4.3" stroke="#b2ffff" opacity=".68" stroke-width=".65"/>
  <path d="M-8.6 2Q-.8 5 8.5-.7M-6.3 5.3Q-.6 7.6 7.6 3" stroke="#3b35ac" opacity=".55" stroke-width=".89"/>
  <path d="M-13.6 0a13.6 2.97 0 0 0 27.2 0" stroke="#7cb4fd" stroke-width="1.5"/>
  <path d="M-15 0a15 3.4 0 0 0 30 0" stroke="#baedff" stroke-width=".49"/>
  <path d="M-13.6 0a13.6 2.97 0 0 0 27.2 0" stroke="#ebfbff" stroke-width=".35"/>
  <circle cx="-8.8" cy="-2.9" r=".95" fill="#fcffd4"/>
  <circle cx="11.9" cy="-9.5" r="1.2" fill="currentColor"/>
</g>`;

// A chart contains only actual landings. Revisited squares keep a single
// light while the line retraces every jump, including returns and detours.
export function constellation(pts, trail, stars) {
  const xs = pts.map(p=>p[0]), ys = pts.map(p=>p[1]);
  const l = Math.min(...xs), r = Math.max(...xs), b = Math.max(...ys), t = Math.min(...ys);
  const scale = Math.min(63/Math.max(1,r-l), 44/Math.max(1,b-t));
  const pixels = pts.map(([x,y])=>[40+(x-(r+l)/2)*scale, 46.8+(y-(b+t)/2)*scale]
    .map(v=>Math.round(v*100)/100));
  const line = pixels.join(' ');
  // Every legal jump has equal length. Reveal the *actual* stroke in order,
  // lighting each new waypoint at the time the trace reaches it. Re-selecting
  // a chart replays it, and reduced motion sees the full path immediately.
  const distance = Math.ceil(pixels.slice(1).reduce((sum,[x,y],i)=>
    sum + Math.hypot(x-pixels[i][0], y-pixels[i][1]), 0));
  const step = Math.min(290, Math.floor(1800 / Math.max(1, pixels.length - 1)));
  const lights = pixels.map(([x,y],i)=>{
    const sq = trail[i];
    if (trail.indexOf(sq) !== i) return '';
    const big = stars.includes(sq);
    const light = `class="sk-light" style="--sk-arrive:${step*i}ms"`;
    if (!big && i>0) return `<circle ${light} cx="${x}" cy="${y}" r=".72" fill="#e9ffff"/>`;
    return `<g class="sk-gem" transform="translate(${x} ${y}) scale(${big?1:.72})">
      <g ${light}><circle r="6.6" fill="#25deff" opacity=".07"/><circle r="4.6" fill="#45ffff" opacity=".14"/>
      <circle r="3.1" fill="#9affff" opacity=".2"/><circle r="1.9" fill="#fafed3" opacity=".58"/>
      <path d="M0-4.6Q.45-.3 3.8 0 .45.3 0 4.6-.45.3-3.8 0-.45-.3 0-4.6Z" fill="${big?'#fffce4':'#ffdc6c'}"/>
      <circle r="1.15" fill="#fffef4"/></g>
    </g>`;
  }).join('');
  return `<g class="sk-galaxy">
    <g class="sk-stitch" style="--sk-distance:${distance};--sk-time:${step*(pixels.length-1)}ms"
       fill="none" stroke-linejoin="round" stroke-linecap="round">
      <polyline points="${line}" stroke="#21caff" stroke-width="2.6" opacity=".2"/>
      <polyline points="${line}" stroke="#55edff" stroke-width="1.1" opacity=".7"/>
      <polyline points="${line}" stroke="#e5feff" stroke-width=".43"/>
      <polyline class="sk-firefly" points="${line}" stroke="#ffdf7b" stroke-width="2.2"/>
    </g>${lights}
  </g>`;
}

export function showAtlas(game, skies) {
  if (game.atlasDialog?.open) return;
  const {h, t, lang, board} = game.X;
  const tr = key=>skyText(lang,key);
  const charts = verifiedRoutes(game.charts, game.best, game.lastDay);
  const unlocked = skies.map((s,i) => i===4 ? !!game.lastDay : game.best>3*i);
  const dlg = h('dialog', {class:'sk-collection', dir:lang==='he'?'rtl':'ltr', 'aria-label':tr('title')});
  game.atlasDialog = dlg;
  const remove = () => {
    dlg.remove();
    if (game.atlasDialog===dlg) game.atlasDialog = null;
  };
  const close = () => { dlg.close?.(); remove(); };
  const preview = h('div', {class:'sk-preview', 'aria-hidden':'true', dir:'ltr'});
  const caption = h('div', {class:'sk-caption', 'aria-live':'polite'});
  const menu = h('div', {class:'sk-choices'});
  const emblem = s=>'<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="#1a1a46" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">'+s.art+'</g></svg>';
  const select = i=>{
    const s = skies[i], chart = charts[i];
    choices.forEach((button,j)=>button.setAttribute('aria-pressed',String(i===j)));
    if (chart) {
      const points = chart.trail.map(sq=>board.xy(sq));
      preview.innerHTML = '<svg viewBox="0 12 80 66"><g transform="translate(65 22) scale(.52)">'+
        planet+'</g>'+constellation(points, chart.trail, chart.route.stars)+'</svg>';
    } else preview.innerHTML = emblem(s);
    preview.dataset.earned = String(unlocked[i]);
    const stage = i===4 ? t('skDaily') : t('skLevel',{n:chart?.level || i*3+1});
    const detail = unlocked[i] ? chart?.day || (chart ? stage : t('skWin')) : tr('closed')+' · '+stage;
    caption.replaceChildren(h('strong',{text:t(s.label)}), h('bdi',{text:detail}));
    if (chart) caption.append(h('bdi', {class:'sk-log', dir:'ltr', text:chart.trail.join('\u00a0→ ')}));
  };
  const choices = skies.map((s,i)=>{
    const icon = h('span',{'aria-hidden':'true'});
    icon.innerHTML = emblem(s);
    return h('button', {type:'button', 'data-earned':String(unlocked[i]), onclick:()=>select(i),
      'aria-label':t(s.label)+', '+(unlocked[i]?t('skWin'):tr('closed'))}, icon);
  });
  menu.append(...choices);
  const index = skies.indexOf(game.constellation);
  select(unlocked[index] ? index : Math.max(0,unlocked.indexOf(true)));
  dlg.append(h('h2', {}, tr('title'), h('bdi',{dir:'ltr',text:unlocked.filter(Boolean).length+'/'+skies.length})),
    preview, caption, menu, h('p', {text:charts.some(Boolean) ? tr('replay')+' '+tr('rules') : tr('rules')}),
    h('button',{type:'button',class:'sk-close',onclick:close,text:tr('close')}));
  dlg.addEventListener('close',remove);
  document.body.append(dlg);
  if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open','');
}
