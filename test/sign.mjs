// The coach's signature (src/sign.js): a signed code is accepted only whole, only with its own signature, only for a known key.
import {makeKey, sign, verify, signer, SIG_RE, KEY_RE} from '../src/sign.js';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
const a = await makeKey(), b = await makeKey();
ok(KEY_RE.test(a.pub), 'public line shape ' + a.pub.length);
const code = 'eyJ0IjoiTWF0ZSBpbiAxIiwicCI6WyI2azEvNXBwcC84LzgvOC84LzgvUjVLMSB3IG0xIl19';
const sig = await sign(code, a.priv);
ok(SIG_RE.test(sig), 'signature shape ' + sig.length);
ok(await verify(code, sig, a.pub), 'own signature fits');
ok(!(await verify(code + 'A', sig, a.pub)), 'a changed code does not fit');
ok(!(await verify(code, sig, b.pub)), 'another key does not fit');
ok(!(await verify(code, sig.slice(0, -2) + 'AA', a.pub)), 'a changed signature does not fit');
ok(!(await verify(code, '', a.pub)) && !(await verify(code, sig, 'junk')), 'junk is refused quietly');
const keys = [{name: ['B', 'Б', 'ב', 'B'], key: b.pub}, {name: ['A', 'А', 'א', 'A'], key: a.pub}];
ok((await signer(code, sig, keys))?.name[0] === 'A', 'the right coach is found');
ok((await signer(code, sig, [keys[0]])) === null && (await signer(code, sig, [])) === null, 'an unknown signer is nobody');
// the private half must not be among the things a progress link carries
const {SYNC_KEYS} = await import('../src/transfer.js');
ok(!SYNC_KEYS.includes('simba-coach-key'), 'the key never travels in a progress link');
console.log(bad ? `sign: ${bad} failed` : 'sign: all checks passed'); process.exit(bad ? 1 : 0);
