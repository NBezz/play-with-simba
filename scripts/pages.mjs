// Writes the four language pages (play-with-simba.html, ru-…, he-…, fr-…).
// The first screen is plain HTML, so it shows before any script runs.
import {writeFileSync} from 'node:fs';
import {T, pick, LANGS, prefix} from '../src/content.js';
import {simbaSVG} from '../src/mascot.js';
import {ART as CITY_ART, DEFS as CITY_DEFS} from '../src/city-art.js';

const DOMAIN = 'https://tsamerethashivyon.com';
const SLUG = 'play-with-simba';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const homes = {en: '/', ru: '/ru', he: '/he', fr: '/fr'};

for (const lang of LANGS) {
  const t = k => esc(pick(T[k], lang));
  const url = l => DOMAIN + '/' + prefix(l) + SLUG;
  const html = `<!doctype html>
<html lang="${lang}" dir="${lang === 'he' ? 'rtl' : 'ltr'}" data-page-language="${lang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${t('pageTitle')} · ${t('siteHome')}</title>
<meta name="description" content="${t('lede')}">
<meta name="theme-color" content="#140b2e">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${t('siteHome')}">
<meta property="og:title" content="${t('pageTitle')}">
<meta property="og:description" content="${t('lede')}">
<meta property="og:url" content="${url(lang)}">
<meta property="og:locale" content="${{en: 'en_US', ru: 'ru_RU', he: 'he_IL', fr: 'fr_FR'}[lang]}">
<meta property="og:image" content="${DOMAIN}/play-with-simba/share-${lang}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${DOMAIN}/play-with-simba/share-${lang}.jpg">
<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/play-with-simba/manifest-${lang}.webmanifest">
<meta name="mobile-web-app-capable" content="yes">
<link rel="canonical" href="${url(lang)}">
${LANGS.map(l => `<link rel="alternate" hreflang="${l}" href="${url(l)}">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${url('en')}">
<link rel="stylesheet" href="/src/style.css">
<script type="module" src="/src/app.js"></script>
<script defer src="/giving.js?v=4"></script>
</head>
<body>
<a class="skip" href="#play-area">${t('modes')}</a>
<header class="topbar">
  <a class="brand" href="${homes[lang]}">${simbaSVG({cls: 'brand-pc'})}${t('siteHome')}</a>
  <nav class="langs" aria-label="${t('langLabel')}">
    ${LANGS.map(l => l === lang
      ? `<span aria-current="page" lang="${l}"><span class="full">${esc(pick(T.langName, l))}</span><span class="short" aria-hidden="true">${l.toUpperCase()}</span></span>`
      : `<a href="/${prefix(l)}${SLUG}" lang="${l}" hreflang="${l}" aria-label="${esc(pick(T.langName, l))}"><span class="full">${esc(pick(T.langName, l))}</span><span class="short" aria-hidden="true">${l.toUpperCase()}</span></a>`).join('\n    ')}
  </nav>
</header>
<main id="simba-app" data-mode="home">
  <script>/* open straight into a deep-linked mode, without showing the start screen first */ if (/^#(play|position-\\d)$/.test(location.hash)) document.getElementById('simba-app').dataset.mode = location.hash === '#play' ? 'play' : 'puzzle'; else if (/^#(hw|coach|learn|rep)/.test(location.hash)) document.getElementById('simba-app').dataset.mode = 'hw';</script>
  <section class="hero" aria-labelledby="title">
    <span class="hero-stars" aria-hidden="true"></span>
    <div class="hero-text">
      <p class="kicker">${t('club')}</p>
      <h1 id="title" aria-label="${t('pageTitle')}"><span class="t-a" aria-hidden="true">${t('titleA')}</span><span class="t-b" aria-hidden="true">${t('titleB')}</span></h1>
      <p class="lede">${t('lede')}</p>
      <div class="start-buttons">
        <button type="button" class="start hw" data-start="hw"><span class="start-icon" aria-hidden="true"><svg viewBox="0 0 1000 1000"><use href="#pc-wk"/></svg></span><span><strong>${t('modeHw')}</strong><small>${t('modeHwSub')}</small></span></button>
        <button type="button" class="start learn" data-start="learn"><span class="start-icon" aria-hidden="true"><svg viewBox="0 0 1000 1000"><use href="#pc-wp"/></svg></span><span><strong>${t('modeLearn')}</strong><small>${t('modeLearnSub')}</small></span></button>
        <button type="button" class="start play" data-start="play"><span class="start-icon" aria-hidden="true"><svg viewBox="0 0 1000 1000"><use href="#pc-wn"/></svg></span><span><strong>${t('modePlay')}</strong><small>${t('modePlaySub')}</small></span></button>
        <button type="button" class="start puzzle" data-start="puzzle"><span class="start-icon" aria-hidden="true"><svg viewBox="0 0 1000 1000"><use href="#pc-bq"/></svg></span><span><strong>${t('modePuzzle')}</strong><small>${t('modePuzzleSub')}</small></span></button>
        <button type="button" class="start games" data-start="games"><span class="start-icon" aria-hidden="true"><svg viewBox="0 0 1000 1000"><use href="#pc-wr"/></svg></span><span><strong>${t('modeGames')}</strong><small>${t('modeGamesSub')}</small></span></button>
        <button type="button" class="start daily" data-start="daily"><span class="start-icon" aria-hidden="true"><svg viewBox="0 0 1000 1000"><use href="#pc-wp"/></svg></span><span><strong>${t('modeDaily')}</strong><small>${t('modeDailySub')}</small></span></button>
      </div>
      <section class="mini-games" aria-label="${t('miniGames')}">
        <h2 class="mini-title">${t('miniGames')}</h2>
        <div class="mini-grid">
          <button type="button" class="mini-game g-city" data-start="city"><span class="start-icon city-icon" aria-hidden="true"><svg viewBox="-62 -118 124 124">${CITY_ART.cafe(false)}</svg></span><span><strong>${t('cityTitle')}</strong><small>${t('cityStart')}</small></span></button>
          <button type="button" class="mini-game g-eye" data-start="arcade-eye"><span class="start-icon" aria-hidden="true"><svg viewBox="0 0 1000 1000"><use href="#pc-wq"/></svg></span><span><strong>${t('arcEye')}</strong><small>${t('arcEyeSub')}</small></span><span class="new-tag">${t('cityNew')}</span></button>
          <button type="button" class="mini-game g-mate" data-start="arcade-mate"><span class="start-icon" aria-hidden="true"><svg viewBox="0 0 1000 1000"><use href="#pc-bk"/></svg></span><span><strong>${t('arcMate')}</strong><small>${t('arcMateSub')}</small></span><span class="new-tag">${t('cityNew')}</span></button>
          <button type="button" class="mini-game g-coord" data-start="arcade-coord"><span class="start-icon" aria-hidden="true"><svg viewBox="0 0 1000 1000"><use href="#pc-wn"/></svg></span><span><strong>${t('arcCoord')}</strong><small>${t('arcCoordSub')}</small></span><span class="new-tag">${t('cityNew')}</span></button>
        </div>
      </section>
    </div>
    <div class="hero-side">
      <div class="hero-demo board-host view-3d" aria-hidden="true">
        <p class="frame-label top"><span>${t('frameTop')}</span></p>
        <div class="board demo"></div>
        <p class="frame-label bottom"><span>${t('frameBottom')}</span></p>
      </div>
      <div class="hero-cat">${simbaSVG({cls: 'simba-mascot'})}</div>
    </div>
  </section>
  <nav class="mode-tabs" aria-label="${t('modes')}">
    <button type="button" data-mode-tab="play"><svg class="tab-pc" viewBox="0 0 1000 1000" aria-hidden="true"><use href="#pc-wn"/></svg><span class="full">${t('modePlay')}</span><span class="short">${t('modePlayShort')}</span></button>
    <button type="button" data-mode-tab="daily"><svg class="tab-pc" viewBox="0 0 1000 1000" aria-hidden="true"><use href="#pc-wp"/></svg><span class="full">${t('modeDaily')}</span><span class="short">${t('modeDailyShort')}</span></button>
    <button type="button" data-mode-tab="puzzle"><svg class="tab-pc" viewBox="0 0 1000 1000" aria-hidden="true"><use href="#pc-wq"/></svg><span class="full">${t('modePuzzle')}</span><span class="short">${t('modePuzzleShort')}</span></button>
    <button type="button" data-mode-tab="games"><svg class="tab-pc" viewBox="0 0 1000 1000" aria-hidden="true"><use href="#pc-wr"/></svg><span class="full">${t('modeGames')}</span><span class="short">${t('modeGamesShort')}</span></button>
    <button type="button" data-mode-tab="arcade"><svg class="tab-pc" viewBox="0 0 1000 1000" aria-hidden="true"><use href="#pc-wb"/></svg><span class="full">${t('miniGames')}</span><span class="short">${t('miniShort')}</span></button>
    <span class="respect" id="respect" aria-live="polite"></span>
    <span class="board-tools">
      <button type="button" id="theme-toggle" class="tool"></button>
      <button type="button" id="style-toggle" class="tool" aria-haspopup="dialog" aria-expanded="false"></button>
      <button type="button" id="view-toggle" class="tool" aria-pressed="true"></button>
      <button type="button" id="sound-toggle" class="tool" aria-pressed="true"></button>
      <button type="button" id="talk-toggle" class="tool" aria-pressed="true"></button>
    </span>
  </nav>
  <svg class="city-defs" width="0" height="0" aria-hidden="true" focusable="false">${CITY_DEFS}</svg>
  <section id="play-area" class="play-area" aria-label="${t('pageTitle')}">
    <div class="game-scene" aria-hidden="true"></div>
    <div class="board-col">
      <div class="hud top" hidden></div>
      <p class="simba-bubble hud-bubble" hidden></p>
      <div id="board-host" class="board-host">
        <p class="frame-label top" aria-hidden="true"><span>${t('frameTop')}</span></p>
        <div class="board"></div>
        <p class="frame-label bottom" aria-hidden="true"><span>${t('frameBottom')}</span></p>
      </div>
      <div class="eval-bar" hidden role="img"><i></i></div>
      <div class="hud bottom" hidden></div>
      <div id="board-controls" class="board-controls"></div>
    </div>
    <div class="panel-head">
      <div class="simba">
        <span class="simba-face">${simbaSVG()}</span>
        <p class="simba-bubble" hidden aria-live="polite"></p>
        <button type="button" id="voice-toggle" class="voice-toggle" aria-pressed="true"><i aria-hidden="true"></i><span>${t('voiceOn')}</span></button>
      </div>
      <div id="panel-head"></div>
    </div>
    <div class="panel-body">
      <div id="panel" class="panel"></div>
      <section id="next-steps" class="next-steps" hidden aria-live="polite"></section>
    </div>
  </section>
  <section id="stories" class="stories" aria-roledescription="carousel" aria-labelledby="stories-title">
    <div class="stories-head">
      <h2 id="stories-title">${t('storiesTitle')}</h2>
      <div class="story-nav">
        <button type="button" data-story="prev" aria-label="${t('prevCard')}"><span aria-hidden="true">${lang === 'he' ? '→' : '←'}</span></button>
        <span class="story-count" aria-live="polite"></span>
        <button type="button" data-story="next" aria-label="${t('nextCard')}"><span aria-hidden="true">${lang === 'he' ? '←' : '→'}</span></button>
      </div>
    </div>
    <ul class="story-track" tabindex="0" aria-label="${t('storiesNav')}"></ul>
  </section>
  <section id="origin" class="origin" aria-labelledby="origin-title">
    <h2 id="origin-title" class="section-title">${t('originTitle')}</h2>
    <ol class="origin-strip">
      ${[1, 2, 3, 4].map(n => `<li style="--n:${n - 1}"><span class="origin-panel" aria-hidden="true"></span><p>${t('origin' + n)}</p></li>`).join('')}
    </ol>
  </section>
</main>
<div class="scenery" aria-hidden="true">
  <svg class="sun" viewBox="0 0 200 200"><defs><linearGradient id="sunfill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe17a"/><stop offset=".55" stop-color="#ff7a59"/><stop offset="1" stop-color="#ff2d8a"/></linearGradient><mask id="stripes"><rect width="200" height="200" fill="#fff"/><g fill="#000"><rect y="112" width="200" height="4"/><rect y="126" width="200" height="6"/><rect y="142" width="200" height="8"/><rect y="160" width="200" height="10"/><rect y="180" width="200" height="12"/></g></mask></defs><circle cx="100" cy="100" r="96" fill="url(#sunfill)" mask="url(#stripes)"/></svg>
  <svg width="0" height="0" style="position:absolute"><symbol id="palm" viewBox="0 0 220 420"><g fill="#07030f"><path d="M104 420C100 320 96 236 116 126l9 2c-17 104-10 190-4 292z"/><path d="M118 120Q60 80 6 142Q60 96 118 128z"/><path d="M118 118Q72 48 28 40Q78 66 118 124z"/><path d="M116 118Q112 48 144 6Q124 60 122 120z"/><path d="M120 118Q166 56 216 58Q168 78 122 124z"/><path d="M120 120Q176 98 206 166Q170 116 120 128z"/><path d="M118 122Q78 122 38 196Q88 136 120 130z"/><path d="M122 122Q156 130 178 206Q150 140 120 130z"/><circle cx="114" cy="132" r="6"/><circle cx="126" cy="134" r="5"/></g></symbol></svg>
  <div class="haze"></div>
  <svg class="palm left" viewBox="0 0 220 420"><use href="#palm"/></svg>
  <svg class="palm small" viewBox="0 0 220 420"><use href="#palm"/></svg>
  <svg class="palm right" viewBox="0 0 220 420"><use href="#palm"/></svg>
</div>
<p id="live" class="sr-only" aria-live="polite"></p>
<noscript><p class="noscript">${t('lede')}</p></noscript>
</body>
</html>
`;
  writeFileSync(new URL('../' + prefix(lang) + SLUG + '.html', import.meta.url), html);
}
console.log('pages written');
