// Mobile mini-game gallery. The same medallion doubles as a small home icon.
// Scenery continues outside the viewBox on wide cards; the title lives below
// the illustration. All coordinates and paints here are author controlled.
let serial = 0;
const ink = '#0b1938';
const path = (d, fill, width = 0, stroke = ink) =>
  `<path fill="${fill}"${width ? ` stroke="${stroke}" stroke-width="${width}"` : ''} d="${d}"/>`;
const line = (d, color = '#fff', width = 2) => path(d, 'none', width, color);
const dot = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const layer = (name, ...shapes) => `<g class="${name}">${shapes.join('')}</g>`;
const glints = d => `<path class="gem190" fill="#fffbc7" d="${d}"/>`;
const ground = (x, y, r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="5" fill="#050d30" opacity=".38"/>`;
const flash = 'l2 6 5 2-5 2-2 6-2-6-5-2 5-2Z';
const gold = ['#fff8b3','#ffca42','#ec6716'];
const pearl = ['#fff','#fff3d6','#7399cd'];

// A vaulted hall under the sea. Two silhouettes follow the ivory rook.
function echo({a, b}) {
  const tower = 'M23 12h13v11h9V12h11v11h9V12h12v23l-9 6 5 23 7 9v7H20v-7l7-9 5-23-9-6Z';
  return [
    layer('vista190',
      line('M6 24Q-13 43 6 62M-6 14Q-34 43-6 72M94 24Q113 43 94 62M106 14Q134 43 106 72','#74f5fa',3),
      line('M-21 6Q-57 43-21 81M121 6Q157 43 121 81M-51 43h18m170 0h18','#6daedc'),
      line('M-54 24h2M-5 10h1M102 77h2m34-54h1','#ffefaa',4),
      path('M-50 56l16 3-16 3-5-3Zm172-40 16 3-16 3-5-3Z','#fff4bb')),
    ground(50,82,39),
    layer('hero190',
      `<g transform="translate(-13 4)" opacity=".75">${path(tower,'#7676f1',2)}</g>`,
      `<g transform="translate(12 -5)" opacity=".85">${path(tower,'#47dee7',2)}</g>`,
      path(tower,a,3),path('M32 41H68L72 64H28Z','#1498b8'),
      path('M34 43h11l-7 19H30Zm16 0h5l-8 19h-4Z','#89fff0'),
      path('M26 31h48l-6 8H32ZM28 64h44l6 9H22Z',b,2),
      line('M27 16v10m-2 49h50M33 66h16','#fff9de',3),
      path('M50 32l6 12 13 2-10 9 2 12-11-6-11 6 2-12-10-9 13-2Z',b,2.5),
      path('M50 36v15l-14-4 10-1Z','#fffed9'),
      path('M50 51v8l8 5-2-10 8-7Z','#f89521')),
    glints('M78 5'+flash+'M8 54'+flash)
  ];
}

// A miniature planet with a ring behind the knight and a playable star trail.
function stars({a,b}) {
  return [
    layer('vista190',
      line('M-87 45h.1M-71 11h.1M139 27h.1M162 56h.1','#fffde4',5),
      line('M-98 19h1M-66 61h1M-46 10h1M-7 61h1M63 10h1M92 36h1M125 10h1M142 55h1M185 40h1','#d9fdff',2.8),
      path('M100 23l54-19-50 23Z','#b1faff'),
      dot(-25,38,19,'#ffac8a'),
      path('M-41 49q28-8 25-28a19 19 0 0 1-25 28','#d06099'),
      line('M-42 36C-94 74 43 14-7 30','#ffe1b6',3),
      line('M-132 29-87 45-71 11M85 14l27 35 27-22 23 29 43-45','#97e5ff'),
      path('M-350 67H-113q39-26 72-7t68 8q74 8 105-3t90-4H425V95H-350Z','#352a78'),
      path('M-350 82H-89q44-18 86-5t135 1q60-13 90 4H425V95H-350Z','#201c54')),
    ground(50,81,33),
    layer('hero190',
      path('M38 23Q77 10 89 46L77 41Q88 51 91 65L78 59 84 74H54Z','#21c8ce',3),
      path('M43 24Q66 16 84 40L67 33 78 49 62 41Z','#8effea'),
      path('M22 71Q27 61 42 52L39 45 25 55Q20 59 13 51L10 44 28 26 27 12Q38 14 42 21L52 15 51 26Q68 34 72 71Z',a,3),
      path('M36 68Q61 47 53 32Q61 38 69 68Z','#75aed2'),
      line('M17 42 33 28M56 32Q68 45 64 49','#fff',3),
      path('M27 36l9-5q2 9-9 5M15 45h4v4h-4Z',ink),
      path('M23 66H72L79 80H16Z',b,3),
      line('M25 70H64','#fff5b3',3),
      path('M50 65l7 7-7 7-7-7Z','#27d3ca',2),line('M48 71l2-2','#e6fffa')),
    layer('gem190',path('M7 9l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1ZM84 3l4 8 9 1-7 7 2 9-8-5-8 5 2-9-7-7 9-1ZM111 38l3 7 8 1-6 5 1 8-6-4-7 4 1-8-5-5 8-1Z',b,2,'#fffbcd'))
  ];
}

// The coast recedes towards the tower. Lit sails break the blue horizon.
function city({a,b}) {
  return [
    layer('vista190',
      dot(111,34,21,'#fff4a0'),
      path('M-69 18q3-8 13-7 10-15 23 0 8-2 12 7ZM118 24q4-6 10-5 12-14 19 0 8-1 9 5Z','#ffedc7'),
      path('M-350 64V49H-156V31H-94V50H-55V37H-39V25H-25V51H-15V40H14V56H95V45H105V54H123V35H136V42H157V21H185V46H425V67Z','#5363a3'),
      line('M-95 38h2m7 6h1m21-1h1m8 7h1m17-20h1m4 8h1m17 9h1m145-7h1m-4 7h1m13 3h1','#ffde90',3),
      path('M-350 57H425V95H-350Z','#147ca0'),
      line('M84 62h42m-28 5h17m-4 5h16M-68 70h65m-16 6h-28','#90feeb'),
      layer('sail190',
        path('M-34 56l17-23v23Zm21-14 10 14h-10ZM-40 60H0l-6 6h-28Z','#fffaf2'),
        path('M-13 42l10 14h-10Z','#ff9955'))),
    ground(50,85,35),
    layer('hero190',
      path('M2 59l48-20 48 20v8L50 87 2 67Z','#075b83',3),
      path('M2 59l48-20 48 20L50 78Z','#76d78c',2),
      path('M52 25H83V56L52 68Z',a,3),
      path('M48 27L67 8 87 27Z',b,3),
      line('M63 34v7m11-7v7','#19345d',6),
      path('M21 36L50 43 67 37V62L50 71 21 63Z','#ef8954',3),
      path('M21 36L50 43V71L21 63Z','#fff3bf',2),
      path('M15 37L33 19 54 22 72 36 50 46Z',b,3),
      line('M23 35 34 23 48 25','#ffebae',3),
      path('M26 63V51q5-9 10 2v12Zm14-8h6v7h-6Z',ink),
      path('M17 38l34 8-5 8-34-8Z','#fffdd7',2),
      line('M20 42l-2 3m12-1-2 3m12-1-2 3','#ff5357',6),
      path('M81 59Q62 54 80 33Q98 54 81 59Z','#34ce86',3),
      line('M77 48 80 42','#e5ffa9',3),line('M81 56v7',ink,3)),
    glints('M11 11'+flash)
  ];
}

// Searchlight through two layers of pines. The lens enlarges one pawn.
function eye({a,b}) {
  return [
    layer('vista190',
      path('M-350 65H-127L-66 21-42 45-14 16 36 66 132 24 189 65H425V95H-350Z','#a25066'),
      path('M-84 36L-66 21-49 38-64 30-69 34-72 30ZM-28 29L-14 16 2 32-15 24ZM104 36L132 24 151 38 131 32 124 35 121 32Z','#ffbd87'),
      path('M-350 82H-155L-35 53H94L212 85H425V93H-350Z','#592b58'),
      path('M-68 92l27-59 20 47 13-31 17 43Zm156 0 24-51 11 19 17-35 28 67Z','#352047'),
      line('M-35 41V29h12M-35 57v12h12M118 41V29h-12M118 57v12h-12','#ffc577',3),
      line('M-27 49h11m-5-6v12M99 49h11m-5-6v12','#ffe5b0')),
    ground(56,80,35),
    layer('hero190',
      line('M63 57 85 78',ink,18),line('M64 57 85 78','#fb6a51',12),
      line('M68 58 85 74','#ffcf8d',3),line('M65 67 74 58',ink,4),
      dot(43,39,34,ink),dot(43,39,31,a),dot(43,39,25,ink),dot(43,39,22,b),
      path('M24 49Q16 19 51 18Z','#a1fff7'),
      path('M32 53q0-6 5-7l2-4C29 36 36 25 43 25S57 36 47 42l2 4q5 1 5 7Z','#fffcdb',3),
      line('M47 58Q61 53 62 41','#70f8e3'),
      line('M37 43H49',ink),line('M18 29Q24 15 39 12M23 37Q25 26 34 23','#fff5c8',3)),
    glints('M79 11'+flash+'M9 57'+flash)
  ];
}

// Hilltop turrets frame a velvet and gold crown. The punctuation is a
// vector outline so it cannot change font or reverse direction under RTL.
function mate({a,b}) {
  return [
    layer('vista190',
      dot(-17,35,19,'#ffdd9e'),
      path('M-102 87V41l17-22 18 22v26h35V44l11-19 11 19v11H9v20H87V57h17V30l13-21 13 21v15h23V35l17-20 17 20v55Z','#863662'),
      path('M-350 66H-79V48l15-26 15 26v24h29V52l10-17 11 17v14H92V45l9-15 10 15v19h21V37l13-24 13 24v35H425V95H-350Z','#462255'),
      line('M-10 53v6m-54-11v7m165-9v8m44-16v9','#ffe7a4',4),
      line('M-46 18h.1M-32 9h.1M6 10h.1M95 8h.1M138 11h.1','#ffefcc',3),
      path('M-10 23v12l13-7Zm111-5v12l14-7Z','#ffb548')),
    ground(42,80,42),
    layer('hero190',
      path('M17 37H62L51 59l9 11H17l9-11Z',b,3),
      path('M18 66H58L64 79H12Z',a,3),
      path('M10 24l17 10 11-21 11 21 16-10-6 24H17Z',a,3),
      line('M11 23h.1M38 12h.1M64 23h.1',ink,12),
      line('M11 22h.1M38 11h.1M64 22h.1','#ffe481',8),
      path('M15 31l10 7-6 7Zm45 0-10 7 6 7Z','#ffef9a'),
      path('M38 28l7 8-7 8-7-8Z','#ff4a57',2),
      path('M38 30v6h-5Z','#ffd8bf'),
      line('M21 70h30m-28-26h6M28 54h10','#fff3c3',3),
      line('M71 36C71 20 95 22 95 36Q95 42 88 47T82 57',ink,14),
      line('M71 36C71 20 95 22 95 36Q95 42 88 47T82 57','#fff9e6',8),
      dot(82,71,8,ink),dot(82,71,5,'#fff9e6')),
    glints('M6 44'+flash)
  ];
}

function coord({a,b}) {
  return [
    layer('vista190',
      line('M-350 12H425M-350 31H425M-350 50H425M-350 69H425M-41 0V92M-14 0V92M13 0V92M92 0V92M119 0V92M146 0V92','#39a4aa',1),
      path('M-78 40l40-24 28 3-5 19-28 9 18 19-27 23ZM109 66l13-16 25 8 14-27 50 24-39 36H99Z','#3cba9f'),
      line('M-61 31H-19V65H37M69 54H114V27H180','#fff2ab',3),
      path('M-19 14l2 14 10 3-10 2-2 14-3-14-10-2 10-3Z','#fff5d1'),
      dot(-19,31,6,'#ff8951'),dot(114,54,6,'#fffcd2')),
    ground(51,86,29),
    layer('hero190',
      path('M3 58 51 34 99 58V65L51 88 3 65Z','#1e4c8f',3),
      path('M3 58 51 34 99 58 51 81Z',b,3),
      path('M3 58l16-8 16 8-16 8ZM67 58l16-8 16 8-16 8ZM35 73l16-8 16 8-16 8Z','#eefffc'),
      path('M35 58l16-8 16 8-16 8Z',a,2),
      path('M27 8H75Q84 8 84 17V35Q84 44 75 44H60L51 56 42 44H27Q18 44 18 35V17Q18 8 27 8Z',a,3),
      path('M24 38l21-27h10L34 38Zm34-17 9-10h7l-7 10Z','#fff3ab'),
      line('M24 17q0-5 7-5h37','#fffad1',3),
      line('M33 28H46C46 17 33 17 33 28Q33 39 45 33M64 36V18L53 30H68',ink,4)),
    glints('M4 16'+flash+'M90 27'+flash)
  ];
}

function color({a,b}) {
  return [
    layer('vista190',
      path('M-350 72H-190Q-58-21 29 48T230 12H425V79H-350Z','#ef6577'),
      path('M-350 87H-155Q-71 12 27 61T233 27H425V88H-350Z','#ffbc54'),
      path('M-350 74H-147Q-40 25 25 69T230 37H425V95H-350Z','#65ede6'),
      path('M-350 93H-144Q-69 42-5 68T106 79L236 37H425V95Z','#377fbf'),
      line('M-42 56q24-12 35-5m121 19q29-6 42-19','#fffbe0',3),
      dot(-14,19,7,'#78fff7'),dot(119,40,6,'#ffca58'),dot(-36,27,4,'#ffd57c')),
    ground(44,82,40),
    layer('hero190',
      '<g transform="rotate(-12 41 46)">',
      path('M18 14H66Q74 14 74 22V71Q74 79 66 79H18Q10 79 10 71V22Q10 14 18 14Z',a,3),
      path('M42 16H71V46H42ZM13 46H42V76H13Z','#fff8d5'),
      line('M19 21h15m15 0h15M19 51h15M49 51h15','#fff',3),'</g>',
      path('M63 44L86 10C94 1 104 10 96 19L72 51Z',b,3),
      line('M78 30 92 11','#fff9b6',3),
      path('M62 39L79 51 70 62 54 51Z','#fff',3),
      path('M56 50Q46 53 46 61T38 73Q66 80 71 60Z','#ff486d',3),
      path('M50 71q10 1 17-10-2 9-17 10Z','#bf2860'),
      line('M58 53l10 6M51 65Q51 59 56 57','#ffd6ac',3)),
    glints('M12 13'+flash+'M92 63'+flash)
  ];
}

const scenes = {
  echo:[echo,pearl,gold], stars:[stars,pearl,gold], city:[city,pearl,['#ffbc75','#ff6958','#b53554']],
  eye:[eye,gold,['#b8ffff','#39e0d1','#157eb2']], mate:[mate,gold,['#ffe5eb','#e04d82','#602964']],
  coord:[coord,gold,['#b5ffe7','#1bc7bc','#1467ab']], color:[color,['#bfadff','#6d50bf','#403180'],gold]
};
export function arcadeArt(game) {
  if (!Object.prototype.hasOwnProperty.call(scenes, game)) return '';
  // The dialog may be open over the arcade hub. Separate paint ids prevent
  // a detached panel from breaking the colours in the one still on screen.
  const id = 'arc185-' + ++serial;
  const [illustrate,a,b] = scenes[game];
  const paint = (key, colors) => `<linearGradient id="${id}${key}" x2=".3" y2="1">${colors.map((color, i) =>
    `<stop offset="${i / 2}" stop-color="${color}"/>`).join('')}</linearGradient>`;
  const art = illustrate({a:`url(#${id}a)`,b:`url(#${id}b)`}).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" class="arc-art" viewBox="-8 0 116 92" aria-hidden="true" focusable="false" stroke-linecap="round" stroke-linejoin="round"><defs>${paint('a',a)}${paint('b',b)}</defs>${art}</svg>`;
}
