// 「발연기 극장」 자동 시험. 합격 기준: design2.md 2-9(공통)와 3-8(극장). QUICK=1이면 핵심만.
// 실행: PLAYWRIGHT=<playwright가 있는 곳> node car/test/feet.cjs [그림 폴더]
// 연기 시험은 진짜 손가락(CDP touch)으로 하되, 기다리는 시간이 길어 play()만 한 장에 25걸음씩 돌리는 것으로 바꾼다(셈은 같다).
// 1초에 60걸음·60초 가만히·한 장 여섯 걸음 제한은 바꾸지 않은 쪽(open)에서 따로 잰다.
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../..'), QUICK = !!process.env.QUICK, SHOTS = process.argv[2] && path.resolve(process.argv[2]), T0 = Date.now();
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
execFileSync('python3', ['-I', path.join(ROOT, 'car/build.py'), 'feet'], { stdio: 'inherit' });
const URL = 'file://' + path.join(ROOT, 'feet/index.html');
let bad = 0, total = 0; const ok = (t, v, x = '') => { total++; if (!v) { bad++; console.log('실패', t, typeof x === 'string' ? x : JSON.stringify(x)); } else if (process.env.V) console.log('통과', t); };
const eq = (t, a, b) => ok(t, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
const NAMES = ['가', '나', '다', '라', '마', '바'], names = n => NAMES.slice(0, n);
const crew = (n, seat, extra = {}) => ({ 'car.all': names(n).map(x => ({ n: x, on: true })), 'car.who': names(n), 'car.seat': { [n]: seat }, ...extra });

async function open(b, store = {}, { fast = true, w = 360, h = 640 } = {}) {
  const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.err = []; p.ctx = c;
  p.on('pageerror', e => p.err.push(e.message));
  await p.addInitScript(() => { Object.defineProperty(window, 'speechSynthesis', { value: undefined }); window.__raf = 0; const r = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = cb => r(t => { window.__raf++; cb(t); }); });
  await p.goto(URL); await p.evaluate(s => { localStorage.clear(); for (const k in s) localStorage.setItem(k, JSON.stringify(s[k])); }, store); await p.reload();
  p.cdp = await c.newCDPSession(p); if (fast) await speedUp(p); return p;
}
const speedUp = (p, N = 50) => p.evaluate(N => { window.play = step => { let id = 0; const stop = () => { cancelAnimationFrame(id); loops.delete(stop); }; const tick = () => { for (let k = 0; k < N; k++) if (step() === false) return stop(); id = requestAnimationFrame(tick); }; loops.add(stop); id = requestAnimationFrame(tick); return stop; }; }, N);
const press = async (p, sel) => { await p.evaluate(() => { last = -1e9; }); await p.click(sel, { timeout: 4000 }); };
const touch = (p, type, pts) => p.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
const shot = async (p, name) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, name + '.png') }); };
const S = p => p.evaluate(() => ({ at: G && G.at, r: G && G.r, n: G && G.n }));
const start2 = async (b_, n, seat, ch, o = {}) => { const q1 = await open(b_, crew(n, seat, { 'feet1.learnAt': 5 }), o); await q1.evaluate(ch => { home = false; BASE.begin(ch); }, ch); return q1; };
const waitAt = (p, f, ms = 20000) => p.waitForFunction(f, null, { timeout: ms });

// ---- 한 판을 끝까지 모는 사람. choose(i, G) → 'right' | 'wrong' | 'again'(다시 보고 맞힘)
async function stageBox(p) { const bb = await p.locator('#stage').boundingBox(); return { bb, k: bb.width / 360, P: (x, y) => [bb.x + x * bb.width / 360, bb.y + y * bb.width / 360] }; }
async function perform(p, who2 = false) {      // 진짜 손가락 둘로 3초 넘게 춤춘다. 끝나는 것은 [끝]
  const { P } = await stageBox(p), aisle = await p.evaluate(() => G.seat === 'aisle'), one = await p.evaluate(() => G.kind === 'one');
  if (aisle) { await press(p, '#recBtn'); await waitAt(p, () => perf.ph === 'rec'); }
  let t = 0; const pts = () => one ? [[...P(180 + 60 * Math.sin(t / 4), 280 - 40 * Math.max(0, Math.sin(t / 3))), 1]] : [[...P(120 + 50 * Math.sin(t / 5), 280 - 30 * Math.max(0, Math.sin(t / 3))), 1], [...P(220 - 50 * Math.sin(t / 5), 280 - 30 * Math.max(0, -Math.sin(t / 3))), 2]];
  await touch(p, 'touchStart', pts());
  for (let i = 0; i < 12; i++) { t++; await touch(p, 'touchMove', pts()); await p.waitForTimeout(15); }
  await waitAt(p, () => perf.n >= 185 || !document.getElementById('endBtn'));
  if (await p.evaluate(() => !!document.getElementById('endBtn') && perf.ph === 'rec')) await press(p, '#endBtn').catch(() => {});      // 공연이 저절로 끝나는 틈과 겹칠 수 있다
  await touch(p, 'touchEnd', []); await waitAt(p, () => G.at !== 'stage' || !document.getElementById('endBtn'));
}
async function drive(p, o = {}) {
  const seenAt = o.seenAt || new Set(), tag = o.tag || 'x'; let acts = 0, guard = 0;
  while (guard++ < 300) {
    const s = await p.evaluate(() => ({ at: G.at, seat: G.seat, ls: G.ls, view: G.view, a: G.a, kind: G.kind, r: G.r }));
    if (o.stopAt === s.at) return s.at;
    if (o.on) await o.on(s);
    if (!seenAt.has(s.at) || (s.at === 'pick' && !seenAt.has('pick2') && s.view > 0)) { await shot(p, `${tag}-${s.at}`); seenAt.add(s.at); }
    switch (s.at) {
      case 'script': await toStage(p); break;
      case 'stage': await perform(p); break;
      case 'check': await press(p, '[data-a=send]'); break;
      case 'role': await press(p, '[data-a=toStage2]'); break;
      case 'pick': {
        if (s.seat === 'aisle' && !s.view) { await press(p, '[data-a=look]'); await p.waitForTimeout(80); continue; }
        const way = o.choose ? o.choose(acts, s) : 'right'; acts++;
        if (way === 'again') { await press(p, '[data-a=again]'); await p.waitForTimeout(80); }
        const g = await p.evaluate(() => ({ a: G.a, order: G.order }));
        const pick = way === 'wrong' ? g.order.find(i => i !== g.a) : g.a;
        await press(p, `[data-a=opt][data-i="${pick}"]`); await press(p, '#sure'); break;
      }
      case 'open': await p.waitForTimeout(40); await press(p, '[data-a=next]'); break;
      case 'call': await press(p, '[data-a=skip]'); break;
      case 'end': await press(p, '[data-a=toAward],[data-a=toLast]'); break;
      case 'last':
        if (s.ls === 'd') await dance(p); else await press(p, '[data-a=lnext]'); break;
      case 'award': return 'award';
      default: throw Error('모르는 화면 ' + s.at);
    }
    await p.waitForTimeout(15);
  }
  throw Error('끝나지 않는다 ' + JSON.stringify(await p.evaluate(() => ({ at: G.at, r: G.r, kind: G.kind, ch: G.ch, seat: G.seat, ph: perf?.ph, n: perf?.n, err: app.innerText.slice(0, 200) }))) + p.err.join());
}
async function peek(p) { const x = await p.locator('.peek-hold, #box').first().boundingBox(); await p.mouse.move(x.x + 20, x.y + 20); await p.mouse.down(); await p.mouse.up(); }
async function toStage(p) { if (await p.evaluate(() => !!document.querySelector('[data-a=toStage]:disabled'))) await peek(p); await press(p, '[data-a=toStage]'); }
async function dance(p) {
  const { P } = await stageBox(p); let t = 0; const pts = () => [[...P(110 + 40 * Math.sin(t / 5), 280 - 40 * Math.max(0, Math.sin(t / 4))), 1], [...P(250 - 40 * Math.sin(t / 5), 280), 2]];
  const at0 = await p.evaluate(() => G.dn || 0); await touch(p, 'touchStart', pts());
  for (let i = 0; i < 300; i++) { t++; await touch(p, 'touchMove', pts()); await p.waitForTimeout(20); if (await p.evaluate(a => G.at !== 'last' || G.ls !== 'd' || (G.dn || 0) !== a, at0)) break; }
  await touch(p, 'touchEnd', []); await waitAt(p, a => G.ls !== 'd' || (G.dn || 0) !== a, at0).catch(() => {});
}

(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
  try {
    // ================= 1. 셈과 자료 (화면 없이)
    let p = await open(b, crew(3, 'near'));
    ok('자료: 모든 묶음이 보기 여섯, 두 짝은 [제목, 역할, 역할]', await p.evaluate(() => Object.entries(SETS).every(([k, l]) => l.length >= 4 && l.every(g => (g.h === 1 || g.h === 2) && g.s.length === 6 && g.s.every(s => k === 'duet' ? s.length === 3 && s.every(t => typeof t === 'string') : typeof s === 'string')))));
    ok('같은 녹화를 두 번 돌리면 모든 값이 똑같다(오차 0). 물건 넷, 한 발, 두 짝 포함', await p.evaluate(() => {
      let seed = 5; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      for (const [prop, one] of [[null, 0], ['ball', 0], ['peel', 0], ['bed', 0], ['puddle', 0], [null, 1]]) for (let t = 0; t < 8; t++) {
        const rec = []; for (let n = 0; n < 300; n++) rec.push(R() < .1 ? [-1, -1, -1, -1] : [Math.round(R() * 360), Math.round(R() * 360), R() < .3 ? -1 : Math.round(R() * 360), Math.round(R() * 360)]);
        const run = () => { const pp = newPuppet(150, !!one), pr = newProp(prop); for (let n = 0; n < 600; n++) step(pp, recAt(rec, n), pr); return JSON.stringify([pp, pr]); };
        if (run() !== run()) return false;
      } return true; }));
    ok('손가락을 따라 적은 값(공연 중)과 다시 돌린 값이 같다', await p.evaluate(() => {
      const rec = [], pp = newPuppet(150), pr = newProp('ball'); let seed = 9; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, fing = [null, null];
      for (let n = 0; n < 600; n++) { if (!(n % 7)) { fing[0] = R() < .2 ? null : { x: Math.round(R() * 360), y: Math.round(R() * 360 - 20) }; fing[1] = R() < .2 ? null : { x: Math.round(R() * 360), y: Math.round(R() * 360 - 20) }; } if (!(n & 1)) rec.push(snap(fing)); step(pp, recAt(rec, n), pr); }
      const q2 = newPuppet(150), p2 = newProp('ball'); for (let n = 0; n < 600; n++) step(q2, recAt(rec, n), p2); return JSON.stringify([pp, pr]) === JSON.stringify([q2, p2]); }));
    const props = await p.evaluate(() => {
      const hold = (ax, ay, bx, by) => [ax == null ? null : { x: ax, y: ay }, bx == null ? null : { x: bx, y: by }], o = {};
      let pp = newPuppet(150), pr = newProp('ball'); for (let n = 0; n < 70; n++) step(pp, hold(null, 0, 164 + n * 2, 250), pr); o.ball = [215, Math.round(pr.s.x)];
      pp = newPuppet(205); pr = newProp('peel'); for (let n = 0; n < 30; n++) step(pp, hold(null, 0, 190 + n * 2, 250), pr); o.peel = [pr.s.used > 0, pp.f.some(f => f.slip > 0)];
      const jump = id => { const q = newPuppet(150), r = id && newProp(id); for (let n = 0; n < 30; n++) step(q, hold(140, 330, 170, 330), r); let top = 999; for (let n = 0; n < 80; n++) { step(q, [null, null], r); top = Math.min(top, q.f[0].y); } return Math.round(FLOOR - top); };
      o.bed = [jump(null), jump('bed')];
      pp = newPuppet(200); pr = newProp('puddle'); for (let n = 0; n < 30; n++) step(pp, hold(200, 330, 230, 330), pr); let drops = 0; for (let n = 0; n < 60; n++) { step(pp, [null, null], pr); drops = Math.max(drops, pr.s.drops.length); } o.puddle = drops;
      return o; });
    ok('공이 발에 맞으면 굴러간다', props.ball[1] > props.ball[0] + 20 || props.ball[1] < 0, props.ball); ok('껍질을 밟으면 미끄러지고 껍질도 날아간다', props.peel[0] && props.peel[1], props.peel);
    ok('침대 위에서는 더 높이 뛴다', props.bed[1] > props.bed[0] * 1.2, props.bed); ok('웅덩이는 물을 튀긴다', props.puddle > 0, props.puddle);
    ok('다시 보기 두 번까지, 손님은 3·2·2·0(두 짝은 틀려도 1)', await p.evaluate(() => AGAIN === 2 && COME.first === 3 && COME.again === 2 && COME.miss === 0 && COME.duetMiss === 1));
    ok('막 수와 목표: 나란히 2명 8·3명 9·4명 8, 통로 6, 두 짝 4·3', await p.evaluate(() => ACTS.near[2] === 8 && ACTS.near[3] === 9 && ACTS.near[4] === 8 && ACTS.aisle === 6 && ACTS.duet === 4 && ACTS.duet3 === 3 && GOAL[8].join() === '10,18' && GOAL[6].join() === '8,14' && GOAL[4].join() === '7,10'));
    ok('같은 묶음은 그 종류를 다 쓸 때까지 다시 나오지 않는다(여러 번 되풀이)', await p.evaluate(() => {
      localStorage.clear(); who = ['가', '나', '다']; G = { ch: 0, r: 5, S: [[0], [1, 2]], A: 0, lv: {}, used: [] };
      for (const kind of Object.keys(SETS)) for (let round = 0; round < 3; round++) { const seen = new Set(); G.used = []; G.ch = 1; for (let i = 0; i < SETS[kind].length; i++) { const k = pickSet(kind); if (seen.has(k)) return false; seen.add(k); G.used.push(kind + k); } }
      return true; }));
    ok('lv 0이면 h1만, 2면 h2만 나온다', await p.evaluate(() => { localStorage.clear(); G = { ch: 2, r: 5, S: [[0], [1, 2]], A: 0, lv: { 나: 0, 다: 2 }, used: [] }; const a = new Set(); for (let i = 0; i < 30; i++) { G.used = []; a.add(SETS.base[pickSet('base')].h); } G.lv = { 나: 2, 다: 2 }; const b2 = new Set(); for (let i = 0; i < 30; i++) { G.used = []; b2.add(SETS.base[pickSet('base')].h); } return a.size === 1 && [...a][0] === 1 && b2.size === 1 && [...b2][0] === 2; }));
    await p.ctx.close();

    // ================= 2. 첫 화면의 인형: 진짜 손가락
    p = await open(b, crew(3, 'near'), { fast: false });
    ok('빈 저장: 첫 화면에 만지는 인형이 맨 위, 큰 단추가 스크롤 없이 보인다', await p.evaluate(() => app.children[1].id === 'toy' && document.querySelector('.go').getBoundingClientRect().bottom <= innerHeight));
    await p.waitForFunction(() => window.toy && running() === 0, null, { timeout: 15000 }); await shot(p, 'home');
    const bb = await p.locator('#toySvg').boundingBox(), k = bb.width / 360, PT = (x, y) => [bb.x + x * k, bb.y + y * k];
    const st = () => p.evaluate(() => { const q = toy.kit.pups[0].p; return { f: q.f.map(f => [f.x, f.y]), at: toy.at, jumps: q.jumps, under: q.under }; });
    let a0 = await st(); await touch(p, 'touchStart', [[...PT(150, 345), 1]]); await touch(p, 'touchMove', [[...PT(260, 345), 1]]); await p.waitForTimeout(200); await touch(p, 'touchEnd', []);
    ok('첫 화면: 무대 안에서 시작하지 않은 손가락은 따라가지 않는다', JSON.stringify((await st()).f) === JSON.stringify(a0.f) && (await st()).at === 0);
    let [fx, fy] = PT(a0.f[0][0] + 6, 262);
    await touch(p, 'touchStart', [[fx, fy, 1]]); for (let i = 1; i <= 12; i++) { await touch(p, 'touchMove', [[fx + i * 7 * k, fy - i * 9 * k, 1]]); await p.waitForTimeout(40); } await p.waitForTimeout(400);
    let a1 = await st(); const wantX = a0.f[0][0] + 6 + 84, wantY = 262 - 108 - 26;
    ok('신발이 손가락을 바로 따라온다(좌우 20 안)', Math.abs(a1.f[0][0] - wantX) < 20, [a1.f[0], wantX]); ok('신발이 손가락 끝보다 위에 보인다(26 위)', Math.abs(a1.f[0][1] - wantY) < 8 && a1.f[0][1] < 262 - 108, [a1.f[0], wantY]);
    await shot(p, 'toy-drag'); await touch(p, 'touchEnd', []); await p.waitForTimeout(1200);
    ok('끌어 보면 첫 몸풀기가 넘어간다', (await st()).at >= 1);
    // 두 손가락으로 번갈아 걷기, 위로 차기, 쪼그리기, 폴짝, 벌리기
    const two = async (seq, ms = 45) => { for (const pts of seq) { await touch(p, 'touchMove', pts.map(([x, y, id]) => [...PT(x, y), id])); await p.waitForTimeout(ms); } };
    const f0 = (await st()).f; await touch(p, 'touchStart', [[...PT(f0[0][0], 270), 1], [...PT(f0[1][0], 270), 2]]);
    const walk = []; for (let i = 0; i < 6; i++) { walk.push([[f0[0][0] + i * 22, 270 - (i % 2 ? 0 : 50), 1], [f0[1][0] + i * 22, 270 - (i % 2 ? 50 : 0), 2]]); }
    await two(walk.flatMap(w => [w, w, w])); const wk = await st(); ok('두 손가락으로 번갈아 걷는다(두 발이 다 옮겨 간다)', [0, 1].every(i => wk.f.map(f => f[0]).sort((a, b) => a - b)[i] > f0.map(f => f[0]).sort((a, b) => a - b)[i] + 50), [f0, wk.f]);
    await touch(p, 'touchEnd', []); await p.waitForTimeout(900);
    let cur = (await st()).f; await touch(p, 'touchStart', [[...PT(cur[1][0], 270), 1]]); await two(Array.from({ length: 8 }, (_, i) => [[cur[1][0], 270 - i * 16, 1]])); await p.waitForTimeout(200);
    ok('위로 들어 차기', (await st()).f[1][1] < FLOOR_ - 60 || (await st()).at >= 2, (await st()).f); await touch(p, 'touchEnd', []); await p.waitForTimeout(900);
    cur = (await st()).f; await touch(p, 'touchStart', [[...PT(cur[0][0], 270), 1], [...PT(cur[1][0], 270), 2]]);
    await two(Array.from({ length: 8 }, (_, i) => [[cur[0][0], 270 + i * 15, 1], [cur[1][0], 270 + i * 15, 2]])); await p.waitForTimeout(100); const sq = await st(); ok('바닥 아래로 당기면 쪼그려 앉는다', sq.under >= 25 || sq.at >= 3, sq);
    await touch(p, 'touchEnd', []); await p.waitForTimeout(1200); const jp = await st(); ok('당겼다 놓으면 폴짝 뛴다', jp.jumps >= 1 && jp.at >= 4, jp);
    cur = (await st()).f; await touch(p, 'touchStart', [[...PT(cur[0][0], 270), 1], [...PT(cur[1][0], 270), 2]]);
    await two(Array.from({ length: 14 }, (_, i) => [[cur[0][0] + (40 - cur[0][0]) * (i + 1) / 14, 270, 1], [cur[1][0] + (330 - cur[1][0]) * (i + 1) / 14, 270, 2]])); await p.waitForTimeout(300);
    const wide = await st(); ok('150 넘게 벌린다', Math.abs(wide.f[0][0] - wide.f[1][0]) >= 150, wide.f); await shot(p, 'toy-split'); await touch(p, 'touchEnd', []); await p.waitForFunction(() => running() === 0, null, { timeout: 10000 }).catch(() => {});
    ok('다섯을 다 하면 몸풀기가 끝나고 안내가 바뀐다', await p.evaluate(() => toy.at === 5 && /다 했어요/.test(document.getElementById('say').textContent)), await p.evaluate(() => toy.at));
    const fl = await p.evaluate(() => toy.kit.pups[0].p.f.map(f => f.y)); ok('만진 뒤 가만히 두면 rAF가 멈춘다', await p.evaluate(() => running() === 0), fl);
    const a2 = await p.evaluate(() => ACTORS.indexOf(toy.kit.pups[0].a)); const body = await p.evaluate(() => [toy.kit.pups[0].p.x, toy.kit.pups[0].p.y - 50]); await touch(p, 'touchStart', [[...PT(body[0], body[1]), 1]]); await touch(p, 'touchEnd', []); await p.waitForTimeout(200);
    ok('몸을 톡 치면 배우가 바뀐다', await p.evaluate(a => ACTORS.indexOf(toy.kit.pups[0].a) === (a + 1) % ACTORS.length, a2));
    ok('화면 오류 없음', !p.err.length, p.err[0]); await p.ctx.close();

    // ================= 2-2. 검토 3의 6-2절 합격 기준: 처음 켠 화면부터 첫 막 끝까지
    const FS = { 'car.all': ['첫째', '둘째'].map(n => ({ n, on: true })), 'car.who': ['첫째', '둘째'], 'car.seat': { 2: 'near' } };
    p = await open(b, FS, { fast: false });
    const hm = await p.evaluate(() => ({ big: document.querySelector('.go[data-a=begin]').textContent.trim(), tag: document.querySelector('.tagline').textContent, say: document.getElementById('say').textContent, hands: document.querySelectorAll('.hand-show').length, text: app.innerText }));
    ok('첫 화면: 인형 위 “신발을 끌어 보세요”, 손가락 본보기 둘, 제목 밑 한 문장, 큰 단추 “시작”', hm.big === '시작' && hm.say === '신발을 끌어 보세요.' && hm.hands === 2 && hm.tag === '신발로만 연기하고, 무슨 장면인지 맞혀요.', hm);
    await press(p, '[data-a=begin]'); await p.waitForTimeout(150);
    const sc1 = await p.evaluate(() => ({ at: G.at, text: app.innerText.replace(/\s+/g, ' ').trim(), top: [...document.querySelectorAll('.top span')].map(x => x.textContent).filter(t => /\d\/\d/.test(t)), dots: document.querySelectorAll('.top .dot-row i').length, goal: GOAL[G.n][0], pad: !!document.querySelector('.peek-pad .peek-hold'), disabled: document.querySelector('[data-a=toStage]').disabled }));
    ok('[시작] 한 번이면 곧장 대본이고, 두 번째 터치가 몰래 보는 칸이다', sc1.at === 'script' && sc1.pad, sc1);
    ok('대본 화면 글: “첫째가 연기해요. 둘째는 보지 않아요.”와 몰래 보기 칸뿐(90자 안쪽)', /첫째가 연기해요\. 둘째는 보지 않아요\./.test(sc1.text) && sc1.text.length <= 90 && !/눈을 감아요|이번 배우/.test(sc1.text), sc1.text);
    ok('머리줄은 “1/8”과 손님 점(목표 수만큼)', sc1.top.join() === '1/8' && sc1.dots === sc1.goal, sc1);
    const pd = await p.locator('.peek-hold').boundingBox(); await p.mouse.move(pd.x + 40, pd.y + 30); await p.mouse.down();
    const pk1 = await p.evaluate(() => { const see = document.querySelector('.peek-see').getBoundingClientRect(), hold = document.querySelector('.peek-hold').getBoundingClientRect(), t = document.querySelector('.peek-see .sec'); return { see: t?.textContent, oth: document.querySelector('.peek-see .oth')?.textContent, above: see.bottom <= hold.top, n: (document.querySelector('.peek-see .oth')?.textContent.split('·').length) }; });
    ok('누르는 동안 대본이 누르는 칸 위에 크게 뜬다(손가락이 안 가린다), 헷갈리는 것은 셋', !!pk1.see && pk1.above && pk1.n === 3 && /^헷갈리는 것: /.test(pk1.oth), pk1); await shot(p, 'first-script-peek'); await p.mouse.up(); await p.waitForTimeout(100);
    ok('떼면 대본이 사라지고 [무대로]가 열린다', await p.evaluate(() => !document.querySelector('.peek-see .sec') && !document.querySelector('[data-a=toStage]').disabled));
    await press(p, '[data-a=toStage]'); await p.waitForTimeout(150);
    const stg = await p.evaluate(() => ({ hint: document.getElementById('hint').textContent, hands: document.querySelectorAll('.hand-show').length, text: app.innerText.replace(/\s+/g, ' ').trim() }));
    ok('무대: “둘째를 불러요. 신발에 손가락을 대면 시작! 10초.”와 손가락 본보기', stg.hint === '둘째를 불러요. 신발에 손가락을 대면 시작! 10초.' && stg.hands === 2, stg); await shot(p, 'first-stage');
    { const { P } = await stageBox(p); await touch(p, 'touchStart', [[...P(136, 250), 1]]); ok('신발에 손을 대면 본보기가 걷히고 막이 오른다', await p.evaluate(() => !document.querySelector('.hand-show') && perf.ph === 'rec')); await touch(p, 'touchEnd', []); }
    await p.ctx.close();
    // 고르기·결과·끝: 첫 공연은 보기 넷, 누가 고르는지 이름으로
    p = await open(b, { ...FS, 'feet1.learnAt': 5 }); await p.evaluate(() => { home = false; BASE.begin(0); const rec = Array.from({ length: 300 }, (_, i) => [130 + i % 40, 276 - i % 50, 170 + i % 60, 250]); G.rec = rec; go('pick'); }); await p.waitForTimeout(150);
    const pk2 = await p.evaluate(() => ({ opts: document.querySelectorAll('.opt').length, text: app.innerText.replace(/\s+/g, ' ').trim(), sureOff: document.getElementById('sure').disabled }));
    ok('첫 공연 고르기: 보기 넷, 첫 줄에 누가 고르는지(“둘째가 골라요”)와 “첫째는 모른 척!”, [이 장면이다!]는 고르기 전에 잠김', pk2.opts === 4 && /둘째가 골라요\. 무슨 장면이었을까요\?/.test(pk2.text) && /첫째는 모른 척!/.test(pk2.text) && !/달걀/.test(pk2.text) && pk2.sureOff, pk2);
    await shot(p, 'first-pick');
    await press(p, `[data-a=opt][data-i="${await p.evaluate(() => G.a)}"]`); await press(p, '#sure'); await p.waitForTimeout(300);
    const op = await p.evaluate(() => ({ text: app.innerText.replace(/\s+/g, ' ').trim(), note: document.querySelector('.note')?.textContent, come: G.come, dots: document.querySelectorAll('.top .dot-row i.on').length }));
    ok('결과: “맞혔다! 손님 +3”이고 점 셋이 켜진다', /^1\/8.*맞혔다! 손님 \+3/.test(op.text) && op.come === 3 && op.dots === 3, op); await shot(p, 'first-open');
    const en = await p.evaluate(() => { G.come = 6; toEnd(); return { head: document.querySelector('h1.win-head').textContent, big: document.querySelector('.go.push').dataset.a, small: document.querySelector('.alt[data-a=toAward]')?.textContent, less: app.innerText.match(/\d+명 모자라요/)?.[0] }; });
    ok('끝 화면(못 채움): 맨 위 “아쉬워요!”, 모자란 수, 큰 단추 [한 번 더], [상 받기]는 작게', en.head === '아쉬워요!' && en.big === 'again1' && en.small === '상 받기' && en.less === '4명 모자라요', en);
    const en2 = await p.evaluate(() => { G.come = 12; toEnd(); return { head: document.querySelector('h1.win-head').textContent, big: document.querySelector('.go.push').dataset.a, story: /신발 상자 안에 극장/.test(app.innerText) && /분리수거/.test(app.innerText) }; });
    ok('끝 화면(채움): “성공!”, 큰 단추 [상 받기], 옛 이야기는 끝 화면에 있다', en2.head === '성공!' && en2.big === 'toAward' && en2.story, en2); await p.ctx.close();
    // 자료: 1공연은 초3이 설명 없이 아는 묶음만(kid·쉬움), 아홉 막이 모두 다르다. 2공연부터는 보기 여섯과 규칙 한 줄
    p = await open(b, crew(3, 'near')); 
    const kd = await p.evaluate(() => { localStorage.clear(); const out = []; for (let rep = 0; rep < 5; rep++) { G = { ch: 0, r: 0, S: [[0], [1, 2]], A: 0, lv: { 나: 2, 다: 2 }, used: [] }; const seen = []; for (let i = 0; i < 9; i++) { const k = pickSet('base'); G.used.push('base' + k); seen.push(k); } out.push([seen.every(k => SETS.base[k].kid && SETS.base[k].h === 1), new Set(seen).size]); } return out; });
    ok('1공연: 아홉 막이 모두 kid·h1 묶음이고 서로 다르다(5번 되풀이, lv가 높아도)', kd.every(([a, n]) => a && n === 9), kd);
    await p.evaluate(() => { BASE.begin(1); }); const tp = await p.evaluate(() => ({ tip: document.querySelector('.tip-once span')?.textContent, at: G.at })); await p.evaluate(() => { G.rec = Array.from({ length: 200 }, () => [150, 250, 160, 250]); go('pick'); });
    ok('2공연: 규칙은 카드 대신 대본 화면의 한 줄 말풍선, 보기는 여섯', tp.at === 'script' && /신발로 건드리면/.test(tp.tip) && await p.evaluate(() => document.querySelectorAll('.opt').length === 6), tp);
    ok('오류 없음(2-2)', !p.err.length, p.err.join()); await p.ctx.close();

    // ================= 3. 한 공연을 끝까지: 2·3·4명 × 나란히·통로
    const idle = [];      // 60초 가만히 두는 화면들(다른 시험이 도는 동안 흘려보낸다)
    for (const [label, mk] of [['첫 화면', async () => { const q1 = await open(b, crew(3, 'near'), { fast: false }); await q1.waitForFunction(() => window.toy && running() === 0, null, { timeout: 15000 }); return q1; }],
      ['고르기 화면', async () => { const q1 = await open(b, crew(2, 'near', { 'feet1.learnAt': 5 })); await press(q1, '[data-a=begin]'); await drive(q1, { stopAt: 'pick' }); await q1.waitForTimeout(300); return q1; }]]) {
      const q1 = await mk(); await q1.waitForFunction(() => running() === 0, null, { timeout: 10000 }); idle.push({ label, p: q1, at: await q1.evaluate(() => [G && G.at, home]), raf: await q1.evaluate(() => window.__raf), t: Date.now() });
    }
    // 여섯 가지(2·3·4명 × 나란히·통로)가 저마다 다른 공연을 끝까지 간다: 첫 공연·물건·정전·한 발·두 짝·섞어. 두 짝은 3명 나란히(3막)와 통로 2명도 한다
    {   // 내기 전 검수: 처음 보는 눈으로 찾은 흠
      const p = await open(b, { 'car.who': ['가', '나'], 'car.all': [{ n: '가', on: true }, { n: '나', on: true }], 'car.place': 'air' }), say = () => p.evaluate(() => app.innerText);
      for (const come of [12, 2]) { const e = await p.evaluate(c => { enter(); begin(0); G.come = c; toEnd(); return [(app.innerText.match(/성공!/g) || []).length, !!document.querySelector('details:not([open])'), document.documentElement.scrollHeight - innerHeight]; }, come); ok(`검수: 끝 화면에 “성공!”이 두 번 나오지 않고, 지면 이야기는 접혀 한 화면에 든다 (손님 ${come})`, e[0] === (come > 9 ? 1 : 0) && (come > 9 || e[1] && e[2] <= 0), e); }
      await p.evaluate(() => begin(4)); ok('검수: 둘이 함께 나오는 공연의 말풍선이 차례를 알려 준다', /맞힌|맞히/.test(await p.innerText('.tip-once')) && /함께/.test(await p.innerText('.tip-once')));
      for (const [ch, n] of [[3, 1], [4, 2], [0, 2]]) { const h = await p.evaluate(ch => { begin(ch); G.peeked = 1; go('stage'); const f = [...document.querySelectorAll('.ov .tip')].map(t => { const r = t.getBoundingClientRect(); return r.left + r.width / 2; }); return { f, h: [...document.querySelectorAll('.hand-show')].map(e => { const q = e.parentElement.getBoundingClientRect(); return q.left + q.width * parseFloat(e.style.getPropertyValue('--ax')) / 100; }) }; }, ch); ok(`검수: ${ch + 1}공연 무대의 본보기 손가락은 신발 수만큼, 신발 자리에`, h.h.length === n && h.h.every((x, i) => Math.abs(x - h.f[i]) < 8), h); }
      await p.evaluate(() => { begin(5); G.r = 3; G.come = 7; G.at = 'rule'; save('game', G); }); await p.reload(); ok('검수: 어제 판의 새 규칙 카드에서 멈춘 저장도 막과 손님을 잃지 않고 잇는다', await p.evaluate(() => { if (!G) return false; A.resume?.() ?? BASE.resume(); return G.at === 'script' && G.r === 3 && G.come === 7; }));
      await p.evaluate(() => { G.seat = 'aisle'; go('stage'); }); ok('검수: 비밀 보기 말은 어디서나 “꾹 누르고”', !/꾹 눌러서/.test(await say())); ok('검수: 오류 없음', !p.err.length, p.err); await p.ctx.close();
    }
    const combos = QUICK ? [[2, 'near', 0], [4, 'aisle', 4]] : [[2, 'near', 0], [3, 'near', 1], [4, 'near', 2], [2, 'aisle', 3], [3, 'aisle', 4], [4, 'aisle', 5], [3, 'near', 4], [2, 'aisle', 4]];
    const unique = a => new Set(a).size === a.length, inv = async (p, id) => {      // 모든 화면에서: 빈자리, 넘침, 주 단추, 누르는 칸·글 크기, 도움
      const r = await p.evaluate(() => { const txt = app.innerText, bt = [...document.querySelectorAll('#app button, #app summary')].filter(x => x.offsetParent && !x.disabled);
        return { hole: /\{[^{}]*\}|undefined|NaN|\[object/.test(txt), wide: document.documentElement.scrollWidth > innerWidth, main: [...document.querySelectorAll('.go:not(:disabled), #sure')].filter(x => x.offsetParent).map(x => Math.round(x.getBoundingClientRect().bottom)),
          small: bt.filter(x => x.getBoundingClientRect().height < 44 || parseFloat(getComputedStyle(x).fontSize) < 16).map(x => x.dataset.a || x.textContent.slice(0, 8)), help: !!document.querySelector('[data-a=help]') }; });
      ok(`${id}: 빈자리 글 없음`, !r.hole); ok(`${id}: 옆으로 안 넘친다`, !r.wide); ok(`${id}: 주 단추가 스크롤 없이 보인다`, r.main.every(m => m <= 640), r.main); ok(`${id}: 누르는 칸 44px·글 16px 이상`, !r.small.length, r.small); ok(`${id}: 도움 단추`, r.help);
    };
    const secrets = [];
    for (const [n, seat, ch] of combos) {
      p = await open(b, crew(n, seat, { 'feet1.learnAt': 5 })); const duet = ch === 4, tag = `${n}${seat}${'첫물정한두섞'[ch]}`, log = [], seenAt = new Set(), seq = [], inved = new Set(), kinds = new Set(); let roles = 0, pairs = 0, t1 = Date.now();
      await p.evaluate(() => { const g0 = window.go; window.go = (at, o, t, qq) => { if (G.at === 'stage' && (at === 'pick' || at === 'check') && perf?.kit) { window.__live = JSON.stringify(perf.kit.pups.map(u => u.p)); window.__liveN = perf.n; } return g0(at, o, t, qq); }; });
      await p.evaluate(ch => { BASE.begin(ch); }, ch); await p.waitForFunction(() => G.at === 'script');      // 이야기·규칙 카드 없이 곧장 대본
      ok(`${tag}: 막 수`, await p.evaluate(a => G.n === a, duet ? (seat === 'near' && n === 3 ? 3 : 4) : seat === 'aisle' ? 6 : n === 3 ? 9 : 8));
      const choose = i => ['right', 'again', 'wrong', 'right', 'again', 'right', 'right', 'wrong', 'right'][i], seqs = [];
      await drive(p, { tag, seenAt, choose, on: async s => {
        seq.push(await p.evaluate(() => ({ r: G.r, at: G.at, S: G.S, A: G.A }))); seqs.push(await p.evaluate(() => G.at === 'last' ? `last${G.ls}${G.ls === 'd' ? G.dn : G.li}` : G.at)); if (s.kind) kinds.add(s.kind);
        if (!inved.has(s.at)) { inved.add(s.at); await inv(p, `${tag}/${s.at}`); }
        if (s.at === 'pick' && s.view > 0 && !secrets.includes(ch) && s.r === 0) { secrets.push(ch); const l = await p.evaluate(() => ({ live: window.__live, n: window.__liveN, rec: JSON.stringify(G.rec) }));
          if (l.live) ok(`${tag}: 공연 중 손가락으로 센 것과 녹화를 다시 돌린 것이 똑같다`, await p.evaluate(l => { const k = makeStage(document.createElementNS('http://www.w3.org/2000/svg', 'svg'), { kind: G.kind, ch: G.ch, prop: G.prop, pups: [{ a: ACTORS[G.actor], x: G.kind === 'duet' ? 110 : 150, rec: JSON.parse(l.rec) }] }); for (let i = 0; i < l.n; i++) k.tick(i); return JSON.stringify(k.pups.map(u => u.p)) === l.live; }, l)); }
        if (s.at === 'role') { const t = await p.evaluate(() => [app.innerText, SETS.duet[G.k].s[G.pick][2]]); roles += t[0].includes(t[1]) ? 1 : 0; }
        if (s.at === 'open') { log.push(await p.evaluate(() => { const e = G.acts.at(-1); return { come: e.come, a: e.a, pick: e.pick, first: e.first, late: e.late }; }));
          if (duet) { const o = await p.evaluate(() => ({ pups: document.querySelectorAll('.pp').length, text: app.innerText, ok: G.acts.at(-1).pick === G.acts.at(-1).a })); if (o.pups === 2 && (o.ok || /대본: .* \/ .*의 생각: /.test(o.text))) pairs++; } }
      } });
      const fin = await p.evaluate(() => ({ at: G.at, passes: G.passes, n: G.n, list: G.list.map(x => x.name), acts: G.acts.length, hasScore: /점/.test(app.innerText) })), sq = seqs.join(' ');
      ok(`${tag}: 끝까지 가서 상 화면`, fin.at === 'award' && fin.acts === fin.n, fin); ok(`${tag}: 건네기 횟수 ${seat === 'aisle' ? fin.n : 0}`, fin.passes === (seat === 'aisle' ? fin.n : 0), fin.passes);
      ok(`${tag}: 상은 사람마다 하나, 서로 다르다`, fin.list.length === n && unique(fin.list), fin.list); ok(`${tag}: 사람별 점수 글자가 없다`, !fin.hasScore);
      ok(`${tag}: 손님은 3·2·0으로 센다(두 짝은 틀려도 1)`, log.every(l => l.come === (l.pick === l.a ? (l.first ? 3 : l.late ? 2 : -1) : duet ? 1 : 0)) && log.some(l => l.come === 3) && log.some(l => l.come === 2) && log.some(l => l.come === (duet ? 1 : 0)), log);
      const sc = seq.filter(x => x.at === 'script');
      if (seat === 'aisle') ok(`${tag}: 통로에서는 편이 고정이고 연기하는 편이 번갈아`, sc.every(x => JSON.stringify(x.S) === JSON.stringify(sc[0].S)) && sc.every((x, i) => i === 0 || x.A !== sc[i - 1].A), sc.map(x => [x.A]));
      else if (n === 3) ok(`${tag}: 셋이 돌아가며 혼자 연기한다`, sc.every(x => x.A === 0 && x.S[0].length === 1) && new Set(sc.slice(0, 3).map(x => x.S[0].join())).size === 3, sc.slice(0, 4).map(x => x.S));
      else ok(`${tag}: 두 편이 막마다 번갈아 연기한다`, sc.every((x, i) => i === 0 || x.A !== sc[i - 1].A), sc.map(x => x.A));
      if (n === 4 && seat === 'near') ok(`${tag}: 판마다 짝이 바뀐다`, new Set(sc.slice(0, 3).map(x => x.S[0].join())).size === 3, sc.slice(0, 3).map(x => x.S));
      if (duet) {
        ok(`${tag}: 두 짝의 둘째 녹화 다음은 고르기가 아니라 공개`, /pick role stage open/.test(sq) && !/role stage pick/.test(sq), sq); ok(`${tag}: 잘못 고르면 고른 장면의 역할이 나온다`, roles === fin.n, [roles, fin.n]);
        ok(`${tag}: 공개에 두 인형이 함께 돌고, 맞으면 호흡·틀리면 대본/생각`, pairs === fin.n, pairs);
        ok(`${tag}: 마지막은 결과 → 이야기 넉 줄 → 춤${n > 2 ? ' 둘(사람을 바꿔)' : ''} → 이야기 석 줄 → 상`, new RegExp(`end lastb0 lastb1 lastb2 lastb3 lastd0 (lastd1 )?lastr0 lastr1 lastr2 award$`).test(sq) && /lastd1/.test(sq) === (n > 2), sq.split(' ').slice(-14).join(' '));
      } else if (ch === 5) ok(`${tag}: 섞어 공연은 막마다 규칙이 바뀐다`, kinds.size >= 2, [...kinds]);
      ok(`${tag}: 화면 오류 없음`, !p.err.length, p.err[0]); await p.ctx.close(); console.log(`  ${tag} ${((Date.now() - t1) / 1000).toFixed(0)}초`);
    }
    console.log(`(${((Date.now() - T0) / 1000).toFixed(0)}초) 공연 끝`);

    // ================= 5. 비밀, 도움, 이어 하기, 손을 대자마자 뗌
    p = await open(b, crew(2, 'near')); await press(p, '[data-a=begin]'); ok('몸풀기를 안 했어도 [시작] 한 번이면 곧장 대본(몸풀기 화면은 없다)', await p.evaluate(() => G.at === 'script')); await p.ctx.close();
    p = await open(b, crew(3, 'near', { 'feet1.learnAt': 5 })); await press(p, '[data-a=begin]'); await drive(p, { stopAt: 'script' });
    const sc0 = await p.evaluate(() => sceneText(G.a)), has = () => p.evaluate(t => app.innerHTML.includes(t), sc0), bx = await p.locator('.peek-hold, #box').first().boundingBox();
    ok('대본은 꾹 누르기 전에는 DOM에 없다', !(await has())); await p.mouse.move(bx.x + 20, bx.y + 20); await p.mouse.down(); ok('꾹 누르는 동안만 DOM에 있다', await has()); await p.mouse.up(); ok('떼면 지워진다', !(await has()));
    await press(p, '[data-a=help]'); ok('도움: 내 비밀 다시 보기·새로 하기·폰이 정해 줘·어둡게·그만하기', await p.evaluate(() => ['who', 'redo', 'pick', 'dim', 'home', 'back'].every(a => document.querySelector(`[data-a=${a}]`)))); await press(p, '[data-a=who]');
    ok('다시 보기: 이름을 고르기 전에는 비밀이 없다', !(await has())); await press(p, '[data-a=again][data-i="0"]'); const pb = await p.locator('#peek').boundingBox(); await p.mouse.move(pb.x + 20, pb.y + 20); await p.mouse.down();
    ok('연기하는 사람이 다시 보면 꾹 누르는 동안 보인다', await has()); await p.mouse.up(); ok('떼면 지워진다(다시 보기)', !(await has())); await press(p, '[data-a=back]');
    await p.evaluate(() => { G.come = 5; save('game', G); }); await press(p, '[data-a=help]'); await press(p, '[data-a=redo]'); const rd = await p.evaluate(() => ({ at: G.at, come: G.come }));
    ok('이 막 새로 하기: 점수는 그대로, 새 대본', rd.at === 'script' && rd.come === 5, rd); await shot(p, 'help');
    await p.evaluate(() => { window.dimOn = 0; }); await press(p, '[data-a=help]'); await press(p, '[data-a=dim]');
    ok('어둡게를 켜도 글이 읽힌다(대비 4.5 이상)', await p.evaluate(() => { const lum = c => { const v = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, rgb = s => s.match(/\d+/g).slice(0, 3).map(Number), k = .65, cs = getComputedStyle(document.documentElement);
      return ['--q-text', '--q-soft'].every(v => { const t = rgb(`rgb(${[0, 1, 2].map(i => parseInt(cs.getPropertyValue(v).trim().slice(1 + i * 2, 3 + i * 2), 16))})`).map(x => x * k), g = [0x2a, 0x0f, 0x16].map(x => x * k); return (lum(t) + .05) / (lum(g) + .05) >= 4.5; }) && getComputedStyle(document.documentElement, '::after').opacity === '0.35'; })); await press(p, '[data-a=back]');
    // 이어 하기: 새로 고침 → 같은 자리
    await toStage(p); await p.reload(); await press(p, '[data-a=resume]'); ok('무대 앞에서 새로 고쳐도 [이어서 하기]가 같은 자리로', await p.evaluate(() => G.at === 'stage' && perf.ph === 'ready'));
    await perform(p); const g1 = await p.evaluate(() => ({ at: G.at, a: G.a, rec: G.rec.length, come: G.come })); await p.reload(); await press(p, '[data-a=resume]');
    ok('고르기에서 새로 고쳐도 같은 자리(녹화도 그대로)', await p.evaluate(g => G.at === g.at && G.a === g.a && G.rec.length === g.rec, g1), g1);
    await p.evaluate(() => { toHome(); }); await press(p, '.nmtag >> nth=2'); await press(p, '[data-a=resume]'); const cc = await p.evaluate(() => ({ at: G.at, who: G.who.length, all: G.all.length, come: G.come, rec: G.rec }));
    ok('사람이 바뀌면 그 막부터 새 편으로, 점수는 남는다', cc.at === 'script' && cc.who === 2 && cc.all === 2 && cc.come === 5 && !cc.rec, cc);
    // 손을 대자마자 뗀다, 끝은 3초부터
    await toStage(p); const { P } = await stageBox(p); await touch(p, 'touchStart', [[...P(150, 276), 1]]); await p.waitForTimeout(60); await touch(p, 'touchEnd', []); await p.waitForTimeout(150);
    ok('손을 대자마자 떼면 막이 도로 내려오고 녹화를 버린다', await p.evaluate(() => perf.ph === 'ready' && perf.n === 0 && document.querySelector('.cur').style.transform === 'none'));
    await touch(p, 'touchStart', [[...P(150, 276), 1]]); await p.waitForTimeout(100); ok('3초 전에는 [끝]이 잠겨 있다', await p.evaluate(() => document.getElementById('endBtn').disabled && perf.ph === 'rec'));
    await waitAt(p, () => perf.n >= 185); ok('3초가 지나면 [끝]이 열린다', await p.evaluate(() => !document.getElementById('endBtn').disabled)); await touch(p, 'touchEnd', []);
    await p.evaluate(() => { window.__t = perf.n; }); await press(p, '#endBtn'); await waitAt(p, () => G.at !== 'stage'); const rl = await p.evaluate(() => G.rec.length * 2);
    ok('[끝] 뒤 0.5초 더 머문 다음 고르기로', await p.evaluate(() => G.at === 'pick') && rl >= 180 && rl <= 280, rl);
    // 보기 여섯, 다시 보기 두 번까지
    const pk = await p.evaluate(() => ({ opts: [...document.querySelectorAll('.opt')].map(b => +b.dataset.i).sort().join(), a: G.a, order: G.order.join(), script: SETS.base[G.k] ? 1 : 1, view: G.view }));
    ok('첫 공연의 보기는 넷이고 정답이 그 안에 있다', pk.opts.split(',').length === 4 && pk.order.split(',').includes(String(pk.a)) && pk.opts === pk.order.split(',').sort().join(), pk); ok('고르기 차례가 대본의 차례와 다르다', pk.order !== pk.order.split(',').sort().join(), pk.order);
    await press(p, '[data-a=again]'); await press(p, '[data-a=again]'); ok('다시 보기는 두 번까지', await p.evaluate(() => G.view === 3 && !document.querySelector('[data-a=again]')), await p.evaluate(() => G.view));
    ok('화면 오류 없음', !p.err.length, p.err[0]); await p.ctx.close();

    // ================= 5-2. 검수에서 찾은 결함
    const start = async (n, seat, ch, o = {}) => { const q1 = await open(b, crew(n, seat, { 'feet1.learnAt': 5, 'feet1.seen': ['base', 'prop', 'dark', 'one', 'duet'] }), o); await q1.evaluate(ch => { home = false; BASE.begin(ch); }, ch); return q1; };
    const act1 = (p, ok = true, late = 0) => p.evaluate(([ok, late]) => {      // 화면을 거치지 않고 한 막을 셈으로 끝낸다
      const rec = Array.from({ length: 300 }, (_, i) => [130 + i % 40, 276 - i % 50, 170 + i % 60, 250]); G.rec = rec; G.view = 1 + late; G.pick = ok ? G.a : (G.a + 1) % 6; if (G.kind === 'duet') { G.at = 'role'; G.rec2 = rec; } score(); go('open'); }, [ok, late]);
    p = await start(2, 'near', 0, { fast: false }); await drive(p, { stopAt: 'script' });
    ok('대본을 한 번도 안 봤으면 [무대로]가 잠겨 있다', await p.evaluate(() => document.querySelector('[data-a=toStage]').disabled)); await peek(p); ok('한 번 보면 열린다', await p.evaluate(() => !document.querySelector('[data-a=toStage]').disabled)); await press(p, '[data-a=toStage]');
    { const { P } = await stageBox(p), feet = () => p.evaluate(() => perf.kit.pups[0].p.f.map(f => [Math.round(f.x), Math.round(f.y)]));
      await touch(p, 'touchStart', [[...P(136, 250), 1], [...P(164, 250), 2]]); await p.waitForTimeout(500); let f = await feet(); ok('신발을 바로 짚어도 인형이 뜨지 않는다', f.every(v => v[1] >= 249), f);
      await touch(p, 'touchMove', [[...P(136, 250), 1], [...P(200, 130), 2]]); await p.waitForTimeout(400); f = await feet(); ok('들면 신발이 손끝보다 26 위로 간다', Math.abs(f[1][1] - 104) < 4, f); await touch(p, 'touchEnd', []); await p.waitForTimeout(700);
      await touch(p, 'touchStart', [[...P(230, 276), 1]]); await touch(p, 'touchStart', [[...P(230, 276), 1], [...P(290, 276), 2]]); await p.waitForTimeout(500); f = await feet(); ok('한쪽에 두 손가락을 함께 짚어도 다리가 꼬이지 않는다', f[0][0] < f[1][0], f); await touch(p, 'touchEnd', []); }
    ok('끝까지 당겼다 뛰어도 얼굴이 무대 안에 있다', await p.evaluate(() => { const q = newPuppet(150); for (let n = 0; n < 60; n++) step(q, [{ x: 136, y: 364 }, { x: 164, y: 364 }]); let top = 999; for (let n = 0; n < 90; n++) { step(q, [null, null]); top = Math.min(top, q.p?.y ?? q.y); } return top - 58 > 0; }));
    await p.ctx.close();
    // 첫눈을 보다가 화면이 가려졌다 돌아오면 처음부터 다시 보여 준다
    p = await start(2, 'aisle', 0, { fast: false }); await p.evaluate(() => { if (G.at === 'intro') startAct(); G.rec = Array.from({ length: 200 }, (_, i) => [130 + i % 40, 276, 170, 276]); go('pick', { view: 0 }); });
    await press(p, '[data-a=look]'); await p.waitForTimeout(300); await p.evaluate(() => render()); ok('첫눈을 보다 끊기면 다시 처음부터 돈다(첫눈을 잃지 않는다)', await p.evaluate(() => running() === 1 && G.view === 1));
    ok('다시 보기 단추가 발이 있는 아래를 가리지 않는다', await p.evaluate(() => { const a = document.querySelector('.again').getBoundingClientRect(), s = document.getElementById('stage').getBoundingClientRect(); return a.bottom < s.top + s.height * .5; }));
    await p.evaluate(() => { G.lastLine = ''; startAct(); G.r = 0; }); await act1(p, false); ok('틀린 막은 다음에 건너편이 뭐라고 봤는지 알려 준다', await p.evaluate(() => { const e = G.acts.at(-1); return G.lastLine.includes(SETS[e.kind][e.k].s[e.pick]); })); await p.ctx.close();
    // 통로: 녹화 전에 연습할 수 있고, 녹화하면 처음 자리에서 시작한다
    p = await start(2, 'aisle', 0, { fast: false }); await drive(p, { stopAt: 'stage' });
    { const { P } = await stageBox(p); await touch(p, 'touchStart', [[...P(164, 270), 1]]); await touch(p, 'touchMove', [[...P(260, 200), 1]]); await p.waitForTimeout(400); const v = await p.evaluate(() => [perf.kit.pups[0].p.f[1].x, perf.ph, perf.n]); ok('통로에서는 녹화 전에 인형을 만져 연습한다', v[0] > 230 && v[1] === 'ready' && v[2] === 0, v); await touch(p, 'touchEnd', []);
      await press(p, '#recBtn'); ok('녹화를 누르면 인형이 처음 자리로', await p.evaluate(() => perf.ph === 'count' && Math.round(perf.kit.pups[0].p.f[1].x) === 164)); } await p.ctx.close();
    // 넷이 통로로 앉은 한 발 공연: 넷 다 연기한다. 왼발·오른발도 바뀐다
    p = await start(4, 'aisle', 3); const solo = []; await p.evaluate(() => startAct()); for (let i = 0; i < 6; i++) { solo.push(await p.evaluate(() => { const t = V.stage(); return who.find(n => t.includes(`이번 발은 ${n}`)); })); await act1(p); if (i < 5) await p.evaluate(() => A.next()); }
    ok('한 발 공연에서 네 사람이 모두 나선다', new Set(solo).size === 4, solo); await p.ctx.close();
    p = await start(4, 'aisle', 0); const left = []; await p.evaluate(() => startAct()); for (let i = 0; i < 4; i++) { left.push(await p.evaluate(() => V.stage().match(/([가-힣])[은는] 왼발/)?.[1])); await act1(p); await p.evaluate(() => A.next()); }
    ok('같은 편의 왼발·오른발이 막마다 바뀐다', new Set(left).size === 4, left); await p.ctx.close();
    // 3명이 나란히 두 짝: 둘째는 한 사람이고 무대 글도 그 사람만 가리킨다
    p = await start(3, 'near', 4); await p.evaluate(() => { startAct(); G.rec = [[1, 1, 1, 1]]; G.pick = G.a; go('stage'); }); ok('3명 나란히 두 짝의 둘째 무대: 두 사람에게 왼발·오른발을 나눠 주지 않는다', !(await p.evaluate(() => /왼발/.test(app.innerText)))); await p.ctx.close();
    // 사람이 바뀐 채 이어 하기: 어느 화면에서도 빈 이름이 없다
    for (const at of ['open', 'call', 'end', 'last', 'award']) for (const [from, to] of [[4, 2], [2, 4]]) {
      p = await start(from, 'near', at === 'last' ? 4 : 0); await p.evaluate(() => startAct()); await act1(p, false);
      await p.evaluate(at => { if (at === 'award') toAward(); else go(at, { rk: 'base', k: at === 'end' ? 1 : G.k, ls: 'd', li: 0, dn: 1, dr: [[[1, 1, 1, 1]]] }); toHome(); }, at);
      await p.evaluate(to => { roster = ['가', '나', '다', '라'].slice(0, to).map(n => ({ n, on: true })); syncWho(); render(); }, to); await press(p, '[data-a=resume]');
      const t = await p.evaluate(() => ({ t: app.innerText, at: G.at, dn: G.dn, bad: G.S?.flat().some(i => i >= who.length), prize: document.querySelectorAll('.prize').length })); ok(`${at}에서 ${from}명 → ${to}명`, !p.err.length && !/undefined/.test(t.t) && !(t.at === 'script' && t.bad) && (at !== 'award' || t.prize === to) && (at !== 'last' || t.dn === 0), [t, p.err]); await p.ctx.close();
    }
    p = await start(2, 'aisle', 4); await p.evaluate(() => { who = ['세모', '네모']; go('last', { ls: 'd', dn: 0, dr: [] }); }); ok('마지막 춤 글의 조사(세모가)', await p.evaluate(() => /세모가 두 짝을/.test(app.innerText)), await p.evaluate(() => app.innerText)); await p.ctx.close();
    // 가장 긴 공개 화면과 저장 크기: 막이 다 차고, 틀리고, 두 줄 제목이어도 단추가 보인다
    for (const [n, seat, ch, h] of [[2, 'near', 0, 640], [2, 'near', 4, 640], [3, 'near', 1, 640], [2, 'near', 0, 568]]) { p = await start(n, seat, ch, { h }); await p.evaluate(() => { startAct(); G.come = 21; let best = 0; for (const [k, g] of SETS[G.kind].entries()) g.s.forEach((s, i) => { const l = String(G.kind === 'duet' ? s[0] : s).length; if (l > best) { best = l; G.k = k; G.a = i; } }); }); await act1(p, false);
      const v = await p.evaluate(() => [Math.round(document.querySelector('[data-a=next]').getBoundingClientRect().bottom), innerHeight]); ok(`긴 공개 화면에서도 [다음 막]이 보인다(${n}명 ${ch + 1}공연, 높이 ${h})`, v[0] <= v[1], v); await shot(p, `open-long${ch}-${h}`);
      if (ch === 0 && h === 640) { await p.evaluate(() => { while (G.acts.length < 9) G.acts.push({ ...G.acts[0] }); save('game', G); }); const kb = await p.evaluate(() => JSON.stringify(localStorage).length / 1024); ok('녹화가 다 차도 저장은 200KB 아래이고 정말 적힌다', kb < 200 && await p.evaluate(() => load('game').acts.length === 9), kb); } await p.ctx.close(); }

    // ================= 6. 60초 가만히
    const wait = 61000 - (Date.now() - idle[0].t); if (wait > 0) { console.log(`60초 가만히 기다림 ${Math.ceil(wait / 1000)}초`); await new Promise(r => setTimeout(r, wait)); }
    for (const d of idle) { const now = { at: await d.p.evaluate(() => [G && G.at, home]), raf: await d.p.evaluate(() => window.__raf), run: await d.p.evaluate(() => running()) }; ok(`${d.label}: 60초 동안 화면이 안 넘어가고 rAF가 돌지 않는다`, JSON.stringify(now.at) === JSON.stringify(d.at) && now.raf === d.raf && now.run === 0, [d.at, now]); ok(`${d.label}: 오류 없음`, !d.p.err.length, d.p.err[0]); await d.p.ctx.close(); }
  } finally { await b.close(); }
  console.log(bad ? `실패 ${bad} / ${total}` : `모두 통과 ${total}`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
const FLOOR_ = 250;
