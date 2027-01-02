// 인터넷 없이 정말 되는지. "서버가 꺼진 PC 크롬"만 보면 놓치는 것이 많아, 폰에서 실제로 생기는 상황을 하나씩 만든다. 모두 "통과"여야 한다.
//   1 들어오는 주소마다   2 페이지 저장본·파일 미리보기(코드가 멈춘 화면)   3 붙어만 있고 답이 없는 인터넷   4 느린 인터넷에서 금방 닫기   5 저장 실패·추가 단추·새 판   6 다른 앱 속   7 화면을 받다가 끊김
// OLD=<옛 판 저장소 폴더>를 주면 거기서 올라오는 것도 본다. ONLY=2,4 처럼 고를 수 있고, SHOT=<폴더>를 주면 화면을 찍는다.
const { chromium, devices } = require('./lib.cjs'), http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const NEW = path.join(__dirname, '../..'), REAL = 'https://kongbros.github.io/offline/', only = (process.env.ONLY || '1,2,3,4,5,6,7').split(',');
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const { defaultBrowserType, ...PHONE } = devices['Galaxy S9+']; PHONE.viewport = { width: 360, height: 780 };
const wait = ms => new Promise(r => setTimeout(r, ms)), tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'bus-'));
const ok = (n, v, x) => { if (!v) process.exitCode = 1; console.log(v ? '통과' : '실패', n, x === undefined ? '' : x); };

(async () => {
  // net: 'ok' 정상, 'cut' 끊김, 'mute' 연결만 받고 답이 없음, 숫자는 초당 KB. part: 화면을 그만큼(%)만 주고, drop이면 끊고 아니면 멈춘다
  let root = NEW, net = 'ok', B = '', sent = {}, broken = '', part = 0, drop = false;
  const s = http.createServer(async (q, r) => {
    if (net === 'cut') return q.socket.destroy(); if (net === 'mute') return;
    let f = q.url.split('?')[0]; if (f === '/offline') { r.writeHead(301, { location: '/offline/' }); return r.end(); }
    if (f.endsWith('/')) f += 'index.html'; if (broken && f.endsWith(broken)) { r.writeHead(500); return r.end(); }
    let d; try { d = fs.readFileSync(root + f); } catch (e) { r.writeHead(404); return r.end(); }
    if (f.endsWith('.html')) d = Buffer.from(d.toString().replaceAll(REAL, B + '/offline/'));   // 저장본의 링크가 시험 서버로 오게
    sent[f] = (sent[f] || 0) + d.length; r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream', 'cache-control': 'max-age=600', 'content-length': d.length });
    if (part && f.endsWith('.html')) { r.write(d.subarray(0, d.length * part / 100 | 0)); if (drop) setTimeout(() => q.socket.destroy(), 200); return; }
    if (typeof net !== 'number') return r.end(d);
    for (let i = 0; i < d.length && !r.destroyed; i += net * 50) { r.write(d.subarray(i, i + net * 50)); await wait(50); } r.end();
  }).listen(0);
  await wait(50); B = 'http://localhost:' + s.address().port;
  const open = (dir, o) => chromium.launchPersistentContext(dir, { channel: 'chrome', ...PHONE, ...o });
  const off = async dir => { const c = await open(dir); if (net === 'cut') await c.setOffline(true); return c; };
  const shot = (p, n) => process.env.SHOT && p.screenshot({ path: path.join(process.env.SHOT, n + '.png') });
  const visit = async (dir, u, ms) => { const c = await open(dir), p = await c.newPage(); await p.goto(B + u); await p.waitForTimeout(ms || 2500); const t = u === '/' ? '' : await p.textContent('#ready'); await c.close(); return t; };
  // 게임방이 떠 있는 쪽에서 아홉 게임을 손가락으로 모두 눌러 본다. 빈 화면만 떠도 열린 것으로 세지 않게 그 안의 단추까지 본다
  const SHOW = { run: '#days button', fly: '#plango', brick: '#pages button', dance: '#lessons button', roll: '#spots button', dash: '#denrun', clue: '#cases button', puzzle: '#pics button', magic: '#windows button:not([disabled])', germ: '#labs button:not([disabled])', robot: '#booths button:not([disabled])' }, ALLOK = '아홉 게임 열림';
  const play = async p => { for (const g in SHOW) { await p.evaluate(() => menu()); await p.tap('[data-game=' + g + ']'); await p.waitForTimeout(120); if (!(await p.isVisible(SHOW[g]))) return g + ' 안 열림'; } return ALLOK; };
  const tryAll = async (n, dir, urls) => { net = 'cut'; for (const u of urls) { const c = await off(dir), p = await c.newPage(); let m = ''; try { await p.goto(B + u, { timeout: 8000 }); await p.waitForTimeout(400); m = await p.evaluate(() => typeof Games) === 'undefined' ? await p.title() : await play(p); } catch (e) { m = e.message.split('\n')[0]; } ok(n + ' ' + u, u === '/' ? m && !/ERR|Error/.test(m) : m === ALLOK, m); await c.close(); } net = 'ok'; };
  const ALL = ['/offline/', '/offline', '/offline/index.html', '/offline/#puzzle', '/offline/?go=run', '/'];

  if (only.includes('1')) {
    let d = tmp(); ok('저장 안내', (await visit(d, '/offline/')).startsWith('저장 끝')); await tryAll('게임방에 한 번 들른 뒤', d, ALL);
    d = tmp(); await visit(d, '/'); await tryAll('대문만 들른 뒤', d, ALL);
    if (process.env.OLD) {
      d = tmp(); root = process.env.OLD; await visit(d, '/offline/'); root = NEW; await visit(d, '/offline/', 4000); await tryAll('옛 판에서 올라온 뒤', d, ALL);
      net = 'cut'; const c = await off(d), p = await c.newPage(); await p.goto(B + '/offline/'); ok('옛 판이 새 판으로 바뀜', await p.locator('#live').count() === 1); await c.close(); net = 'ok';
    }
    d = tmp(); await visit(d, '/offline/'); { const c = await open(d), p = await c.newPage(); await p.goto(B + '/offline/'); await p.waitForTimeout(500); await p.evaluate(async () => { for (const k of await caches.keys()) await caches.delete(k); }); await c.close(); }
    await visit(d, '/offline/'); await tryAll('저장이 비었다가 다시 채운 뒤', d, ['/offline/']);
    const c = await open(tmp()), p = await c.newPage(); for (const g in SHOW) { await p.goto(B + '/offline/?go=' + g); await p.waitForTimeout(300); ok('?go=' + g + '로 바로 열기', await p.isVisible(SHOW[g]) && !p.url().includes('?'), p.url().slice(B.length)); } await c.close();
  }

  if (only.includes('2')) {
    // 크롬의 "페이지 다운로드", 삼성 인터넷의 "저장한 페이지"는 코드가 안 도는 사본(MHTML)이다
    const d = tmp(), copy = async (n, act) => { const c = await open(d), p = await c.newPage(); await p.goto(B + '/offline/'); await p.waitForTimeout(2000); if (act) await act(p); const { data } = await (await c.newCDPSession(p)).send('Page.captureSnapshot', { format: 'mhtml' }); const f = path.join(tmp(), n + '.mhtml'); fs.writeFileSync(f, data); await c.close(); return 'file://' + f; };
    const files = { '첫 화면 저장본': await copy('menu'), '게임 중 저장본': await copy('play', async p => { await p.tap('[data-game=fly]'); await p.waitForTimeout(500); }) };
    net = 'cut';
    for (const n in files) for (const g of n === '게임 중 저장본' ? [null] : [null, ...Object.keys(SHOW)]) {
      const c = await off(d), p = await c.newPage(); await p.goto(files[n]); await p.waitForTimeout(1900);
      if (!g) { ok(n + ': 멈춘 화면이라고 알림', await p.isVisible('#dead') && !(await p.locator('#ready').isVisible().catch(() => false))); await shot(p, n[0] === '첫' ? 'copy-menu' : 'copy-play'); }
      const next = c.waitForEvent('page', { timeout: 4000 }).catch(() => null), l = p.locator(g ? '[data-game=' + g + ']' : '#dead'); await l.scrollIntoViewIfNeeded(); const b = await l.boundingBox();
      await p.touchscreen.tap(b.x + b.width / 2, b.y + 20); const q = await next || p; await wait(900);
      ok(n + ': ' + (g || '띠') + ' 누르면 인터넷 없이 진짜 게임방', g ? await q.isVisible(SHOW[g]) : q.url().startsWith(B) && await play(q) === ALLOK, q.url().slice(0, 60)); await c.close();
    }
    net = 'ok';
    const b = await chromium.launch({ channel: 'chrome' }), p = await (await b.newContext({ ...PHONE, javaScriptEnabled: false })).newPage(); await p.goto(B + '/offline/'); await p.waitForTimeout(1900);
    ok('파일 미리보기(코드 꺼짐): 알림과 링크', await p.isVisible('#dead') && (await p.getAttribute('[data-game=run]', 'href')).endsWith('/offline/?go=run')); await b.close();
  }

  if (only.includes('3')) {
    const d = tmp(); await visit(d, '/offline/'); net = 'mute';
    for (const u of ['/offline/', '/offline', '/']) { const c = await open(d), p = await c.newPage(), t = Date.now(); let m; try { await p.goto(B + u, { timeout: 5000, waitUntil: 'commit' }); await p.waitForSelector('h1', { timeout: 5000 }); m = Date.now() - t + 'ms'; if (u !== '/') { await p.waitForTimeout(300); m += ', ' + await play(p); } } catch (e) { m = '안 열림'; } ok('붙어만 있는 인터넷 ' + u, u === '/' ? m !== '안 열림' : m.endsWith(ALLOK), m); await c.close(); }
    net = 'ok'; s.closeAllConnections();
  }

  if (only.includes('4')) for (const stay of [500, 1500]) {
    const d = tmp(); net = 100; sent = {}; const c = await open(d), p = await c.newPage(); await p.goto(B + '/offline/', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(stay);
    const say = await p.textContent('#ready'), top = await p.isVisible('#ready') && (await p.locator('#ready').boundingBox()).y < 300; await c.close();
    const got = sent['/offline/index.html'] / fs.statSync(NEW + '/offline/index.html').size; net = 'cut'; const e = await off(d), q = await e.newPage(); let m; try { await q.goto(B + '/offline/', { timeout: 6000 }); m = await play(q); } catch (x) { m = '안 열림'; } await e.close(); net = 'ok';
    ok('초당 100KB에서 첫 화면이 뜨고 ' + stay / 1000 + '초 만에 닫아도 저장', m === ALLOK, m + ', 닫을 때 안내 "' + say + '"'); ok('저장 상태가 스크롤 없이 보임', top); ok('게임방을 한 번만 내려받음', got < 1.1, got.toFixed(2) + '배');
  }

  if (only.includes('5')) {
    const d = tmp(), err = []; broken = 'sw.js'; let c = await open(d), p = await c.newPage(); p.on('pageerror', e => err.push(e.message)); await p.goto(B + '/offline/'); await p.waitForTimeout(1200);
    ok('저장 실패를 알림', await p.getAttribute('#ready', 'class') === 'bad', await p.textContent('#ready')); await shot(p, 'bad');
    broken = ''; await p.tap('#ready'); await p.waitForTimeout(1800); ok('눌러서 다시 저장', await p.getAttribute('#ready', 'class') === 'ok', await p.textContent('#check')); await shot(p, 'ok');
    // 홈 화면에 추가 단추는 브라우저가 권할 수 있다고 알려 줄 때만 나온다
    await p.evaluate(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = () => { window.asked = true; }; dispatchEvent(e); }); ok('추가 단추가 나옴', await p.isVisible('#add') && await p.textContent('#add') === '홈 화면에 추가'); await shot(p, 'add');
    await p.tap('#add'); ok('추가 단추가 설치 창을 부름', await p.evaluate(() => window.asked === true) && !(await p.isVisible('#add')));
    ok('평소엔 띠가 안 보이고 손가락도 안 막음', !(await p.isVisible('#dead')) && await p.evaluate(() => { const r = document.getElementById('dead').getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return r.width > 100 && (!e || e.id !== 'dead'); })); ok('화면 오류 없음', !err.length, err.join());
    await p.evaluate(() => { const t = document.createElement('script'); t.textContent = '\nsetTimeout(() => { throw new Error("시험"); })'; document.body.append(t); }); await p.waitForTimeout(200); ok('탈이 나면 알림', await p.isVisible('#dead') && (await p.textContent('#dead')).includes('시험')); await c.close();
    // 새 판이 올라왔을 때: 달력을 보는 중이면 가만히 두고 첫 화면으로 돌아올 때 바꾼다
    const two = path.join(tmp(), 'site'), was = fs.readFileSync(path.join(NEW, 'offline/sw.js'), 'utf8').match(/V = '(\w+)'/)[1]; fs.cpSync(NEW, two, { recursive: true, filter: f => path.basename(f) !== '.git' });
    for (const f of ['index.html', 'sw.js']) { const x = path.join(two, 'offline', f); fs.writeFileSync(x, fs.readFileSync(x, 'utf8').replaceAll(was, 'nextver001')); }
    c = await open(d); p = await c.newPage(); await p.goto(B + '/offline/'); await p.waitForTimeout(600); await p.tap('[data-game=run]'); root = two; await p.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update())); await p.waitForTimeout(1500);
    const v = () => p.getAttribute('#ver', 'data-v'), stay = await p.isVisible('#map') && await v() === was; await p.tap('#back'); await p.waitForTimeout(900); ok('새 판은 첫 화면에서만 갈아 끼움', stay && await v() === 'nextver001', was + ' → ' + await v()); await c.close(); root = NEW;
  }

  if (only.includes('6')) for (const [n, ua, has] of [['카톡 안드로이드', 'Mozilla/5.0 (Linux; Android 16; SM-S931N; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/150.0.0.0 Mobile Safari/537.36;KAKAOTALK 2610000', '크롬으로 열기'], ['카톡 아이폰', 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 KAKAOTALK 26.1.0', '사파리로 열기']]) {
    const c = await open(tmp(), { userAgent: ua }), p = await c.newPage(); await p.goto(B + '/offline/'); await p.waitForTimeout(600); await shot(p, 'inapp');
    ok(n + ' 속: 저장이 안 된다고 알리고 나가는 단추', await p.textContent('#add') === has && await p.getAttribute('#ready', 'class') === 'bad' && await play(p) === ALLOK, await p.textContent('#more')); await c.close();
  }

  // 첫 화면은 절반만 받아도 보인다. 그때 게임이 반쪽으로 열리지 않고, 다 못 받았다고 알리고, 인터넷이 돌아오면 제대로 열려야 한다
  if (only.includes('7')) for (const [at, cut] of [[52, true], [60, true], [80, true], [95, true], [60, false]]) {
    const n = at + '%까지 받고 ' + (cut ? '끊김' : '멈춤'), c = await open(tmp()), p = await c.newPage(); part = at; drop = cut; p.goto(B + '/offline/', { waitUntil: 'commit' }).catch(() => {}); await p.waitForTimeout(1500);
    ok(n + ': 먼저 받는 중이라고 알림', await p.isVisible('#ready') && (await p.textContent('#ready')).startsWith('게임을 받는 중')); await p.waitForTimeout(3800);
    ok(n + ': 다 못 받았다고 알림', await p.isVisible('#ready') && (await p.textContent('#ready')).startsWith('게임을 다 받지 못했'), await p.textContent('#ready')); await shot(p, 'half');
    part = 0; await p.tap(at === 80 ? '#ready' : '[data-game=run]'); await p.waitForTimeout(1500); ok(n + ': 인터넷이 돌아온 뒤 ' + (at === 80 ? '전광판을' : '게임을') + ' 누르면 제대로 열림', at === 80 ? await p.getAttribute('#ready', 'class') === 'ok' : await p.isVisible(SHOW.run)); await c.close();
  }
  if (only.includes('7')) {   // 느려도 들어오는 중이면 끊겼다고 하지 않는다
    net = 30; const c = await open(tmp()), p = await c.newPage(), said = []; p.goto(B + '/offline/', { waitUntil: 'commit' }).catch(() => {}); const most = Math.ceil(fs.statSync(path.join(__dirname, '../index.html')).size / 30e3 * 4) + 60;   // 판이 커지면 그만큼 더 기다린다
    for (let i = 0; i < most && said[said.length - 1] !== 'ok'; i++) { await wait(250); const s = await p.evaluate(() => { const e = document.getElementById('ready'); return e ? e.className : ''; }).catch(() => ''); if (s && s !== said[said.length - 1]) said.push(s); }
    ok('초당 30KB로 느리게 받기: 받는 중 → 저장 끝', said.join() === 'wait,ok', said.join(' → ')); net = 'ok'; await c.close();
  }
  s.closeAllConnections(); s.close();
})().catch(e => { console.error(e); process.exit(1); });
