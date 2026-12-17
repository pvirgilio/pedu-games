/* TIDY Room — um cômodo ilustrado lotado de coisas. As caixas lá em cima pedem objetos:
   toque nos certos e eles voam pra caixa. O resto vai pra prateleira (7 espaços).
   Se a prateleira lotar, já era. Sozinho ou a dois na mesma bagunça. */
(() => {
'use strict';
const { clamp, F, rr } = PG.U;
const OL = '#3b2632';
const SW = 800, SH = 860, FX0 = 66, FX1 = 734, FY0 = 236, FY1 = 816, BIG = 1.32;
const NEED = 3, CAP = 7, CLOSE = 0.75, FLY = 0.34;

/* ---------- desenho: utilidades ---------- */
function mix(hex, t) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = t < 0 ? 0 : 255, k = Math.abs(t);
  r = Math.round(r + (f - r) * k); g = Math.round(g + (f - g) * k); b = Math.round(b + (f - b) * k);
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}
function gr(c, col, bb) {
  if (col[0] !== '#') return col;
  bb = bb || [-40, -40, 80, 80];
  const g = c.createLinearGradient(bb[0], bb[1], bb[0] + bb[2] * 0.6, bb[1] + bb[3]);
  g.addColorStop(0, mix(col, 0.34)); g.addColorStop(0.5, col); g.addColorStop(1, mix(col, -0.2)); return g;
}
function fs(c, col, bb, lw = 3.4) { c.fillStyle = gr(c, col, bb); c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = OL; c.stroke(); } }
function box(c, x, y, w, h, r, col, lw) { rr(c, x, y, w, h, r); fs(c, col, [x, y, w, h], lw); }
function circ(c, x, y, r, col, lw) { c.beginPath(); c.arc(x, y, r, 0, 7); fs(c, col, [x - r, y - r, 2 * r, 2 * r], lw); }
function ell(c, x, y, rx, ry, col, lw, a = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); fs(c, col, [x - rx, y - ry, 2 * rx, 2 * ry], lw); }
function poly(c, p, col, lw) {
  c.beginPath(); c.moveTo(p[0], p[1]); let x0 = p[0], x1 = p[0], y0 = p[1], y1 = p[1];
  for (let i = 2; i < p.length; i += 2) { c.lineTo(p[i], p[i + 1]); x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); }
  c.closePath(); fs(c, col, [x0, y0, x1 - x0, y1 - y0], lw);
}
function shine(c, x, y, w, h, a = 0.55) { c.fillStyle = 'rgba(255,255,255,' + a + ')'; rr(c, x, y, w, h, Math.min(w, h) / 2); c.fill(); }
function dot(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
function oval(c, x, y, rx, ry, col, a = 0) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); c.fill(); }
function line(c, p, col = OL, lw = 3) { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.strokeStyle = col; c.lineWidth = lw; c.stroke(); }
function blob(c, shapes, col, bb, lw = 3.4) {
  for (const s of shapes) { s(c); c.lineWidth = lw * 2; c.strokeStyle = OL; c.stroke(); }
  const g = gr(c, col, bb); for (const s of shapes) { s(c); c.fillStyle = g; c.fill(); }
}
const pR = (x, y, w, h, r) => c => rr(c, x, y, w, h, r);
const pC = (x, y, r) => c => { c.beginPath(); c.arc(x, y, r, 0, 7); };
const pE = (x, y, rx, ry, a = 0) => c => { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); };
function clipIn(c, shape, fn) { c.save(); shape(c); c.clip(); fn(); c.restore(); }
function outline(c, shape, lw = 3.4) { shape(c); c.lineWidth = lw; c.strokeStyle = OL; c.stroke(); }
function star(c, x, y, r, col, lw = 2.6) {
  c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.closePath(); fs(c, col, [x - r, y - r, 2 * r, 2 * r], lw);
}
function heart(c, x, y, s, col, lw = 2.4) { PG.U.heart(c, x, y, s); fs(c, col, [x - s, y - s, 2 * s, 2 * s], lw); }
function flower(c, x, y, r, col = '#ffffff', mid = '#ffc94a') {
  for (let i = 0; i < 5; i++) { const a = i * 1.2566; circ(c, x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.72, col, 1.6); }
  circ(c, x, y, r * 0.6, mid, 1.6);
}
function drop(c, x, y, s, col) { c.beginPath(); c.moveTo(x, y - s); c.bezierCurveTo(x + s * 0.9, y, x + s * 0.8, y + s, x, y + s); c.bezierCurveTo(x - s * 0.8, y + s, x - s * 0.9, y, x, y - s); fs(c, col, [x - s, y - s, 2 * s, 2 * s], 2.4); }

/* ---------- os objetos (desenhados num quadro de ±50) ---------- */
const KINDS = {
  sock: { n: 'Meia', s: 76, d(c) {
    c.translate(-12, 0);
    const sh = c => { c.beginPath(); c.moveTo(-18, -44); c.lineTo(14, -44); c.lineTo(14, 4); c.quadraticCurveTo(16, 14, 30, 18); c.quadraticCurveTo(48, 24, 43, 38); c.quadraticCurveTo(38, 48, 20, 45); c.lineTo(-6, 42); c.quadraticCurveTo(-24, 38, -20, 18); c.closePath(); };
    sh(c); fs(c, '#ff8fb1', [-20, -44, 66, 90], 0);
    clipIn(c, sh, () => { c.fillStyle = '#ffd166'; c.fillRect(-30, -20, 90, 10); c.fillRect(-30, -3, 90, 6); c.fillStyle = '#e8648f'; c.beginPath(); c.arc(42, 42, 17, 0, 7); c.fill(); c.beginPath(); c.arc(-20, 40, 14, 0, 7); c.fill(); });
    outline(c, sh); box(c, -21, -48, 38, 14, 5, '#ffffff');
    for (const x of [-12, -4, 4]) line(c, [x, -45, x, -38], 'rgba(59,38,50,.3)', 2);
    shine(c, -12, -30, 6, 22, 0.45);
  } },
  shirt: { n: 'Camiseta', s: 88, d(c) {
    const sh = c => { c.beginPath(); c.moveTo(-16, -40); c.quadraticCurveTo(0, -26, 16, -40); c.lineTo(42, -30); c.lineTo(52, -6); c.lineTo(34, 0); c.lineTo(32, 40); c.quadraticCurveTo(0, 45, -32, 40); c.lineTo(-34, 0); c.lineTo(-52, -6); c.lineTo(-42, -30); c.closePath(); };
    sh(c); fs(c, '#4fb3ff', [-52, -40, 104, 86], 0);
    clipIn(c, sh, () => { c.fillStyle = 'rgba(255,255,255,.92)'; c.fillRect(-60, 18, 120, 7); c.fillStyle = '#3a93de'; c.fillRect(-60, -9, 20, 14); c.fillRect(40, -9, 20, 14); });
    outline(c, sh);
    c.beginPath(); c.moveTo(-16, -40); c.quadraticCurveTo(0, -26, 16, -40); c.lineWidth = 7; c.strokeStyle = '#fff'; c.stroke(); c.lineWidth = 2.6; c.strokeStyle = OL; c.stroke();
    line(c, [-34, 0, -40, -27], 'rgba(59,38,50,.35)', 2.4); line(c, [34, 0, 40, -27], 'rgba(59,38,50,.35)', 2.4);
    star(c, 0, -4, 12, '#ffd166');
  } },
  teddy: { n: 'Ursinho', s: 84, d(c) {
    const B = '#c98b55', L = '#f2cf9e';
    blob(c, [pC(-24, -32, 12), pC(24, -32, 12), pE(0, 24, 25, 22), pC(-25, 16, 10), pC(25, 16, 10), pC(-15, 42, 10), pC(15, 42, 10), pC(0, -12, 27)], B, [-36, -44, 72, 96]);
    dot(c, -24, -32, 6, L); dot(c, 24, -32, 6, L);
    ell(c, 0, 26, 13, 11, L, 2.2); ell(c, 0, -3, 12, 9, L, 2.4);
    dot(c, -10, -16, 3.8, OL); dot(c, 10, -16, 3.8, OL); dot(c, -9, -17.4, 1.3, '#fff'); dot(c, 11, -17.4, 1.3, '#fff');
    oval(c, 0, -7, 4.8, 3.4, OL); line(c, [-4, 0, 0, 2, 4, 0], OL, 2);
    oval(c, -18, -5, 5, 3, 'rgba(255,110,140,.45)'); oval(c, 18, -5, 5, 3, 'rgba(255,110,140,.45)');
    heart(c, 0, 26, 9, '#ff6b81', 1.8);
  } },
  book: { n: 'Livro', s: 80, d(c) {
    c.rotate(-0.12);
    box(c, -30, -36, 66, 80, 6, '#fff3dc');
    for (let k = 0; k < 6; k++) line(c, [36, -28 + k * 12, 33, -28 + k * 12], 'rgba(59,38,50,.3)', 1.6);
    box(c, -36, -44, 66, 80, 7, '#e8505b');
    c.fillStyle = '#b83440'; rr(c, -36, -44, 12, 80, 7); c.fill(); outline(c, pR(-36, -44, 66, 80, 7));
    line(c, [-24, -42, -24, 34], OL, 2.4);
    box(c, -14, -28, 36, 16, 4, '#fff3c4', 2.2); line(c, [-8, -20, 16, -20], 'rgba(59,38,50,.45)', 2);
    star(c, 4, 10, 9, '#ffd166', 2);
    poly(c, [12, 34, 20, 34, 20, 48, 16, 44, 12, 48], '#ffc94a', 2);
  } },
  sneaker: { n: 'Tênis', s: 88, d(c) {
    const up = c => { c.beginPath(); c.moveTo(-44, 16); c.lineTo(-44, -10); c.quadraticCurveTo(-44, -24, -30, -24); c.lineTo(-10, -22); c.quadraticCurveTo(-2, -34, 10, -28); c.lineTo(14, -18); c.quadraticCurveTo(26, -8, 40, -2); c.quadraticCurveTo(50, 4, 48, 16); c.closePath(); };
    up(c); fs(c, '#ff6b5e', [-44, -30, 92, 46], 0);
    clipIn(c, up, () => { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(48, 12, 22, 15, 0, 0, 7); c.fill(); c.fillStyle = '#d94c40'; c.fillRect(-50, -30, 14, 50); });
    outline(c, up);
    box(c, -48, 12, 98, 14, 7, '#ffffff'); line(c, [-44, 19, 46, 19], 'rgba(59,38,50,.25)', 2);
    for (let k = 0; k < 3; k++) { line(c, [-6 + k * 7, -19 + k * 4, 6 + k * 7, -12 + k * 4], OL, 6); line(c, [-6 + k * 7, -19 + k * 4, 6 + k * 7, -12 + k * 4], '#ffffff', 3); }
    star(c, -22, -2, 8, '#ffd166', 2.2);
  } },
  cap: { n: 'Boné', s: 82, d(c) {
    c.translate(-6, 6);
    c.beginPath(); c.moveTo(16, 6); c.quadraticCurveTo(54, -2, 56, 14); c.quadraticCurveTo(50, 26, 14, 20); c.closePath(); fs(c, '#2a6fd6', [14, -2, 42, 28]);
    c.beginPath(); c.moveTo(-40, 14); c.bezierCurveTo(-40, -38, 32, -38, 32, 14); c.closePath(); fs(c, '#3d8bff', [-40, -30, 72, 44]);
    line(c, [-4, -24, -4, 13], 'rgba(59,38,50,.35)', 2.4);
    c.beginPath(); c.moveTo(-4, -24); c.quadraticCurveTo(-30, -14, -32, 12); c.strokeStyle = 'rgba(59,38,50,.3)'; c.lineWidth = 2.2; c.stroke();
    circ(c, -4, -25, 4.5, '#ffc94a', 2.2); circ(c, -18, -2, 9, '#ffffff', 2.2); star(c, -18, -2, 6, '#ff6b81', 1.6);
    shine(c, 6, -20, 18, 5, 0.4);
  } },
  ball: { n: 'Bola', s: 76, d(c) {
    const sh = pC(0, 0, 40); sh(c); c.fillStyle = '#fff'; c.fill();
    clipIn(c, sh, () => {
      const cols = ['#ff5a5a', '#ffd23f', '#3d8bff', '#7bd389'];
      for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 44, i * Math.PI / 2 + 0.3, i * Math.PI / 2 + 0.3 + Math.PI / 4); c.closePath(); c.fillStyle = cols[i]; c.fill(); }
      const g = c.createRadialGradient(-14, -16, 4, 0, 0, 42); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.55, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(40,20,40,.22)'); c.fillStyle = g; c.fillRect(-44, -44, 88, 88);
    });
    outline(c, sh); circ(c, 0, 0, 7, '#ffffff', 2.4); oval(c, -16, -20, 9, 5, 'rgba(255,255,255,.7)', -0.6);
  } },
  duck: { n: 'Patinho', s: 76, d(c) {
    const Y = '#ffd23f';
    blob(c, [pE(6, 14, 34, 22), pC(-14, -16, 19), c => { c.beginPath(); c.moveTo(30, 4); c.quadraticCurveTo(48, -12, 43, 8); c.closePath(); }], Y, [-34, -36, 76, 72]);
    ell(c, 12, 12, 15, 9, '#f2c230', 2.4, -0.3);
    ell(c, -35, -11, 12, 6, '#ff9f43', 2.8); line(c, [-46, -11, -26, -11], OL, 1.8);
    dot(c, -16, -21, 3.8, OL); dot(c, -15, -22.4, 1.3, '#fff'); oval(c, -6, -10, 4, 2.6, 'rgba(255,110,140,.5)');
    oval(c, -22, -28, 7, 4, 'rgba(255,255,255,.7)', -0.5);
  } },
  headphones: { n: 'Fone', s: 84, d(c) {
    c.beginPath(); c.arc(0, 6, 34, Math.PI * 1.04, Math.PI * 1.96); c.lineWidth = 15; c.strokeStyle = OL; c.stroke(); c.lineWidth = 8.5; c.strokeStyle = '#8a6cff'; c.stroke();
    box(c, -47, -6, 22, 40, 10, '#7c5cff'); box(c, 25, -6, 22, 40, 10, '#7c5cff');
    box(c, -28, -1, 9, 30, 4, '#4a3b6b', 2.2); box(c, 19, -1, 9, 30, 4, '#4a3b6b', 2.2);
    shine(c, -42, 0, 5, 18); shine(c, 30, 0, 5, 18);
  } },
  controller: { n: 'Controle', s: 86, d(c) {
    blob(c, [pR(-44, -20, 88, 36, 18), pC(-28, 14, 17), pC(28, 14, 17)], '#5a6b8c', [-44, -20, 88, 50]);
    c.fillStyle = '#2b3245'; c.fillRect(-35, -7, 20, 7); c.fillRect(-28.5, -13.5, 7, 20);
    circ(c, 25, -9, 4.6, '#ff5a5a', 2); circ(c, 34, -1, 4.6, '#ffd23f', 2); circ(c, 16, -1, 4.6, '#3d8bff', 2); circ(c, 25, 7, 4.6, '#7bd389', 2);
    circ(c, -10, 9, 7, '#2b3245', 2.4); circ(c, 9, 9, 7, '#2b3245', 2.4);
    shine(c, -36, -16, 34, 5, 0.35);
  } },
  pillow: { n: 'Almofada', s: 90, d(c) {
    const sh = c => { c.beginPath(); c.moveTo(-40, -36); c.quadraticCurveTo(0, -26, 40, -36); c.quadraticCurveTo(30, 0, 40, 36); c.quadraticCurveTo(0, 26, -40, 36); c.quadraticCurveTo(-30, 0, -40, -36); c.closePath(); };
    sh(c); fs(c, '#b48cff', [-40, -36, 80, 72], 0);
    clipIn(c, sh, () => { for (let y = -30; y <= 30; y += 15) for (let x = -30; x <= 30; x += 15) dot(c, x + ((y / 15) & 1 ? 7 : 0), y, 2.6, 'rgba(255,255,255,.55)'); });
    outline(c, sh);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) line(c, [a * 6, b * 6, a * 22, b * 20], 'rgba(59,38,50,.25)', 2.2);
    circ(c, 0, 0, 5, '#ffd166', 2.2);
  } },
  keys: { n: 'Chaveiro', s: 72, d(c) {
    c.beginPath(); c.arc(-14, -24, 14, 0, 7); c.lineWidth = 8.5; c.strokeStyle = OL; c.stroke(); c.lineWidth = 4; c.strokeStyle = '#d9e2ec'; c.stroke();
    const key = (x, y, a, col) => { c.save(); c.translate(x, y); c.rotate(a); blob(c, [pC(0, 0, 11), pR(6, -4.5, 36, 9, 3), pR(32, 3, 5, 9, 1), pR(23, 3, 5, 7, 1)], col, [-11, -11, 53, 22], 3); dot(c, -2, 0, 4, OL); c.restore(); };
    key(-6, -10, 0.55, '#ffc94a'); key(-10, -8, 1.5, '#cfd8e3');
    heart(c, -32, 10, 16, '#ff5a8a', 2.6); line(c, [-26, -14, -31, 2], OL, 2.4);
  } },
  car: { n: 'Carrinho', s: 84, d(c) {
    poly(c, [-26, -4, -16, -28, 14, -28, 28, -4], '#e8505b');
    poly(c, [-19, -7, -12, -23, -2, -23, -2, -7], '#bfefff', 2.2); poly(c, [3, -7, 3, -23, 11, -23, 21, -7], '#bfefff', 2.2);
    box(c, -46, -6, 92, 28, 12, '#e8505b');
    c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(-40, 4, 80, 5); dot(c, 40, 2, 4, '#ffd23f');
    circ(c, -26, 22, 12, '#2b3245'); circ(c, -26, 22, 5, '#cfd8e3', 2); circ(c, 26, 22, 12, '#2b3245'); circ(c, 26, 22, 5, '#cfd8e3', 2);
  } },
  phone: { n: 'Celular', s: 72, d(c) {
    c.rotate(0.15); box(c, -25, -45, 50, 90, 11, '#2d3550');
    const g = c.createLinearGradient(0, -36, 0, 34); g.addColorStop(0, '#8a6cff'); g.addColorStop(1, '#5cc8ff');
    c.fillStyle = g; rr(c, -19, -37, 38, 70, 6); c.fill();
    const cols = ['#ff6b81', '#ffd166', '#7bd389', '#ffffff', '#ff9f43', '#4fd1c5'];
    for (let i = 0; i < 6; i++) { c.fillStyle = cols[i]; rr(c, -14 + (i % 3) * 10, -28 + ((i / 3) | 0) * 11, 7, 7, 2); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.75)'; rr(c, -7, 37, 14, 3, 2); c.fill();
    c.save(); rr(c, -19, -37, 38, 70, 6); c.clip(); c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.moveTo(-19, 10); c.lineTo(19, -30); c.lineTo(19, -10); c.lineTo(-19, 30); c.fill(); c.restore();
  } },
  tissue: { n: 'Lenços', s: 86, d(c) {
    poly(c, [-40, -6, -30, -22, 30, -22, 40, -6], '#c6ecff');
    oval(c, 0, -14, 17, 4.5, '#3b2632');
    c.beginPath(); c.moveTo(-12, -14); c.quadraticCurveTo(-26, -38, -6, -36); c.quadraticCurveTo(0, -52, 10, -38); c.quadraticCurveTo(26, -38, 12, -14); c.closePath(); fs(c, '#ffffff', [-24, -50, 48, 36]);
    line(c, [0, -36, 2, -18], 'rgba(59,38,50,.25)', 2);
    box(c, -40, -6, 80, 46, 7, '#8fd3f4');
    flower(c, -22, 12, 5); flower(c, 6, 24, 5); flower(c, 26, 6, 4.4);
  } },
  perfume: { n: 'Perfume', s: 72, d(c) {
    const sh = c => { c.beginPath(); const p = [-22, -10, 22, -10, 32, 2, 32, 30, 22, 42, -22, 42, -32, 30, -32, 2]; c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); };
    sh(c); fs(c, '#7fdcc0', [-32, -10, 64, 52], 0);
    clipIn(c, sh, () => { c.fillStyle = '#4fbf9f'; c.fillRect(-40, 14, 80, 40); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-22, -10, 8, 60); });
    outline(c, sh); box(c, -14, 18, 28, 14, 4, '#fff8e6', 2.2);
    box(c, -8, -22, 16, 14, 3, '#e8b64a', 3); circ(c, 0, -33, 13, '#ff8fb1');
    oval(c, -5, -38, 4, 3, 'rgba(255,255,255,.7)');
  } },
  polish: { n: 'Esmalte', s: 62, d(c) {
    box(c, -22, 2, 44, 42, 12, '#c44dff'); box(c, -9, -7, 18, 11, 3, '#e8b64a', 2.6); box(c, -10, -47, 20, 42, 6, '#3a2d4a');
    shine(c, -15, 9, 6, 26, 0.5); shine(c, -6, -41, 4, 28, 0.28);
  } },
  lipstick: { n: 'Batom', s: 66, d(c) {
    c.rotate(0.25);
    poly(c, [-10, -12, -10, -34, 10, -46, 10, -12], '#e23b5a');
    box(c, -13, -16, 26, 14, 3, '#ffd88a', 2.8); box(c, -16, -4, 32, 48, 6, '#e8b64a');
    line(c, [-16, 8, 16, 8], OL, 2.2); shine(c, -11, 14, 5, 26, 0.5); shine(c, -7, -32, 4, 16, 0.4);
  } },
  toothbrush: { n: 'Escova', s: 88, d(c) {
    c.rotate(-0.6);
    box(c, 17, -25, 30, 17, 4, '#ffffff', 2.6);
    for (let k = 0; k < 5; k++) line(c, [22 + k * 5.5, -24, 22 + k * 5.5, -10], 'rgba(91,200,255,.7)', 2);
    blob(c, [pR(-50, -6, 72, 12, 6), pR(15, -9, 34, 18, 8)], '#5cc8ff', [-50, -9, 99, 18]);
    shine(c, -44, -3, 44, 3.5, 0.55);
  } },
  comb: { n: 'Pente', s: 84, d(c) {
    c.rotate(-0.35);
    for (let k = 0; k < 11; k++) box(c, -40 + k * 7.8, -2, 4.6, 24, 2, '#ff9f43', 2);
    box(c, -46, -16, 92, 18, 7, '#ff9f43'); shine(c, -38, -12, 62, 4, 0.5);
  } },
  mirror: { n: 'Espelhinho', s: 80, d(c) {
    c.rotate(-0.3);
    box(c, -8, 14, 16, 36, 7, '#ff6b81'); circ(c, 0, -10, 31, '#ff6b81');
    const g = c.createLinearGradient(-20, -30, 20, 12); g.addColorStop(0, '#e8fbff'); g.addColorStop(1, '#8fd3f4');
    c.beginPath(); c.arc(0, -10, 23, 0, 7); c.fillStyle = g; c.fill(); c.lineWidth = 2.6; c.strokeStyle = OL; c.stroke();
    clipIn(c, pC(0, -10, 23), () => { c.fillStyle = 'rgba(255,255,255,.7)'; c.save(); c.translate(0, -10); c.rotate(-0.7); c.fillRect(-30, -12, 60, 6); c.fillRect(-30, -2, 60, 3); c.restore(); });
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; dot(c, Math.cos(a) * 27, -10 + Math.sin(a) * 27, 2.2, '#ffe0ea'); }
  } },
  dryer: { n: 'Secador', s: 92, d(c) {
    blob(c, [pC(-14, -12, 26), pR(-6, -26, 52, 26, 9), c => { c.save(); c.translate(-18, 8); c.rotate(0.22); rr(c, -9, 0, 20, 44, 9); c.restore(); }], '#b48cff', [-40, -38, 92, 96]);
    box(c, 40, -29, 10, 32, 4, '#7c5cff', 3);
    circ(c, -14, -12, 15, '#7c5cff', 2.6);
    for (let k = -1; k <= 1; k++) line(c, [-24, -12 + k * 6, -4, -12 + k * 6], 'rgba(255,255,255,.55)', 2);
    dot(c, -22, 24, 3.5, '#ffd166'); shine(c, 2, -22, 30, 4, 0.5);
  } },
  towel: { n: 'Toalha', s: 92, d(c) {
    const sh = pR(-46, -22, 76, 46, 18);
    sh(c); fs(c, '#5cc8ff', [-46, -22, 76, 46], 0);
    clipIn(c, sh, () => { c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(-34, -30, 7, 60); c.fillRect(-24, -30, 3, 60); c.fillRect(6, -30, 7, 60); c.fillRect(16, -30, 3, 60); });
    outline(c, sh); ell(c, 30, 1, 15, 23, '#8edcff');
    c.beginPath(); for (let t = 0; t < 4.2 * Math.PI; t += 0.15) { const q = 1.5 + t * 1.05; c.lineTo(30 + Math.cos(t) * q * 0.62, 1 + Math.sin(t) * q); } c.strokeStyle = OL; c.lineWidth = 2.2; c.stroke();
    for (let k = 0; k < 5; k++) line(c, [-40 + k * 3, 24, -40 + k * 3, 30], OL, 1.6);
  } },
  soap: { n: 'Sabonete', s: 74, d(c) {
    box(c, -38, -12, 76, 36, 15, '#ff8ab8'); box(c, -33, -22, 66, 28, 13, '#ffc2dc');
    c.save(); PG.U.heart(c, 0, -8, 18); c.fillStyle = '#ff9cc4'; c.fill(); c.lineWidth = 1.8; c.strokeStyle = 'rgba(59,38,50,.35)'; c.stroke(); c.restore();
    for (const [x, y, r] of [[32, -32, 7], [43, -19, 4.5], [-36, -30, 5.5], [-26, -40, 3.5]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = 'rgba(220,245,255,.85)'; c.fill(); c.lineWidth = 1.8; c.strokeStyle = OL; c.stroke(); dot(c, x - r * 0.35, y - r * 0.35, r * 0.28, '#fff'); }
  } },
  shampoo: { n: 'Shampoo', s: 82, d(c) {
    box(c, -4, -49, 16, 11, 3, '#ff6b5e', 2.6); box(c, -12, -41, 24, 17, 5, '#ff6b5e');
    box(c, -24, -26, 48, 72, 14, '#ffd23f'); box(c, -17, -6, 34, 32, 8, '#ffffff', 2.4);
    drop(c, 0, 10, 9, '#5cc8ff'); shine(c, -19, -20, 6, 30, 0.45);
  } },
  sunglasses: { n: 'Óculos', s: 86, d(c) {
    line(c, [-38, -4, -48, -14], OL, 7); line(c, [-38, -4, -48, -14], '#ff6b81', 3.5);
    line(c, [38, -4, 48, -14], OL, 7); line(c, [38, -4, 48, -14], '#ff6b81', 3.5);
    c.beginPath(); c.moveTo(-6, -2); c.quadraticCurveTo(0, -9, 6, -2); c.lineWidth = 9; c.strokeStyle = OL; c.stroke(); c.lineWidth = 4.5; c.strokeStyle = '#ff6b81'; c.stroke();
    for (const x of [-22, 22]) {
      c.beginPath(); c.ellipse(x, 4, 18, 15, 0, 0, 7); c.lineWidth = 12; c.strokeStyle = OL; c.stroke(); c.lineWidth = 6.5; c.strokeStyle = '#ff6b81'; c.stroke();
      const g = c.createLinearGradient(x, -10, x, 18); g.addColorStop(0, '#6b4c9a'); g.addColorStop(1, '#2d2438'); c.fillStyle = g; c.fill();
      c.save(); c.beginPath(); c.ellipse(x, 4, 15, 12, 0, 0, 7); c.clip(); c.fillStyle = 'rgba(255,255,255,.45)'; c.translate(x, 4); c.rotate(-0.7); c.fillRect(-20, -8, 40, 4); c.restore();
    }
  } },
  bow: { n: 'Laço', s: 76, d(c) {
    poly(c, [-4, 4, -18, 40, -8, 36, -2, 44, 4, 6], '#e8457a', 2.8); poly(c, [4, 4, 18, 40, 8, 36, 2, 44, -4, 6], '#e8457a', 2.8);
    for (const s of [-1, 1]) {
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(s * 20, -30, s * 50, -24, s * 44, 0); c.bezierCurveTo(s * 50, 22, s * 20, 28, 0, 0); fs(c, '#ff5a8a', [s < 0 ? -48 : 0, -26, 48, 52]);
      for (const [x, y] of [[26, -10], [36, 4], [20, 10]]) dot(c, s * x, y, 3, 'rgba(255,255,255,.85)');
    }
    box(c, -9, -11, 18, 22, 7, '#ff5a8a');
  } },
  cream: { n: 'Creme', s: 74, d(c) {
    box(c, -34, -6, 68, 42, 11, '#fff0f3'); flower(c, 0, 15, 6, '#ff9ec7', '#ffd166');
    box(c, -37, -24, 74, 20, 8, '#ff9ec7');
    for (let k = -3; k <= 3; k++) line(c, [k * 9, -21, k * 9, -8], 'rgba(59,38,50,.22)', 2);
    shine(c, -30, 0, 6, 26, 0.5);
  } },
  mug: { n: 'Caneca', s: 78, d(c) {
    c.translate(-4, 0);
    c.beginPath(); c.arc(28, 4, 14, -1.3, 1.3); c.lineWidth = 14; c.strokeStyle = OL; c.stroke(); c.lineWidth = 7.5; c.strokeStyle = '#ffffff'; c.stroke();
    box(c, -32, -30, 56, 66, 12, '#ffffff');
    ell(c, -4, -27, 25, 6, '#8a5a3b', 2.4);
    heart(c, -4, 8, 22, '#ff5a8a', 2.2); shine(c, -26, -16, 6, 34, 0.6);
  } },
  donut: { n: 'Rosquinha', s: 78, d(c) {
    circ(c, 0, 0, 39, '#e8a868');
    c.beginPath(); for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.08) { const q = 32 + Math.sin(a * 7) * 3; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); fs(c, '#ff8fb1', [-34, -34, 68, 68], 2.4);
    const sp = ['#ffffff', '#ffd23f', '#5cc8ff', '#7bd389', '#b48cff'];
    for (let i = 0; i < 14; i++) { const a = i * 0.45 + 0.2, q = 18 + (i % 3) * 4.5; c.save(); c.translate(Math.cos(a) * q, Math.sin(a) * q); c.rotate(a * 2.3); c.fillStyle = sp[i % 5]; rr(c, -4, -1.6, 8, 3.2, 1.6); c.fill(); c.restore(); }
    c.save(); c.globalCompositeOperation = 'destination-out'; dot(c, 0, 0, 11, '#000'); c.restore();
    c.beginPath(); c.arc(0, 0, 11, 0, 7); c.lineWidth = 3.4; c.strokeStyle = OL; c.stroke();
    oval(c, -18, -20, 8, 4, 'rgba(255,255,255,.6)', -0.7);
  } },
  plant: { n: 'Vasinho', s: 84, d(c) {
    const leaf = (a, len, col) => { c.save(); c.translate(0, -4); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(13, -len * 0.55, 0, -len); c.quadraticCurveTo(-13, -len * 0.55, 0, 0); fs(c, col, [-13, -len, 26, len], 2.8); line(c, [0, -3, 0, -len + 8], 'rgba(255,255,255,.45)', 2); c.restore(); };
    leaf(-1.1, 34, '#4cb86b'); leaf(1.1, 34, '#4cb86b'); leaf(-0.5, 42, '#5cc97b'); leaf(0.5, 42, '#5cc97b'); leaf(0, 48, '#6fd68b');
    poly(c, [-26, -2, 26, -2, 20, 42, -20, 42], '#e07a4f'); box(c, -30, -8, 60, 14, 5, '#f0946a');
    dot(c, -8, 22, 3, 'rgba(255,255,255,.5)'); dot(c, 6, 28, 2.4, 'rgba(255,255,255,.5)');
  } },
  candle: { n: 'Vela', s: 74, d(c) {
    const g = c.createRadialGradient(0, -34, 2, 0, -34, 26); g.addColorStop(0, 'rgba(255,220,120,.6)'); g.addColorStop(1, 'rgba(255,220,120,0)'); c.fillStyle = g; c.fillRect(-30, -60, 60, 56);
    ell(c, 0, 38, 33, 9, '#e8b64a');
    box(c, -16, -18, 32, 56, 6, '#fff3c4');
    c.beginPath(); c.moveTo(-16, -12); c.quadraticCurveTo(-12, 4, -8, -8); c.quadraticCurveTo(-4, 10, 2, -10); c.lineTo(2, -18); c.lineTo(-16, -18); c.closePath(); c.fillStyle = '#ffffff'; c.fill();
    line(c, [0, -18, 0, -26], OL, 2.6);
    c.beginPath(); c.moveTo(0, -48); c.quadraticCurveTo(12, -32, 0, -24); c.quadraticCurveTo(-12, -32, 0, -48); fs(c, '#ff9f43', [-10, -48, 20, 24], 2.4);
    c.beginPath(); c.moveTo(0, -40); c.quadraticCurveTo(6, -31, 0, -27); c.quadraticCurveTo(-6, -31, 0, -40); c.fillStyle = '#ffe066'; c.fill();
  } },
  apple: { n: 'Maçã', s: 70, d(c) {
    c.beginPath(); c.moveTo(0, -22); c.bezierCurveTo(20, -36, 44, -18, 36, 8); c.bezierCurveTo(30, 34, 12, 40, 0, 32); c.bezierCurveTo(-12, 40, -30, 34, -36, 8); c.bezierCurveTo(-44, -18, -20, -36, 0, -22); fs(c, '#ff5a5a', [-40, -34, 80, 72]);
    line(c, [0, -22, 3, -38], OL, 6); line(c, [0, -22, 3, -38], '#8a5a3b', 3);
    ell(c, 15, -34, 12, 6, '#5cc97b', 2.4, -0.4);
    oval(c, -18, -12, 6, 10, 'rgba(255,255,255,.55)', 0.4);
  } },
  popcorn: { n: 'Pipoca', s: 84, d(c) {
    blob(c, [pC(-18, -16, 11), pC(-4, -24, 12), pC(12, -20, 11), pC(22, -10, 9), pC(-24, -4, 9), pC(4, -8, 12), pC(-10, -6, 10)], '#fff3c4', [-34, -36, 68, 40], 2.8);
    for (const [x, y] of [[-14, -18], [6, -24], [16, -12]]) dot(c, x, y, 2.4, '#ffd166');
    const sh = c => { c.beginPath(); c.moveTo(-30, -4); c.lineTo(30, -4); c.lineTo(22, 44); c.lineTo(-22, 44); c.closePath(); };
    sh(c); c.fillStyle = '#ffffff'; c.fill();
    clipIn(c, sh, () => { c.fillStyle = '#e8505b'; for (let x = -30; x < 30; x += 15) c.fillRect(x, -10, 8, 60); });
    outline(c, sh); box(c, -32, -8, 64, 10, 3, '#ffffff', 2.6);
  } },
};

/* ---------- cômodos e fases ---------- */
const ROOMS = {
  quarto: { n: 'Quarto', kinds: ['sock', 'shirt', 'teddy', 'book', 'sneaker', 'cap', 'ball', 'duck', 'headphones', 'controller', 'pillow', 'keys', 'car', 'phone'] },
  pente: { n: 'Penteadeira', kinds: ['tissue', 'perfume', 'polish', 'lipstick', 'toothbrush', 'comb', 'mirror', 'dryer', 'towel', 'soap', 'shampoo', 'sunglasses', 'bow', 'cream'] },
  sala: { n: 'Sala', kinds: ['mug', 'donut', 'plant', 'candle', 'phone', 'apple', 'book', 'pillow', 'controller', 'popcorn', 'sunglasses', 'keys', 'headphones', 'teddy'] },
};
const LEVELS = [
  { room: 'quarto', name: 'Quarto do Bento', k: 7, dbl: 0, piles: 3, time: 150 },
  { room: 'pente', name: 'Penteadeira da Lia', k: 9, dbl: 0, piles: 4, time: 180 },
  { room: 'sala', name: 'Sala depois do filme', k: 10, dbl: 2, piles: 4, time: 220 },
  { room: 'quarto', name: 'Furacão no quarto', k: 12, dbl: 3, piles: 5, time: 260 },
  { room: 'pente', name: 'Depois da festa', k: 13, dbl: 5, piles: 5, time: 300 },
  { room: 'sala', name: 'O caos final', k: 14, dbl: 7, piles: 6, time: 340 },
];
const lvCount = L => (L.k + L.dbl) * NEED;
const mmss = t => { t = Math.max(0, Math.ceil(t)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
function rng(seed) { let a = seed >>> 0; return () => { a += 0x6D2B79F5; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function genLevel(n, seed) {
  const R = rng(seed), L = LEVELS[n], kinds = ROOMS[L.room].kinds.slice();
  for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
  kinds.length = L.k;
  const list = []; kinds.forEach((k, i) => { for (let j = 0; j < (i < L.dbl ? 2 : 1) * NEED; j++) list.push(k); });
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  const m = Math.max(4, Math.round(list.length * 0.66)), cols = Math.max(2, Math.round(Math.sqrt(m * (FX1 - FX0) / (FY1 - FY0)))), rows = Math.max(2, Math.ceil(m / cols));
  const cw = (FX1 - FX0) / cols, ch = (FY1 - FY0) / rows, cells = [];
  for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) cells.push([FX0 + (q + 0.5) * cw, FY0 + (r + 0.5) * ch]);
  for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
  const items = [];
  list.forEach((kind, id) => {
    let x, y;
    if (id < cells.length) { x = cells[id][0] + (R() - 0.5) * cw * 0.7; y = cells[id][1] + (R() - 0.5) * ch * 0.7; }
    else { const o = items[Math.floor(R() * items.length)], a = R() * 6.283, d = 26 + R() * 46; x = o.x + Math.cos(a) * d; y = o.y + Math.sin(a) * d * 0.85; }
    items.push({ id, kind, x: clamp(x, FX0, FX1), y: clamp(y, FY0, FY1), z: id, rot: (R() - 0.5) * 1.1, sc: (0.92 + R() * 0.16) * BIG, st: 0, bl: false });
  });
  return { kinds, items };
}
const rad = it => KINDS[it.kind].s * it.sc * 0.42;

/* ---------- cenário ---------- */
function floorWood(c, e, base, dark) {
  c.fillStyle = base; c.fillRect(e.x0, 205, e.x1 - e.x0, e.y1 - 205);
  for (let r = 0, y = 210; y < e.y1; r++, y += 46) {
    if (r % 2) { c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(e.x0, y, e.x1 - e.x0, 46); }
    line(c, [e.x0, y, e.x1, y], dark, 2.4);
    for (let x = -400 + (r * 137) % 220; x < e.x1; x += 220) if (x > e.x0) line(c, [x, y, x, y + 46], dark, 2.2);
  }
}
function floorTiles(c, e, a, b) {
  for (let y = 205, r = 0; y < e.y1; y += 70, r++) for (let x = -700, k = 0; x < e.x1; x += 70, k++) { if (x + 70 < e.x0) continue; c.fillStyle = (r + k) % 2 ? a : b; c.fillRect(x, y, 70, 70); }
  for (let y = 205; y < e.y1; y += 70) line(c, [e.x0, y, e.x1, y], 'rgba(80,60,110,.18)', 2);
  for (let x = -700; x < e.x1; x += 70) if (x > e.x0) line(c, [x, 205, x, e.y1], 'rgba(80,60,110,.18)', 2);
}
function wallBase(c, e, col) { c.fillStyle = col; c.fillRect(e.x0, -20, e.x1 - e.x0, 230); }
function skirting(c, e) {
  const g = c.createLinearGradient(0, 205, 0, 260); g.addColorStop(0, 'rgba(40,20,40,.28)'); g.addColorStop(1, 'rgba(40,20,40,0)'); c.fillStyle = g; c.fillRect(e.x0, 205, e.x1 - e.x0, 55);
  c.fillStyle = '#fffaf2'; c.fillRect(e.x0, 194, e.x1 - e.x0, 16); line(c, [e.x0, 194, e.x1, 194], 'rgba(59,38,50,.35)', 2); line(c, [e.x0, 210, e.x1, 210], 'rgba(59,38,50,.5)', 2.4);
}
const ROOM_PAINT = {
  quarto(c, e) {
    wallBase(c, e, '#cfe3f7');
    for (let y = 22; y < 190; y += 44) for (let x = Math.floor(e.x0 / 60) * 60 + ((y / 44) & 1) * 30; x < e.x1; x += 60) { c.save(); c.globalAlpha = 0.55; star(c, x, y, 5, '#ffffff', 0); c.restore(); }
    floorWood(c, e, '#c98f5a', 'rgba(90,45,20,.28)'); skirting(c, e);
    box(c, 520, 30, 176, 134, 10, '#ffffff'); box(c, 533, 43, 150, 108, 5, '#9fdcff', 2.4);
    oval(c, 570, 80, 22, 11, '#ffffff'); oval(c, 590, 74, 16, 11, '#ffffff'); oval(c, 650, 110, 18, 9, 'rgba(255,255,255,.9)');
    line(c, [608, 43, 608, 151], OL, 3); line(c, [533, 97, 683, 97], OL, 3);
    poly(c, [508, 20, 548, 20, 538, 120, 520, 176, 500, 176], '#ff9fb2'); poly(c, [668, 20, 708, 20, 716, 176, 696, 176, 678, 120], '#ff9fb2');
    box(c, 498, 12, 222, 12, 6, '#b07a4a', 2.6);
    box(c, 34, 52, 272, 150, 26, '#b07a4a'); box(c, 50, 66, 240, 40, 14, '#c99060', 2.2);
    box(c, 64, 118, 96, 50, 20, '#ffffff'); box(c, 176, 118, 96, 50, 20, '#ffffff');
    box(c, 22, 150, 296, 112, 18, '#5cc8ff');
    clipIn(c, pR(22, 150, 296, 112, 18), () => { for (let x = 30; x < 320; x += 34) for (let y = 160; y < 262; y += 34) dot(c, x + ((y / 34) & 1) * 17, y, 5, 'rgba(255,255,255,.45)'); });
    outline(c, pR(22, 150, 296, 112, 18)); line(c, [22, 186, 318, 186], 'rgba(59,38,50,.35)', 2.4);
    box(c, 340, 128, 96, 100, 8, '#e0a96d'); line(c, [346, 176, 430, 176], OL, 2.4); circ(c, 388, 154, 4, '#ffd166', 2); circ(c, 388, 202, 4, '#ffd166', 2);
    box(c, 376, 96, 24, 34, 6, '#ffd166'); poly(c, [362, 98, 414, 98, 404, 58, 372, 58], '#ff8fb1');
  },
  pente(c, e) {
    wallBase(c, e, '#f9dbe4');
    for (let x = Math.floor(e.x0 / 44) * 44; x < e.x1; x += 44) { c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(x, -20, 16, 230); }
    floorTiles(c, e, '#e9def5', '#d6c6ec'); skirting(c, e);
    box(c, 56, 70, 150, 8, 4, '#cfd8e3', 2.4);
    box(c, 80, 76, 96, 118, 12, '#7bd389'); clipIn(c, pR(80, 76, 96, 118, 12), () => { c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(80, 150, 96, 10); c.fillRect(80, 166, 96, 4); }); outline(c, pR(80, 76, 96, 118, 12));
    circ(c, 400, 92, 74, '#e8b64a');
    const g = c.createLinearGradient(340, 30, 460, 150); g.addColorStop(0, '#f2fcff'); g.addColorStop(1, '#9fd8f0');
    c.beginPath(); c.arc(400, 92, 60, 0, 7); c.fillStyle = g; c.fill(); c.lineWidth = 2.6; c.strokeStyle = OL; c.stroke();
    clipIn(c, pC(400, 92, 60), () => { c.save(); c.translate(400, 92); c.rotate(-0.7); c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(-80, -26, 160, 12); c.fillRect(-80, -6, 160, 5); c.restore(); });
    box(c, 250, 186, 300, 74, 10, '#ffe3d6'); line(c, [400, 190, 400, 256], OL, 2.4);
    circ(c, 380, 222, 4, '#e8b64a', 2); circ(c, 420, 222, 4, '#e8b64a', 2);
    box(c, 226, 166, 348, 26, 9, '#fff5ee');
    box(c, 612, 120, 200, 118, 44, '#ffffff'); box(c, 626, 114, 172, 22, 11, '#dff4ff', 2.4);
    for (const [x, y, r] of [[650, 110, 16], [676, 102, 20], [706, 108, 15], [736, 100, 19], [766, 110, 15]]) circ(c, x, y, r, '#ffffff', 2.4);
    box(c, 640, 232, 16, 22, 6, '#e8b64a', 2.4); box(c, 770, 232, 16, 22, 6, '#e8b64a', 2.4);
    line(c, [800, 120, 800, 80, 776, 80], OL, 8); line(c, [800, 120, 800, 80, 776, 80], '#cfd8e3', 4);
  },
  sala(c, e) {
    wallBase(c, e, '#dcebd0');
    for (let y = 30; y < 190; y += 52) line(c, [e.x0, y, e.x1, y], 'rgba(255,255,255,.35)', 3);
    floorWood(c, e, '#a8744a', 'rgba(60,30,10,.3)'); skirting(c, e);
    box(c, 70, 34, 124, 92, 6, '#fffaf2'); box(c, 80, 44, 104, 72, 3, '#9fdcff', 2.2);
    c.beginPath(); c.moveTo(80, 116); c.quadraticCurveTo(110, 70, 140, 98); c.quadraticCurveTo(160, 78, 184, 100); c.lineTo(184, 116); c.closePath(); fs(c, '#7bd389', null, 2.2); circ(c, 162, 62, 9, '#ffd166', 2);
    box(c, 612, 30, 100, 122, 6, '#fffaf2'); box(c, 622, 40, 80, 102, 3, '#ffe9f0', 2.2); heart(c, 662, 92, 36, '#ff6b81');
    box(c, 186, 66, 428, 124, 30, '#3fa597');
    box(c, 230, 88, 112, 72, 22, '#ffd166'); box(c, 458, 88, 112, 72, 22, '#ff8fb1');
    box(c, 168, 148, 464, 92, 26, '#4fb3a9'); line(c, [400, 152, 400, 236], 'rgba(59,38,50,.3)', 2.4);
    box(c, 140, 104, 72, 146, 28, '#3a998c'); box(c, 588, 104, 72, 146, 28, '#3a998c');
    line(c, [726, 230, 726, 80], OL, 7); line(c, [726, 230, 726, 80], '#e8b64a', 3.5);
    poly(c, [696, 86, 756, 86, 744, 36, 708, 36], '#fff3c4'); ell(c, 726, 236, 24, 7, '#e8b64a');
  },
};
const RUG = {
  quarto: (c) => { ell(c, 400, 560, 300, 200, '#ffd9a8', 3); ell(c, 400, 560, 270, 176, '#ffe7c4', 2.4); },
  pente: (c) => { ell(c, 400, 540, 250, 170, '#ffb6cd', 3); c.setLineDash([10, 10]); ell(c, 400, 540, 226, 150, '#ffc6d8', 2.4); c.setLineDash([]); },
  sala: (c) => { box(c, 110, 320, 580, 440, 34, '#f3c96b', 3); box(c, 138, 346, 524, 388, 24, '#f6d88e', 2.4); for (let x = 190; x < 640; x += 70) { c.save(); c.translate(x, 540); c.rotate(Math.PI / 4); c.fillStyle = 'rgba(232,80,91,.35)'; c.fillRect(-14, -14, 28, 28); c.restore(); } },
};

/* ---------- sprites (pré-desenhados) ---------- */
const SP = 220, SU = 128;
const sprites = {};
function sprite(kind) {
  if (sprites[kind]) return sprites[kind];
  const mk = () => { const cv = document.createElement('canvas'); cv.width = cv.height = SP; return cv; };
  const n = mk(), x = n.getContext('2d'), k = SP / SU;
  x.setTransform(k, 0, 0, k, SP / 2, SP / 2); x.lineJoin = 'round'; x.lineCap = 'round';
  try { KINDS[kind].d(x); } catch (e) { console.error(e); }
  const d = mk(), dx = d.getContext('2d'); dx.drawImage(n, 0, 0); dx.globalCompositeOperation = 'source-atop'; dx.fillStyle = 'rgba(38,26,58,.5)'; dx.fillRect(0, 0, SP, SP);
  const sil = mk(), sx = sil.getContext('2d'); sx.drawImage(n, 0, 0); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = 'rgba(30,16,40,.38)'; sx.fillRect(0, 0, SP, SP);
  const s = mk(), ssx = s.getContext('2d'); ssx.filter = 'blur(5px)'; ssx.drawImage(sil, 0, 0); ssx.filter = 'none';
  return (sprites[kind] = { n, d, s });
}
function drawSprite(c, kind, x, y, size, rot = 0, v = 'n', a = 1) {
  const sp = sprite(kind), q = size / 100 * SU;
  c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (a < 1) c.globalAlpha *= a;
  c.drawImage(sp[v], -q / 2, -q / 2, q, q); c.restore();
}
function thumb(kind) { try { return sprite(kind).n.toDataURL(); } catch (e) { return ''; } }

PG.register({
  id: 'tidy', cat: 'destaque', isNew: true, name: 'TIDY Room', tag: 'Arrumar a bagunça · solo ou a dois', color: '#ffc94a', solo: true, coop: true,
  desc: 'Um cômodo lotado de coisas espalhadas. As caixas pedem objetos: toque nos certos e eles voam pra caixa. O resto vai pra prateleira, e se ela lotar, já era! Sozinho ou a dois na mesma bagunça.',
  icon: '<svg viewBox="0 0 64 64"><rect x="6" y="30" width="52" height="28" rx="6" fill="#d9a066" stroke="#3b2632" stroke-width="3"/><path d="M6 30l8-12h36l8 12" fill="#e8b67c" stroke="#3b2632" stroke-width="3" stroke-linejoin="round"/><rect x="18" y="38" width="28" height="14" rx="4" fill="#fff" stroke="#3b2632" stroke-width="2.5"/><circle cx="27" cy="45" r="4" fill="#ff6b81"/><path d="M34 45h8" stroke="#3b2632" stroke-width="2.5" stroke-linecap="round"/><circle cx="22" cy="14" r="7" fill="#ffd23f" stroke="#3b2632" stroke-width="2.5"/><rect x="36" y="6" width="12" height="16" rx="3" fill="#5cc8ff" stroke="#3b2632" stroke-width="2.5" transform="rotate(14 42 14)"/></svg>',
  create(api) {
    const isHost = api.isHost, solo = api.solo, P = api.players, root = api.root, fx = PG.FX();
    const STORE = 'pg_tidy2_stars';
    let best = LEVELS.map(() => 0);
    try { const b = JSON.parse(localStorage.getItem(STORE) || 'null'); if (Array.isArray(b)) best = LEVELS.map((_, i) => clamp(+b[i] || 0, 0, 3)); } catch (e) {}
    const S = { ph: 'pick', lv: 0, seed: 1, zen: 0, t: 0, sc: 0, cap: CAP, pw: [2, 2, 1], hint: 0, kinds: [], items: [], tray: [], boxes: [], bid: 0, zt: 0, endT: 0, res: null, why: '' };
    let dirty = true, order = [], Lay = null, port = null, hover = -1, pickKey = '', rs = {}, bview = [], ghosts = [], press = {}, ripples = [], pwFlash = [0, 0, 0], tick = 0, ended = false;

    /* ---------- regras (anfitrião) ---------- */
    function startLevel(n, zen) {
      if (!LEVELS[n]) return;
      S.lv = n; S.seed = (Math.random() * 1e9) | 0; S.zen = zen ? 1 : 0;
      const g = genLevel(n, S.seed); S.kinds = g.kinds; S.items = g.items;
      S.tray = []; S.boxes = []; S.sc = 0; S.cap = CAP; S.pw = [2, 2, 1]; S.hint = 0; S.zt = S.items.length; S.endT = 0; S.res = null; S.why = '';
      S.t = LEVELS[n].time; S.ph = 'play'; calcBlocked();
      for (let i = 0; i < 3; i++) S.boxes.push(newBox());
      api.fx('start', n);
    }
    function avail(k) {
      let n = 0; for (const it of S.items) if (it.kind === k && (it.st === 0 || it.st === 1)) n++;
      for (const b of S.boxes) if (b && b.k === k) n -= NEED - b.n;
      return n;
    }
    function nextKind() {
      let bestK = '', bestV = -1;
      for (const k of S.kinds) {
        if (avail(k) < NEED) continue;
        let v = Math.random() * 3 - (S.boxes.some(b => b && b.k === k) ? 60 : 0);
        for (const it of S.items) if (it.kind === k) { if (it.st === 1) v += 10; else if (it.st === 0 && !it.bl) v += 2; }
        if (v > bestV) { bestV = v; bestK = k; }
      }
      return bestK;
    }
    function newBox() { const b = { k: nextKind(), n: 0, ids: [], id: ++S.bid, cl: 0 }; if (b.k) pull(b); return b; }
    function pull(b) {
      for (let i = 0; i < S.tray.length && b.n < NEED;) {
        const it = S.items[S.tray[i]];
        if (it.kind === b.k) { S.tray.splice(i, 1); it.st = 2; b.ids.push(it.id); b.n++; S.sc += 10; } else i++;
      }
      if (b.n >= NEED) { b.cl = CLOSE; S.sc += 30; }
    }
    function blockedNow(it) { for (const o of S.items) if (o.st === 0 && o.z > it.z && Math.hypot(o.x - it.x, o.y - it.y) < (rad(o) + rad(it)) * 0.5) return true; return false; }
    function tap(p, id) {
      const it = S.items[id];
      if (S.ph !== 'play' || !it || it.st !== 0 || blockedNow(it)) return;
      let bi = -1;
      S.boxes.forEach((b, i) => { if (b.k === it.kind && b.cl <= 0 && b.n < NEED && (bi < 0 || b.n > S.boxes[bi].n)) bi = i; });
      if (bi < 0 && S.tray.length >= S.cap) { api.fx('full', p); return; }
      api.fx('tap', [p, id]);
      if (bi >= 0) {
        const b = S.boxes[bi]; it.st = 2; b.ids.push(id); b.n++; S.sc += 10;
        if (b.n >= NEED) { b.cl = CLOSE; S.sc += 30; api.fx('box', bi); }
      } else {
        let at = S.tray.length; for (let i = S.tray.length - 1; i >= 0; i--) if (S.items[S.tray[i]].kind === it.kind) { at = i + 1; break; }
        S.tray.splice(at, 0, id); it.st = 1;
        if (S.tray.length >= S.cap - 1) api.fx('warn', S.tray.length);
      }
      calcBlocked();
    }
    function power(p, w) {
      if (S.ph !== 'play' || !(S.pw[w] > 0)) return;
      if (w === 0) { if (S.hint > 0) return; S.hint = 6; }
      else if (w === 1) {
        if (!S.tray.length) return;
        const back = S.tray.splice(Math.max(0, S.tray.length - 3));
        for (const id of back) { const it = S.items[id]; it.st = 0; it.z = ++S.zt; }
        calcBlocked();
      } else if (w === 2) { S.cap++; }
      S.pw[w]--; api.fx('pw', [p, w]);
    }
    function ship(i) {
      const b = S.boxes[i]; for (const id of b.ids) S.items[id].st = 3;
      api.fx('ship', [i, S.kinds.indexOf(b.k)]);
      S.boxes[i] = newBox();
      S.boxes.forEach((o, j) => { if (j !== i && !o.k) S.boxes[j] = newBox(); });
    }
    function over(won, why) {
      if (S.ph !== 'play') return;
      const L = LEVELS[S.lv], tot = S.items.length, done = S.items.filter(i => i.st >= 2).length;
      let stars = 0;
      if (won) {
        stars = S.zen ? 3 : S.t / L.time >= 0.45 ? 3 : S.t / L.time >= 0.2 ? 2 : 1; S.sc += S.zen ? 60 : Math.ceil(S.t) * 2;
        if (stars > best[S.lv]) { best[S.lv] = stars; try { localStorage.setItem(STORE, JSON.stringify(best)); } catch (e) {} }
      }
      S.res = { title: won ? 'Tudo arrumado!' : why === 'time' ? 'Acabou o tempo!' : 'Prateleira lotada!', sub: (won ? '★'.repeat(stars) + '☆'.repeat(3 - stars) + (S.zen ? ' · modo relax' : ' · em ' + mmss(L.time - S.t)) : Math.round(done / tot * 100) + '% arrumado') + ' · ' + L.name, big: S.sc, unit: 'pontos', record: S.sc };
      S.ph = 'end'; S.why = won ? 'win' : why; S.endT = 1.6; api.fx(won ? 'win' : 'lose', why || '');
    }
    function hostStep(dt) {
      if (S.ph === 'play') {
        if (!S.zen) { S.t -= dt; if (S.t <= 0) { S.t = 0; over(false, 'time'); return; } }
        if (S.hint > 0) S.hint = Math.max(0, S.hint - dt);
        for (let i = 0; i < S.boxes.length; i++) { const b = S.boxes[i]; if (b.cl > 0) { b.cl -= dt; if (b.cl <= 0) { b.cl = 0; ship(i); } } }
        if (S.items.every(i => i.st === 3)) over(true);
        else if (S.tray.length >= S.cap && !S.boxes.some(b => b.cl > 0)) over(false, 'full');
      } else if (S.ph === 'end' && !ended) {
        S.endT -= dt; if (S.endT <= 0) { ended = true; api.end(S.res); }
      }
    }
    function calcBlocked() {
      order = S.items.filter(i => i.st === 0).sort((a, b) => a.z - b.z);
      for (let a = 0; a < order.length; a++) {
        const it = order[a], ra = rad(it); it.bl = false;
        for (let b = a + 1; b < order.length; b++) { const o = order[b]; if (Math.hypot(o.x - it.x, o.y - it.y) < (ra + rad(o)) * 0.5) { it.bl = true; break; } }
      }
      dirty = false;
    }

    /* ---------- layout (retrato ou paisagem) ---------- */
    function layout() {
      const p = typeof innerWidth !== 'undefined' && innerHeight > innerWidth * 1.05;
      const key = p ? 'p' + Math.round(clamp(720 * innerHeight / innerWidth, 1180, 1420) / 20) * 20 : 'l';
      if (key === port && Lay) return; port = key;
      if (p) {
        const W = 720, H = +key.slice(1); api.setWorld(W, H);
        const scene = { x: 0, y: 372, w: W, h: H - 372 }; scene.s = Math.min(W / SW, scene.h / SH); scene.ox = (W - SW * scene.s) / 2; scene.oy = scene.y;
        Lay = { W, H, port: true, head: { y: 14, h: 48, lv: [16, 300], tm: [326, 128], sc: [466, 238] }, boxes: [0, 1, 2].map(i => ({ x: 24 + i * 230, y: 78, w: 212, h: 168 })), tray: { x: 16, y: 258, w: 688, h: 104 }, scene, pw: [0, 1, 2].map(i => ({ x: 382 + i * 112, y: H - 94, w: 100, h: 90, c: true })), panel: { x: 0, y: 0, w: W, h: 372 } };
      } else {
        const W = 1280, H = 720; api.setWorld(W, H);
        const scene = { x: 480, y: 0, w: W - 480, h: H }; scene.s = Math.min(scene.w / SW, H / SH); scene.ox = scene.x + (scene.w - SW * scene.s) / 2; scene.oy = 0;
        Lay = { W, H, port: false, head: { y: 14, h: 46, lv: [16, 210], tm: [234, 104], sc: [346, 118] }, boxes: [0, 1, 2].map(i => ({ x: 16 + i * 152, y: 74, w: 144, h: 156 })), tray: { x: 16, y: 244, w: 448, h: 90 }, scene, pw: [0, 1, 2].map(i => ({ x: 16 + i * 152, y: 352, w: 144, h: 62 })), panel: { x: 0, y: 0, w: 480, h: H } };
      }
    }
    const slots = () => { const T = Lay.tray, n = S.cap, pad = 10, w = (T.w - pad * 2 - (n - 1) * 6) / n; return Array.from({ length: n }, (_, i) => ({ x: T.x + pad + i * (w + 6), y: T.y + 12, w, h: T.h - 24 })); };
    function boxAt(i) {
      const b = Lay.boxes[i], v = bview[i];
      const t = v ? Math.min(1, v.t / 0.45) : 1, e = 1 - Math.pow(1 - t, 3);
      return { x: b.x, y: b.y - (1 - e) * 60, w: b.w, h: b.h, a: e };
    }
    function target(it) {
      const T = Lay.scene;
      if (it.st === 0) return { x: T.ox + it.x * T.s, y: T.oy + it.y * T.s, s: KINDS[it.kind].s * it.sc * T.s, r: it.rot, k: '0' };
      if (it.st === 1) { const i = S.tray.indexOf(it.id), sl = slots()[i]; if (!sl) return null; return { x: sl.x + sl.w / 2, y: sl.y + sl.h / 2, s: Math.min(sl.w, sl.h) * 0.95, r: 0, k: '1:' + i }; }
      if (it.st === 2) {
        for (let b = 0; b < S.boxes.length; b++) {
          const k = S.boxes[b].ids.indexOf(it.id); if (k < 0) continue;
          const B = boxAt(b);
          return { x: B.x + B.w * (0.27 + 0.23 * k), y: B.y + B.h * 0.3 - (k === 1 ? 6 : 0), s: B.w * 0.38, r: (k - 1) * 0.35, k: '2:' + S.boxes[b].id + ':' + k };
        }
      }
      return null;
    }

    /* ---------- desenho ---------- */
    function itemPos(it) {
      const t = target(it); if (!t) { delete rs[it.id]; return null; }
      let r = rs[it.id];
      if (!r) r = rs[it.id] = { k: t.k, t: 1, fx: t.x, fy: t.y, fs: t.s, fr: t.r, lx: t.x, ly: t.y, ls: t.s, lr: t.r };
      if (r.k !== t.k) { r.k = t.k; r.t = 0; r.fx = r.lx; r.fy = r.ly; r.fs = r.ls; r.fr = r.lr; }
      const e = r.t >= 1 ? 1 : 1 - Math.pow(1 - r.t, 3), lift = r.t < 1 ? Math.sin(r.t * Math.PI) * 70 : 0;
      r.lx = r.fx + (t.x - r.fx) * e; r.ly = r.fy + (t.y - r.fy) * e - lift; r.ls = r.fs + (t.s - r.fs) * e; r.lr = r.fr + (t.r - r.fr) * e;
      return { x: r.lx, y: r.ly, s: r.ls, r: r.lr, fly: r.t < 1 };
    }
    function pill(c, x, y, w, h, col = 'rgba(6,20,48,.82)') { c.fillStyle = col; rr(c, x, y, w, h, h / 2); c.fill(); c.lineWidth = 2.5; c.strokeStyle = 'rgba(255,255,255,.16)'; c.stroke(); }
    function text(c, s, x, y, size, col = '#fff', al = 'center', w = 700) { c.font = F(w, size); c.textAlign = al; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y); }
    function drawPanel(c) {
      const p = Lay.panel, g = c.createLinearGradient(0, p.y, 0, p.y + p.h); g.addColorStop(0, '#0d2a5e'); g.addColorStop(1, '#0a1f47');
      c.fillStyle = g; c.fillRect(p.x, p.y, p.w, p.h);
      c.fillStyle = 'rgba(255,255,255,.05)'; for (let y = p.y + 20; y < p.y + p.h; y += 34) for (let x = p.x + ((y / 34) & 1) * 17 + 10; x < p.x + p.w; x += 34) { c.beginPath(); c.arc(x, y, 2.4, 0, 7); c.fill(); }
      c.fillStyle = 'rgba(0,0,0,.25)'; if (Lay.port) c.fillRect(0, p.h - 4, p.w, 4); else c.fillRect(p.w - 4, 0, 4, p.h);
    }
    function drawHead(c) {
      const H = Lay.head, L = LEVELS[S.lv];
      const done = S.items.length ? S.items.filter(i => i.st >= 2).length / S.items.length : 0;
      pill(c, H.lv[0], H.y, H.lv[1], H.h);
      text(c, 'Fase ' + (S.lv + 1) + ' · ' + ROOMS[L.room].n, H.lv[0] + 18, H.y + H.h * 0.38, Lay.port ? 20 : 17, '#fff', 'left');
      c.fillStyle = 'rgba(255,255,255,.15)'; rr(c, H.lv[0] + 18, H.y + H.h - 15, H.lv[1] - 36, 7, 3.5); c.fill();
      c.fillStyle = '#7bd389'; rr(c, H.lv[0] + 18, H.y + H.h - 15, Math.max(7, (H.lv[1] - 36) * done), 7, 3.5); c.fill();
      const low = !S.zen && S.t < 20 && S.ph === 'play';
      pill(c, H.tm[0], H.y, H.tm[1], H.h, low ? 'rgba(200,40,60,.9)' : undefined);
      text(c, S.zen ? '∞' : mmss(S.t), H.tm[0] + H.tm[1] / 2, H.y + H.h / 2 + 1, low ? 24 + Math.abs(Math.sin(tick * 6)) * 3 : 24, low ? '#fff' : '#ffe9a8');
      pill(c, H.sc[0], H.y, H.sc[1], H.h);
      star(c, H.sc[0] + 26, H.y + H.h / 2, 11, '#ffc94a', 2);
      text(c, String(S.sc), H.sc[0] + 46, H.y + H.h / 2 + 1, 22, '#fff', 'left');
    }
    function label(c, k, x, y, w, h, txt) {
      box(c, x, y, w, h, 10, '#fffdf6', 2.6);
      drawSprite(c, k, x + h * 0.56, y + h / 2, h * 0.95);
      if (txt) text(c, txt, x + w - w * 0.27, y + h / 2 + 1, Lay.port ? 30 : 24, '#3b2632');
    }
    function drawBox(c, i) {
      const b = S.boxes[i]; if (!b) return;
      const B = boxAt(i), x = B.x, y = B.y, w = B.w, h = B.h, top = y + h * 0.34;
      c.save(); c.globalAlpha = B.a;
      if (!b.k) {
        c.setLineDash([8, 8]); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.25)'; rr(c, x + 4, y + h * 0.2, w - 8, h * 0.78, 16); c.stroke(); c.setLineDash([]);
        text(c, '✓', x + w / 2, y + h * 0.6, 40, 'rgba(255,255,255,.3)'); c.restore(); return;
      }
      if (S.hint > 0 && b.cl <= 0) { c.fillStyle = 'rgba(255,214,90,' + (0.25 + Math.abs(Math.sin(tick * 5)) * 0.3) + ')'; rr(c, x - 8, y - 4, w + 16, h + 12, 22); c.fill(); }
      const clK = b.cl > 0 ? 1 - b.cl / CLOSE : 0;
      if (clK < 0.6) {
        const o = 1 - clK / 0.6;
        poly(c, [x + 2, top, x + w * 0.5, top, x + w * 0.44, top - h * 0.26 * o, x - w * 0.08 * o, top - h * 0.2 * o], '#c58a52', 3);
        poly(c, [x + w - 2, top, x + w * 0.5, top, x + w * 0.56, top - h * 0.26 * o, x + w + w * 0.08 * o, top - h * 0.2 * o], '#c58a52', 3);
      }
      box(c, x + 6, top - h * 0.06, w - 12, h * 0.14, 6, '#7a4b25', 3);
      for (const id of b.ids) { const it = S.items[id], q = itemPos(it); if (q && !q.fly) drawSprite(c, it.kind, q.x, q.y, q.s, q.r); }
      box(c, x, top, w, h - (top - y), 14, '#dba46a', 3.4);
      c.fillStyle = 'rgba(255,255,255,.14)'; rr(c, x + 6, top + 6, w - 12, 8, 4); c.fill();
      const lw = w * 0.74, lh = h * 0.36;
      label(c, b.k, x + (w - lw) / 2, top + h * 0.1, lw, lh, b.n + '/' + NEED);
      text(c, KINDS[b.k].n, x + w / 2, y + h - h * 0.1, Lay.port ? 17 : 14, '#fff8e8');
      if (clK > 0) {
        const ly2 = top - h * 0.08 - (1 - clK) * h * 0.5;
        c.globalAlpha = B.a * Math.min(1, clK * 2);
        box(c, x - 4, ly2, w + 8, h * 0.16, 8, '#e2ac70', 3.4);
        c.fillStyle = 'rgba(255,240,200,.85)'; c.fillRect(x + w / 2 - 12, ly2, 24, h * 0.16);
        if (clK > 0.7) { c.globalAlpha = B.a; circ(c, x + w - 18, top + 14, 15, '#7bd389', 2.6); line(c, [x + w - 25, top + 14, x + w - 19, top + 20, x + w - 10, top + 8], '#fff', 3.4); }
      }
      c.restore();
    }
    function drawGhosts(c) {
      for (const g of ghosts) {
        const B = Lay.boxes[g.i], t = g.t / 0.55, e = t * t; if (!B) continue;
        c.save(); c.globalAlpha = Math.max(0, 1 - t); c.translate(B.x + B.w / 2, B.y + B.h / 2 - e * 120); c.rotate(e * 0.3); c.translate(-B.w / 2, -B.h / 2);
        const top = B.h * 0.34; box(c, 0, top, B.w, B.h - top, 14, '#dba46a', 3.4); box(c, -4, top - B.h * 0.08, B.w + 8, B.h * 0.16, 8, '#e2ac70', 3.4);
        c.fillStyle = 'rgba(255,240,200,.85)'; c.fillRect(B.w / 2 - 12, top - B.h * 0.08, 24, B.h * 0.16);
        if (g.k) label(c, g.k, B.w * 0.13, top + B.h * 0.1, B.w * 0.74, B.h * 0.36, '✓');
        c.restore();
      }
    }
    function drawTray(c) {
      const T = Lay.tray, full = S.tray.length, danger = full >= S.cap - 2;
      box(c, T.x, T.y, T.w, T.h, 20, '#b7794a', 3.4);
      c.fillStyle = 'rgba(255,255,255,.12)'; rr(c, T.x + 8, T.y + 5, T.w - 16, 6, 3); c.fill();
      slots().forEach((s, i) => {
        const warn = danger && i >= full;
        c.fillStyle = warn ? 'rgb(255,' + ((160 + Math.sin(tick * 8) * 40) | 0) + ',160)' : '#f4e4cc'; rr(c, s.x, s.y, s.w, s.h, 12); c.fill();
        c.lineWidth = 2.4; c.strokeStyle = 'rgba(59,38,50,.55)'; c.stroke();
        c.fillStyle = 'rgba(80,40,20,.12)'; rr(c, s.x, s.y, s.w, 7, 6); c.fill();
      });
      if (S.ph === 'play' && full >= S.cap - 1) text(c, full >= S.cap ? 'Prateleira cheia!' : 'Só falta 1 espaço!', T.x + T.w / 2, T.y + T.h + 1, 14, '#ffb0b0');
    }
    const PWN = ['Lupa', 'Devolver', '+1 espaço'];
    function pwIcon(c, w, x, y, s) {
      c.save(); c.translate(x, y); c.scale(s / 40, s / 40);
      if (w === 0) { c.beginPath(); c.arc(-4, -4, 12, 0, 7); c.lineWidth = 6; c.strokeStyle = OL; c.stroke(); c.fillStyle = '#bfefff'; c.fill(); line(c, [5, 5, 16, 16], OL, 8); line(c, [5, 5, 16, 16], '#ffc94a', 4); }
      else if (w === 1) { c.beginPath(); c.arc(0, 2, 12, -2.8, 1.6); c.lineWidth = 8; c.strokeStyle = OL; c.stroke(); c.lineWidth = 4; c.strokeStyle = '#5cc8ff'; c.stroke(); poly(c, [-20, -6, -6, -12, -10, 2], '#5cc8ff', 2.6); }
      else { box(c, -14, -14, 28, 28, 7, '#7bd389', 3); line(c, [-7, 0, 7, 0], '#fff', 4); line(c, [0, -7, 0, 7], '#fff', 4); }
      c.restore();
    }
    function drawPw(c) {
      Lay.pw.forEach((b, w) => {
        const n = S.pw[w], on = n > 0 && S.ph === 'play', fl = pwFlash[w];
        c.save(); c.globalAlpha = on ? 1 : 0.45;
        if (b.c) {
          const cx = b.x + b.w / 2, cy = b.y + 34, r = 33 + fl * 6;
          c.beginPath(); c.arc(cx, cy + 4, r, 0, 7); c.fillStyle = 'rgba(0,0,0,.3)'; c.fill();
          circ(c, cx, cy, r, '#fffdf6', 3.4); pwIcon(c, w, cx, cy, 38);
          c.font = F(700, 14); c.lineWidth = 4; c.strokeStyle = 'rgba(8,14,30,.85)'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText(PWN[w], cx, b.y + 82); c.fillStyle = '#fff'; c.fillText(PWN[w], cx, b.y + 82);
          circ(c, cx + 24, cy - 24, 12, n ? '#ff6b81' : '#888888', 2.4); text(c, String(n), cx + 24, cy - 23, 14, '#fff');
        } else {
          box(c, b.x, b.y - fl * 3, b.w, b.h, 18, '#fffdf6', 3.4); pwIcon(c, w, b.x + 30, b.y + b.h / 2 - fl * 3, 34);
          text(c, PWN[w], b.x + 54, b.y + b.h / 2 - fl * 3, 15, '#3b2632', 'left');
          circ(c, b.x + b.w - 8, b.y + 6, 12, n ? '#ff6b81' : '#888888', 2.4); text(c, String(n), b.x + b.w - 8, b.y + 7, 14, '#fff');
        }
        c.restore();
      });
    }
    function drawHelp(c) {
      if (Lay.port) return;
      const x = 30, y = 446;
      c.fillStyle = 'rgba(255,255,255,.07)'; rr(c, 16, y - 12, 448, 236, 18); c.fill();
      text(c, 'Como jogar', x, y + 12, 18, '#ffc94a', 'left');
      ['Toque nas coisas que as caixas pedem:', 'elas voam direto pra caixa.', 'Qualquer outra vai pra prateleira.', 'Prateleira lotada = fim de jogo!', 'Objetos escuros estão por baixo:', 'tire o que está em cima primeiro.'].forEach((l, i) => text(c, l, x, y + 42 + i * 25, 15, '#cfe0ff', 'left', 600));
      if (!solo) { dot(c, x + 6, y + 200, 6, P[0].col); dot(c, x + 22, y + 200, 6, P[1].col); text(c, 'Os dois arrumam a mesma bagunça', x + 36, y + 201, 14, '#ffe9a8', 'left', 600); }
    }
    function drawScene(c) {
      const T = Lay.scene, room = LEVELS[S.lv].room;
      c.save(); c.beginPath(); c.rect(T.x, T.y, T.w, T.h); c.clip();
      c.translate(T.ox, T.oy); c.scale(T.s, T.s);
      const e = { x0: (T.x - T.ox) / T.s - 2, x1: (T.x + T.w - T.ox) / T.s + 2, y1: (T.y + T.h - T.oy) / T.s + 2 };
      ROOM_PAINT[room](c, e); RUG[room](c);
      const vg = c.createRadialGradient(400, 520, 200, 400, 520, 720); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(20,10,40,.3)'); c.fillStyle = vg; c.fillRect(e.x0, 205, e.x1 - e.x0, e.y1 - 205);
      const hintK = S.hint > 0 ? new Set(S.boxes.filter(b => b.k && b.cl <= 0).map(b => b.k)) : null;
      for (const it of order) {
        if (it.st !== 0) continue;
        const q = itemPos(it); if (!q || q.fly) continue;
        const sz = KINDS[it.kind].s * it.sc, pr = press[it.id] || 0, wig = pr < 0 ? Math.sin(-pr * 40) * 0.12 * (-pr / 0.3) : 0;
        const k = (it.id === hover && !it.bl ? 1.07 : 1) * (pr > 0 ? 1 - Math.sin(pr / 0.18 * Math.PI) * 0.12 : 1);
        drawSprite(c, it.kind, it.x + 3, it.y + 7, sz * k, it.rot, 's');
        if (hintK && !it.bl && hintK.has(it.kind)) { const a = 0.45 + Math.abs(Math.sin(tick * 5)) * 0.4; c.fillStyle = 'rgba(255,220,90,' + a + ')'; c.beginPath(); c.arc(it.x, it.y, rad(it) * 1.35, 0, 7); c.fill(); }
        drawSprite(c, it.kind, it.x, it.y, sz * k, it.rot + wig, it.bl ? 'd' : 'n');
      }
      for (const r of ripples) { const t = r.t / 0.5; c.globalAlpha = Math.max(0, 1 - t); c.lineWidth = 6 * (1 - t) + 1; c.strokeStyle = r.col; c.beginPath(); c.arc(r.x, r.y, 20 + t * 50, 0, 7); c.stroke(); }
      c.globalAlpha = 1; c.restore();
    }
    function render(c) {
      layout(); if (dirty) calcBlocked();
      c.lineJoin = 'round'; c.lineCap = 'round';
      c.fillStyle = '#0a1f47'; c.fillRect(0, 0, Lay.W, Lay.H);
      if (!S.items.length) { drawPanel(c); return; }
      drawScene(c);
      drawPanel(c); drawHead(c);
      for (let i = 0; i < S.boxes.length; i++) drawBox(c, i);
      drawGhosts(c); drawTray(c); drawPw(c); drawHelp(c);
      const fly = [];
      for (const it of S.items) {
        if (it.st === 0) { const r = rs[it.id]; if (r && r.t < 1) { const q = itemPos(it); if (q && q.fly) fly.push([it, q]); } continue; }
        const q = itemPos(it); if (!q) continue;
        if (q.fly) fly.push([it, q]); else if (it.st === 1) drawSprite(c, it.kind, q.x, q.y, q.s, q.r);
      }
      for (const [it, q] of fly) { drawSprite(c, it.kind, q.x + 4, q.y + 10, q.s * 1.1, q.r, 's'); drawSprite(c, it.kind, q.x, q.y, q.s * 1.1, q.r); }
      fx.draw(c);
      fx.drawBanner(c, Lay.port ? Lay.W : Lay.W + 480, Lay.H, Lay.port ? 720 : 330);
    }

    /* ---------- animação local ---------- */
    function anim(dt) {
      tick += dt; layout();
      for (const id in rs) if (rs[id].t < 1) rs[id].t = Math.min(1, rs[id].t + dt / FLY);
      S.boxes.forEach((b, i) => {
        const v = bview[i];
        if (!v || v.id !== b.id) { if (v && v.k) ghosts.push({ i, k: v.k, t: 0 }); bview[i] = { id: b.id, k: b.k, t: 0 }; }
        else { v.t += dt; v.k = b.k; }
      });
      for (const g of ghosts) g.t += dt; ghosts = ghosts.filter(g => g.t < 0.55);
      for (const id in press) { const p = press[id], q = p > 0 ? p - dt : p + dt; if (Math.abs(q) < 0.01 || (p > 0) !== (q > 0)) delete press[id]; else press[id] = q; }
      for (const r of ripples) r.t += dt; ripples = ripples.filter(r => r.t < 0.5);
      for (let w = 0; w < 3; w++) pwFlash[w] = Math.max(0, pwFlash[w] - dt * 3);
      fx.update(dt); syncPick();
    }

    /* ---------- tela de escolha de fase ---------- */
    function syncPick() {
      let el = root.querySelector('.tr-pick');
      if (S.ph !== 'pick') { if (el) el.remove(); pickKey = ''; return; }
      const key = best.join(',');
      if (el && key === pickKey) return;
      if (el) el.remove(); pickKey = key;
      el = document.createElement('div'); el.className = 'tr-pick';
      el.innerHTML = '<div class="tr-pcard pe"><h2>TIDY <span>Room</span></h2><p>Toque nas coisas que as caixas pedem. O resto vai pra prateleira, e se ela lotar, já era!' + (solo ? '' : ' Vocês dois arrumam a mesma bagunça, juntos.') + '</p><label class="tr-zen"><input type="checkbox"> Modo relax (sem relógio)</label><div class="tr-lvls"></div></div>';
      const zen = el.querySelector('input'), lv = el.querySelector('.tr-lvls');
      LEVELS.forEach((L, n) => {
        const b = document.createElement('button'); b.className = 'tr-l';
        const th = ROOMS[L.room].kinds.slice(n < 3 ? 0 : 4, n < 3 ? 4 : 8).map(k => '<img alt="" src="' + thumb(k) + '">').join('');
        b.innerHTML = '<span class="tr-th">' + th + '</span><b>' + (n + 1) + '. ' + L.name + '</b><span>' + ROOMS[L.room].n + ' · ' + lvCount(L) + ' objetos · ' + mmss(L.time) + '</span><i>' + '★'.repeat(best[n]) + '☆'.repeat(3 - best[n]) + '</i>';
        b.onclick = () => { api.sfx.click(); api.act('lv', [n, zen.checked ? 1 : 0]); };
        lv.append(b);
      });
      root.append(el);
    }

    /* ---------- entrada ---------- */
    function sceneHit(w) {
      const T = Lay.scene; if (w.x < T.x || w.y < T.y || w.x > T.x + T.w || w.y > T.y + T.h) return null;
      const x = (w.x - T.ox) / T.s, y = (w.y - T.oy) / T.s;
      for (let i = order.length - 1; i >= 0; i--) { const it = order[i]; if (it.st === 0 && Math.hypot(it.x - x, it.y - y) < rad(it) * 1.08) return it; }
      return null;
    }
    const pwHit = w => Lay.pw.findIndex(b => w.x >= b.x && w.x <= b.x + b.w && w.y >= b.y && w.y <= b.y + b.h);

    layout();

    return {
      update(dt) { if (isHost) hostStep(dt); anim(dt); },
      idle(dt) { anim(dt); },
      render,
      snap() {
        const zz = []; for (const it of S.items) if (it.z !== it.id) zz.push(it.id, it.z);
        return { ph: S.ph, lv: S.lv, sd: S.seed, zn: S.zen, t: Math.round(S.t * 10) / 10, sc: S.sc, cap: S.cap, pw: S.pw, hn: Math.round(S.hint * 10) / 10, st: S.items.map(i => i.st).join(''), tr: S.tray, bx: S.boxes.map(b => [S.kinds.indexOf(b.k), b.n, b.id, Math.round(b.cl * 100) / 100, b.ids]), zz, why: S.why, bs: best };
      },
      apply(s) {
        if (!s || typeof s.ph !== 'string') return;
        if (Array.isArray(s.bs)) best = LEVELS.map((_, i) => clamp(+s.bs[i] || 0, 0, 3));
        if (s.ph !== 'pick' && LEVELS[s.lv] && (s.sd !== S.seed || s.lv !== S.lv || !S.items.length)) {
          S.lv = s.lv; S.seed = s.sd; const g = genLevel(s.lv, s.sd); S.kinds = g.kinds; S.items = g.items; rs = {}; bview = []; ghosts = []; dirty = true;
        }
        S.ph = s.ph; S.zen = s.zn; S.t = +s.t || 0; S.sc = s.sc | 0; S.cap = s.cap || CAP; S.pw = Array.isArray(s.pw) ? s.pw : S.pw; S.hint = +s.hn || 0; S.why = s.why || '';
        if (typeof s.st === 'string' && s.st.length === S.items.length) {
          const zz = {}; if (Array.isArray(s.zz)) for (let i = 0; i + 1 < s.zz.length; i += 2) zz[s.zz[i]] = s.zz[i + 1];
          S.items.forEach((it, i) => { const v = +s.st[i], z = zz[i] != null ? zz[i] : i; if (it.st !== v || it.z !== z) { it.st = v; it.z = z; dirty = true; } });
        }
        S.tray = Array.isArray(s.tr) ? s.tr.filter(id => S.items[id]) : [];
        S.boxes = Array.isArray(s.bx) ? s.bx.map(b => ({ k: S.kinds[b[0]] || '', n: b[1] | 0, id: b[2], cl: +b[3] || 0, ids: Array.isArray(b[4]) ? b[4] : [] })) : [];
        if (dirty) calcBlocked();
      },
      onAction(p, t, d) {
        if (t === 'lv' && S.ph === 'pick' && Array.isArray(d)) startLevel(d[0] | 0, d[1]);
        else if (t === 'tap') tap(p, d | 0);
        else if (t === 'pw') power(p, d | 0);
      },
      onFx(t, d) {
        if (!Lay) return;
        const T = Lay.scene;
        if (t === 'tap') {
          const [p, id] = d, it = S.items[id]; if (!it) return;
          ripples.push({ x: it.x, y: it.y, t: 0, col: P[p] ? P[p].col : '#fff' });
          api.tone(520 + Math.random() * 120, 0.07, 'triangle', 0.12, 880);
        } else if (t === 'box') {
          const B = Lay.boxes[d]; if (!B) return; api.sfx.coin();
          fx.burst(B.x + B.w / 2, B.y + B.h * 0.4, ['#ffc94a', '#7bd389', '#5cc8ff', '#ff6b81', '#fff'], 22, { max: 320 });
          fx.text(B.x + B.w / 2, B.y + B.h * 0.25, '+30', '#ffe066', 26);
        } else if (t === 'ship') api.tone(380, 0.18, 'sine', 0.1, 760);
        else if (t === 'warn') api.tone(d >= S.cap ? 220 : 300, 0.16, 'square', 0.06, 200);
        else if (t === 'full') api.sfx.buzz();
        else if (t === 'pw') { const w = d[1]; pwFlash[w] = 1; if (w === 0) api.sfx.ding(); else if (w === 1) api.sfx.whoosh(); else api.sfx.pop(); }
        else if (t === 'start') { rs = {}; bview = []; ghosts = []; api.sfx.whoosh(); fx.banner(LEVELS[d] ? LEVELS[d].name : '', 'Toque no que as caixas pedem', 2.4); }
        else if (t === 'win') { api.sfx.win(); fx.banner('Tudo arrumado!', '', 1.6); for (let k = 0; k < 4; k++) fx.burst(T.x + T.w * (0.2 + k * 0.2), T.y + T.h * 0.4, ['#ffc94a', '#7bd389', '#5cc8ff', '#ff6b81'], 26, { max: 380 }); }
        else if (t === 'lose') { api.sfx.lose(); fx.banner(d === 'time' ? 'Acabou o tempo!' : 'Prateleira lotada!', '', 1.6); }
      },
      onPointer(type, w) {
        if (!Lay || S.ph !== 'play') { hover = -1; return; }
        if (type === 'move') { const it = sceneHit(w); hover = it ? it.id : -1; if (api.cv) api.cv.style.cursor = (it && !it.bl) || pwHit(w) >= 0 ? 'pointer' : ''; return; }
        if (type !== 'down') return;
        const pw = pwHit(w);
        if (pw >= 0) { if (S.pw[pw] > 0) api.act('pw', pw); else api.tone(200, 0.08, 'square', 0.05); return; }
        const it = sceneHit(w); if (!it) return;
        if (it.bl) { press[it.id] = -0.3; api.tone(180, 0.07, 'sine', 0.08); return; }
        press[it.id] = 0.18; api.act('tap', it.id);
      },
      stop() { const el = root.querySelector('.tr-pick'); if (el) el.remove(); if (api.cv) api.cv.style.cursor = ''; },
      get _s() { return S; },
    };
  },
});
})();
