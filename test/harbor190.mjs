import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import postcss from 'postcss';
import {LEVELS, CHAPTERS, DAILY} from '../src/city-levels.js';
import {survey} from '../src/city-rules.js';
import {harbor, districts, connections, clubSign} from '../src/feat/port189.js';
const cx = i => 90 + (i % 8) * 100;
const cy = i => 172 + (7 - (i >> 3)) * 80;
const scene = (i, night, lite, stars) => harbor(i, night, lite, districts(LEVELS, CHAPTERS, stars));
const draw = (state, cell, still) => connections(state, cell, state.all, cx, cy, still);

// All gradients, patterns and SVG fragments resolve inside the one city SVG.
const checkArt = svg => {
  assert.doesNotMatch(svg, /NaN|undefined|https?:|<(?:script|animate|foreignObject|filter|image)\b|\bon\w+=/i);
  const names = [...svg.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  const local = new Set(names);
  assert.equal(names.length, local.size);
  for (const [, key] of svg.matchAll(/(?:href="#|url\(#)([\w-]+)/g)) assert.ok(local.has(key), key);
};
const state = survey(LEVELS[0], LEVELS[0].answer);
const sample = draw(state, LEVELS[0].answer[0][0], false).markup;
assert.match(sample, /class="hm-board" pointer-events="none" aria-hidden="true"/);
assert.match(sample, /translate\(40 132\)/);
assert.match(sample, /width="800" height="640" fill="url\(#hm-paving\)"/);
const views = new Set();
for (const night of [true,false]) for (const lite of [true,false]) for (let i=0; i<4; i++) {
  const stars = {L1:3, L3:2};
  const svg = scene(i, night, lite, stars);
  checkArt(svg + clubSign + sample);
  assert.equal(svg, scene(i, night, lite, stars));
  assert.match(svg, /patternUnits="userSpaceOnUse" width="200" height="160"/);
  assert.deepEqual([...svg.matchAll(/fill="url\(#hm-(stone|turf)\)"/g)].map(m=>m[1]), ['stone','turf','turf','stone']);
  assert.equal(svg.includes('hm-gulls'), !lite);
  assert.equal(svg.includes('port189-ray'), !lite);
  assert.equal(svg.includes('#180f43'), night);
  assert.match(svg, /class="port189-sail"/);
  assert.equal((svg.match(/data-port-lot=/g)||[]).length, LEVELS.length);
  views.add(svg);
}
assert.equal(views.size, 16);
console.log('PASS 16 local harbour variants, aligned 2x2 tile, pooled SVG paints and inert scenery');

let placements=0;
for (const level of [...LEVELS,...DAILY]) {
  const placed=[];
  for (const move of level.answer) {
    placed.push(move);
    const state = survey(level, placed), i = move[0];
    const {markup, delays} = draw(state, i, false);
    assert.equal((markup.match(/#hm-plinth/g)||[]).length, placed.length);
    assert.equal((markup.match(/class="hm-dock"/g)||[]).length, 1);
    const lit = state.reach.get(i).filter(j=>state.happy.get(j));
    assert.deepEqual([...delays.keys()], lit);
    assert.equal((markup.match(/class="hm-package"/g)||[]).length, lit.length);
    assert.equal((markup.match(/class="hm-spark"/g)||[]).length, lit.length);
    for (const j of lit) {
      const ms = delays.get(j);
      assert.ok(markup.includes(`translate(${cx(j)} ${cy(j)})"><use href="#hm-bloom" class="hm-spark" opacity="0" style="animation-delay:${ms}ms"`));
    }
    for (const steady of [draw(state, null, false),draw(state, i, true)]) {
      assert.doesNotMatch(steady.markup, /hm-(?:package|spark|dock)/);
      assert.equal(steady.delays.size, 0);
    }
    placements++;
  }
}
// A town user drops a new house where two services already meet. Send both
// pulses to it, but attach a single timed shimmer to the actual destination.
const town = survey({houses:[9],blocks:{}}, [[8,'tram'],[45,'library']]);
const {markup,delays} = draw(town,9,false);
assert.equal((markup.match(/class="hm-package"/g)||[]).length, 2);
assert.equal((markup.match(/class="hm-spark"/g)||[]).length, 1);
assert.equal(delays.get(9),167);
console.log('PASS', placements, 'placements, town arrivals, lite, motion-off, and redraws');

const css = postcss.parse(readFileSync(new URL('../src/feat/harbor190.css', import.meta.url),'utf8'));
let effects = 0;
css.walkDecls('animation', d => {
  assert.doesNotMatch(d.value,/infinite/);
  assert.match(d.parent.selector,/html:not\(\[data-lite\]\)/);
  assert.match(d.parent.parent.params,/prefers-reduced-motion:\s*no-preference/);
  effects++;
});
assert.ok(effects >= 4);
assert.match(readFileSync(new URL('../src/feat/port189.css',import.meta.url),'utf8'),/@import ['"]\.\/harbor190\.css['"]/);
console.log('PASS', effects, 'finite decorative animations gated by motion and performance settings');
