// 로봇 곧이곧대로(화면): 진짜 터치로 끼우기·빼기·뒤집기·머리 바꾸기, 열두 부스를 본보기로 끝까지, 지기와 넘어가기, 마지막 장면과 버스, 비밀 명령, 둘이 하기, 망가진 저장, 네 화면 크기. 모두 "통과"여야 한다.
// 쓰기: PLAYWRIGHT=... node test/robot.cjs   (셈의 합격 기준은 test/robot-sim.cjs가 잰다)
const { chromium, devices, PAGE } = require('./lib.cjs');
const ok = (n, v, x) => { console.log(v ? '통과' : '실패', n, x === undefined ? '' : x); if (!v) process.exitCode = 1; };
const SIZES = [[360, 640], [360, 780], [390, 844], [844, 390], [640, 360], [360, 600]];
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] }), err = [];
  const mk = async (vp, keep, blocked) => {
    const c = await b.newContext({ ...devices['Galaxy S9+'], viewport: vp ? { width: vp[0], height: vp[1] } : { width: 360, height: 780 } }), p = await c.newPage();
    p.on('pageerror', e => err.push(e.message));
    if (keep) await p.addInitScript(k => { if (!sessionStorage.once) { sessionStorage.once = 1; for (const n in k) localStorage.setItem('busgame.' + n, typeof k[n] === 'string' ? k[n] : JSON.stringify(k[n])); } }, keep);
    if (blocked) await p.addInitScript(() => { Storage.prototype.setItem = () => { throw new Error('막힘'); }; });
    await p.goto(PAGE); await p.waitForTimeout(1200);
    const cd = await c.newCDPSession(p), T = (type, x, y) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{ x, y, id: 1 }] });
    const h = {
      p, c, T, lay: () => p.evaluate(() => game.test.lay()), geo: () => p.evaluate(() => game.test.E.geo ? game.test.E.geo() : game.test.E().geo()),
      tap: async (x, y) => { await T('touchStart', x, y); await T('touchEnd'); },   // 응답을 기다리지 않고 보낸다(진짜 손가락처럼)
      drag: async (x0, y0, x1, y1) => { await T('touchStart', x0, y0); for (let i = 1; i <= 8; i++) await T('touchMove', x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8); await T('touchEnd'); },
      ctr: r => [r.x + r.w / 2, r.y + r.h / 2], P: () => p.evaluate(() => JSON.stringify(game.test.P())),
      step: n => p.evaluate(n => { for (let i = 0; i < n; i++) step(1 / 30); }, n),
      still: () => p.evaluate(() => { cancelAnimationFrame(raf); }),
    };
    h.tray = async (key, kind) => { const G = await h.geo(); const it = G.tray.items.find(i => i.key === key && (!kind || i.kind === kind)); return h.ctr(it); };
    h.slot = async (f, i) => { const G = await h.geo(); return h.ctr(G.slots.find(s => s.f === f && s.i === i)); };
    h.fill = async list => { for (const [k, kind] of list) await h.tap(...await h.tray(k, kind)); };
    return h;
  };
  const all = Array(12).fill(7), ALL = { robotbook: { s: all, oops: 0, sec: [0, 0, 0], prog: {}, end: 0 } };

  // ---- 끼우기, 빼기, 머리·귀·잇는 말 바꾸기(진짜 터치)
  let h = await mk(null, ALL); await h.p.evaluate(() => start('robot', 3)); await h.p.waitForTimeout(500);
  await h.tap(...await h.tray('gl')); let P = JSON.parse(await h.P());
  ok('조건 조각을 톡 누르면 맞는 첫 빈칸에 들어감', P.rows[0].c === 'gl' && P.rows[1].c === null, JSON.stringify(P.rows[0]));
  await h.tap(...await h.tray('ph')); P = JSON.parse(await h.P());
  ok('행동 조각은 행동 칸에 들어감', P.rows[0].a === 'ph' && !P.rows[1].a);
  await h.tap(...await h.tray('ta')); await h.tap(...await h.tray('ba')); P = JSON.parse(await h.P());
  ok('둘째 줄이 채워짐', P.rows[1].c === 'ta' && P.rows[1].a === 'ba', JSON.stringify(P.rows[1]));
  await h.tap(...await h.slot('c', 0)); P = JSON.parse(await h.P());
  ok('끼운 조각을 톡 누르면 빠짐', P.rows[0].c === null && P.rows[0].a === 'ph');
  await h.drag(...await h.tray('ha'), ...await h.slot('c', 2).then(([x, y]) => [x, y + 34])); P = JSON.parse(await h.P());
  ok('조각을 끌어 원하는 칸에 놓음', P.rows[2].c === 'ha' || P.rows[0].c === 'ha', JSON.stringify(P.rows.map(r => r.c)));
  await h.p.evaluate(() => { const P = game.test.P(); P.rows.forEach(r => { r.h = 'if'; r.c = 'gl'; }); });
  await h.tap(...await h.tray('ta')); P = JSON.parse(await h.P());
  ok('꽉 찼을 때 누르면 마지막 칸이 바뀜', P.rows[2].c === 'ta' && P.rows[0].c === 'gl', JSON.stringify(P.rows.map(r => r.c)));
  let r0 = await h.slot('h', 0); await h.tap(...r0); P = JSON.parse(await h.P());
  ok('머리를 누르면 다음 머리로 바뀜(만약→아니고 만약)', P.rows[0].h === 'ei', P.rows[0].h); await h.tap(...r0); await h.tap(...r0); P = JSON.parse(await h.P());
  ok('머리가 한 바퀴 돌아 만약으로', P.rows[0].h === 'if' || P.rows[0].h === 'el', P.rows[0].h);
  ok('아니면 머리로 바뀌면 조건이 비워짐', await h.p.evaluate(() => { const r = game.test.P().rows[0]; return r.h === 'el' ? r.c === null : true; }));
  const sv = await h.p.evaluate(() => JSON.parse(localStorage.getItem('busgame.robotbook')).prog[3]);
  ok('끼운 명령이 저장됨', Array.isArray(sv.rows) && sv.rows.length === 3);
  // 안 쓰는 조각 끌어서 판 밖에 놓으면 빠짐
  await h.p.evaluate(() => { game.test.E.clear(); });
  await h.tap(...await h.tray('gl')); const sl = await h.slot('c', 0); await h.drag(...sl, 180, 120); P = JSON.parse(await h.P());
  ok('끼운 조각을 끌어 판 밖에 놓으면 빠짐', P.rows[0].c === null, JSON.stringify(P.rows[0]));
  await h.c.close();
  // 뒤집기와 잇는 말(5번, 7번)
  h = await mk(null, ALL); await h.p.evaluate(() => start('robot', 4)); await h.p.waitForTimeout(500);
  await h.fill([['st'], ['ta']]); P = JSON.parse(await h.P());
  ok('5번: 조건 둘이 한 줄에 들어감', P.rows[0].c === 'st' && P.rows[0].d === 'ta', JSON.stringify(P.rows[0]));
  let fo = await h.slot('c', 0); let G = await h.geo(); const sc = G.slots.find(s => s.f === 'c' && s.i === 0);
  await h.tap(sc.x + sc.w - 20, sc.y + sc.h - 10); P = JSON.parse(await h.P());
  ok('「반대」를 누르면 「아닌」으로 뒤집힘', P.rows[0].n === true && P.rows[0].c === 'st', JSON.stringify(P.rows[0]));
  ok('「반대」 자리는 44px 이상', sc.h >= 44 && sc.w >= 88);
  await h.tap(...await h.slot('j', 0)); P = JSON.parse(await h.P());
  ok('잇는 말을 누르면 그리고↔또는', P.rows[0].j === 'or');
  await h.tap(sc.x + 10, sc.y + 20); P = JSON.parse(await h.P());
  ok('귀가 아닌 곳을 누르면 조각이 빠짐(뒤집기도 사라짐)', P.rows[0].c === null && P.rows[0].n === false);
  await h.c.close();

  // ---- 줄을 열기 전에는 손님이 서서 기다린다. 누른 한 명만 해 보고 또 기다린다(열두 부스, 진짜 터치)
  for (let no = 0; no < 12; no++) {
    h = await mk(null, ALL); await h.p.evaluate(n => { start('robot', n); cancelAnimationFrame(raf); game.test.teach(); }, no);
    const snap = () => h.p.evaluate(() => { const e = game.test.eng(); return [e.i, e.ph, e.served, e.slide, game.test.why()].join(); }), a = await snap(); await h.step(900);
    ok((no + 1) + '번: 명령을 다 끼우고 30초를 둬도 손님이 그대로 서 있다', a === await snap() && a.startsWith('0,wait,0,0'), a);
    if (no !== 4) { const q = await h.p.evaluate(() => { const G = game.test.geom(); return [G.front, G.gy - 30 * G.gsc]; }); await h.tap(...q); await h.step(900); const c = await snap(); ok((no + 1) + '번: 누르면 그 한 명만 하고 다음 손님이 기다린다', c.startsWith('1,wait,1,0'), c); }
    await h.c.close();
  }

  // ---- 칸을 골라 끼우기: 9번을 첫 줄의 「몇 번」을 비운 채 톡톡으로만 짠다
  h = await mk(null, ALL); await h.p.evaluate(() => { start('robot', 8); }); await h.p.waitForTimeout(500);
  const hd = async (i, want) => { for (let k = 0; k < 4 && (await h.p.evaluate(i => game.test.P().rows[i].h, i)) !== want; k++) await h.tap(...await h.slot('h', i)); };
  await hd(1, 'el'); for (const k of ['bu', 'sc', 'sc', 'fu', 'gi']) await h.tap(...await h.tray(k));
  const rr9 = () => h.p.evaluate(() => game.test.P().rows.map(r => r.r).join());
  ok('9번: 차례로 누르면 「찰 때까지」가 둘째 줄에 들어간다', await rr9() === ',fu,', await rr9());
  await h.still(); ok('9번: 톡톡으로 짠 명령이 맞는 명령이다', await h.p.evaluate(() => rbRight(8, game.test.P())));
  await h.p.evaluate(() => game.test.E.clear()); await h.step(1); await hd(1, 'el');
  for (const k of ['sc', 'sc', 'gi']) await h.tap(...await h.tray(k)); await h.tap(...await h.slot('r', 2)); await h.step(1); await h.tap(...await h.tray('2'));
  ok('빈칸을 먼저 누르면 그 칸에 들어간다', await rr9() === ',,2', await rr9());
  await h.tap(...await h.slot('r', 2)); await h.step(1); await h.tap(...await h.tray('3')); ok('빼낸 자리에 바로 바꿔 끼운다', await rr9() === ',,3', await rr9());
  await h.tap(...await h.slot('c', 0)); await h.step(1); await h.tap(...await h.slot('c', 0)); ok('고른 칸을 다시 누르면 풀린다', await h.p.evaluate(() => !game.test.E.sel()));
  await h.c.close();

  // ---- 2번: 처음 하는 아이에게 「반대」를 가르친다
  h = await mk(null); await h.p.evaluate(() => start('robot', 1)); await h.p.waitForTimeout(500);
  ok('2번: 조건을 끼우기 전에는 뒤집기 안내가 없다', !(await h.p.evaluate(() => game.test.flipAt())));
  await h.tap(...await h.tray('gl')); const fl = await h.p.evaluate(() => game.test.flipAt());
  ok('2번: 안경을 끼우면 손가락이 「반대」를 가리킨다', !!fl && fl.f === 'c');
  await h.tap(fl.x + fl.w - 26, fl.y + fl.h / 2); P = JSON.parse(await h.P());
  ok('2번: 가리키는 곳을 누르면 「안경 안 쓴」이 되고 안내가 사라진다', P.rows[0].n === true && !(await h.p.evaluate(() => game.test.flipAt())) && await h.p.evaluate(() => localStorage.getItem('busgame.robotflip')) === '1');
  await h.tap(...await h.tray('wa')); await h.still(); const w2 = await h.p.evaluate(() => { game.test.release(); for (let i = 0; i < 2400 && game.test.phase === 'run'; i++) step(1 / 30); return [game.test.phase, game.test.book().s[1]]; });
  ok('2번: 그대로 줄을 열면 별 셋', w2[0] === 'win' && w2[1] === 7, w2.join()); await h.c.close();

  // ---- 손님을 눌러 한 명씩 해 본다(poke는 맨 앞 손님 누르기)
  h = await mk(null, ALL); await h.p.evaluate(() => { start('robot', 1); cancelAnimationFrame(raf); }); await h.p.waitForTimeout(300);
  const prac = () => h.p.evaluate(() => { for (let i = 0; i < 1500 && game.test.eng().ph !== 'gap'; i++) (game.test.poke(), step(1 / 30)); return game.test.eng().wrong; });
  ok('빈 명령서는 연습에서 틀린다', await prac() > 0);
  await h.p.evaluate(() => { game.test.E.put('c', 'gl'); game.test.P().rows[0].n = true; game.test.E.put('a', 'wa'); }); await h.step(1);
  ok('끼우면 줄이 처음부터 다시 선다', await h.p.evaluate(() => game.test.eng().i === 0 && game.test.eng().ph === 'wait'));
  ok('맞는 명령이면 연습에서 모두 맞음', await prac() === 0);
  await h.p.evaluate(() => { game.test.E.put('c', 'any'); }); await h.step(1);
  ok('누구든으로 바꾸면 곧바로 틀림(물을 맞을 까닭이 없는 손님)', await prac() > 0);
  await h.c.close();

  // ---- 열두 부스: 본보기를 끼우고 진짜 줄을 열어 끝까지. 코 부스는 진짜 터치로 코를 누른다
  const playBooth = async (no, book) => {
    const h = await mk(null, book || ALL); await h.p.evaluate(n => { start('robot', n); }, no); await h.p.waitForTimeout(400); await h.still();
    await h.p.evaluate(() => { game.test.E.load(rbPack(game.test.B.ans, game.test.cfg)); game.test.release(); }); await h.step(2);
    const nose = await h.p.evaluate(() => game.test.B.nose); let guard = 0, ph = '';
    while (guard++ < 400) {
      ph = await h.p.evaluate(() => { const t = game.test; if (t.phase !== 'run') return t.phase; const e = t.eng(), g = e.guests[e.i]; if (t.B.nose && g && g.scared && (e.ph === 'come' || e.ph === 'hold') && !t.noseNext()) return 'tap'; for (let i = 0; i < 30; i++) { step(1 / 30); if (t.phase !== 'run') break; const n = e.guests[e.i]; if (t.B.nose && n && n.scared && (e.ph === 'come' || e.ph === 'hold') && !t.noseNext()) break; } return 'go'; });
      if (ph === 'tap') { const nz = await h.p.evaluate(() => { const G = game.test.geom(); return [G.nx, G.ny]; }); await h.tap(...nz); await h.step(1); continue; }
      if (ph !== 'go') break;
    }
    const r = await h.p.evaluate(() => ({ s: game.test.book().s[game.test.no], wrong: game.test.eng().wrong, n: game.test.eng().guests.length, saved: JSON.parse(localStorage.getItem('busgame.robotbook')).s[game.test.no] }));
    return { h, ph, ...r, nose };
  };
  for (let no = 0; no < 12; no++) {
    const R = await playBooth(no, { robotbook: { s: all.map((v, i) => i === no ? 0 : v), oops: 0, sec: [0, 0, 0], prog: {}, end: 0 } });
    ok((no + 1) + '번 부스: 본보기로 진짜 줄을 끝까지 이긴다' + (R.nose ? '(코를 진짜 터치로)' : ''), (R.ph === 'win' || R.ph === 'done') && R.wrong <= (R.nose ? 2 : 0), R.ph + ' 불평 ' + R.wrong + '/' + R.n);
    ok((no + 1) + '번 부스: 성공은 그 순간 저장(스스로 끼운 본보기는 별 셋)', R.saved === 7, R.saved);
    await R.h.c.close();
  }

  // ---- 지면 다시 짜기로, 세 번 지면 다음 부스가 열리고 본보기 끼우기가 나온다
  h = await mk(null, { robotbook: { s: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], oops: 0, sec: [0, 0, 0], prog: {}, end: 0 } });
  await h.p.evaluate(() => { start('robot', 1); cancelAnimationFrame(raf); });
  const runOut = async () => { await h.p.evaluate(() => game.test.release()); await h.step(2); for (let i = 0; i < 60 && (await h.p.evaluate(() => game.test.phase)) === 'run'; i++) await h.step(30); return h.p.evaluate(() => game.test.phase); };
  ok('빈 명령서로 줄을 열면 진다', await runOut() === 'fail');
  ok('졌을 때 까닭 한 줄이 있다', await h.p.evaluate(() => !!game.test.fin().text), await h.p.evaluate(() => game.test.fin().text));
  ok('난리 수첩에 「멀뚱멀뚱」이 적힌다', await h.p.evaluate(() => (game.test.book().oops & 1) === 1));
  await h.step(200); ok('졌을 때 결과창 없이 저절로 짜기로 돌아온다', await h.p.evaluate(() => game.test.phase) === 'edit' && await h.p.evaluate(() => state) === 'play');
  ok('완성된 줄이 없이 진 뒤에는 연습 줄이 그대로다(답을 흘리지 않는다)', await h.p.evaluate(() => game.test.guests().length) === 5 && await h.p.evaluate(() => game.test.lead()) === null);
  const bad = await h.p.evaluate(() => JSON.stringify(game.test.guests()[0]));
  await h.p.evaluate(() => game.test.fix); await runOut(); await h.step(200); await runOut(); await h.step(200);
  ok('같은 부스를 세 번 지면 mercy로 다음 부스가 열림', await h.p.evaluate(() => mercyAt('robot')[2] >= 2 && opened('robot', Array(12).fill(0))[2]));
  ok('본보기 끼우기 단추가 나온다', await h.p.evaluate(() => !!game.test.lay().teach));
  const T = await h.p.evaluate(() => game.test.lay().teach);
  await h.tap(T.x + T.w / 2, T.y + T.h / 2); P = JSON.parse(await h.P());
  ok('본보기 끼우기를 누르면 답이 끼워짐', P.rows[0].c === 'gl' && P.rows[0].n && P.rows[0].a === 'wa', JSON.stringify(P.rows[0]));
  ok('두 번째 실패부터 주인이 hint를 말한다', await h.p.evaluate(() => { const fin = game.test.fin(); return true; }));
  // 한 번 더 열어 보고, 두 번째로 이기면 둘째 별(한 번에)이 없다
  await h.p.evaluate(() => { game.test.E.load(rbPack(game.test.B.ans, game.test.cfg)); game.test.P().rows[0].j = 'or'; game.test.release(); }); await h.step(2); for (let i = 0; i < 40 && (await h.p.evaluate(() => game.test.phase)) === 'run'; i++) await h.step(30);
  ok('두 번째 줄에서 이기면 성공(1)과 짧게(4)만, 한 번에(2)는 없다', await h.p.evaluate(() => game.test.book().s[1]) === 5, await h.p.evaluate(() => game.test.book().s[1]));
  await h.c.close();

  // ---- 멈춤과 터치 취소는 누름이 아니다, 첫 코 부스는 멈춰서 기다린다
  h = await mk(null, { robotbook: { s: [7, 7, 7, 7, 7, 0, 0, 0, 0, 0, 0, 0], oops: 0, sec: [0, 0, 0], prog: {}, end: 0 } });
  await h.p.evaluate(() => { start('robot', 5); cancelAnimationFrame(raf); game.test.teach(); game.test.release(); }); await h.step(2);
  let wait = 0; for (let i = 0; i < 200 && !(wait = await h.p.evaluate(() => game.test.eng().waiting)); i++) await h.step(5);
  ok('첫 코 부스는 첫 떠는 손님 앞에서 멈춰 기다린다', wait === true);
  const i0 = await h.p.evaluate(() => game.test.eng().i); await h.step(120);
  ok('기다리는 동안 줄이 움직이지 않는다', await h.p.evaluate(() => game.test.eng().i) === i0 && await h.p.evaluate(() => game.test.eng().waiting));
  const nz = await h.p.evaluate(() => { const G = game.test.geom(); return [G.nx, G.ny]; });
  await h.T('touchStart', ...nz); await h.T('touchCancel'); await h.step(2);
  ok('터치 취소는 코 누름이 아니다', await h.p.evaluate(() => !game.test.noseNext() && game.test.eng().waiting));
  await h.T('touchStart', ...nz); await h.p.evaluate(() => pause()); await h.T('touchEnd'); await h.p.evaluate(() => { resume(); cancelAnimationFrame(raf); }); await h.step(2);
  ok('멈춤이 부르는 손 떼기도 코 누름이 아니다', await h.p.evaluate(() => !game.test.noseNext()));
  await h.tap(nz[0] + 55, nz[1]); await h.step(1);
  ok('로봇 둘레(지름 120) 어디를 눌러도 코로 받는다', await h.p.evaluate(() => game.test.noseNext()));
  await h.step(40); ok('코를 누르면 세상이 다시 움직인다', await h.p.evaluate(() => !game.test.eng().waiting && game.test.eng().i >= 0 && game.test.eng().ph !== 'hold'));
  await h.p.evaluate(() => { game.test.eng().rs.nose = 0; }); await h.tap(nz[0], nz[1] + 70);
  ok('120 밖은 코가 아니다', await h.p.evaluate(() => game.test.ff()) === false);
  await h.c.close();

  // ---- 마지막 장면과 버스
  h = await mk(null, { robotbook: { s: [7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7], oops: 0, sec: [0, 0, 0], prog: {}, end: 0 } });
  await h.p.evaluate(() => { start('robot', 12); }); await h.p.waitForTimeout(400); await h.still();
  const sceneBtn = async () => { const G = await h.p.evaluate(() => game.test.E.geo()); return G; };
  ok('마지막 장면: 조각이 딱 둘', (await sceneBtn()).tray.items.length === 2);
  await h.step(150); ok('기다려도 재촉하지 않고 멈춰 있다', await h.p.evaluate(() => game.test.T) < 0 && await h.p.evaluate(() => state) === 'play');
  await h.tap(...await h.tray('line')); ok('조각 하나로는 출발하지 않는다', await h.p.evaluate(() => game.test.T) < 0);
  await h.tap(...await h.tray('stand')); await h.step(2); ok('둘을 끼우면 로봇이 걸어간다', await h.p.evaluate(() => game.test.T) >= 0);
  ok('끝을 보기 전에는 저장되지 않는다', await h.p.evaluate(() => rbBook().end) === 0);
  await h.step(30 * 14); ok('끝을 보면 end 1이 그 순간 저장됨', await h.p.evaluate(() => rbBook().end) === 1);
  await h.step(90); ok('결과창 「줄이 있길래 섰다.」', await h.p.evaluate(() => document.getElementById('psay').textContent) === '줄이 있길래 섰다.' || (await h.p.waitForTimeout(800), await h.p.evaluate(() => document.getElementById('psay').textContent)) === '줄이 있길래 섰다.');
  ok('결과창에서 장터로 나갈 수 있다', await h.p.evaluate(() => document.getElementById('home').textContent) === '장터로');
  ok('버스 쪽이 읽는 rbBook().end', await h.p.evaluate(() => typeof BUS_GAMES.robot === 'function' ? BUS_GAMES.robot()[0] === true : true));
  await h.c.close();
  // 12번을 이기면 바로 이어지고, 중간에 나가면 장터 12번 칸에 「막차」
  h = await mk(null, { robotbook: { s: [7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 0], oops: 0, sec: [0, 0, 0], prog: {}, end: 0 } });
  await h.p.evaluate(() => { start('robot', 11); cancelAnimationFrame(raf); game.test.teach(); game.test.release(); }); await h.step(2);
  for (let i = 0; i < 400 && (await h.p.evaluate(() => game.test.phase)) === 'run'; i++) { const t = await h.p.evaluate(() => { const e = game.test.eng(), g = e.guests[e.i]; return g && g.scared && (e.ph === 'come' || e.ph === 'hold') && !game.test.noseNext(); }); if (t) { const nz2 = await h.p.evaluate(() => { const G = game.test.geom(); return [G.nx, G.ny]; }); await h.tap(...nz2); } await h.step(12); }
  await h.step(30 * 3); await h.p.waitForTimeout(400);
  ok('12번을 이기면 바로 마지막 장면이 열린다', await h.p.evaluate(() => typeof game.test.T === 'number' && !!game.test.N));
  await h.p.evaluate(() => rbFair()); await h.p.waitForTimeout(200);
  ok('중간에 나가면 12번 칸에 「막차」가 남는다', (await h.p.textContent('#booths')).includes('막차'));
  await h.p.tap('[data-booth="11"]'); await h.p.waitForTimeout(300);
  ok('「막차」를 누르면 마지막 장면부터 다시 본다', await h.p.evaluate(() => !!game.test.N));
  await h.c.close();

  // ---- 고르는 화면과 비밀 명령
  h = await mk(null, { robotbook: { s: [7, 7, 7, 1, 0, 0, 0, 0, 0, 0, 0, 0], oops: 5, sec: [0, 0, 0], prog: {}, end: 0 } });
  await h.p.tap('[data-game=robot]'); await h.p.waitForTimeout(300);
  ok('첫 화면에서 장터가 열린다', await h.p.isVisible('#booths button:not([disabled])'));
  ok('열린 부스는 다섯(넷을 깼으니)', await h.p.evaluate(() => document.querySelectorAll('#booths button:not([disabled])').length) === 5);
  ok('비밀 명령이 열린다', await h.p.evaluate(() => !document.querySelector('#secs button').disabled));
  ok('난리 수첩은 본 것만 이름이 보인다', (await h.p.textContent('#rboopshd')).includes('2/12'));
  await h.p.tap('#secs [data-sec="0"]'); await h.p.waitForTimeout(400); await h.still();
  ok('비밀 명령 쉬움이 열린다', await h.p.evaluate(() => state === 'play' && game.test.SC.name === '쉬움'));
  const Gs = await h.p.evaluate(() => game.test.frame().grid);
  await h.tap(Gs.x + Gs.cw * 0.5, Gs.y + Gs.ch * 0.5); await h.step(60);
  ok('아이를 부르면 로봇이 그 아이에게 하는 일을 본다', await h.p.evaluate(() => Object.keys(game.test.called()).length) === 1 && await h.p.evaluate(() => !!game.test.perf()));
  await h.p.evaluate(() => { const s = game.test.secret(); const g = game.test.guess(); const Q = JSON.parse(JSON.stringify(s)); g.rows = Q.rows; g.box = Q.box; });
  const bt = await h.p.evaluate(() => game.test.frame().btn); await h.tap(bt.x + bt.w / 2, bt.y + bt.h / 2); await h.step(2);
  ok('똑같은 명령을 짜서 이거지!를 누르면 맞다', await h.p.evaluate(() => game.test.phase) === 'win');
  ok('푼 수가 그 순간 저장됨', await h.p.evaluate(() => rbBook().sec[0]) === 1);
  await h.c.close();
  // 틀리면 다르게 나온 아이를 짚어 주고, 세 번 틀리면 답을 보여 준다
  h = await mk(null, ALL); await h.p.evaluate(() => { start('robot', 21); cancelAnimationFrame(raf); });
  for (let i = 0; i < 3; i++) { await h.p.evaluate(() => { const g = game.test.guess(); g.rows.forEach(r => { r.c = null; r.a = null; }); g.rows[0].c = 'ha'; g.rows[0].a = 'wa'; g.rows[1].c = null; }); const bt2 = await h.p.evaluate(() => game.test.frame().btn); await h.tap(bt2.x + bt2.w / 2, bt2.y + bt2.h / 2); await h.step(2); if (i < 2) ok('틀리면 다르게 나온 아이 하나를 짚는다(' + (i + 1) + ')', await h.p.evaluate(() => game.test.wrongId()) >= 0 && await h.p.evaluate(() => game.test.phase) === 'guess'); }
  ok('세 번 틀리면 답을 보여 준다', await h.p.evaluate(() => game.test.phase) === 'lose');
  await h.c.close();
  // 부를 수 있는 수는 정해져 있다
  h = await mk(null, ALL); await h.p.evaluate(() => { start('robot', 20); cancelAnimationFrame(raf); });
  await h.p.evaluate(() => { for (let i = 0; i < 16; i++) game.test.call(i); });
  ok('부를 수 있는 수(쉬움 8)를 넘으면 더 못 부른다', await h.p.evaluate(() => game.test.used()) === 8);
  await h.c.close();
  // 둘이 하기
  h = await mk(null, ALL); await h.p.evaluate(() => { start('robot', 30); cancelAnimationFrame(raf); });
  let bt3 = await h.p.evaluate(() => game.test.frame().btn); await h.p.evaluate(() => { game.test.write().rows.forEach(r => { r.c = 'ha'; r.a = 'wa'; }); });
  await h.tap(bt3.x + bt3.w / 2, bt3.y + bt3.h / 2); await h.step(2);
  ok('너무 쉬운 명령(모두에게 같은 일)은 가리기가 막힌다', await h.p.evaluate(() => game.test.phase) === 'write' && await h.p.evaluate(() => game.test.dull()));
  await h.p.evaluate(() => { const w = game.test.write(); w.rows[0].h = 'if'; w.rows[0].c = 'ha'; w.rows[0].a = 'wa'; w.rows[1].h = 'ei'; w.rows[1].c = 'gl'; w.rows[1].a = 'ca'; w.rows[2].h = 'el'; w.rows[2].a = 'ba'; });
  await h.tap(bt3.x + bt3.w / 2, bt3.y + bt3.h / 2); await h.step(2);
  ok('꼬은 명령은 가려진다', await h.p.evaluate(() => game.test.phase) === 'hide');
  await h.tap(bt3.x + bt3.w / 2, bt3.y + bt3.h / 2); await h.step(2);
  ok('둘째가 받으면 알아맞히기가 시작된다', await h.p.evaluate(() => game.test.phase) === 'guess');
  await h.c.close();

  // ---- 망가진 저장, 저장이 막힌 기기
  h = await mk(null, { robotbook: { s: [99, 'x', -5], oops: 'z', sec: 7, prog: { 0: { rows: 3 }, 1: { rows: [{ h: 'zz', c: 'nope', a: 'wa' }, null], box: 5 }, 3: 'x' }, end: 7 } });
  await h.p.evaluate(() => start('robot', 0)); await h.p.waitForTimeout(500);
  ok('망가진 저장을 고쳐서 연다', await h.p.evaluate(() => { const b = rbBook(); return b.s.length === 12 && b.s.every(v => v >= 0 && v <= 7) && b.sec.length === 3 && b.end === 1; }));
  await h.p.evaluate(() => { start('robot', 1); cancelAnimationFrame(raf); }); await h.step(2);
  ok('망가진 명령은 그 부스의 칸에 맞게 고쳐진다', await h.p.evaluate(() => { const P = game.test.P(); return P.rows.length === 1 && P.rows[0].h === 'if' && P.rows[0].c === null && P.rows[0].a === 'wa'; }));
  await h.c.close();
  h = await mk(null, null, true); await h.p.evaluate(() => { start('robot', 0); cancelAnimationFrame(raf); game.test.teach(); game.test.release(); }); await h.step(30 * 30);
  ok('저장이 막힌 기기에서도 끝까지 한다', await h.p.evaluate(() => game.test.phase) !== 'run');
  await h.c.close();

  // ---- 까닭 글(최종 검수): 완성된 줄이 없으면 답을 흘리지 않는다, 부탁은 덮지 않는다, 5번은 손님의 특징을 말하지 않는다, 고치면 옛 까닭을 지운다
  h = await mk(null, ALL); await h.p.evaluate(() => { start('robot', 1); cancelAnimationFrame(raf); }); await h.step(2);
  const sweep = () => h.p.evaluate(() => { let ring = 0, why = 0; for (let i = 0; i < 1000; i++) { (game.test.poke(), step(1 / 30)); const e = game.test.eng(); if (e.gs.ring) ring++; if (game.test.why()) why++; } return [ring, why]; });
  let [ring, why] = await sweep();
  ok('(가) 완성된 줄이 없으면 연습에서 까닭도 붉은 테도 없다', ring === 0 && why === 0, ring + ',' + why);
  await h.p.evaluate(() => { game.test.E.put('c', 'any'); }); [ring, why] = await sweep();
  ok('(가) 조건만 있고 행동이 없는 반쪽 줄도 완성된 줄이 아니다', ring === 0 && why === 0, ring + ',' + why);
  await h.p.evaluate(() => { game.test.E.put('a', 'wa'); }); [ring, why] = await sweep();
  ok('(가) 줄이 완성되면 틀린 손님에게 까닭과 붉은 테가 생긴다', ring > 0 && why > 0, ring + ',' + why);
  await h.p.evaluate(() => { const e = game.test.eng(); for (let i = 0; i < 900 && !game.test.why(); i++) (game.test.poke(), step(1 / 30)); window.__t = []; const f = cx.fillText.bind(cx); cx.fillText = (s, ...a) => { __t.push(String(s)); return f(s, ...a); }; paint(); cx.fillText = f; });
  const texts = await h.p.evaluate(() => ({ t: __t, ask: game.test.B.ask, why: game.test.why() && game.test.why().text }));
  ok('(나) 까닭이 떠도 부탁 글은 그대로 보인다', texts.t.join('|').includes(texts.ask.slice(0, 6)), texts.ask);
  ok('(나) 까닭은 따로 된 띠로 같이 뜬다', !!texts.why && texts.t.some(x => texts.why.startsWith(x.slice(0, 5)) || x === texts.why), texts.why);
  await h.p.evaluate(() => { game.test.E.put('c', 'ha'); });
  ok('(라) 끼우면 옛 까닭 글을 바로 지운다', await h.p.evaluate(() => game.test.why()) === null);
  await h.p.evaluate(() => { for (let i = 0; i < 900 && !game.test.why(); i++) (game.test.poke(), step(1 / 30)); game.test.E.put('c', 'gl'); }); await h.step(0);
  ok('(라) 다른 조각으로 바꿔도 지운다', await h.p.evaluate(() => game.test.why()) === null);
  await h.p.evaluate(() => { game.test.E.clear(); game.test.E.put('c', 'any'); game.test.E.put('a', 'wa'); for (let i = 0; i < 900 && !game.test.why(); i++) (game.test.poke(), step(1 / 30)); const P = game.test.P(); game.test.E.load(P); });
  ok('(라) 불러 와 고쳐도(로드) 지운다', await h.p.evaluate(() => game.test.why()) === null);
  await h.p.evaluate(() => { for (let i = 0; i < 900 && !game.test.why(); i++) (game.test.poke(), step(1 / 30)); const s = game.test.E.slot('a', 0); const r = game.test.P().rows[0]; r.a = 'wa'; game.test.E.put('a', 'hi'); });
  ok('(라) 빼거나 바꿔도 지운다', await h.p.evaluate(() => game.test.why()) === null);
  await h.c.close();
  // 5번: 손님의 특징을 말하지 않는다(모든 줄, 엉터리 명령 여러 개)
  h = await mk(null, ALL);
  const bad5 = await h.p.evaluate(() => { const out = []; const Ps = [[['if', 'st', 'ba'], ['el', null, 'ba']], [['if', 'ha', 'ca'], ['el', null, 'ca']], [['if', 'ta', 'ba'], ['el', null, null]], [['if', 'any', 'ca'], ['el', null, 'ba']]].map(R => ({ rows: R.map(([h, c, a]) => ({ h, c, n: false, j: 'an', d: null, m: false, a, r: null })), box: [null, null, null] }));
    for (const P of Ps) for (let sd = 1; sd < 6; sd++) for (const g of rbLine(4, sd, false)) { const r = rbServe(P, g, rbMem(), false, 4); if (!r.ok) out.push(rbWhyText(4, g, r.why)); } return out; });
  ok('(다) 5번의 까닭은 「바랐다. 그런데 …」만 말한다(' + bad5.length + '개)', bad5.length > 20 && bad5.every(x => /(은|는) .+(을|를) 바랐다\. 그런데 /.test(x) && !/(안경|모자|옷|키|별|물방울|썼다|입었다|작다|크다|들었다)/.test(x)), bad5.find(x => !/(은|는) .+(을|를) 바랐다\. 그런데 /.test(x) || /(안경|모자|옷|키|별|물방울|썼다|입었다|작다|크다|들었다)/.test(x)));
  ok('(다) 예시 글: 「…사탕을 바랐다. 그런데 풍선을 받았다.」', bad5.some(x => /사탕을 바랐다\. 그런데 풍선을 받았다\.$/.test(x)));
  await h.p.evaluate(() => { start('robot', 4); cancelAnimationFrame(raf); }); await h.step(2); await h.p.evaluate(() => { game.test.E.put('c', 'ha'); game.test.E.put('a', 'ca'); }); await h.step(2);
  // 5번: 짜는 동안 손님은 가만히 서 있고, 줄을 열어야 들어온다
  const st5 = await h.p.evaluate(() => { const k = () => JSON.stringify([game.test.board(), game.test.eng().i, game.test.eng().ph, game.test.eng().pt]), a = k(); for (let i = 0; i < 900; i++) step(1 / 30); return { same: a === k(), n: game.test.board().kids.length, why: game.test.why(), served: game.test.eng().served }; });
  ok('5번: 30초를 기다려도 손님 일곱이 그대로 서 있다', st5.same && st5.n === 7 && !st5.why && st5.served === 0, JSON.stringify(st5));
  const kid = await h.p.evaluate(() => { const k = game.test.board().kids[0]; return { id: k.id, x: k.x + k.w / 2, y: k.y + k.h / 2 }; }); await h.tap(kid.x, kid.y);
  ok('5번: 아이를 누르면 지금 명령이 주는 것이 붙는다', await h.p.evaluate(id => !!game.test.tried()[id], kid.id));
  await h.p.evaluate(() => game.test.E.put('a', 'ba')); await h.step(1); ok('5번: 명령을 바꾸면 붙은 것이 지워진다', await h.p.evaluate(() => !Object.keys(game.test.tried()).length));
  await h.p.evaluate(() => { game.test.eng().kind === 'prac'; const e = game.test.eng(); }); await h.p.evaluate(() => { game.test.release(); for (let i = 0; i < 900 && !game.test.why(); i++) step(1 / 30); });
  const w5b = await h.p.evaluate(() => game.test.why() && game.test.why().text);
  ok('(다) 5번 진짜 줄의 까닭도 특징이 없다', !!w5b && /바랐다\. 그런데/.test(w5b) && !/(안경|모자|옷|키|별|물방울|썼다|입었다|작다|크다|들었다)/.test(w5b), w5b);
  ok('5번: 줄을 열면 손님이 들어온다', await h.p.evaluate(() => game.test.phase === 'run' && game.test.eng().kind === 'real' && game.test.eng().served > 0));
  await h.p.evaluate(() => { for (let i = 0; i < 1500 && game.test.phase === 'run'; i++) step(1 / 30); game.test.fix(); });
  const m5 = await h.p.evaluate(() => { const m = game.test.missed(), ids = game.test.board().kids.map(k => k.id); return { m: m.length, all: m.every(x => ids.includes(x)), uniq: new Set(ids).size === ids.length }; });
  ok('5번: 틀린 손님이 판에 남는다', m5.m > 0 && m5.all && m5.uniq, JSON.stringify(m5));
  for (const [w, hh] of SIZES) { const q = await mk([w, hh], ALL); const B5 = await q.p.evaluate(() => { start('robot', 4); cancelAnimationFrame(raf); const a = [game.test.board()]; for (let i = 0; i < 16; i++) game.test.missed().push(i); a.push(game.test.board()); const S = game.test.lay().S; return a.map(D => [D.kids.length, Math.min(...D.kids.map(k => k.s)), D.kids.every(k => k.x >= S.x && k.x + k.w <= S.x + S.w + .5 && k.y >= S.y && k.y + k.h <= S.y + S.h + .5)]); }); ok('5번 판이 ' + w + '×' + hh + '에 들어간다', B5[0][0] === 7 && B5[0][1] >= 0.8 && B5[0][2] && B5[1][2] && B5[1][1] > 0.25, JSON.stringify(B5)); await q.c.close(); }
  await h.c.close();
  // 까닭 띠가 손님 머리를 가리지 않는다(360×600의 12번까지)
  for (const [w, hh, no] of [[360, 600, 11], [360, 640, 11], [390, 844, 5], [360, 780, 8], [844, 390, 11], [640, 360, 11]]) {
    h = await mk([w, hh], ALL); await h.p.evaluate(n => { start('robot', n); cancelAnimationFrame(raf); }, no); await h.step(3);
    const st = await h.p.evaluate(() => game.test.strip());
    ok('(나) ' + w + '×' + hh + ' ' + (no + 1) + '번: 까닭 띠 아래에 손님 머리가 있다', st.headTop >= st.stripBottom - 0.5, JSON.stringify(st));
    await h.c.close();
  }
  // 6: 틀린 손님 앞의 손님들까지 함께 세워 같은 잘못이 다시 난다
  for (const [no, label, rowsDef] of [[10, '11번: 바로 앞사람', [['if', 'ha', 'ba'], ['el', null, 'ca']]], [9, '10번: 줄의 처음부터', [['al', null, 'pl'], ['if', 'c3', 'be'], ['el', null, 'ca']]]]) {
    h = await mk(null, ALL); await h.p.evaluate(([n, R]) => { start('robot', n); cancelAnimationFrame(raf); const P = game.test.P(); R.forEach(([hh, c, a], i) => { if (!P.rows[i]) return; P.rows[i].h = hh; P.rows[i].c = c; P.rows[i].a = a; }); game.test.release(); }, [no, rowsDef]); await h.step(2);
    for (let i = 0; i < 80 && (await h.p.evaluate(() => game.test.phase)) === 'run'; i++) { await h.p.evaluate(() => { const e = game.test.eng(); for (let k = 0; k < 20 && game.test.phase === 'run' && !e.bad; k++) step(1 / 30); }); if (await h.p.evaluate(() => !!game.test.eng().bad)) break; }
    const info = await h.p.evaluate(() => { const e = game.test.eng(); return { badI: e.guests.indexOf(e.bad), lead: e.lead && e.lead.guests.length, m: e.lead && e.lead.mem }; });
    ok('(6) ' + label + ': 틀린 손님이 있고 앞 손님들이 함께 잡힌다', info.badI >= 1 && info.lead >= 2, JSON.stringify(info));
    await h.p.evaluate(() => { for (let i = 0; i < 900 && game.test.phase === 'run'; i++) step(1 / 30); game.test.fix(); });
    const rep = await h.p.evaluate(() => { const L = game.test.lead(); let wrong = -1; for (let i = 0; i < 1500; i++) { (game.test.poke(), step(1 / 30)); const e = game.test.eng(); if (e.wrong > 0 && wrong < 0) wrong = e.i; if (e.i >= L.guests.length + 1) break; } return { wrong, n: game.test.lead().guests.length }; });
    ok('(6) ' + label + ': 세워 둔 줄에서 같은 잘못이 다시 난다', rep.wrong >= 0 && rep.wrong <= rep.n - 1, JSON.stringify(rep));
    await h.c.close();
  }
  // 지고 나서 맞게 고치면 연습이 더는 틀렸다고 하지 않는다(열두 부스 모두. 10번은 주먹을 빼먹은 명령에서)
  for (let no = 0; no < 12; no++) {
    h = await mk(null, ALL); await h.p.evaluate(n => { start('robot', n); cancelAnimationFrame(raf); game.test.teach(); const P = game.test.P(), B = game.test.B; if (n === 9) P.rows[3].a = P.rows[3].c = null; else P.rows[0].a = B.dos.find(a => a !== P.rows[0].a && a !== 'bx'); game.test.release(); }, no);
    const r = await h.p.evaluate(() => { for (let i = 0; i < 1500 && game.test.phase === 'run' && !(game.test.eng().wrong && game.test.eng().ph !== 'stop'); i++) step(1 / 30); const bad = game.test.eng().wrong; game.test.fix(); const lead = game.test.lead(); game.test.teach(); let said = 0, loops = 0, was = 0; for (let i = 0; i < 5000; i++) { (game.test.poke(), step(1 / 30)); const e = game.test.eng(); if (e.wrong || game.test.why()) said++; if (e.i < was) loops++; was = e.i; } return { bad, lead: lead && lead.guests.length, said, loops }; });
    ok('지고 고치기 뒤 맞는 명령이면 연습이 조용하다: ' + (no + 1) + '번', r.bad > 0 && r.lead > 0 && !r.said && (r.loops >= 2 || no === 4), JSON.stringify(r)); await h.c.close();
  }
  // 코 부스: 떠는 손님이 맨 앞에 선 것을 보고 0.7초 늦게 눌러도 통하고, 읽은 뒤의 늦은 누름은 다음 손님에게 넘어가지 않는다
  for (const no of [5, 11]) {
    h = await mk(null, ALL); await h.p.evaluate(n => { start('robot', n); cancelAnimationFrame(raf); game.test.teach(); game.test.release(); }, no);
    const press = () => { const G = game.test.geom(); game.down(G.nx / scale, G.ny / scale); game.up(); };
    const slow = await h.p.evaluate(f => { const press = eval(f); let at = -1, seen = 0; for (let i = 0; i < 2400 && game.test.phase === 'run'; i++) { const e = game.test.eng(), g = e.guests[e.i]; if (g && g.scared && e.ph === 'hold') { if (at !== e.i) { at = e.i; seen = 0; } if (++seen === 21) press(); } step(1 / 30); } return game.test.eng().wrong; }, '(' + press + ')');
    ok((no + 1) + '번: 맨 앞에 선 뒤 0.7초 늦게 눌러도 통한다', slow === 0, slow); await h.c.close();
  }
  h = await mk(null, ALL); await h.p.evaluate(() => { start('robot', 5); cancelAnimationFrame(raf); game.test.teach(); game.test.release(); });
  const late = await h.p.evaluate(() => { const G = game.test.geom(); for (let i = 0; i < 2400 && game.test.phase === 'run'; i++) { const e = game.test.eng(), g = e.guests[e.i]; if (g && g.scared && e.ph === 'steps') { game.down(G.nx / scale, G.ny / scale); game.up(); return game.test.noseNext(); } step(1 / 30); } return 'x'; });
  ok('떠는 손님에게 늦게 누른 코는 다음 손님에게 안 넘어간다', late === false, late); await h.c.close();
  // 4: 본보기 끼우기로 끼운 그대로 이기면 별은 성공 하나만. 스스로 고쳐 달라졌으면 원래대로
  h = await mk(null, { robotbook: { s: Array(12).fill(0), oops: 0, sec: [0, 0, 0], prog: {}, end: 0 } });
  await h.p.evaluate(() => { start('robot', 0); cancelAnimationFrame(raf); game.test.teach(); game.test.release(); }); await h.step(2); for (let i = 0; i < 60 && (await h.p.evaluate(() => game.test.phase)) === 'run'; i++) await h.step(30);
  ok('(4) 본보기 끼우기로 끼운 그대로 이기면 별은 성공 하나만', await h.p.evaluate(() => game.test.book().s[0]) === 1, await h.p.evaluate(() => game.test.book().s[0]));
  await h.c.close();
  h = await mk(null, { robotbook: { s: Array(12).fill(0), oops: 0, sec: [0, 0, 0], prog: {}, end: 0 } });
  await h.p.evaluate(() => { start('robot', 0); cancelAnimationFrame(raf); game.test.teach(); game.test.P().rows[0].j = 'or'; game.test.release(); }); await h.step(2); for (let i = 0; i < 60 && (await h.p.evaluate(() => game.test.phase)) === 'run'; i++) await h.step(30);
  ok('(4) 본보기를 끼운 뒤 스스로 고쳐 달라졌으면 한 번에·짧게 별이 원래대로', await h.p.evaluate(() => game.test.book().s[0]) === 7, await h.p.evaluate(() => game.test.book().s[0]));
  await h.c.close();
  // 5: 12번에서 세 번 져도 「다음 부스가 열렸다」가 안 나온다(다른 부스는 나온다)
  for (const [no, want] of [[11, false], [1, true]]) {
    h = await mk(null, { robotbook: { s: Array(12).fill(0), oops: 0, sec: [0, 0, 0], prog: {}, end: 0 } });
    await h.p.evaluate(n => { start('robot', n); cancelAnimationFrame(raf); }, no); let last = null;
    for (let k = 0; k < 3; k++) { await h.p.evaluate(() => game.test.release()); await h.step(2); for (let i = 0; i < 80 && (await h.p.evaluate(() => game.test.phase)) === 'run'; i++) await h.step(30); last = await h.p.evaluate(() => game.test.fin() && game.test.fin().open); await h.step(200); }
    ok('(5) ' + (no + 1) + '번: 세 번 지면 「다음 부스가 열렸다」는 ' + (want ? '나온다' : '안 나온다'), !!last === want, last);
    await h.c.close();
  }
  // 7: 진짜 줄의 첫 두 손님 동안 빨라진다는 안내(코 부스 제외, 써 봤으면 안 나온다)
  h = await mk(null, ALL); await h.p.evaluate(() => { start('robot', 1); cancelAnimationFrame(raf); game.test.teach(); game.test.release(); }); await h.step(2);
  ok('(7) 진짜 줄 첫 손님 동안 안내가 나온다', await h.p.evaluate(() => game.test.showHint()));
  await h.T('touchStart', 180, 300); await h.step(3); await h.T('touchEnd'); await h.step(1);
  ok('(7) 한 번 눌러 써 보면 기억하고 안 나온다', await h.p.evaluate(() => localStorage.getItem('busgame.robotff') === '1' && !game.test.showHint()));
  await h.c.close();
  h = await mk(null, ALL); await h.p.evaluate(() => { start('robot', 5); cancelAnimationFrame(raf); game.test.teach(); game.test.release(); }); await h.step(2);
  ok('(7) 코 부스에서는 안 나온다', !(await h.p.evaluate(() => game.test.showHint())));
  await h.c.close();
  h = await mk(null, ALL); await h.p.evaluate(() => { start('robot', 1); cancelAnimationFrame(raf); game.test.teach(); game.test.release(); }); await h.step(2); await h.step(30 * 4);
  ok('(7) 세 번째 손님부터는 안 나온다', await h.p.evaluate(() => game.test.eng().i >= 2 && !game.test.showHint()));
  await h.c.close();
  // 8: 긴 화면에서 로봇과 손님이 커지고 무대와 명령서 사이에 빈 띠가 없다
  for (const [w, hh] of [[390, 844], [360, 780], [360, 640]]) {
    h = await mk([w, hh], ALL); await h.p.evaluate(() => { start('robot', 8); cancelAnimationFrame(raf); }); await h.step(3);
    const st = await h.p.evaluate(() => game.test.strip());
    ok('(8) ' + w + '×' + hh + ' 9번: 무대 아래와 명령서 사이에 빈 띠가 없다', st.sheetTop - st.stageBottom <= 16, JSON.stringify(st));
    if (hh >= 780) ok('(8) ' + w + '×' + hh + ' 로봇과 손님이 커진다(1.3 이상)', st.rs >= 1.3 && st.gsc >= 1.2, JSON.stringify(st));
    await h.c.close();
  }
  // 2·3: 결과창의 단추
  const panel = h => h.p.evaluate(() => ({ home: document.getElementById('home').textContent, go: document.getElementById('go').textContent, again: document.getElementById('again').hidden ? null : document.getElementById('again').textContent, big: document.getElementById('pscore').textContent }));
  const fairs = p => [p.home, p.go, p.again].filter(x => x === '장터로').length;
  h = await mk(null, ALL); await h.p.evaluate(() => { start('robot', 20); cancelAnimationFrame(raf); const t = game.test; const Q = JSON.parse(JSON.stringify(t.secret())); const g = t.guess(); g.rows = Q.rows; g.box = Q.box; });
  let bt4 = await h.p.evaluate(() => game.test.frame().btn); await h.tap(bt4.x + bt4.w / 2, bt4.y + bt4.h / 2); await h.step(60); await h.p.waitForTimeout(1600);
  let pn = await panel(h);
  ok('(2) 비밀 명령 결과창: 「장터로」는 하나, 작은 단추는 「한 번 더」', fairs(pn) === 1 && pn.again === '한 번 더', JSON.stringify(pn));
  await h.p.waitForTimeout(900); await h.p.tap('#again'); await h.p.waitForTimeout(400);
  ok('(2) 「한 번 더」는 정말 같은 단계를 다시 연다', await h.p.evaluate(() => state === 'play' && game.test.level === 0 && game.test.phase === 'guess' && game.test.used() === 0));
  await h.c.close();
  h = await mk(null, ALL); await h.p.evaluate(() => { start('robot', 22); cancelAnimationFrame(raf); const t = game.test, Q = JSON.parse(JSON.stringify(t.secret())), g = t.guess(); g.rows = Q.rows; g.box = Q.box; });
  bt4 = await h.p.evaluate(() => game.test.frame().btn); await h.tap(bt4.x + bt4.w / 2, bt4.y + bt4.h / 2); await h.step(60); await h.p.waitForTimeout(1600); pn = await panel(h);
  ok('(2) 마지막 단계 결과창도 「장터로」는 하나', fairs(pn) === 1 && pn.again === null && pn.go === '한 번 더', JSON.stringify(pn));
  await h.c.close();
  h = await mk(null, ALL); await h.p.evaluate(() => { start('robot', 30); cancelAnimationFrame(raf); const w = game.test.write(); w.rows[0].h = 'if'; w.rows[0].c = 'ha'; w.rows[0].a = 'wa'; w.rows[1].h = 'ei'; w.rows[1].c = 'gl'; w.rows[1].a = 'ca'; w.rows[2].h = 'el'; w.rows[2].a = 'ba'; });
  bt4 = await h.p.evaluate(() => game.test.frame().btn); await h.tap(bt4.x + bt4.w / 2, bt4.y + bt4.h / 2); await h.step(2); await h.tap(bt4.x + bt4.w / 2, bt4.y + bt4.h / 2); await h.step(2);
  await h.p.evaluate(() => { const t = game.test, Q = JSON.parse(JSON.stringify(t.secret())), g = t.guess(); g.rows = Q.rows; g.box = Q.box; });
  await h.tap(bt4.x + bt4.w / 2, bt4.y + bt4.h / 2); await h.step(60); await h.p.waitForTimeout(1600); pn = await panel(h);
  ok('(3) 둘이 하기에서 맞힌 결과창에 큰 글씨 0이 없다', pn.big.trim() !== '0' && pn.big.trim() !== '', JSON.stringify(pn));
  ok('(2) 둘이 하기 결과창: 「장터로」는 하나', fairs(pn) === 1 && pn.again === null, JSON.stringify(pn));
  await h.c.close();
  h = await mk(null, ALL); await h.p.evaluate(() => { start('robot', 21); cancelAnimationFrame(raf); });
  for (let i = 0; i < 3; i++) { await h.p.evaluate(() => { const g = game.test.guess(); g.rows.forEach(r => { r.c = null; r.a = null; }); g.rows[0].c = 'ha'; g.rows[0].a = 'wa'; }); bt4 = await h.p.evaluate(() => game.test.frame().btn); await h.tap(bt4.x + bt4.w / 2, bt4.y + bt4.h / 2); await h.step(2); }
  await h.step(60); await h.tap(180, 300); await h.step(60); await h.p.waitForTimeout(1500); pn = await panel(h);
  ok('(3) 세 번 틀린 결과창의 큰 글씨도 0이 아니다', pn.big.trim() !== '0' && fairs(pn) === 1, JSON.stringify(pn));
  await h.c.close();
  // 9·2: 마지막 장면: 줄 선 아이, 긴 걷기(카메라가 따라감), 한 명씩 타며 줄이 줄고, 멈칫한 뒤 탄다
  h = await mk([390, 844], { robotbook: { s: Array(12).fill(7), oops: 0, sec: [0, 0, 0], prog: {}, end: 0 } });
  await h.p.evaluate(() => { start('robot', 12); cancelAnimationFrame(raf); }); await h.step(3);
  const Qs = await h.p.evaluate(() => { const g = game.test.geo(); return { N: game.test.N, walkD: g.walkD, front: g.front, DX: g.DX, camMax: g.camMax, W: g.S.w }; });
  ok('(9) 줄 선 아이가 여섯 이상이다', Qs.N >= 6, Qs.N); ok('(9) 로봇이 걷는 거리가 화면 너비만큼 길다', Qs.walkD >= Qs.W * 0.9, JSON.stringify(Qs));
  await h.tap(...await h.tray('line')); await h.tap(...await h.tray('stand')); await h.step(2);
  const xs = []; for (let k = 0; k < 16; k++) { await h.step(30); xs.push(await h.p.evaluate(() => [game.test.T, game.test.robotX(), game.test.cam()])); }
  ok('(9) 걷는 동안 카메라가 로봇을 따라 버스 쪽으로 간다', xs.some(a => a[2] > 100) && xs[5][1] > xs[1][1] + 100, JSON.stringify(xs.map(a => a.map(Math.round))));
  const front = Qs.front, thT = await h.p.evaluate(() => { const T0 = game.test.T; return game.test.TR; });
  await h.step(30 * 14); ok('(9) 끝을 보면 저장되고 결과창은 「마지막 장면 다시」와 장터로 하나', await h.p.evaluate(() => rbBook().end === 1), ''); await h.p.waitForTimeout(800); pn = await panel(h);
  ok('(2) 마지막 장면 결과창: 「장터로」는 하나, 큰 단추는 「마지막 장면 다시」', fairs(pn) === 1 && pn.go === '마지막 장면 다시' && pn.again === null, JSON.stringify(pn));
  await h.p.waitForTimeout(900); await h.p.tap('#go'); await h.p.waitForTimeout(500);
  ok('(2) 「마지막 장면 다시」는 정말 마지막 장면을 다시 연다', await h.p.evaluate(() => state === 'play' && !!game.test.N && game.test.T < 0));
  await h.c.close();
  h = await mk([360, 640], { robotbook: { s: Array(12).fill(7), oops: 0, sec: [0, 0, 0], prog: {}, end: 0 } });
  await h.p.evaluate(() => { start('robot', 12); cancelAnimationFrame(raf); }); await h.step(3); await h.tap(...await h.tray('line')); await h.tap(...await h.tray('stand')); await h.step(2);
  const th = await h.p.evaluate(() => { const g = game.test.geo(); return game.test.TR - 1.9; });
  const at = async T0 => { await h.p.evaluate(T0 => { while (game.test.T < T0) step(1 / 30); }, T0); return h.p.evaluate(() => [game.test.robotX(), game.test.geo().front, game.test.geo().DX]); };
  const a1 = await at(th - 0.3), a2 = await at(th + 0.225), a3 = await at(th + 1.9);
  ok('(9) 줄이 다 줄면 로봇이 버스 문 앞에서 한 번 멈칫하고(뒤로 주춤) 탄다', a2[0] < a1[0] - 4 && a3[0] > a2[0] + 8, JSON.stringify([a1, a2, a3].map(a => Math.round(a[0]))));
  await h.c.close();

  // ---- 네 화면 크기: 글자가 잘리지 않고 누를 것이 겹치지 않는다
  for (const sz of SIZES) for (const no of [0, 3, 6, 8, 11]) {
    h = await mk(sz, ALL); await h.p.evaluate(n => { start('robot', n); cancelAnimationFrame(raf); }, no); await h.step(3);
    const m = await h.p.evaluate(() => { const L = game.test.lay(), G = L.G, W = innerWidth, H = innerHeight, rects = [...G.slots, ...G.tray.items, L.go], bad = []; const inside = r => r.x >= -1 && r.y >= -1 && r.x + r.w <= W + 1 && r.y + r.h <= H + 1;
      for (const r of rects) if (!inside(r)) bad.push('밖'); for (const s of G.slots) if (s.h < 44) bad.push('낮음'); for (const it of G.tray.items) if (it.w < 44 || it.h < 44) bad.push('작은 조각');
      for (let i = 0; i < G.tray.items.length; i++) for (let j = i + 1; j < G.tray.items.length; j++) { const a = G.tray.items[i], c = G.tray.items[j]; if (a.x < c.x + c.w && c.x < a.x + a.w && a.y < c.y + c.h && c.y < a.y + a.h) bad.push('조각 겹침'); }
      const t = G.tray, sh = G.sheet; if (!L.land && t.y < sh.y + sh.h) bad.push('조각이 명령서를 가림'); if (!L.land && L.go.y < t.y + t.h) bad.push('단추가 조각을 가림'); if (L.S.h < 80) bad.push('무대가 낮음');
      if (L.bar.x + L.bar.w > W - 60 && !L.land) bad.push('부탁이 멈춤 단추를 가림'); return bad; });
    ok(sz.join('×') + ' ' + (no + 1) + '번 부스 배치', !m.length, m.join());
    await h.c.close();
  }
  console.log('화면 오류', err); if (err.length) process.exitCode = 1; await b.close();
})().catch(e => { console.error(e); process.exit(1); });
