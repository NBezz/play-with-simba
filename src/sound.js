// Board sounds. Moves, captures and castling use real recorded wood knocks
// (Kenney "Impact Sounds", CC0) — about 13 KB in all, fetched the first time sound plays;
// until they arrive (or if they fail) the synthesised click below stands in.
// Check, promotion and the end-of-game tunes are made on the fly with Web Audio.
import move1 from './sounds/move-1.mp3?url';
import move2 from './sounds/move-2.mp3?url';
import move3 from './sounds/move-3.mp3?url';
import cap1 from './sounds/capture-1.mp3?url';
import cap2 from './sounds/capture-2.mp3?url';
const SAMPLE_URLS = {move: [move1, move2, move3], capture: [cap1, cap2]};
const samples = {move: [], capture: []};
let loading = false, lastPick = -1;
let ctx = null, master = null;
let on = (() => { try { return localStorage.getItem('simba-sound') !== 'off'; } catch { return true; } })();

// Safari (iPhone, and the app): game sounds mix with the music that is playing and keep quiet when the phone's
// ring/silent switch is on, as a game's sounds should
try { if (navigator.audioSession && navigator.audioSession.type !== 'ambient') navigator.audioSession.type = 'ambient'; } catch {}
function audio() {
  if (!on) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = .55;
    master.connect(ctx.destination);
  }
  if (!loading) { loading = true; loadSamples(); }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function loadSamples() {
  for (const [kind, urls] of Object.entries(SAMPLE_URLS)) for (const u of urls)
    fetch(u).then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no)))
      .then(buf => samples[kind].push(buf)).catch(() => {});
}
// A recorded knock with a little pitch and level variation so repeated moves don't sound mechanical
function knock(c, t, kind, gain = 1) {
  const list = samples[kind]; if (!list.length) return false;
  let i = Math.floor(Math.random() * list.length);
  if (list.length > 1 && i === lastPick) i = (i + 1) % list.length;
  lastPick = i;
  const src = c.createBufferSource(); src.buffer = list[i];
  src.playbackRate.value = .94 + Math.random() * .14;
  const g = c.createGain(); g.gain.value = gain * (.85 + Math.random() * .15);
  src.connect(g).connect(master); src.start(t);
  return true;
}
function noise(c, t, dur, freq, q, gain) {
  const len = Math.ceil(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  const g = c.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(master); src.start(t);
}
function tone(c, t, freq, dur, gain, type = 'sine', to) {
  const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + .008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + .02);
}

export const sound = {
  get on() { return on; },
  toggle() { on = !on; try { localStorage.setItem('simba-sound', on ? 'on' : 'off'); } catch {} if (on) this.play('move'); return on; },
  play(kind) {
    const c = audio(); if (!c) return;
    const t = c.currentTime + .01;
    switch (kind) {
      case 'move': if (knock(c, t, 'move', .9)) break; noise(c, t, .05, 1900, 2.2, 1.1); tone(c, t, 190, .07, .35, 'sine', 120); break;
      case 'capture': if (knock(c, t, 'capture', 1.1)) { tone(c, t + .02, 1400, .16, .03, 'sine', 2600); break; } noise(c, t, .09, 1200, 1.4, 1.5); tone(c, t, 150, .14, .55, 'triangle', 70); tone(c, t + .03, 1400, .18, .05, 'sine', 2600); break;
      case 'check': tone(c, t, 880, .16, .18, 'triangle'); tone(c, t + .09, 1320, .22, .14, 'triangle'); break;
      case 'castle': if (knock(c, t, 'move', .85)) { knock(c, t + .12, 'move', .75); break; } noise(c, t, .05, 1900, 2.2, 1); noise(c, t + .11, .05, 1700, 2.2, 1); tone(c, t, 180, .07, .3); break;
      case 'promote': knock(c, t, 'move', .8); [523, 659, 784, 1047].forEach((f, i) => tone(c, t + i * .07, f, .28, .14, 'triangle')); break;
      case 'win': [523, 659, 784, 1047, 1319].forEach((f, i) => tone(c, t + i * .1, f, .45, .16, 'triangle')); tone(c, t + .5, 1568, .8, .08); break;
      case 'lose': [440, 392, 330, 262].forEach((f, i) => tone(c, t + i * .14, f, .4, .13, 'triangle')); break;
      case 'draw': [523, 587, 523].forEach((f, i) => tone(c, t + i * .13, f, .3, .12, 'triangle')); break;
      case 'wrong': tone(c, t, 220, .18, .16, 'square', 150); break;
      case 'right': [784, 1175].forEach((f, i) => tone(c, t + i * .09, f, .3, .15, 'triangle')); break;
      case 'tap': noise(c, t, .025, 3200, 3, .5); break;
    }
  }
};
