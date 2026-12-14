// «Город на доске»: the drawings. Everything is vector, drawn at the size of one square of the board (100 units wide),
// with its origin at the middle of the square's front edge and y going up as negative numbers. The view looks at the
// board from the front and above (the files stay vertical, the ranks horizontal, as on a real chessboard), so every
// building shows its front wall and its roof. Colours follow the game's pictures of Ashdod: white houses, sand,
// sea, palms, and the pink and orange of the sunset.
export const S = 100, D = 80;            // a square's width and its depth on the screen
export const ZOOM = 1.16;                 // buildings are drawn a little larger than a square, as on a picture map

const r = n => Math.round(n * 10) / 10;
// a box: front wall and flat top; w wide, h high, the top d deep on the screen
const box = (x, w, h, d, front, top, extra = '') =>
  `<rect x="${r(x - w / 2)}" y="${r(-h - d)}" width="${r(w)}" height="${r(d)}" rx="2" fill="${top}"/>` +
  `<rect x="${r(x - w / 2)}" y="${r(-h)}" width="${r(w)}" height="${r(h)}" rx="1.5" fill="${front}" stroke="#3b2d55" stroke-opacity=".22" stroke-width="1.2" ${extra}/>` +
  `<rect x="${r(x - w / 2)}" y="-5" width="${r(w)}" height="5" fill="#3b2d55" opacity=".08"/>`;
const shadow = (w, d = 34) => `<ellipse cx="6" cy="-${r(d * .38)}" rx="${r(w * .62)}" ry="${r(d * .42)}" fill="#1b2a3a" opacity=".16"/>`;
const win = (x, y, w, h, lit, shut = '#3d8fd1') =>
  `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" rx="1.5" fill="${lit ? 'url(#cwLit)' : 'url(#cwDay)'}"/>` +
  (shut ? `<rect x="${r(x - 2.2)}" y="${r(y)}" width="2" height="${r(h)}" fill="${shut}"/><rect x="${r(x + w + .2)}" y="${r(y)}" width="2" height="${r(h)}" fill="${shut}"/>` : '');
// the chess piece this building moves like, on a round sign (the page's own piece drawings)
const emblem = (x, y, piece, size = 22, ring = '#ff3d8b') =>
  `<g class="emblem"><circle cx="${r(x)}" cy="${r(y)}" r="${r(size / 2 + 3)}" fill="#fff" stroke="${ring}" stroke-width="2.4"/>` +
  `<svg x="${r(x - size / 2)}" y="${r(y - size / 2)}" width="${size}" height="${size}" viewBox="0 0 1000 1000"><use href="#pc-${piece}"/></svg></g>`;
// the solar water heater on Israeli roofs: a white tank and a dark panel
const dud = (x, y) => `<g><rect x="${r(x - 9)}" y="${r(y - 9)}" width="18" height="10" rx="1" fill="#2b4f7e"/><path d="M${r(x - 9)} ${r(y - 9)}h18l-3 -5h-12z" fill="#4c7fbd"/>` +
  `<rect x="${r(x - 7)}" y="${r(y - 19)}" width="14" height="7" rx="3.5" fill="#f4f4f2" stroke="#c9ccd1" stroke-width=".8"/></g>`;
const palmShape = (x, y, s = 1) => `<g transform="translate(${r(x)} ${r(y)}) scale(${s})">
  <path d="M0 0 C 2 -18 -1 -34 3 -52" stroke="#9a6a3c" stroke-width="4" fill="none" stroke-linecap="round"/>
  <g fill="#3fa35b"><path d="M3 -52 C -10 -60 -24 -56 -30 -46 C -18 -52 -8 -51 3 -50z"/><path d="M3 -52 C 14 -62 28 -58 33 -47 C 22 -53 12 -52 3 -50z"/>
  <path d="M3 -52 C -4 -66 -16 -70 -24 -66 C -12 -64 -4 -60 3 -51z" fill="#58b96f"/><path d="M3 -52 C 10 -67 22 -71 29 -66 C 18 -64 10 -60 3 -51z" fill="#58b96f"/>
  <path d="M3 -52 C 0 -68 6 -74 10 -73 C 6 -68 6 -60 4 -51z" fill="#2f8a4b"/></g>
  <circle cx="1" cy="-50" r="2.4" fill="#7a4a24"/><circle cx="5" cy="-49" r="2.2" fill="#7a4a24"/></g>`;

// ---------- the board ----------
// light squares are pale paving, dark squares are lawn: a chessboard you could walk on
export function boardSquares(sx, sy, night) {
  let out = '';
  for (let f = 0; f < 8; f++) for (let row = 0; row < 8; row++) {
    const x = sx + f * S, y = sy + row * D, light = (f + row) % 2 === 0;
    out += `<rect class="sq" data-sq="${'abcdefgh'[f]}${8 - row}" x="${x}" y="${y}" width="${S}" height="${D}" fill="${light ? 'url(#cPave)' : 'url(#cLawn)'}"/>`;
    // Vary both axes without flickering on redraw or changing a square's colour.
    const variant = (f * 7 + row * 11 + f * row * 3) % 13 < 5 ? 1 : 0;
    if (TIL) { out += `<image href="${TIL[`${light ? 'pave' : 'lawn'}${variant}-${night ? 'n' : 'd'}`]}" x="${x}" y="${y}" width="${S}" height="${D}" preserveAspectRatio="none" pointer-events="none"/>`; continue; }
    if (light) out += `<path d="M${x} ${y + D / 2}h${S}M${x + S / 2} ${y}v${D}" stroke="${night ? '#00000010' : '#c7b48f33'}" stroke-width="1"/>`;
    else out += `<g fill="${night ? '#2f6b3a' : '#6fbf62'}" opacity=".55"><circle cx="${x + 22}" cy="${y + 18}" r="2"/><circle cx="${x + 70}" cy="${y + 44}" r="2.2"/><circle cx="${x + 46}" cy="${y + 30}" r="1.6"/></g>`;
  }
  return out;
}
// the board's edge: a stone platform with the letters of the files and the numbers of the ranks, as on a chessboard
export function boardFrame(sx, sy, night) {
  const w = 8 * S, h = 8 * D, rim = 22;
  let out = `<rect x="${sx - 12}" y="${sy - 10}" width="${w + 24}" height="${h + 20}" rx="10" fill="${night ? '#3b2a5e' : '#e9dcc2'}"/>` +
    `<rect x="${sx - 12}" y="${sy + h + 10}" width="${w + 24}" height="${rim}" rx="6" fill="${night ? '#2a1d47' : '#cdb995'}"/>` +
    `<rect x="${sx - 12}" y="${sy + h + 10}" width="${w + 24}" height="5" fill="${night ? '#46336f' : '#dccaa6'}"/>`;
  for (let f = 0; f < 8; f++) out += `<text class="coord" x="${sx + f * S + S / 2}" y="${sy + h + 27}" text-anchor="middle">${'abcdefgh'[f]}</text>`;
  for (let row = 0; row < 8; row++) out += `<text class="coord" x="${sx - 4}" y="${sy + row * D + D / 2 + 5}" text-anchor="end">${8 - row}</text>`;
  return out;
}
// Ashdod harbour, painted with a few SVG paths. No textures, timers or network requests.
export function waterfront(seed, night, lite = false) {
  // The horizon occupies the unplayable strip above the promenade. Use the
  // level number to keep the same view through retries, hints and redraws.
  const scenes = [
    ['#499fe0', '#ffdf9c', '#1884ae', '#ff624d'],
    ['#665ec9', '#ffa892', '#376ab7', '#ffc44f'],
    ['#6bd6ed', '#fff1b8', '#0c93a7', '#f54684'],
    ['#ec84a6', '#ffe1a9', '#4767b6', '#7136a4']
  ];
  const variant = seed % scenes.length;
  const [sky, edge, sea, sail] = scenes[variant];
  const x = 180 + (seed * 127) % 461;
  const sun = x > 420 ? 228 : 626;
  const lit = night ? '#ffedb4' : '#ffffe3';
  const bank = night ? '#30285f' : '#424578';
  let view = `<g class="city-waterfront" data-view="${variant}" pointer-events="none" aria-hidden="true">
    <defs><linearGradient id="citySky185" x2="0" y2="1">
      <stop stop-color="${night ? '#22184a' : sky}"/><stop offset="1" stop-color="${night ? '#8059a4' : edge}"/>
    </linearGradient></defs>
    <path d="M0 0H858V44H0Z" fill="url(#citySky185)"/>
    <circle cx="${sun}" cy="29" r="17" fill="${lit}"/>
    <path d="M0 43H858V123H0Z" fill="${night ? '#2c397c' : sea}"/>
    <path d="M${sun-26} 46h52m-46 6h29m-22 6h34m-24 6h12" fill="none" stroke="${lit}" stroke-width="3" stroke-linecap="round" opacity=".8"/>`;
  if (!lite) {
    view += `<path d="M0 49V31h18v-6h14v11h12V13h23v22h16v-7h13v11h23v-8h19v10h23v8zM858 49V23h-29v8h-15v-6h-14v10h-17V15h-21v14h-11v7h-31v5h-24v8Z" fill="${bank}" opacity=".72"/>
      <path d="M50 19h10m-10 6h10m-10 6h10m708-10h9m-9 6h9m57 2h12m-12 6h12" stroke="${lit}" opacity=".8" stroke-width="2"/>
      <path d="M24 57h40m20 9h25m53-5h23m120 6h46m132-13h14m86 7h42m50 5h23m87-9h50" stroke="#f6fcff" stroke-width="3" opacity=".5" stroke-linecap="round"/>`;
    view += night
      ? '<path d="M119 13h5m60 8h4m103-9h4m66 10h4m127-7h5m42 7h3m165-11h4m26 10h4" stroke="#fff6cc" stroke-width="4" stroke-linecap="round"/>'
      : '<path d="M342 13q8-2 13 6q4-8 13-6m8 8q6-1 10 5q4-6 10-5" fill="none" stroke="#363161" stroke-width="3" stroke-linecap="round"/>';
  }
  view += `<g transform="translate(${x} 57)">
    <path d="M-38 -2h73l-12 9h-50Z" fill="${night ? '#f6ba7c' : '#342652'}"/>
    <path d="M-2 -44V-5H-29Z" fill="#fff9eb"/>
    <path d="M2 -39L26 -5H2Z" fill="${night ? '#ff7b9d' : sail}"/>
    <path d="M0 -46V-2M-36 9H21" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M1 -46l13 3-13 4Z" fill="#ff3c6c"/></g></g>`;
  return view;
}

export function promenade(sx, sy, night) {
  const w = 8 * S;
  let out = `<rect x="${sx - 12}" y="${sy - 52}" width="${w + 24}" height="44" fill="${night ? '#5a3f7d' : '#f1d9b3'}"/>`;
  if (TIL) { for (let x = sx - 12; x < sx + w + 12; x += 100) out += `<image href="${TIL[`walk-${night ? 'n' : 'd'}`]}" x="${x}" y="${sy - 52}" width="${Math.min(100, sx + w + 12 - x)}" height="44" preserveAspectRatio="xMinYMin slice" pointer-events="none"/>`;
    out += `<path d="M${sx - 12} ${sy - 8.5}h${w + 24}" stroke="${night ? '#2a1d47' : '#a9824f'}" stroke-width="3" opacity=".5"/>`; }
  out +=
    `<path d="M${sx - 12} ${sy - 52}h${w + 24}" stroke="${night ? '#c9b6ff' : '#fff'}" stroke-width="3"/>`;
  for (let i = 0; i <= 16; i++) { const x = sx - 12 + i * (w + 24) / 16; out += `<path d="M${r(x)} ${sy - 52}v-14" stroke="${night ? '#c9b6ff' : '#ffffff'}" stroke-width="2.4"/>`; }
  out += `<path d="M${sx - 12} ${sy - 66}h${w + 24}" stroke="${night ? '#c9b6ff' : '#ffffff'}" stroke-width="3"/>`;
  for (const k of [1, 4, 7]) { const x = sx + k * S; out += `<path d="M${x} ${sy - 40}v-44" stroke="#5b6573" stroke-width="2.4"/><circle cx="${x}" cy="${sy - 86}" r="5" fill="${night ? '#ffe9a6' : '#fff'}" stroke="${night ? '#ffc34b' : '#80a5b6'}" stroke-width="2"/>`; }
  out += palmShape(sx + 2.4 * S, sy - 30, .7) + palmShape(sx + 5.6 * S, sy - 30, .75);
  return out;
}

// ---------- the rendered pictures ----------
// The houses are pictures rendered from 3D models (src/city-sprites.js). The part that draws the board hands them in
// with useSprites(); without them (the start page, tests of this file alone) the vector drawings below are used.
let SPR = null, TIL = null;
export const useSprites = (s, t) => { SPR = s; TIL = t || null; };
const UNIT = S * .86 / ZOOM / 2;            // drawing units for one unit of the models: a square (2 units) nearly fills its width
const MID = -(D / 2 - 9) / ZOOM + 13;       // where the middle of the model's square goes: a little below the middle of the
                                            // board's square, so that the house's front stands on its own square
const houseKey = (lvl, v, night, lit) => `house-${Math.min(3, lvl)}${v ? 'b' : 'a'}-${night ? 'n' : 'd'}${lit ? 'l' : ''}`;
// the picture's top edge (with the water heaters), so that the bubble and the heart sit on the roof
export const houseTop = (lvl = 1, v = 0) => {
  const p = SPR && lvl < 4 && SPR[houseKey(lvl, v, false, false)];
  return p ? r(MID - p[4] * UNIT / 100) : -104;
};
const sprite = key => {
  const [url, w, h, ax, ay] = SPR[key], k = UNIT / 100;
  return `<image href="${url}" x="${r(-ax * k)}" y="${r(MID - ay * k)}" width="${r(w * k)}" height="${r(h * k)}" preserveAspectRatio="none"/>`;
};
// the addresses of the pictures a board needs in daylight or at night, to fetch them before they are shown
export const spriteUrls = night => SPR ? Object.entries(SPR).filter(([k]) => /^(house|svc|gift)-/.test(k) && k.includes(night ? '-n' : '-d')).map(([, p]) => p[0]) : [];
// a picture placed by its anchor at (x, y) on the board, w board units wide
const placed = (key, x, y, w) => {
  const [url, pw, ph, ax, ay] = SPR[key], k = w / pw;
  return `<image href="${url}" x="${r(x - ax * k)}" y="${r(y - ay * k)}" width="${r(w)}" height="${r(ph * k)}" preserveAspectRatio="none"/>`;
};
// Hanukkah on the promenade: the lamp with tonight's candles (n = 1…8) and two dreidels; nothing on other days
export function holiday(sx, sy, night, n) {
  if (!SPR || !n) return '';
  const t = night ? 'n' : 'd';
  return `<g class="city-hanukkah">${placed(`dreidel-${t}`, sx + 3.05 * S, sy - 14, 20)}${placed(`dreidel-${t}`, sx + 3.4 * S, sy - 18, 16)}` +
    `${placed(`hanukkiah-${Math.min(8, n)}-${t}`, sx + 6.3 * S, sy - 12, 104)}</g>`;
}

// ---------- the buildings ----------
// each returns the drawing for one square; lit: windows glow (evening), lvl: the house's size, ghost: a pale preview
export const ART = {
  // a house, the pawn: grows from a small house to a tall Ashdod block; on the last rank it becomes a villa.
  // o: {night, happy, v} for the pictures: the time of day, lights in the windows of a happy house, and which of the
  // two looks this square gets
  house(lit, lvl = 1, o) {
    if (lvl >= 4) return ART.villa(lit);
    if (SPR) return sprite(houseKey(lvl, o?.v || 0, !!o?.night, o ? !!o.happy : false));
    const floors = lvl === 1 ? 1 : lvl === 2 ? 2 : 4, fh = lvl === 3 ? 27 : 32, h = 18 + floors * fh, w = lvl === 3 ? 66 : 74, d = 22;
    let s = shadow(w) + box(0, w, h, d, 'url(#cWall)', '#fffdf8') + `<rect x="${-w / 2}" y="${-h - d - 4}" width="${w}" height="5" rx="2" fill="#e8e1d4"/>`;
    for (let k = 0; k < floors; k++) {
      const y = -h + 10 + k * fh;
      s += win(-w / 2 + 11, y, 14, fh - 14, lit && (k + lvl) % 3 !== 1) + win(w / 2 - 25, y, 14, fh - 14, lit && k % 2 === 0);
      if (lvl > 1 && k > 0) s += `<rect x="${-w / 2 + 4}" y="${y + fh - 15}" width="${w - 8}" height="3" fill="#cfd6de"/><path d="M${-w / 2 + 6} ${y + fh - 12}v-7M${w / 2 - 6} ${y + fh - 12}v-7" stroke="#cfd6de" stroke-width="1.5"/>`;
    }
    s += `<rect x="-7" y="-22" width="14" height="22" rx="7" fill="#2ab3c8"/><circle cx="4" cy="-11" r="1.2" fill="#fff"/>`;
    s += `<rect x="${w / 2 - 10}" y="-12" width="9" height="10" rx="2" fill="#d9774a"/><circle cx="${w / 2 - 5.5}" cy="-15" r="5" fill="#4caf50"/>`;
    s += dud(-w / 2 + 18, -h - d / 2 + 8) + (lvl >= 2 ? dud(w / 2 - 16, -h - d / 2 + 8) : '');
    if (lvl === 3) s += `<rect x="${w / 2 - 14}" y="${-h + 40}" width="10" height="7" rx="1" fill="#e9edf1" stroke="#b9c1ca" stroke-width=".8"/>`;
    return s;
  },
  villa(lit) {
    const w = 80, h = 46, d = 22;
    return shadow(w + 10) + palmShape(-34, -6, .62) +
      box(0, w, h, d, 'url(#cWall)', '#fffaf2') +
      `<path d="M${-w / 2 - 4} ${-h}L${-w / 2 + 10} ${-h - d - 6}H${w / 2 - 10}L${w / 2 + 4} ${-h}z" fill="url(#cTiles)"/>` +
      `<path d="M${-w / 2 - 4} ${-h}H${w / 2 + 4}" stroke="#a8432b" stroke-width="2.5"/>` +
      `<path d="M-24 -6v-16a6 6 0 0 1 12 0v16zM12 -6v-16a6 6 0 0 1 12 0v16z" fill="${lit ? 'url(#cwLit)' : 'url(#cwDay)'}"/>` +
      `<path d="M-6 0v-20a6 6 0 0 1 12 0v20z" fill="#8a5a33"/>` +
      `<rect x="${w / 2 - 6}" y="-10" width="22" height="9" rx="3" fill="#43c6e6" stroke="#fff" stroke-width="1.6"/>` +
      `<g class="sparkle" fill="#ffd36b"><path d="M22 -78l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z"/><path d="M-26 -70l1.4 3.5 3.5 1.4 -3.5 1.4 -1.4 3.5 -1.4 -3.5 -3.5 -1.4 3.5 -1.4z"/></g>`;
  },
  // the café moves like a king: it serves the eight squares around it
  cafe(lit) {
    const w = 80, h = 46, d = 20;
    let s = shadow(w + 6) + box(0, w, h, d, '#ffe7d6', '#fff4ea') +
      `<rect x="${-w / 2 + 6}" y="-31" width="${w - 30}" height="25" rx="2" fill="${lit ? 'url(#cwLit)' : 'url(#cwDay)'}"/>` +
      `<rect x="${w / 2 - 20}" y="-28" width="13" height="28" rx="2" fill="#b24a6b"/>`;
    // the striped awning
    let aw = `<path d="M${-w / 2 - 3} -40h${w + 6}l-4 12h${-w + 2}z" fill="#ff3d8b"/>`;
    for (let i = 0; i < 6; i++) aw += `<path d="M${r(-w / 2 - 3 + i * (w + 6) / 6 + (w + 6) / 24)} -40h${r((w + 6) / 12)}l-1 12h${r(-(w + 6) / 12)}z" fill="#fff"/>`;
    for (let i = 0; i < 8; i++) aw += `<circle cx="${r(-w / 2 + 2 + i * (w - 4) / 7)}" cy="-28" r="${r((w + 6) / 18)}" fill="${i % 2 ? '#fff' : '#ff3d8b'}"/>`;
    s += aw;
    // a table with a little umbrella in front
    s += `<path d="M-30 -2v-14" stroke="#7a5a3a" stroke-width="1.6"/><path d="M-42 -15q12 -9 24 0z" fill="#ffd36b"/><ellipse cx="-30" cy="-3" rx="6" ry="2" fill="#fff" stroke="#c7b8a6"/>`;
    s += emblem(0, -h - d / 2 - 6, 'wk', 20, '#ff8a3d');
    s += `<g class="steam" stroke="#fff" stroke-width="1.6" fill="none" opacity=".85"><path d="M14 -${h + d + 6}q-3 -5 0 -9q3 -4 0 -8"/></g>`;
    return s;
  },
  // the tram depot moves like a rook (straight lines), and looks like one: a tower with battlements
  tram(lit) {
    const w = 56, h = 88, d = 20;
    let s = shadow(w + 22) + `<path d="M-44 -4h88M-44 -10h88" stroke="#8a8f98" stroke-width="2"/>` +
      box(0, w, h, d, 'url(#cStone)', '#efe6d6');
    for (let i = 0; i < 5; i++) s += `<rect x="${r(-w / 2 + i * w / 5 + 1)}" y="${-h - d - 10}" width="${r(w / 5 - 3)}" height="11" rx="1" fill="#e2d6c1"/>`;
    s += `<circle cx="0" cy="${-h + 20}" r="9" fill="#fff" stroke="#8a6e4b" stroke-width="2"/><path d="M0 ${-h + 20}v-6M0 ${-h + 20}h4" stroke="#333" stroke-width="1.6"/>`;
    s += `<path d="M-11 0v-24a11 11 0 0 1 22 0v24z" fill="${lit ? '#ffcf7a' : '#5c4a3a'}"/>`;
    // a tram coming out of the depot
    s += `<g><rect x="-46" y="-30" width="34" height="24" rx="6" fill="#ffcc33"/><rect x="-46" y="-14" width="34" height="8" rx="2" fill="#e85b4b"/>` +
      `<rect x="-42" y="-26" width="11" height="9" rx="2" fill="${lit ? 'url(#cwLit)' : 'url(#cwDay)'}"/><rect x="-28" y="-26" width="11" height="9" rx="2" fill="${lit ? 'url(#cwLit)' : 'url(#cwDay)'}"/>` +
      `<path d="M-29 -30l-4 -10h8" stroke="#555" stroke-width="1.4" fill="none"/></g>`;
    s += emblem(17, -h + 48, 'wr', 18, '#2ab3c8');
    return s;
  },
  // the library moves like a bishop (diagonals); its dome is a bishop's mitre
  library(lit) {
    const w = 80, h = 56, d = 20;
    let s = shadow(w + 4) + box(0, w, h, d, '#f3ecff', '#fbf8ff') +
      `<path d="M${-w / 2 - 3} ${-h}H${w / 2 + 3}l-6 -8H${-w / 2 + 3}z" fill="#d8cdf0"/>`;
    for (let i = 0; i < 5; i++) s += `<rect x="${r(-w / 2 + 7 + i * (w - 14) / 4 - 3)}" y="${-h + 4}" width="6" height="${h - 8}" rx="2" fill="#fff" stroke="#d8cdf0" stroke-width="1"/>`;
    s += `<path d="M-10 0v-22a10 10 0 0 1 20 0v22z" fill="${lit ? 'url(#cwLit)' : '#7b5aa6'}"/>`;
    // the mitre dome, gold, with its slit
    s += `<path d="M-17 ${-h - d / 2 + 4}c0 -20 9 -34 17 -40c8 6 17 20 17 40z" fill="url(#cGold)"/><path d="M3 ${-h - d / 2 - 26}l-7 12" stroke="#b5860f" stroke-width="2.4"/>` +
      `<circle cx="0" cy="${-h - d / 2 - 38}" r="3.6" fill="#ffd36b"/>`;
    s += `<g transform="translate(${w / 2 - 14} -14)"><rect x="-6" y="-8" width="5" height="12" fill="#ff3d8b"/><rect x="0" y="-10" width="5" height="14" fill="#2ab3c8"/><rect x="6" y="-7" width="5" height="11" fill="#ffcc33"/></g>`;
    s += emblem(-w / 2 + 12, -h - 14, 'wb', 16, '#9b6bff');
    return s;
  },
  // the skate park moves like a knight: it jumps
  skate(lit) {
    let s = shadow(80, 40) + `<path d="M-44 -6h88v-6h-88z" fill="#b9c1ca"/>` +
      `<path d="M-44 -12v-30q0 26 22 26h44q22 0 22 -26v30z" fill="url(#cConcrete)"/>` +
      `<path d="M-44 -42v30M44 -42v30" stroke="#8b96a3" stroke-width="2.5"/><path d="M-46 -42h6M40 -42h6" stroke="#ff3d8b" stroke-width="3"/>`;
    // a child in the air on a board
    s += `<g class="skater" transform="translate(6 -52) rotate(-14)"><rect x="-12" y="10" width="24" height="3.5" rx="1.7" fill="#ff8a3d"/><circle cx="-7" cy="15" r="2" fill="#333"/><circle cx="7" cy="15" r="2" fill="#333"/>` +
      `<path d="M-3 10l2 -10M4 10l-1 -10" stroke="#2b4f7e" stroke-width="3" stroke-linecap="round"/><rect x="-5" y="-12" width="10" height="13" rx="3" fill="#2ab3c8"/>` +
      `<path d="M-5 -9l-7 -5M5 -9l8 -4" stroke="#f1c79b" stroke-width="2.4" stroke-linecap="round"/><circle cx="0" cy="-17" r="5" fill="#f1c79b"/><path d="M-5 -18a5 5 0 0 1 10 0z" fill="#ff3d8b"/></g>`;
    s += `<path d="M34 -42v-40" stroke="#666" stroke-width="2"/><path d="M34 -82h22l-5 8 5 8h-22z" fill="#ff3d8b"/>` +
      `<svg x="35" y="-81" width="14" height="14" viewBox="0 0 1000 1000"><use href="#pc-wn"/></svg>`;
    if (lit) s += `<circle cx="-36" cy="-46" r="3" fill="#ffe9a6" filter="url(#cGlow)"/>`;
    return s;
  },
  // the stadium moves like a queen: lines and diagonals; its floodlights are a crown
  stadium(lit) {
    let s = shadow(92, 46) + `<ellipse cx="0" cy="-24" rx="46" ry="22" fill="#e85b8a"/><ellipse cx="0" cy="-30" rx="46" ry="22" fill="#ff6fa0"/>` +
      `<ellipse cx="0" cy="-31" rx="38" ry="16" fill="#ffffff"/><ellipse cx="0" cy="-31" rx="33" ry="13" fill="url(#cField)"/>` +
      `<path d="M0 -44v26M-33 -31h66" stroke="#fff" stroke-width="1.2" opacity=".8"/><circle cx="0" cy="-31" r="5" fill="none" stroke="#fff" stroke-width="1.2" opacity=".8"/>`;
    for (const [x, y] of [[-40, -46], [40, -46], [-26, -14], [26, -14]]) s += `<path d="M${x} ${y}v-36" stroke="#5b6573" stroke-width="2.2"/><path d="M${x - 6} ${y - 36}l6 -8 6 8z" fill="#ffd36b"/>` +
      (lit ? `<circle cx="${x}" cy="${y - 40}" r="5" fill="#fff5c2" filter="url(#cGlow)"/>` : '');
    s += emblem(0, -72, 'wq', 20, '#ffd36b');
    return s;
  },
  // things in the way: they stop straight lines and diagonals, as pieces do on a chessboard, but nobody lives there
  palm(lit) { return shadow(40, 26) + `<ellipse cx="0" cy="-4" rx="14" ry="5" fill="#c9a777"/>` + palmShape(0, -4, 1.05) + palmShape(16, -2, .7); },
  fountain(lit) {
    return shadow(56, 34) + `<ellipse cx="0" cy="-12" rx="32" ry="12" fill="#d9cdb6"/><ellipse cx="0" cy="-15" rx="28" ry="9.5" fill="#55c6e6"/>` +
      `<rect x="-3" y="-40" width="6" height="26" fill="#e9e1d1"/><ellipse cx="0" cy="-40" rx="10" ry="3.6" fill="#d9cdb6"/>` +
      `<g class="water" stroke="#bfefff" stroke-width="2" fill="none"><path d="M0 -42q-12 -12 -18 8"/><path d="M0 -42q12 -12 18 8"/><path d="M0 -42v-12"/></g>`;
  },
  works(lit) {
    return shadow(70, 30) + `<rect x="-36" y="-28" width="72" height="22" rx="2" fill="#fff"/>` +
      [0, 1, 2, 3, 4, 5].map(i => `<path d="M${-34 + i * 12} -28l8 0 -8 22h-8z" fill="#ff8a3d"/>`).join('') +
      `<path d="M-30 -6v6M30 -6v6" stroke="#666" stroke-width="3"/><circle cx="-30" cy="-32" r="3.5" fill="#ffcc33"/><circle cx="30" cy="-32" r="3.5" fill="#ffcc33"/>`;
  }
};

// ---------- the town's rewards from Simba: landmarks (they stand in the way of lines, as obstacles do) ----------
Object.assign(ART, {
  // the lighthouse: the first win against Simba
  lighthouse(lit) {
    let s = shadow(44, 30) + `<ellipse cx="0" cy="-6" rx="26" ry="8" fill="#9aa3ad"/><ellipse cx="-12" cy="-9" rx="9" ry="5" fill="#b6bec6"/>`;
    s += `<path d="M-16 -8L-10 -112H10L16 -8z" fill="#fff" stroke="#3b2d55" stroke-opacity=".2"/>`;
    for (const y of [-30, -62, -94]) s += `<path d="M${r(-14.4 + (y + 8) * -.06)} ${y}L${r(-13 + (y + 8) * -.06)} ${y - 14}H${r(13 - (y + 8) * -.06)}L${r(14.4 - (y + 8) * -.06)} ${y}z" fill="#e85b4b"/>`;
    s += `<rect x="-13" y="-128" width="26" height="16" rx="3" fill="${lit ? '#fff3b0' : '#bfe8ff'}" stroke="#5b6573" stroke-width="2"/><path d="M-15 -128h30l-15 -14z" fill="#e85b4b"/>`;
    if (lit) s += `<g class="beam"><path d="M0 -120L-70 -140V-100z" fill="#fff6c8" opacity=".45"/><circle cx="0" cy="-120" r="10" fill="#fff5c2" filter="url(#cGlow)"/></g>`;
    return s;
  },
  // the Ferris wheel: a win against Simba at the club level or stronger
  wheel(lit) {
    let s = shadow(70, 34) + `<path d="M-30 -2L0 -62L30 -2" stroke="#7a5cff" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    s += `<g class="spin" style="transform-origin:0 -62px"><circle cx="0" cy="-62" r="40" fill="none" stroke="#ff3d8b" stroke-width="4"/><circle cx="0" cy="-62" r="34" fill="none" stroke="#ffd36b" stroke-width="1.6" stroke-dasharray="4 4"/>`;
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, x = r(Math.cos(a) * 40), y = r(-62 + Math.sin(a) * 40); s += `<path d="M0 -62L${x} ${y}" stroke="#ff3d8b" stroke-width="1.6"/><rect x="${x - 6}" y="${y - 2}" width="12" height="10" rx="3" fill="${['#2ab3c8', '#ffd36b', '#58b96f', '#ff8a3d'][k % 4]}"/>`; }
    s += `</g><circle cx="0" cy="-62" r="5" fill="#7a5cff"/>`;
    if (lit) s += `<circle cx="0" cy="-62" r="44" fill="none" stroke="#ffe9a6" stroke-width="1.5" stroke-dasharray="1 6" opacity=".9"/>`;
    return s;
  },
  // a golden statue of Simba, the club's cat: a win against Simba at the master level
  statue(lit) {
    let s = shadow(50, 30) + `<rect x="-22" y="-26" width="44" height="22" rx="3" fill="#e9e1d1" stroke="#3b2d55" stroke-opacity=".2"/><rect x="-26" y="-8" width="52" height="8" rx="2" fill="#d9cdb6"/>`;
    s += `<g fill="url(#cGold)"><path d="M-14 -26c0 -22 6 -34 14 -34s14 12 14 34z"/><circle cx="0" cy="-66" r="13"/><path d="M-12 -74l-2 -14 10 8zM12 -74l2 -14 -10 8z"/>` +
      `<path d="M13 -30c14 -2 18 -14 12 -24" stroke="url(#cGold)" stroke-width="5" fill="none" stroke-linecap="round"/></g>`;
    s += `<path d="M-10 -68h20" stroke="#3b2d55" stroke-width="5" stroke-linecap="round"/><path d="M-3 -61l3 2 3 -2" stroke="#9a6a1c" stroke-width="1.4" fill="none"/>`;
    s += `<g class="sparkle" fill="#fff6c8"><path d="M18 -84l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6z"/></g>`;
    return s;
  },
  // the observatory: a win against Stockfish, the strongest level
  observatory(lit) {
    let s = shadow(64) + box(0, 64, 40, 18, '#eef1f6', '#f8fafc');
    s += `<path d="M-26 -58a26 26 0 0 1 52 0z" fill="#c9d3df"/><path d="M-4 -82h8v24h-8z" fill="#5b6573"/><path d="M2 -70l22 -18" stroke="#3b2d55" stroke-width="5" stroke-linecap="round"/>`;
    s += win(-24, -32, 12, 14, lit, null) + win(12, -32, 12, 14, lit, null) + `<path d="M-6 0v-18h12v18z" fill="#7a5cff"/>`;
    s += `<g fill="#ffd36b"><circle cx="-30" cy="-90" r="2"/><circle cx="30" cy="-96" r="1.6"/><circle cx="16" cy="-104" r="1.4"/></g>`;
    return s;
  },
  // the club's house, Tsameret-Duna: the coach's homework
  club(lit) {
    const w = 82, h = 64, d = 20;
    let s = shadow(w + 6) + box(0, w, h, d, 'url(#cWall)', '#fffdf8');
    for (let k = 0; k < 8; k++) s += `<rect x="${-w / 2 + k * w / 8}" y="${-h + 4}" width="${w / 8}" height="8" fill="${k % 2 ? '#3b1d63' : '#ffffff'}"/>`;
    s += win(-30, -48, 14, 16, lit) + win(16, -48, 14, 16, lit) + `<path d="M-9 0v-26h18v26z" fill="#ff3d8b"/>`;
    s += `<path d="M30 -${h + d}v-26" stroke="#666" stroke-width="2"/><path d="M30 -${h + d + 26}h22l-5 7 5 7h-22z" fill="#ff3d8b"/>` +
      `<svg x="31" y="-${h + d + 25}" width="12" height="12" viewBox="0 0 1000 1000"><use href="#pc-wn"/></svg>`;
    s += emblem(-16, -h - d / 2 - 4, 'wk', 18, '#ff3d8b');
    return s;
  },
  // a resident walking near a happy house (n chooses the clothes)
  resident(lit, n = 0) {
    const shirt = ['#ff3d8b', '#2ab3c8', '#ffd36b', '#58b96f', '#9b6bff', '#ff8a3d'][n % 6], skin = ['#f1c79b', '#d9a066', '#a8714a', '#f6d7b8'][n % 4];
    return `<g class="walker" style="animation-delay:-${(n * .37) % 2}s"><ellipse cx="0" cy="0" rx="6" ry="2" fill="#1b2a3a" opacity=".2"/>` +
      `<path d="M-2.5 -1v-8M2.5 -1v-8" stroke="#2b4f7e" stroke-width="3" stroke-linecap="round"/><rect x="-5" y="-20" width="10" height="12" rx="4" fill="${shirt}"/>` +
      `<circle cx="0" cy="-25" r="5" fill="${skin}"/>${n % 3 === 0 ? '<path d="M-5 -27a5 5 0 0 1 10 0z" fill="#3b2d55"/>' : ''}</g>`;
  }
});

// what each building does on the board: the piece it moves like, its colour for the served squares
// the five services as rendered pictures (with their chess piece at the front), when the pictures are handed in
for (const k of ['cafe', 'tram', 'library', 'skate', 'stadium']) {
  const drawn = ART[k];
  ART[k] = lit => SPR?.[`svc-${k}-d`] ? sprite(`svc-${k}-${lit ? 'n' : 'd'}`) : drawn(lit);
}
// the gifts of the town and the obstacles of the levels, the same way
for (const k of ['villa', 'lighthouse', 'wheel', 'statue', 'observatory', 'club', 'palm', 'fountain', 'works']) {
  const drawn = ART[k];
  ART[k] = lit => SPR?.[`gift-${k}-d`] ? sprite(`gift-${k}-${lit ? 'n' : 'd'}`) : drawn(lit);
}

export const KINDS = {
  cafe: {piece: 'wk', colour: '#ff8a3d', moves: 'king'},
  tram: {piece: 'wr', colour: '#2ab3c8', moves: 'rook'},
  library: {piece: 'wb', colour: '#9b6bff', moves: 'bishop'},
  skate: {piece: 'wn', colour: '#ff3d8b', moves: 'knight'},
  stadium: {piece: 'wq', colour: '#f2b705', moves: 'queen'}
};

// shared paints for the whole picture
export const DEFS = `<defs>
  <linearGradient id="cPave" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f8eedb"/><stop offset="1" stop-color="#efdfc0"/></linearGradient>
  <linearGradient id="cLawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a7d98f"/><stop offset="1" stop-color="#8dca7a"/></linearGradient>
  <linearGradient id="cWall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#efe9df"/></linearGradient>
  <linearGradient id="cStone" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f6ecda"/><stop offset="1" stop-color="#e3d3b6"/></linearGradient>
  <linearGradient id="cConcrete" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfe5ea"/><stop offset="1" stop-color="#b8c2cc"/></linearGradient>
  <linearGradient id="cGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#e0a826"/></linearGradient>
  <linearGradient id="cTiles" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2704f"/><stop offset="1" stop-color="#c4563a"/></linearGradient>
  <linearGradient id="cField" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5fbf5a"/><stop offset=".5" stop-color="#4fae4b"/><stop offset="1" stop-color="#5fbf5a"/></linearGradient>
  <linearGradient id="cwDay" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#bfe8ff"/><stop offset="1" stop-color="#6fb7e8"/></linearGradient>
  <linearGradient id="cwLit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset="1" stop-color="#ffc35a"/></linearGradient>
  <filter id="cGlow" x="-2" y="-2" width="5" height="5"><feGaussianBlur stdDeviation="3"/></filter>
  <linearGradient id="cPaveN" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9cdea"/><stop offset="1" stop-color="#c6b7df"/></linearGradient>
  <linearGradient id="cLawnN" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fa07e"/><stop offset="1" stop-color="#4d8a6c"/></linearGradient>
  <linearGradient id="cWallN" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ece6fb"/><stop offset="1" stop-color="#d4cbee"/></linearGradient>
  <linearGradient id="cStoneN" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e4d8e6"/><stop offset="1" stop-color="#cbb9d1"/></linearGradient>
</defs>`;
