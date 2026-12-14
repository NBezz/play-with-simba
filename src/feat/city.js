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
export default X => {
const {$, addDays, app, badges, banner, cityEarn, h, head, ic, lang, learnStore, panel, setMode, solvedCount, sound, streak, t, today} = X;
// the town of the day (v182): one of sixty extra levels for each day in turn, the same for everybody
const dayLevel = day => DAILY[((Math.round((Date.parse(day) - Date.parse('2026-12-01')) / 864e5) % DAILY.length) + DAILY.length) % DAILY.length];
const SX = 40, SY = 132, W = SX + 8 * S + 18, H = SY + 8 * D + 40;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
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
const night = () => document.documentElement.dataset.theme === 'night';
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
  destroy() { this.stage?.remove(); this.token = (this.token || 0) + 1; }
  hash() { return this.town ? '#city-town' : this.day ? '#city-day' : '#city-' + this.level.id; }
  start(k) {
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
      if (!this.kit[kind]) this.sel = Object.keys(this.kit).find(k => this.kit[k] > 0) || kind;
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
  pick(kind) { if (this.done || !this.kit[kind]) return; this.sel = kind; this.ruleFor(kind); this.paint(); }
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
    if (!this.kit[kind]) this.sel = Object.keys(this.kit).find(k => this.kit[k] > 0) || kind;
    sound.play('move');
    this.paint();
    if (survey(this.level, this.placed).all) this.win();
  }
  hint() {
    if (this.done) return;
    // carry on from what stands, if it can still work; else the first building that is in the way of every answer
    const more = solve(this.level, 1, this.placed);
    if (more.length) {
      const next = more[0][this.placed.length];
      if (next) { this.hints++; this.mark = {hint: next[0], kind: next[1]}; this.pick(next[1]); this.toast(t('cityHintTry', {what: t('cityB_' + next[1]), sq: sqName(next[0])})); return; }
    }
    const answer = this.level.answer, wrong = this.placed.find(p => !answer.some(a => a[0] === p[0] && a[1] === p[1]));
    this.hints++;
    if (wrong) { this.mark = {wrong: wrong[0]}; this.paint(); this.toast(t('cityHintMove', {sq: sqName(wrong[0])})); }
  }
  toast(text) { this.say.replaceChildren(h('strong', {text: '💡 '}), text); }
  win() {
    this.done = true;
    const stars = Math.max(1, 3 - this.hints);
    const dayNow = this.day ? cityStore.dayDone(today(), stars) : null;
    if (!this.day) cityStore.star(this.level.id, stars);
    sound.play('win');
    setTimeout(() => banner(t('cityDone'), '★'.repeat(stars) + '☆'.repeat(3 - stars), 'passed'), 450);
    this.paint();
    panel.replaceChildren(this.say, this.menu());
    if (this.day) return this.say.replaceChildren(h('strong', {text: t('cityDone') + ' '}), t('cityDayWon', {n: dayNow.run}));
    this.say.replaceChildren(h('strong', {text: t('cityDone') + ' '}), t('cityWhy') + ' ' + t('cityWonGift', {what: t('cityB_' + (SERVICES.includes(this.level.ch) ? this.level.ch : 'house'))}));
  }
  // ---------- the picture ----------
  paint() {
    // in a level the houses and obstacles are given; in the town everything is the player's own
    const view = this.town ? this.townView() : {level: this.level, services: this.placed};
    const lv = view.level, sv = survey(lv, view.services), dark = night();
    if (warmed !== dark) { warmed = dark; for (const u of spriteUrls(dark)) { const im = new Image(); im.src = u; } }
    const happy = [...sv.happy.values()].filter(Boolean).length;
    const things = new Map();
    for (const hs of lv.houses) things.set(hs, {kind: 'house', happy: sv.happy.get(hs), lvl: this.town ? houseLevel(hs, sv.got.get(hs)) : (sv.happy.get(hs) ? 2 : 1)});
    for (const [i, kind] of Object.entries(lv.blocks || {})) things.set(+i, {kind});
    for (const [i, kind] of this.placed) things.set(i, {...(things.get(i) || {kind}), placed: true});
    if (this.town) {
      const e = earned(), villas = lv.houses.filter(hs => things.get(hs).lvl === 4).length;
      this.residents = e.residents;
      this.count.textContent = t('cityTownCount', {h: lv.houses.length, ok: happy, v: villas, r: Math.min(e.residents, happy * 2), all: e.residents});
    } else this.count.textContent = t('cityHappy', {n: happy, m: lv.houses.length});
    // the served squares of each building: a small dot of its colour (several buildings share a square side by side);
    // in the town only on the houses, so that the picture stays a town
    let marks = '';
    const dots = new Map();
    for (const [i, kind] of view.services) for (const j of sv.reach.get(i) || []) { if (this.town && !lv.houses.includes(j)) continue; const list = dots.get(j) || []; list.push(KINDS[kind].colour); dots.set(j, list); }
    for (const [j, cols] of dots) {
      const x = SX + (j % 8) * S + S / 2, y = SY + (7 - (j >> 3)) * D + D / 2;
      cols.forEach((c, n) => { marks += `<circle cx="${x + (n - (cols.length - 1) / 2) * 14}" cy="${y + 14}" r="5.5" fill="${c}" stroke="#fff" stroke-width="1.6"/>`; });
    }
    // the preview while aiming: the squares the chosen building would serve, and its lines
    let aim = '';
    if (this.aim != null && !this.done && this.sel && this.kit[this.sel] && !things.has(this.aim) && KINDS[this.sel]) {
      const taken = j => things.has(j), list = serves(this.sel, this.aim, taken), col = KINDS[this.sel].colour;
      const cx = j => SX + (j % 8) * S + S / 2, cy = j => SY + (7 - (j >> 3)) * D + D / 2;
      for (const j of list) aim += `<rect x="${cx(j) - S / 2 + 5}" y="${cy(j) - D / 2 + 5}" width="${S - 10}" height="${D - 10}" rx="12" fill="${col}" opacity="${lv.houses.includes(j) ? .55 : .3}"/>`;
      if (['tram', 'library', 'stadium'].includes(this.sel)) {
        const ends = new Map();
        for (const j of list) { const df = Math.sign(j % 8 - this.aim % 8), dr = Math.sign((j >> 3) - (this.aim >> 3)), key = df + ',' + dr, e = ends.get(key); const far = Math.max(Math.abs(j % 8 - this.aim % 8), Math.abs((j >> 3) - (this.aim >> 3))); if (!e || far > e[1]) ends.set(key, [j, far]); }
        for (const [j] of ends.values()) aim += `<path d="M${cx(this.aim)} ${cy(this.aim)}L${cx(j)} ${cy(j)}" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 12" opacity=".9"/>`;
      }
      aim += `<rect x="${cx(this.aim) - S / 2 + 3}" y="${cy(this.aim) - D / 2 + 3}" width="${S - 6}" height="${D - 6}" rx="12" fill="none" stroke="${col}" stroke-width="4"/>`;
    }
    // marks from a hint, or around a house the player pressed
    let note = '';
    const box = (j, col, cls = '') => `<rect class="${cls}" x="${SX + (j % 8) * S + 4}" y="${SY + (7 - (j >> 3)) * D + 4}" width="${S - 8}" height="${D - 8}" rx="12" fill="none" stroke="${col}" stroke-width="5"/>`;
    if (this.mark?.hint != null) note += box(this.mark.hint, '#ffd36b', 'blink');
    if (this.mark?.wrong != null) note += box(this.mark.wrong, '#ff4d6d', 'blink');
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
    // buildings, back rank first so that the nearer ones stand in front
    let world = ''; this.walkers = 0;
    for (let rank = 7; rank >= 0; rank--) for (let f = 0; f < 8; f++) {
      const i = f + 8 * rank, th = things.get(i), ghost = th ? null : (i === this.aim && this.sel && this.kit[this.sel] && !this.done ? this.sel : null);
      if (!th && !ghost) continue;
      const x = SX + f * S + S / 2, y = SY + (7 - rank) * D + D - 9;
      if (ghost) { world += `<g class="ghost" transform="translate(${x} ${y}) scale(${ZOOM})" opacity=".55">${ART[ghost](dark)}</g>`; continue; }
      const kind = th.kind, cls = 'thing' + (th.placed ? ' placed' : '') + (i === this.fresh ? ' pop' : '') + (kind === 'house' ? (th.happy ? ' happy' : ' sad') + (th.happy && !was.has(i) && this.fresh != null ? ' joy' : '') : '');
      const v = (f * 3 + rank * 5) % 4 < 2 ? 0 : 1, top = kind === 'house' ? houseTop(th.lvl, v) : -104;
      let art = kind === 'house' ? ART.house(dark || th.happy, th.lvl, {night: dark, happy: th.happy, v}) : ART[kind](dark);
      if (kind === 'house' && th.lvl < 4) art += th.happy ? `<g class="heart" transform="translate(22 ${top + 6})"><path d="M0 6C-8 0 -9 -6 -5 -9C-2 -11 0 -9 0 -7C0 -9 2 -11 5 -9C9 -6 8 0 0 6z" fill="#ff3d8b" stroke="#fff" stroke-width="1.6"/></g>` : this.bubble(i, sv, top + 2);
      // the town's residents: two at most at each happy house's door
      if (this.town && kind === 'house' && th.happy && this.walkers < this.residents) for (const dx of [-30, 30]) if (this.walkers < this.residents) art += `<g transform="translate(${dx} 6)">${ART.resident(dark, this.walkers++)}</g>`;
      // (the outer group places the drawing; the inner one is free for the little animations)
      world += `<g transform="translate(${x} ${y}) scale(${ZOOM})"><g class="${cls}">${art}</g></g>`;
    }
    this.fresh = null;
    // (the shared paints are on the page once; a page without them, as in tests of this part alone, gets its own)
    this.svg.classList.toggle('won', this.done);
    this.svg.innerHTML = (document.getElementById('cPave') ? '' : DEFS) +
      `<g>${promenade(SX, SY, dark)}${holiday(SX, SY, dark, +document.documentElement.dataset.hanukkahNight || 0)}${boardFrame(SX, SY, dark)}${boardSquares(SX, SY, dark)}${aim}${note}${marks}${wave}${world}</g>` + (this.done && !this.confettiShown ? this.confetti() : '');
    if (this.done) this.confettiShown = true;
    this.paintKit();
  }
  // what a house that is not yet happy is waiting for: the pieces of the buildings it needs, or a question mark
  bubble(i, sv, top = -104) {
    const need = this.town ? null : this.level.needs?.[i], have = sv.got.get(i);
    const want = need?.length ? need.filter(n => !have.has(n)) : [];
    const w = Math.max(30, 8 + want.length * 24);
    let s = `<g class="bubble" transform="translate(16 ${top})"><rect x="${-w / 2}" y="-15" width="${w}" height="30" rx="15" fill="#fff" stroke="#3b2d55" stroke-opacity=".25"/><path d="M-6 14l-6 9 12 -9z" fill="#fff"/>`;
    if (!want.length) s += `<text y="7" text-anchor="middle" font-size="22" font-weight="800" fill="#9b6bff">?</text>`;
    else want.forEach((n, k) => { const x = -w / 2 + 6 + k * 24; s += `<svg x="${x}" y="-11" width="22" height="22" viewBox="0 0 1000 1000"><use href="#pc-${KINDS[n].piece}"/></svg>`; });
    return s + '</g>';
  }
  confetti() {
    if (reduced()) return '';
    const cols = ['#ff3d8b', '#ffd36b', '#2ab3c8', '#9b6bff', '#58b96f'];
    let s = '<g class="confetti">';
    for (let k = 0; k < 46; k++) s += `<rect x="${40 + (k * 97) % (W - 80)}" y="${-20 - (k * 37) % 120}" width="10" height="16" rx="2" fill="${cols[k % 5]}" style="animation-delay:${(k % 9) * .09}s;--dx:${((k * 53) % 120) - 60}px"/>`;
    return s + '</g>';
  }
  paintKit() {
    const kinds = this.town ? Object.keys(this.all).filter(k => this.all[k] > 0) : Object.keys(this.level.kit);
    this.bar.replaceChildren(...kinds.map(kind => {
      const b = h('button', {type: 'button', class: 'city-tool' + (kind === this.sel ? ' on' : '') + (!this.town && this.k === 0 && !this.placed.length && !this.done ? ' nudge' : ''), 'aria-pressed': String(kind === this.sel), disabled: !this.kit[kind] || this.done, onclick: () => this.pick(kind)});
      b.innerHTML = kind === 'lighthouse' ? `<svg viewBox="-50 -150 100 156" aria-hidden="true">${ART.lighthouse(false)}</svg>` : mini(kind);
      b.append(h('span', {class: 'city-tool-name', text: t('cityB_' + kind)}), h('span', {class: 'city-tool-n', text: '×' + this.kit[kind]}));
      return b;
    }));
    if (this.town) {
      const k = Math.max(0, LEVELS.findIndex((l, x) => isOpen(x) && !cityStore.get().stars[l.id]));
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
  // pressing and aiming on the board: the building follows the finger and is put down where it is let go;
  // with a mouse the preview follows the pointer and a click puts the building down
  bind() {
    const svg = this.svg;
    const at = e => { const m = svg.getScreenCTM(); if (!m) return null; const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); const f = Math.floor((p.x - SX) / S), row = Math.floor((p.y - SY) / D); return f >= 0 && f < 8 && row >= 0 && row < 8 ? f + 8 * (7 - row) : null; };
    let down = false;
    svg.onpointerdown = e => { if (e.button > 0) return; down = true; svg.setPointerCapture?.(e.pointerId); const i = at(e); const empty = i != null && !this.placed.some(p => p[0] === i) && (this.town || (!this.level.houses.includes(i) && this.level.blocks?.[i] == null)); if (empty) { this.aim = i; this.paint(); } };
    svg.onpointermove = e => { const i = at(e); if ((down || e.pointerType === 'mouse') && i !== this.aim) { this.aim = i; this.paint(); } };
    svg.onpointerup = e => { if (!down) return; down = false; const i = at(e); this.aim = e.pointerType === 'mouse' ? i : null; this.press(i); };
    svg.onpointerleave = () => { if (!down && this.aim != null) { this.aim = null; this.paint(); } };
    svg.onpointercancel = () => { down = false; this.aim = null; this.paint(); };
  }
  // ---------- the list of levels ----------
  menu() {
    const st = cityStore.get().stars;
    const town = h('button', {type: 'button', class: 'city-town-btn' + (this.town ? ' current' : ''), onclick: () => this.startTown()}, h('span', {class: 'city-ch-pic'}), h('span', {}, h('strong', {text: t('cityTown')}), h('small', {text: t('cityTownLead')})));
    town.firstChild.innerHTML = mini('house', 4);
    const dd = cityStore.get().day, built = dd.date === today(), run = built || dd.date === addDays(today(), -1) ? dd.run || 0 : 0;
    const dayBtn = h('button', {type: 'button', class: 'city-town-btn city-day-btn' + (this.day ? ' current' : '') + (built ? ' done' : ''), onclick: () => this.start('day')}, h('span', {class: 'city-ch-pic'}),
      h('span', {}, h('strong', {text: t('cityDay')}), h('small', {text: built ? '★'.repeat(dd.stars || 1) + '☆'.repeat(3 - (dd.stars || 1)) + ' ' + t('cityDayBuilt') : t('cityDayLead')}), run > 1 ? h('small', {class: 'city-day-run', text: t('cityDayRun', {n: run})}) : ''));
    dayBtn.firstChild.innerHTML = mini('stadium');
    return h('section', {class: 'theme-train city-menu'}, h('h3', {text: t('cityTitle')}), h('p', {class: 'fine', text: t('cityLead')}), dayBtn, town,
      ...CHAPTERS.map(ch => h('div', {class: 'city-ch'},
        h('h4', {}, pic(ch), t('cityCh_' + ch), h('small', {text: ' ' + t('cityChPiece_' + ch)})),
        h('div', {class: 'city-levels'}, ...LEVELS.map((l, k) => [l, k]).filter(([l]) => l.ch === ch).map(([l, k]) => {
          const n = LEVELS.filter(x => x.ch === ch).indexOf(l) + 1, open = isOpen(k), s = st[l.id] || 0;
          return h('button', {type: 'button', class: 'city-lv' + (k === this.k ? ' current' : '') + (s ? ' done' : ''), disabled: !open, title: open ? '' : t('cityLocked'), onclick: () => this.start(k)},
            h('strong', {text: String(n)}), h('small', {text: open ? '★'.repeat(s) + '☆'.repeat(3 - s) : '🔒'}));
        })))));
  }
}
return {CityController};
};
