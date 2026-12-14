// Offline Node checks only. No browser, native app, or user profile required.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import postcss from 'postcss';
import {nightSky, hop, pickupBurst, horizon} from '../src/feat/cosmos190.js';
import {constellation, skyText, showAtlas} from '../src/feat/galaxy189.js';
import {jumps, routeFor} from '../src/feat/star-routes.js';

const xy = sq => ['abcdefgh'.indexOf(sq[0]),8-Number(sq[1])];

test('five offline skies have a planet, observatory, nebula and single meteor', () => {
  const seen = new Set();
  for (let i=0;i<5;i++) {
    const sky = nightSky(i);
    seen.add(sky);
    assert.equal(sky,nightSky(i));
    for (const cls of ['sk-saturn','sk-observatory','sk-nebula','sk-meteor']) {
      assert.equal(sky.split('class="'+cls+'"').length,2);
    }
    assert.doesNotMatch(sky+horizon+pickupBurst,/\b(?:id|href|on\w+)=|<(?:animate|image|filter|script|foreignObject)\b|NaN|undefined/i);
  }
  assert.equal(seen.size,5);
});

test('all 336 knight wakes share the hop samples and fit the board', () => {
  let count = 0;
  for (const f of 'abcdefgh') for (let r=1;r<=8;r++) for (const dest of jumps(f+r)) {
    count++;
    const [x,y] = xy(f+r), [u,v] = xy(dest);
    const {frames,wake} = hop([x,y],[u,v]);
    const samples = wake.match(/points="([^"]+)"/)[1].split(' ').map(p=>p.split(',').map(Number));
    assert.equal(samples.length,9);
    assert.deepEqual(samples[0],[x*10+5,y*10+5]);
    assert.deepEqual(samples.at(-1),[u*10+5,v*10+5]);
    for (const [i,frame] of frames.entries()) {
      const [,dx,dy] = frame.transform.match(/translate\(([^%]+)%,([^%]+)%\)/);
      assert.ok(Math.abs(u*10+5+dx/10-samples[i][0])<.006);
      assert.ok(Math.abs(v*10+5+dy/10-samples[i][1])<.006);
      assert.ok(samples[i].every(c=>c>=0&&c<=80));
    }
  }
  assert.equal(count,336);
});

test('the trace replays every segment but lights each square only once', () => {
  const paths = [['a1','b3','a1','c2'],...Array.from({length:24},(_,i)=>routeFor('simba',i+1).path)];
  for (const trail of paths) {
    const scene = constellation(trail.map(xy),trail,[trail.at(-1)]);
    const time = Number(scene.match(/--sk-time:(\d+)ms/)[1]);
    assert.ok(time>0 && time<=1800);
    const lights = [...scene.matchAll(/--sk-arrive:(\d+)ms/g)].map(m=>Number(m[1]));
    assert.equal(lights.length,new Set(trail).size);
    assert.equal(lights[0],0);
    assert.equal(lights.at(-1),time);
    const line = scene.match(/class="sk-firefly" points="([^"]+)"/)[1].split(' ');
    assert.equal(line.length,trail.length);
    assert.equal(new Set(line).size,new Set(trail).size);
  }
});

test('every effect is finite, pauses for lite and reduced motion, and uses no timers', () => {
  const css=postcss.parse(readFileSync(new URL('../src/feat/cosmos190.css',import.meta.url),'utf8'));
  const effects = [];
  css.walkDecls('animation',d=>{
    assert.match(d.parent.selector,/html:not\(\[data-lite\]\)/);
    assert.match(d.parent.parent.params,/prefers-reduced-motion:\s*no-preference/);
    assert.doesNotMatch(d.value,/infinite/);
    effects.push(d.value.split(' ')[0]);
  });
  assert.equal(new Set(effects).size,6);
  assert.doesNotMatch(readFileSync(new URL('../src/feat/cosmos190.js',import.meta.url),'utf8'),
    /requestAnimationFrame|setInterval|setTimeout/);
});

test('Atlas replays the player’s alternative solution in all languages without mutating it',()=>{
  const h = (tag,attrs={},...children)=>({tag,attrs,children,dataset:{},
    append(...nodes){ this.children.push(...nodes); },replaceChildren(...nodes){ this.children=nodes; },
    setAttribute(k,v){ attrs[k]=v; },showModal(){ this.open=true; },addEventListener(){}});
  const before = Object.getOwnPropertyDescriptor(globalThis,'document');
  Object.defineProperty(globalThis,'document',{configurable:true,value:{body:h('body')}});
  try {
    const skies = Array.from({length:5},(_,i)=>({label:'sky'+i,art:''}));
    for (const lang of ['ru','he','en','fr']) {
      const trail = ['a2','c3','d5','e7','g6'];
      const saved = '2:'+trail.join('');
      const game={X:{h,t:k=>k,lang,board:{xy}},charts:[saved],best:2,lastDay:'',constellation:skies[0]};
      showAtlas(game,skies);
      const [,preview,caption,menu,help] = game.atlasDialog.children;
      assert.ok(help.attrs.text.includes(skyText(lang,'replay')));
      assert.equal(caption.children[2].attrs.dir,'ltr');
      assert.equal(caption.children[2].attrs.text.replace(/\u00a0/g,' '),trail.join(' → '));
      const initial = preview.innerHTML;
      assert.match(initial,/sk-firefly/);
      menu.children[1].attrs.onclick();
      assert.equal(caption.children.length,2);
      assert.doesNotMatch(preview.innerHTML,/sk-firefly/);
      menu.children[0].attrs.onclick();
      assert.equal(preview.innerHTML,initial);
      assert.deepEqual(game.charts,[saved]);
    }
  } finally {
    if (before) Object.defineProperty(globalThis,'document',before);
    else delete globalThis.document;
  }
});
