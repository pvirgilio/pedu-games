/* Batalha Naval — cada um esconde a frota e atira no mar do outro. Acertou, joga de novo. */
(() => {
'use strict';
const { rnd, clamp, F, rr, oval, outlined, shuffle } = PG.U;
const W = 1200, H = 700, N = 8, CS = 56, GY = 165, GX = [90, 662], FLEET = [4, 3, 3, 2, 2];

PG.register({
  id: 'naval', cat: 'tabuleiro', name: 'Batalha Naval', tag: 'Estratégia · por turnos', color: '#6aa8ff', solo: true, landscape: true,
  desc: 'Esconda sua frota e caçe a do outro no mar. Acertou, atira de novo.',
  icon: '<svg viewBox="0 0 64 64"><path d="M8 40h48l-7 10H15z" fill="#fff" stroke="#1b0a16" stroke-width="3" stroke-linejoin="round"/><rect x="22" y="30" width="18" height="10" fill="#fff" stroke="#1b0a16" stroke-width="3"/><path d="M30 30V16M30 18l9 4-9 4" stroke="#1b0a16" stroke-width="3" fill="#ff5a4e" stroke-linejoin="round"/><path d="M6 56q6-4 13 0t13 0 13 0 13 0" stroke="#1b0a16" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
  create(api) {
    api.setWorld(W, H);
    const me = api.me, isHost = api.isHost, solo = api.solo, P = api.players;
    function fleet() {
      for (let tries = 0; tries < 50; tries++) {
        const ship = Array(N * N).fill(-1), ships = []; let ok = true;
        for (let s = 0; s < FLEET.length && ok; s++) {
          const len = FLEET[s]; let placed = false;
          for (let k = 0; k < 400 && !placed; k++) {
            const hz = Math.random() < 0.5, x = Math.floor(rnd(0, hz ? N - len + 1 : N)), y = Math.floor(rnd(0, hz ? N : N - len + 1));
            const cells = []; for (let j = 0; j < len; j++) cells.push((y + (hz ? 0 : j)) * N + x + (hz ? j : 0));
            const bad = cells.some(c => { const cx = c % N, cy = (c / N) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = cx + dx, ny = cy + dy; if (nx >= 0 && ny >= 0 && nx < N && ny < N && ship[ny * N + nx] >= 0) return true; } return false; });
            if (bad) continue;
            cells.forEach(c => ship[c] = s); ships.push({ cells, len }); placed = true;
          }
          if (!placed) ok = false;
        }
        if (ok) return { ship, ships, shot: Array(N * N).fill(0), fired: 0 };
      }
      return fleet();
    }
    const S = { ph: 'place', rdy: [false, false], turn: 0, bd: [fleet(), fleet()], last: null };
    let V = null, parts = [], banner = null, shake = 0, hover = -1, botT = 0, barKey = '', marks = [];

    function view(pv) {
      const mine = S.bd[pv], op = S.bd[1 - pv];
      const sunk = b => b.ships.filter(s => s.cells.every(c => b.shot[c] === 3)).length;
      return {
        mk: sunk(mine), ok: sunk(op),
        ph: S.ph, rdy: S.rdy.slice(), turn: S.turn,
        my: mine.ship.map(v => v < 0 ? '.' : String(v)).join(''), mr: mine.shot.join(''),
        op: op.shot.join(''), os: S.ph === 'over' ? op.ship.map(v => v < 0 ? '.' : String(v)).join('') : '',
        last: S.last,
      };
    }
    function shoot(p, x, y) {
      if (S.ph !== 'battle' || S.turn !== p) return;
      x |= 0; y |= 0; if (x < 0 || y < 0 || x >= N || y >= N) return;
      const tb = S.bd[1 - p], i = y * N + x; if (tb.shot[i]) return;
      S.bd[p].fired++; S.last = [p, x, y];
      if (tb.ship[i] < 0) { tb.shot[i] = 1; S.turn = 1 - p; api.fx('shot', [p, x, y, 0, 0]); return; }
      tb.shot[i] = 2;
      const sh = tb.ships[tb.ship[i]];
      if (sh.cells.every(c => tb.shot[c] >= 2)) {
        sh.cells.forEach(c => tb.shot[c] = 3);
        api.fx('shot', [p, x, y, 2, sh.len]);
        if (tb.ships.every(s => s.cells.every(c => tb.shot[c] === 3))) {
          S.ph = 'over';
          const sunk = q => S.bd[1 - q].ships.filter(s => s.cells.every(c => S.bd[1 - q].shot[c] === 3)).length;
          api.end({ winner: p, sub: 'Navios afundados', big: sunk(0) + ' × ' + sunk(1), unit: (p === 0 ? api.name(0) : api.name(1)) + ' afundou tudo em ' + S.bd[p].fired + ' tiros' });
        }
      } else api.fx('shot', [p, x, y, 1, 0]);
    }
    function botShoot() {
      const tb = S.bd[0], sh = tb.shot, free = i => i >= 0 && i < N * N && !sh[i];
      const hits = []; for (let i = 0; i < N * N; i++) if (sh[i] === 2) hits.push(i);
      let cand = [];
      if (hits.length) {
        for (const h of hits) {
          const x = h % N, y = (h / N) | 0;
          const line = hits.filter(o => o !== h && (((o / N) | 0) === y || o % N === x));
          const dirs = line.length ? (((line[0] / N) | 0) === y ? [[1, 0], [-1, 0]] : [[0, 1], [0, -1]]) : [[1, 0], [-1, 0], [0, 1], [0, -1]];
          for (const [dx, dy] of dirs) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < N && ny < N && free(ny * N + nx)) cand.push(ny * N + nx); }
        }
      }
      if (!cand.length) for (let i = 0; i < N * N; i++) if (free(i) && ((i % N) + ((i / N) | 0)) % 2 === 0) cand.push(i);
      if (!cand.length) for (let i = 0; i < N * N; i++) if (free(i)) cand.push(i);
      const c = cand[Math.floor(Math.random() * cand.length)];
      shoot(1, c % N, (c / N) | 0);
    }
    function onAction(p, t, d) {
      if (t === 'shuffle' && S.ph === 'place' && !S.rdy[p]) { S.bd[p] = fleet(); api.fx('shuf', p); }
      else if (t === 'ready' && S.ph === 'place') {
        S.rdy[p] = true;
        if (S.rdy[0] && S.rdy[1]) { S.ph = 'battle'; S.turn = Math.random() < 0.5 ? 0 : 1; api.fx('battle', S.turn); }
      } else if (t === 'shot' && Array.isArray(d)) shoot(p, d[0], d[1]);
    }
    function fxLocal(t, d) {
      if (t === 'shuf') { if (d === me) api.sfx.whoosh(); }
      else if (t === 'battle') {
        api.sfx.ding();
        banner = { t: 'Batalha!', s: d === me ? 'Você começa atirando' : (solo ? 'O bot' : api.name(d)) + ' começa atirando', a: 0, l: 2.2 };
      } else if (t === 'shot') {
        const [p, x, y, r, len] = d, g = p === me ? 1 : 0;
        const cx = GX[g] + x * CS + CS / 2, cy = GY + y * CS + CS / 2;
        marks.push({ x: cx, y: cy, t: 0 });
        if (r === 0) { api.sfx.splash(); burst(cx, cy, '#cfe8ff', 14); if (p === me) say('Água!', 'Agora é a vez ' + (solo ? 'do bot' : 'de ' + api.name(1 - me))); else say('Errou!', 'Sua vez de atirar'); }
        else { api.sfx.boom(); burst(cx, cy, '#ff9f43', 24); burst(cx, cy, '#ff5a4e', 12); shake = r === 2 ? 14 : 8; if (r === 2) { api.sfx.ding(); say(p === me ? 'Afundou!' : 'Afundaram seu navio!', 'Navio de ' + len + ' casas'); } else say(p === me ? 'Fogo!' : 'Acertaram você!', p === me ? 'Acertou, atira de novo' : ''); }
      }
    }
    function say(t, s) { banner = { t, s, a: 0, l: 1.5 }; }
    function burst(x, y, col, n) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), s = rnd(40, 240); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, t: 0, l: rnd(0.4, 1), c: col, s: rnd(3, 7) }); } }
    function updFx(dt) {
      for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.vx *= 0.97; }
      parts = parts.filter(p => p.t < p.l);
      for (const m of marks) m.t += dt; marks = marks.filter(m => m.t < 0.6);
      if (banner) { banner.a += dt; if (banner.a > banner.l) banner = null; }
      shake = Math.max(0, shake - dt * 40);
    }
    function bar() {
      const v = V; if (!v) return;
      const key = v.ph + '|' + v.rdy[me] + '|' + v.rdy[1 - me];
      if (key === barKey) return; barKey = key;
      api.root.textContent = '';
      if (v.ph !== 'place') return;
      const b = document.createElement('div'); b.className = 'gbar';
      if (!v.rdy[me]) {
        const s = document.createElement('button'); s.textContent = 'Sortear navios'; s.onclick = () => { api.sfx.click(); act('shuffle'); };
        const r = document.createElement('button'); r.textContent = 'Pronto!'; r.style.background = 'var(--sun)'; r.style.color = '#2a1600';
        r.onclick = () => { api.sfx.click(); act('ready'); };
        b.append(s, r);
      } else {
        const t = document.createElement('span'); t.className = 'pe'; t.style.cssText = 'background:rgba(0,0,0,.5);padding:10px 16px;border-radius:999px;font-weight:600';
        t.textContent = 'Esperando ' + (solo ? 'o bot' : api.name(1 - me)) + ' posicionar a frota…'; b.append(t);
      }
      api.root.append(b);
    }
    const act = (t, d) => api.act(t, d);
    function drawGrid(c, g, ships, shots, reveal, enemy, active) {
      const x0 = GX[g], AT = api.AT;
      c.save();
      if (active) { c.shadowColor = '#ffc94a'; c.shadowBlur = 26; }
      c.fillStyle = '#0d3b66'; rr(c, x0 - 8, GY - 8, N * CS + 16, N * CS + 16, 14); c.fill(); c.restore();
      if (active) { c.strokeStyle = '#ffc94a'; c.lineWidth = 4; rr(c, x0 - 8, GY - 8, N * CS + 16, N * CS + 16, 14); c.stroke(); }
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const sh = Math.sin(AT * 1.5 + x * 0.7 + y * 0.5) * 0.04;
        c.fillStyle = 'rgba(120,190,255,' + (0.1 + sh) + ')'; c.fillRect(x0 + x * CS + 2, GY + y * CS + 2, CS - 4, CS - 4);
      }
      c.fillStyle = 'rgba(207,232,255,.6)'; c.font = F(600, 14); c.textAlign = 'center';
      for (let k = 0; k < N; k++) { c.fillText('ABCDEFGH'[k], x0 + k * CS + CS / 2, GY - 14); c.fillText(String(k + 1), x0 - 22, GY + k * CS + CS / 2 + 5); }
      if (ships) {
        const groups = {};
        for (let i = 0; i < N * N; i++) if (ships[i] !== '.') (groups[ships[i]] = groups[ships[i]] || []).push(i);
        for (const id in groups) {
          const cells = groups[id], xs = cells.map(i => i % N), ys = cells.map(i => (i / N) | 0);
          const ax = Math.min(...xs), ay = Math.min(...ys), bx = Math.max(...xs), by = Math.max(...ys);
          const sunk = cells.every(i => shots[i] === '3');
          c.globalAlpha = enemy && reveal && !sunk ? 0.55 : 1;
          c.fillStyle = sunk ? '#3a4552' : '#c8d3dc';
          rr(c, x0 + ax * CS + 7, GY + ay * CS + 7, (bx - ax + 1) * CS - 14, (by - ay + 1) * CS - 14, 20); c.fill();
          c.fillStyle = sunk ? '#55616e' : P[enemy ? 1 - me : me].col;
          const hz = bx > ax; if (hz) c.fillRect(x0 + ax * CS + 20, GY + ay * CS + CS / 2 - 4, (bx - ax + 1) * CS - 40, 8); else c.fillRect(x0 + ax * CS + CS / 2 - 4, GY + ay * CS + 20, 8, (by - ay + 1) * CS - 40);
          c.globalAlpha = 1;
        }
      }
      for (let i = 0; i < N * N; i++) {
        const s = shots[i], cx = x0 + (i % N) * CS + CS / 2, cy = GY + ((i / N) | 0) * CS + CS / 2;
        if (s === '1') { c.strokeStyle = 'rgba(230,244,255,.8)'; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, 8, 0, 7); c.stroke(); }
        else if (s === '2' || s === '3') {
          if (enemy && s === '3') { c.fillStyle = '#2b333d'; rr(c, cx - CS / 2 + 4, cy - CS / 2 + 4, CS - 8, CS - 8, 8); c.fill(); c.strokeStyle = '#ff5a4e'; c.lineWidth = 2; c.stroke(); }
          const fl = Math.sin(AT * 10 + i) * 2;
          c.fillStyle = '#ff9f43'; oval(c, cx, cy + 2, 12 + fl * 0.5, 14 + fl);
          c.fillStyle = '#ffc94a'; oval(c, cx, cy + 5, 6, 8);
          c.strokeStyle = '#ff5a4e'; c.lineWidth = 4; c.lineCap = 'round';
          c.beginPath(); c.moveTo(cx - 12, cy - 12); c.lineTo(cx + 12, cy + 12); c.moveTo(cx + 12, cy - 12); c.lineTo(cx - 12, cy + 12); c.stroke();
        }
      }
      if (enemy && active && hover >= 0 && shots[hover] === '0') {
        const cx = x0 + (hover % N) * CS + CS / 2, cy = GY + ((hover / N) | 0) * CS + CS / 2;
        c.strokeStyle = '#ffc94a'; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, 18, 0, 7); c.moveTo(cx - 26, cy); c.lineTo(cx + 26, cy); c.moveTo(cx, cy - 26); c.lineTo(cx, cy + 26); c.stroke();
      }
      const left = FLEET.length - (enemy ? V.ok : V.mk);
      c.fillStyle = 'rgba(207,232,255,.8)'; c.font = F(600, 17); c.textAlign = 'left';
      c.fillText(left === 1 ? '1 navio ainda no mar' : left + ' navios ainda no mar', x0, GY + N * CS + 36);
    }
    function render(c) {
      const v = V; if (!v) return;
      const sx = shake ? (Math.random() - 0.5) * shake : 0, sy = shake ? (Math.random() - 0.5) * shake : 0;
      c.save(); c.translate(sx, sy);
      c.fillStyle = '#071c33'; c.fillRect(-20, -20, W + 40, H + 40);
      c.strokeStyle = 'rgba(106,168,255,.12)'; c.lineWidth = 3;
      for (let k = 0; k < 7; k++) { const y = 120 + k * 90 + Math.sin(api.AT + k) * 6; c.beginPath(); for (let x = 0; x <= W; x += 40) c.lineTo(x, y + Math.sin(x / 60 + api.AT * 2 + k) * 6); c.stroke(); }
      const myTurn = v.ph === 'battle' && v.turn === me;
      c.textAlign = 'center'; c.font = F(700, 34); c.fillStyle = '#fff';
      const deOther = solo ? 'do bot' : 'de ' + api.name(1 - me);
      const head = v.ph === 'place' ? 'Posicione sua frota' : v.ph === 'over' ? 'Fim da batalha' : myTurn ? 'Sua vez! Atire no mar ' + deOther : 'Vez ' + deOther + '…';
      outlined(c, head, W / 2, 62, 6);
      c.font = F(600, 18); c.fillStyle = '#cfe8ff';
      const sub = v.ph === 'place' ? 'Sorteie até gostar e aperte Pronto. Navios não encostam um no outro.' : v.ph === 'battle' ? 'Acertou um navio? Atira de novo.' : '';
      c.fillText(sub, W / 2, 96);
      c.font = F(700, 22); c.fillStyle = '#fff'; c.textAlign = 'left';
      c.fillText('Seu mar', GX[0], GY - 38); c.fillText('Mar de ' + (solo ? 'Bot' : api.name(1 - me)), GX[1], GY - 38);
      drawGrid(c, 0, v.my, v.mr, false, false, false);
      drawGrid(c, 1, v.os || null, v.op, !!v.os, true, myTurn);
      for (const m of marks) { c.globalAlpha = 1 - m.t / 0.6; c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(m.x, m.y, 10 + m.t * 80, 0, 7); c.stroke(); }
      c.globalAlpha = 1;
      for (const p of parts) { c.globalAlpha = Math.max(0, 1 - p.t / p.l); c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.s, 0, 7); c.fill(); }
      c.globalAlpha = 1;
      if (banner) {
        const a = Math.max(0, Math.min(1, banner.a * 5, (banner.l - banner.a) * 3));
        c.globalAlpha = a; c.textAlign = 'center'; c.font = F(700, 64); c.fillStyle = '#fff'; outlined(c, banner.t, W / 2, H / 2 + 10, 8);
        if (banner.s) { c.font = F(600, 24); c.fillStyle = '#ffc94a'; outlined(c, banner.s, W / 2, H / 2 + 50, 6); }
        c.globalAlpha = 1;
      }
      c.restore();
    }
    function cellAt(w) {
      const x = Math.floor((w.x - GX[1]) / CS), y = Math.floor((w.y - GY) / CS);
      return x >= 0 && y >= 0 && x < N && y < N ? y * N + x : -1;
    }
    if (isHost) V = view(0);
    if (solo) S.rdy[1] = true;
    return {
      update(dt) {
        if (isHost) {
          if (solo && S.ph === 'battle' && S.turn === 1) { botT += dt; if (botT > 0.9) { botT = 0; botShoot(); } } else botT = 0;
          V = view(0);
        }
        bar(); updFx(dt);
      },
      idle(dt) { if (isHost) V = view(0); bar(); updFx(dt); },
      render,
      snap() { return view(1); },
      apply(s) { if (s && typeof s.my === 'string' && s.my.length === N * N) V = s; },
      onAction, onFx: fxLocal,
      onPointer(type, w) {
        const v = V; if (!v) return;
        const i = cellAt(w);
        if (type === 'move') hover = i;
        if (type === 'down' && i >= 0 && v.ph === 'battle' && v.turn === me && v.op[i] === '0') { api.sfx.click(); act('shot', [i % N, (i / N) | 0]); }
        else if (type === 'down' && i >= 0 && v.ph === 'battle' && v.turn !== me) api.toast('Espera sua vez');
      },
      stop() { api.root.textContent = ''; },
    };
  },
});
})();
