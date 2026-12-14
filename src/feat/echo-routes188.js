// Solo memory exercise on an otherwise empty chessboard, always seen from White.
// Stable seeds give the same demonstration after a restart, even offline.
const FILES = 'abcdefgh';
const pieces = ['r', 'b', 'k', 'n', 'q'];
const directions = {
  r: [[0,1],[1,0],[0,-1],[-1,0]],
  b: [[1,1],[-1,1],[1,-1],[-1,-1]],
  n: [[1,2],[-1,2],[1,-2],[-1,-2],[2,1],[-2,1],[2,-1],[-2,-1]]
};
directions.k = directions.q = [...directions.r, ...directions.b];
const name = (x, y) => FILES[x] + (y + 1);

export function echoRoute(level) {
  if (!Number.isSafeInteger(level) || level < 1) throw new RangeError('Invalid Echo level');
  if (level === 1) return {type:"r", path:["d3", "d5", "f5"]}; // An easy first corner in the middle.
  const group = Math.floor((level - 1) / 5), type = pieces[(level - 1) % 5];
  const moves = Math.min(7, group + 2), border = group ? 0 : 1;
  const reach = type === 'k' || type === 'n' ? 1 : Math.min(6, 2 + group);
  let seed = Math.imul(level, 0x9e3779b1) ^ 0x6b8b4567;
  const random = () => {
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  };
  // Prefer a turn over three collinear points. No repeated landing squares.
  const path = [];
  function visit(x, y, previous) {
    path.push(name(x, y));
    if (path.length === moves + 1) return true;
    const possible = [];
    for (const [dx, dy] of directions[type]) {
      const sameLine = previous && dx * previous[1] === dy * previous[0];
      for (let d = 1; d <= reach; d++) {
        const a = x + d*dx, b = y + d*dy;
        if (a < border || a >= 8 - border || b < border || b >= 8 - border || path.includes(name(a,b))) break;
        possible.push({a, b, dx, dy, rank:random() + (sameLine ? 2 : 0)});
      }
    }
    possible.sort((a,b) => a.rank - b.rank);
    for (const p of possible) if (visit(p.a, p.b, [p.dx, p.dy])) return true;
    path.pop();
    return false;
  }
  visit(2 + Math.floor(4*random()), 2 + Math.floor(4*random()));
  return {type, path};
}
