// Check decorative SVG and CSS independently from the native chooser.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import postcss from 'postcss';
import {arcadeArt} from '../src/feat/arcade-art.js';

const css = postcss.parse(readFileSync(new URL('../src/feat/gallery190.css', import.meta.url), 'utf8'));
const colors = new Set();
const scenes = new Set();
// Each illustration uses a small path vocabulary. A missing parameter in one
// arc or curve makes the rest of the shape disappear in a mobile WebView.
const arities={M:2,L:2,H:1,V:1,C:6,Q:4,S:4,T:2,A:7,Z:0};
function checkPath(d) {
  assert.match(d,/^M/);
  for (const [segment,command,args] of d.matchAll(/([a-z])([^a-z]*)/gi)) {
    const count=args.match(/-?\d*\.?\d+/g)?.length ?? 0;
    const width=arities[command.toUpperCase()];
    assert.ok(width===0 ? count===0 : count>0 && count%width===0, segment+' in '+d);
  }
}
const games = ['echo','stars','city','eye','mate','coord','color'];
for (const id of games) {
  const svg = arcadeArt(id);
  assert.match(svg, /viewBox="-8 0 116 92"/);
  assert.ok(svg.includes('class="hero190"') && svg.includes('class="gem190"'));
  for (const [,data] of svg.matchAll(/ d="([^"]+)"/g)) checkPath(data);
  const backdrop = svg.match(/<g class="vista190">([\s\S]+?)<\/g>/);
  assert.ok(backdrop);
  scenes.add(backdrop[1]);
  assert.equal(svg.match(/<g\b/g).length,svg.match(/<\/g>/g).length);
  if (id === 'echo') continue;
  const palette = {};
  css.walkRules('.arc-hub .arc-card.g-'+id, rule => rule.walkDecls(d=>{palette[d.prop]=d.value}));
  for (const key of ['zenith','horizon','glow','base','edge']) assert.match(palette['--'+key+'190'],/^#[0-9a-f]{6}$/);
  const base = palette['--base190'];
  const [r,g,b]=base.slice(1).match(/../g).map(v=>parseInt(v,16)/255)
    .map(c=>c<=.04045 ? c/12.92 : ((c+.055)/1.055)**2.4);
  assert.ok(1.05/(r*.2126+g*.7152+b*.0722+.05)>7);
  colors.add(base);
}
assert.equal(scenes.size,7);
assert.equal(colors.size,6);

let animations = 0;
css.walkDecls(d=>{
  assert.doesNotMatch(d.prop, /^(?:margin|padding|height|width|grid|gap|font|filter)/);
  if(!/^animation/.test(d.prop))return;
  const scopes = [];
  for(let p=d.parent;p;p=p.parent)if(p.params)scopes.push(p.params);
  assert.ok(scopes.some(item=>item.includes('prefers-reduced-motion:no-preference')));
  assert.match(d.parent.selector,/html:not\(\[data-lite\]\)/);
  assert.doesNotMatch(d.value,/infinite/);
  animations++;
});
assert.ok(animations>=3);
console.log('7 illustrated scenes with independent foregrounds, six caption palettes over 7:1, finite optional motion');
