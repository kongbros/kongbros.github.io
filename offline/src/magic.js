// 그린 획 읽기. 이 파일은 그대로 src/magic.js에 옮겨 쓸 수 있다(최상위 이름은 모두 mg 또는 MG_).
// mgRead(점들) → { line: 0.93, circle: 0.41, ... }  점들은 [[x, y], ...] 화면 좌표
// 1) 길이를 고르게 32점으로 나눠 다듬고 2) 본보기와 자리·방향을 견주고 3) 재는 값 일곱이 그 모양의 테두리를 벗어난 만큼 깎는다
const MG_N = 32,
  mgRing = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
// 고르게 n점. 이웃과 두 번 평균 내어 덜컹거린 자국을 지운다
function mgEven(P, n) {
  const D = [0];
  let L = 0;
  for (let i = 1; i < P.length; i++) D.push((L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])));
  let j = 1,
    Q = Array.from({ length: n }, (_, i) => {
      const t = (L * i) / (n - 1);
      while (j < P.length - 1 && D[j] < t) j++;
      const f = (t - D[j - 1]) / (D[j] - D[j - 1] || 1),
        a = P[j - 1],
        b = P[j];
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    });
  for (let r = 0; r < 2; r++) Q = Q.map((p, i) => (i && i < n - 1 ? [0, 1].map(k => (Q[i - 1][k] + p[k] * 2 + Q[i + 1][k]) / 4) : p));
  Q.len = L;
  return Q;
}
// 가운데 0, 크기 1. wide면 납작한 것을 펴서 견준다(납작한 세모도 세모). 뒤에 토막마다의 방향을 붙인다
function mgNorm(Q, wide) {
  const n = Q.length,
    m = [0, 1].map(k => Q.reduce((s, p) => s + p[k], 0) / n),
    s = [0, 1].map(k => Math.sqrt(Q.reduce((a, p) => a + (p[k] - m[k]) ** 2, 1e-6)));
  const w = wide ? Math.max(0.35, Math.min(2.8, s[0] / s[1])) : 1,
    z = 1 / Math.hypot(s[0] / w, s[1]),
    o = Q.map(p => [((p[0] - m[0]) / w) * z, (p[1] - m[1]) * z]);
  o.dir = o.slice(1).map((p, i) => {
    const u = p[0] - o[i][0],
      v = p[1] - o[i][1],
      l = (Math.hypot(u, v) || 1) * Math.sqrt(n - 1);
    return [u / l, v / l];
  });
  return o;
}
// 본보기: p 그림들, shut 닫힌 모양(어디서 시작해도 된다), flip 뒤집어도 된다, wide 납작해도 된다, turn 기울여도 되는 만큼(라디안)
const MG_TPL = {
  line: { p: [[[0, 0], [0, 1]]], turn: 9 },
  circle: { p: [mgRing(40, t => [Math.cos(t * 6.283), Math.sin(t * 6.283)])], shut: 1, wide: 1, turn: 9 },
  zig: {
    p: [
      [[.8, 0], [.2, .45], [.8, .5], [.2, 1]],
      ...[3, 4, 5, 6, 7, 8].flatMap(n => [0.6, 1].map(w => Array.from({ length: n + 1 }, (_, i) => [i % 2 ? 0 : w, (i / n) * (n > 5 ? 1.3 : 1)])))
    ],
    flip: 1,
    turn: 9
  }, // 세 토막부터 여덟 토막까지. 누워 있어도 된다
  vee: { p: [[[0, 0], [.5, 1], [1, 0]], [[0, 0], [.35, 1], [.7, 0]]], turn: 0.6 },
  spiral: {
    p: [1.7, 2, 2.5, 3, 3.6, 4.3].map(k => mgRing(60, t => [Math.cos(t * k * 6.283) * (0.12 + t), Math.sin(t * k * 6.283) * (0.12 + t)])),
    flip: 1,
    wide: 1,
    turn: 9
  },
  tri: { p: [[[.5, 0], [0, 1], [1, 1], [.5, 0]]], shut: 1, wide: 1, turn: 0.5 },
  eight: { p: [mgRing(50, t => [Math.cos(t * 6.283) * 0.5, Math.sin(t * 12.566) * 0.25])], shut: 1, flip: 1, turn: 9 },
  star: { p: [mgRing(5, t => [Math.sin(t * 12.566), -Math.cos(t * 12.566)])], shut: 1, wide: 1, turn: 9 },
  heart: {
    p: [
      mgRing(50, t => {
        t *= 6.283;
        return [0.5 * Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 32];
      })
    ],
    shut: 1,
    wide: 1,
    turn: 0.45
  }
};
for (const k in MG_TPL) {
  const T = MG_TPL[k];
  T.L = [];
  for (const p of T.p)
    for (const m of T.flip ? [1, -1] : [1])
      for (const back of [0, 1]) {
        const E = mgEven(
          p.map(v => [v[0] * m, v[1]]),
          MG_N
        );
        if (back) E.reverse();
        for (let s = 0; s < (T.shut ? MG_N : 1); s += 2) T.L.push(mgNorm(T.shut ? E.map((_, i) => E[(i + s) % (MG_N - 1)]) : E, T.wide));
      }
}
// 화면에 떠 있는 무늬(on) 가운데서 고른다. pool 그 밤에 나오는 무늬, secret 지금 쓸 수 있는 비밀 주문, size 그린 크기. 빈 글이면 못 읽은 것이고 벌이 없다
function mgChoose(r, on, pool, secret, size) {
  let top = null,
    a = null;
  for (const k in r) {
    if (!top || r[k] > r[top]) top = k;
    if (on.has(k) && (!a || r[k] > r[a])) a = k;
  }
  if (secret[top] && r[top] > 0.76 && (!a || r[top] - r[a] > 0.04)) return top;
  if (a && r[a] > 0.6 && r[a] > r[top] - 0.25) return a;
  return r[top] > 0.8 && size >= 44 && pool.includes(top) ? top : ''; // 뚜렷하게 딴 모양일 때만 헛주문. 스친 손은 봐준다
}
// 문지기: [재는 값, 아래 끝, 위 끝, 벗어난 만큼 깎는 세기]. str 곧음(끝 사이 거리÷길이) gap 끝 사이 틈(÷크기) turn 돈 바퀴 back 되돌아 꺾인 바퀴 cor 모서리 셋의 몫 tail 끝이 가운데에 가까운 정도 long 길이(÷크기)
const MG_GATE = {
  line: [['str', 0.92, 9, 1.6]],
  circle: [
    ['turn', 0.74, 1.06, 0.75],
    ['gap', -9, 0.59, 0.5],
    ['cor', -9, 0.69, 0.55],
    ['back', -9, 0.1, 0.3]
  ],
  zig: [
    ['back', 0.65, 9, 0.75],
    ['str', -9, 0.92, 1.6],
    ['gap', 0.75, 9, 0.95],
    ['cor', 0.72, 9, 0.4]
  ],
  vee: [
    ['turn', 0.11, 0.43, 0.55],
    ['gap', 0.22, 9, 0.7],
    ['str', -9, 0.72, 1.2],
    ['back', -9, 0.48, 0.35]
  ],
  spiral: [
    ['turn', 0.78, 9, 0.8],
    ['tail', -9, 0.31, 0.7],
    ['cor', -9, 0.48, 0.7]
  ],
  tri: [
    ['turn', 0.11, 0.95, 0.65],
    ['gap', -9, 0.4, 0.45],
    ['cor', 0.62, 9, 0.7]
  ],
  eight: [
    ['turn', -9, 0.5, 0.6],
    ['back', 0.46, 1.99, 0.5],
    ['gap', -9, 0.55, 0.5]
  ],
  star: [
    ['long', 2.78, 9, 0.2],
    ['turn', 0.6, 2, 0.35],
    ['cor', 0.58, 9, 1.25],
    ['gap', -9, 0.6, 0.4]
  ],
  heart: [
    ['turn', 0.92, 1.31, 0.4],
    ['gap', -9, 0.25, 0.55],
    ['tail', -9, 0.62, 0.5]
  ]
};
function mgMeasure(P) {
  const Q = mgEven(P, 48),
    n = 48,
    c = [0, 1].map(k => Q.reduce((s, p) => s + p[k], 0) / n),
    far = p => Math.hypot(p[0] - c[0], p[1] - c[1]),
    span = k => Math.max(...Q.map(p => p[k])) - Math.min(...Q.map(p => p[k]));
  const size = Math.max(span(0), span(1), 1),
    ends = Math.hypot(Q[0][0] - Q[n - 1][0], Q[0][1] - Q[n - 1][1]),
    dir = Q.slice(2).map((p, i) => Math.atan2(p[1] - Q[i][1], p[0] - Q[i][0]));
  const bend = dir.slice(2).map((a, i) => {
    let d = a - dir[i];
    if (d > Math.PI) d -= 6.283185;
    if (d < -Math.PI) d += 6.283185;
    return d / 2;
  });
  let net = 0,
    all = 1e-6;
  for (const b of bend) {
    net += b;
    all += Math.abs(b);
  }
  const win = bend.map((_, i) => {
      let s = 0;
      for (let j = i - 2; j <= i + 2; j++) s += bend[j] || 0;
      return Math.abs(s);
    }),
    used = [];
  let cor = 0;
  for (let k = 0; k < 3; k++) {
    let b = -1;
    win.forEach((v, i) => {
      if (used.every(u => Math.abs(u - i) > 5) && (b < 0 || v > win[b])) b = i;
    });
    used.push(b);
    cor += win[b];
  }
  return {
    str: ends / Q.len,
    gap: ends / size,
    turn: Math.abs(net) / 6.283,
    back: (all - Math.abs(net)) / 6.283,
    cor: cor / all,
    tail: Math.min(far(Q[0]), far(Q[n - 1])) / Math.max(...Q.map(far)),
    long: Q.len / size,
    size
  };
}
function mgRead(P) {
  const E = mgEven(P, MG_N),
    A = mgNorm(E),
    B = mgNorm(E, 1),
    f = mgMeasure(P),
    out = {};
  for (const k in MG_TPL) {
    const T = MG_TPL[k],
      Q = T.wide ? B : A;
    let best = -1;
    for (const t of T.L) {
      let a = 0,
        b = 0;
      for (let i = 0; i < MG_N; i++) {
        a += Q[i][0] * t[i][0] + Q[i][1] * t[i][1];
        b += Q[i][1] * t[i][0] - Q[i][0] * t[i][1];
      }
      for (let i = 0; i < MG_N - 1; i++) {
        const u = Q.dir[i],
          v = t.dir[i];
        a += u[0] * v[0] + u[1] * v[1];
        b += u[1] * v[0] - u[0] * v[1];
      }
      const r = Math.max(-T.turn, Math.min(T.turn, Math.atan2(b, a)));
      best = Math.max(best, (a * Math.cos(r) + b * Math.sin(r)) / 2);
    }
    out[k] = MG_GATE[k].reduce((s, [n, lo, hi, w]) => s - w * Math.max(0, lo - f[n], f[n] - hi), best) + (k === 'circle' || k === 'line' ? 0.03 : 0);
  } // 흔들린 동그라미가 세모로, 흔들린 줄이 번개로 기울어서 조금 얹는다
  return out;
}
// 놀이의 셈(그림 없음). 봇과 시제품이 같은 것을 쓴다. 그대로 src/magic.js에 옮겨 쓸 수 있다
// 자리: 놀이칸은 가로 390(넓은 화면이면 가운데), 이불 높이 by. 좌표는 모두 놀이칸 안
const mgRnd = (a, b) => a + Math.random() * (b - a),
  mgPick = L => L[Math.floor(Math.random() * L.length)];
const MG_TOP = 76,
  MG_BED = [76, 195, 314];
// 모든 밤에 같은 것. fall 나타나서 이불에 닿기까지(초), shake 이불 위에서 달그락거리는 시간(초). 이 둘은 뒤로 가도 줄이지 않는다
const MG_BASE = { fall: 9, shake: 1.2, calm: 12, jam: 0.8, turn: 4.2, point: 5.5, kinds: 3, solo: 0.3, trio: 0.22, duo: 0.3, bell: 0.09 };
const MG_TEACH = { circle: 0, line: 1, zig: 2, vee: 3, spiral: 5, tri: 7, eight: 9 }; // 몇째 밤부터 덤이 붙나
function mgNight(L0, by = 590) {
  const L = Object.assign({}, MG_BASE, L0),
    v = (by - 28 - MG_TOP) / L.fall,
    has = k => MG_TEACH[k] <= L.no;
  const s = {
    t: 0,
    o: [],
    bed: [1, 1, 1],
    flower: [0, 0, 0],
    left: L.n,
    wait: 0.2,
    slow: 0,
    run: 1,
    mark: L.m[0],
    turn: 0,
    top: 1,
    z: 0,
    zt: 0,
    deaf: 0,
    by: null,
    why: {},
    jam: 0,
    big: 0,
    pts: 0,
    slept: 0,
    miss: 0,
    casts: 0,
    over: 0,
    star: 1,
    heart: 1,
    hush: 0,
    id: 0,
    got: {},
    bells: 0,
    bw: 0,
    bx: 195
  };
  // 지금 그 물건에 보이는(걸리는) 무늬. 상자는 두 무늬가 번갈아 보이고, 바뀐 뒤 0.8초는 앞의 것도 받아 준다
  const flip = o => Math.floor((s.t - o.born) / L.turn),
    face = o => (o.k === 'box' ? o.m[flip(o) % 2] : o.k === 'clock' ? (o.go < 0 ? '' : o.m[o.at]) : o.m[0]);
  const fits = (o, m) =>
    face(o) === m ||
    (o.k === 'box' && (s.t - o.born) % L.turn < 0.8 && flip(o) > 0 && o.m[(flip(o) + 1) % 2] === m) ||
    (o.k === 'clock' && o.go < 0.8 && o.was === m);
  const up = () => s.o.filter(o => !o.gone && !o.nap);
  const seen = () => new Set(up().flatMap(o => (o.k === 'box' || o.k === 'clock' ? o.m : [face(o)]))); // 획을 시작할 때 불러 둔다. 그때 있던 무늬면 그사이 사라졌어도 헛주문이 아니다
  function put(k, m, x, more) {
    const o = Object.assign({ id: ++s.id, k, m, x, y: MG_TOP, sp: 1, born: s.t, on: 0 }, more);
    s.o.push(o);
    return o;
  }
  function send() {
    if (s.run <= 0 && L.bell && !s.bells && s.t > 6 && Math.random() < L.bell) {
      s.bells = 3 + Math.floor(Math.random() * 3);
      s.bw = 0;
      s.bx = mgRnd(110, 280);
      return;
    } // 작은 종 무리. 콕 찍으면 하나씩 잔다
    if (s.run <= 0) {
      // 배운 무늬 가운데 하나는 늘 화면에 없게 한다. 안 보고 돌려 그리는 손이 못 이기게
      if (--s.turn <= 0) {
        s.turn = 2 + Math.floor(Math.random() * 3);
        s.top = Math.random() < L.solo ? 1 : Math.max(1, Math.min(Math.floor(L.kinds + Math.random()), L.m.length - 1));
      }
      const on = new Set(
          up()
            .filter(o => o.k !== 'guest' && o.k !== 'clock' && o.k !== 'bell')
            .flatMap(o => o.m)
        ),
        ok = L.m.filter(m => on.has(m) || on.size < s.top),
        c = ok.length ? ok : L.m;
      s.mark = mgPick(c.length > 1 && Math.random() < 0.7 ? c.filter(m => m !== s.mark) : c);
      const r = Math.random();
      s.run = r < L.trio ? 3 : r < L.trio + L.duo ? 2 : 1;
    }
    s.run--;
    s.left--;
    let x = 195;
    for (let i = 0; i < 14; i++) {
      x = mgRnd(40, 350);
      if (!s.o.some(o => o.y < MG_TOP + 95 && Math.abs(o.x - x) < 62)) break;
    }
    const q = Math.random(),
      k = L.odd && q < L.odd[1] ? L.odd[0] : 'n',
      two = () => mgPick(L.m.length > 1 ? L.m.filter(m => m !== s.mark) : L.m);
    if (k === 'broom') return put(k, [s.mark], x, { sp: 1.8, hold: 0.9 });
    if (k === 'box') return put(k, [s.mark, two()], x);
    if (k === 'pair' && s.left > 0) {
      const a = put(k, [s.mark], x, { sp: 0.85 }),
        b = put(k, [two()], x < 195 ? x + 110 : x - 110, { sp: 0.85 });
      a.tie = b;
      b.tie = a;
      s.left--;
      return a;
    }
    return put(k === 'pair' ? 'n' : k, L.fold && k === 'n' && Math.random() < L.fold ? [s.mark, two()] : [s.mark], x); // fold: 두 번 그려야 자는 것의 비율
  }
  function sleep(o, why) {
    // 하나 재우기. 재운 것(또는 벗긴 겹)의 수를 돌려준다
    if (o.gone || o.nap) return 0;
    if (o.k === 'guest') {
      o.m.shift();
      o.on = 0;
      o.y = Math.max(MG_TOP + 30, o.y - 44);
      if (!o.m.length) {
        o.gone = 1;
        s.over = 1;
      }
      return 1;
    }
    if (o.k === 'clock') {
      o.m[why && o.was === why && o.m[o.old] === why && o.m[o.at] !== why ? o.old : o.at] = null;
      o.was = null;
      if (o.m.every(m => !m)) {
        o.gone = 1;
        s.over = 1;
      } else if (!o.m[o.at]) {
        o.go = -0.7;
        while (!o.m[o.at]) o.at = (o.at + 1) % o.m.length;
      }
      return 1;
    }
    if (o.m.length > 1 && o.k !== 'box') {
      o.m.shift();
      o.on = 0;
      o.y = Math.max(MG_TOP, o.y - 18);
      return 1;
    }
    if (o.tie && !o.tie.gone && !o.tie.nap) {
      o.nap = 4.5;
      o.on = 0;
      return 1;
    } // 짝은 4.5초 안에 둘 다 재워야 한다
    o.gone = 1;
    s.slept++;
    if (o.tie && o.tie.nap) {
      o.tie.gone = 1;
      s.slept++;
    }
    return 1;
  }
  // 소리: 첫 소리에 잠이 얕아지고(z 하나), 얕은 잠일 때 또 나면 한 명씩 깬다. 12초 조용하면 다시 깊이 잔다. 한꺼번에 울린 종은 한 번으로 친다
  function noise(why, x) {
    if (why === 'bell') s.rang = x;
    if (s.deaf > 0) return;
    s.zt = 0;
    s.deaf = 1.5;
    if (s.z) wake(x || 195, why);
    else s.z = 1;
  }
  function wake(x, why) {
    if (s.hush > 0) return -1; // 하트: 12초 동안 아무도 안 깬다
    let b = -1;
    MG_BED.forEach((q, i) => {
      if (s.bed[i] && (b < 0 || Math.abs(q - x) < Math.abs(MG_BED[b] - x))) b = i;
    });
    if (b < 0) return -1;
    if (s.flower[b] && why !== 'loud') {
      s.flower[b] = 0;
      return -1;
    }
    s.bed[b] = 0;
    s.why[why] = (s.why[why] || 0) + 1;
    s.by = why;
    if (s.bed.every(q => !q)) s.over = -1;
    return b;
  }
  // 주문 하나. d = { seen 획을 시작할 때 떠 있던 무늬, size 그린 크기(px), dir 줄을 그은 쪽(단위 벡터), bends 번개의 꺾인 수, turns 회오리의 바퀴 }. 돌려주는 값: { n 잠든 수, hit [가장 급한 것], more [덤으로 걸린 것] } 또는 { loud: 1 } 또는 null
  function cast(m, d) {
    s.casts++;
    d = Object.assign({ size: 90, dir: [0, -1], bends: 2, turns: 2 }, d);
    if (m === 'star') {
      if (!s.star) return null;
      s.star = 0;
      const a = up().filter(o => o.k !== 'clock');
      let n = 0;
      for (const o of a) {
        if (o.tie) o.tie = null;
        n += sleep(o);
      }
      s.pts += n * 10;
      return { n, hit: a, more: [], secret: 1 };
    }
    if (m === 'heart') {
      if (!s.heart) return null;
      s.heart = 0;
      s.hush = 12;
      s.z = 0;
      return { n: 0, hit: [], more: [], secret: 2 };
    }
    const T = up()
      .filter(o => fits(o, m))
      .sort((a, b) => b.y - a.y);
    if (m === 'dot') {
      if (!T.length) return null;
      const e = d.at ? o => Math.hypot(o.x - d.at[0], o.y - d.at[1]) : null,
        n = e && T.slice().sort((a, b) => e(a) - e(b))[0];
      if (n && e(n) < 60) T[0] = n; // 누른 종이 잔다. 허공을 누르면 가장 급한 것
      sleep(T[0]);
      s.pts += 10;
      return { n: 1, hit: [T[0]], more: [] };
    }
    if (!T.length) {
      if (!up().length || (d.seen && d.seen.has(m))) return null;
      s.miss++;
      s.jam = L.jam;
      noise('loud');
      return { loud: 1 };
    }
    const t = T[0],
      x = t.x,
      y = t.y,
      more = [];
    let n = 0;
    for (const o of T) n += sleep(o, m);
    const rest = () => up().filter(o => !T.includes(o) && !more.includes(o) && o.k !== 'clock'),
      take = o => {
        more.push(o);
        n += sleep(o);
      };
    if (m === 'circle' && has(m)) {
      const r = 30 + d.size * 0.36;
      for (const o of rest()) if (o.y < y && Math.abs(o.x - x) < r) take(o);
    } // 방울: 떠오르며 위에 있는 것을 태운다. 크게 그릴수록 넓다
    if (m === 'line' && has(m))
      for (const o of rest()) {
        const a = (o.x - x) * d.dir[0] + (o.y - y) * d.dir[1],
          e = Math.abs((o.x - x) * d.dir[1] - (o.y - y) * d.dir[0]);
        if (a > 0 && a < d.size * 2.6 && e < 38) take(o);
      } // 줄: 그은 쪽으로 날아가며 부딪힌 것을 데려간다. 길수록 멀리
    if (m === 'zig' && has(m)) {
      let a = x,
        b = y;
      for (let i = 0; i < d.bends; i++) {
        const c = rest()
          .map(o => [Math.hypot(o.x - a, o.y - b), o])
          .filter(q => q[0] < 135)
          .sort((p, q) => p[0] - q[0])[0];
        if (!c) break;
        a = c[1].x;
        b = c[1].y;
        take(c[1]);
      }
    } // 번개: 꺾은 수만큼 옮겨붙는다
    if (m === 'spiral' && has(m)) {
      const r = 40 + 30 * d.turns;
      for (const o of rest()) {
        const e = Math.hypot(o.x - x, o.y - y);
        if (e < r) take(o);
        else if (o.k !== 'guest') {
          o.x += (x - o.x) * 0.4;
          o.y = Math.max(MG_TOP, o.y - 34);
          o.on = 0;
        }
      }
    } // 회오리: 가까운 것은 빨려 들고 먼 것은 끌려온다. 많이 돌릴수록 넓다
    if (m === 'eight' && has(m))
      for (let i = 0; i < (d.size > 115 ? 2 : 1); i++) {
        const c = rest().sort((p, q) => q.y - p.y)[0];
        if (c) take(c);
      } // 매듭: 가장 급한 것을 같이 묶는다. 크게 그리면 둘
    if (m === 'tri' && has(m)) s.slow = 2 + d.size / 55; // 모닥불: 따뜻해서 모두 느려진다. 클수록 오래
    if (m === 'vee' && has(m))
      for (let i = 0; i < (d.size > 115 ? 2 : 1); i++) {
        let b = -1;
        MG_BED.forEach((q, j) => {
          if (s.bed[j] && !s.flower[j] && (b < 0 || Math.abs(q - x) < Math.abs(MG_BED[b] - x))) b = j;
        });
        if (b >= 0) s.flower[b] = 1;
      } // 새싹: 꽃이 이불을 한 번 지켜 준다. 크게 그리면 두 송이
    s.big = Math.max(s.big, n);
    s.got[n] = (s.got[n] || 0) + 1;
    s.pts += n * n * 10;
    return { n, hit: T, more };
  }
  function step(dt) {
    s.t += dt;
    s.slow = Math.max(0, s.slow - dt);
    s.hush = Math.max(0, s.hush - dt);
    s.jam = Math.max(0, s.jam - dt);
    s.deaf = Math.max(0, s.deaf - dt);
    s.wait -= dt;
    if (s.z && (s.zt += dt) > L.calm) {
      s.z = 0;
      s.zt = 0;
    }
    const a = up(),
      few = a.filter(o => o.k !== 'clock' && o.k !== 'bell').length,
      hold = L.no === 0 && !s.big && s.t < 30; // 첫 밤: 그리는 법을 알 때까지 기다린다
    if (s.bells && (s.bw -= dt) <= 0) {
      s.bw = 0.3;
      s.bells--;
      if (s.left > 0) s.left--;
      put('bell', ['dot'], Math.max(34, Math.min(356, s.bx + (s.bells - 2) * 40 + mgRnd(-10, 10))), { y: MG_TOP - 8 + mgRnd(-10, 10) });
    }
    if (s.left > 0 && few < (hold ? 4 : 10) && (s.wait <= 0 || (few < L.low && s.wait < L.gap - 0.45))) {
      send();
      s.wait = L.gap * mgRnd(0.7, 1.3);
    }
    if (L.boss && !s.boss && s.left <= L.n - L.boss) {
      const m = Array.from({ length: L.guest }, (_, i) => L.m[i % L.m.length]).sort(() => Math.random() - 0.5);
      s.boss = put('clock', m, 195, { sp: 0, at: 0, go: 0 });
    }
    if (!L.boss && !L.free && s.left <= 0 && !s.boss && few < 3) {
      let p = null;
      s.boss = put(
        'guest',
        Array.from({ length: L.guest }, () => (p = mgPick(L.m.length > 1 ? L.m.filter(m => m !== p) : L.m))),
        195,
        { sp: 0.6 }
      );
      s.wait = 2.2;
    }
    if (s.boss && !s.boss.gone && s.left <= 0 && s.wait <= 0 && few < 5) {
      s.left++;
      send();
      s.wait = L.gap * 1.7;
    }
    for (let i = 0; i < a.length; i++)
      for (let j = i + 1; j < a.length; j++) {
        const p = a[i],
          q = a[j],
          u = p.x - q.x;
        if (Math.abs(u) < 54 && Math.abs(p.y - q.y) < 54 && p.k !== 'clock' && q.k !== 'clock') {
          const k = (u < 0 ? -1 : 1) * 30 * dt;
          p.x = Math.max(38, Math.min(352, p.x + k));
          q.x = Math.max(38, Math.min(352, q.x - k));
        }
      } // 겹치면 옆으로 비켜 무늬가 가리지 않게
    for (const o of s.o) {
      if (o.gone) continue;
      if (o.nap) {
        o.nap = Math.max(0, o.nap - dt);
        continue;
      }
      if (o.hold > 0) {
        o.hold -= dt;
        continue;
      }
      if (o.k === 'clock') {
        if ((o.go += dt) > L.point) {
          o.go = 0;
          o.was = o.m[o.at];
          o.old = o.at;
          do o.at = (o.at + 1) % o.m.length;
          while (!o.m[o.at]);
        }
        continue;
      }
      if (!o.on) {
        o.y += v * o.sp * (s.slow > 0 ? 0.4 : 1) * dt;
        if (hold) o.y = Math.min(o.y, 400);
        if (o.y >= by - 28) {
          o.y = by - 28;
          o.on = 1e-6;
        }
      } else if ((o.on += dt) > L.shake) {
        if (o.k === 'bell') noise('bell', o.x);
        else wake(o.x, o.k === 'n' ? 'fall' : o.k);
        if (o.k === 'guest') {
          o.y -= 170;
          o.on = 0;
        } else {
          o.gone = 1;
          if (o.tie) o.tie.tie = null;
        }
      }
    }
    s.o = s.o.filter(o => !o.gone);
    return s.over;
  }
  return { s, L, step, cast, face, up, seen };
}
// 밤새기의 한 시간(35초). h는 0(자정)~6. marks 배운 무늬들, odds 넘긴 밤의 별난 물건들. 물건 수가 아니라 무늬 가짓수와 두 겹으로 어려워진다
const MG_HOUR = 35,
  mgHour = (h, marks, odds) => ({
    m: marks
      .slice()
      .sort(() => Math.random() - 0.5)
      .slice(0, Math.min(7, 5 + h)),
    gap: 1.2 - 0.08 * h,
    low: 5 + Math.floor(h * 0.7),
    kinds: 3.2 + h * 0.6,
    fold: 0.15 + 0.12 * h,
    solo: Math.max(0, 0.3 - 0.05 * h),
    odd: h && odds.length ? mgPick(odds) : null
  });
// ---- 그림. 까만 스크래치 종이 위라서 물건은 "어두운 속 + 크림색 선", 사람은 제 색 + 크림색 테두리(스티커) ----
const MG_PAPER = '#241a3c',
  MG_CREAM = '#fff1d2',
  MG_BODY = '#352a52',
  MG_INK = '#2c2140';
// 무늬마다 색 하나. 색과 모양이 늘 같이 나온다
const MG_C = {
  dot: '#fff1d2',
  circle: '#ff9ed2',
  line: '#86dcff',
  zig: '#ffe14d',
  vee: '#a8ee72',
  spiral: '#dcc4ff',
  tri: '#ffb36b',
  eight: '#5fe6cf',
  star: '#fff0a0',
  heart: '#ff8296'
};
const mgArc = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
// 무늬 그림: -1~1 칸. 물건의 배, 본보기, 주문책이 모두 이것을 쓴다
const MG_MARK = {
  dot: [[-.12, 0], [.12, 0]],
  circle: mgArc(20, t => [Math.sin(t * 6.283) * 0.82, -Math.cos(t * 6.283) * 0.82]),
  line: [[-.62, .82], [.62, -.82]],
  zig: [[.5, -.95], [-.5, -.12], [.5, .12], [-.5, .95]],
  vee: [[-.78, -.72], [0, .82], [.78, -.72]],
  spiral: mgArc(36, t => [Math.cos(t * 10.6 + 0.4) * (0.05 + t * 1.08), Math.sin(t * 10.6 + 0.4) * (0.05 + t * 1.08)]),
  tri: [[0, -.86], [-.9, .72], [.9, .72], [0, -.86]],
  eight: mgArc(30, t => [Math.sin(t * 6.283) * 0.98, Math.sin(t * 12.566) * 0.5]),
  star: mgArc(5, t => [Math.sin(t * 12.566) * 0.95, -Math.cos(t * 12.566) * 0.95]),
  heart: mgArc(24, t => {
    t *= 6.283;
    return [0.9 * Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 18];
  })
};
function mgMark(g, k, x, y, r, c, w) {
  g.beginPath();
  MG_MARK[k].forEach((p, i) => {
    const a = x + p[0] * r,
      b = y + p[1] * r;
    i ? g.lineTo(a, b) : g.moveTo(a, b);
  });
  g.lineJoin = g.lineCap = 'round';
  g.strokeStyle = c || MG_C[k];
  g.lineWidth = (w || 6) * (k === 'spiral' ? 0.7 : k === 'eight' ? 0.85 : 1);
  g.stroke();
}
// 물건: 배(0, 8) 둘레 반지름 15는 비워 둔다. 거기에 무늬가 온다. 눈은 (±7, -8) 언저리. nap이면 눈을 감고 색이 든다
const MG_THING = {
  milk(g, i) {
    i([[-13, -30], [13, -30], [13, -39], [-13, -39]], 3);
    i([[-22, -14], [-13, -30], [13, -30], [22, -14]], 4);
    i([[-22, -14], [22, -14], [22, 28], [-22, 28]], 1);
    i([[-22, -14], [-6, -24], [6, -24], [22, -14]], 5, 2);
    return [0, -5];
  },
  torch(g, i) {
    for (const d of [-1, 0, 1]) i([[d * 15, -36], [d * 21, -46]], 6 + d, 1, null, 2.4);
    i([[-27, -31], [27, -31], [19, -14], [-19, -14]], 3, 0, '#6b5a2e');
    i([[-19, -14], [19, -14], [19, 30], [-19, 30]], 1);
    i([[-19, 24], [19, 24]], 7, 2);
    return [0, -5];
  },
  book(g, i) {
    i([[-25, -25], [26, -25], [26, 26], [-25, 26]], 1);
    i([[-18, -25], [-18, 26]], 3, 2);
    i([[26, -20], [32, -16], [32, 30], [-20, 31], [-25, 26]], 5, 1);
    return [4, -14];
  },
  plant(g, i) {
    i([[0, -20], [-5, -34], [-22, -38], [-15, -25]], 3, 0, '#4f8a4a');
    i([[0, -20], [6, -38], [23, -39], [15, -25]], 4, 0, '#4f8a4a');
    i([[-26, -13], [26, -13], [19, 28], [-19, 28]], 1);
    i([[-30, -22], [30, -22], [30, -12], [-30, -12]], 5);
    return [0, -4];
  },
  broom(g, i) {
    i([[0, -22], [0, -54]], 3, 1, null, 8);
    i([[-10, -23], [10, -23], [29, 29], [16, 24], [8, 31], [0, 25], [-8, 31], [-16, 24], [-29, 29]], 1);
    i([[-13, -16], [13, -16]], 6, 2);
    return [0, -8];
  },
  pot(g, i) {
    i([[-30, -12], [-39, -12], [-39, 0], [-29, 0]], 3, 1);
    i([[30, -12], [39, -12], [39, 0], [29, 0]], 4, 1);
    i([[-15, 25], [-19, 34]], 8, 1);
    i([[15, 25], [19, 34]], 9, 1);
    i([[14, -18], [28, -42]], 5, 1, null, 5);
    i(inkRound(-14, -27, 6, 10), 6, 0, '#4a3a70');
    i(inkRound(-3, -36, 4, 8), 7, 0, '#4a3a70');
    i([[-31, -18], [31, -18], [31, 7], [21, 27], [-21, 27], [-31, 7]], 1);
    return [0, -9];
  },
  umb(g, i, open) {
    if (open) {
      i([[0, 0], [0, 27], [8, 33], [14, 27]], 3, 1);
      i([[-40, 7], [-33, -15], [-16, -30], [0, -34], [16, -30], [33, -15], [40, 7], [27, 0], [13, 8], [0, 0], [-13, 8], [-27, 0]], 1, 0, '#2c3a6c');
      i([[0, -34], [-13, 8]], 5, 2);
      i([[0, -34], [13, 8]], 6, 2);
      i([[0, -34], [0, -42]], 7, 1);
      return [0, 17];
    }
    i([[0, 26], [0, 38], [8, 43], [14, 36]], 3, 1);
    i([[0, -38], [-13, -16], [-25, 14], [-15, 22], [-6, 27], [6, 27], [15, 22], [25, 14], [13, -16]], 1, 0, '#2c3a6c');
    i([[0, -38], [0, -46]], 7, 1);
    i([[-13, -16], [-15, 22]], 8, 2);
    i([[13, -16], [15, 22]], 9, 2);
    return [0, -12];
  },
  stove(g, i) {
    i([[9, -27], [9, -46], [24, -46], [24, -38], [18, -38], [18, -27]], 3);
    i([[-22, 28], [-25, 37]], 8, 1);
    i([[22, 28], [25, 37]], 9, 1);
    i([[-29, -27], [29, -27], [29, 28], [-29, 28]], 1);
    i([[-34, -27], [34, -27]], 6, 1, null, 4);
    i(inkRound(0, 9, 18, 14, 16), 7, 0, '#5a2b2b');
    return [0, -17];
  },
  box(g, i) {
    i([[-27, -18], [27, -18], [27, 28], [-27, 28]], 1);
    i([[-31, -27], [31, -27], [31, -17], [-31, -17]], 4);
    i([[0, -27], [-14, -40], [-20, -31]], 5, 1);
    i([[0, -27], [14, -40], [20, -31]], 6, 1);
    return [0, -9];
  },
  mitt(g, i) {
    i([[20, 2], [32, -12], [41, -5], [31, 14], [19, 19]], 3);
    i([[-23, 18], [-24, -14], [-15, -31], [0, -36], [15, -31], [24, -14], [23, 18]], 1);
    i([[-26, 17], [26, 17], [26, 31], [-26, 31]], 4, 0, '#4a3a70');
    for (const d of [-14, -2, 10]) i([[d, 18], [d, 30]], 6 + d, 2);
    return [0, -20];
  },
  bell(g, i) {
    i([[-15, 13], [-12, -6], [-6, -16], [6, -16], [12, -6], [15, 13]], 1);
    i([[-19, 13], [19, 13]], 3, 1);
    i(inkRound(0, -20, 4, 8), 4, 1);
    return [0, -3];
  },
  shoe(g, i) {
    i([[-33, 8], [-32, -18], [-12, -22], [0, -8], [29, -1], [35, 13], [33, 25], [-33, 25]], 1);
    i([[-35, 25], [35, 25], [33, 32], [-33, 32]], 3, 0, '#4a3a70');
    i([[-12, -22], [-8, -8], [0, -8]], 5, 2);
    return [-20, -10];
  }
};
// 무늬가 오는 배의 높이(가운데는 책 +4, 실내화 +6)
const MG_BELLY = { milk: 13, torch: 11, book: 7, plant: 12, broom: 12, pot: 10, umb: 9, stove: 9, box: 11, mitt: -1, shoe: 9, bell: 17 };
// 물건 하나. s 배율, nap 잠들었나, c 선 색, q 흔들림, open 우산이 펴졌나
function mgThing(g, k, x, y, s, nap, c, q, open) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  const L = c || MG_CREAM;
  const i = (p, seed, mode, fill, w) =>
    mode ? inkLine(g, p, seed, null, L, w || (mode === 2 ? 1.8 : 3), true, q) : inkLine(g, p, seed, fill || MG_BODY, L, 2.8, false, q);
  const [ex, ey] = MG_THING[k](g, i, open);
  for (const d of k === 'bell' ? [-5, 5] : [-8, 8])
    if (nap) inkLine(g, [[ex + d - 4, ey - 1], [ex + d, ey + 2], [ex + d + 4, ey - 1]], 1, null, L, 2, true);
    else {
      inkDots(g, [[ex + d, ey]], k === 'bell' ? 3.8 : 5, '#fff');
      inkDots(g, [[ex + d + .5, ey + 1]], k === 'bell' ? 1.8 : 2.3, MG_INK);
    }
  g.restore();
}
// 아기 용(셋째 밤 손님)과 자명종 대왕(열둘째 밤)
function mgDragon(g, x, y, s, nap, q) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  const G = '#7fd08a',
    D = '#4c9a63',
    I = MG_INK,
    l = (p, sd, f, w, o) => inkLine(g, p, sd, f, I, w || 2.6, o, q);
  l([[20, 20], [44, 24], [54, 8], [49, 28], [24, 34]], 3, G);
  for (const d of [-1, 1]) l([[d * 22, -4], [d * 46, -24], [d * 44, -6], [d * 50, 4], [d * 28, 10]], 5 + d, '#ffd98a');
  l(inkRound(0, 10, 30, 16, 28), 1, G);
  l(inkRound(0, 17, 19, 12, 18), 2, '#fff3cf');
  for (const d of [-1, 1]) {
    l([[d * 10, -40], [d * 17, -54], [d * 19, -36]], 8 + d, '#ffd98a');
    l(inkRound(d * 15, 38, 9, 8, 6), 12 + d, G);
  }
  l(inkRound(0, -22, 26, 15, 21), 4, G);
  l([[0, -44], [-5, -52], [5, -52]], 9, D);
  inkDots(g, [[-5, -13], [5, -13]], 1.8, I);
  inkDots(g, [[-17, -14], [17, -14]], 4.5, '#ff9ea8');
  if (nap) for (const d of [-11, 11]) l([[d - 5, -25], [d, -21], [d + 5, -25]], 1, null, 2.6, true);
  else {
    inkDots(g, [[-11, -25], [11, -25]], 6.4, '#fff');
    inkDots(g, [[-10, -24], [10, -24]], 3, I);
  }
  l([[-5, -7], [0, -4], [5, -7]], 6, null, 2.2, true);
  g.restore();
}
function mgClock(g, x, y, R, m, at, nap, q, t) {
  g.save();
  g.translate(x, y);
  const l = (p, sd, f, w, o) => inkLine(g, p, sd, f, MG_CREAM, w || 3, o, q);
  for (const d of [-1, 1]) {
    l([[d * R * .5, R * .8], [d * R * .72, R * 1.12]], 3 + d, null, 7, true);
    g.save();
    g.rotate(d * 0.62);
    l(
      mgArc(10, a => [Math.cos(3.1416 + a * 3.1416) * R * 0.4, -R * 1.02 + Math.sin(3.1416 + a * 3.1416) * R * 0.36]),
      5 + d,
      '#ff8f6b'
    );
    g.restore();
  }
  l([[0, -R], [0, -R * 1.3]], 7, null, 5, true);
  l(inkRound(0, 0, R, 26), 1, MG_BODY, 4);
  l(inkRound(0, 0, R * 0.5, 18), 2, '#1c1530', 2);
  m.forEach((k, i) => {
    const a = (i / m.length) * 6.283 - 1.571,
      r = R * 0.75,
      px = Math.cos(a) * r,
      py = Math.sin(a) * r;
    if (k) {
      if (i === at) {
        g.fillStyle = 'rgba(255,241,210,.2)';
        g.beginPath();
        g.arc(px, py, 18, 0, 7);
        g.fill();
      }
      mgMark(g, k, px, py, i === at ? 12.5 : 9.5, i === at ? MG_C[k] : '#c9bfe0', i === at ? 4.4 : 3.4);
    } else inkDots(g, [[px, py]], 3, '#5b4f78');
  });
  const a = (at / m.length) * 6.283 - 1.571;
  l(
    [
      [0, 0],
      [Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5]
    ],
    8,
    null,
    5,
    true
  );
  if (!nap && m[at]) {
    l(inkRound(0, 0, R * 0.5, 18), 2, '#1c1530', 2);
    mgMark(g, m[at], 0, R * 0.12, 19, null, 6.5);
    for (const d of [-1, 1]) {
      inkDots(g, [[d * R * .15, -R * .3]], 5.5, '#fff');
      inkDots(g, [[d * R * .15, -R * .29]], 2.6, MG_INK);
    }
    return g.restore();
  }
  inkDots(g, [[0, 0]], 5, MG_CREAM);
  for (const d of [-1, 1])
    if (nap) l([[d * R * .2 - 6, -R * .16], [d * R * .2, -R * .1], [d * R * .2 + 6, -R * .16]], 1, null, 2.4, true);
    else {
      inkDots(g, [[d * R * .2, -R * .14]], 6.5, '#fff');
      inkDots(g, [[d * R * .2, -R * .12]], 3, MG_INK);
    }
  l(nap ? [[-5, R * .2], [5, R * .2]] : [[-9, R * .24], [0, R * .16], [9, R * .24]], 6, null, 2.6, true);
  g.restore();
}
// 마법학교 아이들. 머리 모양이 곧 그 아이가 가르치는 무늬다. 얼굴 반지름 17
function mgKid(g, n, x, y, s, q) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  const I = MG_INK,
    l = (p, sd, f, w, o) => inkLine(g, p, sd, f, I, w || 2.2, o, q),
    skin = f => l(inkRound(0, 0, 17, 16), 9, f || '#ffdfc0');
  const eyes = (k, dx) => {
    for (const d of [-6.5, 6.5]) {
      const e = d + (dx || 0);
      if (k === 1) l([[e - 3.4, 2], [e, -1.6], [e + 3.4, 2]], 1, null, 2, true);
      else if (k === 2) {
        inkDots(g, [[e, 1]], 4.6, '#fff');
        g.strokeStyle = I;
        g.lineWidth = 1.5;
        g.beginPath();
        g.arc(e, 1, 4.6, 0, 7);
        g.stroke();
        inkDots(g, [[e, 1]], 2.1, I);
      } else if (k === 3) {
        g.strokeStyle = I;
        g.lineWidth = 1.6;
        g.beginPath();
        for (let a = 0; a < 11; a += 0.5) g.lineTo(e + Math.cos(a) * a * 0.46, 1 + Math.sin(a) * a * 0.46);
        g.stroke();
      } else inkDots(g, [[e, 1]], 2.3, I);
    }
  };
  const mouth = k =>
      k === 1
        ? l([[-6, 6], [6, 6], [3.5, 12], [-3.5, 12]], 2, '#c8453a', 1.6)
        : k === 2
          ? l(inkRound(0, 9.5, 3, 8, 3.6), 2, '#c8453a', 1.4)
          : inkLine(g, k === 3 ? [[-5, 9], [-2, 7], [1, 10], [5, 7]] : [[-5, 7], [0, 11], [5, 7]], 2, null, '#c8453a', 2.2, true),
    blush = () => inkDots(g, [[-11.5, 7], [11.5, 7]], 2.8, '#ffb3ad');
  const bangs = c => l([[-17, -1], [-16, -12], [-8, -19], [8, -19], [16, -12], [17, -1], [11, -8], [4, -6], [-3, -9], [-10, -6]], 11, c, 2);
  if (n === 0) {
    const c = '#ff9ed2';
    l([[-20, 12], [-20, -8], [20, -8], [20, 12]], 4, c);
    l(inkRound(0, -30, 14, 16), 5, c);
    inkLine(g, [[-7, -35], [-3, -39]], 3, null, '#fff', 3, true);
    skin();
    bangs(c);
    eyes(1);
    mouth();
    blush();
  } // 공중에: 동그란 공 머리
  if (n === 1) {
    l([[0, -17], [0, -60]], 6, null, 4.5, true); // 자처럼 길고 곧은 한 가닥
    l(inkRound(0, 1, 17, 16, 19), 9, '#ffdfc0');
    eyes(0);
    l([[-11, -6], [-3, -5]], 1, null, 2.6, true);
    l([[11, -6], [3, -5]], 1, null, 2.6, true);
    l([[-4, 10], [4, 10]], 2, null, 2, true);
  } // 한줄기: 머리카락 한 가닥
  if (n === 2) {
    const c = '#ffd92e';
    for (const d of [-1, 1]) l([[d * 13, -13], [d * 30, -36], [d * 25, -22], [d * 41, -30], [d * 25, -2], [d * 30, -13], [d * 15, -5]], 4 + d, c);
    l([[-19, 9], [-19, -9], [-9, -20], [9, -20], [19, -9], [19, 9]], 6, c);
    skin();
    l([[-17, -1], [-16, -12], [-8, -19], [8, -19], [16, -12], [17, -1], [11, -9], [7, -3], [2, -10], [-2, -3], [-7, -10], [-12, -3]], 11, c, 2);
    eyes(0);
    mouth(1);
    for (const d of [-1, 1]) l([[d * 41, -40], [d * 43, -35], [d * 48, -33], [d * 43, -31], [d * 41, -26], [d * 39, -31], [d * 34, -33], [d * 39, -35]], 14, '#ff9a4a', 1.6); // 머리끝의 작은 불꽃
  } // 전기세: 번개 양갈래
  if (n === 3) {
    const c = '#7fce5b';
    l([[-21, 14], [-20, -10], [0, -22], [20, -10], [21, 14]], 4, c);
    l([[0, -19], [-6, -34], [-23, -40], [-17, -25]], 5, '#a8ee72');
    l([[0, -19], [6, -34], [23, -40], [17, -25]], 6, '#a8ee72');
    skin();
    bangs(c);
    eyes(0);
    mouth();
    blush();
  } // 피어나: 떡잎 머리
  if (n === 4) {
    const c = '#a5683a';
    l([[-14, -12], [2, -25], [24, -25], [44, -31], [32, -18], [47, -15], [31, -7], [42, 0], [16, 5]], 4, c);
    skin();
    l([[-17, -3], [-12, -16], [4, -19], [16, -10], [4, -10], [-8, -7]], 11, c, 2);
    eyes(0, -3);
    l([[-9, 7], [3, 7], [0, 12], [-6, 12]], 2, '#c8453a', 1.6);
    inkLine(g, [[-4, 3.6], [4, 3.6]], 2, null, '#fff', 4, true);
    l([[24, 25], [52, 20], [58, 33], [26, 37]], 15, '#9fb4c8'); // 두고 간 쓰레받기
    l([[52, 20], [61, 8]], 16, null, 3, true);
    inkDots(g, [[15, 46], [27, 49], [40, 47]], 2.2, '#c9b08a');
  } // 신속해: 뒤로 날리는 머리
  if (n === 5) {
    const c = '#b58cf0';
    for (const d of [-1, 1]) {
      l(inkRound(d * 24, -9, 13, 14), 6 + d, c);
      g.strokeStyle = I;
      g.lineWidth = 2.2;
      g.beginPath();
      for (let a = 0; a < 13; a += 0.4) g.lineTo(d * 24 + Math.cos(a) * a * 0.78 * d, -9 + Math.sin(a) * a * 0.78);
      g.stroke();
    }
    skin();
    bangs(c);
    eyes(3);
    mouth(3);
  } // 어지러: 소라빵 머리
  if (n === 6) {
    l([[-19, 16], [-19, 0], [19, 0], [19, 16]], 3, '#5a4d80');
    skin();
    inkDots(g, [[-11, 9], [11, 9]], 2.6, '#ffb3ad');
    l([[-3, 10], [3, 10]], 2, null, 2, true);
    l([[-34, 3], [-27, -16], [-12, -28], [0, -31], [12, -28], [27, -16], [34, 3], [22, -2], [11, 4], [0, -2], [-11, 4], [-22, -2]], 1, '#5fa8e8');
    l([[0, -31], [-11, 4]], 5, null, 1.8, true);
    l([[0, -31], [11, 4]], 6, null, 1.8, true);
    l([[0, -31], [0, -38]], 7, null, 3, true);
  } // 안보여: 우산 밑
  if (n === 7) {
    l([[0, -48], [-8, -32], [-18, -26], [-16, -14], [-25, 4], [25, 4], [16, -14], [18, -26], [8, -32]], 4, '#ff7a3a');
    l([[0, -36], [-10, -16], [10, -16]], 5, '#ffd23f', 1.6);
    skin();
    l([[-16, -3], [-9, -12], [0, -9], [9, -12], [16, -3], [0, -17]], 6, '#ff7a3a', 1.8);
    eyes(1);
    mouth(1);
    blush();
  } // 모닥불: 세모 불꽃 머리
  if (n === 8) {
    l([[-18, -6], [-20, -34], [-7, -18]], 4, '#5fa8e8');
    l([[5, -17], [6, -38], [11, -47], [17, -44], [19, -30], [17, -12]], 5, '#ffb3d1');
    skin();
    l([[-17, -1], [-16, -12], [-8, -19], [0, -19], [0, -8], [-9, -6]], 11, '#5fa8e8', 2);
    l([[0, -19], [8, -19], [16, -12], [17, -1], [9, -7], [0, -8]], 12, '#ff9ed2', 2);
    inkDots(g, [[-6.5, 1]], 2.3, I);
    l([[3, 0], [10, 2]], 1, null, 2, true);
    for (const d of [-1, 2]) l([[-10, 7 + d], [-20, 6 + d * 2]], 3, null, 1.4, true);
    mouth();
  } // 변신해: 반은 고양이 반은 토끼
  if (n === 9) {
    const c = '#2fae9c';
    l([[-20, 16], [-20, -8], [20, -8], [20, 16]], 4, c);
    skin();
    bangs(c);
    for (const d of [-1, 1]) l([[0, -23], [d * 10, -35], [d * 25, -34], [d * 25, -15], [d * 10, -14]], 6 + d, '#5fe6cf');
    l(inkRound(0, -24, 5, 9), 8, '#fff3cf');
    eyes(0);
    mouth();
  } // 이어져: 매듭 리본
  if (n === 10)
    for (const d of [-1, 1]) {
      g.save();
      g.translate(d * 15, d * 2);
      g.scale(0.82, 0.82);
      l([[-19, 6], [-18, -14], [-8, -21], [8, -21], [18, -14], [19, 6]], 4, '#5b78d6');
      skin();
      l([[-17, -4], [-15, -13], [15, -13], [17, -4], [0, -5]], 6, '#5b78d6', 2);
      eyes(d < 0 ? 0 : 1);
      mouth();
      g.restore();
    } // 나하나 나둘이: 쌍둥이
  g.restore();
}
// 교장 한밤중: 달. f는 찬 만큼(0~1), t는 숨쉬기
function mgMoon(g, x, y, r, f, t, cap) {
  g.save();
  g.translate(x, y);
  g.fillStyle = '#3a2f58';
  g.beginPath();
  g.arc(0, 0, r, 0, 7);
  g.fill();
  const L = '#ffe9a8';
  if (f > 0.02) {
    g.save();
    g.beginPath();
    g.arc(0, 0, r, 0, 7);
    g.clip();
    g.fillStyle = L;
    g.beginPath();
    g.arc(0, 0, r, -1.571, 1.571);
    const k = 1 - f * 2;
    g.ellipse(0, 0, Math.abs(k) * r, r, 0, 1.571, -1.571, k > 0);
    g.fill();
    g.restore();
  }
  inkLine(g, inkRound(0, 0, r, 22), 1, null, MG_CREAM, 2.6);
  const e = f > 0.5 ? MG_INK : MG_CREAM;
  for (const d of [-1, 1]) inkLine(g, [[d * r * .34 - r * .14, r * .02], [d * r * .34, r * .12], [d * r * .34 + r * .14, r * .02]], 1, null, d > 0 && f > 0.2 ? MG_INK : e, 2.4, true);
  const b = 1 + Math.sin(t * 1.6) * 0.25;
  inkLine(g, inkRound(r * 0.12, r * 0.46, r * 0.1 * b, 8), 3, '#c8453a', f > 0.5 ? MG_INK : MG_CREAM, 1.6);
  if (cap !== 0) {
    inkLine(g, [[-r * .86, -r * .5], [-r * .3, -r * 1.12], [r * .5, -r * 1.3], [r * 1.24, -r * .82], [r * .84, -r * .54]], 5, '#6f8fe0', MG_CREAM, 2.4);
    inkLine(g, inkRound(r * 1.26, -r * 0.72, r * 0.2, 9), 6, '#fff', MG_CREAM, 1.6);
    inkLine(g, [[-r * .95, -r * .42], [-r * .4, -r * .78], [r * .4, -r * .78], [r * .95, -r * .42]], 7, null, '#fff', 6, true);
  }
  g.restore();
}

// 스티커: 그림을 작은 캔버스에 한 번 그려 크림색 테두리를 두른다. 까만 종이에서 까만 머리도 보이게. draw(g)는 가운데가 (0, 0)
const mgKeep = {};
function mgSticker(key, w, h, draw) {
  if (mgKeep[key]) return mgKeep[key];
  const mk = () => {
      const c = document.createElement('canvas');
      c.width = w * 2;
      c.height = h * 2;
      return c;
    },
    a = mk(),
    b = mk(),
    o = mk(),
    ga = a.getContext('2d'),
    gb = b.getContext('2d'),
    go = o.getContext('2d');
  ga.scale(2, 2);
  ga.translate(w / 2, h / 2);
  draw(ga);
  gb.drawImage(a, 0, 0);
  gb.globalCompositeOperation = 'source-in';
  gb.fillStyle = MG_CREAM;
  gb.fillRect(0, 0, w * 2, h * 2);
  for (let i = 0; i < 12; i++) go.drawImage(b, Math.cos(i * 0.5236) * 5, Math.sin(i * 0.5236) * 5);
  go.drawImage(a, 0, 0);
  o.w = w;
  o.h = h;
  return (mgKeep[key] = o);
}
// 물건은 종류·흔들림·눈감음마다 한 번만 그려 둔다. 110칸, 가운데가 (0, 0)
function mgPic(k, nap, q, open) {
  const key = 't' + k + nap + q + open;
  if (mgKeep[key]) return mgKeep[key];
  const c = document.createElement('canvas');
  c.width = c.height = 220;
  const g = c.getContext('2d');
  g.scale(2, 2);
  g.translate(55, 55);
  k === 'dragon' ? mgDragon(g, 0, 0, 0.95, nap, q) : mgThing(g, k, 0, 0, 0.98, nap, nap === 2 ? '#9d90bd' : null, q, open);
  c.w = c.h = 110;
  return (mgKeep[key] = c);
}
const mgStick = (g, c, x, y, s) => g.drawImage(c, x - (c.w * s) / 2, y - (c.h * s) / 2, c.w * s, c.h * s);
// ---- 열두 밤. [곳, 가르치는 아이, 시작하며 하는 말, 손님 그림, 손님 이름, 못 잔 까닭, 깨어나는 물건들, 밤 밑에 깔린 색, 수치]
const MG_KIDS = [
  '둥둥이 공중에',
  '외줄기 한줄기',
  '번개손 전기세',
  '꽃손 피어나',
  '쌩쌩이 신속해',
  '어질이 어지러',
  '숨기 대장 안보여',
  '따끈이 모닥불',
  '변덕쟁이 변신해',
  '매듭손 이어져',
  '쌍둥이 나하나 나둘이',
  '교장 한밤중'
];
const MG_ORD = ['첫째', '둘째', '셋째', '넷째', '다섯째', '여섯째', '일곱째', '여덟째', '아홉째', '열째', '열한째', '마지막'];
const MG_NIGHTS = [
  [
    '교실',
    '배에 있는 대로 그려 봐.',
    'milk',
    '우유갑',
    '내일이 유통 기한이라 잠이 안 왔다고 한다',
    ['milk'],
    ['#ff8fc7', '#ffd166', '#8fe3ff', '#c3a6ff'],
    { m: ['circle'], n: 30, gap: 1.5, low: 3, guest: 3, bell: 0.28 }
  ],
  [
    '복도',
    '그은 쪽으로 날아가. 길게 그어.',
    'torch',
    '손전등',
    '자기가 너무 밝아서 못 잤다고 한다',
    ['torch', 'milk'],
    ['#8fe3ff', '#a6f5c8', '#fff08a', '#8fb8ff'],
    { m: ['line', 'circle'], n: 40, gap: 1.4, low: 4, guest: 3 }
  ],
  [
    '운동장',
    '많이 꺾어. 많이 옮겨붙게.',
    'dragon',
    '아기 용',
    '하품하다 불이 나와서 깼다고 한다',
    ['book', 'milk', 'torch'],
    ['#ffe14d', '#ff9a4a', '#ff7fae', '#ffd98a'],
    { m: ['zig', 'circle', 'line'], n: 44, gap: 1.35, low: 4, guest: 5 }
  ],
  [
    '온실',
    '꽃이 한 번은 막아 줘.',
    'plant',
    '화분',
    '낮에 햇빛을 너무 많이 마셨다고 한다',
    ['plant', 'book', 'torch'],
    ['#a8ee72', '#ffe66d', '#ff9ed2', '#7be0b0'],
    { m: ['vee', 'zig', 'line', 'circle'], n: 52, gap: 1.3, low: 4, guest: 4 }
  ],
  [
    '청소함',
    '빗자루는 빨라. 먼저 재워.',
    'broom',
    '빗자루',
    '내일 청소가 걱정돼서 못 잤다고 한다',
    ['milk', 'plant', 'book'],
    ['#ffb86b', '#fff08a', '#8fe3ff', '#ff9a9a'],
    { m: ['circle', 'zig', 'vee', 'line'], n: 52, gap: 1.35, low: 4, guest: 4, odd: ['broom', 0.22] }
  ],
  [
    '급식실',
    '많이 돌려. 나처럼.',
    'pot',
    '솥',
    '야식 생각이 나서 못 잤다고 한다',
    ['pot', 'milk', 'plant'],
    ['#cdaaff', '#ff9ed2', '#ffd166', '#8fb8ff'],
    { m: ['spiral', 'circle', 'line', 'zig'], n: 56, gap: 1.4, low: 4, guest: 5 }
  ],
  [
    '지하실 문',
    '우산이 접힐 때 봐 둬.',
    'umb',
    '우산',
    '비 온다는 말에 설레서 못 잤다고 한다',
    ['torch', 'book', 'pot'],
    ['#7fb2ff', '#8ff0e0', '#c3a6ff', '#8fe3ff'],
    { m: ['zig', 'spiral', 'vee', 'line'], n: 56, gap: 1.35, low: 4, guest: 4, odd: ['umb', 0.4] }
  ],
  [
    '보일러실',
    '따뜻하면 다들 느려져.',
    'stove',
    '난로',
    '더워서 이불을 찼다고 한다',
    ['stove', 'pot', 'milk'],
    ['#ff9a4a', '#ffd23f', '#ff6f61', '#ffc3a0'],
    { m: ['tri', 'zig', 'spiral', 'vee'], n: 60, gap: 1.5, low: 5, guest: 5, fold: 0.1 }
  ],
  [
    '창고',
    '상자는 자꾸 마음이 바뀌어.',
    'box',
    '상자',
    '자기 안에 뭐가 들었는지 궁금했다고 한다',
    ['book', 'stove', 'plant'],
    ['#ff7fae', '#8fb8ff', '#fff08a', '#a6f5c8'],
    { m: ['circle', 'line', 'spiral', 'vee'], n: 56, gap: 1.45, low: 4, guest: 4, odd: ['box', 0.28] }
  ],
  [
    '분실물 방',
    '제일 급한 것까지 같이 묶어 줄게.',
    'mitt',
    '장갑',
    '다른 한 짝을 기다리느라 못 잤다고 한다',
    ['mitt', 'milk', 'torch'],
    ['#5fe6cf', '#ff9ed2', '#ffe66d', '#9db4ff'],
    { m: ['eight', 'zig', 'vee', 'circle'], n: 60, gap: 1.5, low: 5, guest: 5, fold: 0.08 }
  ],
  [
    '신발장',
    '하나 재우고, 얼른 하나 더!',
    'shoe',
    '실내화',
    '옆 짝이 코를 골아서 못 잤다고 한다',
    ['mitt', 'pot', 'stove'],
    ['#ff8f6b', '#ffe14d', '#7fe0c0', '#ffa6d9'],
    { m: ['tri', 'eight', 'line', 'vee'], n: 62, gap: 1.4, low: 4, guest: 5, odd: ['pair', 0.24], fold: 0.1 }
  ],
  [
    '맨 아래층',
    '그락... 졸업 시험... 그락...',
    'clock',
    '자명종 대왕',
    '깨우기만 하느라 자 본 적이 없다고 한다',
    ['milk', 'torch', 'book', 'mitt', 'pot'],
    ['#ff7fae', '#ffd166', '#a8ee72', '#7fb2ff'],
    { m: ['zig', 'circle', 'spiral', 'eight', 'vee', 'line'], n: 80, gap: 1.7, low: 4, guest: 12, boss: 20, kinds: 2.6 }
  ]
].map((a, no) => ({ place: a[0], say: a[1], art: a[2], who: a[3], why: a[4], things: a[5], pal: a[6], L: Object.assign({ no }, a[7]) }));
// 말버릇: 그 아이의 밤에 새 무늬(m)나 별난 물건(o)이 처음 걸리는 순간 한 번 나온다
const MG_CATCH = [
  { m: 'circle', w: '둥둥.' }, { m: 'line', w: '한 번에.' }, { m: 'zig', w: '찌릿!' }, { m: 'vee', w: '쑥쑥.' },
  { o: 'broom', w: '벌써 했어.' }, { m: 'spiral', w: '어어어.' }, { o: 'umb', w: '나 없어.' }, { m: 'tri', w: '따끈하지?' },
  { o: 'box', w: '이번엔 뭐게?' }, { m: 'eight', w: '꽉.' }, { o: 'pair', w: '둘이야.' }, { o: 'clock', w: '그락...' }
];
// 졌을 때 마지막 친구를 깨운 까닭(s.by)에 따른 한마디
const MG_BYWHY = {
  loud: '내가 제일 시끄러웠다.', fall: '물건이 먼저 이불에 닿았다.', bell: '종이 먼저 울렸다.', broom: '빗자루가 더 빨랐다.', umb: '우산 속 무늬를 못 봤다.',
  box: '상자 마음은 끝내 모르겠다.', pair: '한 짝만 재웠다.', guest: '손님이 먼저 이불에 누웠다.'
};
// 우리 반의 잠꼬대(cast.js의 차례). 오졸려는 여기서 전교 1등이라 자지 않는다
const MG_DREAM = [
  '(코 고는 소리가 제일 크다)',
  '내가 제일 깊이 자...',
  '',
  '벌써 다 잤다...',
  '......',
  '꿈이다... 신난다...',
  '쿨쿨~ 드르렁~',
  '양 삼백이십칠 마리...',
  '(눈 뜨고 잔다)',
  '(자면서도 뛴다)',
  '이리 와... 베개야...',
  '베개 한 입만...',
  '구름... 푹신해...',
  '떡볶이... 이 인분...',
  '하하... 하... 쿨...',
  '자는 중이야.'
];
// 꼬챙이: [별, 이름, 줄 수, 줄 사이, 굵기, 색(없으면 그 밤의 색)]
const MG_STICK = [
  [0, '떡꼬치 꼬챙이', 1, 0, 9],
  [4, '빨대', 2, 11, 4],
  [9, '분필', 1, 0, 14, '#fff8e8'],
  [15, '포크', 3, 8, 3.5],
  [21, '칫솔', 6, 4.5, 2],
  [28, '할머니 효자손', 4, 9, 5],
  [36, '달빛 한 조각', 1, 0, 12, '#ffe9a8']
];
function mgBook() {
  let b = null;
  try {
    b = JSON.parse(save.get('magicbook'));
  } catch (e) {}
  if (!b || typeof b !== 'object') b = {};
  const s = Array.isArray(b.s) ? b.s : [],
    num = (v, hi) => clamp(Math.floor(+v) || 0, 0, hi),
    n = b.night;
  return {
    s: MG_NIGHTS.map((_, i) => num(s[i], 7)),
    pen: num(b.pen, MG_STICK.length - 1),
    sec: num(b.sec, 3), tip: num(b.tip, 1),
    big: num(b.big, 99),
    night:
      n && Array.isArray(n.bed) && n.h > 0 && n.h < 7 ? { h: num(n.h, 6), bed: [0, 1, 2].map(i => (n.bed[i] ? 1 : 0)), pts: num(n.pts, 1e7) } : null
  };
}
const mgSave = b => save.set('magicbook', JSON.stringify(b)),
  mgStars = b => b.s.reduce((a, m) => a + (m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1), 0);
Games.magic = function (no) {
  const all = no < 0,
    N = MG_NIGHTS[all ? 11 : no],
    book = mgBook(),
    stick = MG_STICK[book.pen],
    need = 7,
    odds = MG_NIGHTS.filter((n, i) => n.L.odd && book.s[i] & 1).map(n => n.L.odd),
    marks = Object.keys(MG_TEACH),
    g = mgNight(all ? Object.assign({ no: 11, n: 1e9, free: 1 }, mgHour(no < -1 && book.night ? book.night.h : 0, marks, odds)) : N.L),
    s = g.s;
  const crew = CAST.map((c, i) => i)
      .filter(i => i !== 2)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3),
    look = [0, 0, 0]; // 이불에 누운 셋
  let was = null,
    ox,
    ky,
    sky,
    pile,
    grad,
    pen = null,
    fx = [],
    fall = [],
    words = [],
    t = 0,
    won = 0,
    lost = 0,
    slept = 0,
    miss = 0,
    hint = N.L.m[0],
    hintT = 0,
    dream = null,
    dreamT = 4,
    tip = '',
    tipT = 0,
    ring = 0,
    said = 0,
    shush = 0,
    hour = 0,
    talk = null,
    talked = 0;
  const far = (() => {
    try {
      return roBook().far >= RO_PLACES.length * 1000;
    } catch (e) {
      return false; // 지우개똥 대왕이 없거나 기록이 없으면 넘어간다
    }
  })();
  const X = x => ox + x,
    Y = y => MG_TOP + (y - MG_TOP) * ky,
    floor = () => H * 0.7;
  function size() {
    ox = (W - 390) / 2;
    ky = (floor() - 28 - MG_TOP) / (590 - 28 - MG_TOP);
    const mk = () => {
      const c = document.createElement('canvas');
      c.width = W * 2;
      c.height = H * 2;
      c.getContext('2d').scale(2, 2);
      return c;
    };
    const old = [sky, pile]; // 화면을 돌려도 쌓인 더미와 별자리는 남긴다
    sky = mk();
    pile = mk();
    old.forEach((c, i) => c && [sky, pile][i].getContext('2d').drawImage(c, 0, 0, W, H));
    grad = cx.createLinearGradient(0, 0, W * 0.8, H);
    for (let i = 0; i <= 8; i++) grad.addColorStop(i / 8, N.pal[i % N.pal.length]);
    size.w = W;
    size.h = H;
  }
  if (all && no < -1 && book.night) {
    hour = book.night.h;
    s.bed = book.night.bed.slice();
    s.pts = book.night.pts;
  }
  const from = hour;
  let part = null,
    penT = 0; // 아직 화면에 없는 모양으로 읽힌 곧은 조각
  let late = null; // 헛주문 뒤 잠깐 기다리는 획
  let had = s.bed.slice(); // 지난 프레임의 이불. 획(cast)으로 깬 것도 여기서 드러난다
  size();
  const thing = o =>
    o.k === 'bell' ? 'bell' : o.k === 'n' ? N.things[o.id % N.things.length] : o.k === 'pair' ? 'shoe' : o.k === 'guest' ? N.art : o.k;
  const pal = i => N.pal[i % N.pal.length],
    word = (w, x, y, c, z) => words.push({ w, x, y, c, z: z || 26, t: 1.1 });
  const path = (g2, P, x, y, k) => {
    g2.beginPath();
    P.forEach((p, i) => (i ? g2.lineTo(x + p[0] * k, y + p[1] * k) : g2.moveTo(x + p[0] * k, y + p[1] * k)));
  };
  function stroke(g2, P, x, y, k, a) {
    g2.save();
    g2.globalAlpha = a;
    g2.lineCap = g2.lineJoin = 'round';
    g2.strokeStyle = stick[5] || grad;
    g2.lineWidth = stick[4] * Math.max(0.5, k);
    for (let i = 0; i < stick[2]; i++) {
      const d = (i - (stick[2] - 1) / 2) * stick[3] * k;
      path(g2, P, x + d * 0.7, y + d * 0.7, k);
      g2.stroke();
    }
    g2.restore();
  }
  function win() {
    won = 0.01;
    for (const o of s.o)
      if (!o.gone && o.k !== 'clock') fall.push({ a: thing(o), x: o.x, y: o.y, m: 'zig', t: -mgRnd(0.2, 0.9), id: slept++, c: pal(o.id) });
    s.o = [];
    let b = mgBook();
    if (!all) {
      b.s[no] |= 1 | (s.bed.every(q => q) && !s.hurt ? 2 : 0) | (s.big >= need ? 4 : 0);
    }
    b.big = Math.max(b.big, s.big);
    mgSave(b);
    beep(520, 0.4, 'triangle', 0.08, 2);
  }
  function tap(p) {
    const r = !won && s.jam <= 0 && g.cast('dot', { at: [p[0] - ox, MG_TOP + (p[1] - MG_TOP) / ky] });
    if (!r) {
      const o = !won && g.up().filter(o => g.face(o) && o.k !== 'bell').map(o => [Math.hypot(X(o.x) - p[0], (o.k === 'clock' ? 166 : Y(o.y)) - p[1]), o]).sort((a, b) => a[0] - b[0])[0];
      if (o && o[0] < (o[1].k === 'n' ? 60 : 90)) {
        hint = g.face(o[1]);
        hintT = 2.5;
        fx.push({ k: 'dot', t: 0, x: o[1].x, y: o[1].y });
        buzz(8);
      }
      return;
    }
    s.tapped = 1;
    const o = r.hit[0];
    fall.push({ a: 'bell', x: o.x, y: o.y, m: 'dot', t: 0, id: slept++, c: pal(o.id) });
    fx.push({ k: 'dot', t: 0, x: o.x, y: o.y });
    buzz(8);
    beep(900, 0.1, 'triangle', 0.06, 1.4);
  }
  function cast(P, last) {
    const q0 = part && part.P[part.P.length - 1];
    if (!last && q0 && penT - part.t < 0.5 && Math.hypot(P[0][0] - q0[0], P[0][1] - q0[1]) < 40) P = part.P.concat(P);
    part = null;
    const wide = k => Math.max(...P.map(p => p[k])) - Math.min(...P.map(p => p[k]));
    const sz = Math.max(wide(0), wide(1));
    if (sz < 14 || (sz < 26 && mgEven(P, 2).len < 40 && g.up().some(o => o.k === 'bell'))) return tap(P[0]);
    const f = mgMeasure(P),
      mid = [0, 1].map(k => P.reduce((a, p) => a + p[k], 0) / P.length),
      Q = P.map(p => [p[0] - mid[0], p[1] - mid[1]]);
    if (won) {
      stroke(sky.getContext('2d'), Q, mid[0], mid[1], 1, 1);
      if (ring < 0) {
        const r = mgRead(P);
        if (r.zig > 0.45 || ++miss > 2) {
          ring = 0.01;
          shake(14);
          buzz([80, 40, 80, 40, 200]);
          beep(1400, 0.8, 'square', 0.06, 1);
        }
      }
      return;
    }
    if (s.jam > 0) return void (late = P);
    late = null;
    const r = mgRead(P),
      on = g.seen(),
      k = mgChoose(r, on, g.L.m, { star: s.star, heart: s.heart }, f.size),
      at = Object.fromEntries(g.up().map(o => [o.id, o.k === 'clock' ? [195, MG_TOP + (172 - MG_TOP) / ky, g.face(o)] : [o.x, o.y, g.face(o)]]));
    api.test.last = { k, n: P.length, f, r };
    if (!last && !on.has(k) && P.length < 60 && (r.line > 0.8 || q0)) return void (part = { P, t });
    const A = P[0],
      B = P[P.length - 1],
      l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1,
      res = k
        ? g.cast(k, {
            seen: was,
            size: f.size,
            dir: [(B[0] - A[0]) / l, (B[1] - A[1]) / l],
            bends: clamp(Math.round(f.back * 2.3), 1, 5),
            turns: clamp(f.turn, 1.5, 4)
          })
        : null;
    if (!res || res.loud) {
      fx.push({ k: 'dud', P: Q, x: mid[0], y: mid[1], t: 0, loud: res && res.loud });
      if (res && res.loud) {
        shake(5);
        buzz(40);
        shush = 1.3;
        if (!tip && !mgBook().tip) {
          tip = '없는 무늬를 그리면 시끄러워요';
          tipT = 2.4;
          const b = mgBook();
          b.tip = 1;
          mgSave(b);
        }
      } else if (++miss >= 2 && g.up().length) {
        hint = g.face(g.up().sort((a, b) => b.y - a.y)[0]) || hint;
        hintT = 5;
        miss = 0;
      }
      return;
    }
    miss = 0;
    if (k === hint) hintT = 0;
    if (res.secret) {
      const b = mgBook();
      if (!(b.sec & res.secret)) {
        b.sec |= res.secret;
        mgSave(b);
      }
      word(res.secret === 1 ? '비밀 주문, 소원!' : '비밀 주문, 토닥토닥!', 195, 300, MG_C[k], 30);
    }
    const hits = [...res.hit, ...res.more],
      a0 = hits[0] && at[hits[0].id],
      C = !all && MG_CATCH[no];
    if (!a0) return;
    if (C && !talked && (C.m ? k === C.m : res.hit.some(o => o.k === C.o))) {
      talked = 1;
      talk = { w: C.w, t: 1.3 };
    }
    for (const o of hits) {
      const [x, y] = at[o.id] || [o.x, o.y],
        main = res.hit.includes(o);
      if (main) fx.push({ k: 'fly', P: Q, x: mid[0], y: mid[1], X: X(x), Y: Y(y), z: 52 / Math.max(60, f.size), t: 0, c: pal(o.id) });
      if (o.gone) fall.push({ a: thing(o), big: o.k === 'guest', x, y, m: k, t: -0.18, dir: Math.sign(x - 195 || 1), id: slept++, c: pal(o.id), f: at[o.id] && at[o.id][2] });
    }
    const l0 = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
    fx.push({
      k,
      t: -0.16,
      x: a0[0],
      y: a0[1],
      r: 30 + f.size * 0.36,
      d: [(B[0] - A[0]) / l0, (B[1] - A[1]) / l0],
      far: f.size * 2.6,
      L: hits.map(o => at[o.id])
    });
    const c = sky.getContext('2d');
    stroke(c, Q, X(a0[0]), Y(a0[1]), (52 / Math.max(60, f.size)) * 0.62, 1);
    c.fillStyle = '#fff';
    for (let i = 0; i < Q.length; i += 7) {
      c.beginPath();
      c.arc(X(a0[0]) + Q[i][0] * 0.55, Y(a0[1]) + Q[i][1] * 0.55, 1.6, 0, 7);
      c.fill();
    }
    if (res.n >= 3)
      word(
        '한 붓에 ' + res.n + (res.n >= need ? '!!' : '!'),
        clamp(a0[0], 80, 310),
        a0[1] - 34,
        res.n >= need ? '#ffe14d' : '#fff1d2',
        20 + res.n * 3
      );
    buzz(res.n >= 3 ? [15, 30, 25] : 12);
    beep(420 + res.n * 70, 0.16, 'triangle', 0.07, 1.5);
  }
  function finish(ok) {
    const b = mgBook(),
      full = s.bed.every(q => q) && !s.hurt,
      min = Math.min(420, Math.floor((from + s.t / MG_HOUR) * 60));
    if (all)
      return end(ok ? '해가 떴다!' : '다 깨 버렸다', {
        win: ok,
        next: -1,
        big: ok ? '아침 7시' : (min < 60 ? '밤 12시 ' : '새벽 ' + Math.floor(min / 60) + '시 ') + (min % 60) + '분',
        say: ok ? '밤을 새웠다. 교장 선생님은 끝까지 주무셨다.' : '깨 보니 버스다. 아직 신호등에 걸려 있다.'
      });
    if (ok)
      return end(no === 11 ? '졸업했다!' : MG_ORD[no] + ' 밤, ' + N.place + ' 조용!', {
        win: 1,
        say: no === 11 ? '때르르릉! 눈을 뜨니 학원 앞이다. ...지각이다!' : N.who + ': ' + N.why,
        stars: [1, full, s.big >= need],
        tags: ['수업 끝', full ? '셋 다 쿨쿨' : '깬 친구 ' + (3 - s.bed.filter(q => q).length), '한 붓에 ' + s.big + (s.big < need ? '/' + need : '')],
        // 졸업한 뒤의 노란 단추는 밤새기다(다른 게임도 마지막 판을 깨면 끝없는 판으로 간다)
        ...(no < 11 ? { next: no + 1, go: '다음 밤으로', redo: '이 밤 다시' } : { next: -1, go: '밤새기', act: () => start('magic', -1), also: ['이 밤 다시', 11] })
      });
    const m = no < 11 && mercy('magic', no),
      by = s.by;
    end('다 깨 버렸다', {
      say: MG_BYWHY[by] || '깨 보니 버스다. 아직 신호등에 걸려 있다.',
      note: m ? '세 번 다 깼다. 너구리가 뒷문을 열어 주었다.' : '',
      pass: m ? no + 1 : undefined,
      passGo: '다음 밤으로'
    });
  }
  const api = {
    update(dt) {
      if (size.w !== W || size.h !== H) size();
      t += dt;
      tipT = Math.max(0, tipT - dt);
      shush = Math.max(0, shush - dt);
      if (!tipT) tip = tip ? ' ' : tip;
      hintT = Math.max(0, hintT - dt);
      for (const L of [fx, fall, words]) for (const o of L) o.t += L === words ? -dt : dt;
      if (talk && (talk.t -= dt) < 0) talk = null;
      for (const o of fx) if (o.k === 'fly' && !o.lit && o.t >= 0.2) lit(o); // 선이 물건에 닿는 순간
      fx = fx.filter(o => o.t < 0.8);
      words = words.filter(o => o.t > 0);
      fall = fall.filter(o => {
        if (o.t < 1.05 || o.a === 'clock') return true;
        const c = pile.getContext('2d'),
          z = o.big ? 1.15 : 0.62,
          p = slot(o);
        if (o.a === 'dragon') mgDragon(c, p[0], p[1], 0.8, 1);
        else if (o.a !== 'clock') mgThing(c, o.a, p[0], p[1], z, 1, o.c);
        return false;
      });
      if (late && s.jam <= 0) cast(late);
      if (part && !pen && t - part.t > 0.5) cast(part.P, 1);
      if (won) {
        if (no === 11 && ring === 0 && won > 1.4) ring = -1;
        if (ring > 0) ring += dt;
        if (ring >= 0) won += dt;
        if (won > (no === 11 ? 3.9 : 2.7) && !said) {
          said = 1;
          finish(1);
        }
        return;
      }
      if (lost) {
        lost += dt;
        if (lost > 1 && !said) {
          said = 1;
          finish(0);
        }
        return;
      }
      const fl = s.flower.slice(),
        r = g.step(dt);
      fl.forEach((f, i) => {
        if (!f || s.flower[i]) return;
        word('꽃이 막아 줬다!', clamp(MG_BED[i], 90, 300), 530, '#ff9ed2', 26);
        buzz(12);
        for (let k = 0; k < (calm ? 0 : 12); k++) puff(X(MG_BED[i] + 34), floor() + 4, Math.cos(k * 0.52) * rnd(60, 150), Math.sin(k * 0.52) * rnd(60, 150) - 60, k % 3 ? '#ff9ed2' : '#ffe14d', 0.7, 6);
      });
      had.forEach((b, i) => {
        if (b && !s.bed[i]) {
          look[i] = t;
          s.hurt = 1;
          shake(9);
          buzz(70);
          word('!', MG_BED[i], 540, '#ff8296', 40);
        }
      });
      had = s.bed.slice();
      if (s.rang) {
        word('때르릉!', clamp(s.rang, 60, 330), 520, '#ffe14d', 28);
        shush = 1.3;
        buzz(40);
        s.rang = 0;
      }
      if (all && !r) {
        const h = from + Math.floor(s.t / MG_HOUR);
        if (h > hour) {
          hour = h;
          const i = s.bed.findIndex(q => !q);
          if (i >= 0) {
            s.bed[i] = 1;
            look[i] = 0;
          }
          s.star = s.heart = 1;
          word('댕, ' + hour + '시!', 195, 260, '#ffe9a8', 34);
          const b = mgBook();
          if (hour < 7) {
            Object.assign(g.L, mgHour(hour, marks, odds));
            b.night = { h: hour, bed: s.bed, pts: s.pts };
          } else {
            b.night = null;
            won = 0.01;
          }
          mgSave(b);
        }
      }
      if (all && r < 0) {
        const b = mgBook();
        b.night = null;
        mgSave(b);
      }
      if ((dreamT -= dt) < 0) {
        const L = [0, 1, 2].filter(i => s.bed[i]);
        dreamT = 8;
        if (L.length) dream = { i: L[Math.floor(Math.random() * L.length)], t: 2.6 };
      }
      if (dream && (dream.t -= dt) < 0) dream = null;
      if (r > 0) win();
      else if (r < 0) lost = 0.01;
    },
    draw() {
      cx.fillStyle = MG_PAPER;
      cx.fillRect(0, 0, W, H);
      const q = Math.floor(t * 5) % 2,
        show = won ? Math.min(1, 0.25 + won) : 0.2;
      cx.globalAlpha = show;
      cx.drawImage(sky, 0, 0, W, H);
      cx.globalAlpha = 1;
      for (let i = 0; i < 26; i++) {
        cx.fillStyle = i % 5 ? '#9a8ec4' : '#fff1d2';
        const z = 1 + hash(i * 3) * 1.3;
        cx.fillRect(hash(i) * W, 20 + hash(i + 40) * (floor() - 90), z, z);
      }
      if (far) {
        // 지우개똥 대왕을 우주까지 굴린 아이의 밤하늘에는 동그란 별이 하나 떠 있다
        inkDots(cx, [[X(338), 96]], 7, '#ffe9a8');
        cx.strokeStyle = 'rgba(255,233,168,.45)';
        cx.lineWidth = 2;
        cx.beginPath();
        cx.arc(X(338), 96, 12 + Math.sin(t * 1.5) * 1.5, 0, 7);
        cx.stroke();
      }
      if (s.slow > 0 && !won) {
        cx.fillStyle = 'rgba(255,154,74,' + 0.16 * Math.min(1, s.slow * 2) + ')';
        cx.fillRect(0, 0, W, floor() + 56);
      }
      scene();
      mgMoon(cx, X(195), 47, 25, won ? 1 : all ? (s.t % 35) / 35 : clamp(1 - s.left / N.L.n, 0, 1), t);
      cx.globalAlpha = pen || part || late ? 0.4 : 1;
      cx.drawImage(pile, 0, 0, W, H);
      cx.globalAlpha = 1;
      beds(q);
      for (const o of s.o.slice().sort((a, b) => a.y - b.y)) one(o, q);
      for (const o of fall) falling(o, q);
      for (const o of fx) magic(o);
      if (!won && !lost) intro();
      if (late) stroke(cx, late, 0, 0, 1, 0.45);
      if (part) stroke(cx, part.P, 0, 0, 1, 0.6);
      if (pen && pen.length > 1) {
        stroke(cx, pen, 0, 0, 1, 1);
        inkDots(cx, [pen[pen.length - 1]], stick[4] * 0.55 + 1, MG_CREAM);
      }
      cx.textAlign = 'center';
      for (const w of words) {
        cx.globalAlpha = clamp(w.t * 2, 0, 1);
        cx.font = w.z + 'px Gaegu';
        cx.fillStyle = w.c;
        outline(w.w, X(w.x), Y(w.y) - (1.1 - w.t) * 26, MG_PAPER);
      }
      cx.globalAlpha = 1;
      if (won && no === 11) {
        cx.font = '26px Gaegu';
        cx.fillStyle = MG_CREAM;
        if (ring <= 0) {
          outline('깨우기만 하느라', W / 2, floor() - 216, MG_PAPER);
          outline('자 본 적이 없다고 한다.', W / 2, floor() - 186, MG_PAPER);
        }
        if (ring < 0) {
          cx.font = '32px Gaegu';
          cx.fillStyle = '#ffe14d';
          outline('그런데 아침이 안 온다.', W / 2, floor() - 134, MG_PAPER);
          ghost('zig');
        }
        if (ring > 0) {
          cx.font = '52px Gaegu';
          cx.fillStyle = '#ffe14d';
          outline('때르르릉!', W / 2 + rnd(-4, 4), 330, MG_PAPER);
          cx.globalAlpha = clamp(ring - 0.9, 0, 1);
          cx.fillStyle = '#fffdf6';
          cx.fillRect(0, 0, W, H);
          cx.globalAlpha = 1;
        }
      }
      cx.textAlign = 'left';
      hud(s.pts + '점', all ? (hour ? '새벽 ' + hour + '시' : '밤 12시') : MG_ORD[no] + ' 밤 ' + N.place);
    },
    score: () => (all ? Math.min(420, Math.floor((from + s.t / MG_HOUR) * 60)) : s.pts),
    unit: all ? '분' : '점',
    best: all ? 'magic-night' : 'magic-' + no,
    down(x, y) {
      pen = [[x, y]];
      penT = t;
      was = g.seen();
    },
    move(x, y) {
      if (pen) {
        const p = pen[pen.length - 1];
        if (Math.hypot(x - p[0], y - p[1]) > 2.5) {
          pen.push([x, y]);
          if (!calm && pen.length % 2) puff(x + rnd(-5, 5), y + rnd(-5, 5), rnd(-20, 20), rnd(-10, 30), pen.length % 4 ? pal(pen.length) : MG_CREAM, 0.4, 4);
        }
      }
    },
    up() {
      const P = pen;
      pen = null;
      if (P && !over()) cast(P);
    },
    cancel() {
      pen = null;
    },
    key() {},
    test: { g, s, cast, look: () => look.slice(), last: null, state: () => ({ t, won, lost, slept, fx: fx.length }) }
  };
  // 닿는 순간: 하얗게 번쩍하고 가루가 튄다. 이 게임의 손맛이 여기 있다
  function lit(o) {
    o.lit = 1;
    shake(3);
    for (let i = 0; i < (calm ? 0 : 10); i++) {
      const a = (i / 10) * 6.283 + rnd(-0.3, 0.3);
      puff(o.X, o.Y, Math.cos(a) * rnd(90, 190), Math.sin(a) * rnd(90, 190), i % 3 ? o.c : MG_CREAM, 0.5, rnd(4, 8));
    }
  }
  function slot(o) {
    if (o.big) return [X(195), H - 62];
    const row = Math.floor(o.id / 9) % 4,
      c = o.id % 9;
    return [X(20 + c * 44 + (row % 2) * 12 + hash(o.id) * 8), H - 22 - row * 36 + hash(o.id + 9) * 6];
  }
  function scene() {
    cx.strokeStyle = 'rgba(255,241,210,.13)';
    cx.lineWidth = 2.5;
    const f = floor();
    for (let i = 0; i < 3; i++) {
      const x = X(62 + i * 133);
      cx.strokeRect(x - 34, 118, 68, 96);
      cx.beginPath();
      cx.moveTo(x, 118);
      cx.lineTo(x, 214);
      cx.moveTo(x - 34, 166);
      cx.lineTo(x + 34, 166);
      cx.stroke();
    }
    cx.beginPath();
    cx.moveTo(0, f + 56);
    cx.lineTo(W, f + 56);
    cx.stroke();
  }
  function beds(q) {
    const f = floor();
    MG_BED.forEach((bx, i) => {
      const c = CAST[crew[i]],
        x = X(bx),
        wake = look[i] && !s.bed[i],
        a = wake ? t - look[i] : 0,
        near = s.o.some(o => o.on && Math.abs(o.x - bx) < 70);
      inkLine(cx, [[x - 45, f - 16], [x + 45, f - 16], [x + 48, f + 14], [x - 48, f + 14]], 3 + i, '#fff1d2', MG_INK, 2);
      if (!wake || a < 0.9) {
        const h = mgSticker('h' + c.id + (wake ? 5 : c.id === 8 ? 4 : near || s.z ? 6 : 2), 70, 84, k =>
          castHead(k, c, 0, -4, 1, wake ? 5 : c.id === 8 ? 4 : near || s.z ? 6 : 2)
        );
        cx.globalAlpha = wake ? clamp(2 - a * 2.2, 0, 1) : 1;
        mgStick(cx, h, x, f - 6 - (wake ? Math.sin(Math.min(a, 0.5) * 6.3) * 34 : Math.sin(t * 2 + i) * 1.2), 1);
        cx.globalAlpha = 1;
      }
      const h = wake ? 8 : 0;
      mgStick(cx, blanket(c, i), x, f + 31 + h, 1);
      if (0) inkLine(cx, [[x - 50, f + 14 + h], [x - 20, f + 9 + h], [x + 20, f + 9 + h], [x + 50, f + 14 + h], [x + 53, f + 52], [x - 53, f + 52]], 5 + i, '#fff');
      if (s.flower[i])
        for (let k = 0; k < 6; k++) {
          inkDots(cx, [[x + 34 + Math.cos(k * 1.05) * 8, f + 4 + Math.sin(k * 1.05) * 8]], 5, '#ff9ed2');
          if (k === 5) inkDots(cx, [[x + 34, f + 4]], 5, '#ffe14d');
        }
      if (!wake) {
        cx.fillStyle = s.z ? '#ff8296' : MG_CREAM;
        cx.textAlign = 'left';
        const z = s.z ? 1 : 2;
        for (let k = 0; k < z; k++) {
          cx.font = 15 + k * 5 + 'px Gaegu';
          cx.fillText('z', x + 22 + k * 9, f - 28 - k * 11 + Math.sin(t * 2 + k) * 2);
        }
      }
      if (shush && !wake && i === (s.bed[1] ? 1 : s.bed[0] ? 0 : 2)) {
        cx.textAlign = 'center';
        cx.font = '24px Gaegu';
        cx.fillStyle = '#ff8296';
        outline('쉿!', x, f - 46, MG_PAPER);
      } else if (dream && dream.i === i && !wake && MG_DREAM[c.id]) {
        cx.textAlign = 'center';
        cx.font = '16px Gaegu';
        cx.fillStyle = '#d8ccf0';
        outline(MG_DREAM[c.id], clamp(x, 92, W - 92), f - 52, MG_PAPER);
      }
    });
    if (s.hush > 0 && (s.hush > 2 || Math.sin(t * 20) > 0)) {
      cx.fillStyle = 'rgba(255,150,200,.28)';
      cx.fillRect(0, f - 70, W, 130);
      cx.fillStyle = '#ff8296';
      cx.textAlign = 'center';
      cx.font = '26px Gaegu';
      outline('♥', X(195), f - 66 + Math.sin(t * 3) * 3, MG_PAPER);
    }
    if (no > 2 || all) mgDragon(cx, X(368), f + 44, 0.42, 1);
    const ey = [X(12), f + 78],
      bl = Math.sin(t * 0.9) > 0.97;
    cx.fillStyle = 'rgba(120,108,150,.55)';
    for (const d of [-7, 7]) {
      cx.beginPath();
      cx.ellipse(ey[0] + d + 6, ey[1] + 1, 8.5, 6.5, d * 0.03, 0, 7);
      cx.fill();
    }
    if (!bl)
      for (const d of [-7, 7]) {
        inkDots(cx, [[ey[0] + d + 6, ey[1]]], 4.6, '#ffe14d');
        inkDots(cx, [[ey[0] + d + 6, ey[1]]], 1.8, MG_INK);
      }
  }
  const zoom = () => 0.5 + 0.5 * ky; // 낮은 화면에서는 물건을 줄여 겹치지 않게
  function blanket(c, i) {
    const k = 'b' + c.id + i;
    if (mgKeep[k]) return mgKeep[k];
    const e = document.createElement('canvas');
    e.width = 224;
    e.height = 104;
    const g = e.getContext('2d');
    g.scale(2, 2);
    g.translate(56, 21);
    inkLine(g, [[-50, -17], [-20, -13], [20, -13], [50, -17], [53, 21], [-53, 21]], 5 + i, castTint(c, 0.05), MG_CREAM, 2.4);
    inkDots(g, [[-30, -2], [-8, 8], [14, -4], [34, 9]], 3.4, 'rgba(255,255,255,.55)');
    e.w = 112;
    e.h = 52;
    return (mgKeep[k] = e);
  }
  function one(o, q) {
    const e = clamp((t - (o.vt === undefined ? t - 1 : o.vt)) * 16, 0, 1);
    o.vt = t;
    o.vx = o.vx === undefined ? o.x : o.vx + (o.x - o.vx) * e;
    o.vy = o.vy === undefined ? o.y : o.vy + (o.y - o.vy) * e;
    const x = X(o.vx),
      y = Y(o.vy),
      k = thing(o),
      sw = o.on ? Math.sin(o.on * 60) * 5 : Math.sin(t * 2 + o.id) * 4,
      big = o.k === 'guest',
      z = big ? 1.75 : 0.98,
      open = o.k === 'umb' && o.y < 340 && (s.t - o.born) % 2.6 > 0.9;
    if (o.k === 'clock') return mgClock(cx, x, 166, 80, o.m, o.at, 0, q);
    if (o.tie && !o.tie.gone && o.id < o.tie.id) {
      cx.strokeStyle = MG_CREAM;
      cx.lineWidth = 2;
      cx.beginPath();
      cx.moveTo(x, y - 20);
      cx.quadraticCurveTo((x + X(o.tie.x)) / 2, y + 26, X(o.tie.x), Y(o.tie.y) - 20);
      cx.stroke();
    }
    cx.save();
    cx.translate(x + sw, y);
    cx.rotate(sw * 0.018);
    if (o.hold > 0 || (o.nap > 0 && o.nap < 1.2 && o.tie)) cx.translate(rnd(-1.5, 1.5), 0); // 실내화가 다시 깨기 1.2초 전부터 떤다
    if (k === 'dragon' || big) k === 'dragon' ? mgDragon(cx, 0, 0, 1.35, 0, q) : mgThing(cx, k, 0, 0, z, 0, null, q);
    else mgStick(cx, mgPic(k, o.nap > 0 ? 2 : 0, q, open), 0, 0, zoom());
    if (!o.nap && !open) {
      const m = g.face(o),
        bx = (k === 'shoe' ? 6 : k === 'book' ? 4 : 0) * z,
        u = big ? 1 : zoom(),
        b = k === 'dragon' ? 26 : MG_BELLY[k] * z * u,
        r = big ? 19 : 13.5 * u,
        turning = o.k === 'box' && (s.t - o.born) % g.L.turn > g.L.turn - 0.7;
      if (turning) cx.scale(Math.cos((s.t - o.born) * 30) || 1, 1);
      if (m === 'dot') inkDots(cx, [[0, 17 * u + Math.sin(t * 14) * 1.5]], 6.5 * u, '#ffe9a8');
      else if (m) mgMark(cx, m, bx, b, r, k === 'dragon' ? mgDark[m] : null, big ? 6.5 : 6);
    }
    cx.restore();
    if (o.m.length > 1 && o.k !== 'box' && o.k !== 'clock')
      o.m.slice(1).forEach((m, i) => {
        const a = x + (i - (o.m.length - 2) / 2) * 24,
          b = y + (big ? 74 : 48);
        cx.fillStyle = MG_PAPER;
        cx.beginPath();
        cx.arc(a, b, 11, 0, 7);
        cx.fill();
        mgMark(cx, m, a, b, 7.5, null, 3);
      });
  }
  function falling(o, q) {
    const p = slot(o),
      e = clamp((o.t - 0.42) / 0.6, 0, 1),
      k = clamp(o.t / 0.42, 0, 1),
      up = o.t < 0 ? 0 : k,
      dx = o.m === 'line' ? 0 : o.m === 'spiral' ? Math.sin(k * 9) * 22 * (1 - k) : 0,
      x = X(o.x) + dx,
      y = Y(o.y) - (o.m === 'circle' ? up * 90 : up * 16),
      z = (o.big ? 1.75 : 0.98) + ((o.big ? 1.15 : 0.62) - (o.big ? 1.75 : 0.98)) * e;
    const px = x + (p[0] - x) * e,
      py = y + (p[1] - y) * e - Math.sin(e * 3.14) * 40,
      nap = o.t > 0.02;
    if (o.a === 'clock') return mgClock(cx, X(195) + (ring > 0 ? rnd(-6, 6) : 0), 166 + (ring > 0 ? rnd(-4, 4) : 0), 80, Array(12).fill(null), 0, ring > 0 ? 0 : 1, q);
    if (o.t > 0 && o.t < 0.1) {
      cx.globalAlpha = 1 - o.t * 10;
      inkDots(cx, [[px, py]], 36, '#fffdf6');
      cx.globalAlpha = 1;
    }
    if (o.a === 'dragon') mgDragon(cx, px, py, 1.35 - 0.55 * e, nap, q);
    else if (!nap && !o.big) {
      mgStick(cx, mgPic(o.a, 0, q), px, py, zoom());
      if (MG_MARK[o.f] && MG_BELLY[o.a]) mgMark(cx, o.f, px + (o.a === 'shoe' ? 6 : o.a === 'book' ? 4 : 0), py + MG_BELLY[o.a] * 0.98 * zoom(), 13.5 * zoom(), null, 6);
    }
    else mgThing(cx, o.a, px, py, z * (o.big ? 1 : zoom()), nap, nap ? o.c : null, q);
    if (o.m === 'circle' && o.t > 0 && o.t < 0.5) {
      cx.strokeStyle = '#ffd6ee';
      cx.lineWidth = 2.5;
      cx.beginPath();
      cx.arc(px, py, 38, 0, 7);
      cx.stroke();
      inkLine(cx, [[px - 20, py - 20], [px - 11, py - 28]], 3, null, '#fff', 3, true);
    }
  }
  function magic(o) {
    if (o.k === 'fly') {
      if (o.t > 0.2) return;
      for (const lag of calm ? [0] : [0.3, 0.15, 0]) {
        const e = Math.max(0, o.t / 0.2 - lag),
          z = 1 + (o.z - 1) * e;
        stroke(cx, o.P, o.x + (o.X - o.x) * e * e, o.y + (o.Y - o.y) * e * e, z, lag ? 0.3 - lag : 1);
      }
      return;
    }
    if (o.k === 'dud') {
      cx.save();
      cx.globalAlpha = clamp(1 - o.t * 1.6, 0, 1);
      cx.translate(0, o.t * o.t * 160);
      cx.lineCap = 'round';
      cx.strokeStyle = o.loud ? '#ff8296' : '#c9bfe0';
      cx.lineWidth = 6;
      path(cx, o.P, o.x + (o.loud ? rnd(-3, 3) : 0), o.y, 1 - o.t * 0.5);
      cx.stroke();
      cx.restore();
      return;
    }
    if (o.t < 0) return;
    const x = X(o.x),
      y = Y(o.y),
      a = clamp(1 - o.t * 1.5, 0, 1),
      c = MG_C[o.k];
    cx.save();
    cx.globalAlpha = a;
    cx.strokeStyle = c;
    cx.lineWidth = 4;
    cx.lineCap = 'round';
    if (o.k === 'circle') {
      cx.globalAlpha = a * 0.5;
      cx.fillStyle = c;
      cx.beginPath();
      cx.arc(x, y - o.t * 380, o.r, 0, 7);
      cx.fill();
      cx.globalAlpha = a;
      cx.stroke();
    } else if (o.k === 'line')
      for (const d of [-16, 0, 16]) {
        const e = Math.min(1, o.t * 2.6),
          u = o.far * e;
        cx.beginPath();
        cx.moveTo(x + o.d[0] * u * 0.5 - o.d[1] * d, y + o.d[1] * u * 0.5 + o.d[0] * d);
        cx.lineTo(x + o.d[0] * u - o.d[1] * d, y + o.d[1] * u + o.d[0] * d);
        cx.stroke();
      }
    else if (o.k === 'zig') {
      cx.lineWidth = 5;
      for (let i = 1; i < o.L.length; i++) {
        const [p, r] = [o.L[i - 1], o.L[i]];
        cx.beginPath();
        cx.moveTo(X(p[0]), Y(p[1]));
        for (let k = 1; k < 5; k++) cx.lineTo(X(p[0] + ((r[0] - p[0]) * k) / 5) + rnd(-10, 10), Y(p[1] + ((r[1] - p[1]) * k) / 5) + rnd(-10, 10));
        cx.lineTo(X(r[0]), Y(r[1]));
        cx.stroke();
      }
      if (o.t < 0.1) {
        cx.globalAlpha = 0.16;
        cx.fillStyle = '#fff';
        cx.fillRect(0, 0, W, H);
      }
    } else if (o.k === 'spiral') {
      cx.translate(x, y);
      cx.rotate(o.t * 14);
      mgMark(cx, 'spiral', 0, 0, 90 * (1 - o.t * 0.7), c, 5);
    } else if (o.k === 'eight') {
      cx.lineWidth = 5;
      for (let i = 1; i < o.L.length; i++) {
        const p = o.L[0],
          r = o.L[i];
        cx.beginPath();
        cx.moveTo(X(p[0]), Y(p[1]));
        cx.quadraticCurveTo(X((p[0] + r[0]) / 2) + 40, Y((p[1] + r[1]) / 2) - 30, X(r[0]), Y(r[1]));
        cx.stroke();
      }
    } else if (o.k === 'tri') {
      cx.globalAlpha = a * 0.3;
      cx.fillStyle = c;
      cx.beginPath();
      cx.arc(x, y, 60 + o.t * 420, 0, 7);
      cx.fill();
    } else if (o.k === 'dot') {
      cx.beginPath();
      cx.arc(x, y, 10 + o.t * 90, 0, 7);
      cx.stroke();
    } else if (o.k === 'vee') {
      cx.beginPath();
      cx.moveTo(x, y);
      cx.quadraticCurveTo(x + 30, (y + floor()) / 2, x, floor());
      cx.stroke();
    } else if (o.k === 'star')
      for (let i = 0; i < 12; i++) {
        const e = o.t * 520,
          b = i * 0.524;
        mgMark(cx, 'star', W / 2 + Math.cos(b) * e, H * 0.4 + Math.sin(b) * e, 13, pal(i), 4);
      }
    cx.restore();
  }
  // 본보기: 점선 위로 손가락 하나가 따라 그린다. 엄지로 그릴 자리에 나온다
  function ghost(k) {
    const x = W / 2,
      y = floor() + (H - floor()) * 0.56,
      r = 46,
      P = MG_MARK[k],
      e = ((t * 0.75) % 1.25) / 1,
      n = P.length - 1,
      u = clamp(e, 0, 1) * n,
      i = Math.min(n - 1, Math.floor(u)),
      p = [P[i][0] + (P[i + 1][0] - P[i][0]) * (u - i), P[i][1] + (P[i + 1][1] - P[i][1]) * (u - i)];
    cx.fillStyle = 'rgba(23,18,31,.72)';
    cx.beginPath();
    cx.arc(x, y, 72, 0, 7);
    cx.fill();
    cx.save();
    cx.setLineDash([3, 9]);
    mgMark(cx, k, x, y, r, '#fff1d2', 3);
    cx.restore();
    inkDots(cx, [[x + p[0] * r, y + p[1] * r]], 13, 'rgba(255,241,210,.35)');
    inkDots(cx, [[x + p[0] * r, y + p[1] * r]], 7, MG_C[k]);
  }
  // 이불 바로 위에서 그 밤의 아이가 하는 말. 내려오는 것을 가리지 않는 낮은 자리
  function speak(text, a) {
    const y = floor() - 104;
    cx.globalAlpha = a;
    if (no === 11) mgMoon(cx, X(58), y, 26, 1, t);
    else
      mgStick(
        cx,
        mgSticker('k' + no, 130, 130, k => mgKid(k, no, 0, 8, 1)),
        X(58),
        y,
        1.25
      );
    cx.font = '21px Gaegu';
    let lines = [text];
    if (cx.measureText(text).width > 250) {
      // 긴 말은 가운데 가까운 띄어쓰기에서 두 줄로 나눈다(칸 가로 390을 넘지 않게)
      const sp = [...text].map((c, i) => (c === ' ' ? i : -1)).filter(i => i > 0),
        at = sp.sort((u, v) => Math.abs(u - text.length / 2) - Math.abs(v - text.length / 2))[0];
      if (at) lines = [text.slice(0, at), text.slice(at + 1)];
    }
    const w = Math.max(...lines.map(l => cx.measureText(l).width)),
      hh = 40 + (lines.length - 1) * 24;
    cx.fillStyle = MG_CREAM;
    rr(X(104), y - 22 - (lines.length - 1) * 12, w + 26, hh, 14);
    cx.fill();
    cx.fillStyle = MG_INK;
    cx.textAlign = 'left';
    lines.forEach((l, i) => cx.fillText(l, X(117), y + 6 + (i - (lines.length - 1) / 2) * 24));
    cx.globalAlpha = 1;
  }
  function intro() {
    if (tip && tipT > 0) speak(tip, clamp(tipT * 4, 0, 1));
    else if (talk) speak(talk.w, clamp(talk.t * 4, 0, 1));
    else if (t < 3.4 && !all) speak(N.say, clamp(t * 4, 0, 1) * clamp((3.4 - t) * 4, 0, 1));
    if ((!all && !s.big && t > 0.6) || hintT > 0) ghost(hintT > 0 || g.seen().has(hint) ? hint : g.face(g.up().filter(o => o.k !== 'bell').sort((a, b) => b.y - a.y)[0] || { m: [hint] }) || hint);
    else if (!all && no === 0 && !s.tapped && s.o.some(o => o.k === 'bell')) {
      const x = W / 2,
        y = floor() + (H - floor()) * 0.56,
        e = (t * 2) % 1;
      inkDots(cx, [[x, y]], 7, '#ffe9a8');
      cx.strokeStyle = '#ffe9a8';
      cx.lineWidth = 3;
      cx.globalAlpha = 1 - e;
      cx.beginPath();
      cx.arc(x, y, 8 + e * 34, 0, 7);
      cx.stroke();
      cx.globalAlpha = 1;
    }
  }
  api.still = () => api;
  return api;
};
const mgDark = {
  circle: '#d13f8d',
  line: '#1f7fb8',
  zig: '#b98200',
  vee: '#3f8a1d',
  spiral: '#7646c9',
  tri: '#c65512',
  eight: '#0f8f7d',
  star: '#b98200',
  heart: '#c93a4c'
}; // 밝은 배 위에서 쓰는 짙은 무늬색
// 고르는 화면 맨 위: 오졸려의 한마디와 별 수, 한 붓 최고
function mgOjol(b, n) {
  const done = b.s.filter(m => m & 1).length,
    say =
      b.s[11] & 1 ? '졸업 축하해. 낮에 보자. 난 잘 거야.'
      : done >= 9 ? '맨 아래층에서 째깍째깍 소리가 나.'
      : done >= 6 ? '지하실 문, 뒤에도 뭐라고 쓰여 있어.'
      : b.s[2] & 1 ? '용 재웠다며? 난 이틀 걸렸어.'
      : done >= 1 ? '살살 그려. 친구들 깬다.'
      : '왔어? 여기선 안 졸려.',
    c = $('ojolface'),
    g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  g.save();
  g.scale(2, 2);
  mgStick(g, mgSticker('ojol', 70, 84, k => castHead(k, CAST[2], 0, -4, 1, 0)), 29, 29, 0.78);
  g.restore();
  $('ojolsay').textContent = say;
  $('nightrec').innerHTML = '별 ' + n + '/36' + (b.big ? '<br>한 붓 최고 ' + b.big : '');
}
function nightBook() {
  openPage('night');
  const b = mgBook(),
    n = mgStars(b),
    open = opened(
      'magic',
      b.s.map(m => m & 1)
    ),
    now = b.s.findIndex((m, i) => open[i] && !(m & 1));
  $('nightstars').textContent = '';
  mgOjol(b, n);
  $('windows').innerHTML = MG_NIGHTS.map(
    (N, i) =>
      (i === 6 ? '<p>' + (b.s[6] & 1 ? '어서 오시오' : '들어오지 마시오') + '</p>' : '') +
      '<button data-night="' +
      i +
      '"' +
      (open[i] ? '' : ' disabled') +
      ' class="' +
      (b.s[i] & 1 ? 'lit' : '') +
      (i === now ? ' now' : '') +
      '" aria-label="' +
      MG_ORD[i] +
      ' 밤 ' +
      N.place +
      '"><canvas></canvas><b>' +
      N.place +
      '</b><i>' +
      [0, 1, 2].map(k => '<u' + ((b.s[i] >> k) & 1 ? ' class="on"' : '') + '></u>').join('') +
      '</i></button>'
  ).join('');
  [...$('windows').querySelectorAll('button')].forEach((e, i) => {
    const c = e.firstChild,
      g = c.getContext('2d');
    c.width = 208;
    c.height = 168;
    g.scale(2, 2);
    const lit = b.s[i] & 1;
    if (lit) {
      const w = g.createLinearGradient(0, 0, 104, 84);
      MG_NIGHTS[i].pal.forEach((p, k) => w.addColorStop(k / 3, p));
      g.fillStyle = w;
    } else g.fillStyle = open[i] ? '#3a2f58' : '#221a33';
    g.fillRect(0, 0, 104, 84);
    if (open[i])
      i === 11
        ? mgMoon(g, 52, 48, 24, lit ? 1 : 0.3, 0)
        : mgStick(
            g,
            mgSticker('k' + i, 130, 130, q => mgKid(q, i, 0, 8, 1)),
            52,
            46,
            i === 4 ? 0.95 : 1.05
          );
    else {
      inkDots(g, [[45, 44], [59, 44]], 4, '#ffe14d');
    }
  });
  $('sticks').innerHTML = MG_STICK.map(
    (p, i) =>
      '<button data-stick="' +
      i +
      '"' +
      (n >= p[0] ? '' : ' disabled') +
      ' aria-pressed="' +
      (b.pen === i) +
      '">' +
      (n >= p[0] ? p[1] : '별 ' + p[0]) +
      '</button>'
  ).join('');
  $('walls').textContent =
    (b.sec & 1 ? '비밀 주문 하나: 별을 한 번에 그리면 모두 잠든다' : '화장실 벽에 별을 한 번에 그린 낙서가 있다') +
    '\n' +
    (b.sec & 2 ? '비밀 주문 둘: 하트를 그리면 12초 동안 아무도 안 깬다' : '마음을 그리면 한동안 아무도 안 깬다는 소문이 있다');
  const best = record('magic-night');
  $('allnight').hidden = !open[10];
  $('allnight').textContent = b.night
    ? '이어서 밤새기: 새벽 ' + b.night.h + '시부터'
    : '밤새기' +
      (best
        ? '  최고 ' + (best >= 420 ? '아침 7시' : best < 60 ? '밤 12시 ' + best + '분' : '새벽 ' + Math.floor(best / 60) + '시 ' + (best % 60) + '분')
        : '');
}
$('nightback').onclick = () => menu();
$('windows').onclick = e => {
  const b = e.target.closest('[data-night]');
  if (b && !b.disabled) start('magic', +b.dataset.night);
};
$('sticks').onclick = e => {
  const b = e.target.closest('[data-stick]');
  if (b && !b.disabled) {
    const k = mgBook();
    k.pen = +b.dataset.stick;
    mgSave(k);
    nightBook();
  }
};
$('allnight').onclick = () => start('magic', mgBook().night ? -2 : -1);
