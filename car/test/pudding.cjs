// 「강아지가 먹었어!」 시험: design4.md 5-11 합격 기준과 3절 공통 합격 기준, 그리고 누가 먹었는지가 새지 않는지.
// 실행: PLAYWRIGHT=<경로> node car/test/pudding.cjs [그림 폴더]      QUICK=1 이면 핵심만(판 셋, 기다림을 줄임)
// 손가락은 CDP Input.dispatchTouchEvent(꾹 누른 채 다른 손가락으로 톡). 여러 판은 푸딩 씹는 시간(900ms)만 줄여 돌리고, 0.9초 규칙은 따로 진짜 시간으로 본다.
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), fs = require('fs'), os = require('os'), path = require('path');
const SRC = path.resolve(__dirname, '..'), SHOTS = process.argv[2], QUICK = !!process.env.QUICK, T0 = Date.now();
const D = require(path.join(SRC, 'pudding/data.js'));
let bad = 0; const ok = (t, v, x = '') => { console.log(v ? '통과' : '실패', t, v ? '' : x); if (!v) bad++; };
const same = (t, a, b) => ok(t, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
const rd = f => fs.readFileSync(path.join(SRC, f), 'utf8'), wait = ms => new Promise(r => setTimeout(r, ms)), ri = n => Math.floor(Math.random() * n), pickOne = l => l[ri(l.length)];

// ---- 시험 대상: build.py와 같은 순서(data, common, quiet, game)로 붙인다. 글꼴은 시험에 필요 없어 뺀다
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pudding-'));
fs.writeFileSync(path.join(dir, 'index.html'), rd('pudding/page.html').replace('/*FONTS*/', '').replace('/*QUIET*/', () => rd('quiet.css')).replace('/*SCRIPTS*/', () => ['pudding/data.js', 'common.js', 'quiet.js', 'pudding/game.js'].map(rd).join('\n')));
const URL = 'file://' + path.join(dir, 'index.html'), NAMES = ['첫째', '둘째', '셋째', '넷째'], shot = (p, n) => SHOTS && p.screenshot({ path: `${SHOTS}/pudding-${n}.png` });

// o.fast: 씹는 시간을 줄인다. o.names, o.door(1이면 톡 눌러 여닫기)
async function open(b, n = 3, seat = 'near', o = {}) {
  const c = await b.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, deviceScaleFactor: SHOTS ? 2 : 1 }), p = await c.newPage(); p.err = [];
  p.on('pageerror', e => p.err.push(e.message));
  const ns = o.names || NAMES.slice(0, n);
  await p.addInitScript(([n, seat, ns, o]) => {
    window.__raf = 0; const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => { window.__raf++; return raf(f); };
    try { Object.defineProperty(window, 'speechSynthesis', { value: undefined }); } catch {}
    if (o.fast) { const st = window.setTimeout; window.setTimeout = (f, ms, ...a) => st(f, ms === 900 || ms >= 1500 && ms <= 4200 ? 40 : ms, ...a); }
    if (!localStorage.getItem('car.all')) { localStorage.setItem('car.all', JSON.stringify(ns.map(x => ({ n: x, on: true })))); localStorage.setItem('car.who', JSON.stringify(ns)); localStorage.setItem('car.seat', JSON.stringify({ [n]: seat })); if (o.door) localStorage.setItem('pudding1.door', '1'); }
  }, [n, seat, ns, o]);
  await p.goto(URL); p.ctx = c; p.cdp = await c.newCDPSession(p); return p;
}
const st = (p, f, a) => p.evaluate(f, a), press = (p, sel) => p.evaluate(sel => { last = -1e9; document.querySelector(sel).click(); }, sel);
const pressOn = async (p, sel) => { await p.waitForSelector(sel + ':not([disabled])'); await press(p, sel); };      // 밝히는 장면의 단추는 다 나온 뒤에 켜진다
const touch = (p, type, pts) => p.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
const lift = p => touch(p, 'touchEnd', []).catch(() => {});
const ctr = (p, sel) => p.evaluate(sel => { const r = document.querySelector(sel)?.getBoundingClientRect(); return r && [r.x + r.width / 2, r.y + r.height / 2]; }, sel);
const begin = (p, ch = 0) => p.evaluate(ch => { last = -1e9; BASE.begin(ch); }, ch);
const txt = p => st(p, () => app.innerText), at = p => st(p, () => G.at);
const noBraces = p => st(p, () => !/[{}]|undefined|NaN|null/.test(app.innerText));
const seenN = p => st(p, () => { const m = /푸딩 (\d+)개/.exec($('bt')?.innerText || ''); return m ? +m[1] : (/텅 비었다/.test($('bt')?.innerText || '') ? 0 : null); });

// 문 앞에서 want개를 먹는다(꾹 누른 채 다른 손가락으로 톡. o.door면 톡으로 열고 톡으로 닫는다). gold면 손님 푸딩도. 진짜 시간이면 씹는 0.9초를 기다린다
async function eat(p, want, o = {}) {
  const g = await ctr(p, '#grip'); let saw = null, done = 0, tookGold = 0;
  if (o.door) { await p.evaluate(() => { last = -1e9; }); await p.tap('#grip'); } else await touch(p, 'touchStart', [[g[0], g[1], 1]]);
  await p.waitForSelector('#fr.on'); saw = await seenN(p);
  const hold = [[g[0], g[1], 1]], tapAt = async (c) => { if (o.door) await touch(p, 'touchStart', [[c[0], c[1], 2]]).then(() => touch(p, 'touchEnd', [[c[0], c[1], 2]])); else { await touch(p, 'touchStart', [...hold, [c[0], c[1], 2]]); await touch(p, 'touchEnd', [[c[0], c[1], 2]]); } };
  const next = sel => p.evaluate(sel => { const b = document.querySelector(sel); if (!b) return null; const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, sel);
  if (o.gold) { const c = await next('.pd.gd:not(.eat)'); if (c) { await tapAt(c); tookGold = 1; await wait(o.fast ? 80 : 980); } }
  for (let i = 0; i < want; i++) { const c = await next('.pd:not(.gd):not(.eat)'); if (!c) break; await tapAt(c); done++; await wait(o.fast ? 80 : 980); }
  await o.beforeRelease?.();
  if (o.door) { await p.evaluate(() => { last = -1e9; }); await p.tap('#grip'); await p.waitForSelector('#fr:not(.on)'); } else { await lift(p); await p.waitForSelector('#fr:not(.on)'); }
  return { saw, done, gold: tookGold };
}
// 푸딩을 누르는 곳(냉장고 속 푸딩)은 닫힌 문에는 없다
const closedClean = p => st(p, () => !document.querySelector('.pd') && !/푸딩 \d+개|하나\. 약속|두 개째|세 개째|안 먹었다|톡 누르면|텅 비었/.test($('bt').innerText) && !document.getElementById('fr').classList.contains('on'));

// ---- 한 밤을 화면만으로 끝까지 한다. 본 수·말판·셈·밝혀진 것을 독립적으로 다시 계산해 견준다. 기록을 돌려준다
async function night(p, o = {}) {
  const g = await st(p, () => ({ n: who.length, ord: [...G.ord], t: G.t, plan: { ...SEC.plan }, last: lastN(), night: G.night, seat: G.seat, ch: G.ch })), n = g.n, rec = { eat: [], saw: [], gold: -1, crossings: 0, names: await st(p, () => [...who]) };
  let left = n + 4, goldLeft = g.t === 'gold', dog = 0, dogGold = 0;
  for (let k = 0; k < n; k++) {
    if (k === g.plan.gap) { dog = Math.min(g.plan.want, left); left -= dog; if (g.plan.gold && goldLeft) { goldLeft = false; dogGold = 1; } }
    same(`밤${g.night + 1} ${k + 1}번째 사람 차례`, await st(p, () => [G.at, G.k]), ['open', k]);
    if (k === 0 && g.night === 0) ok('닫힌 문에는 푸딩 수도 먹은 수도 없다', await closedClean(p));
    const hand = await st(p, () => document.querySelector('.hand') != null); if (hand) rec.crossings++;
    if (hand || (k === 0 && g.night === 0)) ok(`문 앞 화면이 들어오고 큰 단추가 보인다(${n}명${hand ? ' 건네기 줄' : ''})`, await fits(p));
    const avail = left, want = o.eats ? o.eats[k] : pickOne([0, 1, 1, 1, 1, 2, 3]), wantGold = goldLeft && (o.gold ? o.gold[k] : ri(3) === 0);
    const r = await eat(p, want, { fast: o.fast, door: o.door, gold: wantGold });
    ok(`본 수: 처음 수에서 앞사람이 먹은 것과 뭉치가 먹은 것을 뺀 값 (${n}명 밤${g.night + 1} ${k + 1}번째)`, r.saw === left, `${r.saw} ≠ ${left}`);
    const got = Math.min(want, avail); ok('먹은 수가 누른 수와 같다', r.done === got && (await st(p, () => SEC.ate)) === got, `${r.done} ${got}`);
    rec.saw.push(left); rec.eat.push(got); left -= got; if (r.gold) { rec.gold = g.ord[k]; goldLeft = false; }
    ok('손을 떼면 닫힌 문에 비밀이 없다', await closedClean(p));
    if (!(await st(p, () => $('nx').disabled))) await press(p, '#nx'); else ok('떼고 나면 [주기]가 켜져 있다', false);
  }
  rec.left = left; rec.dog = dog; rec.dogGold = dogGold; rec.by = []; g.ord.forEach((i, k) => { rec.by[i] = rec.eat[k]; });
  const ptsBefore = await st(p, () => [...G.pts]);
  // 아침
  await wait(60); same('아침 화면', await at(p), 'dawn'); same('아침 수(DOM)', await st(p, () => +/푸딩 (\d+)개/.exec($('app').querySelector('h2').innerText)[1]), left);
  const calm = left >= 4 && !(rec.gold >= 0 || dogGold); rec.calm = calm; rec.pick = null;
  ok('아침 화면의 냉장고에는 흐린 빈 자리가 모자란 만큼만', await st(p, ([l]) => document.querySelectorAll('.morn .pd.no').length === Math.max(0, 4 - l), [left]));
  await shot(p, `dawn-${n}`);
  ok('아침 화면에 누가 몇 개 먹었는지(밤에 있었던 일)가 없다', await st(p, () => !/배를|보고 \d+개|먹음|뻥/.test(app.innerText)));
  if (calm) { await press(p, '[data-a=calm]'); } else {
    await press(p, '[data-a=tosay]'); same('말판은 비어서 시작한다', await st(p, () => [G.at, document.querySelectorAll('.nums .on').length, G.say.slice(1).every(x => x == null)]), ['say', 0, true]);
    ok('말판에서 잠그기는 다 고르기 전에 꺼져 있다', await st(p, () => document.querySelector('[data-a=lock]').disabled));
    ok('첫 사람에게는 묻지 않고 처음 수가 적혀 있다', await st(p, ([c]) => document.querySelectorAll('.nums').length === c && /처음에 \d+개/.test(app.innerText), [n - 1]));
    rec.wide = await st(p, () => document.documentElement.scrollWidth > innerWidth); ok('가로로 넘치지 않는다(말판)', !rec.wide);
    rec.say = [n + 4]; await shot(p, `say-${n}`); if (g.night === 0) ok(`말판 화면(처음 한 번 말풍선 포함)이 들어온다(${n}명)`, await fits(p));
    for (let k = 1; k < n; k++) { const v = o.say ? o.say[k] : ri(3) === 0 ? ri(n + 5) : rec.saw[k]; rec.say[k] = v; if (ri(4) === 0) { const w = ri(n + 5); await press(p, `[data-a=num][data-i="${k * 20 + w}"]`); } await press(p, `[data-a=num][data-i="${k * 20 + v}"]`); }
    for (let k = 0; k < n; k++) { const d = rec.say[k] - (k + 1 < n ? rec.say[k + 1] : left), want = d < 0 ? '늘었다고요' : `${'▼'.repeat(d)} ${rec.names[g.ord[k]]} 때 ${d}개 사라짐`.trim(); ok(`말판 ${k + 1}번째 줄: ${want.slice(0, 12)}`, (await st(p, k => document.querySelectorAll('.dr')[k].innerText, k)).includes(want), await st(p, k => document.querySelectorAll('.dr')[k].innerText, k)); }
    await press(p, '[data-a=lock]');
    if (g.t === 'tell') { same('냉장고가 일러바친다', await at(p), 'told'); const t = await txt(p), tk = await st(p, () => G.told); ok('일러바친 수가 진짜 본 수', tk === -1 ? /뭉치/.test(t) && (dog ? /왔다 갔어/ : /쿨쿨/).test(t) : t.includes(`${rec.names[g.ord[tk]]}`) && t.includes(`${rec.saw[tk]}개였어`), t); await shot(p, `told-${n}`); await press(p, '[data-a=topoint]'); }
    same('가리키기 화면', await at(p), 'point'); await shot(p, `point-${n}`);
    ok('가리키기에는 누구 배도 보이지 않는다', await st(p, () => !/배를 열어|푸딩 \d+개/.test(app.innerText)));
    if (n === 2) { const a = o.pick?.[0] ?? pickOne([1, 'dog']), c = o.pick?.[1] ?? pickOne([0, 'dog']); rec.pick = [a, c]; await press(p, `[data-a=acc][data-i="${a === 'dog' ? 9 : a}"]`); same('둘째 가리키기', await st(p, () => G.picks.length), 1); await press(p, `[data-a=acc][data-i="${c === 'dog' ? 9 : c}"]`); }
    else { const pk = o.pick ?? pickOne([...Array(n).keys(), 'dog', null]); rec.pick = pk; await press(p, `[data-a=acc][data-i="${pk === 'dog' ? 9 : pk === null ? 8 : pk}"]`); }
  }
  // 배 → 밝혀진 뒤
  if (!calm) {
    same('배 화면', await at(p), 'belly'); ok('열기 전에는 배 속 푸딩이 없다', await st(p, () => !document.querySelector('.inb') && !/처음|보고 \d+개/.test(app.innerText))); await shot(p, `belly0-${n}`);
    if (await st(p, () => document.querySelector('[data-a=reveal]') != null)) { await press(p, '[data-a=reveal]'); if (SHOTS) { await wait(1300); await shot(p, `belly-mid-${n}`); await wait(1500); } else await wait(2300); await shot(p, `belly-${n}`); }
    await pressOn(p, '[data-a=night]');
  } else { await wait(300); }
  same('밤에 있었던 일 화면', await at(p), 'replay'); if (SHOTS) { await wait(1300); await shot(p, `replay-mid-${n}`); await wait(3200); } await shot(p, `replay-${n}`);
  const t = await txt(p); g.ord.forEach((i, k) => { ok(`밤에 있었던 일: ${rec.names[i]} ${rec.saw[k]}개 보고 ${rec.eat[k]}개 먹음`, t.includes(`${rec.saw[k]}개 보고 ${rec.eat[k]}개 먹음`), t); });
  ok('뭉치 줄', dog ? t.includes(`뭉치: ${dog}개 냠냠`) : t.includes('뭉치: 쿨쿨'));
  if (rec.say) { const lies = rec.say.filter((v, k) => v !== rec.saw[k]).length; same('뻥 표시 수', await st(p, () => document.querySelectorAll('.lie').length), lies); }
  // 점수: 판정을 독립적으로 다시 계산해 G.pts와 견준다
  const exp = await st(p, ([rec, last, calm]) => judge({ ate: rec.by, gold: rec.gold, pick: calm ? 'calm' : rec.pick, last }).got, [{ by: rec.by, eat: rec.eat, gold: rec.gold, pick: rec.pick }, g.last, calm]);
  rec.pts = await st(p, () => [...G.pts]); rec.got = await st(p, () => [...SEC.res.got]); same('오늘 얻은 점수가 판정과 같다', rec.got, exp); same('점수는 얻은 만큼 늘었다', rec.pts, ptsBefore.map((x, i) => x + exp[i]));
  ok('화면이 360×640 안에 들어오고 큰 단추가 보인다', await fits(p)); ok('글에 {, undefined, NaN이 없다', await noBraces(p));
  await pressOn(p, '[data-a=next]'); return rec;
}
const fits = async p => { await wait(420); return st(p, () => document.documentElement.scrollHeight <= innerHeight + 1 && [...document.querySelectorAll('button.go')].every(b => { const r = b.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1; })); };

// 한 판을 끝까지
async function game(b, n, seat, ch, o = {}) {
  const p = await open(b, n, seat, { fast: 1, names: o.names, door: o.door }), tag = `${n}명 ${seat} 이야기${ch + 1}${o.door ? ' 톡여닫기' : ''}`, pts = [], crossings = [];
  await begin(p, ch); const N = await st(p, () => nightsOf(who.length));
  const dogAtNight = [];
  for (let i = 0; i < N; i++) { const r = await night(p, { fast: 1, door: o.door }); crossings.push(r.crossings); dogAtNight.push(r.dog + r.dogGold); if (r.pts) pts.push(r.pts); if (i < N - 1) same(`${tag}: 다음 밤 화면`, await at(p), 'open'); }
  same(`${tag}: ${N}밤 뒤 끝 화면`, await at(p), 'end');
  same(`${tag}: 통로 건네기 줄은 밤마다 ${seat === 'aisle' ? 1 : 0}번`, crossings, Array(N).fill(seat === 'aisle' ? 1 : 0));
  ok(`${tag}: 끝 화면의 승자·뭉치 막대`, await st(p, () => { const m = Math.max(...G.pts); return document.querySelectorAll('.bars > div').length === who.length + 1 && /승!|비겼다/.test(app.querySelector('.win-head').innerText) && (G.pts.filter(x => x === m).length > 1 || app.querySelector('.win-head').innerText.includes(who[G.pts.indexOf(m)])); }));
  await shot(p, `end-${n}`); ok(`${tag}: 끝 화면이 들어오고 글이 멀쩡하다`, await fits(p) && await noBraces(p));
  await press(p, '[data-a=award]'); same(`${tag}: 상 화면`, await at(p), 'award'); await shot(p, `award-${n}`);
  const pr = await st(p, () => G.prize.map(x => x.name)); ok(`${tag}: 상은 사람마다 하나, 서로 다르다`, pr.length === n && new Set(pr).size === n, pr.join());
  ok(`${tag}: 상 화면이 들어온다`, await fits(p) && await noBraces(p)); ok(`${tag}: 오류 없음`, !p.err.length, p.err.join('|'));
  await p.ctx.close();
}

(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
  try {
    // ---- 손을 안 댄 동안(2-9.6): 화면이 안 넘어가고 rAF가 안 돈다. 어둡게 해도 읽힌다. 다른 시험과 함께 돌린다
    const jobs = [];
    const idle = (async () => {
      const p = await open(b, 3, 'near'); await p.waitForTimeout(500); const r0 = await st(p, () => __raf); await begin(p, 0); await wait(QUICK ? 8000 : 60000);
      ok('손을 안 댄 동안 화면이 안 넘어가고 rAF가 안 돈다', await st(p, () => G.at === 'open' && G.k === 0 && running() === 0) && await st(p, () => __raf) - r0 <= 4, `rAF ${await st(p, () => __raf) - r0}`);
      await p.evaluate(() => { save('dim', true); setDim(true); render(); }); ok('어둡게 해도 글이 들어온다', await fits(p)); ok('idle 쪽에 오류가 없다', !p.err.length, p.err.join('|')); await p.ctx.close();
    })();

    // ---- 0. 자료의 셈(5-2 표): 판정·말판·한 밤의 합계
    const J = D.judge, ate = [1, 3, 1];
    same('잡았다: 더 먹은 사람이 모두 뱉는다(공범도)', J({ ate: [3, 2, 1], pick: 0 }).spit, [0, 1]); same('억울: 가리켜진 사람 +2, 더 먹은 사람은 그대로', J({ ate, pick: 0 }).got, [3, 3, 1]);
    same('뭉치를 맞혔다: 모두 +1', J({ ate: [1, 1, 1], pick: 'dog' }).got, [2, 2, 2]); same('뭉치 탓이 통했다: 그대로', J({ ate, pick: 'dog' }).got, [1, 3, 1]); same('갈렸다', J({ ate, pick: null }).kind, 'split');
    same('마지막 밤은 먹은 것만 2배, 사과와 덤은 그대로', J({ ate: [1, 3, 1], pick: 0, last: true }).got, [4, 6, 2]); same('둘이면 가리켜진 사람만 뱉는다', J({ ate: [1, 3], pick: [1, 'dog'] }).spit, [1]);
    same('손님 푸딩은 하나만 먹어도 범인', J({ ate: [1, 1, 1], gold: 2, pick: 2 }).spit, [2]); same('모자라지 않은 밤은 모두 +1', J({ ate: [0, 2, 1], pick: 'calm' }).got, [1, 3, 2]);
    same('말판의 사라진 수', D.dropsOf(3, [7, 5, 4], 2), [2, 1, 2]); same('밤 수', [2, 3, 4].map(D.nightsOf), [4, 3, 4]);
    for (const n of [2, 3, 4]) for (let i = 0; i < 2000; i++) { const pl = D.dogPlan(n, Math.random), eat = []; let lf = n + 4; for (let k = 0; k < n; k++) { if (k === pl.gap) lf -= Math.min(pl.want, lf); const e = Math.min(ri(4), lf); eat.push(e); lf -= e; } const s = D.nightSum(n, pl, eat); if (s.saw.length !== n || s.saw.some((v, k) => k && v > s.saw[k - 1]) || s.left < 0) { ok('한 밤의 합계 1000번', false, JSON.stringify({ pl, eat, s })); break; } }
    ok('소리 내는 코드가 없다', !/speechSynthesis\.speak|AudioContext|new Audio|SpeechSynthesisUtterance/.test(rd('pudding/game.js') + rd('pudding/data.js')));

    // ---- 1. 첫 화면 → 큰 단추 → 닫힌 문. 규칙 화면이 없다
    jobs.push(async () => {
    let p = await open(b, 3, 'near'); await shot(p, 'home');
    ok('빈 저장에서 상자 → 규칙 화면 없이 놀이(RULES 없음)', await st(p, () => Object.keys(RULES).length === 0 && home && document.querySelector('.go[data-a=begin]') != null));
    ok('첫 화면에 이름표·자리·장난감', await st(p, () => document.querySelectorAll('.nmtag').length >= 3 && document.querySelector('.toyf') != null && document.querySelector('[data-a=seat]') != null));
    await p.evaluate(() => { last = -1e9; }); await p.tap('.go[data-a=begin]');
    same('단추 한 번에 닫힌 문(규칙 화면 없음)', await st(p, () => [G.at, !/새 규칙|알겠어요/.test(app.innerText)]), ['open', true]); await shot(p, 'open');
    ok('손대기 전의 글은 두 문장을 안 넘는다', await st(p, () => { const t = [app.querySelector('.goal-line').innerText, $('bt').innerText, app.querySelector('.nt').innerText]; return t.join(' ').split(/[.!?]/).filter(s => s.trim()).length <= 6; }));
    // 5-11 1·2: 두 손가락으로 0~3개. 넷째는 안 눌린다. 0.9초 안의 둘째 톡은 안 먹는다(진짜 시간)
    const g = await ctr(p, '#grip'); await touch(p, 'touchStart', [[g[0], g[1], 1]]); await p.waitForSelector('#fr.on'); await shot(p, 'open-held');
    ok('꾹 누르면 냉장고가 열리고 푸딩 수와 먹는 법이 보인다', await st(p, () => document.querySelectorAll('.pd').length === 7 && /푸딩 7개/.test($('bt').innerText) && /톡 누르면 먹어요/.test($('bt').innerText)));
    const fix = await st(p, () => { SEC.plan = { gap: 1, want: 0, gold: 0 }; sync(); return G.seat; });
    let c = await p.evaluate(() => { const r = document.querySelector('.pd').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    await touch(p, 'touchStart', [[g[0], g[1], 1], [c[0], c[1], 2]]); await touch(p, 'touchEnd', [[c[0], c[1], 2]]);
    const c2 = await p.evaluate(() => { const r = document.querySelectorAll('.pd:not(.eat)')[0].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    await wait(300); await touch(p, 'touchStart', [[g[0], g[1], 1], [c2[0], c2[1], 2]]); await touch(p, 'touchEnd', [[c2[0], c2[1], 2]]);
    same('0.9초 안의 둘째 톡은 안 먹는다', await st(p, () => SEC.ate), 1); ok('먹으면 안내 글이 바뀐다', /하나\. 약속한 만큼/.test(await st(p, () => $('bt').innerText)));
    await wait(800); for (let i = 0; i < 3; i++) { const cc = await p.evaluate(() => { const r = document.querySelector('.pd:not(.eat)').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await touch(p, 'touchStart', [[g[0], g[1], 1], [cc[0], cc[1], 2]]); await touch(p, 'touchEnd', [[cc[0], cc[1], 2]]); await wait(1000); }
    same('넷째는 안 눌린다(세 개까지)', await st(p, () => SEC.ate), 3); ok('세 개째 안내 글', /세 개째/.test(await st(p, () => $('bt').innerText))); await shot(p, 'open-ate3');
    await touch(p, 'touchMove', [[g[0] + 90, g[1] - 70, 1]]); await wait(100); ok('누른 손가락이 손잡이 밖으로 미끄러져도 문은 열려 있다', await st(p, () => $('fr').classList.contains('on')));
    await lift(p); await p.waitForSelector('#fr:not(.on)'); ok('떼면 바로 닫히고 비밀이 사라진다', await closedClean(p));
    same('안 잡은 채 톡하면 아무것도 안 먹는다', await st(p, () => { document.querySelector('#fr').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return SEC.ate; }), 3);
    ok('새로 고쳐도 먹은 것은 되돌아가지 않는다(이어서 하기)', await (async () => { await p.reload(); await p.evaluate(() => { last = -1e9; }); await p.tap('[data-a=resume]'); return st(p, () => [G.at, SEC.ate, G.seen1]).then(v => JSON.stringify(v) === '["open",3,1]'); })());
    await p.ctx.close();
    });

    jobs.push(async () => {      // 손가락이 미끄러져 씹는 도중에 뗐다: 먹은 것은 그대로, 문만 닫히고, 다시 잡으면 이어 먹는다
      const p = await open(b, 3, 'near'); await begin(p, 0); await p.evaluate(() => { SEC.plan = { gap: 1, want: 0, gold: 0 }; sync(); });
      const g = await ctr(p, '#grip'); await touch(p, 'touchStart', [[g[0], g[1], 1]]); await p.waitForSelector('#fr.on');
      const c = await ctr(p, '.pd'); await touch(p, 'touchStart', [[g[0], g[1], 1], [c[0], c[1], 2]]); await touch(p, 'touchEnd', [[c[0], c[1], 2]]); await wait(250); await lift(p); await p.waitForSelector('#fr:not(.on)'); await wait(900);
      same('씹는 도중에 떼도 먹은 것은 그대로, 문은 닫혔다', await st(p, () => [SEC.ate, document.querySelector('.pd') == null]), [1, true]); await touch(p, 'touchStart', [[g[0], g[1], 1]]); await p.waitForSelector('#fr.on');
      same('다시 잡으면 남은 푸딩이 6개', await st(p, () => document.querySelectorAll('.pd').length), 6); await lift(p); ok('오류 없음(씹는 도중 뗌)', !p.err.length, p.err.join('|')); await p.ctx.close();
    });

    // ---- 2. 새지 않는가: 같은 밤에 사람 하나만 다르게 먹는다(0개와 3개). 화면·저장·바뀌는 모양이 같아야 한다
    jobs.push(async () => {
    const trace = async eatN => {
      const p = await open(b, 3, 'near', { fast: 1 }); await begin(p, 0); await p.evaluate(() => { SEC.plan = { gap: 2, want: 0, gold: 0 }; SEC.slots = [0, 1, 2, 3, 4, 5, 6, 7]; G.sx = seal(SEC); save('game', G); G.seen1 = 0; render(); });
      const t1 = Date.now(), before = await st(p, () => app.innerHTML.replace(/ disabled=""/, ''));
      await eat(p, eatN, { fast: 1, beforeRelease: () => p.evaluate(() => { window.__m = []; new MutationObserver(ms => { for (const m of ms) __m.push([m.type, m.target.id || m.target.className || m.target.nodeName, m.attributeName || '', m.addedNodes.length, m.removedNodes.length]); }).observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true }); }) });
      await wait(150); const after = await st(p, () => app.innerHTML.replace(/ disabled=""/, '')), ms = await st(p, () => JSON.stringify(__m));
      const stored = await st(p, () => JSON.parse(localStorage.getItem('pudding1.game'))), enabled = await st(p, () => !$('nx').disabled);
      await press(p, '#nx'); const nextHtml = await st(p, () => app.innerHTML.replace(/ disabled=""/, '')), stored2 = await st(p, () => JSON.parse(localStorage.getItem('pudding1.game'))), sx = stored.sx.length;
      const out = { before, after, nextHtml, stored, stored2, sx, enabled, ms, len2: stored2.sx.length }; await p.ctx.close(); return out;
    };
    const A0 = await trace(0), A3 = await trace(3);
    ok('떼고 난 화면 DOM이 0개 먹었을 때와 3개 먹었을 때 글자 그대로 같다', A0.after === A3.after, '다르다'); ok('떼고 난 화면이 열기 전과 같다', A0.before === A0.after && A3.before === A3.after);
    ok('다음 사람의 닫힌 문 DOM도 같다', A0.nextHtml === A3.nextHtml);
    const strip = o => { const { sx, key, ...r } = o; return r; };
    same('저장된 판은 봉한 덩이(sx)만 다르고 나머지가 같다', strip(A0.stored), strip(A3.stored)); same('다음 사람 차례의 저장도 같다', strip(A0.stored2), strip(A3.stored2));
    ok('봉한 덩이 길이가 늘 같다', A0.sx === A3.sx && A0.len2 === A3.len2 && A0.sx === A0.len2, `${A0.sx} ${A3.sx} ${A0.len2}`);
    ok('저장에 먹은 수·손님 푸딩·문 시간·뭉치 계획이 글자로 없다', !/"(eat|ate|took|gold|dur|sec|sum|plan|by|res|gone|left)"/.test(JSON.stringify(A3.stored) + JSON.stringify(A3.stored2)));
    ok('뗀 뒤 다음으로 넘어가는 단추가 바로 켜진다(0개든 3개든)', A0.enabled && A3.enabled); ok('뗀 뒤 DOM이 바뀌는 모양(무엇이 몇 번 바뀌나)이 0개든 3개든 같다', A0.ms === A3.ms, A0.ms + ' | ' + A3.ms);
    });

    // ---- 3. 톡으로 여닫는 다른 길: 손가락 하나로 된다
    jobs.push(async () => {
    let p = await open(b, 3, 'near', { fast: 1, door: 1 }); await begin(p, 0);
    ok('톡 여닫기: 열기 전에는 닫힌 문', await closedClean(p) && /톡 누르면 문이 열려요/.test(await txt(p)));
    await p.evaluate(() => { last = -1e9; }); await p.tap('#grip'); await p.waitForSelector('#fr.on');
    ok('톡 여닫기: 열면 [주기]가 꺼진다(문을 닫아야 넘긴다)', await st(p, () => $('nx').disabled && document.querySelectorAll('.pd').length === 7)); await shot(p, 'open-latch');
    const c3 = await p.evaluate(() => { const r = document.querySelector('.pd').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await touch(p, 'touchStart', [[c3[0], c3[1], 2]]); await touch(p, 'touchEnd', [[c3[0], c3[1], 2]]); await wait(120);
    same('톡 여닫기: 손가락 하나로 먹는다', await st(p, () => SEC.ate), 1); await p.evaluate(() => { last = -1e9; }); await p.tap('#grip'); await p.waitForSelector('#fr:not(.on)');
    ok('톡 여닫기: 닫으면 비밀이 사라지고 [주기]가 켜진다', await closedClean(p) && await st(p, () => !$('nx').disabled)); await p.ctx.close();
    });

    jobs.push(() => game(b, 3, 'near', 3, { door: 1 }));

    // ---- 4. 여러 판: 사람 수 × 자리 × 이야기. 처음부터 끝까지 화면만으로
    const combos = QUICK ? [[3, 'near', 3], [2, 'near', 1], [4, 'aisle', 2]] : [[4, 'aisle', 0], [3, 'aisle', 3], [4, 'near', 1], [3, 'near', 2], [2, 'aisle', 1], [2, 'near', 0]];
    for (const c of combos) jobs.push(() => game(b, ...c));

    // ---- 5. 정해 놓은 밤: 푸딩 수가 모자란 밤, 착한 밤, 손님 푸딩, 냉장고, 둘의 가리키기
    const forced = async (n, ch, patch, o, check) => {
      const p = await open(b, n, 'near', { fast: 1 }); await begin(p, ch); if (patch) await p.evaluate(patch); const r = await night(p, { fast: 1, ...o }); await check?.(p, r); ok('오류 없음(정한 밤)', !p.err.length, p.err.join('|')); await p.ctx.close(); return r;
    };
    jobs.push(() => forced(3, 0, () => { SEC.plan = { gap: 1, want: 2, gold: 0 }; sync(); }, { eats: [3, 0, 1], pick: 0 }, async (p, r) => ok('셋을 먹은 사람을 가리키면 잡는다', r.got[0] === 0 && r.got[2] === 1 + 0 && r.got[1] === 0, JSON.stringify(r.got))));
    jobs.push(() => forced(3, 0, () => { SEC.plan = { gap: 1, want: 0, gold: 0 }; sync(); }, { eats: [1, 1, 1] }, (p, r) => ok('모두 하나씩이면 착한 밤(말판 없이 밤에 있었던 일로)', r.calm && r.got.every(x => x === 2), JSON.stringify(r.got))));
    jobs.push(() => forced(3, 0, () => { SEC.plan = { gap: 1, want: 0, gold: 0 }; sync(); }, { eats: [0, 3, 0] }, (p, r) => ok('안 먹은 덕에 모자라지 않아도 “그런데… 사실은”', r.calm, '')));
    jobs.push(() => forced(3, 2, () => { G.t = 'gold'; SEC.goldOn = 1; SEC.plan = { gap: 1, want: 0, gold: 0 }; sync(); render(); }, { eats: [1, 1, 1], gold: [false, true, false], pick: 1 }, (p, r) => ok('손님 푸딩을 먹은 사람은 하나만 먹어도 걸려 뱉는다', r.gold === 1 && r.got[1] === 0, JSON.stringify(r))));
    jobs.push(() => forced(4, 2, () => { G.t = 'gold'; SEC.goldOn = 1; SEC.plan = { gap: 2, want: 1, gold: 1 }; sync(); render(); }, { eats: [1, 1, 1, 1], gold: [false, false, false, false], pick: 'dog' }, (p, r) => ok('뭉치가 손님 푸딩을 먹는다(먹은 사람이 없을 때)', r.dogGold === 1, JSON.stringify(r))));
    jobs.push(() => forced(3, 1, () => { G.t = 'tell'; sync(); render(); }, { eats: [1, 2, 1], say: [7, 5, 4], pick: null }, undefined));
    jobs.push(() => forced(2, 0, () => { SEC.plan = { gap: 1, want: 1, gold: 0 }; sync(); }, { eats: [3, 1], pick: [1, 0] }, (p, r) => ok('둘이 서로 가리키면 저마다 따로 푼다(더 먹은 쪽만 뱉고, 억울한 쪽은 +2)', r.got[0] === 0 && r.got[1] === 3, JSON.stringify(r.got))));
    jobs.push(() => forced(2, 0, () => { SEC.plan = { gap: 1, want: 2, gold: 0 }; sync(); }, { eats: [1, 1], pick: ['dog', 'dog'] }, (p, r) => ok('둘 다 뭉치를 가리켰고 정말 뭉치였다: 모두 +1 더', r.got.every(x => x === 2), JSON.stringify(r.got))));

    // ---- 6. 이름: 받침과 여덟 글자
    jobs.push(async () => {
    let p = await open(b, 3, 'near', { fast: 1, names: ['삼촌', '엄마엄마엄마엄마', '이모'] }); await begin(p, 1); await p.evaluate(() => { G.t = 'tell'; SEC.plan = { gap: 1, want: 0, gold: 0 }; sync(); });
    const r6 = await night(p, { fast: 1, eats: [1, 1, 2], say: [7, 7, 5], pick: 2 }); ok('긴 이름(여덟 자)에서도 가로로 넘치지 않는다', r6 && r6.wide === false); await p.ctx.close();
    p = await open(b, 3, 'near', { fast: 1, names: ['삼촌', '엄마', '이모'] }); await begin(p, 1); await p.evaluate(() => { G.t = 'tell'; G.told = 1; });
    ok('받침 붙는 조사: 삼촌이 / 엄마가', await st(p, () => { const a = nf(LINE.tell, 0, { n: 3 }).replace(/<[^>]+>/g, ''), b = nf(LINE.tell, 1, { n: 3 }).replace(/<[^>]+>/g, ''); return a.includes('삼촌이 열었을') && b.includes('엄마가 열었을'); })); await p.ctx.close();
    });

    // ---- 7. 이어서 하기: 화면마다 새로 고쳐도 같은 자리. 도움을 열었다 닫아도 같다. 사람이 바뀌면 그 밤부터
    jobs.push(async () => {
    let p = await open(b, 3, 'near', { fast: 1 }); await begin(p, 1); await p.evaluate(() => { G.t = 'tell'; SEC.plan = { gap: 1, want: 1, gold: 0 }; sync(); });
    const reload = async () => { const h = await st(p, () => [G.at, app.innerHTML]); await p.reload(); await p.evaluate(() => { last = -1e9; }); await p.tap('[data-a=resume]'); await wait(200); const a = await st(p, () => [G.at, app.innerHTML]); return [h, a]; };
    const steps = []; let rr;
    await eat(p, 1, { fast: 1 }); rr = await reload(); steps.push(['open(먹은 뒤)', rr[0][0] === rr[1][0] && await st(p, () => SEC.ate === 1 && G.seen1 === 1)]);
    await press(p, '#nx'); await eat(p, 2, { fast: 1 }); await press(p, '#nx'); await eat(p, 1, { fast: 1 }); await press(p, '#nx');
    rr = await reload(); steps.push(['dawn', rr[0][1] === rr[1][1]]); await press(p, '[data-a=tosay]'); await press(p, '[data-a=num][data-i="27"]'); rr = await reload(); steps.push(['say(고른 것 남음)', rr[0][1] === rr[1][1] && await st(p, () => G.say[1] === 7)]);
    await press(p, '[data-a=num][data-i="45"]'); await press(p, '[data-a=lock]'); rr = await reload(); steps.push(['told', rr[0][0] === 'told' && rr[0][1] === rr[1][1]]); await press(p, '[data-a=topoint]'); rr = await reload(); steps.push(['point', rr[0][1] === rr[1][1]]);
    await press(p, '[data-a=acc][data-i="1"]'); rr = await reload(); steps.push(['belly', rr[0][1] === rr[1][1]]); await press(p, '[data-a=reveal]'); await pressOn(p, '[data-a=night]'); rr = await reload(); steps.push(['replay', rr[0][0] === 'replay']);
    for (const [k, v] of steps) ok(`새로 고친 뒤 [이어서 하기]가 같은 자리: ${k}`, v);
    await press(p, '[data-a=help]'); ok('도움: 밤에 있었던 일 화면에서는 [이 밤 새로 하기]가 없다(점수가 겹치지 않게)', !/새로 하기/.test(await txt(p))); await press(p, '[data-a=back]'); same('도움을 닫으면 같은 화면', await at(p), 'replay');
    ok('도움에 톡 여닫기 스위치', await (async () => { await press(p, '[data-a=help]'); const t = await txt(p); await press(p, '[data-a=back]'); return /톡 눌러 문 여닫기/.test(t); })());
    await pressOn(p, '[data-a=next]'); await press(p, '[data-a=help]'); ok('도움: 열린 밤에서는 [이 밤 새로 하기]가 있다', /이 밤 새로 하기/.test(await txt(p))); const pts0 = await st(p, () => [...G.pts]);
    await press(p, '[data-a=redo]'); same('새로 하면 점수는 그대로', await st(p, () => [G.at, G.pts]), ['open', pts0]);
    await p.evaluate(() => { const r = JSON.parse(localStorage.getItem('car.all')); r[0].n = '바뀐이름'; localStorage.setItem('car.all', JSON.stringify(r)); localStorage.setItem('car.who', JSON.stringify(r.map(x => x.n))); });
    await p.reload(); await p.evaluate(() => { last = -1e9; }); await p.tap('[data-a=resume]'); same('사람이 바뀌면 처음부터', await st(p, () => [G.at, G.night, G.names.includes('바뀐이름')]), ['open', 0, true]); await p.ctx.close();
    });

    // ---- 7. 내기 전 검수에서 찾은 것
    const lineN = (p, sel) => st(p, sel => { const r = document.createRange(); r.selectNodeContents(document.querySelector(sel)); return new Set([...r.getClientRects()].filter(x => x.width > 1).map(x => Math.round(x.top))).size; }, sel);
    jobs.push(async () => {      // 냉장고가 일러바친 참말이 말판에 바로 고쳐진다(뻥친 수는 지워지고 구멍이 다시 그려진다)
      let p = await open(b, 3, 'near', { fast: 1 }); await begin(p, 1); await p.evaluate(() => { G.t = 'tell'; SEC.plan = { gap: 1, want: 0, gold: 0 }; sync(); });
      for (const e of [1, 2, 1]) { await eat(p, e, { fast: 1 }); await press(p, '#nx'); }      // 본 수는 7·6·4, 아침 3
      await press(p, '[data-a=tosay]'); await press(p, '[data-a=num][data-i="27"]'); await press(p, '[data-a=num][data-i="44"]'); await press(p, '[data-a=lock]'); await p.evaluate(() => { G.told = 1; render(); });
      const tb = await st(p, () => ({ on: [...document.querySelectorAll('.cl.true .nums .on')].map(x => x.innerText), was: [...document.querySelectorAll('.cl.true .nums .was')].map(x => x.innerText), dr: [...document.querySelectorAll('.dr')].map(x => x.innerText.trim()), say: G.say }));
      same('일러바친 줄: 참말 6이 켜지고 뻥친 7은 지워진 표시', [tb.on, tb.was], [['6'], ['7']]); ok('일러바친 뒤 구멍이 참말로 다시 그려진다(1개, 2개)', /1개 사라짐/.test(tb.dr[0]) && /2개 사라짐/.test(tb.dr[1]), tb.dr.join(' | ')); same('말한 수(G.say)는 그대로 남는다(밤에 있었던 일의 뻥 표시용)', tb.say, [7, 7, 4]);
      await p.ctx.close();
      // 둘이: 가리켜진 사람만 뱉는데 “모두 퉤”라고 하지 않는다
      p = await open(b, 2, 'near', { fast: 1 }); await begin(p, 0); await p.evaluate(() => { SEC.plan = { gap: 1, want: 0, gold: 0 }; sync(); });
      for (const e of [2, 2]) { await eat(p, e, { fast: 1 }); await press(p, '#nx'); }
      const sh = await st(p, () => { const o = new Set(); for (let i = 0; i < 40; i++) { settle(['dog', 0]); o.add(SHOUT[SEC.res.kind][SEC.sh]); } return [...o]; });
      ok('둘이서 한 사람만 뱉을 때 “모두 퉤”라고 하지 않는다', sh.length && sh.every(x => !/모두/.test(x)), sh.join(' | ')); await p.ctx.close();
      // 손님 푸딩을 먹은 뒤 보통 푸딩을 먹으면 안내 글이 몇 개째인지로 돌아온다
      p = await open(b, 3, 'near', { fast: 1 }); await begin(p, 2); let btx = '';
      await eat(p, 1, { fast: 1, gold: 1, beforeRelease: async () => { btx = await st(p, () => $('bt').innerText); } });
      ok('손님 푸딩 뒤에 하나 더 먹으면 “하나. 약속한 만큼!”', /하나\. 약속한 만큼/.test(btx), btx); await p.ctx.close();
      // 뭉치 한 줄은 단서처럼 보이면 안 된다(정말 먹었는지와 상관없이 나온다)
      ok('뭉치 한 줄에 증거처럼 읽히는 말이 없다', !D.DOG_LINES.some(l => /묻|냄새|입가|부스러기/.test(l)), D.DOG_LINES.join(' | '));
    });
    jobs.push(async () => {      // 글이 한 낱말만 다음 줄로 떨어지지 않는다(첫 밤의 한 줄, 문에 붙은 쪽지)
      for (const w of [360, 320]) { const p = await open(b, 2, 'near', { fast: 1 }); await p.setViewportSize({ width: w, height: 640 }); await begin(p, 0);
        same(`첫 밤의 두 문장이 한 줄씩(${w})`, [await lineN(p, '#bt'), await st(p, () => $('bt').innerText.split('\n').length)], [2, 2]);
        for (const ch of [0, 1, 2]) { await begin(p, ch); same(`문 쪽지가 두 줄(${w}, 이야기${ch + 1})`, await lineN(p, '.nt'), 2); }
        await p.ctx.close(); }
    });
    jobs.push(async () => {      // 320×568에서도 모든 화면의 큰 단추가 스크롤 없이 보인다(넷, 통로, 처음 보는 말풍선 포함)
      const p = await open(b, 4, 'aisle', { fast: 1 }); await p.setViewportSize({ width: 320, height: 568 }); await begin(p, 1); await p.evaluate(() => { G.t = 'tell'; SEC.plan = { gap: 1, want: 1, gold: 0 }; sync(); render(); });
      const small = async t => ok(`320×568: ${t}`, await fits(p), await st(p, () => `${document.documentElement.scrollHeight}/${innerHeight}`));
      await small('닫힌 문(처음 보는 말풍선)');
      for (let k = 0; k < 4; k++) { if (await st(p, () => document.querySelector('.hand') != null)) await small('통로를 건넌 문 앞'); const g = await ctr(p, '#grip'); await touch(p, 'touchStart', [[g[0], g[1], 1]]); await p.waitForSelector('#fr.on'); if (!k) await small('열린 냉장고'); await lift(p); await eat(p, k === 1 ? 3 : 1, { fast: 1 }); await press(p, '#nx'); }
      await small('아침(처음 보는 말풍선)'); await press(p, '[data-a=tosay]'); await small('말판(처음 보는 말풍선)');
      for (let k = 1; k < 4; k++) await press(p, `[data-a=num][data-i="${k * 20 + 5}"]`); await press(p, `[data-a=num][data-i="26"]`); await small('말판(다 말함, 말을 바꿨다)'); await press(p, '[data-a=lock]'); await small('냉장고가 일러바침');
      await press(p, '[data-a=topoint]'); await small('가리키기'); await press(p, '[data-a=acc][data-i="1"]'); await small('배 열기 전'); await press(p, '[data-a=reveal]'); await wait(300); await small('배 연 뒤'); await pressOn(p, '[data-a=night]'); await wait(300); await small('밤에 있었던 일');
      ok('오류 없음(320×568)', !p.err.length, p.err.join('|')); await p.ctx.close();
    });
    jobs.push(async () => {      // 밝히는 장면을 연달아 눌러 건너뛰지 못한다(진짜 시간). 줄이 다 나온 뒤에 단추가 켜진다
      const p = await open(b, 2, 'near'); await begin(p, 0); await p.evaluate(() => { SEC.plan = { gap: 1, want: 1, gold: 0 }; sync(); });
      for (const e of [2, 1]) { await eat(p, e); await press(p, '#nx'); }
      await press(p, '[data-a=tosay]'); await press(p, '[data-a=num][data-i="23"]'); await press(p, '[data-a=lock]'); await press(p, '[data-a=acc][data-i="1"]'); await press(p, '[data-a=acc][data-i="0"]');
      await press(p, '[data-a=reveal]'); await wait(450); await press(p, '[data-a=night]'); same('배를 연 직후에는 [밤에 있었던 일]이 안 눌린다', await at(p), 'belly');
      await wait(1500); await pressOn(p, '[data-a=night]'); same('외침이 나온 뒤에는 눌린다', await at(p), 'replay');
      await wait(450); await press(p, '[data-a=next]'); same('밤에 있었던 일이 나오는 동안에는 [다음 밤]이 안 눌린다', await st(p, () => [G.at, G.night]), ['replay', 0]);
      await wait(3600); await pressOn(p, '[data-a=next]'); same('다 나온 뒤에는 다음 밤으로', await st(p, () => [G.at, G.night]), ['open', 1]);
      await p.reload(); await p.evaluate(() => { last = -1e9; }); await p.tap('[data-a=resume]'); await p.ctx.close();
    });

    // 한꺼번에 네 가지씩 돌린다(긴 것부터)
    const queue = [...jobs]; await Promise.all(Array.from({ length: 4 }, async () => { for (let j; (j = queue.shift());) await j(); }));
    await idle;
  } finally { await b.close(); }
  console.log(`\n${bad ? `실패 ${bad}건` : '모두 통과'} (${Math.round((Date.now() - T0) / 1000)}초)`); process.exit(bad ? 1 : 0);
})();
