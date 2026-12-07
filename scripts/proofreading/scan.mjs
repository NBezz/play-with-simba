// Every text of the game, in the order en · ru · he · fr, found as [en, ru, he, fr] arrays in the source files.
import fs from 'fs'; import path from 'path';
import * as acorn from 'acorn'; import * as walk from 'acorn-walk';
const ROOT = '/home/claude/play-with-simba/src';
const EXTRA = ['../scripts/privacy.mjs', '../scripts/pages.mjs'];
const files = [...EXTRA, ...fs.readdirSync(ROOT).filter(f => f.endsWith('.js')).map(f => f), ...fs.readdirSync(ROOT + '/feat').filter(f => f.endsWith('.js')).map(f => 'feat/' + f)];
const CYR = /[А-Яа-яЁё]/, HEB = /[֐-׿]/;
const str = n => n.type === 'Literal' && typeof n.value === 'string' ? n.value
  : n.type === 'TemplateLiteral' ? n.quasis.map((q, i) => q.value.cooked + (i < n.expressions.length ? '{…}' : '')).join('') : null;
const out = [], seen = new Set();
for (const f of files) {
  const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
  let ast; try { ast = acorn.parse(src, {ecmaVersion: 'latest', sourceType: 'module', locations: true}); } catch (e) { console.log('skip', f, e.message); continue; }
  walk.fullAncestor(ast, (node, anc) => {
    const isCall = node.type === 'CallExpression' && node.arguments.length === 4;
    if (!isCall && (node.type !== 'ArrayExpression' || node.elements.length !== 4)) return;
    if (isCall) node = {...node, elements: node.arguments};
    let texts = node.elements.map(e => e && str(e));
    let rows = null;
    if (texts.every(t => t != null)) rows = [texts];
    else if (node.elements.every(e => e && e.type === 'ArrayExpression')) {   // lists per language
      const lists = node.elements.map(e => e.elements.map(x => x && str(x)));
      if (lists.every(l => l.every(t => t != null)) && new Set(lists.map(l => l.length)).size === 1)
        rows = lists[0].map((_, i) => lists.map(l => l[i]));
    }
    if (!rows) return;
    // the name it lives under: the nearest property keys or variable names above it
    const names = [];
    for (const a of anc) {
      if (a.type === 'Property' && a.key) names.push(a.key.name || a.key.value);
      if (a.type === 'VariableDeclarator' && a.id.name) names.push(a.id.name);
    }
    for (const r of rows) {
      if (!(CYR.test(r[1]) || HEB.test(r[2]))) continue;
      const key = r.join('\u0001'); if (seen.has(key)) continue; seen.add(key);
      out.push({file: f, line: node.loc.start.line, name: names.filter(Boolean).join('.'), texts: r});
    }
  });
}
fs.writeFileSync('/tmp/proof/strings.json', JSON.stringify(out, null, 1));
const by = {}; for (const o of out) by[o.file] = (by[o.file] || 0) + 1;
console.log(out.length, by);
const chars = [0, 1, 2, 3].map(i => out.reduce((s, o) => s + o.texts[i].length, 0)); console.log('chars per language', chars);
