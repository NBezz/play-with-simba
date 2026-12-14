// Ashdod waterfront. A lit building corresponds to one completed story level.
// The existing stars are the sole source of progress, including imported saves.
export function districts(levels, chapters, stars) {
  return chapters.map(ch => {
    const lots = levels.filter(level => level.ch === ch).map(({id}) => ({
      id, lit: Number.isInteger(stars[id]) && stars[id] >= 1 && stars[id] <= 3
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
  const scene = seed % 4, sun = [380, 515, 492, 357][scene], boat = sun < 440 ? 505 : 365;
  const [sky, horizon, sea, deep] = dark ? ['#180f43','#9c5197','#48558d','#0a2952'] : [
    ['#329ddd','#ffe8ae','#378cc6','#195794'],
    ['#6a4ab2','#ffaf72','#536fae','#203b72'],
    ['#42bbe1','#fff4bc','#19aebd','#16658a'],
    ['#d46391','#ffc68b','#647bbe','#243b76']
  ][scene];
  const paint = (id, a, b) => `<linearGradient id="port-${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  // Split the seven chapter neighbourhoods into two banks, leaving the harbour mouth clear.
  let skyline = '', x = 108;
  for (const [j, block] of blocks.entries()) {
    if (j === 3) x = 572;
    const start = x;
    for (const {lit, id} of block.lots) {
      const h = 13 + (x * 7) % 24;
      const c = lit ? '#573961' : dark ? '#261f57' : '#514f82';
      skyline += `<g data-port-lot="${id}" transform="translate(${x} 46)">
        <path d="M0 0v-${h}h12V0Z" fill="${c}"/>
        <path d="M2 ${2-h}h3m2 0h3M2 -5h3m2 0h3" stroke="${lit ? '#ffed8d' : '#9285b9'}" stroke-width="3"/>
        ${lit ? '<path d="M2 4h8m-6 4h5" stroke="#ffcd70" stroke-width="2.5"/>' : ''}</g>`;
      x += 15;
    }
    if (block.complete) skyline += `<path d="M${start} 46H${x-3}" stroke="#ffeaa7" stroke-width="4"/>`;
    x += 5;
  }
  return `<g class="port189-sea" data-view="${scene}"${park ? ' data-port-park="open"' : ''}${ride ? ' data-port-ride="once"' : ''} pointer-events="none" aria-hidden="true">
    <defs>${paint('sky',sky,horizon)}${paint('sea',sea,deep)}
      <radialGradient id="port-glow"><stop stop-color="#fffbc2" stop-opacity=".9"/><stop offset="1" stop-color="#ffc155" stop-opacity="0"/></radialGradient>
      <linearGradient id="port-ray"><stop stop-color="#ffffcd" stop-opacity=".88"/><stop offset="1" stop-color="#ffde78" stop-opacity="0"/></linearGradient>
    </defs>
    <path d="M0 0h858v44H0Z" fill="url(#port-sky)"/>
    <circle cx="${sun}" cy="28" r="36" fill="url(#port-glow)"/>
    <circle cx="${sun}" cy="28" r="15" fill="#fffad6"/>
    <path d="M0 43h858v81H0Z" fill="url(#port-sea)"/>
    <path d="M${sun-25} 45h50m-41 5h34m-31 5h21m-13 4h23" stroke="#fff2af" stroke-width="3" stroke-linecap="round"/>
    ${skyline}
    ${lite ? '' : `<path class="port189-ripples" d="M9 58h49m35 4h26m36-9h29m40 6h41m53-5h31m65 4h29m43-7h45m24 9h36m52-2h33m45-5h24m54 4h36" stroke="#bef6ff" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M0 46L32 45L78 36L107 45V50H0Z" fill="#403664"/>
      <path class="port189-ray" d="M69 18L286 4V42L69 21Z" fill="url(#port-ray)"/>`}
    <g transform="translate(70 55)">
      <ellipse cy="1" rx="32" ry="6" fill="#181943"/>
      <path d="M-14 0L-9 -33H9L14 0Z" fill="#fff3d8"/>
      <path d="M-11 -21H11L12 -12H-12ZM-13 -31V-36H13V-31ZM-12 -39L0 -49L12 -39Z" fill="#e55757"/>
      <circle cy="-36" r="20" fill="url(#port-glow)"/><circle cy="-36" r="5" fill="#fffcd7"/>
    </g>
    <g transform="translate(${boat} 55)">
      <g class="port189-sail">
        <path d="M-38 0H36L23 8H-23Z" fill="#201c47"/>
        <path d="M-2 -43V-4H-29Z" fill="#fffce8"/><path d="M2 -36L25 -4H2Z" fill="#ff9c59"/>
        <path d="M0 -46V1M-36 8H21" stroke="#fff" stroke-width="2.5"/>
        <path d="M1 -46l14 4-14 4Z" fill="#ff346a"/>
      </g>
    </g>
  </g>`;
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
      <path d="${d}" stroke="#fff6ad" stroke-width="4" pathLength="1"/></g>`;
  }
  return {delays, markup:`<g class="port189-lines" pointer-events="none" aria-hidden="true" stroke-linecap="round">${glow}${lines}</g>`};
}

// The lit image remains in place; the unlit layer fades when the light reaches it.
export function illuminate(lit, unlit, delay) {
  return `${lit}<g class="port189-unlit" opacity="0" style="animation-delay:${delay}ms" pointer-events="none">${unlit}</g>`;
}
