// The club's own icons: solid, two-tone shapes on a 24-unit grid, built to sit on
// glossy game buttons. The main shape takes the text colour, the second tone is lighter.
const A = 'fill="currentColor"', B = 'fill="currentColor" opacity=".42"';
const P = {
  hint: `<path ${B} d="M12 1.8a7.4 7.4 0 0 0-4.6 13.2c.9.7 1.4 1.6 1.4 2.7h6.4c0-1.1.5-2 1.4-2.7A7.4 7.4 0 0 0 12 1.8z"/><path ${A} d="M8.8 18.8h6.4v1.6a2 2 0 0 1-2 2h-2.4a2 2 0 0 1-2-2zM12.9 5.4 9.6 11h2.6l-1.1 4.6 3.6-6.1h-2.6z"/>`,
  reveal: `<path ${B} d="M1.5 12S5.4 4.6 12 4.6 22.5 12 22.5 12 18.6 19.4 12 19.4 1.5 12 1.5 12z"/><circle ${A} cx="12" cy="12" r="4.4"/><circle fill="#fff" opacity=".85" cx="13.6" cy="10.4" r="1.3"/>`,
  undo: `<path ${B} d="M9 6.2h5.6a7.4 7.4 0 0 1 0 14.8H11v-3.4h3.6a4 4 0 0 0 0-8H9z"/><path ${A} d="M10.6 1.6v12.6L2.4 7.9z"/>`,
  install: `<rect ${B} x="2" y="2" width="20" height="20" rx="6"/><path ${A} d="M10.6 5.6h2.8v6.1h2.5L12 15.6l-3.9-3.9h2.5z"/><path ${A} d="M6.2 14.4h1.9v2.3h7.8v-2.3h1.9v4.2H6.2z"/>`,
  plus: `<rect ${B} x="2" y="2" width="20" height="20" rx="6"/><path ${A} d="M10.3 6.2h3.4v4.1h4.1v3.4h-4.1v4.1h-3.4v-4.1H6.2v-3.4h4.1z"/>`,
  flip: `<path ${A} d="M7 1.8l5 5.6H8.7v9.2H5.3V7.4H2z"/><path ${B} d="M17 22.2l-5-5.6h3.3V7.4h3.4v9.2H22z"/>`,
  retry: `<path ${B} d="M12 3.4a8.6 8.6 0 1 0 8.4 10.4h-3.6A5.2 5.2 0 1 1 15.4 8l-2.2 2.2H21V2.4l-2.5 2.5A8.6 8.6 0 0 0 12 3.4z"/><path ${A} d="M21 2.4v7.8h-7.8z"/>`,
  next: `<path ${A} d="M13 3.6 21.4 12 13 20.4l-2.5-2.5 4.1-4.1H2.6v-3.6h12l-4.1-4.1z"/>`,
  prev: `<path ${A} d="M11 3.6 2.6 12l8.4 8.4 2.5-2.5-4.1-4.1h12v-3.6h-12l4.1-4.1z"/>`,
  chevronNext: `<path ${A} d="M8.2 3.2 17 12l-8.8 8.8-2.8-2.8 6-6-6-6z"/>`,
  chevronPrev: `<path ${A} d="M15.8 3.2 7 12l8.8 8.8 2.8-2.8-6-6 6-6z"/>`,
  talk: `<path ${B} d="M3 3h18a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 21 17h-9.4L6 21.6V17H3a1.5 1.5 0 0 1-1.5-1.5v-11A1.5 1.5 0 0 1 3 3z"/><circle ${A} cx="7.4" cy="10" r="1.8"/><circle ${A} cx="12" cy="10" r="1.8"/><circle ${A} cx="16.6" cy="10" r="1.8"/>`,
  mute: `<path ${B} d="M3 3h18a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 21 17h-9.4L6 21.6V17H3a1.5 1.5 0 0 1-1.5-1.5v-11A1.5 1.5 0 0 1 3 3z"/><path ${A} d="m2.6 1 20.4 20.4-1.6 1.6L1 2.6z"/>`,
  external: `<path ${B} d="M4.5 4h7v3.2H7.2v9.6h9.6v-4.3H20v7a1.5 1.5 0 0 1-1.5 1.5h-14A1.5 1.5 0 0 1 3 19.5v-14A1.5 1.5 0 0 1 4.5 4z"/><path ${A} d="M13.4 2h8.6v8.6l-3.3-3.3-5.6 5.6-2.4-2.4 5.6-5.6z"/>`,
  heart: `<path ${A} d="M12 21.4S2.2 15.6 2.2 8.8A5.3 5.3 0 0 1 12 6a5.3 5.3 0 0 1 9.8 2.8c0 6.8-9.8 12.6-9.8 12.6z"/><path fill="#fff" opacity=".5" d="M6.4 6.4a2.6 2.6 0 0 1 3 .6 2 2 0 0 0-2.6 2.6 2.6 2.6 0 0 1-.4-3.2z"/>`,
  calendar: `<rect ${B} x="2.4" y="4" width="19.2" height="18" rx="3"/><path ${A} d="M2.4 7a3 3 0 0 1 3-3h13.2a3 3 0 0 1 3 3v3H2.4zM6.4 1.6h2.8v5H6.4zM14.8 1.6h2.8v5h-2.8z"/><rect ${A} x="6" y="13" width="4" height="4" rx="1"/>`,
  sound: `<path ${A} d="M2.5 8.4h4.2L12.4 3v18l-5.7-5.4H2.5z"/><path ${B} d="M15 7.6a6.2 6.2 0 0 1 0 8.8l-1.9-1.9a3.5 3.5 0 0 0 0-5zM18.2 4.4a10.8 10.8 0 0 1 0 15.2l-1.9-1.9a8.1 8.1 0 0 0 0-11.4z"/>`,
  soundOff: `<path ${A} d="M2.5 8.4h4.2L12.4 3v18l-5.7-5.4H2.5z"/><path ${B} d="m14.6 8.6 1.9-1.9 2.6 2.6 2.6-2.6 1.9 1.9-2.6 2.6 2.6 2.6-1.9 1.9-2.6-2.6-2.6 2.6-1.9-1.9 2.6-2.6z"/>`,
  cube: `<path ${A} d="M12 1.6 21.6 7 12 12.4 2.4 7z"/><path ${B} d="M2.4 7 12 12.4v10L2.4 17z"/><path fill="currentColor" opacity=".72" d="M21.6 7v10L12 22.4v-10z"/>`,
  flat: `<path ${B} d="M3 3h18v18H3z"/><path ${A} d="M3 3h9v9H3zM12 12h9v9h-9z"/>`,
  chart: `<rect ${B} x="1.8" y="1.8" width="20.4" height="20.4" rx="5"/><path ${A} d="M4.6 16.2 9 10.6l3.4 3.2 4-6.2 2.9 2.2v3.4l-2.1-1.6-4.1 6.2-3.6-3.3-2.6 3.3H4.6z"/>`,
  sun: `<circle ${B} cx="12" cy="12" r="10.2"/><circle ${A} cx="12" cy="12" r="5.2"/><path ${A} d="M11 1.4h2v3h-2zM11 19.6h2v3h-2zM1.4 11h3v2h-3zM19.6 11h3v2h-3z"/>`,
  moon: `<circle ${B} cx="12" cy="12" r="10.2"/><path ${A} d="M14.6 3.6a8.6 8.6 0 1 0 5.8 13.2A7 7 0 0 1 14.6 3.6z"/>`,
  film: `<rect ${B} x="2.2" y="4.4" width="19.6" height="15.2" rx="2.6"/><path ${A} d="M4.2 6.6h2v2.2h-2zM4.2 10.9h2v2.2h-2zM4.2 15.2h2v2.2h-2zM17.8 6.6h2v2.2h-2zM17.8 10.9h2v2.2h-2zM17.8 15.2h2v2.2h-2zM9.8 8.4l5.4 3.6-5.4 3.6z"/>`,
  play: `<circle ${B} cx="12" cy="12" r="10.4"/><path ${A} d="M9.2 6.8 17.6 12l-8.4 5.2z"/>`,
  pause: `<circle ${B} cx="12" cy="12" r="10.4"/><path ${A} d="M8.2 7h2.8v10H8.2zM13 7h2.8v10H13z"/>`,
  palette: `<path ${B} d="M12 2.5a9.5 9.5 0 1 0 0 19c1.6 0 2.2-1 2-2.1-.2-1.3.5-2.3 1.9-2.3H18a3.5 3.5 0 0 0 3.5-3.6C21.4 7 17.2 2.5 12 2.5z"/><circle ${A} cx="7.6" cy="11" r="1.5"/><circle ${A} cx="10.5" cy="7" r="1.5"/><circle ${A} cx="15" cy="7.4" r="1.5"/>`,
  medal: `<path ${A} d="M7 2.5h3.2l1.8 5 1.8-5H17l-2.7 7.2H9.7z"/><circle ${B} cx="12" cy="15.2" r="6.3"/><path ${A} d="m12 11.6 1.1 2.3 2.5.3-1.8 1.8.4 2.5-2.2-1.2-2.2 1.2.4-2.5-1.8-1.8 2.5-.3z"/>`,
  book: `<path ${B} d="M12 5.2C9.6 3.6 6.4 3 2.6 3.2v15.4c3.8-.2 7 .4 9.4 2z"/><path ${A} d="M12 5.2c2.4-1.6 5.6-2.2 9.4-2v15.4c-3.8-.2-7 .4-9.4 2z"/>`,
  star: `<path ${A} d="m12 1.8 3.1 6.4 7 1-5.1 5 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5.1-5 7-1z"/>`
};
// Hebrew reads right to left: arrows that mean "back/forward" swap.
export function icon(name, {rtl = false} = {}) {
  if (rtl) name = {next: 'prev', prev: 'next', chevronNext: 'chevronPrev', chevronPrev: 'chevronNext'}[name] || name;
  return `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${P[name]}</svg>`;
}
