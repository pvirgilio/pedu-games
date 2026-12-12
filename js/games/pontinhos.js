/* Pontinhos — ligue os pontos; fechou um quadradinho, ele é seu e você joga de novo. */
(() => {
'use strict';
const { F, rr } = PG.U;
const W = 1200, H = 700, N = 5, GS = 104, GX = 600 - N * GS / 2, GY = 95;
const NH = (N + 1) * N, NV = N * (N + 1);

PG.register({
  id: 'pontinhos', cat: 'tabuleiro', isNew: true, name: 'Pontinhos', tag: 'Caderno · turnos', color: '#f2e6c9', solo: true,
  desc: 'O clássico do caderno: ligue dois pontos por vez e feche quadradinhos. Fechou, joga de novo.',
  icon: '<svg viewBox="0 0 64 64"><g fill="#1b0a16"><circle cx="14" cy="14" r="4"/><circle cx="32" cy="14" r="4"/><circle cx="50" cy="14" r="4"/><circle cx="14" cy="32" r="4"/><circle cx="32" cy="32" r="4"/><circle cx="50" cy="32" r="4"/><circle cx="14" cy="50" r="4"/><circle cx="32" cy="50" r="4"/><circle cx="50" cy="50" r="4"/></g><rect x="14" y="14" width="18" height="18" fill="#ff6b81" fill-opacity=".5"/><path d="M14 14h18v18H14zM32 32h18M50 32v18" stroke="#1b0a16" stroke-width="3" fill="none"/></svg>',
  create(api) {
    api.setWorld(W, H);
    const me = api.me, isHost = api.isHost, solo = api.solo, P = api.players, fx = PG.FX();
    const S = { l: Array(NH + NV).fill(0), bx: Array(N * N).fill(0), turn: Math.random() < 0.5 ? 0 : 1, sc: [0, 0], last: -1, ph: 'play' };
    let hover = -1, botT = 0;
    const edges = b => { const x = b % N, y = (b / N) | 0; return [y * N + x, (y + 1) * N + x, NH + y * (N + 1) + x, NH + y * (N + 1) + x + 1]; };
    const boxesOf = l => { const r = []; if (l < NH) { const y = (l / N) | 0, x = l % N; if (y > 0) r.push((y - 1) * N + x); if (y < N) r.push(y * N + x); } else { const k = l - NH, y = (k / (N + 1)) | 0, x = k % (N + 1); if (x > 0) r.push(y * N + x - 1); if (x < N) r.push(y * N + x); } return r; };
    const sides = (L, b) => edges(b).filter(e => L[e]).length;
    function play(p, l) {
      if (S.ph !== 'play' || p !== S.turn || l < 0 || l >= NH + NV || S.l[l]) return;
      S.l[l] = p + 1; S.last = l; let got = 0;
      for (const b of boxesOf(l)) if (sides(S.l, b) === 4 && !S.bx[b]) { S.bx[b] = p + 1; S.sc[p]++; got++; }
      if (!got) S.turn = 1 - p;
      api.fx('ln', [p, l, got]);
      if (S.bx.every(v => v)) { S.ph = 'over'; const w = S.sc[0] === S.sc[1] ? -1 : S.sc[0] > S.sc[1] ? 0 : 1; api.end({ winner: w, sub: 'Quadradinhos fechados', big: S.sc[0] + ' × ' + S.sc[1] }); }
    }
    function bot() {
      const free = S.l.map((v, i) => v ? -1 : i).filter(i => i >= 0);
      const closes = free.filter(l => boxesOf(l).some(b => sides(S.l, b) === 3));
      if (closes.length) return play(1, closes[0]);
      const safe = free.filter(l => boxesOf(l).every(b => sides(S.l, b) < 2));
      const pool = safe.length ? safe : free;
      if (!safe.length) { let best = pool[0], bs = 1e9; for (const l of pool) { const t = S.l.slice(); t[l] = 1; let give = 0; for (const b of boxesOf(l)) if (sides(t, b) === 3) give++; if (give < bs) { bs = give; best = l; } } return play(1, best); }
      play(1, pool[Math.floor(Math.random() * pool.length)]);
    }
    const seg = l => { if (l < NH) { const y = (l / N) | 0, x = l % N; return [GX + x * GS, GY + y * GS, GX + (x + 1) * GS, GY + y * GS]; } const k = l - NH, y = (k / (N + 1)) | 0, x = k % (N + 1); return [GX + x * GS, GY + y * GS, GX + x * GS, GY + (y + 1) * GS]; };
    function render(c) {
      c.fillStyle = '#0b2147'; c.fillRect(0, 0, W, H);
      c.save(); c.translate(600, 350); c.rotate(-0.012); c.translate(-600, -350);
      c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(GX - 70, GY - 60, N * GS + 150, N * GS + 130);
      c.fillStyle = '#fbf6e9'; c.fillRect(GX - 80, GY - 70, N * GS + 150, N * GS + 130);
      c.strokeStyle = 'rgba(90,140,220,.35)'; c.lineWidth = 1.5; for (let y = GY - 40; y < GY + N * GS + 60; y += 26) { c.beginPath(); c.moveTo(GX - 80, y); c.lineTo(GX + N * GS + 70, y); c.stroke(); }
      c.strokeStyle = 'rgba(230,80,80,.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(GX - 40, GY - 70); c.lineTo(GX - 40, GY + N * GS + 60); c.stroke();
      for (let b = 0; b < N * N; b++) if (S.bx[b]) {
        const x = GX + (b % N) * GS, y = GY + ((b / N) | 0) * GS, p = S.bx[b] - 1;
        c.fillStyle = P[p].col; c.globalAlpha = 0.35; c.fillRect(x + 4, y + 4, GS - 8, GS - 8); c.globalAlpha = 1;
        c.fillStyle = P[p].col; c.font = F(700, 40); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText((api.name(p)[0] || '?').toUpperCase(), x + GS / 2, y + GS / 2 + 2); c.textBaseline = 'alphabetic';
      }
      const myTurn = S.turn === me && S.ph === 'play';
      if (myTurn && hover >= 0 && !S.l[hover]) { const [x1, y1, x2, y2] = seg(hover); c.strokeStyle = P[me].col; c.globalAlpha = 0.45; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.globalAlpha = 1; }
      for (let l = 0; l < NH + NV; l++) {
        if (!S.l[l]) continue; const [x1, y1, x2, y2] = seg(l);
        c.strokeStyle = P[S.l[l] - 1].col; c.lineWidth = l === S.last ? 9 : 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
      }
      c.fillStyle = '#1b2a44'; for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) { c.beginPath(); c.arc(GX + x * GS, GY + y * GS, 7, 0, 7); c.fill(); }
      c.restore();
      for (let i = 0; i < 2; i++) {
        const x = i ? W - 130 : 130, on = S.turn === i && S.ph === 'play';
        c.fillStyle = on ? 'rgba(92,200,255,.18)' : 'rgba(255,255,255,.05)'; rr(c, x - 100, 240, 200, 200, 22); c.fill();
        c.textAlign = 'center'; c.font = F(700, 56); c.fillStyle = P[i].col; c.fillText(String(S.sc[i]), x, 320);
        c.font = F(700, 22); c.fillStyle = '#fff'; c.fillText(i === me ? 'Você' : solo ? 'Bot' : api.name(i), x, 370);
        if (on) { c.font = F(600, 17); c.fillStyle = '#ffc94a'; c.fillText(i === me ? 'Sua vez!' : 'Pensando…', x, 402); }
      }
      fx.draw(c);
    }
    function lineAt(w) {
      let best = -1, bd = 26;
      for (let l = 0; l < NH + NV; l++) { const [x1, y1, x2, y2] = seg(l), mx = (x1 + x2) / 2, my = (y1 + y2) / 2, d = l < NH ? (Math.abs(w.x - mx) < GS / 2 - 8 ? Math.abs(w.y - my) : 99) : (Math.abs(w.y - my) < GS / 2 - 8 ? Math.abs(w.x - mx) : 99); if (d < bd) { bd = d; best = l; } }
      return best;
    }
    return {
      update(dt) { if (isHost && solo && S.turn === 1 && S.ph === 'play') { botT += dt; if (botT > 0.55) { botT = 0; bot(); } } fx.update(dt); },
      idle(dt) { fx.update(dt); },
      render,
      snap() { return { l: S.l.join(''), b: S.bx.join(''), tu: S.turn, sc: S.sc, la: S.last, ph: S.ph }; },
      apply(s) { if (typeof s.l !== 'string') return; S.l = [...s.l].map(Number); S.bx = [...s.b].map(Number); S.turn = s.tu; S.sc = s.sc; S.last = s.la; S.ph = s.ph; },
      onAction(p, t, d) { if (t === 'ln') play(p, d | 0); },
      onFx(t, d) { if (t === 'ln') { const [p, l, got] = d; api.tone(got ? 880 : 560, 0.07, 'triangle', 0.12, got ? 1320 : null); if (got) { const [x1, y1, x2, y2] = seg(l); fx.burst((x1 + x2) / 2, (y1 + y2) / 2, [P[p].col, '#fff'], 14); fx.text((x1 + x2) / 2, (y1 + y2) / 2 - 20, got > 1 ? '+' + got + '!' : '+1', P[p].col, 26); } } },
      onPointer(type, w) {
        const l = lineAt(w);
        if (type === 'move') hover = l;
        if (type === 'down' && l >= 0) { if (S.turn !== me) api.toast('Espera sua vez'); else if (!S.l[l]) api.act('ln', l); }
      },
    };
  },
});
})();
