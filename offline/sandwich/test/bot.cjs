// 봇이 단계마다 여러 판을 그림 없이 달린다. 실수율을 바꿔 별의 분포를 본다. PLAYWRIGHT=<경로> node test/bot.cjs [판 수]
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), path = require('path');
(async () => { const b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage({ viewport: { width: 390, height: 760 } }); p.on('pageerror', e => { console.log('오류', e.message); process.exitCode = 1; });
  await p.goto('file://' + path.join(__dirname, '../index.html')); const N = +process.argv[2] || 200;
  // 뒤의 셋: 늘 뛰기, 안 뛰기, 단골손님 판을 흠 없이
  for (const err of [0, .1, .25, .4, 'all', 'none', 'hard']) { const o = await p.evaluate(([N, err]) => { D.sound = false; const out = [];
    for (let s = 0; s < 6; s++) { let sum = 0, five = 0, pass = 0, time = 0; const why = {};
      for (let n = 0; n < N; n++) { start(s, err === 'hard'); const r = R; r.c = 0;
        // 칸을 0.3초 앞에서 보고 뛸지 정한다. 실수하면 반대로 한다
        while (mode === 'run' && r.t < 120) { for (const c of r.cols) if (!c.seen && (c.ob ? !c.hit : !c.used)) { const dt = (c.x - r.dist - PX - 8) / speed(r); if (dt < (c.ob ? .3 : .31)) { c.seen = 1; let j; if (c.ob) j = true; else { const L = view(r), S = ST[s], good = k => k === 'milk' ? r.heat > HOT : k === 'chili' ? r.heat < HOT : !JUNK.includes(k) && !(S.order && k !== L.next) && !(S.alt && k === L.ing[L.ing.length - 1]); const hi = c.items.find(i => i.hi), lo = c.items.find(i => !i.hi); j = hi && good(hi.k) ? true : lo && good(lo.k) ? false : !!lo; } if (err === 'all' || err === 'none') j = err === 'all'; else if (Math.random() < err) j = !j; if (j) jump(); } } step(r, 1 / 80); }
        const G = F.G; sum += G.stars; five += G.stars === 5; pass += G.stars >= 3; time += r.t; if (G.stars < 5) { const w = `${G.n}/${G.ok ? 'o' : 'x'}/${G.junk}`; why[w] = (why[w] || 0) + 1; } }
      out.push(`${ST[s].food} 평균 ${(sum / N).toFixed(2)} 다섯 ${Math.round(five / N * 100)}% 통과 ${Math.round(pass / N * 100)}% ${(time / N).toFixed(0)}초` + (err && err !== 'hard' ? '' : ' ' + JSON.stringify(why))); }
    D.best.fill(0); D.fails.fill(0); D.crown.fill(0); D.book = {}; return out; }, [N, err]); console.log(`${err >= 0 ? '실수 ' + err * 100 + '%' : err}\n  ` + o.join('\n  ')); }
  await b.close(); })();
