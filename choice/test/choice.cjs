// 행복 버튼 시험. PLAYWRIGHT=<경로> node choice/test/choice.cjs [그림 폴더]   아이콘만 다시: … choice.cjs --icon
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..'), ARG = process.argv[2], SHOTS = ARG && ARG !== '--icon' ? ARG : '', T = { html: 'text/html', js: 'text/javascript', png: 'image/png', webmanifest: 'application/manifest+json' };
// 행복 단추는 늘 숨 쉬듯 움직여서, 멈추기를 기다리지 않게 force로 누른다
let bad = 0, extra = ''; const ok = (t, v, x = '') => { console.log(v ? '통과' : '실패', t, x); if (!v) bad++; };
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
  if (ARG === '--icon') {
    for (const s of [192, 512]) { const p = await b.newPage({ viewport: { width: s, height: s } }); await p.setContent(`<body style="margin:0;background:#ff6a3d"><svg viewBox="0 0 100 100" style="display:block"><circle cx="50" cy="50" r="33" fill="#ffd34d"/><path d="M34 47q5-8 10 0M56 47q5-8 10 0" fill="none" stroke="#33271b" stroke-width="4" stroke-linecap="round"/><path d="M34 57q16 20 32 0z" fill="#33271b"/></svg>`); await p.screenshot({ path: path.join(__dirname, `../icon-${s}.png`) }); }
    return b.close();
  }
  const srv = http.createServer((q, r) => { let f = path.join(ROOT, q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(extra && /choice.index.html$/.test(f) ? d + extra : d); }); });
  await new Promise(r => srv.listen(0, r)); const at = `http://localhost:${srv.address().port}`, err = [];
  const open = async (o = {}) => { const c = await b.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, ...o }), p = await c.newPage(); p.on('pageerror', e => err.push(e.message)); return p; };
  const shot = async (p, name) => { if (SHOTS) await p.screenshot({ path: `${SHOTS}/${name}.png` }); };
  const p = await open(), wait = ms => p.waitForTimeout(ms), txt = q => p.innerText(q);
  // 대문에서 들어온다. 첫 판에서 쌓은 횟수는 이어진다
  await p.goto(at + '/'); await p.evaluate(() => localStorage.setItem('choice', '{"h":7,"s":2}')); await p.tap('a[href="choice/"]');
  ok('대문에서 들어오고 옛 횟수를 잇는다', /행복 7번 · 불행 2번/.test(await txt('#cnt')));
  ok('두 단추의 크기와 글자가 같다', await p.evaluate(() => { const a = $('h'), s = $('s'); return a.offsetWidth === s.offsetWidth && a.offsetHeight === s.offsetHeight && getComputedStyle(a).fontSize === getComputedStyle(s).fontSize; }));
  await wait(2000); ok('가만히 있으면 행복 단추가 부른다', await p.evaluate(() => B.classList.contains('nudge') && $('bub').textContent === '나 눌러 봐!')); await shot(p, '1-idle');
  for (const [w, h] of [[360, 640], [320, 568], [390, 844], [740, 360], [820, 1180]]) { await p.setViewportSize({ width: w, height: h }); await wait(80); ok(`${w}×${h} 두 단추가 스크롤 없이 보인다`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && ['h', 's'].every(i => $(i).getBoundingClientRect().bottom <= innerHeight)), await p.evaluate(() => document.documentElement.scrollHeight - innerHeight)); ok(`${w} 위 단추 글자가 한 줄`, await p.evaluate(() => $('book').offsetHeight <= 46 && $('mute').offsetHeight <= 46)); await shot(p, `size-${w}`); }
  await p.setViewportSize({ width: 360, height: 640 });
  // 불행 → 벌레 → 행복 단추로 → 나비
  await p.tap('#s', { force: true }); await wait(1200); ok('불행: 까닭 여섯을 묻는다. 겹치거나 가려지지 않는다', await p.evaluate(() => { const b = [...document.querySelectorAll('#why button')]; return b.length === 6 && b.every(q => { const r = q.getBoundingClientRect(); return r.height >= 44 && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === q; }); })); ok('불행: 벌레 셋, 화면이 흐려진다', await p.evaluate(() => bugs.length === 3 && B.dataset.m === 'sad' && document.querySelectorAll('.bug svg').length === 3)); await shot(p, '2-sad');
  for (let i = 0; i < 12; i++) await p.tap('#s', { force: true }); ok('불행을 연타해도 벌레는 여섯까지, 도망가지 않는다', await p.evaluate(() => bugs.length === 6 && fled === 0));
  await p.tap('#why button >> nth=0'); ok('까닭을 고르면 할 수 있는 일을 말해 준다', /간식/.test(await txt('#msg')) && !await p.evaluate(() => asking()));
  await p.waitForFunction(() => begged, null, { timeout: 25000 }); await wait(400);
  ok('벌레가 행복 단추로 모여 눌러 달라고 한다', await p.evaluate(() => { const r = $('h').getBoundingClientRect(); return B.classList.contains('nudge') && bugs.every(b => b.x > r.left - 40 && b.x < r.right && Math.abs(b.y - r.top) < 70); })); await shot(p, '3-beg');
  await p.tap('#h', { force: true }); await wait(500); ok('행복: 벌레가 모두 나비가 된다', await p.evaluate(() => bugs.length === 0 && flies.length === 6 && document.querySelectorAll('.fly .wing').length === 6 && !document.querySelector('.bug'))); ok('고른 까닭의 벌레가 나비가 된다', /배고픔 벌레/.test(await txt('#msg'))); ok('첫 행복에 새 친구', await p.evaluate(() => my.met.length === 1 && !!$('new').firstChild)); await shot(p, '4-free');
  await p.waitForFunction(() => !flies.length, null, { timeout: 15000 }); ok('나비는 다 날아가고 치워진다', await p.evaluate(() => !document.querySelector('.fly')));
  // 연속
  for (let i = 0; i < 2; i++) await p.tap('#h', { force: true }); await wait(900); ok('세 번 연속: 무지개', await p.evaluate(() => B.classList.contains('bow') && getComputedStyle(document.querySelector('#bow path')).strokeDashoffset === '0px')); await shot(p, '5-bow');
  for (let i = 0; i < 2; i++) await p.tap('#h', { force: true }); await wait(1900); ok('다섯 번: 둘째 친구', await p.evaluate(() => my.met.length) === 2); await shot(p, '6-five');
  for (let i = 0; i < 5; i++) await p.tap('#h', { force: true }); await wait(500); ok('열 번: 행복왕 왕관', /행복왕/.test(await txt('#msg')) && await p.evaluate(() => B.classList.contains('king'))); await shot(p, '7-king');
  for (let i = 0; i < 10; i++) await p.tap('#h', { force: true }); await wait(900); ok('스무 번: 불꽃놀이, 친구는 하루 셋까지', await p.evaluate(() => P.length > 40 && my.met.length === 3 && streak === 20) && /내일/.test(await txt('#book')), await txt('#msg')); await shot(p, '8-works');
  while (await p.evaluate(() => B.dataset.m) !== 'sad') { await p.tap('#s', { force: true }); await wait(420); } ok('불행을 누르면 축하가 바로 그치고 연속이 끊긴다', await p.evaluate(() => streak === 0 && !document.querySelector('.pal') && P.every(q => q.r) && !B.classList.contains('king')));
  await p.tap('#h', { force: true }); const cost = await p.evaluate(() => { bitten = performance.now(); for (let i = 0; i < 300; i++) happy(); const t = performance.now(); for (let i = 0; i < 20; i++) { cancelAnimationFrame(raf); draw(performance.now()); } return [(performance.now() - t) / 20, P.length, document.querySelectorAll('#zoo>*').length]; });
  ok('300번 연타해도 한 장 6ms 안, 쌓이지 않는다', cost[0] < 6 && cost[1] <= 420 && cost[2] < 30, cost.join(' / ')); await wait(6000); ok('쉬면 멈춘다(전지 아끼기)', await p.evaluate(() => raf === 0 && !$('zoo').children.length));
  // 도감, 다음 날, 다 모은 순간
  await p.tap('#book'); ok('도감: 만난 셋만 이름', await p.evaluate(() => $('dlg').open && document.querySelectorAll('#grid .no').length === 9)); await wait(200); await shot(p, '9-book');
  const h0 = await p.evaluate(() => n.h); await p.tap('#z'); ok('횟수만 0으로, 친구는 남는다', h0 > 0 && await p.evaluate(() => n.h === 0 && my.met.length === 3)); await p.tap('#close');
  await p.evaluate(() => { my.met = [0,1,2,3,4,5,6,7,8,9,10]; my.day = '2000-1-1'; }); await p.tap('#h', { force: true }); await wait(600); ok('다음 날 열두째: 다 모은 순간', /열둘을 다/.test(await txt('#msg'))); await shot(p, '10-full'); await wait(2700); ok('이어서 모두 행진한다', await p.evaluate(() => document.querySelectorAll('.pal.walk').length) >= 8); await shot(p, '11-parade');
  await p.tap('#mute'); await p.reload(); ok('소리 끔과 친구를 기억한다', await txt('#mute') === '소리 꺼짐' && await p.evaluate(() => my.met.length) === 12); await p.tap('#book'); await wait(200); ok('다 모으면 행진 단추', await p.isVisible('#march')); await shot(p, '12-book-full'); await p.tap('#close');
  await p.tap('#h', { force: true }); await p.evaluate(() => ask()); ok('쉬고 나면 다시 묻는다', /지금은 어느 쪽/.test(await txt('#msg')) && await p.evaluate(() => !B.dataset.m));
  // 행복 한 입, 꽃밭
  await p.evaluate(() => { bitten = -1e9; my.days = Array.from({ length: 13 }, (_, i) => ['x' + i, i % 3 ? 0 : 1]); }); await p.tap('#h', { force: true }); await wait(400); ok('열넷째 날: 꽃밭 잔치', /14일/.test(await txt('#msg')));
  await p.waitForFunction(() => asking(), null, { timeout: 15000 }); await wait(500); ok('쉬면 행복 한 입을 권한다. 행진이 단추를 가리지 않는다', /한 입/.test(await txt('#msg')) && await p.evaluate(() => !document.querySelector('.pal.walk'))); await shot(p, '13-bite'); await p.tap('#why button >> nth=0'); ok('했어: 오늘 꽃에 나비', /나비가 앉/.test(await txt('#msg')) && await p.evaluate(() => my.days[13][1] === 1));
  await p.tap('#book'); await p.tap('#t2'); await wait(200); ok('꽃밭에 꽃 열넷', /14송이/.test(await txt('#hint')) && !await p.isVisible('#grid')); await shot(p, '14-field'); await p.tap('#close');
  // 꾹 누르기와 여러 손가락 (진짜 터치)
  const t = await p.context().newCDPSession(p), at2 = await p.evaluate(() => { const r = $('h').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }), fin = k => Array.from({ length: k }, (_, i) => ({ x: at2[0] - 40 + i * 35, y: at2[1], id: i })), touch = (type, k) => t.send('Input.dispatchTouchEvent', { type, touchPoints: fin(k) });
  let h1 = await p.evaluate(() => n.h); await touch('touchStart', 1); await wait(2500); ok('꾹: 부풀며 숨 들이마시기', /들이마시기/.test(await txt('#msg')) && await p.evaluate(() => HW.classList.contains('hold'))); await shot(p, '15-hold'); await wait(2000); ok('4초 뒤 내쉬기', /내쉬기/.test(await txt('#msg'))); await touch('touchEnd', 0); await wait(200); ok('큰 숨 행복, 한 번만 센다', /큰 숨/.test(await txt('#msg')) && await p.evaluate(() => n.h) === h1 + 1);
  await wait(700); h1++; for (const k of [1, 2, 3]) await touch('touchStart', k); await touch('touchEnd', 0); await wait(300); ok('세 손가락: 셋이서 합체, 한 번만 센다', /셋이서 합체/.test(await txt('#msg')) && await p.evaluate(() => n.h) === h1 + 1, await txt('#msg')); await shot(p, '16-three');
  await wait(700); await p.focus('#h'); await p.keyboard.press('Enter'); ok('자판으로도 한 번', await p.evaluate(() => n.h) === h1 + 2);
  // 도망가는 불행
  const d = await open(); await d.goto(at + '/choice/'); await d.tap('#s', { force: true }); ok('처음 누른 불행은 도망가지 않는다', await d.evaluate(() => n.s === 1 && !fled)); await d.tap('#h', { force: true });
  await d.tap('#s', { force: true }); await d.waitForTimeout(500); ok('그다음에는 도망간다. 세지 않고, 행복을 가리지 않고, 화면 안에 있다', await d.evaluate(() => { const s = S.getBoundingClientRect(), h = H.getBoundingClientRect(); return n.s === 1 && hops === 1 && s.bottom <= h.top + 4 && s.left >= 0 && s.right <= innerWidth && s.top > 0; })); await shot(d, '17-flee');
  let taps = 0; while (await d.evaluate(() => n.s) === 1 && taps < 5) { await d.tap('#s', { force: true }); taps++; await d.waitForTimeout(450); } ok('많아야 두 번 달아나고 잡힌다', taps <= 2 && /잡혔다/.test(await d.innerText('#msg')), taps); await d.waitForTimeout(1500); ok('잡힌 뒤에도 까닭을 묻고 제자리로', await d.evaluate(() => asking() && !S.style.translate));
  await d.tap('#h', { force: true }); await d.evaluate(() => { fled = 0; }); await d.tap('#s', { force: true }); await d.waitForTimeout(3800); ok('안 잡으면 돌아와 행복을 권한다', await d.evaluate(() => !S.classList.contains('run') && n.s === 2) && /행복은 어때/.test(await d.innerText('#msg')));
  for (const [w, h] of [[320, 568], [740, 360]]) { await d.setViewportSize({ width: w, height: h }); let okk = true; for (let i = 0; i < 12; i++) { await d.evaluate(() => { home(); flee(); }); await d.waitForTimeout(420); okk = okk && await d.evaluate(() => { const s = S.getBoundingClientRect(); return s.left >= 0 && s.right <= innerWidth && s.top >= 0 && s.bottom <= innerHeight && s.bottom <= H.getBoundingClientRect().top + 30; }); } ok(`${w}×${h}에서도 화면 안으로만 달아난다`, okk); await d.evaluate(() => { home(); delete B.dataset.m; sads = 0; sad(); }); await d.waitForTimeout(700); ok(`${w}×${h} 까닭 단추가 화면 안에`, await d.evaluate(() => [...document.querySelectorAll('#why button')].every(q => { const r = q.getBoundingClientRect(); return r.top >= 0 && r.left >= 0 && r.right <= innerWidth && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === q && r.top >= $('msg').getBoundingClientRect().bottom - ($('msg').getBoundingClientRect().right < r.left ? 999 : 6); }))); await shot(d, `why-${w}`); await d.tap('#h', { force: true }); }
  // 움직임 줄이기
  const q = await open({ reducedMotion: 'reduce' }); await q.goto(at + '/choice/'); await q.tap('#s', { force: true }); await q.tap('#why button >> nth=5'); await q.waitForTimeout(300); ok('움직임 줄이기: 벌레가 바로 단추 곁에', await q.evaluate(() => begged && bugs.length === 3)); await q.tap('#h', { force: true }); await q.waitForTimeout(200); ok('움직임 줄이기: 행복을 누르면 벌레가 사라진다', await q.evaluate(() => !$('zoo').children.length && P.length === 0));
  // 새 판이 올라오면 스스로 새로 연다
  await q.waitForFunction(() => /저장 끝/.test($('off').textContent)); extra = '<!-- 새 판 -->'; await q.goto(at + '/choice/'); ok('새 판을 바로 받는다', await q.waitForFunction(() => document.lastChild.nodeType === 8, null, { timeout: 8000 }).then(() => 1, () => 0)); extra = ''; await p.goto(at + '/choice/'); await wait(800);
  // 인터넷 없이: 바로, 대문에서, 끝에 / 없이
  await p.waitForFunction(() => /저장 끝/.test($('off').textContent)); await p.goto(at + '/'); await p.waitForFunction(() => navigator.serviceWorker.ready.then(() => !!navigator.serviceWorker.controller)); await wait(500); srv.closeAllConnections(); await new Promise(r => srv.close(r));
  for (const u of ['/choice/', '/choice']) { await p.goto(at + u); await p.tap('#h', { force: true }); ok(`인터넷 없이 ${u}`, await p.evaluate(() => B.dataset.m) === 'happy'); }
  await p.goto(at + '/'); await p.tap('a[href="choice/"]'); await p.waitForSelector('#h'); ok('인터넷 없이 대문에서', true);
  ok('화면 오류 없음', !err.length, err[0]); await b.close(); console.log(bad ? `실패 ${bad}` : '모두 통과'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
