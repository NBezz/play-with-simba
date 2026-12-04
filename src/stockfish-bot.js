// Stockfish 19 (lite, single-threaded WebAssembly build by Chess.com / nmrugg, GPL-3.0) for the "Grandmaster" level.
// Loaded only when that level is chosen: about 1.9 MB, cached by the browser after the first game.
// Its files are copied next to app.js by scripts/copy-stockfish.mjs; the licence and source link sit beside them.
const MATE = 30000;
const DIR = 'stockfish/';
const FILE = 'stockfish-19-lite-single.js';

export const stockfish = {
  worker: null, ready: null, outstanding: 0, current: null, last: null, elo: 0,
  start() {
    if (this.ready) return this.ready;
    this.ready = this.wasmUrl().then(wasm => new Promise((resolve, reject) => {
      let w;
      // the engine file is fetched here and handed over as a blob, so it works whatever MIME type the server sends
      try { w = new Worker(new URL(DIR + FILE, import.meta.url) + '#' + encodeURIComponent(wasm)); } catch (e) { reject(e); return; }
      this.worker = w; this.elo = 0;
      const fail = e => { this.reset(); reject(e instanceof Error ? e : new Error('stockfish failed to load')); };
      const timer = setTimeout(() => fail(new Error('stockfish load timeout')), 30000);
      w.onerror = e => { e.preventDefault?.(); fail(new Error('stockfish worker error')); };
      w.onmessage = ({data}) => {
        if (typeof data !== 'string') return;
        if (data === 'uciok') { w.postMessage('setoption name Hash value 32'); w.postMessage('isready'); }
        else if (data === 'readyok') { clearTimeout(timer); w.onmessage = ({data}) => this.line(data); w.onerror = e => { e.preventDefault?.(); this.crash(e); }; resolve(); }
      };
      w.postMessage('uci');
    }));
    this.ready.catch(() => { this.ready = null; });
    return this.ready;
  },
  async wasmUrl() {
    if (this.blobUrl) return this.blobUrl;
    this.onProgress?.(0);
    const res = await fetch(new URL(DIR + FILE.replace(/\.js$/, '.wasm'), import.meta.url));
    if (!res.ok) throw new Error('stockfish wasm ' + res.status);
    // read in chunks so the page can show how much of the engine has arrived
    const total = +res.headers.get('content-length') || 1845971, parts = [];
    let got = 0;
    const reader = res.body?.getReader?.();
    if (reader) {
      for (;;) {
        const {done, value} = await reader.read();
        if (done) break;
        parts.push(value); got += value.byteLength;
        this.onProgress?.(Math.min(99, Math.round(100 * got / total)));
      }
    }
    const bytes = reader ? await new Blob(parts).arrayBuffer() : await res.arrayBuffer();
    this.onProgress?.(100);
    if (!WebAssembly.validate(new Uint8Array(bytes))) throw new Error('stockfish wasm invalid');
    this.blobUrl = URL.createObjectURL(new Blob([bytes], {type: 'application/wasm'}));
    return this.blobUrl;
  },
  line(data) {
    if (typeof data !== 'string') return;
    if (data.startsWith('info ') && data.includes(' score ')) {
      const m = data.match(/ depth (\d+).* score (cp|mate) (-?\d+)/);
      if (m) {
        const v = +m[3];
        this.last = {depth: +m[1], score: m[2] === 'cp' ? v : v > 0 ? MATE - (2 * v - 1) : -MATE - 2 * v};
        this.onInfo?.(this.last);
      }
    } else if (data.startsWith('bestmove')) {
      this.outstanding--;
      // a stopped search still answers: only the newest request is waiting
      if (this.outstanding === 0 && this.current) {
        const p = this.current; this.current = null;
        const move = data.split(' ')[1];
        if (!move || move === '(none)') p.reject(new Error('no move'));
        else p.resolve({move, score: this.last?.score ?? 0, depth: this.last?.depth ?? 0, engine: 'stockfish'});
      }
    }
  },
  crash(e) { const p = this.current; this.reset(); p?.reject(e instanceof Error ? e : new Error('stockfish crashed')); },
  reset() { try { this.worker?.terminate(); } catch {} this.worker = null; this.ready = null; this.outstanding = 0; this.current = null; },
  async ask(fen, movetime = 2000, {cancelled, elo = 0, onProgress, onInfo} = {}) {
    this.onProgress = onProgress; this.onInfo = onInfo;
    await this.start();
    if (cancelled?.()) throw new Error('cancelled');
    return new Promise((resolve, reject) => {
      this.current = {resolve, reject};
      this.last = null;
      this.outstanding++;
      // strength limit (UCI_Elo 1320–3190); 0 = full strength
      if (elo !== this.elo) {
        this.elo = elo;
        this.worker.postMessage('setoption name UCI_LimitStrength value ' + (elo ? 'true' : 'false'));
        if (elo) this.worker.postMessage('setoption name UCI_Elo value ' + elo);
      }
      this.worker.postMessage('position fen ' + fen);
      this.worker.postMessage('go movetime ' + movetime);
    });
  },
  stop() {
    if (this.current) { const p = this.current; this.current = null; p.reject(new Error('cancelled')); }
    if (this.worker && this.outstanding) this.worker.postMessage('stop');
  }
};
