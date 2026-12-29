// 「차 안의 도둑」 자동 시험. 실행: PLAYWRIGHT=<playwright 경로> node car/test/mafia.cjs <그림 폴더>
// 기획 7절 1~9번과 17~25번. 2·3·4명 × 다섯 파일을 실제 누름으로 끝까지 가고, 확률과 셈은 page.evaluate로 많이 돌린다.
const { chromium } = require(process.env.PLAYWRIGHT);
const path = require('path'), fs = require('fs');
const OUT = path.resolve(process.argv[2] || '/tmp/mafia-shots'); fs.mkdirSync(OUT, { recursive: true });
const URL = 'file://' + path.resolve(__dirname, '../../mafia/index.html');
let fails = 0, passes = 0;
const ok = (c, m) => { if (c) passes++; else { fails++; console.log('실패:', m); } };
const near = (v, t, tol, m) => ok(Math.abs(v - t) <= tol, `${m}: ${v.toFixed(3)} (기대 ${t}±${tol})`);

async function open(browser, o = {}) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: false });
  if (o.noSpeech) await ctx.addInitScript(() => { delete window.speechSynthesis; });
  const page = await ctx.newPage(); page.errors = []; await page.emulateMedia({ reducedMotion: 'reduce' });
  page.on('pageerror', e => page.errors.push(e.message));
  await page.goto(URL); return page;
}
const at = p => p.evaluate(() => home ? 'home' : over != null ? 'help' : G.at);
const clk = async (p, a, i) => { await p.evaluate(() => { last = -1e9; }); await p.click(`[data-a="${a}"]${i == null ? '' : `[data-i="${i}"]`}:not([disabled])`); };
const raw = async (p, sel) => { await p.evaluate(() => { last = -1e9; }); await p.click(sel); };
const pickRand = async (p, a) => { const n = await p.locator(`[data-a="${a}"]:not([disabled])`).count(); await p.evaluate(() => { last = -1e9; }); await p.locator(`[data-a="${a}"]:not([disabled])`).nth(Math.floor(Math.random() * n)).click(); };
async function hold(p) {
  const b = await p.locator('#peek').boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down();
  const inner = await p.evaluate(() => document.getElementById('peek').innerHTML); await p.mouse.up();
  const shut = await p.evaluate(() => document.getElementById('peek').innerHTML === SHUT); return { inner, shut };
}

// 한 화면에서 늘 지킬 것: 자리표시, 비밀, 도움·다시 읽기, 화면 크기
async function inspect(p, st, tag) {
  // 운전자가 귀로만 따라올 수 있나: 고를 것, 물을 것, 밝혀진 것이 말에 들어 있고 그림 글자는 없다
  const deaf = await p.evaluate(() => { const r = rounds()[G.l], need = { ask: () => G.step === 0 ? [TWO[G.qs[G.q]][0]] : [], lieq: () => G.lq.map(q => LIES[q]), tell: () => G.k === 0 ? [LIES[G.q]] : [], gang: () => r.free ? [] : G.gq.map(q => GANG[q][1]), gask: () => G.step === 0 ? [G.cur] : [], dad: () => G.dsel == null ? G.dd.map(d => DAD[d]) : [], fool4: () => G.f4.map(q => PLACES[q][1]), last: () => G.show ? [PLACES[G.p][1]] : [], res: () => G.kind === 'miss' ? [PLACES[G.p][1], G.S[G.t]] : [], rs: () => r.mode === 'fool' ? [PLACES[G.p][1]] : [] }[G.at];
    return [...(G.talk ? [] : ['말이 없음']), ...(need ? need().filter(x => !G.talk.includes(x)) : []), ...(/\p{Extended_Pictographic}/u.test(G.talk) ? ['그림 글자'] : [])]; });
  ok(!deaf.length, `${tag}: 운전자에게 안 들림 ${await at(p)} ${deaf}`);
  const dim = await p.evaluate(() => [...document.querySelectorAll('button.go:not([disabled])')].filter(b => { const c = getComputedStyle(b); return c.color !== 'rgb(43, 33, 24)' || c.backgroundColor !== 'rgb(255, 215, 102)'; }).map(b => b.innerText)); ok(!dim.length, `${tag}: 주 단추 글자가 묻힘 ${dim}`);
  const s = await p.evaluate(() => {
    const a = G.at, txt = document.body.innerText, bub = document.querySelector('.bubble')?.innerText || '';
    const par = G.S && G.S.length > G.who.length && a === 'ask' && G.step === 1 ? TWO[G.qs[G.q]][1 + G.pans[G.q]] : null;
    const place = G.p != null && ['peek', 'ask', 'judge', 'reveal', 'fool', 'foolg'].includes(a) ? PLACES[G.p][1] : null;
    const bt = [...document.querySelectorAll('button.go')].map(b => b.getBoundingClientRect().bottom);
    return { a, braces: /[{}]/.test(txt), help: !!document.querySelector('[data-a=help]'), read: !!document.querySelector('[data-a=read]'), talk: !!G.talk, leakP: par && bub.includes(par), leakPlace: place && txt.includes(place), sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, goBottom: bt.length ? Math.max(...bt) : 0, scrollY };
  });
  ok(!s.braces, `${tag} ${s.a}: 빈자리 글자`); ok(s.help, `${tag} ${s.a}: 도움 없음`); ok(!s.talk || s.read, `${tag} ${s.a}: 다시 읽기 없음`);
  ok(!s.leakP, `${tag} ${s.a}: 앵무새 답이 미리 보임`); ok(!s.leakPlace, `${tag} ${s.a}: 장소가 DOM에 있음`);
  ok(s.sw <= 360, `${tag} ${s.a}: 가로 넘침 ${s.sw}`);
  if (s.goBottom > 640) st.tall.add(`${tag} ${s.a}(주 단추 ${Math.round(s.goBottom)})`);
  else if (s.sh > 641 && !['res', 'rs', 'end', 'open', 'dadg', 'judge'].includes(s.a)) st.tall.add(`${tag} ${s.a}(길이 ${s.sh})`);
  const k = `${s.a}`; if (!st.shot.has(k) || (tag.startsWith('2p') && ['ask', 'judge', 'gang'].includes(s.a) && !st.shot.has(k + '2'))) {
    st.shot.add(st.shot.has(k) ? k + '2' : k); await p.screenshot({ path: path.join(OUT, `${tag.slice(0, 2)}-${s.a}.png`) });
  }
  return s.a;
}

// 한 파일을 끝까지(누름만으로). opts.fled: 도둑을 맞혀도 장소를 맞혀 달아나게
async function playFile(p, ch, n, st, opts = {}) {
  const tag = `${n}p ${ch + 1}파일`, seq = [], N = n;
  await p.click('.chs summary'); await clk(p, 'begin', ch);
  let guard = 0, prev = '', ruleRun = 0, reloaded = 0, wasted = 0;
  while (guard++ < 500) {
    const a = await inspect(p, st, tag); seq.push(a);
    if (a === 'rule') { ruleRun++; ok(ruleRun === 1, `${tag}: 새 규칙이 연달아 나옴`); } else ruleRun = 0;
    if (opts.reload && reloaded < 40 && Math.random() < .12 && !['intro'].includes(a)) {    // 새로 고친 뒤 이어서 하기가 같은 자리로
      reloaded++; const before = await p.evaluate(() => JSON.stringify([G.at, G.i, G.q, G.k, G.r])); await p.reload(); await clk(p, 'resume');
      const after = await p.evaluate(() => JSON.stringify([G.at, G.i, G.q, G.k, G.r])); ok(before === after, `${tag}: 새로 고침 뒤 자리가 다름 ${before} → ${after}`);
      const closed = await p.evaluate(() => { const b = document.getElementById('peek'); return !b || b.innerHTML === SHUT; }); ok(closed, `${tag}: 새로 고친 뒤 꾹 누르기가 열려 있음`);
    }
    switch (a) {
      case 'intro': await clk(p, 'go'); break;
      case 'rule': await clk(p, 'ok'); break;
      case 'brief': await clk(p, 'deal'); break;
      case 'peek': { const h = await hold(p); ok(h.shut, `${tag}: 손을 떼도 안 가려짐`); ok(h.inner.length > 20, `${tag}: 쪽지가 안 보임`); await clk(p, 'next'); break; }
      case 'ask': { const g = await p.evaluate(() => ({ step: G.step, par: G.S.length > G.who.length }));
        if (g.step === 0) await clk(p, 'count'); else if (g.step === 1) await clk(p, 'parrot');
        else { const done = await p.evaluate(() => G.odd[G.q] != null); if (!done) await pickRand(p, 'odd'); else await clk(p, 'nextq'); } break; }
      case 'judge': { const t = await p.evaluate(() => G.t); if (opts.catch === false) await pickRand(p, 'name'); else await clk(p, 'name', t); break; }
      case 'reveal': await clk(p, 'rev'); break;
      case 'last': { const sh = await p.evaluate(() => G.show); if (!sh) await clk(p, 'show'); else await clk(p, 'lres', opts.fled ? 1 : 0); break; }
      case 'res': case 'rs': await clk(p, 'nround'); break;
      case 'lieq': await clk(p, 'lq', Math.floor(Math.random() * 2)); break;
      case 'tell': await clk(p, 'told'); break;
      case 'mark': { for (let i = 0; i < N; i++) await clk(p, 'mk', i * 2 + Math.floor(Math.random() * 2)); await clk(p, 'reveal2'); break; }
      case 'open': await clk(p, 'onext'); break;
      case 'dad': { const s = await p.evaluate(() => G.dsel); if (s == null) await clk(p, 'dd', 0); else await clk(p, 'dend'); break; }
      case 'dadg': { if (Math.random() < .6) await clk(p, 'dg', Math.floor(Math.random() * N)); await clk(p, 'dgo'); break; }
      case 'gang': await (Math.random() < .5 ? clk(p, 'gq', 0) : clk(p, 'gq', 1)); break;
      case 'gask': { const s = await p.evaluate(() => G.step);
        if (s === 0) await clk(p, 'gcount'); else if (s === 1) await clk(p, 'gs', Math.floor(Math.random() * (N > 2 ? 3 : 2)) * (N > 2 ? 1 : 2));
        else if (s === 2) { if (Math.random() < .6 && await p.locator('[data-a=gex]').count()) await clk(p, 'gex'); else await clk(p, 'gskip'); }
        else await clk(p, 'gok', Math.floor(Math.random() * 2)); break; }
      case 'fool': { const m = await p.evaluate(() => G.n); if (Math.random() < .2) await clk(p, 'fgo'); else await clk(p, 'fans', Math.floor(Math.random() * 2)); break; }
      case 'foolg': await clk(p, 'fres', Math.random() < .5 ? 1 : 0); break;
      case 'fool4': await clk(p, 'f4', await p.evaluate(() => G.f4[Math.floor(Math.random() * 4)])); break;
      case 'end': await clk(p, 'toparty'); break;
      case 'party': await clk(p, 'pnext'); break;
      case 'award': await clk(p, 'prize', 0); break;
      case 'prized': await clk(p, 'stop'); await p.waitForFunction(() => home); return seq;
      default: throw Error('모르는 화면 ' + a);
    }
    if (p.errors.length) { ok(false, `${tag}: 페이지 오류 ${p.errors[0]}`); p.errors = []; return seq; }
  }
  ok(false, `${tag}: 끝나지 않음 (${seq.slice(-6)})`); return seq;
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
  const st = { tall: new Set(), shot: new Set() };

  // 1. 빈 저장에서 첫 비밀 화면까지 누름 4번 이하
  { const p = await open(browser); let c = 0; await p.click('[data-a=begin]'); c++; await clk(p, 'go'); c++;
    while ((await at(p)) !== 'peek') { const a = await at(p); await clk(p, a === 'rule' ? 'ok' : 'deal'); c++; if (c > 8) break; }
    ok(c <= 4, `1: 첫 비밀 화면까지 누름 ${c}번`); await p.context().close(); }

  // 2·3·4명 × 다섯 파일. 3명은 읽어 주기 없는 폰으로, 2명은 새로 고침을 섞어서
  for (const n of process.env.QUICK ? [] : [2, 3, 4]) {
    const p = await open(browser, { noSpeech: n === 3 });
    if (n === 2) await p.click('[data-a=drop][data-i="2"]'); if (n === 4) await p.click('[data-a=add]');
    for (let ch = 0; ch < 5; ch++) {
      const seq = await playFile(p, ch, n, st, { reload: n === 2, fled: ch === 0 });
      if (ch === 4) { const i = seq.indexOf('end'); ok(i >= 0 && seq[i + 1] === 'party' && seq.slice(i + 1, i + 10).every(x => x === 'party') && seq[i + 10] === 'award', `25(${n}p): 결과 → 잔치 아홉 줄 → 상 순서가 아님: ${seq.slice(i, i + 12)}`); }
      console.log(`${n}명 파일${ch + 1}: ${seq.length}화면`);
    }
    await p.context().close();
  }

  const p = await open(browser);
  // 5. 60초를 두어도 저절로 바뀌지 않는다
  await p.click('[data-a=begin]'); await clk(p, 'go'); await clk(p, 'ok'); await clk(p, 'deal'); await hold(p); await clk(p, 'next');
  { const h1 = await p.evaluate(() => app.innerHTML); await p.waitForTimeout(process.env.QUICK ? 1000 : 60000); ok(h1 === await p.evaluate(() => app.innerHTML), '5: 60초 뒤 화면이 바뀜'); }

  // 6·7. 도움: 새로 하기는 별을 바꾸지 않고, 공개 화면에는 없다 / 이름을 빼고 더하고 잇기
  await p.reload(); await clk(p, 'resume');
  const toAsk = async () => { for (let k = 0; k < 12 && (await at(p)) !== 'ask'; k++) { const a = await at(p); if (a === 'peek') { await hold(p); await clk(p, 'next'); } else if (a === 'brief') await clk(p, 'deal'); else break; } };
  await toAsk(); ok((await at(p)) === 'ask', '6: ask까지 못 감 ' + await at(p));
  await p.evaluate(() => { G.star = { 탐정: 1 }; save('game', G); });
  { const before = await p.evaluate(() => JSON.stringify([G.star, G.win, G.tot, G.lean, G.l]));
    await clk(p, 'help'); ok(await p.locator('[data-a=redo]').count() === 1, '6: ask 도움에 새로 하기 없음');
    await clk(p, 'redo'); const after = await p.evaluate(() => JSON.stringify([G.star, G.win, G.tot, G.lean, G.l]));
    ok(before === after, `6: 새로 하기가 별·셈을 바꿈 ${before} ${after}`); ok((await at(p)) === 'brief', '6: 새로 하기 뒤 사건부터');
    await toAsk(); await clk(p, 'help'); await clk(p, 'who'); await clk(p, 'again', 0); const h = await hold(p); ok(h.inner.length > 20 && h.shut, '6: 다시 보기 꾹 누르기');
    await clk(p, 'back');
    // 이름 빼고 이어서 하기: 그 판부터 새 인원
    await clk(p, 'help'); await clk(p, 'home'); await p.waitForFunction(() => home);
    await raw(p, '[data-a=drop][data-i="2"]'); await clk(p, 'resume');
    const s7 = await p.evaluate(() => ({ at: G.at, n: G.who.length, S: G.S.length })); ok(s7.at === 'brief' && s7.n === 2 && s7.S === 3, `7: 이름을 빼고 이으면 새 인원으로 ${JSON.stringify(s7)}`);
    await clk(p, 'help'); await clk(p, 'home'); await p.waitForFunction(() => home);
    await raw(p, '[data-a=drop][data-i="1"]'); await raw(p, '[data-a=resume]');
    const note = await p.evaluate(() => document.querySelector('.note')?.innerText || ''); ok(/둘은 있어야/.test(note) && await p.evaluate(() => home), `7: 한 명이면 시작하지 않고 까닭을 말함 (${note})`);
    await raw(p, '[data-a=add]'); await raw(p, '[data-a=resume]'); ok((await at(p)) === 'brief', '7: 다시 더하면 이어짐 ' + await at(p));
    await p.evaluate(() => { G.pick = G.t; go('reveal', {}, ''); });
    await clk(p, 'help'); ok(await p.locator('[data-a=redo]').count() === 0, '6: reveal 도움에 새로 하기가 있음');
  }

  // 8~9, 17~25: 많이 돌리는 셈
  const calc = await p.evaluate(() => {
    const R = {}, rep = (n, f) => { let c = 0; for (let i = 0; i < n; i++) if (f()) c++; return c / n; };
    // 17
    R.first = rep(2000, () => pickThief(3, null, 2) < 2); R.after = rep(30000, () => pickThief(3, 0, 2) === 2);
    let sum = 0; for (let i = 0; i < 20000; i++) { let t = pickThief(3, null, 2); for (let k = 2; k <= 6; k++) { t = pickThief(3, t, 2); if (t === 2) sum++; } } R.six = sum / 20000 / 5;
    // 18
    R.q = []; for (let p = 0; p < PLACES.length; p++) for (let i = 0; i < 60; i++) { const qs = pickQs(p); if (new Set(qs).size !== 3 || qs.length !== 3 || qs.some(k => ans(p, k) == null || ratio(p, k) > .82) || qs.filter(k => ratio(p, k) < .62).length < 2) R.q.push(PLACES[p][1]); }
    // 22 잠결
    R.odd = []; for (const [a, b] of PAIRS) for (let i = 0; i < 60; i++) { const pa = pidx(a), pb = pidx(b), qs = pickQs(pa, pb); if (ans(pa, qs[0]) !== ans(pb, qs[0]) || !qs.slice(1).some(k => ans(pa, k) !== ans(pb, k)) || new Set(qs).size !== 3 || qs.some(k => ans(pa, k) == null || ans(pb, k) == null)) R.odd.push(a + b); }
    // 파일 시작 도우미
    const setup = (n, ch) => { home = false; who = ['엄마', '첫째', '둘째', '셋째'].slice(0, n); seen = Object.keys(RULE); begin(ch); G.l = 0; };
    // 17(실화면) 19 20 22
    R.par = []; R.cards = []; R.firstHuman = true;
    for (const [ch, mode] of [[0, 'thief'], [3, 'odd']]) for (const n of [2, 3, 4]) { setup(n, ch);
      for (let i = 0; i < 300; i++) {
        G.lean = i % 3 === 0 ? 2 : 0; hunt(rounds()[G.l]); if (i === 0 && n === 2 && ch === 0 && G.t >= 2) R.firstHuman = false;
        const par = G.who.length;
        if (n === 2) for (let q = 0; q < 3; q++) { const k = G.qs[q], want = mode === 'odd' || G.t !== par ? ans(G.pl[par] ?? G.p, k) : (ans(G.dec, k) ?? G.pans[q]); if (G.pans[q] !== want || (G.t === par && mode === 'thief' && G.dec === G.p)) R.par.push(mode + n); }
        const len = new Set(G.S.map((_, j) => j).filter(j => j < G.who.length).map(j => (secret(j).match(/<span/g) || []).length));
        if (len.size !== 1) R.cards.push('줄 수 ' + mode + n);
        if (G.hint) for (let j = 0; j < G.who.length; j++) if (!secret(j).includes(TWO[G.qs[0]][0].slice(0, 4))) R.cards.push('귀띔 없음');
        if (mode === 'odd') for (let j = 0; j < G.who.length; j++) if (/도둑/.test(secret(j))) R.cards.push('쪽지에 도둑');
        G.prev = G.t;
      } }
    // 앵무새가 정답지도, 다르면 곧 도둑도 되지 않는다
    { const par = (ch, o) => rep(3000, () => { setup(2, ch); Object.assign(G, o); hunt(rounds()[0]); return G.t === 2; });
      R.parDebut = par(0, {}); R.parOdd = par(3, {}); R.parAgain = par(0, { again: true }); R.parExtra = par(0, { extra: true });
      let off = 0, c = 0; for (let i = 0; i < 4000; i++) { setup(2, 0); G.again = true; hunt(rounds()[0]); if (G.t === 2) { c++; off += G.qs.filter((k, q) => G.pans[q] !== ans(G.p, k)).length; } } R.parOff = off / c; }
    // 다시 하기: 둘째 사건은 새 사건, 귀띔 없음. 질문이 잇달아 겹치지 않음. 짝이 곳마다 셋 이상
    setup(3, 0); G.again = true; R.again = rounds().every(r => !r.hint && r.escape) && !rounds()[1].case; G.again = false; R.fresh = rounds()[0].hint === 1 && !!rounds()[1].case;
    R.qrep = rep(3000, () => { setup(3, 0); hunt(rounds()[0]); const a = [...G.qs]; G.l = 1; hunt(rounds()[1]); return G.qs.some(k => a.includes(k)); });
    { const deg = {}; PAIRS.flat().forEach(x => { deg[x] = (deg[x] || 0) + 1; }); R.deg = Object.keys(deg).filter(x => deg[x] < 3 || pidx(x) < 0); R.dup = new Set(PAIRS.map(x => [...x].sort().join())).size === PAIRS.length;
      R.thin = PAIRS.filter(([a, b]) => { const ks = keysOf(pidx(a)).filter(k => ans(pidx(b), k) != null), sm = ks.filter(k => ans(pidx(a), k) === ans(pidx(b), k)).length; return sm < 2 || ks.length - sm < 2; }).map(x => x.join('-')); }
    R.four = PLACES.every((x, q) => similar(q).every(z => STAGE.includes(PLACES[z][1]) === STAGE.includes(x[1])));
    // 21 별
    R.star = []; for (const n of [2, 3, 4]) for (const kind of ['clean', 'fled', 'miss']) { setup(n, 0); hunt(rounds()[0]); const S = G.S.slice(), t = G.t; G.pick = kind === 'miss' ? (t + 1) % S.length : t; G.star = {}; resolve(kind, ''); const s = G.star;
      const want = kind === 'clean' ? Object.fromEntries([[DET, 1], ...S.filter((_, i) => i !== t).map(x => [x, 1])]) : { [S[t]]: kind === 'fled' ? 1 : 2 };
      if (JSON.stringify(Object.entries(s).sort()) !== JSON.stringify(Object.entries(want).sort())) R.star.push(n + kind + JSON.stringify(s)); }
    setup(3, 0); G.star = { 탐정: 3 }; begin(1); R.starReset = JSON.stringify(G.star);
    // 파일 1·4 끝 글: 깨끗이 해결한 판의 수로
    R.end = []; for (const ch of [0, 3]) for (const [a, b, k] of [['clean', 'clean', 0], ['fled', 'clean', 1], ['clean', 'fled', 1], ['miss', 'fled', 2], ['fled', 'fled', 2], ['miss', 'miss', 2]]) {
      setup(3, ch); for (const kind of [a, b]) { hunt(rounds()[G.l]); G.pick = kind === 'miss' ? (G.t + 1) % 3 : G.t; resolve(kind, ''); G.l++; } done(); const f = FILES[ch];
      if (!G.talk.startsWith(f.end[k]) || G.k !== k || prog[ch] > k) R.end.push(`${ch}${a}${b}→${G.k}`); }
    // 23 한패
    R.gang = []; for (const n of [2, 3, 4]) { const mx = n === 2 ? 1 : 2, need = GANGSUM[n].need;
      setup(n, 2); START.gang(rounds()[0]); const sim = (pick) => { let k = 0; while (G.at === 'gang' && k < 9) { A.gq(0); A.gcount(); A.gs(pick); if (G.at === 'gask' && G.step === 2) A.gskip(); k++; } return k; };
      const k1 = sim(2); if (G.at !== 'rs' || G.stamps < need && G.gn < 6 && false) R.gang.push(n + '다 같아도 안 끝남'); if (G.gn !== Math.ceil(need / mx)) R.gang.push(`${n}명 같을 때 ${G.gn}번째에 끝남(기대 ${Math.ceil(need / mx)})`);
      setup(n, 2); START.gang(rounds()[0]); sim(0); const stop = G.gn, want = 6 - Math.floor(need / mx) + (need % mx ? 0 : 0); if (G.at !== 'rs' || G.stamps !== 0 || G.gn !== (need > 0 ? 6 - Math.ceil(need / mx) + 1 : 6)) R.gang.push(`${n}명 못 채우면 ${stop}번째에 끝나야 ${6 - Math.ceil(need / mx) + 1}`); }
    // 변명은 두 번까지
    setup(3, 2); START.gang(rounds()[0]); A.gq(0); A.gcount(); A.gs(0); A.gex(); A.gok(0); A.gq(0); A.gcount(); A.gs(0); A.gex(); A.gok(0); A.gq(0); A.gcount(); A.gs(0); R.exLeft = G.ex; R.exBtn = !!document.querySelector('[data-a=gex]');
    // 24 탐정만 모르는 곳
    R.fool = []; for (let r = 0; r < 40; r++) { setup(3, 4); START.fool(rounds()[0]); if (!STAGE.includes(PLACES[G.p][1])) R.fool.push('첫 판이 STAGE 밖'); const p = G.p;
      A.next(); for (let i = 0; i < 5; i++) { A.fans(i % 2); if (G.at === 'fool4') R.fool.push('여섯 번 전에 네 곳'); } A.fans(0); if (G.at !== 'fool4' || G.f4.length !== 4 || new Set(G.f4).size !== 4 || !G.f4.includes(p)) R.fool.push('여섯 번 뒤 네 곳');
      setup(3, 4); START.fool(rounds()[0]); A.next(); A.fgo(); A.fres(0); A.fgo(); A.fres(0); A.fgo(); A.fres(0); if (G.at !== 'fool4' || !G.f4.includes(G.p)) R.fool.push('세 번 틀린 뒤 네 곳'); }
    setup(3, 4); G.l = 1; START.fool(rounds()[1]); R.second = STAGE.includes(PLACES[G.p][1]);
    // 9 조사
    R.josa = [josa('엄마', '은', '는'), josa('둘째', '은', '는'), fill('{이름은}', { 이름: '첫째' }), fill('{이름은}', { 이름: '엄마' }), fill('{이름}만', { 이름: '엄마' })];
    return R; });
  near(calc.first, 1, 0, '17: 첫 사건 도둑은 사람'); near(calc.after, .4, .03, '17: 다음 판 앵무새 도둑 비율'); near(calc.six, .344, .03, '17: 여섯 판 평균');
  ok(calc.firstHuman, '17: 2명 첫 사건 도둑이 사람이 아님'); ok(calc.q.length === 0, `18: 질문 조건 어긋난 장소 ${calc.q}`); ok(calc.par.length === 0, `19: 앵무새 답 ${calc.par.slice(0, 4)}`);
  ok(calc.parDebut === 0, '17: 생애 첫 사건에 앵무새가 도둑'); for (const k of ['parOdd', 'parAgain', 'parExtra']) near(calc[k], 1 / 3, .04, `17: 첫 판 앵무새 도둑 ${k}`); near(calc.parOff, .9, .15, '19: 도둑 앵무새가 틀리는 수');
  ok(calc.again && calc.fresh, `다시 하기: 새 사건·귀띔 ${calc.again} ${calc.fresh}`); ok(calc.qrep < .12, `잇단 판에 같은 질문 ${calc.qrep}`); ok(!calc.deg.length && calc.dup && !calc.thin.length, `22: 짝 ${calc.deg} ${calc.dup} ${calc.thin}`); ok(calc.four, '24: 네 곳에 첫 판 장소가 섞임');
  ok(calc.cards.length === 0, `20/22: ${[...new Set(calc.cards)]}`); ok(calc.odd.length === 0, `22: 잠결 질문 ${calc.odd.slice(0, 3)}`); ok(calc.star.length === 0, `21: 별 ${calc.star}`); ok(calc.starReset === '{}', '21: 파일이 바뀌어도 별이 남음');
  ok(calc.end.length === 0, `파일 1·4 끝 글: ${calc.end}`); ok(calc.gang.length === 0, `23: ${calc.gang}`); ok(calc.exLeft === 0 && !calc.exBtn, `23: 변명 두 번 뒤에도 변명 단추 (${calc.exLeft}, ${calc.exBtn})`);
  ok(calc.fool.length === 0, `24: ${[...new Set(calc.fool)]}`); ok(!calc.second, '24: 둘째 판이 STAGE에서 나옴');
  ok(calc.josa.join() === '엄마는,둘째는,첫째는,엄마는,엄마만', `9: 조사 ${calc.josa}`);
  // 18 보충: 38곳 모두 쓸 질문이 넷 이상
  ok(await p.evaluate(() => PLACES.every((_, q) => keysOf(q).length >= 4)), '18: 쓸 질문이 넷 미만인 장소');


  // ---- 마지막 검수에서 찾은 결함
  { const q = await open(browser);
    const mk = (n, ch, l = 0) => q.evaluate(([n, ch, l]) => { home = false; over = null; who = ['엄마', '첫째', '둘째', '셋째'].slice(0, n); seen = Object.keys(RULE); begin(ch); G.l = l; START[rounds()[l].mode](rounds()[l]); }, [n, ch, l]);
    // 고른 단추의 글자가 바탕에 묻히지 않는다
    const lit = async m => ok(await q.evaluate(() => { const b = [...document.querySelectorAll('button.on')]; return b.length > 0 && b.every(x => getComputedStyle(x).backgroundColor === 'rgb(255, 215, 102)' && getComputedStyle(x).color === 'rgb(43, 33, 24)'); }), `고른 단추 글자가 묻힘: ${m}`);
    await mk(3, 0); await q.evaluate(() => { go('ask', { q: 0, step: 2, odd: [] }, ''); A.odd(0); }); await lit('다르게 말한 사람');
    await mk(3, 1, 3); await q.evaluate(() => A.dd(0)); await lit('이야깃거리'); await q.evaluate(() => { A.dend(); A.dg(1); }); await lit('맞힌 사람'); await mk(3, 1); await q.evaluate(() => { go('mark', { q: 0 }, ''); A.mk(2); }); await lit('판정');
    // 두 번 연달아 눌러도 다음 화면의 답이 저절로 눌리지 않는다
    const twice = async (a, sel, m) => { const r = await q.evaluate(([a, sel]) => { last = -1e9; document.querySelector(`[data-a=${a}]`).click(); const x = document.querySelector(sel), before = JSON.stringify(G); if (!x) return 'no'; x.click(); return before === JSON.stringify(G); }, [a, sel]); ok(r === true, `두 번 누름이 다음 답까지 누름: ${m} ${r}`); };
    await mk(3, 2); await q.evaluate(() => A.gq(0)); await twice('gcount', '[data-a=gs][data-i="0"]', '한패');
    await mk(3, 0); await q.evaluate(() => go('ask', { q: 0, step: 0, odd: [] }, '')); await twice('count', '[data-a=odd]', '심문'); await q.evaluate(() => go('ask', { q: 2, step: 2, odd: [0, 0, 0] }, '')); await twice('nextq', '[data-a=name]:not([disabled])', '판결');
    await mk(3, 1, 3); await q.evaluate(() => A.dd(0)); await twice('dend', '[data-a=dg]', '맞힌 사람'); await mk(3, 1); await q.evaluate(() => go('tell', { q: 0, k: 2 }, '')); await twice('told', '[data-a=mk]', '판정');
    const R = await q.evaluate(() => { const R = {}, at = (n, ch, l) => { home = false; who = ['엄마', '첫째', '둘째', '셋째'].slice(0, n); seen = Object.keys(RULE); begin(ch); G.l = l; };
      // 앵무새가 “아닙니다”라고 한 사람을 도둑이라고 이르지 않는다
      R.wit = 0; for (let i = 0; i < 300; i++) { at(2, 0, 1); G.lean = -2; hunt(rounds()[1]); if (G.wit == null || G.pacc === G.wit || G.pacc == null) R.wit++; }
      // 공개하던 중에 이름을 바꾸고 이으면 그 판을 다시 세지 않는다. 이름을 고쳐도 별은 따라간다
      at(3, 1, 0); START.lie(); G.q = 0; G.guess = [0, 0, 0]; A.reveal2(); G.star = { 엄마: 2 }; G.who = ['어머니', '첫째', '둘째']; redo(); R.open = G.l === 1 && G.tot === 1; R.star = G.star['어머니'] === 2 && !G.star['엄마'];
      G.star = { 첫째: 1, 둘째: 2 }; G.who = ['어머니', '둘째', '셋째']; redo(); R.keep = G.star['둘째'] === 2 && !G.star['셋째'];
      // 두 이야깃거리와 잇단 질문은 저장이 막혀도 서로 다르다
      const keep = Storage.prototype.getItem; Storage.prototype.getItem = () => { throw Error('막힘'); }; R.dad = 0; R.fq = 0;
      for (let i = 0; i < 200; i++) { at(3, 1, 3); START.dad(); if (G.dd[0] === G.dd[1]) R.dad++; at(3, 4, 0); START.fool(); A.next(); for (const f of [() => A.fq(), () => A.fans(0)]) { const o = G.fc; f(); if (G.fc === o) R.fq++; } } Storage.prototype.getItem = keep;
      // 도둑이 앵무새면 앵무새가 제 입으로 떠난다
      at(2, 0, 1); hunt(rounds()[1]); G.t = 2; G.pick = 0; A.rev(); R.bye = !/두말이, 달아나기/.test(G.talk) && /저였습니다/.test(G.talk);
      R.end = !/못 찾/.test(FILES[3].end.join()) && !/^하나는 맞/.test(FILES[4].end[1]) && !/끝까지 모르/.test(FILES[4].end[2]);
      return R; });
    ok(R.wit === 0, `목격담과 이르기가 어긋남 ${R.wit}`); ok(R.open, '공개 중에 이름을 바꾸면 판을 다시 셈'); ok(R.star && R.keep, `이름을 고치면 별이 사라짐 ${R.star} ${R.keep}`); ok(!R.dad && !R.fq, `저장이 막히면 같은 것이 나옴 ${R.dad} ${R.fq}`); ok(R.bye, '앵무새에게 떠나는 말을 시킴'); ok(R.end, '끝 글이 결과와 어긋남');
    // 옛 판의 저장: 모자란 것, 모르는 화면, 깨진 것. 이어서 하기가 없고 새로 시작된다
    for (const g of ['{"at":"ask","who":["엄마","첫째"],"ch":0,"l":0,"star":{}}', '{"at":"없는화면"}', '{"at":"judge"}', '7', '{깨짐']) { await q.evaluate(g => localStorage.setItem(KEY + 'game', g), g); await q.reload(); ok(await q.locator('[data-a=resume]').count() === 0, `옛 저장이 남음 ${g}`); await clk(q, 'begin'); ok((await at(q)) === 'intro', '옛 저장 뒤 시작 안 됨'); }
    await q.evaluate(() => { finish(); }); await q.reload(); ok(/^[1-5]번 파일 /.test(await q.locator('[data-a=begin]').first().innerText()), '첫 단추가 “1번 파일”이 아님');
    ok(!q.errors.length, `검수 중 오류 ${q.errors[0]}`); await q.context().close();
  }
  // 작은 폰, 누인 폰, 글자를 키운 폰(이름은 가장 넓은 여덟 글자)
  for (const [w, h, k, wide] of [[320, 568, 1, 0], [740, 360, 1, 0], [360, 640, 1.3, 1], [320, 568, 1.3, 1]]) {
    const q = await open(browser); await q.setViewportSize({ width: w, height: h });
    const r = await q.evaluate(([k, wide]) => {
      if (k > 1) { const c = document.querySelector('style'); c.textContent = c.textContent.replace(/(font-size:|font:)(\d+)px/g, (m, a, n) => a + n * k + 'px'); }
      const bad = [], see = t => { const go = [...document.querySelectorAll('button.go')].map(b => b.getBoundingClientRect().bottom + scrollY); if (document.documentElement.scrollWidth > innerWidth) bad.push(t + ' 가로 ' + document.documentElement.scrollWidth); if (!wide && go.length && Math.max(...go) > innerHeight) bad.push(t + ' 주 단추 ' + Math.round(Math.max(...go))); };
      who = wide ? ['WWWWWWWW', '여덟글자이름이다', '가나다라마바사아', '<b>&"\'>'] : ['엄마', '첫째', '둘째', '셋째']; seen = Object.keys(RULE); render(); if (wide) see('집'); home = false;
      const at = (ch, l) => { begin(ch); G.l = l; START[rounds()[l].mode](rounds()[l]); }, stars = n => { G.star = Object.fromEntries([DET, ...G.who].map(x => [x, n])); };
      begin(0); see('시작'); for (const x of Object.keys(RULE)) { go('rule', { rule: x }, ruleSay(x)); see('규칙 ' + x); }
      at(0, 1); see('사건'); A.deal(); see('쪽지'); document.getElementById('peek').dispatchEvent(new PointerEvent('pointerdown')); see('쪽지 열림'); go('ask', { q: 0, step: 0, odd: [] }, askSay(0)); see('심문 0'); A.count(); see('심문 1'); A.odd(0); see('심문 2'); over = 'help'; render(); see('도움'); A.nextq(); A.odd(0); A.nextq(); A.odd(0); A.nextq(); see('판결'); A.name(0); see('공개'); G.pick = (G.t + 1) % 4; stars(2); A.rev(); see('결과'); go('last', { show: 1 }, fill(T('answer'), { 장소: '아이스크림 가게' })); see('마지막');
      at(1, 0); see('질문'); A.lq(0); go('tell', { k: 0 }, LIES[G.q]); see('대답'); A.told(); go('mark', { guess: [0, 0, 0, 0] }, T('mark')); see('판정'); stars(1); A.reveal2(); see('참말 공개'); at(1, 3); see('탐정 차례'); A.dd(0); A.dend(); see('맞히기'); A.dgo(); see('탐정 결과');
      at(2, 1); see('한패'); A.gq(0); A.gcount(); see('한패 답'); at(4, 0); A.next(); see('물음'); A.fgo(); see('장소 댐'); four({}, ''); see('네 곳'); G.ch = 0; go('end', { k: 1 }, FILES[0].end[1] + ' ' + FILES[0].clue); see('끝'); go('party', { pi: 8 }, PARTY[8]); see('잔치'); go('award', {}, T('award')); see('상'); A.prize(0); see('상 뒤'); return bad; }, [k, wide]);
    ok(!r.length, `화면 ${w}×${h} 글자 ${k}: ${r.join(' | ')}`); await q.context().close();
  }

  ok(!st.tall.size, '8: 360×640에서 넘치는 화면 ' + [...st.tall].slice(0, 12).join(' | '));
  if (st.tall.size) console.log('긴 화면:', [...st.tall].join(' | '));
  await browser.close(); console.log(`통과 ${passes}, 실패 ${fails}, 그림 ${OUT}`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('시험 중단:', e.message); process.exit(2); });
