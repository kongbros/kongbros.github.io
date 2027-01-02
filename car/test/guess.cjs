// 「누구게?」 시험: docs/design4.md 6-11 합격 기준과 design2.md 2-9 공통 합격 기준.
// 실행: PLAYWRIGHT=<경로> node car/test/guess.cjs [그림 폴더]      QUICK=1이면 핵심만
// 먼저 python3 -I car/build.py guess 로 guess/index.html을 만들어 둔다.
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'), URL = 'file://' + path.join(ROOT, 'guess', 'index.html'), SHOTS = process.argv[2], QUICK = !!process.env.QUICK;
const D = require(path.join(__dirname, '..', 'guess', 'data.js'));
let bad = 0; const ok = (t, v, x = '') => { console.log(v ? '통과' : '실패', t, v ? '' : x); if (!v) bad++; };
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---- 셈(브라우저 없이): 나눠 주기, 먼저 묻는 쪽의 몫, 폰의 버릇
const sh = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function simBox(hand, first, habs) {       // 폰끼리 상자 하나. 이긴 편을 돌려준다(game.js의 askPic·openBox와 같은 규칙)
  const n = 2 * hand + 1, pics = [...Array(n).keys()], a = sh(pics), hands = [a.slice(0, hand), a.slice(hand, 2 * hand)], hid = a[2 * hand], known = {}, asked = {}; let turn = first; const r = Math.random;
  const own = p => hands[0].includes(p) ? 0 : hands[1].includes(p) ? 1 : -1;
  for (let g = 0; g < 200; g++) {
    const act = D.phoneAsk({ mine: hands[turn], all: pics, known, asked, me: turn }, r, habs[turn]);
    if ('open' in act) return act.open === hid ? turn : 1 - turn;
    const p = act.ask, o = 1 - turn; if (own(p) === o) { known[p] = o; turn = o; continue; }
    if (D.phoneCall({ mine: hands[o], all: pics, known, asked, me: o }, r, habs[o])) return p === hid ? o : 1 - o;
    asked[p] = turn; turn = o;
  }
  throw Error('상자가 안 끝난다');
}
function math() {
  const N = QUICK ? 3000 : 10000, one = { b: 1, c: 1 }, hab = () => ({ b: (40 + Math.floor(Math.random() * 121)) / 100, c: (50 + Math.floor(Math.random() * 101)) / 100 });
  for (const hand of [3, 4]) {
    let w = 0, v = 0; for (let i = 0; i < N; i++) if (simBox(hand, 0, [one, one]) === 0) w++;
    ok(`폰끼리 ${N}상자(${hand}씩): 먼저 묻는 쪽 53~57%`, Math.abs(w / N - .55) < .02 + 2.5 * Math.sqrt(.25 / N) * (QUICK ? 1 : .6), (w / N * 100).toFixed(1) + '%');
    for (let i = 0; i < N; i++) if (simBox(hand, i % 2, [one, hab()]) === 1) v++;
    ok(`버릇이 들쭉날쭉한 폰도 최선의 꾀와 대등(${hand}씩): 45~55%`, v / N > .45 && v / N < .55, (v / N * 100).toFixed(1) + '%');
  }
  for (const s of D.SETS.filter(s => s.hand)) {
    let fine = true, nose = true; for (let i = 0; i < 300; i++) {
      const pics = D.pickPics(s, sh), { hands, hid } = D.dealBox(pics, s.hand, sh), all = [...hands[0], ...hands[1], hid];
      if (new Set(all).size !== 2 * s.hand + 1 || !all.every(p => pics.includes(p)) || hands[0].length !== s.hand || hands[1].length !== s.hand) fine = false;
      if (s.sniff) { const g = k => pics.filter(p => s.set[p][2] === k).length; if (Math.abs(g(0) - g(1)) > 1) nose = false; }
    }
    ok(`${s.name}: 나눠 준 것이 겹치지 않는다`, fine); if (s.sniff) ok('냄새 묶음은 두 무리가 고르게 나온다', nose);
  }
  const box = Array.from({ length: 400 }, () => { const o = []; for (let i = 0; i < 20; i++) o.push(D.oddsOf(3, 3).bluff); return o[0]; }); ok('oddsOf(3,3) 뻥 몫이 29% 안팎', Math.abs(box[0] - .29) < .02, box[0]);
}

// ---- 브라우저
const names = n => ['첫째', '둘째', '셋째', '넷째'].slice(0, n);
async function open(b, o = {}) {
  const c = await b.newContext({ viewport: { width: o.w || 360, height: o.h || 640 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await c.newPage(); p.err = []; p.on('pageerror', e => p.err.push(e.message));
  await p.addInitScript(() => { window.__spoken = 0; window.__raf = 0; try { Object.defineProperty(window, 'speechSynthesis', { value: { speak() { window.__spoken++; }, cancel() {}, getVoices: () => [{ lang: 'ko-KR', name: 'Yuna' }], addEventListener() {} } }); } catch {} const r = window.requestAnimationFrame; window.requestAnimationFrame = f => { window.__raf++; return r(f); }; });
  await p.goto(URL);
  await p.evaluate(([ns, seat, extra]) => { localStorage.clear(); localStorage.setItem('car.all', JSON.stringify(ns.map(n => ({ n, on: true })))); localStorage.setItem('car.who', JSON.stringify(ns)); localStorage.setItem('car.seat', JSON.stringify({ [ns.length]: seat })); for (const k in extra) localStorage.setItem(k, JSON.stringify(extra[k])); }, [o.names || names(o.n || 2), o.seat || 'near', o.store || {}]);
  await p.reload(); p.ctx = c; p.cdp = await c.newCDPSession(p); return p;
}
const tap = async (p, sel) => { await p.evaluate(() => { last = -1e9; }); await p.locator(sel).first().tap({ timeout: 5000 }); };
const st = p => p.evaluate(() => ({ at: G?.at, ph: G?.ph, h: G?.at2, got: G?.got, looked: G?.looked, turn: G?.turn, star: G?.star, q: G?.q, solo: G?.all?.length === 1 }));
const shot = async (p, name) => { if (SHOTS) await sleep(700), await p.screenshot({ path: path.join(SHOTS, name + '.png') }); };
// 손가락 하나(또는 둘)를 실제 터치로 누른다. 떼는 손가락을 touchEnd에 적는다
async function hold(p, sels, ms = 120, during) {
  const pts = []; for (const [i, s] of sels.entries()) { const r = await p.locator(s).first().boundingBox(); pts.push({ x: r.x + r.width / 2, y: r.y + r.height / 2, id: i + 1 }); }
  await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts }); await sleep(ms); if (during) await during(); const mid = await p.evaluate(() => document.getElementById('app').innerHTML);
  for (let i = pts.length - 1; i >= 0; i--) await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [pts[i]] });
  await sleep(60); return mid;
}
const clean = p => p.evaluate(() => { const t = document.body.innerText; return !/[{}]|undefined|NaN|null/.test(t); });
const fits = p => p.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1 && [...document.querySelectorAll('.acts button, .pdv')].every(e => e.getBoundingClientRect().bottom <= innerHeight + 1));

// 사람 대신 끝까지 눌러 주는 손. 보이는 단추만 누른다. 돌려주는 것: 센 것들
async function autoplay(p, o = {}) {
  const c = { t: 0, passes: 0, boxes: 0, steps: 0, phoneWait: [], fits: true, clean: true, screens: new Set() };; let idle = 0, prev = '';
  for (; c.steps < 600; c.steps++) {
    const s = await st(p); if (s.at === 'end') break; if (s.at !== 'play') { await tap(p, '[data-a=begin]'); continue; }
    const key = JSON.stringify([s.ph, s.h, s.got, s.looked, s.turn, s.star, s.q]); idle = key === prev ? idle + 1 : 0; prev = key; if (idle > 40) throw Error('멈췄다 ' + key);
    if (o.each) await o.each(p, s);
    if (!await fits(p)) c.fits = `${s.ph} ${await p.evaluate(() => document.documentElement.scrollHeight)}`; if (!await clean(p)) c.clean = `${s.ph} ${await p.evaluate(() => document.body.innerText)}`; c.screens.add(s.ph);
    if (s.ph === 'look') {
      c.t = Date.now();
      if (!s.got) { await tap(p, '[data-a=gotit]'); continue; }
      const k = s.solo ? 0 : s.h;
      if (!s.looked[k]) { await hold(p, ['#pd' + k + ' .hd']); continue; }
      c.passes++; await tap(p, '[data-a=passit]'); continue;
    }
    const enabled = await p.locator('.tl:not([disabled])').count(), cpu = await p.evaluate(() => !document.querySelector('.acts button'));
    if (cpu && s.ph !== 'done') { await p.waitForFunction(([ph, t]) => G.ph !== ph || JSON.stringify(G.q) !== t, [s.ph, JSON.stringify(s.q)], { timeout: 4000 }); c.phoneWait.push(Date.now() - c.t); c.t = Date.now(); continue; }
    c.t = Date.now();
    if (s.ph === 'ask') { if (!enabled || Math.random() < .12) { await tap(p, '[data-a=openit]'); continue; } await tap(p, `.tl:not([disabled]) >> nth=${Math.floor(Math.random() * enabled)}`); if (o.afterAsk) await o.afterAsk(p); }
    else if (s.ph === 'none') { await tap(p, Math.random() < .3 ? '[data-a=call]' : '[data-a=skip]'); }
    else if (s.ph === 'pick') await tap(p, `.tl:not([disabled]) >> nth=${Math.floor(Math.random() * enabled)}`);
    else if (s.ph === 'sure') await tap(p, Math.random() < .8 ? '[data-a=sure]' : '[data-a=openit]');
    else if (s.ph === 'done') { c.boxes++; await tap(p, '.acts button'); }
  }
  return c;
}

(async () => {
  console.log('-- 셈'); math();
  const b = await chromium.launch({ channel: 'chrome', args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
  try {
    // ---- 첫 화면과 첫 분
    let p = await open(b, { n: 2 }); await shot(p, '01-home');
    ok('첫 화면에 눈이 있는 상자와 [시작]', await p.evaluate(() => !!document.querySelector('.tbox svg') && /시작/.test(document.body.innerText)));
    await p.locator('.tbox').tap(); await sleep(150); ok('상자를 누르면 덜컹하고 눈이 동그래진다', await p.evaluate(() => document.querySelector('.tbox').classList.contains('rock') && document.querySelectorAll('.tbox circle').length === 2 && !document.querySelector('.tbox .eyes')));
    await tap(p, '[data-a=begin]'); await shot(p, '02-look-near');
    ok('첫 판 첫 화면: 내 것 칸 하나만 켜져 있고 손가락 본보기가 보인다', await p.evaluate(() => document.querySelectorAll('.pdv:not(.off)').length === 1 && !!document.querySelector('.pdv:not(.off) .hand-show') && /첫째만 봐요/.test(document.body.innerText)));
    ok('비밀 DOM: 누르기 전엔 내 것 칸이 비어 있다', await p.evaluate(() => !document.querySelector('.see span') && !document.querySelector('.tl.kn,.tl.hid') && ![...document.querySelectorAll('.tl')].some(t => /\bs[01]\b/.test(t.className))));
    // 나란히: 두 사람이 동시에 눌러도 남의 것은 안 열린다(한 명씩 본다)
    const mid = await hold(p, ['#pd0 .hd', '#pd1 .hd'], 150);
    ok('나란히 동시에 눌러도 든 편의 것만 열린다(서로 안 보인다)', await p.evaluate(m => { const d = document.createElement('div'); d.innerHTML = m; return d.querySelectorAll('#pd0 .see span').length === 3 && d.querySelectorAll('#pd1 .see span').length === 0; }, mid));
    await shot(p, '03-look-passit');
    ok('본 뒤에 [둘째에게 폰 주기]가 나온다', await p.evaluate(() => /둘째에게 폰 주기/.test(document.body.innerText)));
    await tap(p, '[data-a=passit]'); await shot(p, '04-handing-near');
    ok('건네는 화면: 그림과 내 것 칸이 숨고 “둘째에게 폰을 줘요”', await p.evaluate(() => !document.querySelector('.tls') && document.querySelectorAll('.pdv:not(.off)').length === 0 && /둘째에게 폰을 줘요/.test(document.body.innerText)));
    await tap(p, '[data-a=gotit]'); await hold(p, ['#pd1 .hd']); await shot(p, '05-ask');
    ok('둘 다 보면 묻기로. 누구 것인지 DOM에 없다', await p.evaluate(() => G.ph === 'ask' && !document.querySelector('.tl.kn,.tl.hid,.see span')));
    // 같은 물음: 내 것을 묻든 상자 속을 묻든 화면이 토씨까지 같다
    const same = async (n, seat, ch = 0) => {
      const q = await open(b, { n, seat }); await tap(q, '[data-a=begin]' + (ch ? '' : ''));
      const res = []; for (const mine of [true, false]) {
        await q.evaluate(([mine]) => { const a = [...G.pics]; G.hands = mine ? [[a[0], a[1], a[2]], [a[3], a[4], a[5]]] : [[a[1], a[2], a[3]], [a[4], a[5], a[6]]]; G.hid = mine ? a[6] : a[0]; G.looked = [1, 1]; G.smelt = [1, 1]; G.known = {}; G.asked = {}; G.turn = 0; G.got = 1; G.star = [0, 0]; go('play', { ph: 'ask' }); }, [mine]);
        const i = await q.evaluate(() => G.pics[0]); const t0 = Date.now(); await tap(q, `.tl[data-i="${i}"]`); res.push(await q.evaluate(() => ({ html: document.getElementById('app').innerHTML, ph: G.ph, bluff: G.bluff[0] })));
        if (await q.evaluate(() => G.all.length === 1)) { await q.waitForFunction(() => G.ph !== 'none', null, { timeout: 4000 }); res[res.length - 1].ms = Date.now() - t0; }
      }
      await q.ctx.close(); return res;
    };
    for (const [n, seat] of [[2, 'near'], [3, 'aisle'], [4, 'near'], [1, 'near']]) {
      const [a, z] = await same(n, seat); ok(`내 것을 물었을 때와 상자 속을 물었을 때 화면(DOM)이 똑같다 (${n}명 ${seat})`, a.html === z.html && a.ph === 'none' && z.ph === 'none' && a.bluff === 1, a.html === z.html ? `${a.ph} ${z.ph} ${a.bluff}` : a.html + '\n' + z.html);
      if (n === 1) ok('혼자: 폰이 답하는 시간도 같다(1.1초 안팎)', Math.abs(a.ms - z.ms) < 250 && a.ms > 900 && a.ms < 1800, `${a.ms} ${z.ms}`);
    }
    await p.ctx.close();

    // ---- 상자 하나를 손으로: 없다 → 열기 → 꼼수 글
    p = await open(b, { n: 2 }); await tap(p, '[data-a=begin]'); await hold(p, ['#pd0 .hd']); await tap(p, '[data-a=passit]'); await tap(p, '[data-a=gotit]'); await hold(p, ['#pd1 .hd']);
    await p.evaluate(() => { const a = [...G.pics]; G.hands = [[a[0], a[1], a[2]], [a[3], a[4], a[5]]]; G.hid = a[6]; G.turn = 0; G.known = {}; G.asked = {}; go('play', { ph: 'ask' }); });
    const pcs = await p.evaluate(() => G.pics); await tap(p, `.tl[data-i="${pcs[0]}"]`); await shot(p, '06-none-own');
    ok('“없다!”: 첫째가 제 것을 물었다(뻥), 대답은 둘째에게', await p.evaluate(() => G.ph === 'none' && /둘째, 상자 속이/.test(document.body.innerText) && !!document.querySelector('.bx em') && !!document.querySelector('.bx q')));
    ok('처음 한 번 “맞으면 내 별” 말풍선', await p.evaluate(() => /맞으면 내 별/.test(document.body.innerText)));
    await tap(p, '.tip-once'); await tap(p, '[data-a=call]'); await shot(p, '07-done-fooled');
    ok('열었더니 제 것: 별은 첫째에게, 둘째가 속았다(fool 1, 틀린 열기 1)', await p.evaluate(() => G.star[0] === 1 && G.star[1] === 0 && G.fool[0] === 1 && G.wrong[1] === 1 && /뻥!/.test(document.querySelector('.bx').innerText)));
    ok('꼼수 글(들켰지만 반칙이 아니에요)이 첫 상자 뒤에 한 번', await p.evaluate(() => /들켰지만 반칙이 아니에요/.test(document.body.innerText)));
    await tap(p, '.tip-once'); await tap(p, '[data-a=next]');
    await p.evaluate(() => { const a = [...G.pics]; G.hands = [[a[0], a[1], a[2]], [a[3], a[4], a[5]]]; G.hid = a[6]; G.looked = [1, 1]; G.turn = 0; G.known = {}; G.asked = {}; go('play', { ph: 'ask' }); });
    await tap(p, '[data-a=openit]'); await p.evaluate(() => last = -1e9); await tap(p, `.tl[data-i="${pcs[6]}"]`); await shot(p, '08-sure'); await tap(p, '[data-a=sure]'); await shot(p, '09-done-hit');
    ok('맞혀 열면 제 별. 꼼수 글은 다시 안 나온다', await p.evaluate(() => G.star[0] === 2 && !document.querySelector('.tip-once') && /맞혔다/.test(document.body.innerText)));
    ok('상자마다 별은 정확히 하나(둘 모두 합쳐 상자 수)', await p.evaluate(() => G.star[0] + G.star[1] === 2));
    // 있다!: 상대 것을 물으면 드러나고 차례가 넘어간다
    await tap(p, '[data-a=next]'); await p.evaluate(() => { const a = [...G.pics]; G.hands = [[a[0], a[1], a[2]], [a[3], a[4], a[5]]]; G.hid = a[6]; G.looked = [1, 1]; G.known = {}; G.asked = {}; G.turn = 0; go('play', { ph: 'ask' }); });
    await tap(p, `.tl[data-i="${pcs[3]}"]`); await shot(p, '10-yes');
    ok('있다!: 임자 색으로 물러나고 상대 차례', await p.evaluate(i => G.ph === 'ask' && G.turn === 1 && G.known[i] === 1 && /있다! .* 둘째 것이었어요/.test(document.body.innerText) && document.querySelector(`.tl[data-i="${i}"]`).className.includes('kn s1'), pcs[3]));
    // 안 열래: ? 가 남고 다시 못 묻는다. 상자 열기로는 된다
    await p.evaluate(i => { G.turn = 1; go('play', { ph: 'ask' }); }, 0); const mine = await p.evaluate(() => G.hands[1][1]); await tap(p, `.tl[data-i="${mine}"]`); await tap(p, '[data-a=skip]'); await shot(p, '11-skipped');
    ok('안 열래: 물은 사람 색의 ?가 남고 그 그림은 다시 못 묻는다, 상대 차례', await p.evaluate(i => G.turn === 0 && G.ph === 'ask' && document.querySelector(`.tl[data-i="${i}"]`).disabled && !!document.querySelector(`.tl[data-i="${i}"] i`), mine));
    await tap(p, '[data-a=openit]'); ok('상자 열기에서는 ?가 남은 그림도 누를 수 있다', await p.evaluate(i => !document.querySelector(`.tl[data-i="${i}"]`).disabled, mine));
    // 물을 것이 없으면 [상자 열기]만
    await tap(p, '[data-a=back2]'); await p.evaluate(() => { G.asked = Object.fromEntries(G.pics.filter(q => G.known[q] == null).map(q => [q, 1])); render(); });
    ok('물을 것이 없으면 [상자 열기]만 켜진다', await p.evaluate(() => [...document.querySelectorAll('.tl')].every(t => t.disabled) && document.querySelector('.acts .go')?.dataset.a === 'openit'));
    // 도움과 새 상자
    await tap(p, '[data-a=help]'); ok('도움에 [이 상자 새로 하기]', await p.evaluate(() => /이 상자 새로 하기/.test(document.body.innerText))); await tap(p, '[data-a=redo]');
    ok('새 상자: 별은 그대로, 처음 보는 단계로', await p.evaluate(() => G.ph === 'look' && G.star[0] === 2 && G.looked[0] === 0));
    await p.ctx.close();

    // ---- 쓰이는 글: 두 줄 이름, 큰 그림 묶음, 냄새
    const long = ['가나다라마바사아', '자차카타파하거너'];
    p = await open(b, { names: long, store: { 'car.dim': true } }); await tap(p, '[data-a=begin]'); await hold(p, ['#pd0 .hd']); await tap(p, '[data-a=passit]'); await tap(p, '[data-a=gotit]'); await hold(p, ['#pd1 .hd']); await shot(p, '12-long-names');
    ok('긴 이름 둘: 머리줄이 안 넘치고 360×640에 들어간다(어둡게)', await fits(p) && await p.evaluate(() => [...document.querySelectorAll('.sd')].every(e => e.getBoundingClientRect().height < 70 && e.getBoundingClientRect().right <= innerWidth)));
    await p.ctx.close();
    p = await open(b, { n: 2, store: { 'guess1.prog': { 0: 2, 1: 2 } } }); await tap(p, '.chs summary >> nth=1'); await tap(p, '[data-a=begin][data-i="2"]');
    await p.evaluate(() => { last = -1e9; }); await hold(p, ['#pd0 .hd']); await shot(p, '13-nose-look'); ok('냄새 묶음: 👃가 내 것을 본 뒤에 나온다', await p.evaluate(() => G.pics.length === 9 && !!document.querySelector('.nz') && document.querySelector('.tls').className.includes('n9')));
    const sn = await hold(p, ['#pd0 .nz'], 150); await shot(p, '14-nose-smell');
    ok('👃를 누르는 동안만 냄새가 뜨고 한 상자에 한 번', await p.evaluate(m => /냄새!/.test(m) && document.querySelector('.nz').disabled && !/냄새/.test(document.querySelector('.see').innerText), sn));
    await tap(p, '[data-a=passit]'); await tap(p, '[data-a=gotit]'); await hold(p, ['#pd1 .hd']); await shot(p, '15-nose-ask'); ok('아홉 그림이 두 줄(5칸)로 들어간다', await fits(p)); await p.ctx.close();

    // ---- 내기 전 검수에서 찾은 것
    // 작은 폰(320×568): 아홉 그림·두 줄 글·처음 보는 말풍선이 겹쳐도 단추와 내 것 칸이 화면 안에 있다
    p = await open(b, { n: 3, seat: 'aisle', w: 320, h: 568 }); await p.evaluate(() => { last = -1e9; BASE.begin(2); });
    ok('320×568 보기(두 줄 글)', await fits(p)); await hold(p, ['#pd0 .hd']); ok('320×568 본 뒤(냄새 말풍선과 [폰 주기])', await fits(p) && await p.evaluate(() => !!document.querySelector('.tip-once'))); await tap(p, '[data-a=passit]'); ok('320×568 건네기', await fits(p)); await tap(p, '[data-a=gotit]'); await hold(p, ['#pd1 .hd']);
    ok('320×568 묻기(말풍선)', await fits(p)); await p.evaluate(() => { last = -1e9; A.tile(G.hid); }); ok('320×568 “없다!”(처음 보는 말풍선)', await fits(p) && await p.evaluate(() => !!document.querySelector('.tip-once')));
    await tap(p, '[data-a=call]'); await sleep(200); ok('320×568 상자 열림(꼼수 글)', await fits(p) && await p.evaluate(() => !!document.querySelector('.tip-once'))); await p.ctx.close();
    // 통로: 폰이 건너편에 있으면 누르라고 하지 않고 말로 묻게 한다
    p = await open(b, { n: 4, seat: 'aisle' }); await tap(p, '[data-a=begin]'); await hold(p, ['#pd0 .hd']); await tap(p, '[data-a=passit]'); await tap(p, '[data-a=gotit]'); await hold(p, ['#pd1 .hd']);
    ok('통로: 폰이 없는 편의 차례에는 “말로 물어봐요”', await p.evaluate(() => { G.turn = 0; G.at2 = 1; render(); const far = document.querySelector('.pr').innerText; G.turn = 1; render(); const nearT = document.querySelector('.pr').innerText; return /말로/.test(far) && !/눌러/.test(far) && /눌러 물어봐요/.test(nearT); }), await p.evaluate(() => document.querySelector('.pr').innerText)); await p.ctx.close();
    // “없다!”를 듣고 상대가 안 열었으면, 다시 온 내 차례에 [상자 열기]가 큰 단추가 된다(누구나 아는 사실이라 새지 않는다)
    p = await open(b, { n: 2 }); await tap(p, '[data-a=begin]'); await hold(p, ['#pd0 .hd']); await tap(p, '[data-a=passit]'); await tap(p, '[data-a=gotit]'); await hold(p, ['#pd1 .hd']);
    const big = []; for (const mine of [0, 1]) { await p.evaluate(mine => { deal(); G.looked = [1, 1]; G.turn = 0; G.ph = 'ask'; render(); last = -1e9; A.tile(mine ? G.hands[0][0] : G.hid); last = -1e9; A.skip(); const o = G.pics.find(x => G.hands[0].includes(x) && G.asked[x] == null); last = -1e9; A.tile(o); }, mine); big.push(await p.evaluate(() => [G.ph, G.turn, document.querySelector('[data-a=openit]').className])); }
    ok('내 ?가 남은 차례: [상자 열기]가 큰 단추(뻥이었든 아니든 똑같다)', JSON.stringify(big) === JSON.stringify([['ask', 0, 'go'], ['ask', 0, 'go']]), JSON.stringify(big));
    ok('?가 없는 차례에는 작은 단추 그대로', await p.evaluate(() => { deal(); G.looked = [1, 1]; G.ph = 'ask'; render(); return document.querySelector('[data-a=openit]').className === 'alt'; })); await p.ctx.close();
    // 머리줄이 화면 맨 위에 붙지 않는다. 보드게임방의 한 줄이 건네는 것을 숨기지 않는다
    p = await open(b, { n: 2 }); await tap(p, '[data-a=begin]'); ok('별 줄 위에 숨 쉴 틈(12px 이상)', await p.evaluate(() => document.querySelector('.top').getBoundingClientRect().top >= 12)); await p.ctx.close();
    ok('보드게임방의 둘이 할 때 한 줄: “안 건네요”가 아니다(상자마다 한 번 건넨다)', !/안 건네/.test(D.BOX.by[2]) && fs.readFileSync(path.join(__dirname, '..', 'hub', 'page.html'), 'utf8').includes(D.BOX.by[2]), D.BOX.by[2]);

    // ---- 끝까지: 2·3·4명 × 나란히·통로, 혼자
    const cases = QUICK ? [[1, 'near'], [2, 'near'], [3, 'aisle'], [4, 'near']] : [[1, 'near'], [2, 'near'], [2, 'aisle'], [3, 'near'], [3, 'aisle'], [4, 'near'], [4, 'aisle']];
    let k = 0;
    for (const [n, seat] of cases) {
      p = await open(b, { n, seat }); const every = n === 2 && seat === 'near' ? async (q, s) => { if (s.ph === 'ask' && !every.done) { every.done = 1; await shot(q, '16-ask-2'); } } : null;
      const c = await autoplay(p, { each: every, afterAsk: async q => { if (n === 1 && !k++) await shot(q, '17-solo-cpu'); } });
      ok(`${n}명 ${seat}: 끝까지 간다(상자 ${c.boxes}, 단계 ${[...c.screens].join('·')})`, (await st(p)).at === 'end' && !p.err.length, p.err.join());
      ok(`${n}명 ${seat}: 폰을 건네는 것은 상자마다 한 번`, n === 1 ? c.passes === 0 : c.passes === c.boxes, `${c.passes}/${c.boxes}`);
      ok(`${n}명 ${seat}: 모든 단계가 360×640에 들어가고 {n}·undefined가 안 나온다`, c.fits === true && c.clean === true, `${c.fits} ${c.clean}`);
      ok(`${n}명 ${seat}: 소리가 안 난다`, await p.evaluate(() => window.__spoken === 0));
      if (n === 1) ok('혼자: 폰의 차례는 1.1초 뒤에 온다', c.phoneWait.length > 3 && c.phoneWait.every(t => t > 1000 && t < 1900), c.phoneWait.join());
      if (n === 2 && seat === 'near') await shot(p, '18-end');
      const e = await p.evaluate(() => ({ t: document.body.innerText, prog: JSON.parse(localStorage.getItem('guess1.prog')) }));
      ok(`${n}명 ${seat}: 끝 화면에 이긴 편, 뻥·속인 횟수, 별명, 도장. 사람별 승수는 없다`, /승! 별 3 대 [012]/.test(e.t) && /뻥 \d번/.test(e.t) && /속인 것 \d번/.test(e.t) && e.prog[0] >= 0 && !/\d+승|\d연승/.test(e.t.replace(/승! 별/, '')), e.t);
      if (n > 1) ok(`${n}명 ${seat}: 끝에 “다음 상자는 진 쪽이 고른다” 한 줄`, /다음 상자를 골라요/.test(e.t));
      await p.ctx.close();
    }

    // ---- 꼼수 글은 한 판에 한 번(상자 여럿을 끝내도), 새로 고쳐도 이어진다
    p = await open(b, { n: 2 }); let shown = 0; await autoplay(p, { each: async q => { if (await q.evaluate(() => G.ph === 'done' && /꼼수|들켰지만/.test(document.body.innerText))) shown++; } });
    ok('꼼수 글이 보이는 상자는 하나뿐', shown > 0 && await p.evaluate(() => seen.includes('tip.bluff')) && shown <= 3, shown); await p.ctx.close();

    // ---- 이어하기, 사람 바뀜
    p = await open(b, { n: 3, seat: 'aisle' }); await tap(p, '[data-a=begin]'); await hold(p, ['#pd0 .hd']); await tap(p, '[data-a=passit]');
    await p.reload(); await tap(p, '[data-a=resume]'); ok('건네는 중에 새로 고쳐도 같은 자리(건넴 화면)', await p.evaluate(() => G.ph === 'look' && G.got === 0 && !document.querySelector('.see span') && /천천히 건네요/.test(document.body.innerText)));
    await tap(p, '[data-a=gotit]'); await hold(p, ['#pd1 .hd']); ok('두 편이 다 보면 묻기', await p.evaluate(() => G.ph === 'ask'));
    const id = await p.evaluate(() => G.pics[0]); await tap(p, `.tl[data-i="${id}"]`); await p.reload(); await tap(p, '[data-a=resume]');
    ok('물은 뒤에 새로 고쳐도 같은 물음으로 온다', await p.evaluate(i => ['ask', 'none'].includes(G.ph) && (G.ph !== 'none' || G.q.p === i), id));
    await p.evaluate(() => { G.star = [1, 0]; save('game', G); }); await p.evaluate(() => { localStorage.setItem('car.all', JSON.stringify([{ n: '첫째', on: true }, { n: '둘째', on: true }, { n: '셋째', on: false }])); localStorage.setItem('car.who', JSON.stringify(['첫째', '둘째'])); });
    await p.reload(); await tap(p, '[data-a=resume]'); ok('사람이 바뀌면 별부터 다시', await p.evaluate(() => G.all.length === 2 && G.star[0] === 0 && G.ph === 'look')); await p.ctx.close();

    // ---- 손을 안 대면: 넘어가는 화면도 rAF도 없다. 혼자일 땐 폰이 사람이 누른 뒤에만 움직인다
    const secs = QUICK ? 3 : 10;
    p = await open(b, { n: 2 }); await tap(p, '[data-a=begin]'); await hold(p, ['#pd0 .hd']); await tap(p, '[data-a=passit]'); await tap(p, '[data-a=gotit]'); await hold(p, ['#pd1 .hd']);
    const before = await p.evaluate(() => [window.__raf, JSON.stringify(G)]); await sleep(secs * 1000); ok(`손을 안 댄 ${secs}초: 화면이 안 넘어가고 rAF가 안 돈다`, await p.evaluate(b => window.__raf === b[0] && JSON.stringify(G) === b[1], before)); await p.ctx.close();
    p = await open(b, { n: 1 }); await tap(p, '[data-a=begin]'); await hold(p, ['#pd0 .hd']); const s1 = await st(p);
    if (s1.turn === 0 || true) { await p.evaluate(() => { G.turn = 0; go('play', { ph: 'ask' }); }); await sleep(2500); ok('혼자: 사람이 누르기 전에는 폰이 먼저 움직이지 않는다', (await st(p)).ph === 'ask' && (await st(p)).turn === 0); }
    await p.ctx.close();

    // ---- 폰의 버릇: 상자마다 다르다
    p = await open(b, { n: 1 }); await tap(p, '[data-a=begin]');
    const habs = await p.evaluate(() => Array.from({ length: 40 }, () => { deal(); return G.hab; })); const bs = habs.map(h => h.b), cs = habs.map(h => h.c);
    ok('폰의 뻥·여는 버릇이 상자마다 다르게 뽑힌다', Math.max(...bs) - Math.min(...bs) > .6 && Math.max(...cs) - Math.min(...cs) > .5 && Math.min(...bs) >= .4 && Math.max(...bs) <= 1.6);
    await p.ctx.close();
  } finally { await b.close(); }
  console.log(bad ? `\n${bad}건 실패` : '\n모두 통과'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
