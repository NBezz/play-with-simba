// Part of the game loaded on demand: the mini games (v179). Three one-minute drills on the main board, on one frame:
// «Зоркий глаз» (find the pieces that hang), «Мат или не мат?» (is this check a checkmate) and «Координаты» (tap the
// named square); «Город на доске» keeps its own part and is only listed here. It imports nothing from the page.
export default X => {
const {$, Chess, app, board, boardHost, confetti, h, head, ic, lang, loadTheme, panel, pieceSVG, respect, setMode, sound, t, uciMove} = X;
const pc = code => { const el = h('span', {class: 'start-icon', 'aria-hidden': 'true'}); el.innerHTML = pieceSVG(code, 'mini'); return el; };
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// time in seconds, and right answers for one, two and three stars
const GAMES = {eye: {time: 60, stars: [4, 8, 12], piece: 'wq', name: 'arcEye', sub: 'arcEyeSub', rules: 'arcEyeRules'},
  mate: {time: 60, stars: [6, 11, 16], piece: 'bk', name: 'arcMate', sub: 'arcMateSub', rules: 'arcMateRules'},
  coord: {time: 30, stars: [8, 15, 22], piece: 'wn', name: 'arcCoord', sub: 'arcCoordSub', rules: 'arcCoordRules'},
  color: {time: 30, stars: [8, 15, 22], piece: 'bb', name: 'arcColor', sub: 'arcColorSub', rules: 'arcColorRules'}};
const isLight = sq => ('abcdefgh'.indexOf(sq[0]) + +sq[1]) % 2 === 0;
const arcStore = {
  get() { try { const a = JSON.parse(localStorage.getItem('simba-arcade') || '{}'); return a && typeof a === 'object' && !Array.isArray(a) ? a : {}; } catch { return {}; } },
  best(g) { const x = this.get()[g]; return x && +x.best > 0 ? {best: +x.best, n: +x.n || 0} : null; },
  // true when it is a new record
  put(g, score, n) { const a = this.get(), was = +a[g]?.best || 0; a[g] = {best: Math.max(was, score), n: Math.max(+a[g]?.n || 0, n), runs: (+a[g]?.runs || 0) + 1}; try { localStorage.setItem('simba-arcade', JSON.stringify(a)); } catch {} return score > was; }
};
const starsOf = (g, n) => GAMES[g].stars.filter(x => n >= x).length;
const starRow = n => h('span', {class: 'arc-stars', 'aria-label': n + '/3'}, ...[0, 1, 2].map(i => h('i', {class: i < n ? 'on' : '', 'aria-hidden': 'true', text: '★'})));
// the pieces that can be taken for free: attacked by the other side, defended by nobody (kings do not count)
function hanging(c) {
  const out = [];
  for (const row of c.board()) for (const p of row) {
    if (!p || p.type === 'k') continue;
    const foe = p.color === 'w' ? 'b' : 'w';
    if (c.attackers(p.square, foe).length && !c.attackers(p.square, p.color).length) out.push(p.square);
  }
  return out;
}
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
  stop() { clearInterval(this.clock); clearTimeout(this.later); this.running = false; }
  card(g, extra) {
    const G = GAMES[g], b = arcStore.best(g);
    return h('button', {type: 'button', class: 'arc-card g-' + g, 'data-arc': g, onclick: () => { this.sub = g; history.pushState(null, '', this.hash()); this.intro(g); }},
      pc(G.piece),
      h('span', {}, h('strong', {text: t(G.name)}), h('small', {text: t(G.sub)}), h('small', {class: 'arc-best'}, starRow(b ? starsOf(g, b.n) : 0), ' ', b ? t('arcBest', {n: b.best}) : t('arcNoBest'))), extra || '');
  }
  hub() {
    this.stop(); this.sub = null; delete app.dataset.level; delete app.dataset.arcade;
    board.clearMarks(); board.clearArrows();
    board.set({chess: new Chess(), orientation: 'w', interactive: false, last: null});
    head.replaceChildren(h('h2', {class: 'panel-title', text: t('miniGames')}), h('p', {class: 'meta', text: t('arcLead')}));
    $('#board-controls').replaceChildren();
    panel.replaceChildren(h('div', {class: 'arc-hub'}, this.card('eye'), this.card('mate'), this.card('coord'), this.card('color'),
      h('button', {type: 'button', class: 'arc-card g-city', 'data-arc': 'city', onclick: () => setMode('city')},
        pc('wr'), h('span', {}, h('strong', {text: t('cityTitle')}), h('small', {text: t('cityStart')})))));
  }
  headFor(g, title, meta) {
    head.replaceChildren(h('p', {class: 'kicker', text: t('arcKicker', {name: t(GAMES[g].name)})}), h('h2', {class: 'panel-title question arc-ask', 'aria-live': 'polite'}, title), meta || '');
  }
  intro(g) {
    this.stop(); const G = GAMES[g], b = arcStore.best(g);
    app.dataset.level = g; delete app.dataset.arcade;
    board.clearMarks(); board.clearArrows();
    this.unshow();
    board.set({chess: g === 'coord' || g === 'color' ? new Chess('4k3/8/8/8/8/8/8/4K3 w - - 0 1') : new Chess(), orientation: g === 'coord' ? this.side : 'w', interactive: false, last: null});
    this.headFor(g, t(G.sub), h('p', {class: 'meta'}, starRow(b ? starsOf(g, b.n) : 0), ' ', b ? t('arcBest', {n: b.best}) : t('arcNoBest')));
    const sides = g === 'coord' ? h('div', {class: 'arc-sides', role: 'group'}, ...['w', 'b'].map(s => h('button', {type: 'button', class: 'chip', 'aria-pressed': String(this.side === s),
      onclick: e => { this.side = s; for (const x of e.currentTarget.parentElement.children) x.setAttribute('aria-pressed', String(x === e.currentTarget)); board.set({orientation: s}); }, text: t(s === 'w' ? 'arcAsWhite' : 'arcAsBlack')}))) : '';
    $('#board-controls').replaceChildren(h('button', {type: 'button', class: 'ctl strong arc-go', onclick: () => this.start(g)}, ic('next'), t('arcStart')));
    panel.replaceChildren(h('section', {class: 'arc-intro'}, h('p', {class: 'arc-rules', text: t(G.rules)}), sides,
      h('p', {class: 'fine', text: t('arcTime', {n: G.time}) + ' · ★ ' + G.stars.join(' · ★ ')}),
      h('button', {type: 'button', class: 'ctl', onclick: () => { history.pushState(null, '', '#arcade'); this.hub(); }}, ic('retry'), t('arcAll'))));
  }
  async start(g) {
    this.stop(); const G = GAMES[g];
    this.g = g; this.score = 0; this.right = 0; this.combo = 0; this.left = G.time * 1000; this.locked = true;
    this.headFor(g, t('arcLoading'));
    $('#board-controls').replaceChildren();
    if ((g === 'eye' || g === 'mate') && !this.pool?.[g]) {
      try { const lists = await Promise.all((g === 'eye' ? ['hangingPiece', 'fork', 'capturingDefender'] : ['mateIn1', 'backRankMate']).map(loadTheme)); (this.pool ||= {})[g] = lists.flat(); } catch {}
      if (X.controller !== this) return;
      if (!this.pool?.[g]?.length) return this.intro(g);
    }
    this.bar = h('i'); this.scoreEl = h('b', {class: 'arc-score'}); this.comboEl = h('span', {class: 'arc-combo'}); this.timeEl = h('span', {class: 'arc-time'});
    this.hud = h('div', {class: 'arc-hud'}, h('div', {class: 'arc-bar', 'aria-hidden': 'true'}, this.bar), h('p', {class: 'arc-line'}, this.timeEl, this.scoreEl, this.comboEl));
    panel.replaceChildren(this.note = h('p', {class: 'arc-note', 'aria-live': 'polite'}));
    app.dataset.arcade = 'run';
    this.running = true; this.locked = false; this.paint();
    let last = performance.now();
    this.clock = setInterval(() => { const now = performance.now(); if (!this.paused) this.left -= now - last; last = now; if (this.left <= 0) return this.end(); this.paint(); }, 100);
    this.next();
  }
  paint() {
    const G = GAMES[this.g];
    this.bar.style.width = Math.max(0, 100 * this.left / (G.time * 1000)) + '%';
    this.bar.classList.toggle('low', this.left < 10000);
    this.timeEl.textContent = t('arcTime', {n: Math.max(0, Math.ceil(this.left / 1000))});
    this.scoreEl.textContent = t('arcScore', {n: this.score});
    this.comboEl.textContent = this.combo >= 2 ? t('arcCombo', {n: this.combo}) : '';
  }
  good(sq) {
    this.combo++; this.right++; const gain = 10 * Math.min(this.combo, 5); this.score += gain;
    sound.play('right'); if (sq) { board.burst(sq, 'promo'); board.stamp('+' + gain, sq); }
    if (!reduced()) { this.scoreEl.classList.remove('pop'); void this.scoreEl.offsetWidth; this.scoreEl.classList.add('pop'); }
    this.paint();
  }
  bad(cost = 2000) {
    this.combo = 0; this.left -= cost; sound.play('wrong');
    if (!reduced()) { boardHost.classList.remove('arc-shake'); void boardHost.offsetWidth; boardHost.classList.add('arc-shake'); }
    this.paint();
  }
  after(ms, fn) { this.later = setTimeout(() => { if (X.controller === this && this.running) fn(); }, ms); }
  next() {
    if (!this.running) return;
    board.clearMarks(); board.clearArrows(); this.note.textContent = ''; this.locked = false;
    this.unshow();
    if (this.g === 'coord') return this.nextCoord();
    if (this.g === 'color') return this.nextColor();
    if (this.g === 'eye') return this.nextEye();
    return this.nextMate();
  }
  // ---- «Координаты»
  nextCoord() {
    let sq; do { sq = 'abcdefgh'[Math.floor(Math.random() * 8)] + (1 + Math.floor(Math.random() * 8)); } while (sq === this.want);
    this.want = sq;
    this.headFor('coord', h('span', {}, t('arcCoordAsk', {sq: ''}).replace(/\s*[?？]?\s*$/, ' '), h('b', {class: 'arc-sq', dir: 'ltr', text: sq}), '?'), this.hud);
  }
  // ---- «Цвет клетки»: the board is one colour; is the named square light or dark? The square shows itself after the answer
  nextColor() {
    let sq; do { sq = 'abcdefgh'[Math.floor(Math.random() * 8)] + (1 + Math.floor(Math.random() * 8)); } while (sq === this.want);
    this.want = sq;
    this.headFor('color', h('span', {}, t('arcColorAsk', {sq: ''}).replace(/\s*[?？]?\s*$/, ' '), h('b', {class: 'arc-sq', dir: 'ltr', text: sq}), '?'), this.hud);
    const say = v => { if (!this.running || this.locked) return; this.answerColor(v); };
    $('#board-controls').replaceChildren(h('button', {type: 'button', class: 'ctl arc-yes arc-light', onclick: () => say(true)}, t('arcLight')), h('button', {type: 'button', class: 'ctl arc-no arc-dark', onclick: () => say(false)}, t('arcDark')));
  }
  answerColor(v) {
    const sq = this.want, light = isLight(sq), cell = boardHost.querySelector(`.square[data-square="${sq}"]`);
    if (cell) cell.dataset.arcShow = '1';
    if (v === light) { this.good(sq); this.locked = true; return this.after(reduced() ? 200 : 420, () => this.next()); }
    this.locked = true; this.paused = true; this.bad(0);
    this.note.textContent = t(light ? 'arcWasLight' : 'arcWasDark', {sq});
    this.later = setTimeout(() => { this.paused = false; if (X.controller === this && this.running) this.next(); }, 1200);
  }
  // ---- «Зоркий глаз»: positions with one to three hanging pieces, few pieces first
  nextEye() {
    const pool = this.pool.eye, cap = 16 + 2 * this.right; let pick = null, loose = null;
    for (let k = 0; k < 60; k++) {
      const p = pool[Math.floor(Math.random() * pool.length)]; let c;
      try { c = new Chess(p[1]); c.move(uciMove(p[2].split(' ')[0])); } catch { continue; }
      const hang = hanging(c); if (!hang.length || hang.length > 3) continue;
      // Exclude ambiguous positions. A pinned attacker or a check may make
      // a geometrically attacked enemy piece impossible to take this turn.
      const enemy = hang.filter(sq => c.get(sq).color !== c.turn());
      if (enemy.length) {
        const legal = new Set(c.moves({verbose: true}).map(m => m.to));
        if (enemy.some(sq => !legal.has(sq))) continue;
      }
      const pieces = c.board().flat().filter(Boolean).length;
      if (!loose) loose = [c, hang];
      if (pieces <= cap && p[0] !== this.lastId) { pick = [c, hang]; this.lastId = p[0]; break; }
    }
    pick ||= loose; if (!pick) return this.end();
    this.chess = pick[0]; this.targets = new Set(pick[1]); this.found = new Set();
    board.set({chess: this.chess, orientation: this.chess.turn(), interactive: false, last: null});
    this.eyeHead();
  }
  eyeHead() { this.headFor('eye', t('arcEyeAsk'), this.hud); this.note.textContent = t('arcEyeFound', {n: this.found.size, total: this.targets.size}); }
  // ---- «Мат или не мат?»: a check from a real game's position; half of them are mate
  nextMate() {
    const pool = this.pool.mate; let c, m, isMate;
    for (let k = 0; k < 40; k++) {
      const p = pool[Math.floor(Math.random() * pool.length)];
      try { c = new Chess(p[1]); c.move(uciMove(p[2].split(' ')[0])); } catch { continue; }
      const all = c.moves({verbose: true}), mates = all.filter(x => x.san.endsWith('#')), checks = all.filter(x => x.san.endsWith('+'));
      if (!mates.length || p[0] === this.lastId) continue;
      isMate = Math.random() < .5 || !checks.length;
      const from = isMate ? mates : checks; m = from[Math.floor(Math.random() * from.length)]; this.lastId = p[0]; break;
    }
    if (!m) return this.end();
    const mover = c.turn(); c.move(m);
    this.chess = c; this.isMate = isMate;
    board.set({chess: c, orientation: mover, interactive: false, last: {from: m.from, to: m.to}});
    this.headFor('mate', t('arcMate'), this.hud);
    const say = v => { if (!this.running || this.locked) return; this.answerMate(v); };
    $('#board-controls').replaceChildren(h('button', {type: 'button', class: 'ctl strong arc-yes', onclick: () => say(true)}, t('arcMateYes')), h('button', {type: 'button', class: 'ctl arc-no', onclick: () => say(false)}, t('arcMateNo')));
  }
  answerMate(v) {
    const c = this.chess, ksq = c.board().flat().find(p => p && p.type === 'k' && p.color === c.turn())?.square;
    if (v === this.isMate) { this.locked = true; this.good(ksq); return this.after(reduced() ? 250 : 550, () => this.next()); }
    // wrong: show why, with the clock stopped while Simba explains
    this.locked = true; this.paused = true; this.bad(0);
    if (this.isMate) { this.note.textContent = t('arcMateWasYes'); if (ksq) board.mark(ksq, 'defend'); }
    else { this.note.textContent = t('arcMateWasNo'); const out = c.moves({verbose: true})[0]; if (out) { board.arrow(out.from, out.to); board.mark(out.to, 'escape'); } }
    this.later = setTimeout(() => { this.paused = false; if (X.controller === this && this.running) this.next(); }, 1700);
  }
  onSquare(sq) {
    if (this.g === 'coord') {
      if (sq === this.want) { this.good(sq); this.next(); }
      else { this.bad(); board.mark(sq, 'defend'); this.after(350, () => board.mark(sq, null)); }
      return;
    }
    if (this.g !== 'eye' || this.found.has(sq)) return;
    if (this.targets.has(sq)) {
      this.found.add(sq); board.mark(sq, 'escape');
      if (this.found.size === this.targets.size) { this.good(sq); this.locked = true; this.after(reduced() ? 250 : 600, () => this.next()); }
      else { sound.play('tap'); board.burst(sq, 'castle'); this.eyeHead(); }
      return;
    }
    this.bad(); board.mark(sq, 'defend'); this.after(400, () => board.mark(sq, null));
  }
  end() {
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
return {ArcadeController, $arcade: true};
};
