// Seven small illustrations for the menu. No font, network or shared SVG sprite.
// The dialog may be open over the arcade hub, so every paint server needs a fresh id.
let serial = 0;
const ink = '#211337';
const path = (d, fill, weight = 0, stroke = ink) =>
  `<path d="${d}" fill="${fill}"${weight ? ` stroke="${stroke}" stroke-width="${weight}"` : ''}/>`;
const line = (d, color, width = 3) => path(d, 'none', width, color);
const dot = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const tile = (x, y, w, h, r, fill) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const glint = (x, y, r, color = '#fff9d8') =>
  `<g transform="translate(${x} ${y}) scale(${r / 10})">${path('M0-11Q1-2 9 0Q1 1 0 11Q-1 1-9 0Q-1-2 0-11', color)}</g>`;
const star = (x, y, r, gold) => `<g transform="translate(${x} ${y}) scale(${r / 10})">
  ${path('M0-10 3-3.6 10-3 5 2 6 9 0 5.5-6 9-5 2-10-3-3-3.6Z', gold, 1.6, '#fff8bc')}
  ${path('M0-8 0 0-8-2-2-2.8Z', '#fffce0')}</g>`;

// A turquoise knight under a chain of golden stars.
function sky({gold, ice, mint}) {
  return [
    dot(51, 45, 39, '#172255'),
    path('M15 58Q25 14 68 11Q31 24 30 72Z', '#203a75'),
    line('M10 49 19 23 44 10 75 19 92 41 88 62', '#83efff', 1.8),
    dot(10, 49, 2.4, '#bdfbff'), dot(44, 10, 2.6, '#c5fdff'),
    star(19, 23, 7.4, gold), star(75, 19, 9.2, gold), star(92, 41, 6.8, gold),
    glint(89, 63, 5), glint(13, 66, 5, '#69fce3'), dot(88, 10, 1.5, '#fff'),
    // Layer the mane behind the face, keeping its outline visible at 52 px.
    path('M42 27Q66 19 78 41L70 40Q81 48 83 61L75 57 81 74 56 72Z', mint, 3.5),
    line('M59 29Q67 31 71 35M73 47 77 53', '#bbfff3', 2.7),
    path('M32 72Q34 63 46 53L43 47 32 55Q27 59 21 54L18 49Q16 46 20 41L34 28 33 17Q41 18 46 24L54 19 53 28Q64 32 66 48L71 72Z', ice, 3.6),
    path('M46 69Q63 50 53 34Q63 39 63 53L68 69Z', '#80c9ed'),
    line('M25 42 38 30 37 24', 'white', 2.8),
    dot(38, 35, 3.6, ink), dot(39, 34, 1.2, 'white'), dot(25, 47, 1.8, ink),
    line('M29 53Q34 50 33 47', ink, 2.1),
    path('M32 68H70L77 78Q78 82 73 82H27Q23 82 25 78Z', gold, 3.5),
    line('M34 72H66', '#fff7be', 2.5), glint(66, 65, 6)
  ].join('');
}

// A cafe, striped awning, tower and little tree on a floating city block.
function town({gold, rose, mint, ice}) {
  return [
    dot(51, 46, 38, '#215c7b'),
    path('M13 28Q14 20 20 21Q25 9 34 18Q44 17 44 28Z', '#c7fff6'),
    path('M6 61 51 43 98 61V69L52 87 6 69Z', '#307793', 3.5),
    path('M6 60 51 43 98 60 52 79Z', mint, 3.2),
    path('M57 25H81V55L57 63Z', ice, 3.2),
    path('M53 26 68 10 85 26Z', gold, 3.2),
    tile(63, 32, 5, 8, 1.5, '#3a4678'), tile(71, 32, 5, 8, 1.5, '#3a4678'),
    path('M24 38 55 45 69 36V61L54 70 24 62Z', '#ef945b', 3.5),
    path('M24 38 54 45V70L24 62Z', '#fff5cd', 3),
    path('M18 39 36 22 56 25 72 37 55 47Z', rose, 3.5),
    line('M26 37 38 26 54 29', '#ffce83', 2.8),
    path('M28 62V54Q29 47 37 52V64Z', '#4a2958'),
    tile(41, 53, 8, 8, 1.5, '#2f80aa'),
    path('M20 41 55 48 51 54 16 47Z', '#fff4cc', 2.8),
    line('M24 44 22 47M34 46 32 49M44 48 42 51', '#fc525d', 5.4),
    line('M79 64V49', ink, 4.4),
    path('M78 57Q64 54 71 42Q79 31 86 44Q93 55 78 57Z', '#93e549', 3),
    line('M74 47 77 43', '#eeffa0', 3), glint(90, 29, 5.5), glint(12, 43, 4.2, '#ffe69c')
  ].join('');
}

function eye({gold, ice, mint, rose}) {
  return [
    dot(50, 45, 37, '#954058'),
    path('M7 49 26 37 41 63 22 75Z', '#ffc571', 3),
    line('M60 56 85 78', ink, 16), line('M61 57 85 78', rose, 9.6),
    line('M71 63 86 76', '#ffdc8d', 3), line('M65 65 72 57', ink, 4.2),
    dot(42, 39, 32, ink), dot(42, 39, 28.7, gold), dot(42, 39, 23.5, ink),
    dot(42, 39, 20.5, mint),
    path('M23 42Q22 23 41 19L53 22 26 51Z', '#a7fff2'),
    path('M31 51Q31 47 36 46L38 41C30 35 34 27 41 27S53 36 46 41L48 46Q53 47 53 51Z', ice, 3.5),
    line('M37 42H46', ink, 2.7),
    line('M18 31Q23 19 35 15', '#fff5c8', 3.7),
    glint(70, 18, 10), glint(86, 36, 6, '#ffce6a'), dot(17, 12, 2, '#fff1a9')
  ].join('');
}

function mate({gold, ice, rose}) {
  return [
    dot(50, 46, 37, '#783678'),
    path('M15 42Q39 27 63 46L55 66H23Z', ice, 3.6),
    path('M19 47 23 58 28 52 39 61 49 52 55 58 59 46Z', '#b7afe4'),
    path('M14 26 28 35 38 17 48 35 62 26 57 46H20Z', gold, 3.7),
    dot(14, 26, 5.2, ink), dot(14, 26, 2.8, '#ffe696'),
    dot(38, 16, 5.6, ink), dot(38, 16, 3.2, '#fff39c'),
    dot(62, 26, 5, ink), dot(62, 26, 2.6, '#ffe696'),
    path('M38 30 44 37 38 43 32 37Z', rose, 2),
    path('M21 61H57L64 73Q64 78 58 78H19Q13 78 14 73Z', gold, 3.8),
    line('M23 66H54', '#fffbd0', 3.1),
    // Draw the question mark as a curve, so it never mirrors in Hebrew.
    line('M66 38C65 22 91 22 91 37C91 47 79 46 79 55', ink, 14),
    line('M66 38C65 22 91 22 91 37C91 47 79 46 79 55', '#fff9ed', 7),
    dot(79, 68, 7.3, ink), dot(79, 68, 4.2, '#fff9ed'),
    glint(14, 55, 5), glint(81, 13, 6, '#ffa0d1')
  ].join('');
}

// The coordinate is a path so the small label stays legible in both directions.
function coord({gold, mint}) {
  return [
    dot(51, 43, 36, '#176273'),
    path('M7 59 52 37 97 59V65L52 86 7 65Z', '#32849e', 3.5),
    path('M7 59 52 37 97 59 52 80Z', mint, 3),
    path('M7 59 22 52 37 59 22 66ZM37 59 52 52 67 59 52 66ZM67 59 82 52 97 59 82 66ZM37 73 52 66 67 73 52 80Z', '#edffee'),
    path('M37 59 52 52 67 59 52 66Z', gold, 2.5),
    path('M29 11H75Q83 11 83 19V37Q83 45 75 45H60L52 56 44 45H29Q21 45 21 37V19Q21 11 29 11Z', gold, 3.6),
    line('M28 18Q28 16 32 16H67', '#fff6b0', 2.5),
    line('M34 30H47C47 19 34 20 34 30C34 38 42 39 46 35M65 38V20L54 32H69', ink, 4.2),
    glint(13, 41, 6), glint(93, 23, 5.3, '#d4ffb1')
  ].join('');
}

function color({ice, violet, rose, gold}) {
  return [
    dot(52, 46, 37, '#573889'),
    '<g transform="rotate(-12 45 48)">',
    tile(12, 16, 63, 66, 11, ink), tile(15, 19, 57, 57, 8, '#453483'),
    tile(16, 20, 26, 26, 5, ice), tile(45, 20, 26, 26, 5, violet),
    tile(16, 49, 26, 26, 5, violet), tile(45, 49, 26, 26, 5, ice),
    line('M22 26H36M51 26H65M22 55H36M51 55H65', '#ffffff', 2.1),
    '</g>',
    path('M64 46 86 12C94 4 104 12 96 21L73 53Z', gold, 3.4),
    line('M77 33 92 13', '#fff5c3', 2.8),
    path('M62 41 79 53 70 63 55 54Z', ice, 3.4),
    path('M55 52Q46 53 46 61Q46 69 39 72Q65 81 70 62Z', rose, 3.4),
    line('M51 65Q51 60 55 59', '#ffdeb5', 3.5),
    glint(15, 21, 7.8), glint(87, 70, 6.2, '#ffdb89')
  ].join('');
}

// The same compact foreground reads at 40 px. The wings on either side
// distinguish the six scenes without putting detail behind the game titles.
function wings(g) {
  switch (g) {
    case 'stars':
      return [
        line('M-45 56-28 32-9 41 18 23M92 41 112 54 132 28 148 36','#8efaff',1.6),
        path('M-18 11Q-39 11-39 27T-12 40Q-35 37-18 11Z','#fff0a1'),
        glint(-8,41,5),glint(131,28,7,'#ffe978'),dot(112,54,2.6,'#fff4b1'),
        line('M97 75 119 66M115 70 127 65','#7ad5ff',2)
      ].join('');
    case 'city':
      return [
        dot(113,29,14,'#ffdf78'),
        path('M-48 68V48H-34V39H-24V22H-19V39H-10V55H23L8 77ZM93 68V44H105V53H119V34H138V55H152V70Z','#17627e'),
        line('M-29 54h2m6 0h2m-10 8h2m150-18h2m-2 9h2m6-9h2','#9bffe7',3),
        path('M-43 28Q-43 22-37 22Q-32 12-26 22Q-20 22-20 28Z','#cdfdef')
      ].join('');
    case 'eye':
      return [
        line('M-37 37V25H-24M-37 56V67H-24M141 37V25H128M141 56V67H128','#ffd1a2',4),
        line('M-27 46H-7M-17 36V56M108 46H128M118 36V56','#ffdb68',2.7),
        glint(-3,19,5), glint(103,68,5)
      ].join('');
    case 'mate':
      return [
        path('M-37 66Q-38 60-32 59L-29 48C-41 38-32 30-25 30S-10 40-21 48L-17 59Q-11 60-12 66Z','#ff9ed9'),
        path('M114 66Q113 60 119 59L122 48C110 38 119 30 126 30S141 40 130 48L134 59Q140 60 139 66Z','#ff9ed9'),
        line('M-6 30-11 19M-2 46-8 43M109 30 114 19M105 46 111 43','#ffe483',3.4)
      ].join('');
    case 'coord':
      return [
        line('M-42 39H-24V66H6M98 59H122V26H144','#82f5ec',3),
        dot(-24,39,7,'#19a4cb'), dot(-24,39,3.3,'#fff'),dot(122,59,7,'#ffbf5e'),
        tile(117,21,10,10,1,'#fff7c2'),glint(-5,20,6),glint(138,48,5)
      ].join('');
    case 'color':
      return [
        path('M-48 32-5 19-19 36 8 35-38 58-27 43-48 47Z','#ff83ba'),
        path('M101 51 141 20 133 39 152 30 115 66 121 51Z','#88f5ec'),
        dot(-11,60,5,'#ffd166'),dot(-22,66,2.8,'#ffbec8'),dot(140,66,6,'#ffe68f'),glint(109,17,5)
      ].join('');
    default: return '';
  }
}

// A rook, its two afterimages, and an echo expanding from each side.
function echo({gold, mint, ice}) {
  const rook = 'M24 11H36V22H45V11H56V22H65V11H77V33L68 40L72 65L80 73V79H21V72L29 65L33 40L24 33Z';
  return [
    path('M-6 25Q-31 44 -6 64M-20 14Q-56 43 -20 75M108 25Q133 44 108 64M122 14Q158 43 122 75', 'none', 5, '#96fff3'),
    path('M6 32Q-6 44 6 57M96 32Q108 44 96 57', 'none', 6, '#fffab7'),
    '<g transform="translate(-10 5)" opacity=".52">'+path(rook,'#6b7cff',3)+'</g>',
    '<g transform="translate(9 -4)" opacity=".66">'+path(rook,mint,3)+'</g>',
    path(rook,ice,3.5),path('M33 40H68L70 56L39 63Z',mint),
    line('M33 40H68M29 65H72',ink,3),path('M24 72H77V78H24Z',gold),
    path('M50 39L55 47L64 49L57 55L58 65L50 60L42 65L43 55L36 49L45 47Z',gold,2.6),
    glint(76,13,9),glint(14,61,5),dot(99,14,3,'#fff5b0'),dot(90,74,2,'#fff')
  ].join('');
}
const scenes = {echo, stars: sky, city: town, eye, mate, coord, color};
const palette = {
  gold: ['#fff4a1', '#ffd24e', '#ff9131'],
  ice: ['#ffffff', '#fff5e8', '#a4cafb'],
  mint: ['#afffef', '#3ae2d8', '#258bba'],
  rose: ['#ffbe78', '#ff6277', '#d92375'],
  violet: ['#c499ff', '#8862da', '#5239a6']
};
export function arcadeArt(g) {
  if (!Object.prototype.hasOwnProperty.call(scenes, g)) return '';
  const id = 'arc185-' + ++serial + '-';
  const paint = {}, defs = [];
  for (const key of Object.keys(palette)) paint[key] = `url(#${id}${key})`;
  const scene = wings(g) + scenes[g](paint);
  for (const [key, colors] of Object.entries(palette)) {
    if (!scene.includes(paint[key])) continue;
    defs.push(`<linearGradient id="${id}${key}" x1=".25" y1="0" x2=".65" y2="1">${colors.map((c, i) =>
      `<stop offset="${i / 2}" stop-color="${c}"/>`).join('')}</linearGradient>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" class="arc-art" viewBox="-48 0 200 92" width="200" height="92" aria-hidden="true" focusable="false" stroke-linecap="round" stroke-linejoin="round"><defs>${defs.join('')}</defs>${scene}</svg>`;
}
