/* TIDY Room — arrume o quarto em 3D. Arraste cada coisa pro seu lugar, esfregue as manchas,
   faça a cama. Sozinho ou a dois (cada um com sua mãozinha). */
(() => {
'use strict';
const { clamp, F } = PG.U;
const FS = 1.4;
const THREE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
const KINDS = {
  book: 'shelf', shirt: 'basket', pants: 'basket', sock: 'basket',
  teddy: 'chest', ball: 'chest', block: 'chest', car: 'chest', duck: 'chest',
  paper: 'trash', can: 'trash', peel: 'trash',
  shoe: 'rack', pillow: 'bed', laptop: 'desk', controller: 'desk', headphones: 'desk', mug: 'desk',
};
const ZONES = {
  shelf: { name: 'Estante', x: 1.0, z: -3.1, r: 1.35 },
  bed: { name: 'Cama', x: -3.6, z: -2.5, r: 1.6 },
  desk: { name: 'Escrivaninha', x: 3.7, z: -3.1, r: 1.3 },
  chest: { name: 'Baú de brinquedos', x: -4.15, z: 1.1, r: 1.05 },
  basket: { name: 'Cesto de roupa', x: 4.1, z: 1.4, r: 0.95 },
  trash: { name: 'Lixeira', x: 4.3, z: 3.0, r: 0.85 },
  rack: { name: 'Sapateira', x: -4.45, z: 3.05, r: 0.95 },
};
const LEVELS = [
  { name: 'Quarto do Bento', sub: 'Uma bagunça de leve pra esquentar', items: { book: 4, shirt: 2, sock: 1, teddy: 1, ball: 1, block: 1, paper: 2, pillow: 2 }, stains: 0, time: 150 },
  { name: 'Depois da festa do pijama', sub: 'Roupa, tênis, lixo e manchas no chão', items: { book: 6, shirt: 2, pants: 1, sock: 1, teddy: 1, ball: 1, car: 1, duck: 1, paper: 2, can: 1, shoe: 2, pillow: 2, controller: 1, mug: 1 }, stains: 3, time: 190 },
  { name: 'Furacão no quarto', sub: 'Tudo fora do lugar. Boa sorte!', items: { book: 8, shirt: 2, pants: 2, sock: 2, teddy: 1, ball: 1, block: 2, car: 1, duck: 1, paper: 2, can: 1, peel: 1, shoe: 4, pillow: 2, laptop: 1, controller: 1, headphones: 1, mug: 1 }, stains: 5, time: 230 },
];
const OBST = [[-4.95, -2.3, -4, -0.85], [-0.25, 2.25, -4, -3.35], [2.45, 4.95, -4, -2.7], [3.1, 4.3, -2.7, -1.8], [-4.95, -3.55, 0.3, 1.95], [-4.95, -4.0, 2.3, 3.85]];
const CIRC = [[4.1, 1.4, 0.75], [4.3, 3.0, 0.6]];
function rng(seed) { let a = seed >>> 0; return () => { a += 0x6D2B79F5; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function genLevel(n, seed) {
  const R = rng(seed), L = LEVELS[n], items = [], spots = [];
  const free = (x, z) => !OBST.some(([x0, x1, z0, z1]) => x > x0 - 0.3 && x < x1 + 0.3 && z > z0 - 0.3 && z < z1 + 0.3) && !CIRC.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r + 0.3) && spots.every(([sx, sz]) => Math.hypot(x - sx, z - sz) > 0.62);
  const place = () => { for (let k = 0; k < 400; k++) { const x = -3.4 + R() * 7.3, z = -2.4 + R() * 6.1; if (free(x, z)) { spots.push([x, z]); return [x, z]; } } const x = -3 + R() * 6, z = R() * 3; spots.push([x, z]); return [x, z]; };
  const PAL = ['#ff6b81', '#5cc8ff', '#ffc94a', '#7bd389', '#b48cff', '#ff9f43', '#4fd1c5', '#f78fb3', '#e8505b', '#3d8bff'];
  let id = 0;
  for (const kind in L.items) for (let k = 0; k < L.items[kind]; k++) { const [x, z] = place(); items.push({ id: id++, kind, zone: KINDS[kind], col: PAL[Math.floor(R() * PAL.length)], x, z, ry: R() * Math.PI * 2, st: 0, h: -1, slot: -1, letter: 'ABCDEFGH'[Math.floor(R() * 8)] }); }
  const stains = [];
  for (let k = 0; k < L.stains; k++) { const [x, z] = place(); stains.push({ id: k, x, z, p: 0, r: 0.38 + R() * 0.18, rot: R() * 6 }); }
  return { items, stains };
}

PG.register({
  id: 'tidy', cat: 'destaque', isNew: true, name: 'TIDY Room', tag: 'Arrumar o quarto em 3D · solo ou a dois', color: '#ffc94a', solo: true, coop: true, landscape: true,
  desc: 'Um quarto 3D virado do avesso. Arraste cada coisa pro seu lugar, esfregue as manchas e faça a cama. Sozinho ou a dois, cada um com sua mãozinha.',
  icon: '<svg viewBox="0 0 64 64"><path d="M8 40l24-12 24 12-24 12z" fill="#ffe0b0" stroke="#2d3550" stroke-width="2.5" stroke-linejoin="round"/><path d="M8 40V18l24-12v22z" fill="#9fd8ff" stroke="#2d3550" stroke-width="2.5" stroke-linejoin="round"/><path d="M32 28V6l24 12v22z" fill="#c9a8ff" stroke="#2d3550" stroke-width="2.5" stroke-linejoin="round"/><rect x="38" y="20" width="9" height="12" fill="#ff6b81" stroke="#2d3550" stroke-width="2" transform="skewY(26)"/><circle cx="24" cy="42" r="4" fill="#ff9f43" stroke="#2d3550" stroke-width="2"/><path d="M14 22l4 2v6l-4-2z" fill="#fff" stroke="#2d3550" stroke-width="2"/></svg>',
  create(api) {
    api.setWorld(1200, 700);
    const me = api.me, isHost = api.isHost, solo = api.solo, P = api.players;
    const S = { ph: 'pick', lv: 0, seed: 1, zen: 0, t: 0, sc: 0, cb: 0, cbT: 0, items: [], stains: [], cur: [null, null], done: 0 };
    let stopped = false, THREE = null, R = null, scene, cam, ray, plane, canvas, root = api.root, built = -1, meshes = {}, stainMesh = {}, zoneMesh = {}, slotUsed = {}, drag = null, hover = null, scrub = null, fxs = [], tweens = [], blanket = null, cat = null, partnerHand = null, myHand = null, lightKey, sunLight, hud = {}, pickKey = '', gIn = [0, 0, 0, 0], lastPop = 0;
    const hudBox = document.createElement('div'); hudBox.className = 'tr-hud'; root.append(hudBox);
    const tip = document.createElement('div'); tip.className = 'tr-tip'; tip.style.display = 'none'; root.append(tip);
    const loading = document.createElement('div'); loading.className = 'tr-load'; loading.textContent = 'Montando o quarto em 3D…'; root.append(loading);
    function loadThree() {
      if (window.THREE) return Promise.resolve(window.THREE);
      return new Promise((res, rej) => { const s = document.createElement('script'); s.src = THREE_URL; s.onload = () => res(window.THREE); s.onerror = () => rej(new Error('3D indisponível')); document.head.appendChild(s); });
    }
    loadThree().then(T => { if (stopped) return; THREE = T; initScene(); loading.remove(); }).catch(() => { loading.textContent = 'Não consegui carregar o 3D. Confere a internet e abre o jogo de novo.'; });

    /* ---------------- regras (host) ---------------- */
    const zoneOf = it => it.zone;
    function slotsFor(zone) { return { shelf: 24, desk: 4, rack: 6, bed: 2, basket: 99, chest: 99, trash: 99 }[zone]; }
    function freeSlot(zone) { const used = new Set(S.items.filter(i => i.st === 2 && i.zone === zone).map(i => i.slot)); for (let k = 0; k < slotsFor(zone); k++) if (!used.has(k)) return k; return -1; }
    function startLevel(n, zen) {
      if (S.ph !== 'pick' || !LEVELS[n]) return;
      S.lv = n; S.zen = zen ? 1 : 0; S.seed = Math.floor(Math.random() * 1e9); const g = genLevel(n, S.seed); S.items = g.items; S.stains = g.stains;
      S.t = LEVELS[n].time; S.sc = 0; S.cb = 0; S.cbT = 0; S.done = 0; S.ph = 'play';
      api.fx('lvl', [n, S.seed, S.zen]);
    }
    function grab(p, id) {
      if (S.ph !== 'play') return false;
      const it = S.items[id]; if (!it || it.st !== 0) return false;
      if (S.items.some(i => i.h === p && i.st === 1)) return false;
      it.st = 1; it.h = p; api.fx('grab', [p, id]); return true;
    }
    function moveHeld(p, x, z) { const it = S.items.find(i => i.st === 1 && i.h === p); if (it) { it.x = clamp(x, -4.6, 4.6); it.z = clamp(z, -3.6, 3.8); } }
    function nearestZone(x, z) { let best = null, bd = 1e9; for (const k in ZONES) { const Z = ZONES[k], d = Math.hypot(x - Z.x, z - Z.z) / Z.r; if (d < 1 && d < bd) { bd = d; best = k; } } return best; }
    function drop(p, id, x, z, hint) {
      const it = S.items[id]; if (!it || it.st !== 1 || it.h !== p) return;
      const zone = (hint && ZONES[hint]) ? hint : nearestZone(x, z);
      if (zone && zone === it.zone) {
        const sl = freeSlot(zone);
        if (sl >= 0) {
          it.st = 2; it.h = -1; it.slot = sl;
          S.cb = S.cbT > 0 ? Math.min(S.cb + 1, 8) : 1; S.cbT = 4;
          const pts = 10 + (S.cb - 1) * 2; S.sc += pts;
          api.fx('place', [p, id, pts, S.cb, sl]); checkDone(); return;
        }
      }
      it.st = 0; it.h = -1; it.x = clamp(x, -4.4, 4.4); it.z = clamp(z, -2.6, 3.7);
      for (let k = 0; k < 40 && !floorFree(it.x, it.z); k++) { it.x += (0.3 - it.x) * 0.12; it.z += (1.0 - it.z) * 0.12; }
      api.fx('miss', [p, id, zone ? 1 : 0]);
    }
    function floorFree(x, z) { return !OBST.some(([x0, x1, z0, z1]) => x > x0 - 0.2 && x < x1 + 0.2 && z > z0 - 0.2 && z < z1 + 0.2) && !CIRC.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r + 0.15); }
    function scrubAt(p, x, z, amt) {
      for (const s of S.stains) if (s.p < 1 && Math.hypot(x - s.x, z - s.z) < s.r + 0.25) {
        s.p = Math.min(1, s.p + amt);
        if (s.p >= 1) { S.sc += 15; api.fx('clean', [s.id]); checkDone(); }
      }
    }
    function checkDone() {
      if (S.items.every(i => i.st === 2) && S.stains.every(s => s.p >= 1) && S.ph === 'play') {
        const bonus = S.zen ? 50 : Math.round(S.t) * 2; S.sc += bonus; S.ph = 'won'; S.done = 2.6; api.fx('won', [bonus]);
      }
    }
    function finish(won) {
      S.ph = 'over';
      const tot = S.items.length + S.stains.length, ok = S.items.filter(i => i.st === 2).length + S.stains.filter(s => s.p >= 1).length;
      const L = LEVELS[S.lv], used = L.time - S.t, st = won ? (S.zen ? 3 : S.t > L.time * 0.45 ? 3 : S.t > L.time * 0.2 ? 2 : 1) : 0;
      const mm = Math.floor(used / 60), ss = Math.floor(used % 60);
      api.end({ title: won ? 'Quarto arrumado!' : 'Acabou o tempo!', sub: (won ? '★'.repeat(st) + '☆'.repeat(3 - st) + ' · em ' + mm + ':' + String(ss).padStart(2, '0') : Math.round(ok / tot * 100) + '% arrumado') + ' · ' + L.name, big: S.sc, unit: 'pontos', record: S.sc });
    }
    /* ---------------- cena 3D ---------------- */
    function mat(col, o = {}) { return new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: 0.75, metalness: 0.02 }, o)); }
    function rbox(w, h, d, r, m) {
      r = Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
      const s = new THREE.Shape(), x = -w / 2 + r, y = -h / 2 + r, iw = w - 2 * r, ih = h - 2 * r, rr = Math.max(0.0005, Math.min(r * 0.2, iw / 2.01, ih / 2.01));
      s.moveTo(x + rr, y); s.lineTo(x + iw - rr, y); s.quadraticCurveTo(x + iw, y, x + iw, y + rr); s.lineTo(x + iw, y + ih - rr); s.quadraticCurveTo(x + iw, y + ih, x + iw - rr, y + ih); s.lineTo(x + rr, y + ih); s.quadraticCurveTo(x, y + ih, x, y + ih - rr); s.lineTo(x, y + rr); s.quadraticCurveTo(x, y, x + rr, y);
      const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 3, curveSegments: 4 });
      g.center();
      const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; mesh.receiveShadow = true; return mesh;
    }
    function box(w, h, d, m) { const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); mesh.castShadow = true; mesh.receiveShadow = true; return mesh; }
    function cyl(rt, rb, h, m, seg = 24) { const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); mesh.castShadow = true; mesh.receiveShadow = true; return mesh; }
    function sph(r, m, sx = 1, sy = 1, sz = 1) { const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), m); mesh.scale.set(sx, sy, sz); mesh.castShadow = true; return mesh; }
    function at(o, x, y, z, rx = 0, ry = 0, rz = 0) { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; }
    function canvasTex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); draw(c, w, h); const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; }
    const WHITE = () => mat('#fbf7ee'), DARK = () => mat('#3a3f4b');
    function buildItem(it) {
      const g = new THREE.Group(), c = it.col;
      switch (it.kind) {
        case 'book': { const cover = rbox(0.14, 0.52, 0.38, 0.02, mat(c)); g.add(cover); g.add(at(box(0.1, 0.48, 0.34, WHITE()), 0.025, 0, 0)); g.add(at(box(0.145, 0.04, 0.39, mat('#ffffff', { roughness: 0.5 })), 0, 0.16, 0)); g.userData.rest = { y: 0.07, rz: Math.PI / 2 }; break; }
        case 'shirt': { const m = mat(c); g.add(rbox(0.46, 0.08, 0.5, 0.04, m)); g.add(at(rbox(0.22, 0.07, 0.16, 0.03, m), -0.3, 0, -0.14, 0, 0.5)); g.add(at(rbox(0.22, 0.07, 0.16, 0.03, m), 0.3, 0, -0.14, 0, -0.5)); g.add(at(cyl(0.08, 0.08, 0.085, mat('#ffffff')), 0, 0.005, -0.22)); g.userData.rest = { y: 0.05 }; break; }
        case 'pants': { const m = mat(c === '#ffc94a' ? '#3d6fb5' : '#3d6fb5'); g.add(at(rbox(0.46, 0.08, 0.16, 0.03, m), 0, 0, -0.26)); g.add(at(rbox(0.2, 0.07, 0.56, 0.03, m), -0.12, 0, 0.1, 0, 0.12)); g.add(at(rbox(0.2, 0.07, 0.56, 0.03, m), 0.12, 0, 0.1, 0, -0.12)); g.userData.rest = { y: 0.05 }; break; }
        case 'sock': { const m = mat(c); g.add(rbox(0.13, 0.08, 0.34, 0.04, m)); g.add(at(rbox(0.13, 0.08, 0.2, 0.04, m), 0.06, 0, 0.2, 0, -0.9)); g.add(at(box(0.135, 0.085, 0.06, mat('#ffffff')), 0, 0, -0.15)); g.userData.rest = { y: 0.045 }; break; }
        case 'teddy': { const fur = mat('#c98a55'), lite = mat('#f0d2a8'); g.add(at(sph(0.2, fur, 1, 1.1, 0.95), 0, 0.2, 0)); g.add(at(sph(0.15, fur), 0, 0.48, 0.02)); for (const s of [-1, 1]) { g.add(at(sph(0.06, fur), s * 0.11, 0.6, 0)); g.add(at(sph(0.07, fur), s * 0.17, 0.12, 0.1)); g.add(at(sph(0.065, fur), s * 0.21, 0.28, 0.05)); g.add(at(sph(0.022, DARK()), s * 0.055, 0.51, 0.14)); } g.add(at(sph(0.07, lite, 1, 0.8, 0.8), 0, 0.44, 0.13)); g.add(at(sph(0.025, DARK()), 0, 0.46, 0.19)); g.add(at(sph(0.11, lite, 1, 1, 0.5), 0, 0.2, 0.16)); g.userData.rest = { y: 0 }; break; }
        case 'ball': { const s = sph(0.2, mat(c, { roughness: 0.4 })); g.add(at(s, 0, 0.2, 0)); const band = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 32), mat('#ffffff', { roughness: 0.4 })); band.rotation.x = Math.PI / 2; band.position.y = 0.2; g.add(band); const b2 = band.clone(); b2.rotation.set(0, 0, 0); g.add(b2); g.userData.rest = { y: 0 }; break; }
        case 'block': { const tex = canvasTex(64, 64, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); x.fillStyle = '#ffffff'; x.fillRect(6, 6, w - 12, h - 12); x.fillStyle = c; x.font = 'bold 44px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(it.letter, 32, 35); }); g.add(at(rbox(0.28, 0.28, 0.28, 0.03, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 })), 0, 0.14, 0)); g.userData.rest = { y: 0 }; break; }
        case 'car': { g.add(at(rbox(0.46, 0.14, 0.24, 0.05, mat(c, { roughness: 0.35 })), 0, 0.13, 0)); g.add(at(rbox(0.24, 0.12, 0.2, 0.04, mat('#bfe6ff', { roughness: 0.2 })), -0.03, 0.25, 0)); for (const [x, z] of [[-0.14, 0.13], [0.15, 0.13], [-0.14, -0.13], [0.15, -0.13]]) g.add(at(cyl(0.065, 0.065, 0.05, DARK(), 16), x, 0.065, z, Math.PI / 2)); g.userData.rest = { y: 0 }; break; }
        case 'duck': { const y = mat('#ffd84a', { roughness: 0.35 }); g.add(at(sph(0.17, y, 1.2, 0.85, 1), 0, 0.15, 0)); g.add(at(sph(0.11, y), 0.12, 0.32, 0)); g.add(at(sph(0.06, mat('#ff9f43'), 1.3, 0.5, 1), 0.24, 0.3, 0)); for (const s of [-1, 1]) g.add(at(sph(0.02, DARK()), 0.18, 0.36, s * 0.06)); g.add(at(sph(0.06, y, 1.4, 0.6, 1), -0.2, 0.22, 0, 0, 0, 0.5)); g.userData.rest = { y: 0 }; break; }
        case 'paper': { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 1), mat('#f4f4f0', { flatShading: true })); m.castShadow = true; m.scale.set(1, 0.9, 1.1); g.add(at(m, 0, 0.12, 0)); g.userData.rest = { y: 0 }; break; }
        case 'can': { g.add(at(cyl(0.09, 0.09, 0.3, mat('#e8392c', { roughness: 0.35, metalness: 0.3 })), 0, 0.15, 0)); g.add(at(cyl(0.085, 0.09, 0.02, mat('#d8dde5', { metalness: 0.6, roughness: 0.3 })), 0, 0.31, 0)); g.add(at(cyl(0.092, 0.092, 0.06, mat('#ffffff')), 0, 0.16, 0)); g.userData.rest = { y: 0.09, rz: Math.PI / 2 }; break; }
        case 'peel': { const y = mat('#ffd84a'), br = mat('#8a6a2a'); for (let k = 0; k < 3; k++) g.add(at(sph(0.13, y, 0.45, 0.18, 1.4), Math.cos(k * 2.1) * 0.1, 0.03, Math.sin(k * 2.1) * 0.1, 0, k * 2.1, 0)); g.add(at(cyl(0.035, 0.03, 0.1, br, 8), 0, 0.07, 0)); g.userData.rest = { y: 0 }; break; }
        case 'shoe': { g.add(at(rbox(0.22, 0.07, 0.46, 0.03, mat('#ffffff')), 0, 0.035, 0)); g.add(at(rbox(0.2, 0.16, 0.32, 0.07, mat(c)), 0, 0.14, -0.06)); g.add(at(rbox(0.19, 0.1, 0.16, 0.05, mat(c)), 0, 0.1, 0.13)); g.add(at(box(0.15, 0.02, 0.12, mat('#ffffff')), 0, 0.225, 0.0)); g.userData.rest = { y: 0 }; break; }
        case 'pillow': { const p = rbox(0.8, 0.18, 0.5, 0.09, mat(c === '#3a3f4b' ? '#ffffff' : '#fdfaf4')); p.scale.y = 1; g.add(at(p, 0, 0.09, 0)); g.add(at(box(0.6, 0.02, 0.04, mat(c)), 0, 0.185, 0)); g.userData.rest = { y: 0 }; break; }
        case 'laptop': { g.add(at(rbox(0.6, 0.04, 0.42, 0.015, mat('#c3ccd8', { metalness: 0.4, roughness: 0.35 })), 0, 0.02, 0)); const lid = new THREE.Group(); lid.add(at(rbox(0.6, 0.03, 0.42, 0.015, mat('#c3ccd8', { metalness: 0.4, roughness: 0.35 })), 0, 0, 0.21)); lid.add(at(box(0.52, 0.005, 0.34, mat('#3d8bff', { emissive: '#1d4fa3', emissiveIntensity: 0.6 })), 0, -0.018, 0.21)); lid.position.set(0, 0.04, -0.21); lid.rotation.x = -1.9; g.add(lid); g.userData.rest = { y: 0 }; break; }
        case 'controller': { const m = mat('#3a3f4b', { roughness: 0.5 }); g.add(at(rbox(0.34, 0.07, 0.18, 0.035, m), 0, 0.05, 0)); for (const s of [-1, 1]) g.add(at(sph(0.08, m, 1, 0.6, 1.2), s * 0.14, 0.05, 0.05)); g.add(at(cyl(0.025, 0.025, 0.04, mat('#888')), -0.07, 0.1, 0)); g.add(at(cyl(0.025, 0.025, 0.04, mat('#888')), 0.03, 0.1, 0.03)); for (const [x, z, cc] of [[0.1, -0.02, '#7bd389'], [0.13, 0.01, '#ff6b81'], [0.1, 0.04, '#5cc8ff']]) g.add(at(cyl(0.013, 0.013, 0.03, mat(cc), 8), x, 0.095, z)); g.userData.rest = { y: 0 }; break; }
        case 'headphones': { const m = mat(c, { roughness: 0.4 }); const arc = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 8, 24, Math.PI), m); arc.castShadow = true; arc.position.y = 0.06; arc.rotation.x = -Math.PI / 2; g.add(arc); for (const s of [-1, 1]) g.add(at(cyl(0.08, 0.08, 0.07, mat('#3a3f4b'), 18), s * 0.2, 0.06, 0, 0, 0, Math.PI / 2)); g.userData.rest = { y: 0 }; break; }
        case 'mug': { g.add(at(cyl(0.1, 0.09, 0.22, mat(c, { roughness: 0.3 })), 0, 0.11, 0)); const h = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 8, 16), mat(c, { roughness: 0.3 })); h.position.set(0.11, 0.12, 0); g.add(h); g.add(at(cyl(0.085, 0.085, 0.01, mat('#6b3518')), 0, 0.21, 0)); g.userData.rest = { y: 0 }; break; }
      }
      g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.userData.item = it.id; } });
      g.userData.id = it.id;
      return g;
    }
    function slotTransform(it) {
      const k = it.slot, H = Math.PI / 2;
      switch (it.zone) {
        case 'shelf': { const lvl = Math.floor(k / 6), col = k % 6; return { x: 0.15 + col * 0.34, y: 0.625 + lvl * 0.6, z: -3.68, rx: 0, ry: 0, rz: ((k * 7) % 5 - 2) * 0.03, s: 1 }; }
        case 'desk': return { x: 2.85 + k * 0.55, y: 1.02, z: -3.35, rx: 0, ry: k === 0 ? 0 : -0.3, rz: 0, s: 1 };
        case 'rack': { const lvl = Math.floor(k / 2), side = k % 2; return { x: -4.5, y: 0.11 + lvl * 0.42, z: 2.75 + side * 0.6, rx: 0, ry: H, rz: 0, s: 0.9 }; }
        case 'bed': return { x: k === 0 ? -4.15 : -3.15, y: 0.64, z: -3.55, rx: -0.25, ry: 0, rz: 0, s: 1 };
        case 'basket': { const n = S.items.filter(i => i.zone === 'basket' && i.st === 2 && i.slot < k).length; return { x: 4.1 + Math.sin(k * 2.3) * 0.12, y: 0.42 + Math.min(n, 6) * 0.05, z: 1.4 + Math.cos(k * 2.3) * 0.12, rx: 0, ry: k * 1.7, rz: 0, s: 0.75 }; }
        case 'chest': { const n = S.items.filter(i => i.zone === 'chest' && i.st === 2 && i.slot < k).length; return { x: -4.15 + Math.sin(k * 2.1) * 0.25, y: 0.6 + Math.min(n, 5) * 0.05, z: 1.1 + Math.cos(k * 2.1) * 0.35, rx: 0, ry: k * 1.3, rz: 0, s: 0.8 }; }
        case 'trash': return { x: 4.3, y: 0.3, z: 3.0, rx: 0, ry: k, rz: 0, s: 0.01 };
      }
      return { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1 };
    }
    function initScene() {
      canvas = document.createElement('canvas'); canvas.className = 'tr-cv pe'; root.prepend(canvas);
      R = new THREE.WebGLRenderer({ canvas, antialias: true });
      R.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.NoToneMapping;
      R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
      scene = new THREE.Scene(); scene.background = new THREE.Color('#0a2150');
      cam = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
      ray = new THREE.Raycaster(); plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      scene.add(new THREE.HemisphereLight('#fff6e8', '#8a7fa8', 0.62));
      lightKey = new THREE.DirectionalLight('#fff1dc', 0.78); lightKey.position.set(5, 11, 7); lightKey.castShadow = true;
      lightKey.shadow.mapSize.set(2048, 2048); Object.assign(lightKey.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 }); lightKey.shadow.bias = -0.0008; lightKey.shadow.radius = 4;
      scene.add(lightKey);
      sunLight = new THREE.PointLight('#ffd9a0', 0.6, 9); sunLight.position.set(-4.2, 2.6, 0.6); scene.add(sunLight);
      const lamp = new THREE.PointLight('#ffcf8a', 0.5, 5); lamp.position.set(4.4, 1.9, -3.4); scene.add(lamp);
      buildRoom();
      const hand = col => { const gr = new THREE.Group(); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.04, 8, 32), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9 })); ring.rotation.x = Math.PI / 2; gr.add(ring); const dot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshBasicMaterial({ color: col })); dot.position.y = 0.02; gr.add(dot); gr.position.y = 0.02; return gr; };
      myHand = hand(P[me].col); scene.add(myHand); myHand.visible = false;
      if (!solo) { partnerHand = hand(P[1 - me].col); scene.add(partnerHand); }
      const resize = () => { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); canvas.style.width = w + 'px'; canvas.style.height = h + 'px'; cam.aspect = w / h; const far = w / h < 1.25 ? 19 + (1.25 - w / h) * 14 : 17; cam.position.set(far * 0.52, far * 0.62, far * 0.6); cam.lookAt(-0.2, 0.2, -0.2); cam.updateProjectionMatrix(); };
      resize(); window.addEventListener('resize', resize); stopFns.push(() => window.removeEventListener('resize', resize));
      canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointermove', onMove); canvas.addEventListener('pointerup', onUp); canvas.addEventListener('pointercancel', onUp);
      if (S.ph !== 'pick') rebuildLevel();
    }
    const stopFns = [];
    function buildRoom() {
      const floorTex = canvasTex(512, 512, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#e2b47e' : '#d9a86f'; c.fillRect(0, i * 64, w, 64); c.fillStyle = 'rgba(120,70,30,.25)'; c.fillRect(0, i * 64 + 62, w, 2); const off = (i * 157) % w; c.fillRect(off, i * 64, 2, 64); c.fillRect((off + 260) % w, i * 64, 2, 64); } for (let k = 0; k < 900; k++) { c.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(110,60,20,.06)'; c.fillRect(Math.random() * w, Math.random() * h, 20 + Math.random() * 40, 1.5); } });
      floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(2, 2);
      const floor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 8), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.7 })); floor.position.set(0, -0.15, 0); floor.receiveShadow = true; scene.add(floor);
      const wallTex = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#cfe6f7'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.55)'; for (let x = 0; x < w; x += 32) c.fillRect(x, 0, 12, h); c.fillStyle = 'rgba(92,200,255,.18)'; for (let y = 16; y < h; y += 64) for (let x = 16; x < w; x += 64) { c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); } });
      wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping; wallTex.repeat.set(4, 1.6);
      const wallM = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.95 });
      const back = new THREE.Mesh(new THREE.BoxGeometry(10.3, 4.2, 0.3), wallM); back.position.set(-0.15, 2.1, -4.15); back.receiveShadow = true; scene.add(back);
      const left = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.2, 8.3), wallM); left.position.set(-5.15, 2.1, 0.15); left.receiveShadow = true; scene.add(left);
      const trim = mat('#ffffff'); scene.add(at(box(10, 0.18, 0.06, trim), 0, 0.09, -3.98)); scene.add(at(box(0.06, 0.18, 8, trim), -4.98, 0.09, 0));
      const win = new THREE.Group();
      win.add(at(box(0.08, 1.5, 1.9, mat('#ffffff')), 0, 0, 0));
      const sky = canvasTex(128, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7cc4ff'); g.addColorStop(1, '#e6f6ff'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; for (const [x, y, r] of [[30, 40, 14], [44, 34, 18], [60, 42, 12], [96, 80, 10], [108, 74, 14]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } c.fillStyle = '#6cb85a'; c.fillRect(0, 110, w, 18); });
      win.add(at(new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.3), new THREE.MeshBasicMaterial({ map: sky })), 0.05, 0, 0, 0, Math.PI / 2));
      win.add(at(box(0.1, 1.3, 0.06, mat('#ffffff')), 0.06, 0, 0)); win.add(at(box(0.1, 0.06, 1.7, mat('#ffffff')), 0.06, 0, 0));
      win.add(at(rbox(0.12, 1.8, 0.4, 0.05, mat('#ff9fb2')), 0.12, -0.05, -1.05)); win.add(at(rbox(0.12, 1.8, 0.4, 0.05, mat('#ff9fb2')), 0.12, -0.05, 1.05));
      win.position.set(-4.98, 2.35, 0.7); scene.add(win);
      const rug = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.03, 48), new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (c, w) => { for (let r = 8; r > 0; r--) { c.fillStyle = r % 2 ? '#7bd389' : '#f4fbe9'; c.beginPath(); c.arc(w / 2, w / 2, r * 16, 0, 7); c.fill(); } }), roughness: 1 }));
      rug.position.set(0.2, 0.015, 0.9); rug.receiveShadow = true; scene.add(rug);
      // cama
      const bed = new THREE.Group(), wood = mat('#b87a48'), woodD = mat('#8a5530');
      bed.add(at(rbox(2.3, 0.38, 3.1, 0.06, wood), 0, 0.22, 0)); bed.add(at(rbox(2.4, 1.3, 0.16, 0.06, woodD), 0, 0.65, -1.55));
      bed.add(at(rbox(2.1, 0.26, 2.9, 0.1, mat('#ffffff')), 0, 0.5, 0));
      blanket = new THREE.Group(); const bl = rbox(2.16, 0.12, 2.0, 0.06, mat('#5cc8ff')); blanket.add(bl); blanket.add(at(box(2.17, 0.13, 0.25, mat('#ffffff')), 0, 0, -0.9)); blanket.position.set(0, 0.68, 0.45); bed.add(blanket);
      bed.position.set(-3.65, 0, -2.45); scene.add(bed); bed.traverse(o => { if (o.isMesh) o.userData.zone = 'bed'; }); zoneMesh.bed = bed;
      // estante
      const shelf = new THREE.Group(), sm = mat('#f3e3c6'), sd = mat('#d8c39f');
      shelf.add(at(box(2.2, 2.8, 0.08, sd), 0, 1.4, -0.2)); for (const s of [-1, 1]) shelf.add(at(box(0.08, 2.8, 0.5, sm), s * 1.06, 1.4, 0));
      for (let k = 0; k < 5; k++) shelf.add(at(box(2.12, 0.07, 0.5, sm), 0, 0.33 + k * 0.6, 0));
      shelf.position.set(1.0, 0, -3.7); scene.add(shelf); shelf.traverse(o => { if (o.isMesh) o.userData.zone = 'shelf'; }); zoneMesh.shelf = shelf;
      const plant = new THREE.Group(); plant.add(at(cyl(0.16, 0.12, 0.26, mat('#d98050')), 0, 0.13, 0)); for (let k = 0; k < 6; k++) plant.add(at(sph(0.1, mat('#5fa844'), 0.6, 1.6, 0.6), Math.cos(k) * 0.08, 0.38 + (k % 2) * 0.06, Math.sin(k) * 0.08, Math.cos(k) * 0.4, 0, Math.sin(k) * 0.4)); plant.position.set(1.0 + 0.7, 2.73, -3.7); scene.add(plant);
      // escrivaninha + cadeira + luminária
      const desk = new THREE.Group(), dm = mat('#ffffff'), dl = mat('#9fb4cc');
      desk.add(at(rbox(2.4, 0.08, 1.1, 0.03, dm), 0, 0.98, 0)); for (const [x, z] of [[-1.1, -0.45], [1.1, -0.45], [-1.1, 0.45], [1.1, 0.45]]) desk.add(at(cyl(0.04, 0.04, 0.96, dl, 10), x, 0.48, z));
      desk.add(at(rbox(0.7, 0.5, 0.9, 0.04, mat('#ffd6a0')), 0.75, 0.7, 0));
      desk.position.set(3.7, 0, -3.4); scene.add(desk); desk.traverse(o => { if (o.isMesh) o.userData.zone = 'desk'; }); zoneMesh.desk = desk;
      const chair = new THREE.Group(); chair.add(at(rbox(0.6, 0.08, 0.6, 0.04, mat('#ff6b81')), 0, 0.58, 0)); chair.add(at(rbox(0.6, 0.6, 0.08, 0.04, mat('#ff6b81')), 0, 0.9, 0.28)); chair.add(at(cyl(0.04, 0.04, 0.55, DARK(), 10), 0, 0.28, 0)); chair.add(at(cyl(0.28, 0.28, 0.04, DARK(), 20), 0, 0.03, 0)); chair.position.set(3.7, 0, -2.25); scene.add(chair);
      const lampG = new THREE.Group(); lampG.add(at(cyl(0.12, 0.14, 0.04, mat('#ffc94a')), 0, 0.02, 0)); lampG.add(at(cyl(0.02, 0.02, 0.5, mat('#ffc94a'), 8), 0, 0.27, 0)); lampG.add(at(cyl(0.08, 0.18, 0.18, mat('#ffc94a', { emissive: '#ffb347', emissiveIntensity: 0.3 })), 0.05, 0.55, 0, 0, 0, -0.4)); lampG.position.set(4.6, 1.02, -3.75); scene.add(lampG);
      const poster = (x, y, z, ry, draw) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.2), new THREE.MeshStandardMaterial({ map: canvasTex(180, 240, draw), roughness: 0.9 })); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); };
      poster(3.3, 2.6, -3.98, 0, (c, w, h) => { c.fillStyle = '#3d8bff'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffc94a'; c.beginPath(); c.arc(w / 2, 90, 50, 0, 7); c.fill(); c.fillStyle = '#ffffff'; c.font = 'bold 30px sans-serif'; c.textAlign = 'center'; c.fillText('GAME', w / 2, 190); c.fillText('ON', w / 2, 222); });
      poster(4.4, 2.4, -3.98, 0, (c, w, h) => { c.fillStyle = '#ff6b81'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(30 + k * 30, 60 + (k % 2) * 30, 18, 0, 7); c.fill(); } c.fillStyle = '#2d3550'; c.font = 'bold 26px sans-serif'; c.textAlign = 'center'; c.fillText('TIDY', w / 2, 190); });
      // baú, cesto, lixeira, sapateira
      const chest = new THREE.Group(); chest.add(at(rbox(1.2, 0.7, 1.4, 0.06, mat('#c98a55')), 0, 0.35, 0)); chest.add(at(box(1.1, 0.06, 1.3, mat('#6b4530')), 0, 0.69, 0));
      const lid = at(rbox(1.24, 0.12, 1.44, 0.05, mat('#e0a46a')), -0.66, 1.3, 0, 0, 0, 1.45); chest.add(lid); for (const z of [-0.4, 0.4]) chest.add(at(box(1.21, 0.7, 0.08, mat('#ffc94a')), 0, 0.35, z));
      chest.position.set(-4.15, 0, 1.1); scene.add(chest); chest.traverse(o => { if (o.isMesh) o.userData.zone = 'chest'; }); zoneMesh.chest = chest;
      const basket = new THREE.Group(); const bt = canvasTex(128, 64, (c, w, h) => { for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 16) { c.fillStyle = ((x + y) / 8) % 2 ? '#e8c890' : '#d1ab6c'; c.fillRect(x, y, 16, 8); } });
      basket.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.45, 0.75, 28, 1, true), new THREE.MeshStandardMaterial({ map: bt, side: THREE.DoubleSide, roughness: 1 })), 0, 0.38, 0)); basket.add(at(cyl(0.45, 0.45, 0.04, mat('#c99b5c')), 0, 0.02, 0));
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.04, 8, 32), mat('#b88a4c')); rim.rotation.x = Math.PI / 2; rim.position.y = 0.75; basket.add(rim);
      basket.position.set(4.1, 0, 1.4); scene.add(basket); basket.traverse(o => { if (o.isMesh) { o.userData.zone = 'basket'; o.castShadow = true; } }); zoneMesh.basket = basket;
      const trash = new THREE.Group(); trash.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.3, 0.7, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#7d8a9c', side: THREE.DoubleSide, roughness: 0.5, metalness: 0.3 })), 0, 0.35, 0)); trash.add(at(cyl(0.3, 0.3, 0.03, mat('#5c6878')), 0, 0.015, 0));
      const trim2 = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.03, 8, 28), mat('#5c6878')); trim2.rotation.x = Math.PI / 2; trim2.position.y = 0.7; trash.add(trim2);
      trash.position.set(4.3, 0, 3.0); scene.add(trash); trash.traverse(o => { if (o.isMesh) { o.userData.zone = 'trash'; o.castShadow = true; } }); zoneMesh.trash = trash;
      const rack = new THREE.Group(); for (let k = 0; k < 3; k++) rack.add(at(box(0.6, 0.05, 1.3, mat('#ffffff')), 0, 0.08 + k * 0.42, 0)); for (const z of [-0.63, 0.63]) rack.add(at(box(0.6, 0.95, 0.05, mat('#9fb4cc')), 0, 0.47, z));
      rack.position.set(-4.5, 0, 3.05); scene.add(rack); rack.traverse(o => { if (o.isMesh) o.userData.zone = 'rack'; }); zoneMesh.rack = rack;
      cat = new THREE.Group(); const cf = mat('#ff9f43'); cat.add(at(sph(0.3, cf, 1.3, 0.7, 1), 0, 0.2, 0)); cat.add(at(sph(0.18, cf), 0.32, 0.32, 0)); for (const s of [-1, 1]) cat.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 8), cf), 0.34, 0.5, s * 0.09)); cat.add(at(cyl(0.04, 0.03, 0.5, cf, 8), -0.4, 0.22, 0, 0, 0, 1.2));
      for (const s of [-1, 1]) cat.add(at(box(0.01, 0.02, 0.06, DARK()), 0.48, 0.34, s * 0.06)); cat.traverse(o => { if (o.isMesh) o.castShadow = true; });
      cat.position.set(-3.4, 0.66, -1.6); cat.scale.setScalar(0.01); cat.visible = false; scene.add(cat);
    }
    function clearLevel() {
      for (const k in meshes) scene.remove(meshes[k]); for (const k in stainMesh) scene.remove(stainMesh[k]); meshes = {}; stainMesh = {}; tweens = [];
    }
    function rebuildLevel() {
      if (!THREE) return;
      clearLevel();
      for (const it of S.items) { const m = buildItem(it); meshes[it.id] = m; scene.add(m); placeMeshNow(it); }
      for (const s of S.stains) {
        const tex = canvasTex(128, 128, (c, w) => { c.fillStyle = 'rgba(110,70,40,.85)'; c.beginPath(); for (let k = 0; k <= 14; k++) { const a = k / 14 * Math.PI * 2, r = 40 + Math.sin(k * 3 + s.rot) * 12; c.lineTo(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r); } c.fill(); c.fillStyle = 'rgba(110,70,40,.7)'; c.beginPath(); c.arc(w / 2 + 44, w / 2 - 30, 9, 0, 7); c.arc(w / 2 - 40, w / 2 + 38, 6, 0, 7); c.fill(); });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(s.r * 2.4, s.r * 2.4), new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.3 }));
        m.rotation.x = -Math.PI / 2; m.rotation.z = s.rot; m.position.set(s.x, 0.035, s.z); m.receiveShadow = true; stainMesh[s.id] = m; scene.add(m);
      }
      built = S.seed;
      if (blanket) { blanket.rotation.set(0.25, 0.4, 0.15); blanket.position.set(0.3, 0.75, 0.8); }
      if (cat) { cat.visible = false; cat.scale.setScalar(0.01); }
    }
    function restPose(it) { const m = meshes[it.id], r = m.userData.rest || { y: 0 }; return { x: it.x, y: r.y * FS, z: it.z, rx: 0, ry: it.ry, rz: r.rz || 0, s: FS }; }
    function placeMeshNow(it) { const m = meshes[it.id]; if (!m) return; const T = it.st === 2 ? slotTransform(it) : restPose(it); m.position.set(T.x, T.y, T.z); m.rotation.set(T.rx, T.ry, T.rz); m.scale.setScalar(T.s); m.visible = T.s > 0.02; }
    function tweenTo(it, dur = 0.45) { const m = meshes[it.id]; if (!m) return; const T = it.st === 2 ? slotTransform(it) : restPose(it); tweens = tweens.filter(t => t.m !== m); tweens.push({ m, it, t: 0, d: dur, from: { x: m.position.x, y: m.position.y, z: m.position.z, rx: m.rotation.x, ry: m.rotation.y, rz: m.rotation.z, s: m.scale.x }, to: T }); }
    /* ---------------- toque e arrasto ---------------- */
    const ptr = { x: 0, y: 0 };
    function setPtr(e) { const r = canvas.getBoundingClientRect(); ptr.x = (e.clientX - r.left) / r.width * 2 - 1; ptr.y = -(e.clientY - r.top) / r.height * 2 + 1; ray.setFromCamera(ptr, cam); }
    function floorPoint() { const p = new THREE.Vector3(); return ray.ray.intersectPlane(plane, p) ? p : null; }
    function pickItem() { const list = []; for (const it of S.items) if (it.st === 0 && meshes[it.id]) list.push(meshes[it.id]); const hit = ray.intersectObjects(list, true)[0]; if (hit) return hit.object.userData.item; const fp = floorPoint(); if (!fp) return null; let best = null, bd = 0.5; for (const it of S.items) if (it.st === 0) { const d = Math.hypot(it.x - fp.x, it.z - fp.z); if (d < bd) { bd = d; best = it.id; } } return best; }
    function zoneHit() { const list = Object.values(zoneMesh); const hit = ray.intersectObjects(list, true)[0]; return hit ? hit.object.userData.zone : null; }
    let curPt = [0, 0], down = false;
    function onDown(e) {
      if (S.ph !== 'play') return; e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch (x) {}
      setPtr(e); down = true;
      const id = pickItem(), fp = floorPoint();
      if (fp) curPt = [fp.x, fp.z];
      if (id != null) {
        const it = S.items[id];
        if (it.st === 0) {
          if (isHost) { if (grab(me, id)) drag = { id }; }
          else { drag = { id, t: performance.now() }; api.act('grab', id); it.st = 1; it.h = me; }
          if (drag) popSound(520);
        }
      } else if (S.stains.some(s => s.p < 1)) { scrub = { last: fp ? [fp.x, fp.z] : null }; }
    }
    function onMove(e) {
      if (!R) return; setPtr(e); const fp = floorPoint();
      if (fp) { curPt = [fp.x, fp.z]; myHand.visible = S.ph === 'play'; myHand.position.set(fp.x, 0.03, fp.z); }
      if (!drag && !down && e.pointerType === 'mouse') { const id = pickItem(); hover = id; canvas.style.cursor = id != null ? 'grab' : 'default'; }
      if (drag && fp) { const it = S.items[drag.id]; it.x = clamp(fp.x, -4.6, 4.6); it.z = clamp(fp.z, -3.6, 3.8); if (isHost) moveHeld(me, it.x, it.z); canvas.style.cursor = 'grabbing'; }
      if (scrub && fp) {
        const d = scrub.last ? Math.hypot(fp.x - scrub.last[0], fp.z - scrub.last[1]) : 0; scrub.last = [fp.x, fp.z];
        if (d > 0.01) { if (isHost) scrubAt(me, fp.x, fp.z, d * 0.22); else scrubAcc += d * 0.22; if (Math.random() < 0.3) bubble(fp.x, fp.z); if (performance.now() - lastScrub > 90) { lastScrub = performance.now(); api.noise(0.06, 0.05, 2500); } }
      }
    }
    let scrubAcc = 0, lastScrub = 0;
    function onUp() {
      down = false;
      if (drag) {
        const it = S.items[drag.id], zone = zoneHit() || nearestZone(it.x, it.z);
        if (isHost) drop(me, drag.id, it.x, it.z, zone); else { api.act('drop', [drag.id, Math.round(it.x * 100), Math.round(it.z * 100), zone || '']); }
        drag = null; canvas.style.cursor = 'default';
      }
      scrub = null;
    }
    /* ---------------- efeitos ---------------- */
    function popSound(f) { api.tone(f, 0.07, 'sine', 0.12, f * 1.5); }
    function sparkle(x, y, z, col, n = 14) { if (!THREE) return; for (let k = 0; k < n; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.04 + Math.random() * 0.04, 6, 4), new THREE.MeshBasicMaterial({ color: col[Math.floor(Math.random() * col.length)], transparent: true })); m.position.set(x, y, z); scene.add(m); const a = Math.random() * Math.PI * 2, sp = 1 + Math.random() * 2.2; fxs.push({ m, vx: Math.cos(a) * sp, vy: 1.5 + Math.random() * 2.5, vz: Math.sin(a) * sp, t: 0, l: 0.7 + Math.random() * 0.4 }); } }
    function bubble(x, z) { if (!THREE) return; const m = new THREE.Mesh(new THREE.SphereGeometry(0.05 + Math.random() * 0.05, 10, 8), new THREE.MeshStandardMaterial({ color: '#e8f8ff', transparent: true, opacity: 0.8, roughness: 0.1 })); m.position.set(x + (Math.random() - 0.5) * 0.3, 0.08, z + (Math.random() - 0.5) * 0.3); scene.add(m); fxs.push({ m, vx: 0, vy: 0.5, vz: 0, t: 0, l: 0.8, nog: 1 }); }
    function popText(txt, x, y, z, col) {
      if (!cam) return; const v = new THREE.Vector3(x, y, z).project(cam);
      const d = document.createElement('div'); d.className = 'tr-pop'; d.textContent = txt; d.style.color = col;
      d.style.left = ((v.x + 1) / 2 * innerWidth) + 'px'; d.style.top = ((1 - v.y) / 2 * innerHeight) + 'px'; root.append(d); setTimeout(() => d.remove(), 1100);
    }
    function onFx(t, d) {
      const a = Array.isArray(d) ? d : [];
      if (t === 'lvl') {
        const [n, seed, zen] = a;
        if (!isHost) { S.lv = n; S.seed = seed; S.zen = zen; const g = genLevel(n, seed); S.items = g.items; S.stains = g.stains; S.ph = 'play'; S.t = LEVELS[n].time; }
        const el = root.querySelector('.tr-pick'); if (el) el.remove(); pickKey = '';
        rebuildLevel(); api.sfx.ding(); banner(LEVELS[n].name, LEVELS[n].sub);
      } else if (t === 'grab') { const [p, id] = a; if (p !== me) popSound(440); }
      else if (t === 'place') {
        const [p, id, pts, cb, sl] = a, it = S.items[id];
        if (it && !isHost) { it.st = 2; it.h = -1; if (sl != null) it.slot = sl; if (drag && drag.id === id) drag = null; }
        if (it) {
          if (it.zone === 'basket' || it.zone === 'chest') { /* slot já vem do host via snap */ }
          tweenTo(it, 0.42);
          const T = slotTransform(it); sparkle(T.x, T.y + 0.3, T.z, ['#ffc94a', '#ffffff', '#5cc8ff', '#7bd389']);
          popText('+' + pts + (cb > 1 ? '  combo x' + cb : ''), T.x, T.y + 0.8, T.z, '#ffc94a');
        }
        const f = 520 * Math.pow(1.06, Math.min(cb, 10)); api.tone(f, 0.12, 'triangle', 0.14, f * 1.3); api.tone(f * 1.5, 0.18, 'sine', 0.08, null, 0.06);
        if (it && it.zone === 'bed') fixBed();
      } else if (t === 'miss') {
        const [p, id, wrong] = a, it = S.items[id];
        if (it && !isHost) { it.st = 0; it.h = -1; }
        if (it && meshes[it.id]) tweenTo(it, 0.3);
        if (p === me && wrong && it) { api.sfx.buzz(); popText('Isso vai em: ' + ZONES[it.zone].name, it.x, 1.2, it.z, '#ff8a8a'); }
        else api.tone(300, 0.08, 'sine', 0.08, 220);
      } else if (t === 'clean') {
        const s = S.stains.find(q => q.id === a[0]); if (s) { s.p = 1; sparkle(s.x, 0.2, s.z, ['#ffffff', '#bfeaff', '#ffe9a8'], 18); popText('Brilhando! +15', s.x, 0.9, s.z, '#5cc8ff'); }
        api.sfx.coin();
      } else if (t === 'won') { api.sfx.win(); banner('Quarto perfeito!', 'Até o gatinho veio tirar uma soneca'); if (cat) { cat.visible = true; catT = 0; } sparkle(0, 1.5, 0, ['#ffc94a', '#ff6b81', '#5cc8ff', '#7bd389', '#ffffff'], 60); }
    }
    let catT = -1, bedT = -1;
    function fixBed() { const placed = S.items.filter(i => i.zone === 'bed' && i.st === 2).length, need = S.items.filter(i => i.zone === 'bed').length; if (placed >= need && need > 0) bedT = 0; }
    function banner(t, s) {
      const b = document.createElement('div'); b.className = 'tr-banner'; const h = document.createElement('b'); h.textContent = t; const p = document.createElement('span'); p.textContent = s || ''; b.append(h, p); root.append(b); setTimeout(() => b.remove(), 2600);
    }
    /* ---------------- HUD e escolha de fase ---------------- */
    function hudUpdate() {
      if (S.ph === 'pick') { hudBox.style.display = 'none'; tip.style.display = 'none'; return; }
      hudBox.style.display = '';
      tip.style.display = drag && S.items[drag.id] ? '' : 'none'; if (drag && S.items[drag.id]) { const z = ZONES[S.items[drag.id].zone].name; if (tip.textContent !== z) tip.textContent = z; }
      const tot = S.items.length + S.stains.length, ok = S.items.filter(i => i.st === 2).length + S.stains.filter(s => s.p >= 1).length, pct = tot ? Math.round(ok / tot * 100) : 0;
      const mm = Math.floor(S.t / 60), ss = Math.floor(S.t % 60);
      const key = [pct, S.sc, S.zen ? 'z' : mm + ':' + ss, S.cb, S.lv].join('|'); if (key === hud.key) return; hud.key = key;
      hudBox.innerHTML = '<div class="tr-card"><b class="tr-lv"></b><div class="tr-bar"><i></i></div><span class="tr-pct"></span></div><div class="tr-card tr-right"><span class="tr-sc"></span><span class="tr-time"></span></div>';
      hudBox.querySelector('.tr-lv').textContent = LEVELS[S.lv].name; hudBox.querySelector('.tr-bar i').style.width = pct + '%'; hudBox.querySelector('.tr-pct').textContent = pct + '% arrumado';
      hudBox.querySelector('.tr-sc').textContent = '★ ' + S.sc + (S.cb > 1 ? '  combo x' + S.cb : '');
      const tm = hudBox.querySelector('.tr-time'); tm.textContent = S.zen ? 'Modo zen' : '⏱ ' + mm + ':' + String(ss).padStart(2, '0'); if (!S.zen && S.t < 30) tm.classList.add('low');
    }
    function pickUI() {
      if (S.ph !== 'pick' || pickKey === 'pick') return; pickKey = 'pick';
      const box = document.createElement('div'); box.className = 'tr-pick';
      box.innerHTML = '<div class="tr-pcard pe"><h2>TIDY <span>Room</span></h2><p>Arraste cada coisa pro lugar certo, esfregue as manchas e deixe o quarto brilhando.' + (solo ? '' : ' Vocês dois arrumam o mesmo quarto, cada um com sua mãozinha.') + '</p><label class="tr-zen"><input type="checkbox"> Modo zen (sem relógio)</label><div class="tr-lvls"></div></div>';
      const zen = box.querySelector('input'), lv = box.querySelector('.tr-lvls');
      LEVELS.forEach((L, n) => {
        const b = document.createElement('button'); b.className = 'tr-l';
        b.innerHTML = '<b></b><span></span><i></i>'; b.querySelector('b').textContent = (n + 1) + '. ' + L.name; b.querySelector('span').textContent = L.sub;
        const cnt = Object.values(L.items).reduce((a, v) => a + v, 0); b.querySelector('i').textContent = cnt + ' objetos' + (L.stains ? ' · ' + L.stains + ' manchas' : '') + ' · ' + Math.floor(L.time / 60) + ' min';
        b.onclick = () => { api.sfx.click(); api.act('lvl', [n, zen.checked ? 1 : 0]); };
        lv.append(b);
      });
      root.append(box);
    }
    /* ---------------- laço ---------------- */
    let built0 = -1;
    function step(dt, live) {
      if (isHost && live) {
        if (S.ph === 'play') {
          if (!S.zen) { S.t -= dt; if (S.t <= 0) { S.t = 0; finish(false); } }
          if (S.cbT > 0) { S.cbT -= dt; if (S.cbT <= 0) S.cb = 0; }
          if (!solo) { const it = S.items.find(i => i.st === 1 && i.h === 1); if (it && gIn[2]) { it.x = gIn[0] / 100; it.z = gIn[1] / 100; } if (gIn[3] > 0) { scrubAt(1, gIn[0] / 100, gIn[1] / 100, gIn[3] / 1000); gIn[3] = 0; } }
        } else if (S.ph === 'won') { S.done -= dt; if (S.done <= 0) finish(true); }
      }
      if (!THREE || !R) return;
      if (S.ph !== 'pick' && built !== S.seed) rebuildLevel();
      for (const it of S.items) {
        const m = meshes[it.id]; if (!m) continue;
        if (it.st === 1) {
          const tw = tweens.find(t => t.m === m); if (tw) tweens = tweens.filter(t => t !== tw);
          const r = m.userData.rest || { y: 0 }, tx = it.x, tz = it.z;
          m.position.x += (tx - m.position.x) * Math.min(1, dt * 18); m.position.z += (tz - m.position.z) * Math.min(1, dt * 18);
          m.position.y += (0.9 + Math.sin(api.AT * 6) * 0.05 + r.y * FS - m.position.y) * Math.min(1, dt * 12);
          m.rotation.z += ((r.rz || 0) * 0.3 - m.rotation.z) * Math.min(1, dt * 8); m.rotation.x = Math.sin(api.AT * 4) * 0.08;
          m.scale.setScalar(FS * 1.08);
        } else if (it.st === 0 && !tweens.some(t => t.m === m)) {
          const r = m.userData.rest || { y: 0 }, hv = hover === it.id ? 0.06 + Math.sin(api.AT * 8) * 0.02 : 0;
          if (Math.abs(m.position.x - it.x) > 0.01 || Math.abs(m.position.z - it.z) > 0.01) tweenTo(it, 0.25);
          else { m.position.y = r.y * FS + hv; m.scale.setScalar(FS * (hover === it.id ? 1.06 : 1)); }
        }
      }
      for (const tw of tweens) {
        tw.t += dt; const k = Math.min(1, tw.t / tw.d), e = 1 - Math.pow(1 - k, 3), arc = Math.sin(k * Math.PI) * 0.6, f = tw.from, T = tw.to, m = tw.m;
        m.position.set(f.x + (T.x - f.x) * e, f.y + (T.y - f.y) * e + arc, f.z + (T.z - f.z) * e);
        m.rotation.set(f.rx + (T.rx - f.rx) * e, f.ry + (T.ry - f.ry) * e, f.rz + (T.rz - f.rz) * e);
        const sc = f.s + (T.s - f.s) * e * (k < 1 ? 1 : 1) + (k > 0.7 && k < 1 && T.s > 0.5 ? Math.sin((k - 0.7) / 0.3 * Math.PI) * 0.12 : 0); m.scale.setScalar(sc);
        m.visible = !(k >= 1 && T.s < 0.05);
      }
      tweens = tweens.filter(t => t.t < t.d);
      for (const s of S.stains) { const m = stainMesh[s.id]; if (m) { m.material.opacity = Math.max(0, 1 - s.p) * 0.95; m.visible = s.p < 1; } }
            
      for (const k in zoneMesh) { const z = zoneMesh[k], want = drag && S.items[drag.id] && S.items[drag.id].zone === k; z.traverse(o => { if (o.isMesh && o.material && o.material.emissive) { o.material.emissive.set(want ? '#ffd27a' : '#000000'); o.material.emissiveIntensity = want ? 0.25 + Math.sin(api.AT * 7) * 0.15 : 0; } }); }
      if (partnerHand) { const pc = S.cur[1 - me]; partnerHand.visible = S.ph === 'play' && !!pc; if (pc) { partnerHand.position.x += (pc[0] / 100 - partnerHand.position.x) * Math.min(1, dt * 14); partnerHand.position.z += (pc[1] / 100 - partnerHand.position.z) * Math.min(1, dt * 14); partnerHand.children[0].scale.setScalar(pc[2] ? 0.8 : 1); } }
      if (myHand) { myHand.rotation.y += dt * 2; myHand.children[0].scale.setScalar(drag ? 0.8 : 1); }
      if (bedT >= 0 && blanket) { bedT += dt; const k = Math.min(1, bedT / 0.6), e = 1 - Math.pow(1 - k, 3); blanket.rotation.set(0.25 * (1 - e), 0.4 * (1 - e), 0.15 * (1 - e)); blanket.position.set(0.3 * (1 - e), 0.75 - 0.07 * e + Math.sin(k * Math.PI) * 0.3, 0.8 - 0.35 * e); if (k >= 1) { bedT = -1; sparkle(-3.65, 1, -2, ['#5cc8ff', '#ffffff']); } }
      if (catT >= 0 && cat) { catT += dt; cat.scale.setScalar(Math.min(1, catT * 2) * (1 + Math.sin(api.AT * 2) * 0.03)); }
      for (const f of fxs) { f.t += dt; if (!f.nog) f.vy -= 6 * dt; f.m.position.x += f.vx * dt; f.m.position.y += f.vy * dt; f.m.position.z += f.vz * dt; f.m.material.opacity = Math.max(0, 1 - f.t / f.l); }
      fxs = fxs.filter(f => { if (f.t >= f.l) { scene.remove(f.m); f.m.geometry.dispose(); f.m.material.dispose(); return false; } return true; });
      const tidy = S.items.length ? S.items.filter(i => i.st === 2).length / S.items.length : 0;
      if (sunLight) sunLight.intensity = 0.45 + tidy * 0.6;
      R.render(scene, cam);
    }
    return {
      update(dt) { step(dt, true); pickUI(); hudUpdate(); },
      idle(dt) { step(dt, false); hudUpdate(); },
      render(c) { c.fillStyle = '#0a2150'; c.fillRect(0, 0, 1200, 700); },
      snap() { return { ph: S.ph, lv: S.lv, sd: S.seed, zn: S.zen, t: Math.round(S.t * 10) / 10, sc: S.sc, cb: S.cb, it: S.items.map(i => [i.id, i.st, Math.round(i.x * 100), Math.round(i.z * 100), i.h, i.slot]), sn: S.stains.map(s => Math.round(s.p * 100)), cu: [Math.round(curPt[0] * 100), Math.round(curPt[1] * 100), drag ? 1 : 0] }; },
      apply(s) {
        if (s.ph !== 'pick' && (s.sd !== S.seed || s.lv !== S.lv) && LEVELS[s.lv]) { S.lv = s.lv; S.seed = s.sd; S.zen = s.zn; const g = genLevel(s.lv, s.sd); S.items = g.items; S.stains = g.stains; const el = root.querySelector('.tr-pick'); if (el) el.remove(); pickKey = ''; }
        S.ph = s.ph; S.t = +s.t || 0; S.sc = s.sc | 0; S.cb = s.cb | 0; S.zen = s.zn;
        for (const a of s.it || []) {
          const it = S.items[a[0]]; if (!it) continue;
          const mineDrag = drag && drag.id === it.id;
          if (mineDrag && a[1] === 0 && performance.now() - drag.t < 900) continue;
          if (mineDrag && (a[1] === 2 || (a[1] === 1 && a[4] !== me))) drag = null;
          const was = it.st; it.st = a[1]; it.h = a[4]; it.slot = a[5];
          if (!(mineDrag && it.st === 1 && it.h === me)) { if (it.st !== 1 || it.h !== me) { it.x = a[2] / 100; it.z = a[3] / 100; } }
          if (was !== 2 && it.st === 2 && THREE && meshes[it.id] && !tweens.some(t => t.m === meshes[it.id])) tweenTo(it, 0.42);
        }
        (s.sn || []).forEach((p, i) => { if (S.stains[i]) S.stains[i].p = p / 100; });
        if (Array.isArray(s.cu)) S.cur[0] = s.cu;
      },
      input() { const o = [Math.round(curPt[0] * 100), Math.round(curPt[1] * 100), drag ? 1 : 0, Math.round(scrubAcc * 1000)]; scrubAcc = 0; return o; },
      onInput(i) { if (!Array.isArray(i)) return; gIn = [i[0], i[1], i[2], (gIn[3] || 0) + (+i[3] || 0)]; S.cur[1] = [i[0], i[1], i[2]]; },
      onAction(p, t, d) {
        if (t === 'lvl' && Array.isArray(d)) startLevel(d[0] | 0, d[1]);
        else if (t === 'grab') grab(p, d | 0);
        else if (t === 'drop' && Array.isArray(d)) drop(p, d[0] | 0, d[1] / 100, d[2] / 100, d[3] || null);
      },
      onFx,
      get _s() { return S; },
      stop() { stopped = true; for (const f of stopFns) f(); if (R) { R.dispose(); } root.textContent = ''; },
    };
  },
});
})();
