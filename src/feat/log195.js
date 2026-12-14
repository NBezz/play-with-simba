// A separate, device-local journal. No clock, player ID or legacy arcade writes.
// A completed mission stores [unassisted proof or '', newest, previous, oldest].
// Keep the proof even after three different assisted routes replace that run.
import {missions, plan195, valid195} from './routes195.js';

const key = 'simba-expeditions-195';
const privateStore = {};
const sessions = new WeakMap();
const empty = () => ({runs:[], draft:null});
const valid = i => Number.isInteger(i) && i >= 0 && i < missions.length;
const open = (data,i) => valid(i) && i <= data.runs.length;
const unpack = path => path.match(/../g);

function checked(i, path, complete) {
  const route = missions[i];
  const limit = (route.budget + 1) * 2;
  if (typeof path !== 'string' || path.length > limit || (complete && path.length !== limit) ||
      !/^(?:[a-h][1-8])+$/.test(path)) return false;
  // Validate the real jump order, including the first/last beacons. Detours
  // survive in a draft so that even a player out of moves can still undo.
  const trail = unpack(path);
  if (route.stars.every(sq => trail.includes(sq)) !== complete) return false;
  return complete ? plan195(route,trail)?.length === 1 : valid195(route,trail);
}

function encode(i, trail, used, complete) {
  if (typeof used !== 'boolean' || !Array.isArray(trail) ||
      !trail.length || trail.length > missions[i].budget + 1) return;
  let path = '';
  for (let n=0; n<trail.length; n++) {
    const sq = trail[n];
    if (typeof sq !== 'string' || sq.length !== 2) return;
    path += sq;
  }
  if (checked(i, path, complete)) return path;
}

function combine(newer, older = []) {
  const routes = new Set([...newer.slice(1), ...older.slice(1)]);
  return [newer[0] || older[0] || '', ...Array.from(routes).slice(0,3)];
}

function decode(raw) {
  const data = empty();
  if (typeof raw !== 'string' || raw.length > 4096) return data;
  let saved;
  try { saved = JSON.parse(raw); } catch { return data; }
  if (!Array.isArray(saved?.runs)) return data;
  for (let i=0; i<missions.length; i++) {
    const entry = saved.runs[i];
    if (!Array.isArray(entry)) break;
    const routes = entry.slice(1,4).filter(r => checked(i,r,true));
    if (!routes.length) break; // Never unlock a mission across a gap.
    const proof = routes.includes(entry[0]) || checked(i,entry[0],true) ? entry[0] : '';
    data.runs.push(combine([proof, ...routes]));
  }
  if (Array.isArray(saved.draft)) {
    const [i, path, used] = saved.draft;
    if (open(data,i) && typeof used === 'boolean' && checked(i,path,false)) data.draft = [i,path,used];
  }
  return data;
}

export function log195() {
  let store;
  try { store = localStorage; } catch {}
  if (!store || typeof store !== 'object') store = privateStore;
  // A recreated game controller sees earlier wins even with blocked storage.
  if (!sessions.has(store)) sessions.set(store, {data:empty()});
  const cache = sessions.get(store);

  function read() {
    let raw;
    try { raw = store.getItem(key); cache.blocked = false; }
    catch { cache.blocked = true; return cache.data; }
    if (raw !== cache.raw) {
      const incoming = decode(raw);
      // If another tab wrote while persistence failed, retain the valid
      // in-memory routes as well as the other tab's newly unlocked missions.
      if (cache.pending) {
        cache.data.runs.forEach((run,i) => { incoming.runs[i] = combine(run,incoming.runs[i]); });
        incoming.draft = cache.data.draft;
      }
      cache.data = incoming;
      cache.raw = raw;
    }
    return cache.data;
  }
  function write() {
    const raw = JSON.stringify(cache.data);
    cache.pending = raw !== cache.raw;
    if (!cache.pending || cache.blocked) return;
    try {
      store.setItem(key,raw);
      cache.raw = raw;
      cache.pending = false;
    } catch {}
  }
  return {
    count: () => read().runs.length,
    unlocked: i => open(read(),i),
    rows(i) { return valid(i) ? read().runs[i]?.slice(1).map(unpack) || [] : []; },
    clean(i) { return valid(i) && !!read().runs[i]?.[0]; },
    draft() {
      const d = read().draft;
      return d && {index:d[0], trail:unpack(d[1]), used:d[2]};
    },
    save(i,trail,used) {
      const data = read();
      if (!open(data,i)) return false;
      const path = encode(i,trail,used,false);
      if (!path) return false;
      data.draft = [i,path,used];
      write();
      return true;
    },
    finish(i,trail,used) {
      const data = read();
      if (!open(data,i)) return false;
      const path = encode(i,trail,used,true);
      if (!path) return false;
      const fresh = i === data.runs.length;
      data.runs[i] = combine([used ? '' : path, path],data.runs[i]);
      if (data.draft?.[0] === i) data.draft = null;
      write();
      return fresh;
    }
  };
}
