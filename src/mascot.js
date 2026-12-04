// Simba, the club's ginger cat, drawn as a poster-style mascot: flat cel shading,
// a heavy ink outline, one raised brow and mirrored aviators reflecting a sunset over the sea.
let n = 0;
const INK = '#1a0b14';
export function simbaSVG({cls = 'simba-mascot', title = ''} = {}) {
  const id = 'sm' + (++n);
  const head = 'M44 104C40 70 66 48 100 48s60 22 56 56l10 8-12 4 8 10-14 2c-8 22-28 34-48 34s-40-12-48-34l-14-2 8-10-12-4z';
  const lensL = 'M52 88c0-8 8-10 24-10l20 2c3 16-2 36-20 36-16 0-24-12-24-28z';
  const lensR = 'M148 88c0-8-8-10-24-10l-20 2c-3 16 2 36 20 36 16 0 24-12 24-28z';
  return `<svg class="${cls}" viewBox="0 0 200 200" ${title ? `role="img" aria-label="${title}"` : 'aria-hidden="true"'} focusable="false">
  <defs>
    <linearGradient id="${id}-fur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffae4a"/><stop offset=".6" stop-color="#f58428"/><stop offset="1" stop-color="#e2691b"/></linearGradient>
    <linearGradient id="${id}-lens" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a0f55"/><stop offset=".3" stop-color="#7a2a9a"/><stop offset=".55" stop-color="#ff3d8b"/><stop offset=".7" stop-color="#ff9b4a"/><stop offset=".72" stop-color="#3a1670"/><stop offset="1" stop-color="#160736"/></linearGradient>
    <clipPath id="${id}-h"><path d="${head}"/></clipPath>
    <clipPath id="${id}-l"><path d="${lensL}"/><path d="${lensR}"/></clipPath>
  </defs>
  <g class="sm-ear sm-ear-l"><path d="M56 72 46 16l46 34z" fill="url(#${id}-fur)" stroke="${INK}" stroke-width="5.5" stroke-linejoin="round"/><path d="M60 62 54 30l24 18z" fill="#ff8fb1"/></g>
  <g class="sm-ear sm-ear-r"><path d="M144 72l10-56-46 34z" fill="#e0701e" stroke="${INK}" stroke-width="5.5" stroke-linejoin="round"/><path d="M140 62l6-32-24 18z" fill="#e7769a"/></g>
  <path d="${head}" fill="url(#${id}-fur)" stroke="${INK}" stroke-width="5.5" stroke-linejoin="round"/>
  <g clip-path="url(#${id}-h)">
    <path d="M124 44c28 14 42 40 40 70-2 26-20 46-44 54h60V40z" fill="#b9481a" opacity=".42"/>
    <path d="M60 118c10 10 26 14 40 14s30-4 40-14l2 50H58z" fill="#c9561c" opacity=".35"/>
    <g fill="#a8401a">
      <path d="M92 48l8 22 8-22z"/><path d="M74 54l14 16 0-20z"/><path d="M126 54l-14 16 0-20z"/>
      <path d="M34 98l24 6-24 8z"/><path d="M34 118l20 2-18 10z"/><path d="M166 98l-24 6 24 8z"/><path d="M166 118l-20 2 18 10z"/>
    </g>
  </g>
  <!-- raised brow: attitude -->
  <path class="sm-brow" d="M110 70q16-9 34-2" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
  <path d="M58 72q14-4 30 1" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
  <!-- muzzle -->
  <path d="M80 131c0-11 13-14 20-8 7-6 20-3 20 8 0 13-9 19-20 19s-20-6-20-19z" fill="#fff0dc" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
  <path d="M92 122h16l-8 9z" fill="#ff6f9d" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
  <path d="M100 131v3M90 137q12 5 24-4" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>
  <g stroke="${INK}" stroke-width="2.6" stroke-linecap="round"><path class="sm-wh sm-wh-l" d="M80 134l-30-5M81 141l-28 5"/><path class="sm-wh sm-wh-r" d="M120 134l30-5M119 141l28 5"/></g>
  <!-- aviators -->
  <path d="M52 84l44-4M104 80l44 4" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
  <path d="M95 84q5-5 10 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
  <path d="${lensL}" fill="url(#${id}-lens)"/><path d="${lensR}" fill="url(#${id}-lens)"/>
  <g clip-path="url(#${id}-l)">
    <g class="sm-sun"><circle cx="74" cy="104" r="9" fill="#ffd25a"/><circle cx="126" cy="104" r="9" fill="#ffd25a"/></g>
    <g fill="#3a1670"><rect x="40" y="105" width="120" height="1.8"/><rect x="40" y="108.5" width="120" height="2.4"/><rect x="40" y="113" width="120" height="3"/></g>
    <path class="sm-glint" d="M60 79h16l-14 16h-8zM110 79h18l-16 18h-8z" fill="#fff" opacity=".55"/>
  </g>
  <path d="${lensL}" fill="none" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="${lensR}" fill="none" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
</svg>`;
}
