// One set of vector originals serves every board, picker and captured-piece tray.
// The 46-unit workshop grid has its origin in the middle of the base.
const ns = 'http://www.w3.org/2000/svg';
const colours = ['w', 'b'];
const kinds = ['p', 'r', 'n', 'b', 'q', 'k'];
const labels = {en:'Enamel', ru:'Эмаль', he:'אמייל', fr:'Émail'};
const gold = 'url(#en189-gold)';
function gradient(id, stops) {
  return `<linearGradient id="en189-${id}" gradientUnits="userSpaceOnUse" x1="-14" x2="14" y1="-30" y2="-30">` +
    stops.map((colour,i)=>`<stop offset="${i/(stops.length-1)}" stop-color="${colour}"/>`).join('') + '</linearGradient>';
}
function lighting() {
  return gradient('w',['#db805c','#fff1c1','#fffef7','#fff5d1','#f7d28e','#e48b58']) +
    gradient('b',['#5e508f','#8973cf','#44327a','#302060','#191637','#433583']) +
    gradient('gold',['#ce6528','#ffed96','#ffdb66','#ffb034','#ae4924']);
}
function figure(side, kind) {
  const dark = side === 'b';
  const ink = dark ? '#100927' : '#48203b', trim = dark ? '#3b2659' : '#995344';
  const body = `url(#en189-${side})`;
  const path = (d, fill = body, stroke = ink, width = 1.55) =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  const line = (d, colour, w = 1.15) => path(d,'none',colour,w);
  const dot = (x, y, r, fill, stroke = ink, w = 1.4) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
  const gem = (x, y) => dot(x,y,2.6,'#25e4ee',ink,1.1) + dot(x-.55,y-.8,.75,'#ffffff','none');
  // Ivory keyline on the shadow side keeps the violet men distinct on dark squares.
  const form = d => (dark ? line(d,'#ffe7a9',3.25) : '') + path(d);
  const band = (x,y,h,fill=gold) => {
    const bottom = y+h, mid = y+h/2;
    return path(`M-${x} ${y} Q0 ${y-1} ${x} ${y} Q${x+2} ${mid} ${x} ${bottom} Q0 ${bottom+1} -${x} ${bottom} Q-${x+2} ${mid} -${x} ${y}Z`,fill,ink,1.3)
      + line(`M-${x*.82} ${y+.8} l${x*.4} -.3`,'#fffade',.88);
  };
  let drawing = '';
  if (kind === 'p') {
    drawing = form('M-10 -6 C-10 -12 -5 -11 -5 -22 H5 C5 -11 10 -12 10 -6 Z')
      + (dark ? dot(0,-26,9.4,'#ffe7a9','#ffe7a9',1.1) : '')
      + dot(0,-26,8.65,body) + line('M-6 -27 Q-5 -30 -2 -31.5','#fffde5',1.55)
      + band(7,-18.4,3.2);
  } else if (kind === 'n') {
    drawing = form('M-12 -7 C-12 -14 -6 -17 -5 -22 L-10 -18 Q-14 -17 -16 -19 Q-18 -22 -16 -24 L-10 -32 Q-9 -33 -7 -34 L-8 -39 Q-4 -38 -1 -35 C13 -35 16 -22 14 -9 L12 -6 Z')
      + path('M-.2 -34.1 C8 -29 10 -21 7 -8 L13.5 -8.4 C15 -27 9 -34 -.2 -34.1 Z',gold,trim,1)
      + line('M3 -31 C9 -26 9 -18 8.7 -14','#fcf4b7',1.25)
      + line('M9 -23 L13 -25 M10 -19 L13.8 -21 M10 -15 L14 -17','#a55832',1.2)
      + line('M-8 -30 Q-5 -33 -2 -32','#fff4d2',1.6)
      + dot(-6.7,-28.3,1.6,dark?'#fff4cd':ink,'none')
      + dot(-7,-28.8,.57,dark?ink:'#fff','none') + dot(-13.8,-22.2,.9,ink,'none')
      + line('M-4.7 -22 Q-2.2 -24 -1.8 -26',trim,1.35)
      + line('M-9 -12 C-4 -11 3 -13 6 -18','#b95e22',3.3)
      + line('M-9 -13 C-4 -12 3 -14 6 -19','#ffdc55',2) + gem(-1,-13.8);
  } else {
    drawing = form('M-12 -6 C-7 -9 -6 -19 -7 -23 H7 C6 -19 7 -9 12 -6 Z');
    if (kind === 'k') {
      // Keep the round finial of the club's original chess set.
      drawing += path('M-2.6 -30 V-38 H2.6 V-30 Z',gold) + dot(0,-39.6,4.3,gold)
        + dot(-1.2,-40.8,1.15,'#fff6c0','none')
        + form('M-9 -20 C-12 -24 -17 -31 -10 -34 Q-5 -36 0 -31 Q5 -36 10 -34 C17 -31 12 -24 9 -20 Z')
        + line('M0 -30 V-22 M-9 -30 Q-6 -31 -5 -25 M9 -30 Q6 -31 5 -25',trim,1.55)
        + line('M-11 -29 Q-10 -33 -6 -32','#fff4d2',1.4) + gem(0,-25);
    } else if (kind === 'q') {
      drawing += form('M-9 -20 L-14 -34 -7 -30 -7 -38 -2 -31 0 -40 3 -31 7 -38 8 -30 14 -34 9 -20 Z');
      for (const [x,y] of [[-14,-34],[-7,-38],[0,-40],[7,-38],[14,-34]])
        drawing += dot(x,y,x ? 2.15 : 2.65,gold,ink,1.3);
      drawing += band(9.4,-26.1,3.8) + gem(0,-24);
    } else if (kind === 'b') {
      // A diagonal mitre cut remains legible even on a 32 px square.
      drawing += dot(0,-39.6,2.95,gold)
        + form('M-7 -20 Q-14 -27 0 -38 Q14 -27 7 -20 Z')
        + line('M4.6 -33 L-.8 -26',dark?'#ffda7b':ink,2.85)
        + line('M-6 -27 Q-5 -30 -2 -32','#fff7c3',1.2)
        + path('M-14 -10 Q-7 -11 0 -15 Q8 -11 14 -10 L15 -7 H-15 Z',body,ink,1.2);
    } else {
      drawing += form('M-9 -21 L-14 -27 V-37 H-8 V-32 H-3 V-37 H3 V-32 H8 V-37 H14 V-27 L9 -21 Z')
        + line('M-13 -28 H13',trim,1.25) + line('M-11 -34 V-30','#fff6c7',1.5);
    }
    drawing += band(9,-21.6,3.4) + line('M-5.2 -16 Q-5.6 -12.5 -7 -10','#fff6ca',1.3);
  }
  const w = kind === 'p' ? 11 : 14;
  if (dark) drawing += line(`M-${w-1} -8 L-${w+1} -4 V-1 Q0 1 ${w+1} -1 V-4 L${w-1} -8`,'#ffe7a9',2.9);
  drawing += band(w-2,-9,3) + band(w,-5.5,5,body);
  return `<g stroke-linecap="round" stroke-linejoin="round">${drawing}</g>`;
}

let pairs;
function mount() {
  // Keep live <use> references in place, including diagrams and promotion choices.
  // Toggling a wrapper protects the new set from late 3D-image load callbacks.
  const entries = colours.flatMap(c => kinds.map(k => [document.getElementById('pc-'+c+k),c,k]));
  if (entries.some(([symbol]) => !symbol)) return;
  const defs = document.createElementNS(ns,'defs');
  defs.innerHTML = lighting();
  entries[0][0].parentNode.append(defs);
  pairs = entries.map(([symbol,c,k]) => {
    const base = document.createElementNS(ns,'g');
    const enamel = document.createElementNS(ns,'g');
    enamel.setAttribute('class','ps-enamel');
    enamel.setAttribute('transform','translate(500 4) scale(20)');
    enamel.style.display = 'none';
    enamel.innerHTML = figure(c,k);
    base.append(...symbol.childNodes);
    symbol.append(base,enamel);
    return {base,enamel};
  });
}

export const enamel189 = {
  label(lang) { return labels[lang] || labels.en; },
  apply(set) {
    const on = set === 'enamel';
    if (on && !pairs) mount();
    for (const {base,enamel} of pairs || []) {
      base.style.display = on ? 'none' : '';
      enamel.style.display = on ? 'inline' : 'none';
    }
  },
  preview() {
    // Preview is independent of the selected live set.
    if (!pairs) mount();
    return [['w','n'],['b','q']].map(([c,k]) =>
      `<svg class="pc-svg mini" aria-hidden="true" focusable="false" viewBox="-23 -45 46 46">${figure(c,k)}</svg>`
    ).join('');
  }
};
