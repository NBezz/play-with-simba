// Sculpted chess pieces drawn as SVG. The outlines come from the club's board font
// (crosses removed). Each piece is lit like an object under a sunset: a warm key light
// from the top left, a pink rim from the left, a cyan rim from the right, a glossy
// streak, soft shading at the foot, and a contact shadow on the board.
import {PATHS} from './piece-paths.js';
import {REAL} from './pieces-real.js';

// A second set with its own shapes: flat geometric pieces drawn by hand for this room.
const GEO = {"p": {"o": "M250 -46Q250 -70 274 -70H726Q750 -70 750 -46V10Q750 34 726 34H274Q250 34 250 10ZM410 -390L590 -390L670 -60L330 -60ZM372 -510a128 128 0 1 0 256 0a128 128 0 1 0 -256 0Z", "i": "M395 -372h210v-34h-210z"}, "r": {"o": "M250 -46Q250 -70 274 -70H726Q750 -70 750 -46V10Q750 34 726 34H274Q250 34 250 10ZM345 -60L372 -500L628 -500L655 -60ZM290 -720h96v74h66v-74h96v74h66v-74h96v236h-420z", "i": "M330 -524h340v-34h-340z"}, "n": {"o": "M250 -46Q250 -70 274 -70H726Q750 -70 750 -46V10Q750 34 726 34H274Q250 34 250 10ZM320 -60L352 -300Q318 -470 420 -610Q480 -690 560 -730L596 -800L640 -716Q742 -640 772 -500L788 -392L716 -340L604 -430L556 -372Q650 -280 676 -60Z", "i": "M586 -590a26 26 0 1 0 52 0a26 26 0 1 0 -52 0ZM420 -606Q360 -470 384 -300L352 -300Q318 -470 420 -610Z"}, "b": {"o": "M250 -46Q250 -70 274 -70H726Q750 -70 750 -46V10Q750 34 726 34H274Q250 34 250 10ZM420 -360L580 -360L668 -60L332 -60ZM500 -770Q650 -640 630 -500Q618 -420 590 -372L410 -372Q382 -420 370 -500Q350 -640 500 -770ZM460 -800a40 40 0 1 0 80 0a40 40 0 1 0 -80 0Z", "i": "M520 -640L560 -610L480 -470L440 -500Z"}, "q": {"o": "M250 -46Q250 -70 274 -70H726Q750 -70 750 -46V10Q750 34 726 34H274Q250 34 250 10ZM262 -610L384 -400L398 -690L500 -420L602 -690L616 -400L738 -610L664 -60L336 -60ZM224 -630a38 38 0 1 0 76 0a38 38 0 1 0 -76 0ZM360 -712a38 38 0 1 0 76 0a38 38 0 1 0 -76 0ZM564 -712a38 38 0 1 0 76 0a38 38 0 1 0 -76 0ZM700 -630a38 38 0 1 0 76 0a38 38 0 1 0 -76 0ZM456 -760a44 44 0 1 0 88 0a44 44 0 1 0 -88 0Z", "i": "M345 -150h310l6 -40h-322z"}, "k": {"o": "M250 -46Q250 -70 274 -70H726Q750 -70 750 -46V10Q750 34 726 34H274Q250 34 250 10ZM336 -60L290 -520Q500 -640 710 -520L664 -60ZM468 -850h64v76h76v64h-76v130h-64v-130h-76v-64h76z", "i": "M345 -150h310l6 -40h-322zM318 -470Q500 -560 682 -470L680 -436Q500 -524 320 -436Z"}};
const VB = '0 -900 1000 1000';
let installed = false;

export function installPieces() {
  if (installed) return;
  installed = true;
  const types = Object.keys(PATHS);
  const user = 'gradientUnits="userSpaceOnUse"';
  const defs = `
  <linearGradient id="pw-body" ${user} x1="250" y1="-800" x2="700" y2="40"><stop offset="0" stop-color="#ffffff"/><stop offset=".38" stop-color="#fbf1e6"/><stop offset=".75" stop-color="#e9cfb2"/><stop offset="1" stop-color="#b78e6c"/></linearGradient>
  <linearGradient id="pb-body" ${user} x1="250" y1="-800" x2="700" y2="40"><stop offset="0" stop-color="#8a6ccf"/><stop offset=".3" stop-color="#4a2c86"/><stop offset=".7" stop-color="#1d0d3d"/><stop offset="1" stop-color="#07030f"/></linearGradient>
  <linearGradient id="pw-edge" ${user} x1="0" y1="-800" x2="0" y2="40"><stop offset="0" stop-color="#6c4a8f"/><stop offset="1" stop-color="#2a1145"/></linearGradient>
  <linearGradient id="pb-edge" ${user} x1="0" y1="-800" x2="0" y2="40"><stop offset="0" stop-color="#1a0a33"/><stop offset="1" stop-color="#000"/></linearGradient>
  <linearGradient id="p-rim" ${user} x1="150" y1="0" x2="850" y2="0"><stop offset="0" stop-color="#ff4f9a"/><stop offset=".32" stop-color="#ff4f9a" stop-opacity="0"/><stop offset=".68" stop-color="#3de0ff" stop-opacity="0"/><stop offset="1" stop-color="#3de0ff"/></linearGradient>
  <linearGradient id="p-streak" ${user} x1="0" y1="-820" x2="0" y2="-60"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".55" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <linearGradient id="p-foot" ${user} x1="0" y1="-260" x2="0" y2="40"><stop offset="0" stop-color="#12061f" stop-opacity="0"/><stop offset="1" stop-color="#12061f" stop-opacity=".55"/></linearGradient>
  <radialGradient id="p-glow" ${user} cx="380" cy="-620" r="420"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  <radialGradient id="p-shadow"><stop offset="0" stop-color="#0a0418" stop-opacity=".7"/><stop offset=".6" stop-color="#0a0418" stop-opacity=".25"/><stop offset="1" stop-color="#0a0418" stop-opacity="0"/></radialGradient>
  ${types.map(t => `<path id="po-${t}" d="${PATHS[t].o}"/><path id="pi-${t}" d="${PATHS[t].i}"/><clipPath id="pc-clip-${t}"><use href="#po-${t}"/></clipPath><path id="go-${t}" d="${GEO[t].o}"/><path id="gi-${t}" d="${GEO[t].i}"/><clipPath id="gc-clip-${t}"><use href="#go-${t}"/></clipPath>`).join('')}
  ${['w', 'b'].map(c => types.map(t => `
  <symbol id="pc-${c}${t}" viewBox="${VB}" overflow="visible">
    <ellipse class="pc-ground" cx="520" cy="30" rx="360" ry="78" fill="url(#p-shadow)"/>
    <g class="ps-std">
    <use href="#po-${t}" fill="url(#p${c}-edge)" stroke="url(#p${c}-edge)" stroke-width="46" stroke-linejoin="round"/>
    <use href="#po-${t}" fill="url(#p${c}-body)"/>
    <g clip-path="url(#pc-clip-${t})">
      <rect x="0" y="-900" width="1000" height="1000" fill="url(#p-glow)" opacity="${c === 'w' ? .55 : .35}"/>
      <rect x="0" y="-900" width="1000" height="1000" fill="url(#p-foot)"/>
      <rect x="330" y="-880" width="62" height="900" rx="31" fill="url(#p-streak)" opacity="${c === 'w' ? .75 : .45}"/>
      <use href="#po-${t}" fill="none" stroke="url(#p-rim)" stroke-width="${c === 'w' ? 34 : 46}" opacity="${c === 'w' ? .55 : .95}"/>
    </g>
    <use href="#pi-${t}" fill="${c === 'w' ? '#fffaf2' : '#b79cff'}" opacity="${c === 'w' ? .95 : .45}" transform="translate(0 16)"/>
    <use href="#pi-${t}" fill="${c === 'w' ? '#5b3d7c' : '#020107'}" opacity="${c === 'w' ? .8 : .95}"/>
    </g>
    <g class="ps-real"><ellipse cx="540" cy="-58" rx="430" ry="158" fill="url(#p-shadow)"/><image data-real="${c}${t}" x="-39" y="-1233" width="1079" height="1395" preserveAspectRatio="none"/></g>
    <g class="ps-geo">
    <use href="#go-${t}" fill="url(#p${c}-edge)" stroke="url(#p${c}-edge)" stroke-width="46" stroke-linejoin="round"/>
    <use href="#go-${t}" fill="url(#p${c}-body)"/>
    <g clip-path="url(#gc-clip-${t})">
      <rect x="0" y="-900" width="1000" height="1000" fill="url(#p-glow)" opacity="${c === 'w' ? .55 : .35}"/>
      <rect x="0" y="-900" width="1000" height="1000" fill="url(#p-foot)"/>
      <rect x="330" y="-880" width="62" height="900" rx="31" fill="url(#p-streak)" opacity="${c === 'w' ? .75 : .45}"/>
      <use href="#go-${t}" fill="none" stroke="url(#p-rim)" stroke-width="${c === 'w' ? 34 : 46}" opacity="${c === 'w' ? .55 : .95}"/>
    </g>
    <use href="#gi-${t}" fill="${c === 'w' ? '#fffaf2' : '#b79cff'}" opacity="${c === 'w' ? .95 : .45}" transform="translate(0 16)"/>
    <use href="#gi-${t}" fill="${c === 'w' ? '#5b3d7c' : '#020107'}" opacity="${c === 'w' ? .8 : .95}"/>
    </g>
  </symbol>`).join('')).join('')}`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
  svg.style.position = 'absolute';
  svg.innerHTML = `<defs>${defs}</defs>`;
  document.body.prepend(svg);
}

export function pieceSVG(code, cls = '') {
  return `<svg class="pc-svg ${cls}" viewBox="0 0 1000 1000" aria-hidden="true" focusable="false"><use href="#pc-${code}"/></svg>`;
}

// A flat preview of the geometric set for the style menu (the live set is switched by CSS on <html>).
export function geoMini(type, fill, edge) {
  return `<svg class="pc-svg mini" viewBox="0 0 1000 1000" aria-hidden="true"><g transform="translate(0 900)"><path d="${GEO[type].o}" fill="${fill}" stroke="${edge}" stroke-width="46" stroke-linejoin="round" paint-order="stroke"/><path d="${GEO[type].i}" fill="${edge}"/></g></svg>`;
}

// The same small preview for the drawn sets, which the symbols cannot give while the real set is shown.
export function stdMini(type, fill, edge) {
  return `<svg class="pc-svg mini" viewBox="0 0 1000 1000" aria-hidden="true"><g transform="translate(0 900)"><path d="${PATHS[type].o}" fill="${fill}" stroke="${edge}" stroke-width="46" stroke-linejoin="round" paint-order="stroke"/><path d="${PATHS[type].i}" fill="${edge}" opacity=".8"/></g></svg>`;
}
// The "real" set (v180): twelve pictures of pieces turned in 3D (scripts/piece-render).
// The groups are shown and hidden by style on the elements themselves: a stylesheet rule for this set did not reach the
// copies that <use> draws in Chromium (it does for the geometric set), an inline style does. The first time, the set is
// shown only when all twelve pictures have arrived (until then, and if they never do, the drawn set stays); after
// that the browser has them, and the set is there from the first frame.
const realShow = on => {
  for (const g of document.querySelectorAll('symbol[id^=pc-] .ps-std, symbol[id^=pc-] .pc-ground')) g.style.display = on ? 'none' : '';
  for (const g of document.querySelectorAll('symbol[id^=pc-] .ps-real')) g.style.display = on ? 'inline' : '';
};
let realWanted = false, realSet = false;
export function setRealPieces(on) {
  installPieces(); realWanted = on;
  if (!on) return realShow(false);
  if (!realSet) { realSet = true; for (const im of document.querySelectorAll('.ps-real image')) im.setAttribute('href', REAL[im.dataset.real]); }
  let seen = false; try { seen = localStorage.getItem('simba-real-set') === '1'; } catch {}
  if (seen) realShow(true);
  Promise.all(Object.values(REAL).map(u => new Promise((ok, no) => { const im = new Image(); im.onload = ok; im.onerror = no; im.src = u; })))
    .then(() => { try { localStorage.setItem('simba-real-set', '1'); } catch {} if (realWanted) realShow(true); })
    .catch(() => { try { localStorage.removeItem('simba-real-set'); } catch {} realShow(false); });
}
