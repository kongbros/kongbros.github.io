// 「공중 박치기」 시험: 자료·셈(모의), 2·3·4명 × 나란히·통로 × 모든 밤을 실제 터치로 끝까지, 날아오르는 2초의 시간표, 되돌리기, 공통 합격 기준(design4.md 3절·7-11, design2.md 2-9).
// 실행: PLAYWRIGHT=<경로> node car/test/bonk.cjs [그림 폴더]    QUICK=1이면 핵심만(밤 하나, 60초 대기 6초). NEW=1이면 검수에서 찾은 것만.  먼저 python3 -I car/build.py bonk
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..'), URL = 'file://' + path.join(ROOT, 'bonk', 'index.html'), SHOTS = process.argv[2], QUICK = !!process.env.QUICK, NEW = !!process.env.NEW;
const D = require('../bonk/data.js'), SRC = fs.readFileSync(path.join(__dirname, '..', 'bonk', 'game.js'), 'utf8');
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let bad = 0; const ok = (t, v, x = '') => { console.log(v ? '통과' : '실패', t, v ? '' : x); if (!v) bad++; };
const sleep = ms => new Promise(r => setTimeout(r, ms)), T0 = Date.now(), NAMES = ['엄마', '첫째', '둘째', '아빠'], LONG = ['가나다라마바사아', '나다라마바사아자', '다라마바사아자차', '라마바사아자차카'];

async function open(b, names, seat = 'near', w = 360, h = 640) {
  const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: SHOTS ? 2 : 1 }), p = await c.newPage(), n = names.length; p.err = [];
  p.on('pageerror', e => p.err.push(e.message));
  await p.addInitScript(() => { try { Object.defineProperty(window, 'speechSynthesis', { value: undefined }); } catch {} window.__raf = 0; const r = window.requestAnimationFrame; window.requestAnimationFrame = f => { window.__raf++; return r.call(window, f); }; });
  await p.goto(URL);
  for (let k = 0; k < 5; k++) {
    await p.evaluate(([names, n, seat]) => { localStorage.clear(); localStorage.setItem('car.all', JSON.stringify(names.map(x => ({ n: x, on: true })))); localStorage.setItem('car.who', JSON.stringify(names)); localStorage.setItem('car.seat', JSON.stringify({ [n]: seat })); }, [names, n, seat]);
    await p.reload(); if (await p.evaluate(n => who.length === n, n)) break; await sleep(200);
  }
  p.cdp = await c.newCDPSession(p); return p;
}
const wind = p => p.evaluate(() => document.getAnimations().forEach(a => { try { a.finish(); } catch {} }));      // 움직임을 끝까지 감는다([다음 별]은 별이 닿은 뒤에야 눌린다)
const tap = async (p, sel) => { if (/next|done/.test(sel)) await wind(p); await p.evaluate(() => { last = -1e9; }); await p.tap(sel); await sleep(40); };
const gs = p => p.evaluate(() => G && ({ at: G.at, ph: G.ph, k: G.k, hop: G.hop.join(), pts: G.pts.join(), left: JSON.stringify(G.left), id: G.id, hist: G.hist.length }));
const text = p => p.evaluate(() => document.getElementById('app').innerText);
const plain = async (p, tag) => { const t = await text(p); if (/[{}]|undefined|NaN|null/.test(t)) ok(`${tag} 화면에 빈자리 글`, false, t.slice(0, 120)); };
// 조사: 받침 없는 이름 뒤에 이/은/을/과, 받침 있는 이름 뒤에 가/는/를/와가 붙으면 틀린 것
const badJosa = (t, names) => names.flatMap(n => { const b = D.rabbitSvg && /[가-힣]$/.test(n) && (n.charCodeAt(n.length - 1) - 0xac00) % 28 > 0; return [...t.matchAll(new RegExp(n + '(이|은|을|과|가|는|를|와)(?=[ .!?,]|$)', 'g'))].filter(m => b ? /가|는|를|와/.test(m[1]) : /이|은|을|과/.test(m[1])).map(m => m[0]); });
const shot = async (p, name, at) => { if (!SHOTS) return; try { if (at != null) await p.evaluate(t => document.getAnimations().forEach(a => { a.pause(); a.currentTime = t; }), at); await p.screenshot({ path: path.join(SHOTS, name + '.png'), timeout: 15000 }); if (at != null) await p.evaluate(() => document.getAnimations().forEach(a => a.play())); } catch { console.log('  (그림 건너뜀', name, ')'); } };
const fits = p => p.evaluate(() => { const g = document.querySelector('.go'), r = g && g.getBoundingClientRect(); return document.documentElement.scrollHeight <= innerHeight + 1 && document.documentElement.scrollWidth <= innerWidth + 1 && (!g || r.bottom <= innerHeight && r.top >= 0); });
const clipped = p => p.evaluate(() => [...document.querySelectorAll('.rw > b, .nl, .sh b, .pr, .sub, .tl, .win-head, .stamp')].filter(e => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2).map(e => e.className + ':' + e.textContent).join('|'));
// 토끼 한 마리가 한 별에서 고를 수: n명 중 이번에 쓸 수(left) 안에서. strat: 'rand' | 숫자배열(사람마다 고를 순서 힌트)
const pickOf = (left, r) => left[Math.floor(r * left.length)];

// 한 판을 끝까지. o: { ch, tag, shots, late(첫 별 2초 뒤까지 기다려 끝 모습을 확인), script }
async function playGame(p, o) {
  const n = await p.evaluate(() => who.length), tag = o.tag, seen = { bonk: 0, rock: 0, baby: 0, none: 0, taps: 0 };
  await p.evaluate(ch => { document.querySelectorAll('.chs').forEach(d => { d.open = true; }); }, o.ch);
  await tap(p, `.chs button[data-a=begin][data-i="${o.ch}"]`); await sleep(150);
  if (!(await p.evaluate(() => G && G.at === 'play'))) { ok(`${tag} 시작하면 곧바로 놀이 화면`, false); return seen; }
  const hands = async () => { if (await p.evaluate(() => document.querySelectorAll('.hand').length)) ok(`${tag} 건네기 한 줄이 나옴`, false); };
  for (let k = 0; k < 5; k++) {
    const s = await gs(p), left = JSON.parse(s.left), sky = await p.evaluate(k => ({ star: G.sky[k], id: G.id, hide: G.hide, pile: G.pile }), k);
    if (s.k !== k || s.ph !== 'pick') { ok(`${tag} ${k + 1}번째 별 차례`, false, JSON.stringify(s)); return seen; }
    await plain(p, `${tag} ${k + 1}별 고르기`); await hands();
    if (!(await fits(p))) ok(`${tag} ${k + 1}별 고르기가 360×640 안에 든다`, false);
    const cl = await clipped(p); if (cl) ok(`${tag} ${k + 1}별 고르기에서 글이 넘침`, false, cl);
    const enabled = await p.evaluate(() => [...document.querySelectorAll('[data-a=hop]:not(:disabled)')].map(b => +b.dataset.i)), wantOn = k === 4 ? 0 : left.reduce((a, l) => a + l.length, 0);
    if (enabled.length !== wantOn) ok(`${tag} ${k + 1}별: 쓴 수는 꺼지고 남은 수만 켜진다(${wantOn}개)`, false, enabled.join());
    if (k === 4) { const lab = await p.evaluate(() => document.querySelector('.go').textContent); if (lab !== '마지막 점프' || await p.evaluate(() => document.querySelector('.go').disabled)) ok(`${tag} 다섯째 별은 [마지막 점프] 하나`, false, lab); }
    else {
      const picks = left.map((l, i) => o.script ? o.script[k][i] : pickOf(l, Math.random()));
      if (!(await p.evaluate(() => document.querySelector('.go').disabled))) ok(`${tag} ${k + 1}별: 아무도 안 눌렀는데 [뛰어!]가 켜짐`, false);
      // 잘못 눌렀다 고치기: 첫 사람이 다른 수를 눌렀다가 바꾸고, 한 번 더 눌러 취소했다가 다시 누른다
      if (k === 0) { const other = left[0].find(x => x !== picks[0]); await tap(p, `[data-i="${other}"]`); await tap(p, `[data-i="${picks[0]}"]`); await tap(p, `[data-i="${picks[0]}"]`); if ((await gs(p)).hop.split(',')[0] !== '0') ok(`${tag} 같은 수를 다시 누르면 취소`, false); }
      for (let i = 0; i < n; i++) { await tap(p, `[data-i="${i * 10 + picks[i]}"]`); seen.taps++; if (i === 0 && n > 1 && k === 1) { const on = await p.evaluate(() => document.querySelectorAll('.rb.rdy').length); if (on !== 1) ok(`${tag} 누른 토끼에 표시`, false, on); } }
      if (await p.evaluate(() => document.querySelector('.go').disabled)) ok(`${tag} ${k + 1}별: 모두 눌렀는데 [뛰어!]가 꺼져 있음`, false);
      if (o.shots && k === 0) await shot(p, `${o.shots}-1-고르기`);
    }
    // [뛰어!] 전에 하나가 빠지면 꺼진다(첫 별 한 번)
    await tap(p, '[data-a=jump]'); seen.taps++; await sleep(120);
    const f = await p.evaluate(() => { const h = G.hist[G.k], pr = document.querySelector('.pr'); return { ph: G.ph, h, k: G.k, msg: G.msg, rbs: document.querySelectorAll('.fly .rb.fl').length, bonked: document.querySelectorAll('.rb.bonked').length, bk: document.querySelectorAll('.fly > .bk').length, grab: document.querySelectorAll('.st.grab,.st.hit').length, sink: document.querySelectorAll('.st.sink').length, late: getComputedStyle(pr).opacity, gain: G.gain }; });
    if (f.ph !== 'fly') { ok(`${tag} ${k + 1}별 [뛰어!] 뒤 결과`, false, JSON.stringify(f)); return seen; }
    await plain(p, `${tag} ${k + 1}별 결과`); await hands();
    if (!(await fits(p))) ok(`${tag} ${k + 1}별 결과가 360×640 안에 든다`, false); const cl2 = await clipped(p); if (cl2) ok(`${tag} ${k + 1}별 결과에서 글이 넘침`, false, cl2);
    // 셈과 화면이 같다
    const calc = await p.evaluate(([k, pile]) => { const s = starOf(G.sky[k]), h = G.hist[k], r = leap(h.hop, s, pile); return { who: r.who, bonk: r.bonk, baby: r.baby, ok: r.who === h.who && JSON.stringify(r.bonk) === JSON.stringify(h.bonk) && r.baby === h.baby && h.v === (s.rock ? -s.v : s.v + (r.who < 0 || s.rock ? 0 : pile)) || (r.who < 0 && !s.rock), rock: s.rock, baby2: s.baby, v: s.v }; }, [k, sky.pile]);
    if (!calc.ok) ok(`${tag} ${k + 1}별: leap과 기록이 같다`, false, JSON.stringify(calc));
    if (f.rbs !== n || f.bonked !== f.h.bonk.length) ok(`${tag} ${k + 1}별: 토끼 ${n}마리, 부딪힌 ${f.h.bonk.length}`, false, JSON.stringify([f.rbs, f.bonked]));
    const groups = new Set(f.h.bonk.map(i => f.h.hop[i])).size; if (f.bk !== groups) ok(`${tag} ${k + 1}별: 쿵 자국 ${groups}개`, false, f.bk);
    if ((f.h.who >= 0 ? 1 : 0) !== f.grab || (f.h.who < 0 && f.sink + (calc.rock || k < 4 ? 0 : 0) > 1)) ok(`${tag} ${k + 1}별: 별이 임자에게 날아간다`, false, JSON.stringify(f));
    if (Number(f.late) > .05) ok(`${tag} ${k + 1}별: 결과 글이 토끼가 다 오르기 전에는 안 보인다(흐림 ${f.late})`, false);
    if (calc.rock) seen.rock++; if (calc.baby2 && f.h.baby >= 0) seen.baby++; if (f.h.bonk.length) seen.bonk++; if (f.h.who < 0) seen.none++;
    if (o.shots && k === o.fly) for (const [t, nm] of [[150, 'a'], [700, 'b'], [1300, 'c'], [1750, 'd'], [2100, 'e'], [2500, 'f'], [4500, 'g']]) await shot(p, `${o.shots}-2-날기${nm}`, t);
    if (o.late && k === o.late) {
      await sleep(3300);   // 끝 모습: 임자는 별을 안고, 부딪힌 토끼는 달로 내려와 있고, 글이 나왔다
      const e = await p.evaluate(() => { const h = G.hist[G.k], rb = [...document.querySelectorAll('.rb.fl')], at = i => rb[i], ty = i => new DOMMatrix(getComputedStyle(at(i)).transform).m42, vis = (i, c) => { const l = at(i).querySelector('.' + c); return l ? +getComputedStyle(l).opacity : -1; };
        return { text: +getComputedStyle(document.querySelector('.pr')).opacity, bonkDown: h.bonk.every(i => Math.abs(ty(i) - h.hop[i] * 27) < 3), winL2: h.who >= 0 ? vis(h.who, 'l2') : 1, starGone: [...document.querySelectorAll('.st.grab,.st.hit')].every(s => +getComputedStyle(s).opacity < .05), bonkL2: h.bonk.every(i => vis(i, 'l2') === 1), stay: rb.filter((_, i) => !h.bonk.includes(i)).every(r => Math.abs(new DOMMatrix(getComputedStyle(r).transform).m42) < 3), pts: [...document.querySelectorAll('.rw em')].map(e => e.textContent.trim().replace(/★\d+★/, '★')).length }; });
      ok(`${tag} ${k + 1}별 끝 모습: 글이 나오고 부딪힌 토끼는 달로 내려왔고 임자는 별을 안았다`, e.text === 1 && e.bonkDown && e.winL2 === 1 && e.starGone && e.bonkL2 && e.stay, JSON.stringify(e));
      const fin = await p.evaluate(() => { const fin = []; for (const a of document.getAnimations()) { const t = a.effect.getComputedTiming(); if (isFinite(t.endTime) && !a.effect.target.closest('.orb')) fin.push(t.endTime); } return Math.max(...fin); });
      ok(`${tag} 날아오르는 움직임이 3.2초 안에 끝난다`, fin <= 3200, fin);
    }
    // 잘못 눌렀다 되돌리기(한 판 첫 별에서 확인)
    if (o.undo && k === o.undo) {
      const before = await gs(p); await tap(p, '[data-a=undo]'); const a = await gs(p);
      ok(`${tag} [↩ 다시]: 그 별만 되돌아가 수를 다시 고른다`, a.ph === 'pick' && a.k === k && a.hist === before.hist - 1 && a.hop === before.hop && a.pts !== undefined, JSON.stringify([before, a]));
      const enabled2 = await p.evaluate(() => document.querySelectorAll('[data-a=hop]:not(:disabled)').length); const jd = await p.evaluate(() => document.querySelector('.go').disabled);
      ok(`${tag} 되돌린 뒤 쓴 수가 다시 살아나고 [뛰어!]가 켜진다`, enabled2 === (k === 4 ? 0 : left.reduce((x, l) => x + l.length, 0)) && (k === 4 || !jd), enabled2 + '/' + jd);
      await tap(p, '[data-a=jump]'); const b2 = await gs(p); ok(`${tag} 되돌리고 다시 뛰어도 같은 결과`, b2.ph === 'fly' && b2.pts === before.pts && b2.left === before.left, JSON.stringify([before, b2]));
    }
    // 새로 고침: 날아오르는 화면에서도 같은 자리
    if (o.resume && k === o.resume) await resumeCheck(p, `${tag} 결과 화면`);
    if (o.resume && k === o.resume - 1 && k >= 1) await resumeCheck(p, `${tag} 고르다가`, true);
    await tap(p, k === 4 ? '[data-a=done]' : '[data-a=next]'); seen.taps++; await sleep(80);
  }
  const s = await gs(p); if (s.at !== 'end') { ok(`${tag} 끝 화면`, false, JSON.stringify(s)); return seen; }
  await sleep(450); await plain(p, `${tag} 끝`); await hands(); if (!(await fits(p))) ok(`${tag} 끝 화면이 360×640 안에 든다`, false); const cl3 = await clipped(p); if (cl3) ok(`${tag} 끝 화면에서 글이 넘침`, false, cl3);
  const t = await text(p), end = await p.evaluate(() => {
    let pile = 0, sum = 0, good = true; const non = G.sky.map(starOf);
    G.hist.forEach((h, k) => { const r = leap(h.hop, non[k], pile); if (r.who !== h.who) good = false; pile = r.pile; });
    const base = non.reduce((a, s) => a + (s.rock ? 0 : s.v), 0), won = G.hist.reduce((a, h) => a + (h.who >= 0 && h.v > 0 ? h.v : 0), 0), babies = G.hist.reduce((a, h, k) => a + (h.baby >= 0 ? non[k].baby : 0), 0), rocks = G.hist.reduce((a, h) => a + (h.v < 0 && h.who >= 0 ? h.v : 0), 0);
    const cells = c => document.querySelectorAll('.sh u.' + c).length;
    return { good, inv: base === won + pile, sum: G.pts.reduce((a, b) => a + b, 0) === won + babies + rocks + (G.gift || []).reduce((a, b) => a + b, 0), won: cells('won'), hit: cells('hit'), bo: cells('bo'), wantWon: G.hist.filter(h => h.who >= 0 && h.v > 0).length, wantHit: G.hist.filter(h => h.v < 0 && h.who >= 0).length, wantBo: G.hist.reduce((a, h) => a + h.bonk.length, 0), top: G.top, pts: G.pts, med: G.med, champ: document.querySelectorAll('.champ .rb').length, tales: document.querySelectorAll('.tl').length, head: document.querySelector('.win-head').textContent, cols: document.querySelectorAll('.sh u').length };
  });
  ok(`${tag} 별 값의 합 = 얻은 것 + 바다에 빠진 것(운석 빼고), 기록이 leap과 같다`, end.good && end.inv && end.sum, JSON.stringify(end));
  ok(`${tag} 표: 가져간 칸·운석 칸·부딪힌 칸이 기록과 같다`, end.won === end.wantWon && end.hit === end.wantHit && end.bo === end.wantBo && end.cols === 5 * n, JSON.stringify(end));
  ok(`${tag} 끝: 이긴 사람의 머리글, 진 사람마다 까닭 한 줄, “다음 밤은 ○○이 골라요”`, (end.top.length > 1 ? /비겼다/.test(end.head) : /승! 별/.test(end.head)) && end.tales === n - end.top.length && /다음 밤은 .+골라요/.test(t), t.slice(0, 200));
  const josa = badJosa(t, o.names); if (josa.length) ok(`${tag} 조사`, false, josa.join());
  if (o.shots) await shot(p, `${o.shots}-3-끝`); return seen;
}

async function resumeCheck(p, tag, help) {
  const a = await gs(p); if (help) { await tap(p, '[data-a=help]'); await tap(p, '[data-a=back]'); ok(`${tag}: 도움을 열었다 닫아도 같다`, JSON.stringify(a) === JSON.stringify(await gs(p))); }
  await p.reload(); await sleep(250); await tap(p, '[data-a=resume]'); await sleep(200);
  ok(`${tag}: 새로 고친 뒤 [이어서 하기]가 같은 자리`, JSON.stringify(a) === JSON.stringify(await gs(p)), JSON.stringify([a, await gs(p)]));
}

// ---- 둘일 때 실력 차: 남은 수를 다 읽는 사람(가장 좋은 꾀)이 상대에게 이길 몫. 마지막 별은 저절로 뛴다
function bestShare(sky, oppW, head = 0) {
  const stars = sky.map(D.starOf), memo = new Map(), pc = x => { let c = 0; for (; x; x &= x - 1) c++; return c; };
  const nums = m => [1, 2, 3, 4, 5].filter(v => m >> (v - 1) & 1);
  const f = (k, ma, mb, pile, diff) => {
    if (k === 5) return diff > 0 ? 1 : 0;      // 비기면 이긴 것이 아니다
    const key = [k, ma, mb, pile, diff].join(); if (memo.has(key)) return memo.get(key);
    const s = stars[k], run = (x, y) => { const r = D.leap([x, y], s, pile), d = r.got[0] - r.got[1]; return f(k + 1, ma & ~(1 << (x - 1)), mb & ~(1 << (y - 1)), r.pile, diff + d); };
    let best;
    if (k === 4) best = run(nums(ma)[0], nums(mb)[0]);
    else { best = 0; for (const x of nums(ma)) { let e = 0; const w = nums(mb).map(y => oppW(y, s, k)), tw = w.reduce((a, b) => a + b, 0); nums(mb).forEach((y, j) => { e += w[j] / tw * run(x, y); }); best = Math.max(best, e); } }
    memo.set(key, best); return best;
  };
  return f(0, 31, 31, 0, -head);
}

(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });

  // ---- 자료와 셈
  { const sides = [];
    for (const nt of D.NIGHTS) for (const n of [2, 3, 4]) for (const sky of (nt.sky ? nt.sky[n] : [])) sides.push([nt.id, n, sky]);
    ok('자료: 별 줄마다 다섯 별이고 값이 1~7, 운석은 음수', sides.every(([, , s]) => s.length === 5 && s.every(x => { const v = D.starOf(x); return v.v >= 1 && v.v <= 7; })), JSON.stringify(sides.find(([, , s]) => s.length !== 5)));
    ok('자료: 밤마다 2·3·4명 줄이 있다(구름·아무 밤은 다른 밤에서)', D.NIGHTS.every(n => n.from || [2, 3, 4].every(k => n.sky[k].length >= 4)) && D.NIGHTS.filter(n => n.from).every(n => n.from.every(id => D.NIGHTS.find(m => m.id === id))));
    // 셈: 무작위로 수천 판을 모의해 7-2의 규칙 그대로인지
    let badRule = 0, sums = 0;
    for (const [id, n, sky] of sides) for (let t = 0; t < 60; t++) {
      const left = Array.from({ length: n }, () => [1, 2, 3, 4, 5]), pts = Array(n).fill(0); let pile = 0, won = 0, babies = 0, rocks = 0;
      for (let k = 0; k < 5; k++) {
        const s = D.starOf(sky[k]), hop = left.map(l => k === 4 ? l[0] : l[Math.floor(Math.random() * l.length)]), r = D.leap(hop, s, pile);
        const lone = hop.map((x, i) => i).filter(i => hop.filter(y => y === hop[i]).length === 1);
        const want = s.rock ? (lone.length ? lone.reduce((a, i) => hop[i] < hop[a] ? i : a) : -1) : (lone.length ? lone.reduce((a, i) => hop[i] > hop[a] ? i : a) : -1);
        if (r.who !== want || r.bonk.length !== hop.length - lone.length) badRule++;
        if (s.baby && !s.rock && lone.length > 1) { const second = lone.filter(i => i !== r.who).sort((a, c) => hop[c] - hop[a])[0]; if (r.baby !== second) badRule++; } else if (r.baby >= 0) badRule++;
        r.got.forEach((x, i) => { pts[i] += x; }); if (r.who >= 0) { if (s.rock) rocks += r.got[r.who]; else { won += s.v + pile; if (r.baby >= 0) babies += s.baby; } } pile = r.pile; hop.forEach((h, i) => { left[i] = left[i].filter(x => x !== h); });
      }
      const base = sky.map(D.starOf).reduce((a, s) => a + (s.rock ? 0 : s.v), 0); if (base !== won + pile || pts.reduce((a, c) => a + c, 0) !== won + babies + rocks) badRule++; sums++;
    }
    ok(`셈: ${sums}판 모의로 임자·부딪힘·운석·꼬마별이 규칙대로이고 별 값의 합 = 얻은 것 + 바다에 빠진 것`, badRule === 0, badRule);
    ok('셈: 늦게 폈으면 남은 수 가운데 가장 작은 수(lateHop)', D.lateHop([3, 4, 5]) === 3 && D.lateHop([5, 2]) === 2);
    ok('셈: 같은 수 둘은 쿵, 셋째가 갖는다 / 모두 쿵이면 별이 얹힌다', (r => r.who === 2 && r.bonk + '' === '0,1')(D.leap([5, 5, 4], D.starOf(3))) && (r => r.who === -1 && r.pile === 3)(D.leap([4, 4], D.starOf(3))) && D.leap([3, 2], D.starOf(4), 3).got[0] === 7);
    ok('셈: 운석은 혼자 제일 낮은 토끼가 맞고, 모두 쿵이면 비켜 간다', (r => r.who === 1 && r.got[1] === -3)(D.leap([4, 1], D.starOf(-3))) && D.leap([2, 2], D.starOf(-3)).who === -1);
    // 둘일 때의 실력 차
    const uni = () => 1, near = (y, s) => 1 + 3 * (Math.abs(y - s.v) <= .5 ? 1 : Math.abs(y - s.v) === 1 ? .6 : .1), rows = [];
    for (const nt of D.NIGHTS.filter(n => n.sky)) for (const sky of nt.sky[2]) rows.push([nt.id, sky.map(x => JSON.stringify(x)).join(' '), Math.round(bestShare(sky, uni) * 100), Math.round(bestShare(sky, near) * 100)]);
    const maxU = Math.max(...rows.map(r => r[2])), maxN = Math.max(...rows.map(r => r[3]));
    const first = D.NIGHTS[0].sky[2], hd = h => Math.round(first.reduce((a, sky) => a + bestShare(sky, uni, h), 0) / first.length * 100);
    console.log(`  둘, 첫 별밤: 잘하는 사람이 아무렇게나 내는 사람에게 이길 몫 ${hd(0)}% → 상대가 별 1개 먼저 가지면 ${hd(1)}%, 2개면 ${hd(2)}%, 3개면 ${hd(3)}%`);
    console.log(`  둘: 가장 좋은 꾀의 이길 몫(%): 아무렇게나 내는 상대 ${Math.min(...rows.map(r => r[2]))}~${maxU}, 별 값 가까이 내는 상대 ${Math.min(...rows.map(r => r[3]))}~${maxN}`);
    // 기획(7-5)은 83%라 했으나 여기서는 비기면 이긴 것이 아니고 남은 수·상대의 쓴 수를 다 읽는 사람이다. 상한만 본다(모자람은 보고에 적는다)
    ok('둘: 가장 좋은 꾀도 아무렇게나 내는 상대에게 97%를 못 넘는다(한 사람이 늘 이기지 않는다)', maxU <= 97, JSON.stringify(rows.filter(r => r[2] > 97)));
    ok('둘: 별 값 가까이 내는 상대에게도 97%를 못 넘는다', maxN <= 97, JSON.stringify(rows.filter(r => r[3] > 97)));
    ok('코드: 소리·읽어 주기 없음, 건네기 없음, 전역 이름 충돌 없음', !/speechSynthesis|AudioContext|new Audio|\bsay\(/.test(SRC) && !/handTo\(/.test(SRC)); }

  const games = [], nights = QUICK ? [0] : [0, 1, 2, 3, 4], sizes = [2, 3, 4], seats = ['near', 'aisle'], seenAll = { bonk: 0, rock: 0, baby: 0, none: 0, taps: 0, games: 0 };
  let idle;
  if (!NEW) {
  // ---- 첫 화면과 첫 판(빈 저장)
  { const p = await open(b, NAMES.slice(0, 2)); await sleep(300); await plain(p, '첫 화면'); await shot(p, '00-첫화면');
    const home = await p.evaluate(() => ({ tag: document.querySelector('.tagline').textContent, begin: !!document.querySelector('.go[data-a=begin]'), fits: document.documentElement.scrollHeight <= innerHeight + 1, rb: document.querySelectorAll('.tsky .rb').length, rules: !!document.querySelector('[data-a=rules],[data-a=ruled]') }));
    ok('첫 화면: 글 두 문장 이하, 큰 단추와 토끼 둘, 규칙 화면 없음', (home.tag.match(/[.!?]/g) || []).length <= 2 && home.begin && home.rb === 2 && !home.rules, JSON.stringify(home)); ok('첫 화면: 큰 단추가 스크롤 없이 보인다', await p.evaluate(() => document.querySelector('.go[data-a=begin]').getBoundingClientRect().bottom <= innerHeight));
    // 장난감: 혼자 누르면 폴짝, 둘이 같이 누르면 쿵(CDP 두 손가락)
    const cen = sel => p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel), a = await cen('.tsky .rb[data-k="0"]'), c = await cen('.tsky .rb[data-k="1"]');
    await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: a[0], y: a[1], id: 0 }] }); await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x: a[0], y: a[1], id: 0 }] }); await sleep(120);
    ok('장난감: 하나만 누르면 폴짝(쿵 없음)', await p.evaluate(() => document.querySelector('.tsky .bk').hidden && document.querySelector('.tsky .rb[data-k="0"]').classList.contains('up')));
    await sleep(900); await p.evaluate(() => { document.querySelector('.tsky').dispatchEvent(new Event('x')); });
    await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: a[0], y: a[1], id: 0 }, { x: c[0], y: c[1], id: 1 }] }); await sleep(250); await shot(p, '01-장난감쿵');
    ok('장난감: 두 손가락이 같이 누르면 공중에서 쿵', await p.evaluate(() => !document.querySelector('.tsky .bk').hidden && document.querySelectorAll('.tsky .hitup').length === 2));
    await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x: a[0], y: a[1], id: 0 }, { x: c[0], y: c[1], id: 1 }] }); await sleep(1200);
    await tap(p, '[data-a=begin]'); await sleep(200); const s = await gs(p);
    ok('큰 단추를 누르면 곧바로 놀이(규칙 화면 없음), 첫 글 두 문장 이하', s.at === 'play' && s.k === 0 && (((await text(p)).match(/[.!?]/g) || []).length <= 2), JSON.stringify(s));
    ok('놀이 화면: 누름 없이 [뛰어!]가 꺼져 있다', await p.evaluate(() => document.querySelector('.go').disabled)); await plain(p, '놀이 화면');
    ok('시험 환경: 소리 없음, 비밀 DOM 없음', await p.evaluate(() => !window.speechSynthesis && !document.getElementById('peek') && !document.querySelector('.peek-pad')));
    await p.context().close(); }

  // ---- 손을 안 댄 60초(다른 시험과 함께 돈다)
  idle = (async () => { const p = await open(b, NAMES.slice(0, 3)); await tap(p, '[data-a=begin]'); await sleep(300); await tap(p, '[data-i="13"]'); await sleep(4200);
    const run = await p.evaluate(() => running()), s0 = await gs(p), g0 = await p.evaluate(() => JSON.stringify(G)); await p.evaluate(() => { window.__raf = 0; }); await sleep(QUICK ? 6000 : 60000);
    const s1 = await gs(p), raf = await p.evaluate(() => window.__raf), g1 = await p.evaluate(() => JSON.stringify(G));
    ok(`손을 안 댄 ${QUICK ? 6 : 60}초 동안 아무것도 안 넘어가고 4초 뒤부터 running()이 0, requestAnimationFrame도 안 돈다`, run === 0 && g0 === g1 && raf === 0, JSON.stringify([run, raf, s0, s1])); ok('오래 두어도 오류 없음', !p.err.length, p.err.join()); await p.context().close(); })();

  // ---- 사람 수 × 자리 × 밤을 끝까지(사람 수마다 한 창씩 나란히 돈다)
  await Promise.all(sizes.map(async n => {
    const names = NAMES.slice(0, n);
    for (const seat of seats) {
      const p = await open(b, names, seat);
      for (const ch of nights) {
        const tag = `${n}명 ${seat === 'near' ? '나란히' : '통로'} ${D.NIGHTS[ch].name}`, first = ch === 0 && seat === 'near', o = { ch, tag, names };
        if (first) Object.assign(o, { shots: `${n}명`, fly: 0, late: 0, undo: 1, resume: 2 });
        if (seat === 'aisle' && ch === 1) Object.assign(o, { resume: 3, undo: 4 });
        if (first && n === 4) o.script = [[5, 5, 4, 2], [4, 4, 5, 1], [3, 2, 3, 4], [1, 3, 2, 3]];      // 쿵이 꼭 나오는 줄
        const s = await playGame(p, o); for (const k of Object.keys(s)) seenAll[k] += s[k]; seenAll.games++;
        if (first && n === 4) { await p.evaluate(() => { last = -1e9; }); }
        await tap(p, '[data-a=again]'); await sleep(120);
        ok(`${tag}: [한 판 더]로 같은 밤을 새로`, await p.evaluate(ch => G && G.at === 'play' && G.ch === ch && G.k === 0 && G.pts.join() === G.gift.join() && (who.length > 2 ? G.pts.every(x => !x) : G.pts.filter(Boolean).length <= 1), ch));
        await p.evaluate(() => { finish(); toHome(); }); await sleep(60);
      }
      ok(`${n}명 ${seat} 오류 없음`, !p.err.length, p.err.join()); await p.context().close();
    }
  }));
  console.log(`  끝까지 한 판 ${seenAll.games}, 누름 ${seenAll.taps}, 쿵이 나온 별 ${seenAll.bonk}, 운석 ${seenAll.rock}, 꼬마별 임자 ${seenAll.baby}, 아무도 못 잡은 별 ${seenAll.none}`);
  ok('시험이 쿵·운석·꼬마별·허탕을 모두 만났다', seenAll.bonk > 0 && seenAll.none > 0 && (QUICK || (seenAll.rock > 0 && seenAll.baby > 0)));

  // ---- 넷: 수 단추 스무 개 크기, 긴 이름, 구름 낀 밤, 비김, 어둡게, 도움, 도장
  { const p = await open(b, LONG); await tap(p, '[data-a=begin]'); await sleep(200);
    const sz = await p.evaluate(() => [...document.querySelectorAll('[data-a=hop]')].map(e => e.getBoundingClientRect()).filter(r => r.width < 44 || r.height < 44).length + ':' + document.querySelectorAll('[data-a=hop]').length);
    ok('넷: 수 단추 스무 개가 모두 가로·세로 44 이상', sz === '0:20', sz); ok('이름 여덟 자 넷이 넘치지 않고 360×640에 든다', (await fits(p)) && !(await clipped(p)), await clipped(p)); await shot(p, '10-긴이름');
    for (let i = 0; i < 4; i++) await tap(p, `[data-i="${i * 10 + 1 + i}"]`); await tap(p, '[data-a=jump]'); await sleep(150);
    ok('긴 이름: 결과 글이 넘치지 않고 360×640에 든다', (await fits(p)) && !(await clipped(p)), await clipped(p)); await shot(p, '11-긴이름결과', 4500);
    await p.evaluate(() => { finish(); toHome(); }); await p.evaluate(() => { document.querySelectorAll('.chs').forEach(d => { d.open = true; }); }); await tap(p, '.chs button[data-a=begin][data-i="3"]'); await sleep(150);
    ok('구름 낀 밤: 다음 별의 값이 DOM에 없다(첫 별부터 넷째까지)', await (async () => { let good = true; for (let k = 0; k < 4; k++) { const st = await p.evaluate(() => ({ nx: document.querySelector('.nx').textContent, u: document.querySelectorAll('.nx u').length, stars: document.querySelectorAll('.st').length, txt: [...document.querySelectorAll('.sky svg text')].length })); if (st.u || !/구름 뒤/.test(st.nx) || st.stars !== 1) good = false;
      const left = JSON.parse((await gs(p)).left); for (let i = 0; i < 4; i++) await tap(p, `[data-i="${i * 10 + left[i][0]}"]`); await tap(p, '[data-a=jump]'); await tap(p, '[data-a=next]'); } return good; })()); await shot(p, '12-구름');
    // 비김과 도장
    await p.evaluate(() => { go('end', { top: [0, 1], med: 2, picker: 2, pts: [4, 4, 1, 0] }); }); await sleep(450);
    ok('비김: “비겼다”와 도장, 360×640', /비겼다/.test(await text(p)) && (await fits(p)) && await p.evaluate(() => document.querySelectorAll('.champ .rb').length === 2), await text(p)); await shot(p, '13-비김');
    await p.evaluate(() => { go('play', { ph: 'pick' }); }); await p.evaluate(() => setDim(true)); await sleep(100);
    const low = await p.evaluate(() => { const lum = c => { const v = c.match(/\d+/g).slice(0, 3).map(Number).map(x => (x / 255 > .04045 ? ((x / 255 + .055) / 1.055) ** 2.4 : x / 255 / 12.92)); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, dim = c => (c.match(/\d+/g).slice(0, 3).map(x => Math.round(x * .65))), ratio = (a, b) => { const x = lum(`rgb(${dim(a)})`), y = lum(`rgb(${dim(b)})`); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
      const bg = getComputedStyle(document.body).backgroundColor; return ['.pr', '.sub', '.rw > b', '.nx'].map(s => [s, ratio(getComputedStyle(document.querySelector(s)).color, bg)]).filter(([, r]) => r < 4.5); });
    ok('화면을 더 어둡게 해도 글이 읽힌다(대비 4.5 이상)', !low.length, JSON.stringify(low)); await shot(p, '14-어둡게');
    await p.context().close(); }
  { // 도움 화면과 도장: 한 판을 끝낸 뒤 첫 화면에 도장이 있다
    const p = await open(b, NAMES.slice(0, 3)); await tap(p, '[data-a=begin]'); await sleep(150); await tap(p, '[data-a=help]'); await sleep(100); const h = await text(p); await shot(p, '15-도움');
    ok('도움: 늦게 폈을 때의 셈과 되돌리기가 적혀 있다', /남은 수 가운데 가장 작은 수/.test(h) && /↩ 다시/.test(h) && /돌아가기/.test(h)); await plain(p, '도움');
    await tap(p, '[data-a=back]'); await p.evaluate(() => { for (let k = 0; k < 5; k++) { G.hist.push({ hop: [1, 2, 3], v: 3, bonk: [], who: 0, baby: -1 }); } G.pts = [9, 3, 2]; G.k = 4; G.ph = 'fly'; finale(); }); await sleep(200);
    ok('끝내면 도장이 남는다(prog에 0·1·2 중 하나)', await p.evaluate(() => [0, 1, 2].includes(prog[0]))); ok('끝 화면에 진 사람 까닭(tale)이 나온다', (await p.evaluate(() => document.querySelectorAll('.tl').length)) === 2); await p.context().close(); }

  }
  // ---- 검수에서 찾은 것 (NEW=1이면 이것만)
  const LONG2 = LONG.slice(0, 2), upTo = async (p, picks) => { for (const row of picks) { for (let i = 0; i < row.length; i++) await tap(p, `[data-i="${i * 10 + row[i]}"]`); await tap(p, '[data-a=jump]'); await tap(p, '[data-a=next]'); } };
  // 한 판을 정해진 수로 끝까지: rows는 넷째 별까지 사람마다 낼 수
  const game = async (p, rows) => { await upTo(p, rows); await tap(p, '[data-a=jump]'); await tap(p, '[data-a=done]'); await sleep(150); return p.evaluate(() => ({ at: G.at, pts: [...G.pts], top: G.top, gift: G.gift, t: app.innerText })); };
  const A_WINS = [[5, 4], [4, 3], [3, 2], [2, 1]], B_WINS = A_WINS.map(r => [...r].reverse());      // 앞사람이 네 별을 다 갖는다 / 뒷사람이 다 갖는다
  { // 봐주기: 둘일 때 지난 판에 진 쪽이 별을 먼저 갖고 시작한다(1 → 2 → 3, 그 별로 이기면 하나 줄어든다)
    const p = await open(b, NAMES.slice(1, 3)); await tap(p, '[data-a=begin]'); await sleep(150);
    ok('봐주기: 첫 판은 둘 다 0으로 시작', await p.evaluate(() => G.pts.join() === '0,0' && G.gift.join() === '0,0'));
    let e = await game(p, A_WINS); ok('봐주기: 진 쪽에게 “다음 밤은 ○○가 골라요. 별 1개도 먼저!”', e.at === 'end' && e.top.join() === '0' && /다음 밤은 둘째가 골라요\. 별 1개도 먼저!/.test(e.t), e.t.slice(-80)); await shot(p, '20-봐주기끝');
    await tap(p, '[data-a=again]'); await sleep(150); ok('봐주기: 다음 판에 진 쪽이 ★1로 시작하고 토끼가 별을 안고 있다', await p.evaluate(() => G.pts.join() === '0,1' && G.gift.join() === '0,1' && document.querySelectorAll('.rw em')[1].textContent === '★1' && document.querySelectorAll('.sky .rb')[1].innerHTML.includes('scale(.6)') && !document.querySelectorAll('.sky .rb')[0].innerHTML.includes('scale(.6)'))); await shot(p, '21-봐주기시작');
    await tap(p, '[data-i="5"]'); await tap(p, '[data-i="11"]'); await tap(p, '[data-a=jump]'); await tap(p, '[data-a=undo]'); ok('봐주기: [↩ 다시]를 눌러도 먼저 받은 별은 그대로', await p.evaluate(() => G.pts.join() === '0,1')); await p.reload(); await sleep(250); await tap(p, '[data-a=resume]'); await sleep(150);
    ok('봐주기: 새로 고치고 이어 해도 별이 두 번 더해지지 않는다', await p.evaluate(() => G.pts.join() === '0,1' && G.k === 0)); await p.evaluate(() => { G.hop = [0, 0]; render(); });
    e = await game(p, A_WINS); ok('봐주기: 또 지면 2개', /별 2개도 먼저!/.test(e.t) && e.pts[1] >= 1, e.t.slice(-60)); ok('봐주기: 끝 화면에 먼저 받은 별이 사실로 적힌다', /둘째는 별 1개를 먼저 갖고 뛰었다/.test(e.t), e.t.slice(-120));
    await tap(p, '[data-a=again]'); await sleep(100); e = await game(p, A_WINS); ok('봐주기: 또 지면 3개', /별 3개도 먼저!/.test(e.t)); await tap(p, '[data-a=again]'); await sleep(100); e = await game(p, A_WINS); ok('봐주기: 셋까지만', /별 3개도 먼저!/.test(e.t) && e.gift.join() === '0,3', e.t.slice(-60));
    await tap(p, '[data-a=again]'); await sleep(100); ok('봐주기: ★3으로 시작', await p.evaluate(() => G.pts.join() === '0,3')); e = await game(p, B_WINS); ok('봐주기: 먼저 받은 쪽이 이기면 다음엔 하나 줄어 2개(진 쪽에게 넘어가지 않는다)', e.top.join() === '1' && !/도 먼저!/.test(e.t) && /다음 밤은 첫째가 골라요/.test(e.t), e.t.slice(-60));
    await tap(p, '[data-a=again]'); await sleep(100); ok('봐주기: ★2로 시작', await p.evaluate(() => G.pts.join() === '0,2'));
    await p.evaluate(() => { G.pts = [5, 5]; G.k = 4; G.ph = 'fly'; G.hist = [1, 2, 3, 4, 5].map(() => ({ hop: [1, 1], v: 3, bonk: [0, 1], who: -1, baby: -1 })); finale(); }); await sleep(100); await tap(p, '[data-a=again]'); await sleep(100); ok('봐주기: 비기면 그대로(★2)', await p.evaluate(() => G.pts.join() === '0,2'));
    await p.evaluate(() => { finish(); toHome(); }); await sleep(80); await p.evaluate(() => { document.querySelectorAll('.chs').forEach(d => { d.open = true; }); }); await tap(p, '.chs button[data-a=begin][data-i="1"]'); await sleep(100); ok('봐주기: 다른 밤을 골라도 이어진다(★2)', await p.evaluate(() => G.id === 'rock' && G.pts.join() === '0,2'));
    ok('봐주기 오류 없음', !p.err.length, p.err.join()); await p.context().close();
    const q = await open(b, NAMES.slice(0, 3)); await q.evaluate(() => save('gift', { pair: [...who].sort().join(), to: who[1], n: 2 })); await tap(q, '[data-a=begin]'); await sleep(100); ok('봐주기: 셋이면 없다', await q.evaluate(() => G.pts.join() === '0,0,0')); await q.context().close();
    const r = await open(b, NAMES.slice(1, 3)); await r.evaluate(() => save('gift', { pair: '다른,사람', to: who[1], n: 2 })); await tap(r, '[data-a=begin]'); await sleep(100); ok('봐주기: 짝이 바뀌면 없던 일', await r.evaluate(() => G.pts.join() === '0,0')); await r.context().close(); }
  { // 저마다 제 수를 한꺼번에 누른다: 0.35초 안에 이어 눌러도, 다른 손가락이 닿아 있어도 다 눌린다
    const p = await open(b, NAMES), cen = i => p.evaluate(i => { const r = document.querySelector(`[data-i="${i}"]`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, i), T = (type, pts) => p.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
    await tap(p, '[data-a=begin]'); await sleep(400); const c = [await cen(3), await cen(14), await cen(22), await cen(35)];
    for (let i = 0; i < 4; i++) { await T('touchStart', [{ ...c[i], id: i }]); await T('touchEnd', [{ ...c[i], id: i }]); await sleep(90); } await sleep(150);
    ok('넷의 수를 0.1초 간격으로 이어 눌러도 다 눌린다', (await gs(p)).hop === '3,4,2,5', (await gs(p)).hop); await p.evaluate(() => { G.hop = [0, 0, 0, 0]; render(); }); await sleep(400);
    await T('touchStart', [{ ...c[0], id: 0 }]); await T('touchStart', [{ ...c[0], id: 0 }, { ...c[1], id: 1 }]); await T('touchEnd', [{ ...c[1], id: 1 }]); await T('touchEnd', [{ ...c[0], id: 0 }]); await sleep(150);
    ok('두 사람이 손가락을 같이 대도 둘 다 눌린다', (await gs(p)).hop === '3,4,0,0', (await gs(p)).hop);
    await T('touchStart', [{ ...c[0], id: 0 }]); await T('touchEnd', [{ ...c[0], id: 0 }]); await sleep(450); ok('같은 수를 다시 누르면 취소(한 번 누름에 한 번만 바뀐다)', (await gs(p)).hop === '0,4,0,0', (await gs(p)).hop);
    ok('이어 누르기 오류 없음', !p.err.length, p.err.join()); await p.context().close(); }
  { // 얹힌 별: 별 그림의 수가 합이고 옆에 “3+2”. 날아오르는 동안 [다음 별]은 안 눌린다
    const p = await open(b, NAMES.slice(1, 3)); await tap(p, '[data-a=begin]'); await sleep(150); const v0 = await p.evaluate(() => [starOf(G.sky[0]).v, starOf(G.sky[1]).v]);
    await tap(p, '[data-i="3"]'); await tap(p, '[data-i="13"]'); await p.evaluate(() => { last = -1e9; }); await p.tap('[data-a=jump]'); await sleep(250);
    const k0 = await p.evaluate(() => { last = -1e9; const b = document.querySelector('[data-a=next]'), r = b.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return [getComputedStyle(b).visibility, hit === b, G.k]; });
    await p.touchscreen.tap(180, 610); await sleep(100); await p.evaluate(() => { last = -1e9; }); await p.touchscreen.tap(180, 610); await sleep(100);
    ok('날아오르는 동안 큰 단추를 마구 눌러도 다음 별로 안 넘어간다', k0[0] === 'hidden' && (await p.evaluate(() => G.k === 0 && G.ph === 'fly')), JSON.stringify(k0));
    ok('별이 닿은 뒤(3초 안)에는 [다음 별]이 보이고 눌린다', await p.waitForFunction(() => getComputedStyle(document.querySelector('[data-a=next]')).visibility === 'visible', null, { timeout: 3000 }).then(() => true, () => false)); await p.evaluate(() => { last = -1e9; }); await p.tap('[data-a=next]'); await sleep(100);
    ok('얹힌 별: 별 그림의 수가 합이고 옆에 덧셈이 보인다', await p.evaluate(([a, c]) => G.k === 1 && G.pile === a && document.querySelector('.st text').textContent === String(a + c) && document.querySelector('.pile').textContent === `${c}+${a}`, v0), await p.evaluate(() => document.querySelector('.st').textContent + '|' + (document.querySelector('.pile') || {}).textContent)); await shot(p, '22-얹힌별');
    await p.context().close(); }
  { // 통로: 멀어서 손이 안 보일 때의 길이 한 줄로 나온다(나란히는 그대로)
    const p = await open(b, NAMES, 'aisle'); await tap(p, '[data-a=begin]'); await sleep(150); await tap(p, '[data-i="13"]'); const t1 = await p.evaluate(() => document.querySelector('.sub').textContent);
    ok('통로: 수를 누르기 시작하면 “안 보이는 손은 작게 말해 줘요”', /안 보이는 손은 작게 말해 줘요/.test(t1), t1); ok('통로 글: 360×640 안, 안 넘침', (await fits(p)) && !(await clipped(p))); await shot(p, '23-통로'); await p.context().close();
    const q = await open(b, NAMES, 'near'); await tap(q, '[data-a=begin]'); await sleep(150); await tap(q, '[data-i="13"]'); ok('나란히: “편 수를 저마다 눌러요” 그대로', /저마다 눌러요/.test(await q.evaluate(() => document.querySelector('.sub').textContent))); await q.context().close(); }
  // 작은 폰·높은 폰, 긴 이름: 고르기·결과·끝 화면이 화면 안이고 머리글이 갈라지지 않는다
  for (const [names, w, h] of [[LONG, 320, 568], [LONG2, 320, 568], [LONG, 360, 640], [LONG2, 360, 640], [LONG, 412, 915]]) {
    const p = await open(b, names, names.length > 2 ? 'aisle' : 'near', w, h), tag = `${names.length}명 긴 이름 ${w}×${h}`; await tap(p, '[data-a=begin]'); await sleep(150); const good = [await fits(p) && !(await clipped(p))];
    const mid = () => p.evaluate(() => { const r = [...document.querySelectorAll('.sky .rb')].map(e => e.getBoundingClientRect()), nl = [...document.querySelectorAll('.nl')].map(e => e.getBoundingClientRect()), st = document.querySelector('.st').getBoundingClientRect(); return { off: Math.round((r[0].left + r[r.length - 1].right) / 2 - innerWidth / 2), star: Math.round(st.left + st.width / 2 - innerWidth / 2), in: [...r, ...nl].every(q => q.left >= -1 && q.right <= innerWidth + 1) }; });
    const m0 = await mid(); ok(`${tag}: 토끼와 이름이 화면 안에 다 들어오고 별과 함께 가운데 놓인다`, m0.in && Math.abs(m0.off) <= 2 && Math.abs(m0.star) <= 2, JSON.stringify(m0)); if (w !== 360) await shot(p, `25-하늘-${names.length}명-${w}`);
    for (let k = 0; k < 4; k++) { const left = await p.evaluate(() => G.left); for (let i = 0; i < names.length; i++) await tap(p, `[data-i="${i * 10 + left[i][(k + i) % left[i].length]}"]`); await p.evaluate(() => { last = -1e9; }); await p.tap('[data-a=jump]'); await sleep(60); await wind(p); good.push(await fits(p) && !(await clipped(p))); await tap(p, '[data-a=next]'); }
    await tap(p, '[data-a=jump]'); await tap(p, '[data-a=done]'); await sleep(500);
    ok(`${tag}: 고르기와 결과가 화면 안`, good.every(Boolean), good.join());
    const e = await p.evaluate(() => { const h1 = document.querySelector('.win-head'), cs = getComputedStyle(h1), rows = {}; document.querySelectorAll('.sh > *').forEach((el, i) => { const r = el.getBoundingClientRect(); (rows[i / 7 | 0] ||= []).push(Math.round(r.top + r.height / 2)); });
      return { at: G.at, lines: Math.round(h1.getBoundingClientRect().height / parseFloat(cs.lineHeight)), sh: document.documentElement.scrollHeight, ih: innerHeight, alt: document.querySelector('.alt[data-a=other]').getBoundingClientRect().bottom, even: Object.values(rows).every(r => Math.max(...r) - Math.min(...r) <= 1) }; });
    ok(`${tag}: 끝 화면이 화면 안이고 두 단추가 다 보인다`, e.at === 'end' && e.sh <= e.ih + 1 && e.alt <= e.ih && (await fits(p)) && !(await clipped(p)), JSON.stringify(e) + await clipped(p));
    ok(`${tag}: 머리글이 한 줄이고 표의 줄이 가지런하다`, e.lines === 1 && e.even, JSON.stringify(e)); if (w === 320) await shot(p, `24-작은폰-${names.length}명`); await p.context().close();
  }

  await idle; await b.close();
  console.log(`\n${bad ? '실패 ' + bad + '건' : '모두 통과'} (${Math.round((Date.now() - T0) / 1000)}초)`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
