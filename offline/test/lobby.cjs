// 첫 화면, 우리 반 버스, 결과창, 세 번 지면 넘어가기를 본다. 모두 "통과"여야 한다.
const { chromium, devices, PAGE } = require('./lib.cjs');
const ok = (n, v, x) => { console.log(v ? '통과' : '실패', n, x === undefined ? '' : x); if (!v) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch({ channel: 'chrome' }), err = [];
  const mk = async (keep, vp) => { const c = await b.newContext({ ...devices['Galaxy S9+'], viewport: vp || { width: 360, height: 780 } }), p = await c.newPage(); p.on('pageerror', e => err.push(e.message)); if (keep) await p.addInitScript(k => { if (!sessionStorage.once) { sessionStorage.once = 1; for (const n in k) localStorage.setItem('busgame.' + n, typeof k[n] === 'string' ? k[n] : JSON.stringify(k[n])); } }, keep); await p.goto(PAGE); await p.waitForTimeout(300); return p; };
  const count = p => p.evaluate(() => $('busn').textContent);
  // 게임 단추: 링크이고, 누르면 저마다의 화면이 열린다
  let p = await mk(); const go = await p.evaluate(() => [...document.querySelectorAll('.route')].map(a => [a.tagName, a.dataset.game, a.getAttribute('href')]));
  ok('노선 단추는 모두 바깥 주소 링크', go.length === 12 && go.every(g => g[0] === 'A' && g[2] === 'https://kongbros.github.io/offline/?go=' + g[1]), go.length + '줄');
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
  // ── 몰래 탄 손님: 게임마다 끝을 본 기록이면 타 있고, 안 봤으면 없다. 우리 반 셈은 그대로다 ──
  const gu = p => p.evaluate(() => busGuests().map(v => v ? 1 : 0).join('')), sand = (p, v) => p.evaluate(v => localStorage.setItem('runsandwich.v1', JSON.stringify(v)), v);
  p = await mk(); ok('기록이 없으면 손님도 없다', await gu(p) === '00000' && await count(p) === '0/16');
  p = await mk({ germbook: { s: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], end: 1 } }); ok('꼬물이: 마지막 실험의 끝을 봤으면 타 있다', await gu(p) === '10000');
  p = await mk({ germbook: { s: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1] } }); ok('꼬물이: 12번을 이겼어도 끝 장면 전이면 없다', await gu(p) === '00000');
  p = await mk({ magicbook: { s: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1] } }); ok('자명종 대왕: 열두째 밤을 이겼으면 타 있다', await gu(p) === '01000');
  p = await mk({ magicbook: { s: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0] } }); ok('자명종 대왕: 열한 밤까지만이면 없다', await gu(p) === '00000');
  p = await mk({ dashbook: { lap: 3, got: [11] } }); ok('안바빠: 세 바퀴를 돌았으면 타 있다', await gu(p) === '00100');
  p = await mk({ dashbook: { lap: 2, got: [11] } }); ok('안바빠: 두 바퀴면 없다', await gu(p) === '00000');
  p = await mk(); await sand(p, { best: [3, 4, 5, 0, 0, 0] }); ok('빵집 고양이: 아무 음식이나 별 다섯이면 타 있다', await gu(p) === '00010');
  await sand(p, { best: [3, 4, 4, 3, 0, 0] }); ok('빵집 고양이: 별 넷까지면 없다', await gu(p) === '00000');
  await sand(p, '망가짐'); ok('샌드위치 저장이 망가져도 버스는 선다', await gu(p) === '00000' && await count(p) === '0/16'); await sand(p, { best: 7 }); ok('best가 배열이 아니어도 버스는 선다', await gu(p) === '00000');
  p = await mk({ germbook: 'x{', magicbook: '[', dashbook: 7, runbook: { stars: [1, 1, 1, 1, 1] } }); ok('게임 하나가 탈 나도 나머지는 센다', await gu(p) === '00000' && await count(p) === '1/16', await count(p));
  p = await mk({ germbook: { end: 1 }, magicbook: { s: Array(12).fill(1) }, dashbook: { lap: 3, got: [11] } }); await sand(p, { best: [5] }); ok('손님 넷(옛 기록)', await gu(p) === '11110');
  p = await mk({ robotbook: { s: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], end: 1 } }); ok('끝을 본 robotbook이면 로봇이 타 있다', await gu(p) === '00001' && await count(p) === '0/16');
  p = await mk({ robotbook: { s: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1] } }); ok('로봇: 열두 부스를 다 이겨도 끝 장면 전이면 없다', await gu(p) === '00000');
  p = await mk({ robotbook: 'x{' }); ok('로봇 저장이 망가져도 버스는 선다', await gu(p) === '00000' && await count(p) === '0/16');
  p = await mk({ germbook: { end: 1 }, magicbook: { s: Array(12).fill(1) }, dashbook: { lap: 3, got: [11] }, robotbook: { end: 1 } }); await sand(p, { best: [5] }); ok('손님 다섯', await gu(p) === '11111');
  // 우리 반 셈과 소풍은 그대로다
  p = await mk({ picnicbook: { me: { hc: '#3a2430', hs: 4, ac: 2, cl: 3, col: '#ffd23e' }, got: Array(16).fill(3), seen: 65535, done: 15 } });
  const all16 = await p.evaluate(() => { BUS.forEach(b => { b[2] = () => [1, 1]; }); const pc0 = localStorage.getItem('busgame.picnicbook'); menu(); const a = [busN(), $('busn').textContent, $('bussay').textContent]; GUEST.forEach(g => { g.on = () => true; }); localStorage.setItem('busgame.busseen', 0x1fffff); menu(); const z = [busN(), $('busn').textContent, $('bussay').textContent]; busCrew(); return [a, z, pc0 === localStorage.getItem('busgame.picnicbook'), $('crew').children.length, $('crewn').textContent, $('guestn').textContent, $('guests').children.length]; });
  ok('열여섯을 다 모은 기록은 손님이 와도 그대로 16이다', all16[0][0] === 16 && all16[1][0] === 16 && all16[0][1] === all16[1][1] && all16[1][1] === '17/17', JSON.stringify(all16));
  ok('소풍 기록도 그대로이고 명단은 열여섯과 손님 다섯', all16[2] && all16[3] === 16 && all16[4] === '17/17' && all16[5] === '5/5' && all16[6] === 5, all16.slice(3).join());
  p = await mk(); await p.evaluate(() => { BUS.forEach((b, i) => { b[2] = () => [i < 11 ? 1 : 0, 1]; }); GUEST.forEach(g => { g.on = () => true; }); localStorage.setItem('busgame.busseen', 0x1fffff); menu(); });
  ok('손님만 있고 친구가 열둘이 안 되면 소풍이 안 열린다', await count(p) === '11/16' && await p.evaluate(() => busN() === 11 && $('bussay').textContent === '우리 반 버스 >'), await count(p));
  await p.tap('#busgo'); await p.waitForTimeout(200); ok('버스를 누르면 명단', await p.evaluate(() => !$('bus').hidden && $('picnic').hidden));
  await p.evaluate(() => { BUS.forEach((b, i) => { b[2] = () => [i < 12 ? 1 : 0, 1]; }); GUEST.forEach(g => { g.on = () => false; }); menu(); }); ok('손님이 없어도 친구 열둘이면 /17이고 소풍이 열린다', await count(p) === '12/17');
  // 알림: 옛 busseen(친구 열여섯 비트)에서 손님을 한 번만
  p = await mk({ germbook: { end: 1 } }); const nw = await p.evaluate(() => { save.set('busseen', 0xffff); const a = busNews(), b = busNews(); return [a.join(), b.join(), record('busseen') >> 16 & 31]; });
  ok('옛 busseen에서 손님을 한 번만 알린다', nw[0] === '100' && nw[1] === '' && nw[2] === 1, nw.join('|'));
  ok('손님은 busseen의 16번째 비트부터', await p.evaluate(() => { save.set('busseen', 0); GUEST.forEach((g, i) => { g.on = () => i === 2; }); busNews(); return record('busseen') === 1 << 18; }));
  // 옛 손님 넷 기록(busseen 0~19비트)에서는 새 손님 로봇만 한 번 알린다
  p = await mk({ busseen: 0xfffff, germbook: { end: 1 }, magicbook: { s: Array(12).fill(1) }, dashbook: { lap: 3, got: [11] }, robotbook: { end: 1 } }); await sand(p, { best: [5] });
  { const r = await p.evaluate(() => { save.set('busseen', 0xfffff); const a = busNews(), b = busNews(); return [a.join(), b.join(), record('busseen'), busLine(a)]; }); ok('옛 손님 넷 기록에서 새 손님만 한 번 알린다', r[0] === '104' && r[1] === '' && r[2] === 0x1fffff && r[3] === '곧이곧대로가 몰래 버스에 탔다! 손님 5/5', r.join('|')); }
  p = await mk({ busseen: 0xffff, germbook: { end: 1 } }); ok('첫 화면에서도 알린다', await p.textContent('#bussay') === '꼬물이가 몰래 버스에 탔다!', await p.textContent('#bussay'));
  p = await mk({ busseen: 0xffff }); await p.evaluate(() => { start('germ', 11); cancelAnimationFrame(raf); const k = JSON.parse(save.get('germbook') || '{}'); k.end = 1; save.set('germbook', JSON.stringify(k)); end('방학 잘 보내', { win: 1, big: '방학', say: '꼬물이는 창밖으로 갔다.', next: -1 }); }); await p.waitForTimeout(1000);
  ok('결과창: 얼굴과 함께 알린다', await p.evaluate(() => !$('pgot').hidden && $('gotsay').textContent === '꼬물이가 몰래 버스에 탔다! 손님 1/5' && $('gothi').textContent === '아무것도 안 시켰는데.' && $('pgot').classList.contains('big')), await p.textContent('#gotsay'));
  ok('결과창의 손님 그림이 칸 안에 있다', await p.evaluate(() => { const c = $('pgot').firstChild, r = c.getBoundingClientRect(); return r.width > 40 && r.height >= 70 && r.right <= innerWidth && r.height / r.width < 1.3; }));
  ok('두 번 알리지 않는다(손님)', await p.evaluate(() => busNews().length === 0));
  { const L = await p.evaluate(() => [busLine([100]), busLine([100, 102]), busLine([100, 101, 102]), busLine([3, 100], true), busLine([3, 4, 103]), busLine([3])].join('|'));
    ok('한 줄 글: 친구가 먼저, 손님은 뒤에', L === '꼬물이가 몰래 버스에 탔다! 손님 1/5|꼬물이랑 안바빠가 몰래 버스에 탔다! 손님 1/5|꼬물이랑 손님 2명이 몰래 버스에 탔다! 손님 1/5|금방가가 버스에 탔다! 손님 꼬물이도 몰래 탔다!|금방가랑 조용희가 버스에 탔다! 0/16 손님 빵집 고양이도 몰래 탔다!|금방가가 버스에 탔다! 0/16', L); }
  ok('열두 명째 친구와 손님이 함께 타도 소풍 단추', await (async () => { const q = await mk({ busseen: 0xffff }); await q.evaluate(() => { BUS.forEach((b, i) => { b[2] = () => [i < 11 ? 1 : 0, 1]; }); save.set('busseen', 0x7ff); start('run', 4); cancelAnimationFrame(raf); BUS[11][2] = () => [1, 1]; GUEST[0].on = () => true; end('끝', { win: true, next: 5 }); }); await q.waitForTimeout(1500); return (await q.textContent('#go')) === '소풍 보러 가기' && (await q.textContent('#gotsay')).includes('소풍 출발!') && (await q.textContent('#gotsay')).includes('손님 꼬물이도'); })());
  // 명단의 손님: 탄 손님은 말을, 아직이면 그림자와 귀띔을, 누르면 그 게임으로
  p = await mk({ dashbook: { lap: 3, got: [11] } }); await p.evaluate(() => busCrew());
  const lst = await p.evaluate(() => [...$('guests').children].map(l => [l.className, l.innerText.replace(/\n/g, ' ')]));
  ok('명단의 손님 구역', lst.length === 5 && lst[2][0] === 'on' && lst[2][1].includes('안바빠') && lst[2][1].includes('"안 바쁜데 탔다."') && lst[0][0] === '' && lst[0][1].includes('???') && lst[0][1].includes('창틀에 뭔가 묻어 있던 자국이 있다') && lst[0][1].includes('꼬물이는 시키는 대로') && await p.textContent('#guestn') === '1/5', JSON.stringify(lst));
  await p.evaluate(() => document.querySelector('#guests li[data-g="1"]').click()); await p.waitForTimeout(250); ok('누르면 그 게임으로(마법학교)', await p.evaluate(() => !$('night').hidden), await p.evaluate(() => SCREENS.filter(s => !$(s).hidden).join()));
  // 그림: 손님 그림은 한 번만 그려 두고, 그리는 동안 조건을 다시 셈하지 않는다
  p = await mk({ germbook: { end: 1 }, magicbook: { s: Array(12).fill(1) }, dashbook: { lap: 3, got: [11] }, robotbook: { end: 1 }, busseen: 0x1fffff }); await sand(p, { best: [5] });
  const cost = await p.evaluate(async () => { let n = 0; GUEST.forEach(g => { const f = g.on; g.on = () => { n++; return f(); }; }); BUS.forEach((b, i) => { b[2] = () => [i < 14 ? 1 : 0, 1]; }); busShow('busart', []); const c0 = n, k0 = Object.keys(guestCache).length; await new Promise(r => setTimeout(r, 700)); return [c0, n, k0, Object.keys(guestCache).length]; });
  ok('그리는 동안 손님 조건을 다시 셈하지 않는다', cost[0] === 5 && cost[1] === 5, cost.join()); ok('손님 그림은 캔버스에 한 번만 그린다', cost[2] > 0 && cost[2] === cost[3], cost.join());
  const sizes = await p.evaluate(() => { const o = {}; for (const [k, bits] of [['none', 0], ['germ', 1], ['clock', 2], ['turtle', 4], ['cat', 8], ['robot', 16], ['all', 31]]) { GUEST.forEach((g, i) => { g.on = () => !!(bits >> i & 1); }); BUS.forEach((b, i) => { b[2] = () => [i < 5 ? 1 : 0, 1]; }); busShow('busart', []); const c = $('busart'); o[k] = [c.height, c.style.aspectRatio, c.toDataURL().length]; } return o; });
  ok('지붕에 앉는 손님이 있으면 버스 위가 더 높다(없으면 그대로)', sizes.none[0] === sizes.germ[0] && sizes.germ[0] === sizes.turtle[0] && sizes.clock[0] > sizes.none[0] && sizes.cat[0] > sizes.clock[0] && sizes.robot[0] > sizes.clock[0] && sizes.robot[0] <= sizes.cat[0] && sizes.none[1] === '', JSON.stringify(sizes));
  ok('손님마다 버스 그림이 달라진다', new Set(['germ', 'clock', 'turtle', 'cat', 'robot'].map(k => sizes[k][2])).size === 5 && sizes.germ[2] !== sizes.none[2], '');
  ok('화면 오류 없음(손님)', !err.length, err.join(' / '));
  ok('화면 오류 없음', !err.length, err.join(' / ')); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
