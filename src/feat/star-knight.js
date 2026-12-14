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
export class StarKnight {
  constructor(X) {
    this.X = X;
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
    delete app.dataset.level; delete app.dataset.arcade;
  }
  open(level, day = '') {
    this.day = day;
    this.level = level;
    this.route = routeFor(day ? 'sky-' + day : 'simba', level);
    this.trail = [this.route.start];
    this.usedHint = false; this.done = false;
    this.tokens = new Map();
    const {h, board, t, head, panel, $} = this.X;
    const token = (pos, cls, drawing) => {
      const node = h('div', {class:'sk-token sk-' + cls});
      node.style.transform = board.tf(pos);
      node.innerHTML = sprite(drawing);
      this.tokens.set(pos, node);
    };
    this.route.stars.forEach(sq => token(sq, 'star', star));
    this.route.blocked.forEach(sq => token(sq, 'rock', rock));
    this.sky.replaceChildren(this.track, ...this.tokens.values(), this.knight);
    this.status = h('strong', {class:'sk-stage'});
    this.collected = h('b', {dir:'ltr'});
    this.left = h('b', {dir:'ltr'});
    this.note = h('div', {class:'sk-note', role:'status', 'aria-live':'polite'});
    head.replaceChildren(h('div', {class:'sk-heading'}, h('h2', {class:'panel-title', text:t('skTitle')}), this.status),
      h('div', {class:'sk-strip'}, h('span', {}, t('skStars'), this.collected), h('span', {}, t('skJumps'), this.left)));
    const btn = (cls, label, fn) => h('button', {type:'button', class:'sk-button sk-' + cls, onclick:fn, text:t(label)});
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
      this.note.textContent = t(this.route.blocked.includes(sq) ? 'skGoal' : 'skTry');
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
  hint() {
    if (this.done) return;
    const {t} = this.X;
    const solution = solve(this.trail.at(-1), this.remaining, this.route.blocked);
    if (!solution || solution.length > this.route.budget + 2 - this.trail.length) {
      this.note.textContent = t('skBack'); return;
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
    if (fresh) this.X.respect.add(this.usedHint ? 2 : 5);
  }
  draw(hint = '') {
    const {t, board} = this.X, {stars, blocked, budget} = this.route;
    const current = this.trail.at(-1), left = budget + 1 - this.trail.length;
    this.remaining = stars.filter(sq => !this.trail.includes(sq));
    this.moves = !this.done && left ? jumps(current, blocked) : [];
    this.knight.style.transform = board.tf(current);
    for (const sq of stars) this.tokens.get(sq).hidden = !this.remaining.includes(sq);
    this.sky.dataset.state = this.done ? 'won' : left ? 'go' : 'out';
    const pts = this.trail.map(sq => board.xy(sq).map(v => 10*v + 5).join(','));
    this.track.innerHTML = '<svg viewBox="0 0 80 80"><polyline fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width=".55" stroke-dasharray="1.2 .75" points="' + pts.join(' ') + '"/>' +
      pts.slice(0,-1).map(pt => { const [x,y] = pt.split(','); return '<circle cx="'+x+'" cy="'+y+'" r=".88" fill="#eaffff" stroke="currentColor" stroke-width=".5"/>'; }).join('') + '</svg>';
    for (const [sq,el] of board.cells) {
      const can = this.moves.includes(sq);
      if (can) el.dataset.skMove = '1'; else delete el.dataset.skMove;
      if (sq === hint) el.dataset.skHint = '1'; else delete el.dataset.skHint;
      const key = sq === current ? 'skHorse' : this.remaining.includes(sq) ? 'skStar' : blocked.includes(sq) ? 'skRock' : '';
      const label = [sq, key && t(key), can && t('skMove'), sq === hint && t('hint')].filter(Boolean).join(', ');
      if (el.getAttribute('aria-label') !== label) el.setAttribute('aria-label', label);
    }
    this.status.textContent = this.day ? t('skDaily') : t('skLevel',{n:this.level});
    this.collected.textContent = (stars.length-this.remaining.length) + '/' + stars.length;
    this.left.textContent = String(left);
    this.light.hidden = this.back.hidden = this.done;
    this.back.disabled = this.trail.length === 1;
    this.next.hidden = !this.done;
    this.note.dataset.state = this.sky.dataset.state;
    this.dailyButton.hidden = !!(this.done && this.day);
    this.note.textContent = this.done ? t('skWin') + ' ' + t('skWinNote', {n:budget, unit:budget < 5 ? 'прыжка' : 'прыжков'}) :
      left < this.remaining.length ? t('skBack') : hint ? t('skHint', {sq:'\u2066'+hint+'\u2069'}) : t(blocked.length ? 'skGoal' : 'skGo');
  }
}
