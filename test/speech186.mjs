// No browser, network, global voice engine or audio device. The timer is virtual.
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {T, pick} from '../src/content.js';

const src = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
const code = src.slice(src.indexOf('let spoke ='), src.indexOf('const learnStore ='));
const voice = (lang, localService = true) => ({lang, localService});
const text = 'הפרש קופץ.';
function fixture(lang = 'he', mobileEdition = true) {
  let id = 0, taps = 0;
  const timers = new Map(), listeners = new Set(), notes = [], requests = [];
  const synth = {
    voices: [voice('he-IL')], getVoices() { return this.voices; },
    speak(u) { requests.push(u); }, cancel() { this.cancels++; }, cancels: 0,
    addEventListener(k, fn) { assert.equal(k, 'voiceschanged'); listeners.add(fn); },
    removeEventListener(k, fn) { assert.equal(k, 'voiceschanged'); listeners.delete(fn); }
  };
  const ctx = {
    lang, mobileEdition, pick, t:k => pick(T[k], lang), banner:title => notes.push(title),
    navigator: {audioSession:{type:'ambient'}}, speechSynthesis:synth,
    window: {get speechSynthesis() { taps++; return synth; }},
    SpeechSynthesisUtterance:class { constructor(input) { this.text = input; } },
    setTimeout(fn, ms) { assert.ok(ms > 0 && ms < 5000); timers.set(++id, fn); return id; },
    clearTimeout(k) { timers.delete(k); }
  };
  const api = runInNewContext(code + '\n;({speak,hush})', ctx);
  api.hush();
  assert.equal(taps, 0);
  assert.equal(synth.cancels, 0);
  return {...api, synth, ctx, notes, requests, audio:ctx.navigator.audioSession,
    ready: () => [...listeners].forEach(fn => fn({type:'voiceschanged'})),
    tick: () => [...timers.values()].forEach(fn => fn()),
    clean() { assert.equal(timers.size, 0); assert.equal(listeners.size, 0); }};
}

test('missing Hebrew, then a local Hebrew voice. No English fallback or duplicate', () => {
  const f = fixture();
  f.synth.voices = [voice('en-US'), voice('hel')];
  f.speak(text);
  assert.deepEqual(f.notes, [pick(T.voiceMissing, 'he')]);
  assert.equal(f.requests.length, 0); f.clean();
  f.synth.voices = [voice('he-IL', false), voice('iw_IL')];
  f.speak(text); f.ready(); f.tick();
  assert.equal(f.requests.length, 1);
  const u = f.requests[0];
  assert.equal(u.lang, 'he-IL'); assert.equal(u.voice, f.synth.voices[1]); assert.equal(u.text, text);
  assert.equal(f.audio.type, 'playback'); u.onend(); assert.equal(f.audio.type, 'ambient'); f.clean();
});
test('initially empty voices, late event or last timer probe speak exactly once', () => {
  for (const tag of ['he', 'he_IL', 'iw-IL', 'he-IL', 'en-US', 'fr-FR', 'ru-RU']) {
    const f = fixture(tag.startsWith('iw') ? 'he' : tag.slice(0, 2));
    f.synth.voices = []; f.speak(text); f.ready();
    assert.equal(f.requests.length, 0); assert.equal(f.notes.length, 0);
    f.synth.voices = [voice(tag)];
    if (tag !== 'he_IL') f.ready();
    f.tick(); f.ready(); assert.equal(f.requests.length, 1);
    assert.equal(f.requests[0].voice.lang, tag);
    f.requests[0].onend(); f.clean();
  }
});
test('permanently empty list and cancelled lesson cannot play later', () => {
  for (const abandon of [true, false]) {
    const f = fixture(); f.synth.voices = []; f.speak(text);
    if (abandon) f.hush();
    f.tick(); f.synth.voices = [voice('he')]; f.ready();
    assert.equal(f.requests.length, 0); assert.equal(f.notes.length, abandon ? 0 : 1);
    assert.equal(f.audio.type, 'ambient'); f.clean();
  }
});
test('stale callbacks never affect the next reading. Hush restores even without onend', () => {
  const f = fixture(); f.audio.type = 'auto';
  f.speak(text); f.speak(text);
  assert.equal(f.synth.cancels, 1); assert.equal(f.requests.length, 2);
  f.requests[0].onerror({error:'synthesis-failed'}); f.requests[0].onend();
  assert.equal(f.audio.type, 'playback'); assert.equal(f.notes.length, 0);
  f.hush(); f.hush(); f.requests[1].onerror({error:'canceled'});
  assert.equal(f.synth.cancels, 2); assert.equal(f.audio.type, 'auto');
  assert.equal(f.notes.length, 0); f.clean();
});
test('engine error, rejected voice, failed list or synchronous throw restores audio and allows retry', () => {
  for (const fault of ['speak','voice','getVoices','onerror']) {
    const f = fixture();
    const fail = () => { throw Error('simulated'); };
    const Original = f.ctx.SpeechSynthesisUtterance, saved = f.synth[fault];
    if (fault === 'voice') f.ctx.SpeechSynthesisUtterance = class { set voice(v) { fail(); } };
    else if (fault !== 'onerror') f.synth[fault] = fail;
    f.speak(text);
    if (fault === 'onerror') f.requests[0].onerror({error:'synthesis-failed'});
    assert.equal(f.audio.type, 'ambient'); assert.equal(f.notes.length, 1); f.clean();
    f.ctx.SpeechSynthesisUtterance = Original; f.synth[fault] = saved;
    f.speak(text); assert.equal(f.audio.type, 'playback');
    f.requests.at(-1).onend(); f.clean();
  }
});
test('no audioSession support still allows speech', () => {
  const f = fixture();
  Object.defineProperty(f.ctx.navigator, 'audioSession', {get(){ throw Error('not available'); }});
  f.speak(text); assert.equal(f.requests.length, 1); f.requests[0].onend(); f.clean();
});
test('browser copy keeps the existing language-only request for empty lists', () => {
  const f = fixture('he', false);
  f.synth.voices = []; f.speak(text);
  assert.equal(f.requests.length, 1); assert.equal(f.requests[0].lang, 'he-IL');
  assert.equal(f.requests[0].voice, undefined); f.requests[0].onend(); f.clean();
});
test('mobile never asks a network or unclassified voice to read a lesson', () => {
  for (const lang of ['en', 'he', 'ru', 'fr']) {
    for (const v of [voice(lang, false), {lang}, {lang, localService: 'false'}]) {
      const f = fixture(lang);
      f.synth.voices = [v];
      f.speak(text); f.ready(); f.tick();
      assert.equal(f.requests.length, 0);
      assert.deepEqual(f.notes, [pick(T.voiceMissing, lang)]);
      f.clean();
      f.synth.voices.push(voice(lang, true));
      f.speak(text); f.ready(); f.tick();
      assert.equal(f.requests.length, 1);
      assert.equal(f.requests[0].voice, f.synth.voices[1]);
      f.requests[0].onend(); f.clean();
    }
  }
});
