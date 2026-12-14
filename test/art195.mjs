import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import postcss from 'postcss';
import {crest195,panorama195} from '../src/feat/art195.js';

test('four offline emblems and coast panoramas can coexist on the same screen',()=>{
  const ids=new Set(), silhouettes=new Set();
  for(let repeat=0;repeat<2;repeat++) for(let i=0;i<4;i++){
    const emblem=crest195(i), scene=panorama195(i);
    assert.doesNotMatch(emblem,/<svg/);
    assert.match(scene,/^<svg [^>]*viewBox="0 0 340 135"/);
    const geometry=emblem.replace(/sk195-art-[0-9]+-/g,'sky-');
    silhouettes.add(geometry);
    assert.ok(scene.replace(/sk195-art-[0-9]+-/g,'sky-').includes(geometry));
    for(const svg of [emblem,scene]){
      assert.doesNotMatch(svg,/<(?:foreignObject|text|filter|image|animate|script|style)\b|\b(?:href|on\w+)=|NaN|undefined|url\((?!#)/i);
      const local=new Set();
      for(const [,id] of svg.matchAll(/\bid="([^"]+)"/g)){
        assert.ok(!ids.has(id),id);
        ids.add(id);
        local.add(id);
      }
      for(const [,paint] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(local.has(paint),paint);
    }
  }
  assert.equal(silhouettes.size,4);
});

test('all four horizon tracks use legal knight jumps, including the last segment',()=>{
  const tracks=new Set();
  for(let i=0;i<4;i++){
    const line=panorama195(i).match(/<polyline points="([^"]+)"/)[1];
    tracks.add(line);
    const xy=line.split(' ').map(p=>p.split(',').map(Number));
    assert.ok(xy.length>=8);
    for(let j=1;j<xy.length;j++){
      const [x,y]=xy[j], [a,b]=xy[j-1];
      assert.ok(x>=170 && x<340 && y>0 && y<100);
      const distances=[Math.abs(x-a),Math.abs(y-b)].sort((u,v)=>u-v);
      assert.deepEqual(distances,[12,24]);
    }
  }
  assert.equal(tracks.size,4);
});

test('finite CSS effects opt out on reduced motion and on manual or automatic lite',()=>{
  const styles=postcss.parse(readFileSync(new URL('../src/feat/art195.css',import.meta.url),'utf8'));
  const effects=new Set(), frames=new Set();
  styles.walkAtRules('keyframes',d=>frames.add(d.params));
  styles.walkDecls(/^animation/,d=>{
    assert.equal(d.prop,'animation');
    assert.doesNotMatch(d.value,/infinite/);
    assert.equal(d.parent.parent.params,'(prefers-reduced-motion:no-preference)');
    assert.match(d.parent.selector,/^html:not\(\[data-lite\]\) \.sk195-art-/);
    effects.add(d.value.split(' ')[0]);
  });
  assert.deepEqual(effects,frames);
  assert.equal(effects.size,6);
});
