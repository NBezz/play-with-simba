// Build the store edition independently. Never consume, write into or delete the web output.
import {cpSync, mkdirSync, readFileSync, writeFileSync, rmSync, existsSync, readdirSync, statSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {pick,T} from '../src/content.js';
const root = new URL('../', import.meta.url), dist = new URL('mobile/.game-build/', root), www = new URL('mobile/www/', root);
const run = (...args) => execFileSync(process.execPath, args, {
  cwd: fileURLToPath(root), stdio: 'inherit', env: {...process.env, SIMBA_BUILD_TARGET:'native'}
});
run('scripts/pages.mjs');
run('node_modules/vite/bin/vite.js', 'build');
for (const step of ['copy-stockfish', 'split-lang', 'stamp', 'privacy']) run('scripts/' + step + '.mjs');
// If the wrong edition was selected, stop before replacing even the previous phone copy.
if (!readFileSync(new URL('play-with-simba/app-en.js', dist), 'utf8').includes('Star Knight') ||
    !readFileSync(new URL('play-with-simba/app.css', dist), 'utf8').includes('.sk-sky')) {
  throw new Error('Mobile edition missing. Refusing to package the web build.');
}
rmSync(www, {recursive: true, force: true}); mkdirSync(www, {recursive: true});
cpSync(new URL('play-with-simba/', dist), new URL('play-with-simba/', www), {recursive: true,
  filter: src => !/\.webmanifest$/.test(src) && !/[\\/]privacy[^\\/]*\.html$/.test(src)});
const PAGES = {en: 'play-with-simba', ru: 'ru-play-with-simba', he: 'he-play-with-simba', fr: 'fr-play-with-simba'};
// Only packaged pages get these restrictions. Local WebView files, inline
// startup logic and the Stockfish worker (with a blob WASM URL) stay usable.
// Opening a link in the system browser still goes through the adult gate.
const policy = [
  "connect-src 'self' blob: data:", "img-src 'self' blob: data:",
  "media-src 'self' blob: data:", "font-src 'self' data:",
  "worker-src 'self' blob:", "style-src 'self' 'unsafe-inline'",
  "script-src-elem 'self' 'unsafe-inline'", "object-src 'none'",
  "frame-src 'none'", "base-uri 'none'", "form-action 'none'"
].join('; ');
const networkMeta = `<meta http-equiv="Content-Security-Policy" content="${policy}">
<meta http-equiv="x-dns-prefetch-control" content="off">`;
for (const [lang, name] of Object.entries(PAGES)) {
  let html = readFileSync(new URL(name + '.html', dist), 'utf8');
  if (!/<meta charset="utf-8">/i.test(html)) throw new Error('Cannot install offline policy in ' + name);
  html = html
    .replace(/<meta charset="utf-8">/i, '$&\n' + networkMeta)
    .replace(pick(T.miniSub, lang), pick(T.miniAppSub, lang))
    .replace(/<link rel="manifest"[^>]*>\s*/g, '')
    .replace(/<script defer src="\/giving\.js[^"]*"><\/script>\s*/g, '')
    .replace(/<link rel="(?:icon|apple-touch-icon)"[^>]*>\s*/g, '')
    .replace(/(<meta name="viewport" content=")([^"]*)"/, (m, pre, c) => pre + c.split(',').map(x => x.trim()).filter(x => !/^(viewport-fit|maximum-scale|user-scalable)=/.test(x)).concat('viewport-fit=cover', 'maximum-scale=1', 'user-scalable=no').join(', ') + '"')
    .replace(/href="\/((?:(?:ru|he|fr)-)?play-with-simba)(#[^"]*)?"/g, (m, p, hash = '') => `href="/${p}.html${hash}"`);
  writeFileSync(new URL(name + '.html', www), html);
}
// the phone check (only for the GitHub run: SIMBA_SMOKE=1): mobile/smoke/smoke.js before the game's own script
if (process.env.SIMBA_SMOKE === '1') {
  cpSync(new URL('mobile/smoke/smoke.js', root), new URL('smoke.js', www));
  for (const name of Object.values(PAGES)) { const f = new URL(name + '.html', www); writeFileSync(f, readFileSync(f, 'utf8').replace('<head>', '<head>\n<script src="/smoke.js"></script>')); }
  console.log('app-www: phone check included (SIMBA_SMOKE=1)');
}
// the first page: the phone's language, or the one the player chose last time
writeFileSync(new URL('index.html', www), `<!doctype html><html><head><meta charset="utf-8">
${networkMeta}
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>Simba</title>
<style>html,body{margin:0;height:100%;background:#1a0c38}</style>
<script>
(function () {
  var pages = ${JSON.stringify(PAGES)}, pick = null;
  function known(lang) { return Object.prototype.hasOwnProperty.call(pages, lang); }
  function go() {
    try { pick = localStorage.getItem('simba-app-lang'); } catch (e) {}
    var ls = navigator.languages || [navigator.language || 'en'];
    for (var i = 0; i < ls.length && !known(pick); i++) {
      var l = String(ls[i]).slice(0, 2).toLowerCase(); pick = l === 'iw' ? 'he' : l;
    }
    location.replace(pages[known(pick) ? pick : 'en'] + '.html' + location.hash);
  }
  // Permission to overwrite the native copy belongs to this launch only.
  try { sessionStorage.removeItem('simba-kept'); } catch (e) { return go(); }
  var done = false, pending = 'simba-restore-pending';
  function finish(ready) {
    if (done) return;
    done = true;
    if (ready) try {
      localStorage.removeItem(pending);
      sessionStorage.setItem('simba-kept', '1');
    } catch (e) {}
    go();
  }
  var has = false;
  try {
    for (var i = 0; i < localStorage.length; i++) {
      var key = String(localStorage.key(i));
      if (key.indexOf('simba-') === 0 && key !== 'simba-app-lang' && key !== pending) { has = true; break; }
    }
    if (has && !localStorage.getItem(pending)) return finish(true);
    // A failed launch may still save the language and welcome screen. Retry on the next launch.
    localStorage.setItem(pending, '1');
  } catch (e) { return finish(false); }
  var P = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Preferences;
  if (!P || !P.get) return finish(false);
  setTimeout(function () { finish(false); }, 1500);
  try {
    P.get({key: 'simba-all'}).then(function (r) {
      if (done) return; // a late result belongs to the old page, never write to the running game
      try {
        if (!r || (r.value !== null && typeof r.value !== 'string')) return finish(false);
        var all = r.value === null ? {} : JSON.parse(r.value);
        if (!all || typeof all !== 'object' || Array.isArray(all)) return finish(false);
        var keys = Object.keys(all).filter(function (k) { return k.indexOf('simba-') === 0 && k !== pending; });
        if (keys.some(function (k) { return typeof all[k] !== 'string'; })) return finish(false);
        keys.forEach(function (k) { if (localStorage.getItem(k) === null) localStorage.setItem(k, all[k]); });
      } catch (e) { return finish(false); }
      finish(true);
    }, function () { finish(false); });
  } catch (e) { finish(false); }
})();
</script></head><body></body></html>
`);
// remember the language the player switches to (the switch is a plain link between the pages)
for (const name of Object.values(PAGES)) {
  const f = new URL(name + '.html', www), lang = Object.keys(PAGES).find(k => PAGES[k] === name);
  writeFileSync(f, readFileSync(f, 'utf8').replace('</head>', `<script>try { localStorage.setItem('simba-app-lang', '${lang}'); } catch (e) {}</script>\n</head>`));
}
// the build number of both apps is the game's version (163, 164, …): every new version of the game can be uploaded
const ver = readFileSync(new URL('src/app.js', root), 'utf8').match(/APP_VERSION = '(\d+)'/)?.[1];
if (ver) {
  const g = new URL('mobile/android/app/build.gradle', root), x = new URL('mobile/ios/App/App.xcodeproj/project.pbxproj', root);
  if (existsSync(g)) writeFileSync(g, readFileSync(g, 'utf8').replace(/versionCode \d+/, 'versionCode ' + ver));
  if (existsSync(x)) writeFileSync(x, readFileSync(x, 'utf8').replace(/CURRENT_PROJECT_VERSION = [^;]+;/g, `CURRENT_PROJECT_VERSION = ${ver};`));
}
let n = 0, bytes = 0; const walk = d => { for (const f of readdirSync(d)) { const p = d + '/' + f, s = statSync(p); if (s.isDirectory()) walk(p); else { n++; bytes += s.size; } } }; walk(www.pathname.replace(/\/$/, ''));
console.log(`app-www: ${n} files, ${(bytes / 1048576).toFixed(1)} MB in mobile/www`);
