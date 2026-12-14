// Node-only checks on the actual SVG primitives shared by every board.
import assert from 'node:assert/strict';
import {lighting,figure} from '../src/feat/atelier190.js';

const defs = lighting();
const ids = Array.from(defs.matchAll(/ id="([^"]+)"/g),m => m[1]);
assert.equal(new Set(ids).size,ids.length);
const refs = new Set();
const shapes = new Set();

// Walk the absolute path subset used by the set. Sample the curves, because
// the control points can be outside the body (in particular under the foot).
function trace(d) {
  const paths = [];
  let x = 0, y = 0;
  const commands = d.match(/[A-Za-z][^A-Za-z]*/g);
  const arity = {M:2,L:2,H:1,V:1,Q:4,C:6,Z:0};
  for (const command of commands) {
    const op = command[0];
    const args = command.slice(1).trim().split(/ +/).filter(Boolean).map(Number);
    assert.equal(args.length,arity[op],command);
    assert(args.every(Number.isFinite),command);
    if (op === 'M') paths.push([]);
    const part = paths.at(-1);
    if (op === 'Z') part.push(part[0]);
    if (op === 'H') part.push([args[0],y]);
    if (op === 'V') part.push([x,args[0]]);
    if (op === 'M' || op === 'L') part.push(args);
    if (op === 'C' || op === 'Q') {
      const controls = [[x,y]];
      for (let i = 0; i < args.length; i += 2) controls.push(args.slice(i,i+2));
      for (let i = 1; i <= 12; ++i) {
        const t = i/12;
        let pts = controls;
        while (pts.length > 1) pts = pts.slice(1).map(([a,b],j) =>
          [(1-t)*pts[j][0] + t*a, (1-t)*pts[j][1] + t*b]);
        part.push(pts[0]);
      }
    }
    [x,y] = part.at(-1);
  }
  return paths;
}

for (const side of 'wb') for (const kind of 'prnbqk') {
  const art = figure(side,kind);
  assert.doesNotMatch(art, /undefined|NaN|Infinity|<image|<filter|<animate|href=|<script|https?:/);
  for (const [,id] of art.matchAll(/url\(#([^)]+)\)/g)) {
    assert(ids.includes(id),id);
    refs.add(id);
  }
  const elements = Array.from(art.matchAll(/<(circle|path) ([^>]+)\/>/g));
  assert(elements.length <= 32 && art.length <= 4096,'symbol budget');
  let top = 0, bottom = -45;
  for (const [,type,attrs] of elements) {
    const a = Object.fromEntries(Array.from(attrs.matchAll(/([\w-]+)="([^"]+)"/g), m => [m[1],m[2]]));
    const radius = +(a['stroke-width'] || 0)/2 + +(a.r || 0);
    const pts = type === 'path' ? trace(a.d).flat() : [[+a.cx,+a.cy]];
    for (const [x,y] of pts) {
      assert(Math.abs(x)+radius <= 23 && y-radius >= -45 && y+radius <= 1,side+kind+' '+attrs);
      top = Math.min(top,y-radius);
      bottom = Math.max(bottom,y+radius);
    }
  }
  assert(top <= (kind === 'p' ? -35 : -37) && bottom >= -1);
  // Gold, a coloured body and a dark contour must remain even in the tray.
  assert(art.includes('url(#en189-gold)'));
  assert(art.includes('url(#en189-'+side+')'));
  assert(art.includes(side === 'b' ? '#040d22' : '#45283a'));
  if (side === 'b') assert(art.includes('#ffe5a1'));
  shapes.add(art);
}
assert.deepEqual(refs,new Set(ids));
assert.equal(shapes.size,12);
console.log('PASS atelier190: 12 SVGs, bounds, contours, 7 shared paints and complexity limits');
