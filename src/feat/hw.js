// Part of the game loaded on demand: hw (see PARTS in app.js). It imports nothing from the page:
// everything shared comes in through X, and what the page needs back is returned at the end.
export default X => {
const {$, trustOf, coachReportPanel, homeworkSheet, verifySheet, COACH, Chess, HOMEWORK, HW_KEEP, MILESTONES, app, atNoon, banner, board, bot, catPop, clock, copyText, diploma, explainText, forcesMate, fullFen, h, head, homeworkById, hwStore, hwTitle, ic, isMate, iso, keysIn2, lang, linkSet, logStore, longDate, matesIn1, ownStore, panel, pause, pick, prefix, printOut, repeatEntry, repeatSet, repeatStore, respect, setMode, solvedCount, sound, syncPanel, t, taskOf, today, uciMove, waLink} = X;
class HomeworkController {
  constructor(which) {
    app.dataset.phase = 'puzzle';
    let set = null;
    if (typeof which === 'string' && which.startsWith('link:')) { set = linkSet(which.slice(5)); this.bad = !set; }
    else if (which === 'repeat') set = repeatSet();
    else set = homeworkById(which);
    this.choose(set || HOMEWORK.at(-1), false);
  }
  destroy() { this.token = (this.token || 0) + 1; clearTimeout(this.timer); bot.cancel(); board.clearArrows(); board.clearMarks(); }
  hash() { return this.set.repeat ? '#hw-repeat' : this.set.custom ? '#hw=' + this.set.code + (this.set.sig ? '.' + this.set.sig : '') : '#hw-' + this.set.id; }
  link() { return location.origin + location.pathname + this.hash(); }
  states() { return this.set.positions.map((_, k) => this.rec.r[k] || ''); }
  // a set opens at its first position not yet done
  choose(set, address = true) {
    this.set = set; this.rec = hwStore.get(set.id);
    const first = this.states().findIndex(x => !x);
    this.open(first < 0 ? 0 : first, address);
    if (address) $('#board-host').scrollIntoView({block: 'nearest', behavior: 'smooth'});
  }
  open(i, address = true) {
    this.destroy();
    const set = this.set, p = set.positions[i];
    this.i = i; this.p = p; this.task = taskOf(set, p);
    this.mistakes = 0; this.hints = 0; this.done = false; this.phase = 1; this.busy = false; this.t0 = Date.now();
    if (address && location.hash !== this.hash()) history.replaceState(null, '', this.hash());
    this.chess = new Chess(fullFen(p[0]));
    this.me = this.chess.turn();
    board.set({chess: this.chess, orientation: this.me, interactive: true, mover: this.me, last: null});
    head.replaceChildren(
      h('p', {class: 'kicker', text: set.repeat ? t('repeatKicker', {d: p[4].set.own ? t('ownCard') : hwTitle(p[4].set)}) : set.own ? t('ownKicker', {d: longDate(set.date)}) : set.custom ? t('hwFromLink') + (set.date ? ' · ' + longDate(set.date) : '') : set.date ? t('hwKicker', {d: longDate(set.date)}) : t('hwFromLink')}),
      h('h2', {class: 'question', text: hwTitle(set)}),
      h('p', {class: 'meta'}, h('strong', {text: set.own && this.task !== 'm1' ? t('ownTask') : t('task_' + this.task)}), ' · ', h('span', {class: 'side-chip ' + this.me, 'aria-hidden': 'true'}), t(this.me === 'w' ? 'sideW' : 'sideB'), ' · ',
        t('hwPos', {i: i + 1, n: set.positions.length}), p[1] ? ' · ' + t('hwNum', {id: p[1]}) : ''));
    const tip = this.task === 'm1' ? 'hwTip_m1' : this.task === 'm2' ? 'hwTip_m2' : /Fork/.test(set.topic || '') ? 'hwTip_fork' : null;
    this.feedback = h('div', {class: 'feedback', role: 'status'}, this.bad ? h('p', {class: 'wrong', text: t('hwBadLink')}) : '', tip ? h('p', {class: 'theme-what', text: t(tip)}) : '');
    this.actions = h('div', {class: 'puzzle-actions'});
    const wide = matchMedia('(min-width: 900px)').matches;
    // a set that came in a link and is not one of the player's own: said plainly, it is not from the club's list
    const foreign = set.custom && !set.own && !set.repeat ? h('p', {class: 'link-note', role: 'note'}, ic('hint'), t(set.sig ? 'signChecking' : 'linkNote')) : '';
    // a signed link: say whose it is once the signature is checked
    if (foreign && set.sig) trustOf(set).then(tr => { if (!foreign.isConnected) return;
      if (tr.k === 'coach') { foreign.className = 'link-note signed'; foreign.replaceChildren(ic('medal'), t('signOk', {name: tr.name || t('signCoach')})); }
      else foreign.replaceChildren(ic('hint'), t('signBad') + ' ' + t('linkNote')); });
    // (under the task itself, where a phone shows it too)
    if (foreign) head.append(foreign);
    panel.replaceChildren(wide ? this.feedback : '', this.setCard(), this.diary(), this.archive());
    $('#board-controls').replaceChildren(...[this.actions, wide ? null : this.feedback].filter(Boolean));
    this.renderActions();
  }
  setCard() {
    const set = this.set, n = set.positions.length, st = this.states();
    const solved = st.filter(x => x === 's' || x === 'm').length;
    const box = h('section', {class: 'hw-set'}, h('h3', {text: hwTitle(set)}),
      h('p', {class: 'fine', text: [longDate(set.date), set.range ? t('hwRange', {r: set.range}) : '', set.custom ? '' : t('task_' + set.task)].filter(Boolean).join(' · ')}),
      h('div', {class: 'hw-dots'}, ...set.positions.map((q, k) => h('button', {type: 'button', class: 'hw-dot ' + (st[k] || 'open') + (k === this.i ? ' current' : ''),
        'aria-label': t('hwPos', {i: k + 1, n}) + (q[1] ? ' · ' + t('hwNum', {id: q[1]}) : ''), 'aria-current': k === this.i ? 'step' : 'false', onclick: () => this.open(k)}, String(k + 1)))),
      h('p', {class: 'fine', text: t('hwProgress', {s: solved, n})}));
    const ans = h('input', {type: 'checkbox'});
    box.append(h('div', {class: 'hw-tools'},
      h('button', {type: 'button', class: 'ctl', onclick: async () => printOut(await homeworkSheet(this.set, this.link(), ans.checked))}, ic('book'), t('hwPrint')),
      h('label', {class: 'adapt'}, ans, h('span', {text: t('hwWithAnswers')}))));
    if (st.every(Boolean)) box.append(this.summary());
    return box;
  }
  report() {
    const set = this.set, st = this.states(), time = Object.values(this.rec.tm || {}).reduce((a, b) => a + b, 0);
    const v = {d: longDate(set.date) || t('hwFromLink'), title: hwTitle(set), s: st.filter(x => x === 's' || x === 'm').length, n: st.length, c: st.filter(x => x === 's').length, time: clock(time)};
    return {v, text: '♟ ' + t('pageTitle') + '\n' + t('hwReport', v) + '\n' + this.link()};
  }
  summary() {
    const {v, text} = this.report();
    return h('div', {class: 'hw-summary'}, h('p', {class: 'right', text: t('hwDone', v)}),
      h('div', {class: 'hw-share'},
        h('a', {class: 'ctl strong', href: waLink(text), target: '_blank', rel: 'noopener'}, ic('external'), t('hwSend')),
        h('button', {type: 'button', class: 'ctl', onclick: e => copyText(text, e.currentTarget)}, t('hwCopy')),
        h('button', {type: 'button', class: 'ctl', onclick: () => { hwStore.reset(this.set.id); this.choose(this.set); }}, ic('retry'), t('hwAgain'))),
      h('p', {class: 'fine', text: t('hwSendNote')}));
  }
  // the pupil's diary: everything solved, diplomas at 25, 50 and 100 positions, a month's report for the coach
  diary() {
    const all = hwStore.all(), {s, c} = solvedCount();
    const sets = [...HOMEWORK.map(x => ({id: x.id, date: x.date, title: hwTitle(x), n: x.positions.length})),
      ...Object.entries(all).filter(([id, r]) => id.startsWith('link-') && r?.meta).map(([id, r]) => ({id, date: r.meta.date, title: r.meta.title || t('hwFromLink'), n: r.meta.n}))]
      .sort((a, b) => a.date < b.date ? -1 : 1);
    const months = [...new Set(sets.map(x => x.date.slice(0, 7)))].sort().reverse();
    const busy = m => sets.some(x => x.date.startsWith(m) && Object.keys(all[x.id]?.r || {}).length);
    const month = months.includes(this.month) ? this.month : months.find(busy) || months[0];
    const monthName = m => new Intl.DateTimeFormat(lang, {month: 'long', year: 'numeric', timeZone: 'UTC'}).format(atNoon(m + '-15'));
    const report = m => {
      let S = 0, N = 0, C = 0, T = 0;
      const lines = sets.filter(x => x.date.startsWith(m)).map(x => {
        const r = all[x.id]?.r || {}, v = Object.values(r), sv = v.filter(y => y === 's' || y === 'm').length;
        S += sv; N += x.n; C += v.filter(y => y === 's').length; T += Object.values(all[x.id]?.tm || {}).reduce((a, b) => a + b, 0);
        return t('hwMonthLine', {d: longDate(x.date, false), title: x.title, s: sv, n: x.n});
      });
      return '♟ ' + t('pageTitle') + '\n' + t('hwMonthReport', {m: monthName(m), lines: lines.join('\n'), s: S, n: N, c: C, time: clock(T)}) + '\n' + location.origin + location.pathname + '#hw';
    };
    const next = MILESTONES.find(x => s < x), earned = MILESTONES.filter(x => s >= x), text = month ? report(month) : '';
    const bar = h('i', {class: 'hw-mile-bar'}); bar.style.setProperty('--p', Math.min(1, s / MILESTONES.at(-1)));
    return h('section', {class: 'hw-diary'}, h('h3', {text: t('hwDiary')}), h('p', {text: t('hwDiaryTotal', {s, c})}), this.set.repeat ? '' : repeatEntry(),
      h('div', {class: 'hw-mile', 'aria-hidden': 'true'}, bar, ...MILESTONES.map(x => h('span', {class: 'hw-mile-step' + (s >= x ? ' on' : ''), style: `--at:${x / MILESTONES.at(-1)}`}, String(x)))),
      h('p', {class: 'fine', text: next ? t('hwDiaryNext', {n: next}) : t('hwDiaryAll')}),
      earned.length ? h('div', {class: 'hw-share'}, ...earned.map(x => h('button', {type: 'button', class: 'ctl', onclick: () => printOut(diploma(x))}, ic('medal'), t('hwDiploma', {n: x})))) : '',
      months.length ? h('div', {class: 'hw-month'},
        h('select', {'aria-label': t('hwMonth'), onchange: e => { this.month = e.target.value; panel.querySelector('.hw-diary')?.replaceWith(this.diary()); }},
          ...months.map(m => h('option', {value: m, selected: m === month}, monthName(m)))),
        h('a', {class: 'ctl strong', href: waLink(text), target: '_blank', rel: 'noopener'}, ic('external'), t('hwSendMonth')),
        h('button', {type: 'button', class: 'ctl', onclick: e => copyText(text, e.currentTarget)}, t('hwCopy'))) : '',
      h('p', {class: 'fine', text: t('hwPrivacyDiary')}),
      h('details', {class: 'report-box', ontoggle: async e => { const box = e.target; if (box.open && !box.querySelector('.hw-sync')) box.append(await coachReportPanel()); }},
        h('summary', {text: t('reportTitle')})),
      h('details', {class: 'hw-sync-box', ontoggle: async e => { const box = e.target; if (box.open && !box.querySelector('.hw-sync')) box.append(await syncPanel()); }},
        h('summary', {text: t('syncTitle')})));
  }
  archive() {
    const all = hwStore.all(), total = HOMEWORK.reduce((a, s) => a + s.positions.length, 0);
    const item = (s, isNew) => {
      const n = s.positions.length, done = Object.keys(all[s.id]?.r || {}).length;
      return h('li', {}, h('button', {type: 'button', class: 'hw-item' + (s.id === this.set.id ? ' current' : ''), 'aria-current': s.id === this.set.id ? 'true' : 'false', onclick: () => this.choose(s)},
        h('span', {class: 'hw-date'}, h('b', {text: new Intl.DateTimeFormat(lang, {day: 'numeric', timeZone: 'UTC'}).format(atNoon(s.date))}),
          h('small', {text: new Intl.DateTimeFormat(lang, {month: 'short', timeZone: 'UTC'}).format(atNoon(s.date))})),
        h('span', {class: 'hw-what'}, h('strong', {text: hwTitle(s)}), h('small', {text: [s.range ? t('hwRange', {r: s.range}) : '', t('task_' + s.task)].filter(Boolean).join(' · ')})),
        isNew ? h('em', {class: 'hw-new', text: t('hwNew')}) : '',
        h('span', {class: 'hw-count', text: done + '/' + n}),
        h('i', {class: 'theme-bar', style: `--p:${done / n}`})));
    };
    return h('section', {class: 'hw-archive'}, h('h3', {text: t('hwTitle')}), h('p', {class: 'fine', text: t('hwLead')}),
      h('p', {class: 'hw-stats', text: t('hwStats', {d: longDate(HOMEWORK[0].date), sets: HOMEWORK.length, n: total})}),
      h('details', {class: 'hw-coach', open: this.coachOpen || false, ontoggle: e => { this.coachOpen = e.target.open; }}, h('summary', {text: pick(COACH.title, lang)}),
        ...COACH.paras.map(x => h('p', {text: pick(x, lang)})),
        h('p', {class: 'hw-coach-links'}, h('a', {href: 'https://tsamerethashivyon.com/' + prefix(lang) + COACH.page, target: '_blank', rel: 'noopener'}, t('hwCoachPage')),
          h('a', {href: COACH.press, target: '_blank', rel: 'noopener', hreflang: 'he'}, t('hwCoachPress')),
          h('a', {href: COACH.fide, target: '_blank', rel: 'noopener'}, t('hwCoachFide')))),
      this.set.custom && !this.ownList().some(x => x.id === this.set.id) ? h('ol', {class: 'hw-list'}, h('li', {}, h('button', {type: 'button', class: 'hw-item current', 'aria-current': 'true'},
        h('span', {class: 'hw-what'}, h('strong', {text: hwTitle(this.set)}), h('small', {text: t('hwFromLink')}))))) : '',
      this.ownList().length ? h('div', {class: 'own-list'}, h('h4', {text: t('ownArchive')}), h('ol', {class: 'hw-list'}, ...this.ownList().map(s => {
        const done = Object.keys(all[s.id]?.r || {}).length, n = s.positions.length;
        return h('li', {}, h('button', {type: 'button', class: 'hw-item own' + (s.id === this.set.id ? ' current' : ''), 'aria-current': s.id === this.set.id ? 'true' : 'false', onclick: () => this.choose(s)},
          h('span', {class: 'hw-date'}, h('b', {text: new Intl.DateTimeFormat(lang, {day: 'numeric', timeZone: 'UTC'}).format(atNoon(s.date))}),
            h('small', {text: new Intl.DateTimeFormat(lang, {month: 'short', timeZone: 'UTC'}).format(atNoon(s.date))})),
          h('span', {class: 'hw-what'}, h('strong', {text: t('ownCard')}), h('small', {text: t('ownCount', {n})})),
          h('span', {class: 'hw-count', text: done + '/' + n}), h('i', {class: 'theme-bar', style: `--p:${done / n}`})));
      }))) : '',
      h('ol', {class: 'hw-list', 'aria-label': t('hwArchive')}, ...[...HOMEWORK].reverse().map((s, k) => item(s, k === 0))),
      h('p', {class: 'fine', text: t('hwPrivacy')}),
      h('button', {type: 'button', class: 'text-link', onclick: () => setMode('coach')}, t('hwForCoach')),
      h('button', {type: 'button', class: 'text-link', onclick: () => printOut(verifySheet())}, t('hwVerify')));
  }
  ownList() { return this._own ||= ownStore.all().slice(0, 8).map(x => linkSet(x.code)).filter(Boolean); }
  next() {
    const st = this.states(), n = st.length;
    for (let k = 1; k <= n; k++) { const j = (this.i + k) % n; if (!st[j]) return j; }
    return this.i + 1 < n ? this.i + 1 : null;
  }
  renderActions() {
    const nx = this.done ? this.next() : null, allDone = this.states().every(Boolean);
    this.actions.replaceChildren(...[
      !this.done ? h('button', {type: 'button', class: 'ctl', onclick: () => this.hint()}, ic('hint'), t('hint')) : null,
      !this.done ? h('button', {type: 'button', class: 'ctl', onclick: () => this.reveal()}, ic('reveal'), t('showSolution')) : null,
      this.done ? h('button', {type: 'button', class: 'ctl', onclick: () => this.open(this.i)}, ic('retry'), t('hwRetry')) : null,
      this.done && allDone ? h('a', {class: 'ctl' + (nx === null ? ' strong' : ''), href: waLink(this.report().text), target: '_blank', rel: 'noopener'}, ic('external'), t('hwSend')) : null,
      this.done && nx !== null ? h('button', {type: 'button', class: 'ctl strong', onclick: () => this.open(nx)}, t('hwNext'), ic('next')) : null].filter(Boolean));
  }
  // the coach's solution for the first move; otherwise the mate, or Simba's best
  async best() {
    if (this.phase === 1 && this.p[2]) return this.p[2];
    if (isMate(this.task)) {
      const m = matesIn1(this.chess)[0] || (this.task === 'm2' && this.phase === 1 ? keysIn2(this.chess, 1)[0] : null);
      if (m) return m.san;
    }
    try { const r = await bot.ask(this.chess.fen(), 'hint', []); return r?.move ? uciMove(r.move) : null; } catch { return null; }
  }
  async hint() {
    if (this.done || this.busy) return;
    if (!this.hints) catPop('idea');
    this.hints++;
    this.busy = true;
    const token = this.token, mv = await this.best();
    if (X.controller !== this || token !== this.token) return;
    this.busy = false;
    if (!mv) return;
    const m = new Chess(this.chess.fen()).move(mv);
    board.mark(m.from, 'hint');
    if (this.hints >= 2) board.arrow(m.from, m.to);
  }
  async reveal() {
    if (this.done || this.busy) return;
    this.busy = true;
    const token = this.token, live = () => X.controller === this && token === this.token;
    board.clearMarks(); board.clearArrows();
    const play = async mv => { const m = this.chess.move(mv); board.arrow(m.from, m.to); await board.set({last: {from: m.from, to: m.to}, interactive: false}); await pause(750); };
    let mv = await this.best();
    if (!live() || !mv) { if (live()) this.busy = false; return; }
    await play(mv);
    if (this.task !== 'm1' && this.phase === 1 && !this.chess.isGameOver()) {
      let r; try { r = await bot.ask(this.chess.fen(), 'hint', []); } catch { return; }
      if (!live()) return;
      this.phase = 2;
      await play(uciMove(r.move));
      if (!this.chess.isGameOver()) { mv = await this.best(); if (!live()) return; if (mv) await play(mv); }
    }
    if (live()) this.finish(true);
  }
  async onMove({from, to, promotion}) {
    if (this.done || this.busy) return;
    let m; try { m = this.chess.move({from, to, promotion: promotion || 'q'}); } catch { return; }
    board.clearArrows(); board.clearMarks();
    this.busy = true;
    const token = this.token, live = () => X.controller === this && token === this.token;
    await board.set({last: {from, to}, interactive: false});
    if (this.chess.isCheckmate()) return this.finish(false);
    if (this.task === 'm1' || (this.task === 'm2' && this.phase === 2)) return this.wrong(t('hwNotMate'), this.why());
    if (this.task === 'm2') {
      if (!forcesMate(this.chess)) return this.wrong(t('hwNoForce'), this.defence());
      return this.answer(t('hwKeyGood'));
    }
    // the coach's move, or one Simba counts as just as good for the task
    let ok = this.phase === 1 && this.p[2] === m.san;
    if (!ok) {
      if (this.chess.isGameOver()) ok = this.task === 'd' && this.chess.isDraw();
      else {
        this.feedback.replaceChildren(h('p', {class: 'hint-text', text: t('hwChecking')}));
        let r; try { r = await bot.ask(this.chess.fen(), 'hint', []); } catch { return; }
        if (!live()) return;
        ok = -r.score >= HW_KEEP[this.task];
      }
    }
    if (!ok) return this.wrong(t('hwWeak'));
    if (this.phase === 2 || this.chess.isGameOver()) return this.finish(false);
    return this.answer(t('hwGood'));
  }
  // Simba answers the first move; then the pupil finishes (takes what the move won, or mates)
  async answer(msg) {
    const token = this.token, live = () => X.controller === this && token === this.token;
    this.phase = 2;
    sound.play('move');
    this.feedback.replaceChildren(h('p', {class: 'right', text: msg}));
    let r; try { r = await bot.ask(this.chess.fen(), 'hint', []); } catch { return; }
    if (!live()) return;
    await pause(350);
    const reply = this.chess.move(uciMove(r.move));
    await board.set({last: {from: reply.from, to: reply.to}, interactive: true});
    this.busy = false;
    if (this.chess.isGameOver()) this.finish(false);
  }
  // why a move is not mate, shown on the board: where the king runs, what takes or blocks, or that it is no check
  why() {
    const c = this.chess;
    if (c.isStalemate()) return {text: t('hwWhyStale'), marks: []};
    if (!c.inCheck()) return {text: t('hwWhyNoCheck'), marks: []};
    const replies = c.moves({verbose: true}), king = replies.filter(m => m.piece === 'k');
    if (king.length) { const to = [...new Set(king.map(m => m.to))]; return {text: t('hwWhyEscape', {sq: to.join(', ')}), marks: to.map(x => [x, 'escape'])}; }
    const r = replies.find(m => m.captured) || replies[0];
    return r ? {text: t(r.captured ? 'hwWhyTake' : 'hwWhyBlock', {san: r.san}), marks: [[r.from, 'defend'], [r.to, 'escape']]} : null;
  }
  // after a first move that does not force mate in two: the reply that saves the defender
  defence() {
    const c = this.chess;
    if (c.isStalemate()) return {text: t('hwWhyStale'), marks: []};
    for (const r of c.moves({verbose: true})) {
      c.move(r); const mate = c.moves().some(x => x.endsWith('#')); c.undo();
      if (!mate) return {text: t('hwWhyDefence', {san: r.san}), marks: [[r.from, 'defend'], [r.to, 'escape']]};
    }
    return null;
  }
  wrong(msg, why = null) {
    this.mistakes++;
    sound.play('wrong');
    this.feedback.replaceChildren(h('p', {class: 'wrong', text: msg}), why ? h('p', {class: 'hint-text hw-why', text: why.text}) : '');
    for (const [sq, kind] of why?.marks || []) board.mark(sq, kind);
    const token = this.token;
    this.timer = setTimeout(() => {
      if (X.controller !== this || token !== this.token) return;
      board.clearMarks();
      this.chess.undo();
      const last = this.chess.history({verbose: true}).at(-1);
      board.set({last: last ? {from: last.from, to: last.to} : null, interactive: true});
      this.busy = false;
    }, why ? 2400 : 1100);
  }
  finish(revealed) {
    this.done = true; this.busy = false;
    board.set({interactive: false}); board.clearMarks();
    const k = this.i, prev = this.rec.r[k], wasDone = this.states().every(Boolean), before = solvedCount().s;
    const state = revealed ? 'r' : this.mistakes || this.hints ? 'm' : 's';
    // a later try never makes an earlier result worse
    const rank = {s: 3, m: 2, r: 1};
    if (!prev || rank[state] > rank[prev]) this.rec.r[k] = state;
    this.rec.tm = this.rec.tm || {};
    this.rec.tm[k] = Math.round((this.rec.tm[k] || 0) + Math.min(600, (Date.now() - this.t0) / 1000));
    if (!revealed) { logStore.day('hw'); if (state === 's') logStore.day('clean'); }
    if (this.set.repeat) {
      // a repetition counts for the position's own set and moves its next date; the session itself is not kept
      const {set: from, k: fk} = this.p[4], rec = hwStore.get(from.id);
      if (!rec.r[fk] || rank[state] > rank[rec.r[fk]]) rec.r[fk] = state;
      if (from.custom) rec.meta = {title: from.title || '', date: from.date || today(), n: from.positions.length};
      hwStore.save(from.id, rec);
      repeatStore.record(from, fk, state);
    } else {
      if (this.set.custom) this.rec.meta = {title: this.set.title || '', date: this.set.date || today(), n: this.set.positions.length};
      hwStore.save(this.set.id, this.rec);
      repeatStore.record(this.set, k, state);
    }
    const after = solvedCount().s, mile = MILESTONES.find(x => before < x && after >= x);
    if (revealed) sound.play('draw');
    else { sound.play('win'); catPop('sit'); if (!prev) respect.add(state === 's' ? 15 : 8); }
    this.feedback.replaceChildren(h('p', {class: revealed ? 'hint-text' : 'right', text: revealed ? t('hwSeen') : this.chess.isCheckmate() ? t('hwMate') : t('hwSolved')}));
    if (this.p[2] && !isMate(this.task)) { const why = explainText(fullFen(this.p[0]), this.p[2], lang); if (why) this.feedback.append(h('p', {class: 'idea'}, h('b', {text: iso(this.p[2]) + ' '}), why)); }
    panel.querySelector('.hw-set')?.replaceWith(this.setCard());
    panel.querySelector('.hw-diary')?.replaceWith(this.diary());
    panel.querySelector('.hw-archive')?.replaceWith(this.archive());
    const st = this.states();
    // banners wait for the board's mate stamp to fade
    const later = (fn) => setTimeout(() => { if (X.controller === this) fn(); }, this.chess.isCheckmate() ? 1300 : 0);
    if (!wasDone && st.every(Boolean)) {
      later(() => banner(t('hwSolved'), t('hwProgress', {s: st.filter(x => x === 's' || x === 'm').length, n: st.length}), 'passed'));
      if (!matchMedia('(min-width: 900px)').matches) this.feedback.append(this.summary());
    }
    if (mile) later(() => banner(t('hwDiplomaWon', {n: mile}), t('hwDiploma', {n: mile}), 'passed'));
    this.renderActions();
  }
}

// read a text aloud with the browser's own voice (for children who do not read yet)

return {HomeworkController};
};
