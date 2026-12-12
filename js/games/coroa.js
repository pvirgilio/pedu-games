/* Rei da Coroa — plataforma nos telhados: fique com a coroa. Pule na cabeça do outro ou dê um dash pra roubar. */
(() => {
'use strict';
const { rnd, clamp, F, rr, oval, outlined } = PG.U;
const W = 1200, H = 700, R = 18, GOAL = 30, GRAV = 2100;
const PLAT = [
  { x: 0, y: 640, w: 320, solid: 1 }, { x: 400, y: 640, w: 400, solid: 1 }, { x: 880, y: 640, w: 320, solid: 1 },
  { x: 110, y: 515, w: 170 }, { x: 515, y: 500, w: 170 }, { x: 920, y: 515, w: 170 },
  { x: 290, y: 385, w: 180 }, { x: 730, y: 385, w: 180 },
  { x: 60, y: 265, w: 150 }, { x: 990, y: 265, w: 150 }, { x: 510, y: 245, w: 180 },
];
const SKY1 = Array.from({ length: 22 }, (_, i) => ({ x: i * 58, w: rnd(40, 70), h: rnd(50, 150) }));
const SKY2 = Array.from({ length: 16 }, (_, i) => ({ x: i * 80, w: rnd(55, 90), h: rnd(30, 110), win: Array.from({ length: 10 }, () => Math.random() < 0.35) }));
const CLOUDS = Array.from({ length: 6 }, () => ({ x: rnd(0, W), y: rnd(40, 200), s: rnd(0.6, 1.3), v: rnd(6, 16) }));

PG.register({
  id: 'coroa', cat: 'acao', isNew: true, name: 'Rei da Coroa', tag: 'Plataforma · disputa', color: '#ffb84a', solo: true, landscape: true,
  desc: 'Telhados ao pôr do sol e uma coroa só. Pule na cabeça do outro ou dê um dash pra roubar. 30 segundos com ela e é seu.',
  icon: '<svg viewBox="0 0 64 64"><path d="M12 44l-4-26 14 12 10-18 10 18 14-12-4 26z" fill="#ffc94a" stroke="#1b0a16" stroke-width="3" stroke-linejoin="round"/><rect x="12" y="44" width="40" height="8" rx="2" fill="#ffc94a" stroke="#1b0a16" stroke-width="3"/><circle cx="32" cy="36" r="4" fill="#ff5a4e"/></svg>',
  create(api) {
    api.setWorld(W, H);
    const me = api.me, isHost = api.isHost, solo = api.solo, P = api.players, fx = PG.FX();
    const spawnX = i => i ? 1040 : 160;
    const mk = i => ({ x: spawnX(i), y: 600, vx: 0, vy: 0, face: i ? -1 : 1, ground: false, jumps: 0, dash: 0, dcd: 0, stun: 0, sq: 1, tx: spawnX(i), ty: 600, trail: [] });
    const pl = [mk(0), mk(1)];
    const S = { ph: 'count', t: 2.5, sc: [0, 0], hold: -1, cx: 600, cy: 215, imm: 0 };
    let jumpQ = false, dashQ = false, botJ = 0;
    const hold = PG.pad([
      { id: 'l', label: '◀', style: { left: '14px', bottom: '74px' } },
      { id: 'r', label: '▶', style: { left: '110px', bottom: '74px' } },
      { id: 'j', label: 'Pular', big: true, style: { right: '14px', bottom: '74px' }, tap: () => { jumpQ = true; } },
      { id: 'd', label: 'Dash', style: { right: '132px', bottom: '84px' }, tap: () => { dashQ = true; } },
    ]);
    function phys(p, inp, dt) {
      if (p.stun > 0) { p.stun -= dt; inp = { mx: 0, jump: false, dash: false }; }
      p.dcd -= dt;
      if (p.dash > 0) { p.dash -= dt; p.vy = 0; p.trail.push([p.x, p.y]); if (p.trail.length > 6) p.trail.shift(); }
      else {
        if (p.trail.length) p.trail.shift();
        const target = inp.mx * 340, k = Math.min(1, dt * (p.ground ? 14 : 7));
        p.vx += (target - p.vx) * k;
        if (inp.mx) p.face = Math.sign(inp.mx);
        p.vy += GRAV * dt;
        if (inp.jump && (p.ground || p.jumps < 2)) {
          p.vy = p.ground ? -800 : -700; p.jumps = p.ground ? 1 : 2; p.ground = false; p.sq = 1.3;
          fx.burst(p.x, p.y + R, 'rgba(255,255,255,.6)', 6, { min: 30, max: 90, lmax: 0.4 }); api.tone(p === pl[me] ? 520 : 440, 0.08, 'square', 0.05, 760);
        }
        if (inp.dash && p.dcd <= 0) { p.dash = 0.17; p.dcd = 1.1; p.vx = p.face * 920; api.sfx.whoosh(); }
      }
      const oy = p.y;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < R) { p.x = R; p.vx = 0; } if (p.x > W - R) { p.x = W - R; p.vx = 0; }
      const was = p.ground; p.ground = false;
      if (p.vy >= 0) for (const pf of PLAT) {
        if (p.x < pf.x - 6 || p.x > pf.x + pf.w + 6) continue;
        if (oy + R <= pf.y + 2 && p.y + R >= pf.y) {
          p.y = pf.y - R; p.vy = 0; p.ground = true; p.jumps = 0;
          if (!was) { p.sq = 0.75; fx.burst(p.x, p.y + R, 'rgba(255,255,255,.5)', 5, { min: 20, max: 70, lmax: 0.35 }); }
          break;
        }
      }
      p.sq += (1 - p.sq) * Math.min(1, dt * 10);
      if (p.y > H + 60) return 'fall';
      return '';
    }
    function myInput() {
      const k = api.keys;
      let mx = 0; if (k.a || k.arrowleft || hold.l) mx--; if (k.d || k.arrowright || hold.r) mx++;
      const o = { mx, jump: jumpQ, dash: dashQ }; jumpQ = dashQ = false; return o;
    }
    function botInput(dt) {
      const b = pl[1], tx = S.hold === 0 ? pl[0].x : S.hold === 1 ? (b.x < 600 ? 1100 : 100) : S.cx, ty = S.hold === 0 ? pl[0].y : S.hold === 1 ? 600 : S.cy;
      const dx = tx - b.x, dy = ty - b.y; let mx = Math.abs(dx) > 14 ? Math.sign(dx) : 0;
      let jump = false; botJ -= dt;
      const gapAhead = b.ground && !PLAT.some(pf => b.x + mx * 40 > pf.x && b.x + mx * 40 < pf.x + pf.w && pf.y >= b.y + R - 2 && pf.y < b.y + R + 80);
      if (botJ <= 0 && ((dy < -60 && Math.abs(dx) < 260 && b.ground) || gapAhead || (!b.ground && b.vy > 0 && dy < -40 && b.jumps < 2))) { jump = true; botJ = 0.35; }
      const dash = S.hold === 0 && Math.abs(dx) < 150 && Math.abs(dy) < 30 && Math.random() < 0.08;
      return { mx, jump, dash };
    }
    function respawn(p, i) { p.x = spawnX(i); p.y = 120; p.vx = p.vy = 0; p.stun = 0; }
    function take(i) { if (S.hold !== i) { S.hold = i; S.imm = 1; api.fx('take', i); } }
    function hostLogic(dt) {
      S.imm -= dt;
      if (S.hold < 0) { if (Math.hypot(pl[0].x - S.cx, pl[0].y - S.cy) < 38) take(0); else if (Math.hypot(pl[1].x - S.cx, pl[1].y - S.cy) < 38) take(1); }
      else {
        S.sc[S.hold] += dt;
        const h = S.hold, o = 1 - h, a = pl[o], v = pl[h];
        if (S.imm <= 0 && v.stun <= 0) {
          const stomp = a.vy > 80 && Math.abs(a.x - v.x) < 30 && a.y < v.y - 10 && a.y > v.y - R * 2 - 16;
          const dash = a.dash > 0 && Math.hypot(a.x - v.x, a.y - v.y) < 44;
          if (stomp || dash) { api.fx('steal', [o, h, stomp ? 1 : 0]); take(o); }
        }
        if (S.sc[h] >= GOAL) { S.ph = 'over'; S.sc[h] = GOAL; api.end({ winner: h, sub: 'Segundos com a coroa', big: Math.floor(S.sc[0]) + ' × ' + Math.floor(S.sc[1]) }); }
      }
    }
    function onFx(t, d) {
      if (t === 'take') { api.sfx.coin(); const p = pl[d]; fx.burst(p.x, p.y - 30, ['#ffc94a', '#fff'], 16); fx.text(p.x, p.y - 50, d === me ? 'A coroa é sua!' : (solo ? 'Bot' : api.name(d)) + ' pegou!', '#ffc94a', 22); }
      else if (t === 'steal') {
        const [a, v, stomp] = d;
        fx.shake(10); api.sfx.hit();
        if (a === me) { if (stomp) { pl[me].vy = -720; pl[me].jumps = 1; } }
        if (v === me || (solo && v === 1) || isHost && v === 1 && solo) { const p = pl[v]; p.stun = 0.7; p.vy = -380; p.vx = (p.x < pl[a].x ? -1 : 1) * 380; }
        if (solo && a === 1 && stomp) { pl[1].vy = -720; }
        fx.burst(pl[v].x, pl[v].y - 10, ['#fff', '#ffc94a'], 20, { max: 300 });
        fx.text(pl[v].x, pl[v].y - 40, stomp ? 'Pisão!' : 'Roubou!', '#fff', 26);
      } else if (t === 'fall') { const [i] = d; if (i === me) api.sfx.buzz(); }
      else if (t === 'go') { api.sfx.ding(); fx.banner('Pega a coroa!', '', 1.2); }
    }
    function drawChar(c, p, i) {
      const col = P[i].col;
      for (let k = 0; k < p.trail.length; k++) { c.globalAlpha = k / p.trail.length * 0.35; c.fillStyle = col; c.beginPath(); c.arc(p.trail[k][0], p.trail[k][1], R, 0, 7); c.fill(); }
      c.globalAlpha = p.stun > 0 && Math.floor(api.AT * 16) % 2 ? 0.5 : 1;
      c.save(); c.translate(p.x, p.y + R);
      c.fillStyle = 'rgba(0,0,0,.25)'; oval(c, 0, 2, 16, 4);
      c.scale(1 / Math.sqrt(p.sq), p.sq);
      c.fillStyle = col; c.beginPath(); c.arc(0, -R, R, 0, 7); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 3; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.3)'; oval(c, -6, -R - 8, 5, 4);
      const f = p.face;
      c.fillStyle = '#fff'; oval(c, f * 4 - 5, -R - 2, 4.4, 5.4); oval(c, f * 4 + 6, -R - 2, 4.4, 5.4);
      c.fillStyle = '#1b0a16';
      if (p.stun > 0) { c.font = F(700, 9); c.textAlign = 'center'; c.fillText('x', f * 4 - 5, -R + 1); c.fillText('x', f * 4 + 6, -R + 1); }
      else { oval(c, f * 5.5 - 5, -R - 1.5, 2.2, 2.8); oval(c, f * 5.5 + 6, -R - 1.5, 2.2, 2.8); }
      c.fillStyle = 'rgba(255,80,120,.4)'; oval(c, -11, -R + 7, 3.4, 2.2); oval(c, 11, -R + 7, 3.4, 2.2);
      c.restore(); c.globalAlpha = 1;
      if (S.hold === i) drawCrown(c, p.x, p.y - R - 12 + Math.sin(api.AT * 6) * 1.5, 0.85);
      c.font = F(600, 14); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#fff';
      outlined(c, i === me ? 'Você' : solo ? 'Bot' : api.name(i), p.x, p.y + R + 20, 4);
    }
    function drawCrown(c, x, y, s) {
      c.save(); c.translate(x, y); c.scale(s, s);
      c.shadowColor = '#ffd36a'; c.shadowBlur = 16;
      c.fillStyle = '#ffc94a'; c.beginPath(); c.moveTo(-18, 8); c.lineTo(-20, -10); c.lineTo(-9, -1); c.lineTo(0, -16); c.lineTo(9, -1); c.lineTo(20, -10); c.lineTo(18, 8); c.closePath(); c.fill();
      c.shadowBlur = 0; c.fillStyle = '#e0a020'; c.fillRect(-18, 4, 36, 6);
      c.fillStyle = '#ff5a4e'; c.beginPath(); c.arc(0, 1, 3.2, 0, 7); c.fill();
      c.fillStyle = '#5cc8ff'; c.beginPath(); c.arc(-10, 4, 2.4, 0, 7); c.arc(10, 4, 2.4, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -16, 2.2, 0, 7); c.arc(-20, -10, 2, 0, 7); c.arc(20, -10, 2, 0, 7); c.fill();
      c.restore();
    }
    function drawBG(c) {
      const AT = api.AT, g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#16336e'); g.addColorStop(0.45, '#3d5fb0'); g.addColorStop(0.75, '#ff9a62'); g.addColorStop(1, '#ffd07a');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.save(); c.shadowColor = '#fff0b0'; c.shadowBlur = 60; c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc(600, 560, 120, 0, 7); c.fill(); c.restore();
      c.fillStyle = 'rgba(255,255,255,.75)';
      for (const cl of CLOUDS) { const x = ((cl.x + AT * cl.v) % (W + 200)) - 100; c.beginPath(); c.arc(x, cl.y, 24 * cl.s, 0, 7); c.arc(x + 26 * cl.s, cl.y - 10 * cl.s, 30 * cl.s, 0, 7); c.arc(x + 56 * cl.s, cl.y, 22 * cl.s, 0, 7); c.fill(); }
      c.fillStyle = '#3a4f8f'; for (const b of SKY1) c.fillRect(b.x, H - 60 - b.h, b.w, b.h + 60);
      for (const b of SKY2) {
        c.fillStyle = '#22325f'; c.fillRect(b.x, H - 40 - b.h, b.w, b.h + 40);
        c.fillStyle = '#ffd27a'; b.win.forEach((on, k) => { if (on) c.fillRect(b.x + 8 + (k % 3) * ((b.w - 16) / 3), H - 30 - b.h + 14 + Math.floor(k / 3) * 22, 8, 10); });
      }
    }
    function drawPlat(c) {
      for (const pf of PLAT) {
        if (pf.solid) {
          c.fillStyle = '#2b2440'; c.fillRect(pf.x, pf.y, pf.w, H - pf.y);
          c.fillStyle = '#8a4b3a'; c.fillRect(pf.x, pf.y, pf.w, 16);
          c.fillStyle = 'rgba(0,0,0,.18)'; for (let x = pf.x; x < pf.x + pf.w; x += 24) c.fillRect(x, pf.y + 8, 2, 8);
          c.fillStyle = '#b56a52'; c.fillRect(pf.x, pf.y, pf.w, 5);
          c.fillStyle = '#3c3456'; for (let x = pf.x + 20; x < pf.x + pf.w - 30; x += 70) { c.fillStyle = '#4a4266'; c.fillRect(x, pf.y + 30, 34, 22); c.fillStyle = '#ffd27a'; c.fillRect(x + 6, pf.y + 36, 22, 10); }
        } else {
          c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(pf.x + 4, pf.y + 6, pf.w, 14);
          c.fillStyle = '#5a6a8a'; rr(c, pf.x, pf.y, pf.w, 14, 4); c.fill();
          c.fillStyle = '#ffc94a'; for (let x = pf.x + 4; x < pf.x + pf.w - 10; x += 22) { c.beginPath(); c.moveTo(x, pf.y + 14); c.lineTo(x + 8, pf.y + 4); c.lineTo(x + 14, pf.y + 4); c.lineTo(x + 6, pf.y + 14); c.fill(); }
          c.fillStyle = '#7d8db0'; c.fillRect(pf.x, pf.y, pf.w, 3);
        }
      }
      c.fillStyle = '#4a4266'; c.fillRect(150, 560, 8, 80); c.fillRect(170, 590, 40, 50);
      c.fillStyle = '#5a5078'; c.fillRect(1010, 575, 60, 65); c.fillStyle = '#3c3456'; c.fillRect(1005, 570, 70, 8);
      c.strokeStyle = '#4a4266'; c.lineWidth = 3; c.beginPath(); c.moveTo(620, 640); c.lineTo(620, 590); c.moveTo(608, 600); c.lineTo(632, 600); c.stroke();
    }
    function render(c) {
      c.save(); fx.shakeIt(c);
      drawBG(c); drawPlat(c);
      if (S.hold < 0) { drawCrown(c, S.cx, S.cy + Math.sin(api.AT * 3) * 5, 1.1); if (Math.random() < 0.3) fx.burst(S.cx + rnd(-18, 18), S.cy + rnd(-12, 10), '#fff3b0', 1, { min: 5, max: 30, lmax: 0.6, smax: 4 }); }
      const o = me ? 0 : 1; drawChar(c, pl[o], o); drawChar(c, pl[me], me);
      fx.draw(c);
      for (let i = 0; i < 2; i++) {
        const right = i === 1, x = right ? W - 20 - 300 : 20, y = 18;
        c.fillStyle = 'rgba(8,14,30,.7)'; rr(c, x, y, 300, 56, 14); c.fill();
        c.fillStyle = 'rgba(255,255,255,.15)'; rr(c, x + 12, y + 34, 276, 12, 6); c.fill();
        c.fillStyle = P[i].col; rr(c, x + 12, y + 34, Math.max(12, 276 * Math.min(1, S.sc[i] / GOAL)), 12, 6); c.fill();
        c.textAlign = 'left'; c.font = F(700, 17); c.fillStyle = '#fff'; c.fillText((i === me ? 'Você' : solo ? 'Bot' : api.name(i)) + (S.hold === i ? '  ♛' : ''), x + 12, y + 24);
        c.textAlign = 'right'; c.fillStyle = '#ffc94a'; c.fillText(Math.floor(S.sc[i]) + 's / ' + GOAL + 's', x + 288, y + 24);
      }
      if (S.ph === 'count') { c.textAlign = 'center'; c.font = F(700, 90); c.fillStyle = '#fff'; outlined(c, String(Math.max(1, Math.ceil(S.t))), W / 2, H / 2, 8); }
      c.textAlign = 'center'; c.font = F(600, 15); c.fillStyle = 'rgba(255,255,255,.85)';
      if (!api.touch && S.ph !== 'over') outlined(c, 'Setas/WASD andam · Espaço pula (2x) · Shift dá dash', W / 2, H - 12, 4);
      fx.drawBanner(c, W, H, 200);
      c.restore();
    }
    return {
      update(dt) {
        if (isHost && S.ph === 'count') { S.t -= dt; if (S.t <= 0) { S.ph = 'play'; api.fx('go', 0); } }
        const live = S.ph === 'play';
        const r = phys(pl[me], live ? myInput() : { mx: 0, jump: false, dash: false }, dt);
        if (r === 'fall') { respawn(pl[me], me); if (isHost) { if (S.hold === me) { S.hold = -1; S.cx = 600; S.cy = 215; } api.fx('fall', [me]); } else api.act('fall'); }
        if (solo) { const r2 = phys(pl[1], live ? botInput(dt) : { mx: 0, jump: false, dash: false }, dt); if (r2 === 'fall') { respawn(pl[1], 1); if (S.hold === 1) { S.hold = -1; S.cx = 600; S.cy = 215; } } }
        else { const o = pl[1 - me], k = Math.min(1, dt * 16); o.x += (o.tx - o.x) * k; o.y += (o.ty - o.y) * k; o.sq += (1 - o.sq) * Math.min(1, dt * 10); if (o.dash > 0) { o.trail.push([o.x, o.y]); if (o.trail.length > 6) o.trail.shift(); } else if (o.trail.length) o.trail.shift(); }
        if (isHost && live) hostLogic(dt);
        fx.update(dt);
      },
      idle(dt) { fx.update(dt); },
      render,
      snap() { const p = pl[0], Rn = Math.round; return { ph: S.ph, t: Math.round(S.t * 10) / 10, sc: S.sc.map(v => Math.round(v * 10) / 10), h: S.hold, c: [Rn(S.cx), Rn(S.cy)], p: [Rn(p.x), Rn(p.y), p.face, p.dash > 0 ? 1 : 0, p.stun > 0 ? 1 : 0] }; },
      apply(s) {
        S.ph = s.ph; S.t = +s.t || 0; if (Array.isArray(s.sc)) S.sc = s.sc.map(Number); S.hold = s.h | 0; if (Array.isArray(s.c)) { S.cx = s.c[0]; S.cy = s.c[1]; }
        if (Array.isArray(s.p)) { const o = pl[0]; o.tx = s.p[0]; o.ty = s.p[1]; o.face = s.p[2] || 1; o.dash = s.p[3] ? 0.1 : 0; o.stun = s.p[4] ? 0.1 : 0; }
      },
      input() { const p = pl[1], Rn = Math.round; return [Rn(p.x), Rn(p.y), p.face, p.dash > 0 ? 1 : 0, p.stun > 0 ? 1 : 0, Rn(p.vy)]; },
      onInput(i) { if (!Array.isArray(i)) return; const o = pl[1]; o.tx = +i[0]; o.ty = +i[1]; o.face = +i[2] || 1; o.dash = i[3] ? 0.1 : 0; o.stun = i[4] ? 0.1 : 0; o.vy = +i[5] || 0; o.x = o.x || o.tx; },
      onAction(p, t) { if (t === 'fall') { if (S.hold === p) { S.hold = -1; S.cx = 600; S.cy = 215; } api.fx('fall', [p]); } },
      onFx,
      onKey(k, down, e) {
        if (!down || e.repeat) return;
        if (k === ' ' || k === 'w' || k === 'arrowup') jumpQ = true;
        if (k === 'shift' || k === 'j' || k === 'k') dashQ = true;
      },
    };
  },
});
})();
