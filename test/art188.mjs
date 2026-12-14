// No browser or display needed. Check the real controller's decorative layers.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import postcss from 'postcss';
import {Chess} from 'chess.js';
import {StarKnight} from '../src/feat/star-knight.js';

const noop = () => {};
function game() {
  const h = (tag, attrs = {}, ...children) => ({
    attrs, children, style:{}, dataset:{}, append(...c) { this.children.push(...c); },
    replaceChildren(...c) { this.children = c; },
    getAttribute(k) { return this.attrs[k]; }, setAttribute(k,v) { this.attrs[k] = v; },
    insertBefore:noop, remove:noop, addEventListener:noop, removeEventListener:noop
  });
  const cells = new Map();
  for (const f of 'abcdefgh') for (let i=1; i<=8; i++) cells.set(f+i, h('button'));
  const board = {root:h('div'), cells, clearMarks:noop, clearArrows:noop, set:noop,
    xy:s => ['abcdefgh'.indexOf(s[0]),8 - +s[1]], tf:s => s};
  return new StarKnight({board, boardHost:h('div'), Chess, app:h('main'), h, $:() => h('div'),
    head:h('div'), panel:h('div'), sound:{play:noop}, respect:{add:noop}, t:k=>k, today:()=>'2026-12-14'});
}

test('all skies stay local and static during play, undo, hint, and daily resume', () => {
  const old = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {configurable:true, value:{getItem:noop,setItem:noop}});
  try {
    const c = game(), skies = new Set();
    for (const day of [false, true]) for (const n of (day ? [5] : [1,4,7,10,12])) {
      c.open(n, day ? c.X.today() : '');
      const layer = c.sky.children[0];
      assert.equal(c.sky.attrs['aria-hidden'], 'true');
      assert.equal(layer.attrs.class, 'sk-firmament');
      skies.add(layer.innerHTML);
      assert.equal(c.sky.children.length,c.route.stars.length+c.route.blocked.length+3);
      for (const node of c.sky.children) {
        assert.match(node.innerHTML,/^<svg[^>]*viewBox=.*<\/svg>$/s);
        assert.doesNotMatch(node.innerHTML,/\b(?:id|href|on\w+)=|<(?:animate|image|filter|script|foreignObject)\b|NaN|undefined/i);
      }
      const sq = c.route.path[1];
      c.play(c.route.start);
      assert.doesNotMatch(c.track.innerHTML,/sk-arrival/);
      c.play(sq);
      assert.equal(c.track.innerHTML.match(/sk-arrival/g)?.length,1);
      c.undo();
      assert.doesNotMatch(c.track.innerHTML,/sk-arrival/);
      c.hint();
      assert.doesNotMatch(c.track.innerHTML,/sk-arrival/);
      assert.equal(c.sky.children[0],layer);
      for (const dest of c.route.path.slice(1)) c.play(dest);
      assert.equal(c.done,true);
      assert.equal(c.track.innerHTML.match(/sk-arrival/g)?.length,1);
      c.open(n,day ? c.X.today() : '');
      assert.equal(c.sky.children[0].innerHTML,layer.innerHTML);
      assert.doesNotMatch(c.track.innerHTML,/sk-arrival/);
    }
    assert.equal(skies.size,5);
    c.destroy();
  } finally {
    if (old) Object.defineProperty(globalThis,'localStorage',old);
    else delete globalThis.localStorage;
  }
});

test('new motion is finite and gated, decorative surfaces do not catch taps', () => {
  for (const [file,selector] of [['star-knight','.sk-firmament'],['city184','.city-stage::after']]) {
    const css=postcss.parse(readFileSync(new URL('../src/feat/'+file+'.css',import.meta.url),'utf8'));
    let passive=false, effects=0;
    css.walkDecls(d => {
      if (d.prop==='pointer-events' && d.value==='none' && d.parent.selectors.includes(selector)) passive=true;
      if (d.prop!=='animation') return;
      assert.doesNotMatch(d.value,/infinite/);
      if (!/sk-landing|city\w+188/.test(d.value)) return;
      effects++;
      assert.match(d.parent.selector,/html:not\(\[data-lite\]\)/);
      assert.match(d.parent.parent.params,/prefers-reduced-motion:\s*no-preference/);
    });
    assert.ok(passive && effects>0,file);
  }
});
