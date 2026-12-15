/* Pair Games — central: sala, conexão, menu, placar e o laço dos jogos.
   Protocolo: quem cria a sala (host) manda o estado; quem entra (guest) manda entrada e ações.
   Tudo é estado absoluto + janelas de eventos numerados, então funciona tanto por WebRTC (PeerJS)
   quanto pela presença da sala do Claude. */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const COLS = ['#ff6b81', '#ffc94a', '#4fd1c5', '#6aa8ff', '#ff9f43', '#f78fb3'];
const FONT = 'Fredoka, system-ui, sans-serif';
const store = {
  get(k, d) { try { const v = localStorage.getItem('pg_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('pg_' + k, JSON.stringify(v)); } catch (e) {} }
};
function legacy(k) { try { const v = localStorage.getItem('fio_' + k); return v == null ? null : JSON.parse(v); } catch (e) { return null; } }
const U = {
  rnd: (a, b) => a + Math.random() * (b - a),
  clamp: (v, a, b) => v < a ? a : v > b ? b : v,
  dist: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
  F: (w, s) => w + ' ' + s + 'px ' + FONT,
  pick: a => a[Math.floor(Math.random() * a.length)],
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
  rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); },
  heart(c, x, y, s) {
    const t = s / 2; c.beginPath(); c.moveTo(x, y + t * 0.9);
    c.bezierCurveTo(x - t * 1.6, y - t * 0.2, x - t * 0.7, y - t * 1.4, x, y - t * 0.5);
    c.bezierCurveTo(x + t * 0.7, y - t * 1.4, x + t * 1.6, y - t * 0.2, x, y + t * 0.9); c.closePath();
  },
  oval(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); },
  outlined(c, txt, x, y, lw = 5) { c.lineWidth = lw; c.strokeStyle = 'rgba(8,14,30,.85)'; c.lineJoin = 'round'; c.strokeText(txt, x, y); c.fillText(txt, x, y); },
  norm: s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim(),
};
const cleanName = n => typeof n === 'string' ? n.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 14) : '';
const validColor = c => COLS.includes(c) ? c : COLS[1];
const touch = matchMedia('(pointer:coarse)').matches;
if (touch) document.body.classList.add('touch');
const prof = {
  name: cleanName(store.get('name', null) ?? legacy('name') ?? ''),
  col: validColor(store.get('col', null) ?? legacy('col') ?? COLS[0]),
};

/* ---------- áudio ---------- */
let AC = null, master = null, muted = !!(store.get('mute', null) ?? legacy('mute') ?? false), mNext = 0, mStep = 0;
const CH = [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]];
function audioInit() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = muted ? 0 : 0.6; master.connect(AC.destination);
    mNext = AC.currentTime + 0.2; setInterval(music, 150);
  } catch (e) { AC = null; }
}
function note(f, t, d, type, v, f2) {
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.03);
}
function tone(f, d = 0.12, type = 'sine', v = 0.2, f2 = null, delay = 0) { if (AC) note(f, AC.currentTime + delay, d, type, v, f2); }
function noise(d, v, hp = 2500) {
  if (!AC) return;
  const b = AC.createBuffer(1, Math.max(1, AC.sampleRate * d | 0), AC.sampleRate), a = b.getChannelData(0);
  for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length);
  const s = AC.createBufferSource(), g = AC.createGain(), f = AC.createBiquadFilter();
  f.type = 'highpass'; f.frequency.value = hp; g.gain.value = v;
  s.buffer = b; s.connect(f); f.connect(g); g.connect(master); s.start();
}
function music() {
  if (!AC || muted) return;
  if (mNext < AC.currentTime) mNext = AC.currentTime + 0.05;
  while (mNext < AC.currentTime + 0.6) {
    const ch = CH[Math.floor(mStep / 8) % 4], i = mStep % 8;
    note(ch[[0, 1, 2, 1, 0, 2, 1, 2][i]] * 2, mNext, 0.28, 'triangle', 0.022);
    if (i === 0) note(ch[0] / 2, mNext, 1.3, 'sine', 0.04);
    mNext += 0.3; mStep++;
  }
}
const SFX = {
  click() { tone(660, 0.06, 'triangle', 0.12, 880); },
  pop(n = 0) { tone(480 + Math.min(n, 15) * 55, 0.13, 'triangle', 0.18, 900 + Math.min(n, 15) * 70); },
  tick() { tone(900, 0.05, 'square', 0.05, 600); },
  hit() { tone(220, 0.3, 'sawtooth', 0.14, 70); },
  coin() { tone(880, 0.1, 'sine', 0.15, 1320); tone(1320, 0.14, 'sine', 0.1, 1760, 0.07); },
  ding() { tone(1046, 0.25, 'sine', 0.14); tone(1568, 0.3, 'sine', 0.08, null, 0.06); },
  buzz() { tone(150, 0.25, 'square', 0.07, 110); },
  whoosh() { noise(0.18, 0.18, 1200); },
  boom() { noise(0.35, 0.35, 200); tone(90, 0.4, 'sine', 0.25, 40); },
  splash() { noise(0.3, 0.2, 800); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.45, 'triangle', 0.13, null, i * 0.1)); },
  lose() { [523, 440, 349, 262].forEach((f, i) => tone(f, 0.4, 'triangle', 0.13, null, i * 0.18)); },
};
const ICON_ON = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff3f5" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="#fff3f5"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>';
const ICON_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff3f5" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="#fff3f5"/><path d="M17 9l5 6M22 9l-5 6"/></svg>';
function updMute() { $('#bMute').innerHTML = muted ? ICON_OFF : ICON_ON; $('#bMute').setAttribute('aria-label', muted ? 'Ligar som' : 'Desligar som'); }
function toggleMute() { muted = !muted; store.set('mute', muted); if (master) master.gain.value = muted ? 0 : 0.6; updMute(); }
let toastT = 0;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2300); }

/* mascote da marca: a Dupla. humor: '' (normal), 'feliz', 'triste', 'procura'. cores opcionais [esq, dir] */
const DUO_L = 'M159.3 80.42A74 74 0 1 0 132.66 192.89A66 66 0 0 1 159.3 80.42Z', DUO_R = 'M121 144a56 56 0 1 0 112 0a56 56 0 1 0 -112 0z';
function duoSVG(mood = '', cols = null) {
  const cl = cols ? cols[0] : '#5cc8ff', cr = cols ? cols[1] : '#ff6b81', N = '#061430';
  const eyesL = [[71, 116], [103, 116]], eyesR = [[167, 134], [195, 134]];
  const eye = (x, y, rx, ry, px) => mood === 'feliz'
    ? `<path d="M${x - rx} ${y + 3}q${rx} -${ry * 1.1} ${rx * 2} 0" fill="none" stroke="${N}" stroke-width="5" stroke-linecap="round"/>`
    : `<g class="ey"><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff"/><circle class="pu" cx="${x + px}" cy="${y + (mood === 'triste' ? 6 : 2)}" r="${rx * 0.55}" fill="${N}"/></g>`;
  const blush = mood === 'feliz' ? `<ellipse cx="60" cy="140" rx="8" ry="5" fill="#ff5a8a" opacity=".45"/><ellipse cx="205" cy="156" rx="7" ry="4.5" fill="#ff5a8a" opacity=".5"/>` : '';
  return `<svg class="duo ${mood}" viewBox="0 0 256 256" aria-hidden="true">
    <g class="bl"><path fill="${cl}" d="${DUO_L}"/>${eyesL.map(([x, y]) => eye(x, y, 11, 14, 6)).join('')}</g>
    <g class="br"><path fill="${cr}" d="${DUO_R}"/>${eyesR.map(([x, y]) => eye(x, y, 9, 12, -5)).join('')}</g>${blush}</svg>`;
}
/* ---------- estado da central ---------- */
let role = null, me = 0, code = '', joinT = 0, gotState = false, lastStateT = 0, lastInT = 0, AT = 0;
const players = [{ name: '', col: COLS[0] }, { name: '', col: COLS[1] }];
const hub = { v: 'menu', gid: null, gs: 0, res: null, score: {}, best: {}, paused: false, resume: 0, aw: false };
let game = null, gameGs = -1, gameDef = null;
let fxSeq = 0, fxWin = [], actSeq = 0, actWin = [], lastActSeq = 0, lastFxSeq = 0, syncActs = true, syncFx = true, guestHere = false;
let W = 1200, H = 700;
const keys = {};
const games = [];
const cv = $('#cv'), ctx = cv.getContext('2d'), groot = $('#groot');

function pushFx(gs, t, d) { fxWin.push([++fxSeq, gs, t, d]); if (fxWin.length > 16) fxWin.shift(); }
function pushAct(gs, t, d) { actWin.push([++actSeq, gs, t, d]); if (actWin.length > 16) actWin.shift(); }

function makeApi(gs, holder) {
  const api = {
    role, me, isHost: role !== 'guest', solo: role === 'solo', players, touch, U, sfx: SFX, tone, noise, toast, keys,
    root: groot, cv, ctx,
    get AT() { return AT; }, get W() { return W; }, get H() { return H; },
    setWorld(w, h) { W = w; H = h; resize(); },
    partner() { return role === 'solo' || Net.partner; },
    name(i) { return players[i].name || (i ? 'Player 2' : 'Player 1'); },
    toWorld(cx, cy) { return { x: (cx - ox) / sc, y: (cy - oy) / sc }; },
    act(t, d) {
      if (gameGs !== gs) return;
      if (role !== 'guest') { const i = holder.i; if (i && i.onAction) i.onAction(me, t, d); }
      else pushAct(gs, t, d);
    },
    fx(t, d) {
      if (role === 'guest' || gameGs !== gs) return;
      const i = holder.i; if (i && i.onFx) i.onFx(t, d);
      if (role === 'host') pushFx(gs, t, d);
    },
    end(res) { if (role !== 'guest' && gameGs === gs && hub.v === 'game') finish(res); },
  };
  return api;
}
function mountGame(gid, gs) {
  unmountGame();
  const def = games.find(g => g.id === gid); if (!def) return;
  gameDef = def; gameGs = gs; groot.innerHTML = ''; W = 1200; H = 700;
  document.body.classList.toggle('land', !!def.landscape);
  for (const k in keys) keys[k] = false;
  const holder = {};
  try { holder.i = def.create(makeApi(gs, holder)); game = holder.i; }
  catch (e) { console.error(e); game = null; }
  resize();
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}
function unmountGame() {
  if (game && game.stop) try { game.stop(); } catch (e) { console.error(e); }
  game = null; gameDef = null; groot.innerHTML = ''; W = 1200; H = 700;
}
function scoreKey() { return role === 'solo' ? 'placar_solo' : 'placar_' + U.norm(players[1].name || 'p2'); }
function loadScore() { const s = store.get(scoreKey(), null) || {}; hub.score = s.score || {}; hub.best = s.best || {}; }
function saveScore() { store.set(scoreKey(), { score: hub.score, best: hub.best }); }
function finish(res) {
  res = Object.assign({}, res);
  const id = hub.gid;
  if (res.winner === 0 || res.winner === 1) { const s = (hub.score[id] || [0, 0]).slice(); s[res.winner]++; hub.score[id] = s; }
  if (typeof res.record === 'number') { const b = hub.best[id] || 0; res.newRec = res.record > b && b > 0; if (res.record > b) hub.best[id] = res.record; }
  saveScore();
  hub.res = res; hub.v = 'result';
}
function startGame(gid) {
  if (role === 'guest') { pushAct(-1, '_pick', gid); return; }
  hub.gid = gid; hub.gs++; hub.v = 'game'; hub.res = null; hub.paused = false; hub.resume = 0;
  mountGame(gid, hub.gs);
}
function toMenu() {
  if (role === 'guest') { pushAct(-1, '_menu', 0); return; }
  unmountGame(); hub.v = 'menu'; hub.gid = null; hub.res = null; hub.paused = false;
}
function hubAction(t, d) {
  if (t === '_pick' && hub.v === 'menu' && games.some(g => g.id === d)) startGame(d);
  else if (t === '_again' && hub.v === 'result') startGame(hub.gid);
  else if (t === '_menu' && hub.v !== 'menu') toMenu();
}
function onGuestInput(i) {
  if (!i || typeof i !== 'object') return;
  lastInT = performance.now();
  const h = i.h || {};
  players[1].name = cleanName(h.n) || 'Player 2'; players[1].col = validColor(h.c);
  if (!guestHere) { guestHere = true; loadScore(); }
  if (game && i.gs === hub.gs && hub.v === 'game' && game.onInput && i.g != null) game.onInput(i.g);
  const a = Array.isArray(i.a) ? i.a : [];
  if (syncActs) { syncActs = false; lastActSeq = a.reduce((m, x) => Math.max(m, +(x && x[0]) || 0), 0); return; }
  for (const x of a) {
    if (!Array.isArray(x) || !(x[0] > lastActSeq)) continue;
    lastActSeq = x[0];
    const [, gs, t, d] = x; if (typeof t !== 'string') continue;
    if (t[0] === '_') hubAction(t, d);
    else if (game && gs === hub.gs && hub.v === 'game' && game.onAction) game.onAction(1, t, d);
  }
}
function onHostState(s) {
  if (!s || typeof s !== 'object') return;
  lastStateT = performance.now(); gotState = true;
  const h = s.h || {};
  if (Array.isArray(h.n)) { players[0].name = cleanName(h.n[0]) || 'Player 1'; players[0].col = validColor(h.n[1]); }
  players[1].name = prof.name || 'Player 2';
  players[1].col = players[0].col === prof.col ? COLS.find(c => c !== prof.col) : prof.col;
  hub.score = h.sc && typeof h.sc === 'object' ? h.sc : {}; hub.best = h.bs && typeof h.bs === 'object' ? h.bs : {};
  const v = ['menu', 'game', 'result'].includes(h.v) ? h.v : 'menu';
  if (v === 'menu') { if (game) unmountGame(); gameGs = -1; }
  else if (h.gs !== gameGs && games.some(g => g.id === h.gid)) mountGame(h.gid, h.gs);
  hub.v = v; hub.gid = h.gid; hub.gs = h.gs; hub.res = h.res || null; hub.paused = !!h.p; hub.resume = +h.rs || 0; hub.aw = !!h.aw;
  if (game && s.gs === gameGs && s.g != null && game.apply) { try { game.apply(s.g); } catch (e) { console.error(e); } }
  const e = Array.isArray(s.e) ? s.e : [];
  if (syncFx) { syncFx = false; lastFxSeq = e.reduce((m, x) => Math.max(m, +(x && x[0]) || 0), 0); return; }
  for (const x of e) {
    if (!Array.isArray(x) || !(x[0] > lastFxSeq)) continue;
    lastFxSeq = x[0];
    if (game && x[1] === gameGs && game.onFx) { try { game.onFx(x[2], x[3]); } catch (err) { console.error(err); } }
  }
}
function hostState() {
  let g = null;
  if (game && game.snap && hub.v !== 'menu') { try { g = game.snap(); } catch (e) { console.error(e); } }
  return {
    h: { v: hub.v, gid: hub.gid, gs: hub.gs, res: hub.res, sc: hub.score, bs: hub.best, p: hub.paused ? 1 : 0, rs: Math.round(hub.resume * 10) / 10, aw: document.hidden ? 1 : 0, n: [players[0].name, players[0].col] },
    gs: hub.gs, g, e: fxWin,
  };
}
function guestState() {
  let g = null;
  if (game && game.input && hub.v === 'game') { try { g = game.input(); } catch (e) { console.error(e); } }
  return { h: { n: prof.name, c: players[1].col }, gs: gameGs, g, a: actWin };
}

/* ---------- rede ---------- */
const Net = { mode: null, partner: false, ns: null, r: null, peer: null, conn: null, unsubs: [], retryT: 0 };
const PID = c => 'pedu-games-v1-' + c;
function genCode() { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 4; i++) s += A[Math.floor(Math.random() * A.length)]; return s; }
function setPartner(v) {
  if (Net.partner === v) return;
  Net.partner = v;
  if (v) { lastInT = lastStateT = performance.now(); if (role === 'host') syncActs = true; else syncFx = true; }
  if (role === 'host') {
    if (!v) { guestHere = false; if (hub.v === 'game') { hub.paused = true; hub.resume = 0; } }
    else if (hub.paused) hub.resume = 3;
  }
}
function netRecv(o) {
  if (!o || typeof o !== 'object') return;
  if (role === 'host' && o.i) onGuestInput(o.i);
  else if (role === 'guest' && o.s) onHostState(o.s);
}
function netSend(o) {
  if (Net.mode === 'room' && Net.r) {
    const k = o.s ? 'e' : 'a', b = o.s || o.i;
    if (JSON.stringify(o).length > 3800) { b[k] = b[k].slice(-6); if (JSON.stringify(o).length > 3800) b[k] = b[k].slice(-2); }
    Net.r.presence({ d: o }).catch(() => {});
  } else if (Net.conn && Net.conn.open) { try { Net.conn.send(o); } catch (e) {} }
}
async function getRoomNs() {
  if (Net.ns) return Net.ns;
  const ns = await Promise.race([window.claude.use('room'), new Promise(r => setTimeout(() => r(null), 25000))]);
  Net.ns = ns; return ns;
}
async function roomOpen(rl, c) {
  const ns = await getRoomNs();
  if (!ns) throw new Error('O modo online não está disponível nesta tela.');
  const r = await ns.join('pg-' + c.toLowerCase());
  Net.r = r; Net.mode = 'room';
  await r.presence({ role: rl === 'host' ? 'h' : 'g' });
  const want = rl === 'host' ? 'g' : 'h'; let lastD = null;
  Net.unsubs.push(r.onPeers(ch => {
    const o = ch.peers.find(p => !p.sameTab && p.presence && p.presence.role === want);
    setPartner(!!o);
    if (o && o.presence.d && o.presence.d !== lastD) { lastD = o.presence.d; netRecv(lastD); }
  }, () => setPartner(false)));
}
async function roomHasOtherHost() {
  await new Promise(r => setTimeout(r, 1500));
  return !!(Net.r && Net.r.peers().some(p => !p.sameTab && p.presence && p.presence.role === 'h'));
}
function loadPeer() {
  return new Promise((res, rej) => {
    if (window.Peer) return res();
    const s = document.createElement('script');
    s.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
    s.onload = () => res(); s.onerror = () => rej(new Error('Não consegui carregar a conexão. Confere sua internet.'));
    document.head.appendChild(s);
  });
}
function attachConn(cn) {
  if (Net.conn && Net.conn !== cn) { try { Net.conn.close(); } catch (e) {} }
  Net.conn = cn;
  cn.on('open', () => { if (Net.conn === cn) setPartner(true); });
  cn.on('data', d => { if (Net.conn === cn) netRecv(d); });
  cn.on('close', () => { if (Net.conn === cn) { Net.conn = null; setPartner(false); scheduleRetry(); } });
  cn.on('error', () => {});
}
function peerHost(c) {
  return new Promise((res, rej) => {
    const p = new Peer(PID(c), { debug: 0 }); let opened = false;
    Net.peer = p; Net.mode = 'peer';
    p.on('open', () => { opened = true; res(); });
    p.on('error', e => { if (!opened) { try { p.destroy(); } catch (x) {} rej(e); } });
    p.on('connection', cn => attachConn(cn));
    p.on('disconnected', () => { setTimeout(() => { if (Net.peer === p && !p.destroyed) try { p.reconnect(); } catch (e) {} }, 1500); });
  });
}
function peerGuest() {
  return new Promise((res, rej) => {
    const p = new Peer({ debug: 0 }); let opened = false;
    Net.peer = p; Net.mode = 'peer';
    p.on('open', () => { opened = true; connectTo(); res(); });
    p.on('error', e => {
      if (!opened) { try { p.destroy(); } catch (x) {} rej(e); return; }
      if (e.type === 'peer-unavailable') scheduleRetry();
    });
    p.on('disconnected', () => { setTimeout(() => { if (Net.peer === p && !p.destroyed) try { p.reconnect(); } catch (e) {} }, 1500); });
  });
}
function connectTo() { if (Net.peer && !Net.peer.destroyed && role === 'guest') attachConn(Net.peer.connect(PID(code), { serialization: 'json' })); }
function scheduleRetry() {
  if (role !== 'guest' || Net.mode !== 'peer') return;
  clearTimeout(Net.retryT);
  Net.retryT = setTimeout(() => { if (role === 'guest' && !Net.partner) connectTo(); }, 2500);
}
async function netOpen(rl) {
  const inArt = !!(window.claude && typeof window.claude.use === 'function');
  if (inArt) {
    for (let k = 0; k < 3; k++) {
      const c = rl === 'host' ? genCode() : code;
      await roomOpen(rl, c);
      if (rl === 'guest' || !(await roomHasOtherHost())) { code = c; return; }
      netClose();
    }
    throw new Error('Não consegui criar a sala. Tenta de novo.');
  }
  await loadPeer();
  if (rl === 'host') {
    for (let k = 0; k < 4; k++) {
      const c = genCode();
      try { await peerHost(c); code = c; return; }
      catch (e) { if (!(e && e.type === 'unavailable-id') || k === 3) throw e; }
    }
  } else await peerGuest();
}
function netClose() {
  for (const u of Net.unsubs) try { u(); } catch (e) {}
  Net.unsubs = [];
  if (Net.r) { Net.r.leave().catch(() => {}); Net.r = null; }
  if (Net.conn) { const c = Net.conn; Net.conn = null; try { c.close(); } catch (e) {} }
  if (Net.peer) { const p = Net.peer; Net.peer = null; try { p.destroy(); } catch (e) {} }
  clearTimeout(Net.retryT);
  Net.partner = false; Net.mode = null;
}
function errMsg(e) {
  if (e instanceof Error && !e.type) return e.message;
  if (e && e.type === 'browser-incompatible') return 'Esse navegador não aguenta o modo online. Tenta o Chrome.';
  return 'Não consegui conectar. Confere sua internet e tenta de novo.';
}
setInterval(() => {
  if (role === 'host' && hub.v === 'game' && !hub.paused && document.hidden) { hub.paused = true; hub.resume = 3; }
  checkUI();
  if (!role || role === 'solo' || !Net.partner) return;
  netSend(role === 'host' ? { s: hostState() } : { i: guestState() });
}, 50);

/* ---------- telas ---------- */
function show(id) { for (const s of document.querySelectorAll('.scr')) s.classList.toggle('on', s.id === id); }
function showDC(t, m, btn) { $('#dcDuo').innerHTML = duoSVG(t.startsWith('Entrando') || t.startsWith('Conexão') ? 'procura' : ''); $('#dcT').textContent = t; $('#dcM').textContent = m; $('#bDc').textContent = btn || 'Sair da sala'; show('dc'); }
function homeMsg(m) { $('#homeMsg').textContent = m; }
let uiKey = '', resGs = -1;
function checkUI() {
  const k = [role, hub.v, hub.gs, Net.partner, hub.paused && hub.resume <= 0, hub.aw, gotState].join('|');
  if (k !== uiKey) { uiKey = k; syncUI(); }
}
function syncUI() {
  const inGame = !!role && (hub.v === 'game' || hub.v === 'result') && !!game;
  document.body.classList.toggle('ingame', inGame);
  $('#bExit').hidden = !inGame;
  if (!role) { show('home'); return; }
  if (role === 'guest' && !gotState) { showDC('Entrando na sala ' + code, 'Procurando a sala…', 'Cancelar'); return; }
  if (role === 'guest' && !Net.partner) { showDC('Conexão perdida', 'Tentando reconectar com ' + api0name() + '…'); return; }
  if (hub.v === 'menu') { show('menu'); renderMenu(); return; }
  if (hub.v === 'result') { fillResult(); show('result'); return; }
  if (role === 'host' && hub.paused && !Net.partner) { showDC(players[1].name + ' caiu da conexão', 'Esperando voltar. O jogo continua de onde parou.', 'Voltar pra central'); return; }
  if (role === 'guest' && hub.paused && hub.aw) { showDC('Pausado', api0name() + ' saiu da tela do jogo. Assim que voltar, a partida continua.', 'Voltar pra central'); return; }
  show(null);
}
const api0name = () => players[0].name || 'o player 1';
function fillResult() {
  const r = hub.res || {}, def = games.find(g => g.id === hub.gid) || {};
  let title = r.title || 'Fim de jogo';
  if (r.winner === -1) title = 'Empate!';
  else if (r.winner === 0 || r.winner === 1) title = role === 'solo' ? (r.winner === 0 ? 'Você venceu!' : 'O bot venceu') : r.winner === me ? 'Você venceu!' : players[r.winner].name + ' venceu!';
  $('#rsT').textContent = title;
  const mood = def.coop || r.winner === -1 || r.winner === me || (role === 'solo' && r.winner === 0) ? 'feliz' : 'triste';
  $('#rsDuo').innerHTML = duoSVG(mood, [players[0].col, players[1].col]);
  $('#rsSub').textContent = r.sub || '';
  $('#rsBig').textContent = r.big != null ? String(r.big) : '';
  $('#rsUnit').textContent = r.unit || '';
  let line = '';
  if (def.coop) { const b = hub.best[hub.gid]; line = r.newRec ? 'Novo recorde!' : b ? 'Recorde: ' + b : ''; }
  else if (role !== 'solo') { const s = hub.score[hub.gid] || [0, 0]; line = 'Placar geral: ' + players[0].name + ' ' + s[0] + ' × ' + s[1] + ' ' + players[1].name; }
  $('#rsLine').textContent = line;
  $('#rsWait').textContent = '';
  if (resGs !== hub.gs) {
    resGs = hub.gs;
    if (def.coop || r.winner === -1 || r.winner === me) SFX.win(); else SFX.lose();
  }
}
function renderMenu() {
  const rb = $('#roomBox');
  if (role === 'solo') { $('#roomCode').textContent = ''; $('#roomLbl').textContent = 'Modo solo'; $('#bCopy').hidden = true; setSt(false, 'Jogos com bot liberados'); }
  else {
    $('#roomLbl').textContent = 'Sala'; $('#roomCode').textContent = code || '····'; $('#bCopy').hidden = role !== 'host';
    if (role === 'host') setSt(Net.partner && guestHere, Net.partner && guestHere ? players[1].name + ' está na sala' : 'Esperando o player 2 entrar…');
    else setSt(true, 'Jogando com ' + players[0].name);
  }
  rb.hidden = false;
  const two = role === 'solo' ? false : Net.partner && (role === 'guest' || guestHere);
  for (const b of document.querySelectorAll('.gc')) {
    const def = games.find(g => g.id === b.dataset.g);
    const ok = role === 'solo' ? !!def.solo : two;
    b.setAttribute('aria-disabled', String(!ok));
    b.querySelector('.lock').hidden = ok;
    b.querySelector('.lock').textContent = role === 'solo' ? 'Precisa de 2' : 'Esperando o player 2';
    const s = hub.score[def.id], best = hub.best[def.id];
    b.querySelector('.gs').textContent = def.coop ? (best ? 'Recorde: ' + best : '') : role !== 'solo' && s ? players[0].name + ' ' + s[0] + ' × ' + s[1] + ' ' + players[1].name : role === 'solo' && s ? 'Você ' + s[0] + ' × ' + s[1] + ' bot' : '';
  }
}
function setSt(on, txt) { const s = $('#roomSt'); s.classList.toggle('on', on); s.querySelector('span').textContent = txt; }
const CATS = [['destaque', 'Destaque'], ['acao', 'Ação'], ['esporte', 'Esporte'], ['tabuleiro', 'Tabuleiro e estratégia'], ['festa', 'Festa']];
function buildCards() {
  const box = $('#cards'); box.textContent = '';
  for (const [cid, cname] of CATS) {
    const list = games.filter(g => (g.cat || 'acao') === cid); if (!list.length) continue;
    const h = document.createElement('h2'); h.className = 'cat'; h.textContent = cname;
    const grid = document.createElement('div'); grid.className = 'grid';
    box.append(h, grid);
    for (const g of list) {
      const b = document.createElement('button');
      b.className = 'gc' + (cid === 'destaque' ? ' big' : ''); b.dataset.g = g.id; b.style.setProperty('--c', g.color);
      b.innerHTML = g.icon + '<span class="gt"></span><span class="gtag"></span><span class="gd"></span><span class="gs"></span><span class="lock" hidden></span>' + (g.isNew ? '<span class="new">Novo</span>' : '');
      b.querySelector('.gt').textContent = g.name; b.querySelector('.gtag').textContent = g.tag; b.querySelector('.gd').textContent = g.desc;
      b.onclick = () => {
        audioInit();
        if (b.getAttribute('aria-disabled') === 'true') { toast(role === 'solo' ? 'Esse precisa de 2 jogadores. Crie uma sala!' : 'Espera o player 2 entrar na sala'); return; }
        SFX.click();
        if (role === 'guest') toast('Abrindo ' + g.name + '…');
        startGame(g.id);
      };
      grid.append(b);
    }
  }
}
function resetHub() {
  hub.v = 'menu'; hub.gid = null; hub.gs = 0; hub.res = null; hub.score = {}; hub.best = {}; hub.paused = false; hub.resume = 0; hub.aw = false;
  gameGs = -1; fxWin = []; actWin = []; syncActs = true; syncFx = true; guestHere = false; gotState = false;
}
function leave() {
  netClose(); unmountGame(); role = null; code = ''; resetHub(); uiKey = ''; checkUI();
}
function needName() {
  prof.name = cleanName($('#nm').value);
  if (!prof.name) { homeMsg('Coloca seu nome primeiro.'); $('#nm').focus(); return true; }
  store.set('name', prof.name); homeMsg(''); return false;
}
async function goHost() {
  if (needName()) return;
  role = 'host'; me = 0; code = ''; resetHub();
  players[0].name = prof.name; players[0].col = prof.col; players[1].name = 'Player 2'; players[1].col = COLS.find(c => c !== prof.col);
  uiKey = ''; checkUI(); $('#bCreate').disabled = true;
  try { await netOpen('host'); } catch (e) { const m = errMsg(e); leave(); homeMsg(m); }
  $('#bCreate').disabled = false; uiKey = '';
}
async function goJoin() {
  if (needName()) return;
  const c = $('#code').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (c.length !== 4) { homeMsg('O código tem 4 letras ou números.'); $('#code').focus(); return; }
  role = 'guest'; me = 1; code = c; resetHub();
  players[1].name = prof.name; players[1].col = prof.col;
  joinT = Date.now(); uiKey = ''; checkUI(); $('#bJoin').disabled = true;
  try { await netOpen('guest'); } catch (e) { const m = errMsg(e); leave(); homeMsg(m); }
  $('#bJoin').disabled = false;
}
function goSolo() {
  prof.name = cleanName($('#nm').value); if (prof.name) store.set('name', prof.name);
  role = 'solo'; me = 0; resetHub();
  players[0].name = prof.name || 'Você'; players[0].col = prof.col; players[1].name = 'Bot'; players[1].col = COLS.find(c => c !== prof.col);
  loadScore(); uiKey = ''; checkUI();
}

/* ---------- desenho ---------- */
let dpr = 1, sc = 1, ox = 0, oy = 0;
function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  const vw = innerWidth, vh = innerHeight;
  cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
  cv.style.width = vw + 'px'; cv.style.height = vh + 'px';
  sc = Math.min(vw / W, vh / H); ox = (vw - W * sc) / 2; oy = (vh - H * sc) / 2;
}
addEventListener('resize', resize);
const PAT = new Image(); PAT.src = 'img/padrao.svg';
const STARS = Array.from({ length: 140 }, () => ({ x: Math.random(), y: Math.random(), s: Math.random() < 0.15 ? 3 : 2, sp: U.rnd(0.5, 2), ph: U.rnd(0, 6) }));
function drawAmbient() {
  const c = ctx, vw = innerWidth, vh = innerHeight;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const g = c.createRadialGradient(vw * 0.5, -vh * 0.2, 0, vw * 0.5, -vh * 0.2, Math.max(vw, vh) * 1.1); g.addColorStop(0, '#12408a'); g.addColorStop(0.55, '#0a2150'); g.addColorStop(1, '#061430'); c.fillStyle = g; c.fillRect(0, 0, vw, vh);
  if (PAT.complete && PAT.naturalWidth) { if (!PAT.p) PAT.p = c.createPattern(PAT, 'repeat'); c.globalAlpha = 0.09; c.fillStyle = PAT.p; c.fillRect(0, 0, vw, vh); c.globalAlpha = 1; }
  for (const s of STARS) { c.globalAlpha = 0.25 + 0.6 * Math.abs(Math.sin(AT * s.sp + s.ph)); c.fillStyle = '#dbeaff'; c.fillRect(s.x * vw, s.y * vh, s.s, s.s); }
  c.globalAlpha = 1;
}
function render() {
  const c = ctx;
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#061430'; c.fillRect(0, 0, cv.width, cv.height);
  if (!game) { drawAmbient(); return; }
  const s = dpr * sc;
  c.setTransform(s, 0, 0, s, dpr * ox, dpr * oy);
  c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip();
  try { game.render(c); } catch (e) { console.error(e); }
  c.restore();
  c.setTransform(s, 0, 0, s, dpr * ox, dpr * oy);
  if (hub.paused && hub.resume > 0 && hub.v === 'game') {
    c.globalAlpha = 1; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = U.F(700, 48); c.fillStyle = '#fff';
    U.outlined(c, 'Voltando em ' + Math.ceil(hub.resume) + '…', W / 2, H / 2);
  }
}

/* ---------- entradas ---------- */
addEventListener('pointerdown', audioInit, { capture: true });
addEventListener('keydown', e => {
  const tag = e.target && e.target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  const k = e.key.toLowerCase(); keys[k] = true;
  if (k === 'm') { toggleMute(); return; }
  if (game && hub.v === 'game' && !hub.paused) {
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    if (game.onKey) try { game.onKey(k, true, e); } catch (err) { console.error(err); }
  }
});
addEventListener('keyup', e => { const k = e.key.toLowerCase(); keys[k] = false; if (game && game.onKey) try { game.onKey(k, false, e); } catch (err) {} });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) {
  cv.addEventListener(t, e => {
    if (!game || !game.onPointer || hub.v !== 'game') return;
    if (t === 'pointerdown') { try { cv.setPointerCapture(e.pointerId); } catch (x) {} }
    const w = { x: (e.clientX - ox) / sc, y: (e.clientY - oy) / sc, cx: e.clientX, cy: e.clientY, id: e.pointerId, pt: e.pointerType, buttons: e.buttons };
    try { game.onPointer(t.slice(7), w, e); } catch (err) { console.error(err); }
  });
}

/* ---------- laço ---------- */
let lastT = performance.now(), menuAcc = 0;
function tick(t) {
  let dt = (t - lastT) / 1000; lastT = t; dt = U.clamp(dt, 0, 0.05);
  AT += dt;
  if (role === 'host' && hub.paused && hub.resume > 0 && Net.partner && !document.hidden) {
    hub.resume -= dt; if (hub.resume <= 0) { hub.paused = false; hub.resume = 0; }
  }
  if (game) {
    const run = hub.v === 'game' && !hub.paused;
    try { if (run) game.update(dt); else if (game.idle) game.idle(dt); } catch (e) { console.error(e); }
  }
  if (Net.mode === 'peer' && Net.partner && Net.conn) {
    const now = performance.now(), seen = role === 'host' ? lastInT : lastStateT;
    if (seen && now - seen > 15000) { const cn = Net.conn; try { cn.close(); } catch (e) {} if (Net.conn === cn) { Net.conn = null; setPartner(false); scheduleRetry(); } }
  }
  menuAcc += dt;
  if (menuAcc > 0.5) {
    menuAcc = 0;
    if (role && hub.v === 'menu') renderMenu();
    if (role === 'guest' && !gotState && Date.now() - joinT > 12000) $('#dcM').textContent = 'Ainda não achei a sala ' + code + '. Confere o código e se a sala foi criada.';
  }
  checkUI(); render();
}
let rafT = performance.now();
function frame(t) { rafT = performance.now(); tick(t); requestAnimationFrame(frame); }
/* rede de segurança: se o navegador parar de entregar quadros com a página visível
   (algumas telas embutidas e celulares fazem isso), o jogo segue num temporizador */
setInterval(() => { const n = performance.now(); if (!document.hidden && n - rafT > 250) tick(n); }, 33);

/* ---------- inicialização ---------- */
function boot() {
  buildCards();
  const sw = $('#sw');
  COLS.forEach(c => {
    const b = document.createElement('button'); b.style.background = c; b.setAttribute('aria-label', 'Cor ' + c);
    b.setAttribute('aria-pressed', String(c === prof.col));
    b.onclick = () => { prof.col = c; store.set('col', c); for (const x of sw.children) x.setAttribute('aria-pressed', String(x === b)); $('#avatar').style.setProperty('--av', c); };
    sw.append(b);
  });
  for (const el of document.querySelectorAll('[data-duo]')) el.innerHTML = duoSVG();
  $('#nm').value = prof.name;
  $('#avatar').style.setProperty('--av', prof.col);
  $('#nGames').textContent = games.length;
  const hg = $('#homeGames'); hg.style.setProperty('--cols', Math.ceil(games.length / 2));
  games.forEach((g, i) => {
    const t = document.createElement('div'); t.className = 'ti'; t.dataset.n = g.name; t.title = g.name;
    t.style.setProperty('--c', g.color); t.style.setProperty('--d', (-i * 0.37).toFixed(2) + 's'); t.style.setProperty('--r', ((i % 3) - 1) * 2 + 'deg');
    t.innerHTML = g.icon; hg.append(t);
  });
  if (/^#[A-Za-z0-9]{4}$/.test(location.hash)) $('#code').value = location.hash.slice(1).toUpperCase();
  $('#nm').addEventListener('keydown', e => { if (e.key === 'Enter') goHost(); });
  $('#code').addEventListener('keydown', e => { if (e.key === 'Enter') goJoin(); });
  $('#bCreate').onclick = goHost;
  $('#bJoin').onclick = goJoin;
  $('#bSolo').onclick = goSolo;
  $('#bLeave').onclick = leave;
  $('#bDc').onclick = () => { if (role && gotState && hub.v !== 'menu' && (role === 'host' || Net.partner)) { toMenu(); uiKey = ''; } else leave(); };
  $('#bAgain').onclick = () => { if (role === 'guest') { pushAct(-1, '_again', 0); $('#rsWait').textContent = 'Começando…'; } else startGame(hub.gid); };
  $('#bMenu').onclick = () => { toMenu(); uiKey = ''; };
  $('#bCopy').onclick = () => {
    let txt = 'Bora jogar no Pair Games? Entra na sala com o código ' + code;
    if (/^https?:$/.test(location.protocol) && !window.claude) txt += ': ' + location.origin + location.pathname + '#' + code;
    try { navigator.clipboard.writeText(txt).then(() => toast('Convite copiado!'), () => toast('Código: ' + code)); } catch (e) { toast('Código: ' + code); }
  };
  let quitT = 0;
  $('#bExit').onclick = () => {
    if (Date.now() - quitT < 2500) { quitT = 0; toMenu(); uiKey = ''; }
    else { quitT = Date.now(); toast('Toque de novo pra voltar à central'); }
  };
  $('#bMute').onclick = toggleMute;
  updMute(); resize();
  requestAnimationFrame(frame);
}
function FX() {
  let parts = [], texts = [], banner = null, shake = 0;
  return {
    burst(x, y, col, n = 10, o = {}) {
      for (let i = 0; i < n; i++) {
        const a = o.a != null ? o.a + U.rnd(-(o.spread || 3.2), o.spread || 3.2) / 2 : U.rnd(0, Math.PI * 2), sp = U.rnd(o.min || 60, o.max || 260);
        parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, l: U.rnd(o.lmin || 0.4, o.lmax || 1), c: Array.isArray(col) ? U.pick(col) : col, s: U.rnd(o.smin || 3, o.smax || 7), g: o.g || 0, dr: o.drag || 0.92, sh: o.shape || 'c' });
      }
      if (parts.length > 700) parts.splice(0, parts.length - 700);
    },
    text(x, y, txt, col = '#fff', size = 22) { texts.push({ x, y, txt, col, size, t: 0, l: 1.1 }); },
    banner(t, s = '', l = 2) { banner = { t, s, a: 0, l }; },
    shake(v) { shake = Math.max(shake, v); },
    update(dt) {
      for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= p.dr; p.vy = p.vy * p.dr + p.g * dt; }
      parts = parts.filter(p => p.t < p.l);
      for (const t of texts) { t.t += dt; t.y -= 40 * dt; }
      texts = texts.filter(t => t.t < t.l);
      if (banner) { banner.a += dt; if (banner.a > banner.l) banner = null; }
      shake = Math.max(0, shake - dt * 40);
    },
    shakeIt(c) { if (shake) c.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); },
    draw(c) {
      for (const p of parts) {
        c.globalAlpha = Math.max(0, 1 - p.t / p.l); c.fillStyle = p.c;
        if (p.sh === 's') c.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); else { c.beginPath(); c.arc(p.x, p.y, p.s / 2, 0, 7); c.fill(); }
      }
      c.globalAlpha = 1; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
      for (const t of texts) { c.globalAlpha = Math.max(0, 1 - t.t / t.l); c.font = U.F(700, t.size); c.fillStyle = t.col; U.outlined(c, t.txt, t.x, t.y); }
      c.globalAlpha = 1;
    },
    drawBanner(c, w, h, y) {
      if (!banner) return; y = y == null ? h * 0.42 : y;
      const a = Math.max(0, Math.min(1, banner.a * 5, (banner.l - banner.a) * 3));
      c.globalAlpha = a; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = U.F(700, 66); c.fillStyle = '#fff'; U.outlined(c, banner.t, w / 2, y, 8);
      if (banner.s) { c.font = U.F(600, 26); c.fillStyle = '#ffc94a'; U.outlined(c, banner.s, w / 2, y + 44, 6); }
      c.globalAlpha = 1;
    },
  };
}
/* botões de toque que ficam "segurados" (só aparecem em celular/tablet) */
function pad(defs) {
  const hold = {}, box = document.createElement('div'); box.className = 'pad';
  for (const d of defs) {
    const b = document.createElement('button'); b.textContent = d.label; b.setAttribute('aria-label', d.aria || d.label);
    Object.assign(b.style, d.style || {});
    if (d.big) { b.style.width = b.style.height = '104px'; }
    const on = e => { e.preventDefault(); hold[d.id] = true; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (x) {} if (d.tap) d.tap(); };
    const off = () => { hold[d.id] = false; b.classList.remove('on'); };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off);
    box.append(b);
  }
  groot.append(box);
  return hold;
}
window.PG = { U, COLS, FX, pad, register(g) { games.push(g); }, boot };
})();
