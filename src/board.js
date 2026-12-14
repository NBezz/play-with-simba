// An accessible chessboard: the squares are buttons (for taps, keyboard and screen readers),
// the pieces live on a layer above them so they can glide, jump, capture and be dragged.
import {T, pick, PIECE_NAMES, RU_COLOUR, FR_COLOUR, HE_COLOUR, COLOUR_NAMES} from './content.js';
import {installPieces, pieceSVG} from './pieces.js';
import {sound} from './sound.js';
import {bindPhoneDrag, renderPhoneBoard, waitPhoneAnimation} from './feat/frame191.js';
import {ownCheck} from './feat/check192.js';
import {phoneMove} from './feat/motion188.js';

const FILES = 'abcdefgh';
const reduced = () => (typeof __SIMBA_NATIVE__ !== 'undefined' && __SIMBA_NATIVE__ && (document.hidden || !!document.documentElement.dataset.lite)) || matchMedia('(prefers-reduced-motion: reduce)').matches;
const inArcadeRun = root => !!root?.closest?.('[data-arcade="run"]');

export function pieceLabel(piece, lang) {
  if (!piece) return pick(T.empty, lang);
  const name = pick(PIECE_NAMES[piece.type], lang);
  const colour = lang === 'ru' ? RU_COLOUR[piece.color][piece.type]
    : lang === 'fr' ? FR_COLOUR[piece.color][piece.type]
    : lang === 'he' ? HE_COLOUR[piece.color][piece.type]
    : pick(COLOUR_NAMES[piece.color], lang);
  return lang === 'en' || lang === 'ru' ? colour + ' ' + name : name + ' ' + colour;
}

// Static diagram for story cards.
export function miniBoard(fen, {flipped = false, label = ''} = {}) {
  installPieces();
  const el = document.createElement('div');
  el.className = 'mini-board';
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', label);
  el.dir = 'ltr';
  const cells = [];
  fen.split(' ')[0].split('/').forEach((row, r) => {
    let f = 0;
    for (const c of row) {
      if (/\d/.test(c)) for (let i = 0; i < +c; i++) cells.push({r, f: f++, p: null});
      else cells.push({r, f: f++, p: (c === c.toUpperCase() ? 'w' : 'b') + c.toLowerCase()});
    }
  });
  for (const {r, f, p} of flipped ? cells.reverse() : cells) {
    const sq = document.createElement('span');
    sq.className = 'sq' + ((r + f) % 2 ? ' dark' : '');
    if (p) sq.innerHTML = pieceSVG(p);
    el.append(sq);
  }
  return el;
}

export class Board {
  constructor(root, {lang, onMove, onSelectBlocked, silent = false, demo = false}) {
    installPieces();
    this.root = root; this.lang = lang; this.onMove = onMove; this.onSelectBlocked = onSelectBlocked; this.silent = silent; this.demo = demo;
    this.orientation = 'w'; this.chess = null; this.interactive = false; this.mover = 'w';
    this.selected = null; this.targets = []; this.last = null; this.marks = new Map(); this.alerts = new Map();
    this.focusSquare = 'e2';
    this.els = new Map();          // square -> piece element on the layer
    this.running = new Set();       // animations in progress
    this.first = true;
    root.classList.add('board');
    root.dir = 'ltr';
    root.setAttribute('role', 'grid');
    root.setAttribute('aria-label', pick(T.boardLabel, lang));
    if (demo) { root.removeAttribute('role'); root.setAttribute('aria-hidden', 'true'); root.inert = true; }
    this.cells = new Map();
    for (let i = 0; i < 8; i++) {
      const row = document.createElement('div');
      row.setAttribute('role', 'row');
      row.className = 'board-row';
      for (let j = 0; j < 8; j++) {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.setAttribute('role', 'gridcell');
        cell.className = 'square';
        cell.tabIndex = -1;
        cell.innerHTML = '<small class="coord rank" aria-hidden="true"></small><small class="coord file" aria-hidden="true"></small><i class="sq-alert" aria-hidden="true"></i>';
        row.append(cell);
      }
      root.append(row);
    }
    this.layer = document.createElement('div');
    this.layer.className = 'piece-layer';
    this.layer.setAttribute('aria-hidden', 'true');
    root.append(this.layer);
    this.arrows = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.arrows.setAttribute('class', 'arrow-layer');
    this.arrows.setAttribute('viewBox', '0 0 800 800');
    this.arrows.setAttribute('aria-hidden', 'true');
    this.arrows.innerHTML = '<defs><linearGradient id="arrow-grad" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffd27a"/><stop offset="1" stop-color="#ff3d8b"/></linearGradient><filter id="arrow-glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';
    root.append(this.arrows);
    this.fx = document.createElement('div');
    this.fx.className = 'fx-layer';
    this.fx.setAttribute('aria-hidden', 'true');
    root.append(this.fx);
    this.promo = document.createElement('div');
    this.promo.className = 'promo';
    this.promo.hidden = true;
    if (!demo) root.parentElement.append(this.promo);
    // a press is matched to its square by the square under it, or, when the browser hands the press to the board's
    // frame instead (a tilted board in Safari, where the frame and the squares lie in one plane), by position
    root.parentElement.addEventListener('click', e => {
      if (this.suppressClick) { this.suppressClick = false; return; }
      const cell = this.cellOf(e);
      if (cell) { this.ripple(cell.dataset.square); this.activate(cell.dataset.square); }
    });
    root.addEventListener('keydown', e => this.key(e));
    // the square's name follows the mouse, so newcomers learn the chess addresses (mouse only)
    if (!demo) {
      const tag = document.createElement('div'); tag.className = 'sq-name'; tag.setAttribute('aria-hidden', 'true');
      root.parentElement.append(tag);
      root.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse') return;
        const cell = e.target.closest('.square');
        if (!cell) { tag.classList.remove('on'); return; }
        const host = root.parentElement.getBoundingClientRect();
        tag.textContent = cell.dataset.square;
        this.threats(cell.dataset.square);
        tag.style.left = (e.clientX - host.left + 14) + 'px'; tag.style.top = (e.clientY - host.top + 16) + 'px';
        tag.classList.add('on');
      });
      root.addEventListener('pointerleave', () => { tag.classList.remove('on'); this.threats(null); });
    }
    // a piece you can move lifts a little under the mouse
    root.addEventListener('pointerover', e => {
      if (e.pointerType !== 'mouse') return;
      const sq = e.target.closest?.('.square')?.dataset.square;
      this.layer.querySelector('.pc.hover')?.classList.remove('hover');
      const p = sq && this.chess?.get(sq);
      if (p && this.interactive && p.color === this.mover && this.chess.turn() === this.mover) this.els.get(sq)?.classList.add('hover');
    });
    root.addEventListener('pointerleave', () => this.layer.querySelector('.pc.hover')?.classList.remove('hover'));
    root.parentElement.addEventListener('pointerdown', e => this.dragStart(e));
    this.layout();
  }

  // the square a pointer event belongs to (see the click handler)
  cellOf(e) {
    const hit = e.target.closest?.('.square');
    if (hit) return hit.closest('.board') === this.root ? hit : null;
    // only a press on the frame itself or on the board's own layers, never on something drawn over the board
    const host = this.root.parentElement;
    if (this.demo || !(e.target === host || e.target === this.root || e.target.closest?.('.board-row, .piece-layer, .fx-layer'))) return null;
    if (!e.clientX && !e.clientY) return null;
    let best = null, bestD = Infinity;
    for (const cell of this.cells.values()) {
      const r = cell.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) continue;
      const d = Math.hypot(e.clientX - (r.left + r.right) / 2, e.clientY - (r.top + r.bottom) / 2);
      if (d < bestD) { bestD = d; best = cell; }
    }
    return best;
  }

  // ----- geometry -----
  xy(sq) {
    const f = FILES.indexOf(sq[0]), r = +sq[1];
    return this.orientation === 'w' ? [f, 8 - r] : [7 - f, r - 1];
  }
  tf(sq, lift = 0, scale = 1) {
    const [x, y] = this.xy(sq);
    return `translate(${x * 100}%, ${y * 100 - lift}%) scale(${scale})`;
  }
  layout() {
    const cells = this.root.querySelectorAll('.square');
    let k = 0;
    this.cells.clear();
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      const rank = this.orientation === 'w' ? 8 - i : i + 1;
      const file = this.orientation === 'w' ? FILES[j] : FILES[7 - j];
      const cell = cells[k++];
      cell.dataset.square = file + rank;
      cell.classList.toggle('dark', (FILES.indexOf(file) + rank) % 2 === 1);
      cell.querySelector('.rank').textContent = j === 0 ? rank : '';
      cell.querySelector('.file').textContent = i === 7 ? file : '';
      this.cells.set(file + rank, cell);
    }
  }

  set({chess, orientation = this.orientation, interactive, mover, last} = {}) {
    if (typeof __SIMBA_NATIVE__ !== 'undefined' && __SIMBA_NATIVE__ && ((chess && chess !== this.chess) || orientation !== this.orientation || reduced())) { this.stopFlight?.(); this.check192?.clear(); this.companion193?.reset(); }
    if (typeof __SIMBA_NATIVE__ !== 'undefined' && __SIMBA_NATIVE__ && this.cancelDrag &&
        (interactive === false || (chess && chess !== this.chess) || orientation !== this.orientation ||
         (mover && mover !== this.mover) || this.chess.turn() !== this.mover)) this.cancelDrag();
    if (this.cue && ((chess && chess !== this.chess) || orientation !== this.orientation)) this.clearCue();
    // A promotion belongs to one live position. A lesson change, undo or timeout cancels it.
    if (!this.promo.hidden && (interactive === false || (chess && chess !== this.chess) ||
        this.chess.fen() !== this.promoFen)) this.closePromotion();
    if (chess && chess !== this.chess) { if (this.chess) this.reset = true; this.chess = chess; }
    if (orientation !== this.orientation) {
      const spin = !this.first && this.els.size && !reduced() && !this.silent && !inArcadeRun(this.root);
      this.orientation = orientation; this.layout();
      // the board turns round like a real one on the table
      if (spin) this.root.animate([{transform: 'rotate(180deg) scale(.86)'}, {transform: 'rotate(90deg) scale(.8)', offset: .45}, {transform: 'none'}], {duration: 620, easing: 'cubic-bezier(.4,0,.2,1)'});
    }
    if (interactive !== undefined) this.interactive = interactive;
    if (mover) this.mover = mover;
    if (last !== undefined) this.last = last;
    // a piece the player has already picked up stays picked up if it can still move (e.g. chosen during the opening march)
    const held = this.selected && this.interactive && !this.reset && this.chess.turn() === this.mover ? this.chess.get(this.selected) : null;
    if (held && held.color === this.mover) this.targets = this.chess.moves({square: this.selected, verbose: true});
    else { this.selected = null; this.targets = []; }
    return this.render();
  }
  // the threat map (src/alerts.js): square -> 'danger' | 'free'; null clears it
  setAlerts(map) {
    const next = map || new Map();
    if (next.size === this.alerts.size && [...next].every(([k, v]) => this.alerts.get(k) === v)) return;
    this.alerts = next; this.render();
  }
  mark(square, kind) { if (kind) this.marks.set(square, kind); else this.marks.delete(square); this.render(); }
  clearMarks() { this.marks.clear(); this.render(); }
  animate() { return this.render(); }   // kept for callers: renders and resolves when movement ends
  // waits for the moves on the board to end; never longer than the animations' own length, so a browser that
  // pauses animations (a hidden tab, a power-saving mode) cannot hold the game up
  settled() {
    if (typeof __SIMBA_NATIVE__ !== 'undefined' && __SIMBA_NATIVE__) return Promise.all([...this.running].map(waitPhoneAnimation));
    const wait = a => {
      let left = 2000;
      try { const t = a.effect.getComputedTiming(); left = Math.max(0, (t.endTime || 0) - (a.currentTime || 0)) + 250; } catch {}
      return Promise.race([a.finished.catch(() => {}), new Promise(r => setTimeout(r, Math.min(left, 3000)))]);
    };
    return Promise.all([...this.running].map(wait));
  }

  // ----- drawing -----
  render() {
    if (typeof __SIMBA_NATIVE__ !== 'undefined' && __SIMBA_NATIVE__) return renderPhoneBoard(this, pieceLabel);
    const board = this.chess.board();
    const inCheck = this.chess.inCheck();
    const turn = this.chess.turn();
    this.threatSq = null;
    const now = new Map();
    for (const [sq, cell] of this.cells) {
      const f = FILES.indexOf(sq[0]), r = 8 - +sq[1];
      const piece = board[r][f];
      if (piece) now.set(sq, piece.color + piece.type);
      const isLast = this.last && (this.last.from === sq || this.last.to === sq);
      const isTarget = this.targets.some(m => m.to === sq);
      cell.dataset.piece = piece ? piece.color + piece.type : '';
      cell.toggleAttribute('data-draggable', !!(this.interactive && turn === this.mover && piece?.color === this.mover));
      cell.toggleAttribute('data-last', !!isLast);
      cell.toggleAttribute('data-selected', this.selected === sq);
      cell.toggleAttribute('data-target', isTarget);
      cell.removeAttribute('data-threat');
      // target dots bloom outward from the chosen piece: nearer squares first
      if (isTarget && this.selected) { const sf = FILES.indexOf(this.selected[0]), sr = +this.selected[1]; cell.style.setProperty('--td', (Math.max(Math.abs(f - sf), Math.abs((8 - r) - sr)) * 28) + 'ms'); }
      cell.toggleAttribute('data-capture', isTarget && !!piece);
      cell.toggleAttribute('data-check', !!(inCheck && piece && piece.type === 'k' && piece.color === turn));
      cell.dataset.mark = this.marks.get(sq) || '';
      const alert = this.alerts.get(sq) || '';
      if ((cell.dataset.alert || '') !== alert) { if (alert) cell.dataset.alert = alert; else delete cell.dataset.alert; }
      cell.tabIndex = sq === this.focusSquare ? 0 : -1;
      const parts = [sq, pieceLabel(piece, this.lang)];
      if (this.selected === sq) parts.push(pick(T.selected, this.lang));
      if (isTarget) parts.push(pick(T.canGo, this.lang));
      if (isLast) parts.push(pick(T.lastMove, this.lang));
      if (alert) parts.push(pick(alert === 'danger' ? T.alertDanger : T.alertFree, this.lang));
      const label = parts.join(', ');
      if (cell.getAttribute('aria-label') !== label) cell.setAttribute('aria-label', label);
    }
    this.reconcile(now);
    for (const [sq, el] of this.els) el.classList.toggle('lifted', sq === this.selected);
    return this.settled();
  }

  makePiece(code, sq) {
    const el = document.createElement('div');
    el.className = 'pc';
    el.dataset.code = code;
    el.innerHTML = pieceSVG(code);
    el.style.transform = this.tf(sq);
    this.layer.append(el);
    return el;
  }
  run(el, frames, opts) {
    const a = el.animate(frames, {easing: 'cubic-bezier(.25,.8,.25,1)', fill: 'none', ...opts});
    this.running.add(a);
    a.finished.catch(() => {}).finally(() => this.running.delete(a));
    return a;
  }

  // Compare what is on the layer with the new position and animate the difference.
  reconcile(now) {
    if (typeof __SIMBA_NATIVE__ !== 'undefined' && __SIMBA_NATIVE__) this.check192?.clear();
    if (!this.chess?.isCheckmate()) for (const el of this.els.values()) if (el.classList.contains('toppled')) { el.classList.remove('toppled'); el.getAnimations().forEach(a => a.cancel()); }
    const animate = !this.first && !reduced() && !inArcadeRun(this.root);
    this.first = false;
    if (this.reset) {
      // A new game or position: clear the board, then set the pieces down rank by rank.
      this.reset = false;
      for (const el of this.els.values()) {
        if (!animate) { el.remove(); continue; }
        this.run(el, [{opacity: 1}, {opacity: 0, transform: el.style.transform + ' scale(.7)'}], {duration: 160}).finished.catch(() => {}).finally(() => el.remove());
      }
      this.els = new Map();
      for (const [sq, code] of now) {
        const el = this.makePiece(code, sq);
        this.els.set(sq, el);
        if (animate) {
          const [x, y] = this.xy(sq);
          el.style.opacity = '0';
          // (not tracked in this.running: the game does not wait for the march to finish)
          // each army marches in from its own side of the board, the middle files first, and lands with a small bounce
          const side = y >= 4 ? -1 : 1, back = (side < 0 ? y === 7 : y === 0) ? 1 : 0;
          el.animate([{transform: this.tf(sq, side * 420, .7) + ` rotate(${(x - 3.5) * 9}deg)`, opacity: 0}, {transform: this.tf(sq, side * 60, 1.12), opacity: 1, offset: .6}, {transform: this.tf(sq, -4, .96), opacity: 1, offset: .84}, {transform: this.tf(sq), opacity: 1}],
            {duration: 440, delay: 60 + Math.abs(x - 3.5) * 26 + back * 80, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards'}).finished.catch(() => {}).finally(() => { el.style.opacity = ''; });
        }
      }
      return;
    }
    const old = new Map(this.els);
    const next = new Map();
    // pieces that did not move
    for (const [sq, code] of now) {
      const el = old.get(sq);
      if (el && el.dataset.code === code) {
        next.set(sq, el); old.delete(sq); now.delete(sq);
        const want = this.tf(sq);
        if (el.style.transform !== want && !el.classList.contains('dragging')) { // board turned round
          const from = el.style.transform; el.style.transform = want;
          if (animate) this.run(el, [{transform: from}, {transform: want}], {duration: 520, easing: 'cubic-bezier(.6,0,.2,1)'});
        }
      }
    }
    const dist = (a, b) => Math.hypot(FILES.indexOf(a[0]) - FILES.indexOf(b[0]), a[1] - b[1]);
    const moves = [];
    // same piece somewhere else: it moved (nearest first)
    for (const [sq, code] of [...now]) {
      let best = null;
      for (const [osq, el] of old) if (el.dataset.code === code && (!best || dist(osq, sq) < dist(best[0], sq))) best = [osq, el];
      if (best) { moves.push({from: best[0], to: sq, el: best[1]}); old.delete(best[0]); now.delete(sq); next.set(sq, best[1]); }
    }
    // a pawn that vanished and a new piece of its colour on the last rank: promotion
    const promotions = [];
    for (const [sq, code] of [...now]) {
      if (code[1] === 'p' || !/[18]/.test(sq[1])) continue;
      let best = null;
      for (const [osq, el] of old) if (el.dataset.code === code[0] + 'p' && Math.abs(osq[1] - sq[1]) === 1 && (!best || dist(osq, sq) < dist(best[0], sq))) best = [osq, el];
      if (best) { promotions.push({from: best[0], to: sq, el: best[1], code}); old.delete(best[0]); now.delete(sq); }
    }
    const capturedAt = new Map([...old].map(([sq, el]) => [sq, el]));
    // Position matching stays identical. App motion owns only the resulting transitions.
    if (typeof __SIMBA_NATIVE__ !== 'undefined' && __SIMBA_NATIVE__ && !this.silent) return phoneMove(this, next, moves, promotions, capturedAt, now, animate, sound);
    // castling is staged: the king steps aside first, then the rook vaults over him
    const kingMove = moves.length === 2 ? moves.find(m => m.el.dataset.code[1] === 'k' && Math.abs(FILES.indexOf(m.from[0]) - FILES.indexOf(m.to[0])) === 2) : null;
    const rookWait = kingMove ? (kingMove.el.dragFrom ? 90 : this.duration(kingMove.from, kingMove.to) * .6) : 0;
    // moving pieces
    for (const m of moves) {
      m.el.style.transform = this.tf(m.to);
      if (!animate) continue;
      if (kingMove && m !== kingMove && !reduced()) { this.vault(m.el, m.from, m.to, rookWait, kingMove.to); continue; }
      if (m.el.dragFrom) { // dropped by hand: settle from the pointer position
        m.dragged = true;
        this.run(m.el, [{transform: m.el.dragFrom}, {transform: this.tf(m.to)}], {duration: 140});
        delete m.el.dragFrom; continue;
      }
      this.glide(m.el, m.from, m.to);
    }
    for (const p of promotions) {
      const pawn = p.el;
      const fresh = this.makePiece(p.code, p.to);
      next.set(p.to, fresh);
      if (!animate) { pawn.remove(); continue; }
      pawn.style.transform = this.tf(p.to);
      const g = this.glide(pawn, p.from, p.to);
      fresh.style.opacity = '0';
      g.finished.catch(() => {}).finally(() => {
        pawn.remove();
        fresh.style.opacity = '';
        if (this.els.get(p.to) !== fresh || inArcadeRun(this.root) || reduced()) return;
        this.run(fresh, [{transform: this.tf(p.to, 0, .3), filter: 'brightness(3)'}, {transform: this.tf(p.to, 18, 1.25), filter: 'brightness(1.8)', offset: .55}, {transform: this.tf(p.to), filter: 'brightness(1)'}], {duration: 520});
        this.burst(p.to, 'promo');
        this.beam(p.to);
      });
    }
    // pieces that left the board: captured
    for (const [sq, el] of capturedAt) {
      if (!animate) { el.remove(); continue; }
      const mover = moves.find(m => m.to === sq || (m.el.dataset.code[1] === 'p' && m.to[0] === sq[0] && Math.abs(m.to[1] - sq[1]) === 1))
        || promotions.find(p => p.to === sq);
      const delay = mover ? this.duration(mover.from, mover.to) * .72 : 0;
      el.style.zIndex = '0';
      // en passant: the captured pawn is not on the landing square, so a spark jumps across to it
      if (mover && mover.to !== sq && mover.el?.dataset.code[1] === 'p' && !reduced() && !this.silent) setTimeout(() => this.zap(mover.to, sq), delay);
      if (mover) setTimeout(() => { this.burst(sq, 'capture'); this.onCapture?.(this.cells.get(sq).getBoundingClientRect(), el.dataset.code); }, delay + 60);
      if (reduced()) { const a = this.run(el, [{opacity: 1}, {opacity: 0}], {duration: 200, delay}); a.finished.catch(() => {}).finally(() => el.remove()); continue; }
      // the captured piece flashes and splits in two along a slanted cut
      const flash = this.run(el, [{transform: this.tf(sq)}, {transform: this.tf(sq, 4, 1.12)}], {duration: 110, delay, fill: 'forwards'});
      flash.finished.catch(() => {}).finally(() => {
        const halves = [['polygon(0 0,100% 0,100% 38%,0 62%)', -1], ['polygon(0 62%,100% 38%,100% 100%,0 100%)', 1]].map(([clip, dir]) => {
          const h = el.cloneNode(true);
          h.classList.add('shard'); h.style.clipPath = clip; h.style.transform = this.tf(sq, 4, 1.12);
          this.layer.append(h);
          const a = this.run(h, [
            {transform: this.tf(sq, 4, 1.12), opacity: 1},
            {transform: this.tf(sq, dir < 0 ? 26 : -8, 1) + ` translate(${dir * 26}%, ${dir * 18}%) rotate(${dir * 28}deg)`, opacity: .9, offset: .45},
            {transform: this.tf(sq, dir < 0 ? 10 : -30, .8) + ` translate(${dir * 62}%, ${dir * 34}%) rotate(${dir * 70}deg)`, opacity: 0}
          ], {duration: 560, easing: 'cubic-bezier(.2,.6,.4,1)'});
          a.finished.catch(() => {}).finally(() => h.remove());
          return h;
        });
        el.remove();
      });
    }
    // new pieces with no origin (start of a game, a piece back after take-back)
    for (const [sq, code] of now) {
      const el = this.makePiece(code, sq);
      next.set(sq, el);
      if (animate) this.run(el, [{transform: this.tf(sq, 10, .6), opacity: 0}, {transform: this.tf(sq), opacity: 1}], {duration: 300, delay: 120});
    }
    this.els = next;
    if (animate && !this.silent && (moves.length || promotions.length)) {
      const main = promotions[0] || moves.find(m => m.el.dataset.code[1] === 'k') || moves[0];
      const land = (main.dragged ? 140 : this.duration(main.from, main.to)) * .86;
      const captured = capturedAt.size > 0;
      const castle = moves.length === 2 && moves.some(m => m.el.dataset.code[1] === 'k');
      const check = this.chess.inCheck();
      setTimeout(() => {
        sound.play(promotions.length ? 'promote' : captured ? 'capture' : castle ? 'castle' : 'move');
        if (captured || check) this.sweep();
        if (check) setTimeout(() => sound.play('check'), 120);
        if (check) this.checkFx();
        if (castle && !reduced()) { const k = moves.find(m => m.el.dataset.code[1] === 'k'), r = moves.find(m => m.el.dataset.code[1] === 'r'); this.burst(k.to, 'castle'); if (r) this.burst(r.to, 'castle'); }
        if (captured && !reduced()) this.root.parentElement.animate([{transform: 'translate(0,0)'}, {transform: 'translate(-3px,2px)'}, {transform: 'translate(3px,-2px)'}, {transform: 'translate(-2px,1px)'}, {transform: 'translate(0,0)'}], {duration: 220, composite: 'add'});
      }, land);
    }
  }
  // Draw a glowing arrow from one square to another (used to show a grandmaster's move).
  arrow(from, to, {draw = true, keep = false, colour = null, faint = false} = {}) {
    if (!keep) this.clearArrows();
    const c = sq => { const [x, y] = this.xy(sq); return [x * 100 + 50, y * 100 + 50]; };
    const [x1, y1] = c(from), [x2, y2] = c(to);
    const knight = Math.abs(x2 - x1) && Math.abs(y2 - y1) && Math.abs(x2 - x1) !== Math.abs(y2 - y1) && Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)) === 200;
    const ang = Math.atan2(y2 - y1, x2 - x1), back = 34;
    const ex = x2 - Math.cos(ang) * back, ey = y2 - Math.sin(ang) * back;
    // knights get an L-shaped arrow
    const mid = knight ? (Math.abs(x2 - x1) > Math.abs(y2 - y1) ? [x2, y1] : [x1, y2]) : null;
    const d = mid ? `M${x1} ${y1} L${mid[0]} ${mid[1]} L${mid[0] === x2 ? x2 : ex} ${mid[0] === x2 ? ey : y2}` : `M${x1} ${y1} L${ex} ${ey}`;
    const last = mid ? Math.atan2(y2 - mid[1], x2 - mid[0]) : ang;
    const tip = [[x2, y2], [x2 - Math.cos(last - .5) * 48, y2 - Math.sin(last - .5) * 48], [x2 - Math.cos(last + .5) * 48, y2 - Math.sin(last + .5) * 48]];
    const ns = 'http://www.w3.org/2000/svg';
    const g = document.createElementNS(ns, 'g');
    if (faint) g.setAttribute('class', 'faint');
    g.dataset.move = from + to;
    const glow = colour || '#ff3d8b';
    g.innerHTML = `<path d="${d}" fill="none" stroke="${glow}" stroke-width="44" stroke-linecap="round" stroke-linejoin="round" opacity=".22"/><path class="arrow-line" d="${d}" fill="none" stroke="${colour || 'url(#arrow-grad)'}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/><polygon class="arrow-tip" points="${tip.map(p => p.join(',')).join(' ')}" fill="${glow}" opacity=".95"/>`;
    this.arrows.append(g);
    const line = g.querySelector('.arrow-line');
    if (draw && !reduced()) {
      const len = line.getTotalLength();
      line.style.strokeDasharray = len; line.animate([{strokeDashoffset: len}, {strokeDashoffset: 0}], {duration: 520, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'backwards'});
      g.querySelector('.arrow-tip').animate([{opacity: 0}, {opacity: 0, offset: .8}, {opacity: .95}], {duration: 620});
    }
  }
  // hovering one of the opponent's pieces shows, faintly, the squares it attacks
  threats(sq) {
    if (sq === this.threatSq) return;
    this.threatSq = sq;
    for (const c of this.root.querySelectorAll('[data-threat]')) c.removeAttribute('data-threat');
    if (!sq || !this.chess || !this.interactive || !this.mover) return;
    const p = this.chess.get(sq);
    if (!p || p.color === this.mover) return;
    const ChessCtor = this.chess.constructor;
    const parts = this.chess.fen().split(' '); parts[1] = p.color; parts[3] = '-';
    let moves = [];
    try { moves = new ChessCtor(parts.join(' ')).moves({square: sq, verbose: true}); } catch { return; }
    for (const m of moves) if (!(p.type === 'p' && m.from[0] === m.to[0])) this.cells.get(m.to)?.setAttribute('data-threat', '');
    if (p.type === 'p') { // pawns attack diagonally even when the square is empty
      const f = sq.charCodeAt(0), r = +sq[1] + (p.color === 'w' ? 1 : -1);
      for (const df of [-1, 1]) { const t = String.fromCharCode(f + df) + r; this.cells.get(t)?.setAttribute('data-threat', ''); }
    }
  }
  // a draw: the two kings bow toward each other, a gold ring pulses under each, and ½ stamps the board
  drawFx() {
    if (reduced() || this.silent) return;
    const kings = [...this.els].filter(([, el]) => el.dataset.code[1] === 'k');
    if (kings.length !== 2) return;
    const [[sa, ea], [sb, eb]] = kings, dx = FILES.indexOf(sb[0]) - FILES.indexOf(sa[0]);
    for (const [sq, el, dir] of [[sa, ea, Math.sign(dx) || 1], [sb, eb, -(Math.sign(dx) || 1)]]) {
      const base = this.tf(sq);
      this.run(el, [{transform: base}, {transform: base + ` rotate(${dir * 14}deg)`, offset: .3}, {transform: base + ` rotate(${dir * -4}deg)`, offset: .55}, {transform: base + ` rotate(${dir * 10}deg)`, offset: .75}, {transform: base}], {duration: 1300, delay: 250, easing: 'ease-in-out'});
      const ring = document.createElement('i'); ring.className = 'draw-ring';
      const [x, y] = this.xy(sq); ring.style.left = (x * 12.5) + '%'; ring.style.top = (y * 12.5) + '%';
      this.fx.append(ring);
      ring.animate([{transform: 'scale(.4)', opacity: 0}, {transform: 'scale(1.05)', opacity: 1, offset: .35}, {transform: 'scale(1.5)', opacity: 0}], {duration: 1400, delay: 200, iterations: 2}).finished.catch(() => {}).finally(() => ring.remove());
    }
    setTimeout(() => this.stamp('½', null, true), 500);
    setTimeout(() => sound.play('castle'), 450);
  }
  // checkmate: the board leans in toward the mated king and the mating move plays once more, slowly
  mateReplay(from, to) {
    const host = this.root.parentElement, p = this.chess.get(to);
    let ksq = null; for (const row of this.chess.board()) for (const q of row) if (q && q.type === 'k' && q.color === this.chess.turn()) ksq = q.square;
    if (ksq) { const [kx, ky] = this.xy(ksq); host.style.setProperty('--zx', (kx * 12.5 + 6.25) + '%'); host.style.setProperty('--zy', (ky * 12.5 + 6.25) + '%'); }
    host.classList.add('mate-zoom');
    setTimeout(() => host.classList.remove('mate-zoom'), 1750);
    if (!p) return;
    const el = this.makePiece(p.color + p.type, from); el.classList.add('ghost', 'gold');
    el.animate([{transform: this.tf(from, 0, 1), opacity: 0}, {transform: this.tf(from, 14, 1.08), opacity: .9, offset: .12}, {transform: this.tf(to, 14, 1.08), opacity: .9, offset: .8}, {transform: this.tf(to), opacity: 0}],
      {duration: 1300, delay: 300, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'both'}).onfinish = () => el.remove();
  }
  // a translucent copy of a piece glides along a suggested move (used in the review), twice
  ghost(from, to) {
    this.layer.querySelectorAll('.pc.ghost').forEach(g => g.remove());
    const p = this.chess.get(from);
    if (!p || reduced()) return;
    const el = this.makePiece(p.color + p.type, from);
    el.classList.add('ghost');
    const a = el.animate([
      {transform: this.tf(from), opacity: 0}, {transform: this.tf(from, 12, 1.05), opacity: .75, offset: .15},
      {transform: this.tf(to, 12, 1.05), opacity: .75, offset: .7}, {transform: this.tf(to), opacity: 0}
    ], {duration: 1500, delay: 500, iterations: 2, easing: 'ease-in-out', fill: 'both'});
    a.onfinish = () => el.remove();
  }
  // a red beam flashes from each checking piece to the king, so a beginner sees where the check comes from
  checkBeam(ksq, turn) {
    if (reduced() || !ksq || !this.chess.attackers) return;
    const c = sq => { const [x, y] = this.xy(sq); return [x * 100 + 50, y * 100 + 50]; };
    const [kx, ky] = c(ksq), ns = 'http://www.w3.org/2000/svg';
    for (const from of this.chess.attackers(ksq, turn === 'w' ? 'b' : 'w')) {
      const [x, y] = c(from);
      const g = document.createElementNS(ns, 'g'); g.setAttribute('class', 'check-beam');
      g.innerHTML = `<line x1="${x}" y1="${y}" x2="${kx}" y2="${ky}" stroke="#ff2d55" stroke-width="30" stroke-linecap="round" opacity=".25"/><line class="beam-core" x1="${x}" y1="${y}" x2="${kx}" y2="${ky}" stroke="#ffd1dc" stroke-width="7" stroke-linecap="round"/>`;
      this.arrows.append(g);
      const len = Math.hypot(kx - x, ky - y);
      if (typeof __SIMBA_NATIVE__ !== 'undefined' && __SIMBA_NATIVE__ && this.check192) { this.check192.beam(g, len); continue; }
      g.querySelector('.beam-core').animate([{strokeDasharray: `0 ${len}`}, {strokeDasharray: `${len} 0`}], {duration: 260, easing: 'ease-out'});
      g.animate([{opacity: 1}, {opacity: 1, offset: .6}, {opacity: 0}], {duration: 1300, easing: 'ease-in', fill: 'forwards'}).onfinish = () => g.remove();
    }
  }
  clearArrows() { this.arrows.querySelectorAll('g').forEach(g => g.remove()); this.layer?.querySelectorAll('.pc.ghost').forEach(g => g.remove()); }
  set3d(on) { this.root.parentElement.classList.toggle('view-3d', on); this.is3d = on; }
  duration(from, to) {
    const d = Math.hypot(FILES.indexOf(from[0]) - FILES.indexOf(to[0]), from[1] - to[1]);
    return Math.min(560, 230 + d * 45);
  }
  // the rook's part of castling: it waits for the king, then jumps over him in a high arc
  vault(el, from, to, delay, kingSq) {
    const mid = this.mix(from, to, .5), dir = this.xy(to)[0] > this.xy(from)[0] ? 1 : -1;
    el.classList.add('moving');
    const a = this.run(el, [
      {transform: this.tf(from), offset: 0},
      {transform: this.tf(from, 26, 1.12), offset: .2},
      {transform: `translate(${mid[0] * 100}%, ${mid[1] * 100 - 92}%) scale(1.3) rotate(${dir * 16}deg)`, offset: .56},
      {transform: this.tf(to, 26, 1.12), offset: .86},
      {transform: this.tf(to)}
    ], {duration: 560, delay, easing: 'cubic-bezier(.35,.05,.3,1)', fill: 'backwards'});
    a.finished.catch(() => {}).finally(() => {
      el.classList.remove('moving'); this.dust(to);
      if (this.silent) return;
      const [x, y] = this.xy(kingSq), f = document.createElement('i');
      f.className = 'fort'; f.style.left = (x + .5) * 12.5 + '%'; f.style.top = (y + .5) * 12.5 + '%';
      this.fx.append(f);
      f.animate([{transform: 'translate(-50%,-50%) scale(.3)', opacity: 0}, {transform: 'translate(-50%,-50%) scale(1.15)', opacity: .95, offset: .35}, {transform: 'translate(-50%,-50%) scale(1)', opacity: .8, offset: .6}, {transform: 'translate(-50%,-50%) scale(1.5)', opacity: 0}], {duration: 900, easing: 'ease-out'}).finished.finally(() => f.remove());
    });
    return a;
  }
  // en passant: a spark from the landing square to the pawn that is taken, and a small "e.p." tag
  zap(from, to) {
    const [x1, y1] = this.xy(from), [x2, y2] = this.xy(to);
    const z = document.createElement('i');
    z.className = 'zap'; z.style.left = (x1 + .5) * 12.5 + '%'; z.style.top = (y1 + .5) * 12.5 + '%';
    z.style.rotate = Math.atan2(y2 - y1, x2 - x1) + 'rad';
    this.fx.append(z);
    z.animate([{transform: 'scaleX(0)', opacity: 1}, {transform: 'scaleX(1)', opacity: 1, offset: .45}, {transform: 'scaleX(1)', opacity: 0}], {duration: 420, easing: 'ease-out'}).finished.finally(() => z.remove());
    const tag = document.createElement('b');
    tag.className = 'ep-tag'; tag.textContent = 'e.p.'; tag.style.left = (x2 + .5) * 12.5 + '%'; tag.style.top = (y2 + .5) * 12.5 + '%';
    this.fx.append(tag);
    tag.animate([{transform: 'translate(-50%,-50%) scale(.4)', opacity: 0}, {transform: 'translate(-50%,-120%) scale(1.1)', opacity: 1, offset: .3}, {transform: 'translate(-50%,-190%) scale(1)', opacity: 0}], {duration: 1100, delay: 160, easing: 'ease-out', fill: 'backwards'}).finished.finally(() => tag.remove());
  }
  // the camera: lean in on one square (the film replay), or back out with null
  zoomTo(sq) {
    const host = this.root.parentElement;
    if (sq) { const [x, y] = this.xy(sq); host.style.setProperty('--zx', (x * 12.5 + 6.25) + '%'); host.style.setProperty('--zy', (y * 12.5 + 6.25) + '%'); }
    host.classList.toggle('film-zoom', !!sq);
  }
  // the frame of the board answers to how the game is going for the player
  setTension(level) {
    const host = this.root.parentElement;
    if (!this.glow) { this.glow = document.createElement('i'); this.glow.className = 'tension-glow'; host.append(this.glow); }
    if (level && level !== 'calm') host.dataset.tension = level; else delete host.dataset.tension;
  }
  glide(el, from, to) {
    const code = el.dataset.code;
    const duration = this.duration(from, to);
    el.classList.add('moving');
    this.trail(from, to, code[0], duration);
    // Knights hop over the board; other pieces lift, slide and set down.
    const hop = code[1] === 'n' ? 55 : 14;
    const mid = this.mix(from, to, .5);
    const a = this.run(el, [
      {transform: this.tf(from), offset: 0},
      {transform: this.tf(from, hop * .4, 1.1), offset: .12},
      {transform: `translate(${mid[0] * 100}%, ${mid[1] * 100 - hop}%) scale(${code[1] === 'n' ? 1.2 : 1.13})`, offset: .55},
      {transform: this.tf(to, 4, 1.06), offset: .9},
      {transform: this.tf(to)}
    ], {duration, easing: 'cubic-bezier(.4,.1,.3,1)'});
    a.finished.catch(() => {}).finally(() => {
      el.classList.remove('moving');
      this.dust(to);
      this.run(el, [{transform: this.tf(to, 0, 1)}, {transform: this.tf(to, -1.5, 1.04) }, {transform: this.tf(to)}], {duration: 160});
    });
    return a;
  }
  mix(a, b, t) { const p = this.xy(a), q = this.xy(b); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; }
  // a tap leaves a quick ripple on the square (only where something can happen)
  ripple(sq) {
    if (reduced() || !this.interactive) return;
    const p = this.chess?.get(sq);
    const own = p && p.color === this.mover, target = this.targets.some(m => m.to === sq);
    if (!own && !target) return;
    const [x, y] = this.xy(sq);
    const r = document.createElement('i');
    r.className = 'ripple' + (target ? ' go' : '');
    r.style.left = (x + .5) * 12.5 + '%'; r.style.top = (y + .5) * 12.5 + '%';
    this.fx.append(r);
    r.animate([{transform: 'translate(-50%,-50%) scale(.2)', opacity: .85}, {transform: 'translate(-50%,-50%) scale(1)', opacity: 0}], {duration: 380, easing: 'ease-out'}).finished.finally(() => r.remove());
  }
  // a soft ring of dust where a piece lands
  dust(sq) {
    if (reduced() || this.silent) return;
    const [x, y] = this.xy(sq);
    const d = document.createElement('i');
    d.className = 'dust';
    d.style.left = (x + .5) * 12.5 + '%'; d.style.top = (y + .78) * 12.5 + '%';
    this.fx.append(d);
    d.animate([{transform: 'translate(-50%,-50%) scale(.3)', opacity: .8}, {transform: 'translate(-50%,-50%) scale(1.25)', opacity: 0}], {duration: 420, easing: 'ease-out'}).finished.finally(() => d.remove());
  }
  // the frame lights up with a sweep of neon after a move
  sweep() {
    // phones skip it: it costs a few frames per second there
    if (reduced() || this.silent || !matchMedia('(min-width: 900px)').matches) return;
    const host = this.root.parentElement;
    let s = host.querySelector(':scope > .frame-sweep');
    if (!s) { s = document.createElement('i'); s.className = 'frame-sweep'; s.setAttribute('aria-hidden', 'true'); host.append(s); }
    s.getAnimations().forEach(a => a.cancel());
    s.animate([{'--sweep': '0deg', opacity: 0}, {opacity: 1, offset: .15}, {'--sweep': '360deg', opacity: 0}], {duration: 1100, easing: 'cubic-bezier(.4,0,.2,1)'});
  }
  // a column of light over a promotion square
  beam(sq) {
    if (reduced()) return;
    const [x, y] = this.xy(sq);
    const b = document.createElement('i');
    b.className = 'beam';
    b.style.left = x * 12.5 + '%'; b.style.top = Math.max(0, y - 3) * 12.5 + '%'; b.style.height = (Math.min(y, 3) + 1) * 12.5 + '%';
    this.fx.append(b);
    b.animate([{transform: 'scaleY(0)', opacity: 0}, {transform: 'scaleY(1)', opacity: 1, offset: .25}, {transform: 'scaleY(1)', opacity: 0}], {duration: 900, easing: 'ease-out'}).finished.finally(() => b.remove());
  }
  // the piece a hint suggests glows for a moment
  pulse(sq) {
    const el = this.els.get(sq);
    if (!el || reduced()) return;
    el.classList.remove('hint-pulse'); void el.offsetWidth; el.classList.add('hint-pulse');
    setTimeout(() => el.classList.remove('hint-pulse'), 2200);
  }
  // a short neon streak behind a moving piece
  trail(from, to, colour, duration) {
    if (reduced() || this.silent) return;
    const [x1, y1] = this.xy(from), [x2, y2] = this.xy(to);
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (len < 1) return;
    const t = document.createElement('i');
    t.className = 'trail ' + (colour === 'w' ? 'w' : 'b');
    t.style.left = (x1 + .5) * 12.5 + '%'; t.style.top = (y1 + .5) * 12.5 + '%';
    t.style.width = len * 12.5 + '%';
    t.style.rotate = Math.atan2(y2 - y1, x2 - x1) + 'rad';
    this.fx.append(t);
    t.animate([{transform: 'scaleX(0)', opacity: .9}, {transform: 'scaleX(1)', opacity: .75, offset: .7}, {transform: 'scaleX(1) translateX(0)', opacity: 0}],
      {duration: duration + 260, easing: 'cubic-bezier(.3,.1,.3,1)'}).finished.finally(() => t.remove());
  }
  // a GTA-style stamp over the board: "Check!" next to the king, "Checkmate!" across the middle
  stamp(text, sq, big = false) {
    if (this.silent) return;
    const el = document.createElement('div');
    el.className = 'stamp' + (big ? ' big' : '');
    el.textContent = text;
    if (sq) { const [x, y] = this.xy(sq); el.style.left = Math.min(80, Math.max(20, (x + .5) * 12.5)) + '%'; el.style.top = Math.min(88, Math.max(10, (y + .5) * 12.5 + (y < 2 ? 9 : -9))) + '%'; }
    this.fx.append(el);
    if (reduced()) { setTimeout(() => el.remove(), 1400); return; }
    if (typeof __SIMBA_NATIVE__ !== 'undefined' && __SIMBA_NATIVE__ && this.check192?.caption) return this.check192.stamp(el, big);
    el.animate([{transform: 'translate(-50%,-50%) scale(2.6) rotate(-14deg)', opacity: 0}, {transform: 'translate(-50%,-50%) scale(.92) rotate(-6deg)', opacity: 1, offset: .18},
      {transform: 'translate(-50%,-50%) scale(1) rotate(-6deg)', opacity: 1, offset: .8}, {transform: 'translate(-50%,-50%) scale(1.06) rotate(-6deg)', opacity: 0}],
      {duration: big ? 1900 : 1100, easing: 'ease-out'}).finished.finally(() => el.remove());
  }
  checkFx() {
    if (typeof __SIMBA_NATIVE__ !== 'undefined' && __SIMBA_NATIVE__ && !this.silent && !reduced()) ownCheck(this);
    const turn = this.chess.turn();
    let ksq = null;
    for (const row of this.chess.board()) for (const p of row) if (p && p.type === 'k' && p.color === turn) ksq = p.square;
    if (this.chess.isCheckmate()) {
      this.stamp(pick(T.winBig, this.lang), null, true);
      const king = this.els.get(ksq);
      if (typeof __SIMBA_NATIVE__ !== 'undefined' && __SIMBA_NATIVE__ && king && this.check192) {
        this.check192.bow(king, ksq);
      } else if (king && !reduced()) {
        king.classList.add('toppled');
        this.run(king, [{transform: this.tf(ksq)}, {transform: this.tf(ksq, 18, 1.1) + ' rotate(-12deg)', offset: .3}, {transform: this.tf(ksq, -6, 1) + ' rotate(84deg)'}],
          {duration: 900, delay: 250, easing: 'cubic-bezier(.5,0,.7,1.4)', fill: 'forwards'});
      }
    } else {
      this.stamp(pick(T.check, this.lang), ksq);
      this.checkBeam(ksq, turn);
    }
    // your own king in check: the edges of the board flash red
    if (turn === this.mover && !this.silent && !reduced()) {
      const host = this.root.parentElement;
      if (typeof __SIMBA_NATIVE__ !== 'undefined' && __SIMBA_NATIVE__ && this.check192) return this.check192.danger(host);
      host.classList.remove('danger'); void host.offsetWidth; host.classList.add('danger');
      setTimeout(() => host.classList.remove('danger'), 1300);
    }
  }
  // a band of light runs across the board when a game starts
  startFx() {
    if (reduced() || this.silent) return;
    const band = document.createElement('i');
    band.className = 'start-band';
    this.fx.append(band);
    band.animate([{transform: 'translateX(-120%) skewX(-18deg)', opacity: 0}, {opacity: 1, offset: .2}, {transform: 'translateX(220%) skewX(-18deg)', opacity: 0}], {duration: 1100, easing: 'cubic-bezier(.4,0,.2,1)'}).finished.finally(() => band.remove());
  }
  // One non-interactive square at a time, independent of chess marks and piece animations.
  clearCue() {
    clearTimeout(this.cueTimer);
    this.cue?.remove();
    this.cue = null;
  }
  burst(sq, kind) {
    if (!sq || this.silent || document.hidden) return;
    if (kind === 'hit' || kind === 'reward' || inArcadeRun(this.root)) {
      this.clearCue();
      const [x, y] = this.xy(sq);
      const cue = this.cue = document.createElement('i');
      cue.className = kind === 'reward' || kind === 'promo' ? 'board-cue earned' : 'board-cue hit';
      cue.style.left = x * 12.5 + '%';
      cue.style.top = y * 12.5 + '%';
      this.fx.append(cue);
      this.cueTimer = setTimeout(() => this.clearCue(), 290);
      return;
    }
    if (reduced()) return;
    const [x, y] = this.xy(sq);
    const host = document.createElement('div');
    // Keep .promo exclusively for the interactive promotion picker.
    host.className = 'burst ' + (kind === 'promo' ? 'crown' : kind);
    host.style.left = (x + .5) * 12.5 + '%';
    host.style.top = (y + .5) * 12.5 + '%';
    const ring = document.createElement('i');
    ring.className = 'ring';
    host.append(ring);
    const n = kind === 'promo' ? 14 : 10;
    for (let i = 0; i < n; i++) {
      const s = document.createElement('b');
      const ang = (i / n) * Math.PI * 2 + Math.random() * .4, r = 40 + Math.random() * 45;
      s.animate([{transform: 'translate(-50%,-50%) scale(1)', opacity: 1},
        {transform: `translate(calc(-50% + ${Math.cos(ang) * r}px), calc(-50% + ${Math.sin(ang) * r}px)) scale(.2)`, opacity: 0}],
        {duration: 520 + Math.random() * 200, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards'});
      host.append(s);
    }
    ring.animate([{transform: 'translate(-50%,-50%) scale(.2)', opacity: .9}, {transform: 'translate(-50%,-50%) scale(1.6)', opacity: 0}], {duration: 520, easing: 'ease-out', fill: 'forwards'});
    this.fx.append(host);
    setTimeout(() => host.remove(), 800);
  }

  // ----- dragging -----
  dragStart(e) {
    if (e.button !== 0 || e.isPrimary === false || !this.promo.hidden || !this.chess) return;
    const cell = this.cellOf(e);
    if (!cell) return;
    const sq = cell.dataset.square;
    const piece = this.chess.get(sq);
    if (!this.interactive || !piece || piece.color !== this.mover || this.chess.turn() !== this.mover) return;
    const el = this.els.get(sq);
    if (!el) return;
    const start = {x: e.clientX, y: e.clientY};
    let dragging = false;
    const rect = this.root.getBoundingClientRect();
    const size = rect.width / 8;
    const move = ev => {
      if (ev.pointerId !== e.pointerId) return;
      if (!dragging && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < 6) return;
      if (!dragging) {
        if (typeof __SIMBA_NATIVE__ !== 'undefined' && __SIMBA_NATIVE__) {
          this.stopFlight?.();
          el.getAnimations().forEach(a => a.cancel());
        }
        dragging = true;
        if (this.selected !== sq) this.select(sq);
        el.classList.add('dragging');
      }
      ev.preventDefault();
      if (this.is3d) { // the board is tilted: follow the square under the finger
        const over = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.square')?.dataset.square;
        if (over) el.style.transform = this.tf(over, 22, 1.12);
        return;
      }
      const px = (ev.clientX - rect.left) / size - .5, py = (ev.clientY - rect.top) / size - .65;
      // the piece swings behind the finger like something held by its top
      const vx = ev.clientX - (this.dragX ?? ev.clientX); this.dragX = ev.clientX;
      this.dragTilt = (this.dragTilt || 0) * .7 + Math.max(-22, Math.min(22, vx * 1.6)) * .3;
      el.style.transform = `translate(${px * 100}%, ${py * 100}%) scale(1.22) rotate(${this.dragTilt.toFixed(1)}deg)`;
    };
    const up = ev => {
      if (ev.pointerId !== e.pointerId) return;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      this.dragX = undefined; this.dragTilt = 0;
      if (!dragging) return;
      this.suppressClick = true;
      setTimeout(() => { this.suppressClick = false; }, 0);
      el.classList.remove('dragging');
      // Android may cancel the gesture for a system action. Never treat it as a drop.
      if (this.els.get(sq) !== el) return;
      if (ev.type === 'pointercancel' || !this.interactive || this.selected !== sq) {
        el.style.transform = this.tf(sq);
        if (this.selected === sq) { this.selected = null; this.targets = []; this.render(); }
        return;
      }
      const target = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.square')?.dataset.square;
      const options = target ? this.targets.filter(m => m.to === target) : [];
      if (options.length) {
        el.dragFrom = el.style.transform;
        if (options.some(m => m.promotion) && !this.autoQueen) {
          el.style.transform = this.tf(sq);
          if (typeof __SIMBA_NATIVE__ !== 'undefined' && __SIMBA_NATIVE__) delete el.dragFrom;
          return this.askPromotion(sq, target);
        }
        this.selected = null; this.targets = [];
        return this.onMove({from: sq, to: target});
      }
      // not a legal square: return home
      const from = el.style.transform;
      el.style.transform = this.tf(sq);
      if (typeof __SIMBA_NATIVE__ !== 'undefined' && __SIMBA_NATIVE__ && reduced()) return;
      this.run(el, [{transform: from}, {transform: this.tf(sq)}], {duration: 220});
    };
    if (typeof __SIMBA_NATIVE__ !== 'undefined' && __SIMBA_NATIVE__) return bindPhoneDrag(this, e, move, up, () => dragging);
    window.addEventListener('pointermove', move, {passive: false});
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }

  // ----- keyboard and taps -----
  key(e) {
    const cell = e.target.closest('.square');
    if (!cell) return;
    const sq = cell.dataset.square;
    let f = FILES.indexOf(sq[0]), r = +sq[1];
    const dir = this.orientation === 'w' ? 1 : -1;
    const moves = {ArrowUp: [0, dir], ArrowDown: [0, -dir], ArrowRight: [dir, 0], ArrowLeft: [-dir, 0]};
    if (moves[e.key]) {
      e.preventDefault();
      f = Math.min(7, Math.max(0, f + moves[e.key][0])); r = Math.min(8, Math.max(1, r + moves[e.key][1]));
      this.focus(FILES[f] + r);
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      this.focus((e.key === 'Home' ? (this.orientation === 'w' ? 'a' : 'h') : (this.orientation === 'w' ? 'h' : 'a')) + r);
    } else if (e.key === 'Escape' && this.selected) {
      e.preventDefault(); this.selected = null; this.targets = []; this.render();
    }
  }
  focus(sq) {
    this.focusSquare = sq;
    if (typeof __SIMBA_NATIVE__ !== 'undefined' && __SIMBA_NATIVE__) {
      for (const [s, c] of this.cells) {
        const index = s === sq ? 0 : -1;
        if (c.tabIndex !== index) c.tabIndex = index;
      }
    } else for (const [s, c] of this.cells) c.tabIndex = s === sq ? 0 : -1;
    this.cells.get(sq).focus();
  }
  select(sq) {
    this.selected = sq;
    this.targets = this.chess.moves({square: sq, verbose: true});
    this.render();
  }
  activate(sq) {
    this.focusSquare = sq;
    if (!this.promo.hidden) return;
    const piece = this.chess.get(sq);
    if (this.selected) {
      const options = this.targets.filter(m => m.to === sq);
      if (options.length) {
        const from = this.selected;
        if (options.some(m => m.promotion) && !this.autoQueen) return this.askPromotion(from, sq);
        this.selected = null; this.targets = [];
        return this.onMove({from, to: sq});
      }
      if (this.selected === sq) { this.selected = null; this.targets = []; return this.render(); }
    }
    if (piece && piece.color === this.mover && this.chess.turn() === this.mover) {
      if (!this.interactive) { this.onSelectBlocked?.(); return; }
      this.select(sq);
      this.cells.get(sq).focus();
    } else if (this.selected) {
      this.selected = null; this.targets = []; this.render();
    }
  }
  askPromotion(from, to) {
    const color = this.chess.turn();
    this.promoFen = this.chess.fen();
    this.promo.innerHTML = '';
    const title = document.createElement('p');
    title.textContent = pick(T.promoteTo, this.lang);
    this.promo.append(title);
    const row = document.createElement('div');
    for (const type of ['q', 'r', 'b', 'n']) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'promo-choice';
      b.dataset.piece = color + type;
      b.innerHTML = pieceSVG(color + type) + '<small>' + pick(PIECE_NAMES[type], this.lang) + '</small>';
      b.addEventListener('click', () => {
        if (this.promo.hidden || !this.promo.contains(row)) return;
        this.focusSquare = to; this.cells.get(to).focus();
        this.closePromotion();
        this.onMove({from, to, promotion: type});
      });
      row.append(b);
    }
    const cancel = document.createElement('button');
    cancel.type = 'button'; cancel.className = 'promo-cancel'; cancel.textContent = pick(T.cancel, this.lang);
    cancel.addEventListener('click', () => {
      if (this.promo.hidden || !this.promo.contains(cancel)) return;
      this.closePromotion(); this.render(); this.cells.get(from).focus();
    });
    this.promo.append(row, cancel);
    this.promo.hidden = false;
    this.promo.setAttribute('role', 'dialog');
    this.promo.setAttribute('aria-label', pick(T.promoteTo, this.lang));
    this.promo.addEventListener('keydown', this.promoKey = e => { if (e.key === 'Escape') cancel.click(); });
    row.firstChild.focus();
  }
  closePromotion() {
    this.promo.hidden = true; this.promo.removeEventListener('keydown', this.promoKey);
    this.selected = null; this.targets = []; this.promoFen = null;
  }
}
