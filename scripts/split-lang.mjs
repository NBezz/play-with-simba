// One script file per language, for a faster first load: dist/play-with-simba/app.js carries every text four
// times ([en, ru, he, fr]); each page needs one of them. This step writes app-en.js, app-ru.js, app-he.js and
// app-fr.js, where the texts of the other three languages are emptied (the arrays keep their four places, so
// the code that picks a text by its index is untouched), and points each page at its own file.
// A four-string array counts as a text only if its second string has Cyrillic letters or its third has Hebrew.
import {outputURL} from './build-target.mjs';
import {readFileSync, writeFileSync, readdirSync} from 'node:fs';
import {parseAst} from 'rollup/parseAst';
const dist = outputURL, game = new URL('play-with-simba/', dist);
const LANGS = ['en', 'ru', 'he', 'fr'];
const code = readFileSync(new URL('app.js', game), 'utf8');
const isText = n => (n.type === 'Literal' && typeof n.value === 'string') || (n.type === 'TemplateLiteral' && !n.expressions.length);
const valueOf = n => (n.type === 'Literal' ? n.value : n.quasis[0].value.cooked);
const tuples = [];
(function walk(n) {
  if (!n || typeof n.type !== 'string') return;
  if (n.type === 'ArrayExpression' && n.elements.length === 4 && n.elements.every(e => e && isText(e))
    && (/[Ѐ-ӿ]/.test(valueOf(n.elements[1])) || /[֐-׿]/.test(valueOf(n.elements[2])))) { tuples.push(n.elements.map(e => [e.start, e.end])); return; }
  for (const k in n) { const v = n[k]; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') walk(v); }
})(parseAst(code));
tuples.sort((a, b) => b[0][0] - a[0][0]);
for (const [i, lang] of LANGS.entries()) {
  let out = code;
  for (const t of tuples) for (let k = 3; k >= 0; k--) if (k !== i) out = out.slice(0, t[k][0]) + '""' + out.slice(t[k][1]);
  writeFileSync(new URL(`app-${lang}.js`, game), out);
  const page = (lang === 'en' ? '' : lang + '-') + 'play-with-simba.html', u = new URL(page, dist);
  const html = readFileSync(u, 'utf8');
  if (!html.includes('/play-with-simba/app.js')) throw new Error('no app.js link in ' + page);
  writeFileSync(u, html.replaceAll('/play-with-simba/app.js', `/play-with-simba/app-${lang}.js`));
  console.log(`split-lang: app-${lang}.js ${(out.length / 1024).toFixed(0)} KB (app.js ${(code.length / 1024).toFixed(0)} KB)`);
}
console.log('split-lang: ' + tuples.length + ' texts');
