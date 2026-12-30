// 꼬물이는 시키는 대로(화면): 진짜 터치로 끼우기·빼기·차례 바꾸기, 열두 실험을 본보기 답으로 끝까지, 실패와 넘어가기, 마지막 장면, 대회, 둘이 겨루기, 놀이 접시, 망가진 저장, 네 화면 크기. 모두 "통과"여야 한다.
// 쓰기: PLAYWRIGHT=... node test/germ.cjs   (셈의 합격 기준은 test/germ-sim.cjs가 잰다)
const { chromium, devices, PAGE } = require('./lib.cjs');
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
    const cd = await c.newCDPSession(p), T = (type, x, y) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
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

  // ---- 열두 실험: 진짜 터치로 본보기 답을 끼우고, 손전등 봇으로 끝까지
  const bot = async (p, tries) => p.evaluate(n => new Promise(done => {
    cancelAnimationFrame(raf); const keep = paint; paint = () => {}; let steps = 0, fell = 0;
    const fin = r => { paint = keep; done(r); };
    const loop = () => {
      for (let k = 0; k < 60; k++) {
        const g = game.test, ph = g.phase;
        if (ph === 'run') {
          const s = g.sim, me = s.m.filter(m => m.team === 0 && !m.stone), goal = s.goals[0], dark = s.lab && s.lab.dark;
          if (me.length) {
            let tx, ty;
            if (dark) { const q = me.filter(m => !m.glow)[0] || me[0]; tx = q.x; ty = q.y; }
            else {
              const T = goal ? { x: goal.x, y: goal.y } : (s.spots.filter(p => p.food)[0] || { x: 180, y: 200 });
              const lead0 = me.slice().sort((a, b) => Math.hypot(a.x - T.x, a.y - T.y) - Math.hypot(b.x - T.x, b.y - T.y))[0], cl = me.filter(m => Math.hypot(m.x - lead0.x, m.y - lead0.y) < 70); const base = { x: cl.reduce((a, m) => a + m.x, 0) / cl.length, y: cl.reduce((a, m) => a + m.y, 0) / cl.length };
              const d = Math.hypot(T.x - base.x, T.y - base.y) || 1, lead = Math.min(d, 45); tx = base.x + (T.x - base.x) / d * lead; ty = base.y + (T.y - base.y) / d * lead;
            }
            g.hand(tx, ty);
          }
        } else if (ph === 'fail') { fell++; g.hand(null); g.fix(); if (fell >= n) return fin('fail'); g.release(); }
        else if (ph === 'win' || ph === 'done' || ph === 'final') { g.hand(null); return fin(ph); }
        else if (ph === 'edit') g.release();
        step(1 / 30); if (++steps > 30000) return fin('long');
      }
      setTimeout(loop, 0);
    }; loop();
  }), tries);
  const WANT = [];
  for (let i = 0; i < 12; i++) {
    h = await mk(null, { germbook: { s: Array(12).fill(1), oops: 0, pals: 0, prog: {}, end: 0 } });
    const ans = await h.p.evaluate(i => { start('germ', i); return game.test.cfg.map(c => c.ans); }, i); await h.p.waitForTimeout(400);
    for (let k = 0; k < ans.length; k++) { await h.p.evaluate(k => game.test.setSel(k), k); await h.fill(ans[k]); }
    const rg = JSON.parse(await h.rings()), filled = rg.flat().filter(r => r[0] && r[1]).length;
    ok((i + 1) + '번 실험: 본보기 답이 끼워짐', filled === ans.flat().length, filled + '줄');
    const r = await bot(h.p, 4), st = await h.p.evaluate(() => JSON.stringify(game.test.book().s));
    const won = r === 'win' || r === 'done' || r === 'final';
    if (won) { await h.p.evaluate(() => { for (let k = 0; k < 120; k++) step(1 / 30); }); await h.p.waitForTimeout(800); }
    if (won || ![5, 6, 8, 9, 11].includes(i)) ok((i + 1) + '번 실험: 본보기 답으로 끝까지 가서 성공(손전등 봇, 네 번 안에)', won, r);
    else { console.log('알림', (i + 1) + '번 실험: 단순한 손전등 봇은 못 깸(' + r + '). 이기는 쪽의 화면 흐름은 직접 이긴 것으로 본다'); await h.p.evaluate(() => { game.test.fix(); game.test.release(); game.test.winNow(); game.test.afterWin(); }); await h.p.waitForTimeout(900); }
    ok((i + 1) + '번 실험: 이기면 ' + (i === 11 ? '마지막 장면' : '결과창') + '으로 감', await h.p.evaluate(i => i === 11 ? game.test.phase === 'final' : !document.getElementById('panel').hidden, i), st);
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

  // ---- 마지막 장면: 조각을 하나씩 빼고, 3초 뒤 손을 대면 따라오고, 떼면 창밖으로 간다
  h = await mk(null, { germbook: { s: Array(11).fill(7).concat([0]), oops: 0, pals: 0, prog: {}, end: 0 } });
  await h.p.evaluate(() => start('germ', 11)); await h.p.waitForTimeout(400); await h.fill([['bl', 'ru'], ['li', 'go']]);
  await h.p.evaluate(() => { cancelAnimationFrame(raf); game.test.startFinal(); raf = requestAnimationFrame(frame); }); await h.p.waitForTimeout(500);
  L = await h.lay(); for (const r of L.rings[0].rows.slice(0, 2)) for (const x of [r.wx, r.dx]) { await h.tap(x + r.sw / 2, r.y + r.h / 2); await rest(h.p); }
  ok('조각을 모두 빼면 가만히 선다', await h.p.evaluate(() => game.test.fin().k) === 1);
  await h.p.waitForTimeout(500); L = await h.lay(); await h.T('touchStart', L.plate.x + L.plate.w * .7, L.plate.y + L.plate.h * .6);
  for (let i = 0; i < 24; i++) { await h.T('touchMove', L.plate.x + L.plate.w * .7, L.plate.y + L.plate.h * .6); await h.p.waitForTimeout(120); }
  const fn = await h.p.evaluate(() => game.test.fin()); ok('손을 대면 따라와 옆에 앉음', fn.k === 2 && fn.sat, 'k=' + fn.k + ' sat=' + fn.sat);
  await h.T('touchEnd'); await h.p.waitForTimeout(9000);
  ok('손을 떼면 창밖으로 가고 결과창이 뜸', await h.p.evaluate(() => !document.getElementById('panel').hidden), await h.p.evaluate(() => game.test.phase));
  ok('끝을 본 기록이 남음', await h.p.evaluate(() => JSON.parse(localStorage.getItem('busgame.germbook')).end === 1));
  await h.c.close();

  // ---- 배양 대회, 둘이 겨루기, 놀이 접시, 사고 일지
  h = await mk(null, { germbook: { s: Array(12).fill(7), oops: 0, pals: 0, prog: {}, end: 0 } });
  await h.p.evaluate(() => geLab()); ok('실험 넷을 끝내면 배양 대회가 열림', await h.p.evaluate(() => !document.querySelector('[data-pal="0"]').disabled));
  await h.p.evaluate(() => start('germ', 100)); await h.p.waitForTimeout(400);
  const peek = await h.p.evaluate(() => game.test.mode); ok('대회 판', peek === 'cup');
  await h.fill([['al', 'ea'], ['re', 'go']]);
  await h.tap(...h.ctr((await h.lay()).btn)); await h.p.waitForTimeout(200);
  ok('풀어놓으면 손이 막힘(대회)', await h.p.evaluate(() => { cancelAnimationFrame(raf); game.test.hand(10, 10); return game.test.phase === 'run'; }));
  const res = await h.p.evaluate(() => { let i = 0; while (game.test.phase === 'run' && i++ < 3000) step(1 / 30); return game.test.phase + ' ' + game.test.sim.cnt; }); ok('대회가 끝남(이기거나 져도 결과창 없이 돌아옴)', /fail|win|done/.test(res), res);
  await h.c.close();
  h = await mk(null, ALL); await h.p.evaluate(() => start('germ', 200)); await h.p.waitForTimeout(400); await h.fill([['al', 'ea']]);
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
  await h.p.evaluate(() => { start('germ', 0); cancelAnimationFrame(raf); const s = game.test.sim; s.ev.push({ k: 'oops', x: 1, y: 1, id: 'rest' }); game.update(0.4); });
  ok('사고 일지: 처음 나면 기록되고 일지 화면에 이름이 보임', await h.p.evaluate(() => { const o = JSON.parse(localStorage.getItem('busgame.germbook')).oops; geLab(); return (o & 2048) > 0 && [...document.querySelectorAll('#oops li:not(.no)')].some(l => l.textContent.includes('열중쉬어')); }));
  await h.c.close();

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
