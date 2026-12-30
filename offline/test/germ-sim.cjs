// 「꼬물이는 시키는 대로」의 셈을 노드에서 잰다. 합격 기준은 docs/games/germ.md 10장.
// 쓰기: node test/germ-sim.cjs            모든 기준(3분 안쪽)
//       node test/germ-sim.cjs full       센 고리를 친구마다 15판씩 다시 붙여 본다(오래 걸린다)
//       node test/germ-sim.cjs cup        대회만(친구마다 이기는 비율과 가장 센 고리들)
//       node test/germ-sim.cjs seat       자리의 공평함과 무게만
//       node test/germ-sim.cjs lab 4      실험 하나만 자세히(이기는 고리를 모두 적는다)
const fs = require('fs'), path = require('path'), os = require('os'), { Worker, isMainThread, parentPort } = require('worker_threads');
const G = new Function(fs.readFileSync(path.join(__dirname, '../src/germ-sim.js'), 'utf8') + '\nreturn { GE_WHEN, GE_DO, GE_LABS, GE_PALS, GE_OOPS, GE_WHY, GE_CUP, geSim, geRnd, geRight };')();
const { GE_LABS, GE_PALS, GE_OOPS, GE_WHY, geSim, geRnd } = G, DT = 1 / 30;

// ---- 서투른 손전등 봇. 어디를 비출지 0.4초 늦게 따라가고 30px 안에서 흔들린다
// lead 앞에서 끈다, herd 뒤에서 민다, spot 하나씩 찾아가 비춘다, hold 가운데를 비춘다, foe 낯선 것의 뒤를 비춘다
const STYLES = l => (l === 2 ? ['none', 'tap'] : l === 7 ? ['spot', 'hold'] : l === 8 ? ['foe', 'lead', 'herd'] : ['lead', 'herd']);
const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function hand(s, l, style, seed, wait) {
  if (style === 'none') return () => {};   // 손을 안 댄다
  const fast = style === 'fast'; if (fast) style = 'lead';   // 곧장 끌고 가는 빠른 손
  if (style === 'tap') { const r = geRnd(seed * 31 + 5); let next = 0.8, q = null; return () => { if (!q && s.t >= next - 0.4) { const A = s.m.filter(m => !m.team), m = A[Math.floor(r() * A.length)]; if (m) q = { x: m.x, y: m.y }; } if (q && s.t >= next) { const a = r() * 6.283, d = 30 * Math.sqrt(r()); s.tap(q.x + Math.cos(a) * d, q.y + Math.sin(a) * d); q = null; next = s.t + 1.1; } }; }   // 배고파 보이는 꼬물이 곁을 톡톡
  const r = geRnd(seed * 31 + 5), late = []; let P = null, fing = null, anchor = 0, wob = { x: 0, y: 0 }, foe = 0, back = false, off = 0;
  const aim = () => {
    let A = s.m.filter(m => !m.team && !m.stone && (l !== 10 || m.kind === 0)); if (!A.length) return null;
    const g = s.goals[0], F = s.m.filter(m => m.team && !m.stone), mid = L => ({ x: L.reduce((a, m) => a + m.x, 0) / L.length, y: L.reduce((a, m) => a + m.y, 0) / L.length });
    P = P || { x: A[0].x, y: A[0].y };
    const to = (q, v) => { const d = D(q, P), k = Math.min(1, v * DT * 3 / (d || 1)); P = { x: P.x + (q.x - P.x) * k, y: P.y + (q.y - P.y) * k }; return P; };
    if (style === 'hold') return to({ x: 180, y: 200 }, 260);
    if (style === 'spot' || style === 'brief') { const off = A.filter(m => !m.glow); if (!off.length) return P; return to(off.reduce((a, m) => (D(m, P) < D(a, P) ? m : a)), 240); }
    let a = A.find(m => m.id === anchor);
    if (!a) { a = l === 0 || l === 3 || l === 11 ? A.reduce((b, m) => (D(m, g) > D(b, g) ? m : b)) : A.map(m => [m, A.filter(q => D(q, m) < 70).length]).reduce((b, q) => (q[1] > b[1] ? q : b))[0]; anchor = l === 6 || l === 9 ? 0 : a.id; }   // 가장 많이 모인 데를 데리고 다닌다
    const c = mid(A.filter(m => D(m, a) < 70));
    if (style === 'gather' && l === 5) { const f = F.reduce((b, m) => (D(m, c) > D(b, c) ? m : b), F[0]); if (!f) return P; back = back ? D(f, c) < 260 : D(f, c) < 85; const T = back ? { x: 318, y: 350 } : f, lag = D(c, P); return lag > 95 ? to(c, 260) : lag > 45 ? P : to(T, back ? 34 : 40); }
    if (style === 'gather') { const H = A.filter(m => D(m, P) < 105), far = A.filter(m => D(m, P) >= 105).reduce((b, m) => (!b || D(m, P) < D(b, P) ? m : b), null); return H.length && D(mid(H), P) > 55 ? P : to(far || g, 46); }   // 다 모은 뒤에 데려간다
    if (style === 'foe') { if (!F.length) return P; const f = F.reduce((b, m) => (D(m, c) < D(b, c) ? m : b)), d = D(f, c) || 1; return to({ x: f.x + (f.x - c.x) / d * 60, y: f.y + (f.y - c.y) / d * 60 }, 300); }
    // 어디로 데려가나
    let T;
    if (l === 11 && c.y > 215) T = c.x > 130 ? { x: 80, y: Math.min(c.y, 300) } : { x: 80, y: 165 };   // 책상을 돌아서
    else if (l === 0 || l === 3 || l === 11) T = g;
    else if (l === 1) T = s.spots.reduce((b, q) => (!b || D(q, c) < D(b, c) ? q : b), null) || c;
    else if (l === 5) { const f = F.find(m => m.id === foe) || F.reduce((b, m) => (D(m, g) > D(b, g) ? m : b), F[0]); if (!f) return P; if (f.id !== foe) { foe = f.id; back = false; } if (D(c, f) < 45) back = true; T = back ? { x: 318, y: 350 } : f; if (back && D(c, g) < 45 && !F.some(m => D(m, g) < 110)) foe = 0; }
    else if (l === 6) T = s.goals.filter(q => !q.done).reduce((b, q) => (!b || D(q, c) < D(b, c) ? q : b), null) || c;
    else if (l === 8) T = F.length ? F.reduce((b, m) => (D(m, c) < D(b, c) ? m : b)) : c;
    else if (l === 9) T = { x: 180, y: 290 };
    else if (l === 10) T = s.spots.filter(p => p.food).reduce((b, q) => (!b || D(q, c) < D(b, c) ? q : b), null) || c;
    else T = { x: 180, y: 200 };
    if (style === 'herd') { const d = D(c, T) || 1; if (d < 14) return to({ x: c.x, y: c.y + 150 }, 300); if (g && g.kind !== 'crack') { const b = A.reduce((b, m) => (D(m, T) > D(b, T) ? m : b)), e = D(b, T) || 1; return to({ x: b.x + (b.x - T.x) / e * 40, y: b.y + (b.y - T.y) / e * 40 }, 300); } return to({ x: c.x + (c.x - T.x) / d * 48, y: c.y + (c.y - T.y) / d * 48 }, 300); }   // 병으로 몰 때는 맨 뒤의 한 마리부터 민다
    const lag = D(c, P); return lag > 95 ? to(c, 260) : lag > (fast ? 80 : 58) ? P : to(T, fast ? 75 : 46);
  };
  const slow = fast ? 1 : 4, shake = fast ? 10 : 30;
  return () => {
    if (style === 'brief' && s.lampT > 4.5) { s.light = null; return; }   // 잠깐만 켜고 손을 뗀다
    if (s.t < (wait || 0)) return;
    if (s.n % 3 === 0) late.push(aim());
    if (s.n % 9 === 0) { const a = r() * 6.283, d = shake * Math.sqrt(r()); wob = { x: Math.cos(a) * d, y: Math.sin(a) * d }; }
    const q = late.length > slow ? late[late.length - 1 - slow] : null; if (!q) return;
    const x = Math.max(5, Math.min(355, q.x + wob.x)), y = Math.max(5, Math.min(395, q.y + wob.y)); fing = fing || { x, y };
    fing.x += (x - fing.x) * 0.25; fing.y += (y - fing.y) * 0.25; if (style === 'foe') { if (off > 0) { off -= DT; if (off <= 0) fing = { x, y }; } else if (D(fing, { x, y }) > 70) off = 0.3; }   // 멀리 옮길 때는 손을 뗐다가 다시 댄다
    s.light = off > 0 ? null : { x: fing.x, y: fing.y };
  };
}
function play(l, prog, seed, style, wait) { const s = geSim({ lab: l, prog, seed }), h = style ? hand(s, l, style, seed, wait) : null; while (!s.done) { if (h) h(); s.step(); s.ev.length = 0; } return s; }
function duel(a, b, seed, dish) { const s = geSim({ duel: [a, b], seed, dish }); while (!s.done) { s.step(); s.ev.length = 0; } return s; }

// ---- 고리 모으기. 움직임 줄은 차례가 뜻을 갖고 나머지는 차례가 상관없다(셈이 그렇게 짜여 있다). 하는 짓이 같은 고리는 한 번만 돌리고 가짓수로 센다
const flat = p => JSON.stringify(p);
function every(rows, when, dos) {
  const R = when.flatMap(w => dos.map(d => [w, d])); let out = [], last = [[]];
  for (let i = 0; i < rows; i++) { last = last.flatMap(p => R.map(q => [...p, q])); out = out.concat(last); } return out;
}
function same(p, dead) {   // 하는 짓이 같은 고리의 이름표. dead: 이 실험에서 절대 켜지지 않는 조건
  if (!dead.includes('st') || dead.includes('two')) ; else for (let k = 0; k < 2; k++) {   // 낯선 것이 없으면: 먹지 않으면 배가 안 부르고, 볼 줄이 없는 향기와 빛은 아무 일도 안 한다
    const eat = p.some(r => r[1] === 'ea'), any = p.some(r => r[1] === 'ea' && (r[0] === 'al' || r[0] === 'fu')), eye = w => p.some(r => r[0] === w);
    p = p.filter(([w, d]) => !((w === 'fu' || d === 'di') && !eat) && !(d === 'mr' && !any && !eye('re')) && !(d === 'mb' && !any && !eye('bl')) && !(d === 'gl' && !eye('li') && dead.includes('gl')));
  }
  const mv = [], ac = new Set(); let stop = false;
  for (const [w, d] of p) { if (dead.includes(w)) continue; if (d === 'go' || d === 'ru') { if (!stop && !mv.some(q => q[0] === w)) mv.push([w, d]); if (w === 'al') stop = true; } else ac.add(w + d); }
  for (const a of [...ac]) if (a.slice(0, 2) !== 'al' && ac.has('al' + a.slice(2)) && 'dimrmbro'.includes(a.slice(2)) && a.slice(2).length === 2) ac.delete(a);
  if (ac.has('aldi')) ac.delete('fudi');
  return flat([mv, [...ac].sort()]);
}
// 대회에서는 아래 두 줄이 늘 있고 손전등이 없다. 그래서 켜질 일이 없는 줄과 이미 하는 줄을 지우고 센다
function twin(p) {
  const gl = p.some(r => r[1] === 'gl'), li = p.some(r => r[0] === 'li');
  return same(p.filter(([w, d]) => d !== 'di' && !(d === 'ea' && w === 'al') && !(w === 'li' && !gl) && !(d === 'gl' && !li)), []);
}
function classes(list, dead) { const M = new Map(); for (const p of list) { const k = dead ? same(p, dead) : twin(p), c = M.get(k); if (c) c.n++; else M.set(k, { p, n: 1, k }); } return [...M.values()]; }
const DEAD = l => { const L = GE_LABS[l]; const out = []; if (!L.foe) out.push('st'); if (l !== 11) return out; return out.concat('gl'); };

// ---- 일꾼 여럿에게 나눠 준다
function job(q) {
  if (q.k === 'lab') { let win = 0, t = [], bonus = 0, why = {}, oops = {}, bad = 0; for (let i = 0; i < q.n; i++) { const s = play(q.l, q.p, q.s + i, q.st, q.wait); if (s.done > 0) { win++; t.push(s.t); if (GE_LABS[q.l].bonus.ok(s)) bonus++; } else why[s.why] = (why[s.why] || 0) + 1; if (!s.done || (s.done < 0 && !GE_WHY[s.why])) bad++; for (const o of s.oops) oops[o] = (oops[o] || 0) + 1; } return { win, t, bonus, why, oops, bad }; }
  let w = 0, d = 0, a = 0, b = 0; for (let i = 0; i < q.n; i++) { const s = duel(q.a, q.b, q.s + i, q.dish); if (s.done > 0) w++; else if (s.why === 'draw') d++; a += s.cnt[0]; b += s.cnt[1]; } return { w, d, a: a / q.n, b: b / q.n };
}
if (!isMainThread) parentPort.on('message', L => parentPort.postMessage(L.map(job)));
let crew = null;
function all(list) {
  crew = crew || Array.from({ length: Math.max(2, Math.min(10, os.cpus().length - 1)) }, () => new Worker(__filename));
  const out = new Array(list.length); let next = 0, done = 0; const size = Math.max(1, Math.min(40, Math.ceil(list.length / 200)));
  return new Promise(ok => { if (!list.length) return ok(out); for (const w of crew) { let at = 0; const go = () => { if (next >= list.length) return; at = next; next += size; w.postMessage(list.slice(at, at + size)); }; w.removeAllListeners('message'); w.on('message', R => { R.forEach((r, i) => { out[at + i] = r; }); done += R.length; if (done === list.length) ok(out); else go(); }); go(); } });
}
const NAME = id => new Function(fs.readFileSync(path.join(__dirname, '../src/cast.js'), 'utf8') + '\nreturn CAST')()[id].name;
let bad = 0; const ok = (yes, w) => { if (!yes) bad++; console.log((yes ? '통과 ' : '실패 ') + w); }, pc = v => Math.round(v * 1000) / 10 + '%';
const say = p => (Array.isArray(p[0][0]) ? p.map(say).join(' / ') : p.map(r => G.GE_WHEN[r[0]].w + '→' + G.GE_DO[r[1]].w).join(', '));

async function sweep(l) {   // 실험 하나의 모든 고리
  const L = GE_LABS[l], C = L.kinds === 2 ? classes(every(L.rows[0], L.when[0], L.do[0]), ['st', 'two']).flatMap(a => classes(every(L.rows[1], L.when[1], L.do[1]), ['st', 'two']).map(b => ({ p: [a.p, b.p], n: a.n * b.n, k: a.k + b.k }))) : classes(every(L.rows, L.when, L.do), DEAD(l));
  const ways = c => { if (!lit(c)) return [undefined]; const go = c.k.includes('["li","go"]'), ru = c.k.includes('["li","ru"]'), S = STYLES(l); return go !== ru && S.includes('herd') ? S.filter(x => x !== (go ? 'herd' : 'lead')) : S; };   // 빛을 따라가는 것은 앞에서 끌고, 피하는 것은 뒤에서 민다
  const lit = c => l === 2 || c.k.includes('"li') || (L.foe && flat(L.foe).includes('li')), jobs = [];
  // 12번은 고리가 19만 개라, 움직이는 줄이 없어 창문에 갈 수 없는 것은 쉰에 하나만 돌려 정말 못 가는지 본다
  C.forEach((c, i) => { if (l === 11 && c.k.startsWith('[[],') && i % 50) return; for (const st of ways(c)) jobs.push({ i, k: 'lab', l, p: c.p, n: 1, s: 500, st }); });
  const R = await all(jobs), oops = {}; C.forEach(c => { c.r = 0; c.m = 0; }); jobs.forEach((j, x) => { const c = C[j.i]; c.m = Math.max(c.m, R[x].win); for (const o in R[x].oops) oops[o] = oops[o] || c.p; });
  for (const o of play(l, L.kinds === 2 ? [[], []] : [], 1).oops) oops[o] = [];   // 빈 고리로 풀어놓기도 해 본다
  // 한 판이라도 이긴 것과 드문드문 뽑은 진 것을 여섯 판 더 돌려 절반 넘게 이기면 이기는 고리로 친다
  const again = [], few = C.length > 4000 ? 90 : 7; C.forEach((c, i) => { if (c.m || i % few === 0) for (const st of ways(c)) again.push({ i, k: 'lab', l, p: c.p, n: C.length > 4000 ? 4 : 8, s: 600, st }); });
  const Q = await all(again); again.forEach((j, x) => { const c = C[j.i], v = Q[x].win / j.n; if (v >= c.r) { c.r = v; c.st = j.st; } });
  const T = C.reduce((a, c) => a + c.n, 0), W = C.filter(c => c.r >= 0.5), miss = C.filter((c, i) => !c.m && i % few === 0 && c.r >= 0.5).length;
  return { T, C, W, rate: W.reduce((a, c) => a + c.n, 0) / T, miss, oops };
}
async function lab(l, n, wait) { const L = GE_LABS[l], st = STYLES(l), A = await all(Array.from({ length: 20 }, (_, i) => ({ k: 'lab', l, p: L.ans, n: n / 20, s: 1 + i * n / 20, st: l === 1 || l === 4 ? undefined : st[0], wait }))); const o = { win: 0, t: [], bonus: 0, why: {}, oops: {}, bad: 0 }; for (const a of A) { o.win += a.win; o.t.push(...a.t); o.bonus += a.bonus; o.bad += a.bad; for (const k of ['why', 'oops']) for (const x in a[k]) o[k][x] = (o[k][x] || 0) + a[k][x]; } o.t.sort((a, b) => a - b); o.n = n; return o; }

module.exports = { same, G, play, duel, hand, every, classes, all, lab, sweep, say };
// 대회: 만들 수 있는 모든 고리(위 두 줄)를 친구 열여섯과 붙인다
async function cup(n) {
  const C = classes(every(G.GE_CUP.rows, G.GE_CUP.when, G.GE_CUP.do)), F = GE_PALS.length, T = C.reduce((a, c) => a + c.n, 0);
  const R = await all(C.flatMap((c, i) => GE_PALS.map((f, j) => ({ k: 'duel', a: c.p, b: f.prog, dish: f.dish, n: c.n > 2 ? 2 : 1, s: 1 + (i * 7 + j) % 400 }))));
  const rate = GE_PALS.map((f, j) => C.reduce((a, c, i) => a + c.n * R[i * F + j].w / (c.n > 2 ? 2 : 1), 0) / T); C.forEach((c, i) => { c.w = R.slice(i * F, i * F + F).reduce((a, x) => a + x.w, 0) / (c.n > 2 ? 2 : 1); });
  // 한 판의 운이 섞이니, 많이 이긴 것만 n판씩 다시 붙여 절반 넘게 이긴 친구를 센다
  const S = C.filter(c => c.w >= 11), Q = await all(S.flatMap(c => GE_PALS.map(f => ({ k: 'duel', a: c.p, b: f.prog, dish: f.dish, n, s: 1000 }))));
  S.forEach((c, i) => { const v = Q.slice(i * F, i * F + F); c.v = v.map(x => (x.w * 2 > n ? 'O' : '.')).join(''); c.b = v.filter(x => x.w * 2 > n).length; }); S.sort((a, b) => b.b - a.b);
  return { C, T, rate, S };
}

const med = o => o.t[o.t.length >> 1] || 0;
async function check(full, seat) {
  if (!seat) {
  // 1. 셈의 바탕
  const src = fs.readFileSync(path.join(__dirname, '../src/germ-sim.js'), 'utf8').replace(/\/\/.*/g, '');
  ok(!/Math\.random|document|window\b|\$\(/.test(src.replace(/'window'/g, '')), '셈은 화면도 Math.random도 쓰지 않는다');
  ok([...src.matchAll(/^(?:const|let|function) +(\w+)/gm)].every(m => /^(GE_|ge)/.test(m[1])), '바깥 이름은 모두 GE_나 ge로 시작한다');
  const sum = (l, p, sd) => { const s = play(l, p, sd, 'lead'); return s.t + ':' + s.m.map(m => m.x.toFixed(6) + m.y.toFixed(6)).join() + s.got; };
  ok(GE_LABS.every((L, l) => sum(l, L.ans, 5) === sum(l, L.ans, 5)) && sum(4, GE_LABS[4].ans, 5) !== sum(4, GE_LABS[4].ans, 6), '씨앗이 같으면 같은 일이, 다르면 다른 일이 난다');
  let far = 0; for (const p of [[], [null, ['li', null]]]) for (let sd = 0; sd < 10; sd++) { const s = geSim({ play: true, prog: p, seed: sd }), A = s.m.map(m => [m.x, m.y]); for (let i = 0; i < 300; i++) { s.light = { x: 60, y: 60 }; s.step(); } s.m.forEach((m, i) => { far = Math.max(far, Math.hypot(m.x - A[i][0], m.y - A[i][1])); }); }
  ok(far > 0.5 && far < 14, '안 시킨 꼬물이는 빛을 대도 그 자리에서 흔들리기만 한다(10초에 가장 멀리 ' + far.toFixed(1) + '칸). 반쪽 줄도 같다');
  const L0 = geSim({ lab: 0, prog: [], seed: 1 }); while (!L0.done) L0.step(); ok(L0.why === 'still' && L0.t < 5, '빈 고리는 4초 만에 까닭과 함께 끝난다');
  // 더 볼 것이 없으면 일찍, 까닭에 맞는 글로 끝난다. 정답을 끼우고 빛만 안 켠 아이는 15초까지 기다려 준다
  const soon = (l, p, st) => { const s = play(l, p, 1, st); return s.why + Math.round(s.t); }, Z = [soon(0, [['al', 'go']], 'hold'), soon(1, [['re', 'ea']], 'hold'), soon(2, [['al', 'di']]), soon(0, [['li', 'go']]), soon(8, GE_LABS[8].ans.slice(0, 1))];
  ok(/^tail8,mouth8,hungry8,lamp15/.test(Z.join()), '할 일이 없으면 일찍 끝난다: ' + Z.join(', '));
  {   // 까닭은 본 것과 맞아야 한다
    const end = (lab, prog, w) => { const s = geSim({ lab, prog, seed: 1 }); s.end(-1, w); return s.why; }, E = play(4, [['al', 'ru'], ['al', 'mr']], 1), Z = geSim({ lab: 7, prog: [['li', 'gl']], seed: 1 });
    Z.light = { x: 180, y: 200 }; for (let i = 0; i < 5; i++) Z.step(); Z.light = null; for (const m of Z.m) m.lit = Z.t + 0.8; while (!Z.done) Z.step();
    const got = [end(6, [['re', 'ro']], 'stone'), end(3, [['bl', 'ru'], ['li', 'go']], 'soap'), end(3, [['bl', 'go']], 'soap'), E.why, Z.why].join();
    ok(got === 'stiff,bump,soap,roam,dim', '까닭이 본 것과 맞는다(산 것이 있으면 전부 돌이 아니고, 피하던 꼬물이는 걸어간 것이 아니고, 뛰어다녔으면 멈춘 것이 아니고, 다 켜졌으면 켜진 적이 있다) ' + got);
  }
  { const s = play(7, [['al', 'gl']], 1); ok(s.why === 'blink' && s.t < 10, '저 혼자 켠 불은 두 번 깜박이고 끝난다(' + s.t.toFixed(1) + '초)'); }
  { const s = geSim({ lab: 7, prog: GE_LABS[7].ans, seed: 2 }), h = hand(s, 7, 'spot', 2); let top = 0, low = 9; while (!s.done) { h(); s.step(); if (s.hold) { top = Math.max(top, s.hold); low = Math.min(low, s.hold); } } ok(s.done > 0 && top > 1.4 && top <= 1.5 && low < 0.1 && s.hold === 0 && /초$/.test(s.bonus), '8번의 버티는 시간이 1.5초에서 0으로 준다'); }
  { const s = geSim({ lab: 5, prog: GE_LABS[5].ans, seed: 1 }), h = hand(s, 5, 'lead', 1); while (!s.got) { h(); s.step(); } s.light = null; const t = s.t; while (!s.done) s.step(); ok(s.t - t >= 10 && (s.left <= 0 || GE_WHY[s.why] !== GE_WHY.time), '조금이라도 채웠으면 손을 떼도 10초는 기다린다(' + (s.t - t).toFixed(1) + '초 뒤 ' + s.why + ')'); }
  { const s = duel(GE_PALS[0].prog, GE_PALS[1].prog, 3, GE_PALS[1].dish); ok(s.tally.length === 2 && [0, 1].every(k => 10 + s.tally[k].born - s.tally[1 - k].bit - s.tally[k].popped === s.cnt[k]), '겨룬 뒤의 셈이 맞는다: ' + flat(s.tally)); }
  let early = 0; for (const l of [0, 3, 5, 6, 7, 8, 10]) for (let sd = 1; sd < 11; sd++) if (play(l, GE_LABS[l].ans, sd).t < 14.9) early++;
  ok(early === 0, '정답을 끼우고 빛을 안 켠 채 생각해도 15초 전에는 안 끝난다(어긴 판 ' + early + ')');
  const H0 = geSim({ lab: 2, prog: GE_LABS[2].ans, seed: 3 }), d1 = H0.tap(180, 200), d2 = H0.tap(100, 100); for (let i = 0; i < 31; i++) H0.step(); const d3 = H0.tap(60, 60); ok(d1 && !d2 && d3 && H0.taps === 2 && !geSim({ lab: 1, prog: [], seed: 1 }).tap(1, 1), '톡 치면 국물이 1초에 하나 떨어지고, 다른 실험에서는 안 떨어진다');
  const H1 = geSim({ lab: 10, prog: GE_LABS[10].ans, seed: 1 }); for (let i = 0; i < 60; i++) H1.step(); ok(H1.hear.length === 2 && H1.hear[0][1] === 2 && H1.hear[1].length === 2, '줄마다 듣는 마릿수: ' + flat(H1.hear));
  const H2 = geSim({ lab: 11, prog: [['fr', 'ea']], seed: 1 }); let wide = 0, bites = [], was = 0; while (!H2.done) { H2.step(); for (const m of H2.m) wide = Math.max(wide, m.gape); if (H2.bitten > was) { bites.push(H2.t); was = H2.bitten; } } ok(wide > 0.8 && bites[0] >= 0.45 && bites.every((x, i) => !i || x - bites[i - 1] > 0.24) && H2.m.some(m => m.big > 1.1) && H2.t - bites[10] > 1.4, '친구는 입을 벌렸다가 0.25초에 하나씩 삼키고, 못 이루게 된 뒤 1.5초를 보여 준다');
  const P0 = geSim({ play: true, prog: [['al', 'ru'], ['al', 'ea'], ['al', 'di']], seed: 2 }); for (const k of ['r', 'b', 'soap', 'st', 'me']) P0.put(k, 100, 100); ok(P0.spots.length === 2 && P0.soap.length === 1 && P0.m.length === 10 && P0.m.some(m => m.team === 1 && m.prog.length), '놀이 접시에 빨강·파랑·비누·낯선 것·꼬물이를 떨어뜨린다');
  // 2. 줄의 불이 깜빡이지 않나. 움직임 줄이 바뀌는 횟수와 0.1초도 못 켜진 불을 센다
  let flips = 0, secs = 0, short = 0, lit = 0;
  GE_LABS.forEach((L, l) => { for (let sd = 1; sd < 4; sd++) { const s = geSim({ lab: l, prog: L.ans, seed: sd }), h = hand(s, l, STYLES(l)[0], sd), was = new Map(); while (!s.done) { h(); s.step(); s.ev.length = 0; for (const m of s.m) { if (m.team || m.stone) continue; secs += DT; const mv = m.on.find(i => m.prog[i] && 'goru'.includes(m.prog[i][1])), w = was.get(m.id) || { on: new Map() }; if (w.mv !== mv && w.mv !== undefined) flips++; w.mv = mv; for (const i of m.on) if (!w.on.has(i)) w.on.set(i, s.t); for (const [i, t] of w.on) if (!m.on.includes(i)) { lit++; if (s.t - t < 0.1) short++; w.on.delete(i); } was.set(m.id, w); } } } });
  ok(flips / secs < 0.7 && short / lit < 0.05, '줄의 불이 깜빡이지 않는다(움직임 줄은 한 마리가 1초에 ' + (flips / secs).toFixed(2) + '번 바뀌고, 0.1초도 못 켜진 불은 ' + pc(short / lit) + ')');
  // 3. 실험 열둘
  const seen = {}, first = {};
  for (let l = 0; l < GE_LABS.length; l++) {
    const L = GE_LABS[l], no = l + 1 + '번 ' + L.name + ': ', o = await lab(l, 200), w = await sweep(l);
    for (const k in w.oops) { seen[k] = seen[k] || l + 1; if (l < 4) first[k] = 1; }
    ok(o.win / o.n >= 0.95, no + '본보기 답이 서투른 손으로 200판 중 ' + pc(o.win / o.n) + ' 성공');
    ok(o.bad === 0, no + '판마다 끝이 있고 까닭에 글이 있다');
    ok(med(o) >= 15 && L.time <= 45, no + '길이 가운데값 ' + med(o).toFixed(1) + '초, 종 치는 시각 ' + L.time + '초');
    ok(L.use && ['light', 'tap', 'free', 'none'].includes(L.use.k) && L.use.w.length <= 22 && (L.use.k !== 'light' || L.use.path.length > 1), no + '손이 하는 일이 적혀 있다: ' + (L.use || {}).w);
    // 별 둘째 조건: 본보기로 그냥 하면 30~75%. 방법을 알아야 되는 넷은 그 방법으로 잰다(1번과 6번은 다 모은 뒤 데려가기, 3번은 톡톡 치기, 8번은 잠깐만 켜기)
    const way = { 0: 'gather', 2: 'tap', 5: 'gather', 7: 'brief' }[l], b = way ? (await all([{ k: 'lab', l, p: L.ans, n: 50, s: 1, st: way }]))[0].bonus / 50 : o.bonus / o.n; ok(b >= 0.3 && (way || b <= 0.75) && L.bonus.w && L.hint, no + '별 둘째 조건 「' + L.bonus.w + '」 ' + pc(b) + (way ? '(방법을 알면. 그냥 하면 ' + pc(o.bonus / o.n) + ')' : ''));
    if (![1, 2, 4].includes(l)) { const late = await lab(l, 100, 5); ok(late.win >= 90, no + '빛을 5초 늦게 켜도 ' + late.win + '%'); }
    if (l) ok(w.rate <= 0.25, no + '고리 ' + w.T + '개 가운데 이기는 것 ' + pc(w.rate));
    if (l > 1) ok(w.W.length >= 2, no + '서로 다른 답 ' + w.W.length + '가지. ' + w.W.filter((c, i, A) => A.findIndex(q => q.st === c.st) === i).slice(0, 2).map(c => say(c.p)).join(' | '));
    if (l === 11) { const r = (await all([{ k: 'lab', l, p: [['li', 'go'], ['bl', 'ro']], n: 200, s: 1, st: 'lead' }]))[0]; ok(r.win / 200 >= 0.9, no + '「몇이 돌이 되어 막는다」로도 ' + pc(r.win / 200)); }
    // 통하는 것으로 적어 둔 답(geRight)이 정말 통하나
    { const A = [L.ans, ...(L.also || [])], Q = await all(A.flatMap(p => [...STYLES(l), undefined].map(st => ({ k: 'lab', l, p, n: 40, s: 700, st })))), n = STYLES(l).length + 1, v = A.map((p, i) => Math.max(...Q.slice(i * n, i * n + n).map(x => x.win)) / 40); ok(v.every(x => x >= 0.85) && A.every(p => G.geRight(l, p)) && L.hand && !w.C.some(c => G.geRight(l, c.p) && c.r < 0.5 && c.m === 0), no + '맞다고 알려 주는 고리 ' + A.length + '가지가 정말 통한다(가장 낮은 것 ' + pc(Math.min(...v)) + ')'); }
    if (l === 11) { const r = await all(['lead', 'fast'].map(st => ({ k: 'lab', l, p: [['li', 'go']], n: 200, s: 1, st }))), q = (await all([{ k: 'lab', l, p: [L.ans[1], L.ans[0]], n: 200, s: 1, st: 'lead' }]))[0]; ok(r[0].win <= 40 && r[1].win <= 60, no + '한 줄 답 「빛→따라간다」로는 못 이긴다: 서투른 손 ' + pc(r[0].win / 200) + ', 곧장 끄는 빠른 손 ' + pc(r[1].win / 200) + '. 본보기의 차례를 바꾸면 ' + pc(q.win / 200)); }
    if (l === 3) { const r = (await all([{ k: 'lab', l, p: [L.ans[1], L.ans[0]], n: 200, s: 1, st: 'lead' }]))[0]; ok(r.win / 200 <= 0.3, no + '차례만 바꾸면 ' + pc(r.win / 200)); }
  }
  // 4. 사고
  ok(GE_OOPS.every(o => seen[o.id]), '사고 열둘이 실험에서 저마다 난다: ' + GE_OOPS.map(o => o.name + ' ' + (seen[o.id] || '없음')).join(', '));
  ok(Object.keys(first).length >= 4, '첫 네 실험에서 만날 수 있는 사고 ' + Object.keys(first).length + '가지');
  // 5. 대회와 둘이 겨루기
  const c = await cup(full ? 15 : 5);
  ok(GE_PALS.every(f => ['r', 'b', 'rb'].includes(f.dish.c) && f.dish.soap >= 0 && f.tip), '친구마다 접시와 접시를 알리는 글이 있다');
  GE_PALS.forEach((f, j) => ok(c.rate[j] >= 0.04 && c.rate[j] <= 0.4, '대회 ' + NAME(f.id) + '(' + say(f.prog) + '): 고리 ' + c.T + '개 가운데 이기는 것 ' + pc(c.rate[j])));
  const N = every(2, G.GE_CUP.when, G.GE_CUP.do).filter(p => p[0][1] === 'go' && p[0][0] !== 'al'), first3 = GE_PALS.slice(0, 3), V = await all(N.flatMap((p, i) => first3.map(f => ({ k: 'duel', a: p, b: f.prog, dish: f.dish, n: 1, s: i + 1 })))), nov = first3.map((_, j) => N.reduce((a, _2, i) => a + V[i * 3 + j].w, 0) / N.length);
  ok(nov.every(x => x >= 0.35), '첫 세 친구는 첫 줄에 「무엇→따라간다」만 끼울 줄 아는 아이도 한 판에 ' + nov.map((x, j) => NAME(first3[j].id) + ' ' + pc(x)).join(', ') + '로 이긴다');
  ok(new Set(GE_PALS.map(f => f.bit)).size === 16 && [3, 2, 0, 1, 13, 14, 5, 9, 10, 12, 8, 4, 15, 7, 11, 6].every((id, i) => GE_PALS.find(f => f.bit === i).id === id) && GE_PALS.every(f => f.weak), '친구의 차례를 바꿔도 이긴 기록의 비트는 그대로다');
  ok(c.S[0].b <= 13, '가장 센 고리도 열여섯 중 ' + c.S[0].b + '명까지: ' + say(c.S[0].p) + ' ' + c.S[0].v);
  }
  const same2 = [...GE_PALS.filter((f, i) => full || i % 3 === 0).map(f => f.prog), []]   /* 기본은 여섯 친구만, full이면 모두 */, M = await all(same2.flatMap(p => Array.from({ length: 10 }, (_, i) => ({ k: 'duel', a: p, b: p, n: 20, s: 1 + i * 20 })))), hi = same2.map((p, i) => { const v = M.slice(i * 10, i * 10 + 10); return Math.max(v.reduce((a, x) => a + x.w, 0), v.reduce((a, x) => a + 20 - x.w - x.d, 0)) / 200; });
  // 200판이면 공평해도 우연히 55%를 넘는 것이 나온다. 넘은 고리는 새 씨앗으로 1,000판을 다시 잰다
  for (let i = 0; i < hi.length; i++) if (hi[i] > 0.55) { const v = await all(Array.from({ length: 50 }, (_, k) => ({ k: 'duel', a: same2[i], b: same2[i], n: 20, s: 5000 + k * 20 }))), w = v.reduce((a, x) => a + x.w, 0), d = v.reduce((a, x) => a + x.d, 0); console.log('  다시 잼: ' + (same2[i].length ? say(same2[i]) : '빈 고리') + ' 200판 ' + pc(hi[i]) + ' → 1,000판 ' + pc(Math.max(w, 1000 - w - d) / 1000)); hi[i] = Math.max(w, 1000 - w - d) / 1000; }
  ok(Math.max(...hi) <= 0.55, '같은 고리끼리 붙으면 어느 자리도 ' + pc(Math.max(...hi)) + '를 넘지 않는다');
  // 6. 무게
  const H = geSim({ play: true, prog: [['re', 'go'], ['fr', 'ru'], ['al', 'mr'], ['bl', 'ea'], ['li', 'gl']], seed: 1 }); H.light = { x: 180, y: 200 }; while (H.m.length < 80) H.put('me', 20 + (H.m.length % 10) * 35, 20 + (H.m.length / 10 | 0) * 45); for (let i = 0; i < 12; i++) H.put('soap', 20, 20 + i); H.soap.length = 0; for (let i = 0; i < 300; i++) H.step(); const t = process.hrtime.bigint(); for (let i = 0; i < 300; i++) { H.step(); H.ev.length = 0; } const ms = Number(process.hrtime.bigint() - t) / 3e8;
  ok(H.m.length === 80 && ms <= 2, '80마리에 향기 ' + H.spots.length + '방울일 때 한 걸음 ' + ms.toFixed(2) + 'ms');
}

async function main() {
  const [mode, a] = process.argv.slice(2), t0 = Date.now();
  if (mode === 'lab') for (const l of a ? [a - 1] : GE_LABS.map((_, i) => i)) {
    const o = await lab(l, 200), w = await sweep(l); console.log((l + 1) + ' ' + GE_LABS[l].name + ' 본보기 ' + pc(o.win / o.n) + ' 시간 ' + [0.05, 0.5, 0.95].map(f => (o.t[Math.floor(o.t.length * f)] || 0).toFixed(1)) + ' 특별 ' + pc(o.bonus / o.n), JSON.stringify(o.why), JSON.stringify(o.oops), '| 고리 ' + w.T + '(' + w.C.length + ') 이김 ' + pc(w.rate) + ' 답 ' + w.W.length + ' 놓침 ' + w.miss + ' ' + ((Date.now() - t0) / 1000).toFixed(0) + '초');
    if (a) for (const c of w.W.sort((x, y) => y.n - x.n).slice(0, 40)) console.log('  ', c.r.toFixed(2), c.n, c.st || '', say(c.p));
  }
  if (mode === 'cup') { const o = await cup(+a || 9); console.log('고리 ' + o.T + '(' + o.C.length + ')'); GE_PALS.forEach((f, j) => console.log(NAME(f.id).padEnd(4) + ' ' + pc(o.rate[j]) + ' ' + say(f.prog))); for (const c of o.S.slice(0, 25)) console.log(c.b, c.v, say(c.p)); console.log(((Date.now() - t0) / 1000).toFixed(0) + '초'); }
  if (mode === 'seat') await check(false, true);
  if (!mode || mode === 'full') await check(mode === 'full');
  crew && crew.forEach(w => w.terminate());
  if (bad) process.exitCode = 1;
}
if (isMainThread && require.main === module) main();
