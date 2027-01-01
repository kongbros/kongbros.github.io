// 「줄을 서시오」와 「차 안의 도둑」을 조용한 자리(air·room)에서 하게 고친 것을 시험한다. 기획 design2.md 7절.
// 1) 차(car)에서는 화면과 읽는 글이 한 글자도 안 바뀌었나: 씨앗을 고정해 끝까지 한 기록(car-golden.json)과 견준다.
// 2) 비행기(air)에서 3·4명으로 모든 장·파일을 끝까지 하는 동안 ‘운전’ 글과 소리가 없고, 역할 고르기·건네기 한 줄·손가락·몸짓이 나오나.
// 실행: PLAYWRIGHT=<경로> node car/test/air.cjs [그림 폴더]   GOLDEN=write 이면 1)의 기록을 새로 쓴다(차 쪽을 일부러 바꿨을 때만)   QUICK=1 이면 핵심만
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '../..'), GOLD = path.join(__dirname, 'car-golden.json'), SHOTS = path.resolve(process.argv[2] || '/tmp/air-shots');
fs.mkdirSync(SHOTS, { recursive: true });
let fails = 0, passes = 0; const ok = (c, m) => { if (c) passes++; else { fails++; console.log('실패:', m); } };
const GAMES = { line: path.join(ROOT, 'line/index.html'), mafia: path.join(ROOT, 'mafia/index.html') };
const NAMES = ['엄마', '첫째', '둘째', '셋째'];

// ---- 페이지 안에서 도는 것: 고정 씨앗, 읽어 주기 가로채기, 끝까지 하는 기계
const SETUP = () => {
  let s = 20260101; const next = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0); };
  crypto.getRandomValues = a => { a[0] = next(); return a; }; Math.random = () => next() / 4294967296;
  window.__sp = []; if (window.__strictSpeech) window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };   // 가짜 목소리도 받아 주는 말 틀(air 시험에서 읽어 주는 글을 정확히 세려고)
  Object.defineProperty(window, 'speechSynthesis', { value: { speak(u) { window.__sp.push(u.text); }, cancel() {}, getVoices: () => [{ lang: 'ko-KR', name: 'Yuna' }], addEventListener() {} } });
};
// kind: 'line' | 'mafia'. 한 판을 끝까지 누르고 화면마다 [화면, 해시]를 모은다. dump면 글 전체도 모은다
const DRIVE = `(kind, dump) => {
  const R = n => Math.floor(Math.random() * n), out = [], texts = [], seenAt = new Set(), bad = [], ev = { hand: 0, fingers: 0, read: 0, sound: 0, rules: 0, note: 0 }, talks = [];
  const fnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16).padStart(8, '0'); };
  let spoken = 0;
  const rec = tag => {
    const sp = window.__sp.slice(spoken).join('/'); spoken = window.__sp.length;
    const html = app.innerHTML + '\\u0001' + (G && G.talk || '') + '\\u0001' + sp; out.push(tag + ':' + fnv(html)); if (dump) texts.push(tag + '\\n' + html); talks.push(tag + ' ' + (G && G.talk || ''));
    const q = x => !!document.querySelector(x); ev.hand += q('.hand'); ev.fingers += q('.fingers'); ev.read += q('[data-a=read],.readme'); ev.sound += q('[data-a=sound]'); ev.rules += q('[data-a=rules]'); ev.note += q('.note');
    const txt = app.innerText + ' ' + (G && G.talk || ''); if (/운전/.test(txt)) bad.push('운전 글 ' + tag); if (window.__sp.length && window.__air === 1) bad.push('소리 ' + tag);
    return html;
  };
  const extra = () => { for (const o of ['help', 'who', 0]) { over = o; try { render(); rec('over' + o); } catch (e) { bad.push('도움 화면 오류 ' + o + ' ' + e.message); } } over = null; render(); };
  const seenSet = new Set();
  const stepLine = () => {
    const L = chap().lines[G.l]; let p;
    switch (G.at) {
      case 'intro': return A.start();
      case 'scale': return A.deal();
      case 'rule': return A.ok();
      case 'pick': return L.mode === 'torn' ? A.look() : A.topic(G.two[R(2)]);
      case 'peek': { const sc = secret(G.i); rec('secret' + G.i + ':' + sc); if (/운전/.test(sc)) bad.push('비밀 글에 운전'); } return A.next();
      case 'line':
        if (G.q.length) {
          if (G.q.length > 1 && G.cards[G.q[0]].o >= 0 && G.q.slice(1).some(i => G.cards[i].o >= 0) && R(7) === 0) return A.later();
          const c = G.cards[G.q[0]], right = G.row.filter(i => G.cards[i].n < c.n).length; return A.gap(R(10) < 8 ? right : R(G.row.length + 1));
        }
        if (G.lift == null && G.row.length > 1 && R(3) === 0) return A.lift(R(G.row.length));
        if (G.lift != null) return A.gap(G.lift === 0 ? 2 : 0);
        return A.flip(L.bet && R(2) ? 1 : 0);
      case 'show': return G.r < G.row.length ? A.turn() : A.after();
      case 'mine': if (G.h < mineTotal()) return A.said(); { const g = R(2) ? G.num : Math.max(1, Math.min(100, G.num + R(50) - 25)); for (const d of String(g)) A.dig(+d); return A.guess(); }
      case 'torn': if (G.h === 0) return A.said(); if (G.h <= G.l && G.h < 3) return A.said(); return A.pickT(R(2) ? G.real : (G.real + 1) % 3);
      case 'satto': { const g = 1 + R(100); for (const d of String(g)) A.dig(+d); return A.guess(); }
      case 'res': return A.after();
      case 'quiz': return A.qz(R(3));
      case 'quiz2': return A.fin();
      case 'end': return A.prize();
      case 'award': if (G.aw == null) return A.award(R(3) - 1); return G.ch < 5 ? A.nextch() : 'done';
      case 'lead': A.leadPick(R(G.all.length)); return A.leadGo();
      case 'fold': return A.fold();
    }
    throw Error('모르는 화면 ' + G.at);
  };
  const stepMafia = () => {
    const N = G.who.length;
    switch (G.at) {
      case 'intro': return A.go();
      case 'rule': return A.ok();
      case 'brief': return G.first ? A.practice() : A.deal();
      case 'practice': return A.practiced();
      case 'peek': { const sc = secret(G.i); rec('secret' + G.i + ':' + sc); if (/운전/.test(sc)) bad.push('비밀 글에 운전'); } return A.next();
      case 'ask': if (G.step === 0) return A.count(); if (G.step === 1) return A.parrot(); if (G.odd[G.q] == null) return A.odd([-1, ...(N === 4 ? [-2] : []), ...G.S.map((_, i) => i)][R(N === 4 ? G.S.length + 2 : G.S.length + 1)]); return A.nextq();
      case 'judge': { const ok = G.S.map((_, i) => i).filter(i => i !== G.wit); return A.name(R(3) ? G.t : ok[R(ok.length)]); }
      case 'reveal': return A.rev();
      case 'last': return G.show ? A.lres(R(2)) : A.show();
      case 'res': case 'rs': return A.nround();
      case 'lieq': return A.lq(R(2));
      case 'tell': return A.told();
      case 'mark': for (let i = 0; i < N; i++) A.mk(i * 2 + R(2)); return A.reveal2();
      case 'open': return A.onext();
      case 'dad': return G.dsel == null ? A.dd(0) : A.dend();
      case 'dadg': if (R(5) < 3) A.dg(R(N)); return A.dgo();
      case 'gang': return A.gq(R(2));
      case 'gask': if (G.step === 0) return A.gcount(); if (G.step === 1) return A.gs(N > 2 ? R(3) : [0, 2][R(2)]); if (G.step === 2) return G.ex && R(5) < 3 ? A.gex() : A.gskip(); return A.gok(R(2));
      case 'fool': return R(5) === 0 ? A.fgo() : A.fans(R(2));
      case 'foolg': return A.fres(R(2));
      case 'fool4': return A.f4(G.f4[R(4)]);
      case 'end': return A.toparty();
      case 'party': return A.pnext();
      case 'award': return A.prize(R(2) - 1);
      case 'prized': return G.ch + 1 < FILES.length && !G.extra ? A.nextfile() : 'done';
      case 'lead': A.leadPick(R(G.all.length)); return A.leadGo();
      case 'fold': return A.fold();
    }
    throw Error('모르는 화면 ' + G.at);
  };
  const step = kind === 'line' ? stepLine : stepMafia, first = kind === 'line' ? 0 : 0;
  home = true; render(); rec('home'); BASE.begin(first); if (home) { rec('home-after-begin'); return { out, texts, bad, ats: [], done: false, ev, talks }; }
  const ats = []; let n = 0;
  for (; n < 4000; n++) {
    if (home || !G) break; ats.push(G.at); seenAt.add(G.at); rec(G.at);
    if (n % 11 === 5) extra();
    if (step() === 'done') break;
  }
  toHome(); rec('home-end'); over = 'help'; render(); rec('help-end'); over = null; render();
  return { out, texts, bad, ats, done: n < 4000, steps: n, ev, talks, spoken: window.__sp.length, who: G && G.who, lead: G && G.lead };
}`;

async function load(browser, game, names, store = {}) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 } }), page = await ctx.newPage(); page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  await page.addInitScript(SETUP); await page.goto('file://' + GAMES[game]);
  await page.evaluate(([n, s]) => { localStorage.clear(); localStorage.setItem('car.who', JSON.stringify(n)); for (const k in s) localStorage.setItem(k, JSON.stringify(s[k])); }, [names, store]);
  await page.reload(); page.ctx = ctx; return page;
}

// ---- 1) 차에서는 한 글자도 안 바뀐다
async function carSame(browser) {
  const gold = fs.existsSync(GOLD) ? JSON.parse(fs.readFileSync(GOLD, 'utf8')) : {}, now = {};
  for (const game of ['line', 'mafia']) for (const n of process.env.QUICK ? [3] : [2, 3, 4]) {
    const key = `${game}-${n}`, page = await load(browser, game, NAMES.slice(0, n));
    ok((await page.evaluate(() => place())) === 'car', `${key}: 처음 자리는 차`);
    const r = await page.evaluate(`(${DRIVE})('${game}', ${!!process.env.DUMP})`); await page.ctx.close();
    ok(!page.errors.length, `${key}: 페이지 오류 ${page.errors[0]}`); ok(r.done, `${key}: 차에서 끝까지 못 감`); now[key] = r.out;
    if (process.env.DUMP) { fs.mkdirSync(process.env.DUMP, { recursive: true }); fs.writeFileSync(path.join(process.env.DUMP, key + '.json'), JSON.stringify(r.texts)); }
    if (!process.env.GOLDEN && gold[key]) {
      const g = gold[key], at = g.findIndex((x, i) => x !== r.out[i]); ok(at < 0 && g.length === r.out.length, `${key}: 차에서 ${at < 0 ? '화면 수' : at + '번째 화면(' + g[at] + ')'}가 달라짐 ${g.length}→${r.out.length}`);
    } else if (!gold[key] && !process.env.GOLDEN) ok(false, `${key}: 견줄 기록이 없음`);
    console.log(`차 ${key}: ${r.out.length}화면`);
  }
  if (process.env.GOLDEN === 'write') { fs.writeFileSync(GOLD, JSON.stringify({ ...gold, ...now })); console.log('기록을 새로 썼다', GOLD); }
}

// ---- 2) 비행기·방에서
// 페이지를 열고 저장을 넣는다. place: 'air' | 'room' | 'car', seat: 'near' | 'aisle'(사람 수마다), sound: false면 읽어 주기 끔
async function openAir(browser, game, n, { place = 'air', seat = 'near', sound, vp = [360, 640] } = {}) {
  const store = { 'car.place': place, 'car.seat': { 2: 'near', 3: seat, 4: seat } }; if (sound === false) store[game === 'line' ? 'carline2.sound' : 'carmafia2.sound'] = false;
  const ctx = await browser.newContext({ viewport: { width: vp[0], height: vp[1] } }), page = await ctx.newPage(); page.errors = []; page.ctx = ctx;
  page.on('pageerror', e => page.errors.push(e.message)); await page.addInitScript(() => { window.__strictSpeech = true; }); await page.addInitScript(SETUP); await page.goto('file://' + GAMES[game]);
  await page.evaluate(([names, st]) => { localStorage.clear(); localStorage.setItem('car.who', JSON.stringify(names)); for (const k in st) localStorage.setItem(k, JSON.stringify(st[k])); }, [NAMES.slice(0, n), store]);
  await page.reload(); if (place === 'air') await page.evaluate(() => { window.__air = 1; }); return page;
}
const press = async (p, sel) => { await p.evaluate(() => { last = -1e9; }); await p.click(sel); };
const DATA_SCAN = { line: 'TOPICS, SOUNDS, THINGS, GOODS, MODS, TORN, CARD, TOPICSAY, RULE, CHAPTERS, QUIZ, TALK, STAMP, HOW', mafia: 'PLACES, CARD, GANGSUM, RULE, FILES, PARTY, CASES, LIES, DAD, ALIBI, GANG, FOOL, TALK, STAMP, HOW' };

// 3·4명 × 나란히·통로 × 모든 장·파일을 끝까지(장마다 사또를 새로 고르는 화면 포함). ‘운전’ 글·소리·읽어 주기가 없고, 건네기·손가락이 나온다
async function airRuns(browser) {
  for (const game of ['line', 'mafia']) for (const n of process.env.QUICK ? [3] : [3, 4]) for (const seat of process.env.QUICK ? ['near'] : ['near', 'aisle']) {
    const tag = `${game} 비행기 ${n}명 ${seat}`, page = await openAir(browser, game, n, { seat });
    ok(await page.evaluate(() => place() === 'air' && hushed()), `${tag}: 비행기로 안 열림`);
    ok(!(await page.evaluate(`/운전/.test(JSON.stringify([${DATA_SCAN[game]}]))`)), `${tag}: 자료에 ‘운전’이 남음`);
    const r = await page.evaluate(`(${DRIVE})('${game}', false)`); ok(!page.errors.length, `${tag}: 페이지 오류 ${page.errors[0]}`);
    ok(r.done, `${tag}: 끝까지 못 감(${r.steps}걸음)`); ok(!r.bad.length, `${tag}: ${r.bad.slice(0, 3)}`); ok(r.spoken === 0, `${tag}: 소리(읽어 주기)가 났다 ${r.spoken}번`);
    ok(r.ev.read === 0 && r.ev.sound === 0 && r.ev.rules === 0, `${tag}: 읽어 주기·소리 단추가 보임 ${JSON.stringify(r.ev)}`);
    const leads = r.ats.filter(a => a === 'lead').length, chapters = game === 'line' ? 6 : 5; ok(leads === chapters - (game === 'mafia' && seat === 'aisle' ? 1 : 0), `${tag}: 장마다 사또 고르기 ${leads}번(기대 ${chapters})`);
    ok(r.ev.hand > 0, `${tag}: 폰을 건네라는 한 줄이 없음`); ok(game === 'line' || r.ev.fingers > 0, `${tag}: 손가락 안내가 없음`);
    ok(r.who.length === n - 1 && !r.who.includes(r.lead), `${tag}: 사또를 뺀 나머지가 아님 ${r.who}/${r.lead}`);
    if (game === 'mafia') { ok(seat === 'aisle' ? r.ats.includes('fold') && !r.ats.includes('gang') : !r.ats.includes('fold') && r.ats.includes('gang') && r.talks.some(t => /귀에 대고 작게/.test(t)), `${tag}: 한패 파일 ${seat}`);
      ok(r.talks.some(t => /손가락/.test(t)) && !r.talks.some(t => /하나, 둘, 셋에 다 같이|엔진/.test(t)), `${tag}: 두 갈래 대답이 손가락이 아님`); ok(r.talks.some(t => /입 모양으로만/.test(t)), `${tag}: 노래가 입 모양으로만이 아님`); }
    else { ok(r.talks.some(t => /얼굴과 손으로만/.test(t)), `${tag}: 소리 규칙이 몸짓으로 안 바뀜`); }
    await page.ctx.close(); console.log(`${tag}: ${r.out.length}화면`);
  }
}

// 조용한 자리의 규칙: 소리 주제는 loud를 빼고 여섯 넘게 남는다 / 둘뿐이면 안내 / 하던 판은 차와 섞이지 않는다 / 방은 소리를 켜고 끌 수 있다
async function rules(browser) {
  for (const game of ['line', 'mafia']) {
    // 둘뿐: 시작 단추 대신 안내와 보드게임방 링크, 눌러도 시작 안 함
    let p = await openAir(browser, game, 2); ok(await p.evaluate(() => /셋부터 할 수 있어요/.test(app.innerText) && !document.querySelector('[data-a=resume]') && document.querySelector('a.note[href="../car/"]')), `${game} 둘: 안내가 없음`);
    ok(await p.evaluate(() => { BASE.begin(0); return home && !G && /셋부터/.test(note); }), `${game} 둘: 시작이 됨`); await p.screenshot({ path: path.join(SHOTS, `${game}-air-둘뿐.png`) });
    ok(!(await p.evaluate(() => /운전/.test(app.innerText))), `${game} 비행기 첫 화면에 ‘운전’`); await p.ctx.close();
    // 방: 사또는 고르되 소리는 켜고 끌 수 있다
    p = await openAir(browser, game, 3, { place: 'room' }); ok(await p.evaluate(() => place() === 'room' && !hushed() && !!document.querySelector('[data-a=sound]') && /같이 하는 사람/.test(app.innerText)), `${game} 방: 소리 단추가 있어야 함`);
    let r = await p.evaluate(`(${DRIVE})('${game}', false)`); ok(r.done && r.ats.includes('lead') && !r.bad.some(b => /운전/.test(b)), `${game} 방: 사또 고르기·끝까지 ${r.bad}`); ok(r.spoken > 0, `${game} 방: 소리가 켜져 있는데 안 읽음`); ok(r.ev.read > 0, `${game} 방: 다시 읽기가 있어야 함`); await p.ctx.close();
    p = await openAir(browser, game, 3, { place: 'room', sound: false }); r = await p.evaluate(`(${DRIVE})('${game}', false)`); ok(r.done && r.spoken === 0, `${game} 방: 소리를 끄면 조용해야 함 ${r.spoken}`); await p.ctx.close();
    // 차에서 하던 판은 비행기에서 이어지지 않는다
    p = await openAir(browser, game, 3, { place: 'car' }); await p.evaluate(() => { BASE.begin(0); });
    await p.evaluate(() => localStorage.setItem('car.place', '"air"')); await p.reload(); ok(await p.evaluate(() => !G && !document.querySelector('[data-a=resume]')), `${game}: 차에서 하던 판이 비행기에서 이어짐`);
    await p.evaluate(() => { BASE.begin(0); }); ok(await p.evaluate(() => G.at === 'lead'), `${game}: 비행기에서 시작하면 사또 고르기`);
    ok(await p.evaluate(() => { const g = G; return g.pick === 0; }), `${game}: 처음엔 첫 사람이 눌려 있음`);
    await p.evaluate(() => localStorage.setItem('car.place', '"car"')); await p.reload(); ok(await p.evaluate(() => !G), `${game}: 비행기 판이 차에서 이어짐`); await p.ctx.close();
    // 사또 고르기: 눌러 고르기, 폰이 정해 줘, 다음 장엔 다음 사람, 이어서 하기에서 사람이 바뀌면
    p = await openAir(browser, game, 4); await p.evaluate(() => { BASE.begin(0); }); const E = game === 'line' ? '.pick2' : '.pick';
    ok(await p.evaluate(e => document.querySelectorAll(e + ' [data-a=leadPick]').length === 4 && !!document.querySelector('[data-a=leadRnd]') && /누가 (사또를|탐정을) 할까요\?/.test(app.innerText) && /(사또|탐정) = (줄 세우는|도둑을 찾는) 사람/.test(app.innerText), E), `${game}: 사또 고르기 화면`);
    await p.screenshot({ path: path.join(SHOTS, `${game}-air-사또고르기.png`) });
    await press(p, '[data-a=leadPick][data-i="2"]'); ok(await p.evaluate(() => G.pick === 2 && document.querySelector('[data-a=leadPick][data-i="2"]').classList.contains('on')), `${game}: 이름을 누르면 눌림`);
    const picks = new Set(); for (let i = 0; i < 25; i++) { await p.evaluate(() => A.leadRnd()); picks.add(await p.evaluate(() => G.pick)); } ok(picks.size >= 3 && [...picks].every(i => i >= 0 && i < 4), `${game}: 폰이 정해 줘 ${[...picks]}`);
    await p.evaluate(() => A.leadPick(1)); await press(p, '[data-a=leadGo]'); ok(await p.evaluate(() => G.lead === '첫째' && G.who.join() === '엄마,둘째,셋째' && G.all.length === 4 && ['scale', 'brief'].includes(G.at)), `${game}: 사또가 나머지에서 빠짐`);
    // 이어서 하기: 사람을 바꾸고 이으면 사또는 그대로, 나머지만 새 인원
    await p.evaluate(g => { g === 'line' ? A.start() : A.go(); toHome(); who = who.filter(n => n !== '셋째'); save('who', who); BASE.resume(); }, game); ok(await p.evaluate(() => G.lead === '첫째' && G.who.join() === '엄마,둘째' && G.all.length === 3 && !home), `${game}: 이어서 하기에서 인원이 바뀜 ${p.errors[0] || ''}`);
    await p.evaluate(() => { toHome(); who = who.filter(n => n !== '첫째'); }); await p.evaluate(() => { BASE.resume(); }); ok(await p.evaluate(() => (home && /셋부터/.test(note)) || G.at === 'lead'), `${game}: 사또가 빠지면 다시 고르거나 셋부터 안내`);
    ok(!p.errors.length, `${game}: 페이지 오류 ${p.errors[0]}`); await p.ctx.close();
    // 새로 하기에서 사또는 비밀을 보지 않고, 다시 보기 목록에도 없다
    p = await openAir(browser, game, 3); await p.evaluate(() => { BASE.begin(0); A.leadGo(); }); ok(await p.evaluate(() => { over = 'who'; render(); const t = app.innerText; return !t.includes(G.lead) && G.who.every(n => t.includes(n)); }), `${game}: 비밀 다시 보기 목록에 사또가 있음`); await p.ctx.close();
  }
  // 줄을 서시오: 주제를 고르는 화면에 돌리는 동안 사또가 할 일이 적혀 있다(차에서는 이방이 읽어 주던 것)
  { const q = await openAir(browser, 'line', 3); ok(await q.evaluate(() => { BASE.begin(0); A.leadGo(); learn(Object.keys(RULE)); G.ch = 1; G.l = 0; newLine(); A.topic(G.two[0]); return G.at === 'scale' && /딱 가운데인 50/.test(app.innerText) && /그다음 숫자를 받아요/.test(app.innerText) && !/MID|{/.test(app.innerText); }), 'line: 숫자를 나누기 전 눈금 화면에 사또의 일'); await q.ctx.close(); }
  // 줄을 서시오: 소리 주제는 loud를 빼고 여섯 넘게, ‘차’ 말도 바꿈
  const p = await openAir(browser, 'line', 3), x = await p.evaluate(() => ({ n: SOUNDS.length, loud: SOUNDS.filter(t => t.loud).length, big: SOUNDS.filter(t => /내는 소리$/.test(t.what)).length, eg: TOPICS.some(t => (t.seeds || []).includes('운전')) }));
  ok(x.n >= 6 && x.n === 13 && !x.loud && !x.big && !x.eg, `line: 소리 주제 ${JSON.stringify(x)}`); await p.ctx.close();
}

// 실제 누름으로: 사또 고르기 → 호패 보기 → 마지막 사람에게서 사또에게 건네는 한 줄. 그림을 남긴다
async function clicks(browser) {
  for (const game of ['line', 'mafia']) {
    const p = await openAir(browser, game, 3, { seat: 'near' }); await p.screenshot({ path: path.join(SHOTS, `${game}-air-집.png`), fullPage: true });
    ok(await p.evaluate(() => /같이 하는 사람/.test(app.innerText) && !document.querySelector('[data-a=sound],[data-a=rules]') && !/운전/.test(app.innerText) && !!document.querySelector('[data-a=seat]') === (typeof BASE.seat === 'function')), `${game}: 비행기 첫 화면`);
    await press(p, '[data-a=begin] >> nth=0'); ok(await p.evaluate(() => G.at === 'lead'), `${game}: 시작하면 사또 고르기`);
    await press(p, '[data-a=leadPick][data-i="1"]'); await press(p, '[data-a=leadGo]'); ok(await p.evaluate(() => ['scale', 'brief'].includes(G.at) && G.lead === '첫째'), `${game}: 사또 정함(첫 화면은 글 한 장)`); await p.waitForTimeout(900); await p.screenshot({ path: path.join(SHOTS, `${game}-air-첫글.png`) });
    if (game === 'line') await press(p, '[data-a=deal]'); else { await press(p, '[data-a=practice]'); await p.screenshot({ path: path.join(SHOTS, 'mafia-air-연습.png') }); await press(p, '[data-a=practiced]'); }
    ok(await p.evaluate(() => G.at === 'peek'), `${game}: 첫 글 뒤 바로 쪽지·숫자 패`);
    let seenHand = 0;
    for (let k = 0; k < 6; k++) {
      if (await p.evaluate(() => G.at) !== 'peek') break;
      const hand = await p.evaluate(() => document.querySelector('.hand')?.innerText || ''), last = await p.evaluate(() => (G.ti != null ? G.ti + 1 >= G.turn.length : G.i + 1 >= G.who.length));
      ok(!!hand === last, `${game}: 건네는 한 줄은 마지막 사람에게만(${k}번째 ${hand})`); if (hand) { seenHand++; ok(/첫째/.test(hand) && /건네요/.test(hand), `${game}: 한 줄에 사또 이름·건네요 ${hand}`); await p.screenshot({ path: path.join(SHOTS, `${game}-air-건네기.png`) }); }
      const b = await p.locator('#peek').boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.mouse.up(); await press(p, '#next');
    }
    ok(seenHand === 1, `${game}: 건네는 한 줄이 ${seenHand}번`);
    if (game === 'mafia') { ok(await p.evaluate(() => G.at === 'ask' && !!document.querySelector('.fingers') && /손가락 하나/.test(app.innerText)), 'mafia: 심문에 손가락 안내'); await p.screenshot({ path: path.join(SHOTS, 'mafia-air-손가락.png') });
      const t = await p.evaluate(() => TWO[G.qs[G.q]]); ok(await p.evaluate(t => document.querySelector('.fingers').innerText.includes(t[1]) && document.querySelector('.fingers').innerText.includes(t[2]), t), 'mafia: 손가락 안내에 두 답이 있음');
      await press(p, '[data-a=count]'); await p.screenshot({ path: path.join(SHOTS, 'mafia-air-손가락2.png') }); }
    ok(!p.errors.length, `${game}: 페이지 오류 ${p.errors[0]}`); await p.ctx.close();
  }
  // 한패(셋째 파일): 통로면 접고 나란히면 귀에 대고. 그림
  for (const seat of ['aisle', 'near']) {
    const p = await openAir(browser, 'mafia', 3, { seat }); await p.evaluate(() => { BASE.begin(2); A.leadGo(); });
    if (seat === 'aisle') { ok(await p.evaluate(() => G.at === 'fold' && /땅에서 해요/.test(app.innerText)), 'mafia: 통로면 한패 파일을 접음'); await p.screenshot({ path: path.join(SHOTS, 'mafia-air-접힘.png') }); await press(p, '[data-a=fold]'); ok(await p.evaluate(() => G.ch === 3 && G.lead === '첫째' || G.ch === 3 && G.lead === '엄마'), 'mafia: 다음 파일로 같은 탐정'); }
    else { await press(p, '[data-a=go]'); await press(p, '[data-a=ok]'); await press(p, '[data-a=gq] >> nth=0'); await press(p, '[data-a=gcount]'); ok(await p.evaluate(() => /귀에 대고/.test(G.talk) && /귀에 대고/.test(app.innerText)), 'mafia: 나란히면 귀에 대고'); await p.screenshot({ path: path.join(SHOTS, 'mafia-air-귀에.png') }); }
    await p.ctx.close();
  }
  // 도움 화면(비행기)
  const p = await openAir(browser, 'line', 3); await p.evaluate(() => { BASE.begin(0); A.leadGo(); }); await press(p, '[data-a=help]'); ok(await p.evaluate(() => !document.querySelector('[data-a=sound]') && !/운전/.test(app.innerText)), 'line: 비행기 도움 화면'); await p.screenshot({ path: path.join(SHOTS, 'line-air-도움.png') }); await p.ctx.close();
}

// 처음 켠 폰: [시작]부터 첫 비밀(숫자 패·쪽지)까지 누름과 읽을 글자(review3 6-5·6-6의 합격 기준). 이야기·새 규칙 카드 없이 글 화면은 눈금 한 장 / 설명과 연습 두 장
async function firstMinute(browser) {
  const LIMIT = { line: { car: [2, 170], air: [3, 130] }, mafia: { car: [3, 170], air: [4, 240] } }, WANT = { line: { car: 'scale', air: 'lead,scale' }, mafia: { car: 'brief,practice', air: 'lead,brief,practice' } };
  for (const game of ['line', 'mafia']) for (const place of ['car', 'air']) for (const n of process.env.QUICK ? [3] : [3, 4]) {
    const tag = `${game} ${place} ${n}명 첫 비밀`, p = await openAir(browser, game, n, { place }); let presses = 1, chars = 0; const screens = [];
    await press(p, '[data-a=begin] >> nth=0');
    for (let k = 0; k < 8 && (await p.evaluate(() => G.at)) !== 'peek'; k++) {
      const a = await p.evaluate(() => G.at); screens.push(a); chars += await p.evaluate(() => app.innerText.replace(/도움|\s/g, '').length);
      const b = { lead: 'leadGo', scale: 'deal', brief: (await p.evaluate(() => G.first)) ? 'practice' : 'deal', practice: 'practiced' }[a]; ok(!!b, `${tag}: 첫 글 화면이 ${a}`); if (!b) break; await press(p, `[data-a=${b}]`); presses++;
    }
    const [maxP, maxC] = LIMIT[game][place]; ok((await p.evaluate(() => G.at)) === 'peek', `${tag}: 비밀 화면에 못 감 ${screens}`); ok(presses <= maxP, `${tag}: 누름 ${presses}번(${maxP} 이하)`); ok(chars <= maxC, `${tag}: 읽을 글 ${chars}자(${maxC} 이하)`);
    ok(screens.join() === WANT[game][place], `${tag}: 글 화면이 ${screens} (기대 ${WANT[game][place]}, 이야기·새 규칙 카드 없음)`);
    console.log(`${tag}: 누름 ${presses}번, 읽을 글자 ${chars} [${screens}]`); await p.ctx.close();
  }
}

// 차 안의 도둑 질문 하나의 누름: 비행기에서는 [다 폈어요]와 혼자 다른 사람 고르기 둘(두말이의 답은 고른 화면에 뜬다). 설명을 읽기 전에 눌러야 하는 단추가 없다
async function askPresses(browser) {
  for (const n of process.env.QUICK ? [3] : [3, 4]) {
    const p = await openAir(browser, 'mafia', n); await press(p, '[data-a=begin] >> nth=0'); await press(p, '[data-a=leadGo]'); await press(p, '[data-a=practice]'); await press(p, '[data-a=practiced]');
    for (let i = 0; i < n - 1; i++) { const b = await p.locator('#peek').boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.mouse.up(); await press(p, '#next'); }
    for (let q = 0; q < 3; q++) {
      const at0 = await p.evaluate(() => [G.at, G.q, G.step]); ok(at0.join() === `ask,${q},0`, `mafia air ${n}명: 질문 ${q + 1}이 안 나옴 ${at0}`);
      const s0 = await p.evaluate(() => ({ btn: [...document.querySelectorAll('button.go')].map(b => b.innerText), talk: G.talk, txt: app.innerText, pets: /두말이는/.test(app.innerText) }));
      ok(s0.btn.join() === '다 폈어요' && /손가락/.test(s0.talk) && !s0.pets && !/끄덕끄덕/.test(s0.txt), `mafia air ${n}명 질문 ${q + 1}: 단추 ${s0.btn}, 설명이 같은 화면에 있어야 함, 두말이 답 미리 안 보임`);
      await press(p, '[data-a=count]'); let c = 1; ok(await p.evaluate(() => G.step === 2), `mafia air ${n}명: 다 폈어요 뒤 혼자 다른 사람 고르기`);
      if (q === 0 && n === 3) ok(await p.evaluate(() => /두말이는 [☝✌]/u.test(app.innerText)), 'mafia air 3명: 두말이의 답이 이 화면에 뜸');
      if (q === 0) await p.screenshot({ path: path.join(SHOTS, `mafia-air-${n}명-혼자다른사람.png`) });
      await press(p, '[data-a=odd] >> nth=0'); c++; ok(c === 2, `mafia air ${n}명: 질문 ${q + 1}에 누름 ${c}번`);
      const at1 = await p.evaluate(() => [G.at, G.q, G.step, G.at === 'ask' ? G.why : G.talk]); ok(q < 2 ? at1.slice(0, 3).join() === `ask,${q + 1},0` && /왜/.test(at1[3]) && !!(await p.evaluate(() => document.querySelector('.note'))) : at1[0] === 'judge' && /왜/.test(at1[3]) && /손가락으로 가리키/.test(at1[3]), `mafia air ${n}명: 고른 뒤 ${at1}`);
    }
    await p.ctx.close();
  }
}

// 비행기에서는 고르면 바로 넘어가므로, 혼자 다른 사람을 잘못 눌렀으면 다음 화면에서 되돌릴 수 있다
async function undo(browser) {
  const p = await openAir(browser, 'mafia', 4, { vp: [320, 568] }); await p.evaluate(() => { BASE.begin(0); A.leadGo(); A.practice(); A.practiced(); while (G.at === 'peek') A.next(); });
  ok(await p.evaluate(() => !document.querySelector('[data-a=unodd]')), 'mafia air: 첫 질문에는 되돌리기가 없어야 함');
  for (let q = 0; q < 3; q++) {
    await press(p, '[data-a=count]'); await press(p, '[data-a=odd][data-i="0"]'); const has = await p.locator('[data-a=unodd]').count(); ok(has === 1, `mafia air: 질문 ${q + 1}을 잘못 누르면 되돌릴 수 없음`); if (!has) continue;
    await p.reload(); await press(p, '[data-a=resume]'); await press(p, '[data-a=unodd]'); ok(await p.evaluate(q => G.at === 'ask' && G.q === q && G.step === 2 && G.odd.length === q && !document.querySelector('.on[data-a=odd]'), q), `mafia air: 되돌린 자리 ${q + 1}`); await press(p, '[data-a=odd][data-i="1"]');
  }
  ok(await p.evaluate(() => G.at === 'judge' && G.odd.join() === '1,1,1' && document.documentElement.scrollHeight <= 569), 'mafia air: 되돌린 뒤 판결'); ok(!p.errors.length, `mafia 되돌리기: ${p.errors[0]}`); await p.ctx.close();
}

// 비행기에서 360×640·320×568·가로 740×360이 넘치지 않고 주 단추가 보인다
async function fit(browser) {
  for (const game of ['line', 'mafia']) for (const vp of [[360, 640], [320, 568], [740, 360]]) {
    const p = await openAir(browser, game, 4, { vp }), at = {}; await p.evaluate(() => { BASE.begin(0); });
    for (const step of ['lead', 'scale', 'brief', 'practice', 'intro', 'rule', 'peek', 'x']) { const s = await p.evaluate(() => ({ at: G.at, w: document.documentElement.scrollWidth, go: Math.max(0, ...[...document.querySelectorAll('.go:not([disabled])')].map(b => b.getBoundingClientRect().bottom)) }));
      ok(s.w <= vp[0] + 1, `${game} ${vp}: ${s.at} 가로로 넘침 ${s.w}`); if (vp[1] > 400) ok(s.go <= vp[1] + 1 || ['peek'].includes(s.at), `${game} ${vp}: ${s.at} 주 단추가 화면 밖 ${s.go}`);
      await p.evaluate(g => { const f = { lead: () => A.leadGo(), scale: () => A.deal(), brief: () => A.practice(), practice: () => A.practiced(), intro: () => g === 'line' ? A.start() : A.go(), rule: () => A.ok(), peek: () => 0 }[G.at]; f && f(); }, game); }
    ok(!p.errors.length, `${game} ${vp}: 페이지 오류 ${p.errors[0]}`); await p.ctx.close();
  }
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
  try { await carSame(browser); await firstMinute(browser); await askPresses(browser); await undo(browser); await airRuns(browser); await rules(browser); await clicks(browser); await fit(browser); } finally { await browser.close(); }
  console.log(`통과 ${passes}, 실패 ${fails}, 그림 ${SHOTS}`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
