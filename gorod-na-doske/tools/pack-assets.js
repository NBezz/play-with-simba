// Упаковывает модели CC0 (KayKit .gltf, Kenney .glb) в один assets.json: наборы {texture, models}.
// Поддерживает TRS-преобразования узлов; скиннинг игнорируется (берётся поза привязки).
const fs = require('fs'), path = require('path');
const SRC = path.join(__dirname, '../assets/source');
const PACKS = {
  kk: { tex: SRC + '/kaykit/citybits_texture.png', dir: SRC + '/kaykit', ext: '.gltf', names: ['streetlight', 'bench', 'bush', 'car_taxi', 'car_sedan', 'car_hatchback', 'car_stationwagon', 'car_police', 'firehydrant', 'trash_A', 'road_straight', 'road_corner'] },
  kx: { tex: SRC + '/kaykit-extra/citybits_texture.png', dir: SRC + '/kaykit-extra', ext: '.gltf', names: ['tree_A', 'tree_B', 'tree_C', 'tree_D', 'tree_E', 'bush_A', 'bush_B', 'bush_C', 'streetlight_old_single', 'road_straight_crossing', 'park_base_decorated_trees', 'park_base_decorated_bushes'] },
  wc: { tex: SRC + '/kenney-watercraft/colormap.png', dir: SRC + '/kenney-watercraft', ext: '.glb', names: ['boat-sail-a', 'boat-sail-b', 'boat-fishing-small', 'buoy-flag', 'boat-row-small'] },
  bg: { tex: SRC + '/kaykit-boardgame/boardgame_bits_texture.png', dir: SRC + '/kaykit-boardgame', ext: '.gltf', names: ['white', 'black'].flatMap((c) => ['king', 'queen', 'rook', 'bishop', 'knight', 'pawn'].map((n) => 'chess_' + c + '_' + n)).concat(['coin_gold', 'coin_silver', 'flag_A_yellow', 'flag_A_red']) },
  fo: { tex: SRC + '/kaykit-forest/forest_texture.png', dir: SRC + '/kaykit-forest', ext: '_Color1.gltf', names: ['Tree_1_A', 'Tree_2_B', 'Tree_2_D', 'Tree_3_A', 'Tree_4_B', 'Tree_5_B', 'Tree_6_A', 'Tree_7_B', 'Bush_1_C', 'Bush_2_D', 'Bush_3_A', 'Bush_4_E', 'Rock_1_D', 'Rock_1_J', 'Rock_2_C', 'Rock_3_F', 'Rock_3_M', 'Rock_5_C', 'Grass_1_B', 'Grass_2_C', 'Hill_4x4x2', 'Hill_8x4x2', 'Hill_12x6x2'] },
  pt: { tex: SRC + '/kenney-pets/colormap.png', dir: SRC + '/kenney-pets', ext: '.glb', names: ['animal-cat', 'animal-dog', 'animal-bunny', 'animal-chick', 'animal-parrot'] },
  co: { tex: SRC + '/kenney-coaster/colormap.png', dir: SRC + '/kenney-coaster', ext: '.glb', names: ['stall-food', 'stall-drinks', 'park-entrance', 'flowers', 'coaster-train-front', 'coaster-train'] },
  tr: { tex: SRC + '/kenney-train/colormap.png', dir: SRC + '/kenney-train', ext: '.glb', names: ['train-tram-classic', 'train-tram-modern'] },
  ch: { tex: SRC + '/kenney-characters/colormap.png', dir: SRC + '/kenney-characters', ext: '.glb', names: ['character-female-a', 'character-male-c', 'character-female-d', 'character-male-e', 'wheelchair'] }
};
const CT = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
function load(file) {
  if (file.endsWith('.glb')) {
    const b = fs.readFileSync(file); let o = 12, json, bin;
    while (o < b.length) { const len = b.readUInt32LE(o), type = b.readUInt32LE(o + 4), chunk = b.subarray(o + 8, o + 8 + len); if (type === 0x4e4f534a) json = JSON.parse(chunk.toString('utf8')); else bin = chunk; o += 8 + len; }
    return { g: json, bins: [bin] };
  }
  const g = JSON.parse(fs.readFileSync(file, 'utf8'));
  return { g, bins: g.buffers.map((x) => fs.readFileSync(path.join(path.dirname(file), x.uri))) };
}
function acc(g, bins, i) {
  const a = g.accessors[i], bv = g.bufferViews[a.bufferView], C = CT[a.componentType], n = NC[a.type], es = C.BYTES_PER_ELEMENT;
  const buf = bins[bv.buffer || 0], off = (bv.byteOffset || 0) + (a.byteOffset || 0), stride = bv.byteStride || n * es;
  const out = new C(a.count * n);
  for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) { const p = off + k * stride + c * es; out[k * n + c] = es === 4 ? (C === Float32Array ? buf.readFloatLE(p) : buf.readUInt32LE(p)) : es === 2 ? buf.readUInt16LE(p) : buf.readUInt8(p); }
  return out;
}
// матрицы 4x4 (column-major)
const mul = (a, b) => { const r = new Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return r; };
function trs(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1], [tx, ty, tz] = n.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0, 2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0, 2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, tx, ty, tz, 1];
}
const b64 = (ta) => Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength).toString('base64');
const out = { license: 'KayKit City Builder Bits 1.0 (+EXTRA), Board Game Bits 1.0, Forest Nature Pack 1.0 EXTRA by Kay Lousberg, CC0 1.0; Kenney Cube Pets, Coaster Kit, Train Kit, Watercraft Pack, Mini Characters (kenney.nl), CC0 1.0', packs: {} };
for (const [pk, P] of Object.entries(PACKS)) {
  const pack = { texture: 'data:image/png;base64,' + fs.readFileSync(P.tex).toString('base64'), models: {} };
  for (const name of P.names) {
    const { g, bins } = load(path.join(P.dir, name + P.ext)); const parts = [];
    const walk = (ni, M) => {
      const nd = g.nodes[ni], W = mul(M, trs(nd));
      if (nd.mesh !== undefined) for (const pr of g.meshes[nd.mesh].primitives) {
        const pos = acc(g, bins, pr.attributes.POSITION), nor = acc(g, bins, pr.attributes.NORMAL), uv = acc(g, bins, pr.attributes.TEXCOORD_0);
        const skinned = nd.skin !== undefined; const T = skinned ? [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] : W;
        for (let i = 0; i < pos.length; i += 3) { const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]]; pos[i] = T[0] * x + T[4] * y + T[8] * z + T[12]; pos[i + 1] = T[1] * x + T[5] * y + T[9] * z + T[13]; pos[i + 2] = T[2] * x + T[6] * y + T[10] * z + T[14]; const [a, bb, c] = [nor[i], nor[i + 1], nor[i + 2]]; const nx = T[0] * a + T[4] * bb + T[8] * c, ny = T[1] * a + T[5] * bb + T[9] * c, nz = T[2] * a + T[6] * bb + T[10] * c, l = Math.hypot(nx, ny, nz) || 1; nor[i] = nx / l; nor[i + 1] = ny / l; nor[i + 2] = nz / l; }
        const idx = pr.indices !== undefined ? acc(g, bins, pr.indices) : null;
        parts.push({ p: b64(pos), n: b64(nor), u: b64(uv), i: idx ? b64(idx instanceof Uint32Array ? idx : Uint16Array.from(idx)) : null, i32: idx instanceof Uint32Array });
      }
      (nd.children || []).forEach((c) => walk(c, W));
    };
    const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    g.scenes[g.scene || 0].nodes.forEach((n) => walk(n, I));
    // габариты для подгонки масштаба
    let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const p of parts) { const b = Buffer.from(p.p, 'base64'), a = new Float32Array(b.buffer, b.byteOffset, b.length / 4); for (let i = 0; i < a.length; i += 3) for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], a[i + c]); hi[c] = Math.max(hi[c], a[i + c]); } }
    pack.models[name] = parts; console.log(pk, name.padEnd(28), 'частей', parts.length, 'габарит', lo.map((v) => v.toFixed(2)).join(','), '..', hi.map((v) => v.toFixed(2)).join(','));
  }
  out.packs[pk] = pack;
}
fs.writeFileSync(path.join(__dirname, '../assets/assets.json'), JSON.stringify(out));
console.log('assets.json', (fs.statSync(path.join(__dirname, '../assets/assets.json')).size / 1024).toFixed(0), 'КБ');
