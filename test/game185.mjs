// node test/game185.mjs. Static checks of the mobile skin, not a layout test.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import postcss from 'postcss';

const file = 'src/feat/game185.css';
const root = postcss.parse(readFileSync(file, 'utf8'), {from: file});
assert.match(readFileSync('src/mobile-edition.js', 'utf8'), /import ['"]\.\/feat\/game185\.css['"]/);
const rules = [];
root.walkRules(rule => {
  const {parent} = rule;
  assert.equal(parent.name, 'media');
  const query = /^screen and \(max-width: (\d+)px\)$/.exec(parent.params);
  assert.ok(query && Number(query[1]) < 900, 'mobile screens only');
  for (const selector of rule.selectors) {
    assert.ok(selector.includes('#simba-app[data-mode=play][data-phase=game]'), selector);
    assert.ok(selector.includes('#board-host:not(.view-3d)'), selector);
  }
  rule.walkDecls(({prop, value}) => {
    if (prop === 'animation' || prop === 'filter') assert.equal(value, 'none');
    if (prop === 'content') assert.equal(value, 'none');
    if (/\[data-(target|capture|alert)/.test(rule.selector)) {
      assert.ok(!['display', 'opacity', 'visibility', 'content'].includes(prop), rule.selector);
    }
    assert.doesNotMatch(value, /url\(|\binfinite\b|blur\(/);
  });
  rules.push(rule);
});
const get = (suffix, prop, beach = false) => {
  const rule = rules.find(r => r.selector.endsWith(suffix) && r.selector.startsWith('html[data-theme=beach]') === beach
    && r.nodes.some(n => n.prop === prop));
  assert.ok(rule, suffix + ' ' + prop);
  return rule.nodes.find(n => n.prop === prop).value.trim();
};
const luminance = color => {
  const hex = color.slice(1);
  const long = hex.length === 3 ? [...hex].map(c => c + c).join('') : hex;
  assert.match(long, /^[0-9a-f]{6}$/i);
  const [r, g, b] = long.match(/../g).map(c => parseInt(c, 16) / 255)
    .map(n => n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4);
  return .2126 * r + .7152 * g + .0722 * b;
};
let checks = 0;
function contrast(fg, bg) {
  const a = luminance(fg), b = luminance(bg);
  const ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
  assert.ok(ratio >= 4.5, fg + ' on ' + bg + ' = ' + ratio.toFixed(2));
  checks++;
}
for (const selector of [' .coord:not(:empty)', ' .dark .coord:not(:empty)',
  ' .ctl:disabled', ' .ctl:enabled:active', ' .move-list li:last-child > span:last-child']) {
  contrast(get(selector, 'color'), get(selector, 'background'));
}
for (const beach of [false, true]) {
  const col = ' .board-col:has(> #board-host:not(.view-3d))';
  const turn = get(col, '--turn', beach);
  contrast(get(' .hud.top', '--active'), turn);
  contrast(get(' > .hud:not([hidden])', '--active'), turn);
  contrast(get(' .hud-name .hud-state', 'color'), get(col, '--card', beach));
}
for (const type of ['danger', 'free']) contrast('#fff', get(' .square[data-alert=' + type + ']', '--signal'));
contrast('#fff', get(' .hud-clock.low.run', 'background'));
for (const prop of ['width', 'height']) {
  const size = get(' .square[data-target][data-capture]::after', prop);
  assert.ok(size.endsWith('%') && parseFloat(size) >= 75 && parseFloat(size) < 100,
    'Capture ring must surround a piece without crossing into the next square');
}
assert.equal(get(' > .hud-bubble:not([hidden])', 'grid-area'), 'auto');
assert.equal(get(' > .hud-bubble:not([hidden])', 'position'), 'static');
assert.equal(get(' > .eval-bar', 'grid-area'), '2 / 1 / 3 / 2');
assert.equal(get(' .move-list li > span', 'unicode-bidi'), 'isolate');
console.log('PASS game185:', rules.length, 'scoped rules and', checks, 'text contrast pairs');
