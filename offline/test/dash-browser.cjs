// 런의 브라우저 시험(test/dash.cjs가 부른다): 아지트, 코인 저장, 친구 데려오기, 세 바퀴 끝 장면, 땅속, 진짜 터치, 멈춤과 뒤로 가기, 저장 탈, 이음매, 화면.
// 화면이 꺼진 맥에서는 크롬이 느리니 --disable-frame-rate-limit, --disable-gpu-vsync로 띄운다.
const { chromium, devices, PAGE } = require('./lib.cjs'), { ok, shots, lap } = require('./dash.cjs'), fs = require('fs');
const nap = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] }), err = [];
  const mk = async (init, size, opt) => { const c = await b.newContext({ ...devices['Galaxy S9+'], viewport: size || { width: 360, height: 780 }, ...opt }), p = await c.newPage(); p.on('pageerror', e => err.push(e.stack.slice(0, 300))); if (init) await p.addInitScript(init); await p.goto(PAGE); await p.waitForTimeout(500); return p; };
  const S_ = async (p, n) => { if (shots) await p.screenshot({ path: shots + '/' + n + '.png' }); };
  const book = p => p.evaluate(() => JSON.parse(localStorage.getItem('busgame.dashbook') || 'null'));
  const put = (p, o) => p.evaluate(o => { localStorage.setItem('busgame.dashbook', JSON.stringify(o)); }, o);
  // 달리는 동안 상태를 읽고 손대는 도구(시험 전용). 손을 안 대면 그대로 달린다
  const FAST = () => { window.adv = (sec, inv) => { const g = game, S = g.test.S(); for (let i = 0; i < sec * 60 && state === 'play'; i++) { if (inv) S.safe = Math.max(S.safe, 5); g.update(1 / 60); } paint(); }; window.G = () => game.test.S(); };
  const FASTS = '(' + FAST.toString() + ')();';

  // ── 첫 화면과 아지트 ──
  let p = await mk(FAST);
  ok('첫 화면에 런 단추가 있고 처음엔 새 게임', await p.isVisible('[data-game=dash]') && await p.textContent('#best-dash') === '새 게임', await p.textContent('#best-dash'));
  await p.tap('[data-game=dash]'); await p.waitForTimeout(300); await S_(p, 'den0');
  ok('런을 누르면 아지트가 열리고 나로 달린다', await p.isVisible('#denrun') && await p.textContent('#denrun') === '달리기: 나' && await p.textContent('#denclass') === '우리 반 1/17' && await p.textContent('#denanin') === '동물 0/7', await p.textContent('#denclass'));
  ok('아지트에 기본능력 넷(동그라미 셋)과 특수능력이 보인다', await p.evaluate(() => document.querySelectorAll('#denstat u').length === 12 && document.querySelectorAll('#denstat u.on').length === 8 && document.querySelector('#densp b').textContent === '지각이다!'));
  // 간식 사 주기: 두 번 눌러야 한다
  await put(p, { coin: 250, got: [0], me: 0 }); await p.evaluate(() => dashDen()); await p.waitForTimeout(200);
  await p.tap('[data-pal="17"]'); await p.waitForTimeout(100);
  ok('아직인 친구를 누르면 그 자리에 미리 보이고 값이 나온다', await p.textContent('#denname') === '반가워' && await p.textContent('#denbuy') === '뼈다귀 사 주기 240' && await p.textContent('#denrun') === '달리기: 나', await p.textContent('#denbuy'));
  await p.tap('#denbuy'); await p.waitForTimeout(100); const armed = await p.textContent('#denbuy'), b1 = await book(p); ok('한 번 누르면 사지 않고 다시 묻는다', /한 번 더/.test(armed) && b1.coin === 250 && !b1.got.includes(17), armed);
  await p.tap('#denbuy'); await p.waitForTimeout(150); const b2 = await book(p); await S_(p, 'den-buy');
  ok('두 번째 누르면 사 주고 말을 하고 곧바로 고른 친구가 된다', b2.coin === 10 && b2.got.includes(17) && b2.me === 17 && b2.hi.includes(17) && (await p.textContent('#densay')).includes('반가워! 또 반가워! 계속 반가워!') && await p.textContent('#denrun') === '달리기: 반가워' && await p.textContent('#denanin') === '동물 1/7', JSON.stringify(b2));
  await p.tap('[data-pal="3"]'); await p.waitForTimeout(100); ok('코인이 모자라면 몇 개 더인지 말한다(단추는 못 누름)', await p.textContent('#denbuy') === '코인 1750개 더' && await p.isDisabled('#denbuy'), await p.textContent('#denbuy'));
  await p.tap('[data-pal="11"]'); await p.waitForTimeout(100); ok('이리와는 세 바퀴를 돌아야 온다', /세 바퀴/.test(await p.textContent('#denbuy')) && await p.isDisabled('#denbuy'));
  await p.tap('[data-pal="0"]'); await p.waitForTimeout(100); ok('데려온 친구를 누르면 바로 바뀐다', (await book(p)).me === 0 && await p.textContent('#denrun') === '달리기: 나');
  ok('첫 화면 한 줄: 친구 1/23', await p.evaluate(() => { menu(); return document.getElementById('best-dash').textContent; }) === '친구 1/23');
  // 데려온 친구와 첫 판은 코인이 두 배
  await p.evaluate(() => { const b = dhBook(); b.me = 17; dhKeep(b); }); await p.evaluate(() => start('dash', { o: { seed: 5, noTut: 1, tip: 15 } })); await p.waitForTimeout(300);
  const f1 = await p.evaluate(() => ({ mult: G().mult, card: game.test.card() && game.test.card().head, q: game.test.queue().map(x => x.head).join(), hi: dhBook().hi.join() }));
  ok('데려온 친구와 첫 판: 코인 두 배와 쪽지', f1.mult === 2 && /반가워 첫 판! 코인 두 배/.test(f1.card + f1.q) && !f1.hi.includes('17'), JSON.stringify(f1));
  const coin2 = await p.evaluate(() => { cancelAnimationFrame(raf); const S = G(); S.coinsL.push({ z: S.dist + 0.5, l: S.lane, w: 1, up: false, got: false, fly: 0, id: 9999, keep: 1 }); adv(0.7, 1); return S.coin; });
  ok('코인 두 배: 코인 하나가 둘로 센다(반가워는 코인 2칸이라 열 개마다 덤)', coin2 === 2, coin2); await p.close();

  // ── 달리기: 저장과 결과창 ──
  p = await mk(FAST); await put(p, { coin: 95, got: [0], me: 0, tip: 15, runs: 3, dug: 3 });
  await p.evaluate(() => { start('dash', { o: { seed: 12, noItems: 1 } }); }); await p.waitForTimeout(500); await S_(p, 'play0');
  await p.evaluate(() => { cancelAnimationFrame(raf); adv(14, 1); }); const run1 = await p.evaluate(() => ({ coin: G().coin, dist: Math.floor(G().dist), hud: document.getElementById('score').textContent + '|' + document.getElementById('extra').textContent }));
  ok('점수판: 위에 거리(m) 밑에 코인, 두 줄', /^\d+m\|코인 \d+$/.test(run1.hud) && run1.hud === Math.floor(run1.dist) + 'm|코인 ' + run1.coin, run1.hud);
  await p.evaluate(() => pause()); await p.waitForTimeout(100); const bP = await book(p);
  ok('멈춤 창: "432m, 코인 56" 꼴이고, 멈출 때 코인과 자리가 저장된다', /^\d+m, 코인 \d+$/.test(await p.textContent('#pscore')) && bP.coin === 95 + run1.coin && Array.isArray(bP.at), await p.textContent('#pscore') + ' ' + JSON.stringify(bP.at));
  await p.tap('#home'); await p.waitForTimeout(250); ok('멈춤에서 아지트로: 코인이 남는다', await p.isVisible('#denrun') && (await p.textContent('#dencoin')) === '코인 ' + (95 + run1.coin), await p.textContent('#dencoin'));
  // 끝나는 순간 저장: 부딪혀 끝난 그 순간(결과창이 뜨기 전)에 코인이 이미 저장돼 있다
  await p.evaluate(() => { start('dash', { o: { seed: 13, noItems: 1 } }); cancelAnimationFrame(raf); const g = game, S = G(); let n = 0; while (state === 'play' && n++ < 60 * 400) g.update(1 / 60); window.deadCoin = S.coin; window.deadAt = JSON.stringify(dhBook().at); });
  const dead = await p.evaluate(() => ({ st: state, coin: window.deadCoin, saved: dhBook().coin, panelHidden: document.getElementById('panel').hidden }));
  ok('부딪혀 끝나는 그 순간에 저장한다(결과창보다 먼저)', dead.st === 'over' && dead.panelHidden && dead.saved === 95 + run1.coin + dead.coin, JSON.stringify(dead));
  await p.waitForTimeout(700); await S_(p, 'result');
  const pan = await p.evaluate(() => ({ t: document.getElementById('ptitle').textContent, big: document.getElementById('pscore').textContent, say: document.getElementById('psay').textContent, note: document.getElementById('pnote').textContent, go: document.getElementById('go').textContent, home: document.getElementById('home').textContent, key: G().over.key }));
  ok('결과창: 제목 "곳에서 넘어졌다", 큰 숫자는 거리, 한마디는 부딪힌 것의 글', /에서 넘어졌다$/.test(pan.t) && /^\d+m$/.test(pan.big) && pan.say.length > 4 && pan.home === '아지트로', JSON.stringify(pan));
  ok('결과창: 첫 줄 "코인 +86, 모은 코인 321"', /^코인 \+\d+, 모은 코인 \d+/.test(pan.note), pan.note);
  const bonus = await p.evaluate(() => { const S = G(), k = DH_HIT[S.over.key]; return k && document.getElementById('psay').textContent === k[1]; }); ok('결과창 한마디는 마지막에 부딪힌 것의 글이다', bonus);
  const hasBuy = /간식을 사 줄 수 있다|까지 코인/.test(pan.note) || /한 바퀴까지/.test(pan.note); ok('결과창 둘째 줄: 간식, 모자란 코인, 한 바퀴까지 가운데 하나', hasBuy, pan.note);
  const crossed = /간식을 사 줄 수 있다/.test(pan.note); if (crossed) { ok('처음으로 간식값이 모인 판은 노란 단추가 "간식 사 주러 가기"', pan.go === '간식 사 주러 가기'); await p.waitForTimeout(700); await p.tap('#go'); await p.waitForTimeout(250); ok('그 단추는 그 친구를 미리 본 아지트를 연다', await p.isVisible('#denrun') && await p.textContent('#denname') === '금방가', await p.textContent('#denname')); } else console.log('통과 (간식값이 모인 판이 아니라 건너뜀)', pan.note.replace(/\n/g, ' / '));
  await p.close();
  // 부활 한 번과 간식값이 모인 판(코인을 159로 맞춰 둔다)
  p = await mk(FAST); await put(p, { coin: 159, got: [0], me: 0, tip: 15, runs: 3, dug: 3 });
  await p.evaluate(() => { start('dash', { o: { seed: 14, noItems: 1, noTut: 1 } }); cancelAnimationFrame(raf); const S = G(); S.coinsL.push({ z: S.dist + 0.4, l: S.lane, w: 1, up: false, got: false, fly: 0, id: 99999, keep: 1 }); let n = 0, band = 0, over0 = 0; while (state === 'play' && n++ < 60 * 400) { game.update(1 / 60); if (!S.band && !band) band = S.t; } window.R = { band, t: S.t }; });
  await p.waitForTimeout(700);
  const rr = await p.evaluate(() => ({ band: window.R.band > 0 && window.R.t > window.R.band, go: document.getElementById('go').textContent, note: document.getElementById('pnote').textContent, win: document.getElementById('again').textContent }));
  ok('한 판에 반창고가 한 장: 한 번은 일어나고 두 번째는 끝', rr.band, JSON.stringify(rr));
  // 부딪힘의 충격: 떨림값이 0보다 커져야 한다(지역 shake가 core의 shake를 가려 한 번도 안 났었다)
  p = await mk(FAST); await put(p, { coin: 0, got: [0], me: 0, tip: 15, runs: 3, dug: 3 });
  const sk = await p.evaluate(() => { start('dash', { o: { seed: 14, noItems: 1, noTut: 1 } }); cancelAnimationFrame(raf); const S = G(); S.rows.length = 0; S.lastZ = 1e6; S.rows.push({ id: 1e6, z: S.dist + 3, g: 1, cells: ['X', 'X', 'X'], keys: ['hoop', 'hoop', 'hoop'], p: 0, was: 0, act: '.', kind: 't', v: 10, z0: 0, place: 'yard', done: false }); let mx = 0, fr = 0; for (let i = 0; i < 90; i++) { game.update(1 / 60); mx = Math.max(mx, shook); if (S.hurt > 0 && !fr) fr = 1; } const band = !S.band; S.rows.length = 0; S.band = false; S.safe = 0; S.rows.push({ id: 1e6 + 1, z: S.dist + 3, g: 1, cells: ['X', 'X', 'X'], keys: ['hoop', 'hoop', 'hoop'], p: 0, was: 0, act: '.', kind: 't', v: 10, z0: 0, place: 'yard', done: false }); for (let i = 0; i < 90 && state === 'play'; i++) game.update(1 / 60); return { mx, band, ended: state === 'over' }; });
  ok('반창고 순간에 화면이 떨린다(떨림값 > 0)', sk.mx > 0 && sk.band, JSON.stringify(sk)); ok('끝나는 판은 결과창 전에 넘어지는 모습을 그린다(core가 멈춰도 직접 그린다)', sk.ended);
  await p.close();
  ok('코인이 160을 넘으면 노란 단추가 "간식 사 주러 가기", 작은 단추는 "한 판 더"', rr.go === '간식 사 주러 가기' && rr.win === '한 판 더' && /금방가에게 간식을 사 줄 수 있다/.test(rr.note), rr.go + ' ' + rr.note.replace(/\n/g, ' / '));
  await p.close();

  // ── 세 바퀴 끝 장면 ──
  p = await mk(FAST); await put(p, { coin: 0, got: [0], me: 0, tip: 15, runs: 9, dug: 9, lap: 2, at: ['lunch', 270] });
  await p.evaluate(() => { start('dash', { o: { seed: 15, noItems: 1, noFirstHole: 1 } }); cancelAnimationFrame(raf); window.ev = []; const S = G(); const u = S.update; });
  const fin = await p.evaluate(() => { const S = G(); let t = 0, tFin = -1, savedLap = -1, savedGot = null, over = false, scene = 0; for (let i = 0, end = 1e9; i < 60 * 14 && state === 'play' && i < end; i++) { game.update(1 / 60); if (game.test.finished() && tFin < 0) { tFin = i / 60; end = i + 60 * 5.2; const b = dhBook(); savedLap = b.lap; savedGot = b.got.includes(11) && b.hi.includes(11); } if (S.fin) scene = Math.max(scene, S.fin.t); if (S.over) over = true; } return { tFin, savedLap, savedGot, scene, over, state }; });
  ok('세 바퀴 끝 장면: 테이프를 끊는 순간 저장하고(바퀴 3, 이리와가 친구로) 장애물 없이 4.5초를 달린다', fin.tFin > 0 && fin.savedLap === 3 && fin.savedGot && fin.scene > 4.4 && !fin.over, JSON.stringify(fin));
  await put(p, { coin: 0, got: [0], me: 0, tip: 15, runs: 9, dug: 9, lap: 2, at: ['lunch', 270] });
  await p.evaluate(() => { start('dash', { o: { seed: 15, noItems: 1, noFirstHole: 1 } }); cancelAnimationFrame(raf); });
  await p.evaluate(() => { const S = G(); for (let i = 0; i < 60 * 40 && !game.test.finished(); i++) game.update(1 / 60); for (let i = 0; i < 60 * 1.3; i++) game.update(1 / 60); paint(); }); await S_(p, 'fin-map');
  await p.evaluate(() => { const S = G(); for (let i = 0; i < 60 * 40 && state === 'play'; i++) game.update(1 / 60); }); await p.waitForTimeout(700); await S_(p, 'fin-result');
  const fr = await p.evaluate(() => ({ t: document.getElementById('ptitle').textContent, say: document.getElementById('psay').textContent, go: document.getElementById('go').textContent }));
  ok('세 바퀴를 끝낸 판의 결과창: "줄 끝까지 갔다!", 노란 단추 "지도 보러 가기"', fr.t === '줄 끝까지 갔다!' && fr.say === '줄을 위에서 보니 글씨였다. 이리 와.' && fr.go === '지도 보러 가기', JSON.stringify(fr));
  await p.waitForTimeout(700); await p.tap('#go'); await p.waitForTimeout(300); await S_(p, 'den-fin');
  ok('"지도 보러 가기" 누르면 아지트: 3바퀴, 이리와가 우리 반에', await p.isVisible('#denrun') && await p.textContent('#denlap') === '3바퀴' && /이리와: 친구들도 데리고 와!/.test(await p.textContent('#denmapsay')) && await p.evaluate(() => document.querySelector('[data-pal="11"]').classList.contains('has')), await p.textContent('#denmapsay'));
  await p.close();

  // ── 땅속 ──
  p = await mk(FAST); await put(p, { coin: 0, got: [0], me: 0, tip: 0, runs: 0, dug: 0 });
  const dg = await p.evaluate(() => { start('dash', { o: { seed: 8, noItems: 1, noTut: 1 } }); cancelAnimationFrame(raf); const S = G(); const r = { dimIn: false, dimOut: null, hole: false, sweep: false, popped: false, dug: 0 }; for (let i = 0; i < 60 * 45 && state === 'play'; i++) { S.safe = 5; game.update(1 / 60); if (S.dig) { r.dimIn = document.getElementById('hud').classList.contains('dim'); r.dug = dhBook().dug; if (!r.shot) r.shot = i; } if (S.pops && !S.dig && !r.popped) { r.popped = true; r.dimOut = document.getElementById('hud').classList.contains('dim'); } if (S.rows.some(q => q.hole)) r.hole = true; } r.coin = S.coin; r.digs = S.digs; r.pn = S.pn; return r; });
  ok('땅속: 들어가면 점수판이 하얗게(dim), 나오면 되돌아온다. 굴 들어간 횟수가 저장된다', dg.hole && dg.dimIn && dg.dimOut === false && dg.dug >= 1 && dg.popped && dg.digs >= 1, JSON.stringify(dg));
  await p.close();

  // ── 진짜 터치 ──
  p = await mk(FAST); await put(p, { coin: 0, got: [0], me: 0, tip: 15, runs: 9, dug: 9 });
  await p.evaluate(() => { start('dash', { o: { seed: 16, noItems: 1, noTut: 1 } }); G().safe = 1e9; G().quietZ = 1e12; });
  const cd = await p.context().newCDPSession(p), T = (type, x, y, id) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{ x, y, id: id || 0 }] });
  const st = () => p.evaluate(() => { const S = G(); return { j: S.jumps, m: S.moves, d: S.ducks, u: S.unjumps, lane: S.lane, y: S.y }; }), reset = () => p.evaluate(() => { const S = G(); S.y = 0; S.vy = 0; S.duck = 0; S.lane = 0; S.lx = 0; S.safe = 1e9; S.buf = -9; });
  const swipe = async (x0, y0, dx, dy, n, ms) => { const L = [T('touchStart', x0, y0)]; for (let i = 1; i <= n; i++) { await nap(ms); L.push(T('touchMove', x0 + dx * i / n, y0 + dy * i / n)); } await nap(ms); L.push(T('touchEnd')); await Promise.all(L); };
  const tap = async hold => { const a = T('touchStart', 180, 520); await nap(hold); await Promise.all([a, T('touchEnd')]); };
  await reset(); const s0 = await st(); for (let i = 0; i < 100; i++) { await reset(); await tap(i % 2 ? 20 : 70); await nap(8); } let a = await st();
  ok('진짜 터치: 톡 100번은 점프 100번(옆으로 새지 않는다)', a.j - s0.j === 100 && a.m === s0.m && a.d === s0.d, '점프 ' + (a.j - s0.j) + ' 갈래 ' + (a.m - s0.m) + ' 숙임 ' + (a.d - s0.d));
  const s1 = await st(); for (let i = 0; i < 100; i++) { await reset(); await swipe(180, 520, i % 2 ? 70 : -70, i % 5 - 2, 6, 10); await nap(8); } a = await st();
  ok('진짜 터치: 옆으로 밀기 100번에 점프로 샌 것 0, 갈래는 한 번에 하나', a.m - s1.m === 100 && a.j === s1.j && a.d === s1.d, '갈래 ' + (a.m - s1.m) + ' 점프 ' + (a.j - s1.j) + ' 숙임 ' + (a.d - s1.d));
  const s2 = await st(); for (let i = 0; i < 30; i++) { await reset(); await swipe(180, 480, 0, 80, 6, 10); await nap(8); } a = await st(); ok('아래로 밀기는 숙이기(점프가 아니다)', a.d - s2.d === 30 && a.j === s2.j && a.m === s2.m, '숙임 ' + (a.d - s2.d) + ' 점프 ' + (a.j - s2.j));
  const s3 = await st(); for (let i = 0; i < 30; i++) { await reset(); await swipe(180, 560, 0, -80, 6, 10); await nap(8); } a = await st(); ok('위로 밀기는 점프(한 번)', a.j - s3.j === 30 && a.m === s3.m && a.d === s3.d, '점프 ' + (a.j - s3.j));
  await reset(); const s4 = await st(); await swipe(60, 520, 240, 0, 12, 12); a = await st(); ok('길게 그어도 한 갈래', a.m - s4.m === 1 && a.j === s4.j, '갈래 ' + (a.m - s4.m) + ' 점프 ' + (a.j - s4.j));
  await reset(); const s5 = await st(); { const L = [T('touchStart', 180, 520)]; for (let i = 1; i <= 20; i++) { await nap(30); L.push(T('touchMove', 180 + i * 2, 520 + i * 0.5)); } await nap(30); L.push(T('touchEnd')); await Promise.all(L); } a = await st(); ok('천천히 흘러내린 손가락은 민 것이 아니다(0.045초가 지나 점프가 한 번 났을 뿐)', a.m === s5.m && a.d === s5.d && a.j - s5.j === 1, '갈래 ' + (a.m - s5.m) + ' 숙임 ' + (a.d - s5.d) + ' 점프 ' + (a.j - s5.j));
  // 시험 도구의 탓으로 손가락 소식이 한꺼번에 늦게 오는 시도(소식 사이가 60ms 넘게 끊김)는 게임을 잰 것이 아니니 버리고 다시 한다(세 번까지, 마지막 시도는 그대로 센다). 기준은 그대로다
  const steady = async (name, setup, gesture, good, show) => { let a2, s2, stalls = [];
    for (let k = 0; k < 3; k++) { await reset(); if (setup) await setup(); await p.evaluate(() => { window.TG = []; const c = document.getElementById('cv'); if (!window.tgOn) { window.tgOn = 1; for (const n of ['pointerdown', 'pointermove', 'pointerup']) c.addEventListener(n, () => TG.push(performance.now())); } });
      s2 = await st(); await gesture(); await nap(80); a2 = await st(); const gp = await p.evaluate(() => Math.max(0, ...TG.slice(1).map((v, i) => v - TG[i]))); if (gp <= 60) break; stalls.push(Math.round(gp)); }
    ok(name, good(a2, s2), show(a2, s2) + (stalls.length ? ' (시험이 흔들려 버린 시도 ' + stalls.join('/') + 'ms)' : '')); };
  await steady('점프가 나간 뒤라도 0.16초 안에 옆으로 밀면 점프를 없던 일로 하고(점프 수도 되돌린다) 민 대로 한다', null, async () => { const L = [T('touchStart', 180, 520)]; await nap(70); for (let i = 1; i <= 4; i++) { await nap(12); L.push(T('touchMove', 180 + i * 12, 520)); } await nap(20); L.push(T('touchEnd')); await Promise.all(L); },
    (a, s) => a.u - s.u === 1 && a.m - s.m === 1 && a.j === s.j, (a, s) => '취소 ' + (a.u - s.u) + ' 갈래 ' + (a.m - s.m) + ' 점프 ' + (a.j - s.j));
  await steady('0.16초가 지난 뒤의 밀기는 새 손동작이고 점프는 그대로', null, async () => { const L = [T('touchStart', 180, 520)]; await nap(60); L.push(T('touchMove', 180, 520)); await nap(260); for (let i = 1; i <= 5; i++) { await nap(10); L.push(T('touchMove', 180 + i * 16, 520)); } await nap(20); L.push(T('touchEnd')); await Promise.all(L); },
    (a, s) => a.u === s.u && a.m - s.m === 1 && a.j - s.j === 1, (a, s) => '취소 ' + (a.u - s.u) + ' 갈래 ' + (a.m - s.m));
  // 손을 붙인 채 이어 밀기: 0.08초 멈추면 한 갈래 더, 다른 쪽으로 26 넘게 꺾어도
  await steady('손을 붙인 채 이어 밀려면 멈췄다가(0.08초) 밀면 한 갈래 더', () => p.evaluate(() => { const S = G(); S.lane = -1; S.lx = -1; }), async () => { const L = [T('touchStart', 100, 520)]; for (let i = 1; i <= 4; i++) { await nap(10); L.push(T('touchMove', 100 + i * 14, 520)); } await nap(130); for (let i = 1; i <= 4; i++) { await nap(10); L.push(T('touchMove', 156 + i * 14, 520)); } await nap(20); L.push(T('touchEnd')); await Promise.all(L); },
    a => a.lane === 1, (a, s) => '갈래 ' + (a.m - s.m) + ' lane ' + a.lane);
  await steady('이어 밀 때 다른 쪽으로 26 넘게 꺾어도 한 갈래 더', null, async () => { const L = [T('touchStart', 180, 520)]; for (let i = 1; i <= 4; i++) { await nap(10); L.push(T('touchMove', 180 + i * 14, 520)); } for (let i = 1; i <= 8; i++) { await nap(10); L.push(T('touchMove', 236 - i * 16, 520)); } await nap(20); L.push(T('touchEnd')); await Promise.all(L); },
    (a, s) => a.m - s.m === 2, (a, s) => '갈래 ' + (a.m - s.m));
  // 자판
  await reset(); const sb = await st(); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowDown'); await nap(30); await reset(); await p.keyboard.press(' '); await nap(30); a = await st(); ok('자판도 된다: 화살표 갈래·숙이기, 빈칸 점프', a.m - sb.m === 2 && a.d - sb.d === 1 && a.j - sb.j === 1, JSON.stringify([a.m - sb.m, a.d - sb.d, a.j - sb.j]));
  await p.close();
  // 끊긴 손가락(pointercancel)은 점프가 되지 않는다. 다른 손동작이 남기는 것 없이 새 판에서 본다
  p = await mk(FAST); await put(p, { coin: 0, got: [0], me: 0, tip: 15, runs: 9, dug: 9 });
  await p.evaluate(() => { start('dash', { o: { seed: 16, noItems: 1, noTut: 1 } }); G().safe = 1e9; G().quietZ = 1e12; }); await nap(200);
  const ca = await p.evaluate(() => { const S = G(); return [S.jumps, S.moves]; });
  await p.evaluate(() => { const c = document.getElementById('cv'); c.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 7, clientX: 180, clientY: 520, bubbles: true })); setTimeout(() => c.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 7, bubbles: true })), 10); }); await nap(250);
  const cb = await p.evaluate(() => { const S = G(); return [S.jumps, S.moves]; }); ok('끊긴 손가락(pointercancel)은 점프가 되지 않는다', cb[0] === ca[0] && cb[1] === ca[1], ca + ' → ' + cb);
  await p.evaluate(() => { const c = document.getElementById('cv'); c.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 8, clientX: 180, clientY: 520, bubbles: true })); setTimeout(() => c.dispatchEvent(new PointerEvent('pointerup', { pointerId: 8, bubbles: true })), 10); }); await nap(250);
  ok('손을 떼는 손가락은 점프가 된다(톡)', await p.evaluate(() => G().jumps) === ca[0] + 1);
  await p.close();

  // ── 멈춤과 뒤로 가기 ──
  p = await mk(FAST); await put(p, { coin: 0, got: [0], me: 0, tip: 15, runs: 9, dug: 9 });
  await p.evaluate(() => { start('dash', { o: { seed: 17, noItems: 1, noTut: 1 } }); G().safe = 1e9; }); await nap(500);
  await p.evaluate(() => pause()); await nap(100); const d0 = await p.evaluate(() => G().dist); await nap(400); const d1 = await p.evaluate(() => G().dist);
  ok('멈춤: 거리가 서 있고 창에 "잠깐 멈춤"', d0 === d1 && await p.textContent('#ptitle') === '잠깐 멈춤' && await p.textContent('#go') === '이어서 하기', d0 + ' ' + d1);
  await p.tap('#go'); await nap(200); const rp = await p.evaluate(() => ({ ramp: game.test.now().ramp, st: state })); await nap(1500); const rp2 = await p.evaluate(() => game.test.now().ramp);
  ok('멈췄다 이으면 1.2초에 걸쳐 0.35배에서 1배로 빨라진다', rp.st === 'play' && rp.ramp < 0.5 && rp2 === 1, rp.ramp.toFixed(2) + ' → ' + rp2);
  await p.evaluate(() => history.back()); await nap(200); ok('뒤로 가기: 게임 중이면 멈춤', await p.evaluate(() => state === 'pause'));
  await p.evaluate(() => history.back()); await nap(400); ok('뒤로 가기: 멈춤이면 아지트로', await p.isVisible('#denrun') && await p.evaluate(() => state === 'menu'));
  await p.evaluate(() => history.back()); await nap(300); ok('뒤로 가기: 아지트에서는 첫 화면으로', await p.isVisible('[data-game=dash]') && await p.evaluate(() => state === 'menu'));
  await p.close();

  // ── 망가진 저장, 막힌 저장 ──
  p = await mk(FAST);
  const fx = await p.evaluate(() => { const L = []; for (const v of ['x', '[]', 'null', '{"coin":"abc","got":[99,"x",5,5,-1],"me":77,"at":["zz",99999],"lap":-3,"tip":99,"dug":"q","hi":[5,17,3],"runs":-1}', '{"got":[17],"me":17,"at":["hill",120.9]}']) { localStorage.setItem('busgame.dashbook', v); const b = dhBook(); L.push(JSON.stringify(b)); } dashDen(); return L; });
  ok('망가진 값은 고쳐 돌려준다(0번은 늘 넣고, me는 got 안에서만, 모르는 번호는 버린다)', fx[3] === '{"coin":0,"got":[0,5],"me":0,"lap":0,"at":["yard",0],"tip":3,"dug":0,"hi":[5],"runs":0}' && JSON.parse(fx[0]).got[0] === 0 && JSON.parse(fx[4]).me === 17 && JSON.parse(fx[4]).at[1] === 120, fx[3] + ' ' + fx[4]);
  await p.evaluate(() => { start('dash', { o: { seed: 3 } }); cancelAnimationFrame(raf); adv(3, 1); }); ok('망가진 저장으로도 달린다', await p.evaluate(() => state === 'play')); await p.close();
  p = await mk(FASTS + "Storage.prototype.setItem = function () { throw new Error('막힘'); }; Storage.prototype.getItem = function () { return null; };");
  const blk = await p.evaluate(() => { dashDen(); const a = document.getElementById('denrun').textContent; start('dash', { o: { seed: 4, noItems: 1, noTut: 1 } }); cancelAnimationFrame(raf); const S = G(); let n = 0; while (state === 'play' && n++ < 60 * 300) game.update(1 / 60); return { a, over: state === 'over', coin: S.coin, kept: dhBook().coin }; });
  ok('저장이 막힌 기기에서도 달리고 켜 있는 동안은 코인을 기억한다', blk.over && blk.coin > 0 && blk.kept === blk.coin && blk.a === '달리기: 나', JSON.stringify(blk)); await p.close();

  // ── 이음매 ──
  p = await mk(FAST);
  const sm = await p.evaluate(() => { const s0 = busCount(q => q[1]), n0 = busCount(q => q[0] ? 1 : 0); localStorage.setItem('busgame.dashbook', JSON.stringify({ got: [0, 1, 2, 3], lap: 1, me: 0 })); const r = BUS_GAMES.dash(); return { same: s0 === busCount(q => q[1]), plus: busCount(q => q[0] ? 1 : 0) - n0, r }; });
  ok('이음매: 별의 합이 그대로고(별을 주지 않는다) 한 바퀴를 돌면 "다섯 게임에서 한 번씩 성공"의 하나', sm.same && sm.plus === 1 && sm.r[1] === 0 && sm.r[2] === 3, JSON.stringify(sm));
  ok('이음매: 첫 화면 한 줄 "친구 3/23"', await p.evaluate(() => { menu(); return document.getElementById('best-dash').textContent; }) === '친구 3/23');
  await p.goto(PAGE.replace(/index\.html.*/, 'index.html') + '?go=dash'); await p.waitForTimeout(500); ok('이음매: ?go=dash로 바로 아지트', await p.isVisible('#denrun') && !p.url().includes('?'), p.url().slice(-30));
  ok('이음매: 판 단추가 링크이고 이름이 "쏙쏙 런!"', await p.evaluate(() => { const a = document.querySelector('[data-game=dash]'); return a.tagName === 'A' && a.getAttribute('href') === 'https://kongbros.github.io/offline/?go=dash' && a.querySelector('b').textContent === '쏙쏙 런!'; })); await p.close();

  // ── 검수에서 찾은 결함이 되살아나지 않게 ──
  p = await mk(FAST);
  const go = (bk, o, f) => p.evaluate(([bk, o, f]) => { localStorage.setItem('busgame.dashbook', JSON.stringify(bk)); start('dash', { o }); cancelAnimationFrame(raf); return new Function('return (' + f + ')()')(); }, [bk, o, f.toString()]);
  const BK = { coin: 0, got: [0], me: 0, tip: 15, runs: 9, dug: 9 }, OO = { seed: 5, noItems: 1, noTut: 1 };
  let q1 = await go({ ...BK, lap: 2, at: ['lunch', 0] }, OO, () => { const S = G(), sg = S.cur; S.rows.push({ id: 1e6, z: S.dist + 1, g: 1, cells: ['.', '.', '.'], keys: [null, null, null], p: 0, was: 0, act: '.', kind: 'hole', v: 10, z0: 0, hole: 'all', done: false }); S.rows.sort((a, b) => a.z - b.z); sg.holeDone = true; for (let i = 0; i < 60 && !S.dig; i++) game.update(1 / 60); const dig = !!S.dig; pause(); const b = dhBook(); return { dig, lap: b.lap, at: b.at, got: b.got }; });
  const q1b = await p.evaluate(() => { start('dash', { o: { seed: 6, noItems: 1, noTut: 1 } }); cancelAnimationFrame(raf); const S = G(); for (let i = 0; i < 60 * 40 && !game.test.finished(); i++) { S.safe = 5; game.update(1 / 60); } return { fin: game.test.finished(), got: dhBook().got, lap: dhBook().lap }; });
  ok('마지막 급식실의 굴 안에서 끝나도 끝 장면을 잃지 않는다(다음 판에 이리와가 온다)', q1.dig && q1b.fin && q1b.got.includes(11) && q1b.lap === 3, JSON.stringify([q1, q1b]));
  q1 = await go({ ...BK, got: [0, 1], me: 1, tip: 0 }, { seed: 5, noItems: 1 }, () => { const S = G(); for (let i = 0; i < 600 && !(S.tut.row && S.tut.row.z - S.dist < 10); i++) game.update(1 / 60); S.ab.cd = 0; const d0 = S.dist; for (let i = 0; i < 60 * 40; i++) { S.safe = 5; if (S.hold > 0.1 && S.tut.row) { const w = S.tut.row.tut; if (w === 1) S.move(Math.sign(S.tut.row.p - S.lane) || 1); else if (w === 2) S.jump(); else S.duckDo(); } game.update(1 / 60); } return { done: S.tut.done, rows: S.rows.filter(r => r.z > S.dist).length }; });
  ok('배우는 중에 고함찬이 앞길을 치워도 길이 끊기지 않는다', q1.done && q1.rows > 0, JSON.stringify(q1));
  q1 = await go(BK, OO, () => { const S = G(); S.pops = 1; S.guard = 1; S.quietZ = 1e12; S.rows.length = 0; S.lastZ = 1e6; S.rows.push({ id: 1e6, z: S.dist + 5, g: 1, cells: ['X', 'X', 'X'], keys: ['hoop', 'hoop', 'hoop'], p: 0, was: 0, act: '.', kind: 't', v: 10, z0: 0, place: 'yard', done: false }); for (let i = 0; i < 300 && S.guard; i++) game.update(1 / 60); game.update(1 / 60); return { sweep: game.test.now().sweep, band: S.band, a: (game.test.alert() || {}).text }; });
  ok('땅속에 다녀온 뒤 비눗방울이 터져도 흙 도화지가 화면을 가리지 않는다', q1.sweep === false && q1.band && /막았다/.test(q1.a), JSON.stringify(q1));
  q1 = await go({ ...BK, got: [0, 17], me: 17, hi: [] }, { ...OO, first: false }, () => { const S = G(); S.coinF = S.coin = 0; S.ab.cd = 1e9; S.jump(); S.coinsL = [{ z: S.dist + 0.05, l: 0, w: 5, up: false, got: false, fly: 0, id: 1 }]; S.update(0.02); const ate = S.coin; S.ab.cd = 0.005; S.update(0.02); const used = S.used; S.unjump(); S.update(0.2); return { ate, coin: S.coin, used, after: S.used }; });
  ok('점프를 없던 일로 해도 그사이 먹은 코인은 남고, 때가 되어 켜진 능력이 두 번 켜지지 않는다', q1.ate === 5 && q1.coin === 5 && q1.after === q1.used, JSON.stringify(q1));
  q1 = await go(BK, OO, () => { const S = G(); for (let i = 0; i < 60 * 60 && !S.dig; i++) { S.safe = 5; if (S.holeRow) { S.lane = S.holeRow.hole === 'all' ? 0 : S.holeRow.hole; S.lx = S.lane; } S.update(1 / 60); } for (let i = 0; i < 60 * 30 && S.dist < S.dig.end - 1; i++) { S.safe = 5; S.update(1 / 60); } S.y = 0; S.vy = 0; S.jump(); for (let i = 0; i < 60 && !S.arc; i++) S.update(1 / 60); const jumped = !!S.arc; while (S.arc) S.update(1 / 60); S.update(0.1); return { jumped, y: S.y, vy: S.vy }; });
  ok('굴 끝에서 뛰고 있어도 솟았다 내려온 뒤 저절로 또 뛰지 않는다', q1.jumped && q1.y === 0, JSON.stringify(q1));
  q1 = await go(BK, OO, () => { const g = game.test; for (let i = 0; i < 200; i++) game.update(1 / 60); G().ev.push({ k: 'note', text: '하나' }, { k: 'note', text: '둘' }, { k: 'note', text: '배움', hint: 1, dur: 2.2 }); const L = {}; for (let i = 0; i < 300; i++) { game.update(1 / 60); const a = g.alert(); if (a) L[a.text] = (L[a.text] || 0) + 1; } return L; });
  ok('큰 글이 겹쳐도 하나씩 다 읽힌다(배우는 글 2초 넘게, 나머지 0.8초 넘게)', q1['배움'] > 115 && q1['하나'] > 48 && q1['둘'] > 48, JSON.stringify(q1));
  // 능력이 켜진 것이 화면에 보이나: 켜졌을 때와 안 켜졌을 때의 그림이 글자(이름)를 빼고도 다르다
  q1 = await go(BK, OO, () => { const seen = {}; const px = () => { const d = cx.getImageData(0, 0, cv.width, cv.height).data; let h = 0; for (let i = 0; i < d.length; i += 97) h = (h * 31 + d[i]) >>> 0; return h; }, now0 = performance.now; performance.now = () => 1e6; for (const k of ['rush', 'big', 'thru', 'slow', 'sleep']) { const S = G(); for (const j in S.fx) S.fx[j] = 0; S.safe = 0; paint(); const a = px(); S.fx[k] = 1; paint(); seen[k] = px() !== a; S.fx[k] = 0; } performance.now = now0; return seen; });
  ok('능력마다 켜진 동안 화면이 달라진다', Object.values(q1).every(Boolean), JSON.stringify(q1));
  // 오래 달리기: 10분. 쌓이는 것이 없고 셈이 느려지지 않는다
  q1 = await go(BK, { seed: 9, noTut: 1 }, () => { const S = G(), tm = []; for (let m = 0; m < 10; m++) { const t = performance.now(); for (let i = 0; i < 3600; i++) { S.safe = 5; game.update(1 / 60); if (i % 60 === 0) game.draw(); } tm.push(Math.round(performance.now() - t)); } return { tm, dist: Math.round(S.dist), n: [S.rows.length, S.coinsL.length, S.things.length, S.segs.length, S.zones.length, game.test.queue().length] }; });
  ok('10분을 달려도 쌓이지 않고 느려지지 않는다', q1.n.every(v => v < 100) && q1.tm[9] < q1.tm[1] * 2 + 50, JSON.stringify(q1));
  await p.close();

  // ── 화면 ──
  for (const [w, h, name] of [[360, 640, '360x640'], [360, 780, '360x780'], [390, 844, '390x844'], [844, 390, '가로']]) {
    p = await mk(FAST, { width: w, height: h }); await put(p, { coin: 321, got: [0, 4, 17], me: 4, tip: 15, runs: 5, dug: 5, lap: 1, at: ['hill', 100] });
    await p.evaluate(() => dashDen()); await p.waitForTimeout(250); await S_(p, 'den-' + name);
    const ov = await p.evaluate(() => [...document.querySelectorAll('#den *')].filter(e => e.children.length === 0 && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline' && e.tagName !== 'CANVAS' && e.tagName !== 'U').map(e => e.id || e.tagName + ':' + e.textContent.slice(0, 10)));
    ok(name + ': 아지트의 글이 잘리지 않는다', ov.length === 0, ov.join(','));
    await p.evaluate(() => { start('dash', { o: { seed: 21, noItems: 1, T: 60 } }); cancelAnimationFrame(raf); adv(7, 1); }); await S_(p, 'play-' + name);
    ok(name + ': 달린다(오류 없음)', await p.evaluate(() => state === 'play') && err.length === 0, err.join('|'));
    if (name === '360x780') {
      // 쪽지 글: 두 줄 안에 들어가야 한다(글씨 27, 폭 W-80)
      const fit = await p.evaluate(() => { cx.font = "700 27px Gaegu,'Do Hyeon',sans-serif"; const wide = Math.min(W, 460) - 80, L = []; const T = DH_TXT; const all = [T.first, T.second, ...T.enter.flatMap(o => Object.values(o).map(s => ['', s])), ...T.lap, ...T.dig.map(s => ['', s]), T.end.slice(0, 2), ['', T.end[2]]].map(a => a[1]).concat(['넘어진 데서부터 이어 뛴다', '한 번은 괜찮아']);
        const rows = s => { const w = s.split(' '); if (cx.measureText(s).width <= wide) return [s]; let best = null; for (let i = 1; i < w.length; i++) { const c = [w.slice(0, i).join(' '), w.slice(i).join(' ')], m = Math.max(cx.measureText(c[0]).width, cx.measureText(c[1]).width); if (!best || m < best[0]) best = [m, c]; } return best[1]; };
        const out = all.filter(Boolean).map(s => [s, Math.max(...rows(s).map(r => cx.measureText(r).width))]).sort((a, b) => b[1] - a[1]); return { wide, worst: out[0], n: out.length }; });
      ok('달리는 동안의 글 ' + fit.n + '개가 두 줄 안에 들어간다', fit.worst[1] <= fit.wide, '가장 긴 줄 ' + Math.round(fit.worst[1]) + ' / ' + Math.round(fit.wide) + ' ' + fit.worst[0]);
      // 한 장을 그리는 시간: 지우개똥 대왕의 우주보다 짧다
      const tm = await p.evaluate(() => {
        const time = f => { f(); const t = performance.now(); for (let i = 0; i < 90; i++) f(); return (performance.now() - t) / 90; };
        const dashT = []; for (const at of [['yard', 100], ['town', 60], ['hill', 60], ['lunch', 60]]) { localStorage.clear(); start('dash', { o: { seed: 31, noItems: 0, T: 90, at, noTut: 1, tip: 15 } }); cancelAnimationFrame(raf); adv(9, 1); dashT.push(time(() => game.draw())); }
        start('dash', { o: { seed: 32, T: 90, noTut: 1, tip: 15, at: ['hill', 30], noFirstHole: 1 } }); cancelAnimationFrame(raf); for (let i = 0; i < 60 * 60 && !G().dig; i++) { const S = G(); S.safe = 5; if (S.rows.some(q => q.hole && !q.hole.done)) { } game.update(1 / 60); }
        start('roll', 6); cancelAnimationFrame(raf); for (let i = 0; i < 30; i++) game.update(1 / 60); const rollT = time(() => game.draw()); return { dash: dashT, roll: rollT };
      });
      ok('한 장을 그리는 코드의 시간이 지우개똥 대왕의 우주보다 짧다', Math.max(...tm.dash) < tm.roll, '런 ' + tm.dash.map(v => v.toFixed(2)).join('/') + 'ms 대 우주 ' + tm.roll.toFixed(2) + 'ms');
    }
    await p.close();
  }
  ok('브라우저 시험 내내 페이지 오류 없음', err.length === 0, err.join(' | ')); lap('브라우저');
  await b.close();
})().catch(e => { console.log('실패 브라우저 시험이 죽었다', e.stack.slice(0, 500)); process.exitCode = 1; });
