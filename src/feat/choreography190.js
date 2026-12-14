// Square units. The center of every effect shares the board's own transform,
// including in the tilted view. No layout reads, animation loop or chess state.
export const pose = (x, y, scale = 1, tilt = 0, squash = 1) =>
  `translate(${x * 100}%,${y * 100}%) scale(${scale / squash},${scale * squash}) rotate(${tilt}deg)`;

// The footprint and restitution describe how each piece carries its weight.
// Coast blends a smooth glide into constant horizontal speed during a jump.
// Bias shifts the weight forward (queen, bishop) or delays the push (king).
const profile = {
  p: {lift:.16, tilt:4, swell:.07, compress:.054, foot:.76, bounce:.29, coast:.18, bias:0, ms:192, stride:36},
  n: {lift:.79, tilt:13, swell:.18, compress:.090, foot:.94, bounce:.46, coast:1, bias:0, ms:330, stride:0},
  b: {lift:.09, tilt:7, swell:.05, compress:.035, foot:.85, bounce:.24, coast:.38, bias:.032, ms:188, stride:30},
  r: {lift:.027, tilt:1.5, swell:.02, compress:.043, foot:1.04, bounce:.10, coast:.08, bias:-.026, ms:201, stride:30},
  q: {lift:.19, tilt:3, swell:.08, compress:.023, foot:.98, bounce:.30, coast:.24, bias:.069, ms:224, stride:26},
  k: {lift:.07, tilt:2, swell:.04, compress:.028, foot:1.06, bounce:.12, coast:.04, bias:-.058, ms:235, stride:29},
  vault: {lift:.86, tilt:8, swell:.15, compress:.068, foot:1.04, bounce:.31, coast:.94, bias:0, ms:300, stride:0}
};

// Ease the projection into the top edge instead of abruptly clipping a jump.
// At 80% of the available space both branches have the same slope. The
// castling rook on the far rank always vaults on the inside of the board.
function projectedLift(height, row, farCastle) {
  if (farCastle) return -.63 * height;
  const room = .07 + .86 * row;
  return height <= .8 * room ? height : room - .04 * room * room / (height - .6 * room);
}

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
  const direction = Math.sign(dx) || -.28 * Math.sign(dy);
  const speed = hop ? 1 : Math.min(1, distance / 5);
  const peak = g.lift * (.88 + .12 * speed) + (capture ? .038 : 0);
  if (el.dragFrom) piece.push({transform:el.dragFrom, offset:0, easing:'ease-out'});
  else for (let i = 0; i <= 10; i++) {
    // Spend one sample loading the spring before a vault. A double pawn
    // move is two separate steps with a transfer of weight on the middle tile.
    const t = hop ? Math.max(0, (i - 1)/9) : i/10;
    const half = stride && i >= 5 ? 1 : 0;
    const phase = stride ? 2*t - half : t;
    const arc = 4*phase*(1-phase), wave = 4*t*(1-t);
    const ease = phase*phase*(3-2*phase);
    const step = ease + (phase-ease)*g.coast + g.bias*arc*arc;
    const p = stride ? (half + step)/2 : step;
    const a = x + dx*p, b = y + dy*p, offset = .078*i;
    const height = arc*peak;
    const rise = projectedLift(height, b, vault && y === 0);
    const load = hop && i === 1 ? .075 : stride && i === 5 ? .034 : 0;
    // Rock forward on release and brake on the opposite edge. Reduce
    // apparent size near the rim, but keep the true depth in the shadow.
    const roll = 2.5 * (1-2*phase) * arc - load*5;
    const room = Math.min(1, .52 + Math.min(a, 7-a, b));
    const lean = direction * g.tilt * roll * room;
    const swell = 1 + g.swell * arc * room;
    const stretch = 1 - load + arc * (1-phase) * (hop ? .052 : .015);
    const py = b - rise + (stride ? 0 : load*.28);
    piece.push({offset,transform:pose(a,py,swell,lean,stretch)});
    // A high piece loses its dense contact shadow. Broaden the penumbra
    // in depth, shorten it across the file and keep its centre on the rail.
    const foot = g.foot * (1 - .12*height + .55*load);
    shadow.push({offset,transform:pose(a,b,foot,0,1 + .44*height),opacity:.86 - .64*height + load});
    points.push([a,py + (hop ? .14 : .25)]);
    ribbon(tail,points,offset,wave*(type === 'p' ? .64 : .95));
  }
  // Momentum dissipates quickly on a wide base. Never reset a drag to its
  // starting square: the captured drag pose blends straight into compression.
  const press = el.dragFrom ? .035 : g.compress * (.83 + .17*speed) + (capture ? .017 : 0);
  const rebound = press * g.bounce;
  const tip = direction * g.tilt * (el.dragFrom ? .1 : capture ? .32 : .22);
  piece.push({offset:.835,transform:pose(u,v + press*.28,1,tip,1-press)},
    {offset:.91,transform:pose(u,v - rebound,1,-tip*.36,1 + rebound*.45)},
    {offset:.97,transform:pose(u,v + rebound*.08,1,tip*.085,1 - rebound*.2)},
    {offset:1,transform:board.tf(to)});
  if (shadow.length) shadow.push({offset:1,transform:pose(u,v),opacity:0});
  if (tail.length) tail.push({...tail[tail.length - 1],offset:1,opacity:0});
  return {piece,shadow,tail:tail.map(({angle,...frame})=>frame),duration,hop,type,points};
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
