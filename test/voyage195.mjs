// Node-only controller run. Use a fresh storage wrapper on each restart to
// exercise loading serialized progress, not just the current session cache.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from 'chess.js';
import {LANGS, T, pick} from '../src/content.js';
import {StarKnight} from '../src/feat/star-knight.js';
import {missions, moves195, plan195} from '../src/feat/routes195.js';
import {jumps} from '../src/feat/star-routes.js';

const noop = () => {};
const today = '2026-12-15';
function h(tag, props = {}, ...children) {
  const listeners = new Map();
  const el = {
    tag, props, children, dataset:{}, style:{}, textContent:props.text ?? '',
    getAttribute(k) { return props[k] ?? null; },
    setAttribute(k,v) { props[k] = String(v); },
    removeAttribute(k) { delete props[k]; },
    append(...nodes) { this.children.push(...nodes); },
    replaceChildren(...nodes) { this.children = nodes; this.textContent = ''; },
    remove() { this.removed = true; },
    insertBefore:noop, focus:noop,
    showModal() { this.open = true; }, close() { this.open = false; },
    addEventListener(type,fn) { listeners.set(type,fn); },
    removeEventListener(type,fn) { if (listeners.get(type) === fn) listeners.delete(type); },
    fire(type,target) { listeners.get(type)?.({target}); },
    click() { if (!this.disabled && !this.hidden) props.onclick?.({detail:1}); }
  };
  return el;
}
function fixture(lang, data = new Map(), awards = []) {
  const store = {
    getItem:k => data.get(k) ?? null,
    setItem:(k,v) => data.set(k,String(v))
  };
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:store});
  const dom = {body:h('body'),documentElement:{dataset:{app:'android'}}};
  Object.defineProperty(globalThis,'document',{configurable:true,value:dom});
  const cells = new Map(), host = h('div');
  for (const file of 'abcdefgh') for (const rank of '12345678') {
    const sq = file + rank, el = h('button',{'aria-label':sq});
    el.dataset.square = sq;
    cells.set(sq,el);
  }
  const board = {
    cells, root:h('div'), set:noop, clearMarks:noop, clearArrows:noop,
    xy:s => ['abcdefgh'.indexOf(s[0]),8-Number(s[1])],
    cellOf:e => e.target
  };
  const t = (k,o = {}) => pick(T[k],lang).replace(/\{(\w+)\}/g,(_,key) => o[key]);
  const g = new StarKnight({
    h, t, lang, board, Chess, boardHost:host, app:h('main'), head:h('div'),
    panel:h('div'), $:() => h('div'), today:() => today, sound:{play:noop},
    respect:{add:v => awards.push(v)}
  });
  return {g, cells, data, awards, tap:sq => host.fire('click',cells.get(sq))};
}

// routes195.mjs independently verifies the optimum and counts. Here play
// every such line through StarKnight, including all deviations from its hint.
function lines(r) {
  const paths = [];
  function visit(trail) {
    const plan = plan195(r,trail);
    if (!plan || plan.length + trail.length !== r.budget + 2) return;
    if (plan.length === 1) paths.push(trail);
    else for (const sq of moves195(r,trail)) visit([...trail,sq]);
  }
  visit([r.start]);
  return paths;
}

function find(root, name) {
  if (!root?.props) return [];
  const here = root.props.class?.split(' ').includes('sk195-' + name) ? [root] : [];
  return [...here, ...root.children.flatMap(child => find(child,name))];
}

const paths = missions.map(lines);
const ids = svg => Array.from(svg.matchAll(/\bid="([^"]+)"/g), m => m[1]);

for (const lang of LANGS) {
  test(lang + ' plays all 124 solutions, credits 12 missions and preserves the classic game', () => {
    const legacy = JSON.stringify({stars:{best:3, runs:5, n:5}, echo:{best:2}});
    const {g, cells, tap, awards, data} = fixture(lang,new Map([['simba-arcade',legacy]]));
    const badges = new Set();
    let linesPlayed = 0, firstDenied = 0, flagDenied = 0;
    g.embark(1);
    assert.equal(g.trip,-1);
    g.embark(0);
    for (const [i,r] of missions.entries()) {
      assert.equal(g.trip,i);
      assert.equal(g.book.count(),i);
      assert.deepEqual(g.route,r);
      assert.equal(g.X.app.dataset.skTrip,String(Math.floor(i/3)));
      assert.equal(g.status.textContent,g.tr('mission',i+1));
      assert.ok(g.sky.dataset.name && g.note.textContent);
      badges.add(g.sky.dataset.name);
      g.embark(i+1);
      assert.equal(g.trip,i);
      if (r.first) assert.ok(cells.get(r.first).props['aria-label'].includes(g.tr('one')));
      if (r.last) assert.ok(cells.get(r.last).props['aria-label'].includes(g.tr('flag')));
      assert.ok(paths[i].length >= 2);
      const recent = [];
      for (const [j,path] of paths[i].entries()) {
        if (j) g.reset.click();
        assert.deepEqual(g.trail,[r.start]);
        assert.equal(g.usedHint,false);
        if (!j && i % 2) {
          g.hint();
          assert.ok(g.moves.includes(g.tip));
          assert.equal(cells.get(g.tip).dataset.skHint,'1');
        }
        for (const [k,sq] of path.slice(1).entries()) {
          assert.equal(g.done,false);
          assert.equal(g.rewind,false);
          for (const hit of jumps(g.trail.at(-1),r.blocked)) {
            if (!g.remaining.includes(hit)) continue;
            if (g.remaining.includes(r.first) && hit !== r.first) firstDenied++;
            else if (hit === r.last && g.remaining.length > 1) flagDenied++;
            else continue;
            assert.ok(!g.moves.includes(hit) && !cells.get(hit).dataset.skMove);
            const draft = g.book.draft();
            tap(hit);
            assert.deepEqual(g.trail,path.slice(0,k+1));
            assert.deepEqual(g.book.draft(),draft);
            assert.ok(g.note.textContent);
          }
          assert.equal(cells.get(sq).dataset.skMove,'1');
          tap(sq);
          assert.deepEqual(g.trail,path.slice(0,k+2));
          assert.equal(g.left.textContent,String(r.budget-k-1));
        }
        assert.equal(g.done,true);
        assert.equal(g.next.hidden,false);
        assert.equal(g.book.count(),i+1);
        assert.equal(g.strip.dataset.complete,String((i+1)%3 === 0));
        assert.equal(g.book.draft(),null);
        assert.equal(g.reward,j ? 0 : i%2 ? 2 : 5);
        assert.equal(awards.length,i+1);
        assert.equal(g.book.clean(i),!!j || !(i%2));
        recent.unshift(path);
        assert.deepEqual(g.book.rows(i),recent.slice(0,3));
        assert.match(g.track.innerHTML,/sk195-prize/);
        assert.doesNotMatch(g.track.innerHTML,/undefined|NaN/);
        const paints = [...ids(g.chart.art.innerHTML),...ids(g.track.innerHTML)];
        assert.equal(new Set(paints).size,paints.length,'unique SVG gradient IDs');
        g.undo(); g.hint(); tap(r.start);
        assert.deepEqual(g.trail,path);
        assert.equal(awards.length,i+1);
        linesPlayed++;
      }
      if (i+1 < missions.length) g.next.click();
    }
    assert.equal(linesPlayed,124);
    assert.ok(firstDenied && flagDenied);
    assert.equal(badges.size,4);
    assert.deepEqual(awards,[5,2,5,2,5,2,5,2,5,2,5,2]);
    g.next.click();
    assert.ok(g.atlasDialog.open);
    assert.ok(find(g.atlasDialog,'island').every(b => b.dataset.complete === 'true'));
    assert.equal(data.get('simba-arcade'),legacy);
    g.destroy();
    const reboot = fixture(lang,data,awards).g;
    assert.equal(reboot.book.count(),12);
    assert.equal(reboot.best,3);
    for (const [i,solutions] of paths.entries()) {
      assert.deepEqual(reboot.book.rows(i),solutions.slice(-3).reverse());
      assert.ok(reboot.book.clean(i));
    }
    reboot.destroy();
  });

  test(lang + ' keeps the campaign and daily position when entering and leaving an expedition', () => {
    const {g,awards} = fixture(lang);
    const snapshot = () => ({
      level:g.level, day:g.day, trail:g.trail.slice(), used:g.usedHint,
      route:g.route, remaining:g.remaining.slice(), left:g.left.textContent, best:g.best
    });
    g.hint(); g.play(g.tip);
    const normal = snapshot();
    g.embark(0); g.play('c3'); g.leaveTrip();
    assert.equal(g.trip,-1);
    assert.deepEqual(snapshot(),normal);
    g.toggle();
    assert.equal(g.day,today);
    g.play(g.route.path[1]); g.play(g.route.path[2]);
    const daily = snapshot();
    g.embark(0);
    assert.deepEqual(g.trail,['b1','c3']);
    g.toggle();
    assert.equal(g.trip,0);
    g.play('d5'); g.play('f6');
    assert.equal(g.done,true);
    g.next.click();
    assert.equal(g.trip,1);
    g.play('e3'); // Visible knight jump, blocked by the first star on c3.
    assert.deepEqual(g.trail,['d1']);
    g.play('c3');
    g.leaveTrip();
    assert.equal(g.X.app.dataset.skTrip,undefined);
    assert.deepEqual(snapshot(),daily);
    g.toggle();
    assert.deepEqual(snapshot(),normal);
    assert.equal(g.lastDay,'');
    assert.deepEqual(awards,[5]);
    g.destroy();
  });

  test(lang + ' reloads a detour, undoes after the budget, and retains two distinct solutions', () => {
    const {g, data, awards} = fixture(lang);
    g.embark(0); g.hint(); g.play('c3'); g.play('b1'); g.play('c3');
    assert.equal(g.sky.dataset.state,'out');
    assert.equal(g.rewind,true);
    g.destroy();
    const second = fixture(lang,data,awards).g;
    second.embark(0);
    assert.deepEqual(second.trail,['b1','c3','b1','c3']);
    assert.equal(second.usedHint,true);
    assert.ok(second.rewind && second.light.disabled);
    second.undo(); second.undo();
    assert.equal(second.rewind,false);
    assert.deepEqual(second.book.draft(),{index:0,trail:['b1','c3'],used:true});
    second.hint();
    assert.equal(second.tip,'e4');
    second.play('d5'); second.play('f6');
    assert.equal(second.done,true);
    assert.deepEqual(awards,[2]);
    second.leaveTrip(); second.destroy();
    const third = fixture(lang,data,awards).g;
    third.embark(0);
    assert.equal(third.usedHint,false);
    assert.equal(third.book.clean(0),false);
    third.play('c3'); third.play('e4'); third.play('f6');
    assert.equal(third.reward,0);
    assert.deepEqual(awards,[2]);
    assert.equal(third.book.clean(0),true);
    assert.deepEqual(third.book.rows(0),[['b1','c3','e4','f6'],['b1','c3','d5','f6']]);
    third.destroy();
  });

  test(lang + ' opens the expedition map, previews locked skies and replays both real routes', () => {
    const {g, data, awards} = fixture(lang);
    const all = name => find(g.atlasDialog,name);
    const one = name => {
      const result = all(name);
      assert.equal(result.length,1,name);
      return result[0];
    };
    const enter = () => find(g.X.panel,'enter')[0].click();
    enter();
    assert.equal(g.atlasDialog.open,true);
    assert.equal(g.atlasDialog.props.dir,lang === 'he' ? 'rtl' : 'ltr');
    assert.equal(all('island').length,4);
    assert.equal(all('step').length,3);
    for (const [chapter,tab] of all('island').entries()) {
      tab.click();
      assert.equal(tab.getAttribute('aria-pressed'),'true');
      assert.equal(one('hero').dataset.chapter,String(chapter));
      assert.doesNotMatch(one('scene').innerHTML,/NaN|undefined/);
      for (const [k,b] of all('step').entries()) {
        b.click();
        const locked = chapter*3 + k > 0;
        assert.equal(b.dataset.access,locked ? 'locked' : 'ready');
        assert.equal(one('go').disabled,locked);
        assert.equal(one('score').hidden,true);
        assert.equal(all('route').length,0);
        if (locked) {
          one('go').props.onclick();
          assert.equal(g.trip,-1);
        }
      }
    }
    assert.equal(data.size,0);
    all('island')[0].click();
    const dialog = g.atlasDialog;
    one('go').click();
    assert.ok(dialog.removed);
    assert.equal(g.atlasDialog,null);
    assert.equal(g.trip,0);
    g.play('c3');
    find(g.X.panel,'exit')[0].click();
    enter();
    assert.equal(one('go').textContent,g.tr('resume',1));
    one('go').click();
    assert.deepEqual(g.trail,['b1','c3']);
    g.play('e4'); g.play('f6');
    g.reset.click();
    g.play('c3'); g.play('d5'); g.play('f6');
    const snapshot = new Map(data);
    find(g.note,'see')[0].click();
    const routes = all('route');
    assert.equal(routes.length,2);
    assert.equal(one('coords').props.dir,'ltr');
    assert.equal(one('track').props.dir,'ltr');
    const pictures = new Set();
    for (const [i,row] of g.book.rows(0).entries()) {
      routes[i].click();
      assert.equal(routes[i].getAttribute('aria-pressed'),'true');
      assert.equal(one('coords').textContent,row.join(' → '));
      assert.match(one('track').innerHTML,/sk-galaxy/);
      pictures.add(one('track').innerHTML);
    }
    assert.equal(pictures.size,2);
    one('close').click();
    assert.equal(g.atlasDialog,null);
    assert.deepEqual(data,snapshot);
    assert.deepEqual(awards,[5]);
    g.destroy();
  });
}
