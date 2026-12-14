// Square units. The center of every effect shares the board's own transform,
// including in the tilted view. No layout reads, animation loop or chess state.
export const pose = (x, y, scale = 1, tilt = 0, squash = 1) =>
  `translate(${x * 100}%,${y * 100}%) scale(${scale / squash},${scale * squash}) rotate(${tilt}deg)`;

// A rook hugs its rail. A bishop cuts across on one edge. The queen coasts
// higher with a longer brake. The king's measured step loads the front foot.
// All travel times exclude purely decorative afterglow.
const profile = {
  p: {lift:.16, tilt:4, swell:.07, compress:.054, coast:.22, ms:192, stride:36},
  n: {lift:.76, tilt:13, swell:.19, compress:.090, coast:.78, ms:330, stride:0},
  b: {lift:.09, tilt:7, swell:.05, compress:.035, coast:.48, ms:188, stride:30},
  r: {lift:.027, tilt:1.5, swell:.02, compress:.043, coast:.10, ms:201, stride:30},
  q: {lift:.19, tilt:3, swell:.08, compress:.023, coast:.35, ms:224, stride:26},
  k: {lift:.07, tilt:2, swell:.04, compress:.028, coast:.05, ms:235, stride:29},
  vault: {lift:.83, tilt:8, swell:.15, compress:.068, coast:.76, ms:300, stride:0}
};

// Join the two most recent flight samples with a tapered ribbon. Use a
// continuous angle, even as a leftward vault crosses from -π to +π.
function ribbon(tail, points, offset, opacity) {
  const [ax,ay] = points[Math.max(0, points.length - 3)];
  const [bx,by] = points[points.length - 1];
  const dx = bx - ax, dy = by - ay;
  const last = tail.length ? tail[tail.length - 1].angle : 0;
  const delta = Math.atan2(dy, dx) - last;
  const angle = last + Math.atan2(Math.sin(delta), Math.cos(delta));
  const length = Math.min(2.55, Math.hypot(dx,dy));
  const x = bx - .5 * length * Math.cos(angle), y = by - .5 * length * Math.sin(angle);
  tail.push({angle, offset, opacity,
    transform:`translate(${100*x}%,${100*y}%) rotate(${angle}rad) scale(${length + .2},1)`});
}

export function flightPlan(board, {el, from, to}, vault, capture) {
  const [x,y] = board.xy(from), [u,v] = board.xy(to);
  const dx = u - x, dy = v - y, distance = Math.hypot(dx,dy);
  const type = vault ? 'vault' : el.dataset.code[1], hop = vault || type === 'n';
  const stride = type === 'p' && Math.abs(dy) === 2;
  const g = profile[type] || profile.p;
  const duration = el.dragFrom ? 138 : Math.min(380, g.ms + distance*g.stride);
  const piece = [], shadow = [], tail = [], points = [];
  if (el.dragFrom) piece.push({transform:el.dragFrom, offset:0, easing:'ease-out'});
  else for (let i = 0; i <= 10; i++) {
    // Set the jumping piece down on its haunches before take-off.
    const t = hop ? Math.max(0, (i - 1)/9) : i/10;
    const load = hop && i === 1 ? .065 : 0;
    const ease = t*t*(3-2*t), p = ease + (t-ease)*g.coast;
    const a = x + dx*p, b = y + dy*p, offset = .078*i;
    const wave = 4*t*(1-t);
    // A double pawn move brushes the intermediate square at mid-stride.
    const phase = stride ? t*2 % 1 : t;
    const arc = 4*phase*(1-phase);
    const height = arc*(g.lift + (capture ? .038 : 0));
    // At the far rank route the castling rook around the king on the inside.
    // The shadow still marks its actual file, never a second playable square.
    const rise = vault && y === 0 ? -.61*height : Math.min(height,.095 + b*.72);
    const lean = Math.sign(dx) * (g.tilt * Math.sin(2*Math.PI*t)*wave - load*70);
    piece.push({offset,transform:pose(a,b - rise + load*.28,1 + g.swell*arc,lean,1-load)});
    shadow.push({offset,transform:pose(a,b,1 - .51*height),opacity:.86 - height*.6});
    points.push([a,b - rise + (hop ? .14 : .25)]);
    ribbon(tail,points,offset,wave*(type === 'p' ? .64 : .95));
  }
  const press = el.dragFrom ? .035 : g.compress + (capture ? .017 : 0);
  const rebound = press * (hop ? .44 : .19);
  piece.push({offset:.835,transform:pose(u,v + press*.28,1,0,1-press)},
    {offset:.91,transform:pose(u,v - rebound,1,0,1 + rebound*.45)},
    {offset:.97,transform:pose(u,v + rebound*.08,1,0,1 - rebound*.2)},
    {offset:1,transform:board.tf(to)});
  if (shadow.length) shadow.push({offset:1,transform:pose(u,v),opacity:0});
  if (tail.length) tail.push({...tail[tail.length - 1],offset:1,opacity:0});
  return {piece,shadow,tail:tail.map(({angle,...frame})=>frame),duration,hop,type};
}

// Only adjacent squares can share a clasp. This excludes undoing a castle
// and unrelated position changes which happen to move two pieces at once.
export function linkSquares(board, fx, from, to, landing, castle) {
  const [x,y] = board.xy(from), [u,v] = board.xy(to);
  if (castle ? (y !== v || Math.abs(x-u) !== 1) : (x !== u || Math.abs(y-v) !== 1)) return;
  const kind = castle ? 'clasp' : 'passant';
  const lift = castle ? (y === 7 ? -.34 : .34) : 0;
  const at = `translate(${50*(x+u)}%,${50*(y+v) + 100*lift}%) rotate(${Math.atan2(v-y,u-x)}rad)`;
  fx(kind, 'gold', [
    {transform:at+' translateX(-40%) scale(.08,.4)',opacity:0},
    {transform:at+' translateX(-10%) scale(.85,1)',opacity:1,offset:.31},
    {transform:at+' scale(1)',opacity:.98,offset:.57},
    {transform:at+' translateX(35%) scale(.25,.55)',opacity:0}
  ],232,Math.max(0,landing - 68));
}

export function highlight(board, fx, sq, kind, landing) {
  const [x,y] = board.xy(sq);
  if (kind === 'check') {
    // Settle four little corner marks on the checked king. The existing
    // localized callout and attacker beam remain the only explanation.
    fx(kind, '', [
      {transform:pose(x,y,1.28),opacity:0},
      {transform:pose(x,y,.90),opacity:1,offset:.34},
      {transform:pose(x,y,.96),opacity:1,offset:.68},
      {transform:pose(x,y,.98),opacity:0}
    ],248,landing);
  } else if (kind === 'ascend') {
    // The new piece rises through a fan of light anchored to its base.
    fx(kind, 'gold', [
      {transform:pose(x,y+.34,.28),opacity:0},
      {transform:pose(x,y+.07,.98),opacity:1,offset:.36},
      {transform:pose(x,y,1.13),opacity:.85,offset:.60},
      {transform:pose(x,y-.08,1.22),opacity:0}
    ],262,Math.max(0,landing-45));
  } else {
    fx('facets', 'gold', [
      {transform:pose(x,y,.26,-8),opacity:0},
      {transform:pose(x,y,.78,0),opacity:1,offset:.27},
      {transform:pose(x,y,1.03,6),opacity:.87,offset:.51},
      {transform:pose(x,y,1.33,15),opacity:0}
    ],220,Math.max(0,landing-42));
  }
}
