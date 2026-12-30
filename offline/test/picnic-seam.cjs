// 우리 반 소풍의 이음매: 진짜 놀이 열여섯을 진짜 뼈대에서 돌린다(picnic은 놀이를 가짜로 바꾸고, picnic-a·b는 뼈대가 없어 둘 다 못 보는 곳).
// 첫 손짓이 놀이에 닿는가, 댄 손가락을 이어받는가, 연타가 본보기를 건너뛰지 않는가, 멈춤이 뗀 것이 되지 않는가, 다시 찍은 단체 사진이 방금 것인가, 정류장 넷과 쉬지 않고 소풍을 봇으로 끝까지.
const { chromium, devices, PAGE } = require('./lib.cjs'), errs = [], wait = ms => new Promise(r => setTimeout(r, ms));
const ok = (n, v, x) => { console.log(v ? '통과' : '실패', n, x === undefined ? '' : JSON.stringify(x)); if (!v) process.exitCode = 1; };
const ME = { hc: '#3a2430', hs: 4, ac: 2, cl: 3, col: '#ffd23e' }, book = o => Object.assign({ me: ME, got: Array(16).fill(0), seen: 65535, done: 0 }, o);
// 페이지 안의 봇: 진짜 pointer 이벤트를 캔버스에 보낸다. bot.tick()을 한 장마다
const BOT = String.raw`
window.bot = (() => {
  const ev = (k, x, y, id) => cv.dispatchEvent(new PointerEvent(k, { pointerId: id || 7, clientX: ((W - 390) / 2 + x) * scale, clientY: ((H - 560) / 2 + y) * scale, bubbles: true, cancelable: true }));
  let m = {}, G0 = null, dn = false, lx = 0, ly = 0;
  const d = (x, y) => { ev('pointerdown', x, y); dn = true; lx = x; ly = y; }, u = () => { if (dn) { ev('pointerup', lx, ly); dn = false; } }, mv = (x, y) => { ev('pointermove', x, y); lx = x; ly = y; }, tap = (x, y) => { d(x, y); u(); };
  const P = {
    3: t => { if (t - (m.l || 0) > 0.12) { m.l = t; tap(195, 430); } },
    13: (t, s) => { if (m.x === undefined) m.x = 195; if (!dn) { d(195, 430); m.x = 195; } const L = s.items.sort((a, b) => a.rem - b.rem), f = L.find(i => !i.bad), b = L.find(i => i.bad); let tx = f ? f.x : s.mx; if (b && b.rem < 0.25 && (!f || b.rem < f.rem)) tx = b.x + (s.mx > b.x ? 80 : -80); if (tx < 56) tx = b.x + 80; if (tx > 334) tx = b.x - 80; const k = clamp((tx - s.mx) / s.gx, -14, 14); m.x += k; mv(m.x, 430); },
    11: (t, s) => { if (s.ph === 'ready' && !dn && t - (m.l || 0) > 0.2) d(195, 430); if (s.ph === 'open' && s.r >= s.R) { u(); m.l = t; } if (s.ph === 'rest') u(); },
    5: (t, s) => { if (!dn) { d(195, 430); m.x = 195; } m.x += clamp(s.phi * 620, -900, 900) / 60; mv(m.x, 430); },
    1: (t, s) => { if (!s.busy && t > 0.2 && Math.abs(s.bx + s.vx / 60 - s.top) < 7) tap(195, 430); },
    8: (t, s) => { if (t > 0.5 && !m.k) { m.k = 1; const g = s.g.find(q => q.item === 0); tap(g.x, g.y); m.k = 0; } },
    9: (t, s) => { if (!s.busy && s.ph !== null && s.ph < 0.09) tap(195, 430); },
    0: t => { if (!dn) { d(120, 430); m.x = 120; m.d = 1; } m.x += 14 * m.d; if (m.x > 270) m.d = -1; if (m.x < 120) m.d = 1; mv(m.x, 430); },
    10: (t, s) => { if (s.a && s.a.k >= 0 && s.a.k !== 2 && s.a.u > 0.3 && m.a !== s.a.id) { m.a = s.a.id; tap(s.a.x, s.a.y); } },
    7: (t, s) => { if (s.btn && !m.b) { m.b = 1; const q = s.btn.find(b => b.v === s.n); tap(q.x, q.y); } },
    12: (t, s) => { if (s.s === s.target && s.since > 0.2) tap(195, 300); },
    15: () => {},
    6: (t, s) => { if (s.ph === 'listen') { m.h = s.heard.slice(); m.i = 0; } if (s.ph === 'you' && t - (m.l || 0) > 0.25) { m.l = t; const k = m.h[s.pos]; tap(PCB_FX[k], PCB_FY); } },
    14: (t, s) => { if (s.ph === 'twitch' && !dn) d(195, 440); if (s.ph === 'idle') u(); },
    4: (t, s) => { m.c = m.c || {}; if (!dn) { d(195, 430); m.x = 195; m.y = 430; } const L = s.spots; for (const q of L) if (q.lit && q.k >= 0 && q.k !== 4) m.c[q.id] = 1; let bb = null, bd = 1e9; for (const q of L) if (!m.c[q.id]) { const e = Math.hypot(q.x - s.lx, q.y - s.ly); if (e < bd) { bd = e; bb = q; } } if (bb && bd > 4) { const k = Math.min(1, 14 / bd); m.x += (bb.x - s.lx) * k; m.y += (bb.y - s.ly) * k; mv(m.x, m.y); } },
    2: (t, s) => { if (s.y > s.bottom - 35 && t - (m.l || -9) > 0.2) { m.l = t; tap(195, 300); } },
  };
  return { ev, d, u, mv, tap, reset() { m = {}; dn = false; G0 = null; },
    tick(skipBad) { const s = game.test.st(), G = game.test.G(); if (G !== G0) { u(); G0 = G; m = {}; }
      if (s.ph === 'intro' && s.first) { const b = PC_PLAY[s.id].begin; if (dn) return; if (b !== 'off' && s.at > 0.6) { d(195, 430); if (!/drag|scrub|hold/.test(PC_PLAY[s.id].hint.k)) u(); m.x = 195; m.y = 430; m.d = 1; } return; }
      if (s.ph === 'play' && G.done === null) { if (skipBad) return; const q = G.test.snap ? G.test.snap() : G.test.view(); P[s.id](s.pt, q); } else if (s.ph !== 'play') u(); } };
})();`;
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] }); let live;
  const open = async (bk, vp) => {
    if (live) await live.close(); const c = live = await b.newContext({ ...devices['Galaxy S9+'], viewport: vp || { width: 360, height: 640 } }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.stack.slice(0, 300)));
    await p.addInitScript(v => localStorage.setItem('busgame.picnicbook', JSON.stringify(v)), bk); await p.goto(PAGE); await p.evaluate(() => { BUS.forEach(b => { b[2] = () => [1, 1]; }); menu(); return fontsReady; }); await p.evaluate(BOT);
    const cd = await c.newCDPSession(p), at = (x, y) => p.evaluate(([x, y]) => [((W - 390) / 2 + x) * scale, ((H - 560) / 2 + y) * scale], [x, y]), T = async (type, x, y) => { const q = x === undefined ? null : await at(x, y); await cd.send('Input.dispatchTouchEvent', { type, touchPoints: q ? [{ x: q[0], y: q[1], id: 1 }] : [] }); };
    p.dn = (x, y) => T('touchStart', x, y); p.mv = (x, y) => T('touchMove', x, y); p.up = () => T('touchEnd'); p.st = () => p.evaluate(() => { const s = game.test.st(); return { ph: s.ph, at: s.at, id: s.id, pass: s.pass, held: s.held, state }; });
    p.until = async f => { const t = Date.now(); while (Date.now() - t < 9000) { const s = await p.st(); if (f(s)) return s; await wait(15); } throw Error('시간 초과 ' + JSON.stringify(await p.st())); }; return p;
  };
  // 누르거나 끄는 놀이: 처음이면 첫 손짓을 그대로 이어서, 본 놀이면 소개 동안 댄 손가락 그대로
  let p; const read = () => p.evaluate(() => { const T = game.test.G().test, s = T.snap ? T.snap() : T.view(); return { mx: s.mx, hx: s.hx, ph: s.ph, run: s.run, lx: s.lx }; });
  for (const seen of [0, 65535]) { const dead = []; for (const id of [13, 11, 5, 0, 4]) {
    p = await open(book({ seen })); await p.evaluate(id => start('picnic', 100 + id), id); await p.until(s => s.ph === 'intro' && s.at > (seen ? 0.3 : 0.7)); await p.dn(150, 430); const a = await read(); await p.until(s => s.ph === 'play'); await wait(50);
    for (let i = 1; i <= 8; i++) { await p.mv(150 + i * 12, 430); await wait(12); } await wait(30); const z = await read();
    if (!(id === 13 ? Math.abs(z.mx - a.mx) > 30 : id === 11 ? z.ph === 'open' : id === 5 ? Math.abs(z.hx) > 1 : id === 0 ? z.run > 30 : Math.abs(z.lx - a.lx) > 30)) dead.push(id); await p.up(); }
    ok(seen ? '본 놀이: 소개 동안 댄 손가락을 이어받는다' : '처음 하는 놀이: 첫 손짓을 떼지 않고 이어서 해도 된다', !dead.length, dead); }
  // 멈춤과 둘째 손가락
  p = await open(book()); await p.evaluate(() => start('picnic', 111)); await p.until(s => s.ph === 'play'); await p.dn(195, 430); await wait(80); await p.evaluate(() => pause()); ok('한입만: 누르는 중에 멈춰도 한 번을 잃지 않는다', await p.evaluate(() => game.test.G().test.snap().tries === 0)); await p.up();
  const lost = []; for (const id of [13, 5, 0, 4, 11, 14]) { await p.evaluate(id => start('picnic', 100 + id), id); await p.until(s => s.ph === 'play'); if (!(await p.evaluate(() => { const e = (k, id, x) => cv.dispatchEvent(new PointerEvent(k, { pointerId: id, clientX: x, clientY: 500, bubbles: true, cancelable: true })); e('pointerdown', 1, 150); e('pointerdown', 2, 300); e('pointerup', 2, 300); const s = game.test.st(), v = s.pass && s.held; e('pointerup', 1, 150); return v; }))) lost.push(id); } ok('둘째 손가락이 스쳐도 엄지를 놓치지 않는다', !lost.length, lost);
  // 연타와 두 번 톡
  p = await open(book({ seen: 0 })); await p.evaluate(() => { start('picnic', 0); }); let t0 = 0, dt = null; for (let k = 0; k < 90 && dt === null; k++) { await p.dn(195, 430); await p.up(); await wait(150); const s = await p.st(); if (s.id === 13 && !t0) t0 = Date.now(); if (s.id === 13 && s.ph === 'play') dt = Date.now() - t0; }
  ok('두드리던 손이 다음 놀이의 본보기를 건너뛰지 않는다', dt === null || dt > 500, dt);
  p = await open(book({ got: Array(16).fill(1), done: 15 })); await p.evaluate(() => start('picnic', 4)); await p.dn(195, 494); await p.up(); ok('단추를 두 번 톡 해도 첫 단체 사진이 바로 찍히지 않는다', (await p.st()).ph === 'group');
  await p.evaluate(() => { picnic(); document.querySelector('.pcc').click(); history.back(); }); await wait(200); ok('크게 보기를 뒤로 닫아도 다음 뒤로가 첫 화면이다', await p.evaluate(() => $('pcpop').hidden && !$('picnic').hidden && !!(history.state && history.state.g)));
  p = await open(book({ seen: 0 })); await p.evaluate(() => start('picnic', 103)); let on = false; for (let k = 0; k < 20 && !on; k++) { await p.dn(195, 430); await p.up(); await wait(140); on = (await p.st()).ph !== 'intro'; } ok('금방가: 처음부터 쉬지 않고 두드려도 시작한다', on);
  // 33장을 다 모은 폰: 끝 장면을 멈추고 나갈 수 있다(지도가 끝 장면을 다시 틀어 가두지 않는다)
  p = await open(book({ got: Array(16).fill(3), done: 31, shot: Array(17).fill(1) })); await p.evaluate(() => picnic()); await wait(300); const f0 = await p.evaluate(() => state); for (let i = 0; i < 3; i++) { await p.evaluate(() => history.back()); await wait(200); } ok('33장 끝 장면에서 뒤로 세 번이면 첫 화면', f0 === 'play' && await p.evaluate(() => !$('menu').hidden), f0 + ' → ' + await p.evaluate(() => state));
  // 단체 사진: 들어올 때마다 방금 찍은 그림, 얼굴을 바꾸면 따라간다
  const pic = arg => p.evaluate(arg => { start('picnic', arg); cancelAnimationFrame(raf); for (let i = 0; i < 60 * 40 && game.test.st().ph !== 'gphoto'; i++) { step(1 / 60); } for (let i = 0; i < 60; i++) step(1 / 60); return cv.toDataURL(); }, arg);
  const one = await pic(4), two = await pic(5); ok('다시 찍은 단체 사진은 방금 것이다', one !== two && await p.evaluate(() => Object.keys(pcCards).filter(k => k.startsWith('gl')).length === 1));
  ok('얼굴을 바꾸면 단체 사진의 나도 바뀐다', await p.evaluate(() => { const u = () => pcGroupCard(pcBook().shot, 1).toDataURL(), a = u(), b = pcBook(); b.me.hs = 0; b.me.hc = '#f6c945'; pcSaveBook(b); return a !== u(); }));
  // 봇: 정류장 넷을 끝까지, 쉬지 않고 소풍 아흔 놀이
  p = await open(book({ seen: 0 })); const r = await p.evaluate(() => { for (let s = 0; s < 4; s++) { start('picnic', s); cancelAnimationFrame(raf); for (let n = 0; state === 'play' && n < 60 * 200; n++) { bot.tick(); step(1 / 60); } bot.reset(); } return pcBook(); }); ok('정류장 넷을 봇으로 끝까지', r.done === 15 && r.got.every(v => v) && r.got.filter(v => v & 1).length >= 14, r.got);
  const e = await p.evaluate(() => { start('picnic', -1); cancelAnimationFrame(raf); const seq = [], bad = []; let L = 3, w = 0, prev = '', big = 0; for (let n = 0; state === 'play' && n < 60 * 1500; n++) { const s = game.test.st(); if (s.ph === 'intro' && prev !== 'intro') { seq.push(s.id); if (s.lives !== L || s.wins !== w || s.lv !== Math.min(3, w >> 3)) bad.push([w, L, s.wins, s.lives, s.lv]); } prev = s.ph; if (s.ph === 'photo' && s.at === 0) { if (s.won) { w++; if (w % 10 === 0 && w <= 30) L = Math.min(3, L + 1); } else L--; } bot.tick(seq.length > 90); step(1 / 60); big = Math.max(big, Object.keys(pcBgs).length); }
    for (let i = 0; i + 16 <= seq.length; i += 16) if (new Set(seq.slice(i, i + 16)).size !== 16) bad.push('바퀴'); seq.forEach((v, i) => i && v === seq[i - 1] && bad.push('연달아')); return { n: seq.length, w, rec: record('picnic-run'), bad, big }; });
  ok('쉬지 않고 소풍: 차례, 도시락 셈, 기록이 맞고 화면만 한 캔버스가 쌓이지 않는다', !e.bad.length && e.rec === e.w && e.n > 20 && e.big <= 4, e);
  ok('화면 오류 없음', !errs.length, errs); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
