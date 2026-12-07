// Part of the game loaded on demand: «Город на доске» (City on the Board). A town by the sea is built on a chessboard,
// and every building serves the squares its chess piece would attack: the café like a king, the tram like a rook, the
// library like a bishop, the skate park like a knight, the stadium like a queen. Each level asks to place a few
// buildings so that every house is happy. It imports nothing from the page: what is shared comes in through X.
import {ART, DEFS, S, D, ZOOM, KINDS, boardSquares, boardFrame, promenade} from '../city-art.js';
import {survey, serves, solve, sqName} from '../city-rules.js';
import {LEVELS, CHAPTERS} from '../city-levels.js';
export default X => {
const {$, app, banner, h, head, ic, lang, panel, setMode, sound, t} = X;
const SX = 40, SY = 132, W = SX + 8 * S + 18, H = SY + 8 * D + 40;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// progress: stars per level (3 without a hint, 2 with one, 1 with more), kept with the rest of the game's progress
const cityStore = {
  get() { try { const d = JSON.parse(localStorage.getItem('simba-city') || '{}'); return {stars: d.stars && typeof d.stars === 'object' ? d.stars : {}, last: typeof d.last === 'string' ? d.last : ''}; } catch { return {stars: {}, last: ''}; } },
  save(d) { try { localStorage.setItem('simba-city', JSON.stringify(d)); } catch {} },
  star(id, n) { const d = this.get(); d.stars[id] = Math.max(d.stars[id] || 0, n); d.last = id; this.save(d); }
};
// a level opens when the one before it has been done (the first one is always open)
const isOpen = k => k === 0 || !!cityStore.get().stars[LEVELS[k - 1].id];
const night = () => document.documentElement.dataset.theme === 'night';
// a small picture of a building for the buttons
const mini = (kind, lvl) => `<svg viewBox="-50 -112 100 118" aria-hidden="true">${ART[kind](false, lvl)}</svg>`;
const pic = ch => { const s = h('span', {class: 'city-ch-pic'}); s.innerHTML = mini(ch === 'mix' ? 'house' : ch, ch === 'mix' ? 3 : undefined); return s; };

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
    this.start(isOpen(k) ? k : 0);
  }
  destroy() { this.stage?.remove(); this.token = (this.token || 0) + 1; }
  hash() { return '#city-' + this.level.id; }
  start(k) {
    this.k = k; this.level = LEVELS[k]; this.placed = []; this.hints = 0; this.done = false; this.mark = null; this.aim = null; this.confettiShown = false;
    this.kit = {...this.level.kit};
    this.sel = Object.keys(this.kit)[0];
    history.replaceState(null, '', this.hash());
    const ch = this.level.ch, inCh = LEVELS.filter(l => l.ch === ch), n = inCh.indexOf(this.level) + 1;
    head.replaceChildren(
      h('p', {class: 'kicker', text: t('cityKicker', {ch: t('cityCh_' + ch), n, m: inCh.length})}),
      h('h2', {class: 'question', text: t(this.level.needs ? 'cityTaskNeeds' : 'cityTask')}),
      this.count = h('p', {class: 'meta city-count', role: 'status'}));
    this.say = h('p', {class: 'theme-what city-rule'});
    this.bar = h('div', {class: 'city-kit', role: 'toolbar', 'aria-label': t('cityKit')});
    this.actions = h('div', {class: 'puzzle-actions'});
    $('#board-controls').replaceChildren(this.bar, this.actions);
    panel.replaceChildren(this.say, this.menu());
    this.ruleFor(this.sel);
    this.paint();
  }
  // ---------- what the player does ----------
  pick(kind) { if (this.done || !this.kit[kind]) return; this.sel = kind; this.ruleFor(kind); this.paint(); }
  ruleFor(kind) { this.say.replaceChildren(h('strong', {text: t('cityB_' + kind) + '. '}), t('cityRule_' + kind)); }
  // a press on square i: lift a building that stands there, or put the chosen one there
  press(i) {
    if (this.done || i == null) return;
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
    cityStore.star(this.level.id, stars);
    sound.play('win');
    setTimeout(() => banner(t('cityDone'), '★'.repeat(stars) + '☆'.repeat(3 - stars), 'passed'), 450);
    this.paint();
    panel.replaceChildren(this.say, this.menu());
    this.say.replaceChildren(h('strong', {text: t('cityDone') + ' '}), t('cityWhy'));
  }
  // ---------- the picture ----------
  paint() {
    const lv = this.level, sv = survey(lv, this.placed), dark = night();
    const happy = [...sv.happy.values()].filter(Boolean).length;
    this.count.textContent = t('cityHappy', {n: happy, m: lv.houses.length});
    const things = new Map();
    for (const hs of lv.houses) things.set(hs, {kind: 'house', happy: sv.happy.get(hs)});
    for (const [i, kind] of Object.entries(lv.blocks || {})) things.set(+i, {kind});
    for (const [i, kind] of this.placed) things.set(i, {kind, placed: true});
    // the served squares of each building: a small dot of its colour (several buildings share a square side by side)
    let marks = '';
    const dots = new Map();
    for (const [i, kind] of this.placed) for (const j of sv.reach.get(i) || []) { const list = dots.get(j) || []; list.push(KINDS[kind].colour); dots.set(j, list); }
    for (const [j, cols] of dots) {
      const x = SX + (j % 8) * S + S / 2, y = SY + (7 - (j >> 3)) * D + D / 2;
      cols.forEach((c, n) => { marks += `<circle cx="${x + (n - (cols.length - 1) / 2) * 14}" cy="${y + 14}" r="5.5" fill="${c}" stroke="#fff" stroke-width="1.6"/>`; });
    }
    // the preview while aiming: the squares the chosen building would serve, and its lines
    let aim = '';
    if (this.aim != null && !this.done && this.sel && this.kit[this.sel] && !things.has(this.aim)) {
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
    if (this.mark?.house != null) { const got = sv.got.get(this.mark.house); for (const [i, kind] of this.placed) if ((sv.reach.get(i) || []).includes(this.mark.house)) note += box(i, KINDS[kind].colour); }
    // buildings, back rank first so that the nearer ones stand in front
    let world = '';
    for (let rank = 7; rank >= 0; rank--) for (let f = 0; f < 8; f++) {
      const i = f + 8 * rank, th = things.get(i), ghost = th ? null : (i === this.aim && this.sel && this.kit[this.sel] && !this.done ? this.sel : null);
      if (!th && !ghost) continue;
      const x = SX + f * S + S / 2, y = SY + (7 - rank) * D + D - 9;
      if (ghost) { world += `<g class="ghost" transform="translate(${x} ${y}) scale(${ZOOM})" opacity=".55">${ART[ghost](dark)}</g>`; continue; }
      const kind = th.kind, cls = 'thing' + (th.placed ? ' placed' : '') + (i === this.fresh ? ' pop' : '') + (kind === 'house' ? (th.happy ? ' happy' : ' sad') : '');
      let art = kind === 'house' ? ART.house(dark || th.happy, th.happy ? 2 : 1) : ART[kind](dark);
      if (kind === 'house') art += th.happy ? `<g class="heart" transform="translate(22 -96)"><path d="M0 6C-8 0 -9 -6 -5 -9C-2 -11 0 -9 0 -7C0 -9 2 -11 5 -9C9 -6 8 0 0 6z" fill="#ff3d8b" stroke="#fff" stroke-width="1.6"/></g>` : this.bubble(i, sv);
      // (the outer group places the drawing; the inner one is free for the little animations)
      world += `<g transform="translate(${x} ${y}) scale(${ZOOM})"><g class="${cls}">${art}</g></g>`;
    }
    this.fresh = null;
    // (the shared paints are on the page once; a page without them, as in tests of this part alone, gets its own)
    this.svg.classList.toggle('won', this.done);
    this.svg.innerHTML = (document.getElementById('cPave') ? '' : DEFS) +
      `<g>${promenade(SX, SY, dark)}${boardFrame(SX, SY, dark)}${boardSquares(SX, SY, dark)}${aim}${note}${marks}${world}</g>` + (this.done && !this.confettiShown ? this.confetti() : '');
    if (this.done) this.confettiShown = true;
    this.paintKit();
  }
  // what a house that is not yet happy is waiting for: the pieces of the buildings it needs, or a question mark
  bubble(i, sv) {
    const need = this.level.needs?.[i], have = sv.got.get(i);
    const want = need?.length ? need.filter(n => !have.has(n)) : [];
    const w = Math.max(30, 8 + want.length * 24);
    let s = `<g class="bubble" transform="translate(16 -104)"><rect x="${-w / 2}" y="-15" width="${w}" height="30" rx="15" fill="#fff" stroke="#3b2d55" stroke-opacity=".25"/><path d="M-6 14l-6 9 12 -9z" fill="#fff"/>`;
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
    this.bar.replaceChildren(...Object.keys(this.level.kit).map(kind => {
      const b = h('button', {type: 'button', class: 'city-tool' + (kind === this.sel ? ' on' : ''), 'aria-pressed': String(kind === this.sel), disabled: !this.kit[kind] || this.done, onclick: () => this.pick(kind)});
      b.innerHTML = mini(kind);
      b.append(h('span', {class: 'city-tool-name', text: t('cityB_' + kind)}), h('span', {class: 'city-tool-n', text: '×' + this.kit[kind]}));
      return b;
    }));
    const next = LEVELS[this.k + 1];
    this.actions.replaceChildren(...[
      !this.done ? h('button', {type: 'button', class: 'ctl', onclick: () => this.hint()}, ic('hint'), t('hint')) : null,
      h('button', {type: 'button', class: 'ctl', onclick: () => this.start(this.k)}, ic('retry'), t('cityAgain')),
      this.done && next ? h('button', {type: 'button', class: 'ctl strong', onclick: () => this.start(this.k + 1)}, t('cityNext'), ic('next')) : null].filter(Boolean));
  }
  // pressing and aiming on the board: the building follows the finger and is put down where it is let go;
  // with a mouse the preview follows the pointer and a click puts the building down
  bind() {
    const svg = this.svg;
    const at = e => { const m = svg.getScreenCTM(); if (!m) return null; const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); const f = Math.floor((p.x - SX) / S), row = Math.floor((p.y - SY) / D); return f >= 0 && f < 8 && row >= 0 && row < 8 ? f + 8 * (7 - row) : null; };
    let down = false;
    svg.onpointerdown = e => { if (e.button > 0) return; down = true; svg.setPointerCapture?.(e.pointerId); const i = at(e); const empty = i != null && !this.placed.some(p => p[0] === i) && !this.level.houses.includes(i) && this.level.blocks?.[i] == null; if (empty) { this.aim = i; this.paint(); } };
    svg.onpointermove = e => { const i = at(e); if ((down || e.pointerType === 'mouse') && i !== this.aim) { this.aim = i; this.paint(); } };
    svg.onpointerup = e => { if (!down) return; down = false; const i = at(e); this.aim = e.pointerType === 'mouse' ? i : null; this.press(i); };
    svg.onpointerleave = () => { if (!down && this.aim != null) { this.aim = null; this.paint(); } };
    svg.onpointercancel = () => { down = false; this.aim = null; this.paint(); };
  }
  // ---------- the list of levels ----------
  menu() {
    const st = cityStore.get().stars;
    return h('section', {class: 'theme-train city-menu'}, h('h3', {text: t('cityTitle')}), h('p', {class: 'fine', text: t('cityLead')}),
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
