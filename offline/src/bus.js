// 우리 반 버스: 게임마다 이룬 것에 따라 친구가 탄다. 따로 저장하지 않고 남은 기록에서 그때그때 셈하므로 예전 기록으로도 탄다
const BUS_GAMES = {   // 게임마다 [성공한 적이 있나, 모은 별]
  run: () => { const b = runBook(); return [b.stars.some(m => m & 1), runStars(b)]; },
  fly: () => { const s = flyBook().s; return [s.some(m => m), s.reduce((a, m) => a + (m & 1) + (m >> 1 & 1) + (m >> 2 & 1), 0)]; },
  brick: () => { const b = bkBook(); return [b.some(n => n), b.reduce((a, n) => a + n, 0)]; },
  dance: () => { const s = dcBook().s; return [s.some(m => m & 1), s.reduce((a, m) => a + clStars(m), 0)]; },
  roll: () => { const s = roBook().s; return [s.some(m => m & 1), s.reduce((a, m) => a + clStars(m), 0)]; },
  dash: () => { const b = dhBook(); return [b.lap > 0, 0, b.got.length - 1]; },
  clue: () => { const s = clBook().s; return [s.some(m => m & 1), s.reduce((a, m) => a + clStars(m), 0)]; },
  magic: () => { const b = mgBook(); return [b.s.some(m => m & 1), mgStars(b)]; },
  germ: () => { const s = geBook().s; return [s.some(m => m & 1), s.reduce((a, m) => a + (m & 1) + (m >> 1 & 1) + (m >> 2 & 1), 0)]; },
  puzzle: () => { const n = pzStars(); return [n > 0, n]; },
  robot: () => { const s = rbBook().s; return [s.some(m => m & 1), s.reduce((a, m) => a + (m & 1) + (m >> 1 & 1) + (m >> 2 & 1), 0)]; },
  sandwich: () => { const b = (JSON.parse(localStorage.getItem('runsandwich.v1')) || {}).best || []; return [b.some(n => n >= 3), b.reduce((a, n) => a + (+n || 0), 0)]; },
};
const busTry = f => { try { return f(); } catch (e) { return null; } };   // 한 게임이 탈 나도 버스는 선다
const busCount = f => Object.values(BUS_GAMES).map(g => busTry(g) || [false, 0]).reduce((a, r) => a + f(r), 0);
// [우리 반 번호, 타는 때, 셈(지금, 모두)]. 이 차례대로 앉는다. 뒤에만 더한다(본 친구를 자리 번호로 기억한다)
const BUS_GO = 12;   // 이만큼 타면 떠난다. 하나가 안 풀린다고 소풍을 못 가지는 않는다. 나머지는 달리는 버스에 올라탄다
const busMark = m => [m & 1, 1], busSum = L => L.filter(m => m & 1).length;
const BUS = [
  [3, '지각이다! 1주차 모두 도착', () => [busSum(runBook().stars.slice(0, 5)), 5]],
  [13, '낙서 지우기 떡볶이 지우기', () => [bkBook()[2] ? 1 : 0, 1]],
  [5, '쌤 몰래 댄스 첫 수업 성공', () => busMark(dcBook().s[0])],
  [10, '지우개똥 대왕 교실 통과', () => busMark(roBook().s[1])],
  [8, '범인은 이 안에 사건 셋 풀기', () => [busSum(clBook().s), 3]],
  [15, '직소 퍼즐 그림 하나 맞추기', () => [pzDone(), 1]],
  [0, '숙제 격추 4교시 보스 이기기', () => [flyBook().s[3] ? 1 : 0, 1]],
  [11, '다섯 게임에서 한 번씩 성공', () => [busCount(r => r[0] ? 1 : 0), 5]],
  [14, '낙서 지우기 열두 쪽 다 지우기', () => [bkBook().slice(0, 12).filter(n => n).length, 12]],
  [7, '직소 퍼즐 그림 여섯 맞추기', () => [pzDone(), 6]],
  [6, '모든 게임에서 별 100개', () => [busCount(r => r[1]), 100]],
  [2, '지각이다! 4주차 금요일 도착', () => busMark(runBook().stars[19])],
  [1, '숙제 격추 기말고사 이기기', () => [flyBook().s[7] ? 1 : 0, 1]],
  [9, '쌤 몰래 댄스 학예회 성공', () => busMark(dcBook().s[11])],
  [12, '지우개똥 대왕 우주 통과', () => busMark(roBook().s[6])],
  [4, '범인은 이 안에 마지막 사건', () => busMark(clBook().s[12])],
];
const busHave = b => busTry(b[2]) || [0, 1], busOn = () => BUS.map(b => { const [n, all] = busHave(b); return n >= all; }), busN = on => (on || busOn()).filter(Boolean).length;

// 몰래 탄 손님: 게임마다 하나, 그 게임에만 사는 사람이 아닌 것. 자리 번호도 열두 명 셈도 없고 우리 반 /16·/17에 들지 않는다. 번호는 BUS_G(100)+차례이고 뒤에만 더한다.
// on은 그 게임의 끝을 본 기록이 있나(저장하지 않고 남은 기록에서 셈한다). 손님은 능력도 점수도 주지 않고 장면만 준다.
const BUS_G = 100;
const GUEST = [
  { name: '꼬물이', game: 'germ', title: '꼬물이는 시키는 대로', hi: '아무것도 안 시켰는데.', hint: '창틀에 뭔가 묻어 있던 자국이 있다', on: () => !!geBook().end },
  { name: '자명종 대왕', game: 'magic', title: '달그락 마법학교', hi: '5분만 더...', hint: '지붕에서 코 고는 소리가 날 것 같다', on: () => !!(mgBook().s[11] & 1) },
  { name: '안바빠', game: 'dash', title: '쏙쏙 런!', hi: '안 바쁜데 탔다.', hint: '뒤에서 누가 천천히 온다', on: () => dhBook().lap >= 3 },
  { name: '빵집 고양이', game: 'sandwich', title: '달려라 샌드위치', hi: '도시락 싸 왔다. 개똥은 뺐다.', hint: '어디서 빵 냄새가 난다', on: () => ((JSON.parse(localStorage.getItem('runsandwich.v1')) || {}).best || []).some(n => n >= 5) },
  { name: '곧이곧대로', game: 'robot', title: '로봇 곧이곧대로', hi: '줄이 있길래 섰다.', hint: '지붕에 상자 하나가 똑바로 서 있다', on: () => !!rbBook().end },
];
let busGuCache = GUEST.map(() => false);
const busGuests = () => (busGuCache = GUEST.map(g => !!busTry(g.on))), busGN = on => (on || busGuests()).filter(Boolean).length;
const busGuBits = on => (on || busGuests()).reduce((a, v, i) => a | (v ? 1 << i : 0), 0);   // 손님이 탄 것을 비트로(꼬물이 1, 자명종 2, 안바빠 4, 고양이 8, 로봇 16)
const busTop = (on, full) => { const h = on[3] ? 62 : on[4] ? 58 : on[1] ? 50 : 0; return full ? Math.max(0, Math.ceil(h * 0.74 - 28)) : h; };   // 지붕에 앉는 손님이 있으면 버스 위에 그만큼 하늘을 더한다(달리는 버스는 줄여 그려서 덜 필요하다)

// 손님 그림. 가로세로 100 칸의 가운데가 (0, 0). 한 번 그려 캔버스에 두고 쓴다(상태 0 보통, 1 그림자, 2 깬 모습: 자명종 대왕만)
const guestTube = (g, pts, w, c) => { inkLine(g, pts, 1, null, CAST_INK, w + 3.4, true); inkLine(g, pts, 1, null, c, w, true); };
const guestZ = (g, x, y, s) => { const z = [[x - s, y - s], [x + s, y - s], [x - s, y + s], [x + s, y + s]]; inkLine(g, z, 1, null, CAST_INK, 5.6, true); inkLine(g, z, 1, null, '#fff', 2.6, true); };
const GUEST_ART = [
  g => geGerm(g, 0, 3, 38, { id: 2, t: 0, dir: 0 }),   // 꼬물이
  (g, k) => {   // 자명종 대왕: 이불을 덮고 잔다
    mgClock(g, 0, -8, 27, Array(12).fill(null), 0, k !== 2, 0);
    inkLine(g, [[-43, 14], [-30, 8], [-14, 14], [0, 8], [16, 14], [32, 8], [44, 14], [44, 40], [-43, 40]], 3, '#ff9ec0', CAST_INK, 2.4);
    inkDots(g, [[-28, 24], [-6, 30], [18, 23], [34, 32]], 3.2, '#fff'); inkLine(g, [[-43, 30], [44, 30]], 4, null, 'rgba(255,255,255,.55)', 2, true);
    if (k !== 2) { guestZ(g, 26, -34, 6); guestZ(g, 40, -46, 4.2); }
  },
  (g, k) => {   // 안바빠: 뒤 범퍼에 매달려 있다(상태 3은 사진 속에서 천천히 걷는 모습)
    const G = '#8fce8a', hang = k !== 3;
    if (hang) inkLine(g, [[-36, -44], [36, -44], [36, -37], [-36, -37]], 7, '#cfd6e6', CAST_INK, 2.4);
    for (const d of [-1, 1]) { guestTube(g, hang ? [[d * 15, -2], [d * 24, -18], [d * 27, -35]] : [[d * 17, 0], [d * 26, 12], [d * 24, 24]], 6.4, G); guestTube(g, [[d * 9, 24], [d * 12, 42]], 8, G); inkLine(g, inkRound(d * 14, 44, 8, 8, 5), 3, '#6f9a52', CAST_INK, 2); }
    inkLine(g, inkRound(0, 12, 28, 16, 25), 4, '#6f9a52', CAST_INK, 2.6); inkLine(g, inkRound(0, 12, 12, 6, 11), 5, '#a9c46f', CAST_INK, 2);
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.5; inkLine(g, [[Math.cos(a) * 12, 12 + Math.sin(a) * 11], [Math.cos(a) * 27, 12 + Math.sin(a) * 24]], 1 + i, null, CAST_INK, 1.8, true); }
    dhAnimalFace(g, DH_AN.turtle, 0, -12, 1.1);
  },
  g => {   // 빵집 고양이: 샌드위치의 고양이를 게임방의 붓으로 다시 그렸다. 바구니를 안고 앉아 있다
    const F = '#f5a64a', D = '#d9812b';
    guestTube(g, [[20, 42], [36, 44], [46, 34], [42, 20], [47, 11]], 6.6, F); for (const [x, y] of [[40, 40], [46, 28], [43, 17]]) inkLine(g, [[x - 4, y - 2], [x + 4, y + 2]], 1, null, D, 2.2, true);
    inkLine(g, inkRound(0, 28, 25, 12, 22), 4, '#7a63c7', CAST_INK, 2.4); inkLine(g, [[-13, 12], [13, 12], [16, 46], [-16, 46]], 5, '#fff', CAST_INK, 2);
    for (const d of [-1, 1]) inkLine(g, [[d * 18, -18], [d * 21, -38], [d * 7, -27]], 6 + d, F, CAST_INK, 2.4), inkLine(g, [[d * 15, -22], [d * 17, -32], [d * 10, -26]], 9, '#ffb3c4', null, 0);
    inkLine(g, inkRound(0, -8, 24, 18, 20), 3, F, CAST_INK, 2.6);
    for (const x of [-6, 0, 6]) inkLine(g, [[x, -26], [x * 1.3, -19]], 1, null, D, 2.2, true);
    for (const x of [-9, 9]) inkDots(g, [[x, -8]], 3, CAST_INK), inkDots(g, [[x + 1, -9]], 1, '#fff');
    inkLine(g, [[-3, -3], [3, -3], [0, 0]], 2, '#ff7d9a', CAST_INK, 1.4); inkLine(g, [[0, 0], [-4, 4], [-8, 2]], 1, null, CAST_INK, 1.8, true); inkLine(g, [[0, 0], [4, 4], [8, 2]], 1, null, CAST_INK, 1.8, true);
    for (const d of [-1, 1]) { inkLine(g, [[d * 15, -2], [d * 27, -5]], 1, null, CAST_INK, 1.4, true); inkLine(g, [[d * 15, 1], [d * 27, 3]], 1, null, CAST_INK, 1.4, true); }
    inkLine(g, [[-16, -28], [-15, -34], [15, -34], [16, -28]], 2, '#fff', CAST_INK, 2.2); for (const [x, y, r] of [[-9, -39, 9], [9, -39, 9], [0, -43, 10]]) inkLine(g, inkRound(x, y, r, 10), 1, '#fff', CAST_INK, 2.2);
    inkLine(g, [[-22, 26], [22, 26], [20, 48], [-20, 48]], 7, '#d9a45b', CAST_INK, 2.4); for (let i = 0; i < 4; i++) inkLine(g, [[-20 + i * 2, 31 + i * 5], [20 - i * 2, 31 + i * 5]], 1, null, '#a8742e', 1.6, true);
    inkLine(g, [[-8, 28], [-4, 17], [20, 15], [18, 28]], 3, '#f3c983', CAST_INK, 2); inkLine(g, [[-6, 22], [0, 24], [6, 21], [12, 24], [18, 21]], 1, null, '#7ccb45', 2.6, true); inkLine(g, [[-8, 28], [18, 28]], 1, null, '#ff9aa8', 3, true);
    inkLine(g, [[-22, 28], [-19, 12], [0, 8], [19, 12], [22, 28]], 5, null, '#a8742e', 2.8, true);
  },
  g => rbBody(g, 0, 46, 0.9),   // 곧이곧대로: 상자 로봇이 똑바로 서 있다. 그림은 robot.js의 rbBody(버스와 소풍도 이것으로 그린다)
];
const guestCache = {};
function guestPut(g, i, x, y, size, state) {   // 손님 i를 (x, y)가 가운데인 size 칸에 그린다. 그림은 한 번만 그린다
  const k = state || 0, m = g.getTransform ? Math.hypot(g.getTransform().a, g.getTransform().b) : 1, m2 = [0.5, 1, 1.6, 2.4].find(v => v * 100 >= size * m * 0.9) || 2.4, id = i + '/' + k + '/' + m2; let c = guestCache[id];
  if (!c) {
    c = guestCache[id] = document.createElement('canvas'); c.width = c.height = Math.ceil(100 * m2); const q = c.getContext('2d'); q.scale(m2, m2); q.translate(50, 50); q.lineJoin = q.lineCap = 'round';
    try { GUEST_ART[i](q, k); } catch (e) {}
    if (k === 1) { q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = '#3d4f86'; q.fillRect(0, 0, c.width, c.height); }
  }
  g.drawImage(c, x - size / 2, y - size / 2, size, size);
}

// 새로 탄 친구 번호들. 부르면 본 것으로 적는다. 우리 반은 0~15, 손님은 BUS_G(100)+차례이고 busseen의 16번째 비트부터 적는다. 친구가 먼저다
function busNews() {
  const on = busOn(), gu = busGuests(), seen = record('busseen'), now = on.reduce((a, v, i) => a | (v ? 1 << i : 0), 0) | gu.reduce((a, v, i) => a | (v ? 1 << (BUS.length + i) : 0), 0);
  const fresh = BUS.filter((b, i) => on[i] && !(seen >> i & 1)).map(b => b[0]).concat(GUEST.map((g, i) => BUS_G + i).filter((id, i) => gu[i] && !(seen >> (BUS.length + i) & 1)));
  if (fresh.length) save.set('busseen', now | seen);
  return fresh;
}
// 열두 명부터는 내 자리가 하나 더 있어 /17이다(내가 탔으면 하나 더 센다)
const busNum = n => n >= BUS_GO ? n + (busTry(pcBoarded) ? 1 : 0) + '/' + (BUS.length + 1) : n + '/' + BUS.length;
// 첫 화면의 버스 아래 한 줄: 소풍 가는 길의 소식
function pcHomeLine() { const b = pcBook(); return !b.me ? '네 자리가 비어 있어! 타기 >' : b.done >> 4 & 1 ? '소풍 사진 ' + pcCount(b) + '/' + PC_N + ' >' : '소풍 이어 가기 >'; }
// 결과창에 붙일 한 줄. 우리 반 친구가 먼저, 손님은 뒤에 붙는다
function busLine(fresh, short) {
  const fr = fresh.filter(i => i < BUS_G), gs = fresh.filter(i => i >= BUS_G).map(i => GUEST[i - BUS_G].name), n = busN(), end = s => (s.charCodeAt(s.length - 1) - 44032) % 28;
  const ga = s => s + (end(s) ? '이' : '가'), tail = gs.length > 1 ? gs[0] + (end(gs[0]) ? '이랑 ' : '랑 ') + (gs.length > 2 ? '손님 ' + (gs.length - 1) + '명이' : ga(gs[1])) : '';
  if (!fr.length) return (gs.length > 1 ? tail : ga(gs[0])) + ' 몰래 버스에 탔다!' + (short ? '' : ' 손님 ' + busGN() + '/' + GUEST.length);
  const a = CAST[fr[0]].name, b = fr[1] !== undefined && CAST[fr[1]].name, ea = end(a);
  const who = !b ? a + (ea ? '이' : '가') : a + (ea ? '이랑 ' : '랑 ') + (fr.length > 2 ? '친구 ' + (fr.length - 1) + '명이' : ga(b));
  return who + ' 버스에 탔다!' + (short ? '' : n >= BUS_GO && n - fr.length < BUS_GO ? ' 소풍 출발!' : ' ' + busNum(n)) + (gs.length ? ' 손님 ' + gs.join(', ') + '도 몰래 탔다!' : '');
}

// 2층 버스 옆모습. 가로 390, 세로 128 칸에 그린다. 떠난 뒤에는 산과 바다 앞을 작게 달린다. leave는 막 떠나는 장면
function busArt(g, on, t, fresh, leave, gu) {
  const Y = '#ffc933', full = busN(on) >= BUS_GO, top = gu ? busTop(gu, full) : 0;
  if (full) {   // 소풍 길: 하늘, 산, 바다가 지나간다
    g.save(); rr2(g, 0, 0, 390, 122 + top, 12); g.clip(); g.fillStyle = '#8fd0f5'; g.fillRect(0, 0, 390, 122 + top); inkDots(g, [[352, 20]], 11, '#ffe27a'); g.translate(0, top);
    for (let i = -1; i < 6; i++) { const x = i * 96 - (t * 26) % 96; inkLine(g, [[x, 104], [x + 48, 8 + hash(i + Math.floor(t * 26 / 96)) * 26], [x + 96, 104]], 3, '#5fae7d', CAST_INK, 1.6); }
    g.fillStyle = '#3f79c4'; g.fillRect(0, 96, 390, 26); for (let i = -1; i < 9; i++) { const x = i * 50 - (t * 60) % 50; inkLine(g, [[x, 101], [x + 12, 98], [x + 25, 101]], 4, null, '#dff1ff', 2.4, true); }
    g.restore();
  }
  g.save(); if (full) { const far = leave ? Math.max(0, 1 - t / 2.2) ** 2 : 0; g.translate(50 - far * 380, 32 + top); g.scale(0.74, 0.74); } else { g.translate(0, top); if (gu && gu[2]) { g.translate(10, 0); g.scale(0.97, 0.97); } }
  g.strokeStyle = '#fff'; g.lineWidth = 4; g.setLineDash([22, 14]); g.lineDashOffset = full ? t * 160 : 0; g.beginPath(); g.moveTo(full ? -600 : 0, 124); g.lineTo(full ? 900 : 390, 124); g.stroke(); g.setLineDash([]);
  g.save(); g.translate(0, full ? Math.sin(t * 9) * 0.8 : 0);
  inkLine(g, [[14, 14], [22, 6], [352, 6], [368, 18], [376, 62], [380, 70], [380, 108], [14, 108]], 2, Y, CAST_INK, 3);
  inkLine(g, [[16, 58], [376, 58]], 5, null, '#e09a12', 3, true); if (full) { pcRoof(g, t); if (pcAll) pcDecor(g, t, false); }
  on.forEach((v, i) => {
    const x = 24 + i % 8 * 41, y = i < 8 ? 14 : 64, c = CAST[BUS[i][0]], late = fresh ? fresh.indexOf(BUS[i][0]) : -1, age = t - late * 0.12, pop = late >= 0 && age > 0 ? Math.abs(Math.sin(age * 6)) * 12 * Math.max(0, 1 - age / 4) : 0;
    g.save(); rr2(g, x, y, 36, 38, 7); g.fillStyle = v ? '#d8f0ff' : '#33477a'; g.fill(); g.clip();
    if (v) castHead(g, c, x + 18, y + 24 - pop, 0.78, fresh && fresh.includes(c.id) || full ? 7 : undefined);
    g.restore(); rr2(g, x, y, 36, 38, 7); g.strokeStyle = CAST_INK; g.lineWidth = 2.4; g.stroke();
  });
  if (full && pcAll) pcDecor(g, t, true);
  inkLine(g, inkBox(354, 26, 14, 26), 7, '#d8f0ff', CAST_INK, 2.2); inkDots(g, [[374, 92]], 5, '#fff3b0');   // 앞 유리와 등
  if (gu) busGuestsAt(g, gu, t, fresh, full);
  for (const x of [84, 306]) { inkLine(g, inkRound(x, 110, 15, 14), 1, '#3d3753', CAST_INK, 2.6); g.save(); g.translate(x, 110); g.rotate(full ? t * 8 : 0); inkLine(g, inkRound(0, 0, 6, 8), 2, '#cfd6e6', CAST_INK, 1.6); inkLine(g, [[-6, 0], [6, 0]], 3, null, CAST_INK, 1.4, true); g.restore(); }
  g.restore(); g.restore();
}
// 손님의 자리: 꼬물이는 앞 유리, 자명종 대왕은 지붕 뒤쪽 짐칸, 안바빠는 뒤 범퍼, 빵집 고양이는 지붕 앞쪽, 곧이곧대로는 지붕 가운데에 똑바로 서 있다. 우리 반 창문 얼굴을 가리지 않는다
const BUS_SPOT = [[364, 40, 40], [92, -16, 66], [4, 96, 44], [300, -24, 70], [196, -22, 66]];
function busGuestsAt(g, gu, t, fresh, full) {
  BUS_SPOT.forEach(([x, y, s], i) => {
    if (!gu[i]) return; const late = fresh ? fresh.indexOf(BUS_G + i) : -1, age = t - late * 0.12 - 0.2, pop = late >= 0 && age > 0 ? Math.abs(Math.sin(age * 6)) * 12 * Math.max(0, 1 - age / 4) : 0, k = full ? 1.15 : 1;
    guestPut(g, i, x, y - pop + (full ? Math.sin(t * 3 + i * 2) * 1.2 : 0), s * k, 0);
  });
}
function rr2(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

// 첫 화면과 명단의 버스. 새 친구가 있거나 다 탔을 때만 움직이고, 화면을 떠나면 멈춘다
let busRaf = 0;
function busShow(id, fresh, leave) {
  cancelAnimationFrame(busRaf); const c = $(id), on = busOn(), gu = busGuests(), d = Math.min(devicePixelRatio || 1, 2), t0 = performance.now(), full = busN(on) >= BUS_GO, hh = 132 + busTop(gu, full);
  c.width = 390 * d; c.height = hh * d; c.style.aspectRatio = hh === 132 ? '' : '390 / ' + hh; const g = c.getContext('2d');
  const go = now => { const t = Math.max(0, (now - t0) / 1000); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, 390, hh); busArt(g, on, t, fresh, leave, gu); if (c.offsetParent && !calm && (full || fresh && fresh.length && t < 4)) busRaf = requestAnimationFrame(go); };
  go(t0); return busN(on);
}
// 명단: 누가 언제 타는지, 탄 친구는 무슨 말을 하는지
function busCrew(leave) {
  openPage('bus');
  const on = busOn(), n = busShow('crewart', busNews(), leave);
  $('crewn').textContent = busNum(n);
  $('crewsay').textContent = n === BUS.length ? '전원 탑승! 우리 반 소풍이 제일 신난다!' : n >= BUS_GO ? '소풍 출발! 남은 친구는 달리는 버스에 올라타요' : n ? BUS_GO + '명이 타면 소풍을 떠나요' : '게임을 하다 보면 우리 반 친구가 한 명씩 타요';
  $('crew').innerHTML = BUS.map((b, i) => { const c = CAST[b[0]], [k, all] = busHave(b); return '<li' + (on[i] ? ' class="on"' : '') + '><canvas width="112" height="112"></canvas><div><b>' + c.name + '</b><span>' + (on[i] ? '"' + c.hi + '"' : b[1]) + '</span></div>' + (on[i] || all < 2 ? '' : '<em>' + k + '/' + all + '</em>') + '</li>'; }).join('');
  [...$('crew').querySelectorAll('canvas')].forEach((c, i) => { const g = c.getContext('2d'), k = CAST[BUS[i][0]]; g.scale(2, 2); if (!on[i]) g.globalAlpha = 0.35; castHead(g, k, 28, 30, k.hs === 2 ? 0.82 : 0.95); });
  const gu = busGuests(); $('guestn').textContent = busGN(gu) + '/' + GUEST.length;
  $('guests').innerHTML = GUEST.map((x, i) => '<li' + (gu[i] ? ' class="on"' : '') + ' data-g="' + i + '" tabindex="0" role="link"><canvas width="112" height="112"></canvas><div><b>' + (gu[i] ? x.name : '???') + '</b><span>' + (gu[i] ? '"' + x.hi + '"' : x.hint) + '</span></div><em>' + x.title + '</em></li>').join('');
  [...$('guests').querySelectorAll('canvas')].forEach((c, i) => { const g = c.getContext('2d'); if (!gu[i]) g.globalAlpha = 0.55; guestPut(g, i, 56, 56, 108, gu[i] ? 0 : 1); });
  $('bus').scrollTop = 0; $('crewsay').className = leave ? 'go' : ''; if (leave) buzz([30, 80, 30, 80, 60]);
}
// 명단의 손님을 누르면 그 게임으로 간다
const busGo = li => { const b = li && document.querySelector('[data-game=' + GUEST[+li.dataset.g].game + ']'); if (b) b.click(); };
$('guests').addEventListener('click', e => busGo(e.target.closest('li')));
$('guests').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); busGo(e.target.closest('li')); } });
