// 범인은 이 안에: 사건을 많이 만들어 늘 한 명으로 좁혀지는지, 봇이 몇 번 조사로 잡는지, 자백·항변, 쪽지와 마지막 사건, 그림 단서, 열림과 봐주기, 옛 저장값, 터치·저장·회전·작은 화면을 본다.
// SHOTS=<폴더>면 화면도 남긴다(그림 단서 표 pictable.png 포함).
const { chromium, devices, PAGE } = require('./lib.cjs');
(async () => {
  const b = await chromium.launch({ channel: 'chrome' }), err = [], shots = process.env.SHOTS, ok = (n, v, x) => { if (!v) process.exitCode = 1; console.log(v ? '통과' : '실패', n, x === undefined ? '' : x); };
  const mk = async (init, vp) => { const c = await b.newContext({ ...devices['Galaxy S9+'], viewport: vp || { width: 360, height: 780 } }), p = await c.newPage(); p.on('pageerror', e => err.push(e.stack.slice(0, 300))); if (init) await p.addInitScript(init); await p.goto(PAGE); return p; };
  const S = async (p, n) => { if (shots) await p.screenshot({ path: shots + '/' + n + '.png' }); };
  let p = await mk();

  // ---- 1. 인물과 사건 만들기
  ok('인물끼리 태그 셋 이상 다름', await p.evaluate(() => CAST.every((a, i) => CAST.every((c, j) => i >= j || CL_CATS.filter(k => a[k] !== c[k]).length >= 3))));
  ok('사건 열세 개, 마지막은 용의자 열여섯', await p.evaluate(() => CL_CASES.length === 13 && CL_CASES[12][3] === 16));
  const made = await p.evaluate(() => CL_CASES.map((_, no) => { let bad = 0, par = 0, slow = 0, easy = 0; for (let k = 0; k < 60; k++) { const t0 = performance.now(), Q = clMake(no, no === 12 ? CAST[k % 16] : null); slow = Math.max(slow, performance.now() - t0); if (!Q) { bad++; continue; } par += Q.par; if (Q.min < CL_CASES[no][6]) easy++; const L = clLeft(Q.cast, Q.spots.filter(s => !s.dud), Q.says); if (Q.spots.filter(s => s.dud).length !== CL_CASES[no][7]) bad++; if (L.length !== 1 || L[0] !== Q.bad) bad++; if (no === 12 && Q.bad !== CAST[k % 16]) bad++; if (Q.says.length && Q.says.filter(s => !s.set.includes(Q.bad[s.cat])).length !== 1) bad++; for (let m = 0; m < 1 << Q.spots.length; m++) if (!clLeft(Q.cast, Q.spots.filter((s, i) => !s.dud && m >> i & 1), Q.says).includes(Q.bad)) bad++; } return { no: no + 1, bad, par: par / 60, easy, slow: Math.round(slow) }; }));
  ok('사건은 모두 풀리고 범인이 덮이는 일 없음', made.every(m => !m.bad), JSON.stringify(made.filter(m => m.bad))); ok('만드는 시간 0.3초 안', made.every(m => m.slow < 300), Math.max(...made.map(m => m.slow)) + 'ms');
  console.log('바란 것보다 쉬운 사건(60개 중)', made.map(m => m.easy).join(' '));
  ok('끝내 못 만들어도 undefined가 되지 않음(쉬운 차선)', await p.evaluate(() => { const Q = clMake(12, CAST[3], true), R = clMake(2, null, true); return [Q, R].every(q => q && clLeft(q.cast, q.spots.filter(s => !s.dud), q.says).length === 1 && !q.spots.some(s => s.dud)); }));
  ok('단서 글이 값마다 셋, 꽝은 갈래마다 셋', await p.evaluate(() => CL_CATS.every(k => CL_TAGS[k][2].every(v => v[1].length === 3 && new Set(v[1]).size === 3) && CL_DUDS[k].length === 3)));
  ok('진짜 단서 글에 "없"이 없음', await p.evaluate(() => CL_CATS.every(k => CL_TAGS[k][2].every(v => v[1].every(t => !/없다|없었/.test(t))))));
  ok('바로 앞 사건에서 본 글이 되도록 안 나옴', await p.evaluate(() => { CL_PIC = 0; let again = 0, n = 0; const texts = () => { const G = game.test, o = []; G.press('go'); G.Q.spots.forEach((s, i) => { if (s.dud || s.set.length > 1) return; G.press('s' + i); o.push(G.ask().text); G.press(G.right()); }); return o; };
    for (let r = 0; r < 60; r++) { state = 'menu'; start('clue', 1); cancelAnimationFrame(raf); const A = texts(); state = 'menu'; start('clue', 2); cancelAnimationFrame(raf); const B = texts(); n += B.length; again += B.filter(t => A.includes(t)).length; } CL_PIC = 0.4; state = 'menu'; return n > 100 && again === 0; }));

  // ---- 2. 봇: 아무 데나 조사 / 남은 용의자를 가장 고르게 나누는 곳을 조사
  const bot = await p.evaluate(() => { const keep = paint; paint = () => {}; const out = CL_CASES.map((_, no) => [0, 1].map(smart => { let used = 0, star = 0; const N = 40; for (let k = 0; k < N; k++) {
    if (no === 12) save.set('casebook', JSON.stringify({ s: Array(12).fill(1), got: 0, last: -1 })); start('clue', no); cancelAnimationFrame(raf); const G = game.test; G.press('go'); let left = G.Q.cast;
    while (left.length > 1) { const L = G.Q.spots.map((s, i) => ({ s, i })).filter(o => !o.s.done); let pick = L[Math.floor(Math.random() * L.length)]; if (smart) { const cost = o => { const n = {}; left.forEach(c => { n[c[o.s.cat]] = (n[c[o.s.cat]] || 0) + 1; }); return Object.values(n).reduce((a, v) => a + v * v, 0); }; pick = L.sort((a, b) => cost(a) - cost(b))[0]; } G.press('s' + pick.i); if (!G.ask().done) G.press(G.right()); if (G.ask()) G.press('ok'); left = clLeft(G.Q.cast, G.facts, G.Q.says); }
    const s = G.st(); used += s.used; star += s.used <= G.Q.par ? 1 : 0; state = 'menu'; } return (used / N).toFixed(1) + '번(별 ' + Math.round(star / N * 100) + '%)'; })); paint = keep; save.set('casebook', '{}'); return out; });
  console.log('사건  목표   아무 데나 / 잘 골라서'); bot.forEach((r, i) => console.log(String(i + 1).padStart(2), made[i].par.toFixed(1), r.join('  /  ')));
  ok('봇이 열세 사건을 모두 끝냄', bot.length === 13);

  // ---- 3. 실제 터치로 첫 사건을 끝까지
  await p.evaluate(() => { localStorage.clear(); menu(); }); await S(p, 'c0'); await p.tap('[data-game=clue]'); await p.waitForTimeout(200); await S(p, 'c1'); await p.tap('[data-case="0"]'); await p.waitForTimeout(400); await S(p, 'c2');
  const tap = async id => { const q = await p.evaluate(id => { const b = game.test.buttons().find(b => b.id === id); return b && [(b.x + b.w / 2) * scale, (b.y + b.h / 2) * scale]; }, id); if (!q) throw new Error('단추 없음 ' + id); await p.touchscreen.tap(q[0], q[1]); await p.waitForTimeout(320); };
  await tap('go'); await p.evaluate(() => { CL_PIC = 0; }); await tap('s0'); await S(p, 'c3'); ok('단서 묻기', await p.evaluate(() => game.test.st().phase === 'ask'));
  const wrong = await p.evaluate(() => 'o' + game.test.ask().opts.find(v => 'o' + v !== game.test.right())); await tap(wrong); ok('틀리면 하트 -1', await p.evaluate(() => game.test.st().lives === 2)); await tap(await p.evaluate(() => game.test.right())); await p.waitForTimeout(900); await S(p, 'c4');
  ok('안 맞는 용의자만 덮임', await p.evaluate(() => { const G = game.test; return G.cards.every(k => k.out === !clLeft(G.Q.cast, G.facts, G.Q.says).includes(k.c)); }));
  await tap('point'); await S(p, 'c5'); await tap(await p.evaluate(() => 'c' + game.test.cards.findIndex(k => k.c === game.test.Q.bad))); ok('잡은 순간 저장', await p.evaluate(() => (clBook().s[0] & 1) === 1 && clBook().got > 0)); await p.waitForFunction(() => game.test.st().phase === 'reveal'); await p.waitForTimeout(3200); await S(p, 'c6');
  await p.waitForFunction(() => !document.getElementById('panel').hidden, {}, { timeout: 30000 }); await p.waitForTimeout(1200); await S(p, 'c7');
  ok('결과창: 한마디와 자백, 별 밑 낱말, 쪽지', await p.evaluate(() => { const t = id => document.getElementById(id).textContent; return t('go') === '다음 사건으로' && t('home') === '수첩으로' && t('psay').split('\n').length === 2 && t('psay').startsWith('"푸딩이 먼저 나를 불렀어.') && [...document.getElementById('pstars').children].every(d => d.lastChild.textContent.length > 0 && d.lastChild.textContent.length <= 7) && t('pnote') === '쪽지 조각을 주웠다: 누구게?'; }));
  await p.tap('#go'); await p.waitForTimeout(150); ok('다음 사건으로', await p.evaluate(() => state === 'play' && arg === 1));
  const back = async () => { await p.evaluate(() => history.back()); await p.waitForTimeout(250); return p.evaluate(() => state + (document.getElementById('files').hidden ? '' : ' 수첩') + (document.getElementById('menu').hidden ? '' : ' 첫화면')); };
  const seq = [await back(), await back(), await back()].join('>'); ok('뒤로 가기', seq === 'pause>menu 수첩>menu 첫화면', seq);

  // ---- 4. 자백과 항변, 놓침
  ok('자백과 항변이 열여섯 명 모두 있음', await p.evaluate(() => CL_VOICE.length === 16 && CL_VOICE.every(v => v.length === 2 && v.every(t => t.length > 2)) && CL_VOICE[CAST.findIndex(c => c.name === '조용희')][1] === '...아니.' && clSay('(말하다가 잠들었다)') === '(말하다가 잠들었다)' && clSay('...응. 나야.') === '"...응. 나야."'));
  ok('잘못 지목하면 그 아이 말풍선 1.6초, 하트 -1', await p.evaluate(() => { start('clue', 1); cancelAnimationFrame(raf); const G = game.test; G.press('go'); G.press('point'); const k = G.cards.find(k => k.c !== G.Q.bad); G.tap(k); const x = G.bub(), a = x && x.s === CL_VOICE[k.c.id][1] && x.t === 1.6 && G.st().lives === 2 && G.st().phase === 'play'; for (let i = 0; i < 110; i++) step(1 / 60); return a && !G.bub(); }));
  ok('세 번 틀리면 도망: 모두 덮이고 범인 얼굴이 커진 뒤 결과창', await p.evaluate(() => { start('clue', 1); cancelAnimationFrame(raf); const G = game.test; G.press('go'); for (let i = 0; i < 3; i++) { G.press('point'); G.tap(G.cards.find(k => !k.out && k.c !== G.Q.bad)); } const a = state === 'play' && G.st().phase === 'miss'; for (let i = 0; i < 40; i++) step(1 / 60); const c = G.cards.every(k => k.out === (k.c !== G.Q.bad)); for (let i = 0; i < 200; i++) step(1 / 60); return a && c && state === 'over'; }));
  if (shots) { await p.evaluate(() => { state = 'menu'; start('clue', 1); cancelAnimationFrame(raf); const G = game.test; G.press('go'); for (let i = 0; i < 3; i++) { G.press('point'); G.tap(G.cards.find(k => !k.out && k.c !== G.Q.bad)); } for (let i = 0; i < 100; i++) step(1 / 60); }); await S(p, 'e2_miss'); }
  ok('멈춤 중 눌림 없음', await p.evaluate(() => { state = 'menu'; start('clue', 1); const G = game.test, b = G.buttons()[0]; game.down(b.x + 9, b.y + 9); pause(); return G.st().phase === 'intro' && state === 'pause'; }));
  ok('"다시"로 들어오면 시작 글을 건너뜀, 다른 사건은 보임', await p.evaluate(() => { state = 'menu'; start('clue', 3); cancelAnimationFrame(raf); const a = game.test.st().phase === 'intro'; state = 'over'; start('clue', 3); cancelAnimationFrame(raf); const b = game.test.st().phase === 'play'; state = 'over'; start('clue', 4); cancelAnimationFrame(raf); const c = game.test.st().phase === 'intro'; state = 'menu'; start('clue', 4); cancelAnimationFrame(raf); const d = game.test.st().phase === 'intro'; state = 'menu'; return a && b && c && d; }));
  if (shots) { await p.evaluate(() => { state = 'menu'; save.set('casebook', '{}'); start('clue', 1); cancelAnimationFrame(raf); const G = game.test; G.press('go'); G.press('point'); G.tap(G.cards.find(k => k.c !== G.Q.bad)); step(1 / 60); step(1 / 60); }); await S(p, 'e1_bubble'); }

  // ---- 5. 꽝: 간파하면 0.9초 뒤 저절로, 속으면 하트 -1. 어느 쪽이든 아무도 덮이지 않는다
  ok('꽝 단서', await p.evaluate(() => { CL_PIC = 0; const o = [true, false].every(see => { state = 'menu'; start('clue', 6); cancelAnimationFrame(raf); const G = game.test; G.press('go'); G.press('s' + G.Q.spots.findIndex(s => s.dud)); G.press(see ? 'o-1' : 'o' + G.ask().opts[0]); const s = G.st(); return s.lives === (see ? 3 : 2) && !G.facts.length && G.cards.every(k => !k.out) && G.ask().done; }); CL_PIC = 0.4; return o; }));
  ok('꽝을 간파하면 0.9초 뒤 저절로 넘어감, 눌러도 넘어감', await p.evaluate(() => { state = 'menu'; start('clue', 6); cancelAnimationFrame(raf); const G = game.test; G.press('go'); G.press('s' + G.Q.spots.findIndex(s => s.dud)); G.press('o-1'); for (let i = 0; i < 45; i++) step(1 / 60); const a = G.st().phase === 'ask'; for (let i = 0; i < 15; i++) step(1 / 60); const c = G.st().phase === 'play'; state = 'menu'; start('clue', 6); cancelAnimationFrame(raf); const H = game.test; H.press('go'); H.press('s' + H.Q.spots.findIndex(s => s.dud)); H.press('o-1'); H.press('ok'); return a && c && H.st().phase === 'play'; }));
  ok('속은 꽝은 저절로 안 넘어감', await p.evaluate(() => { state = 'menu'; start('clue', 6); cancelAnimationFrame(raf); const G = game.test; G.press('go'); G.press('s' + G.Q.spots.findIndex(s => s.dud)); G.press('o' + G.ask().opts.find(v => v >= 0)); for (let i = 0; i < 180; i++) step(1 / 60); return G.st().phase === 'ask'; }));
  if (shots) { await p.evaluate(() => { CL_PIC = 0; state = 'menu'; start('clue', 6); cancelAnimationFrame(raf); const G = game.test; G.press('go'); G.press('s' + G.Q.spots.findIndex(s => s.dud)); step(1 / 60); }); await S(p, 'd1'); await p.evaluate(() => { game.test.press('o' + game.test.ask().opts.find(v => v >= 0)); step(1 / 60); }); await S(p, 'd2'); await p.evaluate(() => { start('clue', 2); cancelAnimationFrame(raf); step(1 / 60); CL_PIC = 0.4; }); await S(p, 'd3'); }

  // ---- 6. 그림 단서
  ok('조사하면 사진이 뜨는 몫이 열 번에 네 번쯤', await p.evaluate(() => { let n = 0, N = 0; CL_PIC = 0.4; for (let r = 0; r < 150; r++) { state = 'menu'; start('clue', 1); cancelAnimationFrame(raf); const G = game.test; G.press('go'); const i = G.Q.spots.findIndex(s => !s.dud && s.set.length === 1); G.press('s' + i); N++; if (G.ask().img) n++; } state = 'menu'; return n / N > 0.28 && n / N < 0.52; }));
  ok('사진이 뜨면 글은 사진 이름뿐이고 답이 하나로 읽힘', await p.evaluate(() => { CL_PIC = 1; let all = true, n = 0; for (let r = 0; r < 60; r++) { state = 'menu'; start('clue', 8); cancelAnimationFrame(raf); const G = game.test; G.press('go'); const i = G.Q.spots.findIndex(s => !s.dud && s.set.length === 1); if (i < 0) continue; G.press('s' + i); n++; const a = G.ask(); all = all && a.img && a.cap === CL_SHOT[a.s.cat] && a.opts.filter(v => v === G.Q.bad[a.s.cat]).length === 1 && new Set(a.opts).size === a.opts.length; G.press(G.right()); } CL_PIC = 0.4; state = 'menu'; return all && n > 30; }));
  // 갈래 × 값을 모두 늘어놓은 표: 모두 다른 그림이다(그림은 갈래와 값만으로 그려져 다른 태그가 들어갈 길이 없다)
  const table = await p.evaluate(() => {
    const cats = [...CL_CATS, 'bad'], z = 2, cell = 118, c = document.createElement('canvas'); c.width = (4 * cell + 90) * z; c.height = cats.length * (cell + 22) * z; const g = c.getContext('2d'); g.setTransform(z, 0, 0, z, 0, 0); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.textBaseline = 'middle';
    const hashes = {};
    cats.forEach((cat, r) => { const n = cat === 'bad' ? 3 : CL_TAGS[cat][2].length; g.fillStyle = '#222'; g.font = "15px 'Do Hyeon',sans-serif"; g.textAlign = 'left'; g.fillText(cat === 'bad' ? '꽝 사진' : CL_TAGS[cat][0], 4, r * (cell + 22) + cell / 2);
      hashes[cat] = []; for (let v = 0; v < n; v++) { const im = clShot(cat, v, z); g.drawImage(im, 90 + v * cell, r * (cell + 22), 112, 112); g.font = "13px 'Do Hyeon',sans-serif"; g.textAlign = 'center'; g.fillStyle = '#c33'; g.fillText(cat === 'bad' ? CL_BAD[v][1].slice(0, 12) : CL_TAGS[cat][2][v][0], 90 + v * cell + 56, r * (cell + 22) + 118);
        const d = im.getContext('2d').getImageData(0, 0, im.width, im.height).data; let h = 0; for (let i = 0; i < d.length; i += 97) h = (h * 31 + d[i]) | 0; hashes[cat].push(h); } });
    return { png: c.toDataURL('image/png'), hashes };
  });
  ok('그림 단서가 갈래마다 값마다 모두 다름', Object.values(table.hashes).every(L => new Set(L).size === L.length), Object.keys(table.hashes).length + '갈래');
  const fs = require('fs'), dir = shots || require('path').join(require('os').tmpdir(), 'busgame-clue'); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(dir + '/pictable.png', Buffer.from(table.png.split(',')[1], 'base64'));
  ok('같은 갈래·값이면 늘 같은 그림', await p.evaluate(() => CL_CATS.every(k => CL_TAGS[k][2].every((_, v) => clShot(k, v, 1.5).toDataURL() === clShot(k, v, 1.5).toDataURL()))));
  ok('머리 색 단추에 색 점', await p.evaluate(() => { CL_PIC = 0; for (let r = 0; r < 300; r++) { state = 'menu'; start('clue', 1); cancelAnimationFrame(raf); const G = game.test; G.press('go'); const i = G.Q.spots.findIndex(s => s.cat === 'hc' && !s.dud && s.set.length === 1); if (i < 0) continue; G.press('s' + i); const L = G.buttons().filter(b => b.id[0] === 'o' && b.id !== 'o-1'); CL_PIC = 0.4; return L.length === 3 && L.every(b => b.dot); } CL_PIC = 0.4; return false; }));
  if (shots) {
    await p.evaluate(() => { CL_PIC = 1; state = 'menu'; start('clue', 8); cancelAnimationFrame(raf); const G = game.test; G.press('go'); const i = G.Q.spots.findIndex(s => !s.dud && s.set.length === 1); G.press('s' + i); step(1 / 60); }); await S(p, 'f1_photo');
    await p.evaluate(() => { state = 'menu'; start('clue', 8); cancelAnimationFrame(raf); const G = game.test; G.press('go'); const i = G.Q.spots.findIndex(s => s.dud); G.press('s' + i); step(1 / 60); }); await S(p, 'f2_dudphoto'); await p.evaluate(() => { CL_PIC = 0.4; });
  }

  // ---- 7. 열림과 봐주기, 쪽지, 마지막 사건
  const book = (s, got, last, mercy) => p.evaluate(([s, got, last, mercy]) => { save.set('casebook', JSON.stringify({ s, got, last })); save.set('mercy', mercy ? JSON.stringify({ clue: mercy }) : '{}'); }, [s, got, last, mercy]);
  const caseState = () => p.evaluate(() => { files(); return [...document.querySelectorAll('#cases button')].map(e => e.disabled ? 0 : 1).join(''); });
  await book([], 0, -1); ok('처음엔 첫 사건만 열림', await caseState() === '1000000000000');
  await book(Array(12).fill(1), 0, -1); ok('열두 사건을 모두 풀면 마지막 사건이 열림', await caseState() === '1111111111111');
  await book([1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1], 0, -1); ok('하나라도 못 풀면 마지막 사건은 닫힘', await caseState() === '1111111111110');
  await book([1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1], 0, -1, [11, 3, 12]); ok('봐주기로는 마지막 사건이 안 열림(12번까지만)', await caseState() === '1111111111110');
  await book([1, 1], 0, -1, [4, 3, 5]); ok('세 번 진 사건 뒤가 열림', await caseState() === '1111110000000', await caseState());
  ok('3번 놓치면 다음 사건이 열림', await p.evaluate(() => { save.set('casebook', '{}'); save.set('mercy', '{}'); const out = []; for (let r = 0; r < 3; r++) { state = 'menu'; start('clue', 2); cancelAnimationFrame(raf); const G = game.test; G.press('go'); for (let i = 0; i < 3; i++) { G.press('point'); G.tap(G.cards.find(k => !k.out && k.c !== G.Q.bad)); } out.push(G.st().over3); if (r < 2) for (let i = 0; i < 260; i++) step(1 / 60); } const o = opened('clue', [1, 1, 0, 0]); return out.join() === 'false,false,true' && o[3] === true && !o[4]; }));
  await p.evaluate(() => { for (let i = 0; i < 260; i++) step(1 / 60); }); await p.waitForTimeout(700);
  ok('봐주기 결과창의 단추와 글', await p.evaluate(() => document.getElementById('go').textContent === '다음 사건으로' && document.getElementById('pnote').textContent.startsWith('세 번 놓쳤다')));
  await S(p, 'e3_mercy');
  ok('12번째 사건은 놓쳐도 봐주기가 없음', await p.evaluate(() => { save.set('mercy', '{}'); for (let r = 0; r < 4; r++) { state = 'menu'; start('clue', 11); cancelAnimationFrame(raf); const G = game.test; G.press('go'); for (let i = 0; i < 3; i++) { G.press('point'); G.tap(G.cards.find(k => !k.out && k.c !== G.Q.bad)); } if (G.st().over3) return false; for (let i = 0; i < 260; i++) step(1 / 60); } return JSON.parse(save.get('mercy') || '{}').clue === undefined; }));
  // 마지막 사건
  const finalRun = () => p.evaluate(() => { state = 'menu'; start('clue', 12); cancelAnimationFrame(raf); const G = game.test; return { bad: G.Q.bad.id, n: G.Q.cast.length, last: clBook().last }; });
  await book(Array(12).fill(1), 0b0000000000011111, -1);
  const f1 = await finalRun(), f2 = await finalRun(), f3 = await p.evaluate(() => { state = 'menu'; start('clue', 12); cancelAnimationFrame(raf); const G = game.test; G.press('go'); for (let i = 0; i < 3; i++) { G.press('point'); G.tap(G.cards.find(k => !k.out && k.c !== G.Q.bad)); } for (let i = 0; i < 260; i++) step(1 / 60); state = 'menu'; start('clue', 12); cancelAnimationFrame(raf); return game.test.Q.bad.id; });
  ok('마지막 사건의 범인은 한 번도 안 잡힌 아이이고 놓쳐도 바뀌지 않음', f1.bad >= 5 && f1.bad === f2.bad && f2.bad === f3 && f1.n === 16 && f1.last === f1.bad, JSON.stringify([f1.bad, f2.bad, f3]));
  ok('새로 열 때마다 안 잡힌 아이 가운데 골고루', await p.evaluate(() => { const seen = new Set(); for (let r = 0; r < 120; r++) { save.set('casebook', JSON.stringify({ s: Array(12).fill(1), got: 0b11111, last: -1 })); state = 'menu'; start('clue', 12); cancelAnimationFrame(raf); const b = game.test.Q.bad.id; if (b < 5) return false; seen.add(b); } state = 'menu'; return seen.size >= 9; }));
  const win13 = await p.evaluate(() => { save.set('casebook', JSON.stringify({ s: Array(12).fill(1), got: 0b11111, last: -1 })); state = 'menu'; start('clue', 12); cancelAnimationFrame(raf); const G = game.test, id = G.Q.bad.id; G.press('go'); G.caught(); const r = G.result(), b = clBook(); return { id, say: r.say, stars: r.stars, next: r.next, last: b.last, got: !!(b.got >> id & 1), s12: b.s[12] }; });
  ok('마지막 사건을 잡으면 한마디 두 줄, 자백 없음, 다음엔 새로 뽑게 비움', win13.say === '"한 번도 안 잡힌 게 수상했지?\n심심할까 봐 만든 사건이었어."' && win13.last === -1 && win13.got && (win13.s12 & 1) === 1 && win13.next === -1, JSON.stringify(win13));
  ok('모두 잡혀 본 뒤라면 다른 한마디', await p.evaluate(() => { save.set('casebook', JSON.stringify({ s: Array(12).fill(1), got: 65535, last: -1 })); state = 'menu'; start('clue', 12); cancelAnimationFrame(raf); const G = game.test; G.caught(); return G.result().say.startsWith('"벌써 잡아 봤다고 안심했지?'); }));
  ok('"명탐정" 딱지는 마지막 사건을 푼 뒤에', await p.evaluate(() => { save.set('casebook', JSON.stringify({ s: Array(12).fill(1), got: 0, last: -1 })); files(); const a = document.getElementById('ace').hidden; save.set('casebook', JSON.stringify({ s: [...Array(12).fill(1), 1], got: 0, last: -1 })); files(); return a && !document.getElementById('ace').hidden; }));
  ok('쪽지: 푼 사건이 곧 조각이고 읽는 차례로 놓임', await p.evaluate(() => { const o = []; for (const s of [[], [1], [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1], Array(12).fill(1)]) { save.set('casebook', JSON.stringify({ s, got: 0, last: -1 })); files(); o.push([document.getElementById('notehd').textContent, [...document.querySelectorAll('#scrap span')].map(e => e.classList.contains('on') ? e.textContent : '_').join('|')]); } return o[0][0] === '수상한 쪽지 0/12' && o[1][1].split('|')[9] === '누구게?' && o[1][0] === '수상한 쪽지 1/12' && o[2][1].split('|').filter(t => t !== '_').join() === '탐정에게.,누구게?,우리 반이야.' && o[3][1] === '탐정에게.|푸딩도|콧수염도|눈사람 코도|다 풀었더라?|그럼 이것도|풀어 봐.|이 쪽지를|쓴 사람은|누구게?|힌트는|우리 반이야.'; }));
  ok('마지막 사건이 닫혀 있을 땐 ???와 안내', await p.evaluate(() => { save.set('casebook', JSON.stringify({ s: [1, 1], got: 0, last: -1 })); files(); const e = document.querySelectorAll('#cases button')[12]; return e.disabled && e.textContent.includes('???') && e.textContent.includes('쪽지를 다 모으면'); }));
  ok('12번째를 풀어 다 모이면 마지막 사건이 열렸다고 알림', await p.evaluate(() => { save.set('casebook', JSON.stringify({ s: [...Array(11).fill(1), 0], got: 0, last: -1 })); state = 'menu'; start('clue', 11); cancelAnimationFrame(raf); const G = game.test; G.caught(); const r = G.result(); return r.next === 12 && r.note.includes('마지막 사건이 열렸다') && r.note.startsWith('쪽지 조각을 주웠다: 우리 반이야.'); }));
  ok('열두 번째를 풀어도 앞이 안 풀렸으면 마지막 사건으로 안 이어짐', await p.evaluate(() => { save.set('casebook', JSON.stringify({ s: [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], got: 0, last: -1 })); state = 'menu'; start('clue', 11); cancelAnimationFrame(raf); const G = game.test; G.caught(); return G.result().next === -1; }));
  if (shots) { await p.evaluate(() => { save.set('casebook', JSON.stringify({ s: [7, 3, 7, 5, 1, 7, 7, 7, 3, 7, 7, 1, 0], got: 0b1010010110100101, last: -1 })); files(); document.getElementById('files').scrollTop = 0; }); await S(p, 'g1_files_top'); await p.evaluate(() => { document.getElementById('files').scrollTop = 99999; }); await S(p, 'g2_files_bottom'); await p.evaluate(() => { save.set('casebook', JSON.stringify({ s: Array(13).fill(7), got: 65535, last: -1 })); files(); document.getElementById('files').scrollTop = 0; }); await S(p, 'g3_files_done'); }

  // ---- 8. 옛 저장값: 별과 검거 명단이 그대로
  ok('옛 저장값(12칸)에서 별과 검거 명단이 그대로', await p.evaluate(() => { const old = { s: [7, 3, 7, 5, 1, 0, 0, 0, 0, 0, 0, 0], got: 0b1010010110100101 }; save.set('casebook', JSON.stringify(old)); const b = clBook(); files(); return b.s.length === 13 && b.s.slice(0, 12).join() === old.s.join() && b.s[12] === 0 && b.got === old.got && b.last === -1 && document.getElementById('filestars').textContent === '별 11/39' && document.getElementById('gotn').textContent === '검거 명단 8/16'; }));
  ok('옛 저장값 위에 잡아도 앞의 기록이 안 사라짐', await p.evaluate(() => { const old = { s: [7, 3, 7, 5, 1, 0, 0, 0, 0, 0, 0, 0], got: 0b1010010110100101 }; save.set('casebook', JSON.stringify(old)); state = 'menu'; start('clue', 5); cancelAnimationFrame(raf); const G = game.test, id = G.Q.bad.id; G.caught(); const b = clBook(); return b.s.slice(0, 5).join() === '7,3,7,5,1' && (b.s[5] & 1) && (b.got & old.got) === old.got && (b.got >> id & 1) === 1; }));
  ok('버스에 친구가 타는 셈이 그대로 돎', await p.evaluate(() => { save.set('casebook', JSON.stringify({ s: [1, 1, 1], got: 0, last: -1 })); return busOn()[4] === true && busOn()[15] === false; }));

  // ---- 9. 화면 크기마다 카드와 단추가 겹치지 않고 화면 안에 있고 눌린다
  for (const [w, h] of [[360, 780], [360, 640], [390, 844], [320, 568], [780, 360], [820, 1180]]) {
    const q = await mk(null, { width: w, height: h });
    for (const no of [11, 12]) {
      const r = await q.evaluate(no => { start('clue', no); cancelAnimationFrame(raf); const G = game.test; G.press('go'); step(1 / 60); const L = G.buttons(), T = G.st(); return { ok: L.every(b => b.x >= -1 && b.y >= T.TOP - 1 && b.x + b.w <= W + 1 && b.y + b.h <= H + 1) && L.every((a, i) => L.every((c, j) => i >= j || a.x + a.w <= c.x + 1 || c.x + c.w <= a.x + 1 || a.y + a.h <= c.y + 1 || c.y + c.h <= a.y + 1)), card: Math.round(90 * T.S * scale), cols: T.COLS }; }, no);
      ok(`배치 ${w}x${h} 사건 ${no + 1}`, r.ok && r.card >= (w === 320 ? 36 : 40), '카드 폭 ' + r.card + ' 열 ' + r.cols);
      if (no === 12) await S(q, 'c_' + w + 'x' + h);
    }
    await q.context().close();
  }
  { const q = await mk(null, { width: 360, height: 640 }); await q.evaluate(() => { start('clue', 12); cancelAnimationFrame(raf); game.test.press('go'); game.test.facts.push({ cat: 'hc', set: [0, 1], dud: false }); step(1 / 60); });
    await q.waitForTimeout(300); const pts = await q.evaluate(() => game.test.cards.map((k, i) => { const b = game.test.buttons().find(b => b.id === 'c' + i); return [(b.x + b.w / 2) * scale, (b.y + b.h / 2) * scale]; }));
    for (const [x, y] of pts) { await q.touchscreen.tap(x, y); await q.waitForTimeout(40); }
    const n = await q.evaluate(() => game.test.cards.filter(k => k.out).length);
    ok('작은 화면(360x640)에서 열여섯 장을 손가락으로 모두 누를 수 있음', n === 16, n + '장');
    await q.evaluate(() => { game.test.cards.forEach(k => { k.out = false; k.turn = 0; }); for (let i = 0; i < 10; i++) step(1 / 60); }); await S(q, 'h1_final_board'); await q.context().close(); }

  // ---- 10. 그리기 시간(이 맥의 헤드리스 크롬)
  const ms = await p.evaluate(() => { const o = {}, run = key => { const t0 = performance.now(); for (let i = 0; i < 200; i++) game.draw(); cx.getImageData(0, 0, 1, 1); o[key] = +((performance.now() - t0) / 200).toFixed(2); };
    save.set('casebook', JSON.stringify({ s: Array(12).fill(1), got: 0, last: -1 })); state = 'menu'; start('clue', 12); cancelAnimationFrame(raf); const G = game.test; G.press('go'); run('열여섯 장 놀이판');
    CL_PIC = 1; G.press('s' + G.Q.spots.findIndex(s => !s.dud && s.set.length === 1)); run('사진이 뜬 판'); CL_PIC = 0.4; return o; });
  console.log('draw 평균(ms)', JSON.stringify(ms)); ok('draw 한 번 평균 4ms 안', Object.values(ms).every(v => v < 4));

  // ---- 11. 망가진 저장값, 저장이 막힌 기기
  p = await mk("localStorage.setItem('busgame.casebook','[1,{}]')"); ok('망가진 저장값', await p.evaluate(() => { files(); return clBook().s.every(v => v === 0) && clBook().last === -1; }));
  p = await mk("localStorage.setItem('busgame.casebook','{\"s\":[99,\"x\",-3],\"got\":\"abc\",\"last\":77}');localStorage.setItem('busgame.mercy','[[')"); ok('엉뚱한 저장값도 고르게 읽음', await p.evaluate(() => { files(); const b = clBook(); return b.s.length === 13 && b.s.every(v => v >= 0 && v <= 7) && b.got === 0 && b.last === -1 && document.querySelectorAll('#cases button').length === 13; }));
  p = await mk("Object.defineProperty(window,'localStorage',{get(){throw new Error('x')}})"); ok('저장 불가 기기', await p.evaluate(() => { start('clue', 0); game.test.caught(); const a = clBook().s[0] > 0; state = 'menu'; start('clue', 12); return a && game.test.Q.cast.length === 16; }));
  p = await mk(); ok('단서 없이 얼굴을 누르면 안 덮이고, 덮인 얼굴 지목은 하트를 안 깎음', await p.evaluate(() => { state = 'menu'; start('clue', 0); cancelAnimationFrame(raf); const G = game.test; G.press('go'); G.tap(G.cards[0]); const a = G.cards.every(k => !k.out); G.facts.push({ cat: 'hc', set: [0, 1], dud: false }); G.tap(G.cards[0]); const b = G.cards[0].out, lv = G.st().lives; G.press('point'); G.tap(G.cards[0]); return a && b && G.st().lives === lv; }));
  ok('흐림 3·꽝 2(12·13번째)와 멈춤 창 글', await p.evaluate(() => CL_CASES[11][4] === 3 && CL_CASES[11][7] === 2 && CL_CASES[12][4] === 3 && CL_CASES[12][7] === 2 && game.mid() === '조사 0번'));
  ok('화면 오류 없음', !err.length, err.join('\n')); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
