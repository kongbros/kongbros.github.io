// 지각이다!: 실수율이 다른 봇으로 20일과 무한 달리기를 돌려 난이도 곡선, 경주 승률, 띠 목표의 비율을 잰다. 판수는 RUNS로 바꾼다(기본 100).
const { chromium, PAGE } = require('./lib.cjs'), bot = require('./run-bot.cjs'), N = +process.env.RUNS || 100;
(async () => {
  const b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage({ viewport: { width: 360, height: 780 } }), err = []; p.on('pageerror', e => err.push(e.stack.slice(0, 400)));
  await p.goto(PAGE); await p.evaluate(bot);
  const ok = (n, v, x) => console.log(v ? '통과' : '실패', n, x === undefined ? '' : x), bad = [];
  console.log('판 | 실수 0% 성공 부딪힘 코인 점수 | 10% | 25% | 40% | 욕심 10%');
  for (let d = 0; d < 20; d++) {
    const r = await p.evaluate(([d, N]) => [[0], [0.1], [0.25], [0.4], [0.1, true]].map(([e, g]) => { const L = []; for (let i = 0; i < N; i++) { save.set('mercy', ''); L.push(go(d, e, g)); } const a = k => L.reduce((x, z) => x + z[k], 0) / N; return { win: Math.round(a('win') * 100), txt: Math.round(a('win') * 100) + '% ' + a('hits').toFixed(1) + ' ' + Math.round(a('ratio') * 100) + ' ' + Math.round(a('score')), race: L.filter(z => z.win && z.x.rival < z.x.goal).length }; }), [d, N]);
    console.log(String(d + 1).padStart(2), '|', r.map(x => x.txt).join(' | ')); if (r[0].win < 100) bad.push(d + 1 + '일째 ' + r[0].win + '%'); if (d > 14 && (r[1].win < 55 || r[1].win > 95)) bad.push(d + 1 + '일째 실수 10% 봇 ' + r[1].win + '%');
  }
  ok('실수 없으면 20일 모두 도착, 4주차는 실수 10%에서 60~90% 안팎', !bad.length, bad.join(', '));
  console.log(await p.evaluate(N => '경주 승률(도착한 판 가운데): ' + [[0], [0.1], [0.25], [0.1, true]].map(([e, g]) => { let a = 0, w = 0; for (let i = 0; i < N; i++) { save.set('mercy', ''); const r = go(7, e, g); if (r.win) { a++; if (r.R.x.say === RUN_DAYS[7].bye) w++; } } return (g ? '욕심 ' : '실수 ') + e * 100 + '% ' + Math.round(w / Math.max(1, a) * 100) + '%'; }).join(', '), N));
  console.log((await p.evaluate(N => {
    save.set('runbelt', JSON.stringify({ n: 7, d: 0 })); const K = [['0%', 0], ['10%', 0.1], ['25%', 0.25], ['욕심 10%', 0.1, true]], D = {}, out = [];
    for (const [k, e, g] of K) { const L = D[k] = []; for (let i = 0; i < N; i++) { const r = go(-1, e, g); L.push(Object.assign({ m: r.m, near: r.near, coin: game.test.st().coins, score: r.score, sec: r.sec }, r.x.did)); } const a = q => Math.round(L.reduce((s, z) => s + z[q], 0) / N); out.push('무한 ' + k + ': 점수 ' + a('score') + ' ' + a('m') + 'm ' + a('sec') + '초'); }
    out.push('띠 목표를 한 판에 이룰 비율(%) ' + K.map(k => k[0]).join(' / '));
    for (const B of RUN_BELTS) for (const g of B[2]) out.push('  ' + B[0] + ', ' + g[2] + ': ' + K.map(k => Math.round(D[k[0]].filter(z => z[g[0]] >= g[1]).length / N * 100)).join(' / '));
    return out;
  }, N)).join('\n'));
  console.log('오류', err); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
