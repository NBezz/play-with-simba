// Run locally with Node. All of the progression comes from the existing story record.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CHAPTERS, LEVELS, DAILY} from '../src/city-levels.js';
import {survey} from '../src/city-rules.js';
import {merge} from '../src/transfer.js';
import {clubSign, harbor, districts, portBadge, connections, illuminate} from '../src/feat/port189.js';

const progress = stars => districts(LEVELS, CHAPTERS, stars);
const lit = blocks => blocks.flatMap(b => b.lots).filter(l => l.lit).length;
const save = stars => ({'simba-city': {stars}});
const stars = {};
for (const [i, level] of LEVELS.entries()) {
  assert.equal(lit(progress(stars)),i);
  stars[level.id]=1;
  const blocks=progress(stars);
  assert.equal(lit(blocks),i+1);
  assert.equal(blocks.filter(b=>b.complete).length,new Set(LEVELS.slice(0,i+1).map(l=>l.ch)).size - Number(level.ch===LEVELS[i+1]?.ch));
  stars[level.id]=3;
  assert.deepEqual(progress(stars),blocks);
}
assert.equal(progress(stars).filter(b=>b.complete).length,7);
assert.equal(lit(progress({L1:'bogus',L2:0,L3:4,L4:1.5,D1:3})),0);
const imported=merge(save({L1:2,L2:1}),save({L1:3,L3:3,L4:1}))['simba-city'];
assert.equal(lit(progress(imported.stars)),4);
assert.equal(progress(imported.stars)[0].complete,true);
console.log('PASS one skyline light per story level, 7 districts, replay, malformed and imported progress');

const h=(tag,props,...children)=>({tag,props,children});
const titles=new Set();
for(const lang of ['en','ru','he','fr']){
  const card=portBadge(h,lang,progress(imported.stars));
  const [caption,rail,help]=card.children;
  titles.add(caption.children[0]);
  assert.equal(caption.children.at(-1).props.dir,'ltr');
  assert.equal(caption.children.at(-1).props.text,'1 / 7');
  assert.equal(rail.children.length,7);
  assert.equal(rail.children.flatMap(x=>x.children).filter(e=>e.props.class==='lit').length,4);
  assert.ok(help.props.text.length>8);
}
assert.equal(titles.size,4);
assert.match(clubSign,/TSAMERET-DUNA/);
assert.match(clubSign,/pointer-events="none"/);
for(const night of [true,false])for(const lite of [true,false])for(let seed=0;seed<4;seed++){
  const svg=harbor(seed,night,lite,progress(stars));
  assert.equal((svg.match(/data-port-lot=/g)||[]).length,28);
  assert.equal(svg.includes('port189-ray'),!lite);
  assert.equal(svg.includes('#180f43'),night);
  assert.doesNotMatch(svg,/undefined|NaN|https?:/);
}
const dock = (stars, lite=false) => harbor(1, true, lite, progress(stars));
const first = Object.fromEntries(LEVELS.filter(l=>l.ch===CHAPTERS[0]).map(l=>[l.id,3]));
assert.match(clubSign,/port189-tram/);
assert.doesNotMatch(dock({L1:2,L2:1,L3:3}),/data-port-park/);
assert.match(dock(first),/data-port-park="open" data-port-ride="once"/);
assert.doesNotMatch(dock(first),/data-port-ride/);
assert.match(dock(stars),/data-port-park="open"/);
assert.doesNotMatch(dock({}),/data-port-park/);
assert.doesNotMatch(dock(first,true),/data-port-ride/);
assert.match(dock(first,true),/data-port-park="open"/);
console.log('PASS first district tram and park, one ride, static on redraw and lite');
console.log('PASS 4 languages, 16 local harbour views, waterfront sign and non-interactive layers');

const x=i=>(i%8)*100+90,y=i=>172+(7-(i>>3))*80;
let checked=0;
for(const level of [...LEVELS,...DAILY]) {
  const moves=[];
  for (const placed of level.answer) {
    moves.push(placed);
    const state=survey(level,moves),fresh=placed[0];
    for(const still of [false,true]){
      const {markup,delays}=connections(state,fresh,state.all,x,y,still);
      const expected=new Set();
      for(const [from] of moves) for(const to of level.houses) {
        if(state.happy.get(to) && state.reach.get(from).includes(to) && (state.all || from===fresh)) {
          expected.add(from+'-'+to);
          if(from===fresh && !still) assert.ok(delays.get(to)>0 && delays.get(to)<=380);
        }
      }
      assert.deepEqual(new Set([...markup.matchAll(/data-port-link="([\d-]+)"/g)].map(m=>m[1])),expected);
      if(still){assert.equal(delays.size,0);assert.doesNotMatch(markup,/port189-arrive/)}
      checked++;
    }
  }
}
const town={houses:[32,48,4],blocks:{24:'palm'}};
let state=survey(town,[[0,'tram']]);
assert.doesNotMatch(connections(state,0,false,x,y,false).markup,/data-port-link="0-(32|48)"/);
assert.match(connections(state,4,false,x,y,false).markup,/data-port-link="0-4"/);
assert.equal(connections(state,null,false,x,y,false).delays.size,0);
assert.match(illuminate('lit','off',200),/^lit<g .*opacity="0".*200ms.*>off<\/g>$/);
const css=readFileSync(new URL('../src/feat/port189.css',import.meta.url),'utf8');
assert.doesNotMatch(css,/infinite|filter:/);
assert.match(css,/prefers-reduced-motion: no-preference/);
assert.match(css,/html:not\(\[data-lite\]\)/);
console.log('PASS',checked,'lighting states, service links, free town blockers, static frame and reduced motion');
