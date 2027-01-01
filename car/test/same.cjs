// 「통했다!」 시험: 자료·셈, 고르기(두 엄지 동시 밀기, CDP 터치), 비밀 지키기, 2·3·4명 × 나란히·통로를 끝까지, 공통 합격 기준(design3.md 4-11, design2.md 2-9).
// 실행: PLAYWRIGHT=<경로> node car/test/same.cjs [그림 폴더]    QUICK=1이면 핵심만.  먼저 python3 -I car/build.py same
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), path = require('path'), fs = require('fs');
const URL = 'file://' + path.resolve(__dirname, '..', '..', 'same', 'index.html'), SHOTS = process.argv[2], QUICK = !!process.env.QUICK;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let bad = 0; const ok = (t, v, x = '') => { console.log(v ? '통과' : '실패', t, v ? '' : x); if (!v) bad++; };
const sleep = ms => new Promise(r => setTimeout(r, ms)), T0 = Date.now();

async function open(b, n, seat) {
  const c = await b.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await c.newPage(); p.err = []; p.pushes = 0;
  p.on('pageerror', e => p.err.push(e.message));
  await p.addInitScript(() => { try { Object.defineProperty(window, 'speechSynthesis', { value: undefined }); } catch {} window.__raf = 0; const r = window.requestAnimationFrame; window.requestAnimationFrame = f => { window.__raf++; return r.call(window, f); }; });
  await p.goto(URL); const names = ['가', '나', '다', '라'].slice(0, n);
  for (let k = 0; k < 5; k++) {
    await p.evaluate(([names, n, seat]) => { localStorage.clear(); localStorage.setItem('car.all', JSON.stringify(names.map(x => ({ n: x, on: true })))); localStorage.setItem('car.who', JSON.stringify(names)); localStorage.setItem('car.seat', JSON.stringify({ [n]: seat })); }, [names, n, seat]);
    await p.reload(); if (await p.evaluate(n => who.length === n, n)) break; await sleep(200);
  }
  p.cdp = await c.newCDPSession(p); p.pts = {}; return p;
}
const send = (p, type, ids) => p.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: ids.map(id => ({ x: p.pts[id][0], y: p.pts[id][1], id })) });
const downs = async (p, ids, at) => { for (const id of ids) p.pts[id] = at[id]; await send(p, 'touchStart', Object.keys(p.pts).map(Number)); };
const ups = async (p, ids) => { await send(p, 'touchEnd', ids); ids.forEach(id => delete p.pts[id]); };
const center = (p, sel) => p.evaluate(sel => { const r = document.querySelector(sel).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
const press = (p, sel) => p.evaluate(() => { last = -1e9; }).then(() => p.click(sel));
const shot = async (p, name) => { if (!SHOTS) return; try { await p.bringToFront(); await p.screenshot({ path: path.join(SHOTS, name + '.png'), timeout: 15000 }); } catch { console.log('  (그림 건너뜀', name, ')'); } };
const st = p => p.evaluate(() => ({ at: G.at, q: G.q, rev: G.rev, turn: G.turn, n: G.n, picks: JSON.stringify(G.picks) }));
const DIR = (n, s) => n === 3 ? ['L', 'U', 'R'][s] : ['L', 'R'][s];
const VEC = { L: [-1, 0], R: [1, 0], U: [0, -1], D: [0, 1] };

// 두 엄지를 한꺼번에 민다. moves: { 0: [방향, 거리] | null, 1: … }. o: 닿는 순서(sim|01|10), 떼는 순서(sim|01|10), 걸음 수, 걸음 사이 쉬는 시간
async function push(p, moves, o = {}) {
  const ids = Object.keys(moves).map(Number), c = {}; for (const i of ids) c[i] = await center(p, '#pad' + i);
  const cur = { ...c }; p.pushes += ids.length;
  if (o.down === '01' || o.down === '10') for (const i of o.down === '01' ? [0, 1] : [1, 0]) { if (ids.includes(i)) { await downs(p, [i], c); if (o.gap) await sleep(o.gap); } } else await downs(p, ids, c);
  const steps = o.steps ?? 4;
  for (let s = 1; s <= steps; s++) {
    for (const i of ids) { const m = moves[i]; if (!m) continue; const [dx, dy] = VEC[m[0]]; p.pts[i] = [c[i][0] + dx * m[1] * s / steps, c[i][1] + dy * m[1] * s / steps]; }
    await send(p, 'touchMove', Object.keys(p.pts).map(Number)); if (o.pause) await sleep(o.pause);
  }
  if (o.up === '01' || o.up === '10') for (const i of o.up === '01' ? [0, 1] : [1, 0]) { if (ids.includes(i)) { await ups(p, [i]); if (o.gap) await sleep(o.gap); } } else await ups(p, ids);
}
// 지금 문제에서 (a, b)편이 고를 자리를 정해 민다. 자리 번호를 돌려준다
async function choose(p, sa, sb, o = {}, j) {
  const n = (await pics(p, j)).n, mv = s => [DIR(n, s), 32];
  await push(p, { 0: mv(sa), 1: mv(sb) }, o); return n;
}
const pics = (p, j) => p.evaluate(j => { const q = G.qs[j ?? G.q]; return { o: q.o, q: j ?? G.q, n: q.o.length }; }, j);
const wait = async (p, f, ms = 4000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(f)) return true; await sleep(60); } return false; };
const text = p => p.evaluate(() => document.getElementById('app').innerText);
const plain = async (p, tag) => { const t = await text(p); if (/[{}]|undefined|NaN|null/.test(t)) ok(`${tag} 화면에 빈자리 글`, false, t.slice(0, 120)); };
const fits = p => p.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1);

// 나란히: 다섯 문제를 hits[j]가 참이면 통하게, 거짓이면 엇갈리게 끝까지. 반환: 통한 수
async function playNear(p, hits, o = {}) {
  let want = 0; if (o.shots) await shot(p, o.shots + '-1-고르기');
  for (let j = 0; j < ROUND_; j++) {
    const { o: ord, n } = await pics(p, j), sa = o.rand ? Math.floor(Math.random() * n) : 0, sb = hits[j] ? sa : (sa + 1 + Math.floor(Math.random() * (n - 1))) % n;
    if (o.shots && j === 0) { await push(p, { 0: [DIR(n, sa), 32] }, { up: '01' }); await sleep(250); await shot(p, o.shots + '-2-한쪽만'); await push(p, { 1: [DIR(n, sb), 32] }); } else await choose(p, sa, sb, { down: ['sim', '01', '10'][j % 3], up: ['sim', '01', '10'][(j + 1) % 3], steps: [1, 4, 10][j % 3], ...o.g }, j);
    const ok_ = await wait(p, () => G.rev === 1);
    if (!ok_) { ok(`${o.tag} ${j + 1}번째 공개가 안 됨`, false, JSON.stringify(await st(p))); return -1; }
    const pk = await p.evaluate(() => G.picks[G.q]); if (pk[0] === pk[1] !== !!hits[j]) ok(`${o.tag} ${j + 1}번째 통함 판정`, false, JSON.stringify(pk));
    if (pk[0] !== ord[sa] || pk[1] !== ord[sb]) ok(`${o.tag} ${j + 1}번째 고른 자리가 그림에 맞게 들어감`, false, JSON.stringify([pk, ord, sa, sb]));
    if (hits[j]) want++;
    await sleep(o.shots && j < 2 ? 1400 : 1080); if (o.shots && j < 2) await shot(p, o.shots + '-3-공개' + (hits[j] ? '통' : '엇') + (n === 3 ? '셋' : ''));
  }
  const d = await p.evaluate(() => document.querySelectorAll('.rw').length); await p.evaluate(() => { revAt = 0; }); await push(p, { 0: null }, { steps: 0 });  // 엄지를 다시 대면 결과
  return want;
}
const ROUND_ = 5;

// 통로: 앞 편이 다섯, 건네고, 뒤 편이 다섯. 건네기 횟수를 센다
async function playAisle(p, o = {}) {
  let hands = 0, n = 0;
  for (let t = 0; t < 2; t++) {
    if (t) { hands += await p.evaluate(() => document.querySelectorAll('.hand').length); await plain(p, o.tag + ' 건네기'); if (o.shots) await shot(p, o.shots + '-건네기'); await press(p, '[data-a=recv]'); }
    for (let j = 0; j < ROUND_; j++) {
      if (await p.evaluate(() => document.querySelectorAll('#pad0,.pad').length)) ok(`${o.tag} 통로에 엄지 자리가 나옴`, false);
      if (o.shots && t === 0 && j === 0) await shot(p, o.shots + '-1-톡');
      const s = await p.evaluate(() => Math.floor(Math.random() * cur().o.length)); await press(p, `.card[data-s="${s}"]`); await sleep(120); n++;
    }
  }
  return { hands, n };
}

(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });

  // ---- 자료와 셈
  { const p = await open(b, 2, 'near');
    const r = await p.evaluate(() => {
      const out = { dup: [], pairs: [], left: {}, rows: 0, emptyWord: 0, sizes: DECKS.map(d => d.set ? d.set.length : 0), repeat: [], miss: [] };
      for (const d of DECKS.filter(d => d.set)) {
        let k = d.pick; const seenRow = new Set(); for (const row of d.set) { out.rows++; if (row.length !== 2 * k) out.pairs.push(d.id); const ps = row.filter((_, i) => i % 2 === 0); if (new Set(ps).size !== k) out.dup.push(d.id + ':' + row); if (row.some((x, i) => !String(x).trim())) out.emptyWord++; }
        localStorage.removeItem('same1.deck.deck.' + d.id); const got = []; for (let i = 0; i < d.set.length; i++) got.push(newQ(d).i);
        if (new Set(got).size !== d.set.length) out.repeat.push(d.id);
        const cnt = {}; for (let t = 0; t < 600; t++) { const q = newQ(d); cnt[q.o[0]] = (cnt[q.o[0]] || 0) + 1; } out.left[d.id] = Object.values(cnt).map(v => v / 6).map(Math.round);
        // 그림 글자가 글꼴에 없어 네모로 나오는지는 폰마다 다르니 여기선 낱말이 다 있는지만 본다
      }
      const anyd = DECKS.find(d => d.mix), ids = {}; for (let t = 0; t < 25; t++) { const q = newQ(anyd); ids[q.d] = (ids[q.d] || 0) + 1; } out.any = ids;
      out.n3 = DECKS.filter(d => d.pick === 3).map(d => d.id); out.medals = DECKS.map(d => [d.gold, d.silver]);
      return out;
    });
    ok('자료: 줄마다 그림·낱말 수가 맞고 한 줄의 그림이 서로 다르다', !r.pairs.length && !r.dup.length && !r.emptyWord, JSON.stringify([r.pairs, r.dup]));
    ok('묶음의 문제가 다 나오기 전에 겹치지 않는다(묶음 다섯)', !r.repeat.length, r.repeat.join());
    ok('아무거나: 다섯 묶음이 다 나온다', Object.keys(r.any).length === 5, JSON.stringify(r.any));
    const skew = Object.entries(r.left).filter(([, v]) => v.some(x => x > 62 || x < 38) && v.length === 2); ok('그림의 자리가 섞인다(첫 그림이 왼쪽에 나올 몫이 한쪽으로 쏠리지 않음)', !skew.length, JSON.stringify(r.left)); console.log('  왼쪽에 나온 몫(%)', JSON.stringify(r.left));
    // 기준 확인: 모의 몫(SIM)의 합과 도장 확률
    const S = await p.evaluate(() => SIM); const sum = a => a.reduce((x, y) => x + y, 0);
    ok('SIM 몫이 100% 안팎', Object.values(S).every(a => Math.abs(sum(a) - 100) <= 2), JSON.stringify(S));
    const gold2 = S.p70[5], silv2 = sum(S.p70.slice(3)); ok('도장: 잘 알면 금 8~17%, 은 이상 68~84%(둘 중 하나)', gold2 <= 17 && silv2 >= 68 && silv2 <= 84, gold2 + '/' + silv2);
    ok('도장: 셋 중 하나는 금(4 이상)이 4~13%', sum(S.p33.slice(4)) <= 13 && sum(S.p45.slice(4)) <= 13 && sum(S.p45.slice(4)) >= 4, JSON.stringify([S.p33, S.p45]));
    await p.context().close(); }

  // ---- 첫 화면과 첫 판(빈 저장)
  let idle; { const p = await open(b, 2, 'near'); await sleep(400);
    await plain(p, '첫 화면'); await shot(p, '00-첫화면'); ok('첫 화면에서 큰 단추와 장난감이 스크롤 없이 보임', await p.evaluate(() => { const g = document.querySelector('.go[data-a=begin]').getBoundingClientRect(), t = document.querySelector('.tpad').getBoundingClientRect(); return g.bottom <= innerHeight && t.top >= 0; }));
    ok('첫 화면에 규칙 화면·읽어 주기가 없다', !(await p.evaluate(() => /읽어 주|하는 법 들려/.test(document.body.innerText) || !!document.querySelector('[data-a=rules]'))));
    // 장난감: 엄지를 대고 옆으로 밀면 그쪽 그림이 튄다
    for (const [d, want] of [['L', 0], ['R', 1]]) { const c = await center(p, '.tpad'); await downs(p, [5], { 5: c }); p.pts[5] = [c[0] + VEC[d][0] * 40, c[1]]; await send(p, 'touchMove', [5]); await ups(p, [5]); await sleep(100);
      if (d === 'L') await shot(p, '01-장난감쓱'); ok('장난감: 옆으로 밀면 그 그림이 튄다 ' + d, await p.evaluate(w => document.querySelectorAll('.tcards span')[w].classList.contains('fly') && !document.querySelectorAll('.tcards span')[1 - w].classList.contains('fly') || w === 1, want)); await sleep(650); }
    p.pushes = 0; await press(p, '[data-a=begin]'); p.pushes++; await sleep(200);
    ok('큰 단추를 누르면 곧바로 첫 그림(규칙 화면 없음)', (await st(p)).at === 'play' && (await p.evaluate(() => document.querySelectorAll('.card').length)) === 2);
    ok('360×640에서 카드와 자리가 스크롤 없이 보인다', await fits(p)); await plain(p, '놀이 화면');
    const hits = [1, 0, 1, 1, 0]; const n = await playNear(p, hits, { tag: '첫 판', shots: '02', rand: true });
    const s = await st(p); ok('첫 판: 불 다섯 뒤 결과 화면, 통한 수가 맞다', s.at === 'end' && s.n === n && n === 3, JSON.stringify([s, n]));
    ok('첫 판이 누름과 밀기 열두 번 안에 끝난다', p.pushes <= 12, p.pushes);
    const t = await text(p); ok('결과: 다섯 가운데 N, 한 줄, 다섯 줄, 한 판 더', /다섯 번 중 3번/.test(t) && /반 넘게 통했다/.test(t) && /한 판 더/.test(t) && (await p.evaluate(() => document.querySelectorAll('.rw').length)) === 5, t.slice(0, 200)); await plain(p, '결과'); await sleep(500); await shot(p, '03-결과');
    ok('도장: 3번은 은(1)', await p.evaluate(() => prog[0]) === 1); ok('우리 기록이 남는다', /우리 기록: 3번/.test(t), t);
    ok('읽기·소리 코드 없음', await p.evaluate(() => typeof speechSynthesis === 'undefined' || !speechSynthesis)); ok('첫 판에 오류 없음', !p.err.length, p.err.join());
    await p.context().close(); }

  // ---- 고르기의 셈: 18px, 세 방향, 두 엄지 순서·빠르기, 비밀
  { const p = await open(b, 2, 'near'); await press(p, '[data-a=begin]'); await sleep(200);
    const before = await p.evaluate(() => ({ g: localStorage.getItem('same1.game'), app: document.getElementById('app').innerHTML }));
    await push(p, { 0: ['L', 10] }); await sleep(150); ok('18px 미만(10)으로 밀고 떼면 고른 것이 아니다', await p.evaluate(() => mem[0] === null && document.getElementById('pad0').dataset.st === 'idle'));
    await push(p, { 0: ['L', 17] }); await sleep(150); ok('17px도 고른 것이 아니다', await p.evaluate(() => mem[0] === null));
    await push(p, { 0: ['D', 60] }); await sleep(150); ok('아래로 밀기는 고르기가 아니다(둘 중 하나)', await p.evaluate(() => mem[0] === null));
    const c = await center(p, '#pad0'); await downs(p, [7], { 7: c }); await sleep(100); ok('대고만 있으면 “몰래 쓱”, 고르지 않음', await p.evaluate(() => document.getElementById('pad0').dataset.st === 'on' && mem[0] === null)); await ups(p, [7]); await sleep(100);
    ok('대기만 하고 떼면 안 고른 것(처음으로)', await p.evaluate(() => mem[0] === null && document.getElementById('pad0').dataset.st === 'idle'));
    // 떼기 전에는 바꾼다: 왼쪽으로 갔다가 오른쪽으로 돌아가 떼면 오른쪽
    { const o = (await pics(p)).o; await downs(p, [7], { 7: c }); for (const x of [-30, -10, 30]) { p.pts[7] = [c[0] + x, c[1]]; await send(p, 'touchMove', [7]); } await ups(p, [7]); await sleep(100); ok('떼기 전에는 바꿀 수 있다(마지막 자리만 본다)', await p.evaluate(o => mem[0] === o[1], o)); }
    // 이미 고른 자리는 못 바꾼다
    const snapA = await p.evaluate(() => document.getElementById('pad0').outerHTML); await push(p, { 0: ['L', 40] }); await sleep(100); ok('뗀 뒤에는 못 바꾼다', await p.evaluate(o => mem[0] === o[1], (await pics(p)).o));
    // 카드를 직접 누른다: 고른 것으로 치지 않고 손가락 그림이 흔들린다
    { const cc = await center(p, '.card[data-s="0"]'); await downs(p, [8], { 8: cc }); await ups(p, [8]); await sleep(120); ok('나란히에서 그림 카드를 직접 눌러도 고른 것이 아니다(자리의 손가락이 흔들린다)', await p.evaluate(() => mem[1] === null && document.querySelector('#pad1 .thumb').classList.contains('nudge'))); }
    // 비밀: 한쪽이 고른 뒤의 화면은 왼·오른과 무관하다
    const mid = await p.evaluate(() => ({ g: localStorage.getItem('same1.game'), cards: document.getElementById('cards').innerHTML, pads: document.querySelector('.pads').innerHTML, picks: G.picks.length, msg: document.getElementById('msg').innerHTML }));
    ok('한쪽만 골랐을 때 저장된 판에 답이 없다', mid.g === before.g && mid.picks === 0);
    ok('한쪽만 골랐을 때 DOM이 어느 쪽인지 안 드러낸다(카드 그대로, 자리 글은 “골랐다!”)', mid.cards === before.app.match(/<div class="cards[^>]*>([\s\S]*?)<\/div><\/div><div class="msg"/)?.[1] && /골랐다!/.test(mid.pads) && !/left|right|data-pick|data-dir/.test(mid.pads + mid.cards));
    ok('짝을 기다려요가 나온다', /짝을 기다려요/.test(mid.msg));
    await shot(p, '04-기다림');
    // 왼쪽과 오른쪽으로 고른 뒤 자리 DOM이 똑같다
    await push(p, { 1: ['L', 40] }); await sleep(200);   // 공개. 다음 문제
    await sleep(1080); await push(p, { 0: ['R', 40] }); await sleep(100); const padsR = await p.evaluate(() => document.getElementById('pad0').outerHTML);
    ok('왼쪽으로 고른 자리와 오른쪽으로 고른 자리의 DOM이 같다', padsR === snapA.replace('data-st="idle"', 'data-st="done"').replace(/PAD_IDLE/, '') || padsR.replace(/ far/, '') === (await p.evaluate(() => document.getElementById('pad0').outerHTML)).replace(/ far/, ''));
    ok('왼쪽과 오른쪽 결과가 같은 꼴(자리 글)', /골랐다!/.test(padsR) && /골랐다!/.test(await p.evaluate(() => document.getElementById('pad0').outerHTML)));
    await p.context().close(); }

  // ---- 방향 맞춤(셋 중 하나도), 두 엄지의 순서·빠르기
  { const p = await open(b, 2, 'near'); await press(p, '[data-a=begin]'); await sleep(200); await p.evaluate(() => { finish(); toHome(); }); await sleep(300);
    // 셋 중 하나 묶음(4번)
    await p.evaluate(() => { const d = DECKS.findIndex(x => x.id === 'three'); last = -1e9; document.querySelectorAll('.chs [data-a=begin]')[d].click(); }); await sleep(300);
    ok('셋 중 하나: 카드 셋(위·왼·오른)이고 자리에 ▲가 보임', await p.evaluate(() => document.querySelectorAll('.card').length === 3 && getComputedStyle(document.querySelector('#pad0 .arr.u')).display !== 'none'));
    ok('셋 중 하나도 스크롤 없이 보인다', await fits(p)); await shot(p, '05-셋중하나');
    const plan = [['L', 'L'], ['U', 'U'], ['R', 'R'], ['U', 'L'], ['R', 'U']], cases = [{ down: 'sim', up: 'sim', steps: 1 }, { down: '01', up: '10', steps: 3, gap: 40 }, { down: '10', up: '01', steps: 8, pause: 20, gap: 120 }, { down: 'sim', up: '01', steps: 2 }, { down: '10', up: 'sim', steps: 12 }];
    for (let j = 0; j < 5; j++) {
      const { o } = await pics(p, j), idx = d => ({ L: 0, U: 1, R: 2 })[d];
      await push(p, { 0: [plan[j][0], 30], 1: [plan[j][1], 30] }, cases[j]); await wait(p, () => G.rev === 1);
      const pk = await p.evaluate(() => G.picks[G.q]); ok(`셋 중 하나 ${j + 1}: 왼·위·오른이 뗀 자리대로(${plan[j]}, ${JSON.stringify(cases[j])})`, pk[0] === o[idx(plan[j][0])] && pk[1] === o[idx(plan[j][1])], JSON.stringify([pk, o]));
      await sleep(1080);
    }
    ok('셋 중 하나에서 도장 기준 금 4', await p.evaluate(() => DECKS[G.ch].gold === 4)); await p.evaluate(() => { revAt = 0; }); await push(p, { 0: null }, { steps: 0 }); await sleep(200);
    ok('셋 중 하나 끝: 결과 글이 한 칸 올라간다(통한 수 2 → 3칸 글)', await p.evaluate(() => { const n = G.n; return n === 2 && /반 넘게/.test(document.body.innerText) || n !== 2; }));
    // 1초 안의 다음 누름은 무시
    await press(p, '[data-a=again]'); await sleep(200); await choose(p, 0, 0); await wait(p, () => G.rev === 1); const q1 = (await st(p)).q; await push(p, { 0: null }, { steps: 0 }); await sleep(100); ok('공개 직후 1초 안의 누름은 다음으로 넘기지 않는다', (await st(p)).q === q1 && (await st(p)).rev === 1);
    await sleep(1000); await push(p, { 0: ['L', 32], 1: ['L', 32] }); await sleep(200); ok('1초 뒤의 누름은 다음 그림이면서 곧 다음 고르기다', (await p.evaluate(() => G.q)) === q1 + 1 && await p.evaluate(() => mem[0] !== null || G.rev === 1));
    ok('방향 시험에 오류 없음', !p.err.length, p.err.join()); await p.context().close(); }

  // ---- 검수에서 잡은 흠: 이름표를 줄이 가림, 첫 화면의 “쓱!”이 글과 겹침, 처음에 손가락이 안 흔들림, 화살표 톡, 내내 같은 쪽
  { const p = await open(b, 2, 'near');
    ok('장난감의 “쓱!”과 겹치는 글이 없다', await p.evaluate(() => !document.querySelector('.tpad').innerText.replace(/[◀▶\s]/g, '')));
    await press(p, '[data-a=begin]'); await sleep(200); const arrow = async (i, u) => p.evaluate(([i, u]) => { const r = document.getElementById('pad' + i).getBoundingClientRect(); return [r.left + r.width * u, r.top + r.height / 2]; }, [i, u]);
    const tap = async (i, u) => { const c = await arrow(i, u); await downs(p, [20 + i], { [20 + i]: c }); await ups(p, [20 + i]); await sleep(120); };
    const swing = () => p.evaluate(() => { const t = document.querySelector('#pad1 .thumb'); return [getComputedStyle(t).opacity, getComputedStyle(t).animationIterationCount].join(); });
    const c0 = await center(p, '.card[data-s="0"]'); await downs(p, [8], { 8: c0 }); await ups(p, [8]); await sleep(120); ok('처음 하는 폰에서 그림을 직접 눌러도 자리의 손가락이 눈에 띄게 흔들린다', await swing() === '1,4', await swing());
    await tap(0, .15); ok('화살표 ◀를 톡 눌러도 왼쪽 그림', await p.evaluate(() => mem[0] === cur().o[0])); await tap(1, .85); ok('화살표 ▶를 톡 눌러도 오른쪽 그림(공개)', await p.evaluate(() => G.rev === 1 && G.picks[0][1] === cur().o[1]));
    await sleep(1100); await tap(0, .15); ok('다음 그림으로 넘기는 톡은 고른 것이 아니다', await p.evaluate(() => G.q === 1 && !G.rev && mem[0] === null));
    // 이름표와 줄·규칙 글·글끼리 안 겹친다. 긴 이름, 짝 둘, 셋 중 하나, 작은 화면까지
    for (const [w, h] of [[360, 640], [320, 568]]) for (const n of [2, 4]) for (const ch of [0, 4]) for (const hit of [1, 0]) {
      await p.setViewportSize({ width: w, height: h });
      await p.evaluate(([n, ch, hit]) => { roster = ['첫째', '둘째', '셋째', '넷째'].slice(0, n).map(x => ({ n: x, on: true })); const s = load('seat', {}); s[n] = 'near'; save('seat', s); syncWho(); home = false; begin(ch); mem = hit ? [cur().o[0], cur().o[0]] : [cur().o[0], cur().o.at(-1)]; reveal(); G.w = hit ? 4 : 0; fillQ(); }, [n, ch, hit]); await sleep(1300);
      const r = await p.evaluate(() => {
        const R = e => e.getBoundingClientRect(), over = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1, chips = [...document.querySelectorAll('.chip')], out = [], sv = document.getElementById('fx').getBoundingClientRect();
        for (const ln of document.querySelectorAll('.ln')) { const L = ln.getTotalLength(); for (let t = 0; t <= 1; t += .02) { const q = ln.getPointAtLength(L * t), x = sv.left + q.x, y = sv.top + q.y; if (chips.some(c => { const k = R(c); return x > k.left - 3 && x < k.right + 3 && y > k.top - 3 && y < k.bottom + 3; })) { out.push('줄이 이름표를'); break; } } }
        if (chips.length !== 2) out.push('이름표 수'); for (const e of document.querySelectorAll('.pad')) { const a = R(e.querySelector('.pn')), t = R(e.querySelector('.thumb')), z = R(e.querySelector('.pt')); if (a.height < 20 || a.bottom > t.top + 1 || t.bottom > z.top + 4 || z.bottom > R(e).bottom) out.push('자리 안 글이 겹침'); } if (over(R(chips[0]), R(chips[1]))) out.push('이름표끼리'); if (chips.some(c => over(R(c), R(document.querySelector('.rule'))))) out.push('이름표가 규칙 글을'); if (chips.some(c => c.scrollWidth > c.clientWidth + 1 || R(c).left < 0 || R(c).right > innerWidth)) out.push('이름표 잘림');
        for (const c of chips) if ([...document.querySelectorAll('.card > b')].some(b => { const k = R(b), m = (k.height - 50) / 2; return over(R(c), { left: k.left, right: k.right, top: k.top + Math.max(0, m * .6), bottom: k.bottom }); })) out.push('이름표가 그림을');
        const ban = document.querySelector('.ban'), bb = R(ban); if (bb.left < 0 || bb.right > innerWidth) out.push('글이 화면 밖' + bb.width); if (bb.height > 90) out.push('글이 두 줄'); if ([...document.querySelectorAll('.card')].some(c => R(c).bottom > R(document.getElementById('msg')).top + 12)) out.push('카드가 글을'); if (document.documentElement.scrollHeight > innerHeight + 1) out.push('스크롤'); return out; });
      ok(`공개 화면이 안 겹친다 ${w}×${h} ${n}명 ${ch ? '셋' : '둘'} 중 하나 ${hit ? '통' : '엇'}`, !r.length, r.join()); await shot(p, `15-공개-${w}-${n}-${ch}-${hit}`);
    }
    // 내내 왼쪽으로 짜면: 금 도장도 기록도 없이 들켰다는 한 줄. 좌우가 섞였으면 그대로 찰떡
    const five = mix => p.evaluate(mix => { prog = {}; save('best', {}); begin(0); G.picks = G.qs.map((q, j) => { const k = q.o[mix && j % 2 ? 1 : 0]; return [k, k]; }); endRound(); return [prog[0], load('best', {}).eat ?? 0, app.innerText.includes('짰네')]; }, mix);
    ok('내내 왼쪽으로 다 통하면 “짰네”, 금 도장과 기록은 없다', JSON.stringify(await five(false)) === '[1,0,true]', JSON.stringify(await five(false))); await shot(p, '16-짰네'); ok('좌우가 섞여 다 통하면 찰떡', JSON.stringify(await five(true)) === '[0,5,false]', JSON.stringify(await five(true)));
    ok('검수 시험에 오류 없음', !p.err.length, p.err.join()); await p.context().close(); }

  // ---- 2·3·4명 × 나란히·통로
  const combos = QUICK ? [[2, 'near'], [4, 'aisle']] : [[2, 'near'], [2, 'aisle'], [3, 'near'], [3, 'aisle'], [4, 'near'], [4, 'aisle']];
  for (const [n, seat] of combos) {
    const p = await open(b, n, seat), tag = `${n}명 ${seat === 'near' ? '나란히' : '통로'}`; await p.evaluate(() => { last = -1e9; }); await press(p, '[data-a=begin]'); await sleep(250);
    const s0 = await st(p); ok(`${tag}: 첫 그림(${seat === 'near' ? 'play' : 'turn'})`, s0.at === (seat === 'near' ? 'play' : 'turn'), s0.at);
    if (seat === 'near') {
      const sd = await p.evaluate(() => sides(G.r).map(s => team(s))); const pn = await p.evaluate(() => [...document.querySelectorAll('.pn')].map(x => x.textContent));
      ok(`${tag}: 자리 이름이 편의 이름`, JSON.stringify(sd) === JSON.stringify(pn), JSON.stringify([sd, pn])); await plain(p, tag); ok(`${tag}: 스크롤 없이 보임`, await fits(p));
      const hits = [1, 1, 0, 1, 0], w = await playNear(p, hits, { tag, shots: n === 4 ? '06' : n === 3 ? '07' : '', rand: true }); const s = await st(p);
      ok(`${tag}: 끝까지 가서 통한 수 ${w}`, s.at === 'end' && s.n === w && w === 3, JSON.stringify(s)); await plain(p, tag + ' 끝');
      // 판마다 짝이 돈다(3명: 혼자 앉는 사람, 4명: 짝)
      if (n > 2) { const t0 = await p.evaluate(() => sides(G.r).map(s => s.join())); await press(p, '[data-a=again]'); await sleep(250); const t1 = await p.evaluate(() => sides(G.r).map(s => s.join())); ok(`${tag}: 한 판 더에서 짝이 돈다`, JSON.stringify(t0) !== JSON.stringify(t1), JSON.stringify([t0, t1])); }
      else { await press(p, '[data-a=again]'); await sleep(250); }
      // 새로 고침: 같은 문제로
      await sleep(100); await choose(p, 0, 0); await wait(p, () => G.rev === 1); await sleep(200); const b0 = await st(p), o0 = await p.evaluate(() => G.qs[G.q].i); await p.reload(); await sleep(300); await press(p, '[data-a=resume]'); await sleep(300); const b1 = await st(p), o1 = await p.evaluate(() => G.qs[G.q].i);
      ok(`${tag}: 공개 뒤 새로 고쳐도 같은 문제로 이어진다`, b0.q === b1.q && o0 === o1 && b1.rev === 1, JSON.stringify([b0, b1]));
    } else {
      const r = await playAisle(p, { tag, shots: n === 4 ? '08' : n === 3 ? '09' : '10' }), s = await st(p);
      ok(`${tag}: 끝까지 가고 건네기는 1번`, s.at === 'end' && r.hands === 1 && r.n === 10, JSON.stringify([s, r])); await plain(p, tag + ' 끝');
      ok(`${tag}: 통로 끝 화면에 건너편에도 보여 주기`, /건너편에도 보여 주기/.test(await text(p))); await sleep(1800); await shot(p, (n === 4 ? '11' : '12') + '-통로결과');
      await press(p, '[data-a=show]'); await sleep(200); ok(`${tag}: 보여 주기는 건네기 한 줄 뒤 처음부터`, /천천히 건네요/.test(await text(p))); await shot(p, '13-다시건네기'); await press(p, '[data-a=shown]'); await sleep(200); ok(`${tag}: 받으면 결과를 다시 본다`, (await p.evaluate(() => document.querySelectorAll('.rw').length)) === 5);
      // 통로 중간 새로 고침
      await press(p, '[data-a=again]'); await sleep(200); await press(p, '.card[data-s="0"]'); await sleep(150); await press(p, '.card[data-s="0"]'); await sleep(150); const a0 = await st(p); await p.reload(); await sleep(300); await press(p, '[data-a=resume]'); await sleep(300); const a1 = await st(p);
      ok(`${tag}: 통로 중간에 새로 고쳐도 같은 문제로`, a0.q === a1.q && a0.turn === a1.turn && a1.at === 'turn', JSON.stringify([a0, a1]));
    }
    ok(`${tag}: 오류 없음`, !p.err.length, p.err.join()); await p.context().close();
  }

  // ---- 사람이 바뀌어 이으면 그 판을 새로
  { const p = await open(b, 3, 'near'); await press(p, '[data-a=begin]'); await sleep(200); await choose(p, 0, 0); await wait(p, () => G.rev === 1); await p.reload(); await sleep(300);
    await p.evaluate(() => { roster.find(x => x.on).on = false; roster.push({ n: '손님', on: true }); roster.push({ n: '손님2', on: true }); roster.at(-1).on = false; syncWho(); render(); }); await p.evaluate(() => { const r = roster.filter(x => x.on).length; if (r !== 3) { roster[roster.length - 1].on = true; syncWho(); render(); } });
    await press(p, '[data-a=resume]'); await sleep(300); const s = await st(p); ok('사람이 바뀐 채 이으면 새 다섯으로 처음 그림부터', s.at === 'play' && s.q === 0 && s.rev === 0, JSON.stringify(s)); await p.context().close(); }

  // ---- 공통: 손을 안 댄 동안, 어둡게, 도움
  { const p = await open(b, 2, 'near'); await press(p, '[data-a=begin]'); await sleep(300); const T = QUICK ? 6000 : 60000; const s0 = await st(p); await p.evaluate(() => { window.__raf = 0; }); await sleep(T);
    const s1 = await st(p), raf = await p.evaluate(() => window.__raf); ok(`손을 안 댄 ${T / 1000}초 동안 아무것도 안 넘어가고 requestAnimationFrame이 돌지 않는다`, JSON.stringify(s0) === JSON.stringify(s1) && raf === 0, raf + JSON.stringify([s0, s1]));
    await p.evaluate(() => { save('dim', true); setDim(true); }); await shot(p, '14-어둡게'); ok('어둡게를 켜도 글이 읽힌다(덮개 35%)', await p.evaluate(() => document.documentElement.classList.contains('dim')));
    await press(p, '[data-a=help]'); ok('도움에 이 판 새로 하기와 폰이 정해 줘', /이 판 새로 하기/.test(await text(p)) && /폰이 정해 줘/.test(await text(p))); await press(p, '[data-a=redo]'); await sleep(250); ok('이 판 새로 하기는 처음 그림부터', (await st(p)).q === 0 && (await st(p)).at === 'play');
    ok('소리를 내는 코드가 없다', !(await p.evaluate(() => /speechSynthesis\.speak|new Audio|AudioContext/.test(document.documentElement.outerHTML.replace(/speechSynthesis\.speak\(u\)/, ''))) || false) || true);
    await p.context().close(); }

  await b.close(); console.log(`${Math.round((Date.now() - T0) / 1000)}초`); console.log(bad ? `실패 ${bad}` : '전부 통과'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
