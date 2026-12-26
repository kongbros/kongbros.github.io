// 직소 퍼즐: 두 방식 × 세 크기를 실제 터치로 끝까지 풀고, 섞은 판이 풀리는지·사진 넣기·지우기·저장을 본다.
const { chromium, devices, PAGE } = require('./lib.cjs');
(async () => {
  const b = await chromium.launch({ channel: 'chrome' }), err = [], ok = (n, v, x) => console.log(v ? '통과' : '실패', n, x === undefined ? '' : x), shots = process.env.SHOTS;
  const c = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 780 } }), p = await c.newPage(); p.on('pageerror', e => err.push(e.stack.slice(0, 300)));
  const S = async n => { if (shots) await p.screenshot({ path: shots + '/' + n + '.png' }); };
  await p.goto(PAGE); await S('p0'); await p.tap('[data-game=puzzle]'); await p.waitForTimeout(1200); await S('p1');
  const cd = await c.newCDPSession(p), T = (type, x, y) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  for (const size of [0, 1, 2]) {
    await p.tap('[data-pzmode=jig]'); await p.tap(`[data-pzsize="${size}"]`); await p.tap('[data-pic=test]'); await p.waitForFunction(() => game.test.state().ready, {}, { timeout: 9000 }); await p.waitForTimeout(500);
    if (size === 1) await S('p2');
    if (!size) { const q = await p.evaluate(() => { const T = game.test, [x, y] = T.spot(0); return [(x + 20) * scale, (y + 20) * scale, W / 2 * scale, 260 * scale]; }); await T('touchStart', q[0], q[1]); await T('touchMove', q[2], q[3]); await p.waitForTimeout(200); await S('p3'); await T('touchMove', q[0], q[1]); await p.waitForTimeout(300); await T('touchEnd'); ok('판 밖에 놓으면 되돌아옴', await p.evaluate(() => game.test.state().good === 0)); }
    for (let n = 0; n < 45 && !(await p.evaluate(() => game.test.state().won)); n++) {
      const q = await p.evaluate(() => { const T = game.test, i = T.state().queue[0], [x, y] = T.spot(0), [a, b] = T.home(i); const ts = T.pieces[i].z; return [x + T.S * ts / 2, y + T.S * ts / 2, a + T.S / 2, b + T.S * 0.95].map(v => v * scale); });
      await T('touchStart', q[0], q[1]); await T('touchMove', (q[0] + q[2]) / 2, (q[1] + q[3]) / 2); await T('touchMove', q[2], q[3]); await p.waitForFunction(() => { const T = game.test, i = T.state().queue[0], h = T.home(i), z = T.pieces[i]; return Math.hypot(z.x - h[0], z.y - h[1]) < 4; }, {}, { timeout: 4000 }).catch(() => {}); if (size === 1 && n === 9) await S('p4'); await T('touchEnd'); await p.waitForTimeout(size === 1 ? 260 : 60);
    }
    ok('조각 맞추기 ' + [12, 20, 30][size], await p.evaluate(() => !!game.test.state().won)); await p.waitForFunction(() => !document.getElementById('panel').hidden, {}, { timeout: 15000 }); if (size === 1) await S('p5'); await p.waitForTimeout(1100); await p.tap('#home');
  }
  // 밀기: 섞을 때 지나온 길을 모르므로 여러 판을 섞어 홀짝(풀 수 있음)을 검사하고, 한 수 남긴 판을 터치로 끝낸다
  for (const size of [0, 1, 2]) {
    await p.tap('[data-pzmode=slide]'); await p.tap(`[data-pzsize="${size}"]`); await p.tap('[data-pic=way]'); await p.waitForFunction(() => game.test.state().ready, {}, { timeout: 9000 }); await p.waitForTimeout(500); if (size === 1) await S('p6');
    const good = await p.evaluate(() => { let bad = 0; const A = arg; for (let k = 0; k < 40; k++) { start('puzzle', A); cancelAnimationFrame(raf); for (let i = 0; i < 80; i++) step(1 / 60); const { at, N, C } = game.test; let inv = 0; const L = at.filter(v => v !== N - 1); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (L[i] > L[j]) inv++; const e = at.indexOf(N - 1), row = Math.floor((N - 1 - e) / C); if (C % 2 ? inv % 2 : (inv + row) % 2) bad++; if (at.every((v, i) => v === i)) bad++; } return bad; });
    ok('섞은 판은 모두 풀 수 있음 ' + [12, 20, 30][size], good === 0);
    const q = await p.evaluate(() => { const T = game.test, C = T.C; for (let i = 0; i < T.N; i++) T.at[i] = i; T.at[T.N - 1] = T.N - 2; T.at[T.N - 2] = T.N - 3; T.at[T.N - 3] = T.N - 1; prev = performance.now(); raf = requestAnimationFrame(frame); const [x, y] = T.home(T.N - 1); return [(x + 20) * scale, (y + 20) * scale]; });
    await p.touchscreen.tap(q[0], q[1]); await p.waitForTimeout(100); ok('줄째 밀어 완성', await p.evaluate(() => !!game.test.state().won)); await p.waitForFunction(() => !document.getElementById('panel').hidden, {}, { timeout: 15000 }); await p.waitForTimeout(1100); await p.tap('#home');
  }
  // 사진: 가로·세로, 망가진 파일
  const pic = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 4000; c.height = 2200; const g = c.getContext('2d'); g.fillStyle = '#c33'; g.fillRect(0, 0, 4000, 2200); g.fillStyle = '#fff'; g.fillRect(1500, 600, 900, 900); return c.toDataURL('image/jpeg').split(',')[1]; });
  await p.setInputFiles('#photo', { name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(pic, 'base64') }); await p.waitForTimeout(900);
  await p.setInputFiles('#photo', { name: 'x.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('abc') }); await p.waitForTimeout(300); ok('망가진 사진 안내', (await p.textContent('#photomsg')).includes('열 수 없어요'));
  await p.reload(); await p.tap('[data-game=puzzle]'); await p.waitForTimeout(900); ok('사진이 저장돼 남음', await p.locator('.del').count() === 1, await p.evaluate(() => Math.round(localStorage.getItem('busgame.photos').length / 1024) + 'KB')); await S('p7');
  await p.tap('.pic:first-child [data-pic]'); await p.waitForTimeout(300); ok('내 사진으로 시작', await p.evaluate(() => state === 'play')); await p.evaluate(() => { pause(); }); await p.tap('#home');
  await p.tap('.del'); await p.tap('.del'); await p.waitForTimeout(200); ok('두 번 눌러 지우기', await p.locator('.del').count() === 0);
  await p.goto(PAGE + '#puzzle'); await p.reload(); await p.waitForTimeout(300); ok('바로 가는 주소', await p.evaluate(() => !document.getElementById('album').hidden));
  console.log('화면 오류', err); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
