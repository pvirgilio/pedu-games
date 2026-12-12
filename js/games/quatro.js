/* Quatro em Linha — solte as fichas e alinhe quatro antes do outro. */
(() => {
'use strict';
const { F, rr, outlined } = PG.U;
const W = 1200, H = 700, C = 7, R = 6, CS = 86, BX = 600 - C * CS / 2, BY = 120;

PG.register({
  id: 'quatro', cat: 'tabuleiro', isNew: true, name: 'Quatro em Linha', tag: 'Clássico · turnos', color: '#3d8bff', solo: true,
  desc: 'Solte as fichas nas colunas e alinhe quatro na horizontal, vertical ou diagonal.',
  icon: '<svg viewBox="0 0 64 64"><rect x="6" y="10" width="52" height="46" rx="6" fill="#fff" stroke="#1b0a16" stroke-width="3"/><g fill="#1b0a16" fill-opacity=".15"><circle cx="17" cy="22" r="5"/><circle cx="32" cy="22" r="5"/><circle cx="47" cy="22" r="5"/></g><circle cx="17" cy="44" r="5" fill="#ff5a4e"/><circle cx="32" cy="44" r="5" fill="#ffc94a"/><circle cx="47" cy="44" r="5" fill="#ff5a4e"/><circle cx="32" cy="33" r="5" fill="#ff5a4e"/><circle cx="47" cy="33" r="5" fill="#ffc94a"/></svg>',
  create(api) {
    api.setWorld(W, H);
    const me = api.me, isHost = api.isHost, solo = api.solo, P = api.players, fx = PG.FX();
    const S = { g: Array(C * R).fill(0), turn: Math.random() < 0.5 ? 0 : 1, last: -1, win: [], ph: 'play' };
    let hover = -1, botT = 0, anim = {};
    const at = (g, x, y) => x < 0 || y < 0 || x >= C || y >= R ? -1 : g[y * C + x];
    function line(g, x, y) {
      const v = at(g, x, y); if (v <= 0) return null;
      for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
        const cells = [[x, y]];
        for (const s of [1, -1]) { let k = 1; while (at(g, x + dx * k * s, y + dy * k * s) === v) { cells.push([x + dx * k * s, y + dy * k * s]); k++; } }
        if (cells.length >= 4) return cells;
      }
      return null;
    }
    const drop = (g, col) => { for (let y = R - 1; y >= 0; y--) if (!g[y * C + col]) return y; return -1; };
    function play(p, col) {
      if (S.ph !== 'play' || p !== S.turn || col < 0 || col >= C) return;
      const y = drop(S.g, col); if (y < 0) return;
      S.g[y * C + col] = p + 1; S.last = y * C + col; S.turn = 1 - p;
      api.fx('drop', [p, col, y]);
      const l = line(S.g, col, y);
      if (l) { S.win = l.map(([x, yy]) => yy * C + x); S.ph = 'over'; api.end({ winner: p, sub: 'Quatro em linha!', big: '4', unit: 'em linha' }); }
      else if (S.g.every(v => v)) { S.ph = 'over'; api.end({ winner: -1, sub: 'Tabuleiro cheio', big: '0 × 0' }); }
    }
    function bot() {
      const g = S.g, cols = [3, 2, 4, 1, 5, 0, 6].filter(c => drop(g, c) >= 0);
      const wins = (p, c) => { const y = drop(g, c); if (y < 0) return false; const t = g.slice(); t[y * C + c] = p + 1; return !!line(t, c, y); };
      for (const c of cols) if (wins(1, c)) return play(1, c);
      for (const c of cols) if (wins(0, c)) return play(1, c);
      const safe = cols.filter(c => { const y = drop(g, c), t = g.slice(); t[y * C + c] = 2; const y2 = drop(t, c); if (y2 < 0) return true; t[y2 * C + c] = 1; return !line(t, c, y2); });
      const pool = safe.length ? safe : cols;
      play(1, Math.random() < 0.7 ? pool[0] : pool[Math.floor(Math.random() * pool.length)]);
    }
    function render(c) {
      const AT = api.AT;
      c.fillStyle = '#0b2147'; c.fillRect(0, 0, W, H);
      const myTurn = S.turn === me && S.ph === 'play';
      if (myTurn && hover >= 0 && drop(S.g, hover) >= 0) {
        c.fillStyle = P[me].col; c.beginPath(); c.arc(BX + hover * CS + CS / 2, BY - 50 + Math.sin(AT * 6) * 4, CS * 0.38, 0, 7); c.fill();
      }
      for (let i = 0; i < C * R; i++) {
        const v = S.g[i]; if (!v) continue;
        const x = BX + (i % C) * CS + CS / 2, ty = BY + ((i / C) | 0) * CS + CS / 2, a = anim[i];
        const y = a ? Math.min(ty, a.y) : ty;
        c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.arc(x + 3, y + 4, CS * 0.38, 0, 7); c.fill();
        c.fillStyle = P[v - 1].col; c.beginPath(); c.arc(x, y, CS * 0.38, 0, 7); c.fill();
        c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, CS * 0.28, 0, 7); c.stroke();
        c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(x - 9, y - 10, 7, 0, 7); c.fill();
      }
      c.save();
      c.beginPath(); rr(c, BX - 16, BY - 16, C * CS + 32, R * CS + 32, 26);
      for (let i = 0; i < C * R; i++) { const x = BX + (i % C) * CS + CS / 2, y = BY + ((i / C) | 0) * CS + CS / 2; c.moveTo(x + CS * 0.4, y); c.arc(x, y, CS * 0.4, 0, Math.PI * 2, true); }
      const g = c.createLinearGradient(0, BY, 0, BY + R * CS); g.addColorStop(0, '#3d8bff'); g.addColorStop(1, '#2160c4');
      c.fillStyle = g; c.fill('evenodd');
      c.restore();
      c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 3; rr(c, BX - 16, BY - 16, C * CS + 32, R * CS + 32, 26); c.stroke();
      c.fillStyle = '#1a4fa8'; rr(c, BX - 40, BY + R * CS + 10, 30, 70, 8); c.fill(); rr(c, BX + C * CS + 10, BY + R * CS + 10, 30, 70, 8); c.fill();
      for (const i of S.win) { const x = BX + (i % C) * CS + CS / 2, y = BY + ((i / C) | 0) * CS + CS / 2; c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, CS * 0.42 + Math.sin(AT * 8) * 2, 0, 7); c.stroke(); }
      for (let i = 0; i < 2; i++) {
        const x = i ? W - 130 : 130, on = S.turn === i && S.ph === 'play';
        c.fillStyle = on ? 'rgba(92,200,255,.18)' : 'rgba(255,255,255,.05)'; rr(c, x - 105, 250, 210, 180, 22); c.fill();
        c.fillStyle = P[i].col; c.beginPath(); c.arc(x, 310, 30, 0, 7); c.fill();
        c.textAlign = 'center'; c.font = F(700, 22); c.fillStyle = '#fff'; c.fillText(i === me ? 'Você' : solo ? 'Bot' : api.name(i), x, 378);
        if (on) { c.font = F(600, 17); c.fillStyle = '#ffc94a'; c.fillText(i === me ? 'Sua vez!' : 'Pensando…', x, 408); }
      }
      fx.draw(c);
    }
    return {
      update(dt) {
        for (const k in anim) { const a = anim[k]; a.v += 2600 * dt; a.y += a.v * dt; const ty = BY + ((k / C) | 0) * CS + CS / 2; if (a.y >= ty) { if (!a.b) { a.b = 1; api.tone(300, 0.06, 'triangle', 0.12); } if (a.y > ty + 1) { a.y = ty; a.v = -a.v * 0.3; if (Math.abs(a.v) < 80) delete anim[k]; } } }
        if (isHost && solo && S.turn === 1 && S.ph === 'play') { botT += dt; if (botT > 0.8) { botT = 0; bot(); } }
        fx.update(dt);
      },
      idle(dt) { fx.update(dt); },
      render,
      snap() { return { g: S.g.join(''), tu: S.turn, l: S.last, w: S.win, ph: S.ph }; },
      apply(s) { if (typeof s.g !== 'string') return; S.g = [...s.g].map(Number); S.turn = s.tu; S.last = s.l; S.win = s.w || []; S.ph = s.ph; },
      onAction(p, t, d) { if (t === 'col') play(p, d | 0); },
      onFx(t, d) { if (t === 'drop') { const [, col, y] = d; anim[y * C + col] = { y: BY - 50, v: 0 }; } },
      onPointer(type, w) {
        const col = Math.floor((w.x - BX) / CS), ok = col >= 0 && col < C && w.y > BY - 90 && w.y < BY + R * CS + 20;
        if (type === 'move') hover = ok ? col : -1;
        if (type === 'down' && ok) { hover = col; if (S.turn !== me) api.toast('Espera sua vez'); else if (drop(S.g, col) >= 0) api.act('col', col); }
      },
    };
  },
});
})();
