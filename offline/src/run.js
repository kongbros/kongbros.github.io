// 지각이다!: 횡스크롤 질주. 톡=점프(길게 높이, 공중에서 한 번 더), 아래로 쓱=슬라이드(공중이면 급강하).
// 코인은 어디에나 있고, 많은 코인일수록 위험한 자리에 있다. 땅으로만 가면 안전하지만 점수가 낮다.
// 목숨 대신 지각 시계가 줄어든다. 부딪히면 크게 깎이고, 알람시계를 먹으면 는다.
// 달력의 하루가 한 판이다. 교문까지 가면 성공. 4주차는 떠나는 학원 버스를 쫓는다. day가 없으면 무한 달리기.
const RUN_DAYS = (() => {
  // [처음 나오는 길 조각(맨 앞이 그날의 새것), 하늘 시작, 하늘 끝, 날씨, 새것 안내, 늦은 까닭, 도착 한마디]
  const D = [
    [[0, 1, 2], 0, 0, '', '', '알람을 끄고 딱 5분만 더 잤다', '5분이 50분이었다'],
    [[6], 0, 1, '', '아래로 쓱! 슬라이드', '양말 한 짝이 없다', '짝짝이로 신었더니 다들 따라 했다'],
    [[4], 0, 0, 'rain', '지붕 위로 올라가 봐', '우산을 찾다가 다 젖었다', '우산은 가방 안에 있었다'],
    [[5], 1, 2, '', '구덩이 조심!', '어제 시간표로 가방을 쌌다', '오늘은 체육이 없다'],
    [[3, 7, 8], 3, 0, 'petal', '비둘기 조심!', '비둘기한테 길을 양보했다', '비둘기가 먼저 와 있었다'],

    [[9], 0, 1, '', '지붕에서 지붕으로', '일요일인 줄 알았다', '잠옷 바지로 1교시를 들었다'],
    [[20, 10], 2, 3, 'rain', '우산을 먹어 봐!', '지름길로 갔더니 시장이 나왔다', '어묵 냄새를 이겨 냈다'],
    [[14], 0, 0, 'petal', '톡 톡 톡!', '금방가가 달리기를 하자고 했다', '금방가보다 먼저 왔다'],
    [[21, 11], 1, 2, '', '강아지다! 톡', '강아지가 따라왔다', '강아지도 등교했다'],
    [[22, 12, 13], 2, 2, 'snow', '꾹 눌러 높이!', '눈사람이랑 인사하다가', '눈사람은 대답이 없었다'],

    [[23, 15], 3, 0, 'snow', '쓱 긋고 떼지 마!', '이불이 안 놔줬다', '이불과는 저녁에 다시 만나기로 했다'],
    [[24, 16], 1, 1, '', '매트리스를 밟아 봐!', '엘리베이터가 층마다 섰다', '계단이 더 빨랐다'],
    [[25, 17], 2, 3, 'rain', '수박이다! 톡', '수박이 굴러 내려온다', '수박은 2등으로 도착했다'],
    [[26, 13, 9], 1, 2, 'snow', '풍선을 밟고 건너!', '교장 선생님도 지각이다', '교장 선생님과 비밀이 생겼다'],
    [[27, 28, 29], 2, 0, 'petal', '오늘은 다 나온다!', '오늘만은 절대 안 늦는다', '1등으로 왔다!\n그런데 아무도 없다.\n오늘부터 방학이다!'],

    [[30], 1, 2, '', '낮은 공만 톡!', '방학이다. 그런데 학원은 방학이 없다', '기사님이 문을 열어 주셨다'],
    [[31], 0, 1, '', '그림자를 넘어!', '떡볶이를 한 입만 더 먹다가', '입가에 떡볶이가 묻어 있었다'],
    [[32], 1, 1, '', '공 다음 강아지!', '실내화를 신고 나왔다', '운동화는 집에서 자고 있다'],
    [[33], 1, 2, '', '매트리스 다음 풍선!', '버스가 5분 일찍 왔다', '기사님이 물었다. 너 육상부니?'],
    [[34, 35], 2, 2, '', '다 나온다! 힘내!', '마지막 버스다', '버스에서 잠들어 종점까지 갔다'],
  ];
  return D.map((d, i) => {
    const week = Math.floor(i / 5) + 1, v = week < 4 ? 270 + i * 13 : 430 + (i - 15) * 5;   // 4주차는 더 빨라지지 않는다. 예고가 이미 짧다
    return { star: d[0], pool: [...new Set(D.slice(0, i + 1).flatMap(x => x[0]))], sky: [d[1], d[2]], air: d[3], tip: d[4], why: d[5], bye: d[6],
      v, len: Math.round(v * 1.07 * 50 / 230) * 10, name: '월화수목금'[i % 5] + '요일', week, town: week - 1, bus: week === 4, race: i === 7, boss: i === 13, empty: i === 14 };
  });
})();
// 별을 모으면 열리는 옷. [별, 이름, 옷, 소매, 가방, 머리]
const RUN_FITS = [[0, '노랑', '#ffd23e', '#e9b321', '#d64f86', '#3a2430'], [5, '민트', '#7fe0c3', '#54bd9e', '#ff8a5c', '#3a2430'], [12, '라벤더', '#c5a8ff', '#a283e6', '#ffd23e', '#5b3a2a'], [20, '체리', '#ff6b7d', '#d94a5e', '#ffffff', '#2a2a44'], [30, '하늘', '#8cc9ff', '#5fa3e0', '#ff9ed0', '#8a5a2c'], [40, '블랙', '#3b3f58', '#272a40', '#ffb800', '#c9a3ff'], [50, '잠옷', '#fff3cf', '#ffc9dc', '#8fd9a8', '#5b3a2a'], [60, '은하수', '#5a5fd6', '#363a9c', '#ffe27a', '#e9e2ff']];
const RUN_LOONS = ['#ff5f6d', '#ffc93c', '#4fb3ff'];   // 풍선 다리의 풍선 색
// 무한 달리기의 띠. 한 번 뛰는 동안 이루는 목표가 셋씩이고, 셋을 채우면 다음 띠가 된다. 목표는 [무엇, 얼마, 글]
const RUN_BELTS = [
  ['흰 띠', '#ffffff', [['m', 300, '300m 달리기'], ['coin', 50, '코인 50개'], ['pit', 1, '구덩이 1개 넘기']]],
  ['노란 띠', '#ffd23e', [['near', 2, '아슬 2번'], ['banner', 2, '현수막 2개 지나기'], ['gem', 3, '큰 코인 3개']]],
  ['초록 띠', '#3fbf7f', [['m', 600, '600m 달리기'], ['clean', 250, '안 부딪히고 250m'], ['power', 3, '강화 3개']]],
  ['파란 띠', '#3f7fe0', [['fever', 2, '피버 2번'], ['level', 5, '코인 배수 x5'], ['roof', 4, '지붕 위로 4번 오르기']]],
  ['보라 띠', '#9a5fe0', [['m', 1000, '1000m 달리기'], ['near', 4, '아슬 4번'], ['gem', 8, '큰 코인 8개']]],
  ['빨간 띠', '#e5383b', [['clean', 600, '안 부딪히고 600m'], ['fever', 3, '피버 3번'], ['coin', 700, '코인 700개']]],
  ['품띠', '#e5383b', [['m', 1500, '1500m 달리기'], ['clean', 800, '안 부딪히고 800m'], ['near', 7, '아슬 7번']], '#23212e'],
  ['검은 띠', '#23212e', []],
];
// 저장 runbelt: { n: 띠 번호, d: 이룬 목표 비트 }. on은 무한 달리기를 해 본 적이 있는지(없으면 머리띠를 안 맨다)
function runBelt() {
  let b = null; try { b = JSON.parse(save.get('runbelt')); } catch (e) {}
  const has = !!b && typeof b === 'object', int = v => Math.floor(+v) || 0;
  return { n: has ? clamp(int(b.n), 0, RUN_BELTS.length - 1) : 0, d: has ? int(b.d) & 7 : 0, on: has || record('run4') > 0 || record('run3') > 0 };
}

Games.run = function (day) {
  const D = RUN_DAYS[day] || null, book = runBook(), FIT = RUN_FITS[book.fit] || RUN_FITS[0], wk = D ? D.week - 1 : 0;
  const PX = 84, G = 2400, FULL = [30, 28, 26, 26][wk], OUCH = D ? [3.5, 4.5, 5.5, 6][wk] : 6.5;   // 부딪히면 깎이는 시간
  // 낮 → 노을 → 밤 → 새벽. [하늘 위, 하늘 아래, 먼 건물, 가까운 건물, 창문, 인도, 차도]
  const TIMES = [
    ['#7cc4de', '#e6f2df', '#a9ccd2', '#6f9aa8', '#d9ecec', '#c9c5b8', '#5c6480'],
    ['#ee7f58', '#fbd59b', '#d98d6c', '#8f5a63', '#ffd98a', '#c2a493', '#4b4664'],
    ['#151b3f', '#3f4079', '#2b2f60', '#20244c', '#ffdf7d', '#6b6d8c', '#282b49'],
    ['#5f73b3', '#f4c3bd', '#8f90bd', '#5b628f', '#ffeec2', '#a9a3b6', '#474c6e'],
  ].map(r => r.map(hex));
  const PLACES = ['문구점 앞', '시장 입구', '분식집 앞', '언덕길 시작', '언덕 꼭대기', '학원 골목', '학원 정문', '교실 뒷문'];   // 무한 달리기에서 250m마다. 동네가 바뀌는 자리와 맞춘다
  // 실패 글은 가장 많이 부딪힌 것을 따른다
  const ENDS = { cone: '고깔이랑 너무 친해졌다', puddle: '양말이 다 젖었다', board: '세일 간판이랑 박치기했다', scooter: '킥보드가 길을 안 비켰다', bird: '비둘기한테 졌다', banner: '머리 조심이라고 쓰여 있었는데', pit: '땅속 구경을 하고 왔다',
    dog: '강아지랑 놀다가 늦었다', melon: '수박이 더 빨랐다', tower: '택배는 잘못이 없다', wash: '남의 빨래를 뒤집어썼다', ball: '친구가 흘린 것에 맞았다' }, SAME = { cones: 'cone', bag: 'ball' };

  const POWER = { magnet: ['자석', 8], giant: ['버블티 거인', 6], dash: ['번개 질주', 4], twice: ['코인 두 배', 9], brolly: ['우산', 8] };
  let y = 0, vy = 0, on = true, jumps = 0, held = false, slide = false, spring = false, zoom = 1, dist = 0, speed = 270, t = 0, squash = 0;
  let things = [], gap = 0.7, id = 0, left = FULL, safe = 0, mark = 0, note = null, pts = 0, coins = 0, streak = 0, fever = 0, juice = 0;
  let sinceClock = 0, sincePower = 4, lastChunk = -1, hits = 0, solo = null, taught = false;
  const buff = {}; let idle = 0, taughtGlide = false;
  let slideT = 0, low = 0, dust = 0, wait = 0, touch = null, jumpAge = 9;   // low: 0 선 자세 ~ 1 미끄러지는 자세
  const meters = () => dist / 23, hard = () => Math.min(1, meters() / 2200);
  const fast = () => buff.dash || fever, tough = () => fever || buff.dash || buff.giant, ducking = () => slide || slideT > 0, sliding = () => ducking() && on;
  const gliding = () => buff.brolly && held && !on && vy <= 0 && !ducking();
  const tall = () => (sliding() ? 25 : 52) * (buff.giant ? 1.5 : 1);
  const goal = D ? D.len : 0, done = () => D ? Math.min(1, meters() / goal) : 0;
  let result = null, fin = 0, dying = 0, freeze = 0, ghost = FULL, ghostT = 0, seenCoins = 0, gotCoins = 0, near = 0, slideAge = 9, blame = {}, pops = [], beats = 0;
  let card = null, over3 = null, shapes = 0, lastRoof = -1, lastHit = 0, town = D ? D.town : -1;   // town -1: 달린 거리로 정한다
  const did = { gem: 0, pit: 0, banner: 0, power: 0, fever: 0, roof: 0, level: 1, clean: 0 };         // 띠 목표의 셈
  const belt = runBelt(); let aim = D ? [] : RUN_BELTS[belt.n][2], band = belt.on ? belt.n : -1;
  if (D) speed = D.v;
  const lerpAll = () => {
    if (D) return TIMES[D.sky[0]].map((c, k) => mix(c, TIMES[D.sky[1]][k], done())); const p = meters() / 500, i = Math.floor(p) % 4, f = Math.max(0, (p % 1 - 0.75) * 4); return TIMES[i].map((c, k) => mix(c, TIMES[(i + 1) % 4][k], f)); };
  // 버스를 쫓는 주에는 차도를 넓게 보인다. 아래 4분의 1은 엄지가 가린다
  const ground = () => Math.round(H * (D && D.bus ? 0.62 : 0.66)), tell = (s, d) => { note = { s, t: d || 1.5 }; };
  // 위쪽에 잠깐 뜨는 쪽지: 늦은 까닭, 무한 달리기의 목표. 달리기는 멈추지 않는다. lines는 [글, 줄 그을까]
  const slip = (head, lines, d) => { card = { head, lines, t: 0, d }; };
  if (D) slip(D.week + '주 ' + D.name, [[D.why]], 2.3);
  else if (aim.length) slip(RUN_BELTS[belt.n + 1][0] + '까지', aim.map((g, i) => [g[2], belt.d >> i & 1]), 2.6);

  // ── 길 조각. 자리는 모두 초 단위라 빨라져도 뛸 틈은 그대로다. [나오는 거리m, 비중, 길이(초), 그리기]
  const SIZE = { cone: [24, 30], cones: [52, 30], puddle: [74, 5], board: [34, 50], scooter: [62, 26], bird: [28, 18], banner: [44, 70], dog: [46, 30], tower: [42, 78], wash: [0, 66], melon: [38, 36], ball: [24, 24], bag: [32, 28] };
  let base = 0;
  const X = s => base + s * speed;
  const put = (k, s, up) => { const [w, h] = SIZE[k]; things.push({ k, x: X(s) - w / 2, w, h, up: up || 0, id: id++ }); };
  const span = (k, s, len, up) => things.push({ k, x: X(s), w: len * speed, h: 0, up: up || 0, id: id++ });
  const coin = (s, up) => things.push({ k: 'coin', x: X(s) - 9, w: 18, h: 18, up, id: id++ });
  const gem = (s, up) => things.push({ k: 'gem', x: X(s) - 14, w: 28, h: 28, up, id: id++ });   // 큰 코인: 위험한 자리에만
  const gift = (k, s, up) => things.push({ k, x: X(s) - 15, w: 30, h: 30, up, id: id++ });
  const line = (a, b, up) => { const n = Math.max(1, Math.round((b - a) * speed / 34)); for (let i = 0; i <= n; i++) coin(a + (b - a) * i / n, up); };
  const arc = (s, high) => { const T = high ? 0.74 : 0.517, n = high ? 5 : 3; for (let i = 0; i < n; i++) { const q = T * (i + 0.8) / (n + 0.6); const h = high ? (q < 0.413 ? 620 * q - 750 * q * q : 128 - 1200 * (q - 0.413) ** 2) : 620 * q - 1200 * q * q; coin(s + q, h + 14); } };
  // 빨랫줄은 s부터 len초 동안, 매트리스는 s에 밟히고 풍선은 s가 한가운데다
  const hang = (s, len) => things.push({ k: 'wash', x: X(s), w: len * speed, h: SIZE.wash[1], up: 34, id: id++ });
  const mat = s => things.push({ k: 'mat', x: X(s) - 8, w: 90, h: 0, up: 18, id: id++ });
  const loon = (s, c) => { const w = 0.145 * speed; things.push({ k: 'loon', x: X(s) - w / 2, w, h: 0, up: LOON, c, id: id++ }); };   // 폭도 초로 잡아야 빨라져도 밟기 쉽기가 같다
  const bridge = s => { span('pit', s, 0.98); for (const i of [0, 1, 2]) { loon(s + 0.2 + i * HOP, i); if (i) coin(s + 0.2 + (i - 0.5) * HOP, 100); } gem(s + 1.04, 96); };
  const sky = (s, a, b, n) => { for (let i = 0; i <= n; i++) { const q = a + (b - a) * i / n; coin(s + q, 32 + 1050 * q - 1200 * q * q); } };   // 매트리스에서 튀어 오른 길의 코인

  // 스스로 움직여 오는 것. r은 길보다 얼마나 더 빠른지(0이면 길과 같다). 만나는 때가 s가 되도록 그만큼 더 멀리 놓는다.
  // 빠르기를 길에 견준 몫으로 두어야 번개 질주나 피버로 빨라져도 만나는 자리가 어긋나지 않는다
  // land가 있으면 버스에서 날아와 만나기 land초 전에 떨어진다. FLY초 동안 난다
  const FLY = 0.6, SOON = 0.7, LOON = 54, HOP = 0.32;   // 나는 시간, 느낌표가 먼저 뜨는 시간, 풍선 높이, 풍선에서 풍선까지(초)
  const come = (k, s, r, land, high) => { const [w, h] = SIZE[k]; things.push({ k, x: PX + (X(s) - PX) * (1 + r) - w / 2, w, h, up: 0, r, land, high, id: id++ }); };
  const dog = s => come('dog', s, 0.35), melon = s => come('melon', s, 0.2), toss = s => come('bag', s, 0, 0.3);
  const kick = (s, high) => come('ball', s, 0.15, high ? 0.4 : 0.54, high);                        // 낮은 공은 발치에서, 높은 공은 머리 위에서 만난다
  const eta = o => (o.x + o.w / 2 - PX) / (speed * (1 + (o.r || 0)));                               // 만날 때까지 몇 초
  const place = o => o.r ? PX + (o.x + o.w / 2 - PX) / (1 + o.r) - o.w / 2 : o.x;                    // 길 위의 어느 자리에서 만나는가
  const boing = o => { const [P, A, F] = o.high ? [0.8, 150, 0.5] : [0.27, 40, 0], f = ((eta(o) / P + F) % 1 + 1) % 1; return 4 * A * f * (1 - f); };
  // 느낌표: 화면에 들어오기(버스에서 떨어지기) 0.7초 전부터
  const soon = o => { if (!o.r && !o.land || o.fly || o.pet) return false; const q = eta(o), see = o.land ? o.land + FLY : (W - PX) / (speed * (1 + o.r)); return q > see && q <= see + SOON; };

  const CHUNKS = [
    [0, 3, 1.3, () => line(0, 1.1, 8)],
    [0, 6, 1.4, () => { arc(0.2); put('cone', 0.46); line(0.95, 1.3, 8); }],
    [0, 5, 1.9, () => { arc(0.2); put('puddle', 0.46); arc(1.04); put('cone', 1.3); }],
    [60, 5, 1.8, () => { put('cones', 0.46); line(0.34, 0.6, 128); put('bird', 0.98, 84); gem(0.98, 118); line(1.2, 1.6, 8); }],
    [100, 7, 2.8, () => { span('roof', 0.4, 1.5, 88); line(0.55, 1.6, 98); gem(1.84, 100); put('board', 2.3); }],
    [150, 5, 1.4, () => { span('pit', 0.35, 0.22); arc(0.2); gem(0.46, 118); line(0.9, 1.3, 8); }],
    [250, 7, 1.5, () => { put('banner', 0.55, 32); line(0.2, 1.2, 4); }],
    [300, 6, 2, () => { put('board', 0.45); gem(0.83, 4); put('board', 1.25); arc(1.0); }],
    [350, 5, 1.9, () => { put('bird', 0.5, 76); line(0.3, 0.42, 104); gem(0.55, 104); put('scooter', 1.4); arc(1.14); }],
    [500, 7, 4.1, () => { span('roof', 0.35, 0.95, 88); line(0.45, 1.2, 98); put('cone', 0.95); span('roof', 1.55, 0.9, 88); line(1.65, 2.35, 98); put('puddle', 1.95); span('roof', 2.7, 0.85, 150); line(2.8, 3.3, 160); gem(3.48, 162); put('scooter', 3.0); put('cones', 3.85); }],
    [700, 6, 2.2, () => { span('pit', 0.35, 0.25); arc(0.2); put('banner', 1.45, 32); line(1.1, 1.9, 4); }],
    [900, 6, 2.7, () => { put('banner', 0.45, 32); line(0.2, 0.7, 4); put('board', 1.3); arc(1.04); put('banner', 2.15, 32); line(1.9, 2.4, 4); }],
    [1000, 5, 1.7, () => { span('pit', 0.35, 0.42); arc(0.2, true); gem(0.56, 176); line(1.15, 1.5, 8); }],
    [1200, 6, 3, () => { span('roof', 0.4, 1.7, 88); span('pit', 0.75, 0.22); span('pit', 1.5, 0.22); line(0.55, 2.0, 98); put('bird', 1.35, 158); gem(1.15, 196); gem(1.55, 196); put('scooter', 2.55); }],
    [600, 5, 2.1, () => { arc(0.14); put('cone', 0.4); arc(0.74); put('cone', 1.0); arc(1.34); put('cone', 1.6); gem(1.6, 118); }],
    [800, 5, 2, () => { put('banner', 0.5, 32); put('banner', 1.2, 32); line(0.2, 1.5, 4); }],
    [900, 5, 2.8, () => { span('roof', 0.35, 1.1, 88); line(0.5, 1.3, 98); gem(1.68, 4); put('board', 2.35); }],
    [1000, 5, 2.9, () => { span('roof', 0.4, 1.7, 88); line(0.6, 1.95, 98); put('puddle', 0.95); gem(1.42, 4); put('cone', 1.85); put('scooter', 2.55); }],
    // 18·19: 첫날 연습
    [1e9, 1, 1.5, () => { line(0.1, 0.35, 8); gem(0.72, 158); line(1.1, 1.4, 8); }],
    [1e9, 1, 1.6, () => { line(0.1, 0.35, 8); gem(0.75, 206); line(1.2, 1.5, 8); }],
    // 20 우산 활공: 펴고 있으면 물웅덩이를 모두 건너뛴다
    [400, 5, 2.4, () => { gift('brolly', 0.28, 12); for (let i = 0; i < 9; i++) coin(0.86 + i * 0.115, 142 - i * 14); put('puddle', 1.05); gem(1.3, 208); put('puddle', 1.62); }],
    // 21 강아지, 22 택배 상자 탑, 23 빨랫줄, 24 매트리스, 25 수박 둘, 26 풍선 다리
    [350, 5, 1.6, () => { arc(0.2); dog(0.46); line(0.95, 1.35, 8); }],
    [450, 5, 1.7, () => { arc(0.1, true); put('tower', 0.5); gem(0.51, 146); line(1.05, 1.4, 8); }],
    [600, 6, 1.7, () => { hang(0.4, 0.46); line(0.2, 0.68, 4); gem(0.76, 3); line(0.95, 1.35, 4); }],
    [500, 5, 2.3, () => { line(0.1, 0.3, 8); mat(0.45); sky(0.45, 0.1, 0.72, 5); gem(1.11, 306); line(0.85, 1.15, 8); line(1.55, 1.95, 8); }],
    [800, 5, 2.2, () => { arc(0.2); melon(0.46); line(0.85, 1.1, 8); arc(1.24); melon(1.5); }],
    [900, 5, 2.2, () => { bridge(0.4); line(1.75, 2.05, 8); }],
    // 27~29: 3주차 마지막 날. 빨랫줄 다음 강아지와 탑, 매트리스로 구덩이 넘고 수박, 지붕 위아래와 강아지
    [1100, 5, 3, () => { hang(0.35, 0.42); line(0.2, 0.9, 4); arc(1.24); dog(1.5); arc(2.0, true); put('tower', 2.4); gem(2.41, 146); }],
    [1300, 5, 3, () => { mat(0.4); span('pit', 0.8, 0.4); sky(0.4, 0.1, 0.72, 5); gem(1.06, 306); line(1.5, 1.8, 8); arc(2.04); melon(2.3); }],
    [1200, 5, 3, () => { span('roof', 0.4, 1.6, 88); line(0.6, 1.85, 98); put('bird', 1.45, 158); gem(1.2, 196); put('puddle', 0.95); dog(1.6); put('board', 2.55); }],
    // 30 축구공, 31 실내화 주머니, 32 공 다음 강아지, 33 매트리스 다음 풍선, 34·35 모두
    [1000, 5, 2.7, () => { line(0.1, 0.8, 8); kick(1.15); arc(0.89); gem(1.15, 118); kick(2.1, true); line(1.75, 2.45, 8); }],
    [1100, 5, 2.4, () => { line(0.1, 0.7, 8); arc(0.79); toss(1.05); arc(1.59); toss(1.85); gem(1.85, 118); }],
    [1500, 5, 3.1, () => { line(0.1, 0.8, 8); arc(0.89); kick(1.15); arc(1.54); dog(1.8); gem(1.8, 118); kick(2.6, true); line(2.3, 2.9, 8); }],
    [1400, 5, 3.6, () => { mat(0.4); span('pit', 0.8, 0.4); sky(0.4, 0.1, 0.72, 5); line(1.45, 1.65, 8); bridge(1.9); }],
    [1600, 5, 3.5, () => { line(0.1, 0.7, 8); arc(0.79); toss(1.05); hang(1.78, 0.42); line(1.6, 2.3, 4); arc(2.66); kick(2.92); gem(2.92, 118); }],
    [1800, 5, 3.5, () => { arc(0.1, true); put('tower', 0.5); arc(1.04); dog(1.3); kick(2.05, true); line(1.75, 2.35, 8); arc(2.59); toss(2.85); gem(2.85, 118); }],
  ];
  const LESSON = [[0, ''], [1, '톡! 점프'], [18, '꾹 누르면 높이'], [1, ''], [19, '공중에서 한 번 더 톡!']];
  // 뒤로 갈수록 길 조각이 많아 그날의 새것이 묻힌다. 셋에 하나는 새것이 나오게 비중을 올린다
  const weigh = L => L.reduce((a, j) => a + CHUNKS[j][1], 0), extraStar = D ? Math.max(3, weigh(D.pool.filter(j => !D.star.includes(j))) * 0.54 / weigh(D.star)) : 1;
  function spawn() {
    // 화면을 돌려 폭이 줄었을 때 이미 놓인 길과 겹치지 않게
    const last = things.reduce((a, o) => SIZE[o.k] || o.k === 'pit' || o.k === 'roof' || o.k === 'mat' ? Math.max(a, place(o) + o.w) : a, 0);
    base = Math.max(W + 50, last + 0.15 * speed); const extra = (base - W - 50) / speed, from = things.length;
    if (fever > 1) { for (let i = 0; i < 14; i++) for (const lane of [0, 1]) coin(i * 0.075, 16 + lane * 46 + (Math.sin((id + i) * 0.5) + 1) * 34); gap = 1.08; return; }
    const m = meters(), p = done(), i = day || 0;
    if (D && goal - m < (W + 90) / 23) { gap = 99; return; }                        // 교문 앞은 비운다
    let k = 0, rush = false;
    if (D && i === 0 && beats < LESSON.length) { k = LESSON[beats][0]; if (LESSON[beats][1]) tell(LESSON[beats][1], 2.2); }
    else if (D && i > 0 && beats === 1) { k = D.star[0]; tell(D.tip, 2.2); }
    else {
      // 박자: 보통 → 몰아치기 → 숨 고르기
      const q = D ? p : m % 250 / 250; rush = D ? q > 0.55 && q < 0.88 : q > 0.68 && q < 0.9; const rest = D ? q >= 0.88 || beats === 0 : q >= 0.9;
      const pool = (D ? D.pool : CHUNKS.map((c, j) => j).filter(j => CHUNKS[j][0] <= m)).map(j => [j, CHUNKS[j][1] * (j === lastChunk ? 0.15 : 1) * (D && D.star.includes(j) ? extraStar : 1) * (rush && CHUNKS[j][2] >= 1.8 ? 2 : 1) * (rest && j > 0 ? 0 : 1)]);
      let x = Math.random() * pool.reduce((a, z) => a + z[1], 0); for (const [j, w] of pool) if (w && (x -= w) <= 0) { k = j; break; }
      if (!D && m >= 120 && !taught) { k = 6; taught = true; tell('아래로 쓱! 슬라이드', 2.4); }
    }
    beats++;
    if (solo !== null) k = solo;
    lastChunk = k; const c = CHUNKS[k]; c[3]();
    gap = extra + c[2] + (D ? Math.max(0.2, 0.5 - i * 0.02) : 0.42 - hard() * 0.27) - (rush ? 0.07 : 0);
    if (solo === null) {
      if (sinceClock > 8) { sinceClock = 0; things.push({ k: 'clock', x: X(c[2] + 0.05), w: 30, h: 30, up: 8, id: id++ }); }     // 시계는 안전한 자리
      else if (sincePower > 13 && k !== 18 && k !== 19) { sincePower = 0; gap += powerUp(c[2] + 0.35); }
    }
    if (!D) return; const gx = PX + (goal - m) * 23 - 40; things = things.filter((o, j) => j < from || place(o) < gx);   // 교문 너머로는 놓지 않는다
    for (const o of things) if ((o.k === 'roof' || o.k === 'pit' || o.k === 'wash') && o.x + o.w > gx) o.w = Math.max(20, gx - o.x);
  }
  // 강화가 놓이는 모양 셋을 돌아가며 쓴다. 어느 것이나 한 번 더 애써야 닿고, 내려올 자리에 고깔이 있다. 늘어난 길이(초)를 돌려준다
  function powerUp(at) {
    const kinds = Object.keys(POWER).slice(0, D && day < 6 ? 4 : 5), k = kinds[Math.floor(Math.random() * kinds.length)];
    const ways = [0]; if (D ? day > 2 : meters() > 150) ways.push(1); if (D ? day > 10 : meters() > 500) ways.push(2);
    const way = ways[shapes++ % ways.length];
    if (way === 1) { span('roof', at, 0.95, 88); line(at + 0.15, at + 0.8, 8); gift(k, at + 0.72, 98); put('cone', at + 1.6); return 2; }         // 지붕 위
    if (way === 2) { mat(at + 0.1); sky(at + 0.1, 0.1, 0.34, 2); gift(k, at + 0.54, 252); put('cone', at + 1.75); return 2.1; }                      // 매트리스 위
    line(at - 0.2, at + 0.2, 8); gift(k, at, 190); put('cone', at + 0.72); return 1.1;                                                           // 두 번 뛰어야 닿는다
  }

  function jump() {
    if (dying || fin) return;
    held = true; slide = false; slideT = 0; if (jumps >= 2) return;
    jumpAge = 0;
    if (on) for (let i = 0; i < 5; i++) puff(PX + rnd(-8, 8), ground() - y, rnd(-90, 10), rnd(-60, 0), '#ffffff', 0.35, 4);
    vy = jumps ? 560 : 620; jumps++; on = spring = false; squash = 0.12; beep(jumps === 1 ? 420 : 560, 0.09, 'square', 0.05, 1.5);
  }
  function duck() {
    if (dying || fin) return;
    if (!ducking()) beep(300, 0.16, 'sawtooth', 0.03, 0.5);
    slide = true; slideT = 0.55; held = false; slideAge = 0;
    if (jumpAge < 0.26 && !on) { jumps--; vy = Math.min(vy, -700); }        // 긁으려다 먼저 나간 점프는 없던 일로
  }
  // 매트리스와 풍선은 밟으면 저절로 튀어 오른다. 튀는 높이는 늘 같고(눌러도 더 안 간다), 튀는 동안 한 번 더 뛸 수 있다
  function bounce(o) {
    const mat = o.k === 'mat'; o.used = t || 0.01; on = slide = false; slideT = 0; jumps = 1; spring = true; squash = 0.14;
    vy = mat ? 1050 : G * HOP / 2 + Math.max(0, o.up - y) / HOP;            // 풍선은 낮게 밟아도 다음 풍선에 같은 박자로 닿는다
    beep(mat ? 260 : 700, mat ? 0.3 : 0.12, 'triangle', 0.08, mat ? 3 : 0.6); buzz(15);
    for (let i = 0; i < (mat ? 6 : 9); i++) puff(o.x + o.w / 2 + rnd(-14, 14), ground() - o.up + rnd(0, 20), rnd(-140, 140), rnd(-140, 60), mat ? '#ffffff' : RUN_LOONS[o.c % 3], 0.4, 5);
  }
  // 손가락: 대자마자 0.045초는 긁는 건지 지켜보고, 아니면 점프한다
  function press(x, y) { touch = { y, ref: y, t: 0, went: false }; wait = 0.045; }
  function drag(x, y) {
    if (!touch) return; touch.y = y; const d = y - touch.ref;
    if (d > 13 && !touch.went) { wait = 0; touch.went = true; touch.ref = y; duck(); }
    else if (touch.went && d > 0) touch.ref = y;
    else if (d < -26 && touch.went) { touch.went = false; touch.ref = y; jump(); }   // 붙인 채 위로 긁으면 다시 점프
  }
  function release() { if (wait > 0) { wait = 0; jump(); } held = slide = false; touch = null; }
  function hit(o) {
    if (safe || fin) return;
    hits++; ghost = left; ghostT = 0.6; left -= OUCH; safe = 1.4; streak = Math.max(0, streak - 50); shake(9); if (!calm) freeze = 0.07; buzz(35);
    did.clean = Math.max(did.clean, meters() - lastHit); lastHit = meters(); spurt += LOSE;
    const k = SAME[o.k] || o.k; blame[k] = (blame[k] || 0) + 1;
    beep(180, 0.3, 'sawtooth', 0.08, 0.4); pop('-' + OUCH + '초', '#ff6b5e');
    for (let i = 0; i < 10; i++) puff(PX + 8, ground() - y - 26, rnd(-160, 160), rnd(-200, 40), i % 2 ? '#ffffff' : '#ffd23e', 0.4, 6);
    if (o.k === 'pit') { o.fell = true; y = 1; vy = 760; on = spring = false; jumps = 1; } else knock(o);
  }
  // 부딪힌 것은 날아간다. 강아지는 날리지 않는다. 그 자리에 앉아 반긴다
  function knock(o) { o.r = 0; if (o.k === 'dog') o.pet = true; else o.fly = 1; }
  const pop = (str, c, x, up) => pops.push({ s: str, c, t: 0.7, up: up === undefined ? y + 70 * zoom : up, x: x === undefined ? PX - 26 : x });
  const level = () => Math.min(5, 1 + Math.floor(streak / 25));
  const mult = () => (fever ? 2 : level()) * (buff.twice ? 2 : 1);      // 위험 없는 피버에서는 배수를 묶는다

  // 지는 순간 적는다. 쓰러지는 동안 나가도 세 번 지면 다음 날이 열린다. 이미 간 날은 다음 날이 열려 있으니 세지 않는다
  const lose = () => { if (over3 === null) over3 = !!D && day + 1 < RUN_DAYS.length && !(book.stars[day] & 1) && mercy('run', day); return over3; };
  function finish(win) {
    if (win === 'show') return end(D.name + (D.bus ? ' 탑승 성공!' : ' 등교 성공!'), result);
    if (!win) {
      const worst = Object.keys(blame).sort((a, b) => blame[b] - blame[a])[0], say = worst ? ENDS[worst] : D && D.bus ? '안 부딪혔는데 신호등을 못 챙겼다' : '안 부딪혔는데 시계를 못 챙겼다';
      if (!D) { if (!save.get('runbelt')) saveBelt(); return end(Math.floor(meters()) + 'm', beltLine(say)); }
      return end(D.bus ? '버스를 놓쳤다!' : '지각!', Object.assign({ say, big: Math.min(99, Math.floor(done() * 100)) + '%' }, lose() && { note: '세 번 지각했다. 선생님이 한숨 쉬고 넘어가 주셨다.', pass: day + 1, passGo: '다음 날로' }));
    }
    const ratio = seenCoins ? gotCoins / seenCoins : 0, got = [true, ratio >= 0.8, hits === 0], had = book.stars[day] || 0, now = had | got.reduce((a, g, i) => a | (g ? 1 << i : 0), 0), before = runStars(book);
    book.stars[day] = now; const after = runStars(book), fit = RUN_FITS.findIndex(f => f[0] > before && f[0] <= after); if (fit > 0) book.fit = fit; saveRunBook(book);
    result = { win: true, stars: got, tags: [D.bus ? '탑승' : '도착', '코인 ' + Math.floor(ratio * 100) + '%', hits ? '부딪힘 ' + hits + '번' : '안 부딪힘'], say: D.race && rival > goal ? '금방가는 벌써 앉아 있었다' : D.bye, note: fit > 0 ? '새 옷 ' + RUN_FITS[fit][1] + '!' : '', next: day + 1 < RUN_DAYS.length ? day + 1 : -1 };
  }

  // ── 띠: 이룬 목표는 다음 판에도 남고, 셋을 채우면 그 자리에서 띠가 바뀐다. 새 띠의 목표는 다음 판부터
  const tally = k => k === 'm' ? meters() : k === 'coin' ? coins : k === 'near' ? near : did[k];
  const saveBelt = () => { save.set('runbelt', JSON.stringify({ n: belt.n, d: belt.d })); };
  let beltUp = '';
  function belts() {
    did.clean = Math.max(did.clean, meters() - lastHit); did.level = Math.max(did.level, level());
    for (let i = 0; i < aim.length; i++) {
      const g = aim[i]; if (belt.d >> i & 1 || tally(g[0]) < g[1]) continue;
      belt.d |= 1 << i; slip('목표 해냈다', [[g[2]]], 1.6); beep(880, 0.25, 'triangle', 0.08, 1.5); buzz(25);
      if (belt.d === 7) {
        belt.n++; belt.d = 0; band = belt.n; aim = []; beltUp = RUN_BELTS[belt.n][0]; card = null; tell(beltUp + '!', 2.2);
        for (let k = 0; k < 26; k++) puff(PX + rnd(-10, 10), ground() - y - 60, rnd(-190, 190), rnd(-260, 0), k % 2 ? RUN_BELTS[belt.n][1] : '#ffffff', 0.8, 6);
      }
      saveBelt();
    }
  }
  // 결과창: 새 띠를 맸으면 그 말이 먼저다
  const beltLine = say => { const rest = aim.filter((g, i) => !(belt.d >> i & 1)); return beltUp ? { say: beltUp + '를 맸다!', note: say } : { say, note: rest.length ? RUN_BELTS[belt.n + 1][0] + '까지: ' + rest.map(g => g[2]).join(', ') : '' }; };

  // ── 같이 달리는 사람(금방가, 교장 선생님). 장애물을 만나기 직전에 폴짝 뛰거나 구부리고, 부딪힘은 없다
  // 교장 선생님은 앞에서 나보다 먼저 만나므로 언제 뛰어야 하는지 저절로 보인다. 가끔 걸려 넘어질 뻔한다
  const mate = D && (D.race || D.boss) ? { x: 232, y: 0, hop: null, duck: 0, trip: 0 } : null;
  function hopping(dt, rate) {
    const B = mate, AHEAD = 0.17; B.duck = Math.max(0, B.duck - dt); B.trip = Math.max(0, B.trip - dt);
    for (const o of things) {
      if (o.seen || o.fly || !(SIZE[o.k] || o.k === 'pit') || o.up > 60) continue;
      const v = rate * (1 + (o.r || 0)), e = (o.x - B.x - 10) / v, len = o.w / v; if (e > AHEAD || e < -len || B.hop && e > 0.03) continue;
      o.seen = true;
      if (o.k === 'banner' || o.k === 'wash') B.duck = AHEAD + len + 0.12;
      else if (D.boss && o.k !== 'pit' && hash(o.id * 3 + day) < 0.22) { B.trip = 0.75; pop('어이쿠!', '#ffffff', B.x - 30, 74); }
      else B.hop = { t: 0, T: AHEAD * 2 + len + 0.04, h: o.k === 'pit' ? 80 : Math.max(46, o.h + 26), loons: o.k === 'pit' && len > 0.8 };
    }
    const h = B.hop; if (!h) return; h.t += dt; if (h.t >= h.T) { B.hop = null; B.y = 0; return; }
    const u = h.t / h.T; B.y = h.loons ? 30 * Math.min(1, u * 6, (1 - u) * 6) + 44 * Math.abs(Math.sin(u * Math.PI * 4)) : 4 * h.h * u * (1 - u);     // 풍선 다리는 통통통 밟고 간다
  }
  // 경주하는 날: 금방가의 시간표는 안 부딪히고 번개·피버 없이 달린 시간보다 2% 느리다. 처음엔 앞서 가다 뒤에서 지친다
  // 내가 부딪히면 그 틈에 13m를 치고 나간다(시험으로 맞춘 값: 세 번쯤 부딪히면 진다)
  const LOSE = 13; let rival = 2, passed = 0, spurt = 0;
  function race(dt) {
    const p = Math.min(1, rival / goal), v = D.v * (1 + 0.15 * p) * (p < 0.4 ? 1.035 : 0.9465), more = Math.min(spurt, 18 * dt);
    spurt -= more; rival = Math.min(goal + 40, rival + more + v * dt / 23); mate.x = PX + (rival - meters()) * 23;
    if (mate.x > -40 && mate.x < W + 40) hopping(dt, v); else mate.hop = null, mate.y = 0;
    const d = meters() - rival, lead = d > 0.4 ? 1 : d < -0.4 ? -1 : passed;
    if (passed && lead !== passed) lead > 0 ? pop('따라잡았다!', '#ffe94a') : pop('먼저 간다!', '#c6f59a', PX + 40, 92);
    passed = lead;
  }
  // ── 4주차: 학원 버스를 잡아라. 놓치는 것은 시계가 다 됐을 때고, 보이는 거리는 남은 시간과 달린 거리를 반씩 섞는다(시계만 쓰면 잘 달려도 멀어지기만 한다)
  const bus = D && D.bus ? { x: W + 60, stop: 0, mood: 1, say: 0, pal: [3, 13, 14, 4, 2][day % 5] } : null;
  const closeBy = () => 0.5 * left / FULL + 0.5 * done();
  function chase(dt) {
    // 정류장에 가까워지면 버스가 먼저 가서 선다
    const park = PX - 40 + (goal - meters()) * 23, f = clamp((meters() - goal + 32) / 28, 0, 1), k = f * f * (3 - 2 * f);
    const run = Math.max(PX + 24, W - 20 - (W - 5) * (closeBy() - 0.2) - (bus.stop > 0 ? 50 : 0)), to = dying ? W + 340 : run + (park - run) * k;   // 놓치면 떠난다
    bus.x += (to - bus.x) * Math.min(1, dt * (2.5 + (dying ? 0 : k * 40))); if (f >= 1 && !dying) bus.x = park;
    bus.stop = Math.max(0, bus.stop - dt); bus.say = Math.max(0, bus.say - dt);
    const n = closeBy(), was = bus.mood; bus.mood = n < (was ? 0.35 : 0.39) ? 0 : n > (was > 1 ? 0.66 : 0.7) ? 2 : 1; if (bus.mood !== was) bus.say = 1.5;
  }

  function update(dt) {
    for (const q of pops) { q.t -= dt; q.up += 50 * dt; } pops = pops.filter(q => q.t > 0);
    if (card && (card.t += dt) > card.d) { card = null; if (bus && beats < 4) bus.say = 1.5; }
    if ((ghostT -= dt) <= 0) ghost += (left - ghost) * Math.min(1, dt * 8);
    if (freeze > 0) { freeze -= dt; return; }
    if (dying) { dying += dt; speed *= Math.max(0, 1 - dt * 5); dist += speed * dt; for (const o of things) o.x -= speed * dt; y = Math.max(0, y - 420 * dt); on = y <= 0; low += (0.55 - low) * Math.min(1, dt * 6); if (bus) chase(dt); if (dying > 0.95) finish(false); return; }
    slideAge += dt;
    t += dt; safe = Math.max(0, safe - dt); squash = Math.max(0, squash - dt); sinceClock += dt; sincePower += dt; jumpAge += dt;
    if (wait > 0 && (wait -= dt) <= 0) { wait = 0; jump(); }
    if (touch && !touch.went && (touch.t += dt) > 0.12) { touch.t = 0; touch.ref = touch.y; }   // 천천히 흘러내린 손가락은 긁은 것이 아니다
    if (on && slideT > 0) slideT = Math.max(0, slideT - dt);
    low += ((sliding() ? 1 : 0) - low) * Math.min(1, dt * (sliding() ? 22 : 15));
    if (sliding() && (dust -= dt) <= 0) { dust = 0.035; puff(PX + rnd(4, 24), ground() - y, rnd(-150, -50), rnd(-70, -10), '#ffffff', 0.35, rnd(3, 7)); }
    if (streak >= 25 && (idle += dt) > 2) { idle = 0.6; streak = Math.floor(streak / 25) * 25 - 1; }   // 코인을 안 먹으면 배수가 식는다
    for (const k in buff) if ((buff[k] -= dt) <= 0) { delete buff[k]; if (k === 'giant' || k === 'dash') safe = Math.max(safe, 0.9); }
    if (fever && (fever -= dt) <= 0) { fever = 0; safe = Math.max(safe, 1); }
    zoom += ((buff.giant ? 1.7 : 1) - zoom) * Math.min(1, dt * 10);
    if (solo === null) speed = D ? D.v * (1 + 0.15 * done()) : Math.min(520, 270 + meters() * 0.13);
    // 버스 앞과 빈 교문 앞에서는 멈춰 선다
    const halt = fin && (D.bus || D.empty) ? Math.max(0, 1 - fin * 3.3) : 1, dx = speed * (buff.dash ? 1.55 : fever ? 1.2 : 1) * halt * dt; dist += dx;
    if (!fever && !fin) left -= dt * (D ? 0.85 + Math.min(0.09, day * 0.01) : 0.7 + Math.min(1, meters() / 2500) * 0.8);
    if (D && !fin && meters() >= goal) arrive();
    if (fin) { fin += dt; if (Math.random() < 0.5) puff(PX + rnd(-40, 160), ground() - rnd(120, 260), rnd(-60, 60), rnd(-60, 40), ['#ff9eb8', '#ffe94a', '#8cc9ec', '#8fd9a8'][Math.floor(Math.random() * 4)], 1, 7); if (fin > 1.3) return finish('show'); }
    if (bus) chase(dt); if (D && D.boss) { mate.x = 232 + Math.sin(t * 0.8) * 10; hopping(dt, dx / dt || speed); } if (D && D.race && !fin) race(dt);
    const was = y;
    if (!on) { vy -= (held && vy > 0 && !spring ? 1500 : ducking() ? G * 2.4 : G) * dt; if (gliding()) vy = Math.max(vy, -130); y += vy * dt; }

    for (const o of things) {
      o.x -= dx * (1 + (o.r || 0)); if (o.fly) { o.fly += dt; o.x += dx * 2.2; o.up += (420 - o.fly * 500) * dt; if (o.fly > 1.9) o.dead = true; continue; }
      if (o.land) { o.air = eta(o) > o.land; o.up = o.k === 'ball' && !o.air ? boing(o) : 0; }
    }
    // 발 디딜 곳: 정류장 지붕은 위에서만 밟힌다. 매트리스는 달려 들어가도 튄다
    const under = things.find(o => o.k === 'roof' && o.x < PX + 12 && o.x + o.w > PX - 12 && was >= o.up - 1 && y <= o.up + 0.5);
    const bed = vy <= 0 && things.find(o => !o.used && (o.k === 'mat' ? o.x < PX + 8 && o.x + o.w > PX - 8 && y <= o.up + 2 : o.k === 'loon' && !on && o.x < PX + 14 && o.x + o.w > PX - 14 && y <= o.up + 4 && y > -30));
    if (bed) bounce(bed);
    else if (under && vy <= 0) { if (!on) { squash = 0.1; if (under.id !== lastRoof) { lastRoof = under.id; did.roof++; } } y = under.up; vy = 0; on = true; spring = false; jumps = 0; }
    else if (y <= 0) {
      const pit = things.find(o => o.k === 'pit' && o.x + 5 < PX && o.x + o.w - 5 > PX);
      if (pit && (safe || tough())) pit.ok = true;             // 무적으로 들어선 구덩이는 끝까지 건넌다
      if (pit && !pit.ok) hit(pit); else { if (!on) squash = 0.1; y = 0; vy = 0; on = true; spring = false; jumps = 0; }
    } else if (on) { on = false; vy = 0; jumps = 1; }

    gap -= dx / speed; if (gap <= 0) spawn();
    const h = tall();
    for (const o of things) {
      if (o.k === 'pit' && !o.past && o.x + o.w < PX - 14) { o.past = true; if (!o.fell && !o.ok) did.pit++; }
      if (o.dead || o.fly || o.air || o.pet || o.k === 'roof' || o.k === 'pit' || o.k === 'mat' || o.k === 'loon') continue;
      const hung = o.k === 'banner' || o.k === 'wash';          // 걸려 있어 밑으로 지나는 것
      if (o.x + o.w < PX - 14 && !o.past) {
        o.past = true; if (o.k === 'banner') did.banner++;
        if (o.k === 'coin' || o.k === 'gem') seenCoins += o.k === 'gem' ? 6 : 1;
        else if (SIZE[o.k] && !safe && !tough() && (hung ? o.late : o.close < 11)) { const n = 30 * mult(); pts += n; near++; if (!fever) juice = Math.min(99, juice + 3); pop('아슬! +' + n, '#ffe94a'); beep(1200, 0.07, 'sine', 0.05, 1.3); }
      }
      if (SIZE[o.k] && PX + 8 > o.x && PX - 8 < o.x + o.w) { o.close = Math.min(o.close === undefined ? 99 : o.close, y >= o.up ? y - o.up - o.h + 4 : o.up - y - h); if (hung && slideAge < 0.3) o.late = true; }
      const good = !SIZE[o.k];
      if ((o.k === 'coin' || o.k === 'gem') && (buff.magnet || fever)) { const ox = PX - 9 - o.x, oy = y + 18 - o.up, d = Math.hypot(ox, oy); if (d < 170) { const q = Math.min(1, dt * 14); o.x += ox * q; o.up += oy * q; } }
      const pad = good ? -7 : 5;
      if (PX + 11 < o.x + pad || PX - 10 > o.x + o.w - pad || y > o.up + o.h - (o.k === 'clock' ? -90 : good ? -8 : 4) || y + h < o.up + (good ? -8 : 2)) continue;
      if (o.k === 'coin' || o.k === 'gem') {
        const big = o.k === 'gem', had = Math.floor(streak / 25); o.dead = true; idle = 0; coins++; const worth = big ? 6 : 1; seenCoins += worth; gotCoins += worth; streak += big ? 5 : 1; pts += (big ? 100 : 10) * mult(); if (big) { did.gem++; juice = Math.min(99, juice + 4); for (let i = 0; i < 8; i++) puff(o.x + 14, ground() - o.up - 14, rnd(-120, 120), rnd(-160, 20), '#ffd23e', 0.5, 5); } beep(760 + Math.min(12, streak % 25) * 35, 0.05, 'sine', 0.05, 1.2); puff(o.x + 9, ground() - o.up - 9, rnd(-40, 40), rnd(-80, 0), '#fff3b8', 0.3, 4);
        if (Math.floor(streak / 25) > had && streak < 125) tell('코인 x' + Math.min(5, 1 + Math.floor(streak / 25)), 0.9);
        if (!fever && ++juice >= 100) startFever();
      } else if (o.k === 'clock') { o.dead = true; left = Math.min(FULL, left + 7); if (bus) bus.stop = 1.3; tell(bus ? '빨간불!' : '+7초', 0.9); beep(660, 0.2, 'triangle', 0.08, 1.6); }
      else if (POWER[o.k]) { o.dead = true; did.power++; buff[o.k] = POWER[o.k][1]; tell(o.k === 'brolly' && !taughtGlide ? '공중에서 꾹! 우산' : POWER[o.k][0] + '!', 1.2); if (o.k === 'brolly') taughtGlide = true; beep(520, 0.3, 'triangle', 0.08, 2); }
      else if (tough()) { knock(o); pts += 20; shake(3); beep(220, 0.1, 'square', 0.05, 0.6); }
      else hit(o);
    }
    things = things.filter(o => !o.dead && o.x + o.w > -120);
    if (left <= 0 && !dying && !fin) { left = 0; dying = 0.01; held = slide = false; slideT = 0; lose(); shake(8); beep(300, 0.7, 'sawtooth', 0.06, 0.3); return; }
    const m = Math.floor(meters());
    if (Math.floor(m / 250) > mark) { mark = Math.floor(m / 250); if (!note && !D) tell(PLACES[(mark - 1) % PLACES.length], 1.6); }
    if (!D) belts();
    if (note && (note.t -= dt) <= 0) note = null;
    hud(total() + '점', (D ? D.name + ' ' + Math.min(m, goal) + '/' + goal + 'm' : m + 'm') + '  코인 x' + mult() + (Object.keys(buff).length ? '\n' + Object.keys(buff).map(k => POWER[k][0] + ' ' + Math.ceil(buff[k])).join('  ') : ''));
  }
  function startFever() {
    juice = 0; fever = 7; did.fever++; tell('피버 타임!!', 1.6); beep(500, 0.5, 'triangle', 0.09, 2.5);
    for (const q of things) if (SIZE[q.k]) { q.k = 'coin'; q.w = q.h = 18; q.r = q.land = 0; q.air = false; q.up = Math.min(q.up, 110); }
    things = things.filter(q => q.k !== 'pit' && q.k !== 'loon'); gap = Math.min(gap, 0.1);
  }
  function arrive() {
    fin = 0.01; safe = 9; note = card = null; beep(520, 0.5, 'triangle', 0.1, 2); pts += Math.floor(left) * 20;
    if (D.race && rival < goal) { pts += 500; tell('이겼다! +500', 2); } else tell(D.race ? '금방가가 먼저!' : D.bus ? '탔다!' : D.empty ? '1등이다!' : '세이프!', 2);
    if (D.boss) pop('쉿!', '#ffffff', mate.x - 12, 78); finish(true);
  }
  const total = () => Math.floor(meters()) + pts;

  // ── 그리기 도구
  const oval = (c, x, y, rx, ry, a) => { cx.fillStyle = c; cx.beginPath(); ry === undefined ? cx.arc(x, y, rx, 0, 7) : cx.ellipse(x, y, rx, ry, a || 0, 0, 7); cx.fill(); };
  const poly = (c, pts) => { cx.fillStyle = c; cx.beginPath(); pts.forEach((p, i) => i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1])); cx.fill(); };
  const limb = (c, w, pts) => { cx.strokeStyle = c; cx.lineWidth = w; cx.lineCap = cx.lineJoin = 'round'; cx.beginPath(); pts.forEach((p, i) => i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1])); cx.stroke(); };
  const sign = (s, x, y, px, c) => { cx.fillStyle = c; cx.font = px + "px 'Do Hyeon',sans-serif"; cx.textAlign = 'center'; cx.fillText(s, x, y); };
  const mod = (a, n) => ((a % n) + n) % n;
  // 되풀이해 그리는 우리 반 얼굴은 한 번만 그려 둔다. s는 배율
  const faces = {};
  function mug(who, look, s, x, y) {
    const key = who + ',' + look + ',' + s, r = 36 * s;
    if (!faces[key]) { const c = faces[key] = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = Math.ceil(r * 4); g.scale(2, 2); castHead(g, CAST[who], r, r, s, look); }
    cx.drawImage(faces[key], x - r, y - r, r * 2, r * 2);
  }

  // ── 동네. 가까운 건물 한 채씩: 1주차 상가 거리, 2주차 시장 골목, 3주차 언덕 마을, 4주차 학원가. 무한 달리기에서는 500m마다 바뀐다
  const SIGNS = [['분식', '#e8552f'], ['문구', '#2f8f6b'], ['약국', '#2f6fd0'], ['빵집', '#c9822b'], ['만화방', '#8a4fbf'], ['꽃집', '#d64f86'], ['편의점', '#2a8c9e']];
  const STALLS = [['어묵', '#d9662b', '#f3d9a4', '#c98a4b'], ['과일', '#3f9a54', '#ff5a4d', '#ffb02e'], ['생선', '#2f6fd0', '#a9cbe6', '#6f95bd'], ['떡집', '#d64f86', '#ffffff', '#ffc2d4'], ['반찬', '#c9822b', '#e2533f', '#7fb35a'], ['신발', '#8a4fbf', '#ffd23e', '#5fb0d8'], ['이불', '#2a8c9e', '#ffd9e4', '#cfe3ff']];
  const CRAMS = [['수학', '#2f6fd0'], ['영어', '#e8552f'], ['피아노', '#33385a'], ['태권도', '#d9363e'], ['미술', '#8a4fbf']];
  const townAt = i => town >= 0 ? town : mod(Math.floor(Math.max(0, i * 118 - W) / 0.42 / 11500), 4);
  // 달리는 높이(땅에서 100까지)의 배경은 둘레 색을 섞어 가라앉힌다. 그래야 장애물과 코인이 한눈에 들어온다
  function stall(i, x, b, near, win, tone) {
    const s = STALLS[mod(i * 3, 7)], h = 104 + hash(i + 500) * 58;
    cx.fillStyle = near; cx.fillRect(x, b - h, 110, h);
    cx.fillStyle = win; cx.globalAlpha = 0.8; for (let k = 0; k < 4; k++) if (hash(i * 31 + k) > 0.4) cx.fillRect(x + 12 + k * 24, b - h + 12, 13, 14); cx.globalAlpha = 1;
    cx.fillStyle = tone('#1c1a30', 0.55); cx.fillRect(x + 5, b - 54, 100, 54); cx.fillStyle = tone('#ffe2a0', 0.62); cx.fillRect(x + 12, b - 46, 86, 20);                      // 가게 안쪽
    const goods = [tone(s[2], 0.55), tone(s[3], 0.55)]; for (let k = 0; k < 6; k++) oval(goods[k % 2], x + 18 + k * 15, b - 20, 7); cx.fillStyle = tone('#8a5f3c', 0.45); cx.fillRect(x + 9, b - 18, 92, 18);   // 좌판
    const cloth = [tone(s[1], 0.22), tone('#fff6e6', 0.22)];
    for (let k = 0; k < 10; k++) { const a = x + k * 11; cx.fillStyle = cloth[k % 2]; cx.beginPath(); cx.moveTo(a + 3, b - 76); cx.lineTo(a + 14 - (k > 8 ? 3 : 0), b - 76); cx.lineTo(a + 11, b - 58); cx.arc(a + 5.5, b - 58, 5.5, 0, Math.PI); cx.fill(); }   // 천막
    cx.fillStyle = s[1]; cx.fillRect(x + 26, b - 99, 58, 21); sign(s[0], x + 55, b - 83, 16, '#fff');
  }
  function bulbs(x, b) {   // 골목을 가로지르는 알전구
    const at = u => b - 146 + 72 * u * (1 - u); cx.strokeStyle = 'rgba(30,26,48,.6)'; cx.lineWidth = 1.6; cx.beginPath(); cx.moveTo(x, at(0)); cx.quadraticCurveTo(x + 59, at(0.5) + 18, x + 118, at(1)); cx.stroke();
    for (const u of [0.1, 0.3, 0.5, 0.7, 0.9]) { oval('rgba(255,222,130,.28)', x + 118 * u, at(u) + 5, 9); oval('#ffe9a0', x + 118 * u, at(u) + 5, 3.6); }
  }
  function house(i, x, b, near, win, tone) {
    const lift = 14 + 22 * (1 + Math.sin(i * 1.9)), h = 48 + hash(i + 500) * 20, y0 = b - lift, tx = x + 101;
    cx.fillStyle = tone('#a39c8c', 0.5); cx.fillRect(x - 1, y0, 120, lift); cx.fillStyle = 'rgba(0,0,0,.13)'; for (let q = 9; q < lift - 2; q += 13) cx.fillRect(x - 1, y0 + q, 120, 2);   // 축대
    cx.fillStyle = tone('#7a5a3c', 0.3); cx.fillRect(tx - 3, y0 - 34, 6, 34); const leaf = tone(['#5d9a56', '#7bab4e', '#cf8a45'][mod(i * 5, 3)], 0.28); for (const [a, c, r] of [[0, -46, 15], [-10, -36, 12], [10, -36, 12]]) oval(leaf, tx + a, y0 + c, r);
    cx.fillStyle = tone(['#f4e4c4', '#ead2bf', '#dde6de'][mod(i, 3)], 0.32); cx.fillRect(x + 10, y0 - h, 74, h);
    poly(tone(['#c9563b', '#3f7fa3', '#a5493f', '#5b7d5a'][mod(i * 3, 4)], 0.18), [[x, y0 - h + 4], [x + 18, y0 - h - 24], [x + 76, y0 - h - 24], [x + 94, y0 - h + 4]]);   // 지붕
    if (D && D.air === 'snow') { poly('rgba(255,255,255,.85)', [[x + 10, y0 - h - 12], [x + 18, y0 - h - 25], [x + 76, y0 - h - 25], [x + 84, y0 - h - 12], [x + 62, y0 - h - 16], [x + 34, y0 - h - 11]]); oval('rgba(255,255,255,.8)', tx, y0 - 57, 12, 5); }
    cx.fillStyle = win; cx.fillRect(x + 18, y0 - h + 14, 17, 15); cx.fillRect(x + 58, y0 - h + 14, 17, 15); cx.fillStyle = tone('#7b5138', 0.25); cx.fillRect(x + 39, y0 - 27, 15, 27);
  }
  function cram(i, x, b, near, win, tone) {   // 층마다 학원 간판, 저녁이라 불이 다 켜져 있다
    const n = 2 + Math.floor(hash(i + 500) * 2.4), h = n * 43 + 108; cx.fillStyle = near; cx.fillRect(x, b - h, 110, h);
    for (let f = 0; f < n; f++) {
      const s = CRAMS[mod(i * 2 + f * 3, 5)], yy = b - 123 - f * 43; cx.fillStyle = tone(s[1], 0.14); cx.fillRect(x + 6, yy, 98, 20); sign(s[0], x + 55, yy + 16, 17, '#fff');
      cx.fillStyle = win; cx.globalAlpha = 0.8; for (let k = 0; k < 3; k++) if (hash(i * 13 + f * 5 + k) > 0.2) cx.fillRect(x + 11 + k * 31, yy + 24, 26, 14); cx.globalAlpha = 1;
    }
    cx.fillStyle = tone('#ffe2a0', 0.6); cx.fillRect(x + 10, b - 66, 28, 46); cx.fillRect(x + 42, b - 66, 28, 46); cx.fillStyle = tone('#1c1a30', 0.6); cx.fillRect(x + 78, b - 66, 22, 66);
  }
  function hills(b, col, win) {   // 언덕 마을의 먼 배경은 높은 건물 대신 언덕과 작은 집
    const off = dist * 0.12, top = u => b - 128 - 54 * Math.sin(u / 170) - 26 * Math.sin(u / 74 + 1); cx.fillStyle = col; cx.beginPath(); cx.moveTo(-20, b);
    for (let x = -20; x < W + 45; x += 22) cx.lineTo(x, top(x + off)); cx.lineTo(W + 45, b); cx.fill();
    for (let i = Math.floor(off / 47) - 1; i * 47 - off < W + 20; i++) { const x = i * 47 - off, yy = top(i * 47) - 4 + hash(i) * 40; cx.fillStyle = col; cx.fillRect(x - 11, yy - 12, 22, 16); poly(col, [[x - 15, yy - 11], [x, yy - 24], [x + 15, yy - 11]]); cx.fillStyle = win; cx.globalAlpha = 0.5; cx.fillRect(x - 5, yy - 8, 5, 5); cx.globalAlpha = 1; }
  }
  function skyline(par, base, col, win, near, pal) {
    const step = near ? 118 : 74, off = dist * par, i0 = Math.floor(off / step), lamps = [], tone = (c, f) => css(mix(hex(c), pal[3], f));
    for (let i = i0 - 1; i < i0 + W / step + 2; i++) {
      const x = i * step - off, r = hash(i + (near ? 500 : 0)), h = near ? 110 + r * 90 : 170 + r * 170, kind = near ? townAt(i) : 0;
      if (kind) { [0, stall, house, cram][kind](i, x, base, col, win, tone); if (kind === 1) lamps.push(x); continue; }
      const w = near ? step - 8 : step + 2;
      cx.fillStyle = col; cx.fillRect(x, base - h, w, h);
      cx.fillStyle = win; 
      const gx = near ? 24 : 18, gy = near ? 28 : 24;
      cx.globalAlpha = near ? 0.85 : 0.4;
      for (let wy = base - h + 14; wy < base - (near ? 66 : 20); wy += gy)
        for (let wx = x + 11; wx < x + w - 14; wx += gx)
          if (hash(i * 31 + wx - x + wy - base + 9) > 0.42) cx.fillRect(wx, wy, near ? 12 : 8, near ? 14 : 10);
      cx.globalAlpha = 1;
      if (near) {
        const s = SIGNS[(((i * 3) % 7) + 7) % 7];
        cx.fillStyle = s[1]; cx.fillRect(x + 6, base - 56, w - 12, 22);
        cx.fillStyle = '#fff'; cx.font = "17px 'Do Hyeon',sans-serif"; cx.textAlign = 'center'; cx.fillText(s[0], x + w / 2, base - 39);
        cx.fillStyle = win; cx.globalAlpha = 0.9; cx.fillRect(x + 12, base - 30, w - 54, 24); cx.fillRect(x + w - 34, base - 30, 20, 30); cx.globalAlpha = 1;
      }
    }
    for (const x of lamps) bulbs(x, base);
  }

  // ── 사람. 관절 자리를 달리는 자세와 미끄러지는 자세 사이에서 섞어 그린다
  // a 걸음, air 공중, k 미끄러짐 0~1, lift 위아래 속도, fit 옷(RUN_FITS의 줄), legs 바지, head 딴 사람의 머리, band 머리띠, stand 서 있기, wave 손 흔들기, bag 손가방
  function figure({ a = 0, air, k = 0, lift = 0, fit, legs = ['#26305c', '#35427a'], head: face, band, stand, wave, bag }) {
    const bob = air || stand ? 0 : Math.abs(Math.sin(a)) * 2 * (1 - k);
    const mixP = (p, q) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
    const hip = mixP([-1, -20 - bob], [-1, -8]), neck = mixP([air ? 1 : stand ? 0 : 3, -36 - bob], [-14, -17]), head = mixP([air ? 3 : stand ? 1 : 5, -51 - bob], [-19, -21]);
    const shake2 = Math.sin(t * 60) * 0.7 * k;                       // 바닥을 긁는 잔떨림
    const leg = (ph, c, far) => {
      const s = stand ? (ph ? -0.3 : 0.3) : air ? (ph ? -0.9 : 0.8) : Math.sin(a + ph), l = stand ? 0 : air ? 0.7 : Math.max(0, Math.cos(a + ph));
      const knee = mixP([s * 8 + 2, -10 - l * 3], far ? [9, -15] : [12, -7]), foot = mixP([s * 13 - l * 5, -2 - l * 9], far ? [15, -3] : [26, -4 + shake2]);
      limb(c, 7, [hip, knee, foot]); const toe = mixP([5, 0], far ? [5, 0] : [2, -6]); limb('#fff', 6, [foot, [foot[0] + toe[0], foot[1] + toe[1]]]);
    };
    const arm = (ph, far) => {
      const s = air ? 1 : stand ? 0.1 : Math.sin(a + ph), sh = [neck[0] - (1 - k), neck[1] + 3];
      if (wave && !far) return limb(fit[3], 6, [sh, [sh[0] + 9, sh[1] - 7], [sh[0] + 11 + Math.sin(t * 11 + wave) * 5, sh[1] - 20]]);
      const hand = mixP([-s * 7 + 8, -27 - s * 5 - bob], far ? [4, -22 + shake2] : [-24, -2]);
      if (bag && far) { cx.fillStyle = '#7a4b2a'; cx.fillRect(hand[0] - 8, hand[1] + 2, 17, 12); cx.fillStyle = '#ffd23e'; cx.fillRect(hand[0] - 1, hand[1] + 5, 4, 3); }
      limb(fit[3], 6, [sh, mixP([-s * 7, -26 - bob], far ? [-6, -21] : [-22, -10]), hand]);
    };
    leg(Math.PI, legs[0], true); arm(0, true);
    const dx = neck[0] - hip[0], dy = neck[1] - hip[1], n = Math.hypot(dx, dy) || 1, off = 10 - k * 4, bx = dy / n * off, by = -dx / n * off;
    if (fit[4]) limb(fit[4], 12 - k * 2, [[hip[0] + bx + dx * 0.25, hip[1] + by + dy * 0.25], [neck[0] + bx, neck[1] + by + 1]]);
    limb(fit[2], 15 - k * 2, [[hip[0] + dx * 0.15, hip[1] + dy * 0.15], [neck[0], neck[1] + 2]]);
    leg(0, legs[1], false); arm(Math.PI, false);
    cx.save(); cx.translate(head[0], head[1]); cx.rotate(-0.42 * k);
    const sw = air ? clamp(lift / 90, -7, 7) : Math.sin(a * 2) * 3 * (1 - k) + Math.sin(t * 40) * 1.5 * k;
    if (face) face(sw); else {
      limb(fit[5], 7, [mixP([-9, -4], [-8, -3]), mixP([-17, -2 + sw * 0.4], [-18, -5 + sw * 0.5]), mixP([-23, 5 + sw], [-28, -3 + sw])]);
      skull('#ffdcc2', fit[5]);
      if (k > 0.5 || air) oval('#c2504f', 7, 5, 1.8);
    }
    if (band >= 0) headband(RUN_BELTS[band], sw);
    cx.restore();
  }
  function skull(skin, hair) {
    cx.fillStyle = skin; cx.beginPath(); cx.arc(0, 0, 10, 0, 7); cx.fill();
    cx.fillStyle = hair; cx.beginPath(); cx.arc(-2, -2, 11, Math.PI * 0.72, Math.PI * 1.86); cx.closePath(); cx.fill();
    cx.fillStyle = '#26203a'; cx.beginPath(); cx.arc(5, 1, 1.7, 0, 7); cx.fill();
  }
  function headband(b, sw) {   // 뒤로 두 가닥이 날린다. 품띠는 두 색
    const two = b[3] || b[1], round = [[8.5, -6], [-1, -8.5], [-11, -5]], a = [[-11, -5], [-19, -6 + sw * 0.6], [-26, -3 + sw]], c = [[-11, -5], [-17, -1 + sw * 0.6], [-22, 4 + sw]];
    for (const p of [round, a, c]) limb('#14264f', 6, p); limb(b[1], 3.6, a); limb(two, 3.6, c); limb(b[1], 4, round); if (b[3]) limb(two, 4, [round[1], round[2]]);
  }
  function runner(gy) {
    const sq = squash > 0 ? 0.92 : 1, up = board();
    if (up && up.gone) return;
    cx.save(); cx.translate(PX, gy - y); if (up) { cx.translate(up.x, up.y); cx.scale(up.s, up.s); } cx.scale(zoom / sq, zoom * sq);
    if (safe && !fin && !dying && Math.floor(t * 14) % 2) cx.globalAlpha = 0.35;
    if (gliding()) umbrella();
    figure({ a: t * speed * 0.052, air: !on || !!up && up.air, k: low, lift: vy, fit: FIT, band, stand: fin > 0.3 && (D.bus || D.empty) });
    cx.restore();
    if (fast()) { cx.strokeStyle = 'rgba(255,255,255,.75)'; cx.lineWidth = 3; for (let i = 0; i < 4; i++) { const ly = gy - y - 8 - i * 14, lx = PX - 26 - (t * 700 + i * 37) % 40; cx.beginPath(); cx.moveTo(lx, ly); cx.lineTo(lx - 26, ly); cx.stroke(); } }
  }
  function umbrella() {
    limb('#7a4b2a', 3, [[9, -30], [7, -78]]); const R = 34, py = -72;
    for (let i = 0; i < 4; i++) { cx.fillStyle = i % 2 ? '#fff6e6' : '#ff5f7e'; cx.beginPath(); cx.moveTo(7, py - 22); cx.lineTo(7 - R + i * R / 2, py); cx.quadraticCurveTo(7 - R + (i + 0.5) * R / 2, py - 8, 7 - R + (i + 1) * R / 2, py); cx.closePath(); cx.fill(); }
    cx.fillStyle = '#ff5f7e'; cx.beginPath(); cx.moveTo(7 - R, py); cx.quadraticCurveTo(7 - R * 0.8, py - 25, 7, py - 27); cx.quadraticCurveTo(7 - R * 0.35, py - 14, 7 - R / 2, py); cx.quadraticCurveTo(7 - R * 0.75, py - 8, 7 - R, py); cx.fill(); limb('#7a4b2a', 3, [[7, py - 26], [7, py - 31]]);
  }
  // 딴 사람의 머리(옆모습)
  const capHead = () => { const c = CAST[3]; limb(CAST_HAIR[c.hc], 6, [[-8, 1], [-10, 5]]); skull('#ffdcc2', CAST_HAIR[c.hc]); limb('#c2504f', 2, [[4, 5], [8, 4]]); cx.fillStyle = castTint(c, 0.25); cx.beginPath(); cx.arc(-1, -4, 11, Math.PI, 0); cx.fill(); limb(castTint(c, 0.45), 4, [[6, -4], [15, -3]]); };
  const oldHead = sw => { skull('#f3cda9', '#f3cda9'); cx.fillStyle = '#d4d8e4'; cx.beginPath(); cx.arc(-3, 1, 10, Math.PI * 0.62, Math.PI * 1.3); cx.fill(); limb('#d4d8e4', 2.4, [[-4, -10], [1, -12 - sw * 0.3], [5, -11 + sw * 0.3]]); limb('#e8ebf3', 3.4, [[4, 5.5], [9, 6]]); cx.strokeStyle = '#26203a'; cx.lineWidth = 1.6; cx.beginPath(); cx.arc(5.5, 1, 3.6, 0, 7); cx.moveTo(2, 0.5); cx.lineTo(-6, -0.5); cx.stroke(); };
  const PAL_FIT = [0, '', CAST[3].col, castTint(CAST[3], 0.22), '#3f7fc4'], SUIT = [0, '', '#46557f', '#374469', ''];
  function mates(gy) {
    if (!mate) return; const B = mate, a = t * speed * 0.052;
    if (D.race) {   // 뒤쪽 줄에서 반투명으로 함께 뛴다
      if (rival > goal + 30 || B.x < -40 || B.x > W + 40) return;
      cx.save(); cx.translate(B.x, gy - 7 - B.y); cx.globalAlpha = 0.72; figure({ a, air: B.y > 3, k: B.duck ? 0.75 : 0, fit: PAL_FIT, head: capHead }); cx.restore(); return;
    }
    const u = B.trip ? Math.sin(Math.min(1, (0.75 - B.trip) / 0.6) * Math.PI) : 0;   // 걸리면 앞으로 기우뚱했다가 돌아온다
    oval('rgba(0,0,0,.18)', B.x, gy + 1, Math.max(8, 17 - B.y * 0.06), 4);
    cx.save(); cx.translate(B.x, gy - 2 - B.y - u * 10); cx.rotate(u * 0.75); cx.scale(1.12, 1.12);
    figure({ a: a * (u ? 1.8 : 1), air: B.y > 3, k: B.duck ? 0.75 : 0, fit: SUIT, legs: ['#2c3654', '#374469'], head: oldHead, bag: true }); cx.restore();
  }

  // ── 길 위의 것들
  function puppy(x, b, o) {   // 왼쪽을 보고 뛴다. 만나면 앉아서 꼬리를 흔든다
    const C = '#eda95a', E = '#b9713a', q = t * 24, sit = o.pet, up = sit ? 0 : Math.abs(Math.sin(q)) * 3; b -= up;
    limb(E, 5, [[x + 38, b - 19], [x + 45, b - 27 + Math.sin(t * 30) * 4]]);
    for (const [lx, ph] of [[14, 0], [19, 1.6], [32, 3.1], [37, 4.7]]) { const s = sit ? 0 : Math.sin(q + ph) * 8; limb(ph > 1 && ph < 4 ? E : C, 5, [[x + lx, b - 13], [x + lx + s, b - 2 + up]]); }
    limb(C, 16, [[x + 15, b - 17], [x + 34, b - 16]]); limb('#fff4e2', 7, [[x + 17, b - 11], [x + 30, b - 11]]); limb('#e5383b', 4, [[x + 14, b - 24], [x + 17, b - 12]]);
    oval(C, x + 9, b - 24, 10); oval('#fff4e2', x + 2, b - 21, 6, 5); oval('#26203a', x - 3, b - 23, 2.4); oval('#26203a', x + 6, b - 27, 1.8); oval(E, x + 15, b - 25, 4.5, 8, 0.25); if (!sit) limb('#ff7f9c', 3, [[x + 2, b - 17], [x + 3, b - 13]]);
    if (sit) for (let i = 0; i < 2; i++) { cx.fillStyle = '#ff6b8a'; cx.font = "17px 'Do Hyeon',sans-serif"; cx.textAlign = 'center'; cx.fillText('♥', x + 6 + i * 16, b - 40 - i * 9 - Math.sin(t * 9 + i) * 3); }
  }
  function boxes(x, b) {
    [[0, 42, '#d9a566'], [2, 38, '#e3b377'], [-1, 41, '#d09a58']].forEach(([dx, w, c], i) => {
      const yy = b - 26 * (i + 1); cx.fillStyle = c; cx.fillRect(x + dx, yy, w, 26); cx.fillStyle = 'rgba(90,50,10,.22)'; cx.fillRect(x + dx, yy + 23, w, 3); cx.fillRect(x + dx + w - 6, yy, 6, 26); cx.fillStyle = '#f7e6c4'; cx.fillRect(x + dx + w / 2 - 4, yy, 8, 26);
      if (i !== 1) return; cx.fillStyle = '#fff'; cx.fillRect(x + 6, yy + 4, 30, 17); sign('택배', x + 21, yy + 17, 14, '#c0392b');
    });
  }
  function laundry(o, gy) {   // 자락이 닿는 높이가 모두 같아야 밑으로 지나는 것으로 읽힌다
    const x = o.x, top = gy - o.up - o.h, bot = gy - o.up - 2, n = Math.max(3, Math.round((o.w - 12) / 42)), step = (o.w - 16) / n;
    for (const p of [x + 3, x + o.w - 3]) limb('#8b93a8', 5, [[p, gy - 1], [p, top - 8]]);
    cx.strokeStyle = '#3a3550'; cx.lineWidth = 2.4; cx.beginPath(); cx.moveTo(x + 3, top - 4); cx.quadraticCurveTo(x + o.w / 2, top + 8, x + o.w - 3, top - 4); cx.stroke();
    for (let i = 0; i < n; i++) {
      const m = x + 8 + (i + 0.5) * step, w = Math.min(38, step - 4), sway = Math.sin(t * 5 + i) * 2.5, a = m - w / 2, z = m + w / 2, k = i % 4, c = ['#ff7f9c', '#ffffff', '#5f8fe0', '#ffd23e'][k];
      if (k === 1) {   // 수건
        poly(c, [[a, top + 2], [z, top + 2], [z + sway, bot], [a + sway, bot]]);
        cx.fillStyle = '#7fc4e8'; cx.fillRect(a + 2 + sway * 0.7, bot - 14, w - 4, 5);
      } else if (k === 2) poly(c, [[a + 3, top + 2], [z - 3, top + 2], [z + sway, bot], [m + 3 + sway, bot], [m, top + 24], [m - 3 + sway, bot], [a + sway, bot]]);   // 바지
      else {   // 윗옷 둘
        poly(c, [[a + 6, top + 2], [z - 6, top + 2], [z + 3, top + 16], [z - 4, top + 21], [z - 6 + sway, bot], [a + 6 + sway, bot], [a + 4, top + 21], [a - 3, top + 16]]);
        if (k) { cx.fillStyle = '#e8952e'; cx.fillRect(a + 7 + sway * 0.6, top + 32, w - 14, 5); } else oval('#fff', m + sway * 0.5, top + 30, 6);
      }
      cx.fillStyle = '#e5383b'; for (const p of [a + 7, z - 7]) cx.fillRect(p - 1.5, top - 3, 3, 8);   // 집게
    }
  }
  function mattress(o, gy) {
    const u = o.used ? Math.max(0, 1 - (t - o.used) * 4) : 0, h = 18 - u * 10, x = o.x - u * 4, w = o.w + u * 8;
    cx.fillStyle = '#5b9fe0'; rr(x, gy - h, w, h, 6); cx.fill(); cx.fillStyle = '#ffffff'; rr(x, gy - h, w, h * 0.55, 6); cx.fill(); cx.fillStyle = '#9fcbf5'; for (let i = 0; i < 6; i++) cx.fillRect(x + 8 + i * (w - 16) / 5.6, gy - h, 4, h * 0.5);
    if (!o.used) for (let i = 0; i < 2; i++) { const p = (t * 1.6 + i * 0.5) % 1, yy = gy - 30 - p * 26, mx = o.x + o.w / 2; cx.globalAlpha = Math.min(1, 2.2 - p * 2.2); for (const [c, lw] of [['#14264f', 9], ['#ffd23e', 5]]) limb(c, lw, [[mx - 13, yy + 9], [mx, yy - 3], [mx + 13, yy + 9]]); cx.globalAlpha = 1; }   // 밟으면 위로 간다
  }
  function balloon(o, gy) {
    if (o.used) return; const r = o.w / 2, x = o.x + r, yy = gy - o.up + r + Math.sin(t * 5 + o.c * 2) * 1.5, c = RUN_LOONS[o.c % 3];
    limb('rgba(255,255,255,.7)', 1.6, [[x, yy + r], [x + 3, yy + r + 12], [x - 2, yy + r + 24]]); poly(c, [[x - 5, yy + r + 5], [x + 5, yy + r + 5], [x, yy + r - 3]]);
    oval(c, x, yy, r, r + 1); oval('rgba(255,255,255,.65)', x - r * 0.38, yy - r * 0.42, r * 0.18, r * 0.3, 0.5); oval('#26203a', x - 8, yy + 2, 2.4); oval('#26203a', x + 8, yy + 2, 2.4); limb('#26203a', 2, [[x - 5, yy + 9], [x, yy + 11.5], [x + 5, yy + 9]]);
  }
  function soccer(x, y, a) { oval('#1d2238', x, y, 13); oval('#ffffff', x, y, 11.4); cx.save(); cx.translate(x, y); cx.rotate(a); oval('#1d2238', 0, 0, 4); for (let i = 0; i < 5; i++) { cx.rotate(1.2566); cx.fillStyle = '#1d2238'; cx.fillRect(7.6, -2.6, 3.6, 5.2); limb('#1d2238', 1.4, [[4, 0], [8, 0]]); } cx.restore(); }
  function shoebag(x, y, a) {   // (x, y)가 한가운데
    cx.save(); cx.translate(x, y); cx.rotate(a); limb('#8a3f8f', 2.6, [[-7, -9], [-4, -19], [5, -19], [7, -9]]);
    poly('#d65fd0', [[-9, -11], [9, -11], [15, 4], [14, 14], [-14, 14], [-15, 4]]); cx.fillStyle = '#8a3f8f'; cx.fillRect(-10, -12, 20, 5); poly('#ffffff', [[-9, 9], [-9, 2], [-3, 2], [1, 5], [8, 6], [9, 9]]); cx.fillStyle = '#ff9f2e'; cx.fillRect(-9, 8, 18, 3); cx.restore();
  }
  // 버스에서 떨어지는 동안: 떨어질 자리의 그림자가 먼저 보이고, 물건은 버스 창에서 포물선으로 난다
  function falling(o, gy) {
    const f = clamp(1 - (eta(o) - o.land) / FLY, 0, 1); if (f <= 0) return;
    const sx = Math.min(o.x + o.w / 2, W - 16), to = PX + o.land * speed * (1 + o.r), from = bus ? [bus.x + 60, gy + 74] : [W + 40, gy + 80], x = from[0] + (to - from[0]) * f, yy = from[1] + (gy - 14 - from[1]) * f - 520 * f * (1 - f);
    oval('rgba(20,16,40,' + (0.2 + f * 0.28) + ')', sx, gy + 2, 9 + f * 13, 3 + f * 3); cx.strokeStyle = 'rgba(229,56,59,' + (0.35 + 0.5 * Math.abs(Math.sin(t * 14))) + ')'; cx.lineWidth = 2.4; cx.beginPath(); cx.ellipse(sx, gy + 2, 25 - f * 2, 8, 0, 0, 7); cx.stroke();
    if (o.k === 'ball') soccer(x, yy, -f * 7); else shoebag(x, yy, f * 9);
  }
  function thing(o, gy) {
    const x = o.x, b = gy - o.up;
    if (o.air) return falling(o, gy);
    const cone = (x) => {
      cx.fillStyle = '#e8552f'; cx.beginPath(); cx.moveTo(x + 9, b - 30); cx.lineTo(x + 15, b - 30); cx.lineTo(x + 21, b - 3); cx.lineTo(x + 3, b - 3); cx.fill();
      cx.fillStyle = '#fff'; cx.beginPath(); cx.moveTo(x + 7.4, b - 21); cx.lineTo(x + 16.6, b - 21); cx.lineTo(x + 18.6, b - 13); cx.lineTo(x + 5.4, b - 13); cx.fill();
      cx.fillStyle = '#b83c1c'; cx.fillRect(x, b - 4, 24, 4);
    };
    if (o.k === 'cone') cone(x);
    else if (o.k === 'cones') { cone(x); cone(x + 28); }
    else if (o.k === 'puddle') {
      cx.fillStyle = '#4fa3d8'; cx.beginPath(); cx.ellipse(x + 37, b + 5, 37, 7, 0, 0, 7); cx.fill();
      cx.fillStyle = '#c4e6f7'; cx.beginPath(); cx.ellipse(x + 26, b + 3, 13, 2, 0, 0, 7); cx.fill();
    } else if (o.k === 'board') {
      cx.fillStyle = '#7a4b2a'; cx.fillRect(x + 2, b - 50, 30, 47); cx.fillRect(x, b - 5, 6, 5); cx.fillRect(x + 28, b - 5, 6, 5);
      cx.fillStyle = '#fff4d6'; cx.fillRect(x + 5, b - 47, 24, 38);
      cx.fillStyle = '#d9363e'; cx.font = "15px 'Do Hyeon',sans-serif"; cx.textAlign = 'center'; cx.fillText('세일', x + 17, b - 24);
    } else if (o.k === 'scooter') {
      cx.strokeStyle = '#22c08a'; cx.lineWidth = 6; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(x + 9, b - 9); cx.lineTo(x + 50, b - 10); cx.lineTo(x + 56, b - 22); cx.stroke();
      cx.fillStyle = '#1d2238'; for (const wx of [8, 50]) { cx.beginPath(); cx.arc(x + wx, b - 7, 7, 0, 7); cx.fill(); }
      cx.fillStyle = '#fff'; for (const wx of [8, 50]) { cx.beginPath(); cx.arc(x + wx, b - 7, 2.5, 0, 7); cx.fill(); }
      cx.strokeStyle = '#1d2238'; cx.lineWidth = 5; cx.beginPath(); cx.moveTo(x + 50, b - 25); cx.lineTo(x + 61, b - 20); cx.stroke();
    } else if (o.k === 'bird') {
      const f = Math.sin(t * 18) * 9;
      cx.fillStyle = '#e9ecf5'; cx.strokeStyle = '#39405f'; cx.lineWidth = 2;
      cx.beginPath(); cx.ellipse(x + 15, b - 9, 12, 7, 0, 0, 7); cx.fill(); cx.stroke();
      cx.beginPath(); cx.arc(x + 4, b - 13, 5, 0, 7); cx.fill(); cx.stroke();
      cx.fillStyle = '#9aa5c9'; cx.beginPath(); cx.moveTo(x + 10, b - 11); cx.lineTo(x + 19, b - 13 - f); cx.lineTo(x + 23, b - 10); cx.closePath(); cx.fill(); cx.stroke();
      cx.fillStyle = '#e8552f'; cx.fillRect(x - 5, b - 13, 5, 3);
    } else if (o.k === 'banner') {
      const top = b - 250, w = o.w; cx.strokeStyle = '#1d2238'; cx.lineWidth = 3; for (const q of [6, w - 6]) { cx.beginPath(); cx.moveTo(x + q, top - 400); cx.lineTo(x + q, b - 66); cx.stroke(); }
      cx.fillStyle = '#d9363e'; cx.fillRect(x, b - 70, w, 70); cx.fillStyle = '#ffd23e'; cx.fillRect(x, b - 9, w, 9);
      cx.fillStyle = '#fff'; cx.font = "17px 'Do Hyeon',sans-serif"; cx.textAlign = 'center'; cx.fillText('머리', x + w / 2, b - 44); cx.fillText('조심', x + w / 2, b - 24);
    } else if (o.k === 'pit') {
      cx.fillStyle = '#171a2c'; cx.fillRect(x, gy - 6, o.w, 62); cx.fillStyle = '#2b2f4a'; cx.fillRect(x, gy - 6, o.w, 12);
      for (const e of [x - 9, x + o.w + 1]) { cx.fillStyle = '#ffd23e'; cx.fillRect(e, gy - 6, 8, 62); cx.fillStyle = '#1d2238'; for (let i = 0; i < 4; i++) cx.fillRect(e, gy + i * 16, 8, 7); }
    } else if (o.k === 'roof') {
      const yy = gy - o.up; cx.fillStyle = 'rgba(20,38,79,.5)'; for (let q = 14; q < o.w; q += 92) cx.fillRect(x + q, yy + 8, 6, o.up - 8);
      cx.fillStyle = '#2f6fd0'; rr(x, yy, o.w, 16, 5); cx.fill(); cx.fillStyle = '#8fc0ff'; cx.fillRect(x + 4, yy, o.w - 8, 4);
      cx.fillStyle = '#fff'; cx.font = "12px 'Do Hyeon',sans-serif"; cx.textAlign = 'left'; cx.fillText('버스 정류장', x + 12, yy + 13);
    } else if (o.k === 'coin') {
      const q = Math.abs(Math.cos(t * 4 + o.id * 0.3)) * 0.75 + 0.25; cx.fillStyle = '#c98a12'; cx.beginPath(); cx.ellipse(x + 9, b - 9, 9 * q, 9, 0, 0, 7); cx.fill();
      cx.fillStyle = '#ffd23e'; cx.beginPath(); cx.ellipse(x + 9, b - 9.6, 7 * q, 7, 0, 0, 7); cx.fill(); cx.fillStyle = '#fff3b8'; cx.fillRect(x + 9 - 1.5 * q, b - 14, 3 * q, 8);
    } else if (o.k === 'gem') {
      const by = b - 14 + Math.sin(t * 5) * 2; cx.fillStyle = 'rgba(255,240,170,.45)'; cx.beginPath(); cx.arc(x + 14, by, 19 + Math.sin(t * 8) * 2, 0, 7); cx.fill();
      cx.fillStyle = '#c94f1c'; cx.beginPath(); cx.arc(x + 14, by, 15, 0, 7); cx.fill(); cx.fillStyle = '#ff9f2e'; cx.beginPath(); cx.arc(x + 14, by, 12, 0, 7); cx.fill();
      cx.fillStyle = '#fff'; cx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * 0.628 - 1.57, q = i % 2 ? 3.6 : 8; cx.lineTo(x + 14 + Math.cos(a) * q, by + Math.sin(a) * q); } cx.closePath(); cx.fill();
    } else if (o.k === 'dog') puppy(x, b, o);
    else if (o.k === 'tower') boxes(x, b);
    else if (o.k === 'wash') laundry(o, gy);
    else if (o.k === 'mat') mattress(o, gy);
    else if (o.k === 'loon') balloon(o, gy);
    else if (o.k === 'melon') {
      cx.save(); cx.translate(x + 19, b - 18); cx.rotate(-x / 18); oval('#2f8f46', 0, 0, 19); cx.strokeStyle = '#17512a'; cx.lineWidth = 3.4; for (const q of [4, 12.5]) { cx.beginPath(); cx.ellipse(0, 0, q, 18, 0, 0, 7); cx.stroke(); } limb('#8a6a3a', 3.4, [[0, -18], [2, -23]]); cx.restore(); oval('rgba(255,255,255,.35)', x + 12, b - 27, 5, 3, -0.5);
    } else if (o.k === 'ball') { oval('rgba(20,16,40,.3)', x + 12, gy + 2, Math.max(6, 13 - o.up * 0.045), 3.4); soccer(x + 12, b - 12, -x * 0.07); }
    else if (o.k === 'bag') { oval('rgba(20,16,40,.28)', x + 16, gy + 1, 19, 4); shoebag(x + 16, b - 14, 0); }
    else item(o.k, x + 15, b - 15 + Math.sin(t * 5) * 2);
  }
  // 신호등은 4주차의 알람시계다
  function item(k, x, y, s) {
    if (k === 'clock' && bus) k = 'light';
    cx.save(); cx.translate(x, y); cx.scale(s || 1, s || 1); cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(0, 0, 19, 0, 7); cx.fill(); cx.strokeStyle = k === 'clock' || k === 'light' ? '#d9363e' : '#d64f86'; cx.lineWidth = 3; cx.stroke(); cx.lineCap = 'round';
    if (k === 'clock') { cx.fillStyle = '#d9363e'; cx.beginPath(); cx.arc(0, 1, 11, 0, 7); cx.fill(); cx.beginPath(); cx.arc(-8, -9, 4, 0, 7); cx.arc(8, -9, 4, 0, 7); cx.fill(); cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(0, 1, 8, 0, 7); cx.fill(); cx.strokeStyle = '#14264f'; cx.lineWidth = 2.2; cx.beginPath(); cx.moveTo(0, -4); cx.lineTo(0, 1); cx.lineTo(4, 3); cx.stroke(); }
    else if (k === 'light') { cx.fillStyle = '#23283f'; rr(-7, -14, 14, 28, 5); cx.fill(); oval('#ff3b30', 0, -8, 5.4); oval('rgba(255,120,110,.55)', -1.5, -9.5, 2); oval('#5a5330', 0, 1, 3.4); oval('#28503a', 0, 9, 3.4); }
    else if (k === 'magnet') { cx.strokeStyle = '#d9363e'; cx.lineWidth = 6; cx.lineCap = 'butt'; cx.beginPath(); cx.arc(0, -1, 7.5, Math.PI, 0, true); cx.moveTo(-7.5, -1); cx.lineTo(-7.5, -8); cx.moveTo(7.5, -1); cx.lineTo(7.5, -8); cx.stroke(); cx.fillStyle = '#9aa7bd'; cx.fillRect(-10.5, -11, 6, 4); cx.fillRect(4.5, -11, 6, 4); }
    else if (k === 'giant') { cx.translate(-10, -11); cx.fillStyle = '#e6b98a'; cx.beginPath(); cx.moveTo(2, 3); cx.lineTo(18, 3); cx.lineTo(15, 24); cx.lineTo(5, 24); cx.fill(); cx.fillStyle = '#4a2b22'; for (const q of [[7, 21], [11, 21], [13, 17], [8.5, 17]]) { cx.beginPath(); cx.arc(q[0], q[1], 2, 0, 7); cx.fill(); } cx.fillStyle = '#d64f86'; cx.fillRect(0, 1, 20, 4); cx.fillRect(10, -5, 3.5, 8); }
    else if (k === 'dash') { cx.fillStyle = '#ffb800'; cx.beginPath(); cx.moveTo(3, -13); cx.lineTo(-8, 3); cx.lineTo(-1, 3); cx.lineTo(-3, 13); cx.lineTo(8, -3); cx.lineTo(1, -3); cx.closePath(); cx.fill(); }
    else if (k === 'brolly') { cx.fillStyle = '#ff5f7e'; cx.beginPath(); cx.arc(0, 0, 12, Math.PI, 0); cx.fill(); cx.fillStyle = '#fff6e6'; cx.beginPath(); cx.ellipse(0, 0, 4.5, 12, 0, Math.PI, 0); cx.fill(); limb('#7a4b2a', 2.4, [[0, -13], [0, 9], [3, 12], [6, 9]]); }
    else { cx.fillStyle = '#2f8f6b'; cx.font = "20px 'Do Hyeon',sans-serif"; cx.textAlign = 'center'; cx.fillText('x2', 0, 7); }
    cx.restore();
  }

  function gate(gy) {
    const x = PX + (goal - meters()) * 23 + (D.empty ? 130 : 0); if (x > W + 260 || x < -420) return;
    cx.fillStyle = '#d98d6c'; cx.fillRect(x + 30, gy - 196, 300, 190); cx.fillStyle = '#b86a4c'; cx.fillRect(x + 22, gy - 206, 316, 14);
    cx.fillStyle = D.empty ? '#7f6a72' : '#ffeec2'; for (let a = 0; a < 5; a++) for (let b = 0; b < 2; b++) if (!(a === 2)) cx.fillRect(x + 52 + a * 54, gy - 170 + b * 62, 34, 38);
    cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(x + 180, gy - 148, 22, 0, 7); cx.fill(); cx.strokeStyle = '#14264f'; cx.lineWidth = 4; cx.stroke(); cx.lineWidth = 3; cx.beginPath(); cx.moveTo(x + 180, gy - 162); cx.lineTo(x + 180, gy - 148); cx.lineTo(x + 170, gy - 142); cx.stroke();
    cx.fillStyle = '#5b3a2a'; cx.fillRect(x + 158, gy - 70, 44, 64);
    if (!D.empty) early(x, gy);
    cx.fillStyle = '#14264f'; for (const p of [-14, 96]) cx.fillRect(x + p, gy - 128, 18, 124); cx.fillRect(x - 22, gy - 150, 144, 30);
    if (day === 4) for (const p of [14, 74]) thing({ k: 'bird', x: x + p, up: 149 }, gy);
    cx.fillStyle = '#ffd23e'; cx.font = "21px 'Do Hyeon',sans-serif"; cx.textAlign = 'center'; cx.fillText('교문', x + 50, gy - 128);
    if (D.empty) return closed(x, gy);
    for (let i = 0; i < 9; i++) { cx.fillStyle = ['#ff7eb0', '#ffe94a', '#8cc9ec'][i % 3]; const fx = x - 14 + i * 16; cx.beginPath(); cx.moveTo(fx, gy - 120); cx.lineTo(fx + 12, gy - 120); cx.lineTo(fx + 6, gy - 106); cx.fill(); }
  }
  // 먼저 온 친구들이 손을 흔든다. 그날의 도착 한마디에 나오는 것도 먼저 와 있다(비둘기는 교문 위에)
  function early(x, gy) {
    [[136, 5], [226, 3], [258, 7]].forEach(([dx, k], i) => {
      const c = CAST[(day * 3 + k + i * 5) % 16]; cx.save(); cx.translate(x + dx, gy - 5); cx.scale(-0.94, 0.94);
      figure({ stand: true, wave: i + 1, fit: [0, '', c.col, castTint(c, 0.2), i ? '#4f79c9' : '#d64f86', CAST_HAIR[c.hc]] }); cx.restore();
    });
    if (day === 8) puppy(x + 288, gy - 4, { pet: true });
    if (day === 12) thing({ k: 'melon', x: x + 282, up: 4 }, gy);
    if (day !== 9) return; const s = x + 300;   // 눈사람
    oval('#ffffff', s, gy - 14, 17); oval('#ffffff', s, gy - 38, 12); oval('#26203a', s - 4, gy - 41, 1.8); oval('#26203a', s + 4, gy - 41, 1.8);
    limb('#e8952e', 3.4, [[s - 2, gy - 36], [s - 10, gy - 35]]); limb('#d9363e', 5, [[s - 9, gy - 27], [s + 9, gy - 27]]);
  }
  // 방학 첫날: 아무도 없고, 닫힌 문에 종이 한 장
  function closed(x, gy) {
    for (let i = 0; i < 7; i++) limb('#6f7894', 4, [[x + 11 + i * 13, gy - 88], [x + 11 + i * 13, gy - 5]]);
    for (const h of [80, 16]) limb('#6f7894', 5, [[x + 4, gy - h], [x + 96, gy - h]]);
    cx.save(); cx.translate(x + 50, gy - 54); cx.rotate(-0.06 + Math.sin(t * 3) * 0.02);
    cx.fillStyle = '#fffdf2'; cx.fillRect(-36, -25, 72, 48); cx.fillStyle = 'rgba(217,54,62,.85)'; cx.fillRect(-10, -30, 20, 9);
    cx.fillStyle = '#d9363e'; cx.font = "700 36px Gaegu,'Do Hyeon',sans-serif"; cx.textAlign = 'center'; cx.fillText('방학', 0, 12); cx.restore();
  }

  // ── 4주차의 버스와 영상통화
  const roadK = gy => Math.min(1, (H - gy - 56) / 240);
  function coach(gy) {   // 왼쪽 끝이 뒤, 오른쪽으로 달린다
    if (bus.x > W + 30) return;
    const k = roadK(gy), far = (goal - meters()) * 23, stopped = fin || bus.stop > 0 || far < 40, b = gy + 62 + 92 * k, up = board(), inside = up && up.gone, open = fin ? !inside : far < 260;
    cx.save(); cx.translate(bus.x, b + (stopped ? 0 : Math.sin(t * 26) * 0.9)); cx.scale(k, k);
    oval('rgba(0,0,0,.25)', 128, 4, 136, 7);
    cx.fillStyle = '#ffc933'; rr(0, -82, 256, 72, 13); cx.fill(); cx.fillStyle = '#fff'; cx.fillRect(0, -40, 256, 17); cx.fillStyle = '#e09a12'; cx.fillRect(0, -23, 256, 5); cx.fillStyle = '#4a3c2a'; cx.fillRect(4, -14, 248, 5);
    sign('학원 버스', 52, -26, 16, '#14264f');
    // 창문. 맨 뒤 둘에는 영상통화를 건 친구와 그 짝이 보인다
    [10, 52, 146, 188].forEach((wx, i) => {
      cx.fillStyle = '#d8f0ff'; rr(wx, -75, 36, 29, 5); cx.fill(); if (i > 1) return;
      cx.save(); cx.clip(); mug(i ? (bus.pal + 7) % 16 : bus.pal, dying ? 5 : fin ? 7 : undefined, 0.62, wx + 18, -57 + Math.sin(t * 11 + i * 2)); cx.restore();
    });
    cx.fillStyle = '#d8f0ff'; rr(230, -75, 22, 40, 5); cx.fill();
    // 문. 타고 나면 유리 너머로 손을 흔든다
    cx.fillStyle = open ? '#5a4632' : '#d8f0ff'; rr(98, -75, 38, 62, 5); cx.fill();
    if (open) { cx.fillStyle = '#ffe7a3'; cx.fillRect(103, -70, 28, 40); cx.fillStyle = '#8a6a45'; cx.fillRect(103, -30, 28, 12); } else if (!inside) { cx.fillStyle = '#e09a12'; cx.fillRect(115, -75, 4, 62); }
    if (inside) { cx.save(); rr(98, -75, 38, 62, 5); cx.clip(); cx.translate(117, -18); cx.scale(0.85, 0.85); figure({ stand: true, wave: 1, fit: FIT, band }); cx.restore(); }
    // 멈춤등과 방향등
    cx.fillStyle = stopped ? '#ff2d20' : '#a3271c'; cx.fillRect(-3, -60, 7, 16); if (stopped) oval('rgba(255,60,40,.35)', 0, -52, 13);
    if ((left < 6 || fin || far < 1000) && Math.floor(t * 5) % 2) { oval('#ff9f1c', 2, -70, 6); oval('rgba(255,170,40,.4)', 2, -70, 13); }
    for (const wx of [48, 206]) { oval('#23283f', wx, -7, 15); cx.save(); cx.translate(wx, -7); cx.rotate(stopped ? 0 : t * 14); oval('#c7cede', 0, 0, 7); cx.fillStyle = '#23283f'; cx.fillRect(-7, -1.2, 14, 2.4); cx.restore(); }
    cx.restore();
    if (!stopped && !calm && Math.random() < 0.2) puff(bus.x - 4, b - 12, rnd(-90, -40), rnd(-40, -10), 'rgba(230,230,240,.8)', 0.6, 7);
  }
  // 올라타기: 폴짝 뛰어 문으로 들어간다. 아이의 자리를 얼마나 옮기는지 돌려준다
  function board() {
    if (!bus || !fin) return null; const u = clamp((fin - 0.32) / 0.42, 0, 1), k = roadK(ground());
    return { x: u * (bus.x + 117 * k - PX), y: u * (62 + 74 * k) - 210 * u * (1 - u), s: 1 - 0.14 * u, air: u > 0, gone: u >= 1 };
  }
  function busStop(gy) {
    const x = PX + (goal - meters()) * 23 + 128; if (x > W + 80 || x < -80) return;
    limb('#6f7894', 6, [[x, gy + 48], [x, gy - 96]]); oval('#2f6fd0', x, gy - 112, 27); oval('#fff', x, gy - 112, 22); cx.fillStyle = '#ffc933'; rr(x - 14, gy - 124, 28, 19, 4); cx.fill(); cx.fillStyle = '#2f6fd0'; cx.fillRect(x - 10, gy - 121, 8, 7); cx.fillRect(x + 1, gy - 121, 8, 7); oval('#23283f', x - 7, gy - 104, 3.4); oval('#23283f', x + 7, gy - 104, 3.4);
  }
  const SAYS = ['기사님 잠깐만요!', '빨리!', '다 왔어!'];
  function call() {   // 버스에 탄 친구의 영상통화. 표정이 거리를 알려 준다
    if (fin || dying > 0.5) return;
    const c = CAST[bus.pal], w = 96, h = 120, x = W - w - 14, yy = H * 0.27 + 22, m = bus.mood, look = m === 0 ? 5 : m === 2 ? 7 : c.id === 2 ? 2 : undefined;
    cx.fillStyle = '#14264f'; rr(x, yy, w, h, 15); cx.fill();
    cx.save(); rr(x + 5, yy + 5, w - 10, h - 10, 11); cx.fillStyle = ['#ffb3a8', '#ffe3a1', '#b9efc4'][m]; cx.fill(); cx.clip();
    cx.fillStyle = 'rgba(255,255,255,.55)'; for (let i = -1; i < 3; i++) cx.fillRect(x + 60 + i * 60 - dist * 0.5 % 60, yy + 5, 34, 46);   // 뒤 창밖이 지나간다
    cx.fillStyle = castTint(c, 0.08); rr(x + 18, yy + 82, 60, 50, 18); cx.fill();
    mug(c.id, look, 1.25, x + w / 2 + Math.sin(t * 3) * 2, yy + 62 - Math.abs(Math.sin(t * (m ? 6 : 13))) * 3); cx.restore();
    oval('#e5383b', x + 14, yy + 14, 3.4); cx.fillStyle = '#14264f'; cx.fillRect(x + 5, yy + h - 24, w - 10, 19); sign(c.name, x + w / 2, yy + h - 9, 15, '#fff');
    if (bus.say <= 0 || card) return;
    const s = m === 1 && c.id === 4 ? '...빨리.' : m === 1 && c.id === 2 ? '...zz' : SAYS[m]; cx.font = "19px 'Do Hyeon',sans-serif"; const tw = cx.measureText(s).width + 24, bx = x - tw - 12;
    cx.globalAlpha = Math.min(1, bus.say * 4); cx.fillStyle = '#fff'; rr(bx, yy + 34, tw, 34, 12); cx.fill(); poly('#fff', [[bx + tw - 2, yy + 44], [bx + tw + 10, yy + 50], [bx + tw - 2, yy + 58]]);
    sign(s, bx + tw / 2, yy + 58, 19, '#14264f'); cx.globalAlpha = 1;
  }
  function weather(gy) {
    if (!D || !D.air) return; const n = D.air === 'rain' ? 34 : 24;
    for (let i = 0; i < n; i++) {
      const sp = D.air === 'rain' ? 620 : 60 + hash(i) * 50, x = ((hash(i + 3) * (W + 120) - t * (D.air === 'rain' ? 190 : 70) - dist * 0.3) % (W + 120) + W + 120) % (W + 120) - 40, yy = (hash(i + 7) * gy + t * sp) % (gy + 30);
      if (D.air === 'rain') { cx.strokeStyle = 'rgba(255,255,255,.45)'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(x, yy); cx.lineTo(x - 5, yy + 16); cx.stroke(); }
      else { cx.fillStyle = D.air === 'snow' ? 'rgba(255,255,255,.85)' : 'rgba(255,176,205,.9)'; cx.beginPath(); cx.ellipse(x + Math.sin(t * 2 + i) * 9, yy, D.air === 'snow' ? 2.6 : 4.4, D.air === 'snow' ? 2.6 : 2.4, t + i, 0, 7); cx.fill(); }
    }
  }
  // 위쪽 쪽지. 손글씨로 쓰고, 넘치면 두 줄의 길이가 가장 비슷한 띄어쓰기에서 나눈다(한 낱말만 떨어지면 읽기 나쁘다)
  function paper() {
    const f = card ? Math.min(1, card.t * 6 + 0.1, (card.d - card.t) * 5) : 0; if (f <= 0) return;
    const FONT = "700 27px Gaegu,'Do Hyeon',sans-serif", wide = Math.min(W, 460) - 80; cx.font = FONT; cx.textAlign = 'center';
    const wideOf = s => cx.measureText(s).width, rows = card.lines.flatMap(([s, cut]) => {
      if (wideOf(s) <= wide) return [[s, cut]];
      const W2 = s.split(' '), cuts = W2.slice(1).map((_, i) => [W2.slice(0, i + 1).join(' '), W2.slice(i + 1).join(' ')]), far = c => Math.max(wideOf(c[0]), wideOf(c[1]));
      return cuts.reduce((a, c) => far(c) < far(a) ? c : a).map(r => [r, cut]);
    });
    const w = Math.max(170, ...rows.map(r => wideOf(r[0]))) + 44, h = 42 + rows.length * 30;
    cx.save(); cx.globalAlpha = f; cx.translate(W / 2, H * 0.145 - (calm ? 0 : (1 - f) * 14)); cx.rotate(-0.012);
    cx.fillStyle = 'rgba(16,20,44,.28)'; cx.fillRect(3 - w / 2, 4, w, h); cx.fillStyle = '#fffdf2'; cx.fillRect(-w / 2, 0, w, h); cx.fillStyle = '#d9363e'; cx.fillRect(-w / 2, 0, w, 5);
    sign(card.head, 0, 28, 18, '#c2410c'); cx.font = FONT;
    rows.forEach(([s, cut], i) => { cx.fillStyle = cut ? '#9aa1b8' : '#14264f'; cx.fillText(s, 0, 57 + i * 30); if (cut) { const q = wideOf(s) / 2 + 5; cx.fillStyle = '#d9363e'; cx.fillRect(-q, 47 + i * 30, q * 2, 3); } });
    cx.restore();
  }

  function draw() {
    const pal = lerpAll(), c = pal.map(css), gy = ground(), sky = cx.createLinearGradient(0, 0, 0, gy);
    sky.addColorStop(0, c[0]); sky.addColorStop(1, c[1]); cx.fillStyle = sky; cx.fillRect(-20, -20, W + 40, gy + 20);
    // 해와 달은 500m마다 한 번 진다
    const p = (dist / 23 / 500) % 1, night = Math.floor(dist / 23 / 500) % 4 === 2;
    cx.fillStyle = night ? '#fff3c9' : '#fffbe6'; cx.beginPath(); cx.arc(W * (0.82 - p * 0.25), gy * (0.3 + p * 0.4), night ? 24 : 32, 0, 7); cx.fill();
    if (town === 2) hills(gy - 6, c[2], c[4]); else skyline(0.12, gy - 6, c[2], c[4], false);
    skyline(0.42, gy - 6, c[3], c[4], true, pal);
    cx.fillStyle = c[5]; cx.fillRect(-20, gy - 6, W + 40, 62);
    // 점자블록
    const off = dist % 34;
    cx.fillStyle = '#e8b52c'; cx.fillRect(-20, gy + 20, W + 40, 15);
    cx.fillStyle = 'rgba(90,60,0,.28)'; for (let x = -off - 34; x < W + 34; x += 34) cx.fillRect(x, gy + 20, 2, 15);
    cx.fillStyle = 'rgba(0,0,0,.18)'; cx.fillRect(-20, gy + 50, W + 40, 6);
    cx.fillStyle = c[6]; cx.fillRect(-20, gy + 56, W + 40, H);
    // 차선: 막대나 글과 겹치지 않는 자리에. 4주차에는 버스가 밟고 달린다
    cx.fillStyle = 'rgba(255,255,255,.55)'; const lo = (dist * 1.25) % 130;
    const road = H - gy - 56, low1 = D ? gy + (D.race ? 160 : 146) : 0, ly = bus ? gy + 74 + 46 * roadK(gy) : Math.max(gy + 56 + road * 0.42, low1 < gy + 26 + road * 0.78 ? low1 : 0);
    for (let x = -lo - 130; x < W + 130; x += 130) cx.fillRect(x, ly, 66, 7);

    if (bus) call();
    if (fever) { const g = cx.createLinearGradient(0, 0, 0, gy); g.addColorStop(0, 'rgba(255,126,176,.75)'); g.addColorStop(1, 'rgba(255,226,120,.45)'); cx.globalAlpha = Math.min(1, fever); cx.fillStyle = g; cx.fillRect(-20, -20, W + 40, gy + 14); cx.globalAlpha = 1; }
    if (bus) busStop(gy); else if (D) gate(gy);
    const under = o => ['puddle', 'pit', 'roof', 'mat', 'loon'].includes(o.k);   // 몸보다 뒤에 그릴 것
    for (const o of things) if (under(o)) thing(o, gy);
    mates(gy);
    const up = board(); if (!up) { cx.fillStyle = 'rgba(0,0,0,.2)'; cx.beginPath(); cx.ellipse(PX, gy + 2, Math.max(8, 17 - y * 0.06) * zoom, 4, 0, 0, 7); cx.fill(); }
    for (const o of things) if (!under(o)) { if (o.fly) { cx.save(); cx.translate(o.x + o.w / 2, gy - o.up - o.h / 2); cx.rotate(o.fly * (o.k === 'wash' ? 0.9 : 9)); cx.translate(-o.x - o.w / 2, -gy + o.up + o.h / 2); thing(o, gy); cx.restore(); } else thing(o, gy); }
    if (bus) coach(gy);
    drawPuffs(); runner(gy); weather(gy);
    // 스스로 오는 것의 느낌표
    for (const o of things) if (soon(o)) { if (!o.rang) { o.rang = true; beep(980, 0.12, 'square', 0.04, 1); } cx.font = (42 + Math.sin(t * 22) * 5) + "px 'Do Hyeon',sans-serif"; cx.textAlign = 'center'; cx.fillStyle = '#e5252b'; outline('!', W - 24, gy - (o.land ? 46 : 14), '#fff'); }
    for (const q of pops) { cx.globalAlpha = Math.min(1, q.t * 3); cx.font = "20px 'Do Hyeon',sans-serif"; cx.textAlign = 'left'; cx.fillStyle = q.c; outline(q.s, q.x, gy - q.up, '#14264f'); } cx.globalAlpha = 1;
    // 길바닥: 지각 시계와 피버 막대, 조작 자리. 4주차에는 버스가 시계 자리에 달리고 막대는 그 위아래에 가늘게 둔다
    const rk = roadK(gy), ry = bus ? gy + 61 : gy + 78, bh = bus ? 10 : 20, in3 = bus ? 2 : 3, bw = W - 84, q = left / FULL, hurry = left < (bus ? 6 : 8), jy = bus ? gy + 78 + 92 * rk : ry + 26;
    cx.fillStyle = 'rgba(12,20,44,.55)'; rr(58, ry, bw, bh, bh / 2); cx.fill();
    const rail = f => { rr(58 + in3, ry + in3, Math.max(14, (bw - in3 * 2) * f), bh - in3 * 2, bh / 2 - in3); cx.fill(); };
    const gq = Math.min(1, ghost / FULL); if (gq > q + 0.01) { cx.fillStyle = '#ff6b5e'; rail(gq); }
    if (q > 0.03) { cx.fillStyle = hurry ? (Math.floor(t * 6) % 2 ? '#ff6b5e' : '#d9363e') : '#ffd23e'; rail(q); }
    item('clock', 34, bus ? ry + 9 : ry + 10, (bus ? 0.72 : 1) * (hurry ? 1 + Math.sin(t * 20) * 0.08 : 1));
    cx.fillStyle = 'rgba(12,20,44,.55)'; rr(58, jy, bw, 9, 4.5); cx.fill(); const jq = fever ? fever / 7 : juice / 100;
    if (jq > 0.02) { cx.fillStyle = '#ff7eb0'; rr(58, jy, Math.max(9, bw * jq), 9, 4.5); cx.fill(); }
    if (D) { // 교문까지 얼마나 남았나
      const py2 = jy + 26, p = done(), at = f => 26 + (W - 66) * f; cx.strokeStyle = 'rgba(255,255,255,.35)'; cx.lineWidth = 4; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(26, py2); cx.lineTo(W - 40, py2); cx.stroke(); cx.strokeStyle = '#fff'; cx.beginPath(); cx.moveTo(26, py2); cx.lineTo(26 + (W - 66) * p, py2); cx.stroke();
      if (D.race) mug(3, rival > meters() ? 1 : 3, 0.55, at(Math.min(1, rival / goal)), py2 + 14);
      cx.fillStyle = FIT[2]; cx.beginPath(); cx.arc(26 + (W - 66) * p, py2, 8, 0, 7); cx.fill(); cx.strokeStyle = '#14264f'; cx.lineWidth = 2; cx.stroke();
      if (bus) { oval('#fff', W - 24, py2 - 3, 11); cx.fillStyle = '#2f6fd0'; rr(W - 31, py2 - 9, 14, 11, 3); cx.fill(); cx.fillStyle = '#fff'; cx.fillRect(W - 29, py2 - 7, 4, 4); cx.fillRect(W - 23, py2 - 7, 4, 4); }
      else { cx.fillStyle = '#fff'; cx.beginPath(); cx.moveTo(W - 36, py2 - 4); cx.lineTo(W - 24, py2 - 14); cx.lineTo(W - 12, py2 - 4); cx.fill(); cx.fillRect(W - 33, py2 - 5, 18, 13); cx.fillStyle = '#14264f'; cx.fillRect(W - 27, py2, 6, 8); }
    }
    cx.textAlign = 'center'; cx.font = "23px 'Do Hyeon',sans-serif"; const ky = Math.min(H - 26, gy + 56 + (H - gy - 56) * 0.78);
    const tip = (str, x, lit) => { cx.fillStyle = lit ? '#ffd23e' : 'rgba(255,255,255,.72)'; cx.fillText(str, x, ky); };
    tip('톡  점프', W * 0.27, held); tip('아래로 쓱  슬라이드', W * 0.68, ducking());
    if (note) { cx.fillStyle = '#fff'; cx.font = "34px 'Do Hyeon',sans-serif"; cx.globalAlpha = Math.min(1, note.t * 3); outline(note.s, W / 2, H * 0.27, '#14264f'); cx.globalAlpha = 1; }
    paper();
  }
  // 퍼즐 그림용 정지 장면: [것, x, 높이, 폭] 목록. 띠와 동네에 따라 그림이 달라지지 않게 한다
  function still(m, high, list) {
    dist = m * 23; t = 1.3; y = high; on = high <= 0; vy = 60; note = card = null; town = 0; band = -1;
    things = list.map(([k, x, up, w], i) => ({ k, x, up, w: w || (SIZE[k] || [28])[0], h: (SIZE[k] || [0, 28])[1], id: i })); return { draw };
  }
  return { update, draw, still, down: press, up: release, move: drag,
    key(k, on) { if (k === ' ' || k === 'ArrowUp') on ? jump() : held = false; else if (k === 'ArrowDown') { if (on) duck(); else slide = false; } },
    score: total, unit: '점', best: D ? 'run-day' + day : 'run4',
    test: { goal, finish, jumpTo: m => { dist = m * 23; }, extra: () => ({ goal, near, seenCoins, gotCoins, dying, fin, blame, did, rival, passed, bus, boss: mate, card, note, band, near2: bus ? closeBy() : 0 }), things: () => things, st: () => ({ y, vy, on, speed, left, hits, coins, pts, streak, fever, buff, m: meters(), slide: ducking(), jumps }), slide: v => { if (v) { if (!slide) duck(); } else slide = false; }, jump, low: () => low, chunks: CHUNKS, SIZE, solo: (k, v) => { solo = k; speed = v; dist = 0; }, set: m => { dist = m * 23; mark = Math.floor(m / 250); taught = m > 250; }, power: k => { buff[k] = POWER[k][1]; }, fever: () => { juice = 99; }, eta, place, soon, left: v => { left = v; } } };
};
