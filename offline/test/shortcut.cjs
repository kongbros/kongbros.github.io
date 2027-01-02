// 홈 화면 아이콘을 길게 누르면 나오는 게임별 바로가기. 모두 "통과"여야 한다. OLD=<옛 판 저장소 폴더>를 주면 이미 저장한 폰에도 전해지는지 본다.
const { chromium, devices } = require('./lib.cjs'), http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const NEW = path.join(__dirname, '../..'), TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const SHOW = { run: '#days button', fly: '#plango', brick: '#pages button', dance: '#lessons button', roll: '#spots button', dash: '#denrun', clue: '#cases button', puzzle: '#pics button', magic: '#windows button:not([disabled])', germ: '#labs button:not([disabled])', robot: '#booths button:not([disabled])' };
const ok = (n, v, x) => { if (!v) process.exitCode = 1; console.log(v ? '통과' : '실패', n, x === undefined ? '' : x); }, tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'bus-'));
(async () => {
  let root = NEW, up = true, swap = x => x;
  const s = http.createServer((q, r) => { if (!up) return q.socket.destroy(); let f = q.url.split('?')[0]; if (f.endsWith('/')) f += 'index.html'; try { let d = fs.readFileSync(root + f); if (f.endsWith('.webmanifest')) d = swap(d.toString()); r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'text/plain', 'cache-control': 'max-age=600' }); r.end(d); } catch (e) { r.writeHead(404); r.end(); } }).listen(0);
  await new Promise(r => setTimeout(r, 50)); const U = 'http://localhost:' + s.address().port + '/offline/', { defaultBrowserType, ...PHONE } = devices['Galaxy S9+'];
  const open = async dir => { const c = await chromium.launchPersistentContext(dir, { channel: 'chrome', ...PHONE, viewport: { width: 360, height: 780 } }); if (!up) await c.setOffline(true); return [c, await c.newPage()]; };
  const app = async (c, p) => { const x = await (await c.newCDPSession(p)).send('Page.getAppManifest'); return { ...JSON.parse(x.data || '{}'), bad: x.errors.length }; };
  const visit = async (dir, ms) => { const [c, p] = await open(dir); await p.goto(U); await p.waitForSelector('#ready.ok'); await p.waitForTimeout(ms || 1200); const m = await app(c, p), names = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-game]')].map(a => [a.dataset.game, a.querySelector('b').textContent]))); await c.close(); return { m, names }; };

  const d = tmp(), { m, names } = await visit(d); ok('크롬이 앱 정보를 탈 없이 읽음', !m.bad && m.shortcuts.length > 0, m.shortcuts.map(x => x.name).join(', '));
  for (const x of m.shortcuts) {
    const g = new URL(x.url, U).searchParams.get('go'), png = fs.readFileSync(path.join(NEW, 'offline', x.icons[0].src));
    ok(x.name + ': 첫 화면과 같은 이름, 192px 그림', names[g] === x.name && png.readUInt32BE(16) === 192 && png.readUInt32BE(20) === 192);
    up = false; const [c, p] = await open(d); await p.goto(new URL(x.url, U).href); await p.waitForTimeout(500); const on = await p.isVisible(SHOW[g]);
    for (let i = 0; i < 3 && !(await p.isVisible('#menu')); i++) { await p.evaluate(() => history.back()); await p.waitForTimeout(300); }
    ok(x.name + ': 인터넷 없이 바로 열리고, 뒤로 가면 첫 화면', on && await p.isVisible('#menu')); await c.close(); up = true;
  }
  swap = t => t.replace('"name": "버스 게임방"', '"name": "바뀐 이름"'); ok('앱 정보만 고쳐도 이미 저장한 폰에 전해짐', (await visit(d)).m.name === '바뀐 이름');
  up = false; ok('인터넷이 없으면 저장된 앱 정보를 줌', (await visit(d)).m.shortcuts.length === m.shortcuts.length); up = true; swap = x => x;
  if (process.env.OLD) { const o = tmp(); root = process.env.OLD; const was = (await visit(o)).m.shortcuts; root = NEW; const now = (await visit(o, 5000)).m.shortcuts || [];   // 옛 판이 바뀌는 데 3초쯤 걸린다
    ok('옛 판을 저장한 폰이 와이파이에서 열면 바로가기가 생김', now.length === m.shortcuts.length, (was ? was.length : 0) + '개 → ' + now.length + '개'); }
  s.close(); process.exit();
})().catch(e => { console.error(e); process.exit(1); });
