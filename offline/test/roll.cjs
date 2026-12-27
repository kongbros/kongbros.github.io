// 지우개똥 대왕: 일곱 곳을 봇 셋으로 돌려 통과율·시간·먹을 것·끼임을 재고, 터치·저장·봐주기·회전·끝까지 굴리기를 본다.
// 봇: 보통(가장 가까운 먹을 것으로, 반응 0.3초, 청소 80% 피함), 헤맴(0.6초, 세 번에 한 번 엉뚱한 쪽, 30% 피함), 안 부딪힘(보통인데 부딪히지도 쓸리지도 않는다).
// N=<판 수>(기본 100), SHOTS=<폴더>를 주면 화면도 남긴다.
const { chromium, devices, PAGE } = require('./lib.cjs');
const N = +process.env.N || 100, shots = process.env.SHOTS;
// 페이지 안에서 도는 봇
const BOT = `window.mkBot = o => { let next = 0, seen = null, will = true, gemOk = false, gemSeen = null, hurt = false;
  return () => { const G = game.test, s = G.st(), I = G.items(), D = s.D, turn = (a, b, k) => [a * Math.cos(k) - b * Math.sin(k), a * Math.sin(k) + b * Math.cos(k)]; if (s.won || s.lost) return;
    if (s.sweep && s.sweep !== seen) { seen = s.sweep; will = Math.random() < o.dodge; next = Math.max(next, s.t + o.react); }
    if (s.gem && s.gem !== gemSeen) { gemSeen = s.gem; gemOk = Math.random() < 0.7; }
    if (s.mood === 'ouch' && !hurt && !o.blind) { const q = Math.hypot(s.vx, s.vy) || 1; G.aim(...turn(s.vx / q, s.vy / q, Math.random() < 0.5 ? 0.9 : -0.9)); next = s.t + 0.45; } hurt = s.mood === 'ouch';
    if (s.t < next) return; next = s.t + o.react * (0.75 + Math.random() * 0.5); let ax = 0, ay = 0; const w = s.sweep;
    if (w && will && w.t < 1.9) { const c = Math.cos(w.a), n = Math.sin(w.a), e = (s.y - w.y) * c - (s.x - w.x) * n; if (Math.abs(e) < w.half + D * 0.75) { ax = e < 0 ? n : -n; ay = e < 0 ? -c : c; } }
    if (!ax && !ay) { let t = null, b = 1e9; if (s.goal && s.goal.s <= D * 0.85) t = s.goal; else if (s.gem && gemOk) t = s.gem; else for (const i of I) { if (i.s > D * 0.85 || i.fly > 0 || i.s < D * 0.12) continue; const q = Math.hypot(i.x - s.x, i.y - s.y) - i.s * 0.6; if (q < b) { b = q; t = i; } }
      if (!t) [ax, ay] = turn(1, 0, Math.random() * 6.28); else { const q = Math.hypot(t.x - s.x, t.y - s.y) || 1; ax = (t.x - s.x) / q; ay = (t.y - s.y) / q;
        if (!o.blind) for (const i of I) { if (i.s <= D * 0.85 || i === t) continue; const u = i.x - s.x, v = i.y - s.y, f = u * ax + v * ay, e = v * ax - u * ay, m = (i.s + D) * 0.55; if (f > 0 && f < m + D * 1.4 && f < q && Math.abs(e) < m) { [ax, ay] = turn(ax, ay, e > 0 ? -1.1 : 1.1); break; } } } }
    if (Math.random() < o.wrong) [ax, ay] = turn(1, 0, Math.random() * 6.28); G.aim(ax, ay); }; };
  window.go = (no, bot, sec, each) => { for (let i = 0; i < sec * 60 && state === 'play'; i++) { bot && bot(); step(1 / 60); each && each(i); } };
  // 제자리걸음이면 여덟 쪽으로 밀어 본다. 한 쪽으로도 못 나가면 정말 낀 것이다
  window.free = () => { for (let k = 0; k < 8; k++) { const a = game.test.st(); game.test.aim(Math.cos(k * 0.785), Math.sin(k * 0.785)); for (let i = 0; i < 24 && state === 'play'; i++) step(1 / 60); const b = game.test.st(); if (b.won || b.lost || Math.hypot(b.x - a.x, b.y - a.y) > a.D * 0.5) return true; } return false; };
  window.open1 = no => { start('roll', no); cancelAnimationFrame(raf); };
  window.food = s => game.test.items().filter(q => q.s <= s.D * 0.85 && q.s * s.Z > 6 && Math.abs(q.x - s.camx) < W / 2 / s.Z && q.y > s.camy - s.CY / s.Z && q.y < s.camy + (H - s.CY) / s.Z).length;`;
(async () => {
  const b = await chromium.launch({ channel: 'chrome' }), err = [], ok = (n, v, x) => { if (!v) process.exitCode = 1; console.log(v ? '통과' : '실패', n, x === undefined ? '' : x); };
  const mk = async (init, size) => { const c = await b.newContext({ ...devices['Galaxy S9+'], viewport: size || { width: 360, height: 780 } }), p = await c.newPage(); p.on('pageerror', e => err.push(e.stack.slice(0, 300))); if (init) await p.addInitScript(init); await p.goto(PAGE); await p.addScriptTag({ content: BOT }); return p; };
  const S = async (p, n) => { if (shots) await p.screenshot({ path: shots + '/' + n + '.png' }); };

  let p = await mk(); await p.tap('[data-game=roll]'); await p.waitForTimeout(500); await S(p, 'r0');
  ok('첫 곳만 열림', await p.evaluate(() => document.querySelectorAll('[data-spot]:not(:disabled)').length === 1 && document.getElementById('rollfar').disabled && document.getElementById('best-roll').textContent === '새 게임'));

  // 실제 터치: 민 쪽으로 구르고, 떼면 선다. 손가락이 멀어지면 기준점이 따라와 곧바로 되돌아갈 수 있다
  await p.tap('[data-spot="0"]'); await p.waitForTimeout(1500); await S(p, 'r1');
  const cd = await p.context().newCDPSession(p), T = (type, x, y) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }), st = () => p.evaluate(() => { const s = game.test.st(); return { x: s.x, y: s.y, vx: s.vx, vy: s.vy, left: s.left }; }), nap = ms => p.waitForTimeout(ms);
  await p.evaluate(() => { game.test.birth(); const u = game.update; window.empty = () => { game.test.items().length = 0; }; game.update = d => { empty(); u(d); }; });
  const drag = async (x0, y0, dx, dy, n) => { const L = []; for (let i = 1; i <= n; i++) { L.push(T('touchMove', x0 + dx * i / n, y0 + dy * i / n)); await nap(16); } await Promise.all(L); };
  await T('touchStart', 180, 620); await drag(180, 620, 90, 0, 8); await nap(500); let a = await st(); ok('오른쪽으로 밀기', a.vx > 150 && Math.abs(a.vy) < 40, Math.round(a.vx)); await S(p, 'r2');
  await drag(270, 620, -56, 0, 6); await nap(1200); a = await st(); ok('되돌리기(56px만 되밀어도 왼쪽)', a.vx < -90, Math.round(a.vx));
  await T('touchEnd'); await nap(900); a = await st(); ok('떼면 멈춤', Math.hypot(a.vx, a.vy) < 12, Math.hypot(a.vx, a.vy).toFixed(1));

  // 멈춤 중에는 시계도 공도 서 있고, 이어서 하면 그대로 간다
  await T('touchStart', 180, 620); await drag(180, 620, 0, -60, 5); await nap(200); await p.evaluate(() => pause()); a = await st(); await nap(400); let c = await st(); ok('멈춤', a.left === c.left && a.y === c.y && await p.evaluate(() => state === 'pause')); await T('touchEnd');
  await p.tap('#go'); await nap(700); c = await st(); ok('재개하면 손 뗀 채로', c.left < a.left && Math.hypot(c.vx, c.vy) < 20);
  // 화살표 글쇠
  await p.keyboard.down('ArrowDown'); await nap(1000); c = await st(); await p.keyboard.up('ArrowDown'); await nap(1200); a = await st(); ok('화살표로도', c.vy > 100 && Math.abs(a.vy) < 15);

  // 봇: 곳마다 N판. 앞서 진 횟수(lose)를 주면 그만큼 도움을 받는 도전을 잰다
  const play = async (no, lose) => {
    const q = await mk(), r = await q.evaluate(async ([no, lose, N]) => {
      paint = () => {}; const out = [];
      for (const o of [{ react: 0.3, wrong: 0, dodge: 0.8 }, { react: 0.6, wrong: 0.33, dodge: 0.3, blind: 1 }, { react: 0.3, wrong: 0, dodge: 1, free: 1 }]) {
        const time = [], R = { win: 0, count: 0, gem: 0, few: 0, seen: 0, long: 0, most: 0, stuck: 0, lost: 0, far: 0 };
        for (let k = 0; k < N; k++) {
          localStorage.clear(); if (lose) save.set('mercy', JSON.stringify({ roll: [no, lose, 0] })); open1(no); if (o.free) game.test.ghost(true); const bot = mkBot(o); let few = 0, mark = null;
          go(no, bot, 90, i => { if (i % 6) return; const s = game.test.st(); if (s.won || s.lost) return; R.seen++; R.most = Math.max(R.most, game.test.items().length); if (food(s) < 6) { R.few++; R.long = Math.max(R.long, ++few / 10); } else few = 0;
            if (s.goal && Math.hypot(s.goal.x - s.x, s.goal.y - s.y) > Math.hypot(W, H) / s.ZT) R.far++; if (s.gem && s.gem.life > 14.8 && Math.hypot(s.gem.x - s.x, s.gem.y - s.y) > Math.hypot(W, H) / s.ZT * 0.75) R.far++;
            if (i % 240 === 0) { if (mark && Math.hypot(s.x - mark[0], s.y - mark[1]) < s.D * 0.8 && s.count === mark[2] && !free()) R.stuck++; mark = [s.x, s.y, s.count]; } });
          const s = game.test.st(); if (s.won) { R.win++; time.push(s.used); } if (s.gotGem) R.gem++; R.count += s.count; if (state === 'play') R.lost++; state = 'menu';
        }
        time.sort((a, b) => a - b); out.push({ win: Math.round(R.win / N * 100), sec: Math.round(time[time.length >> 1] || 0), lo: Math.round(time[0] || 0), hi: Math.round(time[time.length - 1] || 0), count: Math.round(R.count / N), gem: Math.round(R.gem / N * 100), few: +(R.few / R.seen * 100).toFixed(1), long: R.long, most: R.most, stuck: R.stuck, lost: R.lost, far: R.far }); await new Promise(f => setTimeout(f, 0));
      } return out;
    }, [no, lose, lose ? Math.ceil(N / 2) : N]); await q.context().close(); return r;
  };
  const all = [0, 1, 2, 3, 4, 5, 6], rows = await Promise.all(all.map(no => play(no, 0))), again = await Promise.all([3, 4, 5, 6].map(no => play(no, 2))), show = r => `${r.win}%(${r.sec}초, ${r.lo}~${r.hi})`;
  console.log('곳  보통 / 헤맴 / 안 부딪힘: 통과%(가운데 시간), 붙인 수, 보물 붙인 비율, 먹을 것 여섯 미만인 때, 물건 최다'); rows.forEach((r, i) => console.log(i + 1, r.map(show).join('  '), ' 개수', r[0].count, ' 보물', r[0].gem + '%', ' 여섯 미만', r[0].few + '%(' + r[0].long + '초까지)', ' 최다', Math.max(...r.map(q => q.most))));
  console.log('두 번 진 뒤의 도전(뒤 네 곳) 보통 / 헤맴:', again.map(r => r[0].win + '/' + r[1].win).join('  '));
  ok('앞 세 곳: 보통 90% 이상, 헤맴 60% 이상', rows.slice(0, 3).every(r => r[0].win >= 90 && r[1].win >= 60)); ok('뒤 네 곳: 보통 90% 이상(3학년 손 85% 이상), 헤맴 40% 이상', rows.slice(3).every(r => r[0].win >= 90 && r[1].win >= 40));
  ok('안 부딪히면 반드시 통과', rows.every(r => r[2].win >= (N < 50 ? 95 : 98)), rows.map(r => r[2].win).join(' ')); ok('거푸 지면 쉬워진다', again.every((r, i) => r[1].win >= Math.min(90, rows[i + 3][1].win + 10))); ok('보통이 걸리는 시간 35~72초', rows.every(r => r[0].sec >= 35 && r[0].sec <= 72));
  ok('먹을 것이 늘 있다', rows.every(r => r.every(q => q.few < 3 && q.long < 4))); ok('끼어서 못 움직이는 일 없음', rows.every(r => r.every(q => !q.stuck)), rows.map(r => r.map(q => q.stuck).join('/')).join(' ')); ok('물건이 끝없이 늘지 않는다', rows.every(r => r.every(q => q.most < 420))); ok('목표와 보물이 늘 닿을 자리에', rows.every(r => r.every(q => !q.far))); ok('끝나지 않는 판 없음', rows.every(r => r.every(q => !q.lost)));

  // 붙이는 순간 저장, 결과창, 다음 곳
  await p.evaluate(() => { localStorage.clear(); open1(1); game.test.birth(); const G = game.test; G.grow(4); step(1 / 60); const s = G.st(); s.gem.x = s.x; s.gem.y = s.y; step(1 / 60); }); ok('보물은 붙인 순간 저장', await p.evaluate(() => roBook().s[1] === 4 && game.test.st().gotGem));
  await p.evaluate(() => { const G = game.test; G.grow(7.7); step(1 / 60); const s = G.st(); s.goal.x = s.x; s.goal.y = s.y; step(1 / 60); }); ok('목표를 붙인 순간 저장', await p.evaluate(() => roBook().s[1] === 7 && game.test.st().won > 0)); await S(p, 'r3');
  await p.evaluate(() => { go(1, null, 5); }); await p.waitForFunction(() => !document.getElementById('panel').hidden); await nap(900); await S(p, 'r4'); const text = id => p.textContent('#' + id);
  ok('결과창 글', await text('ptitle') === '교실 바닥 졸업!' && await text('go') === '다음 곳으로' && await text('home') === '지도로' && (await text('pstars')).startsWith('책상!'), await text('pstars')); ok('이리와가 버스에 탄다', (await text('pgot')).includes('이리와'), await text('pgot'));
  await p.tap('#go'); await nap(200); ok('다음 곳으로', await p.evaluate(() => state === 'play' && arg === 2));
  const back = async () => { await p.evaluate(() => history.back()); await nap(250); return p.evaluate(() => state + (document.getElementById('places').hidden ? '' : ' 지도') + (document.getElementById('menu').hidden ? '' : ' 첫화면')); }, seq = [await back(), await back(), await back()].join('>'); ok('뒤로 가기', seq === 'pause>menu 지도>menu 첫화면', seq);
  // 세 번 지면 다음 곳이 열린다
  const lose3 = await p.evaluate(async () => { localStorage.clear(); const out = []; for (let i = 0; i < 3; i++) { open1(3); game.test.birth(); game.test.aim(1, 0); step(1 / 60); game.test.time(0.01); go(3, null, 4); await new Promise(f => setTimeout(f, 700)); out.push(state + ':' + document.getElementById('pnote').textContent + ':' + document.getElementById('again').hidden); } return out; }); ok('세 번 지면 넘어간다', lose3[1].includes('모자랐다') && lose3[1].endsWith(':true') && lose3[2].includes('바람을 타고 다음 곳에 떨어졌다') && lose3[2].endsWith(':false'), lose3[2]); await nap(900); await S(p, 'r5');
  await p.tap('#go'); await nap(200); ok('봐준 곳으로', await p.evaluate(() => arg === 4 && state === 'play')); await p.evaluate(() => rollMap()); ok('지도에서도 열려 있다', await p.evaluate(() => !document.querySelectorAll('[data-spot]')[4].disabled));

  // 끝까지 굴리기: 곳을 넘으면 자를 다시 맞추고 시간이 는다. 은하수까지 가면 걸린 시간이 남는다
  const far = await p.evaluate(() => { localStorage.clear(); save.set('rollbook', JSON.stringify({ s: [1], seen: [] })); rollMap(); const locked = document.getElementById('rollfar').disabled; open1(-1); game.test.birth(); game.test.aim(1, 0); const L = [], G = game.test; for (let i = 0; i < 7; i++) { G.grow(7.8); step(1 / 60); const s = G.st(), was = s.left; s.goal.x = s.x; s.goal.y = s.y; for (let k = 0; k < 3; k++) step(1 / 60); const e = G.st(); L.push(e.at + ':' + (i < 6 ? Math.round(e.left - was) + ':' + e.D.toFixed(1) : e.won > 0)); go(-1, null, 0.5); } return [locked, L.join(' '), record('roll-time') > 0, roBook().far, G.stuck().length > 0]; });
  ok('끝까지 굴리기', !far[0] && far[1] === '1:36:1.0 2:36:1.0 3:36:1.0 4:36:1.0 5:36:1.0 6:36:1.0 6:true' && far[2] && far[3] === 7000, JSON.stringify(far)); await p.evaluate(() => go(-1, null, 5)); await p.waitForFunction(() => !document.getElementById('panel').hidden); ok('은하수까지 간 결과창', await text('ptitle') === '은하수까지 다 먹었다!' && /초$/.test(await text('pscore')), await text('pscore'));

  // 색과 도감
  ok('도감 차례와 이름', await p.evaluate(() => { const L = RO_DEX.flat(); return L.length === new Set(L).size && L.every(k => k.startsWith('pal') ? CAST[k.slice(3)] : RO_THINGS[k][0] && RO_ART.has(k)) && RO_PLACES.every((q, i) => [q.goal, q.gem].every(k => RO_DEX[i].includes(k)) && Object.keys(q.set).every(k => RO_THINGS[k])); }), await p.evaluate(() => RO_DEX.flat().length + '가지'));
  await p.evaluate(() => { save.set('rollbook', JSON.stringify({ s: [7, 7, 3, 1, 1, 0, 0], seen: ['bead', 'pal3', 'pencase'], skin: 0, far: 1500 })); rollMap(); }); await nap(500); await p.evaluate(() => document.querySelector('[data-skin="2"]').click()); ok('별로 열린 색 고르기', await p.evaluate(() => roBook().skin === 2 && document.querySelector('[data-skin="3"]').disabled && roBook().seen.length === 3)); await S(p, 'r6');

  // 퍼즐에 쓸 장면: 늘 같은 그림
  ok('퍼즐 장면', await p.evaluate(() => { const old = [W, H], shot = () => { W = 300; H = 400; cv.width = 600; cv.height = 800; cx.setTransform(2, 0, 0, 2, 0, 0); Games.roll(0).still().draw(); const u = cv.toDataURL(); [W, H] = old; return u; }; const a = shot(); return a.length > 50000 && a === shot(); }));

  // 화면 크기 넷: 점수 쪽지와 목표 그림이 겹치지 않고, 돌려도 공이 가운데에 있다
  for (const [w, h] of [[360, 640], [360, 780], [390, 844], [780, 360]]) { const q = await mk(null, { width: w, height: h }); const r = await q.evaluate(() => { open1(3); game.test.birth(); go(3, mkBot({ react: 0.3, wrong: 0, dodge: 1 }), 6); game.draw(); cx.font = '700 17px Gaegu,sans-serif'; const wide = (cx.measureText(hudB).width + 26) / scale + 7, s = game.test.st(), pic = Math.max(W / 2, wide + 35), btn = $('pause').getBoundingClientRect().left / scale; return [wide, Math.min(pic - 31, btn - 62), food(s), Math.round((s.x - s.camx) * s.Z)]; }); ok(w + '×' + h, r[0] < r[1] && r[2] >= 4 && Math.abs(r[3]) < 40, r.map(v => Math.round(v)).join(' ')); await S(q, 'r-' + w + 'x' + h);
    if (w === 360 && h === 780) { await q.evaluate(() => { open1(5); game.test.birth(); go(5, mkBot({ react: 0.3, wrong: 0, dodge: 1 }), 5); state = 'play'; }); await q.setViewportSize({ width: 780, height: 360 }); await q.waitForTimeout(200); const e = await q.evaluate(() => { const was = state; if (state === 'pause') resume(); cancelAnimationFrame(raf); step(1 / 60); const s = game.test.st(); return [was, W > H, Math.abs(s.CX - W / 2) < 1, food(s)]; }); ok('회전', e[0] === 'pause' && e[1] && e[2] && e[3] >= 6, JSON.stringify(e)); } await q.context().close(); }

  // 그리는 시간
  const draw = await p.evaluate(() => { const out = []; for (let no = 0; no < 7; no++) { open1(no); game.test.birth(); const keep = paint; paint = () => {}; const bot = mkBot({ react: 0.3, wrong: 0, dodge: 1 }); let sum = 0, n = 0; go(no, bot, 40, i => { if (i % 4) return; const a = performance.now(); game.draw(); sum += performance.now() - a; n++; }); paint = keep; out.push(sum / n); state = 'menu'; } return out; }); ok('한 번 그리기 평균 4ms 아래', draw.every(v => v < 4), draw.map(v => v.toFixed(2)).join(' '));

  p = await mk("localStorage.setItem('busgame.rollbook','{\"s\":{\"a\":1},\"seen\":\"x\",\"skin\":99,\"far\":\"y\"}');localStorage.setItem('busgame.mercy','[]')"); ok('망가진 저장값', await p.evaluate(() => { const k = roBook(); rollMap(); return k.s.join('') === '0000000' && !k.seen.length && k.skin === 0 && k.far === 0 && document.querySelectorAll('[data-spot]').length === 7; }));
  p = await mk("Object.defineProperty(window,'localStorage',{get(){throw new Error('x')}})"); ok('저장 불가 기기', await p.evaluate(() => { open1(0); game.test.birth(); game.test.grow(7.8); step(1 / 60); const s = game.test.st(); s.goal.x = s.x; s.goal.y = s.y; step(1 / 60); return roBook().s[0] & 1; }) === 1);
  ok('화면 오류 없음', !err.length, err.join('\n')); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
