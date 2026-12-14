// Star Knight. This sky is painted once at level entry in the board's own
// coordinates. Shapes intentionally share no SVG ids with the Atlas or arrows.
const flare = 'M0-13Q1-1 10 0Q1 1 0 13Q-1 1-10 0Q-1-1 0-13Z';

// Rear arc, sunset limb, cloud belts and the near half of the icy rings.
// The colour of the illuminated hemisphere follows the current expedition.
const saturn = `<g class="sk-saturn" transform="translate(593 152) rotate(-23)">
  <circle r="140" stroke="var(--sk-day)" stroke-width="16" opacity=".07"/>
  <circle r="132" stroke="var(--sk-day)" stroke-width="10" opacity=".24"/>
  <g stroke="var(--sk-ice)">
    <ellipse rx="217" ry="47" stroke-width="2"/>
    <ellipse rx="205" ry="44" stroke-width="5"/>
    <ellipse rx="186" ry="40" stroke-width="16" opacity=".66"/>
    <ellipse rx="155" ry="33" stroke-width="3" opacity=".72"/>
  </g>
  <circle r="127" fill="#111641" stroke="#ecfdff" stroke-width="3.6"/>
  <circle cx="-6" cy="-7" r="118" fill="#393579"/>
  <circle cx="-14" cy="-12" r="108" fill="var(--sk-twilight)"/>
  <circle cx="-24" cy="-19" r="96" fill="var(--sk-day)"/>
  <path fill="var(--sk-ice)" d="M-114-16C-115-90-18-151 36-90Q-73-90-114-16Z"/>
  <path fill="#faf5ff" opacity=".66" d="M-118-40A125 125 0 0 1 24-122Q-67-120-118-40Z"/>
  <g stroke="var(--sk-ice)" stroke-linecap="round">
    <path stroke-width="5" d="M-114-36Q-49-18 66-57M-74-32Q-30-29 9-39"/>
    <path stroke-width="2.5" d="M-108-54Q-39-41 79-78M-47 92Q7 95 61 75"/>
    <path stroke-width="9" opacity=".45" d="M-117-17Q-33-3 68-35"/>
  </g>
  <path stroke="#312b80" opacity=".6" stroke-width="10" d="M-98 58Q-7 94 105 26M-112 36Q-52 68 75 31"/>
  <path stroke="#291d62" opacity=".47" stroke-width="3" d="M-94 76Q-4 112 89 53"/>
  <path fill="#141342" opacity=".6" d="M-117 5Q1 72 126 4L122 34Q5 93-117 5Z"/>
  <g stroke="var(--sk-ice)">
    <path d="M-217 0a217 47 0 0 0 434 0" stroke-width="2.5"/>
    <path d="M-205 0a205 44 0 0 0 410 0" stroke-width="5"/>
    <path d="M-186 0a186 40 0 0 0 372 0" stroke-width="16" opacity=".77"/>
    <path d="M-155 0a155 33 0 0 0 310 0" stroke-width="3"/>
  </g>
  <path d="M-185 0a185 40 0 0 0 370 0" stroke="white" stroke-width="4"/>
  <path d="M-196 0a196 42 0 0 0 392 0" stroke="var(--sk-day)" stroke-width="2"/>
  <g fill="white">
    <path transform="translate(-168 24) scale(1.5)" d="${flare}"/>
    <circle cx="-168" cy="24" r="6"/>
    <circle cx="-228" cy="-4" r="4"/>
    <circle cx="-162" cy="61" r="2"/>
    <circle cx="-143" cy="-59" r="3"/>
    <circle cx="155" cy="26" r="6"/>
  </g>
</g>`;

// A telescope above the ridgeline. The two silhouettes at different depths
// keep the bottom of the scene readable on a 248px board.
const ridge = `<g class="sk-observatory">
  <path fill="var(--sk-day)" opacity=".34" d="M0 588L48 617 95 595 144 640 184 604 238 649 286 627 311 633 379 690 427 665 490 705 532 692 615 737 800 706V800H0Z"/>
  <path fill="#392968" d="M0 637L73 672 110 648 144 671 185 660 228 675 280 645 309 681 355 691 404 735 498 702 517 730 554 718 603 748 712 756 800 691V800H0Z"/>
  <path fill="#af8ee8" d="M228 675L280 645 309 681 278 663 263 677 267 664ZM355 691L404 735 382 726ZM110 648L144 671 115 661 98 665Z"/>
  <g transform="translate(138 653)">
    <path d="M-53 39V-6a53 53 0 0 1 106 0v45Z" fill="#111737" stroke="var(--sk-ice)" stroke-width="3"/>
    <path d="M-50-10A50 50 0 0 1 2-55Q-26-44-29-10ZM23-52Q45-40 50-10H36Z" fill="var(--sk-day)"/>
    <path d="M0-23L61-72" stroke="#1b1e51" stroke-width="23"/>
    <path d="M0-31L59-78" stroke="var(--sk-ice)" stroke-width="5"/>
    <path d="M54-86L73-61" stroke="#160e38" stroke-width="12"/>
    <path d="M58-89L77-64" stroke="var(--sk-ice)" stroke-width="5"/>
    <path d="M-59-6H60M-59 7H60" stroke="#303b75" stroke-width="7"/>
    <path d="M-58-8H60" stroke="#d0f6ff" stroke-width="3"/>
    <path d="M-43 21h10m8 0h10m8 0H4m9 0h11m8 0h10" stroke="#ffcc7a" stroke-width="6"/>
  </g>
  <path fill="#0f1237" d="M0 703L75 674 195 677 230 711 261 709 336 768 415 751 490 777 587 756 653 777 731 724 800 728V800H0Z"/>
  <path stroke="#b594fa" stroke-width="4" opacity=".67" d="M0 703L75 674 195 677 230 711 261 709 336 768M655 777L731 724 800 728"/>
  <path stroke="var(--sk-ice)" stroke-width="4" d="M213 704l5 5m13 10h12m19 7 7 5m11 7 6 4m16 14 13 7m16 14h7"/>
</g>`;

// As the board fades, keep the observatory below the completed path. The
// lowest waypoint is at 68.8 in the 80x80 chart; the telescope starts at 70.
export const horizon = `<g transform="translate(0 36) scale(.1 .06)" opacity=".74">${ridge}</g>`;

export function nightSky(seed) {
  // Fixed coordinates, unchanged on undo and no game state in the scenery.
  const dust = [[], [], []];
  for (let n = 0; n < 205; n++) {
    const x = 28 + (n * 193 + seed * 53) % 757;
    const y = 12 + (n * n * 37 + seed * 43 + n * 77) % 743;
    dust[n % 11 === 0 ? 2 : n % 3 === 0 ? 1 : 0].push('M' + x + ' ' + y + 'h1');
  }
  return `<svg focusable="false" viewBox="0 0 800 800" fill="none">
    <g class="sk-nebula">
      <path fill="var(--sk-day)" opacity=".17" d="M-20 150Q160 417 361 374C639 316 554 558 843 523V689C638 583 618 400 369 439Q119 470-20 276Z"/>
      <path fill="var(--sk-twilight)" opacity=".35" d="M-10 265Q143 467 340 411C610 330 524 562 833 494Q667 553 835 599C642 597 606 417 348 491Q140 531-10 346Z"/>
      <path stroke="var(--sk-ice)" opacity=".28" stroke-width="3" d="M0 214Q172 451 344 390C600 298 540 559 800 527"/>
      <path stroke="var(--sk-day)" opacity=".32" stroke-width="7" d="M38 193Q195 412 353 373M607 487Q696 569 794 553"/>
    </g>
    <g stroke-linecap="round">
      <path stroke="#cfedff" opacity=".65" stroke-width="3" d="${dust[0].join('')}"/>
      <path stroke="var(--sk-ice)" opacity=".76" stroke-width="4" d="${dust[1].join('')}"/>
      <path stroke="#fff9de" stroke-width="6" d="${dust[2].join('')}"/>
    </g>
    <g fill="#faffff">
      <path transform="translate(112 71)" d="${flare}"/>
      <path transform="translate(271 244) scale(.77)" d="${flare}"/>
      <path transform="translate(528 577)" d="${flare}"/>
      <path transform="translate(731 334) scale(.91)" d="${flare}"/>
      <path transform="translate(61 486) scale(.9)" d="${flare}"/>
    </g>
    <g class="sk-moon">
      <circle cx="316" cy="125" r="29" fill="#26294f" stroke="var(--sk-day)" stroke-width="2"/>
      <path d="M296 145A29 29 0 1 1 336 104Q297 101 296 145Z" fill="var(--sk-ice)"/>
    </g>
    ${saturn}${ridge}
    <g class="sk-meteor">
      <path d="M12-4L198-70 32-6Z" fill="var(--sk-day)" opacity=".7"/>
      <path d="M0 0L142-49 17-3Z" fill="white"/>
      <circle r="4" fill="#fffde1"/>
      <path d="${flare}" fill="white"/>
    </g>
  </svg>`;
}

// The same nine samples drive the knight illustration and its luminous wake.
// The board's logical position and keyboard targets always update instantly.
export function hop(from, to) {
  const [x,y] = from, [u,v] = to;
  const frames = [], points = [];
  for (let i = 0; i <= 8; i++) {
    const a = i/8, remaining = 1-a*a*(3-2*a), arc = 4*a*(1-a);
    const dx = (x-u)*remaining, dy = (y-v)*remaining;
    const lift = Math.min(.63*arc, .04 + (v+dy)*.78);
    const tilt = Math.sign(u-x)*Math.sin(a*Math.PI*2)*9;
    frames.push({transform:'translate('+dx*100+'%,'+(dy-lift)*100+'%) rotate('+tilt+'deg) scale('+(1+.1*arc)+')'});
    points.push([(5+10*(u+dx)).toFixed(2),(5+10*(v+dy-lift)).toFixed(2)]);
  }
  const wake = `<g class="sk-wake" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <polyline points="${points.join(' ')}" stroke="currentColor" stroke-width="2.1" opacity=".32"/>
    <polyline points="${points.join(' ')}" stroke="#fcffff" stroke-width=".48"/>
  </g>`;
  return {frames,wake};
}

export const pickupBurst = `<g class="sk-pickup" fill="#ffeb7a">
  <circle r="5" fill="#fff0a9" opacity=".35"/>
  <path d="M-7 0h14M0-7V7M-5-5 5 5M-5 5 5-5" stroke="#ffe578" stroke-width=".42"/>
  ${Array.from({length:8},(_,i)=>`<path transform="rotate(${i*45}) translate(0 -7) scale(.12)" d="${flare}"/>`).join('')}
</g>`;
