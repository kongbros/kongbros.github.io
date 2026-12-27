// 지각이다!의 이야기와 기록: 20일의 글, 4주차 잠김, 세 번 지면 넘어가기, 옛 저장값, 경주·교장·버스, 띠, 우산·매트리스·풍선의 셈, 멈춤·회전·화면 크기.
const { chromium, devices, PAGE } = require('./lib.cjs'), bot = require('./run-bot.cjs');
(async () => {
  const b = await chromium.launch({ channel: 'chrome' }), err = [], ok = (n, v, x) => console.log(v ? '통과' : '실패', n, x === undefined ? '' : x);
  const open = async (vp, init) => { const c = await b.newContext({ ...devices['Galaxy S9+'], viewport: vp || { width: 360, height: 780 } }), p = await c.newPage(); p.on('pageerror', e => err.push(e.stack.slice(0, 300))); if (init) await p.addInitScript(init); await p.goto(PAGE); return p; };
  const book = (stars, more) => `localStorage.setItem('busgame.runbook',JSON.stringify(${JSON.stringify(Object.assign({ stars }, more))}));`;
  let p = await open();

  // 1. 날마다의 글: 시작할 때 까닭, 도착하면 한마디와 별 밑 낱말(7자 이내), 지면 까닭에 맞는 글
  const days = await p.evaluate(async () => {
    paint = () => {}; const out = []; const E = end; end = (m, x) => { window.R = { m, x }; state = 'menu'; };
    for (let d = 0; d < RUN_DAYS.length; d++) {
      start('run', d); cancelAnimationFrame(raf); const c = game.test.extra().card, why = c.lines.map(l => l[0]).join(' '), T = game.test; T.jumpTo(T.goal); for (let i = 0; i < 200 && state === 'play'; i++) step(1 / 60);
      out.push({ d, head: c.head, why, m: R.m, say: R.x.say, tags: R.x.tags, next: R.x.next, saved: runBook().stars[d] });
    }
    end = E; return out;
  });
  const want = await p.evaluate(() => RUN_DAYS.map(d => [d.why, d.bye, d.name]));
  ok('20일 모두 까닭과 도착 한마디가 있음', want.length === 20 && want.every(w => w[0] && w[1]) && new Set(want.map(w => w[0])).size === 20 && new Set(want.map(w => w[1])).size === 20);
  ok('시작 쪽지와 결과창에 그대로 나옴', days.every((x, i) => x.why === want[i][0] && x.say === want[i][1] && x.m === want[i][2] + (i > 14 ? ' 탑승 성공!' : ' 등교 성공!') && x.next === (i < 19 ? i + 1 : -1)), days.filter((x, i) => x.say !== want[i][1]).map(x => x.d));
  ok('별 밑 낱말은 7자 이내', days.every(x => x.tags.length === 3 && x.tags.every(t => t.length <= 7)), days[0].tags.join(', '));
  ok('도착한 순간 저장', days.every(x => x.saved & 1));
  const lost = await p.evaluate(() => {
    const E = end, out = {}; end = (m, x) => { window.R = { m, x }; state = 'menu'; }; const T0 = ['cone', 'cones', 'puddle', 'board', 'scooter', 'bird', 'banner', 'pit', 'dog', 'melon', 'tower', 'wash', 'ball', 'bag'];
    for (const [d, L] of [[3, T0], [17, ['ball', '']], [3, ['']]]) for (const k of L) { save.set('mercy', ''); start('run', d); cancelAnimationFrame(raf); if (k) game.test.extra().blame[{ cones: 'cone', bag: 'ball' }[k] || k] = 2; game.test.left(0.001); for (let i = 0; i < 200 && state === 'play'; i++) step(1 / 60); out[d + (k || '안 부딪힘')] = R.m + ' ' + R.x.say; }
    end = E; return out;
  });
  ok('실패 글이 까닭을 따름', new Set(Object.values(lost)).size === 15 && lost['3안 부딪힘'].includes('시계를 못') && lost['17안 부딪힘'].includes('버스를 놓쳤다! 안 부딪혔는데 신호등을 못'), Object.values(lost).slice(-3).join(' / '));

  // 2. 잠김과 열림, 옛 저장값
  p = await open(null, book([7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 1], { fit: 3 })); await p.tap('[data-game=run]');
  const locked = () => p.evaluate(() => [...document.querySelectorAll('[data-day]')].map(x => x.disabled ? '-' : x.className === 'now' ? '*' : 'o').join(''));
  ok('3주차 금요일 전에는 4주차가 잠김', await locked() === 'oooooooooooooo*-----', await locked());
  p = await open(null, book([7, 3, 1, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 1, 5], { fit: 3 })); await p.tap('[data-game=run]');
  ok('옛 15일 기록: 별 그대로, 4주차 월요일 열림', await locked() === 'ooooooooooooooo*----' && await p.textContent('#mapstars') === '별 39/60', await p.textContent('#mapstars'));
  ok('4주차 제목', (await p.textContent('#days')).includes('4주차 학원 버스'));
  const kept = await p.evaluate(() => { start('run', 15); cancelAnimationFrame(raf); game.test.jumpTo(game.test.goal); step(1 / 60); const s = JSON.parse(localStorage.getItem('busgame.runbook')); state = 'menu'; return JSON.stringify(s); });
  ok('4주차를 깨도 앞의 별과 옷이 그대로', kept.startsWith('{"stars":[7,3,1,7,7,7,7,7,7,7,7,7,7,1,5,'), kept);

  // 3. 세 번 지면 다음 날이 열린다. 쓰러지는 동안 나가도 센다
  p = await open(null, book([1, 1])); await p.tap('[data-game=run]');
  const lose = quit => p.evaluate(async quit => { start('run', 2); cancelAnimationFrame(raf); game.test.left(0.001); step(1 / 60); if (quit) { state = 'menu'; map(); return; } for (let i = 0; i < 80 && state === 'play'; i++) step(1 / 60); }, quit);
  await lose(true); await lose(false); await p.waitForTimeout(700); const two = await p.evaluate(() => document.getElementById('again').hidden);
  await lose(false); await p.waitForTimeout(1500); const three = await p.evaluate(() => [document.getElementById('pnote').textContent, document.getElementById('go').textContent, document.getElementById('again').hidden].join('|'));
  ok('두 번 지면 아직', two); ok('세 번 지면 다음 날로', three === '세 번 지각했다. 선생님이 한숨 쉬고 넘어가 주셨다.|다음 날로|false', three);
  await p.tap('#go'); ok('단추를 누르면 다음 날', await p.evaluate(() => arg === 3 && state === 'play')); await p.evaluate(() => { state = 'menu'; map(); }); ok('달력에도 열림', await locked() === 'ooo*' + '-'.repeat(16), await locked());
  ok('마지막 날은 넘어갈 곳이 없음', await p.evaluate(() => { let bad = false; for (let k = 0; k < 4; k++) { start('run', 19); cancelAnimationFrame(raf); game.test.left(0.001); const E = end; end = (m, x) => { bad = bad || x.pass !== undefined; state = 'menu'; }; for (let i = 0; i < 80 && state === 'play'; i++) step(1 / 60); end = E; } return !bad; }));

  // 4. 경주와 버스. 띠
  p = await open(); await p.evaluate(bot);
  const race = await p.evaluate(() => { const o = { clean: 0, win: 0, lose: 0, wrong: 0 }; for (let i = 0; i < 140; i++) { save.set('mercy', ''); const r = go(7, i < 40 ? 0 : 0.14); if (!r.win) continue; const won = r.R.x.say === RUN_DAYS[7].bye; if (won !== r.x.rival < r.x.goal || !won && r.R.x.say !== '금방가는 벌써 앉아 있었다') o.wrong++; if (i < 40 && won) o.clean++; o[won ? 'win' : 'lose']++; } return o; });
  ok('경주: 안 부딪히면 이기고, 지는 판의 글도 나옴', race.clean === 40 && race.lose > 0 && !race.wrong, JSON.stringify(race));
  const bus = await p.evaluate(() => { const o = []; for (let d = 15; d < 20; d++) { const L = [], mood = new Set(); const r = go(d, 0, false, (g, i) => { const x = g.test.extra(); mood.add(x.bus.mood); if (i === 600 || !x.fin) L.push(x.near2); }); o.push([L[0], L[Math.floor(L.length / 2)], L[L.length - 1], r.win, [...mood].join('')]); } return o; });
  ok('버스: 잘 달리면 점점 가까워지고 친구가 웃는다', bus.every(x => x[3] && x[2] > x[0] + 0.12 && x[4].includes('2')), bus.map(x => x.slice(0, 3).map(v => v.toFixed(2)).join('>')).join('  '));
  const belt = await p.evaluate(() => {
    localStorage.removeItem('busgame.runbelt'); const out = [], seen = []; start('run', -1); cancelAnimationFrame(raf); const none = game.test.extra().band;
    for (let i = 0; i < 60 && runBelt().n < 7; i++) { const was = runBelt(), r = go(-1, 0, i % 2 === 0), now = runBelt(); if (now.n > was.n) { seen.push(now.n); if (now.n !== was.n + 1 || now.d) out.push('건너뜀 ' + JSON.stringify([was, now])); if (!r.R.x.say.includes(RUN_BELTS[now.n][0] + '를 맸다!')) out.push('글 ' + r.R.x.say); } else if ((now.d & was.d) !== was.d) out.push('목표가 지워짐'); }
    start('run', 0); cancelAnimationFrame(raf); const band = game.test.extra().band; state = 'menu'; return { none, seen: seen.join(''), out, band, last: go(-1, 0.4).R.x.note };
  });
  ok('띠: 기록이 없으면 안 매고, 하나씩 올라 검은 띠까지', belt.none === -1 && belt.seen === '1234567' && !belt.out.length && belt.band === 7 && !belt.last, JSON.stringify(belt));

  // 5. 새 발판과 우산의 셈
  const phys = await p.evaluate(() => {
    const run = (k, v, act) => { start('run', -1); cancelAnimationFrame(raf); const T = game.test; T.solo(k, v); let hi = 0, low = 0; for (let i = 0; i < 60 * 4; i++) { act && act(T, i); step(1 / 60); const s = T.st(); hi = Math.max(hi, s.y); if (s.vy < low) low = s.vy; } return { hi, low, hits: T.st().hits, used: T.things().length }; };
    const mat = [270, 400, 520].map(v => Math.round(run(24, v, (T, i) => { if (i === 5) game.down(100, 600); }).hi)), plain = Math.round(run(24, 400).hi);
    // 풍선: 첫 풍선에만 맞춰 한 번 톡 뛰면 나머지는 저절로 건넌다
    const loon = [270, 400, 520].map(v => { let jumped = false; return run(26, v, T => { const pit = T.things().find(o => o.k === 'pit'); if (!jumped && pit && (pit.x - 84) / v < 0.2) { jumped = true; T.jump(); game.up(); } }).hits; });
    start('run', -1); cancelAnimationFrame(raf); game.test.power('brolly'); game.test.jump(); let fall = 0; for (let i = 0; i < 70; i++) { step(1 / 60); fall = Math.min(fall, game.test.st().vy); } const glide = Math.round(fall); game.up(); for (let i = 0; i < 6; i++) step(1 / 60); return { mat, plain, loon, glide, after: Math.round(game.test.st().vy) };
  });
  ok('매트리스는 늘 같은 높이(누르고 있어도)', phys.mat.every(h => Math.abs(h - phys.plain) < 14) && phys.plain > 210 && phys.plain < 245, phys.mat.join(', ')); ok('풍선은 첫 박자만 맞추면 건넌다', phys.loon.every(h => h === 0)); ok('우산: 누르면 천천히, 떼면 다시 떨어진다', phys.glide === -130 && phys.after < -200, phys.glide + ' / ' + phys.after);

  // 6. 망가진 저장값, 저장이 막힌 기기
  for (const v of ['abc', 'null', '[]', '{"n":99,"d":-1}', '{"n":"x","d":{}}', '7']) { p = await open(null, `localStorage.setItem('busgame.runbelt','${v}');localStorage.setItem('busgame.mercy','${v}');localStorage.setItem('busgame.run4','${v}')`); await p.tap('[data-game=run]'); if (!await p.evaluate(() => { start('run', -1); cancelAnimationFrame(raf); for (let i = 0; i < 90; i++) step(1 / 60); map(); return document.getElementById('belt').textContent.length > 3; })) ok('망가진 띠 저장값 ' + v, false); }
  p = await open(null, "Object.defineProperty(window,'localStorage',{get(){throw new Error('x')}})"); await p.evaluate(bot); ok('저장이 막힌 기기에서도 띠와 달력이 돈다', await p.evaluate(() => { for (let i = 0; i < 3; i++) go(-1, 0, true); map(); return runBelt().n > 0 && document.getElementById('map').textContent.includes('저장되지 않아요'); }));

  // 7. 멈춤·재개·회전, 화면 크기마다 시작·새것·도착에서 글이 화면 안에
  p = await open(); const turn = await p.evaluate(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)); const out = []; for (const d of [7, 13, 16, -1]) { start('run', d); await wait(250); pause(); const a = state, s = game.test.st().m; await wait(150); const still = game.test.st().m === s; resume(); await wait(150); out.push(a === 'pause' && still && game.test.st().m > s); state = 'menu'; } return out.every(Boolean); }); ok('멈춤과 재개', turn);
  for (const [w, h] of [[360, 640], [360, 780], [390, 844], [780, 360]]) {
    p = await open({ width: w, height: h }); const out = await p.evaluate(() => {
      const bad = [], T = cx.fillText.bind(cx), seen = {}; let on = ''; cx.fillText = (s, x, y) => { const m = cx.getTransform(), k = m.a, w = cx.measureText(s).width * k, X = m.a * x + m.c * y + m.e, l = cx.textAlign === 'center' ? X - w / 2 : X; if (seen.who && (l < 0 || l + w > cv.width)) bad.push(on + ' ' + s); T(s, x, y); };
      const paperOnly = f => { seen.who = true; f(); seen.who = false; };
      for (let d = -1; d < RUN_DAYS.length; d++) { start('run', d); cancelAnimationFrame(raf); on = d + '일'; const c = game.test.extra(); game.test.things().length = 0; for (let i = 0; i < 12; i++) game.update(1 / 60); // 쪽지와 안내 글만 잰다: 건물 간판은 화면 밖으로 나가는 것이 맞다
        const names = c.card ? c.card.lines.map(l => l[0]) : []; cx.font = "700 27px Gaegu"; for (const s of names) for (const w of s.split(' ')) if (cx.measureText(w).width > Math.min(W, 460) - 80) bad.push('긴 낱말 ' + w); cx.font = "34px 'Do Hyeon'"; if (d > 0 && cx.measureText(RUN_DAYS[d].tip).width > W - 24) bad.push('긴 안내 ' + RUN_DAYS[d].tip); game.draw(); }
      state = 'menu'; return bad; });
    ok(w + '×' + h + '에서 글이 화면 안에 듦', !out.length, out.slice(0, 4).join(', '));
  }
  console.log('화면 오류', err); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
