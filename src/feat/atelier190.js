// Shared lacquer, stone and metal. Object-relative gradients keep the light
// on the same side of the piece, even on the small pawn and the crown beads.
const paint = name => `url(#en189-${name})`;
const metal = paint('gold'), bead = paint('bead'), brass = '#64361c';

export function lighting() {
  const gradient = (name, palette, round = false) => {
    const type = round ? 'radialGradient' : 'linearGradient';
    // A small key light above the left shoulder. A nearly vertical
    // reflection band on the metal edge stays legible on a 36 px tile.
    const light = round ? 'cx=".36" cy=".29" r=".8" fx=".25" fy=".16"'
      : name === 'gold' ? 'x2="1" y2=".025"' : 'x2=".97" y2=".19"';
    const stops = palette.split(' ').map(s => {
      const [at, rgb] = s.split(':');
      return `<stop offset="${at}%" stop-color="#${rgb}"/>`;
    }).join('');
    return `<${type} id="en189-${name}" ${light}>${stops}</${type}>`;
  };
  return [
    // Broad ivory and midnight centres keep the two armies distinct.
    // At the far edge, warm reflected light gives way to a blue rim.
    gradient('w', '0:b17458 8:ffe297 19:fff2cd 25:ffffff 40:fffefc 58:fff3da 75:e9c297 85:c08463 94:ffdc95 100:dbfbff'),
    gradient('b', '0:06182c 9:163559 22:366994 28:679ab8 37:224769 54:0e2346 75:070e23 85:1a1d3b 95:376481 100:75cfdb'),
    gradient('w-ball', '0:ffffff 27:fffefd 56:fff0d6 75:eaba8e 86:c17b55 95:ffde96 100:ddfbff', true),
    gradient('b-ball', '0:c8edf7 13:82b5d5 26:3a6792 45:1b3763 71:08162f 84:090e25 95:2a3d65 100:65b3c6', true),
    gradient('gold', '0:7b3012 10:d98218 20:ffce4b 26:fff8bd 30:fffef2 37:ffe67b 52:fdb632 65:ce6714 74:914017 86:ffbe35 94:ffea89 100:d28228'),
    gradient('bead', '0:fffffe 14:fffbd4 39:ffdc62 64:ee9018 82:a74509 96:f7a52a 100:ffe273', true),
    gradient('teal', '0:effffc 23:89ffef 47:03c3bf 70:006081 88:012f50 100:4bbab6', true),
  ].join('');
}

// Coordinates relative to the axis of the turned foot. The live board
// supplies the contact shadow separately so it can move during a jump.
// Emit the solid faces for an optional specular-light clip in the same
// pass as the symbol. Exclude the outer ink line and the pale night halo.
export function figure(side, kind, faces) {
  const night = side === 'b';
  const body = paint(side), round = paint(side + '-ball');
  const ink = night ? '#040d22' : '#45283a';
  const shade = night ? '#07142c' : '#ad6640';
  const edge = night ? '#91ddfa' : '#fff8d5';
  const gloss = night ? '#c9efff' : '#fff';
  const halo = '#ffe5a1';
  const path = (d,fill,stroke,w) =>
    `<path d="${d}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${w}"` : ''}/>`;
  const line = (d,stroke,w = 1) => path(d,'none',stroke,w);
  const disc = (x,y,r,fill,stroke = ink,w = 1.3) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
  // A second, light contour separates obsidian from dark squares. It goes
  // behind each silhouette, never through the facets on the piece itself.
  const solid = (d, fill, stroke, w) => {
    faces?.push(`<path d="${d}"/>`);
    return path(d, fill, stroke, w);
  };
  const form = (d,fill = body) => (night ? line(d,halo,3.45) : '') + solid(d,fill,ink,1.68);
  const pearl = (x,y,r,fill = bead) => {
    faces?.push(`<circle cx="${x}" cy="${y}" r="${r}"/>`);
    return (night ? disc(x,y,r,halo,halo,3) : '') + disc(x,y,r,fill,ink,1.45);
  };
  const gem = (x,y) =>
    disc(x,y,3.25,bead,brass,1) + disc(x,y,2.27,paint('teal'),'#12425a',.72)
    + disc(x-.68,y-.86,.62,'#fff','none',0);

  const collar = width => {
    const a = width;
    return solid(`M-${a} -21.7 Q0 -20.55 ${a} -21.7 Q${a+2} -20 ${a} -18.1 Q0 -16.5 -${a} -18.1 Q-${a+2} -20 -${a} -21.7Z`,metal,ink,1.15)
      + line(`M-${a-1} -20.6 Q-4 -20 -1 -20.2`,'#fffcd3',.95);
  };

  function plinth(a) {
    const b = a - 2;
    // The gold lip echoes the upper-left reflection on the rounded shoulder.
    return form(`M-${b} -8.6 Q0 -7.2 ${b} -8.6 C${b+1.8} -8.6 ${a+1} -5.9 ${a} -4 L${a+.6} -2.5 Q${a+.9} -1.3 ${a-1} -1.2 Q0 -.56 -${a-1} -1.2 Q-${a+.9} -1.3 -${a+.6} -2.5 L-${a} -4 C-${a+1} -5.9 -${b+1.8} -8.6 -${b} -8.6Z`)
      + path(`M-${a} -4.37 Q0 -3.2 ${a} -4.37 L${a+.3} -2.2 Q0 -.86 -${a+.3} -2.2Z`,metal,ink,.9)
      + path(`M-${b} -7.43 Q-4 -6.45 3 -6.85 Q-8 -5.15 -${b+.4} -5.7Z`,gloss)
      + path(`M${b-5} -6.98 L${b} -7.56 Q${a-.42} -7.17 ${a-.38} -5.27 L${b-3} -5.04Z`,edge)
      + line(`M-${b} -3.36 Q-6 -2.93 -1.3 -2.97`,'#fff9c5',.85);
  }

  // Shoulder flare, shadow from the collar, and a tapered reflection.
  function stem() {
    return form('M-12.35 -8 C-7.7 -10.7 -6.6 -17 -7.65 -22 H7.65 C6.6 -17 7.7 -10.7 12.35 -8 Q0 -6.5 -12.35 -8Z')
      + path('M-6.65 -18 H6.7 L7 -13.2 Q1 -16.3 -6.6 -15.3Z',shade)
      + path('M-4.65 -15.3 Q-4.9 -12.5 -7.45 -9.55 L-4.2 -9.4 Q-2.95 -11.2 -2.9 -15.35Z',gloss)
      + line('M6.5 -14.9 Q7 -11.6 9.4 -9.5',edge,.95);
  }

  function pawn() {
    return form('M-9.45 -7.8 C-8.9 -11.3 -4.8 -12 -5.55 -19 H5.55 C4.8 -12 8.9 -11.3 9.45 -7.8Z')
      + path('M-4.8 -16.25 H4.6 L4.95 -12.4 Q1 -14.4 -4.8 -14.25Z',shade)
      + line('M-3.15 -13.4 Q-3.5 -11.15 -5.75 -9.4',gloss,1.4)
      + pearl(0,-26.05,8.65,round)
      + path('M-6.6 -27.4 Q-5.5 -32.9 -.7 -32.45 Q-4.25 -30.95 -5 -27.2Z',gloss)
      + line('M6.55 -24.5 Q6.1 -22.25 3.5 -20.4',edge,.83)
      + solid('M-6.5 -19 Q0 -17.8 6.5 -19 Q9 -17.4 6.5 -15.78 Q0 -14.7 -6.5 -15.78 Q-9 -17.4 -6.5 -19Z',metal,ink,1.22);
  }

  function rook() {
    return form('M-12.7 -8.2 Q-9.25 -13 -9.45 -24 H9.45 Q9.25 -13 12.7 -8.2Z')
      + path('M-9 -18.9 H9 L9.05 -14.7 Q5 -16.8 -9 -16.3Z',shade)
      + line('M-6 -15.64 L-7.5 -9.8',gloss,1.45)
      + path('M-1.7 -9.1 V-13.35 Q0 -17 1.7 -13.35 V-9.1Z',night ? '#668fb3' : '#774536')
      + form('M-10.55 -20.7 L-14.45 -25.9 V-37.1 H-8 V-31.7 H-3.15 V-37.1 H3.15 V-31.7 H8 V-37.1 H14.45 V-25.9 L10.55 -20.7Z')
      + path('M-13.2 -25.65 Q0 -24.25 13.2 -25.65 L10.12 -21.6 Q0 -20.6 -10.12 -21.6Z',shade)
      + line('M-12.8 -27.35 Q0 -26.1 12.8 -27.35',edge,1.08)
      + line('M-12.45 -31 V-35.35 H-9.48 M-1.3 -32.9 V-35.32 H1.62 M9.52 -35.32 H12.5',gloss,1.1)
      + collar(10.65);
  }

  function bishop() {
    return stem()
      + pearl(0,-39.72,2.87)
      // Carve the diagonal notch into the outside profile.
      + form('M-7 -20 C-13.05 -27 -5.2 -33.8 0 -38 Q2.17 -36.25 4 -34 L-1.63 -26.94 Q-2.5 -25.3 -.55 -25.5 L6.06 -31.45 Q11.63 -24.9 6.65 -20Z',round)
      + line('M-6.65 -26.4 Q-5.68 -30.8 -1.2 -34.3',gloss,1.4)
      + line('M-.65 -25.2 L6.05 -31.56',night ? '#ffc95c' : '#9f561f',1.2)
      + line('M6.9 -27.7 Q7.7 -25.8 5.67 -22.78',edge,.9)
      + collar(8.92);
  }

  function knight() {
    // A single horse profile so a gap beneath the jaw survives downscaling.
    return form('M-12.85 -7 C-12.3 -13.6 -4.3 -15 -3.8 -22.05 L-10.95 -18.3 Q-15.6 -16.7 -17.4 -20.53 Q-18.25 -22.55 -16.13 -25.05 L-10.1 -33 Q-8.8 -34.5 -7.25 -34.6 L-8.37 -40.28 Q-4.7 -39.7 -1.62 -36.1 Q9.4 -36.9 14.17 -24 Q16.26 -16.25 14.13 -7Z')
      + path('M-2.32 -35.27 Q11.45 -26.8 6.87 -8.45 L13.75 -8.65 Q15 -16.5 12.92 -24.16 Q8.73 -35.93 -2.32 -35.27Z',metal,brass,1.05)
      + path('M1.95 -32.75 Q6.18 -31 9.42 -26.89 L6.42 -28.35 Q10.45 -25 11.52 -20.6 L8.71 -22.62 Q10.23 -19.73 10.18 -15.66 Q9.39 -24.95 1.95 -32.75Z','#fff4a8')
      + path('M-3.53 -32.67 Q2.95 -32.26 5.68 -25.76 Q5.43 -15.96 -6.9 -10.28 Q-2.82 -14.55 -1.3 -21.09 Q-5.42 -21.69 -6.19 -24.86Z',round)
      + path('M-6.22 -37.86 L-2.65 -34.84 L-5.42 -34.74Z',shade)
      + path('M-14.52 -23.83 L-9.13 -31.9 Q-6.4 -34.86 -.88 -33.48 Q-6.1 -33.1 -8.39 -30.3Z',gloss)
      + path('M-9 -28.48 Q-7.63 -30.68 -4.26 -29.95 Q-5.95 -26.6 -9 -28.48Z',night ? '#ffdb72' : ink)
      + disc(-7.02,-29.04,.56,night ? ink : '#fff','none',0)
      + disc(-14.23,-21.8,1.04,ink,night ? edge : '#ffdc99',.52)
      + line('M-7.15 -23.09 Q-3.19 -22.04 -.78 -25.96',shade,1.42)
      + line('M-9.8 -12.16 Q1.2 -10.38 7.77 -19.26',brass,3.68)
      + line('M-9.8 -12.66 Q1.2 -10.8 7.77 -19.75',metal,2.16)
      + gem(-1.2,-13.83);
  }

  function king() {
    // Rounded finial and a raised central arch on the club's closed crown.
    return stem() + pearl(0,-39.42,4.02)
      + form('M-10.65 -20.1 C-13.45 -25.28 -18.43 -31.18 -12.1 -34.5 Q-6.6 -37.2 0 -31.56 Q6.6 -37.2 12.1 -34.5 C18.43 -31.18 13.45 -25.28 10.65 -20.1Z')
      + solid('M-5.75 -21.43 Q-10.28 -28.35 -7.46 -30.58 Q-4.46 -32.83 0 -34.53 Q4.46 -32.83 7.46 -30.58 Q10.28 -28.35 5.75 -21.43Z',round,shade,1.04)
      + path('M-1.25 -34 Q-3.51 -29.6 -2 -23 H2 Q3.51 -29.6 1.25 -34Z',metal,brass,.92)
      + line('M-12.22 -29.4 Q-12.73 -33.52 -7.59 -33.04',gloss,1.56)
      + line('M12.07 -31.56 Q13.6 -29 10 -24',edge,.98)
      + collar(10.95) + gem(0,-25.28);
  }

  function queen() {
    let crown = stem()
      + form('M-10.35 -20.35 L-15.06 -34.5 Q-11.65 -30.18 -7.93 -28.55 L-7.72 -38.05 L-3.45 -29.85 L0 -40.86 L3.45 -29.85 L7.72 -38.05 L7.93 -28.55 Q11.65 -30.18 15.06 -34.5 L10.35 -20.35Z')
      + path('M-11.54 -29.76 L-6.24 -23.25 L-9.5 -22.82Z M-6.69 -32 L-3.31 -23.44 L-5.88 -23.44Z',gloss)
      + path('M11.54 -29.76 L6.24 -23.25 L9.5 -22.82Z M6.69 -32 L3.31 -23.44 L5.88 -23.44Z',shade)
      + path('M0 -36.03 L3.16 -25.2 H-3.16Z',metal)
      + collar(10.33) + gem(0,-24.19);
    for (const [x,y] of [[-15,-34.25],[-7.68,-38],[0,-40.45],[7.68,-38],[15,-34.25]]) {
      crown += pearl(x,y,x ? 2.23 : 2.81);
    }
    return crown;
  }

  const head = {p:pawn,r:rook,n:knight,b:bishop,q:queen,k:king}[kind];
  const width = {p:11.5,r:14.55,n:14.55,b:13.2,q:14.5,k:15}[kind];
  return `<g stroke-linecap="round" stroke-linejoin="round">${head()}${plinth(width)}</g>`;
}
