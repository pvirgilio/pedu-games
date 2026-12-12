/* Cobrinhas — duelo de cobrinhas no mesmo campo. Quem bater perde a rodada; melhor de 5. */
(() => {
'use strict';
const { rnd, clamp, F, rr, oval, outlined } = PG.U;
const CW = 30, GW = 40, GH = 21, TOP = 70, W = GW * CW, H = TOP + GH * CW, WIN = 3, ROUND_T = 70;
const DIRS = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
const OPP = { u: 'd', d: 'u', l: 'r', r: 'l' };

PG.register({
  id: 'cobrinhas', cat: 'acao', name: 'Cobrinhas', tag: 'Disputa · arcade', color: '#9be15d', solo: true, landscape: true,
  desc: 'Duas cobrinhas, um campo só. Coma as frutas, cresça e faça a outra bater primeiro.',
  icon: '<svg viewBox="0 0 64 64"><path d="M10 48h18V30h18V16" fill="none" stroke="#1b0a16" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 48h18V30h18V16" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="44" cy="15" r="1.8" fill="#1b0a16"/><circle cx="50" cy="44" r="8" fill="#ff5a4e" stroke="#1b0a16" stroke-width="3"/><path d="M50 36q3-4 6-3" stroke="#1b0a16" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
  create(api) {
    api.setWorld(W, H);
    const me = api.me, isHost = api.isHost, solo = api.solo, P = api.players;
    const S = { ph: 'count', t: 3, rd: 1, w: [0, 0], sn: [], fr: [], acc: 0, iv: 0.12, tm: ROUND_T, eaten: 0 };
    let parts = [], banner = null, shake = 0, swipe = null, lastCount = 0;
    function newSnake(i) {
      const y = i ? 14 : 6;
      const b = i ? [[GW - 6, y], [GW - 5, y], [GW - 4, y], [GW - 3, y]] : [[5, y], [4, y], [3, y], [2, y]];
      return { b, d: i ? 'l' : 'r', q: [], grow: 0, alive: true };
    }
    function resetRound() {
      S.sn = [newSnake(0), newSnake(1)]; S.fr = []; S.acc = 0; S.iv = 0.12; S.eaten = 0; S.tm = ROUND_T;
      for (let k = 0; k < 3; k++) addFruit();
      S.ph = 'count'; S.t = 3;
    }
    const occ = () => { const o = new Set(); for (const s of S.sn) for (const [x, y] of s.b) o.add(x + ',' + y); return o; };
    function addFruit() {
      const o = occ(); for (const f of S.fr) o.add(f.x + ',' + f.y);
      for (let k = 0; k < 200; k++) {
        const x = Math.floor(rnd(1, GW - 1)), y = Math.floor(rnd(1, GH - 1));
        if (!o.has(x + ',' + y)) { S.fr.push({ x, y, t: Math.random() < 0.15 ? 1 : 0 }); return; }
      }
    }
    function pushDir(s, d) {
      if (!DIRS[d] || s.q.length >= 3) return;
      const last = s.q.length ? s.q[s.q.length - 1] : s.d;
      if (d === last || d === OPP[last]) return;
      s.q.push(d);
    }
    function flood(x, y, o, lim) {
      const seen = new Set([x + ',' + y]), st = [[x, y]]; let n = 0;
      while (st.length && n < lim) {
        const [cx, cy] = st.pop(); n++;
        for (const d of Object.values(DIRS)) {
          const nx = cx + d[0], ny = cy + d[1], k = nx + ',' + ny;
          if (nx < 0 || ny < 0 || nx >= GW || ny >= GH || o.has(k) || seen.has(k)) continue;
          seen.add(k); st.push([nx, ny]);
        }
      }
      return n;
    }
    function botThink() {
      const s = S.sn[1]; if (!s.alive) return;
      const o = occ(), [hx, hy] = s.b[0], oh = S.sn[0].b[0];
      let best = null, bs = -1e9;
      for (const d of Object.keys(DIRS)) {
        if (d === OPP[s.d]) continue;
        const nx = hx + DIRS[d][0], ny = hy + DIRS[d][1];
        if (nx < 0 || ny < 0 || nx >= GW || ny >= GH || o.has(nx + ',' + ny)) continue;
        let sc = flood(nx, ny, o, 90) * 10;
        if (S.sn[0].alive && Math.abs(nx - oh[0]) + Math.abs(ny - oh[1]) <= 1) sc -= 400;
        let fd = 99; for (const f of S.fr) fd = Math.min(fd, Math.abs(f.x - nx) + Math.abs(f.y - ny));
        sc -= fd * 6 + Math.random() * 4;
        if (sc > bs) { bs = sc; best = d; }
      }
      if (best) { s.q = []; s.d = best; }
    }
    function tick() {
      if (solo) botThink();
      for (const s of S.sn) {
        if (!s.alive) continue;
        if (s.q.length) { const d = s.q.shift(); if (d !== OPP[s.d]) s.d = d; }
        const [hx, hy] = s.b[0], v = DIRS[s.d];
        s.b.unshift([hx + v[0], hy + v[1]]);
        if (s.grow > 0) s.grow--; else s.b.pop();
      }
      const dead = [false, false];
      for (let i = 0; i < 2; i++) {
        const s = S.sn[i]; if (!s.alive) continue;
        const [x, y] = s.b[0];
        if (x < 0 || y < 0 || x >= GW || y >= GH) { dead[i] = true; continue; }
        for (let j = 0; j < 2; j++) {
          const b = S.sn[j].b;
          for (let k = (i === j ? 1 : 0); k < b.length; k++) if (b[k][0] === x && b[k][1] === y) { dead[i] = true; break; }
          if (dead[i]) break;
        }
      }
      for (let i = 0; i < 2; i++) {
        const s = S.sn[i]; if (!s.alive || dead[i]) continue;
        const [x, y] = s.b[0], fi = S.fr.findIndex(f => f.x === x && f.y === y);
        if (fi >= 0) {
          const f = S.fr[fi]; s.grow += f.t ? 4 : 2; S.fr.splice(fi, 1); addFruit();
          S.eaten++; S.iv = Math.max(0.075, 0.12 - S.eaten * 0.0018);
          api.fx('eat', [x, y, f.t, i]);
        }
      }
      if (dead[0] || dead[1]) {
        for (let i = 0; i < 2; i++) if (dead[i]) { S.sn[i].alive = false; const [x, y] = S.sn[i].b[0]; api.fx('die', [clamp(x, 0, GW - 1), clamp(y, 0, GH - 1), i]); }
        endRound(dead[0] && dead[1] ? -1 : dead[0] ? 1 : 0, dead[0] && dead[1] ? 'Bateram de frente!' : '');
      }
    }
    function endRound(win, why) {
      if (win >= 0) S.w[win]++;
      api.fx('round', [win, S.w[0], S.w[1], why === '' ? 0 : why === 'Bateram de frente!' ? 1 : 2]);
      if (win >= 0 && S.w[win] >= WIN) { S.ph = 'over'; api.end({ winner: win, sub: 'Rodadas vencidas', big: S.w[0] + ' × ' + S.w[1] }); return; }
      S.ph = 'round'; S.t = 2.4;
    }
    function hostStep(dt) {
      if (S.ph === 'count') {
        const c = Math.ceil(S.t); S.t -= dt;
        if (Math.ceil(S.t) !== c && S.t > 0) api.fx('cnt', Math.ceil(S.t));
        if (S.t <= 0) { S.ph = 'play'; api.fx('go', 0); }
      } else if (S.ph === 'play') {
        S.tm -= dt;
        if (S.tm <= 0) {
          const a = S.sn[0].b.length, b = S.sn[1].b.length;
          return endRound(a === b ? -1 : a > b ? 0 : 1, 'tempo');
        }
        S.acc += dt;
        while (S.acc >= S.iv && S.ph === 'play') { S.acc -= S.iv; tick(); }
      } else if (S.ph === 'round') {
        S.t -= dt; if (S.t <= 0) { S.rd++; resetRound(); api.fx('cnt', 3); }
      }
    }
    function fxLocal(t, d) {
      const a = Array.isArray(d) ? d : [];
      if (t === 'cnt') { api.sfx.tick(); lastCount = d; }
      else if (t === 'go') { api.sfx.ding(); banner = { t: 'Vai!', s: '', a: 0, l: 0.9 }; }
      else if (t === 'eat') { const [x, y, ft, i] = a; burst(x * CW + CW / 2, TOP + y * CW + CW / 2, ft ? '#ffc94a' : '#ff5a4e', ft ? 18 : 10); api.sfx.pop(i === me ? 8 : 2); }
      else if (t === 'die') { const [x, y, i] = a; burst(x * CW + CW / 2, TOP + y * CW + CW / 2, P[i].col, 40); shake = 14; api.sfx.boom(); }
      else if (t === 'round') {
        const [win, w0, w1, why] = a; S.w = [w0, w1];
        const who = win === -1 ? 'Empate na rodada' : solo ? (win === 0 ? 'Rodada sua!' : 'Rodada do bot') : win === me ? 'Rodada sua!' : 'Rodada de ' + api.name(win);
        banner = { t: who, s: (why === 2 ? 'Acabou o tempo: venceu a maior. ' : why === 1 ? 'Bateram de frente! ' : '') + w0 + ' × ' + w1, a: 0, l: 2.3 };
      }
    }
    function burst(x, y, col, n) {
      for (let i = 0; i < n; i++) { const an = rnd(0, 6.28), s = rnd(60, 300); parts.push({ x, y, vx: Math.cos(an) * s, vy: Math.sin(an) * s, t: 0, l: rnd(0.4, 1), c: col, s: rnd(3, 7) }); }
    }
    function updFx(dt) {
      for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92; }
      parts = parts.filter(p => p.t < p.l);
      if (banner) { banner.a += dt; if (banner.a > banner.l) banner = null; }
      shake = Math.max(0, shake - dt * 40);
    }
    function key(d) {
      if (isHost) pushDir(S.sn[me], d);
      else api.act('dir', d);
    }
    function drawSnake(c, s, i) {
      const col = s.alive ? P[i].col : '#5b6b60', n = s.b.length;
      for (let k = n - 1; k >= 0; k--) {
        const [x, y] = s.b[k]; if (x < 0 || y < 0 || x >= GW || y >= GH) continue;
        const px = x * CW, py = TOP + y * CW, pad = k === 0 ? 1 : 3 + Math.min(3, k / n * 4);
        c.fillStyle = col; rr(c, px + pad, py + pad, CW - pad * 2, CW - pad * 2, 9); c.fill();
        if (k % 2 && s.alive) { c.fillStyle = 'rgba(0,0,0,.12)'; rr(c, px + pad, py + pad, CW - pad * 2, CW - pad * 2, 9); c.fill(); }
      }
      const [hx, hy] = s.b[0]; const v = DIRS[s.d] || [1, 0];
      const cx = clamp(hx, 0, GW - 1) * CW + CW / 2, cy = TOP + clamp(hy, 0, GH - 1) * CW + CW / 2;
      const px = -v[1], py = v[0];
      c.fillStyle = '#fff';
      oval(c, cx + v[0] * 5 + px * 6, cy + v[1] * 5 + py * 6, 4.5, 4.5); oval(c, cx + v[0] * 5 - px * 6, cy + v[1] * 5 - py * 6, 4.5, 4.5);
      c.fillStyle = '#1b0a16';
      if (s.alive) { oval(c, cx + v[0] * 7 + px * 6, cy + v[1] * 7 + py * 6, 2.2, 2.2); oval(c, cx + v[0] * 7 - px * 6, cy + v[1] * 7 - py * 6, 2.2, 2.2); }
      else { c.strokeStyle = '#1b0a16'; c.lineWidth = 2; for (const sg of [1, -1]) { const ex = cx + v[0] * 5 + px * 6 * sg, ey = cy + v[1] * 5 + py * 6 * sg; c.beginPath(); c.moveTo(ex - 3, ey - 3); c.lineTo(ex + 3, ey + 3); c.moveTo(ex + 3, ey - 3); c.lineTo(ex - 3, ey + 3); c.stroke(); } }
      if (S.ph === 'count' && s.alive) { c.font = F(600, 16); c.textAlign = 'center'; c.fillStyle = '#fff'; outlined(c, i === me ? 'Você' : api.name(i), cx, cy - 22, 4); }
    }
    function render(c) {
      const AT = api.AT, sx = shake ? (Math.random() - 0.5) * shake : 0, sy = shake ? (Math.random() - 0.5) * shake : 0;
      c.save(); c.translate(sx, sy);
      c.fillStyle = '#0c1d14'; c.fillRect(-20, -20, W + 40, H + 40);
      for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { c.fillStyle = (x + y) % 2 ? '#14301f' : '#112a1b'; c.fillRect(x * CW, TOP + y * CW, CW, CW); }
      for (const f of S.fr) {
        const cx = f.x * CW + CW / 2, cy = TOP + f.y * CW + CW / 2 + Math.sin(AT * 4 + f.x) * 1.5;
        if (f.t) {
          c.fillStyle = '#ffc94a'; c.beginPath();
          for (let k = 0; k < 10; k++) { const an = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 5.5 : 13; c.lineTo(cx + Math.cos(an) * r, cy + Math.sin(an) * r); }
          c.closePath(); c.fill();
        } else {
          c.fillStyle = '#ff5a4e'; c.beginPath(); c.arc(cx, cy + 1, 10, 0, 7); c.fill();
          c.fillStyle = 'rgba(255,255,255,.4)'; oval(c, cx - 3.5, cy - 3, 3, 2.2);
          c.fillStyle = '#7bd389'; oval(c, cx + 4, cy - 10, 5, 2.6);
        }
      }
      S.sn.forEach((s, i) => drawSnake(c, s, i));
      for (const p of parts) { c.globalAlpha = Math.max(0, 1 - p.t / p.l); c.fillStyle = p.c; c.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); }
      c.globalAlpha = 1;
      c.fillStyle = '#0c1d14'; c.fillRect(0, 0, W, TOP);
      c.textBaseline = 'middle';
      for (let i = 0; i < 2; i++) {
        const right = i === 1, x = right ? W - 24 : 24;
        c.textAlign = right ? 'right' : 'left'; c.font = F(700, 24); c.fillStyle = P[i].col;
        const nm = api.name(i) + (i === me && !solo ? ' (você)' : '');
        c.fillText(nm, x, 26);
        for (let k = 0; k < WIN; k++) {
          const px = right ? x - 10 - k * 26 : x + 10 + k * 26;
          c.fillStyle = k < S.w[i] ? P[i].col : 'rgba(255,255,255,.15)'; c.beginPath(); c.arc(px, 52, 8, 0, 7); c.fill();
        }
      }
      c.textAlign = 'center'; c.font = F(700, 26); c.fillStyle = '#fff'; c.fillText('Rodada ' + S.rd, W / 2, 24);
      c.font = F(600, 18); c.fillStyle = S.tm < 10 ? '#ff5a4e' : '#cfe8d4'; c.fillText(Math.max(0, Math.ceil(S.tm)) + 's', W / 2, 52);
      c.textBaseline = 'alphabetic';
      if (S.ph === 'count') { c.font = F(700, 110); c.fillStyle = '#fff'; outlined(c, String(Math.max(1, Math.ceil(S.t))), W / 2, TOP + GH * CW / 2 + 36, 8); }
      if (banner) {
        const a = Math.max(0, Math.min(1, banner.a * 5, (banner.l - banner.a) * 3));
        c.globalAlpha = a; c.textAlign = 'center'; c.font = F(700, 66); c.fillStyle = '#fff'; outlined(c, banner.t, W / 2, H / 2, 8);
        if (banner.s) { c.font = F(600, 26); c.fillStyle = '#ffc94a'; outlined(c, banner.s, W / 2, H / 2 + 44, 6); }
        c.globalAlpha = 1;
      }
      c.restore();
    }
    resetRound();
    let first = true;
    return {
      update(dt) { if (isHost) { if (first) { first = false; api.fx('cnt', 3); } hostStep(dt); } updFx(dt); },
      idle(dt) { updFx(dt); },
      render,
      snap() {
        return { ph: S.ph, t: Math.round(S.t * 10) / 10, rd: S.rd, w: S.w, tm: Math.ceil(S.tm), s: S.sn.map(s => [s.alive ? 1 : 0, s.d].concat(s.b.flat())), f: S.fr.map(f => [f.x, f.y, f.t]) };
      },
      apply(s) {
        S.ph = s.ph; S.t = +s.t || 0; S.rd = s.rd | 0; if (Array.isArray(s.w)) S.w = [s.w[0] | 0, s.w[1] | 0]; S.tm = +s.tm || 0;
        if (Array.isArray(s.s)) S.sn = s.s.map(a => { const b = []; for (let k = 2; k + 1 < a.length; k += 2) b.push([a[k], a[k + 1]]); return { alive: !!a[0], d: DIRS[a[1]] ? a[1] : 'r', b: b.length ? b : [[0, 0]], q: [] }; });
        if (Array.isArray(s.f)) S.fr = s.f.map(f => ({ x: f[0], y: f[1], t: f[2] }));
      },
      onAction(p, t, d) { if (t === 'dir' && S.sn[p]) pushDir(S.sn[p], d); },
      onFx: fxLocal,
      onKey(k, down) {
        if (!down) return;
        const m = { arrowup: 'u', w: 'u', arrowdown: 'd', s: 'd', arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r' }[k];
        if (m) key(m);
      },
      onPointer(type, w) {
        if (type === 'down') swipe = { x: w.cx, y: w.cy };
        else if (type === 'move' && swipe) {
          const dx = w.cx - swipe.x, dy = w.cy - swipe.y;
          if (Math.hypot(dx, dy) > 26) { key(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u')); swipe = { x: w.cx, y: w.cy }; }
        } else if (type === 'up' || type === 'cancel') swipe = null;
      },
    };
  },
});
})();
