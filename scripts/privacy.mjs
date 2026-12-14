// Generate one public notice for the selected edition. Never put the website notice in the store app.
import {writeFileSync} from 'node:fs';
import {privacyText, mobilePrivacyText} from '../src/privacy.js';
import {nativeBuild, outputURL} from './build-target.mjs';
const T = nativeBuild ? mobilePrivacyText : privacyText;
const sec = (lang, [h, d, ps]) => `<section id="${lang}" lang="${lang}"${lang === 'he' ? ' dir="rtl"' : ''}>
<h2>${h}</h2><p class="d">${d}</p>
${ps.map(p => `<p>${p}</p>`).join('\n')}
</section>`;
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Play with Simba · Privacy policy</title><meta name="robots" content="noindex">
<style>body{margin:0;background:#1a0c38;color:#f6eefe;font:17px/1.55 system-ui,sans-serif}main{max-width:44rem;margin:0 auto;padding:1.5rem 1.2rem 3rem}
nav a{color:#ffb3d1;margin-inline-end:1rem}h1{font-size:1.5rem}h2{margin-top:2.4rem;color:#ffd36b}.d{opacity:.7;font-size:.9rem}section{border-top:1px solid #ffffff22}</style>
</head><body><main>
<h1>Play with Simba · Играй с Симбой · לשחק עם סימבה · Joue avec Simba</h1>
<nav><a href="#en">English</a><a href="#ru">Русский</a><a href="#he">עברית</a><a href="#fr">Français</a></nav>
${Object.entries(T).map(([l, t]) => sec(l, t)).join('\n')}
</main></body></html>
`;
const output = new URL('play-with-simba/privacy.html', outputURL);
writeFileSync(output, html);
console.log('privacy:', output.pathname);
