// Star Knight uses the room's board, keyboard navigation, locale and offline progress.
// The knight is the only piece on this board. No artificial kings or legal chess game.
import {routeFor, jumps, solve} from './star-routes.js';
import {constellation, planet, showAtlas, skyText} from './galaxy189.js';
import {nightSky, hop, pickupBurst, horizon} from './cosmos190.js';
import {missions, moves195, plan195} from './routes195.js';
import {log195} from './log195.js';
import {tripText, openMap, tripBadge, marker195, order195, award195, entry195} from './voyage195.js';
import {mergeCharts} from './galaxy189-store.js';

const storageKey = 'simba-arcade';
function read() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) || '{}');
    if (data && typeof data === 'object' && !Array.isArray(data)) return data;
  } catch {}
  return {};
}
const count = v => Number.isSafeInteger(v) && v >= 0 && v <= 2147483647 ? v : 0;
// Broad, high-contrast facets survive a 32 px square. These are separate
// silhouettes, with no SVG IDs to collide when several copies share a board.
const star = `
  <path d="M44 9Q50 0 56 9L68 31 92 35Q101 38 95 49L78 66 81 88Q81 100 71 95L50 84 29 95Q19 100 19 88L22 66 5 49Q-1 38 8 35L32 31Z" fill="#f48524" stroke="#441e53" stroke-width="4"/>
  <path d="M46 8Q50 2 54 8L66 32 92 36Q98 37 93 43L73 61 77 85Q78 91 72 88L50 76 28 88Q22 91 23 85L27 61 7 43Q2 37 8 36L34 32Z" fill="#ffce34" stroke="#fff5af" stroke-width="4" stroke-linejoin="round"/>
  <path fill="#fff5a1" d="M50 8V50L9 39 35 34Z"/>
  <path fill="#fff078" d="M26 86 50 50 50 74ZM50 50 90 40 66 34Z"/>
  <path fill="#ff9e18" d="M9 40 50 50 29 60ZM50 50 72 60 75 86ZM50 50 66 34 51 9Z"/>
  <path fill="#fff" d="M37 24Q39 36 50 38 39 40 37 53 35 40 23 38 35 36 37 24Z"/>
  <circle fill="#fff" cx="59" cy="61" r="3"/>`;
const rock = `
  <path fill="#433368" stroke="#181334" stroke-width="5" stroke-linejoin="round" d="M9 43 23 19 47 8 71 13 91 37 93 65 73 86 44 93 17 78 6 60Z"/>
  <path fill="#9285bb" d="M9 43 23 19 47 8 71 13 89 36 78 63 52 81 24 69 6 60Z"/>
  <path fill="#c2b7e1" d="M9 43 23 19 47 8 71 13 72 24 46 25 32 45 15 54Z"/>
  <path fill="#ffe0cf" d="M9 43 23 19 47 8 71 13 46 15 27 24Z"/>
  <path fill="#675596" d="M90 36 91 63 73 84 52 81 78 63ZM6 60 24 69 44 91 17 78Z"/>
  <g transform="rotate(22 57 41)">
    <ellipse cx="58" cy="44" rx="15" ry="12" fill="#dcc5e2"/>
    <ellipse cx="57" cy="40" rx="15" ry="12" fill="#49356d"/>
    <path fill="#695386" d="M44 45Q55 32 70 42 61 59 44 45Z"/>
  </g>
  <circle cx="30" cy="57" r="8" fill="#d4c3e5"/><circle cx="29" cy="54" r="8" fill="#574576"/>
  <path fill="#604982" d="M58 65 66 58 72 64 66 71 59 72Z"/>`;
const horse = `
  <ellipse cx="50" cy="89" rx="41" ry="8" fill="#101439" opacity=".65"/>
  <g stroke="#0e1841" stroke-width="4" stroke-linejoin="round">
    <path fill="#26dfd0" d="M39 21Q61 5 84 29L74 30Q90 39 94 55L81 51Q91 62 88 79L58 73Z"/>
    <path fill="#f7ffff" d="M23 77Q24 65 41 52L38 44 26 55Q19 59 13 52L8 46Q7 43 12 38L29 20 29 7Q42 8 47 17L58 10 57 23Q67 29 69 46L75 77Z"/>
    <path fill="#e98335" d="M24 74H73L82 85Q85 92 77 92H19Q11 92 14 85Z"/>
  </g>
  <path fill="#038eb1" d="M61 19Q74 26 76 41L85 46 76 45 82 66 73 61 69 40Z"/>
  <path fill="#b6fff2" d="M49 20Q63 12 77 26L65 22 62 27Z"/>
  <path fill="#77b4e5" d="M35 71Q61 56 53 29 65 36 65 53L72 72Z"/>
  <path fill="#c0fdff" d="M32 70Q53 52 49 33L53 29Q61 56 35 71Z"/>
  <path fill="#ff9177" d="M32 11 40 18 33 20Z"/>
  <path fill="#243564" d="M31 29 42 26Q39 37 33 34Z"/>
  <circle cx="36" cy="30" r="1.5" fill="white"/><circle cx="18" cy="43" r="2.4" fill="#17274a"/>
  <path d="M19 53Q23 53 26 49" fill="none" stroke="#17274a" stroke-width="2.5" stroke-linecap="round"/>
  <path fill="#ffcc42" d="M25 74H72L80 85H17Z"/>
  <path fill="#fff7ad" d="M25 74H57L45 85H17Z"/>
  <path fill="#04bcbe" stroke="#132952" stroke-width="3" d="M50 73 59 81 50 90 41 81Z"/>
  <path fill="#dcfffc" d="M50 75V81H44Z"/>`;
const sprite = d => '<svg aria-hidden="true" viewBox="0 0 100 100">' + d + '</svg>';

// One sky for every three consecutive campaign levels. Each badge is drawn
// locally, so progress works offline and doesn't depend on loading artwork.
const skies = [
  {
    id:'kitten', label:'skKitten',
    art:'<path fill="#ff944a" d="M17 55 13 14Q15 9 22 13L42 27Q50 24 59 27L80 13Q87 8 87 17L82 55Q89 84 50 89Q12 85 17 55Z"/>' +
      '<path fill="#ffe4af" stroke="none" d="M17 56Q29 54 37 62Q50 50 62 62Q75 54 83 56Q85 84 50 87Q16 82 17 56Z"/>' +
      '<path fill="#f56970" stroke="none" d="m21 23 12 8-10 7ZM79 23l-12 8 10 7Z"/>' +
      '<path d="M28 53Q34 42 41 53M59 53Q66 42 72 53M39 69Q44 76 50 66Q56 76 61 69M20 63 8 60M20 69 9 73M80 63 92 60M80 69 91 73"/>' +
      '<path fill="#281c43" d="M45 60H55L50 65Z"/>'
  },
  {
    id:'whale', label:'skWhale',
    art:'<path fill="#50e3f2" d="M72 56Q61 30 36 35Q9 38 9 63Q9 85 45 85Q84 86 86 45Q95 43 95 30Q86 28 80 35Q75 21 63 25Q62 40 74 44Z"/>' +
      '<path fill="#e4ffff" stroke="none" d="M11 66Q32 81 80 62Q72 86 34 82Q16 81 11 66Z"/>' +
      '<path fill="#367ad3" d="M45 64Q60 60 62 76Q48 80 45 64Z"/><circle fill="#102044" cx="28" cy="55" r="3"/>' +
      '<path stroke="#a5fbff" stroke-width="5" d="M41 25Q38 8 27 15M49 24Q55 8 60 16"/>'
  },
  {
    id:'butterfly', label:'skButterfly',
    art:'<path fill="#ff82c8" d="M49 48Q28 7 11 17Q-1 36 24 55Q7 69 25 85Q41 93 50 62Q59 93 75 85Q93 69 76 55Q101 36 89 17Q72 7 49 48Z"/>' +
      '<path fill="#ffda6e" stroke="none" d="M38 47Q19 23 17 30Q17 47 38 47ZM62 47Q81 23 83 30Q83 47 62 47Z"/>' +
      '<path fill="#a678f3" d="M26 55 47 52M74 55 53 52M50 45Q52 22 63 17M50 45Q48 22 37 17"/>' +
      '<ellipse fill="#fff0ba" cx="50" cy="53" rx="5" ry="21"/>' +
      '<g fill="#aaebff" stroke="none"><circle cx="31" cy="68" r="7"/><circle cx="69" cy="68" r="7"/></g>'
  },
  {
    id:'rocket', label:'skRocket',
    art:'<g transform="rotate(36 50 50)"><path fill="#ff8949" d="M41 68Q41 80 50 94Q59 80 59 68Z"/>' +
      '<path fill="#ff667f" d="M37 44Q17 52 19 77L41 68H59L81 77Q83 52 63 44Z"/>' +
      '<path fill="#fbfffe" d="M36 68Q24 34 50 6Q76 34 64 68Z"/><path fill="#f75e84" d="M37 26Q41 15 50 6Q59 15 63 26Z"/>' +
      '<circle cx="50" cy="43" r="10" fill="#59d9fb"/><path stroke="#fff" stroke-width="3" d="M46 42 49 39"/></g>'
  }
];
const comet = {
  id:'comet', label:'skComet',
  art:'<path fill="#fa755e" d="M14 57Q26 31 91 10L78 30 92 28 59 68Q38 92 21 80Q9 72 14 57Z"/>' +
    '<path fill="#ffca54" stroke="none" d="M27 57 71 27 53 51 76 40 50 70Z"/>' +
    '<circle cx="34" cy="65" r="22" fill="#fff1ae"/><path stroke="#e19553" d="M22 64Q24 56 31 54"/>'
};

// Small, separately readable level markers. Their order follows the interface
// direction, while board coordinates and the chessboard always remain LTR.
const stepIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" stroke-width="2"/>' +
  '<path class="sk-check" d="m7 12 3.4 3.5 6.6-7" fill="none" stroke="#302044" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.6"/>' +
  '<path class="sk-dot" d="m12 6 1.8 4.2L18 12l-4.2 1.8L12 18l-1.8-4.2L6 12l4.2-1.8Z" fill="#fff6b9"/></svg>';

function skyMap(h, t, sky, total) {
  const art = h('span', {class:'sk-emblem', 'aria-hidden':'true'});
  art.innerHTML = sprite('<circle cx="50" cy="50" r="46" fill="#0c103c" fill-opacity=".46" stroke="currentColor" stroke-width="2"/>' +
    '<g stroke="#1a1a46" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round">' + sky.art + '</g>');
  const steps = Array.from({length:total}, () => {
    const step = h('i', {class:'sk-beacon', 'aria-hidden':'true'});
    step.innerHTML = stepIcon;
    return step;
  });
  const chain = h('span', {class:'sk-chain', role:'img'}, ...steps);
  const name = h('div', {class:'sk-journey'}, h('strong', {text:t(sky.label)}), chain);
  return {art, name, chain, steps};
}

const coords = (board, sq) => board.xy(sq).map(v => 10*v + 5);
function position(node, board, sq, flatSprites) {
  if (!flatSprites) { node.style.transform = board.tf(sq); return; }
  const [col, row] = board.xy(sq);
  node.style.left = col * 12.5 + '%';
  node.style.top = row * 12.5 + '%';
}
// All markers of one colour share a path. Relative commands keep the same
// 2.6-unit star and 0.88-unit dot at every centre, even on a return trip.
function trailMarkers(pts, trail, stars) {
  let gems = '', stops = '';
  for (let i = 0; i < trail.length - 1; i++) {
    if (trail.indexOf(trail[i]) !== i) continue;
    const [x,y] = pts[i];
    if (stars.includes(trail[i])) {
      gems += `M${x} ${y}m0 -2.6l.8 1.8 1.8 .8 -1.8 .8 -.8 1.8 -.8 -1.8 -1.8 -.8 1.8 -.8Z`;
    } else {
      stops += `M${x} ${y}m-.88 0a.88 .88 0 1 0 1.76 0a.88 .88 0 1 0 -1.76 0Z`;
    }
  }
  return (gems && `<path d="${gems}" fill="#ffe171" stroke="#fff6ca" stroke-width=".3"/>`) +
    (stops && `<path d="${stops}" fill="#eaffff" stroke="currentColor" stroke-width=".5"/>`);
}
function drawPath(board, trail, stars, hint, won, flatSprites, landing, wake = '', prize = '') {
  const pts = trail.map(sq => coords(board, sq));
  const points = pts.join(' ');
  const route = '<polyline fill="none" stroke="#0a133b" opacity=".72" stroke-linejoin="round" stroke-width="1.05" points="' + points + '"/>' +
    '<polyline fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width=".55"' +
    (won || flatSprites ? '' : ' stroke-dasharray="1.2 .75"') + ' points="' + points + '"/>';
  const dots = trailMarkers(pts, trail, stars);
  // Teach the L shape on request. Take the two-square leg first, in either
  // direction. This doesn't reveal the rest of the solution.
  let guide = '';
  const [x,y] = pts.at(-1);
  if (hint) {
    const [u,v] = coords(board, hint);
    const corner = Math.abs(u - x) === 20 ? [u,y] : [x,v];
    const points = [pts.at(-1), corner, [u,v]].join(' ');
    guide = '<g fill="none" stroke-linejoin="round"><polyline points="' + points + '" stroke="#1d133a" stroke-width="1.4"/>' +
      '<polyline points="' + points + '" stroke="#ffe989" stroke-width=".8"/></g>';
  }
  // Replacing the trace cancels the old effect, even on back-to-back taps.
  // This layer never holds the controls or changes the knight's position.
  const pulse = landing ? `<g transform="translate(${x} ${y})">
    ${landing === 'star' ? pickupBurst : ''}
    <g class="sk-arrival" fill="none" stroke="${landing === 'star' ? '#ffe275' : 'currentColor'}">
      <circle r="4.2" stroke-width=".45"/>
      ${landing === 'star' ? '<path stroke-width=".65" stroke-linecap="round" d="M-5.4 0h-1.4M5.4 0h1.4M0-5.4v-1.4M0 5.4v1.4M-4-4l-1-1M4 4l1 1M4-4l1-1M-4 4l-1 1"/>' : ''}
    </g>
  </g>` : '';
  if (won) return '<svg viewBox="0 0 80 80"><g class="sk-last">' + route + dots + wake + pulse +
    '</g><g class="sk-reveal">' + horizon + prize + '<g transform="translate(61 11.35) scale(.78)">' + planet +
    '</g>' + constellation(pts, trail, stars) + '</g></svg>';
  return '<svg viewBox="0 0 80 80">' + route + dots + guide + wake + pulse + '</svg>';
}

export class StarKnight {
  constructor(X) {
    this.X = X;
    this.book = log195();
    this.trip = -1;
    this.tr = (key,n) => tripText(X.lang,key,n);
    this.flatSprites = globalThis.document?.documentElement?.dataset?.app === 'android';
    const {app, board, boardHost, Chess, h} = X;
    Object.assign(app.dataset, {phase:'puzzle',level:'stars',arcade:'run'});
    board.clearMarks(); board.clearArrows();
    board.set({chess:new Chess('8/8/8/8/8/8/8/8 w - - 0 1', {skipValidation:true}), orientation:'w', interactive:false, last:null});
    this.sky = h('div', {class:'sk-sky', 'aria-hidden':'true', dir:'ltr'});
    board.root.insertBefore(this.sky, board.layer);
    this.track = h('div', {class:'sk-trace'});
    this.knight = h('div', {class:'sk-token sk-knight'});
    this.knight.innerHTML = sprite(horse);
    this.labels = new Map([...board.cells].map(([sq, el]) => [sq,el.getAttribute('aria-label') || sq]));
    this.tap = e => { const sq = board.cellOf(e)?.dataset.square; if (sq) this.play(sq); };
    boardHost.addEventListener('click', this.tap);
    const saved = read().stars;
    this.best = count(saved?.best);
    this.charts = mergeCharts(saved?.charts);
    this.lastDay = typeof saved?.day === 'string' && /^\d{4}-\d\d-\d\d$/.test(saved.day) &&
      Number.isFinite(Date.parse(saved.day)) && new Date(saved.day).toISOString().slice(0,10) === saved.day ? saved.day : '';
    this.open(this.best + 1);
  }
  hash() { return '#arcade-stars'; }
  destroy() {
    const {app, board, boardHost} = this.X;
    boardHost.removeEventListener('click', this.tap);
    this.flight?.cancel();
    this.atlasDialog?.remove();
    this.sky.remove();
    delete app.dataset.skTrip;
    for (const [sq, el] of board.cells) {
      el.setAttribute('aria-label', this.labels.get(sq));
      delete el.dataset.skMove; delete el.dataset.skHint;
    }
    delete app.dataset.level; delete app.dataset.arcade; delete app.dataset.skSky;
  }
  // Keep the ordinary campaign and the daily board intact while exploring.
  map(index) { openMap(this, index); }
  embark(index, restart = false) {
    if (!this.book.unlocked(index)) return;
    if (this.trip < 0) {
      this.harbor = {level:this.level, day:this.day, route:this.route,
        trail:this.trail.slice(), used:this.usedHint, done:this.done};
    }
    const draft = !restart && this.book.draft();
    this.open(index + 1, '', draft?.index === index ? draft : null, index);
    this.saveTrip();
  }
  leaveTrip() {
    const before = this.harbor;
    this.harbor = null;
    if (before && !before.done) this.open(before.level, before.day, before);
    else this.open(this.best + 1);
  }
  saveTrip() {
    if (this.trip >= 0 && !this.done) this.book.save(this.trip,this.trail,this.usedHint);
  }
  open(level, day = '', resume = null, trip = -1) {
    this.flight?.cancel();
    this.atlasDialog?.remove();
    this.atlasDialog = null;
    if (trip >= 0) this.route = missions[trip];
    else if (this.trip >= 0 || this.level !== level || this.day !== day) {
      this.route = resume?.route ?? routeFor(day ? 'sky-' + day : 'simba', level);
    }
    this.trip = trip;
    this.day = day;
    this.level = level;
    this.trail = resume?.trail?.slice() ?? [this.route.start];
    this.usedHint = resume?.used ?? false; this.done = false; this.reward = 0;
    this.view = null;
    this.rewind = undefined;
    this.tokens = new Map();
    const {h, board, t, head, panel, $, app} = this.X;
    const chapter = Math.floor((level - 1) / 3);
    const voyage = trip >= 0;
    this.constellation = voyage ? tripBadge(chapter) : day ? comet : skies[chapter % skies.length];
    app.dataset.skSky = this.constellation.id;
    if (voyage) app.dataset.skTrip = String(chapter);
    else delete app.dataset.skTrip;
    const title = voyage ? this.tr(this.constellation.label) : t(this.constellation.label);
    this.sky.dataset.name = title;
    this.chart = skyMap(h, () => title, this.constellation, day ? 1 : 3);
    const token = (pos, cls, drawing) => {
      const node = h('div', {class:'sk-token sk-' + cls});
      position(node, board, pos, this.flatSprites);
      node.innerHTML = sprite(drawing);
      this.tokens.set(pos, node);
    };
    this.route.stars.forEach(sq => token(sq, 'star', star + (voyage ? marker195(this.route,sq) : '')));
    this.route.blocked.forEach((sq, i) => token(sq, 'rock',
      '<g transform="rotate(' + [0, -32, 54, 12][i % 4] + ' 50 50)">' + rock + '</g>'));
    const sky = h('div', {class:'sk-firmament'});
    sky.innerHTML = nightSky(day ? 4 : chapter % skies.length);
    this.sky.replaceChildren(sky, this.track, ...this.tokens.values(), this.knight);
    this.status = h('strong', {class:'sk-stage'});
    this.status.textContent = voyage ? this.tr('mission',level) : day ? t('skDaily') : t('skLevel',{n:level});
    this.collected = h('b', {dir:'ltr'});
    this.left = h('b', {dir:'ltr'});
    this.note = h('div', {class:'sk-note', role:'status', 'aria-live':'polite', 'aria-atomic':'true'});
    this.fill = h('span', {class:'sk-fill'});
    this.atlas = h('button', {type:'button', class:'sk-atlas', 'aria-haspopup':'dialog',
      'aria-label':voyage ? this.tr('title') : skyText(this.X.lang, 'title'),
      onclick:()=>voyage ? this.map(trip) : showAtlas(this, [...skies,comet])},
      this.chart.art, h('span',{text:voyage ? this.tr('map') : skyText(this.X.lang, 'atlas')}));
    this.strip = h('div', {class:'sk-strip'}, this.atlas, this.chart.name,
      h('div', {class:'sk-metrics', 'aria-live':'polite', 'aria-atomic':'true'},
        h('span', {}, t('skStars'), this.collected), h('span', {}, t('skJumps'), this.left)),
      h('span', {class:'sk-rail', 'aria-hidden':'true'}, this.fill));
    this.school = h('bdi',{dir:'ltr',class:'sk-school'}, h('span',{'aria-hidden':'true',text:'✦'}), 'TSAMERET-DUNA');
    const banner = h('div', {class:'sk-banner'}, h('h2', {class:'panel-title', text:t('skTitle')}), this.school);
    head.replaceChildren(h('div', {class:'sk-heading'}, banner, this.status), this.strip);
    const btn = (cls, label, fn) => h('button', {type:'button', class:'sk-button sk-' + cls, text:t(label),
      onclick:event => {
        fn();
        // Keep keyboard focus after a control is replaced, without scrolling on touch.
        if (event?.detail === 0 && cls !== 'all' && !this.done) {
          const sq = this.tip || this.trail.at(-1);
          if (this.rewind) this.back.focus();
          else if (board.focus) board.focus(sq);
          else board.cells.get(sq).focus();
        }
      }});
    this.back = btn('undo','undo', () => this.undo());
    this.light = btn('hint','hint', () => this.hint());
    this.reset = btn('reset','skReset', () => voyage ? this.embark(trip,true) : this.open(this.level, this.day));
    this.next = btn('next', this.day ? 'skResume' : 'skNext', () => {
      if (!voyage) return this.day ? this.toggle() : this.open(this.best + 1);
      if (trip === missions.length - 1) this.map(trip);
      else this.embark(trip+1);
    });
    if (voyage) this.next.textContent = this.tr(trip === missions.length-1 ? 'map' : 'next');
    $('#board-controls').replaceChildren(h('div', {class:'sk-actions'}, this.back, this.light, this.next, this.reset));
    const daily = this.dailyButton = btn('daily', this.day ? 'skResume' : this.lastDay === this.X.today() ? 'skTodayDone' : 'skDaily', () => this.toggle());
    panel.replaceChildren(this.note, h('div', {class:'sk-links'}, daily,
      this.X.standalone ? '' : btn('all','arcAll', () => this.X.setMode('arcade'))));
    if (voyage) {
      const map = h('button',{type:'button',class:'sk-button sk195-map',text:this.tr('title'),
        'aria-haspopup':'dialog',onclick:()=>this.map(this.done ? Math.min(trip+1,missions.length-1) : trip)});
      const exit = h('button',{type:'button',class:'sk-button sk195-exit',text:this.tr('back'),onclick:()=>this.leaveTrip()});
      panel.replaceChildren(this.note,h('div',{class:'sk-links'},map,exit));
    } else panel.append(entry195(this));
    this.draw();
  }
  toggle() {
    if (this.trip >= 0) return;
    if (!this.day) {
      this.campaign = {level:this.level, route:this.route, trail:this.trail.slice(), used:this.usedHint, done:this.done};
      this.open(5, this.X.today());
    } else if (this.campaign && !this.campaign.done) {
      const c = this.campaign;
      this.open(c.level, '', c);
    } else this.open(this.best + 1);
  }
  play(sq) {
    if (this.done || this.trail.length > this.route.budget) return;
    const {t,sound} = this.X;
    if (!this.moves.includes(sq)) {
      if (!this.rewind && !this.tip) {
        this.note.textContent = this.trip >= 0 && this.remaining.includes(sq) &&
          jumps(this.trail.at(-1),this.route.blocked).includes(sq) ? order195(this) :
          t(this.route.blocked.includes(sq) ? 'skGoal' : 'skTry');
      }
      return;
    }
    const pickup = this.remaining.includes(sq);
    this.trail.push(sq);
    this.done = pickup && this.remaining.length === 1;
    if (this.done) this.win();
    else this.saveTrip();
    sound.play(this.done ? 'win' : pickup ? 'right' : 'tap');
    this.draw('', pickup ? 'star' : 'step');
  }
  undo() {
    if (this.done || this.trail.length < 2) return;
    this.trail.pop(); this.saveTrip(); this.draw();
  }
  suggestUndo(needed) {
    if (this.rewind === needed) return;
    this.rewind = needed;
    this.back.dataset.recommended = String(needed);
    this.light.disabled = needed;
    if (needed) this.note.textContent = this.X.t('skBack');
  }
  hint() {
    if (this.done || this.rewind || this.tip) return;
    if (this.trip >= 0) {
      const plan = plan195(this.route,this.trail);
      if (!plan || plan.length > this.route.budget + 2 - this.trail.length) return this.suggestUndo(true);
      this.usedHint = true;
      this.saveTrip();
      this.draw(plan[1]);
      return;
    }
    // The generator already found a shortest path. Only search again after a detour.
    if (this.trail.every((sq, i) => sq === this.route.path[i])) {
      this.usedHint = true; this.draw(this.route.path[this.trail.length]); return;
    }
    const solution = solve(this.trail.at(-1), this.remaining, this.route.blocked);
    if (!solution || solution.length > this.route.budget + 2 - this.trail.length) {
      this.suggestUndo(true); return;
    }
    this.usedHint = true; this.draw(solution[1]);
  }
  win() {
    if (this.trip >= 0) {
      const fresh = this.book.finish(this.trip,this.trail,this.usedHint);
      this.reward = fresh ? (this.usedHint ? 2 : 5) : 0;
      if (this.reward) this.X.respect.add(this.reward);
      return;
    }
    const store = read(), prev = store.stars || {};
    const last = [this.lastDay, prev.day].filter(d => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d)).sort().pop() || '';
    const fresh = this.day ? this.day > last : this.level > Math.max(this.best, count(prev.best));
    this.best = Math.max(this.best, count(prev.best), this.day ? 0 : this.level);
    this.lastDay = this.day > last ? this.day : last;
    store.stars = {best:this.best,n:Math.max(count(prev.n), this.route.budget), runs:count(prev.runs) + 1};
    if (this.lastDay) store.stars.day = this.lastDay;
    this.charts = mergeCharts(mergeCharts(this.charts, prev.charts),
      [(this.day || this.level) + ':' + this.trail.join('')]);
    store.stars.charts = this.charts;
    try { localStorage.setItem(storageKey, JSON.stringify(store)); } catch {}
    this.reward = fresh ? (this.usedHint ? 2 : 5) : 0;
    if (this.reward) this.X.respect.add(this.reward);
  }
  progress() {
    const {t} = this.X;
    const {steps, chain} = this.chart;
    // Derive medals from the existing save. Replaying can't take them away,
    // and the daily comet has no effect on campaign progression.
    const base = Math.floor((this.level - 1) / 3) * 3;
    const cleared = this.day ? Number(this.lastDay === this.day || this.done) :
      Math.max(0, Math.min(steps.length, (this.trip >= 0 ? this.book.count() : this.best) - base));
    this.strip.dataset.state = this.sky.dataset.state;
    this.school.dataset.state = this.sky.dataset.state;
    this.strip.dataset.complete = String(cleared === steps.length);
    chain.setAttribute('aria-label', this.day ? t(cleared ? 'skTodayDone' : 'skDaily') :
      t('skJourney', {n:cleared, total:steps.length}));
    steps.forEach((node, i) => { node.dataset.step = i < cleared ? 'done' : i === cleared ? 'current' : 'later'; });
  }
  celebrate() {
    if (this.trip >= 0) return award195(this);
    const {h, t} = this.X;
    const n = this.route.budget;
    const title = this.day ? t('skTodayDone') : this.level % 3 === 0 ?
      t('skSkyWon', {name:t(this.constellation.label)}) : t('skLevelWon');
    this.note.replaceChildren(
      h('strong', {class:'sk-won-title', text:title}),
      h('span', {text:t('skWinNote', {n, unit:n < 5 ? 'прыжка' : 'прыжков'})}));
    if (this.reward) this.note.append(h('span', {class:'sk-award'},
      h('bdi', {dir:'ltr', text:'+' + this.reward}), ' ', t('respect')));
  }
  draw(hint = '', landing = '') {
    const {t, board} = this.X, {stars, blocked, budget} = this.route;
    const current = this.trail.at(-1), left = budget + 1 - this.trail.length;
    const prev = this.view;
    const moved = prev?.current !== current;
    if (moved) {
      this.remaining = stars.filter(sq => !this.trail.includes(sq));
      this.moves = !this.done && left ? (this.trip >= 0 ? moves195(this.route,this.trail) : jumps(current, blocked)) : [];
      position(this.knight, board, current, this.flatSprites);
    }
    // The hit target always lands immediately, including Android's untransformed
    // token. Only the illustration flies. A new tap replaces the previous hop.
    this.flight?.cancel();
    this.flight = null;
    const picture = this.knight.firstElementChild;
    let wake;
    if (landing && picture?.animate && document.documentElement.dataset.lite === undefined &&
        globalThis.matchMedia?.('(prefers-reduced-motion: no-preference)').matches) {
      const path = hop(board.xy(this.trail.at(-2)), board.xy(current));
      wake = path.wake;
      this.flight = picture.animate(path.frames,{duration:235,easing:'linear'});
    }
    const state = this.done ? 'won' : left ? 'go' : 'out';
    if (prev?.state !== state) {
      this.sky.dataset.state = this.note.dataset.state = state;
      this.progress();
      this.light.hidden = this.back.hidden = this.done;
      this.next.hidden = !this.done;
      this.dailyButton.hidden = !!(this.done && this.day);
    }
    const prize = this.trip >= 0 && this.done ?
      '<g transform="translate(3 2.3) scale(.18)"><g class="sk195-prize">' +
        tripBadge(Math.floor(this.trip/3)).art + '</g></g>' : '';
    this.track.innerHTML = drawPath(board, this.trail, stars, hint, this.done, this.flatSprites, landing, wake, prize);
    // One hop (or undo) changes only the old/new destinations and knight.
    // A hint only changes the marked square. Opening a level always resets all 64.
    const changed = prev ? new Set() : board.cells.keys();
    if (prev) {
      if (moved) {
        changed.add(prev.current).add(current);
        for (const sq of prev.moves) changed.add(sq);
        for (const sq of this.moves) changed.add(sq);
      }
      if (prev.hint) changed.add(prev.hint);
      if (hint) changed.add(hint);
    }
    for (const sq of changed) {
      const el = board.cells.get(sq);
      const can = this.moves.includes(sq);
      if (!prev || prev.moves.includes(sq) !== can) {
        if (can) el.dataset.skMove = '1'; else delete el.dataset.skMove;
      }
      if (!prev || prev.hint === sq || sq === hint) {
        if (sq === hint) el.dataset.skHint = '1'; else delete el.dataset.skHint;
      }
      const key = sq === current ? 'skHorse' : this.remaining.includes(sq) ? 'skStar' : blocked.includes(sq) ? 'skRock' : '';
      const tag = this.trip >= 0 && key === 'skStar' ?
        (sq === this.route.first ? this.tr('one') : sq === this.route.last ? this.tr('flag') : '') : '';
      const label = [sq, key && t(key), tag, can && t('skMove'), sq === hint && t('hint')].filter(Boolean).join(', ');
      if (el.getAttribute('aria-label') !== label) el.setAttribute('aria-label', label);
    }
    const found = stars.length - this.remaining.length;
    if (prev?.found !== found) {
      for (const sq of stars) {
        const token = this.tokens.get(sq), hidden = !this.remaining.includes(sq);
        if (token.hidden !== hidden) token.hidden = hidden;
      }
      this.fill.style.width = (100 * found / stars.length) + '%';
      this.collected.textContent = found + '/' + stars.length;
    }
    if (moved) {
      this.left.textContent = String(left);
      if (!prev || prev.left === budget || left === budget) this.back.disabled = left === budget;
    }
    this.view = {current, moves:this.moves, hint, found, left, state};
    this.tip = hint;
    let rewind = left < this.remaining.length;
    if (!rewind && this.trip >= 0 && !this.done && moved) {
      const plan = plan195(this.route,this.trail);
      rewind = !plan || plan.length - 1 > left;
    }
    this.suggestUndo(rewind);
    if (this.done) this.celebrate();
    else if (!this.rewind) {
      const message = hint ? t('skHint', {sq:'\u2066'+hint+'\u2069'}) : this.trip >= 0 ? order195(this) : t(blocked.length ? 'skGoal' : 'skGo');
      if (this.note.textContent !== message) this.note.textContent = message;
    }
  }
}
