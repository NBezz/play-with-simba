// Part of the game loaded on demand: games (see PARTS in app.js). It imports nothing from the page:
// everything shared comes in through X, and what the page needs back is returned at the end.
export default X => {
const {$, Chess, LANG_I, STAGE_KEY, app, board, h, head, ic, loadArchive, loadEco, openingInfo, panel, pname, respect, setModeNow, site, sound, surname, t} = X;
class GamesController {
  constructor(open) {
    this.token = 0; this.filter = 'all';
    app.dataset.phase = 'games';
    board.set({chess: new Chess(), orientation: 'w', interactive: false, last: null});
    head.replaceChildren(h('h2', {class: 'panel-title', text: t('gamesTitle')}), h('p', {class: 'status', text: t('loading')}));
    panel.replaceChildren(); $('#board-controls').replaceChildren();
    Promise.all([loadArchive(), loadEco()]).then(([games]) => {
      if (X.controller !== this) return;
      this.games = games;
      const g = open && games.find(x => x.id === open.id);
      g ? this.open(g, open.ply || 0) : this.list();
    }).catch(() => { if (X.controller === this) head.replaceChildren(h('h2', {class: 'panel-title', text: t('gamesTitle')}), h('p', {class: 'status', text: t('gamesFailed')})); });
  }
  destroy() { this.stopAuto(); board.clearArrows(); board.clearMarks(); }
  // the opening of a tournament game, found once from its first moves
  opening(g) {
    if (g._op !== undefined) return g._op;
    const c = new Chess(), uci = [];
    for (const san of g.m.split(' ').slice(0, 30)) { let m; try { m = c.move(san); } catch { break; } uci.push(m.from + m.to + (m.promotion || '')); }
    return (g._op = openingInfo(uci));
  }
  stageLabel(g) { return t(STAGE_KEY[g.s]) + (g.s === 'league' && g.n ? ' · ' + t('round', {n: g.n}) : ''); }
  list() {
    this.stopAuto(); this.g = null; app.dataset.phase = 'games';
    history.replaceState(null, '', '#games');
    board.clearArrows(); board.set({chess: new Chess(), orientation: 'w', interactive: false, last: null});
    const filters = ['all', 'final', 'semifinal', 'bronze', 'league'];
    const ul = h('ul', {class: 'game-list'});
    const fill = () => ul.replaceChildren(...this.games.filter(g => this.filter === 'all' || g.s === this.filter).map(g => h('li', {},
      h('button', {type: 'button', class: 'game-row', onclick: () => this.open(g, 0)},
        h('span', {class: 'gr-players'}, h('span', {class: 'side w', 'aria-hidden': 'true'}), pname(g.w), ' — ', h('span', {class: 'side b', 'aria-hidden': 'true'}), pname(g.b)),
        h('span', {class: 'gr-meta'}, h('b', {class: 'gr-result', dir: 'ltr', text: g.r.replace('1/2-1/2', '½–½').replace('-', '–')}), ' · ' + this.stageLabel(g) + (g.notes.length ? ' · ' : ''),
          g.notes.length ? h('span', {class: 'gr-notes', text: t('notesN', {n: g.notes.length})}) : ''),
        this.opening(g) ? h('span', {class: 'gr-opening'}, ic('book'), h('span', {text: this.opening(g).name}), this.opening(g).eco ? h('small', {dir: 'ltr', text: this.opening(g).eco}) : '') : ''))));
    const chips = h('div', {class: 'game-filters', role: 'group', 'aria-label': t('gamesFilter')}, ...filters.map(f => h('button', {type: 'button', class: 'chip', 'aria-pressed': String(this.filter === f), onclick: e => {
      this.filter = f; for (const b of e.currentTarget.parentElement.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); fill();
    }, text: f === 'all' ? t('gamesAll') : t(STAGE_KEY[f])})));
    fill();
    head.replaceChildren(h('h2', {class: 'panel-title', text: t('gamesTitle')}), h('p', {class: 'meta', text: t('gamesLead')}));
    panel.replaceChildren(chips, ul);
    $('#board-controls').replaceChildren();
  }
  open(g, ply) {
    this.stopAuto(); this.g = g; this.sans = g.m.split(' '); this.guess = this.guess ?? false; this.waiting = false;
    this.notes = new Map(g.notes.map(n => [n.ply, n]));
    this.chess = new Chess(); this.ply = 0;
    app.dataset.phase = 'games-open';
    board.set({chess: this.chess, orientation: 'w', interactive: false, last: null});
    this.moveList = h('ol', {class: 'move-list game-moves', dir: 'ltr'});
    this.sans.forEach((san, i) => this.moveList.append(h('li', {}, h('button', {type: 'button', class: 'mv', 'data-ply': i + 1, onclick: () => this.go(i + 1)}, (i % 2 ? '' : (i / 2 + 1) + '. ') + san))));
    this.noteBox = h('div', {class: 'game-note', 'aria-live': 'polite'});
    this.pos = h('p', {class: 'status'});
    const link = h('a', {href: site('game-analysis/jerusalem-masters-2026/' + g.id), target: '_blank', rel: 'noopener', text: t('gameOnSite')});
    head.replaceChildren(
      h('p', {class: 'kicker'}, h('button', {type: 'button', class: 'pos-nav back', 'aria-label': t('gamesBack'), onclick: () => this.list()}, ic('chevronPrev')), h('span', {text: ' Jerusalem Masters 2026 · ' + this.stageLabel(g)})),
      h('p', {class: 'players'}, h('span', {class: 'side w', 'aria-hidden': 'true'}), pname(g.w), ' — ', h('span', {class: 'side b', 'aria-hidden': 'true'}), pname(g.b), ' ', h('b', {class: 'gr-result', dir: 'ltr', text: g.r.replace('1/2-1/2', '½–½')})),
      this.pos);
    this.guessBox = h('label', {class: 'guess-toggle'}, h('input', {type: 'checkbox', checked: this.guess, onchange: e => { this.guess = e.target.checked; this.go(this.ply); }}), h('span', {text: t('guessMode')}), h('small', {text: t('guessModeSub')}));
    panel.replaceChildren(this.noteBox, this.guessBox,
      g.notes.length ? h('div', {class: 'game-moments'}, h('h3', {text: t('gameMoments')}), ...g.notes.map(n => h('button', {type: 'button', class: 'chip', onclick: () => this.go(n.ply - 1, true)}, Math.ceil(n.ply / 2) + (n.ply % 2 ? '. ' : '… ') + this.sans[n.ply - 1]))) : '',
      h('details', {class: 'moves', open: matchMedia('(min-width: 900px)').matches}, h('summary', {text: t('moves')}), this.moveList),
      h('p', {class: 'fine'}, link, ' · ', h('a', {href: g.src, target: '_blank', rel: 'noopener', text: 'Lichess'})));
    const btn = (icon, label, fn, cls = 'ctl') => h('button', {type: 'button', class: cls, 'aria-label': label, title: label, onclick: fn}, ic(icon));
    this.autoBtn = h('button', {type: 'button', class: 'ctl', onclick: () => this.auto ? this.stopAuto() : this.startAuto()});
    $('#board-controls').replaceChildren(
      btn('chevronPrev', t('reviewPrev'), () => { this.stopAuto(); this.go(this.ply - 1); }),
      this.autoBtn,
      btn('chevronNext', t('reviewNext'), () => { this.stopAuto(); this.go(this.ply + 1); }),
      h('button', {type: 'button', class: 'ctl strong', onclick: () => this.playFromHere()}, ic('play'), h('span', {class: 'full'}, t('playFromHere')), h('span', {class: 'short', 'aria-hidden': 'true'}, t('playFromHereShort'))));
    this.paintAuto();
    this.go(ply);
  }
  // move the game to a ply; with "guess the move" on, an annotated move waits for the player
  go(ply, toMoment = false) {
    if (!this.g) return;
    ply = Math.max(0, Math.min(this.sans.length, ply));
    clearTimeout(this.revertTimer); board.clearArrows();
    if (ply !== this.ply || toMoment) {
      this.chess.reset();
      for (let i = 0; i < ply; i++) this.chess.move(this.sans[i]);
      this.ply = ply;
    }
    const lastV = this.ply ? this.chess.history({verbose: true}).at(-1) : null;
    const next = this.notes.get(this.ply + 1);
    this.waiting = this.guess && !!next;
    board.set({interactive: this.waiting, mover: this.chess.turn(), last: lastV ? {from: lastV.from, to: lastV.to} : null});
    if (this.waiting) board.set({orientation: this.chess.turn()});
    for (const b of this.moveList.querySelectorAll('.mv')) {
      const k = +b.dataset.ply; b.classList.toggle('current', k === this.ply); b.classList.toggle('noted', this.notes.has(k)); b.classList.toggle('hidden-move', this.waiting && k > this.ply);
    }
    this.moveList.querySelector('.mv.current')?.scrollIntoView({block: 'nearest'});
    this.pos.textContent = t('moveOf', {n: this.ply, total: this.sans.length});
    const here = this.notes.get(this.ply);
    if (this.waiting) {
      const who = this.chess.turn() === 'w' ? this.g.w : this.g.b;
      this.noteBox.replaceChildren(h('p', {class: 'guess-ask'}, h('strong', {text: t('guessAsk', {player: surname(who)})})),
        h('button', {type: 'button', class: 'ctl', onclick: () => this.reveal()}, ic('reveal'), t('showMove')));
    } else if (here) this.noteBox.replaceChildren(h('p', {class: 'note-move'}, h('bdi', {dir: 'ltr', text: Math.ceil(here.ply / 2) + (here.ply % 2 ? '. ' : '… ') + this.sans[here.ply - 1]})), h('p', {text: here.t[LANG_I] || here.t[0]}));
    else this.noteBox.replaceChildren(h('p', {class: 'fine', text: this.ply === this.sans.length ? t('gameOver', {result: this.g.r.replace('1/2-1/2', '½–½')}) : t('gameHint')}));
    if (this.ply === this.sans.length) this.stopAuto();
    history.replaceState(null, '', '#game-' + this.g.id + (this.ply ? '-' + this.ply : ''));
  }
  async onMove({from, to, promotion}) {
    if (!this.waiting) return;
    const want = new Chess(this.chess.fen()).move(this.sans[this.ply]);
    if (from === want.from && to === want.to && (promotion || undefined) === (want.promotion || undefined)) {
      sound.play('right'); respect.add(20);
      this.waiting = false; this.go(this.ply + 1);
      board.arrow(want.from, want.to, {draw: true});
      this.noteBox.prepend(h('p', {class: 'right', text: t('guessRight')}));
      return;
    }
    let mv; try { mv = this.chess.move({from, to, promotion}); } catch { return; }
    await board.set({last: {from, to}, interactive: false});
    sound.play('wrong');
    this.noteBox.querySelector('.wrong')?.remove();
    this.noteBox.prepend(h('p', {class: 'wrong', text: t('guessWrong')}));
    this.revertTimer = setTimeout(() => { if (X.controller !== this) return; this.chess.undo(); board.set({last: null, interactive: true}); }, 1000);
    void mv;
  }
  async reveal() {
    const want = new Chess(this.chess.fen()).move(this.sans[this.ply]);
    board.arrow(want.from, want.to);
    await new Promise(r => setTimeout(r, 700));
    if (X.controller !== this) return;
    this.waiting = false; this.go(this.ply + 1);
  }
  startAuto() { if (this.ply >= this.sans.length) this.go(0); this.auto = setInterval(() => { if (X.controller !== this || this.waiting) return this.stopAuto(); this.go(this.ply + 1); }, 1100); this.paintAuto(); }
  stopAuto() { clearInterval(this.auto); this.auto = 0; this.paintAuto(); }
  paintAuto() { this.autoBtn?.replaceChildren(ic(this.auto ? 'pause' : 'play'), h('span', {class: 'full'}, t(this.auto ? 'reviewPause' : 'reviewPlay'))); }
  // continue this game against Simba from the current move, taking the side to move
  playFromHere() {
    const fen = this.chess.fen(), colour = this.chess.turn(), g = this.g, ply = this.ply;
    if (this.chess.isGameOver()) return;
    const label = surname(g.w) + ' — ' + surname(g.b) + ', ' + t('afterMove', {n: Math.max(1, Math.ceil(ply / 2))});
    // switched without the cross-fade: the new game has to start right away, from this position
    setModeNow('play', {push: true});
    X.controller.settings = {...X.controller.settings, colour};
    X.controller.start({fen, colour, label});
  }
}
// ---------- "Finish the won game": positions with extra material, to be played out to mate against Simba ----------
// (children drop most of their points here: a piece up, and then a stalemate or a lost queen)

return {GamesController};
};
