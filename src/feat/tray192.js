// The HUD already owns the captured piece. Trace the transfer with light only.
function arc(dx, dy, distance, bend) {
  const angle = Math.atan2(dy, dx);
  return Array.from({length: 13}, (_, i) => {
    const t = i / 12;
    const offset = 4 * t * (1 - t) * bend / distance;
    const x = dx * t - dy * offset, y = dy * t + dx * offset;
    // Rotate only the tail along the tangent, continuous across ±π.
    const tangent = angle + Math.atan2(4 * (1 - 2 * t) * bend, distance);
    const pulse = Math.sin(Math.PI * t);
    return {
      transform: 'translate3d(' + x + 'px,' + y + 'px,0) rotate(' + tangent +
        'rad) scale(' + (.36 + .74 * pulse) + ',' + (.93 - .32 * pulse) + ')',
      opacity: Math.min(.72, t * 4, (1 - t) * 3)
    };
  });
}

function visibleCenter(el) {
  if (!el || el.checkVisibility?.({checkOpacity: true, checkVisibilityCSS: true}) === false) return;
  const r = el.getBoundingClientRect();
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  if (r.width && r.height && x > 0 && y > 0 && x < window.innerWidth && y < window.innerHeight) return {x, y};
}

export function sendToTray(board, move, byPlayer, $) {
  const capture = board?.capture192;
  if (!capture || !move.captured || capture.from !== move.from || capture.to !== move.to) return;
  const square = move.flags.includes('e') ? move.to[0] + move.from[1] : move.to;
  if (capture.square !== square) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const skip = () => board.capture192 !== capture || document.hidden ||
    document.documentElement.dataset.lite || reduced.matches;
  if (skip()) return;

  capture.onLand = () => {
    let frame, light, animation, done = false;
    const clear = () => {
      if (done) return;
      done = true;
      if (frame != null) cancelAnimationFrame(frame);
      window.removeEventListener('resize', clear);
      window.removeEventListener('scroll', clear, true);
      reduced.removeEventListener?.('change', clear);
      if (animation) {
        animation.onfinish = animation.oncancel = null;
        animation.cancel();
      }
      light?.remove();
      light = animation = null;
    };
    // Let renderHud replace the tray first. Read all geometry before writing.
    frame = requestAnimationFrame(() => {
      frame = null;
      if (done || skip()) return;
      const tray = $((byPlayer ? '.hud.bottom' : '.hud.top') + ' .hud-taken');
      if (!tray) return;
      // Captures are sorted by value. The newest one is last among equals.
      const piece = (move.color === 'w' ? 'b' : 'w') + move.captured;
      const icons = tray.querySelectorAll('use[href="#pc-' + piece + '"]');
      const to = visibleCenter(icons[icons.length - 1]?.ownerSVGElement);
      if (!to) return;
      const bounds = tray.getBoundingClientRect();
      if (to.x < bounds.left || to.x > bounds.right || to.y < bounds.top || to.y > bounds.bottom) return;
      const from = visibleCenter($('#board-host .square[data-square="' + square + '"]'));
      if (!from) return;
      const dx = to.x - from.x, dy = to.y - from.y, distance = Math.hypot(dx, dy);
      if (distance < 16) return;
      const inward = dx * (window.innerHeight / 2 - from.y) - dy * (window.innerWidth / 2 - from.x);
      const bend = Math.min(34, distance * .115) * Math.sign(inward || 1);
      light = document.createElement('i');
      if (!light.animate) return clear();
      light.className = 'tray-light192';
      light.setAttribute('aria-hidden', 'true');
      Object.assign(light.style, {
        position: 'fixed', pointerEvents: 'none', zIndex: '55', opacity: '0',
        width: '40px', height: '20px', transformOrigin: '30px 10px',
        left: from.x - 30 + 'px', top: from.y - 10 + 'px',
        background: 'radial-gradient(circle 9px at 30px 10px,#fff 12%,#fff4b6 25%,#ffc54980 48%,transparent),' +
          'radial-gradient(ellipse 17px 2px at 17px 10px,#ffe09d,transparent)'
      });
      document.body.append(light);
      try {
        animation = light.animate(arc(dx, dy, distance, bend), {
          duration: Math.min(292, 188 + distance * .26), easing: 'cubic-bezier(.28,.06,.24,1)'
        });
      } catch { return clear(); }
      animation.onfinish = animation.oncancel = clear;
      window.addEventListener('resize', clear);
      window.addEventListener('scroll', clear, true);
      reduced.addEventListener?.('change', clear);
    });
    return clear;
  };
}
