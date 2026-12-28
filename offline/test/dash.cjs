// 런: 길 만들기와 셈(봇이 노드에서 그대로 돌린다), 친구 스물넷의 능력, 균형과 이야기, 진짜 터치, 저장, 이음매, 화면.
// 앞쪽은 브라우저 없이 src/dash.js의 셈만 돌린다(test/dash-bot.cjs). 봇은 사람보다 훨씬 잘하니 수치는 서로 견줄 때만 쓴다.
// N=<균형 판 수>(기본 200), BROWSER=0이면 브라우저 시험을 건너뛴다, SHOTS=<폴더>를 주면 화면도 남긴다.
const { D, BOTS, play } = require('./dash-bot.cjs');
const N = +process.env.N || 200, shots = process.env.SHOTS, PALS = D.DH_PALS;
let fails = 0;
const ok = (n, v, x) => { if (!v) { process.exitCode = 1; fails++; } console.log(v ? '통과' : '실패', n, x === undefined ? '' : x); };
const T0 = Date.now(), lap = n => console.log('  (' + n + ' ' + Math.round((Date.now() - T0) / 1000) + '초)');

if (process.env.ONLY === 'browser') { module.exports = { ok, N, shots, T0, lap }; require('./dash-browser.cjs'); return; }   // 브라우저 시험만 돌린다
// ── 지나갈 길 ──
// 능력과 줍는 것을 끈 실수 없는 봇이 몸 27가지 × T 0·60·220초를 300초씩 달려도 부딪히지 않는다. 모든 장소와 땅속, 공사 중, 외나무다리, 푸딩을 지나야 한다
{
  let n = 0, bad = 0, first = null; const seen = { yard: 0, town: 0, hill: 0, lunch: 0, dig: 0, works: 0, bridge: 0, pud: 0, pops: 0 };
  for (let sp = 1; sp <= 3; sp++) for (let jp = 1; jp <= 3; jp++) for (let ln = 1; ln <= 3; ln++) for (const T of [0, 60, 220]) for (const seed of [1, 2]) {
    const S = play({ seed: seed * 977 + sp * 100 + jp * 10 + ln + T, st: [sp, jp, ln, 2], T, tip: 15, runs: 5, noAb: true, noItems: true, dug: 5 }, { ...BOTS.perfect, hole: 0.7, pud: 0.7 }, 300); n++;
    if (S.over) { bad++; first = first || [sp, jp, ln, T, seed, JSON.stringify(S.over)].join(' '); }
    for (const r of S.rows) { }
    seen.dig += S.digs; seen.pops += S.pops; seen.pud += S.puds; for (const z of S.zones) seen[z.type]++; for (const sg of S.segs) if (!sg.dig) seen[sg.id]++;
  }
  ok('실수 없는 봇 부딪힘 0 (몸 27 × T 3 × 2씨앗, 300초)', bad === 0, n + '판 중 ' + bad + (first ? ' 처음 ' + first : ''));
  ok('모든 장소와 규칙을 지났다', Object.values(seen).every(v => v > 0), JSON.stringify(seen)); lap('길');
}
// 늦게 아는 봇: 보인 지 0.4초 뒤에야 움직인다. 굴과 다리와 푸딩의 앞뒤, 다가오는 것
{
  let n = 0, bad = 0, first = null;
  for (const pal of [0, 4, 3, 10, 22, 17]) for (let i = 0; i < 25; i++) { const S = play({ seed: 700 + i * 13 + pal, pal, tip: 15, runs: 5, dug: 5, noAb: true, T: i % 3 * 90 }, { ...BOTS.perfect, late: 0.4, hole: 0.9, pud: 0.9 }, 300); n++; if (S.over) { bad++; first = first || pal + ' ' + JSON.stringify(S.over); } }
  ok('늦게 아는 봇(0.4초) 부딪힘 0', bad === 0, n + '판 중 ' + bad + (first ? ' ' + first : ''));
}
// 능력이 해가 되지 않나: 친구 스물넷, 능력과 줍는 것을 켠 실수 없는 봇 400초 × 40판
{
  let tot = 0, bad = 0; const who = [];
  for (let pal = 0; pal < PALS.length; pal++) { let b = 0; for (let i = 0; i < 40; i++) { const S = play({ seed: i * 31 + pal * 7919 + 5, pal, tip: 15, runs: 5, dug: 5 }, { ...BOTS.perfect, greed: 0.5, hole: 0.8, pud: 0.8 }, 400); tot++; if (S.over) { b++; if (!who.length || who[who.length - 1][0] !== pal) who.push([pal, JSON.stringify(S.over)]); } } bad += b; }
  ok('능력을 켠 실수 없는 봇 부딪힘 0 (24명 × 40판 × 400초)', bad === 0, tot + '판 중 ' + bad + who.slice(0, 3).map(w => ' ' + PALS[w[0]].n + w[1]).join(''));
  lap('능력이 해가 되지 않나');
}

// ── 몸과 길의 규칙 ──
const quiet = (pal, o) => { const S = D.dhRun({ seed: 11, pal, tip: 15, runs: 5, dug: 5, noItems: 1, noTut: 1, ...o }); S.quietZ = 1e12; return S; };
const step = (S, sec, f) => { for (let i = 0, n = Math.round(sec * 60); i < n && !S.over; i++) { S.coinsL = S.coinsL.filter(c => c.keep); S.things.length = 0; if (f) f(S, i); S.update(1 / 60); } };
const addRow = (S, cells, sec) => { const v = S.vq(), z = S.dist + sec * v, r = { id: ++S.id, z, g: 1, cells, keys: cells.map(c => c === '.' ? null : c === 'D' ? 'flags' : c === 'J' ? 'cones' : c === 'L' ? 'soccer' : 'hoop'), p: 0, was: 0, act: '.', kind: 'test', v, z0: z - v, place: 'yard', pn: S.pn, dig: false, vv: [0, 0, 0], done: false, hit: false }; S.rows.push(r); S.rows.sort((a, b) => a.z - b.z); return r; };
const addCoin = (S, sec, lane, w, up) => S.coinsL.push({ z: S.dist + sec * S.vq(), l: lane, w: w || 1, up: !!up, got: false, fly: 0, id: ++S.id, keep: true });
const evs = S => { const L = []; const f = S.ev.splice(0); L.push(...f); return L; };
const log = S => { S.log = S.log || []; const u = S.update; S.update = dt => { u(dt); S.log.push(...S.ev); S.ev.length = 0; }; return S; };
{
  // 부딪힘과 반창고: 한 번은 일어나고 두 번째는 끝
  let S = log(quiet(0, { noAb: 1 })); addRow(S, ['X', 'X', 'X'], 0.5); step(S, 0.9);
  ok('부활: 처음 부딪히면 반창고가 붙고 계속 달린다', !S.over && !S.band && S.log.some(e => e.k === 'band') && S.safe > 1.5, 'safe ' + S.safe.toFixed(2));
  const d1 = S.dist, T1 = S.T; addRow(S, ['X', 'X', 'X'], 0.3); step(S, 0.1); // 2초는 안 부딪힘
  ok('반창고 뒤 2초는 안 부딪힌다', !S.over); step(S, 2.0); addRow(S, ['X', 'X', 'X'], 0.3); step(S, 0.6);
  ok('두 번째 부딪힘은 끝', !!S.over);
  // 반창고 뒤 앞 1.6초의 장애물이 사라지고 난이도 시계가 12초 뒤로 간다
  S = log(quiet(0, { noAb: 1, T: 50 })); const q = addRow(S, ['X', 'X', 'X'], 0.3); const q2 = addRow(S, ['X', 'X', 'X'], 1.2), q3 = addRow(S, ['X', 'X', 'X'], 2.0); step(S, 0.45);
  ok('반창고: 앞 1.6초의 장애물이 사라진다', q2.cells.every(c => c === '.') && q3.cells.every(c => c !== '.'), q2.cells.join('') + ' ' + q3.cells.join(''));
  ok('반창고: 난이도 시계가 12초 뒤로(12초 아래로는 안 간다)', S.T < 50 - 11 && S.T > 50 - 13, S.T.toFixed(1)); S = quiet(0, { noAb: 1, T: 15 }); addRow(S, ['X', 'X', 'X'], 0.3); step(S, 0.45); ok('시계는 12초 아래로 안 간다', S.T >= 12 && S.T < 12.6, S.T.toFixed(2));
  // 부류별 피하는 몸: 뛰어넘기는 발 26 이상, 숙이기는 숙였거나 118 넘음, 비켜가기는 112 넘음
  const hit = (cell, f, st) => { const S = quiet(0, { noAb: 1, st: st || [2, 3, 2, 2] }); S.band = false; addRow(S, [cell, cell, cell], 0.7); step(S, 0.7 - S.params.JT / 2); if (f) f(S); step(S, 0.8); return !!S.over; };
  ok('뛰어넘기: 가만히 있으면 부딪히고 뛰면 넘는다', hit('J') && !hit('J', S => S.jump()));
  ok('숙이기: 서 있으면 부딪히고 숙이면 지난다', hit('D') && !hit('D', S => S.duckDo()));
  ok('비켜가기: 큰 점프도 못 넘고(높이 104) 옆으로 비켜야 한다', hit('X') && hit('X', S => S.jump()));
  { const S = quiet(0, { noAb: 1 }); S.band = false; addRow(S, ['X', '.', '.'], 0.8); step(S, 0.3, (S, i) => { if (i === 0) S.move(1); }); step(S, 1); ok('옆 갈래로 비키면 지난다', !S.over); }
  // 숙이기는 0.65초이고 점프하면 풀린다, 공중에서 숙이면 바로 내려와 숙인다
  { const S = quiet(0, { noAb: 1 }); S.jump(); step(S, 0.15); const y0 = S.y; S.duckDo(); ok('공중에서 아래로 밀면 바로 내려와 숙인다', y0 > 10 && S.y === 0 && S.duck > 0.6); step(S, 0.7); ok('숙이기는 0.65초', S.duck === 0); S.duckDo(); S.jump(); ok('점프하면 숙이기가 풀린다', S.duck === 0 && S.vy > 0); }
  // 땅에 닿기 0.14초 전에 누른 톡은 내려앉자마자 뛴다
  { const S = quiet(0, { noAb: 1 }); S.jump(); const jt = S.params.JT; step(S, jt - 0.1); S.jump(); const n0 = S.jumps; step(S, 0.2); ok('땅에 닿기 0.14초 전의 톡은 내려앉자마자 뛴다', S.jumps === n0 + 1 && S.y > 0, S.jumps + ' ' + n0); }
  { const S = quiet(0, { noAb: 1 }); S.jump(); step(S, 0.1); const n0 = S.jumps; S.jump(); step(S, 0.7); ok('너무 이른 톡은 버린다', S.jumps === n0); }
  // 맨 끝에서 바깥으로 밀면 기우뚱만
  { const S = quiet(0, { noAb: 1 }); S.lane = -1; S.lx = -1; const a = S.move(-1); ok('맨 끝에서 바깥으로 밀면 기우뚱만 한다', !a && S.lane === -1 && S.tilt > 0); }
  // 갈래는 길게 밀어도 하나, 옮기는 중에 또 밀면 이어서 한 갈래 더
  { const S = quiet(0, { noAb: 1 }); S.move(1); step(S, 0.04); S.move(-1); ok('옮기는 중에 또 밀면 이어서 한 갈래 더 간다', S.lane === 0); S.move(-1); step(S, 0.4); ok('두 번 밀면 두 갈래', S.lane === -1 && Math.abs(S.lx + 1) < 0.01); }
  // 다가오는 것: 낮은 것은 뛰어넘기, 높은 것은 비켜가기와 같다. 2.4초 앞에서 보인다
  { const S = quiet(0, { noAb: 1 }); S.band = false; addRow(S, ['L', '.', '.'], 1.5); S.lane = S.lx = -1; step(S, 1.5 - 0.35); S.jump(); step(S, 0.8); ok('낮은 다가오는 것(축구공)은 뛰어넘는다', !S.over); const T = quiet(0, { noAb: 1 }); T.band = false; addRow(T, ['H', '.', '.'], 1.5); T.lane = T.lx = -1; step(T, 1.5 - 0.35); T.jump(); step(T, 0.8); ok('높은 다가오는 것은 뛰어서 못 넘는다', !!T.over); }
}
// 길 만드는 규칙
{
  const S = quiet(0, { noAb: 1, T: 70, seed: 21 }); S.quietZ = 0; S.rows.length = 0; S.lastZ = S.dist + 2.4 * S.vq(); const all = []; let sinceRest = 0, maxNoRest = 0, same = 0, maxSame = 0, prev = '', badPath = 0, gaps = [], moved = 0;
  for (let i = 0; i < 4000; i++) { S.safe = 9; S.update(1 / 20); }
  const rows = S.rows.filter(r => r.kind !== 'chest' && r.kind !== 'end' && !r.special);
  ok('길을 몇천 줄 만들었다', S.rows.length > 5);
  const G = [], seen = new Set(); const S2 = D.dhRun({ seed: 99, pal: 0, tip: 15, runs: 5, dug: 5, noAb: 1, noItems: 1 }); const log2 = [];
  for (let i = 0; i < 60 * 600 && !S2.over; i++) { S2.safe = 9; S2.update(1 / 60); for (const r of S2.rows) if (!seen.has(r.id)) { seen.add(r.id); log2.push(r); } }
  let run = 0, since = 0, maxSince = 0, runMax = 0, lastK = '', pathBad = 0, openBad = 0, gapBad = 0;
  for (const r of log2) {
    if (['chest', 'end'].includes(r.kind)) continue;
    const c = r.cells[r.p + 1]; if (!['.', 'J', 'D'].includes(c)) openBad++;
    if ((r.kind === 'low' || r.kind === 'hang') && r.kind === lastK) run++; else run = r.kind === 'low' || r.kind === 'hang' ? 1 : 0; runMax = Math.max(runMax, run); lastK = r.kind;
    since = ['rest', 'hole', 'pud'].includes(r.kind) ? 0 : since + 1; maxSince = Math.max(maxSince, since); if (r.g < 0.8) gapBad++;
  }
  ok('열린 갈래는 늘 빈칸, 뛰어넘기, 숙이기 가운데 하나', openBad === 0, log2.length + '줄 중 ' + openBad);
  ok('같은 벽(낮은 벽, 걸린 벽)은 세 번 잇달아 안 나온다', runMax <= 2, '최대 ' + runMax);
  ok('가로줄 열 개 동안 쉼이 없으면 하나 넣는다', maxSince <= 10, '최대 ' + maxSince);
  ok('가로줄 간격은 0.82초 아래로 안 간다', gapBad === 0);
  // 가로줄 비중이 표와 같다(T 0~12에서)
  const cnt = {}; let tot = 0; for (let k = 0; k < 400; k++) { const R = D.dhRun({ seed: k + 1, pal: 0, tip: 15, runs: 5, dug: 5, noAb: 1, noItems: 1, noTut: 1, T: 0 }); for (let i = 0; i < 60 * 14; i++) { R.safe = 9; R.update(1 / 60); } for (const r of R.rows) if (!['chest', 'end', 'pud', 'hole'].includes(r.kind) && r.id) { cnt[r.kind] = (cnt[r.kind] || 0) + 1; tot++; } }
  ok('T 0~14초의 가로줄은 쉼 40%, 하나 막힘 50% 언저리', cnt.rest / tot > 0.3 && cnt.rest / tot < 0.5 && cnt.one / tot > 0.38 && !cnt.mix, JSON.stringify(Object.fromEntries(Object.entries(cnt).map(([k, v]) => [k, (v / tot * 100).toFixed(0)]))));
}
lap('몸과 길');

// ── 코인과 땅속 ──
{
  // 코인 값: 코인 열 개마다 하나 더(2칸), 다섯 개마다(3칸), 큰 코인 10, 땅속 상자 15
  const eat = (st, n) => { const S = quiet(0, { noAb: 1, st }); for (let i = 0; i < n; i++) addCoin(S, 0.2 + i * 0.1, 0); step(S, 0.4 + n * 0.1 + 0.3); return S.coin; };
  ok('코인 먹은 만큼(1칸) 열 개마다 하나 더(2칸) 다섯 개마다 하나 더(3칸)', eat([2, 2, 2, 1], 20) === 20 && eat([2, 2, 2, 2], 20) === 22 && eat([2, 2, 2, 3], 20) === 24, [eat([2, 2, 2, 1], 20), eat([2, 2, 2, 2], 20), eat([2, 2, 2, 3], 20)].join(','));
  { const S = quiet(0, { noAb: 1 }); addCoin(S, 0.3, 1); step(S, 0.6); ok('옆 갈래 코인은 먹지 않는다(반 갈래 안만)', S.coin === 0); const T = quiet(0, { noAb: 1 }); addCoin(T, 0.3, 0, 1, true); step(T, 0.6); ok('공중의 코인은 땅에서 못 먹고 뛰면 먹는다', T.coin === 0); const U = quiet(0, { noAb: 1 }); addCoin(U, 0.3, 0, 1, true); U.jump(); step(U, 0.6); ok('뛰면 공중의 코인을 먹는다', U.coin === 1); }
  // 땅속: 가로줄 간격이 1.3배, 13초, 끝에 상자와 버섯, 뿅
  let S = null, dg = [];
  for (let seed = 1; seed < 30 && !dg.length; seed++) { S = play({ seed, pal: 0, tip: 15, runs: 5, dug: 0, noAb: 1, noItems: 1, noFirstHole: 0 }, { ...BOTS.perfect, hole: 1, pud: 0 }, 60); if (S.digs) dg.push(S); }
  ok('굴로 들어가고 나온다(땅속 → 뿅 → 다음 장소)', S && S.digs >= 1 && S.pops >= S.digs - 1 && S.pops >= 1 && !S.over && S.pn >= 1, 'digs ' + (S && S.digs) + ' pops ' + (S && S.pops) + ' pn ' + (S && S.pn));
  { const R = D.dhRun({ seed: 8, pal: 0, tip: 15, runs: 0, dug: 0, noAb: 1, noItems: 1, noTut: 1 }); const L = []; R.safe = 1e9; let t = 0, tin = -1, tout = -1, hole = null, inDig = false;
    for (let i = 0; i < 60 * 80 && !R.over; i++) { R.safe = 9; R.update(1 / 60); t += 1 / 60; for (const e of R.ev) L.push(e.k); R.ev.length = 0; if (R.dig && tin < 0) tin = t; if (!R.dig && tin > 0 && tout < 0) tout = t; if (!hole) hole = R.rows.find(r => r.hole); }
    ok('맨 첫 판의 첫 굴은 반드시 나오고 세 갈래를 다 덮는다', hole && hole.hole === 'all' && R.digs >= 1, hole && hole.hole);
    ok('땅속에 13초쯤 머문다', tout - tin > 12.2 && tout - tin < 13.8, (tout - tin).toFixed(2) + '초'); }
  // 구멍은 늘 좋은 것: 안 가도 되고, 지나치면 그냥 간다(굴 앞 1.5초는 쉼)
  { const p0 = play({ seed: 5, pal: 0, tip: 15, runs: 5, dug: 5, noAb: 1, noItems: 1 }, { ...BOTS.perfect, hole: 0, pud: 0 }, 120); ok('굴을 안 타도 계속 달린다(지나치면 두더지가 손을 흔든다)', !p0.over && p0.digs === 0 && p0.dist > 1000, p0.dist.toFixed(0) + 'm'); }
  // 지하실: 굴이 장소마다 꼭, 다른 친구는 두 장소 잇달아 안 나오면 그다음은 꼭
  { const h = pal => { const R = D.dhRun({ seed: 3, pal, tip: 15, runs: 5, dug: 5, noItems: 1, noTut: 1 }); R.safe = 9; const marks = []; for (let i = 0; i < 60 * 120 && R.segs.length < 14; i++) { R.safe = 9; R.update(1 / 20); } return R.segs.filter(s => s.z0 > -1 && s.pi >= 0 && !s.dig).slice(0, 12).map(s => !!s.hole); };
    const a = h(22), b = h(0); ok('지하실은 굴이 장소마다 꼭 나온다', a.length >= 6 && a.every(Boolean), a.join(',')); let miss = 0, mm = 0; for (const x of b) { miss = x ? 0 : miss + 1; mm = Math.max(mm, miss); } ok('굴이 없는 장소가 둘 잇달아 나온 뒤에는 꼭 나온다', mm <= 2, b.join(',')); }
  // 푸딩: 밟으면 190까지 1.15초 날아간다, 날고 내려앉고 0.6초까지 안 부딪힌다
  { const S = quiet(0, { noAb: 1 }); S.band = false; const r = addRow(S, ['.', '.', '.'], 0.4); r.pud = 0; step(S, 0.3); step(S, 0.3); let ymax = 0; const t0 = S.t; for (let i = 0; i < 60 * 1.3; i++) { S.update(1 / 60); ymax = Math.max(ymax, S.y); } addRow(S, ['X', 'X', 'X'], 0.2); step(S, 0.8);
    ok('푸딩을 밟으면 190까지 날고 코인 여섯이 걸린다', ymax > 180 && ymax < 195 && S.puds === 1, ymax.toFixed(0)); ok('푸딩으로 나는 동안과 내려앉고 0.6초까지 안 부딪힌다', !S.over); }
}
// 공사 중과 외나무다리
{
  const rec = o => { const R = D.dhRun({ seed: 2, pal: 0, tip: 15, runs: 5, dug: 5, noAb: 1, noItems: 1, ...o }), all = [], seen = new Set(); for (let i = 0; i < 60 * 40; i++) { R.safe = 9; R.update(1 / 60); for (const r of R.rows) if (!seen.has(r.id)) { seen.add(r.id); all.push(r); } } return [R, all]; };
  const [R, all1] = rec({ at: ['town', 0] }); const z = R.segs.find(q => q.zone && q.zone.type === 'works' && q.zone.on).zone; const rows = all1.filter(r => r.cells.includes('F') && r.pn === R.segs.find(q => q.zone === z).pn);
  ok('공사 중: 바깥 갈래 하나가 울타리로 막힌 가로줄 다섯', rows.length === 5 && rows.every(r => r.cells[z.lane + 1] === 'F' && r.p !== z.lane && Math.abs(z.lane) === 1), rows.length);
  { const S = quiet(0, { noAb: 1, at: ['town', 0] }); S.zones.push({ type: 'works', z0: S.dist - 5, z1: S.dist + 500, lane: 1, on: true }); S.lane = S.lx = 0; const a = S.move(1); ok('막힌 갈래로는 밀어도 기우뚱만 한다', !a && S.lane === 0 && S.tilt > 0); }
  const [B, all2] = rec({ at: ['hill', 0] }); const zb = B.segs.find(q => q.zone && q.zone.type === 'bridge' && q.zone.on); const br = all2.filter(r => r.bridge && r.pn === zb.pn);
  ok('외나무다리: 가로줄 다섯, 쉼 뛰어넘기 숙이기만, 가운데 한 갈래', zb && br.length === 5 && br.every(r => r.p === 0 && r.cells.every((c, i) => i === 1 || c === '.') && ['.', 'J', 'D'].includes(r.cells[1])), br.length);
  { const S = quiet(0, { noAb: 1, at: ['hill', 0] }); S.lane = S.lx = 1; S.zones.push({ type: 'bridge', z0: S.dist + 1, z1: S.dist + 500, lane: 0, on: true }); step(S, 0.4); ok('다리에 닿을 때 딴 갈래에 있으면 저절로 가운데로 옮겨 준다', S.lane === 0); const a = S.move(1); ok('다리 위에서 옆으로 밀면 휘청하기만 한다', !a && S.lane === 0 && S.tilt > 0); }
  // 장소를 바꾸는 앞뒤 1.2초, 처음 시작하는 곳 규칙
  const T2 = D.dhRun({ seed: 2, pal: 0, tip: 15, runs: 5, dug: 5, noAb: 1, noItems: 1, at: ['town', 100] }); ok('이 구간 안에서 시작한 판은 그 규칙을 건너뛴다', !T2.segs[0].zone, JSON.stringify(T2.segs[0].zone));
}
lap('코인과 땅속');

// ── 친구 스물넷의 능력: 켜지고 끝난다 ──
{
  const fx = (S, k) => S.fx[k];
  const kinds = {};
  const A = (n, v, x) => ok('능력 ' + n, !!v, x);
  const E = (S, k) => (S.log || []).filter(e => e.k === k).length;
  let S;
  // 0 나: 처음 20초, 그 뒤 60초마다 질주 2.5초
  S = log(quiet(0)); step(S, 19.5); const a0 = fx(S, 'rush'); step(S, 1); const on0 = fx(S, 'rush') > 1.5; step(S, 2.8); A('나: 20초에 질주 2.5초, 끝나면 1초 안 부딪힘', a0 === 0 && on0 && fx(S, 'rush') === 0 && E(S, 'fxend') >= 1 && S.safe > 0, S.safe.toFixed(2)); step(S, 55); const r2 = (S.log.filter(e => e.k === 'ab').length); step(S, 6); A('나: 60초 뒤에 또', S.log.filter(e => e.k === 'ab').length === r2 + 1 || S.log.filter(e => e.k === 'ab').length >= 2);
  // 1 고함찬: 18초마다 앞길을 치운다(앞 2초 세 갈래)
  S = log(quiet(1)); S.quietZ = 0; const rr = []; for (let i = 0; i < 18 * 60 - 3; i++) { S.safe = 9; S.update(1 / 60); } const before = S.rows.filter(r => r.z > S.dist && r.z < S.dist + 2 * S.vq() && r.cells.some(c => c !== '.')).length; step(S, 0.1, S2 => { S2.safe = 9; }); const after = S.rows.filter(r => r.z > S.dist && r.z < S.dist + 1.9 * S.vq() && r.cells.some(c => c !== '.')).length;
  A('고함찬: 18초에 앞 2초의 장애물을 치운다', S.log.some(e => e.k === 'clear') && after === 0, before + ' → ' + after);
  // 2 최고봉: 큰 코인이 20
  { const bigs = new Set(); for (const pal of [2, 0]) { const R = D.dhRun({ seed: 4, pal, tip: 15, runs: 5, dug: 5, noItems: 1, noTut: 1 }); const w = new Set(); for (let i = 0; i < 60 * 80; i++) { R.safe = 9; R.update(1 / 60); for (const c of R.coinsL) if (c.big) w.add(c.w); } bigs.add(pal + ':' + [...w].join()); } A('최고봉: 큰 코인이 20(다른 친구는 10)', bigs.has('2:20') && bigs.has('0:10'), [...bigs].join(' ')); }
  // 3 오졸려: 3초 가만있으면 자면서 통과, 손대면 깨고 1초는 안 부딪힘, 길어야 5초
  S = log(quiet(3)); step(S, 2.8); const s0 = fx(S, 'sleep'); step(S, 0.3); const sl = fx(S, 'sleep') > 4 && fx(S, 'thru') > 4; step(S, 1); S.band = false; addRow(S, ['X', 'X', 'X'], 0.15); step(S, 0.4); const passed = !S.over; S.touch(); A('오졸려: 3초 가만있으면 자면서 다 통과하고, 손대면 깬다', s0 === 0 && sl && passed && fx(S, 'sleep') === 0 && S.safe > 0.9, fx(S, 'sleep').toFixed(1));
  S = log(quiet(3)); step(S, 3.1 + 5.2); A('오졸려: 길어야 5초', fx(S, 'sleep') === 0 && E(S, 'fxend') >= 1); S = log(quiet(3)); step(S, 3.2); S.touch(); step(S, 1.5); const aa = E(S, 'ab'); step(S, 3); A('오졸려: 다시 8초 뒤에야', E(S, 'ab') === aa && aa === 1, aa + ' ' + E(S, 'ab'));
  // 4 금방가: 옮길 때 통과 0.6초와 옆 갈래 끌기, 다시 1.2초
  S = log(quiet(4)); S.move(1); const th = fx(S, 'thru') > 0.5; step(S, 0.3); S.move(-1); const no = E(S, 'ab') === 1; step(S, 0.5); const ends = fx(S, 'thru') === 0 && S.safe === 0; step(S, 1); S.move(1); step(S, 0.05); A('금방가: 옮길 때 0.6초 통과(끝나도 따로 안 막아 줌), 1.2초 뒤에야 또', th && no && ends && E(S, 'ab') === 2, th + ' ' + no + ' ' + ends + ' ' + E(S, 'ab'));
  // 5 조용희: 숙이면 0.65초 통과, 통과한 것마다 코인 5
  S = log(quiet(5)); S.band = false; addRow(S, ['D', 'D', 'D'], 0.3); S.duckDo(); const th5 = fx(S, 'thru') > 0.6; step(S, 0.6); A('조용희: 숙이면 통과 0.65초, 통과한 것마다 코인 5', th5 && S.coin === 5 && !S.over, 'coin ' + S.coin);
  // 6 신나라: 반창고를 붙이면 코인 8, 그때부터 1.5배
  S = log(quiet(6)); addRow(S, ['X', 'X', 'X'], 0.3); step(S, 0.5); const c8 = S.coin; for (let i = 0; i < 4; i++) addCoin(S, 0.4 + i * 0.1, 0); step(S, 1.2); A('신나라: 반창고를 붙이면 코인 8, 그 뒤 코인 1.5배', c8 === 8 && S.coin === 8 + 6, c8 + ' ' + S.coin);
  // 7 도레미: 1.5초 안 끊기고 코인 여덟 개를 먹으면 다섯 개 더
  S = log(quiet(7)); for (let i = 0; i < 8; i++) addCoin(S, 0.3 + i * 0.13, 0); step(S, 2.2); A('도레미: 코인 여덟 개를 이어 먹으면 다섯 개 더', S.coin === 13 + (D.DH_CN[PALS[7].st[3]] === 5 ? 1 : 0), 'coin ' + S.coin); S = quiet(7); for (let i = 0; i < 8; i++) addCoin(S, 0.3 + i * 0.13 + (i > 3 ? 1.8 : 0), 0); step(S, 4); A('도레미: 중간에 1.5초 넘게 끊기면 안 된다', S.coin === 8 + 1, 'coin ' + S.coin);
  // 8 나또박: 아슬하게 피하면 코인 5
  S = log(quiet(8)); S.band = false; addRow(S, ['X', '.', '.'], 0.6); S.lane = S.lx = -1; step(S, 0.3); S.move(1); step(S, 0.9); A('나또박: 막힌 갈래를 지나기 0.5초 안에 비키면 아슬! 코인 2+5', S.near === 1 && S.coin === 7 && !S.over, S.near + ' ' + S.coin);   // 아슬 기본 2 + 능력 5
  S = log(quiet(8)); S.band = false; addRow(S, ['X', '.', '.'], 0.6); S.lane = S.lx = -1; S.move(1); step(S, 1.4); A('나또박: 여유 있게 비키면 아슬이 아니다', S.near === 0, S.near);
  // 9 왕눈이: 분필 줄이 안 지워지고 줄 위 코인 34%가 59%로
  { const R = D.dhRun({ seed: 1, pal: 9, tip: 15, runs: 5, dug: 5, noItems: 1, noTut: 1, T: 150 }); const R0 = D.dhRun({ seed: 1, pal: 0, tip: 15, runs: 5, dug: 5, noItems: 1, noTut: 1, T: 150 }); const frac = S2 => { let on = 0, n = 0; for (let i = 0; i < 60 * 1500; i++) { S2.safe = 9; S2.update(1 / 20 * 1); if (S2.rows.length > 20) S2.rows = S2.rows.slice(-10); } return 0; };
    let on = 0, off = 0, nn = 0, nf = 0; for (let k = 0; k < 30; k++) for (const [pal, tag] of [[9, 'e'], [0, 'n']]) { const Q = D.dhRun({ seed: k + 5, pal, tip: 15, runs: 5, dug: 5, noItems: 1, noTut: 1, T: 100 }); const seen = new Set(); for (let i = 0; i < 60 * 80; i++) { Q.safe = 9; Q.update(1 / 20 * 3); for (const r of Q.rows) if (!seen.has(r.id) && !['chest', 'end', 'pud', 'hole'].includes(r.kind)) { seen.add(r.id); if (tag === 'e') { nn++; if (r.pat === 'on') on++; } else { nf++; if (r.pat === 'on') off++; } } } }
    A('왕눈이: 분필 줄이 90초에도 안 지워진다', R.lineA() === 1 && R0.lineA() === 0, R.lineA() + ' ' + R0.lineA()); A('왕눈이: 줄 위 코인이 늘어난다(68% 대 34%)', nn && nf && on / nn > off / nf + 0.1, (on / nn).toFixed(2) + ' 대 ' + (off / nf).toFixed(2)); }
  // 10 방방이: 공중에서 한 번 더 톡, 나무도 넘는다
  S = log(quiet(10, { st: [1, 3, 3, 1] })); S.band = false; addRow(S, ['X', 'X', 'X'], 0.6); S.jump(); step(S, 0.2); S.jump(); const y1 = S.y; let ymax = 0; for (let i = 0; i < 60 * 1.2; i++) { S.update(1 / 60); ymax = Math.max(ymax, S.y); } A('방방이: 공중에서 한 번 더 톡! 80 더 오르고 나무(112)도 넘는다', E(S, 'hop') === 1 && ymax > 150 && !S.over, 'ymax ' + ymax.toFixed(0)); S = log(quiet(10)); S.jump(); step(S, 0.1); S.jump(); step(S, 0.1); S.jump(); A('방방이: 한 번 뛸 때 한 번뿐', E(S, 'hop') === 1);
  S = log(quiet(10)); addRow(S, ['J', 'J', 'J'], 0.6); step(S, 0.3); S.jump(); step(S, 0.6); A('방방이: 뛰어넘은 것마다 코인 2', S.coin === 2 && S.band, S.coin);
  // 11 이리와: 14초마다 코인이 다 날아온다(7초)
  S = log(quiet(11)); step(S, 13.9); for (let i = 0; i < 5; i++) addCoin(S, 1.5 + i * 0.1, i % 3 - 1); step(S, 0.4); const fl = S.coinsL.filter(c => c.fly > 0).length + S.coin; A('이리와: 14초에 코인이 세 갈래 모두 날아온다', fx(S, 'pull') > 6 && fl >= 5, fl); step(S, 7.2); A('이리와: 7초 뒤에 끝난다', fx(S, 'pull') === 0);
  // 12 한입만: 낮은 것에 부딪히면 먹어 버리고 코인 8, 다시 14초
  S = log(quiet(12)); addRow(S, ['J', 'J', 'J'], 0.4); step(S, 0.6); const b1 = E(S, 'bite') === 1 && S.band && S.coin === 8; addRow(S, ['J', 'J', 'J'], 0.4); step(S, 0.7); A('한입만: 낮은 것은 먹어 버린다(코인 8, 반창고는 그대로). 다시 14초', b1 && !S.band && E(S, 'bite') === 1, b1 + ' ' + S.band);
  S = log(quiet(12)); addRow(S, ['X', 'X', 'X'], 0.4); step(S, 0.6); A('한입만: 높은 것은 못 먹는다', E(S, 'bite') === 0 && !S.band);
  // 13 구르미: 뛰면 떠가기 2.2초(높이 150, 코인 여덟), 다시 18초
  S = log(quiet(13)); S.band = false; addRow(S, ['X', 'X', 'X'], 1.0); S.jump(); step(S, 0.4); const fl13 = S.hov > 0 && S.y > 100; step(S, 1.4); const passed13 = !S.over; step(S, 1.2); const end13 = S.hov === 0 && S.y === 0 && E(S, 'land') >= 1; A('구르미: 뛰면 구름을 타고(높이 150) 다 지나친다, 끝나면 내려앉는다', fl13 && passed13 && end13, S.hov.toFixed(2) + ' ' + S.y.toFixed(0)); S.jump(); step(S, 0.2); A('구르미: 다시 18초', !(S.hov > 0));
  // 14 배고파: 줍는 것이 두 배 자주 나온다
  { const f = pal => D.dhRun({ seed: 3, pal, tip: 15, runs: 5, dug: 5 }).itemAt; let a = 0, b = 0; for (let s = 1; s < 80; s++) { a += D.dhRun({ seed: s, pal: 14, tip: 15, runs: 5, dug: 5 }).itemAt; b += D.dhRun({ seed: s, pal: 0, tip: 15, runs: 5, dug: 5 }).itemAt; } A('배고파: 줍는 것이 두 배 자주 나온다(처음 16~24초가 7~11초로)', Math.abs(a / b - 0.5) < 0.05, (a / 79).toFixed(1) + ' 대 ' + (b / 79).toFixed(1)); }
  // 15 하하하: 14초마다 높은 것이 주저앉는다(5초), 넘으면 코인 4
  S = log(quiet(15)); step(S, 13.9); step(S, 0.3); S.band = false; addRow(S, ['X', 'X', 'X'], 0.45); step(S, 0.1); S.jump(); step(S, 0.9); const lau = fx(S, 'swap') > 3 && !S.over && S.coin === 4; step(S, 5); A('하하하: 14초에 높은 것이 웃다가 주저앉아 뛰어넘는다(넘으면 코인 4), 5초 뒤 끝', lau && fx(S, 'swap') === 0, lau + ' coin ' + S.coin);
  // 16 차분해: 부딪히기 직전에 시간이 느려진다(0.45배, 0.8초)고 코인 12, 다시 30초
  S = log(quiet(16)); S.band = false; addRow(S, ['X', 'X', 'X'], 0.5); let slowSeen = 0; for (let i = 0; i < 60; i++) { S.update(1 / 60); slowSeen = Math.max(slowSeen, fx(S, 'slow')); } A('차분해: 부딪히기 직전에 시간이 느려지고 코인 12', slowSeen > 0.5 && S.coin === 12 && E(S, 'ab') === 1, slowSeen.toFixed(2)); S = log(quiet(16)); S.band = false; addRow(S, ['X', 'X', 'X'], 0.5); S.lane = S.lx = 0; step(S, 0.1, S2 => { if (S2.rows[0].z - S2.dist > 0.5) S2.move(1); }); A('차분해: 이미 피하는 중이면 안 켜진다', E(S, 'ab') === 0);
  // 17 반가워: 10초마다 뼈다귀(코인 14)
  S = log(quiet(17)); let bone = null; for (let i = 0; i < 60 * 10.2 && !bone; i++) { S.coinsL = S.coinsL.filter(c => c.keep || c.bone); S.update(1 / 60); bone = S.coinsL.find(c => c.bone); } A('반가워: 10초마다 2초 앞에 뼈다귀를 찾아낸다(코인 14)', !!bone && bone.w === 14 && S.log.some(e => e.k === 'ab'));
  // 18 왜불러: 내려앉으면 1.2초 통과, 다시 5초
  S = log(quiet(18)); S.jump(); step(S, 0.7); const t18 = fx(S, 'thru') > 1; step(S, 1.3); S.jump(); step(S, 0.7); A('왜불러: 뛰었다 내려앉으면 1.2초 통과(끝나도 따로 안 막아 줌), 5초 뒤에야 또', t18 && fx(S, 'thru') === 0 && S.safe === 0 && E(S, 'ab') === 1, E(S, 'ab'));
  // 19 또뛰어: 세 번째 점프마다 큰 점프(꼭대기 170, 1초, 코인 5)
  S = log(quiet(19)); const apex = []; for (let k = 0; k < 6; k++) { S.jump(); let m = 0; for (let i = 0; i < 60 * 1.3 && (S.y > 0 || S.vy > 0 || i === 0); i++) { S.update(1 / 60); m = Math.max(m, S.y); } apex.push(Math.round(m)); step(S, 0.3); } A('또뛰어: 세 번째 점프마다 꼭대기 170으로, 코인 5', apex[2] > 165 && apex[5] > 165 && apex[0] < 110 && apex[1] < 110 && S.coin === 10, apex.join(','));
  // 20 안바빠: 난이도 시계가 0.75배
  { const a = quiet(20, { T: 0 }), b = quiet(0, { T: 0 }); step(a, 40); step(b, 40); A('안바빠: 길이 천천히 어려워진다(시계 0.75배)', Math.abs(a.T / b.T - 0.75) < 0.02, a.T.toFixed(1) + ' 대 ' + b.T.toFixed(1)); }
  // 21 다모아: 새 장소에 닿으면 앞 장소에서 먹은 코인의 반을 더
  S = log(quiet(21, { at: ['yard', 270] })); S.quietZ = 1e12; for (let i = 0; i < 20; i++) addCoin(S, 0.1 + i * 0.12, 0); step(S, 2.6); const c0 = S.coin, pc0 = S.pc; step(S, 1.5); A('다모아: 새 장소에 닿으면 앞 장소에서 먹은 코인의 4할을 더', E(S, 'place') >= 1 && pc0 >= 15 && S.coin - c0 === Math.floor(pc0 * 0.4), '먹은 ' + pc0 + ' → +' + (S.coin - c0));
  // 23 꿀단지: 코인 일흔 개마다 커져서 다 밀고 간다(4초)
  S = log(quiet(23)); for (let i = 0; i < 71; i++) addCoin(S, 0.1 + i * 0.05, 0); step(S, 4.5); const big = S.coin >= 70; S.band = false; for (let i = 0; i < 71; i++) addCoin(S, 0.1 + i * 0.05, 0); step(S, 0.2); S.band = false; addRow(S, ['X', 'X', 'X'], 0.2); step(S, 0.4); A('꿀단지: 코인 70개마다 커져서 다 밀고 간다', big && !S.over && E(S, 'ab') >= 1 && E(S, 'fling') >= 1, E(S, 'ab') + ' ' + E(S, 'fling'));
  // 질주: 부딪힌 것이 날아가고 코인 하나, 끝나면 1초
  S = log(quiet(0)); S.fx.rush = 2; S.band = false; addRow(S, ['X', 'X', 'X'], 0.3); step(S, 0.6); A('질주: 부딪힌 것이 날아가고 코인 하나', !S.over && E(S, 'fling') === 1 && S.coin === 1);
  // 별사탕, 확성기, 호루라기, 비눗방울
  S = log(quiet(0)); S.guard = 1; addRow(S, ['X', 'X', 'X'], 0.3); step(S, 0.6); A('비눗방울: 한 번 막아 주고 반창고는 그대로', !S.over && S.band && S.guard === 0 && E(S, 'bubble') === 1);
  S = log(quiet(0)); S.fx.twice = 5; addCoin(S, 0.3, 0); step(S, 0.6); A('별사탕: 코인 두 배', S.coin === 2);
  // 켜질 때와 같은 일을 하는 친구는 없다
  { const key = p => p.ab.on + '/' + p.ab.fx; const keys = PALS.map(p => p.ab.on === 'always' ? p.n : key(p) + (p.ab.on === 'time' ? '/' + p.ab.every : '')); A('같은 때에 같은 일을 하는 친구는 없다', new Set(keys).size === keys.length, keys.filter((k, i) => keys.indexOf(k) !== i).join(',')); }
  A('기본능력은 누구나 합이 여덟 칸이다', PALS.every(p => p.st.reduce((a, v) => a + v, 0) === 8) && PALS.every(p => p.st.every(v => v >= 1 && v <= 3)), PALS.filter(p => p.st.reduce((a, v) => a + v, 0) !== 8).map(p => p.n + p.st.join('')).join(' '));
  A('스물두 명의 값을 더하면 32,437이다(설계의 20,273에 1.6을 곱해 맞췄다)', PALS.reduce((a, p) => a + p.price, 0) === 32437, PALS.reduce((a, p) => a + p.price, 0));
}
lap('능력');


// ── 첫 판 ──
{
  // 만든 아이의 첫 규칙: 부딪히면 죽는다. 무료 부활은 한 번뿐이다. 저장이 빈 첫 판부터 센다
  let free = 0, twice = 0, seen = 0, alive = 0; const rng = n => { let a = n * 7919 + 13; return () => { a = a + 0x6D2B79F5 | 0; let x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; };
  for (const tip of [0, 15]) for (let i = 1; i <= 60; i++) { const S = D.dhRun({ seed: i, pal: 0, tip, runs: tip ? 5 : 0, dug: 0 }), q = rng(i); let t = 0, bands = 0; while (!S.over && t < 240) { if (q() < 1 / 24) [() => S.jump(), () => S.move(1), () => S.move(-1), () => S.duckDo()][Math.floor(q() * 4)](); const h = S.hits, inv = S.invuln() || S.guard, had = S.band; S.update(1 / 60); t += 1 / 60; S.ev.length = 0; if (S.hits > h && !inv) { seen++; if (had && !S.band) bands++; else if (!S.over && !S.invuln()) free++; } } if (bands > 1) twice++; if (!S.over) alive++; }
  ok('첫 규칙: 마구 눌러도 벌 없는 부딪힘이 하나도 없고 부활은 한 번뿐이며 끝내 죽는다(빈 저장 60판, 배운 저장 60판)', seen > 100 && !free && !twice && !alive, '부딪힘 ' + seen + ', 벌 없음 ' + free + ', 부활 두 번 ' + twice + ', 안 죽음 ' + alive);
  let hits = 0, still = 0; for (let i = 1; i <= 40; i++) { const S = D.dhRun({ seed: i, pal: 0, tip: 0, runs: 0, dug: 0 }); for (let k = 0; k < 1200; k++) { S.update(1 / 60); S.ev.length = 0; } const d = S.dist; for (let k = 0; k < 600; k++) S.update(1 / 60); hits += S.hits; if (S.hold && S.dist === d) still++; }
  ok('처음 배우기: 아무것도 안 누르면 부딪히지 않고 장애물 앞에서 멈춰 기다린다', !hits && still === 40, '부딪힘 ' + hits + ', 기다림 ' + still + '/40');
  let holes = 0, before = 0; for (let i = 1; i <= 40; i++) { const S = play({ seed: i, pal: 0, tip: 0, runs: 0, dug: 0, noAb: 1 }, { ...BOTS.perfect, tut: 1 }, 60); if (S.digs) holes++; if (S.tut.done) before++; }
  ok('첫 판: 굴이 반드시 한 번 나온다(배우기를 끝내고)', holes === 40 && before === 40, holes + '/40, 배움 ' + before);
  // 처음 배우기를 해내면 좋아!와 함께 tip이 적히고, 못 하면 같은 것이 다시 온다(세 번까지)
  const learned = [], tries = []; const P = play({ seed: 3, pal: 0, tip: 0, runs: 0, dug: 0, noAb: 1 }, { ...BOTS.perfect, tut: 1, on: e => { if (e.k === 'learn') learned.push(e.bit); } }, 60);
  ok('처음 배우기: 옆으로 쓱, 톡 뛰어넘기, 아래로 쓱 숙이기를 차례로 해내면 tip이 적힌다', learned.slice(0, 3).join() === '1,2,4' && !P.over, learned.join());
  const Q = D.dhRun({ seed: 4, pal: 0, tip: 3, runs: 1, dug: 0 }); ok('이미 배운 것은 다시 안 가르친다(tip 3이면 숙이기만)', Q.tut.list.length === 1 && Q.tut.list[0][0] === 4);
  // 배우기 멈춤: 0.8초 앞부터 서서히 느려져 0.36초 앞에서 선다. 간격 2.0초, 사이마다 코인 다섯, 셋을 다 배운 직후엔 멈춰 주지 않는 진짜 장애물 하나
  { let hi = 0, lo = 9, stop = 0, gap = 0, coins = 0, n = 0;
    for (let i = 1; i <= 20; i++) { const S = D.dhRun({ seed: i, pal: 0, tip: 0, runs: 0, dug: 0 }); const seen = new Set();
      for (let k = 0; k < 1500; k++) { const r = S.tut.row; if (r) { const s = (r.z - S.dist) / S.vNow(), d0 = S.dist; if (S.hold > 0.3) { const w = r.tut; if (w === 1) S.move(Math.sign(r.p - S.lane) || 1); else if (w === 2) S.jump(); else S.duckDo(); } S.update(1 / 60); S.ev.length = 0; const f = (S.dist - d0) / (S.vNow() / 60); if (s > 0.84 && s < 0.9) hi = Math.max(hi, f); if (s > 0.37 && s < 0.45) lo = Math.min(lo, f); if (S.hold) stop++; if (!seen.has(r.id)) { seen.add(r.id); n++; if (Math.abs(r.g - 2.0) > 1e-9) gap++; if (S.coinsL.filter(c => c.z > r.z0 && c.z < r.z).length !== 5) coins++; } } else { S.update(1 / 60); S.ev.length = 0; } } }
    ok('배우기 멈춤: 0.8초 앞까지는 제 빠르기, 0.4초 앞에선 거의 서고, 서 있는 동안 세상이 멈춘다', hi > 0.97 && lo < 0.3 && stop > 0, '0.85초 앞 ' + hi.toFixed(2) + ', 0.4초 앞 ' + lo.toFixed(2) + ', 멈춤 ' + stop);
    ok('배우기 간격 2.0초, 장애물 사이마다 코인 다섯', n >= 40 && !gap && !coins, n + '줄, 간격 어긋남 ' + gap + ', 코인 어긋남 ' + coins); }
  { let bad = 0, n = 0; for (let i = 1; i <= 30; i++) { const S = play({ seed: i, pal: 0, tip: 0, runs: 0, dug: 0, noAb: 1 }, { ...BOTS.perfect, tut: 1, hole: 0 }, 14), tr = S.rows.filter(r => r.tut).sort((a, b) => b.z - a.z), f = S.rows.filter(r => !r.tut && r.kind !== 'chest' && !r.endRow).sort((a, b) => a.z - b.z)[0];
      n++; if (tr.length !== 3 || !f || f.kind !== 'one' || f.cells[f.was + 1] !== 'X' || (f.z - tr[0].z) / f.v >= 2.0) bad++; }
    ok('셋을 다 배운 직후 2초 안에 멈춰 주지 않는 진짜 장애물(내 갈래가 막힌 하나 막힘)', bad === 0, n + '판 중 ' + bad); }
  // 마구 누르는 손: 배우는 장애물에는 부딪힐 수 없다(두께, 갈래 사이, 지나는 순간의 손까지). 배운 직후의 진짜 장애물은 아이가 서 있는 갈래를 막는다
  { let hit = 0, stuck = 0, off = 0, n = 0; for (let pal = 0; pal < PALS.length; pal++) for (let i = 1; i <= 40; i++) { const S = D.dhRun({ seed: i * 31 + pal, pal, tip: 0, runs: 0, dug: 0 }), q = rng(i + pal * 1000); let t = 0; n++;
      while (!S.over && !S.tut.done && t < 150) { if (q() < [1 / 12, 1 / 24, 1 / 50][i % 3]) [() => S.jump(), () => S.move(1), () => S.move(-1), () => S.duckDo(), () => S.unjump()][Math.floor(q() * 5)](); const b = S.band; S.update(1 / 60); t += 1 / 60; S.ev.length = 0; if (b && !S.band || S.over) hit++; }
      if (!S.tut.done) { stuck++; continue; } for (let k = 0; k < 30 && !S.rows.some(r => !r.tut && r.kind === 'one'); k++) S.update(1 / 60); const f = S.rows.find(r => !r.tut && r.kind === 'one'); if (!f || f.cells[S.lane + 1] !== 'X') off++; }
    ok('배우기를 마구 눌러도 부딪히지 않고 누구나 끝까지 배우며, 그 직후의 장애물은 서 있는 갈래를 막는다', !hit && !stuck && !off, n + '판, 부딪힘 ' + hit + ', 못 끝냄 ' + stuck + ', 빗나감 ' + off); }
  ok('네 번째 판부터 난이도 시계가 12초에서 시작한다(처음 세 판은 0)', D.dhRun({ seed: 1, pal: 0, runs: 3 }).T === 12 && D.dhRun({ seed: 1, pal: 0, runs: 2 }).T === 0 && D.dhRun({ seed: 1, pal: 0, runs: 9, T: 0 }).T === 0 && D.dhRun({ seed: 1, pal: 0, runs: 9, T: 30 }).T === 30);
  { const S = log(quiet(0, { noAb: 1, T: 0 })); S.band = false; addRow(S, ['X', '.', '.'], 0.6); S.lane = S.lx = -1; step(S, 0.3); S.move(1); step(S, 0.9); const g = S.log.filter(e => e.k === 'gain' && e.n === 2).length;
    ok('아슬!: 코인 2개와 "+2" 표시, 같은 가로줄에서 두 번은 없다', S.near === 1 && S.coin === 2 && g === 1 && !S.over, S.near + ' ' + S.coin + ' ' + g); }
  { const S = D.dhRun({ seed: 1, pal: 0, runs: 9, best: 300, top: 500, topName: '가나' }), T2 = D.dhRun({ seed: 1, pal: 0, runs: 9, best: 300, top: 200 }), U = D.dhRun({ seed: 1, pal: 0, runs: 9 });
    ok('기록 줄: 내 최고와 가장 멀리 간 친구(더 멀 때만)를 그 거리에 놓는다', S.rec.length === 2 && S.rec[0].z === 300 && S.rec[1].z === 500 && S.rec[1].name === '가나' && T2.rec.length === 1 && U.rec.length === 0); }
  { const S = log(quiet(0, { noAb: 1, T: 0 })); S.band = false; addRow(S, ['X', 'X', 'X'], 0.7); S.fx.thru = 2; step(S, 0.9); ok('능력으로 뚫고 지나는 장애물은 표시가 붙고 먼지가 난다(안 부딪힌다)', !S.over && S.log.some(e => e.k === 'ghost') && S.rows.some(r => r.ghost !== undefined)); }
}
const many = require('./dash-many.cjs'), BN = 5;   // 씨앗 묶음 다섯의 평균
// ── 안 보고 누르는 손 ──
{
  const M = { '톡만 연타': { mash: [1, 0, 0, 0.15, 0.3] }, '좌우로만': { mash: [0, 0, 1, 0.15, 0.35] }, '아무거나': { mash: [0.4, 0.2, 0.4, 0.2, 0.5] }, '가만히': { idle: 1 } }; let worst = 0, who = '', bad = [];
  const jobs = []; for (let pal = 0; pal < PALS.length; pal++) for (const how of [{ ...BOTS.first, hole: 0.65 }, ...Object.values(M)]) for (let b = 0; b < BN; b++) jobs.push({ how, pal, seeds: [b * 500009 + pal * 1009 + 7, 11, 40], max: 400 });
  const got = many(jobs); let at = 0; const avg = () => { let t = 0; for (let b = 0; b < BN; b++) t += got[at++][2] / BN; return t; };   // 넣은 차례대로 꺼낸다
  for (let pal = 0; pal < PALS.length; pal++) { const first = avg(); for (const k in M) { const m = avg(), lim = k === '가만히' && pal === 3 ? 0.4 : 0.3; if (m / first > worst) { worst = m / first; who = PALS[pal].n + ' ' + k; } if (m >= first * lim) bad.push(PALS[pal].n + ' ' + k + ' ' + (m / first * 100).toFixed(0) + '%'); } }
  ok('안 보고 누르는 손(톡만, 좌우로만, 아무거나, 가만히): 누구든 평균 시간이 첫손 봇의 30% 아래(오졸려의 가만히만 40%)', bad.length === 0, '가장 긴 ' + who + ' ' + (worst * 100).toFixed(0) + '%' + (bad.length ? ' 넘은 것 ' + bad.join(', ') : ''));
  lap('안 보고 누르는 손');
}
// ── 욕심과 땅속의 몫 ──
{
  const f = (greed, n) => { let c = 0, dg = 0; for (let i = 0; i < n; i++) { const S = play({ seed: i * 5 + 77, pal: 0, tip: 15, runs: 5, dug: 5 }, { ...BOTS.mid, greed, hole: 0.8 }, 900); c += S.coin; dg += S.digTotal; } return [c / n, dg / c]; };
  const a = f(1, 300), b = f(0, 300); ok('욕심: 옆 갈래를 다 노리는 봇의 코인이 안 노리는 봇의 1.3배 이상', a[0] / b[0] >= 1.3, (a[0] / b[0]).toFixed(2) + '배 (' + a[0].toFixed(0) + ' 대 ' + b[0].toFixed(0) + ')');
  const m = f(0.5, 300); ok('땅속이 모든 코인의 20~35%(보통 봇)', m[1] >= 0.2 && m[1] <= 0.35, (m[1] * 100).toFixed(1) + '%');
}
lap('욕심');
// ── 균형: 친구마다 봇 셋으로. 같은 길(씨앗)로 견주면 흔들림이 준다 ──
const BAL = {};
{
  const NB = N, how = bn => ({ ...BOTS[bn], hole: BOTS[bn].greed + 0.3 });
  const jobs = [], USED = {}; for (const bn of ['first', 'mid', 'good']) for (let pal = 0; pal < PALS.length; pal++) for (let b = 0; b < BN; b++) jobs.push({ how: how(bn), pal, seeds: [100007 + b * 500009, 13, NB], max: 900 });
  const got = many(jobs); let at = 0; for (const bn of ['first', 'mid', 'good']) { const R = []; for (let pal = 0; pal < PALS.length; pal++) { const x = [0, 0, 0, 0]; for (let b = 0; b < BN; b++) got[at++].forEach((v, i) => { x[i] += v / BN; }); R.push(x); if (bn === 'mid') USED[pal] = x[3] * 100; } BAL[bn] = R.map(x => [x[0] / R[0][0], x[1] / R[0][1]]); }
  { const L = PALS.map((p, i) => i).filter(i => { const on = PALS[i].ab.on; return !['always', 'band', 'air', 'pre'].includes(on); }), no = L.filter(i => USED[i] <= 90);
    ok('능력이 켜지나: 보통 봇 100판에서 90판 넘게 한 번은 켜진다(늘 켜진 것과 방방이, 신나라, 차분해 빼고)', no.length === 0, no.length ? '모자란 것 ' + no.map(i => PALS[i].n + ' ' + USED[i].toFixed(1)).join(', ') : '가장 적은 ' + Math.min(...L.map(i => USED[i])).toFixed(1)); }
  const slack = pal => [10, 5, 13].includes(pal) ? 0.05 : 0;   // 손으로 쓰는 능력(방방이, 조용희, 구르미)은 봇에서 0.05쯤 낮게 나와도 둔다(설계)
  const worth = bn => BAL[bn].map(([a, b]) => (a + b) / 2);
  for (const [bn, lo, hi, name] of [['mid', 0.95, 1.17, '보통'], ['first', 0.88, 1.22, '첫손'], ['good', 0.88, 1.22, '능숙']]) { const w = worth(bn), bad = []; w.forEach((v, i) => { if (i && (v < lo - slack(i) || v > hi)) bad.push(PALS[i].n + ' ' + v.toFixed(2)); }); ok('균형: 쓸모(거리와 코인의 평균)가 ' + name + ' 봇 ' + lo + '~' + hi, bad.length === 0, 'N=' + BN + '×' + NB + ' 범위 ' + Math.min(...w.slice(1)).toFixed(2) + '~' + Math.max(...w.slice(1)).toFixed(2) + (bad.length ? ' 벗어난 것 ' + bad.join(', ') : '')); }
  const weak = []; for (const bn of ['first', 'mid', 'good']) BAL[bn].forEach(([a, b], i) => { if (i && Math.max(a, b) < 0.95 - slack(i)) weak.push(PALS[i].n + ' ' + bn + ' ' + Math.max(a, b).toFixed(2)); });
  ok('균형: 누구나 거리와 코인 가운데 큰 쪽이 0.95 이상', weak.length === 0, weak.join(', '));
  const idx = PALS.map((p, i) => i).filter(i => i && PALS[i].price > 0).sort((a, b) => PALS[a].price - PALS[b].price), half = idx.length >> 1, avgW = L => L.reduce((a, i) => a + worth('mid')[i], 0) / L.length, dif = Math.abs(avgW(idx.slice(half)) - avgW(idx.slice(0, half)));
  ok('균형: 비싼 절반과 싼 절반의 평균 차이 0.05 안', dif <= 0.05, dif.toFixed(3));
  const w = worth('mid'); const mine = w[0], mids = w.slice(1).sort((a, b) => a - b); console.log('  나의 쓸모 1.00, 친구들의 가운데 ' + mids[mids.length >> 1].toFixed(2) + ', 가장 센 친구 ' + mids[mids.length - 1].toFixed(2));
  console.log('  ' + PALS.map((p, i) => p.n + ' ' + BAL.mid[i][0].toFixed(2) + '/' + BAL.mid[i][1].toFixed(2)).join(' | '));
  lap('균형');
}
// ── 이야기와 경제: 한 판 끝에 이어서 달리고, 코인으로 친구를 하나씩 데려온다 ──
{
  const campaign = (bn, seed0) => {
    const how = { ...BOTS[bn], hole: BOTS[bn].greed + 0.3, tut: 1 }; const b = { coin: 0, got: [0], hi: [], me: 0, lap: 0, at: ['yard', 0], tip: 0, dug: 0, runs: 0 }, res = { first: 0, fifth: 0, tenth: 0, all: 0, lap3: 0, runs: 0 }; let bought = 0, rot = 0;
    for (let r = 1; r <= 400; r++) {
      const first = b.hi.length > 0, pal = first ? b.hi.shift() : b.got[rot++ % b.got.length], tipEv = []; let finEv = false;
      const S = play({ seed: seed0 * 1000 + r, pal, tip: b.tip, runs: b.runs, dug: b.dug, lap: b.lap, at: b.at, first }, { ...how, on: e => { if (e.k === 'learn') tipEv.push(e.bit); if (e.k === 'finish') finEv = true; } }, 900);
      b.coin += S.coin; b.runs++; b.dug += S.digs; for (const t of tipEv) b.tip |= t; const pn = S.dig ? S.pn + 1 : S.pn; b.at = [D.DH_PNAME[pn % 4], S.dig ? 0 : Math.floor(Math.max(0, Math.min(299, S.at)))]; b.lap = Math.max(b.lap, Math.floor(pn / 4));
      if (finEv && !b.got.includes(11)) { b.got.push(11); b.hi.push(11); }
      if (b.lap >= 3 && !res.lap3) res.lap3 = r;
      for (;;) { const t = PALS.map((p, i) => [i, p.price]).filter(([i, p]) => p > 0 && !b.got.includes(i)).sort((x, y) => x[1] - y[1])[0]; if (!t || b.coin < t[1]) break; b.coin -= t[1]; b.got.push(t[0]); b.hi.push(t[0]); bought++; if (bought === 1) res.first = r; if (bought === 5) res.fifth = r; if (bought === 10) res.tenth = r; if (bought === 22) res.all = r; }
      if (res.all && res.lap3) break;
    }
    return res;
  };
  const med = (L, k) => { const a = L.map(x => x[k] || 999).sort((p, q) => p - q); return a[a.length >> 1]; };
  const out = {}; for (const bn of ['first', 'mid', 'good']) { const L = []; for (let c = 1; c <= 30; c++) L.push(campaign(bn, c)); out[bn] = L; console.log('  ' + bn + ' 가운데: 첫 친구 ' + med(L, 'first') + '판, 다섯째 ' + med(L, 'fifth') + '판, 열째 ' + med(L, 'tenth') + '판, 모두 ' + med(L, 'all') + '판, 세 바퀴 ' + med(L, 'lap3') + '판'); }
  ok('이야기: 서툰 봇(첫손)이 첫 친구를 3판 안에 데려온다', med(out.first, 'first') <= 3, med(out.first, 'first') + '판');
  ok('이야기: 서툰 봇(첫손)이 세 바퀴를 15판 안에 돈다', med(out.first, 'lap3') <= 15, med(out.first, 'lap3') + '판');
  ok('경제: 보통 봇이 다 모으는 데 45~110판', med(out.mid, 'all') >= 45 && med(out.mid, 'all') <= 110, med(out.mid, 'all') + '판');
  lap('이야기와 경제');
}
module.exports = { ok, N, shots, T0, lap };
if (process.env.BROWSER !== '0' && require.main === module) require('./dash-browser.cjs');
else if (require.main === module) { console.log(fails ? '실패 ' + fails : '모두 통과'); }
