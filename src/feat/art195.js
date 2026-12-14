// Tiny enamel figures, also used as the centrepiece of the coast panorama.
// Give each inline SVG its own paint servers, even in simultaneous dialogs.
let serial = 0;
const scope = () => 'sk195-art-' + ++serial + '-';
const linear = (name, colors, x = 0, y = 1) =>
  `<linearGradient id="${name}" x2="${x}" y2="${y}">${colors.map((c,i) =>
    `<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const glow = (name, color) => `<radialGradient id="${name}"><stop stop-color="${color}"/>
  <stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
const glint = (x,y,size) => `<g transform="translate(${x} ${y}) scale(${size})">
  <path class="sk195-art-spark" fill="#fffdec" d="M0-1Q.08-.1.83 0Q.08.1 0 1Q-.08.1-.83 0Q-.08-.1 0-1Z"/></g>`;
const waves = `<path fill="#2774d7" stroke="#13204a" stroke-width="2" d="M9 81Q19 76 36 79Q61 83 78 78Q90 76 95 83L77 89Q82 94 55 94H29L32 90Q13 90 9 81Z"/>
  <path fill="#36edff" d="M7 81Q21 77 37 81T72 81Q88 77 96 82Q89 82 82 84Q58 89 38 85Q22 80 7 84Z"/>
  <path fill="#9bffff" d="M17 86Q31 83 36 88ZM41 90Q64 91 73 88Q64 94 41 90Z"/>
  <path fill="#fff" d="M10 81Q22 77 34 81H19ZM60 84Q84 77 92 81L81 82Z"/>`;

function lighthouse(p) {
  return `<defs>
    ${linear(p+'stone',['#d0ceff','#fffefa','#ffefd8','#b3aff1','#7267bc'],1,0)}
    ${linear(p+'red',['#ee4451','#ff9955','#ff6745','#e73046','#872555'],1,0)}
    ${glow(p+'lamp','#fff7a8')}
    ${linear(p+'beam',['#ffda77','#fff9be','#ffe574'],1,0)}
  </defs>
  <g class="sk195-art-beam" fill="url(#${p}beam)">
    <path opacity=".48" d="M50 28 6 9 4 40ZM50 28 94 13 96 43Z"/>
    <path opacity=".76" d="M50 28 6 19 5 33ZM50 28 95 19 96 37Z"/>
    <path fill="#fffbd1" d="M50 28 8 25V29ZM50 28 92 26V30Z"/>
  </g>
  <path fill="#39367e" stroke="#140f44" stroke-width="2.4" d="M11 83 14 74 24 70 28 63 42 65 64 66 70 62 80 67 82 74 92 80 87 84Z"/>
  <path fill="#8a8fdc" d="M14 76 24 71 29 64 42 67 25 75 17 81ZM67 67 71 63 79 67 82 74 76 69Z"/>
  <path fill="#f9ac9b" d="M18 74 26 70 29 64 40 66 29 69 26 73ZM67 67 71 63 80 67 72 66Z"/>
  <g stroke="#211547" stroke-width="2.6">
    <path fill="url(#${p}stone)" d="M39 37H61L71 79Q54 85 29 79Z"/>
    <path stroke-width="2" fill="#ffae25" d="M40 20H60V36H40Z"/>
    <path stroke-width="3" d="M50 15V8"/>
    <circle cx="50" cy="7.5" r="3.3" fill="#ffc658" stroke-width="2"/>
    <path fill="url(#${p}red)" d="M35 20Q36 15 50 10Q64 15 65 20Q51 22 35 20Z"/>
  </g>
  <path fill="url(#${p}red)" d="M37.2 50Q51 52.4 62.8 50L65 59.5Q51 63 35 59.5ZM33 69Q51 72.8 67 69L69.4 78Q51 83 30.6 78Z"/>
  <path fill="#342864" d="M39 39H61L62.4 45Q51 49 37.6 45Z" opacity=".32"/>
  <path fill="#fff4d7" d="M40 42 43 43 36 75 33 75ZM39 18Q42 14.5 49 13L44 17Z"/>
  <path fill="#251f54" stroke="#ffe7a9" stroke-width="1.4" d="M44 80V70A6 6 0 0 1 56 70V80ZM47 56V50A3 3 0 0 1 53 50V56Z"/>
  <path fill="#ffcb69" d="M49 54V50H51V54ZM48 73V69A2 2 0 0 1 52 69V73Z"/>
  <path stroke="#241946" stroke-width="2.2" fill="#4e448c" d="M32 35H68L63 41H37Z"/>
  <path stroke="#fff3d9" stroke-width="1.5" d="M34 36H65"/>
  <path fill="none" stroke="#291c4c" stroke-width="2" d="M33 34V30H39M61 30H67V34"/>
  <circle cx="50" cy="28" r="18" fill="url(#${p}lamp)"/>
  <circle cx="50" cy="28" r="6" fill="#fff8aa"/>
  ${glint(50,28,11)}${glint(18,25,5)}
  ${waves}`;
}

function sailboat(p) {
  return `<defs>
    ${linear(p+'sun',['#fffab8','#ffca38','#ff6227','#a33556'],.16,1)}
    ${linear(p+'ocean',['#d1ffff','#39efdf','#07acd0','#1b55b4'],.62,.7)}
    ${linear(p+'paint',['#7ef2fa','#167cba','#273279','#171b4b'],.1,1)}
  </defs>
  <g class="sk195-art-boat">
    <g stroke="#201744" stroke-width="2.4">
      <path fill="#a16745" d="M41 8H45V73H41Z"/>
      <path fill="#ff5254" d="M42 8Q29 3 17 12L25 14 21 20 42 15Z"/>
      <path fill="url(#${p}ocean)" d="M37 20Q25 48 9 63Q25 58 39 62Q35 39 37 20Z"/>
      <path fill="url(#${p}sun)" d="M48 13Q80 30 88 63Q70 56 48 62Q55 36 48 13Z"/>
    </g>
    <path fill="#ffbd6a" d="M23 11Q31 7 40 9Q31 10 26 12Z"/>
    <path fill="#f0fffd" d="M35 28Q28 48 15 60L21 58Q31 46 35 28Z"/>
    <path fill="#1362ad" d="M32 44 37 60Q31 58 23 59Z"/>
    <path fill="#fff1a3" d="M50 16Q76 32 85 60Q76 39 53 25Z"/>
    <path fill="#fffefa" d="M53 23Q56 44 50 60L55 58Q60 39 53 23Z"/>
    <path fill="#c93c37" d="M82 53 86 61Q70 56 53 60Q67 53 82 53Z"/>
    <path fill="#ffe285" d="M57 54Q68 48 81 51L83 55Q69 52 57 56Z"/>
    <path fill="#fff9d2" d="M64 31 67 37 74 38 69 43 70 50 64 46 58 49 59 42 55 37 61 37Z"/>
    <path fill="#fff" d="M64 31 64 41 55 37 61 37ZM64 41 74 38 69 43Z"/>
    <g stroke="#201744" stroke-width="2.6">
      <path fill="#fef2c8" d="M26 70 31 64H56L60 69Z"/>
      <path fill="url(#${p}paint)" d="M9 66Q36 71 90 64L74 84Q53 90 25 83Q15 76 9 66Z"/>
    </g>
    <path fill="#ff9851" d="M11 68Q39 73 87 66L82 72Q40 78 17 74Z"/>
    <path fill="#fff6c7" d="M11 67Q42 72 88 65L86 68Q37 75 13 70Z"/>
    <g fill="#fef4b2"><circle cx="33" cy="78" r="2.3"/><circle cx="46" cy="78.4" r="2.3"/><circle cx="59" cy="78" r="2.3"/></g>
    ${glint(42,8,5)}
  </g>
  ${waves}
  <path fill="#f1ffff" d="M78 84Q83 75 94 73Q87 77 90 78L96 78Q91 85 78 84Z"/>
  <circle cx="92" cy="68" r="2.2" fill="#7dfaff"/>`;
}

function dolphin(p) {
  return `<defs>
    ${linear(p+'back',['#a5ffff','#37dcfb','#1b86f2','#3650c0','#56258b'],.29,.72)}
    ${linear(p+'belly',['#ffffff','#d6ffff','#9faafc'],.1,1)}
    ${linear(p+'fin',['#32bafe','#397ce0','#353394'],.56,.75)}
  </defs>
  <path fill="#459ff7" d="M10 81Q35 75 72 81Q90 82 87 86Q74 90 29 90Q11 90 10 81Z"/>
  <path stroke="#b3fffc" stroke-width="2" fill="none" d="M67 86Q40 88 28 85M54 92Q17 95 5 84M77 92Q95 89 96 83"/>
  <path fill="#8bf9ff" d="M27 83Q53 67 66 77Q50 76 42 83ZM22 84Q30 73 46 68Q38 73 34 83Z"/>
  <g class="sk195-art-dive">
    <g fill="url(#${p}fin)" stroke="#162054" stroke-width="2.6">
      <path d="M31 25Q38 16 26 11Q44 5 55 20L43 30Z"/>
      <path d="M57 48Q67 62 78 59Q74 48 64 44Z"/>
    </g>
    <path fill="url(#${p}back)" stroke="#141d53" stroke-width="2.8" d="M22 64C15 38 30 15 56 16Q82 16 85 36Q95 39 95 43Q96 48 80 50Q71 55 57 50Q40 45 29 66Q35 69 35 78Q22 78 18 71Q11 73 5 67Q12 58 22 64Z"/>
    <path fill="url(#${p}belly)" d="M26 67C32 41 50 36 65 40Q71 42 77 45Q82 47 94 43Q94 47 80 48.5Q71 54 57 49Q41 43 26 67Z"/>
    <path fill="#c0ffff" d="M23 56Q19 28 47 19Q27 28 23 56ZM37 17 31 11Q42 10 48 16Z"/>
    <path fill="#fff" opacity=".82" d="M40 27Q57 12 76 25Q63 20 49 26Z"/>
    <path fill="#6772cc" d="M19 68Q26 65 33 75Q24 74 19 68Z"/>
    <path fill="#66eeff" d="M8 67Q11 63 19 65L14 66Z"/>
    <path fill="url(#${p}fin)" stroke="#151e53" stroke-width="2.3" d="M56 40Q45 45 46 61Q59 58 64 46"/>
    <path fill="#70dcff" d="M56 42Q51 45 48 57Q52 49 59 45Z"/>
    <ellipse cx="71" cy="35.5" rx="5.3" ry="6.1" fill="#ddfcff"/>
    <ellipse cx="72" cy="35" rx="4.35" ry="5.2" fill="#131344"/>
    <circle cx="73.4" cy="33.4" r="1.9" fill="white"/>
    <path fill="none" stroke="#22194e" stroke-width="1.9" d="M69 27Q73 25 76 29M73 43Q81 50 93.5 43"/>
    <ellipse cx="68" cy="42.6" rx="3.8" ry="1.9" fill="#ff9dab"/>
    ${glint(46,24,5.4)}
  </g>
  <path fill="#77efff" d="M7 40Q3 49 16 54Q15 46 7 40ZM60 69Q74 59 74 66Q74 70 60 69Z"/>
  <circle fill="#a5f4ff" cx="14" cy="33" r="3"/>
  ${glint(56,74,5)}${glint(86,21,6)}`;
}

function pegasus(p) {
  return `<defs>
    ${linear(p+'pearl',['#fffefa','#fff6ff','#dfdaff','#9797f4'],.3,.81)}
    ${linear(p+'mane',['#9deeff','#b380ff','#ec63cf','#7933aa'],.18,.92)}
    ${linear(p+'wing',['#fffecb','#fffefb','#f3eeff','#baaaff','#9584ef'],.56,.8)}
    ${linear(p+'gold',['#ffe19b','#ffb34f','#cc5037'],.48,.95)}
  </defs>
  <g fill="none">
    <g stroke="#2a1857" stroke-width="2.5">
      <path fill="url(#${p}mane)" d="M64 57C78 43 88 62 96 43Q101 57 89 63L95 64Q86 73 69 64Z"/>
      <path fill="#aca2ed" d="M44 67 19 68 11 80Q9 87 18 84L24 76 45 77ZM54 69 57 87 48 92Q44 98 56 96L66 88 67 68Z"/>
      <path fill="url(#${p}pearl)" d="M22 26Q26 19 38 19L42 8Q50 16 47 26Q57 33 55 51L64 52Q78 53 74 68L85 77Q88 82 82 91Q77 95 76 89L76 82 61 77 54 74 40 72 28 83 10 65Q6 57 15 59L29 70 32 64Q27 57 34 44Q29 42 24 48L17 55Q11 60 5 50Q2 45 12 36Z"/>
      <path fill="url(#${p}mane)" d="M44 23Q51 18 60 29Q64 34 72 32L66 38Q76 44 64 51Q55 55 48 49Q54 47 51 41Q47 39 44 23Z"/>
      <path fill="url(#${p}mane)" d="M39 19Q24 11 17 22Q14 27 7 26Q19 38 31 25L31 30Q40 29 39 19Z"/>
    </g>
    <path fill="#ffb8d3" d="M41 20 42 13Q46 16 44 22ZM8 44Q18 42 17 53Q12 58 7 50Z"/>
    <path fill="#fff" d="M9 48 20 35 15 44ZM39 48Q32 55 36 65L39 60Z"/>
    <path fill="#c2feff" d="M15 26Q19 17 31 19L24 21ZM72 55Q90 55 94 50Q90 59 72 55Z"/>
    <path fill="#acaaf0" d="M72 63Q68 72 60 74L77 81 83 77Q71 70 72 63ZM12 63 29 76 38 66 28 81Z"/>
    <path fill="#513395" d="M14 77 19 81 17 84Q8 86 14 77ZM49 93 55 90 57 95Q45 97 49 93Z"/>
    <path fill="url(#${p}gold)" stroke="#45205d" stroke-width="1.7" d="M17 60 13 68Q4 62 11 59ZM77 86 84 87Q79 97 76 90Z"/>
    <path fill="url(#${p}gold)" stroke="#693464" stroke-width="1.3" d="M30 57Q46 56 49 41L51 48Q50 60 31 62Z"/>
    <circle cx="35" cy="60" r="3.8" fill="#8b5aff" stroke="#ffc558" stroke-width="1.8"/>
    <ellipse cx="25.7" cy="34.6" rx="4.35" ry="5.35" fill="#231345"/>
    <circle cx="24.5" cy="33" r="1.85" fill="#fff"/>
    <ellipse cx="31" cy="41" rx="3" ry="1.9" fill="#ffb2c6"/>
    <path fill="none" stroke="#3e2059" stroke-width="1.9" d="M9 47 10 46M15 52Q19 52 20 48"/>
  </g>
  <g class="sk195-art-wing">
    <path fill="url(#${p}wing)" stroke="#2c1759" stroke-width="2.5" d="M47 56C43 46 53 36 63 33Q84 23 89 7Q95 18 87 30L94 26Q96 37 84 43L90 43Q81 55 68 56L73 59Q56 66 47 56Z"/>
    <path fill="#ac9bf0" d="M59 44Q75 42 88 28Q81 42 59 44ZM57 49Q68 54 84 42Q74 54 57 49Z"/>
    <path fill="#fff" d="M49 52Q47 41 69 32L80 25Q74 34 62 38Q52 42 49 52Z"/>
    <path fill="#ffda76" d="M53 51Q68 54 84 45Q75 55 65 54L69 58Q57 62 53 51Z"/>
    ${glint(77,30,6.5)}
  </g>
  ${glint(12,14,6)}${glint(93,72,4)}`;
}

const figures = [lighthouse, sailboat, dolphin, pegasus];
export function crest195(i) {
  return `<g fill="none" stroke="none" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">${(figures[i] || lighthouse)(scope())}</g>`;
}

// The light in the sky and its reflection in the Mediterranean change together.
// The decorative star tracks also use real knight jumps on a 12-unit grid.
const heavens = [
  ['#402476','#fe8767','#ffce75','#8c487b','180,56 204,44 216,20 240,8 264,20 288,8 312,20 324,44 312,68'],
  ['#103c70','#46d8cc','#ffdf7d','#156b9c','172,55 184,31 208,19 232,31 256,19 280,7 304,19 328,31 316,55 328,79'],
  ['#19328d','#5feeff','#81c6ff','#206fbe','170,42 194,30 218,42 230,18 254,30 278,18 302,6 314,30 326,54 314,78'],
  ['#59288b','#ff8ecb','#fdb6ff','#6741ab','181,35 205,47 217,23 241,11 265,23 289,11 313,23 325,47 313,71 325,95']
];
const coast = `<path fill="#101947" d="M0 72 32 82 50 82 88 91 96 87 102 87 113 91 139 93 149 96 174 95 199 100 217 100V103H0ZM340 91 314 96 297 102H340Z"/>
  <g fill="#0e1741">
    <path d="M115 99V86H122V99H127V82H134V99H137V89H145V99H158V93H164V99H183V91H193V99Z"/>
    <path d="M178 98 174 78 186 98H181L178 89 180 98ZM150 97 147 84 156 97Z"/>
    <path fill="none" stroke="#101942" stroke-width="1.5" d="M157 80H201L175 77 158 79ZM159 79 176 68 198 79M176 68 174 80 169 98M139 85H168L148 83 139 85ZM145 85 143 97"/>
    <path stroke="#12163f" stroke-width=".65" d="M197 80V91M195 80V91M164 85V91"/>
    <path d="M193 90H199V92H193ZM160 91H166V93H160ZM155 78H164V82H155Z"/>
    <path d="M312 99V94H317V88H323V93H326V89H332V83H336V85H340V99Z"/>
  </g>
  <path fill="none" stroke="#ffc48a" stroke-width="1.5" d="M117 88h2m9-2h3m7 6h4m18 4h2m12-18h2m-4 20h3m12-5h4m3 6h4m-64-1h6m8 1h3m169-8h1m7 2h2m3-6h2m-22 8h3"/>
  <path stroke="#ffd9cd" stroke-opacity=".46" d="M65 101H226M296 101H340"/>
  <path stroke="#ffcb9e" stroke-width="2" stroke-opacity=".4" d="M174 103v3m0 2v2m16-7v1m0 2v2m-59-5v3m189-3v2m15-2v5"/>`;

function stars(i,line) {
  const dust = Array.from({length:39},(_,k)=>{
    const x = (57*k+41*i+3*k*k+127)%332+4, y = (16*k+19*i+k*k)%74+3;
    return `M${x} ${y}h.1`;
  }).join('');
  const markers = line.split(' ').map((s,n)=>{
    const [x,y]=s.split(',');
    return `<circle cx="${x}" cy="${y}" r="2.8" opacity=".3"/>` +
      (n%3===1 ? glint(x,y,5.3) : `<circle cx="${x}" cy="${y}" r="1.28"/>`);
  }).join('');
  return `<path d="${dust}" opacity=".66" stroke="#c5e3ff" stroke-width="1.25" stroke-linecap="round"/>
    <g fill="none" stroke="#ceeeff" stroke-linecap="round">
      <polyline points="${line}" stroke-width="2.5" opacity=".14"/>
      <polyline points="${line}" stroke-width=".65" opacity=".61"/>
      <polyline points="${line}" class="sk195-art-thread" pathLength="100" stroke="#fffadc" stroke-width="1.5" opacity="0"/>
    </g>
    <g fill="#f5feff">${markers}</g>`;
}

export function panorama195(i) {
  if (!Number.isInteger(i) || i<0 || i>3) i=0;
  const p=scope(), [sky,dawn,shine,sea,line]=heavens[i];
  const height = [12,11,14,-1][i];
  return `<svg class="sk195-art-scene" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 135" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <defs>
      ${linear(p+'sky',['#080e39',sky,sky,dawn])}
      ${linear(p+'water',[sea,'#173475','#0b143c'])}
      ${glow(p+'light',shine)}
      <linearGradient id="${p}shade" x2="1" y2="0">
        <stop stop-color="#091337"/><stop offset=".34" stop-color="#091337" stop-opacity=".94"/>
        <stop offset=".62" stop-color="#0c1135" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <path fill="url(#${p}sky)" d="M0 0H340V103H0Z"/>
    <path fill="${dawn}" opacity=".16" d="M0 63Q126 76 236 17Q247 9 231 0H340V14Q251 0 183 55T0 87Z"/>
    <ellipse fill="url(#${p}light)" cx="260" cy="97" rx="123" ry="50"/>
    <ellipse fill="url(#${p}light)" cx="262" cy="60" rx="84" ry="68" opacity=".63"/>
    <path fill="#fffdde" opacity=".38" d="M111 75 156 70H184ZM179 86 202 79 236 81ZM284 90 318 83 340 82V84ZM325 74 340 65V69Z"/>
    <path fill="url(#${p}water)" d="M0 101H340V135H0Z"/>
    <ellipse fill="url(#${p}light)" cx="265" cy="103" rx="89" ry="28" opacity=".92"/>
    ${coast}
    <path fill="${shine}" opacity=".8" d="M214 104H314L255 107ZM226 111 276 108 302 110ZM239 116 286 114 257 119ZM256 121 273 122 260 125Z"/>
    <path fill="#101746" opacity=".56" d="M135 113 181 111 215 115ZM141 125 227 116 245 119ZM215 133 258 126 275 131ZM279 122 340 110V113ZM301 126 340 122V132Z"/>
    <path fill="none" stroke="#dffffe" opacity=".85" stroke-linecap="round" d="M202 106h19m-41 3h15m4 10h13m6-6h22m-17 13h9m-17 3h5m90-18h12m-34-5h11m14 16h8m-37-5h8m2 12h15"/>
    ${stars(i,line)}
    ${glint(197,106,3.8)}${glint(309,113,4.7)}${glint(269,118,3.8)}
    <path fill="url(#${p}shade)" d="M0 0H340V135H0Z"/>
    <g transform="translate(213 ${height}) scale(1.02)">${crest195(i)}</g>
  </svg>`;
}
