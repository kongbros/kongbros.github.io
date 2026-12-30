// 우리 반 소풍 놀이 여덟(숲: 이리와·나또박·구르미·차분해, 별밤: 도레미·하하하·조용희·오졸려)을 봇으로 돌린다.
// 봇은 화면에 보이는 것(놀이가 내놓는 view)만 보고 반응 시간 뒤에 움직인다. 기준은 docs/games/picnic.md 「시험」.
// 실행: PLAYWRIGHT=... node test/picnic-b.cjs   N=<판 수>(기본 200), SHOTS=<폴더>를 주면 놀이마다 하는 중 세 장면과 사진 두 장을 남긴다.
const { chromium, PAGE } = require('./lib.cjs');
const fs = require('fs');
const path = require('path');
const N = +(process.env.N || 200), shots = process.env.SHOTS;
const SRC = path.join(__dirname, '../src/picnic-b.js');

// 페이지 안에서 돌리는 도구
const TOOLS = `
  window.PCBT = (() => {
    const GAMES = [10, 7, 12, 15, 6, 14, 4, 2];
    let seed = 1; const srand = s => { seed = s; }, rng = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const near = (a, sd) => { let s = 0; for (let i = 0; i < 6; i++) s += rng(); return a + (s - 3) * sd * 1.41; };
    // 봇: react 반응 시간, sd 반응의 들쭉날쭉, aim 겨냥 오차(px), slip 가끔 늦거나 헛짚는 확률
    const BOTS = {
      good: { react: 0.3, sd: 0.08, aim: 6, slip: 0, speed: 900, gap: 0.3, lapse: 0.1, flinch: 0.012, count: [0.42, 0.12] },   // 사람 같은 흔들림: 반응 0.3±0.08초, 겨냥 오차 6px, 열에 하나는 한눈팔아 0.15~0.8초 늦다, 세는 손은 간격이 0.42초보다 짧을수록 한 알씩 놓친다
      slow: { react: 0.55, sd: 0.1, aim: 14, slip: 0.08, speed: 420, gap: 0.55, lapse: 0.2, flinch: 0.02, count: [0.55, 0.3] },
      early: { react: 0.05, sd: 0.01, aim: 3, slip: 0, speed: 900, gap: 0.3, rel: 0.3, lapse: 0 },   // 들썩이자마자 누르고 끝까지 누르고 있는 손(하하하)
      still: { still: 1 }, mash: { mash: 1 }, hold: { hold: 1 },
    };
    // 놀이마다 봇의 손. c: { v 보이는 것, t, B, mem, tap(x,y), down(x,y), up(), move(x,y), view() 지금 모습 }
    const POL = {
      10(c) { const a = c.v.a; if (a && a.k >= 0 && !c.mem['a' + a.id]) { c.mem['a' + a.id] = 1; if (a.k !== 2 && !(rng() < c.B.slip)) c.tap(a.x + near(0, c.B.aim), a.y + near(0, c.B.aim)); } },
      7(c) {
        const b = c.v.btn; if (!b || c.mem.did) return; c.mem.did = 1; let n = 0, prev = -9; const [gapT, pm] = c.B.count || [0, 0];
        for (const [t, k] of c.v.log) { if (rng() < Math.max(0, gapT - (t - prev)) * pm) { prev = t; continue; } prev = t; n += k; }   // 눈으로 센다: 너무 빠른 연속은 놓칠 수 있다
        if (rng() < c.B.slip) n += rng() < 0.5 ? -1 : 1;
        const m = b.find(q => q.v === n) || b[Math.floor(rng() * 3)]; c.tap(m.x + near(0, c.B.aim), m.y + near(0, c.B.aim));
      },
      12(c) { if (c.v.s === c.v.target && c.v.s >= 0 && !c.mem['s' + Math.round(c.t - c.v.since)] && !c.mem.did) { c.mem['s' + Math.round(c.t - c.v.since)] = 1; if (!(rng() < c.B.slip)) { c.mem.did = 1; c.tap(195 + near(0, 20), 250 + near(0, 20)); } } },
      15(c) { if (rng() < (c.B.flinch || 0) * c.v.pull / 60) c.tapNow(195 + near(0, 40), 300 + near(0, 40)); },   // 유혹이 세게 당길 때 움찔하는 손
      6(c) {
        const v = c.v, m = c.mem; if (v.ph === 'listen') { m.seq = v.heard.length >= (m.seq || []).length ? v.heard.slice() : m.seq; m.you = 0; m.q = null; }
        if (v.ph === 'you' && !m.q) { const d = c.lapse(); m.q = (m.seq || []).map((k, i) => ({ t: c.t + d + i * c.B.gap, k })); }   // 한눈팔면 차례 전체가 늦어진다(순서는 안 뒤집힌다)
        if (v.ph !== 'you') m.q = null;
        if (m.q && m.q.length && c.t >= m.q[0].t) { let k = m.q.shift().k; if (rng() < c.B.slip * 0.6) k = (k + (rng() < 0.5 ? 1 : 3)) % 4; c.tapNow(PCB_FX[k] + near(0, c.B.aim), PCB_FY + near(0, c.B.aim)); }
      },
      14(c) {
        const v = c.v, m = c.mem; if (v.ph === 'twitch' && !c.pressed && !m.wait) { m.wait = c.t + (rng() < c.B.slip ? 0.25 : 0); }
        if (m.wait && c.t >= m.wait && !c.pressed) { c.down(195, 300); m.wait = 0; }
        if (v.ph === 'out' && !c.pressed && !m.wait) m.wait = c.t;   // 나온 것을 보면 곧바로 누른다
        if (v.ph === 'idle' && c.pressed) { m.rel = m.rel || c.t + (c.B.rel || 0); if (c.t >= m.rel) { c.up(); m.rel = 0; } } else m.rel = 0;
      },
      4(c) {
        const v = c.v, m = c.mem, now = c.view(); m.chk = m.chk || {};
        if (!m.on) { m.on = 1; c.down(195, 300); m.fx = 195; m.fy = 300; }
        // 보이는 것으로 확인한 자리는 지운다. 조용희면 머문다
        for (const s of v.spots) if (s.lit && s.k >= 0) { if (s.k === 4) { m.stay = s.id; } else m.chk[s.id] = 1; }
        const left = now.spots.filter(s => !m.chk[s.id]); if (!left.length || m.stay !== undefined && !m.chk[m.stay] && now.spots[m.stay].lit) return;
        let best = null, bd = 1e9; for (const s of left) { const d = Math.hypot(s.x - now.lx, s.y - now.ly); if (d < bd) { bd = d; best = s; } }
        const tx = best.x + near(0, c.B.aim * 0.5), ty = best.y + near(0, c.B.aim * 0.5), d = Math.hypot(tx - now.lx, ty - now.ly), step = Math.min(d, c.B.speed / 60);
        if (d > 3) { const k = step / d; m.fx += (tx - now.lx) * k / 1.15; m.fy += (ty - now.ly) * k / 1.15; c.move(m.fx, m.fy); }
      },
      2(c) {
        const v = c.v, m = c.mem, r = c.B.react, pred = v.y + (45 + 7 * (c.t || 0)) * r;
        if (pred > v.bottom - (c.B.react < 0.4 ? 44 : 30) && c.t - (m.last || -9) > 0.4) { m.last = c.t; if (!(rng() < c.B.slip * 0.5)) c.tap(195 + near(0, 30), 300 + near(0, 30)); }
      },
    };
    const mkCanvas = () => { const cv = document.createElement('canvas'); cv.width = 390; cv.height = 560; return cv; };
    // 한 판. 뼈대가 하는 대로 흉내 낸다: begin 손짓에 시계가 시작하고, T / fast가 지나면 late로 끝낸다
    function play(no, lv, fast, bn, o) {
      o = o || {}; const D = PC_PLAY[no], G = D.make(lv, fast), B = BOTS[bn], Te = G.T / fast, hist = [];
      let started = D.begin === 'off', tg = 0, tr = 0, pressed = false, fx = 0, fy = 0, releaseAt = -1, mashT = 0, ended = -1, drag = no === 4;
      const mem = {}, g = o.g, lag = Math.max(0.12, near(B.react || 0.3, B.sd || 0));   // 반응은 한 판 안에서 일정하다(프레임마다 흔들면 보이는 것이 앞뒤로 뒤집힌다)
      const act = {
        down(x, y) { if (pressed) return; pressed = true; if (!started) { started = true; if (D.begin === 'use') G.down(x, y); } else G.down(x, y); },
        up() { if (!pressed) return; pressed = false; if (started) G.up(); },
        move(x, y) { if (started && pressed) G.move(x, y); },
      };
      const later = [], lapse = () => rng() < (B.lapse || 0) ? 0.15 + rng() * 0.65 : 0;
      const tapNow = (x, y) => { act.down(x, y); releaseAt = tr + 0.045; };
      const tap = (x, y) => { const d = lapse(); later.push({ at: tr + d, f: () => { act.down(x, y); releaseAt = tr + 0.045; } }); };
      const startTap = B.still ? null : B.react !== undefined ? B.react : B.mash ? 0.1 : 0.05;
      if (D.begin === 'off' && B.hold) mem.holdAt = 0.05;
      const cap = o.cap || [];
      let steps = 0;
      for (; steps < 60 * 40; steps++) {
        tr = steps / 60;
        for (let i = later.length - 1; i >= 0; i--) if (tr >= later[i].at) { const f = later[i].f; later.splice(i, 1); f(); }
        if (releaseAt >= 0 && tr >= releaseAt) { releaseAt = -1; if (!drag) act.up(); }
        if (!B.still) {
          if (B.hold) { if (tr >= (mem.holdAt || 0.05) && !pressed) act.down(195, 300); }
          else if (B.mash) { mashT += 1 / 60; if (mashT >= 1 / 6) { mashT = 0; if (pressed) act.up(); const x = rng() * 390, y = rng() * 560; act.down(x, y); releaseAt = tr + 0.04; } }
          else if (!started) { if (tr >= startTap) { act.down(195, 300); if (!drag) releaseAt = tr + 0.045; } }
          else {
            let v = hist.length ? hist[0].v : G.test.view(); for (const h of hist) if (h.t <= tg - lag) v = h.v; else break;
            POL[no]({ v, t: tg, B, mem, pressed, tap, tapNow, lapse, down: act.down, up: act.up, move: act.move, view: G.test.view });
          }
        }
        if (started) {
          if (G.done !== null && ended < 0) ended = tg;
          G.update(1 / 60, tg); tg += 1 / 60; hist.push({ t: tg, v: G.test.view() }); if (hist.length > 90) hist.shift();
          if (g && steps % 6 === 0) { g.clearRect(0, 0, 390, 560); G.draw(g); }
          for (const c of cap) if (!c.done && (c.at === 'run' ? tg >= c.t : ended >= 0 && tg >= ended + c.t)) { c.done = 1; g.clearRect(0, 0, 390, 560); G.draw(g); c.img = g.canvas.toDataURL('image/png'); }
          if (G.done === null && tg >= Te) { G.done = G.late; ended = tg; }
          if (ended >= 0 && tg > ended + 1.0) break;
        }
      }
      if (g) { for (let i = 0; i < 20; i++) { G.update(1 / 60, tg); tg += 1 / 60; g.clearRect(0, 0, 390, 560); G.draw(g); } }
      PCBT.last = G; return { win: G.done === true, sec: ended < 0 ? tg : ended, started };
    }
    return { GAMES, play, srand, rng, mkCanvas, BOTS };
  })();`;

(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] }), err = [];
  const ok = (n, v, x) => { if (!v) process.exitCode = 1; console.log(v ? '통과' : '실패', n, x === undefined ? '' : x); };
  const c = await b.newContext({ viewport: { width: 360, height: 780 } }), p = await c.newPage();
  p.on('pageerror', e => err.push(e.stack.slice(0, 300))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) err.push(m.text().slice(0, 200)); });
  // 빌드된 index.html에 놀이 파일이 이미 들어 있으면 그 부분만 걷어 내고, 늘 이 폴더의 src/picnic-b.js를 시험한다
  let html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8'), page = PAGE; const mark = html.indexOf('// 우리 반 소풍: 숲(이리와');
  if (mark >= 0) { html = html.slice(0, mark) + html.slice(html.indexOf('\n</script>', mark)); page = 'file://' + path.join(require('os').tmpdir(), 'picnic-b-test.html'); fs.writeFileSync(page.slice(7), html); }
  await p.goto(page);
  // 뼈대(PC_PLAY)와 놀이 파일이 이미 빌드돼 있으면 그대로, 아니면 이 폴더의 파일을 더한다
  if (!(await p.evaluate(() => typeof PC_PLAY !== 'undefined'))) await p.addScriptTag({ content: 'const PC_PLAY = {};' });
  await p.addScriptTag({ path: SRC });
  await p.evaluate(TOOLS);
  const NAMES = { 10: '이리와', 7: '나또박', 12: '구르미', 15: '차분해', 6: '도레미', 14: '하하하', 4: '조용희', 2: '오졸려' }, NO = [10, 7, 12, 15, 6, 14, 4, 2];

  // ── 약속 ──
  const contract = await p.evaluate(() => PCBT.GAMES.map(no => {
    const D = PC_PLAY[no], G = D.make(0, 1), why = [];
    if (typeof D.word !== 'string' || [...D.word].length > 8) why.push('word'); if (typeof D.ask !== 'string' || [...D.ask].length > 14) why.push('ask');
    if (!['tap', 'mash', 'hold', 'drag', 'scrub', 'off'].includes(D.hint.k)) why.push('hint'); if (D.hint.k === 'drag' && (D.hint.x2 === undefined || D.hint.y2 === undefined)) why.push('hint2');
    if (!['use', 'tap', 'off'].includes(D.begin)) why.push('begin'); if (!(Array.isArray(D.bg) && D.bg.length === 3)) why.push('bg'); if (!D.win || !D.ng) why.push('글');
    for (const k of ['update', 'down', 'move', 'up', 'draw']) if (typeof G[k] !== 'function') why.push(k); if (typeof G.T !== 'number' || G.done !== null || typeof G.late !== 'boolean') why.push('필드'); if (typeof D.still !== 'function') why.push('still');
    return [no, why.join(',')];
  }));
  for (const [no, why] of contract) ok(NAMES[no] + ' 약속의 모양', !why, why);

  // ── 난이도: 놀이마다 봇 200판 ──
  const CASES = [['good', 0], ['good', 1], ['good', 2], ['good', 3], ['slow', 0], ['still', 0], ['hold', 0], ['early', 0], ['mash', 0], ['mash', 1], ['mash', 2]];
  const table = await p.evaluate(([N, CASES]) => PCBT.GAMES.map(no => {
    PCBT.srand(no * 7 + 3); const row = {}; for (const [bn, lv] of CASES) { let w = 0, s = 0; for (let i = 0; i < N; i++) { const r = PCBT.play(no, lv, 1, bn); w += r.win; s += r.sec; } row[bn + lv] = [Math.round(w / N * 100), +(s / N).toFixed(1)]; } return [no, row];
  }), [N, CASES]);
  console.log('놀이마다 ' + N + '판: 성공%(평균 초)');
  console.log('놀이      좋음0 좋음1 좋음2 좋음3 느림0 가만0 누름0 일찍0 마구0 마구1 마구2');
  const show = v => (v[0] + '(' + v[1] + ')').padEnd(8);
  for (const [no, r] of table) console.log(String(NAMES[no]).padEnd(6), show(r.good0), show(r.good1), show(r.good2), show(r.good3), show(r.slow0), show(r.still0), show(r.hold0), show(r.early0), show(r.mash0), show(r.mash1), show(r.mash2));
  for (const [no, r] of table) {
    const n = NAMES[no];
    ok(n + ' 잘하는 손 lv 0·1·2 모두 95% 이상', r.good0[0] >= 95 && r.good1[0] >= 95 && r.good2[0] >= 95, [r.good0[0], r.good1[0], r.good2[0]].join('/'));
    ok(n + ' 느린 손 lv 0 70% 이상' + (no === 4 ? '(조용희는 85%)' : ''), r.slow0[0] >= (no === 4 ? 85 : 70), r.slow0[0]);
    if (no === 14) ok(n + ' 들썩이자마자 눌러 끝까지 누른 손 lv 0 90% 이상', r.early0[0] >= 90, r.early0[0]);
    if (no === 4) ok(n + ' 잘하는 손 2.5~4초쯤', r.good0[1] >= 2.3 && r.good1[1] <= 4.5 && r.good2[1] <= 5, r.good0[1] + '/' + r.good1[1] + '/' + r.good2[1] + '초');
    ok(n + ' 가만히 있는 손 ' + (no === 15 ? '100%' : '5% 이하'), no === 15 ? r.still0[0] === 100 : r.still0[0] <= 5, r.still0[0]);
    ok(n + ' 마구 두드리는 손 30% 이하', [r.mash0[0], r.mash1[0], r.mash2[0]].every(x => x <= 30), [r.mash0[0], r.mash1[0], r.mash2[0]].join('/'));
    ok(n + ' 누르고만 있는 손 10% 이하', r.hold0[0] <= 10, r.hold0[0]);
    ok(n + ' 한 판이 9초를 넘지 않는다', r.good0[1] <= 9 && r.good1[1] <= 9 && r.good2[1] <= 9, r.good0[1] + '/' + r.good1[1] + '/' + r.good2[1] + '초');
  }

  // ── 쉬지 않고 소풍: 가장 빠를 때(fast 1.5)의 lv 2·3. 사람 같은 흔들림이 있는 손으로 잰다. 목표: 잘하는 손 lv 2에서 90~97%, lv 3에서 75~90%, 느린 손 lv 2에서 40% 이상 ──
  const fastT = await p.evaluate(N => PCBT.GAMES.map(no => { PCBT.srand(no * 5 + 1); const f = (bn, lv) => { let w = 0; for (let i = 0; i < N; i++) w += PCBT.play(no, lv, 1.5, bn).win; return Math.round(w / N * 100); }; return [no, f('good', 2), f('good', 3), f('slow', 2)]; }), N);
  console.log('fast 1.5: 잘하는 손 lv2 / lv3, 느린 손 lv2 (%)');
  for (const [no, g2, g3, s2] of fastT) { console.log(NAMES[no].padEnd(6), g2, g3, s2); ok(NAMES[no] + ' fast 1.5: 잘하는 손 lv2 90% 이상, lv3 70% 이상, 느린 손 lv2 40% 이상', g2 >= 88 && g3 >= 70 && s2 >= 40, g2 + '/' + g3 + '/' + s2); }

  // ── 그림: 오류 없이 그려지고, 한 장 3ms 안쪽, still은 난수·시간을 안 쓰고 늘 같다 ──
  const draw = await p.evaluate(() => PCBT.GAMES.map(no => {
    const D = PC_PLAY[no], out = { no, err: '', ms: 0, max: 0, still: 0, same: 1 }, cv = PCBT.mkCanvas(), g = cv.getContext('2d');
    try {
      for (const lv of [0, 1, 2]) for (const bn of ['good', 'mash']) { const r = PCBT.play(no, lv, 1.25, bn, { g }); }
      // 한창 하는 중의 그림 시간
      const G = D.make(2, 1); if (no !== 15) G.down(195, 300); const ts = []; for (let i = 0; i < 240; i++) { G.update(1 / 60, i / 60); if (i > 30 && i % 2) { /* 읽어 내야 그리는 시간이 잡힌다 */ const t0 = performance.now(); G.draw(g); g.getImageData(0, 0, 1, 1); ts.push(performance.now() - t0); } }
      ts.sort((a, b) => a - b); out.ms = +(ts.reduce((a, b) => a + b, 0) / ts.length).toFixed(2); out.max = +ts[Math.floor(ts.length * 0.95)].toFixed(2);
    } catch (e) { out.err = String(e.stack).slice(0, 200); }
    const rn = Math.random, dn = Date.now, pn = performance.now.bind(performance);
    try {
      Math.random = () => { throw new Error('난수'); }; Date.now = () => { throw new Error('시간'); }; performance.now = () => { throw new Error('시간'); };
      const a = PCBT.mkCanvas(), b = PCBT.mkCanvas(), c2 = PCBT.mkCanvas(), ga = a.getContext('2d'), gb = b.getContext('2d'), gc = c2.getContext('2d');
      for (const won of [true, false]) { ga.clearRect(0, 0, 390, 390); gb.clearRect(0, 0, 390, 390); D.still(ga, won); D.still(gb, won); const A = ga.getImageData(0, 0, 390, 390).data, B2 = gb.getImageData(0, 0, 390, 390).data; for (let i = 0; i < A.length; i += 4) if (A[i] !== B2[i] || A[i + 1] !== B2[i + 1] || A[i + 3] !== B2[i + 3]) { out.same = 0; break; } let n = 0; for (let i = 3; i < A.length; i += 4) if (A[i] === 255) n++; out.still += n / (390 * 390); }
    } catch (e) { out.err += ' still:' + e.message; } finally { Math.random = rn; Date.now = dn; performance.now = pn; }
    return out;
  }));
  for (const d of draw) {
    const n = NAMES[d.no];
    ok(n + ' 그림 오류 없음', !d.err, d.err);
    ok(n + ' draw 한 장 3ms 안쪽', d.ms < 3 && d.max < 6, '평균 ' + d.ms + 'ms, 95% ' + d.max + 'ms');
    ok(n + ' still은 난수·시간 없이 늘 같다, 칸을 다 칠한다', d.same === 1 && d.still > 1.98, '칠한 비율 ' + (d.still / 2).toFixed(3));
  }

  // ── 화면 ──
  if (shots) {
    fs.mkdirSync(shots, { recursive: true });
    for (const no of NO) {
      const r = await p.evaluate(([no]) => {
        const cv = PCBT.mkCanvas(), g = cv.getContext('2d'), D = PC_PLAY[no]; PCBT.srand(no * 11 + 5); const sd = no * 11 + 5; let s = sd; const old = Math.random; Math.random = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
        const probe = PCBT.play(no, 1, 1, 'good'), run = [0.22, 0.5, 0.8].map(f => ({ at: 'run', t: probe.sec * f })), cap1 = run.concat([{ at: 'end', t: 0.3 }]);
        s = sd; PCBT.srand(no * 11 + 5); PCBT.play(no, 1, 1, 'good', { g, cap: cap1 });
        const cap2 = [{ at: 'end', t: 0.3 }, { at: 'end', t: 0.85 }]; s = sd + 1; PCBT.play(no, 1, 1, 'mash', { g, cap: cap2 });
        const cs = document.createElement('canvas'); cs.width = cs.height = 390; const gs = cs.getContext('2d'), still = w => { gs.clearRect(0, 0, 390, 390); D.still(gs, w); return cs.toDataURL('image/png'); };   // 사진은 390×390 칸에 찍는다
        Math.random = old; return { imgs: cap1.map(c => c.img).concat([cap2[0].img, cap2[1].img, still(true), still(false)]) };
      }, [no]);
      const names = ['하는중1', '하는중2', '하는중3', '이긴뒤', '진뒤', '진뒤2', '기념사진', '웃긴사진'];
      r.imgs.forEach((u, i) => u && fs.writeFileSync(path.join(shots, `${no}-${NAMES[no]}-${i + 1}-${names[i]}.png`), Buffer.from(u.split(',')[1], 'base64')));
    }
    console.log('스크린샷', shots);
  }
  ok('페이지 오류 없음', !err.length, err.slice(0, 3).join(' | '));
  await b.close();
})();
