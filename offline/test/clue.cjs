// 범인은 이 안에: 사건을 많이 만들어 늘 한 명으로 좁혀지는지, 봇이 몇 번 조사로 잡는지, 터치·저장·회전·작은 화면을 본다. SHOTS=<폴더>면 화면도 남긴다.
const { chromium, devices, PAGE } = require('./lib.cjs');
(async () => {
  const b = await chromium.launch({ channel: 'chrome' }), err = [], shots = process.env.SHOTS, ok = (n, v, x) => { if (!v) process.exitCode = 1; console.log(v ? '통과' : '실패', n, x === undefined ? '' : x); };
  const mk = async (init, vp) => { const c = await b.newContext({ ...devices['Galaxy S9+'], viewport: vp || { width: 360, height: 780 } }), p = await c.newPage(); p.on('pageerror', e => err.push(e.stack.slice(0, 300))); if (init) await p.addInitScript(init); await p.goto(PAGE); return p; };
  const S = async (p, n) => { if (shots) await p.screenshot({ path: shots + '/' + n + '.png' }); };
  let p = await mk();
  ok('인물끼리 태그 셋 이상 다름', await p.evaluate(() => CL_CAST.every((a, i) => CL_CAST.every((c, j) => i >= j || CL_CATS.filter(k => a[k] !== c[k]).length >= 3))));
  const made = await p.evaluate(() => CL_CASES.map((_, no) => { let bad = 0, par = 0, slow = 0, easy = 0; for (let k = 0; k < 60; k++) { const t0 = performance.now(), Q = clMake(no); slow = Math.max(slow, performance.now() - t0); if (!Q) { bad++; continue; } par += Q.par; if (Q.min < CL_CASES[no][6]) easy++; const L = clLeft(Q.cast, Q.spots, Q.says); if (L.length !== 1 || L[0] !== Q.bad) bad++; if (Q.says.length && Q.says.filter(s => !s.set.includes(Q.bad[s.cat])).length !== 1) bad++; for (let m = 0; m < 1 << Q.spots.length; m++) if (!clLeft(Q.cast, Q.spots.filter((_, i) => m >> i & 1), Q.says).includes(Q.bad)) bad++; } return { no: no + 1, bad, par: par / 60, easy, slow: Math.round(slow) }; }));
  ok('사건은 모두 풀리고 범인이 덮이는 일 없음', made.every(m => !m.bad)); ok('만드는 시간 0.3초 안', made.every(m => m.slow < 300), Math.max(...made.map(m => m.slow)) + 'ms');
  console.log('바란 것보다 쉬운 사건(60개 중)', made.map(m => m.easy).join(' '));
  // 봇: 아무 데나 조사 / 남은 용의자를 가장 고르게 나누는 곳을 조사
  const bot = await p.evaluate(() => { const keep = paint; paint = () => {}; const out = CL_CASES.map((_, no) => [0, 1].map(smart => { let used = 0, star = 0; const N = 40; for (let k = 0; k < N; k++) {
    start('clue', no); cancelAnimationFrame(raf); const G = game.test; G.press('go'); let left = G.Q.cast;
    while (left.length > 1) { const L = G.Q.spots.map((s, i) => ({ s, i })).filter(o => !o.s.done); let pick = L[Math.floor(Math.random() * L.length)]; if (smart) { const cost = o => { const n = {}; left.forEach(c => { n[c[o.s.cat]] = (n[c[o.s.cat]] || 0) + 1; }); return Object.values(n).reduce((a, v) => a + v * v, 0); }; pick = L.sort((a, b) => cost(a) - cost(b))[0]; } G.press('s' + pick.i); G.press(G.ask() && G.ask().done ? 'ok' : G.right()); left = clLeft(G.Q.cast, G.facts, G.Q.says); }
    const s = G.st(); used += s.used; star += s.used <= G.Q.par ? 1 : 0; state = 'menu'; } return (used / N).toFixed(1) + '번(별 ' + Math.round(star / N * 100) + '%)'; })); paint = keep; return out; });
  console.log('사건  목표   아무 데나 / 잘 골라서'); bot.forEach((r, i) => console.log(String(i + 1).padStart(2), made[i].par.toFixed(1), r.join('  /  ')));

  // 실제 터치로 첫 사건을 끝까지
  await p.evaluate(() => { localStorage.clear(); menu(); }); await S(p, 'c0'); await p.tap('[data-game=clue]'); await p.waitForTimeout(200); await S(p, 'c1'); await p.tap('[data-case="0"]'); await p.waitForTimeout(400); await S(p, 'c2');
  const tap = async id => { const q = await p.evaluate(id => { const b = game.test.buttons().find(b => b.id === id); return b && [(b.x + b.w / 2) * scale, (b.y + b.h / 2) * scale]; }, id); if (!q) throw new Error('단추 없음 ' + id); await p.touchscreen.tap(q[0], q[1]); await p.waitForTimeout(320); };
  await tap('go'); await tap('s0'); await S(p, 'c3'); ok('단서 묻기', await p.evaluate(() => game.test.st().phase === 'ask'));
  const wrong = await p.evaluate(() => 'o' + game.test.ask().opts.find(v => 'o' + v !== game.test.right())); await tap(wrong); ok('틀리면 하트 -1', await p.evaluate(() => game.test.st().lives === 2)); await tap(await p.evaluate(() => game.test.right())); await p.waitForTimeout(900); await S(p, 'c4');
  ok('안 맞는 용의자만 덮임', await p.evaluate(() => { const G = game.test; return G.cards.every(k => k.out === !clLeft(G.Q.cast, G.facts, G.Q.says).includes(k.c)); }));
  await tap('point'); await S(p, 'c5'); await tap(await p.evaluate(() => 'c' + game.test.cards.findIndex(k => k.c === game.test.Q.bad))); ok('잡은 순간 저장', await p.evaluate(() => (clBook().s[0] & 1) === 1 && clBook().got > 0)); await p.waitForFunction(() => game.test.st().phase === 'reveal'); await p.waitForTimeout(3200); await S(p, 'c6');
  await p.waitForFunction(() => !document.getElementById('panel').hidden, {}, { timeout: 30000 }); await p.waitForTimeout(1200); await S(p, 'c7'); ok('결과창', await p.evaluate(() => document.getElementById('go').textContent === '다음 사건으로' && document.getElementById('home').textContent === '수첩으로')); await p.tap('#go'); await p.waitForTimeout(150); ok('다음 사건으로', await p.evaluate(() => state === 'play' && arg === 1));
  const back = async () => { await p.evaluate(() => history.back()); await p.waitForTimeout(250); return p.evaluate(() => state + (document.getElementById('files').hidden ? '' : ' 수첩') + (document.getElementById('menu').hidden ? '' : ' 첫화면')); };
  const seq = [await back(), await back(), await back()].join('>'); ok('뒤로 가기', seq === 'pause>menu 수첩>menu 첫화면', seq);
  // 하트를 다 쓰면 끝, 멈춤은 단추를 누르지 않는다
  ok('세 번 틀리면 도망', await p.evaluate(() => { start('clue', 1); const G = game.test; G.press('go'); for (let i = 0; i < 3; i++) { G.press('point'); G.tap(G.cards.find(k => !k.out && k.c !== G.Q.bad)); } return state === 'over'; }));
  ok('멈춤 중 눌림 없음', await p.evaluate(() => { start('clue', 1); const G = game.test, b = G.buttons()[0]; game.down(b.x + 9, b.y + 9); pause(); return G.st().phase === 'intro' && state === 'pause'; }));
  // 화면 크기마다 카드와 단추가 겹치지 않고 화면 안에 있다
  for (const [w, h] of [[360, 780], [360, 620], [320, 568], [780, 360], [820, 1180]]) { const q = await mk(null, { width: w, height: h }); const r = await q.evaluate(() => { start('clue', 11); cancelAnimationFrame(raf); const G = game.test; G.press('go'); step(1 / 60); const L = G.buttons(), T = G.st(); return { ok: L.every(b => b.x >= -1 && b.y >= T.TOP - 1 && b.x + b.w <= W + 1 && b.y + b.h <= H + 1) && L.every((a, i) => L.every((c, j) => i >= j || a.x + a.w <= c.x + 1 || c.x + c.w <= a.x + 1 || a.y + a.h <= c.y + 1 || c.y + c.h <= a.y + 1)), card: Math.round(90 * T.S * scale) }; }); ok(`배치 ${w}x${h}`, r.ok && r.card >= 40, '카드 폭 ' + r.card); await S(q, 'c_' + w + 'x' + h); await q.context().close(); }
  if (shots) { await p.evaluate(() => { start('clue', 9); cancelAnimationFrame(raf); const G = game.test; G.press('go'); for (const i of [0, 3]) { G.press('s' + i); G.press(G.ask().done ? 'ok' : G.right()); } for (let i = 0; i < 90; i++) step(1 / 60); }); await S(p, 'c8'); await p.evaluate(() => { save.set('casebook', JSON.stringify({ s: [7, 3, 7, 5, 1], got: 0b1010010110100101 })); files(); document.getElementById('files').scrollTop = 420; }); await S(p, 'c9'); }
  p = await mk("localStorage.setItem('busgame.casebook','[1,{}]')"); ok('망가진 저장값', await p.evaluate(() => { files(); return clBook().s.every(v => v === 0); }));
  p = await mk("Object.defineProperty(window,'localStorage',{get(){throw new Error('x')}})"); ok('저장 불가 기기', await p.evaluate(() => { start('clue', 0); game.test.caught(); return clBook().s[0] > 0; }));
  ok('화면 오류 없음', !err.length, err.join('\n')); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
