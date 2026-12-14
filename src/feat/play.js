// Part of the game loaded on demand: play (see PARTS in app.js). It imports nothing from the page:
// everything shared comes in through X, and what the page needs back is returned at the end.
// chess.js history() undoes and replays the whole game. For live matches,
// retain the Move records chess.js already produces. Keep the public API's
// fresh arrays and Move prototypes, including isCapture() etc. No global patch.
function mobileMatch(Chess) {
  const records = new WeakMap();
  const copy = move => Object.assign(Object.create(Object.getPrototypeOf(move)), move);
  return class extends Chess {
    move(...args) {
      const m = super.move(...args);
      const line = records.get(this);
      if (line) line.push(copy(m));
      return m;
    }
    undo() {
      const m = super.undo();
      if (m) records.get(this)?.pop();
      return m;
    }
    // load, reset and loadPgn go through clear in chess.js. A position
    // edited outside normal play is read back from the engine on demand.
    clear(...args) { records.delete(this); return super.clear(...args); }
    put(...args) { records.delete(this); return super.put(...args); }
    remove(...args) { records.delete(this); return super.remove(...args); }
    setCastlingRights(...args) { records.delete(this); return super.setCastlingRights(...args); }
    history({verbose = false} = {}) {
      let line = records.get(this);
      if (!line) records.set(this, line = super.history({verbose: true}));
      return verbose ? line.map(copy) : line.map(m => m.san);
    }
  };
}

// Keep completed move pairs and only lay out the changed suffix. Compare
// the moves themselves so a branch at the same ply can't leave stale SAN.
function mobileRows(play, hist, h, figurine) {
  const list = play.movesList;
  if (play.renderedList !== list) {
    play.renderedList = list;
    play.renderedSan = [];
  }
  const prev = play.renderedSan;
  let common = 0;
  while (common < hist.length && hist[common] === prev[common]) common++;
  if (common === hist.length && common === prev.length) return;
  const keep = Math.floor(common / 2);
  list.querySelector('.fresh')?.classList.remove('fresh');
  while (list.children.length > keep) list.removeChild(list.lastChild);
  for (let i = keep; i * 2 < hist.length; i++) {
    list.append(h('li', {}, h('b', {text: (i + 1) + '.'}), figurine(hist[i * 2], 'w'), hist[i * 2 + 1] ? figurine(hist[i * 2 + 1], 'b') : ''));
  }
  list.scrollTop = list.scrollHeight;
  if (hist.length > prev.length) list.querySelector('li:last-child span:last-child')?.classList.add('fresh');
  play.renderedSan = hist;
  play.listCount = hist.length;
}

export default X => {
const {cityEarn, $, banner, Cancelled, Chess, HUMAN_MAX, HUMAN_MIN, THUMB, alertsFor, announce, app, badges, board, bot, catPop, clearResult, explainText, figurine, flyCapture, gameId, h, head, hideHud, humanElo, ic, lang, levelElo, loadEco, logStore, longDate, moveWords, openReview, openReviewT, openingInfo, panel, rating, renderHud, repStore, respect, seenOpenings, sheetToSan, showNextSteps, showOpening, showResult, simbaLineMove, simbaNap, simbaPeek, sound, stopReview, t, tweakFor, voice, winStore} = X;
function parseGame(text) {
  if (String(text || '').length > 20000) return null;
  const src = sheetToSan(String(text || '')).trim();
  if (!src) return null;
  const c = new Chess();
  try { c.loadPgn(src); } catch {
    // plain moves, with or without numbers
    c.reset();
    for (const tok of src.replace(/\{[^}]*\}/g, ' ').split(/\s+/)) { const m = tok.replace(/^\d+\.+/, '').replace(/[?!]+$/, ''); if (!m || /^(1-0|0-1|1\/2-1\/2|\*)$/.test(m)) continue; try { c.move(m); } catch { return null; } }
  }
  // (a real game is never this long; a huge paste would only stall the review)
  if (c.history().length < 4 || c.history().length > 400) return null;
  const res = /(1-0|0-1|1\/2-1\/2)\s*$/.exec(src)?.[1] || c.header?.().Result || '';
  return {chess: c, result: ['1-0', '0-1', '1/2-1/2'].includes(res) ? res : ''};
}
// Drop both the lookup and its UI from store bundles even if the native
// bridge fails to initialise. The runtime check also covers embedded pages.
const storeBundle = typeof __SIMBA_NATIVE__ !== 'undefined' && __SIMBA_NATIVE__;
const Match = storeBundle ? mobileMatch(Chess) : Chess;
async function lichessGames(nick) {
  if (storeBundle || X.IN_APP) return [];
  const r = await fetch('https://lichess.org/api/games/user/' + encodeURIComponent(nick) + '?max=8&moves=true', {headers: {Accept: 'application/x-ndjson'}});
  if (!r.ok) throw new Error(String(r.status));
  return (await r.text()).split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch { return null; } })
    .filter(g => g && g.variant === 'standard' && typeof g.moves === 'string' && g.moves.split(' ').length >= 8);
}
function ownGamesBox(play) {
  const msg = h('p', {class: 'fine', role: 'status'});
  const area = h('textarea', {rows: 5, dir: 'ltr', spellcheck: false, placeholder: '1. e4 e5 2. Nf3 Nc6 3. Bc4 …', 'aria-label': t('ownGamePaste')});
  const side = h('select', {'aria-label': t('yourColour')}, h('option', {value: 'w', text: t('ownGameWhite')}), h('option', {value: 'b', text: t('ownGameBlack')}));
  const open = (g, colour, label) => { const lost = colour === 'w' ? '0-1' : '1-0'; play.importGame(g.chess, colour, label, g.result === '1/2-1/2' ? 'd' : g.result === lost ? 'l' : g.result ? 'w' : ''); };
  const box = h('details', {class: 'own-box'}, h('summary', {text: t('ownGameTitle')}), h('p', {class: 'fine', text: t('ownGameLead')}),
    area, h('div', {class: 'hw-share'}, side, h('button', {type: 'button', class: 'ctl strong', onclick: () => { const g = parseGame(area.value); if (!g) { msg.textContent = t('ownGameBad'); return; } open(g, side.value, t('ownGameLabel')); }}, ic('chart'), t('ownGameReview'))));
  if (storeBundle || X.IN_APP) { box.append(msg); return box; }
  const nick = h('input', {type: 'text', maxlength: 30, dir: 'ltr', autocomplete: 'off', placeholder: 'lichess', 'aria-label': t('ownGameNick')});
  try { nick.value = sessionStorage.getItem('simba-lichess') || ''; } catch {}
  const list = h('ul', {class: 'own-games'});
  const load = async () => {
    const name = nick.value.trim(); if (!/^[A-Za-z0-9_-]{2,30}$/.test(name)) { msg.textContent = t('ownGameNickBad'); return; }
    msg.textContent = t('loading'); list.replaceChildren();
    let games; try { games = await lichessGames(name); } catch { msg.textContent = t('ownGameNet'); return; }
    try { sessionStorage.setItem('simba-lichess', name); } catch {}
    msg.textContent = games.length ? '' : t('ownGameNone');
    list.replaceChildren(...games.map(g => {
      const white = (g.players?.white?.user?.name || '').toLowerCase() === name.toLowerCase(), colour = white ? 'w' : 'b';
      const res = !g.winner ? '1/2-1/2' : g.winner === 'white' ? '1-0' : '0-1', mine = !g.winner ? '½' : (g.winner === 'white') === white ? '1' : '0';
      const when = g.createdAt ? longDate(new Date(g.createdAt).toISOString().slice(0, 10), false) : '';
      return h('li', {}, h('button', {type: 'button', class: 'hw-item', onclick: () => { const p = parseGame(g.moves + ' ' + res); if (p) open(p, colour, 'Lichess · ' + when); }},
        h('span', {class: 'hw-what'}, h('strong', {text: t(white ? 'ownGameWhite' : 'ownGameBlack') + ' · ' + (g.speed || '')}), h('small', {text: when + ' · ' + t('ownGameMoves', {n: Math.ceil(g.moves.split(' ').length / 2)})})),
        h('span', {class: 'hw-count', text: mine})));
    }));
  };
  box.append(
    h('p', {class: 'fine own-sep', text: t('ownGameOr')}),
    h('div', {class: 'group-add'}, nick, h('button', {type: 'button', class: 'ctl', onclick: load}, t('ownGameLoad'))), h('p', {class: 'fine', text: t('ownGamePrivacy')}), list, msg);
  return box;
}
class PlayController {
  constructor() {
    loadEco(); // opening names and ideas, for the tag over the board and the review
    this.settings = this.settings || {colour: 'w', level: 'novice'};
    try { Object.assign(this.settings, JSON.parse(sessionStorage.getItem('simba-settings') || '{}')); } catch {}
    this.token = 0;
    bot.ensure(); // start downloading the engine while the player chooses
    this.showSetup();
  }
  destroy() { this.token++; bot.cancel(); stopReview(); simbaPeek(false); board.setAlerts(null); this.clockStop(); }
  showSetup() {
    this.token++; bot.cancel(); stopReview(); board.setAlerts(null); this.clockStop(); this.clock = null;
    if (storeBundle) { delete app.dataset.result; this.napWatch(false); }
    hideHud(); clearResult();
    this.chess = new Chess();
    board.set({chess: this.chess, orientation: this.settings.colour === 'b' ? 'b' : 'w', interactive: false, mover: 'w', last: null});
    board.clearMarks();
    const me = rating.get(), suggest = rating.known() ? rating.suggest(me.r) : null;
    const choice = (name, value, label, sub) => h('label', {class: 'choice'},
      h('input', {type: 'radio', name, value, checked: this.settings[name] === value}),
      h('span', {}, h('strong', {text: label}, name === 'level' && value === suggest ? h('em', {class: 'suggest-tag', text: t('suggested')}) : null), sub ? h('small', {text: sub}) : null),
      name === 'level' && THUMB[value] ? h('img', {class: 'lvl-face', src: THUMB[value], alt: '', width: 56, height: 56, loading: 'lazy', decoding: 'async'}) : null);
    // the strength ladder: any rating from 500 to 1700 for the Simba who plays like a person
    const start = this.settings.human || (this.settings.level === 'club' ? 1200 : 700);
    const ladderOut = h('output', {class: 'ladder-value', text: String(start)});
    const ladderIn = h('input', {type: 'range', name: 'humanRange', min: HUMAN_MIN, max: HUMAN_MAX, step: 50, value: start, 'aria-label': t('ladder'),
      oninput: e => { const v = +e.target.value; ladderOut.textContent = String(v); form.dataset.human = String(v); form.querySelector(`input[name=level][value=${v < 1000 ? 'novice' : 'club'}]`).checked = true; }});
    const at = v => `left:${((v - HUMAN_MIN) / (HUMAN_MAX - HUMAN_MIN) * 100).toFixed(1)}%`, mine = rating.known() ? rating.get().r : 0;
    const scale = h('div', {class: 'ladder-scale', 'aria-hidden': 'true'}, ...[[700, t('novice')], [1200, t('club_')], [1600, t('ladderRank')]].map(([v, name]) => h('span', {style: at(v)}, h('b', {text: String(v)}), name)),
      mine >= HUMAN_MIN && mine <= HUMAN_MAX ? h('span', {class: 'me', style: at(mine)}, h('b', {text: '▲'}), t('ladderYou')) : '');
    const ladder = h('div', {class: 'ladder'}, h('label', {}, h('span', {}, h('strong', {text: t('ladder')}), ' ', ladderOut), ladderIn), scale, h('small', {text: rating.known() ? t('ladderSub', {r: rating.get().r}) : t('ladderSubNew')}));
    const form = h('form', {class: 'setup', onsubmit: e => {
      e.preventDefault();
      const data = new FormData(form);
      this.settings = {colour: data.get('colour'), level: data.get('level'), gmElo: data.get('gmElo') || 'max', adaptive: data.get('adaptive') === 'on', threats: data.get('threats') === 'on', thoughts: data.get('thoughts') === 'on',
        human: ['novice', 'club'].includes(data.get('level')) && form.dataset.human ? +form.dataset.human : null, clock: data.get('clock') || 'none'};
      try { sessionStorage.setItem('simba-settings', JSON.stringify(this.settings)); } catch {}
      this.start();
    }},
      h('fieldset', {}, h('legend', {text: t('yourColour')}),
        h('div', {class: 'choices three'},
          choice('colour', 'w', t('white')), choice('colour', 'b', t('black')), choice('colour', 'random', t('random')))),
      h('fieldset', {}, h('legend', {text: t('level')}),
        h('div', {class: 'choices'},
          choice('level', 'novice', t('novice'), t('noviceSub')),
          choice('level', 'club', t('club_'), t('clubSub')),
          ladder,
          choice('level', 'expert', t('expert'), t('expertSub')),
          choice('level', 'master', t('master'), t('masterSub')),
          choice('level', 'gm', t('gm'), t('gmSub')),
          h('div', {class: 'gm-elo', role: 'radiogroup', 'aria-label': t('gmStrength')}, ...['1800', '2200', '2400', 'max'].map(v => h('label', {class: 'pill'},
            h('input', {type: 'radio', name: 'gmElo', value: v, checked: (this.settings.gmElo || 'max') === v, onchange: () => { form.querySelector('input[name=level][value=gm]').checked = true; }}),
            h('span', {text: v === 'max' ? t('gmMax') : v}))))),
        h('p', {class: 'gm-credit'}, h('a', {href: 'https://github.com/nmrugg/stockfish.js', target: '_blank', rel: 'noopener', text: t('gmCredit')}))),
      h('fieldset', {}, h('legend', {text: t('clockTitle')}),
        h('div', {class: 'choices four'}, ...[['none', t('clockNone')], ['15+10', '15+10'], ['10+0', '10+0'], ['5+3', '5+3']].map(([v, label]) => h('label', {class: 'choice small'},
          h('input', {type: 'radio', name: 'clock', value: v, checked: (this.settings.clock || 'none') === v}), h('span', {}, h('strong', {text: label}))))),
        h('p', {class: 'fine', text: t('clockSub')})),
      h('div', {class: 'my-rating'},
        h('p', {title: t('ratingSure')}, h('strong', {text: rating.known() ? t('yourRating', {r: me.r, d: rating.spread(me)}) : t('ratingNew')}), h('small', {text: t('ratingLocal')})),
        h('label', {class: 'adapt'}, h('input', {type: 'checkbox', name: 'adaptive', checked: this.settings.adaptive !== false}),
          h('span', {}, h('strong', {text: t('adaptive')}), h('small', {text: t('adaptiveSub')}))),
        h('label', {class: 'adapt threat-opt'}, h('input', {type: 'checkbox', name: 'threats', checked: this.settings.threats !== false}),
          h('span', {}, h('strong', {}, h('i', {class: 'alert-key danger', 'aria-hidden': 'true'}), h('i', {class: 'alert-key free', 'aria-hidden': 'true'}), t('threatMap')), h('small', {text: t('threatMapSub')}))),
        h('label', {class: 'adapt'}, h('input', {type: 'checkbox', name: 'thoughts', checked: this.settings.thoughts !== false}),
          h('span', {}, h('strong', {text: t('thoughts')}), h('small', {text: t('thoughtsSub')})))),
      h('button', {type: 'submit', class: 'primary big', text: t('start')}));
    if (this.settings.human) form.dataset.human = String(this.settings.human);
    form.addEventListener('change', e => {
      // choosing the Beginner or Club card by hand puts the slider back on that level's own rating
      if (e.target.name === 'level') { const v = e.target.value === 'novice' ? 700 : e.target.value === 'club' ? 1200 : 0; delete form.dataset.human; if (v) { ladderIn.value = v; ladderOut.textContent = String(v); } }
      const c = new FormData(form).get('colour');
      board.set({orientation: c === 'b' ? 'b' : 'w'});
    });
    app.dataset.phase = 'setup'; delete app.dataset.level; board.setTension(null);
    head.replaceChildren(h('h2', {class: 'panel-title', text: t('modePlay')}));
    panel.replaceChildren(form, ownGamesBox(this));
    $('#board-controls').replaceChildren();
  }
  start(from = null) {
    if (storeBundle) {
      delete app.dataset.result;
      this.rehearsal = this.taskDone = false;
    }
    this.played = null; this.gmDown = bot.sfDown && this.settings.level === 'gm';
    this.token++; bot.cancel(); stopReview();
    // from = {fen, colour, label}: a game of the tournament continued against Simba from a chosen move
    this.from = from;
    this.colour = from ? from.colour : this.settings.colour === 'random' ? (Math.random() < .5 ? 'w' : 'b') : this.settings.colour;
    // a won position is played out against a Simba who defends properly
    this.level = from?.win ? 'expert' : this.settings.level;
    if (storeBundle) this.chess = new Match(from?.fen);
    else this.chess = from ? new Chess(from.fen) : new Chess();
    this.over = null; this.rated = false; this.ratingChange = null; this.lastScore = undefined;
    $('#next-steps').hidden = true;
    clearResult(); board.clearArrows();
    this.clockStart();
    const ev = $('.eval-bar'); ev.hidden = false; ev.style.setProperty('--p', '50%'); ev.querySelector('.eval-num')?.remove();
    board.set({chess: this.chess, orientation: this.colour, interactive: true, mover: this.colour, last: null});
    this.status = h('p', {class: 'status', role: 'status'});
    // first Grandmaster game: show how much of the engine has arrived instead of a silent wait
    // while Stockfish thinks, the status line shows how deep it has already looked
    bot.onDepth = d => { if (X.controller !== this || this.chess.turn() === this.colour) return; const el = this.status.querySelector('.thinking'); if (el && d && d < 100) { el.textContent = t('thinkingDepth', {d}); el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); } };
    bot.onDown = () => { if (X.controller !== this || this.level !== 'gm') return; this.gmDown = true; banner(t('gmDown'), t('gmDownSub'), 'seen'); this.update(); };
    bot.onLoad = p => { if (X.controller !== this) return; this.loadPct = p; this.status.classList.toggle('loading', p < 100); this.status.style.setProperty('--load', p + '%'); this.update(); };
    this.movesList = h('ol', {class: 'move-list', dir: 'ltr'});
    this.helped = false; this.evalHist = [0]; this.firedShown = false; this.mateShown = false; this.listCount = 0; this.lostStreak = 0; this.spark = h('div', {class: 'live-spark', 'aria-hidden': 'true'});
    const levelName = t({novice: 'novice', club: 'club_', expert: 'expert', master: 'master', gm: 'gm'}[this.level]) + (this.settings.human && ['novice', 'club'].includes(this.level) && !from ? ' · ' + this.settings.human : '') + (this.level === 'gm' ? ' · ' + (['1800', '2200', '2400'].includes(this.settings.gmElo) ? this.settings.gmElo : t('gmMax')) : '');
    app.dataset.phase = 'game'; app.dataset.level = this.level;
    this.whyEl = h('p', {class: 'hint-why', role: 'status'});
    head.replaceChildren(
      h('p', {class: 'meta'}, t('youPlay') + ' ' + t(this.colour === 'w' ? 'withWhite' : 'withBlack') + ' · ' + levelName + (from ? ' · ' + from.label : '')),
      this.status, this.whyEl);
    panel.replaceChildren(
      this.spark,
      h('details', {class: 'moves', open: matchMedia('(min-width: 900px)').matches},
        h('summary', {text: t('moves')}), this.movesList),
      h('p', {class: 'fine', text: t(this.level === 'gm' ? 'engineNoteGM' : 'engineNote')}));
    this.undoBtn = h('button', {type: 'button', class: 'ctl', onclick: () => this.undo()}, ic('undo'), h('span', {class: 'full'}, t('undo')), h('span', {class: 'short', 'aria-hidden': 'true'}, t('undoShort')));
    this.hintBtn = h('button', {type: 'button', class: 'ctl', onclick: () => this.hint()}, ic('hint'), h('span', {class: 'full'}, t('simbaHint')), h('span', {class: 'short', 'aria-hidden': 'true'}, t('hintShort')));
    $('#board-controls').replaceChildren(this.hintBtn, this.undoBtn,
      h('button', {type: 'button', class: 'ctl', onclick: () => this.showSetup()}, ic('plus'), h('span', {class: 'full'}, t('newGame')), h('span', {class: 'short', 'aria-hidden': 'true'}, t('newShort'))),
      h('button', {type: 'button', class: 'ctl', onclick: () => board.set({orientation: board.orientation === 'w' ? 'b' : 'w'})}, ic('flip'), h('span', {class: 'full'}, t('flip')), h('span', {class: 'short', 'aria-hidden': 'true'}, t('flipShort'))));
    this.update();
    setTimeout(() => { if (X.controller === this && !this.over) catPop(this.level === 'gm' ? 'gm' : 'hello'); }, 500);
    board.startFx();
    if (this.chess.turn() !== this.colour) { voice.say('helloBlack', {force: true}); this.botTurn(); }
    else voice.say('hello', {force: true});
  }
  update() {
    if (this.loadPct === undefined) this.loadPct = 100;
    const thinking = bot.busy && this.chess.turn() !== this.colour;
    this.status.replaceChildren();
    if (this.gmDown && this.level === 'gm') this.status.append(h('span', {class: 'gm-down', role: 'note', text: t('gmDown')}));
    if (this.over) this.status.append(h('strong', {text: this.over}));
    else if (thinking && this.loadPct < 100) this.status.append(h('span', {class: 'thinking', text: t('gmLoading', {p: this.loadPct})}));
    else if (thinking) this.status.append(h('span', {class: 'thinking', text: t('thinking')}));
    else this.status.append(t('yourMove') + (this.chess.inCheck() ? ' · ' + t('check') : ''));
    app.toggleAttribute('data-thinking', thinking);
    board.set({interactive: !this.over && !thinking && this.chess.turn() === this.colour, last: this.lastMove() });
    // the threat map, on the player's turn only (src/alerts.js)
    board.setAlerts(this.settings.threats !== false && !this.over && !thinking && this.chess.turn() === this.colour ? alertsFor(this.chess, this.colour) : null);
    renderHud(this.chess, this.colour, t({novice: 'novice', club: 'club_', expert: 'expert', master: 'master', gm: 'gm'}[this.level]), thinking);
    this.clockPaint();
    simbaPeek(thinking);
    this.napWatch(!this.over && !thinking && this.chess.turn() === this.colour);
    const hist = this.chess.history();
    if (storeBundle) mobileRows(this, hist, h, figurine);
    else {
      this.movesList.replaceChildren(...Array.from({length: Math.ceil(hist.length / 2)}, (_, i) =>
        h('li', {}, h('b', {text: (i + 1) + '.'}), figurine(hist[i * 2], 'w'), hist[i * 2 + 1] ? figurine(hist[i * 2 + 1], 'b') : '')));
      this.movesList.scrollTop = this.movesList.scrollHeight;
      // the newest move slides into the list
      if (hist.length > (this.listCount || 0)) this.movesList.querySelector('li:last-child span:last-child')?.classList.add('fresh');
      this.listCount = hist.length;
    }
    if (hist.length && hist.length <= 20) {
      const info = openingInfo(this.chess.history({verbose: true}).map(m => m.from + m.to + (m.promotion || '')));
      const key = info && (info.full || info.name);
      if (info && key !== this.openingShown) { this.openingShown = key; showOpening(info.name, info); seenOpenings.add(info.family); announce(t('opening') + ': ' + info.name); }
    }
    this.undoBtn.disabled = !hist.length || (hist.length === 1 && this.chess.turn() === this.colour);
  }
  async hint() {
    catPop('idea'); this.helped = true;
    if (this.over || bot.busy || this.chess.turn() !== this.colour) return;
    const token = this.token;
    this.hintBtn.disabled = true;
    let reply;
    try { reply = await bot.ask(this.chess.fen(), this.level === 'gm' ? 'gmhint' : 'hint', this.chess.history({verbose: true}).map(m => m.before)); } catch { return; } finally { this.hintBtn.disabled = false; }
    if (token !== this.token || !reply?.move) return;
    board.arrow(reply.move.slice(0, 2), reply.move.slice(2, 4), this.level === 'gm' ? {colour: '#ffc94a'} : {});
    board.pulse(reply.move.slice(0, 2));
    // and why: what the suggested move does, in words
    const why = explainText(this.chess.fen(), reply.move, lang);
    this.whyEl.replaceChildren(...(why ? [ic('hint'), h('span', {text: why})] : []));
    announce(t('hintSays') + ' ' + reply.move.slice(0, 2) + '–' + reply.move.slice(2, 4) + (why ? '. ' + why : ''));
    sound.play('tap');
  }
  showEval(scoreForPlayer) {
    const bar = $('.eval-bar');
    if (scoreForPlayer === undefined) return;
    bar.hidden = false;
    const pct = 50 + 50 * Math.tanh(scoreForPlayer / 600);
    board.setTension(this.over ? null : scoreForPlayer <= -500 ? 'danger' : scoreForPlayer <= -180 ? 'tense' : scoreForPlayer >= 500 ? 'glory' : scoreForPlayer >= 180 ? 'good' : 'calm');
    const before = parseFloat(bar.style.getPropertyValue('--p')) || 50;
    bar.style.setProperty('--p', pct.toFixed(1) + '%');
    // a big swing makes the bar flash in the colour of the side it moved to
    if (Math.abs(pct - before) > 12 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      bar.classList.remove('swing-up', 'swing-down'); void bar.offsetWidth; bar.classList.add(pct > before ? 'swing-up' : 'swing-down');
    }
    // a small number under the bar; a forced mate shows as M<n>, gold for you, red against you
    const mate = Math.abs(scoreForPlayer) > 29000 ? Math.ceil((30000 - Math.abs(scoreForPlayer)) / 2) : 0;
    let num = bar.querySelector('.eval-num');
    if (!num) { num = h('b', {class: 'eval-num', 'aria-hidden': 'true'}); bar.append(num); }
    num.textContent = mate ? 'M' + mate : (scoreForPlayer >= 0 ? '+' : '−') + (Math.min(Math.abs(scoreForPlayer), 9990) / 100).toFixed(1);
    num.className = 'eval-num' + (mate ? (scoreForPlayer > 0 ? ' mate-for' : ' mate-against') : scoreForPlayer >= 80 ? ' up' : scoreForPlayer <= -80 ? ' down' : '');
    bar.setAttribute('aria-label', t('advantage') + ': ' + (scoreForPlayer >= 0 ? '+' : '') + (scoreForPlayer / 100).toFixed(1));
    bar.title = bar.getAttribute('aria-label');
  }
  // Used by the automated checks to start from a chosen position.
  testPosition(fen, colour) {
    this.token++; bot.cancel();
    this.colour = colour;
    if (storeBundle) {
      delete app.dataset.result;
      this.rehearsal = this.taskDone = false;
      this.chess = new Match(fen);
    }
    else this.chess = new Chess(fen);
    this.over = null; clearResult();
    board.set({chess: this.chess, orientation: colour, mover: colour});
    this.update();
    if (this.chess.turn() !== colour) this.botTurn();
  }
  // if the player thinks for a long time, Simba dozes off behind the board; any touch wakes him
  napWatch(waiting) {
    clearTimeout(this.napTimer); simbaNap(false);
    if (waiting) this.napTimer = setTimeout(() => { if (X.controller === this && !this.over) simbaNap(true); }, 25000);
  }
  simbaMood() { const e = this.evalHist?.at(-1) ?? 0; return e <= -250 ? 'winning' : e >= 250 ? 'losing' : 'calm'; }
  lastMove() { const v = this.chess.history({verbose: true}); return v.length ? {from: v.at(-1).from, to: v.at(-1).to} : null; }
  remark(move, byPlayer) {
    if (move.captured) flyCapture(move, byPlayer);
    if (move.flags.includes('k') || move.flags.includes('q')) return voice.say('castle', {force: true});
    if (move.promotion) return voice.say(move.san.includes('+') ? 'promotionCheck' : 'promotion', {force: true});
    if (move.flags.includes('e')) return voice.say('enPassant', {force: true});
    if (move.captured === 'q') return voice.say('queenTaken');
    if (move.san.includes('+')) return voice.say(byPlayer ? 'youCheck' : 'simbaChecks');
  }
  async onMove({from, to, promotion}) {
    if (this.over || this.chess.turn() !== this.colour || bot.busy || document.hidden) return;
    const at = performance.now();
    if (this.clock?.run === this.colour && this.clockLeft(this.colour, at) <= 0) return this.flag();
    let move;
    try { move = this.chess.move({from, to, promotion}); } catch { return; }
    this.clockCommit(this.colour, at);
    board.clearArrows(); this.whyEl?.replaceChildren();
    const token = this.token;
    if (storeBundle) board.companion193?.prepare(this.chess, move, true);
    else if (move.captured === 'q' || move.captured === 'r') setTimeout(() => { if (X.controller === this) catPop('shock'); }, 420);
    await board.set({last: {from, to}});
    if (token !== this.token || X.controller !== this) return;
    announce(moveWords(move));
    this.remark(move, true);
    this.clockResume();
    if (this.checkOver()) return;
    this.botTurn();
  }
  async botTurn() {
    const token = ++this.token;
    const started = performance.now();
    const history = this.chess.history({verbose: true}).map(m => m.before);
    // the adaptive Simba (novice and club): softer when far ahead, sharper when the player cruises or is stronger than the level
    const base = ['novice', 'club'].includes(this.level) && !this.from ? this.settings.human || null : null;
    const tweak = this.settings.adaptive !== false && !this.from ? tweakFor(this.level, rating.get().r, this.lastScore, base) : base ? {human: base} : null;
    // (the strength Simba really played at is remembered move by move: the rating is counted against it, so losing
    // on purpose to make him softer brings no points)
    if (tweak?.human) { this.played = this.played || {sum: 0, n: 0}; this.played.sum += tweak.human; this.played.n++; }
    // the pupil's chosen opening: while the game follows one of its lines, Simba plays the line (not at Grandmaster level)
    const lineSan = !this.from && this.level !== 'gm' ? simbaLineMove(repStore.chosen(), this.chess.history(), this.chess.turn()) : null;
    let reply;
    if (lineSan) {
      const lm = new Chess(this.chess.fen()).move(lineSan);
      reply = {move: lm.from + lm.to + (lm.promotion || ''), book: true, score: 0};
      this.update();
    } else {
      const request = bot.ask(this.chess.fen(), this.level === 'gm' ? 'gm' + (this.settings.gmElo || 'max') : this.level, history, tweak);
      this.update();
      try { reply = await request; } catch (e) { if (e instanceof Cancelled) return; throw e; }
    }
    // A quick reply still gets a short pause so the move is visible as Simba's. With a clock he takes a human
    // amount of time: longer in the middlegame, shorter when his own time runs low, never more than four seconds.
    const sim = this.clock && !reply.book ? Math.min(4000, this.clockLeft(this.chess.turn()) / 60 * (.4 + Math.random() * 1.2), 600 + this.chess.history().length * 120) : 0;
    const wait = Math.max(450, sim) - (performance.now() - started);
    if (wait > 0) await new Promise(r => setTimeout(r, wait));
    if (token !== this.token) return;
    // Simba's thoughts (beginner and club): the moves he weighed appear faintly, then the chosen one stays
    if (this.settings.thoughts !== false && reply.thoughts?.length > 1 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      board.clearArrows();
      reply.thoughts.forEach((u, k) => board.arrow(u.slice(0, 2), u.slice(2, 4), {keep: true, faint: true, draw: false, colour: k ? '#9fb6ff' : '#ffa13d'}));
      await new Promise(r => setTimeout(r, 900));
      if (token !== this.token) return;
      for (const g of document.querySelectorAll('.arrow-layer g.faint')) if (g.dataset.move !== reply.thoughts[0].slice(0, 4)) g.classList.add('gone');
      await new Promise(r => setTimeout(r, 260));
      if (token !== this.token) return;
      board.clearArrows();
    }
    const uci = reply.move;
    let move;
    try { move = this.chess.move({from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4]}); }
    catch {
      // Never expected: the engine's move is always checked by chess.js. Play any legal move instead.
      const legal = this.chess.moves({verbose: true});
      move = this.chess.move(legal[Math.floor(Math.random() * legal.length)]);
    }
    this.clockCommit(move.color, performance.now());
    if (storeBundle) board.companion193?.prepare(this.chess, move, false);
    await board.set({last: {from: move.from, to: move.to}});
    if (token !== this.token) return;
    this.clockResume();
    announce(t('simbaMoved', {move: moveWords(move)}));
    if (typeof reply.score === 'number' && reply.score > 29700 && !this.mateShown && !this.chess.isGameOver()) {
      // Simba has found a forced mate and says so, like a stamp in a game
      this.mateShown = true;
      const n = Math.ceil((30000 - reply.score) / 2);
      if (n >= 2) setTimeout(() => { if (X.controller === this && !this.over) { board.stamp(t('mateIn', {n, w: n % 10 >= 2 && n % 10 <= 4 && (n < 12 || n > 14) ? 'хода' : 'ходов'}), null, true); catPop('sit'); } }, 500);
    }
    if (typeof reply.score === 'number' && reply.score < -250 && !this.firedShown && !this.chess.isGameOver()) { this.firedShown = true; setTimeout(() => { if (X.controller === this && !this.over) catPop('fired'); }, 300); }
    this.lastScore = typeof reply.score === 'number' && !reply.book ? reply.score : this.lastScore;
    if (typeof reply.score === 'number') { this.showEval(-reply.score); this.evalHist[this.chess.history().length] = Math.max(-1200, Math.min(1200, -reply.score)); this.drawSpark(); }
    this.remark(move, false);
    if (this.checkOver()) return;
    // like a real player, Simba resigns a hopeless position instead of dragging it out (not as a novice)
    this.lostStreak = typeof reply.score === 'number' && reply.score <= -900 && this.level !== 'novice' && !this.from?.win ? (this.lostStreak || 0) + 1 : 0;
    if (this.lostStreak >= 2) { this.resign(); return; }
    this.update();
  }
  // the player's rating moves after every finished game from the start position (a continued tournament game does not count)
  rate(score) {
    this.ratingChange = null;
    if (storeBundle && this.rehearsal) return;
    if (this.from || this.rated || this.chess.history().length < 6) return;
    this.rated = true;
    // (a Grandmaster game that Stockfish could not play is counted against the Simba who really played it)
    const nominal = this.settings.human && ['novice', 'club'].includes(this.level) ? humanElo(this.settings.human) : this.gmDown && this.level === 'gm' ? levelElo('master') : levelElo(this.level, this.settings.gmElo);
    // against a Simba who played softer than his level, the win is worth what that softer Simba is worth
    const real = this.played?.n ? humanElo(this.played.sum / this.played.n) : nominal;
    this.ratingChange = rating.update(Math.min(nominal, real), score);
  }
  // a game played elsewhere (typed in, pasted or fetched) goes straight to the review, with everything the review gives
  importGame(chess, colour, label, res) {
    this.token++; bot.cancel(); this.clockStop(); this.clock = null;
    this.chess = chess; this.colour = colour; this.level = this.settings.level; this.from = {label, imported: true};
    this.over = label; this.rated = true; this.evalHist = [];
    if (res) logStore.game(gameId(chess.history({verbose: true})), res, 'own');
    hideHud(); board.setAlerts(null);
    openReview(this);
  }
  // ----- the chess clock (minutes + seconds added per move); time starts after the player's first move -----
  clockStart() {
    this.clockStop(); this.clock = null;
    const m = /^(\d+)\+(\d+)$/.exec(this.from ? '' : this.settings.clock || '');
    if (!m) return;
    const initial = {w: +m[1] * 60000, b: +m[1] * 60000, started: false};
    this.clock = {...initial, inc: +m[2] * 1000, run: null, held: null, at: 0, frames: [initial]};
  }
  clockLeft(c, at = performance.now()) { const k = this.clock; return Math.max(0, k[c] - (k.run === c ? at - k.at : 0)); }
  // Settle time at move acceptance. Neither side pays for the board animation.
  // The first human move starts the clock, even when the player is Black.
  clockCommit(moved, at) {
    const k = this.clock; if (!k || this.over) return;
    this.clockStop(at);
    if (k.started) k[moved] += k.inc;
    if (moved === this.colour) k.started = true;
    k.frames.push({w: k.w, b: k.b, started: k.started});
  }
  clockResume() {
    const k = this.clock; if (!k?.started || this.over) return;
    // A reply may finish while hidden. Only the current side can resume.
    this.clockVis = () => {
      if (X.controller !== this || this.clock !== k || this.over) return;
      if (document.hidden || document.querySelector('.privacy-dialog[open]')) {
        if (k.run) k[k.run] = this.clockLeft(k.run);
        k.run = null;
        k.held = this.chess.turn();
      } else if (!k.run) {
        k.run = this.chess.turn(); k.held = null; k.at = performance.now();
      }
      this.clockPaint();
    };
    document.addEventListener('visibilitychange', this.clockVis);
    this.clockVis();
    this.clockTimer = setInterval(() => {
      if (X.controller !== this) return this.clockStop();
      this.clockPaint();
      if (this.over || k.run !== this.colour) return;
      const left = this.clockLeft(this.colour);
      if (left <= 0) return this.flag();
      // one quiet signal when ten seconds are left
      if (left < 10000 && !k.warned) { k.warned = true; sound.play('check'); announce(t('clockLow')); }
      if (left > 12000) k.warned = false;
    }, 250);
  }
  clockStop(at = performance.now()) {
    clearInterval(this.clockTimer);
    if (this.clockVis) document.removeEventListener('visibilitychange', this.clockVis);
    this.clockVis = null;
    const k = this.clock; if (!k) return;
    if (k.run) k[k.run] = this.clockLeft(k.run, at);
    k.run = k.held = null;
  }
  clockUndo() {
    const k = this.clock; if (!k) return;
    this.clockStop();
    const ply = this.chess.history().length;
    if (!k.frames[ply]) return;
    k.frames.length = ply + 1;
    Object.assign(k, k.frames[ply], {warned: false});
    this.clockResume();
  }
  clockPaint() {
    const k = this.clock; if (!k) return;
    for (const c of ['w', 'b']) {
      const host = $(c === this.colour ? '.hud.bottom' : '.hud.top'); if (!host) continue;
      let el = host.querySelector('.hud-clock'); if (!el) { el = h('span', {class: 'hud-clock', role: 'timer'}); host.append(el); }
      const ms = this.clockLeft(c), sec = Math.ceil(ms / 1000);
      el.textContent = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
      el.classList.toggle('run', k.run === c); el.classList.toggle('low', ms < 30000);
    }
  }
  // The animation delay may outlive the current game, even within this controller.
  queueResult(mood, gain, delay = 450) {
    const {token, over} = this;
    setTimeout(() => {
      if (X.controller === this && this.token === token && this.over === over && app.dataset.phase === 'game')
        showResult(mood, over, gain);
    }, delay);
  }
  // the player's time has run out
  flag() {
    this.token++; bot.cancel(); this.clockStop();
    this.over = t('timeOut'); this.update();
    app.dataset.result = 'simbaWins';
    announce(t('resultTitle') + '. ' + this.over);
    if (!(storeBundle && this.rehearsal) && this.chess.history().length) logStore.game(gameId(this.chess.history({verbose: true})), 'l', this.level);
    this.rate(0);
    this.queueResult('simbaWins', 0);
    showNextSteps({again: () => this.start()});
    if (typeof __SIMBA_NATIVE__ !== 'undefined' && __SIMBA_NATIVE__ && this.chess.history().length)
      panel.prepend(X.cinemaButton(this.chess, this.colour === 'b'));
    if (this.chess.history().length) panel.prepend(h('button', {type: 'button', class: 'ctl review-open wide', onclick: () => openReviewT(this)}, ic('chart'), h('span', {text: t('reviewBtn')})));
  }
  resign() {
    this.clockStop();
    this.over = t('simbaResigns');
    if (!(storeBundle && this.rehearsal) && this.chess.history().length) logStore.game(gameId(this.chess.history({verbose: true})), 'w', this.level);
    this.update();
    app.dataset.result = 'youWin';
    announce(t('resultTitle') + '. ' + this.over);
    const gain = storeBundle && this.rehearsal ? 0 : 100 * ({novice: 1, club: 2, expert: 3, master: 5, gm: 8}[this.level] || 1);
    if (!storeBundle || gain) respect.add(gain);
    this.rate(1);
    this.queueResult('youWin', gain);
    showNextSteps({again: () => this.start()});
    if (typeof __SIMBA_NATIVE__ !== 'undefined' && __SIMBA_NATIVE__ && this.chess.history().length)
      panel.prepend(X.cinemaButton(this.chess, this.colour === 'b'));
    if (this.chess.history().length) panel.prepend(h('button', {type: 'button', class: 'ctl review-open wide', onclick: () => openReviewT(this)}, ic('chart'), h('span', {text: t('reviewBtn')})));
  }
  checkOver() {
    const c = this.chess;
    let result = null, mood = 'draw';
    if (c.isCheckmate()) { const playerWon = c.turn() !== this.colour; result = t(playerWon ? 'youWin' : 'simbaWins'); mood = playerWon ? 'youWin' : 'simbaWins'; }
    else if (c.isStalemate()) result = t('stalemate');
    else if (c.isThreefoldRepetition()) result = t('repetition');
    else if (c.isInsufficientMaterial()) result = t('insufficient');
    else if (c.isDraw()) result = t('fifty');
    if (!result) { this.update(); return false; }
    this.clockStop();
    this.over = result;
    if (this.from?.win) {
      // the won position: only mate counts
      if (mood === 'youWin') {
        const n = Math.ceil(c.history().length / 2);
        winStore.win(this.from.win, n);
        // A retry may complete the task or improve its best length.
        if (!storeBundle || !this.taskDone) logStore.day('win');
        if (storeBundle) this.taskDone = true;
        result = t('winDone', {n}); this.over = result;
      }
      else { result = t(c.isStalemate() ? 'winStale' : mood === 'draw' ? 'winDraw' : 'winLost'); this.over = result; }
    } else if (!(storeBundle && this.rehearsal) && c.history().length) logStore.game(gameId(c.history({verbose: true})), mood === 'youWin' ? 'w' : mood === 'draw' ? 'd' : 'l', this.level);
    this.update();
    app.dataset.result = mood;
    announce(t('resultTitle') + '. ' + result);
    voice.say(mood === 'draw' ? 'draw' : mood, {force: true});
    const gain = storeBundle && this.rehearsal ? 0 : mood === 'youWin' ? 100 * ({novice: 1, club: 2, expert: 3, master: 5, gm: 8}[this.level] || 1) : mood === 'draw' ? 30 : 0;
    if (gain) respect.add(gain);
    this.rate(mood === 'youWin' ? 1 : mood === 'draw' ? .5 : 0);
    if (mood === 'youWin' && !(storeBundle && this.rehearsal)) {
      badges.earn('firstWin'); cityEarn.add('win', this.level);
      if (c.history().length <= 50) badges.earn('quick');
      if (!this.helped) badges.earn('noHints');
      if (this.level === 'master') badges.earn('master');
      if (this.level === 'gm') { badges.earn('stockfish'); badges.earn('master'); }
    } else if (mood === 'draw' && !(storeBundle && this.rehearsal)) badges.earn('draw');
    // the mating move plays again, slowly, while the board leans in toward the king
    if (c.isCheckmate() && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const lm = c.history({verbose: true}).at(-1); board.mateReplay(lm.from, lm.to); }
    if (mood === 'simbaWins') $('#board-host').classList.add('wasted');
    if (mood === 'draw') { board.drawFx(); catPop('shake'); }
    this.queueResult(mood, gain, c.isCheckmate() && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 1900 : mood === 'draw' && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 1500 : 450);
    showNextSteps({again: () => this.start()});
    if (typeof __SIMBA_NATIVE__ !== 'undefined' && __SIMBA_NATIVE__ && this.chess.history().length)
      panel.prepend(X.cinemaButton(this.chess, this.colour === 'b'));
    if (c.history().length) panel.prepend(h('button', {type: 'button', class: 'ctl review-open wide', onclick: () => openReviewT(this)}, ic('chart'), h('span', {text: t('reviewBtn')})));
    return true;
  }
  // a small live line of the advantage, drawn from Simba's own evaluations after each of its moves
  drawSpark() {
    const pts = this.evalHist.map((v, i) => [i, v]).filter(([, v]) => v !== undefined);
    if (pts.length < 2) { this.spark.replaceChildren(); return; }
    const W = 300, H = 46, n = Math.max(12, pts.at(-1)[0]);
    const x = i => 4 + (W - 8) * i / n, y = v => H / 2 - (H / 2 - 4) * Math.tanh(v / 450);
    const d = pts.map(([i, v], k) => (k ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join(' ');
    const last = pts.at(-1);
    this.spark.innerHTML = `<span>${t('advantage')}</span><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><line x1="0" y1="${H / 2}" x2="${W}" y2="${H / 2}" class="mid"/><path d="${d} L${x(last[0])} ${H / 2} L${x(pts[0][0])} ${H / 2} Z" class="area"/><path d="${d}" class="line"/><circle cx="${x(last[0])}" cy="${y(last[1])}" r="3.5"/></svg>`;
  }
  undo() {
    const steps = this.chess.turn() === this.colour ? 2 : 1;
    if (this.chess.history().length < steps) return;
    this.helped = true;
    this.token++; bot.cancel();
    if (storeBundle && this.over) {
      // Undo keeps the position playable. The first result of this game
      // remains final for points, city wins, badges, rating and statistics.
      this.rehearsal = true;
      this.ratingChange = null;
      for (const button of panel.querySelectorAll(':scope > .review-open, :scope > .cine-launch')) button.remove();
    }
    for (let i = 0; i < steps; i++) this.chess.undo();
    this.over = null;
    this.clockUndo();
    board.clearArrows(); this.whyEl?.replaceChildren();
    delete app.dataset.result;
    clearResult();
    $('#next-steps').hidden = true;
    voice.say('undo');
    this.update();
    if (this.chess.turn() !== this.colour) this.botTurn();
  }
}


return {PlayController};
};
