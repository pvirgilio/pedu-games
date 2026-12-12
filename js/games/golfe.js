/* Mini Golfe — 6 buracos, os dois jogando ao mesmo tempo. Menos tacadas vence. */
(() => {
'use strict';
const { rnd, clamp, F, rr, oval, outlined } = PG.U;
const W = 1200, H = 700, BR = 9, MAXS = 8;
const HOLES = [
  { b: [100, 130, 1000, 460], walls: [[560, 130, 40, 270]], sand: [], water: [], bump: [], tee: [190, 470], cup: [1010, 470], par: 2 },
  { b: [100, 100, 1000, 530], walls: [[100, 100, 580, 290]], sand: [[720, 470, 170, 160]], water: [], bump: [], tee: [190, 560], cup: [1000, 200], par: 3 },
  { b: [100, 130, 1000, 460], walls: [], sand: [], water: [[470, 130, 260, 290]], bump: [[600, 510, 24]], tee: [180, 270], cup: [1020, 270], par: 3 },
  { b: [100, 100, 1000, 530], walls: [[330, 100, 40, 380], [630, 250, 40, 380], [900, 100, 40, 380]], sand: [[400, 520, 120, 110]], water: [], bump: [], tee: [200, 190], cup: [1030, 560], par: 4 },
  { b: [150, 110, 900, 500], walls: [], sand: [[430, 140, 120, 110], [650, 470, 130, 110]], water: [], bump: [[480, 360, 26], [600, 280, 26], [600, 440, 26], [720, 360, 26], [840, 250, 20], [840, 470, 20]], tee: [230, 360], cup: [970, 360], par: 3 },
  { b: [100, 100, 1000, 530], walls: [], sand: [[400, 250, 100, 220]], water: [[640, 100, 460, 160], [640, 470, 460, 160], [1040, 260, 60, 210]], bump: [], tee: [200, 365], cup: [900, 365], par: 3 },
];
const NH = HOLES.length;
const inR = (x, y, r, m = 0) => x > r[0] - m && x < r[0] + r[2] + m && y > r[1] - m && y < r[1] + r[3] + m;

function simStep(b, h, dt) {
  const inSand = h.sand.some(r => inR(b.x, b.y, r)), sp = Math.hypot(b.vx, b.vy);
  if (sp > 0) { const ns = Math.max(0, sp - ((inSand ? 900 : 170) + sp * (inSand ? 1.2 : 0.55)) * dt); b.vx *= ns / sp; b.vy *= ns / sp; if (ns < 6) b.vx = b.vy = 0; }
  b.x += b.vx * dt; b.y += b.vy * dt;
  const [bx, by, bw, bh] = h.b;
  if (b.x < bx + BR) { b.x = bx + BR; b.vx = Math.abs(b.vx) * 0.75; b.hit = 1; }
  if (b.x > bx + bw - BR) { b.x = bx + bw - BR; b.vx = -Math.abs(b.vx) * 0.75; b.hit = 1; }
  if (b.y < by + BR) { b.y = by + BR; b.vy = Math.abs(b.vy) * 0.75; b.hit = 1; }
  if (b.y > by + bh - BR) { b.y = by + bh - BR; b.vy = -Math.abs(b.vy) * 0.75; b.hit = 1; }
  for (const r of h.walls) {
    const cx = clamp(b.x, r[0], r[0] + r[2]), cy = clamp(b.y, r[1], r[1] + r[3]), dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy);
    if (d < BR) {
      let nx, ny; if (d > 0) { nx = dx / d; ny = dy / d; } else { nx = 0; ny = -1; }
      b.x = cx + nx * BR; b.y = cy + ny * BR;
      const vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= 1.75 * vn * nx; b.vy -= 1.75 * vn * ny; } b.hit = 1;
    }
  }
  for (const [x, y, r] of h.bump) {
    const dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy);
    if (d < r + BR && d > 0) { const nx = dx / d, ny = dy / d; b.x = x + nx * (r + BR); b.y = y + ny * (r + BR); const vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= 2.2 * vn * nx; b.vy -= 2.2 * vn * ny; } b.bump = 1; }
  }
  if (h.water.some(r => inR(b.x, b.y, r))) return 'water';
  const dc = Math.hypot(b.x - h.cup[0], b.y - h.cup[1]);
  if (dc < 13 && Math.hypot(b.vx, b.vy) < 460) return 'cup';
  if (dc < 18) { b.vx += (h.cup[0] - b.x) * 2 * dt; b.vy += (h.cup[1] - b.y) * 2 * dt; }
  return '';
}

PG.register({
  id: 'golfe', cat: 'esporte', isNew: true, name: 'Mini Golfe', tag: 'Precisão · 6 buracos', color: '#7bd389', solo: true, landscape: true,
  desc: 'Seis buracos com água, areia e rebatedores. Os dois tacam ao mesmo tempo, e menos tacadas vence.',
  icon: '<svg viewBox="0 0 64 64"><ellipse cx="32" cy="50" rx="26" ry="9" fill="#5cc46a" stroke="#1b0a16" stroke-width="3"/><ellipse cx="40" cy="50" rx="5" ry="2.5" fill="#1b0a16"/><path d="M40 50V12" stroke="#1b0a16" stroke-width="3"/><path d="M40 12l16 6-16 7z" fill="#ff5a4e" stroke="#1b0a16" stroke-width="3" stroke-linejoin="round"/><circle cx="18" cy="46" r="5" fill="#fff" stroke="#1b0a16" stroke-width="2.5"/></svg>',
  create(api) {
    api.setWorld(W, H);
    const me = api.me, isHost = api.isHost, solo = api.solo, P = api.players, fx = PG.FX();
    const S = { ph: 'play', hole: 0, t: 0, st: [0, 0], tot: [0, 0], done: [0, 0], card: [[], []] };
    const mkBall = i => { const h = HOLES[S.hole]; return { x: h.tee[0] + (i ? 14 : -14), y: h.tee[1], vx: 0, vy: 0, last: [h.tee[0], h.tee[1]], tx: 0, ty: 0, sink: 0 }; };
    const balls = [mkBall(0), mkBall(1)];
    balls.forEach(b => { b.tx = b.x; b.ty = b.y; });
    let my = { st: 0, done: 0 }, drag = null, aim = null, lastHole = 0, botT = 0, botPlan = null, botSt = 0, botDone = 0, holeShown = -1;
    const moving = b => Math.abs(b.vx) + Math.abs(b.vy) > 0.5;
    function myShot(a, pw) {
      const b = balls[me]; if (moving(b) || my.done) return;
      b.last = [b.x, b.y]; b.vx = Math.cos(a) * pw * 1100; b.vy = Math.sin(a) * pw * 1100;
      my.st++; api.tone(700, 0.05, 'triangle', 0.15, 300);
      if (isHost) S.st[me] = my.st;
    }
    function runBall(b, dt, i) {
      if (!moving(b)) return;
      for (let k = 0; k < 6; k++) {
        b.hit = 0; b.bump = 0;
        const r = simStep(b, HOLES[S.hole], dt / 6);
        if (b.bump) api.tone(900, 0.06, 'square', 0.06, 1400);
        if (r === 'water') { fx.burst(b.x, b.y, ['#bfe6ff', '#fff'], 14, { max: 140 }); api.sfx.splash(); b.x = b.last[0]; b.y = b.last[1]; b.vx = b.vy = 0; if (i === me) { my.st++; fx.text(b.x, b.y - 24, 'Água! +1', '#5cc8ff', 22); } else if (solo && i === 1) botSt++; return; }
        if (r === 'cup') { b.vx = b.vy = 0; b.x = HOLES[S.hole].cup[0]; b.y = HOLES[S.hole].cup[1]; b.sink = 1; cupFx(i); if (i === me) my.done = 1; else if (solo && i === 1) botDone = 1; return; }
      }
      if (i === me && !moving(b) && my.st >= MAXS && !my.done) { my.done = 1; fx.text(b.x, b.y - 24, 'Limite de tacadas', '#ffc94a', 20); }
    }
    function cupFx(i) {
      const h = HOLES[S.hole], st = i === me ? my.st : solo && i === 1 ? botSt : 0;
      api.sfx.ding(); fx.burst(h.cup[0], h.cup[1], [P[i].col, '#fff', '#ffc94a'], 30, { max: 240 });
      if (i === me) { const d = st - h.par, name = st === 1 ? 'Hole in one!' : d <= -2 ? 'Eagle!' : d === -1 ? 'Birdie!' : d === 0 ? 'No par!' : d === 1 ? 'Bogey' : '+' + d; fx.banner(name, st + (st === 1 ? ' tacada' : ' tacadas'), 1.8); }
    }
    function botAim() {
      const b = balls[1], h = HOLES[S.hole]; let best = null, bd = 1e9;
      for (let k = 0; k < 60; k++) {
        const a = Math.atan2(h.cup[1] - b.y, h.cup[0] - b.x) + (k < 20 ? rnd(-0.4, 0.4) : rnd(-Math.PI, Math.PI)), pw = rnd(0.2, 1);
        const s = { x: b.x, y: b.y, vx: Math.cos(a) * pw * 1100, vy: Math.sin(a) * pw * 1100 }; let res = '', n = 0;
        while (n++ < 900 && (Math.abs(s.vx) + Math.abs(s.vy) > 0.5)) { res = simStep(s, h, 1 / 120); if (res) break; }
        const d = res === 'cup' ? -100 : res === 'water' ? 1e6 : Math.hypot(s.x - h.cup[0], s.y - h.cup[1]);
        if (d < bd) { bd = d; best = [a + rnd(-0.06, 0.06), clamp(pw * rnd(0.86, 1.14), 0.1, 1)]; }
      }
      return best;
    }
    function hostLogic(dt) {
      if (S.ph === 'play') {
        S.st[0] = my.st; S.done[0] = my.done;
        if (solo) { S.st[1] = botSt; S.done[1] = botDone; }
        if (S.done[0] && S.done[1]) {
          S.card[0].push(S.st[0]); S.card[1].push(S.st[1]); S.tot[0] += S.st[0]; S.tot[1] += S.st[1];
          S.ph = 'card'; S.t = 3.6; api.fx('card', 0);
        }
      } else if (S.ph === 'card') {
        S.t -= dt;
        if (S.t <= 0) {
          if (S.hole + 1 >= NH) {
            S.ph = 'over';
            const w = S.tot[0] === S.tot[1] ? -1 : S.tot[0] < S.tot[1] ? 0 : 1;
            api.end({ winner: w, sub: 'Total de tacadas (menos é melhor)', big: S.tot[0] + ' × ' + S.tot[1] });
          } else { S.hole++; S.st = [0, 0]; S.done = [0, 0]; S.ph = 'play'; newHole(); api.fx('hole', S.hole); }
        }
      }
    }
    function newHole() { balls[0] = mkBall(0); balls[1] = mkBall(1); balls.forEach(b => { b.tx = b.x; b.ty = b.y; }); my = { st: 0, done: 0 }; botSt = 0; botDone = 0; botPlan = null; drag = null; aim = null; }
    function onFx(t, d) {
      if (t === 'card') api.sfx.coin();
      else if (t === 'hole') { if (!isHost) { S.hole = d; newHole(); } }
    }
    let courseCache = {};
    function courseCanvas(hi) {
      if (courseCache[hi]) return courseCache[hi];
      const h = HOLES[hi], cv = document.createElement('canvas'); cv.width = W * 2; cv.height = H * 2;
      const c = cv.getContext('2d'); c.scale(2, 2);
      c.fillStyle = '#2d7038'; c.fillRect(0, 0, W, H);
      for (let k = 0; k < 1400; k++) { c.fillStyle = Math.random() < 0.5 ? '#2a6833' : '#357f41'; c.fillRect(rnd(0, W), rnd(0, H), 2, rnd(3, 6)); }
      const [bx, by, bw, bh] = h.b;
      c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, bx - 14, by - 8, bw + 32, bh + 32, 18); c.fill();
      c.fillStyle = '#8a5a2b'; rr(c, bx - 16, by - 16, bw + 32, bh + 32, 18); c.fill();
      c.fillStyle = '#a9733f'; rr(c, bx - 16, by - 16, bw + 32, 8, 6); c.fill();
      c.save(); c.beginPath(); c.rect(bx, by, bw, bh); c.clip();
      c.fillStyle = '#5cc46a'; c.fillRect(bx, by, bw, bh);
      c.fillStyle = '#66cf74'; for (let x = bx - bh; x < bx + bw; x += 64) { c.beginPath(); c.moveTo(x, by); c.lineTo(x + 32, by); c.lineTo(x + 32 + bh, by + bh); c.lineTo(x + bh, by + bh); c.fill(); }
      const cg = c.createRadialGradient(h.cup[0], h.cup[1], 0, h.cup[0], h.cup[1], 90); cg.addColorStop(0, 'rgba(140,230,150,.55)'); cg.addColorStop(1, 'rgba(140,230,150,0)'); c.fillStyle = cg; c.fillRect(bx, by, bw, bh);
      for (const r of h.sand) {
        c.fillStyle = '#e8d29a'; rr(c, r[0], r[1], r[2], r[3], 26); c.fill();
        c.fillStyle = 'rgba(180,150,90,.4)'; for (let k = 0; k < r[2] * r[3] / 60; k++) c.fillRect(r[0] + rnd(6, r[2] - 6), r[1] + rnd(6, r[3] - 6), 2, 2);
        c.strokeStyle = 'rgba(160,130,70,.4)'; c.lineWidth = 2; rr(c, r[0], r[1], r[2], r[3], 26); c.stroke();
      }
      for (const r of h.water) { c.fillStyle = '#2f8fd6'; c.fillRect(r[0], r[1], r[2], r[3]); c.strokeStyle = '#8fd0ff'; c.lineWidth = 3; c.strokeRect(r[0] + 1.5, r[1] + 1.5, r[2] - 3, r[3] - 3); }
      c.restore();
      for (const r of h.walls) {
        c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(r[0] + 5, r[1] + 7, r[2], r[3]);
        c.fillStyle = '#8a5a2b'; c.fillRect(r[0], r[1], r[2], r[3]);
        c.fillStyle = '#a9733f'; c.fillRect(r[0], r[1], r[2], 6); c.fillRect(r[0], r[1], 5, r[3]);
        c.fillStyle = 'rgba(0,0,0,.15)'; for (let y = r[1] + 20; y < r[1] + r[3]; y += 24) c.fillRect(r[0], y, r[2], 2);
      }
      courseCache[hi] = cv; return cv;
    }
    function drawBall(c, b, i) {
      if (b.sink) return;
      c.fillStyle = 'rgba(0,0,0,.3)'; oval(c, b.x + 3, b.y + 4, BR, BR * 0.8);
      c.fillStyle = '#fff'; c.beginPath(); c.arc(b.x, b.y, BR, 0, 7); c.fill();
      c.strokeStyle = P[i].col; c.lineWidth = 3; c.stroke();
      c.fillStyle = 'rgba(0,0,0,.08)'; for (const [dx, dy] of [[-3, 2], [2, 3], [3, -2]]) { c.beginPath(); c.arc(b.x + dx, b.y + dy, 1.2, 0, 7); c.fill(); }
      c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(b.x - 3, b.y - 3, 2.5, 0, 7); c.fill();
    }
    function render(c) {
      const AT = api.AT, h = HOLES[S.hole];
      c.save(); fx.shakeIt(c);
      c.drawImage(courseCanvas(S.hole), 0, 0, W, H);
      for (const r of h.water) { c.save(); c.beginPath(); c.rect(r[0], r[1], r[2], r[3]); c.clip(); c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 2; for (let y = r[1] + 14; y < r[1] + r[3]; y += 22) { c.beginPath(); for (let x = r[0]; x <= r[0] + r[2]; x += 12) c.lineTo(x, y + Math.sin(x / 18 + AT * 3 + y) * 3); c.stroke(); } c.restore(); }
      for (const [x, y, r] of h.bump) {
        c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.arc(x + 4, y + 5, r, 0, 7); c.fill();
        c.fillStyle = '#ff5a4e'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r * 0.62, 0, 7); c.fill(); c.fillStyle = '#ff5a4e'; c.beginPath(); c.arc(x, y, r * 0.3, 0, 7); c.fill();
      }
      const [cx, cy] = h.cup;
      c.fillStyle = '#e8f7e8'; c.beginPath(); c.arc(cx, cy, 15, 0, 7); c.fill();
      c.fillStyle = '#10200f'; c.beginPath(); c.arc(cx, cy, 12, 0, 7); c.fill();
      c.fillStyle = '#d6d6d6'; c.fillRect(cx - 1.5, cy - 70, 3, 70);
      c.fillStyle = '#ff5a4e'; c.beginPath(); c.moveTo(cx + 1.5, cy - 70); for (let k = 0; k <= 8; k++) c.lineTo(cx + 1.5 + k * 4, cy - 70 + 8 + Math.sin(AT * 6 - k * 0.7) * 3 * k / 8 - k * 0.2); c.lineTo(cx + 1.5, cy - 50); c.closePath(); c.fill();
      c.fillStyle = '#fff'; c.font = F(700, 12); c.textAlign = 'center'; c.fillText(String(S.hole + 1), cx + 14, cy - 56);
      const b = balls[me];
      if (aim && !moving(b) && !my.done) {
        const len = 40 + aim[1] * 220;
        c.setLineDash([2, 9]); c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 4;
        c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x + Math.cos(aim[0]) * len, b.y + Math.sin(aim[0]) * len); c.stroke(); c.setLineDash([]);
        c.fillStyle = aim[1] > 0.75 ? '#ff5a4e' : aim[1] > 0.4 ? '#ffc94a' : '#fff';
        c.beginPath(); c.arc(b.x + Math.cos(aim[0]) * len, b.y + Math.sin(aim[0]) * len, 6, 0, 7); c.fill();
      }
      const o = me ? 0 : 1; c.globalAlpha = 0.8; drawBall(c, balls[o], o); c.globalAlpha = 1; drawBall(c, balls[me], me);
      fx.draw(c);
      c.fillStyle = 'rgba(8,14,30,.72)'; rr(c, 16, 14, 360, 70, 16); c.fill();
      c.textAlign = 'left'; c.font = F(700, 22); c.fillStyle = '#fff'; c.fillText('Buraco ' + (S.hole + 1) + ' de ' + NH, 32, 42);
      c.font = F(600, 16); c.fillStyle = '#ffc94a'; c.fillText('Par ' + h.par, 32, 68);
      const strokes = i => i === me ? my.st : S.st[i];
      for (let i = 0; i < 2; i++) {
        const x = 130 + i * 120;
        c.fillStyle = P[i].col; c.beginPath(); c.arc(x, 63, 6, 0, 7); c.fill();
        c.fillStyle = '#fff'; c.font = F(600, 15); c.fillText((i === me ? 'Você' : solo ? 'Bot' : api.name(i)).slice(0, 8) + ': ' + strokes(i) + ((i === me ? my.done : S.done[i]) ? ' ✓' : ''), x + 12, 68);
      }
      c.fillStyle = 'rgba(8,14,30,.72)'; rr(c, W - 236, 14, 220, 50, 16); c.fill();
      c.textAlign = 'center'; c.font = F(600, 16); c.fillStyle = '#fff'; c.fillText('Total: ' + S.tot[0] + ' × ' + S.tot[1], W - 126, 45);
      if (my.done && S.ph === 'play') { c.font = F(600, 18); c.fillStyle = '#fff'; outlined(c, 'Esperando ' + (solo ? 'o bot' : api.name(1 - me)) + ' terminar o buraco…', W / 2, H - 20, 4); }
      else if (!moving(b) && S.ph === 'play' && !aim) { c.font = F(600, 17); c.fillStyle = '#fff'; outlined(c, 'Arraste pra trás e solte pra tacar', W / 2, H - 20, 4); }
      if (S.ph === 'card') {
        c.fillStyle = 'rgba(8,14,30,.86)'; rr(c, W / 2 - 330, 170, 660, 300, 24); c.fill();
        c.textAlign = 'center'; c.font = F(700, 30); c.fillStyle = '#fff'; c.fillText('Placar dos buracos', W / 2, 220);
        const cols = NH + 2, cw = 600 / cols;
        c.font = F(600, 16);
        for (let k = 0; k < NH; k++) { c.fillStyle = '#b9cbe8'; c.fillText(String(k + 1), W / 2 - 300 + cw * (k + 1.5), 262); c.fillStyle = '#ffc94a'; c.fillText('par ' + HOLES[k].par, W / 2 - 300 + cw * (k + 1.5), 284); }
        c.fillStyle = '#b9cbe8'; c.fillText('Total', W / 2 - 300 + cw * (NH + 1.5), 262);
        for (let i = 0; i < 2; i++) {
          const y = 330 + i * 54;
          c.textAlign = 'left'; c.fillStyle = P[i].col; c.font = F(700, 17); c.fillText((i === me ? 'Você' : solo ? 'Bot' : api.name(i)).slice(0, 9), W / 2 - 300, y);
          c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = F(600, 18);
          for (let k = 0; k < NH; k++) c.fillText(S.card[i][k] != null ? String(S.card[i][k]) : '·', W / 2 - 300 + cw * (k + 1.5), y);
          c.font = F(700, 20); c.fillStyle = '#ffc94a'; c.fillText(String(S.tot[i]), W / 2 - 300 + cw * (NH + 1.5), y);
        }
      }
      fx.drawBanner(c, W, H, 300);
      c.restore();
    }
    newHole();
    return {
      update(dt) {
        if (!isHost && S.hole !== lastHole) { lastHole = S.hole; newHole(); }
        runBall(balls[me], dt, me);
        if (solo) {
          const bb = balls[1];
          runBall(bb, dt, 1);
          if (S.ph === 'play' && !moving(bb) && !botDone) {
            if (botSt >= MAXS) botDone = 1;
            else { botT += dt; if (botT > 1.2) { botT = 0; const pl = botAim(); bb.last = [bb.x, bb.y]; bb.vx = Math.cos(pl[0]) * pl[1] * 1100; bb.vy = Math.sin(pl[0]) * pl[1] * 1100; botSt++; } }
          }
        } else {
          const o = balls[1 - me], k = Math.min(1, dt * 16); o.x += (o.tx - o.x) * k; o.y += (o.ty - o.y) * k;
        }
        if (isHost) hostLogic(dt);
        fx.update(dt);
      },
      idle(dt) { fx.update(dt); },
      render,
      snap() { const b = balls[0]; return { ph: S.ph, ho: S.hole, t: Math.round(S.t * 10) / 10, st: S.st, tot: S.tot, dn: S.done, cd: S.card, p: [Math.round(b.x), Math.round(b.y), b.sink] }; },
      apply(s) {
        S.ph = s.ph; S.t = +s.t || 0; if (typeof s.ho === 'number') S.hole = s.ho; S.st = s.st || S.st; S.tot = s.tot || S.tot; S.done = s.dn || S.done; if (Array.isArray(s.cd)) S.card = s.cd;
        if (Array.isArray(s.p)) { const o = balls[0]; o.tx = s.p[0]; o.ty = s.p[1]; o.sink = s.p[2]; }
      },
      input() { const b = balls[1]; return [Math.round(b.x), Math.round(b.y), b.sink, my.st, my.done]; },
      onInput(i) { if (!Array.isArray(i)) return; const o = balls[1]; o.tx = +i[0]; o.ty = +i[1]; o.sink = i[2] ? 1 : 0; if (S.ph === 'play') { S.st[1] = i[3] | 0; S.done[1] = i[4] ? 1 : 0; } },
      onFx,
      onPointer(type, w) {
        const b = balls[me]; if (S.ph !== 'play' || moving(b) || my.done) { drag = null; return; }
        if (type === 'down') { drag = { sx: w.x, sy: w.y }; aim = null; }
        else if (type === 'move' && drag) { const dx = drag.sx - w.x, dy = drag.sy - w.y, l = Math.hypot(dx, dy); aim = l > 6 ? [Math.atan2(dy, dx), clamp(l / 240, 0, 1)] : null; }
        else if (type === 'up' && drag) { drag = null; if (aim && aim[1] > 0.03) myShot(aim[0], aim[1]); aim = null; }
        else if (type === 'cancel') { drag = null; aim = null; }
      },
    };
  },
});
})();
