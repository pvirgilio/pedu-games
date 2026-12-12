/* Memória — vire duas cartas; achou o par, ponto e joga de novo. */
(() => {
'use strict';
const { F, rr, shuffle } = PG.U;
const W = 1200, H = 700, COLS = 6, ROWS = 4, CW = 128, CH = 142, GAPX = 16, GAPY = 14;
const BX = 600 - (COLS * CW + (COLS - 1) * GAPX) / 2, BY = 90;
const ICONS = ['🍕', '🐶', '🌵', '🚀', '🎸', '🍩', '🐙', '⚽', '🌈', '🍉', '🦄', '🎁'];

PG.register({
  id: 'memoria', cat: 'tabuleiro', isNew: true, name: 'Memória', tag: 'Memória · turnos', color: '#c39bff',
  solo: true, desc: 'Doze pares escondidos. Vire duas cartas por vez: achou o par, ponto pra você e joga de novo.',
  icon: '<svg viewBox="0 0 64 64"><rect x="8" y="12" width="22" height="30" rx="4" fill="#3d8bff" stroke="#1b0a16" stroke-width="3" transform="rotate(-8 19 27)"/><rect x="32" y="18" width="22" height="30" rx="4" fill="#fff" stroke="#1b0a16" stroke-width="3" transform="rotate(8 43 33)"/><circle cx="43" cy="33" r="6" fill="#ff6b81"/></svg>',
  create(api) {
    api.setWorld(W, H);
    const me = api.me, isHost = api.isHost, solo = api.solo, P = api.players, fx = PG.FX();
    const deck = shuffle([...Array(12).keys(), ...Array(12).keys()]);
    const S = { own: Array(24).fill(0), up: [], turn: Math.random() < 0.5 ? 0 : 1, sc: [0, 0], ph: 'play', hideT: 0 };
    let faces = Array(24).fill(-1), flip = Array(24).fill(0), hover = -1, botT = 0, seen = {};
    function pick(p, i) {
      if (S.ph !== 'play' || p !== S.turn || S.hideT > 0 || i < 0 || i >= 24 || S.own[i] || S.up.includes(i) || S.up.length >= 2) return;
      S.up.push(i); seen[i] = deck[i];
      api.fx('flip', [i, deck[i]]);
      if (S.up.length === 2) {
        const [a, b] = S.up;
        if (deck[a] === deck[b]) {
          S.own[a] = S.own[b] = p + 1; S.sc[p]++; S.up = []; api.fx('pair', [p, a, b]);
          if (S.own.every(v => v)) { S.ph = 'over'; const w = S.sc[0] === S.sc[1] ? -1 : S.sc[0] > S.sc[1] ? 0 : 1; api.end({ winner: w, sub: 'Pares encontrados', big: S.sc[0] + ' × ' + S.sc[1] }); }
        } else S.hideT = 1.2;
      }
    }
    function bot() {
      const known = Object.entries(seen).filter(([i]) => !S.own[i] && Math.random() < 0.8);
      if (S.up.length === 1) {
        const a = S.up[0], m = known.find(([i, v]) => +i !== a && v === deck[a]);
        if (m) return pick(1, +m[0]);
      } else {
        const by = {}; for (const [i, v] of known) (by[v] = by[v] || []).push(+i);
        const pr = Object.values(by).find(l => l.length >= 2); if (pr) return pick(1, pr[0]);
      }
      const unknown = [...Array(24).keys()].filter(i => !S.own[i] && !S.up.includes(i) && seen[i] === undefined);
      const any = [...Array(24).keys()].filter(i => !S.own[i] && !S.up.includes(i));
      const pool = unknown.length ? unknown : any;
      pick(1, pool[Math.floor(Math.random() * pool.length)]);
    }
    const cardXY = i => [BX + (i % COLS) * (CW + GAPX), BY + ((i / COLS) | 0) * (CH + GAPY)];
    function render(c) {
      c.fillStyle = '#0b2147'; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 24; i++) {
        const [x, y] = cardXY(i), f = flip[i], s = Math.abs(Math.cos(f * Math.PI)), showFace = f > 0.5;
        c.save(); c.translate(x + CW / 2, y + CH / 2); c.scale(Math.max(0.02, s), 1);
        c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, -CW / 2 + 4, -CH / 2 + 6, CW, CH, 14); c.fill();
        if (showFace) {
          const own = S.own[i];
          c.fillStyle = '#fff'; rr(c, -CW / 2, -CH / 2, CW, CH, 14); c.fill();
          if (own) { c.strokeStyle = P[own - 1].col; c.lineWidth = 6; rr(c, -CW / 2 + 3, -CH / 2 + 3, CW - 6, CH - 6, 12); c.stroke(); }
          c.font = '64px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          if (faces[i] >= 0) c.fillText(ICONS[faces[i]], 0, 4);
        } else {
          const g = c.createLinearGradient(0, -CH / 2, 0, CH / 2); g.addColorStop(0, '#3d8bff'); g.addColorStop(1, '#2160c4');
          c.fillStyle = g; rr(c, -CW / 2, -CH / 2, CW, CH, 14); c.fill();
          c.save(); rr(c, -CW / 2, -CH / 2, CW, CH, 14); c.clip();
          c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 2;
          for (let k = -6; k <= 8; k++) { c.beginPath(); c.moveTo(-CW / 2, k * 16); c.lineTo(0, k * 16 - 40); c.lineTo(CW / 2, k * 16); c.stroke(); }
          c.restore();
          c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 3; rr(c, -CW / 2 + 8, -CH / 2 + 8, CW - 16, CH - 16, 10); c.stroke();
          c.fillStyle = '#fff'; c.font = F(700, 34); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('P', 0, 2);
          if (i === hover && S.turn === me && S.ph === 'play') { c.fillStyle = 'rgba(255,255,255,.18)'; rr(c, -CW / 2, -CH / 2, CW, CH, 14); c.fill(); }
        }
        c.restore();
      }
      c.textBaseline = 'alphabetic';
      for (let i = 0; i < 2; i++) {
        const x = i ? W - 90 : 90, on = S.turn === i && S.ph === 'play';
        c.fillStyle = on ? 'rgba(92,200,255,.18)' : 'rgba(255,255,255,.05)'; rr(c, x - 72, 250, 144, 190, 20); c.fill();
        c.textAlign = 'center'; c.font = F(700, 50); c.fillStyle = P[i].col; c.fillText(String(S.sc[i]), x, 320);
        c.font = F(700, 18); c.fillStyle = '#fff'; c.fillText((i === me ? 'Você' : solo ? 'Bot' : api.name(i)).slice(0, 10), x, 362);
        c.font = F(600, 15); c.fillStyle = '#b9cbe8'; c.fillText('pares', x, 386);
        if (on) { c.fillStyle = '#ffc94a'; c.fillText(i === me ? 'Sua vez!' : 'Jogando…', x, 416); }
      }
      fx.draw(c);
    }
    function cardAt(w) { for (let i = 0; i < 24; i++) { const [x, y] = cardXY(i); if (w.x >= x && w.x < x + CW && w.y >= y && w.y < y + CH) return i; } return -1; }
    return {
      update(dt) {
        if (isHost) {
          if (S.hideT > 0) { S.hideT -= dt; if (S.hideT <= 0) { S.up = []; S.turn = 1 - S.turn; api.fx('hide', S.turn); } }
          else if (solo && S.turn === 1 && S.ph === 'play') { botT += dt; if (botT > 0.75) { botT = 0; bot(); } }
        }
        for (let i = 0; i < 24; i++) { const want = S.own[i] || S.up.includes(i) ? 1 : 0; flip[i] += (want - flip[i]) * Math.min(1, dt * 9); if (!want && flip[i] < 0.5 && !S.own[i]) faces[i] = isHost ? faces[i] : faces[i]; }
        fx.update(dt);
      },
      idle(dt) { fx.update(dt); },
      render,
      snap() { return { o: S.own.join(''), u: S.up, f: S.up.map(i => deck[i]).concat(S.own.map((v, i) => v ? deck[i] : -1)), tu: S.turn, sc: S.sc, ph: S.ph, h: S.hideT > 0 ? 1 : 0 }; },
      apply(s) {
        if (typeof s.o !== 'string') return;
        S.own = [...s.o].map(Number); S.up = s.u || []; S.turn = s.tu; S.sc = s.sc; S.ph = s.ph; S.hideT = s.h ? 1 : 0;
        const f = s.f || []; S.up.forEach((i, k) => { faces[i] = f[k]; }); f.slice(S.up.length).forEach((v, i) => { if (v >= 0) faces[i] = v; });
      },
      onAction(p, t, d) { if (t === 'pick') pick(p, d | 0); },
      onFx(t, d) {
        if (t === 'flip') { const [i, v] = d; faces[i] = v; api.tone(700, 0.05, 'triangle', 0.1, 900); }
        else if (t === 'pair') { const [p, a, b] = d; api.sfx.coin(); for (const i of [a, b]) { const [x, y] = cardXY(i); fx.burst(x + CW / 2, y + CH / 2, [P[p].col, '#fff', '#ffc94a'], 16); } }
        else if (t === 'hide') api.tone(300, 0.1, 'sine', 0.08);
      },
      onPointer(type, w) {
        const i = cardAt(w);
        if (type === 'move') hover = i;
        if (type === 'down' && i >= 0) { if (S.turn !== me) api.toast('Espera sua vez'); else if (!S.own[i] && !S.up.includes(i) && S.up.length < 2 && !S.hideT) api.act('pick', i); }
      },
    };
  },
});
})();
