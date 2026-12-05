// Part of the game loaded on demand: rep (see PARTS in app.js). It imports nothing from the page:
// everything shared comes in through X, and what the page needs back is returned at the end.
export default X => {
const {$, Chess, REPERTOIRE, app, board, catPop, copyText, h, head, ic, lang, lineMoves, logStore, packLink, panel, pause, pick, pieceSVG, printBoard, repAll, repCheckLine, repClean, repFind, repStore, respect, setMode, sound, t, today, waLink} = X;
class RepController {
  constructor(which) {
    const rep = repFind(which) || repStore.chosen() || REPERTOIRE[0];
    const lines = repStore.get().lines, day = today();
    let k = rep.lines.findIndex((_, i) => lines[rep.id + ':' + i]?.due <= day);
    if (k < 0) k = rep.lines.findIndex((_, i) => !lines[rep.id + ':' + i]);
    this.open(rep, Math.max(0, k), false);
  }
  destroy() { this.token = (this.token || 0) + 1; clearTimeout(this.timer); board.clearArrows(); board.clearMarks(); }
  hash() { return '#rep-' + this.rep.id; }
  open(rep, k, address = true) {
    this.destroy();
    this.rep = rep; this.k = k; this.line = lineMoves(rep.lines[k]); this.mistakes = 0; this.done = false; this.busy = false;
    if (address && location.hash !== this.hash()) history.replaceState(null, '', this.hash());
    this.chess = new Chess();
    app.dataset.phase = 'puzzle';
    board.set({chess: this.chess, orientation: rep.side, interactive: true, mover: rep.side, last: null});
    this.progress = h('span', {class: 'mate-count'});
    head.replaceChildren(h('p', {class: 'kicker', text: t('repKicker')}), h('h2', {class: 'question', text: pick(rep.name, lang)}),
      h('p', {class: 'meta'}, t('repLine', {i: k + 1, n: rep.lines.length}), ' · ', h('span', {class: 'side-chip ' + rep.side, 'aria-hidden': 'true'}), t(rep.side === 'w' ? 'sideW' : 'sideB'), ' · ', this.progress));
    this.feedback = h('div', {class: 'feedback', role: 'status'}, h('p', {class: 'theme-what', text: pick(rep.idea, lang)}), h('p', {class: 'fine', text: t('repHow')}));
    this.actions = h('div', {class: 'puzzle-actions'});
    const wide = matchMedia('(min-width: 900px)').matches;
    panel.replaceChildren(wide ? this.feedback : '', this.menu());
    $('#board-controls').replaceChildren(...[this.actions, wide ? null : this.feedback].filter(Boolean));
    this.render();
    if (rep.side === 'b') this.reply();
  }
  ply() { return this.chess.history().length; }
  render() {
    this.progress.textContent = t('repMoves', {n: Math.ceil(this.ply() / 2), total: Math.ceil(this.line.length / 2)});
    const next = (this.k + 1) % this.rep.lines.length;
    this.actions.replaceChildren(...[
      !this.done ? h('button', {type: 'button', class: 'ctl', onclick: () => this.hint()}, ic('hint'), t('hint')) : null,
      h('button', {type: 'button', class: 'ctl', onclick: () => this.open(this.rep, this.k)}, ic('retry'), t('learnAgain')),
      this.done && this.rep.lines.length > 1 ? h('button', {type: 'button', class: 'ctl strong', onclick: () => this.open(this.rep, next)}, t('repNextLine'), ic('next')) : null].filter(Boolean));
  }
  menu() {
    const d = repStore.get(), mine = d.chosen === this.rep.id, here = location.origin + location.pathname;
    const urlIn = h('input', {type: 'text', readonly: true, dir: 'ltr', value: here + '#rep=' + this.rep.id, 'aria-label': t('repForCoach'), onfocus: e => e.target.select()});
    if (this.rep.custom) packLink({k: 'rep', n: this.rep.name[0], s: this.rep.side, l: this.rep.lines}).then(code => { urlIn.value = here + '#rep=' + code; });
    // the coach's own lines: a name, a side, one line of moves per row
    const ownName = h('input', {type: 'text', maxlength: 60, placeholder: t('repOwnName'), 'aria-label': t('repOwnName')});
    const ownSide = h('select', {'aria-label': t('yourColour')}, h('option', {value: 'w', text: t('sideW')}), h('option', {value: 'b', text: t('sideB')}));
    const ownLines = h('textarea', {rows: 4, dir: 'ltr', spellcheck: false, placeholder: '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6\n1. e4 e5 2. Nf3 Nf6 3. Nxe5 d6', 'aria-label': t('repOwnLines')});
    const ownMsg = h('p', {class: 'fine', role: 'status'});
    // every row is checked as it is typed, and the row under the cursor is shown on a small board
    const ownCheck = h('ul', {class: 'rep-check', 'aria-live': 'polite'}), ownView = h('div', {class: 'rep-preview'});
    const check = () => {
      const rows = ownLines.value.split('\n'), at = ownLines.value.slice(0, ownLines.selectionStart ?? 0).split('\n').length - 1;
      const res = rows.map((x, k) => x.trim() ? {k, ...repCheckLine(x)} : null).filter(Boolean);
      ownCheck.replaceChildren(...res.map(r => h('li', {class: r.bad || r.short ? 'bad' : 'ok', text: (r.bad ? '✗ ' : r.short ? '! ' : '✓ ') + (r.bad ? t('repRowBad', {row: r.k + 1, no: r.bad.no + (r.bad.black ? '…' : '.'), move: r.bad.tok}) : r.short ? t('repRowShort', {row: r.k + 1, n: r.n}) : t('repRowOk', {row: r.k + 1, n: r.n}))})));
      const cur = res.find(r => r.k === at) || res[res.length - 1];
      ownView.replaceChildren(...(cur && cur.n ? [h('p', {class: 'fine', text: t('repPreview', {row: cur.k + 1, n: cur.n})}), printBoard(cur.fen, ownSide.value === 'b')] : []));
      return res;
    };
    for (const ev of ['input', 'click', 'keyup']) ownLines.addEventListener(ev, check);
    ownSide.addEventListener('change', check);
    const make = () => { const res = check(), broken = res.find(r => r.bad || r.short);
      if (broken) { ownMsg.textContent = t('repOwnFix'); ownLines.focus(); return; }
      const r = repClean({n: ownName.value, s: ownSide.value, l: ownLines.value.split('\n').filter(x => x.trim())});
      if (!r || !ownName.value.trim()) { ownMsg.textContent = t(ownName.value.trim() ? 'repOwnBad' : 'repOwnNeedName'); return; }
      repStore.addCustom(r); this.open(r, 0); };
    return h('section', {class: 'theme-train rep-menu'}, h('h3', {text: t('repTitle')}), h('p', {class: 'fine', text: t('repLead')}),
      h('div', {class: 'theme-grid'}, ...repAll().map(r => {
        const learnt = r.lines.filter((_, i) => d.lines[r.id + ':' + i]?.box >= 0).length;
        const b = h('button', {type: 'button', class: 'theme-btn' + (r.id === this.rep.id ? ' current' : '') + (d.chosen === r.id ? ' done' : ''), onclick: () => this.open(r, 0)},
          h('span', {class: 'theme-pc'}), h('span', {}, h('strong', {text: pick(r.name, lang)}), h('small', {text: t('repLearnt', {s: learnt, n: r.lines.length})})),
          h('i', {class: 'theme-bar', style: `--p:${learnt / r.lines.length}`}));
        b.querySelector('.theme-pc').innerHTML = pieceSVG(r.side + 'p', 'mini');
        return b;
      })),
      h('label', {class: 'adapt rep-mine'}, h('input', {type: 'checkbox', checked: mine, onchange: e => { repStore.choose(e.target.checked ? this.rep.id : ''); panel.querySelector('.rep-menu')?.replaceWith(this.menu()); }}),
        h('span', {}, h('strong', {text: t('repMine')}), h('small', {text: t('repMineSub')}))),
      h('details', {class: 'hw-sync-box'}, h('summary', {text: t('repForCoach')}), h('div', {class: 'hw-sync'}, h('p', {class: 'fine', text: t('repForCoachSub')}),
        urlIn,
        h('div', {class: 'hw-share'}, h('button', {type: 'button', class: 'ctl strong', onclick: e => copyText(urlIn.value, e.currentTarget)}, t('coachCopy')),
          h('button', {type: 'button', class: 'ctl', onclick: () => window.open(waLink(t('repShare', {name: pick(this.rep.name, lang)}) + '\n' + urlIn.value), '_blank', 'noopener')}, ic('external'), t('syncShare'))),
        h('h4', {text: t('repOwnTitle')}), h('p', {class: 'fine', text: t('repOwnLead')}),
        h('div', {class: 'group-add'}, ownName, ownSide), ownLines, ownCheck, ownView,
        h('div', {class: 'hw-share'}, h('button', {type: 'button', class: 'ctl', onclick: make}, ic('plus'), t('repOwnMake'))), ownMsg)),
      h('button', {type: 'button', class: 'text-link back-daily', onclick: () => setMode('daily')}, t('dailyBack')));
  }
  hint() { if (this.done || this.busy) return; this.mistakes++; const m = new Chess(this.chess.fen()).move(this.line[this.ply()]); catPop('idea'); board.arrow(m.from, m.to); board.pulse(m.from); }
  // the other side's move of the line
  async reply() {
    const token = this.token;
    if (this.ply() >= this.line.length) return this.finish();
    this.busy = true;
    await pause(380);
    if (X.controller !== this || token !== this.token) return;
    const m = this.chess.move(this.line[this.ply()]);
    await board.set({last: {from: m.from, to: m.to}, interactive: true});
    this.busy = false; this.render();
    if (this.ply() >= this.line.length) this.finish();
  }
  async onMove({from, to, promotion}) {
    if (this.done || this.busy) return;
    let m; try { m = this.chess.move({from, to, promotion}); } catch { return; }
    board.clearArrows();
    const want = this.line[this.ply() - 1];
    if (m.san !== want) {
      this.busy = true; this.mistakes++; sound.play('wrong');
      await board.set({last: {from, to}, interactive: false});
      this.feedback.replaceChildren(h('p', {class: 'wrong', text: t('repWrong')}), h('p', {class: 'fine', text: pick(this.rep.idea, lang)}));
      this.timer = setTimeout(() => { this.chess.undo(); const l = this.chess.history({verbose: true}).at(-1); board.set({last: l ? {from: l.from, to: l.to} : null, interactive: true}); this.busy = false; }, 1200);
      return;
    }
    await board.set({last: {from, to}, interactive: false});
    this.render();
    this.reply();
  }
  finish() {
    this.done = true; this.busy = false;
    board.set({interactive: false});
    const clean = !this.mistakes;
    repStore.record(this.rep.id, this.k, clean); logStore.day('rep');
    sound.play('win'); catPop('sit'); if (clean) respect.add(10);
    this.feedback.replaceChildren(h('p', {class: 'right', text: t(clean ? 'repDone' : 'repDoneHelp')}), h('p', {class: 'idea', text: pick(this.rep.idea, lang)}));
    this.feedback.scrollIntoView({block: 'nearest', behavior: 'smooth'});
    panel.querySelector('.rep-menu')?.replaceWith(this.menu());
    this.render();
  }
}

// the coach's editor: set up positions, check them with Simba, and make one link with the whole set

return {RepController};
};
