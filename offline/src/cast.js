// 손그림 도구와 우리 반 열여섯 명. 모든 게임이 같이 쓴다.
// 손으로 그린 듯한 선. 점을 잇되 조금씩 어긋난다. q가 바뀌면 선이 살짝 흔들린다
function inkLine(g, pts, seed, fill, stroke, w, open, q) {
  g.beginPath();
  pts.forEach((p, i) => { const x = p[0] + (hash(seed + i * 7 + (q || 0) * 3) - 0.5) * 2, y = p[1] + (hash(seed + i * 13 + (q || 0) * 5) - 0.5) * 2; i ? g.lineTo(x, y) : g.moveTo(x, y); });
  if (!open) g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.lineJoin = g.lineCap = 'round'; g.strokeStyle = stroke; g.lineWidth = w || 2; g.stroke(); }
}
const inkBox = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const inkRound = (x, y, r, n, ry) => Array.from({ length: n || 14 }, (_, i) => [x + Math.cos(i / (n || 14) * 6.283) * r, y + Math.sin(i / (n || 14) * 6.283) * (ry || r)]);
function inkDots(g, L, r, c) { g.fillStyle = c; for (const [x, y] of L) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }

// 우리 반: 이름, 쓴 것(0 안경 1 모자 2 없음), 옷 무늬(0 줄 1 물방울 2 별), 키(0 큼 1 작음), 옷 색, 표정, 성격, 버스에 타며 하는 말
// 머리·소지품·간식은 차례에서 정해져 누구든 넷 중 셋 이상이 다르다(추리 게임의 바탕이니 차례를 바꾸지 않는다)
const CAST_HAIR = ['#3d3753', '#a5683a', '#f6c945', '#e0564a'], CAST_INK = '#2c2140';
const CAST = [
  ['고함찬', 1, 0, 1, '#ff9d7a', 3, '목소리가 운동장 끝까지 간다', '출발!!!!!'],
  ['최고봉', 2, 2, 0, '#8fc7e8', 0, '뭐든 1등이라고 우긴다', '맨 앞자리는 내 거.'],
  ['오졸려', 0, 1, 0, '#b9c4f0', 2, '늘 졸리다. 말하다 잠든다', '도착하면 깨워 줘...'],
  ['금방가', 1, 2, 1, '#a9e07f', 1, '빠르고 급하다. 말도 짧다', '먼저 탔다. 늦었네?'],
  ['조용희', 0, 0, 1, '#c9b6ea', 2, '할 말만 한다', '...탔어.'],
  ['신나라', 1, 1, 0, '#ffd166', 1, '나쁜 일에도 신난다', '신난다! 어디 가?'],
  ['도레미', 2, 0, 0, '#ffb3d1', 1, '말에 가락이 있다', '노래는 작게~ 창문은 크게~'],
  ['나또박', 0, 2, 1, '#8fd9a8', 0, '숫자로 정확하게 말한다', '좌석은 17개. 하나는 네 자리야.'],
  ['왕눈이', 0, 1, 0, '#ffcf8a', 4, '뭐든 먼저 본다', '창밖 다 봤어. 두 번.'],
  ['방방이', 2, 2, 1, '#ff9eb8', 1, '가만히 못 있는다', '안전벨트가 나를 안 놔줘!'],
  ['이리와', 1, 0, 0, '#9fe3dc', 0, '자꾸 부른다', '이리 와. 옆자리 비었어.'],
  ['한입만', 2, 1, 1, '#ffe08a', 4, '남의 것을 한 입만', '과자 한 입만.'],
  ['구르미', 2, 0, 1, '#bfe3f7', 2, '구름만 본다', '저 구름 버스 닮았다.'],
  ['배고파', 1, 1, 0, '#f0a8a8', 3, '늘 배고프다', '휴게소 들르지?'],
  ['하하하', 0, 2, 1, '#d5e88a', 1, '뭐든 웃기다', '하하하! 버스다! 하하하!'],
  ['차분해', 2, 0, 0, '#c3cbd9', 0, '절대 안 놀란다', '탔구나. 나도 탔어.'],
].map((c, i) => { const a = i % 4, b = i >> 2; return { id: i, name: c[0], hc: a, hs: b, ac: c[1], cl: c[2], ta: c[3], it: a ^ b, sn: a ^ [0, 2, 3, 1][b], col: c[4], face: c[5], trait: c[6], hi: c[7] }; });

// 그 아이의 색(옷 색)을 조금 어둡게. 모자, 비행기, 이름표에 써서 멀리서도 누군지 알게 한다
const castTint = (c, f) => css(mix(hex(c.col), [44, 33, 64], f || 0));
// 얼굴. (x, y)가 얼굴 한가운데이고 얼굴 반지름은 17. 몸을 그린다면 castBack → 몸 → castFace 차례로 그린다
function castBack(g, c, x, y) {
  const H = CAST_HAIR[c.hc];
  if (c.hs === 1) inkLine(g, [[x - 20, y - 6], [x - 14, y - 19], [x + 14, y - 19], [x + 20, y - 6], [x + 23, y + 34], [x - 23, y + 34]], 5, H, CAST_INK, 2);
  if (c.hs === 3) for (let i = 0; i < 9; i++) { const a = 2.7 + i * 0.49; inkLine(g, inkRound(x + Math.cos(a) * 18, y + Math.sin(a) * 17, 8.5, 9), i, H, CAST_INK, 1.8); }
}
// 표정: 0 보통, 1 웃음, 2 졸림, 3 심통, 4 왕눈, 5 놀람, 6 질끈, 7 활짝. look을 안 주면 그 아이의 원래 표정
function castFace(g, c, x, y, look) {
  const H = CAST_HAIR[c.hc], f = look === undefined ? c.face : look, E = [[x - 6.5, y + 1], [x + 6.5, y + 1]];
  if (c.hs === 2) for (const d of [-1, 1]) { inkLine(g, inkRound(x + d * 24, y + 3, 7.5, 10, 11), 6 + d, H, CAST_INK, 2); inkDots(g, [[x + d * 18.5, y - 5]], 3, '#ff5f8f'); }
  inkLine(g, inkRound(x, y, 17, 16), 9, '#ffdfc0', CAST_INK, 2.2);
  inkLine(g, [[x - 17, y - 2], [x - 16, y - 12], [x - 8, y - 19], [x + 8, y - 19], [x + 16, y - 12], [x + 17, y - 2], [x + 11, y - 8], [x + 4, y - 6], [x - 3, y - 9], [x - 10, y - 6]], 11, H, CAST_INK, 2);   // 앞머리
  if (f === 4 || f === 5) { inkDots(g, E, 4.4, '#fff'); g.strokeStyle = CAST_INK; g.lineWidth = 1.5; for (const e of E) { g.beginPath(); g.arc(e[0], e[1], 4.4, 0, 7); g.stroke(); } inkDots(g, E, f === 4 ? 2 : 1.4, CAST_INK); }
  else if (f === 2) for (const e of E) inkLine(g, [[e[0] - 3.4, e[1]], [e[0], e[1] + 1.6], [e[0] + 3.4, e[1]]], 1, null, CAST_INK, 2, true);
  else if (f === 6) E.forEach((e, i) => inkLine(g, [[e[0] + (i ? 3.4 : -3.4), e[1] - 3], [e[0] + (i ? -2.6 : 2.6), e[1]], [e[0] + (i ? 3.4 : -3.4), e[1] + 3]], 1, null, CAST_INK, 2, true));
  else if (f === 7) for (const e of E) inkLine(g, [[e[0] - 3.4, e[1] + 1.4], [e[0], e[1] - 2], [e[0] + 3.4, e[1] + 1.4]], 1, null, CAST_INK, 2, true);
  else inkDots(g, E, 2.2, CAST_INK);
  if (f === 3) { inkLine(g, [[x - 11, y - 5], [x - 4, y - 2.5]], 1, null, CAST_INK, 2, true); inkLine(g, [[x + 11, y - 5], [x + 4, y - 2.5]], 1, null, CAST_INK, 2, true); }
  if (f === 5) inkLine(g, inkRound(x, y + 9.5, 3, 8, 3.8), 2, '#c8453a', CAST_INK, 1.4);
  else if (f === 7) inkLine(g, [[x - 6, y + 6], [x + 6, y + 6], [x + 3.5, y + 11.5], [x - 3.5, y + 11.5]], 2, '#c8453a', CAST_INK, 1.6);
  else inkLine(g, f === 1 ? [[x - 6, y + 7], [x, y + 12], [x + 6, y + 7]] : f === 3 ? [[x - 5, y + 11], [x, y + 8], [x + 5, y + 11]] : f === 6 ? [[x - 6, y + 9], [x - 3, y + 7], [x, y + 10], [x + 3, y + 7], [x + 6, y + 9]] : [[x - 4, y + 9], [x + 4, y + 9]], 2, null, '#c8453a', 2, true);
  if (c.ac === 0) { g.strokeStyle = '#2f62c9'; g.lineWidth = 2.6; for (const e of E) { g.beginPath(); g.arc(e[0], e[1], 6.2, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(x - 1, y); g.lineTo(x + 1, y); g.stroke(); }
  if (c.ac === 1) { inkLine(g, [[x - 18, y - 9], [x - 15, y - 21], [x, y - 27], [x + 15, y - 21], [x + 18, y - 9]], 12, castTint(c, 0.12), CAST_INK, 2.2); inkLine(g, inkBox(x - 21, y - 11, 42, 5.5), 13, castTint(c, 0.38), CAST_INK, 2); }
}
// 얼굴만 한 번에. s는 배율(1이면 얼굴 지름 34)
function castHead(g, c, x, y, s, look) { g.save(); g.translate(x, y); g.scale(s || 1, s || 1); castBack(g, c, 0, 0); castFace(g, c, 0, 0, look); g.restore(); }
// 소지품: 0 축구공 1 우산 2 책 3 리코더
function castItem(g, k, x, y) {
  g.save(); g.translate(x, y);
  if (k === 0) { inkLine(g, inkRound(0, 0, 9), 1, '#fff', CAST_INK, 1.8); inkLine(g, inkRound(0, 0, 3.6, 5), 2, CAST_INK); for (let i = 0; i < 5; i++) { const a = i * 1.257; inkLine(g, [[Math.cos(a) * 4, Math.sin(a) * 4], [Math.cos(a) * 8, Math.sin(a) * 8]], 3, null, CAST_INK, 1.4, true); } }
  else if (k === 1) { inkLine(g, [[-11, 0], [-7, -8], [0, -11], [7, -8], [11, 0]], 1, '#6f8fe0', CAST_INK, 1.8); inkLine(g, [[0, 0], [0, 9], [4, 10], [5, 7]], 2, null, CAST_INK, 1.9, true); }
  else if (k === 2) { inkLine(g, inkBox(-9, -9, 18, 18), 1, '#e98b5a', CAST_INK, 1.8); inkLine(g, [[-5, -9], [-5, 9]], 2, null, CAST_INK, 1.5, true); inkLine(g, [[-1, -3], [6, -3]], 3, null, '#fff', 2, true); }
  else { g.rotate(0.6); inkLine(g, inkBox(-3.5, -12, 7, 24), 1, '#fff3cf', CAST_INK, 1.8); inkDots(g, [[0, -4], [0, 1], [0, 6]], 1.4, CAST_INK); }
  g.restore();
}
// 간식: 0 떡볶이 1 붕어빵 2 딸기우유 3 귤
function castSnack(g, k, x, y) {
  g.save(); g.translate(x, y);
  if (k === 0) { inkLine(g, [[-10, -2], [10, -2], [7, 8], [-7, 8]], 1, '#fff', CAST_INK, 1.8); for (const d of [-5, 0, 5]) inkLine(g, [[d - 2, -3], [d + 3, -8]], 3 + d, null, '#e23b2e', 4, true); }
  else if (k === 1) { inkLine(g, [[-10, 0], [-3, -7], [5, -4], [11, -7], [11, 7], [5, 4], [-3, 7]], 1, '#e0a052', CAST_INK, 1.8); inkDots(g, [[-5, -1]], 1.4, CAST_INK); inkLine(g, [[0, -4], [0, 4]], 4, null, CAST_INK, 1.2, true); }
  else if (k === 2) { inkLine(g, [[-6, -5], [0, -10], [6, -5], [6, 9], [-6, 9]], 1, '#ff9ec2', CAST_INK, 1.8); inkLine(g, [[-6, -4], [6, -4]], 2, null, CAST_INK, 1.4, true); inkLine(g, [[2, -8], [5, -13]], 3, null, '#e0564a', 2, true); }
  else { inkLine(g, inkRound(0, 1, 8.5), 1, '#ff9d2e', CAST_INK, 1.8); inkLine(g, [[0, -7], [5, -11], [7, -8]], 2, '#5dae5d', CAST_INK, 1.4); }
  g.restore();
}
