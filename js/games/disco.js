/* Disco Maluco — hóquei de mesa: cada um defende seu gol. Primeiro a 7 vence. */
(() => {
'use strict';
const { rnd, clamp, F, rr, oval, outlined } = PG.U;
const W = 1200, H = 700, L = 40, RT = 1160, T = 40, B = 660, GY0 = H / 2 - 115, GY1 = H / 2 + 115;
const PR = 24, MR = 40, WIN = 7, MAXV = 1500;

PG.register({
  id: 'disco', cat: 'esporte', name: 'Disco Maluco', tag: 'Disputa · reflexo', color: '#4fd1c5', solo: true, landscape: true,
  desc: 'Hóquei de mesa: rebata o disco e faça gol no outro. Quem chegar a 7 primeiro leva.',
  icon: '<svg viewBox="0 0 64 64"><rect x="6" y="12" width="52" height="40" rx="8" fill="#e8fbf8" stroke="#1b0a16" stroke-width="3"/><line x1="32" y1="12" x2="32" y2="52" stroke="#1b0a16" stroke-width="2" stroke-dasharray="3 3"/><circle cx="20" cy="32" r="9" fill="#ff6b81" stroke="#1b0a16" stroke-width="3"/><circle cx="40" cy="27" r="6" fill="#1b0a16"/><path d="M47 22l6-4M48 28h7" stroke="#1b0a16" stroke-width="3" stroke-linecap="round"/></svg>',
  create(api) {
    api.setWorld(W, H);
    const me = api.me, isHost = api.isHost, solo = api.solo, P = api.players;
    const S = { ph: 'play', t: 0, sc: [0, 0], pk: { x: W / 2, y: H / 2, vx: 0, vy: 0, sx: W / 2, sy: H / 2, at: 0 }, m: [mk(0), mk(1)] };
    function mk(i) { const x = i ? W - 200 : 200; return { x, y: H / 2, vx: 0, vy: 0, tx: x, ty: H / 2 }; }
    const tgt = { x: S.m[me].x, y: S.m[me].y };
    let trail = [], parts = [], banner = null, shake = 0, hitCd = 0, wallCd = 0, started = false;

    const side = i => i === 0 ? [L + MR, W / 2 - MR] : [W / 2 + MR, RT - MR];
    function moveTo(m, tx, ty, i, dt, vmax) {
      const [x0, x1] = side(i);
      tx = clamp(tx, x0, x1); ty = clamp(ty, T + MR, B - MR);
      const dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy), st = Math.min(d, vmax * dt);
      const ox = m.x, oy = m.y;
      if (d > 0) { m.x += dx / d * st; m.y += dy / d * st; }
      const k = Math.min(1, dt * 30);
      if (dt > 0) { m.vx += ((m.x - ox) / dt - m.vx) * k; m.vy += ((m.y - oy) / dt - m.vy) * k; }
    }
    function myTarget(dt) {
      const k = api.keys; let x = 0, y = 0;
      if (k.a || k.arrowleft) x--; if (k.d || k.arrowright) x++;
      if (k.w || k.arrowup) y--; if (k.s || k.arrowdown) y++;
      if (x || y) { const m = S.m[me], n = Math.hypot(x, y); tgt.x = m.x + x / n * 70; tgt.y = m.y + y / n * 70; }
    }
    function bot(dt) {
      const p = S.pk, m = S.m[1]; let tx, ty;
      if (p.x > W / 2 - 30) {
        if (p.x > m.x - 8) { tx = p.x + 50; ty = p.y + (p.y < H / 2 ? 70 : -70); }
        else { tx = p.x + 30; ty = p.y + (p.y - H / 2) * 0.15; }
      } else { tx = RT - 130; ty = H / 2 + (p.y - H / 2) * 0.7; }
      moveTo(m, tx, ty, 1, dt, 820);
    }
    function goal(scorer) {
      S.sc[scorer]++;
      api.fx('goal', [scorer, S.sc[0], S.sc[1]]);
      if (S.sc[scorer] >= WIN) { S.ph = 'over'; api.end({ winner: scorer, sub: 'Placar final', big: S.sc[0] + ' × ' + S.sc[1] }); return; }
      S.ph = 'goal'; S.t = 1.6; S.next = 1 - scorer;
    }
    function phys(dt) {
      const p = S.pk;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const f = Math.pow(0.6, dt); p.vx *= f; p.vy *= f;
      const inMouth = p.y > GY0 && p.y < GY1;
      if (p.x < L + PR || p.x > RT - PR) {
        if (inMouth) { p.y = clamp(p.y, GY0 + PR * 0.6, GY1 - PR * 0.6); if (p.x < L - PR) return goal(1); if (p.x > RT + PR) return goal(0); }
        else if (p.x < L + PR) { p.x = L + PR; p.vx = Math.abs(p.vx) * 0.9; wall(); }
        else { p.x = RT - PR; p.vx = -Math.abs(p.vx) * 0.9; wall(); }
      }
      if (p.y < T + PR) { p.y = T + PR; p.vy = Math.abs(p.vy) * 0.9; wall(); }
      if (p.y > B - PR) { p.y = B - PR; p.vy = -Math.abs(p.vy) * 0.9; wall(); }
      for (const m of S.m) {
        const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy);
        if (d >= MR + PR || d === 0) continue;
        const nx = dx / d, ny = dy / d;
        p.x = m.x + nx * (MR + PR); p.y = m.y + ny * (MR + PR);
        const vn = (p.vx - m.vx) * nx + (p.vy - m.vy) * ny;
        if (vn < 0) { p.vx -= 1.9 * vn * nx; p.vy -= 1.9 * vn * ny; }
        const sp = Math.hypot(p.vx, p.vy); if (sp > MAXV) { p.vx *= MAXV / sp; p.vy *= MAXV / sp; }
        if (hitCd <= 0) { hitCd = 0.08; api.fx('hit', Math.round(sp)); }
      }
    }
    function wall() { if (wallCd <= 0) { wallCd = 0.06; api.fx('wall', 0); } }
    function hostStep(dt) {
      hitCd -= dt; wallCd -= dt;
      if (!started) { started = true; api.fx('start', 0); }
      myTarget(dt);
      moveTo(S.m[0], tgt.x, tgt.y, 0, dt, 1700);
      if (solo) bot(dt);
      else { const m = S.m[1], ox = m.x, oy = m.y, k = Math.min(1, dt * 22); m.x += (m.tx - m.x) * k; m.y += (m.ty - m.y) * k; if (dt > 0) { m.vx += ((m.x - ox) / dt - m.vx) * 0.5; m.vy += ((m.y - oy) / dt - m.vy) * 0.5; } }
      if (S.ph === 'goal') {
        S.t -= dt;
        if (S.t <= 0) { const p = S.pk; p.x = S.next === 0 ? W / 2 - 170 : W / 2 + 170; p.y = H / 2 + rnd(-60, 60); p.vx = p.vy = 0; S.ph = 'play'; trail = []; }
      } else if (S.ph === 'play') { for (let i = 0; i < 4; i++) { phys(dt / 4); if (S.ph !== 'play') break; } }
    }
    function guestStep(dt) {
      myTarget(dt);
      moveTo(S.m[1], tgt.x, tgt.y, 1, dt, 1700);
      const m = S.m[0], k = Math.min(1, dt * 18); m.x += (m.tx - m.x) * k; m.y += (m.ty - m.y) * k;
      const p = S.pk, age = Math.min(0.15, (performance.now() - p.at) / 1000);
      const px = p.sx + p.vx * age, py = p.sy + p.vy * age, kp = Math.min(1, dt * 25);
      if (Math.hypot(px - p.x, py - p.y) > 150) { p.x = px; p.y = py; } else { p.x += (px - p.x) * kp; p.y += (py - p.y) * kp; }
    }
    function fxLocal(t, d) {
      if (t === 'hit') { const s = +d || 0; api.tone(300 + Math.min(s, 1500) * 0.5, 0.07, 'triangle', 0.16, 180); if (s > 900) shake = 5; burst(S.pk.x, S.pk.y, '#ffffff', 5); }
      else if (t === 'wall') api.tone(520, 0.04, 'square', 0.04, 400);
      else if (t === 'start') { banner = { t: 'Valendo!', s: 'Quem fizer ' + WIN + ' gols primeiro vence', a: 0, l: 2 }; api.sfx.ding(); }
      else if (t === 'goal') {
        const [sc, a, b] = Array.isArray(d) ? d : [0, 0, 0];
        S.sc = [a, b];
        const who = solo ? (sc === 0 ? 'Seu gol!' : 'Gol do bot') : sc === me ? 'Gooool!' : 'Gol de ' + api.name(sc);
        banner = { t: who, s: a + ' × ' + b, a: 0, l: 1.6 }; shake = 14;
        api.sfx.boom(); if (sc === me) api.sfx.win();
        burst(sc === 0 ? RT - 20 : L + 20, H / 2, P[sc].col, 50);
      }
    }
    function burst(x, y, col, n) {
      for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), s = rnd(80, 420); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, l: rnd(0.4, 1), c: col, s: rnd(3, 8) }); }
    }
    function updFx(dt) {
      for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92; }
      parts = parts.filter(p => p.t < p.l);
      if (banner) { banner.a += dt; if (banner.a > banner.l) banner = null; }
      shake = Math.max(0, shake - dt * 40);
      if (S.ph === 'play') { trail.push([S.pk.x, S.pk.y]); if (trail.length > 12) trail.shift(); } else trail = [];
    }
    function render(c) {
      const AT = api.AT, sx = shake ? (Math.random() - 0.5) * shake : 0, sy = shake ? (Math.random() - 0.5) * shake : 0;
      c.save(); c.translate(sx, sy);
      c.fillStyle = '#0b2328'; c.fillRect(-20, -20, W + 40, H + 40);
      c.fillStyle = '#123a40'; rr(c, L - 18, T - 18, RT - L + 36, B - T + 36, 40); c.fill();
      c.fillStyle = '#e4f7f4'; rr(c, L, T, RT - L, B - T, 26); c.fill();
      c.fillStyle = 'rgba(18,58,64,.07)';
      for (let x = L + 30; x < RT; x += 40) for (let y = T + 30; y < B; y += 40) c.fillRect(x, y, 3, 3);
      c.lineWidth = 6;
      c.strokeStyle = P[0].col; c.globalAlpha = 0.5; c.beginPath(); c.arc(L, H / 2, 150, -Math.PI / 2, Math.PI / 2); c.stroke();
      c.strokeStyle = P[1].col; c.beginPath(); c.arc(RT, H / 2, 150, Math.PI / 2, Math.PI * 1.5); c.stroke();
      c.globalAlpha = 1; c.strokeStyle = '#9cc8c4'; c.lineWidth = 5;
      c.beginPath(); c.moveTo(W / 2, T); c.lineTo(W / 2, B); c.stroke();
      c.beginPath(); c.arc(W / 2, H / 2, 90, 0, 7); c.stroke();
      c.font = F(700, 130); c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = P[0].col; c.globalAlpha = 0.28; c.fillText(String(S.sc[0]), W / 2 - 170, H / 2 + 6);
      c.fillStyle = P[1].col; c.fillText(String(S.sc[1]), W / 2 + 170, H / 2 + 6);
      c.globalAlpha = 1; c.textBaseline = 'alphabetic';
      for (const [i, x] of [[0, L - 18], [1, RT]]) {
        c.fillStyle = '#081a1d'; rr(c, x, GY0, 18, GY1 - GY0, 6); c.fill();
        c.save(); c.shadowColor = P[i].col; c.shadowBlur = 20; c.fillStyle = P[i].col; c.fillRect(i ? RT - 4 : L, GY0, 4, GY1 - GY0); c.restore();
      }
      if (S.ph === 'play' || !isHost) {
        trail.forEach(([x, y], k) => { c.globalAlpha = k / trail.length * 0.25; c.fillStyle = '#1b0a16'; c.beginPath(); c.arc(x, y, PR * (0.4 + 0.6 * k / trail.length), 0, 7); c.fill(); });
        c.globalAlpha = 1;
        if (S.ph === 'play') {
          const p = S.pk;
          c.fillStyle = 'rgba(0,0,0,.18)'; oval(c, p.x + 4, p.y + 6, PR, PR);
          c.fillStyle = '#1b0a16'; c.beginPath(); c.arc(p.x, p.y, PR, 0, 7); c.fill();
          c.strokeStyle = '#ffc94a'; c.lineWidth = 4; c.beginPath(); c.arc(p.x, p.y, PR * 0.62, 0, 7); c.stroke();
        }
      }
      for (let i = 0; i < 2; i++) {
        const m = S.m[i], col = P[i].col;
        c.fillStyle = 'rgba(0,0,0,.2)'; oval(c, m.x + 5, m.y + 8, MR, MR);
        c.fillStyle = col; c.beginPath(); c.arc(m.x, m.y, MR, 0, 7); c.fill();
        c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 4; c.beginPath(); c.arc(m.x, m.y, MR - 2, 0, 7); c.stroke();
        c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(m.x, m.y, MR * 0.5, 0, 7); c.fill();
        c.fillStyle = col; c.beginPath(); c.arc(m.x, m.y, MR * 0.32, 0, 7); c.fill();
        c.font = F(600, 15); c.textAlign = 'center'; c.fillStyle = '#1b0a16';
        c.fillText(i === me ? 'Você' : api.name(i), m.x, m.y + MR + 20);
      }
      for (const p of parts) { c.globalAlpha = Math.max(0, 1 - p.t / p.l); c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.s, 0, 7); c.fill(); }
      c.globalAlpha = 1;
      c.font = F(600, 18); c.fillStyle = '#e4f7f4'; c.textAlign = 'left'; outlined(c, api.name(0), L, 28, 4);
      c.textAlign = 'right'; outlined(c, api.name(1), RT, 28, 4);
      if (banner) {
        const a = Math.max(0, Math.min(1, banner.a * 5, (banner.l - banner.a) * 3));
        c.globalAlpha = a; c.textAlign = 'center'; c.font = F(700, 72); c.fillStyle = '#fff'; outlined(c, banner.t, W / 2, H / 2 - 20, 8);
        if (banner.s) { c.font = F(600, 28); c.fillStyle = '#ffc94a'; outlined(c, banner.s, W / 2, H / 2 + 26, 6); }
        c.globalAlpha = 1;
      }
      if (AT < 0) c.fillText('', 0, 0);
      c.restore();
    }
    return {
      update(dt) { if (isHost) hostStep(dt); else guestStep(dt); updFx(dt); },
      idle(dt) { updFx(dt); },
      render,
      snap() { const R = Math.round, p = S.pk, m = S.m[0]; return { ph: S.ph, sc: S.sc, p: [R(p.x), R(p.y), R(p.vx), R(p.vy)], m: [R(m.x), R(m.y)] }; },
      apply(s) {
        S.ph = ['play', 'goal', 'over'].includes(s.ph) ? s.ph : 'play';
        if (Array.isArray(s.sc)) S.sc = [s.sc[0] | 0, s.sc[1] | 0];
        if (Array.isArray(s.p)) { const p = S.pk; p.sx = +s.p[0]; p.sy = +s.p[1]; p.vx = +s.p[2]; p.vy = +s.p[3]; p.at = performance.now(); }
        if (Array.isArray(s.m)) { S.m[0].tx = +s.m[0]; S.m[0].ty = +s.m[1]; }
      },
      input() { const m = S.m[1]; return { x: Math.round(m.x), y: Math.round(m.y) }; },
      onInput(i) { if (i && typeof i.x === 'number' && typeof i.y === 'number') { const m = S.m[1]; m.tx = clamp(i.x, W / 2, RT); m.ty = clamp(i.y, T, B); } },
      onFx: fxLocal,
      onPointer(type, w) {
        if (type === 'move' && w.pt !== 'mouse' && !w.buttons) return;
        if (type === 'down' || type === 'move') { tgt.x = w.x; tgt.y = w.y; }
      },
    };
  },
});
})();
