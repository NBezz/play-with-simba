// «Город на доске»: the rules. A square is a number 0..63 (file + 8 × (rank − 1)), so a1 = 0, h1 = 7, a8 = 56.
// Every building serves the squares its chess piece attacks. The long-moving ones (the tram like a rook, the library
// like a bishop, the stadium like a queen) stop at the first thing in their way, exactly as pieces do: if that thing
// is a house, it is served; a palm, a fountain, building works or another building are not.
export const FILES = 'abcdefgh';
export const sqName = i => FILES[i % 8] + (Math.floor(i / 8) + 1);
export const sqIndex = n => FILES.indexOf(n[0]) + 8 * (+n[1] - 1);
const ON = (f, r) => f >= 0 && f < 8 && r >= 0 && r < 8;
const DIRS = {
  rook: [[1, 0], [-1, 0], [0, 1], [0, -1]],
  bishop: [[1, 1], [1, -1], [-1, 1], [-1, -1]],
  king: [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]],
  knight: [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]
};
export const MOVES = {cafe: 'king', tram: 'rook', library: 'bishop', skate: 'knight', stadium: 'queen'};
// what a building of this kind on square `at` serves; `taken(i)` says whether a square holds anything
export function serves(kind, at, taken) {
  const how = MOVES[kind], f0 = at % 8, r0 = Math.floor(at / 8), out = [];
  const step = how === 'king' || how === 'knight';
  const dirs = how === 'queen' ? [...DIRS.rook, ...DIRS.bishop] : DIRS[how];
  for (const [df, dr] of dirs) {
    let f = f0 + df, r = r0 + dr;
    while (ON(f, r)) { const i = f + 8 * r; out.push(i); if (step || taken(i)) break; f += df; r += dr; }
  }
  return out;
}
// what serves what: a stadium (queen) counts as a tram and as a library, as a queen moves like a rook and a bishop
const COUNTS = {cafe: ['cafe'], tram: ['tram'], library: ['library'], skate: ['skate'], stadium: ['stadium', 'tram', 'library']};
// the state of the whole board: for each house, which kinds serve it, and whether it is happy (served by what it needs,
// or by anything when it needs nothing in particular)
export function survey(level, placed) {
  const occ = new Map();
  for (const h of level.houses) occ.set(h, 'house');
  for (const [i, k] of Object.entries(level.blocks || {})) occ.set(+i, k);
  for (const [i, k] of placed) occ.set(i, k);
  const taken = i => occ.has(i), got = new Map(level.houses.map(h => [h, new Set()]));
  const reach = new Map();
  for (const [i, k] of placed) {
    const list = serves(k, i, taken); reach.set(i, list);
    for (const j of list) if (got.has(j)) for (const c of COUNTS[k]) got.get(j).add(c);
  }
  const happy = new Map();
  for (const h of level.houses) {
    const need = level.needs?.[h], have = got.get(h);
    happy.set(h, need?.length ? need.every(n => have.has(n)) : have.size > 0);
  }
  return {got, happy, reach, all: [...happy.values()].every(Boolean), occ};
}
// every way to put the level's buildings on the free squares so that all houses are happy (up to `cap` of them).
// A building is only tried where it reaches at least one house (other buildings can only shorten its lines, never
// lengthen them), which keeps the search quick; `kit` may be given to ask about a smaller set of buildings.
export function solve(level, cap = 50, start = [], kitOver = null) {
  const kit = kitOver ? [...kitOver] : Object.entries(level.kit).flatMap(([k, n]) => Array(n).fill(k));
  for (const [, kind] of start) {
    const index = kit.indexOf(kind);
    if (index < 0) return [];
    kit.splice(index, 1);
  }
  const used = new Set([...level.houses, ...Object.keys(level.blocks || {}).map(Number), ...start.map(p => p[0])]);
  const houses = new Set(level.houses), taken = i => used.has(i);
  const cand = {};
  for (const k of new Set(kit)) cand[k] = [...Array(64).keys()].filter(i => !used.has(i) && serves(k, i, taken).some(j => houses.has(j)));
  // a quick first test at the end of each try: which houses each building would serve if the other new buildings
  // were not in the way (they can only take service away), as bits; only tries that pass it get the exact check
  const hIdx = new Map(level.houses.map((hs, x) => [hs, x])), bit = x => 2 ** x;
  const TYPES = ['cafe', 'tram', 'library', 'skate', 'stadium'];
  const reach = new Map();   // "kind:i" -> {type: bits}
  const reachOf = (kind, i) => { const key = kind + ':' + i; let r = reach.get(key); if (!r) { r = {}; let m = 0; for (const j of serves(kind, i, taken)) if (hIdx.has(j)) m += bit(hIdx.get(j)); for (const c of COUNTS[kind]) r[c] = m; reach.set(key, r); } return r; };
  const all = 2 ** level.houses.length - 1;
  const quick = list => {
    const got = {}; for (const c of TYPES) got[c] = 0;
    for (const [i, kind] of list) { const r = reachOf(kind, i); for (const c in r) got[c] |= r[c]; }
    const any = TYPES.reduce((a, c) => a | got[c], 0);
    if (!level.needs) return any === all;
    for (const [hs, x] of hIdx) { const need = level.needs[hs]; if (need?.length) { if (!need.every(n => got[n] & bit(x))) return false; } else if (!(any & bit(x))) return false; }
    return true;
  };
  const out = [], placed = [...start];
  const go = (k, from) => {
    if (out.length >= cap) return;
    if (k === kit.length) { if (quick(placed) && survey(level, placed).all) out.push(placed.slice()); return; }
    const list = cand[kit[k]];
    // identical buildings in order of squares, so that each arrangement is counted once
    const lo = k > 0 && kit[k - 1] === kit[k] ? from : 0;
    for (let x = lo; x < list.length; x++) {
      const i = list[x]; if (placed.some(p => p[0] === i)) continue;
      placed.push([i, kit[k]]); go(k + 1, x + 1); placed.pop();
    }
  };
  go(0, 0);
  return out;
}
// can the level be done with one building fewer? (then it is too easy as written)
export function redundant(level) {
  const kit = Object.entries(level.kit).flatMap(([k, n]) => Array(n).fill(k));
  return kit.some((_, x) => solve(level, 1, [], kit.filter((__, y) => y !== x)).length > 0);
}
