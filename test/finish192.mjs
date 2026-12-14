// Node-only tests. The real mount writes the paint and all six light clips
// into one definitions block. No canvas or browser process.
import assert from 'node:assert/strict';
import {figure, lighting} from '../src/feat/atelier190.js';
import {enamel189} from '../src/feat/enamel189.js';

const kinds = 'prnbqk';
const attrib = text => Object.fromEntries([...text.matchAll(/([\w-]+)="([^"]+)"/g)].map(m=>[m[1],m[2]]));
const element = () => ({
  childNodes:[],style:{}, attrs:{},
  append(...nodes) { this.childNodes.push(...nodes); },
  setAttribute(k,v) { this.attrs[k]=v; }
});
const defs = element();
const symbols = new Map();
for (const c of 'wb') for (const k of kinds) {
  symbols.set('pc-'+c+k, {...element(),parentNode:defs});
}
globalThis.document = {
  getElementById:id=>symbols.get(id), createElementNS:element
};
enamel189.apply('classic');
assert.equal(defs.childNodes.length,0);
enamel189.apply('enamel');
const text = defs.childNodes[0].innerHTML;
assert.ok(text.startsWith(lighting()));
assert.doesNotMatch(text, /<filter|<image|<animate|href=|<script|NaN|undefined|Infinity|https?:/);
assert.ok(text.length < 9000);
const clips = [...text.matchAll(/<clipPath ([^>]+)>(.*?)<\/clipPath>/g)];
assert.equal(clips.length,6);
const ids = new Set();
const parts = {p:4,r:4,n:2,b:5,q:9,k:6};
for (const [,attributes,content] of clips) {
  const a = attrib(attributes);
  const k = a.id.at(-1);
  assert.ok(kinds.includes(k));
  assert.equal(a.id,'en192-clip-'+k);
  assert.ok(!ids.has(a.id)); ids.add(a.id);
  assert.equal(a.clipPathUnits,'userSpaceOnUse');
  assert.equal(a.transform,'translate(500 904) scale(20)');
  const shapes = [...content.matchAll(/<(path|circle) ([^>]+)\/>/g)];
  assert.equal(shapes.length,parts[k]);
  assert.doesNotMatch(content,/fill=|stroke=|<use/);
  // Geometry must come from the actual painted pieces, with the same cutouts
  // (not a generic oval). In particular the knight's chin and bishop's notch
  // must track their profile through color changes.
  for (const c of 'wb') {
    const group = symbols.get('pc-'+c+k).childNodes[1];
    assert.equal(group.attrs.transform,'translate(500 4) scale(20)');
    assert.equal(group.innerHTML,figure(c,k));
    for (const [,tag,attrs] of shapes) {
      assert.ok(group.innerHTML.includes('<'+tag+' '+attrs+' fill="url('),c+k+' '+attrs);
    }
    const ink = c==='w'?'#45283a':'#040d22';
    for (const [,tag,attrs,edge] of group.innerHTML.matchAll(/<(path|circle) ([^>]*?) fill="url\(#en189-[\w-]+\)" stroke="([^"]+)" stroke-width="(?:1\.68|1\.45)"\/>/g)) {
      if (edge===ink) assert.ok(content.includes('<'+tag+' '+attrs+'/>'),c+k+' missing silhouette');
    }
  }
  assert.ok(content.includes('M-') && content.includes('-8.6'),'plinth');
  if (k==='q') assert.equal(shapes.filter(m=>m[1]==='circle').length,5);
}
for (const style of ['geo','classic','real','enamel','club','enamel']) {
  enamel189.apply(style);
  assert.equal(defs.childNodes.length,1);
  assert.equal(defs.childNodes[0].innerHTML,text);
}
assert.ok(enamel189.preview().includes(figure('w','n')));
assert.ok(enamel189.preview().includes(figure('b','q')));

// Check the palette independently of the artwork. Sample twelve columns
// through the centre of a narrow enamel swatch, about the width of a pawn's
// head on a 36 px tile. This is a paint check, not a screen contrast claim.
const paints = new Map();
for (const [,type,props,body] of lighting().matchAll(/<(linear|radial)Gradient ([^>]+)>(.*?)<\/\1Gradient>/g)) {
  const a = attrib(props);
  if (type==='radial') assert.ok(+a.fx < +a.cx && +a.fy < +a.cy && +a.cy < .5);
  else assert.ok(+a.x2 > .9 && +a.y2>0);
  const stops = [...body.matchAll(/<stop offset="(\d+)%" stop-color="#([\da-f]{6})"\/>/g)]
    .map(m=>({x:+m[1]/100, c:m[2].match(/../g).map(v=>parseInt(v,16)/255)}));
  assert.equal(stops[0].x,0);
  assert.equal(stops.at(-1).x,1);
  for (let i=1;i<stops.length;i++) assert.ok(stops[i].x > stops[i-1].x);
  const linear = v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
  paints.set(a.id.slice(6),x=>{
    const i = Math.max(1,stops.findIndex(s=>s.x>=x));
    const left = stops[i-1], right = stops[i];
    const t = (x-left.x)/(right.x-left.x);
    const [r,g,b] = left.c.map((v,j)=>linear(v+(right.c[j]-v)*t));
    return .2126*r+.7152*g+.0722*b;
  });
}
assert.equal(paints.size,7);
for (let i=0;i<12;i++) {
  const x=(i+.5)/12;
  assert.ok(paints.get('w')(x)>paints.get('b')(x));
  if (x>=.35 && x<=.75) assert.ok((paints.get('w')(x)+.05)/(paints.get('b')(x)+.05)>6);
}
for (const id of ['w','b','gold']) assert.ok(paints.get(id)(.28)>paints.get(id)(.75));
assert.ok(paints.get('gold')(.94)>paints.get('gold')(.74));
console.log('PASS 192 enamel: 12 profiles, 6 shared light clips, 7 paints, preview and palette checks');
