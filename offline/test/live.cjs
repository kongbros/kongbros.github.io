// 올린 뒤 실제 주소를 폰 크기로 본다: 내 폴더의 판이 올라갔는지(5분까지 기다린다), 저장되는지, 인터넷을 끊고 첫 화면의 게임이 모두 열리는지.
// 쓰기: PLAYWRIGHT=... node test/live.cjs
const { chromium, devices } = require('./lib.cjs'), fs = require('fs'), path = require('path');
const SITE = 'https://kongbros.github.io/offline/', pick = t => (t.match(/data-v="([^"]+)"/) || [])[1];
const ok = (n, v, x) => { console.log(v ? '통과' : '실패', n, x === undefined ? '' : x); if (!v) process.exitCode = 1; return v; };
(async () => {
  const want = pick(fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8'));
  if (!ok('내 폴더의 판 번호를 읽는다', want, want)) return;   // 빈 값끼리 견주면 늘 같다고 나온다
  let live = ''; const till = Date.now() + 3e5;
  while (Date.now() < till) { live = await fetch(SITE + 'index.html?x=' + Math.random()).then(r => r.text()).then(pick).catch(() => ''); if (live === want) break; await new Promise(r => setTimeout(r, 5000)); }
  if (!ok('실제 주소에 같은 판이 올라갔다', live === want, live)) return;
  const b = await chromium.launch({ channel: 'chrome' }), c = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 692 } }), p = await c.newPage(), err = []; p.on('pageerror', e => err.push(e.message));
  await p.goto(SITE); await p.waitForFunction(() => document.getElementById('ready').className === 'ok', null, { timeout: 60000 }).catch(() => {});
  ok('저장이 끝난다', await p.evaluate(v => document.getElementById('ver').dataset.v === v && document.getElementById('ready').className === 'ok', want), await p.textContent('#ready'));
  await c.setOffline(true); await p.reload(); await p.waitForTimeout(1500);
  const games = await p.evaluate(() => [...document.querySelectorAll('a.route[data-game]')].map(e => e.dataset.game).filter(g => g !== 'sandwich')), dead = [];
  for (const g of games) { await p.evaluate(() => menu()); await p.tap('a.route[data-game=' + g + ']'); await p.waitForTimeout(300); if (!await p.evaluate(() => SCREENS.some(s => !document.getElementById(s).hidden) || state === 'play')) dead.push(g); }
  ok('인터넷을 끊고 게임이 모두 열린다', games.length && !dead.length, games.length + '가지' + (dead.length ? ', 안 열림: ' + dead.join() : ''));
  await p.evaluate(() => menu()); await p.tap('a.route[data-game=sandwich]'); ok('인터넷을 끊고 샌드위치도 열린다', await p.waitForSelector('#list button', { timeout: 8000 }).then(() => 1, () => 0));
  ok('화면 오류 0', !err.length, err[0]); await b.close();
})();
