// The club cat, with his sunset aviators pushed up to expose his eyes.
// The same local coordinates drive the portrait, eyelids and moving irises.
let serial = 0;
export function face193() {
  const id = 'duna193-' + ++serial;
  const pair = markup => markup + '<g transform="translate(200 0) scale(-1 1)">' + markup + '</g>';
  const ear = `<path fill="url(#@fur)" d="M27 78Q13 46 20 12Q22 5 29 8Q62 15 77 41L65 75Z"/>
    <path fill="#bd4627" stroke="none" d="M30 69Q20 45 26 15Q57 25 69 48Z"/>
    <path fill="url(#@pink)" stroke="none" d="M31 65Q25 40 29 21Q50 28 63 49Z"/>
    <path fill="#ffdc8d" stroke="none" d="M29 65L26 47L36 55L35 43L52 58Z"/>
    <path fill="none" stroke="#ffebaf" stroke-width="3" d="M23 32Q22 21 25 13L33 16"/>`;
  const pupil = x => `<g transform="translate(${x} 98)">
    <ellipse rx="16" ry="18" fill="url(#@iris)" stroke-width="2.6"/>
    <ellipse cy="-2" rx="11.7" ry="14" fill="#15112e" stroke="none"/>
    <path d="M-9 12Q-2 18 7 13" stroke="#89ffe9" stroke-width="1.7" fill="none"/>
    <circle cx="-6" cy="-8" r="5.2" fill="white" stroke="none"/>
    <circle cx="7" cy="4" r="2.6" fill="#e0ffff" stroke="none"/>
  </g>`;
  return `<svg viewBox="0 0 200 200" aria-hidden="true" focusable="false" stroke="#36182c" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round">
  <defs>
    <radialGradient id="@fur" cx=".4" cy=".32" r=".73"><stop stop-color="#ffdb69"/><stop offset=".46" stop-color="#ffa32c"/><stop offset=".85" stop-color="#f27522"/><stop offset="1" stop-color="#c84522"/></radialGradient>
    <linearGradient id="@pink" x2="0" y2="1"><stop stop-color="#ffb6a8"/><stop offset="1" stop-color="#ef5970"/></linearGradient>
    <linearGradient id="@cream" x2="0" y2="1"><stop stop-color="#fffef1"/><stop offset=".7" stop-color="#ffeec3"/><stop offset="1" stop-color="#ffcb88"/></linearGradient>
    <linearGradient id="@iris" x2="0" y2="1"><stop stop-color="#35204e"/><stop offset=".56" stop-color="#145086"/><stop offset="1" stop-color="#19d8c2"/></linearGradient>
    <linearGradient id="@gold" x1="0" y1="0" x2=".5" y2="1"><stop stop-color="#ffdc58"/><stop offset=".36" stop-color="#fffac5"/><stop offset=".75" stop-color="#ed8327"/><stop offset="1" stop-color="#ffd257"/></linearGradient>
    <linearGradient id="@lens" x2="0" y2="1"><stop stop-color="#392780"/><stop offset=".32" stop-color="#a12b97"/><stop offset=".55" stop-color="#ff516e"/><stop offset=".7" stop-color="#ffad40"/><stop offset=".72" stop-color="#733681"/><stop offset="1" stop-color="#1f134a"/></linearGradient>
    <clipPath id="@eyes"><ellipse cx="67" cy="99" rx="23" ry="23"/><ellipse cx="133" cy="99" rx="23" ry="23"/></clipPath>
  </defs>
  <g class="s193-tail">
    <path d="M131 183C165 193 188 175 185 151S168 123 187 107" fill="none" stroke-width="24"/>
    <path d="M131 183C165 193 188 175 185 151S168 123 187 107" fill="none" stroke="#ff9626" stroke-width="16"/>
    <path d="M175 165L191 170M177 150L193 148M165 177L174 190" stroke="#c94b1f" stroke-width="7" stroke-linecap="butt"/>
    <path d="M179 125Q177 114 187 107" stroke="url(#@cream)" fill="none" stroke-width="15"/>
  </g>
  <path fill="url(#@fur)" d="M32 188Q33 150 76 139H124Q167 150 168 188Q100 199 32 188Z"/>
  <path fill="#243e73" d="M49 160Q100 174 151 160L147 186Q101 202 53 186Z"/>
  <path stroke="#67302a" stroke-width="3" fill="url(#@gold)" d="M100 166L105 175L115 176L108 184L110 194L100 189L90 194L92 184L85 176L95 175Z"/>
  <g class="s193-head">
    <g class="s193-ear-l">${ear}</g>
    <g class="s193-ear-r"><g transform="translate(200 0) scale(-1 1)">${ear}</g></g>
    <path fill="url(#@fur)" d="M23 101Q17 58 59 39Q75 32 88 32L80 24Q93 23 100 28L116 17L115 31Q179 39 177 101L185 108L173 113L182 123L167 126Q149 159 100 165Q51 159 33 126L18 123L27 113L15 108Z"/>
    ${pair(`<path fill="#a83623" opacity=".78" stroke="none" d="M25 87L43 96L25 95ZM26 102L42 107L27 111ZM31 115L48 117L38 123Z"/>
      <path fill="none" stroke="#ffe69e" stroke-width="3" d="M28 81Q33 64 48 53"/>
      <ellipse cx="50" cy="121" rx="13" ry="6.5" fill="#ff7070" opacity=".75" stroke="none"/>`)}
    <path fill="url(#@cream)" stroke="none" d="M31 124Q54 134 79 118Q100 106 121 118Q146 134 169 124Q154 143 136 143Q126 160 100 162Q74 160 64 143Q46 143 31 124Z"/>
    <g class="s193-glasses">
      <path d="M45 45Q100 10 155 45M91 48Q100 42 109 48" stroke-width="8" fill="none"/>
      <path d="M45 45Q100 10 155 45M91 48Q100 42 109 48" stroke="url(#@gold)" stroke-width="3.7" fill="none"/>
      ${pair(`<path d="M43 42Q43 35 57 32Q78 28 93 34Q97 38 95 47Q90 63 68 64Q48 65 43 42Z" fill="url(#@gold)" stroke-width="3.5"/>
        <path d="M48 42Q49 37 65 35Q84 33 91 38Q91 56 72 59Q54 62 48 42Z" fill="url(#@lens)" stroke-width="1.5"/>
        <path fill="#ffedac" stroke="none" d="M67 52a6 6 0 0 1 12 0ZM69 54h8l-4 1Z"/>
        <path stroke="white" opacity=".78" d="M66 37L54 48M72 38L64 46" stroke-width="2.7"/>`)}
    </g>
    <path class="s193-brow-l" d="M46 79Q58 65 77 72" fill="none" stroke-width="5.5"/>
    <path class="s193-brow-r" d="M123 72Q142 65 154 79" fill="none" stroke-width="5.5"/>
    <g class="s193-blink">
      ${pair('<ellipse cx="67" cy="99" rx="23" ry="23" fill="#fffdf0" stroke-width="4.2"/>')}
      <g clip-path="url(#@eyes)"><g class="s193-pupils">${pupil(68)}${pupil(132)}</g></g>
      ${pair('<path d="M44 98Q47 72 72 76" stroke-width="4.5" fill="none"/>')}
    </g>
    <g class="s193-squint" fill="none" stroke-width="6">${pair('<path d="M48 104Q64 82 85 103"/>')}</g>
    <g class="s193-joy">
      <path fill="#571833" d="M81 133Q100 120 119 133Q115 155 100 155Q85 155 81 133Z" stroke-width="3"/>
      <path fill="#ff8193" d="M88 146Q96 139 111 146Q101 159 88 146Z" stroke="none"/>
    </g>
    <ellipse class="s193-o" cx="100" cy="143" rx="7" ry="8" fill="#602039" stroke-width="3"/>
    ${pair(`<path d="M100 125Q94 110 83 116Q71 122 76 133Q86 144 100 132Z" fill="#fff6db" stroke="none"/>
      <path d="M100 129Q93 141 79 134L77 131" fill="none" stroke-width="3.7"/>
      <path d="M58 128L17 124M58 134L21 141" fill="none" stroke-width="2.5"/>
      <path d="M69 127h.1M64 132h.1" stroke="#bc7044" stroke-width="3"/>`)}
    <path fill="url(#@pink)" d="M89 122Q89 117 100 118Q111 117 111 122Q108 130 100 131Q92 130 89 122Z" stroke-width="3.5"/>
    <path d="M95 122L99 121.5" stroke="white" stroke-width="2.5"/>
  </g>
  <g class="s193-paws">${pair(`<path d="M31 179Q35 163 52 163Q76 164 76 186Q75 196 53 195Q26 195 31 179Z" fill="url(#@cream)" stroke-width="4.5"/>
    <path d="M42 193Q40 187 44 183M58 194Q56 188 59 185" fill="none" stroke-width="3"/>`)}</g>
  <g class="s193-stars" stroke-width="2.3" fill="url(#@gold)">
    <path d="M13 53L17 65L29 69L17 73L13 85L9 73L-2 69L9 65Z"/>
    <path d="M181 54L186 71L201 76L186 81L181 97L176 81L161 76L176 71Z"/>
    <path d="M159 4L162 12L170 15L162 18L159 26L156 18L148 15L156 12Z"/>
  </g>
</svg>`.replaceAll('#@', '#' + id).replaceAll('id="@','id="' + id);
}
