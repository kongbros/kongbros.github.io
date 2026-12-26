// 낙서 지우기: 12쪽을 봇으로 돌려 성공률·걸린 시간을 재고(끝나지 않는 판이 없는지), 터치·저장·회전·결과창을 본다.
// 봇의 실수율은 "공이 내려올 때 자를 엉뚱한 곳에 둘 확률"이다. SHOTS=<폴더>를 주면 화면도 남긴다.
const { chromium, devices, PAGE } = require('./lib.cjs');
(async () => {
  const b = await chromium.launch({ channel: 'chrome' }), err = [], shots = process.env.SHOTS, ok = (n, v, x) => { if (!v) process.exitCode = 1; console.log(v ? '통과' : '실패', n, x === undefined ? '' : x); };
  const mk = async init => { const c = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 780 } }), p = await c.newPage(); p.on('pageerror', e => err.push(e.stack.slice(0, 300))); if (init) await p.addInitScript(init); await p.goto(PAGE); return p; };
  const S = async (p, n) => { if (shots) await p.screenshot({ path: shots + '/' + n + '.png' }); };
  let p = await mk(); await S(p, 'b0'); await p.tap('[data-game=brick]'); await p.waitForTimeout(300); await S(p, 'b1');
  ok('첫 쪽만 열림', await p.evaluate(() => document.querySelectorAll('[data-page]:not(:disabled)').length === 1));

  // 실제 터치: 밀면 자가 따라오고, 떼면 출발
  await p.tap('[data-page="0"]'); await p.waitForTimeout(250); await S(p, 'b2');
  const cd = await p.context().newCDPSession(p), T = (type, x, y) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const x0 = await p.evaluate(() => game.test.st().px); await T('touchStart', 180, 700); for (let i = 1; i <= 6; i++) await T('touchMove', 180 + i * 10, 700); await p.waitForTimeout(60);
  const a = await p.evaluate(() => game.test.st()); ok('밀기', a.px - x0 > 60 && a.serve, Math.round(a.px - x0)); await T('touchEnd'); await p.waitForTimeout(80); ok('떼면 출발', !(await p.evaluate(() => game.test.st().serve)));
  // 멈춤이 공을 내보내지 않는다
  await p.evaluate(() => { start('brick', 0); game.down(100); pause(); }); ok('멈춤 중 출발 안 함', await p.evaluate(() => game.test.st().serve && state === 'pause')); await p.evaluate(() => resume());

  // 봇
  const rows = await p.evaluate(() => {
    const keep = paint; paint = () => {}; const out = [], N = 12;
    for (let no = 0; no < BK_ART.length; no++) for (const miss of [0, 0.1, 0.2, 0.3]) {
      let w = 0, time = 0, stuck = 0, star = 0;
      for (let k = 0; k < N; k++) {
        start('brick', no); cancelAnimationFrame(raf); const G = game.test; G.launch(); let aim = 0, low = null, i = 0;
        for (; i < 60 * 600 && state === 'play'; i++) {
          const s = G.st(); if (s.won) break; if (s.serve) G.launch();
          const d = G.balls().filter(o => o.dy > 0 && o.y < s.PY).sort((p, q) => q.y - p.y)[0];
          if (d && d !== low) { low = d; aim = Math.random() < miss ? (Math.random() < 0.5 ? -1 : 1) * (s.pw / 2 + 25) : (Math.random() - 0.5) * s.pw * 0.8; } if (!d) low = null;
          if (d) G.to(s.px + Math.max(-9, Math.min(9, d.x + aim - s.px))); step(1 / 60);
        }
        const s = G.st(); time += s.t; if (s.won) { w++; star += s.lost ? 0 : 1; } else if (state === 'play') stuck++; state = 'menu';
      }
      out.push({ no, miss, win: Math.round(w / N * 100), sec: Math.round(time / N), star: Math.round(star / N * 100), stuck });
    }
    paint = keep; return out;
  });
  console.log('쪽  실수율별 성공%(평균 초, 별셋%)'); for (let n = 0; n < 12; n++) console.log(String(n + 1).padStart(2), rows.filter(r => r.no === n).map(r => `${r.miss * 100}%: ${r.win}(${r.sec}초,${r.star})`).join('  '));
  ok('끝나지 않는 판 없음', rows.every(r => !r.stuck)); ok('실수 없으면 모두 성공', rows.filter(r => !r.miss).every(r => r.win === 100));

  // 성공 순간 저장, 다음 쪽 열림, 결과창
  await p.evaluate(() => { localStorage.clear(); start('brick', 0); game.test.launch(); game.test.clear(); step(1 / 60); }); ok('지운 순간 저장', await p.evaluate(() => bkBook()[0] === 3)); await p.waitForTimeout(700); await S(p, 'b3');
  await p.waitForFunction(() => !document.getElementById('panel').hidden, {}, { timeout: 15000 }); await p.waitForTimeout(300); await S(p, 'b4'); ok('결과창 글', await p.evaluate(() => document.getElementById('go').textContent === '다음 낙서로' && document.getElementById('home').textContent === '낙서장으로')); await p.waitForTimeout(900); await p.tap('#go'); await p.waitForTimeout(100); ok('다음 낙서로', await p.evaluate(() => state === 'play' && arg === 1));
  // 뒤로 가기
  const back = async () => { await p.evaluate(() => history.back()); await p.waitForTimeout(250); return p.evaluate(() => state + (document.getElementById('desk').hidden ? '' : ' 낙서장') + (document.getElementById('menu').hidden ? '' : ' 첫화면')); };
  const seq = [await back(), await back(), await back()].join('>'); ok('뒤로 가기', seq === 'pause>menu 낙서장>menu 첫화면', seq);
  // 회전해도 자리가 맞는다
  await p.evaluate(() => { start('brick', 6); game.test.launch(); }); await p.setViewportSize({ width: 780, height: 360 }); await p.waitForTimeout(150); await S(p, 'b5'); ok('회전', await p.evaluate(() => { if (state === 'pause') resume(); step(1 / 60); const s = game.test.st(); return s.px >= s.X0 && s.px <= s.X1 && s.PY < H && game.test.balls().every(o => o.x > s.X0 && o.x < s.X1); })); await p.setViewportSize({ width: 360, height: 780 }); await p.waitForTimeout(150);
  // 화면 모음
  if (shots) {
    for (const [n, no] of [['b6', 5], ['b7', 11], ['b8', 9], ['b9', 6]]) { await p.evaluate(v => { start('brick', v); cancelAnimationFrame(raf); const G = game.test; G.launch(); G.take('multi'); G.take('laser'); for (let i = 0; i < 420 && state === 'play'; i++) { const s = G.st(), d = G.balls().sort((x, y) => y.y - x.y)[0]; if (d) G.to(d.x + 12); step(1 / 60); } }, no); await S(p, n); }
    await p.evaluate(() => { save.set('brickbook', JSON.stringify([3, 2, 3, 1, 3, 2, 3, 3])); desk(); }); await p.waitForTimeout(200); await S(p, 'b10');
  }
  p = await mk("localStorage.setItem('busgame.brickbook','{\"a\":1}')"); ok('망가진 저장값', await p.evaluate(() => bkBook().every(v => v === 0)));
  p = await mk("Object.defineProperty(window,'localStorage',{get(){throw new Error('x')}})"); ok('저장 불가 기기', await p.evaluate(() => { start('brick', 0); game.test.clear(); step(1 / 60); return bkBook()[0] > 0; }));
  ok('화면 오류 없음', !err.length, err.join('\n')); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
