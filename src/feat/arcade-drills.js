// Draw without replacement. Random order inside each block keeps answers unpredictable.
function shuffle(items) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

export const isLight = sq => ('abcdefgh'.indexOf(sq[0]) + +sq[1]) % 2 === 0;

// Eight prompts cover each quarter twice (light and dark), 64 cover the board exactly once.
export function squareDeck() {
  const groups = Array.from({length: 8}, () => []);
  for (let file = 0; file < 8; file++) for (let rank = 1; rank <= 8; rank++) {
    const sq = 'abcdefgh'[file] + rank;
    groups[4 * (file >= 4) + 2 * (rank > 4) + Number(isLight(sq))].push(sq);
  }
  const deck = [];
  let last;
  return () => {
    if (!deck.length) {
      groups.forEach(shuffle);
      for (let k = 0; k < 8; k++) deck.push(...shuffle(groups.map(group => group[k])));
      if (deck[63] === last) [deck[63], deck[62]] = [deck[62], deck[63]];
    }
    return last = deck.pop();
  };
}

// Source themes may overlap. Only one entry per puzzle, with a few sparse boards first for Sharp Eye.
export function positionDeck(pool, gentle = false) {
  const rows = [...new Map(pool.map(p => [p[0], p])).values()];
  let deck = [], last;
  return {
    size: rows.length,
    draw() {
      if (!deck.length) {
        deck = shuffle(rows.slice());
        if (gentle) {
          const first = deck.filter(p => p[1].split(' ')[0].replace(/[0-9/]/g, '').length <= 16).slice(0, 16);
          const easy = new Set(first);
          deck = deck.filter(p => !easy.has(p)).concat(first);
        }
        const i = deck.length - 1;
        if (i > 0 && deck[i] === last) [deck[i - 1], deck[i]] = [deck[i], deck[i - 1]];
      }
      return last = deck.pop();
    }
  };
}

// Four checks with a defence and four mates in random order. Don't infer the answer
// from whether a source puzzle happens to contain a non-mating check.
export function mateDeck() {
  const answers = [];
  return () => {
    if (!answers.length) answers.push(...shuffle([true, true, true, true, false, false, false, false]));
    return answers.pop();
  };
}

// Both colours can be under attack. Reject an ambiguous board entirely if a target
// is "attacked" only geometrically (e.g. by an absolutely pinned piece).
export function hangingTargets(chess, Chess) {
  const targets = [];
  let other;
  for (const row of chess.board()) for (const p of row) {
    if (!p || p.type === 'k') continue;
    const foe = p.color === 'w' ? 'b' : 'w';
    const attackers = chess.attackers(p.square, foe);
    if (!attackers.length || chess.attackers(p.square, p.color).length) continue;
    if (foe !== chess.turn() && !other) {
      // Do not hypothesise the other side's turn when it already gives check.
      if (chess.inCheck()) return [];
      const [pieces, , castling] = chess.fen().split(' ');
      other = new Chess(pieces + ' ' + foe + ' ' + castling + ' - 0 1');
    }
    const mover = foe === chess.turn() ? chess : other;
    if (!attackers.some(square => mover.moves({square, verbose: true}).some(m => m.to === p.square && m.captured))) return [];
    targets.push(p.square);
    if (targets.length > 3) return [];
  }
  return targets;
}

// Optional, round-local objectives. A slot is earned once, never lost on a miss.
// Board quarters follow the player's view, even when the surrounding text is RTL.
export function drillGoal(game, side) {
  const slots = Array({coord:4, color:4, eye:3, mate:2}[game]).fill(false);
  return {
    slots, count: 0,
    collect(sq, mate) {
      if (this.count === slots.length) return false;
      let index;
      if (game === 'coord') {
        index = (sq[0] > 'd' ? 1 : 0) + (sq[1] > '4' ? 0 : 2);
        if (side === 'b') index = 3 - index;
      } else if (game === 'color') {
        index = isLight(sq) ? 0 : 2;
        if (slots[index]) index++;
      } else if (game === 'mate') index = mate ? 0 : 1;
      else index = this.count; // Every distinct Sharp Eye target, including partial solutions.
      if (slots[index]) return false;
      slots[index] = true;
      this.count++;
      return true;
    }
  };
}
