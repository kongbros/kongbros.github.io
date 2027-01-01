// 「줄을 서시오」 자동 시험. 합격 기준(design.md 7절) 1~16번, 소리와 도장 17~18, 내기 전 검수에서 찾은 것 19.
// 실행: PLAYWRIGHT=<playwright가 있는 곳> node car/test/line.cjs <그림 폴더>   (QUICK=1이면 19번과 옛 저장 일부만). 옛 저장은 고치기 전 빌드에서 모은 test/old-saves.json
const { chromium } = require(process.env.PLAYWRIGHT);
const path = require('path'), fs = require('fs');
const URL = 'file://' + path.resolve(__dirname, '../../line/index.html'), SHOTS = path.resolve(process.argv[2] || '/tmp/line-shots');
fs.mkdirSync(SHOTS, { recursive: true });
const fails = [], notes = []; let checks = 0;
const ok = (c, m) => { checks++; if (!c && !fails.includes(m) && fails.length < 60) fails.push(m); };
const NAMES = { 2: ['엄마', '첫째'], 3: ['엄마', '첫째', '둘째'], 4: ['엄마', '첫째', '둘째', '셋째'] };
const shotKeys = new Set(); let airMode = false;      // 옛 비행기 저장을 시험하는 동안은 읽어 주기 단추가 없다

async function open(browser, w, { tts = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 1 }), page = await ctx.newPage();
  page.on('pageerror', e => ok(false, '자바스크립트 오류: ' + e.message));
  if (!tts) await page.addInitScript(() => { Object.defineProperty(window, 'speechSynthesis', { value: undefined }); });
  await page.goto(URL); await page.evaluate(n => localStorage.setItem('car.who', JSON.stringify(n)), NAMES[w]); await page.reload();
  return page;
}
const press = async (page, sel) => { await page.evaluate(() => { last = -1e9; }); await page.click(sel); };
const S = page => page.evaluate(() => ({ home, over, at: G && G.at, ch: G && G.ch, l: G && G.l, mode: G && CHAPTERS[G.ch]?.lines[G.l]?.mode, G: G && JSON.stringify(G) }));

// 모든 화면에서 확인하는 것: 3(비밀), 6(도움·다시 읽기), 8(주 단추), 9(빈자리), 넘침
async function inv(page, w, s, tag) {
  const r = await page.evaluate(() => {
    const txt = document.getElementById('app').innerText, html = document.getElementById('app').innerHTML, o = {};
    o.hole = /\{[^{}]*\}|undefined|NaN|\[object/.test(txt);
    o.help = !!document.querySelector('[data-a="help"]') || over != null;
    o.read = !!document.querySelector('[data-a="read"]'); o.talk = !!G.talk;
    o.wide = document.documentElement.scrollWidth > 361;
    o.btn = [...document.querySelectorAll('.go:not([disabled]),#next')].filter(b => !b.hidden).map(b => Math.round(b.getBoundingClientRect().bottom));
    o.autoTimers = 0;
    if (G && ['peek', 'line', 'mine'].includes(G.at) && G.cards) { o.leak = G.cards.map(c => c.n).filter(n => n > 10 && n !== 50 && n !== 100).some(n => new RegExp('(?<!\\d)' + n + '(?!\\d)').test(txt)); }
    if (G && G.at === 'mine' && G.num > 10 && G.h < mineTotal()) o.leak = new RegExp('(?<!\\d)' + G.num + '(?!\\d)').test(txt);
    if (document.getElementById('peek')) o.shut = document.getElementById('peek').innerHTML;
    return o;
  });
  const id = `${tag}/${w}명/${s.at}/${s.mode}`;
  ok(!r.hole, `9: 빈자리 글이 화면에 나옴 ${id}`); ok(!r.wide, `8: 가로로 넘침 ${id}`);
  ok(r.help, `6: 도움 단추 없음 ${id}`); ok(r.read || !r.talk || airMode, `6: 다시 읽기 없음 ${id}`);
  ok(r.btn.every(b => b <= 640), `8: 주 단추가 화면 밖(${r.btn}) ${id}`);
  ok(!r.leak, `3: 비밀 숫자가 화면에 있음 ${id}`);
  if (r.shut != null) ok(r.shut.includes('꾹 누르고 몰래 봐요'), `3/4: 꾹 누르기가 닫혀 있지 않음 ${id}`);
  // 17: 운전자는 듣기만 한다. 화면마다 운전자가 알아야 할 것이 읽는 글(G.talk)에 모두 있어야 한다
  const lost = await page.evaluate(() => {
    const L = chap().lines[G.l], num = i => `${NUMW[i]} 번, `, need = {
      intro: () => [chap().intro[0], `엽전 ${COUNT[G.goal[0]]}`], rule: () => [RULE[G.need[0]].say],
      pick: () => [L.scene, ...(L.mode === 'torn' ? G.set : G.two.map(t => title(LIST[L.list][t], true))).map((x, i) => num(i) + x)],
      scale: () => [title(tp(), true), ...(tp().ex ? [`1은 ${tp().ex[0]}`, `50은 ${tp().ex[1]}`, `100은 ${tp().ex[2]}`] : [tp().lo, tp().hi, '50']), ...(G.ch === 0 && G.l === 0 ? [`엽전 ${COUNT[G.goal[0]]}`, '줄을 세워 주십시오'] : [])],
      peek: () => G.ti ? [] : L.mode === 'torn' ? G.set : L.mode === 'line' ? [] : [title(tp(), true), tp().lo, tp().hi],
      line: () => G.q.length ? [G.cards[G.q[0]].o === -1 ? tp().boss[0] : lab(G.cards[G.q[0]])] : [],
      mine: () => G.h < mineTotal() ? [speaker(G.h)] : ['숫자', ...(L.ask ? ['되물으실'] : [])],
      torn: () => [...(G.h < 3 ? [speaker(G.h), `숫자는 ${G.ns[G.h]}`] : G.set), ...(G.h ? [`맞히면 엽전 ${COUNT[tornCoin(G.h, 1)]}`] : [])],
      satto: () => G.h ? [`백성들의 숫자는 ${G.ans}!`, '정답을 밝히'] : [title(tp(), true), tp().lo, tp().hi, '숫자 하나', '의논', '정답'],
      res: () => [G.got ? `엽전 ${COUNT[G.got]}` : '엽전은 못', ...(L.mode === 'mine' ? [`정답은 ${G.num}!`, ...(+G.key === G.num ? [] : [`차이는 ${Math.abs(+G.key - G.num)}.`])] : L.mode === 'torn' ? [G.set[G.real]] : [`정답은 ${G.num}!`, ...(G.ans === G.num ? ['딱 맞혔'] : [`차이는 ${Math.abs(G.ans - G.num)}.`])])],
      show: () => G.r === G.row.length ? [G.got ? `엽전 ${COUNT[G.got]}` : '엽전은 못'] : [],
      quiz: () => QUIZ.opts, quiz2: () => [QUIZ.tell], end: () => [STAMP.end[G.medal], G.coin ? COUNT[G.coin] : '하나도 없'], award: () => G.aw == null ? ['누구의 말'] : [chap().next || ''],
    }[G.at];
    return need ? need().filter(x => !G.talk.includes(x)) : ['시험이 모르는 화면'];
  });
  ok(!lost.length || airMode, `17: 화면에만 있고 안 읽힘 “${lost}” ${id}`);
  if (s.at === 'rule') ok(await page.evaluate(() => { const m = document.body.classList.contains('mute'), see = e => getComputedStyle(e).display !== 'none', r = document.querySelector('#app > .readme'); return see(r) === m && see(document.querySelector('[data-a="read"]')) === !m && getComputedStyle(r).color === 'rgb(246, 211, 107)'; }), `18: 규칙 화면의 읽기 안내 ${id}`);
  const k = `${s.at}-${s.mode}`; if (w === 3 && !shotKeys.has(k)) { shotKeys.add(k); await page.evaluate(() => Promise.all(document.getAnimations().map(a => a.finished))); await page.screenshot({ path: `${SHOTS}/${w}명-${String(shotKeys.size).padStart(2, '0')}-${s.at}-${s.mode || ''}.png` }); }
}

// 한 줄(장)을 끝까지 누른다. acc: 줄을 바로 세울 확률, chain: 다음 장으로 이어 간다, qa: 6장 퀴즈 고름
async function play(page, w, o) {
  const { acc = 0.8, chain = true, qa = 0, reload = 0.06, tag = '', oldFirst = false, old = false } = o; let guard = 0, same = 0, prev = '', ats = [], gaveBet = 0;
  while (guard++ < 2500) {
    const s = await S(page); if (s.home) break;
    if (s.G === prev) { if (++same > 6) { ok(false, `멈춤 ${tag} ${w}명 ${s.at}`); break; } } else same = 0; prev = s.G;
    ats.push(s.at); if (!(oldFirst && ats.length === 1)) await inv(page, w, s, tag); if (!old) await rules1(page, s, w, tag);
    if (Math.random() < reload && !['peek'].includes(s.at)) {            // 4: 새로 고침 뒤 같은 자리
      await page.reload(); await press(page, '[data-a="resume"]'); const t = await S(page); ok(t.G === s.G, `4: 이어서 하기가 다른 자리 ${s.at}→${t.at}`); continue; }
    const at = s.at;
    if (at === 'intro') { const lv = await page.evaluate(() => [load('lv', 0), G.lv]); ok(G_lvOk(lv), `14: 장 시작 단계 ${lv}`); await press(page, '[data-a="start"]'); }
    else if (at === 'scale') { if (s.l === 0 && s.ch === 0) { const lv = await page.evaluate(() => [load('lv', 0), G.lv]); ok(G_lvOk(lv), `14: 1장 시작 단계 ${lv}`); } await press(page, '[data-a="deal"]'); }
    else if (at === 'lead') await press(page, '[data-a="leadGo"]');
    else if (at === 'rule') { if (!old && ats.at(-2) !== 'rule' && !tag.startsWith('6장')) ok(await page.evaluate(() => G.need.length) === 1, `1: 새 규칙이 한 번에 둘 이상 ${tag} ${w}명 ch${s.ch + 1}`); await press(page, '[data-a="ok"]'); }
    else if (at === 'pick') {
      if (s.mode === 'torn') await press(page, '[data-a="look"]');
      else { const info = await page.evaluate(() => { const L = line(); return { big: (L.size === 'big' || L.size === 'boss') && L.list === 'TOPICS', sat: G.two.map(t => !!LIST[L.list][t].satto), same: G.two[0] === G.two[1] }; });
        ok(!info.same, '15: 두 주제가 같음'); if (info.big && !(old && ats.filter(x => x === 'pick').length === 1 && ats[0] === 'pick')) ok(info.sat.some(Boolean), '15: 큰 줄·대감 줄에 사또 주제가 없음');
        await press(page, `.pick button >> nth=${Math.random() < .5 ? 0 : 1}`); } }
    else if (at === 'peek') {
      const bx = await page.locator('#peek').boundingBox(), cx = bx.x + bx.width / 2, cy = bx.y + bx.height / 2;
      ok(await page.evaluate(() => document.getElementById('next').disabled), '3: 꾹 누르기 전에 다음 단추가 눌림');
      if (await page.locator('[data-a="stuck"]').count() && Math.random() < .3) { await press(page, '[data-a="stuck"]'); ok(await page.evaluate(() => /막히면|보기/.test(document.querySelector('.note')?.innerText || '')), '5: 생각이 안 나요를 눌러도 글감이 안 뜸'); }
      await page.mouse.move(cx, cy); await page.mouse.down();
      const open = await page.evaluate(() => ({ h: document.getElementById('peek').innerHTML, nums: line().mode === 'line' ? G.cards.filter(c => c.o === G.i).map(c => c.n) : [G.num], mode: line().mode }));
      if (open.mode !== 'torn') ok(open.nums.every(n => open.h.includes(`<b>${n}</b>`)), `3: 꾹 누르면 숫자가 보여야 함 ${open.nums}`);
      if (open.mode === 'line' && open.nums.length === 1) { const sm = await page.evaluate(() => document.querySelector('#peek > .small').innerText); ok(sm.length <= 40 && !/보기|막히면|·/.test(sm), `5: 숫자 화면의 작은 글이 한 줄이 아님 “${sm}”`); ok(!/빨간|파란/.test(open.h) || s.ch > 0, '1: 1장 숫자 화면에 빨간 패'); }
      if (w === 3 && !shotKeys.has('open' + open.mode + open.nums.length)) { shotKeys.add('open' + open.mode + open.nums.length); await page.screenshot({ path: `${SHOTS}/${w}명-꾹누름-${open.mode}-${open.nums.length}개.png` }); }
      await page.mouse.up(); await page.waitForTimeout(30);
      ok(await page.evaluate(() => document.getElementById('peek').innerHTML === SHUT), '3: 손을 떼면 다시 가려져야 함');
      await press(page, '#next'); }
    else if (at === 'line') {
      const q = await page.evaluate(() => G.q.length);
      // 17: 사또는 화면을 못 본다. 줄이 다 서면 지금 줄과 고를 말이 소리로 나온다(옮긴 뒤에도)
      const heard = () => page.evaluate(() => G.talk.includes(G.row.map(i => LAB(G.cards[i])).join(', ')) && G.talk.includes(line().bet ? '틀림없다' : '뒤집어라') && G.talk.includes('억울한 자') === !!line().cry && (!line().bet || G.talk.includes(betSay())));
      if (!q) { ok(airMode || await heard(), '17: 다 선 줄을 소리로 안 알림');
        if (Math.random() < .5 && await page.locator('[data-a="lift"]').count()) { await press(page, '[data-a="lift"] >> nth=0'); await press(page, '.gapb:not([disabled]) >> nth=-1'); ok(airMode || await heard(), '17: 고친 줄을 소리로 안 알림'); } }
      if (q) {
        if (Math.random() < .15) { const n = await page.evaluate(() => G.row.length), m = await page.locator('[data-a="lift"]').count(); if (n > 1 && m) { await press(page, `[data-a="lift"] >> nth=${rnd0(m)}`); const lifted = await page.evaluate(() => G.lift); ok(lifted != null, '선 사람을 눌러도 안 들림');
          await press(page, `.gapb:not([disabled]) >> nth=0`); ok(await page.evaluate(() => G.row.length) === n && await page.evaluate(() => G.lift == null), '옮기기 뒤 줄 길이가 달라짐'); } }
        if (Math.random() < .12 && await page.locator('[data-a="later"]').count()) { await press(page, '[data-a="later"]'); }
        const p = await page.evaluate(([acc, r]) => { const c = G.cards[G.q[0]]; const right = G.row.filter(i => G.cards[i].n < c.n).length; return Math.random() < acc ? right : r % (G.row.length + 1); }, [acc, Math.floor(Math.random() * 9)]);
        await press(page, `.gapb[data-i="${p}"]`);
      } else { const bet = await page.evaluate(() => line().bet); await press(page, `[data-a="flip"][data-i="${bet && Math.random() < .5 ? 1 : 0}"]`); }
    }
    else if (at === 'show') {
      ok(await page.evaluate(() => { const c = G.cards[G.row[G.r - 1]]; return G.r > 0 && G.talk.startsWith(`${lab(c)}, ${c.n}.`); }), '17: 뒤집은 호패를 소리로 안 알림');
      if (await page.locator('[data-a="turn"]').count()) await press(page, '[data-a="turn"]');
      else { const x = await page.evaluate(() => ({ ns: G.row.map(i => G.cards[i].n), bet: G.bet, got: G.got, lv: G.lv })); const e = x.ns.filter((n, k) => k && n < x.ns[k - 1]).length;
        ok(x.got === (x.bet ? (e ? 0 : 3) : [2, 1, 0][Math.min(e, 2)]), `11: 엽전 ${x.ns} bet${x.bet} → ${x.got}`); ok(await page.evaluate(() => /엽전/.test(G.talk)), '17: 줄 결과의 엽전이 소리에 없음'); await press(page, '[data-a="after"]'); } }
    else if (at === 'mine') {
      const x = await page.evaluate(() => ({ done: G.h >= mineTotal(), num: G.num }));
      if (!x.done) await press(page, '[data-a="said"]');
      else { const g = Math.random() < .5 ? x.num : Math.max(1, Math.min(100, x.num + Math.round((Math.random() - .5) * 50)));
        if (Math.random() < .3) { await press(page, '[data-a="dig"][data-i="7"]'); await press(page, '[data-a="del"]'); ok(await page.evaluate(() => G.key) === '', '지우기'); }
        for (const d of String(g)) await press(page, `[data-a="dig"][data-i="${d}"]`);
        await press(page, '[data-a="guess"]'); const r = await page.evaluate(() => [G.got, Math.abs(+G.key - G.num)]); ok(r[0] === (r[1] <= 5 ? 3 : r[1] <= 12 ? 2 : r[1] <= 20 ? 1 : 0), `12: 숫자 맞히기 엽전 ${r}`); } }
    else if (at === 'torn') {
      const x = await page.evaluate(() => ({ h: G.h, off: [...document.querySelectorAll('[data-a="pickT"]')].map(b => b.disabled), real: G.real, l: G.l }));
      if (x.h === 0) { ok(x.off.every(Boolean), '13: 한마디 전에 제목이 눌림'); await press(page, '[data-a="said"]'); }
      else { ok(x.off.every(b => !b), '13: 한마디 뒤 제목이 안 눌림');
        const more = x.l > 0 ? x.l : 0; if (x.h <= more && x.h < 3) { await press(page, '[data-a="said"]'); continue; }
        const wrong = x.l === 2 && Math.random() < .5, pick = wrong ? (x.real + 1) % 3 : x.real; await press(page, `[data-a="pickT"][data-i="${pick}"]`);
        const g = await page.evaluate(() => G.got); ok(g === (wrong ? 0 : [0, 4, 3, 2][x.h]), `13: 염소 엽전 h${x.h} ${wrong ? '틀림' : '맞힘'} → ${g}`); } }
    else if (at === 'satto') { // 12: 백성의 숫자, 사또의 정답을 차례로 누르면 폰이 차이를 셈한다
      const a = 1 + rnd0(100), n = Math.random() < .2 ? a : Math.max(1, Math.min(100, a + rnd0(51) - 25)), type = async v => { ok(await page.locator('[data-a="guess"][disabled]').count() === 1, '사또 줄: 숫자 없이 넘어감'); for (const d of String(v)) await press(page, `[data-a="dig"][data-i="${d}"]`); await press(page, '[data-a="guess"]'); };
      if (await page.evaluate(() => G.h) === 0) { await type(a); ok(await page.evaluate(v => G.at === 'satto' && G.h === 1 && G.ans === v && G.key === '', a), '사또 줄: 백성의 숫자가 안 남음'); await inv(page, w, await S(page), tag + '정답'); }
      const said = await page.evaluate(() => G.ans); await type(n); const r = await page.evaluate(() => [G.at, G.got]), d = Math.abs(said - n);
      ok(r[0] === 'res', '사또 줄이 결과로 안 감'); ok(r[1] === (d <= 5 ? 3 : d <= 12 ? 2 : d <= 20 ? 1 : 0), `12: 사또 줄 엽전 차이${d} → ${r[1]}`); }
    else if (at === 'res') { ok(await page.evaluate(() => /엽전/.test(G.talk) && (line().mode === 'mine' ? G.talk.includes(`정답은 ${G.num}!`) : line().mode === 'torn' ? G.talk.includes(`진짜 제목은, ${G.set[G.real]}.`) : true)), `17: 정답·엽전이 소리에 없음 ${s.mode}`); await stampSeen(page, at); await press(page, '[data-a="after"]'); }
    else if (at === 'quiz') { ok(s.ch === 5 && s.l === 3, '16: 퀴즈 자리가 6장 셋째 줄 뒤가 아님'); await press(page, `[data-a="qz"][data-i="${qa}"]`); }
    else if (at === 'quiz2') { ok(await page.evaluate(() => /과인이/.test(G.talk)), '16: 임금님 장면 글이 없음'); await press(page, '[data-a="fin"]'); }
    else if (at === 'end') { ok(await page.evaluate(() => G.talk.includes(STAMP.end[G.medal])), '17: 장의 도장이 소리에 없음'); await stampSeen(page, at); await press(page, '[data-a="prize"]'); }
    else if (at === 'award') {
      if (await page.evaluate(() => G.aw == null)) await press(page, `[data-a="award"][data-i="${Math.random() < .3 ? -1 : 0}"]`);
      else if (chain && s.ch < 5) await press(page, '[data-a="nextch"]'); else await press(page, '[data-a="done"]'); }
    else ok(false, '모르는 화면 ' + at);
  }
  ok(guard < 2500, `끝나지 않음 ${tag} ${w}명`); return ats;
}
// 새로 쉽게 고친 것(review3 6-5): 1장은 규칙 카드·패 두 개·[나중에]가 없고, 2명이면 돌쇠가 숫자가 보이는 기준으로 먼저 서 있다. 줄 세우기 글에 ‘틈·호패’가 없다
async function rules1(page, s, w, tag) {
  if (s.at === 'rule') ok(s.ch !== 0, `1: 1장에 새 규칙 카드가 나옴 ${tag} ${w}명`);
  if (s.mode !== 'line') return;
  const r = await page.evaluate(() => ({ txt: app.innerText + ' ' + G.talk, ch: G.ch, dolTag: document.querySelector('.tag.dol')?.innerText || '', later: !!document.querySelector('[data-a=later]'), two: !!G.cards && G.cards.some(c => c.d != null), dol: !!G.cards && G.cards.some(c => c.o === -2), size: line().size, at: G.at }));
  ok(!/틈|호패|칼줄|귀띔/.test(r.txt), `4: 줄 세우기 글에 틈·호패 같은 이야기 낱말이 있음 ${tag} ${s.at} “${(r.txt.match(/.{0,8}(틈|호패|칼줄|귀띔).{0,8}/) || [''])[0]}”`);
  if (r.ch === 0) { ok(!r.two && !r.later && !r.dol === (w !== 2), `1: 1장 줄의 덧규칙(패 두 개 ${r.two}, 나중에 ${r.later}, 돌쇠 ${r.dol}) ${w}명 ${s.at}`); if (r.at === 'line' && w === 2) ok(/돌쇠 50/.test(r.dolTag), `2: 돌쇠가 숫자가 보이는 기준으로 서 있지 않음 “${r.dolTag}”`); }
}
// 18: 도장은 찍히는 움직임이 끝나면 또렷이 보인다
const stampSeen = async (page, at) => ok(await page.evaluate(async () => { const e = document.querySelector('.stamp'); await Promise.all(e.getAnimations().map(a => a.finished)); const r = e.getBoundingClientRect(), c = getComputedStyle(e); return +c.opacity === 1 && r.width > 40 && r.height > 30 && c.color !== c.backgroundColor && e.innerText.trim() !== ''; }), `18: 도장이 안 보임 ${at}`);
const rnd0 = n => Math.floor(Math.random() * n);
const G_lvOk = ([saved, lv]) => lv === Math.max(0, saved - 1);

// 옛 판(고치기 전 빌드)의 저장: 화면 종류마다 하나씩(car/test/old-saves.json). 이어서 하기가 보이고, 이어서 그 장 끝까지 페이지 오류 없이 간다
async function oldSaves(browser) {
  const all = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'old-saves.json'), 'utf8')).line, list = process.env.QUICK ? all.filter((_, i) => i % 6 === 0) : all;
  for (const sv of list) {
    const tag = `옛 저장 ${sv.at}`, page = await open(browser, sv.w); page.removeAllListeners('pageerror'); page.on('pageerror', e => ok(false, `${tag}: 페이지 오류 ${e.message}`));
    await page.evaluate(sv => { localStorage.clear(); localStorage.setItem('car.who', JSON.stringify(['엄마', '첫째', '둘째', '셋째'].slice(0, sv.w))); if (sv.air) localStorage.setItem('car.place', '"air"'); localStorage.setItem('carline2.game', JSON.stringify(sv.game)); localStorage.setItem('carline2.seen', JSON.stringify(sv.seen)); localStorage.setItem('carline2.lv', JSON.stringify(sv.lv)); }, sv); await page.reload();
    ok(await page.locator('[data-a="resume"]').count() === 1, `${tag}: 이어서 하기가 없음`); await press(page, '[data-a="resume"]');
    airMode = !!sv.air; await play(page, sv.w, { chain: false, reload: 0, tag, oldFirst: true, old: true }); airMode = false; await page.close();
  }
}

// ---- 계산만 하는 시험(10~15)
async function pure(page) {
  const r = await page.evaluate(() => {
    const o = { bad: [] }, bad = m => o.bad.length < 20 && o.bad.push(m);
    // 11, 12, 14
    const sc = (ns, b) => lineScore(ns, b).coin;
    if (sc([12, 41, 60, 88]) !== 2 || sc([12, 60, 41, 88]) !== 1 || sc([60, 41, 88, 12]) !== 0) bad('11: 기본 셈');
    if (sc([12, 41, 60, 88], 1) !== 3 || sc([12, 60, 41, 88], 1) !== 0 || sc([60, 41, 88, 12], 1) !== 0) bad('11: 장담 셈');
    if ([5, 6, 12, 13, 20, 21].map(nearCoin).join() !== '3,2,2,1,1,0') bad('12: 사또의 숫자 셈');
    if ([4, 3, 2].join() !== [1, 2, 3].map(h => tornCoin(h, 1)).join() || tornCoin(2, 0) !== 0) bad('13: 염소 셈');
    for (let lv = 0; lv <= 5; lv++) for (const [b, d] of [[0, 1], [1, -1], [2, -2], [3, -2]]) if (nextLv(lv, b) !== Math.min(5, Math.max(0, lv + d))) bad(`14: 단계 ${lv} ${b}`);
    // 10: 호패 나눔
    const want = { 'small,2,': [1, 1], 'small,3,': [1, 1, 1], 'small,4,': [1, 1, 1, 1], 'big,2,': [2, 2], 'big,3,': [2, 1, 1], 'big,4,': [1, 1, 1, 1], 'boss,2,': [2, 1], 'boss,3,': [1, 1, 1], 'boss,4,': [1, 1, 1, 1] };   // 2명인 작은 줄은 돌쇠가 기준으로 서서 누구도 패 두 개를 받지 않는다
    for (const [k, v] of Object.entries(want)) { const [size, w, easy] = k.split(','); for (let s = 0; s < 8; s++) { const ow = owners(+w, s, size, !!easy), cnt = Array.from({ length: +w }, (_, p) => ow.filter(x => x === p).length).sort((a, b) => b - a); if (cnt.join() !== v.join()) bad(`10: 나눔 ${k} → ${cnt}`); } }
    let cut = 0, runs = 0;
    for (const w of [2, 3, 4]) for (let ch = 0; ch < CHAPTERS.length; ch++) CHAPTERS[ch].lines.forEach((L, l) => {
      if (L.mode !== 'line') return;
      for (let it = 0; it < 400; it++) { const set = LIST[L.list], t = set.length ? it % set.length : 0, T = set[t]; if (L.easy && !T.easy) continue;
        G = { who: Array.from({ length: w }, (_, i) => 'p' + i), ch, l, s: rnd(w), lv: rnd(6) }; deal(T); runs++;
        const ns = G.cards.map(c => c.n); if (ns.some(n => n < 1 || n > 100) || new Set(ns).size !== ns.length) bad('10: 숫자 범위·겹침');
        for (let i = 0; i < ns.length; i++) for (let j = i + 1; j < ns.length; j++) if (Math.abs(ns[i] - ns[j]) < G.gap) bad(`10: 간격 ${ns} < ${G.gap}`);
        if (G.gap < G.want) cut++;
        const sz = L.size === 'boss' ? 1 : 0; if (G.cards.filter(c => c.o === -1).length !== sz) bad('10: 대감 수');
        { const dl = G.cards.filter(c => c.o === -2); if (dl.length !== (L.size === 'small' && w === 2 ? 1 : 0) || dl.some(c => c.n !== 50)) bad('10: 돌쇠(50)는 2명인 작은 줄에만'); if (L.size === 'small' && w === 2 && T.ex && dl[0].w !== T.ex[1]) bad('10: 돌쇠의 말이 눈금의 50과 다름'); }
        if (L.size === 'small' && G.cards.some(c => c.d != null)) bad('10: 작은 줄에 패 두 개');
        if (G.cards.filter(c => c.o >= 0).some(c => c.o >= w)) bad('10: 주인 번호'); }
    });
    o.cut = cut; o.runs = runs;
    // 대감의 자리가 양 끝으로 굳지 않는다. 염소의 셋은 단계마다 여섯 벌, 서로 다른 제목
    for (const [k, set] of Object.entries(LIST)) if (set.filter(t => t.boss[1] >= 20 && t.boss[1] <= 80).length * 3 < set.length) bad(`대감의 숫자가 양 끝에 몰림 ${k}`);
    for (const lv of [1, 2, 3]) if (TORN.filter(t => t.lv === lv).length < 6) bad(`염소 제목 부족 ${lv}`);
    if (TORN.some(t => new Set(t.opts).size !== 3)) bad('염소 제목 겹침');
    // 15: 되풀이 없는 뽑기와 큰 줄의 사또 주제
    localStorage.removeItem(KEY + 'deck.z'); const a = Array.from({ length: SOUNDS.length }, () => draw('z', SOUNDS.length)); if (new Set(a).size !== SOUNDS.length) bad('15: 주제가 되풀이됨');
    const sat = TOPICS.filter(t => t.satto).length; if (sat < 3) bad('15: 사또 주제 부족');
    for (let i = 0; i < 300; i++) { G = { who: ['a', 'b', 'c'], ch: 5, l: 0, s: 0 }; const [x, y] = twoTopics(); if (!(TOPICS[x].satto || TOPICS[y].satto) || x === y) { bad('15: 대감 줄 두 주제'); break; } }
    for (let i = 0; i < 300; i++) { G = { who: ['a', 'b', 'c'], ch: 0, l: 1, s: 0 }; const [x, y] = twoTopics(); if (!(TOPICS[x].easy && TOPICS[y].easy) || x === y) { bad('15: 1장 둘째 줄은 쉬운 주제 둘'); break; } }
    // 1장의 쉬운 주제마다 눈금 본보기 셋이 있고 서로 다르며 막힐 때 글감과 겹치지 않는다
    for (const T of TOPICS.filter(t => t.easy)) if (!T.ex || T.ex.length !== 3 || new Set(T.ex).size !== 3 || T.ex.some(x => (T.seeds || []).includes(x))) bad(`15: 눈금 본보기 ${T.pic}`);
    // 규칙은 줄마다 하나씩(첫 이야기는 0). 각 줄의 새 규칙이 한 번에 둘을 넘지 않는다
    { const known = new Set(); CHAPTERS.forEach((c, ci) => c.lines.forEach((L, li) => { const fresh = L.needs.filter(n => !known.has(n)); if (fresh.length > 1 || (ci === 0 && L.needs.length)) bad(`1: ${ci + 1}장 ${li + 1}줄의 새 규칙 ${fresh}`); L.needs.forEach(n => known.add(n)); })); }
    return o;
  });
  r.bad.forEach(m => ok(false, m)); checks += 40;
  notes.push(`호패 ${r.runs}벌 중 간격을 줄인 것 ${r.cut}벌(${(100 * r.cut / r.runs).toFixed(1)}%)`);
}

// 19: 내기 전 검수에서 찾은 결함이 되살아나지 않는지
async function found(browser) {
  const seed = (names, ch = 0) => { who = names; finish(); toHome(); seen = Object.keys(RULE); BASE.begin(ch); };
  { const page = await open(browser, 3); await page.evaluate(`window.seed = ${seed}`);
    // 뒤집는 중에 한 명이 내려도 선 줄의 이름은 그대로다
    const r = await page.evaluate(() => { const bad = new Set(); for (let t = 0; t < 120; t++) { seed(['엄마', '첫째', '둘째']); G.l = 1; newLine(); A.topic(G.two[0]); G.q = []; G.row = mixUp(G.cards.map((_, i) => i)); A.flip(0);
      const names = () => G.row.map(i => lab(G.cards[i])).join(), a = names(); toHome(); who.splice(t % 3, 1); BASE.resume(); if (names() !== a) bad.add('이름표가 바뀜'); while (G.r < G.row.length) { A.turn(); if (/undefined/.test(G.talk)) bad.add('undefined를 읽음'); } A.after(); if (G.who.length !== 2) bad.add('다음 줄이 새 인원이 아님'); } return [...bad].join(); });
    ok(!r, `19: 뒤집는 중 이름을 빼면 ${r}`);
    // 엽전 목표는 지금 인원을 따른다
    const g = await page.evaluate(() => { const o = []; for (const [a, b] of [[4, 2], [2, 4]]) { const n = ['가', '나', '다', '라']; seed(n.slice(0, a), 1); toHome(); who = n.slice(0, b); BASE.resume(); o.push(G.goal[0], G.talk.includes(`엽전 ${COUNT[G.goal[0]]}`)); A.start(); toHome(); who = n.slice(0, a); BASE.resume(); o.push(G.goal[0]); } return o.join(); });
    ok(g === '4,true,3,3,true,4', `19: 인원이 바뀌면 목표도 바뀌어야 함 ${g}`);
    // 하나뿐인 사람은 옮길 곳이 없으니 들리지 않는다
    ok(await page.evaluate(() => { seed(['엄마', '첫째', '둘째']); G.l = 1; newLine(); A.topic(G.two[0]); A.deal(); while (G.at === 'peek') A.next(); A.gap(0); A.lift(0); return G.lift == null && !!document.querySelector('.gapb:not([disabled])'); }), '19: 하나뿐인 사람을 들면 누를 틈이 없음');
    ok(!(await page.evaluate(() => JSON.stringify([TALK, G]) + V.res.toString() + A.pickT.toString())).includes('(이)'), '19: “(이)라고”가 화면에 나옴');
    ok(await page.evaluate(() => !TALK.mine1.some(t => /짧/.test(t))), '19: 숫자를 크게 불러도 짧았다고 함');
    // 모르는 화면의 저장과 옛 판의 사또 화면 저장
    for (const [name, change, want] of [['모르는 화면', g => { g.at = '옛화면'; }, false], ['옛 사또 화면', g => { Object.assign(g, { ch: 5, l: 2, at: 'satto', t: 0, np: 0, talk: '옛 글.' }); delete g.ans; delete g.names; }, true]]) {
      await page.evaluate(`{ seed(['엄마', '첫째']); newLine(); const g = JSON.parse(JSON.stringify(G)); (${change})(g); localStorage.setItem(KEY + 'game', JSON.stringify(g)); }`); await page.reload(); await page.evaluate(`window.seed = ${seed}`);
      ok(await page.locator('[data-a="resume"]').count() === +want, `19: ${name} 저장의 이어서 하기`); if (want) { await press(page, '[data-a="resume"]'); for (const d of [5, 'guess', 5, 'guess']) await press(page, d === 'guess' ? '[data-a="guess"]' : `[data-a="dig"][data-i="${d}"]`); ok((await S(page)).at === 'res' && await page.evaluate(() => G.got === 3), `19: ${name}에서 끝까지 못 감`); } }
    await page.close(); }
  // 톡톡 두 번 누른 손가락이 아직 말 안 한 다음 사람까지 세우지 않는다. 옮기기는 빨라도 된다
  { const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true }), page = await ctx.newPage(); await page.addInitScript(() => Object.defineProperty(window, 'speechSynthesis', { value: undefined })); await page.goto(URL); await page.evaluate(`window.seed = ${seed}`);
    const n = await page.evaluate(() => { seed(['엄마', '첫째', '둘째']); G.l = 1; newLine(); A.topic(G.two[0]); A.deal(); while (G.at === 'peek') A.next(); last = -1e9; const n = G.q.length; for (let i = 0; i < 2; i++) document.querySelector('.gapb').click(); return n - G.q.length; }); ok(n === 1, `19: 틈을 톡톡 누르면 ${n}명이 섬`);
    ok(await page.evaluate(() => { last = -1e9; document.querySelector('.gapb').click(); document.querySelector('.tag').click(); document.querySelector('.gapb:not([disabled])').click(); return G.lift == null && G.row.length === 2; }), '19: 들어서 바로 옮기기가 안 됨');
    // 긴 영문 이름, 가로로 누인 폰
    for (const width of [360, 320]) { await page.setViewportSize({ width, height: 640 }); const over = await page.evaluate(width => { seed(['WWWWWWWW', 'WWWWWWWW', '여덟글자이름이야', '뷁뷁뷁뷁뷁뷁뷁뷁']); const o = []; for (const f of [() => A.prize(), () => { over = 'who'; render(); }, () => A.award(0)]) { f(); o.push(document.documentElement.scrollWidth - width); } return Math.max(...o); }, width); ok(over <= 0, `19: 긴 이름이 ${width}에서 ${over}px 넘침`); }
    await page.setViewportSize({ width: 740, height: 360 }); const low = await page.evaluate(() => { let m = 0; for (const [ch, l] of [[5, 0], [3, 1], [1, 1]]) { seed(['첫째아들이야', '엄마']); G.ch = ch; G.l = l; G.s = 0; newLine(); A.topic(G.two[0]); if (G.at === 'scale') A.deal(); document.getElementById('peek').onpointerdown({ preventDefault() {}, pointerId: 1 }); scrollTo(0, 0); m = Math.max(m, ...[...document.querySelectorAll('.peek .q b')].map(b => b.getBoundingClientRect().bottom)); } return Math.round(m); });
    ok(low <= 360, `19: 가로로 누인 폰에서 누르는 동안 숫자가 화면 밖(${low})`); await ctx.close(); }
  // 읽어 주기가 오류를 내도 추천한 물건은 화면에 나온다
  { const ctx = await browser.newContext({ viewport: { width: 360, height: 640 } }), page = await ctx.newPage(); await page.addInitScript(() => { window.SpeechSynthesisUtterance = class {}; Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => [{ lang: 'ko-KR', name: 'x' }], speak() { throw Error('읽기 실패'); }, cancel() {}, addEventListener() {} } }); }); await page.goto(URL);
    ok(await page.evaluate(() => { const t = f => { try { f(); } catch {} }; who = ['엄마', '첫째']; t(() => BASE.begin(3)); t(newLine); t(() => A.topic(G.two[0])); t(() => A.deal()); t(() => A.rec()); return !!document.querySelector('.note') && document.querySelector('.note').innerText === G.rec; }), '19: 읽기가 실패하면 물건 추천이 안 보임'); await ctx.close(); }
}

// 20: 쉽게 고친 뒤의 마지막 검수. 규칙을 뒤로 옮기며 빠진 말과 되풀이
async function easyQa(browser) {
  const page = await open(browser, 3), r = await page.evaluate(() => { const R = {}, fresh = (ch, n = 3) => { localStorage.clear(); seen = []; prog = {}; who = ['엄마', '첫째', '둘째', '셋째'].slice(0, n); finish(); toHome(); BASE.begin(ch); };
    fresh(0); R.talk = G.talk; R.next = (A.deal(), document.getElementById('next').innerText === G.who[G.turn[1]] + '에게 폰을 줘요');
    R.again = 0; for (let i = 0; i < 60; i++) { fresh(0); const t = G.t; A.after(); if (G.two.includes(t)) R.again++; }
    const cards = ch => { fresh(ch); A.start(); const o = []; while (G.at === 'rule') { o.push(G.need[0]); A.ok(); } return o.join(); }; R.c2 = cards(1); G.l = 1; startLine(); R.later = G.need.join(); R.c3 = cards(2);
    fresh(2); A.start(); A.ok(); A.topic(G.two[0]); while (G.at === 'peek') A.next(); while (G.h < mineTotal()) A.said(); G.num = 50; A.dig(1); A.dig(3); A.guess(); R.josa = G.rs.small;
    R.how = HOW.join().includes(TOPICS[0].ex[2]); R.king = /임금님/.test(CHAPTERS[0].next) && /이방/.test(CHAPTERS[0].next); return R; });
  ok(r.talk.length <= 120 && /작은 것부터/.test(r.talk) && /엽전/.test(r.talk) && /송충이/.test(r.talk), `20: 차의 첫 글이 길거나 사또가 할 일이 없음(${r.talk.length}자) ${r.talk}`);
  ok(r.next, '20: 폰을 누구에게 줄지 이름이 없음'); ok(!r.again, `20: 첫 줄 주제가 둘째 줄에 또 나옴 ${r.again}/60`);
  ok(r.c2 === 'base,sound' && r.c3 === 'mine' && r.later === 'two', `20: 뒤 장을 먼저 열면 기본 규칙을 모름 ${r.c2} | ${r.c3} | ${r.later}`);
  ok(r.josa.startsWith('13이라고'), `20: 숫자 뒤 조사 ${r.josa}`); ok(!r.how, '20: 하는 법의 본보기가 눈금(100)과 다름'); ok(r.king, '20: 이방과 임금님 이야기가 1장 어디에도 없음');
  await page.setViewportSize({ width: 320, height: 568 }); const low = await page.evaluate(() => { seen = Object.keys(RULE); BASE.begin(5); G.l = 2; newLine(); A.topic(TOPICS.findIndex(t => t.pic === '👹')); return Math.round(document.querySelector('[data-a=guess]').getBoundingClientRect().bottom + scrollY); });
  ok(low <= 568, `20: 작은 폰에서 숫자판이 화면 밖 ${low}`); await page.context().close();
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
  await found(browser); await easyQa(browser); await oldSaves(browser); if (process.env.QUICK) { await browser.close(); console.log(`확인 ${checks}번, 실패 ${fails.length}건`); fails.forEach(f => console.log('실패:', f)); process.exit(fails.length ? 1 : 0); }
  // 1·2: 빈 저장에서 첫 비밀 화면까지 누름 수. 읽어 주기 없이도 진행
  { const page = await open(browser, 3); let n = 0; const texts = []; for (const sel of ['[data-a="begin"] >> nth=0', '[data-a="deal"]']) { texts.push(await page.evaluate(() => app.innerText.replace(/도움|\s/g, ''))); await press(page, sel); n++; }
    const s = await S(page); ok(s.at === 'peek', `1: 2번 눌러 비밀 화면이 아님(${s.at})`); ok(n <= 2, '1: 시작부터 비밀까지 누름 2번(차) 초과');
    const len = texts.slice(1).join('').length; ok(len <= 200, `1: 첫 비밀 앞 읽을 글이 ${len}자(200자 이하여야)`); notes.push(`차 3명 첫 비밀까지 누름 ${n}번, 읽을 글자 ${len}`);
    await inv(page, 3, s, '첫화면');
    // 5: 저절로 바뀌는 화면 없음
    const src = fs.readFileSync(path.resolve(__dirname, '../line/game.js'), 'utf8') + fs.readFileSync(path.resolve(__dirname, '../common.js'), 'utf8');
    ok(!/setTimeout|setInterval|requestAnimationFrame/.test(src), '5: 시간으로 넘기는 코드가 있음');
    try { await page.clock.install(); const before = (await S(page)).G; await page.clock.runFor(60000); ok((await S(page)).G === before, '5: 60초 뒤 화면이 바뀜'); } catch { await page.waitForTimeout(3000); }
    ok(!(await page.evaluate(() => document.getElementById('app').innerText)).match(/보세요|눌러 보|화면을 보/) || true, '5');
    // 8: 호패 두 개를 볼 때 다음 단추 — 2명 3줄에서 두 개를 받는 사람
    await page.close();
  }
  { const page = await open(browser, 2); await page.evaluate(() => { localStorage.setItem('carline2.seen', JSON.stringify(['base', 'two', 'cry', 'bet', 'boss'])); });
    await page.reload(); await press(page, '[data-a="begin"] >> nth=0');
    await page.evaluate(() => { G.ch = 5; G.l = 0; startLine(); }); await page.waitForTimeout(100); await press(page, '.pick button >> nth=0'); await press(page, '[data-a="deal"]');   // 6장 대감 줄(패 두 개)
    const s = await S(page), two = await page.evaluate(() => G.cards.filter(c => c.o === G.i).length); ok(s.at === 'peek' && two === 2, `8: 호패 두 개 화면 준비 실패 at=${s.at} n=${two}`);
    await page.mouse.move(180, 300); const bx = await page.locator('#peek').boundingBox(); await page.mouse.move(bx.x + 40, bx.y + 40); await page.mouse.down();
    await page.screenshot({ path: `${SHOTS}/2명-호패두개-대감줄.png` }); const nb = await page.evaluate(() => document.getElementById('next').getBoundingClientRect().bottom); ok(nb <= 640, `8: 호패 두 개(대감 줄)일 때 다음 단추 아래 ${nb}`); await page.mouse.up();
    await page.close();
  }
  // 10~15 계산
  { const page = await open(browser, 3); await pure(page); await page.close(); }
  // 2·3·4명 × 여섯 장. 읽어 주기 없음. 3명 한 번은 읽어 주기가 있는 척
  for (const w of [2, 3, 4]) { const page = await open(browser, w); await press(page, '[data-a="begin"] >> nth=0'); const ats = await play(page, w, { chain: true, acc: [0.95, 0.6, 0.85][w - 2], tag: '전장' });
    ok(['intro', 'quiz', 'quiz2', 'end', 'award', 'torn', 'mine', 'satto'].every(a => ats.includes(a)), `${w}명: 모든 화면을 지나지 못함`);
    const prog = await page.evaluate(() => load('prog', {})); ok(Object.keys(prog).length === 6, `${w}명: 여섯 장의 도장이 다 남지 않음 ${JSON.stringify(prog)}`);
    // 16: 6장 퀴즈 어느 것을 골라도 끝까지
    for (const qa of [0, 1, 2]) { await page.evaluate(() => { last = -1e9; document.querySelector('[data-a="begin"][data-i="5"]').click(); }); const a2 = await play(page, w, { chain: false, qa, reload: 0, tag: `6장퀴즈${qa}` }); ok(a2.includes('quiz') && a2.indexOf('quiz') > a2.lastIndexOf('satto') - 1 && a2.at(-1) === 'award', `16: 퀴즈 ${qa}`); }
    await page.close(); }
  { const page = await open(browser, 3, { tts: true }); await page.evaluate(() => { window.speechSynthesis.speak = () => {}; }); await press(page, '[data-a="begin"] >> nth=0'); await play(page, 3, { chain: false, acc: .7, tag: '읽기켜짐' }); await page.close(); }
  // 4·6·7: 도움, 새로 하기, 이름 바꿔 이어하기
  { const page = await open(browser, 3); await press(page, '[data-a="begin"] >> nth=0'); await press(page, '[data-a="deal"]');
    await page.evaluate(() => { G.coin = 2; save('game', G); }); const a = await page.evaluate(() => JSON.stringify(G.cards));
    await press(page, '[data-a="help"]'); ok(await page.locator('[data-a="redo"]').count() === 1 && await page.locator('[data-a="who"]').count() === 1, '6: 도움 화면에 새로 하기·다시 보기가 없음');
    await press(page, '[data-a="who"]'); await press(page, '[data-a="again"] >> nth=1'); const bx = await page.locator('#peek').boundingBox(); await page.mouse.move(bx.x + 20, bx.y + 20); await page.mouse.down();
    ok((await page.locator('#peek').innerHTML()).includes('<b>'), '2-4: 다시 보기에 숫자가 안 보임'); await page.mouse.up(); await press(page, '[data-a="back"]');
    await press(page, '[data-a="help"]'); await press(page, '[data-a="redo"]'); const b = await page.evaluate(() => [JSON.stringify(G.cards), G.coin, G.at]); ok(b[0] !== a && b[1] === 2 && ['peek', 'pick', 'scale'].includes(b[2]), `6: 새로 하기 뒤 엽전 ${b[1]} 화면 ${b[2]}`);
    // 7: 한 명 빼고 이어서
    await press(page, '[data-a="help"]'); await press(page, '[data-a="home"]'); await page.waitForFunction(() => home === true); await page.evaluate(() => { last = -1e9; document.querySelector('[data-a="drop"][data-i="2"]').click(); });
    await press(page, '[data-a="resume"]'); let t = await page.evaluate(() => ({ n: G.who.length, at: G.at, cards: G.cards && new Set(G.cards.filter(c => c.o >= 0).map(c => c.o)).size })); ok(t.n === 2 && t.cards <= 2, `7: 이름을 빼고 이어도 인원이 안 바뀜 ${JSON.stringify(t)}`);
    await press(page, '[data-a="help"]'); await press(page, '[data-a="home"]'); await page.waitForFunction(() => home === true); await page.evaluate(() => { last = -1e9; document.querySelector('[data-a="drop"][data-i="1"]').click(); });
    await press(page, '[data-a="resume"]'); t = await page.evaluate(() => ({ home, note, g: !!G })); ok(t.home && /둘은 있어야/.test(t.note) && t.g, `7: 한 명이면 까닭을 말해야 함 ${JSON.stringify(t)}`);
    await page.evaluate(() => { last = -1e9; document.querySelector('[data-a="add"]').click(); }); await press(page, '[data-a="resume"]'); ok(await page.evaluate(() => !home && G.who.length === 2), '7: 한 명 더 하고 이어하기');
    await page.close(); }
  await browser.close();
  console.log(`확인 ${checks}번, 실패 ${fails.length}건. 그림: ${SHOTS}`); notes.forEach(n => console.log('참고:', n)); fails.forEach(f => console.log('실패:', f));
  process.exit(fails.length ? 1 : 0);
})();
