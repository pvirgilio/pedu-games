/* Sintonia — os dois respondem a mesma pergunta em segredo. Respostas iguais = sintonia. */
(() => {
'use strict';
const { rnd, F, shuffle } = PG.U;
const W = 1200, H = 700, NQ = 10;
const PICK = [
  ['Programa perfeito de domingo?', ['Praia', 'Cinema', 'Ficar em casa', 'Churrasco']],
  ['Pizza: qual sabor?', ['Calabresa', 'Margherita', 'Quatro queijos', 'Portuguesa']],
  ['Viagem dos sonhos?', ['Europa', 'Nordeste', 'Japão', 'Disney']],
  ['Café da manhã ideal?', ['Pão na chapa', 'Tapioca', 'Panqueca', 'Fruta e iogurte']],
  ['Bicho de estimação?', ['Cachorro', 'Gato', 'Peixe', 'Nenhum']],
  ['Série ou filme?', ['Série', 'Filme']],
  ['Doce ou salgado?', ['Doce', 'Salgado']],
  ['Frio ou calor?', ['Frio', 'Calor']],
  ['Dormir cedo ou virar a noite?', ['Dormir cedo', 'Virar a noite']],
  ['Melhor estação do ano?', ['Verão', 'Outono', 'Inverno', 'Primavera']],
  ['Comida de conforto?', ['Brigadeiro', 'Lasanha', 'Hambúrguer', 'Feijoada']],
  ['Num dia de chuva…', ['Filme e coberta', 'Jogar algo', 'Dormir', 'Cozinhar']],
  ['Qual superpoder?', ['Voar', 'Teletransporte', 'Ler mentes', 'Ficar invisível']],
  ['Praia ou montanha?', ['Praia', 'Montanha']],
  ['Bebida favorita?', ['Café', 'Suco', 'Refrigerante', 'Chá']],
  ['Encontro ideal?', ['Jantar fora', 'Piquenique', 'Show', 'Noite de jogos']],
  ['Música pra viagem de carro?', ['Sertanejo', 'Pop', 'Funk', 'Rock']],
  ['Ganhou na loteria. Primeira coisa?', ['Viajar', 'Comprar uma casa', 'Investir', 'Dar uma festa']],
  ['Açaí com…', ['Granola', 'Leite em pó', 'Banana', 'Paçoca']],
  ['Mensagem de texto ou áudio?', ['Texto', 'Áudio']],
  ['Manhã, tarde ou noite?', ['Manhã', 'Tarde', 'Noite']],
  ['Sobremesa?', ['Pudim', 'Sorvete', 'Bolo de chocolate', 'Pavê']],
  ['Férias: agito ou descanso?', ['Agito', 'Descanso']],
  ['Filme de…', ['Comédia', 'Terror', 'Romance', 'Ação']],
  ['Onde morar um dia?', ['Cidade grande', 'Interior', 'Na praia', 'Outro país']],
  ['Pastel de…', ['Carne', 'Queijo', 'Frango', 'Pizza']],
  ['Presente que mais agrada?', ['Carta escrita à mão', 'Comida', 'Roupa', 'Uma experiência']],
  ['Aniversário perfeito?', ['Festa grande', 'Jantar a dois', 'Viagem', 'Nem comemorar']],
  ['Pipoca doce ou salgada?', ['Doce', 'Salgada']],
  ['Brigadeiro de colher ou enrolado?', ['De colher', 'Enrolado']],
  ['Domingo à noite pede…', ['Pizza', 'Sopa', 'Lanche', 'Resto do almoço']],
  ['Banho…', ['Bem quente', 'Morno', 'Gelado']],
  ['App que mais usa?', ['WhatsApp', 'Instagram', 'TikTok', 'YouTube']],
  ['Viagem: planejar tudo ou improvisar?', ['Planejar tudo', 'Improvisar']],
  ['Pra relaxar…', ['Música', 'Videogame', 'Dormir', 'Sair pra comer']],
  ['Ovo…', ['Frito', 'Mexido', 'Cozido', 'Não gosto']],
];
const WHO = [
  'chegar atrasado', 'chorar num filme', 'esquecer uma data importante', 'comer o último pedaço sem perguntar',
  'dormir primeiro no filme', 'puxar papo com um estranho', 'gastar dinheiro à toa', 'cantar alto no carro',
  'se perder mesmo com GPS', 'acordar de mau humor', 'fazer uma surpresa', 'ganhar uma discussão',
  'mandar meme às 3 da manhã', 'ter mais ciúmes', 'pedir desculpa primeiro', 'ficar mais tempo no celular',
  'dançar na frente de todo mundo', 'rir na hora errada', 'esquecer onde deixou a chave', 'topar qualquer aventura',
];
const qOf = code => code[0] === 'w' ? { who: true, text: 'Quem é mais provável de ' + WHO[+code.slice(1)] + '?' } : { who: false, text: PICK[+code.slice(1)][0], opts: PICK[+code.slice(1)][1] };
const BUBS = Array.from({ length: 26 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: rnd(10, 46), sp: rnd(8, 26), ph: rnd(0, 6) }));

PG.register({
  id: 'sintonia', cat: 'festa', name: 'Sintonia', tag: 'Festa · perguntas', color: '#f78fb3', coop: true,
  desc: 'A mesma pergunta pros dois, resposta em segredo. Quantas vezes vocês vão pensar igual?',
  icon: '<svg viewBox="0 0 64 64"><circle cx="25" cy="32" r="16" fill="#fff" stroke="#1b0a16" stroke-width="3"/><circle cx="39" cy="32" r="16" fill="#ffc94a" fill-opacity=".85" stroke="#1b0a16" stroke-width="3"/><path d="M26 32l5 5 8-10" fill="none" stroke="#1b0a16" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  create(api) {
    api.setWorld(W, H);
    const me = api.me, isHost = api.isHost, P = api.players;
    const codes = shuffle(PICK.map((_, i) => 'p' + i)).slice(0, 6).concat(shuffle(WHO.map((_, i) => 'w' + i)).slice(0, 4));
    const S = { ph: 'ask', qs: shuffle(codes), qi: 0, a: [-1, -1], hits: 0, rt: 0 };
    let V = null, mine = -1, key = '', confetti = [];

    function view() { return { ph: S.ph, qi: S.qi, q: S.qs[S.qi], a: S.ph === 'ask' ? S.a.map(v => v >= 0 ? 1 : 0) : S.a.slice(), hits: S.hits, rt: Math.ceil(S.rt) }; }
    function onAction(p, t, d) {
      if (t === 'ans' && S.ph === 'ask' && S.a[p] < 0) {
        const q = qOf(S.qs[S.qi]); d = d | 0;
        if (q.who) { if (d !== 0 && d !== 1) return; S.a[p] = d === 0 ? p : 1 - p; }
        else { if (d < 0 || d >= q.opts.length) return; S.a[p] = d; }
        api.fx('ans', p);
        if (S.a[0] >= 0 && S.a[1] >= 0) { S.ph = 'reveal'; S.rt = 7; const ok = S.a[0] === S.a[1]; if (ok) S.hits++; api.fx('rev', ok ? 1 : 0); }
      } else if (t === 'next' && S.ph === 'reveal') next();
    }
    function next() {
      if (S.qi + 1 >= NQ) {
        S.ph = 'done';
        const pct = Math.round(S.hits / NQ * 100);
        const msg = pct >= 80 ? 'Almas gêmeas, praticamente.' : pct >= 60 ? 'Muita sintonia por aqui.' : pct >= 40 ? 'Metade igual, metade surpresa.' : 'Opostos se atraem, né?';
        api.end({ title: pct + '% de sintonia', sub: msg, big: S.hits + '/' + NQ, unit: 'respostas iguais', record: S.hits });
        return;
      }
      S.qi++; S.a = [-1, -1]; S.ph = 'ask'; api.fx('nq', S.qi);
    }
    function fxLocal(t, d) {
      if (t === 'ans') { if (d !== me) api.sfx.tick(); }
      else if (t === 'rev') { if (d) { api.sfx.win(); for (let i = 0; i < 60; i++) confetti.push({ x: W / 2 + rnd(-200, 200), y: H / 2, vx: rnd(-300, 300), vy: rnd(-500, -150), c: [P[0].col, P[1].col, '#fff'][i % 3], t: 0 }); } else api.sfx.buzz(); }
      else if (t === 'nq') { mine = -1; api.sfx.click(); }
    }
    function build() {
      const v = V; if (!v) return;
      const k = [v.ph, v.qi, v.a.join(','), mine, v.rt].join('|');
      if (k === key) return; key = k;
      const q = qOf(v.q), opts = q.who ? ['Eu', api.name(1 - me)] : q.opts;
      const root = api.root; root.textContent = '';
      const wrap = document.createElement('div'); wrap.className = 's-wrap';
      const card = document.createElement('div'); card.className = 's-card pe';
      card.style.setProperty('--c0', P[0].col); card.style.setProperty('--c1', P[1].col);
      const top = document.createElement('div'); top.className = 's-top';
      const l = document.createElement('span'); l.textContent = 'Pergunta ' + (v.qi + 1) + ' de ' + NQ;
      const r = document.createElement('span'); r.textContent = 'Sintonia: ' + v.hits;
      top.append(l, r);
      const h = document.createElement('div'); h.className = 's-q'; h.textContent = q.text;
      const box = document.createElement('div'); box.className = 's-opts' + (v.ph === 'ask' ? '' : ' rev');
      const optFor = person => person === me ? 0 : 1;
      opts.forEach((o, i) => {
        const b = document.createElement('button'); b.textContent = o;
        if (v.ph === 'ask') {
          if (mine === i) b.classList.add('pick');
          b.disabled = mine >= 0;
          b.onclick = () => { if (mine >= 0) return; mine = i; api.sfx.click(); api.act('ans', i); build(); };
        } else {
          b.disabled = true;
          for (const p of [0, 1]) { const ai = q.who ? optFor(v.a[p]) : v.a[p]; if (ai === i) b.classList.add('m' + p); }
        }
        box.append(b);
      });
      card.append(top, h, box);
      if (v.ph === 'ask') {
        const st = document.createElement('div'); st.className = 's-st';
        for (const p of [0, 1]) {
          const s = document.createElement('span'), i = document.createElement('i'); i.style.background = P[p].col;
          const answered = p === me ? mine >= 0 : !!v.a[p];
          s.append(i, document.createTextNode((p === me ? 'Você' : api.name(p)) + (answered ? ' respondeu' : ' está pensando…')));
          st.append(s);
        }
        card.append(st);
      } else {
        const ok = v.a[0] === v.a[1];
        const res = document.createElement('div'); res.className = 's-res';
        res.textContent = ok ? 'Sintonia!' : 'Deu diferente!';
        res.style.color = ok ? '#d6336c' : '#8a4a6c';
        const leg = document.createElement('div'); leg.className = 's-st';
        for (const p of [0, 1]) {
          const s = document.createElement('span'), i = document.createElement('i'); i.style.background = P[p].col;
          const ai = q.who ? optFor(v.a[p]) : v.a[p];
          s.append(i, document.createTextNode((p === me ? 'Você' : api.name(p)) + ': ' + (q.who ? (v.a[p] === me ? 'Você' : api.name(v.a[p])) : (opts[ai] || '?'))));
          leg.append(s);
        }
        const nb = document.createElement('button'); nb.className = 'pri';
        nb.textContent = (v.qi + 1 >= NQ ? 'Ver resultado' : 'Próxima pergunta') + (v.rt > 0 ? ' (' + v.rt + ')' : '');
        nb.onclick = () => { api.sfx.click(); api.act('next'); };
        card.append(res, leg, nb);
      }
      wrap.append(card); root.append(wrap);
    }
    function render(c) {
      const AT = api.AT;
      c.fillStyle = '#a3305e'; c.fillRect(0, 0, W, H);
      for (const b of BUBS) {
        const y = ((b.y - AT * b.sp) % (H + 100) + H + 100) % (H + 100) - 50;
        c.globalAlpha = 0.12; c.fillStyle = '#ffd0df'; c.beginPath(); c.arc(b.x + Math.sin(AT + b.ph) * 12, y, b.r, 0, 7); c.fill();
      }
      c.globalAlpha = 1;
      for (const p of confetti) { c.fillStyle = p.c; c.fillRect(p.x, p.y, 8, 12); }
    }
    if (isHost) V = view();
    return {
      update(dt) {
        if (isHost) { if (S.ph === 'reveal') { S.rt -= dt; if (S.rt <= 0) next(); } V = view(); }
        for (const p of confetti) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 600 * dt; }
        confetti = confetti.filter(p => p.t < 2.5);
        build();
      },
      idle() { build(); },
      render,
      snap() { return view(); },
      apply(s) { if (s && typeof s.q === 'string') { if (V && s.qi !== V.qi) mine = -1; V = s; } },
      onAction, onFx: fxLocal,
      stop() { api.root.textContent = ''; },
    };
  },
});
})();
