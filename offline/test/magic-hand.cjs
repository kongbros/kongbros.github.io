// 엄지로 그린 획을 흉내 낸다. who: 0 = 6학년, 1 = 3학년, 2 = 3학년이 흔들리는 버스에서, 3 = 3학년이 거친 길에서(최악)
// 돌려주는 것은 화면 좌표의 점들(60Hz로 들어오는 손가락 자리와 똑같은 간격)
let S = 1; const seed = n => { S = n >>> 0 || 1; }, R = () => { S ^= S << 13; S >>>= 0; S ^= S >>> 17; S ^= S << 5; S >>>= 0; return S / 4294967296; };
const N = (m, s) => { let u = 0; while (!u) u = R(); return m + s * Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185 * R()); }, U = (a, b) => a + (b - a) * R(), pick = L => L[Math.floor(R() * L.length)];
const HAND = [
  //  꼭짓점 흔들림, 크기 비율 흔들림, 기울기, 엄지 호, 모서리 둥글림, 닫힘 어긋남, 낮은 흔들림, 미끄럼(처음·끝 꼬리), 덜 그림, 덜컹(초당), 덜컹 크기, 그리는 시간 배율
  { v: .05, asp: .13, rot: 7, arc: .25, round: .10, gap: .06, wob: .018, tail: .05, cut: .01, bump: 0, amp: 0, slow: .55 },
  { v: .085, asp: .22, rot: 11, arc: .45, round: .16, gap: .11, wob: .032, tail: .08, cut: .04, bump: 0, amp: 0, slow: .85 },
  { v: .095, asp: .24, rot: 13, arc: .5, round: .17, gap: .12, wob: .04, tail: .09, cut: .05, bump: 1.6, amp: 9, slow: .85 },
  { v: .11, asp: .28, rot: 16, arc: .6, round: .2, gap: .15, wob: .055, tail: .11, cut: .07, bump: 3, amp: 15, slow: .9 },
];
const arcPts = (cx, cy, r, a, sweep, n, asp, grow) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), q = r * (1 + (grow || 0) * t); return [cx + Math.cos(a + sweep * t) * q, cy + Math.sin(a + sweep * t) * q * (asp || 1)]; });
// 모양의 뼈대. 0~1 칸 안. 아이마다 다른 버릇(시작 자리, 방향, 마디 수)을 섞는다. [점들, 뾰족한가, 걸리는 시간(초, 사람 표본 중앙값)]
const SHAPE = {
  line(h) { const a = N(90, 10) * Math.PI / 180; return [[[.5 - Math.cos(a) * .5, .5 - Math.sin(a) * .5], [.5 + Math.cos(a) * .5, .5 + Math.sin(a) * .5]], 1, .47]; },
  circle(h) { const d = R() < .75 ? -1 : 1, sw = d * (6.283 + N(.05, h.gap * 5)); return [arcPts(.5, .5, .5, N(-1.57, .7), sw, 40, 1, N(0, h.gap)), 0, 1.0]; },
  vee(h) { const f = R() < .8, w = U(.3, .5), P = [[.5 - w, N(0, .06)], [N(.5, .06), 1], [.5 + w, N(0, .06)]]; return [f ? P : P.reverse(), 1, .75]; },
  tri(h) { const k = [[.5, 0], [0, 1], [1, 1]], s = R() < .65 ? 0 : 1, d = R() < .7 ? 1 : 2, P = [0, 1, 2, 3].map(i => k[(s + i * d) % 3].slice()); const g = N(0, h.gap * 1.3), a = P[2], b = P[3]; P[3] = [b[0] + (b[0] - a[0]) * g, b[1] + (b[1] - a[1]) * g]; return [P, 1, 1.4]; },
  zig(h) { const n = R() < .8 ? 3 : R() < .8 ? 4 : 5, f = R() < .75 ? 0 : 1, o = U(-.18, .1), P = Array.from({ length: n + 1 }, (_, i) => [.5 + (i % 2 ^ f ? -.28 : .28), i / n + (i && i < n ? (i % 2 ? -o : o) * .5 : 0)]); return [R() < .92 ? P : P.reverse(), 1, 1.25]; },
  spiral(h) { const t = clampN(N(2.4, h === HAND[0] ? .35 : .55), 1.35, 4), d = R() < .6 ? 1 : -1, inn = R() < .6, n = 90, a0 = U(0, 6.28), P = Array.from({ length: n }, (_, i) => { const q = i / (n - 1), r = .5 * (.12 + .88 * q), a = a0 + d * q * t * 6.283; return [.5 + Math.cos(a) * r, .5 + Math.sin(a) * r]; }); return [inn ? P : P.reverse(), 0, 1.7]; },
  wave(h) { const c = pick([1.5, 1.5, 2, 2, 2.5, 3]), am = U(.13, .26), f = R() < .5 ? 1 : -1, n = 60; const P = Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return [t, .5 + f * Math.sin(t * c * 6.283) * am]; }); return [R() < .9 ? P : P.reverse(), 0, 1.15]; },
  heart(h) { const n = 60, P = Array.from({ length: n }, (_, i) => { const t = i / (n - 1) * 6.283; return [.5 + .5 * Math.pow(Math.sin(t), 3), .44 - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 32]; }); if (R() < .5) P.forEach(p => { p[0] = 1 - p[0]; }); return [P, .5, 1.7]; },
  star(h) { const s = Math.floor(R() * 5), d = R() < .6 ? 2 : 3, k = i => { const a = -1.571 + (s + i * d) * 1.2566; return [.5 + Math.cos(a) * .5, .5 + Math.sin(a) * .5]; }, P = [0, 1, 2, 3, 4, 5].map(k), g = N(0, h.gap); P[5] = [P[5][0] + (P[5][0] - P[4][0]) * g, P[5][1] + (P[5][1] - P[4][1]) * g]; return [P, 1, 2.0]; },
  eight(h) { const n = 70, a0 = pick([0, 1.571, 4.712, 0]), d = R() < .5 ? 1 : -1, sw = 6.283 + N(0, h.gap * 4); return [Array.from({ length: n }, (_, i) => { const t = a0 + d * i / (n - 1) * sw; return [.5 + .5 * Math.cos(t), .5 + .27 * Math.sin(2 * t)]; }), 0, 1.5]; },
};
const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
function resamp(P, n) { let L = 0; const D = [0]; for (let i = 1; i < P.length; i++) D.push(L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const o = []; let j = 1; for (let i = 0; i < n; i++) { const t = L * i / (n - 1); while (j < P.length - 1 && D[j] < t) j++; const f = (t - D[j - 1]) / (D[j] - D[j - 1] || 1); o.push([P[j - 1][0] + (P[j][0] - P[j - 1][0]) * f, P[j - 1][1] + (P[j][1] - P[j - 1][1]) * f]); } return o; }
// 뼈대 → 손으로 그린 획
function finish(P, h, round, dur, size) {
  const c = P.slice(); let Q = resamp(c, 120);
  // 엄지는 뿌리를 가운데로 돌아 곧은 선도 휜다
  const k = N(0, h.arc) ; Q = Q.map(([x, y]) => { const u = x - .5, v = y - .5; return [u + k * .5 * v * v, v + k * .35 * u * u]; });
  // 모서리 둥글림: 손이 빠르면 꼭짓점을 잘라 먹는다
  const w = Math.max(0, Math.round(120 * h.round * U(.3, 1) * (round ? .5 : .3))); if (w) Q = Q.map((_, i) => { let a = 0, b = 0, n = 0; for (let j = Math.max(0, i - w); j <= Math.min(119, i + w); j++) { a += Q[j][0]; b += Q[j][1]; n++; } return [a / n, b / n]; });
  const ax = Math.exp(N(0, h.asp)), ro = N(0, h.rot) * Math.PI / 180, ca = Math.cos(ro), sa = Math.sin(ro);
  // 느린 손떨림: 사인 셋
  const wq = Math.min(1, dur / 1.2) * h.wob, W = [1, 2, 3].map(f => [N(0, wq), N(0, wq), U(0, 6.28), f * U(.7, 1.3)]);   // 빨리 긋는 획은 덜 떨린다
  Q = Q.map(([x, y], i) => { const t = i / 119; x *= ax; y /= ax; let a = x * ca - y * sa, b = x * sa + y * ca; for (const [p, q, r, f] of W) { a += p * Math.sin(r + t * f * 6.283); b += q * Math.cos(r * 1.7 + t * f * 6.283); } return [a * size, b * size]; });
  // 처음과 끝의 꼬리
  for (const e of [0, 1]) if (R() < .5) { const l = Math.abs(N(0, h.tail)) * size, a = U(0, 6.283), p = e ? Q[Q.length - 1] : Q[0], q = [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l]; e ? Q.push(q) : Q.unshift(q); }
  // 덜 그리고 손을 뗌
  if (R() < h.cut) Q = Q.slice(0, Math.floor(Q.length * U(.78, .95)));
  // 60Hz로 읽는다. 손은 꺾이는 데서 느려진다(대략): 고르게 두되 처음과 끝만 늦춘다
  const T = Math.max(.16, dur * h.slow * Math.exp(N(0, .25))), n = Math.max(6, Math.round(T * 60)), L = resamp(Q, 400), out = [], B = [];
  if (h.bump) { let t = -Math.log(R() || .5) / h.bump; while (t < T) { const a = U(0, 6.283); B.push([t, Math.cos(a) * h.amp * U(.5, 1.4), Math.sin(a) * h.amp * U(.5, 1.4), U(7, 13)]); t += -Math.log(R() || .5) / h.bump; } }
  for (let i = 0; i < n; i++) { const u = i / (n - 1), s = u * .7 + (u * u * (3 - 2 * u)) * .3, p = L[Math.min(399, Math.round(s * 399))]; let x = p[0], y = p[1]; for (const [t0, bx, by, f] of B) { const d = u * T - t0; if (d > 0 && d < .4) { const e = Math.exp(-d * 9) * Math.sin(d * f * 3.2); x += bx * e * 1.6; y += by * e * 1.6; } } out.push([Math.round(x * 10) / 10, Math.round(y * 10) / 10]); }
  out.time = T; return out;
}
function draw(name, who, size) {
  const h = HAND[who]; let [P, round, dur] = SHAPE[name](h); P = P.map(p => p.slice());
  if (P.length < 10) P = P.map(p => [p[0] + N(0, h.v), p[1] + N(0, h.v)]); else { const a = [1, 2].map(() => [N(0, h.v * .5), N(0, h.v * .5), U(0, 6.28)]); P = P.map((p, i) => { const t = i / P.length * 6.283; let [x, y] = p; a.forEach(([u, v, r], f) => { x += u * Math.sin(r + t * (f + 1)); y += v * Math.cos(r + t * (f + 1)); }); return [x, y]; }); }
  return finish(P, h, round, dur, size || U(62, 150));
}
// 아무렇게나 긋기: 안 보고 문지르는 손. kind 0 짧은 톡, 1 짧은 긋기, 2 마구 문지름, 3 떠도는 선, 4 네모
function scrib(kind, who) { const h = HAND[who || 1], s = U(60, 150); let P;
  if (kind === 0) P = [[0, 0], [N(0, .06), N(0, .06)]]; else if (kind === 1) P = [[0, 0], [N(0, .4), N(0, .4)]];
  else if (kind === 2) { P = [[R(), R()]]; const n = 6 + Math.floor(R() * 7); for (let i = 0; i < n; i++) P.push([R(), R()]); }
  else if (kind === 3) { P = [[.5, .5]]; let a = U(0, 6.28); for (let i = 0; i < 24; i++) { a += N(0, .75); const q = P[P.length - 1]; P.push([q[0] + Math.cos(a) * .13, q[1] + Math.sin(a) * .13]); } }
  else P = [[0, 0], [0, 1], [1, 1], [1, 0], [0, 0]];
  return finish(P, h, 1, kind === 2 ? 1.4 : kind === 3 ? 1.2 : kind === 4 ? 1.7 : .25, s); }
module.exports = { seed, R, N, U, pick, HAND, SHAPE, draw, scrib, resamp, finish };
