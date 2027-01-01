// 「쉿! 용 깬다」 시험: design3.md 3-11 합격 기준과 design2.md 2-9 공통 합격 기준.
// 실행: PLAYWRIGHT=<경로> node car/test/dragon.cjs [그림 폴더]      QUICK=1 이면 핵심만(몇 가지 자리, 한 줄 줄인 판)
// 셈은 가짜 시계(performance.now를 고정)로 정확히 맞춰 보고, 손가락은 CDP Input.dispatchTouchEvent로 진짜 터치를 쓴다.
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), fs = require('fs'), os = require('os'), path = require('path');
const SRC = path.resolve(__dirname, '..'), SHOTS = process.argv[2], QUICK = !!process.env.QUICK, T0 = Date.now();
let bad = 0; const ok = (t, v, x = '') => { console.log(v ? '통과' : '실패', t, v ? '' : x); if (!v) bad++; };
const same = (t, a, b) => ok(t, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);

// ---- 시험 대상: build.py와 같은 순서(data, common, quiet, game)로 붙인다. 글꼴은 시험에 필요 없어 뺀다
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dragon-')), rd = f => fs.readFileSync(path.join(SRC, f), 'utf8');
const html = rd('dragon/page.html').replace('/*FONTS*/', '').replace('/*QUIET*/', () => rd('quiet.css')).replace('/*SCRIPTS*/', () => ['dragon/data.js', 'common.js', 'quiet.js', 'dragon/game.js'].map(rd).join('\n'));
fs.writeFileSync(path.join(dir, 'index.html'), html); const URL = 'file://' + path.join(dir, 'index.html');
const names = n => ['첫째', '둘째', '셋째', '넷째'].slice(0, n), shot = (p, n) => SHOTS && p.screenshot({ path: `${SHOTS}/dragon-${n}.png` });
const wait = ms => new Promise(r => setTimeout(r, ms)), rand = (a, b) => a + Math.random() * (b - a);

// o.clock: 가짜 시계(performance.now가 window.__clk에 멈춘다. 손가락의 실제 시각은 버려져 이 시계를 쓴다)
async function open(b, n = 2, seat = 'near', o = {}) {
  const c = await b.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, deviceScaleFactor: SHOTS ? 2 : 1 }), p = await c.newPage(); p.err = [];
  p.on('pageerror', e => p.err.push(e.message));
  await p.addInitScript(([n, seat, ns, o]) => {
    window.__raf = 0; const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => { window.__raf++; return raf(f); };
    try { Object.defineProperty(window, 'speechSynthesis', { value: undefined }); } catch {}
    if (o.clock) { window.__clk = 1e7; performance.now = () => window.__clk; }
    if (!localStorage.getItem('car.all')) { localStorage.setItem('car.all', JSON.stringify(ns.map(x => ({ n: x, on: true })))); localStorage.setItem('car.who', JSON.stringify(ns)); localStorage.setItem('car.seat', JSON.stringify({ [n]: seat })); }
  }, [n, seat, names(n), o]);
  await p.goto(URL); p.ctx = c; p.cdp = await c.newCDPSession(p); return p;
}
const press = (p, sel) => p.evaluate(sel => { last = -1e9; document.querySelector(sel).click(); }, sel);
const touch = (p, type, pts) => p.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
const lift = p => touch(p, 'touchEnd', []).catch(() => {});      // 남은 손가락을 모두 뗀다(이미 없어도 된다)
const padPts = p => p.$$eval('.pad', els => els.map(e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, 1 + +e.dataset.p]; }));
const begin = (p, ch = 0) => p.evaluate(ch => { last = -1e9; BASE.begin(ch); }, ch);
const st = (p, f) => p.evaluate(f);
const phase = p => st(p, () => N && N.phase), adv = async (p, ms) => { await p.evaluate(ms => { window.__clk += ms; }, ms); await p.waitForTimeout(90); };
const phaseIs = (p, ph, ms = 4000) => p.waitForFunction(ph => N && N.phase === ph, ph, { timeout: ms });
const after = async p => { for (let i = 0; i < 60 && (await phase(p)) !== 'after'; i++) await wait(50); };
// 모두 누르고 밤이 시작될 때까지(0.3초 뒤). 가짜 시계에서는 T를 정해 둔다
async function night(p, fix) {
  const pts = await padPts(p); await touch(p, 'touchStart', pts); await phaseIs(p, 'night');
  if (fix) await p.evaluate(fix => { N.T = fix.T ?? 30; N.wakeAt = N.t0 + N.T * 1000; N.signs = { real: !!fix.real, fakes: [] }; N.gem = fix.gem || null; }, fix);
  return pts;
}
const noBraces = p => st(p, () => !/[{}]|undefined|NaN|null/.test(app.innerText));

(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
  try {
    // ---- 60초 동안 손을 안 대면 화면이 안 넘어가고 rAF가 안 돈다(2-9.6, 3-11.7). 다른 시험과 함께 돌린다
    const idle = (async () => {
      const p = await open(b, 3, 'near'); await p.waitForTimeout(500); const r0 = await st(p, () => __raf); await begin(p); await wait(QUICK ? 8000 : 60000);
      ok('손을 안 댄 동안 화면이 안 넘어가고 rAF가 안 돈다', await st(p, () => G.at === 'den' && G.n === 0 && N.phase === 'ready') && await st(p, () => __raf) - r0 <= 4, `rAF ${await st(p, () => __raf) - r0}`);
      ok('idle 쪽에 오류가 없다', !p.err.length, p.err.join('|')); await p.ctx.close();
    })();

    // ---- 1. 첫 화면 → 큰 단추 → 자리 누르기: 누름 셋 만에 금화가 쌓인다. 규칙 화면이 없다
    let p = await open(b, 2, 'near'); await shot(p, 'home');
    ok('빈 저장에서 보드게임방 상자 → 규칙 화면 없이 굴 화면', await st(p, () => RULES && Object.keys(RULES).length === 0 && home && document.querySelector('.go[data-a=begin]') != null));
    await p.evaluate(() => { last = -1e9; }); await p.locator('.go[data-a=begin]').tap();                    // 누름 1
    ok('단추 한 번에 굴 화면(규칙 화면·이야기 글 없음)', await st(p, () => G.at === 'den' && !/새 규칙|알겠어요/.test(app.innerText)));
    let pts = await padPts(p); await touch(p, 'touchStart', [pts[0]]);                                      // 누름 2
    ok('한 명이 누르면 그 자리가 환해지고 기다려 줘요 글', await st(p, () => document.querySelector('.pad.down') != null && $('line').textContent === LINE.wait));
    await touch(p, 'touchStart', pts);                                                                      // 누름 3(둘이 다 누르면 0.3초 뒤 시작)
    await phaseIs(p, 'night'); await p.waitForTimeout(700); await shot(p, 'night-2p');
    ok('누름 셋 만에 금화가 쌓인다(숫자가 오른다)', await st(p, () => +N.P[0].num.textContent > 0 && +N.P[1].num.textContent > 0 && N.P.length === 2));
    ok('밤 도중에 render를 부르지 않는다(DOM이 그대로)', await st(p, () => document.getElementById('pads') === N.board));
    // T는 DOM·저장·G 어디에도 없다
    const leak = await p.evaluate(() => { const T = String(N.T).slice(0, 8), w = String(N.wakeAt).slice(0, 9); const all = document.documentElement.outerHTML + JSON.stringify(G) + JSON.stringify({ ...localStorage }); return { T: all.includes(T), w: all.includes(w), keys: Object.keys(G).filter(k => /^(T|wake)$/i.test(k)) }; });
    ok('T가 DOM·저장·G에 없다', !leak.T && !leak.w && !leak.keys.length, JSON.stringify(leak));
    await lift(p); await after(p); await p.waitForTimeout(200);

    // ---- 2. 1000밤의 T
    for (const id of ['sleepy', 'light', 'sly', 'gem']) {
      const r = await p.evaluate(id => { const d = DRAGONS.find(x => x.id === id); let s = 0, mx = 0, mn = 1e9; for (let i = 0; i < 1000; i++) { const T = rollT(d); s += T; mx = Math.max(mx, T); mn = Math.min(mn, T); } return { mean: s / 1000, mx, mn, want: d.t0 + d.m, cap: d.cap, t0: d.t0 }; }, id);
      ok(`${id}: 1000밤 T 평균이 t0+m의 ±10% 안, cap을 안 넘는다`, Math.abs(r.mean / r.want - 1) <= 0.1 && r.mx <= r.cap && r.mn >= r.t0, JSON.stringify(r));
    }
    ok('잠꾸러기 용은 첫 밤에 2.5초 안에는 안 깨고, 뒤 밤은 더 얕게 잔다', await p.evaluate(() => { let a = 99, b = 0; for (let i = 0; i < 2000; i++) { a = Math.min(a, rollT(DRAGONS[0], 0)); b += rollT(DRAGONS[0], 2) < 2.5; } return a >= 2.5 && b > 400; }));
    ok('가짜 조짐은 T−1.2초 뒤로는 없다', await p.evaluate(() => { for (let i = 0; i < 2000; i++) { const T = 2 + Math.random() * 10, s = planSigns(DRAGONS[2], T); if (s.fakes.some(([a]) => a >= T - 1.2)) return false; } return true; }));
    ok('소리 내는 코드가 없다', !/speechSynthesis|AudioContext|new Audio|\.play\(\)\s*;?\s*\/\/ 소리/.test(rd('dragon/game.js') + rd('dragon/data.js')));
    await p.ctx.close();

    // ---- 3. 셈을 정확히(가짜 시계): 혼자 남으면 ALONE배, 뗀 자리는 잠긴다, 마지막 밤은 2씩+보석, 통로의 혼자인 편은 SOLO
    p = await open(b, 2, 'near', { clock: 1 }); await begin(p);
    await night(p, { T: 30 }); await adv(p, 1000);
    same('한 줌(5)에서 시작해 1초에 rate개(잠꾸러기 3개)', await st(p, () => N.P.map(q => q.shown)), [8, 8]);
    await adv(p, 1000); pts = await padPts(p); await touch(p, 'touchEnd', [pts[0]]); await p.waitForTimeout(350);               // 2초에 첫째가 뗀다
    await touch(p, 'touchStart', [pts[0]]); await p.waitForTimeout(80);                                                      // 뗀 자리를 다시 눌러도
    ok('뗀 자리는 그 밤에 다시 눌러도 안 센다(챙겼다 그대로)', await st(p, () => N.P[0].out === 1 && N.P[0].val === 11 && N.down.size === 1 && N.P[0].num.textContent === PAD.out), JSON.stringify(await st(p, () => [N.P[0].val, N.down.size])));
    ok('혼자 남으면 굵어지고 처음 한 번은 글로', await st(p, () => N.alone === 1 && N.P[1].el.classList.contains('alone') && $('line').textContent === LINE.alone));
    await adv(p, 1000); await shot(p, 'night-alone'); await lift(p);                                        // 3초에 둘째가 뗀다
    await after(p); same('혼자 남은 뒤 ALONE배: 2초에 5+6=11, 3초에 11+4.5→15', await st(p, () => G.bag), [11, 15]);
    ok('모두 떼면 끝, 남은 시간이 4초를 넘으면 far', await st(p, () => G.last === LINE.far && G.n === 1 && G.hist.length === 1));
    same('자루 합이 밤마다의 합', await st(p, () => G.bag.map((_, i) => G.hist.reduce((s, h) => s + h.find(x => x[0] === i)[1], 0))), [11, 15]);
    // 둘째 밤: 처음 혼자 남아도 글은 없고 굵은 금화만
    await touch(p, 'touchStart', await padPts(p)); await phaseIs(p, 'night'); await p.evaluate(() => { N.T = 30; N.wakeAt = N.t0 + 30000; N.signs = { real: false, fakes: [] }; N.gem = null; });
    await adv(p, 500); pts = await padPts(p); await touch(p, 'touchEnd', [pts[0]]); await p.waitForTimeout(80);
    ok('그 판에서 두 번째 혼자 남기엔 글 없이 굵은 금화만', await st(p, () => N.P[1].el.classList.contains('alone') && N.P[0].out === 1 && $('line').textContent === ''));
    await lift(p); await after(p);
    // 마지막 밤: 2씩 오르고 보석이 떨어진다
    await st(p, () => { G.n = 2; render(); }); await night(p, { T: 30, gem: { at: 0.5, fall: 1, worth: 8 } }); await adv(p, 1100); await shot(p, 'night-gem');
    await adv(p, 500); ok('보석이 떨어지면 쥔 모두가 +worth', await st(p, () => N.P.every(q => q.bonus === 8)));
    await adv(p, 400); pts = await padPts(p); await touch(p, 'touchEnd', [pts[0]]); await adv(p, 1000); await lift(p); await after(p);
    same('마지막 밤은 금화 둘씩+보석: 2초에 11×2+8, 혼자 남아 3초에 15×2+8', await st(p, () => G.hist.at(-1).map(x => x[1])), [30, 38]);
    await st(p, () => 0); await p.waitForFunction(() => G.at === 'end' && document.querySelector('[data-a=again]'), null, { timeout: 5000 });
    const g = await st(p, () => ({ k: G.k, top: G.top, mx: G.mx, prog: JSON.stringify(prog) })); same('이긴 사람(둘째)과 도장(금화 수에 맞게)', [g.top, g.k, g.prog], [[1], g.mx >= 60 ? 0 : g.mx >= 40 ? 1 : 2, `{"0":${g.k}}`]);
    ok('끝 화면에 승자와 금화 수, 우리 기록', await st(p, () => /둘째 승! 금화 \d+개/.test(app.innerText) && /우리 기록: 금화 \d+개/.test(app.innerText)));
    await shot(p, 'end-2p');
    // 깼다: 늦게 뗀 자리는 꽝, 자루는 그대로 / 깨기 직전에 뗀 이벤트는 받아 준다(0.15초 유예)
    await press(p, '[data-a=again]'); await night(p, { T: 1, real: true }); await adv(p, 400); await shot(p, 'night-sign'); await adv(p, 1200); await p.waitForTimeout(400);
    same('용이 깨면 쥐고 있던 것은 꽝, 자루는 그대로', [await st(p, () => G.bag), await st(p, () => LINE.woke.includes(G.last))], [[0, 0], true]);
    await shot(p, 'night-woke'); await lift(p);
    await p.waitForTimeout(300); pts = await night(p, { T: 1 }); await adv(p, 1050);
    same('깨는 순간 직전의 떼기는 늦게 처리돼도 챙긴 것', await st(p, () => { release(N.P[0].i, N.wakeAt - 10); return [N.phase, N.P[0].out, N.P[0].val]; }), ['woke', 1, 7]);
    await p.waitForTimeout(400); same('유예 뒤 남은 자리만 꽝', await st(p, () => G.bag), [7, 0]);
    ok('화면에 {} undefined NaN이 없다', await noBraces(p)); ok('셈 쪽 오류가 없다', !p.err.length, p.err.join('|')); await p.ctx.close();

    // ---- 3-1. 검수에서 잡은 흠: 손가락이 튐, 마지막 밤이 안 보임, 둘째 번 깰 때 안 흔들림, 끝 화면 헛누름, 처음 하는 손
    p = await open(b, 2, 'near', { clock: 1 }); await begin(p);
    ok('처음 하는 폰은 자리마다 꾹 누르는 손이 보인다', await st(p, () => document.querySelectorAll('.pad .hand-show').length === 2));
    await wait(600); await shot(p, 'den-first'); await night(p, { T: 30 }); await adv(p, 1000); pts = await padPts(p); await touch(p, 'touchEnd', [pts[0]]); await p.waitForTimeout(60);
    ok('떼면 곧바로 챙긴 것으로 보이고 짝은 굵어진다', await st(p, () => N.P[0].out === 1 && N.P[1].el.classList.contains('alone')));
    await touch(p, 'touchStart', [pts[0]]); await p.waitForTimeout(60); await adv(p, 1000);
    same('흔들려 튄 손가락(0.25초 안)은 안 뗀 것으로 잇고, 짝의 굵은 금화도 되돌린다', await st(p, () => [N.P.map(q => q.shown), N.P[0].out, N.alone, $('line').textContent, document.querySelectorAll('.alone').length]), [[11, 11], 0, 0, '', 0]);
    await lift(p); await p.waitForTimeout(60); await touch(p, 'touchStart', pts); await p.waitForTimeout(400); ok('둘이 함께 튀어도 밤이 이어진다', await st(p, () => N.phase === 'night' && N.P.every(q => !q.out) && N.alone === 0));
    await lift(p); await after(p); same('이어 누른 뒤에 떼면 그만큼', await st(p, () => G.bag), [11, 11]); ok('한 번 해 본 폰에는 손이 안 나온다', await st(p, () => { render(); return !document.querySelector('.hand-show'); }));
    for (const k of [1, 2]) { await night(p, { T: 1 }); await adv(p, 1050); ok(`용이 깰 때마다 화면이 흔들리고 콧김이 분다(${k}번째)`, await st(p, () => $('cave').getAnimations().length + $('gust').getAnimations({ subtree: true }).length >= 4)); await p.waitForTimeout(300); await lift(p); await st(p, () => { G.n = 1; }); }
    await st(p, () => { G.n = 2; render(); }); const look = () => st(p, () => [getComputedStyle($('cave'), '::after').content, getComputedStyle(document.querySelector('#dragon svg path')).fill]); const gl = await look(); ok('마지막 밤은 더미 옆에 ×2가 보이고 더미가 보석 색', /×2/.test(gl[0]) && gl[1] !== 'rgb(184, 132, 31)', gl.join());
    await shot(p, 'den-last'); await night(p, { T: 1 }); await adv(p, 800); await shot(p, 'night-last'); await st(p, () => { N.P.forEach(q => release(q.i, N.t0 + 900)); }); await p.waitForFunction(() => G.at === 'end' && document.querySelector('[data-a=again]'), null, { timeout: 5000 });
    await st(p, () => document.querySelector('[data-a=again]').click()); ok('결과가 막 나타난 순간의 헛누름은 [한 판 더]로 안 친다', await st(p, () => G.at === 'end')); await lift(p); ok('검수 시험에 오류가 없다', !p.err.length, p.err.join('|')); await p.ctx.close();

    p = await open(b, 3, 'aisle', { clock: 1 }); await begin(p); await st(p, () => { G.order = 0; render(); });
    ok('통로 셋: 첫 편은 혼자, 자리 하나', await st(p, () => document.querySelectorAll('.pad').length === 1 && !document.querySelector('.hand') && $('line').textContent === LINE.rule));
    await night(p, { T: 30 }); await adv(p, 2000); await lift(p); await after(p);
    same('혼자인 편은 처음부터 SOLO배(5+3×1.15×2초=11.9 → 11), ALONE 없음', await st(p, () => [G.bag[0], N.alone]), [11, 0]);
    await p.ctx.close();

    // ---- 4. 진짜 손가락: 떼는 순서 여러 가지, 무리한 손가락, pointercancel·화면 가림은 꽝이 아니다
    p = await open(b, 4, 'near'); await begin(p); const orders = [[0, 1, 2, 3], [3, 2, 1, 0], [1, 3, 0, 2], [2, 0, 3, 1]];
    for (const ord of orders.slice(0, 3)) {
      pts = await night(p); await p.evaluate(() => { N.T = 20; N.wakeAt = N.t0 + 20000; });
      for (const k of ord.slice(0, 3)) { await wait(rand(80, 200)); await touch(p, 'touchEnd', [pts[k]]); }
      await wait(150); await lift(p); await after(p);
      const r = await st(p, () => ({ out: N.P.map(q => q.out), bust: N.P.map(q => q.bust), val: N.P.map(q => q.val), n: G.n }));
      ok(`넷이 ${ord.join('')} 순서로 떼면 모두 챙겼다`, r.out.every(x => x === 1) && r.bust.every(x => !x), JSON.stringify(r));
      ok('먼저 뗀 사람일수록 적다(뗀 시각 차이만큼)', r.val[ord[0]] <= r.val[ord[3]], JSON.stringify(r.val));
    }
    // 셋째 손가락·같은 자리의 둘째 손가락
    await p.ctx.close(); p = await open(b, 2, 'near'); await begin(p); pts = await padPts(p);
    await touch(p, 'touchStart', [pts[0], [pts[0][0] + 20, pts[0][1] + 20, 7]]); await p.waitForTimeout(80);
    ok('자리마다 손가락 하나(같은 자리의 둘째 손가락은 버린다)', await st(p, () => N.down.size === 1)); await lift(p);
    await touch(p, 'touchStart', pts); await touch(p, 'touchStart', [...pts, [180, 300, 9]]); await phaseIs(p, 'night');
    ok('셋째 손가락은 버린다', await st(p, () => N.down.size === 2)); await lift(p); await after(p);
    // 0.3초 안에 다시 뗐다: 시작하지 않는다
    await touch(p, 'touchStart', pts); await wait(100); await touch(p, 'touchEnd', [pts[0]]); await wait(500);
    ok('0.3초 안에 떼면 밤이 시작되지 않는다', await st(p, () => N.phase === 'ready' || N.phase === 'after') && await st(p, () => N.P == null || N.P[0].acc === 0)); await lift(p);
    // pointercancel
    await p.evaluate(() => render()); pts = await padPts(p); await touch(p, 'touchStart', pts); await phaseIs(p, 'night'); await wait(400);
    const T1 = await st(p, () => N.T), snap = () => st(p, () => JSON.stringify([G.n, G.bag, G.busts, G.hist.length])), s0 = await snap(); await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }); await wait(200);
    ok('pointercancel은 꽝이 아니다: 같은 밤의 준비로, 자루 그대로', await st(p, () => N.phase === 'ready' && N.down.size === 0) && await snap() === s0 && await st(p, () => $('line').textContent.length > 3 && !document.querySelector('.pad.bust')), await snap());
    pts = await padPts(p); await touch(p, 'touchStart', pts); await phaseIs(p, 'night'); ok('다시 시작하면 새 T', (await st(p, () => N.T)) !== T1);
    await st(p, () => { Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); delete document.hidden; });
    await wait(150); ok('화면을 가렸다 돌아오면 같은 밤의 준비', await st(p, () => N.phase === 'ready') && await snap() === s0, await snap()); await lift(p);
    pts = await padPts(p); await touch(p, 'touchStart', pts); await phaseIs(p, 'night'); await st(p, () => dispatchEvent(new Event('blur'))); await wait(150);
    ok('안내 창(blur)도 같은 밤의 준비', await st(p, () => N.phase === 'ready') && await snap() === s0); await lift(p);
    // 준비 중 cancel은 그냥 뗀 것
    pts = await padPts(p); await touch(p, 'touchStart', [pts[0]]); await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }); await wait(100);
    ok('준비 중의 cancel은 누름이 풀린 것', await st(p, () => N.down.size === 0 && !document.querySelector('.pad.down')));
    // 프레임이 밀려도 먼저 뗀 사람이 손해 보지 않는다(실제 시각): 메인 스레드를 1.4초 막은 사이에 떼고, 깨는 때는 그 사이에 지난다
    pts = await night(p); await p.evaluate(() => { N.T = 1.5; N.wakeAt = N.t0 + 1500; N.signs = { real: false, fakes: [] }; });
    const busy = p.evaluate(() => { const s = performance.now(); while (performance.now() - s < 1400); }); await wait(500);
    const end1 = touch(p, 'touchEnd', [pts[0]]); await busy; await end1; await wait(400);
    const jk = await st(p, () => ({ out: N.P[0].out, bust: N.P[0].bust, val: N.P[0].val, bust1: N.P[1].bust })); ok('메인 스레드가 밀려도 깨기 전에 뗀 사람은 챙긴다', jk.out === 1 && !jk.bust && jk.val >= 1 && jk.bust1 === 1, JSON.stringify(jk));
    await lift(p); await wait(2300); ok('실제 손가락 쪽에 오류가 없다', !p.err.length, p.err.join('|')); await p.ctx.close();

    // ---- 5. 2·3·4명 × 나란히·통로로 끝까지 (봇)
    let allBusts = 0; const cfgs = QUICK ? [[2, 'near'], [3, 'aisle'], [4, 'aisle']] : [[2, 'near'], [3, 'near'], [4, 'near'], [2, 'aisle'], [3, 'aisle'], [4, 'aisle']];
    for (const [n, seat] of cfgs) await Promise.all([0].map(async () => {
      const p = await open(b, n, seat), tag = `${n}명 ${seat}`; await begin(p); const s = { turns: 0, hands: 0, nights: 0, busts: 0, solo: 0, bad: [] }; let prev = 0;
      for (let guard = 0; guard < 40; guard++) {
        await p.waitForFunction(() => G.at === 'end' || N && (N.phase === 'ready' || N.phase === 'after' && !N.final), null, { timeout: 12000 }); if (await st(p, () => G.at) === 'end') break;
        if (await st(p, () => G.turn === 1 && G.n === 0) && !s.hands) { s.hands++; s.handLine = await st(p, () => [!!document.querySelector('.hand'), !!document.querySelector('.front'), app.innerText.includes(LINE.turn.split('{')[0]) || /차례/.test(app.innerText)]); if (n === 3 && seat === 'aisle') await shot(p, 'hand'); }
        if (guard === 1 && n === 4 && seat === 'near') await shot(p, 'den-4p');
        pts = await padPts(p); await touch(p, 'touchStart', pts); await phaseIs(p, 'night');
        const mode = ['all', 'stagger', 'bust'][guard % 3]; s.solo += await st(p, () => +N.solo);
        if (mode === 'bust') await p.evaluate(() => { N.T = 0.9; N.wakeAt = N.t0 + 900; N.signs = { real: true, fakes: [] }; });
        await wait(rand(250, 400));
        if (mode !== 'all') for (const q of pts.slice(0, Math.max(0, pts.length - 1))) { await wait(rand(60, 160)); await touch(p, 'touchEnd', [q]); }
        if (mode === 'bust') await after(p); else await lift(p);
        await after(p); await lift(p);
        const r = await st(p, () => ({ xor: N.P.every(q => !!q.out !== !!q.bust), sum: G.bag.reduce((a, b) => a + b, 0), hist: G.hist.flat().reduce((a, x) => a + x[1], 0), busts: G.busts, guard: N.P.length }));
        if (!r.xor) s.bad.push('챙김/꽝이 겹침'); if (r.sum !== r.hist) s.bad.push(`자루 ${r.sum} ≠ 기록 ${r.hist}`); s.nights++; s.busts = r.busts;
      }
      await p.waitForFunction(() => G.at === 'end' && document.body.dataset.at === 'end', null, { timeout: 8000 }); allBusts += s.busts;
      const e = await st(p, () => ({ turn: G.turn, nights: G.hist.length, text: app.innerText, bag: G.bag, head: G.top.length, mx: G.mx, show: !!document.querySelector('[data-a=show]'), k: G.k, prog: prog[0] }));
      ok(`${tag}: 끝까지 갔다(밤 ${e.nights}번: 나란히 3, 통로는 3+3)`, e.nights === (seat === 'aisle' ? 6 : 3), `${e.nights}`);
      ok(`${tag}: 통로의 건네기는 1번, 나란히는 0번`, s.hands === (seat === 'aisle' ? 1 : 0) && e.turn === (seat === 'aisle' ? 1 : 0), JSON.stringify(s));
      if (seat === 'aisle') ok(`${tag}: 건넬 때 건네기 줄·앞 편 자루·차례 글이 있다`, s.handLine.every(Boolean), JSON.stringify(s.handLine));
      ok(`${tag}: 끝 화면의 [건너편에도 보여 주기]는 통로에서만`, e.show === (seat === 'aisle'));
      ok(`${tag}: 자루 합이 밤마다의 합, 도장이 남는다`, !s.bad.length && e.prog === e.k, s.bad.join('|'));
      ok(`${tag}: 끝 화면에 {}·undefined가 없다`, await noBraces(p)); if (n >= 3 && seat === 'near' || n === 2 && seat === 'aisle') await shot(p, `end-${n}${seat}`);
      ok(`${tag}: 오류가 없다`, !p.err.length, p.err.join('|'));
      if (seat === 'aisle') { await press(p, '[data-a=show]'); ok(`${tag}: 건너편에 보여 주기는 건네기 줄, 돌려받으면 돌아온다`, await st(p, () => !!document.querySelector(".hand") && G.show === true)); await press(p, '[data-a=show]'); }
      // 한 판 더: 같은 용, 자리 그대로, 자루 0부터
      await press(p, '[data-a=again]'); ok(`${tag}: [한 판 더]는 같은 용·자리 그대로 자루 0부터`, await st(p, () => G.at === 'den' && G.n === 0 && G.turn === 0 && G.bag.every(x => x === 0) && G.ch === 0 && G.seat === seatNow()));
      await p.ctx.close();
    }));

    ok('봇이 꽝 쪽도 다녀왔다(용이 깬 밤이 있었다)', allBusts > 0, String(allBusts));

    // ---- 6. 끝 화면의 글(이김·비김·0개·조사·도장), 용 고르기, 다시 하기, 사람이 바뀐 채 이어 하기, 새로 고침
    p = await open(b, 3, 'near'); await begin(p, 4);
    ok('아무 용은 밤마다 다른 용(섞음)에서 나온다', await st(p, () => G.dr.every(id => DRAGONS[4].mix.includes(id))));
    for (const [bag, want, k] of [[[65, 5, 5], /첫째 승! 금화 65개/, 0], [[45, 45, 3], /비겼다/, 1], [[0, 0, 0], /아무도 못 챙겼다/, 2], [[10, 20, 3], /둘째 승! 금화 20개/, 2]]) {
      await st(p, () => { G.at = 'den'; G.n = 2; }); await p.evaluate(bag => { G.bag = bag; G.scored = 0; G.at = 'end'; score(); render(); }, bag);
      ok(`끝 화면 ${bag}: ${want}`, want.test(await st(p, () => app.innerText)) && await st(p, () => G.k) === k, await st(p, () => app.innerText));
    }
    ok('진 사람 하나에게 용 이야기 한 줄, 조사가 맞는다', await st(p, () => { const t = document.querySelector('.lose')?.textContent || ''; return /(첫째|셋째)/.test(t) && !/[{}]/.test(t) && /(은|는|이|가|의)/.test(t); }));
    await st(p, () => { prog = {}; G.bag = [70, 0, 0]; G.scored = 0; score(); }); same('금화 60개 이상은 👑, 40개 이상은 💰', [await st(p, () => G.k), await st(p, () => { G.bag = [45, 0, 0]; score(); return G.k; })], [0, 1]);
    ok('끝 화면의 도움에서 [이 판 새로 하기]', await st(p, () => canRedo()));
    await p.evaluate(() => { who = ['첫째', '둘째']; roster = who.map(n => ({ n, on: true })); syncWho(); G.bag = [5, 5, 5]; last = -1e9; BASE.resume(); });
    ok('사람이 바뀐 채 이으면 그 판을 자루 0부터 새 편으로', await st(p, () => G.at === 'den' && G.bag.length === 2 && G.bag.every(x => x === 0) && G.n === 0));
    await st(p, () => { G.at = 'end'; G.bag = [1, 2, 3]; G.scored = 0; score(); render(); }); await press(p, '[data-a=other]'); await p.waitForFunction(() => home && G === null, null, { timeout: 3000 }).then(() => ok('[다른 용 고르기]는 첫 화면으로(하던 판은 지운다)', true), () => ok('[다른 용 고르기]는 첫 화면으로(하던 판은 지운다)', false));
    await p.ctx.close();
    p = await open(b, 2, 'near'); await begin(p); pts = await padPts(p); await touch(p, 'touchStart', pts); await phaseIs(p, 'night'); await wait(300); await lift(p); await after(p);
    const bag1 = await st(p, () => G.bag); await p.reload(); await press(p, '[data-a=resume]');
    ok('새로 고침: 같은 밤의 준비, 자루는 남는다', await st(p, () => G.at === 'den' && G.n === 1 && N.phase === 'ready') && JSON.stringify(await st(p, () => G.bag)) === JSON.stringify(bag1));
    ok('결과 글과 다음 글이 그 화면에 나온다', await st(p, () => $('line').textContent.length > 3 && $('sub').textContent === LINE.next));
    await p.ctx.close();

    // ---- 7. 360×640에서 스크롤 없이 보인다 (2-9.7, 3-11.8)
    for (const [W, H] of [[360, 640], [320, 568]]) for (const [n, seat] of [[2, 'near'], [3, 'near'], [4, 'near'], [3, 'aisle'], [4, 'aisle']]) {
      p = await open(b, n, seat); await p.setViewportSize({ width: W, height: H }); const homeBtn = await p.locator('.go[data-a=begin]').boundingBox(); ok(`${n}명 ${seat}: 첫 화면의 큰 단추가 스크롤 없이 보인다`, homeBtn && homeBtn.y + homeBtn.height <= H, JSON.stringify(homeBtn));
      await begin(p); if (seat === 'aisle') { await st(p, () => { G.turn = 1; G.n = 0; G.bag[G.order % 2 ? 2 : 0] = 7; render(); }); }
      const m = await p.evaluate(() => ({ h: document.documentElement.scrollHeight, rects: [...document.querySelectorAll('.pad')].map(e => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.right, r.bottom]; }), cave: document.getElementById('cave').getBoundingClientRect().height }));
      ok(`${n}명 ${seat}: 굴 화면이 스크롤 없이 한눈에`, m.h <= H + 1 && m.rects.every(([x, y, r, bt]) => x >= 0 && r <= W && bt <= H && r - x >= 48 && bt - y >= 48) && m.cave >= (H < 600 ? 70 : 90), JSON.stringify(m));
      const sp = await p.evaluate(() => { G.turn = 0; G.n = 2; render(); const P = N.board; P.classList.add('night'); const bad = []; for (const c of ['out', 'bust']) for (const e of P.children) { e.className = 'pad ' + c; e.querySelector('.num').textContent = PAD[c]; e.querySelector('.bag b').textContent = 128; const r = e.getBoundingClientRect(); for (const k of e.querySelectorAll('.nm,.num,.bag')) { const q = k.getBoundingClientRect(); if (q.top < r.top - 1 || q.bottom > r.bottom + 1 || q.left < r.left - 2 || q.right > r.right + 2) bad.push(c + ':' + k.className); } } return bad; });
      ok(`${W} ${n}명 ${seat}: 챙김·들킴 글이 자리 안에 든다`, !sp.length, sp.join()); await shot(p, `pads-${W}-${n}${seat}`);
      if (n === 3 && seat === 'aisle') await shot(p, 'den-hand');
      await p.evaluate(() => { G.at = 'end'; G.bag = G.bag.map((_, i) => 20 * (i + 1)); G.scored = 0; score(); render(); }); const ag = await p.locator('[data-a=again]').boundingBox();
      ok(`${n}명 ${seat}: 끝 화면의 [한 판 더]가 스크롤 없이 보인다`, ag && ag.y + ag.height <= H, JSON.stringify(ag)); await p.ctx.close();
    }
    await idle; ok('시험 시간이 3분 안쪽', (Date.now() - T0) / 1000 < 180, `${((Date.now() - T0) / 1000).toFixed(0)}초`);
  } finally { await b.close(); fs.rmSync(dir, { recursive: true, force: true }); }
  console.log(bad ? `\n실패 ${bad}개 (${((Date.now() - T0) / 1000).toFixed(0)}초)` : `\n모두 통과 (${((Date.now() - T0) / 1000).toFixed(0)}초)`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
