// Simba's own small chess engine: 0x88 board, alpha-beta search with
// quiescence, iterative deepening and a transposition table. It never talks to
// the page directly: the worker sends its move back, and the page plays it
// through chess.js, so every move on the board is checked by the rules library.

const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6, BLACK = 8;
const VAL = [0, 100, 320, 330, 500, 900, 0];
const PIECE_CHARS = '.pnbrqk';
const KNIGHT = [33, 31, 18, 14, -33, -31, -18, -14];
const KING = [1, -1, 16, -16, 17, 15, -17, -15];
const ROOK_DIRS = [1, -1, 16, -16];
const BISHOP_DIRS = [17, 15, -17, -15];
const F_CAPTURE = 1, F_EP = 2, F_CASTLE = 4, F_DOUBLE = 8;
const MATE = 30000;

// Simplified evaluation tables (Tomasz Michniewski), listed from a8 to h1 for White.
const PST = {
  1: [0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,10,10,20,30,30,20,10,10,5,5,10,25,25,10,5,5,0,0,0,20,20,0,0,0,5,-5,-10,0,0,-10,-5,5,5,10,10,-20,-20,10,10,5,0,0,0,0,0,0,0,0],
  2: [-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,0,0,0,-20,-40,-30,0,10,15,15,10,0,-30,-30,5,15,20,20,15,5,-30,-30,0,15,20,20,15,0,-30,-30,5,10,15,15,10,5,-30,-40,-20,0,5,5,0,-20,-40,-50,-40,-30,-30,-30,-30,-40,-50],
  3: [-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,10,10,5,0,-10,-10,5,5,10,10,5,5,-10,-10,0,10,10,10,10,0,-10,-10,10,10,10,10,10,10,-10,-10,5,0,0,0,0,5,-10,-20,-10,-10,-10,-10,-10,-10,-20],
  4: [0,0,0,0,0,0,0,0,5,10,10,10,10,10,10,5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,0,5,5,0,0,0],
  5: [-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20],
  6: [-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,20,20,0,0,0,0,20,20,20,30,10,0,0,10,30,20],
  7: [-50,-40,-30,-20,-20,-30,-40,-50,-30,-20,-10,0,0,-10,-20,-30,-30,-10,20,30,30,20,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,20,30,30,20,-10,-30,-30,-30,0,0,0,0,-30,-30,-50,-30,-30,-30,-30,-30,-30,-50]
};
// Convert to 0x88 lookups for both colours.
const PSQ = [[], []];
for (const key of Object.keys(PST)) {
  const t = PST[key]; const w = new Int16Array(128), b = new Int16Array(128);
  for (let i = 0; i < 64; i++) {
    const rankFromTop = i >> 3, file = i & 7;
    w[(7 - rankFromTop) * 16 + file] = t[i];
    b[rankFromTop * 16 + file] = t[i];
  }
  PSQ[0][key] = w; PSQ[1][key] = b;
}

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

  put(s, p) { const old = this.board[s]; if (old) { this.h1 ^= Z1[old][s]; this.h2 ^= Z2[old][s]; } this.board[s] = p; if (p) { this.h1 ^= Z1[p][s]; this.h2 ^= Z2[p][s]; } }

  // Returns false (and undoes) when the move leaves our king in check.
  make(m) {
    const from = m & 127, to = (m >> 7) & 127, promo = (m >> 14) & 7, fl = m >> 17;
    const b = this.board, us = this.side, piece = b[from];
    let captured = b[to], capSq = to;
    if (fl & F_EP) { capSq = us ? to + 16 : to - 16; captured = b[capSq]; }
    this.stack.push([m, captured, this.castle, this.ep, this.half, this.h1, this.h2]);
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
  // UCI-style name, e.g. e7e8q
  static uci(m) { const promo = (m >> 14) & 7; return sqName(m & 127) + sqName((m >> 7) & 127) + (promo ? PIECE_CHARS[promo] : ''); }

  evaluate() {
    const b = this.board;
    let mg = 0, eg = 0, phase = 0;
    const bishops = [0, 0];
    const pawnFiles = [new Int8Array(8), new Int8Array(8)];
    const pawns = [[], []], rooks = [[], []];
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = b[s]; if (!p) continue;
      const c = p & BLACK ? 1 : 0, t = p & 7, sign = c ? -1 : 1;
      if (t === K) { mg += sign * PSQ[c][6][s]; eg += sign * PSQ[c][7][s]; continue; }
      const v = VAL[t] + PSQ[c][t][s];
      mg += sign * v; eg += sign * v;
      if (t === P) { pawnFiles[c][s & 7]++; pawns[c].push(s); }
      else if (t === B) bishops[c]++;
      else if (t === R) rooks[c].push(s);
      if (t === N || t === B) phase += 1; else if (t === R) phase += 2; else if (t === Q) phase += 4;
    }
    for (let c = 0; c < 2; c++) {
      const sign = c ? -1 : 1, own = pawnFiles[c], opp = pawnFiles[c ^ 1];
      if (bishops[c] > 1) { mg += sign * 30; eg += sign * 45; }
      for (let f = 0; f < 8; f++) {
        if (own[f] > 1) { mg -= sign * 10 * (own[f] - 1); eg -= sign * 20 * (own[f] - 1); }
        if (own[f] && !(f > 0 && own[f - 1]) && !(f < 7 && own[f + 1])) { mg -= sign * 12 * own[f]; eg -= sign * 16 * own[f]; }
      }
      // passed pawns: no enemy pawn ahead on this or a neighbouring file
      for (const s of pawns[c]) {
        const f = s & 7, r = s >> 4, adv = c ? 7 - r : r;
        let passed = true;
        for (const e of pawns[c ^ 1]) {
          const ef = e & 7, er = e >> 4;
          if (Math.abs(ef - f) <= 1 && (c ? er < r : er > r)) { passed = false; break; }
        }
        if (passed) { mg += sign * [0, 5, 8, 14, 24, 40, 64, 0][adv]; eg += sign * [0, 10, 18, 32, 56, 90, 140, 0][adv]; }
      }
      for (const s of rooks[c]) {
        const f = s & 7;
        if (!own[f]) { const bonus = opp[f] ? 12 : 25; mg += sign * bonus; eg += sign * bonus * .6; }
      }
      // king shelter in the middlegame
      const k = this.kings[c], kf = k & 7, dir = c ? -16 : 16;
      let shield = 0;
      for (let df = -1; df <= 1; df++) {
        const f = kf + df; if (f < 0 || f > 7) continue;
        for (const step of [1, 2]) { const sq = k + df + dir * step; if (!(sq & 0x88) && b[sq] === (P | (c ? BLACK : 0))) { shield += step === 1 ? 12 : 6; break; } }
      }
      mg += sign * shield;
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
    const score = (mg * phase + eg * (24 - phase)) / 24;
    return ((this.side ? -score : score) + 10) | 0; // small bonus for the side to move
  }
}

// ---------- a small opening book, so Simba's games do not all start alike ----------
const BOOK_LINES = [
  'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6', 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6', 'e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6',
  'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6', 'e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g8f6', 'e2e4 c7c5 b1c3 b8c6 g2g3 g7g6',
  'e2e4 e7e6 d2d4 d7d5 b1c3 g8f6', 'e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5', 'e2e4 d7d5 e4d5 d8d5 b1c3 d5a5',
  'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7', 'd2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3 d5c4', 'd2d4 g8f6 c2c4 e7e6 g1f3 d7d5',
  'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6', 'd2d4 g8f6 c2c4 e7e6 b1c3 f8b4', 'd2d4 d7d5 g1f3 g8f6 c1f4 e7e6 e2e3',
  'c2c4 e7e5 b1c3 g8f6 g1f3 b8c6', 'c2c4 g8f6 b1c3 e7e6 e2e4 d7d5', 'g1f3 d7d5 g2g3 g8f6 f1g2 e7e6 e1g1',
  'e2e4 e7e5 b1c3 g8f6 f2f4 d7d5', 'e2e4 g7g6 d2d4 f8g7 b1c3 d7d6'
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
      if (!BOOK.has(key)) BOOK.set(key, new Set());
      BOOK.get(key).add(uci);
      pos.make(m);
    }
  }
}
export function bookMove(fen, random = Math.random) {
  if (!BOOK) buildBook();
  const options = BOOK.get(bookKey(new Position(fen)));
  if (!options) return null;
  const list = [...options];
  return list[Math.floor(random() * list.length)];
}

// ---------- search ----------
const TT_SIZE = 1 << 18;
export class Searcher {
  constructor() {
    this.ttKey = new Int32Array(TT_SIZE); this.ttMove = new Int32Array(TT_SIZE);
    this.ttScore = new Int32Array(TT_SIZE); this.ttDepth = new Int8Array(TT_SIZE); this.ttFlag = new Int8Array(TT_SIZE);
    this.hist = new Int32Array(128 * 128);
  }
  order(pos, moves, ttMove, ply) {
    const b = pos.board, killers = this.killers[ply] || [];
    const scored = moves.map(m => {
      let s = 0;
      if (m === ttMove) s = 1e6;
      else if ((m >> 17) & F_CAPTURE) {
        const victim = (m >> 17) & F_EP ? P : b[(m >> 7) & 127] & 7;
        s = 1e5 + VAL[victim] * 10 - VAL[b[m & 127] & 7] / 10;
      } else if ((m >> 14) & 7) s = 9e4;
      else if (m === killers[0] || m === killers[1]) s = 8e4;
      else s = this.hist[(m & 127) * 128 + ((m >> 7) & 127)];
      return [s, m];
    });
    scored.sort((a, c) => c[0] - a[0]);
    return scored.map(x => x[1]);
  }
  timeUp() {
    if ((++this.nodes & 1023) === 0 && performance.now() > this.deadline) this.stop = true;
    return this.stop;
  }
  quiesce(pos, alpha, beta, ply) {
    if (this.timeUp()) return 0;
    const stand = pos.evaluate();
    if (stand >= beta) return beta;
    if (stand > alpha) alpha = stand;
    if (ply > 40) return alpha;
    for (const m of this.order(pos, pos.generate(true), 0, 63)) {
      if (!pos.make(m)) continue;
      const s = -this.quiesce(pos, -beta, -alpha, ply + 1);
      pos.unmake();
      if (this.stop) return 0;
      if (s >= beta) return beta;
      if (s > alpha) alpha = s;
    }
    return alpha;
  }
  isRepeat(pos) {
    const n = pos.stack.length;
    for (let i = n - 2, steps = 2; i >= 0 && steps <= pos.half; i -= 2, steps += 2) {
      if (pos.stack[i][5] === pos.h1 && pos.stack[i][6] === pos.h2) return true;
    }
    return this.history.has(pos.h1 + ':' + pos.h2);
  }
  search(pos, depth, alpha, beta, ply) {
    if (ply > 0 && (pos.half >= 100 || this.isRepeat(pos))) return 0;
    const inCheck = pos.inCheck();
    if (inCheck) depth++;
    if (depth <= 0) return this.quiesce(pos, alpha, beta, ply);
    if (this.timeUp()) return 0;
    const idx = pos.h1 & (TT_SIZE - 1);
    let ttMove = 0;
    if (this.ttKey[idx] === pos.h2) {
      ttMove = this.ttMove[idx];
      if (ply > 0 && this.ttDepth[idx] >= depth) {
        const s = this.ttScore[idx], f = this.ttFlag[idx];
        if (f === 0 || (f === 1 && s >= beta) || (f === 2 && s <= alpha)) return s;
      }
    }
    const pv = beta - alpha > 1;
    // Null move: if passing still keeps us above beta, this line is good enough to cut.
    if (!pv && !inCheck && ply > 0 && depth >= 3 && this.nullOk && Math.abs(beta) < MATE - 100 && pos.hasPieces(pos.side) && pos.evaluate() >= beta) {
      pos.makeNull();
      this.nullOk = false;
      const s = -this.search(pos, depth - 3, -beta, -beta + 1, ply + 1);
      this.nullOk = true;
      pos.unmakeNull();
      if (this.stop) return 0;
      if (s >= beta) return beta;
    }
    const startAlpha = alpha;
    const killers = this.killers[ply] || [];
    let best = -MATE, bestMove = 0, legal = 0;
    for (const m of this.order(pos, pos.generate(), ttMove, ply)) {
      if (!pos.make(m)) continue;
      legal++;
      const quiet = !((m >> 17) & F_CAPTURE) && !((m >> 14) & 7);
      const givesCheck = pos.inCheck();
      let s;
      if (legal === 1) s = -this.search(pos, depth - 1, -beta, -alpha, ply + 1);
      else {
        // Late, quiet moves are looked at less deeply first.
        let r = 0;
        if (depth >= 3 && legal > 3 && quiet && !inCheck && !givesCheck && m !== killers[0] && m !== killers[1]) r = legal > 10 ? 2 : 1;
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
          const hi = (m & 127) * 128 + ((m >> 7) & 127); this.hist[hi] = Math.min(70000, this.hist[hi] + depth * depth);
        }
        break;
      }
    }
    if (!legal) return inCheck ? -MATE + ply : 0;
    this.ttKey[idx] = pos.h2; this.ttMove[idx] = bestMove; this.ttScore[idx] = best; this.ttDepth[idx] = depth;
    this.ttFlag[idx] = best <= startAlpha ? 2 : best >= beta ? 1 : 0;
    return best;
  }

  // level: 'novice' | 'club' | 'expert'; history: FENs of earlier positions in the game
  choose(fen, level, history = [], random = Math.random) {
    const pos = new Position(fen);
    this.history = new Set(history.map(f => { const q = new Position(f); return q.h1 + ':' + q.h2; }));
    this.killers = [];
    this.nodes = 0; this.stop = false; this.nullOk = true; this.hist.fill(0);
    const moves = pos.legalMoves();
    if (!moves.length) return null;
    if (moves.length === 1 && level !== 'review') return {move: Position.uci(moves[0]), depth: 0, nodes: 0};
    if (level === 'club' || level === 'expert') { const b = bookMove(fen, random); if (b) return {move: b, depth: 0, nodes: 0, book: true, score: 0}; }
    const settings = {
      novice: {maxDepth: 1, time: 250, noise: 260},
      club: {maxDepth: 3, time: 900, noise: 35},
      expert: {maxDepth: 64, time: 1600, noise: 0},
      hint: {maxDepth: 64, time: 800, noise: 0},
      review: {maxDepth: 64, time: 260, noise: 0}
    }[level] || {maxDepth: 3, time: 900, noise: 35};
    this.deadline = performance.now() + settings.time * (this.timeScale || 1);

    if (settings.noise) {
      // Score every root move, then pick among the near-best with some slack.
      let scored = [];
      for (let depth = 1; depth <= settings.maxDepth; depth++) {
        const round = [];
        for (const m of moves) {
          pos.make(m);
          const s = depth === 1 && level === 'novice' ? (pos.legalMoves().length ? -pos.evaluate() : pos.inCheck() ? MATE - 1 : 0) : -this.search(pos, depth - 1, -MATE, MATE, 1);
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
      const mate = scored.find(([s]) => s > MATE - 100);
      if (mate) return {move: Position.uci(mate[1]), depth: settings.maxDepth, nodes: this.nodes};
      const noisy = scored.map(([s, m]) => [s + (random() * 2 - 1) * settings.noise, m]).sort((a, b) => b[0] - a[0]);
      const best = scored.reduce((a, b) => (b[0] > a[0] ? b : a));
      return {move: Position.uci(noisy[0][1]), depth: settings.maxDepth, nodes: this.nodes, score: best[0]};
    }

    let bestMove = moves[0], reached = 0, score = 0;
    for (let depth = 1; depth <= settings.maxDepth; depth++) {
      const s = this.search(pos, depth, -MATE, MATE, 0);
      if (this.stop) break;
      const idx = pos.h1 & (TT_SIZE - 1);
      if (this.ttKey[idx] === pos.h2 && this.ttMove[idx]) bestMove = this.ttMove[idx];
      reached = depth; score = s;
      if (Math.abs(s) > MATE - 100) break;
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
