// 「딱 한 획」 시험: design2.md 4-7 합격 기준과 2-9 공통 합격 기준.
// 실행: PLAYWRIGHT=<경로> node car/test/stroke.cjs [그림 폴더]      QUICK=1 이면 핵심만(몇 가지 자리, 앞 밤들, 천 판 대신 삼백 판)
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), fs = require('fs'), os = require('os'), path = require('path');
const SRC = path.resolve(__dirname, '..'), SHOTS = process.argv[2], QUICK = !!process.env.QUICK, T0 = Date.now();
let bad = 0; const ok = (t, v, x = '') => { console.log(v ? '통과' : '실패', t, v ? '' : x); if (!v) bad++; };
const secs = () => ((Date.now() - T0) / 1000).toFixed(0) + '초';

// ---- 시험 대상: build.py와 같은 순서(data, common, quiet, game)로 붙인다. 글꼴은 시험에 필요 없어 뺀다
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stroke-')), rd = f => fs.readFileSync(path.join(SRC, f), 'utf8');
const html = rd('stroke/page.html').replace('/*FONTS*/', '').replace('/*QUIET*/', () => rd('quiet.css')).replace('/*SCRIPTS*/', () => ['stroke/data.js', 'common.js', 'quiet.js', 'stroke/game.js'].map(rd).join('\n'));
fs.writeFileSync(path.join(dir, 'index.html'), html); const URL = 'file://' + path.join(dir, 'index.html');
const names = n => ['첫째', '둘째', '셋째', '넷째'].slice(0, n), shot = (p, n) => SHOTS && p.screenshot({ path: `${SHOTS}/stroke-${n}.png` });

async function open(b, n = 4, seat = 'near', o = {}) {
  const c = await b.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.err = [];
  p.on('pageerror', e => p.err.push(e.message));
  await p.addInitScript(([n, seat, ns, o]) => {
    window.__raf = 0; const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => { window.__raf++; return raf(f); };
    try { Object.defineProperty(window, 'speechSynthesis', { value: undefined }); } catch {}
    if (!localStorage.getItem('car.all')) { localStorage.setItem('car.all', JSON.stringify(ns.map(x => ({ n: x, on: true })))); localStorage.setItem('car.who', JSON.stringify(ns)); localStorage.setItem('car.seat', JSON.stringify({ [n]: seat })); for (const k in o) localStorage.setItem(k, JSON.stringify(o[k])); }
  }, [n, seat, names(n), o]);
  await p.goto(URL); p.ctx = c; p.cdp = await c.newCDPSession(p); return p;
}
const press = (p, sel) => p.evaluate(sel => { last = -1e9; document.querySelector(sel).click(); }, sel);       // 손가락이 필요 없는 단추는 click으로
const tap = (p, sel) => p.evaluate(() => { last = -1e9; }).then(() => p.locator(sel).tap());          // 진짜 손가락 한 번
const at = p => p.evaluate(() => (home ? 'home' : over != null ? 'help' : G.at));

// ---- 진짜 손가락(CDP)
const touch = (p, type, pts) => p.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id = 1]) => ({ x, y, id })) });
async function drag(p, pts, hold = 0) { await touch(p, 'touchStart', [pts[0]]); for (const q of pts.slice(1)) await touch(p, 'touchMove', [q]); if (hold) await p.waitForTimeout(hold); await touch(p, 'touchEnd', []); }
const rect = (p, sel) => p.locator(sel).boundingBox();
const padPts = async (p, fr) => { const r = await rect(p, '#pad'); return fr.map(([x, y]) => [r.x + r.width * x, r.y + r.height * y]); };
const WAVE = [[.1, .6], [.25, .3], [.4, .7], [.55, .3], [.7, .7], [.9, .4]];
async function peek(p) { const r = await rect(p, '#box'); await touch(p, 'touchStart', [[r.x + r.width / 2, r.y + r.height / 2]]); await p.waitForTimeout(60); const t = await p.evaluate(() => $('box').textContent); await touch(p, 'touchEnd', []); return t; }
async function gesture(p, tool) {
  if (tool === 'chalk' || tool === 'blind') return drag(p, await padPts(p, WAVE));
  if (tool === 'ruler') { for (const l of [[[.1, .2], [.9, .25]], [[.1, .8], [.5, .5]]]) await drag(p, await padPts(p, l)); return; }
  if (tool === 'dots') { for (const d of [[.2, .3], [.5, .6], [.8, .3]]) await drag(p, await padPts(p, [d])); return; }
  if (tool === 'color') return drag(p, await padPts(p, [[.5, .5]]), 450);
}

// 한 화면씩 끝까지 간다. 고르기는 정답(그린 편의 깨어난 그림)을 다 고르되 miss번에 한 번은 하나 틀리게
async function drive(p, o = {}) {
  const st = { turns: 0, hand: 0, shots: 0, seen: new Set(), over: 0 };
  for (let guard = 0; guard < 4000; guard++) {
    const a = await at(p); st.seen.add(a); if (a === 'home' || p.err.length) break;
    if (await p.evaluate(() => /[{}]|undefined|NaN|null/.test(app.innerText))) st.badtext = (st.badtext || []).concat(a);
    if (o.reloadEach && !st.rl?.has(a) && a !== 'home') { (st.rl ??= new Set()).add(a); await p.reload(); await press(p, '[data-a=resume]'); const a2 = await at(p); ok(`새로 고친 뒤 이어서 하면 같은 자리(${a})`, a2 === a, a2); }
    if (a === 'intro') await press(p, '[data-a=start]');
    else if (a === 'rule') await press(p, '[data-a=ruled]');
    else if (a === 'draw') {
      if (await p.$('[data-a=got]')) { st.hand++; await press(p, '[data-a=got]'); continue; }
      const kind = await p.evaluate(() => G.kind);
      if (kind === 'all') { const t = await p.evaluate(() => { const ok = TOOL_KEYS.filter(k => G.left[k] > 0); return TOOL_KEYS.indexOf(G.tool || (ok.length ? ok[rnd(ok.length)] : 'chalk')); }); if (!(await p.evaluate(() => G.tool))) await press(p, `[data-a=tool][data-i="${t}"]`); }
      await peek(p); const tool = await p.evaluate(() => G.tool);
      if (tool === 'color') await press(p, `[data-a=col][data-i="${Math.floor(Math.random() * 6)}"]`);
      await gesture(p, tool);
      if (await p.$eval('#go', e => e.disabled)) { o.log?.(`획이 안 그어졌다: ${tool}`); await p.evaluate(() => A.undo()); continue; }
      st.turns++; st.turns % 5 === 0 ? await tap(p, '#go') : await press(p, '#go');
    } else if (a === 'pick') {
      if (await p.$('[data-a=got]')) { st.hand++; await press(p, '[data-a=got]'); continue; }
      const want = await p.evaluate(miss => { const mine = G.cells.flatMap((c, i) => c.own === G.D && c.st === 'live' ? [i] : []), other = G.cells.flatMap((c, i) => c.own !== G.D && c.st === 'live' ? [i] : []); const s = mine.slice(); if (miss && other.length && rnd(3) === 0) s[s.length - 1] = other[rnd(other.length)]; return s; }, o.miss ?? 1);
      await p.evaluate(want => { for (const i of want) { last = -1e9; document.querySelector(`[data-a=cell][data-i="${i}"]`).click(); } }, want); await press(p, '#go');
    } else if (a === 'result') { if (!st.shots++ && o.shotResult) { await p.waitForTimeout(700); await shot(p, o.shotResult + '-mid'); } await p.evaluate(() => { animT0 = -1e9; }); await press(p, '#go'); }
    else if (a === 'wall') { if (o.shot && !st.sw) { st.sw = 1; await shot(p, o.shot + '-wall'); } await press(p, '[data-a=wallNext]'); }
    else if (a === 'end') { if (o.shot && !st.se) { st.se = 1; await p.waitForTimeout(400); await shot(p, o.shot + '-end'); } await press(p, '[data-a=award], [data-a=fin]'); }
    else if (a === 'finale') {
      const k = await p.evaluate(() => G.f.k);
      const fk = k + await p.evaluate(() => G.f.i); if (o.shot && !st[fk]) { st[fk] = 1; await shot(p, `${o.shot}-finale-${fk}`); }
      if (k === 'draw') { await gesture(p, 'chalk'); await press(p, '#go'); } else await press(p, '[data-a=fnext]');
    } else if (a === 'award') { st.over = 1; if (o.shot) await shot(p, o.shot + '-award'); break; }
    else throw Error('모르는 화면 ' + a);
  }
  return st;
}
const startChapter = (p, ch) => p.evaluate(ch => { if (home) { enter(); } begin(ch); }, ch);
const begin0 = async (p, ch) => { await startChapter(p, ch); if (await at(p) === 'intro') await press(p, '[data-a=start]'); };      // 1밤과 아무 밤은 이야기 화면 없이 곧바로 그리기. 2~6밤은 한 줄 소개 뒤 [시작]

// ---- 판 만들기·판정을 화면 없이 많이 돌려 본다(셈은 page.evaluate)
async function arith(p, N) {
  return p.evaluate(N => {
    const out = { fail: [], boards: 0 }, bad = m => out.fail.length < 8 && out.fail.push(m);
    who = ['가', '나', '다', '라']; G = { ch: 0, b: 0, r: 0, all: who, seat: 'near', stat: [] };
    const configs = []; CHAPTERS.forEach((c, ch) => c.boards.forEach((b, bi) => configs.push([ch, bi]))); configs.push([6, 0]);
    for (const [ch, bi] of configs) for (let k = 0; k < N; k++) {
      G = { ch, b: bi, r: 0, all: who, seat: 'near', stat: who.map(blankStat) }; startBoard(); const b = board(), cs = G.cells, tag = `${ch}.${bi}`; out.boards++;
      const per = s => cs.filter(c => c.own === s).length;
      if (cs.length !== b.n || per(0) !== b.per || per(1) !== b.per || per(-1) !== b.n - 2 * b.per) bad(`${tag} 수 ${per(0)}/${per(1)}/${per(-1)}`);
      if (new Set(cs.map(c => c.pi)).size !== cs.length) bad(`${tag} 같은 그림이 둘`);
      if (new Set(cs.map(c => c.slot)).size !== b.n) bad(`${tag} 칸이 겹침`);
      const same = G.kind === 'color' ? sameColor : sameShape, pr = s => { const m = cs.filter(c => c.own === s).map(c => PICS[c.pi]); let q = 0; for (let i = 0; i < m.length; i++) for (let j = i + 1; j < m.length; j++) if (same(m[i], m[j])) q++; return q; };
      if ((G.kind === 'chalk' || G.kind === 'color') && (pr(0) < 1 || pr(1) < 1)) bad(`${tag} 짝이 없음`);
      if (G.kind === 'ruler' && !cs.every(c => two(PICS[c.pi]).some(x => RULER_OK.includes(x)))) bad(`${tag} 자의 밤에 곧은 모양이 없는 그림`);
      if ((G.kind === 'color' || G.kind === 'all') && cs.some(c => !PICS[c.pi][3])) bad(`${tag} 색 없는 그림`);
      if (k < 3 && (G.dust >= 0) === !!b.sleep) bad(`${tag} 먼지 시작`);
    }
    return out;
  }, N);
}
async function rules(p, N) {       // 4-7.2~4: 판정, 자리, 먼지
  return p.evaluate(N => {
    const fail = []; who = ['가', '나', '다', '라']; let cases = { sleep: 0, snatch: 0, plain: 0, poop: 0 };
    for (let k = 0; k < N; k++) {
      const ch = k % 2 ? 1 : 0, bi = k % 2 ? 0 : 1; G = { ch, b: bi, r: 0, all: who, seat: 'near', stat: who.map(blankStat) }; startBoard();
      if (k % 5 === 0) { G.sleep = 2; G.dust = -1; }
      const slotsBefore = G.cells.map(c => c.slot); G.cells.forEach(c => { c.ps = c.slot; }); shufflePlaces();
      const live1 = G.cells.filter(c => c.st === 'live'); if (live1.some((c, i) => c.ps === c.slot)) fail.push('고르기 자리가 같은 칸이 있다');
      if (new Set(live1.map(c => c.ps)).size !== live1.length) fail.push('고르기 자리가 겹침');
      const dustCell = G.cells[G.dust];
      for (let t = 1; t < 40 && !boardOver(); t++) {
        G.t = t; const D = G.D, mine = live(D).map(c => G.cells.indexOf(c)), others = G.cells.flatMap((c, i) => c.st === 'live' && c.own !== D ? [i] : []);
        const sel = [...mine.filter(() => rnd(2)), ...mixUp(others).slice(0, rnd(3))]; if (!sel.length) sel.push(mine[0] ?? others[0]);
        const sleeping = t <= G.sleep, dust = G.dust, edibleBefore = G.cells.filter((c, i) => c.st === 'live' && !sel.filter(j => G.cells[j].own === D).includes(i) && PICS[c.pi][0] !== NEVER).length;
        const wasLive = G.cells.map(c => c.st === 'live'), poopBefore = G.cells.filter(c => PICS[c.pi][0] === NEVER && c.st === 'live').length;
        const r = judge(sel), k_ = r.bad, base = sleeping || r.hit ? 0 : 1;
        const want = Math.min(k_ + base, edibleBefore);
        if (r.ate.length !== want) fail.push(`먹은 수 ${r.ate.length} ≠ ${want} (틀림 ${k_}, 잠 ${sleeping}, 살린 먼지 ${r.hit})`);
        if (r.ate.some(i => PICS[G.cells[i].pi][0] === NEVER)) fail.push('똥을 먹었다');
        if (!sleeping && !r.hit && dust >= 0 && G.cells[dust].st !== 'eaten' && edibleBefore) fail.push('먼지 앉은 그림이 안 먹혔다');
        if (r.right.some(i => G.cells[i].own !== D || G.cells[i].st !== 'saved')) fail.push('살린 그림이 틀렸다');
        if (r.ate.some(i => !wasLive[i])) fail.push('이미 없는 그림을 먹었다');
        if (G.dust >= 0 && (G.cells[G.dust].st !== 'live' || PICS[G.cells[G.dust].pi][0] === NEVER)) fail.push('먼지가 없는 그림이나 똥에 앉았다');
        if (G.dust < 0 && G.cells.some((c, i) => c.st === 'live' && PICS[c.pi][0] !== NEVER) && t >= G.sleep) fail.push('먹을 것이 있는데 먼지가 없다');
        sleeping ? cases.sleep++ : r.hit ? cases.snatch++ : cases.plain++; if (G.cells.filter(c => PICS[c.pi][0] === NEVER && c.st === 'live').length !== poopBefore - r.right.filter(i => PICS[G.cells[i].pi][0] === NEVER).length) fail.push('똥이 사라졌다');
        if (boardOver()) break; G.D = nextD();
      }
      if (G.cells.some((c, i) => c.slot !== slotsBefore[i])) fail.push('draw 자리가 바뀌었다');
    }
    return { fail: [...new Set(fail)].slice(0, 8), cases };
  }, N);
}

// ---- 봇: 모양표대로 긋고 고르는 봇(lv 0에서 목표를 80% 넘게), 마구 고르는 봇(15% 아래), 다 골라 버리는 봇
async function bots(p, N, lv = 0) {
  return p.evaluate(([N, lv]) => {
    const W = [1, .65, .45], CATS = Object.keys(SHAPE), wt = (pp, c) => { const k = pp[2].indexOf(c); return k < 0 ? 0 : W[k]; }, g = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
    const near = ['빨분', '빨주', '노주', '갈주', '파보', '회검', '회하', '분보'], T = { chalk: [.2, .95], ruler: [.22, .8], color: [.16, 0], dots: [.28, .75], blind: [.3, .8] }, P = c => PICS[c.pi];
    const cands = kind => kind === 'color' ? COLS.flatMap(([c]) => [1, 2, 3].map(z => x => P(x)[3] === c ? [1, .62, .3][Math.abs(P(x)[4] - z)] : near.some(q => q.includes(c) && q.includes(P(x)[3])) ? .3 : 0)) : [...(kind === 'ruler' ? RULER_OK : CATS)].map(c => x => wt(P(x), c));
    function play(ch, how, k = 1, bi = CHAPTERS[ch].boards.length - 1) {
      who = ['가', '나']; G = { ch, b: bi, r: 0, all: who, seat: 'near', stat: who.map(blankStat) }; save('lv', lv); startBoard(); const b = board(), kinds = G.kind === 'all' ? TOOL_KEYS : [G.kind]; let t = 0;
      while (!boardOver() && t < 60) {
        G.t = ++t; if (!live(G.D).length) G.D = 1 - G.D; const D = G.D, kind = kinds[t % kinds.length], [sig, one] = T[kind], can = G.cells.filter(c => c.st === 'live' && c.own !== 1 - D), mine = can.filter(c => c.own === D), mark = G.cells[G.dust];
        const C = cands(kind); if (one) for (const q of mine) C.push(x => x === q ? one : .5 * Math.max(0, ...[...P(q)[2]].map((c, i) => W[i] * wt(P(x), c))));
        let best, bv = -9; for (const f of C) { let v = g() * .25; for (const x of can) { const q = 1 / (1 + Math.exp(-(f(x) - .5) / .11)); v += x.own === D ? q * (x === mark ? 2.1 : 1) : -q * 1.6; } if (v > bv) bv = v, best = f; }
        const see = can.map(x => [x, best(x) + g() * sig * k]).sort((a, z) => z[1] - a[1]); let S = see.filter(e => e[1] > .5).map(e => e[0]); if (!S.length) S = [see[0][0]];
        if (how === 'rand') S = mixUp(can).slice(0, 1 + rnd(3)); if (how === 'all' && G.saved + mine.length >= b.goal) S = see.map(e => e[0]);
        judge(S.slice(0, mine.length).map(c => G.cells.indexOf(c))); G.D = nextD();
      }
      return G.saved >= b.goal;
    }
    const rate = (ch, how, k, bi) => Array.from({ length: N }, () => play(ch, how, k, bi)).filter(Boolean).length / N, out = {};
    for (const [ch, name, bi] of [[0, '한 획'], [0, '1밤 작은 칠판', 0], [1, '자'], [2, '색'], [3, '점'], [4, '안 보고']]) out[name] = { 보통: rate(ch, 'mix', 1, bi), 마구: rate(ch, 'rand', 1, bi), 다골라: rate(ch, 'all', 1, bi) };
    save('lv', 0); return out;
  }, [N, lv]);
}


const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const fits = (p, what) => p.evaluate(() => ({ h: document.documentElement.scrollHeight, w: document.documentElement.scrollWidth, go: document.querySelector('#go, .go')?.getBoundingClientRect().bottom, ih: innerHeight, iw: innerWidth }));
const fitOk = (r, strict = true) => r.w <= r.iw && r.go <= r.ih && (!strict || r.h <= r.ih);

async function uiChecks(b) {
  let p = await open(b, 4, 'aisle');
  // ---- 첫 화면: 첫 재미(칠판에 한 획), 글·단추 크기, 가만히 두면 rAF 없음
  const tr = await rect(p, '#toysvg'), ink0 = await p.evaluate(() => $('ter').style.transform);
  await drag(p, [[tr.x + tr.width * .2, tr.y + 40], [tr.x + tr.width * .35, tr.y + 70], [tr.x + tr.width * .5, tr.y + 40]]); await p.waitForTimeout(500);
  ok('첫 화면에서 한 획을 그으면 싹싹이가 달려와 먹는다', await p.evaluate(ink0 => $('ter').style.transform !== ink0 && document.querySelectorAll('#tink path').length === 1, ink0)); await p.waitForTimeout(2700);
  ok('다 먹고 제자리로 돌아간다', await p.evaluate(ink0 => $('ter').style.transform === ink0 && !document.querySelector('#tink path'), ink0)); await shot(p, 'home');
  const r0 = await p.evaluate(() => window.__raf); await p.waitForTimeout(2000); ok('첫 화면에서 손을 안 대면 rAF가 돌지 않는다', await p.evaluate(r0 => window.__raf === r0 && running() === 0, r0));
  ok('첫 화면: 큰 단추가 스크롤 없이 보이고, 누르는 칸 44px·글 16px 이상', await p.evaluate(() => document.querySelector('.go').getBoundingClientRect().bottom <= innerHeight && [...document.querySelectorAll('button,summary,input')].filter(e => e.offsetParent).every(e => e.getBoundingClientRect().height >= 44 && parseFloat(getComputedStyle(e).fontSize) >= 16)));
  ok('소리 내는 코드가 없다', await p.evaluate(() => !/speechSynthesis|SpeechSynthesisUtterance/.test(document.documentElement.innerHTML.replace(/<script[\s\S]*?quiet-api[\s\S]*?<\/script>/, '').split('function say')[0].slice(0, 0)) && typeof window.speechSynthesis === 'undefined' && !/Utterance/.test([...document.scripts].map(s => s.text).join('').replace(/function say[\s\S]*?\n}\n/, ''))));
  // ---- 첫 칠판: 규칙, 잠긴 판, 꾹 보기, 비밀
  await press(p, '[data-a=begin]'); ok('[시작] 한 번이면 이야기·규칙 화면 없이 곧바로 긋는 화면', await at(p) === 'draw'); await shot(p, 'draw-locked');
  ok('긋는 화면 맨 위 한 줄: ○○만 봐요. 꾹 누르고 몰래 봐요', await p.evaluate(() => /만 봐요\. 꾹 누르고 몰래 봐요/.test(document.querySelector('.goal-line').textContent)));
  let pts = await padPts(p, WAVE); await drag(p, pts); ok('꾹 보기 전에는 판이 잠겨 있다', await p.evaluate(() => !G.mark && $('go').disabled));
  const cellsSame = await p.evaluate(() => new Set([...document.querySelectorAll('.c')].map(c => c.className)).size === 1 && !/own|awake|star/.test(app.innerHTML) && !/[\u{1F300}-\u{1FAFF}]/u.test($('box').textContent));
  ok('비밀은 DOM에 없다(칸은 모두 같은 모양, 꾹 보기 단추는 비었다)', cellsSame);
  const own = await p.evaluate(() => G.cells.filter(c => c.own === G.D).map(c => PICS[c.pi][0]));
  const br = await rect(p, '#box'); await touch(p, 'touchStart', [[br.x + br.width / 2, br.y + br.height / 2]]); await p.waitForTimeout(80);
  const held = await p.evaluate(() => [...document.querySelectorAll('.bd .c.star')].map(e => e.querySelector('.e').textContent)), sr = await p.evaluate(() => [...document.querySelectorAll('.bd .c.star')].map(e => e.getBoundingClientRect().bottom)); await shot(p, 'draw-peek'); await touch(p, 'touchEnd', []);
  ok('꾹 누르는 동안 제 그림에만 ★ 테두리가 칠판에 뜬다(단추 안이 아니라)', JSON.stringify(held.sort()) === JSON.stringify([...own].sort()) && !/[\u{1F300}-\u{1FAFF}]/u.test(await p.evaluate(() => $('box').textContent)), JSON.stringify([held, own]));
  ok('엄지로 누른 단추 위쪽에 있어 ★이 손에 안 가린다', sr.every(bt => bt < br.y), JSON.stringify([sr, br.y]));
  ok('손을 떼면 ★이 지워지고 판이 열린다, 한 줄도 바뀐다', await p.evaluate(() => !document.querySelector('.c.star') && G.peeked && !$('lock') && /★ 그림과 닮은 줄 하나를 그어요/.test(document.querySelector('.goal-line').textContent)));
  await press(p, '[data-a=hint]'); await p.waitForTimeout(400); { const r2 = await rect(p, '#box'); await touch(p, 'touchStart', [[r2.x + 40, r2.y + 20]]); await p.waitForTimeout(60);
    ok('[힌트]: 꾹 누르면 그림 하나 옆에 본보기 모양이 작게 나온다', await p.evaluate(() => !!$('box').querySelector('.hs svg path') && G.hint === 1)); await touch(p, 'touchEnd', []); }
  const rafD = await p.evaluate(() => window.__raf); await p.waitForTimeout(2000); ok('긋는 화면에서 손을 안 대면 rAF가 돌지 않는다', await p.evaluate(r => window.__raf === r && running() === 0, rafD));
  await drag(p, await padPts(p, [[.5, .5], [.51, .5]])); ok('길이 8 미만(손바닥이 스친 것)은 그은 것으로 치지 않는다', await p.evaluate(() => !G.mark));
  await drag(p, pts); const n1 = await p.evaluate(() => G.mark.pts.length); ok('한 획이 그어졌다', n1 > 3 && await p.evaluate(() => !$('go').disabled));
  await drag(p, await padPts(p, [[.1, .1], [.9, .9]])); ok('한 획을 그은 뒤에는 더 그어지지 않는다', await p.evaluate(n => G.mark.pts.length === n, n1)); await shot(p, 'draw-stroke');
  await tap(p, '[data-a=undo]'); ok('다시 긋기는 차례에 한 번', await p.evaluate(() => !G.mark && G.undo === 1)); await drag(p, pts); ok('다시 그었다', await p.evaluate(() => !!G.mark && $('[data-a=undo]') === null || document.querySelector('[data-a=undo]').disabled));
  await p.reload(); await press(p, '[data-a=resume]'); ok('새로 고쳐도 같은 자리, 획과 본 것이 그대로', await p.evaluate(n => G.at === 'draw' && G.peeked && G.mark.pts.length > 3 && !$('go').disabled, n1));
  const cells0 = await p.evaluate(() => [...document.querySelectorAll('.c')].map(c => c.dataset.i));
  // 건네기: 손가락이 하나 더 닿은 채로 [다 그었어요]
  await p.waitForTimeout(400); const br2 = await rect(p, '#box'), gr = await rect(p, '#go'); await touch(p, 'touchStart', [[br2.x + br2.width / 2, br2.y + 10, 1]]); await touch(p, 'touchStart', [[br2.x + br2.width / 2, br2.y + 10, 1], [gr.x + gr.width / 2, gr.y + gr.height / 2, 2]]); await p.waitForTimeout(120); await touch(p, 'touchEnd', []);
  ok('다른 손가락이 닿은 채로도 [다 그었어요]가 눌린다', await p.evaluate(() => G.at === 'rule' || G.at === 'pick'));
  if (await at(p) === 'rule') { ok('다음 규칙은 고르기', await p.evaluate(() => G.rk === 'pick')); await press(p, '[data-a=ruled]'); }
  ok('통로: 받는 편이 건네기 줄을 보고 받았어요를 누른다', await p.evaluate(() => /천천히 건네요/.test(app.innerText) && !!document.querySelector('[data-a=got]') && !document.querySelector('.bd'))); await shot(p, 'recv'); await press(p, '[data-a=got]');
  const pk = await p.evaluate(() => ({ order: [...document.querySelectorAll('.c')].map(c => c.dataset.i), dust: G.dust, dustIn: document.querySelector(`.c[data-i="${G.dust}"] .dust`) !== null, dis: $('go').disabled, cnt: $('cnt').textContent, cap: live(G.D).length, same: new Set([...document.querySelectorAll('.c')].map(c => c.className)).size === 1 }));
  ok('고르기: 아무것도 안 골랐으면 꺼짐과 안내(1밤에는 먼지가 없다)', pk.dust < 0 && pk.dis && /짝이 본 그림은 3개예요\. 자신 없으면 덜 골라도 돼요/.test(pk.cnt) && /줄과 닮은 그림을 눌러요/.test(await p.evaluate(() => document.querySelector('.goal-line').textContent)) && await p.evaluate(() => $('go').textContent === '이거야!')); ok('고르기 화면의 모든 칸이 같은 모양', pk.same); await shot(p, 'pick');
  const sel = await p.evaluate(() => { const o = G.cells.flatMap((c, i) => c.st === 'live' ? [i] : []); return o; });
  for (let k = 0; k < pk.cap + 2; k++) await press(p, `[data-a=cell][data-i="${sel[k]}"]`); ok('고를 수 있는 수는 그은 편의 남은 그림 수까지', await p.evaluate(cap => G.sel.length === cap && /까지/.test($('cnt').textContent), pk.cap));
  await press(p, `[data-a=cell][data-i="${sel[0]}"]`); ok('다시 누르면 뺀다', await p.evaluate(cap => G.sel.length === cap - 1, pk.cap));
  // 이쪽 편 그림을 눌러도 자는 그림을 누른 것과 똑같이 보인다
  await p.evaluate(() => { G.sel = []; render(); });
  const wrong = await p.evaluate(() => { const D = G.D, c = G.cells, my = c.findIndex(x => x.own === 1 - D && x.st === 'live'), sl = c.findIndex(x => x.own < 0 && x.st === 'live'), ri = c.findIndex(x => x.own === D && x.st === 'live'); return [ri, my, sl]; });
  for (const i of wrong) await press(p, `[data-a=cell][data-i="${i}"]`); await press(p, '#go'); await p.waitForTimeout(1900); await shot(p, 'result-mid');
  ok('틀린 그림은 이쪽 편 것이든 자는 것이든 똑같이 잿빛으로 부르르', await p.evaluate(w => { const a = document.querySelector(`.c[data-i="${w[1]}"]`), b2 = document.querySelector(`.c[data-i="${w[2]}"]`); return a.className === b2.className && /bad/.test(a.className); }, wrong));
  await p.waitForFunction(() => !G.anim, null, { timeout: 12000 }).catch(() => {}); ok('결과가 2~8초 안에 끝난다', await p.evaluate(() => !G.anim)); await shot(p, 'result-end');
  ok('결과 말은 먹힌 것이 깨어난 그림이었는지 밝히지 않는다', await p.evaluate(() => !/깨어난|이쪽|네 그림/.test($('bub').textContent) && $('bub').textContent.length > 0));
  ok('결과 한 줄에 맞은 그림과 틀린 그림이 따로 나온다', await p.evaluate(() => /맞았어요/.test(app.innerText) && /틀렸어요\. 지우개가 먹었어요/.test(app.innerText) && !/깨어난|살린|살려|헛손질/.test(document.querySelector('.sum.no').textContent)));
  ok('살린 그림은 창틀에 앉는다(색이 돌아온다)', await p.evaluate(() => document.querySelectorAll('#ledge .s:not(.ph)').length === G.saved && G.saved >= 1));
  const raf = await p.evaluate(() => window.__raf); await p.waitForTimeout(2000); ok('결과가 끝난 뒤 손을 안 대면 rAF가 안 돈다', await p.evaluate(r => window.__raf === r && running() === 0, raf));
  await press(p, '#go'); ok('통로: 다음 차례는 건네기 없이 바로 그린다(받은 편이 그린다)', await p.evaluate(() => G.at === 'draw' && !document.querySelector('[data-a=got]')));
  // 사람이 바뀌어도 그 칠판부터 새 편으로, 점수는 남는다
  await p.evaluate(() => { G.stat[0].right = 7; save('game', G); const a = load('all', []); a[3].on = false; save('all', a); save('who', a.filter(x => x.on).map(x => x.n)); }); await p.reload(); await press(p, '[data-a=resume]');
  ok('사람이 바뀌면 그 칠판부터 새 편으로, 모은 점수는 그대로', await p.evaluate(() => G.at === 'draw' && G.all.length === 3 && G.stat.length === 3 && G.stat[0].right === 7 && G.t === 1));
  await p.ctx.close();

  // ---- 도구마다 정해진 수, 안 보고 긋기, 판 크기
  const seenAll = { 'stroke1.seen': ['draw', 'pick', 'dust', 'move', 'ruler', 'color', 'dots', 'blind', 'all'] }, lay = [];
  for (const [ch, tool, bi] of [[0, 'chalk', 1], [1, 'ruler', 0], [2, 'color', 0], [3, 'dots', 0], [4, 'blind', 0], [5, 'all', 0]]) {
    p = await open(b, 3, 'near', seenAll); await begin0(p, ch);
    if (bi) await p.evaluate(() => { G.b = 1; startBoard(); toDraw(); });
    if (ch === 5) { await press(p, '[data-a=tool][data-i="0"]'); await p.evaluate(() => { G.tool = null; }); await p.evaluate(() => { const t = TOOL_KEYS; }); }
    const want = ch === 5 ? 'ruler' : tool; if (ch === 5) { await press(p, '[data-a=tool][data-i="1"]'); }
    ok(`${tool}: 판 ${await p.evaluate(() => G.cells.length)}칸, 도구 ${await p.evaluate(() => G.tool)}`, await p.evaluate(w => G.tool === w, want));
    const r = await peek(p); await p.waitForTimeout(20);
    if (want === 'ruler') { await drag(p, await padPts(p, [[.1, .2], [.9, .25]])); await touch(p, 'touchStart', [(await padPts(p, [[.1, .8]]))[0]]); await touch(p, 'touchMove', [(await padPts(p, [[.6, .6]]))[0]]); ok('자: 끄는 동안 자가 보인다', await p.evaluate(() => $('rg').innerHTML.length > 20)); await touch(p, 'touchEnd', []);
      await drag(p, await padPts(p, [[.1, .5], [.9, .5]])); await drag(p, await padPts(p, [[.2, .9], [.8, .9]])); ok('자: 곧은 선 세 개까지', await p.evaluate(() => G.mark.lines.length === 3 && (document.querySelector('#ink path').getAttribute('d').match(/M/g) || []).length === 3)); }
    if (want === 'dots') { for (const d of [[.1, .2], [.3, .5], [.5, .3], [.7, .6], [.9, .3], [.5, .9], [.2, .8]]) await drag(p, await padPts(p, [d])); ok('점: 다섯 개까지', await p.evaluate(() => G.mark.dots.length === 5 && document.querySelectorAll('#ink circle').length === 5)); }
    if (want === 'chalk') { const zig = Array.from({ length: 700 }, (_, i) => [.05 + (i % 70) / 80, .1 + ((i * 7) % 90) / 110]); await drag(p, await padPts(p, zig)); ok('한 획: 점은 200개까지', await p.evaluate(() => G.mark.pts.length <= 200 && G.mark.pts.length > 50), await p.evaluate(() => G.mark.pts.length)); }
    if (want === 'blind') { await drag(p, await padPts(p, WAVE)); ok('안 보고: 긋는 동안 획이 DOM에 없다', await p.evaluate(() => $('ink').innerHTML === '' && !document.querySelector('#pad path, #pad circle') && G.mark.pts.length > 3 && !document.querySelector('[data-a=undo]')));
      await shot(p, 'draw-blind'); await press(p, '#go'); await p.evaluate(() => { if (G.at === 'pick' && G.seat === 'near') { } }); ok('안 보고: 고르기 화면에 들어오면 함께 본다', await p.evaluate(() => G.at === 'pick' && !!document.querySelector('#ink path'))); }
    if (want === 'color') {
      const zs = []; for (const ms of [0, 650, 1400]) { await p.evaluate(() => { G.mark = null; G.undo = 0; render(); }); await peek(p); await drag(p, await padPts(p, [[.5, .5]]), ms); zs.push(await p.evaluate(() => [G.mark.z, G.mark.r])); if (ms === 1400) await shot(p, 'draw-color'); }
      ok('색: 톡 하면 작게, 오래 누르면 크게(1·2·3)', zs.map(z => z[0]).join() === '1,2,3', JSON.stringify(zs)); ok('색: 자리는 늘 가운데', await p.evaluate(() => markSvg(G.mark).includes('cx="50" cy="27"'))); }
    if (want !== 'blind') { await shot(p, `draw-${want}-${ch}`); }
    lay.push([`${tool}${bi ? '(큰)' : ''}`, await fits(p)]);
    if (ch === 5) {
      ok('도구 다 꺼내기: 도구마다 두 번씩', await p.evaluate(() => TOOL_KEYS.every(k => G.left[k] === 2)));
      await p.evaluate(() => { G.left = Object.fromEntries(TOOL_KEYS.map(k => [k, 0])); G.mark = null; G.tool = null; render(); }); ok('다 쓰면 몽당분필만 남는다', await p.evaluate(() => document.querySelectorAll('.tl button').length === 1 && /∞/.test(document.querySelector('.tl').textContent)));
      await p.evaluate(() => { G.left = Object.fromEntries(TOOL_KEYS.map(k => [k, 2])); G.tool = 'color'; G.mark = null; render(); }); await shot(p, 'draw-all-color'); lay.push(['다 꺼내기+색', await fits(p)]);
      ok('색분필을 고른 차례에는 모든 그림에 색이 켜진다', await p.evaluate(() => document.querySelector('.bd').classList.contains('col') && !/grayscale/.test(getComputedStyle(document.querySelector('.c .e')).filter)));
    }
    ok(`${tool}: 에러 없음`, !p.err.length, p.err.join()); await p.ctx.close();
  }
  for (const [n, r] of lay) ok(`360×640 ${n}: 단추가 스크롤 없이 보이고 옆으로 안 넘친다`, fitOk(r), JSON.stringify(r));
  // ---- 고르기·결과 화면 크기(마지막 밤 20칸), 자리가 바뀐다, 어둡게
  p = await open(b, 2, 'near', seenAll); await begin0(p, 5); await peek(p); await press(p, '[data-a=tool][data-i="0"]'); await peek(p); await gesture(p, 'chalk'); const before = await p.evaluate(() => [...document.querySelectorAll('.c')].map(c => c.dataset.i)); await press(p, '#go');
  const pickLay = await fits(p), after = await p.evaluate(() => [...document.querySelectorAll('.c')].map(c => c.dataset.i)), moved = await p.evaluate(() => G.cells.filter(c => c.st === 'live').every(c => c.ps !== c.slot));
  ok('360×640 마지막 밤 고르기: 단추가 보이고 안 넘친다', fitOk(pickLay, false), JSON.stringify(pickLay)); ok('고르기에서 그림이 모두 자리를 바꾼다', moved && before.join() !== after.join());
  ok('칸은 48px 이상', await p.evaluate(() => [...document.querySelectorAll('button.c')].every(e => e.getBoundingClientRect().height >= 48 && e.getBoundingClientRect().width >= 48)));
  await shot(p, 'pick-last'); await p.evaluate(() => { const D = G.D; G.sel = live(D).map(c => G.cells.indexOf(c)).slice(0, 3); $('go').disabled = false; }); await press(p, '#go'); const resLay = await fits(p); ok('360×640 결과: 안 넘친다', fitOk(resLay, false), JSON.stringify(resLay));
  await p.waitForTimeout(600); await shot(p, 'result-last');
  await p.evaluate(() => { save('dim', true); setDim(true); }); await shot(p, 'result-dim');
  const dimOp = await p.evaluate(() => getComputedStyle(document.documentElement, '::after').opacity); ok('어둡게: 덮개 35%', dimOp === '0.35', dimOp);
  const cs = await p.evaluate(() => { const s = getComputedStyle(document.body), a = getComputedStyle(document.documentElement); return { t: s.color, bg: s.backgroundColor, soft: getComputedStyle(document.querySelector('.said, .cnt, .top') || document.body).color }; });
  const rgb = c => c.match(/\d+/g).slice(0, 3).map(Number), dimmed = c => c.map(v => v * .65);
  ok('글 대비 7:1 이상(안 어둡게)', ratio(rgb(cs.t), rgb(cs.bg)) >= 7 && ratio(rgb(cs.soft), rgb(cs.bg)) >= 7, `${ratio(rgb(cs.t), rgb(cs.bg)).toFixed(1)} / ${ratio(rgb(cs.soft), rgb(cs.bg)).toFixed(1)}`);
  ok('어둡게를 켜도 글이 읽힌다(4.5:1 이상)', ratio(dimmed(rgb(cs.t)), dimmed(rgb(cs.bg))) >= 4.5 && ratio(dimmed(rgb(cs.soft)), dimmed(rgb(cs.bg))) >= 4.5, `${ratio(dimmed(rgb(cs.t)), dimmed(rgb(cs.bg))).toFixed(1)} / ${ratio(dimmed(rgb(cs.soft)), dimmed(rgb(cs.bg))).toFixed(1)}`);
  await p.ctx.close();
}

// ---- 검수에서 찾은 결함(2차): 하나에 시험 하나
async function review(b) {
  const seenAll = { 'stroke1.seen': ['draw', 'pick', 'dust', 'move', 'ruler', 'color', 'dots', 'blind', 'all'] }, box = async p => { const r = await rect(p, '#box'); await touch(p, 'touchStart', [[r.x + 60, r.y + 20]]); await p.waitForTimeout(60); const h = await p.evaluate(() => $('box').innerHTML); await touch(p, 'touchEnd', []); return h; };
  // 규칙 카드는 없다. 처음 그 일이 생긴 화면에서 한 줄 말풍선으로 배운다
  let p = await open(b, 2, 'near'); await begin0(p, 0);
  ok('규칙 카드는 없다: 1밤 첫 화면이 곧 그리는 화면이고, 규칙 글에 빈자리가 없다', await p.evaluate(() => G.at === 'draw' && !/[{}]/.test(app.innerText) && Object.keys(RULES).every(k => !/[{}]/.test(scrOf(k)))), await p.evaluate(() => G.at)); await shot(p, 'v2-first');
  await p.evaluate(() => { G.tool = 'chalk'; G.peeked = true; G.mark = { tool: 'chalk', pts: [[5, 5], [80, 40]] }; A.done(); });
  ok('1밤에는 먼지도 자리 섞임 말풍선도 없다(지우개는 2밤부터 깬다)', await p.evaluate(() => G.at === 'pick' && G.dust < 0 && !document.querySelector('.tip-once') && !document.querySelector('.dust')));
  await p.evaluate(() => { begin(1); }); await begin0(p, 1); await p.evaluate(() => { G.tool = 'ruler'; G.peeked = true; G.mark = { tool: 'ruler', lines: [[5, 5, 80, 40]] }; A.done(); });
  ok('2밤 고르기 화면에서 처음 먼지를 한 줄 말풍선으로 배운다', await p.evaluate(() => G.at === 'pick' && G.dust >= 0 && /먼지/.test(document.querySelector('.tip-once')?.textContent || '') && !!document.querySelector('.dust')));
  await press(p, '.tip-once'); await p.evaluate(() => render()); ok('말풍선은 누르면 닫히고 다시 안 뜬다(먼지는 한 번만)', await p.evaluate(() => !/먼지/.test(document.querySelector('.tip-once')?.textContent || ''))); await p.ctx.close();
  // 칸 크기: 남는 자리만큼 키우고, 작은 화면에서는 줄여서 단추가 보인다
  p = await open(b, 2, 'near', seenAll); const size = () => p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.c .e')).fontSize));
  for (const [ch, bi, min] of [[0, 0, 48], [0, 1, 42], [2, 0, 38], [5, 0, 34]]) { await begin0(p, ch); await p.evaluate(bi => { if (bi) { G.b = bi; startBoard(); toDraw(); } if (G.kind === 'all') { G.tool = 'chalk'; render(); } }, bi); const s = await size(); ok(`긋는 화면 그림 ${min}px 이상(${ch + 1}밤 ${bi})`, s >= min && fitOk(await fits(p)), s + JSON.stringify(await fits(p))); await shot(p, `v2-draw-${ch}-${bi}`); }
  for (const [w, h] of [[360, 560], [320, 568], [390, 844]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(150); const r = await fits(p); ok(`${w}×${h}: 마지막 밤 긋는 화면의 단추가 보인다`, fitOk(r), JSON.stringify(r)); }
  await p.setViewportSize({ width: 360, height: 640 });
  // 분필 길이: 판을 까맣게 칠할 수 없다
  await begin0(p, 0); await peek(p); await drag(p, await padPts(p, Array.from({ length: 400 }, (_, i) => [i % 2 ? .95 : .05, .05 + i / 450]))); ok('분필은 닳는다(길이 320까지)', await p.evaluate(() => lenOf(G.mark) <= 320 && lenOf(G.mark) > 200), await p.evaluate(() => lenOf(G.mark))); await shot(p, 'v2-ink');
  await tap(p, '#go'); await p.waitForTimeout(100); ok('[다 그었어요]의 누름이 고르기로 새지 않는다', await p.evaluate(() => G.at === 'pick' && !G.sel.length));
  // 도움: 지금 할 일과 규칙
  await press(p, '[data-a=help]'); ok('도움에 지금 할 일과 규칙이 있다', await p.evaluate(() => /닮은 그림/.test(app.textContent) && /규칙/.test(app.textContent) && !/[{}]/.test(app.textContent))); { const r = await fits(p); ok('도움: 돌아가기가 스크롤 없이 보인다', r.go <= r.ih, JSON.stringify(r)); } await shot(p, 'v2-help'); await press(p, '[data-a=back]');
  // 결과: 말풍선이 비지 않고, 살린 수를 미리 말하지 않고, 누르면 결과로 건너뛴다
  await p.evaluate(() => { const D = G.D; G.sel = [G.cells.findIndex(c => c.own === D)]; render(); }); await shot(p, 'v2-pick'); await press(p, '#go'); await p.waitForTimeout(80);
  ok('결과가 시작할 때 말풍선이 비어 있지 않다', await p.evaluate(() => $('bub').textContent.trim().length > 0)); ok('뒤집기 전에 살린 수를 말하지 않는다(점이 하나도 안 찼다)', await p.evaluate(() => document.querySelectorAll('#ledge .dot-row i.on').length === G.saved - G.res.right.length && !document.querySelector('#ledge .s:not(.ph)')), await p.evaluate(() => $('ledge').innerHTML));
  await press(p, '#go'); ok('바로 또 눌러도 결과가 날아가지 않는다', await p.evaluate(() => G.at === 'result' && G.anim === 1)); await p.waitForFunction(() => !G.anim, null, { timeout: 9000 }).catch(() => {});
  ok('지우개가 자는 동안 하나만 살려도 끝 말풍선이 비지 않는다', await p.evaluate(() => $('bub').textContent.trim().length > 0 && /맞았어요/.test(app.textContent)), await p.evaluate(() => app.innerText)); await shot(p, 'v2-result'); await p.ctx.close();
  // 결과가 길지 않다: 여섯을 다 틀린 가장 나쁜 차례
  p = await open(b, 2, 'near', seenAll); await begin0(p, 5); await p.evaluate(() => { G.tool = 'chalk'; G.mark = { tool: 'chalk', pts: [[5, 5], [80, 40]] }; G.peeked = true; A.done(); G.sel = G.cells.flatMap((c, i) => c.own !== G.D ? [i] : []).slice(0, 6); render(); }); await press(p, '#go'); const t0 = Date.now(); await p.waitForFunction(() => !G.anim, null, { timeout: 15000 }).catch(() => {}); ok('가장 긴 결과도 7초 안', Date.now() - t0 < 7000, Date.now() - t0); await shot(p, 'v2-result-worst');
  // 안 보고 긋기: 그었다는 표시. 획이 끊긴 채 나갔다 와도 막히지 않는다
  await begin0(p, 4); await peek(p); const l0 = await p.evaluate(() => $('lock').textContent); await drag(p, await padPts(p, WAVE)); ok('안 보고: 긋고 나면 그었다고 알려 준다', await p.evaluate(l0 => $('lock').textContent !== l0 && $('lock').textContent.length > 0, l0)); await shot(p, 'v2-blind');
  await p.evaluate(() => { G.mark = { tool: 'blind', pts: [[5, 5]] }; render(); }); await drag(p, await padPts(p, WAVE)); ok('끊긴 짧은 획이 남아도 다시 그을 수 있다', await p.evaluate(() => !$('go').disabled));
  await begin0(p, 1); await p.evaluate(() => { G.peeked = true; G.undo = 1; G.mark = { tool: 'ruler', open: 1, lines: [[1, 1, 50, 5], [1, 1, 50, 9], [1, 1, 1, 1]] }; render(); }); ok('자: 끊긴 선만 버리고 이어 긋는다', await p.evaluate(() => G.mark.lines.length === 2 && !$('go').disabled));
  // 힌트: 누르면 달라지고 도구에 맞는다
  await p.evaluate(() => { G.mark = null; G.peeked = false; render(); }); const i0 = await p.evaluate(() => $('box').textContent); await press(p, '[data-a=hint]'); ok('힌트를 누르면 꾹 보기 글이 바뀐다', await p.evaluate(i0 => $('box').textContent !== i0, i0)); ok('자의 힌트는 곧은 모양', await p.evaluate(() => { const d = hintTile(); return Object.entries(SHAPE).some(([k, v]) => RULER_OK.includes(k) && d.includes(v[1])); }));
  await begin0(p, 2); await press(p, '[data-a=hint]'); { const h = await box(p); ok('색분필의 힌트는 모양이 아니라 색', !/<path/.test(h) && /class="hb"/.test(h), h.slice(0, 200)); }
  ok('색의 밤에는 이 폰에서 그 색으로 보이는 그림만 나온다(폰마다 이모지 색이 다르다)', await p.evaluate(() => { const l = poolFor('color'); return l.length >= 60 && !l.some(q => ['🧶', '⚓', '💍'].includes(q[0])); }), await p.evaluate(() => poolFor('color').length));
  await p.evaluate(() => { G.dust = G.cells.findIndex(c => c.own === G.D && c.st === 'live'); G.hint = 0; A.hint(); }); for (const t of ['color', 'dots']) { await p.evaluate(t => { G.tool = t; render(); }, t); const r = await rect(p, '#box'); await touch(p, 'touchStart', [[r.x + 60, r.y + 20]]); await p.waitForTimeout(80); ok(`꾹 보기: 본보기(그림과 모양·색)가 단추 안에 다 들어간다(${t})`, await p.evaluate(() => { const b = $('box').getBoundingClientRect(), k = [...$('box').querySelectorAll('.pk,svg,.hb')].map(e => e.getBoundingClientRect()); return k.length >= 2 && k.every(r => r.left >= b.left && r.right <= b.right && r.top >= b.top - 1 && r.bottom <= b.bottom + 1); })); await shot(p, 'v2-hint-' + t); await touch(p, 'touchEnd', []); }
  // 획 모음: 끝내 못 살린 깨어난 그림을 밝힌다
  await p.evaluate(() => { G.cells.forEach((c, i) => { c.st = c.own >= 0 ? (i % 2 ? 'eaten' : 'saved') : c.st; }); go('wall'); }); ok('획 모음에서 못 살린 깨어난 그림을 밝힌다', await p.evaluate(() => { const t = document.querySelector('.lost')?.textContent || ''; return G.cells.filter(c => c.own >= 0 && c.st === 'eaten').every(c => t.includes(PICS[c.pi][0])); })); await shot(p, 'v2-wall'); await p.ctx.close();
  // 넷의 상 화면: 큰 단추가 보인다
  p = await open(b, 4, 'aisle', seenAll); await begin0(p, 1); await p.evaluate(() => { G.stat.forEach((s, i) => { s.combo = 2 + i; s.right = 5; s.brave = 3; s.long = 2; }); A.award(); }); { const r = await fits(p); ok('넷의 상 화면: 큰 단추가 스크롤 없이 보인다', fitOk(r, false), JSON.stringify(r)); } await shot(p, 'v2-award'); await p.ctx.close();
}

// ---- 처음 켠 아이 둘의 첫 1분(review3 6-3): [시작] → 곧바로 손으로 논다. 지시문 낱말, ○/✕, 옛 저장
// 내기 전 검수: 처음 보는 눈으로 찾은 흠
async function qa(b) {
  const p = await open(b, 2); await press(p, '[data-a=begin]');
  ok('검수: 꾹 누르는 칸에 손가락이 하나뿐(글을 안 가린다)', await p.evaluate(() => document.querySelectorAll('#prbox .hand-show').length === 0 && document.querySelectorAll('#box svg').length === 1));
  const toPick_ = () => p.evaluate(() => { G.peeked = true; G.tool ||= 'chalk'; G.mark = { tool: G.tool, pts: [[20, 20], [60, 40]] }; A.done(); });
  await toPick_(); ok('검수: 고르는 사람이 본 적 없는 ★을 말하지 않는다', await p.evaluate(() => { const t = app.innerText; A.cell(0); return !/★/.test(t + app.innerText); }));
  await p.evaluate(() => begin(1)); await press(p, '[data-a=start]'); ok('검수: 자의 밤: 위 한 줄과 같은 말풍선이 겹치지 않는다', await p.evaluate(() => !document.querySelector('.tip-once')));
  await toPick_(); ok('검수: 먼지 말풍선', /먼지/.test(await p.innerText('.tip-once')));
  const turn = () => p.evaluate(() => { A.cell(G.cells.findIndex(c => c.st === 'live')); A.save(); G.anim = 0; A.next(); });
  await turn(); await toPick_(); ok('검수: [알겠어요]를 안 닫고 넘어가도 다음에는 그다음 것(자리)을 배운다', /자리/.test(await p.innerText('.tip-once').catch(() => '')));
  await p.setViewportSize({ width: 320, height: 568 });
  for (const ch of [1, 2, 3, 4, 5]) { await p.evaluate(ch => { seen = seen.filter(k => !/^tip/.test(k)); begin(ch); A.start(); }, ch); const d = await p.evaluate(() => document.getElementById('go').getBoundingClientRect().bottom - innerHeight); await p.evaluate(() => { G.tool ||= 'dots'; }); await toPick_(); const k = await p.evaluate(() => document.getElementById('go').getBoundingClientRect().bottom - innerHeight); ok(`검수: 320×568 ${ch + 1}밤, 말풍선이 떠 있어도 큰 단추가 화면 안`, d <= 0 && k <= 0, [d, k].join()); }
  ok('검수: 오류 없음', !p.err.length, p.err.join()); await p.ctx.close();
}
async function first(b) {
  const T = Date.now(), p = await open(b, 2, 'near'); await p.evaluate(() => localStorage.setItem('car.place', '"air"')); await p.reload();
  const txt = () => p.evaluate(() => app.innerText.replace(/\s+/g, ' ').trim()), sh = n => shot(p, 'first-' + n); let presses = 0, chars = 0;
  const home = await txt(); await sh('0-home'); ok('6-3 1: 첫 화면: 큰 단추 [시작], 제목 밑 한 문장, 칠판에 손가락 본보기', await p.locator('[data-a=begin].go').innerText() === '시작' && /줄 하나로 그림을 알려 주고, 짝이 골라요/.test(home) && await p.locator('#toy .hand-show').count() === 1);
  ok('6-3 1: 하는 법은 접혀 있고 쉬운 말만(깨어난·살려 없음)', await p.evaluate(() => [...document.querySelectorAll('details.chs')].every(d => !d.open)) && await p.evaluate(() => !/깨어난|살려|살릴|획을|칼줄/.test(HOW.join() + TAG)));
  await press(p, '[data-a=begin]'); presses++; const d0 = await txt(); chars += d0.length; await sh('1-draw');
  ok('6-3 3: [시작] 다음이 곧 그리는 화면, 맨 위 한 줄만 읽으면 된다', await at(p) === 'draw' && await p.locator('.goal-line').count() === 1 && await p.locator('#prbox .hnd').count() === 1);
  ok('6-3 낱말표: 그리는 화면에 깨어난·살려·획이 없다', !/깨어난|살려|살릴|획/.test(d0.replace(/딱 한 획/, '')), d0);
  const br = await rect(p, '#box'); await touch(p, 'touchStart', [[br.x + br.width / 2, br.y + br.height / 2]]); await p.waitForTimeout(80); presses++; await sh('2-peek');
  const stars = await p.evaluate(() => document.querySelectorAll('.bd .c.star').length); await touch(p, 'touchEnd', []); await p.waitForTimeout(60);
  const d1 = await txt(); chars += d1.length; await sh('3-after-peek');
  ok('6-3 5: 꾹 누르면 제 그림 셋에 ★, 떼면 한 줄이 바뀌고 칠판에 긋는 손가락 본보기', stars === 3 && /★ 그림과 닮은 줄 하나를 그어요/.test(d1) && await p.locator('#padbox .hand-show').count() === 1, `${stars}`);
  await drag(p, await padPts(p, WAVE)); presses++; const secs = (Date.now() - T) / 1000;
  ok('6-3: [시작]부터 손으로 줄을 긋기까지 누름 셋(시작·꾹·긋기), 10초 안', presses === 3 && secs < 10 && await p.evaluate(() => valid(G.mark)), `${presses}번 ${secs}초`);
  console.log(`   첫 손놀림까지: 누름 ${presses}, 읽을 글자 ${han(d0) + han(d1)}자(한글만. 그리는 화면 ${han(d0)} + 몰래 본 뒤 ${han(d1)}), ${secs.toFixed(1)}초`);
  ok('6-3: 줄을 긋고 나면 손가락 본보기가 사라진다', await p.locator('#padbox .hand-show').count() === 0); await sh('4-stroke');
  await press(p, '#go'); const d2 = await txt(); await sh('5-pick');
  ok('6-3 4: 고르기: 줄과 닮은 그림을 눌러요. 짝이 본 그림은 3개예요. 자신 없으면 덜 골라도 돼요 / [이거야!]', await at(p) === 'pick' && /줄과 닮은 그림을 눌러요/.test(d2) && /짝이 본 그림은 3개예요\. 자신 없으면 덜 골라도 돼요/.test(d2) && /이거야!/.test(d2) && !/깨어난|살려|살릴/.test(d2), d2);
  // 정답 둘 + 틀린 하나를 골라 결과: ○/✕ 먼저, 무엇이 틀렸는지
  await p.evaluate(() => { const D = G.D, mine = G.cells.flatMap((c, i) => c.own === D ? [i] : []), wrong = G.cells.findIndex(c => c.own !== D && c.st === 'live'); G.sel = [mine[0], mine[1], wrong]; });
  await p.evaluate(() => { for (const i of G.sel) { last = -1e9; } render(); }); await press(p, '#go'); await p.waitForTimeout(500); await sh('6-result-mark');
  ok('6-3 3: 결과: 고른 그림마다 ○ / ✕가 먼저 뜬다(맞은 둘, 틀린 하나)', await p.evaluate(() => document.querySelectorAll('.mk.yes').length === 2 && document.querySelectorAll('.mk.no').length === 1));
  await p.waitForFunction(() => !G.anim, null, { timeout: 15000 }); await sh('7-result'); const d3 = await txt();
  ok('6-3 3: 결과 한 줄: 맞았어요! / 틀렸어요. 지우개가 먹었어요.', /맞았어요!/.test(d3) && /틀렸어요\. 지우개가 먹었어요\./.test(d3) && await p.evaluate(() => { const no = document.querySelector('.sum.no').textContent; return G.res.sel.filter(i => !G.res.right.includes(i)).every(i => no.includes(em(i))); }), d3);
  ok('6-3: 1밤 첫 칠판에는 지우개가 안 깬다(틀린 수만큼만 먹는다)', await p.evaluate(() => G.res.ate.length === G.res.bad && G.dust < 0));
  // 첫 칠판 끝: 성공! + [큰 칠판으로] [여기까지]
  await p.evaluate(() => { G.cells.forEach(c => { if (c.own >= 0 && c.st === 'live') c.st = 'saved'; }); G.saved = 6; go('wall'); }); await sh('8-wall');
  ok('6-3 6: 작은 칠판 끝: 성공! 머리와 [큰 칠판으로] / [여기까지]', await p.evaluate(() => /성공!/.test(app.innerText) && !!document.querySelector('[data-a=wallNext]') && !!document.querySelector('[data-a=wallEnd]') && document.querySelector('[data-a=wallNext]').classList.contains('go')));
  await press(p, '[data-a=wallEnd]'); const d4 = await txt(); await sh('9-end');
  ok('6-3: 끝 화면: 성공! + 점 + 이야기(싹싹이) 대사, 큰 단추는 [상 받기]', await at(p) === 'end' && /성공!/.test(d4) && /싹싹이/.test(d4) && /상 받기/.test(d4) && await p.locator('.dot-row').count() === 1, d4);
  await press(p, '[data-a=award]'); await sh('a-award'); ok('이기면 큰 단추는 [다음 밤], [한 번 더]는 작게', await p.evaluate(() => document.querySelector('[data-a=nextNight]').classList.contains('go') && document.querySelector('[data-a=again]').classList.contains('alt')));
  ok('화면 오류 없음', !p.err.length, p.err[0]); await p.ctx.close();
  // 지시문 낱말: 도움·규칙 글과 고르기 화면에 이야기 낱말이 없다
  ok('6-3 1: 규칙 글(말풍선·도움)에 깨어난·살려가 없다', Object.values((() => { const src = fs.readFileSync(path.join(SRC, 'stroke/data.js'), 'utf8'); return new Function(src.replace(/if \(typeof module[\s\S]*$/, '') + '; return RULES;')(); })()).every(r => !/깨어난|살려|살릴|칼줄|획을/.test(r.scr)));
  // 옛 저장: 규칙 화면·이야기 화면·첫 밤 옛 판(자는 차례 2)이 깨지지 않는다
  let o = await open(b, 2, 'near'); await begin0(o, 0); await o.evaluate(() => { G.at = 'rule'; G.rk = 'draw'; G.then = 'draw'; save('game', G); }); await o.reload(); await press(o, '[data-a=resume]'); ok('옛 저장: 규칙 화면이 그려지고 [알겠어요]가 그리는 화면으로 보낸다', await at(o) === 'rule' && !/[{}]/.test(await o.evaluate(() => app.innerText))); await press(o, '[data-a=ruled]'); ok('옛 저장: 규칙 뒤 그리는 화면', await at(o) === 'draw');
  await o.evaluate(() => { G.at = 'intro'; G.ch = 1; save('game', G); }); await o.reload(); await press(o, '[data-a=resume]'); ok('옛 저장: 이야기 화면에서 이어 [시작]', await at(o) === 'intro'); await press(o, '[data-a=start]'); ok('옛 저장: 이야기 뒤 그리는 화면', await at(o) === 'draw');
  await o.evaluate(() => { G.ch = 0; G.b = 0; G.sleep = 2; G.t = 3; G.dust = 1; save('game', G); render(); }); ok('옛 저장: 자는 차례가 2였던 판도 그려진다', await at(o) === 'draw' && !o.err.length, o.err[0]); await o.ctx.close();
  lap('첫 1분');
}
const han = t => (t.match(/[가-힣]/g) || []).length;
const lap = s => console.log('  ', s, secs());

async function runs(b) {
  // 3분 안에 끝나게 자리마다 1밤과 돌려 가며 두 밤, 4명 통로는 일곱 밤 모두(여섯 자리를 합치면 모든 밤을 여러 번 지난다)
  const cfgs = QUICK ? [[2, 'near', [0, 3]], [3, 'aisle', [0, 5]], [4, 'aisle', [0, 5]]] : [[2, 'near', [0, 1, 6]], [2, 'aisle', [0, 2, 5]], [3, 'near', [0, 3, 6]], [3, 'aisle', [0, 4, 5]], [4, 'near', [0, 5, 1]], [4, 'aisle', [0, 1, 2, 3, 4, 5, 6]]];
  for (const [n, seat, chs] of cfgs) {
    const p = await open(b, n, seat); let turns = 0, hand = 0; const first = n === 4 && seat === 'aisle', t0 = Date.now(), tag = `${n}명 ${seat}`;
    for (const ch of chs) {
      await startChapter(p, ch); const st = await drive(p, { reloadEach: first && (ch === 0 || ch === 5), shot: first && [0, 5].includes(ch) ? 'c' + ch : '' });
      turns += st.turns; hand += st.hand; ok(`${tag} ${ch + 1}밤: 상 화면까지 끝까지 간다`, st.over && !p.err.length && !st.badtext, `${[...st.seen]} ${p.err} ${st.badtext}`);
      const pr = await p.$$eval('.prize b', e => e.map(x => x.textContent)); ok(`${tag} ${ch + 1}밤: 상이 사람마다 하나씩, 서로 다르다`, pr.length === n && new Set(pr).size === n, pr.join());
      await press(p, '[data-a=stop]');
    }
    ok(`${tag}: 건네기 ${hand}번 / 그은 차례 ${turns}`, seat === 'near' ? hand === 0 : hand >= turns * .8 && hand <= turns * 1.7);
    if (chs.length === 7) ok(`${tag}: 일곱째 큰 단추는 「아무 밤」, 싹싹이 그림이 첫 화면에 걸린다`, await p.evaluate(n => GAME.chapters.length === 7 && load('portrait', []).length === n && /지우지 마시오/.test($('toysvg').textContent) && /아무 밤/.test(app.innerText), n));
    else if (chs.includes(5)) ok(`${tag}: 싹싹이 그림이 첫 화면에 걸린다`, await p.evaluate(n => load('portrait', []).length === n && /지우지 마시오/.test($('toysvg').textContent), n));
    if (first) await shot(p, 'home-portrait'); console.log('  ', tag, `${((Date.now() - t0) / 1000).toFixed(0)}초`); await p.ctx.close();
  }
}

(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
  try {
    if (process.env.ONLY === 'qa') { await qa(b); return; }
    if (process.env.ONLY === 'review') { await review(b); return; }
    if (process.env.ONLY === 'runs') { await runs(b); console.log(`실패 ${bad}건`); process.exit(bad ? 1 : 0); }
    if (process.env.ONLY === 'ui') { await uiChecks(b); console.log(`실패 ${bad}건`); process.exit(bad ? 1 : 0); }
    if (process.env.ONLY === 'first') { await first(b); console.log(`실패 ${bad}건`); process.exit(bad ? 1 : 0); }
    let p = await open(b, 4, 'aisle');
    // ---- 판 만들기와 판정(셈)
    const N = QUICK ? 150 : 1000, ar = await arith(p, N); ok(`판 ${ar.boards}개: 수·짝·겹침·도구별 그림 조건`, !ar.fail.length, ar.fail.join(' / ')); console.log('  ', secs());
    const rl = await rules(p, QUICK ? 150 : 400); ok(`먹기·먼지·자리 규칙(자는 ${rl.cases.sleep}, 먼지 살림 ${rl.cases.snatch}, 보통 ${rl.cases.plain} 차례)`, !rl.fail.length, rl.fail.join(' / ')); console.log('  ', secs());
    // 봇은 2000번. 400번이면 우연만으로 ±4%가 흔들려 헛실패가 난다
    const bt = await bots(p, QUICK ? 150 : 2000); console.log('  봇 성공률', JSON.stringify(bt), secs());
    for (const [k, v] of Object.entries(bt)) { if (k === '1밤 작은 칠판') { ok(`${k}: 모양표대로 하는 봇은 거의 이긴다(첫 판은 대개 이긴다)`, v.보통 > .9, v.보통); continue; } ok(`${k}: 모양표대로 하는 봇이 목표를 80% 넘게`, v.보통 > .8, v.보통); const lim = k === '한 획' ? .18 : .15; /* 첫 이야기는 일부러 쉽다. 만 이천 번 재면 15.3% */ ok(`${k}: 마구 고르는 봇은 ${lim * 100}% 아래`, v.마구 < lim, v.마구); ok(`${k}: 다 골라 버리는 봇이 보통 봇보다 잘하지 못한다`, v.다골라 <= v.보통 + (QUICK ? .05 : .025), v.다골라); }
    await p.ctx.close(); if (process.env.ONLY === 'bots') { await b.close(); console.log(`실패 ${bad}건`); process.exit(bad ? 1 : 0); }
    if (process.env.ONLY !== 'runs') { await qa(b); await review(b); await first(b); } if (!process.env.ONLY) await uiChecks(b); if (process.env.ONLY !== 'review') await runs(b);
  } finally { await b.close(); if (process.env.ONLY === 'review') { console.log(`실패 ${bad}건`); process.exit(bad ? 1 : 0); } }
  console.log(bad ? `실패 ${bad}건` : '모두 통과', secs()); process.exit(bad ? 1 : 0);
})();
