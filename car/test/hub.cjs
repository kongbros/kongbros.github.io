// 보드게임방: 한 번 열면 두 게임까지 저장되는지, 인터넷 없이 오가는지, 하던 판과 이름이 이어지는지, 넘치지 않는지. PLAYWRIGHT=<경로> node car/test/hub.cjs [그림 폴더]
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..'), SHOTS = process.argv[2], T = { html: 'text/html', js: 'text/javascript', png: 'image/png', webmanifest: 'application/manifest+json' };
let bad = 0; const ok = (t, v, x = '') => { console.log(v ? '통과' : '실패', t, x); if (!v) bad++; };
(async () => {
  const srv = http.createServer((q, r) => { let f = path.join(ROOT, q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(d); }); });
  await new Promise(r => srv.listen(0, r)); const at = `http://localhost:${srv.address().port}`;
  const b = await chromium.launch({ channel: 'chrome' }), c = await b.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true }), p = await c.newPage(), err = []; p.on('pageerror', e => err.push(e.message));
  await p.goto(at + '/'); await p.tap('a[href="car/"]'); ok('대문에서 들어온다', await p.locator('h1').innerText() === '보드게임방');
  ok('열어 둔 게임까지 저장한다', await p.waitForFunction(() => document.getElementById('off').textContent.includes('저장 끝'), null, { timeout: 20000 }).then(() => 1, () => 0));
  ok('열어 둔 게임의 상자만 있다', await p.evaluate(() => [...document.querySelectorAll('.box')].map(b => b.dataset.id).sort().join() === [...READY].sort().join()));
  for (const [w, h] of [[360, 640], [320, 568], [740, 360]]) { await p.setViewportSize({ width: w, height: h }); ok(`${w}×${h}에서 옆으로 안 넘친다`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); if (SHOTS) await p.screenshot({ path: `${SHOTS}/hub-${w}.png`, fullPage: true }); }
  await p.setViewportSize({ width: 360, height: 640 }); ok('제목·저장 상태·어디·몇 명·골라 줘·첫 상자가 스크롤 없이 보인다', await p.evaluate(() => ['h1', '#off', '#place', '#num', '#pick', '.box'].every(q => document.querySelector(q).getBoundingClientRect().bottom <= innerHeight)));
  // 어디예요? 몇 명? 골라 줘? 어둡게: 고른 것은 기억한다
  ok('처음에는 차, 3·4·5명', await p.evaluate(() => place === 'car' && [...document.querySelectorAll('#num button')].map(b => b.dataset.n).join() === '3,4,5' && !document.body.classList.contains('air')));
  await p.tap('[data-p=air]'); ok('비행기를 고르면 어두운 바탕, 2·3·4명', await p.evaluate(() => document.body.classList.contains('air') && getComputedStyle(document.body).backgroundColor === 'rgb(20, 18, 15)' && [...document.querySelectorAll('#num button')].map(b => b.dataset.n).join() === '2,3,4'));
  await p.tap('[data-n="2"]'); ok('둘이면 셋부터인 게임은 아래로 흐리게, 까닭을 적는다', await p.evaluate(() => [...document.querySelectorAll('.box.no')].length === 2 && /셋부터/.test(document.querySelector('.box.no .side').innerText)));
  const ready = await p.evaluate(() => { const r = [...READY]; READY.splice(0, 99, 'line', 'mafia'); draw(); return r; });
  await p.tap('#pick'); ok('할 수 있는 게임이 없으면 그렇게 알린다', /없어요/.test(await p.innerText('#say'))); await p.evaluate(r => { READY.splice(0, 99, ...r); draw(); }, ready);
  await p.tap('[data-n="4"]'); await p.tap('#pick'); ok('폰이 하나를 골라 준다', await p.evaluate(() => document.querySelectorAll('.box.pick').length === 1 && /오늘은/.test(document.getElementById('say').textContent)));
  await p.tap('#dim'); ok('어둡게: 덮개와 저장', await p.evaluate(() => document.documentElement.classList.contains('dim') && getComputedStyle(document.documentElement, '::after').opacity === '0.55' && localStorage['car.dim'] === 'true'));
  await p.reload(); ok('고른 곳·인원·어둡게를 기억한다', await p.evaluate(() => place === 'air' && num === 4 && document.documentElement.classList.contains('dim') && localStorage['car.place'] === '"air"' && localStorage['car.n'] === '4')); await p.tap('#dim'); await p.tap('[data-p=car]');
  // 열어 둔 목록(READY)에서 상자를 켜고 끈다. 지금 안 되는 것은 아래로 내려간다
  await p.evaluate(() => {  localStorage['kind1.game'] = JSON.stringify({ stamps: 3, goal: 8 }); draw(); });
  ok('차에서는 줄·도둑·친절이 먼저, 멀미 나는 것은 아래로', await p.evaluate(() => [...document.querySelectorAll('.box')].map(b => b.dataset.id).join() === 'line,mafia,kind,dragon,same,claw,pudding,guess,bonk,half,feet,stroke' && document.querySelector('.box.half').classList.contains('no') && /멀미/.test(document.querySelector('.box.half').innerText)));
  ok('작전 중이면 맨 위에 도장 수', await p.evaluate(() => !document.getElementById('op').hidden && /도장 3\/8/.test(document.getElementById('op').textContent)));
  await p.tap('[data-p=air]'); ok('비행기에서는 새 게임이 먼저, 모두 열 수 있다', await p.evaluate(() => [...document.querySelectorAll('.box')].map(b => b.dataset.id).join() === 'dragon,bonk,same,claw,guess,half,pudding,feet,mafia,line,stroke,kind' && [...document.querySelectorAll('.sect')].map(e => e.textContent).join() === '금방 끝나요,느긋하게 해요' && !document.querySelector('.box.no') && !document.getElementById('tip').hidden));
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/hub-air.png`, fullPage: true });
  await p.evaluate(() => {  localStorage.removeItem('kind1.game'); }); await p.tap('[data-p=car]'); await p.tap('[data-n="4"]');
  srv.closeAllConnections(); await new Promise(r => srv.close(r));
  await p.reload(); await p.tap('.box.line'); await p.waitForSelector('.names input'); await p.fill('.names input[data-i="0"]', '이모'); if (SHOTS) await p.screenshot({ path: `${SHOTS}/line-home.png` });
  await p.tap('[data-a=begin]'); await p.waitForTimeout(400); ok('인터넷 없이 줄을 서시오', await p.evaluate(() => !!(G && G.at)));
  await p.goto(at + '/car/'); ok('하던 판을 알려 준다', (await p.locator('.line .go').innerText()).includes('이어서') && (await p.locator('.mafia .go').innerText()).includes('시작'));
  await p.tap('.box.mafia'); await p.waitForSelector('.names input'); ok('이름을 두 게임이 같이 쓴다', await p.inputValue('.names input[data-i="0"]') === '이모'); if (SHOTS) await p.screenshot({ path: `${SHOTS}/mafia-home.png` });
  await p.tap('a.hub'); await p.waitForSelector('.boxes'); ok('게임에서 보드게임방으로 돌아온다', true);
  // 옛 판에 적어 둔 이름은 그대로 이어받는다
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('carline2.who', '["삼촌","이모"]'); }); await p.tap('.box.line'); ok('옛 이름을 이어받는다', await p.inputValue('.names input[data-i="0"]') === '삼촌');
  ok('화면 오류 없음', !err.length, err[0]); await b.close(); console.log(bad ? `실패 ${bad}` : '모두 통과'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
