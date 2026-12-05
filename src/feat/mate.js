// Part of the game loaded on demand: mate (see PARTS in app.js). It imports nothing from the page:
// everything shared comes in through X, and what the page needs back is returned at the end.
export default X => {
const {$, Chess, MATES, app, banner, board, bot, catPop, h, head, ic, mateStart, mateStore, panel, pause, pieceSVG, respect, setMode, sound, t} = X;
class MateController {
  constructor(kind = 'q') { this.start(MATES[kind] ? kind : 'q'); }
  destroy() { this.token = (this.token || 0) + 1; bot.cancel(); board.clearArrows(); board.clearMarks(); }
  start(kind) {
    this.destroy();
    this.kind = kind; this.cfg = MATES[kind]; this.done = false; this.hist = [];
    this.chess = new Chess(mateStart(kind));
    app.dataset.phase = 'puzzle';
    history.replaceState(null, '', '#mate-' + kind);
    board.set({chess: this.chess, orientation: 'w', interactive: true, mover: 'w', last: null});
    this.counter = h('span', {class: 'mate-count'});
    head.replaceChildren(
      h('p', {class: 'kicker', text: t('mateKicker')}),
      h('h2', {class: 'question', text: t('mateTask', {what: t('mateWith_' + kind), n: this.cfg.par})}),
      h('p', {class: 'meta'}, this.counter));
    this.feedback = h('div', {class: 'feedback', role: 'status'}, h('p', {class: 'theme-what', text: t('mateTip_' + kind)}));
    this.actions = h('div', {class: 'puzzle-actions'});
    const wide = matchMedia('(min-width: 900px)').matches;
    panel.replaceChildren(wide ? this.feedback : '', this.menu());
    $('#board-controls').replaceChildren(...[this.actions, wide ? null : this.feedback].filter(Boolean));
    this.render();
  }
  moves() { return Math.ceil(this.chess.history().length / 2); }
  render() {
    this.counter.textContent = t('mateMoves', {n: this.moves(), par: this.cfg.par, limit: this.cfg.limit});
    this.actions.replaceChildren(...[
      !this.done ? h('button', {type: 'button', class: 'ctl', onclick: () => this.hint()}, ic('hint'), t('hint')) : null,
      h('button', {type: 'button', class: 'ctl' + (this.done ? ' strong' : ''), onclick: () => this.start(this.kind)}, ic('retry'), t('mateNew'))].filter(Boolean));
  }
  menu() {
    const best = mateStore.get();
    return h('section', {class: 'theme-train mate-train'}, h('h3', {text: t('mateTitle')}), h('p', {class: 'fine', text: t('mateLead')}),
      h('div', {class: 'theme-grid'}, ...Object.keys(MATES).map(k => {
        const b = h('button', {type: 'button', class: 'theme-btn' + (k === this.kind ? ' current' : ''), onclick: () => this.start(k)},
          h('span', {class: 'theme-pc'}), h('span', {}, h('strong', {text: t('mate_' + k)}), h('small', {class: 'mate-stars', text: '★'.repeat(best[k] || 0) + '☆'.repeat(3 - (best[k] || 0))})));
        b.querySelector('.theme-pc').innerHTML = pieceSVG(MATES[k].piece, 'mini');
        return b;
      })),
      h('button', {type: 'button', class: 'text-link back-daily', onclick: () => setMode('daily')}, t('dailyBack')));
  }
  async hint() {
    if (this.done || this.thinking) return;
    this.thinking = true;
    let r; try { r = await bot.ask(this.chess.fen(), 'hint', this.hist); } catch { return; } finally { this.thinking = false; }
    if (X.controller !== this || !r?.move) return;
    catPop('idea');
    board.arrow(r.move.slice(0, 2), r.move.slice(2, 4));
  }
  async onMove({from, to, promotion}) {
    if (this.done || this.thinking) return;
    let m; try { m = this.chess.move({from, to, promotion: promotion || 'q'}); } catch { return; }
    board.clearArrows();
    this.hist.push(m.before);
    await board.set({last: {from, to}, interactive: false});
    if (this.check()) return;
    this.thinking = true;
    const token = this.token;
    let r; try { r = await bot.ask(this.chess.fen(), 'master', this.hist); } catch { this.thinking = false; return; }
    this.thinking = false;
    if (X.controller !== this || token !== this.token) return;
    await pause(250);
    const reply = this.chess.move({from: r.move.slice(0, 2), to: r.move.slice(2, 4), promotion: r.move[4]});
    this.hist.push(reply.before);
    await board.set({last: {from: reply.from, to: reply.to}, interactive: true});
    if (!this.check()) this.render();
  }
  // the end of an exercise: mate (stars by moves), stalemate, a lost piece, a repetition or too many moves
  check() {
    const c = this.chess, n = this.moves();
    let ok = null, msg = null;
    if (c.isCheckmate()) { ok = true; }
    else if (c.isStalemate()) { ok = false; msg = t('mateStale'); }
    else if (c.isInsufficientMaterial() || c.history({verbose: true}).some(x => x.color === 'b' && x.captured)) { ok = false; msg = t('mateLost'); }
    else if (c.isThreefoldRepetition() || c.isDraw()) { ok = false; msg = t('mateRepeat'); }
    else if (c.turn() === 'w' && n >= this.cfg.limit) { ok = false; msg = t('mateLong', {n: this.cfg.limit}); }
    if (ok === null) return false;
    this.done = true;
    board.set({interactive: false});
    this.render();
    if (ok) {
      const stars = n <= this.cfg.par ? 3 : n <= Math.ceil(this.cfg.par * 1.5) ? 2 : 1;
      mateStore.set(this.kind, stars);
      sound.play('win'); catPop('sit');
      const gain = 20 * stars; respect.add(gain);
      banner('★'.repeat(stars) + '☆'.repeat(3 - stars), '+' + gain + ' ' + t('respect').toUpperCase(), 'passed');
      this.feedback.replaceChildren(h('p', {class: 'right', text: t('mateWin', {n})}), h('p', {class: 'fine', text: t('mateStarsHow', {par: this.cfg.par, two: Math.ceil(this.cfg.par * 1.5)})}));
      const card = panel.querySelector('.mate-train'); if (card) card.replaceWith(this.menu());
    } else {
      sound.play('wrong');
      this.feedback.replaceChildren(h('p', {class: 'wrong', text: msg}), h('p', {class: 'fine', text: t('mateTip_' + this.kind)}));
    }
    return true;
  }
}

// ---------- coach's homework: the coach's sets by date, solved here, the result sent back to the coach ----------

return {MateController};
};
