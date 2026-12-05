import {Chess} from 'chess.js';
import leapUrl from './art/simba-leap.webp?url';
import sleepUrl from './art/simba-sleep.webp?url';
import sitUrl from './art/simba-sit.webp?url';
import trophyUrl from './art/simba-trophy.webp?url';
import thinkUrl from './art/simba-think.webp?url';
import helloUrl from './art/simba-hello.webp?url';
import shockUrl from './art/simba-shock.webp?url';
import firedUrl from './art/simba-fired.webp?url';
import shakeUrl from './art/simba-shake.webp?url';
import detectiveUrl from './art/simba-detective.webp?url';
import gmUrl from './art/simba-gm.webp?url';
import coachUrl from './art/simba-coach.webp?url';
import ideaUrl from './art/simba-idea.webp?url';
import jerUrl from './art/jerusalem-night.webp?url';
import jerSmallUrl from './art/jerusalem-night-small.webp?url';
import thNovice from './art/thumb-novice.webp?url';
import thClub from './art/thumb-club.webp?url';
import thExpert from './art/thumb-expert.webp?url';
import thMaster from './art/thumb-master.webp?url';
import thGm from './art/thumb-gm.webp?url';
import bdFirstWin from './art/badge-firstWin.webp?url';
import bdQuick from './art/badge-quick.webp?url';
import bdNoHints from './art/badge-noHints.webp?url';
import bdMaster from './art/badge-master.webp?url';
import bdStockfish from './art/badge-stockfish.webp?url';
import bdPuzzles from './art/badge-puzzles.webp?url';
import bdOpenings from './art/badge-openings.webp?url';
import bdDraw from './art/badge-draw.webp?url';
import cover1 from './art/cover-1.webp?url';
import cover2 from './art/cover-2.webp?url';
import cover3 from './art/cover-3.webp?url';
import helloBase from './art/simba-hello-base.webp?url';
import helloTail from './art/simba-hello-tail.webp?url';
import helloArm from './art/simba-hello-arm.webp?url';
import helloEarL from './art/simba-hello-earl.webp?url';
import helloEarR from './art/simba-hello-earr.webp?url';
import sleepBase from './art/simba-sleep-base.webp?url';
import sleepEarL from './art/simba-sleep-earl.webp?url';
import sleepEarR from './art/simba-sleep-earr.webp?url';
// poses cut into layers (scripts/layer-poses.py): the parts turn about their own pivots, given in % of the picture
const LAYERS = {
  hello: {w: 353, h: 482, base: helloBase, parts: {tail: [helloTail, 74.2, 73], arm: [helloArm, 28.3, 48.1], earl: [helloEarL, 31.7, 13.3], earr: [helloEarR, 70.3, 15.4]}},
  sleep: {w: 560, h: 558, base: sleepBase, parts: {earl: [sleepEarL, 11, 47.7], earr: [sleepEarR, 51.4, 27.7]}}
};
const BADGE_ART = {firstWin: bdFirstWin, quick: bdQuick, noHints: bdNoHints, master: bdMaster, stockfish: bdStockfish, puzzles: bdPuzzles, openings: bdOpenings, draw: bdDraw, week: bdWeek};
const COVERS = [cover1, cover2, cover3];
import thShock from './art/thumb-shock.webp?url';
// a small portrait of Simba for each level: from sleepy novice to grandmaster
const THUMB = {novice: thNovice, club: thClub, expert: thExpert, master: thMaster, gm: thGm};
import {Board, miniBoard, pieceLabel} from './board.js';
import {snapshot, merge as mergeProgress, apply as applyProgress, summary as progressSummary, encode as encodeProgress, decode as decodeProgress, pack as packLink, unpack as unpackLink} from './transfer.js';
import {HOMEWORK, TOPICS, TASKS, COACH, isMate, matesIn1, forcesMate, keysIn2, taskOf, homeworkById, encodeSet, decodeSet, fullFen} from './homework.js';
import {icon} from './icons.js';
import {installPieces, pieceSVG, geoMini} from './pieces.js';
import {sound} from './sound.js';
import {simbaSVG} from './mascot.js';
import './fonts.css';
import {rating, streak, tweakFor, levelElo, today, pickDaily, HUMAN_MIN, HUMAN_MAX, humanElo} from './skill.js';
import {alertsFor} from './alerts.js';
import {explainText, explainBadText} from './explain.js';
import {REPERTOIRE, repById, lineMoves, simbaLineMove} from './repertoire.js';
import {LESSONS, TASK as LEARN_TASK, WRONG as LEARN_WRONG, goFen, taskKey as learnTaskKey, starsFor, judge as learnJudge, answers as learnAnswers, battleMove, battleResult, firstMove as learnFirstMove} from './learn.js';
import bdWeek from './art/badge-week.webp?url';
import {T, pick, prefix, PUZZLES, PLAYERS, STORIES, VOICE, DONATE, LANGS, OPENINGS, ARCHIVE_NAMES, PIECE_NAMES} from './content.js';

const lang = LANGS.includes(document.documentElement.lang) ? document.documentElement.lang : 'en';
const APP_VERSION = '155';
// the last few script errors are kept in memory for the "report a problem" text (nothing is sent anywhere)
const lastErrors = [];
addEventListener('error', e => { lastErrors.push(String(e.message || e.error || 'error').slice(0, 160) + (e.lineno ? ' @' + e.lineno : '')); if (lastErrors.length > 8) lastErrors.shift(); });
addEventListener('unhandledrejection', e => { lastErrors.push('promise: ' + String(e.reason?.message || e.reason || '').slice(0, 160)); if (lastErrors.length > 8) lastErrors.shift(); });
try { if (localStorage.getItem('simba-big') === '1') document.documentElement.dataset.big = '1'; } catch {}
const t = (key, vars = {}) => pick(T[key], lang).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
const $ = (sel, root = document) => root.querySelector(sel);
const h = (tag, attrs = {}, ...children) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'text') el.textContent = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...children.filter(c => c !== null && c !== undefined && c !== false));
  return el;
};
const site = path => '/' + prefix(lang) + path;
const ic = (name, extra = {}) => { const w = document.createElement('span'); w.className = 'ico-wrap'; w.setAttribute('aria-hidden', 'true'); w.innerHTML = icon(name, {rtl: lang === 'he', ...extra}); return w; };
const sanText = san => h('bdi', {dir: 'ltr', class: 'san'}, san);

// ---------- Simba's voice ----------
const voice = {
  on: (() => { try { return localStorage.getItem('simba-voice') !== 'off'; } catch { return true; } })(),
  last: '', lastAt: 0,
  el: null,
  say(key, {force = false} = {}) {
    if (!this.on) return;
    const now = performance.now();
    // Remarks are occasional: skip routine ones that come too soon after the previous remark.
    if (!force && now - this.lastAt < 9000) return;
    const options = (VOICE[key] || []).map(v => pick(v, lang)).filter(v => v !== this.last);
    if (!options.length) return;
    const line = options[Math.floor(Math.random() * options.length)];
    this.last = line; this.lastAt = now;
    const bubbles = document.querySelectorAll('.simba-bubble');
    const instant = matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const bubble of bubbles) {
      // the remark types itself out; screen readers get the whole line at once
      clearInterval(bubble.typing);
      bubble.setAttribute('aria-label', line);
      bubble.textContent = instant ? line : '';
      bubble.hidden = false;
      bubble.classList.remove('pop'); void bubble.offsetWidth; bubble.classList.add('pop');
      if (!instant) { let i = 0; bubble.typing = setInterval(() => { i += 2; bubble.textContent = line.slice(0, i); if (i >= line.length) clearInterval(bubble.typing); }, 28); }
    }
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { for (const b of bubbles) b.hidden = true; }, 6000);
  },
  toggle() {
    this.on = !this.on;
    try { localStorage.setItem('simba-voice', this.on ? 'on' : 'off'); } catch {}
    const btn = $('#voice-toggle');
    btn.setAttribute('aria-pressed', String(this.on));
    btn.querySelector('span').textContent = t(this.on ? 'voiceOn' : 'voiceOff');
    btn.querySelector('i').innerHTML = icon(this.on ? 'talk' : 'mute');
    const tool = $('#talk-toggle');
    tool.innerHTML = icon(this.on ? 'talk' : 'mute'); tool.setAttribute('aria-pressed', String(this.on));
    tool.setAttribute('aria-label', t(this.on ? 'voiceOn' : 'voiceOff')); tool.title = t(this.on ? 'voiceOn' : 'voiceOff');
    if (!this.on) for (const b of document.querySelectorAll('.simba-bubble')) b.hidden = true;
  }
};

// ---------- the bot (loaded only when someone chooses to play Simba) ----------
class Cancelled extends Error {}
const makeWorker = () => new Worker(new URL('./bot.worker.js', import.meta.url), {type: 'module'});
const bot = {
  worker: null, pending: null, seq: 0,
  ensure() {
    if (!this.worker) {
      this.worker = makeWorker();
      this.worker.onmessage = ({data}) => {
        if (this.pending && data.id === this.pending.id) { const p = this.pending; this.pending = null; p.resolve(data); }
      };
    }
    return this.worker;
  },
  ask(fen, level, history, tweak = null) {
    this.cancel();
    const id = ++this.seq;
    if (level.startsWith('gm')) return this.askStockfish(id, fen, history, level.slice(2));
    return this.post({id, fen, level, history, tweak});
  },
  post(msg) {
    return new Promise((resolve, reject) => {
      this.pending = {id: msg.id, resolve, reject};
      this.ensure().postMessage(msg);
    });
  },
  // Grandmaster level: the opening comes from Simba's own book (so games differ), then Stockfish thinks.
  // If Stockfish cannot load (old browser, blocked file), Simba plays at his own full strength instead.
  async askStockfish(id, fen, history, elo) {
    this.sfId = id;
    const live = () => this.sfId === id;
    try {
      const book = await this.post({id, type: 'book', fen});
      if (!live()) throw new Cancelled();
      if (book.move) { this.sfId = null; return {move: book.move, score: 0, depth: 0, book: true}; }
      const {stockfish} = await import('./stockfish-bot.js');
      this.sf = stockfish;
      if (!live()) throw new Cancelled();
      // a hint gets a full-strength second; Simba's own moves get two seconds at the chosen strength
      const r = await stockfish.ask(fen, elo === 'hint' ? 1000 : 2000, {cancelled: () => !live(), elo: +elo || 0, onProgress: p => this.onLoad?.(p), onInfo: elo === 'hint' ? null : i => this.onDepth?.(i.depth)});
      if (!live()) throw new Cancelled();
      this.sfId = null;
      return r;
    } catch (e) {
      if (e instanceof Cancelled || !live()) throw new Cancelled();
      this.sfId = null;
      this.onLoad?.(100);
      return this.ask(fen, elo === 'hint' ? 'hint' : 'master', history);
    }
  },
  // Stopping a search in progress: end the worker; the next request starts a fresh one.
  cancel() {
    if (this.sfId) { this.sfId = null; this.sf?.stop(); }
    if (this.pending) {
      const p = this.pending; this.pending = null;
      this.worker.terminate(); this.worker = null;
      p.reject(new Cancelled());
    }
  },
  get busy() { return !!this.pending || !!this.sfId; }
};

// ---------- page shell ----------
const app = $('#simba-app');
// Light mode for slow devices: when the browser cannot keep about 25 frames a second (an old phone, a browser
// without graphics acceleration), the endless decorative animations stop after one run, the blurred glass turns
// plain and the board lies flat unless the player chose the tilted view, so that moves, presses and timers get
// the frames. Checked at the start and again every few seconds; once on, it stays on for the tab.
{
  const root = document.documentElement;
  const lite = why => { if (root.dataset.lite) return; root.dataset.lite = why; try { sessionStorage.setItem('simba-lite', why); } catch {} dispatchEvent(new Event('simba-lite')); };
  let known = '', pref = 'auto'; try { known = sessionStorage.getItem('simba-lite') || ''; pref = localStorage.getItem('simba-lite-pref') || 'auto'; } catch {}
  // the player's own choice in the look menu comes first: always on, always off, or decided by the device
  if (pref === 'on') root.dataset.lite = 'chosen';
  else if (pref === 'off') {}
  else if (known) root.dataset.lite = known;
  else {
    const sample = () => {
      if (root.dataset.lite) return;
      const gaps = []; let last = 0; const t0 = performance.now();
      const tick = now => {
        if (document.hidden || root.dataset.lite) return;
        if (last) gaps.push(now - last); last = now;
        if (gaps.length < 16) return requestAnimationFrame(tick);
        gaps.sort((a, b) => a - b); if (gaps[8] > 40) lite('frames'); else setTimeout(sample, 6000);
      };
      requestAnimationFrame(tick);
      // frames that hardly come at all
      setTimeout(() => { if (!document.hidden && gaps.length < 16 && !root.dataset.lite) lite('stall'); }, 2500);
    };
    setTimeout(sample, 300);
    // and timers that fire late again and again: the page is too busy drawing
    let late = 0, due = performance.now() + 500;
    const beat = setInterval(() => { const now = performance.now(); if (root.dataset.lite) return clearInterval(beat); if (!document.hidden && now - due > 300) { if (++late >= 3) lite('timers'); } due = now + 500; }, 500);
  }
}
const boardHost = $('#board-host');
const board = new Board($('.board', boardHost), {lang, onMove: move => controller?.onMove(move), onSelectBlocked: () => {}});
const panel = $('#panel');
const head = $('#panel-head');
const live = $('#live');
const announce = text => { live.textContent = ''; requestAnimationFrame(() => { live.textContent = text; }); };
// a move in words for a screen reader: "knight g1–f3, takes pawn, check"
const moveWords = m => { if (!m) return ''; const castle = m.san.startsWith('O-O'); return (castle ? t(m.san.startsWith('O-O-O') ? 'sayCastleLong' : 'sayCastle') : pick(PIECE_NAMES[m.piece], lang) + ' ' + m.from + '–' + m.to) + (m.captured ? ', ' + t('sayTakes', {piece: pick(PIECE_NAMES[m.captured], lang)}) : '') + (m.promotion ? ', ' + t('sayPromo', {piece: pick(PIECE_NAMES[m.promotion], lang)}) : '') + (m.san.includes('#') ? ', ' + t('sayMate') : m.san.includes('+') ? ', ' + t('sayCheck') : ''); };
let controller = null;

// Screens change with a short cross-fade and slide where the browser can do it (View Transitions).
function transit(change, kind = 'mode') {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches || document.visibilityState !== 'visible') return change();
  document.documentElement.dataset.vt = kind;
  // the change runs once: inside the transition, or after 400 ms if the browser never starts it
  let done = false;
  const run = () => { if (!done) { done = true; change(); } };
  let vt; try { vt = document.startViewTransition(run); } catch { delete document.documentElement.dataset.vt; return run(); }
  vt.ready?.catch(() => {}); vt.updateCallbackDone?.catch(() => {});
  setTimeout(() => { if (!done) { try { vt.skipTransition(); } catch {} run(); } }, 400);
  vt.finished.catch(() => {}).finally(() => { if (document.documentElement.dataset.vt === kind) delete document.documentElement.dataset.vt; });
}
function setMode(mode, opts = {}) {
  if (app.dataset.mode && app.dataset.mode !== mode && modeReady) transit(() => setModeNow(mode, opts)); else setModeNow(mode, opts);
  modeReady = true;
}
let modeReady = false;
function setModeNow(mode, {push = true, puzzle, game} = {}) {
  delete app.dataset.level;
  flatIfLite(true);
  simbaNap(false);
  bot.cancel();
  controller?.destroy?.();
  controller = null;
  app.dataset.mode = mode;
  $('#next-steps').hidden = true;
  hideHud(); clearResult();
  for (const b of document.querySelectorAll('[data-mode-tab]')) b.setAttribute('aria-current', b.dataset.modeTab === (['mate', 'hw', 'coach', 'learn', 'rep'].includes(mode) ? 'daily' : mode) ? 'page' : 'false');
  if (mode === 'home') {
    panel.replaceChildren(); head.replaceChildren();
    if (push) history.pushState(null, '', location.pathname + location.search);
    return;
  }
  if (mode === 'play') controller = new PlayController();
  if (mode === 'puzzle') controller = new PuzzleController(puzzle ?? 0);
  if (mode === 'games') controller = new GamesController(game);
  if (mode === 'daily') controller = new DailyController();
  if (mode === 'mate') controller = new MateController(puzzle);
  if (mode === 'hw') controller = new HomeworkController(puzzle);
  if (mode === 'coach') controller = new CoachController();
  if (mode === 'learn') controller = new LearnController(puzzle);
  if (mode === 'rep') controller = new RepController(puzzle);
  const hash = mode === 'hw' || mode === 'learn' || mode === 'rep' ? controller.hash() : mode === 'coach' ? '#coach' : mode === 'play' ? '#play' : mode === 'daily' ? '#daily' : mode === 'mate' ? '#mate-' + (puzzle || 'q') : mode === 'games' ? (game ? '#game-' + game.id + (game.ply ? '-' + game.ply : '') : '#games') : '#position-' + ((puzzle ?? 0) + 1);
  if (push && location.hash !== hash) history.pushState(null, '', hash);
  if (push) $('.mode-tabs').scrollIntoView({block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
}

function fromHash() {
  const m = /^#position-(\d)$/.exec(location.hash);
  if (m && PUZZLES[+m[1] - 1]) return setMode('puzzle', {push: false, puzzle: +m[1] - 1});
  if (location.hash === '#play') return setMode('play', {push: false});
  if (location.hash === '#daily') return setMode('daily', {push: false});
  const hw = /^#hw(?:-([0-9a-z-]+))?$/.exec(location.hash);
  if (hw) return setMode('hw', {push: false, puzzle: hw[1] || null});
  const hl = /^#hw=([A-Za-z0-9_-]+)$/.exec(location.hash);
  if (hl) return setMode('hw', {push: false, puzzle: 'link:' + hl[1]});
  if (location.hash === '#coach') return setMode('coach', {push: false});
  const rp2 = /^#rep=([zj][A-Za-z0-9_-]{20,})$/.exec(location.hash);
  if (rp2) { unpackLink(rp2[1], 6000).then(x => { const r = x && x.k === 'rep' ? repClean(x) : null; if (!r) return banner(t('hwBadLink'), '', 'failed'); repStore.addCustom(r); repStore.choose(r.id); setMode('rep', {push: false, puzzle: r.id}); }); return setMode('daily', {push: false}); }
  const rq = /^#rep([-=])([a-z0-9]+)$/.exec(location.hash);
  // (a coach's link, #rep=<id>, also makes the opening the pupil's own)
  if (rq && repFind(rq[2])) { if (rq[1] === '=') repStore.choose(rq[2]); return setMode('rep', {push: false, puzzle: rq[2]}); }
  if (location.hash === '#rep') return setMode('rep', {push: false});
  const ln = /^#learn(?:-([a-z]+))?$/.exec(location.hash);
  if (ln) return setMode('learn', {push: false, puzzle: ln[1] || null});
  const sy = /^#sync=([zj][A-Za-z0-9_-]+)$/.exec(location.hash);
  if (sy) { history.replaceState(null, '', location.pathname); syncDialog(sy[1]); return setMode('hw', {push: false}); }
  // the pupil's summary for the coach: shown over the coach's own page, nothing is stored
  const rp = /^#report=([zj][A-Za-z0-9_-]+)$/.exec(location.hash);
  if (rp) { history.replaceState(null, '', location.pathname); unpackLink(rp[1], 8000).then(x => x && x.k === 'report' ? showReport(x) : banner(t('syncBad'), '', 'failed')); return setMode('hw', {push: false}); }
  const mt = /^#mate-(q|r|rr|bb)$/.exec(location.hash);
  if (mt) return setMode('mate', {push: false, puzzle: mt[1]});
  const g = /^#game-([A-Za-z0-9]+)(?:-(\d+))?$/.exec(location.hash);
  if (g) return setMode('games', {push: false, game: {id: g[1], ply: g[2] ? +g[2] : 0}});
  if (location.hash === '#games') return setMode('games', {push: false});
  setMode('home', {push: false});
}

// ---------- respect: points for wins and solved positions, kept in this browser ----------
const RANK_AT = [0, 200, 500, 1000, 2000];
const respect = {
  get points() { try { return +localStorage.getItem('simba-respect') || 0; } catch { return 0; } },
  add(n) {
    const before = this.points, after = before + n;
    try { localStorage.setItem('simba-respect', String(after)); } catch {}
    this.paint(n);
    const rank = p => RANK_AT.filter(r => p >= r).length - 1;
    return rank(after) > rank(before);
  },
  paint(gain = 0) {
    const el = $('#respect'); if (!el) return;
    const p = this.points, r = RANK_AT.filter(x => p >= x).length - 1;
    const next = RANK_AT[r + 1], pct = next ? (p - RANK_AT[r]) / (next - RANK_AT[r]) * 100 : 100;
    el.innerHTML = '';
    const num = h('b', {text: t('respect') + ' ' + p});
    // the score counts up to its new value
    if (gain && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const from = p - gain, t0 = performance.now();
      const step = now => { const k = Math.min(1, (now - t0) / 900), v = Math.round(from + gain * (1 - (1 - k) ** 3)); num.textContent = t('respect') + ' ' + v; if (k < 1) requestAnimationFrame(step); };
      num.textContent = t('respect') + ' ' + from; requestAnimationFrame(step);
      el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
    }
    el.append(ic('star'), h('span', {class: 'respect-text'}, num, h('small', {text: T.ranks[LANGS.indexOf(lang)][r]})),
      (() => { const bar = h('i', {class: 'respect-bar'}); bar.style.setProperty('--p', pct + '%'); return bar; })());
    if (gain) {
      const pop = h('span', {class: 'respect-pop', text: '+' + gain});
      el.append(pop);
      pop.animate([{transform: 'translateY(0)', opacity: 1}, {transform: 'translateY(-34px)', opacity: 0}], {duration: 1300, easing: 'ease-out'}).onfinish = () => pop.remove();
    }
  }
};
// a mission-style banner across the board
function banner(title, sub, kind) {
  $('.mission-banner')?.remove();
  const b = h('div', {class: 'mission-banner ' + kind, role: 'status'}, kind === 'passed' ? h('img', {class: 'banner-cat', src: POSE('trophy'), alt: '', width: 232, height: 440}) : '', h('strong', {text: title}), sub ? h('span', {text: sub}) : '');
  $('.board-col').append(b);
  setTimeout(() => { b.classList.add('out'); setTimeout(() => b.remove(), 500); }, 2300);
}

// ---------- figurine notation: the piece letter in a move is drawn as a small piece ----------
function figurine(san, colour) {
  const el = h('span', {'aria-label': san});
  const m = san.match(/^([KQRBN])(.*)$/);
  const promo = san.match(/^(.*)=([QRBN])(.*)$/);
  if (m) { const f = h('i', {class: 'fig', 'aria-hidden': 'true'}); f.innerHTML = pieceSVG(colour + m[1].toLowerCase(), 'mini'); el.append(f, m[2]); }
  else if (promo) { const f = h('i', {class: 'fig', 'aria-hidden': 'true'}); f.innerHTML = pieceSVG(colour + promo[2].toLowerCase(), 'mini'); el.append(promo[1] + '=', f, promo[3]); }
  else el.textContent = san;
  return el;
}
// ---------- a taken piece flies from its square into the taker's tray ----------
function flyCapture(move, byPlayer) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const sq = move.flags.includes('e') ? move.to[0] + move.from[1] : move.to;
  const from = $(`#board-host .square[data-square="${sq}"]`)?.getBoundingClientRect();
  const tray = $((byPlayer ? '.hud.bottom' : '.hud.top') + ' .hud-taken');
  if (!from || !tray || !from.width) return;
  const to = (tray.lastElementChild || tray).getBoundingClientRect();
  const size = from.width * .8;
  const el = h('div', {class: 'fly-piece', 'aria-hidden': 'true'});
  el.innerHTML = pieceSVG((move.color === 'w' ? 'b' : 'w') + move.captured, 'mini');
  Object.assign(el.style, {left: from.left + from.width / 2 - size / 2 + 'px', top: from.top + from.height / 2 - size / 2 + 'px', width: size + 'px', height: size + 'px'});
  document.body.append(el);
  const dx = to.left + to.width / 2 - (from.left + from.width / 2), dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const end = Math.max(.25, Math.min(1, to.height / size));
  // an arc: up and over, spinning a little, shrinking into the tray
  const anim = el.animate([
    {transform: 'translate(0,0) scale(1) rotate(0deg)', opacity: .95},
    {transform: `translate(${dx * .45}px,${dy * .45 - 70}px) scale(.8) rotate(${dx > 0 ? 160 : -160}deg)`, opacity: 1, offset: .5},
    {transform: `translate(${dx}px,${dy}px) scale(${end}) rotate(${dx > 0 ? 360 : -360}deg)`, opacity: .2}
  ], {duration: 720, delay: 260, easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'both'});
  anim.onfinish = () => { el.remove(); const t = $((byPlayer ? '.hud.bottom' : '.hud.top') + ' .hud-taken'); t?.classList.remove('catch'); void t?.offsetWidth; t?.classList.add('catch'); };
  anim.oncancel = () => el.remove();
}

// ---------- game HUD: who plays, what they have taken ----------
const VALUE = {p: 1, n: 3, b: 3, r: 5, q: 9, k: 0};
function hideHud() { board?.setTension?.(null); for (const el of document.querySelectorAll('.hud, .eval-bar')) el.hidden = true; }
function renderHud(chess, colour, levelName, thinking) {
  const taken = {w: [], b: []};
  for (const m of chess.history({verbose: true})) if (m.captured) taken[m.color].push(m.captured);
  const score = c => taken[c].reduce((a, p) => a + VALUE[p], 0);
  const order = 'qrbnp';
  const card = (who, c, isSimba) => {
    const el = $(isSimba ? '.hud.top' : '.hud.bottom');
    el.hidden = false;
    const active = !chess.isGameOver() && chess.turn() === c;
    el.classList.toggle('active', active);
    el.classList.toggle('is-thinking', isSimba && thinking);
    const diff = score(c) - score(c === 'w' ? 'b' : 'w');
    const pieces = taken[c].slice().sort((a, b) => order.indexOf(a) - order.indexOf(b));
    el.innerHTML = '';
    el.append(
      (() => {
        const f = h('span', {class: 'hud-face' + (isSimba ? ' cat' : ' you'), 'aria-hidden': 'true'});
        // Simba's face in the bar follows the game: his level face, fired up when he is winning, shocked when he is losing
        const mood = isSimba && controller?.level ? (controller.simbaMood?.() || 'calm') : null;
        if (mood) { f.dataset.mood = mood; f.append(h('img', {src: mood === 'winning' ? THUMB.master : mood === 'losing' ? thShock : THUMB[controller.level], alt: '', width: 40, height: 40})); }
        else f.innerHTML = isSimba ? simbaSVG() : pieceSVG(c + 'k');
        return f;
      })(),
      h('span', {class: 'hud-name'}, h('strong', {text: who}),
        h('small', {class: active ? 'hud-state on' : 'hud-state', text: isSimba ? (thinking ? t('thinkingShort') + '…' : levelName) : (active ? t('yourMove') + (chess.inCheck() ? ' · ' + t('check') : '') : t(c === 'w' ? 'white' : 'black'))})),
      (() => { const box = h('span', {class: 'hud-taken', 'aria-label': ''}); box.innerHTML = pieces.map(p => pieceSVG((c === 'w' ? 'b' : 'w') + p, 'mini')).join(''); return box; })(),
      diff > 0 ? h('span', {class: 'hud-score', text: '+' + diff}) : '');
  };
  card(t('simba'), colour === 'w' ? 'b' : 'w', true);
  card(t('you'), colour, false);
}
// Simba's poses, drawn for the club (loaded only when needed)
// Mascot-style poses (Canva AI from the Simba poster brief, keyed and trimmed in scripts/stitch-poses.py)
const POSE = name => ({leap: leapUrl, sleep: sleepUrl, sit: sitUrl, trophy: trophyUrl, think: thinkUrl, hello: helloUrl, shock: shockUrl, fired: firedUrl, shake: shakeUrl, detective: detectiveUrl, gm: gmUrl, coach: coachUrl, idea: ideaUrl})[name];
// Simba pops up from the bottom edge of the board for a moment: waving hello, shocked when he loses a big piece
let popTimer = 0;
function layered(pose, cls = '') {
  const L = LAYERS[pose];
  return h('span', {class: 'simba-layers ' + cls, 'data-pose': pose, 'aria-hidden': 'true'},
    ...Object.entries(L.parts).filter(([k]) => k === 'tail').map(([k, [src, x, y]]) => h('img', {class: 'part part-' + k, src, alt: '', width: L.w, height: L.h, style: `transform-origin:${x}% ${y}%`})),
    h('img', {class: 'base', src: L.base, alt: '', width: L.w, height: L.h}),
    ...Object.entries(L.parts).filter(([k]) => k !== 'tail').map(([k, [src, x, y]]) => h('img', {class: 'part part-' + k, src, alt: '', width: L.w, height: L.h, style: `transform-origin:${x}% ${y}%`})));
}
function catPop(pose) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  $('.cat-pop')?.remove(); clearTimeout(popTimer);
  const cat = LAYERS[pose] ? layered(pose, 'cat-pop ' + pose) : h('img', {class: 'cat-pop ' + pose, src: POSE(pose), alt: '', width: 300, height: 300});
  $('#board-host').append(cat);
  popTimer = setTimeout(() => { cat.classList.add('out'); setTimeout(() => cat.remove(), 450); }, LAYERS[pose] ? 2700 : 1700);
}
function catLeap() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const host = $('#board-host');
  const cat = h('img', {class: 'cat-leap', src: POSE('leap'), alt: '', width: 500, height: 449});
  host.append(cat);
  const w = host.clientWidth;
  const dir = lang === 'he' ? -1 : 1;
  cat.animate([{transform: `translate(${dir < 0 ? w : -260}px, 40%) rotate(${8 * dir}deg)`, opacity: 0},
    {transform: `translate(${w / 2 - 130}px, -10%) rotate(0deg)`, opacity: 1, offset: .5},
    {transform: `translate(${dir < 0 ? -260 : w}px, 40%) rotate(${-8 * dir}deg)`, opacity: 0}], {duration: 1500, easing: 'cubic-bezier(.3,.1,.3,1)'}).onfinish = () => cat.remove();
  if (dir < 0) cat.style.scale = '-1 1';
}
// story cards lean toward the mouse and catch a sliver of light (mouse only, and not with reduced motion)
function tiltCard(e) {
  if (e.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const el = e.currentTarget, r = el.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
  el.style.setProperty('--rx', (-y * 6).toFixed(2) + 'deg'); el.style.setProperty('--ry', (x * 8).toFixed(2) + 'deg');
  el.style.setProperty('--gx', ((x + .5) * 100).toFixed(1) + '%'); el.style.setProperty('--gy', ((y + .5) * 100).toFixed(1) + '%');
  el.classList.add('tilt');
}
function untiltCard(e) { e.currentTarget.classList.remove('tilt'); }
function simbaNap(on) {
  let cat = $('.cat-nap');
  if (!cat && on) {
    cat = h('div', {class: 'cat-nap', 'aria-hidden': 'true'}, layered('sleep'), h('span', {class: 'zzz'}, h('i', {text: 'z'}), h('i', {text: 'z'}), h('i', {text: 'Z'})));
    $('#board-host').append(cat);
    const wake = () => { simbaNap(false); };
    $('#board-host').addEventListener('pointerdown', wake, {once: true});
  }
  if (cat) { if (on) requestAnimationFrame(() => cat.classList.add('show')); else { cat.classList.remove('show'); setTimeout(() => { if (!cat.classList.contains('show')) cat.remove(); }, 500); } }
}
function simbaPeek(on) {
  let cat = $('.cat-peek');
  // at the Grandmaster level it is the grandmaster who peeks out while Stockfish thinks
  const pose = controller?.level === 'gm' ? 'gm' : 'think';
  if (cat && on && cat.dataset.pose !== pose) { cat.remove(); cat = null; }
  if (!cat && on) { cat = h('img', {class: 'cat-peek' + (pose === 'gm' ? ' gm' : ''), src: POSE(pose), alt: '', width: 280, height: 330, 'data-pose': pose}); $('#board-host').append(cat); }
  if (cat) { cat.classList.toggle('show', !!on); const lm = controller?.lastMove?.(); if (lm) { const [x] = board.xy(lm.to); cat.style.setProperty('--lean', ((x - 6) * 2.2).toFixed(1) + 'deg'); } }
}
// ---------- opening names: a small tag slides over the board when the game enters a known opening ----------
// Two sources: the hand-written names in four languages (content.js) and the full Lichess opening list (CC0, 3 865 lines,
// loaded the first time a game or review needs it) with family names and opening ideas in four languages (openings-know.js).
let ECO_DATA = null;
const loadEco = () => ECO_DATA ? Promise.resolve(ECO_DATA) : Promise.all([import('./openings-data.js'), import('./openings-know.js')])
  .then(([d, k]) => (ECO_DATA = {eco: d.ECO, family: k.FAMILY, idea: k.IDEA})).catch(() => null);
function openingInfo(moves) {
  const line = moves.join(' ');
  let best = null, len = 0, eco = null, elen = -1;
  for (const [l, name] of OPENINGS) if ((line === l || line.startsWith(l + ' ')) && l.length > len) { best = name; len = l.length; }
  if (ECO_DATA) for (const r of ECO_DATA.eco) if (r[0].length > elen && (line === r[0] || line.startsWith(r[0] + ' '))) { eco = r; elen = r[0].length; }
  if (!best && !eco) return null;
  const family = eco ? eco[2].split(':')[0] : null;
  const famName = family ? (ECO_DATA.family[family] ? pick([family, ...ECO_DATA.family[family]], lang) : family) : null;
  const idea = family && ECO_DATA.idea[family] ? pick(ECO_DATA.idea[family], lang) : null;
  const name = best ? pick(best, lang) : famName;
  return {name, eco: eco?.[1], full: eco?.[2], family: family || name, idea};
}
function openingName(moves) { return openingInfo(moves)?.name || null; }
function showOpening(name, info = null) {
  $('.opening-tag')?.remove();
  const sub = info?.eco ? info.eco + (info.full && info.full !== name ? ' · ' + info.full : '') : '';
  const tag = h('div', {class: 'opening-tag', 'aria-hidden': 'true'}, ic('book'), h('span', {}, h('small', {text: t('opening')}), h('strong', {text: name}), sub ? h('em', {dir: 'ltr', text: sub}) : null));
  $('#board-host').append(tag);
  setTimeout(() => tag.classList.add('out'), 3400);
  setTimeout(() => tag.remove(), 4000);
}
function clearResult() { $('.result-overlay')?.remove(); $('#board-host')?.classList.remove('wasted'); }
function showResult(mood, detail, gain = 0) {
  clearResult();
  const big = mood === 'youWin' ? t('victory') : mood === 'simbaWins' ? t('wasted') : t('drawBig');
  const rc = controller?.ratingChange;
  const small = (rc ? t('ratingChange', {r: rc.after, d: (rc.change >= 0 ? '+' : '') + rc.change}) + ' · ' : '') + (mood === 'youWin' ? (detail === t('simbaResigns') ? detail : controller?.level === 'gm' ? t('gmBeaten') : t('winSmall')) : mood === 'simbaWins' ? t('loseSmall') : detail) + (gain ? ' · +' + gain + ' ' + t('respect').toUpperCase() : '');
  const close = h('button', {type: 'button', class: 'result-close', onclick: () => clearResult()}, t('closeResult'));
  const box = h('div', {class: 'result-overlay ' + mood, role: 'status'},
    h('div', {class: 'result-card'}, h('img', {class: 'result-cat' + (mood === 'simbaWins' && controller?.level === 'gm' ? ' gm' : ''), src: POSE(mood === 'youWin' ? 'trophy' : mood === 'simbaWins' ? (controller?.level === 'gm' ? 'gm' : 'sit') : 'shake'), alt: ''}), h('p', {class: 'result-big', text: big}), h('p', {class: 'result-small', text: small}),
      h('div', {class: 'result-actions'}, h('button', {type: 'button', class: 'primary', onclick: () => { clearResult(); controller?.start(); }}, t('again')),
        controller?.chess?.history().length ? h('button', {type: 'button', class: 'review-open', onclick: () => transit(() => openReview(controller))}, ic('chart'), t('reviewBtn')) : '', close)));
  $('#board-host').append(box);
  sound.play(mood === 'youWin' ? 'win' : mood === 'simbaWins' ? 'lose' : 'draw');
  if (mood === 'youWin' && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const gold = controller?.level === 'gm'; confetti(box); fireworks(box, gold); }
}
// a short burst of fireworks over the result card: one canvas, a few hundred sparks, then it removes itself
// beating the Grandmaster level gets a longer, golden show
function fireworks(host, gold = false) {
  const cv = h('canvas', {class: 'fireworks', 'aria-hidden': 'true'});
  host.append(cv);
  const r = host.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const g = cv.getContext('2d'); g.scale(dpr, dpr);
  const colours = gold ? ['#ffd36a', '#ffb13d', '#fff1c2', '#ffe08a', '#ffffff'] : ['#ff3d8b', '#ffa13d', '#ffd27a', '#3de0ff', '#8a5cff', '#ffffff'];
  const sparks = [], total = gold ? 9 : 5, until = gold ? 4600 : 3200;
  const shell = (x, y) => { const c = colours[Math.floor(Math.random() * colours.length)]; for (let i = 0; i < 46; i++) { const a = Math.random() * Math.PI * 2, v = 1.2 + Math.random() * 3.2; sparks.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, c}); } };
  let t0 = performance.now(), shells = 0;
  const frame = now => {
    const t = now - t0;
    if (shells < total && t > shells * 380) { shell(r.width * (.2 + Math.random() * .6), r.height * (.15 + Math.random() * .35)); shells++; }
    g.clearRect(0, 0, r.width, r.height);
    g.globalCompositeOperation = 'lighter';
    for (const p of sparks) {
      if (p.life <= 0) continue;
      p.x += p.vx; p.y += p.vy; p.vy += .045; p.vx *= .985; p.vy *= .985; p.life -= .014;
      g.globalAlpha = Math.max(0, p.life); g.fillStyle = p.c;
      g.beginPath(); g.arc(p.x, p.y, 2.2 * p.life + .6, 0, 7); g.fill();
    }
    if (t < until && cv.isConnected) requestAnimationFrame(frame); else cv.remove();
  };
  requestAnimationFrame(frame);
}
function confetti(host) {
  const colours = ['#ff3d8b', '#ffa13d', '#ffd27a', '#3de0ff', '#8a5cff', '#ffffff'];
  for (let i = 0; i < 70; i++) {
    const c = h('i', {class: 'confetti'});
    c.style.left = Math.random() * 100 + '%';
    // every fifth piece of confetti is a tiny chess piece
    if (i % 5 === 0) { c.classList.add('piece'); c.innerHTML = pieceSVG((i % 10 ? 'w' : 'b') + 'kqrbnp'[i % 6], 'mini'); const z = 16 + Math.random() * 10; c.style.width = c.style.height = z + 'px'; }
    else { c.style.background = colours[i % colours.length]; c.style.width = (6 + Math.random() * 6) + 'px'; c.style.height = (10 + Math.random() * 8) + 'px'; }
    host.append(c);
    const x = (Math.random() - .5) * 160, r = (Math.random() - .5) * 900;
    c.animate([{transform: 'translate(0,-40px) rotate(0deg)', opacity: 1}, {transform: `translate(${x}px, ${380 + Math.random() * 260}px) rotate(${r}deg)`, opacity: 0}],
      {duration: 1600 + Math.random() * 1400, delay: Math.random() * 500, easing: 'cubic-bezier(.2,.6,.4,1)', fill: 'forwards'});
  }
}

// ---------- free game ----------
// ---------- post-game review: an advantage graph and the moments that decided the game ----------
const CAP = 1200;
const clampEval = s => s > 29000 - 200 ? CAP : s < -29000 + 200 ? -CAP : Math.max(-CAP, Math.min(CAP, s));
let reviewWorker = null;
function stopReview() { reviewWorker?.terminate(); reviewWorker = null; stopFilm?.(); }
let stopFilm = null;
function stockfishReviewer(sf) {
  return {
    onmessage: null, stopped: false, stockfish: true,
    terminate() { this.stopped = true; sf.stop(); },
    async postMessage({id, fens}) {
      for (let i = 0; i < fens.length; i++) {
        let r = null;
        try { r = await sf.ask(fens[i], 200, {elo: 0}); } catch { if (this.stopped) return; }
        if (this.stopped) return;
        this.onmessage?.({data: {id, type: 'progress', i, score: r ? r.score : null, move: r ? r.move : null}});
      }
      if (!this.stopped) this.onmessage?.({data: {id, type: 'done'}});
    }
  };
}
const severity = loss => loss >= 300 ? 'blunder' : loss >= 150 ? 'mistake' : loss >= 70 ? 'inaccuracy' : null;
const MARK = {blunder: '??', mistake: '?', inaccuracy: '?!'};
const iso = x => '\u2066' + x + '\u2069'; // keep chess notation left-to-right inside Hebrew text
function sanOf(fen, uci) {
  try { return new Chess(fen).move({from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || 'q'}).san; } catch { return uci; }
}
function openReview(game) {
  stopReview(); clearResult(); board.clearArrows(); board.setTension(null);
  const moves = game.chess.history({verbose: true});
  if (!moves.length) return;
  const colour = game.colour;
  const fens = moves.map(m => m.before).concat(moves.at(-1).after);
  const N = fens.length;
  let revealNext = false;
  const evals = new Array(N).fill(null), best = new Array(N).fill(null);
  // the final position is judged by the rules, not the engine
  const end = new Chess(fens[N - 1]);
  if (end.isCheckmate()) evals[N - 1] = end.turn() === 'w' ? -CAP : CAP;
  else if (end.isGameOver()) evals[N - 1] = 0;
  const firstNo = +fens[0].split(' ')[5] || 1, firstWhite = fens[0].split(' ')[1] === 'w';
  const moveNo = k => firstNo + Math.floor((k + (firstWhite ? 0 : 1)) / 2);
  const forPlayer = w => colour === 'w' ? w : -w;
  let current = N - 1, moments = [];

  app.dataset.phase = 'review';
  const progress = h('p', {class: 'status review-progress', role: 'status'});
  const graphBox = h('div', {class: 'review-graph'});
  const caption = h('p', {class: 'review-pos', 'aria-live': 'polite'});
  const summary = h('p', {class: 'review-summary'});
  const list = h('ol', {class: 'review-moments'});
  head.replaceChildren(h('h2', {class: 'panel-title', text: t('reviewBtn')}), progress);
  const op = openingInfo(moves.map(m => m.from + m.to + (m.promotion || ''))), opening = op?.name;
  // coach Simba gives the verdict in a speech bubble beside him
  const coach = h('div', {class: 'review-coach'}, h('img', {src: POSE('coach'), alt: '', width: 300, height: 300}), summary);
  panel.replaceChildren(graphBox, caption, coach, opening ? h('div', {class: 'review-opening'}, ic('book'), h('span', {}, h('strong', {text: t('opening') + ': ' + opening}), op.eco ? h('small', {dir: 'ltr', text: op.eco + (op.full && op.full !== opening ? ' · ' + op.full : '')}) : '', op.idea ? h('span', {class: 'opening-idea', text: t('openingIdea') + ' ' + op.idea}) : '')) : '', h('h3', {class: 'review-key', text: t('reviewKey')}), list,
    h('p', {class: 'fine', text: t(bot.sf?.worker ? 'reviewNoteSF' : 'reviewNote')}),
    // any game can be re-checked by Stockfish: it loads on request (about 2 MB) and the review starts over, deeper
    bot.sf?.worker ? '' : h('button', {type: 'button', class: 'ctl wide sf-review', onclick: async e => {
      const btn = e.currentTarget; btn.disabled = true; btn.classList.add('loading');
      const label = btn.querySelector('.sf-label');
      try {
        const {stockfish} = await import('./stockfish-bot.js');
        stockfish.onProgress = p => { label.textContent = t('sfReviewLoading', {p}); btn.style.setProperty('--load', p + '%'); };
        await stockfish.start();
        bot.sf = stockfish;
        if (controller === game) openReview(game);
      } catch { btn.disabled = false; btn.classList.remove('loading'); label.textContent = t('sfReviewFailed'); }
    }}, ic('chart'), h('span', {class: 'sf-label', text: t('sfReviewBtn')})));
  const prevBtn = h('button', {type: 'button', class: 'ctl', 'aria-label': t('reviewPrev'), onclick: () => { stopPlay(); show(current - 1); }}, ic('chevronPrev'));
  const nextBtn = h('button', {type: 'button', class: 'ctl', 'aria-label': t('reviewNext'), onclick: () => { stopPlay(); show(current + 1); }}, ic('chevronNext'));
  // replay: the whole game again, move by move, with the board's own animations
  let playing = 0;
  const playBtn = h('button', {type: 'button', class: 'ctl review-play', onclick: () => playing ? stopPlay() : startPlay()});
  const paintPlay = () => { playBtn.replaceChildren(ic(playing ? 'pause' : 'play'), h('span', {class: 'full'}, t(playing ? 'reviewPause' : 'reviewPlay'))); playBtn.setAttribute('aria-pressed', String(!!playing)); };
  function stopPlay() { clearInterval(playing); playing = 0; paintPlay(); }
  function startPlay() {
    if (current >= N - 1) show(0);
    playing = setInterval(() => { if (!document.contains(playBtn) || current >= N - 1) { stopPlay(); return; } show(current + 1); }, 1100);
    paintPlay();
  }
  paintPlay();
  // the film: the game plays by itself under cinema bars, and the camera leans in on the moments that decided it
  let film = null;
  const filmBtn = h('button', {type: 'button', class: 'ctl wide review-film', onclick: () => film ? endFilm() : startFilm()}, ic('film'), h('span', {text: t('filmBtn')}));
  coach.after(filmBtn);
  function endFilm() { if (!film) return; film.stop = true; film.el.classList.add('out'); const el = film.el; setTimeout(() => el.remove(), 450); film = null; stopFilm = null; board.zoomTo(null); delete app.dataset.film; }
  async function startFilm() {
    stopPlay();
    const cap = h('p', {class: 'film-cap'});
    const el = h('div', {class: 'film'}, h('i', {class: 'film-bar top'}), h('div', {class: 'film-bar bottom'}, cap, h('button', {type: 'button', class: 'film-stop', 'aria-label': t('filmStop'), title: t('filmStop'), onclick: endFilm}, ic('pause'))));
    document.body.append(el); app.dataset.film = '1';
    const me = film = {el, stop: false}; stopFilm = endFilm;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    $('#board-host').scrollIntoView({block: 'center', behavior: calm ? 'auto' : 'smooth'});
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const alive = () => !me.stop && document.contains(filmBtn);
    const key = new Map(moments.map(m => [m.k, m]));
    const sides = colour === 'w' ? [t('you'), t('simba')] : [t('simba'), t('you')];
    show(0); cap.replaceChildren(h('b', {class: 'big', text: t('filmTitle', {w: sides[0], b: sides[1]})}), opening ? h('span', {text: ' · ' + opening}) : '');
    await wait(1600);
    for (let k = 0; k < moves.length && alive(); k++) {
      const m = moves[k], mom = key.get(k), last = k === moves.length - 1;
      const big = !!mom || last || m.san.includes('#') || (m.captured && 'qr'.includes(m.captured)) || !!m.promotion;
      if (big && !calm) { board.zoomTo(m.to); await wait(700); if (!alive()) break; }
      show(k + 1);
      cap.replaceChildren(h('b', {class: (big ? 'big ' : '') + (mom ? mom.kind : last ? 'final' : ''), text: moveNo(k) + (m.color === 'w' ? '. ' : '… ') + iso(m.san) + (mom ? ' ' + MARK[mom.kind] : '')}), mom ? h('span', {text: ' ' + t(mom.kind)}) : '');
      await wait(big ? 1900 : 640);
      if (big && !calm && alive()) { board.zoomTo(null); await wait(380); }
    }
    if (film === me) { await wait(1100); if (film === me) endFilm(); }
  }
  $('#board-controls').replaceChildren(prevBtn, playBtn, nextBtn,
    h('button', {type: 'button', class: 'ctl', onclick: () => { stopReview(); game.showSetup(); }}, ic('plus'), h('span', {class: 'full'}, t('newGame')), h('span', {class: 'short', 'aria-hidden': 'true'}, t('newShort'))));

  function draw() {
    const W = 600, H = 170, mid = H / 2;
    const xs = i => N > 1 ? 8 + (W - 16) * i / (N - 1) : W / 2;
    const ys = w => mid - (mid - 10) * Math.tanh(forPlayer(w) / 450);
    const known = evals.map((e, i) => [i, e]).filter(([, e]) => e !== null);
    let line = '', area = '';
    if (known.length) {
      line = known.map(([i, e], j) => (j ? 'L' : 'M') + xs(i).toFixed(1) + ' ' + ys(e).toFixed(1)).join(' ');
      area = `M${xs(known[0][0]).toFixed(1)} ${mid} ` + known.map(([i, e]) => 'L' + xs(i).toFixed(1) + ' ' + ys(e).toFixed(1)).join(' ') + ` L${xs(known.at(-1)[0]).toFixed(1)} ${mid} Z`;
    }
    const reveal = revealNext; revealNext = false;
    const dots = moments.map((m, j) => `<circle class="rv-dot ${m.kind}" style="--i:${j}" cx="${xs(m.k + 1).toFixed(1)}" cy="${ys(evals[m.k + 1]).toFixed(1)}" r="7"/>`).join('');
    graphBox.innerHTML = `<svg viewBox="0 0 ${W} ${H}"${reveal ? ' class="reveal"' : ''} role="img" aria-label="${t('reviewGraph')}" preserveAspectRatio="none">
      <defs><clipPath id="rv-up"><rect x="0" y="0" width="${W}" height="${mid}"/></clipPath><clipPath id="rv-down"><rect x="0" y="${mid}" width="${W}" height="${mid}"/></clipPath>
      <linearGradient id="rv-g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3de0ff" stop-opacity=".85"/><stop offset="1" stop-color="#3de0ff" stop-opacity=".15"/></linearGradient>
      <linearGradient id="rv-g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff3d8b" stop-opacity=".15"/><stop offset="1" stop-color="#ff3d8b" stop-opacity=".85"/></linearGradient></defs>
      <rect class="rv-bg" x="0" y="0" width="${W}" height="${H}" rx="10"/>
      <path d="${area}" fill="url(#rv-g1)" clip-path="url(#rv-up)"/><path d="${area}" fill="url(#rv-g2)" clip-path="url(#rv-down)"/>
      <line class="rv-mid" x1="0" y1="${mid}" x2="${W}" y2="${mid}"/>
      <path class="rv-line" d="${line}" pathLength="1"/>
      <line class="rv-cursor" x1="${xs(current)}" y1="4" x2="${xs(current)}" y2="${H - 4}"/>
      ${dots}</svg>
      <span class="rv-label up">${t('reviewYou')}</span><span class="rv-label down">${t('simba')}</span>`;
    const svg = graphBox.querySelector('svg');
    svg.onclick = e => { stopPlay(); const r = svg.getBoundingClientRect(); const fx = (e.clientX - r.left) / r.width; show(Math.round(fx * (N - 1))); };
  }
  function show(i, moment = null) {
    i = Math.max(0, Math.min(N - 1, i)); current = i;
    const c = new Chess(fens[i]);
    board.set({chess: c, orientation: colour, interactive: false, last: i > 0 ? {from: moves[i - 1].from, to: moves[i - 1].to} : null});
    board.clearArrows();
    if (moment) {
      board.arrow(moves[i].from, moves[i].to, {colour: '#ff4d4d'});
      if (best[i]) { board.arrow(best[i].slice(0, 2), best[i].slice(2, 4), {colour: '#3dff9a', keep: true}); board.ghost(best[i].slice(0, 2), best[i].slice(2, 4)); }
    }
    const e = evals[i];
    if (e !== null) game.showEval(forPlayer(e));
    const label = i === 0 ? t('reviewStart') : t('reviewAfter', {move: iso(moveNo(i - 1) + (moves[i - 1].color === 'b' ? '… ' : '. ') + moves[i - 1].san)}) + (i === N - 1 ? ' · ' + t('reviewEnd') : '');
    caption.replaceChildren(h('strong', {text: label}), e !== null ? h('span', {class: 'rv-score', text: ' ' + (forPlayer(e) >= 0 ? '+' : '−') + (Math.abs(forPlayer(e)) / 100).toFixed(1)}) : '',
      moment ? h('small', {text: ' ' + t('reviewArrows')}) : '');
    if (moment && best[i]) {
      // in words: what the suggested move does and what was wrong with the move played
      const good = explainText(fens[i], best[i], lang), wrong = explainBadText(fens[i], moves[i].from + moves[i].to + (moves[i].promotion || ''), lang);
      if (wrong) caption.append(h('span', {class: 'rv-why bad'}, h('b', {text: iso(moves[i].san) + ' '}), wrong));
      if (good) caption.append(h('span', {class: 'rv-why good'}, h('b', {text: iso(sanOf(fens[i], best[i])) + ' '}), good));
    }
    prevBtn.disabled = i === 0; nextBtn.disabled = i === N - 1;
    list.querySelectorAll('button').forEach(b => b.classList.toggle('active', +b.dataset.k === i && !!moment));
    draw();
  }
  function finish() {
    // the finished graph draws itself in once, then the decisive moments pop up on it
    revealNext = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    moments = [];
    let counts = {blunder: 0, mistake: 0, inaccuracy: 0};
    for (let k = 0; k < moves.length; k++) {
      if (moves[k].color !== colour || evals[k] === null || evals[k + 1] === null) continue;
      const before = forPlayer(evals[k]), after = forPlayer(evals[k + 1]);
      // already winning by a mile and still winning: not worth flagging
      if (before > 900 && after > 600) continue;
      const loss = before - after;
      const kind = severity(loss);
      if (!kind || !best[k] || best[k] === moves[k].from + moves[k].to + (moves[k].promotion || '')) continue;
      counts[kind]++;
      moments.push({k, kind, loss});
    }
    coach.classList.add('done');
    summary.textContent = moments.length ? t('reviewSummary', {b: counts.blunder, m: counts.mistake, i: counts.inaccuracy}) : t('reviewClean');
    const top = moments.slice().sort((a, b) => b.loss - a.loss).slice(0, 5).sort((a, b) => a.k - b.k);
    list.replaceChildren(...top.map(m => h('li', {}, h('button', {type: 'button', class: 'rv-moment ' + m.kind, 'data-k': m.k, onclick: () => { stopPlay(); show(m.k, m); }},
      h('b', {text: t(m.kind) + ' ' + MARK[m.kind]}),
      h('span', {text: t('reviewMoment', {n: moveNo(m.k) + (moves[m.k].color === 'b' ? '…' : ''), played: iso(moves[m.k].san), best: iso(sanOf(fens[m.k], best[m.k]))})}),
      h('small', {text: t('reviewLoss', {p: (Math.min(m.loss, 900) / 100).toFixed(1)})})))));
    if (!top.length) list.previousElementSibling.hidden = true;
    progress.replaceChildren();
    // for the coach's summary: how many of the player's errors left a piece to be taken, how many missed a blow
    const serious = moments.filter(m => m.kind !== 'inaccuracy');
    logStore.review(gameId(moves), {b: counts.blunder, m: counts.mistake,
      hung: serious.filter(m => best[m.k + 1] && sanOf(fens[m.k + 1], best[m.k + 1]).includes('x')).length,
      missed: serious.filter(m => /[x+#]/.test(sanOf(fens[m.k], best[m.k]))).length});
    // Simba's own slips (he plays like a person now): did the player punish them?
    const slips = [];
    for (let k = 0; k + 1 < moves.length; k++) {
      if (moves[k].color === colour || evals[k] === null || evals[k + 1] === null) continue;
      const before = -forPlayer(evals[k]), after = -forPlayer(evals[k + 1]);
      if (before - after < 300 || before < -900) continue;
      const punished = evals[k + 2] !== null && forPlayer(evals[k + 2]) >= forPlayer(evals[k + 1]) - 120;
      slips.push({k, punished, loss: before - after});
    }
    if (slips.length) {
      const no = j => moveNo(j) + (moves[j].color === 'b' ? '…' : '.');
      list.after(h('section', {class: 'slips'}, h('h3', {class: 'review-key', text: t('slipsTitle')}),
        h('ol', {class: 'review-moments'}, ...slips.sort((a, b) => b.loss - a.loss).slice(0, 3).sort((a, b) => a.k - b.k).map(sl => h('li', {}, h('button', {type: 'button', class: 'rv-moment slip' + (sl.punished ? ' punished' : ''), 'data-k': sl.k + 1, onclick: () => {
          stopPlay(); show(sl.k + 1);
          const b = best[sl.k + 1], mine = moves[sl.k + 1];
          if (!sl.punished && mine) board.arrow(mine.from, mine.to, {colour: '#ff4d4d'});
          if (b) { board.arrow(b.slice(0, 2), b.slice(2, 4), {colour: '#3dff9a', keep: true}); if (!sl.punished) board.ghost(b.slice(0, 2), b.slice(2, 4)); }
        }},
          h('b', {text: t(sl.punished ? 'slipPunished' : 'slipMissed')}),
          h('span', {text: t('slipLine', {n: no(sl.k), san: iso(moves[sl.k].san)}) + ' ' + (sl.punished
            ? t('slipYou', {move: iso(no(sl.k + 1) + moves[sl.k + 1].san)})
            : best[sl.k + 1] ? t('slipBest', {move: iso(no(sl.k + 1) + sanOf(fens[sl.k + 1], best[sl.k + 1]))}) : '')})))))));
    }
    // a game the player was winning and did not win: the last such position goes to "Finish the won game"
    const end = new Chess(fens[N - 1]), won = end.isCheckmate() && end.turn() !== colour;
    if (!won && !game.from?.win) {
      let k = -1;
      for (let j = 0; j < moves.length; j++) if (moves[j].color === colour && evals[j] !== null && forPlayer(evals[j]) >= 500 && forPlayer(evals[j]) < 20000) k = j;
      if (k >= 0) {
        winStore.addOwn(fens[k], colour);
        list.after(h('section', {class: 'own-card win-card'}, h('h3', {}, ic('medal'), t('winCard')), h('p', {text: t('winCardLead', {n: moveNo(k)})}),
          h('button', {type: 'button', class: 'ctl strong', onclick: () => { stopReview(); playWin(fens[k], colour, t('winLabel', {name: t('winOwn', {d: longDate(today(), false)})}), winKey(fens[k])); }}, ic('next'), t('winPlay'))));
      }
    }
    // the player's own mistakes become puzzles (a set in the diary, solved like the coach's homework)
    const own = ownPositions(moments, fens, best, evals, forPlayer);
    if (own.length) {
      const code = encodeSet({title: t('ownTitle', {d: longDate(today(), false)}), date: today(), positions: own});
      ownStore.add({code, date: today(), n: own.length});
      list.after(h('section', {class: 'own-card'}, h('h3', {}, ic('hint'), t('ownCard')), h('p', {text: t('ownLead', {n: own.length})}),
        h('button', {type: 'button', class: 'ctl strong', onclick: () => { stopReview(); setMode('hw', {puzzle: 'link:' + code}); }}, ic('next'), t('ownSolve'))));
    }
    show(top.length ? top[0].k : N - 1, top[0] || null);
  }
  const todo = fens.map((f, i) => i).filter(i => evals[i] === null);
  progress.textContent = t('reviewWorking', {n: 0, total: todo.length});
  draw(); show(N - 1);
  // after a Grandmaster game Stockfish is already loaded: it reviews the game instead of Simba's own engine
  reviewWorker = bot.sf?.worker ? stockfishReviewer(bot.sf) : makeWorker();
  const id = Date.now();
  let done = 0;
  reviewWorker.onmessage = ({data}) => {
    if (data.id !== id) return;
    if (data.type === 'done') { stopReview(); finish(); return; }
    const i = todo[data.i];
    if (data.score !== null) {
      const stm = fens[i].split(' ')[1];
      evals[i] = clampEval(stm === 'w' ? data.score : -data.score);
      best[i] = data.move;
    }
    done++;
    progress.textContent = t('reviewWorking', {n: done, total: todo.length});
    if (done % 4 === 0 || done === todo.length) draw();
  };
  reviewWorker.postMessage({type: 'review', id, fens: todo.map(i => fens[i])});
  announce(t('reviewBtn'));
}

// ---------- the player's own games from outside: a score sheet typed in, a PGN, or recent games from Lichess ----------
// Russian score sheets write Кр Ф Л С К for the pieces; castling may be written with zeros
const sheetToSan = text => text.replace(/Кр/g, 'K').replace(/Ф/g, 'Q').replace(/Л/g, 'R').replace(/С/g, 'B').replace(/К/g, 'N').replace(/[хХ×]/g, 'x').replace(/0-0-0/g, 'O-O-O').replace(/0-0/g, 'O-O').replace(/[—–]/g, '-');
function parseGame(text) {
  const src = sheetToSan(String(text || '').slice(0, 20000)).trim();
  if (!src) return null;
  const c = new Chess();
  try { c.loadPgn(src); } catch {
    // plain moves, with or without numbers
    c.reset();
    for (const tok of src.replace(/\{[^}]*\}/g, ' ').split(/\s+/)) { const m = tok.replace(/^\d+\.+/, '').replace(/[?!]+$/, ''); if (!m || /^(1-0|0-1|1\/2-1\/2|\*)$/.test(m)) continue; try { c.move(m); } catch { break; } }
  }
  if (c.history().length < 4) return null;
  const res = /(1-0|0-1|1\/2-1\/2)\s*$/.exec(src)?.[1] || c.header?.().Result || '';
  return {chess: c, result: res};
}
async function lichessGames(nick) {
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
  return h('details', {class: 'own-box'}, h('summary', {text: t('ownGameTitle')}), h('p', {class: 'fine', text: t('ownGameLead')}),
    area, h('div', {class: 'hw-share'}, side, h('button', {type: 'button', class: 'ctl strong', onclick: () => { const g = parseGame(area.value); if (!g) { msg.textContent = t('ownGameBad'); return; } open(g, side.value, t('ownGameLabel')); }}, ic('chart'), t('ownGameReview'))),
    h('p', {class: 'fine own-sep', text: t('ownGameOr')}),
    h('div', {class: 'group-add'}, nick, h('button', {type: 'button', class: 'ctl', onclick: load}, t('ownGameLoad'))), h('p', {class: 'fine', text: t('ownGamePrivacy')}), list, msg);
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
    this.token++; bot.cancel(); stopReview();
    // from = {fen, colour, label}: a game of the tournament continued against Simba from a chosen move
    this.from = from;
    this.colour = from ? from.colour : this.settings.colour === 'random' ? (Math.random() < .5 ? 'w' : 'b') : this.settings.colour;
    // a won position is played out against a Simba who defends properly
    this.level = from?.win ? 'expert' : this.settings.level;
    this.chess = from ? new Chess(from.fen) : new Chess();
    this.over = null; this.rated = false; this.ratingChange = null; this.lastScore = undefined;
    $('#next-steps').hidden = true;
    clearResult(); board.clearArrows();
    this.clockStart();
    const ev = $('.eval-bar'); ev.hidden = false; ev.style.setProperty('--p', '50%'); ev.querySelector('.eval-num')?.remove();
    board.set({chess: this.chess, orientation: this.colour, interactive: true, mover: this.colour, last: null});
    this.status = h('p', {class: 'status', role: 'status'});
    // first Grandmaster game: show how much of the engine has arrived instead of a silent wait
    // while Stockfish thinks, the status line shows how deep it has already looked
    bot.onDepth = d => { if (controller !== this || this.chess.turn() === this.colour) return; const el = this.status.querySelector('.thinking'); if (el && d && d < 100) { el.textContent = t('thinkingDepth', {d}); el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); } };
    bot.onLoad = p => { if (controller !== this) return; this.loadPct = p; this.status.classList.toggle('loading', p < 100); this.status.style.setProperty('--load', p + '%'); this.update(); };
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
    setTimeout(() => { if (controller === this && !this.over) catPop(this.level === 'gm' ? 'gm' : 'hello'); }, 500);
    board.startFx();
    if (this.chess.turn() !== this.colour) { voice.say('helloBlack', {force: true}); this.botTurn(); }
    else voice.say('hello', {force: true});
  }
  update() {
    if (this.loadPct === undefined) this.loadPct = 100;
    const thinking = bot.busy && this.chess.turn() !== this.colour;
    this.status.replaceChildren();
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
    this.movesList.replaceChildren(...Array.from({length: Math.ceil(hist.length / 2)}, (_, i) =>
      h('li', {}, h('b', {text: (i + 1) + '.'}), figurine(hist[i * 2], 'w'), hist[i * 2 + 1] ? figurine(hist[i * 2 + 1], 'b') : '')));
    this.movesList.scrollTop = this.movesList.scrollHeight;
    // the newest move slides into the list
    if (hist.length > (this.listCount || 0)) this.movesList.querySelector('li:last-child span:last-child')?.classList.add('fresh');
    this.listCount = hist.length;
    if (hist.length && hist.length <= 20) {
      const info = openingInfo(this.chess.history({verbose: true}).map(m => m.from + m.to + (m.promotion || '')));
      const key = info && (info.full || info.name);
      if (info && key !== this.openingShown) { this.openingShown = key; showOpening(info.name, info); seenOpenings.add(info.family); announce(t('opening') + ': ' + info.name); }
    }
    const playerMoves = this.chess.history().length - (this.colour === 'b' ? 1 : 0);
    this.undoBtn.disabled = playerMoves <= 0 && !thinking;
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
    this.colour = colour; this.chess = new Chess(fen); this.over = null; clearResult();
    board.set({chess: this.chess, orientation: colour, mover: colour});
    this.update();
    if (this.chess.turn() !== colour) this.botTurn();
  }
  // if the player thinks for a long time, Simba dozes off behind the board; any touch wakes him
  napWatch(waiting) {
    clearTimeout(this.napTimer); simbaNap(false);
    if (waiting) this.napTimer = setTimeout(() => { if (controller === this && !this.over) simbaNap(true); }, 25000);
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
    if (this.over || this.chess.turn() !== this.colour || bot.busy) return;
    let move;
    try { move = this.chess.move({from, to, promotion}); } catch { return; }
    board.clearArrows(); this.whyEl?.replaceChildren();
    const token = this.token;
    if (move.captured === 'q' || move.captured === 'r') setTimeout(() => { if (controller === this) catPop('shock'); }, 420);
    await board.set({last: {from, to}});
    if (token !== this.token || controller !== this) return;
    announce(moveWords(move));
    this.remark(move, true);
    this.clockPress(this.colour);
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
    await board.set({last: {from: move.from, to: move.to}});
    if (token !== this.token) return;
    this.clockPress(this.colour === 'w' ? 'b' : 'w');
    announce(t('simbaMoved', {move: moveWords(move)}));
    if (typeof reply.score === 'number' && reply.score > 29700 && !this.mateShown && !this.chess.isGameOver()) {
      // Simba has found a forced mate and says so, like a stamp in a game
      this.mateShown = true;
      const n = Math.ceil((30000 - reply.score) / 2);
      if (n >= 2) setTimeout(() => { if (controller === this && !this.over) { board.stamp(t('mateIn', {n, w: n % 10 >= 2 && n % 10 <= 4 && (n < 12 || n > 14) ? 'хода' : 'ходов'}), null, true); catPop('sit'); } }, 500);
    }
    if (typeof reply.score === 'number' && reply.score < -250 && !this.firedShown && !this.chess.isGameOver()) { this.firedShown = true; setTimeout(() => { if (controller === this && !this.over) catPop('fired'); }, 300); }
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
    if (this.from || this.rated || this.chess.history().length < 6) return;
    this.rated = true;
    this.ratingChange = rating.update(this.settings.human && ['novice', 'club'].includes(this.level) ? humanElo(this.settings.human) : levelElo(this.level, this.settings.gmElo), score);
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
    this.clock = {w: +m[1] * 60000, b: +m[1] * 60000, inc: +m[2] * 1000, run: null, at: 0};
  }
  clockLeft(c) { const k = this.clock; return Math.max(0, k[c] - (k.run === c ? performance.now() - k.at : 0)); }
  // the side that has just moved stops its clock and gets the increment; the other side's clock starts
  clockPress(moved) {
    const k = this.clock; if (!k || this.over) return;
    if (k.run === moved) k[moved] = this.clockLeft(moved) + k.inc;
    k.run = moved === 'w' ? 'b' : 'w'; k.at = performance.now();
    clearInterval(this.clockTimer);
    this.clockTimer = setInterval(() => {
      if (controller !== this) return this.clockStop();
      this.clockPaint();
      if (this.over || k.run !== this.colour) return;
      const left = this.clockLeft(this.colour);
      if (left <= 0) return this.flag();
      // one quiet signal when ten seconds are left
      if (left < 10000 && !k.warned) { k.warned = true; sound.play('check'); announce(t('clockLow')); }
      if (left > 12000) k.warned = false;
    }, 250);
    this.clockPaint();
    // a hidden tab (a call, a message) does not cost time: the clock waits until the game is on screen again
    if (!this.clockVis) {
      this.clockVis = () => {
        const c = this.clock; if (controller !== this) return document.removeEventListener('visibilitychange', this.clockVis);
        if (!c || this.over) return;
        if (document.hidden) { if (c.run) { c[c.run] = this.clockLeft(c.run); c.held = c.run; c.run = null; } }
        else if (c.held) { c.run = c.held; c.held = null; c.at = performance.now(); this.clockPaint(); }
      };
      document.addEventListener('visibilitychange', this.clockVis);
    }
  }
  clockStop() { clearInterval(this.clockTimer); if (this.clock?.run) { this.clock[this.clock.run] = this.clockLeft(this.clock.run); this.clock.run = null; } }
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
  // the player's time has run out
  flag() {
    this.token++; bot.cancel(); this.clockStop();
    this.over = t('timeOut'); this.update();
    app.dataset.result = 'simbaWins';
    announce(t('resultTitle') + '. ' + this.over);
    if (this.chess.history().length) logStore.game(gameId(this.chess.history({verbose: true})), 'l', this.level);
    this.rate(0);
    setTimeout(() => { if (this.over) showResult('simbaWins', this.over, 0); }, 450);
    showNextSteps({again: () => this.start()});
    if (this.chess.history().length) panel.prepend(h('button', {type: 'button', class: 'ctl review-open wide', onclick: () => transit(() => openReview(this))}, ic('chart'), h('span', {text: t('reviewBtn')})));
  }
  resign() {
    this.clockStop();
    this.over = t('simbaResigns');
    if (this.chess.history().length) logStore.game(gameId(this.chess.history({verbose: true})), 'w', this.level);
    this.update();
    app.dataset.result = 'youWin';
    announce(t('resultTitle') + '. ' + this.over);
    const gain = 100 * ({novice: 1, club: 2, expert: 3, master: 5, gm: 8}[this.level] || 1);
    respect.add(gain);
    this.rate(1);
    setTimeout(() => { if (this.over) showResult('youWin', this.over, gain); }, 450);
    showNextSteps({again: () => this.start()});
    if (this.chess.history().length) panel.prepend(h('button', {type: 'button', class: 'ctl review-open wide', onclick: () => transit(() => openReview(this))}, ic('chart'), h('span', {text: t('reviewBtn')})));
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
      if (mood === 'youWin') { const n = Math.ceil(c.history().length / 2); winStore.win(this.from.win, n); logStore.day('win'); result = t('winDone', {n}); this.over = result; }
      else { result = t(c.isStalemate() ? 'winStale' : mood === 'draw' ? 'winDraw' : 'winLost'); this.over = result; }
    } else if (c.history().length) logStore.game(gameId(c.history({verbose: true})), mood === 'youWin' ? 'w' : mood === 'draw' ? 'd' : 'l', this.level);
    this.update();
    app.dataset.result = mood;
    announce(t('resultTitle') + '. ' + result);
    voice.say(mood === 'draw' ? 'draw' : mood, {force: true});
    const gain = mood === 'youWin' ? 100 * ({novice: 1, club: 2, expert: 3, master: 5, gm: 8}[this.level] || 1) : mood === 'draw' ? 30 : 0;
    if (gain) respect.add(gain);
    this.rate(mood === 'youWin' ? 1 : mood === 'draw' ? .5 : 0);
    if (mood === 'youWin') {
      badges.earn('firstWin');
      if (c.history().length <= 50) badges.earn('quick');
      if (!this.helped) badges.earn('noHints');
      if (this.level === 'master') badges.earn('master');
      if (this.level === 'gm') { badges.earn('stockfish'); badges.earn('master'); }
    } else if (mood === 'draw') badges.earn('draw');
    // the mating move plays again, slowly, while the board leans in toward the king
    if (c.isCheckmate() && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const lm = c.history({verbose: true}).at(-1); board.mateReplay(lm.from, lm.to); }
    if (mood === 'simbaWins') $('#board-host').classList.add('wasted');
    if (mood === 'draw') { board.drawFx(); catPop('shake'); }
    setTimeout(() => { if (this.over) showResult(mood, result, gain); }, c.isCheckmate() && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 1900 : mood === 'draw' && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 1500 : 450);
    showNextSteps({again: () => this.start()});
    if (c.history().length) panel.prepend(h('button', {type: 'button', class: 'ctl review-open wide', onclick: () => transit(() => openReview(this))}, ic('chart'), h('span', {text: t('reviewBtn')})));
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
    this.helped = true;
    const wasThinking = bot.busy;
    this.token++; bot.cancel();
    const steps = wasThinking ? 1 : (this.chess.turn() === this.colour ? 2 : 1);
    for (let i = 0; i < steps; i++) {
      if (this.chess.history().length <= (this.colour === 'b' ? 1 : 0)) break;
      this.chess.undo();
    }
    this.over = null;
    delete app.dataset.result;
    clearResult();
    $('#next-steps').hidden = true;
    voice.say('undo');
    this.update();
    if (this.chess.turn() !== this.colour) this.botTurn();
  }
}

// ---------- grandmaster positions ----------
const puzzleState = (() => {
  try { const saved = JSON.parse(sessionStorage.getItem('simba-positions')); if (Array.isArray(saved) && saved.length === PUZZLES.length) return saved; } catch {}
  return PUZZLES.map(() => 'open');
})();
const savePuzzles = () => { try { sessionStorage.setItem('simba-positions', JSON.stringify(puzzleState)); } catch {} };
// ---------- the tournament's games: replay, notes, "guess the move", continue against Simba ----------
const STAGE_KEY = {final: 'stageFinal', bronze: 'stageBronze', semifinal: 'stageSemi', league: 'stageLeague'};
const LANG_I = {en: 0, ru: 1, he: 2, fr: 3}[lang] ?? 0;
const pname = n => ARCHIVE_NAMES[n] ? pick(ARCHIVE_NAMES[n], lang) : n;
const surname = n => { const full = pname(n); return n === 'Lê Quang Liêm' ? full : full.split(' ').slice(1).join(' ') || full; };
let archive = null;
const loadArchive = () => archive || (archive = import('./archive-data.js').then(m => m.GAMES).catch(e => { archive = null; throw e; }));
class GamesController {
  constructor(open) {
    this.token = 0; this.filter = 'all';
    app.dataset.phase = 'games';
    board.set({chess: new Chess(), orientation: 'w', interactive: false, last: null});
    head.replaceChildren(h('h2', {class: 'panel-title', text: t('gamesTitle')}), h('p', {class: 'status', text: t('loading')}));
    panel.replaceChildren(); $('#board-controls').replaceChildren();
    Promise.all([loadArchive(), loadEco()]).then(([games]) => {
      if (controller !== this) return;
      this.games = games;
      const g = open && games.find(x => x.id === open.id);
      g ? this.open(g, open.ply || 0) : this.list();
    }).catch(() => { if (controller === this) head.replaceChildren(h('h2', {class: 'panel-title', text: t('gamesTitle')}), h('p', {class: 'status', text: t('gamesFailed')})); });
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
    this.revertTimer = setTimeout(() => { if (controller !== this) return; this.chess.undo(); board.set({last: null, interactive: true}); }, 1000);
    void mv;
  }
  async reveal() {
    const want = new Chess(this.chess.fen()).move(this.sans[this.ply]);
    board.arrow(want.from, want.to);
    await new Promise(r => setTimeout(r, 700));
    if (controller !== this) return;
    this.waiting = false; this.go(this.ply + 1);
  }
  startAuto() { if (this.ply >= this.sans.length) this.go(0); this.auto = setInterval(() => { if (controller !== this || this.waiting) return this.stopAuto(); this.go(this.ply + 1); }, 1100); this.paintAuto(); }
  stopAuto() { clearInterval(this.auto); this.auto = 0; this.paintAuto(); }
  paintAuto() { this.autoBtn?.replaceChildren(ic(this.auto ? 'pause' : 'play'), h('span', {class: 'full'}, t(this.auto ? 'reviewPause' : 'reviewPlay'))); }
  // continue this game against Simba from the current move, taking the side to move
  playFromHere() {
    const fen = this.chess.fen(), colour = this.chess.turn(), g = this.g, ply = this.ply;
    if (this.chess.isGameOver()) return;
    const label = surname(g.w) + ' — ' + surname(g.b) + ', ' + t('afterMove', {n: Math.max(1, Math.ceil(ply / 2))});
    // switched without the cross-fade: the new game has to start right away, from this position
    setModeNow('play', {push: true});
    controller.settings = {...controller.settings, colour};
    controller.start({fen, colour, label});
  }
}
// ---------- "Finish the won game": positions with extra material, to be played out to mate against Simba ----------
// (children drop most of their points here: a piece up, and then a stalemate or a lost queen)
const WINS = [
  {id: 'queen', fen: '6k1/5pp1/7p/8/8/8/5PPP/3Q2K1 w - - 0 1', piece: 'wq', name: ['An extra queen', 'Лишний ферзь', 'מלכה עודפת', 'Une dame de plus']},
  {id: 'rook', fen: '6k1/5pp1/7p/8/8/8/5PPP/3R2K1 w - - 0 1', piece: 'wr', name: ['An extra rook', 'Лишняя ладья', 'צריח עודף', 'Une tour de plus']},
  {id: 'knight', fen: '3r2k1/ppp2pp1/7p/8/8/2N5/PPP2PPP/4R1K1 w - - 0 1', piece: 'wn', name: ['An extra knight', 'Лишний конь', 'פרש עודף', 'Un cavalier de plus']},
  {id: 'rooks', fen: '3r2k1/ppp2pp1/7p/8/8/8/PPP2PPP/R3R1K1 w - - 0 1', piece: 'wr', name: ['Two rooks against one', 'Две ладьи против одной', 'שני צריחים מול אחד', 'Deux tours contre une']},
  {id: 'passed', fen: '8/5kpp/8/8/P7/8/5KPP/8 w - - 0 1', piece: 'wp', name: ['A distant passed pawn', 'Отдалённая проходная пешка', 'רגלי חופשי מרוחק', 'Un pion passé éloigné']},
  {id: 'pawns', fen: '8/6pp/4k3/8/8/4K3/PPP3PP/8 w - - 0 1', piece: 'wp', name: ['Three extra pawns', 'Три лишние пешки', 'שלושה רגלים עודפים', 'Trois pions de plus']}
];
const winStore = {
  get() { try { const d = JSON.parse(localStorage.getItem('simba-wins') || '{}'); return {own: Array.isArray(d.own) ? d.own.filter(x => x && typeof x.fen === 'string') : [], done: d.done && typeof d.done === 'object' ? d.done : {}}; } catch { return {own: [], done: {}}; } },
  save(d) { try { localStorage.setItem('simba-wins', JSON.stringify(d)); } catch {} },
  addOwn(fen, colour) { const d = this.get(); if (!d.own.some(x => x.fen === fen)) d.own = [{fen, colour, d: today()}, ...d.own].slice(0, 12); this.save(d); },
  win(key, moves) { const d = this.get(); d.done[key] = Math.min(d.done[key] || 999, moves); this.save(d); }
};
const winKey = fen => { let x = 0; for (const ch of fen) x = (x * 31 + ch.charCodeAt(0)) | 0; return 'o' + (x >>> 0).toString(36); };
function playWin(fen, colour, label, key) {
  setModeNow('play', {push: true});
  controller.settings = {...controller.settings, colour};
  controller.start({fen, colour, label, win: key});
}
function winEntry() {
  const d = winStore.get();
  const btn = (key, fen, colour, piece, name, small) => {
    const b = h('button', {type: 'button', class: 'theme-btn' + (d.done[key] ? ' done' : ''), onclick: () => playWin(fen, colour, t('winLabel', {name}), key)},
      h('span', {class: 'theme-pc'}), h('span', {}, h('strong', {text: name}), h('small', {text: d.done[key] ? t('winBest', {n: d.done[key]}) : small})));
    b.querySelector('.theme-pc').innerHTML = pieceSVG(piece, 'mini');
    return b;
  };
  return h('section', {class: 'theme-train win-train'}, h('h3', {text: t('winTitle')}), h('p', {class: 'fine', text: t('winLead')}),
    h('div', {class: 'theme-grid'}, ...WINS.map(w => btn(w.id, w.fen, 'w', w.piece, pick(w.name, lang), t('winTodo'))),
      ...d.own.slice(0, 6).map(o => btn(winKey(o.fen), o.fen, o.colour, o.colour + 'k', t('winOwn', {d: longDate(o.d, false)}), t('winTodo')))));
}
// ---------- puzzle of the day: Lichess puzzles (CC0) chosen by the player's rating; a streak of days; a medal for a week ----------
const uciMove = u => ({from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || undefined});
const pause = ms => new Promise(r => setTimeout(r, ms));
// ---------- mate trainer: the basic mates against Simba, who defends as well as he can ----------
// kind → white pieces besides the king, par (moves for three stars), and the limit
// par: a few moves above the longest forced mate (10, 16, 7 and 19 moves), so a clean, not perfect, technique gets three stars
const MATES = {q: {pieces: ['q'], par: 12, limit: 24, piece: 'wq'}, r: {pieces: ['r'], par: 20, limit: 36, piece: 'wr'},
  rr: {pieces: ['r', 'r'], par: 9, limit: 16, piece: 'wr'}, bb: {pieces: ['b', 'b'], par: 24, limit: 45, piece: 'wb'}};
const mateStore = {
  get() { try { return JSON.parse(localStorage.getItem('simba-mates') || '{}'); } catch { return {}; } },
  set(kind, stars) { const s = this.get(); if ((s[kind] || 0) < stars) { s[kind] = stars; try { localStorage.setItem('simba-mates', JSON.stringify(s)); } catch {} } }
};
// a fresh start: the black king somewhere in the middle, the white king away from it, Black not in check, no quick stalemate
function mateStart(kind) {
  const sq = i => 'abcdefgh'[i % 8] + (1 + (i >> 3));
  for (let tries = 0; tries < 500; tries++) {
    const c = new Chess(); c.clear();
    const used = new Set();
    const bk = [18, 19, 20, 21, 26, 27, 28, 29, 34, 35, 36, 37, 42, 43, 44, 45][Math.floor(Math.random() * 16)];
    used.add(bk);
    const free = () => { let x; do { x = Math.floor(Math.random() * 64); } while (used.has(x)); used.add(x); return x; };
    let wk; do { wk = free(); } while (Math.max(Math.abs((wk & 7) - (bk & 7)), Math.abs((wk >> 3) - (bk >> 3))) < 3);
    c.put({type: 'k', color: 'b'}, sq(bk)); c.put({type: 'k', color: 'w'}, sq(wk));
    const placed = MATES[kind].pieces.map(p => { const x = free(); c.put({type: p, color: 'w'}, sq(x)); return x; });
    // two bishops must stand on squares of both colours
    if (kind === 'bb' && ((placed[0] & 7) + (placed[0] >> 3)) % 2 === ((placed[1] & 7) + (placed[1] >> 3)) % 2) continue;
    const fen = c.fen().replace(/ \S+ \S+ \d+ \d+$/, ' - - 0 1');
    try {
      const w = new Chess(fen), b = new Chess(fen.replace(' w ', ' b '));
      if (b.inCheck() || w.isGameOver()) continue;
      // no white piece may hang to the black king at once
      if (w.moves().length < 5) continue;
      return fen;
    } catch {}
  }
  return '8/8/8/3k4/8/8/8/Q3K3 w - - 0 1';
}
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
    if (controller !== this || !r?.move) return;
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
    if (controller !== this || token !== this.token) return;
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
const hwStore = {
  all() { try { return JSON.parse(localStorage.getItem('simba-hw') || '{}'); } catch { return {}; } },
  get(id) { const r = this.all()[id]; return r && r.r ? r : {r: {}, tm: {}}; },
  save(id, rec) { const a = this.all(); a[id] = rec; try { localStorage.setItem('simba-hw', JSON.stringify(a)); } catch {} },
  reset(id) { const a = this.all(); delete a[id]; try { localStorage.setItem('simba-hw', JSON.stringify(a)); } catch {} }
};
const atNoon = d => new Date(d + 'T12:00:00Z');
const longDate = (d, year = true) => d ? new Intl.DateTimeFormat(lang, {day: 'numeric', month: 'long', ...(year ? {year: 'numeric'} : {}), timeZone: 'UTC'}).format(atNoon(d)) : '';
const hwTitle = set => set.custom ? (set.title || t('hwFromLink')) : set.topic ? (set.ch ? set.ch + '. ' : '') + pick(TOPICS[set.topic], lang) : set.title || t('modeHw');
const clock = s => { s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const legalFen = fen => { try { const c = new Chess(fullFen(fen)); return !new Chess(fullFen(fen.replace(/ ([wb])$/, (_, x) => x === 'w' ? ' b' : ' w'))).inCheck() && !c.isGameOver() ? c : null; } catch { return null; } };
// puzzles from the player's own games: the review turns real mistakes into a set (shape of a coach's link set)
const ownStore = {
  all() { try { const a = JSON.parse(localStorage.getItem('simba-own') || '[]'); return Array.isArray(a) ? a.filter(x => x && typeof x.code === 'string') : []; } catch { return []; } },
  add(entry) { const a = [entry, ...this.all().filter(x => x.code !== entry.code)].slice(0, 24); try { localStorage.setItem('simba-own', JSON.stringify(a)); } catch {} return a; }
};
// repetition at growing intervals: a position solved with mistakes, with hints or by showing the answer comes
// back the next day; solved cleanly when due, it comes back after 3, 7 and 21 days, then it counts as learned
const REPEAT_DAYS = [1, 3, 7, 21];
const addDays = (d, n) => { const x = atNoon(d); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const repeatStore = {
  all() { try { const a = JSON.parse(localStorage.getItem('simba-repeat') || '{}'); return a && typeof a === 'object' && !Array.isArray(a) ? a : {}; } catch { return {}; } },
  save(a) { try { localStorage.setItem('simba-repeat', JSON.stringify(a)); } catch {} },
  record(set, k, state) {
    const a = this.all(), key = set.id + ':' + k, it = a[key], day = today();
    if (state === 's') {
      if (!it || it.due > day) return;
      it.box = (it.box || 0) + 1;
      if (it.box >= REPEAT_DAYS.length) delete a[key]; else it.due = addDays(day, REPEAT_DAYS[it.box]);
    } else a[key] = {id: set.id, ...(set.custom ? {code: set.code} : {}), k, box: 0, due: addDays(day, 1)};
    this.save(a);
  },
  due() { const day = today(); return Object.values(this.all()).filter(it => it && it.due <= day).sort((x, y) => x.due < y.due ? -1 : 1); }
};
// a small activity diary for the coach's summary: games with their result and, once reviewed, their typical
// mistakes; positions solved per day. Sixty days, in this browser only, no names.
const logStore = {
  get() { try { const d = JSON.parse(localStorage.getItem('simba-log') || '{}'); return {days: d.days && typeof d.days === 'object' ? d.days : {}, games: Array.isArray(d.games) ? d.games : []}; } catch { return {days: {}, games: []}; } },
  save(d) { const cut = addDays(today(), -60); for (const k of Object.keys(d.days)) if (k < cut) delete d.days[k]; d.games = d.games.filter(g => g && g.d >= cut).slice(-40); try { localStorage.setItem('simba-log', JSON.stringify(d)); } catch {} },
  day(key, n = 1) { const d = this.get(), x = d.days[today()] ||= {}; x[key] = (x[key] || 0) + n; this.save(d); },
  game(id, res, lvl) { const d = this.get(); if (!d.games.some(g => g.id === id)) d.games.push({id, d: today(), res, lvl}); this.save(d); },
  review(id, stats) { const d = this.get(), g = d.games.find(x => x.id === id); if (g) { Object.assign(g, stats); this.save(d); } }
};
const gameId = moves => { let x = 0; for (const ch of (moves[0]?.before || '') + moves.map(m => m.san).join(' ')) x = (x * 31 + ch.charCodeAt(0)) | 0; return (x >>> 0).toString(36); };
// today's repetition as one set: each position keeps where it came from
function repeatSet() {
  const positions = [];
  for (const it of repeatStore.due()) {
    const set = it.code ? linkSet(it.code) : homeworkById(it.id), p = set?.positions[it.k];
    if (!p || positions.length >= 12) continue;
    positions.push([p[0], p[1], p[2], taskOf(set, p), {set, k: it.k}]);
  }
  return positions.length ? {id: 'repeat', custom: true, repeat: true, title: t('repeatTitle'), date: today(), task: positions[0][3], positions} : null;
}
const repeatEntry = () => {
  const n = repeatStore.due().length;
  return n ? h('div', {class: 'repeat-entry'}, h('p', {}, h('strong', {text: t('repeatToday', {n})}), ' ', h('small', {text: t('repeatWhy')})),
    h('button', {type: 'button', class: 'ctl strong', onclick: () => setMode('hw', {puzzle: 'repeat'})}, ic('retry'), t('repeatGo'))) : '';
};
// a moment the review flagged, as a homework position: what the best move keeps decides the task
function ownPositions(moments, fens, best, evals, forPlayer) {
  const out = [];
  for (const m of moments.filter(x => x.kind !== 'inaccuracy').sort((a, b) => b.loss - a.loss).slice(0, 5).sort((a, b) => a.k - b.k)) {
    const fen = fens[m.k], uci = best[m.k];
    if (!uci) continue;
    const san = sanOf(fen, uci);
    if (/^O-O/.test(san)) continue;                 // the set keeps no castling rights
    const keep = forPlayer(evals[m.k]);
    const task = san.endsWith('#') ? 'm1' : keep >= 150 ? 'w' : keep >= 60 ? 'a' : 'd';
    out.push([fen.split(' ').slice(0, 2).join(' '), task]);
  }
  return out;
}
// a set carried in the coach's link, in the same shape as a built-in one
function linkSet(code) {
  const d = decodeSet(code);
  if (!d) return null;
  const positions = d.positions.filter(([fen]) => legalFen(fen)).map(([fen, task]) => [fen, 0, null, task]);
  if (!positions.length) return null;
  let x = 0; for (const ch of code) x = (x * 31 + ch.charCodeAt(0)) | 0;
  const own = ownStore.all().some(o => o.code === code);
  return {id: 'link-' + (x >>> 0).toString(36), custom: true, own, code, title: d.title, date: d.date, task: positions[0][3], positions};
}
async function copyText(text, btn) {
  try { await navigator.clipboard.writeText(text); }
  catch { const ta = h('textarea', {class: 'sr-only'}); ta.value = text; document.body.append(ta); ta.select(); try { document.execCommand('copy'); } catch {} ta.remove(); }
  if (btn) { const kids = [...btn.childNodes]; btn.replaceChildren(t('hwCopied')); setTimeout(() => btn.replaceChildren(...kids), 1600); }
}
const waLink = text => 'https://wa.me/?text=' + encodeURIComponent(text);
// what a move must keep for the pupil, in centipawns by Simba's count, after the first move and after the second
const HW_KEEP = {w: 150, a: 60, d: -80};
function hwEntry() {
  const last = HOMEWORK.at(-1), all = hwStore.all();
  const done = HOMEWORK.reduce((a, s) => a + Object.keys(all[s.id]?.r || {}).length, 0), total = HOMEWORK.reduce((a, s) => a + s.positions.length, 0);
  return h('section', {class: 'hw-entry'}, h('h3', {text: t('hwTitle')}),
    h('p', {}, t('hwLatest', {d: longDate(last.date, false), topic: hwTitle(last)})),
    h('p', {class: 'fine', text: t('hwStats', {d: longDate(HOMEWORK[0].date), sets: HOMEWORK.length, n: total}) + ' · ' + t('hwProgress', {s: done, n: total})}),
    h('button', {type: 'button', class: 'ctl strong', onclick: () => setMode('hw')}, ic('book'), t('hwOpen')), repeatEntry());
}
// ---------- printing: the homework sheet (A4, with a QR code to the online set) and the diploma ----------
function printOut(el) {
  $('.print-sheet')?.remove();
  el.classList.add('print-sheet');
  document.body.append(el);
  document.body.classList.add('printing');
  const done = () => { document.body.classList.remove('printing'); el.remove(); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  if (window.__simbaNoPrint) return el;   // the browser tests look at the sheet instead of printing
  try { window.print(); } catch { done(); }
  return el;
}
// a diagram for paper: light and dark squares in grey, coordinates on the edges, the side to move at the bottom
function printBoard(fen, flipped) {
  const cells = fenCells(fen.split(' ')[0]) || [], files = 'abcdefgh', g = h('div', {class: 'pb', dir: 'ltr'});
  for (let r = 0; r < 8; r++) {
    const rank = flipped ? r + 1 : 8 - r;
    g.append(h('span', {class: 'pb-l', text: String(rank)}));
    for (let f = 0; f < 8; f++) {
      const file = flipped ? 7 - f : f, code = cells[(8 - rank) * 8 + file];
      const sq = h('span', {class: 'pb-sq' + ((rank + file) % 2 ? ' dark' : '')});
      if (code) sq.innerHTML = pieceSVG(code);
      g.append(sq);
    }
  }
  g.append(h('span', {}));
  for (let f = 0; f < 8; f++) g.append(h('span', {class: 'pb-l', text: files[flipped ? 7 - f : f]}));
  return g;
}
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
    const {default: qrcode} = await import('qrcode-generator');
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
async function syncPanel() {
  const code = await encodeProgress(snapshot()), url = location.origin + location.pathname + '#sync=' + code;
  const qr = h('div', {class: 'hw-sheet-qr sync-qr'});
  if (code.length <= 2300) {
    try { const {default: qrcode} = await import('qrcode-generator'); const q = qrcode(0, 'L'); q.addData(url); q.make(); qr.innerHTML = q.createSvgTag({cellSize: 3, margin: 2, scalable: true}); } catch {}
  } else qr.append(h('small', {text: t('syncTooLong')}));
  const share = navigator.share ? h('button', {type: 'button', class: 'ctl', onclick: () => navigator.share({title: t('pageTitle'), url}).catch(() => {})}, ic('external'), t('syncShare'))
    : h('a', {class: 'ctl', href: waLink(url), target: '_blank', rel: 'noopener'}, ic('external'), t('syncShare'));
  return h('div', {class: 'hw-sync'}, h('p', {class: 'fine', text: t('syncLead')}), qr,
    h('input', {type: 'text', readonly: true, dir: 'ltr', value: url, 'aria-label': t('syncTitle'), onfocus: e => e.target.select()}),
    h('div', {class: 'hw-share', onclick: e => { if (e.target.closest('button, a')) backupStore.saved(); }}, h('button', {type: 'button', class: 'ctl strong', onclick: e => copyText(url, e.currentTarget)}, t('coachCopy')), share));
}
// the coach's summary: what the pupil did, in numbers, as a link; no name, nothing sent anywhere
function coachReportData() {
  const r = rating.get(), log = logStore.get(), all = hwStore.all(), since = addDays(today(), -6), st = streak.get();
  const week = Object.entries(log.days).filter(([d]) => d >= since).reduce((a, [, x]) => ({hw: a.hw + (x.hw || 0), clean: a.clean + (x.clean || 0)}), {hw: 0, clean: 0});
  const games = log.games.filter(g => g.d >= since), reviewed = log.games.filter(g => 'b' in g).slice(-10);
  const sets = HOMEWORK.map(x => { const v = Object.values(all[x.id]?.r || {}); return [x.id, v.filter(y => y === 's' || y === 'm').length, v.filter(y => y === 's').length, x.positions.length]; }).filter(x => x[1]);
  const own = ownStore.all().map(o => linkSet(o.code)).filter(Boolean), ownSolved = own.reduce((a, x) => a + Object.values(all[x.id]?.r || {}).filter(y => y === 's' || y === 'm').length, 0);
  return {v: 1, k: 'report', d: today(), r: r.r, rd: Math.round(r.rd), n: r.n,
    w: week, g: {w: games.filter(g => g.res === 'w').length, d: games.filter(g => g.res === 'd').length, l: games.filter(g => g.res === 'l').length},
    e: {games: reviewed.length, hung: reviewed.reduce((a, g) => a + (g.hung || 0), 0), missed: reviewed.reduce((a, g) => a + (g.missed || 0), 0), b: reviewed.reduce((a, g) => a + (g.b || 0), 0)},
    hw: sets, own: [own.length, ownSolved, own.reduce((a, x) => a + x.positions.length, 0)], rep: repeatStore.due().length, s: [st.streak || 0, st.best || 0], c: [learnStore.done(), LESSONS.length], ch: learnLog.hard(3), cs: LESSONS.map(L => learnStore.stars(L.id).filter(Boolean).length)};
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
  dlg.append(h('h2', {text: t('groupTitle')}), h('p', {class: 'fine', text: t('groupLead')}),
    h('div', {class: 'group-add'}, nameIn, linkIn, h('button', {type: 'button', class: 'ctl strong', onclick: add}, t('groupAdd'))), msg, body,
    h('div', {class: 'hw-share'}, h('button', {type: 'button', class: 'ctl', onclick: close}, t('reportClose'))));
  paint();
  document.body.append(dlg);
  try { dlg.showModal(); } catch { dlg.setAttribute('open', ''); }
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
      row(t('reportStreak'), t('reportStreakV', {s: num(x.s?.[0]), b: num(x.s?.[1])})))),
    sets.length ? h('h3', {text: t('hwTitle')}) : '', sets.length ? h('ul', {class: 'report-sets'}, ...sets) : '',
    h('p', {class: 'fine', text: t('reportNote')}),
    (() => { const nm = h('input', {type: 'text', maxlength: 40, placeholder: t('groupNamePh'), 'aria-label': t('groupName')});
      return h('div', {class: 'group-add report-add'}, nm, h('button', {type: 'button', class: 'ctl', onclick: () => { if (groupStore.put(nm.value, x)) { close(); showGroup(); } else nm.focus(); }}, t('groupAddThis'))); })(),
    h('div', {class: 'hw-share'}, h('button', {type: 'button', class: 'ctl strong', onclick: close}, t('reportClose'))));
  document.body.append(dlg);
  try { dlg.showModal(); } catch { dlg.setAttribute('open', ''); }
  // start at the top (the dialog focuses its button, at the bottom, on a small screen)
  const title = dlg.querySelector('h2'); title.tabIndex = -1; title.focus({preventScroll: true}); dlg.scrollTop = 0;
}
async function syncDialog(code) {
  const d = await decodeProgress(code);
  if (!d) return banner(t('syncBad'), '', 'failed');
  const dlg = h('dialog', {class: 'sync-dialog', dir: lang === 'he' ? 'rtl' : 'ltr'});
  const close = () => { dlg.close(); dlg.remove(); };
  dlg.append(h('h2', {text: t('syncAsk')}), h('p', {text: t('syncWhat', progressSummary(d))}), h('p', {class: 'fine', text: t('syncMerge')}),
    h('div', {class: 'hw-share'},
      h('button', {type: 'button', class: 'ctl strong', onclick: () => {
        applyProgress(mergeProgress(snapshot(), d)); close();
        if (controller instanceof HomeworkController) controller.choose(controller.set, false);
        banner(t('syncDone'), t('hwDiaryTotal', solvedCount()), 'passed');
      }}, t('syncDo')),
      h('button', {type: 'button', class: 'ctl', onclick: close}, t('syncCancel'))));
  document.body.append(dlg);
  try { dlg.showModal(); } catch { dlg.setAttribute('open', ''); }
}
const MILESTONES = [25, 50, 100];
const solvedCount = () => {
  let s = 0, c = 0;
  for (const rec of Object.values(hwStore.all())) for (const v of Object.values(rec?.r || {})) { if (v === 's' || v === 'm') s++; if (v === 's') c++; }
  return {s, c};
};
function diploma(n, forWhat) {
  return h('section', {class: 'hw-diploma', dir: lang === 'he' ? 'rtl' : 'ltr', lang},
    h('img', {class: 'dip-cat', src: POSE('trophy'), alt: '', width: 232, height: 440}),
    h('p', {class: 'dip-club', text: t('club')}),
    h('h1', {text: t('dipTitle')}),
    h('p', {text: t('dipTo')}),
    h('p', {class: 'dip-name', 'aria-hidden': 'true', text: ' '}),
    h('p', {class: 'dip-for', text: forWhat || t('dipFor', {n})}),
    h('div', {class: 'dip-sign'}, h('span', {text: t('dipDate') + ': ' + longDate(today())}), h('span', {text: t('dipCoach') + ' ____________'})));
}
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
  hash() { return this.set.repeat ? '#hw-repeat' : this.set.custom ? '#hw=' + this.set.code : '#hw-' + this.set.id; }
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
      h('p', {class: 'kicker', text: set.repeat ? t('repeatKicker', {d: p[4].set.own ? t('ownCard') : hwTitle(p[4].set)}) : set.own ? t('ownKicker', {d: longDate(set.date)}) : set.date ? t('hwKicker', {d: longDate(set.date)}) : t('hwFromLink')}),
      h('h2', {class: 'question', text: hwTitle(set)}),
      h('p', {class: 'meta'}, h('strong', {text: set.own && this.task !== 'm1' ? t('ownTask') : t('task_' + this.task)}), ' · ', h('span', {class: 'side-chip ' + this.me, 'aria-hidden': 'true'}), t(this.me === 'w' ? 'sideW' : 'sideB'), ' · ',
        t('hwPos', {i: i + 1, n: set.positions.length}), p[1] ? ' · ' + t('hwNum', {id: p[1]}) : ''));
    const tip = this.task === 'm1' ? 'hwTip_m1' : this.task === 'm2' ? 'hwTip_m2' : /Fork/.test(set.topic || '') ? 'hwTip_fork' : null;
    this.feedback = h('div', {class: 'feedback', role: 'status'}, this.bad ? h('p', {class: 'wrong', text: t('hwBadLink')}) : '', tip ? h('p', {class: 'theme-what', text: t(tip)}) : '');
    this.actions = h('div', {class: 'puzzle-actions'});
    const wide = matchMedia('(min-width: 900px)').matches;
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
    if (controller !== this || token !== this.token) return;
    this.busy = false;
    if (!mv) return;
    const m = new Chess(this.chess.fen()).move(mv);
    board.mark(m.from, 'hint');
    if (this.hints >= 2) board.arrow(m.from, m.to);
  }
  async reveal() {
    if (this.done || this.busy) return;
    this.busy = true;
    const token = this.token, live = () => controller === this && token === this.token;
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
    const token = this.token, live = () => controller === this && token === this.token;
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
    const token = this.token, live = () => controller === this && token === this.token;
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
      if (controller !== this || token !== this.token) return;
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
    const later = (fn) => setTimeout(() => { if (controller === this) fn(); }, this.chess.isCheckmate() ? 1300 : 0);
    if (!wasDone && st.every(Boolean)) {
      later(() => banner(t('hwSolved'), t('hwProgress', {s: st.filter(x => x === 's' || x === 'm').length, n: st.length}), 'passed'));
      if (!matchMedia('(min-width: 900px)').matches) this.feedback.append(this.summary());
    }
    if (mile) later(() => banner(t('hwDiplomaWon', {n: mile}), t('hwDiploma', {n: mile}), 'passed'));
    this.renderActions();
  }
}

// read a text aloud with the browser's own voice (for children who do not read yet)
function speak(text) {
  try { const u = new SpeechSynthesisUtterance(text); u.lang = {en: 'en-US', ru: 'ru-RU', he: 'he-IL', fr: 'fr-FR'}[lang]; u.rate = .92; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch {}
}
// ---------- the course "From zero": lessons with mini-games for children who do not know the moves yet ----------
const learnStore = {
  all() { try { const a = JSON.parse(localStorage.getItem('simba-learn') || '{}'); return a && typeof a === 'object' && !Array.isArray(a) ? a : {}; } catch { return {}; } },
  stars(id) { const a = this.all()[id]; return Array.isArray(a) ? a : []; },
  set(id, i, n) { const a = this.all(), row = Array.isArray(a[id]) ? a[id] : []; row[i] = Math.max(row[i] || 0, n); for (let k = 0; k < row.length; k++) row[k] ||= 0; a[id] = row; try { localStorage.setItem('simba-learn', JSON.stringify(a)); } catch {} },
  lessonDone(L) { const s = this.stars(L.id); return L.steps.every((_, k) => s[k] > 0); },
  done() { return LESSONS.filter(L => this.lessonDone(L)).length; }
};
// what the course remembers besides the stars: which steps went wrong (for the coach's summary) and when a finished
// lesson is due for a short revision (a day later, then 3, 7 and 21 days)
const learnLog = {
  get() { try { const d = JSON.parse(localStorage.getItem('simba-learn-log') || '{}'); return {rev: d.rev && typeof d.rev === 'object' ? d.rev : {}, miss: d.miss && typeof d.miss === 'object' ? d.miss : {}}; } catch { return {rev: {}, miss: {}}; } },
  save(d) { try { localStorage.setItem('simba-learn-log', JSON.stringify(d)); } catch {} },
  miss(id, i) { const d = this.get(), row = Array.isArray(d.miss[id]) ? d.miss[id] : []; row[i] = Math.min(99, (row[i] || 0) + 1); for (let k = 0; k < row.length; k++) row[k] ||= 0; d.miss[id] = row; this.save(d); },
  misses(id) { const r = this.get().miss[id]; return Array.isArray(r) ? r : []; },
  plan(id) { const d = this.get(); if (!d.rev[id]) { d.rev[id] = {box: 0, due: addDays(today(), REPEAT_DAYS[0])}; this.save(d); } },
  reviewed(id, clean) { const d = this.get(), it = d.rev[id] || {box: 0}; it.box = clean ? Math.min(REPEAT_DAYS.length - 1, (it.box || 0) + 1) : 0; it.due = addDays(today(), clean ? REPEAT_DAYS[it.box] : 1); d.rev[id] = it; this.save(d); return it; },
  due(day = today()) { const d = this.get(); return LESSONS.filter(L => d.rev[L.id] && d.rev[L.id].due <= day && learnStore.lessonDone(L)).map(L => L.id); },
  // the steps a pupil stumbled on most: [lesson number, step number, times], hardest first
  hard(n = 3) { const d = this.get(), out = []; LESSONS.forEach((L, l) => (Array.isArray(d.miss[L.id]) ? d.miss[L.id] : []).forEach((m, i) => { if (m > 0 && i < L.steps.length) out.push([l + 1, i + 1, m]); })); return out.sort((a, b) => b[2] - a[2]).slice(0, n); }
};
// two or three steps of a lesson for a revision: the ones that went wrong first, the pawn battle last
const reviewSteps = L => { const miss = learnLog.misses(L.id); return L.steps.map((st, i) => [i, (miss[i] || 0) + Math.random() * .9 - (st.k === 'battle' ? 5 : 0)]).sort((a, b) => b[1] - a[1]).slice(0, Math.min(3, L.steps.length)).map(x => x[0]).sort((a, b) => a - b); };
const learnEntry = () => {
  const n = learnStore.done();
  return h('section', {class: 'hw-entry learn-entry'}, h('h3', {text: t('modeLearn')}), h('p', {text: t('modeLearnSub')}),
    h('p', {class: 'fine', text: t('learnProgress', {s: n, n: LESSONS.length})}),
    h('button', {type: 'button', class: 'ctl strong', onclick: () => setMode('learn')}, ic('book'), t(Object.keys(learnStore.all()).length ? 'learnContinue' : 'learnStart')),
    learnLog.due().length ? h('button', {type: 'button', class: 'ctl learn-review-btn', onclick: () => setMode('learn', {puzzle: 'review'})}, ic('retry'), t('learnReviewBtn', {n: learnLog.due().length})) : '');
};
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
    const token = this.token, live = () => controller === this && token === this.token;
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
    const step = this.step, token = this.token, live = () => controller === this && token === this.token;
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
    const later = fn => setTimeout(() => { if (controller === this) fn(); }, this.chess.isCheckmate() ? 1300 : 0);
    if (!was && learnStore.lessonDone(this.L)) {
      respect.add(20); learnLog.plan(this.L.id);
      if (!allWas && learnStore.done() === LESSONS.length) later(() => banner(t('learnAllDone'), t('learnAllSub'), 'passed'));
      else later(() => banner(t('learnLessonDone'), pick(this.L.title, lang), 'passed'));
    }
    this.render();
  }
}

// ---------- the opening repertoire: lines learnt by heart with repetition; Simba plays the chosen opening ----------
const repStore = {
  get() { try { const d = JSON.parse(localStorage.getItem('simba-rep') || '{}'); return {chosen: typeof d.chosen === 'string' ? d.chosen : '', lines: d.lines && typeof d.lines === 'object' ? d.lines : {}}; } catch { return {chosen: '', lines: {}}; } },
  save(d) { try { localStorage.setItem('simba-rep', JSON.stringify(d)); } catch {} },
  choose(id) { const d = this.get(); d.chosen = id; this.save(d); },
  record(id, k, clean) { const d = this.get(), key = id + ':' + k, it = d.lines[key] || {box: -1};
    it.box = clean ? Math.min(REPEAT_DAYS.length - 1, it.box + 1) : 0; it.n = (it.n || 0) + 1; it.due = addDays(today(), clean ? REPEAT_DAYS[it.box] : 1); d.lines[key] = it; this.save(d); },
  due() { const d = this.get(), day = today(); return Object.entries(d.lines).filter(([, it]) => it.due <= day).map(([k]) => k); },
  chosen() { return repFind(this.get().chosen); },
  // openings a coach made himself and sent by link
  customs() { try { const a = JSON.parse(localStorage.getItem('simba-rep-own') || '[]'); return Array.isArray(a) ? a.map(repClean).filter(Boolean) : []; } catch { return []; } },
  addCustom(r) { const a = [r, ...this.customs().filter(x => x.id !== r.id)].slice(0, 8).map(x => ({n: x.name[0], s: x.side, l: x.lines})); try { localStorage.setItem('simba-rep-own', JSON.stringify(a)); } catch {} }
};
// a coach's opening as it travels in a link ({n: name, s: side, l: lines}), checked: every line is legal chess
function repClean(x) {
  if (!x || typeof x.n !== 'string' || !Array.isArray(x.l)) return null;
  const lines = [];
  for (const raw of x.l.slice(0, 6)) {
    const c = new Chess(), out = [];
    for (const tok of sheetToSan(String(raw).slice(0, 400)).split(/\s+/)) { const m = tok.replace(/^\d+\.+/, ''); if (!m || out.length >= 30) continue; try { out.push(c.move(m).san); } catch { break; } }
    if (out.length >= 4) lines.push(out.join(' '));
  }
  if (!lines.length) return null;
  const name = x.n.trim().slice(0, 60) || '?', side = x.s === 'b' ? 'b' : 'w';
  let hsh = 0; for (const ch of name + side + lines.join('|')) hsh = (hsh * 31 + ch.charCodeAt(0)) | 0;
  return {id: 'c' + (hsh >>> 0).toString(36), side, custom: true, name: [name, name, name, name], idea: T.repCustomIdea, lines};
}
// one typed line checked move by move: how many moves it holds, where it breaks (move number, side, the move as typed)
// and the position it reaches, for the preview
function repCheckLine(raw) {
  const c = new Chess(); let n = 0, bad = null;
  for (const typed of String(raw).slice(0, 400).split(/\s+/)) {
    const shown = typed.replace(/^\d+\.+/, ''), m = sheetToSan(typed).trim().replace(/^\d+\.+/, ''); if (!m || /^(1-0|0-1|1\/2-1\/2|\*)$/.test(m)) continue;
    if (n >= 30) break;
    try { c.move(m); n++; } catch { bad = {no: Math.floor(n / 2) + 1, black: n % 2 === 1, tok: shown}; break; }
  }
  return {n, bad, short: !bad && n < 4, fen: c.fen()};
}
const repFind = id => repById(id) || repStore.customs().find(r => r.id === id) || null;
const repAll = () => [...REPERTOIRE, ...repStore.customs()];
const repEntry = () => {
  const ch = repStore.chosen(), due = repStore.due().length;
  return h('section', {class: 'hw-entry rep-entry'}, h('h3', {text: t('repTitle')}),
    h('p', {text: ch ? t('repChosen', {name: pick(ch.name, lang)}) : t('repLead')}),
    due ? h('p', {class: 'fine', text: t('repeatToday', {n: due})}) : '',
    h('button', {type: 'button', class: 'ctl strong', onclick: () => setMode('rep', {puzzle: due ? repStore.due()[0].split(':')[0] : ch?.id})}, ic('book'), t(due ? 'repeatGo' : 'repOpen')));
};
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
    if (controller !== this || token !== this.token) return;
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
const coachDraft = {
  get() { try { return JSON.parse(localStorage.getItem('simba-coach') || '{}'); } catch { return {}; } },
  save(d) { try { localStorage.setItem('simba-coach', JSON.stringify(d)); } catch {} }
};
const EMPTY_CELLS = () => { const c = Array(64).fill(''); c[4] = 'bk'; c[60] = 'wk'; return c; };
const cellsFen = (cells, side) => cells.reduce((rows, c, k) => { (rows[k >> 3] ||= []).push(c); return rows; }, [])
  .map(row => row.map(c => c ? (c[0] === 'w' ? c[1].toUpperCase() : c[1]) : '1').join('').replace(/1+/g, s => s.length)).join('/') + ' ' + side;
const fenCells = board => { const out = []; for (const ch of board) { if (ch === '/') continue; if (/\d/.test(ch)) for (let i = 0; i < +ch; i++) out.push(''); else out.push((ch === ch.toUpperCase() ? 'w' : 'b') + ch.toLowerCase()); } return out.length === 64 ? out : null; };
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
      if (controller !== this || !r?.move) return;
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
  links() {
    if (!this.items.length) return this.linkBox.replaceChildren();
    const code = encodeSet({title: this.title.trim(), date: this.date, positions: this.items});
    const url = location.origin + location.pathname + '#hw=' + code;
    const text = t('coachInvite', {title: this.title.trim() || t('modeHw')}) + '\n' + url;
    this.linkBox.replaceChildren(h('h3', {text: t('coachLink')}),
      h('input', {type: 'text', readonly: true, dir: 'ltr', value: url, 'aria-label': t('coachLink'), onfocus: e => e.target.select()}),
      h('div', {class: 'hw-share'},
        h('button', {type: 'button', class: 'ctl strong', onclick: e => copyText(url, e.currentTarget)}, t('coachCopy')),
        h('a', {class: 'ctl', href: waLink(text), target: '_blank', rel: 'noopener'}, ic('external'), t('coachWa')),
        h('button', {type: 'button', class: 'ctl', onclick: () => setMode('hw', {puzzle: 'link:' + code})}, t('coachTry'))));
  }
}

// training by theme: puzzle sets per tactic (Lichess, CC0) and what each tactic means; progress kept in this browser
let THEME_DATA = null;
const loadThemes = () => THEME_DATA ? Promise.resolve(THEME_DATA) : Promise.all([import('./theme-puzzles.js'), import('./themes-know.js')])
  .then(([d, k]) => (THEME_DATA = {puz: d.PUZ, themes: d.THEMES, info: k.THEME_INFO})).catch(() => null);
const themeDone = {
  get() { try { return JSON.parse(localStorage.getItem('simba-themes') || '{}'); } catch { return {}; } },
  add(theme, id) { const s = this.get(); s[theme] = [...new Set([...(s[theme] || []), id])]; try { localStorage.setItem('simba-themes', JSON.stringify(s)); } catch {} return s[theme].length; }
};
class DailyController {
  constructor() {
    app.dataset.phase = 'puzzle';
    head.replaceChildren(h('h2', {class: 'panel-title', text: t('modeDaily')}));
    panel.replaceChildren(h('p', {class: 'fine', text: t('loading')}));
    $('#board-controls').replaceChildren();
    this.init();
  }
  destroy() { clearTimeout(this.timer); this.gone = true; board.clearMarks(); board.clearArrows(); }
  async init() {
    let DAILY;
    // a page left while the puzzles load (or a lost connection) must not end in an error
    try { ({DAILY} = await import('./daily-puzzles.js')); } catch { if (controller === this) panel.replaceChildren(h('p', {class: 'fine', text: t('loadFailed')}), h('button', {type: 'button', class: 'ctl', onclick: () => this.init()}, ic('retry'), t('tryAgain'))); return; }
    if (controller !== this) return;
    this.list = DAILY;
    this.day = today();
    this.rec = streak.forToday(this.day);
    let p = this.rec.id ? DAILY.find(x => x[0] === this.rec.id) : null;
    if (!p) { p = pickDaily(DAILY, this.day, rating.get().r); this.rec.id = p[0]; streak.save(this.rec); }
    this.practice = false; this.theme = null;
    this.load(p);
  }
  // the next puzzle of a theme: the unsolved one closest to the player's rating
  async train(theme) {
    const data = await loadThemes();
    if (!data || controller !== this) return;
    const done = new Set(themeDone.get()[theme] || []), r = rating.get().r;
    const all = data.themes[theme].map(i => data.puz[i]);
    const open = all.filter(p => !done.has(p[0]) && p[0] !== this.p?.[0]);
    const pool = open.length ? open : all;
    const p = pool.reduce((a, b) => Math.abs(b[3] - r - 50) < Math.abs(a[3] - r - 50) ? b : a);
    this.practice = true; this.theme = theme;
    this.load([p[0], p[1], p[2], p[3], theme]);
    $('.feedback')?.scrollIntoView({block: 'nearest', behavior: 'smooth'});
  }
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
      const done = themeDone.get();
      grid.replaceChildren(...Object.keys(data.themes).filter(k => data.info[k]).map(k => {
        const info = data.info[k], n = (done[k] || []).length, total = data.themes[k].length;
        const b = h('button', {type: 'button', class: 'theme-btn' + (this.theme === k ? ' current' : ''), onclick: () => this.train(k)},
          h('span', {class: 'theme-pc'}), h('span', {}, h('strong', {text: pick(info.name, lang)}), h('small', {text: t('themeProgress', {n, total})})),
          h('i', {class: 'theme-bar', style: `--p:${Math.min(1, n / Math.min(total, 20))}`}));
        b.querySelector('.theme-pc').innerHTML = pieceSVG(info.piece, 'mini');
        return b;
      }));
    });
    return box;
  }
  // another puzzle near the player's rating; it moves the rating but not the streak
  more() {
    if (this.theme) return this.train(this.theme);
    const r = rating.get().r, near = this.list.filter(x => Math.abs(x[3] - r - 50) <= 200 && x[0] !== this.p[0]);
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
      h('p', {class: 'kicker', text: this.theme && THEME_DATA ? t('themeKicker', {name: pick(THEME_DATA.info[this.theme].name, lang)}) : this.practice ? t('dailyPracticeKicker') : t('dailyKicker', {d: dayName})}),
      h('h2', {class: 'question', text: t(me === 'w' ? 'dailyWhite' : 'dailyBlack')}),
      h('p', {class: 'meta'}, t('dailyRating', {r: p[3]}), ' · ', h('a', {href: 'https://lichess.org/training/' + p[0], target: '_blank', rel: 'noopener', text: t('lichessCredit')})));
    this.feedback = h('div', {class: 'feedback', role: 'status'},
      this.theme && THEME_DATA ? h('p', {class: 'theme-what', text: pick(THEME_DATA.info[this.theme].what, lang)}) : '',
      h('p', {class: 'fine', text: t('dailyOpponent')}));
    this.actions = h('div', {class: 'puzzle-actions'});
    const wide = matchMedia('(min-width: 900px)').matches;
    panel.replaceChildren(wide ? this.feedback : '', this.streakCard(), hwEntry(), learnEntry(), repEntry(), this.themeGrid(), this.mateEntry(), winEntry());
    $('#board-controls').replaceChildren(...[this.actions, wide ? null : this.feedback].filter(Boolean));
    const doneToday = !this.practice && !replay && this.rec.state;
    this.renderActions(doneToday);
    if (doneToday) { this.showLine(true); this.feedback.replaceChildren(h('p', {class: 'right', text: t('dailyDone')})); return; }
    await pause(700);
    if (controller !== this || token !== this.token) return;
    const m = this.chess.move(uciMove(this.line[0]));
    await board.set({last: {from: m.from, to: m.to}, interactive: true});
  }
  // the whole solution, played out on the board (instantly for a puzzle already done today)
  async showLine(instant) {
    const token = this.token;
    for (let i = this.chess.history().length; i < this.line.length; i++) {
      const m = this.chess.move(uciMove(this.line[i]));
      if (!instant) { if (i % 2) board.arrow(m.from, m.to); await board.set({last: {from: m.from, to: m.to}, interactive: false}); await pause(650); if (controller !== this || token !== this.token) return; }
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
      this.practice ? h('button', {type: 'button', class: 'ctl', onclick: () => { this.practice = false; this.theme = null; this.init(); }}, ic('retry'), t('dailyBack')) : null,
      done ? h('button', {type: 'button', class: 'ctl strong', onclick: () => this.more()}, t('dailyMore'), ic('next')) : null].filter(Boolean));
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
      if (controller !== this) return;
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
    this.timer = setTimeout(() => { if (controller !== this) return; this.chess.undo(); board.set({last: before ? {from: before.from, to: before.to} : null, interactive: true}); }, 1000);
  }
  async finish(how) {
    if (this.finished) return;
    this.finished = true;
    board.set({interactive: false}); board.clearMarks();
    if (how === 'revealed') await this.showLine(false);
    if (controller !== this) return;
    const clean = how === 'solved' && !this.mistakes && !this.hints;
    if (this.theme && how === 'solved') { themeDone.add(this.theme, this.p[0]); const g = panel.querySelector('.theme-train:not(.mate-train)'); if (g) g.replaceWith(this.themeGrid()); }
    let rc = null;
    // the rating moves once per puzzle: on its first try (a replay of today's puzzle does not count)
    if (!this.replay && (this.practice || !this.rec.state)) rc = rating.update(this.p[3], clean ? 1 : 0, 'puzzle');
    if (!this.practice && !this.replay && !this.rec.state) {
      this.rec.state = how;
      if (how === 'solved') { streak.solve(this.rec, this.day); if (this.rec.streak >= 7) badges.earn('week'); }
      else streak.save(this.rec);
      const gain = how === 'solved' ? 40 + 10 * Math.min(this.rec.streak, 7) : 10;
      respect.add(gain);
      banner(t(how === 'solved' ? 'dailySolved' : 'missionSeen'), '+' + gain + ' ' + t('respect').toUpperCase(), how === 'solved' ? 'passed' : 'seen');
    }
    sound.play(how === 'solved' ? 'win' : 'draw');
    if (how === 'solved') catPop('sit');
    // the idea of the solution in words (after whatever this method writes into the feedback)
    try { const c0 = new Chess(this.p[1]); c0.move(uciMove(this.line[0])); const why = explainText(c0.fen(), this.line[1], lang); if (why) setTimeout(() => { if (controller === this) this.feedback.append(h('p', {class: 'idea', text: why})); }, 0); } catch {}
    this.feedback.replaceChildren(
      h('p', {class: how === 'solved' ? 'right' : 'hint-text', text: how === 'solved' ? t('dailySolved') : t('dailyRevealed')}),
      rc ? h('p', {class: 'fine', text: t('ratingChange', {r: rc.after, d: (rc.change >= 0 ? '+' : '') + rc.change})}) : '');
    const card = panel.querySelector('.streak-card');
    if (card) card.replaceWith(this.streakCard());
    this.renderActions(true);
  }
}

class PuzzleController {
  constructor(index) {
    this.load(index);
    // the detective comes out once each time the grandmaster positions are opened
    setTimeout(() => { if (controller === this) catPop('detective'); }, 700);
  }
  destroy() { clearTimeout(this.revertTimer); board.clearMarks(); board.clearArrows(); }
  load(index) {
    clearTimeout(this.revertTimer);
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
    if (this.finished) return;
    clearTimeout(this.revertTimer);
    let move;
    try { move = this.chess.move({from, to, promotion}); } catch { return; }
    const player = pick(this.p.short, lang);
    if (from === this.p.from && to === this.p.to && (promotion || undefined) === this.p.promotion) {
      this.chess.undo(); board.render();
      return this.finish('solved');
    }
    await board.set({last: {from, to}, interactive: false});
    if (controller !== this) return;
    const sameSquare = from === this.p.from && to === this.p.to;
    sound.play('wrong');
    this.feedback.replaceChildren(h('p', {class: 'wrong', text: t(sameSquare ? 'wrongPiece' : 'wrong', {player})}));
    this.feedback.scrollIntoView({block: 'nearest', behavior: 'smooth'});
    voice.say('wrongTry');
    // Put the position back so the reader can try again.
    this.revertTimer = setTimeout(() => {
      this.chess.undo();
      board.set({last: null, interactive: true});
    }, 1100);
  }
  async reveal() { return this.finish('revealed'); }
  async finish(how) {
    this.finished = true;
    board.set({interactive: false});
    board.clearMarks();
    if (how === 'revealed') { board.arrow(this.p.from, this.p.to); await new Promise(r => setTimeout(r, 650)); if (controller !== this) return; }
    this.chess.move({from: this.p.from, to: this.p.to, promotion: this.p.promotion});
    await board.set({last: {from: this.p.from, to: this.p.to}, interactive: false});
    if (how === 'solved') board.arrow(this.p.from, this.p.to, {draw: true});
    // Check the result against the verified final position from the file.
    const ok = this.chess.fen() === this.p.after;
    app.dataset.verified = ok ? 'yes' : 'NO';
    if (!ok) console.error('Position mismatch', this.p.id, this.chess.fen(), this.p.after);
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
    announce((head || '') + ' ' + moveNo + '. ' + pick(this.p.idea, lang));
    if (how === 'solved') { setTimeout(() => sound.play('right'), 250); setTimeout(catLeap, 350); }
    if (how === 'solved') voice.say(this.p.voice === 'knightJump' ? 'knightJump' : 'solvedPromo', {force: true});
    this.renderActions();
    this.feedback.scrollIntoView({block: 'nearest', behavior: 'smooth'});
    const seen = puzzleState.filter(s => s !== 'open').length;
    if (seen >= 2) showNextSteps({again: () => setMode('play'), note: seen === PUZZLES.length ? t('allSolved') : null});
  }
}

// ---------- next steps after a game or a few positions ----------
let nextEventPromise = null;
function showNextSteps({again, note}) {
  const box = $('#next-steps');
  const eventSlot = h('div', {class: 'next-event'});
  box.replaceChildren(...[
    h('h2', {text: t('nextTitle')}),
    note ? h('p', {text: note}) : null,
    h('div', {class: 'next-actions'},
      h('button', {type: 'button', class: 'primary', onclick: () => { box.hidden = true; again(); }}, app.dataset.mode === 'puzzle' ? t('modePlay') : t('again')),
      h('a', {class: 'button secondary', href: site('chess')}, t('classes'))),
    eventSlot,
    h('p', {class: 'support'},
      h('a', {class: 'support-link', 'data-give': '', href: DONATE[lang]}, ic('heart'), t('support')),
      ' ', h('small', {text: t('supportNote')}))].filter(Boolean));
  box.hidden = false;
  nextEventPromise ||= findNextEvent();
  nextEventPromise.then(ev => {
    if (!ev) { eventSlot.replaceChildren(h('a', {class: 'text-link', href: site('schedule') + '#week-calendar'}, ic('calendar'), t('calendar'))); return; }
    eventSlot.replaceChildren(
      h('p', {class: 'kicker', text: ev.kind === 'class' ? t('nextClass') : t('nextEvent')}),
      h('a', {class: 'event-link', href: ev.href}, h('strong', {text: ev.title}), h('span', {text: ev.when})),
      h('a', {class: 'text-link', href: site('schedule') + '#week-calendar'}, ic('calendar'), t('calendar')));
  });
}

// Read the club calendar page of this language, so the game always shows the next real meeting.
async function findNextEvent() {
  try {
    let res = await fetch(site('schedule'), {credentials: 'omit'});
    if (!res.ok) res = await fetch(site('schedule') + '.html', {credentials: 'omit'});
    if (!res.ok) return null;
    const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
    const clock = new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
    const parts = Object.fromEntries(clock.formatToParts(new Date()).map(p => [p.type, p.value]));
    const today = `${parts.year}-${parts.month}-${parts.day}`, nowTime = `${parts.hour}:${parts.minute}`;
    const events = [];
    for (const article of doc.querySelectorAll('.weekly-clubs article')) {
      const time = article.querySelector('time[datetime]');
      const link = article.querySelector('h3 a');
      if (!time || !link) continue;
      const dt = time.getAttribute('datetime');
      const future = dt.includes('T') ? Date.parse(dt) > Date.now() : dt >= today;
      if (!future) continue;
      const extra = time.nextElementSibling?.tagName === 'BDI' ? ' · ' + time.nextElementSibling.textContent : '';
      events.push({sort: dt.includes('T') ? new Date(dt).toISOString() : dt + 'T00:00', title: link.textContent.trim(), href: link.getAttribute('href'), when: time.textContent.trim() + extra, kind: 'event'});
    }
    events.sort((a, b) => a.sort.localeCompare(b.sort));
    if (events.length) return events[0];
    // No announced meeting ahead: show the next weekly chess class instead.
    const base = new Date(today + 'T00:00:00Z');
    let best = null;
    for (const section of doc.querySelectorAll('[data-weekday]')) {
      const weekday = +section.dataset.weekday;
      for (const row of section.querySelectorAll('li[data-activity="chess"][data-from]')) {
        const time = row.querySelector('.weekly-time')?.textContent.trim() || '';
        const start = time.slice(0, 5);
        const from = new Date(row.dataset.from + 'T00:00:00Z');
        let d = from > base ? from : base;
        d = new Date(d.getTime() + ((weekday - d.getUTCDay() + 7) % 7) * 864e5);
        if (+d === +base && start <= nowTime) d = new Date(d.getTime() + 7 * 864e5);
        const key = d.toISOString().slice(0, 10) + 'T' + start;
        if (!best || key < best.key) {
          const date = new Intl.DateTimeFormat(lang, {weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC'}).format(d);
          best = {key, kind: 'class', title: row.querySelector('.weekly-name')?.textContent.trim() + ' · ' + (row.querySelector('small')?.textContent.trim() || ''), when: date + ' · ' + time, href: site('schedule') + '#week-calendar-' + d.toISOString().slice(0, 10)};
        }
      }
    }
    return best;
  } catch { return null; }
}

// ---------- carousel ----------
function buildStories() {
  const section = $('#stories');
  const track = $('.story-track', section);
  STORIES.forEach((s, i) => {
    let media;
    if (s.photo) {
      media = h('figure', {class: 'story-media'},
        h('img', {src: s.photo.src, width: s.photo.w, height: s.photo.h, loading: 'lazy', decoding: 'async', alt: pick(s.photo.caption, lang)}),
        h('figcaption', {text: pick(s.photo.caption, lang)}));
    } else {
      media = h('figure', {class: 'story-media diagram'}, miniBoard(s.diagram, {flipped: s.flipped, label: pick(s.diagramAlt, lang)}), h('figcaption', {text: pick(s.diagramAlt, lang)}));
    }
    const a = s.action;
    const action = a.kind === 'link'
      ? h('a', {class: 'button primary', href: a.href(lang)}, t(a.label), ic('external'))
      : h('button', {type: 'button', class: 'primary', onclick: () => a.kind === 'play' ? setMode('play') : setMode('puzzle', {puzzle: a.puzzle})}, t(a.label));
    const srcUrl = typeof s.source.url === 'function' ? s.source.url(lang) : s.source.url;
    track.append(h('li', {class: 'story', id: 'story-' + s.id, onpointermove: tiltCard, onpointerleave: untiltCard, 'aria-roledescription': 'slide', 'aria-label': t('cardOf', {n: i + 1, total: STORIES.length})},
      media,
      h('div', {class: 'story-body'},
        h('p', {class: 'kicker', text: pick(s.kicker, lang)}),
        h('p', {class: 'story-text', text: pick(s.text, lang)}),
        h('p', {class: 'source'}, t('source') + ': ', h('a', {href: srcUrl, rel: srcUrl.startsWith('http') ? 'noopener' : null, target: srcUrl.startsWith('http') ? '_blank' : null}, pick(s.source.label, lang), srcUrl.startsWith('http') ? ic('external') : '')),
        action)));
  });
  const cards = [...track.children];
  const count = $('.story-count', section);
  const prev = $('[data-story=prev]', section), next = $('[data-story=next]', section);
  let current = 0;
  const show = i => {
    current = Math.max(0, Math.min(cards.length - 1, i));
    cards[current].scrollIntoView({block: 'nearest', inline: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
    sync(current);
  };
  const sync = i => {
    current = i;
    count.textContent = t('cardOf', {n: i + 1, total: cards.length});
    prev.disabled = i === 0; next.disabled = i === cards.length - 1;
    cards.forEach((c, k) => c.toggleAttribute('data-current', k === i));
  };
  prev.addEventListener('click', () => show(current - 1));
  next.addEventListener('click', () => show(current + 1));
  track.addEventListener('keydown', e => {
    const forward = lang === 'he' ? 'ArrowLeft' : 'ArrowRight', back = lang === 'he' ? 'ArrowRight' : 'ArrowLeft';
    if (e.key === forward) { e.preventDefault(); show(current + 1); }
    if (e.key === back) { e.preventDefault(); show(current - 1); }
  });
  // Swipes scroll the track natively; follow which card is at the start edge.
  let raf = 0;
  track.addEventListener('scroll', () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const step = cards[1].offsetLeft - cards[0].offsetLeft || 1;
      const max = track.scrollWidth - track.clientWidth;
      const pos = Math.abs(track.scrollLeft);
      sync(pos >= max - 4 && current >= Math.round(pos / Math.abs(step)) ? Math.max(current, Math.round(pos / Math.abs(step))) : Math.round(pos / Math.abs(step)));
    });
  }, {passive: true});
  sync(0);
}

// ---------- title screen: a small 3D board plays a famous finish on its own ----------
// ---------- Hanukkah: a menorah over the board and warm lights while the festival lasts ----------
// First evening of each Hanukkah (25 Kislev), from Hebcal; the menorah shows the candles lit by tonight.
const HANUKKAH = {2026: '2026-12-04', 2027: '2027-12-24', 2028: '2028-12-12'};
function hanukkahNight(day = today()) {
  for (const start of Object.values(HANUKKAH)) {
    const n = Math.round((atNoon(day) - atNoon(start)) / 864e5) + 1;
    if (n >= 1 && n <= 9) return Math.min(n, 8);   // the eighth day ends at nightfall on day 9
  }
  return 0;
}
function menorahSVG(n, id = 'a') {
  // eight candles and the shammash in the middle; tonight's candles burn from the right, as they are lit
  const xs = [14, 30, 46, 62, 102, 118, 134, 150], candle = (x, lit, top) => `<rect x="${x - 4}" y="${top}" width="8" height="${78 - top}" rx="2" fill="url(#mn-c-${id})"/>` +
    (lit ? `<g class="mn-flame" style="transform-origin:${x}px ${top}px"><path d="M${x} ${top - 17}c5 6 7 10 4 14-2 3-6 3-8 0-3-4-1-8 4-14z" fill="#ffb02e"/><path d="M${x} ${top - 10}c2 3 3 5 2 7-1 1-3 1-4 0-1-2 0-4 2-7z" fill="#fff3a6"/></g>` : '');
  return `<svg class="menorah-svg" viewBox="0 0 164 120" aria-hidden="true"><defs><linearGradient id="mn-g-${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#c99400"/></linearGradient>` +
    `<linearGradient id="mn-c-${id}" x1="0" x2="1"><stop offset="0" stop-color="#e8f1ff"/><stop offset="1" stop-color="#7fb0ff"/></linearGradient></defs>` +
    xs.map((x, i) => candle(x, i >= 8 - n, 52)).join('') + candle(82, true, 34) +
    `<path d="M10 80h144" stroke="url(#mn-g-${id})" stroke-width="5" stroke-linecap="round"/>` +
    xs.map(x => `<path d="M${x} 80q0 14 ${82 - x} 14" fill="none" stroke="url(#mn-g-${id})" stroke-width="3"/>`).join('') +
    `<path d="M82 78v30M64 114h36" stroke="url(#mn-g-${id})" stroke-width="6" stroke-linecap="round"/></svg>`;
}
function hanukkah() {
  const n = hanukkahNight();
  if (!n) return;
  document.documentElement.dataset.holiday = 'hanukkah';
  const label = t('hanukkahGreeting', {n});
  const make = cls => { const el = h('div', {class: 'menorah ' + cls, role: 'img', 'aria-label': label, title: label}); el.innerHTML = menorahSVG(n, cls); return el; };
  $('.board-col')?.append(make('on-board'));
  $('.hero-text .kicker')?.after(h('p', {class: 'holiday-chip'}, h('span', {class: 'menorah-mini', 'aria-hidden': 'true'}), label));
  const mini = $('.holiday-chip .menorah-mini'); if (mini) mini.innerHTML = menorahSVG(n, 'chip');
}
function startDemo() {
  const host = $('.hero-demo .board');
  if (!host) return;
  const demo = new Board(host, {lang, silent: true, demo: true, onMove: () => {}});
  demo.set3d(true);
  // Sarana – So, the first blitz of the final: the last moves before and including 35.Nxb5, then a fresh start.
  const lines = [
    {fen: PUZZLES[0].before, moves: ['Nxb5', 'Qd7', 'Nd6', 'Qxc7', 'Qxc4']},
    {fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', moves: ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6', 'Qxf7#']}
  ];
  let li = 0, mi = 0, chess = new Chess(lines[0].fen), timer;
  demo.set({chess, orientation: 'w', interactive: false});
  const step = () => {
    if (app.dataset.mode !== 'home' || document.hidden) { timer = setTimeout(step, 1500); return; }
    const line = lines[li];
    if (mi < line.moves.length) {
      try { const m = chess.move(line.moves[mi++]); demo.set({last: {from: m.from, to: m.to}}); } catch { mi = line.moves.length; }
      timer = setTimeout(step, 1300);
    } else {
      li = (li + 1) % lines.length; mi = 0; chess = new Chess(lines[li].fen);
      timer = setTimeout(() => { demo.set({chess, last: null}); timer = setTimeout(step, 1400); }, 1800);
    }
  };
  timer = setTimeout(step, 1600);
}

// ---------- start ----------
for (const b of document.querySelectorAll('[data-mode-tab]')) b.addEventListener('click', () => setMode(b.dataset.modeTab));
for (const b of document.querySelectorAll('[data-start]')) b.addEventListener('click', () => setMode(b.dataset.start));
$('#voice-toggle').addEventListener('click', () => voice.toggle());
$('#talk-toggle').addEventListener('click', () => voice.toggle());
voice.on = !voice.on; voice.toggle(); // paint both switches without changing the setting
$('#voice-toggle').setAttribute('aria-pressed', String(voice.on));
$('#voice-toggle span').textContent = t(voice.on ? 'voiceOn' : 'voiceOff');
$('#voice-toggle i').innerHTML = icon(voice.on ? 'talk' : 'mute');
installPieces();
// a captured piece flies into the tray of the side that took it
board.onCapture = (rect, code) => {
  if (app.dataset.mode !== 'play' || !controller?.colour || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const takerIsPlayer = code[0] !== controller.colour;
  const tray = $(takerIsPlayer ? '.hud.bottom .hud-taken' : '.hud.top .hud-taken') || $(takerIsPlayer ? '.hud.bottom' : '.hud.top');
  if (!tray) return;
  const to = tray.getBoundingClientRect();
  const ghost = h('div', {class: 'fly-piece'}); ghost.innerHTML = pieceSVG(code);
  Object.assign(ghost.style, {left: rect.left + 'px', top: rect.top + 'px', width: rect.width + 'px', height: rect.height + 'px'});
  document.body.append(ghost);
  const dx = to.right - 14 - (rect.left + rect.width / 2), dy = to.top + to.height / 2 - (rect.top + rect.height / 2);
  ghost.animate([{transform: 'translate(0,0) scale(1)', opacity: 1}, {transform: `translate(${dx * .5}px, ${dy * .5 - 60}px) scale(.8) rotate(-20deg)`, opacity: 1, offset: .5},
    {transform: `translate(${dx}px, ${dy}px) scale(.3) rotate(-40deg)`, opacity: .2}], {duration: 650, easing: 'cubic-bezier(.4,0,.2,1)'}).onfinish = () => ghost.remove();
};
// board tools: 3D view and sound
const viewBtn = $('#view-toggle'), soundBtn = $('#sound-toggle'), themeBtn = $('#theme-toggle'), styleBtn = $('#style-toggle');
// ---------- piece sets and board skins ----------
const look = (() => { try { return {pieces: 'club', board: 'club', scene: 'lights', ...JSON.parse(localStorage.getItem('simba-look') || '{}')}; } catch { return {pieces: 'club', board: 'club', scene: 'lights'}; } })();
const applyLook = () => { document.documentElement.dataset.pieces = look.pieces; document.documentElement.dataset.board = look.board; document.documentElement.dataset.scene = look.scene; try { localStorage.setItem('simba-look', JSON.stringify(look)); } catch {} };
applyLook();
function closePop() { $('.tool-pop')?.remove(); styleBtn?.setAttribute('aria-expanded', 'false'); document.removeEventListener('pointerdown', popOutside, true); document.removeEventListener('keydown', popKey); }
function popOutside(e) { if (!e.target.closest('.tool-pop, #style-toggle, #respect')) closePop(); }
function popKey(e) { if (e.key === 'Escape') closePop(); }
function openPop(anchor, content, label) {
  closePop();
  const pop = h('div', {class: 'tool-pop', role: 'dialog', 'aria-label': label}, content);
  document.body.append(pop);
  const r = anchor.getBoundingClientRect(), w = pop.offsetWidth;
  pop.style.top = (r.bottom + scrollY + 8) + 'px';
  pop.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
  document.addEventListener('pointerdown', popOutside, true); document.addEventListener('keydown', popKey);
  return pop;
}
function styleMenu() {
  const swatch = (kind, value, label) => {
    const b = h('button', {type: 'button', class: 'swatch ' + kind + ' ' + kind + '-' + value, 'aria-pressed': String(look[kind] === value), onclick: () => { look[kind] = value; applyLook(); for (const x of b.parentElement.children) x.setAttribute('aria-pressed', String(x === b)); }},
      kind === 'pieces' ? (() => { const i = h('span', {class: 'swatch-art', 'data-set': value}); i.innerHTML = value === 'geo' ? geoMini('n', '#ffe9d2', '#a8492f') + geoMini('q', '#17807e', '#021a20') : pieceSVG('wn', 'mini') + pieceSVG('bq', 'mini'); return i; })() : kind === 'scene' ? h('span', {class: 'swatch-art', 'data-scene': value}) : h('span', {class: 'swatch-art', 'data-skin': value}, h('i'), h('i'), h('i'), h('i')),
      h('span', {text: label}));
    return b;
  };
  return h('div', {class: 'style-menu'},
    h('h3', {text: t('stylePieces')}), h('div', {class: 'swatches'}, swatch('pieces', 'club', t('setClub')), swatch('pieces', 'classic', t('setClassic')), swatch('pieces', 'neon', t('setNeon')), swatch('pieces', 'geo', t('setGeo'))),
    h('h3', {text: t('styleBoard')}), h('div', {class: 'swatches'}, swatch('board', 'club', t('skinClub')), swatch('board', 'wood', t('skinWood')), swatch('board', 'marble', t('skinMarble')), swatch('board', 'sand', t('skinSand'))),
    h('h3', {text: t('styleScene')}), h('div', {class: 'swatches'}, swatch('scene', 'lights', t('sceneLights')), swatch('scene', 'day', t('sceneDay')), swatch('scene', 'hall', t('sceneHall'))),
    comfortMenu());
}
// comfort: light mode (by the device, always, never), large text, and a text about a problem to send to the club
function comfortMenu() {
  const root = document.documentElement;
  let pref = 'auto', big = false; try { pref = localStorage.getItem('simba-lite-pref') || 'auto'; big = localStorage.getItem('simba-big') === '1'; } catch {}
  const liteBtn = (value, label) => { const b = h('button', {type: 'button', class: 'ctl small', 'data-lite-pref': value, 'aria-pressed': String(pref === value), onclick: () => {
    pref = value; try { localStorage.setItem('simba-lite-pref', value); sessionStorage.removeItem('simba-lite'); } catch {}
    if (value === 'on') root.dataset.lite = 'chosen'; else delete root.dataset.lite;
    for (const x of b.parentElement.children) x.setAttribute('aria-pressed', String(x === b));
    note.textContent = t(value === 'auto' ? 'liteAutoNote' : value === 'on' ? 'liteOnNote' : 'liteOffNote');
  }}, label); return b; };
  const note = h('p', {class: 'fine', text: t(pref === 'auto' ? (root.dataset.lite ? 'liteAutoOn' : 'liteAutoNote') : pref === 'on' ? 'liteOnNote' : 'liteOffNote')});
  const bigBtn = h('button', {type: 'button', class: 'ctl small', id: 'big-text', 'aria-pressed': String(big), onclick: () => { big = !big; try { localStorage.setItem('simba-big', big ? '1' : '0'); } catch {} if (big) root.dataset.big = '1'; else delete root.dataset.big; bigBtn.setAttribute('aria-pressed', String(big)); }}, t('bigText'));
  return h('div', {class: 'comfort'}, h('h3', {text: t('liteTitle')}), h('div', {class: 'comfort-row'}, liteBtn('auto', t('liteAuto')), liteBtn('on', t('liteOn')), liteBtn('off', t('liteOff'))), note,
    h('div', {class: 'comfort-row'}, bigBtn, h('button', {type: 'button', class: 'ctl small', id: 'report-problem', onclick: () => { closePop(); problemDialog(); }}, t('problemBtn'))));
}
function problemText() {
  const root = document.documentElement, nav = navigator;
  let keys = 0, bytes = 0; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('simba-')) { keys++; bytes += (localStorage.getItem(k) || '').length; } } } catch {}
  return [t('pageTitle') + ' ' + APP_VERSION + ' · ' + lang, location.pathname + (location.hash ? ' ' + location.hash.replace(/=.*/, '=…') : ''),
    'mode: ' + (app.dataset.mode || '-') + (app.dataset.level ? ' / ' + app.dataset.level : ''),
    'screen: ' + innerWidth + '×' + innerHeight + ' @' + (devicePixelRatio || 1) + (matchMedia('(display-mode: standalone)').matches || nav.standalone ? ' · app' : '') + (nav.onLine === false ? ' · offline' : ''),
    'view: ' + (view3d ? '3d' : 'flat') + ' · theme ' + theme + ' · lite ' + (root.dataset.lite || 'no') + (root.dataset.big ? ' · big' : ''),
    'worker: ' + ('serviceWorker' in nav ? (nav.serviceWorker.controller ? 'on' : 'no') : 'none') + ' · saved: ' + keys + ' / ' + Math.round(bytes / 1024) + ' KB',
    nav.userAgent, 'errors: ' + (lastErrors.length ? lastErrors.join(' | ') : 'none')].join('\n');
}
function problemDialog() {
  const dlg = h('dialog', {class: 'sync-dialog problem-dialog', dir: lang === 'he' ? 'rtl' : 'ltr'});
  const close = () => { dlg.close(); dlg.remove(); };
  const what = h('textarea', {rows: 3, 'aria-label': t('problemWhat'), placeholder: t('problemWhat')});
  const tech = h('textarea', {rows: 7, readonly: true, dir: 'ltr', class: 'problem-tech', 'aria-label': t('problemTech')}); tech.value = problemText();
  const all = () => (what.value.trim() ? what.value.trim() + '\n\n' : '') + tech.value;
  dlg.append(h('h2', {text: t('problemBtn')}), h('p', {text: t('problemLead')}), what, h('p', {class: 'fine', text: t('problemTech')}), tech,
    h('div', {class: 'hw-share'}, h('button', {type: 'button', class: 'ctl strong', onclick: e => copyText(all(), e.currentTarget)}, t('coachCopy')),
      navigator.share ? h('button', {type: 'button', class: 'ctl', onclick: () => navigator.share({title: t('problemBtn'), text: all()}).catch(() => {})}, ic('external'), t('syncShare')) : h('a', {class: 'ctl', target: '_blank', rel: 'noopener', href: '#', onclick: e => { e.currentTarget.href = waLink(all()); }}, ic('external'), t('syncShare')),
      h('button', {type: 'button', class: 'ctl', onclick: close}, t('reportClose'))));
  document.body.append(dlg); try { dlg.showModal(); } catch { dlg.setAttribute('open', ''); }
}
styleBtn?.addEventListener('click', () => { if ($('.tool-pop .style-menu')) return closePop(); openPop(styleBtn, styleMenu(), t('styleBtn')); styleBtn.setAttribute('aria-expanded', 'true'); });
// ---------- awards ----------
const BADGES = [['firstWin', 'wk'], ['quick', 'wn'], ['noHints', 'wb'], ['master', 'wr'], ['stockfish', 'wq'], ['puzzles', 'bq'], ['openings', 'bn'], ['draw', 'bk'], ['week', 'wp']];
const badgeKey = id => 'b' + id[0].toUpperCase() + id.slice(1);
const badges = {
  get all() { try { return JSON.parse(localStorage.getItem('simba-badges') || '[]'); } catch { return []; } },
  has(id) { return this.all.includes(id); },
  earn(id) {
    if (this.has(id)) return;
    try { localStorage.setItem('simba-badges', JSON.stringify([...this.all, id])); } catch { return; }
    const code = BADGES.find(b => b[0] === id)[1];
    const toast = h('div', {class: 'badge-toast', role: 'status'}, badgeArt(id, true), h('span', {}, h('small', {text: t('badgeNew')}), h('strong', {text: t(badgeKey(id))})));
    document.body.append(toast);
    const n = document.querySelectorAll('.badge-toast').length - 1; toast.style.setProperty('--n', n);
    setTimeout(() => { toast.classList.add('out'); setTimeout(() => toast.remove(), 600); }, 4200 + n * 600);
    respect.paint();
  }
};
function badgeArt(id, earned) { return h('span', {class: 'badge-art' + (earned ? ' earned' : '')}, h('img', {src: BADGE_ART[id], alt: '', width: 96, height: 96, loading: 'lazy', decoding: 'async'})); }
function badgeShelf() {
  const have = badges.all;
  let met = 0; try { met = JSON.parse(localStorage.getItem('simba-openings') || '[]').length; } catch {}
  return h('div', {class: 'badge-shelf'}, h('h3', {text: t('badges') + ' · ' + t('badgeCount', {n: have.length, total: BADGES.length})}),
    met ? h('p', {class: 'fine opening-count', text: t('openingsMet', {n: met})}) : '',
    h('ul', {}, ...BADGES.map(([id, code]) => h('li', {class: have.includes(id) ? 'earned' : ''}, badgeArt(id, have.includes(id)), h('span', {}, h('strong', {text: t(badgeKey(id))}), h('small', {text: t(badgeKey(id) + 'Sub')}))))));
}
$('#respect')?.addEventListener('click', () => { if ($('.tool-pop .badge-shelf')) return closePop(); openPop($('#respect'), badgeShelf(), t('badges')); });
const seenOpenings = { add(name) { try { const s = new Set(JSON.parse(localStorage.getItem('simba-openings') || '[]')); s.add(name); localStorage.setItem('simba-openings', JSON.stringify([...s])); if (s.size >= 5) badges.earn('openings'); } catch {} } };
let theme = (() => { try { return localStorage.getItem('simba-theme') === 'beach' ? 'beach' : 'night'; } catch { return 'night'; } })();
document.documentElement.dataset.theme = theme;
let view3d = (() => { try { return localStorage.getItem('simba-view') !== 'flat'; } catch { return true; } })();
const paintTools = () => {
  viewBtn.innerHTML = icon(view3d ? 'cube' : 'flat'); viewBtn.setAttribute('aria-pressed', String(view3d));
  viewBtn.setAttribute('aria-label', t(view3d ? 'view3d' : 'view2d')); viewBtn.title = t(view3d ? 'view3d' : 'view2d');
  if (styleBtn) { styleBtn.innerHTML = icon('palette'); styleBtn.setAttribute('aria-label', t('styleBtn')); styleBtn.title = t('styleBtn'); }
  themeBtn.innerHTML = icon(theme === 'beach' ? 'sun' : 'moon');
  themeBtn.setAttribute('aria-label', t(theme === 'beach' ? 'themeBeach' : 'themeNight')); themeBtn.title = themeBtn.getAttribute('aria-label');
  soundBtn.innerHTML = icon(sound.on ? 'sound' : 'soundOff'); soundBtn.setAttribute('aria-pressed', String(sound.on));
  soundBtn.setAttribute('aria-label', t(sound.on ? 'soundOn' : 'soundOff')); soundBtn.title = t(sound.on ? 'soundOn' : 'soundOff');
};
board.set3d(view3d);
// light mode lays the board flat, unless the player has chosen a view himself
// (never in the middle of a game or an exercise: the board changes shape only on the first screen or when a new one opens)
const flatIfLite = (between = false) => { let chosen = null; try { chosen = localStorage.getItem('simba-view'); } catch {} if (!between && app.dataset.mode && app.dataset.mode !== 'home') return; if (document.documentElement.dataset.lite && !chosen && view3d) { view3d = false; board.set3d(false); paintTools(); } };
addEventListener('simba-lite', () => flatIfLite()); flatIfLite(true);
viewBtn.addEventListener('click', () => { view3d = !view3d; try { localStorage.setItem('simba-view', view3d ? '3d' : 'flat'); } catch {} board.set3d(view3d); paintTools(); });
soundBtn.addEventListener('click', () => { sound.toggle(); paintTools(); });
themeBtn.addEventListener('click', e => {
  const apply = () => { theme = theme === 'beach' ? 'night' : 'beach'; try { localStorage.setItem('simba-theme', theme); } catch {} document.documentElement.dataset.theme = theme; paintTools(); };
  // the new theme spreads from the button as a circle (where the browser can do it)
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return apply();
  const r = themeBtn.getBoundingClientRect();
  const x = r.left + r.width / 2, y = r.top + r.height / 2, end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(apply).ready.then(() => {
    document.documentElement.animate({clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`]}, {duration: 650, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)'});
  }).catch(() => {});
});
paintTools();
respect.paint();
for (const [sel, name] of [['[data-story=prev]', 'chevronPrev'], ['[data-story=next]', 'chevronNext']]) $(sel).innerHTML = icon(name, {rtl: lang === 'he'});
window.addEventListener('popstate', fromHash);
// Show the first position on the board straight away, even before a choice.
board.set({chess: new Chess(PUZZLES[0].before), orientation: 'w', interactive: false, mover: 'w'});
fromHash();
buildStories();
startDemo();
hanukkah();
app.classList.add('ready');
// ---------- a reminder to keep a copy of the progress: once a month, only when there is something to lose ----------
const backupStore = {
  get() { try { const d = JSON.parse(localStorage.getItem('simba-backup') || '{}'); return d && typeof d === 'object' ? d : {}; } catch { return {}; } },
  set(patch) { try { localStorage.setItem('simba-backup', JSON.stringify({...this.get(), ...patch})); } catch {} },
  saved() { this.set({at: today()}); $('.backup-bar')?.remove(); },
  due(day = today()) {
    const d = this.get(), some = Object.keys(snapshot()).length > 0;
    if (!some) return false;
    if (!d.first) { this.set({first: day}); return false; }
    const since = d.at && d.at > d.first ? d.at : d.first;
    return day >= addDays(since, 30) && !(d.later && day < addDays(d.later, 7));
  }
};
async function backupDialog() {
  const dlg = h('dialog', {class: 'sync-dialog', dir: lang === 'he' ? 'rtl' : 'ltr'});
  const close = () => { dlg.close(); dlg.remove(); };
  dlg.append(h('h2', {text: t('backupTitle')}), await syncPanel(), h('div', {class: 'hw-share'}, h('button', {type: 'button', class: 'ctl', onclick: close}, t('reportClose'))));
  document.body.append(dlg); try { dlg.showModal(); } catch { dlg.setAttribute('open', ''); }
}
function backupRemind() {
  if (!backupStore.due() || $('.backup-bar') || $('.update-bar')) return;
  document.body.append(h('div', {class: 'update-bar backup-bar', role: 'status'}, h('span', {text: t('backupAsk')}),
    h('button', {type: 'button', class: 'ctl strong', onclick: e => { e.target.closest('.backup-bar').remove(); backupDialog(); }}, t('backupDo')),
    h('button', {type: 'button', class: 'text-link', onclick: e => { backupStore.set({later: today()}); e.target.closest('.backup-bar').remove(); }}, t('updateLater'))));
}
if (app.dataset.mode === 'home') setTimeout(backupRemind, 1500);
// ---------- the first visit: one question instead of six buttons ----------
// (automated browsers skip it unless a test asks for it)
{
  let seen = true; try { seen = !!localStorage.getItem('simba-welcome') || Object.keys(snapshot()).length > 0; } catch {}
  const asked = (() => { try { return sessionStorage.getItem('simba-welcome-test') === '1'; } catch { return false; } })();
  const buttons = $('.start-buttons');
  if (!seen && buttons && app.dataset.mode === 'home' && (!navigator.webdriver || asked)) {
    const done = () => { try { localStorage.setItem('simba-welcome', '1'); } catch {} card.remove(); buttons.hidden = false; };
    const card = h('div', {class: 'first-run', role: 'group', 'aria-label': t('firstAsk')},
      h('h2', {text: t('firstAsk')}),
      h('div', {class: 'first-run-row'},
        h('button', {type: 'button', class: 'start learn', 'data-first': 'learn', onclick: () => { done(); setMode('learn'); }}, h('span', {}, h('strong', {text: t('firstNo')}), h('small', {text: t('firstNoSub')}))),
        h('button', {type: 'button', class: 'start play', 'data-first': 'play', onclick: () => { done(); setMode('play'); }}, h('span', {}, h('strong', {text: t('firstYes')}), h('small', {text: t('firstYesSub')})))),
      h('button', {type: 'button', class: 'text-link', 'data-first': 'all', onclick: done}, t('firstAll')));
    buttons.hidden = true; buttons.before(card);
  }
}
// ---------- the installable app: a service worker keeps the game for instant starts and for playing offline ----------
// (each page registers the worker for its own address only; automated browsers skip it unless a test asks for it)
if ('serviceWorker' in navigator && (!navigator.webdriver || (() => { try { return sessionStorage.getItem('simba-sw') === '1'; } catch { return false; } })())) {
  // a new version took over while the game is open: say so and offer to reload (never in the middle of a move by itself)
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!had || $('.update-bar')) return;
    document.body.append(h('div', {class: 'update-bar', role: 'status'}, h('span', {text: t('updateReady')}),
      h('button', {type: 'button', class: 'ctl strong', onclick: () => location.reload()}, t('updateNow')), h('button', {type: 'button', class: 'text-link', onclick: e => e.target.closest('.update-bar').remove()}, t('updateLater'))));
  });
  navigator.serviceWorker.register('/simba-sw.js', {scope: location.pathname.replace(/\.html$/, '')}).catch(() => {});
}
{
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let offer = null;
  const btn = h('button', {type: 'button', id: 'install-toggle', class: 'tool', hidden: true, 'aria-label': t('installApp'), title: t('installApp'), onclick: () => {
    const dlg = h('dialog', {class: 'sync-dialog', dir: lang === 'he' ? 'rtl' : 'ltr'});
    const close = () => { dlg.close(); dlg.remove(); };
    dlg.append(h('h2', {text: t('installApp')}), h('p', {text: t('installLead')}), offer ? '' : h('p', {class: 'fine', text: t('installIos')}), h('p', {class: 'fine', text: t('appVersion', {v: APP_VERSION})}),
      h('div', {class: 'hw-share'}, offer ? h('button', {type: 'button', class: 'ctl strong', onclick: async () => { const o = offer; offer = null; close(); try { o.prompt(); const r = await o.userChoice; if (r?.outcome === 'accepted') { btn.hidden = true; banner(t('installDone'), '', 'passed'); } } catch {} }}, t('installDo')) : '',
        h('button', {type: 'button', class: 'ctl', onclick: close}, t('reportClose'))));
    document.body.append(dlg); try { dlg.showModal(); } catch { dlg.setAttribute('open', ''); }
  }}, ic('plus'));
  $('.board-tools')?.prepend(btn);
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; btn.hidden = false; });
  addEventListener('appinstalled', () => { btn.hidden = true; });
  if (ios && !standalone) btn.hidden = false;
  addEventListener('offline', () => banner(t('offlineNote'), '', 'seen'));
}
window.__simba = {version: APP_VERSION, bot, board, get controller() { return controller; }, PUZZLES, puzzleState, openReview, showResult, WINS};

// the origin comic slides in when it scrolls into view
{ const o = $('#origin'); if (o) { if ('IntersectionObserver' in window) new IntersectionObserver((es, io) => { if (es.some(e => e.isIntersecting)) { o.classList.add('seen'); io.disconnect(); } }, {threshold: .2}).observe(o); else o.classList.add('seen'); } }
