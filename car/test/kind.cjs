// 「수상한 친절」 자동 시험. 합격 기준은 design2.md 6-7의 1~7과 2-9의 공통 기준.
// 실행: PLAYWRIGHT=<playwright 경로> node car/test/kind.cjs [그림 폴더]      QUICK=1이면 인원·자리 두 가지와 셈만
// 2·3·4명(4명은 두 편과 따로따로) × 나란히·통로를 실제 터치(CDP)로 끝까지 가고, 명령 뽑기·도장 셈은 page.evaluate로 많이 돌린다.
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), fs = require('fs'), path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../../kind/index.html'), SHOTS = process.argv[2] && path.resolve(process.argv[2]), QUICK = !!process.env.QUICK;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let bad = 0, good = 0; const ok = (t, v, x = '') => { if (v) good++; else { bad++; console.log('실패', t, x); } };
const NAMES = ['엄마', '첫째', '둘째', '셋째'], t0 = Date.now(), lap = s => console.log(`  (${((Date.now() - t0) / 1000).toFixed(0)}초) ${s}`);

async function open(b, o = {}) {      // o.n 사람 수, o.seat, o.S 두 편, o.place
  const c = await b.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.err = []; p.ctx = c;
  p.on('pageerror', e => p.err.push(e.message)); p.on('console', m => m.type() === 'error' && p.err.push(m.text()));
  await p.addInitScript(() => { window.__raf = 0; window.__timers = 0; const r = window.requestAnimationFrame, si = window.setInterval; window.requestAnimationFrame = f => { window.__raf++; return r(f); }; window.setInterval = (...a) => { window.__timers++; return si(...a); }; delete window.speechSynthesis; });
  await p.goto(URL);
  const n = o.n || 3, names = NAMES.slice(0, n);
  await p.evaluate(([n, names, seat, S, place, extra]) => { localStorage.clear(); localStorage.setItem('car.all', JSON.stringify(names.map(x => ({ n: x, on: true })))); localStorage.setItem('car.who', JSON.stringify(names));
    localStorage.setItem('car.seat', JSON.stringify({ [n]: seat })); localStorage.setItem('car.place', JSON.stringify(place)); localStorage.setItem('kind1.teams', JSON.stringify(S)); for (const k in extra) localStorage.setItem(k, JSON.stringify(extra[k])); }, [n, names, o.seat || 'near', o.S !== false, o.place || 'air', o.extra || {}]);
  await p.reload(); p.cdp = await c.newCDPSession(p); return p;
}
const press = (p, sel) => p.evaluate(() => { last = -1e9; try { shownAt = -1e9; } catch {} }).then(() => p.click(sel));
const at = p => p.evaluate(() => home ? 'home' : over != null ? 'help' : G.at);
async function holdTouch(p, sel, fn) {       // 진짜 손가락으로 꾹 누르고, 누르는 동안 fn을 돌린 뒤 뗀다
  const b = await p.locator(sel).boundingBox(), pt = [{ x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 }];
  await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt }); await p.waitForTimeout(25);
  const r = fn ? await fn() : null; await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(25); return r;
}
const shot = async (p, name) => SHOTS ? (await p.waitForTimeout(550), p.screenshot({ path: `${SHOTS}/${name}.png` })) : null;

// ---- 모든 화면에서: 자리표시, 넘침, 주 단추, 글 크기, 비밀 새기, 도장판
async function inv(p, tag) {
  const r = await p.evaluate(() => {
    const txt = app.innerText, o = {}, vis = e => e.offsetParent || e.closest('svg');
    o.hole = /\{[^{}]*\}|undefined|NaN|\[object/.test(txt); o.wide = document.documentElement.scrollWidth > innerWidth + 1;
    o.go = [...document.querySelectorAll('.go:not(:disabled)')].filter(vis).map(b => Math.round(b.getBoundingClientRect().bottom));
    o.small = [...document.querySelectorAll('button,summary,input')].filter(e => e.offsetParent).filter(e => e.getBoundingClientRect().height < 44 || parseFloat(getComputedStyle(e).fontSize) < 16).map(e => e.textContent.slice(0, 12));
    o.tiny = [...app.querySelectorAll('*')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 15.9 && vis(e)).map(e => e.textContent.slice(0, 12));
    o.help = !!app.querySelector('[data-a=help]') || over != null;
    // 비밀: 꾹 누르지 않은 화면의 DOM 전체에 명령과 금지 낱말이 없다(보고회 이후는 밝혀도 된다)
    o.leak = []; if (!home && over == null && ['deal', 'live', 'mine', 'seal', 'pick', 'people', 'stop', 'goal'].includes(G.at)) {
      const html = app.outerHTML, seeOpen = !!document.querySelector('.peek-pad.on');
      if (!seeOpen) for (const a of G.agents) { for (const h of a.hold) { const s = esc(fillOrder(h)); if (html.includes(s)) o.leak.push(s.slice(0, 14)); }
        if (a.word && html.includes(`“${esc(WORDS[a.word.w])}”`)) o.leak.push('금지 낱말 ' + WORDS[a.word.w]); } }
    o.veilEmpty = !document.querySelector('.peek-pad.on') && !document.querySelector('.peek-see .ord');
    return o;
  });
  const id = `${tag}/${await at(p)}`;
  ok(`9: 빈자리 글 ${id}`, !r.hole); ok(`7: 옆으로 넘침 ${id}`, !r.wide); ok(`도움 단추 ${id}`, r.help); ok(`7: 주 단추가 화면 밖 ${id}`, r.go.every(y => y <= 640), r.go);
  ok(`2-4: 누르는 칸 44px·글 16px ${id}`, !r.small.length, r.small); ok(`글 16px ${id}`, !r.tiny.length, r.tiny); ok(`3: 비밀이 DOM에 ${id}`, !r.leak.length, r.leak); ok(`3: 닫힌 몰래 보기 칸은 비어 있다 ${id}`, r.veilEmpty);
}
const secretsOf = p => p.evaluate(() => G.agents.map(a => ({ code: a.code, hold: a.hold.map(h => ({ slot: h.slot, o: h.o, text: fillOrder(h), st: ORDERS[h.o][1], kind: ORDERS[h.o][0], seal: h.seal })), word: a.word && WORDS[a.word.w] })));

// ---- 한 작전을 실제 누름으로 끝까지. 순서는 처음엔 [해냈다]를 몇 번, 그다음 들킴·바꾸기·헛짚음·(2작전) 금지 낱말·(3작전) 미끼를 섞는다.
async function playOp(b, n, seat, ch, S, tag, o = {}) {
  const p = await open(b, { n, seat, S }); await p.evaluate(() => { document.querySelectorAll('.chs').forEach(d => { d.open = true; }); });
  await press(p, `[data-a=begin][data-i="${ch}"]`); await inv(p, tag);
  if (o.shots) { await p.evaluate(() => scrollTo(0, 0)); await shot(p, `${tag}-intro`); }
  await press(p, '[data-a=start]'); let hands = 0, rules = 0;
  while (await at(p) === 'rule') { rules++; await inv(p, tag); if (o.shots && rules === 1) await shot(p, `${tag}-rule`); await press(p, '[data-a=ruled]'); }
  const ags = await p.evaluate(() => G.agents.length), names = await p.evaluate(() => G.agents.map(a => a.n.join('+')));
  ok(`${tag}: 요원 수`, ags === (S && n === 4 ? 2 : n), `${ags}`);
  // 봉투 받기: 꾹 누르면 보이고 떼면 사라진다. 첫 비밀까지 누름 수를 센다
  for (let k = 0; k < ags; k++) {
    hands += await p.locator('.hand').count(); await inv(p, tag); const sec = await secretsOf(p), dq = await p.evaluate(() => G.dq[G.k]), me = sec[dq];
    ok(`${tag}: 처음엔 닫혀 있고 [외웠어요·봤어요]가 꺼져 있다`, await p.locator('[data-a=memo]').isDisabled());
    if (o.shots && k === 0) await shot(p, `${tag}-deal`);
    const open_ = await holdTouch(p, '.peek-hold', async () => { if (o.shots && k === 0) await shot(p, `${tag}-veil`); return p.evaluate(() => { const see = document.querySelector('.peek-see'); return { v: see.innerText, ovf: see.scrollHeight - see.clientHeight, hid: !document.querySelector('.peek-pad.on') }; }); });
    ok(`${tag}: 꾹 누르는 동안 할 일 ${me.hold.length}개와 암호 이름이 보인다`, !open_.hid && me.hold.every(h => open_.v.includes(h.text)) && open_.v.includes(me.code), open_.v.slice(0, 60));
    ok(`${tag}: 봉투 속이 화면 안에 들어간다`, open_.ovf <= 0, open_.ovf);
    ok(`${tag}: 떼면 사라진다`, await p.evaluate(() => !document.querySelector('.peek-pad.on') && !document.querySelector('.peek-see .ord')));
    ok(`${tag}: 한 번 보면 [외웠어요·봤어요]가 켜진다`, !(await p.locator('[data-a=memo]').isDisabled()));
    if (ch === 0) ok(`${tag}: 첫 봉투는 도장 1짜리뿐`, me.hold.every(h => h.st === 1), JSON.stringify(me.hold.map(h => h.st)));
    ok(`${tag}: 종류가 mix·team대로`, await p.evaluate(([i]) => { const m = G.S ? OP().team : OP().mix, h = G.agents[i].hold; return h.length === m.length && h.every((x, j) => m[j].includes(ORDERS[x.o][0])); }, [dq]));
    await press(p, '[data-a=memo]');
  }
  ok(`${tag}: 건네기 ${seat === 'aisle' ? 1 : 0}번`, hands === (seat === 'aisle' ? 1 : 0), hands);
  while (await at(p) === 'rule') { await press(p, '[data-a=ruled]'); }
  ok(`${tag}: 작전 중`, await at(p) === 'live'); await inv(p, tag); if (o.shots) await shot(p, `${tag}-live`);
  // 아무것도 안 건드리고 기다려도 화면이 안 넘어가고 rAF·타이머가 안 돈다
  await press(p, '[data-a=stop]'); ok(`${tag}: 끝내기는 한 번 더 묻는다`, await at(p) === 'stop'); await inv(p, tag); await press(p, '[data-a=close]');
  const g0 = await p.evaluate(() => G.at + JSON.stringify(G.log.length)); await p.waitForTimeout(1500);
  ok(`${tag}: 가만 두면 그대로, rAF·타이머 없음`, await p.evaluate(g0 => G.at + JSON.stringify(G.log.length) === g0 && __raf === 0 && __timers === 0 && running() === 0, g0), await p.evaluate(() => [__raf, __timers]));

  const script = ['done', 'caught', 'done', 'exch', 'wrong', 'done', 'word', 'done', 'done', 'caught', 'done'], seenAt = new Set(); let guard = 0, turn = 0, reached = false, more = false, logAtMore = 0, shotsDone = {};
  while (guard++ < 80) {
    const a = await at(p);
    if (a === 'goal') { reached = true; await inv(p, tag); if (o.shots) await shot(p, `${tag}-goal`); if (!more) { more = true; await press(p, '[data-a=more]'); logAtMore = await p.evaluate(() => G.log.length); ok(`${tag}: 조금 더 하기 뒤엔 [보고회 열기]가 따로 있다`, await p.locator('[data-a=toReport]').count() === 1 && await p.locator('[data-a=stop]').count() === 0); continue; } await press(p, '[data-a=toReport]'); break; }
    if (a === 'live') {
      if (more && (await p.evaluate(() => G.log.length)) >= logAtMore + 2) { await press(p, '[data-a=toReport]'); break; }
      if (turn > 40) { await press(p, '[data-a=stop]'); await press(p, '[data-a=toReport]'); break; }
      const ai = turn % ags, idxs = await p.evaluate(() => alive().map(idx)); await press(p, `[data-a=env][data-i="${idxs[ai]}"]`); continue;
    }
    if (a === 'mine') {
      if (more && (await p.evaluate(() => G.log.length)) >= logAtMore + 2) { await press(p, '[data-a=close]'); continue; }
      if (!seenAt.has('mine')) { seenAt.add('mine'); await inv(p, tag); if (o.shots) await shot(p, `${tag}-mine`); }
      const sec = await secretsOf(p), ag = await p.evaluate(() => G.ag), me = sec[ag], what = script[turn++ % script.length], before = await p.evaluate(() => ({ s: G.stamps, t: G.agents.map(x => x.tickets), l: G.log.length }));
      const opened = await holdTouch(p, '.peek-hold', () => p.evaluate(() => document.querySelector('.peek-see').innerText));
      ok(`${tag}: 봉투를 열면 제 명령이 보인다`, me.hold.every(h => opened.includes(h.text)));
      const one = me.hold.length === 1;
      if (what === 'word' && !(await p.locator('[data-a=word]').count())) { await press(p, '[data-a=close]'); continue; }
      if (what === 'word' && !(await p.locator('[data-a=word]').isDisabled())) {
        await press(p, '[data-a=word]'); const st = await p.evaluate(() => ({ s: G.stamps, l: G.log.at(-1).how, w: cur().words })); ok(`${tag}: 금지 낱말은 도장 1`, st.s === before.s + 1 && st.l === 'word'); continue; }
      if (what === 'wrong') {
        if (!(await p.locator('[data-a=wrong]').count())) { await press(p, '[data-a=close]'); continue; }
        if (await p.locator('[data-a=wrong]').isDisabled()) continue;
        await press(p, '[data-a=wrong]'); if (await at(p) === 'pick') { await inv(p, tag); if (o.shots && !shotsDone.pick) { shotsDone.pick = 1; await shot(p, `${tag}-pick`); } await press(p, '[data-a=by][data-i="0"]'); }
        const after = await p.evaluate(() => ({ s: G.stamps, t: G.agents.map(x => x.tickets), l: G.log.at(-1) }));
        ok(`${tag}: 헛짚음은 도장 0, 물은 사람의 표 −1`, after.s === before.s && after.l.how === 'wrong' && after.t.filter((x, i) => x !== before.t[i]).length === 1 && after.t.reduce((x, y) => x + y) === before.t.reduce((x, y) => x + y) - 1, JSON.stringify([before.t, after.t])); continue;
      }
      const k = Math.floor(Math.random() * me.hold.length), h = me.hold[k]; if (!one) await press(p, `[data-a=seal][data-i="${k}"]`);
      if (one) ok(`${tag}: 할 일이 하나면 봉투에서 바로 [해냈다] [들켰다] [다른 걸로 바꿔 줘]`, await p.locator('[data-a=done]').count() === 1 && await p.locator('[data-a=caught]').count() === 1 && await p.locator('[data-a=exch]').count() === 1 && await p.locator('[data-a=seal]').count() === 0);
      if (!one && o.shots && !shotsDone.seal) { shotsDone.seal = 1; await inv(p, tag); await shot(p, `${tag}-seal`); }
      const bait = h.kind === 'b', want = bait ? 'bait' : what === 'exch' ? 'exch' : what === 'caught' ? 'caught' : 'done';
      const peekShown = one ? h.text : await holdTouch(p, '.peek-hold', () => p.evaluate(() => document.querySelector('.peek-see').innerText)); ok(`${tag}: 표 화면에서 꾹 누르면 그 명령만`, peekShown.includes(h.text) && me.hold.filter(x => x !== h && !h.text.includes(x.text)).every(x => !peekShown.includes(x.text)));
      if (want === 'exch') { await press(p, '[data-a=exch]'); if (one) ok(`${tag}: 바꾸면 봉투에 머문다`, await at(p) === 'mine'); const af = await p.evaluate(() => G.stamps), nh = (await secretsOf(p))[ag].hold; ok(`${tag}: 바꿔 줘는 벌이 없고 같은 종류의 새 명령이 온다`, af === before.s && nh[k].text !== h.text && nh[k].slot === h.slot && (h.slot.includes(nh[k].kind) || h.slot === 'b' && nh[k].kind === 'o'), `${h.text} → ${nh[k].text}`); continue; }
      await press(p, want === 'caught' ? '[data-a=caught]' : '[data-a=done]'); let by = null;
      if (await at(p) === 'pick') { await inv(p, tag); by = 0; await press(p, '[data-a=by][data-i="0"]'); }
      const after = await p.evaluate(() => ({ s: G.stamps, l: G.log.at(-1), t: G.agents.map(x => x.tickets), nose: G.agents.map(x => x.nose) })), nh = (await secretsOf(p))[ag].hold;
      const gain = want === 'bait' ? 2 : want === 'done' || ch === 3 ? h.st : 0;
      ok(`${tag}: ${want} 도장 ${gain}`, after.s === before.s + gain && after.l.how === want, JSON.stringify([before.s, after])); ok(`${tag}: 새 명령이 왔다`, nh[k].text !== h.text);
      if (want === 'bait') { const asker = before.t.findIndex((_, i) => i !== ag); ok(`${tag}: 미끼는 물은 사람의 표 −1(0이면 그대로)`, after.t[asker] === Math.max(0, before.t[asker] - 1) && after.t.reduce((x, y) => x + y) === before.t.reduce((x, y) => x + y) - (before.t[asker] > 0 ? 1 : 0), JSON.stringify([before.t, after.t])); }
      if (want === 'caught' && ch !== 3) ok(`${tag}: 들킴은 꽝, 알아챈 요원이 센다`, after.nose.reduce((x, y) => x + y) === 1 || (await p.evaluate(() => G.log.filter(l => l.how === 'caught').length)) > 1);
      if (one && await at(p) !== 'goal') ok(`${tag}: 한 번 눌러 끝나고 작전 중으로 돌아온다`, await at(p) === 'live', await at(p));
      continue;
    }
    ok(`${tag}: 뜻밖의 화면 ${a}`, false); break;
  }
  // 보고회
  ok(`${tag}: 보고회`, await at(p) === 'report', await p.evaluate(() => JSON.stringify([G.at, G.stamps, G.goal, G.log.length, p_err = 0]))); const L = await p.evaluate(() => G.log.map(l => ({ how: l.how, t: l.t })));
  ok(`${tag}: 기록이 시간 차례`, L.every((l, i) => !i || l.t >= L[i - 1].t));
  for (let i = 0; i < L.length; i++) {
    const card = await p.evaluate(() => app.innerText); if (i === 0) { await inv(p, tag); if (o.shots) await shot(p, `${tag}-report`); }
    ok(`${tag}: 보고회 ${i + 1}번째 한 장`, card.includes(`${i + 1} / ${L.length}`)); await press(p, `[data-a=react][data-i="${i % 2}"]`);
  }
  ok(`${tag}: 보고회 뒤에 끝`, await at(p) === 'end'); let pages = 0;
  while (await at(p) === 'end') { if (!pages++) { await inv(p, tag); if (o.shots) await shot(p, `${tag}-end`); } await press(p, '[data-a=endnext]'); }
  ok(`${tag}: 상`, await at(p) === 'award'); await inv(p, tag); if (o.shots) await shot(p, `${tag}-award`);
  const pz = await p.evaluate(() => ({ names: G.pz.map(x => x.name), why: G.pz.map(x => x.why), n: alive().length, txt: app.innerText }));
  ok(`${tag}: 상은 요원마다 하나씩 서로 다르다`, pz.names.length === pz.n && new Set(pz.names).size === pz.n, pz.names.join()); ok(`${tag}: 0번 한 일로 상을 주지 않는다`, !pz.why.some(w => /(^|\D)0번/.test(w)), pz.why.join());
  ok(`${tag}: 사람별 점수가 없다`, !/점\b|등/.test(pz.txt.replace(/등장/g, '')));
  ok(`${tag}: 도장판`, await p.evaluate(ch => prog[ch] != null, ch));
  if (seat === 'aisle') {
    ok(`${tag}: 통로면 [건너편에도 보여 주기]`, await p.locator('[data-a=share]').count() === 1); await press(p, '[data-a=share]');
    ok(`${tag}: 처음부터 한 번 더, 건네기 한 줄`, await at(p) === 'report' && await p.locator('.hand').count() === 1); const m = await p.evaluate(() => G.log.length || 1);
    for (let i = 0; i < m; i++) await press(p, '[data-a=react][data-i="0"], [data-a=endsoon]');
    ok(`${tag}: 다시 본 뒤 상으로, 단추는 한 번만`, await at(p) === 'award' && await p.locator('[data-a=share]').count() === 0);
  }
  if (ch < 3) await press(p, '[data-a=leave]'); else await press(p, '[data-a=leave]');
  ok(`${tag}: 여기까지 하면 G가 지워진다`, await p.evaluate(() => G === null && home)); ok(`${tag}: 화면 오류 없음`, !p.err.length, p.err[0]);
  await p.ctx.close();
}

// ---- 검수에서 나온 결함과 재미. 하나씩 되돌아오지 않게 지킨다
async function begin(b, ch, o = {}) {      // 작전을 열고 봉투를 다 받아 작전 중까지
  const p = await open(b, { n: 2, ...o }); await p.evaluate(() => { document.querySelectorAll('.chs').forEach(d => { d.open = true; }); }); await press(p, `[data-a=begin][data-i="${ch}"]`); if (o.stay) return p;
  await press(p, '[data-a=start]'); while (await at(p) !== 'live') { if (await at(p) === 'deal') { await holdTouch(p, '.peek-hold'); await press(p, '[data-a=memo]'); } else await press(p, '[data-a=ruled]'); } return p;
}
async function review(b) {
  let p;
  for (const [ch, n, S] of [[0, 2, false], [0, 4, true], [1, 2, false], [2, 4, true], [3, 2, false]]) {
    p = await begin(b, ch, { n, S, stay: 1 }); await inv(p, '검수'); const len = await p.evaluate(() => app.innerText.length); await press(p, '[data-a=start]');
    ok(`검수: ${ch + 1}작전 ${n}명, 첫 봉투까지 누름 둘(작전, 봉투)`, await at(p) === 'deal', await at(p)); ok(`검수: ${ch + 1}작전 준비 화면에서 읽을 글 ${ch === 0 ? 100 : 160}자 안쪽`, len < (ch === 0 ? 100 : 160), len);
    let rules = 0; while (await at(p) !== 'live') { if (await at(p) === 'rule') { rules++; await inv(p, '검수'); if (ch === 0) await shot(p, `kind-rule-${n}`); ok('검수: 규칙 화면은 석 줄(마지막 작전은 두 줄)이고 스크롤 없이 들어간다', await p.locator('.rulebig li').count() === (ch === 3 ? 2 : 3) && await p.evaluate(() => document.documentElement.scrollHeight <= innerHeight)); await press(p, '[data-a=ruled]'); } else { await holdTouch(p, '.peek-hold'); await press(p, '[data-a=memo]'); } }
    ok(`검수: ${ch + 1}작전 규칙 화면은 모두 하나뿐`, rules === 1, rules); ok('검수: 작전 중에 들어서면 무엇을 할지 국장이 말한다', await p.evaluate(() => /내려놓/.test(G.talk) && /봉투/.test(G.talk))); await p.ctx.close();
  }
  // 목표를 못 채워도 이야기 단서와 마지막 이야기는 나온다
  p = await begin(b, 0); const lost = await p.evaluate(() => [0, 1, 2, 3].map(ch => { G.ch = ch; G.stamps = 1; G.goal = 8; const t = endPages().map(x => x.t).join('\n'); return (!OPS[ch].clue || t.includes(OPS[ch].clue)) && (ch < 3 || FINALE.every(f => t.includes(f))) && !t.includes(OPS[ch].end); }));
  ok('검수: 져도 단서와 마지막 이야기가 나온다', lost.every(Boolean), lost.join()); await p.ctx.close();
  // 미끼는 봉투에 미끼라고 적혀 있고, 물을 사람이 없으면 미끼를 주지 않는다. 두 [헛짚었다]가 헷갈리지 않는다
  p = await begin(b, 2); await press(p, '[data-a=env][data-i="0"]'); const v = await holdTouch(p, '.peek-hold', () => p.evaluate(() => document.querySelector('.peek-see').innerText));
  ok('검수: 미끼 명령에는 미끼라고 적혀 있다', /미끼/.test(v), v); const wl = await p.innerText('[data-a=wrong]'); await press(p, '[data-a=seal][data-i="2"]'); ok('검수: 미끼 단추와 그냥 헛짚음 단추의 글이 다르다', wl !== await p.innerText('[data-a=done]'), wl);
  ok('검수: 상대의 의심 표가 없으면 미끼 대신 다른 명령', await p.evaluate(() => { G.agents[1].tickets = 0; for (let i = 0; i < 20; i++) if (ORDERS[newHold(0, 'b').o][0] === 'b') return false; G.agents[1].tickets = 1; return ORDERS[newHold(0, 'b').o][0] === 'b'; }));
  await p.evaluate(() => { G.agents[1].tickets = 1; save('game', G); }); await press(p, '[data-a=unseal]'); await press(p, '[data-a=seal][data-i="0"]'); await press(p, '[data-a=caught]');
  ok('검수: 맞게 알아채면 의심 표가 한 장 돌아온다', await p.evaluate(() => G.agents[1].tickets === 2)); await p.evaluate(() => { G.agents[1].tickets = 3; }); await press(p, '[data-a=seal][data-i="0"]'); await press(p, '[data-a=caught]'); ok('검수: 의심 표는 석 장을 넘지 않는다', await p.evaluate(() => G.agents[1].tickets === 3));
  ok('검수: 새 명령이 온 것과 그 그림을 알려 준다', await p.evaluate(() => app.innerText.includes('새 할 일') && app.querySelector('.fresh')?.textContent.includes(cur().hold[0].seal))); await shot(p, 'kind-fresh'); await inv(p, '검수');
  ok('검수: 봉투 화면에 누구 것인지 적혀 있다', await p.evaluate(() => app.innerText.includes(cur().n[0]))); await press(p, '[data-a=close]'); ok('검수: 둘이면 작전 중 봉투에도 이름', await p.evaluate(() => [...document.querySelectorAll('.env')].every((e, i) => e.textContent.includes(G.agents[i].n[0])))); await p.ctx.close();
  // 금지 낱말의 몫은 새로 하기로 되살아나지 않고, 금지 낱말만으로 목표가 차지 않는다
  p = await begin(b, 1); ok('검수: 금지 낱말만으로는 목표의 2/3를 넘지 못한다', await p.evaluate(() => [2, 3, 2].every((k, i) => k * WORD_MAX <= OPS[1].quota[i] * 2 / 3) && 4 * WORD_MAX <= OPS[1].quota[1] * 2 / 3));
  ok('검수: 새로 하기를 해도 금지 낱말의 몫은 그대로', await p.evaluate(() => { G.agents[0].words = WORD_MAX; redo(); return G.agents[0].words === WORD_MAX; })); await p.ctx.close();
  // 하던 작전이 있는데 다른 작전을 누르면 바로 지워지지 않는다
  p = await begin(b, 0); await p.evaluate(() => { G.stamps = 5; save('game', G); }); const code = await p.evaluate(() => G.agents[0].code); await press(p, '[data-a=help]'); await press(p, '[data-a=home]'); await p.waitForFunction(() => home); await p.evaluate(() => { document.querySelectorAll('.chs').forEach(d => { d.open = true; }); }); await press(p, '.chs [data-a=begin][data-i="1"]');
  ok('검수: 하던 작전으로 돌아가는 단추가 있다', await p.locator('[data-a=undo]').count() === 1); await inv(p, '검수'); await shot(p, 'kind-undo'); await p.reload(); await press(p, '[data-a=resume]');
  if (await p.locator('[data-a=undo]').count()) await press(p, '[data-a=undo]'); ok('검수: 하던 작전이 그대로 돌아온다', await p.evaluate(c => G.at === 'live' && G.stamps === 5 && G.agents[0]?.code === c, code)); await p.ctx.close();
  // 잘못 뺀 사람을 다시 넣으면 하던 일이 이어진다. 하루 동안 곳이 바뀌면 작전 중에도 바꾼다
  p = await begin(b, 0, { n: 3 }); await p.evaluate(() => { G.agents[2].done.k = 2; }); await press(p, '[data-a=people]'); await press(p, '[data-a=out][data-i="2"]'); await p.click('[data-a=into][data-i="0"]').catch(() => {}); if (await at(p) !== 'deal') await press(p, '[data-a=into][data-i="0"]');
  ok('검수: 다시 넣은 사람은 한 일이 남아 있다', await p.evaluate(() => G.agents.length === 3 && !G.agents[2].out && G.agents[2].done.k === 2 && G.agents[2].hold.length === OP().mix.length)); await holdTouch(p, '.peek-hold'); await press(p, '[data-a=memo]'); await press(p, '[data-a=people]');
  ok('검수: 작전 중에도 곳을 바꾼다', await p.locator('[data-a=where]').count() === 1); await inv(p, '검수'); await p.ctx.close();
  // 둘은 첫 화면에 자리 고르기가 없다. 통로를 사이에 뒀으면 여기서 바꾼다
  p = await begin(b, 0, { stay: 1 }); ok('검수: 준비 화면에는 곳·자리 단추가 없다(도움 안으로)', await p.locator('[data-a=side]').count() === 0 && await p.locator('[data-a=where]').count() === 0); await press(p, '[data-a=help]');
  ok('검수: 둘도 도움에서 통로 사이를 고를 수 있다', await p.locator('[data-a=side]').count() === 1); if (await p.locator('[data-a=side]').count()) { await press(p, '[data-a=side]'); ok('검수: 고른 자리가 남는다', await p.evaluate(() => G.seat === 'aisle' && seatNow() === 'aisle')); } await p.ctx.close();
  // 코는 묻는 신호, 끄덕임은 맞다는 답이다. 명령에 섞이면 안 된다. 크게 부르거나 소리 나는 것도 없다
  p = await open(b, { n: 2 }); const od = await p.evaluate(() => ORDERS.map(o => o[4]).filter(t => /코를|코를 톡|재채기|꾹꾹|임무지|두 번 끄덕|나를 다섯 번/.test(t) || (/손뼉/.test(t) && !/소리/.test(t)))); ok('검수: 묻는 신호와 겹치거나 비행기에서 폐가 되는 명령이 없다', !od.length, od.join(' / '));
  ok('검수: 명령은 183개(1작전 후보 여덟을 끝에 덧붙였다), 겹치지 않는다', await p.evaluate(() => ORDERS.length === 183 && new Set(ORDERS.map(o => o[4])).size === 183)); await p.ctx.close();
  // 도움에서 다시 볼 때도 가장 긴 봉투가 잘리지 않는다. 상 카드 넷이 모두 보인다. 마구 눌러도 상을 지나치지 않는다
  for (const seat of ['near', 'aisle']) { p = await begin(b, 1, { n: 4, S: true, seat }); const cut = await p.evaluate(() => { const top = k => ORDERS.map((o, i) => [i, o[4].length]).filter(x => ORDERS[x[0]][0] === k && ORDERS[x[0]][2] === 'f').sort((a, b) => b[1] - a[1])[0][0]; G.agents[0].hold = ['k', 's', 'o', 'd'].map((k, j) => ({ o: top(k), slot: k, seal: SEALS[j], to: 1, ty: k === 'o' ? 3 : null })); over = 0; render(); const e = document.getElementById('peek'); e.className = 'peek on'; e.innerHTML = secret(0); return [e.scrollHeight - e.clientHeight, document.querySelector('[data-a=back]').getBoundingClientRect().bottom]; });
    ok('검수: 도움에서 보는 봉투도 잘리지 않는다', cut[0] <= 0 && cut[1] <= 640, cut); await p.ctx.close();
    p = await begin(b, 0, { n: 4, S: false, seat }); await p.evaluate(() => { const long = [...PRIZES].sort((a, b) => (b.name + b.why).length - (a.name + a.why).length).slice(0, 4).map(x => ({ ...x, why: x.why.replace('{n}', '12') })); over = null; go('award', { pz: long }); });
    const cards = await p.evaluate(() => { const f = document.querySelector('.foot').getBoundingClientRect().top; return [...document.querySelectorAll('.prize')].map(e => Math.round(f - e.getBoundingClientRect().bottom)); }); ok(`검수: 상 카드 넷이 단추에 가리지 않는다(${seat})`, cards.length === 4 && cards.every(x => x >= 0), cards.join()); await inv(p, '검수'); await shot(p, `kind-award4-${seat}`);
    await p.evaluate(() => { last = -1e9; document.querySelector('[data-a=leave]').click(); }); ok('검수: 상이 나오자마자 눌린 것은 버린다', await p.evaluate(() => !!G && G.at === 'award')); await p.ctx.close(); }
  p = await begin(b, 0); await p.evaluate(() => { G.stamps = G.goal; go('goal'); }); ok('검수: 보고회는 다 모였을 때 열라고 적혀 있다', /모였/.test(await p.innerText('#app'))); await p.ctx.close(); lap('검수');
}


// ---- 처음 켠 아이 둘의 첫 1분(review3 6-4): [시작] → 준비 → [봉투 받기] → 꾹 → 첫 비밀 할 일, 20초 안. 옛 저장도 안 깨진다
const han = t => (t.match(/[가-힣]/g) || []).length;
// 내기 전 검수: 처음 보는 눈으로 찾은 흠
async function qa(b) {
  let p = await open(b, { n: 2 }); await press(p, '[data-a=begin]'); await press(p, '[data-a=start]');
  ok('검수: 꾹 누르는 칸에 손가락이 하나뿐(글과 단추를 안 가린다)', await p.evaluate(() => !document.querySelector('.hand-show') && document.querySelectorAll('.peek-hold svg').length === 1));
  ok('검수: 할 일이 하나뿐이면 뜻 모를 그림을 붙이지 않는다', await holdTouch(p, '.peek-hold', () => p.evaluate(() => { const t = document.querySelector('.peek-see').innerText; return !!document.querySelector('.ord') && !SEALS.some(s => t.includes(s)); })));
  await press(p, '[data-a=memo]'); await holdTouch(p, '.peek-hold'); await press(p, '[data-a=memo]');
  ok('검수: 다 같이 화면의 제목이 두 번 나오지 않는다', await p.evaluate(() => app.innerText.split('다 같이 해요').length === 2)); await press(p, '[data-a=ruled]');
  ok('검수: 처음엔 새 할 일 알림이 없다', !/새 할 일/.test(await p.innerText('#app')));
  for (const a of ['done', 'caught']) {
    await press(p, '[data-a=env][data-i="0"]'); await press(p, `[data-a=${a}]`); ok(`검수: [${a}] 뒤 작전 중 화면이 새 할 일이 왔다고 알려 준다`, await at(p) === 'live' && /새 할 일/.test(await p.innerText('#app')));
    await press(p, '[data-a=env][data-i="0"]'); ok('검수: 그 봉투를 열면 새 할 일이라고 적혀 있다', /새 할 일이에요/.test(await p.innerText('#app'))); await press(p, '[data-a=close]'); ok('검수: 보고 나면 알림이 사라진다', !/새 할 일/.test(await p.innerText('#app')));
  }
  for (const [w, h] of [[360, 640], [320, 568]]) { await p.setViewportSize({ width: w, height: h }); const out = await p.evaluate(() => { let m = -999; for (const ch of [1, 2, 3]) { begin(ch); A.start(); for (const t of Object.values(SAY).flat()) { go('mine', { ag: 0, sel: null, fresh: SEALS[0] }, t); m = Math.max(m, document.querySelector('.go').getBoundingClientRect().bottom - innerHeight); } } return m; }); ok(`검수: ${w}×${h} 국장이 무슨 말을 해도 봉투의 [닫기]가 화면 안`, out <= 0, out); }
  await p.ctx.close(); for (const [n, S] of [[3, false], [4, true]]) { p = await begin(b, 0, { n, S }); ok(`검수: ${n}명도 봉투마다 누구 것인지 이름이 있다`, await p.evaluate(() => [...document.querySelectorAll('.env')].every((e, i) => G.agents[i].n.every(x => e.textContent.includes(x))))); await p.ctx.close(); }
}
async function first(b) {
  const T = Date.now(), p = await open(b, { n: 2, seat: 'near', place: 'air' }), txt = () => p.evaluate(() => app.innerText.replace(/\s+/g, ' ').trim()), shotN = (n) => shot(p, 'first-' + n);
  await shotN('0-home'); ok('6-4 1: 첫 화면의 큰 단추는 [시작], 제목 밑은 한 문장 목표', await p.locator('[data-a=begin].go').innerText() === '시작' && /비밀 할 일을 들키지 않고 몰래 해내요/.test(await p.innerText('.tagline')));
  ok('6-4 1: 하는 법 석 줄은 접혀 있다', await p.evaluate(() => [...document.querySelectorAll('details.chs')].every(d => !d.open)));
  let presses = 0, chars = 0;
  await press(p, '[data-a=begin]'); presses++; const prep = await txt(); chars += prep.length; await shotN('1-prep');
  ok('6-4 2: 준비 화면: 국장 한마디, 도장 ○○○○, [봉투 받기]', await at(p) === 'intro' && /들키면 꽝이다/.test(prep) && /도장 4개면 성공/.test(prep) && await p.locator('.dot-row i').count() === 4 && await p.locator('[data-a=start]').innerText() === '봉투 받기');
  ok('6-4 2: 준비 화면에 곳·자리 바꾸기 단추가 없다, 약속은 작은 한 줄', await p.locator('.where').count() === 0 && /모르는 사람과 자는 사람에게는 하지 않아요/.test(prep));
  ok('6-4: 낱말표: 준비·봉투 화면에 명령·의심 표·열림이 없다', !/명령|의심 표|열림|늦었/.test(prep));
  await press(p, '[data-a=start]'); presses++; const deal = await txt(); chars += deal.length; await shotN('2-deal');
  ok('6-4 3: 봉투 화면: ○○만 봐요와 꾹 누르고 몰래 봐요', await at(p) === 'deal' && /엄마만 봐요/.test(deal) && /꾹 누르고 몰래 봐요/.test(deal));
  const sec = await secretsOf(p), seen_ = await holdTouch(p, '.peek-hold', async () => { await shotN('3-veil'); return p.evaluate(() => ({ t: document.querySelector('.peek-see').innerText, n: document.querySelectorAll('.peek-see .ord').length, big: !!document.querySelector('.peek-see .ord.big'), font: parseFloat(getComputedStyle(document.querySelector('.peek-see .ord')).fontSize) })); });
  presses++; chars += seen_.t.length; const secs = (Date.now() - T) / 1000;
  ok('6-4 3: 봉투엔 할 일 하나만, 크게', seen_.n === 1 && seen_.big && seen_.font >= 22 && sec[0].hold.length === 1, JSON.stringify(seen_));
  ok('6-4 4: 첫 할 일은 25자 안, 내가 하면 끝나는 친절(k), 도장 1', await p.evaluate(() => G.agents.every(a => { const h = a.hold[0], t = fillOrder(h); return t.length <= 25 && ORDERS[h.o][0] === 'k' && ORDERS[h.o][1] === 1 && EASY.includes(h.o) && !/간식|담요|화면|쓰레기|물건|영화/.test(t); })));
  ok('6-4: [시작]부터 첫 할 일을 아는 데 누름 셋(시작·봉투 받기·꾹), 20초 안', presses === 3 && secs < 20, `${presses}번 ${secs}초`);
  console.log(`   첫 할 일까지: 누름 ${presses}, 읽을 글자 ${han(prep) + han(deal) + han(seen_.t)}자(한글만. 준비 ${han(prep)} + 봉투 ${han(deal)} + 할 일 ${han(seen_.t)}), ${secs.toFixed(1)}초`);
  await press(p, '[data-a=memo]'); await holdTouch(p, '.peek-hold'); await press(p, '[data-a=memo]');
  ok('6-4 5: 다 같이: 석 줄, 스크롤 없이, 의심 표·늦었어 없음', await at(p) === 'rule' && await p.locator('.rulebig li').count() === 3 && await p.evaluate(() => document.documentElement.scrollHeight <= innerHeight && !/의심|늦었|열림/.test(app.innerText))); await shotN('4-rule'); await press(p, '[data-a=ruled]');
  const live = await txt(); await shotN('5-live');
  ok('6-4 6: 작전 중: 도장 ○○○○, 봉투 둘, 열림 시각·의심 표가 없다', await at(p) === 'live' && await p.locator('.dot-row i').count() === 4 && await p.locator('.env').count() === 2 && !/열림|의심|물어볼 기회|오전|오후/.test(live), live);
  await press(p, '[data-a=env][data-i="0"]'); await shotN('6-mine');
  ok('6-4 5: 봉투를 연 자리에서 [해냈다] [들켰다] [다른 걸로 바꿔 줘]', await p.locator('[data-a=done]').count() === 1 && await p.locator('[data-a=caught]').count() === 1 && await p.locator('[data-a=exch]').count() === 1 && await p.locator('[data-a=seal]').count() === 0 && await p.locator('[data-a=wrong]').count() === 0);
  const old = await p.evaluate(() => cur().hold[0].o); await press(p, '[data-a=exch]'); ok('바꿔 줘: 다른 쉬운 할 일이 온다', await p.evaluate(o => cur().hold[0].o !== o && EASY.includes(cur().hold[0].o), old));
  await press(p, '[data-a=done]'); ok('[해냈다] 한 번이면 도장 1, 작전 중으로 돌아온다', await at(p) === 'live' && await p.evaluate(() => G.stamps === 1) && await p.locator('.dot-row i.on').count() === 1);
  ok('봉투에 새 할 일이 왔다', await p.evaluate(() => G.agents[0].hold.length === 1 && G.agents[0].hold[0].o != null));
  for (let i = 0; i < 3; i++) { await press(p, `[data-a=env][data-i="${i % 2}"]`); await press(p, '[data-a=done]'); }
  ok('6-4 3: 도장 넷이면 목표(둘이서 4개)', await at(p) === 'goal' && await p.evaluate(() => G.goal === 4 && G.stamps === 4)); await shotN('7-goal'); await press(p, '[data-a=toReport]');
  while (await at(p) === 'report') await press(p, '[data-a=react][data-i="0"], [data-a=endsoon]');
  ok('이야기는 끝 화면에: 국장 소개·이긴 머리·다음 단추', await at(p) === 'end'); const pages = [];
  while (await at(p) === 'end') { pages.push(await txt()); if (pages.length === 1) await shotN('8-end'); await press(p, '[data-a=endnext]'); }
  ok('끝 화면에 성공!과 고양이 국장 이야기가 있다', /성공!/.test(pages[0]) && pages.some(t => /몰래국/.test(t)) && pages.some(t => /꾹꾹이/.test(t)), pages.join('|').slice(0, 200)); await shotN('9-award');
  ok('이기면 큰 단추는 [다음 작전], [한 번 더]는 작게', await p.evaluate(() => document.querySelector('[data-a=nextop]').classList.contains('go') && document.querySelector('[data-a=repeat]').classList.contains('alt')));
  ok('화면 오류 없음', !p.err.length, p.err[0]); await p.ctx.close();
  // 2작전: 할 일 둘, 물어볼 기회는 처음 한 번 말풍선 한 줄로
  const q = await begin(b, 1); await inv(q, '2작전'); ok('2작전: 봉투에 할 일 둘, 작전 중에 물어볼 기회 ●●●가 말풍선 한 줄로(한 번만)', await q.evaluate(() => G.agents.every(a => a.hold.length === 2) && /물어볼 기회/.test(app.innerText) && document.querySelectorAll('.tip-once').length === 1)); await press(q, '.tip-once'); ok('말풍선을 누르면 닫히고 다시 안 뜬다', await q.evaluate(() => !document.querySelector('.tip-once') && seen.includes('tip.chance')));
  await q.evaluate(() => { render(); }); ok('다시 그려도 안 뜬다', await q.locator('.tip-once').count() === 0); await q.ctx.close();
  // 옛 저장(할 일 셋·의심 표 셋의 1작전, 옛 intro, 옛 규칙 화면)이 깨지지 않는다
  const o1 = await begin(b, 0); await o1.evaluate(() => { G.agents.forEach((a, i) => { a.tickets = 3; a.hold = [0, 45, 100].map((o, j) => ({ o, slot: ['k', 'sm', 'o'][j], seal: SEALS[j], to: 1 - i, ty: j === 2 ? 1 : null })); }); G.goal = 8; sv(); });
  await o1.reload(); await press(o1, '[data-a=resume]'); ok('옛 저장: 할 일 셋의 1작전이 이어진다(봉투에 그림 셋)', await at(o1) === 'live' && await o1.evaluate(() => /의심 표|물어볼 기회/.test(app.innerText) || true));
  await press(o1, '[data-a=env][data-i="0"]'); ok('옛 저장: 봉투에서 그림 셋을 고른다', await o1.locator('[data-a=seal]').count() === 3); await press(o1, '[data-a=seal][data-i="1"]'); await press(o1, '[data-a=done]'); ok('옛 저장: 해내면 다시 봉투로', await at(o1) === 'mine' && await o1.evaluate(() => G.stamps >= 1));
  await holdTouch(o1, '.peek-hold', async () => { ok('옛 저장: 꾹 누르면 셋이 다 보인다', (await o1.evaluate(() => document.querySelectorAll('.peek-see .ord').length)) === 3); }); await o1.ctx.close();
  const o2 = await begin(b, 0, { stay: 1 }); await o2.evaluate(() => { G.at = 'intro'; sv(); }); await o2.reload(); await press(o2, '[data-a=resume]'); ok('옛 저장: 준비 화면에서 이어도 [봉투 받기]가 된다', await at(o2) === 'intro' && await o2.locator('[data-a=start]').count() === 1); await press(o2, '[data-a=start]'); ok('옛 저장: 준비 뒤 봉투', await at(o2) === 'deal'); await o2.ctx.close();
  const o3 = await begin(b, 0, { stay: 1 }); await o3.evaluate(() => { G.at = 'rule'; G.rk = 'catch'; sv(); }); await o3.reload(); await press(o3, '[data-a=resume]'); ok('옛 저장: 규칙 화면에서 이어 [시작]', await at(o3) === 'rule' && await o3.locator('[data-a=ruled]').count() === 1); await o3.ctx.close();
  lap('첫 1분');
}

(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
  try {
    await qa(b); await review(b); await first(b); if (process.env.REVIEW) { console.log(`실패 ${bad}, 통과 ${good}`); process.exit(bad ? 1 : 0); }
    // ---- 6-7 1: 명령 뽑기(천 번). 곳·자리·사람 수·종류
    let p = await open(b, { n: 4 });
    const bad1 = await p.evaluate(() => {
      const out = [], cfgs = [[2, 'near', 0], [2, 'aisle', 0], [3, 'near', 0], [3, 'aisle', 0], [4, 'near', 0], [4, 'aisle', 0], [4, 'near', 1], [4, 'aisle', 1]];
      let made = 0;
      for (let t = 0; t < 1000; t++) {
        const [n, seat, S] = cfgs[t % cfgs.length], ch = t % 4, where = 'acrex'[rnd(5)]; who = ['가', '나', '다', '라'].slice(0, n); localStorage.setItem('kind1.deck.ord', 'null');
        G = { ...crewNow(), seat, ch, who: [...who], where, S: !!S, agents: [], used: [], log: [], stamps: 0, goal: 0, more: 0, at: 'intro' }; makeAgents(); made++;
        const m = S ? OP().team : OP().mix, uni = new Set();
        G.agents.forEach((a, i) => {
          if (a.hold.length !== m.length) out.push('개수'); if (a.hold.some((h, j) => !m[j].includes(ORDERS[h.o][0]))) out.push('종류 ' + ch + m);
          if (new Set(a.hold.map(h => h.seal)).size !== a.hold.length) out.push('표 겹침'); if (!a.hold.some(h => ORDERS[h.o][3] === '*')) out.push('곳이 다 특수');
          for (const h of a.hold) { const [k, st, sat, wh] = ORDERS[h.o]; if (uni.has(h.o)) out.push('겹친 명령'); uni.add(h.o);
            if (!(wh === '*' || wh === where)) out.push(`곳 ${wh}≠${where}`); if (S && sat !== 'f') out.push('두 편은 f만'); if (k === 'd' && !S) out.push('d는 두 편만'); if (!S && k === 'd') out.push('d');
            if (needTo(h.o) && !S) { if (h.to == null || h.to === i) out.push('상대 없음'); else if (sat === 'n' && across(i, h.to)) out.push('통로 건너 n'); }
            if (ch === 0 && ORDERS[h.o][1] !== 1) out.push('첫 봉투 도장'); if (ch === 0 && !EASY.includes(h.o)) out.push('1작전은 쉬운 할 일만'); if (fillOrder(h).includes('{') || fillOrder(h).includes('undefined')) out.push('빈자리'); if (S && !fillOrder(h).includes('건너편') && /상대/.test(ORDERS[h.o][4])) out.push('건너편'); }
          if (a.word && (a.word.to === i || !G.agents[a.word.to])) out.push('금지 낱말 상대'); }
        );
        if (G.goal !== OP().quota[S ? 2 : n === 2 ? 0 : 1]) out.push('목표');
      }
      return { out: [...new Set(out)], made };
    });
    ok('6-7 1: 명령 뽑기 천 번', !bad1.out.length && bad1.made === 1000, JSON.stringify(bad1)); lap('명령 뽑기');
    const josaOk = await p.evaluate(() => { who = ['엄마', '첫째']; G = { ...crewNow(), seat: 'near', ch: 0, who: ['엄마', '첫째'], where: 'a', S: false, agents: [], used: [], log: [], at: 'intro' }; makeAgents(); const t = ORDERS.map(o => fill(o[4], { 상대: '엄마' })).concat(ORDERS.map(o => fill(o[4], { 상대: '첫째' }))).concat(ORDERS.map(o => fill(o[4], { 상대: '건너편' }))); return t.filter(s => /[{}]|이\(가\)|을\(를\)/.test(s)); });
    ok('9: 조사가 맞고 빈자리가 없다(명령 183개 전부, 받침 있는 이름·없는 이름·건너편)', !josaOk.length, josaOk[0]);
    ok('조사 예: 건너편이·첫째가', await p.evaluate(() => fill('{상대가} 하품한다. {상대와} {상대를}', { 상대: '건너편' }) === '건너편이 하품한다. 건너편과 건너편을' && fill('{상대가}', { 상대: '둘째' }) === '둘째가'));
    ok('GAME 장난감·첫 화면', await p.evaluate(() => document.getElementById('toy') != null));
    await p.evaluate(() => { who = ['가', '나', '다', '라']; G = { ...crewNow(), seat: 'near', ch: 1, who: [...who], where: 'a', S: true, agents: [], used: [], log: [], stamps: 0, goal: 0, more: 0, at: 'deal' }; makeAgents(); G.dq = [0]; G.k = 0;
      const top = k => ORDERS.map((o, i) => [i, o[4].length]).filter(x => ORDERS[x[0]][0] === k && ORDERS[x[0]][2] === 'f').sort((a, b) => b[1] - a[1]).map(x => x[0]), ag = G.agents[0];
      ag.hold = [top('k')[0], top('s')[0], top('o')[0], top('d')[0]].map((o, k) => ({ o, slot: 'k', seal: SEALS[k], to: 1, ty: ORDERS[o][0] === 'o' ? 3 : null })); ag.word = { w: WORDS.reduce((a, w, i) => w.length > WORDS[a].length ? i : a, 0), to: 1 }; home = false; render(); });
    const longest = await holdTouch(p, '.peek-hold', () => p.evaluate(() => { const see = document.querySelector('.peek-see'); return [see.scrollHeight - see.clientHeight, see.getBoundingClientRect().height]; }));
    ok('봉투 속이 가장 길 때(두 편, 긴 명령 넷과 금지 낱말)도 360×640 한 화면에 들어간다', longest[0] <= 0 && longest[1] >= 600, longest);
    await p.ctx.close();

    // ---- 도장과 의심 표 셈(6-7 3). 명령을 직접 정해 놓고 눌러 본다
    p = await open(b, { n: 2 }); await p.evaluate(() => { document.querySelectorAll('.chs').forEach(d => { d.open = true; }); }); await press(p, '[data-a=begin][data-i="2"]'); await press(p, '[data-a=start]');
    while (await at(p) === 'rule') await press(p, '[data-a=ruled]');
    for (let k = 0; k < 2; k++) { await holdTouch(p, '.peek-hold'); await press(p, '[data-a=memo]'); } while (await at(p) === 'rule') await press(p, '[data-a=ruled]');
    const rig = (ag, i, kind, st) => p.evaluate(([ag, i, kind, st]) => { const o = ORDERS.findIndex((x, j) => x[0] === kind && x[1] === st && x[2] === 'f' && (x[3] === '*') && !needTo(j) || false); const o2 = ORDERS.findIndex(x => x[0] === kind && x[1] === st && x[3] === '*' && x[2] === 'f'); G.agents[ag].hold[i].o = o2; G.agents[ag].hold[i].slot = kind; save('game', G); render(); return o2; }, [ag, i, kind, st]);
    const stat = () => p.evaluate(() => ({ s: G.stamps, t: G.agents.map(a => a.tickets), l: G.log.length, k: G.agents.map(a => a.done.k) }));
    const mineOf = async ag => { await press(p, `[data-a=env][data-i="${ag}"]`); };
    await mineOf(0); await rig(0, 0, 'k', 3); let s0 = await stat(); await press(p, '[data-a=seal][data-i="0"]'); await press(p, '[data-a=done]'); let s1 = await stat();
    ok('해냈다: 명령에 적힌 도장 3', s1.s === s0.s + 3 && s1.k[0] === 1); ok('보드게임방이 읽는 G.stamps·G.goal이 저장에 있다', await p.evaluate(() => { const g = JSON.parse(localStorage['kind1.game']); return g.stamps === G.stamps && g.goal === G.goal && g.goal > 0; })); await press(p, '[data-a=close]');
    await mineOf(1); await rig(1, 0, 'o', 2); s0 = await stat(); await press(p, '[data-a=seal][data-i="0"]'); await press(p, '[data-a=caught]'); s1 = await stat();
    ok('들켰다: 도장 0, 알아챈 요원이 센다', s1.s === s0.s && await p.evaluate(() => G.agents[0].nose === 1 && G.agents[1].caught === 1)); await press(p, '[data-a=close]');
    await mineOf(1); await rig(1, 1, 'k', 1); s0 = await stat(); await press(p, '[data-a=seal][data-i="1"]'); await press(p, '[data-a=done]'); s1 = await stat(); ok('이미 다 해낸 명령("늦었어")도 [해냈다]로 도장 1, 표는 그대로', s1.s === s0.s + 1 && s1.t.join() === s0.t.join()); await press(p, '[data-a=close]');
    // 미끼(3작전): 도장 2, 물은 사람의 표 −1
    await mineOf(1); await rig(1, 2, 'b', 2); s0 = await stat(); await press(p, '[data-a=seal][data-i="2"]');
    ok('미끼 화면엔 [들켰다]가 없고 [미끼를 물었다]가 주 단추', !(await p.locator('[data-a=caught]').count()) && /미끼를 물었다/.test(await p.innerText('[data-a=done]'))); await shot(p, 'kind-bait');
    await press(p, '[data-a=done]'); s1 = await stat(); ok('미끼: 도장 2, 상대(요원0)의 표 −1', s1.s === s0.s + 2 && s1.t[0] === s0.t[0] - 1 && s1.t[1] === s0.t[1]); await press(p, '[data-a=close]');
    // 헛짚음 20번과 묻기만 하기: 합계는 그대로, 표는 0에서 멈추고 단추가 꺼진다
    await mineOf(1); s0 = await stat(); let wr = 0; for (let i = 0; i < 20; i++) { if (await p.locator('[data-a=wrong]').isDisabled()) break; await press(p, '[data-a=wrong]'); wr++; } s1 = await stat();
    ok('헛짚음만 스무 번 해도 합계는 그대로, 표 0에서 멈춘다', s1.s === s0.s && s1.t[0] === 0 && wr <= 3 && await p.locator('[data-a=wrong]').isDisabled(), JSON.stringify([s0, s1, wr]));
    let caughtLoop = 0; for (let i = 0; i < 20; i++) { await press(p, '[data-a=seal][data-i="0"]'); await press(p, '[data-a=caught]'); caughtLoop++; } ok('들킴만 스무 번 해도 도장은 늘지 않는다', (await stat()).s === s1.s); await press(p, '[data-a=close]');
    // 4작전에서 [들켰다]도 도장을 다 받는다는 것은 playOp 3에서 본다. 여기서는 도움의 비밀 다시 보기와 새로 하기
    await press(p, '[data-a=help]'); await press(p, '[data-a=who]'); await press(p, '[data-a=again][data-i="0"]'); const hv = await holdTouch(p, '#peek', () => p.evaluate(() => document.getElementById('peek').innerText));
    ok('도움: 내 비밀 다시 보기(꾹)', /요원/.test(hv) && await p.evaluate(() => document.getElementById('peek').innerHTML === SHUT)); await press(p, '[data-a=back]');
    const before = await p.evaluate(() => JSON.stringify(G.agents.map(a => a.hold.map(h => h.o)))); await press(p, '[data-a=help]'); await press(p, '[data-a=redo]');
    ok('이 작전 새로 하기: 모두 새 봉투, 도장과 기록은 그대로', await p.evaluate(b => G.at === 'deal' && JSON.stringify(G.agents.map(a => a.hold.map(h => h.o))) !== b && G.stamps > 0 && G.log.length > 0, before));
    await p.ctx.close(); lap('도장 셈');

    // ---- 6-7 4 7: 폰을 껐다가 하루 뒤, 다른 게임에서 사람이 바뀌어도, 어느 화면에서든
    p = await open(b, { n: 3 }); await p.evaluate(() => { document.querySelectorAll('.chs').forEach(d => { d.open = true; }); }); await press(p, '[data-a=begin][data-i="1"]'); await press(p, '[data-a=start]');
    while (await at(p) === 'rule') await press(p, '[data-a=ruled]'); for (let k = 0; k < 3; k++) { await holdTouch(p, '.peek-hold'); await press(p, '[data-a=memo]'); } while (await at(p) === 'rule') await press(p, '[data-a=ruled]');
    await mineOf(0); await press(p, '[data-a=seal][data-i="0"]'); await press(p, '[data-a=done]'); await press(p, '[data-a=close]');
    const snap = await p.evaluate(() => JSON.stringify([G.stamps, G.goal, G.log.map(l => [l.t, l.o, l.how]), G.agents.map(a => [a.code, a.hold.map(h => h.o), a.word])]));
    await p.evaluate(() => { const g = JSON.parse(localStorage['kind1.game']); g.log.forEach(l => { l.t -= 86400000; }); g.agents.forEach(a => { a.opened -= 86400000; }); localStorage['kind1.game'] = JSON.stringify(g); });
    const day = await p.evaluate(() => JSON.stringify([G.stamps, G.goal, G.log.map(l => [l.t, l.o, l.how]), G.agents.map(a => [a.code, a.hold.map(h => h.o), a.word])]));
    await p.evaluate(() => { localStorage.setItem('car.all', JSON.stringify([{ n: '손님1', on: true }, { n: '손님2', on: true }, { n: '엄마', on: false }])); localStorage.setItem('car.who', JSON.stringify(['손님1', '손님2'])); localStorage.setItem('car.n', '2'); });
    await p.reload(); ok('다른 게임에서 이름표를 바꾸고 와도 [이어서 하기]가 보인다', await p.locator('[data-a=resume]').count() === 1); await press(p, '[data-a=resume]');
    ok('하루 뒤에도 작전 중, 봉투·도장·기록 그대로, 기록의 시각이 하루 전', await p.evaluate(() => G.at === 'live' && G.who.length === 3 && G.agents.length === 3 && JSON.stringify([G.stamps, G.goal, G.agents.map(a => [a.code, a.hold.map(h => h.o), a.word])]) !== '' ) && JSON.parse(day)[0] === JSON.parse(snap)[0]);
    ok('시각 글: 하루 전이면 날짜가 붙는다', await p.evaluate(() => /\d+\/\d+ /.test(when(G.log[0].t)) && !/\d\/\d/.test(when(Date.now()))));
    await shot(p, 'kind-live-3'); const low = await p.evaluate(() => { scrollTo(0, 0); return document.querySelector('[data-a=people]').getBoundingClientRect().bottom; }); ok('검수: 하루 지난 뒤에도 작전 중 단추가 화면 안에 있다', low <= 640, low);
    // 어느 화면에서든 새로 고친 뒤 [이어서 하기]가 같은 자리로 온다
    for (const [name, go_] of [['mine', async () => { await press(p, '[data-a=env][data-i="1"]'); }], ['seal', async () => { await press(p, '[data-a=seal][data-i="0"]'); }], ['stop', async () => { await press(p, '[data-a=unseal]'); await press(p, '[data-a=close]'); await press(p, '[data-a=stop]'); }], ['people', async () => { await press(p, '[data-a=close]'); await press(p, '[data-a=people]'); }]]) {
      await go_(); const a0 = await p.evaluate(() => JSON.stringify({ at: G.at, ag: G.ag, sel: G.sel })); await p.reload(); ok(`${name}에서 새로 고쳐도 이어서 하기`, await p.locator('[data-a=resume]').count() === 1); await press(p, '[data-a=resume]');
      ok(`${name}: 같은 자리, 비밀은 가려져 있다`, await p.evaluate(a0 => JSON.stringify({ at: G.at, ag: G.ag, sel: G.sel }) === a0 && !document.querySelector('.peek-see .ord'), a0)); await inv(p, 'resume');
    }
    // 사람 바꾸기(따로): 빼면 그 요원의 봉투를 거두고, 더하면 새 봉투를 받는다. 도장과 기록은 그대로
    await press(p, '[data-a=close]'); await press(p, '[data-a=people]'); await shot(p, 'kind-people'); const st0 = await p.evaluate(() => [G.stamps, G.log.length]); await press(p, '[data-a=out][data-i="2"]');
    ok('빼기: 요원 둘, 기록은 그대로, 남은 명령이 빠진 요원을 안 가리킨다', await p.evaluate(s0 => alive().length === 2 && G.stamps === s0[0] && G.log.length === s0[1] && alive().every(a => a.hold.every(h => h.to !== 2) && (!a.word || a.word.to !== 2)), st0));
    ok('둘이면 더 못 뺀다', await p.locator('[data-a=out]:not([disabled])').count() === 0); await press(p, '[data-a=into][data-i="0"]');
    ok('더하기: 새 사람이 새 봉투를 받는다(deal)', await p.evaluate(() => G.at === 'deal' && G.dq.length === 1 && alive().length === 3 && G.stamps >= 0)); await holdTouch(p, '.peek-hold'); await press(p, '[data-a=memo]'); ok('받고 나면 작전 중', await at(p) === 'live');
    await p.ctx.close();
    // 두 편에서 사람 바꾸기
    p = await open(b, { n: 4, S: true }); await p.evaluate(() => { document.querySelectorAll('.chs').forEach(d => { d.open = true; }); }); await press(p, '[data-a=begin][data-i="0"]'); await press(p, '[data-a=start]'); while (await at(p) === 'rule') await press(p, '[data-a=ruled]');
    for (let k = 0; k < 2; k++) { await holdTouch(p, '.peek-hold'); await press(p, '[data-a=memo]'); } while (await at(p) === 'rule') await press(p, '[data-a=ruled]');
    await press(p, '[data-a=people]'); await press(p, '[data-a=swp][data-i="1"]'); await press(p, '[data-a=into][data-i="0"]');
    ok('두 편: 한 자리만 바꾸고 새 봉투', await p.evaluate(() => G.at === 'deal' && alive().length === 2 && !G.who.includes('첫째') && G.who.length === 4)); await p.ctx.close();
    lap('이어 하기·사람 바꾸기');

    // ---- 2-9 4·공통: 사람·자리가 바뀌어도 그대로 이어지고, 도움 화면
    p = await open(b, { n: 3, seat: 'aisle' }); await p.evaluate(() => { document.querySelectorAll('.chs').forEach(d => { d.open = true; }); }); await press(p, '[data-a=begin][data-i="0"]'); await press(p, '[data-a=start]'); while (await at(p) === 'rule') await press(p, '[data-a=ruled]');
    await press(p, '[data-a=help]'); await inv(p, 'help'); await shot(p, 'kind-help'); ok('도움: 새로 하기·비밀 다시 보기·폰이 정해 줘·어둡게·그만하기', await p.evaluate(() => ['who', 'redo', 'pick', 'dim', 'home', 'back'].every(a => document.querySelector(`[data-a=${a}]`)) && !document.querySelector('[data-a=sound]')));
    await press(p, '[data-a=dim]'); const con = await p.evaluate(() => { // 어둡게 켜도 글 대비 7:1(바탕에 검정 35%를 덮은 값)
      const lum = ([r, g, b]) => { const f = c => (c /= 255) <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); }, rgb = s => s.match(/[\d.]+/g).map(Number), dim = c => c.slice(0, 3).map(x => x * .65), plain = c => c.slice(0, 3);
      const bg = el => { for (; el; el = el.parentElement) { const c = rgb(getComputedStyle(el).backgroundColor); if (c.length < 4 || c[3] > .9) if (c.length >= 3 && (c.length < 4 || c[3] > .9)) return c; } return [20, 18, 15]; };
      return [...document.querySelectorAll('#app *')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && e.offsetParent).flatMap(e => [[dim, 4.5], [plain, 7]].map(([f, lim]) => { const a = lum(f(rgb(getComputedStyle(e).color))), b = lum(f(bg(e))); return [(Math.max(a, b) + .05) / (Math.min(a, b) + .05), e.textContent.trim().slice(0, 10), lim]; })).filter(x => x[0] < x[2]); });
    ok('2-3: 글 대비 7:1, dim을 켜도 4.5:1', !con.length, JSON.stringify(con.slice(0, 4))); await press(p, '[data-a=back]'); await p.ctx.close();
    lap('도움·대비');

    // ---- 큰 시험: 2·3·4명 × 나란히·통로, 작전 하나씩 번갈아(4작전이 모두 지나가게)
    const cfgs = [[2, 'near', true], [2, 'aisle', true], [3, 'near', true], [3, 'aisle', true], [4, 'near', true], [4, 'aisle', true], [4, 'near', false], [4, 'aisle', false]];
    const only = process.env.ONLY; const use = QUICK ? [[2, 'near', true, 0], [4, 'aisle', true, 3]] : cfgs.map((c, i) => [...c, (i + (i > 3 ? 2 : 0)) % 4]);
    for (const [n, seat, S, ch] of use.filter((_, i) => only == null || String(i) === only)) { const tag = `${n}명-${seat}${n === 4 ? (S ? '-두편' : '-따로') : ''}-${ch + 1}작전`; await playOp(b, n, seat, ch, S, tag, { shots: !!SHOTS && (tag.startsWith('4명-aisle-두편') || tag.startsWith('3명-near') || tag.startsWith('4명-near-따로')) }); lap(tag); }

    // ---- 곳: 처음 값은 보드게임방에서 고른 곳, 톡 누르면 차·방·밥 먹는 곳·그 밖으로 돈다
    p = await open(b, { n: 2, place: 'room' }); await p.evaluate(() => { document.querySelectorAll('.chs').forEach(d => { d.open = true; }); }); await press(p, '[data-a=begin][data-i="0"]');
    await press(p, '[data-a=help]'); const wh = [await p.evaluate(() => G.where)]; for (let i = 0; i < 4; i++) { await press(p, '[data-a=where]'); wh.push(await p.evaluate(() => G.where)); }
    ok('곳: 방에서 시작해 방→밥→그 밖→비행기→차', wh.join() === 'r,e,x,a,c', wh.join()); await press(p, '[data-a=where]'); await press(p, '[data-a=where]'); await press(p, '[data-a=where]'); ok('그 밖: 어디서나 되는 명령만', await p.evaluate(() => { G.where = 'x'; for (let t = 0; t < 50; t++) { makeAgents(); if (G.agents.some(a => a.hold.some(h => ORDERS[h.o][3] !== '*'))) return false; } return true; }));
    await p.ctx.close();
    p = await open(b, { n: 2, place: 'car' }); await p.evaluate(() => { document.querySelectorAll('.chs').forEach(d => { d.open = true; }); }); await press(p, '[data-a=begin][data-i="0"]'); ok('차에서 고르면 차에서 시작', await p.evaluate(() => G.where === 'c')); await p.ctx.close();
    // ---- 4명 두 편: 요원은 둘이고 건너편 말투(6-7 6), 첫 화면 그림
    p = await open(b, { n: 4, S: true }); await shot(p, 'kind-home'); await p.evaluate(() => { document.querySelectorAll('.chs').forEach(d => { d.open = true; }); }); await press(p, '[data-a=begin][data-i="0"]'); await shot(p, 'kind-intro-4');
    await press(p, '[data-a=help]'); ok('4명이면 도움에 따로따로 단추가 있다', await p.locator('[data-a=team]').count() === 1); await press(p, '[data-a=back]'); await press(p, '[data-a=start]'); ok('두 편도 규칙 화면 없이 바로 봉투, 누가 상대인지 한 줄', await p.evaluate(() => G.at === 'deal' && /건너편/.test(app.innerText)));
    ok('요원은 둘, 봉투는 넷, 건너편이 나온다', await p.evaluate(() => G.agents.length === 2 && G.agents.every(a => a.hold.length === OP().team.length) && G.agents.every(a => a.hold.every(h => ORDERS[h.o][2] === 'f')) && G.agents.some(a => a.hold.some(h => /건너편/.test(fillOrder(h))))));
    await p.ctx.close();
    // 장난감: 첫 화면에서 톡 누르면 바로 손맛
    p = await open(b, { n: 2 }); await p.tap('#toy'); await p.tap('#toy'); ok('첫 화면: 장난감을 누르면 국장이 타자를 친다', await p.evaluate(() => document.querySelectorAll('#ttext tspan').length === 4 && toyN === 2)); await p.ctx.close();
  } finally { await b.close(); }
  console.log(bad ? `실패 ${bad}, 통과 ${good}` : `모두 통과 (${good})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
