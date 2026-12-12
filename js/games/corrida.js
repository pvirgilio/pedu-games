/* Corrida Turbo — corrida de carrinhos vista de cima, 3 voltas, com turbo na pista. */
(() => {
'use strict';
const { rnd, clamp, F, rr, oval, outlined } = PG.U;
const W = 1200, H = 700, TW = 104, LAPS = 3;
const CTRL = [[150, 560], [150, 300], [210, 150], [380, 105], [520, 170], [600, 300], [720, 320], [800, 190], [960, 110], [1090, 190], [1090, 380], [960, 450], [800, 450], [690, 560], [480, 620], [260, 630]];
function spline(pts, per) {
  const out = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(j => 0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  return out;
}
const PTS = spline(CTRL, 16), NP = PTS.length;
const TAN = PTS.map((p, i) => { const q = PTS[(i + 1) % NP], o = PTS[(i - 1 + NP) % NP], dx = q[0] - o[0], dy = q[1] - o[1], m = Math.hypot(dx, dy) || 1; return [dx / m, dy / m]; });
const PADS = [40, 118, 196];
const CAR_NAMES = ['Faísca', 'Trovão'];

function nearest(x, y, hint) {
  let best = -1, bd = 1e9;
  const scan = (a, b) => { for (let k = a; k <= b; k++) { const i = (k + NP) % NP, dx = PTS[i][0] - x, dy = PTS[i][1] - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = i; } } };
  if (hint >= 0) scan(hint - 25, hint + 25); else scan(0, NP - 1);
  if (bd > 140 * 140) scan(0, NP - 1);
  return [best, Math.sqrt(bd)];
}
let trackCanvas = null;
function buildTrack() {
  if (trackCanvas) return trackCanvas;
  const cv = document.createElement('canvas'); cv.width = W * 2; cv.height = H * 2;
  const c = cv.getContext('2d'); c.scale(2, 2);
  c.fillStyle = '#3e9a49'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#46a552'; for (let k = -H; k < W; k += 70) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + 35, 0); c.lineTo(k + 35 + H, H); c.lineTo(k + H, H); c.fill(); }
  const path = () => { c.beginPath(); PTS.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); };
  c.lineJoin = 'round'; c.lineCap = 'round';
  path(); c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = TW + 40; c.stroke();
  path(); c.strokeStyle = '#e8463a'; c.lineWidth = TW + 22; c.stroke();
  path(); c.setLineDash([16, 16]); c.strokeStyle = '#ffffff'; c.lineWidth = TW + 22; c.stroke(); c.setLineDash([]);
  path(); c.strokeStyle = '#3a404d'; c.lineWidth = TW; c.stroke();
  for (let k = 0; k < 2600; k++) { const p = PTS[Math.floor(Math.random() * NP)], a = rnd(0, 6.28), r = rnd(0, TW / 2 - 4); c.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.08)'; c.fillRect(p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, 2, 2); }
  path(); c.setLineDash([20, 24]); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 3; c.stroke(); c.setLineDash([]);
  const [sx, sy] = PTS[0], [tx, ty] = TAN[0], nx = -ty, ny = tx;
  c.save(); c.translate(sx, sy); c.rotate(Math.atan2(ty, tx));
  for (let i = 0; i < 2; i++) for (let j = -6; j < 6; j++) { c.fillStyle = (i + j) % 2 ? '#fff' : '#111'; c.fillRect(-8 + i * 8, j * TW / 12, 8, TW / 12); }
  c.restore();
  for (const pi of PADS) {
    const [px, py] = PTS[pi], [ax, ay] = TAN[pi];
    c.save(); c.translate(px, py); c.rotate(Math.atan2(ay, ax));
    c.fillStyle = '#ffc94a'; rr(c, -22, -26, 44, 52, 8); c.fill();
    c.strokeStyle = '#e86a00'; c.lineWidth = 5; c.lineCap = 'round';
    for (const o of [-10, 4]) { c.beginPath(); c.moveTo(o, -14); c.lineTo(o + 10, 0); c.lineTo(o, 14); c.stroke(); }
    c.restore();
  }
  c.save(); c.translate(sx - nx * (TW / 2 + 48), sy - ny * (TW / 2 + 48));
  c.fillStyle = '#5b6474'; rr(c, -26, -110, 52, 220, 8); c.fill();
  for (let k = 0; k < 90; k++) { c.fillStyle = ['#ff6b81', '#ffc94a', '#6aa8ff', '#fff', '#4fd1c5'][k % 5]; c.beginPath(); c.arc(rnd(-18, 18), rnd(-100, 100), 4, 0, 7); c.fill(); }
  c.fillStyle = '#e8463a'; rr(c, -30, -118, 60, 14, 6); c.fill();
  c.restore();
  let trees = 0;
  for (let k = 0; k < 600 && trees < 46; k++) {
    const x = rnd(20, W - 20), y = rnd(20, H - 20), [, d] = nearest(x, y, -1);
    if (d < TW / 2 + 46) continue;
    if (Math.hypot(x - (sx - nx * 100), y - (sy - ny * 100)) < 140) continue;
    trees++;
    const r = rnd(14, 26);
    c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.arc(x + 6, y + 8, r, 0, 7); c.fill();
    c.fillStyle = '#23703a'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.fillStyle = '#2f8a46'; c.beginPath(); c.arc(x - r * 0.25, y - r * 0.25, r * 0.65, 0, 7); c.fill();
    c.fillStyle = '#3ea35a'; c.beginPath(); c.arc(x - r * 0.4, y - r * 0.4, r * 0.3, 0, 7); c.fill();
  }
  for (let k = 0; k < 40; k++) { const x = rnd(0, W), y = rnd(0, H), [, d] = nearest(x, y, -1); if (d < TW / 2 + 20) continue; c.fillStyle = ['#ffe066', '#fff', '#ff9fb2'][k % 3]; for (let j = 0; j < 5; j++) { c.beginPath(); c.arc(x + rnd(-8, 8), y + rnd(-8, 8), 2.2, 0, 7); c.fill(); } }
  trackCanvas = cv; return cv;
}

PG.register({
  id: 'corrida', cat: 'esporte', isNew: true, name: 'Corrida Turbo', tag: 'Corrida · 3 voltas', color: '#ff9f43', solo: true, landscape: true,
  desc: 'Carrinhos numa pista com curvas e turbos. Fique no asfalto e cruze a linha primeiro.',
  icon: '<svg viewBox="0 0 64 64"><rect x="8" y="22" width="48" height="22" rx="9" fill="#fff" stroke="#1b0a16" stroke-width="3"/><rect x="24" y="16" width="20" height="12" rx="4" fill="#6aa8ff" stroke="#1b0a16" stroke-width="3"/><circle cx="18" cy="46" r="6" fill="#1b0a16"/><circle cx="46" cy="46" r="6" fill="#1b0a16"/><path d="M4 30h-0M2 36h6" stroke="#1b0a16" stroke-width="3" stroke-linecap="round"/></svg>',
  create(api) {
    api.setWorld(W, H);
    const me = api.me, isHost = api.isHost, solo = api.solo, P = api.players, fx = PG.FX();
    const track = buildTrack();
    const skid = document.createElement('canvas'); skid.width = W; skid.height = H; const sk = skid.getContext('2d');
    const [sx, sy] = PTS[NP - 4], [tx, ty] = TAN[0], nx = -ty, ny = tx, ang0 = Math.atan2(ty, tx);
    function newCar(i) { const off = (i ? 1 : -1) * 24; return { x: sx + nx * off, y: sy + ny * off, a: ang0, v: 0, lap: -1, best: NP - 4, idx: NP - 4, boost: 0, fin: 0, tx: 0, ty: 0, ta: ang0, off: false }; }
    const cars = [newCar(0), newCar(1)];
    cars.forEach(c => { c.tx = c.x; c.ty = c.y; });
    const S = { ph: 'count', t: 3.4, rt: 0 };
    let lastCnt = 4, puffT = 0;
    const hold = PG.pad([
      { id: 'l', label: '◀', aria: 'Virar pra esquerda', style: { left: '14px', bottom: '74px' } },
      { id: 'r', label: '▶', aria: 'Virar pra direita', style: { left: '110px', bottom: '74px' } },
      { id: 'b', label: 'Freio', style: { right: '14px', bottom: '74px' } },
    ]);
    function controls() {
      const k = api.keys;
      let gas = k.w || k.arrowup, br = k.s || k.arrowdown || hold.b, st = 0;
      if (k.a || k.arrowleft || hold.l) st -= 1; if (k.d || k.arrowright || hold.r) st += 1;
      if (api.touch && !br) gas = true;
      return { gas: !!gas, br: !!br, st };
    }
    function physics(c, inp, dt, other) {
      const [idx, d] = nearest(c.x, c.y, c.idx); c.idx = idx;
      const onTrack = d <= TW / 2 + 6; c.off = !onTrack;
      if (onTrack && PADS.some(p => Math.abs(p - idx) < 3)) { if (c.boost <= 0.2) { api.sfx.whoosh(); fx.burst(c.x, c.y, ['#ffc94a', '#ff9f43'], 12); } c.boost = 1.1; }
      c.boost -= dt;
      const maxV = c.boost > 0 ? 560 : onTrack ? 410 : 165;
      if (inp.gas) c.v += (c.boost > 0 ? 700 : 360) * dt;
      if (inp.br) c.v -= 620 * dt;
      c.v -= c.v * (onTrack ? 0.5 : 2.4) * dt;
      if (c.v > maxV) c.v -= (c.v - maxV) * 4 * dt;
      c.v = Math.max(-130, c.v);
      const steer = inp.st * 2.7 * clamp(c.v / 220, -1, 1);
      c.a += steer * dt;
      c.x += Math.cos(c.a) * c.v * dt; c.y += Math.sin(c.a) * c.v * dt;
      c.x = clamp(c.x, 12, W - 12); c.y = clamp(c.y, 12, H - 12);
      if (other) {
        const dx = c.x - other.x, dy = c.y - other.y, dd = Math.hypot(dx, dy);
        if (dd < 32 && dd > 0) { c.x += dx / dd * (32 - dd) * 0.6; c.y += dy / dd * (32 - dd) * 0.6; c.v *= 0.96; }
      }
      if (Math.abs(inp.st) && Math.abs(c.v) > 300) {
        sk.fillStyle = 'rgba(20,20,25,.18)';
        for (const s of [-1, 1]) { const wx = c.x - Math.cos(c.a) * 12 - Math.sin(c.a) * 8 * s, wy = c.y - Math.sin(c.a) * 12 + Math.cos(c.a) * 8 * s; sk.fillRect(wx - 2, wy - 2, 4, 4); }
      }
      if (c.off && Math.abs(c.v) > 60 && Math.random() < 0.5) fx.burst(c.x, c.y, '#a8865a', 1, { min: 20, max: 60, lmax: 0.5 });
      if (S.ph === 'race' && !c.fin) {
        if (idx > c.best && idx - c.best < 20) c.best = idx;
        if (c.best >= NP - 18 && idx < 18 && idx >= 0) {
          c.lap++; c.best = idx;
          if (c.lap >= LAPS) c.fin = Math.max(0.01, S.rt);
          return c.lap;
        }
      }
      return 0;
    }
    function bot(c, dt) {
      const [idx] = nearest(c.x, c.y, c.idx), tg = PTS[(idx + 9) % NP];
      let want = Math.atan2(tg[1] - c.y, tg[0] - c.x), diff = ((want - c.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      return { gas: !(Math.abs(diff) > 0.7 && c.v > 260), br: Math.abs(diff) > 1.1 && c.v > 300, st: clamp(diff * 2.2, -1, 1) * (c.v > 390 ? 0.95 : 1) };
    }
    const progress = c => c.lap * NP + c.best;
    function standing(i) { const o = 1 - i; if (cars[i].fin && cars[o].fin) return cars[i].fin <= cars[o].fin ? 1 : 2; if (cars[i].fin) return 1; if (cars[o].fin) return 2; return progress(cars[i]) >= progress(cars[o]) ? 1 : 2; }
    const fmt = t => { const m = Math.floor(t / 60), s = (t % 60).toFixed(1); return (m ? m + ':' + (s < 10 ? '0' : '') : '') + s + 's'; };
    function hostFlow(dt) {
      if (S.ph === 'count') {
        S.t -= dt; const n = Math.ceil(S.t);
        if (n !== lastCnt && n >= 0) { lastCnt = n; if (n > 0 && n <= 3) api.fx('cnt', n); }
        if (S.t <= 0) { S.ph = 'race'; api.fx('go', 0); }
      } else if (S.ph === 'race') {
        S.rt += dt;
        const f = cars.map(c => c.fin);
        if (f[0] || f[1]) {
          const w = f[0] && f[1] ? (f[0] <= f[1] ? 0 : 1) : f[0] ? 0 : 1;
          S.ph = 'over'; api.fx('fin', w);
          api.end({ winner: w, sub: 'Tempo de ' + (w === 0 ? api.name(0) : api.name(1)), big: fmt(cars[w].fin), unit: LAPS + ' voltas' });
        }
      }
    }
    function onFx(t, d) {
      if (t === 'cnt') { api.tone(440, 0.2, 'square', 0.08); lastCnt = d; }
      else if (t === 'go') { api.tone(880, 0.4, 'square', 0.1); fx.banner('JÁ!', '', 0.9); }
      else if (t === 'lap') { const [i, l] = d; if (i === me && l < LAPS) { api.sfx.ding(); fx.banner(l >= LAPS - 1 ? 'Última volta!' : 'Volta ' + (l + 1), '', 1.3); } }
      else if (t === 'fin') { fx.burst(PTS[0][0], PTS[0][1], [P[d].col, '#fff', '#ffc94a'], 60, { max: 380 }); }
    }
    function drawCar(c, car, i) {
      const col = P[i].col;
      c.save(); c.translate(car.x, car.y); c.rotate(car.a);
      if (car.boost > 0) { c.fillStyle = 'rgba(255,170,40,.85)'; c.beginPath(); c.moveTo(-18, -5); c.lineTo(-34 - Math.random() * 14, 0); c.lineTo(-18, 5); c.fill(); }
      c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, -17, -9, 38, 22, 7); c.fill();
      c.fillStyle = '#16181d';
      for (const [wx, wy] of [[-11, -11], [9, -11], [-11, 7], [9, 7]]) rr(c, wx, wy, 9, 4, 2), c.fill();
      c.fillStyle = col; rr(c, -19, -9, 38, 18, 7); c.fill();
      c.fillStyle = 'rgba(0,0,0,.2)'; rr(c, -19, 3, 38, 6, 4); c.fill();
      c.fillStyle = '#1d3a63'; rr(c, -2, -7, 10, 14, 3); c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)'; rr(c, -12, -7, 9, 14, 3); c.fill();
      c.fillStyle = '#1b1d22'; c.fillRect(-21, -9, 4, 18);
      c.fillStyle = '#ffe9a8'; c.fillRect(17, -7, 3, 4); c.fillRect(17, 3, 3, 4);
      c.fillStyle = '#fff'; c.font = F(700, 10); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(i + 1), -8, 1);
      c.restore();
      c.font = F(600, 14); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#fff';
      outlined(c, i === me ? 'Você' : api.name(i), car.x, car.y - 22, 4);
    }
    function render(c) {
      c.save(); fx.shakeIt(c);
      c.drawImage(track, 0, 0, W, H); c.drawImage(skid, 0, 0);
      const o = me ? 0 : 1; drawCar(c, cars[o], o); drawCar(c, cars[me], me);
      fx.draw(c);
      const my = cars[me], pos = standing(me);
      c.fillStyle = 'rgba(8,14,30,.72)'; rr(c, 14, 14, 250, 92, 16); c.fill();
      c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      c.font = F(700, 46); c.fillStyle = pos === 1 ? '#ffc94a' : '#cfd8e8'; c.fillText(pos + 'º', 28, 68);
      c.font = F(600, 18); c.fillStyle = '#fff'; c.fillText('Volta ' + clamp(my.lap + 1, 1, LAPS) + '/' + LAPS, 112, 46);
      c.fillStyle = '#b9cbe8'; c.fillText(fmt(S.rt), 112, 74);
      if (my.off && S.ph === 'race') { c.textAlign = 'center'; c.font = F(700, 22); c.fillStyle = '#ffc94a'; outlined(c, 'Volta pro asfalto!', W / 2, 92, 5); }
      if (S.ph === 'count') {
        const n = Math.ceil(S.t), x0 = W / 2 - 90, y0 = 200;
        c.fillStyle = '#1b1d22'; rr(c, x0, y0, 180, 70, 18); c.fill();
        for (let k = 0; k < 3; k++) { const on = 3 - k >= n && n <= 3; c.fillStyle = on ? '#ff3b30' : '#3a2020'; c.beginPath(); c.arc(x0 + 34 + k * 56, y0 + 35, 22, 0, 7); c.fill(); }
      }
      fx.drawBanner(c, W, H, 260);
      c.restore();
    }
    let lastLap = 0;
    return {
      update(dt) {
        const myCar = cars[me], other = cars[1 - me];
        if (isHost) hostFlow(dt);
        const go = S.ph === 'race' && !myCar.fin;
        const lap = physics(myCar, go ? controls() : { gas: false, br: true, st: 0 }, dt, other);
        if (lap) { if (isHost) api.fx('lap', [me, lap]); else onFx('lap', [me, lap]); }
        if (solo) {
          const b = cars[1], l = physics(b, S.ph === 'race' && !b.fin ? bot(b, dt) : { gas: false, br: true, st: 0 }, dt, cars[0]);
          if (l && lastLap !== l) lastLap = l;
        } else {
          const k = Math.min(1, dt * 14);
          other.x += (other.tx - other.x) * k; other.y += (other.ty - other.y) * k;
          other.a += (((other.ta - other.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * k;
        }
        if (!isHost && S.ph === 'race') S.rt += dt;
        puffT += dt; if (puffT > 0.08) { puffT = 0; for (const car of cars) if (Math.abs(car.v) > 80) fx.burst(car.x - Math.cos(car.a) * 20, car.y - Math.sin(car.a) * 20, 'rgba(220,220,230,.5)', 1, { min: 10, max: 30, lmax: 0.5, smin: 4, smax: 8 }); }
        fx.update(dt);
      },
      idle(dt) { fx.update(dt); },
      render,
      snap() { const c = cars[0], R = Math.round; return { ph: S.ph, t: Math.round(S.t * 10) / 10, rt: Math.round(S.rt * 10) / 10, c: [R(c.x), R(c.y), Math.round(c.a * 100) / 100, R(c.v), c.lap, c.best, c.fin, c.boost > 0 ? 1 : 0] }; },
      apply(s) {
        S.ph = s.ph; S.t = +s.t || 0; if (Math.abs(S.rt - s.rt) > 0.5 || S.ph !== 'race') S.rt = +s.rt || 0;
        if (Array.isArray(s.c)) { const o = cars[0]; [o.tx, o.ty, o.ta, o.v, o.lap, o.best, o.fin] = s.c.map(Number); o.boost = s.c[7] ? 0.2 : 0; }
      },
      input() { const c = cars[1], R = Math.round; return [R(c.x), R(c.y), Math.round(c.a * 100) / 100, R(c.v), c.lap, c.best, c.fin, c.boost > 0 ? 1 : 0]; },
      onInput(i) { if (!Array.isArray(i)) return; const o = cars[1]; [o.tx, o.ty, o.ta, o.v, o.lap, o.best] = i.slice(0, 6).map(Number); o.fin = +i[6] || 0; o.boost = i[7] ? 0.2 : 0; },
      onFx,
    };
  },
});
})();
