/* Sinuca — bola 8 simplificada: lisas × listradas, a preta por último. */
(() => {
'use strict';
const { rnd, clamp, F, rr, oval, outlined } = PG.U;
const W = 1200, H = 700, FX0 = 140, FX1 = 1060, FY0 = 150, FY1 = 590, BR = 13, PR = 25;
const POCKETS = [[FX0 + 4, FY0 + 4], [600, FY0 - 4], [FX1 - 4, FY0 + 4], [FX0 + 4, FY1 - 4], [600, FY1 + 4], [FX1 - 4, FY1 - 4]];
const BCOL = ['#ffffff', '#f4c430', '#1f4fd1', '#d62828', '#6a2c91', '#f77f00', '#2a9d4f', '#8b1e3f', '#151515', '#f4c430', '#1f4fd1', '#d62828', '#6a2c91', '#f77f00', '#2a9d4f', '#8b1e3f'];
const HEAD = [340, (FY0 + FY1) / 2];
const group = n => n === 0 ? 0 : n === 8 ? 3 : n < 8 ? 1 : 2;

PG.register({
  id: 'sinuca', cat: 'esporte', isNew: true, name: 'Sinuca', tag: 'Mira · por turnos', color: '#2a9d4f', solo: true, landscape: true,
  desc: 'Bola 8 de verdade: puxe o taco, mire com a linha-guia e encaçape suas bolas antes da preta.',
  icon: '<svg viewBox="0 0 64 64"><rect x="4" y="12" width="56" height="40" rx="8" fill="#7a4a22" stroke="#1b0a16" stroke-width="3"/><rect x="11" y="19" width="42" height="26" rx="3" fill="#2fbf6a"/><circle cx="26" cy="32" r="6" fill="#fff" stroke="#1b0a16" stroke-width="2"/><circle cx="40" cy="30" r="6" fill="#151515"/><circle cx="40" cy="30" r="2.5" fill="#fff"/><path d="M6 58L22 38" stroke="#e0b27a" stroke-width="4" stroke-linecap="round"/></svg>',
  create(api) {
    api.setWorld(W, H);
    const me = api.me, isHost = api.isHost, solo = api.solo, P = api.players, fx = PG.FX();
    function rack() {
      const b = BCOL.map((_, n) => ({ n, x: 0, y: 0, vx: 0, vy: 0, in: false, tx: 0, ty: 0 }));
      b[0].x = HEAD[0]; b[0].y = HEAD[1];
      const order = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15];
      const rest = order.filter(n => n !== 8 && n !== 1).sort(() => Math.random() - 0.5);
      const seq = []; let k = 0;
      for (let row = 0; row < 5; row++) for (let j = 0; j <= row; j++) {
        if (row === 0) seq.push(1); else if (row === 2 && j === 1) seq.push(8); else seq.push(rest[k++]);
      }
      let i = 0;
      for (let row = 0; row < 5; row++) for (let j = 0; j <= row; j++) {
        const bb = b[seq[i++]]; bb.x = 800 + row * BR * 1.75; bb.y = HEAD[1] + (j - row / 2) * (BR * 2 + 0.5);
      }
      b.forEach(x => { x.tx = x.x; x.ty = x.y; });
      return b;
    }
    const S = { ph: 'aim', turn: Math.random() < 0.5 ? 0 : 1, g: [0, 0], balls: rack(), pot: [], cueIn: false, first: -1, aim: [0, 0], msg: '' };
    let drag = null, myAim = null, botT = 0, botPlan = null, hitCd = 0, shownAim = [0, 0];

    const moving = () => S.balls.some(b => !b.in && (Math.abs(b.vx) > 0.5 || Math.abs(b.vy) > 0.5));
    function step(dt) {
      const bs = S.balls;
      for (const b of bs) {
        if (b.in) continue;
        b.x += b.vx * dt; b.y += b.vy * dt;
        const sp = Math.hypot(b.vx, b.vy);
        if (sp > 0) { const ns = Math.max(0, sp - (150 + sp * 0.35) * dt); b.vx *= ns / sp; b.vy *= ns / sp; if (ns < 5) b.vx = b.vy = 0; }
        for (let k = 0; k < 6; k++) {
          const [px, py] = POCKETS[k];
          if (Math.hypot(b.x - px, b.y - py) < PR - 3) { b.in = true; b.vx = b.vy = 0; S.pot.push(b.n); if (b.n === 0) S.cueIn = true; api.fx('pot', [b.n, px, py]); break; }
        }
        if (b.in) continue;
        const nearP = POCKETS.some(([px, py]) => Math.hypot(b.x - px, b.y - py) < PR + 10);
        if (!nearP) {
          if (b.x < FX0 + BR) { b.x = FX0 + BR; b.vx = Math.abs(b.vx) * 0.82; cush(b); }
          if (b.x > FX1 - BR) { b.x = FX1 - BR; b.vx = -Math.abs(b.vx) * 0.82; cush(b); }
          if (b.y < FY0 + BR) { b.y = FY0 + BR; b.vy = Math.abs(b.vy) * 0.82; cush(b); }
          if (b.y > FY1 - BR) { b.y = FY1 - BR; b.vy = -Math.abs(b.vy) * 0.82; cush(b); }
        } else { b.x = clamp(b.x, FX0 - 20, FX1 + 20); b.y = clamp(b.y, FY0 - 20, FY1 + 20); }
      }
      for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
        const a = bs[i], b = bs[j]; if (a.in || b.in) continue;
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        if (d >= BR * 2 || d === 0) continue;
        const nx = dx / d, ny = dy / d, ov = (BR * 2 - d) / 2;
        a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov;
        const rv = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (rv <= 0) continue;
        const imp = rv * 0.97;
        a.vx -= imp * nx; a.vy -= imp * ny; b.vx += imp * nx; b.vy += imp * ny;
        if (S.first < 0 && (a.n === 0 || b.n === 0)) S.first = a.n === 0 ? b.n : a.n;
        if (hitCd <= 0) { hitCd = 0.03; api.fx('clk', Math.round(rv)); }
      }
    }
    function cush(b) { if (Math.hypot(b.vx, b.vy) > 120 && hitCd <= 0) { hitCd = 0.03; api.fx('cush', 0); } }
    function shoot(p, a, pw) {
      if (S.ph !== 'aim' || S.turn !== p) return;
      pw = clamp(+pw || 0, 0.05, 1); a = +a || 0;
      const c = S.balls[0]; c.vx = Math.cos(a) * pw * 1500; c.vy = Math.sin(a) * pw * 1500;
      S.ph = 'roll'; S.pot = []; S.cueIn = false; S.first = -1;
      api.fx('shot', Math.round(pw * 100));
    }
    const left = g => S.balls.filter(b => !b.in && group(b.n) === g).length;
    function settle() {
      const p = S.turn, o = 1 - p, pot = S.pot.filter(n => n !== 0);
      if (pot.includes(8)) {
        const ok = S.g[p] && left(S.g[p]) === 0 && !S.cueIn;
        const w = ok ? p : o;
        S.ph = 'over';
        api.fx('msg', [ok ? 'A preta caiu na hora certa!' : 'A preta caiu antes da hora!', w]);
        api.end({ winner: w, sub: ok ? 'Encaçapou a preta no final' : api.name(p) + ' derrubou a preta antes da hora', big: (7 - left(1)) + ' × ' + (7 - left(2)), unit: 'lisas × listradas encaçapadas' });
        return;
      }
      if (!S.g[p] && pot.length) { const g = group(pot[0]); S.g[p] = g; S.g[o] = g === 1 ? 2 : 1; api.fx('msg', [api.name(p) + ' fica com as ' + (g === 1 ? 'lisas' : 'listradas'), -1]); }
      let again = false, foul = '';
      if (S.cueIn) { foul = 'Branca na caçapa!'; const c = S.balls[0]; c.in = false; c.vx = c.vy = 0; c.x = HEAD[0]; c.y = HEAD[1]; while (S.balls.some(b => b.n && !b.in && Math.hypot(b.x - c.x, b.y - c.y) < BR * 2.1)) c.y += BR * 2.2; }
      else if (S.first < 0) foul = 'Não acertou nenhuma bola';
      else if (pot.some(n => !S.g[p] || group(n) === S.g[p])) again = true;
      if (!again) S.turn = o;
      S.ph = 'aim'; S.aim = [0, 0];
      api.fx('turn', [S.turn, foul, again ? 1 : 0]);
    }
    function botAim() {
      const c = S.balls[0], mine = S.g[1] ? S.balls.filter(b => !b.in && group(b.n) === S.g[1]) : S.balls.filter(b => !b.in && b.n !== 0 && b.n !== 8);
      const targets = mine.length ? mine : S.balls.filter(b => !b.in && b.n === 8);
      const clear = (x0, y0, x1, y1, skip) => S.balls.every(b => { if (b.in || skip.includes(b.n)) return true; const dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy; let t = ((b.x - x0) * dx + (b.y - y0) * dy) / l; t = clamp(t, 0, 1); return Math.hypot(b.x - x0 - dx * t, b.y - y0 - dy * t) > BR * 2 - 1; });
      let best = null, bs = -1e9;
      for (const b of targets) for (const [px, py] of POCKETS) {
        const dx = px - b.x, dy = py - b.y, d = Math.hypot(dx, dy), gx = b.x - dx / d * BR * 2, gy = b.y - dy / d * BR * 2;
        const ca = Math.atan2(gy - c.y, gx - c.x), cut = Math.abs(((Math.atan2(dy, dx) - ca + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
        if (cut > 1.25) continue;
        let sc = -d * 0.4 - Math.hypot(gx - c.x, gy - c.y) * 0.25 - cut * 200;
        if (!clear(c.x, c.y, gx, gy, [0, b.n])) sc -= 900; if (!clear(b.x, b.y, px, py, [b.n])) sc -= 600;
        if (sc > bs) { bs = sc; best = { a: ca, p: clamp(0.35 + (d + Math.hypot(gx - c.x, gy - c.y)) / 1500, 0.4, 0.9) }; }
      }
      if (!best) { const b = targets[0] || S.balls[1]; best = { a: Math.atan2(b.y - c.y, b.x - c.x), p: 0.7 }; }
      best.a += rnd(-0.025, 0.025);
      return best;
    }
    function aimFromDrag(d) {
      const c = S.balls[0], dx = d.sx - d.x, dy = d.sy - d.y, len = Math.hypot(dx, dy);
      if (len < 8) { const a = Math.atan2(d.y - c.y, d.x - c.x); return [a, 0]; }
      return [Math.atan2(dy, dx), clamp(len / 260, 0, 1)];
    }
    function onFx(t, d) {
      if (t === 'clk') api.tone(1400 + Math.min(+d || 0, 1000) * 0.6, 0.04, 'triangle', clamp((+d || 0) / 1600, 0.03, 0.16), 900);
      else if (t === 'cush') api.tone(160, 0.08, 'sine', 0.12, 90);
      else if (t === 'shot') { api.tone(500, 0.06, 'triangle', 0.18, 200); }
      else if (t === 'pot') { const [n, x, y] = d; api.tone(220, 0.25, 'sine', 0.2, 90); fx.burst(x, y, [BCOL[n], '#fff'], 14, { max: 160 }); if (n === 8) fx.shake(8); }
      else if (t === 'msg') { const [m] = d; fx.banner(m, '', 2); }
      else if (t === 'turn') {
        const [tn, foul, again] = d;
        if (foul) { fx.banner(foul, 'Vez de ' + (tn === me ? 'você' : solo && tn === 1 ? 'o bot' : api.name(tn)), 1.8); api.sfx.buzz(); }
        else if (again) { fx.text(W / 2, FY0 - 40, tn === me ? 'Joga de novo!' : api.name(tn) + ' joga de novo', '#ffc94a', 26); api.sfx.coin(); }
        else fx.text(W / 2, FY0 - 40, tn === me ? 'Sua vez!' : 'Vez de ' + (solo ? 'o bot' : api.name(tn)), '#fff', 26);
      }
    }
    function ghost(a) {
      const c = S.balls[0], dx = Math.cos(a), dy = Math.sin(a); let best = 2000, hitB = null;
      for (const b of S.balls) {
        if (b.in || b.n === 0) continue;
        const fx2 = b.x - c.x, fy = b.y - c.y, t = fx2 * dx + fy * dy; if (t <= 0) continue;
        const perp = Math.abs(fx2 * dy - fy * dx); if (perp >= BR * 2) continue;
        const back = Math.sqrt(BR * BR * 4 - perp * perp), dd = t - back;
        if (dd < best) { best = dd; hitB = b; }
      }
      let wall = 2000;
      if (dx > 0) wall = Math.min(wall, (FX1 - BR - c.x) / dx); if (dx < 0) wall = Math.min(wall, (FX0 + BR - c.x) / dx);
      if (dy > 0) wall = Math.min(wall, (FY1 - BR - c.y) / dy); if (dy < 0) wall = Math.min(wall, (FY0 + BR - c.y) / dy);
      const d = Math.min(best, wall);
      return { x: c.x + dx * d, y: c.y + dy * d, b: best < wall ? hitB : null };
    }
    function drawBall(c, b) {
      const { x, y, n } = b;
      c.fillStyle = 'rgba(0,0,0,.35)'; oval(c, x + 3, y + 4, BR, BR * 0.9);
      c.save(); c.beginPath(); c.arc(x, y, BR, 0, 7); c.clip();
      if (n >= 9) { c.fillStyle = '#f5f2ea'; c.fillRect(x - BR, y - BR, BR * 2, BR * 2); c.fillStyle = BCOL[n]; c.fillRect(x - BR, y - BR * 0.55, BR * 2, BR * 1.1); }
      else { c.fillStyle = BCOL[n]; c.fillRect(x - BR, y - BR, BR * 2, BR * 2); }
      const g = c.createRadialGradient(x - 4, y - 5, 1, x, y, BR * 1.2); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.35, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.35)');
      c.fillStyle = g; c.fillRect(x - BR, y - BR, BR * 2, BR * 2);
      c.restore();
      if (n) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 5.6, 0, 7); c.fill(); c.fillStyle = '#111'; c.font = F(700, n > 9 ? 7 : 8); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), x, y + 0.5); c.textBaseline = 'alphabetic'; }
    }
    function drawCue(c, a, pw) {
      const cb = S.balls[0]; if (cb.in) return;
      const off = BR + 8 + pw * 70, len = 420;
      c.save(); c.translate(cb.x, cb.y); c.rotate(a + Math.PI);
      c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(off + 4, -2, len, 8);
      const g = c.createLinearGradient(off, 0, off + len, 0); g.addColorStop(0, '#f1dcb0'); g.addColorStop(0.65, '#d9a75f'); g.addColorStop(0.66, '#3a1f10'); g.addColorStop(1, '#5a2e16');
      c.fillStyle = g; c.beginPath(); c.moveTo(off, -3); c.lineTo(off + len, -6); c.lineTo(off + len, 6); c.lineTo(off, 3); c.closePath(); c.fill();
      c.fillStyle = '#3b82c4'; c.fillRect(off - 3, -3, 4, 6); c.fillStyle = '#fff'; c.fillRect(off + 1, -3, 6, 6);
      c.restore();
    }
    function render(c) {
      c.save(); fx.shakeIt(c);
      c.fillStyle = '#0a1a36'; c.fillRect(0, 0, W, H);
      const lg = c.createRadialGradient(600, 370, 50, 600, 370, 620); lg.addColorStop(0, 'rgba(255,230,170,.18)'); lg.addColorStop(1, 'rgba(255,230,170,0)'); c.fillStyle = lg; c.fillRect(0, 0, W, H);
      c.fillStyle = 'rgba(0,0,0,.4)'; rr(c, FX0 - 52, FY0 - 40, FX1 - FX0 + 116, FY1 - FY0 + 96, 34); c.fill();
      const wg = c.createLinearGradient(0, FY0 - 50, 0, FY1 + 50); wg.addColorStop(0, '#8a5427'); wg.addColorStop(0.5, '#5e3517'); wg.addColorStop(1, '#7a4a22');
      c.fillStyle = wg; rr(c, FX0 - 50, FY0 - 50, FX1 - FX0 + 100, FY1 - FY0 + 100, 30); c.fill();
      c.strokeStyle = 'rgba(255,220,170,.25)'; c.lineWidth = 2; rr(c, FX0 - 44, FY0 - 44, FX1 - FX0 + 88, FY1 - FY0 + 88, 26); c.stroke();
      c.fillStyle = 'rgba(0,0,0,.12)'; for (let k = 0; k < 40; k++) c.fillRect(FX0 - 46 + k * 26, FY0 - 48, 1.5, 34);
      c.fillStyle = '#f3e3c3';
      for (let k = 1; k < 8; k++) { if (k === 4) continue; const x = FX0 + (FX1 - FX0) * k / 8; for (const y of [FY0 - 30, FY1 + 30]) { c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.fillRect(-3, -3, 6, 6); c.restore(); } }
      for (let k = 1; k < 4; k++) { const y = FY0 + (FY1 - FY0) * k / 4; for (const x of [FX0 - 30, FX1 + 30]) { c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.fillRect(-3, -3, 6, 6); c.restore(); } }
      c.fillStyle = '#0f5a32'; rr(c, FX0 - 16, FY0 - 16, FX1 - FX0 + 32, FY1 - FY0 + 32, 10); c.fill();
      const fg = c.createRadialGradient(600, 370, 40, 600, 370, 560); fg.addColorStop(0, '#29a463'); fg.addColorStop(1, '#17794a');
      c.fillStyle = fg; c.fillRect(FX0, FY0, FX1 - FX0, FY1 - FY0);
      c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 2; c.beginPath(); c.moveTo(HEAD[0], FY0); c.lineTo(HEAD[0], FY1); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.arc(800, HEAD[1], 3, 0, 7); c.fill();
      for (const [px, py] of POCKETS) {
        c.fillStyle = '#3a2412'; c.beginPath(); c.arc(px, py, PR + 6, 0, 7); c.fill();
        const pg = c.createRadialGradient(px, py, 2, px, py, PR); pg.addColorStop(0, '#000'); pg.addColorStop(1, '#151515'); c.fillStyle = pg; c.beginPath(); c.arc(px, py, PR, 0, 7); c.fill();
      }
      const active = S.ph === 'aim' && !S.balls[0].in;
      let aim = null;
      if (active) {
        if (S.turn === me && !(solo && S.turn === 1)) aim = myAim || [S.aim[0], 0];
        else aim = shownAim;
      }
      if (aim && S.turn === me) {
        const gh = ghost(aim[0]), cb = S.balls[0];
        c.setLineDash([6, 8]); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; c.beginPath(); c.moveTo(cb.x, cb.y); c.lineTo(gh.x, gh.y); c.stroke(); c.setLineDash([]);
        c.strokeStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(gh.x, gh.y, BR, 0, 7); c.stroke();
        if (gh.b) { const dx = gh.b.x - gh.x, dy = gh.b.y - gh.y, m = Math.hypot(dx, dy) || 1; c.strokeStyle = 'rgba(255,201,74,.75)'; c.beginPath(); c.moveTo(gh.b.x, gh.b.y); c.lineTo(gh.b.x + dx / m * 90, gh.b.y + dy / m * 90); c.stroke(); }
      }
      for (const b of S.balls) if (!b.in) drawBall(c, b);
      if (aim) drawCue(c, aim[0], aim[1]);
      if (aim && aim[1] > 0 && S.turn === me) {
        const bx = FX1 + 64, by = FY1 - 10, h = 300;
        c.fillStyle = 'rgba(0,0,0,.45)'; rr(c, bx - 12, by - h, 24, h, 10); c.fill();
        const pg = c.createLinearGradient(0, by, 0, by - h); pg.addColorStop(0, '#4fd1c5'); pg.addColorStop(0.6, '#ffc94a'); pg.addColorStop(1, '#ff5a4e');
        c.fillStyle = pg; rr(c, bx - 12, by - h * aim[1], 24, h * aim[1], 10); c.fill();
      }
      for (let i = 0; i < 2; i++) {
        const right = i === 1, x = right ? FX1 + 40 : FX0 - 40, on = S.turn === i && S.ph !== 'over';
        c.textAlign = right ? 'right' : 'left'; c.textBaseline = 'alphabetic';
        c.font = F(700, 22); c.fillStyle = on ? '#ffc94a' : '#cfd8e8';
        c.fillText((on ? '▶ ' : '') + (i === me ? 'Você' : solo ? 'Bot' : api.name(i)), x, 46);
        c.font = F(600, 15); c.fillStyle = '#b9cbe8';
        c.fillText(S.g[i] ? (S.g[i] === 1 ? 'Lisas' : 'Listradas') + ' · faltam ' + left(S.g[i]) : 'Grupo ainda livre', x, 70);
        if (S.g[i]) { const list = S.balls.filter(b => group(b.n) === S.g[i]); list.forEach((b, k) => { const bx = right ? x - 12 - k * 28 : x + 12 + k * 28; c.globalAlpha = b.in ? 1 : 0.25; drawBall(c, { x: bx, y: 98, n: b.n }); }); c.globalAlpha = 1; }
      }
      if (S.ph === 'aim' && S.turn === me) { c.textAlign = 'center'; c.font = F(600, 17); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillText('Arraste pra trás pra puxar o taco e solte pra tacar', W / 2, H - 22); }
      fx.draw(c); fx.drawBanner(c, W, H, H / 2);
      c.restore();
    }
    return {
      update(dt) {
        hitCd -= dt;
        if (isHost) {
          if (S.ph === 'roll') { for (let k = 0; k < 6; k++) step(dt / 6); if (!moving()) settle(); }
          if (solo && S.ph === 'aim' && S.turn === 1) {
            if (!botPlan) { botPlan = botAim(); botT = 0; }
            botT += dt; shownAim = [botPlan.a, clamp((botT - 0.5) / 1, 0, botPlan.p)];
            if (botT > 1.8) { shoot(1, botPlan.a, botPlan.p); botPlan = null; }
          }
          if (!solo && S.ph === 'aim' && S.turn === 1) shownAim = S.aim;
          if (S.ph === 'aim' && S.turn === me && myAim) S.aim = myAim;
        } else {
          const k = Math.min(1, dt * 18); for (const b of S.balls) { b.x += (b.tx - b.x) * k; b.y += (b.ty - b.y) * k; }
          if (S.turn !== me) shownAim = [shownAim[0] + ((((S.aim[0] - shownAim[0]) + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * k, S.aim[1]];
        }
        fx.update(dt);
      },
      idle(dt) { fx.update(dt); },
      render,
      snap() { return { ph: S.ph, tu: S.turn, g: S.g, a: S.aim.map(v => Math.round(v * 100) / 100), b: S.balls.map(b => [Math.round(b.x), Math.round(b.y), b.in ? 1 : 0]) }; },
      apply(s) {
        S.ph = s.ph; S.turn = s.tu | 0; S.g = Array.isArray(s.g) ? s.g : S.g; if (Array.isArray(s.a)) S.aim = s.a.map(Number);
        if (Array.isArray(s.b)) s.b.forEach((r, i) => { const b = S.balls[i]; if (!b) return; b.tx = r[0]; b.ty = r[1]; const was = b.in; b.in = !!r[2]; if (was !== b.in || S.ph === 'aim' && Math.hypot(b.x - b.tx, b.y - b.ty) > 60) { b.x = b.tx; b.y = b.ty; } });
        if (S.ph !== 'aim' || S.turn !== me) { myAim = null; drag = null; }
      },
      input() { return myAim ? myAim.map(v => Math.round(v * 100) / 100) : [0, 0]; },
      onInput(i) { if (Array.isArray(i) && S.turn === 1 && S.ph === 'aim') S.aim = [+i[0] || 0, clamp(+i[1] || 0, 0, 1)]; },
      onAction(p, t, d) { if (t === 'shot' && Array.isArray(d)) shoot(p, d[0], d[1]); },
      onFx,
      onPointer(type, w) {
        if (S.ph !== 'aim' || S.turn !== me || S.balls[0].in) return;
        if (type === 'down') { drag = { sx: w.x, sy: w.y, x: w.x, y: w.y }; myAim = aimFromDrag(drag); }
        else if (type === 'move') { if (drag) { drag.x = w.x; drag.y = w.y; myAim = aimFromDrag(drag); } else if (w.pt === 'mouse') { const cb = S.balls[0]; myAim = [Math.atan2(w.y - cb.y, w.x - cb.x), 0]; } }
        else if ((type === 'up') && drag) {
          const a = aimFromDrag(drag); drag = null;
          if (a[1] > 0.04) { myAim = null; api.act('shot', [Math.round(a[0] * 1000) / 1000, Math.round(a[1] * 100) / 100]); }
          else myAim = a;
        } else if (type === 'cancel') drag = null;
      },
    };
  },
});
})();
