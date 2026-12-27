// 지각이다!의 손가락 조작.
// (1) 손가락 사건을 게임 시각에 맞춰 한 걸음씩 넣어 셈을 본다: 긁기가 점프로 새지 않는지, 붙이고 버티기, 톡, 천천히 흘러내린 손가락, 우산.
// (2) 실제 터치를 보내 그 길이 게임까지 이어져 있는지 본다. 헤드리스는 프레임이 느려 때를 재는 데는 쓰지 않는다.
const { chromium, devices, PAGE } = require('./lib.cjs');
(async () => {
  const b = await chromium.launch({ channel: 'chrome' }), c = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 780 } }), p = await c.newPage(), err = []; p.on('pageerror', e => err.push(e.stack.slice(0, 300)));
  await p.goto(PAGE); const ok = (n, v, x) => console.log(v ? '통과' : '실패', n, x === undefined ? '' : x);
  const r = await p.evaluate(() => {
    const keep = paint, STEP = 1 / 240; paint = () => {}; const send = (type, y) => cv.dispatchEvent(new PointerEvent(type, { pointerId: 1, clientX: 180, clientY: y, bubbles: true, cancelable: true, pointerType: 'touch' }));
    // plan: [몇 초에, 사건, y]. 몸의 상태를 걸음마다 적는다
    const play = (plan, sec, power) => {
      start('run', -1); cancelAnimationFrame(raf); game.test.solo(0, 270); if (power) game.test.power(power); let t = 0, q = 0; const L = [];
      while (t < sec) { while (q < plan.length && plan[q][0] <= t) { send(plan[q][1], plan[q][2]); q++; } step(STEP); t += STEP; const s = game.test.st(); L.push([t, s.y, s.slide, s.vy]); }
      if (q < plan.length || plan.length && plan[plan.length - 1][1] !== 'pointerup') send('pointerup', 600); state = 'menu'; return L;
    };
    const swipe = (v, hold) => { const P = [[0.2, 'pointerdown', 600]]; let t = 0.2, y = 600; while (y < 660) { t += 0.008; y += v * 0.008; P.push([t, 'pointermove', y]); } P.push([t + (hold || 0), 'pointerup', y]); return P; };   // v: 손가락 빠르기(px/초)
    const top = L => Math.round(Math.max(...L.map(r => r[1]))), slid = L => { let a = 0, best = 0; for (const r of L) { a = r[2] ? a + STEP : 0; best = Math.max(best, a); } return best; }, vy = (L, t) => L[Math.floor(t / STEP)][3];
    const out = { fast: [400, 700, 1500].map(v => { const L = play(swipe(v), 1.4); return [top(L), +slid(L).toFixed(2)]; }), late: [180, 240].map(v => { const L = play(swipe(v), 1.6); return [top(L), +slid(L).toFixed(2)]; }) };
    const hold = play(swipe(700, 1.2), 2); out.hold = [+slid(hold).toFixed(2), hold[hold.length - 1][2]];
    const drip = []; for (let i = 0; i < 60; i++) drip.push([0.2 + i * 0.008, 'pointermove', 600 + i * 0.4]); out.drip = (L => [top(L), slid(L)])(play([[0.2, 'pointerdown', 600], ...drip.slice(1), [0.7, 'pointerup', 624]], 1.4));
    out.tap = [0.03, 0.08, 0.4].map(h => { const L = play([[0.2, 'pointerdown', 600], [0.2 + h, 'pointerup', 600]], 1.4); return [top(L), slid(L)]; });
    out.up = (L => [top(L)])(play([...swipe(700, 0.3).slice(0, -1), [0.5, 'pointermove', 640], [0.52, 'pointermove', 610], [0.7, 'pointerup', 610]], 1.6));   // 붙인 채 위로
    const one = play([[0.2, 'pointerdown', 600], [1, 'pointerup', 600]], 1.3, 'brolly'), two = play([[0.2, 'pointerdown', 600], [0.26, 'pointerup', 600], [0.42, 'pointerdown', 600], [0.48, 'pointerup', 600], [0.6, 'pointerdown', 600], [1.1, 'pointerup', 600]], 1.4, 'brolly'), bare = play([[0.2, 'pointerdown', 600], [1, 'pointerup', 600]], 1.3);
    out.glide = [vy(one, 0.95), vy(one, 1.08), vy(two, 1.05), vy(bare, 0.8)].map(Math.round); paint = keep; return out;
  });
  ok('긁기는 점프로 새지 않음', r.fast.every(x => x[0] === 0), JSON.stringify(r.fast)); ok('톡 긋기만 해도 0.55초는 미끄러짐', r.fast.every(x => x[1] > 0.5 && x[1] < 0.75));
  ok('늦게 긁으면 막 시작한 점프를 취소함', r.late.every(x => x[0] < 45 && x[1] > 0.5), JSON.stringify(r.late));
  ok('긋고 붙이고 있으면 계속 버티고, 떼면 일어남', r.hold[0] > 1.1 && !r.hold[1], r.hold[0] + '초'); ok('천천히 흘러내린 손가락은 긁은 것이 아님', r.drip[0] > 60 && r.drip[1] === 0, JSON.stringify(r.drip));
  ok('톡은 점프, 오래 누르면 더 높이', r.tap.every(x => x[1] === 0) && r.tap[0][0] < r.tap[1][0] && r.tap[1][0] < r.tap[2][0], r.tap.map(x => x[0]).join(' < ')); ok('붙인 채 위로 긁으면 다시 점프', r.up[0] > 60, r.up[0]);
  ok('우산: 누르면 천천히, 떼면 떨어지고, 두 번 뛴 뒤에도 펴짐. 없으면 그냥 떨어짐', r.glide[0] === -130 && r.glide[1] < -250 && r.glide[2] === -130 && r.glide[3] < -300, r.glide.join(', '));

  const cd = await c.newCDPSession(p), T = (type, y) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 180, y }] }), wait = ms => new Promise(f => setTimeout(f, ms));
  const real = async (moves, hold) => { await p.evaluate(() => { window.seen = { y: 0, slide: 0 }; start('run', -1); game.test.solo(0, 270); const u = game.update; game.update = d => { u(d); const s = game.test.st(); seen.y = Math.max(seen.y, s.y); if (s.slide) seen.slide += d; }; }); await wait(300); const P = [T('touchStart', 600)]; for (let i = 1; i <= moves; i++) { await wait(16); P.push(T('touchMove', 600 + i * 10)); } await wait(hold); P.push(T('touchEnd')); await Promise.all(P); await wait(900); return p.evaluate(() => { state = 'menu'; return seen; }); };
  const s = await real(6, 0), j = await real(0, 80); ok('실제 터치: 긁기', s.slide > 0.2 && s.y < 45, 'y ' + Math.round(s.y)); ok('실제 터치: 톡', j.y > 50 && !j.slide, 'y ' + Math.round(j.y));
  console.log('오류', err); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
