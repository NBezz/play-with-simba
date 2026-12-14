// A check lasts longer than the move. Keep only its own caption, rays and
// border, never the player's arrows, marks or unrelated lesson animations.
export function ownCheck(board) {
  board.check192?.clear();
  const nodes = [], animations = [];
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  let frame, timer;
  function animate(el, frames, options, cleanup) {
    const a = el.animate(frames, options);
    animations.push(a);
    a.finished.then(cleanup, () => {});
  }
  function clear() {
    if (board.check192 !== session) return;
    delete board.check192;
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', clear);
    document.removeEventListener('pause', clear);
    window.removeEventListener('pagehide', clear);
    window.removeEventListener('simba-lite', clear);
    preference.removeEventListener?.('change', clear);
    for (const a of animations) a.cancel();
    for (const node of nodes) node.remove();
    frame?.classList.remove('danger');
  }
  const session = {
    clear,
    caption:true,
    stamp(el, big) {
      session.caption = false;
      nodes.push(el);
      const at = (size, rotation) => 'translate(-50%,-50%) scale(' + size + ') rotate(' + rotation + 'deg)';
      animate(el, [
        {transform:at(.72,-2),opacity:0},
        {transform:at(1.07,-5),opacity:1,offset:.12},
        {transform:at(1,-4),opacity:1,offset:.23},
        {transform:at(1,-4),opacity:1,offset:.78},
        {transform:at(.96,-4),opacity:0}
      ], {duration:big ? 1640 : 1060, easing:'linear'}, () => el.remove());
      timer = setTimeout(clear, big ? 1690 : 1320);
    },
    // The king bows and settles in its square. No persistent transform on
    // the chess piece, even if an undo interrupts the bow.
    bow(king, square) {
      const [x, y] = board.xy(square);
      const towards = x < 4 ? 1 : -1;
      const tilt = (angle, lift, scale) => board.tf(square, lift, scale) + ' rotate(' + angle * towards + 'deg)';
      animate(king, [
        {transform:tilt(0,0,1)},
        {transform:tilt(-5,7,1.04),offset:.16},
        {transform:tilt(29,y === 7 ? 0 : -5,.94),offset:.46},
        {transform:tilt(24,0,.96),offset:.64},
        {transform:tilt(24,0,.96),offset:.80},
        {transform:tilt(0,0,1)}
      ], {duration:1150,delay:140,easing:'ease-in-out'});
    },
    beam(g, len) {
      nodes.push(g);
      animate(g.querySelector('.beam-core'), [{strokeDasharray:'0 '+len}, {strokeDasharray:len+' 0'}],
        {duration:260,easing:'ease-out'});
      animate(g, [{opacity:1}, {opacity:1,offset:.6}, {opacity:0}],
        {duration:1300,easing:'ease-in',fill:'forwards'}, () => g.remove());
    },
    danger(host) {
      frame = host;
      host.classList.add('danger');
    }
  };
  board.check192 = session;
  document.addEventListener('visibilitychange', clear);
  document.addEventListener('pause', clear);
  window.addEventListener('pagehide', clear);
  window.addEventListener('simba-lite', clear);
  preference.addEventListener?.('change', clear);
  return session;
}
