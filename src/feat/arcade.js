// Timed drills share one board. City uses a separate controller.
import {squareDeck, positionDeck, mateDeck, isLight, hangingTargets} from './arcade-drills.js';
import {StarKnight} from './star-knight.js';
export default X => {
const {$, Chess, app, board, boardHost, confetti, h, head, ic, lang, loadTheme, panel, arcadeArt, respect, setMode, sound, t, uciMove} = X;
const pc = code => { const el = h('span', {class: 'start-icon', 'aria-hidden': 'true'}); el.innerHTML = arcadeArt(code); return el; };
const lite = () => !!globalThis.document?.documentElement?.dataset?.lite;
const reduced = () => lite() || matchMedia('(prefers-reduced-motion: reduce)').matches;
// time in seconds, and right answers for one, two and three stars
const GAMES = {eye: {time: 60, stars: [4, 8, 12], piece: 'wq', name: 'arcEye', sub: 'arcEyeSub', rules: 'arcEyeRules'},
  mate: {time: 60, stars: [6, 11, 16], piece: 'bk', name: 'arcMate', sub: 'arcMateSub', rules: 'arcMateRules'},
  coord: {time: 30, stars: [8, 15, 22], piece: 'wn', name: 'arcCoord', sub: 'arcCoordSub', rules: 'arcCoordRules'},
  color: {time: 30, stars: [8, 15, 22], piece: 'bb', name: 'arcColor', sub: 'arcColorSub', rules: 'arcColorRules'}};
const arcStore = {
  get() { try { const a = JSON.parse(localStorage.getItem('simba-arcade') || '{}'); return a && typeof a === 'object' && !Array.isArray(a) ? a : {}; } catch { return {}; } },
  best(g) { const x = this.get()[g]; return x && +x.best > 0 ? {best: +x.best, n: +x.n || 0} : null; },
  // true when it is a new record
  put(g, score, n) { const a = this.get(), was = +a[g]?.best || 0; a[g] = {best: Math.max(was, score), n: Math.max(+a[g]?.n || 0, n), runs: (+a[g]?.runs || 0) + 1}; try { localStorage.setItem('simba-arcade', JSON.stringify(a)); } catch {} return score > was; }
};
const starsOf = (g, n) => GAMES[g].stars.filter(x => n >= x).length;
const starRow = n => h('span', {class: 'arc-stars', 'aria-label': n + '/3'}, ...[0, 1, 2].map(i => h('i', {class: i < n ? 'on' : '', 'aria-hidden': 'true', text: '★'})));
class ArcadeController {
  constructor(sub) {
    this.sub = GAMES[sub] ? sub : null; this.side = 'w';
    app.dataset.phase = 'puzzle';
    $('#board-controls').replaceChildren();
    this.tap = e => { if (!this.running || this.locked) return; const cell = board.cellOf(e); if (cell?.dataset.square) this.onSquare(cell.dataset.square); };
    boardHost.addEventListener('click', this.tap);
    this.sub ? this.intro(this.sub) : this.hub();
  }
  hash() { return this.sub ? '#arcade-' + this.sub : '#arcade'; }
  destroy() { this.stop(); this.unshow(); boardHost.removeEventListener('click', this.tap); board.clearMarks(); board.clearArrows(); delete app.dataset.level; delete app.dataset.arcade; }
  unshow() { for (const c of boardHost.querySelectorAll('[data-arc-show]')) delete c.dataset.arcShow; }
  stop() {
    this.running = false; this.runId = (this.runId || 0) + 1;
    clearInterval(this.clock);
    this.events?.abort();
    this.events = null; this.paused = false; this.wait = null;
    this.lastTap = null; board.clearCue?.(); this.clearFeedback();
  }
  clearFeedback() {
    for (const id of this.markTimers?.values() || []) clearTimeout(id);
    this.markTimers?.clear();
    boardHost.classList.remove('arc-shake');
    this.scoreEl?.classList.remove('pop');
    if (board.marks?.size) board.clearMarks();
  }
  // A single source of elapsed time for both the displayed clock and the exact tap deadline.
  // The next puzzle and its feedback countdown also wait while the app is hidden.
  startClock() {
    const doc = globalThis.document;
    this.events = new AbortController();
    const opts = {signal: this.events.signal};
    this.away = false; this.paused = false; this.lastAt = performance.now();
    const hide = () => { this.away = true; this.clockVis(); };
    const show = () => { this.away = false; this.clockVis(); };
    doc?.addEventListener('visibilitychange', () => this.clockVis(), opts);
    doc?.addEventListener('pause', hide, opts);
    doc?.addEventListener('resume', show, opts);
    globalThis.window?.addEventListener('pagehide', hide, opts);
    globalThis.window?.addEventListener('pageshow', show, opts);
    this.clockVis();
    this.clock = setInterval(() => {
      if (X.controller !== this) return this.stop();
      if (this.clockVis()) this.paint();
    }, 100);
  }
  clockVis() {
    if (!this.running) return false;
    const now = performance.now(), dt = Math.max(0, now - this.lastAt);
    this.lastAt = now;
    if (!this.paused) {
      if (this.wait != null) this.wait -= dt;
      else this.left -= dt;
    }
    const doc = globalThis.document;
    this.paused = !!(this.away || doc?.hidden || doc?.querySelector?.('dialog[open]'));
    if (this.paused) return false;
    if (this.left <= 0) { this.end(); return false; }
    if (this.wait != null && this.wait <= 0) this.next();
    return this.running;
  }
  inputReady() { return this.running && !this.locked && this.clockVis(); }
  waitNext(ms) { this.locked = true; this.wait = ms; this.lastAt = performance.now(); }
  miss(sq) {
    this.bad();
    if (this.left <= 0) return this.end();
    board.mark(sq, 'defend');
    this.markTimers ||= new Map();
    clearTimeout(this.markTimers.get(sq));
    this.markTimers.set(sq, setTimeout(() => {
      this.markTimers.delete(sq);
      if (X.controller === this && this.running) board.mark(sq, null);
    }, 350));
  }
  card(g, extra) {
    const G = GAMES[g], b = arcStore.best(g);
    return h('button', {type: 'button', class: 'arc-card g-' + g, 'data-arc': g, onclick: () => { this.sub = g; history.pushState(null, '', this.hash()); this.intro(g); }},
      pc(g),
      h('span', {}, h('strong', {text: t(G.name)}), h('small', {text: t(G.sub)}), h('small', {class: 'arc-best'}, starRow(b ? starsOf(g, b.n) : 0), ' ', b ? t('arcBest', {n: b.best}) : t('arcNoBest'))), extra || '');
  }
  hub() {
    this.stop(); this.sub = null; delete app.dataset.level; delete app.dataset.arcade;
    board.clearMarks(); board.clearArrows();
    board.set({chess: new Chess(), orientation: 'w', interactive: false, last: null});
    head.replaceChildren(h('h2', {class: 'panel-title', text: t('miniGames')}), h('p', {class: 'meta', text: t('arcLead')}));
    $('#board-controls').replaceChildren();
    panel.replaceChildren(h('div', {class: 'arc-hub'},
      h('button', {type: 'button', class: 'arc-card g-stars', 'data-arc': 'stars', onclick: () => setMode('arcade', {puzzle: 'stars'})},
        pc('stars'), h('span', {}, h('strong', {text: t('skTitle')}), h('small', {text: t('skSub')}))),
      h('button', {type: 'button', class: 'arc-card g-city', 'data-arc': 'city', onclick: () => setMode('city')},
        pc('city'), h('span', {}, h('strong', {text: t('cityTitle')}), h('small', {text: t('cityStart')}))),
      this.card('eye'), this.card('mate'), this.card('coord'), this.card('color')));
  }
  headFor(g, title, meta) {
    head.replaceChildren(h('p', {class: 'kicker', text: t('arcKicker', {name: t(GAMES[g].name)})}), h('h2', {class: 'panel-title question arc-ask', 'aria-live': 'polite'}, title), meta || '');
  }
  intro(g) {
    this.stop(); const G = GAMES[g], b = arcStore.best(g);
    app.dataset.level = g; delete app.dataset.arcade;
    board.clearMarks(); board.clearArrows();
    this.unshow();
    board.set({chess: g === 'coord' || g === 'color' ? new Chess('8/8/8/8/8/8/8/8 w - - 0 1', {skipValidation: true}) : new Chess(), orientation: g === 'coord' ? this.side : 'w', interactive: false, last: null});
    this.headFor(g, t(G.sub), h('p', {class: 'meta'}, starRow(b ? starsOf(g, b.n) : 0), ' ', b ? t('arcBest', {n: b.best}) : t('arcNoBest')));
    const sides = g === 'coord' ? h('div', {class: 'arc-sides', role: 'group'}, ...['w', 'b'].map(s => h('button', {type: 'button', class: 'chip', 'aria-pressed': String(this.side === s),
      onclick: e => { this.side = s; for (const x of e.currentTarget.parentElement.children) x.setAttribute('aria-pressed', String(x === e.currentTarget)); board.set({orientation: s}); }, text: t(s === 'w' ? 'arcAsWhite' : 'arcAsBlack')}))) : '';
    $('#board-controls').replaceChildren(h('button', {type: 'button', class: 'ctl strong arc-go', onclick: () => this.start(g)}, ic('next'), t('arcStart')));
    panel.replaceChildren(h('section', {class: 'arc-intro'}, h('p', {class: 'arc-rules', text: t(G.rules)}), sides,
      h('p', {class: 'fine', text: t('arcTime', {n: G.time}) + ' · ★ ' + G.stars.join(' · ★ ')}),
      h('button', {type: 'button', class: 'ctl', onclick: () => { history.pushState(null, '', '#arcade'); this.hub(); }}, ic('retry'), t('arcAll'))));
  }
  async start(g) {
    this.stop(); const G = GAMES[g], runId = this.runId;
    this.g = g; this.score = 0; this.right = 0; this.combo = 0; this.left = G.time * 1000; this.locked = true;
    this.headFor(g, t('arcLoading'));
    $('#board-controls').replaceChildren();
    if ((g === 'eye' || g === 'mate') && !this.pool?.[g]) {
      try { const lists = await Promise.all((g === 'eye' ? ['hangingPiece', 'fork', 'capturingDefender'] : ['mateIn1', 'backRankMate']).map(loadTheme)); (this.pool ||= {})[g] = lists.flat(); } catch {}
      if (X.controller !== this || this.runId !== runId) return;
      if (!this.pool?.[g]?.length) return this.intro(g);
    }
    this.squares ||= {};
    if (g === 'coord' || g === 'color') this.squares[g] ||= squareDeck();
    if (g === 'mate') this.mateAnswer = mateDeck();
    this.bar = h('i'); this.scoreEl = h('b', {class: 'arc-score'}); this.comboEl = h('span', {class: 'arc-combo'}); this.timeEl = h('span', {class: 'arc-time'});
    this.hud = h('div', {class: 'arc-hud'}, h('div', {class: 'arc-bar', 'aria-hidden': 'true'}, this.bar), h('p', {class: 'arc-line'}, this.timeEl, this.scoreEl, this.comboEl));
    panel.replaceChildren(this.note = h('p', {class: 'arc-note', 'aria-live': 'polite'}));
    app.dataset.arcade = 'run';
    this.shownTime = this.shownScore = this.shownCombo = null;
    this.running = true; this.locked = false; this.paint();
    this.next();
    if (this.running) this.startClock();
  }
  paint() {
    const G = GAMES[this.g];
    this.bar.style.width = Math.max(0, 100 * this.left / (G.time * 1000)) + '%';
    this.bar.classList.toggle('low', this.left < 10000);
    const seconds = Math.max(0, Math.ceil(this.left / 1000));
    if (seconds !== this.shownTime) { this.shownTime = seconds; this.timeEl.textContent = t('arcTime', {n: seconds}); }
    if (this.score !== this.shownScore) { this.shownScore = this.score; this.scoreEl.textContent = t('arcScore', {n: this.score}); }
    if (this.combo !== this.shownCombo) { this.shownCombo = this.combo; this.comboEl.textContent = this.combo >= 2 ? t('arcCombo', {n: this.combo}) : ''; }
  }
  good(sq) {
    this.combo++; this.right++; const gain = 10 * Math.min(this.combo, 5); this.score += gain;
    sound.play('right'); if (sq && !lite()) board.burst(sq, 'reward');
    if (!reduced()) this.scoreEl.classList.add('pop');
    this.paint();
  }
  bad(cost = 2000) {
    this.combo = 0; this.left -= cost; sound.play('wrong');
    if (!reduced()) boardHost.classList.add('arc-shake');
    this.paint();
  }
  next() {
    if (!this.running) return;
    this.clearFeedback(); board.clearArrows(); this.note.textContent = ''; this.locked = false; this.wait = null;
    this.unshow();
    if (this.g === 'coord') this.nextCoord();
    else if (this.g === 'color') this.nextColor();
    else if (this.g === 'eye') this.nextEye();
    else this.nextMate();
    this.lastAt = performance.now();
  }
  // ---- «Координаты»
  nextCoord() {
    const sq = this.want = this.squares[this.g]();
    this.headFor('coord', h('span', {}, t('arcCoordAsk', {sq: ''}).replace(/\s*[?？]?\s*$/, ' '), h('b', {class: 'arc-sq', dir: 'ltr', text: sq}), '?'), this.hud);
  }
  // ---- «Цвет клетки»: the board is one colour; is the named square light or dark? The square shows itself after the answer
  nextColor() {
    const sq = this.want = this.squares[this.g]();
    this.headFor('color', h('span', {}, t('arcColorAsk', {sq: ''}).replace(/\s*[?？]?\s*$/, ' '), h('b', {class: 'arc-sq', dir: 'ltr', text: sq}), '?'), this.hud);
    const say = v => { if (this.want === sq && this.inputReady()) this.answerColor(v); };
    $('#board-controls').replaceChildren(h('button', {type: 'button', class: 'ctl arc-yes arc-light', onclick: () => say(true)}, t('arcLight')), h('button', {type: 'button', class: 'ctl arc-no arc-dark', onclick: () => say(false)}, t('arcDark')));
  }
  answerColor(v) {
    const sq = this.want, light = isLight(sq), cell = boardHost.querySelector(`.square[data-square="${sq}"]`);
    if (cell) cell.dataset.arcShow = '1';
    if (v === light) { this.good(sq); return this.waitNext(300); }
    this.bad(0);
    this.note.textContent = t(light ? 'arcWasLight' : 'arcWasDark', {sq});
    this.waitNext(1200);
  }
  // ---- «Зоркий глаз»: positions with one to three hanging pieces, few pieces first
  nextEye() {
    const deck = this.eyeDeck ||= positionDeck(this.pool.eye, true);
    let pick = null;
    for (let k = 0; k < Math.min(deck.size, 60); k++) {
      const p = deck.draw();
      let c;
      try { c = new Chess(p[1]); c.move(uciMove(p[2].split(' ')[0])); } catch { continue; }
      const hang = hangingTargets(c, Chess);
      if (!hang.length) continue;
      pick = [c, hang];
      break;
    }
    if (!pick) return this.end();
    this.chess = pick[0]; this.targets = new Set(pick[1]); this.found = new Set();
    board.set({chess: this.chess, orientation: this.chess.turn(), interactive: false, last: null});
    this.eyeHead();
  }
  eyeHead() { this.headFor('eye', t('arcEyeAsk'), this.hud); this.note.textContent = t('arcEyeFound', {n: this.found.size, total: this.targets.size}); }
  // ---- «Мат или не мат?»: a check from a real game's position; half of them are mate
  nextMate() {
    const deck = this.matePositions ||= positionDeck(this.pool.mate);
    const wantMate = this.mateAnswer();
    let chosen = null;
    for (let k = 0; k < Math.min(deck.size, 40); k++) {
      const p = deck.draw();
      let c;
      try { c = new Chess(p[1]); c.move(uciMove(p[2].split(' ')[0])); } catch { continue; }
      const all = c.moves({verbose: true}).filter(m => /[+#]$/.test(m.san));
      if (!all.length) continue;
      const matching = all.filter(m => m.san.endsWith('#') === wantMate);
      if (!matching.length && chosen) continue;
      const options = matching.length ? matching : all;
      chosen = [c, options[Math.floor(Math.random() * options.length)]];
      if (matching.length) break;
    }
    if (!chosen) return this.end();
    const [c, m] = chosen, mover = c.turn();
    c.move(m);
    this.chess = c; this.isMate = c.isCheckmate();
    board.set({chess: c, orientation: mover, interactive: false, last: {from: m.from, to: m.to}});
    this.headFor('mate', t('arcMate'), this.hud);
    const say = v => { if (this.chess === c && this.inputReady()) this.answerMate(v); };
    $('#board-controls').replaceChildren(h('button', {type: 'button', class: 'ctl strong arc-yes', onclick: () => say(true)}, t('arcMateYes')), h('button', {type: 'button', class: 'ctl arc-no', onclick: () => say(false)}, t('arcMateNo')));
  }
  answerMate(v) {
    const c = this.chess, ksq = c.board().flat().find(p => p && p.type === 'k' && p.color === c.turn())?.square;
    if (v === this.isMate) { this.good(ksq); return this.waitNext(300); }
    // wrong: show why, with the clock stopped while Simba explains
    this.bad(0);
    if (this.isMate) { this.note.textContent = t('arcMateWasYes'); if (ksq) board.mark(ksq, 'defend'); }
    else { this.note.textContent = t('arcMateWasNo'); const out = c.moves({verbose: true})[0]; if (out) { board.arrow(out.from, out.to); board.mark(out.to, 'escape'); } }
    this.waitNext(1700);
  }
  onSquare(sq) {
    if (!this.inputReady()) return;
    if (this.g === 'coord') {
      // A double tap on the preceding answer must not cost time on the new square.
      if (this.lastTap?.sq === sq && this.lastAt - this.lastTap.at < 140) return;
      this.lastTap = {sq, at: this.lastAt};
      if (sq === this.want) { this.good(sq); this.next(); }
      else this.miss(sq);
      return;
    }
    if (this.g !== 'eye' || this.found.has(sq)) return;
    if (this.targets.has(sq)) {
      this.found.add(sq); board.mark(sq, 'escape');
      if (this.found.size === this.targets.size) { this.good(sq); this.waitNext(300); }
      else { sound.play('tap'); if (!lite()) board.burst(sq, 'hit'); this.eyeHead(); }
      return;
    }
    this.miss(sq);
  }
  end() {
    if (!this.running) return;
    const g = this.g, G = GAMES[g]; this.stop(); this.unshow(); this.paused = false; delete app.dataset.arcade;
    board.clearArrows();
    const record = this.score > 0 && arcStore.put(g, this.score, this.right), stars = starsOf(g, this.right), need = G.stars.find(x => this.right < x);
    const gain = Math.min(40, this.right * 2); if (gain) respect.add(gain);
    sound.play(stars ? 'win' : 'draw');
    this.headFor(g, t('arcOver'));
    $('#board-controls').replaceChildren(h('button', {type: 'button', class: 'ctl strong arc-go', onclick: () => this.start(g)}, ic('retry'), t('arcAgain')),
      h('button', {type: 'button', class: 'ctl', onclick: () => { history.pushState(null, '', '#arcade'); this.hub(); }}, t('arcAll')));
    const box = h('section', {class: 'arc-result' + (record ? ' record' : '')}, h('p', {class: 'arc-big'}, starRow(stars)),
      record ? h('p', {class: 'arc-record', text: t('arcNewBest')}) : '',
      h('p', {class: 'arc-sum', text: t('arcResult', {n: this.right, score: this.score})}),
      h('p', {class: 'fine', text: (arcStore.best(g) ? t('arcBest', {n: arcStore.best(g).best}) : t('arcNoBest')) + (need ? ' · ' + t('arcNextStar', {n: need - this.right}) : '')}));
    panel.replaceChildren(box);
    if (record && !reduced()) confetti(box);
  }
}
return {ArcadeController, StarKnight, $arcade: true};
};
