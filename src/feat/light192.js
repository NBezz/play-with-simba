// Light on the enamel is clipped in exactly the space of the original <use>.
// One moving reflection, no copies of the piece, per-frame JS or SVG filters.
import {pose} from './choreography190.js';

export function reflect(board, move, duration, delay, play) {
  const el = move.el;
  const svg = el.querySelector?.('.pc-svg');
  if (!svg) return;
  const [side, type] = el.dataset.code;
  const [x, y] = board.xy(move.from), [u, v] = board.xy(move.to);
  const reverse = x === u ? v > y : u < x;
  const ns = 'http://www.w3.org/2000/svg';
  const mask = document.createElementNS(ns, 'g');
  mask.setAttribute('clip-path', 'url(#en192-clip-' + type + ')');
  mask.setAttribute('class', 'polish192');
  const strip = document.createElementNS(ns, 'g');
  strip.innerHTML = '<path fill="currentColor" opacity=".42" d="M390 0H628L383 1000H145Z"/>' +
    '<path fill="#fffffc" d="M455 0H502L257 1000H210Z"/>' +
    '<path fill="#fff3cb" opacity=".72" d="M552 0H571L326 1000H307Z"/>';
  mask.append(strip);
  svg.append(mask);
  const at = value => 'translateX(' + (reverse ? -value : value) + '%)';
  play(strip, [
    {offset:0,transform:at(-64),opacity:0},
    {offset:.22,transform:at(-31),opacity:.14},
    {offset:.42,transform:at(4),opacity:side === 'w' ? .65 : .49},
    {offset:.66,transform:at(48),opacity:.29},
    {offset:1,transform:at(87),opacity:0}
  ], duration * .83, delay + duration * .055, false, mask);
}

// The disappearing piece and both bands share a contact plane. The ray
// direction is computed in screen coordinates so black plays the same scene.
export function impact(board, move, sq, victim, landing, fx, play) {
  const [x,y] = board.xy(sq);
  const [a,b] = board.xy(move.from);
  const distance = Math.hypot(x-a,y-b) || 1;
  const dx = (x-a)/distance, dy = (y-b)/distance;
  const weight = {p:.82,n:1,b:.98,r:1.06,q:1.12,k:1}[victim.dataset.code?.[1]] || 1;
  const tilt = (dx || (x < 4 ? -1 : 1)) * 12;
  // Keep the victim on the surface until the attacker actually arrives.
  // Trim lateral travel at the rim and dissipate upwards into the light.
  const kick = (c,d) => c===0 && d<0 || c===7 && d>0 ? .28*d : d;
  const vx = kick(x,dx), vy = kick(y,dy);
  const impactY = y === 0 ? .09 : -.13;
  const delay = Math.max(0,landing-24);
  const span = 136;
  play(victim, [
    {opacity:1,transform:board.tf(sq)},
    {opacity:1,offset:(landing-delay)/span,transform:pose(x,y,1,0,.93)},
    {opacity:.74,offset:.49,transform:pose(x+.104*vx,y+.104*vy+impactY*.47,.83,tilt)},
    {opacity:0,transform:pose(x+.21*vx,y+.21*vy+impactY,.39,tilt*1.75)}
  ],span,delay,false,true);

  const axis = Math.atan2(dy,dx);
  const center = 'translate('+100*x+'%,'+100*y+'%) rotate('+axis+'rad)';
  const flash = (scale, aspect) => center+' scale('+scale*weight+','+aspect*weight+')';
  const kind = sq !== move.to ? 'pass' : move.code ? 'crown' : move.el.dataset.code[1];
  const colour = 'gold strike192 hit-'+kind;
  fx('land', colour, [
    {transform:flash(.32,.30),opacity:0},
    {transform:flash(.86,.80),opacity:.89,offset:.22},
    {transform:flash(1.04,.96),opacity:.51,offset:.50},
    {transform:flash(1.25,1.14),opacity:0}
  ],202,Math.max(0,landing-15));
  fx('facets', colour, [
    {transform:flash(.44,.48),opacity:0},
    {transform:flash(.96,.86),opacity:.96,offset:.19},
    {transform:flash(1.19,1.01),opacity:.76,offset:.39},
    {transform:flash(1.42,1.19),opacity:0}
  ],238,Math.max(0,landing-8));
}

// A player can deliver the tray callback after awaiting board.set(). This
// rendezvous works in either order and may only fire once for this position.
export function captureSlot(board, main, square) {
  let ready = false, sent = false, transfer, remove;
  const fire = () => {
    if (!ready || sent || !transfer || board.capture192 !== slot) return;
    sent = true;
    remove = transfer();
  };
  const slot = {
    from:main.from, to:main.to, square,
    set onLand(fn) { transfer=fn; fire(); },
    land() { ready=true; fire(); },
    dispose() {
      if (board.capture192 !== slot) return;
      delete board.capture192;
      if (typeof remove === 'function') remove();
    }
  };
  board.capture192 = slot;
  return slot;
}
