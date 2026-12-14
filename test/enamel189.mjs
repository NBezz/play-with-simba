// Run directly with Node. No browser, DOM package, network or canvas required.
import assert from 'node:assert/strict';
import {enamel189} from '../src/feat/enamel189.js';
import {phoneMove} from '../src/feat/motion188.js';

function element(tag) {
  return {
    tag, childNodes:[], style:{}, dataset:{},
    setAttribute(name,value) { this[name] = value; },
    append(...nodes) {
      for (const n of nodes) {
        n.remove(); n.parentNode = this;
        this.childNodes.push(n);
      }
    },
    remove() {
      if (this.parentNode) this.parentNode.childNodes = this.parentNode.childNodes.filter(n=>n!==this);
      this.parentNode = null;
    },
    animate(frames,opts) {
      assert.ok(!/NaN|Infinity|undefined/.test(JSON.stringify(frames)));
      assert.ok(opts.delay >= 0 && opts.delay + opts.duration <= 580);
      const animation = {finished:Promise.resolve(),cancel(){},frames,opts,el:this};
      log.push(animation);
      return animation;
    },
    classList:{add(){},remove(){}}
  };
}

const defs = element('defs'), symbols = new Map();
const doc = globalThis.document = Object.assign(new EventTarget(), {
  documentElement:{dataset:{}}, getElementById:id=>symbols.get(id),
  createElement:element, createElementNS(ns,tag) { assert.equal(ns,'http://www.w3.org/2000/svg'); return element(tag); }
});
globalThis.window = new EventTarget();
globalThis.matchMedia = ()=>Object.assign(new EventTarget(),{matches:false});
enamel189.apply('enamel');
assert.equal(defs.childNodes.length,0);
for (const c of 'wb') for (const k of 'prnbqk') {
  const s = element('symbol');
  s.append(element('ellipse'),element('standard'),element('real'),element('geo'));
  defs.append(s); symbols.set('pc-'+c+k,s);
}
// Opening the menu on a saved legacy style must not display both sets.
enamel189.apply('classic');
const sample = enamel189.preview();
assert.equal(sample.match(/aria-hidden="true"/g).length,2);
assert.equal(defs.childNodes.length,13);
const gradients = defs.childNodes[12].innerHTML;
for (const id of ['w','b','gold']) assert.ok(gradients.includes('id="en189-'+id+'"'));
assert.deepEqual(['en','ru','he','fr'].map(lang=>enamel189.label(lang)),['Enamel','Эмаль','אמייל','Émail']);
const originals = new Set();
for (const s of symbols.values()) {
  const [old,now] = s.childNodes;
  assert.equal(now.style.display,'none');
  assert.equal(old.style.display,undefined);
  assert.equal(now.class,'ps-enamel');
  assert.match(now.innerHTML,/url\(#en189-gold\)/);
  assert.doesNotMatch(now.innerHTML,/NaN|undefined|<script|<image|https?:/);
  originals.add(now.innerHTML);
}
assert.equal(originals.size,12);
for (const style of ['enamel','club','enamel','classic','neon','enamel','geo','real','enamel']) {
  enamel189.apply(style);
  const selected = style==='enamel';
  for (const s of symbols.values()) {
    assert.equal(s.childNodes.length,2);
    const [old,now] = s.childNodes;
    assert.equal(old.style.display,selected?'none':'');
    assert.equal(now.style.display,selected?'inline':'none');
    assert.deepEqual(old.childNodes.map(x=>x.tag),['ellipse','standard','real','geo']);
    old.childNodes[2].style.display='inline'; // simulate a late image load
    assert.equal(old.style.display,selected?'none':'');
  }
  assert.equal(enamel189.preview(),sample);
  assert.equal(defs.childNodes.length,13);
}

let log;
function flight(code,animate=true,style='enamel',capture=false) {
  log = []; doc.documentElement.dataset.pieces=style;
  const el=element('piece'), layer=element('layer'), victim=element('victim');
  el.dataset.code=code; layer.append(el);
  if (capture) layer.append(victim);
  const board={
    layer,xy:sq=>sq==='a'?[1,4]:[3,3],tf:()=> 'translate(300%,300%)',
    chess:{inCheck:()=>false},run:(node,frames,opts)=>node.animate(frames,opts)
  };
  phoneMove(board,new Map([['b',el]]),[{from:'a',to:'b',el}],[],new Map(capture?[['b',victim]]:[]),new Map(),animate,{play(){}});
  const glints=log.filter(a=>a.el.className?.includes('flight-glints'));
  assert.equal(glints.length,Number(animate && style==='enamel' && (code[1]==='n'||capture)));
  if (glints.length) {
    const motion = log.find(a=>a.el===el);
    assert.equal(glints[0].opts.delay,.78*motion.opts.duration);
    assert.equal(glints[0].frames.at(-1).opacity,0);
  }
  if (!animate) assert.equal(log.length,0);
  else {
    const frames = log.find(a=>a.el===el).frames;
    assert.equal(frames.at(-1).transform,board.tf());
    doc.dispatchEvent(new Event('pause'));
    assert.equal(board.stopFlight,undefined);
  }
  assert.deepEqual(layer.childNodes,[el]);
}
for (const code of ['wn','br','wp','bk','wq','bb']) {
  flight(code); flight(code,false); flight(code,true,'club'); flight(code,true,'enamel',true);
}
console.log('PASS enamel189: 12 silhouettes, 4 labels, 5 legacy sets, late images, glints, reduced motion and interruption');
