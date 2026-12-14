import {reflect, impact, captureSlot} from './light192.js';
import {flightPlan, pose, linkSquares, highlight} from './choreography190.js';

// Each position owns its own short choreography. Repainting marks on the same
// position doesn't interrupt it. Replacing the position cancels everything.
export function phoneMove(board, next, moves, promotions, taken, added, animate, sound) {
  board.els = next;
  if (!moves.length && !promotions.length && !taken.size && !added.size) return;
  board.stopFlight?.();
  let capture, contact;
  if (!animate || !(moves.length || promotions.length)) board.companion193?.reset();
  const active = new Set(), transient = new Set(), moving = new Set(), timers = [];
  const stop = () => {
    if (board.stopFlight !== stop) return;
    delete board.stopFlight;
    capture?.dispose();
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
    const owner = remove === true ? el : remove;
    if (owner) transient.add(owner);
    else { moving.add(el); el.classList.add('moving'); }
    const finish = () => {
      active.delete(a);
      if (board.stopFlight !== stop) return;
      if (owner) { transient.delete(owner); owner.remove(); }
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
    const plan = flightPlan(board, move, move === castle, taken.has(to));
    const {piece, shadow, tail, duration, hop, type} = plan;
    if (move === main) contact = board.companion193?.follow(board, move, plan);
    delete el.dragFrom;
    const hit = .78 * duration;
    if (move === main) landing = hit;
    const colour = fresh || taken.size ? 'gold' : el.dataset.code[0] === 'w' ? '' : 'dark-side';
    if (shadow.length) {
      fx('shadow', '', shadow, duration, delay);
      fx('tail', colour + ' wake-' + type, tail, duration, delay + (hop ? 28 : 19));
    }
    if (move === main && document.documentElement.dataset.pieces === 'enamel')
      reflect(board, move, duration, delay, play);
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
    el.style.zIndex = '0';
    const direct = main && main.to === sq;
    const passant = main && main.el.dataset.code[1] === 'p' && el.dataset.code?.[1] === 'p' &&
      sq[1] === main.from[1] && sq[0] === main.to[0] && main.to[0] !== main.from[0];
    if (direct || passant) {
      impact(board, main, sq, el, landing, fx, play);
      capture = captureSlot(board, main, sq);
      if (passant) linkSquares(board, fx, main.to, sq, landing, false);
    } else {
      // A removed piece in a restored position is not necessarily a capture.
      play(el,[{opacity:1,transform:board.tf(sq)},{opacity:0,transform:board.tf(sq,0,.84)}],115,0,false,true);
    }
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
      contact?.();
      capture?.land();
      sound.play(promotions.length ? 'promote' : taken.size ? 'capture' : castle ? 'castle' : 'move');
      if (check) board.checkFx();
    });
    if (check) later(landing + 90, () => sound.play('check'));
  }
}
