// Part of the game loaded on demand: coach (see PARTS in app.js). It imports nothing from the page:
// everything shared comes in through X, and what the page needs back is returned at the end.
export default X => {
const {loadQr, loadTheme, loadThemes, coachKey, canSign, $, APP_VERSION, Chess, EMPTY_CELLS, HOMEWORK, LESSONS, TASKS, addDays, app, board, bot, cellsFen, coachDraft, copyText, encodeSet, fenCells, fullFen, h, head, homeworkById, hwStore, hwTitle, ic, iso, keysIn2, lang, learnLog, learnStore, legalFen, linkSet, logStore, longDate, matesIn1, miniBoard, ownStore, packLink, panel, pick, pieceLabel, pieceSVG, printBoard, printOut, rating, repeatStore, themeStat, sanOf, setMode, streak, t, taskOf, today, unpackLink, waLink} = X;
function sheetAnswer(set, p) {
  if (p[2]) return p[2];
  const task = taskOf(set, p), c = new Chess(fullFen(p[0]));
  if (task === 'm1') return matesIn1(c)[0]?.san || null;
  if (task === 'm2') return keysIn2(c, 1)[0]?.san || null;
  return null;
}
async function homeworkSheet(set, link, answers) {
  const el = h('section', {class: 'hw-sheet', dir: lang === 'he' ? 'rtl' : 'ltr', lang});
  const qrBox = h('div', {class: 'hw-sheet-qr'});
  try {
    const {default: qrcode} = await loadQr();
    const q = qrcode(0, link.length > 300 ? 'L' : 'M'); q.addData(link); q.make();
    qrBox.innerHTML = q.createSvgTag({cellSize: 3, margin: 0, scalable: true});
  } catch {}
  qrBox.append(h('small', {text: t('hwSheetOnline')}));
  el.append(h('header', {},
    h('div', {}, h('p', {class: 'hw-sheet-club', text: t('club')}), h('h1', {text: hwTitle(set)}),
      h('p', {text: [set.custom ? t('hwFromLink') : t('hwTitle'), longDate(set.date)].filter(Boolean).join(' · ')}),
      h('p', {class: 'hw-sheet-name', text: t('hwSheetName') + ': ______________________'})),
    qrBox));
  el.append(h('div', {class: 'hw-sheet-grid'}, ...set.positions.map((p, k) => {
    const side = p[0].endsWith(' b') ? 'b' : 'w';
    return h('figure', {}, h('figcaption', {}, h('b', {text: (k + 1) + '. '}), t('task_' + taskOf(set, p)) + ' · ' + t(side === 'w' ? 'sideW' : 'sideB') + (p[1] ? ' · № ' + p[1] : '')),
      printBoard(p[0], side === 'b'), h('p', {class: 'hw-sheet-line', text: t('hwSheetAnswer') + ': ______________'}));
  })));
  if (answers) el.append(h('p', {class: 'hw-sheet-answers'}, h('b', {text: t('hwAnswers') + ': '}),
    ...set.positions.map((p, k) => h('span', {}, (k + 1) + '. ', h('bdi', {dir: 'ltr', text: sheetAnswer(set, p) || '?'})))));
  return el;
}
// every built-in position on paper, with the book's number and solution, for the coach to confirm the transcription
function verifySheet() {
  const total = HOMEWORK.reduce((a, x) => a + x.positions.length, 0);
  const el = h('section', {class: 'hw-sheet hw-verify', dir: lang === 'he' ? 'rtl' : 'ltr', lang},
    h('header', {}, h('div', {}, h('p', {class: 'hw-sheet-club', text: t('club')}), h('h1', {text: t('hwVerifyTitle')}),
      h('p', {text: t('hwTitle') + ' · ' + t('hwStats', {d: longDate(HOMEWORK[0].date), sets: HOMEWORK.length, n: total})}),
      h('p', {class: 'hw-sheet-name', text: t('hwVerifyNote')}))));
  for (const set of HOMEWORK) el.append(h('section', {class: 'hw-verify-set'},
    h('h2', {text: [longDate(set.date), hwTitle(set), set.range ? t('hwRange', {r: set.range}) : ''].filter(Boolean).join(' · ')}),
    h('div', {class: 'hw-sheet-grid'}, ...set.positions.map((p, k) => {
      const side = p[0].endsWith(' b') ? 'b' : 'w';
      return h('figure', {}, h('figcaption', {}, h('b', {text: (k + 1) + '. '}), (p[1] ? '№ ' + p[1] + ' · ' : '') + t('task_' + taskOf(set, p)) + ' · ' + t(side === 'w' ? 'sideW' : 'sideB')),
        printBoard(p[0], side === 'b'), h('p', {class: 'hw-sheet-line'}, h('bdi', {dir: 'ltr', text: sheetAnswer(set, p) || '?'}), '   ☐ ' + t('hwVerifyOk')));
    }))));
  return el;
}
// moving progress to another device: a link (and a QR code) that carries it, and the question on arrival

function coachReportData() {
  const r = rating.get(), log = logStore.get(), all = hwStore.all(), since = addDays(today(), -6), st = streak.get();
  const week = Object.entries(log.days).filter(([d]) => d >= since).reduce((a, [, x]) => ({hw: a.hw + (x.hw || 0), clean: a.clean + (x.clean || 0)}), {hw: 0, clean: 0});
  const games = log.games.filter(g => g.d >= since), reviewed = log.games.filter(g => 'b' in g).slice(-10);
  const sets = HOMEWORK.map(x => { const v = Object.values(all[x.id]?.r || {}); return [x.id, v.filter(y => y === 's' || y === 'm').length, v.filter(y => y === 's').length, x.positions.length]; }).filter(x => x[1]);
  const own = ownStore.all().map(o => linkSet(o.code)).filter(Boolean), ownSolved = own.reduce((a, x) => a + Object.values(all[x.id]?.r || {}).filter(y => y === 's' || y === 'm').length, 0);
  return {v: 1, k: 'report', d: today(), r: r.r, rd: Math.round(r.rd), n: r.n,
    w: week, g: {w: games.filter(g => g.res === 'w').length, d: games.filter(g => g.res === 'd').length, l: games.filter(g => g.res === 'l').length},
    e: {games: reviewed.length, hung: reviewed.reduce((a, g) => a + (g.hung || 0), 0), missed: reviewed.reduce((a, g) => a + (g.missed || 0), 0), b: reviewed.reduce((a, g) => a + (g.b || 0), 0)},
    hw: sets, own: [own.length, ownSolved, own.reduce((a, x) => a + x.positions.length, 0)], rep: repeatStore.due().length, s: [st.streak || 0, st.best || 0], c: [learnStore.done(), LESSONS.length], ch: learnLog.hard(3), cs: LESSONS.map(L => learnStore.stars(L.id).filter(Boolean).length),
    // the themes with the fewest clean first tries (five tries or more), weakest first (v178)
    tw: Object.entries(themeStat.get()).filter(([, v]) => v && v.a >= 5).map(([k, v]) => [k, Math.round(100 * v.c / v.a), v.a]).sort((a, b) => a[1] - b[1]).slice(0, 4)};
}
async function coachReportPanel() {
  const url = location.origin + location.pathname + '#report=' + await packLink(coachReportData());
  const share = navigator.share ? h('button', {type: 'button', class: 'ctl', onclick: () => navigator.share({title: t('pageTitle'), url}).catch(() => {})}, ic('external'), t('syncShare'))
    : h('a', {class: 'ctl', href: waLink(t('reportFor') + '\n' + url), target: '_blank', rel: 'noopener'}, ic('external'), t('syncShare'));
  return h('div', {class: 'hw-sync hw-report'}, h('p', {class: 'fine', text: t('reportLead')}),
    h('input', {type: 'text', readonly: true, dir: 'ltr', value: url, 'aria-label': t('reportTitle'), onfocus: e => e.target.select()}),
    h('div', {class: 'hw-share'}, h('button', {type: 'button', class: 'ctl strong', onclick: e => copyText(url, e.currentTarget)}, t('coachCopy')), share,
      h('button', {type: 'button', class: 'ctl', onclick: () => showReport(coachReportData())}, t('reportPreview'))));
}
// ---------- the coach's group table: pupils' summaries side by side, on the coach's device only ----------
const groupStore = {
  all() { try { const a = JSON.parse(localStorage.getItem('simba-group') || '[]'); return Array.isArray(a) ? a.filter(p => p && typeof p.name === 'string' && p.x && typeof p.x === 'object') : []; } catch { return []; } },
  save(a) { try { localStorage.setItem('simba-group', JSON.stringify(a.slice(0, 60))); } catch {} },
  // a newer summary under the same name replaces the older one
  // (the summary it replaces is kept as "before", to show what changed)
  put(name, x) { name = name.trim().slice(0, 40); if (!name) return false; const all = this.all(), old = all.find(p => p.name === name), a = all.filter(p => p.name !== name);
    a.push({name, x, ...(old && old.x.d !== x.d ? {prev: {d: old.x.d, r: old.x.r}} : old?.prev ? {prev: old.prev} : {})}); a.sort((p, q) => p.name.localeCompare(q.name, lang)); this.save(a); return true; },
  remove(name) { this.save(this.all().filter(p => p.name !== name)); }
};
function showGroup() {
  $('dialog.group-dialog')?.remove();
  const dlg = h('dialog', {class: 'sync-dialog group-dialog', dir: lang === 'he' ? 'rtl' : 'ltr'});
  const close = () => { dlg.close(); dlg.remove(); };
  const num = v => Math.max(0, Math.min(99999, Math.round(+v) || 0));
  const body = h('div', {class: 'group-body'});
  let sortBy = 'groupName', down = false;
  const SORT = {groupName: null, groupDate: p => p.x.d || '', reportRating: p => num(p.x.r), reportWeek: p => num(p.x.w?.hw), groupCourse: p => num(p.x.c?.[0]), groupRepeat: p => num(p.x.rep)};
  const stale = addDays(today(), -7);
  const paint = () => {
    const all = groupStore.all();
    if (SORT[sortBy]) all.sort((p, q) => { const a = SORT[sortBy](p), b = SORT[sortBy](q); return (a < b ? -1 : a > b ? 1 : 0) * (down ? -1 : 1); }); else if (down) all.reverse();
    const sheet = h('section', {class: 'group-sheet', dir: lang === 'he' ? 'rtl' : 'ltr', lang}, h('h2', {text: t('groupTitle') + ' · ' + longDate(today())}),
      all.length ? h('table', {class: 'report-table group-table'},
        h('thead', {}, h('tr', {}, ...['groupName', 'groupDate', 'reportRating', 'reportWeek', 'groupGames', 'reportErrors', 'groupCourse', 'groupRepeat'].map(k => h('th', {scope: 'col', 'aria-sort': sortBy === k ? (down ? 'descending' : 'ascending') : 'none'},
          k in SORT ? h('button', {type: 'button', class: 'th-sort', onclick: () => { if (sortBy === k) down = !down; else { sortBy = k; down = k !== 'groupName'; } paint(); }}, t(k), sortBy === k ? (down ? ' ▼' : ' ▲') : '') : t(k))), h('th', {class: 'no-print'}))),
        h('tbody', {}, ...all.map(({name, x, prev}) => h('tr', {class: x.d && x.d < stale ? 'stale' : ''},
          h('th', {scope: 'row', text: name}),
          h('td', {}, /^\d{4}-\d\d-\d\d$/.test(x.d) ? longDate(x.d, false) : '', x.d && x.d < stale ? h('small', {class: 'stale-note', text: ' ' + t('groupStale')}) : ''),
          h('td', {}, iso(num(x.r) + ' ± ' + Math.round(num(x.rd) / 10) * 10), prev && num(prev.r) !== num(x.r) ? h('small', {class: num(x.r) > num(prev.r) ? 'up' : 'down', text: ' ' + iso((num(x.r) > num(prev.r) ? '▲ +' : '▼ −') + Math.abs(num(x.r) - num(prev.r)))}) : ''),
          h('td', {text: t('groupWeekV', {s: num(x.w?.hw), c: num(x.w?.clean)})}),
          h('td', {text: iso('+' + num(x.g?.w) + ' =' + num(x.g?.d) + ' −' + num(x.g?.l))}),
          h('td', {text: num(x.e?.games) ? t('groupErrorsV', {hung: num(x.e.hung), missed: num(x.e.missed), n: num(x.e.games)}) : ''}),
          h('td', {text: Array.isArray(x.c) ? num(x.c[0]) + '/' + num(x.c[1]) : ''}),
          h('td', {text: String(num(x.rep))}),
          h('td', {class: 'no-print'}, h('button', {type: 'button', class: 'text-link', 'aria-label': t('groupRemove') + ': ' + name, onclick: () => { groupStore.remove(name); paint(); }}, '×'))))))
        : h('p', {class: 'fine', text: t('groupEmpty')}),
      h('p', {class: 'fine', text: t('groupLegend')}));
    body.replaceChildren(sheet, all.length ? h('button', {type: 'button', class: 'ctl', onclick: () => printOut(sheet.cloneNode(true))}, ic('book'), t('groupPrint')) : '');
  };
  // adding: a name and the pupil's link
  const nameIn = h('input', {type: 'text', maxlength: 40, placeholder: t('groupNamePh'), 'aria-label': t('groupName')});
  const linkIn = h('input', {type: 'text', dir: 'ltr', placeholder: '…#report=…', 'aria-label': t('groupLink')});
  const msg = h('p', {class: 'fine', role: 'status'});
  const add = async () => {
    const m = /#report=([zj][A-Za-z0-9_-]+)/.exec(linkIn.value), x = m ? await unpackLink(m[1], 8000) : null;
    if (!x || x.k !== 'report') { msg.textContent = t('groupBadLink'); return; }
    if (!groupStore.put(nameIn.value, x)) { msg.textContent = t('groupNeedName'); nameIn.focus(); return; }
    nameIn.value = ''; linkIn.value = ''; msg.textContent = ''; paint(); nameIn.focus();
  };
  const wipe = h('button', {type: 'button', class: 'text-link group-wipe', onclick: () => { if (wipe.dataset.sure) { groupStore.save([]); delete wipe.dataset.sure; wipe.textContent = t('groupWipe'); paint(); } else { wipe.dataset.sure = '1'; wipe.textContent = t('groupWipeSure'); } }}, t('groupWipe'));
  dlg.append(h('h2', {text: t('groupTitle')}), h('p', {class: 'fine', text: t('groupLead')}), h('p', {class: 'link-note', role: 'note', text: t('groupPrivacy')}),
    h('div', {class: 'group-add'}, nameIn, linkIn, h('button', {type: 'button', class: 'ctl strong', onclick: add}, t('groupAdd'))), msg, body,
    h('div', {class: 'hw-share'}, h('button', {type: 'button', class: 'ctl', onclick: close}, t('reportClose')), wipe));
  paint();
  document.body.append(dlg);
  try { dlg.showModal(); } catch { dlg.setAttribute('open', ''); }
}
// ---- homework from a pupil's weak spots: the summary names what goes wrong, the theme puzzles supply the positions ----
// which themes a summary points at (at most three)
function weakThemes(x) {
  const num = v => Math.max(0, Math.min(99999, Math.round(+v) || 0)), out = [], add = k => { if (k && !out.includes(k)) out.push(k); };
  // what the pupil's own theme training shows comes first: themes under 60% clean first tries
  for (const v of Array.isArray(x.tw) ? x.tw.slice(0, 4) : []) if (Array.isArray(v) && /^[a-zA-Z0-9]{3,24}$/.test(v[0]) && num(v[1]) < 60) add(v[0]);
  const games = num(x.e?.games);
  if (games && num(x.e.hung) >= games) add('hangingPiece');            // a piece left hanging in every reviewed game, on average
  if (games && num(x.e.missed) >= games) { add('fork'); add('pin'); }   // a tactic missed in every game, on average
  const BY_LESSON = {take: 'hangingPiece', guard: 'hangingPiece', check: 'mateIn1', mate: 'mateIn1', mates: 'mateIn1', stale: 'mateIn1'};
  for (const v of Array.isArray(x.ch) ? x.ch : []) add(BY_LESSON[LESSONS[num(v?.[0]) - 1]?.id]);
  if (!out.length) { add('mateIn1'); add('hangingPiece'); add('fork'); }
  return out.slice(0, 3);
}
// six positions near the pupil's rating, two or more per theme, as a homework draft
async function weakSet(x, rng = Math.random) {
  const themes = weakThemes(x), r = Math.max(400, Math.min(2800, Math.round(+x.r) || 800)), items = [], per = Math.ceil(6 / themes.length);
  for (const th of themes) {
    const near = [...await loadTheme(th)].sort((a, b) => Math.abs(a[3] - r) - Math.abs(b[3] - r)).slice(0, 14);
    for (let k = near.length - 1; k > 0; k--) { const j = Math.floor(rng() * (k + 1)); [near[k], near[j]] = [near[j], near[k]]; }
    for (const p of near.slice(0, per)) {
      try { const c = new Chess(p[1]), u = p[2].split(' ')[0]; c.move({from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4]});
        items.push([c.fen().split(' ').slice(0, 2).join(' '), th === 'mateIn1' ? 'm1' : th === 'mateIn2' ? 'm2' : 'a']); } catch {}
    }
  }
  return {themes, items: items.slice(0, 6)};
}
// what the coach sees when he opens the link
function showReport(x) {
  const num = v => Math.max(0, Math.min(99999, Math.round(+v) || 0));
  const dlg = h('dialog', {class: 'sync-dialog report-dialog', dir: lang === 'he' ? 'rtl' : 'ltr'});
  const close = () => { dlg.close(); dlg.remove(); };
  const row = (label, value) => h('tr', {}, h('th', {scope: 'row', text: label}), h('td', {text: value}));
  const sets = Array.isArray(x.hw) ? x.hw.slice(0, 40).map(([id, sv, c, n]) => { const set = homeworkById(String(id)); return set ? h('li', {text: t('hwMonthLine', {d: longDate(set.date, false), title: hwTitle(set), s: num(sv), n: num(n)}) + ' · ' + t('reportClean', {c: num(c)})}) : ''; }) : [];
  dlg.append(h('h2', {text: t('reportTitle')}), h('p', {class: 'fine', text: t('reportWhen', {d: longDate(/^\d{4}-\d\d-\d\d$/.test(x.d) ? x.d : today())})}),
    h('table', {class: 'report-table'}, h('tbody', {},
      row(t('reportRating'), iso(num(x.r) + ' ± ' + Math.round(num(x.rd) / 10) * 10)),
      row(t('reportWeek'), t('reportWeekV', {s: num(x.w?.hw), c: num(x.w?.clean)})),
      row(t('reportGames'), t('reportGamesV', {w: num(x.g?.w), d: num(x.g?.d), l: num(x.g?.l)})),
      row(t('reportErrors'), num(x.e?.games) ? t('reportErrorsV', {n: num(x.e.games), hung: num(x.e.hung), missed: num(x.e.missed)}) : t('reportNoReview')),
      row(t('reportOwn'), t('reportOwnV', {sets: num(x.own?.[0]), s: num(x.own?.[1]), n: num(x.own?.[2])})),
      row(t('reportRepeat'), String(num(x.rep))),
      Array.isArray(x.c) ? row(t('modeLearn'), t('learnProgress', {s: num(x.c[0]), n: num(x.c[1])})) : '',
      Array.isArray(x.cs) && x.cs.some(v => num(v)) ? h('tr', {class: 'report-course'}, h('th', {scope: 'row', text: t('reportLessons')}), h('td', {}, h('span', {class: 'course-cells'}, ...LESSONS.map((L, k) => { const got = Math.min(num(x.cs[k]), L.steps.length); return h('span', {class: 'course-cell' + (got >= L.steps.length ? ' full' : got ? ' part' : ''), title: (k + 1) + '. ' + pick(L.title, lang) + ': ' + got + '/' + L.steps.length, text: String(k + 1)}); })))) : '',
      Array.isArray(x.ch) && x.ch.length ? row(t('reportHard'), x.ch.slice(0, 3).filter(v => Array.isArray(v) && LESSONS[num(v[0]) - 1]).map(v => t('reportHardV', {title: pick(LESSONS[num(v[0]) - 1].title, lang), i: num(v[1]), n: num(v[2])})).join('; ')) : '',
      (() => { const tw = Array.isArray(x.tw) ? x.tw.filter(v => Array.isArray(v) && /^[a-zA-Z0-9]{3,24}$/.test(v[0])).slice(0, 4) : [];
        if (!tw.length) return '';
        const cell = h('td', {}), fill = d => cell.textContent = tw.map(v => t('reportThemeV', {name: d?.info[v[0]] ? pick(d.info[v[0]].name, lang) : v[0], p: num(v[1]), n: num(v[2])})).join('; ');
        fill(X.THEME_DATA); if (!X.THEME_DATA) loadThemes().then(fill);
        return h('tr', {}, h('th', {scope: 'row', text: t('reportThemes')}), cell); })(),
      row(t('reportStreak'), t('reportStreakV', {s: num(x.s?.[0]), b: num(x.s?.[1])})))),
    sets.length ? h('h3', {text: t('hwTitle')}) : '', sets.length ? h('ul', {class: 'report-sets'}, ...sets) : '',
    h('p', {class: 'fine', text: t('reportNote')}), h('p', {class: 'fine report-trust', text: t('reportTrust')}),
    (() => { const nm = h('input', {type: 'text', maxlength: 40, placeholder: t('groupNamePh'), 'aria-label': t('groupName')});
      return h('div', {class: 'group-add report-add'}, nm, h('button', {type: 'button', class: 'ctl', onclick: () => { if (groupStore.put(nm.value, x)) { close(); showGroup(); } else nm.focus(); }}, t('groupAddThis'))); })(),
    (() => { const msg = h('p', {class: 'fine', role: 'status', text: t('weakWhy')});
      return h('div', {class: 'weak-box'}, h('button', {type: 'button', class: 'ctl', 'data-weak': '', onclick: async e => {
        const btn = e.currentTarget; btn.disabled = true; msg.textContent = t('loading');
        try {
          const [set, data] = await Promise.all([weakSet(x), loadThemes()]);
          if (!set.items.length) throw new Error('empty');
          // the title names the themes, as many as fit whole into the sixty characters a link's title may have
          const names = set.themes.map(k => data?.info?.[k] ? pick(data.info[k].name, lang) : k);
          let title = ''; for (let n = names.length; n > 0 && !title; n--) { const x = t('weakSetTitle', {themes: names.slice(0, n).join(', ')}); if (x.length <= 60 || n === 1) title = x.slice(0, 60); }
          coachDraft.save({...coachDraft.get(), title, date: today(), items: set.items});
          close(); setMode('coach');
        } catch { msg.textContent = t('loadFailed'); btn.disabled = false; }
      }}, ic('hint'), t('weakMake')), msg); })(),
    h('div', {class: 'hw-share'}, h('button', {type: 'button', class: 'ctl strong', onclick: close}, t('reportClose'))));
  document.body.append(dlg);
  try { dlg.showModal(); } catch { dlg.setAttribute('open', ''); }
  // start at the top (the dialog focuses its button, at the bottom, on a small screen)
  const title = dlg.querySelector('h2'); title.tabIndex = -1; title.focus({preventScroll: true}); dlg.scrollTop = 0;
}

class CoachController {
  constructor() {
    app.dataset.phase = 'puzzle';
    const d = coachDraft.get();
    this.title = typeof d.title === 'string' ? d.title : ''; this.date = /^\d{4}-\d\d-\d\d$/.test(d.date || '') ? d.date : today();
    this.task = TASKS.includes(d.task) ? d.task : 'm1'; this.side = d.side === 'b' ? 'b' : 'w';
    this.cells = Array.isArray(d.cells) && d.cells.length === 64 ? d.cells : EMPTY_CELLS();
    this.items = Array.isArray(d.items) ? d.items.filter(x => Array.isArray(x) && legalFen(x[0])) : [];
    this.tool = 'wq';
    head.replaceChildren(h('p', {class: 'kicker', text: t('hwTitle')}), h('h2', {class: 'question', text: t('coachTitle')}), h('p', {class: 'meta', text: t('coachLead')}),
      // everything a coach uses, in one place
      h('p', {class: 'fine coach-all', text: t('coachAll') + ' ' + t('appVersion', {v: APP_VERSION})}),
      h('p', {class: 'coach-tools'}, h('button', {type: 'button', class: 'ctl', onclick: showGroup}, ic('chart'), t('groupTitle')), h('button', {type: 'button', class: 'ctl', onclick: () => setMode('rep')}, ic('book'), t('repTitle')),
        h('button', {type: 'button', class: 'ctl', onclick: async () => printOut(await verifySheet())}, ic('medal'), t('hwVerify')), h('button', {type: 'button', class: 'ctl', onclick: () => setMode('hw')}, ic('calendar'), t('hwArchive'))));
    $('#board-controls').replaceChildren();
    this.msg = h('div', {class: 'feedback', role: 'status'});
    this.render();
  }
  destroy() { this.gone = true; bot.cancel(); board.clearArrows(); }
  store() { coachDraft.save({title: this.title, date: this.date, task: this.task, side: this.side, cells: this.cells, items: this.items}); }
  fen() { return cellsFen(this.cells, this.side); }
  preview() {
    board.clearArrows();
    const c = new Chess();
    try { c.load(fullFen(this.fen()), {skipValidation: true}); } catch { return; }
    board.set({chess: c, orientation: this.side, interactive: false, mover: this.side, last: null});
  }
  say(text, kind = 'fine') { this.msg.replaceChildren(h('p', {class: kind, text})); }
  put(k) {
    const tool = this.tool;
    if (tool === 'x' || this.cells[k] === tool) this.cells[k] = '';
    else {
      if (tool[1] === 'k') this.cells = this.cells.map(c => c === tool ? '' : c);   // one king a side: a new one moves it
      this.cells[k] = tool;
    }
    this.store(); this.grid.replaceWith(this.grid = this.makeGrid()); this.grid.querySelectorAll('button')[k]?.focus(); this.preview();
  }
  makeGrid() {
    return h('div', {class: 'coach-grid', dir: 'ltr', role: 'group', 'aria-label': t('boardLabel')}, ...this.cells.map((c, k) => {
      const r = k >> 3, f = k & 7, sq = 'abcdefgh'[f] + (8 - r);
      const b = h('button', {type: 'button', class: 'sq' + ((r + f) % 2 ? ' dark' : ''), 'aria-label': sq + (c ? ' ' + pieceLabel({type: c[1], color: c[0]}, lang) : ''), onclick: () => this.put(k)});
      if (c) b.innerHTML = pieceSVG(c);
      return b;
    }));
  }
  render() {
    const field = (label, input) => h('label', {class: 'coach-field'}, h('span', {text: label}), input);
    const title = h('input', {type: 'text', maxlength: '80', value: this.title, placeholder: t('modeHw'), oninput: e => { this.title = e.target.value; this.store(); this.links(); }});
    const date = h('input', {type: 'date', value: this.date, onchange: e => { this.date = e.target.value; this.store(); this.links(); }});
    const task = h('select', {onchange: e => { this.task = e.target.value; this.store(); }}, ...TASKS.map(k => h('option', {value: k, selected: k === this.task}, t('task_' + k))));
    const sides = h('div', {class: 'coach-sides', role: 'radiogroup', 'aria-label': t('coachTask')}, ...['w', 'b'].map(s => h('button', {type: 'button', role: 'radio', class: 'chip', 'aria-checked': String(this.side === s),
      onclick: () => { this.side = s; this.store(); this.render(); }}, h('span', {class: 'side-chip ' + s, 'aria-hidden': 'true'}), t(s === 'w' ? 'sideW' : 'sideB'))));
    const tools = h('div', {class: 'coach-tools', role: 'radiogroup', 'aria-label': t('coachTool')}, ...['wk', 'wq', 'wr', 'wb', 'wn', 'wp', 'bk', 'bq', 'br', 'bb', 'bn', 'bp', 'x'].map(c => {
      const b = h('button', {type: 'button', role: 'radio', class: 'coach-tool', 'aria-checked': String(this.tool === c), 'aria-label': c === 'x' ? t('coachErase') : pieceLabel({type: c[1], color: c[0]}, lang),
        onclick: () => { this.tool = c; for (const x of tools.children) x.setAttribute('aria-checked', String(x === b)); }});
      if (c === 'x') b.textContent = '✕'; else b.innerHTML = pieceSVG(c);
      return b;
    }));
    const fenIn = h('input', {type: 'text', dir: 'ltr', placeholder: 'FEN', 'aria-label': t('coachFen')});
    this.grid = this.makeGrid();
    this.list = h('div', {class: 'coach-list'});
    this.linkBox = h('div', {class: 'coach-link'});
    panel.replaceChildren(h('section', {class: 'coach'},
      h('details', {class: 'hw-coach coach-how', open: !this.items.length}, h('summary', {text: t('coachHowTitle')}),
        h('ol', {}, ...['coachHow1', 'coachHow2', 'coachHow3', 'coachHow4', 'coachHow5', 'coachHow6'].map(k => h('li', {text: t(k)})))),
      h('div', {class: 'coach-row'}, field(t('coachName'), title), field(t('coachDate'), date)),
      field(t('coachTask'), task), sides, tools, this.grid,
      h('div', {class: 'coach-row'},
        h('button', {type: 'button', class: 'ctl', onclick: () => { this.cells = EMPTY_CELLS(); this.store(); this.grid.replaceWith(this.grid = this.makeGrid()); this.preview(); }}, t('coachClear')),
        h('label', {class: 'coach-fen'}, h('span', {class: 'fine', text: t('coachFen')}), fenIn),
        h('button', {type: 'button', class: 'ctl', onclick: () => this.loadFen(fenIn.value)}, t('coachLoad'))),
      h('button', {type: 'button', class: 'ctl strong', onclick: () => this.add()}, ic('plus'), t('coachAdd')),
      this.msg, this.list, this.linkBox,
      h('button', {type: 'button', class: 'text-link', onclick: () => setMode('hw')}, t('hwArchive'))));
    this.renderList(); this.links(); this.preview();
  }
  loadFen(text) {
    const [b, s] = String(text).trim().split(/\s+/);
    const cells = b && fenCells(b);
    if (!cells) return this.say(t('coachIllegal'), 'wrong');
    this.cells = cells; if (s === 'w' || s === 'b') this.side = s;
    this.store(); this.render();
  }
  async add() {
    if (this.busy) return;
    const fen = this.fen();
    if (this.cells.filter(c => c === 'wk').length !== 1 || this.cells.filter(c => c === 'bk').length !== 1) return this.say(t('coachKings'), 'wrong');
    const c = legalFen(fen);
    if (!c) return this.say(t('coachIllegal'), 'wrong');
    let info;
    if (this.task === 'm1') {
      const mates = matesIn1(c).map(x => x.san);
      if (!mates.length) return this.say(t('coachNoMate'), 'wrong');
      info = t('coachMates', {m: mates.join(', ')});
    } else if (this.task === 'm2') {
      const keys = keysIn2(c, 4).map(x => x.san), m1 = matesIn1(c).map(x => x.san);
      if (!keys.length) return this.say(t('coachNoMate2'), 'wrong');
      info = t('coachKeys', {m: keys.join(', ')}) + (m1.length ? ' ' + t('coachAlsoM1', {m: m1.join(', ')}) : '');
    } else {
      this.busy = true; this.say(t('hwChecking'), 'hint-text');
      let r; try { r = await bot.ask(c.fen(), 'master', []); } catch { this.busy = false; return; } finally { this.busy = false; }
      if (X.controller !== this || !r?.move) return;
      const s = r.score, score = Math.abs(s) > 20000 ? (s > 0 ? '+#' : '−#') : (s > 0 ? '+' : s < 0 ? '−' : '') + (Math.abs(s) / 100).toFixed(1);
      info = t('coachBest', {m: sanOf(c.fen(), r.move), s: score});
      board.arrow(r.move.slice(0, 2), r.move.slice(2, 4));
    }
    this.items.push([fen, this.task]); this.store();
    this.say(t('coachAdded') + ' ' + info, 'right');
    this.renderList(); this.links();
  }
  renderList() {
    this.list.replaceChildren(h('h3', {text: t('coachList', {n: this.items.length})}),
      this.items.length ? h('ol', {class: 'coach-items'}, ...this.items.map(([fen, task], k) => h('li', {},
        miniBoard(fen, {flipped: fen.endsWith(' b'), label: t('hwPos', {i: k + 1, n: this.items.length})}),
        h('span', {}, h('strong', {text: (k + 1) + '. ' + t('task_' + task)}), h('small', {text: t(fen.endsWith(' w') ? 'sideW' : 'sideB')})),
        h('button', {type: 'button', class: 'text-link', onclick: () => { this.items.splice(k, 1); this.store(); this.renderList(); this.links(); }}, t('coachRemove'))))) : h('p', {class: 'fine', text: t('coachEmpty')}));
  }
  // the coach's signature: a key made on this device; its public line goes to the club, which adds it to the game
  keyBox() {
    const k = coachKey.get(), box = h('details', {class: 'hw-sync-box sign-box'}, h('summary', {text: t('signTitle')}));
    const body = h('div', {class: 'hw-sync'}, h('p', {class: 'fine', text: t(k ? 'signHave' : 'signLead')}));
    if (!canSign()) body.append(h('p', {class: 'fine', text: t('signNoCrypto')}));
    else if (k) body.append(h('input', {type: 'text', readonly: true, dir: 'ltr', class: 'sign-pub', value: k.pub, 'aria-label': t('signPub'), onfocus: e => e.target.select()}),
      h('div', {class: 'hw-share'}, h('button', {type: 'button', class: 'ctl strong', onclick: e => copyText(k.pub, e.currentTarget)}, t('signCopy')),
        (() => { const b = h('button', {type: 'button', class: 'text-link', onclick: () => { if (b.dataset.sure) { coachKey.drop(); this.links(); } else { b.dataset.sure = '1'; b.textContent = t('signDropSure'); } }}, t('signDrop')); return b; })()));
    else body.append(h('div', {class: 'hw-share'}, h('button', {type: 'button', class: 'ctl', 'data-make-key': '', onclick: async () => { await coachKey.make(); this.links(); }}, ic('medal'), t('signMake'))));
    box.append(body); return box;
  }
  async links() {
    if (!this.items.length) return this.linkBox.replaceChildren();
    const code = await coachKey.signed(encodeSet({title: this.title.trim(), date: this.date, positions: this.items}));
    const url = location.origin + location.pathname + '#hw=' + code;
    const text = t('coachInvite', {title: this.title.trim() || t('modeHw')}) + '\n' + url;
    this.linkBox.replaceChildren(h('h3', {text: t('coachLink')}),
      h('input', {type: 'text', readonly: true, dir: 'ltr', value: url, 'aria-label': t('coachLink'), onfocus: e => e.target.select()}),
      h('div', {class: 'hw-share'},
        h('button', {type: 'button', class: 'ctl strong', onclick: e => copyText(url, e.currentTarget)}, t('coachCopy')),
        h('a', {class: 'ctl', href: waLink(text), target: '_blank', rel: 'noopener'}, ic('external'), t('coachWa')),
        h('button', {type: 'button', class: 'ctl', onclick: () => setMode('hw', {puzzle: 'link:' + code})}, t('coachTry'))),
      h('p', {class: 'fine sign-state', text: t(code.includes('.') ? 'signOn' : 'signOff')}), this.keyBox());
  }
}

// training by theme: puzzle sets per tactic (Lichess, CC0) and what each tactic means; progress kept in this browser

return {CoachController, showReport, homeworkSheet, coachReportPanel, verifySheet};
};
