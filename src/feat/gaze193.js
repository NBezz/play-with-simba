// Coordinates in the companion's 200-unit viewBox. Restrict the pupils to
// the eyelids even when a drag or a projected jump crosses the board rim.
const bound = n => Math.max(0, Math.min(7, n));
const px = n => Math.round(n * 1000) / 1000 + 'px';
export function pupil(offset, x, y, focus = 1) {
  const dx = (bound(x) - 3.5) * (13 / 7) * focus;
  const dy = 2 + bound(y) * (5 / 7) * focus;
  return {offset, transform:'translate(' + px(dx) + ',' + px(dy) + ')'};
}

// The drop starts at the last pointer pose in the plan, even if dragFrom
// has already been cleared on the element. Never query the displayed CSS.
function dropPoint(transform, fallback) {
  const match = /^translate\(([^%]+)%,\s*([^%]+)%\)/.exec(transform);
  if (!match) return fallback;
  const x = Number(match[1]) / 100, y = Number(match[2]) / 100;
  return Number.isFinite(x) && Number.isFinite(y) ? [x,y] : fallback;
}

// Resolve the four fast acquisition samples once. The rest of the gaze
// follows the actual flight samples up to contact, then holds the target
// through compression and rebound. Playback needs no JS or layout reads.
export function gazeFrames(board, move, plan) {
  const target = board.xy(move.to);
  const [u,v] = target;
  const {piece, points, hop} = plan;
  const frames = [pupil(0, 3.5, 0)];
  const contact = .78;
  if (!points.length) {
    const [x,y] = dropPoint(piece[0].transform, target);
    // Approximate the short ease-out settle. Acquire in ~43 ms, with no
    // second jump across the board from the original square.
    for (let i=1; i<=9; ++i) {
      const offset = .078 * i;
      const rest = (1 - offset / piece[1].offset) ** 1.6;
      const t = Math.min(1, i / 4);
      frames.push(pupil(offset,u+(x-u)*rest,v+(y-v)*rest,t*t*(3-2*t)));
    }
  } else {
    // Remove the vertical anchor used by flightPlan's trail. These samples
    // already include orientation, jump height and projection at the rim.
    const anchor = hop ? .14 : .25;
    for (let i = 1; i < points.length - 1; ++i) {
      const x = points[i][0], y = points[i][1] - anchor;
      const offset = piece[i].offset;
      if (i <= 2) {
        // Smoothstep over the first two flight intervals (~34–59 ms).
        const t = (i - .5) / 2;
        frames.push(pupil((piece[i-1].offset + offset) / 2,
          (points[i-1][0] + x) / 2, (points[i-1][1] - anchor + y) / 2, t*t*(3-2*t)));
      }
      frames.push(pupil(offset, x, y, i === 1 ? .5 : 1));
    }
  }
  frames.push(pupil(contact,u,v),pupil(1,u,v));
  return frames;
}
