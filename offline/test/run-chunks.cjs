// 지각이다!: 길 조각마다 (1) 느릴 때(270)·빠를 때(520) 안 다치고 지날 수 있는지, 욕심내면 점수가 더 나는지 찾는다. 최소가 1000000000이면 못 지나는 조각이다.
// (2) 앞을 다 아는 봇 말고, 보인 지 0.4초 뒤에야 움직이는 봇도 새 조각(20번부터)을 지나는지 본다. 느낌표를 못 보고 모습만 본 봇, 손이 어긋나는 봇도 잰다.
const { chromium, PAGE } = require('./lib.cjs'), bot = require('./run-bot.cjs');
(async () => {
  const b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage({ viewport: { width: 360, height: 780 } }), err = []; p.on('pageerror', e => err.push(e.stack.slice(0, 300)));
  await p.goto(PAGE); await p.evaluate(bot); const ok = (n, v, x) => console.log(v ? '통과' : '실패', n, x === undefined ? '' : x);
  // 조각마다: 시도한 계획을 조금씩 고치며 (안 다침, 점수) 최대·최소를 찾는다
  const r = await p.evaluate(() => {
    const out = []; start('run'); const N = game.test.chunks.length;
    const play = (k, v, plan) => {
      start('run'); cancelAnimationFrame(raf); const T = game.test; T.solo(k, v); const dur = T.chunks[k][2], lead = (W + 50 - 84) / v; let q = 0, cur = null, rel = 0; plan = [...plan].sort((a, b) => a.at - b.at);
      for (let tt = -0.7; tt < lead + dur + 0.05; tt += 1 / 60) { const n = tt - lead; if (cur && n >= rel) { game.up(); cur = null; } while (q < plan.length && n >= plan[q].at) { if (cur) game.up(); cur = plan[q]; rel = n + cur.len; cur.s ? T.slide(true) : T.jump(); q++; } step(1 / 60); }
      const s = T.st(); return { h: s.hits, p: s.pts };
    };
    const mk = d => ({ at: Math.random() * d - 0.1, len: Math.random() < 0.4 ? 0.05 : 0.1 + Math.random() * 0.4, s: Math.random() < 0.4 });
    for (let k = 0; k < N; k++) for (const v of [270, 520]) {
      const d = game.test.chunks[k][2]; let hi = -1, lo = 1e9;
      for (const sign of [1, -1]) for (let run = 0; run < 4; run++) {
        let best = [], bs = -1e9;
        for (let i = 0; i < 220; i++) {
          const c = best.map(x => ({ ...x })), m = Math.random(); if (m < 0.45 || !c.length) c.push(mk(d)); else if (m < 0.6) c.splice(Math.floor(Math.random() * c.length), 1); else { const x = c[Math.floor(Math.random() * c.length)]; x.at += (Math.random() - 0.5) * 0.2; x.len = Math.max(0.04, x.len + (Math.random() - 0.5) * 0.15); }
          const z = play(k, v, c), val = -z.h * 1000 + sign * z.p - c.length; if (val >= bs) { bs = val; best = c; } if (z.h === 0) { hi = Math.max(hi, z.p); lo = Math.min(lo, z.p); }
        }
      }
      out.push([k, v, lo, hi]);
    }
    state = 'menu'; return out;
  });
  for (const [k, v, lo, hi] of r) console.log(`${k}@${v} 안전 최소 ${lo} / 욕심 최대 ${hi}`);
  ok('모든 조각에 안 다치고 지나는 길이 있음', r.every(x => x[2] < 1e9)); ok('욕심내면 점수가 더 남', r.every(x => x[3] > x[2]));
  const V = [270, 350, 440, 520], q = await p.evaluate(V => { const n = game.test.chunks.length, f = (k, v, ...a) => { let c = 0; for (let i = 0; i < 50; i++) c += react(k, v, ...a) ? 0 : 1; return c * 2; }; return Array.from({ length: n - 20 }, (_, i) => [i + 20, ...V.map(v => [f(i + 20, v, 0.4, 0), f(i + 20, v, 0.4, 0.05), f(i + 20, v, 0.3, 0.05, true)])]); }, V);
  console.log('조각 | 빠르기 ' + V.join(', ') + '마다 안 다친 비율(%): 반응 0.4초 / 게다가 손이 0.05초 어긋남 / 느낌표를 못 보고 모습만 보고 0.3초');
  for (const [k, ...a] of q) console.log(k, '|', a.map(x => x.join(' / ')).join(' | '));
  ok('반응 0.4초 봇이 새 조각을 모두 지남', q.every(([, ...a]) => a.every(x => x[0] === 100)), q.filter(([, ...a]) => a.some(x => x[0] < 100)).map(x => x[0]).join(', '));
  ok('손이 어긋나도, 느낌표를 못 봐도 열에 아홉은 지남(빠르기 350부터)', q.every(([, ...a]) => a.slice(1).every(x => x[1] >= 88 && x[2] >= 84)));
  console.log('오류', err); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
