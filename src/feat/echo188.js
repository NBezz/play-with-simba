import {echoRoute} from './echo-routes188.js';

const words = {
  title: ['Echo Moves', 'Эхо ходов', 'הד המסעים', 'Écho des coups'],
  watch: ['Watch', 'Смотри', 'לצפות', 'Observe'],
  play: ['Your turn', 'Твой ход', 'תורך', 'À toi'],
  won: ['Perfect echo!', 'Точное эхо!', 'הד מושלם!', 'Écho parfait !'],
  repeat: ['Replay', 'Повтор', 'שוב', 'Revoir'],
  slow: ['Slowly', 'Медленно', 'לאט', 'Au ralenti'],
  next: ['Next level', 'Дальше', 'לשלב הבא', 'Niveau suivant'],
  intro: ['Watch the piece. Remember where it stops.', 'Запомни, где остановится фигура.', 'זוכרים על אילו משבצות הכלי עוצר.', 'Mémorise les arrêts de la pièce.'],
  go: ['Tap the same squares in order.', 'Нажми те же клетки по порядку.', 'עכשיו לוחצים על אותן משבצות לפי הסדר.', 'Touche les mêmes cases dans le même ordre.'],
  retry: ['Try another square. You can replay the moves.', 'Попробуй другую клетку или посмотри повтор.', 'אפשר לנסות משבצת אחרת או לצפות שוב.', 'Essaie une autre case ou revois les coups.'],
  help: ['Follow the golden ring.', 'Нажми клетку с золотым кольцом.', 'לוחצים על המשבצת עם טבעת הזהב.', 'Touche la case au cercle doré.'],
  cleared: ['You repeated every move!', 'Все ходы верны!', 'כל המסעים נכונים!', 'Tous les coups sont justes !']
};
const storageKey = 'simba-arcade';
function read() {
  try {
    const v = JSON.parse(localStorage.getItem(storageKey));
    if (v && typeof v === 'object' && !Array.isArray(v)) return v;
  } catch {}
  return {};
}
const count = n => Number.isSafeInteger(n) && n > 0 && n < 1e9 ? n : 0;
const icon = '<svg viewBox="0 0 64 56" aria-hidden="true" fill="none" stroke-linecap="round">' +
  '<path stroke="#22698f" stroke-width="7" d="M5 33 Q14 11 23 33 T41 33 T59 33"/>' +
  '<g stroke="#7ffced" stroke-width="5"><path d="M5 25v6m9-16v26m9-21v16m9-27v38m9-29v20m9-23v26m9-16v6"/></g>' +
  '<path fill="#ffd476" stroke="#23234c" stroke-width="2" d="M32 12 36 23 46 28 36 33 32 44 28 33 18 28 28 23Z"/>' +
  '<path fill="#fff6d8" d="M32 22 36 28 32 34 28 28Z"/></svg>';

function xy(board, square) {
  return board.xy(square).map(v => v * 10 + 5);
}

// The same piece that is selected in Settings sits above a coloured echo ring.
// Draw only the demonstrated prefix. Future squares are never marked or named.
function trace(board, path) {
  if (path.length < 2) return '';
  const points = path.map(sq => xy(board, sq));
  const line = points.join(' ');
  return '<svg viewBox="0 0 80 80" aria-hidden="true"><g fill="none" stroke-linejoin="round" stroke-linecap="round">' +
    '<polyline stroke="#071c44" stroke-width="1.6" points="' + line + '"/>' +
    '<polyline stroke="currentColor" stroke-width=".76" points="' + line + '"/></g>' +
    points.slice(0,-1).map(([x,y], i) => '<g transform="translate(' + x + ' ' + y + ')">' +
      '<circle fill="#17204b" stroke="currentColor" stroke-width=".48" r="2.25"/>' +
      (i ? '<text text-anchor="middle" fill="white" font-size="3" font-weight="700" y="1.07">' + i + '</text>' :
        '<path fill="#ffdc82" d="M0-1.7 1.55 0 0 1.7 -1.55 0Z"/>') + '</g>').join('') + '</svg>';
}

export class EchoMoves {
  constructor(X) {
    this.X = X;
    this.sub = 'echo';
    this.word = key => X.pick(words[key], X.lang);
    const {app, board, boardHost, h, Chess, head, panel, $, t} = X;
    Object.assign(app.dataset, {phase:'puzzle', level:'echo', arcade:'echo'});
    board.clearMarks(); board.clearArrows();
    board.set({chess:new Chess('8/8/8/8/8/8/8/8 w - - 0 1', {skipValidation:true}),
      orientation:'w', interactive:false, last:null});
    this.labels = new Map([...board.cells].map(([sq, el]) => [sq,el.getAttribute('aria-label') || sq]));
    this.track = h('div', {class:'echo-trace'});
    this.token = h('div', {class:'echo-token'});
    this.surface = h('div', {class:'echo-surface', dir:'ltr', 'aria-hidden':'true'}, this.track, this.token);
    board.root.insertBefore(this.surface, board.layer);
    this.levelTag = h('strong', {class:'echo-level'});
    const badge = h('span', {class:'echo-badge', 'aria-hidden':'true'});
    badge.innerHTML = icon;
    this.stage = h('strong', {class:'echo-stage'});
    this.beats = h('span', {class:'echo-beats', 'aria-hidden':'true'});
    this.tally = h('bdi', {class:'echo-tally', dir:'ltr'});
    this.position = h('bdi', {class:'echo-position', dir:'ltr'});
    head.replaceChildren(h('div', {class:'echo-title'},
      h('h2', {class:'panel-title', text:this.word('title')}), this.levelTag),
      h('div', {class:'echo-strip', role:'status', 'aria-live':'polite', 'aria-atomic':'true'},
        badge, this.stage, this.position, this.beats, this.tally));
    const button = (name, text, action) => h('button', {type:'button', class:'echo-button echo-' + name,
      text, onclick:e => { if (!this.dead) action(e); }});
    this.again = button('replay', this.word('repeat'), e => this.replay(false, e.detail === 0));
    this.slow = button('slow', this.word('slow'), e => this.replay(true, e.detail === 0));
    this.advance = button('next', this.word('next'), e => this.next(e.detail === 0));
    $('#board-controls').replaceChildren(h('div', {class:'echo-actions'}, this.again, this.slow, this.advance));
    this.note = h('div', {class:'echo-note', role:'status', 'aria-live':'polite'});
    panel.replaceChildren(this.note, X.standalone ? null : button('all', t('arcAll'), () => X.setMode('arcade')));
    this.events = new AbortController();
    const listen = (node, event, fn) => node?.addEventListener(event, fn, {signal:this.events.signal});
    listen(boardHost, 'click', e => {
      const sq = board.cellOf(e)?.dataset.square;
      if (sq) this.play(sq, e.detail === 0);
    });
    const doc = globalThis.document, win = globalThis.window;
    const sleep = () => {
      this.hidden = true;
      clearTimeout(this.timer);
    };
    const wake = () => {
      if (!this.hidden || doc?.hidden || this.dead) return;
      this.hidden = false;
      if (this.phase === 'watch') this.replay(this.slowly);
    };
    listen(doc, 'visibilitychange', () => doc.hidden ? sleep() : wake());
    listen(doc, 'pause', sleep);
    listen(doc, 'resume', wake);
    listen(win, 'pagehide', sleep);
    listen(win, 'pageshow', wake);
    this.best = count(read().echo?.best);
    this.open(this.best + 1);
  }
  hash() { return '#arcade-echo'; }
  destroy() {
    if (this.dead) return;
    this.dead = true;
    clearTimeout(this.timer);
    this.events.abort();
    this.surface.remove();
    const {board, app} = this.X;
    for (const [sq, cell] of board.cells) {
      cell.setAttribute('aria-label', this.labels.get(sq));
      delete cell.dataset.echoMark;
    }
    delete app.dataset.level;
    delete app.dataset.arcade;
    delete app.dataset.echo;
    delete app.dataset.echoTone;
  }
  open(level, keyboard) {
    this.level = level;
    this.route = echoRoute(level);
    this.assisted = false;
    this.reward = 0;
    const {app, h, t, pieceSVG, pieceLabel, lang} = this.X;
    const {type, path} = this.route;
    app.dataset.echoTone = ['lagoon','violet','dusk'][(level - 1) % 3];
    this.levelTag.textContent = t('skLevel', {n:level});
    this.name = pieceLabel({type, color:'w'}, lang);
    this.token.innerHTML = pieceSVG('w' + type, 'mini');
    this.dots = path.slice(1).map(() => h('i'));
    this.beats.replaceChildren(...this.dots);
    this.replay(false, keyboard);
  }
  next(keyboard = false) {
    if (!this.dead && this.phase === 'won') this.open(this.level + 1, keyboard);
  }
  replay(slow = false, keyboard = false) {
    if (this.dead) return;
    clearTimeout(this.timer);
    this.phase = 'watch';
    this.slowly = slow;
    this.index = 0;
    this.misses = 0;
    this.reward = 0;
    this.draw('intro', true);
    if (keyboard) this.X.board.focus(this.route.path[0]);
    this.schedule(slow ? 1600 : 1150);
  }
  schedule(ms) {
    this.timer = setTimeout(() => {
      if (this.dead || this.hidden || this.phase !== 'watch') return;
      const doc = globalThis.document;
      if (doc?.hidden) { this.hidden = true; return; }
      // A help dialog or style menu should not cost the player a move.
      if (doc?.querySelector('dialog[open],.tool-pop')) {
        this.covered = true;
        this.schedule(350);
        return;
      }
      if (this.covered) { this.covered = false; this.replay(this.slowly); return; }
      if (this.index === this.dots.length) {
        this.index = 0;
        this.phase = 'play';
        this.draw('go', true);
        return;
      }
      this.index++;
      this.draw('intro');
      this.X.sound.play('move');
      this.schedule(this.slowly ? 1650 : 960);
    }, ms);
  }
  play(sq, keyboard = false) {
    if (this.dead || this.hidden || this.phase !== 'play') return;
    const {path} = this.route;
    if (path[this.index] === sq || !this.X.board.cells.has(sq)) return;
    if (path[this.index+1] !== sq) {
      this.misses++;
      this.assisted = true;
      this.draw(this.misses >= 2 ? 'help' : 'retry', false, sq);
      this.X.sound.play('tap');
      return;
    }
    this.index++;
    this.misses = 0;
    if (this.index === path.length - 1) {
      this.phase = 'won';
      this.win();
      this.draw('cleared');
      this.X.sound.play('win');
      if (keyboard) this.advance.focus();
    } else {
      this.draw('go');
      this.X.sound.play('right');
    }
  }
  win() {
    const data = read(), prev = data.echo || {};
    const fresh = this.level > Math.max(count(prev.best), this.best);
    this.best = Math.max(this.best, count(prev.best), this.level);
    data.echo = {best:this.best, n:Math.max(count(prev.n), this.dots.length), runs:count(prev.runs) + 1};
    try { localStorage.setItem(storageKey, JSON.stringify(data)); } catch { return; }
    if (fresh) {
      this.reward = this.assisted ? 2 : 5;
      this.X.respect.add(this.reward);
    }
  }
  draw(note, reset = false, wrong = '') {
    const {board, app, h, t} = this.X;
    const path = this.route.path.slice(0, this.index + 1), at = path[this.index];
    const [x,y] = board.xy(at), won = this.phase === 'won';
    app.dataset.echo = this.phase;
    this.stage.textContent = this.word(this.phase);
    this.position.textContent = at;
    this.tally.textContent = this.index + '/' + this.dots.length;
    this.dots.forEach((dot, i) => dot.dataset.lit = i < this.index ? 'yes' : 'no');
    this.advance.hidden = !won;
    this.slow.hidden = won;
    this.slow.setAttribute('aria-pressed', String(this.phase === 'watch' && this.slowly));
    this.track.innerHTML = trace(board, path);
    this.token.dataset.reset = String(reset);
    this.token.style.transform = 'translate(' + x*100 + '%, ' + y*100 + '%)';
    if (!wrong) {
      this.wave?.remove();
      this.wave = h('i', {class:'echo-wave'});
      this.wave.style.left = x * 12.5 + '%';
      this.wave.style.top = y * 12.5 + '%';
      this.surface.append(this.wave);
    }
    for (const [sq, el] of board.cells) {
      const hint = this.misses >= 2 && sq === this.route.path[this.index + 1];
      if (hint || sq === wrong) el.dataset.echoMark = hint ? 'hint' : 'miss';
      else delete el.dataset.echoMark;
      const label = sq === at ? sq + ', ' + this.name : hint ? sq + ', ' + this.word('help') : this.labels.get(sq);
      if (el.getAttribute('aria-label') !== label) el.setAttribute('aria-label', label);
    }
    if (won && this.reward) {
      this.note.replaceChildren(h('strong', {text:this.word(note)}),
        h('span', {class:'echo-award'}, h('bdi', {dir:'ltr', text:'+' + this.reward}), ' ', t('respect')));
    } else if (this.note.textContent !== this.word(note)) this.note.textContent = this.word(note);
  }
}
