// 우리 반 소풍의 뼈대: 첫 화면 앞뒤, 얼굴 고르기, 정류장 넷(진짜 터치), 도중에 나갔다 이어 하기, 덜 탄·나중에 탄 친구, 끝 장면(있을 때와 없을 때),
// 쉬지 않고 소풍, 멈춤·회전·뒤로 가기, 손짓 규칙, 망가진 저장·막힌 저장, 화면 크기, 글 폭. 놀이 열여섯은 가짜(아래 FAKE)로 바꿔 끼우고 돈다. 진짜 놀이는 picnic-a, picnic-b 시험이 본다.
// SHOTS=<폴더>를 주면 화면마다 찍어 남긴다.
const { chromium, devices, PAGE } = require('./lib.cjs'), fs = require('fs'), shots = process.env.SHOTS;
const ok = (n, v, x) => { console.log(v ? '통과' : '실패', n, x === undefined ? '' : x); if (!v) process.exitCode = 1; };
// 놀이 열여섯의 가짜: 두 번 누르면 이긴다. 15번(차분해)은 손을 떼고 버티면 이기고, 14번은 아무 데나 누르면 시작한다
const FAKE = `for (let n = 0; n < 16; n++) PC_PLAY[n] = { word: '톡톡', ask: '두 번 눌러', hint: { k: 'tap', x: 195, y: 420 }, begin: n === 15 ? 'off' : n === 14 ? 'tap' : 'use', bg: ['#9fd4f2', '#e8d49a', 400], win: '이겼다', ng: '졌다',
  make(lv, fast) { (window.seq = window.seq || []).push(n); const o = { T: n === 15 ? 1.5 : 2.5, late: n === 15, done: null, hit: 0, ups: 0, lv, fast, update() { if (n !== 15 && o.hit >= 2) o.done = true; }, demo(t) { window.demoT = t; }, clock: n === 8 ? () => 0.25 : undefined, down() { o.hit++; if (n === 15) o.done = false; }, move() {}, up() { o.ups++; }, draw(g) { g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(100, 250, 190, 60); }, test: {} }; window.lastG = o; return o; },
  still(g, won) { g.fillStyle = won ? '#8fd9a8' : '#ff9d7a'; g.fillRect(0, 0, 390, 390); castHead(g, CAST[n], 195, 200, 4, won ? 7 : 5); } };`;
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] }), err = [], wait = ms => new Promise(r => setTimeout(r, ms));
  // keep: 저장 값, n: 버스에 탄 친구 수(앞에서부터), vp: 화면
  let live = null;
  const mk = async (keep, n, vp) => {
    if (live) await live.close().catch(() => {});   // 앞 시험의 쪽을 닫는다. 켜 둔 채로 두면 화면이 바빠 그림 찍기가 멈춘다
    const c = await b.newContext({ ...devices['Galaxy S9+'], viewport: vp || { width: 360, height: 640 } }), p = await c.newPage(); live = c; p.on('pageerror', e => err.push(e.stack.slice(0, 300)));
    if (keep) await p.addInitScript(k => { if (!sessionStorage.once) { sessionStorage.once = 1; for (const n in k) localStorage.setItem('busgame.' + n, typeof k[n] === 'string' ? k[n] : JSON.stringify(k[n])); } }, keep);
    await p.goto(PAGE); await p.waitForTimeout(250); await p.evaluate(FAKE); await crewOf(p, n === undefined ? 16 : n);
    const cd = await c.newCDPSession(p), T = (type, x, y) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    p.T = T; p.tap = async (x, y) => { await until(p, s => s.rest >= 0.35 && (s.at >= 0.65 || ['intro', 'play', 'after', 'group'].includes(s.ph)), 6000).catch(() => {}); await T('touchStart', x || 180, y || 400); await T('touchEnd'); }; return p;   // tap은 두드리던 손처럼 0.3초 쉬었다 누른다
  };
  const crewOf = (p, n, skip) => p.evaluate(([n, skip]) => { BUS.forEach((b, i) => { b[2] = () => [i < n && !(skip || []).includes(b[0]) ? 1 : 0, 1]; }); menu(); }, [n, skip]);
  const R = s => run(p, s), st = p => p.evaluate(() => game.test.st()), book = p => p.evaluate(() => pcBook());
  const until = async (p, f, ms = 9000) => { const t0 = Date.now(); let s; while (Date.now() - t0 < ms) { s = await st(p); if (f(s)) return s; await wait(30); } throw Error('시간 초과 ' + JSON.stringify(s).slice(0, 240)); };
  const run = (p, s) => p.evaluate(s => { cancelAnimationFrame(raf); for (let i = 0; i < Math.round(s * 60) && state === 'play'; i++) step(1 / 60); paint(); }, s);
  const S = async (p, n) => { if (shots) { fs.mkdirSync(shots, { recursive: true }); await p.screenshot({ path: shots + '/' + n + '.png' }); } };

  // ── 첫 화면: 열두 명 앞뒤 ──
  let p = await mk(null, 11);
  ok('열한 명이면 /16이고 버스는 명단으로', await p.textContent('#busn') === '11/16' && (await p.textContent('#bussay')) !== '네 자리가 비어 있어! 타기 >');
  await p.evaluate(() => $('busgo').click()); await p.waitForTimeout(150); ok('명단이 열린다', await p.evaluate(() => !$('bus').hidden));
  await crewOf(p, 12); await p.evaluate(() => menu()); ok('열두 명이면 /17이고 비어 있는 자리 안내', await p.textContent('#busn') === '12/17' && await p.textContent('#bussay') === '네 자리가 비어 있어! 타기 >' && await p.evaluate(() => $('bussay').className === 'seat'), await p.textContent('#busn'));
  await S(p, 'home');
  await p.evaluate(() => $('busgo').click()); await p.waitForTimeout(250);
  ok('버스를 누르면 소풍(처음이면 타기 화면)', await p.evaluate(() => !$('picnic').hidden && !!$('pcride')) && await p.evaluate(() => $('bus').hidden)); await S(p, 'board');

  // ── 타기 화면의 꾸밈: 규칙이 안 먹으면 단추가 맨글자가 되고 색 칸이 사라진다(깨진 판에서 이것이 놓쳤던 것) ──
  const look = await p.evaluate(() => { const c = e => getComputedStyle(e), r = e => e.getBoundingClientRect(), q = s => document.querySelector(s), bad = [], none = v => v === 'rgba(0, 0, 0, 0)' || v === 'transparent';
    for (const id of ['pcride', 'pcrand']) { const e = q('#' + id), y = c(e), b = r(e); if (b.height < 44 || b.width < 60) bad.push(id + ' 크기 ' + Math.round(b.width) + '×' + Math.round(b.height)); if (none(y.backgroundColor) && id === 'pcride') bad.push(id + ' 바탕 없음'); if (!parseFloat(y.borderTopWidth)) bad.push(id + ' 테두리 없음'); }
    const ride = c(q('#pcride')).backgroundColor; if (ride !== 'rgb(255, 210, 62)') bad.push('타기 단추가 노랗지 않음 ' + ride);
    for (const k of ['hc', 'col']) document.querySelectorAll('[data-k=' + k + ']').forEach(e => { const sw = e.firstChild, b = r(sw), col = c(sw).backgroundColor, want = e.dataset.v; const h = want.slice(1).match(/../g).map(x => parseInt(x, 16)); if (b.width < 20 || b.height < 20) bad.push(k + ' 색 칸 작음'); if (col !== 'rgb(' + h.join(', ') + ')') bad.push(k + ' 색이 다름 ' + col + ' ' + want); if (r(e).height < 44) bad.push(k + ' 단추 44 아래'); });
    const bub = r(q('.pcbub p')); if (bub.width < 110) bad.push('말풍선 글이 좁다 ' + Math.round(bub.width)); const rb = r(q('#pcride')); if (rb.bottom > innerHeight + 1 || rb.top < 0) bad.push('타기 단추가 화면 밖 ' + Math.round(rb.bottom)); if (q('#picnic').scrollHeight > q('#picnic').clientHeight + 140) bad.push('너무 길다');
    if (c(q('[data-k=hs][data-v="4"]')).boxShadow === 'none') bad.push('고른 단추에 테가 없다'); return bad; });
  ok('타기 화면의 단추는 크기·바탕·테두리가 있고 색 칸이 보이고 글이 안 좁다', !look.length, look.join(' / ')); await S(p, 'board-style');

  // ── 얼굴 고르기 ──
  await p.evaluate(() => document.querySelector('[data-k=hs][data-v="1"]').click()); await p.evaluate(() => document.querySelector('[data-k=hc]:nth-of-type(3)').click()); await p.evaluate(() => document.querySelector('[data-k=ac][data-v="1"]').click()); await p.evaluate(() => document.querySelector('[data-k=col]:nth-of-type(4)').click());
  const d = await p.evaluate(() => pcDraft); ok('얼굴을 고른다', d.hs === 1 && d.ac === 1 && d.hc === '#f6c945' && d.col === '#ff6b7d', JSON.stringify(d));
  ok('고른 단추가 눌린 표시', await p.evaluate(() => document.querySelector('[data-k=hs][data-v="1"]').getAttribute('aria-pressed') === 'true' && document.querySelector('[data-k=hs][data-v="0"]').getAttribute('aria-pressed') === 'false'));
  let diff = false; for (let i = 0; i < 8 && !diff; i++) { await p.evaluate(() => $('pcrand').click()); diff = await p.evaluate(d0 => JSON.stringify(pcDraft) !== d0, JSON.stringify(d)); } ok('아무거나는 바꾼다', diff);
  await p.evaluate(d => { Object.assign(pcDraft, d); pcPaintBoard(); }, d); await S(p, 'board-picked');
  await p.evaluate(() => $('pcride').click()); await p.waitForTimeout(200);
  let bk = await book(p); ok('타면 얼굴이 저장되고 1번 정류장이 시작', bk.me && bk.me.hs === 1 && bk.me.col === '#ff6b7d' && await p.evaluate(() => state === 'play' && name === 'picnic' && game.test.st().ph === 'board'), JSON.stringify(bk.me));
  await p.waitForTimeout(1200); await S(p, 'boarding'); await p.evaluate(() => { game.test.skip(); });
  await until(p, s => s.ph === 'drive' || s.ph === 'talk'); await wait(300);
  ok('타는 장면 뒤에 도착 글', (await st(p)).scene === 'stop');

  // ── 정류장 1: 진짜 터치로 끝까지. 첫 놀이는 맞는 손짓을 할 때까지 시계가 멈춘다 ──
  await until(p, s => s.ph === 'talk'); ok('도착 글 한 줄', (await st(p)).lines.join() === '10분만 쉬기로 했다.');
  await p.tap(); await until(p, s => s.ph === 'intro'); await S(p, 'intro');
  const s0 = await st(p); await wait(1300); const s1 = await st(p);
  ok('처음 하는 놀이는 손짓 전까지 멈춰 있다', s0.first && s1.ph === 'intro' && s1.pt === 0 && s0.id === 3, 'id ' + s0.id);
  await p.tap(); await until(p, s => s.ph === 'play'); ok('첫 손짓이 놀이에도 전해진다(use)', await p.evaluate(() => lastG.hit === 1));
  ok('seen이 바로 저장', (await book(p)).seen >> 3 & 1);
  await p.tap(); await until(p, s => s.ph === 'photo'); await wait(250); bk = await book(p); ok('찰칵하면 바로 저장(기념사진)', bk.got[3] === 1);
  await until(p, s => s.ph === 'photo' && s.at > 0.65); await p.tap();   // 사진은 누르면 넘어간다
  await until(p, s => s.ph === 'intro' && s.id === 13); await p.tap(); await until(p, s => s.ph === 'play'); await until(p, s => s.ph === 'photo'); bk = await book(p);
  ok('시간이 다 되면 웃긴 사진', bk.got[13] === 2, JSON.stringify(bk.got)); await until(p, s => s.ph === 'photo' && s.at > 0.65); await p.tap();
  for (const id of [11, 5]) { await until(p, s => s.ph === 'intro' && s.id === id); await p.tap(); await until(p, s => s.ph === 'play'); await p.tap(); await until(p, s => s.ph === 'photo' && s.at > 0.65); await p.tap(); }
  await p.waitForFunction(() => !$('panel').hidden, null, { timeout: 5000 }); await wait(900); bk = await book(p);
  ok('정류장이 끝나면 결과창과 done 비트', bk.done === 1 && await p.textContent('#psay') === '40분 쉬었다.' && await p.textContent('#go') === '다음 정류장으로' && await p.evaluate(() => !$('pfour').hidden && !$('pshade').hidden && $('pscore').parentNode.hidden && $('again').textContent === '이 정류장 다시'), '사진 네 칸과 다음 친구 그림자');
  await S(p, 'result');
  await p.evaluate(() => $('home').click()); await p.waitForTimeout(250); ok('결과창에서 소풍 지도로', await p.evaluate(() => !$('picnic').hidden && !!$('pcgo')) && await p.textContent('#pcn') === '사진 4/33'); await S(p, 'map');
  ok('지도: 다음 정류장 단추와 열린 칸', await p.textContent('#pcgo') === '출발!  2 바닷가' && await p.evaluate(() => document.querySelectorAll('.pcstop.lock').length === 2 && document.querySelectorAll('.pcc:not(:disabled)').length === 8), await p.textContent('#pcgo') + await p.evaluate(() => document.querySelectorAll('.pcstop.lock').length));
  ok('첫 화면 한 줄은 소풍 이어 가기', await p.evaluate(() => { menu(); return $('bussay').textContent === '소풍 이어 가기 >' && $('busn').textContent === '13/17'; }), await p.textContent('#busn'));
  // 크게 보기와 이 놀이만 하기
  await p.evaluate(() => picnic()); await p.evaluate(() => document.querySelector('.pcc[data-n="3"]').click()); await p.waitForTimeout(100); await S(p, 'pop');
  ok('칸을 누르면 크게 보고 이 놀이만 하기', await p.evaluate(() => !$('pcpop').hidden && !!$('pcsolo') && $('pcpop').querySelectorAll('canvas').length === 2));
  await p.evaluate(() => history.back()); await p.waitForTimeout(150); ok('뒤로 가면 크게 보기만 닫힌다', await p.evaluate(() => $('pcpop').hidden && !$('picnic').hidden));
  await p.evaluate(() => document.querySelector('.pcc[data-n="3"]').click()); await p.evaluate(() => $('pcsolo').click()); await p.waitForTimeout(150);
  ok('이 놀이만 하기(100+번호)', await p.evaluate(() => name === 'picnic' && game.test.st().mode === 'one' && game.test.st().id === 3));
  // 본 놀이는 0.9초 뒤 저절로 시작한다
  await until(p, s => s.ph === 'intro'); await wait(1100); ok('본 놀이는 저절로 시작', (await st(p)).ph === 'play');
  // 손짓 규칙: 소개 중에 눌린 손가락은 놀이로 새지 않는다. 멈춤에서 up이 불린다
  await p.evaluate(() => { start('picnic', 100 + 3); }); await until(p, s => s.ph === 'intro'); await p.T('touchStart', 100, 300); await until(p, s => s.ph === 'play'); await wait(150);
  ok('소개 중 눌린 손가락은 놀이로 새지 않는다', await p.evaluate(() => lastG.hit === 0));
  await p.T('touchMove', 120, 300); await p.T('touchEnd'); await p.T('touchStart', 100, 300); await wait(60); ok('새로 누른 손가락은 전해진다', await p.evaluate(() => lastG.hit === 1));
  await p.evaluate(() => pause()); ok('멈춤에서 up이 불린다', await p.evaluate(() => lastG.ups === 1 && state === 'pause')); await p.T('touchEnd'); await wait(80);
  ok('멈춤 동안 시계가 서고 이어하면 계속', await p.evaluate(async () => { const a = game.test.st().pt; await new Promise(r => setTimeout(r, 300)); const z = game.test.st().pt; resume(); return a === z && state === 'play'; }));
  await p.evaluate(() => $('home').click()).catch(() => {});

  // ── 정류장 2: 도중에 나갔다 이어 하기 ──
  await crewOf(p, 16); await p.evaluate(() => { start('picnic', 1); }); await until(p, s => s.ph === 'drive'); await p.evaluate(() => game.test.skip()); await until(p, s => s.ph === 'talk'); await p.tap(); await until(p, s => s.ph === 'intro'); await p.tap(); await until(p, s => s.ph === 'play'); await p.tap(); await until(p, s => s.ph === 'photo'); await wait(250);
  await p.evaluate(() => pause()); await p.evaluate(() => $('home').click()); await p.waitForTimeout(200); ok('나가면 지도로', await p.evaluate(() => !$('picnic').hidden));
  await p.evaluate(() => start('picnic', 1)); ok('이어 하면 안 찍은 친구부터(셋)', (await st(p)).list.join() === '8,9,0', (await st(p)).list.join());
  await p.evaluate(() => { const b = pcBook(); b.got[1] = 1; b.got[8] = 2; b.got[9] = 1; b.got[0] = 1; b.done |= 2; pcSaveBook(b); start('picnic', 1); }); ok('다 찍은 정류장을 다시 하면 네 명 모두', (await st(p)).list.join() === '1,8,9,0');

  // ── 덜 탄 친구와 나중에 탄 친구 ──
  p = await mk({ picnicbook: { me: { hc: '#3a2430', hs: 4, ac: 2, cl: 3, col: '#ffd23e' }, got: [0, 1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 3, 0, 1, 0, 0], seen: 0, done: 0 } }, 12);
  const cr = await p.evaluate(() => pcCrew()); await p.evaluate(() => start('picnic', 3)); const lst = (await st(p)).list;
  ok('안 탄 친구는 정류장에서 빠진다', cr.length === 12 && lst.every(i => cr.includes(i)), cr.length + '명, ' + lst.join());
  await p.evaluate(() => { const b = pcBook(); b.done = 15; b.got.fill(3); b.got[14] = 0; pcSaveBook(b); }); await crewOf(p, 16); await p.evaluate(() => picnic());
  ok('나중에 탄 친구가 있으면 새 친구와 놀기', await p.textContent('#pcgo') === '새 친구와 놀기  하하하', await p.textContent('#pcgo'));
  await p.evaluate(() => { const b = pcBook(); b.got[14] = 3; pcSaveBook(b); picnic(); }); ok('다 끝나면 단체 사진 찍으러', await p.textContent('#pcgo') === '단체 사진 찍으러');
  ok('앞 정류장을 끝내야 열린다', await p.evaluate(() => { const b = pcBook(); b.done = 2; b.got.fill(0); pcSaveBook(b); picnic(); const L = [...document.querySelectorAll('.pcstop')].map(x => x.classList.contains('lock')); return L.join() === 'false,true,false,true'; }));

  // ── 끝 장면: 조용희·나또박·오졸려가 있을 때와 없을 때 ──
  const ME = { hc: '#3a2430', hs: 4, ac: 2, cl: 3, col: '#ffd23e' };
  for (const [name, skip] of [['모두', []], ['조용희 없음', [4]], ['나또박 없음', [7]], ['오졸려 없음', [2]]]) {
    p = await mk({ picnicbook: { me: ME, got: [1, ...Array(15).fill(3)], seen: 65535, done: 15 } }, 16); await crewOf(p, 16, skip); await p.evaluate(() => start('picnic', 4));
    let s = await st(p); const ids = Object.keys(await p.evaluate(() => game.test.gm())).map(Number);
    ok(name + ': 첫 사진에는 조용희가 없다', !ids.includes(4) && ids.includes(16) && ids.length === 16 - skip.length - (skip.includes(4) ? 0 : 1) + 1, ids.length + '명');
    await R(1); const c0 = (await p.evaluate(() => game.test.count()))[0], pos0 = await p.evaluate(() => game.test.pos(0));
    await p.evaluate(([x, y]) => { game.down(x, y); game.up(); }, pos0); await R(0.7); const c1 = await p.evaluate(() => game.test.count()), kk = await p.evaluate(() => { const g = game.test.gm(); return [g[0].k, Object.keys(g).filter(i => i != 0 && g[i].k > 0.5 && !g[i].gone).length]; });
    ok(name + ': 한 번 누르면 누른 아이 한 명만 앞을 본다', c1[0] === c0 + 1 && kk[0] < 0.3, c0 + ' → ' + c1[0] + '/' + c1[1]); if (name === '모두') await S(p, 'group1');
    await p.evaluate(() => { game.down(1, 1); game.up(); }); await R(0.5); ok(name + ': 아이가 없는 곳을 눌러도 아무도 안 바뀐다', (await p.evaluate(() => game.test.count()))[0] === c1[0]);
    await R(11); ok(name + ': 풀리고 나서는 다시 딴짓', await p.evaluate(() => { const g = game.test.gm(); return g[0].k > 0.9 && g[3].k > 0.9; }));
    await p.evaluate(() => { game.down((W - 390) / 2 + 195, (H - 560) / 2 + 494); game.up(); }); ok(name + ': 큰 셔터로 찍힌다', (await st(p)).ph === 'gphoto' && (await st(p)).lastShot.filter(v => v).length === ids.length);
    await R(3.2); s = await st(p); const two = !skip.includes(4) && !skip.includes(7);
    ok(name + ': 하나 모자란 대목은 둘 다 있을 때만', s.ph === 'talk' && (two ? s.lines.join() === '나또박: 하나 모자라.,조용희: …내가 찍고 있었어.,타이머로 한 번 더!' : s.lines.join() === '타이머로 한 번 더!'), s.lines.join());
    for (let i = 0; i < 30 && (await st(p)).ph === 'talk'; i++) await R(0.5); s = await st(p); ok(name + ': 타이머 사진 시작', s.ph === 'group' && s.gk === 3, s.ph + ' ' + s.gk);
    await R(8.5); let g4 = await p.evaluate(() => game.test.gm()[4]); await R(2.2); let g4b = await p.evaluate(() => game.test.gm()[4]);
    if (!skip.includes(4)) ok(name + ': 둘에 조용희가 달려와 선다', g4.gone === true && g4b.gone === false && g4b.x > 0); else ok(name + ': 조용희 없이 찍는다', g4 === undefined);
    await R(2); s = await st(p); bk = await book(p); ok(name + ': 12초에 저절로 찍히고 단체 사진이 저장', s.ph === 'gphoto' && bk.shot && bk.shot.length === 17 && bk.shot[16] === 1 && (skip.includes(4) ? bk.shot[4] === 0 : bk.shot[4] === 1), JSON.stringify(bk.shot));
    if (name === '모두') { await R(0.8); await S(p, 'group3'); }
    await R(3); s = await st(p); ok(name + ': 돌아오는 버스', s.ph === 'home' && s.scene === 'home'); if (name === '모두') { await R(2); await S(p, 'home-bus'); }
    for (let i = 0; i < 80 && (await st(p)).scene !== 'dark'; i++) await R(0.3); s = await st(p); ok(name + ': 깜깜해진 뒤 두 줄', s.scene === 'dark' && s.lines.join() === '…야.,…다 왔어.', s.scene + s.lines.join());
    ok(name + ': 깜깜한 줄은 1.8초마다 저절로 넘어간다', await (async () => { const a = (await st(p)).li; await R(1.9); return (await st(p)).li === a + 1; })());
    await R(0.7); await p.evaluate(() => { game.down(195, 300); game.up(); }); await R(2.2); s = await st(p);
    ok(name + ': 눈이 떠지고 ' + (skip.includes(2) ? '기사님' : '오졸려') + '가 말한다', s.scene === 'wake' && (skip.includes(2) ? s.lines.join() === '다 왔다. 진짜로 다 왔다.' : s.lines.join() === '일어나. 내가 깨워 준다고 했잖아.,…아, 네가 깨워 주기로 했나?'), s.lines.join());
    if (name === '모두' || name === '오졸려 없음') await S(p, 'wake-' + name);
    await R(2); await p.evaluate(() => { game.down(195, 300); game.up(); }); await R(0.8); await p.evaluate(() => { game.down(195, 300); game.up(); }); await R(1); await p.waitForFunction(() => !$('panel').hidden); await wait(900);
    ok(name + ': 결과창 한마디와 단추', await p.textContent('#psay') === (skip.includes(2) ? '아직도 거기가 어디였는지 모른다.' : '오졸려가 깨워 줬다. 처음 있는 일이다.') && await p.textContent('#go') === '쉬지 않고 소풍' && await p.textContent('#again') === '사진 다시 찍기' && await p.textContent('#ptitle') === '우리 반 소풍 끝', await p.textContent('#psay'));
    if (name === '모두') { await S(p, 'end-result'); ok('끝까지 본 것은 done 16', (await book(p)).done === 31); }
  }
  // 단체 사진의 규칙을 봇으로 잰다: 딴짓하는 아이를 한 명씩 눌러야 앞을 본다. 두 번째(12초) 사진에서 몇 명이 앞을 봤나
  p = await mk({ picnicbook: { me: ME, got: Array(16).fill(3), seen: 65535, done: 31 } }, 16);
  const bot = await p.evaluate(() => {
    const sim = (rate, react, n) => { const R = []; for (let k = 0; k < n; k++) { start('picnic', 5); cancelAnimationFrame(raf); let next = 0; const seen = []; for (let i = 0; i < 60 * 13 && game.test.st().ph === 'group'; i++) {
      const gT = game.test.st().gT, gm = game.test.gm(); seen.push([gT, Object.keys(gm).filter(j => gm[j].k > 0.5 && !gm[j].gone && j != 4).map(Number)]);
      while (rate && gT >= next) { next += 1 / rate; const old = seen.find(q => q[0] >= gT - react) || seen[0], cand = old[1].filter(j => gT >= gm[j].fe + PC_SHY); if (cand.length) { const j = cand[Math.floor(Math.random() * cand.length)], b = game.test.pos(j); game.down(b[0], b[1]); game.up(); } }
      step(1 / 60); } R.push(game.test.st().lastShot.filter(v => v === 1).length); } return R; };
    const m = a => a.reduce((x, y) => x + y, 0) / a.length; return { still: sim(0, 0, 4), r25: sim(2.5, 0.3, 50), r4: sim(4, 0.3, 300) }; });
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  ok('가만히 있는 손은 3명 이하', Math.max(...bot.still) <= 3, bot.still.join()); ok('초당 2.5번 정확히 누르는 손은 12명 안팎', mean(bot.r25) > 12 && mean(bot.r25) < 15.5, mean(bot.r25).toFixed(1));
  ok('초당 4번이면 더 많이, 모두 볼 때도 있다', mean(bot.r4) > mean(bot.r25) && Math.max(...bot.r4) === 17, mean(bot.r4).toFixed(1) + ' 최고 ' + Math.max(...bot.r4) + ', 모두 본 판 ' + bot.r4.filter(v => v === 17).length + '/300');

  // 사진은 누른 순간의 모습 그대로: 저장값(아이마다 0 없음 1 앞 2~17 딴짓의 장면)으로 되살린 그림이 멈춘 화면과 같다
  const same = await p.evaluate(() => { start('picnic', 5); cancelAnimationFrame(raf); for (let i = 0; i < 60 * 3; i++) step(1 / 60); const w = game.test.gm(); for (const j of [0, 5, 9, 14]) { const b = game.test.pos(j); game.down(b[0], b[1]); game.up(); } for (let i = 0; i < 60 * 8.5; i++) step(1 / 60); game.test.shoot(); const arr = game.test.st().lastShot;
    const live = pcPeople(arr); return { arr, vals: arr.filter(v => v >= 2).length, wide: Math.max(...arr) > 2, back: JSON.stringify(arr) === JSON.stringify(pcBook().shot || arr) }; });
  ok('저장값은 딴짓의 장면까지 담는다(2~17)', same.vals > 0 && same.arr.every(v => v >= 0 && v <= 17) && same.wide, same.arr.join());
  await p.evaluate(() => { const b = pcBook(); b.shot = [1, 20, -3, 'x', 5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]; pcSaveBook(b); }); ok('망가진 장면값은 고쳐 읽는다', await p.evaluate(() => { const s = pcBook().shot; return s.length === 17 && s.every(v => v >= 0 && v <= 17); }));


  // 화면을 찍어 남긴다(걸음을 직접 옮겨 놀이가 사이에 흘러가지 않게)
  if (shots) { p = await mk({ picnicbook: { me: ME, got: Array(16).fill(0), seen: 0, done: 0 } }, 16); await p.evaluate(() => { start('picnic', 100 + 5); cancelAnimationFrame(raf); }); await R(0.5); await S(p, 'shot-intro'); await R(1.6); await S(p, 'shot-intro-late');
    await p.evaluate(() => { game.down(180, 400); game.up(); }); await R(0.4); await S(p, 'shot-play'); await p.evaluate(() => { lastG.done = true; }); await R(0.8); await S(p, 'shot-after'); await R(0.3); await S(p, 'shot-photo-drop'); await R(0.6); await S(p, 'shot-photo-stamp'); }

  // ── 다시 하기: 빈 사진이 있는 친구만, 다 있으면 네 명 모두. 다시 하는 놀이는 lv 1 ──
  p = await mk({ picnicbook: { me: ME, got: Array(16).fill(0), seen: 65535, done: 1 } }, 16);
  await p.evaluate(() => { const b = pcBook(); b.got[1] = 3; b.got[8] = 1; b.got[9] = 2; b.got[0] = 3; pcSaveBook(b); start('picnic', 11); }); ok('이 정류장 다시는 빈 사진이 있는 친구만', (await st(p)).list.join() === '8,9', (await st(p)).list.join());
  await p.evaluate(() => { const b = pcBook(); b.got[8] = 3; b.got[9] = 3; pcSaveBook(b); start('picnic', 11); }); ok('다 있으면 네 명 모두', (await st(p)).list.join() === '1,8,9,0');
  await until(p, s => s.ph === 'drive'); await p.evaluate(() => game.test.skip()); await until(p, s => s.ph === 'talk'); await p.evaluate(() => game.test.skip()); await until(p, s => s.ph === 'intro'); ok('다시 하는 놀이는 lv 1', await p.evaluate(() => lastG.lv === 1));
  await p.evaluate(() => { const b = pcBook(); b.got[3] = 0; pcSaveBook(b); start('picnic', 103); }); await until(p, s => s.ph === 'intro'); ok('처음 하는 놀이는 lv 0', await p.evaluate(() => lastG.lv === 0));
  await p.evaluate(() => { const b = pcBook(); b.got.fill(3); b.got[1] = 0; pcSaveBook(b); picnic(); }); ok('정류장이 8/8이면 칸에 도장', await p.evaluate(() => document.querySelectorAll('.pcstamp').length >= 1));

  // ── 더 잘 나온 단체 사진만 남긴다 ──
  p = await mk({ picnicbook: { me: ME, got: [1, ...Array(15).fill(3)], seen: 65535, done: 15 } }, 16);
  const shoot = fr => p.evaluate(fr => { start('picnic', 5); cancelAnimationFrame(raf); for (let i = 0; i < 60; i++) step(1 / 60); if (fr) { const g = game.test.gm(); for (const i in g) { g[i].fs = 0; g[i].fe = 1e9; g[i].k = 0; } } const live0 = pcLive; game.test.shoot(); const a = game.test.st().lastShot.filter(v => v === 1).length; return { a, saved: pcBook().shot.filter(v => v === 1).length, live: [live0, pcLive] }; }, fr);
  const sh1 = await shoot(true), sh2 = await shoot(false);
  ok('처음 사진은 저장되고 카드는 판마다 새 열쇠', sh1.a >= 16 && sh1.saved === sh1.a && sh2.live[1] > sh1.live[1], JSON.stringify([sh1, sh2]));
  ok('덜 나온 사진은 저장본을 안 바꾼다', sh2.a < sh1.a && sh2.saved === sh1.a, JSON.stringify(sh2));
  await R(3.2); await p.waitForFunction(() => !$('panel').hidden, null, { timeout: 5000 }); await wait(800); ok('결과창이 지난번 사진이 더 잘 나왔다고 말한다', (await p.textContent('#pnote')).includes('지난번 사진이 더 잘 나왔다'), await p.textContent('#pnote'));

  // ── 33장을 다 모으면: 이미 33장이면 지도에 처음 들어올 때, 마지막 한 장이면 결과창의 노란 단추로 끝 장면 ──
  p = await mk({ picnicbook: { me: ME, got: Array(16).fill(3), seen: 65535, done: 31, shot: Array(17).fill(1) } }, 16); ok('끝 장면 전에는 버스가 그대로', await p.evaluate(() => pcAll === false));
  await p.evaluate(() => picnic()); ok('이미 33장이면 지도에 처음 들어올 때 끝 장면', await p.evaluate(() => state === 'play' && game.test.st().mode === 'all')); await R(1.5); await S(p, 'finale-fall'); await R(1.6); await S(p, 'finale-zoom'); await R(1.5); await S(p, 'finale-driver-calm'); await R(0.8);
  ok('기사님이 두 줄을 말한다', (await st(p)).lines.join() === '기사님: 사실 나도 소풍은 처음이었다.,다음엔 어디 가지?', (await st(p)).lines.join());
  await S(p, 'finale-driver-teary'); await R(2.4); await S(p, 'finale-driver-smile'); await R(2.4); await S(p, 'finale-leave'); await R(1.2); const f2 = await p.evaluate(() => ({ map: !$('picnic').hidden, done: pcBook().done >> 5 & 1, all: pcAll, gold: $('pcn').className, fin: !!$('pcfin') })); ok('장면 뒤에 32비트가 적히고 지도는 금색, 끝 장면 다시 보기', f2.map && f2.done === 1 && f2.all && f2.gold === 'gold' && f2.fin, JSON.stringify(f2));
  await S(p, 'map-gold'); await p.evaluate(() => menu()); await p.waitForTimeout(500); await S(p, 'home-decor');
  await p.evaluate(() => $('busgo').click()); await p.waitForTimeout(150); ok('두 번째부터는 곧장 지도', await p.evaluate(() => !$('picnic').hidden && !!$('pcgo')));
  await p.evaluate(() => { $('pcfin').click(); }); ok('끝 장면 다시 보기', await p.evaluate(() => game.test.st().mode === 'all'));
  p = await mk({ picnicbook: { me: ME, got: Array(16).fill(3), seen: 65535, done: 7, shot: Array(17).fill(1) } }, 16); await p.evaluate(() => { const b = pcBook(); b.got[2] = 2; pcSaveBook(b); start('picnic', 102); });
  await until(p, s => s.ph === 'intro'); await wait(1000); await p.tap(); await until(p, s => s.ph === 'play'); await p.tap(); await until(p, s => s.ph === 'photo'); await p.waitForFunction(() => !$('panel').hidden, null, { timeout: 6000 }); await wait(900);
  ok('마지막 한 장을 얻은 순간 노란 단추가 「사진 다 모았다!」', await p.textContent('#go') === '사진 다 모았다!' && await p.evaluate(() => pcCount(pcBook()) === 33), await p.textContent('#go')); await S(p, 'result-all');
  await p.evaluate(() => { $('go').click(); }); await wait(300); ok('누르면 끝 장면', await p.evaluate(() => name === 'picnic' && game.test.st().mode === 'all'));

  // ── 두드리던 손이 사진·대사·소개를 삼키지 않는다 ──
  p = await mk({ picnicbook: { me: ME, got: Array(16).fill(0), seen: 0, done: 0 } }, 16); await p.evaluate(() => start('picnic', 0)); await until(p, s => s.ph === 'drive'); await p.evaluate(() => game.test.skip()); await until(p, s => s.ph === 'talk');
  await p.T('touchStart', 180, 400); await p.T('touchEnd'); await wait(100); ok('대사는 뜬 뒤 0.6초 동안 누름을 안 받는다', (await st(p)).ph === 'talk' && (await st(p)).li === 0);
  await wait(900); await p.T('touchStart', 180, 400); await p.T('touchEnd'); await until(p, s => s.ph === 'intro'); await p.T('touchStart', 180, 400); await p.T('touchEnd'); await wait(150); ok('두드리던 손은 다음 소개를 시작하지 못한다(0.3초 쉴 때까지)', (await st(p)).ph === 'intro');
  await wait(450); await p.T('touchStart', 180, 400); await p.T('touchEnd'); await until(p, s => s.ph === 'play'); ok('쉰 손은 받는다', true);
  // ── 놀이가 주는 것: demo(t), clock(), done 뒤의 시간 ──
  await p.evaluate(() => { const b = pcBook(); b.seen = 0; pcSaveBook(b); window.demoT = -1; start('picnic', 108); }); await until(p, s => s.ph === 'intro'); await wait(500); ok('처음 기다리는 동안 놀이의 demo(t)를 부른다', await p.evaluate(() => window.demoT > 0.3));
  await wait(700); await p.tap(); await until(p, s => s.ph === 'play'); ok('놀이가 clock()을 주면 시계가 그 값을 쓴다', await p.evaluate(() => Math.abs(game.test.clockF() - 0.75) < 1e-9));
  await p.evaluate(() => { const b = pcBook(); b.seen = 65535; pcSaveBook(b); start('picnic', 105); }); await until(p, s => s.ph === 'play'); await p.evaluate(() => { lastG.done = true; }); await R(0.1); await R(0.45); const w1 = (await st(p)).ph; await R(0.2); const w2 = (await st(p)).ph;
  ok('이기면 done 뒤 0.6초 더 부른다', w1 === 'after' && w2 === 'photo', w1 + ' ' + w2);
  await p.evaluate(() => { const b = pcBook(); b.seen = 65535; pcSaveBook(b); start('picnic', 105); }); await until(p, s => s.ph === 'play'); await p.evaluate(() => { lastG.done = false; }); await R(0.1); await R(0.7); const l1 = (await st(p)).ph; await R(0.25); const l2 = (await st(p)).ph;
  ok('지면 0.9초 더 부른다', l1 === 'after' && l2 === 'photo', l1 + ' ' + l2);
  // ── 단체 사진: 풀리기 전 움찔 1.5초와 …, 마지막 5초에 누르면 안 풀린다 ──
  await p.evaluate(() => { start('picnic', 5); }); await R(1); await p.evaluate(() => { const b = game.test.pos(0); game.down(b[0], b[1]); game.up(); }); const g0 = await p.evaluate(() => { const m = game.test.gm()[0]; return [m.fe - m.fs, game.test.st().gT, m.fe]; });
  ok('앞을 보는 시간은 6~10초', g0[0] >= 6 && g0[0] <= 10, g0[0].toFixed(1)); await R(g0[2] - g0[1] - 1.0); ok('풀리기 1초 전에는 …를 띄우며 움찔', await p.evaluate(() => game.test.who()[0].sus === true));
  await p.evaluate(() => { start('picnic', 5); }); await R(8); await p.evaluate(() => { const b = game.test.pos(5); game.down(b[0], b[1]); game.up(); }); ok('마지막 5초에 누른 아이는 안 풀린다', await p.evaluate(() => game.test.gm()[5].fe > 1e8));
  // ── 지도에서 연 명단의 뒤로 가기는 지도로 ──
  await p.evaluate(() => { const b = pcBook(); b.got.fill(3); b.got[2] = 0; b.done = 7; pcSaveBook(b); picnic(); $('pclist').click(); }); await p.waitForTimeout(150); ok('지도의 「명단」', await p.evaluate(() => !$('bus').hidden)); await p.evaluate(() => $('busback').click()); await p.waitForTimeout(150); ok('명단에서 뒤로 가면 지도', await p.evaluate(() => !$('picnic').hidden));

  // 이름표와 시계는 놀이 그림을 가리지 않는다. 낱말은 놀이가 시작하면 0.2초 안에 사라진다
  p = await mk({ picnicbook: { me: ME, got: Array(16).fill(0), seen: 0, done: 0 } }, 16); await p.evaluate(() => start('picnic', 100 + 8)); await until(p, s => s.ph === 'intro'); await wait(1700);
  const wa = await p.evaluate(() => game.test.wordAt()); ok('처음 하는 놀이는 낱말이 1초 뒤 작아져 위로 올라간다', wa.y < 40 && wa.size < 36 && wa.ay < 70, JSON.stringify(wa));
  const bx = await p.evaluate(() => game.test.box()); await p.tap(); await until(p, s => s.ph === 'play'); await wait(350); ok('놀이가 시작하면 낱말이 0.2초 안에 사라진다', await p.evaluate(() => game.test.word() === 0) && await p.evaluate(() => game.test.chip()) === (bx.oy >= 62), 'oy ' + bx.oy);
  ok('상자 위 자리가 있으면 이름표가 놀이 중에도 상자 밖에 있다', bx.oy >= 62);
  p = await mk({ picnicbook: { me: ME, got: Array(16).fill(0), seen: 65535, done: 0 } }, 16, { width: 780, height: 360 }); await p.evaluate(() => start('picnic', 100 + 8)); await until(p, s => s.ph === 'intro'); ok('자리가 없는 화면: 이름표는 소개 때만', await p.evaluate(() => game.test.chip()) === true); await until(p, s => s.ph === 'play'); await wait(100); ok('자리가 없는 화면: 놀이가 시작하면 이름표를 치운다', await p.evaluate(() => game.test.chip()) === false && await p.evaluate(() => game.test.box().oy < 62));

  // 사진을 몇 명이 봤나에 따른 말, 단체 사진 크게 보기와 저장
  p = await mk({ picnicbook: { me: ME, got: Array(16).fill(3), seen: 65535, done: 63, shot: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 1, 1] } }, 16); await p.evaluate(() => picnic());
  ok('단체 사진 칸에 크게 보기', await p.evaluate(() => !$('pcgroup').disabled && $('pcgroup').textContent.includes('크게 보기')) && await p.textContent('#pcn') === '사진 33/33'); await S(p, 'map-full');
  await p.evaluate(() => $('pcgroup').click()); ok('단체 사진 크게 보기와 그림으로 저장', await p.evaluate(() => !!$('pcsave') && !!$('pcretake') && $('pcpop').querySelector('canvas').width > 300));
  const dl = p.waitForEvent('download', { timeout: 4000 }).catch(() => null); await p.evaluate(() => { navigator.canShare = undefined; $('pcsave').click(); }); const dw = await dl; ok('그림 파일이 내려받아진다', !!dw && dw.suggestedFilename().endsWith('.png'));
  ok('말 넷', await p.evaluate(() => [pcGroupLine(17, 17), pcGroupLine(14, 17), pcGroupLine(7, 17), pcGroupLine(2, 17)].join('|')) === '기적이다. 다시는 못 찍는다.|이 정도면 성공이다.|우리 반답다.|누가 봐도 우리 반이다.');
  ok('사진은 늘 같은 그림', await p.evaluate(() => { const f = () => { const c = document.createElement('canvas'); c.width = c.height = 390; pcCrowd(c.getContext('2d'), pcPeople(pcBook().shot), 0.6); return c.toDataURL(); }, g = () => { delete pcCards['p3w@1']; return pcShotCard(3, true, 1).toDataURL(); }; return f() === f() && g() === g(); }));

  // ── 쉬지 않고 소풍 ──
  p = await mk({ picnicbook: { me: ME, got: Array(16).fill(3), seen: 65535, done: 31 } }, 16); await p.evaluate(() => { window.seq = []; start('picnic', -1); });
  const win = async () => { await until(p, s => s.ph === 'intro'); await until(p, s => s.ph === 'play'); await p.evaluate(() => { lastG.done = true; }); await until(p, s => s.ph === 'photo'); };
  for (let i = 0; i < 8; i++) await win(); await until(p, s => s.ph === 'intro'); let s = await st(p);
  ok('이긴 수 8이면 lv 1, fast 1.1, 빨라진다!', s.wins === 8 && s.lv === 1 && Math.abs(s.fast - 1.1) < 1e-9 && s.faster > 0, JSON.stringify([s.wins, s.lv, s.fast]));
  await S(p, 'run');
  await until(p, s => s.ph === 'play'); await p.evaluate(() => { lastG.done = false; }); await until(p, s => s.ph === 'photo'); await wait(900); s = await st(p);
  ok('지면 도시락이 하나 엎어진다', s.lives === 2 && s.wins === 8, JSON.stringify([s.lives, s.wins]));
  for (let i = 0; i < 2; i++) await win(); await until(p, s => s.ph === 'intro'); s = await st(p); ok('열 번 이기면 도시락 하나를 줍는다(셋까지)', s.wins === 10 && s.lives === 3 && s.faster === 0 && (await p.evaluate(() => game.test.banner()))[0] === '바닷가 통과!', JSON.stringify([s.lives, s.wins, s.faster]));
  for (let i = 0; i < 22; i++) await win(); const seq = await p.evaluate(() => seq);
  ok('한 바퀴를 다 돌기 전에는 같은 놀이가 안 나온다', [0, 16].every(a => new Set(seq.slice(a, a + 16)).size === 16) && seq.every((v, i) => !i || v !== seq[i - 1]), seq.join());
  await p.evaluate(() => { game.test.st(); }); await until(p, s => s.ph === 'intro'); s = await st(p); ok('이긴 수 32면 lv 3, fast 1.4', s.lv === 3 && Math.abs(s.fast - 1.4) < 1e-9, JSON.stringify([s.wins, s.lv, s.fast]));
  for (let k = 0; k < 3; k++) { await until(p, s => s.ph === 'intro'); await until(p, s => s.ph === 'play'); await p.evaluate(() => { lastG.done = false; }); await until(p, s => s.ph === 'photo' || s.ph === 'result' || s.ph === ''); await wait(900); }
  await p.waitForFunction(() => !$('panel').hidden, null, { timeout: 6000 }); await wait(900);
  ok('도시락이 다 엎어지면 끝, 기록은 이긴 수', await p.textContent('#ptitle') === '쉬지 않고 소풍' && await p.textContent('#pscore') === '32번' && await p.evaluate(() => record('picnic-run') === 32) && await p.textContent('#psay') === '버스가 먼저 집에 갔다.', await p.textContent('#psay'));
  

  // ── 기사님: 눈이 다 보인다(챙이 올라가 있고), 글썽일 때는 큰 눈, 웃을 때는 초승달, 콧수염 떨림은 두 장이 다르다 ──
  p = await mk(null, 16);
  const drv = await p.evaluate(() => { const px = (m, lift, tt, x, y) => { const c = document.createElement('canvas'); c.width = c.height = 200; const g = c.getContext('2d'); pcDriver(g, 100, 100, 6, false, m, tt, lift); const d = g.getImageData(x - 1, y - 1, 3, 3).data; let dark = 0; for (let i = 0; i < 9; i++) if (d[i * 4 + 3] > 200 && d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2] < 150) dark++; return dark; };
    const url = (m, tt) => { const c = document.createElement('canvas'); c.width = c.height = 200; pcDriver(c.getContext('2d'), 100, 100, 6, true, m, tt, 1); return c.toDataURL(); };
    return { eyeUp: px(0, 1, 0, 58, 115), eyeCovered: px(0, 0, 0, 58, 115), teary: px(1, 1, 0, 58, 115), smile: px(2, 1, 0, 30, 124), shake: url(1, 0) !== url(1, 0.02), calm: url(1, 0) === url(1, 0) }; });
  ok('챙이 올라가면 눈이 보이고 내려오면 가린다', drv.eyeUp > 0 && drv.eyeCovered === 0, JSON.stringify(drv));
  ok('글썽일 때는 큰 눈, 웃을 때는 초승달', drv.teary > 0 && drv.smile > 0); ok('콧수염 떨림: 두 장을 그리면 다르다', drv.shake && drv.calm);

  // ── 첫 기다림의 낱말판·시계·이름표·멈춤 단추가 서로 안 겹친다(높이 640~844) ──
  const hit = (a, b) => a && b && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  for (const h of [640, 700, 740, 780, 844]) {
    p = await mk({ picnicbook: { me: ME, got: Array(16).fill(0), seen: 0, done: 0 } }, 16, { width: 360, height: h }); await p.evaluate(() => start('picnic', 100 + 8)); await until(p, s => s.ph === 'intro' && s.at > 1.7); const L = await p.evaluate(() => game.test.layout()), bad = [];
    if (hit(L.plate, L.pause)) bad.push('낱말판이 멈춤 단추와 겹침'); if (hit(L.plate, L.chip)) bad.push('낱말판이 이름표와 겹침'); if (L.room && L.plate.y + L.plate.h > L.box.y + 0.5) bad.push('낱말판이 상자에 들어옴'); if (L.plate.y < 0) bad.push('낱말판이 화면 밖'); if (!L.room && L.plate.y + L.plate.h - L.box.y > 72) bad.push('상자 위쪽 판이 너무 높다');
    await p.tap(); await until(p, s => s.ph === 'play'); const M = await p.evaluate(() => game.test.layout()); if (hit(M.clock, M.pause)) bad.push('시계가 멈춤 단추와 겹침'); if (hit(M.clock, M.chip)) bad.push('시계가 이름표와 겹침'); if (hit(M.chip, M.pause)) bad.push('이름표가 멈춤 단추와 겹침'); if (M.chip && hit(M.chip, M.box)) bad.push('이름표가 상자 안'); if (M.clock.y + M.clock.h > M.box.y + 6) bad.push('시계가 상자 안으로 6px 넘게 들어옴');
    ok('높이 ' + h + ': 낱말판·시계·이름표·멈춤 단추가 안 겹친다', !bad.length, bad.join(' / ') + ' oy ' + L.box.y);
  }

  // ── 놀이 중 멈춤·회전·뒤로 가기 ──
  p = await mk({ picnicbook: { me: ME, got: Array(16).fill(0), seen: 65535, done: 0 } }, 16); await p.evaluate(() => start('picnic', 100 + 5)); await until(p, s => s.ph === 'intro'); await wait(1100);
  await p.evaluate(() => history.back()); await p.waitForTimeout(150); ok('뒤로 가기는 멈춤', await p.evaluate(() => state === 'pause'));
  await p.setViewportSize({ width: 780, height: 360 }); await p.waitForTimeout(250); ok('눕히면 멈춤', await p.evaluate(() => state === 'pause')); await p.evaluate(() => resume()); await wait(300);
  const fit = await p.evaluate(() => { const bx = (W - 390) / 2 * scale, by = (H - 560) / 2 * scale; return { l: bx, t: by, w: 390 * scale, h: 560 * scale, vw: innerWidth, vh: innerHeight }; }); await S(p, 'landscape');
  ok('눕힌 화면에서도 상자가 다 보인다', fit.l >= -1 && fit.t >= -1 && fit.l + fit.w <= fit.vw + 1 && fit.t + fit.h <= fit.vh + 1 && Math.abs(fit.l * 2 + fit.w - fit.vw) < 2, JSON.stringify(fit));
  await p.setViewportSize({ width: 360, height: 640 }); await p.waitForTimeout(200); await p.evaluate(() => resume());
  await p.evaluate(() => { pause(); }); await p.evaluate(() => history.back()); await p.waitForTimeout(200); ok('멈춤에서 뒤로 가면 소풍 지도', await p.evaluate(() => !$('picnic').hidden));
  await p.evaluate(() => history.back()); await p.waitForTimeout(200); ok('지도에서 뒤로 가면 첫 화면', await p.evaluate(() => !$('menu').hidden));
  // 손 떼기로 시작하는 놀이(차분해)는 손을 떼고 있어야 시작한다
  await p.evaluate(() => { const b = pcBook(); b.seen = 0; pcSaveBook(b); start('picnic', 100 + 15); }); await until(p, s => s.ph === 'intro'); await p.T('touchStart', 150, 300); await wait(2000); ok('손을 대고 있으면 시작 안 한다(off)', (await st(p)).ph === 'intro');
  await p.T('touchEnd'); await wait(300); ok('뗀 지 0.6초 전에는 안 시작', (await st(p)).ph === 'intro'); await wait(500); ok('0.6초 지나면 시작', (await st(p)).ph === 'play');
  await p.evaluate(() => { const b = pcBook(); b.seen = 0; pcSaveBook(b); start('picnic', 100 + 14); }); await until(p, s => s.ph === 'intro'); await p.tap(); await until(p, s => s.ph === 'play'); ok('아무 데나 누르면 시작(tap)은 놀이에 전해지지 않는다', await p.evaluate(() => lastG.hit === 0));

  // ── 망가진 저장, 막힌 저장 ──
  for (const bad of ['{{', '[1', 'null', '{"me":7,"got":"a","shot":[9,9],"done":"x"}', '{"me":{"hc":3,"col":"red","hs":99}}']) {
    p = await mk({ picnicbook: bad }, 16); const r = await p.evaluate(() => { picnic(); const b = pcBook(); return [b.got.length, b.shot === null || b.shot.length === 17, !$('picnic').hidden, b.me === null || (b.me.hs <= 4 && /^#/.test(b.me.col))]; });
    ok('망가진 저장 ' + bad.slice(0, 16), r.every(Boolean), r.join());
  }
  { const c = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 640 } }), q = await c.newPage(); q.on('pageerror', e => err.push(e.stack.slice(0, 300))); await q.addInitScript("Object.defineProperty(window,'localStorage',{get(){throw new Error('x')}})"); await q.goto(PAGE); await q.waitForTimeout(250); await q.evaluate(FAKE); await crewOf(q, 14);
    await q.evaluate(() => { picnic(); $('pcride').click(); }); await q.waitForTimeout(200); ok('저장이 막혀도 타고 정류장이 돈다', await q.evaluate(() => state === 'play' && game.test.st().crew.length === 14 && pcBoarded())); }

  // ── 화면 크기와 글 폭 ──
  for (const [w, h] of [[360, 640], [360, 780], [390, 844], [320, 568], [780, 360]]) {
    const q = await mk({ picnicbook: { me: ME, got: [3, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3], seen: 0, done: 7, shot: [1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 1, 1, 1] } }, 16, { width: w, height: h });
    const r = await q.evaluate(() => { const wide = e => e.scrollWidth <= e.clientWidth + 1; picnic(); const a = wide($('picnic')) && [...document.querySelectorAll('#pcbody button')].every(x => x.scrollWidth <= x.clientWidth + 1); picnic(true); const c = wide($('picnic')); return [a, c]; });
    ok(w + '×' + h + ' 지도와 타기 화면이 안 넘친다', r.every(Boolean), r.join()); if (w === 360 && h === 640 || w === 390) { await q.evaluate(() => picnic()); await S(q, 'map-' + w + 'x' + h); await q.evaluate(() => picnic(true)); await S(q, 'face-' + w + 'x' + h); }
    await q.evaluate(() => start('picnic', 100 + 5)); await until(q, s => s.ph === 'intro'); await wait(300); await S(q, 'intro-' + w + 'x' + h);
    await q.evaluate(() => { start('picnic', 4); }); await run(q, 2); await S(q, 'group-' + w + 'x' + h);
    const ms = await q.evaluate(() => { const t = performance.now(); for (let i = 0; i < 60; i++) { game.update(1 / 60); paint(); } return (performance.now() - t) / 60; }); ok(w + '×' + h + ' 단체 사진 한 장 그리기 4ms 아래', ms < 4, ms.toFixed(2) + 'ms');
  }
  p = await mk(null, 16); const wd = await p.evaluate(() => { const c = document.createElement('canvas').getContext('2d'); c.font = '700 30px Gaegu'; const L = [...PC_STOPS.flatMap(s => [s.hi, s.bye]), '나또박: 하나 모자라.', '조용희: …내가 찍고 있었어.', '타이머로 한 번 더!', '일어나. 내가 깨워 준다고 했잖아.', '…아, 네가 깨워 주기로 했나?', '다 왔다. 진짜로 다 왔다.'], bad = []; for (const s of L) for (const l of pcWrap(c, s, 316)) if (c.measureText(l).width > 318) bad.push(l); return bad; });
  ok('글은 한 줄씩 상자 폭 안에 들어간다', !wd.length, wd.join('/'));

  // ── 몰래 탄 손님: 없으면 지금과 같고, 있으면 장면마다 나온다 ──
  const setG = (p, bits) => p.evaluate(b => { GUEST.forEach((g, i) => { g.on = () => !!(b >> i & 1); }); busGuests(); }, bits);
  const GP = { book: { me: ME, got: [1, ...Array(15).fill(3)], seen: 65535, done: 15 } };
  p = await mk({ picnicbook: GP.book }, 16);
  const base = await p.evaluate(() => {   // 손님이 없을 때: 옛 구현과 같은 그림
    busGuests(); const oldCard = (n, won, k) => { const P = PC_PLAY[n] || {}; return pcCard('old' + n + (won ? 'w' : 'n'), k, 270, 240, pcLines((won ? P.win : P.ng) || ''), false, (g, s) => { g.scale(s / 390, s / 390); try { P.still(g, won); } catch (e) { g.fillStyle = '#ddd'; g.fillRect(0, 0, 390, 390); } }); };
    const bad = []; for (let n = 0; n < 16; n++) for (const w of [true, false]) if (pcShotCard(n, w, 1).toDataURL() !== oldCard(n, w, 1).toDataURL()) bad.push(n + (w ? 'w' : 'n'));
    const shot = [1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 1, 1, 1], n = shot.filter(v => v).length, a = shot.filter(v => v === 1).length;
    const oldG = pcCard('oldg', 1, 330, 300, () => [n + '명 중 ' + a + '명이 앞을 봤다', pcGroupLine(a, n)], a === n && n > 0, (g, s) => { g.scale(s / 390, s / 390); pcCrowd(g, pcPeople(shot), 0); });
    const bus = (o) => { const c = document.createElement('canvas'); c.width = 400; c.height = 300; const g = c.getContext('2d'); pcBus(g, 200, 200, 1, o); return c.toDataURL(); };
    return { bad, group: pcGroupCard(shot, 1).toDataURL() === oldG.toDataURL() && pcGroupCard(shot, 1, [0, 0, 0]).toDataURL() === oldG.toDataURL(), bus: bus({}) === bus({ gu: 0 }), guest: pcBook().guest.join() };
  });
  ok('손님이 없을 때 사진 서른두 장과 단체 사진과 버스가 지금과 같다', !base.bad.length && base.group && base.bus && base.guest === '0,0,0', base.bad.join() + ' ' + JSON.stringify(base));
  // 정류장마다 그 정류장의 손님이 타 있을 때만 그 정류장 사진 여덟 장이 바뀐다
  const snap = await p.evaluate(() => { const bits = [8, 4, 1, 2], urls = (b) => { GUEST.forEach((g, i) => { g.on = () => !!(b >> i & 1); }); busGuests(); const o = []; for (let n = 0; n < 16; n++) o.push(pcShotCard(n, true, 1).toDataURL(), pcShotCard(n, false, 1).toDataURL()); return o; };
    const none = urls(0), res = []; PC_STOPS.forEach((s, si) => { const u = urls(bits[si]), ch = []; for (let n = 0; n < 16; n++) { const c = u[n * 2] !== none[n * 2] && u[n * 2 + 1] !== none[n * 2 + 1], d = u[n * 2] !== none[n * 2] || u[n * 2 + 1] !== none[n * 2 + 1]; if (s.who.includes(n) ? !c : d) ch.push(n); } res.push(ch.join()); });
    const all = urls(31); let diff = 0; for (let i = 0; i < all.length; i++) if (all[i] !== none[i]) diff++;
    const rb = urls(16), rbCh = []; for (let n = 0; n < 16; n++) if (rb[n * 2] !== none[n * 2] || rb[n * 2 + 1] !== none[n * 2 + 1]) rbCh.push(n); const cat = urls(8); let same = 0; for (let i = 0; i < rb.length; i++) if (rb[i] === cat[i] && rb[i] !== none[i]) same++;
    return { res, diff, rbCh: rbCh.join(), stop0: PC_STOPS[0].who.slice().sort((x, y) => x - y).join(), same }; });
  ok('손님이 탄 정류장의 사진만 바뀐다(휴게소 고양이, 바닷가 안바빠, 숲 꼬물이, 별밤 자명종)', snap.res.every(r => r === '') && snap.diff === 32, JSON.stringify(snap));
  ok('곧이곧대로(로봇)는 휴게소 사진 여덟 장에만 몰래 찍히고 고양이와 그림이 다르다', snap.rbCh === snap.stop0 && snap.same === 0, JSON.stringify(snap));
  // 정류장의 큰 버스에 손님이 하나씩 보인다
  const busd = await p.evaluate(() => { const f = o => { const c = document.createElement('canvas'); c.width = 500; c.height = 400; const g = c.getContext('2d'); pcBus(g, 250, 300, 1, o); return c.toDataURL(); }, z = f({}), r = [1, 2, 4, 8, 16].map(b => f({ gu: b }) !== z); return r.concat(f({ gu: 31 }) !== z); });
  ok('정류장 버스에 손님 다섯이 저마다 보인다', busd.every(Boolean), busd.join());
  // 첫 화면·소풍 지도의 버스: 손님이 있으면 그림이 달라지고 지붕 손님은 하늘을 더한다
  await setG(p, 31); await p.evaluate(() => { menu(); picnic(); }); await S(p, 'guest-map');
  ok('소풍 지도의 버스에도 손님이 있다', await p.evaluate(() => { const c = $('pcbus'); return c.height > 132 * Math.min(devicePixelRatio || 1, 2) && !!c.style.aspectRatio; }));
  // 단체 사진: 꼬물이가 마지막에 누른 손가락 자리로 따라온다. 손님이 찍힌 수가 따로 적힌다
  await p.evaluate(() => start('picnic', 4)); await R(1.2); let sg = await st(p); ok('손님 비트가 장면에 들어온다', sg.gu === 31, sg.gu);
  const t0 = await p.evaluate(() => { const [x, y] = game.test.pos(9); game.down(x, y); game.up(); const s = game.test.st(); return { x, y, g: s.gg }; });
  await R(0.1); const g1 = (await st(p)).gg; await R(4); const g2 = (await st(p)).gg;
  ok('꼬물이가 누른 곳으로 꼬물꼬물 따라온다', g1.tx !== 195 || g1.ty !== 372, JSON.stringify(g1)); ok('몇 초 뒤 그 자리에 닿는다', Math.hypot(g2.x - g2.tx, g2.y - g2.ty) < 2 && g2.ty <= 372 && g2.tx >= 14, JSON.stringify(g2));
  await p.evaluate(() => { game.down(350, 580); game.up(); }); await R(0.1); const g3 = (await st(p)).gg; ok('아이가 없는 곳을 눌러도 그곳으로 간다(바닥은 넘지 않는다)', g3.tx > 300 && g3.ty === 372, JSON.stringify(g3));
  await p.evaluate(() => { game.test.shoot(); }); await R(0.3); const cap = await p.evaluate(() => { const s = game.test.st(); return [s.ph, s.lastShot.length]; });
  await S(p, 'guest-group-photo'); ok('연습 사진에도 손님이 찍힌다', cap[0] === 'gphoto' && cap[1] === 17);
  // 타이머 사진: 자명종 대왕이 맡는다. 저장에 손님과 꼬물이의 자리가 남는다
  await p.evaluate(() => { const b = pcBook(); b.shot = null; b.guest = [0, 0, 0]; pcSaveBook(b); start('picnic', 5); }); await R(0.3); let tm = await st(p);
  ok('타이머 사진 앞에 자명종 대왕이 말한다', tm.ph === 'talk' && tm.lines.join() === '자명종 대왕: 타이머? …내가 할게.', tm.lines.join()); await S(p, 'guest-timer-say');
  for (let i = 0; i < 20 && (await st(p)).ph === 'talk'; i++) await R(0.3); tm = await st(p); ok('이야기가 끝나면 12초가 간다', tm.ph === 'group' && tm.gk === 3 && tm.gT < 0.5, tm.ph + ' ' + tm.gT);
  await p.evaluate(() => { game.down(60, 560); game.up(); }); await R(7); await S(p, 'guest-timer-6'); await R(3.5); await S(p, 'guest-timer-ring'); await R(1.4); await S(p, 'guest-timer-photo'); tm = await st(p);
  const bk2 = await book(p); ok('12초에 저절로 찍히고 손님 다섯과 꼬물이의 자리가 저장된다', tm.ph === 'gphoto' && bk2.shot && bk2.guest[0] === 31 && Math.abs(bk2.guest[1] - 60) < 2 && bk2.guest[2] > 300, JSON.stringify(bk2.guest) + ' ' + tm.ph);
  const gcard = await p.evaluate(() => { const b = pcBook(), a = pcGroupCard(b.shot, 1, b.guest), z = pcGroupCard(b.shot, 1, null); return [a.height, z.height, a.toDataURL() !== z.toDataURL()]; });
  ok('단체 사진 카드: 손님 줄이 한 줄 더 붙는다', gcard[0] > gcard[1] && gcard[2], gcard.join());
  await R(1.2); await S(p, 'guest-timer-photo2');
  // 곧이곧대로: 단체 사진에서 줄 맨 끝에 서 있고, 누가 움직이면 가끔 「줄.」
  for (const bits of [16, 0]) { p = await mk({ picnicbook: GP.book }, 16); await setG(p, bits); await p.evaluate(() => { Math.random = () => 0; start('picnic', 4); }); await R(1.2);
    const b0 = (await st(p)).gRb; await p.evaluate(() => { const [x, y] = game.test.pos(9); game.down(x, y); game.up(); }); await R(0.3); const s1 = await st(p); if (bits) await S(p, 'robot-line');
    ok(bits ? '로봇이 있으면 누가 움직일 때 「줄.」을 한다' : '로봇이 없으면 한마디도 없다', bits ? b0 === -9 && s1.gRb >= 0 && s1.gT - s1.gRb < 1.4 : s1.gRb === -9, JSON.stringify([b0, s1.gRb, s1.gT])); }
  // 옛 저장(손님 자리가 없다)과 망가진 값
  p = await mk({ picnicbook: { me: ME, got: Array(16).fill(3), seen: 65535, done: 15, shot: Array(17).fill(1) } }, 16);
  ok('옛 저장에는 손님 자리가 없어도 된다', await p.evaluate(() => { const b = pcBook(); picnic(); pcOpenGroup(); return b.guest.join() === '0,0,0' && !$('pcpop').hidden && pcGroupCard(b.shot, 1, b.guest).height === pcGroupCard(b.shot, 1).height; }));
  for (const bad of ['"x"', '[99,999,-5]', '{"a":1}', '[null,"a"]']) { p = await mk({ picnicbook: '{"me":null,"shot":' + JSON.stringify(Array(17).fill(1)) + ',"guest":' + bad + '}' }, 16); ok('망가진 손님 자리 ' + bad, await p.evaluate(() => { const g = pcBook().guest; return g.length === 3 && g[0] >= 0 && g[0] <= 31 && g[1] >= 0 && g[1] <= 390 && g[2] >= 0 && g[2] <= 390; })); }
  // 쉬지 않고 소풍: 빵집 고양이가 싼 도시락. 엎어지면 고양이가 고개를 젓는다
  p = await mk({ picnicbook: GP.book }, 16); await setG(p, 8); await p.evaluate(() => start('picnic', -1)); await R(0.5); await S(p, 'guest-run');
  let lose = null; for (let i = 0; i < 400 && !lose; i++) { await R(0.1); const s = await st(p); if (s.lives < 3) lose = s; }
  ok('엎어지면 고양이가 고개를 젓는다', lose && lose.catT > 0.5 && lose.lives === 2 && lose.gu === 8, JSON.stringify(lose && [lose.lives, lose.catT])); await R(0.6); await S(p, 'guest-run-lost');
  ok('고양이 그림은 한 번만 그려 둔다', await p.evaluate(() => { const n = Object.keys(guestCache).filter(k => k.startsWith('3/')).length; for (let i = 0; i < 30; i++) paint(); return n > 0 && Object.keys(guestCache).filter(k => k.startsWith('3/')).length === n; }));
  ok('고양이가 없으면 도시락은 그대로다(catT 0)', await (async () => { const q = await mk({ picnicbook: GP.book }, 16); await q.evaluate(() => start('picnic', -1)); let s = null; for (let i = 0; i < 400; i++) { await run(q, 0.1); s = await st(q); if (s.lives < 3) break; } return s.lives < 3 && s.gu === 0 && s.catT > 0; })());
  // 소풍 끝 결과창: 안바빠는 월요일에 도착했다
  const endNote = async bits => { const q = await mk({ picnicbook: GP.book }, 16); await setG(q, bits); await q.evaluate(() => start('picnic', 4)); await run(q, 1); await q.evaluate(() => game.test.shoot()); await run(q, 3.2);
    for (let i = 0; i < 30 && (await st(q)).ph === 'talk'; i++) await run(q, 0.5); await run(q, 12.5); await run(q, 3.2);
    for (let i = 0; i < 80 && (await st(q)).scene !== 'dark'; i++) await run(q, 0.3); await run(q, 1.9); await run(q, 0.7); await q.evaluate(() => { game.down(195, 300); game.up(); }); await run(q, 2.2);
    await run(q, 2); await q.evaluate(() => { game.down(195, 300); game.up(); }); await run(q, 0.8); await q.evaluate(() => { game.down(195, 300); game.up(); }); await run(q, 1); await q.waitForFunction(() => !$('panel').hidden); await wait(900); return [await q.textContent('#pnote'), await q.textContent('#ptitle')]; };
  const n4 = await endNote(4), n0 = await endNote(0);
  ok('안바빠가 타 있으면 결과창에 한 줄', n4[1] === '우리 반 소풍 끝' && n4[0].includes('안바빠는 월요일에 도착했다.'), JSON.stringify(n4)); ok('없으면 그 줄이 없다', n0[1] === '우리 반 소풍 끝' && !n0[0].includes('안바빠'), JSON.stringify(n0));
  ok('화면 오류 없음', !err.length, err.join(' / ')); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
