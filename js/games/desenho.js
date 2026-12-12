/* Desenha Aí — um desenha, o outro adivinha. Revezam a cada rodada. */
(() => {
'use strict';
const { rnd, clamp, F, rr, outlined, shuffle, norm } = PG.U;
const W = 1200, H = 700, BX = 30, BY = 84, BW = 800, BH = 530, NR = 6, DRAW_T = 80, CHOOSE_T = 15;
const PAL = ['#1b0a16', '#ffffff', '#ff5a4e', '#ff9f43', '#ffc94a', '#4caf50', '#3d7bff', '#f78fb3', '#8d5a3b'];
const SIZES = [5, 14, 34];
const WORDS = ('casa,gato,cachorro,sol,lua,praia,pizza,coração,avião,bicicleta,árvore,flor,chapéu,óculos,guitarra,bolo,sorvete,peixe,girafa,elefante,' +
  'foguete,carro,barco,montanha,chuva,nuvem,estrela,castelo,coroa,dragão,robô,fantasma,abacaxi,banana,melancia,café,telefone,televisão,relógio,livro,' +
  'lápis,tesoura,chave,porta,janela,cama,sofá,escada,ponte,trem,ônibus,cachoeira,vulcão,ilha,coqueiro,cacto,cobra,tartaruga,polvo,baleia,' +
  'tubarão,borboleta,abelha,aranha,coelho,cavalo,vaca,porco,galinha,pinguim,coruja,sapo,macaco,leão,urso,panda,unicórnio,sereia,pirata,bruxa,' +
  'palhaço,astronauta,bombeiro,presente,balão,vela,anel,sapato,camiseta,guarda-chuva,mochila,câmera,computador,violão,piano,bateria,futebol,' +
  'basquete,piscina,barraca,fogueira,arco-íris,tornado,raio,boneco de neve,pipa,escorregador,hambúrguer,batata frita,cachorro-quente,ovo,' +
  'cenoura,uva,morango,cereja,milho,pão,queijo,sanduíche,pirulito,donut,igreja,hospital,escola,farol,moinho,submarino,helicóptero,trator,' +
  'ambulância,semáforo,microfone,fone de ouvido,controle,dinossauro,tigre,zebra,camelo,canguru,jacaré,caracol,minhoca,formiga,mosquito').split(',');

function lev(a, b) {
  const m = a.length, n = b.length; if (Math.abs(m - n) > 2) return 9;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
  return prev[n];
}

PG.register({
  id: 'desenho', cat: 'festa', name: 'Desenha Aí', tag: 'Festa · criatividade', color: '#ffc94a', landscape: true,
  desc: 'Um desenha, o outro chuta a palavra. Quanto mais rápido acertar, mais ponto pros dois.',
  icon: '<svg viewBox="0 0 64 64"><rect x="8" y="10" width="48" height="40" rx="6" fill="#fff" stroke="#1b0a16" stroke-width="3"/><path d="M15 38c6-14 12 6 18-6s10-4 14 2" fill="none" stroke="#ff5a4e" stroke-width="4" stroke-linecap="round"/><path d="M40 54l14-22 5 3-14 22-6 2z" fill="#ffc94a" stroke="#1b0a16" stroke-width="3" stroke-linejoin="round"/></svg>',
  create(api) {
    api.setWorld(W, H);
    const me = api.me, isHost = api.isHost, P = api.players;
    const board = document.createElement('canvas'); board.width = BW * 2; board.height = BH * 2;
    const bc = board.getContext('2d'); bc.scale(2, 2); bc.lineCap = 'round'; bc.lineJoin = 'round';
    const clearBoard = () => { bc.fillStyle = '#fff'; bc.fillRect(0, 0, BW, BH); };
    clearBoard();
    const pick3 = () => shuffle(WORDS.slice()).slice(0, 3);
    const S = { ph: 'choose', rd: 0, dr: Math.random() < 0.5 ? 0 : 1, ch: pick3(), w: '', t: CHOOSE_T, sc: [0, 0], rev: [], hint: 0 };
    let V = null, feed = [], barKey = '', tool = { c: 0, s: 1 }, stroke = null, pend = [], flushT = 0, guessEl = null, timeWarn = 0;

    function maskOf(w, rev) { return [...w].map((ch, i) => /[a-zà-ú]/i.test(ch) && !rev.includes(i) ? '_' : ch).join(' '); }
    function view() {
      return {
        ph: S.ph, rd: S.rd, dr: S.dr, t: Math.ceil(S.t), sc: S.sc,
        ch: S.ph === 'choose' && S.dr === 1 ? S.ch : null,
        w: S.ph === 'reveal' || (S.dr === 1 && S.ph === 'draw') ? S.w : null,
        m: S.ph === 'draw' ? maskOf(S.w, S.rev) : '',
        n: [...S.w].filter(ch => /[a-zà-ú]/i.test(ch)).length,
      };
    }
    function drawOp(t, d) {
      if (t === 'clr') { clearBoard(); stroke = null; return; }
      if (!Array.isArray(d)) return;
      if (t === 'sb') {
        const [ci, si, x, y] = d; stroke = { c: PAL[ci] || PAL[0], s: SIZES[si] || 6, x, y };
        bc.fillStyle = stroke.c; bc.beginPath(); bc.arc(x, y, stroke.s / 2, 0, 7); bc.fill();
      } else if (t === 'sp' && stroke) {
        bc.strokeStyle = stroke.c; bc.lineWidth = stroke.s; bc.beginPath(); bc.moveTo(stroke.x, stroke.y);
        for (let k = 0; k + 1 < d.length; k += 2) { bc.lineTo(d[k], d[k + 1]); stroke.x = d[k]; stroke.y = d[k + 1]; }
        bc.stroke();
      }
    }
    function emit(t, d) { if (isHost) api.fx(t, d); else api.act(t, d); }
    function flush() { if (pend.length) { emit('sp', pend); pend = []; } }
    function startRoundDraw(i) {
      S.w = S.ch[clamp(i | 0, 0, 2)]; S.ph = 'draw'; S.t = DRAW_T; S.rev = []; S.hint = 0;
      clearBoard(); stroke = null;
      api.fx('go', [S.dr]);
    }
    function nextRound() {
      S.rd++;
      if (S.rd >= NR) {
        S.ph = 'over';
        const w = S.sc[0] === S.sc[1] ? -1 : S.sc[0] > S.sc[1] ? 0 : 1;
        api.end({ winner: w, sub: 'Pontos no final', big: S.sc[0] + ' × ' + S.sc[1] });
        return;
      }
      S.dr = 1 - S.dr; S.ch = pick3(); S.ph = 'choose'; S.t = CHOOSE_T;
      api.fx('nr', [S.rd, S.dr]);
    }
    function onAction(p, t, d) {
      if (t === 'pick' && S.ph === 'choose' && p === S.dr) startRoundDraw(d);
      else if ((t === 'sb' || t === 'sp' || t === 'clr') && p === S.dr && S.ph === 'draw') drawOp(t, d);
      else if (t === 'guess' && S.ph === 'draw' && p !== S.dr && typeof d === 'string') {
        const g = d.slice(0, 30), ng = norm(g), nw = norm(S.w);
        if (!ng) return;
        if (ng === nw) {
          const pts = 5 + Math.ceil(S.t / 8);
          S.sc[p] += pts; S.sc[S.dr] += 5;
          S.ph = 'reveal'; S.t = 5;
          api.fx('right', [p, S.w, pts]);
        } else api.fx('msg', [p, g, nw.length > 3 && lev(ng, nw) <= 1 ? 1 : 0]);
      }
    }
    function fxLocal(t, d) {
      if (t === 'sb' || t === 'sp' || t === 'clr') { if (!isHost && V && V.dr !== me) drawOp(t, d); return; }
      const a = Array.isArray(d) ? d : [];
      if (t === 'go') { if (!isHost) { clearBoard(); stroke = null; } feed = []; api.sfx.ding(); }
      else if (t === 'nr') { api.sfx.click(); }
      else if (t === 'msg') { feed.push({ p: a[0], t: String(a[1] || '').slice(0, 30), k: a[2] ? 'close' : 'wrong' }); api.sfx.tick(); }
      else if (t === 'right') { feed.push({ p: a[0], t: 'acertou: ' + String(a[1] || ''), k: 'right' }); api.sfx.win(); }
      else if (t === 'timeup') { feed.push({ p: -1, t: 'Tempo esgotado! Era: ' + String(a[0] || ''), k: 'info' }); api.sfx.buzz(); }
      else if (t === 'hint') { api.sfx.coin(); }
      if (feed.length > 8) feed = feed.slice(-8);
    }
    function bar() {
      const v = V; if (!v) return;
      const drawer = v.dr === me, k = v.ph + '|' + drawer + '|' + (v.ch ? v.ch.join() : '') + '|' + (drawer && v.ph === 'draw' ? tool.c + ',' + tool.s : '');
      if (k === barKey) return; barKey = k;
      const root = api.root; root.textContent = ''; guessEl = null;
      if (v.ph === 'choose' && drawer) {
        const words = isHost ? S.ch : v.ch; if (!words) return;
        const wrap = document.createElement('div'); wrap.className = 'd-pick';
        const card = document.createElement('div'); card.className = 'card pe';
        const h = document.createElement('h2'); h.textContent = 'Sua vez de desenhar';
        const p = document.createElement('p'); p.className = 'sub'; p.textContent = 'Escolha a palavra:';
        const opts = document.createElement('div'); opts.className = 'opts';
        words.forEach((w, i) => { const b = document.createElement('button'); b.textContent = w; b.onclick = () => { api.sfx.click(); api.act('pick', i); }; opts.append(b); });
        card.append(h, p, opts); wrap.append(card); root.append(wrap);
      } else if (v.ph === 'draw' && drawer) {
        const b = document.createElement('div'); b.className = 'd-bar';
        PAL.forEach((c, i) => {
          const x = document.createElement('button'); x.className = 'cl' + (tool.c === i ? ' on' : ''); x.style.background = c; x.setAttribute('aria-label', 'Cor ' + (i + 1));
          x.onclick = () => { tool.c = i; barKey = ''; }; b.append(x);
        });
        ['Fino', 'Médio', 'Grosso'].forEach((n, i) => {
          const x = document.createElement('button'); x.className = 'sm' + (tool.s === i ? ' on' : ''); x.textContent = n;
          x.onclick = () => { tool.s = i; barKey = ''; }; b.append(x);
        });
        const c = document.createElement('button'); c.className = 'sm'; c.textContent = 'Limpar';
        c.onclick = () => { drawOp('clr'); emit('clr', 0); api.sfx.whoosh(); }; b.append(c);
        root.append(b);
      } else if (v.ph === 'draw' && !drawer) {
        const b = document.createElement('div'); b.className = 'd-bar';
        const f = document.createElement('form'); f.className = 'd-guess pe';
        const inp = document.createElement('input'); inp.placeholder = 'Qual é a palavra?'; inp.maxLength = 30; inp.autocomplete = 'off'; inp.setAttribute('aria-label', 'Seu palpite');
        const s = document.createElement('button'); s.textContent = 'Chutar';
        f.append(inp, s);
        f.onsubmit = e => { e.preventDefault(); const t = inp.value.trim(); if (!t) return; api.act('guess', t); inp.value = ''; inp.focus(); };
        b.append(f); root.append(b); guessEl = inp;
        if (!api.touch) setTimeout(() => inp.focus(), 50);
      }
    }
    function render(c) {
      const v = V; if (!v) return;
      const AT = api.AT, drawer = v.dr === me;
      c.fillStyle = '#3a2a0a'; c.fillRect(0, 0, W, H);
      c.fillStyle = '#4a3610'; for (let k = 0; k < 14; k++) c.fillRect(k * 90 - 40 + (AT * 6 % 90), 0, 40, H);
      c.save(); c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 24; c.fillStyle = '#fff'; c.fillRect(BX, BY, BW, BH); c.restore();
      c.drawImage(board, BX, BY, BW, BH);
      c.textAlign = 'center'; c.textBaseline = 'alphabetic';
      if (v.ph === 'draw') {
        if (drawer) { c.font = F(600, 18); c.fillStyle = '#ffe9b0'; c.fillText('Desenhe:', BX + BW / 2, 34); c.font = F(700, 32); c.fillStyle = '#fff'; c.fillText((isHost ? S.w : v.w || '').toUpperCase(), BX + BW / 2, 70); }
        else { c.font = F(700, 34); c.fillStyle = '#fff'; c.fillText((v.m || '').toUpperCase(), BX + BW / 2, 52); c.font = F(600, 16); c.fillStyle = '#ffe9b0'; c.fillText(v.n + ' letras', BX + BW / 2, 76); }
      } else if (v.ph === 'choose') {
        c.font = F(700, 30); c.fillStyle = '#fff'; c.fillText(drawer ? 'Escolha sua palavra' : api.name(v.dr) + ' está escolhendo a palavra…', BX + BW / 2, 56);
      } else if (v.ph === 'reveal' || v.ph === 'over') {
        const w = isHost ? S.w : v.w;
        c.font = F(600, 18); c.fillStyle = '#ffe9b0'; c.fillText('A palavra era', BX + BW / 2, 34);
        c.font = F(700, 34); c.fillStyle = '#ffc94a'; c.fillText((w || '').toUpperCase(), BX + BW / 2, 70);
      }
      if (v.ph !== 'draw' && v.ph !== 'reveal') { c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(BX, BY, BW, BH); c.font = F(600, 24); c.fillStyle = '#6b5326'; c.fillText(drawer ? 'Escolha uma das palavras' : 'Já já começa…', BX + BW / 2, BY + BH / 2); }
      const px = 862, pw = 308;
      c.fillStyle = 'rgba(0,0,0,.35)'; rr(c, px, BY, pw, BH, 18); c.fill();
      c.textAlign = 'left'; c.font = F(700, 22); c.fillStyle = '#fff'; c.fillText('Rodada ' + Math.min(v.rd + 1, NR) + ' de ' + NR, px + 18, BY + 34);
      const tt = v.t, tc = tt <= 10 && v.ph === 'draw' ? '#ff5a4e' : '#ffc94a';
      c.textAlign = 'right'; c.font = F(700, 30); c.fillStyle = tc; c.fillText(String(Math.max(0, tt)), px + pw - 18, BY + 36);
      for (let i = 0; i < 2; i++) {
        const y = BY + 70 + i * 42;
        c.fillStyle = P[i].col; c.beginPath(); c.arc(px + 30, y - 7, 10, 0, 7); c.fill();
        c.textAlign = 'left'; c.font = F(600, 19); c.fillStyle = '#fff';
        c.fillText((i === me ? 'Você' : api.name(i)) + (i === v.dr ? ' ✎' : ''), px + 50, y);
        c.textAlign = 'right'; c.font = F(700, 22); c.fillText(String(v.sc[i]), px + pw - 18, y);
      }
      c.strokeStyle = 'rgba(255,255,255,.15)'; c.lineWidth = 2; c.beginPath(); c.moveTo(px + 16, BY + 140); c.lineTo(px + pw - 16, BY + 140); c.stroke();
      c.textAlign = 'left'; let y = BY + 172;
      if (!feed.length) { c.font = F(400, 16); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillText(drawer ? 'Os chutes aparecem aqui' : 'Seus chutes aparecem aqui', px + 18, y); }
      for (const m of feed) {
        c.font = F(600, 16); c.fillStyle = m.p >= 0 ? P[m.p].col : '#ffe9b0';
        const who = m.p < 0 ? '' : (m.p === me ? 'Você' : api.name(m.p)) + ': ';
        c.fillText(who, px + 18, y); const wx = c.measureText(who).width;
        c.font = F(m.k === 'right' ? 700 : 400, 16); c.fillStyle = m.k === 'right' ? '#7bd389' : m.k === 'close' ? '#ffc94a' : '#fff';
        let txt = m.t + (m.k === 'close' ? '  (quase!)' : '');
        while (c.measureText(txt).width > pw - 40 - wx && txt.length > 4) txt = txt.slice(0, -2);
        c.fillText(txt, px + 18 + wx, y); y += 40;
      }
    }
    if (isHost) V = view();
    return {
      update(dt) {
        if (isHost) {
          S.t -= dt;
          if (S.ph === 'choose' && S.t <= 0) startRoundDraw(0);
          else if (S.ph === 'draw') {
            const el = DRAW_T - S.t;
            if ((S.hint === 0 && el > 35) || (S.hint === 1 && el > 55)) {
              S.hint++;
              const idx = [...S.w].map((ch, i) => /[a-zà-ú]/i.test(ch) && !S.rev.includes(i) ? i : -1).filter(i => i >= 0);
              if (idx.length > 2) { S.rev.push(idx[Math.floor(Math.random() * idx.length)]); api.fx('hint', 0); }
            }
            if (S.t <= 0) { S.ph = 'reveal'; S.t = 5; api.fx('timeup', [S.w]); }
          } else if (S.ph === 'reveal' && S.t <= 0) nextRound();
          V = view();
        }
        if (V && V.ph === 'draw' && V.dr === me) { flushT += dt; if (flushT > 0.06) { flushT = 0; flush(); } }
        if (V && V.ph === 'draw' && V.t <= 10 && V.t !== timeWarn) { timeWarn = V.t; if (V.t > 0) api.sfx.tick(); }
        bar();
      },
      idle() { bar(); },
      render,
      snap() { return view(); },
      apply(s) { if (s && typeof s.ph === 'string') V = s; },
      onAction, onFx: fxLocal,
      onPointer(type, w) {
        const v = V; if (!v || v.ph !== 'draw' || v.dr !== me) return;
        const x = Math.round(clamp(w.x - BX, 0, BW)), y = Math.round(clamp(w.y - BY, 0, BH));
        if (type === 'down') {
          if (w.x < BX || w.x > BX + BW || w.y < BY || w.y > BY + BH) return;
          flush(); const d = [tool.c, tool.s, x, y]; drawOp('sb', d); emit('sb', d); pend = []; this._down = true;
        } else if (type === 'move' && this._down) {
          drawOp('sp', [x, y]); pend.push(x, y); if (pend.length >= 32) flush();
        } else if (type === 'up' || type === 'cancel') { this._down = false; flush(); }
      },
      stop() { api.root.textContent = ''; },
    };
  },
});
})();
