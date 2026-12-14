import {marina, buildSurface, fireflies} from './harbor190.js';
import {DEFS, boardSquares, boardFrame, promenade, holiday} from '../city-art.js';
import {LEVELS, CHAPTERS} from '../city-levels.js';

// Ashdod waterfront. A lit building corresponds to one completed story level.
// The existing stars are the sole source of progress, including imported saves.
const isLit = n => Number.isInteger(n) && n >= 1 && n <= 3;
export function districts(levels, chapters, stars) {
  return chapters.map(ch => {
    const lots = levels.filter(level => level.ch === ch).map(({id}) => ({
      id, lit: isLit(stars[id])
    }));
    return {ch, lots, complete: lots.length > 0 && lots.every(lot => lot.lit)};
  });
}

export function portBadge(h, lang, blocks) {
  const [name, tip] = ({
    en: ['Ashdod waterfront', 'Light up one building per level and a district per chapter.'],
    he: ['טיילת אשדוד', 'כל שלב מאיר בית וכל פרק מאיר שכונה.'],
    fr: ['Front de mer d’Ashdod', 'Chaque niveau éclaire un immeuble et chaque chapitre un quartier.'],
    ru: ['Набережная Ашдода', 'За каждый уровень загорается дом, за целую главу — квартал.']
  })[lang] || ['Ashdod', ''];
  const total = blocks.filter(b => b.complete).length;
  return h('span', {class:'port189-badge'},
    h('strong', {}, name, ' ', h('bdi', {dir:'ltr', text:total + ' / ' + blocks.length})),
    h('span', {class:'port189-blocks', 'aria-hidden':'true'}, ...blocks.map(b =>
      h('span', {class:b.complete ? 'complete' : 'growing'}, ...b.lots.map(({lit}) => h('i', {class:lit ? 'lit' : 'empty'}))))),
    h('small', {text:tip}));
}

// Remember only the previous render. A redraw, replay or imported district
// never restarts the little inauguration. The actual unlock always follows stars.
let parkVisible;

// The foreground promenade and the rest of the board retain their existing projection.
export function harbor(seed, dark, lite, blocks) {
  const park = blocks.some(b => b.complete);
  const ride = park && parkVisible === false && !lite;
  parkVisible = park;
  const scene = seed % 4;
  return `<g class="port189-sea" data-view="${scene}"${park ? ' data-port-park="open"' : ''}${ride ? ' data-port-ride="once"' : ''} pointer-events="none" aria-hidden="true">
    ${marina(scene, dark, lite, blocks)}
  </g>`;
}

// The two groups share one SVG coordinate system. Keep the scenery mounted
// across taps so the 64 tile images and finite waterfront animations survive.
// Only the lighting of each story lot matters here, not its star count, the
// user's own town or the daily score. Never interpolate save data into markup.
export function paintPort(svg, sx, sy, scene, dark, lite, stars, play) {
  const candles = +document.documentElement.dataset.hanukkahNight || 0;
  const lights = LEVELS.map(({id}) => isLit(stars[id]) ? 1 : 0).join('');
  const key = [scene % 4, dark, lite, candles, lights].join('-');
  const layer = svg.lastElementChild;
  if (layer?.getAttribute('data-port-play') === key) {
    layer.innerHTML = play;
    return;
  }
  const paints = document.getElementById('cPave');
  const defs = paints && !svg.contains(paints) ? '' : DEFS;
  const sea = harbor(scene, dark, lite, districts(LEVELS, CHAPTERS, stars));
  svg.innerHTML = defs + `<g>${sea}${promenade(sx, sy, dark)}${clubSign}${holiday(sx, sy, dark, candles)}` +
    `${boardFrame(sx, sy, dark)}${boardSquares(sx, sy, dark)}</g><g data-port-play="${key}">${play}</g>`;
}

// The first unfinished level always has a completed predecessor (or is L1).
// Use a single save snapshot even after the whole city has been unlocked.
export function nextStory(stars) {
  return Math.max(0, LEVELS.findIndex(level => !stars[level.id]));
}

// Fixed to the railing, clear of the holiday lamps, top-row labels and hit zones.
// The tram moves from x=47 to x=248. The park lives beyond the holiday
// lamp at x=760…843. The eighth rank's tallest roofs start at y=109.
export const clubSign = `<g class="port189-park" display="none" pointer-events="none" aria-hidden="true">
  <g transform="translate(750 101)">
    <ellipse cx="46" cy="-1" rx="45" ry="6" fill="#407558"/>
    <path d="M18 0V-16M44 0V-26M71 0V-16" stroke="#5c3531" stroke-width="5"/>
    <g stroke="#21545b" stroke-width="2">
      <circle cx="18" cy="-17" r="12" fill="#59c591"/>
      <circle cx="44" cy="-24" r="15" fill="#35a37f"/>
      <circle cx="71" cy="-17" r="13" fill="#50bc83"/>
    </g>
    <path d="M11 -18q1 -6 7 -6M35 -26q2 -7 9 -8M64 -18q2 -6 7 -6" stroke="#ceec98" stroke-width="4" stroke-linecap="round" fill="none"/>
  </g>
  <path d="M38 104H262" stroke="#322547" stroke-width="4"/>
  <path d="M38 103H262" stroke="#ffda87" stroke-width="1.7"/>
  <g transform="translate(166 98)">
    <g class="port189-tram">
      <circle cx="14" cy="1" r="5" fill="#1c2444"/><circle cx="66" cy="1" r="5" fill="#1c2444"/>
      <path d="M23 -25l11 -7h14l10 7" fill="none" stroke="#33223c" stroke-width="2.5"/>
      <path d="M0 -1V-18Q0 -26 9 -26H65Q72 -26 77 -18L82 -8V-1Z" fill="#32447e" stroke="#17183c" stroke-width="2.5"/>
      <path d="M1 -6H80V-2H1Z" fill="#ff7956"/>
      <path d="M5 -21h11v10H5ZM19 -21h10v10H19ZM52 -21h10v10H52ZM65 -21h4l7 10H65Z" fill="#ffe898"/>
      <path d="M40 -26L43 -18L51 -15L43 -12L40 -4L37 -12L29 -15L37 -18Z" fill="#ffce52" stroke="#fff4cc" stroke-width="1.3"/>
      <circle cx="80" cy="-6" r="8" fill="url(#port-glow)"/><circle cx="80" cy="-6" r="2.3" fill="#fffad9"/>
    </g>
  </g>
</g><g pointer-events="none" aria-hidden="true" transform="translate(440 83)">
  <path d="M-114 -17H114L126 0L114 17H-114L-126 0Z" fill="#191d43" stroke="#ffc875" stroke-width="3"/>
  <path d="M-103 -11L-100 -3L-92 0L-100 3L-103 11L-106 3L-114 0L-106 -3Z" fill="#ffd278"/>
  <text x="11" y="8" text-anchor="middle" direction="ltr" fill="#fff0c4" font-family="Arial,sans-serif" font-size="22" font-weight="700">TSAMERET-DUNA</text>
</g>`;

// Survey already knows about the first blocker on each ray, the knight's jumps,
// multi-service requirements and which squares really contain houses.
export function connections(survey, fresh, done, cx, cy, still) {
  const delays = new Map();
  const surface = buildSurface(survey, fresh, cx, cy, still);
  let glow = '', lines = '';
  for (const [i, happy] of survey.happy) if (happy) {
    glow += `<ellipse cx="${cx(i)}" cy="${cy(i)+10}" rx="50" ry="37" fill="url(#port-glow)"/>`;
  }
  for (const [from, reach] of survey.reach) for (const to of reach) {
    if (!survey.happy.get(to) || (!done && from !== fresh && to !== fresh)) continue;
    const dx = cx(to)-cx(from), dy = cy(to)-cy(from);
    const duration = Math.min(380, Math.round(118 + .49 * Math.hypot(dx,dy)));
    const draw = !still && (from === fresh || to === fresh);
    if (draw) delays.set(to, Math.min(duration, delays.get(to) || Infinity));
    const d = `M${cx(from)} ${cy(from)+9}l${dx} ${dy}`;
    lines += `<g data-port-link="${from}-${to}"${draw ? ` class="port189-arrive" style="--travel:${duration}ms"` : ''}>
      <path d="${d}" stroke="#733737" stroke-width="15" opacity=".45"/>
      <path d="${d}" stroke="#ff9e32" stroke-width="10" pathLength="1"/>
      <path d="${d}" stroke="#fff6ad" stroke-width="4" pathLength="1"/>
      ${draw ? `<path class="hm-package" d="${d}" stroke="#fffde8" stroke-width="11" pathLength="1" opacity="0"/>` : ''}</g>`;
  }
  return {delays, markup:`${surface}<g class="port189-lines" pointer-events="none" aria-hidden="true" stroke-linecap="round">${glow}${lines}${fireflies(delays,cx,cy)}</g>`};
}

// The lit image remains in place; the unlit layer fades when the light reaches it.
export function illuminate(lit, unlit, delay) {
  return `${lit}<g class="port189-unlit" opacity="0" style="animation-delay:${delay}ms" pointer-events="none">${unlit}</g>`;
}
