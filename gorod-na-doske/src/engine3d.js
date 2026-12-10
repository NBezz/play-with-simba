/* Город на доске — 3D-сцена на Three.js (r147), версия 0.5.
   © 2026 амута «Цамерет аШивьон» (צמרת השוויון, ע״ר), Ашдод · шахматный клуб «Цамерет-Дюна». Только отрисовка: правила живут в logic.js.
   Модели окружения (дорога, машины, фонари, скамейки, кусты): KayKit City Builder Bits, Kay Lousberg, CC0. */
window.makeCity3D = function (opt) {
  const T = window.THREE;
  if (!T) return null;
  if (T.ColorManagement) T.ColorManagement.legacyMode = false;
  const { stage, canvas, onPick, onRotate } = opt;
  const BR = opt.brand || { org: 'Цамерет аШивьон', club: 'Цамерет-Дюна', school: 'Цамерет', city: 'Ашдод' };
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
  /* качество: 0 — полное; 1–3 — ниже чёткость и карта теней. Понижается само, если кадры медленные. ?q=0..3 задаёт вручную */
  const qForced = (() => { try { const v = new URLSearchParams(location.search).get('q'); return v === null ? null : Math.max(0, Math.min(3, +v | 0)); } catch (e) { return null; } })();
  const DPR = Math.min(window.devicePixelRatio || 1, 2), QDPR = [DPR, Math.min(DPR, 1.5), Math.min(DPR, 1.25), 1];
  let quality = qForced ?? 0;
  renderer.setPixelRatio(QDPR[quality]);
  renderer.shadowMap.autoUpdate = false; let shadowDirty = true; const markShadow = () => { shadowDirty = true; };
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(30, 1, 0.1, 200);
  const hemi = new T.HemisphereLight(0xe3f2ff, 0xe9d6a6, 0.62);
  const sun = new T.DirectionalLight(0xfff1da, 1.75);
  sun.castShadow = true;
  sun.shadow.mapSize.set(quality >= 2 ? 1024 : 2048, quality >= 2 ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 45 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  scene.add(hemi, sun, sun.target);

  const Y0 = 0.12, PI = Math.PI, R = 5.4, ROAD_ROT = 0, CORNER_ROT = Math.PI, CAR_ROT = 0;
  const cellPos = (x, y) => new T.Vector3(x - 3.5, 0, 3.5 - y);
  let night = false, landGrass = null;

  /* ---------- материалы, геометрия, текстуры ---------- */
  const GC = new Map(), MC = new Map();
  const geo = (k, f) => { if (!GC.has(k)) GC.set(k, f()); return GC.get(k); };
  const BOX = new T.BoxGeometry(1, 1, 1);
  function mat(col, ghost, o) {
    const k = col + (ghost ? '~g' : '') + (o ? JSON.stringify(o) : '');
    if (!MC.has(k)) {
      const m = new T.MeshStandardMaterial(Object.assign({ color: col, roughness: 0.82, metalness: 0, flatShading: true }, o || {}));
      if (ghost) { m.transparent = true; m.opacity = 0.5; m.depthWrite = false; }
      MC.set(k, m);
    }
    return MC.get(k);
  }
  function matNS(col, ghost) {
    const k = 'ns' + col + (ghost ? '~g' : '');
    if (!MC.has(k)) { const m = new T.MeshStandardMaterial({ color: col, roughness: 0.82, metalness: 0, flatShading: true }); m.userData.noShadow = true; if (ghost) { m.transparent = true; m.opacity = 0.5; m.depthWrite = false; } MC.set(k, m); }
    return MC.get(k);
  }
  function cnv(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
  function tex(c, rep) { const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
  const glowMats = []; // светятся вечером
  function glowMat(col) { const m = new T.MeshStandardMaterial({ color: '#fff6dc', emissive: new T.Color(col), emissiveIntensity: 0.15, roughness: 0.5 }); glowMats.push(m); return m; }
  const lampGlow = glowMat('#ffd27a');

  const STY = {
    med: { wall: '#fbfaf6', roof: 'hip', roofCol: '#cf6236', plinth: '#d8d2c4', door: '#2f6fb3', trim: '#ffffff' },
    stone: { wall: '#e7d3a6', roof: 'flat', cap: '#d6bf8e', plinth: '#b9a273', door: '#6b4f33', trim: '#f1e2bf' },
    bauhaus: { wall: '#f5f3ec', roof: 'flat', cap: '#e2ded3', plinth: '#9aa0a6', door: '#2f3d4a', trim: '#ffffff' },
    brick: { wall: '#b9573f', roof: 'gable', roofCol: '#55474a', plinth: '#7d3b2b', door: '#4a2c20', trim: '#efe6d8' },
    wood: { wall: '#b98650', roof: 'gable', roofCol: '#6b4024', plinth: '#7a5230', door: '#4a2c16', trim: '#f3e7cf' }
  };
  const FACBASE = {};
  function facBase(style) {
    if (FACBASE[style]) return FACBASE[style];
    const st = STY[style], W = 256, H = 112;
    const wins = style === 'bauhaus' ? [[22, 30, 212, 40]] : [[40, 26, 52, 58], [164, 26, 52, 58]];
    const map = cnv(W, H, (g) => {
      g.fillStyle = st.wall; g.fillRect(0, 0, W, H);
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(255,255,255,.06)'); gr.addColorStop(1, 'rgba(0,0,0,.07)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(0,0,0,.09)'; g.lineWidth = 2;
      if (style === 'stone') for (let y = 14, r = 0; y < H; y += 16, r++) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); for (let x = r % 2 ? 20 : 0; x < W; x += 40) { g.beginPath(); g.moveTo(x, y - 16); g.lineTo(x, y); g.stroke(); } }
      if (style === 'brick') { g.strokeStyle = 'rgba(255,240,220,.22)'; for (let y = 8, r = 0; y < H; y += 10, r++) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); for (let x = r % 2 ? 12 : 0; x < W; x += 24) { g.beginPath(); g.moveTo(x, y - 10); g.lineTo(x, y); g.stroke(); } } }
      if (style === 'wood') for (let x = 0; x < W; x += 18) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
      for (const [x, y, w, h] of wins) {
        if (style === 'med') { g.fillStyle = '#2f6fb3'; g.fillRect(x - 15, y, 12, h); g.fillRect(x + w + 3, y, 12, h); g.fillStyle = 'rgba(255,255,255,.25)'; for (let yy = y + 4; yy < y + h; yy += 7) { g.fillRect(x - 14, yy, 10, 2); g.fillRect(x + w + 4, yy, 10, 2); } }
        g.fillStyle = style === 'stone' ? '#a8946c' : st.trim; g.fillRect(x - 4, y - 4, w + 8, h + 8);
        const gl = g.createLinearGradient(x, y, x + w, y + h); gl.addColorStop(0, '#4c7896'); gl.addColorStop(1, '#2b4357'); g.fillStyle = gl;
        if (style === 'stone') { g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, PI, 0); g.lineTo(x + w, y + h); g.closePath(); g.fill(); }
        else g.fillRect(x, y, w, h);
        g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(x + 6, y + h - 6); g.lineTo(x + 6 + Math.min(14, w / 4), y + 6); g.lineTo(x + 14 + Math.min(14, w / 4), y + 6); g.lineTo(x + 14, y + h - 6); g.fill();
        g.fillStyle = style === 'stone' ? '#a8946c' : st.trim;
        if (style === 'bauhaus') for (let mx = x + 36; mx < x + w; mx += 36) g.fillRect(mx, y, 4, h); else { g.fillRect(x + w / 2 - 2, y, 4, h); g.fillRect(x, y + h * 0.45, w, 3); }
      }
    });
    const emi = cnv(W, H, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); for (const [x, y, w, h] of wins) { g.fillStyle = Math.random() < 0.25 ? '#333' : '#fff'; g.fillRect(x, y, w, h); } });
    return (FACBASE[style] = { map, emi });
  }
  const FAC = new Map(), facMats = [];
  function facMat(style, lv, ghost) {
    const k = style + lv + (ghost ? 'g' : '');
    if (FAC.has(k)) return FAC.get(k);
    const b = facBase(style);
    const m = new T.MeshStandardMaterial({ map: tex(b.map, [1, lv]), emissiveMap: tex(b.emi, [1, lv]), emissive: new T.Color('#ffc66b'), emissiveIntensity: night ? 0.95 : 0, roughness: 0.9 });
    if (ghost) { m.transparent = true; m.opacity = 0.5; m.depthWrite = false; }
    FAC.set(k, m); facMats.push(m); return m;
  }
  const tileTexH = cnv(64, 64, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, 54, 64, 10); g.fillStyle = 'rgba(0,0,0,.07)'; for (let x = 0; x < 64; x += 16) g.fillRect(x, 0, 2, 54); });
  const tileTexV = cnv(64, 64, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(54, 0, 10, 64); g.fillStyle = 'rgba(0,0,0,.07)'; for (let y = 0; y < 64; y += 16) g.fillRect(0, y, 54, 2); });
  function roofMat(col, kind, ghost) {
    const k = 'roof' + col + kind + (ghost ? 'g' : '');
    if (!MC.has(k)) { const m = new T.MeshStandardMaterial({ color: col, map: kind === 'h' ? tex(tileTexH, [4, 6]) : tex(tileTexV, [13, 3]), roughness: 0.85, flatShading: true }); if (ghost) { m.transparent = true; m.opacity = 0.5; m.depthWrite = false; } MC.set(k, m); }
    return MC.get(k);
  }
  const stripeTex = cnv(64, 16, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fff6ea' : '#d8402f'; g.fillRect(i * 8, 0, 8, 16); } });
  const stripeMat = new T.MeshStandardMaterial({ map: tex(stripeTex), roughness: 0.9 });
  const parasolMat = new T.MeshStandardMaterial({ map: tex(cnv(64, 8, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fff6ea' : '#1e88e5'; g.fillRect(i * 8, 0, 8, 8); } })), roughness: 0.9, flatShading: true });
  // вывески с текстом перерисовываются при смене языка (setSigns)
  const SG = { cafe: 'КАФЕ', club: 'Шахматный клуб «' + BR.club + '»', org: 'амута «' + BR.org + '» · ' + BR.city, school: '«' + BR.school.toUpperCase() + '»', rtl: false };
  const fit = (g, txt, max, px, w) => { let s = px; g.font = `700 ${s}px Rubik, system-ui, sans-serif`; while (g.measureText(txt).width > w && s > 12) { s -= 2; g.font = `${max} ${s}px Rubik, system-ui, sans-serif`; } };
  const drawCafe = (g) => { g.clearRect(0, 0, 256, 64); g.fillStyle = '#2f3d4a'; g.fillRect(0, 0, 256, 64); g.strokeStyle = '#f2c230'; g.lineWidth = 4; g.strokeRect(4, 4, 248, 56); g.fillStyle = '#fff6ea'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = SG.rtl ? 'rtl' : 'ltr'; fit(g, SG.cafe, '700', 38, 150); g.fillText(SG.cafe, 160, 34); g.beginPath(); g.arc(52, 34, 14, 0, PI); g.fill(); g.fillRect(38, 28, 28, 6); g.strokeStyle = '#fff6ea'; g.lineWidth = 3; g.beginPath(); g.arc(68, 36, 6, -PI / 2, PI / 2); g.stroke(); };
  const drawStad = (g) => { g.clearRect(0, 0, 256, 64); g.fillStyle = '#173f66'; g.fillRect(0, 0, 256, 64); g.strokeStyle = '#f2c230'; g.lineWidth = 4; g.strokeRect(4, 4, 248, 56); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = SG.rtl ? 'rtl' : 'ltr'; fit(g, SG.school, '700', 30, 228); g.fillText(SG.school, 128, 34); };
  const drawClub = (c) => { c.clearRect(0, 0, 512, 128); c.fillStyle = '#7b5a37'; c.fillRect(0, 0, 512, 128); c.fillStyle = '#f6ead2'; c.fillRect(8, 8, 496, 112); c.fillStyle = '#7b5a37';
    const bx = SG.rtl ? 434 : 22; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) c.fillRect(bx + i * 14, 34 + j * 14, 14, 14);
    c.direction = SG.rtl ? 'rtl' : 'ltr'; c.textAlign = 'start'; c.textBaseline = 'middle'; const x = SG.rtl ? 416 : 96;
    c.fillStyle = '#3b2a1a'; fit(c, SG.club, '700', 36, 316); c.fillText(SG.club, x, 50); c.fillStyle = '#6b5440'; fit(c, SG.org, '500', 24, 316); c.font = c.font.replace('700', '500'); c.fillText(SG.org, x, 90); };
  const cafeCv = cnv(256, 64, drawCafe), stadCv = cnv(256, 64, drawStad), clubCv = cnv(512, 128, drawClub);
  const signMat = new T.MeshStandardMaterial({ map: tex(cafeCv), roughness: 0.7 });
  const stadMat = new T.MeshStandardMaterial({ map: tex(stadCv), roughness: 0.6 });
  const clubMat = new T.MeshStandardMaterial({ map: tex(clubCv), roughness: 0.75 });
  function setSigns(o) { Object.assign(SG, o); if (o.simba) drawName(o.simba, o.rtl); drawCafe(cafeCv.getContext('2d')); drawStad(stadCv.getContext('2d')); drawClub(clubCv.getContext('2d')); for (const m of [signMat, stadMat, clubMat]) m.map.needsUpdate = true; }
  const graffMat = new T.MeshStandardMaterial({ map: tex(cnv(256, 96, (g) => { g.fillStyle = '#e9ecef'; g.fillRect(0, 0, 256, 96); const C = ['#e4572e', '#1e88e5', '#f2c230', '#49c06e', '#b05be0']; for (let i = 0; i < 14; i++) { g.fillStyle = C[i % 5]; g.beginPath(); g.ellipse(18 * i + 10, 48 + 20 * Math.sin(i * 1.7), 20, 14 + (i % 3) * 6, i, 0, PI * 2); g.fill(); } g.font = '900 44px Rubik, system-ui, sans-serif'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = '#1f2a30'; g.strokeText('SKATE', 128, 64); g.fillStyle = '#fff'; g.fillText('SKATE', 128, 64); })), roughness: 0.9 });
  const fieldMat = new T.MeshStandardMaterial({ map: tex(cnv(256, 256, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#4caf50' : '#43a047'; g.fillRect(0, i * 32, 256, 32); } g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.beginPath(); g.arc(128, 128, 32, 0, PI * 2); g.moveTo(16, 128); g.lineTo(240, 128); g.stroke(); g.strokeRect(70, 16, 116, 40); g.strokeRect(70, 200, 116, 40); })), roughness: 0.95 });
  const bookMat = new T.MeshStandardMaterial({ map: tex(cnv(64, 32, (g) => { g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 64, 32); g.fillStyle = '#7f6ad0'; g.fillRect(31, 0, 2, 32); g.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 6; y < 28; y += 5) { g.fillRect(5, y, 22, 2); g.fillRect(37, y, 22, 2); } })) });
  const flagMat = new T.MeshStandardMaterial({ color: '#e4572e', side: T.DoubleSide, roughness: 0.8 });

  /* ---------- сборка и склейка деталей ---------- */
  function mk(g, ghost) {
    const add = (geom, m, x, y, z) => { const me = new T.Mesh(geom, m); me.position.set(x, y, z); g.add(me); return me; };
    const M = (c, thin) => (typeof c === 'string' ? (thin ? matNS(c, ghost) : mat(c, ghost)) : c);
    return {
      box(w, h, d, c, x = 0, y = 0, z = 0, ry = 0) { const me = add(BOX, M(c, Math.min(w, h, d) < 0.02), x, y + h / 2, z); me.scale.set(w, h, d); me.rotation.y = ry; return me; },
      cyl(rt, rb, h, seg, c, x = 0, y = 0, z = 0, open) { return add(geo(`c${rt}|${rb}|${h}|${seg}|${open ? 1 : 0}`, () => new T.CylinderGeometry(rt, rb, h, seg, 1, !!open)), M(c, Math.max(rt, rb) < 0.016), x, y + h / 2, z); },
      arc(r, h, seg, th, c, x = 0, y = 0, z = 0, open) { return add(geo(`a${r}|${h}|${seg}|${th}|${open ? 1 : 0}`, () => new T.CylinderGeometry(r, r, h, seg, 1, !!open, 0, th)), M(c), x, y + h / 2, z); },
      cone(r, h, seg, c, x = 0, y = 0, z = 0) { return add(geo(`k${r}|${h}|${seg}`, () => new T.ConeGeometry(r, h, seg)), M(c), x, y + h / 2, z); },
      sph(r, c, x = 0, y = 0, z = 0, det = 1) { return add(geo(`s${r}|${det}`, () => new T.IcosahedronGeometry(r, det)), M(c, r < 0.03), x, y, z); },
      lathe(key, pts, seg, c, x = 0, y = 0, z = 0) { return add(geo('l' + key + seg, () => new T.LatheGeometry(pts.map((p) => new T.Vector2(p[0], p[1])), seg)), M(c), x, y, z); },
      ext(key, pts, depth, c, x = 0, y = 0, z = 0, bevel = false) {
        return add(geo('e' + key, () => { const s = new T.Shape(); pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]))); s.closePath(); const gm = new T.ExtrudeGeometry(s, { depth, bevelEnabled: bevel, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 }); gm.translate(0, 0, -depth / 2); return gm; }), M(c), x, y, z);
      },
      mesh(geom, c, x = 0, y = 0, z = 0) { return add(geom, M(c), x, y, z); }
    };
  }
  function mergeG(list) {
    let n = 0; for (const g of list) n += g.attributes.position.count;
    const hasUv = list.every((g) => g.attributes.uv), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = hasUv ? new Float32Array(n * 2) : null;
    let o = 0;
    for (const g of list) { pos.set(g.attributes.position.array, o * 3); if (g.attributes.normal) nor.set(g.attributes.normal.array, o * 3); if (uv) uv.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; }
    const m = new T.BufferGeometry(); m.setAttribute('position', new T.BufferAttribute(pos, 3)); m.setAttribute('normal', new T.BufferAttribute(nor, 3)); if (uv) m.setAttribute('uv', new T.BufferAttribute(uv, 2));
    m.computeBoundingSphere(); return m;
  }
  function bake(g, shadows = true) {
    const buckets = new Map();
    for (const c of [...g.children]) {
      if (c.isMesh && !c.userData.keep) {
        c.updateMatrix(); const gm = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone(); gm.applyMatrix4(c.matrix);
        const k = c.material.uuid; if (!buckets.has(k)) buckets.set(k, { m: c.material, list: [] }); buckets.get(k).list.push(gm); g.remove(c);
      } else if (c.isGroup) bake(c, shadows);
    }
    for (const { m, list } of buckets.values()) { const me = new T.Mesh(mergeG(list), m); me.castShadow = shadows && !m.transparent && !m.userData.noShadow; me.receiveShadow = !m.transparent; me.userData.baked = true; g.add(me); list.forEach((x) => x.dispose()); }
    return g;
  }
  function dispose(g) { g.traverse((o) => { if (o.userData && o.userData.baked) o.geometry.dispose(); }); }
  const blobMat = new T.MeshBasicMaterial({ map: tex(cnv(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, 'rgba(40,30,15,.55)'); r.addColorStop(1, 'rgba(40,30,15,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); })), transparent: true, depthWrite: false, toneMapped: false });
  const blobGeo = new T.PlaneGeometry(1, 1).rotateX(-PI / 2);
  function blob(g, s, y = Y0 + 0.003) { const b = new T.Mesh(blobGeo, blobMat); b.scale.set(s, 1, s); b.position.y = y; b.renderOrder = 1; b.userData.keep = true; g.add(b); return b; }
  function person(b, x, y, z, col, skin) { b.cyl(0.018, 0.026, 0.075, 6, col, x, y, z); b.sph(0.021, skin, x, y + 0.097, z, 1); }
  function rail(b, x0, z0, x1, z1, y, h, col) { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0); const t = b.box(0.012, 0.012, L, col, (x0 + x1) / 2, y + h, (z0 + z1) / 2); t.rotation.y = a; const n = Math.max(2, Math.round(L / 0.055)); for (let i = 0; i <= n; i++) b.box(0.008, h, 0.008, col, x0 + ((x1 - x0) * i) / n, y, z0 + ((z1 - z0) * i) / n); }
  const KNIGHT = [[-0.13, 0], [0.13, 0], [0.12, 0.05], [0.07, 0.09], [0.09, 0.17], [0.15, 0.23], [0.2, 0.27], [0.19, 0.32], [0.11, 0.31], [0.05, 0.35], [0.03, 0.42], [-0.01, 0.37], [-0.06, 0.36], [-0.1, 0.28], [-0.12, 0.17], [-0.1, 0.08], [-0.13, 0.04]];
  const QPIPE = (() => { const p = [[0, 0], [0.28, 0], [0.28, 0.26]]; for (let i = 7; i >= 1; i--) { const a = (i / 8) * (PI / 2); p.push([0.28 * Math.sin(a), 0.26 * (1 - Math.cos(a))]); } return p; })();

  /* ---------- здания-фигуры ---------- */
  function build(o, lv, ghost) {
    const g = new T.Group(), b = mk(g, ghost); let top = 0.5, bs = 1.0;
    if (o.k === 'H') {
      const sty = STY[o.style] ? o.style : 'med', st = STY[sty], fh = 0.27, h = fh * lv, yb = Y0 + 0.05, yt = yb + h, hw = 0.31;
      b.box(0.7, 0.05, 0.7, st.plinth, 0, Y0, 0);
      b.box(0.62, h, 0.62, facMat(sty, lv, ghost), 0, yb, 0);
      for (let i = 1; i < lv; i++) b.box(0.635, 0.016, 0.635, st.trim, 0, yb + fh * i - 0.008, 0);
      const xs = sty === 'bauhaus' ? [0] : [-0.15, 0.15], sw = sty === 'bauhaus' ? 0.56 : 0.14;
      for (let i = 0; i < lv; i++) {
        const y = yb + fh * i + 0.052;
        for (const x of xs) { if (i === 0 && sty !== 'bauhaus' && Math.abs(x) < 0.01) continue; b.box(sw, 0.014, 0.035, st.trim, x, y, hw + 0.012); b.box(sw, 0.014, 0.035, st.trim, x, y, -hw - 0.012); b.box(0.035, 0.014, sw, st.trim, hw + 0.012, y, x); b.box(0.035, 0.014, sw, st.trim, -hw - 0.012, y, x); }
      }
      b.box(0.15, 0.205, 0.02, st.trim, 0, yb, hw + 0.004); b.box(0.115, 0.18, 0.03, st.door, 0, yb, hw + 0.008); b.sph(0.008, '#f2c230', 0.04, yb + 0.09, hw + 0.026, 0);
      b.box(0.22, 0.025, 0.1, '#cfc8b8', 0, Y0 + 0.05, hw + 0.05); b.box(0.2, 0.014, 0.09, st.trim, 0, yb + 0.215, hw + 0.045);
      if (sty === 'med') {
        b.box(0.68, 0.02, 0.68, st.trim, 0, yt, 0);
        const r = b.mesh(geo('hip', () => new T.ConeGeometry(0.5, 0.3, 4, 1)), roofMat(st.roofCol, 'h', ghost), 0, yt + 0.17, 0); r.rotation.y = PI / 4;
        for (const x of [-0.15, 0.15]) { b.box(0.15, 0.035, 0.05, '#b5532f', x, yb + 0.03, hw + 0.03); [-0.045, 0, 0.045].forEach((k, j) => b.sph(0.022, j % 2 ? '#ff7aa0' : '#e4572e', x + k, yb + 0.078, hw + 0.035, 0)); }
        if (lv >= 2) { const y = yb + fh * (lv - 1); b.box(0.36, 0.022, 0.12, '#ffffff', 0, y, hw + 0.06); rail(b, -0.18, hw + 0.12, 0.18, hw + 0.12, y + 0.022, 0.06, '#2f3d4a'); }
        top = yt + 0.32;
      } else if (sty === 'gable' || st.roof === 'gable') {
        b.mesh(geo('gableR', () => { const s = new T.Shape(); s.moveTo(-0.4, 0); s.lineTo(0.4, 0); s.lineTo(0, 0.3); s.closePath(); const gm = new T.ExtrudeGeometry(s, { depth: 0.76, bevelEnabled: false }); gm.translate(0, 0, -0.38); return gm; }), roofMat(st.roofCol, 'v', ghost), 0, yt, 0);
        b.box(0.62, 0.01, 0.02, st.trim, 0, yt, 0.31); b.box(0.62, 0.01, 0.02, st.trim, 0, yt, -0.31);
        b.box(0.08, 0.22, 0.08, st.plinth, 0.17, yt + 0.06, -0.14); b.box(0.1, 0.02, 0.1, '#3b3b3b', 0.17, yt + 0.28, -0.14);
        if (sty === 'brick') { b.box(0.11, 0.1, 0.12, st.wall, 0.15, yt + 0.06, 0.12); b.ext('dorm', [[-0.065, 0], [0.065, 0], [0, 0.06]], 0.14, st.roofCol, 0.15, yt + 0.16, 0.12).rotation.y = PI / 2; b.box(0.012, 0.06, 0.06, '#35556e', 0.21, yt + 0.08, 0.12); }
        if (sty === 'wood') {
          b.box(0.52, 0.02, 0.18, st.roofCol, 0, yb + 0.24, hw + 0.09); for (const x of [-0.24, 0.24]) b.box(0.025, 0.24, 0.025, st.trim, x, yb, hw + 0.165);
          for (let x = -0.44; x <= 0.44; x += 0.055) if (Math.abs(x) > 0.13) b.box(0.016, 0.06, 0.012, '#fffaf0', x, Y0, 0.45);
          b.box(0.32, 0.01, 0.01, '#fffaf0', -0.285, Y0 + 0.04, 0.45); b.box(0.32, 0.01, 0.01, '#fffaf0', 0.285, Y0 + 0.04, 0.45);
        }
        top = yt + 0.32;
      } else {
        b.box(0.66, 0.04, 0.66, st.cap, 0, yt, 0);
        for (const [x, z, w, d] of [[0, 0.315, 0.66, 0.03], [0, -0.315, 0.66, 0.03], [0.315, 0, 0.03, 0.66], [-0.315, 0, 0.03, 0.66]]) b.box(w, 0.06, d, st.cap, x, yt + 0.04, z);
        const tank = b.cyl(0.05, 0.05, 0.24, 10, '#f4f4f2', -0.1, yt + 0.1, -0.06); tank.rotation.z = PI / 2; tank.position.y = yt + 0.15;
        for (const x of [-0.18, -0.02]) b.box(0.012, 0.1, 0.012, '#8a8f98', x, yt + 0.04, -0.06);
        const pan = b.box(0.26, 0.018, 0.18, '#284a7e', 0.1, yt + 0.11, 0.08); pan.rotation.x = -0.55;
        b.box(0.012, 0.08, 0.012, '#8a8f98', 0.1, yt + 0.04, 0.15); b.cyl(0.004, 0.004, 0.18, 4, '#5b6168', -0.22, yt + 0.04, 0.2);
        if (sty === 'bauhaus') {
          for (let i = 1; i <= lv; i++) { const y = yb + fh * i - (i === lv ? 0.0 : 0.02); if (i === lv) break; const sl = b.arc(0.2, 0.025, 10, PI / 2, '#ffffff', 0.31, y, 0.31); sl.position.set(0.21, y + 0.0125, 0.21); const rr = b.arc(0.2, 0.06, 10, PI / 2, '#ffffff', 0, y + 0.025, 0, true); rr.position.set(0.21, y + 0.055, 0.21); }
          b.box(0.016, h * 0.86, 0.08, '#35556e', hw + 0.004, yb + h * 0.07, -0.16);
        }
        if (sty === 'stone') { b.box(0.16, 0.05, 0.12, '#f1e2bf', -0.15, yt + 0.04, 0.17); for (const x of [-0.19, -0.11]) b.box(0.01, 0.08, 0.01, '#8a6b45', x, yt + 0.09, 0.22); }
        top = yt + 0.26;
      }
      if (o.wc) { const rp = b.ext('wcramp', [[0, 0], [0.26, 0], [0, 0.05]], 0.14, '#c9cfd5', 0.15, Y0, 0.42); rp.rotation.y = -PI / 2; rail(b, 0.22, 0.32, 0.22, 0.58, Y0, 0.08, '#8a8f98'); }
      bs = 1.05;
    } else if (o.k === 'K') {
      b.box(0.9, 0.04, 0.9, '#e2d2b0', 0, Y0, 0);
      for (let x = -0.4; x < 0.42; x += 0.1) b.box(0.004, 0.003, 0.88, '#cdbb96', x, Y0 + 0.04, 0);
      b.box(0.64, 0.34, 0.5, '#f4e2c2', 0, Y0 + 0.04, -0.14);
      b.box(0.52, 0.2, 0.015, '#3d5f7a', 0, Y0 + 0.07, 0.112); for (const x of [-0.26, -0.13, 0, 0.13, 0.26]) b.box(0.016, 0.22, 0.02, '#ffffff', x, Y0 + 0.06, 0.115); b.box(0.54, 0.05, 0.022, '#c79a6a', 0, Y0 + 0.04, 0.114);
      for (let i = 0; i < 8; i++) { const x = -0.315 + 0.09 * i; const s = b.box(0.09, 0.016, 0.2, i % 2 ? '#fff6ea' : '#d8402f', x + 0.045, Y0 + 0.31, 0.19); s.rotation.x = 0.42; b.cone(0.022, 0.03, 6, i % 2 ? '#fff6ea' : '#d8402f', x + 0.045, Y0 + 0.235, 0.276).rotation.x = PI; }
      b.box(0.68, 0.04, 0.54, '#e08a4a', 0, Y0 + 0.38, -0.14);
      const sg = b.box(0.34, 0.085, 0.02, signMat, 0, Y0 + 0.42, 0.13); sg.userData.k = 1;
      b.lathe('kingtop', [[0, 0], [0.1, 0], [0.12, 0.03], [0.09, 0.07], [0.11, 0.12], [0.07, 0.16], [0, 0.17]], 14, '#f2c230', 0, Y0 + 0.42, -0.18);
      b.box(0.032, 0.13, 0.032, '#f2c230', 0, Y0 + 0.58, -0.18); b.box(0.1, 0.032, 0.032, '#f2c230', 0, Y0 + 0.64, -0.18);
      for (const [x, c] of [[-0.25, 0], [0.25, 1]]) {
        b.cyl(0.008, 0.008, 0.26, 5, '#6c757d', x, Y0 + 0.04, 0.3); b.mesh(geo('para', () => new T.ConeGeometry(0.14, 0.06, 8, 1, true)), c ? parasolMat : stripeMat, x, Y0 + 0.3, 0.3);
        b.cyl(0.06, 0.06, 0.012, 12, '#ffffff', x, Y0 + 0.13, 0.3); b.cyl(0.008, 0.008, 0.09, 5, '#6c757d', x, Y0 + 0.04, 0.3);
        for (const dx of [-0.09, 0.09]) { b.box(0.05, 0.008, 0.05, '#8a5a33', x + dx, Y0 + 0.09, 0.3); b.box(0.008, 0.05, 0.05, '#8a5a33', x + dx + (dx > 0 ? 0.025 : -0.025), Y0 + 0.09, 0.3); b.box(0.006, 0.05, 0.006, '#6c757d', x + dx, Y0 + 0.04, 0.3); }
      }
      for (const x of [-0.4, 0.4]) { b.box(0.08, 0.07, 0.08, '#b5532f', x, Y0 + 0.04, 0.4); b.sph(0.05, '#4f9a3c', x, Y0 + 0.14, 0.4, 0); b.sph(0.018, '#ff5fa2', x + 0.02, Y0 + 0.17, 0.42, 0); }
      const mb = b.box(0.07, 0.11, 0.012, '#2f3d4a', 0.38, Y0 + 0.04, 0.12); mb.rotation.x = -0.25;
      top = Y0 + 0.68; bs = 1.15;
    } else if (o.k === 'N') {
      b.box(0.94, 0.05, 0.94, '#cfd4d9', 0, Y0, 0);
      for (let i = -2; i <= 2; i++) b.box(0.94, 0.002, 0.004, '#b7bec6', 0, Y0 + 0.05, i * 0.19);
      const qp = b.ext('qpipe', QPIPE, 0.8, '#aab3bc', 0, Y0 + 0.05, -0.19); qp.rotation.y = PI / 2;
      const cp = b.cyl(0.016, 0.016, 0.8, 6, '#6c757d', 0, 0, -0.47); cp.rotation.z = PI / 2; cp.position.y = Y0 + 0.315;
      b.box(0.8, 0.22, 0.03, graffMat, 0, Y0 + 0.31, -0.485);
      b.lathe('bowl', [[0.08, 0], [0.19, 0], [0.19, 0.06], [0.17, 0.06], [0.11, 0.015], [0.08, 0.012]], 18, '#9aa3ad', 0.2, Y0 + 0.05, 0.2);
      b.cyl(0.19, 0.19, 0.012, 18, '#6c757d', 0.2, Y0 + 0.104, 0.2, true);
      b.box(0.3, 0.015, 0.015, '#e4572e', -0.12, Y0 + 0.15, 0.36); b.box(0.015, 0.1, 0.015, '#e4572e', -0.26, Y0 + 0.05, 0.36); b.box(0.015, 0.1, 0.015, '#e4572e', 0.02, Y0 + 0.05, 0.36);
      b.box(0.17, 0.09, 0.17, '#eef0f2', -0.3, Y0 + 0.05, 0.1);
      const kn = b.ext('knight', KNIGHT, 0.09, '#1e88e5', -0.3, Y0 + 0.14, 0.1, true); kn.rotation.y = PI / 4; kn.scale.setScalar(1.15);
      person(b, 0.08, Y0 + 0.05, 0.02, '#f2c230', '#c68c5c'); b.box(0.09, 0.008, 0.03, '#e4572e', 0.08, Y0 + 0.05, 0.02);
      top = Y0 + 0.66; bs = 1.2;
    } else if (o.k === 'B') {
      b.box(0.9, 0.04, 0.82, '#e9e2d0', 0, Y0, 0);
      for (let i = 0; i < 3; i++) b.box(0.56 - i * 0.04, 0.025, 0.08, '#f6f1e6', 0, Y0 + 0.04 + i * 0.025, 0.39 - i * 0.05);
      b.box(0.7, 0.38, 0.46, '#ddd3f3', 0, Y0 + 0.04, -0.1);
      for (const x of [-0.35, 0.35]) for (const z of [-0.2, 0.02]) { b.box(0.02, 0.15, 0.08, '#35556e', x * 1.005, Y0 + 0.14, z); b.box(0.025, 0.012, 0.1, '#fbfaf7', x * 1.01, Y0 + 0.13, z); }
      b.box(0.62, 0.04, 0.2, '#efe9f8', 0, Y0 + 0.115, 0.23);
      for (const x of [-0.24, -0.08, 0.08, 0.24]) { b.cyl(0.024, 0.028, 0.26, 10, '#fbfaf7', x, Y0 + 0.155, 0.26); b.box(0.06, 0.02, 0.06, '#fbfaf7', x, Y0 + 0.405, 0.26); }
      b.box(0.66, 0.05, 0.24, '#f3eefc', 0, Y0 + 0.425, 0.23);
      b.ext('pedi', [[-0.34, 0], [0.34, 0], [0, 0.12]], 0.24, '#f3eefc', 0, Y0 + 0.475, 0.23);
      b.box(0.74, 0.04, 0.48, '#7f6ad0', 0, Y0 + 0.42, -0.1);
      b.cyl(0.24, 0.24, 0.08, 20, '#efe9f8', 0, Y0 + 0.46, -0.12);
      for (let i = 0; i < 8; i++) { const a = (i * PI) / 4; b.box(0.04, 0.05, 0.01, '#35556e', Math.sin(a) * 0.242, Y0 + 0.475, -0.12 + Math.cos(a) * 0.242, a); }
      b.cyl(0.25, 0.25, 0.02, 20, '#f2c230', 0, Y0 + 0.54, -0.12);
      b.lathe('mitre', [[0, 0], [0.24, 0], [0.24, 0.05], [0.21, 0.14], [0.16, 0.24], [0.1, 0.32], [0.04, 0.37], [0, 0.39]], 20, '#5b47ad', 0, Y0 + 0.56, -0.12);
      const sl = b.box(0.03, 0.22, 0.02, '#2f2466', 0.035, Y0 + 0.62, 0.06); sl.rotation.z = 0.55; sl.rotation.x = -0.45;
      b.sph(0.045, '#f2c230', 0, Y0 + 0.99, -0.12);
      for (const x of [-0.38, 0.38]) { b.cyl(0.008, 0.01, 0.24, 5, '#2f3d4a', x, Y0 + 0.04, 0.36); b.mesh(geo('lamph', () => new T.IcosahedronGeometry(0.025, 0)), lampGlow, x, Y0 + 0.29, 0.36); }
      const bk1 = b.box(0.08, 0.004, 0.11, bookMat, -0.22, Y0 + 0.12, 0.33); bk1.rotation.x = -0.6; b.box(0.012, 0.08, 0.012, '#2f3d4a', -0.22, Y0 + 0.04, 0.33);
      top = Y0 + 1.04; bs = 1.15;
    } else if (o.k === 'R') {
      b.box(0.9, 0.04, 0.9, '#d8dde3', 0, Y0, 0);
      b.cyl(0.42, 0.42, 0.035, 22, '#1e6fd0', 0, Y0 + 0.04, 0);
      b.lathe('rook', [[0, 0], [0.33, 0], [0.33, 0.06], [0.29, 0.08], [0.29, 0.11], [0.24, 0.14], [0.21, 0.2], [0.2, 0.72], [0.23, 0.75], [0.27, 0.8], [0.28, 0.86], [0.28, 0.93], [0, 0.93]], 20, '#2f8fd6', 0, Y0 + 0.075, 0);
      b.cyl(0.208, 0.208, 0.03, 20, '#5fb0ea', 0, Y0 + 0.5, 0);
      for (let i = 0; i < 8; i++) { const a = (i * PI) / 4 + PI / 8; b.box(0.1, 0.1, 0.07, '#5fb0ea', Math.sin(a) * 0.235, Y0 + 1.0, Math.cos(a) * 0.235, a); }
      const HC = ['#f2c230', '#e4572e', '#49c06e', '#ffffff', '#f19a4b', '#b05be0'];
      for (let i = 0; i < 28; i++) { const a = i * 2.39996, hy = 0.24 + ((i * 37) % 48) / 100; b.mesh(geo('hold', () => new T.IcosahedronGeometry(0.024, 0)), matNS(HC[i % 6], ghost), Math.sin(a) * 0.2, Y0 + 0.075 + hy, Math.cos(a) * 0.2); }
      b.box(0.1, 0.17, 0.03, '#173f66', 0, Y0 + 0.075, 0.218); b.cyl(0.05, 0.05, 0.03, 10, '#173f66', 0, Y0 + 0.245, 0.203).rotation.x = PI / 2;
      b.cyl(0.006, 0.006, 0.28, 4, '#5b6168', 0, Y0 + 1.0, 0);
      const fl = b.ext('flag', [[0, 0], [0.15, 0.045], [0, 0.09]], 0.004, flagMat, 0.0, Y0 + 1.18, 0); fl.rotation.y = 0.4;
      for (const [a, hy, c] of [[0.6, 0.42, '#e4572e'], [2.6, 0.62, '#49c06e']]) { const px = Math.sin(a) * 0.235, pz = Math.cos(a) * 0.235; person(b, px, Y0 + 0.075 + hy, pz, c, '#f1c9a5'); b.cyl(0.004, 0.004, 0.93 - hy, 4, '#e4572e', px * 1.02, Y0 + 0.075 + hy + 0.12, pz * 1.02); }
      top = Y0 + 1.22; bs = 1.05;
    } else if (o.k === 'Q') {
      b.box(0.96, 0.04, 0.96, '#d9c7a3', 0, Y0, 0);
      b.lathe('stands', [[0.3, 0], [0.47, 0], [0.47, 0.25], [0.44, 0.26], [0.43, 0.21], [0.39, 0.21], [0.38, 0.16], [0.34, 0.16], [0.33, 0.11], [0.3, 0.09]], 32, '#f1c232', 0, Y0 + 0.04, 0);
      b.lathe('seats1', [[0.385, 0.165], [0.43, 0.215], [0.43, 0.22], [0.385, 0.17]], 32, '#e4572e', 0, Y0 + 0.04, 0);
      b.lathe('seats2', [[0.335, 0.115], [0.38, 0.165], [0.38, 0.17], [0.335, 0.12]], 32, '#1e88e5', 0, Y0 + 0.04, 0);
      b.cyl(0.3, 0.3, 0.08, 32, '#43a047', 0, Y0 + 0.04, 0);
      b.mesh(geo('field', () => new T.CircleGeometry(0.295, 32).rotateX(-PI / 2)), fieldMat, 0, Y0 + 0.121, 0);
      for (let i = 0; i < 4; i++) { const a = (i * PI) / 2 + PI / 4, x = Math.sin(a) * 0.46, z = Math.cos(a) * 0.46; b.cyl(0.012, 0.016, 0.5, 6, '#8a8f98', x, Y0 + 0.04, z); const p = b.box(0.12, 0.07, 0.02, '#2f3d4a', x * 0.96, Y0 + 0.56, z * 0.96, a); p.rotation.x = 0.4; b.box(0.1, 0.05, 0.005, lampGlow, x * 0.94, Y0 + 0.555, z * 0.94, a).rotation.x = 0.4; }
      for (let i = 0; i < 8; i++) { const a = (i * PI) / 4; b.cone(0.038, 0.15, 6, '#f7d04a', Math.sin(a) * 0.45, Y0 + 0.3, Math.cos(a) * 0.45); b.sph(0.028, '#f7d04a', Math.sin(a) * 0.45, Y0 + 0.47, Math.cos(a) * 0.45, 0); }
      b.box(0.16, 0.12, 0.05, '#c99a1a', 0, Y0 + 0.04, 0.47);
      b.box(0.3, 0.075, 0.012, stadMat, 0, Y0 + 0.2, 0.475);
      top = Y0 + 0.66; bs = 1.25;
    } else if (o.k === 'T') {
      b.cyl(0.035, 0.055, 0.26, 6, '#7a5230', 0, Y0, 0);
      const cr = new T.Group(); cr.position.y = Y0 + 0.2; g.add(cr); const bc = mk(cr, ghost);
      bc.sph(0.25, '#4f9a3c', 0, 0.2, 0, 0); bc.sph(0.17, '#6bb84f', 0.08, 0.33, 0.05, 0); bc.sph(0.14, '#3f8a32', -0.1, 0.27, -0.06, 0);
      g.userData.sway = cr; top = Y0 + 0.74; bs = 0.75;
    }
    if (o.ramp && o.k !== 'H' && o.k !== 'T') { const rp = b.ext('bramp', [[0, 0], [0.26, 0], [0, 0.06]], 0.16, '#c9cfd5', -0.32, Y0 + 0.03, 0.44); rp.rotation.y = -PI / 2; rail(b, -0.24, 0.32, -0.24, 0.58, Y0 + 0.03, 0.08, '#8a8f98'); }
    bake(g, !ghost);
    if (!ghost) blob(g, bs);
    g.userData.top = top;
    return g;
  }

  /* ---------- мир: остров, вода, декор ---------- */
  const world = new T.Group(); scene.add(world);
  const sway = [];
  {
    const grass = landGrass = new T.MeshStandardMaterial({ color: '#9cc46a', roughness: 1 }), earth = new T.MeshStandardMaterial({ color: '#a7834f', roughness: 1, flatShading: true });
    const land = new T.Mesh(new T.BoxGeometry(17, 1, 15.8), [earth, earth, grass, earth, earth, earth]); land.position.set(0, -0.5, 1.6); land.receiveShadow = true; world.add(land);
    const d = new T.Group(); world.add(d); const b = mk(d, false);
    b.box(9.5, 0.025, 9.5, '#e3d3ae', 0, 0, 0);
    b.box(8.5, 0.06, 8.5, '#8e7350', 0, 0, 0);
    for (const [x, z] of [[-4.45, -4.45], [4.45, -4.45], [-4.45, 4.45], [4.45, 4.45]]) { b.box(0.22, 0.16, 0.22, '#d8c8a2', x, 0, z); b.sph(0.07, '#f2c230', x, 0.2, z, 0); }
    const beach = b.ext('beach', [[0, 0], [2.4, -0.55], [2.4, -1], [0, -1]], 17, '#efd59a', 0, 0, -6.3); beach.rotation.y = PI / 2;
    bake(d); d.children.forEach((m) => { m.castShadow = false; });
  }
  // вывеска клуба на набережной: кто построил этот город
  { const g = new T.Group(), b = mk(g, false);
    const sm = clubMat;
    for (const x of [-0.95, 0.95]) b.box(0.06, 0.62, 0.06, '#5b4129', x, 0, 0);
    b.box(2.1, 0.52, 0.05, '#5b4129', 0, 0.36, 0);
    bake(g); const face = new T.Mesh(new T.PlaneGeometry(2.0, 0.5), sm); face.position.set(0, 0.62, 0.03); g.add(face);
    const back = face.clone(); back.rotation.y = PI; back.position.z = -0.03; g.add(back);
    g.position.set(-1.2, 0, -6.22); g.scale.setScalar(0.8); world.add(g); }
  const natG = new T.Group(); world.add(natG); // самодельные деревья: прячутся, когда загрузится лесной пак
  function olive(x, z, s) { const g = new T.Group(), b = mk(g, false); const t1 = b.cyl(0.03, 0.05, 0.3, 6, '#7d6248', 0, 0, 0); t1.rotation.z = 0.25; const t2 = b.cyl(0.025, 0.04, 0.26, 6, '#7d6248', 0.03, 0.08, 0); t2.rotation.z = -0.35; const cr = new T.Group(); cr.position.y = 0.3; g.add(cr); const c = mk(cr, false); [[0, 0.05, 0, 0.17, '#8fa86b'], [0.13, 0.0, 0.05, 0.13, '#7d9a5c'], [-0.12, 0.02, -0.04, 0.14, '#9bb57a'], [0.03, 0.14, -0.06, 0.12, '#88a366'], [-0.04, 0.1, 0.1, 0.11, '#7d9a5c']].forEach(([a, bb, cc, r, col]) => c.sph(r, col, a, bb, cc, 0)); bake(g); blob(g, 0.8, 0.005); g.position.set(x, 0, z); g.scale.setScalar(s); natG.add(g); sway.push(cr); return g; }
  function cypress(x, z, s) { const g = new T.Group(), b = mk(g, false); b.cyl(0.035, 0.045, 0.14, 5, '#6b4a2c', 0, 0, 0); b.cone(0.17, 0.62, 7, '#3d7a3a', 0, 0.1, 0); b.cone(0.12, 0.42, 7, '#4a8c45', 0, 0.48, 0); bake(g); blob(g, 0.55, 0.005); g.position.set(x, 0, z); g.scale.setScalar(s); natG.add(g); }
  function bouga(x, z, s) { const g = new T.Group(), b = mk(g, false); b.sph(0.16, '#4f8f3a', 0, 0.12, 0, 0); b.sph(0.12, '#5ea548', 0.12, 0.08, 0.05, 0); for (let i = 0; i < 9; i++) { const a = i * 2.4; b.sph(0.045, i % 2 ? '#d6338a' : '#ff5fa2', Math.cos(a) * 0.13, 0.12 + (i % 3) * 0.05, Math.sin(a) * 0.12, 0); } bake(g); blob(g, 0.6, 0.005); g.position.set(x, 0, z); g.scale.setScalar(s); natG.add(g); }
  function palm(x, z, s, y = -0.18) {
    const g = new T.Group(), b = mk(g, false); let px = 0, py = 0;
    for (let i = 0; i < 6; i++) { const seg = b.cyl(0.042, 0.052, 0.19, 7, i % 2 ? '#8a6038' : '#9a6e44', px, py, 0); seg.rotation.z = -0.1 - i * 0.02; px += 0.025 + i * 0.006; py += 0.18; }
    const top = new T.Group(); top.position.set(px, py, 0); g.add(top); const bt = mk(top, false);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2, f = bt.ext('frond', [[0, 0], [0.12, 0.035], [0.3, 0.02], [0.42, -0.06], [0.3, -0.01], [0.12, -0.02]], 0.04, i % 2 ? '#3f8f3a' : '#4fa244', 0, 0, 0); f.rotation.y = -a; f.rotation.x = 0; f.rotation.z = -0.25; }
    for (let i = 0; i < 3; i++) bt.sph(0.03, '#6b4a2c', Math.cos(i * 2.1) * 0.04, -0.04, Math.sin(i * 2.1) * 0.04, 0);
    bake(g); g.position.set(x, y, z); g.scale.setScalar(s); world.add(g); sway.push(top); return g;
  }
  [[-7.2, -2.6], [-7.6, 0.4], [-7.0, 3.6], [-7.4, 6.6], [7.3, 6.9], [7.6, 3.4], [7.1, -0.2], [-2.6, 9.0], [2.8, 9.1], [0, 9.2]].forEach(([x, z], i) => cypress(x, z, 1 + (i % 3) * 0.12));
  [[-6.6, -4.6], [6.8, -4.4], [-7.4, 8.6], [7.4, 8.6], [-5.6, 8.6], [5.7, 8.5], [-7.9, -1.1], [7.9, 1.8]].forEach(([x, z], i) => olive(x, z, 1.3 + (i % 2) * 0.25));
  [[-6.4, 1.9], [6.5, 5.0], [-7.2, 7.4], [6.2, -2.9]].forEach(([x, z], i) => bouga(x, z, 1 + (i % 2) * 0.3));
  [[-6.4, -6.8, 1.1], [-3.5, -6.9, 1], [-0.6, -6.75, 1.15], [2.4, -6.85, 1], [5.2, -6.8, 1.1], [7.6, -6.9, 0.95]].forEach(([x, z, s]) => palm(x, z, s, -0.2 - (z + 6.3) * 0.22));
  const lamp = glowMat('#ffd36b');
  const beamMat = new T.MeshBasicMaterial({ color: '#fff1b0', transparent: true, opacity: 0.18, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false });
  const beam = new T.Mesh(new T.ConeGeometry(0.9, 9, 16, 1, true).translate(0, -4.5, 0).rotateZ(PI / 2), beamMat); beam.visible = false;
  { const g = new T.Group(), b = mk(g, false); b.mesh(geo('rock', () => new T.DodecahedronGeometry(0.9, 0)), '#9aa0a6', 0, 0, 0).scale.set(1, 0.55, 1); b.mesh(geo('rock2', () => new T.DodecahedronGeometry(0.5, 0)), '#8a9096', 0.8, -0.05, 0.4);
    for (let i = 0; i < 4; i++) b.cyl(0.21 - i * 0.02, 0.23 - i * 0.02, 0.3, 12, i % 2 ? '#ffffff' : '#d8402f', 0, 0.3 + i * 0.3, 0);
    b.cyl(0.2, 0.2, 0.03, 12, '#2f3d4a', 0, 1.5, 0); rail(b, -0.18, 0, 0.18, 0, 1.53, 0.06, '#2f3d4a');
    b.mesh(geo('lampc', () => new T.CylinderGeometry(0.12, 0.12, 0.16, 10)), lamp, 0, 1.61, 0); b.cone(0.17, 0.2, 10, '#2f3d4a', 0, 1.69, 0);
    bake(g); beam.position.set(0, 1.61, 0); g.add(beam); g.position.set(7.6, -0.2, -8.2); world.add(g); }
  // море с мелководьем
  const waterMat = new T.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.25, metalness: 0.1, flatShading: true });
  const wGeo = new T.PlaneGeometry(80, 80, 80, 80); wGeo.rotateX(-PI / 2);
  { const p = wGeo.attributes.position, col = new Float32Array(p.count * 3), c0 = new T.Color('#7fe0d6'), c1 = new T.Color('#25aec6'), c2 = new T.Color('#136d9c'), c = new T.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const dx = Math.max(0, Math.abs(x) - 8.5), dz = z < -7.0 ? -7.0 - z : z > 9.5 ? z - 9.5 : 0; const d = Math.hypot(dx, dz); if (d < 2) c.copy(c0).lerp(c1, d / 2); else c.copy(c1).lerp(c2, Math.min(1, (d - 2) / 9)); col.set([c.r, c.g, c.b], i * 3); }
    wGeo.setAttribute('color', new T.BufferAttribute(col, 3)); }
  // волны считает видеокарта: та же формула, что раньше на процессоре
  const waterU = { uTime: { value: 0 } };
  waterMat.onBeforeCompile = (sh) => { sh.uniforms.uTime = waterU.uTime; sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed.y += 0.05 * sin(position.x * 0.55 + uTime * 1.2) + 0.04 * sin(position.z * 0.7 - uTime * 0.9) + 0.02 * sin((position.x + position.z) * 1.3 + uTime * 2.0);'); };
  const water = new T.Mesh(wGeo, waterMat); water.position.y = -0.2; world.add(water);
  const wPos = wGeo.attributes.position, wBase = Float32Array.from(wPos.array);
  const foamMat = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false });
  const foam = new T.Mesh(new T.PlaneGeometry(17, 0.26), foamMat); foam.rotation.x = -PI / 2; foam.position.set(0, -0.16, -7.15); world.add(foam);
  const boats = [];
  for (const [x, z, c, s] of [[2.6, -10.6, '#e4572e', 1], [-3.4, -12.8, '#ffffff', 0.85], [7.0, -13.5, '#f2c230', 0.75], [-8.6, -10.2, '#1e88e5', 0.8]]) {
    const g = new T.Group(), b = mk(g, false);
    b.ext('hull', [[-0.42, 0.12], [0.42, 0.12], [0.3, -0.06], [-0.32, -0.06]], 0.26, '#8a5a33', 0, 0, 0);
    b.box(0.86, 0.025, 0.27, '#f4f0e6', 0, 0.1, 0); b.box(0.6, 0.02, 0.2, '#c79a6a', 0, 0.12, 0);
    b.cyl(0.015, 0.015, 0.9, 5, '#5b4a3a', 0.02, 0.12, 0);
    b.ext('sail1', [[0.04, 0.2], [0.04, 0.98], [0.42, 0.22]], 0.01, c, 0, 0, 0);
    b.ext('sail2', [[-0.02, 0.24], [-0.02, 0.86], [-0.3, 0.26]], 0.01, '#f4f0e6', 0, 0, 0);
    bake(g); g.position.set(x, -0.2, z); g.scale.setScalar(s); g.rotation.y = 0.5; world.add(g); boats.push({ g, x, z, ph: x, own: true });
  }
  // клетки со скруглёнными краями
  const tileGeo = (() => { const s = new T.Shape(), w = 0.47, r = 0.07; s.moveTo(-w + r, -w); s.lineTo(w - r, -w); s.quadraticCurveTo(w, -w, w, -w + r); s.lineTo(w, w - r); s.quadraticCurveTo(w, w, w - r, w); s.lineTo(-w + r, w); s.quadraticCurveTo(-w, w, -w, w - r); s.lineTo(-w, -w + r); s.quadraticCurveTo(-w, -w, -w + r, -w); const g = new T.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2, curveSegments: 3 }); g.rotateX(-PI / 2); g.translate(0, 0.065, 0); return g; })();
  { const L = [[], []]; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const gm = tileGeo.index ? tileGeo.toNonIndexed() : tileGeo.clone(); const p = cellPos(x, y); gm.translate(p.x, 0, p.z); L[(x + y) % 2].push(gm); }
    const tm = [new T.MeshStandardMaterial({ color: '#b08455', roughness: 0.85 }), new T.MeshStandardMaterial({ color: '#e8d6ad', roughness: 0.85 })];
    for (let i = 0; i < 2; i++) { const me = new T.Mesh(mergeG(L[i]), tm[i]); me.receiveShadow = true; world.add(me); L[i].forEach((x) => x.dispose()); } }
  // подписи a–h, 1–8
  const lblG = new T.Group(); world.add(lblG);
  const SPM = new Map();
  function spriteMat(key, w, h, draw, extra) { if (!SPM.has(key)) SPM.set(key, new T.SpriteMaterial(Object.assign({ map: tex(cnv(w, h, draw)), depthTest: false, depthWrite: false, transparent: true }, extra || {}))); return SPM.get(key); }
  function spr(m, sx, sy, x, y, z) { const s = new T.Sprite(m); s.scale.set(sx, sy, 1); s.position.set(x, y, z); s.renderOrder = 20; return s; }
  function labels() {
    lblG.clear(); const col = night ? '#cfdcdc' : '#4e5b61';
    const L = (t) => spriteMat('lbl' + t + col, 64, 64, (g) => { g.font = '600 44px Rubik, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(t, 32, 34); });
    for (let i = 0; i < 8; i++) { lblG.add(spr(L(String.fromCharCode(97 + i)), 0.34, 0.34, i - 3.5, 0.1, 4.5)); lblG.add(spr(L(String(i + 1)), 0.34, 0.34, 4.5, 0.1, 3.5 - i)); }
  }
  const haloMat = new T.SpriteMaterial({ map: tex(cnv(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(255,230,160,1)'); r.addColorStop(0.35, 'rgba(255,200,110,.45)'); r.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); })), transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false });
  const halos = new T.Group(); halos.visible = false; world.add(halos);
  function halo(x, y, z, s) { const h = new T.Sprite(haloMat); h.scale.set(s, s, 1); h.position.set(x, y, z); halos.add(h); }
  [[-4.45, 0.25, -4.45], [4.45, 0.25, -4.45], [-4.45, 0.25, 4.45], [4.45, 0.25, 4.45]].forEach(([x, y, z]) => halo(x, y, z, 0.6));
  halo(7.6, 1.42, -8.2, 2.2);

  /* ---------- окружение из KayKit: дорога, машины, фонари ---------- */
  const kitG = new T.Group(); world.add(kitG);
  const cars = [];
  const dec = (s, C) => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new C(u.buffer); };
  function assets(data) {
    if (!data || !data.packs) return;
    const G = {}, MATS = {}; let left = Object.keys(data.packs).length;
    for (const [pk, pack] of Object.entries(data.packs)) {
      const img = new Image();
      img.onload = () => {
        const t = new T.Texture(img); t.encoding = T.sRGBEncoding; t.flipY = false; t.needsUpdate = true; t.anisotropy = 4;
        MATS[pk] = new T.MeshStandardMaterial({ map: t, roughness: 0.8 });
        for (const [name, parts] of Object.entries(pack.models)) {
          const list = parts.map((p) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(dec(p.p, Float32Array), 3)); g.setAttribute('normal', new T.BufferAttribute(dec(p.n, Float32Array), 3)); g.setAttribute('uv', new T.BufferAttribute(dec(p.u, Float32Array), 2)); if (p.i) g.setIndex(new T.BufferAttribute(dec(p.i, p.i32 ? Uint32Array : Uint16Array), 1)); return g.index ? g.toNonIndexed() : g; });
          G[name] = { geo: mergeG(list), pk };
        }
        if (--left === 0) { place(G, MATS); bakePieces(G, MATS); FX = { G, MATS }; if (flagOn) flag(true); markShadow(); }
      };
      img.src = pack.texture;
    }
  }

  /* ---------- 3D-фигуры для шахматных задач: один раз рисуем каждую в картинку (KayKit Board Game Bits, CC0) ---------- */
  let pieceImgs = null; const pieceCbs = [];
  function bakePieces(G, MATS) {
    const keys = { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight', P: 'pawn' };
    if (!G.chess_white_king) return;
    const W = 160, H = 200, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    let r;
    try { r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch (e) { return; }
    r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.0; r.setClearColor(0x000000, 0);
    const sc = new T.Scene();
    sc.add(new T.HemisphereLight(0xfff6e8, 0x6b5a48, 0.9));
    const key = new T.DirectionalLight(0xffffff, 1.6); key.position.set(-2, 4, 3); sc.add(key);
    const rim = new T.DirectionalLight(0xcfe3ff, 0.7); rim.position.set(2.5, 2, -3); sc.add(rim);
    const cam = new T.PerspectiveCamera(24, W / H, 0.1, 50); cam.position.set(0, 1.5, 4.55); cam.lookAt(0, 0.86, 0);
    const out = {};
    try {
      for (const [col, pre] of [['w', 'chess_white_'], ['b', 'chess_black_']]) for (const [L, n] of Object.entries(keys)) {
        const e = G[pre + n]; if (!e) continue;
        const m = new T.Mesh(e.geo, MATS[e.pk]); m.rotation.y = n === 'knight' ? -PI / 2 + 0.35 : 0.5;
        sc.add(m); r.render(sc, cam); out[col === 'w' ? L : L.toLowerCase()] = cv.toDataURL('image/png'); sc.remove(m);
      }
    } catch (e) { console.warn('pieces', e); }
    r.dispose(); try { r.forceContextLoss(); } catch (e) { }
    if (Object.keys(out).length === 12) { pieceImgs = out; pieceCbs.splice(0).forEach((f) => f(out)); }
  }
  function onPieces(f) { if (pieceImgs) f(pieceImgs); else pieceCbs.push(f); }


  /* ---------- праздники: ханукия на набережной (число свечей = вечер Хануки) ---------- */
  // первый вечер Хануки по годам (25 Кислева); свечи меняются вечером, до 16:00 горят вчерашние
  const HANUKKAH = { 2026: '2026-12-04', 2027: '2027-12-24', 2028: '2028-12-12', 2029: '2029-12-01', 2030: '2030-12-20', 2031: '2031-12-09', 2032: '2032-11-27' };
  function hanukkahNight(now = new Date()) {
    try { const q = new URLSearchParams(location.search).get('hanukkah'); if (q !== null) return Math.max(0, Math.min(8, +q | 0)); } catch (e) { }
    const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hour12: false }).formatToParts(now);
    const v = (t) => +p.find((x) => x.type === t).value, h = v('hour') % 24;
    let day = Date.UTC(v('year'), v('month') - 1, v('day')); if (h < 16) day -= 864e5;
    for (const y of [v('year') - 1, v('year')]) { const st = HANUKKAH[y]; if (!st) continue; const n = Math.round((day - Date.parse(st + 'T00:00:00Z')) / 864e5) + 1; if (n >= 1 && n <= 8) return n; }
    return 0;
  }
  const flames = [], hanuN = hanukkahNight();
  if (hanuN) {
    const g = new T.Group(), b = mk(g, true), gold = '#d7a83a';
    b.box(1.3, 0.06, 0.24, '#7b5a37', 0, 0.03, 0); b.box(0.12, 0.55, 0.12, gold, 0, 0.32, 0); b.box(1.24, 0.05, 0.08, gold, 0, 0.6, 0);
    const xs = [-0.58, -0.43, -0.28, -0.13, 0.13, 0.28, 0.43, 0.58];
    xs.forEach((x) => b.box(0.05, 0.08, 0.05, gold, x, 0.66, 0)); b.box(0.06, 0.24, 0.06, gold, 0, 0.75, 0);
    // свечи ставят справа налево: n-й вечер — n самых правых
    const cand = [];
    xs.forEach((x, i) => { if (7 - i < hanuN) cand.push([x, 0.7]); });
    cand.push([0, 0.87]); // шамаш
    const colors = ['#5b8def', '#ffffff', '#5b8def', '#ffffff', '#5b8def', '#ffffff', '#5b8def', '#ffffff', '#f2c230'];
    cand.forEach(([x, y], i) => b.box(0.035, 0.12, 0.035, colors[i % 9], x, y + 0.06, 0));
    bake(g);
    const fm = new T.MeshBasicMaterial({ color: 0xffc04a }), fg = new T.ConeGeometry(0.022, 0.07, 6); fg.translate(0, 0.035, 0);
    cand.forEach(([x, y]) => { const f = new T.Mesh(fg, fm); f.position.set(x, y + 0.13, 0); g.add(f); flames.push(f); const hs = new T.Sprite(haloMat); hs.scale.set(0.22, 0.22, 1); hs.position.set(x, y + 0.17, 0); g.add(hs); f.userData.halo = hs; });
    g.position.set(3.6, 0, -6.25); g.rotation.y = 0; g.scale.setScalar(1.15); world.add(g);
  }

  /* ---------- облака над окраинами и морем, с мягкими тенями ---------- */
  const clouds = [];
  // всё, что летает, тает вблизи камеры, чтобы не заслонять доску
  const _v = new T.Vector3(), _c = new T.Vector3();
  const nearFade = (pos, a = 7.5, b = 2.5) => { _c.copy(camera.position).sub(target); const L = _c.length() || 1; return Math.max(0, Math.min(1, (a - _v.copy(pos).sub(target).dot(_c) / L) / b)); };
  { const cm0 = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.93, flatShading: true });
    const sg = new T.IcosahedronGeometry(1, 1);
    const lanes = [[-10.5, 3.9], [-8.4, 3.4], [9.8, 3.6], [11.6, 4.1], [-13.5, 4.4], [13.4, 3.8]];
    lanes.forEach(([z, y], i) => { const g = new T.Group(); const n = 3 + (i % 3); const cm = cm0.clone();
      for (let k = 0; k < n; k++) { const m = new T.Mesh(sg, cm); const q = 0.5 + ((i * 7 + k * 13) % 10) / 22; m.scale.set(q * 1.25, q * 0.62, q * 0.9); m.position.set((k - (n - 1) / 2) * 0.72, ((k * 5 + i) % 3) * 0.08, ((k * 3 + i) % 3 - 1) * 0.22); g.add(m); }
      const sh = blob(g, 3.2, 0); sh.material = sh.material.clone(); sh.material.opacity *= 0.55; sh.scale.set(3.4, 1, 2.0);
      g.userData = { z, y, v: 0.16 + (i % 4) * 0.05, x0: -16 + i * 6.1, sh, cm };
      g.scale.setScalar(0.85 + (i % 3) * 0.2); world.add(g); clouds.push(g); }); }
  function stepClouds(t) { for (const g of clouds) { const u = g.userData, x = ((u.x0 + t * u.v + 20) % 40) - 20; g.position.set(x, u.y + Math.sin(t * 0.3 + u.z) * 0.1, u.z); u.sh.position.y = (-u.y + (Math.abs(u.z) > 9.4 || Math.abs(x) > 8.5 ? -0.12 : 0.05)) / g.scale.y; const f = nearFade(g.position); u.cm.opacity = 0.93 * f; u.cm.color.set(night ? 0x6f7f96 : 0xffffff); g.visible = f > 0.02; u.sh.visible = !night; } }

  /* ---------- чайки над морем ---------- */
  const gulls = [];
  { const wm = new T.MeshStandardMaterial({ color: 0xf6f3ec, roughness: 0.8, side: T.DoubleSide }), bm = new T.MeshStandardMaterial({ color: 0xeeeeee, roughness: 0.8 });
    const wg = new T.PlaneGeometry(0.22, 0.07); wg.translate(0.11, 0, 0); wg.rotateX(-PI / 2);
    for (let i = 0; i < 5; i++) { const g = new T.Group(); const body = new T.Mesh(new T.CapsuleGeometry(0.025, 0.09, 2, 6), bm); body.rotation.z = PI / 2; body.rotation.y = PI / 2; g.add(body);
      const L = new T.Mesh(wg, wm), Rw = new T.Mesh(wg, wm); Rw.rotation.y = PI; g.add(L, Rw);
      g.userData = { L, R: Rw, r: 3 + i * 1.3, h: 2.2 + (i % 3) * 0.5, sp: 0.18 + i * 0.03, ph: i * 1.7, cx: (i - 2) * 2.2, cz: -12 - (i % 2) * 2.5 };
      world.add(g); gulls.push(g); } }
  function stepGulls(t) {
    for (const g of gulls) { const u = g.userData, a = t * u.sp + u.ph, x = u.cx + Math.cos(a) * u.r, z = u.cz + Math.sin(a) * u.r * 0.5;
      g.position.set(x, u.h + Math.sin(t * 0.7 + u.ph) * 0.15, z); g.rotation.y = -a - PI / 2 + (u.sp < 0 ? PI : 0);
      const w = Math.sin(t * 7 + u.ph) * 0.55; u.L.rotation.z = w; u.R.rotation.z = -w; }
  }
  /* ---------- салют при победе ---------- */
  const fw = [], dotTex = tex(cnv(32, 32, (g) => { const q = g.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.45, 'rgba(255,255,255,.9)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 32, 32); }));
  function fireworks(n = 5) {
    const cols = [0xff5a5a, 0xffd23f, 0x5bd1ff, 0x9cff6b, 0xff8ae2, 0xffffff];
    for (let k = 0; k < n; k++) {
      const N = 70, pos = new Float32Array(N * 3), vel = [], c = new T.Color(cols[(Math.random() * cols.length) | 0]);
      const cx = (Math.random() - 0.5) * 5, cy = 2.6 + Math.random() * 1.1, cz = -2.5 + Math.random() * 3;
      for (let i = 0; i < N; i++) { const th = Math.random() * PI * 2, ph = Math.acos(2 * Math.random() - 1), sp = 1.1 + Math.random() * 0.5; vel.push(Math.sin(ph) * Math.cos(th) * sp, Math.cos(ph) * sp, Math.sin(ph) * Math.sin(th) * sp); pos.set([cx, cy, cz], i * 3); }
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      const m = new T.Points(geo, new T.PointsMaterial({ color: c, size: 0.34, map: dotTex, transparent: true, depthWrite: false, blending: night ? T.AdditiveBlending : T.NormalBlending }));
      m.visible = false; world.add(m); fw.push({ m, vel, t: -k * 0.35, life: 1.8 });
    }
    poke();
  }
  function stepFw(dt) {
    for (let i = fw.length - 1; i >= 0; i--) { const f = fw[i]; f.t += dt; if (f.t < 0) continue; f.m.visible = true;
      const a = f.m.geometry.attributes.position, k = Math.min(dt, 0.05);
      for (let j = 0; j < f.vel.length / 3; j++) { f.vel[j * 3 + 1] -= 1.4 * k; a.array[j * 3] += f.vel[j * 3] * k; a.array[j * 3 + 1] += f.vel[j * 3 + 1] * k; a.array[j * 3 + 2] += f.vel[j * 3 + 2] * k; f.vel[j * 3] *= 0.985; f.vel[j * 3 + 2] *= 0.985; }
      a.needsUpdate = true; f.m.material.opacity = Math.max(0, 1 - f.t / f.life);
      if (f.t > f.life) { world.remove(f.m); f.m.geometry.dispose(); f.m.material.dispose(); fw.splice(i, 1); } }
  }

  /* ---------- монеты и флажок из KayKit Board Game Bits (CC0) ---------- */
  let FX = null, flagOn = false, flagM = null; const fly = [];
  function coinMesh(gold) { const e = FX.G[gold ? 'coin_gold' : 'coin_silver']; if (!e) return null; const m = new T.Mesh(e.geo, FX.MATS[e.pk]); m.castShadow = false; world.add(m); return m; }
  // дождь монет над доской (победа) или монеты над домами (конец дня)
  function coins(spots) {
    poke();
    if (!FX || !FX.G.coin_gold) return;
    if (!spots) for (let i = 0; i < 30; i++) { const m = coinMesh(i % 3 !== 0); if (!m) return; m.position.set((Math.random() - 0.5) * 6.4, 2.6 + Math.random() * 2.4, (Math.random() - 0.5) * 6.4); m.scale.setScalar(0.3); fly.push({ m, vy: -Math.random(), sx: 3 + Math.random() * 5, sz: 2 + Math.random() * 4, t: 0, life: 2.8 + Math.random() * 0.5, rain: true }); }
    else spots.forEach((c, i) => { for (let j = 0; j < Math.min(3, c.n || 1); j++) { const m = coinMesh(true), p = cellPos(c.x, c.y); m.position.set(p.x + (j - 1) * 0.26, Y0 + 0.7, p.z); m.scale.setScalar(0.001); fly.push({ m, vy: 2.3 + j * 0.25, t: -i * 0.07 - j * 0.12, life: 1.25, pop: true, y0: Y0 + 0.7 }); } });
  }
  function stepFx(dt, t) {
    for (let i = fly.length - 1; i >= 0; i--) {
      const f = fly[i], m = f.m; f.t += dt; if (f.t < 0) continue;
      if (f.rain) {
        f.vy -= 9.5 * dt; m.position.y += f.vy * dt; m.rotation.x += f.sx * dt; m.rotation.z += f.sz * dt;
        const floor = Y0 + 0.02; if (m.position.y < floor) { m.position.y = floor; f.vy = Math.abs(f.vy) > 0.6 ? -f.vy * 0.42 : 0; f.sx *= 0.6; f.sz *= 0.6; if (!f.vy) { m.rotation.x *= 0.85; m.rotation.z *= 0.85; } }
        const k = f.life - f.t; m.scale.setScalar(0.3 * Math.max(0.001, Math.min(1, k / 0.35)));
      } else {
        const k = f.t / f.life; m.position.y = f.y0 + f.vy * f.t - 2.2 * f.t * f.t; m.rotation.x = PI / 2; m.rotation.z = f.t * 9;
        m.scale.setScalar(0.27 * Math.min(1, f.t / 0.12) * (k > 0.75 ? Math.max(0.001, (1 - k) / 0.25) : 1));
      }
      if (f.t > f.life) { world.remove(m); fly.splice(i, 1); }
    }
    if (flagM) { flagM.rotation.y = -0.5 + 0.18 * Math.sin(t * 2.1); const s = flagM.userData.s = Math.min(1, (flagM.userData.s || 0) + dt * 3); flagM.scale.setScalar(0.75 * (s < 1 ? 1 + 0.25 * Math.sin(s * PI) : 1)); }
  }
  // флажок на углу доски у решённой головоломки
  function flag(on) {
    flagOn = on; if (!FX) return;
    if (on && !flagM) { const e = FX.G.flag_A_yellow; if (!e) return; flagM = new T.Mesh(e.geo, FX.MATS[e.pk]); flagM.castShadow = false; blob(flagM, 0.9, 0.01); flagM.position.set(-4.45, 0.27, -4.45); flagM.userData.s = 0; world.add(flagM); }
    if (!on && flagM) { world.remove(flagM); flagM = null; }
  }

  /* ---------- времена года: лесной пак KayKit хранит 8 палитр в одной текстуре, сезон — сдвиг по ней ---------- */
  let foMat = null, season = 1;
  const SEASON = [{ u: 0.25, grass: '#aed477' }, { u: 0, grass: '#9cc46a' }, { u: 0.5, grass: '#c9b86a' }, { u: 0.375, grass: '#a9c9a4' }]; // весна, лето, осень, зима
  function setSeason(i) { season = ((i % 4) + 4) % 4; const q = SEASON[season]; if (foMat && foMat.map) { foMat.map.wrapS = T.RepeatWrapping; foMat.map.offset.x = q.u; foMat.map.needsUpdate = true; } if (landGrass) landGrass.color.set(q.grass); markShadow(); }
  /* состояние «Город растёт» */
  const LM = [], pets = [], trams = [], balloons = []; let coaster = null, ferris = null, goldKing = null, landReady = false, growLevel = -1, growShown = -1;
  const lmPops = [];
  const nameCv = cnv(256, 64, () => { }), nameTag = new T.Sprite(new T.SpriteMaterial({ map: tex(nameCv), transparent: true, depthWrite: false }));
  function drawName(txt, rtl) { const g = nameCv.getContext('2d'); g.clearRect(0, 0, 256, 64); g.font = '700 30px Rubik, system-ui, sans-serif'; const w = Math.min(240, g.measureText(txt).width + 36); g.fillStyle = 'rgba(255,253,246,.94)'; const x = 128 - w / 2; g.beginPath(); g.moveTo(x + 22, 8); g.arcTo(x + w, 8, x + w, 56, 22); g.arcTo(x + w, 56, x, 56, 22); g.arcTo(x, 56, x, 8, 22); g.arcTo(x, 8, x + w, 8, 22); g.fill(); g.fillStyle = '#e2572c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = rtl ? 'rtl' : 'ltr'; g.fillText(txt, 128, 34); nameTag.material.map.needsUpdate = true; }
  drawName('Симба', false);
  function applyGrow(animate) {
    if (!landReady || growLevel < 0) return;
    for (let i = 0; i < LM.length; i++) { const on = i <= growLevel, was = LM[i].visible; LM[i].visible = on; if (on && !was && animate && i > growShown) { LM[i].scale.setScalar(0.001); lmPops.push({ g: LM[i], t: 0 }); } }
    growShown = Math.max(growShown, growLevel); markShadow(); poke();
  }
  function grow(level, animate) { const up = level > growLevel && growLevel >= 0; growLevel = level; applyGrow(animate && up); if (animate && up && landReady) fireworks(4); }
  function stepLand(dt, t) {
    for (let i = lmPops.length - 1; i >= 0; i--) { const p = lmPops[i]; p.t += dt / 0.7; const k = Math.min(1, p.t), c1 = 1.7, e = 1 + (c1 + 1) * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); p.g.scale.setScalar(Math.max(0.001, e)); if (k >= 1) { lmPops.splice(i, 1); markShadow(); } }
    for (const p of pets) { if (!p.m.parent.visible) continue;
      if (p.jump > 0) { p.jump -= dt; p.m.position.y = Math.abs(Math.sin(p.jump * 7)) * 0.28; p.m.rotation.y += dt * 9; continue; }
      if (p.wait > 0) { p.wait -= dt; p.m.position.set(p.x, 0.02, p.z); continue; }
      const dx = p.tx - p.x, dz = p.tz - p.z, dist = Math.hypot(dx, dz);
      if (dist < 0.05) { p.wait = 0.6 + Math.random() * 2.2; p.tx = p.reg[0] + Math.random() * (p.reg[1] - p.reg[0]); p.tz = p.reg[2] + Math.random() * (p.reg[3] - p.reg[2]); continue; }
      const st = Math.min(dist, p.sp * dt); p.x += (dx / dist) * st; p.z += (dz / dist) * st; p.t += dt * 9;
      p.m.position.set(p.x, 0.02 + Math.abs(Math.sin(p.t)) * 0.07, p.z); const ry = Math.atan2(dx, dz); let d = ry - p.m.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); p.m.rotation.y += d * Math.min(1, dt * 8); }
    if (ferris && LM[3].visible) { ferris.wheel.rotation.z = t * 0.22; for (const c of ferris.cabs) { c.rotation.z = -ferris.wheel.rotation.z; c.userData.hl.visible = night; } }
    for (const c of trams) { if (!c.m.parent.visible) continue; c.d += c.dir * c.v * dt; const q = rsq(c.d, R + 0.17, 0.6); c.m.position.x = q.x; c.m.position.z = q.z; c.m.rotation.y = Math.atan2(q.hx, q.hz); }
    for (const b of balloons) { const a = t * 0.05 + b.ph; b.g.position.set(Math.cos(a) * b.rad, b.y + Math.sin(t * 0.5 + b.ph) * 0.25, Math.sin(a) * b.rad * 0.9 - 1); b.g.rotation.y = a; const f = nearFade(b.g.position, 6.5, 2); for (const m of b.ms) m.opacity = f; b.g.visible = f > 0.02; }
    if (coaster && LM[5].visible) { const c = coaster, h = c.curve.getPointAt(c.u).y; c.v = Math.sqrt(Math.max(0.5, 5.2 - 3.0 * (h - 1.1))); c.u = (c.u + (c.v * dt) / c.len) % 1;
      c.cars.forEach((m, i) => { const u = (c.u - i * (0.27 / c.len) + 1) % 1, pt = c.curve.getPointAt(u), tg = c.curve.getTangentAt(u); m.position.copy(pt); m.position.y += 0.01; m.lookAt(pt.x + tg.x, pt.y + 0.01 + tg.y, pt.z + tg.z); }); }
    if (goldKing && LM[7].visible) { goldKing.k.rotation.y = t * 0.6; goldKing.h.material.opacity = 1; goldKing.h.visible = night; }
  }
  function place(G, MATS) {
    const stat = new T.Group();
    const put = (name, x, z, ry, s, y = 0.025, to = stat) => { const e = G[name]; if (!e) return null; const m = new T.Mesh(e.geo, MATS[e.pk]); m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(s); m.castShadow = true; m.receiveShadow = true; to.add(m); return m; };
    // кольцевая дорога с переходами
    const S = 0.6, step = 1.2;
    for (let k = 0; k < 4; k++) {
      const th = (k * PI) / 2, nx = Math.cos(th), nz = Math.sin(th), tx = -nz, tz = nx;
      for (let i = 1; i <= 8; i++) { const u = -R + step * i; put(i === 4 && G.road_straight_crossing ? 'road_straight_crossing' : 'road_straight', R * nx + u * tx, R * nz + u * tz, -th + ROAD_ROT, S); }
      const cx = R * (nx + Math.cos(th + PI / 2)), cz = R * (nz + Math.sin(th + PI / 2)); put('road_corner', cx, cz, -th + CORNER_ROT, S);
    }
    for (let k = 0; k < 4; k++) {
      const th = (k * PI) / 2, nx = Math.cos(th), nz = Math.sin(th), tx = -nz, tz = nx;
      for (let i = -2; i <= 2; i++) { const u = i * 2.4, r = R + 0.78, x = r * nx + u * tx, z = r * nz + u * tz; put('streetlight', x, z, Math.atan2(-nz, nx), 0.75, 0); halo(x - nx * 0.18, 0.7, z - nz * 0.18, 0.7); }
    }
    // набережная: скамейки, кусты, старинные фонари
    for (let i = -3; i <= 3; i++) { const x = i * 2.1 + 1.05; if (Math.abs(x) > 7.5) continue; put('bench', x, -6.55, PI, 0.9, -0.03); put(G.bush_C ? 'bush_C' : 'bush', x + 0.55, -6.47, i, 0.75, -0.03); if (G.streetlight_old_single) { put('streetlight_old_single', x - 0.6, -6.45, 0, 0.75, -0.03); halo(x - 0.6, 0.48, -6.45, 0.55); } }
    // парк перед кварталом
    if (G.park_base_decorated_trees) for (let i = -4; i <= 4; i++) put(i % 2 ? 'park_base_decorated_bushes' : 'park_base_decorated_trees', i * 1.2, 6.95, (i & 2) ? PI : 0, 0.6, 0.0);
    // лес KayKit Forest Nature Pack: деревья, кусты, камни, трава, холмы (один материал, после bake одна отрисовка)
    if (G.Tree_1_A) {
      natG.visible = false;
      const TR = ['Tree_1_A', 'Tree_3_A', 'Tree_5_B', 'Tree_6_A', 'Tree_2_B', 'Tree_7_B', 'Tree_4_B'];
      let k = 0; const tree = (x, z, s = 1, y = 0) => { const n = TR[k++ % TR.length]; put(n, x, z, k * 2.39, (n === 'Tree_1_A' || n === 'Tree_3_A' ? 0.27 : 0.2) * s, y); };
      // боковые аллеи за дорогой
      for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) { const z = -3.9 + i * 2.05 + (sx > 0 ? 0.9 : 0); tree(sx * (7.35 + (i % 2) * 0.55), z, 0.9 + (i % 3) * 0.12); }
      // холмы в дальних углах острова, на них рощи
      for (const sx of [-1, 1]) {
        put('Hill_12x6x2', sx * 5.9, 8.75, 0, 0.27, -0.02);
        put('Hill_4x4x2', sx * 7.6, 7.4, sx * 0.3, 0.3, -0.02);
        for (const [dx, dz] of [[-1.1, -0.15], [0, 0.25], [1.05, -0.1], [-0.5, 0.45]]) tree(sx * 5.9 + dx, 8.75 + dz, 0.95, 0.52);
        tree(sx * 7.55, 7.35, 1.05, 0.58);
        put('Bush_4_E', sx * 7.1, 6.55, sx, 0.22, 0); put('Bush_2_D', sx * 4.3, 8.15, -sx, 0.3, 0);
      }
      // ещё деревья за парком
      for (const x of [-2.9, -0.9, 1.1, 3.0]) tree(x, 8.95 + (Math.abs(x) % 2) * 0.15, 0.85);
      // камни у воды: края пляжа и маяк
      for (const [n, x, z, s, ry] of [['Rock_1_J', 8.45, -7.25, 0.22, 0.4], ['Rock_3_M', -8.5, -7.15, 0.2, 1.2], ['Rock_2_C', -8.15, -6.6, 0.3, 0.3], ['Rock_5_C', 8.0, -6.55, 0.35, 2], ['Rock_1_D', 6.9, -8.6, 0.32, 1], ['Rock_3_F', 8.4, -8.9, 0.32, 0.2], ['Rock_1_J', 8.8, 3.6, 0.17, 2.2], ['Rock_1_D', -8.75, 1.4, 0.3, 0.7], ['Rock_3_M', -8.7, 6.2, 0.16, 0.1], ['Rock_2_C', 8.65, -2.3, 0.26, 1.4]]) put(n, x, z, ry, s, n === 'Rock_3_F' || n === 'Rock_3_M' ? -0.12 : -0.08);
      // кусты и трава вдоль дорожек
      for (let i = 0; i < 18; i++) { const sx = i % 2 ? 1 : -1, z = -5.6 + (i >> 1) * 1.45; put(i % 3 ? 'Grass_2_C' : 'Grass_1_B', sx * (6.55 + ((i * 37) % 7) * 0.08), z, i, 0.32, 0); if (i % 4 === 0) put(i % 8 ? 'Bush_1_C' : 'Bush_3_A', sx * 7.95, z + 0.5, i, 0.3, 0); }
    } else if (G.tree_A) [[-7.0, -4.0, 'tree_A'], [7.1, -3.6, 'tree_D'], [-7.8, 2.4, 'tree_C'], [7.9, 5.6, 'tree_E'], [-7.9, 5.2, 'tree_B'], [7.8, -1.9, 'tree_A'], [-3.6, 8.6, 'tree_D'], [3.7, 8.7, 'tree_C'], [-1.1, 8.9, 'tree_E'], [1.2, 8.8, 'tree_A']].forEach(([x, z, n], i) => put(n, x, z, i * 1.3, 0.62 + (i % 3) * 0.06, 0));
    for (const [x, z, n] of [[-6.6, 4.8, 'bush_A'], [6.7, -4.8, 'bush_B'], [6.6, 2.3, 'bush_A'], [-6.7, -2.1, 'bush_B']]) put(G[n] ? n : 'bush', x, z, x, 0.7, 0);
    for (const [x, z] of [[-6.3, 6.3], [6.3, 6.3], [6.35, -2.4], [-6.35, 2.4]]) put('firehydrant', x, z, 0, 0.8, 0);
    for (const [x, z] of [[-6.25, -1.2], [6.25, 3.6], [-3.6, 6.3], [2.4, 6.3]]) put('trash_A', x, z, 0, 1.2, 0);
    // машины на кольце
    ['car_taxi', 'car_sedan', 'car_hatchback', 'car_police', 'car_stationwagon'].forEach((n, i) => { const m = put(n, 0, 0, 0, 0.55, 0.08, kitG); if (m) { m.castShadow = false; m.traverse((o) => { o.castShadow = false; }); } if (m) cars.push({ m, d: i * 9.5, v: 0.55 + (i % 3) * 0.12, dir: i % 2 ? -1 : 1 }); });
    bake(stat); kitG.add(stat); markShadow();

    /* ---------- «Город растёт»: достопримечательности открываются за решённые головоломки ---------- */
    const mesh = (name, s, to) => { const e = G[name]; if (!e) return null; const m = new T.Mesh(e.geo, MATS[e.pk]); m.scale.setScalar(s); m.castShadow = false; m.receiveShadow = true; to.add(m); return m; };
    const grp = (i, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); g.visible = false; world.add(g); LM[i] = g; return g; };
    // 0: кот Симба гуляет по набережной
    { const g = grp(0); const m = mesh('animal-cat', 0.2, g); if (m) { blob(m, 1.9, 0.02); pets.push({ m, x: -2, z: -6.62, tx: 2, tz: -6.62, t: 0, wait: 0, reg: [-6.2, 6.2, -6.75, -6.5], sp: 0.75, simba: true }); nameTag.position.set(0, 2.5, 0); nameTag.scale.set(3.6, 0.9, 1); m.add(nameTag); } }
    // 1: питомцы в парке
    { const g = grp(1); [['animal-dog', -3], ['animal-bunny', 0.5], ['animal-chick', 3.4]].forEach(([n, x], i) => { const m = mesh(n, n === 'animal-chick' ? 0.13 : 0.17, g); if (m) { blob(m, 1.9, 0.02); pets.push({ m, x, z: 6.9, tx: x, tz: 6.9, t: 0, wait: i * 0.7, reg: [-5.2, 5.2, 6.55, 7.25], sp: 0.5 + i * 0.12 }); } }); }
    // 2: пирс с ларьками
    { const g = grp(2, -4.4, 0, -7.0), b = mk(g, false);
      b.box(1.5, 0.08, 4.6, '#a9794d', 0, 0.06, -2.15); for (let i = 0; i < 9; i++) b.box(1.5, 0.012, 0.03, '#8a6038', 0, 0.141, -0.2 - i * 0.5);
      for (const sx of [-1, 1]) { for (let i = 0; i < 5; i++) b.box(0.1, 0.5, 0.1, '#6b4a2b', sx * 0.68, -0.3, -0.5 - i * 0.95); b.box(0.04, 0.04, 4.3, '#f3ead8', sx * 0.72, 0.34, -2.25); for (let i = 0; i < 8; i++) b.box(0.04, 0.24, 0.04, '#f3ead8', sx * 0.72, 0.14, -0.2 - i * 0.6); }
      for (const [x, z] of [[-0.66, -1.2], [0.66, -2.6], [-0.66, -4.0]]) b.box(0.04, 0.62, 0.04, '#2f3d4a', x, 0.14, z);
      bake(g); g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      for (const [x, z] of [[-0.66, -1.2], [0.66, -2.6], [-0.66, -4.0]]) { const l = new T.Mesh(new T.SphereGeometry(0.07, 8, 6), glowMat('#ffd27a')); l.position.set(x, 0.8, z); g.add(l); }
      const e = mesh('park-entrance', 0.42, g); if (e) { e.position.set(0, 0.1, 0.25); e.castShadow = true; }
      const f = mesh('stall-food', 0.5, g); if (f) { f.position.set(-0.36, 0.14, -1.9); f.rotation.y = PI / 2; f.castShadow = true; }
      const d = mesh('stall-drinks', 0.5, g); if (d) { d.position.set(0.36, 0.14, -3.2); d.rotation.y = -PI / 2; d.castShadow = true; } }
    // 3: колесо обозрения на конце пирса
    { const g = grp(3, -4.4, 0.14, -11.1), b = mk(g, false), Rw = 1.3, hub = 1.62;
      for (const sz of [-1, 1]) for (const sx of [-1, 1]) { const leg = new T.Mesh(new T.CylinderGeometry(0.04, 0.05, 1.8, 6), mat('#e9eef2')); leg.position.set(sx * 0.42, 0.82, sz * 0.2); leg.rotation.z = -sx * 0.5; g.add(leg); }
      b.box(1.3, 0.06, 0.7, '#8a6038', 0, 0, 0);
      const wheel = new T.Group(); wheel.position.set(0, hub, 0); g.add(wheel);
      const rimM = mat('#f25c54'), spokeM = mat('#e9eef2');
      for (const sz of [-0.13, 0.13]) { const rim = new T.Mesh(new T.TorusGeometry(Rw, 0.03, 6, 40), rimM); rim.position.z = sz; wheel.add(rim); const rim2 = new T.Mesh(new T.TorusGeometry(Rw * 0.55, 0.018, 5, 28), spokeM); rim2.position.z = sz; wheel.add(rim2); }
      for (let i = 0; i < 8; i++) { const a = (i * PI) / 4; const sp = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, Rw * 2, 5), spokeM); sp.rotation.z = a; if (i < 4) wheel.add(sp); }
      const cols = ['#f25c54', '#f2c230', '#3fa7d6', '#59cd90', '#ee6c9b', '#f79d65', '#7c5bd6', '#35c2c1'], cabs = [];
      for (let i = 0; i < 8; i++) { const a = (i * PI) / 4, c = new T.Group(); c.position.set(Math.cos(a) * Rw, Math.sin(a) * Rw, 0);
        const body = new T.Mesh(new T.BoxGeometry(0.24, 0.17, 0.22), mat(cols[i])); body.position.y = -0.17; c.add(body);
        const roof = new T.Mesh(new T.ConeGeometry(0.19, 0.1, 4), mat('#fff6ea')); roof.position.y = -0.03; roof.rotation.y = PI / 4; c.add(roof);
        const bulb = new T.Mesh(new T.SphereGeometry(0.045, 6, 5), glowMat(cols[i])); c.add(bulb); const hl = new T.Sprite(haloMat); hl.scale.set(0.42, 0.42, 1); c.add(hl); c.userData.hl = hl; wheel.add(c); cabs.push(c); }
      const hubM = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 0.36, 10), glowMat('#ffd27a')); hubM.rotation.x = PI / 2; wheel.add(hubM);
      ferris = { wheel, cabs }; g.rotation.y = 0.0; }
    // 4: трамвай на кольце
    { const g = grp(4); const m = mesh('train-tram-classic', 0.2, g); if (m) { m.position.y = 0.08; trams.push({ m, d: 14, v: 0.42, dir: 1 }); } }
    // 5: американские горки над левой аллеей (вагончики Kenney Coaster Kit, рельсы строятся по кривой)
    { const g = grp(5); const P = [[-7.0, 1.2, -4.6], [-8.1, 1.8, -3.6], [-8.25, 2.6, -1.5], [-7.4, 1.5, -0.2], [-8.1, 1.25, 1.2], [-8.25, 2.3, 3.2], [-7.7, 1.7, 4.9], [-6.85, 1.2, 4.3], [-6.9, 1.55, 2.0], [-6.75, 1.1, -0.5], [-6.8, 1.5, -2.8]].map((q) => new T.Vector3(q[0], q[1], q[2]));
      const curve = new T.CatmullRomCurve3(P, true, 'catmullrom', 0.5), N = 220, up = new T.Vector3(0, 1, 0), L = [], Rr = [];
      const railM = mat('#e2572c'), supM = matNS('#e9eef2'), tieM = matNS('#8a6038');
      const ties = new T.InstancedMesh(new T.BoxGeometry(0.2, 0.02, 0.035), tieM, N / 2), sups = new T.InstancedMesh(new T.CylinderGeometry(0.022, 0.022, 1, 5), supM, N / 11 | 0), d = new T.Object3D(); let ns = 0;
      for (let i = 0; i < N; i++) { const u = i / N, pt = curve.getPointAt(u), tg = curve.getTangentAt(u), side = new T.Vector3().crossVectors(tg, up).normalize();
        L.push(pt.clone().addScaledVector(side, 0.075)); Rr.push(pt.clone().addScaledVector(side, -0.075));
        if (i % 2 === 0) { d.position.copy(pt); d.position.y -= 0.02; d.lookAt(pt.clone().add(tg)); d.rotateY(PI / 2); d.scale.set(1, 1, 1); d.updateMatrix(); ties.setMatrixAt(i / 2, d.matrix); }
        if (i % 11 === 0 && ns < sups.count) { d.rotation.set(0, 0, 0); d.position.set(pt.x, pt.y / 2 - 0.02, pt.z); d.scale.set(1, pt.y - 0.02, 1); d.updateMatrix(); sups.setMatrixAt(ns++, d.matrix); } }
      for (const pts of [L, Rr]) { const tube = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), N, 0.02, 5, true), railM); tube.castShadow = true; g.add(tube); }
      ties.castShadow = false; sups.castShadow = true; g.add(ties, sups);
      const cars = ['coaster-train-front', 'coaster-train', 'coaster-train'].map((n) => { const m = mesh(n, 0.2, g); return m; }).filter(Boolean);
      coaster = { curve, cars, u: 0, v: 1.2, len: curve.getLength() }; }
    // 6: воздушные шары
    { const g = grp(6); const stripes = (c1, c2) => tex(cnv(64, 32, (q) => { for (let i = 0; i < 8; i++) { q.fillStyle = i % 2 ? c1 : c2; q.fillRect(i * 8, 0, 8, 32); } }));
      [['#f25c54', '#fff6ea', 9.6, 3.4, 0.0], ['#3fa7d6', '#f2c230', 11.4, 4.2, 2.2], ['#59cd90', '#fff6ea', 10.4, 3.8, 4.3]].forEach(([c1, c2, rad, y, ph]) => { const bl = new T.Group();
        const env = new T.Mesh(new T.SphereGeometry(0.46, 16, 12), new T.MeshStandardMaterial({ map: stripes(c1, c2), roughness: 0.7, transparent: true })); env.scale.y = 1.18; env.position.y = 0.62; bl.add(env);
        const neck = new T.Mesh(new T.ConeGeometry(0.2, 0.3, 10, 1, true), new T.MeshStandardMaterial({ color: c1, roughness: 0.7, side: T.DoubleSide, transparent: true })); neck.rotation.x = PI; neck.position.y = 0.06; bl.add(neck);
        const bas = new T.Mesh(new T.BoxGeometry(0.16, 0.12, 0.16), new T.MeshStandardMaterial({ color: 0x8a6038, transparent: true })); bas.position.y = -0.2; bl.add(bas);
        const fl = new T.Mesh(new T.SphereGeometry(0.035, 6, 5), glowMat('#ffb347')); fl.position.y = -0.06; bl.add(fl);
        g.add(bl); balloons.push({ g: bl, rad, y, ph, ms: [env.material, neck.material, bas.material] }); }); }
    // 7: золотой король на набережной
    { const g = grp(7, 1.45, 0, -6.3), b = mk(g, false); b.box(0.5, 0.1, 0.5, '#e9e2d0', 0, 0.02, 0); b.box(0.38, 0.14, 0.38, '#f6efe0', 0, 0.12, 0); bake(g);
      const e = G.chess_white_king; if (e) { const gm = new T.MeshStandardMaterial({ color: 0xf2c230, metalness: 0.85, roughness: 0.28, emissive: 0x6b4a00, emissiveIntensity: 0.35 }); const k = new T.Mesh(e.geo, gm); k.scale.setScalar(0.4); k.position.y = 0.26; k.castShadow = false; g.add(k); const h = new T.Sprite(haloMat); h.scale.set(1.3, 1.3, 1); h.position.y = 0.75; g.add(h); goldKing = { k, h }; blob(g, 0.8, 0.03); } }
    foMat = MATS.fo || null; setSeason(season);
    landReady = true; applyGrow(false);
    // лодки Kenney вместо самодельных
    if (G['boat-sail-a']) {
      boats.forEach((b) => { if (b.own) b.g.visible = false; });
      for (const [n, x, z, s, ry] of [['boat-sail-a', 2.6, -10.8, 0.3, 0.6], ['boat-sail-b', -3.6, -13.0, 0.28, -0.4], ['boat-fishing-small', 7.4, -13.4, 0.3, 1.2], ['boat-sail-a', -9.0, -10.6, 0.24, 2.0], ['boat-row-small', -4.6, -8.1, 0.17, 0.9]]) { const m = put(n, x, z, ry, s, -0.24, world); if (m) boats.push({ g: m, x, z, ph: x * 1.7, y0: -0.24 }); }
      for (const [x, z] of [[-1.5, -8.6], [1.8, -8.8], [5.2, -8.7], [-6.8, -8.6]]) { const m = put('buoy-flag', x, z, x, 0.13, -0.2, world); if (m) boats.push({ g: m, x, z, ph: z * 3 + x, y0: -0.2 }); }
    }
  }
  function rsq(d, a, rc) {
    const L = 2 * (a - rc), C = (PI * rc) / 2, P = 4 * (L + C); d = ((d % P) + P) % P;
    for (let k = 0; k < 4; k++) {
      const th = (k * PI) / 2, nx = Math.cos(th), nz = Math.sin(th), tx = -nz, tz = nx;
      if (d < L) { const u = -(a - rc) + d; return { x: a * nx + u * tx, z: a * nz + u * tz, hx: tx, hz: tz }; }
      d -= L;
      if (d < C) { const t2 = th + d / rc, cx = (a - rc) * (nx + tx), cz = (a - rc) * (nz + tz); return { x: cx + rc * Math.cos(t2), z: cz + rc * Math.sin(t2), hx: -Math.sin(t2), hz: Math.cos(t2) }; }
      d -= C;
    }
    return { x: a, z: 0, hx: 0, hz: 1 };
  }

  /* ---------- слои игры ---------- */
  const bldG = new T.Group(), ghostG = new T.Group(), ovG = new T.Group(), sprG = new T.Group(), fxG = new T.Group(), walkG = new T.Group();
  world.add(bldG, ghostG, ovG, sprG, fxG, walkG);
  /* склейка зданий: когда ничего не растёт, части всех зданий с одним материалом рисуются одним вызовом */
  const batchG = new T.Group(); world.add(batchG); let batchWant = 0, batched = [];
  function unbatch() { for (const c of [...batchG.children]) { batchG.remove(c); c.geometry.dispose(); } for (const m of batched) m.visible = true; batched = []; }
  function batchBlds() {
    unbatch(); const buckets = new Map(), inv = new T.Matrix4().copy(world.matrixWorld).invert(); bldG.updateMatrixWorld(true);
    for (const g of bldG.children) {
      const skip = new Set(); if (g.userData.sway) g.userData.sway.traverse((o) => skip.add(o));
      g.traverse((o) => {
        if (!o.isMesh || skip.has(o) || !o.visible || o.material.transparent || o.userData.keep) return;
        const gm = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld));
        const k = o.material.uuid; if (!buckets.has(k)) buckets.set(k, { m: o.material, list: [], cast: o.castShadow }); buckets.get(k).list.push(gm); batched.push(o);
      });
    }
    for (const { m, list, cast } of buckets.values()) { const me = new T.Mesh(mergeG(list), m); me.castShadow = cast; me.receiveShadow = true; batchG.add(me); list.forEach((x) => x.dispose()); }
    for (const o of batched) o.visible = false;
  }
  const blds = new Map(), pops = [], puffs = [];
  let occupied = new Set(), ghostTop = 0.5;
  const NEEDC = { food: '#ef8a2a', sport: '#1e88e5', know: '#7c5bd6', fest: '#e0a800' };
  const plateM = {}; for (const n in NEEDC) plateM[n] = new T.MeshBasicMaterial({ color: NEEDC[n], transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false });
  const frameM = { sel: new T.MeshBasicMaterial({ color: '#e4572e', toneMapped: false }), ghost: new T.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, transparent: true, opacity: 0.9 }), hint: new T.MeshBasicMaterial({ color: '#e4572e', toneMapped: false, transparent: true, opacity: 0.9 }) };
  const hintPlate = new T.MeshBasicMaterial({ color: '#e4572e', transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false });
  function frame(x, y, m) { const p = cellPos(x, y), g = new T.Group(); for (const [dx, dz, w, d] of [[0, -0.48, 1, 0.05], [0, 0.48, 1, 0.05], [-0.48, 0, 0.05, 1], [0.48, 0, 0.05, 1]]) { const me = new T.Mesh(BOX, m); me.scale.set(w, 0.03, d); me.position.set(p.x + dx, Y0 + 0.017, p.z + dz); g.add(me); } return g; }
  function plate(x, y, m, s = 0.9) { const p = cellPos(x, y), me = new T.Mesh(BOX, m); me.scale.set(s, 0.012, s); me.position.set(p.x, Y0 + 0.009, p.z); return me; }
  const wishDot = spriteMat('wishdot', 32, 32, (g) => { g.beginPath(); g.arc(16, 16, 12, 0, PI * 2); g.fillStyle = '#fffdf6'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#c9b89a'; g.stroke(); });
  const plaque = (k, ring, glyph) => spriteMat('pl' + k, 128, 128, (g) => { g.beginPath(); g.arc(64, 64, 54, 0, PI * 2); g.fillStyle = '#fffdf6'; g.fill(); g.lineWidth = 10; g.strokeStyle = ring; g.stroke(); g.font = '68px "Apple Symbols","Segoe UI Symbol","Noto Sans Symbols 2","DejaVu Sans",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1f2a30'; g.fillText(glyph + '︎', 64, 70); });
  const pips = (n, ok) => spriteMat('pp' + n + ok, 160, 56, (g) => { for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(30 + i * 50, 28, 17, 0, PI * 2); g.fillStyle = i < n ? (ok ? '#2c9f52' : '#f0a23a') : '#fffdf6'; g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.45)'; g.stroke(); } });
  const tip = (n) => spriteMat('tp' + n, 128, 64, (g) => { g.font = '700 48px Rubik, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = '#ffffff'; g.strokeText('+' + n, 64, 34); g.fillStyle = '#1d7a3e'; g.fillText('+' + n, 64, 34); });
  const wcBadge = spriteMat('wc', 64, 64, (g) => { g.fillStyle = '#1d6fd6'; g.beginPath(); if (g.roundRect) g.roundRect(4, 4, 56, 56, 12); else g.rect(4, 4, 56, 56); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(34, 15, 5.5, 0, PI * 2); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 5.5; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(32, 23); g.lineTo(32, 37); g.lineTo(42, 37); g.lineTo(47, 48); g.stroke(); g.lineWidth = 5; g.beginPath(); g.arc(30, 42, 11, -1.9, 1.1, true); g.stroke(); });

  /* ---------- жители: анимированные персонажи Kenney или простые фигурки ---------- */
  const walkers = [], PAL = ['#e4572e', '#1e88e5', '#49c06e', '#f2c230', '#7c5bd6', '#ff8fab', '#2f3d4a'], SKIN = ['#f1c9a5', '#c68c5c', '#8d5a3b', '#e8b48c'];
  let PEOPLE = null, wantN = 0, wantWc = 0;
  function freeCell() { for (let i = 0; i < 40; i++) { const x = (Math.random() * 8) | 0, y = (Math.random() * 8) | 0; if (!occupied.has(x + ',' + y)) return { x, y }; } return null; }
  function makeWalker(wc, idx) {
    const g = new T.Group(); let mixer = null, act = {};
    if (PEOPLE) {
      const keys = ['character-female-a', 'character-male-c', 'character-female-d', 'character-male-e'], tpl = PEOPLE[keys[idx % keys.length]];
      const ch = T.SkeletonUtils ? T.SkeletonUtils.clone(tpl.scene) : tpl.scene.clone(true); ch.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.frustumCulled = false; } }); g.add(ch); blob(g, 0.34, 0.004);
      if (wc && PEOPLE.wheelchair) { const w = PEOPLE.wheelchair.scene.clone(true); w.traverse((o) => { if (o.isMesh) o.castShadow = false; }); g.add(w); }
      mixer = new T.AnimationMixer(ch);
      const clip = (n) => tpl.animations.find((a) => a.name === n);
      for (const [k, n] of Object.entries(wc ? { move: 'wheelchair-move-forward', idle: 'wheelchair-sit', cheer: 'wheelchair-look-left' } : { move: 'walk', idle: 'idle', cheer: 'emote-yes' })) { const c = clip(n); if (c) act[k] = mixer.clipAction(c); }
      if (act.cheer) { act.cheer.setLoop(T.LoopOnce, 1); act.cheer.clampWhenFinished = false; }
      (act.idle || act.move) && (act.idle || act.move).play();
      g.scale.setScalar(0.36);
    } else {
      const b = mk(g, false); b.cyl(0.028, 0.04, 0.1, 6, PAL[idx % PAL.length], 0, 0.03, 0); b.box(0.05, 0.035, 0.03, '#3b4a5a', 0, 0, 0); b.sph(0.033, SKIN[(Math.random() * 4) | 0], 0, 0.165, 0, 1); bake(g); g.scale.setScalar(1.5);
    }
    blob(g, PEOPLE ? 0.5 : 0.14, 0.004);
    return { g, mixer, act, cur: 'idle', wc };
  }
  function ensureWalkers(n, nWc) {
    wantN = n; wantWc = nWc; const total = n + nWc;
    while (walkers.length > total || (walkers.length && walkers.filter((w) => w.wc).length !== Math.min(nWc, walkers.length))) { const w = walkers.pop(); walkG.remove(w.g); dispose(w.g); }
    while (walkers.length < total) { const c = freeCell(); if (!c) break; const wc = walkers.filter((w) => w.wc).length < nWc; const w = makeWalker(wc, walkers.length); Object.assign(w, { x: c.x, y: c.y, fx: c.x, fy: c.y, t: 1, wait: Math.random() * 2 }); const p = cellPos(c.x, c.y); w.g.position.set(p.x, Y0, p.z); walkG.add(w.g); walkers.push(w); }
  }
  function setAct(w, k) { if (!w.mixer || w.cur === k || !w.act[k]) return; const from = w.act[w.cur]; w.act[k].reset().fadeIn(0.25).play(); if (from) from.fadeOut(0.25); w.cur = k; }
  function people(data) {
    if (!data || !data.glbs || !T.GLTFLoader) return;
    const L = new T.GLTFLoader(), out = {}; let left = Object.keys(data.glbs).length;
    for (const [n, b64] of Object.entries(data.glbs)) {
      const u = dec(b64, Uint8Array);
      L.parse(u.buffer, '', (gl) => { out[n] = gl; if (--left === 0) { PEOPLE = out; while (walkers.length) { const w = walkers.pop(); walkG.remove(w.g); } ensureWalkers(wantN, wantWc); } }, () => { if (--left === 0 && Object.keys(out).length) { PEOPLE = out; ensureWalkers(wantN, wantWc); } });
    }
  }
  function cheer() { for (const p of pets) if (p.simba) p.jump = 1.35; for (const w of walkers) if (w.act.cheer) { w.wait = 1.6; w.t = 1; setAct(w, 'cheer'); } }
  function stepWalker(w, dt) {
    if (w.mixer) w.mixer.update(dt);
    if (w.t >= 1) {
      w.wait -= dt; if (w.wait > 0) { if (w.cur !== 'cheer' || w.wait < 0.2) setAct(w, 'idle'); return; }
      const opts = []; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const x = w.x + dx, y = w.y + dy; if (x >= 0 && y >= 0 && x < 8 && y < 8 && !occupied.has(x + ',' + y)) opts.push([x, y]); }
      if (!opts.length) { w.wait = 1; return; }
      let pick = opts[(Math.random() * opts.length) | 0];
      if (attract) { const dist = (x, y) => Math.max(Math.abs(x - attract.x), Math.abs(y - attract.y)); if (dist(w.x, w.y) <= 1) { w.wait = 1.4; if (w.act && w.act.cheer) { setAct(w, 'cheer'); } return; } opts.sort((a, b) => dist(a[0], a[1]) - dist(b[0], b[1])); pick = opts[0]; }
      const [nx, ny] = pick; w.fx = w.x; w.fy = w.y; w.x = nx; w.y = ny; w.t = 0; w.wait = !attract && Math.random() < 0.35 ? 1 + Math.random() * 2.5 : 0;
      setAct(w, 'move');
    }
    w.t = Math.min(1, w.t + dt * (w.wc ? 0.5 : 0.6) / (Math.abs(w.x - w.fx) + Math.abs(w.y - w.fy) > 1 ? 1.41 : 1));
    const a = cellPos(w.fx, w.fy), b = cellPos(w.x, w.y), p = a.clone().lerp(b, w.t);
    w.g.position.set(p.x, Y0 + (w.mixer ? 0 : Math.abs(Math.sin(w.t * PI * 3)) * 0.02), p.z);
    const ty = Math.atan2(b.x - a.x, b.z - a.z); let d = ty - w.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); w.g.rotation.y += d * Math.min(1, dt * 10);
  }

  /* ---------- синхронизация с игрой ---------- */
  const puffGeo = new T.IcosahedronGeometry(0.06, 0), puffMat = new T.MeshStandardMaterial({ color: '#fffaf0', roughness: 1, transparent: true, opacity: 0.85, depthWrite: false });
  const sites = [], scafM = matNS('#f2c230'), craneM = matNS('#e2572c');
  function scaffold(g) {
    const h = Math.max(0.5, (g.userData.top || 0.6) - Y0 + 0.12), s = new T.Group(), b = mk(s, false); s.position.copy(g.position);
    for (const [x, z] of [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]]) b.box(0.035, h, 0.035, scafM, x, Y0, z);
    for (let y = 0.28; y < h; y += 0.3) { for (const z of [-0.42, 0.42]) b.box(0.87, 0.025, 0.025, scafM, 0, Y0 + y, z); for (const x of [-0.42, 0.42]) b.box(0.025, 0.025, 0.87, scafM, x, Y0 + y, 0); }
    b.box(0.05, h + 0.5, 0.05, craneM, 0.5, Y0, -0.5);
    const jib = new T.Group(); jib.position.set(0.5, Y0 + h + 0.45, -0.5); const jb = mk(jib, false); jb.box(0.9, 0.04, 0.04, craneM, -0.3, 0, 0); jb.box(0.012, 0.3, 0.012, '#2f3d4a', -0.62, -0.3, 0); jb.box(0.07, 0.05, 0.07, '#2f3d4a', -0.62, -0.33, 0); s.add(jib);
    s.traverse((o) => { o.castShadow = false; }); fxG.add(s); sites.push({ s, jib, t: 0, dur: 1.15 });
  }
  function stepSites(dt) { for (let i = sites.length - 1; i >= 0; i--) { const q = sites[i]; q.t += dt; q.jib.rotation.y = -0.6 + q.t * 2.6; const k = q.t / q.dur; if (k > 0.82) q.s.scale.setScalar(Math.max(0.001, 1 - (k - 0.82) / 0.18)); if (k >= 1) { fxG.remove(q.s); dispose(q.s); sites.splice(i, 1); } } }
  function pop(g, from, fresh) {
    const build = fresh && !quiet && g.userData.kind !== 'T';
    g.scale.setScalar(Math.max(0.001, from)); pops.push({ g, t: 0, from, build }); if (build) { g.scale.set(1, 0.001, 1); scaffold(g); }
    if (fresh) for (let i = 0; i < 10; i++) { const m = new T.Mesh(puffGeo, puffMat), a = (i / 10) * PI * 2; m.position.set(g.position.x, Y0 + 0.05, g.position.z); fxG.add(m); puffs.push({ m, a, t: 0, x: g.position.x, z: g.position.z }); }
  }
  const heartMat = spriteMat('heart', 64, 64, (g) => { g.fillStyle = '#ef476f'; g.beginPath(); g.moveTo(32, 54); g.bezierCurveTo(4, 34, 10, 8, 32, 22); g.bezierCurveTo(54, 8, 60, 34, 32, 54); g.fill(); });
  const hearts = [], prevHappy = new Map(); let attract = null, firstSync = true, quiet = true, lastScene = null;
  function stepHearts(dt, t) {
    for (let i = hearts.length - 1; i >= 0; i--) { const h = hearts[i]; h.t += dt; const k = h.t / 1.3; h.s.position.y = h.y0 + k * 0.7; const q = 0.2 + 0.16 * Math.min(1, h.t * 6); h.s.scale.set(q, q, 1); h.s.material.opacity = 1; h.s.visible = k < 1 && h.t > 0; if (k >= 1) { fxG.remove(h.s); h.s.material.dispose(); hearts.splice(i, 1); } }
    for (const s of sprG.children) if (s.userData.wish) { s.position.y = s.userData.y0 + 0.035 * Math.sin(t * 2.4 + s.userData.ph); }
    if (attract) { attract.ttl -= dt; if (attract.ttl <= 0) attract = null; }
  }
  function sync(d) {
    markShadow(); poke(); unbatch(); batchWant = performance.now() + 1300; quiet = firstSync || d.scene !== lastScene; if (d.scene !== lastScene) { prevHappy.clear(); attract = null; } lastScene = d.scene;
    const seen = new Set();
    for (const o of d.list) {
      const k = o.x + ',' + o.y, lv = o.k === 'H' ? (d.ev.get(k) || { level: 1 }).level : 1;
      const sig = [o.k, o.style, lv, o.wc ? 1 : 0, o.ramp ? 1 : 0].join('|'); seen.add(k);
      const cur = blds.get(k); if (cur && cur.sig === sig) continue;
      if (cur) { bldG.remove(cur.g); dispose(cur.g); }
      const g = build(o, lv, false), p = cellPos(o.x, o.y); g.position.copy(p); g.userData.cell = { x: o.x, y: o.y }; g.userData.kind = o.k;
      if (!cur && !quiet && o.k !== 'H' && o.k !== 'T') attract = { x: o.x, y: o.y, ttl: 7 };
      bldG.add(g); blds.set(k, { g, sig, top: g.userData.top }); pop(g, cur && cur.sig.split('|')[0] === o.k ? 0.75 : 0, !cur);
    }
    for (const [k, v] of blds) if (!seen.has(k)) { bldG.remove(v.g); dispose(v.g); blds.delete(k); }
    ghostG.children.forEach(dispose); ghostG.clear();
    if (d.ghost) { const g = build(d.ghost, 1, true), p = cellPos(d.ghost.x, d.ghost.y); g.position.copy(p); ghostG.add(g); ghostTop = g.userData.top; }
    ovG.clear();
    if (d.all) for (const [k, set] of d.all) { const [x, y] = k.split(',').map(Number), p = cellPos(x, y); [...set].forEach((n, i) => { const m = new T.Mesh(geo('dot', () => new T.CylinderGeometry(0.075, 0.075, 0.012, 14)), plateM[n]); m.position.set(p.x - (set.size - 1) * 0.1 + i * 0.2, Y0 + 0.01, p.z); ovG.add(m); }); }
    if (d.cover) for (const [x, y] of d.cover.cells) ovG.add(plate(x, y, plateM[d.cover.need]));
    if (d.sel) ovG.add(frame(d.sel.x, d.sel.y, frameM.sel));
    if (d.ghost) ovG.add(frame(d.ghost.x, d.ghost.y, frameM.ghost));
    if (d.hint) { ovG.add(frame(d.hint.x, d.hint.y, frameM.hint)); ovG.add(plate(d.hint.x, d.hint.y, hintPlate, 0.96)); }
    sprG.clear();
    const all = d.ghost ? d.list.concat([d.ghost]) : d.list;
    for (const o of all) {
      const k = o.x + ',' + o.y, p = cellPos(o.x, o.y), top = o === d.ghost ? ghostTop : (blds.get(k) || { top: 0.5 }).top;
      if (o.k !== 'H' && o.k !== 'T') sprG.add(spr(plaque(o.k, NEEDC[opt.KINDS[o.k].need], opt.GL[o.k]), 0.42, 0.42, p.x, top + 0.26, p.z));
      if ((o.wc && o.k === 'H') || (o.ramp && o.k !== 'H')) sprG.add(spr(wcBadge, 0.24, 0.24, p.x + 0.36, Y0 + 0.34, p.z + 0.36));
    }
    for (const h of d.houses) {
      const k = h.x + ',' + h.y, p = cellPos(h.x, h.y), top = d.ghost && d.ghost.x === h.x && d.ghost.y === h.y ? ghostTop : (blds.get(k) || { top: 0.5 }).top;
      sprG.add(spr(pips(Math.min(h.happy, 3), h.happy >= d.need), 0.5, 0.175, p.x, top + 0.17, p.z));
      if (h.delta > 0) sprG.add(spr(tip(h.delta), 0.56, 0.28, p.x, top + 0.45, p.z));
      else if (h.wish && !d.ghost) { const w = spr(plaque(h.wish, NEEDC[opt.KINDS[h.wish].need], opt.GL[h.wish]), 0.26, 0.26, p.x + 0.3, top + 0.42, p.z); w.userData = { wish: true, y0: top + 0.42, ph: h.x * 1.7 + h.y }; sprG.add(w); const q = spr(wishDot, 0.07, 0.07, p.x + 0.17, top + 0.27, p.z); q.userData = { wish: true, y0: top + 0.27, ph: h.x * 1.7 + h.y + 0.6 }; sprG.add(q); }
      if (!d.ghost) { const was = prevHappy.get(k); if (!quiet && was !== undefined && h.happy > was) for (let j = 0; j < Math.min(3, h.happy - was + 1); j++) { const s = new T.Sprite(heartMat.clone()); s.position.set(p.x + (j - 1) * 0.16, top + 0.3, p.z); s.renderOrder = 21; s.visible = false; fxG.add(s); hearts.push({ s, t: -j * 0.16, y0: top + 0.3 }); } prevHappy.set(k, h.happy); }
    }
    if (!d.ghost) for (const k of [...prevHappy.keys()]) if (!d.houses.some((h) => h.x + ',' + h.y === k)) prevHappy.delete(k);
    firstSync = false;
    occupied = new Set(d.list.map((o) => o.x + ',' + o.y));
    ensureWalkers(d.walkers, d.wc || 0);
  }

  /* ---------- тема: день и вечер ---------- */
  function setTheme(dark) {
    markShadow();
    night = !!dark;
    const sky = night ? '#0f2436' : '#bfe6ee';
    scene.background = tex(cnv(4, 256, (g) => { const q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, night ? '#050d18' : '#58b6e6'); q.addColorStop(0.55, night ? '#0f2436' : '#bfe6ee'); q.addColorStop(1, sky); g.fillStyle = q; g.fillRect(0, 0, 4, 256); })); scene.fog = new T.Fog(sky, 28, 60);
    hemi.color.set(night ? '#7d93c4' : '#e3f2ff'); hemi.groundColor.set(night ? '#3a3020' : '#e9d6a6'); hemi.intensity = night ? 0.42 : 0.62;
    sun.color.set(night ? '#ffb47a' : '#fff1da'); sun.intensity = night ? 0.8 : 1.75; sun.position.set(night ? -9 : -6, night ? 7.5 : 12, night ? 4 : 7);
    waterMat.color.set(night ? '#5d7f9a' : '#ffffff');
    for (const m of facMats) m.emissiveIntensity = night ? 0.95 : 0;
    for (const m of glowMats) m.emissiveIntensity = night ? 2.4 : 0.15;
    halos.visible = night; beam.visible = night;
    labels();
  }

  /* ---------- камера и касания ---------- */
  const cam = { yaw: PI / 4, yawT: PI / 4, zoom: 1, zoomT: 1, pitch: 0.74 };
  // кинематографичный влёт при запуске: издалека и низко, по дуге к обычному виду. Любое касание его завершает.
  let intro = null, shotPending = false;
  try { if (!navigator.webdriver && !matchMedia('(prefers-reduced-motion: reduce)').matches && !/[?&]nointro/.test(location.search) || /[?&]intro/.test(location.search)) intro = { t: 0, dur: 3.4 }; } catch (e) { }
  if (intro) { cam.yaw = PI / 4 - 2.1; cam.zoom = 0.4; cam.pitch = 0.3; }
  function stepIntro(dt) { intro.t += dt; const k = Math.min(1, intro.t / intro.dur), e = k * k * k * (k * (6 * k - 15) + 10); cam.yaw = PI / 4 - 2.1 * (1 - e); cam.zoom = 0.4 + 0.6 * e; cam.pitch = 0.3 + 0.44 * e; if (k >= 1) endIntro(); }
  function endIntro() { if (!intro) return; intro = null; cam.yaw = cam.yawT; cam.zoom = cam.zoomT; cam.pitch = 0.74; }
  const target = new T.Vector3(0, 0.25, -0.2);
  function placeCamera() {
    const t = Math.tan(T.MathUtils.degToRad(camera.fov / 2)), r = Math.max(8.0 / (2 * t), 12.4 / (2 * t * camera.aspect)) / cam.zoom;
    camera.position.set(target.x + Math.sin(cam.yaw) * Math.cos(cam.pitch) * r, target.y + Math.sin(cam.pitch) * r, target.z + Math.cos(cam.yaw) * Math.cos(cam.pitch) * r);
    camera.lookAt(target);
  }
  function resize() { const w = stage.clientWidth || 1, h = stage.clientHeight || 1; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  const ro = new ResizeObserver(resize); ro.observe(stage); resize();
  const ray = new T.Raycaster(), ndc = new T.Vector2(), ground = new T.Plane(new T.Vector3(0, 1, 0), -Y0), hitP = new T.Vector3();
  function pick(cx, cy) {
    const r = canvas.getBoundingClientRect(); ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    for (const h of ray.intersectObjects(bldG.children, true)) { let o = h.object; while (o && !o.userData.cell) o = o.parent; if (o) return o.userData.cell; }
    if (ray.ray.intersectPlane(ground, hitP)) { const x = Math.floor(hitP.x + 4), y = Math.floor(4 - hitP.z); if (x >= 0 && x < 8 && y >= 0 && y < 8) return { x, y }; }
    return null;
  }
  const ptrs = new Map(); let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) drag = { x0: e.clientX, y0: e.clientY, yaw: cam.yawT, moved: false };
    else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; drag = { pinch: Math.hypot(a.x - b.x, a.y - b.y) || 1, zoom: cam.zoomT, moved: true }; }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!ptrs.has(e.pointerId) || !drag) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (drag.pinch && ptrs.size === 2) { const [a, b] = [...ptrs.values()]; cam.zoomT = Math.min(2.2, Math.max(0.75, drag.zoom * Math.hypot(a.x - b.x, a.y - b.y) / drag.pinch)); return; }
    const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 9) { drag.moved = true; onRotate && onRotate(); }
    if (drag.moved && !drag.pinch) { cam.yawT = drag.yaw - dx * 0.009; cam.yaw = cam.yawT; }
  });
  const up = (e) => {
    const wasTap = drag && !drag.moved && ptrs.size === 1;
    ptrs.delete(e.pointerId);
    if (wasTap && e.type === 'pointerup') { const c = pick(e.clientX, e.clientY); if (c) onPick(c.x, c.y); }
    if (!ptrs.size) drag = null;
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); cam.zoomT = Math.min(2.2, Math.max(0.75, cam.zoomT * (e.deltaY > 0 ? 0.92 : 1.08))); }, { passive: false });

  /* ---------- цикл ---------- */
  let last = performance.now(), frames = 0, skipped = 0;
  // экономия: через 20 с без касаний город рисуется вдвое реже
  let shadowN = 0, lastPoke = performance.now(), fAcc = 0, fN = 0, fT0 = 0, fpsNow = 0, odd = false;
  function poke() { lastPoke = performance.now(); }
  for (const ev of ['pointerdown', 'wheel']) canvas.addEventListener(ev, () => endIntro(), { passive: true });
  for (const ev of ['pointerdown', 'wheel', 'keydown']) window.addEventListener(ev, poke, { passive: true });
  function adapt(ms) {
    fAcc += ms; fN++;
    if (fAcc < 2500) return;
    const avg = fAcc / fN; fpsNow = Math.round(1000 / avg); fAcc = 0; fN = 0;
    if (qForced !== null || quality >= 3 || avg < 24 || performance.now() - fT0 < 3000) return;
    quality++; renderer.setPixelRatio(QDPR[quality]); resize();
    if (quality === 2) { sun.shadow.mapSize.set(1024, 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } markShadow(); }
  }
  function loop(now) {
    requestAnimationFrame(loop); frames++;
    if (document.hidden || !stage.offsetParent) { last = now; skipped++; return; }
    const busy = intro || sites.length || hearts.length || attract || lmPops.length || fly.length || fw.length || pops.length || puffs.length || Math.abs(cam.yawT - cam.yaw) > 0.002 || Math.abs(cam.zoomT - cam.zoom) > 0.002;
    const idle = !busy && now - lastPoke > 20000;
    if (idle) { odd = !odd; if (odd) { skipped++; return; } } else { odd = false; if (!fT0) fT0 = now; if (now - last < 200) adapt(now - last); }
    if (batchWant && !pops.length && now > batchWant) { batchWant = 0; batchBlds(); markShadow(); }
    if (shadowDirty || pops.length) { renderer.shadowMap.needsUpdate = true; shadowDirty = false; shadowN++; }
    const dt = Math.min(0.05, (now - last) / 1000), t = now / 1000; last = now;
    if (shotPending) { shotPending = false; } if (intro) stepIntro(dt); else { cam.yaw += (cam.yawT - cam.yaw) * Math.min(1, dt * 9); cam.zoom += (cam.zoomT - cam.zoom) * Math.min(1, dt * 9); }
    placeCamera();
    waterU.uTime.value = t;
    foamMat.opacity = 0.35 + 0.2 * Math.sin(t * 1.6);
    for (const b of boats) { b.g.position.y = (b.y0 || -0.2) + 0.04 * Math.sin(t * 1.4 + b.ph); b.g.rotation.z = 0.06 * Math.sin(t * 1.1 + b.ph); b.g.position.x = b.x + 0.3 * Math.sin(t * 0.12 + b.ph); }
    for (const s of sway) s.rotation.z = 0.035 * Math.sin(t * 1.3 + s.id);
    for (const c of bldG.children) if (c.userData.sway) c.userData.sway.rotation.z = 0.04 * Math.sin(t * 1.3 + c.id);
    for (const c of cars) { c.d += c.dir * c.v * dt; const p = rsq(c.d, R + (c.dir > 0 ? 0.17 : -0.17), 0.6); c.m.position.x = p.x; c.m.position.z = p.z; c.m.rotation.y = Math.atan2(p.hx * c.dir, p.hz * c.dir) + CAR_ROT; }
    if (beam.visible) beam.rotation.y = 0.65 + 1.55 * Math.sin(t * 0.45);
    stepSites(dt); stepHearts(dt, t);
    for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i]; p.t += dt / (p.build ? 0.95 : 0.42); const k = Math.min(1, p.t), c1 = 1.9, e = 1 + (c1 + 1) * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); if (p.build) p.g.scale.set(1, Math.max(0.001, k < 0.85 ? (k / 0.85) * 0.96 : 0.96 + 0.04 * e), 1); else p.g.scale.setScalar(Math.max(0.001, p.from + (1 - p.from) * e)); if (k >= 1) { p.g.scale.setScalar(1); pops.splice(i, 1); } }
    for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i]; p.t += dt / 0.6; const r = 0.25 + p.t * 0.35; p.m.position.set(p.x + Math.cos(p.a) * r, Y0 + 0.05 + p.t * 0.15, p.z + Math.sin(p.a) * r); p.m.scale.setScalar(Math.max(0.001, 1.4 * (1 - p.t))); if (p.t >= 1) { fxG.remove(p.m); puffs.splice(i, 1); } }
    const pulse = 0.42 + 0.14 * Math.sin(t * 4); for (const n in plateM) plateM[n].opacity = pulse;
    frameM.hint.opacity = frameM.ghost.opacity = 0.55 + 0.4 * Math.sin(t * 5); hintPlate.opacity = 0.2 + 0.2 * Math.sin(t * 5);
    if (ghostG.children[0]) ghostG.children[0].position.y = 0.04 + 0.03 * Math.sin(t * 4);
    for (const w of walkers) stepWalker(w, dt);
    stepFx(dt, t); stepGulls(t); stepFw(dt); stepClouds(t); stepLand(dt, t);
    for (let i = 0; i < flames.length; i++) { const f = flames[i], k = 0.85 + 0.15 * Math.sin(t * 13 + i * 2.1) + 0.08 * Math.sin(t * 29 + i); f.scale.set(1, k, 1); f.userData.halo.material.opacity = 1; }
    renderer.render(scene, camera);
  }
  requestAnimationFrame(loop);
  try { if (/[?&]debug/.test(location.search)) window.__city = { scene, renderer }; } catch (e) { }
  setTheme(false);

  return {
    sync, setTheme, assets, people, cheer, onPieces, coins, flag, setSigns, fireworks, hanukkah: hanuN,
    snapshot() { endIntro(); const z = cam.zoom; cam.zoom = 0.62; placeCamera(); renderer.render(scene, camera); cam.zoom = z; shotPending = true; try { return canvas.toDataURL('image/jpeg', 0.92); } catch (e) { return null; } },
    grow, setSeason, intro: () => !!intro,
    rotate(dir) { endIntro(); cam.yawT += (dir * PI) / 2; },
    reset() { const k = Math.round((cam.yawT - PI / 4) / (2 * PI)); cam.yawT = PI / 4 + k * 2 * PI; cam.zoomT = 1; },
    screenOf(x, y) { placeCamera(); camera.updateMatrixWorld(); const p = cellPos(x, y); p.y = Y0; p.project(camera); const r = canvas.getBoundingClientRect(); return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height }; },
    stats() { return { quality, dpr: renderer.getPixelRatio(), fps: fpsNow, shadowN, frames, skipped, hidden: document.hidden, op: !!stage.offsetParent, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geos: renderer.info.memory.geometries }; },
    view(yaw, zoom) { endIntro(); cam.yaw = cam.yawT = yaw; cam.zoom = cam.zoomT = zoom; }
  };
};
