// 올린 뒤 실제 주소를 본다: 내 폴더의 판과 같은지(5분까지 기다린다), 저장되는지, 인터넷을 끊고도 시작되는지. PLAYWRIGHT=<경로> node car/test/live.cjs [car|line|mafia|half|feet|stroke|kind]  (인자가 없으면 car와 아래 READY의 게임)
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), fs = require('fs'), path = require('path');
const READY = ['dragon', 'same', 'guess', 'claw', 'bonk', 'pudding', 'half', 'feet', 'stroke', 'kind', 'line', 'mafia'];   // 올라간 게임. hub/page.html의 READY와 같게 둔다
const ver = t => (t.match(/data-v="([^"]+)"/) || [])[1], ok = (t, v, x = '') => { console.log(v ? '통과' : '실패', t, x); if (!v) process.exitCode = 1; return v; };
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  for (const g of process.argv[2] ? [process.argv[2]] : ['car', ...READY]) {
    const url = `https://kongbros.github.io/${g}/`, want = ver(fs.readFileSync(path.join(__dirname, '../..', g, 'index.html'), 'utf8')); let live = '';
    if (!ok(g + ': 내 폴더의 판 번호', want, want)) continue;
    for (const till = Date.now() + 3e5; Date.now() < till && live !== want; await new Promise(r => setTimeout(r, 4000))) live = await fetch(url + '?x=' + Math.random()).then(r => r.text()).then(ver).catch(() => '');
    if (!ok(g + ': 같은 판이 올라갔다', live === want, live)) continue;
    const c = await b.newContext({ viewport: { width: 360, height: 660 }, hasTouch: true, isMobile: true }), p = await c.newPage(), err = []; p.on('pageerror', e => err.push(e.message));
    await p.goto(url); ok(g + ': 저장이 끝난다', await p.waitForFunction(() => document.getElementById('off').textContent.includes('저장 끝'), null, { timeout: 30000 }).then(() => 1, () => 0)); await p.waitForTimeout(1500);
    await c.setOffline(true); await p.reload(); if (g === 'car') await p.tap('.box.mafia'); await p.tap('[data-a=begin]'); await p.waitForTimeout(500);
    ok(g + ': 인터넷을 끊고 시작된다', await p.evaluate(() => G && !!G.at)); ok(g + ': 화면 오류 없음', !err.length, err[0]); await c.close();
  }
  await b.close();
})();
