// node test/score189.mjs. Simulated audio clock, no browser, speaker or vibration.
import assert from 'node:assert/strict';
import {getEventListeners} from 'node:events';
import {configureScore, accentScore, scoreCapabilities} from '../src/feat/score189.js';
const doc = globalThis.document = new EventTarget();
const win = globalThis.window = new EventTarget();
const timers = new Map(), observations = new Set(), appListeners = new Set();
let seq = 0, muted = false, deferred, suspended = false;
const contexts = [], pulses = [];
const flush = () => new Promise(resolve => setImmediate(resolve));
globalThis.setTimeout = (fn, ms) => { timers.set(++seq, {fn, ms}); return seq; };
globalThis.clearTimeout = id => timers.delete(id);
const button = {getAttribute: name => name === 'aria-pressed' ? String(!muted) : null};
doc.getElementById = id => id === 'sound-toggle' ? button : null;
globalThis.MutationObserver = class {
  constructor(fn) { this.fn = fn; }
  observe(el) { assert.equal(el, button); observations.add(this.fn); }
  disconnect() { observations.delete(this.fn); }
};
function mute(value) { muted = value; for (const fn of observations) fn(); }
function event(target, name) { target.dispatchEvent(new Event(name)); }
function advance() {
  const ctx = contexts.at(-1);
  assert.equal(timers.size, 1);
  for (const [id, t] of [...timers]) {
    timers.delete(id); ctx.currentTime += t.ms / 1000; t.fn();
  }
}
class Audio {
  constructor() {
    contexts.push(this);
    this.currentTime = 0;
    this.state = suspended ? 'suspended' : 'running';
    this.notes = []; this.duck = [];
  }
  createGain() {
    const gain = {setValueAtTime(){}, linearRampToValueAtTime(){}, exponentialRampToValueAtTime(){},
      cancelScheduledValues(){}, setTargetAtTime: (...args) => this.duck.push(args)};
    return {gain, connect(){}, disconnect: () => { this.muted = true; }};
  }
  createOscillator() {
    const tone = {frequency:{}, connect(){}, start(t) { this.startTime = t; },
      stop: t => this.notes.push([tone.frequency.value, tone.startTime, t, tone.type])};
    return tone;
  }
  resume() { return new Promise(resolve => { deferred = resolve; }); }
  close() { this.state = 'closed'; return Promise.resolve(); }
}
const haptic = {impact: opts => pulses.push(opts), notification: opts => pulses.push(opts)};
win.Capacitor = {Plugins: {Haptics: haptic, App: {addListener(name, callback) {
  assert.equal(name, 'appStateChange');
  appListeners.add(callback);
  return Promise.resolve({remove: () => appListeners.delete(callback)});
}}}};
assert.deepEqual(scoreCapabilities(), {music:false, haptics:true});
configureScore(); accentScore('win');
assert.equal(pulses.length, 0); assert.equal(contexts.length, 0);
configureScore({haptics:true, music:true});
assert.equal(contexts.length, 0);
for (const name of ['move','capture','check','win','wrong','tap']) accentScore(name);
assert.deepEqual(pulses, [{style:'LIGHT'}, {style:'MEDIUM'}, {style:'HEAVY'}, {type:'SUCCESS'}, {type:'ERROR'}]);
win.AudioContext = Audio;
const unique = new Set();
for (const world of ['coast','space','ocean','jungle','castle']) {
  configureScore({world});
  const current = contexts.at(-1);
  configureScore({world}); configureScore({world:'constructor'});
  assert.equal(contexts.at(-1), current);
  for (let i=0; i<164; i++) advance();
  assert(current.notes.length > 46);
  for (const [hz, start, end] of current.notes) {
    assert(hz > 60 && hz < 2000 && start >= 0 && end > start && end-start < 3.5, JSON.stringify({world, hz, start, end}));
  }
  unique.add(JSON.stringify(current.notes.map(n => n[0])));
  assert.equal(observations.size, 1); assert.equal(appListeners.size, 1);
  assert.equal(getEventListeners(doc, 'pause').length, 1);
}
assert.equal(unique.size, 5);
assert(contexts.slice(0,-1).every(c => c.muted && c.state === 'closed'));
accentScore('right');
assert.deepEqual(contexts.at(-1).duck.map(d => d[0]), [.28,1]);
mute(true); accentScore('win');
assert.equal(pulses.length, 6); assert.equal(timers.size,0);
assert(contexts.at(-1).muted);
mute(false); advance();
doc.hidden = true; event(doc,'visibilitychange');
assert.equal(timers.size,0); accentScore('right'); assert.equal(pulses.length,6);
event(doc,'pause'); doc.hidden=false; event(doc,'visibilitychange');
assert.equal(timers.size,0); event(doc,'resume'); advance();
event(win,'pagehide'); assert.equal(timers.size,0); event(win,'pageshow'); advance();
const [state] = appListeners;
state({isActive:false}); assert.equal(timers.size,0);
state({isActive:true}); advance();
configureScore({music:false}); assert.equal(timers.size,0);
accentScore('right'); assert.equal(pulses.length,7);
suspended = true;
configureScore({music:true}); assert.equal(timers.size,0);
const blocked = deferred;
event(doc,'pointerup');
const fresh = deferred;
assert.notEqual(blocked, fresh);
contexts.at(-1).state = 'running';
fresh(); await flush(); advance();
blocked(); await flush(); assert.equal(timers.size,1);
configureScore({world:'coast'}); assert.equal(timers.size,0);
configureScore({music:false,haptics:false}); deferred(); await flush();
assert.equal(appListeners.size,0); assert.equal(observations.size,0);
assert.equal(timers.size,0);
for (const name of ['pause','resume','pointerup','keydown','visibilitychange']) assert.equal(getEventListeners(doc,name).length,0);
for (const name of ['pagehide','pageshow']) assert.equal(getEventListeners(win,name).length,0);
state({isActive:true}); assert.equal(timers.size,0);
assert(contexts.every(c => c.muted && c.state === 'closed'));
win.Capacitor.isPluginAvailable = () => false;
assert.deepEqual(scoreCapabilities(), {music:true,haptics:false});
configureScore({haptics:true}); accentScore('win'); assert.equal(pulses.length,7);
win.Capacitor.isPluginAvailable = () => true;
haptic.impact = () => {throw new Error('missing motor');};
haptic.notification = () => Promise.reject(new Error('unavailable'));
accentScore('right'); accentScore('win');
configureScore({haptics:false}); await flush();
assert.equal(appListeners.size,0);
console.log('PASS 5 different original scores, native feedback, mute, interruption, stale resume and cleanup');
