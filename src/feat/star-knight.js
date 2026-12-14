// Star Knight uses the room's board, keyboard navigation, locale and offline progress.
// The knight is the only piece on this board. No artificial kings or legal chess game.
import {routeFor, jumps, solve} from './star-routes.js';

const storageKey = 'simba-arcade';
function read() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) || '{}');
    if (data && typeof data === 'object' && !Array.isArray(data)) return data;
  } catch {}
  return {};
}
const count = v => Number.isSafeInteger(v) && v >= 0 && v <= 2147483647 ? v : 0;
const star = '<path fill="#e97c05" stroke="#512450" stroke-width="3" d="M50 6 64 34 96 39 73 61 78 94 50 79 22 94 27 61 4 39 36 34Z"/><path fill="#ffdd46" stroke="#fff2aa" stroke-width="3" d="M50 7 63 34 92 38 70 58 75 87 50 73 25 87 30 58 8 38 37 34Z"/><path fill="#fffbc4" d="M50 8 50 49 11 39 37 35Z"/><path fill="#ffaf13" d="M90 39 50 49 73 85 69 58Z M26 85 50 49 30 58Z"/><path fill="#fff" d="m41 35 3 7 7 2-7 2-3 8-2-8-7-2 7-2Z"/>';
const rock = '<path fill="#514570" stroke="#211834" stroke-width="5" d="m14 25 23-15 33 3 19 21 1 30-17 19-32 9-27-15-6-25Z"/><path fill="#aa94c2" d="m13 34 23-23 33 3 17 18-9 26-25 18-28-11L9 52Z"/><path fill="#d9bcd8" d="M15 29 37 11 68 14 45 25 34 42 11 45Z"/><path fill="#796390" d="m62 20 12 10-5 16-15-3-5-13ZM25 50l14-3 7 9-6 11-15-4Z"/><circle cx="68" cy="62" r="6" fill="#69577b"/>';
const horse = '<g stroke="#0e1941" stroke-linejoin="round" stroke-width="4"><path fill="#3de5d9" d="M40 17Q65 7 79 35L71 33Q85 44 86 59L78 53 83 78 52 74Z"/><path fill="#f4fcff" d="M23 80Q25 65 42 54L39 46 29 55Q22 60 16 54L11 47 32 24 31 8Q42 10 47 18L58 12 56 24Q71 32 68 54L72 78Z"/><path fill="#ffce5a" d="M23 74H72L81 85Q83 92 75 92H18Q11 92 14 85Z"/></g><path fill="#93cbf2" d="M39 71Q61 54 53 29Q65 35 65 52L69 71Z"/><path fill="none" stroke="#fff" stroke-width="4" d="M26 80H69"/><circle cx="37" cy="32" r="4" fill="#161937"/><circle cx="38" cy="31" r="1.3" fill="#fff"/><circle cx="20" cy="45" r="2.2" fill="#161937"/><path d="M23 54q8-3 8-7" fill="none" stroke="#161937" stroke-width="2"/>';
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
  const art = h('div', {class:'sk-emblem', 'aria-hidden':'true'});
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
function drawPath(board, trail, stars, hint, won, flatSprites) {
  const pts = trail.map(sq => coords(board, sq));
  const route = '<polyline fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width=".55"' +
    (won || flatSprites ? '' : ' stroke-dasharray="1.2 .75"') + ' points="' + pts.join(' ') + '"/>';
  const dots = pts.slice(0,-1).map(([x,y], i) => {
    if (stars.includes(trail[i])) return '<path transform="translate(' + x + ' ' + y + ')" d="M0-2.6.8-.8 2.6 0 .8.8 0 2.6-.8.8-2.6 0-.8-.8Z" fill="#ffe171" stroke="#fff6ca" stroke-width=".3"/>';
    return '<circle cx="'+x+'" cy="'+y+'" r=".88" fill="#eaffff" stroke="currentColor" stroke-width=".5"/>';
  }).join('');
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
  } else if (won) {
    guide = '<g transform="translate('+x+' '+y+')" stroke="#ffe092" stroke-width=".65" stroke-linecap="round">' +
      '<path d="M0-4V-7M0 4V7M-4 0H-7M4 0H7M3 3 5 5M-3-3-5-5M3-3 5-5M-3 3-5 5"/></g>';
  }
  return '<svg viewBox="0 0 80 80">' + route + dots + guide + '</svg>';
}

export class StarKnight {
  constructor(X) {
    this.X = X;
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
    this.lastDay = typeof saved?.day === 'string' ? saved.day : '';
    this.open(this.best + 1);
  }
  hash() { return '#arcade-stars'; }
  destroy() {
    const {app, board, boardHost} = this.X;
    boardHost.removeEventListener('click', this.tap);
    this.sky.remove();
    for (const [sq, el] of board.cells) {
      el.setAttribute('aria-label', this.labels.get(sq));
      delete el.dataset.skMove; delete el.dataset.skHint;
    }
    delete app.dataset.level; delete app.dataset.arcade; delete app.dataset.skSky;
  }
  open(level, day = '') {
    this.day = day;
    this.level = level;
    this.route = routeFor(day ? 'sky-' + day : 'simba', level);
    this.trail = [this.route.start];
    this.usedHint = false; this.done = false; this.reward = 0;
    this.tokens = new Map();
    const {h, board, t, head, panel, $, app} = this.X;
    const chapter = Math.floor((level - 1) / 3);
    this.constellation = day ? comet : skies[chapter % skies.length];
    app.dataset.skSky = this.constellation.id;
    this.chart = skyMap(h, t, this.constellation, day ? 1 : 3);
    const token = (pos, cls, drawing) => {
      const node = h('div', {class:'sk-token sk-' + cls});
      position(node, board, pos, this.flatSprites);
      node.innerHTML = sprite(drawing);
      this.tokens.set(pos, node);
    };
    this.route.stars.forEach(sq => token(sq, 'star', star));
    this.route.blocked.forEach(sq => token(sq, 'rock', rock));
    this.sky.replaceChildren(this.track, ...this.tokens.values(), this.knight);
    this.status = h('strong', {class:'sk-stage'});
    this.collected = h('b', {dir:'ltr'});
    this.left = h('b', {dir:'ltr'});
    this.note = h('div', {class:'sk-note', role:'status', 'aria-live':'polite', 'aria-atomic':'true'});
    this.fill = h('span', {class:'sk-fill'});
    this.strip = h('div', {class:'sk-strip'}, this.chart.art, this.chart.name,
      h('div', {class:'sk-metrics', 'aria-live':'polite', 'aria-atomic':'true'},
        h('span', {}, t('skStars'), this.collected), h('span', {}, t('skJumps'), this.left)),
      h('span', {class:'sk-rail', 'aria-hidden':'true'}, this.fill));
    head.replaceChildren(h('div', {class:'sk-heading'}, h('h2', {class:'panel-title', text:t('skTitle')}), this.status), this.strip);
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
    this.reset = btn('reset','skReset', () => this.open(this.level, this.day));
    this.next = btn('next', this.day ? 'skResume' : 'skNext', () => this.day ? this.toggle() : this.open(this.best + 1));
    $('#board-controls').replaceChildren(h('div', {class:'sk-actions'}, this.back, this.light, this.next, this.reset));
    const daily = this.dailyButton = btn('daily', this.day ? 'skResume' : this.lastDay === this.X.today() ? 'skTodayDone' : 'skDaily', () => this.toggle());
    panel.replaceChildren(this.note, h('div', {class:'sk-links'}, daily,
      this.X.standalone ? '' : btn('all','arcAll', () => this.X.setMode('arcade'))));
    this.draw();
  }
  toggle() {
    if (!this.day) {
      this.campaign = {level:this.level, trail:this.trail.slice(), used:this.usedHint, done:this.done};
      this.open(5, this.X.today());
    } else if (this.campaign && !this.campaign.done) {
      const c = this.campaign;
      this.open(c.level); this.trail = c.trail; this.usedHint = c.used; this.draw();
    } else this.open(this.best + 1);
  }
  play(sq) {
    if (this.done || this.trail.length > this.route.budget) return;
    const {t,sound} = this.X;
    if (!this.moves.includes(sq)) {
      if (!this.rewind && !this.tip) this.note.textContent = t(this.route.blocked.includes(sq) ? 'skGoal' : 'skTry');
      return;
    }
    const pickup = this.remaining.includes(sq);
    this.trail.push(sq);
    this.done = pickup && this.remaining.length === 1;
    if (this.done) this.win();
    sound.play(this.done ? 'win' : pickup ? 'right' : 'tap');
    this.draw();
  }
  undo() {
    if (this.done || this.trail.length < 2) return;
    this.trail.pop(); this.draw();
  }
  suggestUndo(needed) {
    this.rewind = needed;
    this.back.dataset.recommended = String(needed);
    this.light.disabled = needed;
    if (needed) this.note.textContent = this.X.t('skBack');
  }
  hint() {
    if (this.done || this.rewind) return;
    const solution = solve(this.trail.at(-1), this.remaining, this.route.blocked);
    if (!solution || solution.length > this.route.budget + 2 - this.trail.length) {
      this.suggestUndo(true); return;
    }
    this.usedHint = true; this.draw(solution[1]);
  }
  win() {
    const store = read(), prev = store.stars || {};
    const last = [this.lastDay, prev.day].filter(d => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d)).sort().pop() || '';
    const fresh = this.day ? this.day > last : this.level > Math.max(this.best, count(prev.best));
    this.best = Math.max(this.best, count(prev.best), this.day ? 0 : this.level);
    this.lastDay = this.day > last ? this.day : last;
    store.stars = {best:this.best,n:Math.max(count(prev.n), this.route.budget), runs:count(prev.runs) + 1};
    if (this.lastDay) store.stars.day = this.lastDay;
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
      Math.max(0, Math.min(steps.length, this.best - base));
    this.strip.dataset.state = this.sky.dataset.state;
    this.strip.dataset.complete = String(cleared === steps.length);
    chain.setAttribute('aria-label', this.day ? t(cleared ? 'skTodayDone' : 'skDaily') :
      t('skJourney', {n:cleared, total:steps.length}));
    steps.forEach((node, i) => { node.dataset.step = i < cleared ? 'done' : i === cleared ? 'current' : 'later'; });
  }
  celebrate() {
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
  draw(hint = '') {
    const {t, board} = this.X, {stars, blocked, budget} = this.route;
    const current = this.trail.at(-1), left = budget + 1 - this.trail.length;
    this.remaining = stars.filter(sq => !this.trail.includes(sq));
    this.moves = !this.done && left ? jumps(current, blocked) : [];
    position(this.knight, board, current, this.flatSprites);
    for (const sq of stars) this.tokens.get(sq).hidden = !this.remaining.includes(sq);
    this.sky.dataset.state = this.done ? 'won' : left ? 'go' : 'out';
    this.track.innerHTML = drawPath(board, this.trail, stars, hint, this.done, this.flatSprites);
    this.progress();
    for (const [sq,el] of board.cells) {
      const can = this.moves.includes(sq);
      if (can) el.dataset.skMove = '1'; else delete el.dataset.skMove;
      if (sq === hint) el.dataset.skHint = '1'; else delete el.dataset.skHint;
      const key = sq === current ? 'skHorse' : this.remaining.includes(sq) ? 'skStar' : blocked.includes(sq) ? 'skRock' : '';
      const label = [sq, key && t(key), can && t('skMove'), sq === hint && t('hint')].filter(Boolean).join(', ');
      if (el.getAttribute('aria-label') !== label) el.setAttribute('aria-label', label);
    }
    this.status.textContent = this.day ? t('skDaily') : t('skLevel',{n:this.level});
    const found = stars.length - this.remaining.length, tally = found + '/' + stars.length;
    this.fill.style.width = (100 * found / stars.length) + '%';
    if (this.collected.textContent !== tally) this.collected.textContent = tally;
    if (this.left.textContent !== String(left)) this.left.textContent = String(left);
    this.light.hidden = this.back.hidden = this.done;
    this.back.disabled = this.trail.length === 1;
    this.next.hidden = !this.done;
    this.note.dataset.state = this.sky.dataset.state;
    this.dailyButton.hidden = !!(this.done && this.day);
    this.tip = hint;
    this.suggestUndo(left < this.remaining.length);
    if (this.done) this.celebrate();
    else if (!this.rewind) {
      const message = hint ? t('skHint', {sq:'\u2066'+hint+'\u2069'}) : t(blocked.length ? 'skGoal' : 'skGo');
      if (this.note.textContent !== message) this.note.textContent = message;
    }
  }
}
