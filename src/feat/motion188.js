// All coordinates are percentages of one square. Projected height affects
// the piece, never the ground shadow. No layout reads or per-frame JS.
const pose = (x, y, scale = 1, tilt = 0, squash = 1) =>
  `translate(${x * 100}%,${y * 100}%) scale(${scale / squash},${scale * squash}) rotate(${tilt}deg)`;

function path(board, {el, from, to}, vault) {
  const [x, y] = board.xy(from), [u, v] = board.xy(to);
  const dx = u - x, dy = v - y, side = Math.sign(dx);
  const type = el.dataset.code[1];
  const hop = vault || type === 'n';
  const heavy = type === 'k' || type === 'q' || type === 'r';
  const height = vault ? .8 : hop ? .72 : heavy ? .072 : .12;
  const duration = el.dragFrom ? 138 : vault ? 300 :
    hop ? 330 : Math.min(380, 211 + Math.hypot(dx, dy) * 29);
  const piece = [], shadow = [], tail = [];
  if (el.dragFrom) piece.push({transform:el.dragFrom, offset:0, easing:'ease-out'});
  else for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    // A jumper carries forward momentum through take-off and landing.
    // Sliding pieces ease in and out, with a lower lift for the heavier men.
    const smooth = t * t * (3 - 2 * t);
    const p = hop ? .62 * t + .38 * smooth : smooth;
    const a = x + dx * p, b = y + dy * p;
    const arc = 4 * t * (1 - t), offset = .78 * t;
    // Compress the arc at the far rim so a leaping rook never vanishes off-screen.
    const rise = Math.min(height * arc, .12 + b * .68);
    const lean = side * (hop ? 12 : 4) * Math.sin(2 * Math.PI * t) * arc;
    piece.push({offset, transform:pose(a, b - rise, 1 + (hop ? .18 : .055) * arc, lean)});
    shadow.push({offset, transform:pose(a, b, 1 - .52 * rise), opacity:.83 - rise * .58});
    // A short dash just behind the rising piece. Tangent follows the jump.
    const velocity = hop ? .62 + .38 * 6 * t * (1 - t) : 6 * t * (1 - t);
    const angle = Math.atan2(dy * velocity - height * (4 - 8 * t), dx * velocity);
    tail.push({offset, transform:pose(a, b - rise + .14) + ` rotate(${angle}rad)`, opacity:.95 * arc});
  }
  // The base meets the square before the piece settles into its final pose.
  const squash = el.dragFrom ? .965 : hop ? .914 : heavy ? .971 : .95;
  const rebound = (1 - squash) * (hop ? .44 : .19);
  piece.push({offset:.835, transform:pose(u, v + (1 - squash) * .4, 1, 0, squash)},
    {offset:.91, transform:pose(u, v - rebound, 1, 0, 1 + rebound * .45)},
    {offset:.97, transform:pose(u, v + rebound * .08, 1, 0, 1 - rebound * .2)},
    {transform:board.tf(to)});
  if (shadow.length) shadow.push({offset:1, transform:pose(u, v), opacity:0});
  if (tail.length) tail.push({...tail[tail.length - 1], offset:1, opacity:0});
  return {piece, shadow, tail, duration, hop};
}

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
    const {piece, shadow, tail, duration, hop} = path(board, move, move === castle);
    delete el.dragFrom;
    const hit = .78 * duration;
    if (move === main) landing = hit;
    const colour = fresh || taken.size ? 'gold' : el.dataset.code[0] === 'w' ? '' : 'dark-side';
    if (shadow.length) {
      fx('shadow', '', shadow, duration, delay);
      fx('tail', colour, tail, duration, delay + (hop ? 42 : 32));
    }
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
    if (main) ring(sq, 'gold', Math.max(0, landing - 78), true);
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
    later(landing, () => {
      sound.play(promotions.length ? 'promote' : taken.size ? 'capture' : castle ? 'castle' : 'move');
      if (check) board.checkFx();
    });
    if (check) later(landing + 90, () => sound.play('check'));
  }
}
