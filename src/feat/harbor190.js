// Scenery for the 858 x 812 projection in City on the Board. Keep the port,
// board surface, plinths and light effects below the actual playing pieces.
// Colours and window lights are deterministic across hints and re-renders.
const SKY = [
  ['#048ad2','#67e0ed','#fff3be','#2db9be','#116196'],
  ['#5a36a7','#ef6783','#ffcb75','#cd77a2','#24487c'],
  ['#266bba','#6ed5fa','#ffdd93','#27acda','#00497c'],
  ['#a4459f','#ffa16d','#ffdea0','#d58791','#2f5b93']
];
const NIGHT = ['#180f43','#403881','#dd7c9e','#6056a8','#082352'];

function paint(id, top, bottom, middle) {
  return `<linearGradient id="hm-${id}" x2="0" y2="1">
    <stop stop-color="${top}"/>${middle ? `<stop offset=".58" stop-color="${middle}"/>` : ''}
    <stop offset="1" stop-color="${bottom}"/></linearGradient>`;
}

// Two banks of buildings leave room for the curved white shell of the
// performing arts centre and the yacht. The lights still map 1:1 to levels.
function apartments(blocks, dark, lite) {
  let out = '', x = 85;
  for (const [j, block] of blocks.entries()) {
    if (j === 3) x = 626;
    const start = x;
    for (const {lit, id} of block.lots) {
      const height = 16 + (x * 7) % 25;
      const face = lit ? '#5f3d73' : dark ? '#37316b' : '#605a94';
      const windows = lit ? '#fff598' : dark ? '#7677c5' : '#aba6d5';
      out += `<g data-port-lot="${id}" transform="translate(${x} 47)">
        <path d="M0 0v-${height}h11V0Z" fill="${face}"/>
        <path d="M7 0v-${height}h4V0Z" fill="#201a4f" opacity=".55"/>
        <path d="M0 ${-height}h11" stroke="${lit ? '#ffeeb3' : '#ffa393'}" stroke-width="2"/>
        <path d="M2 ${5-height}h3m2 0h3M2 -5h3m2 0h3${height>23 ? 'M2 -12h3m2 0h3' : ''}" stroke="${windows}" stroke-width="3"/>
        ${lit && !lite ? '<path d="M1 3h10m-8 4h6m-8 4h8" stroke="#ffca6c" opacity=".84" stroke-width="2.7"/>' : ''}</g>`;
      x += 13;
    }
    if (block.complete) out += `<path d="M${start} 46H${x-2}" stroke="#ffeeae" stroke-width="3"/>`;
    x += 4;
  }
  return out;
}

function horizon(scene, dark, lite, sun) {
  const [sky, middle, edge, sea, deep] = dark ? NIGHT : SKY[scene];
  return `<defs>
    ${platform(dark)}
    ${paint('sky',sky,edge,middle)}${paint('sea',sea,deep)}
    ${paint('pearl','#fffdea',dark ? '#a199e0' : '#ef97a0')}
    ${paint('disc','#fffede',dark ? '#ffddab' : '#ffbd56')}
    <radialGradient id="port-glow"><stop stop-color="#fffbc2" stop-opacity=".95"/><stop offset="1" stop-color="#ffad40" stop-opacity="0"/></radialGradient>
    <linearGradient id="port-ray"><stop stop-color="#ffffcd" stop-opacity=".9"/><stop offset="1" stop-color="#ffde78" stop-opacity="0"/></linearGradient>
    <radialGradient id="hm-haze"><stop stop-color="#ffffd7"/><stop offset=".47" stop-color="#ffc888" stop-opacity=".52"/><stop offset="1" stop-color="#ff9472" stop-opacity="0"/></radialGradient>
  </defs>
  <path d="M0 0H858V47H0Z" fill="url(#hm-sky)"/>
  <ellipse cx="${sun}" cy="35" rx="104" ry="53" fill="url(#hm-haze)"/>
  <path d="M-4 35 58 21l97 8 56 6h52l-90 5H0Zm313-17 22-6 36 3 25 4h-65ZM506 8l50 5 49-6 55 4 110 18-130-5-48-3-56 1Z" fill="#ffedd5" opacity="${dark ? '.12' : '.35'}"/>
  <circle cx="${sun}" cy="31" r="24" fill="url(#hm-disc)"/>
  ${dark ? `<g fill="#ffd6ad" opacity=".8" transform="translate(${sun} 31)"><circle cx="9" cy="-8" r="5"/><circle cx="-12" cy="7" r="6"/><circle cx="-11" cy="-2" r="2"/></g>
    <path d="M59 8h1m80 4h1m85-8h1m117 7h1m26-5h1m61 10h1m36-8h1m36-1h1m71 4h1m73-5h1m82 1h1m47 9h1" stroke="#fffbd8" stroke-linecap="round" stroke-width="3"/>
    <path d="M478 14l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="#ffebaf"/>` : ''}
  <path d="M0 31l65 9 50-12 66 9 41-6 74 9 31-3 52 6 57 3H0Zm858-7-95 6-62-5-87 12-39-3-64 8-47 4h394Z" fill="${dark ? '#342b6e' : '#8d6296'}" opacity=".7"/>
  <path d="M0 45h858v79H0Z" fill="url(#hm-sea)"/>
  <ellipse cx="${sun}" cy="53" rx="79" ry="10" fill="url(#port-glow)"/>
  <path d="M${sun-40} 45h80m-67 5h52m-64 4h32m9 1h14m-39 5h38m-41 4h20" stroke="#fff8c7" stroke-linecap="round" stroke-width="2.7" opacity=".9"/>
  ${lite ? '' : `<path class="port189-ripples" d="M5 60h30m55 0h31m37-6h24m30 6h37m24-5h22m38 5h27m66-8h29m89 6h24m80-5h20m10 8h30m56-6h30m28 5h29" stroke="#a4faff" stroke-width="3" stroke-linecap="round"/>
    <path class="hm-gulls" d="M341 14q10-4 16 5 3-9 13-9m-51 14q7-4 13 3 2-6 10-6" stroke="${dark ? '#fff5d2' : '#312654'}" stroke-width="3" stroke-linecap="round" fill="none"/>`}`;
}

function sailboat(x, scene) {
  return `<g transform="translate(${x} 54)">
    <g class="port189-sail">
      <path d="M-68 5h40m-16 4h60M-50 1h23" stroke="#beffff" stroke-width="2.4" stroke-linecap="round" opacity=".85"/>
      <path d="M-37-2H41L28 8H-22Z" fill="#17163e"/>
      <path d="M-37-2H41L36 2H-30Z" fill="#fffbd7"/>
      <path d="M-2-45Q-24-29-31-6L-2-5Z" fill="#fffceb"/>
      <path d="M-2-45Q-15-22-13-6L-2-5Z" fill="#fcb7a0"/>
      <path d="M3-41Q25-23 29-6H3Z" fill="${['#f8487c','#ff743c','#fe4466','#19dece'][scene]}"/>
      <path d="M3-35Q14-18 29-12V-8Q11-13 3-27Z" fill="#fff4d8"/>
      <path d="M0-49V0" stroke="#39254a" stroke-width="2.5"/>
      <path d="M0-49l19 4-19 5Z" fill="#ff4367"/>
    </g>
  </g>`;
}

// The two overlapping sails and the glass arcade suggest Ashdod's Mishkan.
// The beacon, pool and reflections occupy the thin strip above the rail.
const MISHKAN = `<g transform="translate(244 46)">
  <path d="M-5 1h95l-7 4H-5Z" fill="#181c49"/>
  <path d="M0 0C11-27 26-33 61-40 46-21 51-8 65 0Z" fill="url(#hm-pearl)" stroke="#fff2cf" stroke-width="2"/>
  <path d="M31 0Q43-30 84-28C64-18 71-5 86 0Z" fill="url(#hm-pearl)" stroke="#fff3d1" stroke-width="2"/>
  <path d="M6 0Q21-21 47-31Q29-16 25 0ZM37 0Q46-15 71-23Q54-15 58 0Z" fill="#484687"/>
  <path d="M14-1l6-8m3 8 4-11M43-1l5-9m3 9 3-10" stroke="#ffcf76" stroke-width="3"/>
  <path d="M3 8h16m14 0h29m-40 4h21" stroke="#fffba0" stroke-width="2" opacity=".78"/>
</g>`;
const BEACON = `<g transform="translate(49 55)">
  <path d="M-49 0l25-8 17-4 16 5 24 3 20 6h-102Z" fill="#282555"/>
  <path d="M-16 0L-10-33H10L16 0Z" fill="#fff8dc"/>
  <path d="M-12-22H12L14-11H-14ZM-15-30V-36H15V-30ZM-13-40L0-51 13-40Z" fill="#ff4e51"/>
  <path d="M-10-33H-3L-5 0H-16Z" fill="#371850" opacity=".28"/>
  <path d="M-4 0v-7h8v7" fill="#231e50"/>
  <circle cy="-37" r="21" fill="url(#port-glow)"/><circle cy="-37" r="6" fill="#fffcd7"/>
  <path d="M-16 4H14m-26 4H3" stroke="#ffb560" stroke-width="2.5" stroke-linecap="round"/>
</g>`;

export function marina(scene, dark, lite, blocks) {
  const sun = [392, 543, 513, 407][scene], boat = sun < 450 ? 514 : 416;
  return `${horizon(scene,dark,lite,sun)}
    ${apartments(blocks,dark,lite)}${MISHKAN}
    ${lite ? '' : '<path class="port189-ray" d="M49 17L271 0V39L49 21Z" fill="url(#port-ray)"/>'}
    ${BEACON}${sailboat(boat,scene)}`;
}

// The decorative tile is clipped to the original 100 x 80 hit rectangle.
// A single 2x2 stamp keeps the bevels aligned at fractional phone scales.
function slab(x, y, lawn, flip) {
  return `<g transform="translate(${x} ${y})">
    <rect x="1" y="1" width="98" height="78" rx="8" fill="${lawn ? '#104f56' : '#a0725f'}"/>
    <rect x="1" y="1" width="98" height="73" rx="8" fill="url(#hm-${lawn ? 'turf' : 'stone'})"/>
    <path d="M5 24V10Q5 4 11 4H86" fill="none" stroke="#fffedf" stroke-opacity="${lawn ? '.3' : '.56'}" stroke-width="3" stroke-linecap="round"/>
    <path d="M9 73H89Q98 73 98 63" fill="none" stroke="#071c39" stroke-opacity=".14" stroke-width="2.4"/>
    <g${flip ? ' transform="translate(100 0) scale(-1 1)"' : ''}>${lawn
      ? `<path d="M73 64l-7-9 9 5 4-12 1 12 10-6-5 9ZM13 21l-3-7 7 5 6-7-2 9Z" fill="#0a515b" opacity=".38"/>
        <path d="M76 62l3-11 1 10ZM13 16l5 4h-4Z" fill="#d8ffab" opacity=".68"/>`
      : `<path d="M17 60h12m45-48h9m-15 5h5" fill="none" stroke="#9f6e69" opacity=".22" stroke-width="3" stroke-linecap="round"/>`}</g>
  </g>`;
}

function platform(dark) {
  return `${paint('stone',...(dark ? ['#d2d8ef','#909cc3','#b6bedd'] : ['#fff6d8','#e2bd93','#ffdfb2']))}
    ${paint('turf',...(dark ? ['#337e8a','#1f4466','#285e72'] : ['#6dddaf','#258e84','#45b493']))}
    ${paint('rim','#f8dc8c','#b37237','#fff2ab')}
    <pattern id="hm-paving" patternUnits="userSpaceOnUse" width="200" height="160">
      <path d="M0 0h200v160H0Z" fill="#23304c"/>
      ${slab(0,0,false,false)}${slab(100,0,true,false)}
      ${slab(0,80,true,true)}${slab(100,80,false,true)}
    </pattern>
    <g id="hm-plinth">
      <ellipse cx="3" cy="13" rx="45" ry="25" fill="#141633" opacity=".4"/>
      <rect x="-44" y="-18" width="88" height="52" rx="15" fill="#493750"/>
      <rect x="-44" y="-22" width="88" height="52" rx="15" fill="url(#hm-rim)"/>
      <rect x="-41" y="-19" width="82" height="45" rx="13" fill="#584967"/>
    </g>
    <g id="hm-bloom" fill="#fff9b0" stroke="#fc9b21" stroke-width="2" stroke-linejoin="round">
      <path d="M-38-48l4 12 10 3-10 4-4 12-4-12-10-4 10-3ZM39-34l3 10 9 3-9 4-3 10-4-10-9-4 9-3Z"/>
      <path d="M-33 12l2 6 6 2-6 2-2 7-3-7-6-2 6-2Zm68-56 2 7 6 2-6 2-2 7-3-7-6-2 6-2Z"/>
    </g>`;
}

// Relative placement means that the original coordinates, hints, pieces, drag
// surface and route inspector still operate in the same SVG coordinate system.
// The transparent rim clears the rank labels. The base tiles remain available
// underneath if a WebView cannot resolve the paint server.
export function buildSurface(state, fresh, cx, cy, still) {
  const x = cx(56)-50, y = cy(56)-40;
  let html = `<g class="hm-board" pointer-events="none" aria-hidden="true">
    <g transform="translate(${x} ${y})">
      <rect x="-1" y="-5" width="806" height="650" rx="6" fill="none" stroke="url(#hm-rim)" stroke-width="4"/>
      <rect width="800" height="640" fill="url(#hm-paving)"/>
    </g>`;
  for (const [i, kind] of state.occ) {
    const service = state.reach.has(i), home = kind === 'house';
    if (!service && !home) continue;
    html += `<g transform="translate(${cx(i)} ${cy(i)})">
      ${service ? '<use href="#hm-plinth"/>' : '<ellipse cy="21" rx="40" ry="17" fill="#0a2942" opacity=".35"/>'}
      ${!still && i === fresh ? '<rect class="hm-dock" x="-43" y="-31" width="86" height="62" rx="14" opacity="0" fill="none" stroke="#ffec9e" stroke-width="6"/>' : ''}
    </g>`;
  }
  return html + '</g>';
}

// Stagger the sparks at a destination by the shortest actual service route.
// One burst per connected house even when two services converge on it.
export function fireflies(delays, cx, cy) {
  let html = '';
  for (const [i, ms] of delays) {
    html += `<g transform="translate(${cx(i)} ${cy(i)})"><use href="#hm-bloom" class="hm-spark" opacity="0" style="animation-delay:${ms}ms"/></g>`;
  }
  return html;
}
