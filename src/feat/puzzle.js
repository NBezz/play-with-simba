// Part of the game loaded on demand: puzzle (see PARTS in app.js). It imports nothing from the page:
// everything shared comes in through X, and what the page needs back is returned at the end.
export default X => {
const {$, COVERS, Chess, PLAYERS, PUZZLES, announce, app, badges, banner, board, catLeap, catPop, h, head, ic, jerSmallUrl, jerUrl, lang, panel, pick, prefix, puzzleState, respect, sanText, savePuzzles, setMode, showNextSteps, sound, t, voice} = X;
class PuzzleController {
  constructor(index) {
    this.load(index);
    // the detective comes out once each time the grandmaster positions are opened
    setTimeout(() => { if (X.controller === this) catPop('detective'); }, 700);
  }
  cancelPending() {
    clearTimeout(this.revertTimer); clearTimeout(this.chimeTimer); clearTimeout(this.leapTimer);
    this.reverting = false;
  }
  destroy() { this.cancelPending(); board.clearMarks(); board.clearArrows(); }
  load(index) {
    this.cancelPending();
    delete app.dataset.verified;
    board.clearArrows();
    this.index = index;
    this.p = PUZZLES[index];
    this.hints = 0;
    this.chess = new Chess(this.p.before);
    const side = this.chess.turn();
    board.clearMarks();
    board.set({chess: this.chess, orientation: side, interactive: true, mover: side, last: null});
    const names = h('p', {class: 'players'},
      h('span', {class: 'side w', 'aria-hidden': 'true'}), pick(PLAYERS[this.p.white], lang), ' — ',
      h('span', {class: 'side b', 'aria-hidden': 'true'}), pick(PLAYERS[this.p.black], lang));
    this.feedback = h('div', {class: 'feedback', role: 'status'});
    this.actions = h('div', {class: 'puzzle-actions'});
    this.finished = false;
    app.dataset.phase = 'puzzle';
    const arrow = (dir, i) => h('button', {type: 'button', class: 'pos-nav', disabled: !PUZZLES[i], 'aria-label': t(dir < 0 ? 'prevPuzzle' : 'nextPuzzle'), onclick: () => this.go(i)},
      ic(dir < 0 ? 'chevronPrev' : 'chevronNext'));
    head.replaceChildren(
      h('p', {class: 'kicker pos-line'}, arrow(-1, index - 1), h('span', {text: t('puzzleOf', {n: index + 1, total: PUZZLES.length})}), arrow(1, index + 1),
        h('span', {class: 'medals'}, ...PUZZLES.map((_, i) => h('button', {type: 'button', class: 'medal ' + puzzleState[i] + (i === index ? ' current' : ''), 'aria-label': t('puzzleOf', {n: i + 1, total: PUZZLES.length}), onclick: () => this.go(i)})))),
      names,
      h('p', {class: 'meta'}, 'Jerusalem Masters 2026 · ' + pick(this.p.event, lang)),
      h('p', {class: 'to-move'}, h('strong', {text: t(side === 'w' ? 'whiteToMove' : 'blackToMove')}), ' · ', sanText(this.p.lastMove)),
      h('h2', {class: 'question', text: pick(this.p.question, lang)}));
    // On a wide screen the answer appears beside the board; on a phone, right under it.
    const wide = matchMedia('(min-width: 900px)').matches;
    // a postcard from Jerusalem, where these positions were played (loaded lazily, small file on phones)
    const card = h('figure', {class: 'pz-postcard'},
      h('img', {src: jerSmallUrl, srcset: `${jerSmallUrl} 800w, ${jerUrl} 1600w`, sizes: '(min-width: 900px) 560px, 100vw', alt: '', width: 1600, height: 700, loading: 'lazy', decoding: 'async'}),
      h('figcaption', {}, h('strong', {text: 'Jerusalem Masters 2026'}), h('span', {text: t('jerusalem')})));
    const cover = h('img', {class: 'pz-cover', src: COVERS[index % COVERS.length], alt: '', width: 480, height: 600, loading: 'lazy', decoding: 'async'});
    panel.replaceChildren(h('p', {class: 'fine how', text: t('howTo')}), wide ? this.feedback : '', h('div', {class: 'pz-art'}, cover, card));
    $('#board-controls').replaceChildren(...[this.actions, wide ? null : this.feedback].filter(Boolean));
    this.renderActions();
  }
  go(i) { history.replaceState(null, '', '#position-' + (i + 1)); this.load(i); }
  renderActions() {
    const done = this.chess.fen() !== this.p.before;
    const solvedNow = this.finished;
    this.actions.replaceChildren(...[
      !solvedNow ? h('button', {type: 'button', class: 'ctl', onclick: () => this.hint()}, ic('hint'), t('hint')) : null,
      !solvedNow ? h('button', {type: 'button', class: 'ctl', onclick: () => this.reveal()}, ic('reveal'), t('showMove')) : null,
      solvedNow ? h('button', {type: 'button', class: 'ctl', onclick: () => this.load(this.index)}, ic('retry'), t('tryAgain')) : null,
      solvedNow && this.index < PUZZLES.length - 1 ? h('button', {type: 'button', class: 'ctl strong', onclick: () => this.go(this.index + 1)}, t('nextPuzzle'), ic('next')) : null].filter(Boolean));
    void done;
  }
  hint() {
    if (!this.hints) catPop('idea');
    this.hints++;
    this.feedback.replaceChildren(h('p', {class: 'hint-text', text: pick(this.p.hint, lang)}));
    this.feedback.scrollIntoView({block: 'nearest', behavior: 'smooth'});
    if (this.hints >= 2) board.mark(this.p.from, 'hint');
  }
  async onMove({from, to, promotion}) {
    if (this.finished || this.reverting) return;
    const chess = this.chess;
    let move;
    try { move = this.chess.move({from, to, promotion}); } catch { return; }
    const player = pick(this.p.short, lang);
    if (from === this.p.from && to === this.p.to && (promotion || undefined) === this.p.promotion) {
      this.chess.undo(); board.render();
      return this.finish('solved');
    }
    this.reverting = true;
    await board.set({last: {from, to}, interactive: false});
    if (X.controller !== this || chess !== this.chess || this.finished) return;
    const sameSquare = from === this.p.from && to === this.p.to;
    sound.play('wrong');
    this.feedback.replaceChildren(h('p', {class: 'wrong', text: t(sameSquare ? 'wrongPiece' : 'wrong', {player})}));
    this.feedback.scrollIntoView({block: 'nearest', behavior: 'smooth'});
    voice.say('wrongTry');
    // Put the position back so the reader can try again.
    this.revertTimer = setTimeout(() => {
      if (X.controller !== this || chess !== this.chess || this.finished) return;
      this.reverting = false;
      this.chess.undo();
      board.set({last: null, interactive: true});
    }, 1100);
  }
  async reveal() { return this.finish('revealed'); }
  async finish(how) {
    if (this.finished) return;
    this.finished = true;
    // A new position always has a fresh Chess instance, even on retry.
    const chess = this.chess, live = () => X.controller === this && chess === this.chess;
    for (const button of this.actions.children) button.disabled = true;
    if (this.reverting) {
      this.cancelPending();
      chess.undo();
    }
    board.set({interactive: false});
    board.clearMarks();
    if (how === 'revealed') { board.arrow(this.p.from, this.p.to); await new Promise(r => setTimeout(r, 650)); if (!live()) return; }
    this.chess.move({from: this.p.from, to: this.p.to, promotion: this.p.promotion});
    await board.set({last: {from: this.p.from, to: this.p.to}, interactive: false});
    if (!live()) return;
    if (how === 'solved') board.arrow(this.p.from, this.p.to, {draw: true});
    // Check the result against the verified final position from the file.
    const ok = this.chess.fen() === this.p.after;
    app.dataset.verified = ok ? 'yes' : 'NO';
    if (!ok) {
      console.error('Position mismatch', this.p.id, this.chess.fen(), this.p.after);
      return this.load(this.index);
    }
    if (puzzleState[this.index] === 'open') {
      puzzleState[this.index] = how; savePuzzles();
      if (puzzleState.every(x => x === 'solved')) badges.earn('puzzles');
      const gain = how === 'solved' ? 50 : 10;
      respect.add(gain);
      banner(t(how === 'solved' ? 'missionPassed' : 'missionSeen'), '+' + gain + ' ' + t('respect').toUpperCase(), how === 'solved' ? 'passed' : 'seen');
    }
    const medal = document.querySelectorAll('.medal')[this.index];
    if (medal) { medal.className = 'medal ' + puzzleState[this.index] + ' current'; // the medal flips like a coin and throws off a ring of sparks
      medal.animate([{transform: 'scale(1) rotateY(0)'}, {transform: 'scale(2.2) rotateY(540deg)', offset: .55}, {transform: 'scale(1) rotateY(720deg)'}], {duration: 1100, easing: 'cubic-bezier(.3,.7,.3,1)'});
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) for (let k = 0; k < 10; k++) {
        const sp = h('i', {class: 'medal-spark', 'aria-hidden': 'true'}); medal.append(sp);
        const ang = k / 10 * Math.PI * 2;
        sp.animate([{transform: 'translate(-50%,-50%) scale(1)', opacity: 1}, {transform: `translate(calc(-50% + ${Math.cos(ang) * 34}px), calc(-50% + ${Math.sin(ang) * 34}px)) scale(.2)`, opacity: 0}], {duration: 700, delay: 500, easing: 'ease-out', fill: 'both'}).onfinish = () => sp.remove();
      } }
    const player = pick(this.p.short, lang);
    const head = how === 'solved' ? t('solved', {player}) : null;
    const moveNo = Math.ceil(this.p.ply / 2) + (this.p.ply % 2 ? '.' : '…') + this.p.san;
    const link = '/' + prefix(lang) + 'game-analysis/jerusalem-masters-2026/' + this.p.id + '#ply-' + this.p.ply;
    this.feedback.replaceChildren(
      h('p', {class: how === 'solved' ? 'right' : 'shown'}, head ? h('strong', {text: head + ' '}) : null,
        how === 'revealed' ? t('revealed', {player, san: '⁨' + moveNo + '⁩'}) : sanText(moveNo)),
      h('p', {class: 'idea', text: pick(this.p.idea, lang)}),
      h('p', {}, h('a', {class: 'text-link', href: link}, t('fullAnalysis'), ic('external'))));
    if (typeof __SIMBA_NATIVE__ !== 'undefined' && __SIMBA_NATIVE__ && X.replayButton) this.feedback.append(X.replayButton(X,this.chess));
    announce((head || '') + ' ' + moveNo + '. ' + pick(this.p.idea, lang));
    if (how === 'solved') { this.chimeTimer = setTimeout(() => sound.play('right'), 250); this.leapTimer = setTimeout(catLeap, 350); }
    if (how === 'solved') voice.say(this.p.voice === 'knightJump' ? 'knightJump' : 'solvedPromo', {force: true});
    this.renderActions();
    this.feedback.scrollIntoView({block: 'nearest', behavior: 'smooth'});
    const seen = puzzleState.filter(s => s !== 'open').length;
    if (seen >= 2) showNextSteps({again: () => setMode('play'), note: seen === PUZZLES.length ? t('allSolved') : null});
  }
}

// ---------- next steps after a game or a few positions ----------

return {PuzzleController};
};
