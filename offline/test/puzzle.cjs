// 직소 퍼즐: 세 방식 × 세 크기를 실제 터치로 끝까지 풀고, 안 보고 두드려서는 안 깨지는지, 이어서 맞추기, 별, 사진 넣기, 망가진 저장값, 화면 크기를 본다.
const { chromium, devices, PAGE } = require('./lib.cjs');
(async () => {
  const b = await chromium.launch({ channel: 'chrome' }), err = [], fails = [], ok = (n, v, x) => { if (!v) fails.push(n); console.log(v ? '통과' : '실패', n, x === undefined ? '' : x); }, shots = process.env.SHOTS;
  const mk = async vp => { const c = await b.newContext({ ...devices['Galaxy S9+'], viewport: vp || { width: 360, height: 780 } }), p = await c.newPage(); p.on('pageerror', e => err.push(e.stack.slice(0, 300))); return [c, p]; };
  let [c, p] = await mk();
  const S = async n => { if (shots) await p.screenshot({ path: shots + '/' + n + '.png' }); };
  const album = async () => { await p.evaluate(() => album()); await p.waitForTimeout(250); };
  const pick = async (mode, size, pic) => { await p.tap('[data-pzmode=' + mode + ']'); await p.tap(`[data-pzsize="${size}"]`); await p.tap('[data-pic=' + pic + ']'); await p.waitForFunction(() => game.test.state().ready, {}, { timeout: 9000 }); await p.waitForTimeout(450); };
  const toAlbum = async () => { await p.waitForFunction(() => !document.getElementById('panel').hidden, {}, { timeout: 15000 }); await p.waitForTimeout(1100); await p.tap('#home'); await p.waitForTimeout(200); };
  await p.goto(PAGE); await S('p0'); await p.tap('[data-game=puzzle]'); await p.waitForTimeout(1200); await S('p1');
  ok('처음 하는 사람의 기본은 돌려 맞추기', await p.evaluate(() => pzMode() === 'turn' && document.querySelector('[data-pzmode=turn]').getAttribute('aria-pressed') === 'true'));
  const cd = await c.newCDPSession(p), T = (type, x, y) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const xy = (x, y) => p.evaluate(([x, y]) => [x * scale, y * scale], [x, y]);
  const cell = i => p.evaluate(i => { const T = game.test; return [T.BX + (i % T.C + 0.5) * T.S, T.BY + (Math.floor(i / T.C) + 0.5) * T.S]; }, i);

  // ── 돌려 맞추기: 보면 술술 풀리고 줄마다 붙는다
  for (const size of [0, 1, 2]) {
    await pick('turn', size, size === 1 ? 'way' : 'test'); if (size === 1) await S('p2');
    const info = await p.evaluate(() => { const T = game.test; return { N: T.N, C: T.C, R: T.R, per: T.per.join(''), rot: T.state().rot.join('') }; });
    ok('돌려 맞추기 ' + [12, 20, 30][size] + ' 섞임', info.rot.split('').some((v, i) => v !== '0' && info.per[i] !== '1') && info.rot.split('').every((v, i) => info.per[i] !== '1' || v === '0'), info.per + ' / ' + info.rot);
    for (let r = 0; r < info.R; r++) {
      for (let k = 0; k < info.C; k++) {
        const i = r * info.C + k, need = await p.evaluate(i => { const T = game.test, rot = T.state().rot[i], pr = T.per[i]; return (pr - rot % pr) % pr; }, i), [sx, sy] = await xy(...await cell(i));
        for (let n = 0; n < need; n++) await p.touchscreen.tap(sx, sy);
      }
      await p.waitForFunction(r => game.test.lockT[r] >= 0, r, { timeout: 4000 }).catch(() => {}); await p.waitForTimeout(100);   // 헤드리스는 프레임이 느려 돌아가는 데 한참 걸린다
      if (!(await p.evaluate(r => game.test.lockT[r] >= 0, r))) ok('줄이 맞았는데 안 붙음 ' + r, false);
      if (r === 0 && size === 1) {
        await S('p3');   // 한 줄 붙은 모습
        const before = await p.evaluate(() => game.test.state().rot.join()), [ax, ay] = await xy(...await cell(0)); await p.touchscreen.tap(ax, ay); await p.waitForTimeout(250);
        ok('붙은 줄은 더 돌지 않음', await p.evaluate(b => game.test.state().rot.join() === b, before));
      }
    }
    ok('돌려 맞추기 ' + [12, 20, 30][size], await p.evaluate(() => !!game.test.state().won));
    ok('이긴 순간 기록이 이미 저장됨', await p.evaluate(() => record(game.best) > 0));
    ok('이긴 순간 하던 판이 지워짐', await p.evaluate(() => !save.get('pz-now')));
    if (size === 1) { await p.waitForTimeout(1300); await S('p4'); }
    await p.waitForFunction(() => !document.getElementById('panel').hidden, {}, { timeout: 15000 }); if (size === 1) await S('p5');
    ok('결과창에 한 줄과 별', await p.evaluate(() => document.getElementById('psay').textContent.length > 3 && !document.getElementById('pstars').hidden && document.querySelector('#pstars .on') !== null), await p.evaluate(() => document.getElementById('psay').textContent));
    await p.waitForTimeout(1100); await p.tap('#home'); await p.waitForTimeout(200);
  }

  // ── 안 보고 두드려서는 안 깨진다(무작위로 두드림). 보고 하면 필요한 만큼만 두드려 끝난다
  const blind = await p.evaluate(() => {
    const keep = paint; paint = () => {}; const out = [];
    for (const size of [0, 1, 2]) {
      let win = 0, rows = 0, T = 200;
      for (let n = 0; n < T; n++) {
        start('puzzle', { key: 'test', title: 't', img: pzCache.test, size, mode: 'turn' }); cancelAnimationFrame(raf); for (let i = 0; i < 80; i++) step(1 / 60);
        const X = game.test, budget = X.N * 4;
        for (let k = 0; k < budget && !X.state().won; k++) { const i = Math.floor(Math.random() * X.N); game.down(X.BX + (i % X.C + 0.5) * X.S, X.BY + (Math.floor(i / X.C) + 0.5) * X.S); for (let f = 0; f < 9; f++) step(1 / 60); }
        if (X.state().won) win++; rows += X.state().rows;
      }
      let see = 0, taps = 0, wasted = 0;
      for (let n = 0; n < 30; n++) {
        start('puzzle', { key: 'test', title: 't', img: pzCache.test, size, mode: 'turn' }); cancelAnimationFrame(raf); for (let i = 0; i < 80; i++) step(1 / 60);
        const X = game.test; let need = 0;
        for (let i = 0; i < X.N; i++) { const r = X.state().rot[i], pr = X.per[i], m = (pr - r % pr) % pr; need += m; for (let q = 0; q < m; q++) { game.down(X.BX + (i % X.C + 0.5) * X.S, X.BY + (Math.floor(i / X.C) + 0.5) * X.S); for (let f = 0; f < 9; f++) step(1 / 60); } }
        for (let f = 0; f < 30; f++) step(1 / 60); if (X.state().won) see++; taps += X.state().moves; wasted += X.state().moves - need;
      }
      out.push({ size, blindWin: win / T, blindRows: +(rows / T).toFixed(2), see: see / 30, taps: taps / 30, wasted });
    }
    paint = keep; return out;
  });
  for (const r of blind) ok('안 보고 두드리면 안 깨짐 ' + [12, 20, 30][r.size] + ' (조각 수의 네 배만큼 두드려 깬 비율 ' + r.blindWin + ', 평균 붙은 줄 ' + r.blindRows + ')', r.blindWin <= 0.02 && r.see === 1 && r.wasted === 0, JSON.stringify(r));
  await p.evaluate(() => { state = 'menu'; album(); }); await p.waitForTimeout(300);

  // ── 조각 맞추기: 끌어다 놓기
  for (const size of [0, 1, 2]) {
    await pick('jig', size, 'test');
    if (size === 1) await S('p6');
    if (!size) { const q = await p.evaluate(() => { const T = game.test, [x, y] = T.spot(0); return [(x + 20) * scale, (y + 20) * scale, W / 2 * scale, 260 * scale]; }); await T('touchStart', q[0], q[1]); await T('touchMove', q[2], q[3]); await p.waitForTimeout(200); await S('p7'); await T('touchMove', q[0], q[1]); await p.waitForTimeout(300); await T('touchEnd'); ok('판 밖에 놓으면 되돌아옴', await p.evaluate(() => game.test.state().good === 0)); }
    for (let n = 0; n < 45 && !(await p.evaluate(() => game.test.state().won)); n++) {
      const q = await p.evaluate(() => { const T = game.test, i = T.state().queue[0], [x, y] = T.spot(0), [a, b] = T.home(i); const ts = T.pieces[i].z; return [x + T.S * ts / 2, y + T.S * ts / 2, a + T.S / 2, b + T.S * 0.95].map(v => v * scale); });
      await T('touchStart', q[0], q[1]); await T('touchMove', (q[0] + q[2]) / 2, (q[1] + q[3]) / 2); await T('touchMove', q[2], q[3]); await p.waitForFunction(() => { const T = game.test, i = T.state().queue[0], h = T.home(i), z = T.pieces[i]; return Math.hypot(z.x - h[0], z.y - h[1]) < 4; }, {}, { timeout: 4000 }).catch(() => {}); await T('touchEnd'); await p.waitForTimeout(size === 1 ? 260 : 60);
    }
    ok('조각 맞추기 ' + [12, 20, 30][size], await p.evaluate(() => !!game.test.state().won)); await p.waitForTimeout(size === 1 ? 800 : 0);
    if (size === 1) await S('p8');
    await toAlbum();
  }

  // ── 빈칸 밀기: 섞을 때 지나온 길을 모르므로 여러 판을 섞어 홀짝(풀 수 있음)을 검사하고, 한 수 남긴 판을 터치로 끝낸다
  for (const size of [0, 1, 2]) {
    await pick('slide', size, 'way'); if (size === 1) await S('p9');
    const good = await p.evaluate(() => { let bad = 0; const A = arg; for (let k = 0; k < 40; k++) { start('puzzle', A); cancelAnimationFrame(raf); for (let i = 0; i < 80; i++) step(1 / 60); const { at, N, C } = game.test; let inv = 0; const L = at.filter(v => v !== N - 1); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (L[i] > L[j]) inv++; const e = at.indexOf(N - 1), row = Math.floor((N - 1 - e) / C); if (C % 2 ? inv % 2 : (inv + row) % 2) bad++; if (at.every((v, i) => v === i)) bad++; } return bad; });
    ok('섞은 판은 모두 풀 수 있음 ' + [12, 20, 30][size], good === 0);
    const q = await p.evaluate(() => { const T = game.test; for (let i = 0; i < T.N; i++) T.at[i] = i; T.at[T.N - 1] = T.N - 2; T.at[T.N - 2] = T.N - 3; T.at[T.N - 3] = T.N - 1; prev = performance.now(); raf = requestAnimationFrame(frame); const [x, y] = T.home(T.N - 1); return [(x + 20) * scale, (y + 20) * scale]; });
    await p.touchscreen.tap(q[0], q[1]); await p.waitForTimeout(100); ok('줄째 밀어 완성', await p.evaluate(() => !!game.test.state().won)); await toAlbum();
  }

  // ── 이어서 맞추기: 나갔다 오기, 새로 고침
  const snapOf = () => p.evaluate(() => { const T = game.test; return { s: JSON.stringify(T.mode === 'turn' ? T.state().rot : T.mode === 'jig' ? T.state().queue : T.at), moves: T.state().moves, mode: T.mode, N: T.N }; });
  const part = async mode => {
    await album(); await p.tap('[data-pzmode=' + mode + ']'); await p.tap('[data-pzsize="1"]'); await p.tap('[data-pic=way]'); await p.waitForFunction(() => game.test.state().ready, {}, { timeout: 9000 }); await p.waitForTimeout(400);
    if (mode === 'turn') { for (let i = 0; i < 6; i++) { const [x, y] = await xy(...await cell(i)); await p.touchscreen.tap(x, y); } }
    else if (mode === 'jig') { for (let n = 0; n < 6; n++) { const q = await p.evaluate(() => { const T = game.test, i = T.state().queue[0], [x, y] = T.spot(0), [a, b] = T.home(i); const ts = T.pieces[i].z; return [x + T.S * ts / 2, y + T.S * ts / 2, a + T.S / 2, b + T.S * 0.95].map(v => v * scale); }); await T('touchStart', q[0], q[1]); await T('touchMove', q[2], q[3]); await p.waitForFunction(() => { const T = game.test, i = T.state().queue[0], h = T.home(i), z = T.pieces[i]; return Math.hypot(z.x - h[0], z.y - h[1]) < 4; }, {}, { timeout: 4000 }).catch(() => {}); await T('touchEnd'); await p.waitForTimeout(120); } }
    else { for (let n = 0; n < 5; n++) { const q = await p.evaluate(() => { const T = game.test, e = T.at.indexOf(T.N - 1), q = [e - 1, e + 1, e - T.C, e + T.C].filter(q => q >= 0 && q < T.N && T.near(q, e))[0]; return [T.BX + (q % T.C + 0.5) * T.S, T.BY + (Math.floor(q / T.C) + 0.5) * T.S]; }), [x, y] = await xy(...q); await p.touchscreen.tap(x, y); await p.waitForTimeout(60); } }
    await p.waitForTimeout(1200);
    const was = await snapOf();
    await p.evaluate(() => { pause(); }); await p.waitForTimeout(150); await p.tap('#home'); await p.waitForTimeout(250);
    ok('멈추고 나가면 사진첩 맨 위에 이어서 맞추기 (' + mode + ')', await p.locator('#pznow:visible').count() === 1, await p.textContent('#pznow')); if (mode === 'turn') await S('p10');
    const again = async () => { await p.tap('#pznow'); await p.waitForFunction(() => game.test.state().ready, {}, { timeout: 9000 }); await p.waitForTimeout(400); return snapOf(); };
    let r = await again(); ok('이어서: 그대로 돌아옴 (' + mode + ')', r.s === was.s && r.moves === was.moves && r.mode === mode && r.N === 20, r.s.slice(0, 50));
    await p.waitForTimeout(300); await p.evaluate(() => { pause(); }); await p.reload(); await p.waitForTimeout(500); await p.tap('[data-game=puzzle]'); await p.waitForTimeout(500);
    r = await again(); ok('새로 고침 뒤에도 이어서 (' + mode + ')', r.s === was.s && r.moves === was.moves, r.s.slice(0, 50));
    ok('arg에 resume이 안 남음', await p.evaluate(() => !arg.resume));
    await p.evaluate(() => { pause(); }); await p.waitForTimeout(100); await p.tap('#home'); await p.waitForTimeout(200);
  };
  for (const m of ['turn', 'jig', 'slide']) await part(m);

  // ── 이어서 맞추기: 망가진 저장값
  const bad = [['{', '글자가 깨짐'], ['null', 'null'], ['{"k":"nope","m":"jig","z":0,"s":[0],"p":[1,12]}', '없는 그림'], ['{"k":"test","m":"zzz","z":0,"s":[0],"p":[1,12]}', '없는 방식'], ['{"k":"test","m":"slide","z":9,"s":[0],"p":[1,12]}', '없는 크기'], ['{"k":"my123","m":"jig","z":0,"s":[0],"p":[1,12]}', '지운 사진'], ['123', '숫자']];
  for (const [v, why] of bad) { await p.evaluate(v => { save.set('pz-now', v); album(); }, v); await p.waitForTimeout(250); ok('망가진 pz-now: ' + why + ' → 단추 없음', await p.locator('#pznow:visible').count() === 0); }
  const weird = [['{"k":"test","m":"slide","z":0,"s":[0,0,0],"p":[1,12]}', '조각 수가 안 맞는 밀기'], ['{"k":"test","m":"slide","z":0,"s":[1,0,2,3,4,5,6,7,8,9,10,11],"p":[1,12]}', '풀 수 없는 밀기(홀짝)'], ['{"k":"test","m":"slide","z":0,"s":[0,1,2,3,4,5,6,7,8,9,10,11],"p":[12,12]}', '이미 다 맞은 밀기'], ['{"k":"test","m":"jig","z":0,"s":[1,1,2],"p":[1,12]}', '겹친 조각'], ['{"k":"test","m":"turn","z":0,"s":[9,9,9,9,9,9,9,9,9,9,9,9],"p":[1,4,"줄"]}', '돌림 값이 이상'], ['{"k":"test","m":"jig","z":0,"s":[],"p":[12,12]}', '빈 쟁반'], ['{"k":"test","m":"turn","z":0,"s":"x","c":"abc","v":-5,"p":[1,4,"줄"]}', '글자 상태와 이상한 시간']];
  for (const [v, why] of weird) {
    await p.evaluate(v => { save.set('pz-now', v); album(); }, v); await p.waitForTimeout(250);
    const shown = await p.locator('#pznow:visible').count(); if (shown) { await p.tap('#pznow'); await p.waitForFunction(() => game.test.state().ready, {}, { timeout: 9000 }).catch(() => {}); await p.waitForTimeout(300); }
    const st = await p.evaluate(() => state === 'play' ? { ready: game.test.state().ready, won: game.test.state().won, solved: game.test.mode === 'slide' ? game.test.at.every((v, i) => v === i) : false, noQueue: game.test.mode === 'jig' && !game.test.state().queue.length } : null);
    ok('망가진 저장에서 이어도 멀쩡히 새로 섞임: ' + why, !shown || (st && st.ready && !st.won && !st.solved && !st.noQueue), JSON.stringify(st)); if (shown) { await p.evaluate(() => { pause(); }); await p.tap('#home'); await p.waitForTimeout(200); }
  }
  await p.evaluate(() => { save.set('pz-now', ''); album(); }); await p.waitForTimeout(200);

  // ── 별 셈과 사진첩
  await p.evaluate(() => { localStorage.clear(); for (const k of Object.keys(memo)) delete memo[k]; album(); }); await p.waitForTimeout(300);
  const stars0 = await p.evaluate(() => [pzStars(), pzDone()]); ok('기록이 없으면 별 0, 그림 0', stars0[0] === 0 && stars0[1] === 0);
  await p.evaluate(() => { save.set('pz-test-turn-12', 5000); save.set('pz-test-jig-20', 100); save.set('pz-test-slide-30', 10); save.set('pz-way-turn-20', 700); save.set('pz-way-turn-30', 700); album(); }); await p.waitForTimeout(500);
  const stars1 = await p.evaluate(() => [pzStars(), pzDone(), pzGot('test').join(''), pzGot('way').join('')]);
  ok('별은 그림마다 방식 하나에 하나(크기 무관)', stars1[0] === 4 && stars1[1] === 2 && stars1[2] === '111' && stars1[3] === '100', stars1.join(' | '));
  ok('타일에 별 셋과 액자', await p.evaluate(() => { const t = [...document.querySelectorAll('.pic')].find(x => x.querySelector('[data-pic=test]')); return t.querySelectorAll('.st u').length === 3 && t.querySelectorAll('.st u.on').length === 3 && t.classList.contains('framed'); }));
  ok('못 한 그림은 액자가 아님', await p.evaluate(() => { const t = [...document.querySelectorAll('.pic')].find(x => x.querySelector('[data-pic=final]')); return !t.classList.contains('framed') && t.querySelectorAll('.st u.on').length === 0; }));
  await S('p11');
  await p.evaluate(() => { save.set('photos', JSON.stringify([{ k: 'myabc', d: 'data:image/jpeg;base64,/9j/4AAQ' }])); save.set('pz-myabc-slide-12', 800); album(); }); await p.waitForTimeout(300);
  ok('내 사진 기록도 그림 수에 든다', await p.evaluate(() => pzDone() === 3 && pzStars() === 4), await p.evaluate(() => pzDone() + ',' + pzStars()));
  await p.evaluate(() => { localStorage.removeItem('busgame.photos'); for (const k of Object.keys(memo)) delete memo[k]; album(); });

  // ── 옛 기록과 방식이 그대로
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('busgame.pz-mode', 'slide'); localStorage.setItem('busgame.pz-size', '2'); localStorage.setItem('busgame.pz-way-slide-30', '4321'); album(); }); await p.waitForTimeout(300);
  ok('이미 고른 방식과 크기는 그대로, 옛 기록도', await p.evaluate(() => pzMode() === 'slide' && pzSize() === 2 && record('pz-way-slide-30') === 4321 && document.querySelector('[data-pzmode=slide]').getAttribute('aria-pressed') === 'true'));
  ok('옛 기록으로 별이 바로 셈됨', await p.evaluate(() => pzGot('way').join('') === '001' && pzStars() === 1));
  await p.evaluate(() => { localStorage.clear(); album(); });

  // ── 다른 게임이 그려 주는 장면: 없으면 빠지고 생기면 저절로 나타난다(없는 때를 흉내 낸다)
  const sc = await p.evaluate(async () => {
    const out = {}, keep = { b: Games.brick, r: Games.roll, d: Games.dance }, keys = () => pzSync().map(x => x[0]).join(',');
    out.first = keys(); const bare = () => ({ update() {}, draw() {} }); Games.brick = Games.roll = Games.dance = bare; for (const k in pzHave) delete pzHave[k]; for (const k of ['desk', 'roll', 'dance']) delete pzCache[k];
    out.none = keys(); const err = []; try { await album(); } catch (e) { err.push(e.message); }
    out.tiles0 = document.querySelectorAll('[data-pic]').length;
    Games.roll = n => ({ update() {}, draw() {}, still: () => ({ draw() { cx.fillStyle = '#f7d070'; cx.fillRect(0, 0, W, H); cx.fillStyle = '#c33'; cx.fillRect(40, 40, 120, 120); } }), score: () => 0, unit: '점', best: 'r', down() {}, move() {}, up() {}, key() {} });
    out.withRoll = keys(); await album(); out.tiles1 = document.querySelectorAll('[data-pic]').length; await new Promise(r => setTimeout(r, 300));
    const cnv = document.querySelector('[data-pic=roll] canvas'); out.drew = !!cnv && cnv.getContext('2d').getImageData(100, 100, 1, 1).data[3] > 0;
    save.set('pz-roll-turn-12', 900); out.star = pzStars(); out.home = HOME.puzzle[2]();
    Games.dance = n => ({ still: () => { throw new Error('아직'); } }); Games.brick = n => { throw new Error('없음'); };
    try { await album(); out.okAlbum = true; } catch (e) { out.okAlbum = false; }
    out.broken = keys(); out.tilesBroken = document.querySelectorAll('[data-pic]').length;
    Games.roll = keep.r; Games.brick = keep.b; Games.dance = keep.d; for (const k in pzHave) delete pzHave[k]; for (const k in pzBad) delete pzBad[k]; out.back = keys(); localStorage.clear(); return Object.assign(out, { err });
  });
  ok('장면이 없으면 사진첩에서 빠짐', sc.none === 'test,final,pals,gift,way,night,class' && sc.tiles0 === 7 && !sc.err.length, sc.none);
  ok('장면이 생기면 저절로 나타나고 그려짐', sc.withRoll.endsWith('class,roll') && sc.tiles1 === 8 && sc.drew, sc.withRoll);
  ok('새 그림도 별과 첫 화면 총수에 듦', sc.star === 1 && sc.home === 8 * 3, sc.star + ',' + sc.home);
  ok('장면이 탈 나도 사진첩은 열리고 그 그림만 빠짐', sc.okAlbum && sc.broken === 'test,final,pals,gift,way,night,class,roll' && sc.tilesBroken === 8 && sc.back === sc.first, sc.broken + ' ' + sc.tilesBroken);
  ok('다른 게임의 장면이 사진첩에 있음', ['desk', 'roll', 'dance'].every(k => sc.first.split(',').includes(k)), sc.first);
  await p.evaluate(() => album()); await p.waitForTimeout(200);

  // ── 사진: 가로·세로, 망가진 파일
  const pic = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 4000; c.height = 2200; const g = c.getContext('2d'); g.fillStyle = '#c33'; g.fillRect(0, 0, 4000, 2200); g.fillStyle = '#fff'; g.fillRect(1500, 600, 900, 900); return c.toDataURL('image/jpeg').split(',')[1]; });
  await p.setInputFiles('#photo', { name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(pic, 'base64') }); await p.waitForTimeout(900);
  await p.setInputFiles('#photo', { name: 'x.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('abc') }); await p.waitForTimeout(300); ok('망가진 사진 안내', (await p.textContent('#photomsg')).includes('열 수 없어요'));
  await p.reload(); await p.tap('[data-game=puzzle]'); await p.waitForTimeout(900); ok('사진이 저장돼 남음', await p.locator('.del').count() === 1, await p.evaluate(() => Math.round(localStorage.getItem('busgame.photos').length / 1024) + 'KB')); await S('p12');
  for (const mode of ['turn', 'jig', 'slide']) { await p.tap('[data-pzmode=' + mode + ']'); await p.tap('.pic:first-child [data-pic]'); await p.waitForFunction(() => state === 'play' && game.test.state().ready, {}, { timeout: 9000 }).catch(() => {}); ok('내 사진으로 시작 ' + mode, await p.evaluate(() => state === 'play' && game.test.state().ready)); await p.evaluate(() => { pause(); }); await p.tap('#home'); await p.waitForTimeout(150); }
  ok('내 사진을 하다 나가면 이어서에 이름이 뜸', (await p.textContent('#pznow')).startsWith('이어서 맞추기: 내 사진 1'), await p.textContent('#pznow'));
  await p.tap('.del'); await p.tap('.del'); await p.waitForTimeout(200); ok('두 번 눌러 지우기', await p.locator('.del').count() === 0);
  ok('지운 사진의 하던 판은 없던 일', await p.locator('#pznow:visible').count() === 0);
  await p.goto(PAGE + '#puzzle'); await p.reload(); await p.waitForTimeout(300); ok('바로 가는 주소', await p.evaluate(() => !document.getElementById('album').hidden));

  // ── 화면 크기마다 배치(판이 화면 안, 안내가 판 밑에)
  for (const [w, h] of [[360, 640], [360, 780], [390, 844], [780, 360]]) {
    const [c2, q] = await mk({ width: w, height: h }); await q.goto(PAGE); await q.tap('[data-game=puzzle]'); await q.waitForTimeout(400);
    for (const mode of ['turn', 'jig', 'slide']) for (const size of [0, 2]) {
      const r = await q.evaluate(async ([mode, size]) => {
        await pzImage('way'); start('puzzle', { key: 'way', title: 'w', img: pzCache.way, size, mode }); cancelAnimationFrame(raf); for (let i = 0; i < 90; i++) step(1 / 60); const T = game.test, bw = T.S * T.C, bh = T.S * T.R, foot = mode === 'jig' ? 176 : 96;
        return { S: T.S, fitX: T.BX >= 8 && T.BX + bw <= W - 8, top: T.BY >= 88, bottom: T.BY + bh + foot <= H + 2, H: Math.round(H), by: Math.round(T.BY), free: Math.round(H - T.BY - bh), W: Math.round(W) };
      }, [mode, size]);
      ok(`배치 ${w}x${h} ${mode} ${[12, 30][size / 2]}`, r.fitX && r.top && r.bottom && r.S >= 40, JSON.stringify(r));
      if (shots && size === 0) await q.screenshot({ path: shots + `/sz-${w}x${h}-${mode}.png` });
    }
    await c2.close();
  }
  { const [qc, q] = await mk(); await q.goto(PAGE); await q.waitForTimeout(500); const run = (k, o) => q.evaluate(async ([k, o]) => { state = 'menu'; const img = await pzImage(k); start('puzzle', { key: k, title: k, img, ...o }); cancelAnimationFrame(raf); for (let i = 0; i < 90; i++) step(1 / 60); game.up(); state = 'menu'; }, [k, o]);
    await run('way', { size: 2, mode: 'jig' }); await run('test', { size: 0, mode: 'turn' });
    const keys = await q.evaluate(() => Object.keys(JSON.parse(save.get('pz-now'))).sort().join());
    ok('하던 판이 그림마다 따로 남음', keys === 'test,way', keys);
    await q.evaluate(() => { const a = JSON.parse(save.get('pz-now')); for (const k of ['a', 'b', 'c', 'd', 'e']) a[k] = { k, m: 'turn', z: 0, s: [], c: 0, v: 0, p: [0, 4, '줄'], t: 1 }; save.set('pz-now', JSON.stringify(a)); });
    await run('class', { size: 0, mode: 'turn' }); ok('하던 판은 여섯까지만(오래된 것부터 버림)', await q.evaluate(() => { const a = JSON.parse(save.get('pz-now')); return Object.keys(a).length === 6 && !!a.class && !!a.way; }));
    ok('옛 모양(상태 하나)도 읽음', await q.evaluate(() => { save.set('pz-now', JSON.stringify({ k: 'way', m: 'jig', z: 2, s: [0], c: 1, v: 1, p: [3, 12, ''] })); const n = pzNow('way'); return !!n && pzNow().k === 'way'; }));
    ok('완성하면 그 그림의 하던 판만 지워짐', await q.evaluate(async () => { save.set('pz-now', JSON.stringify({ way: { k: 'way', m: 'turn', z: 0, s: [], c: 0, v: 0, p: [0, 4, '줄'], t: 1 }, test: { k: 'test', m: 'turn', z: 0, s: [], c: 0, v: 0, p: [0, 4, '줄'], t: 2 } })); const img = await pzImage('way'); state = 'menu'; start('puzzle', { key: 'way', title: 'w', img, size: 0, mode: 'turn' }); cancelAnimationFrame(raf); for (let i = 0; i < 90; i++) step(1 / 60); const T = game.test; for (const p of T.pieces) p.ta = p.a = 0; for (let i = 0; i < 20; i++) step(1 / 60); return !pzRaw().way && !!pzRaw().test; }));
    ok('완성 결과창: 큰 단추 다음 그림, 작은 단추 한 번 더', await q.evaluate(async () => { for (let i = 0; i < 160; i++) step(1 / 60); await new Promise(r => setTimeout(r, 700)); return document.getElementById('go').textContent === '다음 그림으로' && document.getElementById('again').textContent === '한 번 더' && !document.getElementById('again').hidden; }));
    ok('멈춤 창에 조각 수', await q.evaluate(async () => { state = 'menu'; const img = await pzImage('way'); start('puzzle', { key: 'way', title: 'w', img, size: 0, mode: 'jig' }); cancelAnimationFrame(raf); for (let i = 0; i < 90; i++) step(1 / 60); return game.mid() === '0/12 조각'; }));
    await qc.close(); }
  console.log('화면 오류', err); if (err.length) fails.push('화면 오류'); console.log(fails.length ? '실패 ' + fails.length + '건: ' + fails.join(' / ') : '모두 통과'); await b.close(); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
