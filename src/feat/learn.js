// Part of the game loaded on demand: learn (see PARTS in app.js). It imports nothing from the page:
// everything shared comes in through X, and what the page needs back is returned at the end.
import {LESSONS, TASK as LEARN_TASK, WRONG as LEARN_WRONG, goFen, taskKey as learnTaskKey, starsFor, judge as learnJudge, answers as learnAnswers, battleMove, battleResult, firstMove as learnFirstMove, useChess} from '../learn.js';
export default X => {
useChess(X.Chess, X.alertsFor);
const {$, Chess, app, banner, board, catPop, diploma, h, head, ic, lang, learnLog, learnStore, logStore, longDate, panel, pause, pick, pieceSVG, printOut, respect, setMode, sound, speak, t} = X;
const reviewSteps = L => { const miss = learnLog.misses(L.id); return L.steps.map((st, i) => [i, (miss[i] || 0) + Math.random() * .9 - (st.k === 'battle' ? 5 : 0)]).sort((a, b) => b[1] - a[1]).slice(0, Math.min(3, L.steps.length)).map(x => x[0]).sort((a, b) => a - b); };

class LearnController {
  constructor(which) {
    let l = LESSONS.findIndex(L => L.id === which);
    if (which === 'review' && this.startReview(false)) return;
    if (l < 0) { l = LESSONS.findIndex(L => !learnStore.lessonDone(L)); if (l < 0) l = 0; }
    this.open(l, null, false);
  }
  // a short revision of a finished lesson: two or three of its steps again
  startReview(address = true) {
    const id = learnLog.due()[0], l = LESSONS.findIndex(L => L.id === id);
    if (l < 0) return false;
    this.review = {id, l, steps: reviewSteps(LESSONS[l]), pos: 0, clean: true};
    this.open(l, this.review.steps[0], address, true);
    return true;
  }
  reviewNext() {
    const r = this.review; r.pos++;
    if (r.pos < r.steps.length) return this.open(r.l, r.steps[r.pos], true, true);
    const it = learnLog.reviewed(r.id, r.clean), more = learnLog.due().length;
    this.review = null; this.reviewEnd = true;
    respect.add(r.clean ? 8 : 3); sound.play('win');
    this.feedback.replaceChildren(h('p', {class: 'right'}, h('strong', {text: t(r.clean ? 'learnReviewClean' : 'learnReviewAgain') + ' '}), t('learnReviewNext', {d: longDate(it.due, false)})));
    this.actions.replaceChildren(...[more ? h('button', {type: 'button', class: 'ctl strong', onclick: () => this.startReview()}, ic('retry'), t('learnReviewBtn', {n: more})) : null,
      h('button', {type: 'button', class: 'ctl' + (more ? '' : ' strong'), onclick: () => { const n = LESSONS.findIndex(L => !learnStore.lessonDone(L)); this.open(n < 0 ? r.l : n); }}, t('learnReviewBack'), ic('next'))].filter(Boolean));
    panel.querySelector('.learn-menu')?.replaceWith(this.menu());
  }
  destroy() { this.token = (this.token || 0) + 1; clearTimeout(this.timer); board.clearArrows(); board.clearMarks(); board.autoQueen = false; try { speechSynthesis.cancel(); } catch {} }
  hash() { return this.review ? '#learn-review' : '#learn-' + LESSONS[this.l].id; }
  open(l, i = null, address = true, inReview = false) {
    this.destroy();
    if (!inReview) this.review = null;
    this.reviewEnd = false;
    const L = LESSONS[l], got = learnStore.stars(L.id);
    if (i === null) { i = L.steps.findIndex((_, k) => !got[k]); if (i < 0) i = 0; }
    const step = L.steps[i];
    this.l = l; this.i = i; this.L = L; this.step = step;
    this.moves = 0; this.mistakes = 0; this.done = false; this.busy = false; this.hinted = false; this.slipped = false;
    if (address && location.hash !== this.hash()) history.replaceState(null, '', this.hash());
    this.chess = step.k === 'q' ? new Chess(step.fen) : new Chess(goFen(step.fen), {skipValidation: true});
    this.left = new Set(step.stars || []);
    board.autoQueen = step.k === 'battle';
    app.dataset.phase = 'puzzle';
    board.set({chess: this.chess, orientation: 'w', interactive: true, mover: 'w', last: null});
    for (const sq of this.left) board.mark(sq, 'star');
    this.counter = h('span', {class: 'mate-count'});
    head.replaceChildren(
      h('p', {class: 'kicker', text: this.review ? t('learnReviewKicker', {i: this.review.pos + 1, n: this.review.steps.length, title: pick(L.title, lang)}) : t('learnKicker', {i: l + 1, n: LESSONS.length, title: pick(L.title, lang)})}),
      h('h2', {class: 'question', text: pick(LEARN_TASK[learnTaskKey(L, step)], lang)}),
      h('p', {class: 'meta'}, t('learnStep', {i: i + 1, n: L.steps.length}), step.k === 'go' ? ' · ' : '', this.counter));
    const said = pick(L.rule, lang) + ' ' + pick(LEARN_TASK[learnTaskKey(L, step)], lang) + '.';
    this.feedback = h('div', {class: 'feedback', role: 'status'}, h('p', {class: 'theme-what', text: pick(L.rule, lang)}),
      'speechSynthesis' in window ? h('button', {type: 'button', class: 'text-link listen', onclick: () => speak(said)}, ic('sound'), t('learnListen')) : '');
    // the pawn battle grows with the pupil: each win in a row makes Simba look one move further
    if (step.k === 'battle' && this.battleOf !== l + ':' + i) { this.battleOf = l + ':' + i; this.streak = 0; }
    this.actions = h('div', {class: 'puzzle-actions'});
    const wide = matchMedia('(min-width: 900px)').matches;
    panel.replaceChildren(wide ? this.feedback : '', this.card(), this.menu());
    $('#board-controls').replaceChildren(...[this.actions, wide ? null : this.feedback].filter(Boolean));
    this.render();
    // the first step of a lesson not yet begun: the piece shows one move by itself, then comes back
    if (i === 0 && step.k === 'go' && !got.some(Boolean) && !matchMedia('(prefers-reduced-motion: reduce)').matches) this.demo();
  }
  async demo() {
    const token = this.token, live = () => X.controller === this && token === this.token;
    const f = learnFirstMove(this.step.fen, this.step.stars); if (!f) return;
    this.busy = true; board.set({interactive: false});
    await pause(700); if (!live()) return;
    const start = this.chess.fen();
    board.arrow(f.from, f.to);
    await pause(600); if (!live()) return;
    this.chess.move({...f, promotion: 'q'}); await board.set({last: f});
    await pause(900); if (!live()) return;
    this.chess.load(start, {skipValidation: true}); board.clearArrows();
    await board.set({last: null, interactive: true});
    if (live()) this.busy = false;
  }
  render() {
    if (this.step.k === 'go') this.counter.textContent = t('learnMoves', {n: this.moves, par: this.step.par});
    else if (this.step.k === 'battle' && this.streak) this.counter.textContent = ' · ' + t('learnStreak', {n: this.streak});
    const last = this.i === this.L.steps.length - 1, end = last && this.l === LESSONS.length - 1;
    this.actions.replaceChildren(...[
      !this.done && this.step.k !== 'battle' ? h('button', {type: 'button', class: 'ctl', onclick: () => this.hint()}, ic('hint'), t('hint')) : null,
      h('button', {type: 'button', class: 'ctl' + (this.lost ? ' strong' : ''), onclick: () => this.open(this.l, this.i, true, !!this.review)}, ic('retry'), t('learnAgain')),
      this.done && !this.lost && this.review ? h('button', {type: 'button', class: 'ctl strong', 'data-review-next': '', onclick: () => this.reviewNext()}, t(this.review.pos === this.review.steps.length - 1 ? 'learnReviewEnd' : 'learnNext'), ic('next'))
      : this.done && !this.lost ? (end
        ? h('button', {type: 'button', class: 'ctl strong', onclick: () => setMode('play')}, t('learnPlay'), ic('next'))
        : h('button', {type: 'button', class: 'ctl strong', onclick: () => last ? this.open(this.l + 1, 0) : this.open(this.l, this.i + 1)}, t(last ? 'learnNextLesson' : 'learnNext'), ic('next'))) : null].filter(Boolean));
    this.lost = false;
  }
  card() {
    const got = learnStore.stars(this.L.id);
    return h('section', {class: 'hw-set learn-card'}, h('h3', {text: pick(this.L.title, lang)}),
      h('div', {class: 'hw-dots'}, ...this.L.steps.map((_, k) => h('button', {type: 'button', class: 'hw-dot ' + (got[k] ? 's' : 'open') + (k === this.i ? ' current' : ''),
        'aria-label': t('learnStep', {i: k + 1, n: this.L.steps.length}), 'aria-current': k === this.i ? 'step' : 'false', onclick: () => this.open(this.l, k)}, String(k + 1)))),
      h('p', {class: 'learn-stars', 'aria-label': t('learnStars', {s: got.reduce((a, b) => a + (b || 0), 0), n: this.L.steps.length * 3}), text: this.L.steps.map((_, k) => '★'.repeat(got[k] || 0) + '☆'.repeat(3 - (got[k] || 0))).join('  ')}));
  }
  menu() {
    const all = learnStore.done() === LESSONS.length;
    const due = learnLog.due().length;
    return h('section', {class: 'theme-train learn-menu'}, h('h3', {text: t('modeLearn')}), h('p', {class: 'fine', text: t('learnProgress', {s: learnStore.done(), n: LESSONS.length})}),
      due && !this.review ? h('button', {type: 'button', class: 'ctl strong learn-review-btn', onclick: () => this.startReview()}, ic('retry'), t('learnReviewBtn', {n: due})) : '',
      h('div', {class: 'theme-grid'}, ...LESSONS.map((L, k) => {
        const got = learnStore.stars(L.id), sum = got.reduce((a, b) => a + (b || 0), 0);
        const b = h('button', {type: 'button', class: 'theme-btn' + (k === this.l ? ' current' : '') + (learnStore.lessonDone(L) ? ' done' : ''), onclick: () => this.open(k)},
          h('span', {class: 'theme-pc'}), h('span', {}, h('strong', {text: (k + 1) + '. ' + pick(L.title, lang)}), h('small', {class: 'mate-stars', text: '★ ' + sum + '/' + L.steps.length * 3})),
          h('i', {class: 'theme-bar', style: `--p:${got.filter(Boolean).length / L.steps.length}`}));
        b.querySelector('.theme-pc').innerHTML = pieceSVG(L.piece, 'mini');
        return b;
      })),
      all ? h('button', {type: 'button', class: 'ctl', onclick: () => printOut(diploma(0, t('dipForCourse')))}, ic('medal'), t('learnDiploma')) : '',
      h('button', {type: 'button', class: 'text-link back-daily', onclick: () => setMode('daily')}, t('dailyBack')));
  }
  say(cls, text) { this.feedback.replaceChildren(h('p', {class: cls, text})); this.feedback.scrollIntoView({block: 'nearest', behavior: 'smooth'}); }
  hint() {
    if (this.done || this.busy) return;
    if (this.step.k === 'go') {
      // the next move of a shortest way from where the pieces stand now (a hint costs the third star)
      const f = learnFirstMove(this.chess.fen(), [...this.left]); if (!f) return;
      this.hinted = true; catPop('idea'); board.clearArrows(); board.arrow(f.from, f.to); board.pulse(f.from);
      return;
    }
    const m = learnAnswers(this.step)[0];
    if (!m) return;
    this.mistakes++; catPop('idea'); board.mark(m.from, 'hint');
  }
  async onMove({from, to, promotion}) {
    if (this.done || this.busy) return;
    const step = this.step, token = this.token, live = () => X.controller === this && token === this.token;
    let m; try { m = this.chess.move({from, to, promotion: promotion || (step.k === 'battle' ? 'q' : undefined)}); } catch { return; }
    board.clearArrows();
    if (step.k === 'go') {
      this.moves++;
      // only the pupil's side ever moves here
      this.chess.load(goFen(m.after), {skipValidation: true});
      if (this.left.delete(to)) { board.mark(to, null); sound.play('right'); }
      await board.set({last: {from, to}});
      if (!live()) return;
      if (!this.left.size && !/[a-z]/.test(this.chess.fen().split(' ')[0])) return this.finish(Math.min(this.hinted ? 2 : 3, starsFor(this.moves, step.par)));
      if (!this.chess.moves().length) { this.say('wrong', t('learnStuck')); this.lost = true; this.done = true; this.slip(); }
      return this.render();
    }
    this.busy = true; board.clearMarks();
    if (step.k === 'q') {
      await board.set({last: {from, to}, interactive: false});
      if (!live()) return;
      const bad = learnJudge(step, this.chess, m);
      if (!bad) return this.finish(this.mistakes ? (this.mistakes > 1 ? 1 : 2) : 3);
      this.mistakes++; sound.play('wrong'); this.slip();
      this.say('wrong', pick(LEARN_WRONG[bad], lang));
      this.timer = setTimeout(() => { this.chess.undo(); board.set({last: null, interactive: true}); this.busy = false; }, 1700);
      return;
    }
    // the pawn battle
    await board.set({last: {from, to}, interactive: false});
    if (!live()) return;
    let res = battleResult(this.chess, m);
    if (!res) {
      await pause(450);
      if (!live()) return;
      const depth = Math.min(4, (step.depth || 2) + (this.streak || 0));
      const r = this.chess.move(battleMove(this.chess.fen(), Math.random, depth, depth === 1 ? 40 : 6));
      await board.set({last: {from: r.from, to: r.to}, interactive: true});
      if (!live()) return;
      res = battleResult(this.chess, r);
    }
    this.busy = false;
    if (res === 'w') { this.streak = (this.streak || 0) + 1; return this.finish(3, t('learnBattleWin') + ' ' + t('learnBattleUp')); }
    if (res) { this.streak = 0; this.slip(); this.done = true; this.lost = true; board.set({interactive: false}); sound.play('draw'); this.say('wrong', t(res === 'b' ? 'learnBattleLose' : 'learnBattleDraw')); this.render(); }
  }
  // a wrong answer, a dead end or a lost battle: counted once a try for the coach, and it makes a revision "not clean"
  slip() { if (this.review) this.review.clean = false; if (!this.slipped) { this.slipped = true; learnLog.miss(this.L.id, this.i); } }
  finish(stars, text) {
    this.done = true; this.busy = false;
    if (this.review && stars < 3) this.review.clean = false;
    board.set({interactive: false}); board.clearMarks();
    const was = learnStore.lessonDone(this.L), allWas = learnStore.done() === LESSONS.length, first = !learnStore.stars(this.L.id)[this.i];
    learnStore.set(this.L.id, this.i, stars);
    if (first) { respect.add(5); logStore.day('learn'); }
    sound.play('win'); catPop('sit');
    this.feedback.replaceChildren(h('p', {class: 'right'}, h('strong', {text: (text || t('learnGood')) + ' '}), h('span', {class: 'learn-won', 'aria-label': t('learnStars', {s: stars, n: 3}), text: '★'.repeat(stars) + '☆'.repeat(3 - stars)})),
      stars < 3 && this.step.k === 'go' ? h('p', {class: 'fine', text: t('learnFaster', {par: this.step.par})}) : '');
    this.feedback.scrollIntoView({block: 'nearest', behavior: 'smooth'});
    panel.querySelector('.learn-card')?.replaceWith(this.card());
    panel.querySelector('.learn-menu')?.replaceWith(this.menu());
    const later = fn => setTimeout(() => { if (X.controller === this) fn(); }, this.chess.isCheckmate() ? 1300 : 0);
    if (!was && learnStore.lessonDone(this.L)) {
      respect.add(20); learnLog.plan(this.L.id);
      if (!allWas && learnStore.done() === LESSONS.length) later(() => banner(t('learnAllDone'), t('learnAllSub'), 'passed'));
      else later(() => banner(t('learnLessonDone'), pick(this.L.title, lang), 'passed'));
    }
    this.render();
  }
}

// ---------- the opening repertoire: lines learnt by heart with repetition; Simba plays the chosen opening ----------

return {LearnController};
};
