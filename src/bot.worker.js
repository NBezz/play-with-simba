import {Searcher, bookMove} from './engine.js';
const searcher = new Searcher();
self.onmessage = ({data}) => {
  if (data.type === 'review') {
    // Post-game review: score every position of the game (side-to-move point of view) with the engine's best move.
    const {id, fens} = data;
    for (let i = 0; i < fens.length; i++) {
      const r = searcher.choose(fens[i], 'review', fens.slice(0, i));
      self.postMessage({id, type: 'progress', i, score: r ? r.score ?? 0 : null, move: r ? r.move : null, depth: r ? r.depth : 0});
    }
    self.postMessage({id, type: 'done'});
    return;
  }
  if (data.type === 'book') { self.postMessage({id: data.id, move: bookMove(data.fen)}); return; }
  const {id, fen, level, history, tweak} = data;
  const result = searcher.choose(fen, level, history || [], Math.random, tweak || null);
  self.postMessage({id, ...result});
};
