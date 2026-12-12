/* Tanquinhos — duelo de tanques numa arena com caixotes. Tiro ricocheteia. Melhor de 5 rodadas. */
(() => {
'use strict';
const { rnd, clamp, F, rr, oval, outlined } = PG.U;
const CS = 40, GC = 30, GR = 17, Y0 = 10, W = 1200, H = Y0 * 2 + GR * CS, WIN = 3, TR = 17, HP = 3;
const HALF = [
  '...............',
  '.##....c....#..',
  '.#.....c.......',
  '.......c..##...',
  '..cc...........',
  '.......##...c..',
  '.##.......c....',
  '.........#c....',
  '...c.....#.....',
  '.........#c....',
  '.##.......c....',
  '.......##...c..',
  '..cc...........',
  '.......c..##...',
  '.#.....c.......',
  '.##....c....#..',
  '...............',
];
const MAP = HALF.map(r => r + [...r].reverse().join(''));
const CRATES = []; MAP.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === 'c') CRATES.push(y * GC + x); }));
const PU_NAMES = ['Tiro triplo!', 'Escudo!', 'Turbo!', '+1 vida'];
const PU_COL = ['#ff9f43', '#5cc8ff', '#ffc94a', '#ff6b81'];
let floorCanvas = null;
function buildFloor() {
  if (floorCanvas) return floorCanvas;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  c.fillStyle = '#cdb88d'; c.fillRect(0, 0, W, H);
  for (let y = 0; y < GR; y++) for (let x = 0; x < GC; x++) { c.fillStyle = (x + y) % 2 ? 'rgba(0,0,0,.035)' : 'rgba(255,255,255,.04)'; c.fillRect(x * CS, Y0 + y * CS, CS, CS); }
  for (let k = 0; k < 900; k++) { c.fillStyle = Math.random() < 0.5 ? 'rgba(120,90,50,.12)' : 'rgba(255,255,255,.12)'; c.fillRect(rnd(0, W), rnd(0, H), rnd(1, 3), rnd(1, 3)); }
  c.strokeStyle = 'rgba(110,85,50,.25)'; c.lineWidth = 1.5;
  for (let k = 0; k < 26; k++) { let x = rnd(0, W), y = rnd(0, H); c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 4; j++) { x += rnd(-22, 22); y += rnd(-22, 22); c.lineTo(x, y); } c.stroke(); }
  floorCanvas = cv; return cv;
}

PG.register({
  id: 'tanques', cat: 'acao', isNew: true, name: 'Tanquinhos', tag: 'Duelo · tiro', color: '#c9a66b', solo: true, landscape: true,
  desc: 'Duelo de tanques com tiro que ricocheteia, caixotes que explodem e poderes. Melhor de 5.',
  icon: '<svg viewBox="0 0 64 64"><rect x="10" y="30" width="40" height="18" rx="6" fill="#fff" stroke="#1b0a16" stroke-width="3"/><rect x="8" y="46" width="44" height="8" rx="4" fill="#1b0a16"/><circle cx="30" cy="30" r="9" fill="#fff" stroke="#1b0a16" stroke-width="3"/><path d="M36 26l18-10" stroke="#1b0a16" stroke-width="6" stroke-linecap="round"/><circle cx="57" cy="14" r="3" fill="#ff5a4e"/></svg>',
  create(api) {
    api.setWorld(W, H);
    const me = api.me, isHost = api.isHost, solo = api.solo, P = api.players, fx = PG.FX();
    const floor = buildFloor();
    const decal = document.createElement('canvas'); decal.width = W; decal.height = H; const dc = decal.getContext('2d');
    const spawn = i => ({ x: i ? W - 60 : 60, y: Y0 + 8.5 * CS, ba: i ? Math.PI : 0, ta: i ? Math.PI : 0, tread: 0 });
    const S = { ph: 'count', t: 2.5, rd: 1, w: [0, 0], hp: [HP, HP], sh: [0, 0], fast: [0, 0], tri: [0, 0], crate: CRATES.map(() => 2), b: [], pu: null, puT: 6, bid: 1 };
    const tk = [spawn(0), spawn(1)];
    tk.forEach(t => { t.tx = t.x; t.ty = t.y; t.tba = t.ba; t.tta = t.ta; });
    let cool = 0, mouse = null, joy = null, botCool = 0, lastRd = 1, firePress = false, flashes = [];
    const hold = PG.pad([{ id: 'f', label: 'Fogo', big: true, style: { right: '16px', bottom: '74px', background: 'rgba(255,90,78,.45)' }, tap: () => { firePress = true; } }]);

    const tile = (x, y) => {
      const cx = Math.floor(x / CS), cy = Math.floor((y - Y0) / CS);
      if (cx < 0 || cy < 0 || cx >= GC || cy >= GR) return 3;
      const ch = MAP[cy][cx];
      if (ch === '#') return 2;
      if (ch === 'c') { const k = CRATES.indexOf(cy * GC + cx); return S.crate[k] > 0 ? 1 : 0; }
      return 0;
    };
    const blockedCircle = (x, y, r) => { for (const [ox, oy] of [[-r, -r], [r, -r], [-r, r], [r, r], [0, -r], [0, r], [-r, 0], [r, 0]]) if (tile(x + ox, y + oy)) return true; return false; };
    function moveTank(t, dx, dy, dt, other) {
      const sp = 165 * (S.fast[tk.indexOf(t)] > 0 ? 1.5 : 1), m = Math.hypot(dx, dy);
      if (m < 0.1) return;
      dx /= Math.max(1, m); dy /= Math.max(1, m);
      const want = Math.atan2(dy, dx), diff = ((want - t.ba + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      t.ba += clamp(diff, -8 * dt, 8 * dt);
      const step = sp * dt * Math.min(1, m) * (Math.abs(diff) > 1.4 ? 0.35 : 1);
      const nx = t.x + dx * step, ny = t.y + dy * step;
      if (!blockedCircle(nx, t.y, TR)) t.x = nx;
      if (!blockedCircle(t.x, ny, TR)) t.y = ny;
      if (other) { const ddx = t.x - other.x, ddy = t.y - other.y, d = Math.hypot(ddx, ddy); if (d < TR * 2 && d > 0) { const px = t.x + ddx / d * (TR * 2 - d), py = t.y + ddy / d * (TR * 2 - d); if (!blockedCircle(px, py, TR)) { t.x = px; t.y = py; } } }
      t.tread += step;
    }
    function fireFrom(p, x, y, a) {
      if (S.ph !== 'play') return;
      const own = S.b.filter(b => b.p === p).length; if (own >= 5) return;
      const angs = S.tri[p] > 0 ? [a - 0.18, a, a + 0.18] : [a];
      if (S.tri[p] > 0) S.tri[p]--;
      for (const an of angs) S.b.push({ id: S.bid++, p, x: x + Math.cos(an) * 28, y: y + Math.sin(an) * 28, vx: Math.cos(an) * 470, vy: Math.sin(an) * 470, bo: 0, l: 3 });
      api.fx('fire', [p, Math.round(x + Math.cos(a) * 30), Math.round(y + Math.sin(a) * 30), Math.round(a * 100) / 100]);
    }
    function myControls(dt) {
      const k = api.keys, t = tk[me]; let dx = 0, dy = 0;
      if (k.a || k.arrowleft) dx--; if (k.d || k.arrowright) dx++; if (k.w || k.arrowup) dy--; if (k.s || k.arrowdown) dy++;
      if (joy) { dx = joy.x; dy = joy.y; }
      moveTank(t, dx, dy, dt, tk[1 - me]);
      if (mouse && !api.touch) t.ta = Math.atan2(mouse.y - t.y, mouse.x - t.x);
      else { const o = tk[1 - me]; t.ta = Math.atan2(o.y - t.y, o.x - t.x); }
      cool -= dt;
      const want = firePress || k[' '] || (mouse && mouse.down) || hold.f;
      firePress = false;
      if (want && cool <= 0 && S.ph === 'play') {
        cool = S.fast[me] > 0 ? 0.22 : 0.38;
        const a = Math.round(t.ta * 100) / 100;
        if (isHost) fireFrom(me, t.x, t.y, a); else api.act('fire', [Math.round(t.x), Math.round(t.y), a]);
        flashes.push({ x: t.x + Math.cos(t.ta) * 30, y: t.y + Math.sin(t.ta) * 30, t: 0 });
      }
    }
    function los(a, b) { const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 15); for (let i = 1; i < n; i++) if (tile(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return false; return true; }
    function bot(dt) {
      const t = tk[1], o = tk[0], d = Math.hypot(o.x - t.x, o.y - t.y), see = los(t, o);
      let want = Math.atan2(o.y - t.y, o.x - t.x);
      if (see && d < 260) want += Math.PI * 0.6;
      if (S.pu && Math.hypot(S.pu[0] - t.x, S.pu[1] - t.y) < 300) want = Math.atan2(S.pu[1] - t.y, S.pu[0] - t.x);
      let best = t.bdir || 0, bs = -9;
      for (let k = 0; k < 16; k++) {
        const a = k * Math.PI / 8, nx = t.x + Math.cos(a) * 34, ny = t.y + Math.sin(a) * 34; if (blockedCircle(nx, ny, TR)) continue;
        const s = Math.cos(a - want) + (t.bdir != null && Math.abs(((a - t.bdir + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.3 ? 0.45 : 0);
        if (s > bs) { bs = s; best = a; }
      }
      t.bdir = best;
      const ox = t.x, oy = t.y;
      moveTank(t, Math.cos(best), Math.sin(best), dt, o);
      t.stuck = Math.hypot(t.x - ox, t.y - oy) < 0.5 ? (t.stuck || 0) + dt : 0;
      if (t.stuck > 0.6) { t.bdir = best + Math.PI / 2 * (Math.random() < 0.5 ? 1 : -1); t.stuck = 0; }
      t.ta = see ? Math.atan2(o.y - t.y, o.x - t.x) + rnd(-0.06, 0.06) : t.bdir;
      botCool -= dt;
      if (botCool <= 0 && S.ph === 'play') {
        if (see) { botCool = rnd(0.5, 0.9); fireFrom(1, t.x, t.y, t.ta); }
        else if (Math.random() < 0.02) { botCool = 1.2; fireFrom(1, t.x, t.y, Math.atan2(o.y - t.y, o.x - t.x)); }
      }
    }
    function bulletStep(b, dt) {
      let nx = b.x + b.vx * dt, ny = b.y + b.vy * dt;
      const hit = tile(nx, ny);
      if (hit) {
        if (hit === 1) {
          const cx = Math.floor(nx / CS), cy = Math.floor((ny - Y0) / CS), k = CRATES.indexOf(cy * GC + cx);
          S.crate[k]--; api.fx('crate', [cx * CS + CS / 2, Y0 + cy * CS + CS / 2, S.crate[k] <= 0 ? 1 : 0]);
          b.l = 0; return;
        }
        if (b.bo >= 2) { b.l = 0; api.fx('poof', [Math.round(b.x), Math.round(b.y)]); return; }
        b.bo++;
        if (tile(nx, b.y)) b.vx = -b.vx; if (tile(b.x, ny)) b.vy = -b.vy;
        if (!tile(nx, b.y) && !tile(b.x, ny)) { b.vx = -b.vx; b.vy = -b.vy; }
        api.fx('ric', 0); return;
      }
      b.x = nx; b.y = ny;
      for (let i = 0; i < 2; i++) {
        if (i === b.p && b.bo === 0) continue;
        const t = tk[i]; if (Math.hypot(t.x - b.x, t.y - b.y) > TR + 5) continue;
        b.l = 0;
        if (S.sh[i] > 0) { S.sh[i] = 0; api.fx('shield', [i, Math.round(b.x), Math.round(b.y)]); return; }
        S.hp[i]--; api.fx('hit', [i, Math.round(b.x), Math.round(b.y)]);
        if (S.hp[i] <= 0) roundOver(1 - i);
        return;
      }
    }
    function roundOver(win) {
      S.w[win]++; S.ph = 'round'; S.t = 2.6; S.b = [];
      api.fx('boom', [1 - win, Math.round(tk[1 - win].x), Math.round(tk[1 - win].y), win, S.w[0], S.w[1]]);
      if (S.w[win] >= WIN) { S.ph = 'over'; api.end({ winner: win, sub: 'Rodadas vencidas', big: S.w[0] + ' × ' + S.w[1] }); }
    }
    function newRound() {
      S.rd++; S.hp = [HP, HP]; S.sh = [0, 0]; S.fast = [0, 0]; S.tri = [0, 0]; S.crate = CRATES.map(() => 2); S.b = []; S.pu = null; S.puT = 6;
      S.ph = 'count'; S.t = 2.2; resetMine();
      if (solo) Object.assign(tk[1], spawn(1));
      api.fx('nr', S.rd);
    }
    function resetMine() { Object.assign(tk[me], spawn(me)); dc.clearRect(0, 0, W, H); }
    function hostStep(dt) {
      if (S.ph === 'count') { S.t -= dt; if (S.t <= 0) { S.ph = 'play'; api.fx('go', 0); } }
      else if (S.ph === 'round') { S.t -= dt; if (S.t <= 0) newRound(); }
      else if (S.ph === 'play') {
        for (let i = 0; i < 2; i++) { S.sh[i] -= dt; S.fast[i] -= dt; }
        for (const b of S.b) { b.l -= dt; for (let k = 0; k < 2 && b.l > 0; k++) bulletStep(b, dt / 2); }
        S.b = S.b.filter(b => b.l > 0);
        S.puT -= dt;
        if (!S.pu && S.puT <= 0) {
          for (let k = 0; k < 50; k++) { const x = Math.floor(rnd(3, GC - 3)), y = Math.floor(rnd(1, GR - 1)); if (MAP[y][x] === '.') { S.pu = [x * CS + CS / 2, Y0 + y * CS + CS / 2, Math.floor(rnd(0, 4))]; break; } }
          S.puT = 9;
        }
        if (S.pu) for (let i = 0; i < 2; i++) if (Math.hypot(tk[i].x - S.pu[0], tk[i].y - S.pu[1]) < 30) {
          const t = S.pu[2];
          if (t === 0) S.tri[i] = 6; if (t === 1) S.sh[i] = 10; if (t === 2) S.fast[i] = 6; if (t === 3) S.hp[i] = Math.min(HP + 1, S.hp[i] + 1);
          api.fx('pu', [i, t, S.pu[0], S.pu[1]]); S.pu = null; S.puT = 9; break;
        }
      }
    }
    function onFx(t, d) {
      const a = Array.isArray(d) ? d : [];
      if (t === 'fire') { const [p, x, y, an] = a; fx.burst(x, y, ['#ffe08a', '#ff9f43'], 6, { a: an, spread: 0.8, min: 80, max: 200, lmax: 0.25 }); api.tone(p === me ? 240 : 200, 0.12, 'square', 0.07, 90); if (p !== me) flashes.push({ x, y, t: 0 }); }
      else if (t === 'ric') api.tone(1200, 0.05, 'triangle', 0.05, 700);
      else if (t === 'poof') fx.burst(a[0], a[1], '#8c8c8c', 5, { max: 80 });
      else if (t === 'crate') { const [x, y, gone] = a; fx.burst(x, y, ['#b0763a', '#7a4d22', '#e0b27a'], gone ? 22 : 8, { shape: 's', max: 220, g: 300 }); api.noise(0.12, gone ? 0.3 : 0.15, 600); if (gone) scorch(x, y, 18); }
      else if (t === 'hit') { const [i, x, y] = a; fx.burst(x, y, ['#ffe08a', '#ff5a4e', '#fff'], 16, { max: 260 }); fx.shake(i === me ? 12 : 5); api.sfx.hit(); fx.text(x, y - 26, '-1', '#ff5a4e', 26); }
      else if (t === 'shield') { const [, x, y] = a; fx.burst(x, y, '#5cc8ff', 18); api.tone(900, 0.2, 'sine', 0.12, 300); }
      else if (t === 'boom') {
        const [i, x, y, win, w0, w1] = a;
        fx.burst(x, y, ['#ffc94a', '#ff9f43', '#ff5a4e', '#555', '#333'], 70, { max: 420, lmax: 1.4, smax: 12 }); fx.shake(18); api.sfx.boom(); scorch(x, y, 40);
        fx.banner(solo ? (win === 0 ? 'Rodada sua!' : 'Rodada do bot') : win === me ? 'Rodada sua!' : 'Rodada de ' + api.name(win), w0 + ' × ' + w1, 2.4);
      } else if (t === 'pu') { const [i, k, x, y] = a; fx.burst(x, y, PU_COL[k], 20); api.sfx.coin(); fx.text(x, y - 20, PU_NAMES[k], PU_COL[k], 22); }
      else if (t === 'go') { api.sfx.ding(); fx.banner('Fogo!', '', 0.9); }
      else if (t === 'nr') { if (!isHost) resetMine(); }
    }
    function scorch(x, y, r) { const g = dc.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(30,22,15,.55)'); g.addColorStop(1, 'rgba(30,22,15,0)'); dc.fillStyle = g; dc.beginPath(); dc.arc(x, y, r, 0, 7); dc.fill(); }
    function drawTank(c, t, i) {
      const col = P[i].col, dead = S.hp[i] <= 0 && S.ph !== 'play' && S.ph !== 'count';
      if (dead) return;
      c.save(); c.translate(t.x, t.y);
      c.fillStyle = 'rgba(0,0,0,.25)'; rr(c, -19, -15, 42, 34, 8); c.fill();
      c.save(); c.rotate(t.ba);
      for (const s of [-1, 1]) {
        c.fillStyle = '#2b2b30'; rr(c, -21, s * 13 - 5, 42, 10, 4); c.fill();
        c.fillStyle = '#4a4a52'; for (let k = -18; k < 20; k += 6) { const o = ((t.tread * 0.6) % 6 + 6) % 6; c.fillRect(k + o - 3, s * 13 - 4, 2, 8); }
      }
      c.fillStyle = col; rr(c, -17, -10, 34, 20, 6); c.fill();
      c.fillStyle = 'rgba(0,0,0,.18)'; rr(c, -17, 2, 34, 8, 4); c.fill();
      c.fillStyle = 'rgba(255,255,255,.25)'; rr(c, -13, -8, 12, 5, 2); c.fill();
      c.restore();
      c.rotate(t.ta);
      c.fillStyle = '#3a3a42'; rr(c, 4, -4, 26, 8, 3); c.fill();
      c.fillStyle = '#2b2b30'; c.fillRect(26, -5, 6, 10);
      c.fillStyle = col; c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 2.5; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(-3, -3, 4, 0, 7); c.fill();
      c.restore();
      if (S.sh[i] > 0) { c.strokeStyle = 'rgba(92,200,255,' + (0.5 + Math.sin(api.AT * 8) * 0.3) + ')'; c.lineWidth = 4; c.beginPath(); c.arc(t.x, t.y, 28, 0, 7); c.stroke(); }
      c.font = F(600, 14); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#fff';
      outlined(c, i === me ? 'Você' : api.name(i), t.x, t.y - 30, 4);
    }
    function render(c) {
      c.save(); fx.shakeIt(c);
      c.drawImage(floor, 0, 0); c.drawImage(decal, 0, 0);
      for (let y = 0; y < GR; y++) for (let x = 0; x < GC; x++) {
        const ch = MAP[y][x], px = x * CS, py = Y0 + y * CS;
        if (ch === '#') {
          c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(px + 4, py + 6, CS, CS);
          c.fillStyle = '#6b7686'; c.fillRect(px, py, CS, CS);
          c.fillStyle = '#8994a5'; c.fillRect(px, py, CS, 6); c.fillStyle = '#525c6b'; c.fillRect(px, py + CS - 5, CS, 5);
          c.fillStyle = '#a9b3c2'; for (const [rx, ry] of [[7, 12], [CS - 7, 12], [7, CS - 11], [CS - 7, CS - 11]]) { c.beginPath(); c.arc(px + rx, py + ry, 2.2, 0, 7); c.fill(); }
        } else if (ch === 'c') {
          const k = CRATES.indexOf(y * GC + x), hp = S.crate[k]; if (hp <= 0) continue;
          c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(px + 5, py + 6, CS - 4, CS - 4);
          c.fillStyle = '#b0763a'; c.fillRect(px + 2, py + 2, CS - 4, CS - 4);
          c.strokeStyle = '#7a4d22'; c.lineWidth = 3; c.strokeRect(px + 3.5, py + 3.5, CS - 7, CS - 7);
          c.beginPath(); c.moveTo(px + 4, py + 4); c.lineTo(px + CS - 4, py + CS - 4); c.stroke();
          c.fillStyle = 'rgba(255,255,255,.15)'; c.fillRect(px + 4, py + 4, CS - 8, 4);
          if (hp === 1) { c.strokeStyle = '#3d2410'; c.lineWidth = 2; c.beginPath(); c.moveTo(px + 10, py + 6); c.lineTo(px + 18, py + 20); c.lineTo(px + 14, py + 32); c.stroke(); }
        }
      }
      if (S.pu) {
        const [x, y, t] = S.pu, b = Math.sin(api.AT * 4) * 3;
        c.save(); c.shadowColor = PU_COL[t]; c.shadowBlur = 18; c.fillStyle = PU_COL[t]; c.beginPath(); c.arc(x, y + b, 14, 0, 7); c.fill(); c.restore();
        c.fillStyle = '#1b0a16'; c.font = F(700, 16); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(['x3', '◆', '»', '+'][t], x, y + b + 1); c.textBaseline = 'alphabetic';
      }
      const o = me ? 0 : 1; drawTank(c, tk[o], o); drawTank(c, tk[me], me);
      for (const b of S.b) {
        c.fillStyle = 'rgba(255,224,138,.35)'; c.beginPath(); c.arc(b.x - (b.vx || 0) * 0.02, b.y - (b.vy || 0) * 0.02, 6, 0, 7); c.fill();
        c.fillStyle = P[b.p] ? P[b.p].col : '#fff'; c.beginPath(); c.arc(b.x, b.y, 5.5, 0, 7); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(b.x - 1.5, b.y - 1.5, 2, 0, 7); c.fill();
      }
      for (const f of flashes) { c.globalAlpha = 1 - f.t / 0.12; c.fillStyle = '#fff2b0'; c.beginPath(); c.arc(f.x, f.y, 10, 0, 7); c.fill(); }
      c.globalAlpha = 1;
      fx.draw(c);
      for (let i = 0; i < 2; i++) {
        const right = i === 1, x = right ? W - 20 : 20;
        c.fillStyle = 'rgba(8,14,30,.7)'; rr(c, right ? x - 230 : x, 16, 230, 54, 14); c.fill();
        c.textAlign = right ? 'right' : 'left'; c.font = F(700, 18); c.fillStyle = P[i].col;
        c.fillText(api.name(i), right ? x - 14 : x + 14, 38);
        for (let k = 0; k < Math.max(HP, S.hp[i]); k++) { c.fillStyle = k < S.hp[i] ? '#ff5a4e' : 'rgba(255,255,255,.15)'; const hx = right ? x - 22 - k * 22 : x + 22 + k * 22; rr(c, hx - 8, 48, 16, 12, 3); c.fill(); }
        for (let k = 0; k < WIN; k++) { c.fillStyle = k < S.w[i] ? '#ffc94a' : 'rgba(255,255,255,.15)'; const sx = right ? x - 160 - k * 20 : x + 160 + k * 20; c.beginPath(); c.arc(sx, 54, 7, 0, 7); c.fill(); }
      }
      c.textAlign = 'center'; c.font = F(700, 22); c.fillStyle = '#fff'; outlined(c, 'Rodada ' + S.rd, W / 2, 42, 5);
      if (S.ph === 'count') { c.font = F(700, 90); c.fillStyle = '#fff'; outlined(c, String(Math.max(1, Math.ceil(S.t))), W / 2, H / 2 + 30, 8); }
      fx.drawBanner(c, W, H);
      c.restore();
    }
    return {
      update(dt) {
        if (isHost) hostStep(dt);
        if (!isHost && S.rd !== lastRd) { lastRd = S.rd; resetMine(); }
        if (S.ph === 'play' || S.ph === 'count') { if (S.ph === 'play') myControls(dt); }
        if (solo && S.ph === 'play') bot(dt);
        if (!solo) { const o = tk[1 - me], k = Math.min(1, dt * 14); o.x += (o.tx - o.x) * k; o.y += (o.ty - o.y) * k; o.ba += (((o.tba - o.ba + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * k; o.ta += (((o.tta - o.ta + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * k; o.tread += Math.hypot(o.tx - o.x, o.ty - o.y) * 0.1; }
        if (!isHost) for (const b of S.b) { b.x += (b.vx || 0) * dt; b.y += (b.vy || 0) * dt; }
        for (const f of flashes) f.t += dt; flashes = flashes.filter(f => f.t < 0.12);
        fx.update(dt);
      },
      idle(dt) { fx.update(dt); },
      render,
      snap() {
        const t = tk[0], R = Math.round;
        return { ph: S.ph, t: Math.round(S.t * 10) / 10, rd: S.rd, w: S.w, hp: S.hp, sh: S.sh.map(v => v > 0 ? 1 : 0), fa: S.fast.map(v => v > 0 ? 1 : 0), cr: S.crate.join(''), pu: S.pu, tk: [R(t.x), R(t.y), Math.round(t.ba * 100) / 100, Math.round(t.ta * 100) / 100], b: S.b.slice(0, 14).map(b => [b.p, R(b.x), R(b.y), R(b.vx), R(b.vy)]) };
      },
      apply(s) {
        S.ph = s.ph; S.t = +s.t || 0; S.rd = s.rd | 0; S.w = s.w || S.w; S.hp = s.hp || S.hp; S.sh = s.sh || S.sh; S.fast = (s.fa || [0, 0]).map(v => v ? 1 : 0);
        if (typeof s.cr === 'string') S.crate = [...s.cr].map(Number);
        S.pu = Array.isArray(s.pu) ? s.pu : null;
        if (Array.isArray(s.tk)) { const o = tk[0]; [o.tx, o.ty, o.tba, o.tta] = s.tk.map(Number); }
        if (Array.isArray(s.b)) S.b = s.b.map(b => ({ p: b[0], x: b[1], y: b[2], vx: b[3], vy: b[4] }));
      },
      input() { const t = tk[1], R = Math.round; return [R(t.x), R(t.y), Math.round(t.ba * 100) / 100, Math.round(t.ta * 100) / 100]; },
      onInput(i) { if (Array.isArray(i)) { const o = tk[1]; [o.tx, o.ty, o.tba, o.tta] = i.map(Number); } },
      onAction(p, t, d) { if (t === 'fire' && Array.isArray(d)) { const o = tk[p]; if (Math.hypot(d[0] - o.x, d[1] - o.y) < 120) fireFrom(p, +d[0], +d[1], +d[2]); else fireFrom(p, o.x, o.y, +d[2]); } },
      onFx,
      onPointer(type, w) {
        if (w.pt === 'mouse') { mouse = mouse || {}; mouse.x = w.x; mouse.y = w.y; if (type === 'down') mouse.down = true; if (type === 'up') mouse.down = false; return; }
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
