// 보드게임방: 한 번 열면 두 게임까지 저장되는지, 인터넷 없이 오가는지, 하던 판과 이름이 이어지는지, 넘치지 않는지. PLAYWRIGHT=<경로> node car/test/hub.cjs [그림 폴더]
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..'), SHOTS = process.argv[2], T = { html: 'text/html', js: 'text/javascript', png: 'image/png', webmanifest: 'application/manifest+json' };
let bad = 0; const ok = (t, v, x = '') => { console.log(v ? '통과' : '실패', t, x); if (!v) bad++; };
(async () => {
  const srv = http.createServer((q, r) => { let f = path.join(ROOT, q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(d); }); });
  await new Promise(r => srv.listen(0, r)); const at = `http://localhost:${srv.address().port}`;
  const b = await chromium.launch({ channel: 'chrome' }), c = await b.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true }), p = await c.newPage(), err = []; p.on('pageerror', e => err.push(e.message));
  await p.goto(at + '/'); await p.tap('a[href="car/"]'); ok('대문에서 들어온다', await p.locator('h1').innerText() === '보드게임방');
  ok('두 게임까지 저장한다', await p.waitForFunction(() => document.getElementById('off').textContent.includes('둘 다 저장 끝'), null, { timeout: 20000 }).then(() => 1, () => 0));
  for (const [w, h] of [[360, 640], [320, 568], [740, 360]]) { await p.setViewportSize({ width: w, height: h }); ok(`${w}×${h}에서 옆으로 안 넘친다`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); if (SHOTS) await p.screenshot({ path: `${SHOTS}/hub-${w}.png`, fullPage: true }); }
  await p.setViewportSize({ width: 360, height: 640 }); ok('두 상자가 스크롤 없이 보인다', await p.evaluate(() => [...document.querySelectorAll('.box')].every(e => e.getBoundingClientRect().bottom <= innerHeight)));
  srv.closeAllConnections(); await new Promise(r => srv.close(r));
  await p.reload(); await p.tap('.box.line'); await p.waitForSelector('.names input'); await p.fill('.names input[data-i="0"]', '이모'); if (SHOTS) await p.screenshot({ path: `${SHOTS}/line-home.png` });
  await p.tap('[data-a=begin]'); await p.waitForTimeout(400); ok('인터넷 없이 줄을 서시오', await p.evaluate(() => G.at === 'intro'));
  await p.goto(at + '/car/'); ok('하던 판을 알려 준다', (await p.locator('.line .go').innerText()).includes('이어서') && (await p.locator('.mafia .go').innerText()).includes('시작'));
  await p.tap('.box.mafia'); await p.waitForSelector('.names input'); ok('이름을 두 게임이 같이 쓴다', await p.inputValue('.names input[data-i="0"]') === '이모'); if (SHOTS) await p.screenshot({ path: `${SHOTS}/mafia-home.png` });
  await p.tap('a.hub'); await p.waitForSelector('.boxes'); ok('게임에서 보드게임방으로 돌아온다', true);
  // 옛 판에 적어 둔 이름은 그대로 이어받는다
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('carline2.who', '["삼촌","이모"]'); }); await p.tap('.box.line'); ok('옛 이름을 이어받는다', await p.inputValue('.names input[data-i="0"]') === '삼촌');
  ok('화면 오류 없음', !err.length, err[0]); await b.close(); console.log(bad ? `실패 ${bad}` : '모두 통과'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
