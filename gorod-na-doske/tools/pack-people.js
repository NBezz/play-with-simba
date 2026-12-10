// Персонажи Kenney Mini Characters (CC0) как GLB в base64, текстура встроена data-URI.
const fs = require('fs'), path = require('path');
const D = path.join(__dirname, '../assets/source/kenney-characters');
const tex = 'data:image/png;base64,' + fs.readFileSync(D + '/colormap.png').toString('base64');
const out = { license: 'Kenney Mini Characters (kenney.nl), CC0 1.0', glbs: {} };
for (const n of ['character-female-a', 'character-male-c', 'character-female-d', 'character-male-e', 'wheelchair']) {
  const b = fs.readFileSync(path.join(D, n + '.glb')); let o = 12; const chunks = [];
  while (o < b.length) { const len = b.readUInt32LE(o), type = b.readUInt32LE(o + 4); chunks.push({ type, data: b.subarray(o + 8, o + 8 + len) }); o += 8 + len; }
  const j = JSON.parse(chunks[0].data.toString('utf8'));
  const strip = (o) => { if (o && typeof o === 'object') { if (o.extensions && o.extensions.KHR_texture_transform) delete o.extensions.KHR_texture_transform; if (o.extensions && !Object.keys(o.extensions).length) delete o.extensions; Object.values(o).forEach(strip); } };
  strip(j.materials); if (j.extensionsUsed) j.extensionsUsed = j.extensionsUsed.filter((e) => e !== 'KHR_texture_transform'); if (j.extensionsRequired) j.extensionsRequired = j.extensionsRequired.filter((e) => e !== 'KHR_texture_transform');
  (j.images || []).forEach((im) => { im.uri = tex; delete im.mimeType; delete im.bufferView; });
  let js = Buffer.from(JSON.stringify(j), 'utf8'); const pad = (4 - (js.length % 4)) % 4; js = Buffer.concat([js, Buffer.alloc(pad, 0x20)]);
  const bin = chunks[1].data, bpad = (4 - (bin.length % 4)) % 4, binP = Buffer.concat([bin, Buffer.alloc(bpad)]);
  const total = 12 + 8 + js.length + 8 + binP.length, h = Buffer.alloc(12); h.writeUInt32LE(0x46546c67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(total, 8);
  const c0 = Buffer.alloc(8); c0.writeUInt32LE(js.length, 0); c0.writeUInt32LE(0x4e4f534a, 4); const c1 = Buffer.alloc(8); c1.writeUInt32LE(binP.length, 0); c1.writeUInt32LE(0x004e4942, 4);
  out.glbs[n] = Buffer.concat([h, c0, js, c1, binP]).toString('base64');
}
fs.writeFileSync(path.join(__dirname, '../assets/people.json'), JSON.stringify(out));
console.log('people.json', (fs.statSync(path.join(__dirname, '../assets/people.json')).size / 1024).toFixed(0), 'КБ');
