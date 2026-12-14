// Simba's own small chess engine: 0x88 board, alpha-beta search with
// quiescence, iterative deepening and a transposition table. It never talks to
// the page directly: the worker sends its move back, and the page plays it
// through chess.js, so every move on the board is checked by the rules library.

import {humanChoice, params as humanParams} from './human.js';
import {HUMAN_OPENINGS} from './human-openings.js';

// the first moves as people of this rating play them (src/human-openings.js), chosen as often as they are played
function humanOpening(pos, fen, rating, random) {
  const row = HUMAN_OPENINGS[rating < 1000 ? 'low' : 'mid'][fen.split(' ').slice(0, 4).join(' ')];
  if (!row) return null;
  const legal = new Set(pos.legalMoves().map(m => Position.uci(m)));
  const opts = row.split(' ').map(x => x.split(':')).filter(([u]) => legal.has(u)).map(([u, n]) => [u, +n]);
  const total = opts.reduce((a, [, n]) => a + n, 0);
  let r = random() * total;
  for (const [u, n] of opts) if ((r -= n) < 0) return u;
  return opts.at(-1)?.[0] || null;
}

const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6, BLACK = 8;
const VAL = [0, 100, 320, 330, 500, 900, 0];
const SEE_VAL = [0, 100, 320, 330, 500, 900, 20000];
const SEE_GAIN = new Int32Array(32);
const PIECE_CHARS = '.pnbrqk';
const KNIGHT = [33, 31, 18, 14, -33, -31, -18, -14];
const KING = [1, -1, 16, -16, 17, 15, -17, -15];
const ROOK_DIRS = [1, -1, 16, -16];
const BISHOP_DIRS = [17, 15, -17, -15];
const F_CAPTURE = 1, F_EP = 2, F_CASTLE = 4, F_DOUBLE = 8;
const MATE = 30000;

// PeSTO tapered evaluation (Ronald Friederich's tuned tables, published on the Chess Programming Wiki),
// listed from a8 to h1 for White: a middlegame and an endgame value for every piece on every square.
const MG_VAL = [0, 82, 337, 365, 477, 1025, 0], EG_VAL = [0, 94, 281, 297, 512, 936, 0];
const MG = {
  1: [0,0,0,0,0,0,0,0,98,134,61,95,68,126,34,-11,-6,7,26,31,65,56,25,-20,-14,13,6,21,23,12,17,-23,-27,-2,-5,12,17,6,10,-25,-26,-4,-4,-10,3,3,33,-12,-35,-1,-20,-23,-15,24,38,-22,0,0,0,0,0,0,0,0],
  2: [-167,-89,-34,-49,61,-97,-15,-107,-73,-41,72,36,23,62,7,-17,-47,60,37,65,84,129,73,44,-9,17,19,53,37,69,18,22,-13,4,16,13,28,19,21,-8,-23,-9,12,10,19,17,25,-16,-29,-53,-12,-3,-1,18,-14,-19,-105,-21,-58,-33,-17,-28,-19,-23],
  3: [-29,4,-82,-37,-25,-42,7,-8,-26,16,-18,-13,30,59,18,-47,-16,37,43,40,35,50,37,-2,-4,5,19,50,37,37,7,-2,-6,13,13,26,34,12,10,4,0,15,15,15,14,27,18,10,4,15,16,0,7,21,33,1,-33,-3,-14,-21,-13,-12,-39,-21],
  4: [32,42,32,51,63,9,31,43,27,32,58,62,80,67,26,44,-5,19,26,36,17,45,61,16,-24,-11,7,26,24,35,-8,-20,-36,-26,-12,-1,9,-7,6,-23,-45,-25,-16,-17,3,0,-5,-33,-44,-16,-20,-9,-1,11,-6,-71,-19,-13,1,17,16,7,-37,-26],
  5: [-28,0,29,12,59,44,43,45,-24,-39,-5,1,-16,57,28,54,-13,-17,7,8,29,56,47,57,-27,-27,-16,-16,-1,17,-2,1,-9,-26,-9,-10,-2,-4,3,-3,-14,2,-11,-2,-5,2,14,5,-35,-8,11,2,8,15,-3,1,-1,-18,-9,10,-15,-25,-31,-50],
  6: [-65,23,16,-15,-56,-34,2,13,29,-1,-20,-7,-8,-4,-38,-29,-9,24,2,-16,-20,6,22,-22,-17,-20,-12,-27,-30,-25,-14,-36,-49,-1,-27,-39,-46,-44,-33,-51,-14,-14,-22,-46,-44,-30,-15,-27,1,7,-8,-64,-43,-16,9,8,-15,36,12,-54,8,-28,24,14]
};
const EG = {
  1: [0,0,0,0,0,0,0,0,178,173,158,134,147,132,165,187,94,100,85,67,56,53,82,84,32,24,13,5,-2,4,17,17,13,9,-3,-7,-7,-8,3,-1,4,7,-6,1,0,-5,-1,-8,13,8,8,10,13,0,2,-7,0,0,0,0,0,0,0,0],
  2: [-58,-38,-13,-28,-31,-27,-63,-99,-25,-8,-25,-2,-9,-25,-24,-52,-24,-20,10,9,-1,-9,-19,-41,-17,3,22,22,22,11,8,-18,-18,-6,16,25,16,17,4,-18,-23,-3,-1,15,10,-3,-20,-22,-42,-20,-10,-5,-2,-20,-23,-44,-29,-51,-23,-15,-22,-18,-50,-64],
  3: [-14,-21,-11,-8,-7,-9,-17,-24,-8,-4,7,-12,-3,-13,-4,-14,2,-8,0,-1,-2,6,0,4,-3,9,12,9,14,10,3,2,-6,3,13,19,7,10,-3,-9,-12,-3,8,10,13,3,-7,-15,-14,-18,-7,-1,4,-9,-15,-27,-23,-9,-23,-5,-9,-16,-5,-17],
  4: [13,10,18,15,12,12,8,5,11,13,13,11,-3,3,8,3,7,7,7,5,4,-3,-5,-3,4,3,13,1,2,1,-1,2,3,5,8,4,-5,-6,-8,-11,-4,0,-5,-1,-7,-12,-8,-16,-6,-6,0,2,-9,-9,-11,-3,-9,2,3,-1,-5,-13,4,-20],
  5: [-9,22,22,27,27,19,10,20,-17,20,32,41,58,25,30,0,-20,6,9,49,47,35,19,9,3,22,24,45,57,40,57,36,-18,28,19,47,31,34,39,23,-16,-27,15,6,9,17,10,5,-22,-23,-30,-16,-16,-23,-36,-32,-33,-28,-22,-43,-5,-32,-20,-41],
  6: [-74,-35,-18,-18,-11,15,4,-17,-12,17,14,17,17,38,23,11,10,17,23,15,20,45,44,13,-8,22,24,27,26,33,26,3,-18,-4,21,24,27,23,9,-11,-19,-3,11,21,23,16,7,-9,-27,-11,4,13,14,4,-5,-17,-53,-34,-21,-11,-28,-14,-24,-43]
};
// 0x88 lookups for both colours, value of the piece included: PMG[colour][type][square]
const PMG = [[], []], PEG = [[], []];
for (let t = 1; t <= 6; t++) {
  for (const c of [0, 1]) { PMG[c][t] = new Int16Array(128); PEG[c][t] = new Int16Array(128); }
  for (let i = 0; i < 64; i++) {
    const rankFromTop = i >> 3, file = i & 7;
    const w = (7 - rankFromTop) * 16 + file, b = rankFromTop * 16 + file;
    PMG[0][t][w] = MG_VAL[t] + MG[t][i]; PEG[0][t][w] = EG_VAL[t] + EG[t][i];
    PMG[1][t][b] = MG_VAL[t] + MG[t][i]; PEG[1][t][b] = EG_VAL[t] + EG[t][i];
  }
}
const EV_BISHOPS = [0, 0], EV_FILES = [new Int8Array(8), new Int8Array(8)], EV_PAWNS = [[], []], EV_ROOKS = [[], []], EV_ATT = [0, 0], EV_ATTW = [0, 0], EV_BSQ = [-1, -1], EV_MAT = [0, 0];
const ATT_SCALE = [0, 0, 2, 3, 4, 4, 4, 4];
const PASS_MG = [0, 2, 5, 10, 20, 35, 55, 0], PASS_EG = [0, 5, 10, 20, 40, 70, 110, 0];
const MOB_MG = [0, 0, 4, 5, 2, 1, 0], MOB_EG = [0, 0, 4, 5, 4, 2, 0], MOB_BASE = [0, 0, 4, 6, 7, 13, 0];

// Zobrist hashing with two 32-bit halves.
let seed = 0x9e3779b9;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0; };
const Z1 = [], Z2 = [];
for (let p = 0; p < 16; p++) { Z1[p] = new Int32Array(128); Z2[p] = new Int32Array(128); for (let s = 0; s < 128; s++) { Z1[p][s] = rnd(); Z2[p][s] = rnd(); } }
const ZC1 = Array.from({length: 16}, rnd), ZC2 = Array.from({length: 16}, rnd);
const ZE1 = Array.from({length: 128}, rnd), ZE2 = Array.from({length: 128}, rnd);
const ZS1 = rnd(), ZS2 = rnd();

const CASTLE_MASK = new Uint8Array(128).fill(15);
CASTLE_MASK[4] = 15 & ~3; CASTLE_MASK[7] = 15 & ~1; CASTLE_MASK[0] = 15 & ~2;
CASTLE_MASK[116] = 15 & ~12; CASTLE_MASK[119] = 15 & ~4; CASTLE_MASK[112] = 15 & ~8;

export const sqName = s => 'abcdefgh'[s & 7] + ((s >> 4) + 1);
const nameSq = n => (n.charCodeAt(1) - 49) * 16 + (n.charCodeAt(0) - 97);

export class Position {
  constructor(fen) { this.load(fen); }
  load(fen) {
    const [placement, side, castling, ep, half] = fen.trim().split(/\s+/);
    this.board = new Uint8Array(128);
    this.kings = [0, 0];
    let rank = 7, file = 0;
    for (const c of placement) {
      if (c === '/') { rank--; file = 0; continue; }
      if (c >= '1' && c <= '8') { file += +c; continue; }
      const lower = c.toLowerCase();
      const piece = PIECE_CHARS.indexOf(lower) | (c === lower ? BLACK : 0);
      const sq = rank * 16 + file;
      this.board[sq] = piece;
      if ((piece & 7) === K) this.kings[piece & BLACK ? 1 : 0] = sq;
      file++;
    }
    this.side = side === 'b' ? 1 : 0;
    this.castle = (castling.includes('K') ? 1 : 0) | (castling.includes('Q') ? 2 : 0) | (castling.includes('k') ? 4 : 0) | (castling.includes('q') ? 8 : 0);
    this.ep = ep && ep !== '-' ? nameSq(ep) : -1;
    this.half = +half || 0;
    this.stack = [];
    this.computeHash();
    this.accInit();
  }
  // Neural accumulators, one slot per ply: make() copies the slot and put() adds or removes single pieces,
  // unmake() just steps back. Each slot holds White's view, then Black's view.
  accInit() {
    if (!NNUE.ft) { this.acc = null; return; }
    const H = NNUE.h;
    this.acc = new Float32Array(2 * H * 256); this.accTop = 0; this.accH = H;
    this.acc.set(NNUE.bias, 0); this.acc.set(NNUE.bias, H);
    for (let s = 0; s < 128; s++) { if (s & 0x88) { s += 7; continue; } if (this.board[s]) this.accPiece(this.board[s], s, 1); }
  }
  accPiece(p, s, sign) {
    const H = this.accH, ft = NNUE.ft, acc = this.acc, o = this.accTop * 2 * H;
    const t = (p & 7) - 1, white = !(p & BLACK), sq = (s >> 4) * 8 + (s & 7);
    const fw = ((white ? t : t + 6) * 64 + sq) * H, fb = ((white ? t + 6 : t) * 64 + (sq ^ 56)) * H;
    if (sign > 0) for (let i = 0; i < H; i++) { acc[o + i] += ft[fw + i]; acc[o + H + i] += ft[fb + i]; }
    else for (let i = 0; i < H; i++) { acc[o + i] -= ft[fw + i]; acc[o + H + i] -= ft[fb + i]; }
  }
  accPush() {
    const W = 2 * this.accH, o = this.accTop * W;
    if (o + 2 * W > this.acc.length) { const a = new Float32Array(this.acc.length * 2); a.set(this.acc); this.acc = a; }
    this.acc.copyWithin(o + W, o, o + W); this.accTop++;
  }
  computeHash() {
    let h1 = 0, h2 = 0;
    for (let s = 0; s < 128; s++) if (!(s & 0x88) && this.board[s]) { h1 ^= Z1[this.board[s]][s]; h2 ^= Z2[this.board[s]][s]; }
    h1 ^= ZC1[this.castle]; h2 ^= ZC2[this.castle];
    if (this.ep >= 0) { h1 ^= ZE1[this.ep]; h2 ^= ZE2[this.ep]; }
    if (this.side) { h1 ^= ZS1; h2 ^= ZS2; }
    this.h1 = h1; this.h2 = h2;
  }
  attacked(sq, by) {
    const b = this.board, col = by ? BLACK : 0;
    // Pawns
    if (by === 0) {
      if (!((sq - 15) & 0x88) && b[sq - 15] === P) return true;
      if (!((sq - 17) & 0x88) && b[sq - 17] === P) return true;
    } else {
      if (!((sq + 15) & 0x88) && b[sq + 15] === (P | BLACK)) return true;
      if (!((sq + 17) & 0x88) && b[sq + 17] === (P | BLACK)) return true;
    }
    for (const d of KNIGHT) { const t = sq + d; if (!(t & 0x88) && b[t] === (N | col)) return true; }
    for (const d of KING) { const t = sq + d; if (!(t & 0x88) && b[t] === (K | col)) return true; }
    for (const d of ROOK_DIRS) {
      let t = sq + d;
      while (!(t & 0x88)) { const p = b[t]; if (p) { if (p === (R | col) || p === (Q | col)) return true; break; } t += d; }
    }
    for (const d of BISHOP_DIRS) {
      let t = sq + d;
      while (!(t & 0x88)) { const p = b[t]; if (p) { if (p === (B | col) || p === (Q | col)) return true; break; } t += d; }
    }
    return false;
  }
  inCheck(side = this.side) { return this.attacked(this.kings[side], side ^ 1); }

  // Pseudo-legal moves as integers: from | to<<7 | promo<<14 | flags<<17
  generate(capturesOnly = false) {
    const out = [], b = this.board, us = this.side, col = us ? BLACK : 0;
    const add = (f, t, pr, fl) => out.push(f | (t << 7) | (pr << 14) | (fl << 17));
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = b[s]; if (!p || (p & BLACK) !== col) continue;
      const type = p & 7;
      if (type === P) {
        const dir = us ? -16 : 16, startRank = us ? 6 : 1, lastRank = us ? 0 : 7;
        const one = s + dir;
        if (!(one & 0x88) && !b[one]) {
          if ((one >> 4) === lastRank) { for (const pr of [Q, N, R, B]) add(s, one, pr, 0); }
          else if (!capturesOnly) {
            add(s, one, 0, 0);
            const two = one + dir;
            if ((s >> 4) === startRank && !b[two]) add(s, two, 0, F_DOUBLE);
          }
        }
        for (const d of [dir - 1, dir + 1]) {
          const t = s + d; if (t & 0x88) continue;
          if (b[t] && (b[t] & BLACK) !== col) {
            if ((t >> 4) === lastRank) { for (const pr of [Q, N, R, B]) add(s, t, pr, F_CAPTURE); }
            else add(s, t, 0, F_CAPTURE);
          } else if (t === this.ep) add(s, t, 0, F_CAPTURE | F_EP);
        }
      } else if (type === N || type === K) {
        for (const d of type === N ? KNIGHT : KING) {
          const t = s + d; if (t & 0x88) continue;
          const q = b[t];
          if (!q) { if (!capturesOnly) add(s, t, 0, 0); }
          else if ((q & BLACK) !== col) add(s, t, 0, F_CAPTURE);
        }
        if (type === K && !capturesOnly) {
          const them = us ^ 1;
          if (us === 0 && s === 4) {
            if ((this.castle & 1) && !b[5] && !b[6] && b[7] === R && !this.attacked(4, them) && !this.attacked(5, them) && !this.attacked(6, them)) add(4, 6, 0, F_CASTLE);
            if ((this.castle & 2) && !b[3] && !b[2] && !b[1] && b[0] === R && !this.attacked(4, them) && !this.attacked(3, them) && !this.attacked(2, them)) add(4, 2, 0, F_CASTLE);
          } else if (us === 1 && s === 116) {
            if ((this.castle & 4) && !b[117] && !b[118] && b[119] === (R | BLACK) && !this.attacked(116, them) && !this.attacked(117, them) && !this.attacked(118, them)) add(116, 118, 0, F_CASTLE);
            if ((this.castle & 8) && !b[115] && !b[114] && !b[113] && b[112] === (R | BLACK) && !this.attacked(116, them) && !this.attacked(115, them) && !this.attacked(114, them)) add(116, 114, 0, F_CASTLE);
          }
        }
      } else {
        const dirs = type === R ? ROOK_DIRS : type === B ? BISHOP_DIRS : KING;
        for (const d of dirs) {
          let t = s + d;
          while (!(t & 0x88)) {
            const q = b[t];
            if (!q) { if (!capturesOnly) add(s, t, 0, 0); }
            else { if ((q & BLACK) !== col) add(s, t, 0, F_CAPTURE); break; }
            t += d;
          }
        }
      }
    }
    return out;
  }

  put(s, p) { const old = this.board[s]; if (this.acc) { if (old) this.accPiece(old, s, -1); if (p) this.accPiece(p, s, 1); } if (old) { this.h1 ^= Z1[old][s]; this.h2 ^= Z2[old][s]; } this.board[s] = p; if (p) { this.h1 ^= Z1[p][s]; this.h2 ^= Z2[p][s]; } }

  // Returns false (and undoes) when the move leaves our king in check.
  make(m) {
    const from = m & 127, to = (m >> 7) & 127, promo = (m >> 14) & 7, fl = m >> 17;
    const b = this.board, us = this.side, piece = b[from];
    let captured = b[to], capSq = to;
    if (fl & F_EP) { capSq = us ? to + 16 : to - 16; captured = b[capSq]; }
    this.stack.push([m, captured, this.castle, this.ep, this.half, this.h1, this.h2]);
    if (this.acc) this.accPush();
    this.h1 ^= ZC1[this.castle]; this.h2 ^= ZC2[this.castle];
    if (this.ep >= 0) { this.h1 ^= ZE1[this.ep]; this.h2 ^= ZE2[this.ep]; }
    if (fl & F_EP) this.put(capSq, 0);
    this.put(to, promo ? (promo | (us ? BLACK : 0)) : piece);
    this.put(from, 0);
    if (fl & F_CASTLE) {
      if (to === 6) { this.put(5, R); this.put(7, 0); }
      else if (to === 2) { this.put(3, R); this.put(0, 0); }
      else if (to === 118) { this.put(117, R | BLACK); this.put(119, 0); }
      else if (to === 114) { this.put(115, R | BLACK); this.put(112, 0); }
    }
    if ((piece & 7) === K) this.kings[us] = to;
    this.castle &= CASTLE_MASK[from] & CASTLE_MASK[to];
    this.ep = (fl & F_DOUBLE) ? (from + to) >> 1 : -1;
    this.half = ((piece & 7) === P || captured) ? 0 : this.half + 1;
    this.h1 ^= ZC1[this.castle]; this.h2 ^= ZC2[this.castle];
    if (this.ep >= 0) { this.h1 ^= ZE1[this.ep]; this.h2 ^= ZE2[this.ep]; }
    this.side ^= 1; this.h1 ^= ZS1; this.h2 ^= ZS2;
    if (this.attacked(this.kings[us], us ^ 1)) { this.unmake(); return false; }
    return true;
  }
  unmake() {
    const [m, captured, castle, ep, half, h1, h2] = this.stack.pop();
    if (this.acc) this.accTop--;
    const from = m & 127, to = (m >> 7) & 127, promo = (m >> 14) & 7, fl = m >> 17;
    this.side ^= 1;
    const us = this.side, b = this.board;
    const moved = promo ? (P | (us ? BLACK : 0)) : b[to];
    b[from] = moved; b[to] = 0;
    if (fl & F_EP) b[us ? to + 16 : to - 16] = captured; else b[to] = captured;
    if (fl & F_CASTLE) {
      if (to === 6) { b[7] = R; b[5] = 0; }
      else if (to === 2) { b[0] = R; b[3] = 0; }
      else if (to === 118) { b[119] = R | BLACK; b[117] = 0; }
      else if (to === 114) { b[112] = R | BLACK; b[115] = 0; }
    }
    if ((moved & 7) === K) this.kings[us] = from;
    this.castle = castle; this.ep = ep; this.half = half; this.h1 = h1; this.h2 = h2;
  }
  makeNull() {
    this.stack.push([0, 0, this.castle, this.ep, this.half, this.h1, this.h2]);
    if (this.ep >= 0) { this.h1 ^= ZE1[this.ep]; this.h2 ^= ZE2[this.ep]; this.ep = -1; }
    this.side ^= 1; this.h1 ^= ZS1; this.h2 ^= ZS2;
  }
  unmakeNull() {
    const [, , castle, ep, half, h1, h2] = this.stack.pop();
    this.side ^= 1; this.castle = castle; this.ep = ep; this.half = half; this.h1 = h1; this.h2 = h2;
  }
  hasPieces(side) {
    const col = side ? BLACK : 0;
    for (let s = 0; s < 128; s++) { if (s & 0x88) { s += 7; continue; } const p = this.board[s]; if (p && (p & BLACK) === col && (p & 7) !== P && (p & 7) !== K) return true; }
    return false;
  }
  legalMoves() { return this.generate().filter(m => { if (this.make(m)) { this.unmake(); return true; } return false; }); }
  // Terminal checks need only one legal reply. make() already undoes illegal attempts.
  hasLegalMove() {
    for (const m of this.generate()) {
      if (!this.make(m)) continue;
      this.unmake();
      return true;
    }
    return false;
  }
  // UCI-style name, e.g. e7e8q
  static uci(m) { const promo = (m >> 14) & 7; return sqName(m & 127) + sqName((m >> 7) & 127) + (promo ? PIECE_CHARS[promo] : ''); }

  // least valuable piece of `side` attacking sq, as its square (-1 if none); sliders see through pieces already removed
  smallestAttacker(sq, side) {
    const b = this.board, col = side ? BLACK : 0;
    const pd = side ? [15, 17] : [-15, -17];
    for (const d of pd) { const t = sq + d; if (!(t & 0x88) && b[t] === (P | col)) return t; }
    for (const d of KNIGHT) { const t = sq + d; if (!(t & 0x88) && b[t] === (N | col)) return t; }
    let rook = -1, queen = -1, bishop = -1;
    for (const d of BISHOP_DIRS) {
      let t = sq + d;
      while (!(t & 0x88)) { const p = b[t]; if (p) { if (p === (B | col)) { if (bishop < 0) bishop = t; } else if (p === (Q | col)) { if (queen < 0) queen = t; } break; } t += d; }
    }
    if (bishop >= 0) return bishop;
    for (const d of ROOK_DIRS) {
      let t = sq + d;
      while (!(t & 0x88)) { const p = b[t]; if (p) { if (p === (R | col)) { if (rook < 0) rook = t; } else if (p === (Q | col)) { if (queen < 0) queen = t; } break; } t += d; }
    }
    if (rook >= 0) return rook;
    if (queen >= 0) return queen;
    for (const d of KING) { const t = sq + d; if (!(t & 0x88) && b[t] === (K | col)) return t; }
    return -1;
  }
  // static exchange evaluation: what the capture sequence on the target square wins or loses
  see(m) {
    const from = m & 127, to = (m >> 7) & 127, fl = m >> 17, promo = (m >> 14) & 7;
    const b = this.board, saved = [];
    let victim = fl & F_EP ? P : b[to] & 7;
    const gain = SEE_GAIN;
    let d = 0;
    gain[0] = SEE_VAL[victim] + (promo ? SEE_VAL[promo] - SEE_VAL[P] : 0);
    let onSq = promo ? promo : b[from] & 7;
    saved.push(from, b[from]); b[from] = 0;
    if (fl & F_EP) { const cs = this.side ? to + 16 : to - 16; saved.push(cs, b[cs]); b[cs] = 0; }
    let side = this.side ^ 1;
    while (d < 31) {
      const att = this.smallestAttacker(to, side);
      if (att < 0) break;
      d++;
      gain[d] = SEE_VAL[onSq] - gain[d - 1];
      onSq = b[att] & 7;
      saved.push(att, b[att]); b[att] = 0;
      side ^= 1;
    }
    for (let i = saved.length - 2; i >= 0; i -= 2) b[saved[i]] = saved[i + 1];
    while (d > 0) { gain[d - 1] = -Math.max(-gain[d - 1], gain[d]); d--; }
    return gain[0];
  }
  // The neural evaluation: both sides' accumulators are rebuilt from the pieces on the board, then one layer on top.
  nnueEvaluate() {
    const b = this.board, H = NNUE.h;
    if (!this.acc || this.accH !== H) this.accInit();
    let pawnsW = 0, pawnsB = 0, pieces = 0, pw = -1, pb = -1, kpkWin = 0;
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = b[s]; if (!p) continue;
      const t = p & 7;
      if (t === P) { if (p & BLACK) { pawnsB++; pb = s; } else { pawnsW++; pw = s; } } else if (t !== K) pieces++;
    }
    const o = this.accTop * 2 * H, acc = this.acc;
    // king and pawn against king stays exact
    if (!pieces && pawnsW + pawnsB === 1 && FLAGS.kpk) {
      const c = pawnsW ? 0 : 1, to64 = s => (s >> 4) * 8 + (s & 7);
      if (!kpkWins(c === 0, !this.side, to64(this.kings[c]), to64(this.kings[c ^ 1]), to64(c ? pb : pw))) return 0;
      kpkWin = (c === 0) === !this.side ? 1 : -1;
    }
    const uo = this.side ? o + H : o, to = this.side ? o : o + H, out = NNUE.out;
    let v = NNUE.outBias;
    for (let i = 0; i < H; i++) {
      const a = acc[uo + i], c = acc[to + i];
      v += out[i] * (a < 0 ? 0 : a > 1 ? 1 : a) + out[H + i] * (c < 0 ? 0 : c > 1 ? 1 : c);
    }
    if (!pieces && !pawnsW && !pawnsB) return 0;
    if (kpkWin) v = kpkWin > 0 ? Math.max(v, 500) : Math.min(v, -500);
    return v | 0;
  }
  evaluate() {
    if (NNUE.ft) return this.nnueEvaluate();
    const b = this.board;
    let mg = 0, eg = 0, phase = 0;
    const bishops = EV_BISHOPS; bishops[0] = bishops[1] = 0;
    const pawnFiles = EV_FILES; pawnFiles[0].fill(0); pawnFiles[1].fill(0);
    const pawns = EV_PAWNS, rooks = EV_ROOKS; pawns[0].length = pawns[1].length = rooks[0].length = rooks[1].length = 0;
    const kingZone = this.kings;
    const attackers = EV_ATT, attackWeight = EV_ATTW; attackers[0] = attackers[1] = attackWeight[0] = attackWeight[1] = 0;
    const bishopSq = EV_BSQ; bishopSq[0] = bishopSq[1] = -1;
    const material = EV_MAT; material[0] = material[1] = 0;
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = b[s]; if (!p) continue;
      const c = p & BLACK ? 1 : 0, t = p & 7, sign = c ? -1 : 1;
      mg += sign * PMG[c][t][s]; eg += sign * PEG[c][t][s];
      if (t === K) continue;
      if (t === P) { pawnFiles[c][s & 7]++; pawns[c].push(s); continue; }
      material[c] += VAL[t];
      if (t === B) { bishops[c]++; bishopSq[c] = s; }
      else if (t === R) rooks[c].push(s);
      phase += t === Q ? 4 : t === R ? 2 : 1;
      // mobility and pressure near the enemy king
      const ek = kingZone[c ^ 1], ekf = ek & 7, ekr = ek >> 4;
      let mob = 0, near = 0;
      if (t === N) {
        for (const d of KNIGHT) { const q = s + d; if (q & 0x88) continue; const o = b[q]; if (!o || (o & BLACK ? 1 : 0) !== c) { mob++; if (Math.abs((q & 7) - ekf) <= 1 && Math.abs((q >> 4) - ekr) <= 1) near++; } }
      } else {
        const dirs = t === B ? BISHOP_DIRS : t === R ? ROOK_DIRS : KING;
        for (const d of dirs) {
          let q = s + d;
          while (!(q & 0x88)) {
            const o = b[q];
            if (o && (o & BLACK ? 1 : 0) === c) break;
            mob++; if (Math.abs((q & 7) - ekf) <= 1 && Math.abs((q >> 4) - ekr) <= 1) near++;
            if (o) break;
            q += d;
          }
        }
      }
      mg += sign * EW.mobMg * MOB_MG[t] * (mob - MOB_BASE[t]); eg += sign * EW.mobEg * MOB_EG[t] * (mob - MOB_BASE[t]);
      if (near) { attackers[c]++; attackWeight[c] += near * (t === Q ? 4 : t === R ? 3 : 2); }
    }
    for (let c = 0; c < 2; c++) {
      const sign = c ? -1 : 1, own = pawnFiles[c], opp = pawnFiles[c ^ 1];
      if (bishops[c] > 1) { mg += sign * 30 * EW.pair; eg += sign * 50 * EW.pair; }
      for (let f = 0; f < 8; f++) {
        if (own[f] > 1) { mg -= sign * 8 * EW.doubled * (own[f] - 1); eg -= sign * 18 * EW.doubled * (own[f] - 1); }
        if (own[f] && !(f > 0 && own[f - 1]) && !(f < 7 && own[f + 1])) { mg -= sign * 8 * EW.isolated * own[f]; eg -= sign * 12 * EW.isolated * own[f]; }
      }
      // passed pawns: no enemy pawn ahead on this or a neighbouring file; better with the road clear
      for (const s of pawns[c]) {
        const f = s & 7, r = s >> 4, adv = c ? 7 - r : r;
        let passed = true;
        for (const e of pawns[c ^ 1]) {
          const ef = e & 7, er = e >> 4;
          if (Math.abs(ef - f) <= 1 && (c ? er < r : er > r)) { passed = false; break; }
        }
        if (passed) {
          mg += sign * EW.passMg * PASS_MG[adv];
          let bonus = PASS_EG[adv];
          const front = s + (c ? -16 : 16);
          if (!(front & 0x88) && b[front]) bonus >>= 1;
          // the enemy king too far to catch it
          const ek = this.kings[c ^ 1], promo = c ? f : 112 + f;
          const kd = Math.max(Math.abs((ek & 7) - f), Math.abs((ek >> 4) - (promo >> 4)));
          bonus += Math.max(0, kd - (7 - adv)) * 8;
          eg += sign * EW.passEg * bonus;
        }
      }
      for (const s of rooks[c]) {
        const f = s & 7;
        if (!own[f]) { const bonus = (opp[f] ? 12 : 25) * EW.rookFile; mg += sign * bonus; eg += sign * bonus * .5; }
        const r = s >> 4; if (r === (c ? 1 : 6)) { mg += sign * 12; eg += sign * 20; }
      }
      // king shelter in the middlegame
      const k = this.kings[c], kf = k & 7, dir = c ? -16 : 16;
      let shield = 0;
      for (let df = -1; df <= 1; df++) {
        const f = kf + df; if (f < 0 || f > 7) continue;
        let found = false;
        for (let step = 1; step <= 2; step++) { const sq = k + df + dir * step; if (!(sq & 0x88) && b[sq] === (P | (c ? BLACK : 0))) { shield += step === 1 ? 14 : 7; found = true; break; } }
        if (!found && !own[f]) shield -= opp[f] ? 10 : 18;
      }
      mg += sign * EW.shield * shield;
      // pieces swarming around this side's king
      const them = c ^ 1;
      if (attackers[them] >= 2) mg -= sign * EW.attack * Math.min(500, attackWeight[them] * attackWeight[them] * ATT_SCALE[Math.min(7, attackers[them])] / 4);
    }
    phase = Math.min(phase, 24);
    // Mop-up: with a clear material lead and few pieces left, drive the other king to the edge.
    if (phase <= 8 && Math.abs(eg) > 350) {
      const strong = eg > 0 ? 0 : 1, weak = strong ^ 1, sign = strong ? -1 : 1;
      const wk = this.kings[weak], sk = this.kings[strong];
      const wf = wk & 7, wr = wk >> 4, sf = sk & 7, sr = sk >> 4;
      const edge = Math.max(3 - wf, wf - 4) + Math.max(3 - wr, wr - 4);
      const close = 14 - (Math.abs(wf - sf) + Math.abs(wr - sr));
      eg += sign * (edge * 14 + close * 6);
    }
    let score = (mg * phase + eg * (24 - phase)) / 24;
    // king and pawn against king is known exactly: a dead draw scores nothing, a win keeps a clear plus
    if (phase === 0 && pawns[0].length + pawns[1].length === 1 && FLAGS.kpk) {
      const c = pawns[0].length ? 0 : 1, to64 = s => (s >> 4) * 8 + (s & 7);
      if (!kpkWins(c === 0, !this.side, to64(this.kings[c]), to64(this.kings[c ^ 1]), to64(pawns[c][0]))) return 0;
      score = c ? Math.min(score, -500) : Math.max(score, 500);
    }
    // drawish endgames
    if (!pawns[0].length && !pawns[1].length && phase <= 1) score /= 8;
    else {
      const strong = score > 0 ? 0 : 1;
      // the side ahead has no pawns and only a minor piece more: hard to win
      if (!pawns[strong].length && material[strong] - material[strong ^ 1] <= 330) score /= 4;
      // opposite-coloured bishops with nothing else but pawns
      else if (bishops[0] === 1 && bishops[1] === 1 && material[0] === VAL[B] && material[1] === VAL[B]
        && ((((bishopSq[0] >> 4) + (bishopSq[0] & 7)) & 1) !== (((bishopSq[1] >> 4) + (bishopSq[1] & 7)) & 1))) score /= 2;
    }
    return ((this.side ? -score : score) + 12) | 0; // small bonus for the side to move
  }
}

// ---------- king and pawn against king: an exact table, built once on first use ----------
// Index: side to move, strong king, weak king, pawn (the pawn's side is always seen as White moving up the board).
// 1 = draw, 2 = win for the pawn's side. Built by working backwards from promotions, stalemates and lost pawns.
let KPK = null;
export const FLAGS = {kpk: true};
// ---------- the neural evaluation (scripts/nnue-train.py); off until weights are loaded ----------
export const NNUE = {ft: null, bias: null, out: null, outBias: 0, h: 0};
export function setNNUE(net) {
  if (!net) { NNUE.ft = null; return; }
  NNUE.h = net.hidden; NNUE.ft = Float32Array.from(net.ft); NNUE.bias = Float32Array.from(net.ftBias);
  NNUE.out = Float32Array.from(net.out); NNUE.outBias = net.outBias;
  NNUE.accW = new Float32Array(net.hidden); NNUE.accB = new Float32Array(net.hidden);
}
const kIdx = (stm, wk, bk, p) => ((stm * 64 + wk) * 64 + bk) * 64 + p;
const kDist = (a, b) => Math.max(Math.abs((a & 7) - (b & 7)), Math.abs((a >> 3) - (b >> 3)));
function buildKPK() {
  const DRAW = 1, WIN = 2, INVALID = 4, OPEN = 8, t = new Uint8Array(2 * 64 * 64 * 64);
  const kingMoves = Array.from({length: 64}, (_, s) => { const r = []; for (let d = 0; d < 64; d++) if (d !== s && kDist(s, d) === 1) r.push(d); return r; });
  const pawnHits = (p, sq) => (sq >> 3) === (p >> 3) + 1 && Math.abs((sq & 7) - (p & 7)) === 1;
  const todo = [];
  for (let stm = 0; stm < 2; stm++) for (let wk = 0; wk < 64; wk++) for (let bk = 0; bk < 64; bk++) for (let p = 0; p < 64; p++) {
    const i = kIdx(stm, wk, bk, p), pr = p >> 3;
    if (pr < 1 || pr > 6 || kDist(wk, bk) <= 1 || wk === p || bk === p || (stm === 0 && pawnHits(p, bk))) { t[i] = INVALID; continue; }
    if (stm === 0) {
      // promotion next move, and the new queen cannot simply be taken
      if (pr === 6 && wk !== p + 8 && (kDist(bk, p + 8) > 1 || kDist(wk, p + 8) === 1)) { t[i] = WIN; continue; }
    } else {
      // the pawn falls, or the weak king has no move at all (stalemate)
      if (kDist(bk, p) === 1 && kDist(wk, p) > 1) { t[i] = DRAW; continue; }
      let any = false; for (const d of kingMoves[bk]) if (kDist(d, wk) > 1 && !pawnHits(p, d)) { any = true; break; }
      if (!any && !pawnHits(p, bk)) { t[i] = DRAW; continue; }
    }
    todo.push(i);
  }
  for (const i of todo) t[i] = OPEN;
  for (let changed = true; changed;) {
    changed = false;
    for (const i of todo) {
      if (t[i] !== OPEN) continue;
      const p = i & 63, bk = (i >> 6) & 63, wk = (i >> 12) & 63, stm = i >> 18;
      let r = 0;
      if (stm === 0) {
        for (const d of kingMoves[wk]) r |= t[kIdx(1, d, bk, p)];
        if ((p >> 3) < 6 && p + 8 !== wk && p + 8 !== bk) {
          r |= t[kIdx(1, wk, bk, p + 8)];
          if ((p >> 3) === 1 && p + 16 !== wk && p + 16 !== bk) r |= t[kIdx(1, wk, bk, p + 16)];
        }
        if (r & WIN) { t[i] = WIN; changed = true; } else if (!(r & OPEN)) { t[i] = DRAW; changed = true; }
      } else {
        for (const d of kingMoves[bk]) r |= t[kIdx(0, wk, d, p)];
        if (r & DRAW) { t[i] = DRAW; changed = true; } else if (!(r & OPEN)) { t[i] = WIN; changed = true; }
      }
    }
  }
  for (const i of todo) if (t[i] === OPEN) t[i] = DRAW;
  return t;
}
// squares are 0..63 from a1; `strongWhite` says whose pawn it is. Returns true when the pawn's side wins.
export function kpkWins(strongWhite, whiteToMove, strongK, weakK, pawn) {
  if (!KPK) KPK = buildKPK();
  const f = sq => strongWhite ? sq : sq ^ 56;
  return KPK[kIdx(strongWhite === whiteToMove ? 0 : 1, f(strongK), f(weakK), f(pawn))] === 2;
}

// ---------- a small opening book, so Simba's games do not all start alike ----------
// multipliers on the hand-written evaluation terms; test/tune.mjs fits them to game results (1 = the original value)
export const EW = {mobMg: 1, mobEg: 1, pair: 1, doubled: 1, isolated: 1, passMg: 1, passEg: 1, rookFile: 1, shield: 1, attack: 1};
export const BOOK_LINES = [
  // v179: more of what club children meet (Italian, Four Knights, Petrov, London, French and Caro advance, and more)
  'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 d2d3 g8f6 c2c3 d7d6', 'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 d2d3 f8c5', 'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 f3g5 d7d5 e4d5 c6a5', 'e2e4 e7e5 g1f3 b8c6 b1c3 g8f6 f1b5 f8b4 e1g1 e8g8', 
  'e2e4 e7e5 g1f3 b8c6 b1c3 g8f6 d2d4 e5d4 f3d4 f8b4', 'e2e4 e7e5 g1f3 g8f6 f3e5 d7d6 e5f3 f6e4 d2d4 d6d5', 'e2e4 e7e5 g1f3 d7d6 d2d4 e5d4 f3d4 g8f6 b1c3 f8e7', 
  'e2e4 e7e5 g1f3 b8c6 f1b5 g8f6 e1g1 f6e4 d2d4 e4d6', 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 d7d6', 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5c6 d7c6 e1g1 f7f6', 
  'e2e4 c7c5 c2c3 g8f6 e4e5 f6d5 d2d4 c5d4', 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 g7g6', 'e2e4 c7c5 g1f3 e7e6 d2d4 c5d4 f3d4 b8c6', 'e2e4 e7e6 d2d4 d7d5 e4e5 c7c5 c2c3 b8c6 g1f3 d8b6', 
  'e2e4 e7e6 d2d4 d7d5 e4d5 e6d5 g1f3 g8f6', 'e2e4 e7e6 d2d4 d7d5 b1d2 g8f6 e4e5 f6d7', 'e2e4 c7c6 d2d4 d7d5 e4e5 c8f5 g1f3 e7e6', 'e2e4 c7c6 d2d4 d7d5 e4d5 c6d5 f1d3 b8c6 c2c3 g8f6', 
  'e2e4 d7d5 e4d5 g8f6 d2d4 f6d5 g1f3 g7g6', 'e2e4 d7d6 d2d4 g8f6 b1c3 g7g6 g1f3 f8g7', 'd2d4 d7d5 c1f4 g8f6 e2e3 c7c5 c2c3 b8c6 g1f3', 'd2d4 g8f6 g1f3 g7g6 c1f4 f8g7 e2e3 e8g8', 
  'd2d4 d7d5 c2c4 d5c4 g1f3 g8f6 e2e3 e7e6 f1c4 c7c5', 'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c4d5 e6d5 c1g5 f8e7', 'd2d4 g8f6 c2c4 e7e6 g1f3 b7b6 g2g3 c8b7 f1g2 f8e7', 
  'd2d4 g8f6 c2c4 g7g6 b1c3 d7d5 c4d5 f6d5 e2e4 d5c3 b2c3 f8g7', 'd2d4 f7f5 g2g3 g8f6 f1g2 e7e6 g1f3 f8e7', 'd2d4 d7d5 g1f3 g8f6 e2e3 e7e6 f1d3 c7c5 c2c3', 
  'c2c4 c7c5 g1f3 g8f6 b1c3 b8c6 g2g3 g7g6', 'g1f3 g8f6 c2c4 e7e6 g2g3 d7d5 f1g2 f8e7 e1g1 e8g8', 'e2e4 e7e5 b1c3 b8c6 f1c4 g8f6 d2d3 f8c5',
  'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6', 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6', 'e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6',
  'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6', 'e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g8f6', 'e2e4 c7c5 b1c3 b8c6 g2g3 g7g6',
  'e2e4 e7e6 d2d4 d7d5 b1c3 g8f6', 'e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5', 'e2e4 d7d5 e4d5 d8d5 b1c3 d5a5',
  'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7', 'd2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3 d5c4', 'd2d4 g8f6 c2c4 e7e6 g1f3 d7d5',
  'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6', 'd2d4 g8f6 c2c4 e7e6 b1c3 f8b4', 'd2d4 d7d5 g1f3 g8f6 c1f4 e7e6 e2e3',
  'c2c4 e7e5 b1c3 g8f6 g1f3 b8c6', 'c2c4 g8f6 b1c3 e7e6 e2e4 d7d5', 'g1f3 d7d5 g2g3 g8f6 f1g2 e7e6 e1g1',
  'e2e4 e7e5 b1c3 g8f6 f2f4 d7d5', 'e2e4 g7g6 d2d4 f8g7 b1c3 d7d6',
  'e2e4 e7e5 g1f3 g8f6 f3e5 d7d6 e5f3 f6e4', 'e2e4 e7e5 g1f3 b8c6 f1b5 g8f6 e1g1 f6e4', 'e2e4 c7c5 g1f3 e7e6 d2d4 c5d4 f3d4 a7a6',
  'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 g7g6', 'e2e4 e7e6 d2d4 d7d5 e4e5 c7c5 c2c3 b8c6', 'e2e4 c7c6 d2d4 d7d5 e4e5 c8f5 g1f3 e7e6',
  'd2d4 d7d5 c2c4 d5c4 g1f3 g8f6 e2e3 e7e6', 'd2d4 g8f6 c2c4 e7e6 g1f3 b7b6 g2g3 c8a6', 'd2d4 g8f6 c2c4 c7c5 d4d5 e7e6 b1c3 e6d5',
  'd2d4 f7f5 g2g3 g8f6 f1g2 g7g6', 'c2c4 c7c5 g1f3 g8f6 b1c3 b8c6', 'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 d2d3 f8e7',
  'e2e4 d7d6 d2d4 g8f6 b1c3 g7g6 f2f4 f8g7', 'd2d4 d7d5 c2c4 e7e6 b1c3 c7c5 c4d5 e6d5', 'e2e4 e7e5 f2f4 e5f4 g1f3 g7g5',
  'e2e4 c7c5 c2c3 g8f6 e4e5 f6d5 d2d4 c5d4', 'g1f3 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6', 'd2d4 g8f6 g1f3 e7e6 c1g5 h7h6',
  'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 d7d6', 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5c6 d7c6 e1g1 f7f6',
  'e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 f8c5 d4b3 c5b6', 'e2e4 e7e5 g1f3 b8c6 b1c3 g8f6 f1b5 f8b4',
  'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 c1e3 e7e5', 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 f1e2 e7e5',
  'e2e4 c7c5 g1f3 b8c6 f1b5 g7g6 e1g1 f8g7', 'e2e4 c7c5 g1f3 e7e6 d2d4 c5d4 f3d4 b8c6 b1c3 d8c7',
  'e2e4 e7e6 d2d4 d7d5 b1d2 g8f6 e4e5 f6d7', 'e2e4 e7e6 d2d4 d7d5 b1c3 f8b4 e4e5 c7c5',
  'e2e4 c7c6 d2d4 d7d5 b1d2 d5e4 d2e4 c8f5 e4g3 f5g6', 'e2e4 g8f6 e4e5 f6d5 d2d4 d7d6 g1f3',
  'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c4d5 e6d5 c1g5 c7c6', 'd2d4 d7d5 c2c4 c7c6 g1f3 g8f6 e2e3 e7e6 b1c3 b8d7',
  'd2d4 g8f6 c2c4 g7g6 b1c3 d7d5 c4d5 f6d5 e2e4 d5c3 b2c3 f8g7', 'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8 f1e2 e7e5',
  'd2d4 g8f6 c2c4 e7e6 b1c3 f8b4 e2e3 e8g8 f1d3 d7d5', 'd2d4 g8f6 c2c4 e7e6 g2g3 d7d5 f1g2 f8e7 g1f3 e8g8',
  'd2d4 d7d5 c1f4 g8f6 e2e3 c7c5 c2c3 b8c6', 'c2c4 e7e5 g2g3 g8f6 f1g2 d7d5 c4d5 f6d5',
  'c2c4 c7c5 b1c3 b8c6 g2g3 g7g6 f1g2 f8g7', 'g1f3 g8f6 g2g3 g7g6 f1g2 f8g7 e1g1 e8g8 d2d3 d7d6',
  'e2e4 e7e5 g1f3 d7d6 d2d4 g8f6 b1c3 b8d7', 'd2d4 e7e6 c2c4 f8b4 c1d2 d8e7',
  // 293 more main lines (scripts/book-build.mjs: every move checked for legality, the final position checked by Stockfish)
  ...'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 d7d6 c2c3 e8g8|e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f6e4 d2d4 b7b5 a4b3 d7d5 d4e5 c8e6|e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5c6 d7c6 e1g1 f7f6 d2d4 e5d4 f3d4 c6c5|e2e4 e7e5 g1f3 b8c6 f1b5 g8f6 e1g1 f6e4 d2d4 e4d6 b5c6 d7c6 d4e5 d6f5|e2e4 e7e5 g1f3 b8c6 f1b5 g8f6 d2d3 f8c5 c2c3 e8g8 e1g1 d7d6|e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 e8g8 c2c3 d7d5|e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 d7d6 c2c3 c8d7 d2d4 g8e7|e2e4 e7e5 g1f3 b8c6 f1b5 f8c5 c2c3 g8f6 d2d4 c5b6|e2e4 e7e5 g1f3 b8c6 f1b5 f7f5 b1c3 f5e4 c3e4 d7d5|e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 d2d3 b7b5 a4b3 f8c5|e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 b7b5 a4b3 c8b7 d2d3 f8e7|e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8c5 c2c3 b7b5 a4b3 d7d6|e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d3 d7d6 e1g1 e8g8 f1e1 a7a6|e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d4 e5d4 c3d4 c5b4 c1d2 b4d2 b1d2 d7d5|e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 b2b4 c5b4 c2c3 b4a5 d2d4 e5d4 e1g1|e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 d2d3 f8e7 e1g1 e8g8 f1e1 d7d6|e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 f3g5 d7d5 e4d5 c6a5 c4b5 c7c6 d5c6 b7c6|e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 d2d4 e5d4 e1g1 f6e4 f1e1 d7d5 c4d5 d8d5 b1c3 d5a5|e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 d2d3 g8f6 b1c3 d7d6 c1g5 h7h6|e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 e1g1 g8f6 d2d3 d7d6 c2c3 a7a6|e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 f8c5 c1e3 d8f6 c2c3 g8e7|e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6 d4c6 b7c6 e4e5 d8e7 d1e2 f6d5|e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f1c4 g8f6 e4e5 d7d5 c4b5 f6e4|e2e4 e7e5 g1f3 b8c6 b1c3 g8f6 f1b5 f8b4 e1g1 e8g8 d2d3 d7d6|e2e4 e7e5 g1f3 b8c6 b1c3 g8f6 d2d4 e5d4 f3d4 f8b4 d4c6 b7c6 f1d3 d7d5|e2e4 e7e5 g1f3 b8c6 c2c3 g8f6 d2d4 f6e4 d4d5 c6e7 f3e5 e7g6|e2e4 e7e5 g1f3 g8f6 f3e5 d7d6 e5f3 f6e4 d2d4 d6d5 f1d3 b8c6 e1g1 f8e7|e2e4 e7e5 g1f3 g8f6 f3e5 d7d6 e5f3 f6e4 b1c3 e4c3 d2c3 f8e7|e2e4 e7e5 g1f3 g8f6 d2d4 f6e4 f1d3 d7d5 f3e5 b8d7|e2e4 e7e5 g1f3 d7d6 d2d4 e5d4 f3d4 g8f6 b1c3 f8e7|e2e4 e7e5 g1f3 d7d6 d2d4 g8f6 b1c3 b8d7 f1c4 f8e7 e1g1 e8g8|e2e4 e7e5 b1c3 g8f6 f1c4 b8c6 d2d3 f8b4 c1g5 h7h6|e2e4 e7e5 b1c3 g8f6 f2f4 d7d5 f4e5 f6e4 g1f3 f8e7|e2e4 e7e5 b1c3 b8c6 g2g3 g7g6 f1g2 f8g7 d2d3 d7d6|e2e4 e7e5 f1c4 g8f6 d2d3 c7c6 g1f3 d7d5 c4b3 f8d6|e2e4 e7e5 f2f4 d7d5 e4d5 e5e4 d2d3 g8f6 d3e4 f6e4|e2e4 e7e5 f2f4 f8c5 g1f3 d7d6 c2c3 g8f6|e2e4 e7e5 d2d4 e5d4 d1d4 b8c6 d4e3 g8f6 b1c3 f8b4|e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 c1e3 e7e5 d4b3 c8e6|e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 c1g5 e7e6 f2f4 f8e7 d1f3 d8c7|e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 f1e2 e7e5 d4b3 f8e7 e1g1 e8g8|e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 f1c4 e7e6 c4b3 b7b5|e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 f2f3 e7e5 d4b3 c8e6 c1e3 f8e7|e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 h2h3 e7e5 d4e2 h7h5|e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 g7g6 c1e3 f8g7 f2f3 e8g8 d1d2 b8c6|e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 g7g6 f1e2 f8g7 e1g1 e8g8 c1e3 b8c6|e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 b8c6 c1g5 e7e6 d1d2 a7a6 e1c1 c8d7|e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 b8c6 f1c4 e7e6 c1e3 f8e7|e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 e7e6 f1e2 f8e7 e1g1 e8g8 f2f4 b8c6|e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 e7e6 g2g4 h7h6 h2h4 b8c6|e2e4 c7c5 g1f3 d7d6 f1b5 c8d7 b5d7 d8d7 c2c4 b8c6 b1c3 g8f6|e2e4 c7c5 g1f3 d7d6 f1b5 b8d7 d2d4 c5d4 d1d4 a7a6|e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g8f6 b1c3 e7e5 d4b5 d7d6 c1g5 a7a6 b5a3 b7b5|e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g7g6 b1c3 f8g7 c1e3 g8f6 f1c4 e8g8|e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g7g6 c2c4 f8g7 c1e3 g8f6 b1c3 e8g8|e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 e7e5 d4b5 d7d6 b1c3 a7a6 b5a3 b7b5|e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g8f6 b1c3 d7d6 c1g5 e7e6 d1d2 f8e7|e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 d8c7 b1c3 e7e6 c1e3 a7a6|e2e4 c7c5 g1f3 b8c6 f1b5 g7g6 e1g1 f8g7 f1e1 e7e5 b5c6 d7c6|e2e4 c7c5 g1f3 b8c6 f1b5 e7e6 e1g1 g8e7 f1e1 a7a6 b5f1 d7d5|e2e4 c7c5 g1f3 e7e6 d2d4 c5d4 f3d4 a7a6 f1d3 g8f6 e1g1 d8c7|e2e4 c7c5 g1f3 e7e6 d2d4 c5d4 f3d4 b8c6 b1c3 d8c7 c1e3 a7a6 d1d2 g8f6|e2e4 c7c5 g1f3 e7e6 d2d4 c5d4 f3d4 g8f6 b1c3 d7d6 f1e2 a7a6|e2e4 c7c5 g1f3 e7e6 d2d4 c5d4 f3d4 a7a6 b1c3 d8c7 f1d3 g8f6|e2e4 c7c5 g1f3 e7e6 c2c3 g8f6 e4e5 f6d5 d2d4 c5d4 c3d4 d7d6|e2e4 c7c5 g1f3 g7g6 d2d4 c5d4 f3d4 f8g7 b1c3 b8c6 c1e3 g8f6|e2e4 c7c5 c2c3 g8f6 e4e5 f6d5 d2d4 c5d4 g1f3 b8c6 c3d4 d7d6|e2e4 c7c5 c2c3 d7d5 e4d5 d8d5 d2d4 g8f6 g1f3 c8g4 f1e2 e7e6|e2e4 c7c5 b1c3 b8c6 g2g3 g7g6 f1g2 f8g7 d2d3 d7d6 c1e3 e7e6|e2e4 c7c5 b1c3 b8c6 f2f4 g7g6 g1f3 f8g7 f1b5 c6d4|e2e4 c7c5 b1c3 e7e6 g2g3 d7d5 e4d5 e6d5 f1g2 g8f6|e2e4 c7c5 b1c3 d7d6 f2f4 b8c6 g1f3 g7g6 f1c4 f8g7|e2e4 c7c5 d2d4 c5d4 c2c3 d4c3 b1c3 b8c6 g1f3 d7d6 f1c4 e7e6|e2e4 c7c5 d2d4 c5d4 c2c3 g8f6 e4e5 f6d5 g1f3 b8c6|e2e4 c7c5 f2f4 d7d5 e4d5 g8f6 f1b5 c8d7|e2e4 c7c5 b2b3 b8c6 c1b2 e7e5 f1b5 g8e7|e2e4 e7e6 d2d4 d7d5 b1c3 f8b4 e4e5 c7c5 a2a3 b4c3 b2c3 g8e7 d1g4 d8c7|e2e4 e7e6 d2d4 d7d5 b1c3 f8b4 e4e5 c7c5 a2a3 b4c3 b2c3 g8e7 g1f3 b8c6|e2e4 e7e6 d2d4 d7d5 b1c3 g8f6 c1g5 f8e7 e4e5 f6d7 g5e7 d8e7 f2f4 e8g8|e2e4 e7e6 d2d4 d7d5 b1c3 g8f6 e4e5 f6d7 f2f4 c7c5 g1f3 b8c6 c1e3 c5d4|e2e4 e7e6 d2d4 d7d5 b1c3 g8f6 c1g5 d5e4 c3e4 f8e7 g5f6 e7f6|e2e4 e7e6 d2d4 d7d5 b1c3 d5e4 c3e4 b8d7 g1f3 g8f6 e4f6 d7f6|e2e4 e7e6 d2d4 d7d5 b1d2 g8f6 e4e5 f6d7 f1d3 c7c5 c2c3 b8c6 g1e2 c5d4|e2e4 e7e6 d2d4 d7d5 b1d2 c7c5 e4d5 e6d5 g1f3 b8c6 f1b5 f8d6|e2e4 e7e6 d2d4 d7d5 b1d2 c7c5 g1f3 c5d4 e4d5 d8d5 f1c4 d5d6|e2e4 e7e6 d2d4 d7d5 b1d2 f8e7 g1f3 g8f6 e4e5 f6d7 f1d3 c7c5|e2e4 e7e6 d2d4 d7d5 e4e5 c7c5 c2c3 b8c6 g1f3 d8b6 a2a3 g8h6|e2e4 e7e6 d2d4 d7d5 e4e5 c7c5 c2c3 b8c6 g1f3 c8d7 f1e2 g8e7|e2e4 e7e6 d2d4 d7d5 e4e5 c7c5 c2c3 d8b6 g1f3 c8d7 f1e2 d7b5|e2e4 e7e6 d2d4 d7d5 e4d5 e6d5 g1f3 g8f6 f1d3 f8d6 e1g1 e8g8|e2e4 e7e6 d2d3 d7d5 b1d2 g8f6 g1f3 c7c5 g2g3 b8c6 f1g2 f8e7|e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5 e4g3 f5g6 h2h4 h7h6 g1f3 b8d7|e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 b8d7 g1f3 g8f6 e4f6 d7f6|e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 g8f6 e4f6 e7f6 c2c3 f8d6|e2e4 c7c6 d2d4 d7d5 e4e5 c8f5 g1f3 e7e6 f1e2 c6c5 c1e3 b8d7|e2e4 c7c6 d2d4 d7d5 e4e5 c8f5 b1c3 e7e6 g2g4 f5g6 g1e2 c6c5|e2e4 c7c6 d2d4 d7d5 e4e5 c6c5 d4c5 e7e6 c1e3 b8d7|e2e4 c7c6 d2d4 d7d5 e4d5 c6d5 c2c4 g8f6 b1c3 e7e6 g1f3 f8e7|e2e4 c7c6 d2d4 d7d5 e4d5 c6d5 c2c4 g8f6 b1c3 b8c6 g1f3 c8g4|e2e4 c7c6 d2d4 d7d5 e4d5 c6d5 f1d3 b8c6 c2c3 g8f6 c1f4 c8g4|e2e4 c7c6 d2d4 d7d5 f2f3 e7e6 b1c3 f8b4 c1f4 g8f6|e2e4 c7c6 b1c3 d7d5 g1f3 c8g4 h2h3 g4f3 d1f3 e7e6|e2e4 c7c6 d2d4 d7d5 b1d2 d5e4 d2e4 c8f5 e4g3 f5g6 g1f3 b8d7|e2e4 d7d5 e4d5 d8d5 b1c3 d5a5 d2d4 g8f6 g1f3 c7c6 f1c4 c8f5|e2e4 d7d5 e4d5 d8d5 b1c3 d5d6 d2d4 g8f6 g1f3 a7a6|e2e4 d7d5 e4d5 g8f6 d2d4 f6d5 g1f3 g7g6 f1e2 f8g7|e2e4 d7d5 e4d5 d8d5 b1c3 d5d8 d2d4 g8f6 g1f3 c8g4|e2e4 d7d6 d2d4 g8f6 b1c3 g7g6 f2f4 f8g7 g1f3 e8g8 f1d3 b8a6|e2e4 d7d6 d2d4 g8f6 b1c3 g7g6 g1f3 f8g7 f1e2 e8g8 e1g1 c7c6|e2e4 d7d6 d2d4 g8f6 b1c3 g7g6 c1e3 f8g7 d1d2 c7c6 f2f3 b7b5|e2e4 d7d6 d2d4 g8f6 b1c3 e7e5 g1f3 b8d7 f1c4 f8e7|e2e4 g7g6 d2d4 f8g7 b1c3 d7d6 c1e3 a7a6 d1d2 b7b5|e2e4 g7g6 d2d4 f8g7 b1c3 c7c6 g1f3 d7d5 h2h3 d5e4 c3e4|e2e4 g7g6 d2d4 f8g7 g1f3 d7d6 c2c3 g8f6 f1d3 e8g8|e2e4 g8f6 e4e5 f6d5 d2d4 d7d6 g1f3 c8g4 f1e2 e7e6 e1g1 f8e7|e2e4 g8f6 e4e5 f6d5 d2d4 d7d6 c2c4 d5b6 e5d6 e7d6 b1c3 f8e7|e2e4 g8f6 e4e5 f6d5 d2d4 d7d6 g1f3 g7g6 f1c4 d5b6 c4b3 f8g7|e2e4 b8c6 d2d4 d7d5 e4e5 c8f5 c2c3 e7e6|e2e4 b7b6 d2d4 c8b7 f1d3 e7e6 g1f3 c7c5 c2c3 g8f6|e2e4 a7a6 d2d4 b7b5 g1f3 c8b7 f1d3 e7e6|d2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7 e2e3 e8g8 g1f3 h7h6 g5h4 b7b6|d2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7 e2e3 e8g8 g1f3 b8d7 a1c1 c7c6|d2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c4d5 e6d5 c1g5 c7c6 e2e3 f8e7 f1d3 e8g8|d2d4 d7d5 c2c4 e7e6 b1c3 g8f6 g1f3 f8e7 c1f4 e8g8 e2e3 c7c5 d4c5 e7c5|d2d4 d7d5 c2c4 e7e6 b1c3 c7c5 c4d5 e6d5 g1f3 b8c6 g2g3 g8f6 f1g2 f8e7|d2d4 d7d5 c2c4 e7e6 b1c3 c7c6 e2e3 g8f6 g1f3 b8d7 f1d3 d5c4 d3c4 b7b5|d2d4 d7d5 c2c4 e7e6 b1c3 c7c6 g1f3 g8f6 c1g5 d5c4 e2e4 b7b5 e4e5 h7h6|d2d4 d7d5 c2c4 e7e6 b1c3 c7c6 e2e4 d5e4 c3e4 f8b4 c1d2 d8d4|d2d4 d7d5 c2c4 e7e6 g1f3 g8f6 g2g3 f8e7 f1g2 e8g8 e1g1 d5c4 d1c2 a7a6|d2d4 d7d5 c2c4 e7e6 g1f3 g8f6 g2g3 d5c4 f1g2 a7a6 e1g1 b8c6|d2d4 d7d5 c2c4 e7e6 b1c3 f8e7 g1f3 g8f6 c1g5 h7h6 g5h4 e8g8|d2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3 d5c4 a2a4 c8f5 e2e3 e7e6 f1c4 f8b4|d2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3 e7e6 e2e3 b8d7 d1c2 f8d6|d2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3 e7e6 c1g5 h7h6 g5f6 d8f6 e2e3 b8d7|d2d4 d7d5 c2c4 c7c6 g1f3 g8f6 e2e3 c8f5 b1c3 e7e6 f3h4 f5g6|d2d4 d7d5 c2c4 c7c6 b1c3 g8f6 e2e3 a7a6 g1f3 b7b5 b2b3 c8g4|d2d4 d7d5 c2c4 c7c6 c4d5 c6d5 b1c3 g8f6 g1f3 b8c6 c1f4 c8f5|d2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3 a7a6 e2e3 b7b5 b2b3 c8g4|d2d4 d7d5 c2c4 d5c4 g1f3 g8f6 e2e3 e7e6 f1c4 c7c5 e1g1 a7a6|d2d4 d7d5 c2c4 d5c4 e2e4 e7e5 g1f3 e5d4 f1c4 b8c6 e1g1 c8e6|d2d4 d7d5 c2c4 d5c4 e2e3 g8f6 f1c4 e7e6 g1f3 c7c5 e1g1 a7a6|d2d4 d7d5 c2c4 d5c4 g1f3 a7a6 e2e3 g8f6 f1c4 e7e6|d2d4 d7d5 c2c4 b8c6 g1f3 c8g4 c4d5 g4f3 g2f3 d8d5|d2d4 d7d5 c2c4 c8f5 c4d5 f5b1 d1a4 c7c6|d2d4 d7d5 g1f3 g8f6 c2c4 e7e6 b1c3 f8e7 c1f4 e8g8 e2e3 b8d7|d2d4 d7d5 g1f3 g8f6 c1f4 c7c5 e2e3 b8c6 c2c3 d8b6 d1b3 c5c4|d2d4 d7d5 c1f4 g8f6 e2e3 c7c5 c2c3 b8c6 b1d2 e7e6 g1f3 f8d6|d2d4 d7d5 c1f4 g8f6 e2e3 e7e6 g1f3 f8d6 f4g3 e8g8 b1d2 c7c5|d2d4 d7d5 c1f4 c7c5 e2e3 b8c6 g1f3 g8f6 c2c3 d8b6|d2d4 d7d5 g1f3 g8f6 e2e3 e7e6 f1d3 c7c5 c2c3 b8c6 b1d2 f8d6 e1g1 e8g8|d2d4 d7d5 g1f3 g8f6 e2e3 e7e6 f1d3 c7c5 b2b3 b8c6 e1g1 f8d6 c1b2 e8g8|d2d4 d7d5 g1f3 g8f6 g2g3 c7c6 f1g2 c8f5 e1g1 e7e6|d2d4 d7d5 c1g5 h7h6 g5h4 c7c6 e2e3 d8b6|d2d4 d7d5 b1c3 g8f6 c1f4 c7c5 e2e3 c5d4 e3d4 a7a6|d2d4 d7d5 e2e3 g8f6 f1d3 c7c5 c2c3 b8c6 f2f4 c8g4|d2d4 g8f6 c2c4 e7e6 b1c3 f8b4 e2e3 e8g8 f1d3 d7d5 g1f3 c7c5 e1g1 b8c6|d2d4 g8f6 c2c4 e7e6 b1c3 f8b4 d1c2 e8g8 a2a3 b4c3 c2c3 b7b6 c1g5 c8b7|d2d4 g8f6 c2c4 e7e6 b1c3 f8b4 d1c2 d7d5 c4d5 e6d5 c1g5 h7h6|d2d4 g8f6 c2c4 e7e6 b1c3 f8b4 e2e3 b7b6 g1e2 c8a6 a2a3 b4c3 e2c3 d7d5|d2d4 g8f6 c2c4 e7e6 b1c3 f8b4 e2e3 c7c5 f1d3 b8c6 g1f3 b4c3 b2c3 d7d6|d2d4 g8f6 c2c4 e7e6 b1c3 f8b4 g1f3 c7c5 g2g3 c5d4 f3d4 e8g8|d2d4 g8f6 c2c4 e7e6 b1c3 f8b4 a2a3 b4c3 b2c3 c7c5 e2e3 b8c6|d2d4 g8f6 c2c4 e7e6 b1c3 f8b4 f2f3 d7d5 a2a3 b4c3 b2c3 c7c5|d2d4 g8f6 c2c4 e7e6 b1c3 f8b4 c1g5 h7h6 g5h4 c7c5 d4d5 d7d6|d2d4 g8f6 c2c4 e7e6 g1f3 b7b6 g2g3 c8a6 b2b3 f8b4 c1d2 b4e7 f1g2 c7c6|d2d4 g8f6 c2c4 e7e6 g1f3 b7b6 g2g3 c8b7 f1g2 f8e7 e1g1 e8g8 b1c3 f6e4|d2d4 g8f6 c2c4 e7e6 g1f3 b7b6 a2a3 c8b7 b1c3 d7d5 c4d5 f6d5|d2d4 g8f6 c2c4 e7e6 g1f3 b7b6 e2e3 c8b7 f1d3 d7d5 e1g1 f8d6|d2d4 g8f6 c2c4 e7e6 g1f3 f8b4 c1d2 d8e7 g2g3 b8c6 f1g2 b4d2|d2d4 g8f6 c2c4 e7e6 g1f3 f8b4 b1d2 b7b6 a2a3 b4d2 c1d2 c8b7|d2d4 g8f6 c2c4 e7e6 g1f3 d7d5 b1c3 f8e7 c1g5 e8g8 e2e3 h7h6 g5h4 f6e4|d2d4 g8f6 c2c4 e7e6 g1f3 d7d5 g2g3 f8e7 f1g2 e8g8 e1g1 d5c4 d1c2 a7a6 c2c4 b7b5|d2d4 g8f6 c2c4 e7e6 g1f3 d7d5 b1c3 c7c6 e2e3 b8d7 f1d3 d5c4 d3c4 b7b5 c4d3 c8b7|d2d4 g8f6 c2c4 e7e6 g1f3 d7d5 b1c3 f8b4 c1g5 h7h6 g5f6 d8f6|d2d4 g8f6 c2c4 e7e6 g1f3 c7c5 d4d5 e6d5 c4d5 d7d6 b1c3 g7g6 e2e4 f8g7|d2d4 g8f6 c2c4 e7e6 g2g3 d7d5 f1g2 d5c4 g1f3 c7c5 e1g1 b8c6|d2d4 g8f6 c2c4 e7e6 g2g3 d7d5 f1g2 f8e7 g1f3 e8g8 e1g1 c7c6|d2d4 g8f6 c2c4 e7e6 g2g3 c7c5 d4d5 e6d5 c4d5 b7b5|d2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8 f1e2 e7e5 e1g1 b8c6 d4d5 c6e7|d2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8 f1e2 e7e5 c1e3 f6g4 e3g5 f7f6|d2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 f2f3 e8g8 c1e3 e7e5 d4d5 f6h5|d2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 f2f3 e8g8 c1e3 c7c5 g1e2 b8c6|d2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 f1e2 e8g8 c1g5 c7c5 d4d5 e7e6|d2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 f2f4 e8g8 g1f3 c7c5 d4d5 e7e6|d2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 h2h3 e8g8 c1g5 b8a6|d2d4 g8f6 c2c4 g7g6 b1c3 f8g7 g1f3 e8g8 g2g3 d7d6 f1g2 b8d7 e1g1 e7e5|d2d4 g8f6 c2c4 g7g6 g2g3 f8g7 f1g2 e8g8 b1c3 d7d6 g1f3 b8c6 e1g1 a7a6|d2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8 f1e2 b8a6 e1g1 e7e5|d2d4 g8f6 c2c4 g7g6 b1c3 d7d5 c4d5 f6d5 e2e4 d5c3 b2c3 f8g7 f1c4 c7c5 g1e2 b8c6|d2d4 g8f6 c2c4 g7g6 b1c3 d7d5 c4d5 f6d5 e2e4 d5c3 b2c3 f8g7 g1f3 c7c5 a1b1 e8g8|d2d4 g8f6 c2c4 g7g6 b1c3 d7d5 g1f3 f8g7 d1b3 d5c4 b3c4 e8g8 e2e4 a7a6|d2d4 g8f6 c2c4 g7g6 b1c3 d7d5 c1f4 f8g7 e2e3 c7c5 d4c5 d8a5|d2d4 g8f6 c2c4 g7g6 b1c3 d7d5 c1g5 f6e4 g5h4 e4c3 b2c3 d5c4|d2d4 g8f6 c2c4 g7g6 g2g3 d7d5 c4d5 f6d5 f1g2 f8g7 e2e4 d5b6 g1e2 c7c5|d2d4 g8f6 c2c4 g7g6 g2g3 c7c6 f1g2 d7d5 c4d5 c6d5 b1c3 f8g7|d2d4 g8f6 c2c4 g7g6 f2f3 d7d5 c4d5 f6d5 e2e4 d5b6 b1c3 f8g7 c1e3 e8g8|d2d4 g8f6 c2c4 c7c5 d4d5 e7e6 b1c3 e6d5 c4d5 d7d6 e2e4 g7g6 g1f3 f8g7 f1e2 e8g8|d2d4 g8f6 c2c4 c7c5 d4d5 e7e6 b1c3 e6d5 c4d5 d7d6 g1f3 g7g6 g2g3 f8g7 f1g2 e8g8|d2d4 g8f6 c2c4 c7c5 d4d5 b7b5 c4b5 a7a6 b5a6 g7g6 b1c3 c8a6 e2e4 a6f1 e1f1 d7d6|d2d4 g8f6 c2c4 c7c5 d4d5 b7b5 g1f3 g7g6 c4b5 a7a6 b5b6 d7d6|d2d4 g8f6 c2c4 c7c5 g1f3 c5d4 f3d4 e7e6 b1c3 b8c6 g2g3 d8b6|d2d4 g8f6 c2c4 e7e5 d4e5 f6g4 c1f4 b8c6 g1f3 f8b4 b1d2 d8e7|d2d4 g8f6 c2c4 d7d6 b1c3 e7e5 g1f3 b8d7 e2e4 f8e7 f1e2 e8g8|d2d4 g8f6 c2c4 d7d6 b1c3 b8d7 e2e4 e7e5 g1f3 c7c6 f1e2 f8e7|d2d4 g8f6 c2c4 b8c6 g1f3 e7e6 b1c3 f8b4|d2d4 g8f6 g1f3 g7g6 c1f4 f8g7 e2e3 e8g8 f1e2 d7d6 h2h3 b8d7|d2d4 g8f6 g1f3 g7g6 g2g3 f8g7 f1g2 e8g8 e1g1 d7d6 c2c4 b8c6|d2d4 g8f6 g1f3 e7e6 c1f4 c7c5 e2e3 b8c6 c2c3 d7d5 b1d2 f8d6|d2d4 g8f6 g1f3 e7e6 c1g5 c7c5 e2e3 f8e7 b1d2 d7d5 c2c3 b8d7|d2d4 g8f6 g1f3 e7e6 e2e3 b7b6 f1d3 c8b7 e1g1 c7c5 c2c4 f8e7|d2d4 g8f6 g1f3 d7d5 c2c4 c7c6 e2e3 c8f5 b1c3 e7e6 f3h4 f5e4|d2d4 g8f6 g1f3 c7c5 d4d5 b7b5 c1g5 f6e4 g5h4 c8b7|d2d4 g8f6 c1g5 f6e4 g5f4 c7c5 f2f3 d8a5 c2c3 e4f6 d4d5 a5b6|d2d4 g8f6 c1g5 e7e6 e2e4 h7h6 g5f6 d8f6 b1c3 d7d6|d2d4 g8f6 c1g5 d7d5 g5f6 e7f6 e2e3 f8d6 c2c4 d5c4|d2d4 g8f6 c1f4 d7d5 e2e3 c7c5 g1f3 b8c6 c2c3 e7e6 b1d2 f8d6 f4g3 e8g8|d2d4 g8f6 c1f4 g7g6 b1c3 d7d5 e2e3 f8g7 h2h4 e8g8|d2d4 g8f6 b1c3 d7d5 c1g5 b8d7 g1f3 h7h6 g5h4 e7e6|d2d4 f7f5 g2g3 g8f6 f1g2 e7e6 g1f3 f8e7 e1g1 e8g8 c2c4 d7d6|d2d4 f7f5 g2g3 g8f6 f1g2 g7g6 g1f3 f8g7 e1g1 e8g8 c2c4 d7d6 b1c3 d8e8|d2d4 f7f5 c2c4 g8f6 g2g3 e7e6 f1g2 d7d5 g1f3 c7c6 e1g1 f8d6|d2d4 f7f5 b1c3 g8f6 c1g5 d7d5 g5f6 e7f6 e2e3 c8e6|d2d4 f7f5 e2e4 f5e4 b1c3 g8f6 c1g5 b8c6 d4d5 c6e5|d2d4 e7e6 c2c4 f7f5 g2g3 g8f6 f1g2 f8b4 c1d2 d8e7|d2d4 e7e6 c2c4 f8b4 c1d2 a7a5 g1f3 g8f6 g2g3 d7d6|d2d4 d7d6 c2c4 e7e5 g1f3 e5e4 f3g5 f7f5 b1c3 f8e7|d2d4 d7d6 e2e4 g8f6 b1c3 g7g6 c1e3 c7c6 d1d2 b8d7|d2d4 g7g6 c2c4 f8g7 b1c3 d7d6 e2e4 e7e5 g1f3 e5d4 f3d4 b8c6|d2d4 b7b6 e2e4 c8b7 f1d3 e7e6 g1f3 c7c5 c2c3 g8f6 d1e2 f8e7|c2c4 e7e5 b1c3 g8f6 g1f3 b8c6 g2g3 d7d5 c4d5 f6d5 f1g2 d5b6 e1g1 f8e7|c2c4 e7e5 b1c3 g8f6 g1f3 b8c6 g2g3 f8b4 f1g2 e8g8 e1g1 e5e4 f3g5 b4c3|c2c4 e7e5 b1c3 g8f6 g2g3 d7d5 c4d5 f6d5 f1g2 d5b6 g1f3 b8c6|c2c4 e7e5 b1c3 b8c6 g2g3 g7g6 f1g2 f8g7 d2d3 d7d6 g1f3 f7f5 e1g1 g8f6|c2c4 e7e5 b1c3 b8c6 g1f3 f7f5 d2d4 e5e4 f3g5 g8f6|c2c4 e7e5 g2g3 g8f6 f1g2 d7d5 c4d5 f6d5 b1c3 d5b6 g1f3 b8c6|c2c4 e7e5 b1c3 f8b4 c3d5 b4c5 g1f3 c7c6 d5c3 d7d6|c2c4 e7e5 b1c3 d7d6 g2g3 f7f5 f1g2 g8f6 d2d3 f8e7|c2c4 c7c5 g1f3 g8f6 b1c3 b8c6 g2g3 g7g6 f1g2 f8g7 e1g1 e8g8 d2d4 c5d4 f3d4 c6d4|c2c4 c7c5 g1f3 g8f6 b1c3 e7e6 g2g3 b7b6 f1g2 c8b7 e1g1 f8e7 d2d4 c5d4 d1d4 d7d6|c2c4 c7c5 g1f3 g8f6 d2d4 c5d4 f3d4 e7e6 b1c3 b8c6 g2g3 d8b6 d4b3 c6e5|c2c4 c7c5 b1c3 b8c6 g2g3 g7g6 f1g2 f8g7 g1f3 e7e5 e1g1 g8e7 d2d3 e8g8|c2c4 c7c5 b1c3 b8c6 g2g3 g7g6 f1g2 f8g7 e2e3 e7e6 g1e2 g8e7 e1g1 e8g8|c2c4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g8f6 b1c3 e7e6 g2g3 d8b6|c2c4 c7c5 b1c3 g8f6 g2g3 d7d5 c4d5 f6d5 f1g2 d5c7 g1f3 b8c6 e1g1 e7e5|c2c4 g8f6 b1c3 e7e6 e2e4 d7d5 e4e5 d5d4 e5f6 d4c3 b2c3 d8f6|c2c4 g8f6 b1c3 e7e6 e2e4 c7c5 e4e5 f6g8 g1f3 b8c6 d2d4 c5d4 f3d4 c6e5|c2c4 g8f6 b1c3 e7e5 g1f3 b8c6 e2e3 f8b4 d1c2 e8g8 c3d5 f8e8|c2c4 g8f6 b1c3 g7g6 e2e4 d7d6 d2d4 f8g7 g1f3 e8g8 f1e2 e7e5|c2c4 g8f6 b1c3 d7d5 c4d5 f6d5 g2g3 g7g6 f1g2 d5c3 b2c3 f8g7|c2c4 g8f6 g1f3 e7e6 g2g3 d7d5 f1g2 f8e7 e1g1 e8g8 b2b3 c7c5 c1b2 b8c6|c2c4 g8f6 g1f3 g7g6 b1c3 d7d5 c4d5 f6d5 d1a4 c8d7 a4h4 d5c3|c2c4 g8f6 g2g3 e7e6 f1g2 d7d5 g1f3 d5c4 d1a4 b8d7 a4c4 c7c5|c2c4 g8f6 g2g3 c7c6 f1g2 d7d5 g1f3 c8f5 e1g1 e7e6 d2d3 h7h6|c2c4 e7e6 b1c3 d7d5 d2d4 g8f6 g1f3 f8e7 c1g5 e8g8 e2e3 h7h6|c2c4 e7e6 g1f3 d7d5 g2g3 g8f6 f1g2 f8e7 e1g1 e8g8 d2d4 d5c4|c2c4 e7e6 b1c3 f8b4 d1b3 c7c5 a2a3 b4a5 g1f3 b8c6|c2c4 c7c6 g1f3 d7d5 e2e3 g8f6 b1c3 e7e6 d2d4 b8d7 d1c2 f8d6|c2c4 c7c6 e2e4 d7d5 e4d5 c6d5 d2d4 g8f6 b1c3 e7e6 g1f3 f8b4|c2c4 g7g6 b1c3 f8g7 g2g3 e7e5 f1g2 d7d6 d2d3 f7f5 e2e4 g8f6|c2c4 f7f5 b1c3 g8f6 g2g3 e7e6 f1g2 f8e7 g1f3 e8g8 e1g1 d7d6|c2c4 b7b6 b1c3 c8b7 e2e4 e7e6 g1f3 f8b4 f1d3 g8f6|g1f3 d7d5 g2g3 g8f6 f1g2 c7c6 e1g1 c8g4 d2d3 b8d7 b1d2 e7e5|g1f3 d7d5 g2g3 g8f6 f1g2 e7e6 e1g1 f8e7 d2d3 e8g8 b1d2 c7c5 e2e4 b8c6|g1f3 d7d5 c2c4 d5d4 b2b4 f7f6 e2e3 e7e5 c4c5 a7a5|g1f3 d7d5 c2c4 e7e6 g2g3 g8f6 f1g2 f8e7 e1g1 e8g8 b2b3 c7c5|g1f3 d7d5 c2c4 c7c6 b2b3 g8f6 c1b2 c8f5 g2g3 e7e6 f1g2 b8d7|g1f3 d7d5 c2c4 d5c4 e2e3 g8f6 f1c4 e7e6 e1g1 c7c5|g1f3 d7d5 d2d4 g8f6 c2c4 e7e6 b1c3 c7c6 e2e3 b8d7 f1d3 d5c4|g1f3 d7d5 b2b3 g8f6 c1b2 e7e6 e2e3 f8e7 c2c4 e8g8|g1f3 d7d5 g2g3 c7c5 f1g2 b8c6 e1g1 e7e5 d2d3 g8f6 e2e4 f8e7|g1f3 d7d5 g2g3 g7g6 f1g2 f8g7 e1g1 e7e5 d2d3 g8e7|g1f3 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 d2d4 e8g8 f1e2 e7e5 e1g1 b8c6|g1f3 g8f6 c2c4 e7e6 b1c3 d7d5 d2d4 f8e7 c1g5 h7h6 g5h4 e8g8|g1f3 g8f6 c2c4 c7c5 b1c3 e7e6 g2g3 b7b6 f1g2 c8b7 e1g1 f8e7|g1f3 g8f6 c2c4 b7b6 g2g3 c8b7 f1g2 e7e6 e1g1 f8e7 b1c3 e8g8|g1f3 g8f6 g2g3 g7g6 f1g2 f8g7 e1g1 e8g8 d2d3 d7d6 e2e4 e7e5|g1f3 g8f6 g2g3 d7d5 f1g2 c7c6 e1g1 c8f5 d2d3 e7e6 b1d2 h7h6|g1f3 g8f6 d2d4 e7e6 c2c4 b7b6 g2g3 c8a6 d1a4 a6b7 f1g2 c7c5|g1f3 g8f6 c2c4 e7e6 g2g3 a7a6 f1g2 b7b5 b2b3 c7c5|g1f3 c7c5 c2c4 b8c6 b1c3 e7e5 g2g3 g7g6 f1g2 f8g7 e1g1 g8e7|g1f3 c7c5 e2e4 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 c1e3 e7e6|g1f3 f7f5 g2g3 g8f6 f1g2 g7g6 e1g1 f8g7 c2c4 e8g8 b1c3 d7d6|g1f3 g7g6 e2e4 f8g7 d2d4 d7d6 b1c3 g8f6 f1e2 e8g8 e1g1 c7c6|g2g3 d7d5 f1g2 g8f6 g1f3 c7c6 e1g1 c8g4 c2c4 e7e6|g2g3 e7e5 f1g2 d7d5 d2d3 g8f6 g1f3 b8c6 e1g1 f8e7|g2g3 g7g6 f1g2 f8g7 c2c4 e7e5 b1c3 d7d6 d2d3 b8c6|b2b3 e7e5 c1b2 b8c6 e2e3 g8f6 f1b5 f8d6 b1a3 c6a5|b2b3 d7d5 c1b2 g8f6 e2e3 e7e6 g1f3 f8e7 c2c4 e8g8|b2b3 g8f6 c1b2 g7g6 g2g3 f8g7 f1g2 e8g8 g1f3 d7d6|f2f4 d7d5 g1f3 g8f6 e2e3 g7g6 f1e2 f8g7 e1g1 e8g8 d2d3 c7c5|f2f4 d7d5 g1f3 g7g6 g2g3 f8g7 f1g2 g8f6 e1g1 e8g8 d2d3 c7c5|e2e3 g8f6 d2d4 d7d5 f1d3 c7c5 c2c3 b8c6 b1d2 e7e5|b1c3 d7d5 e2e4 d5d4 c3e2 e7e5 e2g3 c8e6'.split('|'),
  // 68 opening lines from the 80 games of Jerusalem Masters 2026 (scripts/book-build.mjs, data/book-jm2026-san.txt)
  ...'d2d4 g8f6 c2c4 e7e6 b1c3 f8b4 g1f3 c7c5 g2g3 b8c6 f1g2 f6e4 d1d3 c5d4|d2d4 g8f6 c2c4 e7e6 b1c3 d7d5 g1f3 f8b4 d1a4 b8c6 e2e3 e8g8 c1d2 d5c4|d2d4 g8f6 c2c4 e7e6 b1c3 f8b4 e2e3 c7c5 f1d3 b8c6 g1e2 c5d4 e3d4 d7d5|d2d4 g8f6 c2c4 e7e6 b1c3 f8b4 e2e3 c7c5 f1d3 d7d5 a2a3 c5d4 a3b4 d4c3|e2e4 e7e6 d2d4 d7d5 b1c3 b8c6 e4e5 f7f6 f1b5 c8d7 g1f3 d8e7 e1g1 e7f7|d2d4 g8f6 c2c4 e7e6 g1f3 b7b6 e2e3 c8b7 f1d3 d7d5 b2b3 f8d6 e1g1 e8g8|e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 d2d3 f8c5 e1g1 e8g8 h2h3 d7d5 e4d5 f6d5|d2d4 g8f6 c2c4 e7e6 g1f3 d7d5 b1c3 f8b4 a2a3 b4c3 b2c3 c7c5 a3a4 d8a5|e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 d2d3 f8c5 e1g1 e8g8 b1d2 d7d6 c2c3 a7a5|d2d4 g8f6 c2c4 e7e6 b1c3 f8b4 f2f3 c7c5 d4d5 b7b5 e2e4 d7d6 g1e2 e8g8|e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 d2d3 f8e7 e1g1 e8g8 b1c3 d7d6 a2a3 a7a5|g1f3 d7d5 g2g3 g8f6 f1g2 e7e6 c2c4 f8e7 d2d4 e8g8 b1c3 b8d7 b2b3 d5c4|g1f3 d7d5 e2e3 g8f6 c2c4 e7e6 b2b3 f8e7 c1b2 e8g8 f1e2 b7b6 c4d5 f6d5|e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 f1d3 g7g6 f2f3 d8b6|e2e4 c7c5 c2c3 g8f6 e4e5 f6d5 g1f3 d7d6 d2d4 c5d4 f1b5 c8d7 b5c4 e7e6|e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 d2d3 f8e7 e1g1 e8g8 a2a4 d7d5 e4d5 f6d5|d2d4 g8f6 c2c4 e7e6 g1f3 d7d5 g2g3 f8b4 c1d2 b4e7 f1g2 b8d7 e1g1 c7c6|g1f3 g8f6 b2b3 b7b6 g2g3 c8b7 f1g2 c7c5 c1b2 e7e6 e1g1 f8e7 e2e3 e8g8|d2d4 g8f6 c2c4 e7e6 b1c3 f8b4 g1f3 b4c3 b2c3 d7d6 d1c2 d8e7 e2e4 e6e5|e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 c1e3 e7e5 d4f3 f8e7|d2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c4d5 e6d5 c1g5 c7c6 e2e3 h7h6 g5h4 f8e7|e2e4 e7e5 g1f3 b8c6 f1b5 g8f6 e1g1 f8c5 c2c3 e8g8 d2d4 c5b6 f1e1 d7d6|d2d4 g8f6 c2c4 e7e6 b1c3 f8b4 e2e3 e8g8 f1d3 f8e8 g1e2 d7d5 e1g1 b8d7|e2e4 c7c5 g1f3 b8c6 f1b5 e7e6 e1g1 g8e7 d2d4 c5d4 f3d4 d8b6 d4c6 b7c6|d2d4 g8f6 c2c4 e7e6 g1f3 d7d5 g2g3 f8b4 c1d2 b4e7 f1g2 e8g8 e1g1 c7c6|d2d4 e7e6 g1f3 g8f6 c2c4 b7b6 e2e3 c8b7 f1d3 f8b4 b1d2 e8g8 e1g1 d7d5|d2d4 g8f6 c2c4 e7e6 g1f3 b7b6 g2g3 c7c6 f1g2 d7d5 e1g1 f8e7 b1d2 e8g8|e2e4 c7c5 g1f3 d7d6 f1b5 c8d7 b5d7 b8d7 e1g1 g8f6 d1e2 a8c8 b2b3 g7g6|d2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 f1e2 e8g8 c1e3 b8c6 d4d5 c6e5|d2d4 d7d5 c2c4 e7e6 b1c3 f8e7 g1f3 g8f6 c1f4 e8g8 e2e3 c7c5 d4c5 b8c6|d2d4 g8f6 c2c4 e7e6 g2g3 d7d5 f1g2 d5c4 g1f3 f8b4 c1d2 b4d2 d1d2 c8d7|d2d4 d7d5 c2c4 e7e6 b1c3 c7c5 c4d5 c5d4 d1a4 c8d7 a4d4 e6d5 d4d5 g8f6|e2e4 e7e5 g1f3 b8c6 f1b5 g8f6 d2d3 f8c5 c2c3 e8g8 e1g1 d7d6 h2h3 a7a6|g1f3 g8f6 c2c4 e7e6 g2g3 d7d5 f1g2 d5c4 d1a4 c8d7 a4c4 c7c5 f3e5 d8c8|e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 d2d3 b7b5 a4b3 e8g8|e2e4 c7c5 g1f3 g7g6 c2c3 d7d5 e4e5 a7a6 d2d4 f8g7 f1e2 b8c6 e1g1 f7f6|c2c4 e7e6 b1c3 d7d5 d2d4 g8f6 c4d5 e6d5 c1g5 f8e7 e2e3 h7h6 g5h4 e8g8|d2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 f1e2 e8g8 c1e3 b8c6 g1f3 f6g4|e2e4 c7c5 g1f3 e7e6 c2c3 d7d5 e4e5 d5d4 d2d3 b8c6 g2g3 g8e7 f1g2 d4c3|d2d4 g8f6 c2c4 e7e6 g1f3 d7d5 g2g3 f8e7 f1g2 e8g8 b1d2 c7c5 d4c5 b8a6|d2d4 g8f6 c2c4 e7e6 b1c3 d7d5 c4d5 e6d5 c1g5 c7c6 e2e3 c8f5 d1f3 f5g6|d2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8 h2h3 b8a6 c1g5 d8e8|c2c4 e7e5 b1c3 g8f6 g1f3 b8c6 d2d3 d7d5 c4d5 f6d5 e2e4 d5f6 f1e2 c8g4|e2e4 c7c5 g1f3 d7d6 c2c3 g8f6 f1d3 g7g6 e1g1 f8g7 d3c2 e8g8 d2d4 c5d4|e2e4 e7e5 g1f3 b8c6 f1b5 g8f6 d2d3 f8c5 c2c3 e8g8 e1g1 d7d5 b1d2 a7a5|c2c4 b7b6 d2d4 c8b7 b1c3 e7e6 e2e3 g8f6 g1f3 d7d5 b2b3 f8d6 c1b2 e8g8|d2d4 g8f6 c2c4 e7e6 g1f3 d7d5 g2g3 f8b4 c1d2 a7a5 f1g2 e8g8 d1c2 b4d6|e2e4 c7c5 g1f3 b8c6 f1b5 d7d6 e1g1 c8d7 f1e1 a7a6 b5c6 d7c6 d2d4 c5d4|d2d4 d7d5 c2c4 e7e6 b1c3 g8f6 g1f3 b8d7 c4d5 e6d5 c1g5 h7h6 g5h4 f8e7|d2d4 g8f6 c2c4 e7e6 g1f3 d7d5 b1c3 f8e7 c1g5 h7h6 g5h4 d5c4 e2e3 c7c5|e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 g2g3 e7e5 d4b3 f8e7|e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 c1g5 e7e6 d1f3 h7h6|e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8c5 c2c3 e8g8 d2d4 c5a7|c2c4 g8f6 g1f3 e7e6 g2g3 d7d5 f1g2 f8e7 e1g1 e8g8 d2d4 d5c4 d1c2 a7a6|d2d4 g8f6 g1f3 d7d5 c2c4 e7e6 g2g3 d5c4 f1g2 b8c6 d1a4 f8b4 c1d2 b4d2|e2e4 g7g6 d2d4 f8g7 b1c3 d7d6 c1e3 a7a6 d1d2 b7b5 g1f3 b8d7 f1d3 g8f6|g1f3 g8f6 c2c4 e7e6 g2g3 d7d5 f1g2 f8e7 e1g1 e8g8 c4d5 e6d5 d2d3 f8e8|g1f3 g7g6 d2d4 f8g7 e2e4 d7d6 c2c3 g8f6 f1d3 e8g8 e1g1 b8c6 d4d5 c6b8|d2d4 g8f6 c2c4 e7e6 b1c3 f8b4 g1f3 d7d5 c4d5 e6d5 c1g5 h7h6 g5h4 e8g8|e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 d2d3 f8e7 b1c3 d7d6 a2a3 e8g8 c1e3 a7a5|g1f3 d7d5 d2d4 g8f6 c2c4 e7e6 b1c3 c7c5 c4d5 e6d5 c1g5 c8e6 e2e3 c5c4|e2e4 c7c5 g1f3 b8c6 f1b5 e7e5 e1g1 f8d6 d2d3 g8e7 b1c3 e8g8 c1e3 c6d4|e2e4 e7e5 g1f3 b8c6 f1b5 f8c5 c2c3 g8f6 d2d4 e5d4 e1g1 a7a6 b5a4 d4d3|c2c4 e7e6 g1f3 d7d5 e2e3 g8f6 b1c3 c7c6 b2b3 f8d6 c1b2 e6e5 c4d5 c6d5|d2d4 g8f6 g1f3 d7d5 c2c4 e7e6 g2g3 f8e7 f1g2 e8g8 e1g1 d5c4 d1c2 a7a6|e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 d2d3 g8f6 e1g1 e8g8 h2h3 d7d6 c2c3 a7a6|e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 d1d3 b8d7 f1e2 g7g6|d2d4 d7d5 c2c4 e7e6 g1f3 g8f6 b1c3 b8d7 a2a3 f8e7 d1c2 d5c4 e2e4 c7c5'.split('|')
];
let BOOK = null;
function bookKey(pos) { return pos.ep >= 0 ? (pos.h1 ^ ZE1[pos.ep]) + ':' + (pos.h2 ^ ZE2[pos.ep]) : pos.h1 + ':' + pos.h2; } // en-passant square left out: FEN writers differ on it
function buildBook() {
  BOOK = new Map();
  for (const line of BOOK_LINES) {
    const pos = new Position('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
    for (const uci of line.split(' ')) {
      const m = pos.legalMoves().find(x => Position.uci(x) === uci);
      if (!m) break;
      const key = bookKey(pos);
      if (!BOOK.has(key)) BOOK.set(key, []);
      BOOK.get(key).push(uci); // a move that appears in more lines is chosen more often
      pos.make(m);
    }
  }
}
export function bookMove(fen, random = Math.random) {
  if (!BOOK) buildBook();
  const options = BOOK.get(bookKey(new Position(fen)));
  if (!options) return null;
  return options[Math.floor(random() * options.length)];
}

// ---------- search ----------
const TT_SIZE = 1 << 19;
const ORDER_BUF = new Float64Array(256);
const LMR = Array.from({length: 64}, (_, d) => Array.from({length: 64}, (_, m) => d && m ? Math.floor(.75 + Math.log(d) * Math.log(m) / 2.25) : 0));
export class Searcher {
  constructor() {
    this.ttKey = new Int32Array(TT_SIZE); this.ttMove = new Int32Array(TT_SIZE);
    this.ttScore = new Int32Array(TT_SIZE); this.ttDepth = new Int8Array(TT_SIZE); this.ttFlag = new Int8Array(TT_SIZE);
    this.hist = new Int32Array(128 * 128);
    this.chist = new Int32Array(8 * 128); this.excl = 0;
    this.counter = new Int32Array(128 * 128);
    this.evKey = new Int32Array(1 << 16); this.evVal = new Int32Array(1 << 16); this.evalStack = new Int32Array(128); this.contempt = 0; this.rootSide = 0;
    this.opt = {razor: false, improving: true, contempt: true, rfp5: false, seePrune: true, histPrune: false, lmrPlus: false, iir: true, nmpDyn: true, singular: false, capHist: false}; // improving +37, seePrune +20 (800 games), iir since v107 +30 (400 games, 95%: +3…+57); rfp5 −36, histPrune −17, lmrPlus ±0: off
    this.ttAge = new Uint8Array(TT_SIZE); this.age = 0; this.timeScale = 1;
  }
  order(pos, moves, ttMove, ply) {
    const b = pos.board, killers = this.killers[ply] || [];
    const prev = pos.stack.length ? pos.stack[pos.stack.length - 1][0] : 0;
    const cm = prev ? this.counter[(prev & 127) * 128 + ((prev >> 7) & 127)] : 0;
    // scores go into a reused buffer and the moves are insertion-sorted in place: no garbage per node
    const n = moves.length, sc = ORDER_BUF;
    for (let i = 0; i < n; i++) {
      const m = moves[i];
      let s = 0;
      if (m === ttMove) s = 1e6;
      else if ((m >> 17) & F_CAPTURE) {
        const victim = (m >> 17) & F_EP ? P : b[(m >> 7) & 127] & 7, attacker = b[m & 127] & 7;
        s = 1e5 + VAL[victim] * 10 - VAL[attacker] / 10;
        if (this.opt.capHist) s += this.chist[attacker * 128 + ((m >> 7) & 127)] / 16;
        // captures that lose material go after the quiet moves
        if (VAL[attacker] > VAL[victim] && pos.see(m) < 0) s = -1e5 + VAL[victim];
      } else if ((m >> 14) & 7) s = 9e4;
      else if (m === killers[0] || m === killers[1]) s = 8e4;
      else if (m === cm) s = 7.5e4;
      else s = this.hist[(m & 127) * 128 + ((m >> 7) & 127)];
      // insert
      let j = i - 1;
      while (j >= 0 && sc[j] < s) { sc[j + 1] = sc[j]; moves[j + 1] = moves[j]; j--; }
      sc[j + 1] = s; moves[j + 1] = m;
    }
    return moves;
  }
  // evaluation with a small cache: positions repeat a lot inside one search
  ev(pos) {
    const i = pos.h1 & 0xffff;
    if (this.evKey[i] === pos.h2 && this.evKey[i] !== 0) return this.evVal[i];
    const v = pos.evaluate();
    this.evKey[i] = pos.h2; this.evVal[i] = v;
    return v;
  }
  // a draw is worth a little less than zero to Simba when he plays a person (and a little more to the opponent)
  drawScore(pos) { return pos.side === this.rootSide ? -this.contempt : this.contempt; }
  timeUp() {
    if ((++this.nodes & 1023) === 0 && performance.now() > this.deadline) this.stop = true;
    return this.stop;
  }
  quiesce(pos, alpha, beta, ply) {
    if (this.timeUp()) return 0;
    // a stored result from the main search can settle this position at once
    const ti = pos.h1 & (TT_SIZE - 1);
    if (this.ttKey[ti] === pos.h2) {
      let ts = this.ttScore[ti]; const tf = this.ttFlag[ti];
      if (ts > MATE - 300) ts -= ply; else if (ts < -MATE + 300) ts += ply;
      if (tf === 0 || (tf === 1 && ts >= beta) || (tf === 2 && ts <= alpha)) return ts;
    }
    const inCheck = ply < 60 && pos.inCheck();
    let stand = -MATE + ply;
    if (!inCheck) {
      stand = this.ev(pos);
      if (stand >= beta) return stand;
      if (stand > alpha) alpha = stand;
      if (ply > 48) return alpha;
    }
    const b = pos.board, them = pos.side ^ 1;
    let legal = 0;
    for (const m of this.order(pos, pos.generate(!inCheck), 0, 63)) {
      if (!inCheck) {
        const to = (m >> 7) & 127, fl = m >> 17;
        const victim = fl & F_EP ? P : b[to] & 7, promo = (m >> 14) & 7;
        // delta pruning: even winning this piece cannot lift us to alpha
        if (!promo && stand + VAL[victim] + 180 < alpha) continue;
        // skip captures that lose material in the exchange
        if (!promo && VAL[b[m & 127] & 7] > VAL[victim] && pos.see(m) < 0) continue;
      }
      if (!pos.make(m)) continue;
      legal++;
      const s = -this.quiesce(pos, -beta, -alpha, ply + 1);
      pos.unmake();
      if (this.stop) return 0;
      if (s > stand) stand = s;
      if (s >= beta) return s;
      if (s > alpha) alpha = s;
    }
    if (inCheck && !legal) return -MATE + ply;
    return inCheck ? stand : alpha;
  }
  isRepeat(pos) {
    const n = pos.stack.length;
    for (let i = n - 2, steps = 2; i >= 0 && steps <= pos.half; i -= 2, steps += 2) {
      if (pos.stack[i][5] === pos.h1 && pos.stack[i][6] === pos.h2) return true;
    }
    return this.history.has(pos.h1 + ':' + pos.h2);
  }
  search(pos, depth, alpha, beta, ply) {
    // A quiet mating move can itself reach the 50-move threshold. Mate ends the game first.
    if (ply > 0 && pos.half >= 100) return pos.inCheck() && !pos.hasLegalMove() ? -MATE + ply : this.drawScore(pos);
    if (ply > 0 && this.isRepeat(pos)) return this.drawScore(pos);
    // mate distance pruning
    if (ply > 0) { alpha = Math.max(alpha, -MATE + ply); beta = Math.min(beta, MATE - ply - 1); if (alpha >= beta) return alpha; }
    const inCheck = pos.inCheck();
    // a search that leaves one move out (see "singular" below) arrives with this.excl set
    const excl = this.excl; this.excl = 0;
    if (inCheck && !excl) depth++;
    if (depth <= 0) return this.quiesce(pos, alpha, beta, ply);
    if (this.timeUp()) return 0;
    const idx = pos.h1 & (TT_SIZE - 1);
    let ttMove = 0, ttS = 0, ttD = -1, ttF = 2;
    if (this.ttKey[idx] === pos.h2) {
      ttMove = this.ttMove[idx]; ttS = this.ttScore[idx]; ttD = this.ttDepth[idx]; ttF = this.ttFlag[idx];
      if (ply > 0 && !excl && this.ttDepth[idx] >= depth) {
        let s = this.ttScore[idx]; const f = this.ttFlag[idx];
        if (s > MATE - 300) s -= ply; else if (s < -MATE + 300) s += ply;
        if (f === 0 || (f === 1 && s >= beta) || (f === 2 && s <= alpha)) return s;
      }
    }
    const pv = beta - alpha > 1;
    const staticEval = inCheck ? -MATE : this.ev(pos);
    this.evalStack[ply] = staticEval;
    // is our position getting better than two plies ago? then prune less eagerly
    const improving = this.opt.improving ? !inCheck && ply >= 2 && staticEval > this.evalStack[ply - 2] : true;
    // reverse futility: far above beta with little depth left, the opponent will not get back
    if (!pv && !inCheck && depth <= (this.opt.rfp5 ? 5 : 4) && Math.abs(beta) < MATE - 300 && staticEval - (this.opt.rfp5 ? 80 * (depth - (improving ? 1 : 0)) : 85 * depth) >= beta) return staticEval;
    // razoring: hopelessly below alpha near the leaves, only captures can save it
    if (this.opt.razor && !pv && !inCheck && depth <= 2 && Math.abs(alpha) < MATE - 300 && staticEval + 260 * depth < alpha) {
      const q = this.quiesce(pos, alpha, alpha + 1, ply);
      if (this.stop) return 0;
      if (q <= alpha) return q;
    }
    // Null move: if passing still keeps us above beta, this line is good enough to cut.
    if (!pv && !inCheck && ply > 0 && depth >= 3 && this.nullOk && Math.abs(beta) < MATE - 300 && pos.hasPieces(pos.side) && staticEval >= beta) {
      pos.makeNull();
      this.nullOk = false;
      // with nmpDyn the reduction grows with depth and with how far the position is above beta
      const R = this.opt.nmpDyn ? Math.min(depth, 3 + (depth >> 2) + Math.min(3, ((staticEval - beta) / 200) | 0)) : depth >= 7 ? 4 : 3;
      const s = -this.search(pos, depth - R, -beta, -beta + 1, ply + 1);
      this.nullOk = true;
      pos.unmakeNull();
      if (this.stop) return 0;
      if (s >= beta) return s > MATE - 300 ? beta : s;
    }
    // no hash move at a deep PV node: a shallow search first finds one
    if (pv && !ttMove && depth >= 5 && !excl) {
      this.search(pos, depth - 3, alpha, beta, ply);
      if (this.stop) return 0;
      if (this.ttKey[idx] === pos.h2) ttMove = this.ttMove[idx];
    }
    // a non-PV node with no hash move is probably unimportant: search it one ply shallower
    if (this.opt.iir && !pv && !ttMove && depth >= 4 && !inCheck) depth--;
    // singular extension: if every other move is clearly worse than the hash move, that move is searched one ply deeper
    let singular = 0;
    if (this.opt.singular && !excl && ply > 0 && depth >= 7 && ttMove && ttD >= depth - 3 && ttF !== 2 && Math.abs(ttS) < MATE - 300) {
      const sBeta = ttS - 2 * depth;
      this.excl = ttMove;
      const sv = this.search(pos, (depth - 1) >> 1, sBeta - 1, sBeta, ply);
      this.excl = 0;
      if (this.stop) return 0;
      if (sv < sBeta) singular = 1;
      else if (sBeta >= beta) return sBeta; // several moves beat beta: cut
    }
    const startAlpha = alpha;
    const killers = this.killers[ply] || [];
    const futile = !pv && !inCheck && depth <= 2 && staticEval + (depth === 1 ? 160 : 320) <= alpha;
    let best = -MATE, bestMove = 0, legal = 0, quietsTried = 0;
    const quietsSeen = [], capsSeen = [];
    for (const m of this.order(pos, pos.generate(), ttMove, ply)) {
      if (m === excl) continue;
      const quiet = !((m >> 17) & F_CAPTURE) && !((m >> 14) & 7);
      // late move pruning: at low depth, quiet moves far down the list rarely matter
      if (quiet && legal > 0 && !pv && !inCheck && depth <= 3 && quietsTried > (3 + depth * depth * 2) / (improving ? 1 : 2) && best > -MATE + 300) continue;
      // captures that lose material by exchange, near the leaves of a non-PV node, are not worth searching
      if (this.opt.seePrune && !quiet && !pv && !inCheck && depth <= 4 && legal > 0 && best > -MATE + 300 && m !== ttMove && pos.see(m) < -100 * depth) continue;
      // quiet moves with a bad record in this search, at the last plies, are skipped
      if (this.opt.histPrune && quiet && !pv && !inCheck && depth <= 2 && legal > 0 && best > -MATE + 300 && m !== killers[0] && m !== killers[1] && this.hist[(m & 127) * 128 + ((m >> 7) & 127)] < -3000 * depth) continue;
      const badCapture = this.opt.lmrPlus && !quiet && depth >= 3 && !pv && pos.see(m) < 0;
      if (!pos.make(m)) continue;
      legal++;
      const givesCheck = pos.inCheck();
      if (quiet && futile && legal > 1 && !givesCheck) { pos.unmake(); continue; }
      if (quiet) { quietsTried++; quietsSeen.push(m); } else if (this.opt.capHist) capsSeen.push(m);
      let s;
      if (legal === 1) s = -this.search(pos, depth - 1 + (m === ttMove ? singular : 0), -beta, -alpha, ply + 1);
      else {
        // Late, quiet moves are looked at less deeply first.
        let r = 0;
        if (depth >= 3 && legal > 2 && quiet && !inCheck && !givesCheck && m !== killers[0] && m !== killers[1]) {
          r = LMR[Math.min(depth, 63)][Math.min(legal, 63)];
          if (pv) r--;
          if (!improving) r++;
          const hv = this.hist[(m & 127) * 128 + ((m >> 7) & 127)];
          if (hv > 4000) r--;
          if (this.opt.lmrPlus && hv < -2000) r++;
          r = Math.max(0, Math.min(r, depth - 2));
        } else if (this.opt.lmrPlus && depth >= 3 && legal > 3 && badCapture && !inCheck && !givesCheck && m !== ttMove) {
          // a late capture that loses material by exchange is first looked at one ply shallower
          r = 1;
        }
        s = -this.search(pos, depth - 1 - r, -alpha - 1, -alpha, ply + 1);
        if (r && s > alpha) s = -this.search(pos, depth - 1, -alpha - 1, -alpha, ply + 1);
        if (s > alpha && s < beta) s = -this.search(pos, depth - 1, -beta, -alpha, ply + 1);
      }
      pos.unmake();
      if (this.stop) return 0;
      if (s > best) { best = s; bestMove = m; }
      if (s > alpha) alpha = s;
      if (alpha >= beta) {
        if (quiet) {
          const k = this.killers[ply] || (this.killers[ply] = [0, 0]); if (k[0] !== m) { k[1] = k[0]; k[0] = m; }
          const pm = pos.stack.length ? pos.stack[pos.stack.length - 1][0] : 0;
          if (pm) this.counter[(pm & 127) * 128 + ((pm >> 7) & 127)] = m;
          const bonus = depth * depth;
          const hi = (m & 127) * 128 + ((m >> 7) & 127); this.hist[hi] = Math.min(70000, this.hist[hi] + bonus);
          // the quiet moves tried before it were not good enough
          for (const q of quietsSeen) if (q !== m) { const qi = (q & 127) * 128 + ((q >> 7) & 127); this.hist[qi] = Math.max(-70000, this.hist[qi] - bonus); }
        }
        if (this.opt.capHist) {
          // captures have their own record, by moving piece and target square
          const bonus = Math.min(400, depth * depth), ch = this.chist;
          for (const q of capsSeen) { const qi = (pos.board[q & 127] & 7) * 128 + ((q >> 7) & 127); ch[qi] = q === m ? Math.min(16000, ch[qi] + bonus) : Math.max(-16000, ch[qi] - bonus); }
        }
        break;
      }
    }
    if (!legal) return excl ? alpha : inCheck ? -MATE + ply : this.drawScore(pos);
    // keep the deeper entry unless this one is about the same position
    if (!excl && (this.ttKey[idx] !== pos.h2 || depth >= this.ttDepth[idx] - 2 || this.ttAge[idx] !== this.age)) {
      let st = best; if (st > MATE - 300) st += ply; else if (st < -MATE + 300) st -= ply;
      this.ttKey[idx] = pos.h2; this.ttMove[idx] = bestMove; this.ttScore[idx] = st; this.ttDepth[idx] = depth; this.ttAge[idx] = this.age;
      this.ttFlag[idx] = best <= startAlpha ? 2 : best >= beta ? 1 : 0;
    }
    return best;
  }

  // level: 'novice' | 'club' | 'expert'; history: FENs of earlier positions in the game
  // Every root move's score as a player who looks k plies ahead sees it: k = 1 counts only what the move itself
  // gains (the position right after it); k >= 2 also sees the best replies k - 1 plies deep, captures to the end.
  rootScores(pos, moves, k) {
    return moves.map(m => {
      pos.make(m);
      const s = !pos.hasLegalMove() ? (pos.inCheck() ? MATE - 1 : 0) : k <= 1 ? -pos.evaluate() : -this.search(pos, k - 1, -MATE, MATE, 1);
      pos.unmake();
      return s;
    });
  }
  // a search set up from outside choose() (the human model's tests and data tools)
  prepare(pos, deadline = Infinity) {
    this.history = new Set(); this.killers = []; this.nodes = 0; this.stop = false; this.nullOk = true;
    this.hist.fill(0); this.chist.fill(0); this.excl = 0; this.counter.fill(0);
    this.age = (this.age + 1) & 255; this.rootSide = pos.side; this.contempt = 0; this.extended = false;
    this.deadline = deadline;
  }
  choose(fen, level, history = [], random = Math.random, tweak = null) {
    const pos = new Position(fen);
    this.history = new Set(history.map(f => { const q = new Position(f); return q.h1 + ':' + q.h2; }));
    this.killers = [];
    this.nodes = 0; this.stop = false; this.nullOk = true; this.hist.fill(0); this.chist.fill(0); this.excl = 0; this.counter.fill(0);
    const moves = pos.legalMoves();
    if (!moves.length) return null;
    if (moves.length === 1 && level !== 'review') return {move: Position.uci(moves[0]), depth: 0, nodes: 0};
    if (!this.noBook && ((level === 'club' && this.oldNoise) || level === 'expert' || level === 'master') ) { const b = bookMove(fen, random); if (b) return {move: b, depth: 0, nodes: 0, book: true, score: 0}; }
    let settings = {
      // the beginner and club levels play like people of about 700 and 1200 (src/human.js); noise is the old way,
      // kept for a won endgame against a bare king (below) and for matches against older versions (oldNoise)
      novice: {maxDepth: 1, time: 250, noise: 260, human: 700},
      club: {maxDepth: 3, time: 900, noise: 35, human: 1200},
      expert: {maxDepth: 64, time: 2000, noise: 0},
      master: {maxDepth: 64, time: 3500, noise: 0},
      hint: {maxDepth: 64, time: 800, noise: 0},
      review: {maxDepth: 64, time: 260, noise: 0}
    }[level] || {maxDepth: 3, time: 900, noise: 35};
    // the adaptive Simba (novice and club only) may soften or sharpen the level for this one move
    if (tweak && (level === 'novice' || level === 'club')) settings = {...settings, ...tweak};
    // the opening as people of this rating play it
    if (settings.human && !this.oldNoise && !this.noBook) { const u = humanOpening(pos, fen, settings.human, random); if (u) return {move: u, depth: 0, nodes: 0, book: true, score: 0, human: settings.human}; }
    // Finishing a won game: against a bare king even a weak Simba plays the mate out cleanly instead of wandering
    // (children otherwise get endless shuffles and a draw by repetition where they should see the mate).
    if (settings.noise) {
      const [board, turn] = fen.split(' ');
      const theirs = turn === 'w' ? /[pnbrq]/ : /[PNBRQ]/, mine = turn === 'w' ? /[QR]/ : /[qr]/;
      if (!theirs.test(board) && mine.test(board)) settings = {...settings, noise: Math.min(settings.noise, 6), maxDepth: Math.max(settings.maxDepth, 4), time: Math.max(settings.time, 500), human: 0};
    }
    this.age = (this.age + 1) & 255;
    this.rootSide = pos.side; this.contempt = level === 'review' || level === 'hint' || !this.opt.contempt ? 0 : 20;
    const started = performance.now(), budget = settings.time * this.timeScale;
    this.extended = false;
    this.deadline = started + budget;

    if (settings.human && !this.oldNoise) {
      // "Living" Simba: picks a move the way a person of this rating does (src/human.js)
      this.deadline = started + Math.max(budget, 600 * this.timeScale);
      const p = humanParams(settings.human), seen = {};
      const clip = x => Math.max(-2000, Math.min(2000, x));
      const score = k => {
        if (seen[k]) return seen[k];
        const s = this.rootScores(pos, moves, k);
        // out of time (a very slow device): the person thinks one move less deep
        return (seen[k] = this.stop && k > 1 ? score(k - 1) : s.map(clip));
      };
      const raw1 = this.rootScores(pos, moves, 1);
      const mates = raw1.map((v, i) => (v > MATE - 100 ? i : -1)).filter(i => i >= 0);
      seen[1] = raw1.map(clip);
      const caps = moves.map(m => (m >> 17) & 1);
      const checks = moves.map(m => { pos.make(m); const c = pos.inCheck() ? 1 : 0; pos.unmake(); return c; });
      const weighed = [];
      const i = humanChoice(moves.length, score, caps, checks, mates, p, random, weighed);
      // what Simba weighed: the chosen move first, then the two that came closest
      const thoughts = [i, ...weighed.sort((a, b) => b[0] - a[0]).map(x => x[1]).filter(j => j !== i)].slice(0, 3).map(j => Position.uci(moves[j]));
      // the evaluation Simba reports (adaptive level, evaluation bar): its best move seen two plies deep, no mate stamp
      // unless Simba plays the mate
      const report = mates.includes(i) ? MATE - 1 : Math.max(...score(2).filter((v, j) => !mates.includes(j) || mates.length === moves.length));
      return {move: Position.uci(moves[i]), depth: 3, nodes: this.nodes, score: report, human: settings.human, thoughts};
    }

    if (settings.noise) {
      // Score every root move, then pick among the near-best with some slack.
      let scored = [];
      for (let depth = 1; depth <= settings.maxDepth; depth++) {
        const round = [];
        for (const m of moves) {
          pos.make(m);
          const s = depth === 1 && level === 'novice' ? (pos.hasLegalMove() ? -pos.evaluate() : pos.inCheck() ? MATE - 1 : 0) : -this.search(pos, depth - 1, -MATE, MATE, 1);
          pos.unmake();
          if (this.stop) break;
          round.push([s, m]);
        }
        if (this.stop && scored.length) break;
        if (round.length === moves.length) scored = round;
        if (this.stop) break;
      }
      if (!scored.length) scored = moves.map(m => [0, m]);
      // A beginner sees an immediate mate, but otherwise plays loosely.
      // the fastest mate, not just the first move that still mates somewhere beyond (that one made Simba wander)
      const mate = scored.reduce((a, b) => (b[0] > a[0] ? b : a));
      if (mate[0] > MATE - 100) return {move: Position.uci(mate[1]), depth: settings.maxDepth, nodes: this.nodes, score: mate[0]};
      const noisy = scored.map(([s, m]) => [s + (random() * 2 - 1) * settings.noise, m]).sort((a, b) => b[0] - a[0]);
      const best = scored.reduce((a, b) => (b[0] > a[0] ? b : a));
      return {move: Position.uci(noisy[0][1]), depth: settings.maxDepth, nodes: this.nodes, score: best[0]};
    }

    let bestMove = moves[0], reached = 0, score = 0;
    for (let depth = 1; depth <= settings.maxDepth; depth++) {
      // aspiration window around the last score, widened when the result falls outside it
      let window = depth >= 4 ? 35 : MATE, lo = Math.max(-MATE, score - window), hi = Math.min(MATE, score + window), s;
      while (true) {
        s = this.search(pos, depth, lo, hi, 0);
        if (this.stop) break;
        if (s <= lo) { window *= 3; lo = Math.max(-MATE, s - window); }
        else if (s >= hi) { window *= 3; hi = Math.min(MATE, s + window); }
        else break;
      }
      const idx = pos.h1 & (TT_SIZE - 1);
      // even a cut-short iteration has searched the best move first, so its choice is usable
      if (this.ttKey[idx] === pos.h2 && this.ttMove[idx] && (!this.stop || this.ttMove[idx] !== bestMove)) {
        if (!this.stop) bestMove = this.ttMove[idx];
      }
      if (this.stop) break;
      // the score fell noticeably: allow some extra time to find a way out (once)
      if (depth >= 6 && !this.extended && s < score - 45) { this.extended = true; this.deadline += budget * .6; }
      reached = depth; score = s;
      if (Math.abs(s) > MATE - 300) break;
      // not worth starting a depth we cannot finish
      if (performance.now() - started > budget * (this.extended ? .9 : .55)) break;
    }
    return {move: Position.uci(bestMove), depth: reached, nodes: this.nodes, score};
  }
}

export function perft(pos, depth) {
  if (depth === 0) return 1;
  let n = 0;
  for (const m of pos.generate()) { if (pos.make(m)) { n += perft(pos, depth - 1); pos.unmake(); } }
  return n;
}
