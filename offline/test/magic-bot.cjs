const { mgNight, mgRnd: rnd, mgPick: pick, MG_TEACH } = require('./magic-rule.cjs');
const DRAW = { line: .47, circle: 1.0, zig: 1.25, vee: .75, spiral: 1.7, tri: 1.4, eight: 1.5, dot: .1 };
const WHO = { // re 보고 마음먹기까지, slow 그리는 시간 배율, rest 쉬는 틈, ok 획이 읽히는 비율(재 본 값), slip 딴 모양을 그림, big 그린 크기, aim 줄의 방향 오차
  '6학년': { re: .4, slow: .6, rest: .25, ok: .995, slip: .03, big: [80, 130], aim: .15 },
  '3학년': { re: .65, slow: .85, rest: .4, ok: .975, slip: .06, big: [65, 120], aim: .3 },
  '버스3': { re: .75, slow: .95, rest: .5, ok: .94, slip: .08, big: [60, 115], aim: .4 },
  '느린3': { re: 1.0, slow: 1.15, rest: .7, ok: .92, slip: .12, big: [55, 105], aim: .5 },
};
function gain(g, m, size, bends, turns) {
  const a = g.up(), T = a.filter(o => g.face(o) === m).sort((p, q) => q.y - p.y); if (!T.length) return [0, null]; const has = k => MG_TEACH[k] <= g.L.no, t = T[0], rest = a.filter(o => !T.includes(o) && o.k !== 'clock'); let n = T.length, dir = [0, -1];
  if (m === 'circle' && has(m)) n += rest.filter(o => o.y < t.y && Math.abs(o.x - t.x) < 30 + size * .36).length;
  if (m === 'line' && has(m)) { let b = 0; for (const o of rest) { const u = o.x - t.x, w = o.y - t.y, l = Math.hypot(u, w) || 1, d = [u / l, w / l], c = rest.filter(q => { const e = q.x - t.x, f = q.y - t.y, k = e * d[0] + f * d[1]; return k > 0 && k < size * 2.6 && Math.abs(e * d[1] - f * d[0]) < 32; }).length; if (c > b) { b = c; dir = d; } } n += b; }
  if (m === 'zig' && has(m)) { let x = t.x, y = t.y; const left = rest.slice(); for (let i = 0; i < bends; i++) { const c = left.map(o => [Math.hypot(o.x - x, o.y - y), o]).filter(q => q[0] < 135).sort((p, q) => p[0] - q[0])[0]; if (!c) break; left.splice(left.indexOf(c[1]), 1); x = c[1].x; y = c[1].y; n++; } }
  if (m === 'spiral' && has(m)) n += rest.filter(o => Math.hypot(o.x - t.x, o.y - t.y) < 40 + 30 * turns).length;
  if (m === 'eight' && has(m)) n += Math.min(rest.length, size > 115 ? 2 : 1);
  return [n, dir];
}
// how: safe 가장 급한 것부터, greedy K마리가 모일 때까지 버티고 크게 그린다, blind 안 보고 배운 모양을 돌려 그린다, one 한 모양만, scrib 문지르기, idle 가만히
function play(L, who, how, K, by) {
  const g = mgNight(L, by || 590), s = g.s, p = WHO[who]; K = K || 6; let busy = .6, act = null, i = 0, tapped = 0, avg = 0, ticks = 0; const dt = 1 / 30, big = how === 'greedy';
  while (s.t < 300) {
    const r = g.step(dt); avg += g.up().length; ticks++; if (r) return { win: r > 0, T: s.t, bed: s.bed.reduce((a, b) => a + b, 0), big: s.big, pts: s.pts, casts: s.casts, miss: s.miss, why: s.why, got: s.got, avg: avg / ticks };
    if (busy > 0) { busy -= dt; if (busy <= 0 && act) { let r = null; if (Math.random() < p.ok) r = g.cast(act.m, act.d); busy = (act.m === 'dot' ? .06 : p.rest * rnd(.7, 1.3)) + (r && r.loud ? g.L.jam : 0); act = null; } continue; }
    if (how === 'idle') continue;
    const size = big ? rnd(120, 170) : rnd(...p.big), bends = big ? 4 : pick([2, 2, 2, 3]), turns = big ? 3 : rnd(1.7, 2.5), D = d => { const a = Math.atan2(d[1], d[0]) + (Math.random() - .5) * 2 * p.aim; return { size, bends, turns, dir: [Math.cos(a), Math.sin(a)], seen: g.seen() }; };
    if (how === 'blind') { const Q = [...L.m, 'dot', 'dot'], m = Q[i++ % Q.length]; act = { m, d: D([0, -1]) }; busy = DRAW[m] * p.slow * rnd(.8, 1.2); continue; }
    if (how === 'one') { act = { m: L.m[0], d: D([0, -1]) }; busy = DRAW[L.m[0]] * p.slow; continue; }
    if (how === 'scrib') { busy = .8; const a = g.up(); act = Math.random() < .14 && a.length ? { m: g.face(pick(a)), d: D([0, -1]) } : null; continue; }
    const see = g.up().filter(o => s.t - o.born > p.re && (o.k !== 'umb' || o.y > 340 || o.known || (o.known = (s.t - o.born) % 2.6 < .9)));
    if (!see.length) continue; const ur = o => o.y + (o.on ? 90 : 0) + (o.k === 'broom' ? 150 : 0) + (o.k === 'bell' ? -70 : 0) + (o.k === 'guest' ? -40 : 0) + (o.k === 'clock' ? 250 : 0) + (o.tie && o.tie.nap ? 260 : 0), low = see.reduce((a, b) => ur(b) > ur(a) ? b : a);
    let m = g.face(low), d = [0, -1];
    if (big) { let b = [0, null], bm = null; for (const k of new Set(see.map(g.face))) { const q = gain(g, k, size, bends, turns); if (q[0] > b[0]) { b = q; bm = k; } } const danger = ur(low) > 430; if (b[0] >= K) { m = bm; d = b[1] || d; } else if (danger || see.length >= 8 || (s.boss && see.length < 3)) d = gain(g, m, size, bends, turns)[1] || d; else continue; if (s.big >= K && how === 'greedy') { /* 별을 땄으면 조심한다 */ m = g.face(low); d = gain(g, m, size, bends, turns)[1] || d; } }
    else d = gain(g, m, size, bends, turns)[1] || d;
    if (m === 'dot') { act = { m, d: {} }; busy = p.re * (tapped ? .22 : .5) + .08; tapped = 1; continue; } tapped = 0;
    if (Math.random() < p.slip) m = pick(L.m);
    act = { m, d: D(d) }; busy = (p.re * .5 + DRAW[m] * p.slow * (big ? 1.25 : 1)) * rnd(.85, 1.2);
  }
  return { win: false, T: 300, bed: 0, big: s.big, pts: s.pts, casts: s.casts, miss: s.miss, why: s.why, got: s.got, avg: avg / ticks, stuck: 1 };
}
function many(L, who, how, n, K, by) { const a = Array.from({ length: n }, () => play(L, who, how, K, by)), w = a.filter(r => r.win), av = (f, S) => (S.length ? S.reduce((q, r) => q + f(r), 0) / S.length : 0); return { win: w.length / n * 100, T: av(r => r.T, w), full: w.filter(r => r.bed === 3).length / n * 100, big: k => w.filter(r => r.big >= k).length / n * 100, pts: av(r => r.pts, w), casts: av(r => r.casts, w), miss: av(r => r.miss, a), avg: av(r => r.avg, w), raw: a, stuck: a.filter(r => r.stuck).length }; }
module.exports = { WHO, play, many, DRAW };
