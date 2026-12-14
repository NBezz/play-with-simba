import {face193} from './face193.js';
import {gazeFrames} from './gaze193.js';
import {feeling} from './feel193.js';

// A single owner for the live portrait. No input listeners, polling or
// choreography on the engine thread. Emotions are released by actual contact.
export function createCompanion() {
  const el = document.createElement('span');
  el.className = 's193';
  el.setAttribute('aria-hidden','true');
  el.innerHTML = face193();
  el.dataset.feeling = 'calm';
  const pupils = el.querySelector('.s193-pupils');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let disposed = false, pending, gaze, timer, current, history = [];
  const enabled = () => !disposed && !document.hidden && !reduce.matches &&
    !document.documentElement.dataset.lite && el.isConnected && !el.closest('[hidden]');
  function settle() {
    clearTimeout(timer);
    el.dataset.feeling = 'calm';
  }
  function interrupt() {
    pending = current = null;
    gaze?.cancel();
    gaze = null;
    delete el.dataset.tracking;
    settle();
  }
  function reset() {
    interrupt();
    history = [];
  }
  const signals = [[document,'pause'],[window,'pagehide'],[document,'visibilitychange'],
    [window,'simba-lite'],[reduce,'change']];
  for (const [target,event] of signals) target.addEventListener?.(event, reset);
  function destroy() {
    reset();
    disposed = true;
    for (const [target,event] of signals) target.removeEventListener?.(event, reset);
  }
  function react(mood) {
    if (!enabled()) return reset();
    clearTimeout(timer);
    el.dataset.feeling = mood;
    if (mood !== 'calm') timer = setTimeout(settle, mood === 'mate' ? 2040 : mood === 'focus' ? 780 : 1300);
  }
  function prepare(chess, move, byPlayer) {
    interrupt();
    if (!enabled() || !move?.after || chess.fen() !== move.after) return reset();
    if (history.at(-1)?.after !== move.before) history = [];
    pending = {chess, move, byPlayer};
  }
  function follow(board, step, plan) {
    const turn = pending;
    pending = null;
    if (!turn || !enabled() || board.chess !== turn.chess || step.from !== turn.move.from ||
        step.to !== turn.move.to || board.chess.fen() !== turn.move.after) return reset();
    current = turn;
    if (pupils.animate) {
      el.dataset.tracking = 'yes';
      const flight = gaze = pupils.animate(gazeFrames(board, step, plan), {duration:plan.duration, easing:'linear'});
      const done = () => {
        if (gaze !== flight) return;
        delete el.dataset.tracking;
        gaze = null;
      };
      flight.finished.then(done,done);
    }
    return () => {
      if (current !== turn) return;
      current = null;
      if (!enabled() || board.chess !== turn.chess || board.chess.fen() !== turn.move.after) return reset();
      react(feeling(board.chess, turn.move, turn.byPlayer, history));
      history = [...history.slice(-1), turn.move];
    };
  }
  return {el, react, prepare, follow, reset, destroy};
}
