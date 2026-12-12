/* Velha Suprema — jogo da velha de 9 tabuleiros: onde você joga manda o outro pro tabuleiro correspondente. */
(() => {
'use strict';
const { rnd, F, rr, outlined } = PG.U;
const W = 1200, H = 700, CS = 62, GAP = 14, BX = 600 - (CS * 9 + GAP * 2) / 2, BY = 58;
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const winOf = a => { for (const [x, y, z] of LINES) if (a[x] && a[x] < 3 && a[x] === a[y] && a[y] === a[z]) return a[x]; return a.every(v => v) ? 3 : 0; };

PG.register({
  id: 'velha', cat: 'tabuleiro', isNew: true, name: 'Velha Suprema', tag: 'Estratégia · turnos', color: '#5cc8ff', solo: true,
  desc: 'Jogo da velha com 9 tabuleiros. A casa onde você joga decide em qual tabuleiro o outro vai jogar.',
  icon: '<svg viewBox="0 0 64 64"><g stroke="#1b0a16" stroke-width="3" stroke-linecap="round"><path d="M24 8v48M40 8v48M8 24h48M8 40h48"/></g><path d="M11 11l9 9M20 11l-9 9" stroke="#ff5a4e" stroke-width="3.5" stroke-linecap="round"/><circle cx="48" cy="48" r="5" fill="none" stroke="#fff" stroke-width="3.5"/><circle cx="32" cy="32" r="5" fill="none" stroke="#fff" stroke-width="3.5"/></svg>',
  create(api) {
    api.setWorld(W, H);
    const me = api.me, isHost = api.isHost, solo = api.solo, P = api.players, fx = PG.FX();
    const S = { c: Array(81).fill(0), sw: Array(9).fill(0), nb: -1, turn: Math.random() < 0.5 ? 0 : 1, last: -1, ph: 'play' };
    let hover = -1, botT = 0;
    const legal = (st, i) => { const b = (i / 9) | 0; return st.ph === 'play' && !st.c[i] && !st.sw[b] && (st.nb < 0 || st.nb === b); };
    function apply(st, p, i) {
      const b = (i / 9) | 0, k = i % 9;
      st.c[i] = p + 1; st.last = i;
      const sub = st.c.slice(b * 9, b * 9 + 9), w = winOf(sub); if (w) st.sw[b] = w;
      st.nb = st.sw[k] ? -1 : k; st.turn = 1 - p;
      return w;
    }
    function move(p, i) {
      if (p !== S.turn || !legal(S, i)) return;
      const w = apply(S, p, i);
      api.fx('mv', [p, i, w]);
      const big = winOf(S.sw.map(v => v === 3 ? 3 : v));
      const anyMove = S.c.some((_, j) => legal(S, j));
      if ((big && big < 3) || !anyMove || big === 3) {
        S.ph = 'over';
        let win = big && big < 3 ? big - 1 : -1;
        const n0 = S.sw.filter(v => v === 1).length, n1 = S.sw.filter(v => v === 2).length;
        if (win < 0 && n0 !== n1) win = n0 > n1 ? 0 : 1;
        api.end({ winner: win, sub: big && big < 3 ? 'Três tabuleiros em linha' : 'Sem jogadas: venceu quem tem mais tabuleiros', big: n0 + ' × ' + n1, unit: 'tabuleiros ganhos' });
      }
    }
    function bot() {
      let best = -1, bs = -1e9;
      for (let i = 0; i < 81; i++) {
        if (!legal(S, i)) continue;
        const st = { c: S.c.slice(), sw: S.sw.slice(), nb: S.nb, turn: 1, ph: 'play' };
        const w = apply(st, 1, i); let sc = Math.random() * 3;
        if (w === 2) sc += 30; const big = winOf(st.sw); if (big === 2) sc += 1000;
        const b = (i / 9) | 0, sub = S.c.slice(b * 9, b * 9 + 9); sub[i % 9] = 1; if (winOf(sub) === 1) sc += 12;
        if (st.nb < 0) sc -= 10;
        else { for (let j = 0; j < 9; j++) { const k = st.nb * 9 + j; if (st.c[k]) continue; const s2 = st.c.slice(st.nb * 9, st.nb * 9 + 9); s2[j] = 1; if (winOf(s2) === 1) { sc -= 14; break; } } }
        if (i % 9 === 4) sc += 2;
        if (sc > bs) { bs = sc; best = i; }
      }
      if (best >= 0) move(1, best);
    }
    const cellXY = i => { const b = (i / 9) | 0, k = i % 9; return [BX + (b % 3) * (CS * 3 + GAP) + (k % 3) * CS, BY + ((b / 3) | 0) * (CS * 3 + GAP) + ((k / 3) | 0) * CS]; };
    function mark(c, p, x, y, s, lw) {
      c.lineCap = 'round'; c.lineWidth = lw; c.strokeStyle = P[p].col;
      if (p === 0) { c.beginPath(); c.moveTo(x - s, y - s); c.lineTo(x + s, y + s); c.moveTo(x + s, y - s); c.lineTo(x - s, y + s); c.stroke(); }
      else { c.beginPath(); c.arc(x, y, s, 0, 7); c.stroke(); }
    }
    function render(c) {
      c.fillStyle = '#0b2147'; c.fillRect(0, 0, W, H);
      c.fillStyle = 'rgba(92,200,255,.06)'; for (let k = 0; k < 20; k++) c.fillRect(0, k * 36, W, 1);
      const myTurn = S.turn === me && S.ph === 'play';
      for (let b = 0; b < 9; b++) {
        const x = BX + (b % 3) * (CS * 3 + GAP), y = BY + ((b / 3) | 0) * (CS * 3 + GAP);
        const playable = S.ph === 'play' && !S.sw[b] && (S.nb < 0 || S.nb === b);
        c.fillStyle = playable ? (myTurn ? 'rgba(92,200,255,.2)' : 'rgba(255,255,255,.08)') : 'rgba(255,255,255,.04)'; rr(c, x - 4, y - 4, CS * 3 + 8, CS * 3 + 8, 14); c.fill();
        if (playable) { c.strokeStyle = P[S.turn].col; c.lineWidth = 3; rr(c, x - 4, y - 4, CS * 3 + 8, CS * 3 + 8, 14); c.stroke(); }
        c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2;
        for (let k = 1; k < 3; k++) { c.beginPath(); c.moveTo(x + k * CS, y + 8); c.lineTo(x + k * CS, y + CS * 3 - 8); c.moveTo(x + 8, y + k * CS); c.lineTo(x + CS * 3 - 8, y + k * CS); c.stroke(); }
        for (let k = 0; k < 9; k++) {
          const i = b * 9 + k, v = S.c[i], [cx, cy] = cellXY(i);
          if (v) { c.globalAlpha = S.sw[b] ? 0.35 : 1; mark(c, v - 1, cx + CS / 2, cy + CS / 2, 16, 6); c.globalAlpha = 1; }
          if (i === S.last) { c.strokeStyle = '#ffc94a'; c.lineWidth = 2; rr(c, cx + 5, cy + 5, CS - 10, CS - 10, 8); c.stroke(); }
          if (i === hover && myTurn && legal(S, i)) { c.globalAlpha = 0.4; mark(c, me, cx + CS / 2, cy + CS / 2, 16, 6); c.globalAlpha = 1; }
        }
        if (S.sw[b] === 1 || S.sw[b] === 2) { mark(c, S.sw[b] - 1, x + CS * 1.5, y + CS * 1.5, 60, 14); }
        else if (S.sw[b] === 3) { c.fillStyle = 'rgba(255,255,255,.5)'; c.font = F(700, 22); c.textAlign = 'center'; c.fillText('empate', x + CS * 1.5, y + CS * 1.5 + 8); }
      }
      for (let i = 0; i < 2; i++) {
        const x = i ? W - 150 : 150, on = S.turn === i && S.ph === 'play';
        c.textAlign = 'center'; c.fillStyle = on ? 'rgba(92,200,255,.18)' : 'rgba(255,255,255,.05)'; rr(c, x - 120, 250, 240, 200, 22); c.fill();
        mark(c, i, x, 310, 26, 9);
        c.font = F(700, 22); c.fillStyle = '#fff'; c.fillText(i === me ? 'Você' : solo ? 'Bot' : api.name(i), x, 380);
        c.font = F(600, 16); c.fillStyle = '#b9cbe8'; c.fillText(S.sw.filter(v => v === i + 1).length + ' tabuleiros', x, 408);
        if (on) { c.fillStyle = '#ffc94a'; c.fillText(i === me ? 'Sua vez!' : 'Pensando…', x, 434); }
      }
      c.font = F(600, 15); c.fillStyle = '#b9cbe8'; c.textAlign = 'center';
      c.fillText(S.nb < 0 ? 'Jogada livre: escolha qualquer tabuleiro aceso' : 'A casa em que você joga manda o outro pro tabuleiro equivalente', W / 2, H - 12);
      fx.draw(c);
    }
    function cellAt(w) {
      for (let i = 0; i < 81; i++) { const [x, y] = cellXY(i); if (w.x >= x && w.x < x + CS && w.y >= y && w.y < y + CS) return i; }
      return -1;
    }
    return {
      update(dt) { if (isHost && solo && S.turn === 1 && S.ph === 'play') { botT += dt; if (botT > 0.7) { botT = 0; bot(); } } fx.update(dt); },
      idle(dt) { fx.update(dt); },
      render,
      snap() { return { c: S.c.join(''), sw: S.sw.join(''), nb: S.nb, tu: S.turn, l: S.last, ph: S.ph }; },
      apply(s) { if (typeof s.c !== 'string') return; S.c = [...s.c].map(Number); S.sw = [...s.sw].map(Number); S.nb = s.nb; S.turn = s.tu; S.last = s.l; S.ph = s.ph; },
      onAction(p, t, d) { if (t === 'mv') move(p, d | 0); },
      onFx(t, d) { if (t === 'mv') { const [p, i, w] = d, [x, y] = cellXY(i); api.tone(p === me ? 660 : 520, 0.08, 'triangle', 0.12); if (w === 1 || w === 2) { api.sfx.coin(); fx.burst(x + CS / 2, y + CS / 2, [P[p].col, '#fff'], 24); } } },
      onPointer(type, w) {
        const i = cellAt(w);
        if (type === 'move') hover = i;
        if (type === 'down' && i >= 0) { if (S.turn !== me) api.toast('Espera sua vez'); else if (legal(S, i)) api.act('mv', i); else api.sfx.buzz(); }
      },
    };
  },
});
})();
