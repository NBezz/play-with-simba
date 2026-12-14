import {flightPlan, pose, linkSquares, highlight} from './choreography190.js';

// Each position owns its own short choreography. Repainting marks on the same
// position doesn't interrupt it. Replacing the position cancels everything.
export function phoneMove(board, next, moves, promotions, taken, added, animate, sound) {
  board.els = next;
  if (!moves.length && !promotions.length && !taken.size && !added.size) return;
  board.stopFlight?.();
  const active = new Set(), transient = new Set(), moving = new Set(), timers = [];
  const stop = () => {
    if (board.stopFlight !== stop) return;
    delete board.stopFlight;
    document.removeEventListener('visibilitychange', stop);
    document.removeEventListener('pause', stop);
    window.removeEventListener('simba-lite', stop);
    window.removeEventListener('pagehide', stop);
    preference?.removeEventListener?.('change', stop);
    for (const timer of timers) clearTimeout(timer);
    for (const a of active) a.cancel();
    for (const el of transient) el.remove();
    for (const el of moving) el.classList.remove('moving');
  };
  const preference = animate && matchMedia('(prefers-reduced-motion: reduce)');
  if (animate) {
    board.stopFlight = stop;
    document.addEventListener('visibilitychange', stop);
    document.addEventListener('pause', stop);
    window.addEventListener('simba-lite', stop);
    window.addEventListener('pagehide', stop);
    preference.addEventListener?.('change', stop);
    timers.push(setTimeout(stop, 850)); // also clean up if animation playback is suspended
  }
  const later = (delay, fn) => timers.push(setTimeout(() => {
    if (board.stopFlight === stop && !document.hidden && !preference.matches && !document.documentElement.dataset.lite) fn();
  }, delay));
  const play = (el, frames, duration, delay, wait = false, remove = false) => {
    const opts = {duration, delay, fill:'backwards', easing:'linear'};
    const a = wait ? board.run(el, frames, opts) : el.animate(frames, opts);
    active.add(a);
    if (remove) transient.add(el);
    else { moving.add(el); el.classList.add('moving'); }
    const finish = () => {
      active.delete(a);
      if (board.stopFlight !== stop) return;
      if (remove) { transient.delete(el); el.remove(); }
      else { moving.delete(el); el.classList.remove('moving'); }
    };
    a.finished.then(finish, finish);
  };
  const fx = (kind, colour, frames, duration, delay) => {
    const node = document.createElement('i');
    node.className = 'flight-fx flight-' + kind + ' ' + colour;
    board.layer.append(node);
    play(node, frames, duration, delay, false, true);
  };
  const ring = (sq, colour, delay, high = false) => {
    const [x, y] = board.xy(sq);
    const at = `translate(${x * 100}%,${y * 100 + (high ? 0 : 32)}%)`;
    fx('land', colour, [
      {transform:at + ' scale(.24,.12)', opacity:0},
      {transform:at + (high ? ' scale(.84)' : ' scale(.68,.24)'), opacity:.94, offset:.24},
      {transform:at + (high ? ' scale(1.19)' : ' scale(1.05,.4)'), opacity:0}
    ], high ? 240 : 184, delay);
  };
  const king = moves.length === 2 && moves.find(m => m.el.dataset.code[1] === 'k' && Math.abs(m.from.charCodeAt(0) - m.to.charCodeAt(0)) === 2);
  const castle = king && moves.find(m => m.el.dataset.code[1] === 'r' && m.el.dataset.code[0] === king.el.dataset.code[0]);
  const stagger = king?.el?.dragFrom ? 74 : 132;
  const main = promotions[0] || king || moves[0];
  let landing = 0;
  for (const move of [...moves, ...promotions]) {
    const {el, to, code} = move;
    el.style.transform = board.tf(to);
    const fresh = code && board.makePiece(code, to);
    if (fresh) next.set(to, fresh);
    if (!animate) {
      delete el.dragFrom;
      if (fresh) el.remove();
      continue;
    }
    const delay = move === castle ? stagger : 0;
    const {piece, shadow, tail, duration, hop, type} = flightPlan(board, move, move === castle, taken.has(to));
    delete el.dragFrom;
    const hit = .78 * duration;
    if (move === main) landing = hit;
    const colour = fresh || taken.size ? 'gold' : el.dataset.code[0] === 'w' ? '' : 'dark-side';
    if (shadow.length) {
      fx('shadow', '', shadow, duration, delay);
      fx('tail', colour + ' wake-' + type, tail, duration, delay + (hop ? 28 : 19));
    }
    if (move === castle) linkSquares(board, fx, king.to, to, delay + hit, true);
    if (!taken.has(to)) ring(to, colour, delay + hit - 24, !!fresh);
    // Only enamel's gold trim catches light at impact. One short-lived layer
    // holds both glints and shares cleanup with the ring and airborne shadow.
    if ((hop || fresh || taken.has(to)) && document.documentElement.dataset.pieces === 'enamel') {
      const [x, y] = board.xy(to);
      fx('glints', 'gold', [
        {transform:pose(x,y+.34,.32),opacity:0},
        {transform:pose(x,y+.255,1),opacity:.98,offset:.27},
        {transform:pose(x,y+.11,1.28),opacity:.72,offset:.64},
        {transform:pose(x,y+.065,1.35),opacity:0}
      ],190,delay+hit);
    }
    if (fresh) {
      highlight(board, fx, to, 'ascend', hit);
      const [x, y] = board.xy(to);
      // Cross-fade by the time the pawn lands. The new piece is already
      // present underneath, so cancelling cannot leave an invisible queen.
      for (const frame of piece) frame.opacity = (frame.offset ?? 1) <= .78 ? 1 : 0;
      play(fresh, [{opacity:0, transform:pose(x, y + .12, .58)},
        {opacity:1, transform:pose(x, y - .09, 1.12), offset:.53},
        {opacity:1, transform:board.tf(to)}], 160, hit - 30);
    }
    play(el, piece, duration, delay, true, !!fresh);
  }
  for (const [sq, el] of taken) {
    if (!animate) { el.remove(); continue; }
    const [x, y] = board.xy(sq);
    const side = main && board.xy(main.from)[0] > x ? -1 : 1;
    el.style.zIndex = '0';
    play(el, [{opacity:1, transform:board.tf(sq)},
      {opacity:.9, transform:pose(x + .06 * side, y - .09, .92, side * 9), offset:.34},
      {opacity:0, transform:pose(x + .23 * side, y - .2, .48, side * 20)}],
    145, Math.max(0, landing - 102), false, true);
    if (main) {
      ring(sq, 'gold', Math.max(0, landing - 78), true);
      highlight(board, fx, sq, 'facets', landing);
      if (main.el.dataset.code[1] === 'p' && el.dataset.code?.[1] === 'p' && sq[1] === main.from[1])
        linkSquares(board, fx, main.to, sq, landing, false);
    }
    // The play controller already sends one captured piece to the tray,
    // including the adjacent pawn in en passant. Don't create a second copy.
  }
  for (const [sq, code] of added) {
    const el = board.makePiece(code, sq);
    next.set(sq, el);
    if (animate) play(el, [{transform:board.tf(sq, 8, .8), opacity:0},
      {transform:board.tf(sq), opacity:1}], 154, 0);
  }
  if (animate && main) {
    const check = board.chess.inCheck();
    if (check) {
      const code = board.chess.turn() + 'k';
      for (const [sq, el] of next) if (el.dataset.code === code) highlight(board, fx, sq, 'check', landing);
    }
    later(landing, () => {
      sound.play(promotions.length ? 'promote' : taken.size ? 'capture' : castle ? 'castle' : 'move');
      if (check) board.checkFx();
    });
    if (check) later(landing + 90, () => sound.play('check'));
  }
}
