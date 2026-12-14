// Part of the game loaded on demand: daily (see PARTS in app.js). It imports nothing from the page:
// everything shared comes in through X, and what the page needs back is returned at the end.
export default X => {
const {cityEarn, loadDailyAround, findDaily, loadTheme, $, Chess, MATES, app, badges, banner, board, catPop, explainText, h, head, hwEntry, ic, lang, learnEntry, loadThemes, mateStore, panel, pause, pick, pickDaily, pieceSVG, rating, repEntry, respect, setMode, sound, streak, t, themeDone, themeRepeat, themeStat, today, uciMove, winEntry} = X;
class DailyController {
  // series: {themes: [...]} from a game's review (v177): three puzzles on each idea the game was about, then the next
  constructor(series) {
    this.series = Array.isArray(series?.themes) && series.themes.length ? {themes: series.themes.slice(0, 3), i: 0, n: 0} : null;
    app.dataset.phase = 'puzzle';
    head.replaceChildren(h('h2', {class: 'panel-title', text: t('modeDaily')}));
    panel.replaceChildren(h('p', {class: 'fine', text: t('loading')}));
    $('#board-controls').replaceChildren();
    this.init();
  }
  destroy() { clearTimeout(this.timer); this.gone = true; board.clearMarks(); board.clearArrows(); }
  async init() {
    if (this.series && !this.series.started) {
      this.series.started = true; this.day = today(); this.rec = streak.forToday(this.day);
      try { await loadThemes(); } catch {}
      if (X.controller === this) return this.train(this.series.themes[0]);
      return;
    }
    let DAILY;
    // a page left while the puzzles load (or a lost connection) must not end in an error
    try { DAILY = await loadDailyAround(rating.get().r + 50, 150); } catch { if (X.controller === this) panel.replaceChildren(h('p', {class: 'fine', text: t('loadFailed')}), h('button', {type: 'button', class: 'ctl', onclick: () => this.init()}, ic('retry'), t('tryAgain'))); return; }
    if (X.controller !== this) return;
    this.list = DAILY;
    this.day = today();
    this.rec = streak.forToday(this.day);
    let p = this.rec.id ? DAILY.find(x => x[0] === this.rec.id) : null;
    // (today's puzzle was chosen at another rating: it may live in a part not fetched yet)
    if (!p && this.rec.id) { try { p = await findDaily(this.rec.id); } catch {} if (X.controller !== this) return; }
    if (!p) { p = pickDaily(DAILY, this.day, rating.get().r); this.rec.id = p[0]; streak.save(this.rec); }
    this.practice = false; this.theme = null;
    this.load(p);
  }
  // the next puzzle of a theme: the unsolved one closest to the player's rating
  async train(theme) {
    this.mixed = false;
    const due = themeRepeat.due(theme).find(it => it.p[0] !== this.p?.[0]);
    if (due) { await loadThemes(); if (X.controller !== this) return; this.practice = true; this.theme = theme; this.repeat = true; this.load([...due.p, theme]); return; }
    this.repeat = false;
    const data = await loadThemes();
    let all = []; try { all = await loadTheme(theme); } catch {}
    if (!data || !all.length || X.controller !== this) return;
    const done = new Set(themeDone.get()[theme] || []), r = rating.get().r;
    const open = all.filter(p => !done.has(p[0]) && p[0] !== this.p?.[0]);
    const pool = open.length ? open : all;
    const p = pool.reduce((a, b) => Math.abs(b[3] - r - 50) < Math.abs(a[3] - r - 50) ? b : a);
    this.practice = true; this.theme = theme;
    this.load([p[0], p[1], p[2], p[3], theme]);
    $('.feedback')?.scrollIntoView({block: 'nearest', behavior: 'smooth'});
  }
  // mixed training (v178): a missed puzzle that is due first, whatever its theme; otherwise a theme drawn at random,
  // the weaker ones (fewer clean first tries) more often; the theme's name stays hidden until the end
  async mix() {
    const data = await loadThemes();
    if (!data || X.controller !== this) return;
    const due = themeRepeat.due().find(it => data.info[it.th] && it.p[0] !== this.p?.[0]);
    this.practice = true; this.mixed = true;
    if (due) { this.theme = due.th; this.repeat = true; this.load([...due.p, due.th]); return; }
    this.repeat = false;
    const st = themeStat.get(), keys = Object.keys(data.counts).filter(k => data.info[k] && k !== this.theme);
    const w = keys.map(k => { const a = themeStat.acc(st[k]); return a === null ? 1 : 1 + 3 * (1 - a / 100); });
    let x = Math.random() * w.reduce((a, b) => a + b, 0), theme = keys[0];
    for (let i = 0; i < keys.length; i++) { x -= w[i]; if (x <= 0) { theme = keys[i]; break; } }
    let all = []; try { all = await loadTheme(theme); } catch {}
    if (!all.length || X.controller !== this) return;
    const done = new Set(themeDone.get()[theme] || []), r = rating.get().r;
    const open = all.filter(p => !done.has(p[0])), pool = (open.length ? open : all).slice().sort((a, b) => Math.abs(a[3] - r - 50) - Math.abs(b[3] - r - 50)).slice(0, 6);
    const p = pool[Math.floor(Math.random() * pool.length)];
    this.theme = theme;
    this.load([p[0], p[1], p[2], p[3], theme]);
    $('.feedback')?.scrollIntoView({block: 'nearest', behavior: 'smooth'});
  }
  mixEntry() {
    const n = themeRepeat.due().length;
    return h('section', {class: 'theme-train mix-train'}, h('h3', {text: t('mixTitle')}), h('p', {class: 'fine', text: t('mixLead')}),
      h('button', {type: 'button', class: 'ctl strong', onclick: () => this.mix()}, ic('next'), t('mixGo')), n ? h('small', {class: 'mix-due', text: ' ' + t('mixDue', {n})}) : '');
  }
  inSeries() { return !!(this.series && this.theme && X.THEME_DATA?.info[this.theme] && this.series.themes[this.series.i] === this.theme && this.series.n < 3); }
  mateEntry() {
    const best = mateStore.get();
    return h('section', {class: 'theme-train mate-train'}, h('h3', {text: t('mateTitle')}), h('p', {class: 'fine', text: t('mateLead')}),
      h('div', {class: 'theme-grid'}, ...Object.keys(MATES).map(k => {
        const b = h('button', {type: 'button', class: 'theme-btn', onclick: () => setMode('mate', {puzzle: k})},
          h('span', {class: 'theme-pc'}), h('span', {}, h('strong', {text: t('mate_' + k)}), h('small', {class: 'mate-stars', text: '★'.repeat(best[k] || 0) + '☆'.repeat(3 - (best[k] || 0))})));
        b.querySelector('.theme-pc').innerHTML = pieceSVG(MATES[k].piece, 'mini');
        return b;
      })));
  }
  themeGrid() {
    const box = h('section', {class: 'theme-train'}, h('h3', {text: t('themeTitle')}), h('p', {class: 'fine', text: t('themeLead')}));
    const grid = h('div', {class: 'theme-grid'});
    box.append(grid);
    loadThemes().then(data => {
      if (!data) { box.remove(); return; }
      const done = themeDone.get(), st = themeStat.get();
      grid.replaceChildren(...Object.keys(data.counts).filter(k => data.info[k]).map(k => {
        const info = data.info[k], n = (done[k] || []).length, total = data.counts[k], acc = themeStat.acc(st[k]), weak = acc !== null && acc < 60;
        const b = h('button', {type: 'button', class: 'theme-btn' + (this.theme === k ? ' current' : '') + (weak ? ' weak' : ''), onclick: () => this.train(k)},
          h('span', {class: 'theme-pc'}), h('span', {}, h('strong', {text: pick(info.name, lang)}), h('small', {text: t('themeProgress', {n, total})}),
            acc !== null ? h('small', {class: 'theme-acc', text: t('themeAcc', {p: acc}) + (weak ? ' · ' + t('themeWeak') : '')}) : ''),
          h('i', {class: 'theme-bar', style: `--p:${Math.min(1, n / Math.min(total, 20))}`}));
        b.querySelector('.theme-pc').innerHTML = pieceSVG(info.piece, 'mini');
        return b;
      }));
    });
    return box;
  }
  // another puzzle near the player's rating; it moves the rating but not the streak
  async more() {
    if (this.mixed) return this.mix();
    if (this.theme) return this.train(this.theme);
    const r = rating.get().r;
    // the rating may have moved since the puzzles were fetched: take the parts around where it is now
    try { this.list = await loadDailyAround(r + 50); } catch {}
    if (X.controller !== this) return;
    const near = this.list.filter(x => Math.abs(x[3] - r - 50) <= 200 && x[0] !== this.p[0]);
    this.practice = true;
    this.load(near[Math.floor(Math.random() * near.length)] || this.list[Math.floor(Math.random() * this.list.length)]);
  }
  async load(p, {replay = false} = {}) {
    clearTimeout(this.timer); board.clearArrows(); board.clearMarks();
    const token = this.token = (this.token || 0) + 1;
    this.p = p; this.line = p[2].split(' '); this.step = 1; this.mistakes = 0; this.hints = 0; this.finished = false; this.replay = replay;
    this.chess = new Chess(p[1]);
    const me = this.chess.turn() === 'w' ? 'b' : 'w';             // the first move in the line is the opponent's
    board.set({chess: this.chess, orientation: me, interactive: false, mover: me, last: null});
    const dayName = new Intl.DateTimeFormat(lang, {day: 'numeric', month: 'long', timeZone: 'Asia/Jerusalem'}).format(new Date());
    head.replaceChildren(
      h('p', {class: 'kicker', text: this.inSeries() ? t('trainFrom', {theme: pick(X.THEME_DATA.info[this.theme].name, lang), n: Math.min(3, this.series.n + 1)}) : this.mixed ? t(this.repeat ? 'repeatMixKicker' : 'mixKicker') : this.repeat && this.theme && X.THEME_DATA ? (typeof __SIMBA_NATIVE__ !== 'undefined' && __SIMBA_NATIVE__
        ? t('repeatKicker', {d:pick(X.THEME_DATA.info[this.theme].name, lang)})
        : t('repeatKicker', {name: pick(X.THEME_DATA.info[this.theme].name, lang)})) : this.theme && X.THEME_DATA ? t('themeKicker', {name: pick(X.THEME_DATA.info[this.theme].name, lang)}) : this.practice ? t('dailyPracticeKicker') : t('dailyKicker', {d: dayName})}),
      h('h2', {class: 'question', text: t(me === 'w' ? 'dailyWhite' : 'dailyBlack')}),
      h('p', {class: 'meta'}, t('dailyRating', {r: p[3]}), ' · ', h('a', {href: 'https://lichess.org/training/' + p[0], target: '_blank', rel: 'noopener', text: t('lichessCredit')})));
    this.feedback = h('div', {class: 'feedback', role: 'status'},
      this.theme && !this.mixed && X.THEME_DATA ? h('p', {class: 'theme-what', text: pick(X.THEME_DATA.info[this.theme].what, lang)}) : '',
      h('p', {class: 'fine', text: t('dailyOpponent')}));
    this.actions = h('div', {class: 'puzzle-actions'});
    const wide = matchMedia('(min-width: 900px)').matches;
    panel.replaceChildren(wide ? this.feedback : '', this.streakCard(), hwEntry(), learnEntry(), repEntry(), this.mixEntry(), this.themeGrid(), this.mateEntry(), winEntry());
    $('#board-controls').replaceChildren(...[this.actions, wide ? null : this.feedback].filter(Boolean));
    if (typeof __SIMBA_NATIVE__ !== 'undefined' && __SIMBA_NATIVE__ && X.replayButton) panel.querySelector('.learn-entry')?.append(X.replayButton(X));
    const doneToday = !this.practice && !replay && this.rec.state;
    this.renderActions(doneToday);
    if (doneToday) { this.showLine(true); this.feedback.replaceChildren(h('p', {class: 'right', text: t('dailyDone')})); if (typeof __SIMBA_NATIVE__ !== 'undefined' && __SIMBA_NATIVE__ && X.replayButton) this.feedback.append(X.replayButton(X,this.chess,1)); return; }
    await pause(700);
    if (X.controller !== this || token !== this.token) return;
    const m = this.chess.move(uciMove(this.line[0]));
    await board.set({last: {from: m.from, to: m.to}, interactive: true});
  }
  // the whole solution, played out on the board (instantly for a puzzle already done today)
  async showLine(instant) {
    const token = this.token;
    for (let i = this.chess.history().length; i < this.line.length; i++) {
      const m = this.chess.move(uciMove(this.line[i]));
      if (!instant) { if (i % 2) board.arrow(m.from, m.to); await board.set({last: {from: m.from, to: m.to}, interactive: false}); await pause(650); if (X.controller !== this || token !== this.token) return; }
      else if (i === this.line.length - 1) board.set({last: {from: m.from, to: m.to}, interactive: false});
    }
  }
  streakCard() {
    const s = this.rec, r = rating.get();
    const lit = s.streak ? (s.streak % 7 || 7) : 0;
    return h('div', {class: 'streak-card'},
      h('div', {class: 'streak-dots', 'aria-hidden': 'true'}, ...Array.from({length: 7}, (_, i) => h('i', {class: i < lit ? 'on' : ''}))),
      h('p', {}, h('strong', {text: t('streakN', {n: s.streak})}), s.best ? ' · ' + t('streakBest', {n: s.best}) : ''),
      h('p', {class: 'fine', text: t('streakHint')}),
      h('p', {class: 'fine', title: t('ratingSure')}, h('strong', {text: rating.known() ? t('yourRating', {r: r.r, d: rating.spread(r)}) : t('ratingNew')}), ' · ', t('ratingLocal')));
  }
  renderActions(done = this.finished) {
    this.actions.replaceChildren(...[
      !done ? h('button', {type: 'button', class: 'ctl', onclick: () => this.hint()}, ic('hint'), t('hint')) : null,
      !done ? h('button', {type: 'button', class: 'ctl', onclick: () => this.finish('revealed')}, ic('reveal'), t('showSolution')) : null,
      done && !this.practice ? h('button', {type: 'button', class: 'ctl', onclick: () => this.load(this.p, {replay: true})}, ic('retry'), t('dailyAgain')) : null,
      this.practice ? h('button', {type: 'button', class: 'ctl', onclick: () => { this.practice = false; this.theme = null; this.series = null; this.mixed = false; this.repeat = false; this.init(); }}, ic('retry'), t('dailyBack')) : null,
      done ? h('button', {type: 'button', class: 'ctl strong', onclick: () => this.more()}, t('dailyMore'), ic('next')) : null].filter(Boolean));
    if (typeof __SIMBA_NATIVE__ !== 'undefined' && __SIMBA_NATIVE__ && !this.practice && X.rewardButton)
      this.actions.append(X.rewardButton(X, {day:this.day, feedback:this.feedback,
        earned:this.finished && !this.replay && this.rec.state === 'solved'}));
  }
  hint() {
    if (this.finished) return;
    if (!this.hints) catPop('idea');
    this.hints++;
    const want = uciMove(this.line[this.step]);
    board.mark(want.from, 'hint');
    if (this.hints >= 2) board.arrow(want.from, want.to);
  }
  async onMove({from, to, promotion}) {
    if (this.finished || this.busy) return;
    clearTimeout(this.timer);
    const before = this.chess.history({verbose: true}).at(-1);
    let move;
    try { move = this.chess.move({from, to, promotion}); } catch { return; }
    const want = this.line[this.step];
    // the move from the database, or any other move that mates at once (as on Lichess)
    if (from + to + (promotion || '') === want || this.chess.isCheckmate()) {
      board.clearMarks(); board.clearArrows();
      this.busy = true;
      await board.set({last: {from, to}, interactive: false});
      this.step++;
      if (this.step >= this.line.length || this.chess.isCheckmate()) { this.busy = false; return this.finish('solved'); }
      sound.play('move');
      this.feedback.replaceChildren(h('p', {class: 'right', text: t('dailyRight')}));
      await pause(550);
      if (X.controller !== this) return;
      const m = this.chess.move(uciMove(this.line[this.step]));
      this.step++;
      await board.set({last: {from: m.from, to: m.to}, interactive: true});
      this.busy = false;
      return;
    }
    this.mistakes++;
    sound.play('wrong');
    this.feedback.replaceChildren(h('p', {class: 'wrong', text: t('dailyWrong')}));
    await board.set({last: {from, to}, interactive: false});
    this.timer = setTimeout(() => { if (X.controller !== this) return; this.chess.undo(); board.set({last: before ? {from: before.from, to: before.to} : null, interactive: true}); }, 1000);
  }
  async finish(how) {
    if (this.finished) return;
    this.finished = true;
    board.set({interactive: false}); board.clearMarks();
    if (how === 'revealed') await this.showLine(false);
    if (X.controller !== this) return;
    const clean = how === 'solved' && !this.mistakes && !this.hints;
    let again = null;
    if (this.theme && !this.replay) { themeStat.add(this.theme, clean); again = themeRepeat.record(this.theme, this.p, clean); }
    if (this.theme && how === 'solved') { themeDone.add(this.theme, this.p[0]); const g = panel.querySelector('.theme-train:not(.mate-train):not(.mix-train)'); if (g) g.replaceWith(this.themeGrid()); }
    let rc = null;
    // the rating moves once per puzzle: on its first try (a replay of today's puzzle does not count)
    if (!this.replay && (this.practice || !this.rec.state)) rc = rating.update(this.p[3], clean ? 1 : 0, 'puzzle');
    if (!this.practice && !this.replay && !this.rec.state) {
      this.rec.state = how;
      if (how === 'solved') { streak.solve(this.rec, this.day); cityEarn.add('day', this.day); if (this.rec.streak >= 7) badges.earn('week'); }
      else streak.save(this.rec);
      const gain = how === 'solved' ? 40 + 10 * Math.min(this.rec.streak, 7) : 10;
      respect.add(gain);
      banner(t(how === 'solved' ? 'dailySolved' : 'missionSeen'), '+' + gain + ' ' + t('respect').toUpperCase(), how === 'solved' ? 'passed' : 'seen');
    }
    sound.play(how === 'solved' ? 'win' : 'draw');
    if (how === 'solved') catPop('sit');
    // the idea of the solution in words (after whatever this method writes into the feedback)
    try { const c0 = new Chess(this.p[1]); c0.move(uciMove(this.line[0])); const why = explainText(c0.fen(), this.line[1], lang); if (why) setTimeout(() => { if (X.controller === this) this.feedback.append(h('p', {class: 'idea', text: why})); }, 0); } catch {}
    this.feedback.replaceChildren(
      h('p', {class: how === 'solved' ? 'right' : 'hint-text', text: how === 'solved' ? t('dailySolved') : t('dailyRevealed')}),
      rc ? h('p', {class: 'fine', text: t('ratingChange', {r: rc.after, d: (rc.change >= 0 ? '+' : '') + rc.change})}) : '');
    if (typeof __SIMBA_NATIVE__ !== 'undefined' && __SIMBA_NATIVE__ && X.replayButton) this.feedback.append(X.replayButton(X,this.chess,1));
    if (this.mixed && X.THEME_DATA?.info[this.theme]) this.feedback.append(h('p', {class: 'mix-was'}, h('strong', {text: t('mixWas', {name: pick(X.THEME_DATA.info[this.theme].name, lang)})}), ' ', pick(X.THEME_DATA.info[this.theme].what, lang)));
    if (again) this.feedback.append(h('p', {class: 'fine repeat-note', text: again === 'later' ? t('repeatLater') : again === 'learned' ? t('repeatLearned') : t('repeatGood', {d: again})}));
    const card = panel.querySelector('.streak-card');
    if (card) card.replaceWith(this.streakCard());
    const mixBox = panel.querySelector('.mix-train');
    if (mixBox) mixBox.replaceWith(this.mixEntry());
    this.renderActions(true);
    // a series from a game: after three puzzles on an idea, praise and the next idea of that game
    if (this.inSeries() && ++this.series.n >= 3) {
      const next = this.series.themes[this.series.i + 1];
      this.feedback.append(h('p', {class: 'right series-done', text: t('trainDone')}));
      if (next && X.THEME_DATA?.info[next]) this.actions.prepend(h('button', {type: 'button', class: 'ctl strong series-next', onclick: () => { this.series.i++; this.series.n = 0; this.train(next); }},
        t('trainNext', {theme: pick(X.THEME_DATA.info[next].name, lang)}), ic('next')));
    }
  }
}


return {DailyController};
};
