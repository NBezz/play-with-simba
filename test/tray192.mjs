import assert from 'node:assert/strict';
import {sendToTray} from '../src/feat/tray192.js';

// A deterministic next frame and minimal DOM, no browser or real timers.
const frames = new Set(), lights = new Set();
const reduced = Object.assign(new EventTarget(), {matches: false});
globalThis.window = Object.assign(new EventTarget(), {innerWidth: 390, innerHeight: 750});
globalThis.matchMedia = () => reduced;
globalThis.requestAnimationFrame = fn => { frames.add(fn); return fn; };
globalThis.cancelAnimationFrame = fn => frames.delete(fn);
function tick() {
  for (const fn of frames) { frames.delete(fn); fn(); }
}
globalThis.document = {
  documentElement: {dataset: {}}, body: {append: el => lights.add(el)},
  createElement() {
    return {
      style: {}, setAttribute(k, v) { this[k] = v; },
      remove() { lights.delete(this); },
      animate(path, options) {
        return this.animation = {path, options, cancel() { this.cancelled = true; }};
      }
    };
  }
};

function fixture(ep = false, late = false) {
  const move = ep
    ? {from:'d4', to:'e3', color:'b', captured:'p', flags:'e'}
    : {from:'d4', to:'e5', color:'w', captured:'q', flags:'c'};
  const square = ep ? 'e4' : 'e5';
  const capture = {from:move.from, to:move.to, square, onLand:null};
  const board = {capture192:capture};
  const view = {reads:0, y:ep ? 90 : 650, visible:true};
  const tray = {
    getBoundingClientRect: () => ({left:80,right:240,top:view.y-10,bottom:view.y+10}),
    querySelectorAll(selector) {
      assert.equal(selector, 'use[href="#pc-' + (ep ? 'wp' : 'bq') + '"]');
      return [90, 104].map(left => ({ownerSVGElement: {
        checkVisibility: () => view.visible,
        getBoundingClientRect: () => ({left,top:view.y-9,width:18,height:18})
      }}));
    }
  };
  const $ = selector => {
    view.reads++;
    if (selector === '.hud.' + (ep ? 'top' : 'bottom') + ' .hud-taken') return tray;
    assert.equal(selector, '#board-host .square[data-square="' + square + '"]');
    return {getBoundingClientRect: () => ({left:180,top:300,width:40,height:40})};
  };
  if (late) Object.defineProperty(capture, 'onLand', {set(fn) { view.stop = fn(); }});
  sendToTray(board, move, !ep, $);
  return {capture, board, view};
}

for (const ep of [false, true]) {
  const {capture, view} = fixture(ep, ep);
  const stop = ep ? view.stop : capture.onLand();
  assert.equal(view.reads, 0);
  assert.equal(frames.size, 1);
  tick();
  assert.equal(lights.size, 1);
  const [light] = lights;
  assert.equal(light.style.pointerEvents, 'none');
  assert.equal(light['aria-hidden'], 'true');
  assert.equal(light.style.left, '170px');
  const {path, options} = light.animation;
  assert.ok(options.duration <= 300);
  assert.ok(path.every(f => f.opacity >= 0 && f.opacity < 1));
  assert.equal(path[0].opacity, 0);
  assert.equal(path.at(-1).opacity, 0);
  assert.ok(path.at(-1).transform.startsWith('translate3d(-87px,' + (view.y - 320) + 'px,0)'));
  assert.ok(!path[6].transform.startsWith('translate3d(-43.5px,'));
  if (ep) window.dispatchEvent(new Event('resize'));
  else light.animation.onfinish();
  assert.equal(lights.size, 0);
  assert.ok(light.animation.cancelled);
  stop(); stop();
}
for (const reason of ['abort','stale','hidden','lite','reduced','invisible','offscreen']) {
  const {capture, board, view} = fixture();
  const stop = capture.onLand();
  if (reason === 'abort') stop();
  if (reason === 'stale') board.capture192 = null;
  if (reason === 'hidden') document.hidden = true;
  if (reason === 'lite') document.documentElement.dataset.lite = '1';
  if (reason === 'reduced') reduced.matches = true;
  if (reason === 'invisible') view.visible = false;
  if (reason === 'offscreen') view.y = 850;
  tick();
  assert.equal(lights.size, 0, reason);
  if (!['invisible','offscreen'].includes(reason)) assert.equal(view.reads, 0);
  stop();
  document.hidden = reduced.matches = false;
  delete document.documentElement.dataset.lite;
}
const cleanup = fixture().capture.onLand();
tick();
assert.equal(lights.size, 1);
cleanup();
assert.equal(lights.size + frames.size, 0);
console.log('tray192 passed: HUD timing, matching icon, en passant, motion limits, visibility and cleanup');
