// Part of the game loaded on demand: «Город на доске» (City on the Board). A town by the sea is built on a chessboard,
// and every building serves the squares its chess piece would attack: the café like a king, the tram like a rook, the
// library like a bishop, the skate park like a knight, the stadium like a queen. Each level asks to place a few
// buildings so that every house is happy. It imports nothing from the page: what is shared comes in through X.
import {ART, DEFS, S, D, ZOOM, KINDS, boardSquares, boardFrame, promenade, useSprites, houseTop, spriteUrls, holiday} from '../city-art.js';
import {SPRITES} from '../city-sprites.js';
import {TILES} from '../city-tiles.js';
useSprites(SPRITES, TILES);
import {survey, serves, solve, sqName} from '../city-rules.js';
import {LEVELS, CHAPTERS, DAILY} from '../city-levels.js';
import {districts, paintPort, nextStory, portBadge, connections, illuminate} from './port189.js';
export default X => {
const mobileEdition = (typeof __SIMBA_NATIVE__ === 'undefined' || __SIMBA_NATIVE__) && X.mobileEdition !== false;
const {$, addDays, app, badges, banner, cityEarn, h, head, ic, lang, learnStore, panel, setMode, solvedCount, sound, streak, t, today} = X;
// the town of the day (v182): one of sixty extra levels for each day in turn, the same for everybody
const dayLevel = day => DAILY[((Math.round((Date.parse(day) - Date.parse('2026-12-01')) / 864e5) % DAILY.length) + DAILY.length) % DAILY.length];
const SX = 40, SY = 132, W = SX + 8 * S + 18, H = SY + 8 * D + 40;
const cx = i => SX + (i % 8) * S + S / 2;
const cy = i => SY + (7 - (i >> 3)) * D + D / 2;
// Keep a clear centre in the square behind a tall building. Scale uniformly at its feet,
// including on the top rank, where it is possible to touch the roof above the board.
function silhouette(kind, lvl, variant, crowded) {
  const tall = kind === 'house' && lvl < 4;
  const top = tall ? -houseTop(lvl, variant) : kind === 'lighthouse' ? 98 : 0;
  const foot = tall ? D - 6 : D - 9;
  const zoom = top ? Math.min(ZOOM, (foot + (crowded ? 15 : 23)) / top) : ZOOM;
  const rise = Math.max(0, top * zoom - foot);
  return {foot, zoom, rise, half: kind === 'lighthouse' ? 14 : 33 * zoom / ZOOM};
}
const lite = () => 'lite' in document.documentElement.dataset;
const reduced = () => lite() || matchMedia('(prefers-reduced-motion: reduce)').matches;
let warmed = null;   // the time of day whose pictures were already asked for
// progress: stars per level (3 without a hint, 2 with one, 1 with more), kept with the rest of the game's progress
const cityStore = {
  get() { try { const d = JSON.parse(localStorage.getItem('simba-city') || '{}'); return {day: d.day && typeof d.day === 'object' && !Array.isArray(d.day) ? d.day : {}, stars: d.stars && typeof d.stars === 'object' ? d.stars : {}, last: typeof d.last === 'string' ? d.last : '', town: Array.isArray(d.town) ? d.town.filter(p => Array.isArray(p) && Number.isInteger(p[0]) && p[0] >= 0 && p[0] < 64 && typeof p[1] === 'string') : []}; } catch { return {day: {}, stars: {}, last: '', town: []}; } },
  save(d) { try { localStorage.setItem('simba-city', JSON.stringify(d)); } catch {} },
  star(id, n) { const d = this.get(); d.stars[id] = Math.max(d.stars[id] || 0, n); d.last = id; this.save(d); },
  town(list) { const d = this.get(); d.town = list; this.save(d); },
  // the town of the day: the date it was last built, its stars, days in a row, and how many were built in all
  dayDone(date, stars) { const d = this.get(), x = d.day; if (x.date === date) { x.stars = Math.max(x.stars || 0, stars); } else { x.run = x.date === addDays(date, -1) ? (x.run || 0) + 1 : 1; x.n = (x.n || 0) + 1; x.date = date; x.stars = stars; } this.save(d); return x; }
};
// ---------- «Мой город»: the player's own town, built from what was earned ----------
const SERVICES = ['cafe', 'tram', 'library', 'skate', 'stadium'];
const LANDMARKS = ['lighthouse', 'wheel', 'statue', 'observatory', 'club'];
// what Simba has given: landmarks for wins and homework, palms for lessons, residents for days of the puzzle of the day
function earned() {
  const e = cityEarn.get(), w = e.wins, won = l => (+w[l] || 0) > 0;
  let hw = 0; try { hw = solvedCount().s; } catch {}
  let best = 0; try { best = +streak.get().best || 0; } catch {}
  return {
    lighthouse: badges.has('firstWin') || Object.keys(w).length > 0,
    wheel: ['club', 'expert', 'master', 'gm'].some(won) || badges.has('master'),
    statue: badges.has('master') || won('master') || won('gm'),
    observatory: badges.has('stockfish') || won('gm'),
    club: hw > 0,
    palms: learnStore.done(),
    residents: Math.max(e.days.length, best)
  };
}
// how to get each reward, and where in Simba to go for it
const HOW = {lighthouse: ['cityHow_lighthouse', 'play'], wheel: ['cityHow_wheel', 'play'], statue: ['cityHow_statue', 'play'], observatory: ['cityHow_observatory', 'play'], club: ['cityHow_club', 'hw'], palm: ['cityHow_palm', 'learn'], resident: ['cityHow_resident', 'daily']};
// what can stand in the town: a building of a kind for each level of its chapter, a house to start with three and one
// more for each level, the landmarks once each, a palm for each lesson of the course
function stock() {
  const st = cityStore.get().stars, e = earned(), out = {house: 3};
  for (const k of SERVICES) out[k] = 0;
  out.house += Math.min(60, +cityStore.get().day.n || 0);   // a house for each town of the day
  for (const l of LEVELS) if (st[l.id]) { out.house++; if (SERVICES.includes(l.ch)) out[l.ch]++; else out.house++; }
  for (const k of LANDMARKS) if (e[k]) out[k] = 1;
  if (e.palms) out.palm = e.palms;
  return out;
}
// a house grows with the number of different services it has (a stadium counts as a tram and a library);
// on the eighth rank, with three or more, it becomes a villa: the pawn that reached the last rank
const BASE = ['cafe', 'tram', 'library', 'skate'];
const houseLevel = (i, got) => { const n = BASE.filter(k => got.has(k)).length; return n >= 3 && i >= 56 ? 4 : n >= 3 ? 3 : n === 2 ? 2 : 1; };
// a level opens when the one before it has been done (the first one is always open)
const isOpen = k => k === 0 || !!cityStore.get().stars[LEVELS[k - 1].id];
const night = () => {
  if (mobileEdition && document.documentElement.dataset.light) return document.documentElement.dataset.light === 'night';
  return document.documentElement.dataset.theme === 'night';
};
// a small picture of a building for the buttons
const mini = (kind, lvl) => `<svg viewBox="${kind === 'house' ? '-62 -150 124 152' : '-58 -92 116 106'}" aria-hidden="true">${ART[kind](false, lvl)}</svg>`;
const pic = ch => { const s = h('span', {class: 'city-ch-pic'}); s.innerHTML = mini(ch === 'mix' || ch === 'pro' ? 'house' : ch, ch === 'mix' ? 3 : ch === 'pro' ? 4 : undefined); return s; };

class CityController {
  constructor(id) {
    const k = Math.max(0, LEVELS.findIndex(l => l.id === id));
    this.stage = h('div', {class: 'city-stage', dir: 'ltr'});
    // one picture for the whole visit: its contents are redrawn, the element and its pointer handlers stay
    // (a press that redrew the element itself would lose the finger's lift on a phone)
    this.stage.innerHTML = `<svg class="city-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t('cityTitle')}"></svg>`;
    this.svg = this.stage.firstChild;
    $('#board-host').after(this.stage);
    this.bind();
    if (id === 'town') this.startTown(); else if (id === 'day') this.start('day'); else this.start(isOpen(k) ? k : 0);
  }
  destroy() { clearTimeout(this.wonTimer); this.cancelAim(); this.stage?.remove(); this.token = (this.token || 0) + 1; }
  hash() { return this.town ? '#city-town' : this.day ? '#city-day' : '#city-' + this.level.id; }
  start(k) {
    clearTimeout(this.wonTimer); this.cancelAim();
    this.town = false; this.day = k === 'day'; this.k = this.day ? -1 : k; this.level = this.day ? dayLevel(today()) : LEVELS[k]; this.placed = []; this.wasHappy = null; this.hints = 0; this.done = false; this.mark = null; this.aim = null; this.confettiShown = false;
    this.kit = {...this.level.kit};
    this.sel = Object.keys(this.kit)[0];
    history.replaceState(null, '', this.hash());
    const ch = this.level.ch, inCh = LEVELS.filter(l => l.ch === ch), n = inCh.indexOf(this.level) + 1;
    head.replaceChildren(
      h('p', {class: 'kicker', text: this.day ? t('cityDayKicker') : t('cityKicker', {ch: t('cityCh_' + ch), n, m: inCh.length})}),
      h('h2', {class: 'question', text: t(this.level.needs ? 'cityTaskNeeds' : 'cityTask')}),
      this.count = h('p', {class: 'meta city-count', role: 'status'}));
    this.say = h('p', {class: 'theme-what city-rule'});
    this.bar = h('div', {class: 'city-kit', role: 'toolbar', 'aria-label': t('cityKit')});
    this.actions = h('div', {class: 'puzzle-actions'});
    $('#board-controls').replaceChildren(this.bar, this.actions);
    panel.replaceChildren(this.say, this.menu());
    this.ruleFor(this.sel);
    if (k === 0 && !cityStore.get().stars[this.level.id]) this.say.append(h('br'), h('strong', {text: '👆 '}), t('cityFirst'));
    this.paint();
  }
  // ---------- «Мой город» ----------
  startTown() {
    clearTimeout(this.wonTimer); this.cancelAim();
    this.town = true; this.done = false; this.mark = null; this.aim = null; this.hints = 0; this.wasHappy = null;
    this.all = stock();
    // what stands in the town, within what has been earned
    const left = {...this.all}; this.placed = [];
    for (const [i, kind] of cityStore.get().town) if (left[kind] > 0 && !this.placed.some(p => p[0] === i)) { left[kind]--; this.placed.push([i, kind]); }
    this.kit = left;
    this.sel = Object.keys(this.kit).find(k => this.kit[k] > 0) || 'house';
    history.replaceState(null, '', this.hash());
    head.replaceChildren(
      h('p', {class: 'kicker', text: t('cityTitle') + ' · ' + t('cityTown')}),
      h('h2', {class: 'question', text: t('cityTownTask')}),
      this.count = h('p', {class: 'meta city-count', role: 'status'}));
    this.say = h('p', {class: 'theme-what city-rule'});
    this.bar = h('div', {class: 'city-kit town', role: 'toolbar', 'aria-label': t('cityKit')});
    this.actions = h('div', {class: 'puzzle-actions'});
    $('#board-controls').replaceChildren(this.bar, this.actions);
    panel.replaceChildren(this.say, this.gifts(), this.menu());
    this.ruleFor(this.sel);
    this.paint();
  }
  // the town as a level: its houses, the landmarks and palms in the way, and the service buildings
  townView() {
    const houses = [], blocks = {}, services = [];
    for (const [i, kind] of this.placed) { if (kind === 'house') houses.push(i); else if (SERVICES.includes(kind)) services.push([i, kind]); else blocks[i] = kind; }
    return {level: {houses, blocks, kit: {}}, services};
  }
  townPress(i) {
    const at = this.placed.findIndex(p => p[0] === i);
    const villas = () => { const v = this.townView(), sv = survey(v.level, v.services); return v.level.houses.filter(hs => houseLevel(hs, sv.got.get(hs)) === 4).length; };
    const before = villas();
    if (at >= 0) { const [, kind] = this.placed.splice(at, 1)[0]; this.kit[kind]++; this.sel = kind; this.ruleFor(kind); sound.play('capture'); }
    else {
      const kind = this.sel && this.kit[this.sel] ? this.sel : null;
      if (!kind) return;
      this.placed.push([i, kind]); this.kit[kind]--; this.fresh = i; sound.play('move');
      if (!this.kit[kind]) { this.sel = Object.keys(this.kit).find(k => this.kit[k] > 0) || kind; this.ruleFor(this.sel); }
    }
    cityStore.town(this.placed);
    this.paint();
    if (villas() > before) { sound.play('win'); this.toast(t('cityVilla')); }
  }
  // the gifts from Simba: what has come, and where to go for the rest
  gifts() {
    const e = earned(), list = [...LANDMARKS.map(k => [k, e[k]]), ['palm', e.palms > 0], ['resident', e.residents > 0]];
    return h('section', {class: 'theme-train city-gifts'}, h('h3', {text: t('cityGifts')}), h('p', {class: 'fine', text: t('cityGiftsLead')}),
      h('div', {class: 'city-gift-list'}, ...list.map(([k, got]) => {
        const pic = h('span', {class: 'city-gift-pic'}); pic.innerHTML = `<svg viewBox="-50 -${k === 'lighthouse' ? 150 : 112} 100 ${k === 'lighthouse' ? 156 : 118}" aria-hidden="true">${k === 'resident' ? `<g transform="scale(2.4) translate(0 -2)">${ART.resident(false, 1)}</g>` : ART[k](false)}</svg>`;
        const n = k === 'palm' ? e.palms : k === 'resident' ? e.residents : 0;
        const [how, go] = HOW[k];
        return h('div', {class: 'city-gift' + (got ? ' got' : '')}, pic,
          h('span', {class: 'city-gift-txt'}, h('strong', {text: t('cityB_' + k) + (n ? ' × ' + n : '')}), h('small', {text: got ? t('cityGot') + ' · ' + t(how) : t(how)})),
          h('button', {type: 'button', class: 'ctl small', onclick: () => setMode(go)}, t(got ? 'cityMore' : 'cityGo')));
      })));
  }
  // ---------- what the player does ----------
  pick(kind) {
    if (this.done || !this.kit[kind]) return;
    this.sel = kind; this.ruleFor(kind); this.paintKit(); this.paintAim();
  }
  ruleFor(kind) { this.say.replaceChildren(h('strong', {text: t('cityB_' + kind) + '. '}), t(LANDMARKS.includes(kind) || kind === 'palm' ? 'cityRule_gift' : 'cityRule_' + kind)); }
  // a press on square i: lift a building that stands there, or put the chosen one there
  press(i) {
    if (this.done || i == null) return;
    if (this.town) return this.townPress(i);
    const at = this.placed.findIndex(p => p[0] === i);
    if (at >= 0) { const [, kind] = this.placed.splice(at, 1)[0]; this.kit[kind]++; this.sel = kind; this.ruleFor(kind); sound.play('capture'); this.mark = null; this.paint(); return; }
    if (this.level.houses.includes(i)) { this.mark = {house: i}; this.paint(); return; }
    if (this.level.blocks?.[i] != null) { this.mark = {block: i}; this.paint(); return; }
    const kind = this.sel && this.kit[this.sel] ? this.sel : Object.keys(this.kit).find(k => this.kit[k] > 0);
    if (!kind) return;
    this.placed.push([i, kind]); this.kit[kind]--; this.fresh = i; this.mark = null;
    if (!this.kit[kind]) { this.sel = Object.keys(this.kit).find(k => this.kit[k] > 0) || kind; this.ruleFor(this.sel); }
    sound.play('move');
    const state = survey(this.level, this.placed);
    if (state.all) this.win(state);
    else this.paint(state);
  }
  hint() {
    if (this.done) return;
    // carry on from what stands, if it can still work; else the first building that is in the way of every answer
    const more = solve(this.level, 1, this.placed);
    if (more.length) {
      const next = more[0][this.placed.length];
      if (next) { this.hints++; this.mark = {hint: next[0], kind: next[1]}; this.sel = next[1]; this.paint(); this.toast(t('cityHintTry', {what: t('cityB_' + next[1]), sq: sqName(next[0])})); return; }
    }
    const answer = this.level.answer, wrong = this.placed.find(p => !answer.some(a => a[0] === p[0] && a[1] === p[1]));
    this.hints++;
    if (wrong) { this.mark = {wrong: wrong[0]}; this.paint(); this.toast(t('cityHintMove', {sq: sqName(wrong[0])})); }
  }
  toast(text) { this.say.replaceChildren(h('strong', {text: '💡 '}), text); }
  win(state = survey(this.level, this.placed)) {
    this.done = true;
    const stars = Math.max(1, 3 - this.hints);
    if (mobileEdition) this.result(stars, state);
    const prior = cityStore.get();
    const dayNow = this.day ? cityStore.dayDone(today(), stars) : null;
    if (!this.day) cityStore.star(this.level.id, stars);
    sound.play('win');
    this.wonTimer = setTimeout(() => banner(t('cityDone'), '★'.repeat(stars) + '☆'.repeat(3 - stars), 'passed'), 450);
    this.paint(state);
    panel.replaceChildren(this.say, this.menu());
    // A repeat can improve a score but does not unlock another building.
    let reward = t('cityWhy');
    if (this.day) {
      const gained = prior.day.date !== today() && (+prior.day.n || 0) < 60;
      reward = t(gained ? 'cityDayWon' : 'cityDayRun', {n: dayNow.run});
    } else if (!prior.stars[this.level.id]) {
      reward += ' ' + t('cityWonGift', {what: t('cityB_' + (SERVICES.includes(this.level.ch) ? this.level.ch : 'house'))});
    }
    this.say.replaceChildren(h('strong', {text: t('cityDone') + ' '}), reward);
  }
  // Explore a completed position without changing pieces, hints or progress.
  result(stars, state) {
    this.stars = stars;
    this.focusCell = null;
    this.routes = [];
    // Keep all geometric connections. In particular a tram stops at the very first
    // occupied square, while a skate park can jump over a neighbouring building.
    for (const [from, kind] of this.placed) {
      for (const to of state.reach.get(from)) {
        if (state.happy.has(to)) this.routes.push({from, to, kind});
      }
    }
  }
  inspect(i) {
    if (!mobileEdition || !this.done) return;
    this.focusCell = i !== this.focusCell && this.routes.some(r => r.from === i || r.to === i) ? i : null;
    this.showRoutes();
  }
  showRoutes() {
    const layer = this.svg.querySelector('.city-aim');
    const i = this.focusCell;
    if (mobileEdition) this.svg.classList.toggle('port189-review', i != null);
    const selected = this.routes.filter(r => r.from === i || r.to === i);
    const lines = [];
    for (const {from, to, kind} of selected) {
      const dx = cx(to) - cx(from), dy = cy(to) - cy(from), len = Math.hypot(dx, dy);
      const ax = dx / len, ay = dy / len;
      // Trim both ends so that the doors and the pieces on the board stay visible.
      const path = `M${Math.round(cx(from) + ax * 28)} ${Math.round(cy(from) + ay * 28)}L${Math.round(cx(to) - ax * 28)} ${Math.round(cy(to) - ay * 28)}`;
      const col = KINDS[kind].colour;
      const j = from === i ? to : from;
      lines.push(`<g data-city-route="${sqName(from)}-${sqName(to)}" stroke-linecap="round" fill="none">
        <path d="${path}" stroke="#2d1f43" stroke-width="10"/><path d="${path}" stroke="${col}" stroke-width="6" stroke-dasharray="5 10"/>
        <circle cx="${cx(j)}" cy="${cy(j)}" r="31" stroke="#2d1f43" stroke-width="8"/>
        <circle cx="${cx(j)}" cy="${cy(j)}" r="31" stroke="${col}" stroke-width="5"/></g>`);
    }
    if (i != null) {
      const frame = `x="${cx(i)-46}" y="${cy(i)-36}" rx="13" width="92" height="72" fill="none"`;
      lines.push(`<rect ${frame} stroke="#342354" stroke-width="10"/><rect ${frame} stroke="#ffe376" stroke-width="6"/>`);
    }
    layer.innerHTML = lines.join('');
    for (const [index, b] of this.reviewButtons) b.setAttribute?.('aria-pressed', String(index === i));
    if (i == null) {
      this.reviewText.replaceChildren(t('cityInspect'));
      return;
    }
    const kind = this.things.get(i).kind;
    const cell = j => h('bdi', {dir: 'ltr', text: sqName(j)});
    const items = selected.map(({from, to, kind}) => {
      const target = from === i ? to : from;
      return h('span', {class: 'city-link'}, t('cityB_' + (from === i ? 'house' : kind)), ' ', cell(target));
    });
    this.reviewText.replaceChildren(h('strong', {}, t('cityB_' + kind), ' ', cell(i)), ...items);
  }
  reviewKit() {
    this.bar.setAttribute?.('aria-label', t('cityReview'));
    this.reviewButtons = new Map();
    for (const [i, kind] of this.placed) {
      const b = h('button', {type: 'button', class: 'city-tool city-inspect', 'aria-pressed': 'false', onclick: () => this.inspect(i)});
      b.innerHTML = mini(kind);
      b.append(h('span', {class: 'city-tool-name', text: t('cityB_' + kind)}),
        h('bdi', {class: 'city-tool-n', dir: 'ltr', text: sqName(i)}));
      this.reviewButtons.set(i, b);
    }
    this.reviewText = h('div', {class: 'city-connections', role: 'status'});
    this.bar.replaceChildren(...this.reviewButtons.values(), this.reviewText);
    this.showRoutes();
  }
  // Only this small, non-interactive layer changes while dragging. The board images,
  // victory animation and toolbar (including its scroll position) remain mounted.
  paintAim() {
    const layer = this.svg.querySelector('.city-aim');
    if (!layer) return;
    const {things, dark} = this;
    const i = this.aim;
    if (i == null || this.done) { layer.replaceChildren(); return; }
    const occupied = things.has(i);
    const preview = !occupied && this.sel && this.kit[this.sel] ? this.sel : null;
    let aim = '';
    if (preview && KINDS[preview]) {
      const taken = j => things.has(j), list = serves(this.sel, this.aim, taken), col = KINDS[this.sel].colour;
      for (const j of list) aim += `<rect x="${cx(j) - S / 2 + 5}" y="${cy(j) - D / 2 + 5}" width="${S - 10}" height="${D - 10}" rx="12" fill="${col}" opacity="${things.get(j)?.kind === 'house' ? .35 : .24}"/>`;
      if (['tram', 'library', 'stadium'].includes(this.sel)) {
        const ends = new Map();
        for (const j of list) { const df = Math.sign(j % 8 - this.aim % 8), dr = Math.sign((j >> 3) - (this.aim >> 3)), key = df + ',' + dr, e = ends.get(key); const far = Math.max(Math.abs(j % 8 - this.aim % 8), Math.abs((j >> 3) - (this.aim >> 3))); if (!e || far > e[1]) ends.set(key, [j, far]); }
        for (const [j] of ends.values()) aim += `<path d="M${cx(this.aim)} ${cy(this.aim)}L${cx(j)} ${cy(j)}" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 12" opacity=".9"/>`;
      }
    }
    const x = cx(i), y = cy(i);
    if (preview) {
      const art = preview === 'house' ? ART.house(dark, 1, {night: dark}) : ART[preview](dark);
      aim += `<g class="ghost" transform="translate(${x} ${y + D/2 - 9}) scale(${ZOOM})" opacity=".63">${art}</g>`;
    }
    const col = KINDS[preview]?.colour || '#ffd36b';
    const frame = `x="${x-S/2+4}" y="${y-D/2+4}" width="${S-8}" height="${D-8}" rx="11" fill="none"`;
    layer.innerHTML = aim + `<rect ${frame} stroke="#291c46" stroke-width="9"/><rect ${frame} stroke="${col}" stroke-width="5"/>`;
  }
  cancelAim() {
    this.pointer = null; this.aim = null;
    if (this.frame != null) cancelAnimationFrame(this.frame);
    this.frame = null;
  }
  aimAt(i) {
    if (this.aim === i || this.done) return;
    this.aim = i;
    if (this.frame == null) this.frame = requestAnimationFrame(() => {
      this.frame = null; this.paintAim();
    });
  }
  // ---------- the picture ----------
  paint(state) {
    // in a level the houses and obstacles are given; in the town everything is the player's own
    const view = this.town ? this.townView() : {level: this.level, services: this.placed};
    const lv = view.level, sv = state || survey(lv, view.services), dark = night();
    if (!lite() && warmed !== dark) { warmed = dark; for (const u of spriteUrls(dark)) { const im = new Image(); im.src = u; } }
    const happy = [...sv.happy.values()].filter(Boolean).length;
    const things = new Map();
    for (const hs of lv.houses) things.set(hs, {kind: 'house', happy: sv.happy.get(hs), lvl: this.town ? houseLevel(hs, sv.got.get(hs)) : (sv.happy.get(hs) ? 2 : 1)});
    for (const [i, kind] of Object.entries(lv.blocks || {})) things.set(+i, {kind});
    for (const [i, kind] of this.placed) things.set(i, {...(things.get(i) || {kind}), placed: true});
    if (this.town) {
      const e = earned(), villas = lv.houses.filter(hs => things.get(hs).lvl === 4).length;
      this.residents = e.residents;
      this.count.textContent = t('cityTownCount', {h: lv.houses.length, ok: happy, v: villas, r: Math.min(e.residents, happy * 2), all: e.residents});
    } else {
      this.count.textContent = t('cityHappy', {n: happy, m: lv.houses.length});
      if (mobileEdition && this.done) this.count.append(h('bdi', {class: 'city-score', dir: 'ltr', text: '★'.repeat(this.stars) + '☆'.repeat(3 - this.stars)}));
      else if (mobileEdition) this.count.append(h('span', {class: 'city-progress', 'aria-hidden': 'true'},
        ...lv.houses.map((_, j) => h('i', {class: j < happy ? 'lit' : 'waiting'}))));
    }
    // the served squares of each building: a small dot of its colour (several buildings share a square side by side);
    // in the town only on the houses, so that the picture stays a town
    let marks = '';
    const dots = new Map();
    for (const [i, kind] of view.services) for (const j of sv.reach.get(i) || []) { if (this.town && !lv.houses.includes(j)) continue; const list = dots.get(j) || []; list.push(KINDS[kind].colour); dots.set(j, list); }
    for (const [j, cols] of dots) {
      const x = SX + (j % 8) * S + S / 2, y = SY + (7 - (j >> 3)) * D + D / 2;
      cols.forEach((c, n) => { marks += `<circle cx="${x + (n - (cols.length - 1) / 2) * 14}" cy="${y + 14}" r="5.5" fill="${c}" stroke="#fff" stroke-width="1.6"/>`; });
    }
    this.things = things; this.dark = dark; this.roofs = new Map();
    // marks from a hint, or around a house the player pressed
    let note = '';
    const box = (j, col, cls = '') => `<rect class="${cls}" x="${SX + (j % 8) * S + 4}" y="${SY + (7 - (j >> 3)) * D + 4}" width="${S - 8}" height="${D - 8}" rx="12" fill="none" stroke="${col}" stroke-width="5"/>`;
    if (this.mark?.hint != null) note += box(this.mark.hint, '#ffd36b', 'blink');
    if (this.mark?.wrong != null) note += box(this.mark.wrong, '#ff4d6d', 'blink');
    if (this.mark?.house != null || this.mark?.block != null) note += box(this.mark.house ?? this.mark.block, '#402469', 'selected-base');
    if (this.mark?.house != null) for (const [i, kind] of view.services) if ((sv.reach.get(i) || []).includes(this.mark.house)) note += box(i, KINDS[kind].colour);
    // the wave from a building just put down: rings run over the squares it serves, nearest first (its move, shown)
    let wave = '';
    if (this.fresh != null && KINDS[things.get(this.fresh)?.kind] && !reduced()) {
      const f0 = this.fresh % 8, r0 = this.fresh >> 3, col = KINDS[things.get(this.fresh).kind].colour;
      for (const j of sv.reach.get(this.fresh) || []) {
        const dist = Math.max(Math.abs(j % 8 - f0), Math.abs((j >> 3) - r0));
        wave += `<rect class="wave" style="animation-delay:${dist * 70}ms" x="${SX + (j % 8) * S + 6}" y="${SY + (7 - (j >> 3)) * D + 6}" width="${S - 12}" height="${D - 12}" rx="14" fill="none" stroke="${col}" stroke-width="5"/>`;
      }
    }
    // the first level teaches the gesture: the squares next to the houses pulse until the first building stands
    if (!this.town && this.k === 0 && !this.placed.length && !this.done) {
      const near = new Set(); for (const hs of lv.houses) for (const j of serves('cafe', hs, () => false)) if (!things.has(j)) near.add(j);
      for (const j of near) wave += `<rect class="near" x="${SX + (j % 8) * S + 10}" y="${SY + (7 - (j >> 3)) * D + 10}" width="${S - 20}" height="${D - 20}" rx="12" fill="#ff8a3d" opacity=".22"/>`;
    }
    const was = this.wasHappy || new Set(), now = new Set(lv.houses.filter(hs => sv.happy.get(hs)));
    this.wasHappy = now;
    if (mobileEdition) {
      const links = connections(sv, this.fresh, this.done, cx, cy, reduced());
      marks = links.markup + marks;
      this.lightDelay = links.delays;
      this.svg.classList.toggle('port189-review', false);
    }
    // buildings, back rank first so that the nearer ones stand in front
    let world = '', labels = ''; this.walkers = 0;
    for (let rank = 7; rank >= 0; rank--) for (let f = 0; f < 8; f++) {
      const i = f + 8 * rank, th = things.get(i);
      if (!th) continue;
      const x = cx(i), y = cy(i) - D / 2;
      const kind = th.kind, cls = 'thing' + (th.placed ? ' placed' : '') + (i === this.fresh ? ' pop' : '') + (kind === 'house' ? (th.happy ? ' happy' : ' sad') + (th.happy && !was.has(i) && this.fresh != null ? ' joy' : '') : '');
      const v = (f * 3 + rank * 5) % 4 < 2 ? 0 : 1;
      const sil = silhouette(kind, th.lvl, v, things.has(i + 8));
      if (sil.rise > 0) this.roofs.set(i, sil);
      let art = kind === 'house' ? ART.house(dark, th.lvl, {night: dark, happy: th.happy, v}) : ART[kind](dark);
      if (mobileEdition && kind === 'house' && th.lvl < 4 && !was.has(i) && this.lightDelay.has(i)) {
        art = illuminate(art, ART.house(dark, th.lvl, {night: dark, happy: false, v}), this.lightDelay.get(i));
      }
      // Badges stay attached to their square, above all sprites. A status icon must
      // never cover the centre of another playable square, even on crowded levels.
      if (kind === 'house' && th.lvl < 4) {
        const badge = th.happy ? `<g class="city-heart"><path d="M0 11C-16 0 -14 -9 -8 -11C-5 -12 -2 -11 0 -7C2 -11 5 -12 8 -11C14 -9 16 0 0 11Z" fill="#ed255d" stroke="#fff" stroke-width="3"/></g>` : this.bubble(i, sv);
        labels += `<g data-city-label="${i}" transform="translate(${x} ${y + 9})">${badge}</g>`;
      }
      // Pair the service's colour with its piece. Both stay legible even when
      // the white piece on the original rendered building is just a few pixels.
      if (mobileEdition && !this.town && KINDS[kind]) {
        const {piece, colour} = KINDS[kind];
        labels += `<g data-city-label="${i}" transform="translate(${x + 24} ${y + 10})">
          <circle r="20" fill="#2d1f43"/><circle r="17" fill="${colour}"/>
          <svg x="-15" y="-15" width="30" height="30" viewBox="0 0 1000 1000"><use href="#pc-${piece}"/></svg></g>`;
      }
      // the town's residents: two at most at each happy house's door
      if (this.town && kind === 'house' && th.happy && this.walkers < this.residents) for (const dx of [-30, 30]) if (this.walkers < this.residents) art += `<g transform="translate(${dx} 6)">${ART.resident(dark, this.walkers++)}</g>`;
      // (the outer group places the drawing; the inner one is free for the little animations)
      world += `<g data-city-base="${i}" transform="translate(${x} ${y + sil.foot}) scale(${sil.zoom})"><g class="${cls}">${art}</g></g>`;
    }
    this.fresh = null;
    // (the shared paints are on the page once; a page without them, as in tests of this part alone, gets its own)
    const scene = this.town ? 9 : Number(this.level.id.slice(1)) + (this.day ? 7 : 0);
    this.svg.classList.toggle('won', this.done);
    if (mobileEdition) {
      paintPort(this.svg, SX, SY, scene, dark, lite(), cityStore.get().stars,
        marks + wave + world + labels + note + '<g class="city-aim" pointer-events="none"></g>' +
        (this.done && !this.confettiShown ? this.confetti() : ''));
    } else this.svg.innerHTML = (document.getElementById('cPave') ? '' : DEFS) +
      `<g>${promenade(SX, SY, dark)}${holiday(SX, SY, dark, +document.documentElement.dataset.hanukkahNight || 0)}${boardFrame(SX, SY, dark)}${boardSquares(SX, SY, dark)}${marks}${wave}${world}${labels}${note}<g class="city-aim" pointer-events="none"></g></g>` + (this.done && !this.confettiShown ? this.confetti() : '');
    if (this.done) this.confettiShown = true;
    if (this.aim != null) this.paintAim();
    this.paintKit();
  }
  // what a house that is not yet happy is waiting for: the pieces of the buildings it needs, or a question mark
  bubble(i, sv) {
    const need = this.town ? null : this.level.needs?.[i], have = sv.got.get(i);
    const want = need?.length ? need.filter(n => !have.has(n)) : [];
    const step = Math.min(33, 84 / (want.length || 1)), w = Math.max(38, 8 + want.length * step);
    let s = `<g class="city-need"><rect x="${-w/2}" y="-19" width="${w}" height="38" rx="17" fill="#fff" stroke="#483563" stroke-width="2.5"/><path d="M-6 17L0 23L6 17Z" fill="#fff"/>`;
    if (!want.length) s += `<text y="11" text-anchor="middle" font-size="31" font-weight="800" fill="#513092">?</text>`;
    else want.forEach((n, k) => {
      s += `<svg x="${-w/2 + 4 + k * step}" y="-17" width="${step}" height="34" viewBox="0 0 1000 1000"><use href="#pc-${KINDS[n].piece}"/></svg>`;
    });
    return s + '</g>';
  }
  confetti() {
    if (reduced()) return '';
    const cols = ['#ff3d8b', '#ffd36b', '#2ab3c8', '#9b6bff', '#58b96f'];
    let s = '<g class="confetti">';
    for (let k = 0; k < 22; k++) s += `<rect x="${40 + (k * 97) % (W - 80)}" y="${-20 - (k * 37) % 120}" width="10" height="16" rx="2" fill="${cols[k % 5]}" style="animation-delay:${(k % 9) * .09}s;--dx:${((k * 53) % 120) - 60}px"/>`;
    return s + '</g>';
  }
  paintKit() {
    const kinds = this.town ? Object.keys(this.all).filter(k => this.all[k] > 0) : Object.keys(this.level.kit);
    if (mobileEdition && this.done) this.reviewKit();
    else this.bar.replaceChildren(...kinds.map(kind => {
      const b = h('button', {type: 'button', class: 'city-tool' + (kind === this.sel ? ' on' : '') + (!this.town && this.k === 0 && !this.placed.length && !this.done ? ' nudge' : ''), 'aria-pressed': String(kind === this.sel), disabled: !this.kit[kind] || this.done, onclick: () => this.pick(kind)});
      b.innerHTML = kind === 'lighthouse' ? `<svg viewBox="-50 -150 100 156" aria-hidden="true">${ART.lighthouse(false)}</svg>` : mini(kind);
      b.append(h('span', {class: 'city-tool-name', text: t('cityB_' + kind)}), h('span', {class: 'city-tool-n', text: '×' + this.kit[kind]}));
      return b;
    }));
    if (this.town) {
      const k = mobileEdition ? nextStory(cityStore.get().stars) : Math.max(0, LEVELS.findIndex((l, x) => isOpen(x) && !cityStore.get().stars[l.id]));
      this.actions.replaceChildren(h('button', {type: 'button', class: 'ctl strong', onclick: () => this.start(k)}, t('cityLevels'), ic('next')));
      return;
    }
    const next = this.day ? null : LEVELS[this.k + 1];
    this.actions.replaceChildren(...[
      !this.done ? h('button', {type: 'button', class: 'ctl', onclick: () => this.hint()}, ic('hint'), t('hint')) : null,
      h('button', {type: 'button', class: 'ctl', onclick: () => this.start(this.day ? 'day' : this.k)}, ic('retry'), t('cityAgain')),
      this.done && this.day ? h('button', {type: 'button', class: 'ctl strong', onclick: () => this.startTown()}, t('cityTown'), ic('next')) : null,
      this.done && next ? h('button', {type: 'button', class: 'ctl strong', onclick: () => this.start(this.k + 1)}, t('cityNext'), ic('next')) : null].filter(Boolean));
  }
  // A tap on the visible roof belongs to the house below it. The centre of each
  // square is always available, and dragging deliberately targets the grid.
  hit(e, gridOnly = false) {
    const m = this.svg.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const f = Math.floor((p.x - SX) / S), row = Math.floor((p.y - SY) / D);
    if (f < 0 || f >= 8 || row < -1 || row >= 8) return null;
    const i = f + 8 * (7 - row);
    if (!gridOnly) {
      const label = e.target?.closest?.('[data-city-label]');
      if (label) return +label.dataset.cityLabel;
      const roof = this.roofs.get(i - 8);
      if (roof) {
        const dy = SY + (row + 1) * D - p.y;
        const dx = Math.abs(p.x - cx(i));
        // Narrow the cap towards the ridge to leave the transparent corners free.
        if (dy <= roof.rise && dx <= roof.half * (1 - .34 * dy / roof.rise)) return i - 8;
      }
    }
    return row < 0 ? null : i;
  }
  bind() {
    const svg = this.svg;
    const moved = (p, e) => Math.hypot(e.clientX - p.x, e.clientY - p.y) > 7;
    svg.onpointerdown = e => {
      if (e.button > 0 || e.isPrimary === false || this.pointer || (this.done && !mobileEdition)) return;
      const i = this.hit(e);
      this.pointer = {id: e.pointerId, x: e.clientX, y: e.clientY, i, drag: false};
      svg.setPointerCapture?.(e.pointerId);
      this.aimAt(i);
    };
    svg.onpointermove = e => {
      const p = this.pointer;
      if (p) {
        if (p.id !== e.pointerId) return;
        if (moved(p, e)) p.drag = true;
        if (p.drag) this.aimAt(this.hit(e, true));
      } else if (e.pointerType === 'mouse') this.aimAt(this.hit(e));
    };
    svg.onpointerup = e => {
      const p = this.pointer;
      if (!p || p.id !== e.pointerId) return;
      const drag = p.drag || moved(p, e), i = drag ? this.hit(e, true) : p.i;
      this.cancelAim();
      if (this.done) { if (!drag) this.inspect(i); return; }
      this.paintAim();
      // Dragging across a building must not remove it on an accidental drop.
      if (drag && this.things.has(i)) return;
      this.press(i);
    };
    svg.onpointerleave = () => { if (!this.pointer) this.aimAt(null); };
    svg.onpointercancel = svg.onlostpointercapture = e => {
      if (this.pointer?.id === e.pointerId) { this.cancelAim(); if (!this.done) this.paintAim(); }
    };
  }
  // ---------- the list of levels ----------
  menu() {
    const st = cityStore.get().stars;
    const town = h('button', {type: 'button', class: 'city-town-btn' + (this.town ? ' current' : ''), onclick: () => this.startTown()}, h('span', {class: 'city-ch-pic'}), h('span', {}, h('strong', {text: t('cityTown')}), h('small', {text: t('cityTownLead')})));
    town.firstChild.innerHTML = mini('house', 4);
    if (mobileEdition) town.children[1].append(portBadge(h, lang, districts(LEVELS, CHAPTERS, st)));
    const dd = cityStore.get().day, built = dd.date === today(), run = built || dd.date === addDays(today(), -1) ? dd.run || 0 : 0;
    const dayBtn = h('button', {type: 'button', class: 'city-town-btn city-day-btn' + (this.day ? ' current' : '') + (built ? ' done' : ''), onclick: () => this.start('day')}, h('span', {class: 'city-ch-pic'}),
      h('span', {}, h('strong', {text: t('cityDay')}), h('small', {text: built ? '★'.repeat(dd.stars || 1) + '☆'.repeat(3 - (dd.stars || 1)) + ' ' + t('cityDayBuilt') : t('cityDayLead')}), run > 1 ? h('small', {class: 'city-day-run', text: t('cityDayRun', {n: run})}) : ''));
    dayBtn.firstChild.innerHTML = mini('stadium');
    return h('section', {class: 'theme-train city-menu'}, h('h3', {text: t('cityTitle')}), h('p', {class: 'fine', text: t('cityLead')}), dayBtn, town,
      ...CHAPTERS.map(ch => h('div', {class: 'city-ch'},
        h('h4', {}, pic(ch), t('cityCh_' + ch), h('small', {text: ' ' + t('cityChPiece_' + ch)})),
        h('div', {class: 'city-levels'}, ...LEVELS.map((l, k) => [l, k]).filter(([l]) => l.ch === ch).map(([l, k]) => {
          const n = LEVELS.filter(x => x.ch === ch).indexOf(l) + 1, open = mobileEdition ? k === 0 || !!st[LEVELS[k - 1].id] : isOpen(k), s = st[l.id] || 0;
          return h('button', {type: 'button', class: 'city-lv' + (k === this.k ? ' current' : '') + (s ? ' done' : ''), disabled: !open, title: open ? '' : t('cityLocked'), onclick: () => this.start(k)},
            h('strong', {text: String(n)}), h('small', {text: open ? '★'.repeat(s) + '☆'.repeat(3 - s) : '🔒'}));
        })))));
  }
}
return {CityController};
};
