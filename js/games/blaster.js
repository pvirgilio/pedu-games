/* Ultra Mega Power Blaster — lanchonete cooperativa numa ilha gelada.
   Peguem ingredientes, cortem, grelhem, montem os pratos e entreguem antes do cliente desistir. */
(() => {
'use strict';
const { rnd, clamp, F, rr, oval, outlined } = PG.U;
const W = 1200, H = 700, TS = 60, COLS = 14, ROWS = 8, KX = (W - COLS * TS) / 2, KY = 190, SHIFT = 180;
const LEVELS = [
  {
    name: 'Lanchonete do Porto', sub: 'Cozinha aberta: dá pra fazer tudo dos dois lados', solo: true, every: 17, life: 72, stars: [120, 260, 400],
    map: [
      '#BCAT#PSS##MH#',
      '#............#',
      'K..###..###..G',
      'K............G',
      '#..###..###..G',
      '#............#',
      '#............X',
      '####QF########',
    ],
    spawn: [[3.5, 5.5], [10.5, 5.5]],
  },
  {
    name: 'Café da Geleira', sub: 'Um balcão divide a cozinha e o chão escorrega: passem as coisas um pro outro', solo: false, every: 17, life: 80, stars: [100, 220, 340],
    map: [
      '#BC#PSS#AT#MH#',
      '#.....#......#',
      'K.II..#..II..G',
      'K.II..#..II..G',
      '#.....#......#',
      '#.....#......X',
      'X.....#......#',
      '##QF##########',
    ],
    spawn: [[3, 4.5], [10, 4.5]],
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
const NAMES = { B0: 'Pão', C0: 'Carne crua', C2: 'Carne grelhada', C3: 'Carne queimada', A0: 'Alface', A1: 'Alface picada', T0: 'Tomate', T1: 'Tomate fatiado', Q0: 'Queijo', Q1: 'Queijo fatiado', P0: 'Peixe cru', P2: 'Peixe frito', P3: 'Peixe queimado', m0: 'Caneca vazia', m1: 'Chocolate quente' };
const CUST = ['#ff9f43', '#5cc8ff', '#b48cff', '#7bd389', '#ff6b81', '#ffc94a', '#f78fb3', '#4fd1c5'];
const plateItems = code => (code.slice(1).match(/../g) || []);
const plateCode = list => 'p' + list.slice().sort().join('');
const solidCh = ch => ch !== '.' && ch !== 'I';
const holds = ch => ch === '#' || ch === 'K' || ch === 'G' || ch === 'H';
const SNOW = Array.from({ length: 70 }, () => ({ x: rnd(0, W), y: rnd(0, 100), s: rnd(1.5, 3.5), v: rnd(14, 34), w: rnd(0, 6) }));
const TREES = Array.from({ length: 16 }, (_, i) => ({ x: 40 + i * 74 + rnd(-20, 20), s: rnd(0.7, 1.15) }));

/* ======================= desenhos ======================= */
const OUT = '#26324a';
function line(c, w = 3) { c.strokeStyle = OUT; c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round'; }
function blob(c, x, y, rx, ry, fill) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); c.stroke(); }
function drawIng(c, code, x, y, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s); line(c, 2.6);
  switch (code) {
    case 'B0':
      blob(c, 0, 4, 17, 6, '#d98c3f'); c.beginPath(); c.ellipse(0, 0, 17, 12, 0, Math.PI, 0); c.closePath(); c.fillStyle = '#f0a956'; c.fill(); c.stroke();
      c.fillStyle = '#fff6d8'; for (const [dx, dy] of [[-7, -5], [0, -8], [7, -5], [-3, -3], [4, -2]]) { c.beginPath(); c.ellipse(dx, dy, 1.6, 1, 0.4, 0, 7); c.fill(); }
      break;
    case 'C0': blob(c, 0, 0, 16, 9, '#e8707a'); c.fillStyle = '#f7a8ae'; for (const [dx, dy] of [[-6, -2], [4, 2], [7, -3]]) { c.beginPath(); c.arc(dx, dy, 2, 0, 7); c.fill(); } break;
    case 'C2': blob(c, 0, 0, 16, 9, '#8a4a2c'); c.strokeStyle = '#4d2614'; c.lineWidth = 2.4; for (const o of [-6, 0, 6]) { c.beginPath(); c.moveTo(o - 4, -5); c.lineTo(o + 4, 5); c.stroke(); } break;
    case 'C3': case 'P3': blob(c, 0, 0, 16, 9, '#2b2523'); c.fillStyle = '#ff5a2e'; for (const [dx, dy] of [[-5, -1], [5, 2]]) { c.beginPath(); c.arc(dx, dy, 2, 0, 7); c.fill(); } break;
    case 'A0':
      blob(c, 0, 1, 15, 13, '#7cc35a'); c.strokeStyle = '#b8e69b'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(0, 12); c.lineTo(0, -8); c.moveTo(0, 2); c.lineTo(-8, -5); c.moveTo(0, 6); c.lineTo(8, -2); c.stroke();
      break;
    case 'A1': for (const [dx, dy, r] of [[-7, 3, 0.4], [6, 2, -0.5], [0, -3, 0.1]]) { c.save(); c.translate(dx, dy); c.rotate(r); blob(c, 0, 0, 9, 6, '#8ad464'); c.restore(); } break;
    case 'T0': blob(c, 0, 2, 14, 12, '#e94b3c'); c.fillStyle = '#5ea84a'; c.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 3 : 7; c.lineTo(Math.cos(a) * r, -9 + Math.sin(a) * r * 0.7); } c.closePath(); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(-5, -1, 3, 2, -0.5, 0, 7); c.fill(); break;
    case 'T1': for (const dx of [-6, 6]) { blob(c, dx, 0, 10, 10, '#e94b3c'); c.fillStyle = '#ff9a8a'; c.beginPath(); c.arc(dx, 0, 6, 0, 7); c.fill(); c.fillStyle = '#ffe9b0'; for (const a of [0, 2.1, 4.2]) { c.beginPath(); c.arc(dx + Math.cos(a) * 3, Math.sin(a) * 3, 1.3, 0, 7); c.fill(); } } break;
    case 'Q0': c.beginPath(); c.moveTo(-15, 8); c.lineTo(15, 8); c.lineTo(15, -2); c.lineTo(-15, -9); c.closePath(); c.fillStyle = '#ffd04a'; c.fill(); c.stroke(); c.fillStyle = '#e6a923'; for (const [dx, dy, r] of [[-6, 2, 2.5], [5, 3, 2], [9, -1, 1.6]]) { c.beginPath(); c.arc(dx, dy, r, 0, 7); c.fill(); } break;
    case 'Q1': for (const [dx, r] of [[-6, -0.2], [6, 0.2]]) { c.save(); c.translate(dx, 0); c.rotate(r); c.fillStyle = '#ffd04a'; c.beginPath(); c.rect(-9, -9, 18, 18); c.fill(); c.stroke(); c.restore(); } break;
    case 'P0':
      c.beginPath(); c.moveTo(10, 0); c.lineTo(20, -8); c.lineTo(20, 8); c.closePath(); c.fillStyle = '#6f97bd'; c.fill(); c.stroke();
      blob(c, -2, 0, 15, 8, '#8fb6dc'); c.fillStyle = OUT; c.beginPath(); c.arc(-10, -2, 1.8, 0, 7); c.fill();
      break;
    case 'P2': c.save(); c.rotate(-0.15); c.fillStyle = '#e0a24a'; c.beginPath(); c.roundRect ? c.roundRect(-17, -8, 34, 16, 8) : c.rect(-17, -8, 34, 16); c.fill(); c.stroke(); c.fillStyle = '#c47c2a'; for (const [dx, dy] of [[-9, -2], [-2, 3], [6, -3], [11, 2]]) { c.beginPath(); c.arc(dx, dy, 1.6, 0, 7); c.fill(); } c.restore(); break;
    case 'm0': case 'm1':
      c.beginPath(); c.arc(13, 0, 6, -1.3, 1.3); c.lineWidth = 4; c.strokeStyle = OUT; c.stroke(); c.lineWidth = 2.6;
      c.fillStyle = '#f4f8ff'; c.beginPath(); c.moveTo(-12, -10); c.lineTo(12, -10); c.lineTo(10, 12); c.lineTo(-10, 12); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#ff6b81'; c.fillRect(-11, 1, 22, 4);
      if (code === 'm1') { c.fillStyle = '#7a4227'; c.beginPath(); c.ellipse(0, -10, 12, 3.5, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; for (const dx of [-4, 3]) { c.beginPath(); c.roundRect ? c.roundRect(dx - 3, -14, 6, 5, 1.5) : c.rect(dx - 3, -14, 6, 5); c.fill(); c.stroke(); } }
      else { c.fillStyle = '#d8e2ee'; c.beginPath(); c.ellipse(0, -10, 12, 3.5, 0, 0, 7); c.fill(); c.stroke(); }
      break;
  }
  c.restore();
}
function drawPlate(c, code, x, y, s = 1) {
  const it = plateItems(code);
  c.save(); c.translate(x, y); c.scale(s, s); line(c, 2.6);
  blob(c, 0, 6, 24, 11, '#f4f8ff'); c.strokeStyle = '#c8d6e6'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 6, 16, 6.5, 0, 0, 7); c.stroke(); line(c, 2.6);
  const has = k => it.includes(k);
  if (has('P2')) {
    c.save(); c.translate(0, 0);
    c.beginPath(); c.ellipse(0, 2, 19, 13, 0, Math.PI, 0); c.closePath(); c.fillStyle = '#f2cf7c'; c.fill(); c.stroke();
    c.save(); c.scale(0.7, 0.6); drawIng(c, 'P2', 0, -6); c.restore();
    if (has('Q1')) { c.fillStyle = '#ffd04a'; c.beginPath(); c.moveTo(-10, -3); c.lineTo(-2, -9); c.lineTo(6, -3); c.closePath(); c.fill(); c.stroke(); }
    if (!has('B0')) { c.fillStyle = 'rgba(255,255,255,.6)'; }
    c.restore();
  } else if (has('B0')) {
    let y0 = 4;
    const layer = (fn, h) => { fn(y0); y0 -= h; };
    layer(yy => blob(c, 0, yy, 16, 5, '#d98c3f'), 6);
    if (has('C2')) layer(yy => { blob(c, 0, yy, 17, 5, '#8a4a2c'); }, 6);
    if (has('Q1')) layer(yy => { c.fillStyle = '#ffd04a'; c.beginPath(); c.moveTo(-17, yy - 1); c.lineTo(17, yy - 1); c.lineTo(12, yy + 5); c.lineTo(4, yy + 1); c.lineTo(-6, yy + 6); c.lineTo(-14, yy + 2); c.closePath(); c.fill(); c.stroke(); }, 3);
    if (has('A1')) layer(yy => { c.fillStyle = '#8ad464'; c.beginPath(); for (let k = 0; k <= 8; k++) c.lineTo(-18 + k * 4.5, yy + (k % 2 ? 4 : -1)); c.lineTo(18, yy - 3); c.lineTo(-18, yy - 3); c.closePath(); c.fill(); c.stroke(); }, 4);
    if (has('T1')) layer(yy => blob(c, 0, yy, 15, 3.5, '#e94b3c'), 4);
    c.beginPath(); c.ellipse(0, y0, 17, 12, 0, Math.PI, 0); c.closePath(); c.fillStyle = '#f0a956'; c.fill(); c.stroke();
    c.fillStyle = '#fff6d8'; for (const [dx, dy] of [[-7, -5], [0, -8], [7, -5]]) { c.beginPath(); c.ellipse(dx, y0 + dy, 1.6, 1, 0.4, 0, 7); c.fill(); }
  } else {
    if (has('A1')) for (const [dx, dy, r] of [[-8, 2, 0.4], [7, 1, -0.5], [0, -3, 0.1]]) { c.save(); c.translate(dx, dy); c.rotate(r); blob(c, 0, 0, 9, 6, '#8ad464'); c.restore(); }
    if (has('T1')) for (const dx of [-6, 7]) { blob(c, dx, 0, 7, 7, '#e94b3c'); c.fillStyle = '#ff9a8a'; c.beginPath(); c.arc(dx, 0, 4, 0, 7); c.fill(); }
    if (has('Q1')) { c.fillStyle = '#ffd04a'; c.beginPath(); c.rect(-4, -10, 10, 10); c.fill(); c.stroke(); }
    if (has('C2')) { c.save(); c.scale(0.7, 0.7); drawIng(c, 'C2', 0, -2); c.restore(); }
  }
  c.restore();
}
function drawItem(c, code, x, y, s = 1) { if (!code) return; if (code[0] === 'p') drawPlate(c, code, x, y, s); else drawIng(c, code, x, y, s); }
function drawRecipe(c, r, x, y, s = 1) { const R = RECIPES[r]; if (R.mug) drawIng(c, 'm1', x, y, s); else drawPlate(c, plateCode(R.s), x, y, s); }
function chef(c, x, y, col, scarf, face, t, moving, chopping, held, label, me) {
  const bob = moving ? Math.abs(Math.sin(t * 13)) * 3 : Math.sin(t * 3) * 0.8, sq = moving ? 1 + Math.sin(t * 26) * 0.03 : 1;
  const fx = face[0], fy = face[1], side = Math.abs(fx) > Math.abs(fy) ? Math.sign(fx) : 0, back = fy < -0.5 && !side;
  c.save(); c.translate(x, y);
  c.fillStyle = 'rgba(20,40,70,.22)'; c.beginPath(); c.ellipse(0, 2, 20, 6, 0, 0, 7); c.fill();
  if (me) { c.strokeStyle = col; c.globalAlpha = 0.7; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 2, 25, 8, 0, 0, 7); c.stroke(); c.globalAlpha = 1; }
  c.translate(0, -bob);
  line(c, 3);
  const step = moving ? Math.sin(t * 13) * 4 : 0;
  blob(c, -8 + step * 0.4, -2, 7, 4.5, '#ff9f43'); blob(c, 8 - step * 0.4, -2, 7, 4.5, '#ff9f43');
  c.save(); c.scale(1 / sq, sq);
  blob(c, 0, -24, 21, 22, col);
  if (!back) blob(c, side * 4, -18, 13, 13, '#fff7ec');
  c.restore();
  c.fillStyle = scarf; c.beginPath(); c.moveTo(-18, -34); c.quadraticCurveTo(0, -27, 18, -34); c.lineTo(18, -28); c.quadraticCurveTo(0, -20, -18, -28); c.closePath(); c.fill(); c.stroke();
  if (!back) { c.beginPath(); c.moveTo(side >= 0 ? 8 : -8, -29); c.lineTo(side >= 0 ? 13 : -13, -14); c.lineTo(side >= 0 ? 5 : -5, -16); c.closePath(); c.fill(); c.stroke(); }
  if (!back) {
    const ex = side * 6 + fx * 1.5, ey = fy * 1.5;
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(-6 + ex, -40 + ey, 5, 6, 0, 0, 7); c.ellipse(6 + ex, -40 + ey, 5, 6, 0, 0, 7); c.fill();
    c.fillStyle = OUT; c.beginPath(); c.arc(-6 + ex * 1.3, -39 + ey * 1.3, 2.6, 0, 7); c.arc(6 + ex * 1.3, -39 + ey * 1.3, 2.6, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,110,140,.5)'; c.beginPath(); c.ellipse(-13 + ex, -32, 3.5, 2.2, 0, 0, 7); c.ellipse(13 + ex, -32, 3.5, 2.2, 0, 0, 7); c.fill();
    c.fillStyle = '#ffb347'; c.beginPath(); c.moveTo(-3 + ex, -35); c.lineTo(3 + ex, -35); c.lineTo(ex, -31); c.closePath(); c.fill();
  }
  line(c, 3);
  c.fillStyle = '#fff'; c.beginPath(); c.rect(-13, -58, 26, 9); c.fill(); c.stroke();
  c.beginPath(); c.arc(-9, -62, 8, 0, 7); c.arc(0, -67, 9, 0, 7); c.arc(9, -62, 8, 0, 7); c.fill(); c.stroke();
  c.fillStyle = '#fff'; c.fillRect(-12, -60, 24, 5);
  const armY = -22, chopA = chopping ? Math.sin(t * 30) * 0.6 : 0;
  if (held) {
    blob(c, -16, armY - 6, 5, 5, col); blob(c, 16, armY - 6, 5, 5, col);
    drawItem(c, held, side * 10, armY - 14 + (back ? -6 : 0), 0.85);
  } else {
    c.save(); c.translate(-18, armY); c.rotate(-0.4 - chopA); blob(c, 0, 0, 5, 7, col); c.restore();
    c.save(); c.translate(18, armY); c.rotate(0.4 + chopA); blob(c, 0, 0, 5, 7, col); c.restore();
  }
  c.restore();
  if (label) { c.font = F(700, 14); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#fff'; outlined(c, label, x, y - 82 - bob, 4); }
}
function customer(c, x, y, col, hat, mood, t, id) {
  c.save(); c.translate(x, y + Math.sin(t * 2 + id) * 1.5); line(c, 2.6);
  blob(c, 0, 0, 22, 20, col); blob(c, 0, 6, 12, 11, '#fff7ec');
  c.fillStyle = '#fff'; c.beginPath(); c.ellipse(-7, -5, 4.5, 5.5, 0, 0, 7); c.ellipse(7, -5, 4.5, 5.5, 0, 0, 7); c.fill();
  c.fillStyle = OUT;
  if (mood === 2) { c.lineWidth = 2.5; c.beginPath(); c.moveTo(-11, -4); c.quadraticCurveTo(-7, -9, -3, -4); c.moveTo(3, -4); c.quadraticCurveTo(7, -9, 11, -4); c.stroke(); }
  else { c.beginPath(); c.arc(-7, -4 + (mood === 1 ? 1.5 : 0), 2.4, 0, 7); c.arc(7, -4 + (mood === 1 ? 1.5 : 0), 2.4, 0, 7); c.fill(); }
  if (mood === 1) { c.lineWidth = 2.4; c.beginPath(); c.moveTo(-12, -13); c.lineTo(-4, -10); c.moveTo(12, -13); c.lineTo(4, -10); c.stroke(); }
  c.fillStyle = '#ffb347'; c.beginPath(); c.moveTo(-3, 1); c.lineTo(3, 1); c.lineTo(0, 5); c.closePath(); c.fill();
  c.fillStyle = hat; c.beginPath(); c.ellipse(0, -16, 18, 10, 0, Math.PI, 0); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -27, 5, 0, 7); c.fill(); c.stroke();
  c.fillStyle = hat; c.fillRect(-18, -18, 36, 5); c.strokeRect(-18, -18, 36, 5);
  c.restore();
}

PG.register({
  id: 'blaster', cat: 'destaque', isNew: true, name: 'Ultra Mega Power Blaster', tag: 'Cozinha cooperativa · caos gelado', color: '#5cc8ff', solo: true, coop: true, landscape: true,
  desc: 'Uma lanchonete numa ilha gelada e uma fila de clientes com fome. Cortem, grelhem, montem e entreguem juntos antes do tempo acabar!',
  icon: '<svg viewBox="0 0 64 64"><ellipse cx="32" cy="48" rx="22" ry="8" fill="#f4f8ff" stroke="#26324a" stroke-width="3"/><path d="M14 44h36a18 14 0 0 0-36 0z" fill="#f0a956" stroke="#26324a" stroke-width="3" stroke-linejoin="round"/><path d="M15 45h34" stroke="#8a4a2c" stroke-width="5"/><g fill="#fff" stroke="#26324a" stroke-width="3"><circle cx="24" cy="14" r="7"/><circle cx="32" cy="10" r="8"/><circle cx="40" cy="14" r="7"/><rect x="22" y="15" width="20" height="9" rx="2"/></g></svg>',
  create(api) {
    api.setWorld(W, H);
    const me = api.me, isHost = api.isHost, solo = api.solo, P = api.players, fx = PG.FX();
    const S = { ph: 'pick', lv: 0, t: SHIFT, sc: 0, cb: 0, served: 0, lost: 0, o: [], it: {}, h: [null, null], cd: 3, nextO: 2, oid: 1, chop: [0, 0] };
    let L = LEVELS[0], pl = [mkP(0), mkP(1)], useQ = false, chopHeld = false, joy = null, gIn = null, flash = {}, leaving = [], pickKey = '', steam = 0;
    function mkP(i) { const sp = (L || LEVELS[0]).spawn[i]; return { x: sp[0], y: sp[1], vx: 0, vy: 0, f: [0, 1], mv: 0, tx: sp[0], ty: sp[1] }; }
    const hold = PG.pad([
      { id: 'use', label: 'Pegar', big: true, style: { right: '16px', bottom: '86px', background: 'rgba(92,200,255,.5)' }, tap: () => { useQ = true; } },
      { id: 'chop', label: 'Cortar', style: { right: '136px', bottom: '74px', background: 'rgba(255,201,74,.45)' } },
    ]);
    const tileCh = (c, r) => (c < 0 || r < 0 || c >= COLS || r >= ROWS) ? '#' : L.map[r][c];
    const tIdx = (c, r) => r * COLS + c;
    function blocked(x, y) {
      const R = 0.3;
      for (let r = Math.floor(y - R); r <= Math.floor(y + R); r++) for (let c = Math.floor(x - R); c <= Math.floor(x + R); c++) {
        if (!solidCh(tileCh(c, r))) continue;
        const nx = clamp(x, c, c + 1), ny = clamp(y, r, r + 1);
        if (Math.hypot(x - nx, y - ny) < R) return true;
      }
      return false;
    }
    function front(p) {
      const fx = p.f[0], fy = p.f[1], dx = Math.abs(fx) >= Math.abs(fy) ? Math.sign(fx) : 0, dy = dx ? 0 : Math.sign(fy) || 1;
      return [Math.floor(p.x) + dx, Math.floor(p.y) + dy];
    }
    function inputDir() {
      if (joy && Math.hypot(joy.x, joy.y) > 0.2) return [joy.x, joy.y];
      const k = api.keys; let x = 0, y = 0;
      if (k.a || k.arrowleft) x--; if (k.d || k.arrowright) x++; if (k.w || k.arrowup) y--; if (k.s || k.arrowdown) y++;
      const m = Math.hypot(x, y); return m ? [x / m, y / m] : [0, 0];
    }
    function movePl(p, ix, iy, dt, other) {
      const ice = tileCh(Math.floor(p.x), Math.floor(p.y)) === 'I', sp = 3.7, k = Math.min(1, dt * (ice ? 1.6 : 13));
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
    function use(i, c, r) {
      if (S.ph !== 'play') return;
      const p = pl[i], [fc, fr] = [Math.floor(p.x), Math.floor(p.y)];
      if (Math.abs(fc - c) + Math.abs(fr - r) > 2) return;
      const ch = tileCh(c, r), k = tIdx(c, r), held = S.h[i], on = S.it[k];
      if (!solidCh(ch)) return;
      const say = (t, d) => api.fx(t, d);
      if (!held) {
        if (CRATE[ch]) { S.h[i] = CRATE[ch]; say('grab', [i, c, r]); return; }
        if (ch === 'P') { S.h[i] = 'p'; say('grab', [i, c, r]); return; }
        if (ch === 'M') { S.h[i] = 'm0'; say('grab', [i, c, r]); return; }
        if (on) { S.h[i] = on.c; delete S.it[k]; say('grab', [i, c, r]); return; }
        return;
      }
      if (ch === 'X') { S.h[i] = held[0] === 'p' ? 'p' : held[0] === 'm' ? 'm0' : null; say('trash', [c, r]); return; }
      if (ch === 'S') {
        let rid = -1;
        if (held === 'm1') rid = 5;
        else if (held[0] === 'p') { const l = plateItems(held).sort().join(); rid = RECIPES.findIndex(R => !R.mug && R.s.slice().sort().join() === l); }
        const oi = rid < 0 ? -1 : S.o.findIndex(o => o.r === rid);
        if (oi < 0) { say('nope', [i, c, r]); return; }
        const o = S.o[oi], tip = Math.round(12 * o.t / o.T); S.cb = Math.min(S.cb + 1, 5);
        const pts = RECIPES[rid].v + tip + (S.cb - 1) * 3; S.sc += pts; S.served++;
        S.o.splice(oi, 1); S.h[i] = null;
        say('serve', [o.id, pts, rid, c, r, oi, o.col, o.hat]); return;
      }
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
      const pool = L.solo ? [0, 0, 1, 2, 2, 3, 4, 5, 5] : [0, 1, 1, 2, 3, 3, 4, 4, 5];
      const r = pool[Math.floor(Math.random() * pool.length)], T = L.life + (RECIPES[r].s && RECIPES[r].s.length > 3 ? 12 : 0);
      S.o.push({ id: S.oid++, r, t: T, T, col: Math.floor(rnd(0, CUST.length)), hat: Math.floor(rnd(0, CUST.length)) });
      api.fx('order', 0);
    }
    function hostStep(dt) {
      if (S.ph === 'count') { S.cd -= dt; if (S.cd <= 0) { S.ph = 'play'; api.fx('go', 0); newOrder(); S.nextO = 6; } return; }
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
        const want = i === me ? chopHeld || hold.chop : (gIn && gIn[5] >= 0 ? gIn[5] : -1);
        if (i === me && !want) continue; if (i !== me && (solo || want < 0)) continue;
        const [c, r] = i === me ? front(pl[i]) : [want % COLS, Math.floor(want / COLS)];
        if (tileCh(c, r) !== 'K') continue;
        const it = S.it[tIdx(c, r)]; if (!it || !CHOP[it.c]) continue;
        S.chop[i] = 1; it.p += dt / 1.7;
        if (it.p >= 1) { it.c = CHOP[it.c]; it.p = 0; api.fx('cut', [c, r]); }
      }
      for (const o of S.o) o.t -= dt;
      const exp = S.o.filter(o => o.t <= 0);
      if (exp.length) { S.o = S.o.filter(o => o.t > 0); for (const o of exp) { S.sc = Math.max(0, S.sc - 10); S.lost++; S.cb = 0; api.fx('lost', o.id); } }
      S.nextO -= dt;
      if ((S.nextO <= 0 && S.o.length < 5) || S.o.length === 0) { newOrder(); S.nextO = L.every * (S.t < 60 ? 0.8 : 1); }
      if (S.t <= 0) {
        S.t = 0; S.ph = 'end';
        const st = L.stars.filter(v => S.sc >= v).length;
        api.end({ title: 'Turno encerrado!', sub: '★'.repeat(st) + '☆'.repeat(3 - st) + ' · ' + S.served + ' pedidos entregues · ' + L.name, big: S.sc, unit: 'moedas', record: S.sc });
      }
    }
    function startLevel(n) {
      if (S.ph !== 'pick') return;
      if (!LEVELS[n] || (solo && !LEVELS[n].solo)) return;
      S.lv = n; L = LEVELS[n]; S.ph = 'count'; S.cd = 2.99; S.t = SHIFT; S.sc = 0; S.cb = 0; S.served = 0; S.lost = 0; S.o = []; S.it = {}; S.h = [null, null];
      pl = [mkP(0), mkP(1)];
      api.fx('lvl', n);
    }
    /* ---------- efeitos ---------- */
    const tc = (c, r) => [KX + (c + 0.5) * TS, KY + (r + 0.5) * TS - 10];
    function onFx(t, d) {
      const a = Array.isArray(d) ? d : [];
      if (t === 'lvl') { if (!isHost) { L = LEVELS[d] || L; S.lv = d; pl = [mkP(0), mkP(1)]; } pickKey = ''; api.root.querySelector('.ub-pick')?.remove(); fx.banner(L.name, L.sub, 2.6); }
      else if (t === 'go') { api.sfx.ding(); fx.banner('Mãos à obra!', 'Os clientes estão chegando', 1.6); }
      else if (t === 'grab') { api.tone(620, 0.05, 'triangle', 0.1, 880); }
      else if (t === 'drop') { api.tone(420, 0.05, 'triangle', 0.1, 300); }
      else if (t === 'plate') { const [x, y] = tc(a[0], a[1]); api.tone(780, 0.07, 'triangle', 0.12, 1100); fx.burst(x, y, ['#fff', '#ffe9a8'], 6, { max: 90, lmax: 0.4 }); }
      else if (t === 'trash') { const [x, y] = tc(a[0], a[1]); api.noise(0.12, 0.12, 900); fx.burst(x, y, '#9aa7b8', 6, { max: 80 }); }
      else if (t === 'nope') { if (a[0] === me) { api.sfx.buzz(); flash[a[2] * COLS + a[1]] = 0.4; } }
      else if (t === 'cut') { const [x, y] = tc(a[0], a[1]); api.tone(1100, 0.05, 'square', 0.06); fx.burst(x, y, ['#8ad464', '#e94b3c', '#ffd04a'], 8, { max: 120, g: 300, lmax: 0.5 }); }
      else if (t === 'done') { const [x, y] = tc(a[0], a[1]); api.sfx.ding(); fx.text(x, y - 26, 'Pronto!', '#7bd389', 18); }
      else if (t === 'burn') { const [x, y] = tc(a[0], a[1]); api.sfx.buzz(); fx.text(x, y - 26, 'Queimou!', '#ff5a4e', 20); fx.burst(x, y, ['#555', '#333'], 14, { max: 80, g: -60 }); }
      else if (t === 'order') api.tone(900, 0.12, 'sine', 0.1, 1200);
      else if (t === 'serve') {
        const [id, pts, rid, c, r, oi, col, hat] = a, [x, y] = tc(c, r);
        api.sfx.coin(); fx.burst(x, y, ['#ffc94a', '#fff', '#5cc8ff'], 26, { max: 260 }); fx.text(x, y - 34, '+' + pts, '#ffc94a', 30);
        leaving.push({ x: 24 + (oi | 0) * 188 + 90, t: 0, col: col | 0, hat: hat | 0, id });
      } else if (t === 'lost') { api.sfx.hit(); fx.shake(6); fx.text(W / 2, 160, 'Um cliente desistiu… −10', '#ff8a8a', 22); }
    }
    /* ---------- cenário ---------- */
    let bgCache = null;
    function buildBg() {
      const cv = document.createElement('canvas'); cv.width = W * 2; cv.height = H * 2; const c = cv.getContext('2d'); c.scale(2, 2);
      c.fillStyle = '#6b4530'; c.fillRect(0, 0, W, H);
      for (let y = 0; y < 100; y += 20) { c.fillStyle = y % 40 ? '#74503a' : '#694431'; c.fillRect(0, y, W, 20); c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(0, y + 18, W, 2); }
      const g = c.createLinearGradient(0, 100, 0, 172); g.addColorStop(0, '#9fd3ff'); g.addColorStop(1, '#e8f6ff');
      c.fillStyle = g; c.fillRect(40, 100, W - 80, 72);
      c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(40, 160);
      for (let x = 40; x <= W - 40; x += 40) c.lineTo(x, 132 + Math.sin(x / 90) * 14 + Math.cos(x / 37) * 6);
      c.lineTo(W - 40, 172); c.lineTo(40, 172); c.fill();
      c.fillStyle = '#d6ecff'; c.beginPath(); c.moveTo(40, 172); for (let x = 40; x <= W - 40; x += 30) c.lineTo(x, 158 + Math.sin(x / 50) * 4); c.lineTo(W - 40, 172); c.fill();
      for (const tr of TREES) {
        const x = tr.x, y = 165, s = tr.s;
        c.fillStyle = '#2f6f5b'; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(x - (16 - k * 4) * s, y - k * 12 * s); c.lineTo(x, y - (26 + k * 12) * s); c.lineTo(x + (16 - k * 4) * s, y - k * 12 * s); c.fill(); }
        c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - 6 * s, y - 34 * s); c.lineTo(x, y - 50 * s); c.lineTo(x + 6 * s, y - 34 * s); c.fill();
      }
      c.strokeStyle = '#4a2f20'; c.lineWidth = 10; c.strokeRect(40, 100, W - 80, 72);
      c.fillStyle = '#8a5a3c'; c.fillRect(30, 172, W - 60, 14);
      c.fillStyle = '#a8714c'; c.fillRect(30, 172, W - 60, 4);
      c.strokeStyle = '#d9c6a3'; c.lineWidth = 2; c.beginPath(); c.moveTo(30, 12); c.quadraticCurveTo(W / 2, 26, W - 30, 12); c.stroke();
      for (const side of [0, 1]) {
        const x0 = side ? KX + COLS * TS + 8 : 8, w = KX - 16;
        c.fillStyle = '#2c3e3a'; rr(c, x0, KY + 4, w, ROWS * TS - 8, 10); c.fill();
        c.strokeStyle = '#a8714c'; c.lineWidth = 6; rr(c, x0, KY + 4, w, ROWS * TS - 8, 10); c.stroke();
      }
      c.fillStyle = '#5a3a28'; c.fillRect(KX - 6, KY - 4, COLS * TS + 12, ROWS * TS + 12);
      bgCache = cv;
    }
    function floorTile(c, x, y, ch) {
      if (ch === 'I') {
        const g = c.createLinearGradient(x, y, x + TS, y + TS); g.addColorStop(0, '#bfeaff'); g.addColorStop(1, '#8fd3f5');
        c.fillStyle = g; c.fillRect(x, y, TS, TS);
        c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 10, y + 16); c.lineTo(x + 26, y + 8); c.moveTo(x + 30, y + 44); c.lineTo(x + 50, y + 34); c.stroke();
      } else {
        c.fillStyle = ((x - KX) / TS + (y - KY) / TS) % 2 ? '#e4eef8' : '#f3f8fd'; c.fillRect(x, y, TS, TS);
        c.strokeStyle = 'rgba(120,150,190,.25)'; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, TS - 1, TS - 1);
      }
    }
    function station(c, ch, col, row, AT) {
      const x = KX + col * TS, y = KY + row * TS, top = y - 12, frontV = !solidCh(tileCh(col, row + 1)) || row === ROWS - 1;
      line(c, 3);
      const topCol = ch === 'G' ? '#59606e' : ch === 'K' ? '#d9a066' : ch === 'S' ? '#ffd76a' : ch === 'X' ? '#c3ccd8' : '#9fb4cc';
      if (frontV) { c.fillStyle = '#5f7895'; c.beginPath(); c.rect(x, top + TS - 2, TS, 16); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x + 6, top + TS + 3, TS - 12, 3); }
      c.fillStyle = ch === '#' || CRATE[ch] || ch === 'P' || ch === 'M' || ch === 'H' ? '#b7c8dc' : topCol; c.beginPath(); c.rect(x, top, TS, TS - 2); c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(x + 4, top + 4, TS - 8, 5);
      const cx = x + TS / 2, cy = top + TS / 2 - 1;
      if (CRATE[ch]) {
        c.fillStyle = '#c98a4b'; c.beginPath(); c.rect(x + 7, top + 8, TS - 14, TS - 18); c.fill(); c.stroke();
        c.strokeStyle = '#8b5a2b'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 7, top + 20); c.lineTo(x + TS - 7, top + 20); c.moveTo(x + 7, top + 34); c.lineTo(x + TS - 7, top + 34); c.stroke();
        drawIng(c, CRATE[ch], cx, cy + 2, 0.95);
      } else if (ch === 'K') {
        c.fillStyle = '#e8b47a'; c.beginPath(); c.rect(x + 8, top + 9, TS - 16, TS - 20); c.fill(); c.stroke();
        c.fillStyle = 'rgba(140,90,40,.25)'; for (let k = 0; k < 4; k++) c.fillRect(x + 12, top + 14 + k * 8, TS - 24, 1.5);
        if (!S.it[tIdx(col, row)]) { c.fillStyle = '#d8dee8'; c.beginPath(); c.moveTo(x + 14, top + 40); c.lineTo(x + 40, top + 22); c.lineTo(x + 44, top + 26); c.lineTo(x + 18, top + 44); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#5a3a28'; c.fillRect(x + 40, top + 20, 9, 5); }
      } else if (ch === 'G') {
        c.fillStyle = '#2d313a'; c.beginPath(); c.rect(x + 6, top + 7, TS - 12, TS - 16); c.fill(); c.stroke();
        const on = S.it[tIdx(col, row)]; c.strokeStyle = on ? '#ff8a3a' : '#7a808c'; c.lineWidth = 2.5;
        for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(x + 10, top + 12 + k * 8); c.lineTo(x + TS - 10, top + 12 + k * 8); c.stroke(); }
        if (on) { c.fillStyle = 'rgba(255,120,40,' + (0.25 + Math.sin(AT * 8) * 0.1) + ')'; c.fillRect(x + 7, top + 8, TS - 14, TS - 18); }
      } else if (ch === 'P') {
        for (let k = 0; k < 4; k++) blob(c, cx, cy + 8 - k * 5, 20, 8, '#f4f8ff');
      } else if (ch === 'M') {
        drawIng(c, 'm0', cx - 10, cy + 4, 0.7); drawIng(c, 'm0', cx + 10, cy + 4, 0.7); drawIng(c, 'm0', cx, cy - 8, 0.7);
      } else if (ch === 'H') {
        c.fillStyle = '#d94a5a'; c.beginPath(); c.rect(x + 10, top - 22, TS - 20, TS - 6); c.fill(); c.stroke();
        c.fillStyle = '#fff'; c.beginPath(); c.rect(x + 16, top - 16, TS - 32, 14); c.fill(); c.stroke();
        c.fillStyle = '#7a4227'; c.font = F(700, 10); c.textAlign = 'center'; c.fillText('CHOCO', cx, top - 6);
        c.fillStyle = '#3a3f4b'; c.fillRect(cx - 4, top + 2, 8, 8);
      } else if (ch === 'X') {
        c.fillStyle = '#7d8a9c'; c.beginPath(); c.moveTo(x + 14, top + 12); c.lineTo(x + TS - 14, top + 12); c.lineTo(x + TS - 18, top + TS - 8); c.lineTo(x + 18, top + TS - 8); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#5c6878'; c.beginPath(); c.rect(x + 10, top + 6, TS - 20, 8); c.fill(); c.stroke();
        c.strokeStyle = '#4a5566'; c.lineWidth = 2; for (const o of [-8, 0, 8]) { c.beginPath(); c.moveTo(cx + o, top + 20); c.lineTo(cx + o * 0.8, top + TS - 14); c.stroke(); }
      } else if (ch === 'S') {
        c.fillStyle = '#fff3c4'; c.beginPath(); c.rect(x + 4, top + 6, TS - 8, TS - 14); c.fill();
        c.fillStyle = '#ffc94a'; c.beginPath(); c.arc(cx, cy + 6, 9, Math.PI, 0); c.fill(); c.stroke(); c.fillStyle = OUT; c.fillRect(cx - 2, cy - 6, 4, 4);
        c.fillStyle = '#c0392b'; c.font = F(700, 11); c.textAlign = 'center'; c.fillText('ENTREGA', cx, top + 18);
      }
      if (flash[tIdx(col, row)] > 0) { c.fillStyle = 'rgba(255,80,80,' + flash[tIdx(col, row)] + ')'; c.fillRect(x, top, TS, TS - 2); }
    }
    function bar(c, x, y, v, col) { c.fillStyle = '#26324a'; rr(c, x - 22, y, 44, 8, 4); c.fill(); c.fillStyle = col; rr(c, x - 21, y + 1, Math.max(4, 42 * clamp(v, 0, 1)), 6, 3); c.fill(); }
    function drawOrders(c, AT) {
      S.o.forEach((o, i) => {
        const x = 24 + i * 188, y = 18 + Math.sin(AT * 2 + o.id) * 1.2, R = RECIPES[o.r], frac = clamp(o.t / o.T, 0, 1);
        c.save(); c.translate(x + 90, y); c.rotate(Math.sin(AT * 1.5 + o.id) * 0.015); c.translate(-(x + 90), -y);
        c.fillStyle = 'rgba(0,0,0,.25)'; rr(c, x + 4, y + 4, 180, 76, 10); c.fill();
        c.fillStyle = frac < 0.25 && Math.floor(AT * 6) % 2 ? '#ffe0e0' : '#fffdf5'; rr(c, x, y, 180, 76, 10); c.fill(); line(c, 2.5); c.stroke();
        c.fillStyle = '#e9e1cc'; c.fillRect(x + 84, y - 6, 12, 14); c.strokeRect(x + 84, y - 6, 12, 14);
        drawRecipe(c, o.r, x + 36, y + 42, 0.95);
        c.textAlign = 'left'; c.font = F(700, 14); if (c.measureText(R.n).width > 104) c.font = F(700, 11.5); c.fillStyle = OUT; c.fillText(R.n, x + 70, y + 26);
        const ings = R.mug ? ['m0'] : R.s;
        ings.forEach((k, j) => { c.fillStyle = '#eef3fa'; rr(c, x + 70 + j * 27, y + 34, 24, 24, 6); c.fill(); drawIng(c, k, x + 82 + j * 27, y + 46, 0.55); });
        c.fillStyle = '#e3e8f0'; rr(c, x + 8, y + 64, 164, 7, 3.5); c.fill();
        c.fillStyle = frac > 0.5 ? '#7bd389' : frac > 0.25 ? '#ffc94a' : '#ff5a4e'; rr(c, x + 8, y + 64, Math.max(6, 164 * frac), 7, 3.5); c.fill();
        c.restore();
        customer(c, x + 90, 152, CUST[o.col], CUST[o.hat], frac < 0.3 ? 1 : 0, AT, o.id);
      });
      for (const l of leaving) { c.globalAlpha = Math.max(0, 1 - l.t / 1.2); customer(c, l.x, 152 - l.t * 40, CUST[l.col], CUST[l.hat], 2, AT, l.id); c.fillStyle = '#ff6b81'; PG.U.heart(c, l.x + 22, 120 - l.t * 50, 16); c.fill(); c.globalAlpha = 1; }
    }
    function drawBoards(c) {
      const lx = 14, w = KX - 28;
      c.textAlign = 'center'; c.fillStyle = '#f2f2e8'; c.font = F(700, 18); c.fillText('Cardápio', lx + w / 2, KY + 34);
      RECIPES.forEach((R, i) => {
        const y = KY + 70 + i * 74;
        drawRecipe(c, i, lx + 26, y, 0.62);
        c.font = F(600, 12); c.fillStyle = '#f2f2e8'; c.textAlign = 'left'; c.fillText(R.n, lx + 48, y - 10);
        (R.mug ? ['m0'] : R.s).forEach((k, j) => drawIng(c, k, lx + 56 + j * 24, y + 12, 0.45));
      });
      const rx = KX + COLS * TS + 14;
      c.textAlign = 'center'; c.fillStyle = '#f2f2e8'; c.font = F(700, 18); c.fillText('Como jogar', rx + w / 2, KY + 34);
      const tips = api.touch ? ['Arraste: andar', 'Pegar: pegar/soltar', 'Cortar: segure', 'na tábua'] : ['WASD/setas: andar', 'Espaço: pegar e soltar', 'E (segure): cortar', 'na tábua'];
      c.font = F(500, 13); tips.forEach((t, i) => c.fillText(t, rx + w / 2, KY + 64 + i * 20));
      c.fillStyle = '#ffc94a'; c.font = F(600, 13);
      ['Grelha cozinha carne', 'e peixe. Não esqueça,', 'senão queima!', '', 'Máquina CHOCO enche', 'a caneca sozinha.', '', 'Monte no prato e', 'leve na ENTREGA.'].forEach((t, i) => c.fillText(t, rx + w / 2, KY + 160 + i * 19));
    }
    function render(c) {
      const AT = api.AT;
      if (!bgCache) buildBg();
      c.save(); fx.shakeIt(c);
      c.drawImage(bgCache, 0, 0, W, H);
      c.fillStyle = '#fff'; for (const s of SNOW) { const x = (s.x + Math.sin(AT + s.w) * 12) % W, y = 100 + ((s.y + AT * s.v) % 72); if (x > 44 && x < W - 44) { c.globalAlpha = 0.85; c.beginPath(); c.arc(x, y, s.s, 0, 7); c.fill(); } }
      c.globalAlpha = 1;
      drawBoards(c);
      for (let r = 0; r < ROWS; r++) for (let cc = 0; cc < COLS; cc++) { const ch = tileCh(cc, r); if (!solidCh(ch)) floorTile(c, KX + cc * TS, KY + r * TS, ch); else { c.fillStyle = '#d0dceb'; c.fillRect(KX + cc * TS, KY + r * TS, TS, TS); } }
      const mine = pl[me], [hc, hr] = front(mine), heldMine = S.h[me];
      const order = [0, 1].map(i => ({ i, p: pl[i] })).sort((a, b) => a.p.y - b.p.y);
      for (let r = 0; r < ROWS; r++) {
        for (let cc = 0; cc < COLS; cc++) { const ch = tileCh(cc, r); if (solidCh(ch)) station(c, ch, cc, r, AT); }
        for (let cc = 0; cc < COLS; cc++) {
          const it = S.it[tIdx(cc, r)]; if (!it) continue;
          const x = KX + (cc + 0.5) * TS, y = KY + (r + 0.5) * TS - 16, ch = tileCh(cc, r);
          if (ch === 'H') { drawIng(c, it.c, x, y + 4, 0.9); if (it.c === 'm0') bar(c, x, y - 30, it.p, '#5cc8ff'); else if (Math.random() < 0.08) fx.burst(x, y - 14, 'rgba(255,255,255,.7)', 1, { a: -Math.PI / 2, spread: 0.6, min: 10, max: 30, lmax: 0.8, smin: 4, smax: 7, drag: 0.98 }); continue; }
          drawItem(c, it.c, x, y, 0.95);
          if (ch === 'K' && CHOP[it.c] && it.p > 0) bar(c, x, y - 30, it.p, '#7bd389');
          if (ch === 'G') {
            if (COOK[it.c]) bar(c, x, y - 30, it.p, '#ffc94a');
            else if (BURN[it.c]) { if (it.b > 3) { bar(c, x, y - 30, (it.b - 3) / 4, '#ff5a4e'); if (Math.floor(AT * 8) % 2) { c.fillStyle = '#ff5a4e'; c.font = F(700, 20); c.textAlign = 'center'; outlined(c, '!', x + 26, y - 18, 4); } } if (Math.random() < 0.06) fx.burst(x, y - 10, 'rgba(255,255,255,.6)', 1, { a: -Math.PI / 2, spread: 0.5, min: 10, max: 25, lmax: 0.7, smin: 4, smax: 6, drag: 0.98 }); }
            else if (it.c === 'C3' || it.c === 'P3') { if (Math.random() < 0.3) fx.burst(x + rnd(-12, 12), y - 6, ['#ff7a2e', '#ffc94a', '#555'], 1, { a: -Math.PI / 2, spread: 0.5, min: 30, max: 70, lmax: 0.6, smin: 4, smax: 9, drag: 0.97 }); }
          }
        }
        if (S.ph === 'play' && hr === r) {
          const ch = tileCh(hc, hr);
          if (solidCh(ch) && ch !== '#' || S.it[tIdx(hc, hr)] || (ch === '#' && heldMine)) { c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 3; c.setLineDash([6, 5]); c.strokeRect(KX + hc * TS + 3, KY + hr * TS - 9, TS - 6, TS - 8); c.setLineDash([]); }
        }
        for (const { i, p } of order) {
          if (Math.floor(p.y) !== r || (solo && i === 1)) continue;
          chef(c, KX + p.x * TS, KY + p.y * TS + 14, P[i].col, i ? '#ffc94a' : '#5cc8ff', p.f, AT + i, p.mv, S.chop[i], S.h[i], i === me ? 'Você' : (solo ? '' : api.name(i)), i === me);
        }
      }
      fx.draw(c);
      drawOrders(c, AT);
      c.fillStyle = 'rgba(38,50,74,.85)'; rr(c, W - 236, 16, 214, 70, 16); c.fill();
      c.fillStyle = '#ffc94a'; c.beginPath(); c.arc(W - 206, 40, 13, 0, 7); c.fill(); line(c, 2.5); c.stroke(); c.fillStyle = '#e0a020'; c.font = F(700, 13); c.textAlign = 'center'; c.fillText('$', W - 206, 45);
      c.textAlign = 'left'; c.font = F(700, 26); c.fillStyle = '#fff'; c.fillText(String(S.sc), W - 184, 50);
      const m = Math.floor(S.t / 60), s = Math.floor(S.t % 60);
      c.font = F(700, 18); c.fillStyle = S.t < 30 ? '#ff8a8a' : '#cfe0ff'; c.fillText('⏱ ' + m + ':' + String(s).padStart(2, '0'), W - 184, 76);
      if (S.cb >= 2) { c.textAlign = 'right'; c.fillStyle = '#ffc94a'; c.font = F(700, 16); c.fillText('Combo x' + S.cb, W - 32, 76); }
      if (S.ph === 'count') { c.textAlign = 'center'; c.font = F(700, 110); c.fillStyle = '#fff'; outlined(c, String(Math.max(1, Math.ceil(S.cd))), W / 2, KY + 330, 10); }
      if (S.ph === 'pick') drawTitle(c, AT);
      fx.drawBanner(c, W, H, KY + 130);
      c.restore();
    }
    function drawTitle(c, AT) {
      c.fillStyle = 'rgba(10,25,55,.72)'; c.fillRect(0, 0, W, H);
      c.save(); c.translate(W / 2, 150); c.rotate(-0.04 + Math.sin(AT * 1.6) * 0.01);
      c.textAlign = 'center'; c.textBaseline = 'alphabetic';
      const words = [['ULTRA', '#5cc8ff', 64, -60], ['MEGA POWER', '#ffc94a', 84, 20], ['BLASTER', '#ff6b81', 104, 112]];
      for (const [t, col, s, y] of words) {
        c.font = F(700, s); c.lineJoin = 'round';
        c.lineWidth = 18; c.strokeStyle = '#1b2a4a'; c.strokeText(t, 0, y + 6);
        c.lineWidth = 12; c.strokeStyle = '#fff'; c.strokeText(t, 0, y);
        c.fillStyle = col; c.fillText(t, 0, y);
      }
      c.restore();
      chef(c, W / 2 - 330, 300, '#5cc8ff', '#ffc94a', [1, 0.3], AT, 0, 0, 'pB0C2Q1', '', false);
      chef(c, W / 2 + 330, 300, '#ff6b81', '#5cc8ff', [-1, 0.3], AT + 1, 0, 0, 'm1', '', false);
    }
    function pickUI() {
      if (S.ph !== 'pick') return;
      const key = 'pick';
      if (pickKey === key) return; pickKey = key;
      const box = document.createElement('div'); box.className = 'ub-pick';
      box.innerHTML = '<div class="ub-card pe"><p class="ub-sub">Lanchonete da Ilha Gelada · escolham a cozinha</p><div class="ub-lv"></div></div>';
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
        for (const l of leaving) l.t += dt; leaving = leaving.filter(l => l.t < 1.2);
        const mine = pl[me], other = pl[1 - me];
        if (S.ph === 'play') {
          const [ix, iy] = inputDir(); movePl(mine, ix, iy, dt, solo ? null : other);
          if (useQ) { const [c, r] = front(mine); if (isHost) use(me, c, r); else api.act('use', tIdx(c, r)); }
        } else { mine.mv = 0; }
        useQ = false;
        if (!solo) { const k = Math.min(1, dt * 16), ox = other.x, oy = other.y; other.x += (other.tx - other.x) * k; other.y += (other.ty - other.y) * k; other.mv = Math.hypot(other.x - ox, other.y - oy) > 0.004 ? 1 : 0; }
        if (!isHost) S.chop[me] = (chopHeld || hold.chop) && S.ph === 'play' ? S.chop[me] : 0;
        fx.update(dt);
      },
      idle(dt) { fx.update(dt); },
      render,
      snap() {
        const p = pl[0], it = [];
        for (const k in S.it) { const v = S.it[k]; it.push([+k, v.c, Math.round(v.p * 100), Math.round(v.b * 10)]); }
        return { ph: S.ph, lv: S.lv, t: Math.round(S.t * 10) / 10, cd: Math.round(S.cd * 10) / 10, sc: S.sc, cb: S.cb, sv: S.served, o: S.o.map(o => [o.id, o.r, Math.round(o.t * 10), o.T, o.col, o.hat]), it, h: S.h, ch: S.chop, p: [Math.round(p.x * 100), Math.round(p.y * 100), Math.round(p.f[0] * 10), Math.round(p.f[1] * 10)] };
      },
      apply(s) {
        if (typeof s.lv === 'number' && s.lv !== S.lv && LEVELS[s.lv]) { S.lv = s.lv; L = LEVELS[s.lv]; pl = [mkP(0), mkP(1)]; }
        if (S.ph === 'pick' && s.ph !== 'pick') { api.root.querySelector('.ub-pick')?.remove(); pickKey = ''; }
        S.ph = s.ph; S.t = +s.t || 0; S.cd = +s.cd || 0; S.sc = s.sc | 0; S.cb = s.cb | 0; S.served = s.sv | 0;
        S.o = (s.o || []).map(a => ({ id: a[0], r: a[1], t: a[2] / 10, T: a[3], col: a[4], hat: a[5] }));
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
