// 첫 화면, 우리 반 버스, 결과창, 세 번 지면 넘어가기를 본다. 모두 "통과"여야 한다.
const { chromium, devices, PAGE } = require('./lib.cjs');
const ok = (n, v, x) => { console.log(v ? '통과' : '실패', n, x === undefined ? '' : x); if (!v) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch({ channel: 'chrome' }), err = [];
  const mk = async (keep, vp) => { const c = await b.newContext({ ...devices['Galaxy S9+'], viewport: vp || { width: 360, height: 780 } }), p = await c.newPage(); p.on('pageerror', e => err.push(e.message)); if (keep) await p.addInitScript(k => { if (!sessionStorage.once) { sessionStorage.once = 1; for (const n in k) localStorage.setItem('busgame.' + n, typeof k[n] === 'string' ? k[n] : JSON.stringify(k[n])); } }, keep); await p.goto(PAGE); await p.waitForTimeout(300); return p; };
  const count = p => p.evaluate(() => $('busn').textContent);
  // 게임 단추: 링크이고, 누르면 저마다의 화면이 열린다
  let p = await mk(); const go = await p.evaluate(() => [...document.querySelectorAll('.route')].map(a => [a.tagName, a.dataset.game, a.getAttribute('href')]));
  ok('노선 단추는 모두 바깥 주소 링크', go.length === 11 && go.every(g => g[0] === 'A' && g[2] === 'https://kongbros.github.io/offline/?go=' + g[1]), go.length + '줄');
  for (const g of go.filter(g => g[1] !== 'sandwich')) { await p.evaluate(() => menu());   // 샌드위치는 파일이 따로라 sandwich/test/flow.cjs가 본다
    await p.tap('[data-game=' + g[1] + ']'); await p.waitForTimeout(150); const at = await p.evaluate(() => SCREENS.filter(s => !$(s).hidden)); ok(g[1] + ' 고르는 화면', at.length === 1 && at[0] !== 'menu', at.join()); await p.evaluate(() => history.back()); await p.waitForTimeout(150); ok(g[1] + ' 뒤로 가면 첫 화면', await p.evaluate(() => !$('menu').hidden)); }
  ok('처음에는 빈 버스', await count(p) === '0/16', await count(p));
  // 옛 기록으로 바로 탄다
  p = await mk({ runbook: { stars: [7, 3, 1, 5, 7, 1], fit: 1 }, brickbook: [3, 2, 1], casebook: { s: [1, 1, 1], got: 7 }, 'pz-test-jig-12': '5000' });
  ok('옛 기록으로 넷이 타 있다', await count(p) === '4/16', await count(p));
  await p.tap('#busgo'); await p.waitForTimeout(200);
  const crew = await p.evaluate(() => [...document.querySelectorAll('#crew li')].map(l => [l.className, l.innerText.replace(/\n/g, ' ')]));
  ok('명단 열여섯, 탄 친구 넷', crew.length === 16 && crew.filter(c => c[0] === 'on').length === 4, crew[0][1]);
  await p.evaluate(() => history.back()); await p.waitForTimeout(150); ok('명단에서 뒤로 가면 첫 화면', await p.evaluate(() => !$('menu').hidden));
  // 열두 명이면 떠난다
  p = await mk({ runbook: { stars: Array(20).fill(7) }, brickbook: Array(12).fill(3), casebook: { s: Array(13).fill(7), got: 65535 }, flybook: { r: { normal: 8 }, s: Array(8).fill(7) } });
  const n = parseInt(await count(p)); await p.evaluate(() => busCrew()); ok('열두 명 앞뒤의 글', (n >= 12) === (await p.textContent('#crewsay')).includes('출발'), n + '명');
  // 결과창: 새로 탄 친구
  p = await mk({ runbook: { stars: [1, 1, 1, 1] } });
  await p.evaluate(() => { start('run', 4); cancelAnimationFrame(raf); const k = runBook(); k.stars[4] = 1; saveRunBook(k); end('시험', { win: true, stars: [1, 0, 0], tags: ['도착', '코인 10%', '부딪힘 3번'], say: '한마디', next: 5 }); }); await p.waitForTimeout(900);
  ok('결과창에 새 친구', await p.evaluate(() => !$('pgot').hidden && $('gotsay').textContent === '금방가가 버스에 탔다! 1/16' && $('gothi').textContent === '먼저 탔다. 늦었네?' && $('psay').textContent === '한마디' && $('pstars').children[1].textContent === '코인 10%'), await p.textContent('#pgot'));
  ok('두 번 알리지 않는다', await p.evaluate(() => busNews().length === 0));
  // 세 번 지면
  ok('세 번 지면 다음 판이 열린다', await p.evaluate(() => { const r = [mercy('t', 2), mercy('t', 2), mercy('t', 2), mercy('t', 2)], o = opened('t', [1, 1, 0, 0, 0]); return r.join() === 'false,false,true,true' && o.join() === 'true,true,true,true,false' && opened('t', [1, 1, 0, 1, 0]).every(v => v); }));
  ok('다른 판을 지면 새로 센다', await p.evaluate(() => { mercy('u', 0); mercy('u', 0); mercy('u', 1); return !mercy('u', 0); }));
  await p.evaluate(() => { resume; start('run', 5); cancelAnimationFrame(raf); end('짐', { big: '63%', note: '넘어가기', pass: 6, passGo: '다음 날로' }); }); await p.waitForTimeout(1300); await p.tap('#go'); await p.waitForTimeout(200);
  ok('넘어가기 단추', await p.evaluate(() => state === 'play' && arg === 6));
  // 누른 채로 멈추거나 끝났을 때, 그 손을 떼는 것이 결과창 단추를 누르지 않는다
  for (const how of ['pause', 'end']) {
    p = await mk(); await p.evaluate(() => { start('run', -1); cancelAnimationFrame(raf); }); const cdp = await p.context().newCDPSession(p);
    await p.evaluate(() => { pause(); }); await p.waitForTimeout(100); const at = await p.evaluate(() => { const r = $('go').getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; }); await p.evaluate(() => { resume(); cancelAnimationFrame(raf); });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] }); await p.evaluate(h => { if (h === 'pause') pause(); else end('끝', {}); }, how); await p.waitForFunction(() => !$('panel').hidden); await p.waitForTimeout(1200); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(250);
    const still = await p.evaluate(() => !$('panel').hidden && state !== 'play'); await p.tap('#go'); await p.waitForTimeout(300);
    ok('누른 손을 떼도 안 넘어가고(' + how + ') 새로 누르면 넘어감', still && await p.evaluate(() => state === 'play'));
  }
  // 방금 탄 친구는 첫 화면에서 한 번 더 뛴다
  p = await mk({ runbook: { stars: [1, 1, 1, 1] } }); await p.evaluate(() => { start('run', 4); cancelAnimationFrame(raf); const k = runBook(); k.stars[4] = 1; saveRunBook(k); end('시험', { win: true, next: 5 }); menu(); });
  ok('첫 화면에서 방금 탄 친구를 알림', await p.textContent('#bussay') === '금방가가 버스에 탔다!', await p.textContent('#bussay'));
  // 열두 명째: 노란 단추가 소풍으로, 작은 단추가 원래 하던 일로
  const near = { runbook: { stars: [1, 1, 1, 1, 1] }, brickbook: Array(12).fill(1), casebook: { s: Array(13).fill(1), got: 65535 }, flybook: { r: { normal: 8 }, s: Array(8).fill(1) }, dancebook: { s: Array(12).fill(1) } };
  p = await mk(near); const n11 = parseInt(await count(p));
  await p.evaluate(() => { start('run', 5); cancelAnimationFrame(raf); BUS.slice(0).forEach(() => {}); for (const k of ['test', 'final', 'pals', 'gift', 'way', 'night']) save.set('pz-' + k + '-turn-12', 1); const k = roBook(); save.set('rollbook', JSON.stringify({ s: k.s.map(() => 1) })); end('끝', { win: true, next: 6 }); }); await p.waitForTimeout(1500);
  ok('열두 명째에 소풍 단추', n11 < 12 && await p.textContent('#go') === '소풍 보러 가기' && await p.textContent('#again') === '다음 날로', n11 + '명에서 ' + await p.evaluate(() => busN()) + '명');
  await p.tap('#go'); await p.waitForTimeout(300); ok('소풍 지도(처음이면 타기 화면)가 열림', await p.evaluate(() => !$('picnic').hidden && !!$('pcride')), await p.textContent('#pctitle'));
  await p.evaluate(() => { menu(); menu(); }); ok('열두 명부터 /17이고 빈 자리 안내', /^\d+\/17$/.test(await p.textContent('#busn')) && await p.textContent('#bussay') === '네 자리가 비어 있어! 타기 >', await p.textContent('#busn'));
  await p.tap('#busgo'); await p.waitForTimeout(200); ok('열두 명이면 버스를 누르면 소풍', await p.evaluate(() => !$('picnic').hidden && $('bus').hidden));
  await p.evaluate(() => history.back()); await p.waitForTimeout(150); await p.evaluate(() => busCrew()); ok('명단은 따로 열린다(소풍 지도의 「명단」)', await p.evaluate(() => !$('bus').hidden));
  // 하던 아이에게만 새 소식, 그 게임을 열면 사라진다
  p = await mk({ brickbook: [3, 2] }); ok('새 소식 딱지', await p.textContent('#best-brick') === '낙서가 움직인다!' && await p.textContent('#best-run') === '첫 등교 날');
  await p.tap('[data-game=brick]'); await p.waitForTimeout(150); await p.evaluate(() => menu()); ok('열어 보면 사라진다', (await p.textContent('#best-brick')).startsWith('별 5'), await p.textContent('#best-brick'));
  // 끄는 게임에서 다른 손가락이 스쳐도 엄지를 놓치지 않는다
  p = await mk(); await p.evaluate(() => { start('brick', 0); cancelAnimationFrame(raf); }); { const c = await p.context().newCDPSession(p), T = (type, pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
    await T('touchStart', [{ x: 120, y: 600, id: 1 }]); await T('touchMove', [{ x: 150, y: 600, id: 1 }]); await p.waitForTimeout(80); const a = await p.evaluate(() => { for (let i = 0; i < 20; i++) step(1 / 60); return game.test.st().px; });
    await T('touchStart', [{ x: 150, y: 600, id: 1 }, { x: 300, y: 300, id: 2 }]); await T('touchEnd', [{ x: 300, y: 300, id: 2 }]); await T('touchMove', [{ x: 230, y: 600, id: 1 }]); await p.waitForTimeout(80); const z = await p.evaluate(() => { for (let i = 0; i < 20; i++) step(1 / 60); return game.test.st().px; }); ok('둘째 손가락이 스쳐도 엄지가 산다', z - a > 40, Math.round(a) + ' → ' + Math.round(z)); await T('touchEnd', []); }
  // 망가진 값, 저장이 막힌 기기
  p = await mk({ mercy: '{{', busseen: 'x', runbook: '[1', flybook: 'null', dancebook: '7', rollbook: '{"s":"a"}', brickbook: '{}', casebook: '3' }); ok('망가진 저장값', await count(p) === '0/16' && await p.evaluate(() => opened('run', [0, 0]).join() === 'true,false'), await count(p));
  { const c = await b.newContext({ viewport: { width: 360, height: 780 } }), q = await c.newPage(); q.on('pageerror', e => err.push(e.message)); await q.addInitScript("Object.defineProperty(window,'localStorage',{get(){throw new Error('x')}})"); await q.goto(PAGE); await q.waitForTimeout(300); ok('저장이 막힌 기기', await count(q) === '0/16'); }
  // 화면 크기마다 줄이 넘치지 않는다
  for (const [w, h] of [[360, 640], [360, 780], [390, 844], [320, 568], [780, 360]]) { const q = await mk({ runbook: { stars: Array(20).fill(7) } }, { width: w, height: h }); ok(w + '×' + h + ' 첫 화면과 명단', await q.evaluate(() => { const wide = e => e.scrollWidth <= e.clientWidth + 1; const a = wide($('menu')) && [...document.querySelectorAll('.card')].every(c => c.scrollWidth <= c.clientWidth + 1); busCrew(); return a && wide($('bus')); })); }
  ok('화면 오류 없음', !err.length, err.join(' / ')); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
