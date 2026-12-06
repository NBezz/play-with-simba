// The coach's signature on a homework link, without a server. The coach's device makes a key pair (ECDSA P-256,
// the browser's own cryptography). The private half never leaves that device; the public half is a short line the
// club adds to the game (src/coach-keys.js). A link signed with the private half shows as "checked: from the club's
// coach" on every pupil's device; a link without a signature, or with one that fits no known key, shows as
// somebody's link. A signature cannot be copied onto another set: it covers the set's whole code.
const b64 = bytes => { let s = ''; for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64 = code => Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const CURVE = {name: 'ECDSA', namedCurve: 'P-256'}, HOW = {name: 'ECDSA', hash: 'SHA-256'};
const bytesOf = code => new TextEncoder().encode('simba-hw:' + code);
export const SIG_RE = /^[A-Za-z0-9_-]{80,90}$/, KEY_RE = /^[A-Za-z0-9_-]{85,90}$/;
export const canSign = () => !!globalThis.crypto?.subtle;

export async function makeKey() {
  const k = await crypto.subtle.generateKey(CURVE, true, ['sign', 'verify']);
  return {priv: await crypto.subtle.exportKey('jwk', k.privateKey), pub: b64(await crypto.subtle.exportKey('raw', k.publicKey))};
}
export async function sign(code, priv) {
  const k = await crypto.subtle.importKey('jwk', priv, CURVE, false, ['sign']);
  return b64(await crypto.subtle.sign(HOW, k, bytesOf(code)));
}
export async function verify(code, sig, pub) {
  try {
    if (!SIG_RE.test(sig) || !KEY_RE.test(pub)) return false;
    const k = await crypto.subtle.importKey('raw', unb64(pub), CURVE, false, ['verify']);
    return await crypto.subtle.verify(HOW, k, unb64(sig), bytesOf(code));
  } catch { return false; }
}
// which of the known keys signed this code: the key's entry, or null
export async function signer(code, sig, keys) {
  for (const k of keys) if (k && typeof k.key === 'string' && await verify(code, sig, k.key)) return k;
  return null;
}
