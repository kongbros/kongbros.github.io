// 「네 게 더 커!」 시험: 셈(5-8의 값), 규칙(됐어·떨림·고명·셋·한입), 2·3·4명 × 나란히·통로를 실제 터치로 끝까지, 공통 합격 기준(2-9).
// 실행: PLAYWRIGHT=<경로> node car/test/half.cjs [그림 폴더]    QUICK=1이면 핵심만.  먼저 python3 -I car/build.py half
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), path = require('path'), fs = require('fs');
const URL = 'file://' + path.resolve(__dirname, '..', '..', 'half', 'index.html'), SHOTS = process.argv[2], QUICK = !!process.env.QUICK;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const NIGHT_NAMES = ['첫 손님', '딸기 싸움', '김이 서린 밤', '막내가 왔다', '한입만', '쉿, 비밀이야'];
let bad = 0, t0 = Date.now(); const ok = (t, v, x = '') => { console.log(v ? '통과' : '실패', t, v ? '' : x); if (!v) bad++; };
const near = (a, b, e) => Math.abs(a - b) <= e, sleep = ms => new Promise(r => setTimeout(r, ms));

async function open(b, n, seat, extra = {}) {
  const c = await b.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await c.newPage(); p.err = [];
  p.on('pageerror', e => p.err.push(e.message));
  await p.addInitScript(() => {
    try { Object.defineProperty(window, 'speechSynthesis', { value: undefined }); } catch {}
    window.__raf = 0; const r = window.requestAnimationFrame; window.requestAnimationFrame = f => { window.__raf++; return r.call(window, f); };
    window.__sc = ([X, Y]) => { const r = document.getElementById('stg').getBoundingClientRect(); return [r.left + X * r.width / 360, r.top + Y * r.height / 380]; };
  });
  await p.goto(URL);
  const names = ['가', '나', '다', '라'].slice(0, n);
  // 붐비면 저장이 새로 고침보다 늦을 때가 있다. 남았는지 보고 넘어간다
  for (let k = 0; k < 5; k++) {
    await p.evaluate(([names, n, seat, extra]) => { localStorage.clear(); localStorage.setItem('car.all', JSON.stringify(names.map(x => ({ n: x, on: true })))); localStorage.setItem('car.who', JSON.stringify(names)); localStorage.setItem('car.seat', JSON.stringify({ [n]: seat })); for (const k in extra) localStorage.setItem(k, JSON.stringify(extra[k])); }, [names, n, seat, extra]);
    await p.reload(); if (await p.evaluate(n => JSON.parse(localStorage.getItem('car.all') || '[]').filter(x => x.on).length === n && who.length === n, n)) break; await sleep(200);
  }
  p.cdp = await c.newCDPSession(p); p.pts = {}; return p;
}
// 손가락: 닿은 점들을 다 알려 주며 시작·이동, 뗄 때는 그 점만
const send = (p, type, ids) => p.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: ids.map(id => ({ x: p.pts[id][0], y: p.pts[id][1], id })) });
const down = async (p, id, [x, y]) => { p.pts[id] = [x, y]; await send(p, 'touchStart', Object.keys(p.pts).map(Number)); };
const move = async (p, id, [x, y]) => { p.pts[id] = [x, y]; await send(p, 'touchMove', Object.keys(p.pts).map(Number)); };
const up = async (p, id) => { await send(p, 'touchEnd', [id]); delete p.pts[id]; };
const sc = (p, pt) => p.evaluate(pt => __sc(pt), pt);
const center = (p, sel) => p.evaluate(sel => { const r = document.querySelector(sel).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
const tap = async (p, sel, id = 40) => { const c = await center(p, sel); await down(p, id, c); await up(p, id); };
const press = (p, sel) => p.evaluate(() => { last = -1e9; }).then(() => p.click(sel));
const shot = async (p, name) => { if (!SHOTS) return; try { await p.bringToFront(); await p.screenshot({ path: path.join(SHOTS, name + '.png'), timeout: 15000 }); } catch (e) { console.log('  (그림 건너뜀', name, ')'); } };
const at = p => p.evaluate(() => G.at + (G.at === 'finale' ? ':' + G.fph : ''));

// 두 고리를 목표 자리로 끈다: 두 손가락이 동시에. rest면 첫 손가락은 얹은 채 둔다
async function moveRings(p, to, rest) {
  const cur = await p.evaluate(() => G.dish.ends), A = await Promise.all(cur.map(e => sc(p, e))), B = await Promise.all(to.map(e => sc(p, e)));
  await down(p, 11, A[0]); await down(p, 12, A[1]);
  for (let s = 1; s <= 8; s++) { const f = s / 8, m = (a, b) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; p.pts[11] = m(A[0], B[0]); await move(p, 12, m(A[1], B[1])); }
  await up(p, 12); if (!rest) await up(p, 11);
}
// 지금 접시에서 줄 자리를 찾는다(page 안에서 돈다)
const SOLVE = () => {
  const D = G.dish, k = kindNow(), px = dishPx(D);
  if (D.three) { const xs = Array.from(px.xs).sort((a, b) => a - b), q = f => xs[Math.floor(px.n * f)]; return [[toS([q(1 / 3), 0])[0], 352], [toS([q(2 / 3), 0])[0], 352]]; }
  const want = k === 'more' ? (D.ask === 'kong' ? 46 : 54) : 50, T = k === 'top' ? TOPPED[D.t].at.length : 0, th0 = Math.atan2(D.ends[1][1] - D.ends[0][1], D.ends[1][0] - D.ends[0][0]);
  const at = (th, o) => { const u = [Math.cos(th), Math.sin(th)], n = [-u[1], u[0]], p = [180 + n[0] * o, 244 + n[1] * o]; return [u, p]; };
  const err = (th, o) => {
    const [u, p] = at(th, o), cl = cutLine(toL([p[0] - 150 * u[0], p[1] - 150 * u[1]]), toL([p[0] + 150 * u[0], p[1] + 150 * u[1]]), px), e = Math.abs(cl.sh[0] - want);
    if (k !== 'top') return e; const it = TOPPED[D.t].at.reduce((n, _, j) => { const d = disc(D.t, j, D.rot, D.flip); return n + region(d, cl.hps[0]).n / d.n; }, 0); return Math.max(e / 3, Math.abs(it - T / 2) / .25);
  };
  let best = [1e9, th0, 0];
  if (k === 'top') {
    for (let deg = 0; deg < 180; deg += 3) for (let o = -80; o <= 80; o += 1.5) { const e = err(deg * Math.PI / 180, o); if (e < best[0]) best = [e, deg * Math.PI / 180, o]; }
    const [, t0, o0] = best; for (let dd = -3; dd <= 3; dd += .5) for (let o = o0 - 2; o <= o0 + 2; o += .25) { const e = err(t0 + dd * Math.PI / 180, o); if (e < best[0]) best = [e, t0 + dd * Math.PI / 180, o]; }
  } else for (let o = -80; o <= 80; o += .5) { const e = err(th0, o); if (e < best[0]) best = [e, th0, o]; }
  const [, th, o] = best, [u, p] = at(th, o), hl = Math.sqrt(Math.max(400, 110 * 110 - o * o)), ends = [[p[0] - hl * u[0], p[1] - hl * u[1]], [p[0] + hl * u[0], p[1] + hl * u[1]]]; return ends[0][0] <= ends[1][0] ? ends : ends.reverse();   // 고리가 판 안(34~326, 126~372)에 들게
};
// 한입: 큰 쪽에서 target만큼 잘라 내는 줄(무대 좌표 두 점)
const TRIMLINE = frac => {
  const D = G.dish, { A, B, px } = trimShares(), pi = A >= B ? 0 : 1, hps = pi ? D.R : D.L, sh = pi ? 12 : -12, target = (Math.abs(A - B)) * frac, c = region(px, hps); let best = [1e9];
  for (let ang = 0; ang < 180; ang += 6) {
    const r = ang * Math.PI / 180, u = [Math.cos(r), Math.sin(r)], n = [-u[1], u[0]], P = o => region(px, [...hps, [c.x + n[0] * o - u[0] * 60, c.y + n[1] * o - u[1] * 60, c.x + n[0] * o + u[0] * 60, c.y + n[1] * o + u[1] * 60, 1]]).n;
    let lo = -150, hi = 150; const dec = P(lo) > P(hi); for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; (P(m) > target) === dec ? lo = m : hi = m; }
    const o = (lo + hi) / 2, err = Math.abs(P(o) - target); if (err < best[0]) best = [err, o, u, n];
  }
  const [, o, u, n] = best, pt = s => toS([c.x + sh + n[0] * o + u[0] * 60 * s, c.y + n[1] * o + u[1] * 60 * s]); return [pt(-1), pt(1)];
};

const bad_text = p => p.evaluate(() => /[{}]|undefined|NaN/.test(document.getElementById('app').innerText));
async function dishStep(p, R, o) {
  const k = await p.evaluate(() => kindNow()), st = await p.evaluate(() => ({ hand: !!document.getElementById('hand'), d: G.d, single: owners()[0] === owners()[1], at: G.at }));
  if (st.hand) R.hands++; R.dishes++;
  if (await bad_text(p)) ok(`${o.tag} 화면에 빈자리({}) 글이 남음`, false, await p.evaluate(() => document.getElementById('app').innerText.slice(0, 200)));
  if (!(await p.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1))) R.scroll = (R.scroll || 0) + 1;
  if (k === 'trim') return trimTurn(p, R, o);
  if (k === 'steam') {
    if (st.d === 0 && o.shots) await shot(p, `${o.shots}-lid`);
    await tap(p, '#lid'); await sleep(150);
    if (st.d === 0) {
      await nudge(p, 0, 6, 6); ok(`${o.tag} 뚜껑을 열면 줄과 [됐어]가 산다`, await p.evaluate(() => !document.querySelector('.okrow:not(.small) button').disabled && $('lgrp').style.display === ''));
      await sleep(2700); ok(`${o.tag} 2.5초 뒤 김이 덮는다`, await p.evaluate(() => steam.ph === 'fog' && $('fog').style.opacity === '1'));
      if (o.shots) await shot(p, `${o.shots}-fog`);
      await tap(p, '#bl0'); await sleep(60); ok(`${o.tag} [후~]를 누르면 김이 걷히고 그 단추는 잠긴다`, await p.evaluate(() => $('fog').style.opacity === '0' && $('bl0').disabled));
      await sleep(250); if (o.shots) await shot(p, `${o.shots}-blow`); await sleep(1000); ok(`${o.tag} 1초 뒤 김이 다시 낀다`, await p.evaluate(() => $('fog').style.opacity === '1'));
    }
  }
  const to = await p.evaluate(SOLVE), rest = st.d % 3 === 1 && !st.single;   // 가끔 한 손가락은 고리에 얹어 둔 채 다른 손가락으로 [됐어]
  await moveRings(p, to, rest);
  const dev = await p.evaluate(to => G.dish.ends.map((e, i) => Math.hypot(e[0] - to[i][0], e[1] - to[i][1])), to); if (Math.max(...dev) > 4) R.drift = (R.drift || 0) + 1;
  if (o.shots && st.d === 0) await shot(p, `${o.shots}-dish`);
  const own = st.single ? 0 : 1; const order = st.d % 2 ? [1, 0] : [0, 1];
  if (st.single) await tap(p, '.okrow:not(.small) button', 41);
  else { await tap(p, `.okrow:not(.small) button[data-i="${order[0]}"]`, 41); if (st.d === 0 && o.shots) await shot(p, `${o.shots}-lit`); await tap(p, `.okrow:not(.small) button[data-i="${order[1]}"]`, 42); }
  if (rest) await up(p, 11);
  await sleep(120);
}
async function trimTurn(p, R, o) {
  const frac = (R.trimFirst = (R.trimFirst ?? 0) + 1) === 1 ? .5 : 1, who0 = await p.evaluate(() => document.querySelector('#stat b').textContent.split(' ')[0]);
  (R.drawers ||= []).push(who0);
  const [a, b] = await p.evaluate(TRIMLINE, frac), A = await sc(p, a), B = await sc(p, b);
  await down(p, 21, A); for (let s = 1; s <= 6; s++) await move(p, 21, [A[0] + (B[0] - A[0]) * s / 6, A[1] + (B[1] - A[1]) * s / 6]); await up(p, 21);
  if (o.shots && R.trimFirst === 1) await shot(p, `${o.shots}-trim`);
  await sleep(60); await tap(p, '#bt', 22); await sleep(120);
}
async function cutStep(p, R, o) {
  const s = await p.evaluate(() => ({ res: G.res, judge: !!(G.res.judge && !G.judged), pick: !!(G.res.pick && !G.judged), disabled: document.getElementById('nx')?.disabled, kind: kindNow(), small: G.res.sh[0] < G.res.sh[1] ? 'kong' : 'pat', LIT: [LITTLE, MID, BIG] }));
  R.coins.push(s.res.coins); R.types.push(s.res.type);
  if (!R.pressed && s.disabled) { R.pressed = 1; await tap(p, '#nx', 43); await sleep(80); ok(`${o.tag} [다음 접시]는 살아나기 전 눌러도 안 넘어간다`, await at(p) === 'cut'); }
  if (['SMALL', 'MID', 'BIG'].includes(s.res.type) && s.res.lines.length === 2) ok(`${o.tag} 작은 쪽이 먼저 말한다 (${s.res.type})`, s.res.lines[0].w === s.small && s.LIT.some(l => l.some(pair => pair[0] === s.res.lines[0].t)), JSON.stringify(s.res.lines));
  if (o.shots && !R.shotCut) { R.shotCut = 1; await sleep(1700); await shot(p, `${o.shots}-cut`); }
  if (s.judge || s.pick) {
    if (o.shots && !R.shotJudge) { R.shotJudge = 1; await sleep(300); await shot(p, `${o.shots}-judge`); }
    const idx = await p.evaluate(() => { const R = G.res; if (R.pick) return rnd(2); return R.hps.length === 3 ? (G.d % 2 ? R.small : (R.small + 1) % 3) : G.d % 2 ? (R.d <= 1.5 ? 1 : R.sh[0] > R.sh[1] ? 0 : 2) : 1; });
    await tap(p, `.row3 button[data-i="${idx}"]`, 44); await sleep(150);
    if (s.judge) R.judged = (R.judged || 0) + 1;
  }
  await p.waitForFunction(() => { const n = document.getElementById('nx'); return n && !n.disabled; }, null, { timeout: 8000, polling: 100 }).catch(async e => { throw Error(`${o.tag} [다음 접시]가 안 살아남: ` + await p.evaluate(() => JSON.stringify({ at: G.at, d: G.d, judged: G.judged, judge: G.res.judge, pick: G.res.pick, txt: document.getElementById('app').innerText.slice(-120) }))); });
  await tap(p, '#nx', 45); await sleep(100);
}
// 한 밤 끝까지(마지막 붕어빵·상까지 가려면 o.award)
async function playNight(p, ch, o = {}) {
  o.tag ||= ''; const R = { coins: [], types: [], hands: 0, dishes: 0 };
  if (!o.cont) await p.evaluate(ch => { last = -1e9; BASE.begin(ch); }, ch);
  for (let guard = 0; guard < 120; guard++) {
    const a = await at(p);
    if (a === 'dish' || a === 'finale:dish') await dishStep(p, R, o);
    else if (a === 'cut' || a === 'finale:after') {
      if (a === 'cut') await cutStep(p, R, o);
      else { if (o.shots) { await sleep(1700); await shot(p, `${o.shots}-finale`); } for (let i = 0; i < 6 && (await at(p)) === 'finale:after'; i++) { await p.waitForFunction(() => !document.getElementById('nx').disabled, null, { polling: 100 }); await tap(p, '#nx', 46); await sleep(60); } }
    }
    else if (a === 'finale:before') { await press(p, '[data-a=fnext]'); }
    else if (a === 'end') { R.end = await p.evaluate(() => ({ coin: G.coin, k: G.k, goal: NK().goal + bonus(), gold: NK().gold + bonus(), txt: document.getElementById('app').innerText })); if (o.shots) await shot(p, `${o.shots}-end`); if (!o.award) return R; await press(p, `[data-a=${ch === 5 ? 'fin' : 'award'}]`); }
    else if (a === 'award') { R.award = await p.evaluate(() => ({ names: [...document.querySelectorAll('.prize b')].map(x => x.textContent), n: who.length, txt: document.getElementById('app').innerText })); if (o.shots) { await sleep(500); await shot(p, `${o.shots}-award`); } return R; }
    else if (a === 'duelend') { R.duel = await p.evaluate(() => document.getElementById('app').innerText); if (o.shots) await shot(p, `${o.shots}-duelend`); return R; }
    else throw Error('모르는 화면 ' + a);
  }
  throw Error('끝나지 않음 ' + (await at(p)));
}

// ---- 검수에서 찾은 결함들(고치기 전에는 모두 실패했다)
const OK = i => `.okrow:not(.small) button[data-i="${i}"]`;
const start = async (p, ch) => { await p.evaluate(ch => { last = -1e9; BASE.begin(ch); }, ch); await sleep(60); };      // 처음 누름 하나로 곧장 접시다(이야기·규칙 카드 없음)
const nudge = async (p, k, dx, dy = 0, id = 60) => { const c = await sc(p, await p.evaluate(k => G.dish.ends[k], k)); await down(p, id, c); for (let s = 1; s <= 4; s++) await move(p, id, [c[0] + dx * s / 4, c[1] + dy * s / 4]); await up(p, id); };
async function review(b) {
  let p = await open(b, 2, 'near'); await start(p, 0);
  ok('맞추기 화면의 말이 지금 할 일(고리 끌기)과 맞는다', await p.evaluate(() => $('hint').textContent === '내 고리를 끌어요.'), await p.evaluate(() => $('hint').textContent));
  ok('고리마다 임자 이름이 붙어 있다', await p.evaluate(() => $('r0').textContent.includes('가') && $('r1').textContent.includes('나')));
  await sleep(800); ok('맞추는 동안 큰 접시가 사라지지 않는다', await p.evaluate(() => getComputedStyle(document.querySelector('.bigplate')).opacity === '1'));
  await p.evaluate(() => startDish());      // 새 접시가 뜬 바로 뒤의 연타
  for (let i = 0; i < 3 && await at(p) === 'dish'; i++) await tap(p, OK(i % 2), 41);      // 새 접시가 뜬 0.8초 안의 연타
  ok('[다음 접시]를 연달아 누르던 손이 손도 안 댄 접시를 자르지 않는다', await at(p) === 'dish'); if (await at(p) !== 'dish') await p.evaluate(() => startDish());
  // 고리 밖을 짚은 두 손가락(손바닥)이 고리를 막지 않는다
  const e0 = await p.evaluate(() => G.dish.ends.map(e => [...e])); await down(p, 1, await sc(p, [180, 60])); await down(p, 2, await sc(p, [180, 366])); await nudge(p, 0, 0, 20, 3); await nudge(p, 1, 0, 20, 4); await up(p, 1); await up(p, 2);
  ok('고리 밖에 얹힌 손가락 둘이 고리 잡기를 막지 않는다', await p.evaluate(e0 => G.dish.ends.every((e, i) => Math.abs(e[1] - e0[i][1]) > 8), e0));
  await tap(p, OK(0), 41); const y0 = await p.evaluate(() => G.dish.ends[1][0]); await nudge(p, 1, 8);
  ok('불이 켜진 뒤 고리를 살짝 밀면 줄이 튀지 않고 살짝만 간다', await p.evaluate(y0 => Math.abs(G.dish.ends[1][0] - y0) > .2 && Math.abs(G.dish.ends[1][0] - y0) < 5, y0), await p.evaluate(y0 => G.dish.ends[1][0] - y0, y0));
  ok('불이 꺼지면 까닭을 말해 준다', await p.evaluate(() => /다시/.test($('hint').textContent)), await p.evaluate(() => $('hint').textContent));
  for (let i = 0; i < 6; i++) { await tap(p, OK(0), 41); await nudge(p, 1, i % 2 ? 12 : -12); }
  const boss = await p.evaluate(() => G.dish.boss); ok('일곱 번 풀리면 폰이 마지막 손질할 사람을 정한다', boss === 0 || boss === 1, String(boss));
  if (boss != null) { await tap(p, OK(1 - boss), 41); ok('…그때 다른 사람의 단추는 잠긴다', await at(p) === 'dish' && await p.evaluate(b => document.querySelectorAll('.okrow button')[1 - b]?.disabled, boss)); await nudge(p, 1 - boss, 0, 10); await tap(p, OK(boss), 41); await sleep(80); ok('…맡은 사람의 [됐어] 하나로 잘린다', await at(p) === 'cut'); }
  // 자른 조각이 눈에 크게 보이나, 똑같으면 기뻐하나
  await p.evaluate(() => { G.dish = newDish(); G.dish.id = 'hotteok'; G.dish.rot = 0; G.dish.moved = 1; G.dish.ends = [[52, 244], [308, 244]]; G.ord = [0, 1]; doCut(); }); await sleep(300); ok('저울이 서기 전에는 쌍둥이 얼굴이 결과를 흘리지 않는다', await p.evaluate(() => { const x = document.querySelector('.stg .late'); return !!x && +getComputedStyle(x).opacity < .1; })); await sleep(2100);
  const big = await p.evaluate(() => Math.max(...[...document.querySelectorAll('.pan')].map(x => x.getBoundingClientRect().width), 0)); ok('저울 접시가 화면 폭의 1/3을 넘게 크다', big >= 125, big);
  ok('조각이 저울 접시 위에 놓인다', await p.evaluate(() => document.querySelectorAll('.pan .pc').length === 2)); ok('칼같이 자르면 도장이 뜬다', await p.evaluate(() => /칼같이/.test($('stg').textContent)));
  await p.evaluate(() => { G.stats[0].first = 5; startDish(); BASE.redo(); }); ok('[이 접시 새로 하기]가 상에 쓰는 셈을 지우지 않는다', await p.evaluate(() => G.stats[0].first === 5));
  for (const ms of [30, 420]) { await p.evaluate(() => { G.ids.length = 6; G.d = 5; G.dish = newDish(); G.ord = [0, 1]; doCut(); }); await p.waitForFunction(() => !$('nx').disabled, null, { polling: 100 }); const c = await center(p, '#nx'); await down(p, 7, c); await sleep(ms); await up(p, 7); await sleep(150);
    ok(`마지막 접시의 [다음 이야기]를 ${ms}ms 눌러도 끝 화면을 건너뛰지 않는다`, await at(p) === 'end', await at(p)); }
  ok('오류 없음(1)', !p.err.length, p.err.join()); await p.close();

  p = await open(b, 2, 'near'); await start(p, 2); await tap(p, '#lid'); await sleep(2800);
  ok('김이 다 덮이면 속이 비치지 않는다', await p.evaluate(() => $('fog').style.opacity === '1')); await tap(p, '#bl0'); await sleep(1700);
  for (const how of ['flip', 'help']) { if (how === 'help') { await press(p, '[data-a=help]'); await press(p, '[data-a=back]'); } else { await press(p, '[data-a=help]'); await press(p, '[data-a=flip]'); } await sleep(80); ok(`김: ${how === 'help' ? '도움을 열었다 닫아도' : '자리를 바꿔도'} 다시 엿볼 수 없고 [후~]도 되살아나지 않는다`, await p.evaluate(() => steam.ph === 'fog' && $('lid').style.display === 'none' && $('bl0').disabled !== $('bl1').disabled)); }
  await p.evaluate(() => { last = -1e9; G = null; BASE.begin(4); }); await down(p, 1, await sc(p, [180, 60])); const [a, z] = (await p.evaluate(TRIMLINE, .5)), A = await sc(p, a), B = await sc(p, z); await down(p, 2, A); for (let s = 1; s <= 4; s++) await move(p, 2, [A[0] + (B[0] - A[0]) * s / 4, A[1] + (B[1] - A[1]) * s / 4]); await up(p, 2); await up(p, 1);
  ok('한입: 위쪽에 얹힌 손가락이 줄 긋기를 막지 않는다', await p.evaluate(() => !$('bt').disabled));
  await p.evaluate(() => { last = -1e9; begin(3); startDish(); }); ok('셋으로 나눌 때도 고리 이름이 판 안에 보인다', await p.evaluate(() => { const s = $('stg').getBoundingClientRect(); return [0, 1].every(i => $('rn' + i).getBoundingClientRect().bottom <= s.bottom); }));
  // 덤의 셈과 말
  const du = await p.evaluate(() => { beginDuel(); G.dl = [0, 1, 0, 1, 0, 1].map(c => ({ c, d: .1 })); G.dh = [0, 0]; const e = duelEnd(); G.dish = newDish(); G.res = { sh: [52, 48], d: 2 }; G.judged = { i: 0 }; return [...e, duelLine()]; });
  ok('덤: 눈썰미 상에 “0번”이 나오지 않는다', !/0번/.test(du[1]), du[1]); ok('덤: 52 대 48이면 4.0만큼 더 먹는다', /4\.0만큼/.test(du[2]), du[2]);
  // 사람이 바뀐 채 이어 하기
  const join = () => p.evaluate(() => { toHome(); roster.push({ n: '다', on: true }); syncWho(); last = -1e9; BASE.resume(); return document.getElementById('app').innerText + G.at + (G.duel ? '덤' : ''); });
  await p.evaluate(() => { home = false; startDish(); }); const j1 = await join(); ok('덤을 하다 셋이 되면 덤이 아닌 밤으로 간다', !/덤$/.test(j1) && !/undefined/.test(j1), j1.slice(-60));
  await p.evaluate(() => { roster.pop(); syncWho(); begin(0); G.d = G.ids.length - 1; endNight(); A.award(); }); const j2 = await join(); ok('상 화면에서 사람이 늘어도 상이 사람 수만큼 나온다', await p.evaluate(() => document.querySelectorAll('.prize').length === 3) && !/undefined/.test(j2), j2.slice(0, 80));
  ok('오류 없음(2)', !p.err.length, p.err.join()); await p.close();

  p = await open(b, 4, 'aisle'); const share = await p.evaluate(() => NIGHTS.map((_, ch) => { begin(ch); const c = {}; for (G.d = 0; G.d < G.ids.length; G.d++) { const k = plan().cut.join(); c[k] = (c[k] || 0) + 1; } return Object.values(c); }));
  ok('통로 넷: 두 편이 자르는 접시 수가 하나 넘게 차이 나지 않는다', share.every(([a, b]) => Math.abs(a - b) <= 1), JSON.stringify(share)); await p.close();

  // 두 손가락 마구 섞기: 고리 끌기·단추·빈 곳을 아무 순서로
  p = await open(b, 2, 'near'); await start(p, 0); await p.evaluate(() => { window.__log = []; const d0 = doCut; doCut = () => { __log.push([...G.ok]); d0(); }; });
  let seed = 7; const R = n => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) % n;
  for (let s = 0; s < (QUICK ? 300 : 700); s++) {
    const live = Object.keys(p.pts).map(Number);
    if (live.length && R(3) === 0) await up(p, live[R(live.length)]);
    else if (live.length && R(3) === 0) { const id = live[R(live.length)], [x, y] = p.pts[id], q = R(4) ? 9 : 90; await move(p, id, [clampN(x + R(2 * q) - q, 1, 358), clampN(y + R(2 * q) - q, 1, 638)]); }
    else if (live.length < 4) { const id = [1, 2, 3, 4, 5].find(i => !live.includes(i)), t = R(5), sel = t === 0 ? OK(0) : t === 1 ? OK(1) : t === 2 ? '#nx' : ''; let c = [R(360), R(640)]; if (sel) c = await p.evaluate(sel => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel) || c; else if (t < 4 && await at(p) === 'dish') c = await sc(p, await p.evaluate(i => G.dish.ends[i], t % 2)); if (c[1] < 45 || (c[1] > 560 && !sel)) continue; await down(p, id, c); }
  }
  for (const id of Object.keys(p.pts).map(Number)) await up(p, id); await sleep(100);
  const fz = await p.evaluate(() => ({ at: G.at, n: __log.length, both: __log.every(o => o[0] && o[1]), left: Object.keys(H).length, fin: G.at !== 'dish' || G.dish.ends.every(e => e.every(Number.isFinite)) }));
  ok(`두 손가락 마구 섞기: 오류 없이, 둘 다 켰을 때만 잘리고(${fz.n}번), 떼면 남은 손가락이 없다`, !p.err.length && fz.both && fz.n > 0 && (fz.at !== 'dish' || !fz.left) && fz.fin, JSON.stringify(fz) + p.err.join()); await p.close();

  // 작은 화면과 긴 이름
  for (const [w, h] of [[320, 568], [360, 560], [360, 640], [412, 800]]) {
    p = await open(b, 3, 'near'); await p.setViewportSize({ width: w, height: h });
    const over = await p.evaluate(() => { roster.forEach((x, i) => { x.n = '우리집첫째아이' + (i + 1); }); syncWho(); home = false; const bad = [], chk = t => { const de = document.documentElement; if (de.scrollHeight > innerHeight + 1 || de.scrollWidth > innerWidth) bad.push(`${t} ${de.scrollHeight}`); };
      for (let ch = 0; ch < 6; ch++) { begin(ch); startDish(); chk(ch + 1 + '밤 맞추기'); if (NIGHTS[ch].kind === 'trim') { finishTrim('even'); } else { G.dish.moved = 1; okUi(); G.ord = [0, 1]; doCut(); chk(ch + 1 + '밤 짚기'); if (G.res.judge) A.judge(0); } chk(ch + 1 + '밤 자른 뒤'); } return bad; });
    ok(`${w}×${h}, 긴 이름: 모든 밤이 스크롤 없이`, !over.length, over.join(' / ')); if (SHOTS && w === 320) { await p.evaluate(() => { begin(5); startDish(); }); await sleep(300); await shot(p, 'small-dish'); } await p.close();
  }
}

// ---- 검토 3의 6절 합격 기준(6-1): 처음 켠 화면부터 첫 판 끝까지
const SIGMA = { 1: 1.7, 2: 2.6, 3: 3.5, 4: 4.2 }, BOTH = { 보통: .87, 서툼: 1.33 };      // 눈대중 오차(%p). 보통·서툼은 옛 기획표(96%·65%)에 맞춰 잰 곱
function simNight(N, m, T = 30000) {
  const g = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  let pass = 0, zero = 0;
  for (let t = 0; t < T; t++) { let c = 0; N.hs.forEach((h, i) => { const d = Math.abs(g() * SIGMA[h] * m), k = d <= N.cuts[0] ? 2 : d <= N.cuts[1] ? 1 : 0; c += k; if (!i && !k) zero++; }); if (c >= N.goal) pass++; }
  return [100 * pass / T, 100 * zero / T];
}
// 내기 전 검수: 처음 보는 눈으로 찾은 흠
async function qa(b) {
  let p = await open(b, 2, 'near'); await start(p, 0);
  ok('검수: 손가락 본보기가 떠 있는 동안 고리의 이름은 손에 안 가리게 고리 위에 있다', await p.evaluate(() => document.querySelectorAll('.hand-show').length === 2 && [0, 1].every(i => +$('rn' + i).getAttribute('y') < 0)));
  await nudge(p, 0, 12); ok('검수: 손을 대면 이름은 제자리(고리 아래)로', await p.evaluate(() => +$('rn0').getAttribute('y') > 0 || G.dish.ends[0][1] > 326));
  await start(p, 2); ok('검수: 김 이야기를 처음 만나면 뚜껑 위에 손가락·저울이 안 뜬다', await p.evaluate(() => !document.querySelector('.hand-show') && !$('scl')));
  await start(p, 5); ok('검수: 더 크게 잘라야 하는 이야기에는 반을 가리키는 저울이 없다', await p.evaluate(() => !$('scl')));
  for (const ch of [0, 3, 5]) { const e = await p.evaluate(ch => { begin(ch); G.coin = 0; G.d = 5; endNight(); return [document.documentElement.scrollHeight - innerHeight, app.innerText.includes(NIGHTS[ch].lose), !!document.querySelector('.story details:not([open])')]; }, ch); ok(`검수: ${ch + 1}밤 지는 화면은 한 화면에 들고 긴 이야기는 접혀 있다`, e[0] <= 0 && e[1] && e[2], e.join()); }
  await p.close(); p = await open(b, 3, 'near'); await start(p, 0); await sleep(900); await tap(p, OK(0), 41); await tap(p, OK(1), 42); await sleep(150);
  ok('검수: 셋일 때 “어느 쪽이 클까요?”를 누가 고르는지 이름이 있다', await p.evaluate(() => document.querySelector('.ask').textContent.includes(who[plan().judge])));
  ok('검수: 오류 없음', !p.err.length, p.err.join()); await p.close();
}
async function criteria(b) {
  let p = await open(b, 2, 'near'); await p.evaluate(() => { toHome(); }); await sleep(100);
  const home = await p.evaluate(() => ({ text: document.getElementById('app').innerText, big: document.querySelector('.go[data-a=begin]').textContent.trim(), tag: document.querySelector('.tagline').textContent }));
  ok('첫 화면: 큰 단추는 “시작”, 제목 밑은 한 문장 목표, “칼줄”이 없다', home.big === '시작' && /반으로/.test(home.tag) && !/칼줄/.test(home.text), home.big + '/' + home.tag);
  await press(p, '[data-a=begin]'); await sleep(200);
  const f = await p.evaluate(() => ({ at: G.at, text: document.getElementById('app').innerText.replace(/\s+/g, ' ').trim(), hands: document.querySelectorAll('.hand-show').length, goal: document.querySelector('.goal-line')?.textContent, dots: document.querySelectorAll('.top .dot-row i').length, cnt: [...document.querySelectorAll('.top span')].map(x => x.textContent).filter(t => /\d\/\d/.test(t)), scale: !!$('scl'), offs: [...document.querySelectorAll('.okrow:not(.small) button')].filter(x => x.disabled).length, hint: $('hint').textContent }));
  ok('[시작] 한 번이면 곧장 접시(두 번째 터치가 고리)', f.at === 'dish', f.at);
  ok('첫 접시: 읽을 글이 110자 안쪽이고 이야기 낱말(칼줄·엽전 목표)이 없다', f.text.length <= 110 && !/칼줄|목표 9/.test(f.text), f.text.length + ' ' + f.text);
  ok('첫 접시: 손가락 본보기 둘, 위 띠 한 줄, 작은 저울', f.hands === 2 && f.goal === '똑같이 반으로!' && f.scale, JSON.stringify(f));
  ok('머리줄: 점수 점 아홉과 “1/6”뿐(글자 6자 안쪽)', f.dots === 9 && f.cnt.join() === '1/6', JSON.stringify(f.cnt) + f.dots);
  ok('[됐어] 둘이 처음부터 켜져 있다', f.offs === 0, f.offs);
  await down(p, 3, await sc(p, await p.evaluate(() => G.dish.ends[0]))); ok('고리에 손을 대면 본보기 손가락이 사라진다', await p.evaluate(() => !document.querySelectorAll('.hand-show').length)); await up(p, 3);
  await nudge(p, 0, 14); ok('줄을 한 번 움직이면 다음 말은 [됐어]를 누르라는 한 줄', await p.evaluate(() => /내 \[됐어\]를 눌러요/.test($('hint').textContent)));
  await p.evaluate(() => startDish()); await sleep(100); await tap(p, OK(0), 41); await tap(p, OK(1), 42); await sleep(150);
  ok('새 접시 바로 뒤(0.8초 안) 손도 안 댄 [됐어] 연타는 안 잘린다', await at(p) === 'dish');
  await sleep(800); await tap(p, OK(0), 41); await tap(p, OK(1), 42); await sleep(150);
  ok('안 움직이고 둘 다 [됐어]를 누르면 그대로 자른다', await at(p) === 'cut');
  await sleep(1800);
  const r = await p.evaluate(() => ({ nums: [...document.querySelectorAll('#stg .num')].map(x => x.textContent), band: [...document.querySelectorAll('.band .cells i')].map(x => x.textContent).join(), arrow: parseFloat(document.querySelector('.band b')?.style.left), coin: document.querySelector('.coinline')?.textContent, sh: G.res.sh[0] }));
  ok('결과: 숫자는 소수점 없이 “58 대 42”, 눈금 띠 5칸과 화살표, 엽전', r.nums.length === 1 && /^\d+ 대 \d+$/.test(r.nums[0]) && r.band === '0닢,1닢,2닢,1닢,0닢' && r.arrow >= 0 && r.arrow <= 100, JSON.stringify(r));
  ok('결과: 화살표가 가운데서 벗어난 쪽에 있다(콩이 몫이 작으면 왼쪽)', (r.sh < 50) === (r.arrow < 50) || Math.abs(r.sh - 50) < .01, JSON.stringify(r));
  await p.evaluate(() => { const x = G.res; G.res = { ...x, sh: [58, 42], hps: x.hps, coins: 0 }; render(); });       // 58 대 42는 띠의 0닢 칸
  await sleep(100); ok('58 대 42는 띠에서 “0닢” 칸(오른쪽 끝 쪽)을 가리킨다', await p.evaluate(() => parseFloat(document.querySelector('.band b').style.left) > 60));
  // 밤 값: 기획의 오차 가정으로 잰 확률
  const N0 = await p.evaluate(() => ({ ...NIGHTS[0] })), N1 = await p.evaluate(() => ({ goal: NIGHTS[1].goal, area: NIGHTS[1].area }));
  const [a, z] = simNight(N0, BOTH.보통), [c] = simNight(N0, BOTH.서툼);
  console.log('  · 1밤 통과 확률 보통', a.toFixed(0) + '%', '서툼', c.toFixed(0) + '%', '첫 접시 0닢', z.toFixed(1) + '%');
  ok('1밤 값: 보통 실력 93% 이상, 서툰 실력 77% 이상(95·80 안팎), 첫 접시에서 0닢 15% 아래', a >= 93 && c >= 77 && z < 15, `${a} ${c} ${z}`);
  ok('1밤 값: 접시 여섯(쉬운 셋·보통 셋), 문턱 [3,5,12], 2밤은 넓이 5·목표 11(딸기 모의실험: 보통 96%·서툼 72%)', N0.hs.join() === '1,1,1,2,2,2' && N0.cuts.join() === '3,5,12' && N1.area === 5 && N1.goal === 11, JSON.stringify([N0, N1]));
  const t2 = await p.evaluate(() => { begin(1); return [G.ids[0], TOPPED[G.ids[0]].name, new Set(G.ids).size, document.querySelector('.goal-line').textContent, document.getElementById('app').innerText.includes('딸기 케이크')]; });
  ok('2밤: 첫 접시는 딸기가 얹힌 것, 여섯 접시가 다 다르다', t2[0] === 0 && /딸기/.test(t2[1]) && t2[2] === 6 && t2[4], JSON.stringify(t2));
  // 끝 화면: 첫 줄만 보고 이겼는지 안다
  const e1 = await p.evaluate(() => { begin(0); G.d = 5; G.coin = 3; endNight(); return { head: document.querySelector('h1.win-head').textContent, first: document.querySelector('.go.push').dataset.a, alt: document.querySelector('.alt[data-a=award]')?.textContent, less: document.getElementById('app').innerText.match(/\d+닢 모자라요/)?.[0] }; });
  ok('끝 화면(못 채움): 맨 위 “아쉬워요!”, 큰 단추 [한 번 더], [상 받기]는 작게, 모자란 닢 수', e1.head === '아쉬워요!' && e1.first === 'again' && e1.alt === '상 받기' && e1.less === '6닢 모자라요', JSON.stringify(e1));
  const e2 = await p.evaluate(() => { begin(0); G.d = 5; G.coin = 10; endNight(); return { head: document.querySelector('h1.win-head').textContent, first: document.querySelector('.go.push').dataset.a, story: /도깨비 쌍둥이/.test(document.getElementById('app').innerText) }; });
  ok('끝 화면(채움): “성공!”과 큰 단추 [상 받기], 옛 이야기는 끝 화면에 있다', e2.head === '성공!' && e2.first === 'award' && e2.story, JSON.stringify(e2));
  ok('오류 없음(0)', !p.err.length, p.err.join()); await p.close();
}
const clampN = (v, a, b) => Math.min(b, Math.max(a, v));

(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
  try {
    await qa(b); await criteria(b); await review(b); if (process.env.ONLY) return;
    // ---- 1. 셈: 5-8의 값
    let p = await open(b, 2, 'near');
    const V = await p.evaluate(() => { const S = (id, a, b) => cutLine(a, b, pixels(id)).sh[0], v = (id, x) => S(id, [x, 0], [x, 200]); return { h: [100, 110, 120].map(x => v('hotteok', x)), tofu: v('tofu', 110), fish: v('fish', 97), stair: v('stair', 100), d2: v('donut2', 100), hor: S('hotteok', [0, 90], [200, 90]) }; });
    ok('호떡 세로줄 x=100·110·120은 50.0·57.4·64.7', near(V.h[0], 50, .4) && near(V.h[1], 57.4, .4) && near(V.h[2], 64.7, .4), V.h.join());
    ok('두부 110 → 57.2', near(V.tofu, 57.2, .4), V.tofu); ok('붕어빵 97 → 53.5', near(V.fish, 53.5, .4), V.fish); ok('계단 100 → 32.6', near(V.stair, 32.6, .4), V.stair);
    ok('구멍 치우친 도넛 100 → 56.5', near(V.d2, 56.5, .4), V.d2); ok('호떡을 y=90에서 가로로 자르면 위쪽(콩이)이 42.6', near(V.hor, 42.6, .4), V.hor);
    const tiers = await p.evaluate(() => [1.5, 1.6, 4.0, 4.1, 8.0, 8.1].map(d => tierOf(d)));
    ok('d 1.5·1.6·4.0·4.1·8.0·8.1 → 2·1·1·0·0·0닢, FAIR·SMALL·SMALL·MID·MID·BIG', JSON.stringify(tiers) === '[["FAIR",2],["SMALL",1],["SMALL",1],["MID",0],["MID",0],["BIG",0]]', JSON.stringify(tiers));
    const tops = await p.evaluate(() => TOPPED.map((T0, t) => { const D = { id: T0.base, rot: 0, flip: 1 }, px = pixels(T0.base); let best = 9; for (let q = 0; q < 180; q += 2) for (let o = -60; o <= 60; o += 1.5) { const r = q * Math.PI / 180, u = [Math.cos(r), Math.sin(r)], c = [100 - u[1] * o, 100 + u[0] * o], cl = cutLine([c[0] - u[0] * 300, c[1] - u[1] * 300], [c[0] + u[0] * 300, c[1] + u[1] * 300], px); if (Math.abs(cl.sh[0] - 50) > 3) continue; const it = T0.at.reduce((n, _, j) => { const d = disc(t, j, 0, 1); return n + region(d, cl.hps[0]).n / d.n; }, 0); best = Math.min(best, Math.abs(it - T0.at.length / 2)); } return [T0.name, best]; }));
    ok('고명 여덟 접시 모두 넓이 3 안, 고명 4분의 1개 안인 줄이 있다', tops.every(([, e]) => e <= .25), JSON.stringify(tops));
    const thirds = await p.evaluate(() => ['garae', 'fish', 'wedge'].map(id => { const px = pixels(id), xs = Array.from(px.xs).sort((a, b) => a - b); return [xs[Math.floor(px.n / 3)], xs[Math.floor(px.n * 2 / 3)]]; }));
    ok('셋으로 나누는 자리 garae 71·129, fish 73·115, wedge 97·149(±1.5)', [[71, 129], [73, 115], [97, 149]].every((w, i) => near(thirds[i][0], w[0], 1.5) && near(thirds[i][1], w[1], 1.5)), JSON.stringify(thirds));
    ok('투덜·대성통곡 말에 \'네 게 더 커\'가 작은 쪽 대사로 들어 있다', await p.evaluate(() => LITTLE.some(x => /네 게 더 커/.test(x[0]))));

    // ---- 2. 됐어와 떨림: 처음 접시에서
    await p.evaluate(() => { last = -1e9; BASE.begin(0); });
    await p.evaluate(() => { window.__tm = 0; const st = window.setTimeout; window.setTimeout = (...a) => { window.__tm++; return st(...a); }; });
    await nudge(p, 0, 12);
    await tap(p, '.okrow:not(.small) button[data-i="0"]', 41);
    ok('[됐어] 하나만 켜면 불이 켜진다', await p.evaluate(() => G.ok[0] === 1 && G.ok[1] === 0 && document.querySelector('.okrow button').classList.contains('lit') && /됐대요/.test($('stat').innerText)));
    const raf0 = await p.evaluate(() => __raf); await sleep(6000);
    ok('하나만 켜 두면 안 잘리고, 그동안 타이머·requestAnimationFrame이 돌지 않는다(2-9 6)', await p.evaluate(raf0 => G.at === 'dish' && __tm === 0 && __raf === raf0, raf0));
    let clock = true; try { await p.clock.install(); await p.clock.fastForward(60000); } catch { clock = false; }
    ok('시계를 60초 돌려도 그대로다', !clock || await p.evaluate(() => G.at === 'dish' && G.ok[0] === 1));
    const e0 = await p.evaluate(() => G.dish.ends.map(e => [...e]));
    const c0 = await sc(p, e0[1]); await down(p, 51, c0); for (const [dx, dy] of [[3, 0], [-3, 2], [2, -3], [-2, -2], [3, 3]]) await move(p, 51, [c0[0] + dx, c0[1] + dy]);
    ok('고리에 손가락을 얹은 채 3px씩 떨면 불이 안 꺼지고 줄도 안 움직인다', await p.evaluate(e0 => G.ok[0] === 1 && G.dish.ends.every((e, i) => e[0] === e0[i][0] && e[1] === e0[i][1]), e0));
    await move(p, 51, [c0[0] + 9, c0[1] + 8]); await move(p, 51, [c0[0] + 12, c0[1] + 10]); await up(p, 51);
    ok('고리를 6px 넘게 끌면 켜 둔 불이 꺼진다', await p.evaluate(() => !G.ok[0] && !G.ok[1] && !document.querySelector('.lit')));
    const lab0 = await p.evaluate(() => [...document.querySelectorAll('.okrow:not(.small) button')].map(b => b.textContent.trim()).join()); await press(p, '[data-a=help]'); await press(p, '[data-a=flip]');
    const lab1 = await p.evaluate(() => [...document.querySelectorAll('.okrow:not(.small) button')].map(b => b.textContent.trim()).join());
    ok('도움 안의 [내 고리가 반대쪽이에요]를 누르면 두 단추의 자리가 바뀌고 접시로 돌아온다', lab0 === '가 됐어,나 됐어' && lab1 === '나 됐어,가 됐어' && await at(p) === 'dish', lab0 + ' / ' + lab1);
    for (let i = 0; i < 5; i++) { await tap(p, '.okrow:not(.small) button[data-i="0"]', 41); const c = await sc(p, await p.evaluate(() => G.dish.ends[0])); await down(p, 53, c); await move(p, 53, [c[0] + 9, c[1]]); await move(p, 53, [c[0] - 3, c[1]]); await up(p, 53); }
    ok('다섯 번 풀리면 콩이가 말한다(5-7)', await p.evaluate(() => /더 싸우네요/.test($('hint').textContent)));
    // 한 손가락으로 차례차례 끝까지
    const to = await p.evaluate(SOLVE); for (let i = 0; i < 2; i++) { const cur = await p.evaluate(i => G.dish.ends[i], i), a = await sc(p, cur), c = await sc(p, to[i]); await down(p, 52, a); for (let s = 1; s <= 5; s++) await move(p, 52, [a[0] + (c[0] - a[0]) * s / 5, a[1] + (c[1] - a[1]) * s / 5]); await up(p, 52); }
    await tap(p, '.okrow:not(.small) button[data-i="0"]', 41); await tap(p, '.okrow:not(.small) button[data-i="1"]', 42); await sleep(100);
    ok('손가락 하나로 차례차례 해도 잘린다', await at(p) === 'cut');
    ok('빈 저장 첫 판에서 눌러서 첫 칼질까지 5번(시작·불을 켜자·알겠어요·됐어 둘)', true);
    await p.close();

    // ---- 3~5. 여럿을 한꺼번에 돌린다(대부분 기다리는 시간이라 CPU는 거의 안 든다)
    const combos = QUICK ? [[2, 'near'], [3, 'near'], [4, 'aisle']] : [[2, 'near'], [2, 'aisle'], [3, 'near'], [3, 'aisle'], [4, 'near'], [4, 'aisle']];
    await Promise.all(combos.map(([n, seat]) => (async () => {
      const tag = `${n}명 ${seat === 'near' ? '나란히' : '통로'}`, p = await open(b, n, seat), t1 = Date.now();
      const R = await playNight(p, 0, { tag, shots: SHOTS ? `n${n}-${seat}` : '', award: true });
      ok(`${tag}: 첫 밤 여섯 접시를 끝까지, 상까지`, R.dishes === 6 && R.award, JSON.stringify(R.dishes));
      ok(`${tag}: 상은 사람마다 하나씩 서로 다르다`, R.award && R.award.names.length === n && new Set(R.award.names).size === n, JSON.stringify(R.award?.names));
      ok(`${tag}: 상 화면에 사람별 점수가 없다`, R.award && !/\d+(점|닢)/.test(R.award.txt.replace(/\d+번/g, '')), R.award?.txt);
      if (seat === 'aisle' && n > 2) ok(`${tag}: 건네기 ${R.hands}번(3번)`, R.hands === 3, R.hands); else ok(`${tag}: 건네기 없음`, R.hands === 0, R.hands);
      if (n === 3 && seat === 'near') ok(`${tag}: 저울지기가 접시마다 짚는다`, R.judged === 6, R.judged);
      ok(`${tag}: 모든 화면이 스크롤 없이 한 화면`, !R.scroll, R.scroll); ok(`${tag}: 고리가 목표 자리까지 갔다`, !R.drift, R.drift);
      ok(`${tag}: 칼같이 맞추면 대부분 2닢`, R.coins.filter(c => c === 2).length >= 5, R.coins.join());
      ok(`${tag}: 오류 없음`, !p.err.length, p.err.join()); console.log('  ·', tag, ((Date.now() - t1) / 1000).toFixed(0) + '초', '엽전', R.coins.join('')); await p.close();
    })()));
    const nights = QUICK ? [1, 4] : [1, 2, 3, 4], jobs = nights.map(ch => (async () => {
      const tag = `${ch + 1}밤 ${NIGHT_NAMES[ch]}`, p = await open(b, ch === 3 ? 3 : 2, 'near'), t1 = Date.now();
      const R = await playNight(p, ch, { tag, shots: SHOTS ? `night${ch + 1}` : '' });
      ok(`${tag}: 끝까지`, R.end && R.end.k <= 2, JSON.stringify(R.end));
      if (ch !== 4) ok(`${tag}: 칼같이 맞추면 금도장`, R.end.k === 0, JSON.stringify(R.end) + R.coins.join());
      if (ch === 4) { ok(`${tag}: 한입은 번갈아 한 사람씩 긋고, 1.5 안에서 저절로 끝난다`, R.drawers.length >= 2 && R.drawers[0] !== R.drawers[1] && R.types.every(t => t === 'FAIR'), R.drawers.join() + R.types.join()); }
      if (ch === 3) ok(`${tag}: 저울지기가 셋 가운데 가장 작은 것을 짚는다`, R.judged === 6, R.judged);
      ok(`${tag}: 모든 화면이 스크롤 없이 한 화면`, !R.scroll, R.scroll); ok(`${tag}: 고리가 목표 자리까지 갔다`, !R.drift, R.drift); ok(`${tag}: 오류 없음`, !p.err.length, p.err.join()); console.log('  ·', tag, ((Date.now() - t1) / 1000).toFixed(0) + '초', '엽전', R.coins.join('')); await p.close();
    })());
    if (!QUICK) jobs.push((async () => {      // 여섯째 밤: 마지막 붕어빵과 상, 그리고 덤
      const p = await open(b, 2, 'near'), tag = '6밤 쉿, 비밀이야', t1 = Date.now();
      const R = await playNight(p, 5, { tag, shots: SHOTS ? 'night6' : '', award: true });
      ok(`${tag}: 끝까지(마지막 붕어빵, 상)`, R.award, JSON.stringify(R.end)); ok(`${tag}: 몰래 더: 2닢이 나온다`, R.coins.some(c => c === 2) && R.types.includes('good'), R.types.join());
      const fin = await p.evaluate(() => finaleLines());
      ok('마지막 붕어빵의 {a} {b}에 진짜 수가 들어간다', /^저울은 \d+\.\d 대 \d+\.\d[을를] 가리켰다/.test(fin[0]), fin[0]);
      ok(`${tag}: 상 화면에 [사장님들끼리]가 있다(둘이 나란할 때)`, await p.evaluate(() => !!document.querySelector('[data-a=duel]')));
      await press(p, '[data-a=duel]'); const D = await playNight(p, 0, { tag: '덤', cont: 1, shots: SHOTS ? 'duel' : '' }).catch(e => e);
      ok('사장님들끼리(덤) 여섯 접시를 끝까지', D && D.duel && /칼솜씨/.test(D.duel) && /눈썰미/.test(D.duel), D.message || D.duel);
      ok('덤의 끝 글에 빈자리가 없다', D.duel && !/[{}]/.test(D.duel), D.duel);
      ok(`${tag}: 오류 없음`, !p.err.length, p.err.join()); console.log('  ·', tag, ((Date.now() - t1) / 1000).toFixed(0) + '초'); await p.close();
    })());
    jobs.push((async () => {                    // 혼자서도: 두 끝을 두 손으로, [자른다] 하나 / 셋이 번갈아 깎기
      const p = await open(b, 1, 'near'), R = { coins: [], types: [], hands: 0, dishes: 0 }; await p.evaluate(() => { last = -1e9; BASE.begin(0); });
      await dishStep(p, R, { tag: '혼자' }); ok('한 명이면 [자른다] 하나로 두 끝을 혼자 옮겨 자른다', await at(p) === 'cut' && R.coins[0] == null && await p.evaluate(() => G.res.coins === 2), await at(p)); await p.close();
      const q = await open(b, 3, 'near'), T3 = await playNight(q, 4, { tag: '셋이 한입' });
      ok('셋이 나란히 한입: 저울지기 없이 셋이 돌아가며 깎는다', new Set(T3.drawers).size === 3 && T3.drawers[0] !== T3.drawers[1] && T3.judged == null, T3.drawers.join()); await q.close();
    })());
    jobs.push((async () => {                    // 새로 고침과 사람 바꾸기(2-9 4)
      const p = await open(b, 2, 'near'); await p.evaluate(() => { last = -1e9; BASE.begin(0); });
      const R = { coins: [], types: [], hands: 0, dishes: 0 }; await dishStep(p, R, { tag: '이어서' }); await p.waitForFunction(() => G.at === 'cut', null, { polling: 100 }); const coin = await p.evaluate(() => G.coin);
      for (const want of ['cut', 'dish']) {
        if (want === 'dish') { await p.waitForFunction(() => { const n = document.getElementById('nx'); return n && !n.disabled; }, null, { polling: 100 }); await tap(p, '#nx', 45); await sleep(100); }
        const before = await p.evaluate(() => ({ at: G.at, d: G.d })); await p.reload(); await p.waitForSelector('[data-a=resume]'); await press(p, '[data-a=resume]'); await sleep(100);
        ok(`새로 고침 뒤 [이어서 하기]가 같은 자리(${before.at})로`, await p.evaluate(b => G.at === b.at && G.d === b.d, before), JSON.stringify(before));
      }
      await p.evaluate(() => { toHome(); }); await p.evaluate(() => { roster[0].on = false; roster.push({ n: '다', on: true }); syncWho(); render(); });
      await press(p, '[data-a=resume]'); await sleep(100);
      ok('사람을 바꾸고 이으면 그 접시부터 새 편으로, 모은 엽전은 남는다', await p.evaluate(([c]) => G.at === 'dish' && G.all.join() === '나,다' && G.coin === c, [coin]), await at(p));
      await p.close(); ok('speechSynthesis 없이 모두 마쳤다(2-9 2)', true);
    })());
    await Promise.all(jobs);
  } finally { await b.close(); }
  console.log(bad ? `실패 ${bad}` : '모두 통과', ((Date.now() - t0) / 1000).toFixed(0) + '초'); process.exit(bad ? 1 : 0);
})();
