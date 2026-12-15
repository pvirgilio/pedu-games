/* Ultra Mega Power Blaster — café cooperativo numa ilha gelada.
   Clientes sentam nas mesinhas do salão; a dupla prepara na cozinha e leva o prato até a mesa. */
(() => {
'use strict';
const { rnd, clamp, F, rr, outlined } = PG.U;
const W = 1200, H = 700, TS = 52, COLS = 20, ROWS = 10, KX = 80, KY = 112, SHIFT = 180;
const LEVELS = [
  {
    name: 'Café do Porto', sub: 'Cozinha aberta e salão com 4 mesinhas', solo: true, every: 15, life: 80, stars: [120, 260, 400],
    map: [
      '#BCAT#P#MH##WWWWWWWW',
      '#..........#,,,,,,,W',
      'K..##..##..#,D,,,D,W',
      'K..........#,,,,,,,W',
      '#..##..##....,,,,,,W',
      'G............,,,,,,W',
      'G..........#,D,,,D,W',
      'G..........#,,,,,,,W',
      '#..........#,,,,,,,W',
      '###QF####X##WWWWWWWW',
    ],
    spawn: [[5.5, 5.5], [8.5, 6.5]],
  },
  {
    name: 'Café da Geleira', sub: 'Balcão no meio, chão de gelo: um cozinha, o outro serve', solo: false, every: 16, life: 88, stars: [100, 220, 340],
    map: [
      '#BCF###PMH##WWWWWWWW',
      'K.....#....#,,,,,,,W',
      'K.II..#.II.#,D,,,D,W',
      '#.II..#.II.#,,,,,,,W',
      'G.....#......,,,,,,W',
      'G.....#......,,,,,,W',
      'G.....#....#,D,,,D,W',
      '#.....#....#,,,,,,,W',
      'X.....#....X,,,,,,,W',
      '#######ATQ##WWWWWWWW',
    ],
    spawn: [[3.5, 4.5], [8.5, 4.5]],
  },
];
const RECIPES = [
  { n: 'Hambúrguer', s: ['B0', 'C2'], v: 30 },
  { n: 'X-Salada', s: ['A1', 'B0', 'C2', 'T1'], v: 55 },
  { n: 'Salada', s: ['A1', 'T1'], v: 25 },
  { n: 'Cheeseburger', s: ['B0', 'C2', 'Q1'], v: 40 },
  { n: 'Taco de peixe', s: ['B0', 'P2', 'Q1'], v: 45 },
  { n: 'Chocolate quente', mug: true, v: 20 },
];
const CRATE = { B: 'B0', C: 'C0', A: 'A0', T: 'T0', Q: 'Q0', F: 'P0' };
const CHOP = { A0: 'A1', T0: 'T1', Q0: 'Q1' };
const COOK = { C0: 'C2', P0: 'P2' };
const BURN = { C2: 'C3', P2: 'P3' };
const PLATE_OK = ['B0', 'C2', 'A1', 'T1', 'Q1', 'P2'];
const CUST = [['#ffb36b', '#e8833a'], ['#9fd8ff', '#5aaee6'], ['#c9a8ff', '#946be0'], ['#a8e08a', '#6cb85a'], ['#ffa3b4', '#e8607a'], ['#ffe08a', '#e0b23a'], ['#d9c2a8', '#a8876a'], ['#8fe0d6', '#4fb3a8']];
const HATS = ['#e8505b', '#3d8bff', '#ffc94a', '#7bd389', '#b48cff', '#ff9f43', '#f2f2f2', '#4fd1c5'];
const plateItems = code => (code.slice(1).match(/../g) || []);
const plateCode = list => 'p' + list.slice().sort().join('');
const walkCh = ch => ch === '.' || ch === 'I' || ch === ',';
const holds = ch => ch === '#' || ch === 'K' || ch === 'G' || ch === 'H';
const SNOW = Array.from({ length: 60 }, () => ({ x: rnd(0, 1), y: rnd(0, 1), s: rnd(1.2, 2.8), v: rnd(0.08, 0.2), w: rnd(0, 6) }));

/* ======================= arte ======================= */
const OUT = '#2d3550';
function ln(c, w = 2.2) { c.strokeStyle = OUT; c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round'; }
function rad(c, x, y, r, stops) { const g = c.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.05, x, y, r * 1.05); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
function ell(c, x, y, rx, ry, fill, stroke = true, rot = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); if (stroke) c.stroke(); }
function shine(c, x, y, rx, ry, a = 0.55, rot = -0.5) { c.fillStyle = 'rgba(255,255,255,' + a + ')'; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); c.fill(); }
function lighten(hex) { const n = parseInt(hex.slice(1), 16), r = Math.min(255, (n >> 16) + 55), g = Math.min(255, ((n >> 8) & 255) + 55), b = Math.min(255, (n & 255) + 55); return 'rgb(' + r + ',' + g + ',' + b + ')'; }
function darken(hex) { const n = parseInt(hex.slice(1), 16), f = 0.72; return 'rgb(' + Math.round((n >> 16) * f) + ',' + Math.round(((n >> 8) & 255) * f) + ',' + Math.round((n & 255) * f) + ')'; }
function leaf(c, x, y, rx, ry, rot, g1, g2) {
  c.save(); c.translate(x, y); c.rotate(rot);
  c.beginPath(); c.moveTo(-rx, 0);
  for (let k = 0; k <= 10; k++) { const a = Math.PI * k / 10; c.lineTo(-Math.cos(a) * rx, -Math.sin(a) * ry * (1 + (k % 2 ? 0.12 : -0.05))); }
  for (let k = 0; k <= 10; k++) { const a = Math.PI * k / 10; c.lineTo(Math.cos(a) * rx, Math.sin(a) * ry * 0.75 * (1 + (k % 2 ? 0.1 : -0.06))); }
  c.closePath(); c.fillStyle = lin(c, 0, -ry, 0, ry, [g1, g2]); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-rx * 0.8, 0); c.quadraticCurveTo(0, -ry * 0.2, rx * 0.8, 0); c.stroke();
  c.restore(); ln(c);
}
function bunTop(c, y0, w = 18) {
  c.beginPath(); c.moveTo(-w, y0); c.bezierCurveTo(-w, y0 - 16, w, y0 - 16, w, y0); c.closePath();
  c.fillStyle = rad(c, -4, y0 - 8, w, ['#ffd99a', '#f0a24c', '#c4702c']); c.fill(); ln(c); c.stroke();
  c.fillStyle = '#fff7de'; for (const [dx, dy, r] of [[-9, -6, 0.5], [-2, -10, -0.2], [6, -7, 0.6], [11, -3, 0.2], [-12, -2, -0.4], [2, -4, 0.1]]) { c.beginPath(); c.ellipse(dx, y0 + dy, 1.9, 1.1, r, 0, 7); c.fill(); }
  shine(c, -7, y0 - 9, 5, 2.2, 0.45, -0.3);
}
function bunBottom(c, y0, w = 17) { c.beginPath(); c.moveTo(-w, y0); c.lineTo(w, y0); c.quadraticCurveTo(w, y0 + 7, w - 4, y0 + 7); c.lineTo(-w + 4, y0 + 7); c.quadraticCurveTo(-w, y0 + 7, -w, y0); c.closePath(); c.fillStyle = lin(c, 0, y0, 0, y0 + 7, ['#f6b866', '#c97a35']); c.fill(); ln(c); c.stroke(); }
function patty(c, y0) {
  c.beginPath(); c.ellipse(0, y0, 19, 5.5, 0, 0, Math.PI * 2);
  c.fillStyle = lin(c, 0, y0 - 5, 0, y0 + 5, ['#9c5a35', '#5a2c14']); c.fill(); ln(c); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.ellipse(-6, y0 - 2, 6, 1.4, 0, 0, 7); c.fill();
}
function drawIng(c, code, x, y, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s); ln(c);
  switch (code) {
    case 'B0': bunBottom(c, 4, 17); bunTop(c, 5, 18); break;
    case 'C0': case 'C2': case 'C3': {
      const raw = code === 'C0', burnt = code === 'C3';
      c.beginPath(); c.ellipse(0, 0, 17, 10, 0, 0, Math.PI * 2);
      c.fillStyle = raw ? rad(c, 0, 0, 17, ['#ffb3b8', '#e8646f', '#b8404c']) : burnt ? rad(c, 0, 0, 17, ['#5a4a44', '#2a201d', '#151010']) : rad(c, 0, 0, 17, ['#c98458', '#8c4a28', '#55270f']); c.fill(); c.stroke();
      if (raw) { c.fillStyle = 'rgba(255,235,235,.8)'; for (const [dx, dy, r] of [[-7, -2, 2.2], [3, 3, 1.8], [8, -4, 1.5], [-2, -5, 1.3], [-9, 4, 1.4]]) { c.beginPath(); c.ellipse(dx, dy, r * 1.4, r, 0.4, 0, 7); c.fill(); } }
      else if (!burnt) { c.strokeStyle = 'rgba(40,15,5,.75)'; c.lineWidth = 2.6; for (const o of [-8, -1, 6]) { c.beginPath(); c.moveTo(o - 3, -7); c.lineTo(o + 5, 7); c.stroke(); } shine(c, -5, -4, 6, 2, 0.25, -0.2); }
      else { c.fillStyle = '#ff6a2a'; for (const [dx, dy] of [[-6, -1], [5, 3], [8, -4]]) { c.beginPath(); c.arc(dx, dy, 1.8, 0, 7); c.fill(); } }
      break;
    }
    case 'A0':
      leaf(c, -6, 4, 12, 10, -0.5, '#b7e892', '#4f9a3a'); leaf(c, 7, 4, 12, 10, 0.5, '#b7e892', '#4f9a3a');
      ell(c, 0, -1, 12, 11, rad(c, 0, -1, 12, ['#d8f5b8', '#8fd068', '#4d9238']));
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, 9); c.quadraticCurveTo(-2, 0, 2, -8); c.moveTo(0, 2); c.lineTo(-6, -3); c.moveTo(1, 4); c.lineTo(7, -1); c.stroke();
      break;
    case 'A1': leaf(c, -7, 3, 10, 7, -0.4, '#c7ef9f', '#5fa844'); leaf(c, 7, 3, 10, 7, 0.5, '#c7ef9f', '#5fa844'); leaf(c, 0, -3, 10, 7, 0.1, '#d8f5b8', '#6cb84f'); break;
    case 'T0':
      ell(c, 0, 2, 14, 12.5, rad(c, 0, 2, 14, ['#ffb0a2', '#f0493a', '#a8231a']));
      shine(c, -5, -3, 4.5, 2.8, 0.75, -0.6); shine(c, 6, 6, 2, 1.2, 0.35, -0.6);
      c.fillStyle = '#4f9a3a'; c.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 2.5 : 7.5; c.lineTo(Math.cos(a) * r, -9 + Math.sin(a) * r * 0.55); } c.closePath(); c.fill(); ln(c, 1.6); c.stroke();
      c.strokeStyle = '#3c7a2c'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, -10); c.quadraticCurveTo(1, -15, 4, -16); c.stroke();
      break;
    case 'T1':
      for (const [dx, dy] of [[-6, 1], [6, -1]]) {
        ln(c); ell(c, dx, dy, 10, 9.5, '#e8392c'); c.beginPath(); c.arc(dx, dy, 7.6, 0, 7); c.fillStyle = rad(c, dx, dy, 7.6, ['#ffc2b8', '#ff7d6c']); c.fill();
        c.fillStyle = '#ffe7a6'; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4; c.beginPath(); c.ellipse(dx + Math.cos(a) * 3.6, dy + Math.sin(a) * 3.6, 1.7, 1, a, 0, 7); c.fill(); }
        c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.2; c.beginPath(); c.arc(dx, dy, 1.2, 0, 7); c.stroke();
      }
      break;
    case 'Q0':
      c.beginPath(); c.moveTo(-16, 9); c.lineTo(16, 9); c.lineTo(16, -1); c.lineTo(-16, -9); c.closePath(); c.fillStyle = lin(c, 0, -9, 0, 9, ['#ffe98f', '#f5bd2e']); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(16, -1); c.lineTo(-16, -9); c.lineTo(-14, -11); c.lineTo(17, -3); c.closePath(); c.fillStyle = '#fff3b8'; c.fill(); c.stroke();
      c.fillStyle = '#d99a17'; for (const [dx, dy, r] of [[-8, 3, 2.6], [3, 4, 2], [10, 1, 1.6], [-2, -1, 1.4]]) { c.beginPath(); c.ellipse(dx, dy, r, r * 0.9, 0, 0, 7); c.fill(); }
      break;
    case 'Q1':
      for (const [dx, r] of [[-5, -0.18], [5, 0.15]]) {
        c.save(); c.translate(dx, 0); c.rotate(r); c.beginPath(); c.rect(-9, -9, 18, 18); c.fillStyle = lin(c, -9, -9, 9, 9, ['#fff0a0', '#f5c23a']); c.fill(); c.stroke();
        c.fillStyle = '#e0a52a'; c.beginPath(); c.arc(-3, -2, 1.8, 0, 7); c.arc(4, 4, 1.4, 0, 7); c.fill(); c.restore();
      }
      break;
    case 'P0':
      c.beginPath(); c.moveTo(11, 0); c.quadraticCurveTo(18, -9, 22, -9); c.quadraticCurveTo(19, 0, 22, 9); c.quadraticCurveTo(18, 9, 11, 0); c.fillStyle = '#5f8fbd'; c.fill(); c.stroke();
      c.beginPath(); c.moveTo(-4, -7); c.quadraticCurveTo(2, -15, 8, -8); c.fillStyle = '#6f9cc6'; c.fill(); c.stroke();
      ell(c, -2, 0, 15, 8.5, lin(c, 0, -8, 0, 8, ['#c9e2f5', '#7aa8d2', '#4f7eaa']));
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.2; for (const o of [0, 5]) { c.beginPath(); c.arc(o, 0, 4, -1, 1); c.stroke(); }
      c.fillStyle = '#fff'; c.beginPath(); c.arc(-10, -2, 2.6, 0, 7); c.fill(); c.fillStyle = OUT; c.beginPath(); c.arc(-10.5, -2, 1.4, 0, 7); c.fill();
      break;
    case 'P2': case 'P3':
      c.save(); c.rotate(-0.12); c.beginPath(); c.moveTo(-18, 0); c.quadraticCurveTo(-16, -9, 0, -9); c.quadraticCurveTo(16, -9, 18, -2); c.quadraticCurveTo(16, 8, 0, 8); c.quadraticCurveTo(-16, 8, -18, 0);
      c.fillStyle = code === 'P3' ? lin(c, 0, -9, 0, 8, ['#4a3a30', '#1d1512']) : lin(c, 0, -9, 0, 8, ['#ffd27a', '#e09a3a', '#b8701f']); c.fill(); c.stroke();
      c.fillStyle = code === 'P3' ? '#ff6a2a' : 'rgba(150,80,10,.55)'; for (const [dx, dy] of [[-10, -3], [-4, 2], [3, -4], [9, 1], [13, -3], [-13, 3], [6, 4]]) { c.beginPath(); c.arc(dx, dy, 1.3, 0, 7); c.fill(); }
      if (code === 'P2') shine(c, -4, -5, 7, 1.6, 0.4, -0.1);
      c.restore();
      break;
    case 'm0': case 'm1': {
      c.beginPath(); c.arc(13, 1, 6.5, -1.3, 1.3); c.lineWidth = 4.5; c.strokeStyle = OUT; c.stroke(); c.lineWidth = 2.4; c.strokeStyle = '#f2f6fb'; c.stroke(); ln(c);
      c.beginPath(); c.moveTo(-12, -10); c.lineTo(12, -10); c.lineTo(10, 11); c.quadraticCurveTo(0, 14, -10, 11); c.closePath(); c.fillStyle = lin(c, -12, 0, 12, 0, ['#ffffff', '#e8eef6', '#c3cfdd']); c.fill(); c.stroke();
      c.fillStyle = '#e8505b'; c.beginPath(); c.moveTo(-11.3, -1); c.lineTo(11.3, -1); c.lineTo(11, 3); c.lineTo(-11, 3); c.closePath(); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(-4, 1, 1.2, 0, 7); c.arc(4, 1, 1.2, 0, 7); c.fill();
      if (code === 'm1') {
        c.beginPath(); c.ellipse(0, -10, 12, 3.6, 0, 0, 7); c.fillStyle = rad(c, 0, -10, 12, ['#a8603a', '#6b3518']); c.fill(); c.stroke();
        for (const [dx, dy] of [[-4, -12], [3, -11], [0, -14]]) { c.beginPath(); c.rect(dx - 3, dy - 2.5, 6, 5); c.fillStyle = '#fff8f3'; c.fill(); ln(c, 1.4); c.stroke(); }
      } else { c.beginPath(); c.ellipse(0, -10, 12, 3.6, 0, 0, 7); c.fillStyle = '#cdd8e6'; c.fill(); c.stroke(); }
      break;
    }
  }
  c.restore();
}
function drawPlate(c, code, x, y, s = 1) {
  const it = plateItems(code), has = k => it.includes(k);
  c.save(); c.translate(x, y); c.scale(s, s); ln(c);
  c.beginPath(); c.ellipse(0, 7, 25, 11.5, 0, 0, Math.PI * 2); c.fillStyle = rad(c, 0, 7, 25, ['#ffffff', '#eef3f9', '#c9d6e6']); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(120,150,190,.45)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(0, 7, 17, 7.2, 0, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = '#7fb0e6'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(0, 7, 22, 9.8, 0, 0.2, Math.PI - 0.2); c.stroke(); ln(c);
  if (has('P2')) {
    c.beginPath(); c.moveTo(-19, 4); c.bezierCurveTo(-19, -22, 19, -22, 19, 4); c.closePath(); c.fillStyle = lin(c, 0, -18, 0, 4, ['#fbe1a2', '#e6b860']); c.fill(); c.stroke();
    c.fillStyle = 'rgba(170,110,30,.35)'; for (const [dx, dy] of [[-10, -6], [0, -12], [9, -5], [-4, -2]]) { c.beginPath(); c.arc(dx, dy, 1.6, 0, 7); c.fill(); }
    c.save(); c.translate(0, -2); c.scale(0.75, 0.6); drawIng(c, 'P2', 0, 0); c.restore(); ln(c);
    if (has('Q1')) { c.fillStyle = '#ffd84a'; c.beginPath(); c.moveTo(-12, -2); c.lineTo(-4, -9); c.lineTo(5, -3); c.lineTo(11, -8); c.lineTo(12, -1); c.closePath(); c.fill(); c.stroke(); }
  } else if (has('B0')) {
    let y0 = 0; bunBottom(c, y0, 17);
    if (has('C2')) { patty(c, y0 - 2); y0 -= 6; }
    if (has('Q1')) { c.fillStyle = lin(c, 0, y0 - 2, 0, y0 + 6, ['#fff0a0', '#f5c23a']); c.beginPath(); c.moveTo(-18, y0 - 1); c.lineTo(18, y0 - 1); c.lineTo(15, y0 + 5); c.lineTo(9, y0 + 2); c.lineTo(3, y0 + 7); c.lineTo(-4, y0 + 2); c.lineTo(-11, y0 + 6); c.lineTo(-16, y0 + 2); c.closePath(); c.fill(); c.stroke(); y0 -= 3; }
    if (has('A1')) { c.beginPath(); c.moveTo(-20, y0 + 1); for (let k = 0; k <= 10; k++) c.lineTo(-20 + k * 4, y0 + (k % 2 ? 5 : 0)); c.lineTo(20, y0 - 3); c.lineTo(-20, y0 - 3); c.closePath(); c.fillStyle = lin(c, 0, y0 - 3, 0, y0 + 5, ['#b7e892', '#5fa844']); c.fill(); c.stroke(); y0 -= 4; }
    if (has('T1')) { c.beginPath(); c.ellipse(0, y0 - 1, 16, 3.6, 0, 0, Math.PI * 2); c.fillStyle = lin(c, 0, y0 - 4, 0, y0 + 2, ['#ff7d6c', '#c8281d']); c.fill(); c.stroke(); y0 -= 4; }
    bunTop(c, y0, 18);
  } else {
    if (has('A1')) { leaf(c, -8, 3, 10, 7, -0.4, '#c7ef9f', '#5fa844'); leaf(c, 8, 3, 10, 7, 0.4, '#c7ef9f', '#5fa844'); leaf(c, 0, -2, 11, 7, 0, '#d8f5b8', '#6cb84f'); }
    if (has('T1')) { c.save(); c.scale(0.6, 0.6); drawIng(c, 'T1', 0, -2); c.restore(); }
    if (has('Q1')) { c.save(); c.scale(0.5, 0.5); drawIng(c, 'Q1', 10, -10); c.restore(); }
    if (has('C2')) { c.save(); c.scale(0.65, 0.65); drawIng(c, 'C2', 0, -4); c.restore(); }
  }
  c.restore();
}
function drawItem(c, code, x, y, s = 1) { if (!code) return; if (code[0] === 'p') drawPlate(c, code, x, y, s); else drawIng(c, code, x, y, s); }
function drawRecipe(c, r, x, y, s = 1) { const R = RECIPES[r]; if (R.mug) drawIng(c, 'm1', x, y, s); else drawPlate(c, plateCode(R.s), x, y, s); }
/* personagem: bichinho redondo e fofo (desenho original da Pair Games) */
function critter(c, o) {
  const { x, y, s = 1, body, dark, face = [0, 1], t = 0, moving = 0, held = null, hat = 'chef', hatCol = '#fff', apron = null, scarf = null, mood = 0, chop = 0, seated = false, blink = false } = o;
  const fx = face[0], fy = face[1], back = fy < -0.55 && Math.abs(fx) < 0.6, side = Math.abs(fx) > 0.35 ? Math.sign(fx) : 0;
  const bob = moving ? Math.abs(Math.sin(t * 12)) * 3 : Math.sin(t * 2.4) * 0.8, step = moving ? Math.sin(t * 12) : 0;
  const bodyHex = body[0] === '#' ? body : '#888888';
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = 'rgba(30,40,70,.22)'; c.beginPath(); c.ellipse(0, 1, 18, 5, 0, 0, 7); c.fill();
  ln(c, 2);
  if (!seated) { ell(c, -8 + step * 3, -2, 7, 4.2, lin(c, 0, -6, 0, 2, [body, dark])); ell(c, 8 - step * 3, -2, 7, 4.2, lin(c, 0, -6, 0, 2, [body, dark])); }
  c.translate(0, -bob);
  const sq = moving ? 1 + Math.sin(t * 24) * 0.025 : 1;
  c.save(); c.scale(1 / sq, sq);
  for (const sx of [-1, 1]) { ell(c, sx * 12, -44, 6, 6, body); if (!back) ell(c, sx * 12, -44, 3.2, 3.2, '#ffc2cf', false); }
  c.beginPath(); c.ellipse(0, -22, 20, 22, 0, 0, Math.PI * 2); c.fillStyle = rad(c, -4, -26, 24, [lighten(bodyHex), body, dark]); c.fill(); c.stroke();
  if (!back) { c.beginPath(); c.ellipse(side * 3, -16, 12.5, 13, 0, 0, Math.PI * 2); c.fillStyle = rad(c, side * 3 - 2, -19, 13, ['#ffffff', '#fff4e6', '#f0dcc4']); c.fill(); }
  if (apron && !back) {
    c.beginPath(); c.moveTo(-12, -14); c.lineTo(12, -14); c.quadraticCurveTo(14, -2, 10, 0); c.lineTo(-10, 0); c.quadraticCurveTo(-14, -2, -12, -14); c.fillStyle = '#ffffff'; c.fill(); ln(c, 1.8); c.stroke();
    c.fillStyle = apron; c.fillRect(-12, -15, 24, 3.2); c.beginPath(); c.rect(-5, -8, 10, 5); c.fill(); ln(c, 1.4); c.stroke();
  }
  c.restore();
  if (scarf) {
    ln(c, 1.8);
    c.beginPath(); c.moveTo(-17, -33); c.quadraticCurveTo(0, -26, 17, -33); c.lineTo(17, -27); c.quadraticCurveTo(0, -19, -17, -27); c.closePath(); c.fillStyle = scarf; c.fill(); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2; for (const o2 of [-9, 0, 9]) { c.beginPath(); c.moveTo(o2 - 2, -31); c.lineTo(o2 + 2, -24); c.stroke(); }
    if (!back) { ln(c, 1.8); c.beginPath(); c.moveTo(side >= 0 ? 9 : -9, -28); c.lineTo(side >= 0 ? 13 : -13, -13); c.lineTo(side >= 0 ? 6 : -6, -15); c.closePath(); c.fillStyle = scarf; c.fill(); c.stroke(); }
  }
  if (!back) {
    const ex = side * 5 + fx * 1.2, ey = fy * 1.2;
    if (mood === 2 || blink) { c.strokeStyle = OUT; c.lineWidth = 2.4; for (const sx of [-6, 6]) { c.beginPath(); if (mood === 2) c.arc(sx + ex, -34 + ey, 3.6, Math.PI * 1.1, Math.PI * 1.9); else { c.moveTo(sx + ex - 3.5, -36 + ey); c.lineTo(sx + ex + 3.5, -36 + ey); } c.stroke(); } }
    else for (const sx of [-6.5, 6.5]) {
      c.fillStyle = OUT; c.beginPath(); c.ellipse(sx + ex, -36 + ey, 3.8, 4.8, 0, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(sx + ex - 1.2, -37.8 + ey, 1.5, 0, 7); c.fill(); c.beginPath(); c.arc(sx + ex + 1.3, -34.8 + ey, 0.7, 0, 7); c.fill();
    }
    if (mood === 1) { c.strokeStyle = OUT; c.lineWidth = 2; c.beginPath(); c.moveTo(-11 + ex, -44); c.lineTo(-4 + ex, -42); c.moveTo(11 + ex, -44); c.lineTo(4 + ex, -42); c.stroke(); }
    c.fillStyle = 'rgba(255,120,150,.45)'; c.beginPath(); c.ellipse(-12 + ex, -29 + ey, 3.6, 2.3, 0, 0, 7); c.ellipse(12 + ex, -29 + ey, 3.6, 2.3, 0, 0, 7); c.fill();
    c.fillStyle = '#4a2f3a'; c.beginPath(); c.ellipse(ex, -31 + ey, 2.6, 1.9, 0, 0, 7); c.fill();
    c.strokeStyle = OUT; c.lineWidth = 1.6; c.beginPath();
    if (mood === 1) c.arc(ex, -24 + ey, 2.6, Math.PI * 1.15, Math.PI * 1.85); else c.arc(ex, -28.5 + ey, 2.8, Math.PI * 0.15, Math.PI * 0.85);
    c.stroke();
  }
  ln(c, 2);
  if (hat === 'chef') {
    c.beginPath(); c.rect(-12, -53, 24, 8); c.fillStyle = lin(c, 0, -53, 0, -45, ['#ffffff', '#e3eaf3']); c.fill(); c.stroke();
    c.beginPath(); c.arc(-8, -58, 7.5, 0, 7); c.moveTo(8.5, -63); c.arc(0, -63, 8.5, 0, 7); c.moveTo(15.5, -58); c.arc(8, -58, 7.5, 0, 7); c.fillStyle = rad(c, -2, -62, 14, ['#ffffff', '#f2f5fa', '#d7e0ec']); c.fill(); c.stroke();
    c.fillStyle = '#ffffff'; c.fillRect(-11, -55, 22, 5);
    c.strokeStyle = 'rgba(150,170,200,.6)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-3, -60); c.quadraticCurveTo(-2, -55, -4, -52); c.moveTo(4, -60); c.quadraticCurveTo(5, -55, 3, -52); c.stroke();
  } else if (hat === 'beanie') {
    c.beginPath(); c.moveTo(-17, -40); c.bezierCurveTo(-17, -62, 17, -62, 17, -40); c.closePath(); c.fillStyle = lin(c, 0, -60, 0, -40, [lighten(hatCol), hatCol]); c.fill(); ln(c, 2); c.stroke();
    c.beginPath(); c.rect(-18, -43, 36, 6); c.fillStyle = lighten(hatCol); c.fill(); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 1.5; for (let k = -12; k <= 12; k += 6) { c.beginPath(); c.moveTo(k, -43); c.lineTo(k, -37); c.stroke(); }
    ln(c, 2); ell(c, 0, -59, 5, 5, '#fff');
  }
  const armY = -20, ch = chop ? Math.sin(t * 28) * 0.7 : 0;
  ln(c, 2);
  if (held) {
    ell(c, -16, armY - 8, 5, 5, body); ell(c, 16, armY - 8, 5, 5, body);
    drawItem(c, held, side * 8, armY - 14 + (back ? -8 : 0), 0.82);
  } else {
    c.save(); c.translate(-17, armY); c.rotate(-0.35 - ch); ell(c, 0, 0, 5, 7.5, rad(c, 0, 0, 7, [lighten(bodyHex), body, dark])); c.restore();
    c.save(); c.translate(17, armY); c.rotate(0.35 + ch); ell(c, 0, 0, 5, 7.5, rad(c, 0, 0, 7, [lighten(bodyHex), body, dark])); c.restore();
  }
  c.restore();
}

PG.register({
  id: 'blaster', cat: 'destaque', isNew: true, name: 'Ultra Mega Power Blaster', tag: 'Café cooperativo · caos gelado', color: '#5cc8ff', solo: true, coop: true, landscape: true,
  desc: 'Um café numa ilha gelada, mesinhas cheias e uma dupla de cozinheiros. Cortem, grelhem, montem e levem cada prato até a mesa certa antes do cliente desistir!',
  icon: '<svg viewBox="0 0 64 64"><ellipse cx="32" cy="50" rx="23" ry="8" fill="#f4f8ff" stroke="#2d3550" stroke-width="2.5"/><path d="M15 46h34a17 15 0 0 0-34 0z" fill="#f0a24c" stroke="#2d3550" stroke-width="2.5" stroke-linejoin="round"/><path d="M14 47h36" stroke="#7a3f22" stroke-width="5" stroke-linecap="round"/><path d="M14 43h36" stroke="#6cb84f" stroke-width="3" stroke-linecap="round"/><g fill="#fff" stroke="#2d3550" stroke-width="2.5"><circle cx="24" cy="15" r="7"/><circle cx="32" cy="11" r="8"/><circle cx="40" cy="15" r="7"/><rect x="23" y="16" width="18" height="8" rx="2"/></g></svg>',
  create(api) {
    api.setWorld(W, H);
    const me = api.me, isHost = api.isHost, solo = api.solo, P = api.players, fx = PG.FX();
    const S = { ph: 'pick', lv: 0, t: SHIFT, sc: 0, cb: 0, served: 0, lost: 0, o: [], it: {}, h: [null, null], cd: 3, nextO: 2, oid: 1, chop: [0, 0], eat: [] };
    let L = LEVELS[0], TABLES = scanTables(L), pl = [mkP(0), mkP(1)], useQ = false, chopHeld = false, joy = null, gIn = null, flash = {}, leaving = [], pickKey = '';
    function scanTables(Lv) { const t = []; Lv.map.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === 'D') t.push([c, r]); })); return t; }
    function mkP(i) { const sp = (L || LEVELS[0]).spawn[i]; return { x: sp[0], y: sp[1], vx: 0, vy: 0, f: [0, 1], mv: 0, tx: sp[0], ty: sp[1] }; }
    const hold = PG.pad([
      { id: 'use', label: 'Pegar', big: true, style: { right: '16px', bottom: '86px', background: 'rgba(92,200,255,.5)' }, tap: () => { useQ = true; } },
      { id: 'chop', label: 'Cortar', style: { right: '136px', bottom: '74px', background: 'rgba(255,201,74,.45)' } },
    ]);
    const tileCh = (c, r) => (c < 0 || r < 0 || c >= COLS || r >= ROWS) ? 'W' : L.map[r][c];
    const tIdx = (c, r) => r * COLS + c;
    const tableAt = (c, r) => TABLES.findIndex(([tc, tr]) => tc === c && tr === r);
    function blocked(x, y) {
      const R = 0.3;
      for (let r = Math.floor(y - R); r <= Math.floor(y + R); r++) for (let c = Math.floor(x - R); c <= Math.floor(x + R); c++) {
        if (walkCh(tileCh(c, r))) continue;
        const nx = clamp(x, c, c + 1), ny = clamp(y, r, r + 1);
        if (Math.hypot(x - nx, y - ny) < R) return true;
      }
      return false;
    }
    function front(p) { const fx = p.f[0], fy = p.f[1], dx = Math.abs(fx) >= Math.abs(fy) ? Math.sign(fx) : 0, dy = dx ? 0 : Math.sign(fy) || 1; return [Math.floor(p.x) + dx, Math.floor(p.y) + dy]; }
    function inputDir() {
      if (joy && Math.hypot(joy.x, joy.y) > 0.2) return [joy.x, joy.y];
      const k = api.keys; let x = 0, y = 0;
      if (k.a || k.arrowleft) x--; if (k.d || k.arrowright) x++; if (k.w || k.arrowup) y--; if (k.s || k.arrowdown) y++;
      const m = Math.hypot(x, y); return m ? [x / m, y / m] : [0, 0];
    }
    function movePl(p, ix, iy, dt, other) {
      const ice = tileCh(Math.floor(p.x), Math.floor(p.y)) === 'I', sp = 3.9, k = Math.min(1, dt * (ice ? 1.6 : 13));
      p.vx += (ix * sp - p.vx) * k; p.vy += (iy * sp - p.vy) * k;
      const nx = p.x + p.vx * dt; if (!blocked(nx, p.y)) p.x = nx; else p.vx *= ice ? -0.3 : 0;
      const ny = p.y + p.vy * dt; if (!blocked(p.x, ny)) p.y = ny; else p.vy *= ice ? -0.3 : 0;
      if (ix || iy) p.f = [ix, iy];
      p.mv = Math.hypot(p.vx, p.vy) > 0.4 ? 1 : 0;
      if (other) { const dx = p.x - other.x, dy = p.y - other.y, d = Math.hypot(dx, dy); if (d < 0.62 && d > 0.001) { const px = p.x + dx / d * (0.62 - d) * 0.5, py = p.y + dy / d * (0.62 - d) * 0.5; if (!blocked(px, py)) { p.x = px; p.y = py; } } }
    }
    /* ---------- regras (host) ---------- */
    const okPlate = list => RECIPES.some(R => !R.mug && list.every(k => R.s.includes(k)));
    function addToPlate(pc, ing) {
      if (!PLATE_OK.includes(ing)) return null;
      const list = plateItems(pc); if (list.includes(ing)) return null;
      const nl = list.concat(ing); return okPlate(nl) ? plateCode(nl) : null;
    }
    const dishRecipe = held => held === 'm1' ? 5 : held && held[0] === 'p' ? RECIPES.findIndex(R => !R.mug && R.s.slice().sort().join() === plateItems(held).sort().join()) : -1;
    function use(i, c, r) {
      if (S.ph !== 'play') return;
      const p = pl[i], fc = Math.floor(p.x), fr = Math.floor(p.y);
      if (Math.abs(fc - c) + Math.abs(fr - r) > 2) return;
      const ch = tileCh(c, r), k = tIdx(c, r), held = S.h[i], on = S.it[k];
      if (walkCh(ch) || ch === 'W') return;
      const say = (t, d) => api.fx(t, d);
      if (ch === 'D') {
        const tb = tableAt(c, r), oi = S.o.findIndex(o => o.tb === tb);
        if (!held) return;
        if (oi < 0) { say('nope', [i, c, r]); return; }
        const o = S.o[oi];
        if (dishRecipe(held) !== o.r) { say('wrong', [i, c, r]); return; }
        const tip = Math.round(12 * o.t / o.T); S.cb = Math.min(S.cb + 1, 5);
        const pts = RECIPES[o.r].v + tip + (S.cb - 1) * 3; S.sc += pts; S.served++;
        S.o.splice(oi, 1); S.h[i] = null; S.eat.push({ tb, r: o.r, t: 3, col: o.col, hat: o.hat });
        say('serve', [o.id, pts, o.r, c, r]); return;
      }
      if (!held) {
        if (CRATE[ch]) { S.h[i] = CRATE[ch]; say('grab', [i, c, r]); return; }
        if (ch === 'P') { S.h[i] = 'p'; say('grab', [i, c, r]); return; }
        if (ch === 'M') { S.h[i] = 'm0'; say('grab', [i, c, r]); return; }
        if (on) { S.h[i] = on.c; delete S.it[k]; say('grab', [i, c, r]); return; }
        return;
      }
      if (ch === 'X') { S.h[i] = held[0] === 'p' ? 'p' : held[0] === 'm' ? 'm0' : null; say('trash', [c, r]); return; }
      if (CRATE[ch]) {
        if (held === CRATE[ch]) { S.h[i] = null; say('drop', [c, r]); return; }
        if (held[0] === 'p') { const np = addToPlate(held, CRATE[ch]); if (np) { S.h[i] = np; say('plate', [c, r]); } else say('nope', [i, c, r]); }
        return;
      }
      if (!holds(ch)) return;
      if (!on) {
        if (ch === 'G' && !(COOK[held] || BURN[held] || held === 'C3' || held === 'P3')) { say('nope', [i, c, r]); return; }
        if (ch === 'H' && held[0] !== 'm') { say('nope', [i, c, r]); return; }
        S.it[k] = { c: held, p: 0, b: 0 }; S.h[i] = null; say('drop', [c, r]); return;
      }
      if (held[0] === 'p' && on.c[0] !== 'p') { const np = addToPlate(held, on.c); if (np) { S.h[i] = np; delete S.it[k]; say('plate', [c, r]); } else say('nope', [i, c, r]); return; }
      if (on.c[0] === 'p' && held[0] !== 'p') { const np = addToPlate(on.c, held); if (np) { on.c = np; S.h[i] = null; say('plate', [c, r]); } else say('nope', [i, c, r]); return; }
      say('nope', [i, c, r]);
    }
    function newOrder() {
      const busy = new Set(S.o.map(o => o.tb).concat(S.eat.map(e => e.tb)));
      const free = TABLES.map((_, i) => i).filter(i => !busy.has(i));
      if (!free.length) return;
      const pool = L.solo ? [0, 0, 1, 2, 2, 3, 4, 5, 5] : [0, 1, 1, 2, 3, 3, 4, 4, 5];
      const r = pool[Math.floor(Math.random() * pool.length)], T = L.life + (RECIPES[r].s && RECIPES[r].s.length > 3 ? 12 : 0);
      S.o.push({ id: S.oid++, r, t: T, T, tb: free[Math.floor(Math.random() * free.length)], col: Math.floor(rnd(0, CUST.length)), hat: Math.floor(rnd(0, HATS.length)) });
      api.fx('order', 0);
    }
    function hostStep(dt) {
      if (S.ph === 'count') { S.cd -= dt; if (S.cd <= 0) { S.ph = 'play'; api.fx('go', 0); newOrder(); S.nextO = 7; } return; }
      if (S.ph !== 'play') return;
      S.t -= dt;
      for (const k in S.it) {
        const it = S.it[k], c = k % COLS, r = Math.floor(k / COLS), ch = tileCh(c, r);
        if (ch === 'G') {
          if (COOK[it.c]) { it.p += dt / 6; if (it.p >= 1) { it.c = COOK[it.c]; it.p = 0; it.b = 0; api.fx('done', [c, r]); } }
          else if (BURN[it.c]) { it.b += dt; if (it.b >= 7) { it.c = BURN[it.c]; api.fx('burn', [c, r]); } }
        } else if (ch === 'H' && it.c === 'm0') { it.p += dt / 4; if (it.p >= 1) { it.c = 'm1'; it.p = 0; api.fx('done', [c, r]); } }
      }
      for (let i = 0; i < 2; i++) {
        S.chop[i] = 0;
        let c, r;
        if (i === me) { if (!(chopHeld || hold.chop)) continue; [c, r] = front(pl[i]); }
        else { if (solo || !gIn || !(gIn[5] >= 0)) continue; c = gIn[5] % COLS; r = Math.floor(gIn[5] / COLS); }
        if (tileCh(c, r) !== 'K') continue;
        const it = S.it[tIdx(c, r)]; if (!it || !CHOP[it.c]) continue;
        S.chop[i] = 1; it.p += dt / 1.7;
        if (it.p >= 1) { it.c = CHOP[it.c]; it.p = 0; api.fx('cut', [c, r]); }
      }
      for (const o of S.o) o.t -= dt;
      const exp = S.o.filter(o => o.t <= 0);
      if (exp.length) { S.o = S.o.filter(o => o.t > 0); for (const o of exp) { S.sc = Math.max(0, S.sc - 10); S.lost++; S.cb = 0; api.fx('lost', [o.tb, o.col, o.hat]); } }
      for (const e of S.eat) e.t -= dt;
      S.eat = S.eat.filter(e => e.t > 0);
      S.nextO -= dt;
      if ((S.nextO <= 0 && S.o.length < TABLES.length) || S.o.length === 0) { newOrder(); S.nextO = L.every * (S.t < 60 ? 0.8 : 1); }
      if (S.t <= 0) {
        S.t = 0; S.ph = 'end';
        const st = L.stars.filter(v => S.sc >= v).length;
        api.end({ title: 'Turno encerrado!', sub: '★'.repeat(st) + '☆'.repeat(3 - st) + ' · ' + S.served + ' pedidos entregues · ' + L.name, big: S.sc, unit: 'moedas', record: S.sc });
      }
    }
    function startLevel(n) {
      if (S.ph !== 'pick' || !LEVELS[n] || (solo && !LEVELS[n].solo)) return;
      S.lv = n; L = LEVELS[n]; TABLES = scanTables(L); S.ph = 'count'; S.cd = 2.99; S.t = SHIFT; S.sc = 0; S.cb = 0; S.served = 0; S.lost = 0; S.o = []; S.it = {}; S.h = [null, null]; S.eat = [];
      pl = [mkP(0), mkP(1)];
      api.fx('lvl', n);
    }
    /* ---------- efeitos ---------- */
    const tc = (c, r) => [KX + (c + 0.5) * TS, KY + (r + 0.5) * TS - 8];
    function onFx(t, d) {
      const a = Array.isArray(d) ? d : [];
      if (t === 'lvl') { if (!isHost) { L = LEVELS[d] || L; TABLES = scanTables(L); S.lv = d; pl = [mkP(0), mkP(1)]; } pickKey = ''; const el = api.root.querySelector('.ub-pick'); if (el) el.remove(); fx.banner(L.name, L.sub, 2.6); }
      else if (t === 'go') { api.sfx.ding(); fx.banner('Mãos à obra!', 'Os clientes estão chegando', 1.6); }
      else if (t === 'grab') api.tone(620, 0.05, 'triangle', 0.1, 880);
      else if (t === 'drop') api.tone(420, 0.05, 'triangle', 0.1, 300);
      else if (t === 'plate') { const [x, y] = tc(a[0], a[1]); api.tone(780, 0.07, 'triangle', 0.12, 1100); fx.burst(x, y, ['#fff', '#ffe9a8'], 6, { max: 90, lmax: 0.4 }); }
      else if (t === 'trash') { const [x, y] = tc(a[0], a[1]); api.noise(0.12, 0.12, 900); fx.burst(x, y, '#9aa7b8', 6, { max: 80 }); }
      else if (t === 'nope' || t === 'wrong') { if (a[0] === me) { api.sfx.buzz(); flash[a[2] * COLS + a[1]] = 0.4; if (t === 'wrong') { const [x, y] = tc(a[1], a[2]); fx.text(x, y - 40, 'Não foi isso que pedi!', '#ff8a8a', 16); } } }
      else if (t === 'cut') { const [x, y] = tc(a[0], a[1]); api.tone(1100, 0.05, 'square', 0.06); fx.burst(x, y, ['#8ad464', '#e94b3c', '#ffd04a'], 8, { max: 120, g: 300, lmax: 0.5 }); }
      else if (t === 'done') { const [x, y] = tc(a[0], a[1]); api.sfx.ding(); fx.text(x, y - 26, 'Pronto!', '#7bd389', 17); }
      else if (t === 'burn') { const [x, y] = tc(a[0], a[1]); api.sfx.buzz(); fx.text(x, y - 26, 'Queimou!', '#ff5a4e', 19); fx.burst(x, y, ['#555', '#333'], 14, { max: 80, g: -60 }); }
      else if (t === 'order') api.tone(900, 0.12, 'sine', 0.1, 1200);
      else if (t === 'serve') { const [, pts, , c, r] = a, [x, y] = tc(c, r); api.sfx.coin(); fx.burst(x, y, ['#ffc94a', '#fff', '#5cc8ff'], 26, { max: 260 }); fx.text(x, y - 46, '+' + pts, '#ffc94a', 28); }
      else if (t === 'lost') { const [tb, col, hat] = a, T = TABLES[tb]; if (T) leaving.push({ c: T[0], r: T[1], t: 0, col, hat }); api.sfx.hit(); fx.shake(5); fx.text(W / 2, KY + 40, 'Um cliente desistiu… −10', '#ff8a8a', 20); }
    }
    /* ---------- cenário ---------- */
    let bgCache = null, bgLv = -1;
    function buildBg() {
      const cv = document.createElement('canvas'); cv.width = W * 2; cv.height = H * 2; const c = cv.getContext('2d'); c.scale(2, 2);
      c.fillStyle = lin(c, 0, 0, 0, H, ['#7a4e36', '#5e3a28']); c.fillRect(0, 0, W, H);
      for (let y = 0; y < KY - 6; y += 18) { c.fillStyle = (y / 18) % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.05)'; c.fillRect(0, y, W, 18); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, y + 17, W, 1); }
      c.strokeStyle = '#d9c6a3'; c.lineWidth = 2; c.beginPath(); c.moveTo(20, 10); c.quadraticCurveTo(W / 2, 22, W - 20, 10); c.stroke();
      c.fillStyle = '#4a2f20'; c.fillRect(KX - 10, KY - 10, COLS * TS + 20, ROWS * TS + 20);
      for (let r = 0; r < ROWS; r++) for (let cc = 0; cc < COLS; cc++) {
        const ch = tileCh(cc, r), x = KX + cc * TS, y = KY + r * TS;
        if (ch === ',' || ch === 'D' || ch === 'W') {
          c.fillStyle = (r % 2 ? '#c7905c' : '#bd8552'); c.fillRect(x, y, TS, TS);
          c.fillStyle = 'rgba(90,50,20,.22)'; c.fillRect(x, y + TS - 2, TS, 2); c.fillRect(x + ((r * 23 + cc * 7) % TS), y, 2, TS);
          c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(x, y + 3, TS, 4);
        } else if (ch === 'I') {
          c.fillStyle = lin(c, x, y, x + TS, y + TS, ['#d4f1ff', '#93d6f6']); c.fillRect(x, y, TS, TS);
          c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 8, y + 14); c.lineTo(x + 22, y + 7); c.moveTo(x + 26, y + 38); c.lineTo(x + 43, y + 29); c.stroke();
        } else {
          c.fillStyle = (r + cc) % 2 ? '#e9f0f8' : '#f7fafd'; c.fillRect(x, y, TS, TS);
          c.strokeStyle = 'rgba(120,150,190,.22)'; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, TS - 1, TS - 1);
        }
      }
      const dx0 = KX + 12 * TS, dy0 = KY + TS, dw = 7 * TS, dh = 8 * TS;
      c.beginPath(); c.ellipse(dx0 + dw / 2, dy0 + dh / 2, dw * 0.4, dh * 0.36, 0, 0, 7); c.fillStyle = rad(c, dx0 + dw / 2, dy0 + dh / 2, dw * 0.4, ['#3a5f9e', '#2c4a80', '#223a66']); c.fill();
      c.strokeStyle = '#f0e2c4'; c.lineWidth = 6; c.stroke(); c.beginPath(); c.ellipse(dx0 + dw / 2, dy0 + dh / 2, dw * 0.33, dh * 0.29, 0, 0, 7); c.strokeStyle = 'rgba(240,226,196,.6)'; c.lineWidth = 2.5; c.setLineDash([8, 7]); c.stroke(); c.setLineDash([]);
      for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; c.fillStyle = 'rgba(240,226,196,.5)'; c.beginPath(); c.arc(dx0 + dw / 2 + Math.cos(a) * dw * 0.36, dy0 + dh / 2 + Math.sin(a) * dh * 0.325, 3, 0, 7); c.fill(); }
      for (let cc = 12; cc < 19; cc++) {
        const x = KX + cc * TS, y = KY;
        c.fillStyle = '#e8d8bf'; c.fillRect(x, y, TS, TS); c.fillStyle = '#d4bf9c'; for (let k = 0; k < 4; k++) c.fillRect(x + 6 + k * 12, y, 3, TS);
        c.fillStyle = '#7a4e36'; c.fillRect(x, y + TS - 12, TS, 12); c.fillStyle = '#9a6a4a'; c.fillRect(x, y + TS - 12, TS, 3);
      }
      for (let cc = 12; cc < 19; cc += 2) {
        const wx = KX + cc * TS + 6, wy = KY + 6, ww = TS * 2 - 12, wh = TS - 22;
        c.fillStyle = lin(c, 0, wy, 0, wy + wh, ['#a8dcff', '#e9f7ff']); c.fillRect(wx, wy, ww, wh);
        c.fillStyle = '#fff'; c.beginPath(); c.moveTo(wx, wy + wh); for (let k = 0; k <= 8; k++) c.lineTo(wx + k * ww / 8, wy + wh - 6 - Math.sin(k + cc) * 3); c.lineTo(wx + ww, wy + wh); c.fill();
        c.fillStyle = '#2f6f5b'; for (const tx of [wx + 16, wx + ww - 20]) { c.beginPath(); c.moveTo(tx - 7, wy + wh - 4); c.lineTo(tx, wy + 6); c.lineTo(tx + 7, wy + wh - 4); c.fill(); }
        c.strokeStyle = '#6b4530'; c.lineWidth = 4; c.strokeRect(wx, wy, ww, wh); c.beginPath(); c.moveTo(wx + ww / 2, wy); c.lineTo(wx + ww / 2, wy + wh); c.stroke();
        c.fillStyle = '#c0485a'; c.beginPath(); c.moveTo(wx - 4, wy - 2); c.quadraticCurveTo(wx + 8, wy + 10, wx + 2, wy + wh + 2); c.lineTo(wx - 4, wy + wh + 2); c.fill();
        c.beginPath(); c.moveTo(wx + ww + 4, wy - 2); c.quadraticCurveTo(wx + ww - 8, wy + 10, wx + ww - 2, wy + wh + 2); c.lineTo(wx + ww + 4, wy + wh + 2); c.fill();
      }
      for (let r = 0; r < ROWS; r++) { const x = KX + 19 * TS, y = KY + r * TS; c.fillStyle = '#e8d8bf'; c.fillRect(x, y, TS, TS); c.fillStyle = '#7a4e36'; c.fillRect(x, y, 12, TS); c.fillStyle = '#9a6a4a'; c.fillRect(x + 9, y, 3, TS); }
      for (let cc = 12; cc < 20; cc++) { const x = KX + cc * TS, y = KY + 9 * TS; c.fillStyle = '#7a4e36'; c.fillRect(x, y, TS, TS); c.fillStyle = '#9a6a4a'; c.fillRect(x, y, TS, 4); }
      const plant = (x, y) => { ln(c); c.fillStyle = lin(c, x - 13, 0, x + 13, 0, ['#d98050', '#a8552c']); c.beginPath(); c.moveTo(x - 13, y - 18); c.lineTo(x + 13, y - 18); c.lineTo(x + 9, y + 4); c.lineTo(x - 9, y + 4); c.closePath(); c.fill(); c.stroke(); leaf(c, x - 8, y - 28, 11, 6, -1.1, '#8fd068', '#3f8a33'); leaf(c, x + 8, y - 28, 11, 6, 1.1, '#8fd068', '#3f8a33'); leaf(c, x, y - 34, 11, 6, -1.57, '#a8e08a', '#4f9a3a'); };
      plant(KX + 18.55 * TS, KY + 2 * TS); plant(KX + 18.55 * TS, KY + 8.8 * TS);
      bgCache = cv; bgLv = S.lv;
    }
    function counter(c, ch, col, row, AT) {
      const x = KX + col * TS, y = KY + row * TS, top = y - 10, below = tileCh(col, row + 1), frontV = walkCh(below) || below === 'D' || row === ROWS - 1;
      ln(c, 2);
      if (frontV) { c.fillStyle = lin(c, 0, top + TS - 2, 0, top + TS + 12, ['#8aa0bb', '#6a7f99']); c.beginPath(); c.rect(x, top + TS - 2, TS, 12); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.15)'; c.fillRect(x + 6, top + TS + 3, TS - 12, 2); }
      const base = ch === 'G' ? ['#6f7684', '#4a505c'] : ch === 'K' ? ['#e3b27e', '#c08550'] : ['#f1f5fa', '#c9d5e3'];
      c.fillStyle = lin(c, x, top, x + TS, top + TS, base); c.beginPath(); c.rect(x, top, TS, TS - 2); c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(x + 3, top + 3, TS - 6, 3);
      const cx = x + TS / 2, cy = top + TS / 2 - 1;
      if (CRATE[ch]) {
        c.fillStyle = lin(c, 0, top + 6, 0, top + TS - 8, ['#d89b5c', '#a86d35']); c.beginPath(); c.rect(x + 6, top + 6, TS - 12, TS - 14); c.fill(); c.stroke();
        c.strokeStyle = 'rgba(90,50,20,.5)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + 6, top + 17); c.lineTo(x + TS - 6, top + 17); c.moveTo(x + 6, top + 29); c.lineTo(x + TS - 6, top + 29); c.stroke();
        drawIng(c, CRATE[ch], cx, cy, 0.85);
      } else if (ch === 'K') {
        c.fillStyle = lin(c, 0, top + 8, 0, top + TS - 8, ['#f3c896', '#d49a5f']); c.beginPath(); c.rect(x + 7, top + 8, TS - 14, TS - 18); c.fill(); c.stroke();
        c.fillStyle = 'rgba(140,90,40,.2)'; for (let k = 0; k < 4; k++) c.fillRect(x + 10, top + 12 + k * 7, TS - 20, 1.2);
        if (!S.it[tIdx(col, row)]) { c.fillStyle = lin(c, x + 12, 0, x + 38, 0, ['#f2f6fb', '#b8c3d1']); c.beginPath(); c.moveTo(x + 12, top + 34); c.lineTo(x + 34, top + 19); c.lineTo(x + 37, top + 23); c.lineTo(x + 15, top + 37); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#5a3a28'; c.fillRect(x + 35, top + 17, 8, 4); }
      } else if (ch === 'G') {
        c.fillStyle = '#25282f'; c.beginPath(); c.rect(x + 5, top + 6, TS - 10, TS - 14); c.fill(); c.stroke();
        const on = S.it[tIdx(col, row)];
        if (on) { c.fillStyle = 'rgba(255,110,30,' + (0.35 + Math.sin(AT * 7 + col) * 0.1) + ')'; c.fillRect(x + 6, top + 7, TS - 12, TS - 16); }
        c.strokeStyle = on ? '#ffae6b' : '#868c98'; c.lineWidth = 2.2; for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(x + 8, top + 10 + k * 7); c.lineTo(x + TS - 8, top + 10 + k * 7); c.stroke(); }
      } else if (ch === 'P') { for (let k = 0; k < 4; k++) drawPlate(c, 'p', cx, cy + 4 - k * 4, 0.82); }
      else if (ch === 'M') { drawIng(c, 'm0', cx - 9, cy + 4, 0.6); drawIng(c, 'm0', cx + 9, cy + 4, 0.6); drawIng(c, 'm0', cx, cy - 7, 0.6); }
      else if (ch === 'H') {
        ln(c, 2); c.fillStyle = lin(c, x, 0, x + TS, 0, ['#e8505b', '#b8323d']); c.beginPath(); c.rect(x + 9, top - 20, TS - 18, TS - 6); c.fill(); c.stroke();
        c.fillStyle = '#fff6ee'; c.beginPath(); c.rect(x + 13, top - 15, TS - 26, 12); c.fill(); c.stroke();
        c.fillStyle = '#7a4227'; c.font = F(700, 9); c.textAlign = 'center'; c.fillText('CHOCO', cx, top - 6);
        c.fillStyle = '#3a3f4b'; c.fillRect(cx - 3.5, top + 1, 7, 7); shine(c, x + 15, top - 18, 3, 1.4, 0.5, 0);
      } else if (ch === 'X') {
        ln(c, 2); c.fillStyle = lin(c, x, 0, x + TS, 0, ['#9aa7b8', '#6b7788']); c.beginPath(); c.moveTo(x + 12, top + 10); c.lineTo(x + TS - 12, top + 10); c.lineTo(x + TS - 15, top + TS - 6); c.lineTo(x + 15, top + TS - 6); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#596476'; c.beginPath(); c.rect(x + 8, top + 5, TS - 16, 7); c.fill(); c.stroke();
        c.strokeStyle = 'rgba(40,50,65,.5)'; c.lineWidth = 1.6; for (const o of [-7, 0, 7]) { c.beginPath(); c.moveTo(cx + o, top + 17); c.lineTo(cx + o * 0.8, top + TS - 11); c.stroke(); }
      }
      if (flash[tIdx(col, row)] > 0) { c.fillStyle = 'rgba(255,80,80,' + flash[tIdx(col, row)] + ')'; c.fillRect(x, top, TS, TS - 2); }
    }
    function table(c, tb, col, row, AT) {
      const x = KX + (col + 0.5) * TS, y = KY + (row + 0.5) * TS;
      const chair = (cx2, flip) => {
        c.save(); c.translate(cx2, y); if (flip) c.scale(-1, 1); ln(c, 1.8);
        c.fillStyle = lin(c, 0, -28, 0, 6, ['#b87a48', '#8a5530']); c.beginPath(); c.rect(-15, -28, 7, 30); c.fill(); c.stroke();
        c.beginPath(); c.ellipse(-3, 0, 13, 6, 0, 0, 7); c.fillStyle = '#c98a55'; c.fill(); c.stroke();
        c.fillStyle = '#e8505b'; c.beginPath(); c.ellipse(-3, -2, 10, 4, 0, 0, 7); c.fill();
        c.restore();
      };
      chair(x - TS * 0.85, false); chair(x + TS * 0.85, true);
      const o = S.o.find(q => q.tb === tb), e = S.eat.find(q => q.tb === tb), sitter = o || e;
      if (sitter) {
        const cc = CUST[sitter.col % CUST.length], frac = o ? clamp(o.t / o.T, 0, 1) : 1;
        critter(c, { x: x - TS * 0.8, y: y + 2, s: 0.86, body: cc[0], dark: cc[1], face: [1, 0.2], t: AT + tb, seated: true, hat: 'beanie', hatCol: HATS[sitter.hat % HATS.length], mood: e ? 2 : frac < 0.3 ? 1 : 0, blink: Math.sin(AT * 1.3 + tb * 2) > 0.985 });
      }
      ln(c, 2);
      c.fillStyle = '#6b4530'; c.beginPath(); c.rect(x - 4, y - 4, 8, 22); c.fill(); c.stroke();
      c.beginPath(); c.ellipse(x, y + 18, 13, 4, 0, 0, 7); c.fillStyle = '#5a3a28'; c.fill(); c.stroke();
      c.save(); c.beginPath(); c.ellipse(x, y - 8, 27, 13, 0, 0, 7); c.clip();
      for (let i = -4; i <= 4; i++) for (let j = -2; j <= 2; j++) { c.fillStyle = (i + j + 10) % 2 ? '#ffffff' : '#e8505b'; c.fillRect(x + i * 7 - 3.5, y - 8 + j * 7 - 3.5, 7, 7); }
      c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(x - 30, y - 22, 60, 8); c.restore();
      ln(c, 2); c.beginPath(); c.ellipse(x, y - 8, 27, 13, 0, 0, 7); c.stroke();
      c.beginPath(); c.moveTo(x - 27, y - 8); c.quadraticCurveTo(x - 26, y + 4, x - 20, y + 6); c.lineTo(x + 20, y + 6); c.quadraticCurveTo(x + 26, y + 4, x + 27, y - 8); c.fillStyle = '#d33c46'; c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x + 16, y - 14, 7, 0, 7); c.fill(); ln(c, 1.5); c.stroke(); c.fillStyle = OUT; c.font = F(700, 10); c.textAlign = 'center'; c.fillText(String(tb + 1), x + 16, y - 10.5);
      if (e) { drawRecipe(c, e.r, x - 2, y - 14, 0.7); if (Math.random() < 0.04) fx.burst(x - TS * 0.78, y - 50, '#ff6b81', 1, { a: -Math.PI / 2, spread: 0.6, min: 20, max: 40, lmax: 0.9, smin: 5, smax: 8, drag: 0.98 }); }
      if (o) {
        const frac = clamp(o.t / o.T, 0, 1), bx = x - TS * 0.55, by = y - 72;
        ln(c, 2); c.fillStyle = '#fff'; c.beginPath(); c.arc(bx, by, 19, 0, 7); c.fill(); c.stroke();
        c.beginPath(); c.arc(bx - 8, by + 22, 4, 0, 7); c.fillStyle = '#fff'; c.fill(); c.stroke();
        c.strokeStyle = frac > 0.5 ? '#6cc35a' : frac > 0.25 ? '#f5b82e' : '#ff5a4e'; c.lineWidth = 4; c.beginPath(); c.arc(bx, by, 19, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac); c.stroke();
        drawRecipe(c, o.r, bx, by + 1, 0.5);
      }
    }
    function bar(c, x, y, v, col) { c.fillStyle = OUT; rr(c, x - 21, y, 42, 8, 4); c.fill(); c.fillStyle = col; rr(c, x - 20, y + 1, Math.max(4, 40 * clamp(v, 0, 1)), 6, 3); c.fill(); }
    function drawTickets(c, AT) {
      S.o.forEach((o, i) => {
        const x = 20 + i * 176, y = 14 + Math.sin(AT * 2 + o.id) * 1.2, R = RECIPES[o.r], frac = clamp(o.t / o.T, 0, 1);
        c.save(); c.translate(x + 84, y); c.rotate(Math.sin(AT * 1.5 + o.id) * 0.015); c.translate(-(x + 84), -y);
        c.fillStyle = 'rgba(0,0,0,.25)'; rr(c, x + 3, y + 4, 168, 80, 10); c.fill();
        c.fillStyle = frac < 0.25 && Math.floor(AT * 6) % 2 ? '#ffe3e3' : '#fffdf6'; rr(c, x, y, 168, 80, 10); c.fill(); ln(c, 2); c.stroke();
        c.fillStyle = '#e8d9b8'; c.fillRect(x + 78, y - 6, 12, 14); c.strokeRect(x + 78, y - 6, 12, 14);
        drawRecipe(c, o.r, x + 32, y + 44, 0.9);
        c.fillStyle = '#3d8bff'; rr(c, x + 114, y + 7, 48, 18, 9); c.fill(); c.fillStyle = '#fff'; c.font = F(700, 12); c.textAlign = 'center'; c.fillText('Mesa ' + (o.tb + 1), x + 138, y + 20);
        c.textAlign = 'left'; c.font = F(700, 13); if (c.measureText(R.n).width > 92) c.font = F(700, 10.5); c.fillStyle = OUT; c.fillText(R.n, x + 64, y + 40);
        (R.mug ? ['m0'] : R.s).forEach((k, j) => { c.fillStyle = '#eef3fa'; rr(c, x + 64 + j * 25, y + 46, 22, 22, 6); c.fill(); drawIng(c, k, x + 75 + j * 25, y + 57, 0.5); });
        c.fillStyle = '#e3e8f0'; rr(c, x + 8, y + 71, 152, 5, 2.5); c.fill();
        c.fillStyle = frac > 0.5 ? '#6cc35a' : frac > 0.25 ? '#f5b82e' : '#ff5a4e'; rr(c, x + 8, y + 71, Math.max(5, 152 * frac), 5, 2.5); c.fill();
        c.restore();
      });
    }
    function render(c) {
      const AT = api.AT;
      if (!bgCache || bgLv !== S.lv) buildBg();
      c.save(); fx.shakeIt(c);
      c.drawImage(bgCache, 0, 0, W, H);
      c.fillStyle = '#fff';
      for (let cc = 12; cc < 19; cc += 2) {
        const wx = KX + cc * TS + 6, wy = KY + 6, ww = TS * 2 - 12, wh = TS - 22;
        for (const s of SNOW) { const sx = wx + ((s.x * ww + Math.sin(AT + s.w) * 6) % ww + ww) % ww, sy = wy + ((s.y * wh + AT * s.v * wh) % wh); if (sy < wy + wh - 4) { c.globalAlpha = 0.9; c.beginPath(); c.arc(sx, sy, s.s * 0.6, 0, 7); c.fill(); } }
      }
      c.globalAlpha = 1;
      c.strokeStyle = '#3d2a1e'; c.lineWidth = 1.5; c.beginPath();
      for (let k = 0; k < 16; k++) { const x = KX + 12 * TS + 8 + k * (7 * TS - 16) / 15, y = KY + TS - 4 + Math.sin(k * 0.8) * 4; if (k) c.lineTo(x, y + 2); else c.moveTo(x, y + 2); }
      c.stroke();
      for (let k = 0; k < 16; k++) {
        const x = KX + 12 * TS + 8 + k * (7 * TS - 16) / 15, y = KY + TS - 4 + Math.sin(k * 0.8) * 4;
        c.fillStyle = ['#ff6b81', '#ffc94a', '#5cc8ff', '#7bd389'][k % 4]; c.globalAlpha = 0.6 + Math.sin(AT * 3 + k) * 0.35;
        c.beginPath(); c.arc(x, y + 6, 3.4, 0, 7); c.fill();
      }
      c.globalAlpha = 1;
      const mine = pl[me], [hc, hr] = front(mine), heldMine = S.h[me];
      const order = [0, 1].filter(i => !(solo && i === 1)).map(i => ({ i, p: pl[i] })).sort((a, b) => a.p.y - b.p.y);
      for (let r = 0; r < ROWS; r++) {
        for (let cc = 0; cc < COLS; cc++) { const ch = tileCh(cc, r); if (!walkCh(ch) && ch !== 'W' && ch !== 'D') counter(c, ch, cc, r, AT); }
        for (let cc = 0; cc < COLS; cc++) { if (tileCh(cc, r) === 'D') table(c, tableAt(cc, r), cc, r, AT); }
        for (let cc = 0; cc < COLS; cc++) {
          const it = S.it[tIdx(cc, r)]; if (!it) continue;
          const x = KX + (cc + 0.5) * TS, y = KY + (r + 0.5) * TS - 14, ch = tileCh(cc, r);
          if (ch === 'H') { drawIng(c, it.c, x, y + 4, 0.82); if (it.c === 'm0') bar(c, x, y - 28, it.p, '#5cc8ff'); else if (Math.random() < 0.08) fx.burst(x, y - 14, 'rgba(255,255,255,.7)', 1, { a: -Math.PI / 2, spread: 0.6, min: 10, max: 30, lmax: 0.8, smin: 4, smax: 7, drag: 0.98 }); continue; }
          drawItem(c, it.c, x, y, 0.88);
          if (ch === 'K' && CHOP[it.c] && it.p > 0) bar(c, x, y - 28, it.p, '#6cc35a');
          if (ch === 'G') {
            if (COOK[it.c]) bar(c, x, y - 28, it.p, '#f5b82e');
            else if (BURN[it.c]) { if (it.b > 3) { bar(c, x, y - 28, (it.b - 3) / 4, '#ff5a4e'); if (Math.floor(AT * 8) % 2) { c.fillStyle = '#ff5a4e'; c.font = F(700, 20); c.textAlign = 'center'; outlined(c, '!', x + 22, y - 16, 4); } } if (Math.random() < 0.06) fx.burst(x, y - 10, 'rgba(255,255,255,.6)', 1, { a: -Math.PI / 2, spread: 0.5, min: 10, max: 25, lmax: 0.7, smin: 4, smax: 6, drag: 0.98 }); }
            else if (it.c === 'C3' || it.c === 'P3') { if (Math.random() < 0.3) fx.burst(x + rnd(-10, 10), y - 6, ['#ff7a2e', '#ffc94a', '#555'], 1, { a: -Math.PI / 2, spread: 0.5, min: 30, max: 70, lmax: 0.6, smin: 4, smax: 9, drag: 0.97 }); }
          }
        }
        if (S.ph === 'play' && hr === r) {
          const ch = tileCh(hc, hr), useful = ch === 'D' ? !!heldMine : (!walkCh(ch) && ch !== 'W' && (ch !== '#' || !!S.it[tIdx(hc, hr)] || !!heldMine));
          if (useful) { c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 3; c.setLineDash([6, 5]); c.strokeRect(KX + hc * TS + 3, KY + hr * TS - 7, TS - 6, TS - 6); c.setLineDash([]); }
        }
        for (const { i, p } of order) {
          if (Math.floor(p.y) !== r) continue;
          const sx = KX + p.x * TS, sy = KY + p.y * TS + 12, col = P[i].col;
          if (i === me) { c.strokeStyle = col; c.globalAlpha = 0.75; c.lineWidth = 2.5; c.beginPath(); c.ellipse(sx, sy + 1, 21, 6.5, 0, 0, 7); c.stroke(); c.globalAlpha = 1; }
          critter(c, { x: sx, y: sy, s: 1, body: col, dark: darken(col), face: p.f, t: AT + i * 0.7, moving: p.mv, held: S.h[i], hat: 'chef', apron: i ? '#ffc94a' : '#5cc8ff', scarf: i ? '#5cc8ff' : '#ffc94a', chop: S.chop[i], blink: Math.sin(AT * 1.1 + i * 3) > 0.985 });
          c.font = F(700, 13); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#fff';
          outlined(c, i === me ? 'Você' : api.name(i), sx, sy - 76, 4);
        }
      }
      for (const l of leaving) { const x = KX + (l.c + 0.5) * TS - TS * 0.78, y = KY + (l.r + 0.5) * TS + 2, cc = CUST[l.col % CUST.length]; c.globalAlpha = Math.max(0, 1 - l.t); critter(c, { x: x + l.t * 60, y, s: 0.86, body: cc[0], dark: cc[1], face: [1, 0], t: AT, moving: 1, hat: 'beanie', hatCol: HATS[l.hat % HATS.length], mood: 1 }); c.globalAlpha = 1; }
      fx.draw(c);
      drawTickets(c, AT);
      c.fillStyle = 'rgba(38,50,74,.88)'; rr(c, W - 200, 12, 186, 78, 16); c.fill();
      c.fillStyle = rad(c, W - 172, 38, 13, ['#fff1b0', '#ffc94a', '#d99a17']); c.beginPath(); c.arc(W - 172, 38, 13, 0, 7); c.fill(); ln(c, 2); c.stroke(); c.fillStyle = '#b37a0c'; c.font = F(700, 13); c.textAlign = 'center'; c.fillText('$', W - 172, 43);
      c.textAlign = 'left'; c.font = F(700, 26); c.fillStyle = '#fff'; c.fillText(String(S.sc), W - 150, 48);
      const m = Math.floor(S.t / 60), s2 = Math.floor(S.t % 60);
      c.font = F(700, 17); c.fillStyle = S.t < 30 ? '#ff8a8a' : '#cfe0ff'; c.fillText('⏱ ' + m + ':' + String(s2).padStart(2, '0'), W - 182, 78);
      if (S.cb >= 2) { c.textAlign = 'right'; c.fillStyle = '#ffc94a'; c.font = F(700, 15); c.fillText('Combo x' + S.cb, W - 26, 78); }
      c.textAlign = 'center'; c.font = F(600, 14); c.fillStyle = 'rgba(255,255,255,.9)';
      const hint = api.touch ? 'Arraste pra andar · Pegar: pegar e soltar · Cortar: segure na tábua · Leve o prato até a mesa do pedido' : 'WASD/setas andam · Espaço pega e solta · Segure E na tábua pra cortar · Leve o prato até a mesa do pedido';
      if (S.ph === 'play') outlined(c, hint, W / 2, H - 24, 4);
      if (S.ph === 'count') { c.font = F(700, 110); c.fillStyle = '#fff'; outlined(c, String(Math.max(1, Math.ceil(S.cd))), W / 2, KY + 330, 10); }
      if (S.ph === 'pick') drawTitle(c, AT);
      fx.drawBanner(c, W, H, KY + 130);
      c.restore();
    }
    function drawTitle(c, AT) {
      c.fillStyle = 'rgba(10,25,55,.74)'; c.fillRect(0, 0, W, H);
      c.save(); c.translate(W / 2, 140); c.rotate(-0.04 + Math.sin(AT * 1.6) * 0.01);
      c.textAlign = 'center'; c.textBaseline = 'alphabetic';
      for (const [t, col, sz, y] of [['ULTRA', '#5cc8ff', 62, -58], ['MEGA POWER', '#ffc94a', 82, 20], ['BLASTER', '#ff6b81', 102, 110]]) {
        c.font = F(700, sz); c.lineJoin = 'round';
        c.lineWidth = 18; c.strokeStyle = '#1b2a4a'; c.strokeText(t, 0, y + 6);
        c.lineWidth = 12; c.strokeStyle = '#fff'; c.strokeText(t, 0, y);
        c.fillStyle = lin(c, 0, y - sz * 0.8, 0, y, [lighten(col), col]); c.fillText(t, 0, y);
      }
      c.restore();
      critter(c, { x: W / 2 - 340, y: 340, s: 1.7, body: '#5cc8ff', dark: darken('#5cc8ff'), face: [1, 0.4], t: AT, held: 'pB0C2Q1', hat: 'chef', apron: '#5cc8ff', scarf: '#ffc94a' });
      critter(c, { x: W / 2 + 340, y: 340, s: 1.7, body: '#ff6b81', dark: darken('#ff6b81'), face: [-1, 0.4], t: AT + 1, held: 'm1', hat: 'chef', apron: '#ffc94a', scarf: '#5cc8ff', blink: Math.sin(AT * 1.1) > 0.98 });
    }
    function pickUI() {
      if (S.ph !== 'pick' || pickKey === 'pick') return;
      pickKey = 'pick';
      const box = document.createElement('div'); box.className = 'ub-pick';
      box.innerHTML = '<div class="ub-card pe"><p class="ub-sub">Café da Ilha Gelada · escolham onde vão trabalhar hoje</p><div class="ub-lv"></div></div>';
      const lv = box.querySelector('.ub-lv');
      LEVELS.forEach((Lv, n) => {
        const b = document.createElement('button'); b.className = 'ub-l';
        const lock = solo && !Lv.solo;
        b.innerHTML = '<b></b><span></span>' + (lock ? '<i>Precisa de 2 jogadores</i>' : '');
        b.querySelector('b').textContent = (n + 1) + '. ' + Lv.name; b.querySelector('span').textContent = Lv.sub;
        b.disabled = lock;
        b.onclick = () => { api.sfx.click(); api.act('lvl', n); };
        lv.append(b);
      });
      api.root.append(box);
    }
    return {
      update(dt) {
        if (isHost) hostStep(dt);
        pickUI();
        for (const k in flash) { flash[k] -= dt; if (flash[k] <= 0) delete flash[k]; }
        for (const l of leaving) l.t += dt; leaving = leaving.filter(l => l.t < 1);
        const mine = pl[me], other = pl[1 - me];
        if (S.ph === 'play') {
          const [ix, iy] = inputDir(); movePl(mine, ix, iy, dt, solo ? null : other);
          if (useQ) { const [c, r] = front(mine); if (isHost) use(me, c, r); else api.act('use', tIdx(c, r)); }
        } else mine.mv = 0;
        useQ = false;
        if (!solo) { const k = Math.min(1, dt * 16), ox = other.x, oy = other.y; other.x += (other.tx - other.x) * k; other.y += (other.ty - other.y) * k; other.mv = Math.hypot(other.x - ox, other.y - oy) > 0.004 ? 1 : 0; }
        if (!isHost && !(chopHeld || hold.chop)) S.chop[me] = 0;
        fx.update(dt);
      },
      idle(dt) { fx.update(dt); },
      render,
      snap() {
        const p = pl[0], it = [];
        for (const k in S.it) { const v = S.it[k]; it.push([+k, v.c, Math.round(v.p * 100), Math.round(v.b * 10)]); }
        return { ph: S.ph, lv: S.lv, t: Math.round(S.t * 10) / 10, cd: Math.round(S.cd * 10) / 10, sc: S.sc, cb: S.cb, sv: S.served, o: S.o.map(o => [o.id, o.r, Math.round(o.t * 10), o.T, o.tb, o.col, o.hat]), e: S.eat.map(e => [e.tb, e.r, Math.round(e.t * 10), e.col, e.hat]), it, h: S.h, ch: S.chop, p: [Math.round(p.x * 100), Math.round(p.y * 100), Math.round(p.f[0] * 10), Math.round(p.f[1] * 10)] };
      },
      apply(s) {
        if (typeof s.lv === 'number' && s.lv !== S.lv && LEVELS[s.lv]) { S.lv = s.lv; L = LEVELS[s.lv]; TABLES = scanTables(L); pl = [mkP(0), mkP(1)]; }
        if (S.ph === 'pick' && s.ph !== 'pick') { const el = api.root.querySelector('.ub-pick'); if (el) el.remove(); pickKey = ''; }
        S.ph = s.ph; S.t = +s.t || 0; S.cd = +s.cd || 0; S.sc = s.sc | 0; S.cb = s.cb | 0; S.served = s.sv | 0;
        S.o = (s.o || []).map(a => ({ id: a[0], r: a[1], t: a[2] / 10, T: a[3], tb: a[4], col: a[5], hat: a[6] }));
        S.eat = (s.e || []).map(a => ({ tb: a[0], r: a[1], t: a[2] / 10, col: a[3], hat: a[4] }));
        S.it = {}; for (const a of s.it || []) S.it[a[0]] = { c: a[1], p: a[2] / 100, b: a[3] / 10 };
        if (Array.isArray(s.h)) S.h = s.h; if (Array.isArray(s.ch)) S.chop = s.ch.slice();
        if (Array.isArray(s.p)) { const o = pl[0]; o.tx = s.p[0] / 100; o.ty = s.p[1] / 100; o.f = [s.p[2] / 10, s.p[3] / 10]; }
      },
      input() { const p = pl[1], [c, r] = front(p); return [Math.round(p.x * 100), Math.round(p.y * 100), Math.round(p.f[0] * 10), Math.round(p.f[1] * 10), p.mv, (chopHeld || hold.chop) && S.ph === 'play' ? tIdx(c, r) : -1]; },
      onInput(i) { if (!Array.isArray(i)) return; gIn = i; const o = pl[1]; o.tx = i[0] / 100; o.ty = i[1] / 100; o.f = [i[2] / 10, i[3] / 10]; },
      onAction(p, t, d) {
        if (t === 'lvl') startLevel(d | 0);
        else if (t === 'use') { const k = d | 0; use(p, k % COLS, Math.floor(k / COLS)); }
      },
      onFx,
      onKey(k, down, e) {
        if (k === 'e' || k === 'k' || k === 'control') chopHeld = down;
        if (down && !e.repeat && (k === ' ' || k === 'j' || k === 'enter')) useQ = true;
      },
      onPointer(type, w) {
        if (w.pt === 'mouse') return;
        if (type === 'down' && !joy) joy = { id: w.id, ox: w.cx, oy: w.cy, x: 0, y: 0 };
        else if (joy && w.id === joy.id) {
          if (type === 'move') { let dx = w.cx - joy.ox, dy = w.cy - joy.oy; const m = Math.hypot(dx, dy); if (m > 50) { dx *= 50 / m; dy *= 50 / m; } joy.x = dx / 50; joy.y = dy / 50; }
          else if (type === 'up' || type === 'cancel') joy = null;
        }
      },
      stop() { api.root.textContent = ''; },
    };
  },
});
})();
