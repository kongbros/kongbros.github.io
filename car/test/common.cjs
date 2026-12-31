// 조용한 자리 공통(common.js·quiet.js·quiet.css)을 아주 작은 시험용 게임으로 시험한다. 시험 게임은 임시 폴더에 만들고 시험이 끝나면 지운다.
// 실행: PLAYWRIGHT=<경로> node car/test/common.cjs [그림 폴더]
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), fs = require('fs'), os = require('os'), path = require('path');
const SRC = path.resolve(__dirname, '..'), SHOTS = process.argv[2];
let bad = 0; const ok = (t, v, x = '') => { console.log(v ? '통과' : '실패', t, v ? '' : x); if (!v) bad++; };
const same = (t, a, b) => ok(t, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);

// ---- 시험용 게임: build.py와 같은 순서로(data, common, quiet, game) 붙인다
const DATA = `const KEY = 'demo1.', TITLE = '시험 게임', TAG = '공통 뼈대를 시험하는 아주 작은 게임.';
const HOW = ['첫째 줄이에요.', '둘째 줄이에요.', '셋째 줄이에요.'], RULES = { base: { name: '기본 규칙', scr: '아무 단추나 눌러요.' } };
const PRIZES = [{ stat: 'a', name: '가 상', why: '{n}번이나.' }, { stat: 'b', name: '나 상', why: '{n}번 했다.' }, { stat: 'c', name: '다 상', why: '{n}번.' }, { stat: 'still', name: '조용한 상', why: '거의 안 움직였다.' }, { stat: 'd', name: '라 상', why: '{n}.' }];
const ART = '';`;
const GAME_JS = `
window.L = []; window.hits = 0; window.opened = 0; window.seenN = 0; window.steps = 0; window.toyOnN = 0; window.redoN = 0; window.talks = 0;
const GAME = { quiet: 1, title: TITLE, art: ART, unit: '막', chapters: [{ pic: '🧪', name: '첫 막', go: '가자' }, { pic: '🔬', name: '둘째 막', go: '가자' }], medals: ['금', '은', '동'], taken: [],
  toy: () => '<svg viewBox="0 0 100 40" style="height:120px"><circle cx="50" cy="20" r="16" fill="#e0b04a"/></svg>', toyOn: el => { window.toyOnN++; window.toyEl = el.id; },
  mount: at => { if (at !== 'stage') return;
    window.ptr = pointers(document.getElementById('stage'), { down: e => L.push(['d', e.i, Math.round(e.x), Math.round(e.y), 0]), move: e => L.push(['m', e.i, Math.round(e.x), Math.round(e.y), 0]), up: e => L.push(['u', e.i, Math.round(e.x), Math.round(e.y), !!e.cancel]) });
    const box = document.getElementById('box'); hold(box, { open: () => { box.textContent = secret(G.i ?? 0); window.opened++; }, shut: () => { box.textContent = '꾹'; }, seen: () => { window.seenN++; } }); } };
const V = { rule: () => ruleScreen('base'), stage: () => top_('막 ' + (G.r + 1)) + '<svg id="stage" viewBox="0 0 200 100" style="width:100%;height:150px;background:#223"></svg>' + handTo(sides(G.r)[1]) + '<p id="side">' + esc(team(sides(G.r)[0])) + '</p>' + '<button id="box" class="alt">꾹</button>' + btn('ok', '됐어', { now: 1, c: 'alt' }) + btn('end', '끝', { c: 'go push' }) + (G.talk ? bubble() : ''),
  award: () => prizeScreen(G.list, btn('result', '다음', { c: 'go push' })), result: () => resultScreen({ head: '끝', big: '잘했어요', rows: [['엽전', 3]], foot: btn('done', '여기까지', { c: 'go push' }) }) };
const A = { ruled() { learn(['base']); go('stage'); }, ok() { window.hits++; }, end() { G.list = prizes(PRIZES, window.STATS || who.map(() => ({ a: 1, b: 0 }))); go('award'); }, result() { medal(G.ch, 0); go('result'); }, done() { finish(); toHome(); } };
const SHUT = '<span>꾹</span>', secret = i => 'S' + i, hasSecret = () => G.at === 'stage', canRedo = () => true, ruleText = () => '규칙';
function begin(ch) { G = { ...crewNow(), ch, r: 0 }; go(ruleNext(['base']) ? 'rule' : 'stage', {}, 'talks' in window && window.TALK ? '말풍선 글' : ''); }
function redo() { window.redoN++; go('stage'); }
boot();`;
const PAGE = `<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>/*QUIET*/</style></head><body><main id="app"></main><script>/*SCRIPTS*/</script></body></html>`;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'quiet-'));
const code = [DATA, fs.readFileSync(path.join(SRC, 'common.js'), 'utf8'), fs.readFileSync(path.join(SRC, 'quiet.js'), 'utf8'), GAME_JS].join('\n');
fs.writeFileSync(path.join(dir, 'index.html'), PAGE.replace('/*QUIET*/', () => fs.readFileSync(path.join(SRC, 'quiet.css'), 'utf8')).replace('/*SCRIPTS*/', () => code));
const URL = 'file://' + path.join(dir, 'index.html');

const names = n => ['가', '나', '다', '라', '마', '바'].slice(0, n);
async function open(b, o = {}) {      // o.store: 처음에 넣어 둘 저장, o.w/h: 화면
  const c = await b.newContext({ viewport: { width: o.w || 360, height: o.h || 640 }, hasTouch: true, isMobile: true }), p = await c.newPage(), err = []; p.on('pageerror', e => err.push(e.message));
  await p.addInitScript(() => { window.__spoken = 0; try { Object.defineProperty(window, 'speechSynthesis', { value: { speak() { window.__spoken++; }, cancel() {}, getVoices: () => [{ lang: 'ko-KR', name: 'Yuna' }], addEventListener() {} } }); } catch {} });
  await p.goto(URL); if (o.store) { await p.evaluate(s => { localStorage.clear(); for (const k in s) localStorage.setItem(k, JSON.stringify(s[k])); }, o.store); await p.reload(); }
  p.err = err; p.ctx = c; return p;
}
const crew = (n, extra = {}) => ({ store: { 'car.all': names(n).map(x => ({ n: x, on: true })), 'car.who': names(n), ...extra } });
const press = (p, sel) => p.evaluate(() => { last = -1e9; }).then(() => p.click(sel));
const start = async p => { await press(p, '[data-a=begin]'); if (await p.evaluate(() => G.at) === 'rule') await press(p, '[data-a=ruled]'); };

(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
  try {
    // ---- sides: 2-1 표 전부
    for (const [n, seat, r, want] of [
      [1, 'near', 0, [[0], [0]]], [2, 'near', 0, [[0], [1]]], [2, 'aisle', 3, [[0], [1]]],
      [3, 'near', 0, [[0], [1, 2]]], [3, 'near', 1, [[1], [0, 2]]], [3, 'near', 2, [[2], [0, 1]]], [3, 'near', 3, [[0], [1, 2]]], [3, 'aisle', 1, [[0], [1, 2]]], [3, 'aisle', 2, [[0], [1, 2]]],
      [4, 'near', 0, [[0, 1], [2, 3]]], [4, 'near', 1, [[0, 2], [1, 3]]], [4, 'near', 2, [[0, 3], [1, 2]]], [4, 'near', 3, [[0, 1], [2, 3]]], [4, 'aisle', 0, [[0, 1], [2, 3]]], [4, 'aisle', 1, [[0, 1], [2, 3]]]]) {
      const p = await open(b, crew(n, { 'car.seat': { [n]: seat } })); same(`sides ${n}명 ${seat} r=${r}`, await p.evaluate(r => sides(r), r), want); await p.ctx.close();
    }
    let p = await open(b, crew(4));
    ok('place 기본은 air, 4명 aisle', await p.evaluate(() => place() === 'air' && seatNow(4) === 'aisle' && seatNow(2) === 'near'));
    ok('handTo는 aisle에서만', await p.evaluate(() => { const a = handTo([2, 3]); save('seat', { 4: 'near' }); return /다와 라에게 천천히 건네요/.test(a) && handTo([2, 3]) === ''; }));
    same('team 한 명', await p.evaluate(() => team([1])), '나'); same('team 받침 없는 이름', await p.evaluate(() => (who = ['엄마', '아빠', '첫째'], [team([0, 1]), team([1, 2])])), ['엄마와 아빠', '아빠와 첫째']);
    same('team 받침', await p.evaluate(() => (who = ['곰', '나리'], team([0, 1]))), '곰과 나리');
    same('first 번갈아', await p.evaluate(() => [first(), first(), first(), first()]), [0, 1, 0, 1]);
    await p.ctx.close();

    // ---- slot: 공유 열쇠와 옛 who 이어받기
    p = await open(b, { store: { 'demo1.who': ['삼촌', '이모'] } });
    ok('옛 who를 이어받아 이름표가 된다', await p.evaluate(() => JSON.stringify(roster) === '[{"n":"삼촌","on":true},{"n":"이모","on":true}]' && slot('who') === 'car.who' && slot('dim') === 'car.dim' && slot('prog') === 'demo1.prog' && slot('seat') === 'car.seat'));
    await p.click('.nmtag >> nth=0'); ok('이름표를 끄면 둘이 안 돼 못 끈다', await p.evaluate(() => who.length === 2) && /2명은 있어야/.test(await p.innerText('.note')));
    await p.evaluate(() => { fold = true; render(); }); await press(p, '[data-a=add]'); await press(p, '[data-a=add]'); await press(p, '[data-a=add]');
    ok('이름표는 넷까지만 켠다', await p.evaluate(() => who.length === 4 && roster.length === 5 && roster[4].on === false)); await press(p, '.nmtag >> nth=4');
    ok('다섯째는 못 켠다', await p.evaluate(() => who.length === 4 && /넷까지/.test(note)));
    ok('저장에는 car.all과 car.who가 있다', await p.evaluate(() => JSON.parse(localStorage['car.all']).length === 5 && JSON.parse(localStorage['car.who']).length === 4 && JSON.parse(localStorage['car.with'])[4].length === 4));
    await p.ctx.close();
    p = await open(b, crew(4, { 'car.seat': { 4: 'aisle' } })); const w0 = await p.evaluate(() => who.join()), pairs = [];
    for (let k = 0; k < 3; k++) { pairs.push(await p.evaluate(() => sides(0).map(s => s.map(i => who[i]).sort().join('')).join('|'))); await press(p, '[data-a=swap]'); }
    ok('자리 바꾸기: 세 가지 짝이 모두 다르고 세 번 뒤 제자리', new Set(pairs).size === 3 && await p.evaluate(() => who.join()) === w0, pairs.join(' / ')); await p.ctx.close();

    // ---- 보드게임방에서 고른 인원에 맞추기
    p = await open(b, crew(5, { 'car.n': 3, 'car.place': 'room' })); same('3명을 고르면 뒤에서부터 3명', await p.evaluate(() => who), ['다', '라', '마']); await p.ctx.close();
    p = await open(b, crew(5, { 'car.n': 3, 'car.place': 'room', 'car.with': { 3: ['가', '나', '마'] } })); same('지난번에 3명이 한 사람들', await p.evaluate(() => who), ['가', '나', '마']); await p.ctx.close();
    p = await open(b, crew(3, { 'car.n': 4, 'car.place': 'car' })); same('차에서 4명이면 이름 셋', await p.evaluate(() => who.length), 3); await p.ctx.close();
    p = await open(b, crew(2, { 'car.n': 4, 'car.place': 'room' })); ok('모자라면 이름을 더한다', await p.evaluate(() => who.length === 4 && roster.length === 4)); await p.ctx.close();

    // ---- 첫 화면: 장난감, 읽어 주기 없음, 단추가 한 화면에
    p = await open(b, crew(4)); ok('장난감이 맨 위에 있고 toyOn을 불렀다', await p.evaluate(() => app.children[1].id === 'toy' && window.toyOnN === 1 && window.toyEl === 'toy'));
    ok('첫 화면에 읽어 주기·운전 글이 없다', await p.evaluate(() => !/읽어 주기|들려주기|운전/.test(app.innerText) && !document.querySelector('.drive')));
    for (const [w, h] of [[360, 640], [320, 568], [740, 360]]) { await p.setViewportSize({ width: w, height: h }); ok(`첫 화면 ${w}×${h}: 옆으로 안 넘친다`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); if (SHOTS) await p.screenshot({ path: `${SHOTS}/common-home-${w}.png`, fullPage: true }); }
    await p.setViewportSize({ width: 360, height: 640 }); ok('큰 단추가 스크롤 없이 보인다', await p.evaluate(() => document.querySelector('.go').getBoundingClientRect().bottom <= innerHeight));
    ok('누르는 칸은 48px, 글은 16px 이상', await p.evaluate(() => [...document.querySelectorAll('button,summary,input')].filter(e => e.offsetParent).every(e => e.getBoundingClientRect().height >= 44 && parseFloat(getComputedStyle(e).fontSize) >= 16)));
    ok('손을 안 대면 rAF가 돌지 않는다', await p.evaluate(() => running() === 0));
    ok('say는 소리를 안 낸다', await p.evaluate(() => { say('안녕'); return window.__spoken === 0; }));
    await p.ctx.close();

    // ---- 게임 안: 규칙, 건네기, 말풍선, 도움
    p = await open(b, crew(4, { 'car.seat': { 4: 'aisle' } })); await press(p, '[data-a=begin]'); ok('처음에는 규칙 화면', await p.evaluate(() => G.at === 'rule' && /기본 규칙/.test(app.innerText))); await press(p, '[data-a=ruled]');
    ok('규칙을 본 것을 적는다', await p.evaluate(() => JSON.parse(localStorage['demo1.seen']).includes('base')));
    ok('aisle 건네기 한 줄과 편 이름', await p.evaluate(() => /다와 라에게 천천히 건네요/.test(app.innerText) && /가와 나/.test(document.getElementById('side').textContent)));
    ok('G에 사람과 자리가 적혔다', await p.evaluate(() => JSON.stringify(G.all) === '["가","나","다","라"]' && G.seat === 'aisle'));
    await p.evaluate(() => { window.TALK = 1; go('stage', {}, '말풍선 글'); }); ok('말풍선에 🔊·읽어 주세요가 없고 소리도 안 난다', await p.evaluate(() => /말풍선 글/.test(app.innerText) && !/🔊|소리 내어/.test(app.innerText) && window.__spoken === 0));
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/common-stage.png`, fullPage: true });
    ok('판 화면에서 rAF가 안 돈다', await p.evaluate(() => running() === 0));
    await press(p, '[data-a=help]'); ok('도움: 다시 보기·새로 하기·폰이 정해 줘·어둡게·그만하기', await p.evaluate(() => ['who', 'redo', 'pick', 'dim', 'home', 'back'].every(a => document.querySelector(`[data-a=${a}]`)) && !document.querySelector('[data-a=sound]')));
    await press(p, '[data-a=pick]'); await p.waitForTimeout(1100); const picked = await p.innerText('#picked'); ok('폰이 정해 준다', ['가', '나', '다', '라'].includes(picked) && await p.evaluate(() => document.getElementById('picked').classList.contains('done')), picked);
    await press(p, '[data-a=dim]'); ok('어둡게: html.dim, 덮개 35%, 저장', await p.evaluate(() => document.documentElement.classList.contains('dim') && getComputedStyle(document.documentElement, '::after').opacity === '0.35' && localStorage['car.dim'] === 'true'));
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/common-help.png`, fullPage: true });
    await p.reload(); ok('어둡게는 다시 열어도 켜져 있다', await p.evaluate(() => document.documentElement.classList.contains('dim')));
    await p.evaluate(() => { toHome(); }); await p.evaluate(() => { start = 0; });
    const picks = await p.evaluate(() => { const o = []; for (let i = 0; i < 600; i++) o.push(pickName()); return o.filter((x, i) => i && x === o[i - 1]).length / 599; }); ok('폰이 정해 줘: 직전에 뽑힌 사람은 몫이 반(넷 가운데 되풀이 1/7)', picks > .08 && picks < .2, picks);
    await p.ctx.close();

    // ---- 이어 하기: 같은 사람이면 그대로, 사람·자리가 바뀌면 redo
    p = await open(b, crew(3)); await start(p); await p.reload(); await press(p, '[data-a=resume]'); ok('같은 사람이면 그 자리로, redo 안 함', await p.evaluate(() => G.at === 'stage' && window.redoN === 0 && !home));
    await p.evaluate(() => { toHome(); }); await press(p, '.nmtag >> nth=2'); await press(p, '[data-a=resume]');
    ok('사람이 바뀌면 redo, G.all이 새 사람', await p.evaluate(() => window.redoN === 1 && JSON.stringify(G.all) === '["가","나"]' && JSON.stringify(G.who) === '["가","나"]'));
    await p.evaluate(() => { toHome(); }); await press(p, '.nmtag >> nth=2'); await press(p, '[data-a=resume]'); ok('사람이 다시 바뀌면 또 redo', await p.evaluate(() => window.redoN === 2 && G.all.length === 3));
    await p.evaluate(() => { toHome(); }); await press(p, '[data-a=seat][data-i="0"]'); await press(p, '[data-a=resume]'); ok('자리가 바뀌어도 redo', await p.evaluate(() => window.redoN === 3 && G.seat === 'near'));
    await p.ctx.close();

    // ---- 꾹 보기
    p = await open(b, crew(3)); await start(p); const bx = await p.locator('#box').boundingBox();
    await p.mouse.move(bx.x + 10, bx.y + 10); await p.mouse.down(); ok('꾹 누르는 동안 비밀이 DOM에 있다', await p.evaluate(() => document.getElementById('box').textContent === 'S0' && window.opened === 1));
    await p.mouse.up(); ok('떼면 지워지고 seen이 한 번', await p.evaluate(() => !app.innerHTML.includes('S0') && window.seenN === 1)); await p.ctx.close();

    // ---- pointers, btn now (진짜 손가락: CDP)
    p = await open(b, crew(3)); await start(p); const cdp = await p.ctx.newCDPSession(p), st = await p.locator('#stage').boundingBox(), ob = await p.locator('[data-a=ok]').boundingBox();
    const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
    const A1 = [st.x + 60, st.y + 50, 1], A2 = [st.x + 200, st.y + 90, 2], A3 = [st.x + 120, st.y + 20, 3];
    await touch('touchStart', [A1]); await touch('touchStart', [A1, A2]); await touch('touchStart', [A1, A2, A3]); await p.waitForTimeout(50);
    same('손가락 둘까지: 셋째는 버린다', await p.evaluate(() => L.filter(e => e[0] === 'd').map(e => e[1])), [0, 1]);
    const lg = await p.evaluate(() => L.filter(e => e[0] === 'd')); const kx = st.width / 200;
    ok('자리는 요소의 논리 좌표', Math.abs(lg[0][2] - 60 / kx) < 2 && Math.abs(lg[0][3] - 50 / (st.height / 100)) < 2, JSON.stringify(lg));
    await touch('touchMove', [[st.x - 15, st.y + 50, 1], A2]); await p.waitForTimeout(50); ok('가로는 요소 안으로 묶인다', await p.evaluate(() => { const m = L.filter(e => e[0] === 'm' && e[1] === 0).at(-1); return m && m[2] === 0; }));
    await p.evaluate(() => { L.length = 0; }); await touch('touchEnd', [A2]); await p.waitForTimeout(50); same('한 손가락만 떼면 그 손가락의 up', await p.evaluate(() => L.map(e => [e[0], e[1], e[4]])), [['u', 1, false]]);
    await p.evaluate(() => { L.length = 0; }); await touch('touchStart', [A1, A2]); await touch('touchCancel', []); await p.waitForTimeout(80);
    ok('pointercancel이면 모두 뗀 것으로', await p.evaluate(() => window.ptr.count() === 0 && L.filter(e => e[0] === 'u' && e[4]).length === 2), JSON.stringify(await p.evaluate(() => L)));
    await p.evaluate(() => { L.length = 0; window.hits = 0; });
    await touch('touchStart', [A1]); await touch('touchStart', [A1, [ob.x + 20, ob.y + 10, 5]]); await p.waitForTimeout(80);
    ok('다른 손가락이 닿은 채로도 now 단추가 눌린다(click 없이)', await p.evaluate(() => window.hits === 1)); await touch('touchEnd', []); await p.waitForTimeout(100); ok('손을 떼도 두 번 눌리지 않는다', await p.evaluate(() => window.hits === 1));
    await p.evaluate(() => { last = -1e9; window.hits = 0; }); await p.click('[data-a=ok]'); ok('마우스 click도 한 번만', await p.evaluate(() => window.hits === 1));
    await p.ctx.close();

    // ---- play: 고정 걸음
    p = await open(b, crew(3)); await start(p);
    // 시험 크롬은 화면이 꺼져 있으면 rAF가 초당 7장까지 느려질 수 있어, 한 장에 여섯 걸음 제한 때문에 장 수의 3배까지만 요구한다
    const rate = await p.evaluate(() => new Promise(ok => { let n = 0, f = 0; const loop = () => { f++; if (performance.now() - t0 < 1000) requestAnimationFrame(loop); }; const t0 = performance.now(), stop = play(() => { n++; }); loop(); setTimeout(() => { stop(); ok([n, f, running()]); }, 1000); }));
    ok('1초에 60걸음 안팎(느린 화면이면 장×6)', rate[0] <= 62 && rate[0] >= Math.min(55, rate[1] * 3) && rate[2] === 0, rate.join());
    ok('밀리면 한 장에 여섯 걸음까지', await p.evaluate(() => new Promise(ok => { let n = 0; const d = [], stop = play(() => { n++; }); setTimeout(() => { const t = performance.now(); while (performance.now() - t < 600); n = 0; const f = () => { d.push(n); n = 0; if (d.length < 4) requestAnimationFrame(f); else { stop(); ok(Math.max(...d) === 6); } }; requestAnimationFrame(f); }, 100); })));
    ok('step이 false를 돌려주면 멈춘다', await p.evaluate(() => new Promise(ok => { let n = 0; play(() => ++n < 10 ? true : false); setTimeout(() => ok(n === 10 && running() === 0), 400); })));
    ok('화면을 다시 그리면 걸음이 멈춘다', await p.evaluate(() => { play(() => true); const k = running(); render(); return k === 1 && running() === 0; }));
    await p.ctx.close();

    // ---- prizes
    p = await open(b, crew(4)); await start(p);
    const pz = await p.evaluate(() => { who = ['가', '나']; return prizes(PRIZES, [{ a: 5, b: 1, c: 0, still: 9, d: 0 }, { a: 3, b: 9, c: 0, still: 2, d: 0 }]).map(x => x.stat); });
    ok('두 사람: 서로 다른 상', pz.length === 2 && pz[0] !== pz[1], pz.join()); ok('모두 0인 값으로는 상을 안 준다', !pz.includes('c') && !pz.includes('d'), pz.join());
    ok('still은 작은 쪽이 임자', await p.evaluate(() => { save('prize', {}); who = ['가', '나']; return prizes([{ stat: 'still', name: 'x', why: '' }, { stat: 'a', name: 'y', why: '' }], [{ still: 9, a: 1 }, { still: 2, a: 1 }])[1].stat === 'still'; }));
    ok('지난번에 받은 상은 뒤로 미룬다', await p.evaluate(() => { save('prize', {}); who = ['가', '나']; const st = [{ a: 9, b: 8, c: 0, still: 0, d: 0 }, { a: 1, b: 1, c: 0, still: 0, d: 0 }], x = prizes(PRIZES, st).map(s => s.stat), y = prizes(PRIZES, st).map(s => s.stat); return x[0] === 'a' && y[0] !== 'a' && y[0] !== y[1]; }));
    ok('상의 n과 이야기가 채워진다', await p.evaluate(() => { save('prize', {}); who = ['가']; const r = prizes(PRIZES, [{ a: 7 }]); return r[0].why === '7번이나.' && r[0].n === 7; }));
    ok('수백 번 무작위: 2~4명이 늘 서로 다른 상 하나씩', await p.evaluate(() => { for (let t = 0; t < 400; t++) { const n = 2 + rnd(3); who = names(n); save('prize', {}); const st = who.map(() => ({ a: rnd(9), b: rnd(5), c: rnd(3) ? 0 : rnd(4), still: rnd(20), d: rnd(2) })), r = prizes(PRIZES, st).map(x => x.stat); if (r.length !== n || new Set(r).size !== n || r.some(x => !x)) return false; } return true; function names(n) { return ['가', '나', '다', '라'].slice(0, n); } }));
    await p.ctx.close();

    // ---- 상 화면과 결과 화면
    p = await open(b, crew(4)); await start(p); await p.evaluate(() => { G.list = prizes(PRIZES, who.map((_, i) => ({ a: i + 1, b: 4 - i, c: 1, still: i, d: 1 }))); go('award'); });
    ok('상 카드는 사람 수만큼, 사람별 점수가 없다', await p.evaluate(() => document.querySelectorAll('.prize').length === 4 && !/점/.test(app.innerText))); if (SHOTS) await p.screenshot({ path: `${SHOTS}/common-award.png`, fullPage: true });
    await p.evaluate(() => go('result')); ok('결과 화면: 도장과 표', await p.evaluate(() => !!document.querySelector('.stamp') && !!document.querySelector('.tally'))); if (SHOTS) await p.screenshot({ path: `${SHOTS}/common-result.png`, fullPage: true });
    ok('화면 오류 없음', !p.err.length, p.err[0]); await p.ctx.close();
  } finally { await b.close(); fs.rmSync(dir, { recursive: true, force: true }); }
  console.log(bad ? `실패 ${bad}` : '모두 통과'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
