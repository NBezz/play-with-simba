// Safe without a display. These checks do not substitute for real device layout tests.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import postcss from 'postcss';
import {arcadeArt} from '../src/feat/arcade-art.js';
import {T, LANGS} from '../src/content.js';

const games = {
  echo: ['echoTitle', 'echoSub'], stars: ['skTitle', 'skSub'], city: ['cityTitle', 'cityStart'],
  eye: ['arcEye', 'arcEyeSub'], mate: ['arcMate', 'arcMateSub'],
  coord: ['arcCoord', 'arcCoordSub'], color: ['arcColor', 'arcColorSub']
};
const css = postcss.parse(readFileSync(new URL('../src/feat/arcade184.css', import.meta.url), 'utf8'));
const styles = selector => {
  const properties = {};
  css.walkRules(selector, rule => rule.walkDecls(d => { properties[d.prop] = d.value; }));
  return properties;
};
function luminance(hex) {
  assert.match(hex, /^#[\da-f]{6}$/i);
  const channels = hex.slice(1).match(/../g).map(channel => parseInt(channel, 16) / 255);
  const [r, g, b] = channels.map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return .2126 * r + .7152 * g + .0722 * b;
}
const idSet = new Set(), foregrounds = new Set();
let bytes = 0, lowestContrast = Infinity;
for (const [g, strings] of Object.entries(games)) {
  for (const k of strings) {
    assert.equal(T[k].length, LANGS.length);
    for (const label of T[k]) assert.ok(label.trim(), 'Missing text for ' + k);
  }
  // Both menu instances can be in the DOM at once. Local paint references
  // must resolve even after the other instance is removed.
  for (let pass = 0; pass < 2; pass++) {
    const svg = arcadeArt(g);
    assert.match(svg, /^<svg .*aria-hidden="true".*focusable="false".*<\/svg>$/s);
    assert.doesNotMatch(svg, /<(?:image|filter|animate|script|foreignObject|text)\b|\shref=|\son\w+=|NaN|undefined/i);
    const defs = [...svg.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
    const refs = new Set([...svg.matchAll(/url\(#([^)]+)\)/g)].map(m => m[1]));
    assert.deepEqual(new Set(defs), refs);
    for (const id of defs) {
      assert.ok(!idSet.has(id), 'Duplicate SVG paint id ' + id);
      idSet.add(id);
    }
    if (!pass) {
      bytes += Buffer.byteLength(svg);
      foregrounds.add(svg.split('</defs>')[1].replace(/url\(#[^)]+\)/g, 'paint'));
    }
  }
  const base = styles('.arc-hub .arc-card.g-' + g)['--arc-shade'];
  for (const part of ['strong', 'small', '.arc-best']) {
    const ink = styles('.arc-hub .arc-card ' + part).color.replace(/^#fff$/, '#ffffff');
    const ratio = (luminance(ink) + .05) / (luminance(base) + .05);
    assert.ok(ratio >= 4.5, g + ' ' + part + ' contrast against the base colour');
    lowestContrast = Math.min(lowestContrast, ratio);
  }
}
assert.equal(foregrounds.size, 7);
assert.ok(bytes < 20 * 1024, 'Keep menu illustrations under 20 KiB');
for (const g of ['unknown', 'constructor', '__proto__', '<script>']) assert.equal(arcadeArt(g), '');
const compact = styles('.mini-dialog .arc-card small:not(.arc-best)');
assert.equal(compact.position, 'absolute');
assert.notEqual(compact.display, 'none');
assert.notEqual(compact.visibility, 'hidden');
css.walkDecls(d => {
  if (/animation/.test(d.prop)) assert.doesNotMatch(d.value, /infinite/);
  if (d.prop === 'filter') assert.equal(d.value, 'none');
});
console.log('7 arcade illustrations, %d bytes, %d independent paint IDs, minimum base contrast %s:1',
  bytes, idSet.size, lowestContrast.toFixed(2));
