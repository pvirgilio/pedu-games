/* Fio do Amor — cooperativo: os dois ligados por um fio estouram monstrinhos em ondas. */
(() => {
'use strict';
const { rnd, clamp, dist, F, rr, heart, oval, outlined } = PG.U;
const W = 1200, H = 700;
const EMO = ['❤️', '😘', '😂', '😱'];
const ECOL = ['#8f97bd', '#ff5a4e', '#7bd389', '#e6e9f2', '#6d7391', '#bfe3ff'];
const ES = [
  { r: 18, hp: 1, sp: 75, pts: 10 },   // nuvem de tristeza
  { r: 15, hp: 1, sp: 45, pts: 15 },   // espinho
  { r: 30, hp: 3, sp: 45, pts: 30 },   // ciúme
  { r: 14, hp: 1, sp: 105, pts: 20 },  // tesoura
  { r: 66, hp: 24, sp: 32, pts: 300 }, // chefão tédio
  { r: 17, hp: 2, sp: 85, pts: 25 },   // o ex
];
const PUN = ['+1 coração', 'Fio de ouro!', 'Câmera lenta!', 'Abraço +50%'];
const STARS = Array.from({ length: 110 }, () => ({ x: rnd(0, W), y: rnd(0, H * 0.8), s: Math.random() < 0.15 ? 3 : 2, sp: rnd(0.5, 2), ph: rnd(0, 6) }));

PG.register({
  id: 'fio', cat: 'acao', name: 'Fio do Amor', tag: 'Cooperativo · ação', color: '#ff6b81', solo: true, coop: true, landscape: true,
  desc: 'Ligados por um fio, vocês passam ele pelos monstrinhos e sobrevivem às ondas juntos.',
  icon: '<svg viewBox="0 0 64 64"><path d="M14 40 Q32 58 50 40" fill="none" stroke="#1b0a16" stroke-width="4" stroke-linecap="round"/><circle cx="14" cy="36" r="10" fill="#fff"/><circle cx="50" cy="36" r="10" fill="#ffc94a"/><circle cx="11" cy="34" r="2" fill="#1b0a16"/><circle cx="17" cy="34" r="2" fill="#1b0a16"/><circle cx="47" cy="34" r="2" fill="#1b0a16"/><circle cx="53" cy="34" r="2" fill="#1b0a16"/><path d="M32 22c-3-5-11-3-9 3 1 3 9 8 9 8s8-5 9-8c2-6-6-8-9-3z" fill="#1b0a16"/></svg>',
  create(api) {
    api.setWorld(W, H);
    const me = api.me, isHost = api.isHost, solo = api.solo, P = api.players;
    const sfx = {
      kill(c) { api.tone(480 + Math.min(c, 15) * 55, 0.13, 'triangle', 0.18, 900 + Math.min(c, 15) * 70); },
      tick() { api.sfx.tick(); }, hurt() { api.sfx.hit(); },
      hug() { [523, 659, 784, 1046].forEach((f, i) => api.tone(f, 0.55, 'triangle', 0.12, null, i * 0.07)); },
      pick() { api.sfx.coin(); }, cut() { api.noise(0.14, 0.3); api.tone(1300, 0.09, 'square', 0.05, 300); },
      wave() { api.tone(659, 0.2, 'triangle', 0.15); api.tone(988, 0.32, 'triangle', 0.15, null, 0.13); },
      emo() { api.tone(1046, 0.09, 'sine', 0.09, 1500); }, boss() { api.tone(110, 0.7, 'sawtooth', 0.12, 55); },
    };
    let parts = [], texts = [], rings = [], banner = null, shake = 0;
    const joy = { id: null, ox: 0, oy: 0, x: 0, y: 0 };

    api.root.innerHTML = '<div class="f-ctl"><div class="f-emos">' + EMO.map((e, i) => '<button data-e="' + i + '" aria-label="Mandar carinho ' + (i + 1) + '">' + e + '</button>').join('') +
      '</div><button class="f-hug">Abraço</button></div><div class="f-stick"><div class="f-knob"></div></div>';
    const stick = api.root.querySelector('.f-stick'), knob = api.root.querySelector('.f-knob');
    api.root.querySelector('.f-hug').addEventListener('pointerdown', e => { e.preventDefault(); pressHug(); });
    for (const b of api.root.querySelectorAll('.f-emos button')) b.onclick = () => { emote(+b.dataset.e); b.blur(); };

    function newP(i) {
      const x = i ? W / 2 + 110 : W / 2 - 110, y = H / 2 + 20;
      return { x, y, vx: 0, vy: 0, fx: i ? -1 : 1, fy: 0, inv: 0, emo: -1, emoT: 0, tx: x, ty: y, got: false, ang: 0 };
    }
    const G = { ph: 'play', P: [newP(0), newP(1)], hp: 5, mh: 5, sc: 0, wv: 0, cb: 0, cbT: 0, hug: 0, cut: 0, gold: 0, slow: 0, wt: 1.3, E: [], U: [], D: [], q: [], spT: 0, eid: 1, uid: 1, bm: 0, t: 0 };

    const ev = (k, x, y, a = 0, b = 0) => api.fx(k, [Math.round(x), Math.round(y), a, b]);
    function onFx(k, d) {
      const [x, y, a, b] = Array.isArray(d) ? d : [0, 0, 0, 0];
      switch (k) {
        case 'k':
          burst(x, y, ECOL[a] || '#fff', a === 4 ? 60 : 12); ftext(x, y - 14, '+' + b, '#fff', 18); sfx.kill(G.cb);
          if (a === 4) { shake = 14; sfx.boss(); showBanner('Vocês venceram o Tédio!', '+1 coração de presente'); }
          break;
        case 'x': burst(x, y, '#fff', 4, false); sfx.tick(); break;
        case 'h': burst(x, y, '#ff6b81', 14); shake = 12; sfx.hurt(); ftext(x, y - 30, 'ai!', '#ff6b81', 24); break;
        case 'p': sfx.pick(); ftext(x, y - 22, PUN[a] || '', '#ffc94a', 20); burst(x, y, '#ffc94a', 10); break;
        case 'c': sfx.cut(); ftext(x, y - 10, 'Cortaram o fio!', '#e6e9f2', 22); break;
        case 'g': rings.push({ x, y, t: 0 }); burst(x, y, '#ff6b81', 30); burst(x, y, '#ffc94a', 22); sfx.hug(); ftext(x, y - 40, 'Abraço!', '#fff', 36); shake = 6; break;
        case 'w': showBanner('Onda ' + a, a % 5 === 0 ? 'Chefão: o Tédio chegou' : ''); sfx.wave(); if (a % 5 === 0) sfx.boss(); break;
        case 'wc': ftext(W / 2, H / 2, 'Onda completa!', '#ffc94a', 30); break;
        case 'nh': if (a === me) api.toast('O abraço ainda está carregando'); break;
        case 'nf': if (a === me) api.toast('Cheguem pertinho pra abraçar!'); break;
        case 'emo': {
          const p = G.P[a]; if (!p || (!isHost && a === me)) break;
          p.emo = b | 0; p.emoT = 2.2; sfx.emo(); break;
        }
      }
    }
    function burst(x, y, col, n = 10, hearts = true) {
      for (let i = 0; i < n; i++) {
        const a = rnd(0, Math.PI * 2), s = rnd(60, 260);
        parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, l: rnd(0.5, 1.1), c: col, s: rnd(4, 9), h: hearts && Math.random() < 0.5 });
      }
      if (parts.length > 500) parts.splice(0, parts.length - 500);
    }
    function ftext(x, y, txt, col, size = 20) { texts.push({ x, y, txt, col, size, t: 0, l: 1.1 }); }
    function showBanner(t, s) { banner = { t, s, a: 0, l: 2.4 }; }
    function updFx(dt) {
      for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.93; p.vy = p.vy * 0.93 + 30 * dt; }
      parts = parts.filter(p => p.t < p.l);
      for (const t of texts) { t.t += dt; t.y -= 40 * dt; }
      texts = texts.filter(t => t.t < t.l);
      for (const r of rings) r.t += dt;
      rings = rings.filter(r => r.t < 0.7);
      if (banner) { banner.a += dt; if (banner.a > banner.l) banner = null; }
      shake = Math.max(0, shake - dt * 40);
      for (const p of G.P) if (p.emoT > 0) p.emoT -= dt;
    }

    /* ----- simulação (host) ----- */
    function myInput() {
      const k = api.keys; let x = 0, y = 0;
      if (k.a || k.arrowleft) x--; if (k.d || k.arrowright) x++;
      if (k.w || k.arrowup) y--; if (k.s || k.arrowdown) y++;
      const m = Math.hypot(x, y); if (m) { x /= m; y /= m; }
      if (joy.id !== null) { x = joy.x; y = joy.y; }
      return [x, y];
    }
    function moveP(p, dt, ix, iy) {
      const sp = 275, k = Math.min(1, dt * 14);
      p.vx += (ix * sp - p.vx) * k; p.vy += (iy * sp - p.vy) * k;
      p.x = clamp(p.x + p.vx * dt, 20, W - 20); p.y = clamp(p.y + p.vy * dt, 20, H - 20);
      const v = Math.hypot(p.vx, p.vy); if (v > 25) { p.fx = p.vx / v; p.fy = p.vy / v; }
    }
    function thread() {
      const [a, b] = G.P, d = Math.hypot(b.x - a.x, b.y - a.y), ml = G.gold > 0 ? 500 : 380;
      const sag = Math.min(36, Math.max(0, ml - d) * 0.16), my0 = (a.y + b.y) / 2, mx = (a.x + b.x) / 2;
      return { a, b, d, ml, mx, my: my0 + sag, cx: mx, cy: my0 + sag * 2, on: d <= ml && G.cut <= 0 };
    }
    function segD(px, py, ax, ay, bx, by) {
      const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
      let t = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
      return Math.hypot(px - ax - dx * t, py - ay - dy * t);
    }
    function startWave(n) {
      G.wv = n; const q = [];
      if (n % 5 === 0) { q.push(4); for (let k = 0; k < 3 + n / 5 * 2; k++) q.push(0); }
      else {
        const pool = [0, 0, 0];
        if (n >= 2) pool.push(1, 1); if (n >= 3) pool.push(2); if (n >= 4) pool.push(3, 3);
        if (n >= 6) pool.push(5, 5); if (n >= 8) pool.push(1, 2, 3);
        const c = 4 + Math.floor(n * 1.8);
        for (let k = 0; k < c; k++) q.push(pool[Math.floor(Math.random() * pool.length)]);
      }
      G.q = q; G.spT = 0.4; ev('w', W / 2, H / 2, n);
    }
    function spawn(t, x, y) {
      const s = ES[t];
      if (x === undefined) {
        for (let k = 0; k < 10; k++) {
          const side = Math.floor(Math.random() * 4);
          x = side === 0 ? 40 : side === 1 ? W - 40 : rnd(40, W - 40);
          y = side === 2 ? 40 : side === 3 ? H - 40 : rnd(40, H - 40);
          if (t === 4) { x = W / 2; y = 110; }
          if (G.P.every(p => Math.hypot(p.x - x, p.y - y) > 220)) break;
        }
      }
      const hp = t === 4 ? s.hp + G.wv * 2 : s.hp;
      const e = { id: G.eid++, t, x: clamp(x, 20, W - 20), y: clamp(y, 20, H - 20), vx: 0, vy: 0, r: s.r, hp, cd: 0, sp: t === 4 ? 1.2 : 0.6, st: t === 1 ? rnd(1, 2) : t === 5 ? 2.2 : t === 4 ? 2.5 : 0, st2: 4, m: 0, a: 0 };
      G.E.push(e); if (t === 4) G.bm = hp;
      return e;
    }
    function nearest(e) { const [a, b] = G.P; return Math.hypot(a.x - e.x, a.y - e.y) < Math.hypot(b.x - e.x, b.y - e.y) ? a : b; }
    function updE(e, dt, ks) {
      if (e.sp > 0) { e.sp -= dt; return; }
      e.cd -= dt; e.st -= dt;
      const tg = nearest(e); let dx = tg.x - e.x, dy = tg.y - e.y; const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m;
      const sp = ES[e.t].sp * ks; let wx = dx * sp, wy = dy * sp, steer = 3;
      switch (e.t) {
        case 0: { const w = Math.sin(G.t * 3 + e.id) * 0.6; wx = (dx - dy * w) * sp; wy = (dy + dx * w) * sp; break; }
        case 1:
          if (e.m === 0) { if (e.st <= 0) { e.m = 1; e.st = 0.55; } }
          else if (e.m === 1) { wx = wy = 0; steer = 8; if (e.st <= 0) { e.m = 2; e.st = 0.42; const v = 440 * (G.slow > 0 ? 0.5 : 1); e.vx = dx * v; e.vy = dy * v; } }
          else { steer = 0; if (e.st <= 0) { e.m = 0; e.st = rnd(1.4, 2.4); } }
          break;
        case 3: if (G.cut <= 0) { const T = thread(); const tx = T.mx - e.x, ty = T.my - e.y, mm = Math.hypot(tx, ty) || 1; wx = tx / mm * sp; wy = ty / mm * sp; } steer = 2.2; break;
        case 4:
          e.st2 -= dt;
          if (e.st <= 0) {
            e.st = 2.3; const o = rnd(0, 6.28);
            for (let k = 0; k < 10; k++) { const an = o + k * Math.PI / 5; G.D.push({ x: e.x + Math.cos(an) * e.r * 0.7, y: e.y + Math.sin(an) * e.r * 0.7, vx: Math.cos(an) * 165, vy: Math.sin(an) * 165, l: 5 }); }
          }
          if (e.st2 <= 0) { e.st2 = 5; if (G.E.length < 22) for (let k = 0; k < 2; k++) spawn(0, e.x + rnd(-50, 50), e.y + rnd(-50, 50)); }
          break;
        case 5: if (e.st <= 0) { e.m = e.m ? 0 : 1; e.st = e.m ? 1.3 : 2.2; } break;
      }
      if (steer > 0) { const k = Math.min(1, dt * steer); e.vx += (wx - e.vx) * k; e.vy += (wy - e.vy) * k; }
      e.x += e.vx * dt; e.y += e.vy * dt;
      const r = Math.min(e.r, 40);
      if (e.x < r) { e.x = r; e.vx = Math.abs(e.vx); } if (e.x > W - r) { e.x = W - r; e.vx = -Math.abs(e.vx); }
      if (e.y < r) { e.y = r; e.vy = Math.abs(e.vy); } if (e.y > H - r) { e.y = H - r; e.vy = -Math.abs(e.vy); }
      if (Math.abs(e.vx) + Math.abs(e.vy) > 5) e.a = Math.atan2(e.vy, e.vx);
    }
    const mult = () => Math.min(1 + Math.floor(G.cb / 3), 8);
    function kill(e) {
      if (e.dead) return; e.dead = true;
      G.cb++; G.cbT = 2.2;
      const pts = ES[e.t].pts * mult(); G.sc += pts;
      G.hug = Math.min(1, G.hug + (e.t === 4 ? 0.6 : 0.045));
      ev('k', e.x, e.y, e.t, pts);
      if (e.t === 4) { G.hp = Math.min(G.mh, G.hp + 1); G.D = []; dropPU(e.x, e.y, true); }
      else if (Math.random() < 0.085) dropPU(e.x, e.y);
    }
    function dropPU(x, y, force) {
      const pool = [1, 1, 1, 2, 2, 3, 3]; if (G.hp < G.mh) pool.push(0, 0, 0, 0);
      const t = force ? 0 : pool[Math.floor(Math.random() * pool.length)];
      G.U.push({ id: G.uid++, t, x: clamp(x, 30, W - 30), y: clamp(y, 30, H - 30), l: 9 });
    }
    function takePU(u) {
      if (u.t === 0) G.hp = Math.min(G.mh, G.hp + 1);
      if (u.t === 1) G.gold = 9;
      if (u.t === 2) G.slow = 6;
      if (u.t === 3) G.hug = Math.min(1, G.hug + 0.5);
      ev('p', u.x, u.y, u.t);
    }
    function hurt(i) {
      const p = G.P[i]; G.hp--; p.inv = 1.6; G.cb = 0; G.cbT = 0;
      ev('h', p.x, p.y, i);
      if (G.hp <= 0) {
        G.hp = 0; G.ph = 'over';
        api.end({ title: 'Fim de jogo', sub: (solo ? 'Você chegou' : 'Vocês chegaram') + ' até a onda ' + G.wv, big: G.sc, unit: 'pontos', record: G.sc });
      }
    }
    function tryHug(i) {
      if (G.ph !== 'play') return;
      const [a, b] = G.P;
      if (G.hug < 1) { ev('nh', 0, 0, i); return; }
      if (dist(a, b) > 130) { ev('nf', 0, 0, i); return; }
      G.hug = 0;
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      for (const e of G.E) {
        if (e.dead || Math.hypot(e.x - mx, e.y - my) > 280 + e.r) continue;
        if (e.t === 4) { e.hp -= 6; if (e.hp <= 0) kill(e); else ev('x', e.x, e.y); } else kill(e);
      }
      G.D = []; G.hp = Math.min(G.mh, G.hp + 1); a.inv = b.inv = 1;
      if (solo) api.fx('emo', [0, 1, 1, 0]);
      ev('g', mx, my);
    }
    function bot(b, dt) {
      const a = G.P[0]; b.ang += dt * 0.85;
      const R = G.hug >= 1 ? 45 : 200;
      const tx = clamp(a.x + Math.cos(b.ang) * R, 40, W - 40), ty = clamp(a.y + Math.sin(b.ang) * R * 0.75, 40, H - 40);
      let ix = tx - b.x, iy = ty - b.y; const m = Math.max(Math.hypot(ix, iy), 40); ix /= m; iy /= m;
      for (const e of G.E) {
        if (e.sp > 0 || (e.t === 5 && e.m === 1)) continue;
        const dx = b.x - e.x, dy = b.y - e.y, dd = Math.hypot(dx, dy) || 1;
        if (dd < e.r + 70) { ix += dx / dd * 1.6; iy += dy / dd * 1.6; }
      }
      const mm = Math.hypot(ix, iy); if (mm > 1) { ix /= mm; iy /= mm; }
      moveP(b, dt, ix, iy);
    }
    function hostStep(dt) {
      const [a, b] = G.P;
      if (!solo && b.got) { const k = Math.min(1, dt * 16); b.x += (b.tx - b.x) * k; b.y += (b.ty - b.y) * k; }
      if (G.ph !== 'play') return;
      G.t += dt;
      const [ix, iy] = myInput(); moveP(a, dt, ix, iy);
      if (solo) bot(b, dt);
      a.inv -= dt; b.inv -= dt; G.cut -= dt; G.gold -= dt; G.slow -= dt;
      if (G.cbT > 0) { G.cbT -= dt; if (G.cbT <= 0) G.cb = 0; }
      if (dist(a, b) < 130) G.hug = Math.min(1, G.hug + 0.06 * dt);
      if (G.wt > 0) { G.wt -= dt; if (G.wt <= 0) startWave(G.wv + 1); }
      else if (G.q.length) { G.spT -= dt; if (G.spT <= 0 && G.E.length < 26) { spawn(G.q.shift()); G.spT = Math.max(0.28, 1.05 - G.wv * 0.05); } }
      else if (!G.E.length) { ev('wc', W / 2, H / 2); G.wt = 3; }
      const ks = Math.min(1.6, 1 + 0.035 * (G.wv - 1)) * (G.slow > 0 ? 0.45 : 1);
      for (const e of G.E.slice()) updE(e, dt, ks);
      const ds = G.slow > 0 ? 0.45 : 1;
      for (const o of G.D) { o.x += o.vx * dt * ds; o.y += o.vy * dt * ds; o.l -= dt; }
      G.D = G.D.filter(o => o.l > 0 && o.x > -20 && o.x < W + 20 && o.y > -20 && o.y < H + 20);
      const T = thread();
      if (T.on) {
        const th = G.gold > 0 ? 12 : 7;
        for (const e of G.E) {
          if (e.dead || e.sp > 0 || (e.t === 5 && e.m === 1)) continue;
          const dd = Math.min(segD(e.x, e.y, a.x, a.y, T.mx, T.my), segD(e.x, e.y, T.mx, T.my, b.x, b.y));
          if (dd >= e.r + th) continue;
          if (e.t === 3) { if (G.gold <= 0) { G.cut = 2.5; ev('c', e.x, e.y); } kill(e); }
          else if (e.cd <= 0) {
            e.hp--; e.cd = e.t === 4 ? 0.22 : 0.3;
            if (e.hp <= 0) kill(e); else { ev('x', e.x, e.y); if (e.t === 2) e.r = Math.max(16, e.r - 5); }
          }
        }
      }
      for (let i = 0; i < 2; i++) {
        const p = G.P[i]; if (p.inv > 0) continue;
        let hit = false;
        for (const e of G.E) {
          if (e.dead || e.sp > 0 || (e.t === 5 && e.m === 1)) continue;
          if (Math.hypot(e.x - p.x, e.y - p.y) < e.r + 14) {
            hurt(i); hit = true;
            if (e.t !== 4) { const dx = e.x - p.x, dy = e.y - p.y, m = Math.hypot(dx, dy) || 1; e.vx = dx / m * 320; e.vy = dy / m * 320; if (e.t === 1) { e.m = 0; e.st = 1.5; } }
            break;
          }
        }
        if (!hit) for (const o of G.D) if (Math.hypot(o.x - p.x, o.y - p.y) < 20) { o.l = 0; hurt(i); break; }
        if (G.ph !== 'play') return;
      }
      for (const u of G.U) { u.l -= dt; for (const p of G.P) if (u.l > 0 && Math.hypot(u.x - p.x, u.y - p.y) < 30) { u.l = 0; takePU(u); } }
      G.U = G.U.filter(u => u.l > 0);
      G.E = G.E.filter(e => !e.dead);
    }
    function guestStep(dt) {
      const [a, b] = G.P;
      for (const p of G.P) if (p.inv > 0) p.inv -= dt;
      const k = Math.min(1, dt * 14); a.x += (a.tx - a.x) * k; a.y += (a.ty - a.y) * k;
      if (G.ph === 'play') { G.t += dt; const [ix, iy] = myInput(); moveP(b, dt, ix, iy); }
      const ke = Math.min(1, dt * 13);
      for (const e of G.E) {
        const ox = e.x, oy = e.y; e.x += (e.tx - e.x) * ke; e.y += (e.ty - e.y) * ke;
        const vx = e.x - ox, vy = e.y - oy; if (Math.abs(vx) + Math.abs(vy) > 0.3) e.a = Math.atan2(vy, vx);
      }
    }
    let firstSnap = true;
    function apply(s) {
      G.ph = s.ph === 'over' ? 'over' : 'play';
      G.hp = +s.hp || 0; G.mh = +s.mh || 5; G.sc = +s.sc || 0; G.wv = +s.wv || 0; G.cb = +s.cb || 0;
      G.hug = (+s.hg || 0) / 100; G.cut = s.ct ? 1 : 0; G.gold = s.gd ? 1 : 0; G.slow = s.sl ? 1 : 0; G.bm = +s.bm || 0;
      const p = Array.isArray(s.p) ? s.p : [], a = G.P[0];
      if (typeof p[0] === 'number') { a.tx = p[0]; a.ty = p[1]; if (firstSnap) { a.x = a.tx; a.y = a.ty; } }
      a.fx = (+p[2] || 0) / 10; a.fy = (+p[3] || 0) / 10; a.inv = p[4] ? 0.2 : 0; G.P[1].inv = p[5] ? 0.2 : 0;
      firstSnap = false;
      const old = new Map(G.E.map(e => [e.id, e])), ne = [];
      for (const r of Array.isArray(s.E) ? s.E : []) {
        if (!Array.isArray(r)) continue;
        const [id, t, x, y, rr2, hp, f] = r;
        let e = old.get(id); if (!e) e = { id, x, y, a: 0 };
        e.t = t | 0; e.tx = x; e.ty = y; e.r = +rr2 || 10; e.hp = hp; e.m = f & 3; e.sp = f & 4 ? 0.3 : 0;
        ne.push(e);
      }
      G.E = ne;
      G.U = (Array.isArray(s.U) ? s.U : []).map(r => ({ id: r[0], t: r[1] | 0, x: r[2], y: r[3], l: r[4] ? 1 : 5 }));
      G.D = (Array.isArray(s.D) ? s.D : []).map(r => ({ x: r[0], y: r[1] }));
    }
    function snap() {
      const R = Math.round, [a, b] = G.P;
      return {
        ph: G.ph, hp: G.hp, mh: G.mh, sc: G.sc, wv: G.wv, cb: G.cb, hg: R(G.hug * 100), ct: G.cut > 0 ? 1 : 0, gd: G.gold > 0 ? 1 : 0, sl: G.slow > 0 ? 1 : 0, bm: G.bm,
        p: [R(a.x), R(a.y), R(a.fx * 10), R(a.fy * 10), a.inv > 0 ? 1 : 0, b.inv > 0 ? 1 : 0],
        E: G.E.map(e => [e.id, e.t, R(e.x), R(e.y), R(e.r), e.hp, (e.m & 3) | (e.sp > 0 ? 4 : 0)]),
        U: G.U.map(u => [u.id, u.t, R(u.x), R(u.y), u.l < 2 ? 1 : 0]),
        D: G.D.slice(0, 40).map(o => [R(o.x), R(o.y)]),
      };
    }
    function onInput(i) {
      if (!i || typeof i.x !== 'number' || typeof i.y !== 'number') return;
      const b = G.P[1];
      b.tx = clamp(i.x, 0, W); b.ty = clamp(i.y, 0, H);
      if (!b.got) { b.got = true; b.x = b.tx; b.y = b.ty; }
      b.fx = (+i.fx || 0) / 10; b.fy = (+i.fy || 0) / 10;
    }
    function onAction(p, t, d) {
      if (t === 'hug') tryHug(p);
      else if (t === 'emo') api.fx('emo', [0, 0, p, (d | 0) % 4]);
    }
    function pressHug() { if (G.ph !== 'play') return; if (isHost) tryHug(0); else api.act('hug'); }
    function emote(i) {
      if (isHost) { api.fx('emo', [0, 0, 0, i]); return; }
      const p = G.P[me]; p.emo = i; p.emoT = 2.2; sfx.emo(); api.act('emo', i);
    }

    /* ----- desenho ----- */
    function drawBG(c) {
      const AT = api.AT;
      c.fillStyle = '#1f0a1a'; c.fillRect(0, 0, W, H);
      for (const s of STARS) { c.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(AT * s.sp + s.ph)); c.fillStyle = '#fff6e0'; c.fillRect(s.x, s.y, s.s, s.s); }
      c.globalAlpha = 1;
      c.save(); c.shadowColor = '#ffe9c4'; c.shadowBlur = 50; c.fillStyle = '#ffefd2'; c.beginPath(); c.arc(W - 290, 120, 36, 0, 7); c.fill(); c.restore();
      c.fillStyle = '#1f0a1a'; c.beginPath(); c.arc(W - 276, 110, 32, 0, 7); c.fill();
      c.fillStyle = '#180713'; c.beginPath(); c.moveTo(0, H); c.lineTo(0, H - 60);
      c.quadraticCurveTo(W * 0.25, H - 110, W * 0.5, H - 55); c.quadraticCurveTo(W * 0.75, H - 10, W, H - 70); c.lineTo(W, H); c.fill();
    }
    function house(c, x, by, w, h, wc) {
      c.fillStyle = '#2c1027'; c.fillRect(x + w * 0.16, by - h - w * 0.4, w * 0.12, w * 0.3);
      c.beginPath(); c.moveTo(x - w / 2 - 14, by - h); c.lineTo(x, by - h - w * 0.45); c.lineTo(x + w / 2 + 14, by - h); c.closePath(); c.fillStyle = '#43183a'; c.fill();
      c.fillStyle = '#2c1027'; c.fillRect(x - w / 2, by - h, w, h);
      const ww = w * 0.38, wh = h * 0.42, wx = x + w * 0.02, wy = by - h * 0.8;
      c.fillStyle = wc; c.fillRect(wx, wy, ww, wh);
    }
    function drawThread(c) {
      const T = thread(), { a, b } = T, AT = api.AT;
      c.lineCap = 'round';
      if (G.cut > 0) {
        c.strokeStyle = 'rgba(230,233,242,.6)'; c.lineWidth = 2.5;
        for (const [p, q] of [[a, b], [b, a]]) {
          c.beginPath(); c.moveTo(p.x, p.y);
          c.quadraticCurveTo(p.x + (q.x - p.x) * 0.12, p.y + (q.y - p.y) * 0.12 + 22, p.x + (q.x - p.x) * 0.2, p.y + (q.y - p.y) * 0.2 + 30); c.stroke();
        }
        return;
      }
      c.beginPath(); c.moveTo(a.x, a.y); c.quadraticCurveTo(T.cx, T.cy, b.x, b.y);
      if (!T.on) {
        c.setLineDash([6, 9]); c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 2; c.stroke(); c.setLineDash([]);
        c.font = F(600, 16); c.textAlign = 'center'; c.fillStyle = 'rgba(255,255,255,.75)'; outlined(c, 'longe demais!', T.mx, T.my - 14);
        return;
      }
      const gold = G.gold > 0, th = gold ? 12 : 7;
      let g; if (gold) g = '#ffd76a'; else { g = c.createLinearGradient(a.x, a.y, b.x, b.y); g.addColorStop(0, P[0].col); g.addColorStop(1, P[1].col); }
      const tense = T.d > T.ml * 0.85;
      c.strokeStyle = g; c.globalAlpha = 0.25; c.lineWidth = th * 2.6; c.stroke();
      c.globalAlpha = tense && Math.floor(AT * 10) % 2 ? 0.55 : 1; c.lineWidth = th * 0.6; c.stroke(); c.globalAlpha = 1;
      for (let k = 0; k < 3; k++) {
        const t = (AT * 0.35 + k / 3) % 1, u = 1 - t;
        const x = u * u * a.x + 2 * u * t * T.cx + t * t * b.x, y = u * u * a.y + 2 * u * t * T.cy + t * t * b.y;
        heart(c, x, y, 10); c.fillStyle = gold ? '#fff4c2' : '#fff'; c.fill();
      }
    }
    function face(c, r, k) {
      const ex = r * 0.32, ey = -r * 0.08, er = Math.max(2, r * 0.13), AT = api.AT;
      c.fillStyle = '#1b0a16'; c.strokeStyle = '#1b0a16'; c.lineWidth = Math.max(2, r * 0.08); c.lineCap = 'round';
      if (k === 'sleepy') {
        c.beginPath(); c.moveTo(-ex - er * 1.6, ey); c.lineTo(-ex + er * 1.6, ey); c.moveTo(ex - er * 1.6, ey); c.lineTo(ex + er * 1.6, ey); c.stroke();
        oval(c, 0, r * 0.34, r * 0.13, r * 0.17 * (1 + Math.sin(AT * 2) * 0.3)); return;
      }
      if (k === 'jealous') { oval(c, -ex, ey, er * 1.3, er * 0.55); oval(c, ex, ey, er * 1.3, er * 0.55); c.beginPath(); c.moveTo(-r * 0.2, r * 0.4); c.lineTo(r * 0.22, r * 0.34); c.stroke(); return; }
      oval(c, -ex, ey, er, er); oval(c, ex, ey, er, er);
      c.beginPath();
      if (k === 'angry') { c.moveTo(-ex - er * 1.5, ey - er * 2); c.lineTo(-ex + er, ey - er); c.moveTo(ex + er * 1.5, ey - er * 2); c.lineTo(ex - er, ey - er); c.moveTo(-r * 0.25, r * 0.42); c.lineTo(r * 0.25, r * 0.42); }
      else c.arc(0, r * 0.55, r * 0.22, Math.PI * 1.15, Math.PI * 1.85);
      c.stroke();
    }
    function blob(c, arr, r) { c.beginPath(); for (const [x, y, k] of arr) { c.moveTo(x * r + k * r, y * r); c.arc(x * r, y * r, k * r, 0, Math.PI * 2); } c.fill(); }
    function drawE(c, e) {
      const AT = api.AT; let s = 1, al = 1;
      if (e.sp > 0) { s = isHost ? Math.max(0.15, 1 - e.sp / 0.6) : 0.6; al = 0.55; }
      if (e.t === 5 && e.m === 1) al = 0.16;
      c.save(); c.translate(e.x, e.y); c.globalAlpha = al; c.scale(s, s);
      const r = e.r;
      switch (e.t) {
        case 0: c.fillStyle = '#8f97bd'; blob(c, [[-0.45, 0.15, 0.62], [0.45, 0.15, 0.62], [0, -0.3, 0.72], [0, 0.25, 0.65]], r); face(c, r, 'sad'); break;
        case 1: {
          const fl = e.m === 1 && Math.floor(AT * 16) % 2, rot = AT * (e.m === 2 ? 12 : 2);
          c.beginPath(); for (let k = 0; k < 18; k++) { const an = rot + k * Math.PI / 9, r2 = k % 2 ? r * 0.72 : r * 1.28; c.lineTo(Math.cos(an) * r2, Math.sin(an) * r2); } c.closePath();
          c.fillStyle = fl ? '#fff' : '#ff5a4e'; c.fill(); face(c, r * 0.9, 'angry'); break;
        }
        case 2: {
          c.beginPath(); for (let k = 0; k <= 24; k++) { const an = k / 24 * Math.PI * 2, r2 = r * (1 + Math.sin(an * 5 + AT * 4) * 0.06); c.lineTo(Math.cos(an) * r2, Math.sin(an) * r2); }
          c.fillStyle = '#7bd389'; c.fill(); face(c, r, 'jealous'); break;
        }
        case 3: {
          c.rotate(e.a || 0); const sn = Math.sin(AT * 14) * 0.25 + 0.3;
          for (const sd of [-1, 1]) {
            c.save(); c.rotate(sd * sn);
            c.fillStyle = '#e6e9f2'; oval(c, r * 0.55, 0, r * 0.95, r * 0.22);
            c.strokeStyle = '#ff5a4e'; c.lineWidth = r * 0.22; c.beginPath(); c.arc(-r * 0.75, 0, r * 0.38, 0, 7); c.stroke(); c.restore();
          }
          c.fillStyle = '#555'; oval(c, 0, 0, r * 0.15, r * 0.15); break;
        }
        case 4: {
          c.fillStyle = '#6d7391'; blob(c, [[-0.55, 0.15, 0.6], [0.55, 0.15, 0.6], [0, -0.25, 0.75], [-0.25, 0.3, 0.6], [0.3, 0.3, 0.6], [-0.78, -0.1, 0.4], [0.78, -0.1, 0.4]], r);
          face(c, r * 0.8, 'sleepy');
          c.fillStyle = '#fff'; c.font = F(700, 24); c.textAlign = 'center';
          for (let k = 0; k < 3; k++) { const t = (AT * 0.5 + k / 3) % 1; c.globalAlpha = al * (1 - t); c.fillText('z', r * 0.65 + t * 30, -r * 0.6 - t * 60); }
          break;
        }
        case 5: {
          c.beginPath(); c.arc(0, -r * 0.15, r, Math.PI, 0); c.lineTo(r, r * 0.85);
          for (let k = 0; k < 4; k++) { const x1 = r - (k + 0.5) * r / 2, x2 = r - (k + 1) * r / 2; c.quadraticCurveTo(x1, r * (k % 2 ? 1.2 : 0.55) + Math.sin(AT * 6 + k) * 2, x2, r * 0.85); }
          c.closePath(); c.fillStyle = '#bfe3ff'; c.fill();
          c.fillStyle = '#1b0a16'; oval(c, -r * 0.33, -r * 0.2, r * 0.13, r * 0.2); oval(c, r * 0.33, -r * 0.2, r * 0.13, r * 0.2);
          c.font = F(700, Math.round(r * 0.6)); c.textAlign = 'center'; c.fillText('ex', 0, r * 0.55); break;
        }
      }
      c.restore();
    }
    function drawU(c, u) {
      const AT = api.AT;
      if (u.l < 2 && Math.floor(AT * 8) % 2) return;
      const y = u.y + Math.sin(AT * 3 + u.id) * 4, col = ['#ff6b81', '#ffc94a', '#6aa8ff', '#f78fb3'][u.t];
      c.save(); c.translate(u.x, y);
      c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.arc(0, 0, 20, 0, 7); c.fill(); c.lineWidth = 2.5; c.strokeStyle = col; c.stroke();
      c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round';
      if (u.t === 0) { heart(c, 0, 1, 20); c.fill(); }
      if (u.t === 1) { c.lineWidth = 3.5; c.beginPath(); c.moveTo(-11, 5); c.quadraticCurveTo(0, -16, 11, 5); c.stroke(); oval(c, -11, 5, 3.5, 3.5); oval(c, 11, 5, 3.5, 3.5); }
      if (u.t === 2) { c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 10, 0, 7); c.moveTo(0, 0); c.lineTo(0, -7); c.moveTo(0, 0); c.lineTo(5, 3); c.stroke(); }
      if (u.t === 3) { heart(c, -5, 0, 13); c.fill(); heart(c, 6, 3, 13); c.fill(); }
      c.restore();
    }
    function drawP(c, p, i) {
      const AT = api.AT, col = P[i].col, blink = p.inv > 0 && Math.floor(AT * 14) % 2 ? 0.35 : 1;
      c.globalAlpha = blink;
      c.save(); c.translate(p.x, p.y);
      c.fillStyle = 'rgba(0,0,0,.3)'; oval(c, 0, 19, 15, 5);
      if (i === me) { c.strokeStyle = col; c.globalAlpha = blink * 0.6; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 19, 22, 7, 0, 0, 7); c.stroke(); c.globalAlpha = blink; }
      const spd = Math.hypot(p.vx || 0, p.vy || 0);
      c.translate(0, -Math.abs(Math.sin(AT * 12)) * Math.min(1, spd / 200) * 4);
      c.strokeStyle = col; c.lineWidth = 2.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -17); c.quadraticCurveTo(5, -24, 2, -29); c.stroke();
      heart(c, 2, -31, 12); c.fillStyle = col; c.fill();
      c.beginPath(); c.arc(0, 0, 18, 0, 7); c.fillStyle = col; c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.22)'; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.3)'; oval(c, -6, -9, 5, 4);
      const ex = (p.fx || 0) * 3, ey = (p.fy || 0) * 2.5;
      c.fillStyle = '#fff'; oval(c, -6 + ex, -2 + ey, 4.6, 5.6); oval(c, 6 + ex, -2 + ey, 4.6, 5.6);
      c.fillStyle = '#1b0a16'; oval(c, -6 + ex * 1.4, -1.5 + ey * 1.3, 2.4, 2.8); oval(c, 6 + ex * 1.4, -1.5 + ey * 1.3, 2.4, 2.8);
      c.fillStyle = 'rgba(255,80,120,.45)'; oval(c, -11, 7, 3.6, 2.4); oval(c, 11, 7, 3.6, 2.4);
      c.restore(); c.globalAlpha = 1;
      c.font = F(600, 15); c.textAlign = 'center'; c.fillStyle = '#fff3f5'; outlined(c, api.name(i), p.x, p.y + 40);
      if (p.emoT > 0 && EMO[p.emo]) {
        c.globalAlpha = Math.min(1, p.emoT * 2); c.font = '32px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
        c.fillText(EMO[p.emo], p.x, p.y - 46 - (2.2 - p.emoT) * 12); c.globalAlpha = 1;
      }
    }
    function drawHUD(c) {
      const AT = api.AT; c.textBaseline = 'alphabetic';
      for (let i = 0; i < G.mh; i++) { heart(c, 38 + i * 36, 40, 28); c.fillStyle = i < G.hp ? '#ff6b81' : 'rgba(255,255,255,.12)'; c.fill(); }
      c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = F(700, 38); outlined(c, String(G.sc), W / 2, 50);
      if (mult() >= 2) { c.font = F(700, 21); c.fillStyle = '#ffc94a'; outlined(c, 'Combo x' + mult(), W / 2, 76); }
      c.textAlign = 'right'; c.font = F(600, 24); c.fillStyle = '#fff3f5'; outlined(c, 'Onda ' + G.wv, W - 26, 46);
      let px = 22;
      const pill = (t, col) => { c.font = F(600, 15); const w = c.measureText(t).width + 22; c.fillStyle = col; rr(c, px, 64, w, 26, 13); c.fill(); c.fillStyle = '#1b0a16'; c.textAlign = 'left'; c.fillText(t, px + 11, 82); px += w + 8; };
      if (G.gold > 0) pill('Fio de ouro', '#ffc94a');
      if (G.slow > 0) pill('Câmera lenta', '#6aa8ff');
      if (G.cut > 0) pill('Fio cortado', '#e6e9f2');
      const bs = G.E.find(e => e.t === 4);
      if (bs && G.bm) {
        const w = 360, x = W / 2 - w / 2, y = 100;
        c.fillStyle = 'rgba(0,0,0,.45)'; rr(c, x, y, w, 14, 7); c.fill();
        c.fillStyle = '#ff5a4e'; rr(c, x, y, Math.max(14, w * clamp(bs.hp / G.bm, 0, 1)), 14, 7); c.fill();
        c.font = F(600, 15); c.textAlign = 'center'; c.fillStyle = '#fff'; outlined(c, 'Tédio', W / 2, y - 5);
      }
      const w = 300, x = W / 2 - w / 2, y = H - 34, full = G.hug >= 1;
      c.fillStyle = 'rgba(0,0,0,.5)'; rr(c, x, y, w, 16, 8); c.fill();
      c.fillStyle = full && Math.floor(AT * 6) % 2 ? '#ffc94a' : '#ff6b81'; rr(c, x, y, Math.max(16, w * G.hug), 16, 8); c.fill();
      const near = dist(G.P[0], G.P[1]) < 130;
      c.font = F(600, 17); c.textAlign = 'center'; c.fillStyle = '#fff';
      outlined(c, full ? (near ? (api.touch ? 'Toque em Abraço!' : 'Aperta ESPAÇO pra abraçar!') : 'Cheguem pertinho pra abraçar') : 'Abraço', W / 2, y - 9);
    }
    function render(c) {
      const sx = shake ? (Math.random() - 0.5) * shake : 0, sy = shake ? (Math.random() - 0.5) * shake : 0;
      c.save(); c.translate(sx, sy);
      drawBG(c);
      c.globalAlpha = 0.35; house(c, 70, H - 20, 100, 80, P[0].col); house(c, W - 70, H - 20, 100, 80, P[1].col); c.globalAlpha = 1;
      c.strokeStyle = 'rgba(255,107,129,.2)'; c.lineWidth = 4; c.strokeRect(2, 2, W - 4, H - 4);
      for (const u of G.U) drawU(c, u);
      drawThread(c);
      for (const e of G.E) drawE(c, e);
      c.fillStyle = '#7fb8ff';
      for (const o of G.D) { c.beginPath(); c.arc(o.x, o.y, 6.5, 0, Math.PI); c.lineTo(o.x, o.y - 13); c.closePath(); c.fill(); }
      const o = me ? 0 : 1; drawP(c, G.P[o], o); drawP(c, G.P[me], me);
      for (const p of parts) {
        c.globalAlpha = Math.max(0, 1 - p.t / p.l); c.fillStyle = p.c;
        if (p.h) { heart(c, p.x, p.y, p.s * 1.8); c.fill(); } else oval(c, p.x, p.y, p.s / 2, p.s / 2);
      }
      c.globalAlpha = 1;
      for (const r of rings) {
        const k = r.t / 0.6, rad = 290 * (1 - (1 - Math.min(1, k)) ** 3);
        c.globalAlpha = Math.max(0, 1 - k); c.strokeStyle = '#ff6b81'; c.lineWidth = 10; c.beginPath(); c.arc(r.x, r.y, rad, 0, 7); c.stroke();
        c.strokeStyle = '#ffc94a'; c.lineWidth = 4; c.beginPath(); c.arc(r.x, r.y, rad * 0.8, 0, 7); c.stroke();
      }
      c.globalAlpha = 1; c.textAlign = 'center';
      for (const t of texts) { c.globalAlpha = Math.max(0, 1 - t.t / t.l); c.font = F(700, t.size); c.fillStyle = t.col; outlined(c, t.txt, t.x, t.y); }
      c.globalAlpha = 1;
      drawHUD(c);
      if (banner) {
        const a = Math.max(0, Math.min(1, banner.a * 4, (banner.l - banner.a) * 3));
        c.globalAlpha = a; c.textAlign = 'center'; c.font = F(700, 64); c.fillStyle = '#fff'; outlined(c, banner.t, W / 2, H * 0.4);
        if (banner.s) { c.font = F(600, 24); c.fillStyle = '#ffc94a'; outlined(c, banner.s, W / 2, H * 0.4 + 42); }
        c.globalAlpha = 1;
      }
      c.restore();
    }
    function onPointer(type, w) {
      if (w.pt === 'mouse') return;
      if (type === 'down') {
        if (joy.id !== null) return;
        joy.id = w.id; joy.ox = w.cx; joy.oy = w.cy; joy.x = joy.y = 0;
        stick.style.left = w.cx + 'px'; stick.style.top = w.cy + 'px'; stick.style.display = 'block'; knob.style.transform = '';
      } else if (type === 'move') {
        if (w.id !== joy.id) return;
        let dx = w.cx - joy.ox, dy = w.cy - joy.oy; const m = Math.hypot(dx, dy), R = 55;
        if (m > R) { dx *= R / m; dy *= R / m; }
        joy.x = dx / R; joy.y = dy / R; knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      } else if (w.id === joy.id) { joy.id = null; joy.x = joy.y = 0; stick.style.display = 'none'; }
    }
    return {
      update(dt) { if (isHost) hostStep(dt); else guestStep(dt); updFx(dt); },
      idle(dt) { updFx(dt); },
      render, snap, apply, onInput, onAction, onFx, onPointer,
      input() { const b = G.P[1], R = Math.round; return { x: R(b.x), y: R(b.y), fx: R(b.fx * 10), fy: R(b.fy * 10) }; },
      onKey(k, down, e) {
        if (!down) return;
        if ((k === ' ' || k === 'e') && !e.repeat) pressHug();
        if (k.length === 1 && '1234'.includes(k)) emote(+k - 1);
      },
    };
  },
});
})();
