/* Reflexo — duelo de reação em 8 rodadas: sinal verde, alvo e cor certa. Quem tocar antes da hora perde a rodada. */
(() => {
'use strict';
const { rnd, F, rr, outlined, pick, shuffle } = PG.U;
const W = 1200, H = 700, NR = 8;
const WORDS = [['VERMELHO', '#ff5a4e'], ['AMARELO', '#ffc94a'], ['VERDE', '#4caf50'], ['ROSA', '#ff6b81'], ['LARANJA', '#ff9f43'], ['BRANCO', '#ffffff']];
const KINDS = ['luz', 'alvo', 'cor'];
const KIND_TXT = { luz: 'Toque quando ficar VERDE', alvo: 'Toque no alvo assim que ele aparecer', cor: 'Toque só quando aparecer a palavra AZUL' };

PG.register({
  id: 'reflexo', cat: 'festa', isNew: true, name: 'Reflexo', tag: 'Rapidez · 8 rodadas', color: '#ff5a4e', solo: true,
  desc: 'Quem é mais rápido? Sinal verde, alvo surpresa e a palavra certa. Tocou antes da hora, perdeu a rodada.',
  icon: '<svg viewBox="0 0 64 64"><circle cx="32" cy="34" r="22" fill="#fff" stroke="#1b0a16" stroke-width="3"/><circle cx="32" cy="34" r="13" fill="#ff5a4e" stroke="#1b0a16" stroke-width="3"/><circle cx="32" cy="34" r="5" fill="#fff"/><path d="M44 10l-4 10h8l-6 12" stroke="#1b0a16" stroke-width="3" fill="#ffc94a" stroke-linejoin="round"/></svg>',
  create(api) {
    api.setWorld(W, H);
    const me = api.me, isHost = api.isHost, solo = api.solo, P = api.players, fx = PG.FX();
    const kinds = shuffle([...KINDS, ...KINDS, 'luz', 'alvo']).slice(0, NR);
    const S = { rd: -1, sc: [0, 0], ph: 'intro', t: 1.5, res: null, got: [null, null] };
    let R = null, myTap = null, flash = 0;
    function startRound() {
      S.rd++; S.got = [null, null]; S.res = null; S.ph = 'wait';
      const k = kinds[S.rd], delay = rnd(1.6, 3.8);
      const seq = k === 'cor' ? Array.from({ length: Math.floor(rnd(2, 5)) }, () => Math.floor(rnd(0, WORDS.length))) : [];
      const r = { r: S.rd, k, d: Math.round((k === 'cor' ? seq.length * 0.75 + 0.8 : delay) * 100) / 100, s: seq, x: Math.round(rnd(150, W - 150)), y: Math.round(rnd(170, H - 120)), c: Math.floor(rnd(0, WORDS.length)) };
      S.t = r.d + 3.2;
      api.fx('rs', r);
    }
    function report(p, ms) {
      if (S.ph !== 'wait' || S.got[p] !== null) return;
      S.got[p] = ms;
      if (ms < 0 || (S.got[0] !== null && S.got[1] !== null)) settle();
    }
    function settle() {
      const [a, b] = S.got; let w = -1;
      if (a !== null && a < 0) w = 1; else if (b !== null && b < 0) w = 0;
      else if (a !== null && b !== null) w = a === b ? -1 : a < b ? 0 : 1;
      else if (a !== null) w = 0; else if (b !== null) w = 1;
      if (w >= 0) S.sc[w]++;
      S.ph = 'res'; S.t = 2.4; S.res = [w, a, b];
      api.fx('res', S.res);
      if (S.rd + 1 >= NR) S.last = true;
    }
    function localStart(r) { R = { ...r, t0: performance.now() / 1000, shown: false }; myTap = null; }
    const now = () => performance.now() / 1000;
    function stimulus() { return R && now() - R.t0 >= R.d; }
    function tap(w) {
      if (!R || myTap !== null || S.ph !== 'wait') return;
      if (!stimulus()) { myTap = -1; api.sfx.buzz(); fx.banner('Cedo demais!', 'Rodada perdida', 1.4); }
      else {
        if (R.k === 'alvo' && w && Math.hypot(w.x - R.x, w.y - R.y) > 80) return;
        myTap = Math.round((now() - R.t0 - R.d) * 1000);
        api.tone(980, 0.08, 'square', 0.1); fx.burst(w ? w.x : W / 2, w ? w.y : H / 2, ['#fff', '#ffc94a'], 16);
      }
      if (isHost) report(me, myTap); else api.act('tap', myTap);
    }
    let botAt = null;
    function render(c) {
      const AT = api.AT;
      let bg = '#0b2147';
      const st = stimulus();
      if (R && S.ph === 'wait') { if (R.k === 'luz') bg = st ? '#2fbf6a' : '#c0392b'; else if (R.k === 'cor') bg = '#14284f'; }
      c.fillStyle = bg; c.fillRect(0, 0, W, H);
      if (flash > 0) { c.fillStyle = 'rgba(255,255,255,' + flash + ')'; c.fillRect(0, 0, W, H); }
      c.textAlign = 'center'; c.textBaseline = 'alphabetic';
      c.font = F(600, 20); c.fillStyle = 'rgba(255,255,255,.85)';
      c.fillText('Rodada ' + Math.max(1, S.rd + 1) + ' de ' + NR, W / 2, 44);
      if (R && S.ph === 'wait') {
        c.font = F(600, 22); c.fillStyle = '#fff'; c.fillText(KIND_TXT[R.k], W / 2, 84);
        if (R.k === 'luz') { c.font = F(700, 110); outlined(c, st ? 'JÁ!' : 'Espera…', W / 2, H / 2 + 40, 10); }
        else if (R.k === 'alvo') {
          if (st) { for (const [r, col] of [[60, '#fff'], [44, '#ff5a4e'], [28, '#fff'], [12, '#ff5a4e']]) { c.fillStyle = col; c.beginPath(); c.arc(R.x, R.y, r, 0, 7); c.fill(); } }
          else { c.font = F(700, 60); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillText('…', W / 2, H / 2); }
        } else if (R.k === 'cor') {
          const el = now() - R.t0, k = Math.floor(el / 0.75);
          let word = null, col = '#fff';
          if (st) { word = 'AZUL'; col = WORDS[R.c][1]; }
          else if (k < R.s.length && el % 0.75 < 0.6) { word = WORDS[R.s[k]][0]; col = WORDS[(R.s[k] + 2) % WORDS.length][1]; }
          if (word) { c.font = F(700, 120); c.fillStyle = col; outlined(c, word, W / 2, H / 2 + 40, 10); }
        }
        if (myTap !== null) { c.font = F(600, 24); c.fillStyle = '#fff'; c.fillText(myTap < 0 ? 'Você tocou antes!' : 'Seu tempo: ' + myTap + ' ms', W / 2, H - 60); }
      } else if (S.ph === 'res' && S.res) {
        const [w, a, b] = S.res, t = v => v === null ? 'não tocou' : v < 0 ? 'cedo demais' : v + ' ms';
        c.font = F(700, 64); c.fillStyle = w < 0 ? '#fff' : P[w].col;
        outlined(c, w < 0 ? 'Ninguém pontuou' : (w === me ? 'Ponto seu!' : (solo ? 'Ponto do bot' : 'Ponto de ' + api.name(w))), W / 2, 260, 8);
        c.font = F(600, 28); c.fillStyle = '#fff';
        c.fillText((me === 0 ? 'Você' : api.name(0)) + ': ' + t(a), W / 2, 340);
        c.fillText((me === 1 ? 'Você' : solo ? 'Bot' : api.name(1)) + ': ' + t(b), W / 2, 384);
      } else if (S.ph === 'intro') { c.font = F(700, 60); c.fillStyle = '#fff'; outlined(c, 'Prepare o dedo…', W / 2, H / 2, 8); c.font = F(600, 22); c.fillText('Toque na tela (ou aperte Espaço) na hora certa', W / 2, H / 2 + 50); }
      for (let i = 0; i < 2; i++) {
        const x = i ? W - 120 : 120;
        c.fillStyle = 'rgba(8,14,30,.55)'; rr(c, x - 90, H - 150, 180, 110, 18); c.fill();
        c.font = F(700, 44); c.fillStyle = P[i].col; c.fillText(String(S.sc[i]), x, H - 92);
        c.font = F(600, 17); c.fillStyle = '#fff'; c.fillText(i === me ? 'Você' : solo ? 'Bot' : api.name(i), x, H - 60);
      }
      fx.draw(c); fx.drawBanner(c, W, H, 200);
    }
    return {
      update(dt) {
        flash = Math.max(0, flash - dt * 3);
        if (isHost) {
          S.t -= dt;
          if (S.ph === 'intro' && S.t <= 0) startRound();
          else if (S.ph === 'wait') {
            if (solo && R && S.got[1] === null) { if (botAt === null) botAt = Math.random() < 0.08 ? rnd(0.3, R.d - 0.1) : R.d + rnd(0.26, 0.46); if (now() - R.t0 >= botAt) { report(1, now() - R.t0 < R.d ? -1 : Math.round((now() - R.t0 - R.d) * 1000)); botAt = null; } }
            if (S.t <= 0) settle();
          } else if (S.ph === 'res' && S.t <= 0) {
            if (S.rd + 1 >= NR) { S.ph = 'over'; const w = S.sc[0] === S.sc[1] ? -1 : S.sc[0] > S.sc[1] ? 0 : 1; api.end({ winner: w, sub: 'Rodadas vencidas', big: S.sc[0] + ' × ' + S.sc[1] }); }
            else { botAt = null; startRound(); }
          }
        }
        if (R && S.ph === 'wait' && stimulus() && !R.shown) { R.shown = true; flash = R.k === 'luz' ? 0 : 0.3; api.tone(1200, 0.1, 'sine', 0.12); }
        fx.update(dt);
      },
      idle(dt) { fx.update(dt); },
      render,
      snap() { return { rd: S.rd, sc: S.sc, ph: S.ph, res: S.res }; },
      apply(s) { S.rd = s.rd; S.sc = s.sc || S.sc; S.ph = s.ph; S.res = s.res || null; },
      onAction(p, t, d) { if (t === 'tap') report(p, typeof d === 'number' ? d : -1); },
      onFx(t, d) {
        if (t === 'rs') { localStart(d); if (!isHost) S.ph = 'wait'; }
        else if (t === 'res') { const [w] = d; if (w === me) api.sfx.coin(); else if (w >= 0) api.sfx.buzz(); }
      },
      onKey(k, down, e) { if (down && !e.repeat && (k === ' ' || k === 'enter')) tap(null); },
      onPointer(type, w) { if (type === 'down') tap(w); },
    };
  },
});
})();
