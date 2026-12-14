// Run with node test/mobile-privacy.mjs. In-memory Android bridge, no network.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const src = read('src/app.js'), rep = read('src/feat/rep.js');
assert.ok(!rep.includes('window.open(') && rep.includes("shareText(t('pageTitle')"));
assert.match(src, /const X = \{[^\n]*\bshareText\b/);
const piece = (start, end) => {
  const a = src.indexOf(start), b = src.indexOf(end, a);
  assert.ok(a >= 0 && b > a, start);
  return src.slice(a, b);
};
const parts = piece('function grownUpGate(', "if (IN_APP) {\n  document.addEventListener('click'") +
  piece('  const send = P.Share?.share', '  // the bar with the clock');
function fixture(kind) {
  const calls = [], dialogs = [];
  function h(tag, attrs, ...children) {
    return Object.assign(new EventTarget(), attrs, {
      tag, children,
      append(...items) { children.push(...items); },
      showModal() {}, close() { this.dispatchEvent(new Event('close')); }, remove() {}
    });
  }
  const send = async args => { calls.push(args); if (kind === 'failure') throw Error('Cancelled by OS'); };
  const P = {Browser:{open: send}};
  if (kind === 'bridge' || kind === 'failure') P.Share = {share:send};
  const context = {
    P, window:{Capacitor:{Plugins:P}}, navigator:kind === 'browser' ? {share:send} : {},
    h, t:(_, data) => data, lang:'ru', IN_APP:true, DOMException,
    waLink:text=>'https://wa.me/?text='+encodeURIComponent(text),
    document:{body:{append:d=>dialogs.push(d)}}
  };
  vm.runInNewContext(parts,context);
  function answer(correct) {
    const dlg=dialogs.at(-1), {a,b}=dlg.children[1].text;
    dlg.children[2].children.find(n=>(Number(n.children[0])===a*b)===correct).onclick();
  }
  return {context, answer, calls, dialogs};
}
for (const kind of ['bridge','browser']) {
  const {context,answer,calls,dialogs}=fixture(kind);
  const share=()=>context.navigator.share({title:'Game',text:'ok'});
  const no=share(); assert.equal(calls.length,0); answer(false);
  await assert.rejects(no,{name:'AbortError'}); assert.equal(calls.length,0);
  const back=share(); dialogs.at(-1).dispatchEvent(new Event('cancel'));
  await assert.rejects(back,{name:'AbortError'}); assert.equal(calls.length,0);
  const cancel=share(); dialogs.at(-1).children[3].children[0].onclick();
  await assert.rejects(cancel,{name:'AbortError'}); assert.equal(calls.length,0);
  const yes=context.shareText('Rep','test'); assert.equal(dialogs.length,4); assert.equal(calls.length,0);
  answer(true); answer(true); await yes;
  assert.equal(calls.length,1); assert.equal(calls[0].text,'test');
  console.log('PASS',kind,'wrong answer, Back, Cancel, one gate, one dispatch');
}
{
  const {context,answer,calls,dialogs}=fixture('fallback');
  context.shareText('Test','a & b'); answer(false); assert.equal(calls.length,0);
  context.shareText('Test','a & b'); assert.equal(calls.length,0); answer(true);
  assert.equal(dialogs.length,2); assert.equal(calls.length,1);
  assert.equal(calls[0].url,'https://wa.me/?text=a%20%26%20b');
  console.log('PASS WhatsApp fallback opens only after approval');
}
{
  const {context,answer}=fixture('failure');
  const attempt=context.navigator.share({text:'test'}); answer(true);
  await assert.rejects(attempt,/Cancelled by OS/);
  console.log('PASS failed OS share does not report a successful backup');
}
const dir='mobile/android/app/src/main/', manifest=read(dir+'AndroidManifest.xml');
assert.match(manifest,/android:allowBackup="false"/);
assert.match(manifest,/android:fullBackupContent="false"/);
assert.match(manifest,/android:dataExtractionRules="@xml\/data_extraction_rules"/);
const rules=read(dir+'res/xml/data_extraction_rules.xml');
for (const kind of ['cloud-backup','device-transfer']) {
  const section=rules.split('<'+kind+'>')[1].split('</'+kind+'>')[0];
  for (const domain of ['root','file','database','sharedpref','external','device_root','device_file','device_database','device_sharedpref'])
    assert.ok(section.includes('domain="'+domain+'" path="."'),kind+': '+domain);
  console.log('PASS',kind,'storage exclusions');
}
