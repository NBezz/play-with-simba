// The grid is long-lived. Keep a snapshot per physical button, including the
// coordinate (rotation reuses a button for a different square). Never use FEN
// identity or a move counter as the key: lessons and undos reuse both.
import {T, pick} from '../content.js';

const snapshots = new WeakMap();
const lastTurn = new WeakMap();
const waits = new WeakMap();
const flags = ['data-draggable', 'data-last', 'data-selected', 'data-target', 'data-capture', 'data-check'];
const DRAG = 1, LAST = 2, SELECTED = 4, TARGET = 8, CAPTURE = 16, CHECK = 32;

export function renderPhoneBoard(view, pieceLabel) {
  const board = view.chess.board(), turn = view.chess.turn(), check = view.chess.inCheck();
  const {selected, last, lang, els} = view;
  const canMove = view.interactive && turn === view.mover;
  const targets = new Set(view.targets.map(m => m.to));
  let changed = view.first || view.reset || lastTurn.get(view) !== turn;
  let lifted = false;
  if (view.threatSq) view.threats(null);
  for (const [sq, cell] of view.cells) {
    const f = sq.charCodeAt(0) - 97, rank = +sq[1];
    const piece = board[8 - rank][f], code = piece ? piece.color + piece.type : '';
    const mark = view.marks.get(sq) || '', alert = view.alerts.get(sq) || '';
    const target = targets.has(sq);
    const mask = (canMove && piece?.color === view.mover ? DRAG : 0) |
      (last && (last.from === sq || last.to === sq) ? LAST : 0) |
      (selected === sq ? SELECTED : 0) | (target ? TARGET : 0) |
      (target && piece ? CAPTURE : 0) | (check && piece?.type === 'k' && piece.color === turn ? CHECK : 0);
    let s = snapshots.get(cell);
    if (!s) {
      s = {mask:0, alert:''};
      snapshots.set(cell, s);
    }
    const delta = s.mask ^ mask;
    if (s.sq !== sq || s.code !== code) changed = true;
    if (delta & SELECTED) lifted = true;
    if (s.code !== code) cell.dataset.piece = code;
    if (delta) for (let i = 0; i < flags.length; i++) {
      if (delta & (1 << i)) cell.toggleAttribute(flags[i], !!(mask & (1 << i)));
    }
    if (target && selected) {
      const delay = Math.max(Math.abs(f - (selected.charCodeAt(0) - 97)), Math.abs(rank - selected[1])) * 28;
      if (s.delay !== delay) cell.style.setProperty('--td', delay + 'ms');
      s.delay = delay;
    }
    if (s.mark !== mark) cell.dataset.mark = mark;
    if (s.alert !== alert) {
      if (alert) cell.dataset.alert = alert;
      else delete cell.dataset.alert;
    }
    // Focus and accessible labels are also written outside render by keyboard
    // navigation and the star map. Restore their live values after mode switches.
    const index = sq === view.focusSquare ? 0 : -1;
    if (cell.tabIndex !== index) cell.tabIndex = index;
    if (s.sq !== sq || s.code !== code || delta || s.alert !== alert || s.lang !== lang) {
      const parts = [sq, pieceLabel(piece, lang)];
      if (mask & SELECTED) parts.push(pick(T.selected, lang));
      if (mask & TARGET) parts.push(pick(T.canGo, lang));
      if (mask & LAST) parts.push(pick(T.lastMove, lang));
      if (alert) parts.push(pick(alert === 'danger' ? T.alertDanger : T.alertFree, lang));
      if (mask & CHECK) parts.push(pick(T.check, lang));
      s.label = parts.join(', ');
    }
    if (cell.getAttribute('aria-label') !== s.label) cell.setAttribute('aria-label', s.label);
    s.sq = sq; s.code = code; s.mask = mask; s.alert = alert; s.mark = mark; s.lang = lang;
  }
  if (changed) {
    const now = new Map();
    for (const [sq, cell] of view.cells) {
      const {code} = snapshots.get(cell);
      if (code) now.set(sq, code);
    }
    view.reconcile(now);
    lastTurn.set(view, turn);
  }
  if (changed || lifted) for (const [sq, el] of view.els) {
    if (el.classList.contains('lifted') !== (sq === selected)) el.classList.toggle('lifted', sq === selected);
  }
  return view.settled();
}

// Repainting a hint while a piece is flying must not add another fallback
// timer. A replayed Web Animation receives a fresh finished promise.
export function waitPhoneAnimation(animation) {
  const done = animation.finished;
  if (waits.has(done)) return waits.get(done);
  let left = 2000;
  try {
    const t = animation.effect.getComputedTiming();
    left = Math.max(0, (t.endTime || 0) - (animation.currentTime || 0)) + 250;
  } catch {}
  const wait = new Promise(resolve => {
    const finish = () => { clearTimeout(id); resolve(); };
    const id = setTimeout(finish, Math.min(left, 3000));
    done.then(finish, finish);
  });
  waits.set(done, wait);
  return wait;
}

// Pointer hardware can deliver several samples per display interval. Show
// the first drag immediately; afterwards use the freshest sample per frame.
// The drop itself always uses pointerup's coordinates, even before a paint.
export function bindPhoneDrag(view, start, move, up, dragging) {
  view.cancelDrag?.();
  const id = start.pointerId;
  let frame = null, latest;
  const draw = () => {
    frame = null;
    const sample = latest;
    latest = null;
    if (sample) move(sample);
  };
  const input = e => {
    if (e.pointerId !== id) return;
    if (!dragging() || typeof requestAnimationFrame !== 'function') return move(e);
    e.preventDefault();
    latest = e;
    if (frame == null) frame = requestAnimationFrame(draw);
  };
  const finish = e => {
    if (e.pointerId !== id || view.cancelDrag !== cancel) return;
    delete view.cancelDrag;
    latest = null;
    if (frame != null) cancelAnimationFrame(frame);
    window.removeEventListener('pointermove', input);
    window.removeEventListener('pointerup', finish);
    window.removeEventListener('pointercancel', finish);
    window.removeEventListener('pagehide', cancel);
    window.removeEventListener('blur', cancel);
    document.removeEventListener('pause', cancel);
    document.removeEventListener('visibilitychange', cancel);
    up(e);
  };
  const cancel = () => finish({type:'pointercancel', pointerId:id});
  view.cancelDrag = cancel;
  window.addEventListener('pointermove', input, {passive:false});
  window.addEventListener('pointerup', finish);
  window.addEventListener('pointercancel', finish);
  window.addEventListener('pagehide', cancel);
  window.addEventListener('blur', cancel);
  document.addEventListener('pause', cancel);
  document.addEventListener('visibilitychange', cancel);
}
