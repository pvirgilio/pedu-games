/* Bombinhas — labirinto de bombas: exploda os presentes, pegue poderes e pegue o outro na explosão. Melhor de 5. */
(() => {
'use strict';
const { rnd, clamp, F, rr, oval, outlined } = PG.U;
const GW = 15, GH = 11, CS = 56, W = 1200, H = 700, OX = (W - GW * CS) / 2, OY = (H - GH * CS) / 2, WIN = 3, ROUND_T = 150;
const BOXC = ['#ff6b81', '#5cc8ff', '#ffc94a', '#b48cff', '#7bd389', '#ff9f43'];
const PU_TXT = ['+1 bomba', '+ alcance', '+ velocidade'];
const pillar = (x, y) => x === 0 || y === 0 || x === GW - 1 || y === GH - 1 || (x % 2 === 0 && y % 2 === 0);
const SAFE = new Set(['1,1', '2,1', '1,2', '3,1', '1,3', `${GW - 2},${GH - 2}`, `${GW - 3},${GH - 2}`, `${GW - 2},${GH - 3}`, `${GW - 4},${GH - 2}`, `${GW - 2},${GH - 4}`]);
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

PG.register({
  id: 'bombinhas', cat: 'acao', isNew: true, name: 'Bombinhas', tag: 'Labirinto · explosões', color: '#ff7a59', solo: true, landscape: true,
  desc: 'Solte bombas no labirinto, exploda os presentes, pegue poderes e pegue o outro na explosão. Melhor de 5.',
  icon: '<svg viewBox="0 0 64 64"><circle cx="28" cy="38" r="18" fill="#1b0a16"/><circle cx="21" cy="31" r="5" fill="#fff" fill-opacity=".45"/><rect x="34" y="16" width="10" height="9" rx="2" fill="#5b6474" transform="rotate(35 39 20)"/><path d="M44 16q6-8 12-4" stroke="#1b0a16" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M56 6l2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1z" fill="#ffc94a" stroke="#1b0a16" stroke-width="1.5"/></svg>',
  create(api) {
    api.setWorld(W, H);
    const me = api.me, isHost = api.isHost, solo = api.solo, P = api.players, fx = PG.FX();
    const spawn = i => i ? { x: GW - 1.5, y: GH - 1.5 } : { x: 1.5, y: 1.5 };
    function newMap() {
      const m = [];
      for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) m.push(pillar(x, y) ? 1 : (!SAFE.has(x + ',' + y) && Math.random() < 0.62 ? 2 : 0));
      return m;
    }
    const S = { ph: 'count', t: 2.5, rd: 1, w: [0, 0], m: newMap(), bombs: [], blast: [], pu: [], st: [mkSt(), mkSt()], tm: ROUND_T, dead: [0, 0], endT: 0 };
    function mkSt() { return { nb: 1, rg: 2, sp: 0 }; }
    const pl = [Object.assign(spawn(0), { face: [0, 1], walk: 0, tx: 1.5, ty: 1.5 }), Object.assign(spawn(1), { face: [0, -1], walk: 0, tx: GW - 1.5, ty: GH - 1.5 })];
    let dirStack = [], bombQ = false, joy = null, lastRd = 1, botPath = null, botT = 0, deadAnim = [0, 0];
    const hold = PG.pad([{ id: 'b', label: 'Bomba', big: true, style: { right: '16px', bottom: '74px', background: 'rgba(255,122,89,.5)' }, tap: () => { bombQ = true; } }]);

    const cellOf = p => [Math.floor(p.x), Math.floor(p.y)];
    const bombAt = (x, y) => S.bombs.find(b => b.x === x && b.y === y);
    function free(x, y, p) {
      if (x < 0 || y < 0 || x >= GW || y >= GH || S.m[y * GW + x]) return false;
      const b = bombAt(x, y); if (b && p) { const [px, py] = cellOf(p); if (px !== x || py !== y) return false; }
      return true;
    }
    function tryAxis(p, dx, dy, sp) {
      const al = dx ? 'x' : 'y', pp = dx ? 'y' : 'x', d = dx || dy;
      const lane = Math.floor(p[pp]) + 0.5, off = p[pp] - lane;
      const cA = Math.floor(p[al]) + d;
      const cellXY = (a, b) => dx ? [a, b] : [b, a];
      if (Math.abs(off) > 0.06) {
        const [ax, ay] = cellXY(cA, Math.floor(p[pp]));
        if (free(ax, ay, p)) { p[pp] -= Math.sign(off) * Math.min(sp, Math.abs(off)); return; }
        const ol = Math.floor(p[pp]) + Math.sign(off), [bx, by] = cellXY(cA, ol), [cx, cy] = cellXY(Math.floor(p[al]), ol);
        if (Math.abs(off) > 0.2 && free(bx, by, p) && free(cx, cy, p)) p[pp] += Math.sign(off) * Math.min(sp, 1 - Math.abs(off));
        return;
      }
      p[pp] = lane;
      const cur = Math.floor(p[al]), pos = p[al] + d * sp, center = cur + 0.5, [nx, ny] = cellXY(cur + d, Math.floor(p[pp]));
      if ((d > 0 && pos > center) || (d < 0 && pos < center)) { if (!free(nx, ny, p)) { p[al] = center; return; } }
      p[al] = pos;
    }
    function movePl(p, i, dx, dy, dt) {
      if (!dx && !dy) return;
      const sp = (3.1 + S.st[i].sp * 0.55) * dt;
      p.face = [dx, dy]; p.walk += dt;
      tryAxis(p, dx, dy, sp);
    }
    function myDir() {
      if (joy && Math.hypot(joy.x, joy.y) > 0.3) return Math.abs(joy.x) > Math.abs(joy.y) ? [Math.sign(joy.x), 0] : [0, Math.sign(joy.y)];
      const k = api.keys, map = { arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0], arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1] };
      dirStack = dirStack.filter(x => k[x]);
      const top = dirStack[dirStack.length - 1];
      return top ? map[top] : [0, 0];
    }
    function placeBomb(i, x, y) {
      if (S.ph !== 'play' || S.dead[i]) return;
      const p = pl[i], [px, py] = cellOf(p);
      if (Math.abs(px - x) + Math.abs(py - y) > 1) { x = px; y = py; }
      if (S.m[y * GW + x] || bombAt(x, y) || S.bombs.filter(b => b.o === i).length >= S.st[i].nb) return;
      S.bombs.push({ x, y, t: 2.3, o: i, rg: S.st[i].rg });
      api.fx('place', [x, y]);
    }
    function blastCells(b, m) {
      const out = [[b.x, b.y]];
      for (const [dx, dy] of DIRS) for (let k = 1; k <= b.rg; k++) {
        const x = b.x + dx * k, y = b.y + dy * k, v = m[y * GW + x];
        if (v === 1) break; out.push([x, y]); if (v === 2) break;
      }
      return out;
    }
    function explode(b) {
      S.bombs = S.bombs.filter(o => o !== b);
      const cells = blastCells(b, S.m), broke = [];
      for (const [x, y] of cells) {
        const k = y * GW + x;
        if (S.m[k] === 2) { S.m[k] = 0; broke.push([x, y]); }
        S.pu = S.pu.filter(u => !(u.x === x && u.y === y));
        S.blast.push({ x, y, t: 0.55 });
        const o = bombAt(x, y); if (o) explode(o);
      }
      for (const [x, y] of broke) if (Math.random() < 0.32) S.pu.push({ x, y, k: Math.floor(rnd(0, 3)) });
      api.fx('boom', [b.x, b.y, cells.map(([x, y]) => x + y * GW), broke.map(([x, y]) => x + y * GW)]);
    }
    function hostStep(dt) {
      if (S.ph === 'count') { S.t -= dt; if (S.t <= 0) { S.ph = 'play'; api.fx('go', 0); } return; }
      if (S.ph === 'round') { S.t -= dt; if (S.t <= 0) newRound(); return; }
      if (S.ph !== 'play') return;
      S.tm -= dt;
      for (const b of S.bombs.slice()) { b.t -= dt; if (b.t <= 0 && S.bombs.includes(b)) explode(b); }
      for (const e of S.blast) e.t -= dt; S.blast = S.blast.filter(e => e.t > 0);
      for (let i = 0; i < 2; i++) {
        if (S.dead[i]) continue;
        const [x, y] = cellOf(pl[i]);
        if (S.blast.some(e => e.x === x && e.y === y)) { S.dead[i] = 1; S.endT = S.endT || 0.45; api.fx('die', [i, pl[i].x, pl[i].y]); }
        const u = S.pu.find(u => u.x === x && u.y === y);
        if (u) { const s = S.st[i]; if (u.k === 0) s.nb = Math.min(6, s.nb + 1); if (u.k === 1) s.rg = Math.min(7, s.rg + 1); if (u.k === 2) s.sp = Math.min(4, s.sp + 1); S.pu = S.pu.filter(o => o !== u); api.fx('pu', [i, u.k, x, y]); }
      }
      if (S.endT > 0) { S.endT -= dt; if (S.endT <= 0) endRound(S.dead[0] && S.dead[1] ? -1 : S.dead[0] ? 1 : 0); }
      else if (S.tm <= 0) endRound(-1);
    }
    function endRound(win) {
      if (win >= 0) S.w[win]++;
      api.fx('round', [win, S.w[0], S.w[1]]);
      if (win >= 0 && S.w[win] >= WIN) { S.ph = 'over'; api.end({ winner: win, sub: 'Rodadas vencidas', big: S.w[0] + ' × ' + S.w[1] }); return; }
      S.ph = 'round'; S.t = 2.6;
    }
    function newRound() {
      S.rd++; S.m = newMap(); S.bombs = []; S.blast = []; S.pu = []; S.st = [mkSt(), mkSt()]; S.tm = ROUND_T; S.dead = [0, 0]; S.endT = 0;
      S.ph = 'count'; S.t = 2.2; resetMine(); if (solo) Object.assign(pl[1], spawn(1));
    }
    function resetMine() { Object.assign(pl[me], spawn(me)); deadAnim = [0, 0]; botPath = null; }
    /* ---- bot ---- */
    function danger() {
      const d = new Set(S.blast.map(e => e.x + e.y * GW));
      for (const b of S.bombs) for (const [x, y] of blastCells(b, S.m)) d.add(x + y * GW);
      return d;
    }
    function bfs(sx, sy, goal, avoid, maxD = 30) {
      const prev = new Map([[sx + sy * GW, -1]]), q = [[sx, sy, 0]];
      while (q.length) {
        const [x, y, d] = q.shift(), k = x + y * GW;
        if (goal(x, y, k) && d > 0) { const path = [k]; let c = k; while (prev.get(c) !== -1 && prev.get(c) !== sx + sy * GW) { c = prev.get(c); path.unshift(c); } return path; }
        if (goal(x, y, k) && d === 0) return [];
        if (d >= maxD) continue;
        for (const [dx, dy] of DIRS) {
          const nx = x + dx, ny = y + dy, nk = nx + ny * GW;
          if (prev.has(nk) || S.m[nk] || bombAt(nx, ny) || avoid(nk)) continue;
          prev.set(nk, k); q.push([nx, ny, d + 1]);
        }
      }
      return null;
    }
    function botThink() {
      const b = pl[1], [bx, by] = cellOf(b), dg = danger(), o = pl[0], [ox, oy] = cellOf(o);
      if (dg.has(bx + by * GW)) { botPath = bfs(bx, by, (x, y, k) => !dg.has(k), k => S.blast.some(e => e.x + e.y * GW === k)); return; }
      const near = (x, y) => DIRS.some(([dx, dy]) => S.m[(y + dy) * GW + x + dx] === 2);
      const enemyLine = (x, y) => { if (S.dead[0]) return false; const tmp = { x, y, rg: S.st[1].rg }; return blastCells(tmp, S.m).some(([cx, cy]) => cx === ox && cy === oy); };
      if (S.bombs.filter(q => q.o === 1).length < S.st[1].nb && (near(bx, by) || enemyLine(bx, by))) {
        const tmp = { x: bx, y: by, rg: S.st[1].rg }, extra = new Set(blastCells(tmp, S.m).map(([x, y]) => x + y * GW));
        const esc = bfs(bx, by, (x, y, k) => !dg.has(k) && !extra.has(k), k => dg.has(k) && !extra.has(k), 6);
        if (esc && esc.length) { placeBomb(1, bx, by); botPath = esc; return; }
      }
      const pu = S.pu.length ? (x, y) => S.pu.some(u => u.x === x && u.y === y) : null;
      botPath = (pu && bfs(bx, by, (x, y) => pu(x, y), k => dg.has(k), 12)) || bfs(bx, by, (x, y, k) => (near(x, y) || enemyLine(x, y)) && !dg.has(k), k => dg.has(k), 40) || [];
    }
    function botMove(dt) {
      const b = pl[1];
      if (!botPath || !botPath.length) return;
      const k = botPath[0], tx = k % GW + 0.5, ty = Math.floor(k / GW) + 0.5;
      if (Math.abs(b.x - tx) < 0.08 && Math.abs(b.y - ty) < 0.08) { b.x = tx; b.y = ty; botPath.shift(); return; }
      const dx = Math.abs(tx - b.x) > 0.06 ? Math.sign(tx - b.x) : 0, dy = dx ? 0 : Math.sign(ty - b.y);
      movePl(b, 1, dx, dy, dt);
    }
    function onFx(t, d) {
      const a = Array.isArray(d) ? d : [];
      if (t === 'place') api.tone(330, 0.07, 'triangle', 0.1, 220);
      else if (t === 'boom') {
        const [x, y, cells, broke] = a;
        api.sfx.boom(); fx.shake(9);
        for (const k of cells || []) fx.burst(OX + (k % GW + 0.5) * CS, OY + (Math.floor(k / GW) + 0.5) * CS, ['#ffe66b', '#ff9f43', '#ff5a4e'], 4, { max: 120, lmax: 0.5 });
        for (const k of broke || []) { const c = BOXC[k % BOXC.length]; fx.burst(OX + (k % GW + 0.5) * CS, OY + (Math.floor(k / GW) + 0.5) * CS, [c, '#fff', '#ffc94a'], 16, { max: 260, shape: 's', g: 400 }); }
        if (!isHost) for (const k of cells || []) S.blast.push({ x: k % GW, y: Math.floor(k / GW), t: 0.55 });
      } else if (t === 'die') { const [i, x, y] = a; deadAnim[i] = 1; fx.burst(OX + x * CS, OY + y * CS, [P[i].col, '#fff'], 40, { max: 340 }); api.sfx.hit(); }
      else if (t === 'pu') { const [i, k, x, y] = a; api.sfx.coin(); fx.text(OX + (x + 0.5) * CS, OY + y * CS, PU_TXT[k], '#ffc94a', 20); }
      else if (t === 'round') { const [win, w0, w1] = a; fx.banner(win < 0 ? 'Empate na rodada' : solo ? (win === 0 ? 'Rodada sua!' : 'Rodada do bot') : win === me ? 'Rodada sua!' : 'Rodada de ' + api.name(win), w0 + ' × ' + w1, 2.4); }
      else if (t === 'go') { api.sfx.ding(); fx.banner('Valendo!', '', 0.9); }
    }
    function drawPU(c, u) {
      const x = OX + u.x * CS, y = OY + u.y * CS + Math.sin(api.AT * 4 + u.x) * 2, col = ['#ff7a59', '#ffc94a', '#5cc8ff'][u.k];
      c.save(); c.shadowColor = col; c.shadowBlur = 14; c.fillStyle = '#16233f'; rr(c, x + 8, y + 8, CS - 16, CS - 16, 10); c.fill(); c.restore();
      c.strokeStyle = col; c.lineWidth = 3; rr(c, x + 8, y + 8, CS - 16, CS - 16, 10); c.stroke();
      const cx = x + CS / 2, cy = y + CS / 2;
      if (u.k === 0) { c.fillStyle = '#1b0a16'; c.beginPath(); c.arc(cx - 1, cy + 3, 10, 0, 7); c.fill(); c.strokeStyle = '#ffc94a'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx + 5, cy - 5); c.quadraticCurveTo(cx + 10, cy - 12, cx + 14, cy - 10); c.stroke(); c.fillStyle = '#fff'; c.font = F(700, 12); c.textAlign = 'center'; c.fillText('+', cx - 1, cy + 7); }
      if (u.k === 1) { c.fillStyle = '#ff9f43'; c.beginPath(); c.moveTo(cx, cy - 14); c.quadraticCurveTo(cx + 13, cy, cx + 7, cy + 12); c.lineTo(cx - 7, cy + 12); c.quadraticCurveTo(cx - 13, cy, cx, cy - 14); c.fill(); c.fillStyle = '#ffe66b'; c.beginPath(); c.moveTo(cx, cy - 4); c.quadraticCurveTo(cx + 6, cy + 4, cx + 3, cy + 11); c.lineTo(cx - 3, cy + 11); c.quadraticCurveTo(cx - 6, cy + 4, cx, cy - 4); c.fill(); }
      if (u.k === 2) { c.fillStyle = '#5cc8ff'; for (const o of [-7, 3]) { c.beginPath(); c.moveTo(cx + o, cy - 10); c.lineTo(cx + o + 10, cy); c.lineTo(cx + o, cy + 10); c.lineTo(cx + o + 3, cy); c.closePath(); c.fill(); } }
    }
    function drawPl(c, p, i) {
      if (S.dead[i] && deadAnim[i] <= 0) return;
      const AT = api.AT, col = P[i].col, x = OX + p.x * CS, y = OY + p.y * CS, bob = Math.abs(Math.sin(p.walk * 12)) * 3;
      c.globalAlpha = S.dead[i] ? deadAnim[i] : 1;
      c.fillStyle = 'rgba(0,0,0,.25)'; oval(c, x, y + 18, 15, 5);
      c.save(); c.translate(x, y - bob);
      c.strokeStyle = col; c.lineWidth = 2.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -15); c.quadraticCurveTo(5, -22, 3, -27); c.stroke();
      c.fillStyle = '#ffc94a'; c.beginPath(); c.arc(3, -28, 4, 0, 7); c.fill();
      c.fillStyle = col; c.beginPath(); c.arc(0, 0, 17, 0, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 3; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.3)'; oval(c, -6, -8, 5, 4);
      const [fx2, fy] = p.face, ex = fx2 * 3, ey = fy * 2.5;
      c.fillStyle = '#fff'; oval(c, -6 + ex, -2 + ey, 4.4, 5.4); oval(c, 6 + ex, -2 + ey, 4.4, 5.4);
      c.fillStyle = '#1b0a16'; oval(c, -6 + ex * 1.4, -1.5 + ey * 1.3, 2.2, 2.6); oval(c, 6 + ex * 1.4, -1.5 + ey * 1.3, 2.2, 2.6);
      c.restore(); c.globalAlpha = 1;
      c.font = F(600, 13); c.textAlign = 'center'; c.fillStyle = '#fff'; outlined(c, i === me ? 'Você' : solo ? 'Bot' : api.name(i), x, y - 32, 4);
    }
    function render(c) {
      const AT = api.AT;
      c.save(); fx.shakeIt(c);
      c.fillStyle = '#0d2440'; c.fillRect(-20, -20, W + 40, H + 40);
      c.fillStyle = 'rgba(0,0,0,.35)'; rr(c, OX - 4, OY + 4, GW * CS + 14, GH * CS + 14, 16); c.fill();
      for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
        const k = y * GW + x, v = S.m[k], px = OX + x * CS, py = OY + y * CS;
        c.fillStyle = (x + y) % 2 ? '#8fd17a' : '#84c76f'; c.fillRect(px, py, CS, CS);
        if (v === 1) {
          c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(px + 4, py + 8, CS, CS - 4);
          c.fillStyle = '#6f7f99'; c.fillRect(px, py, CS, CS);
          c.fillStyle = '#93a3bd'; c.fillRect(px, py, CS, 10); c.fillStyle = '#56647c'; c.fillRect(px, py + CS - 8, CS, 8);
          c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(px + 8, py + 18, CS - 16, 3); c.fillRect(px + 8, py + 30, CS - 24, 3);
        } else if (v === 2) {
          const col = BOXC[k % BOXC.length];
          c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(px + 6, py + 10, CS - 8, CS - 10);
          c.fillStyle = col; rr(c, px + 4, py + 4, CS - 8, CS - 8, 8); c.fill();
          c.fillStyle = 'rgba(255,255,255,.18)'; rr(c, px + 4, py + 4, CS - 8, 10, 6); c.fill();
          c.fillStyle = '#fff'; c.fillRect(px + CS / 2 - 4, py + 4, 8, CS - 8); c.fillRect(px + 4, py + CS / 2 - 4, CS - 8, 8);
          c.fillStyle = '#ffe066'; c.beginPath(); c.ellipse(px + CS / 2 - 7, py + 9, 7, 4, -0.5, 0, 7); c.ellipse(px + CS / 2 + 7, py + 9, 7, 4, 0.5, 0, 7); c.fill();
        }
      }
      for (const u of S.pu) drawPU(c, u);
      for (const b of S.bombs) {
        const x = OX + (b.x + 0.5) * CS, y = OY + (b.y + 0.5) * CS, pulse = 1 + Math.sin(AT * (b.t < 0.8 ? 26 : 10)) * 0.07, r = 18 * pulse;
        c.fillStyle = 'rgba(0,0,0,.3)'; oval(c, x + 2, y + 16, 15, 5);
        c.fillStyle = b.t < 0.8 && Math.floor(AT * 14) % 2 ? '#6b1b1b' : '#1b1f2e'; c.beginPath(); c.arc(x, y + 2, r, 0, 7); c.fill();
        c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(x - 6, y - 5, 5, 0, 7); c.fill();
        c.fillStyle = '#5b6474'; c.fillRect(x + 5, y - r - 2, 8, 7);
        c.strokeStyle = '#c9a66b'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x + 9, y - r - 2); c.quadraticCurveTo(x + 16, y - r - 12, x + 20, y - r - 8); c.stroke();
        c.fillStyle = Math.random() < 0.5 ? '#ffe66b' : '#ff9f43'; c.beginPath(); c.arc(x + 20 + rnd(-2, 2), y - r - 9 + rnd(-2, 2), 3.5, 0, 7); c.fill();
      }
      for (const e of S.blast) {
        const x = OX + e.x * CS, y = OY + e.y * CS, a = clamp(e.t / 0.55, 0, 1);
        c.globalAlpha = Math.min(1, a * 1.6);
        c.fillStyle = '#ff7a2e'; rr(c, x + 2, y + 2, CS - 4, CS - 4, 16); c.fill();
        c.fillStyle = '#ffd34a'; rr(c, x + 10, y + 10, CS - 20, CS - 20, 12); c.fill();
        c.fillStyle = '#fffbe0'; rr(c, x + 18, y + 18, CS - 36, CS - 36, 8); c.fill();
      }
      c.globalAlpha = 1;
      const o = me ? 0 : 1; drawPl(c, pl[o], o); drawPl(c, pl[me], me);
      fx.draw(c);
      for (let i = 0; i < 2; i++) {
        const x = i ? W - 88 : 88, s = S.st[i];
        c.textAlign = 'center'; c.font = F(700, 19); c.fillStyle = P[i].col; c.fillText((i === me ? 'Você' : solo ? 'Bot' : api.name(i)).slice(0, 9), x, 120);
        for (let k = 0; k < WIN; k++) { c.fillStyle = k < S.w[i] ? '#ffc94a' : 'rgba(255,255,255,.15)'; c.beginPath(); c.arc(x - 24 + k * 24, 146, 8, 0, 7); c.fill(); }
        c.font = F(600, 16); c.fillStyle = '#dbe6ff';
        c.fillText('Bombas: ' + s.nb, x, 200); c.fillText('Alcance: ' + s.rg, x, 226); c.fillText('Velocidade: ' + (s.sp + 1), x, 252);
        if (S.dead[i]) { c.fillStyle = '#ff5a4e'; c.fillText('Explodiu!', x, 290); }
      }
      c.textAlign = 'center'; c.font = F(700, 20); c.fillStyle = '#fff'; c.fillText('Rodada ' + S.rd, W / 2, 26);
      c.font = F(600, 15); c.fillStyle = S.tm < 20 ? '#ff5a4e' : '#b9cbe8'; c.fillText(Math.max(0, Math.ceil(S.tm)) + 's', W / 2 + 90, 26);
      if (!api.touch) { c.font = F(600, 14); c.fillStyle = '#b9cbe8'; c.fillText('Setas/WASD andam · Espaço solta bomba', W / 2, H - 6); }
      if (S.ph === 'count') { c.font = F(700, 96); c.fillStyle = '#fff'; outlined(c, String(Math.max(1, Math.ceil(S.t))), W / 2, H / 2 + 30, 8); }
      fx.drawBanner(c, W, H);
      c.restore();
    }
    return {
      update(dt) {
        if (isHost) hostStep(dt);
        if (!isHost && S.rd !== lastRd) { lastRd = S.rd; resetMine(); }
        for (let i = 0; i < 2; i++) if (S.dead[i] && deadAnim[i] > 0) deadAnim[i] = Math.max(0, deadAnim[i] - dt * 1.5);
        if (S.ph === 'play' && !S.dead[me]) {
          const [dx, dy] = myDir(); movePl(pl[me], me, dx, dy, dt);
          if (bombQ) { const [x, y] = cellOf(pl[me]); if (!bombAt(x, y)) { if (isHost) placeBomb(me, x, y); else api.act('bomb', [x, y]); } }
        }
        bombQ = false;
        if (solo && S.ph === 'play' && !S.dead[1]) { botT -= dt; if (botT <= 0 || !botPath || !botPath.length) { botT = 0.25; botThink(); } botMove(dt); }
        if (!solo) { const o = pl[1 - me], k = Math.min(1, dt * 16), ox = o.x, oy = o.y; o.x += (o.tx - o.x) * k; o.y += (o.ty - o.y) * k; if (Math.abs(o.x - ox) + Math.abs(o.y - oy) > 0.002) o.walk += dt; }
        if (!isHost) { for (const e of S.blast) e.t -= dt; S.blast = S.blast.filter(e => e.t > 0); }
        fx.update(dt);
      },
      idle(dt) { fx.update(dt); },
      render,
      snap() {
        const p = pl[0];
        return { ph: S.ph, t: Math.round(S.t * 10) / 10, rd: S.rd, w: S.w, tm: Math.ceil(S.tm), m: S.m.join(''), b: S.bombs.map(b => [b.x, b.y, Math.round(b.t * 10)]), u: S.pu.map(u => [u.x, u.y, u.k]), st: S.st.map(s => [s.nb, s.rg, s.sp]), dd: S.dead, p: [Math.round(p.x * 100), Math.round(p.y * 100), p.face[0], p.face[1]] };
      },
      apply(s) {
        S.ph = s.ph; S.t = +s.t || 0; S.rd = s.rd | 0; S.w = s.w || S.w; S.tm = +s.tm || 0;
        if (typeof s.m === 'string' && s.m.length === GW * GH) S.m = [...s.m].map(Number);
        S.bombs = (s.b || []).map(b => ({ x: b[0], y: b[1], t: b[2] / 10 }));
        S.pu = (s.u || []).map(u => ({ x: u[0], y: u[1], k: u[2] }));
        if (Array.isArray(s.st)) S.st = s.st.map(a => ({ nb: a[0], rg: a[1], sp: a[2] }));
        if (Array.isArray(s.dd)) S.dead = s.dd;
        if (Array.isArray(s.p)) { const o = pl[0]; o.tx = s.p[0] / 100; o.ty = s.p[1] / 100; o.face = [s.p[2], s.p[3]]; }
      },
      input() { const p = pl[1]; return [Math.round(p.x * 100), Math.round(p.y * 100), p.face[0], p.face[1]]; },
      onInput(i) { if (!Array.isArray(i)) return; const o = pl[1]; o.tx = i[0] / 100; o.ty = i[1] / 100; o.face = [i[2] | 0, i[3] | 0]; },
      onAction(p, t, d) { if (t === 'bomb' && Array.isArray(d)) placeBomb(p, d[0] | 0, d[1] | 0); },
      onFx,
      onKey(k, down, e) {
        if (down && !e.repeat && ['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'a', 'd', 'w', 's'].includes(k)) { dirStack = dirStack.filter(x => x !== k); dirStack.push(k); }
        if (down && !e.repeat && (k === ' ' || k === 'enter' || k === 'j')) bombQ = true;
      },
      onPointer(type, w) {
        if (w.pt === 'mouse') return;
        if (type === 'down' && !joy) joy = { id: w.id, ox: w.cx, oy: w.cy, x: 0, y: 0 };
        else if (joy && w.id === joy.id) {
          if (type === 'move') { let dx = w.cx - joy.ox, dy = w.cy - joy.oy; const m = Math.hypot(dx, dy); if (m > 50) { dx *= 50 / m; dy *= 50 / m; } joy.x = dx / 50; joy.y = dy / 50; }
          else if (type === 'up' || type === 'cancel') joy = null;
        }
      },
    };
  },
});
})();
