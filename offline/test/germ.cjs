// 꼬물이는 시키는 대로(화면): 진짜 터치로 끼우기·빼기·차례 바꾸기, 열두 실험을 본보기 답으로 끝까지, 실패와 넘어가기, 마지막 장면, 대회, 둘이 겨루기, 놀이 접시, 망가진 저장, 네 화면 크기. 모두 "통과"여야 한다.
// 쓰기: PLAYWRIGHT=... node test/germ.cjs   (셈의 합격 기준은 test/germ-sim.cjs가 잰다)
const { chromium, devices, PAGE } = require('./lib.cjs'), fs = require('fs'), path = require('path');
const ok = (n, v, x) => { console.log(v ? '통과' : '실패', n, x === undefined ? '' : x); if (!v) process.exitCode = 1; };
const SIZES = [[360, 640], [360, 780], [390, 844], [844, 390]];
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] }), err = [];
  const mk = async (vp, keep, blocked) => {
    const c = await b.newContext({ ...devices['Galaxy S9+'], viewport: vp ? { width: vp[0], height: vp[1] } : { width: 360, height: 780 } }), p = await c.newPage();
    p.on('pageerror', e => err.push(e.message));
    if (keep) await p.addInitScript(k => { if (!sessionStorage.once) { sessionStorage.once = 1; for (const n in k) localStorage.setItem('busgame.' + n, typeof k[n] === 'string' ? k[n] : JSON.stringify(k[n])); } }, keep);
    if (blocked) await p.addInitScript(() => { Storage.prototype.setItem = () => { throw new Error('막힘'); }; });
    await p.goto(PAGE); await p.waitForTimeout(1500);
    const cd = await c.newCDPSession(p), T = (type, x, y) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{ x, y, id: 1 }] });
    const h = {
      p, c, T, lay: () => p.evaluate(() => game.test.lay()),
      tap: async (x, y) => { await T('touchStart', x, y); await T('touchEnd'); },   // 응답을 기다리지 않고 보낸다(진짜 손가락처럼)
      drag: async (x0, y0, x1, y1) => { await T('touchStart', x0, y0); for (let i = 1; i <= 8; i++) await T('touchMove', x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8); await T('touchEnd'); },
      ctr: r => [r.x + r.w / 2, r.y + r.h / 2], rings: () => p.evaluate(() => JSON.stringify(game.test.rings())),
    };
    h.piece = async (key, d) => { const it = (await h.lay()).tray.items.find(i => i.key === key && !!i.d === !!d); return h.ctr(it); };
    h.fill = async ans => { for (const [w, d] of ans) { await h.tap(...await h.piece(w, 0)); await h.tap(...await h.piece(d, 1)); } };
    return h;
  };
  // 저장이 있는 기기: 실험 열둘을 모두 깬 것으로
  const ALL = { germbook: { s: Array(12).fill(7), oops: 0, pals: 0, prog: {}, end: 0 } };
  const rest = async p => { await p.waitForTimeout(150); };

  // ---- 끼우기, 빼기, 차례 바꾸기(진짜 터치)
  let h = await mk(null, ALL); await h.p.evaluate(() => start('germ', 2));  await h.p.waitForTimeout(500);
  await h.tap(...await h.piece('re', 0)); await rest(h.p); let R = JSON.parse(await h.rings());
  ok('조각을 톡 누르면 맞는 빈칸에 들어감', R[0][0][0] === 're' && R[0][0][1] === null, JSON.stringify(R[0][0]));
  await h.tap(...await h.piece('go', 1)); await rest(h.p); R = JSON.parse(await h.rings());
  ok('무엇을 조각은 짝이 되는 줄에 들어감', R[0][0][1] === 'go' && R[0][1][1] === null);
  await h.tap(...await h.piece('al', 0)); await h.tap(...await h.piece('ea', 1)); await rest(h.p); R = JSON.parse(await h.rings());
  ok('둘째 줄이 채워짐', R[0][1][0] === 'al' && R[0][1][1] === 'ea', JSON.stringify(R[0]));
  let L = await h.lay(), r0 = L.rings[0].rows[0];
  await h.tap(r0.wx + r0.sw / 2, r0.y + r0.h / 2); await rest(h.p); R = JSON.parse(await h.rings());
  ok('끼운 조각을 톡 누르면 빠짐', R[0][0][0] === null && R[0][0][1] === 'go');
  await h.drag(...await h.piece('re', 0), r0.wx + r0.sw / 2, r0.y + r0.h / 2 + 34); await rest(h.p); R = JSON.parse(await h.rings());
  ok('조각을 끌어 원하는 칸에 놓음', R[0][0][0] === 're', JSON.stringify(R[0]));
  await h.drag(...await h.piece('al', 0), r0.wx + r0.sw / 2, r0.y + r0.h / 2 + 34); await rest(h.p); R = JSON.parse(await h.rings());
  ok('끌어서 이미 낀 칸에 놓으면 바뀜', R[0][0][0] === 'al');
  await h.p.evaluate(() => { const r = game.test.rings()[0]; r[2] = ['al', 'ea']; }); await h.p.evaluate(() => {});
  await h.tap(...await h.piece('re', 0)); await rest(h.p); R = JSON.parse(await h.rings());
  ok('꽉 찼을 때 조각을 누르면 마지막 칸이 바뀜', R[0][2][0] === 're', JSON.stringify(R[0]));
  L = await h.lay(); const g0 = L.rings[0].rows[0], before = JSON.stringify(R[0]);
  await h.drag(g0.gx + 8, g0.y + g0.h / 2, g0.gx + 8, g0.y + g0.h / 2 + 46 * 2 + 4); await rest(h.p); R = JSON.parse(await h.rings());
  ok('줄을 잡고 끌면 차례가 바뀜', JSON.stringify(R[0]) !== before && R[0][2][1] === 'go' || R[0][2][0] === 'al', before + ' -> ' + JSON.stringify(R[0]));
  const sv = await h.p.evaluate(() => JSON.parse(localStorage.getItem('busgame.germbook')).prog[2]);
  ok('끼운 고리가 저장됨', Array.isArray(sv) && sv[0].length === 3);
  await h.c.close();

  // ---- 열두 실험: 진짜 터치로 본보기 답을 끼우고 풀어놓고, 셈 쪽 시험(test/germ-sim.cjs)의 손전등 길잡이로 손가락을 움직여 끝까지.
  // 길잡이는 셈 시험에서 가져온다(어디를 비출지 0.4초 늦게 따라가고 30px 흔들린다). 시간은 한 걸음씩 돌리되 손가락은 진짜 터치로 보낸다.
  const SIMSRC = fs.readFileSync(path.join(__dirname, 'germ-sim.cjs'), 'utf8'), HAND = SIMSRC.slice(SIMSRC.indexOf('const STYLES'), SIMSRC.indexOf('function play('));
  const getPhase = p => p.evaluate(() => game.test.phase), stepN = (p, n) => p.evaluate(n => { for (let i = 0; i < n; i++) step(1 / 30); }, n);
  const bot = async (h, l, tries) => {
    const { p, T } = h; await p.evaluate((src) => { cancelAnimationFrame(raf); paint = () => {}; window.__mk = new Function('const DT = 1 / 30;' + src + ';return { hand, STYLES };')(); }, HAND);
    let down = false, res = 'fail';
    for (let a = 0; a < tries; a++) {
      let ph = await getPhase(p); if (ph === 'fail') { await h.tap(...h.ctr((await h.lay()).btn)); await stepN(p, 2); ph = await getPhase(p); }
      if (ph === 'edit') { await h.tap(...h.ctr((await h.lay()).btn)); await stepN(p, 2); }
      await p.evaluate(({ l, a }) => { const st = __mk.STYLES(l); window.__h = __mk.hand(game.test.sim, l, st[a % st.length], a + 1); }, { l, a });
      let pend = null;
      for (let k = 0; k < 2400; k++) {
        // 한 걸음 돌리고 길잡이가 비출 자리를 받아 곧바로 진짜 터치로 보낸다(세 걸음마다 터치가 들어간 것을 확인한다. 아주 안 기다리면 입력이 밀려 길잡이가 어긋난다)
        const r = await p.evaluate(() => { const g = game.test; if (g.phase === 'run') { step(1 / 30); if (g.phase !== 'run') return { ph: g.phase }; __h(); const s = g.sim; return { ph: 'run', l: s.light ? [s.light.x, s.light.y] : null, pl: g.lay().plate }; } return { ph: g.phase }; });
        if (r.ph !== 'run') break;
        if (r.l) { const x = clamp(r.pl.x + r.l[0] * r.pl.s, r.pl.x + 2, r.pl.x + r.pl.w - 2), y = clamp(r.pl.y + (r.l[1] + 46) * r.pl.s, r.pl.y + 2, r.pl.y + r.pl.h + 44); if (!down) { pend = T('touchStart', x, y); down = true; } else pend = T('touchMove', x, y); if (k % 3 === 2) await pend; }
        else if (down) { pend = T('touchEnd'); down = false; }
      }
      if (pend) await pend;
      if (down) { await T('touchEnd'); down = false; }
      ph = await getPhase(p); res = ph; if (ph === 'win' || ph === 'done' || ph === 'parade' || ph === 'final') return { won: true, tries: a + 1, ph };
    }
    return { won: false, ph: res };
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  for (let i = 0; i < (process.env.QUICK ? 0 : 12); i++) {
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(String(i + 1))) continue;   // QUICK=1이면 열두 실험은 건너뛴다(오래 걸린다)
    h = await mk(null, { germbook: { s: Array(12).fill(1), oops: 0, pals: 0, prog: {}, end: 0 } });
    const ans = await h.p.evaluate(i => { start('germ', i); return game.test.cfg.map(c => c.ans); }, i); await h.p.waitForTimeout(400);
    for (let k = 0; k < ans.length; k++) { await h.p.evaluate(k => game.test.setSel(k), k); await h.fill(ans[k]); }
    const rg = JSON.parse(await h.rings()), filled = rg.flat().filter(r => r[0] && r[1]).length;
    ok((i + 1) + '번 실험: 본보기 답이 끼워짐', filled === ans.flat().length, filled + '줄');
    const r = await bot(h, i, 6);
    ok((i + 1) + '번 실험: 본보기 답을 진짜 터치로 풀어놓고 손전등 길잡이로 끝까지 성공', r.won, JSON.stringify(r));
    if (r.won && i < 11) { await stepN(h.p, 120); await h.p.waitForTimeout(800); ok((i + 1) + '번 실험: 이기면 결과창으로 감', await h.p.evaluate(() => !document.getElementById('panel').hidden)); }
    if (r.won && i === 11) {
      // 푼 뒤 마지막 장면까지 그대로: 나머지가 창문으로 줄지어 나가고 → 조각을 하나씩 빼고 → 안내 손가락 자리를 누르면 → 따라와 앉고 → 떼면 창밖으로
      let ph = await getPhase(h.p); for (let k = 0; k < 20 && ph !== 'parade'; k++) { await stepN(h.p, 10); ph = await getPhase(h.p); }
      ok('12번 실험: 이긴 뒤 나머지가 줄지어 나가고 한 마리만 남음', ph === 'parade' && await h.p.evaluate(() => game.test.sim.m.length) >= 1, ph);
      for (let k = 0; k < 40 && ph === 'parade'; k++) { await stepN(h.p, 10); ph = await getPhase(h.p); }
      ok('12번 실험: 마지막 장면으로 이어짐', ph === 'final' && await h.p.evaluate(() => game.test.fin().k) === 0, ph);
      for (let n = 0; n < 6; n++) { const L2 = await h.lay(); const full = await h.p.evaluate(() => game.test.rings().flat().findIndex(r => r[0] || r[1])); if (full < 0) break; const R0 = L2.rings[0].rows[full]; const which = await h.p.evaluate(i => game.test.rings()[0][i][0] ? 0 : 1, full); await h.tap((which ? R0.dx : R0.wx) + R0.sw / 2, R0.y + R0.h / 2); await stepN(h.p, 3); }
      ok('조각을 모두 빼면 가만히 선다', await h.p.evaluate(() => game.test.fin().k) === 1);
      await stepN(h.p, 120);
      const hint = await h.p.evaluate(() => { const f = game.test.fin(), P = game.test.lay().plate; return { hand: f.hand, x: P.x + 90 * P.s, y: P.y + 320 * P.s }; });
      ok('3초 뒤 안내 손가락이 (90,320)을 가리킴', hint.hand === 1);
      await h.T('touchStart', hint.x, hint.y); await stepN(h.p, 10); await h.T('touchEnd'); await stepN(h.p, 150);
      ok('앉기 전에 손을 떼면 2초 뒤 안내가 되돌아옴', await h.p.evaluate(() => game.test.fin().hand) === 1 && await h.p.evaluate(() => game.test.fin().k) === 2);
      await h.T('touchStart', hint.x, hint.y); let sat = false; for (let k = 0; k < 20 && !sat; k++) { await stepN(h.p, 15); sat = await h.p.evaluate(() => game.test.fin().sat); }
      ok('안내 손가락이 가리킨 자리를 그대로 누르면 따라와 앉음', sat);
      await h.T('touchEnd'); for (let k = 0; k < 20 && await h.p.evaluate(() => document.getElementById('panel').hidden); k++) { await stepN(h.p, 15); await h.p.waitForTimeout(60); }
      await h.p.waitForTimeout(700);
      ok('손을 떼면 창밖으로 가고 결과창이 뜸', await h.p.evaluate(() => !document.getElementById('panel').hidden), await getPhase(h.p));
      ok('끝을 본 기록이 남음', await h.p.evaluate(() => JSON.parse(localStorage.getItem('busgame.germbook')).end === 1));
    }
    await h.p.waitForTimeout(100); await h.c.close();
  }

  // ---- 실패는 결과창 없이 까닭 한 줄로 바로 돌아오고, 세 번이면 다음 실험과 본보기 단추가 열림
  h = await mk(null); await h.p.evaluate(() => start('germ', 1)); await h.p.waitForTimeout(400);
  for (let n = 1; n <= 3; n++) {
    await h.p.evaluate(() => { cancelAnimationFrame(raf); game.test.release(); }); await h.p.evaluate(() => { let i = 0; while (game.test.phase === 'run' && i++ < 3000) step(1 / 30); });
    const r = await h.p.evaluate(() => ({ ph: game.test.phase, panel: !document.getElementById('panel').hidden, why: game.test.toast() && game.test.toast().text, hint: game.test.toast() && game.test.toast().hint }));
    ok(n + '번째 실패: 결과창 없이 까닭 한 줄', r.ph === 'fail' && !r.panel && !!r.why, r.why + (r.hint ? ' / ' + r.hint : ''));
    if (n === 2) ok('두 번 실패하면 부탁한 아이가 한 줄 더 줌', !!r.hint, r.hint);
    await h.p.evaluate(() => game.test.fix());
  }
  ok('세 번 지면 다음 실험이 열림', await h.p.evaluate(() => { geLab(); return !document.querySelector('[data-lab="1"]').disabled; }));
  await h.p.evaluate(() => start('germ', 0)); await h.p.waitForTimeout(300);
  await h.p.evaluate(() => { cancelAnimationFrame(raf); }); await h.c.close();
  h = await mk(null, { mercy: { germ: [0, 3, 1] } }); await h.p.evaluate(() => { start('germ', 0); cancelAnimationFrame(raf); }); await h.p.waitForTimeout(300);
  let t1 = await h.lay(); await h.p.evaluate(() => { game.update(0.016); }); t1 = await h.lay();
  await h.tap(...h.ctr(t1.teach)); await rest(h.p); R = JSON.parse(await h.rings());
  ok('본보기 끼우기 단추가 답을 끼워 줌', R[0][0][0] === 'li' && R[0][0][1] === 'go', JSON.stringify(R[0]));
  await h.c.close();

  // ---- 배양 대회, 둘이 겨루기, 놀이 접시, 사고 일지
  h = await mk(null, { germbook: { s: Array(12).fill(7), oops: 0, pals: 0, prog: {}, end: 0 } });
  await h.p.evaluate(() => geLab()); ok('실험 넷을 끝내면 배양 대회가 열림', await h.p.evaluate(() => !document.querySelector('[data-pal="0"]').disabled));
  await h.p.evaluate(() => start('germ', 100)); await h.p.waitForTimeout(400);
  const peek = await h.p.evaluate(() => game.test.mode); ok('대회 판', peek === 'cup');
  await h.fill([['re', 'go'], ['st', 'ro']]);
  await h.tap(...h.ctr((await h.lay()).btn)); await h.p.waitForTimeout(200);
  ok('풀어놓으면 손이 막힘(대회)', await h.p.evaluate(() => { cancelAnimationFrame(raf); game.test.hand(10, 10); return game.test.phase === 'run'; }));
  const res = await h.p.evaluate(() => { let i = 0; while (game.test.phase === 'run' && i++ < 3000) step(1 / 30); return game.test.phase + ' ' + game.test.sim.cnt; }); ok('대회가 끝남(이기거나 져도 결과창 없이 돌아옴)', /fail|win|done/.test(res), res);
  await h.c.close();
  h = await mk(null, ALL); await h.p.evaluate(() => start('germ', 200)); await h.p.waitForTimeout(400); await h.fill([['al', 'mr']]);
  await h.tap(...h.ctr((await h.lay()).btn)); await h.p.waitForTimeout(300);
  ok('겨루기: 첫째가 짜고 가리면 폰을 넘기는 화면', await h.p.evaluate(() => game.test.phase) === 'bridge' && JSON.parse(await h.rings()).flat(2).every(x => x === null));
  await h.p.waitForTimeout(500); await h.tap(180, 300); await h.p.waitForTimeout(300); await h.fill([['al', 'ru']]);
  await h.tap(...h.ctr((await h.lay()).btn)); await h.p.waitForTimeout(200);
  const duel = await h.p.evaluate(() => { cancelAnimationFrame(raf); let i = 0; while (game.test.phase === 'run' && i++ < 3000) step(1 / 30); return game.test.phase; }); ok('겨루기가 끝나 결과가 나옴', duel === 'win' || duel === 'done', duel);
  await h.c.close();
  h = await mk(null, ALL); await h.p.evaluate(() => start('germ', 40)); await h.p.waitForTimeout(400);
  L = await h.lay(); await h.tap(...h.ctr(L.tools[0])); await h.tap(L.plate.x + L.plate.w / 2, L.plate.y + L.plate.h / 2); await rest(h.p);
  ok('놀이 접시: 빨강을 떨어뜨릴 수 있음', await h.p.evaluate(() => game.test.sim.spots.length) === 1);
  await h.c.close();
  h = await mk(null, { germbook: { s: Array(12).fill(0), oops: 0, pals: 0, prog: {}, end: 0 } });
  await h.p.evaluate(() => { start('germ', 0); cancelAnimationFrame(raf); for (let i = 0; i < 90; i++) step(1 / 30); });
  ok('조각을 고르는 동안에는 열중쉬어가 적히지 않고 시작 글이 남음', await h.p.evaluate(() => !(JSON.parse(localStorage.getItem('busgame.germbook')).oops & 2048) && !(game.test.toast() && game.test.toast().kind === 'oops')));
  await h.p.evaluate(() => { game.test.release(); for (let i = 0; i < 90; i++) step(1 / 30); });
  ok('사고 일지: 처음 나면 기록되고 일지 화면에 이름이 보임', await h.p.evaluate(() => { const o = JSON.parse(localStorage.getItem('busgame.germbook')).oops; geLab(); return (o & 2048) > 0 && [...document.querySelectorAll('#oops li:not(.no)')].some(l => l.textContent.includes('열중쉬어')); }));
  await h.c.close();

  // ---- 손 안내: 빛을 쓰는 실험은 손을 댈 때까지 시간을 멈추고 시범을 보인다. 3번은 손 없이도 끝까지 간다
  h = await mk(null, { germbook: { s: [], oops: 0, pals: 0, prog: { 3: [[['bl', 'ru'], ['li', 'go']]], 2: [[['re', 'go'], ['re', 'ea'], ['al', 'di']]], 5: [[['al', 'mr'], [null, null]]] }, end: 0 } });
  const go2 = n => h.p.evaluate(n => { start('germ', n); cancelAnimationFrame(raf); step(1 / 30); game.test.release(); for (let i = 0; i < 300; i++) step(1 / 30); return [game.test.demo(), game.test.sim.t, game.test.phase, game.test.use()]; }, n);
  let q2 = await go2(3); ok('4번: 손을 댈 때까지 시간이 멈추고 시범이 나옴', q2[0] && q2[1] === 0 && q2[2] === 'run', q2.join());
  L = await h.lay(); await h.T('touchStart', L.plate.x + 80, L.plate.y + 200); q2 = await h.p.evaluate(() => { for (let i = 0; i < 30; i++) step(1 / 30); return [game.test.demo(), game.test.sim.t]; }); ok('손을 대면 시범이 걷히고 시간이 감', !q2[0] && q2[1] > 0.5, q2.join()); await h.T('touchEnd');
  q2 = await go2(5); ok('빛을 보는 줄이 없으면 멈추지 않고 그렇다고 말함', !q2[0] && q2[1] > 0 && q2[3] === '빛을 보는 줄이 아직 없다', q2.join());
  q2 = await go2(2); q2 = await h.p.evaluate(() => { for (let i = 0; i < 1200 && game.test.phase === 'run'; i++) step(1 / 30); return game.test.phase; }); ok('3번: 고리만 맞으면 손을 안 대도 성공', q2 === 'win', q2); await h.c.close();

  // ---- 2라운드: 3번 손가락, 고리 고르기, 연습 안내, 문장부호, 틀린 고리/맞는 고리의 힌트, 접시 아래 빛, 대회 뒤 칸
  h = await mk(null, { germbook: { s: Array(12).fill(1), oops: 0, pals: 0, prog: {}, end: 0 } });
  await h.p.evaluate(() => { start('germ', 2); cancelAnimationFrame(raf); }); await h.p.waitForTimeout(300); await h.fill([['re', 'go']]);
  await h.p.evaluate(() => { for (let i = 0; i < 60; i++) step(1 / 30); });
  ok('3번: 1.5초 안 치면 톡톡 치는 손가락이 나옴', await h.p.evaluate(() => game.test.tapHint()));
  L = await h.lay(); for (let i = 0; i < 2; i++) { await h.tap(L.plate.x + 100 + i * 20, L.plate.y + 100); await h.p.evaluate(() => { for (let k = 0; k < 50; k++) step(1 / 30); }); }
  ok('3번: 두 번 치면 손가락이 사라짐', !(await h.p.evaluate(() => game.test.tapHint())));
  await h.p.evaluate(() => { start('germ', 0); cancelAnimationFrame(raf); }); await h.p.waitForTimeout(300); L = await h.lay();
  await h.T('touchStart', L.plate.x + L.plate.w / 2, L.plate.y + L.plate.h + 30); await h.p.waitForTimeout(100);
  ok('접시 아래 50px까지 손을 대면 빛이 켜짐', await h.p.evaluate(() => game.test.light())); await h.T('touchEnd');
  await h.p.evaluate(() => { start('germ', 0); cancelAnimationFrame(raf); game.test.sim.ev.push({ k: 'goal', x: 1, y: 1, id: 0 }); step(1 / 30); step(1 / 30); });
  ok('연습 중 병에 닿으면 풀어놓기 단추가 튀고 안내가 뜸', await h.p.evaluate(() => game.test.pulse() && /연습이야/.test(game.test.toast().text)));
  await h.p.evaluate(() => { start('germ', 10); cancelAnimationFrame(raf); }); await h.p.waitForTimeout(300); L = await h.lay();
  await h.tap(...h.ctr({ x: L.rings[1].x + L.rings[1].w - 24, y: L.rings[1].y + L.rings[1].h - 8, w: 1, h: 1 }));
  ok('11번: 안 고른 고리는 빈 곳 어디를 눌러도 골라짐', await h.p.evaluate(() => game.test.sel()) === 1);
  ok('문장부호가 줄 머리로 넘어가지 않음', await h.p.evaluate(() => { const g = document.createElement('canvas').getContext('2d'); g.font = '20px sans-serif'; const w = g.measureText('가나다라마').width; return geWrap(g, '가나다라마. 바사', w).every(l => !/^[.,!?]/.test(l)); }));
  await h.p.evaluate(() => { start('germ', 1); cancelAnimationFrame(raf); }); await h.p.waitForTimeout(300); await h.fill([['re', 'go'], ['re', 'ea']]);
  await h.p.evaluate(() => { game.test.release(); for (let i = 0; i < 10; i++) step(1 / 30); game.test.sim.end(-1, 'bell'); step(1 / 30); step(1 / 30); });
  ok('맞는 고리가 졌을 때는 손놀림 힌트가 나옴', await h.p.evaluate(() => { const t = game.test.toast(); return t.right === true && /고리는 맞아/.test(t.hint); }));
  await h.p.evaluate(() => { start('germ', 1); cancelAnimationFrame(raf); }); await h.p.waitForTimeout(300); await h.fill([['al', 'go']]);
  await h.p.evaluate(() => { game.test.release(); for (let i = 0; i < 10; i++) step(1 / 30); game.test.sim.end(-1, 'still'); step(1 / 30); step(1 / 30); });
  ok('틀린 고리가 졌을 때는 힌트 글이 지금대로', await h.p.evaluate(() => game.test.toast().right === false));
  await h.p.evaluate(() => { start('germ', 100); cancelAnimationFrame(raf); }); await h.p.waitForTimeout(300); await h.fill([['al', 'go']]);
  await h.p.evaluate(() => { game.test.release(); for (let i = 0; i < 10; i++) step(1 / 30); game.test.sim.end(-1, 'less'); step(1 / 30); step(1 / 30); });
  ok('대회에서 지면 먹힌 꼬물이와 마신 국물이 나옴', await h.p.evaluate(() => /먹힌 꼬물이 \d+, 마신 국물 \d+/.test(game.test.toast().text)), await h.p.evaluate(() => game.test.toast().text));
  ok('대회 뒤 「다른 친구와」는 대회 칸으로 내려감', await h.p.evaluate(() => { geLab('cup'); return document.getElementById('lab').scrollTop > 300; }));
  ok('옛 기록으로 이긴 금방가 병이 그대로 놓임(자리가 아니라 bit로 읽음)', await h.p.evaluate(() => { const i = GE_PALS.findIndex(p => p.id === 3), old = 1 << GE_PALS[i].bit; localStorage.setItem('busgame.germbook', JSON.stringify({ s: [], oops: 0, pals: old, prog: {}, end: 0 })); geLab(); const won = [...document.querySelectorAll('#cup button')].map(b => b.classList.contains('won')); return won[i] && won.filter(Boolean).length === 1; }));
  ok('새 까닭 quiet, blink가 글로 나옴', await h.p.evaluate(() => !!GE_WHY.quiet && !!GE_WHY.blink));
  await h.c.close();

  // ---- 3라운드(QA): 끊김과 손, 겨루기의 불, 글 잘림, 눕힌 폰
  h = await mk(null, { germbook: { s: [], oops: 0, pals: 0, prog: { 0: [[['al', 'go']]] }, end: 0 } });
  await h.p.evaluate(() => { start('germ', 0); cancelAnimationFrame(raf); for (let i = 0; i < 180; i++) step(1 / 30); });
  ok('1번: 「늘→따라간다」를 끼운 채 나갔다 와도 빛 조각이 나옴', !!(await h.lay()).tray.items.find(i => i.key === 'li')); await h.c.close();
  h = await mk(null, ALL); await h.p.evaluate(() => start('germ', 1)); await h.p.waitForTimeout(300); await h.fill([['re', 'go']]); await rest(h.p);
  const blur = () => h.p.evaluate(() => { dispatchEvent(new Event('blur')); }), back = async () => { await h.T('touchEnd').catch(() => {}); await h.p.evaluate(() => start('germ', 1)); await rest(h.p); };   // 앞 시험이 남긴 상태에 기대지 않게 새로 연다
  L = await h.lay(); await h.T('touchStart', ...h.ctr(L.btn)); await rest(h.p); await blur(); ok('풀어놓기를 누른 채 멈추면 풀어놓지 않음', await h.p.evaluate(() => game.test.phase) === 'edit'); await back();
  r0 = (await h.lay()).rings[0].rows[0]; await h.T('touchStart', r0.wx + 20, r0.y + 20); await rest(h.p); await blur(); ok('끼운 조각에 손을 댄 채 멈춰도 안 빠짐', JSON.parse(await h.rings())[0][0][0] === 're'); await back();
  await h.T('touchStart', ...await h.piece('ea', 1)); await h.T('touchCancel'); await rest(h.p); ok('터치가 취소되면 조각이 안 끼워짐', JSON.parse(await h.rings())[0][1][1] === null); await back();
  L = await h.lay(); await h.tap(...h.ctr(L.btn)); await h.p.waitForTimeout(80); await h.tap(...h.ctr(L.btn)); await rest(h.p); ok('풀어놓기를 두 번 톡 쳐도 풀어놓은 채', await h.p.evaluate(() => game.test.phase) === 'run'); await h.c.close();
  h = await mk(null, ALL); await h.p.evaluate(() => { start('germ', 11); cancelAnimationFrame(raf); step(1 / 30); const r = game.test.rings()[0]; r[0] = ['bl', 'ru']; r[1] = ['li', 'go']; game.test.release(); step(1 / 30); game.test.sim.end(1); let i = 0; while (game.test.phase !== 'final' && i++ < 400) step(1 / 30); });
  for (let n = 0; n < 4; n++) { const R0 = (await h.lay()).rings[0].rows[n >> 1]; await h.tap((n & 1 ? R0.dx : R0.wx) + R0.sw / 2, R0.y + R0.h / 2); await h.p.evaluate(() => step(1 / 30)); }
  ok('마지막 장면에서 조각을 빼도 이긴 고리는 저장에 남음', await h.p.evaluate(() => game.test.fin().k === 1 && JSON.stringify(JSON.parse(localStorage.getItem('busgame.germbook')).prog[11][0].slice(0, 2)) === '[["bl","ru"],["li","go"]]'));
  await h.p.evaluate(() => { for (let i = 0; i < 60; i++) step(1 / 30); }); L = await h.lay(); const pt = (x, y) => [L.plate.x + x * L.plate.s, L.plate.y + y * L.plate.s];
  await h.T('touchStart', ...pt(90, 320)); await h.p.evaluate(() => step(1 / 30)); for (let i = 1; i <= 6; i++) await h.T('touchMove', ...pt(90 + i * 25, 320 - i * 30)); await rest(h.p);
  ok('마지막 장면: 손을 끌면 끄는 대로 따라옴', await h.p.evaluate(() => { const f = game.test.fin(); return Math.hypot(f.tx - 240, f.ty - 140) < 12; }), await h.p.evaluate(() => [game.test.fin().tx, game.test.fin().ty])); await h.T('touchEnd'); await h.c.close();
  h = await mk(null, ALL); await h.p.evaluate(() => { start('germ', 200); cancelAnimationFrame(raf); step(1 / 30); game.test.release(); for (let i = 0; i < 20; i++) step(1 / 30); }); await h.tap(180, 300);
  ok('겨루기: 풀어놓으면 보이는 고리(초록 편)에 초록 편의 불이 켜짐', await h.p.evaluate(() => { for (let i = 0; i < 5; i++) step(1 / 30); game.test.rings()[0][0] = ['al', 'ru']; game.test.release(); for (let i = 0; i < 40; i++) step(1 / 30); return game.test.phase === 'run' && game.test.lit()[0][0] > 0.9; })); await h.c.close();
  // 글이 잘리지 않나: 줄을 나눈 글이 모두 그려졌는지 본다
  h = await mk([360, 640], ALL); const cut = await h.p.evaluate(() => { const F = CanvasRenderingContext2D.prototype.fillText, W0 = geWrap, bad = []; let drawn = [], wraps = []; CanvasRenderingContext2D.prototype.fillText = function (s) { drawn.push(String(s)); return F.apply(this, arguments); }; geWrap = (g, s, w) => { const r = W0(g, s, w); wraps.push([s, r]); return r; };
    for (const n of [5, ...GE_PALS.map((_, i) => 100 + i)]) { start('germ', n); cancelAnimationFrame(raf); for (let i = 0; i < 110; i++) game.update(1 / 30); drawn = []; wraps = []; paint(); for (const [s, r] of wraps) if (n >= 100 ? s.startsWith('접시') : s === GE_LABS[5].bonus.w) if (!r.every(l => drawn.includes(l))) bad.push(s); } CanvasRenderingContext2D.prototype.fillText = F; geWrap = W0; return bad; });
  ok('접시를 알리는 글과 별 조건이 끝까지 보임', !cut.length, cut.join(' / ')); await h.c.close();
  for (const [w, hh] of [[780, 300], [640, 360]]) { h = await mk([w, hh], ALL); let out = 0; for (const n of [4, 10, 11, 100]) { await h.p.evaluate(n => { start('germ', n); cancelAnimationFrame(raf); step(1 / 30); }, n); L = await h.lay(); const Hc = L.Hc || hh, Wc = L.Wc || w; for (const i of L.tray.items) if (i.y + i.h > Hc || i.x + i.w > Wc) out++; }
    await h.p.evaluate(() => { start('germ', 100); game.test.rings()[0].forEach(r => { r[0] = r[1] = null; }); }); await rest(h.p); L = await h.lay(); const k = w / (L.Wc || w), q = await h.piece('st', 0); await h.tap(q[0] * k, q[1] * k); await rest(h.p);
    ok(w + 'x' + hh + ' 눕힌 폰: 조각이 모두 화면 안에 있고 눌림', !out && JSON.parse(await h.rings())[0][0][0] === 'st', '화면 밖 ' + out); await h.c.close(); }

  // ---- 망가진 저장, 저장이 막힌 기기
  h = await mk(null, { germbook: '{망가짐', mercy: 'x' }); ok('망가진 저장에도 열림', await h.p.evaluate(() => { geLab(); start('germ', 0); return game.test.phase === 'edit'; }));
  await h.c.close();
  h = await mk(null, { germbook: { s: [99, -3, 'x'], oops: 'a', pals: 1e9, prog: { 0: [[['zz', 'go']]], 3: 5 }, end: 7 } }); ok('값이 이상한 저장은 고쳐 읽음', await h.p.evaluate(() => { const b = geBook(); return b.s.length === 12 && b.s[0] === 7 && b.s[1] === 0 && b.oops === 0 && b.pals <= 65535 && b.prog[0][0][0][0] === null && !b.prog[3] && b.end === 1; }));
  await h.c.close();
  h = await mk(null, null, true); ok('저장이 막힌 기기에서도 한 판', await h.p.evaluate(() => { start('germ', 0); return game.test.phase === 'edit'; })); await h.c.close();

  // ---- 네 화면 크기: 글자가 잘리거나 누를 것이 겹치지 않고, 누르는 것은 세로 44px 이상
  for (const [w, hh] of SIZES) for (const [lab, extra] of [[0], [4], [10], [11], [40], [100]]) {
    h = await mk([w, hh], ALL); await h.p.evaluate(n => { start('germ', n); cancelAnimationFrame(raf); game.update(0.05); }, lab); L = await h.lay();
    const rects = [['풀어놓기', L.btn], ...L.tray.items.map(i => [i.key, i]), ...L.rings.flatMap((R, k) => R.rows.flatMap((r, i) => [['칸' + k + i + 'w', { x: r.wx, y: r.y, w: r.sw, h: r.h }], ['칸' + k + i + 'd', { x: r.dx, y: r.y, w: r.sw, h: r.h }]]))];
    const small = rects.filter(([n, r]) => r.h < 44), inside = rects.every(([n, r]) => r.x >= -1 && r.y >= -1 && r.x + r.w <= w + 1 && r.y + r.h <= hh + 1), items = L.tray.items;
    let over = 0; for (let a = 0; a < rects.length; a++) for (let c2 = a + 1; c2 < rects.length; c2++) { const A = rects[a][1], B = rects[c2][1]; if (A.x < B.x + B.w - 1 && B.x < A.x + A.w - 1 && A.y < B.y + B.h - 1 && B.y < A.y + A.h - 1) over++; }
    const plate = L.plate; const noHit = plate.y + plate.h <= L.rings[0].y + 1 || L.land;
    ok(w + 'x' + hh + ' ' + (lab < 12 ? lab + 1 + '번 실험' : lab === 40 ? '놀이 접시' : '대회'), !small.length && inside && !over && L.tray.items.length > 0 && plate.w > 150, '작은 것 ' + small.length + ' 화면 밖 ' + !inside + ' 겹침 ' + over + ' 접시 ' + Math.round(plate.w) + 'x' + Math.round(plate.h));
    await h.c.close();
  }
  console.log('오류', err); ok('스크립트 오류 없음', !err.length); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
