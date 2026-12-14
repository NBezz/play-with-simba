// Native edition only. The player's settings own persistence. The board effects
// keep their own audio context, so muting this score never stops a spoken lesson.
// Each row is a bar: MIDI bass note, then upper voice in eighths, 0 = rest.
const themes = {
  coast: {bpm: 86, voice: 'triangle', attack: .018, decay: .54, bars: [
    [48, 72,0,76,79,0,76,74,0], [43, 71,0,74,0,79,0,0,0],
    [45, 69,0,72,76,0,79,76,0], [41, 77,0,72,0,69,0,0,0],
    [48, 76,0,79,0,84,83,79,0], [43, 74,0,71,0,0,74,0,0],
    [41, 72,0,69,0,67,0,69,0], [43, 71,0,74,0,0,0,0,0]
  ]},
  ocean: {bpm: 64, voice: 'sine', attack: .22, decay: 2.12, bars: [
    [38, 69,0,0,74,0,0], [46, 77,0,0,72,0,0], [41, 69,0,72,0,0,0], [48, 67,0,0,0,0,0],
    [38, 65,0,0,69,0,0], [46, 70,0,0,77,0,0], [41, 76,0,0,72,0,0], [48, 67,0,0,0,0,0]
  ]},
  jungle: {bpm: 106, voice: 'sine', attack: .009, decay: .38, bars: [
    [45, 69,0,0,72,76,0,79,0], [40, 76,0,71,0,0,67,0,0],
    [38, 74,0,0,69,72,0,74,0], [43, 67,0,0,71,0,0,0,0],
    [45, 81,0,79,0,0,76,72,0], [40, 71,0,0,67,0,0,0,0],
    [41, 69,0,0,72,0,69,0,0], [43, 67,0,74,0,0,0,0,0]
  ]},
  space: {bpm: 70, voice: 'sine', attack: .048, decay: 1.58, bars: [
    [40, 83,0,0,0,78,0,0,0], [48, 79,0,0,76,0,0,0,0],
    [43, 74,0,0,0,81,0,0,0], [38, 78,0,0,0,0,0,0,0],
    [40, 76,0,0,0,83,0,0,0], [48, 84,0,0,79,0,0,0,0],
    [45, 81,0,0,0,76,0,0,0], [38, 74,0,0,0,0,0,0,0]
  ]},
  castle: {bpm: 94, voice: 'triangle', attack: .042, decay: .84, bars: [
    [38, 62,0,69,0,65,67], [45, 69,0,64,0,0,0], [46, 70,0,74,0,69,0], [41, 65,0,0,0,0,0],
    [43, 67,0,70,0,74,0], [38, 77,0,74,0,69,0], [45, 64,0,69,0,73,0], [38, 74,0,0,0,0,0]
  ]}
};
let world = 'coast', music = false, haptics = false;
let live = null, subscriptions = null, paused = false, away = false;
const audioClass = () => globalThis.window?.AudioContext || globalThis.window?.webkitAudioContext;
function feedback() {
  try {
    const cap = globalThis.window?.Capacitor;
    if (cap?.isPluginAvailable?.('Haptics') === false) return null;
    return cap?.Plugins?.Haptics;
  } catch { return null; }
}
export function scoreCapabilities() {
  return {music: !!audioClass(), haptics: typeof feedback()?.impact === 'function'};
}
function allowed() {
  if (paused || away || globalThis.document?.hidden) return false;
  const toggle = globalThis.document?.getElementById?.('sound-toggle')?.getAttribute?.('aria-pressed');
  if (toggle != null) return toggle === 'true';
  try { return localStorage.getItem('simba-sound') !== 'off'; } catch { return true; }
}
function note(s, pitch, time, level, attack, decay, voice = 'sine') {
  const o = s.ctx.createOscillator(), volume = s.ctx.createGain();
  o.type = voice;
  o.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
  volume.gain.setValueAtTime(0, time);
  volume.gain.linearRampToValueAtTime(level, time + attack);
  volume.gain.exponentialRampToValueAtTime(.0001, time + attack + decay);
  o.connect(volume); volume.connect(s.bus);
  o.start(time); o.stop(time + attack + decay + .01);
}
function playStep(s) {
  const {bars, bpm, attack, decay, voice} = themes[world];
  const width = bars[0].length - 1, bar = bars[Math.floor(s.step / width)];
  const beat = s.step % width, eighth = 30 / bpm;
  const upper = bar[beat + 1], pitch = upper && world === 'space' ? upper - 12 : upper;
  const t = s.next + (world === 'jungle' && beat % 2 ? .046 : 0);
  if (!beat) note(s, bar[0], t, .040, .04, eighth * (width - 1));
  if (beat === width / 2) note(s, bar[0] + 7, t, .019, .028, eighth * 2.8);
  if (pitch) {
    note(s, pitch, t, beat ? .027 : .032, attack, decay, voice);
    if (world === 'jungle') note(s, pitch + 12, t, .011, .004, .09);
    if (world === 'space') note(s, pitch + 12, t + eighth * 1.5, .009, .08, 1.34);
    if (world === 'ocean') note(s, pitch - 12, t + .07, .016, .31, 2.27);
  }
  s.step = (s.step + 1) % (bars.length * width);
  s.next += eighth;
}
function silence() {
  const s = live;
  if (!s) return;
  live = null;
  clearTimeout(s.timer);
  try { s.bus?.disconnect(); } catch {}
  try { s.ctx.close()?.catch(() => {}); } catch {}
}
// Schedule against the audio clock. A stalled frame never causes a backlog
// of missed beats, and a stale resume callback cannot restart a closed track.
function schedule(s) {
  if (s !== live) return;
  s.timer = null;
  if (!allowed()) return silence();
  if (s.ctx.state !== 'running') return;
  try {
    const now = s.ctx.currentTime;
    s.next = Math.max(s.next, now + .02);
    while (s.next < now + .55) playStep(s);
    s.timer = setTimeout(() => schedule(s), 220);
  } catch { silence(); }
}
function sync(gesture = false) {
  if (!music || !allowed()) return silence();
  const Audio = audioClass();
  if (!Audio) return;
  try {
    if (!live) {
      live = {ctx: new Audio(), step: 0, next: 0, timer: null, pending: null};
      live.bus = live.ctx.createGain();
      live.bus.connect(live.ctx.destination);
    }
    const s = live;
    if (s.timer != null || (s.pending && gesture !== true)) return;
    if (s.ctx.state === 'running') return schedule(s);
    const request = Promise.resolve(s.ctx.resume());
    s.pending = request;
    request.then(() => {
      if (s.pending !== request) return;
      s.pending = null;
      schedule(s);
    }, () => { if (live === s && s.pending === request) silence(); });
  } catch { silence(); }
}
function listen() {
  const removers = [];
  subscriptions = removers;
  const bind = (el, name, fn) => {
    el?.addEventListener?.(name, fn);
    removers.push(() => el?.removeEventListener?.(name, fn));
  };
  const doc = globalThis.document, win = globalThis.window;
  const pause = value => { paused = value; sync(); };
  bind(doc, 'visibilitychange', sync);
  bind(doc, 'pause', () => pause(true));
  bind(doc, 'resume', () => pause(false));
  bind(win, 'pagehide', () => { away = true; silence(); });
  bind(win, 'pageshow', () => { away = false; sync(); });
  // A restored preference can precede the very first user gesture.
  const unlock = () => sync(true);
  bind(doc, 'pointerup', unlock);
  bind(doc, 'keydown', unlock);
  const toggle = doc?.getElementById?.('sound-toggle');
  if (toggle && typeof MutationObserver !== 'undefined') {
    const observer = new MutationObserver(sync);
    observer.observe(toggle, {attributes: true, attributeFilter: ['aria-pressed']});
    removers.push(() => observer.disconnect());
  }
  try {
    const handle = win?.Capacitor?.Plugins?.App?.addListener?.('appStateChange', ({isActive}) => {
      if (subscriptions === removers) pause(!isActive);
    });
    if (handle) {
      const registered = Promise.resolve(handle).catch(() => null);
      removers.push(() => registered.then(h => h?.remove?.()).catch(() => {}));
    }
  } catch {}
}
export function configureScore(options = {}) {
  if (Object.prototype.hasOwnProperty.call(themes, options.world) && world !== options.world) {
    silence();
    world = options.world;
  }
  if (typeof options.music === 'boolean') music = options.music;
  if (typeof options.haptics === 'boolean') haptics = options.haptics;
  if (music || haptics) {
    if (!subscriptions) listen();
  } else if (subscriptions) {
    for (const remove of subscriptions) remove();
    subscriptions = null;
    paused = away = false;
  }
  sync();
}
export function accentScore(kind) {
  if ((!music && !haptics) || !allowed()) return;
  // Leave room for the game's recorded sounds and victory arpeggio.
  if (live && ['right', 'win', 'promote', 'reward'].includes(kind)) {
    try {
      const level = live.bus.gain, now = live.ctx.currentTime;
      level.cancelScheduledValues(now);
      level.setTargetAtTime(.28, now, .025);
      level.setTargetAtTime(1, now + (kind === 'win' ? 1.12 : .34), .2);
    } catch {}
  }
  if (!haptics) return;
  try {
    const h = feedback();
    if (!h) return;
    const status = kind === 'win' || kind === 'reward' ? 'SUCCESS' : kind === 'wrong' ? 'ERROR' : null;
    const style = kind === 'check' ? 'HEAVY' : ['capture','promote'].includes(kind) ? 'MEDIUM' :
      ['move','castle','right','star'].includes(kind) ? 'LIGHT' : null;
    const job = status ? h.notification?.({type: status}) : style ? h.impact?.({style}) : null;
    job?.catch?.(() => {});
  } catch {}
}
