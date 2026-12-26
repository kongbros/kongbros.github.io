// 인터넷 없이 열리는지: 처음 저장, 옛 판에서 올라온 뒤, 저장이 비었을 때, 주소를 다르게 쳤을 때. OLD=<옛 판 저장소 폴더>를 주면 거기서 올라오는 것도 본다.
const { chromium } = require('./lib.cjs'), http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
(async () => {
  const NEW = path.join(__dirname, '../..'); let root = NEW, up = true; const ok = (n, v, x) => { if (!v) process.exitCode = 1; console.log(v ? '통과' : '실패', n, x || ''); };
  const s = http.createServer((q, r) => { if (!up) return q.socket.destroy(); let f = q.url.split('?')[0]; if (f === '/offline') { r.writeHead(301, { location: '/offline/' }); return r.end(); } if (f.endsWith('/')) f += 'index.html'; try { const d = fs.readFileSync(root + f); r.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png' }[path.extname(f)] || 'application/json' }); r.end(d); } catch (e) { r.writeHead(404); r.end(); } }).listen(0);
  const B = 'http://localhost:' + s.address().port, GAMES = { run: 0, fly: undefined, brick: 0, clue: 0 };
  const open = dir => chromium.launchPersistentContext(dir, { channel: 'chrome' });
  const cut = async (n, dir, urls) => { up = false; for (const u of urls) { const c = await open(dir); await c.setOffline(true); const p = await c.newPage(); let m = ''; try { await p.goto(B + u, { timeout: 8000 }); await p.waitForTimeout(400); m = await p.evaluate(G => { if (typeof Games === 'undefined') return document.title; for (const k in G) { start(k, G[k]); if (state !== 'play') return k + ' 안 됨'; } menu(); album(); return '게임방'; }, GAMES); } catch (e) { m = e.message.split('\n')[0]; } ok(n + ' ' + u, u === '/' ? m && !/ERR|Error/.test(m) : m === '게임방', m); await c.close(); } up = true; };
  const visit = async (dir, u, ms) => { const c = await open(dir), p = await c.newPage(); await p.goto(B + u); await p.waitForTimeout(ms || 2500); const t = u === '/' ? '' : await p.textContent('#ready'); await c.close(); return t; };
  const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'bus-')), ALL = ['/offline/', '/offline', '/offline/index.html', '/offline/#puzzle', '/'];
  let d = tmp(); ok('저장 안내', (await visit(d, '/offline/')).startsWith('저장 끝')); await cut('게임방에 한 번 들른 뒤', d, ALL);
  d = tmp(); await visit(d, '/'); await cut('대문만 들른 뒤', d, ALL);
  if (process.env.OLD) { d = tmp(); root = process.env.OLD; await visit(d, '/offline/'); root = NEW; await visit(d, '/offline/', 4000); await cut('옛 판에서 올라온 뒤', d, ALL); }
  d = tmp(); await visit(d, '/offline/'); { const c = await open(d), p = await c.newPage(); await p.goto(B + '/offline/'); await p.waitForTimeout(500); await p.evaluate(async () => { for (const k of await caches.keys()) await caches.delete(k); }); await c.close(); } await visit(d, '/offline/'); await cut('저장이 비었다가 다시 채운 뒤', d, ['/offline/']);
  s.close();
})().catch(e => { console.error(e); process.exit(1); });
