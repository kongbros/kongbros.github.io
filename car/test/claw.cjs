// 「밀당 뽑기」 시험: design4.md 4-11 합격 기준과 design2.md 2-9 · design4.md 3절 공통 합격 기준.
// 실행: PLAYWRIGHT=<경로> node car/test/claw.cjs [그림 폴더]      QUICK=1 이면 핵심만(인원·자리 셋, 셈 몇 가지). NEW=1 이면 12번만
// 손가락은 CDP Input.dispatchTouchEvent(진짜 터치). 사람처럼 줄 칸을 끌어 집게를 몰고, 끝 시각은 G.t를 줄여 당긴다.
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), fs = require('fs'), os = require('os'), path = require('path');
const SRC = path.resolve(__dirname, '..'), SHOTS = process.argv[2], QUICK = !!process.env.QUICK, T0 = Date.now();
let bad = 0; const ok = (t, v, x = '') => { console.log(v ? '통과' : '실패', t, v ? '' : x); if (!v) bad++; };

// ---- 시험 대상: build.py와 같은 순서(data, common, quiet, game)로 붙인다. 글꼴은 시험에 필요 없어 뺀다
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'claw-')), rd = f => fs.readFileSync(path.join(SRC, f), 'utf8');
fs.writeFileSync(path.join(dir, 'index.html'), rd('claw/page.html').replace('/*FONTS*/', '').replace('/*QUIET*/', () => rd('quiet.css')).replace('/*SCRIPTS*/', () => ['claw/data.js', 'common.js', 'quiet.js', 'claw/game.js'].map(rd).join('\n')));
const URL = 'file://' + path.join(dir, 'index.html'), D = require(path.join(SRC, 'claw/data.js'));
const NAMES = ['첫째', '둘째', '셋째', '넷째'], wait = ms => new Promise(r => setTimeout(r, ms)), shot = (p, n) => SHOTS && p.screenshot({ path: `${SHOTS}/claw-${n}.png` });

async function open(b, n = 2, seat = 'near', o = {}) {      // o.pulled: 연습을 마친 이름들, o.names, o.w·o.h: 화면 크기
  const c = await b.newContext({ viewport: { width: o.w || 360, height: o.h || 640 }, hasTouch: true, isMobile: true, deviceScaleFactor: SHOTS ? 2 : 1 }), p = await c.newPage(); p.err = [];
  p.on('pageerror', e => p.err.push(e.message));
  await p.addInitScript(([n, seat, ns, pulled]) => {
    window.__raf = 0; const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => { window.__raf++; return raf(f); };
    window.__spoken = 0; try { Object.defineProperty(window, 'speechSynthesis', { value: { speak() { window.__spoken++; }, cancel() {}, getVoices: () => [{ lang: 'ko-KR', name: 'Yuna' }], addEventListener() {} } }); } catch {}
    if (!localStorage.getItem('car.all')) { localStorage.setItem('car.all', JSON.stringify(ns.map(x => ({ n: x, on: true })))); localStorage.setItem('car.who', JSON.stringify(ns)); localStorage.setItem('car.seat', JSON.stringify({ [n]: seat })); if (pulled) localStorage.setItem('claw1.pulled', JSON.stringify(ns)); }
  }, [n, seat, o.names || NAMES.slice(0, n), o.pulled]);
  await p.goto(URL); p.ctx = c; p.cdp = await c.newCDPSession(p); return p;
}
const touch = (p, type, pts) => p.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
const begin = (p, ch = 0) => p.evaluate(ch => { last = -1e9; BASE.begin(ch); }, ch);
const press = (p, a) => p.evaluate(a => { last = -1e9; document.querySelector(`[data-a=${a}]`).click(); }, a);
const st = (p, f, a) => p.evaluate(f, a), clean = p => st(p, () => !/[{}]|undefined|NaN/.test(app.innerText));
const fits = p => st(p, () => document.documentElement.scrollHeight <= innerHeight && document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('button.go')].every(e => e.getBoundingClientRect().bottom <= innerHeight));

// ---- 손: 줄 칸(화면 y 456 아래)에서 두 손가락. 칸 끝에 닿으면 떼고 반대쪽을 다시 잡는다(우물 두레박)
class Hands {
  constructor(p, cross = 0) { this.p = p; this.f = [null, null]; this.cross = cross; }
  pts() { return this.f.map((f, i) => f && [i ? 270 : 90, f.y, i]).filter(Boolean); }
  async down(k, y = 540) { this.f[k] = { y }; await touch(this.p, 'touchStart', this.pts()); }
  async move(ys) { this.f.forEach((f, i) => { if (f && ys[i] != null) f.y = ys[i]; }); await touch(this.p, 'touchMove', this.pts()); }
  async up(k) { const f = this.f[k]; await touch(this.p, 'touchEnd', [[k ? 270 : 90, f.y, k]]); this.f[k] = null; }
  async upAll() { for (const k of [0, 1]) if (this.f[k]) await this.up(k); }
  // 두 손가락을 dys(아래가 +)만큼 다섯 걸음에 나눠 끈다
  async drag(dys) { for (let i = 0; i < 5; i++) { await this.move(dys.map((d, k) => this.f[k] && d ? this.f[k].y + d / 5 : null)); await wait(30); } }
  // 집게를 (tx,ty)로. act: 움직일 줄(0 왼쪽 1 오른쪽)
  async goto(tx, ty, { act = [0, 1], step = 10, tol = 6, max = 260 } = {}) {
    const T = [Math.hypot(tx - RIGS.PL[0], ty - RIGS.PL[1]), Math.hypot(tx - RIGS.PR[0], ty - RIGS.PR[1])];
    for (let n = 0; n < max; n++) {
      const S = await st(this.p, () => ({ want: N.S.want, x: N.S.x, y: N.S.y })), err = [0, 1].map(i => S.want[i] - T[i]);
      if (act.every(i => Math.abs(err[i]) < 3) && Math.hypot(S.x - tx, S.y - ty) < tol) return true;
      const ys = [null, null];
      for (const i of act) {
        const k = this.cross ? 1 - i : i, dy = Math.max(-step, Math.min(step, err[i] / D.RIG.PULL)); if (!this.f[k]) await this.down(k, dy > 0 ? 470 : 610);
        let y = this.f[k].y + dy; if (y > 612 || y < 466) { await this.up(k); await this.down(k, dy > 0 ? 470 : 610); y = this.f[k].y + dy; } ys[k] = y;
      }
      await this.move(ys); await wait(20);
    }
    return false;
  }
  // 인형 d를 집어 제 바구니(side)에 넣는다. 끝나면 손은 뗀다
  async deliver(d, side, o = {}) {
    await this.goto(d.x, 236); await this.goto(d.x, 298, { step: 5 }); const held = await sleepUntil(this.p, () => !!N.S.hold, 700); if (!held) return false;      // 닿고 0.08초 뒤에 잡는다. 바로 묻지 않고 기다린다
    await this.goto(d.x, 190, { step: 7 }); if (o.before) await o.before(); const bx = side ? 316 : 44;
    await this.goto((d.x + bx) / 2, 160, { step: 8 }); await this.goto(bx, 168, { step: 8 }); await this.p.waitForFunction(() => !N.S.hold, null, { timeout: 2500 }).catch(() => {});
    return !(await st(this.p, () => !!N.S.hold));
  }
}
const RIGS = D.RIG;
const dolls = p => st(p, () => N.S.dolls.filter(d => d.on).map(({ x, c, kind, pt }) => ({ x, c, kind, pt })));
const pick = (ds, side, match) => ds.find(d => match ? d.c === side : true) || ds[0];
// 지금 짝의 한 판: 인형 하나를 넣고(연습이면 그것으로 연습 끝) 손을 뗀다. 점수가 오르면 참
async function one(p, h, side = 0, match = 1) {
  for (let k = 0; k < 3; k++) {      // 떨어지면 사람처럼 다시 한다
    const before = await st(p, () => G.pts[0] + G.pts[1]), lesson = await st(p, () => learning()), d = pick(await dolls(p), side, match);
    const done = await h.deliver(d, match ? d.c < 0 ? side : d.c : side); await h.upAll(); await wait(300);
    if (done && (lesson || (await st(p, () => G.pts[0] + G.pts[1])) > before)) return true;
  }
  return false;
}
const sleepUntil = async (p, f, ms = 6000) => { try { await p.waitForFunction(f, null, { timeout: ms }); return true; } catch { return false; } };

// ---- 한 판 끝까지(연습 → 진짜 → 시간 끝 → 다음 짝 → 끝 화면). 인원·자리·뽑기
async function full(b, n, seat, ch, tag) {
  const p = await open(b, n, seat), h = new Hands(p, BOOTHS[ch].cross), log = []; await p.waitForTimeout(300);
  if (ch === 0 && n === 2) await shot(p, 'home');
  await begin(p, ch); const booth = await st(p, () => G.b), B = BOOTHS.find(x => x.id === booth) || BOOTHS.find(x => x.id === BOOTHS[ch].id); h.cross = B.cross; const runs = await st(p, () => G.runs.length), hands = () => p.$$('.hand').then(a => a.length); let passes = 0;
  for (let r = 0; r < runs; r++) {
    ok(`${tag} ${r + 1}번째 짝: 놀이 화면`, await st(p, () => G.at === 'play'));
    if (r === 0) { ok(`${tag} 손대기 전 글이 두 문장 안`, await st(p, () => ($('msg').textContent.match(/[.!?]/g) || []).length <= 2)); await shot(p, `${tag}-a`); }
    const lesson = await st(p, () => learning()); if (lesson && r === 0) await shot(p, `${tag}-lesson`);
    const side = r % 2, good = await one(p, h, side, B.match ? 1 : 0); ok(`${tag} ${r + 1}번째 짝: 인형 하나를 바구니에` + (lesson ? '(연습)' : ''), good || lesson);
    if (lesson) { ok(`${tag} 연습이 끝나면 연습 표시가 사라진다`, await st(p, () => !learning() || load('pulled', []).length > 0)); if (!(await one(p, h, side, B.match ? 1 : 0))) log.push('연습 뒤 첫 인형 실패'); }
    await p.evaluate(() => { G.t = Math.min(G.t, 1.2); }); await sleepUntil(p, () => G.at !== 'play', 5000);
    if (!(await st(p, () => G.at !== 'play'))) { await wait(2200); }    // 손을 뗀 채로는 시계가 멈춘다. 줄을 잡고 끝낸다
    if (!(await st(p, () => G.at !== 'play'))) { await h.down(0, 520); await h.move([540]); await sleepUntil(p, () => G.at !== 'play', 4000); await h.upAll(); }
    const at = await st(p, () => G.at); ok(`${tag} ${r + 1}번째 짝 끝 → ${r + 1 < runs ? 'mid' : 'end'}`, at === (r + 1 < runs ? 'mid' : 'end'), at);
    if (at === 'mid') {
      passes += await hands(); ok(`${tag} 중간 화면: 글이 멀쩡하고 360×640 안`, (await clean(p)) && (await fits(p))); await shot(p, `${tag}-mid`);
      await p.evaluate(() => { last = -1e9; document.querySelector('[data-a=nextrun]').click(); });
    }
  }
  ok(`${tag} 끝 화면: 글이 멀쩡하고 360×640 안`, (await clean(p)) && (await fits(p))); await shot(p, `${tag}-end`);
  const want = seat === 'aisle' && n > 2 ? 1 : 0; ok(`${tag} 건네기 횟수 ${want}`, passes === want, `${passes}`);
  ok(`${tag} 점수 합 = 바구니에 든 값의 합`, await st(p, () => G.res.every(x => x.a + x.b === x.got.flat().reduce((s, k) => s + (k === 'gold' || k === 'hippo' ? 3 : 1), 0))));
  ok(`${tag} 연습은 사람마다 한 번 (${n}명 모두 적힘)`, await st(p, n => load('pulled', []).length === n, n));
  ok(`${tag} 도장이 찍혔다`, await st(p, ch => prog[ch] != null, ch)); ok(`${tag} 오류 없음`, !p.err.length, p.err.join('|')); ok(`${tag} 소리 없음`, await st(p, () => __spoken === 0));
  await p.ctx.close();
}
const BOOTHS = D.BOOTHS;

(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
  try {
    if (!process.env.NEW) {      // NEW=1이면 12번(검수에서 찾은 것)만 돌린다
    // ---- 8. 손을 안 댄 동안: 아무것도 안 넘어가고 rAF가 안 돈다(다른 시험과 함께 돌린다)
    const idle = (async () => {
      const q = await open(b, 2, 'near', { pulled: 1 }); await q.waitForTimeout(500); await begin(q, 0); await wait(4500); const r0 = await st(q, () => __raf), g0 = await st(q, () => [G.t, G.at]);
      await wait(QUICK ? 8000 : 60000); ok('손을 안 댄 동안 시계도 화면도 그대로, rAF가 안 돈다', (await st(q, () => G.t === secs() && G.at === 'play')) && (await st(q, () => __raf)) - r0 <= 4 && await st(q, () => running() === 0), `rAF ${(await st(q, () => __raf)) - r0}`);
      ok('쉰 화면에 dim을 켜도 글이 읽힌다(화면이 어두워질 뿐)', await st(q, () => { setDim(true); const ok = document.documentElement.classList.contains('dim'); setDim(false); return ok; }));
      await q.ctx.close();
    })();

    // ---- 1. 첫 화면 → 큰 단추 → 놀이(규칙 화면 없이). 장난감 집게는 진짜로 움직인다
    let p = await open(b, 2, 'near'); await p.waitForTimeout(500); await shot(p, 'home');
    ok('빈 저장: 첫 화면에 큰 단추가 보이고 규칙 화면이 없다', await st(p, () => Object.keys(RULES).length === 0 && document.querySelector('.go[data-a=begin]').getBoundingClientRect().bottom <= innerHeight + 1), '큰 단추가 화면 아래로 벗어남');
    ok('첫 화면 글이 한 문장(손대기 전 두 문장 이하)', await st(p, () => (document.querySelector('.tagline').textContent.match(/[.!?]|다\.?$/g) || []).length <= 2));
    const toy = await st(p, () => { const r = document.getElementById('st').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }), tx = (f, y) => toy[0] + f * toy[2], ty = f => toy[1] + f * toy[3];
    const x0 = await st(p, () => N.S.x); await touch(p, 'touchStart', [[tx(.15), ty(.7), 0], [tx(.85), ty(.7), 1]]); await touch(p, 'touchMove', [[tx(.15), ty(.7) + 40, 0], [tx(.85), ty(.7) + 40, 1]]); await wait(400);
    const moved = await st(p, () => [N.S.x, N.S.y]); await touch(p, 'touchEnd', [[tx(.15), ty(.7) + 40, 0], [tx(.85), ty(.7) + 40, 1]]);
    ok('장난감 집게: 두 반쪽을 끌면 진짜로 올라온다', moved[1] < 175, moved.join()); await shot(p, 'home-toy');
    await p.evaluate(() => { last = -1e9; }); await p.locator('.go[data-a=begin]').tap();
    ok('단추 한 번에 놀이 화면(연습)', await st(p, () => G.at === 'play' && learning() && document.querySelector('.ctop b').textContent === '연습'));
    ok('화면이 360×640 안', await fits(p)); await shot(p, 'play0');
    // 손 본보기와 머리줄 단추
    ok('연습엔 손가락 본보기 둘과 [↔ 자리]가 있다', await st(p, () => document.querySelectorAll('.hand-show').length === 2 && !!document.getElementById('flip') && getComputedStyle(document.getElementById('flip')).display !== 'none'));
    await p.evaluate(() => { last = -1e9; }); const nm0 = await st(p, () => who.join()); await p.evaluate(() => { last = -1e9; document.getElementById('flip').click(); }); await p.waitForTimeout(200);
    ok('[↔ 자리]: 이름과 줄이 맞바뀐다', (await st(p, () => who.join())) === [...nm0.split(',')].reverse().join() && await st(p, () => G.at === 'play' && document.querySelector('#rp text').textContent === who[0] && N.S.dolls.length === 5));

    // ---- 2. 손: 두 손가락 끌기, 한 손가락이 떨어져도 다른 줄은 그대로
    const h = new Hands(p); await h.down(0, 470); await h.down(1, 470); const y0 = await st(p, () => [N.S.y, N.S.L.map(x => x | 0)]);
    for (let i = 1; i <= 8; i++) { await h.move([470 + i * 8, 470 + i * 8]); await wait(16); } await wait(150); const y1 = await st(p, () => [N.S.y, N.S.L.map(x => x | 0)]); await shot(p, 'pull');
    ok('두 줄을 같이 당기면 집게가 바로 올라온다', y1[0] < y0[0] - 30 && y1[1][0] < y0[1][0] && y1[1][1] < y0[1][1], `${y0} → ${y1}`);
    await h.up(1); const Lr = await st(p, () => N.S.L[1]); await h.move([600, null]); await wait(300); const Lr2 = await st(p, () => N.S.L[1]);
    ok('한 손가락이 떨어져도 다른 줄은 그대로 (떨어진 줄은 멈춘다)', Math.abs(Lr2 - Lr) < 1.5, `${Lr} → ${Lr2}`);
    await h.down(1, 500); await h.move([null, 540]); await wait(250); await shot(p, 'oneoff');
    ok('다시 잡으면 바로 움직인다', await st(p, () => N.S.want[1] < N.S.L[1] + 200 && N.K.idle === 0)); await h.upAll();
    await p.evaluate(() => { last = -1e9; }); await press(p, 'help'); const back = await st(p, () => G.at); await press(p, 'back'); ok('도움을 열었다 닫아도 같은 화면', back === 'play' && (await st(p, () => G.at === 'play' && document.getElementById('st') != null)));

    // ---- 3. 연습 → 첫 인형 → 진짜 시계. 손을 떼면 시계가 멈추고 4초 뒤 running()이 0이다
    ok('연습 중엔 시계가 안 간다', await st(p, () => G.t === secs()));
    let d = pick(await dolls(p), 0, 1); ok('연습 인형이 제집 바구니로 들어간다', await h.deliver(d, d.c)); await wait(250); await shot(p, 'lesson-done');
    ok('연습이 끝나면 이름이 적히고 점수는 0으로', await st(p, () => !learning() && load('pulled', []).length === 2 && G.pts[0] + G.pts[1] === 0));
    ok('“잘했어요! 이제 진짜 60초”가 보인다', /진짜 60초/.test(await st(p, () => $('msg').textContent)));
    ok('연습 동안은 시계가 안 갔다', await st(p, () => G.t > 55)); await h.upAll();
    await h.goto(180, 230); const tA = await st(p, () => G.t); await wait(1000); await h.upAll();
    ok('줄을 당기면 시계가 간다', await st(p, t => G.t < t, tA + 60) && await st(p, () => G.t < 60)); const tB = await st(p, () => G.t);
    const rested = await sleepUntil(p, () => /멈춤/.test($('msg').textContent), 9000); await wait(150); const tC = await st(p, () => G.t); await wait(1500); const tD = await st(p, () => G.t);
    ok('손을 떼고 2초쯤 뒤 시계가 멈춘다(“멈춤” 글)', rested && tB - tC < 2.6 && tC === tD, `${tB} ${tC} ${tD}`); await shot(p, 'rest');
    await wait(1500); ok('줄을 놓고 4초 뒤 running()이 0', await st(p, () => running() === 0));
    await h.goto(180, 200); ok('다시 잡으면 바로 움직인다', await st(p, () => running() === 1 && N.S.y < 230)); await h.upAll();

    // ---- 4. 당김: 한쪽만 당기거나 서로 반대로 당기면 안 떨어지고, 둘 다 당기면 0.45초 안팎에 떨어진다
    await p.evaluate(() => { G.t = 50; }); await h.upAll();
    d = pick(await dolls(p), 0, 1); await h.goto(d.x, 236); await h.goto(d.x, 298, { step: 5 }); ok('인형 머리에 닿으면 저절로 잡는다', await sleepUntil(p, () => !!N.S.hold, 700)); await shot(p, 'grab');
    await h.goto(d.x, 200, { step: 6 }); await h.upAll(); await h.down(0, 490); await h.down(1, 490); const slips0 = await st(p, () => G.slip), x0c = await st(p, () => N.S.x);
    await h.drag([40, 0]); await wait(600); await shot(p, 'oneside'); const x1c = await st(p, () => N.S.x);
    ok('한쪽 줄만 조금 당기면 집게가 그쪽으로 오고 안 떨어진다', x1c < x0c - 15 && await st(p, s => !!N.S.hold && G.slip === s, slips0), `${x0c} → ${x1c}`);
    await h.drag([-40, 0]); await wait(500); await h.drag([0, 40]); await wait(500); const x2c = await st(p, () => N.S.x); ok('반대쪽 줄만 당겨도 안 떨어진다', x2c > x1c + 25 && await st(p, s => !!N.S.hold && G.slip === s, slips0), `${x1c} → ${x2c}`);
    await h.drag([-0, -40]); await wait(400); const x3c = await st(p, () => N.S.x); await h.drag([25, -25]); await wait(500); await shot(p, 'opposite'); const x4c = await st(p, () => N.S.x);
    ok('서로 반대로(한쪽은 당기고 한쪽은 풀어 주며) 당기면 옆으로 옮겨지고 안 떨어진다', x4c < x3c - 25 && await st(p, s => !!N.S.hold && G.slip === s, slips0), `${x3c} → ${x4c}`); await h.drag([-25, 25]); await wait(400);
    const meas = p.evaluate(() => new Promise(r => { let a = null; const tick = () => { const S = N.S; if (a == null && S.slip > 0) a = N.K.n; if (a != null && !S.hold) return r((N.K.n - a) / 60); if (S.slip === 0) a = null; requestAnimationFrame(tick); }; tick(); setTimeout(() => r(-1), 9000); }));
    await h.upAll(); await h.down(0, 475); await h.down(1, 475); for (let i = 0; i < 40 && (await st(p, () => !!N.S.hold)); i++) { await h.move([h.f[0].y + 5, h.f[1].y + 5]); await wait(16); if (i === 16) await shot(p, 'taut'); }
    const sec = await meas; await shot(p, 'slip'); ok('둘 다 당기면 0.45초 안팎에 떨어진다', sec > .4 && sec < .5, `${sec}초`); await h.upAll(); await wait(400);
    ok('떨어진 인형은 제자리로 돌아온다(바닥에 다섯)', await sleepUntil(p, () => N.S.dolls.filter(d => d.on).length === 5 && N.K.fx.length === 0, 3000));

    // ---- 5. 색이 다른 바구니: 제자리로 돌아오고 점수가 안 오른다
    d = pick(await dolls(p), 0, 1); const sc0 = await st(p, () => G.pts[0] + G.pts[1]); await h.goto(d.x, 236); await h.goto(d.x, 298, { step: 5 }); await h.goto(d.x, 190, { step: 7 }); await h.goto(250, 160, { step: 8 }); await h.goto(316, 168, { step: 8 });
    await wait(500); await shot(p, 'nope'); ok('색이 다른 바구니에 넣으면 점수가 안 오른다', (await st(p, () => G.pts[0] + G.pts[1])) === sc0 && await st(p, () => !N.S.hold)); await h.upAll(); await wait(900);
    ok('인형은 제자리로 돌아와 다시 집을 수 있다', await st(p, () => N.S.dolls.filter(d => d.on).length === 5));

    // ---- 6. 황금 인형: 15초 아래에서 한 번만, 3점
    await p.evaluate(() => { G.t = 14; });
    d = pick(await dolls(p), 0, 1); ok('인형을 넣는다(시간 15초 아래)', await h.deliver(d, d.c)); await h.upAll(); await wait(1000); await shot(p, 'gold');
    ok('황금 인형이 나온다', await st(p, () => G.gold === 1 && N.S.dolls.some(d => d.kind === 'gold')));
    const gold = (await dolls(p)).find(d => d.kind === 'gold'), s1 = await st(p, () => G.pts[0] + G.pts[1]); ok('황금 인형을 넣는다', await h.deliver(gold, 0)); await h.upAll(); await wait(600);
    ok('황금 인형은 3점', (await st(p, () => G.pts[0] + G.pts[1])) - s1 === 3);
    await p.evaluate(() => { if (N.K.clock === 1) G.t = 14; });      // 시험이 느리게 돌아도 아래 새로 고침까지 시간이 남게
    d = pick(await dolls(p), 1, 1); await h.deliver(d, d.c); await h.upAll(); await wait(800);
    ok('황금 인형은 한 번만 나온다', await st(p, () => !N.S.dolls.some(d => d.kind === 'gold')));
    ok('점수의 합 = 바구니 값의 합', await st(p, () => G.pts[0] + G.pts[1] === G.got.flat().reduce((s, k) => s + (k === 'gold' ? 3 : 1), 0)));

    // ---- 7. 새로 고침해도 같은 자리·같은 남은 시간·같은 인형
    const snap = await st(p, () => ({ at: G.at, t: Math.round(G.t), ch: G.ch, pts: [...G.pts], floor: G.floor.map(d => d.x + d.kind).join() })); await wait(1200);
    await p.reload(); await p.waitForTimeout(400); ok('새로 고치면 첫 화면에 [이어서 하기]가 있다', await st(p, () => home && !!document.querySelector('[data-a=resume]'))); await press(p, 'resume'); await p.waitForTimeout(300);
    const s2 = await st(p, () => ({ at: G.at, t: Math.round(G.t), ch: G.ch, pts: [...G.pts], floor: G.floor.map(d => d.x + d.kind).join() }));
    ok('[이어서 하기]: 같은 화면·점수·인형, 남은 시간은 그대로', s2.at === snap.at && s2.ch === snap.ch && s2.pts.join() === snap.pts.join() && s2.floor === snap.floor && Math.abs(s2.t - snap.t) <= 2, JSON.stringify([snap, s2]));
    await p.ctx.close();

    await idle;

    // ---- 9. 다른 폰 크기: 줄 칸이 화면 아래까지 찬다
    for (const [w, hh] of [[360, 800], [412, 915], [375, 667]]) {
      p = await open(b, 2, 'near', { pulled: 1, w, h: hh }); await begin(p, 0); await p.waitForTimeout(300);
      const r = await st(p, () => { const s = document.getElementById('st').getBoundingClientRect(); return [s.bottom, s.width, document.documentElement.scrollHeight, innerHeight, document.getElementById('st').viewBox.baseVal.height]; });
      ok(`${w}×${hh}: 줄 칸이 화면 아래까지 차고 스크롤이 없다`, Math.abs(r[0] - r[3]) <= 1 && r[2] <= r[3], r.join()); if (w === 412) await shot(p, 'wide');
      await h.upAll(); const hh2 = new Hands(p); await hh2.goto(200, 200, { max: 80, step: 10 }); ok(`${w}×${hh}: 끌면 집게가 따라온다`, await st(p, () => N.S.y < 230)); await hh2.upAll(); await p.ctx.close();
    }

    // ---- 10. 모든 뽑기를 끝까지, 인원·자리마다 한 판
    const cfgs = QUICK ? [[2, 'near', 0], [3, 'aisle', 1], [4, 'aisle', 2]] : [[2, 'near', 0], [3, 'near', 1], [3, 'aisle', 2], [4, 'near', 3], [4, 'aisle', 4], [2, 'aisle', 5]];
    await Promise.all([0, 1].map(async part => { for (const [n, seat, ch] of cfgs.filter((_, i) => i % 2 === part)) await full(b, n, seat, ch, `${n}명 ${seat} ${BOOTHS[ch].name}`); }));
    if (!QUICK) { for (const ch of [3, 4]) await full(b, 2, 'near', ch, `2명 near ${BOOTHS[ch].name}(한 번 더)`); }
    // ---- 11. 긴 이름
    p = await open(b, 2, 'near', { names: ['가나다라마바사아', '자차카타파하거너'], pulled: 1 }); await begin(p, 0); await p.waitForTimeout(400);
    ok('이름 여덟 자도 넘치지 않는다', await fits(p) && await st(p, () => [...document.querySelectorAll('#rp text')].every(t => t.getBBox().x >= 0 && t.getBBox().x + t.getBBox().width <= 360))); await shot(p, 'longname'); await p.ctx.close();

    }
    // ---- 12. 검수에서 찾은 것 (NEW=1이면 이것만)
    let z, hh;
    // 시간을 끝까지 보내 끝 화면으로(줄을 잡고 있어야 시계가 간다)
    const finishRun = async (z, h) => { await st(z, () => { G.t = Math.min(G.t, .3); }); await h.down(0, 520); for (let i = 0; i < 12 && await st(z, () => G.at === 'play' && N.K.clock !== 2); i++) { await h.move([522 + i % 2 * 8]); await wait(60); } await h.upAll(); await sleepUntil(z, () => G.at !== 'play', 4000); };
    const fill2 = (z, a, b) => st(z, ([a, b]) => { G.got = [a, b]; G.pts = [a, b].map(l => l.reduce((s, k) => s + (k === 'gold' || k === 'hippo' ? 3 : 1), 0)); }, [a, b]);
    const KN = ['bear', 'rabbit', 'chick', 'frog', 'pig', 'cat'], many = n => Array.from({ length: n }, (_, i) => KN[i % 6]);
    // 끝 화면: 뽑은 인형이 모두 크게 줄지어 선다
    z = await open(b, 2, 'near', { pulled: 1 }); await begin(z, 1); await z.waitForTimeout(300); hh = new Hands(z); await fill2(z, many(4), [...many(6), 'gold']); await finishRun(z, hh); await z.waitForTimeout(500);
    ok('끝 화면: 뽑은 인형 열하나가 모두 보이고 작지 않다', await st(z, () => { const a = [...document.querySelectorAll('.shelf .pl')].map(e => e.getBoundingClientRect()); return G.at === 'end' && a.length === 11 && a.every(r => r.width >= 24 && r.left >= 0 && r.right <= innerWidth); }), await st(z, () => G.at + ' ' + document.querySelectorAll('.shelf .pl').length));
    ok('끝 화면(인형 열하나): 360×640 안', (await clean(z)) && (await fits(z))); await shot(z, 'end-shelf');
    // 끝 화면에서 새로 고쳐도 점수·기록이 두 번 더해지지 않는다
    const e0 = await st(z, () => JSON.stringify([G.res, load('best', {}), load('prog', [])])); await z.reload(); await z.waitForTimeout(300); await press(z, 'resume'); await z.waitForTimeout(300);
    ok('끝 화면에서 새로 고치고 이어 해도 점수·기록·도장이 그대로', await st(z, e => G.at === 'end' && JSON.stringify([G.res, load('best', {}), load('prog', [])]) === e, e0));
    await press(z, 'again'); await z.waitForTimeout(300); ok('[한 번 더]: 새 판은 0점, 60초', await st(z, () => G.at === 'play' && G.pts.join() === '0,0' && G.t === 60 && G.res.length === 0));
    // “끝!” 0.9초 사이에 도움을 열었다 닫아도 끝 화면으로 간다
    hh = new Hands(z); await st(z, () => { G.t = .2; }); await hh.down(0, 520); for (let i = 0; i < 20 && await st(z, () => N.K.clock !== 2); i++) { await hh.move([522 + i % 2 * 8]); await wait(40); } await press(z, 'help'); await hh.upAll(); await wait(1200); await press(z, 'back'); await wait(500);
    ok('끝나는 순간 도움을 열었다 닫으면 끝 화면이다(멈춘 판에 갇히지 않는다)', await st(z, () => G.at === 'end' && G.res.length === 1), await st(z, () => G.at + ' ' + G.t)); await z.ctx.close();
    // 많이 뽑았을 때와 넷(두 편)·긴 이름·작은 폰
    for (const [w, h2] of [[360, 640], [320, 568]]) {
      z = await open(b, 4, 'aisle', { names: ['가나다라마바사아', '자차카타파하거너', '고노도로모보소오', '구누두루무부수우'], pulled: 1, w, h: h2 }); await begin(z, 1); await z.waitForTimeout(300); hh = new Hands(z);
      await fill2(z, many(9), many(8)); await finishRun(z, hh); ok(`넷·긴 이름 ${w}×${h2}: 중간 화면이 화면 안`, await st(z, () => G.at === 'mid') && (await fits(z)));
      await press(z, 'nextrun'); await z.waitForTimeout(300); await fill2(z, many(10), [...many(9), 'gold']); await finishRun(z, hh); await z.waitForTimeout(500);
      ok(`넷·긴 이름 ${w}×${h2}: 끝 화면이 화면 안이고 두 편의 인형이 다 보인다`, await st(z, () => G.at === 'end' && document.querySelectorAll('.shelf .pl').length === 37) && (await fits(z)) && (await clean(z)), await st(z, () => [document.documentElement.scrollHeight, innerHeight, document.querySelectorAll('.shelf .pl').length].join()));
      ok(`넷 ${w}×${h2}: 두 편이 겨룰 땐 편 안의 “바구니가 터지겠다” 줄이 없다`, await st(z, () => !/터지겠다|똑같/.test(app.innerText))); if (w === 320) await shot(z, 'end-duel-small'); else await shot(z, 'end-duel'); await z.ctx.close();
    }
    z = await open(b, 3, 'near', { names: ['가나다라마바사아', '자차카타파하거너', '고노도로모보소오'], pulled: 1, w: 320, h: 568 }); await begin(z, 0); await z.waitForTimeout(300); hh = new Hands(z);
    for (let r = 0; r < 3; r++) { await fill2(z, many(8), many(7)); await finishRun(z, hh); if (r < 2) { await press(z, 'nextrun'); await z.waitForTimeout(300); } } await z.waitForTimeout(500);
    ok('셋·긴 이름 320×568: 끝 화면이 화면 안', await st(z, () => G.at === 'end') && (await fits(z)) && (await clean(z)), await st(z, () => [G.at, document.documentElement.scrollHeight, innerHeight].join())); await shot(z, 'end-three-small'); await z.ctx.close();
    // 연습: 노릴 인형이 보인다. 진짜 판: 7초 동안 아무 일 없으면 화살표가 돌아오고, 그 전에 인형이 먼저 부른다
    z = await open(b, 2, 'near'); await begin(z, 0); await z.waitForTimeout(300); hh = new Hands(z); await hh.down(0, 480); await hh.drag([60, 0]); await wait(300);
    ok('연습: 화살표와 함께 노릴 인형에 표시가 뜬다', await st(z, () => { const a = document.querySelector('#aim circle'), t = N.K.tgt; return !!a && !!t && Math.abs(a.getBoundingClientRect().x + a.getBoundingClientRect().width / 2 - t.x * document.getElementById('st').getBoundingClientRect().width / 360) < 3 && document.querySelector('#ar').innerHTML !== ''; })); await shot(z, 'lesson-aim'); await hh.upAll(); await z.ctx.close();
    // 연습이 끝난 그 손으로는 시계가 안 간다. 손을 뗐다 다시 잡아야 진짜 60초가 시작된다(숨 돌릴 틈)
    z = await open(b, 2, 'near'); await begin(z, 0); await z.waitForTimeout(300); hh = new Hands(z); let dd = pick(await dolls(z), 0, 1); await hh.goto(dd.x, 236); await hh.goto(dd.x, 298, { step: 5 }); await hh.goto(dd.x, 190, { step: 7 }); const bx = dd.c ? 316 : 44; await hh.goto((dd.x + bx) / 2, 160, { step: 8 }); await hh.goto(bx, 168, { step: 8 }); await sleepUntil(z, () => !learning(), 3000);
    await hh.drag([12, 12]); await hh.drag([-12, -12]); await wait(300); ok('연습을 끝낸 그 손으로 줄을 더 끌어도 시계는 60초 그대로', await st(z, () => !learning() && G.t === 60 && N.K.clock === 0), await st(z, () => G.t + ' ' + learning()));
    dd = pick(await dolls(z), 0, 1); await hh.deliver(dd, dd.c); await wait(400);
    ok('손을 다 떼지 않고 이어서 뽑아도 시계가 간다(멈춘 시계로 공짜 점수는 없다)', await st(z, () => G.pts[0] + G.pts[1] === 1 && N.K.clock === 1 && G.t < 60), await st(z, () => [N.K.clock, G.t, G.pts].join())); await hh.upAll(); await z.ctx.close();
    z = await open(b, 2, 'near'); await begin(z, 0); await z.waitForTimeout(300); hh = new Hands(z); dd = pick(await dolls(z), 0, 1); await hh.deliver(dd, dd.c); await sleepUntil(z, () => !learning(), 3000); await hh.upAll(); await wait(200);
    ok('연습 뒤 손을 떼고 있으면 시계는 그대로', await st(z, () => !learning() && G.t === 60)); await hh.goto(180, 220); await wait(300); ok('손을 뗐다 다시 잡아 끌면 시계가 간다', await st(z, () => G.t < 60 && N.K.clock === 1)); await hh.upAll(); await z.ctx.close();
    z = await open(b, 2, 'near', { pulled: 1 }); await begin(z, 0); await z.waitForTimeout(300); hh = new Hands(z); await hh.down(0, 480); await hh.down(1, 480); await hh.drag([90, 90]); await wait(200);
    ok('진짜 판 처음엔 화살표도 표시도 없다', await st(z, () => N.K.clock === 1 && document.querySelector('#ar').innerHTML === '' && !document.querySelector('#aim circle')));
    await st(z, () => { N.K.still = 4.1; }); await hh.drag([4, 4]); await wait(300); ok('4초 동안 못 잡으면 바닥의 인형이 부른다(말풍선)', await st(z, () => !!N.K.bub && WAVE.includes(N.K.bub.t) && document.querySelector('#bub').textContent !== ''), await st(z, () => JSON.stringify(N.K.bub))); await shot(z, 'wave');
    await st(z, () => { N.K.still = 7.1; }); await hh.drag([-4, -4]); await wait(200); ok('7초 동안 못 잡으면 화살표와 표시가 돌아온다', await st(z, () => document.querySelector('#ar').innerHTML !== '' && !!document.querySelector('#aim circle'))); await shot(z, 'arrows-back');
    // 손가락 다섯을 마구: 줄은 둘만 잡히고, 다 떼면 멈춘다
    const five = [[40, 500], [120, 560], [200, 520], [280, 600], [330, 480]]; await hh.upAll(); for (let i = 0; i < 5; i++) await touch(z, 'touchStart', five.slice(0, i + 1).map(([x, y], j) => [x, y, j + 5]));
    for (let k = 0; k < 15; k++) { await touch(z, 'touchMove', five.map(([x, y], j) => [x, y + (k % 2 ? 25 : -25), j + 5])); await wait(16); } 
    for (let i = 0; i < 5; i++) await touch(z, 'touchEnd', [[five[i][0], five[i][1], i + 5]]); await wait(300); const w1 = await st(z, () => N.S.want.join()); await wait(400);
    ok('손가락 다섯을 마구 대도 오류가 없고, 다 떼면 줄이 멈춘다', !z.err.length && w1 === await st(z, () => N.S.want.join()) && await st(z, () => G.at === 'play'), z.err.join('|'));
    await hh.down(0, 480); await hh.drag([30, 0]); await wait(200); ok('마구 댄 뒤에도 줄이 잡힌다', await st(z, () => N.K.idle === 0)); await hh.upAll(); await z.ctx.close();
  } finally { await b.close(); }
  console.log(`${bad ? '실패 ' + bad : '모두 통과'} (${Math.round((Date.now() - T0) / 1000)}초)`); process.exit(bad ? 1 : 0);
})();
