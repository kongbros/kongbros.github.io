// 쌤 몰래 댄스: 누르고 있으면 춤, 떼면 얼른 앉는다. 선생님이 돌아볼 때 춤추고 있으면 들킨다.
// 위험은 언제나 똑같이 온다. 움직이던 것(분필, 신문, 교장쌤의 말, 반짝이 공)이 멈추고 0.9초 뒤. 물음표가 떠도 그것이 계속 움직이면 가짜다.
// 차례: 수업 표, 관절 인형과 춤 열둘, 우리 반, 선생님, 교실 물건, 화면 도구, Games.dance(흐름과 그리기), 연습장.

// ── 수업 ──
// stop 멈추면 위험한 것, sec 수업 길이, w 쓰는 시간[최소, 최대], look 돌아보는 시간, fake 가짜가 섞이는 비율
// keep 시간 별을 받으려면 남겨야 하는 초
// g 연습이 차는 빠르기(신남 x1일 때 초당). 0.45초에 떼는 조심스러운 봇이 시간의 65%에 채우도록 봇으로 맞춘 값이다
// kind 앞에 선 모습(없으면 칠판, paper 신문, talk 조회, stage 무대), room 바닥과 벽, say 칠판에 쓰는 글
// free 몇 번째로 돌아본 다음에 마음껏 시간이 오나, door 앞문, pane 복도 창문, beat 박자 하나의 길이
const DC_LESSONS = [
  { sub: '국어', who: '또박쌤', rule: '분필이 멈추면 돌아본다', stop: '분필이', sec: 50, keep: 25, w: [2.6, 3.5], look: [1.2, 1.6], fake: 0, g: 2.99,
    say: ['가는 말이 고와야', '오는 말이 곱다', '받침을 빼먹지 말 것', '주인공의 마음은?', '밑줄 쫙, 별 다섯 개'] },
  { sub: '수학', who: '연산쌤', rule: '쓰는 시간이 들쭉날쭉하다', stop: '분필이', sec: 50, keep: 25, w: [1.6, 6.5], look: [1, 1.6], fake: 0, g: 2.3,
    say: ['7 x 8 = 56', '99 - 1 = 98', '반의 반의 반은?', '답: 사과 세 개', '12 + 30 = 42'] },
  { sub: '미술', who: '물감쌤', rule: '여기서부터 친구들이 따라 춘다', stop: '분필이', sec: 50, keep: 25, w: [2, 3.8], look: [1, 1.6], fake: 0, g: 2.99,
    say: ['빨강 + 노랑 = 주황', '선은 천천히 긋기', '물감은 먹지 않기', '하늘은 꼭 파랄까?', '파랑 + 노랑 = 초록'] },
  { sub: '과학', who: '펑펑쌤', rule: '펑! 연기가 차면 마음껏 춘다', stop: '분필이', sec: 50, keep: 28, w: [1.8, 3.8], look: [1, 1.6], fake: 0, free: [1, 4], g: 2.49,
    say: ['섞지 마시오', '거품이 나면 뒤로', '물 + 가루 = ?', '이번엔 진짜 안전', '고글을 꼭 쓸 것'] },
  { sub: '영어', who: '헬로쌤', rule: '헛기침은 가짜다', stop: '분필이', sec: 50, keep: 31, w: [1.8, 3.8], look: [1, 1.7], fake: 0.45, g: 2.61,
    say: ['How are you?', 'I am fine.', 'Thank you.', 'And you?', 'I like pizza.'] },
  { sub: '체육', who: '호각쌤', rule: '짧게 자주 돌아본다', stop: '분필이', sec: 50, keep: 34, w: [1.6, 2.6], look: [0.8, 1], fake: 0.2, g: 3.24, room: 'gym',
    say: ['준비 운동이 반이다', '앞으로 나란히', '피구는 다음 시간에', '줄넘기 백 번', '물은 조금씩'] },
  { sub: '음악', who: '라라쌤', rule: '박자에 맞춰 돌아본다', stop: '분필이', sec: 50, keep: 30, w: [3.6, 3.6], look: [0.9, 0.9], fake: 0, beat: 0.45, g: 2.35 },
  { sub: '사회', who: '지도쌤', rule: '복도 창문으로 교장쌤도 지나간다', stop: '분필이', sec: 50, keep: 31, w: [1.8, 3.8], look: [1, 1.5], fake: 0.35, pane: 1, g: 2.64,
    say: ['여기가 우리 동네', '강은 바다로 간다', '지도는 북쪽이 위', '섬은 모두 몇 개?', '동해 서해 남해'] },
  { sub: '자습', who: '신문쌤', rule: '신문 구멍에 눈이 보이면 위험하다', stop: '신문이', sec: 50, keep: 31, w: [1.6, 4], look: [1, 1.8], fake: 0.4, g: 2.64, kind: 'paper' },
  { sub: '급식', who: '영양쌤', rule: '전화 받으러 나간다. 문고리가 돌면 돌아온다', stop: '분필이', sec: 50, keep: 28, w: [1.6, 3.8], look: [1, 1.6], fake: 0.35, free: [1, 4], door: 1, g: 2.33, room: 'meal',
    say: ['월: 카레', '화: 돈가스', '수: 비빔밥', '목: 떡국', '금: 스파게티'] },
  { sub: '조회', who: '교장쌤', rule: '졸면서 말하다가 한쪽 눈만 뜬다', stop: '말이', sec: 50, keep: 30, w: [1.6, 4.2], look: [1, 1.8], fake: 0.45, g: 2.55, room: 'hall', kind: 'talk',
    say: ['에... 또...', '끝으로...', '마지막으로...', '정말 끝으로...', '하나만 더...', '진짜 마지막으로...'] },
  { sub: '학예회', who: '', rule: '무대 불이 꺼지면 얼음', stop: '반짝이 공이', sec: 55, keep: 33, w: [1.6, 4.2], look: [0.9, 2], fake: 0.5, g: 2.28, room: 'stage', kind: 'stage' },
];
const DC_SORRY = ['스트레칭이에요', '모기를 잡았어요', '의자가 뜨거워요', '발이 저려서요', '국민체조예요', '바람이 밀었어요', '쥐가 났어요. 발에요', '춤 아니고 기지개요', '지우개가 튀었어요', '등이 가려워서요'];
const DC_DAY = 3;   // 이만큼 깨면 「하루 종일」이 열린다
// 기록: 수업마다 별 비트(1 성공, 2 안 들킴, 4 시간). bus.js도 읽는다
function dcBook() {
  let b = null; try { b = JSON.parse(save.get('dancebook')); } catch (e) {}
  const s = b && Array.isArray(b.s) ? b.s : [];
  return { s: DC_LESSONS.map((_, i) => clamp(Math.floor(+s[i]) || 0, 0, 7)) };
}

// ── 관절 인형과 춤 열둘 ──
// 춤은 박자 b를 받아 자세를 돌려준다. 적지 않은 것은 서 있는 자세(DC_STAND) 그대로다.
//   x·y 엉덩이가 옮겨 간 만큼(y가 +면 앉고 -면 뛴다), r 몸 기울기, h 머리 [x, y, 기울기], up 어깨 올림 [왼, 오른]
//   L·R 팔 [위팔 각, 아래팔 각]. 아래가 0, 오른쪽이 +, 위가 π. H를 주면 각 대신 두 손의 자리
//   l·m 왼발·오른발 [x, y], len 팔 늘이기, fat 배, f 표정(castFace의 번호). 나머지는 손에 든 것이나 별난 팔다리다
const DC_PI = Math.PI, DC_ARM = 19, DC_LEG = 16, DC_TRUNK = 25, DC_HIP = -31;
const DC_STAND = { x: 0, y: 0, r: 0, h: [0, 0, 0], up: [0, 0], L: [-0.3, -0.1], R: [0.3, 0.1], l: [-8, 0], m: [8, 0], len: 1, fat: 1, f: 1 };
const dcEase = f => f * f * (3 - 2 * f), dcMod = (a, n) => ((a % n) + n) % n;
const dcSwing = b => Math.sin(1.4 * Math.sin(b * DC_PI)) / 0.985;   // 두 박에 한 번 오간다. 양 끝에서 잠깐 머문다
const dcBlend = (a, b, f) => a === undefined ? b : Array.isArray(b) ? b.map((v, i) => dcBlend(a[i], v, f)) : a + (b - a) * f;
function dcMix(A, B, f) { const o = {}; for (const k in B) o[k] = k === 'f' ? B.f : dcBlend(A[k], B[k], f); return o; }
// 박마다 다음 자세로 간다. 박의 앞쪽 k만큼에서 옮기고 나머지는 멈춰 있는다
function dcKeys(list, k) {
  const L = list.map(o => Object.assign({}, DC_STAND, o)), n = L.length;
  return b => { const i = Math.floor(b); return dcMix(L[dcMod(i - 1, n)], L[dcMod(i, n)], dcEase(Math.min(1, (b - i) / k))); };
}
// 왼쪽과 오른쪽을 뒤집은 자세
function dcFlip(o) {
  const s = Object.assign({}, DC_STAND, o), spot = v => [-v[0], v[1]], bend = v => [-v[0], -v[1]];
  const p = Object.assign({}, s, { x: -s.x, r: -s.r, h: [-s.h[0], s.h[1], -s.h[2]], L: bend(s.R), R: bend(s.L), l: spot(s.m), m: spot(s.l) });
  if (s.H) p.H = [spot(s.H[1]), spot(s.H[0])];
  if (s.spoon) p.spoon = [-s.spoon[0], s.spoon[1], -s.spoon[2]];
  return p;
}
const DC_ROBOT = (() => {
  const Q = DC_PI / 2, A = { L: [-Q, -DC_PI], R: [Q, 0], r: -0.13, x: -5, h: [-4, 0, -0.3], m: [15, -13], len: 1.2, f: 0 }, B = dcFlip(A);
  const C = { L: [-Q, -DC_PI], R: [Q, DC_PI], y: 11, l: [-16, 0], m: [16, 0], h: [0, 2, 0], len: 1.2, f: 4 };
  const D = { L: [-Q, 0], R: [Q, 0], y: -2, h: [0, -2, 0], len: 1.2, f: 0 };
  return dcKeys([A, B, A, B, C, D, C, D], 0.22);
})();
const DC_BATON = (() => {
  const up = { y: -5, L: [-2.5, -2.9], R: [2.5, 2.9], h: [0, -3, 0], l: [-5, 0], m: [5, 0], len: 1.1, f: 2 };
  const right = { x: 9, y: 11, r: 0.44, L: [-2, -2.7], R: [1.9, 1.5], h: [3, 0, 0.3], l: [-26, 0], m: [16, 0], len: 1.2, f: 2 };
  const left = { x: -9, y: 11, r: -0.44, L: [-1.9, -1.4], R: [-0.6, -1.9], h: [-3, 0, -0.3], l: [-16, 0], m: [26, 0], len: 1.2, f: 2 };
  const small = { y: 15, L: [-0.7, 0.7], R: [0.7, -0.7], h: [0, 6, 0], l: [-13, 0], m: [13, 0], f: 6 };
  return dcKeys([up, right, up, left, small, small, up, up], 0.55);
})();
const DC_SPOON = (() => {
  const dig = { x: 5, y: 13, r: 0.42, h: [-2, 2, 0.25], H: [[44, -22], [50, -37]], l: [-18, 0], m: [16, 0], len: 1.15, spoon: [39, -5, -0.32], f: 7 };
  const eat = { x: -3, y: -3, r: -0.18, h: [0, -2, -0.42], H: [[10, -86], [23, -78]], len: 1.1, spoon: [1, -108, -1.9], f: 5 };
  const yum = { y: 5, h: [0, 1, 0.16], H: [[-10, -36], [34, -48]], l: [-13, 0], m: [13, 0], spoon: [40, -84, DC_PI], fat: 2, f: 7 };
  return dcKeys([dig, eat, yum, dcFlip(dig), dcFlip(eat), dcFlip(yum)], 0.45);
})();
// 이어 추기의 마디마다 끼는 디스코 찌르기
function dcDisco(p) {
  const k = dcEase(Math.min(1, p % 1 * 3)), o = { x: -7 * k, y: 4 * k, r: 0.2 * k, h: [0, 0, 0.22 * k], L: [-0.9, 0.9], R: [2.3, 2.3], len: 1.2, l: [-10, 0], m: [22, 0], f: 7 };
  return Math.floor(p) % 2 ? dcFlip(o) : o;
}

// [이름, 빠르기(초당 박), 자세(b, 칸)]. 그림자만 봐도 서로 달라야 하고, 크고 우스꽝스러워야 한다
const DC_DANCES = [
  // 두 팔에 자를 들고 나란히 쓸어 넘긴다
  ['와이퍼 춤', 1.9, b => {
    const u = dcSwing(b), a = DC_PI + u * 1.15, d = Math.abs(u);
    return { x: -u * 9, y: 2 + d * 6, r: -u * 0.26, h: [u * 3, 0, u * 0.36], L: [a, a + u * 0.12], R: [a, a + u * 0.12], l: [-14, u > 0 ? -u * 7 : 0], m: [14, u < 0 ? u * 7 : 0], len: 1.05, f: 7, ruler: 1 };
  }],
  // 태엽과 안테나. 딱딱 끊어 움직이고 멈출 때 부르르 떤다
  ['로봇 춤', 2.4, b => {
    const p = DC_ROBOT(b), f = b - Math.floor(b), s = Math.sin(f * 70) * Math.exp(-f * 9) * 0.14;
    p.L[0] += s; p.L[1] += s; p.R[0] -= s; p.R[1] -= s; p.key = b * 1.5; return p;
  }],
  // 큰 붓을 두 손으로 들고 바닥에서 머리 위를 지나 반대쪽 바닥까지. 지나간 자리에 무지개가 남는다
  ['붓질 춤', 2, b => {
    const v = dcSwing(b / 2 + 0.5), was = dcSwing((b - 0.3) / 2 + 0.5), d = Math.abs(v), a = v * 2.15, S = Math.sin(a), C = -Math.cos(a), x = v * 13, y = -58 + d * 20, q = (1 - d) * 9;
    return { x: v * 11, y: d * 14 - 5, r: v * 0.4, h: [0, 0, v * 0.3], H: [[x + S * (16 + q), y + C * (34 + q)], [x + S * (25 + q), y + C * (45 + q)]], l: [-8 - d * 11, 0], m: [8 + d * 11, 0], len: 1.3, brush: [x + S * (21 + q), y + C * (40 + q), a, x, y, was * 2.15], f: 7 };
  }],
  // 팔 넷이 문어 다리처럼 물결친다. 다리도 흐느적거린다
  ['문어 춤', 1.7, b => {
    const u = Math.sin(b * DC_PI), w = Math.sin(b * DC_PI * 2);
    return { x: u * 6, y: 5 + w * 5, r: u * 0.14, h: [u * 7, w * 2, -u * 0.32], wave: [[-1, -2.35, 0.8, 0], [1, 2.35, 0.8, 1.5], [-1, -1.05, 0.8, 2], [1, 1.05, 0.8, 3.5]], ph: b * 3, noodle: b, l: [-13, 0], m: [13, 0], f: 5 };
  }],
  // 어깨가 귀까지 올라가고 목이 쏙 들어간다. 얼굴은 멀뚱
  ['어깨 춤', 2.3, b => {
    const i = dcMod(Math.floor(b), 4), k = Math.sin(dcMod(b, 1) * DC_PI), a = i !== 1 ? k : 0, c = i !== 0 ? k : 0, two = Math.min(a, c);
    return { x: (a - c) * 9, y: 2 + two * 7, r: (c - a) * 0.16, h: [(c - a) * 9, two * 15, (c - a) * 0.22], up: [a * 17, c * 17], L: [-0.75 - a * 0.35, -2.25 + a * 0.45], R: [0.75 + c * 0.35, 2.25 - c * 0.45], l: [-11, 0], m: [11, 0], len: 1.1, f: 4 };
  }],
  // 웅크렸다가 큰 별 모양으로, 다음엔 두 발을 옆으로 차며 뛴다
  ['점프 춤', 2.6, b => {
    const kick = dcMod(Math.floor(b / 2), 2) === 0, q = clamp((dcMod(b / 2, 1) - 0.22) / 0.62, 0, 1), up = 4 * q * (1 - q) * 48, s = Math.sin(q * DC_PI), low = q > 0 && q < 1 ? 0 : 15;
    const o = { y: low - up, L: [-0.9 - s * 1.5, -0.5 - s * 1.9], R: [0.9 + s * 1.5, 0.5 + s * 1.9], len: 1 + s * 0.15, f: low ? 6 : 7 };
    return Object.assign(o, kick ? { r: -s * 0.25, l: [-10 + s * 26, -up - s * 6], m: [10 + s * 22, -up - s * 12] } : { l: [-10 - s * 20, -up + s * 2], m: [10 + s * 20, -up + s * 2] });
  }],
  // 거장처럼 눈을 감고 온몸으로
  ['지휘 춤', 2.2, b => {
    const p = DC_BATON(b), i = dcMod(Math.floor(b), 8), s = i === 4 || i === 5 ? Math.sin(b * 60) * 0.28 : 0;
    p.L[1] += s; p.R[1] -= s; p.baton = 1; return p;
  }],
  // 두 팔이 한쪽으로 물결친다. 칸마다 조금씩 늦어 온 반이 파도가 된다
  ['파도 춤', 1.8, (b, col) => {
    const q = b - (col || 0) * 0.3, s = dcSwing(q / 2), w = Math.sin(q * DC_PI);
    return { x: -s * 13, y: 6 + w * 8, r: -s * 0.34, h: [0, 0, s * 0.36], wave: [[-1, s * 1.9, 0.85, 0], [1, s * 1.45, 0.85, 0.5]], ph: q * 3, seg: 7.4, l: [-14, s > 0 ? -s * 5 : 0], m: [14, s < 0 ? s * 5 : 0], f: 1 };
  }],
  // 의자를 말처럼 타고 줄넘기 줄을 돌린다
  ['의자 춤', 2.3, b => {
    const u = Math.sin(b * DC_PI), h = Math.abs(u) * 11, a = b * DC_PI * 2, k = h * 0.8;
    return { y: 6 - h, r: -u * 0.15, h: [0, 0, u * 0.24], L: [-0.8, 0.5], R: [2.4 + Math.sin(a) * 0.3, 2.9 + Math.cos(a) * 0.4], l: [-19 - (u > 0 ? k : 0), -3 - (u > 0 ? k * 1.6 : 0)], m: [19 + (u < 0 ? k : 0), -3 - (u < 0 ? k * 1.6 : 0)], chair: [u * 0.16, -h], rope: a, f: 7 };
  }],
  // 자기만 한 숟가락으로 퍼서, 입에 털어 넣고, 배를 두드린다
  ['숟가락 춤', 2.2, b => DC_SPOON(b)],
  // 꾸벅꾸벅 접히다가 콧물 방울이 터지면 벌떡
  ['꾸벅 춤', 1.7, b => {
    const n = dcMod(Math.floor(b / 4), 2) ? -1 : 1, p = dcMod(b, 4), nap = p < 2.4, q = p - 2.4, s = nap ? dcEase(p / 2.4) ** 1.6 : -0.12 * Math.sin(q * 9) * Math.exp(-q * 3);
    const hop = nap ? 0 : Math.max(0, Math.sin(Math.min(1, q / 0.55) * DC_PI)) * 24, d = Math.max(0, s), a = n * s * 1.5, arm = nap ? 0.05 - d * 0.1 : -0.5, hand = nap ? 0.05 * n : -0.15;
    return { x: -n * d * 8, y: d * 6 - hop, r: a, h: [n * d * 3, d * 4 - hop * 0.1, a * 0.35], L: [arm, hand], R: [-arm + (nap ? 0.1 : 0), nap ? hand : -hand], len: 1 - d * 0.48, l: [-9, -hop], m: [9, -hop], bubble: nap ? p / 2.4 : 0, wow: nap ? 0 : Math.max(0, 1 - q), f: nap ? 2 : 5 };
  }],
  // 디스코 찌르기 사이사이에 배운 춤을 하나씩
  ['이어 추기', 2.2, (b, col) => { const n = Math.floor(b / 4), p = dcMod(b, 4); return dcMod(n, 2) ? DC_DANCES[dcMod((n - 1) / 2, 11)][2](p, col) : dcDisco(p); }],
];

const dcSeg = (a, ang, n) => [a[0] + Math.sin(ang) * n, a[1] + Math.cos(ang) * n];
// 길이가 n인 두 마디로 a에서 b까지 잇는 가운데 관절. bend는 굽는 쪽
function dcJoint(a, b, n, bend) {
  const x = b[0] - a[0], y = b[1] - a[1], d = Math.hypot(x, y) || 1, h = Math.sqrt(Math.max(0, n * n - d * d / 4)) * bend;
  return [(a[0] + b[0]) / 2 - y / d * h, (a[1] + b[1]) / 2 + x / d * h];
}
function dcTube(g, L, w, c) {
  g.beginPath(); L.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
  g.strokeStyle = CAST_INK; g.lineWidth = w + 3.8; g.stroke(); g.strokeStyle = c; g.lineWidth = w; g.stroke();
}
function dcOval(g, x, y, a, b, c, w, turn) {
  g.beginPath(); g.ellipse(x, y, a, b, turn || 0, 0, 7); g.fillStyle = c; g.fill();
  if (w !== 0) { g.strokeStyle = CAST_INK; g.lineWidth = w || 2; g.stroke(); }
}
const dcStar = (x, y, r) => Array.from({ length: 10 }, (_, i) => { const a = i * 0.628 - 1.571, q = i % 2 ? r * 0.45 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; });
// 자세에서 관절 자리를 셈한다
function dcBones(p) {
  const ux = Math.cos(p.r), uy = Math.sin(p.r), hip = [p.x, DC_HIP + p.y], neck = [hip[0] + uy * DC_TRUNK, hip[1] - ux * DC_TRUNK], n = DC_ARM * p.len;
  const sh = [-1, 1].map((d, i) => { const w = (9 + p.up[i] * 0.12) * d; return [neck[0] + ux * w + uy * p.up[i], neck[1] + uy * w + 4 - ux * p.up[i]]; });
  let arms;
  if (p.wave) arms = p.wave.map(([d, a, w, ph]) => { let q = sh[d > 0 ? 1 : 0]; const L = [q]; for (let i = 1; i < 8; i++) L.push(q = dcSeg(q, a + Math.sin(i * 0.95 - p.ph + ph) * w * i / 5, p.seg || 6.6)); return L; });
  else if (p.H) arms = p.H.map((h, i) => [sh[i], dcJoint(sh[i], h, n, i ? -1 : 1), h]);
  else arms = [p.L, p.R].map((a, i) => { const e = dcSeg(sh[i], a[0], n); return [sh[i], e, dcSeg(e, a[1], n)]; });
  const legs = [p.l, p.m].map((f, i) => {
    const w = i ? 5 : -5, a = [hip[0] + ux * w, hip[1] + uy * w], b = [f[0], f[1] - 4];
    if (p.noodle === undefined) return [a, dcJoint(a, b, DC_LEG, i ? -1 : 1), b];
    return Array.from({ length: 7 }, (_, k) => { const q = k / 6; return [a[0] + (b[0] - a[0]) * q + Math.sin(q * 6.3 - p.noodle * 6 + i * 2) * 7 * Math.sin(q * DC_PI), a[1] + (b[1] - a[1]) * q]; });
  });
  return { ux, uy, hip, neck, sh, arms, legs, ends: arms.map(L => L[L.length - 1]), head: [neck[0] + uy * 17 + p.h[0], neck[1] - ux * 17 + p.h[1]] };
}

// 사람 하나. (0,0)이 두 발 사이. who: { col 옷, sl 소매, pant 바지, cl 옷 무늬, skin, back(g, 자세) 뒷머리, face(g, 표정) 얼굴 }
function dcDoll(g, who, pose) {
  const p = Object.assign({}, DC_STAND, pose), B = dcBones(p), { ux, uy, hip, neck, sh } = B, skin = who.skin || '#ffdfc0', tilt = p.h[2] + p.r * 0.6;
  const at = (u, v) => [neck[0] + (hip[0] - neck[0]) * v + ux * u, neck[1] + (hip[1] - neck[1]) * v + uy * u];   // 몸통 위의 자리: 옆으로 u, 목에서 엉덩이까지 v
  const put = (x, y, a, f) => { g.save(); g.translate(x, y); g.rotate(a); f(); g.restore(); };
  g.lineJoin = g.lineCap = 'round';
  // 몸 뒤에 오는 것
  if (p.chair) put(0, p.chair[1], p.chair[0], () => dcChair(g));
  if (p.key !== undefined) { const k = at(15, 0.72); put(k[0], k[1], p.r, () => { inkLine(g, [[-8, 0], [6, 0]], 1, null, CAST_INK, 5, true); g.scale(1, 0.35 + Math.abs(Math.cos(p.key * 3)) * 0.65); for (const d of [-1, 1]) dcOval(g, 11, d * 7.5, 6.5, 7.5, '#ffc933', 2.4); }); }
  if (who.back) put(B.head[0], B.head[1], tilt, () => who.back(g, p));
  // 다리, 몸통, 팔
  B.legs.forEach((L, i) => { dcTube(g, L, 7.4, who.pant); const e = L[L.length - 1]; dcOval(g, e[0] + (i ? 2 : -2), e[1] + 1.5, 6.6, 4, '#fff'); });
  const neckL = [sh[0][0] + ux * 4 + uy * 4, sh[0][1] - ux * 4 + uy * 4], neckR = [sh[1][0] - ux * 4 + uy * 4, sh[1][1] - ux * 4 - uy * 4], shR = [sh[1][0] + ux * 2, sh[1][1] + uy * 2], shL = [sh[0][0] - ux * 2, sh[0][1] - uy * 2];
  inkLine(g, [neckL, neckR, shR, at(9.5, 0.64), at(9, 1.06), at(-9, 1.06), at(-9.5, 0.64), shL], 7, who.col, CAST_INK, 2.2);
  if (p.fat > 1.05) { const c = at(0, 0.66); dcOval(g, c[0], c[1], 9.5 * p.fat, 8.6 * p.fat, who.col, 2.2); }
  else if (who.cl === 0) { g.strokeStyle = CAST_INK; g.lineWidth = 2; g.beginPath(); for (const v of [0.32, 0.56, 0.8]) { g.moveTo(...at(-9, v)); g.lineTo(...at(9, v)); } g.stroke(); }
  else if (who.cl === 1) inkDots(g, [at(-5, 0.3), at(5, 0.3), at(0, 0.54), at(-6, 0.78), at(6, 0.78)], 1.9, '#fff');
  else if (who.cl === 2) { const c = at(0, 0.55); inkLine(g, dcStar(c[0], c[1], 6.2), 3, '#fff27a', CAST_INK, 1.3); }
  const hand = e => dcOval(g, e[0], e[1], 4.4, 4.4, skin);
  B.arms.forEach((L, i) => {
    const e = B.ends[i]; dcTube(g, L, 6, who.sl); hand(e);
    if (p.ruler) put(e[0], e[1], Math.atan2(e[1] - L[1][1], e[0] - L[1][0]), () => inkLine(g, inkBox(2, -3.8, 32, 7.6), i, '#ffcf6b', CAST_INK, 2));
  });
  // 얼굴과 거기 붙은 것
  put(B.head[0], B.head[1], tilt, () => {
    who.face(g, p.f);
    if (p.key !== undefined) { inkLine(g, [[0, -19], [0, -29]], 1, null, CAST_INK, 2.6, true); dcOval(g, 0, -31, 4, 4, '#e5484d'); }
    if (p.bubble) dcOval(g, 9, 8, 2 + p.bubble * 10, 2 + p.bubble * 10, 'rgba(200,235,255,.85)', 1.8);
    if (p.wow) for (const a of [-0.6, 0, 0.6]) inkLine(g, [[Math.sin(a) * 27, -Math.cos(a) * 27 - 4], [Math.sin(a) * 36, -Math.cos(a) * 36 - 4]], 1, null, '#ff8a3c', 3.4, true);
    if (p.sweat) for (const d of [-1, 1]) { const q = dcMod(p.sweat * 3 + (d > 0 ? 0.5 : 0), 1); g.save(); g.translate(d * (20 + q * 12), -10 - q * 9 + q * q * 16); g.rotate(d * 0.7); inkLine(g, [[0, -6], [4, 1], [2, 5], [-2, 5], [-4, 1]], 2, '#8fd4ff', CAST_INK, 1.6); g.restore(); }
  });
  dcGear(g, p, B, put, hand);
}
// 손에 든 큰 것은 얼굴보다 앞에 온다
function dcGear(g, p, B, put, hand) {
  const [left, right] = B.ends;
  if (p.brush) {
    const [x, y, a, cx0, cy0, was] = p.brush;
    if (Math.abs(a - was) > 0.12) for (const [r, c] of [[78, '#e5484d'], [70, '#ffd23e'], [62, '#7fb2e5']]) { g.strokeStyle = c; g.lineWidth = 6; g.globalAlpha *= 0.85; g.beginPath(); g.arc(cx0, cy0, r, Math.min(a, was) - DC_PI / 2, Math.max(a, was) - DC_PI / 2); g.stroke(); }
    g.globalAlpha = 1;
    put(x, y, a, () => { inkLine(g, inkBox(-2.8, -22, 5.6, 40), 2, '#e0a052', CAST_INK, 2); inkLine(g, inkBox(-7.5, -32, 15, 11), 3, '#cfd6e6', CAST_INK, 2); inkLine(g, [[-7.5, -32], [-10, -44], [-2, -54], [7, -47], [7.5, -32]], 4, '#e5484d', CAST_INK, 2.2); });
    hand(left); hand(right);
  }
  if (p.baton) { put(right[0], right[1], -p.R[1], () => inkLine(g, [[-1.6, -4], [1.6, -4], [0.8, 30], [-0.8, 30]], 1, '#fff', CAST_INK, 2)); hand(right); }
  if (p.spoon) {
    put(p.spoon[0], p.spoon[1], -p.spoon[2], () => { inkLine(g, inkBox(-2.8, -56, 5.6, 50), 1, '#dfe6f2', CAST_INK, 2); dcOval(g, 0, 2, 10, 12.5, '#dfe6f2', 2.2); dcOval(g, 0, 3, 5.6, 7.6, '#fff', 1.2); });
    hand(left); hand(right);
  }
  if (p.rope !== undefined) {
    const x = right[0] * 0.4, y = -120, a = p.rope;
    for (const [c, w] of [[CAST_INK, 5.4], ['#ff7eb0', 2.6]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, 31, 9.5, Math.sin(a) * 0.12, 0, 7); g.moveTo(right[0], right[1]); g.lineTo(x + Math.cos(a) * 31, y + Math.sin(a) * 9.5); g.stroke(); }
  }
}
function dcChair(g) {
  const A = '#c98b52', B = '#e0a864';
  for (const x of [-13, 13]) inkLine(g, inkBox(x - 2, -22, 4, 22), 3 + x, A, CAST_INK, 2);
  for (const x of [-14, 10.4]) inkLine(g, inkBox(x, -42, 3.6, 20), 6 + x, A, CAST_INK, 2);
  inkLine(g, inkBox(-16, -50, 32, 12), 5, B, CAST_INK, 2.2); inkLine(g, inkBox(-17, -25, 34, 6), 8, B, CAST_INK, 2.2);
}

// ── 우리 반 ──
const dcStrands = (g, L) => { g.strokeStyle = 'rgba(44,33,64,.45)'; g.lineWidth = 1.8; g.beginPath(); for (const [a, b, c, d] of L) { g.moveTo(a, b); g.lineTo(c, d); } g.stroke(); };   // 머릿결
const dcEars = (g, skin) => { for (const d of [-1, 1]) dcOval(g, d * 17, 3, 4, 5, skin || '#ffdfc0'); };
const DC_NAPE = [[-17, -1], [-17, -11], [-9, -19], [9, -19], [17, -11], [17, -1], [14, 11], [6, 15], [-6, 15], [-14, 11]];   // 짧은 머리의 뒤통수
// 야구 모자를 뒤에서 본 모습
function dcCapBack(g, cap, band, hair) {
  inkLine(g, [[-18, -5], [-15, -21], [0, -27], [15, -21], [18, -5]], 12, cap, CAST_INK, 2.2);
  g.beginPath(); g.arc(0, -5, 7, DC_PI, 0); g.closePath(); g.fillStyle = hair; g.fill(); g.strokeStyle = CAST_INK; g.lineWidth = 2; g.stroke();
  inkLine(g, [[-18, -4], [18, -4]], 2, null, band, 4, true);
}
// 뒤에서 본 머리. 머리 모양과 모자만으로 누군지 안다
function dcRear(g, c) {
  const H = CAST_HAIR[c.hc];
  if (c.hs === 0 || c.hs === 2) dcEars(g);
  if (c.hs === 0) { inkLine(g, DC_NAPE, 9, H, CAST_INK, 2.2); dcStrands(g, [[-7, 4, -5, 13], [0, 5, 0, 14], [7, 4, 5, 13]]); }
  if (c.hs === 1) { inkLine(g, [[-20, -6], [-14, -19], [14, -19], [20, -6], [23, 34], [-23, 34]], 5, H, CAST_INK, 2.2); dcStrands(g, [[-12, -4, -14, 30], [-4, -6, -5, 31], [4, -6, 5, 31], [12, -4, 14, 30]]); }
  if (c.hs === 2) {
    for (const d of [-1, 1]) inkLine(g, inkRound(d * 24, 4, 7.5, 10, 11), 6 + d, H, CAST_INK, 2);
    inkLine(g, DC_NAPE, 9, H, CAST_INK, 2.2); dcStrands(g, [[0, -18, 0, 13]]); inkDots(g, [[-18, -4], [18, -4]], 3.2, '#ff5f8f');
  }
  if (c.hs === 3) {
    for (let i = 0; i < 11; i++) { const a = i * 0.571; inkLine(g, inkRound(Math.cos(a) * 16, Math.sin(a) * 15 - 1, 9, 9), i, H, CAST_INK, 1.8); }
    inkLine(g, DC_NAPE, 9, H); g.strokeStyle = 'rgba(44,33,64,.45)'; g.lineWidth = 1.8; for (const [x, y] of [[-6, -5], [6, -6], [0, 6]]) { g.beginPath(); g.arc(x, y, 5, 0.4, 3.6); g.stroke(); }
  }
  if (c.ac === 0) for (const d of [-1, 1]) inkLine(g, [[d * 20, -1], [d * 13, 0]], 3, null, '#2f62c9', 2.6, true);   // 안경다리
  if (c.ac === 1) dcCapBack(g, castTint(c, 0.12), castTint(c, 0.5), H);
}
// 앉은 뒷모습. (0,0)은 의자 아래 바닥. floor면 의자 없이 바닥에 앉는다
function dcSeat(g, who, floor) {
  g.save(); g.lineJoin = g.lineCap = 'round';
  if (floor) { g.translate(0, 9); inkLine(g, inkRound(0, -13, 21, 14, 7), 4, who.pant, CAST_INK, 2.2); }
  else for (const x of [-13, 13]) inkLine(g, inkBox(x - 2, -15, 4, 15), 3 + x, '#c98b52', CAST_INK, 2);
  for (const d of [-1, 1]) dcTube(g, [[d * 9, -38], [d * 18, -30], [d * 14, -23]], 6, who.sl);
  inkLine(g, [[-5, -45], [5, -45], [12, -40], [13, -15], [-13, -15], [-12, -40]], 7, who.col, CAST_INK, 2.2);
  if (who.cl === 0) { g.strokeStyle = CAST_INK; g.lineWidth = 2; g.beginPath(); for (const y of [-37, -30, -23]) { g.moveTo(-12, y); g.lineTo(12, y); } g.stroke(); }
  if (who.cl === 1) inkDots(g, [[-6, -37], [5, -37], [0, -30], [-7, -23], [7, -23]], 1.9, '#fff');
  if (who.cl === 2) inkLine(g, dcStar(0, -32, 6.2), 3, '#fff27a', CAST_INK, 1.3);
  if (!floor) { for (const x of [-15, 11.4]) inkLine(g, inkBox(x, -29, 3.6, 16), 6 + x, '#c98b52', CAST_INK, 2); inkLine(g, inkBox(-17, -32, 34, 11), 5, '#e0a864', CAST_INK, 2.2); }
  g.translate(0, -59); who.rear(g); g.restore();
}
const DC_PANTS = ['#46568c', '#6b5a8e', '#4f7068', '#8a5f4a'];
const dcKid = c => ({ col: c.col, sl: castTint(c, 0.12), pant: DC_PANTS[(c.id * 7 >> 2) % 4], cl: c.cl, back: c.hs & 1 ? g => castBack(g, c, 0, 0) : null, face: (g, f) => castFace(g, c, 0, 0, f), rear: g => dcRear(g, c) });
// 주인공: 지각이다!의 옷장에서 고른 옷을 그대로 입는다
function dcMe(fit) {
  const F = RUN_FITS[fit] || RUN_FITS[0], c = { hc: 'me', hs: 0, ac: 2, col: F[2], face: 1 };
  CAST_HAIR.me = F[5];   // 머리 색만 따로 두면 우리 반과 같은 붓으로 그려진다
  return {
    me: true, col: F[2], sl: F[3], pant: '#46568c', cl: 3, face: (g, f) => castFace(g, c, 0, 0, f),
    // 높이 묶은 머리. 몸이 움직이는 반대쪽으로 날린다
    back(g, p) {
      const s = p ? clamp(-p.h[2] * 26 - p.x * 0.8 + (p.y < 0 ? -p.y * 0.3 : 0), -16, 16) : 0, x = -7, y = -16;
      inkLine(g, [[x + 3, y - 4], [x - 10, y - 12 - s * 0.2], [x - 24 - s * 0.6, y - 5 - s * 0.5], [x - 31 - s, y + 13 - s], [x - 20 - s * 0.7, y + 9], [x - 10, y + 5]], 4, F[5], CAST_INK, 2.2);
      dcOval(g, x - 1, y, 4.6, 5.4, F[4]);
    },
    rear(g) {
      dcEars(g); inkLine(g, DC_NAPE, 9, F[5], CAST_INK, 2.2);
      inkLine(g, [[-5, -13], [5, -13], [9, 2], [7, 20], [0, 32], [-7, 20], [-9, 2]], 6, F[5], CAST_INK, 2.2); dcOval(g, 0, -12, 6.4, 4.4, F[4]);
    },
  };
}

// ── 선생님 ──
// top 윗옷, low 아래옷, skirt 치마(2는 긴 치마), hold 왼손에 든 것. 머리는 DC_HAIR의 같은 차례
const DC_TEACH = [
  { top: '#f7efd8', low: '#3b4a7d', skirt: 1, hair: '#4a3428', hold: 'book' },                            // 또박쌤
  { top: '#9fd0ee', low: '#5c6480', hair: '#2c2a3a', hold: 'square' },                                    // 연산쌤
  { top: '#8fb8e8', low: '#6b5a8e', skirt: 1, hair: '#c46a3a', hold: 'palette', apron: '#fff3cf' },       // 물감쌤
  { top: '#ffffff', low: '#5c6480', hair: '#d9d3ea', hold: 'flask', coat: 1 },                            // 펑펑쌤
  { top: '#e5484d', low: '#fff8e6', hair: '#f2a53a', hold: 'abc' },                                       // 헬로쌤
  { top: '#2f6fd0', low: '#2f6fd0', hair: '#3a2a24', hold: 'watch', skin: '#f0c49a' },                    // 호각쌤
  { top: '#d64f86', low: '#d64f86', skirt: 2, hair: '#7a4a9e', hold: 'fan' },                             // 라라쌤
  { top: '#e3cf8f', low: '#8a7a52', hair: '#6b4a33', hold: 'map' },                                       // 지도쌤
  { top: '#9a7650', low: '#6b5238', hair: '#5a4a3a' },                                                    // 신문쌤
  { top: '#ffffff', low: '#7cc79a', hair: '#3a2a24', hold: 'ladle', apron: '#ff9eb8' },                   // 영양쌤
  { top: '#3d3753', low: '#3d3753', hair: '#f2f2f7' },                                                    // 교장쌤
];
// 어른 얼굴. mood: 0 보통, 1 의심(돌아봤을 때), 2 들켰다!, 3 활짝, 4 졸림, 5 졸린데 한쪽 눈만 번쩍. eye는 눈동자가 옮겨 간 만큼
function dcAdult(g, skin, mood, eye) {
  const [ex, ey] = eye || [0, 0], line = (L, w, c) => inkLine(g, L, 1, null, c || CAST_INK, w || 2, true);
  dcEars(g, skin); inkLine(g, [[-16, -8], [-9, -17], [9, -17], [16, -8], [16.5, 5], [11, 16], [4, 20], [-4, 20], [-11, 16], [-16.5, 5]], 9, skin, CAST_INK, 2.2);
  line([[-0.5, 2], [2.4, 6.5], [-1.4, 7]], 1.7);
  [-7, 7].forEach((x, i) => {
    const d = i ? 1 : -1, wide = mood === 1 || mood === 2 || mood === 5 && i;
    if (wide) { dcOval(g, x, 0, 5.4, 6, '#fff', 1.6); inkDots(g, [[x + ex, ey]], 2.7, CAST_INK); }
    else if (mood === 3) line([[x - 4, 1.5], [x, -2.4], [x + 4, 1.5]], 2.3);
    else if (mood > 3) line([[x - 4, 0], [x, 1.8], [x + 4, 0]], 2.3);
    else inkDots(g, [[x, 0]], 2.4, CAST_INK);
    line(mood === 2 ? [[x + d * 5, -11], [x - d * 4, -7]] : wide ? [[x - 4.6, -9.5], [x, -12.5], [x + 4.6, -9.5]] : [[x - 4, -7.5], [x + 4, -7.5]], 2.8);
  });
  if (mood === 2) inkLine(g, inkRound(0, 13, 5, 9, 4), 2, '#c8453a', CAST_INK, 1.8);
  else if (mood === 3) inkLine(g, [[-7, 10], [7, 10], [4, 16], [-4, 16]], 2, '#c8453a', CAST_INK, 1.8);
  else line(mood === 1 ? [[-4, 13.5], [1, 12], [5, 14]] : mood > 3 ? [[-3, 13], [3, 13]] : [[-5, 12], [0, 14.5], [5, 12]], 2.2, '#c8453a');
}
// 선생님마다 머리. behind 얼굴 뒤, front 얼굴 앞, rear 뒷모습
const DC_HAIR = (() => {
  const poly = (g, L, c, s) => inkLine(g, L, s || 3, c, CAST_INK, 2.2), ovals = (g, L, c) => { for (const d of [-1, 1]) for (const [x, y, r] of L) dcOval(g, d * x, y, r, r, c); };
  const cap = low => [[-17.5, -2], [-16, -12], [-8, -20], [8, -20], [16, -12], [17.5, -2], [15, low - 4], [7, low], [-7, low], [-15, low - 4]];
  const bun = (g, H) => { for (const [c, w] of [[CAST_INK, 5.4], ['#e5484d', 2.6]]) inkLine(g, [[-13, -33], [13, -25]], 2, null, c, w, true); dcOval(g, 0, -27, 9.5, 8.5, H); };   // 올림머리에 꽂은 빨간 연필
  const beret = g => { dcOval(g, 3, -19, 21, 9.5, '#e5484d', 2.2, -0.14); inkLine(g, [[4, -28], [6, -34]], 1, null, CAST_INK, 3.4, true); };
  const spiky = (g, H) => poly(g, Array.from({ length: 26 }, (_, i) => { const a = i / 26 * 6.283, r = i % 2 ? 21 : 33 + hash(i) * 5; return [Math.cos(a) * r, -5 + Math.sin(a) * r * 0.95]; }), H, 5);
  const tower = (g, H) => { for (const [y, a, b] of [[-20, 18, 10], [-32, 13, 9], [-42, 8, 7]]) dcOval(g, 0, y, a, b, H, 2.2); dcStrands(g, [[-10, -21, 9, -24], [-7, -33, 7, -35]]); };
  const safari = (g, y) => { poly(g, [[-15, -11], [-12, -25], [0, -29], [12, -25], [15, -11]], '#d9b26a'); inkLine(g, [[-15, -13], [15, -13]], 3, null, '#8a5a34', 4.5, true); dcOval(g, 0, y, 28, 5.6, '#d9b26a', 2.2); };
  const cook = g => { for (const [x, y, r] of [[-12, -26, 9], [12, -26, 9], [0, -31, 11]]) dcOval(g, x, y, r, r * 0.9, '#fff', 2.2); poly(g, inkBox(-16, -23, 32, 10), '#fff'); };
  const shine = g => inkLine(g, [[-9, -13], [-4, -15.5]], 2, null, '#fff', 3, true);
  return [
    { behind: bun,   // 또박쌤: 가르마와 동그란 안경
      front(g, H) { poly(g, [[0, -19], [-9, -19], [-17, -11], [-18, 1], [-12, -7], [0, -14]], H); poly(g, [[0, -19], [9, -19], [17, -11], [18, 1], [12, -7], [0, -14]], H, 4); g.strokeStyle = '#c98a12'; g.lineWidth = 2; g.beginPath(); for (const x of [-7, 7]) { g.moveTo(x + 7.4, 0); g.arc(x, 0, 7.4, 0, 7); } g.stroke(); },
      rear(g, H) { bun(g, H); dcEars(g); poly(g, cap(13), H); dcStrands(g, [[-9, 2, -3, -17], [9, 2, 3, -17]]); } },
    { front(g, H) { poly(g, [[-18, 0], [-18, -12], [-9, -22], [3, -20], [6, -25], [11, -20], [17, -13], [18, 0], [13, -9], [-4, -12], [-12, -5]], H); g.strokeStyle = '#2f62c9'; g.lineWidth = 2.4; g.strokeRect(-14.5, -7, 13, 13.5); g.strokeRect(1.5, -7, 13, 13.5); g.beginPath(); g.moveTo(-1.5, -1); g.lineTo(1.5, -1); g.stroke(); },   // 연산쌤: 네모 안경
      rear(g, H) { dcEars(g); poly(g, [[3, -18], [6, -26], [11, -18]], H); poly(g, cap(12), H); dcStrands(g, [[-6, 2, -5, 11], [0, 3, 0, 11], [6, 2, 5, 11]]); } },
    { behind: (g, H) => ovals(g, [[17, 0, 9], [19, 11, 9], [16, 21, 8]], H),   // 물감쌤: 베레모와 곱슬머리
      front(g) { beret(g); inkDots(g, [[11, 9]], 3, '#7fb2e5'); },
      rear(g, H) { ovals(g, [[16, 2, 9], [17, 13, 9], [7, 21, 9]], H); poly(g, cap(24), H); dcStrands(g, [[-7, 0, -8, 20], [0, 0, 0, 22], [7, 0, 8, 20]]); beret(g); } },
    { behind: spiky,   // 펑펑쌤: 터진 머리와 고글
      front(g, H) { poly(g, [[-17, -7], [-15, -17], [-7, -13], [-1, -21], [6, -13], [14, -17], [17, -7]], H); inkLine(g, [[-18, -14], [18, -14]], 2, null, CAST_INK, 6, true); for (const x of [-8, 8]) dcOval(g, x, -15, 7.4, 6, '#8fd9e8', 2.4); },
      rear(g, H) { spiky(g, H); inkLine(g, [[-20, -6], [0, -3], [20, -6]], 2, null, CAST_INK, 6, true); } },
    { behind(g, H) { for (const d of [-1, 1]) poly(g, [[d * 13, -8], [d * 20, -6], [d * 18, 10], [d * 14, 8]], H); },   // 헬로쌤: 치켜올린 앞머리
      front(g, H) { poly(g, [[-18, -8], [-20, -20], [-12, -31], [4, -35], [19, -29], [21, -17], [14, -10], [2, -13], [-10, -11]], H); dcStrands(g, [[-12, -20, 12, -26], [-9, -14, 14, -19]]); },
      rear(g, H) { dcEars(g); poly(g, [[-16, -10], [-19, -22], [-9, -33], [9, -34], [20, -25], [16, -10]], H, 6); poly(g, [[-17, -6], [-12, -17], [12, -17], [17, -6], [14, 8], [0, 17], [-14, 8]], H); dcStrands(g, [[0, -10, 0, 14], [-9, -8, -3, 10], [9, -8, 3, 10]]); } },
    { front(g) { poly(g, [[-17, -9], [-15, -22], [0, -28], [15, -22], [17, -9]], '#e5484d'); poly(g, [[-20, -9], [20, -9], [17, -4], [-17, -4]], '#b8323a'); inkDots(g, [[-7, 17], [-3, 18], [2, 18.4], [7, 17]], 1, '#8a6a52'); },   // 호각쌤: 빨간 모자
      rear(g, H) { dcEars(g, '#f0c49a'); poly(g, cap(11), H); dcCapBack(g, '#e5484d', '#b8323a', H); } },
    { behind: tower,   // 라라쌤: 세 겹으로 올린 머리
      front(g, H) { poly(g, [[-18, 2], [-18, -10], [-10, -19], [0, -14], [10, -19], [18, -10], [18, 2], [13, -7], [0, -10], [-13, -7]], H); inkDots(g, [[9, 9]], 1.3, CAST_INK); for (const x of [-17, 17]) dcOval(g, x, 10, 3, 4, '#ffd23e'); },
      rear(g, H) { tower(g, H); poly(g, cap(14), H); dcStrands(g, [[-10, 6, -4, -14], [0, 10, 0, -14], [10, 6, 4, -14]]); } },
    { front(g, H) { safari(g, -11); inkLine(g, [[0, 9], [-6, 8], [-13, 12], [-6, 13], [0, 11.5], [6, 13], [13, 12], [6, 8]], 4, H, CAST_INK, 1.8); },   // 지도쌤: 탐험 모자와 콧수염
      rear(g, H) { dcEars(g); poly(g, cap(13), H); safari(g, -9); } },
    { front(g, H) { for (const [a, b, c] of [[-6, -22, -9], [0, -26, 0], [6, -22, 9]]) inkLine(g, [[a * 0.6, -16], [a, b], [c, b - 5]], 2, null, CAST_INK, 2, true); for (const d of [-1, 1]) poly(g, [[d * 16, -10], [d * 21, -4], [d * 19, 6], [d * 15, 2]], H); },   // 신문쌤: 머리카락 세 올
      rear(g, H) { dcEars(g); poly(g, cap(12), H); dcOval(g, 0, -12, 11, 8, '#ffdfc0', 0); } },
    { behind(g, H) { for (const d of [-1, 1]) dcOval(g, d * 16, -4, 6, 9, H); },   // 영양쌤: 조리 모자
      front(g) { cook(g); inkDots(g, [[-11, 8], [11, 8]], 3.4, 'rgba(255,120,130,.55)'); },
      rear(g, H) { dcEars(g); poly(g, cap(14), H); dcStrands(g, [[-12, -8, 8, 12], [-14, 2, -2, 13], [-4, -10, 14, 4], [12, -8, -8, 12], [14, 2, 2, 13]]); cook(g); } },
    { front(g, H) { ovals(g, [[18, -5, 5.4], [19, 3, 5.4]], H); inkLine(g, [[0, 8.5], [-6, 8], [-15, 14], [-6, 14.5], [0, 12], [6, 14.5], [15, 14], [6, 8]], 4, '#fff', CAST_INK, 1.8); shine(g); },   // 교장쌤: 반짝이는 머리와 흰 수염
      rear(g, H) { dcOval(g, 0, -1, 17, 18.5, '#ffdfc0', 2.2); poly(g, [[-18, -2], [-12, 1], [0, 3], [12, 1], [18, -2], [16, 11], [7, 17], [-7, 17], [-16, 11]], H); shine(g); } },
  ];
})();
function dcTeachHead(g, i, rear, mood, eye) {
  const T = DC_TEACH[i], A = DC_HAIR[i]; if (rear) return A.rear(g, T.hair);
  if (A.behind) A.behind(g, T.hair); dcAdult(g, T.skin || '#ffdfc0', mood, eye); A.front(g, T.hair);
}
// 왼손에 든 것. (0,0)이 손
const DC_HOLD = {
  book(g) { inkLine(g, inkBox(-9, -14, 18, 22), 1, '#e5484d', CAST_INK, 2); inkLine(g, [[-4, -8], [5, -8]], 2, null, '#fff', 2.4, true); },
  abc(g) { inkLine(g, inkBox(-10, -13, 20, 20), 1, '#8fd9a8', CAST_INK, 2); g.fillStyle = CAST_INK; g.font = "13px 'Do Hyeon',sans-serif"; g.textAlign = 'center'; g.fillText('Hi', 0, 2); },
  square(g) { inkLine(g, [[-6, -30], [22, 8], [-6, 8]], 1, '#ffe27a', CAST_INK, 2); inkLine(g, [[0, -10], [9, 2], [0, 2]], 2, '#f1e3c2', CAST_INK, 1.6); },
  palette(g) { dcOval(g, 6, -2, 15, 10, '#e0a864', 2, 0.2); for (const [x, y, c] of [[0, -6, '#e5484d'], [7, -8, '#7fb2e5'], [14, -4, '#ffd23e'], [11, 3, '#8fd9a8']]) inkDots(g, [[x, y]], 2.6, c); },
  flask(g) { inkLine(g, [[-4, -20], [4, -20], [4, -10], [11, 6], [-11, 6], [-4, -10]], 1, '#fff', CAST_INK, 2); inkLine(g, [[-6, -4], [6, -4], [10, 5], [-10, 5]], 2, '#8fd9a8'); },
  watch(g) { dcOval(g, 0, 8, 8, 8, '#fff'); inkLine(g, [[0, 8], [0, 3]], 1, null, '#e5484d', 2, true); inkLine(g, [[0, 0], [0, -4]], 1, null, CAST_INK, 3, true); },
  map(g) { g.save(); g.rotate(0.5); inkLine(g, inkBox(-5, -26, 10, 40), 1, '#fff3cf', CAST_INK, 2); inkLine(g, [[-5, -12], [5, -12]], 2, null, '#e5484d', 3, true); g.restore(); },
  ladle(g) { inkLine(g, inkBox(-2, -28, 4, 32), 1, '#cfd6e6', CAST_INK, 1.8); dcOval(g, 0, -31, 9, 7, '#cfd6e6'); },
  fan(g) { inkLine(g, [[0, 3], [-14, -12], [-8, -20], [0, -23], [8, -20], [14, -12]], 1, '#ffe27a', CAST_INK, 2); for (const x of [-7, 0, 7]) inkLine(g, [[0, 2], [x, -18]], 2, null, CAST_INK, 1.4, true); },
};
// 옷의 꾸밈: 앞치마 끈, 멜빵, 배낭 같은 것. 뒷모습에서도 누군지 알게 한다
function dcOutfit(g, i, rear) {
  const T = DC_TEACH[i], line = (L, c, w) => inkLine(g, L, 2, null, c, w, true), shape = (L, c, w, s) => inkLine(g, L, s || 3, c, CAST_INK, w || 1.6), both = f => { f(-1); f(1); };
  if (T.coat) { shape([[-13, -52], [13, -52], [16, -22], [-16, -22]], T.top, 2.2, 6); line([[0, rear ? -46 : -84], [0, -24]], CAST_INK, 2); if (rear) inkDots(g, [[6, -66], [-4, -34]], 3.4, 'rgba(90,70,60,.4)'); }
  if (T.apron && rear) both(d => { line([[d * 4, -86], [0, -58]], T.apron, 3.4); shape([[0, -52], [d * 10, -58], [d * 10, -47]], T.apron, 1.8, 4); line([[0, -52], [d * 5, -38]], T.apron, 3.4); });
  else if (T.apron) { shape([[-7, -78], [7, -78], [10, -58], [13, -28], [-13, -28], [-10, -58]], T.apron, 2, 4); if (i === 2) for (const [x, y, c] of [[-5, -62, '#e5484d'], [5, -50, '#7fb2e5'], [-4, -40, '#8fd9a8']]) inkDots(g, [[x, y]], 3.2, c); }
  if (i === 0) rear ? line([[0, -84], [0, -50]], '#d9c9a0', 1.8) : both(d => shape([[0, -80], [d * 7, -85], [d * 7, -75]], '#e5484d'));
  if (i === 1) rear ? both(d => line([[d * 9, -84], [-d * 8, -49]], '#e5484d', 3.6)) : shape([[-3, -85], [3, -85], [4.4, -62], [0, -56], [-4.4, -62]], '#e5484d', 1.8);
  if (i === 4 && rear) shape(dcStar(0, -67, 10), '#ffe27a', 1.8);
  if (i === 4 && !rear) { line([[0, -84], [0, -50]], '#fff8e6', 5); both(d => shape([[0, -82], [d * 8, -87], [d * 8, -77]], '#2f62c9')); }
  if (i === 5) { both(d => line([[d * 13, -82], [d * 9, -50]], '#fff', 3)); if (rear) { g.fillStyle = '#fff'; g.font = "13px 'Do Hyeon',sans-serif"; g.textAlign = 'center'; g.fillText('체육', 0, -64); } else { line([[-5, -88], [0, -72], [5, -88]], '#ffd23e', 2); dcOval(g, 0, -70, 4, 3.4, '#ffd23e', 1.6); } }
  if (i === 6) rear ? both(d => shape([[0, -52], [d * 13, -60], [d * 13, -44]], '#ffb3d1', 2)) : inkDots(g, [[-8, -85], [-4, -81.5], [0, -80], [4, -81.5], [8, -85]], 2.1, '#fff');
  if (i === 7 && rear) { shape(inkBox(-10, -82, 20, 26), '#7a8a4f', 2.2, 4); shape(inkBox(-14, -90, 28, 7), '#fff3cf', 2, 5); line([[-8, -68], [8, -68]], CAST_INK, 2); }
  if (i === 7 && !rear) { line([[0, -84], [0, -50]], CAST_INK, 1.8); both(d => shape(inkBox(d * 7 - 4, -70, 8, 8), '#d0b96f', 1.6, 4)); }
  if (i === 8 || i === 10) { if (rear) return line([[0, -66], [0, -48]], CAST_INK, 1.8); shape([[-5, -88], [5, -88], [0, -66]], '#fff', 1.6, 2); shape([[-2, -86], [2, -86], [3, -70], [0, -65], [-3, -70]], i === 10 ? '#e5484d' : '#7fb2e5', 1.5); if (i === 10) dcOval(g, 9, -76, 4, 4, '#ff7eb0', 1.6); }
}
// 선생님 전신. (0,0)이 발끝, 키는 125쯤
// o: rear 뒷모습, hand [x, y] 쓰는 손의 자리, su 어깨 올림(0~1), nod 고개, eye, mood, step 걸음, point면 손가락질
function dcTeacher(g, i, o) {
  const T = DC_TEACH[i], skin = T.skin || '#ffdfc0', su = (o.su || 0) * 9, wide = i === 5 ? 17 : 14, st = o.step ? Math.sin(o.step) * 4 : 0;
  const sl = T.coat || T.apron ? T.top : css(mix(hex(T.top), [44, 33, 64], 0.12)), palm = (x, y) => dcOval(g, x, y, 4.8, 4.8, skin); g.lineJoin = g.lineCap = 'round';
  for (const d of [-1, 1]) {
    const lift = Math.max(0, st * d); if (T.skirt !== 2) dcTube(g, [[d * 6, -46], [d * 7, -5 - lift]], T.skirt ? 5.4 : 9, T.skirt ? skin : T.low);
    dcOval(g, d * 8.5, -2.5 - lift, 7.6, 4.2, i === 5 ? '#fff' : '#4a3428');
  }
  if (T.skirt) { const [a, b] = T.skirt > 1 ? [22, -6] : [15, -21]; inkLine(g, [[-10, -52], [10, -52], [a, b], [-a, b]], 5, T.low, CAST_INK, 2.2); }
  // 안 쓰는 손: 돌아보면 허리에 얹는다
  const S = d => [d * wide, -82 - su], rest = [wide + (o.rear ? 7 : 1), -56]; dcTube(g, [S(1), [wide + (o.rear ? 5 : 15), -68], rest], 7.4, sl); palm(...rest);
  inkLine(g, [[-6, -89 - su * 0.6], [6, -89 - su * 0.6], [wide, -85 - su], [wide + 0.5, -76 - su], [11.5, -47], [-11.5, -47], [-wide - 0.5, -76 - su], [-wide, -85 - su]], 7, T.top, CAST_INK, 2.2);
  dcOutfit(g, i, o.rear); if (T.hold) { g.save(); g.translate(rest[0] + 2, rest[1]); DC_HOLD[T.hold](g); g.restore(); palm(...rest); }
  const h = o.hand || [-wide - 1, -56], arm = () => { dcTube(g, [S(-1), o.hand ? dcJoint(S(-1), h, 27, 1) : [-wide - 15, -68], h], 7.4, sl); palm(...h); };
  if (o.rear) arm();
  g.save(); g.translate(0, -104 - su * 0.2); g.rotate(o.nod || 0); if (!o.rear) g.scale(1.1, 1.1); dcTeachHead(g, i, o.rear, o.mood || 0, o.eye); g.restore();
  if (!o.rear) { arm(); if (o.point) dcTube(g, [h, [h[0] - 8, h[1] + 8]], 2.6, skin); }
}
// 복도를 걷는 교장쌤의 옆모습
function dcSide(g) {
  dcOval(g, 0, -1, 17, 18.5, '#ffdfc0', 2.2); inkLine(g, [[-14, -2], [-22, 5], [-14, 7]], 3, '#ffdfc0', CAST_INK, 2.2); dcOval(g, 3, 3, 4, 5.4, '#ffdfc0');
  for (const [x, y] of [[13, -4], [15, 4], [11, 11]]) dcOval(g, x, y, 5.4, 5.4, '#f2f2f7');
  inkLine(g, [[-20, 9], [-6, 8], [-8, 14], [-17, 14]], 4, '#fff', CAST_INK, 1.8); inkDots(g, [[-10, -2]], 2.2, CAST_INK); inkLine(g, [[-14, -9], [-7, -9]], 3, null, '#fff', 3.4, true);
}

// ── 교실 물건 ──
// 책상. (0,0)은 의자 아래 바닥, 책상은 그 너머에 있다
function dcDesk(g, room) {
  for (const x of [-27, 27]) inkLine(g, inkBox(x - 2, -36, 4, 26), 3 + x, '#8f9bb0', CAST_INK, 2);
  inkLine(g, [[-29, -48], [29, -48], [35, -37], [-35, -37]], 5, '#f0c88e', CAST_INK, 2.2); inkLine(g, inkBox(-35, -37, 70, 6), 6, '#d9a66c', CAST_INK, 2.2);
  if (room === 'meal') { inkLine(g, [[-20, -46], [20, -46], [24, -39], [-24, -39]], 4, '#dfe6f2', CAST_INK, 1.8); inkDots(g, [[-17, -42.5]], 2.6, '#e5484d'); inkDots(g, [[17, -42.5]], 2.6, '#7cc79a'); }
  else { inkLine(g, [[-27, -46], [-17, -46], [-17, -39.5], [-29, -39.5]], 4, '#fff', CAST_INK, 1.6); inkLine(g, [[17, -44], [28, -44], [29, -40], [17, -40]], 7, '#ff9eb8', CAST_INK, 1.6); }
}
// 교단 왼쪽 끝에 놓인 그 과목의 물건. 열쇠는 수업 번호
const DC_PROP = {
  0(g) { for (const [y, w, c] of [[-10, 34, '#e5484d'], [-19, 30, '#7fb2e5'], [-28, 32, '#8fd9a8']]) inkLine(g, inkBox(-w / 2, y, w, 9), y + 40, c, CAST_INK, 2); },
  1(g) { inkLine(g, [[-20, 0], [20, 0], [-20, -52]], 3, '#ffe27a', CAST_INK, 2.4); inkLine(g, [[-12, -8], [4, -8], [-12, -28]], 4, '#d9b98a', CAST_INK, 1.8); },
  2(g) { for (const d of [-1, 1]) inkLine(g, [[0, -62], [d * 18, 0]], 2, null, '#a86a3a', 4, true); inkLine(g, inkBox(-19, -56, 38, 34), 4, '#fff', CAST_INK, 2.2); inkDots(g, [[-7, -44]], 6, '#ffd23e'); inkLine(g, [[-17, -26], [-6, -38], [4, -28], [10, -34], [17, -26]], 5, '#8fd9a8', CAST_INK, 1.6); },
  3(g) {
    inkLine(g, inkBox(-22, -18, 44, 18), 4, '#cfd6e6', CAST_INK, 2.2);
    for (const [x, c] of [[-10, '#ff9eb8'], [10, '#8fd9a8']]) { inkLine(g, [[x - 3, -42], [x + 3, -42], [x + 3, -34], [x + 9, -19], [x - 9, -19], [x - 3, -34]], 5 + x, '#fff', CAST_INK, 2); inkLine(g, [[x - 5, -28], [x + 5, -28], [x + 8, -20], [x - 8, -20]], 3, c); }
    dcOval(g, 10, -49, 3.4, 3.4, '#8fd9a8', 1.6); dcOval(g, 14, -57, 2.4, 2.4, '#8fd9a8', 1.4);
  },
  4(g) { for (const [x, y, s, c] of [[-10, -20, 'A', '#e5484d'], [10, -20, 'B', '#7fb2e5'], [0, -40, 'C', '#ffd23e']]) { inkLine(g, inkBox(x - 10, y, 20, 20), x + 20, c, CAST_INK, 2.2); g.fillStyle = CAST_INK; g.font = "15px 'Do Hyeon',sans-serif"; g.textAlign = 'center'; g.fillText(s, x, y + 15.5); } },
  5(g) { inkLine(g, [[-20, -26], [20, -26], [16, 0], [-16, 0]], 4, '#c98b52', CAST_INK, 2.2); for (const [x, y, c] of [[-10, -29, '#e5484d'], [9, -30, '#ff9d2e'], [0, -40, '#7fb2e5']]) dcOval(g, x, y, 9.5, 9.5, c); },
  6(g) { inkLine(g, inkBox(-20, -34, 40, 34), 4, '#6b4226', CAST_INK, 2.2); inkLine(g, inkBox(-23, -24, 46, 8), 5, '#fff', CAST_INK, 1.8); for (let x = -17; x < 20; x += 7) inkLine(g, [[x, -24], [x, -19]], 2, null, CAST_INK, 2.6, true); },
  7(g) { inkLine(g, [[-12, 0], [12, 0], [4, -10], [-4, -10]], 4, '#a86a3a', CAST_INK, 2.2); dcOval(g, 0, -29, 18, 18, '#7fb2e5', 2.4); inkLine(g, [[-12, -36], [-2, -42], [6, -34], [-2, -27], [-10, -28]], 5, '#8fd9a8', CAST_INK, 1.4); inkLine(g, [[3, -22], [12, -25], [9, -15]], 6, '#8fd9a8', CAST_INK, 1.4); },
  9(g) { inkLine(g, inkBox(-19, -30, 38, 30), 4, '#cfd6e6', CAST_INK, 2.4); inkLine(g, inkBox(-23, -36, 46, 7), 5, '#e8ecf4', CAST_INK, 2.2); dcOval(g, 0, -39, 4, 3.4, '#4a4f66', 1.8); for (const x of [-8, 6]) inkLine(g, [[x, -44], [x + 4, -50], [x, -56], [x + 4, -62]], x + 9, null, 'rgba(255,255,255,.8)', 2.6, true); },
};
// 반짝이 공. spin은 0~1로 도는 만큼
function dcBall(g, r, c, spin) {
  dcOval(g, 0, 0, r, r, c, 2.6); g.strokeStyle = 'rgba(44,33,64,.55)'; g.lineWidth = 1.6; g.beginPath();
  for (const q of [-0.5, 0, 0.5]) { const w = Math.sqrt(1 - q * q) * r; g.moveTo(-w, q * r); g.lineTo(w, q * r); }
  for (let i = 0; i < 4; i++) { const a = ((i + spin) / 4 - 0.5) * DC_PI, w = Math.abs(Math.sin(a)) * r + 0.1; g.moveTo(0, -r); g.ellipse(0, 0, w, r, 0, -DC_PI / 2, DC_PI / 2, a < 0); }
  g.stroke();
}

// ── 화면 도구 ──
// 얼굴과 뒷모습은 선이 많다. 크기에 맞춰 한 번만 그려 두고 쓴다. (x, y)는 그림 안의 (0,0) 자리
function dcPic(w, h, x, y, z, draw) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = Math.ceil(w * z); c.height = Math.ceil(h * z);
  g.scale(z, z); g.translate(x, y); g.lineJoin = g.lineCap = 'round'; draw(g);
  return q => q.drawImage(c, -x, -y, c.width / z, c.height / z);
}
function dcKeep(who, z, floor) {
  const kept = {}, pic = (key, ...a) => kept[key] = kept[key] || dcPic(...a);
  return Object.assign({}, who, {
    face: (g, f) => pic('f' + f, 84, 84, 42, 52, z, q => who.face(q, f))(g),
    back: who.me || !who.back ? who.back : g => pic('back', 72, 84, 36, 34, z, who.back)(g),   // 주인공의 묶은 머리는 날리니 그때그때 그린다
    sit: g => pic('sit', 76, 104, 38, 94, z, q => dcSeat(q, who, floor))(g),
  });
}
// 말풍선. (x, y)가 가운데, (tx, ty)가 꼬리 끝
function dcSay(g, s, x, y, size, tx, ty) {
  g.font = `700 ${size}px Gaegu,sans-serif`; const w = g.measureText(s).width + size, h = size * 1.6; x = clamp(x, w / 2 + 6, W - w / 2 - 6);
  const l = x - w / 2, r = x + w / 2, top = y - h / 2, low = y + h / 2, a = clamp(tx, l + 18, r - 18), under = ty > y, e = under ? low : top;
  const tail = (d, k) => { g.beginPath(); g.moveTo(a - k, e + d); g.lineTo(tx, ty); g.lineTo(a + k, e + d); };
  g.lineJoin = 'round'; tail(0, 8); g.strokeStyle = CAST_INK; g.lineWidth = 5; g.stroke();
  inkLine(g, [[l + 10, top], [r - 10, top], [r, top + 10], [r, low - 10], [r - 10, low], [l + 10, low], [l, low - 10], [l, top + 10]], 5, '#fff', CAST_INK, 2.6);
  tail(under ? -3 : 3, 7); g.fillStyle = '#fff'; g.fill(); g.fillStyle = CAST_INK; g.textAlign = 'center'; g.fillText(s, x, y + size * 0.32);
}
// 음표. two면 두 개가 이어진 것
function dcNote(g, x, y, s, c, two) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = 'round';
  for (const [w, col, q] of [[5.6, CAST_INK, 1.6], [2.4, c, 0]]) {
    g.strokeStyle = g.fillStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(3, 0); g.lineTo(3, -17); if (two) { g.lineTo(15, -20); g.lineTo(15, -3); } else g.lineTo(10, -11); g.stroke();
    g.beginPath(); g.ellipse(-0.5, 0.5, 4.6 + q, 3.6 + q, -0.4, 0, 7); if (two) g.ellipse(11.5, -2.5, 4.6 + q, 3.6 + q, -0.4, 0, 7); g.fill();
  }
  g.restore();
}
// 우리 반 자리: [줄(0 뒤, 1 가운데, 2 앞), 칸, 몇 번째로 일어나나]. 나와 가까운 자리부터 일어나고, 첫 자리는 언제나 오졸려다
const DC_SEATS = [[2, 0, 0], [2, 3, 0], [1, 1, 1], [1, 2, 1], [1, 0, 2], [1, 3, 2], [0, 1, 3], [0, 2, 3], [0, 0, 3], [0, 3, 3]];
// 그 수업에 나오는 친구. 오졸려, 신나라, 방방이는 늘 있고 나머지는 수업마다 돌아간다
function dcClass(li) {
  const always = [2, 5, 9], rest = CAST.map(c => c.id).filter(i => !always.includes(i)), n = li * 4 % rest.length;
  return [...always, ...rest.slice(n), ...rest.slice(0, n)].slice(0, DC_SEATS.length).map(i => CAST[i]);
}

Games.dance = function (no) {
  const day = !DC_LESSONS[no], book = dcBook(), fresh = !day && !(book.s[no] & 1);   // fresh: 아직 못 깬 수업에서만 한 줄씩 알려 준다
  const SIGN = 0.9, LATE = 0.12, CLOSE = 0.3;   // 신호는 모든 수업에서 같다. 조금 늦게 떼어도 봐주고, 끝 0.3초 안에 떼면 "아슬!"
  const X2 = 1.2, X3 = 2.6, WALK = 0.6;   // 이어 춘 시간이 이만큼이면 신남 x2, x3. 교장쌤이 창 가운데까지 걷는 시간
  const RED = '#ff6b5e', YEL = '#ffe27a', PINK = '#ff7eb0', CANDY = [YEL, PINK, '#8fd9a8', '#8cc9ff'];
  const any = L => L[Math.floor(Math.random() * L.length)];
  let li = no, L = null;
  // 선생님. st: write 쓰기, sign 진짜 신호, look 돌아봄, fake 가짜, free 마음껏, bust 들킴, swap 다음 선생님
  // src 지금 위험이 오는 곳(0 선생님, 1 창문의 교장쌤), plan 다음에 올 곳, mute 소리 없는 가짜(고개만 까딱)
  let st = 'write', at = 0, len = 0, src = 0, plan = 0, mute = false, tricks = 0, turns = 0, signs = 0, fooled = 0, gaps = [0, 0], fromDoor = false;
  let rear = true, spun = 9, tx = 0, walk = 0, su = 0, gone = 9;   // 몸: 뒷모습인가, 돌아선 지, 자리, 걸음, 어깨, 창문을 떠난 지
  // 나. heat 이어 춘 시간(신남), run 이번에 누르고 있는 시간, brave 가짜가 시작할 때 추고 있었나, named 춤 이름을 보여 줬나, moved 지난번 돌아본 뒤로 춤췄나
  let held = false, up = 0, run = 0, heat = 0, was = 1, brave = false, seen = 0, beat = 0, named = false, moved = false, shorts = 0, long = false, again = false;   // shorts 톡톡 누른 횟수(이어서), long 0.8초 넘게 눌러 봤나, again 들킨 뒤 손가락을 안 뗐나
  let bar = 0, ghost = 0, lives = 3, hits = 0, left = 0, pts = 0, days = 0, dodged = 0, won = 0, result = null, sorry = '', sorryT = 9, excuses = [];
  let t = 0, sleepy = 0, still = false, note = null, mates = [], pops = [], bits = [], pen = null;
  const me = { who: null, x: 0, y: 0, k: 1 }, told = {}; let joins = [];   // joins: 친구들이 일어나는 막대 자리

  // ── 자리 ──
  // U 크기, FY 교단 바닥, KT 선생님 크기, BX0 글이 시작하는 곳, BX1·BY1 칠판 끝, FS 칠판 글 크기, TOP 점수판 아래, PX·PW 창문
  let lw = 0, lh = 0, lz = 0, room = -1, bg = null, U = 1, FY = 300, KT = 1, BX0 = 0, BX1 = 390, BY1 = 250, FS = 26, TOP = 80, PX = 0, PW = 0, seats = [], desk = null, chair = null;
  const floorSit = () => L.room === 'gym' || L.room === 'stage';
  function place() {
    const z = cv.width / W; if (W === lw && H === lh && z === lz && room === li) return;
    if (lw && (lw !== W || lh !== H)) tx = pen.y = 0;   // 화면을 돌리면 선생님도 칠판 처음으로
    lw = W; lh = H; lz = z; room = li; bg = null;
    U = still ? 0.64 : clamp(H / 845, 0.7, 1); FY = Math.round(H * (still ? 0.31 : 0.385)); KT = 1.32 * U; FS = 27 * U;
    TOP = still ? 0 : ((parseFloat(getComputedStyle($('hud')).paddingTop) || 12) + 64) / scale;
    BX0 = Math.max(10, W / 2 - 300); BX1 = L.pane || L.door ? W / 2 + Math.min(W / 2 - 96, 200) : W - 10; BY1 = FY - 74 * U; PX = BX1 + 12; PW = Math.min(120, W - PX - 8);
    // 뒷줄, 가운뎃줄, 앞줄, 나: 화면에서의 높이와 크기
    const f = still ? [0.51, 0.69, 0.88, 0.965] : [0.535, 0.648, 0.757, 0.802], k = still ? [0.66, 0.78, 0.86, 1.12] : [0.8, 0.92, 1.06, 1.38].map(v => v * U);
    const gap = still ? 74 : clamp(W * 0.236, 88, 130), side = Math.min(W / 2 - (still ? 34 : 50), 230);
    seats = DC_SEATS.map(([r, c]) => ({ x: W / 2 + (r === 2 ? (c ? side : -side) : (c - 1.5) * gap), y: H * f[r], k: k[r] }));
    mates.forEach((m, i) => { m.who = dcKeep(dcKid(m.c), z * seats[i].k, floorSit()); });
    Object.assign(me, { x: W / 2, y: H * f[3], k: k[3], who: dcKeep(dcMe(runBook().fit), z * k[3], floorSit()) });
    desk = dcPic(80, 56, 40, 54, z * k[3], g => dcDesk(g, L.room)); chair = dcPic(44, 60, 22, 56, z * k[3], dcChair);
    pen.rows.forEach(r => { r.xs = null; }); if (!tx) { pen.x = BX0 + 30; tx = pen.x + 38 * KT; }
  }

  // ── 수업의 흐름 ──
  const go = (s, n) => { st = s; at = 0; len = n; };
  const danger = () => st === 'look' || st === 'bust', busy = () => st === 'bust' || st === 'swap';
  const ending = () => st === 'sign' || st === 'free' && len - at <= 1;   // 이제 곧 돌아본다
  const lv = () => st === 'free' ? 3 : heat < X2 ? 1 : heat < X3 ? 2 : 3;
  const all = () => day ? Math.max(11, 32 - days * 0.9) : L.sec;   // 하루 종일은 한 수업이 짧고, 넘길수록 종이 빨리 친다
  const pop = (s, x, y, c, size) => pops.push({ s, x, y, c: c || YEL, t: 1, size: size || 26 });
  const overMe = (s, c, size, dx) => pop(s, me.x + (dx || 0) * me.k, me.y - 100 * me.k, c, size);
  // 하루 종일: 이미 깬 수업의 선생님만 섞어 차례로 들인다. 처음 보는 규칙에 억울하게 걸리지 않게
  const done = book.s.map((m, i) => m & 1 ? i : -1).filter(i => i >= 0), pool = done.length ? done : [0, 1, 2]; let queue = [], coming = -1;
  function deal() {
    if (!queue.length) { queue = pool.slice().sort(() => Math.random() - 0.5); if (queue.length > 1 && queue[0] === li) queue.push(queue.shift()); }
    return queue.shift();
  }
  // 가짜의 비율. 하루 종일은 5수업(헛기침)을 배운 뒤부터 섞이고 갈수록 는다. 박자 수업은 늘 규칙적이다
  const fakes = () => !day ? L.fake : L.beat || !pool.includes(4) ? 0 : Math.min(0.65, Math.max(0.15, L.fake) + days * 0.04);
  function setup(i) {
    li = i; L = DC_LESSONS[i]; left = all(); bar = ghost = 0; turns = src = plan = su = tx = 0; gaps = [0, 0]; rear = true; spun = gone = 9; room = -1; named = false;
    joins = [20, 40, 60, 80].map((q, g) => q - Math.max(0, i - 2) * (1 + g / 2));   // 뒤 수업일수록 일찍 합류한다. 온 반이 추는 모습을 오래 보게
    pen = { rows: [], i: Math.floor(rnd(0, 5)), roll: 0, x: 0, y: 0 };   // 칠판 글: 보이는 줄, 다음 글, 밀리는 중, 분필 자리
    if (!mates.length) mates = dcClass(day ? 0 : i).map((c, k) => ({ c, i: k, on: false, join: 0, want: false, goal: false, wait: 0, up: 0, who: null }));
  }
  // 쓰는 시간은 비슷한 길이가 세 번 이어지지 않게 고른다. 외워서 하는 게임이 되지 않게(음악 수업만 규칙적이다)
  function write(min, honest) {
    const wide = day && !L.beat ? Math.min(0.5, days * 0.1) : 0; let w = 0;
    for (let i = 0; i < 30; i++) { w = rnd(Math.max(1.6, L.w[0] - wide), L.w[1] + wide); if (Math.abs(w - gaps[0]) > 0.35 || Math.abs(gaps[0] - gaps[1]) > 0.35) break; }
    gaps = [w, gaps[0]]; const r = Math.random(), q = fakes(); tricks = honest ? 0 : !day && L.fake && !fooled && turns >= 1 ? 1 : r < q * 0.3 ? 2 : r < q ? 1 : 0;   // 가짜가 있는 수업은 한 판에 한 번은 꼭 만난다
    scrawl(Math.max(w, min || 0)); if (L.beat) newRow();
  }
  function scrawl(n) { src = 0; plan = L.pane && Math.random() < 0.5 ? 1 : 0; go('write', n); }
  // 지금 하던 것이 끝나면 다음으로
  function next() {
    if (st === 'write') {
      src = plan; plan = 0; if (held) buzz(18);   // 물음표가 뜨면 손끝에 톡. 진짜든 가짜든 같다
      if (tricks > 0) { tricks--; fooled++; brave = held && run > 0.3; mute = li > 4 && Math.random() < 0.5; go('fake', SIGN); } else { signs++; go('sign', SIGN); }
    } else if (st === 'fake') {
      if (brave && held) { gain(2); pts += 50; overMe('안 속아!', '#a9f0c0', 26); beep(700, 0.12, 'triangle', 0.06, 1.4); }
      if (st === 'fake') scrawl(rnd(0.9, 1.9));
    } else if (st === 'sign' || st === 'free') {
      fromDoor = st === 'free' && !!L.door; seen = 0; go('look', rnd(L.look[0], L.look[1])); beep(210, 0.12, 'square', 0.04, 0.8);
    } else if (st === 'look') {
      turns++; sleepy = 0; if (moved && !held) dodged++; moved = false; leave();
      if (L.free && L.free.includes(turns)) { src = 0; go('free', 4); overMe('마음껏!', PINK, 34); if (!L.door) { shake(8); buzz(20); beep(90, 0.4, 'sawtooth', 0.08, 0.5); } } else write();
    } else if (st === 'bust') { leave(); if (lives <= 0) fail(); else write(1.5, true); }   // 들킨 뒤 1.5초는 돌아보지 않고, 바로 다음 신호는 늘 진짜다
    else if (st === 'swap') write(2);
  }
  // 돌아봤던 이가 제자리로: 교장쌤은 마저 걸어가고, 앞문의 영양쌤은 칠판으로 돌아온다
  function leave() { if (src) gone = 0; if (fromDoor) { fromDoor = false; tx = W - 60; pen.x = tx - 38 * KT; } }
  function gain(n) {
    if (won || st === 'swap') return; const had = bar; bar = Math.min(100, bar + n); pts += n * 10;
    if (li > 1 || day) joins.forEach((q, g) => { if (had < q && bar >= q) mates.filter(m => !m.on && DC_SEATS[m.i][2] === g).forEach((m, k) => { m.join = 0.02 + k * 0.28; }); });   // 하나둘 일어난다
    if (bar >= 100) day ? swap(true) : win();
  }
  // 누름: 얼른 일어나 돌아선다
  function rise() {
    if (held || over()) return; held = true; again = false; run = seen = 0; if (won || busy()) return;
    if (st === 'free') heat = Math.max(heat, X3);
    was = lv(); beat = Math.ceil(beat / 2) * 2; beep(420, 0.06, 'triangle', 0.04, 1.3);
    if (!named) { named = true; overMe(DC_DANCES[li][0] + '!', '#fff', 27); } else if (was > 1) overMe('x' + was, was > 2 ? PINK : '#ffb13c', was > 2 ? 38 : 32, 52);   // 아슬하게 앉았으면 신남이 그대로다
  }
  // 뗌: 떼는 때에 따라 신남이 남거나 꺼진다
  function sit() {
    if (!held) return; held = false; if (run > 0.8) long = true; shorts = run < 0.35 ? shorts + 1 : 0; if (over() || won || busy()) return;   // 멈춤이나 전화로 끊긴 것은 벌하지 않는다
    const rest = len - at, danced = run > 0.5, last = st === 'look' || ending() && rest <= CLOSE;
    for (let i = 0; i < 4; i++) bits.push({ k: 'dust', x: me.x + rnd(-24, 24), y: me.y - 4, vx: rnd(-70, 70), vy: rnd(-40, -10), t: 0.35, c: '#fff' });
    if (last) { if (danced) close(); }
    else if (st === 'fake') { heat = lv() > 2 ? X2 : 0; if (danced) overMe('가짜였네', '#cfe3f0', 24); }
    else if (st !== 'free' || ending()) heat = 0;
    if (danced && (last || ending() && rest < 0.55) && mates[0].on && mates[0].up > 0.5 && Math.random() < 0.4) sleepy = 1;   // 오졸려가 가끔 늦게 앉아 혼자 걸린다. 벌은 없다
  }
  function close() {
    gain(3); pts += 50 * lv(); overMe('아슬!', YEL, 36); buzz(15); beep(1100, 0.1, 'sine', 0.06, 1.4);
    for (let i = 0; i < 6; i++) bits.push({ k: 'star', x: me.x + rnd(-34, 34), y: me.y - rnd(30, 90) * me.k, vx: rnd(-90, 90), vy: rnd(-130, -30), t: 0.7, c: YEL });
  }
  function bust() {
    again = held; held = false;   // 손을 뗐다가 다시 눌러야 춤춘다. 놀라서 못 뗀 손가락이 연달아 들키지 않게
    lives--; hits++; ghost = bar; bar = Math.max(0, bar - 8); heat = run = sorryT = 0; go('bust', 0.9);
    if (!excuses.length) excuses = DC_SORRY.slice().sort(() => Math.random() - 0.5); sorry = excuses.pop();
    shake(7); buzz(45); beep(150, 0.35, 'sawtooth', 0.07, 0.5);
  }
  function win() {
    won = 0.001; const S = [true, !hits, left >= L.keep], b = dcBook(), had = dcDone(b); pts += Math.floor(left) * 20 + lives * 100;
    b.s[no] |= S.reduce((a, g, i) => a | (g ? 1 << i : 0), 0); save.set('dancebook', JSON.stringify(b));   // 춤추는 동안 나가도 남게 바로 저장한다
    result = {
      win: true, stars: S, tags: ['연습 끝', hits ? '들킴 ' + hits + '번' : '안 들킴', S[2] ? Math.floor(left) + '초 남김' : L.keep + '초 남기기'], say: L.kind === 'stage' ? '처음부터 다 알고 있었어.\n칠판에 비쳤거든.' : DC_DANCES[no][0] + '을 배웠다',
      note: had < DC_DAY && dcDone(b) >= DC_DAY ? '연습장에 하루 종일이 열렸다' : S[1] && !S[2] ? '물음표가 빨개질 때 떼면 신남이 안 꺼진다' : '',
      ...(no + 1 < DC_LESSONS.length ? { next: no + 1, go: '다음 수업으로', redo: '이 수업 다시' } : { next: -1, act: () => start('dance', -1), go: '하루 종일 하기', also: ['이 수업 다시', no] }),
    };
    st = 'write'; at = 0; len = 99; src = plan = 0; note = null; mates.forEach(m => { m.on = true; }); buzz(30); beep(520, 0.5, 'triangle', 0.1, 2);
  }
  function fail(bell) {
    const title = bell ? '딩동댕동' : '세 번 들켰다'; if (day) return end(title, { say: '반성문 세 장' });
    const x = { say: bell ? '종이 쳤다. 연습이 모자랐다' : '반성문 세 장', big: '연습 ' + Math.floor(bar) + '%' };
    if (no + 1 < DC_LESSONS.length && mercy('dance', no)) Object.assign(x, { note: '반성문이 쌓였다. 다음 수업으로 가 보자.', pass: no + 1, passGo: '다음 수업으로' });
    end(title, x);
  }
  function swap(full) { if (full) { days++; pop(days + '수업째!', W / 2, H * 0.53, YEL, 42); beep(620, 0.3, 'triangle', 0.08, 1.8); } go('swap', 1); coming = deal(); }
  function bell() {
    left = 0; if (!day || --lives <= 0) return fail(true);
    pop('종이 쳤다', W / 2, H * 0.53, RED, 38); buzz(45); swap();
  }
  // 처음 하는 수업에서는 무엇을 봐야 하는지 그 순간에 한 줄로 알려 준다. 갈래마다 한 번씩이고, 첫 수업만 첫 신호 전부터 한 번 피할 때까지
  function teach() {
    const real = st === 'sign', out = st === 'free' && ending(), once = (k, id) => (told[k] = told[k] || id) === id, tell = s => { note = { s, t: 0.25, hot: named && (real || out) }; };
    if (no === 0) {
      if (!long && !(named && real)) { if (!danger()) tell(shorts >= 2 ? '꾹 누르고 있어!' : '누르고 있으면 춤'); }   // 0.8초 넘게 눌러 볼 때까지 남겨 둔다. 톡톡만 누르면 막대가 안 찬다
      else if (!dodged && (real || st === 'write' && at > (signs ? 0.6 : 3.4))) tell(L.stop + ' 멈추면 손을 떼!');
    }
    else if (real && once(src ? 'pane' : 'sign', signs)) tell((src ? '교장쌤이' : L.stop) + ' 멈추면 손을 떼!');
    else if (out && once('free', turns)) tell((L.door ? '문고리가 돌면' : '연기가 걷히면') + ' 손을 떼!');
    else if (no === 4 && st === 'fake' && once('fake', fooled)) tell('분필이 계속 움직이면 가짜다');
  }

  // ── 분필 ──
  const rowY = i => FY - (172 - i * 33) * U;
  function newRow() {
    pen.rows.push(L.beat ? { s: '', n: 0, xs: null, tune: Array.from({ length: 8 }, () => Math.floor(rnd(0, 7))) } : { s: L.say[pen.i++ % L.say.length], n: 0, xs: null });
    if (pen.rows.length > 3) { pen.rows.shift(); pen.roll = 1; }
  }
  // 글자마다의 자리
  function measure(r) { cx.font = `700 ${FS}px Gaegu,sans-serif`; r.xs = r.tune ? Array.from({ length: 9 }, (_, i) => i * 27 * U) : Array.from({ length: r.s.length + 1 }, (_, i) => cx.measureText(r.s.slice(0, i)).width); }
  function scribble(dt) {
    if (L.kind) return; if (!pen.rows.length) newRow();
    let r = pen.rows[pen.rows.length - 1]; if (!r.xs) measure(r); const size = r.xs.length - 1; r.n += dt * (r.tune ? 1 / L.beat : 3.3);
    if (r.tune) r.n = Math.min(size, r.n); else if (r.n > size + 1.2) { newRow(); r = pen.rows[pen.rows.length - 1]; measure(r); }
    const i = Math.min(r.xs.length - 2, Math.floor(r.n)), f = clamp(r.n - i, 0, 1), fast = 640 * Math.max(1, W / 500) * dt, q = Math.min(1, dt * 16);
    const x = BX0 + 26 * U + r.xs[i] + (r.xs[i + 1] - r.xs[i]) * f, y = rowY(pen.rows.length - 1) - (r.tune ? 10 : 8) * U;
    pen.x += clamp((x - pen.x) * q, -fast, fast); pen.y += (y - pen.y) * (pen.y ? q : 1);
    if (Math.random() < dt * 16) bits.push({ k: 'dust', x: pen.x + rnd(-3, 3), y: pen.y + 4, vx: rnd(-14, 14), vy: rnd(10, 40), t: 0.6, c: '#eef7f0', s: 0.45 });
  }

  function update(dt) {
    t += dt; place(); spun += dt; gone += dt; sorryT += dt;
    for (const p of pops) { p.t -= dt; p.y -= 26 * dt; } pops = pops.filter(p => p.t > 0);
    for (const b of bits) { b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.k === 'star') b.vy += 260 * dt; } bits = bits.filter(b => b.t > 0);
    if (note && (note.t -= dt) <= 0) note = null; pen.roll = Math.max(0, pen.roll - dt * 5); if (st !== 'bust') ghost += (bar - ghost) * Math.min(1, dt * 6);
    const dancing = won || held && !busy();
    teacher(dt); mine(dt, dancing); friends(dt, dancing);
    const hearts = Math.max(0, lives); hud(day ? days + '수업' : Math.floor(pts) + '점', '♥'.repeat(hearts) + '♡'.repeat(3 - hearts) + '  ' + L.sub + (L.who ? ' ' + L.who : ''));
    if (won) {
      won += dt; if (Math.random() < dt * 40) puff(rnd(0, W), FY + rnd(-60, 40), rnd(-60, 60), rnd(-40, 60), any(CANDY), 1.2, 8, CAST_INK);
      if (won > (L.kind === 'stage' ? 4.4 : 2.2)) end(L.kind === 'stage' ? '학예회 성공!' : DC_DANCES[no][0] + ' 연습 끝!', result); return;
    }
    if (!busy()) left -= dt; at += dt;
    if (st === 'look' && held && (seen += dt) > LATE) bust();
    if (st === 'swap' && at >= 0.5 && coming >= 0) { setup(coming); coming = -1; place(); }
    if (at >= len) next();
    const back = !!src || !danger(); if (back !== rear) { rear = back; spun = 0; }
    if (state === 'play' && left <= 0 && !won && !busy()) bell();
    if (fresh && !won) teach();
  }
  function teacher(dt) {
    if (st === 'write' || st === 'fake' || src) scribble(dt * (st === 'fake' ? 1.2 : 1));
    const d = clamp(pen.x + 38 * KT - tx, -300 * dt, 300 * dt), old = tx; if (rear) tx = clamp(tx + d, pen.x + 12 * KT, pen.x + 62 * KT);   // 몸이 손을 따라 걷는다
    walk = Math.abs(tx - old) > 0.4 ? walk + dt * 14 : 0; su += ((ending() && !src ? 1 : 0) - su) * Math.min(1, dt * 22);
  }
  function mine(dt, dancing) {
    if (!dancing) { if (st !== 'bust') up = Math.max(0, up - dt / 0.1); return; }
    run += dt; up = Math.min(1, up + dt / 0.12); const tempo = L.beat ? 1 / L.beat : DC_DANCES[li][1];
    if (won) { beat += dt * tempo * 1.25; return; } if (up < 1) return;
    moved = true; beat += dt * tempo * (L.beat ? 1 : 0.9 + lv() * 0.1); heat += dt; const n = lv(); gain(L.g * (day ? 1.6 : 1) * n * dt);
    if (n > was) { overMe('x' + n, n > 2 ? PINK : '#ffb13c', n > 2 ? 40 : 32, 52); beep(500 + n * 120, 0.12, 'triangle', 0.06, 1.3); } was = n;
    if (n > 1 && Math.random() < dt * (n > 2 ? 5 : 2.5)) bits.push({ k: 'note', x: me.x + rnd(44, 92) * me.k * (Math.random() < 0.5 ? -1 : 1), y: me.y - rnd(40, 100) * me.k, vx: rnd(-16, 16), vy: rnd(-70, -40), t: 1.1, c: any(CANDY), two: Math.random() < 0.4 });
  }
  // 친구들: 나보다 조금씩 늦게 일어나고 앉는다. 선생님이 돌아보면 얼른 앉아서, 들키는 건 늘 나 혼자다
  function friends(dt, dancing) {
    mates.forEach((m, i) => {
      if (m.join > 0 && (m.join -= dt) <= 0) { m.on = true; const s = seats[i]; pop(m.c.name, s.x, Math.max(FY + 64 * U, s.y - 100 * s.k), '#fff', 19); }
      const want = !!(m.on && dancing && (won || st !== 'look')), nap = i === 0 && sleepy === 1 && !want;
      if (want !== m.want) { m.want = want; m.wait = want ? rnd(0.02, 0.2) : nap ? 0.6 : st === 'look' ? 0 : rnd(0.05, 0.25); }
      if (m.goal !== m.want && (m.wait -= dt) <= 0) m.goal = m.want;
      m.up = clamp(m.up + (m.goal ? dt / 0.14 : -dt / 0.09), 0, 1);
    });
    if (sleepy === 1 && st === 'look' && at > 0.1 && mates[0].up > 0.5) { sleepy = 2; pop('오졸려가 걸렸다', seats[0].x + 26, seats[0].y - 108 * seats[0].k, '#fff', 21); }
  }

  // ── 그리기: 움직이지 않는 교실 ──
  const ROOMS = {   // [벽, 벽 아래, 바닥, 바닥 줄]
    class: ['#f3e4c3', '#d9b98a', '#e3ba82', '#d3a56a'], gym: ['#cfe3ea', '#9fc3d0', '#eec27c', '#fff6dc'], meal: ['#fdeed2', '#f2c9a0', '#f3e6cf', '#e2cfae'],
    hall: ['#e9d3b0', '#b98a5a', '#d9ab74', '#c8945a'], stage: ['#7a1f33', '#5e1527', '#c98b52', '#b57740'],
  };
  function paintRoom() {
    const z = cv.width / W, R = ROOMS[L.room || 'class'], mid = W / 2; bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height;
    const g = bg.getContext('2d'), write = (s, x, y, size, font, c, a) => { g.font = font === 'pen' ? `700 ${size}px Gaegu,sans-serif` : `${size}px 'Do Hyeon',sans-serif`; g.fillStyle = c; g.textAlign = a || 'center'; g.fillText(s, x, y); };
    g.scale(z, z); g.lineJoin = g.lineCap = 'round'; g.fillStyle = R[0]; g.fillRect(0, 0, W, FY); g.fillStyle = R[2]; g.fillRect(0, FY, W, H - FY);
    g.strokeStyle = R[3]; g.lineWidth = 2; g.beginPath(); for (let i = -14; i <= 14; i++) { g.moveTo(mid + i * 34, FY); g.lineTo(mid + i * 96, H); } g.stroke();   // 바닥 줄은 칠판 쪽으로 모인다
    if (L.room === 'gym') { g.strokeStyle = '#e5484d'; g.lineWidth = 4; g.beginPath(); g.ellipse(mid, H * 0.72, W * 0.42, H * 0.12, 0, 0, 7); g.stroke(); }
    if (L.kind === 'stage') {
      for (let i = 0; i < W / 26 + 1; i++) { g.fillStyle = i % 2 ? '#a32a43' : '#8f2239'; g.fillRect(i * 26, 0, 26, FY); }   // 막
      g.fillStyle = '#c9a13a'; g.fillRect(0, FY - 7, W, 7); inkLine(g, inkBox(mid - 132 * U, 242 * U, 264 * U, 44 * U), 4, '#fff8e6', CAST_INK, 2.6); write('모눈초 학예회', mid, 273 * U, 26 * U, '', CAST_INK);
    } else {
      const talk = L.kind === 'talk'; g.fillStyle = R[1]; g.fillRect(0, BY1 + 14, W, FY - BY1 - 14);
      g.strokeStyle = 'rgba(44,33,64,.18)'; g.lineWidth = 2; g.beginPath(); for (let x = 8; x < W; x += 34) { g.moveTo(x, BY1 + 14); g.lineTo(x, FY); } g.stroke();
      inkLine(g, inkBox(10, -8, BX1 - 10, BY1 + 8), 3, talk ? '#5f93c4' : '#2f6b55', '#8a5a34', 9);
      if (talk) write('월요일 조회', mid, 104 * U, 24 * U, '', '#fff');
      else {   // 덜 지워진 자국, 분필 받침, 지우개
        g.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 5; i++) { g.save(); g.translate(50 + i * (BX1 - 20) / 5, 110 * U + hash(i) * 90 * U); g.rotate(-0.2); g.fillRect(-40, -9, 80, 18); g.restore(); }
        inkLine(g, inkBox(40, BY1 - 2, BX1 - 70, 8), 5, '#c98b52', CAST_INK, 2); inkLine(g, inkBox(54, BY1 - 9, 26, 9), 6, '#5f7fb0', CAST_INK, 1.8);
      }
      if (L.kind === 'paper') write('조용히 자습', mid, 118 * U, 34 * U, 'pen', '#eaf3ec');
      if (!L.kind && !L.pane && !L.door && !still) ['떠든 사람', CAST[li * 5 % 16].name].forEach((s, i) => write(s, BX1 - 14, TOP + (18 + i * 17) * U, 15 * U, 'pen', 'rgba(255,255,255,.75)', 'right'));
      if (DC_PROP[li]) { g.save(); g.translate(BX0 + 26 * U, FY); g.scale(U, U); DC_PROP[li](g); g.restore(); }
    }
    inkLine(g, inkBox(-6, FY, W + 12, 34 * U), 8, L.kind === 'stage' ? '#6b4226' : '#b9814a', CAST_INK, 2.6);   // 교단. 앞면에 연습 막대가 걸린다
  }

  // ── 그리기: 앞쪽 ──
  const line = (P, w, c) => inkLine(cx, P, 1, null, c || CAST_INK, w || 2, true);
  const put = (x, y, k, f, a) => { cx.save(); cx.translate(x, y); if (a) cx.rotate(a); cx.scale(k, k); f(); cx.restore(); };
  const words = (s, x, y, size, c) => { cx.font = `${size}px 'Do Hyeon',sans-serif`; cx.textAlign = 'center'; cx.fillStyle = c; outline(s, x, y, CAST_INK); };
  const stopped = () => !src && (st === 'sign' || danger());   // 움직이던 것이 멈췄나. 가짜에서는 계속 움직인다
  const gaze = () => st === 'look' ? [Math.sin(at * 3.4) * 2.6, 2] : [0, 2.4];
  const LAMP = () => Math.min(92, W / 4.4), BAR = () => Math.max(TOP + 4, 90 * U);   // 무대 등 사이, 등걸이 높이
  // 위험이 나오는 얼굴의 자리
  const eyes = () => src ? [PX + PW / 2, 150 * U] : L.kind === 'stage' ? [W / 2 + 0.35 * LAMP(), 226 * U] : L.kind ? [W / 2, FY - (L.kind === 'talk' ? 130 : 88) * KT] : [fromDoor ? W - 46 : tx, FY - 104 * KT];
  // 위험: 칠판이 붉어지고 얼굴에서 빛줄기가 뻗는다. 글을 안 읽어도 안다. 무대는 캄캄해진다
  function alarm() {
    const [x, y] = eyes(), q = calm ? 0 : Math.floor(t * 4) % 3, far = W + 300, dark = L.kind === 'stage';   // 빛줄기는 눈이 부시지 않게 천천히 흔들린다
    cx.save(); cx.beginPath(); cx.rect(0, 0, W, FY); cx.clip(); cx.fillStyle = dark ? 'rgba(12,10,34,.86)' : 'rgba(222,66,56,.93)'; cx.fillRect(0, 0, W, FY); cx.fillStyle = 'rgba(255,190,92,.75)';
    for (let i = 0; i < 26 && !dark; i++) {
      const a = i / 26 * 6.283 + hash(i + q) * 0.12, r = (62 + hash(i * 3 + q) * 26) * U, w = 0.05 + hash(i + 9) * 0.04, p = (b, d) => [x + Math.cos(b) * d, y + Math.sin(b) * d];
      cx.beginPath(); cx.moveTo(...p(a, r)); cx.lineTo(...p(a - w, far)); cx.lineTo(...p(a + w, far)); cx.fill();
    }
    cx.restore();
  }
  function board() {
    cx.textAlign = 'left'; const x0 = BX0 + 26 * U, chalk = '#f4faf5';
    pen.rows.forEach((r, i) => {
      if (!r.xs) measure(r); const y = rowY(i) + pen.roll * 33 * U;
      if (!r.tune) { cx.font = `700 ${FS}px Gaegu,sans-serif`; cx.fillStyle = chalk; return cx.fillText(r.s.slice(0, Math.ceil(r.n)), x0, y); }
      // 음악: 오선지에 한 박에 음표 하나. 여덟 개를 다 쓰면 돌아본다
      cx.strokeStyle = 'rgba(244,250,245,.5)'; cx.lineWidth = 1.3; cx.beginPath(); for (let k = 0; k < 5; k++) { cx.moveTo(x0 - 8 * U, y - (k * 5 - 2) * U); cx.lineTo(x0 + 212 * U, y - (k * 5 - 2) * U); } cx.stroke();
      cx.strokeStyle = cx.fillStyle = chalk; cx.lineWidth = 2.2 * U;
      for (let k = 0; k < Math.floor(r.n + 0.3); k++) { const x = x0 + r.xs[k] + 6 * U, h = y - r.tune[k] * 2.6 * U; cx.beginPath(); cx.ellipse(x, h, 4.4 * U, 3.4 * U, -0.4, 0, 7); cx.fill(); cx.beginPath(); cx.moveTo(x + 3.8 * U, h); cx.lineTo(x + 3.8 * U, h - 15 * U); cx.stroke(); }
    });
  }
  function boardTeacher() {
    const out = st === 'free' && L.door; if (out && at > 0.75) return;   // 전화 받으러 나갔다
    const x = out ? tx + (W - 40 - tx) * Math.min(1, at / 0.6) : fromDoor ? W - 46 : tx, frozen = stopped() || st === 'free', k = frozen ? 0 : st === 'fake' && !src ? 1.35 : 1;
    const hx = pen.x - tx + Math.sin(t * 27) * 4.4 * U * k, hy = pen.y - FY + Math.cos(t * 23) * 5 * U * k, cough = st === 'fake' && !src ? Math.sin(Math.min(1, at / 0.5) * DC_PI * 2) * (mute ? 0.3 : 0.16) : 0;
    cx.fillStyle = 'rgba(44,33,64,.22)'; cx.beginPath(); cx.ellipse(x, FY - 1, 24 * KT, 4 * KT, 0, 0, 7); cx.fill();
    cx.save(); cx.translate(x, FY - 2); cx.scale(KT * (spun < 0.1 ? 0.25 + spun * 7.5 : 1), KT);   // 종이 인형을 홱 뒤집듯 돌아선다
    if (rear) dcTeacher(cx, li, { rear: true, hand: out ? [-22, -50] : [hx / KT, hy / KT], su, nod: cough + (k ? Math.sin(t * 5) * 0.03 : 0), step: out ? t * 16 : walk });
    else {
      dcTeacher(cx, li, { mood: st === 'bust' ? 2 : 1, eye: gaze(), point: st === 'bust', hand: st === 'bust' ? [-40, -58] : null });
      if (li === 3 && turns) inkDots(cx, [[-10, -95], [9, -92], [3, -118], [-14, -114], [13, -101]], 2.8, 'rgba(44,33,64,.45)');   // 폭발에 그을린 얼굴
    }
    cx.restore(); if (!rear || out) return;
    // 분필. 움직이는 동안은 둘레에 획이 튄다
    const c = [tx + hx, FY + hy]; line([[c[0] - 5 * U, c[1] - 6 * U], [c[0] - U, c[1] + U]], 4.4 * U, '#fff'); if (!k) return;
    const q = (Math.floor(t * 12) % 2 ? 0.12 : -0.12) - 2.6; cx.strokeStyle = 'rgba(255,255,255,.9)'; cx.lineWidth = 2.2 * U; cx.beginPath();
    for (const r of [13 * U, 20 * U]) { cx.moveTo(c[0] + Math.cos(q) * r, c[1] + Math.sin(q) * r); cx.arc(c[0], c[1], r, q, q + 0.9); } cx.stroke();
  }
  // 신문쌤: 신문을 넘기는 동안은 안전하다. 멈추고, 구멍에 눈이 보이면 위험하다
  function paperTeacher() {
    const x = W / 2, y = FY - 104 * KT, stop = stopped(), low = st === 'bust' ? 1 : 0, e = gaze(), ink = 'rgba(44,33,64,.45)';
    put(x, y + (14 - su * 11) * KT, KT * 1.25, () => dcTeachHead(cx, 8, false, low ? 2 : 0, [0, 2]));
    for (const d of [-1, 1]) put(x, y, KT, () => dcTube(cx, [[d * 22, 60], [d * 58, 44], [d * 54, 16 + low * 46]], 8, '#9a7650'));
    put(x, y + (20 + low * 50) * KT, KT, () => {
      inkLine(cx, [[-56, -34], [0, -38], [56, -34], [56, 38], [0, 34], [-56, 38]], 4, '#f4f1e6', CAST_INK, 2.4); line([[0, -38], [0, 34]], 1.8, ink);
      cx.fillStyle = CAST_INK; cx.font = "15px 'Do Hyeon',sans-serif"; cx.textAlign = 'center'; cx.fillText('모눈일보', -28, -20); inkLine(cx, inkBox(12, -30, 34, 12), 5, '#d8dfe8', ink, 1.5);
      cx.strokeStyle = ink; cx.lineWidth = 2; cx.beginPath(); for (let i = 0; i < 4; i++) { cx.moveTo(-49, 10 + i * 7); cx.lineTo(-8, 9 + i * 7); cx.moveTo(8, 9 + i * 7); cx.lineTo(49, 10 + i * 7); } cx.stroke();
      if (!stop) { const f = dcMod(t * 0.9, 1) * DC_PI, c = Math.cos(f) * 56, h = Math.sin(f) * 12; inkLine(cx, [[0, -38], [c, -34 - h], [c, 38 - h], [0, 34]], 6, '#fffdf4', CAST_INK, 2); }   // 넘어가는 쪽
      const see = st === 'look'; for (const d of [-1, 1]) { dcOval(cx, d * 17, -6, see ? 11.5 : 8.5, see ? 10.5 : 7.5, see ? '#fff' : '#2c2140', 2.6); if (see) inkDots(cx, [[d * 17 + e[0] * 1.5, -6 + e[1]]], 4.6, CAST_INK); dcOval(cx, d * 55, 4, 6, 6, '#ffdfc0'); }
    }, stop ? 0 : Math.sin(t * 2.6) * 0.05);
    inkLine(cx, inkBox(x - 74 * KT, FY - 46 * KT, 148 * KT, 46 * KT), 6, '#c98b52', CAST_INK, 2.6); inkLine(cx, inkBox(x - 82 * KT, FY - 53 * KT, 164 * KT, 11 * KT), 7, '#e0a864', CAST_INK, 2.6);
  }
  // 교장쌤: 졸면서 말하는 동안은 안전하다. 말이 멈추고, 한쪽 눈이 떠지면 위험하다
  function talkTeacher() {
    const x = W / 2, stop = stopped(), lift = su * 7, nod = stop ? 0 : Math.max(0, Math.sin(t * 2.2)) * 0.26;
    put(x, FY + 6 * KT, KT * 1.32, () => {
      inkLine(cx, [[-7, -90 - lift], [7, -90 - lift], [20, -84 - lift], [23, -40], [-23, -40], [-20, -84 - lift]], 7, '#3d3753', CAST_INK, 2.2); dcOutfit(cx, 10, false);
      put(0, -103 - lift * 0.4, 1.12, () => {
        dcTeachHead(cx, 10, false, st === 'bust' ? 2 : st === 'look' ? 5 : 4, gaze()); if (stop) return;
        if (Math.floor(t * 7) % 2) dcOval(cx, 0, 16, 3.6, 2.8, '#c8453a', 1.6); const r = 3 + dcMod(t * 0.8, 1) * 7; dcOval(cx, 8, 9, r, r, 'rgba(210,238,255,.85)', 1.6);   // 움직이는 입, 콧물 방울
      }, nod);
    });
    put(x, FY, KT, () => {
      inkLine(cx, [[-44, -62], [44, -62], [38, 0], [-38, 0]], 6, '#a86a3a', CAST_INK, 2.6); inkLine(cx, inkBox(-50, -70, 100, 10), 7, '#c98b52', CAST_INK, 2.6); inkLine(cx, dcStar(0, -32, 13), 5, '#ffd23e', CAST_INK, 2);
      line([[26, -70], [22, -86]], 3); dcOval(cx, 21, -89, 5, 6, '#4a4f66');
    });
    if (danger()) return; const s = L.say[turns % L.say.length], n = Math.max(2, Math.floor(dcMod(t * 5, s.length + 6)));
    dcSay(cx, stop ? '...' : s.slice(0, n), x - 92 * U, 150 * U, 24 * U, x - 26 * KT, FY - 126 * KT);
  }
  // 무대: 등 넷과 반짝이 공. 공이 돌면 안전하고, 멈추고 등이 다 깜빡이면 곧 꺼진다
  function stage() {
    const x = W / 2, top = BAR(), y = top + 84 * U, dark = danger(), stop = stopped(), gap = LAMP(), blink = calm ? 1 : Math.floor(at * 6); line([[x - gap * 2.1, top], [x + gap * 2.1, top]], 7, '#4a4f66');
    for (let i = 0; i < 4; i++) {
      const lx = x + (i - 1.5) * gap, a = stop ? 0 : Math.sin(t * 1.4 + i * 1.7) * 0.4, on = !dark && (stop ? hash(blink * 7 + i) > 0.45 : !(st === 'fake' && i === fooled % 4 && hash(blink) > 0.4));
      if (on) { cx.globalAlpha = 0.3; cx.fillStyle = CANDY[i]; cx.beginPath(); cx.moveTo(lx - 8, top + 10 * U); cx.lineTo(lx + 8, top + 10 * U); cx.lineTo(lx + a * FY + 54, FY + 60); cx.lineTo(lx + a * FY - 54, FY + 60); cx.fill(); cx.globalAlpha = 1; }
      put(lx, top + 6 * U, U, () => { inkLine(cx, [[-12, -8], [12, -8], [16, 10], [-16, 10]], 4, '#4a4f66', CAST_INK, 2.2); dcOval(cx, 0, 11, 15, 5, on ? CANDY[i] : '#2b2f4a', 2); }, a * 0.5);
    }
    line([[x, top], [x, y - 20 * U]], 2.6); put(x, y, U, () => dcBall(cx, 24, dark ? '#3b3f58' : '#dfe6f2', stop ? 0.4 : dcMod(t * 1.6, 1)));
    if (!dark && !stop) for (let i = 0; i < 6; i++) { const a = i * 1.05 + t * 2, r = (34 + i % 3 * 26) * U; inkLine(cx, dcStar(x + Math.cos(a) * r * 1.7, y + Math.sin(a) * r * 0.7, 5 * U), i, '#fffbe0', null); }
    if (dark) for (const [ex, ey] of [[-1.4, 200], [1.35, 188], [0.35, 226]]) for (const d of [-1, 1]) { const e = gaze(), q = x + ex * gap + d * 9 * U; dcOval(cx, q, ey * U, 7.5 * U, 8 * U, '#fff', 2); inkDots(cx, [[q + e[0] * U, (ey + e[1]) * U]], 3.2 * U, CAST_INK); }   // 어둠 속의 눈
  }
  // 복도 창문의 교장쌤. 신호가 뜰 때는 이미 창 가운데 와 있다. 거기서 멈추면 진짜, 그대로 지나가면 가짜
  function pane() {
    const y0 = 92 * U, h = 122 * U, hot = src === 1 && danger(), walkIn = st === 'write' && plan ? Math.max(0, 1 - (len - at) / WALK) / 2 : 0;
    const way = src ? (st === 'fake' ? 0.5 + at / len / 2 : 0.5) : gone < WALK ? 0.5 + gone / WALK / 2 : walkIn, here = way > 0 && way < 1;
    inkLine(cx, inkBox(PX, y0, PW, h), 3, hot ? '#ff8a4a' : here ? '#fff0b8' : '#a9d3e8', '#8a5a34', 6);
    if (here) {
      cx.save(); cx.beginPath(); cx.rect(PX + 3, y0 + 3, PW - 6, h - 6); cx.clip(); const step = way === 0.5 ? 0 : Math.abs(Math.sin(t * 13)) * 5;
      put(PX + PW + 26 - (PW + 52) * way, y0 + 60 * U - step, 1.35 * U, () => { inkLine(cx, [[-18, 24], [18, 24], [26, 80], [-26, 80]], 5, '#3d3753', CAST_INK, 2.2); hot ? dcTeachHead(cx, 10, false, st === 'bust' ? 2 : 1, gaze()) : dcSide(cx); }); cx.restore();
      if (step) words('뚜벅뚜벅', PX + PW / 2 - 3, y0 + h + 24 * U, 19 * U, '#fff');
    }
    line([[PX + PW / 2, y0], [PX + PW / 2, y0 + h]], 3, '#8a5a34'); line([[PX, y0 + h], [PX + PW, y0 + h]], 7, '#8a5a34');
  }
  // 앞문. 문고리가 돌면 곧 돌아온다
  function doorway() {
    const w = 62 * U, h = 146 * U, x = W - 14 - w, y = FY - h, soon = st === 'free' && ending(), back = fromDoor && danger(), j = soon && !calm ? Math.sin(t * 50) * 1.6 : 0;
    inkLine(cx, inkBox(x - 5, y - 6, w + 10, h + 6), 4, '#8a5a34', CAST_INK, 2.4);
    if (back || st === 'free' && at > 0.3 && at < 0.8) { inkLine(cx, inkBox(x, y, w, h), 5, back ? '#ff8a4a' : '#4a4f66', CAST_INK, 2); return inkLine(cx, [[x, y], [x + 12 * U, y + 6], [x + 12 * U, y + h - 4], [x, y + h]], 6, '#d3a56a', CAST_INK, 2); }
    inkLine(cx, inkBox(x, y, w, h), 5, '#e8c48c', CAST_INK, 2); inkLine(cx, inkBox(x + 12 * U + j, y + 14 * U, w - 24 * U, 40 * U), 7, '#a9d3e8', CAST_INK, 2);
    put(x + 13 * U + j, y + h * 0.58, U, () => { dcOval(cx, 0, 0, 6.5, 6.5, '#ffd23e', 2.2); line([[0, 0], [15, 0]], 5.4); line([[0, 0], [15, 0]], 2.4, '#ffd23e'); }, soon ? Math.min(1, (at - len + 1) * 3) * 0.9 + Math.sin(t * 34) * 0.2 : 0);
    if (soon) for (const d of [-1, 0, 1]) line([[x - 8 * U, y + h * 0.58 + d * 11 * U], [x - 19 * U, y + h * 0.58 + d * 16 * U]], 3.4 * U, RED);
  }
  // 펑! 연기. 마지막 1초에 걷힌다
  function smoke() {
    const fade = clamp(len - at, 0, 1), grow = Math.min(1, at * 6), P = Array.from({ length: 15 }, (_, i) => [(i % 5 + 0.5) / 5 * (BX1 - 10) + 10 + Math.sin(t * 0.9 + i * 2) * 12, (138 + Math.floor(i / 5) * 58 + Math.cos(t * 0.8 + i) * 8) * U, (44 + hash(i) * 20) * U * Math.max(1, W / 620) * grow * (0.35 + fade * 0.65)]);
    cx.globalAlpha = 0.25 + fade * 0.75; cx.fillStyle = CAST_INK; for (const [x, y, r] of P) { cx.beginPath(); cx.arc(x, y, r + 3, 0, 7); cx.fill(); }
    P.forEach(([x, y, r], i) => { cx.fillStyle = ['#e9f7e6', '#d5efd9', '#f7fbf2'][i % 3]; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill(); }); cx.globalAlpha = 1;
    if (at < 1.6) words('펑!', W / 2, 214 * U, 76 * U * Math.min(1, at * 8) * (1 + Math.sin(at * 20) * 0.04), '#ff8a3c'); else if (fade < 1) words('콜록콜록', tx + 4 * U, FY - 150 * KT, 24 * U, RED);
  }
  // 물음표. 진짜와 가짜가 똑같이 뜨고 끝으로 갈수록 붉어진다. 가르는 것은 움직이던 것이 멈췄는지다
  function question() {
    const [x, y] = src ? [BX1 + 8, 84 * U] : L.kind ? [W / 2 + 62 * KT, FY - (L.kind === 'paper' ? 138 : 146) * KT] : [Math.min(W - 30 * U, tx + 40 * KT), FY - 142 * KT], q = at / len;
    const s = Math.min(1, at * 9) * (1 + Math.max(0, 0.3 - at) * 1.2) * (st === 'fake' ? Math.min(1, (len - at) * 8) : 1);
    put(x, y, U * s, () => { dcOval(cx, 0, 0, 23, 23, q < 0.45 ? YEL : q < 0.6 ? '#ffb13c' : '#ff3d2e', 3); cx.font = "38px 'Do Hyeon',sans-serif"; cx.textAlign = 'center'; cx.fillStyle = CAST_INK; cx.fillText('?', 0, 13); }, calm ? 0 : Math.sin(t * 26) * 0.1 * q);
  }
  function metronome() {
    put(W - 44 * U, FY, U, () => { inkLine(cx, [[-16, 0], [16, 0], [8, -44], [-8, -44]], 4, '#a86a3a', CAST_INK, 2.4); put(0, -8, 1, () => { line([[0, 0], [0, -44]], 3.4); dcOval(cx, 0, -30, 5, 5, '#ffd23e'); }, danger() ? 0 : Math.sin(t / L.beat * DC_PI) * 0.5); inkLine(cx, inkBox(-12, -12, 24, 8), 5, '#c98b52', CAST_INK, 2); });
  }

  // ── 그리기: 교실 안 ──
  // 앉은 뒷모습에서 춤추는 앞모습으로. 이것도 종이 인형을 뒤집듯
  function person(who, x, y, k, u, pose) {
    const floor = floorSit(); if (!floor && L.room !== 'hall') put(x, y, k, () => desk(cx));
    cx.fillStyle = 'rgba(44,33,64,.2)'; cx.beginPath(); cx.ellipse(x, y + 2, 24 * k, 6 * k, 0, 0, 7); cx.fill();
    put(x, y, k, () => {
      if (u < 0.5) { cx.scale(1 - u * 1.5, 1 + u * 0.4); return who.sit(cx); }
      if (!floor && !pose.chair) chair(cx); const q = u * 2 - 1; cx.translate(0, 5); cx.scale(0.25 + q * 0.75, 1 + Math.sin(q * DC_PI) * 0.16); dcDoll(cx, who, pose);
    });
  }
  // 정지 장면(퍼즐)에서는 저마다 다른 춤을 춘다: [춤, 박자]
  const MEDLEY = [[7, 2.85], [1, 0.7], [9, 2.8], [3, 1.1], [8, 0.5], [10, 2.2], [0, 1.3], [4, 2.5], [6, 1.8], [2, 0.75]];
  const moves = (b, col, i) => still ? DC_DANCES[MEDLEY[i][0]][2](MEDLEY[i][1], 0) : DC_DANCES[li][2](b, col);
  // 신남이 오르면 색색의 빛이 쏟아진다. 교실은 밝아진다(어두운 것은 위험할 때뿐이다)
  function lights() {
    const n = won ? 3 : held && !busy() && up > 0.5 ? lv() : 0, hot = n > 2, m = hot ? 6 : 3; if (n < 2 || L.kind === 'stage' && !won) return;
    cx.save(); cx.beginPath(); cx.rect(0, FY + 34 * U, W, H); cx.clip(); cx.fillStyle = hot ? 'rgba(255,214,120,.2)' : 'rgba(255,230,160,.12)'; cx.fillRect(0, FY, W, H); cx.globalAlpha = hot ? 0.3 : 0.2;
    for (let i = 0; i < m; i++) { const x = W * (i + 0.5) / m, a = calm ? 0 : Math.sin(beat * 0.8 + i * 2.1) * 0.45 * (H - FY); cx.fillStyle = ['#ff7eb0', '#ffe94a', '#8cc9ff', '#8fd9a8', '#c9b6ea', '#ffb066'][i]; cx.beginPath(); cx.moveTo(x - 7, FY); cx.lineTo(x + 7, FY); cx.lineTo(x + a + 56, H + 4); cx.lineTo(x + a - 56, H + 4); cx.fill(); }
    cx.restore();
  }
  function classroom() {
    lights();
    for (const i of [6, 7, 8, 9, 2, 3, 4, 5, 0, 1]) {   // 먼 줄부터
      const m = mates[i], s = seats[i], [r, c] = DC_SEATS[i], pose = m.up < 0.5 ? null : moves(beat - 0.03 - (2 - r) * 0.05, c, i);
      if (pose && (i === 0 && sleepy === 2)) pose.f = 2; if (pose && m.c.name === '차분해') pose.f = 0;   // 차분해는 춤출 때도 안 놀란다
      person(m.who, s.x, s.y, s.k, m.up, pose);
    }
  }
  function myself() {
    if (up > 0.5 && !danger()) { cx.fillStyle = 'rgba(255,248,214,.5)'; cx.beginPath(); cx.ellipse(me.x, me.y + 2, 62 * me.k, 15 * me.k, 0, 0, 7); cx.fill(); }
    const pose = up < 0.5 ? null : moves(beat, 1.5, 3), late = st === 'fake' || st === 'sign' ? at / len : st === 'free' && ending() ? 1 - len + at : 0;
    if (pose && !still) { if (st === 'bust') pose.f = 5; else if (late) { pose.f = late < 0.4 ? 5 : late < 0.66 ? pose.f : 6; if (late >= 0.4) pose.sweat = late; } }   // 물음표에 흠칫, 버틸수록 땀이 난다
    person(me.who, me.x, me.y, me.k, up, pose);
  }
  // 돌아본 동안: 교실이 어두워지고 눈길이 훑는다
  function gloom() {
    const [ex, ey] = eyes(), bad = st === 'bust', to = bad ? me.x : sleepy === 2 ? seats[0].x : W / 2 + Math.sin(at * 2.4) * Math.min(W, 520) * 0.3, w = bad ? 74 : 96;
    cx.fillStyle = L.kind === 'stage' ? 'rgba(12,10,34,.8)' : 'rgba(26,20,58,.56)'; cx.fillRect(0, FY + 34 * U, W, H); if (L.kind === 'stage' && !bad) return;
    cx.fillStyle = 'rgba(255,240,160,.26)'; cx.beginPath(); cx.moveTo(ex - 8, ey); cx.lineTo(ex + 8, ey); cx.lineTo(to + w, me.y + 6); cx.ellipse(to, me.y + 6, w, 20, 0, 0, DC_PI); cx.closePath(); cx.fill();
  }

  // ── 그리기: 막대와 글 ──
  function gauge() {
    const w = Math.min(W - 78, 520), x = W / 2 - w / 2 - 20, y = FY + 9 * U, h = 16 * U, n = busy() ? 1 : lv(), cy = y + h / 2, tip = x + w * bar / 100;
    rr(x, y, w, h, h / 2); cx.fillStyle = '#fff8e6'; cx.fill(); cx.save(); cx.clip();
    if (ghost > bar + 0.5) { cx.fillStyle = RED; cx.fillRect(x, y, w * ghost / 100, h); }   // 들켜서 깎인 만큼
    cx.fillStyle = won || n > 2 ? PINK : n > 1 ? '#ffb13c' : '#ffd23e'; cx.fillRect(x, y, tip - x, h);
    if (n > 1 && (held || won)) { cx.beginPath(); cx.rect(x, y, tip - x, h); cx.clip(); cx.fillStyle = 'rgba(255,255,255,.4)'; for (let q = x - 22 + t * 60 % 22; q < tip; q += 22) { cx.beginPath(); cx.moveTo(q, y + h); cx.lineTo(q + 9, y); cx.lineTo(q + 16, y); cx.lineTo(q + 7, y + h); cx.fill(); } }
    cx.restore(); rr(x, y, w, h, h / 2); cx.strokeStyle = CAST_INK; cx.lineWidth = 2.6; cx.stroke();
    // 친구가 일어나는 자리에 그 친구 얼굴
    if (li > 1 || day) joins.forEach((q, g) => { const m = mates[g * 2]; put(x + w * q / 100, cy - (m.on && held ? Math.abs(Math.sin(beat * DC_PI)) * 4 : 0), 0.62 * U, () => { if (!m.on) cx.globalAlpha = 0.4; if (m.who.back) m.who.back(cx); m.who.face(cx, m.on ? 7 : 0); }); });
    // 종까지 남은 시간. 바늘이 아래쪽 별을 지나면 시간 별은 없다
    const f = clamp(left / all(), 0, 1), last = left < 8, c = x + w + 27 * U + (last && !calm && !over() ? Math.sin(t * 40) * 1.4 : 0), r = 17 * U, a = (1 - f) * DC_PI * 2;
    dcOval(cx, c, cy, r, r, '#fff', 2.6); cx.fillStyle = last ? RED : day ? (f > 0.5 ? '#8fd9a8' : '#ffd23e') : f >= L.keep / L.sec ? '#8fd9a8' : '#ffd23e'; cx.beginPath(); cx.moveTo(c, cy); cx.arc(c, cy, r - 2.6, a - DC_PI / 2, DC_PI * 1.5); cx.fill();
    line([[c, cy], [c + Math.sin(a) * r * 0.72, cy - Math.cos(a) * r * 0.72]], 2.6 * U);
    if (!day) { const k = L.keep / L.sec, b = (1 - k) * DC_PI * 2; inkLine(cx, dcStar(c + Math.sin(b) * (r + 6 * U), cy - Math.cos(b) * (r + 6 * U), 7 * U), 4, f >= k ? '#ffd23e' : '#a9a3b6', CAST_INK, 1.8); }
  }
  function bubbles() {
    const real = st === 'sign' && at < 0.6, fake = st === 'fake', mid = W / 2;
    if (!src && !L.kind) { if (real) words('뚝!', pen.x - 6 * U, pen.y - 20 * U, 26 * U, '#fff'); if (fake && !mute) dcSay(cx, '에헴', tx + 66 * U, FY - 96 * KT, 23 * U, tx + 20 * KT, FY - 103 * KT); }
    if (src && real) words('뚝!', BX1 - 18 * U, 120 * U, 28 * U, '#fff');
    if (L.kind === 'paper' || L.kind === 'talk') { if (real) words('뚝!', mid - 82 * KT, (L.kind === 'talk' ? 204 : 178) * U, 28 * U, '#fff'); else if (fake && L.kind === 'paper') words('펄럭펄럭', mid - 96 * U, FY - 122 * KT, 19 * U, '#fff'); }
    if (L.kind === 'stage' && (st === 'sign' || fake)) st === 'sign' ? words('지지직!', mid, 234 * U, 34 * U, YEL) : words('지직', mid + (fooled % 4 - 1.5) * LAMP(), BAR() + 50 * U, 21 * U, YEL);
    if (st === 'free' && L.door) { if (at < 1.1) words('따르릉!', W - 78 * U, FY - 160 * U, 27 * U, YEL); else if (!ending()) dcSay(cx, '여보세요?', W - 90 * U, FY - 172 * U, 21 * U, W - 40 * U, FY - 132 * U); else words('덜컹', W - 104 * U, FY - 96 * U, 25 * U, RED); }
    if (st === 'bust') {   // 얼굴을 가리지 않게 넓은 쪽 옆에 둔다
      const [x, y] = eyes(), d = x > mid - 1 ? -1 : 1;
      if (L.kind === 'stage') dcSay(cx, '거기, 뭐 하니?', mid, 140 * U, 27 * U, x, y - 20 * U); else dcSay(cx, '거기, 뭐 하니?', x + d * (src ? 130 : 116) * U, y - (src ? 34 : 38) * U, 27 * U, x + d * (src ? PW / 2 + 2 : 25 * KT), y + 6 * U);
    }
    if (sorryT < 2 && (st === 'bust' || !held)) dcSay(cx, sorry, mid, me.y - 150 * me.k, 25 * U + 2, me.x + 10, me.y - 104 * me.k);   // 변명은 앉은 뒤에도 잠깐 남아 읽을 틈을 준다
  }
  function draw() {
    place(); if (!bg) paintRoom(); const hot = danger(), z = cv.width / W; cx.drawImage(bg, 0, 0, bg.width / z, bg.height / z); cx.lineJoin = cx.lineCap = 'round';
    if (hot && !src) alarm(); else if (!L.kind) board();
    if (L.pane) pane(); if (L.door) doorway(); if (L.beat) metronome();
    L.kind === 'paper' ? paperTeacher() : L.kind === 'talk' ? talkTeacher() : L.kind === 'stage' ? stage() : boardTeacher();
    if (st === 'free' && !L.door) smoke(); if (L.kind !== 'stage' && (st === 'sign' || st === 'fake')) question(); if (won && L.kind === 'stage') finale();
    classroom(); if (st === 'look') { myself(); gloom(); } else { if (hot) gloom(); myself(); }   // 들켰을 때는 나만 환하다
    for (const b of bits) {
      cx.globalAlpha = Math.min(1, b.t * 2.4); if (b.k === 'note') dcNote(cx, b.x, b.y, U * 1.1, b.c, b.two); else if (b.k === 'star') inkLine(cx, dcStar(b.x, b.y, 9 * U), 3, b.c, CAST_INK, 1.8); else inkDots(cx, [[b.x, b.y]], 4 * U * (b.s || 1), b.c);
    }
    cx.globalAlpha = 1; drawPuffs(); if (still) return;
    gauge(); bubbles(); if (st === 'swap') doors();
    for (const p of pops) { cx.globalAlpha = Math.min(1, p.t * 3); words(p.s, clamp(p.x, 60, W - 60), p.y, p.size * Math.max(0.8, U), p.c); } cx.globalAlpha = 1;
    if (note && !hot) { cx.font = "32px 'Do Hyeon',sans-serif"; const size = Math.min(32, 32 * (W - 44) / cx.measureText(note.s).width) * (note.hot ? 1 + Math.abs(Math.sin(at * 10)) * 0.06 : 1); cx.globalAlpha = Math.min(1, note.t * 4); words(note.s, W / 2, FY + 78 * U, size, note.hot ? YEL : '#fff'); cx.globalAlpha = 1; }
    keyHint(hot);
  }
  // 엄지 자리: 어디를 눌러도 되지만 처음엔 눌러 볼 자리를 보여 준다
  function keyHint(hot) {
    const y = H * 0.875; if (no === 0 && fresh && !held && !hot && st !== 'sign' && !won && signs < 3) { const q = dcMod(t * 0.9, 1); cx.strokeStyle = `rgba(44,33,64,${0.7 * (1 - q)})`; cx.lineWidth = 5; cx.beginPath(); cx.arc(W / 2, y, 20 + q * 26, 0, 7); cx.stroke(); dcOval(cx, W / 2, y, 19, 19, YEL, 3); }
    const dark = L.room === 'stage' || hot; cx.textAlign = 'center'; cx.font = "23px 'Do Hyeon',sans-serif";
    if (again) { cx.fillStyle = YEL; cx.fillText('뗐다가 다시 눌러!', W / 2, Math.min(H - 24, H * 0.93)); return; }
    for (const [s, x, on] of [['꾹 누르면 춤', 0.28, held && !hot], ['떼면 얼음', 0.72, !held]]) { cx.fillStyle = on ? dark ? YEL : '#a2341f' : dark ? 'rgba(255,255,255,.4)' : 'rgba(44,33,64,.38)'; cx.fillText(s, W * x, Math.min(H - 24, H * 0.93)); }
  }
  // 하루 종일: 교실 문이 닫혔다 열리면 다음 선생님
  function doors() {
    const w = W / 2 * dcEase(Math.min(1, (at < 0.5 ? at : 1 - at) / 0.32));
    for (const d of [0, 1]) { const x = d ? W - w : w - W / 2; inkLine(cx, inkBox(x, -6, W / 2, FY + 6), 4 + d, '#9a6238', CAST_INK, 3); inkLine(cx, inkBox(x + W / 8, 104 * U, W / 4, 100 * U), 6 + d, '#a9d3e8', CAST_INK, 2.6); dcOval(cx, x + (d ? 18 : W / 2 - 18), FY * 0.62, 7, 7, '#ffd23e', 2.4); }
  }
  // 학예회 끝: 선생님들이 양쪽에서 뛰어 올라와 같이 춘다
  let staff = null;
  function finale() {
    staff = staff || DC_TEACH.map((T, i) => dcKeep({ col: T.top, sl: css(mix(hex(T.top), [44, 33, 64], 0.14)), pant: T.low, skin: T.skin, face: g => dcTeachHead(g, i, false, 3) }, cv.width / W * 1.2 * U));
    staff.forEach((s, i) => {
      const row = i % 2, n = row ? 5 : 6, c = (i - row) / 2, q = dcEase(clamp((won - 0.2 - c * 0.1) / 0.6, 0, 1)), x = W / 2 + (c - (n - 1) / 2) * Math.min(70, W / 6.2) + (1 - q) * (i % 4 < 2 ? -1 : 1) * W * 0.8;
      put(x, FY - (row ? 2 : 40) * U - Math.abs(Math.sin(q * 9)) * 16 * (1 - q), (row ? 1.12 : 1) * U, () => dcDoll(cx, s, moves(beat - row * 0.06, c)));
    });
    if (won > 0.9) dcSay(cx, won < 2.6 ? '처음부터 다 알고 있었어.' : '칠판에 비쳤거든.', W / 2, TOP + 28 * U, 27 * U, W / 2 + (won < 2.6 ? -40 : 40), TOP + 74 * U);
  }

  // 퍼즐 그림용 정지 장면: 온 반이 저마다 다른 춤을 추고, 선생님은 막 돌아보려는 참이다
  function scene() {
    still = true; setup(4); mates.forEach(m => Object.assign(m, { on: true, want: true, goal: true, up: 1 })); held = true; up = 1; run = heat = 3; st = 'sign'; at = 0.5; len = SIGN; su = 1; t = 1.3; note = null; pops = []; place();
    pen.rows = [99, 99, 5].map((n, i) => ({ s: L.say[i], n, xs: null })); pen.rows.forEach(measure); pen.x = BX0 + 26 * U + pen.rows[2].xs[5]; pen.y = rowY(2) - 8 * U; tx = pen.x + 38 * KT;
    bits = [[0.12, 0.42, 0, 1], [0.9, 0.4, 1, 0], [0.5, 0.42, 3, 1], [0.3, 0.6, 2, 0], [0.72, 0.6, 0, 1]].map(([x, y, c, two]) => ({ k: 'note', x: W * x, y: H * y, t: 1, c: CANDY[c], two })); return { draw };
  }

  // 누른 채로 멈추거나 끝나면 손가락 밑에 결과창 단추가 생긴다. 그 손가락을 떼는 것은 단추를 누른 것이 아니다
  function lift() {
    again = false; if (held) sit(); if (state === 'play') return; const no = e => { e.stopPropagation(); e.preventDefault(); };
    addEventListener('click', no, true); setTimeout(() => removeEventListener('click', no, true), 60);
  }

  setup(day ? deal() : no); place(); write(fresh && no === 0 ? 6.4 : 3, !day);   // 수업의 첫 신호도 늘 진짜다
  if (fresh) note = { s: no === 0 ? '누르고 있으면 춤' : L.rule, t: 3.2 };
  return {
    update, draw, still: scene, mid: () => day ? days + '수업' : '연습 ' + Math.floor(bar) + '%', unit: day ? '수업' : '점', best: day ? 'dance-day' : 'dance-' + no, score: () => day ? days : Math.floor(pts),
    down: rise, move() {}, up: lift, key(k, on) { if (k === ' ' || k === 'ArrowUp') on ? rise() : sit(); },
    test: {
      st: () => ({ st, at, len, src, plan, held, up, run, heat, lv: lv(), bar, lives, hits, left, pts, won, li, days, turns, signs, fooled, dodged, tx, rear, ink: pen.rows.length ? pen.rows[pen.rows.length - 1].n : 0, chalk: pen.x, note: note && note.s }),
      lesson: () => L, mates: () => mates, seats: () => seats, me, fill: gain, go: (s, n, w) => { src = w || 0; seen = 0; mute = false; go(s, n); },
      set: o => { if (o.left !== undefined) left = o.left; if (o.lives !== undefined) lives = o.lives; if (o.heat !== undefined) heat = o.heat; if (o.plan !== undefined) plan = o.plan; }, late: () => { sleepy = 1; },
    },
  };
};
const dcDone = b => b.s.filter(m => m & 1).length;

// ── 연습장: 수업 고르기, 하루 종일, 춤 모음 ──
let dcRaf = 0, dcPlay = -1;   // 거울 앞에서 추는 춤
function danceBook() {
  openPage('practice'); const b = dcBook(), done = b.s.map(m => m & 1), ok = opened('dance', done), n = dcDone(b), now = ok.map((v, i) => v && !done[i]).lastIndexOf(true), best = record('dance-day');
  $('practicestars').textContent = '별 ' + b.s.reduce((a, m) => a + (m & 1) + (m >> 1 & 1) + (m >> 2 & 1), 0) + '/' + DC_LESSONS.length * 3;
  $('lessons').innerHTML = DC_LESSONS.map((l, i) => '<button data-lesson="' + i + '"' + (ok[i] ? '' : ' disabled') + (i === now ? ' class="now"' : '') + ' aria-label="' + (i + 1) + '번째 수업 ' + (ok[i] ? l.sub : '잠김') + '"><canvas width="168" height="116"></canvas><b>' + (ok[i] ? l.sub : i + 1) + '</b><i>'
    + [0, 1, 2].map(k => '<u' + (b.s[i] >> k & 1 ? ' class="on"' : '') + '></u>').join('') + '</i></button>').join('');
  // 아직 못 깬 선생님은 뒷모습, 깨면 얼굴
  [...$('lessons').querySelectorAll('canvas')].forEach((c, i) => {
    const g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round'; g.translate(84, 70); g.scale(1.75, 1.75);
    if (!ok[i]) { g.globalAlpha = 0.5; g.fillStyle = '#cfe8dc'; g.textAlign = 'center'; g.font = "44px 'Do Hyeon',sans-serif"; g.fillText('?', 0, 12); }
    else if (i < DC_TEACH.length) dcTeachHead(g, i, !done[i], 0);
    else { g.translate(0, -4); dcBall(g, 22, '#dfe6f2', 0.4); for (const [x, y, r] of [[-27, -16, 6], [27, 14, 7], [24, -18, 4]]) inkLine(g, dcStar(x, y, r), 3, '#ffe27a', CAST_INK, 1.6); }
  });
  $('danceday').disabled = n < DC_DAY; $('danceday').innerHTML = n < DC_DAY ? '하루 종일은 수업 ' + DC_DAY + '개를 깨면 열려요' : '하루 종일' + (best ? '  최고 ' + best + '수업' : '') + '<br><small>세 번 들킬 때까지 몇 수업?</small>';
  $('dancefirst').hidden = n > 0;
  if (!done[dcPlay]) dcPlay = done.lastIndexOf(1); $('movesn').textContent = '춤 모음 ' + n + '/' + DC_DANCES.length;
  $('moves').innerHTML = DC_DANCES.map((d, i) => '<button data-move="' + i + '"' + (done[i] ? '' : ' disabled') + ' aria-pressed="' + (i === dcPlay) + '">' + (done[i] ? d[0] : '?') + '</button>').join('');
  dcMirror(); const at = $('lessons').querySelector('.now'); if (at) at.scrollIntoView({ block: 'nearest' });
}
// 거울 앞에서 친구 둘과 고른 춤을 춘다. 화면을 떠나면 멈춘다
function dcMirror() {
  cancelAnimationFrame(dcRaf); const c = $('mirror'), d = Math.min(devicePixelRatio || 1, 2), g = c.getContext('2d'), t0 = performance.now(), me = dcMe(runBook().fit), stars = dcBook().s.reduce((a, m) => a + (m & 1) + (m >> 1 & 1) + (m >> 2 & 1), 0), tier = stars >= 36 ? 3 : stars >= 24 ? 2 : stars >= 12 ? 1 : 0, cls = dcClass(Math.max(0, dcPlay)), kids = tier === 2 ? cls.slice(1, 9).map(dcKid) : tier === 1 ? cls.slice(1, 3).map(dcKid) : [];   // 별 12개에 친구, 24개에 온 반, 36개에 쌤들이 함께 춘다
  const staff = tier > 2 ? DC_TEACH.map((T, i) => ({ col: T.top, sl: css(mix(hex(T.top), [44, 33, 64], 0.14)), pant: T.low, skin: T.skin, face: g => dcTeachHead(g, i, false, 3) })) : [];
  c.width = 340 * d; c.height = 200 * d;
  const at = (x, y, k, f) => { g.fillStyle = 'rgba(44,33,64,.2)'; g.beginPath(); g.ellipse(x, y, 24 * k, 6 * k, 0, 0, 7); g.fill(); g.save(); g.translate(x, y); g.scale(k, k); f(); g.restore(); };
  const go = now => {
    g.setTransform(d, 0, 0, d, 0, 0); g.lineJoin = g.lineCap = 'round'; g.fillStyle = '#f3e4c3'; g.fillRect(0, 0, 340, 200); g.fillStyle = '#e3ba82'; g.fillRect(0, 140, 340, 60); inkLine(g, inkBox(12, 10, 316, 128), 3, '#cfe8f3', '#c98b52', 6);
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 7; g.beginPath(); for (const x of [40, 62, 250]) { g.moveTo(x, 118); g.lineTo(x + 44, 30); } g.stroke();
    if (dcPlay < 0) return at(170, 186, 1.35, () => dcSeat(g, me));
    const [, tempo, dance] = DC_DANCES[dcPlay], b = Math.max(0, now - t0) / 1000 * tempo;
    if (tier === 1) kids.forEach((w, i) => at(i ? 278 : 62, 176, 1, () => dcDoll(g, w, dance(b - 0.06, i ? 3 : 0))));
    else if (tier === 2) kids.forEach((w, i) => at(i < 4 ? 40 + i % 2 * 60 + (i > 1) * 200 : 70 + i % 2 * 60 + (i > 5) * 140, i < 4 ? 180 : 150, i < 4 ? 0.8 : 0.6, () => dcDoll(g, w, dance(b - 0.06 * i, i % 4))));
    else if (tier > 2) staff.forEach((w, i) => at(i < 6 ? 24 + i * 58 : 52 + (i - 6) * 59, i < 6 ? 148 : 178, i < 6 ? 0.55 : 0.75, () => dcDoll(g, w, dance(b - 0.05 * i, i % 4))));
    at(170, 190, 1.4, () => dcDoll(g, me, dance(b, 1.5)));
    if (c.offsetParent) dcRaf = requestAnimationFrame(go);
  };
  go(t0);
}
$('lessons').onclick = e => { const b = e.target.closest('[data-lesson]'); if (b && !b.disabled) start('dance', +b.dataset.lesson); };
$('moves').onclick = e => {
  const b = e.target.closest('[data-move]'); if (!b || b.disabled) return; dcPlay = +b.dataset.move;
  for (const o of $('moves').children) o.setAttribute('aria-pressed', o === b); dcMirror(); $('mirror').scrollIntoView({ block: 'nearest' });
};
$('danceday').onclick = () => start('dance', -1); $('dancefirst').onclick = () => start('dance', 0);
$('practiceback').onclick = () => menu();
