// 쌤 몰래 댄스: 열두 수업을 봇으로 돌려 난이도를 재고, 신호의 공평함·신남의 셈·터치·멈춤·저장·회전·화면 크기를 본다.
// 봇은 신호를 보고 react초 뒤에 떼고(miss 확률로 놓친다), 가짜에는 fool 확률로 속고, 다시 쓰기 시작하면 0.3초 뒤에 누른다. hold는 끝까지 버티다 그만큼 남기고 떼는 봇이다.
// N=<판 수>(기본 100), SHOTS=<폴더>를 주면 화면도 남긴다.
const { chromium, devices, PAGE } = require('./lib.cjs');
const N = +(process.env.N || 100), shots = process.env.SHOTS;
// 페이지 안에서 돌리는 도구
const TOOLS = `
  window.run = s => { for (let i = 0; i < Math.round(s * 60) && state === 'play'; i++) step(1 / 60); };
  window.open2 = no => { start('dance', no); cancelAnimationFrame(raf); };
  window.near = (a, sd) => { let s = 0; for (let i = 0; i < 6; i++) s += Math.random(); return a + (s - 3) * sd * 1.41; };
  window.play = (no, B) => {
    const E = end, P = paint; let won = null; paint = () => {}; end = () => { state = 'menu'; }; open2(no); puffs = [];
    const T = game.test; let key = '', plan = 9, since = 0, i = 0;
    for (; i < 60 * 300 && state === 'play'; i++) {
      const s = T.st(), soon = s.st === 'free' && s.len - s.at <= 1, now = (soon ? 'soon' : s.st) + s.turns + '/' + s.signs + '/' + s.fooled; if (s.won) { won = s; break; }
      if (now !== key) {
        key = now; since = 0; plan = 9; const seen = () => Math.max(0.15, near(B.react, B.sd));
        if ((s.st === 'sign' || soon) && Math.random() >= (B.miss || 0)) plan = B.hold ? 0.9 - near(B.hold, 0.04) : seen(); if (s.st === 'fake' && Math.random() < B.fool) plan = B.hold ? 0.6 : seen();
      }
      since += 1 / 60;
      if (B.mode === 'press') { if (!s.held) game.down(); } else if (B.mode === 'stuck') { if (!i) game.down(); }
      else if (B.mode === 'tap') { if (s.st === 'look' || s.st === 'bust' || s.st === 'sign' && s.at > 0.45) { if (s.held) game.up(); } else if (i % 30 === 0) game.down(); else if (i % 30 === 18) game.up(); }
      else if (B.mode !== 'still') { if (s.held) { if (s.st === 'bust' || since >= plan) game.up(); } else if ((s.st === 'write' || s.st === 'free' && !soon) && since > 0.3) game.down(); }
      step(1 / 60);
    }
    const s = T.st(), all = T.lesson().sec; end = E; paint = P; state = 'menu';
    return { win: !!won, used: won ? 1 - won.left / all : 1, hits: s.hits, half: !!won && won.left >= all / 2, days: s.days, sec: i / 60 };
  };`;
(async () => {
  const b = await chromium.launch({ channel: 'chrome' }), err = [], ok = (n, v, x) => { if (!v) process.exitCode = 1; console.log(v ? '통과' : '실패', n, x === undefined ? '' : x); };
  const mk = async (init, vp) => {
    const c = await b.newContext({ ...devices['Galaxy S9+'], viewport: vp || { width: 360, height: 780 } }), p = await c.newPage(); p.on('pageerror', e => err.push(e.stack.slice(0, 300)));
    if (init) await p.addInitScript(init); await p.goto(PAGE); await p.evaluate(TOOLS); return p;
  };
  const S = async (p, n) => { if (shots) await p.screenshot({ path: shots + '/' + n + '.png' }); };
  let p = await mk();

  // ── 난이도 ──
  const BOTS = {
    '조심 0.45초': { react: 0.45, sd: 0.06, fool: 0.5 }, '실수 10%': { react: 0.45, sd: 0.06, fool: 0.5, miss: 0.1 }, '실수 25%': { react: 0.45, sd: 0.06, fool: 0.5, miss: 0.25 },
    '느림 0.7초·10%': { react: 0.7, sd: 0.1, fool: 0.5, miss: 0.1 }, '버팀': { hold: 0.25, fool: 0 }, '늘 속음': { react: 0.45, sd: 0.06, fool: 1 }, '콕콕': { mode: 'tap' }, '누르기만': { mode: 'press' }, '안 뗌': { mode: 'stuck' }, '가만히': { mode: 'still' },
  };
  const rows = await p.evaluate(([BOTS, N]) => DC_LESSONS.map((L, no) => Object.fromEntries(Object.entries(BOTS).map(([k, B]) => { const R = Array.from({ length: N }, () => play(no, B)), a = f => R.reduce((x, r) => x + f(r), 0) / N; return [k, [a(r => r.win) * 100, a(r => r.used) * 100, a(r => r.hits), a(r => r.half) * 100]]; }))), [BOTS, N]);
  console.log('수업마다 ' + N + '판: 성공% (쓴 시간%, 들킨 횟수, 시간 별%)'); rows.forEach((r, i) => console.log(String(i + 1).padStart(2), Object.entries(r).map(([k, v]) => `${k} ${Math.round(v[0])}` + (v[0] ? `(${Math.round(v[1])},${v[2].toFixed(1)},${Math.round(v[3])})` : '')).join('  ')));
  const each = (k, f) => rows.every(r => f(r[k]));
  ok('조심스러운 봇은 모두 성공, 시간의 65%쯤', each('조심 0.45초', v => v[0] === 100 && v[1] > 58 && v[1] < 72)); ok('느린 봇도 70% 이상', each('느림 0.7초·10%', v => v[0] >= 70)); ok('늘 속는 봇 75% 이상', each('늘 속음', v => v[0] >= 75));
  ok('시간 별: 조심스러우면 거의 못 받고 버티면 대부분', each('조심 0.45초', v => v[3] <= 20) && each('버팀', v => v[3] >= 60)); ok('콕콕·누르기만·안 떼기·가만히는 못 깬다', ['콕콕', '누르기만', '안 뗌', '가만히'].every(k => each(k, v => v[0] <= 3)));   // 수학은 쓰는 시간이 길어 누르기만 해도 가끔(2%) 깬다

  // ── 신호는 공평한가 ──
  const fair = await p.evaluate(() => {
    const out = { sign: [], gap3: 0, soon: 0, honest: 0, frozen: 0, moving: 0, two: 0 }, P = paint; paint = () => {};
    for (let no = 0; no < 12; no++) for (let k = 0; k < 6; k++) {
      open2(no); const T = game.test; let last = 'write', t0 = 0, w = [], inkAt = 0, fake = 0, bust = -9, tm = 0; T.lesson().g0 = T.lesson().g;
      for (let i = 0; i < 60 * 48 && state === 'play'; i++) {
        const s = T.st(); tm += 1 / 60; if (k === 5 && !s.held && s.st === 'look' && i > 600 && bust < 0) { game.down(); }
        if (s.st !== last) {
          if (last === 'sign') out.sign.push(+(tm - t0).toFixed(2));
          if (last === 'write' && !fake) { const d = +(tm - t0).toFixed(3); if (no !== 6 && w.length > 2 && Math.abs(d - w[w.length - 1]) < 0.3 && Math.abs(w[w.length - 1] - w[w.length - 2]) < 0.3) out.gap3++; w.push(d); }
          if (last === 'bust') bust = tm; if (s.st === 'look' && tm - bust < 1.5 + 0.9 - 0.05 && bust > 0) out.soon++; if (s.st === 'fake' && bust > 0) out.honest++; if (s.st === 'look') { if (bust > 0) bust = -9; fake = 0; } if (s.st === 'fake') fake = 1;
          if (s.src === 0 && !T.lesson().kind) { if (last === 'sign') out.frozen += Math.abs(s.ink - inkAt) < 0.12 ? 0 : 1; if (last === 'fake') out.moving += Math.abs(s.ink - inkAt) > 0.5 ? 0 : 1; }
          if (last === 'free' && s.st !== 'look') out.two++; last = s.st; t0 = tm; inkAt = s.ink;
        }
        step(1 / 60);
      } state = 'menu';
    } paint = P; return out;
  });
  ok('신호는 모든 수업에서 0.9초', fair.sign.length > 300 && fair.sign.every(v => Math.abs(v - 0.9) < 0.035), fair.sign.length + '번, ' + Math.min(...fair.sign) + '~' + Math.max(...fair.sign) + '초');
  ok('진짜 신호에는 분필이 멈추고 가짜에는 움직인다', fair.frozen === 0 && fair.moving === 0, [fair.frozen, fair.moving].join('/')); ok('비슷한 간격이 세 번 이어지지 않는다', fair.gap3 === 0, fair.gap3); ok('들킨 뒤 1.5초는 안 돌아보고 다음 신호는 진짜', fair.soon === 0 && fair.honest === 0);

  // ── 신남과 떼는 때 ──
  const heat = await p.evaluate(() => {
    const go = (f, no = 4) => { open2(no); const T = game.test; T.go('write', 99); game.down(); run(3); const a = T.st(); return f(T, a); }, o = {};
    o.three = go((T, a) => a.lv === 3); o.early = go(T => { T.go('sign', 0.9); run(0.3); game.up(); return T.st().heat === 0; });
    o.close = go((T, a) => { T.go('sign', 0.9); run(0.7); const b = T.st().bar; game.up(); const s = T.st(); return s.lv === 3 && Math.abs(s.bar - b - 3) < 0.01; });
    o.late = go(T => { T.go('sign', 0.9); run(1.0); const s = T.st(); game.up(); return s.st === 'look' && T.st().lv === 3 && T.st().hits === 0; }); o.bust = go(T => { T.go('sign', 0.9); const b = T.st().bar; run(1.1); const s = T.st(); return s.hits === 1 && s.lives === 2 && s.st === 'bust' && !s.held; });
    o.fooled = go(T => { T.go('fake', 0.9); run(0.4); game.up(); return T.st().lv === 2; }); o.brave = go(T => { T.go('write', 0.02); T.set({ plan: 0 }); T.lesson().fake = 1; T.go('fake', 0.9); run(0.95); return T.st().lv === 3 && T.st().hits === 0; });
    o.quit = go(T => { game.up(); return T.st().heat === 0; }); o.keep = go(T => { T.go('sign', 0.9); run(0.7); game.up(); run(0.5); T.go('write', 99); game.down(); run(0.2); return T.st().lv === 3; });
    o.tap = (() => { open2(0); const T = game.test; T.go('look', 1); game.down(); run(0.08); game.up(); return T.st().hits === 0; })(); DC_LESSONS[4].fake = 0.45; return o;
  });
  ok('신남: 아슬하게 앉으면 그대로, 일찍 앉으면 처음부터, 속으면 한 칸', Object.values(heat).every(Boolean), Object.entries(heat).filter(e => !e[1]).map(e => e[0]).join(' '));

  // ── 처음 하는 수업에서만 한 줄 안내 ──
  const told = await p.evaluate(() => {
    const see = (no, f) => { open2(no); const T = game.test, L = [T.st().note]; if (f) f(T, L); state = 'menu'; return L.join(' > '); }, add = (T, L) => { const n = T.st().note; if (n && n !== L[L.length - 1]) L.push(n); }; localStorage.removeItem('busgame.dancebook');
    const first = see(0, (T, L) => { game.down(); for (let i = 0; i < 60 * 6.6; i++) { step(1 / 60); add(T, L); } }), fake = see(4, (T, L) => { for (const k of ['sign', 'fake']) { run(3.3); T.go('write', 0.02); if (k === 'fake') T.go('fake', 0.9); step(1 / 60); run(0.1); add(T, L); } }), pane = see(7, (T, L) => { T.go('write', 0.02); T.set({ plan: 1 }); run(0.1); add(T, L); });
    const idle = see(0, (T, L) => { for (let i = 0; i < 60 * 20; i++) { step(1 / 60); add(T, L); } game.down(); run(2); for (let i = 0; i < 60 * 3; i++) { step(1 / 60); add(T, L); } }); save.set('dancebook', JSON.stringify({ s: [1] })); return [first, fake, pane, see(0), idle];
  });
  ok('처음 하는 수업의 안내', told[0] === '누르고 있으면 춤 > 분필이 멈추면 손을 떼!' && told[1].startsWith('헛기침은 가짜다 > 분필이 멈추면 손을 떼!') && told[2] === '복도 창문으로 교장쌤도 지나간다 > 교장쌤이 멈추면 손을 떼!' && told[3] === '' && told[4].startsWith(told[0]), told.join(' / '));

  // ── 진짜 손가락 ──
  p = await mk(); await S(p, '0-첫화면'); await p.tap('[data-game=dance]'); await p.waitForTimeout(300); await S(p, '1-연습장'); ok('첫 수업만 열림', await p.evaluate(() => document.querySelectorAll('[data-lesson]:not(:disabled)').length === 1 && document.getElementById('danceday').disabled));
  await p.tap('[data-lesson="0"]'); await p.waitForTimeout(250); const cd = await p.context().newCDPSession(p), T = (type, pts) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) }), held = () => p.evaluate(() => game.test.st().held);
  // 헤드리스는 느리니 시간을 재지 않고 그렇게 되기를 기다린다
  const until = (up, on) => p.waitForFunction(([up, on]) => { const s = game.test.st(); return s.up === up && s.held === on; }, [up, on], { timeout: 4000 }).then(() => true, () => false);
  await T('touchStart', [[180, 690, 1]]); const h1 = await until(1, true); await S(p, '2-누름'); await T('touchEnd', []); const h2 = await until(0, false); ok('누르면 춤, 떼면 앉음', h1 && h2);
  await T('touchStart', [[180, 690, 1]]); await T('touchMove', [[200, 500, 1]]); await p.waitForTimeout(60); const slid = await held(); await T('touchStart', [[200, 500, 1], [90, 700, 2]]); await p.waitForTimeout(60); const both = await held(); await T('touchEnd', []); await p.waitForTimeout(60); ok('밀거나 손가락 둘을 대도 이어지고, 다 떼면 앉음', slid && both && !(await held()));
  // 누른 채 멈춤, 전화(blur), 뒤로 가기: 춤이 저절로 이어지지 않고 신남도 뺏기지 않는다
  for (const [n, f] of [['멈춤 단추', () => pause()], ['전화 옴', () => dispatchEvent(new Event('blur'))], ['뒤로 가기', () => history.back()]]) {
    await p.evaluate(() => { game.test.go('write', 99); }); await T('touchStart', [[180, 690, 1]]); await p.waitForTimeout(150); await p.evaluate(() => game.test.set({ heat: 3 })); await p.evaluate(f); await p.waitForTimeout(700); await T('touchEnd', []); await p.waitForTimeout(60);
    const a = await p.evaluate(() => [state, game.test.st().held, game.test.st().heat > 2.5]); await p.evaluate(() => { shownAt = 0; document.getElementById('go').click(); }); await p.waitForTimeout(200); ok(n + ' 뒤에 춤이 멈춤', a.join() === 'pause,false,true' && await p.evaluate(() => state === 'play' && !game.test.st().held), a.join());
  }
  const back = async () => { await p.evaluate(() => history.back()); await p.waitForTimeout(250); return p.evaluate(() => state + (document.getElementById('practice').hidden ? '' : ' 연습장') + (document.getElementById('menu').hidden ? '' : ' 첫화면')); };
  const seq = [await back(), await back(), await back()].join('>'); ok('뒤로 가기', seq === 'pause>menu 연습장>menu 첫화면', seq);

  // ── 끝과 저장 ──
  // 성공한 뒤에도 누르고 있던 손가락을 결과창 위에서 떼면, 단추를 누른 것이 아니다
  await p.evaluate(() => { localStorage.clear(); start('dance', 0); }); await T('touchStart', [[180, 690, 1]]); await p.waitForTimeout(200); await p.evaluate(() => { cancelAnimationFrame(raf); run(0.5); game.test.fill(100); run(3); }); await p.waitForTimeout(1600); await T('touchEnd', []); await p.waitForTimeout(100); ok('누른 채 끝나도 결과창이 남음', await p.evaluate(() => state === 'over' && !document.getElementById('panel').hidden));
  await p.evaluate(() => { localStorage.clear(); open2(0); game.down(); run(1); game.test.fill(100); step(1 / 60); }); ok('찬 순간 저장', await p.evaluate(() => dcBook().s[0] === 7 && state === 'play')); await p.evaluate(() => run(3)); await p.waitForTimeout(1500); await S(p, '3-성공');
  const res = await p.evaluate(() => ['ptitle', 'psay', 'go', 'again', 'home'].map(i => document.getElementById(i).textContent).join('|') + '|' + [...document.querySelectorAll('#pstars small')].map(e => e.textContent).join('/')); ok('결과창 글', /^와이퍼 춤 연습 끝!\|와이퍼 춤을 배웠다\|다음 수업으로\|이 수업 다시\|연습장으로\|연습 끝\/안 들킴\/\d+초 남김$/.test(res), res);
  ok('신나라가 버스에 탐', await p.evaluate(() => !document.getElementById('pgot').hidden && document.getElementById('pgot').textContent.includes('신나라가'))); await p.tap('#go'); await p.waitForTimeout(100); ok('다음 수업으로', await p.evaluate(() => state === 'play' && arg === 1 && record('dance-0') > 0));
  const lose = () => p.evaluate(() => { open2(1); game.test.fill(40); for (let k = 0; k < 3; k++) { game.test.go('look', 1); game.down(); run(0.2); run(1); } }); const pass = []; for (let k = 0; k < 3; k++) { await lose(); await p.waitForTimeout(600); pass.push(await p.evaluate(() => state === 'over' && !document.getElementById('again').hidden && document.getElementById('go').textContent === '다음 수업으로')); }
  await S(p, '4-실패'); ok('세 번 들키면 끝, 세 번 지면 다음 수업', pass.join() === 'false,false,true' && await p.evaluate(() => document.getElementById('psay').textContent === '반성문 세 장' && document.getElementById('pnote').textContent === '반성문이 쌓였다. 다음 수업으로 가 보자.')); await p.waitForTimeout(900); await p.tap('#go'); await p.waitForTimeout(100);
  ok('봐준 수업이 열림', await p.evaluate(() => { const v = arg === 2 && state === 'play'; danceBook(); return v && !document.querySelector('[data-lesson="2"]').disabled && document.querySelector('[data-lesson="3"]').disabled; }));
  await p.evaluate(() => { open2(0); game.test.set({ left: 0.02 }); run(0.2); }); await p.waitForTimeout(600); ok('종이 치면 끝', await p.evaluate(() => document.getElementById('psay').textContent === '종이 쳤다. 연습이 모자랐다'));
  await p.evaluate(() => { save.set('dancebook', JSON.stringify({ s: Array(11).fill(1) })); open2(11); game.down(); run(1); game.test.fill(100); run(2); }); await S(p, '5-학예회'); await p.evaluate(() => run(4)); await p.waitForTimeout(700); ok('학예회 끝 글', await p.evaluate(() => document.getElementById('psay').textContent === '처음부터 다 알고 있었어.\n칠판에 비쳤거든.' && document.getElementById('go').textContent === '하루 종일 하기' && dcBook().s[11] & 1));

  // ── 하루 종일 ──
  const day = await p.evaluate(() => { save.set('dancebook', JSON.stringify({ s: [1, 3, 0, 7] })); danceBook(); const open = !document.getElementById('danceday').disabled; open2(-1); const seen = new Set(); for (let k = 0; k < 12; k++) { seen.add(game.test.st().li); game.test.go('write', 99); game.test.fill(100); run(1.1); } const s = game.test.st(); game.test.set({ lives: 1 }); game.test.go('look', 1); game.down(); run(2); return [open, s.days, [...seen].sort().join(''), state]; });
  await p.waitForTimeout(600); ok('하루 종일: 깬 수업의 선생님만, 넘긴 수만큼', day.join('|') === 'true|12|013|over' && await p.evaluate(() => document.getElementById('pscore').textContent === '12수업' && record('dance-day') === 12), day.join('|'));
  const dayBots = await p.evaluate(() => { save.set('dancebook', JSON.stringify({ s: Array(12).fill(1) })); const f = B => { const L = Array.from({ length: 40 }, () => play(-1, B)).sort((a, b) => a.days - b.days); return L[20].days + '수업(' + L[4].days + '~' + L[36].days + '), ' + Math.round(L.reduce((a, r) => a + r.sec, 0) / 40) + '초'; }; return ['실수 10%: ' + f({ react: 0.45, sd: 0.06, fool: 0.5, miss: 0.1 }), '실수 25%: ' + f({ react: 0.45, sd: 0.06, fool: 0.5, miss: 0.25 })]; }); console.log('하루 종일', dayBots.join('  '));

  // ── 춤 모음과 퍼즐 장면 ──
  await p.evaluate(() => { save.set('dancebook', JSON.stringify({ s: [1, 3, 0, 7] })); danceBook(); }); await p.tap('[data-move="3"]'); await p.waitForTimeout(150); await S(p, '6-춤모음'); ok('배운 춤만 누를 수 있음', await p.evaluate(() => document.querySelectorAll('[data-move]:not(:disabled)').length === 3 && dcPlay === 3));
  ok('화면을 떠나면 거울이 멈춤', await p.evaluate(async () => { menu(); cancelAnimationFrame(busRaf); await new Promise(r => setTimeout(r, 120)); let n = 0; const f = window.requestAnimationFrame; window.requestAnimationFrame = g => { n++; return f(g); }; await new Promise(r => setTimeout(r, 200)); window.requestAnimationFrame = f; return n < 2 || document.getElementById('busn').textContent.startsWith('16'); }));
  const pic = await p.evaluate(() => { const old = [W, H]; W = 300; H = 400; cv.width = 600; cv.height = 800; cx.setTransform(2, 0, 0, 2, 0, 0); Games.dance(11).still().draw(); const d = cx.getImageData(0, 0, 600, 800).data, cell = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const seen = new Set(); for (let y = 0; y < 200; y += 5) for (let x = 0; x < 200; x += 5) { const i = ((r * 200 + y) * 600 + c * 200 + x) * 4; seen.add((d[i] >> 4) * 256 + (d[i + 1] >> 4) * 16 + (d[i + 2] >> 4)); } cell.push(seen.size); } [W, H] = old; return cell; }); ok('퍼즐 장면은 칸마다 그림이 있음', pic.every(n => n >= 12), pic.join(' '));

  // ── 망가진 저장값, 저장 안 되는 기기 ──
  for (const v of ['{"s":"x"}', '[1,2]', '{"s":[99,-3,"a",null,2.7]}', 'null', '{{']) { const q = await mk(`localStorage.setItem('busgame.dancebook',${JSON.stringify(v)})`); ok('망가진 저장값 ' + v, await q.evaluate(() => { danceBook(); const s = dcBook().s; return s.length === 12 && s.every(m => Number.isInteger(m) && m >= 0 && m <= 7); })); await q.context().close(); }
  p = await mk("Object.defineProperty(window,'localStorage',{get(){throw new Error('x')}})"); ok('저장 불가 기기', await p.evaluate(() => { open2(0); game.test.fill(100); run(0.1); return dcBook().s[0] > 0; }));

  // ── 화면 크기, 회전, 그리는 시간 ──
  for (const [w, h] of [[360, 640], [360, 780], [390, 844], [780, 360], [820, 1180]]) {
    p = await mk(null, { width: w, height: h });
    const r = await p.evaluate(() => { const bad = []; for (let no = 0; no < 12; no++) { open2(no); const T = game.test; T.go('write', 99); game.down(); run(0.3); T.fill(85); run(1.5); const s = T.seats(), me = T.me, tag = no + 1 + ': '; if (s.some(q => q.x < 20 || q.x > W - 20 || q.y > H)) bad.push(tag + '자리'); if (me.y > H * 0.82) bad.push(tag + '엄지 자리 침범'); for (const [k, n] of [['sign', 0], ['fake', 0], ['look', 0], ['bust', 0], ['free', 0], ['sign', 1], ['look', 1]]) { T.go(k, 0.9, n && T.lesson().pane ? 1 : 0); game.draw(); } const x = T.st().chalk; if (x < 0 || x > W) bad.push(tag + '분필'); state = 'menu'; } return bad; });
    ok('화면 ' + w + '×' + h, !r.length, r.join(' ')); if (shots) { await p.evaluate(() => { open2(3); const T = game.test; T.go('write', 99); game.down(); run(0.3); T.fill(85); run(1.5); }); await S(p, '7-' + w + 'x' + h); } if (w !== 360 || h !== 780) await p.context().close();
  }
  p = await mk(); await p.evaluate(() => { open2(7); game.test.go('write', 99); game.down(); run(1); game.test.fill(50); run(1); }); await p.setViewportSize({ width: 780, height: 360 }); await p.waitForTimeout(150); const turned = await p.evaluate(() => { const was = state; resume(); cancelAnimationFrame(raf); run(0.2); const s = game.test.st(); return [was, s.held, s.bar > 40, s.tx < W, game.test.seats().every(q => q.x < W && q.y < H)].join(); }); await p.setViewportSize({ width: 360, height: 780 }); await p.waitForTimeout(150); ok('회전', turned === 'pause,false,true,true,true' && await p.evaluate(() => { resume(); cancelAnimationFrame(raf); run(0.2); return game.test.st().tx < W; }), turned);
  const ms = await p.evaluate(() => DC_LESSONS.map((_, no) => { open2(no); const T = game.test; T.lesson().g = 0.01; T.go('write', 99); game.down(); run(0.3); T.fill(85); T.set({ heat: 3 }); run(1.5); const t0 = performance.now(); for (let i = 0; i < 150; i++) game.draw(); cx.getImageData(0, 0, 1, 1); const v = (performance.now() - t0) / 150; state = 'menu'; return +v.toFixed(2); })); ok('온 반이 출 때 그리기 4ms 이하', ms.every(v => v < 4), '평균 ' + (ms.reduce((a, v) => a + v, 0) / 12).toFixed(2) + 'ms, 최대 ' + Math.max(...ms) + 'ms');
  ok('화면 오류 없음', !err.length, err.join('\n')); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
