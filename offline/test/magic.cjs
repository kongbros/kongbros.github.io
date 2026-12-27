// 달그락 마법학교: 획 읽기, 열두 밤을 봇으로 백 판 넘게, 진짜 터치, 저장, 밤새기, 화면 크기를 본다. 모두 "통과"여야 한다.
// 쓰기: PLAYWRIGHT=... node test/magic.cjs [판 수(기본 150)]   (약 5분)
const { chromium, devices, PAGE } = require('./lib.cjs');
const H = require('./magic-hand.cjs'), B = require('./magic-bot.cjs'), R = require('./magic-rule.cjs');
const ok = (n, v, x) => { console.log(v ? '통과' : '실패', n, x === undefined ? '' : x); if (!v) process.exitCode = 1; };
const NN = +process.argv[2] || 150, K = ['circle', 'line', 'zig', 'vee', 'spiral', 'tri', 'eight'];
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] }), err = [];
  const mk = async (keep, vp, blocked) => {
    const c = await b.newContext({ ...devices['Galaxy S9+'], viewport: vp || { width: 360, height: 780 } }), p = await c.newPage();
    p.on('pageerror', e => err.push(e.message));
    if (keep) await p.addInitScript(k => { if (!sessionStorage.once) { sessionStorage.once = 1; for (const n in k) localStorage.setItem('busgame.' + n, typeof k[n] === 'string' ? k[n] : JSON.stringify(k[n])); } }, keep);
    if (blocked) await p.addInitScript(() => { Storage.prototype.setItem = () => { throw new Error('막힘'); }; });
    await p.goto(PAGE); await p.waitForTimeout(1800); return p;   // 처음 열면 서비스 워커가 자리를 잡으며 한 번 다시 열 수 있다
  };
  let p = await mk();
  const NIGHTS = await p.evaluate(() => MG_NIGHTS.map(n => n.L));
  ok('열두 밤', NIGHTS.length === 12 && NIGHTS.every((L, i) => L.no === i));

  // ---- 읽기: 판에 나오는 무늬 묶음에서 셋을 띄워 놓고 고른다
  const pools = NIGHTS.map(L => L.m), setFor = k => { const P = H.pick(pools.filter(q => q.includes(k))), o = P.filter(q => q !== k).sort(() => H.R() - .5).slice(0, 2); return [new Set([k, ...o]), P]; };
  const verdict = (P, k, sec) => { const [on, pool] = setFor(k), v = R.mgChoose(R.mgRead(P), on, pool, sec || { star: 0, heart: 0 }, R.mgMeasure(P).size); return v === k ? 'ok' : v === '' ? 'none' : 'other'; };
  for (const [who, name, need] of [[0, '6학년', 99], [1, '3학년', 97], [2, '버스 탄 3학년', 94]]) {
    H.seed(100 + who); let good = 0, all = 0; const worst = [];
    for (const k of K) { let g = 0; for (let i = 0; i < 300; i++) if (verdict(H.draw(k, who), k) === 'ok') g++; good += g; all += 300; worst.push(k + ' ' + (g / 3).toFixed(0)); }
    ok('읽기 ' + name + ' ' + need + '% 이상', good / all * 100 >= need, (good / all * 100).toFixed(1) + '%  ' + worst.join(' '));
  }
  H.seed(7);
  const zig7 = () => H.finish(Array.from({ length: 8 }, (_, i) => [.5 + (i % 2 ? -.28 : .28), i / 7]), H.HAND[1], 1, 1.8, H.U(70, 140));
  const sp3 = () => H.finish(Array.from({ length: 90 }, (_, i) => { const q = i / 89, r = .5 * (.12 + .88 * q), a = q * 3 * 6.283; return [.5 + Math.cos(a) * r, .5 + Math.sin(a) * r]; }), H.HAND[1], 0, 1.8, H.U(70, 140));
  for (const [t, f, k] of [['일곱 토막 번개', zig7, 'zig'], ['세 바퀴 회오리', sp3, 'spiral']]) { let g = 0; for (let i = 0; i < 300; i++) if (verdict(f(), k) === 'ok') g++; ok(t + ' 95% 이상', g / 3 >= 95, (g / 3).toFixed(1) + '%'); }
  let scrib = 0; for (let i = 0; i < 1000; i++) { const k = H.pick(K); if (verdict(H.scrib(2, 1), k, { star: 1, heart: 1 }) === 'ok') scrib++; }
  ok('마구 문지른 획이 통하는 비율 25% 이하', scrib / 10 <= 25, (scrib / 10).toFixed(1) + '%');
  const t0 = Date.now(); for (let i = 0; i < 500; i++) R.mgRead(H.draw('circle', 1)); ok('한 획 읽는 데 1ms 아래', (Date.now() - t0) / 500 < 1, ((Date.now() - t0) / 500).toFixed(2) + 'ms');

  // ---- 판: 봇으로 열두 밤
  const W4 = ['6학년', '3학년', '버스3', '느린3'], rows = [];
  for (let i = 0; i < 12; i++) {
    const L = NIGHTS[i], r = {}; for (const w of W4) r[w] = B.many(L, w, 'safe', NN);
    const g6 = B.many(L, '6학년', 'greedy', NN, 7), blind = B.many(L, '3학년', 'blind', 300), one = B.many(L, '3학년', 'one', 60), scr = B.many(L, '6학년', 'scrib', 40), idle = B.many(L, '6학년', 'idle', 10);
    const row = { n: i + 1, bus: r['버스3'].win, slow: r['느린3'].win, six: r['6학년'].win, careful: r['6학년'].big(7), greedy: g6.big(7), blind: blind.win, one: one.win, scr: scr.win, idle: idle.win, stuck: W4.reduce((a, w) => a + r[w].stuck, 0) + g6.stuck, T: r['3학년'].T };
    rows.push(row); console.log('  ' + (i + 1) + '밤: 성공 버스 ' + row.bus.toFixed(0) + ' 느린 ' + row.slow.toFixed(0) + ' 6학년 ' + row.six.toFixed(0) + ' | 한 붓 7: 조심 ' + row.careful.toFixed(0) + ' 욕심 ' + row.greedy.toFixed(0) + ' | 안 봄 ' + row.blind.toFixed(0) + ' 한 모양 ' + row.one.toFixed(0) + ' 문지르기 ' + row.scr.toFixed(0) + ' 가만히 ' + row.idle.toFixed(0) + ' | 걸린 초 ' + row.T.toFixed(0));
  }
  ok('버스 탄 3학년이 모든 밤 90% 이상', rows.every(r => r.bus >= 90), rows.map(r => r.bus.toFixed(0)).join(' '));
  ok('느린 3학년 1~11밤 60%, 12밤 50% 이상', rows.every(r => r.slow >= (r.n === 12 ? 50 : 60)), rows.map(r => r.slow.toFixed(0)).join(' '));
  ok('안 보고 돌려 그리기는 둘째 밤부터 20% 이하', rows.slice(1).every(r => r.blind <= 20), rows.map(r => r.blind.toFixed(0)).join(' '));
  ok('한 모양만 그리기는 둘째 밤부터 0%', rows.slice(1).every(r => r.one === 0), rows.map(r => r.one.toFixed(0)).join(' '));
  ok('가만히 있으면 0%, 문지르기 20% 이하', rows.every(r => r.idle === 0 && r.scr <= 20), rows.map(r => r.scr.toFixed(0)).join(' '));
  ok('한 붓 7: 욕심 50% 이상이고 조심의 두 배(12밤은 1.7배)', rows.every(r => r.greedy >= 50 && r.greedy >= r.careful * (r.n === 12 ? 1.7 : 2)), rows.map(r => r.careful.toFixed(0) + '/' + r.greedy.toFixed(0)).join(' '));
  ok('끝나지 않는 판이 없다', rows.every(r => !r.stuck));

  // ---- 밤새기(봇): 쉬지 않는 6학년이 아침까지, 느린 3학년은 일찍 끝난다
  const odds = [['broom', .2], ['umb', .35], ['box', .22], ['pair', .2]], marks = Object.keys(R.MG_TEACH);
  const night = (w, how) => { const g = R.mgNight(Object.assign({ no: 11, n: 1e9, free: 1 }, R.mgHour(0, marks, odds)), 590), s = g.s, q = B.WHO[w]; let h = 0, busy = .6, act = null;
    while (s.t < R.MG_HOUR * 7) { const r = g.step(1 / 30); if (r < 0) return s.t / R.MG_HOUR; if (Math.floor(s.t / R.MG_HOUR) > h) { h++; if (h < 7) Object.assign(g.L, R.mgHour(h, marks, odds)); const i = s.bed.findIndex(v => !v); if (i >= 0) s.bed[i] = 1; }
      if (busy > 0) { busy -= 1 / 30; if (busy <= 0 && act) { let r2 = null; if (Math.random() < q.ok) r2 = g.cast(act.m, act.d); act = null; busy = q.rest * R.mgRnd(.7, 1.3) + (r2 && r2.loud ? g.L.jam : 0); } continue; }
      const size = R.mgRnd(...q.big); if (how === 'blind') { const m = R.mgPick(g.L.m); act = { m, d: { size, dir: [0, -1] } }; busy = B.DRAW[m] * q.slow; continue; }
      const see = g.up().filter(o => s.t - o.born > q.re && (o.k !== 'umb' || o.y > 340 || o.known || (o.known = (s.t - o.born) % 2.6 < .9))); if (!see.length) continue;
      const ur = o => o.y + (o.on ? 90 : 0) + (o.k === 'broom' ? 150 : 0) + (o.tie && o.tie.nap ? 260 : 0), low = see.reduce((a, c) => ur(c) > ur(a) ? c : a); let m = g.face(low); if (Math.random() < q.slip) m = R.mgPick(g.L.m);
      const a = R.mgRnd(0, 6.28); act = { m, d: { size, bends: 2, turns: 2, dir: [Math.cos(a), Math.sin(a)] } }; busy = (q.re * .5 + B.DRAW[m] * q.slow) * R.mgRnd(.85, 1.2); }
    return 7; };
  const med = L => L.sort((a, c) => a - c)[L.length >> 1], hrs = {};
  for (const w of W4) hrs[w] = Array.from({ length: 60 }, () => night(w, 'safe'));
  const six = hrs['6학년'].filter(v => v >= 7).length / 60 * 100, blindN = Array.from({ length: 30 }, () => night('6학년', 'blind'));
  ok('밤새기: 쉬지 않는 6학년 80% 이상이 아침까지', six >= 80, six.toFixed(0) + '%');
  ok('밤새기: 절반이 닿는 시각 3학년 2.5~5시, 느린 3학년은 더 일찍', med(hrs['3학년']) >= 2.5 && med(hrs['3학년']) <= 5 && med(hrs['느린3']) <= med(hrs['3학년']), W4.map(w => w + ' ' + med(hrs[w]).toFixed(1)).join(' '));
  ok('밤새기: 안 보고 그리면 자정을 못 넘긴다', med(blindN) < 2, med(blindN).toFixed(1));

  // ---- 진짜 터치: 읽히는지, 콕, 두 손가락, 멈춤, 뒤로 가기
  p = await mk(); const cd = await p.context().newCDPSession(p), T = (type, pts) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
  H.seed(77); let good = 0, all = 0; const bad = {};
  for (const k of K) for (let i = 0; i < 15; i++) {
    await p.evaluate(k => { if (state !== 'play') start('magic', 9); const s = game.test.s, o2 = ['circle', 'line', 'zig', 'vee', 'spiral', 'tri', 'eight'].filter(q => q !== k).sort(() => Math.random() - .5);
      s.left = 0; s.boss = { gone: 1 }; s.over = 0; s.jam = 0; s.z = 0; s.bed = [1, 1, 1]; s.o = [k, o2[0], o2[1]].map((m, j) => ({ id: ++s.id, k: 'n', m: [m], x: 90 + j * 100, y: 200 + j * 30, sp: 1, born: s.t, on: 0 })); game.test.last = null; }, k);
    const P = H.draw(k, 2, H.U(62, 140)), x0 = Math.min(...P.map(q => q[0])), x1 = Math.max(...P.map(q => q[0])), y0 = Math.min(...P.map(q => q[1])), y1 = Math.max(...P.map(q => q[1]));
    const L = P.map(q => [200 + q[0] - (x0 + x1) / 2, 655 + q[1] - (y0 + y1) / 2, 1]); const t0 = Date.now();
    await T('touchStart', [L[0]]); for (let j = 1; j < L.length; j++) { const w = t0 + j * 16.7 - Date.now(); if (w > 0) await new Promise(r => setTimeout(r, w)); await T('touchMove', [L[j]]); } await T('touchEnd', []); await p.waitForTimeout(30);
    const r = await p.evaluate(() => game.test.last && game.test.last.k); all++; if (r === k) good++; else { const key = k + '→' + (r || '못 읽음'); bad[key] = (bad[key] || 0) + 1; }
  }
  ok('진짜 터치로 버스 탄 3학년 손 92% 이상', good / all * 100 >= 92, good + '/' + all + ' ' + JSON.stringify(bad));
  ok('손을 쓰는 동안 화면 오류 없음', !err.length, err[0]);
  p = await mk(); await p.evaluate(() => { start('magic', 0); const s = game.test.s; s.o = [{ id: 99, k: 'bell', m: ['dot'], x: 200, y: 300, sp: 1, born: 0, on: 0 }]; s.left = 30; }); await p.touchscreen.tap(200, 700); await p.waitForTimeout(100);
  ok('작은 종은 콕 찍으면 잔다', await p.evaluate(() => game.test.s.tapped === 1 && !game.test.s.o.some(o => o.id === 99)));
  const cdp2 = await p.context().newCDPSession(p), T2 = (type, pts) => cdp2.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
  await T2('touchStart', [[150, 650, 1]]); await T2('touchMove', [[170, 660, 1]]); await T2('touchStart', [[170, 660, 1], [250, 650, 2]]); await T2('touchMove', [[190, 670, 1], [260, 660, 2]]); await T2('touchEnd', []); await p.waitForTimeout(100);
  ok('두 손가락을 대도 멈추지 않는다', await p.evaluate(() => state === 'play') && !err.length, err[0]);
  await p.evaluate(() => { cancelAnimationFrame(raf); for (let i = 0; i < 120; i++) step(1 / 60); }); const c0 = await p.evaluate(() => game.test.s.casts);
  await p.evaluate(() => { game.down(100, 700); for (let i = 0; i < 20; i++) game.move(100 + i * 5, 700 - i * 4); pause(); resume(); });
  ok('그리다가 멈추면 획을 버린다', await p.evaluate(() => game.test.s.casts) === c0);
  await p.evaluate(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); history.back(); }); await p.waitForTimeout(200);
  ok('뒤로 가기는 멈춤', await p.evaluate(() => state === 'pause' || state === 'menu'));

  // ---- 끝까지: 열두 밤을 진짜 획 읽기를 거쳐 이기고, 결과창과 저장을 본다
  H.seed(3); const bank = {}; for (const k of [...K, 'star', 'heart']) bank[k] = Array.from({ length: 12 }, () => H.draw(k, 1, H.U(80, 130)));
  const TOOLS = bank => { window.mgPlay = (no, sec, lazy) => { start('magic', no); cancelAnimationFrame(raf); const keep = paint; paint = () => {}; let n = 0, next = .8, t = 0;
    const stroke = (m, P) => { const x0 = Math.min(...P.map(q => q[0])), x1 = Math.max(...P.map(q => q[0])), y0 = Math.min(...P.map(q => q[1])), y1 = Math.max(...P.map(q => q[1])), L = P.map(q => [q[0] - (x0 + x1) / 2 + 195, q[1] - (y0 + y1) / 2 + 700]); game.down(...L[0]); for (const q of L) game.move(...q); game.up(); };
    while (state === 'play' && t < sec) { step(1 / 60); t += 1 / 60; if (lazy || t < next) continue; const T = game.test, g = T.g;
      if (T.state().won) { if (no === 11) stroke('zig', bank.zig[0]); next = t + .5; continue; }
      const L = g.up().filter(o => g.face(o)); if (!L.length) { next = t + .2; continue; } const u = o => o.y + (o.on ? 90 : 0) + (o.k === 'clock' ? 250 : 0) + (o.tie && o.tie.nap ? 260 : 0), o = L.sort((a, c) => u(c) - u(a))[0], m = g.face(o);
      if (m === 'dot') { game.down(200, 700); game.up(); next = t + .3; } else { stroke(m, bank[m][n++ % 12]); next = t + .75; } }
    paint = keep; return { state, t: +t.toFixed(1) }; }; };
  p = await mk(); await p.evaluate(TOOLS, bank); const told = [];
  for (let no = 0; no < 12; no++) {
    let r; for (let k = 0; k < 3; k++) { await p.evaluate(n => mgPlay(n, 160), no); await p.waitForTimeout(900); r = await p.evaluate(() => ({ title: $('ptitle').textContent, say: $('psay').textContent, go: $('go').textContent })); if (!/깨 버렸다/.test(r.title)) break; }
    told.push(r.title + ' | ' + r.say); if (no < 11) ok((no + 1) + '밤을 이긴다', /조용!$/.test(r.title) && await p.evaluate(n => mgBook().s[n] & 1, no), r.title); }
  ok('열둘째 밤은 졸업', /졸업했다!/.test(told[11]) && /지각이다/.test(told[11]), told[11]);
  ok('졸업한 뒤 노란 단추는 밤새기', await p.evaluate(() => { const was = [$('go').textContent, $('again').hidden ? '' : $('again').textContent].join(' / '); goAct(); const r = was === '밤새기 / 이 밤 다시' && state === 'play' && name === 'magic' && arg === -1; cancelAnimationFrame(raf); return r; }));
  ok('못 잔 까닭이 결과창에 나온다', told[0].includes('우유갑: 내일이 유통 기한이라') && told[8].includes('상자: 자기 안에'), told[8]);
  ok('열두 밤이 모두 별 하나 이상', await p.evaluate(() => mgStars(mgBook()) >= 12 && mgBook().s.every(m => m & 1)));
  ok('끝나는 순간 저장: 손님이 잠든 직후 나가도 남는다', await (async () => {
    await p.evaluate(() => { localStorage.clear(); start('magic', 0); cancelAnimationFrame(raf); const s = game.test.s; s.left = 0; s.o = []; for (let i = 0; i < 400 && !s.boss; i++) step(1 / 60); s.o = s.o.filter(o => o.k === 'guest'); const g = game.test.g; for (let i = 0; i < 4; i++) { const o = g.up()[0]; if (o) g.cast(g.face(o), { size: 90, seen: new Set() }); } for (let i = 0; i < 3; i++) step(1 / 60); menu(); });
    return await p.evaluate(() => (mgBook().s[0] & 1) === 1);
  })());

  // ---- 지기, 넘어가기, 밤새기와 이어 하기
  p = await mk(); await p.evaluate(TOOLS, bank); const lose = no => p.evaluate(no => { start('magic', no); cancelAnimationFrame(raf); const k = paint; paint = () => {}; for (let i = 0; i < 60 * 200 && state === 'play'; i++) step(1 / 60); paint = k; paint(); }, no);
  const see = () => p.evaluate(() => [$('ptitle').textContent, $('psay').textContent, $('pnote').textContent, $('again').hidden ? '' : $('again').textContent, $('go').hidden ? '' : $('go').textContent].join(' | '));
  let last = ''; for (let k = 0; k < 3; k++) { await lose(0); await p.waitForTimeout(900); last = await see(); if (k === 0) ok('지면 까닭 한마디', /^다 깨 버렸다 \| .+\./.test(last), last); }
  ok('세 번 지면 넘어가기', last.includes('너구리가 뒷문을 열어 주었다') && last.includes('다음 밤으로'), last);
  await p.evaluate(() => { save.set('magicbook', JSON.stringify({ s: Array(12).fill(1) })); nightBook(); });
  let r2 = await p.evaluate(() => mgPlay(-1, 80)); const mid = await p.evaluate(() => { const n = mgBook().night; lobby(); return [n && n.h, $('allnight').textContent]; });
  ok('밤새기를 두 시간 넘기고 나가면 이어 하기가 남는다', mid[0] >= 2 && mid[1] === '이어서 밤새기: 새벽 ' + mid[0] + '시부터', JSON.stringify(mid));
  await lose(-2); await p.waitForTimeout(900);
  ok('이어 하다 지면 이어 하기가 지워진다', await p.evaluate(() => mgBook().night === null && /깨 버렸다/.test($('ptitle').textContent)), await see());
  await p.evaluate(() => { save.set('magicbook', JSON.stringify({ s: Array(12).fill(1) })); start('magic', -1); cancelAnimationFrame(raf); const g = game.test.g; g.L.m = ['line']; for (let i = 0; i < 35 * 60 * 7 + 500 && state === 'play'; i++) { step(1 / 60); const s = g.s; s.bed = [1, 1, 1]; s.o = []; } });
  await p.waitForTimeout(900); ok('아침 7시에 해가 뜨고 끝난다', await p.evaluate(() => $('ptitle').textContent === '해가 떴다!' && $('pscore').textContent.includes('아침 7시') && $('psay').textContent === '밤을 새웠다. 교장 선생님은 끝까지 주무셨다.'), await see());

  // ---- 검수가 찾은 것: 깬 친구가 눈에 보인다, 본보기가 늘 화면에 있다, 첫 밤에 콕만 해도 30초는 기다린다, 하트
  p = await mk();
  const wk = await p.evaluate(() => { start('magic', 1); cancelAnimationFrame(raf); const t = game.test; for (let i = 0; i < 240; i++) step(1 / 60); let n = 0; for (let k = 0; k < 4 && state === 'play'; k++) { t.g.s.wait = 99; t.g.cast('vee', { seen: new Set() }); for (let i = 0; i < 100; i++) step(1 / 60); n++; } const L = t.look(), s = t.s; return { n, bed: s.bed.join(''), look: L.map(v => v > 0 ? 1 : 0).join('') }; });
  ok('헛주문으로 깬 친구는 화면에서도 깬 모습으로 나온다', wk.bed.split('').every((b, i) => b === '1' || wk.look[i] === '1') && wk.bed !== '111', JSON.stringify(wk));
  const shown = await p.evaluate(() => { let bad = 0, first = 0, N = 30, frames = 0, none = 0; for (let sd = 1; sd <= N; sd++) { start('magic', 1); cancelAnimationFrame(raf); const g = game.test.g, s = g.s, m = g.L.m[0]; for (let i = 0; i < 60 * 10; i++) { step(1 / 60); if (i % 6) continue; const u = g.up(); if (!u.length) continue; frames++; if (!u.some(o => g.face(o) === m && o.k !== 'bell')) none++; if (!first && u.length) { first = 1; } } } return [none, frames]; });
  ok('둘째 밤: 본보기 무늬가 화면에 있는 때가 많다(10초 동안 없는 때 25% 이하)', shown[0] / shown[1] <= .25, (shown[0] / shown[1] * 100).toFixed(1) + '%');
  const idle1 = await p.evaluate(() => { start('magic', 0); cancelAnimationFrame(raf); const s = game.test.s; let tapN = 0; for (let i = 0; i < 60 * 29; i++) { step(1 / 60); if (i % 54 === 0 && state === 'play') { game.down(195, 600); game.up(); tapN++; } } return { state, bed: s.bed.join(''), big: s.big, tapN }; });
  ok('첫 밤: 콕만 눌러도 30초는 아무도 안 깬다', idle1.state === 'play' && idle1.bed === '111', JSON.stringify(idle1));
  const idle0 = await p.evaluate(() => { start('magic', 0); cancelAnimationFrame(raf); const s = game.test.s; for (let i = 0; i < 60 * 28; i++) step(1 / 60); return { state, bed: s.bed.join('') }; });
  ok('첫 밤: 가만히 있어도 28초까지는 아무도 안 깬다', idle0.state === 'play' && idle0.bed === '111', JSON.stringify(idle0));
  const hush = await p.evaluate(() => { start('magic', 1); cancelAnimationFrame(raf); const t = game.test, s = t.s; for (let i = 0; i < 240; i++) step(1 / 60); s.wait = 99; const r = t.g.cast('heart', {}); const st = [s.hush > 11.9, s.bed.join('')]; for (let k = 0; k < 4; k++) { s.deaf = 0; s.z = 1; t.g.cast('vee', { seen: new Set() }); for (let i = 0; i < 60; i++) step(1 / 60); } const mid = s.bed.join(''); for (let i = 0; i < 60 * 12; i++) step(1 / 60); return { r: !!r && r.secret === 2, st, mid, after: s.hush }; });
  ok('하트: 12초 동안 아무도 안 깨고 다시 쓰지 못한다', hush.r && hush.st[0] && hush.mid === '111' && hush.after === 0, JSON.stringify(hush));

  // ---- 저장: 망가진 값 다섯 가지, 막힌 기기
  for (const v of ['{', 'null', '[]', '{"s":"x","pen":99,"sec":9,"night":{"h":"a"}}', '{"s":[9,-1,"b",null,2.7],"big":"x","night":{"h":3,"bed":"no"}}']) {
    const q = await mk({ magicbook: v }); ok('망가진 저장값 ' + v, await q.evaluate(() => { nightBook(); const k = mgBook(); start('magic', 0); step(1 / 60); const good = k.s.length === 12 && k.s.every(m => m >= 0 && m <= 7 && Number.isInteger(m)) && k.pen >= 0 && k.pen < MG_STICK.length && k.sec <= 3 && !k.night; menu(); return good; })); await q.context().close(); }
  const blk = await mk(null, null, true); await blk.evaluate(TOOLS, bank); await blk.evaluate(() => mgPlay(0, 90)); await blk.waitForTimeout(900);
  ok('저장이 막힌 기기에서도 한 밤이 끝난다', await blk.evaluate(() => /조용!|깨 버렸다/.test($('ptitle').textContent)) && await blk.evaluate(() => { nightBook(); return document.querySelectorAll('#windows button').length === 12; }));

  // ---- 글이 360px에서 안 잘리는지, 화면 네 크기, 그리기 무게
  const fit = await p.evaluate(() => { cx.font = '21px Gaegu'; const half = t => { const w = cx.measureText(t).width; if (w <= 250) return w; const m = [...t].map((c, i) => c === ' ' ? i : -1).filter(i => i > 0).sort((u, v) => Math.abs(u - t.length / 2) - Math.abs(v - t.length / 2))[0]; return Math.max(cx.measureText(t.slice(0, m)).width, cx.measureText(t.slice(m + 1)).width); }; return Math.max(...MG_NIGHTS.map(N => 104 + 26 + half(N.say)), ...MG_CATCH.map(c => 130 + half(c.w))); });
  ok('말풍선은 칸 가로 390 안에 든다(긴 말은 두 줄)', fit < 380, fit.toFixed(0) + 'px');
  p = await mk(); await p.evaluate(() => { start('magic', 8); cancelAnimationFrame(raf); end('아홉째 밤, 창고 조용!', { win: 1, say: MG_NIGHTS[8].who + ': ' + MG_NIGHTS[8].why, stars: [1, 1, 1], tags: ['수업 끝', '셋 다 쿨쿨', '한 붓에 7'], next: 9, go: '다음 밤으로', redo: '이 밤 다시' }); }); await p.waitForTimeout(900);
  ok('가장 긴 결과 글이 안 잘린다', await p.evaluate(() => { const e = $('psay'), r = $('panel').getBoundingClientRect(); return e.scrollWidth <= e.clientWidth + 1 && r.bottom <= innerHeight && r.right <= innerWidth; }));
  for (const [w, h] of [[360, 640], [360, 780], [390, 844], [780, 360]]) {
    const q = await mk(null, { width: w, height: h }); await q.evaluate(TOOLS, bank); const e0 = err.length;
    const res = await q.evaluate(() => { mgPlay(3, 14); const out = game.test.g.up().every(o => o.x >= 0 && o.x <= 390); return [state, out, W, H]; }); await q.waitForTimeout(300);
    ok('화면 ' + w + '×' + h + ' 에서 돈다', e0 === err.length && res[1], JSON.stringify(res));
    if (w === 360 && h === 780) {
      const ms = await q.evaluate(() => { start('magic', 6); cancelAnimationFrame(raf); for (let i = 0; i < 60 * 12; i++) { step(1 / 60); if (game.test.s.o.length < 6 && game.test.s.left > 0) game.test.s.wait = 0; } let t = performance.now(); for (let i = 0; i < 120; i++) { game.update(1 / 60); paint(); } return [(performance.now() - t) / 120, game.test.s.o.length]; });
      ok('draw 한 번 평균 4ms 아래', ms[0] < 4, ms[0].toFixed(2) + 'ms (물건 ' + ms[1] + ')');
      await q.setViewportSize({ width: 780, height: 360 }); await q.waitForTimeout(250); const rot = await q.evaluate(() => { const was = state; if (state === 'pause') resume(); cancelAnimationFrame(raf); step(1 / 60); paint(); return [was, W > H]; });
      ok('회전해도 이어진다', rot[1] && !err.slice(e0).length, JSON.stringify(rot));
    }
    await q.context().close();
  }
  // 결과창을 연타해도 넘어가지 않는다
  p = await mk(); await p.evaluate(() => { start('magic', 0); cancelAnimationFrame(raf); end('시험', { win: 1, say: '한마디', next: 1, go: '다음 밤으로' }); }); await p.waitForFunction(() => !$('panel').hidden);
  await p.evaluate(() => { for (let i = 0; i < 6; i++) { $('go').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); $('go').click(); } }); ok('결과창 연타는 넘어가지 않는다', await p.evaluate(() => state === 'over'));
  ok('화면 오류 0', !err.length, err[0]);
  await b.close();
})();
