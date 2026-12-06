// Fills mobile/www for the store app from the finished build (dist): the game's own files, the four language pages
// and a first page that opens the language of the phone. Run after `npm run build`.
// What changes against the web build:
//   - links between the language pages point at the .html files (the app has no web server to add the ending);
//   - no service worker, no web manifest, no site script for donations: the app carries every file itself;
//   - the page may run under the notch and the home bar (viewport-fit=cover); the game keeps clear of them itself.
// Everything else (the game's code, its parts, its data) is copied unchanged, so the app plays exactly as the site.
import {cpSync, mkdirSync, readFileSync, writeFileSync, rmSync, existsSync, readdirSync, statSync} from 'node:fs';
const root = new URL('../', import.meta.url), dist = new URL('dist/', root), www = new URL('mobile/www/', root);
if (!existsSync(new URL('play-with-simba/', dist))) { console.error('app-www: run `npm run build` first'); process.exit(1); }
rmSync(www, {recursive: true, force: true}); mkdirSync(www, {recursive: true});
cpSync(new URL('play-with-simba/', dist), new URL('play-with-simba/', www), {recursive: true,
  filter: src => !/\.webmanifest$/.test(src) && !/[\\/]privacy[^\\/]*\.html$/.test(src)});
const PAGES = {en: 'play-with-simba', ru: 'ru-play-with-simba', he: 'he-play-with-simba', fr: 'fr-play-with-simba'};
for (const [lang, name] of Object.entries(PAGES)) {
  let html = readFileSync(new URL(name + '.html', dist), 'utf8');
  html = html
    .replace(/<link rel="manifest"[^>]*>\s*/g, '')
    .replace(/<script defer src="\/giving\.js[^"]*"><\/script>\s*/g, '')
    .replace(/<link rel="(?:icon|apple-touch-icon)"[^>]*>\s*/g, '')
    .replace(/(<meta name="viewport" content="[^"]*)"/, (m, a) => a.includes('viewport-fit') ? m : a + ', viewport-fit=cover"')
    .replace(/href="\/((?:(?:ru|he|fr)-)?play-with-simba)(#[^"]*)?"/g, (m, p, hash = '') => `href="/${p}.html${hash}"`);
  writeFileSync(new URL(name + '.html', www), html);
}
// the first page: the phone's language, or the one the player chose last time
writeFileSync(new URL('index.html', www), `<!doctype html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>Simba</title>
<style>html,body{margin:0;height:100%;background:#1a0c38}</style>
<script>
(function () {
  var pages = ${JSON.stringify(PAGES)}, pick = null;
  try { pick = localStorage.getItem('simba-app-lang'); } catch (e) {}
  if (!pages[pick]) { var ls = navigator.languages || [navigator.language || 'en'];
    for (var i = 0; i < ls.length && !pages[pick]; i++) { var l = String(ls[i]).slice(0, 2).toLowerCase(); pick = l === 'iw' ? 'he' : l; }
    if (!pages[pick]) pick = 'en'; }
  location.replace(pages[pick] + '.html' + location.hash);
})();
</script></head><body></body></html>
`);
// remember the language the player switches to (the switch is a plain link between the pages)
for (const name of Object.values(PAGES)) {
  const f = new URL(name + '.html', www), lang = Object.keys(PAGES).find(k => PAGES[k] === name);
  writeFileSync(f, readFileSync(f, 'utf8').replace('</head>', `<script>try { localStorage.setItem('simba-app-lang', '${lang}'); } catch (e) {}</script>\n</head>`));
}
let n = 0, bytes = 0; const walk = d => { for (const f of readdirSync(d)) { const p = d + '/' + f, s = statSync(p); if (s.isDirectory()) walk(p); else { n++; bytes += s.size; } } }; walk(www.pathname.replace(/\/$/, ''));
console.log(`app-www: ${n} files, ${(bytes / 1048576).toFixed(1)} MB in mobile/www`);
