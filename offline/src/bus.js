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
// 새로 탄 친구 번호들. 부르면 본 것으로 적는다
function busNews() {
  const on = busOn(), seen = record('busseen'), now = on.reduce((a, v, i) => a | (v ? 1 << i : 0), 0), fresh = BUS.filter((b, i) => on[i] && !(seen >> i & 1)).map(b => b[0]);
  if (fresh.length) save.set('busseen', now | seen);
  return fresh;
}
// 열두 명부터는 내 자리가 하나 더 있어 /17이다(내가 탔으면 하나 더 센다)
const busNum = n => n >= BUS_GO ? n + (busTry(pcBoarded) ? 1 : 0) + '/' + (BUS.length + 1) : n + '/' + BUS.length;
// 첫 화면의 버스 아래 한 줄: 소풍 가는 길의 소식
function pcHomeLine() { const b = pcBook(); return !b.me ? '네 자리가 비어 있어! 타기 >' : b.done >> 4 & 1 ? '소풍 사진 ' + pcCount(b) + '/' + PC_N + ' >' : '소풍 이어 가기 >'; }
// 결과창에 붙일 한 줄
function busLine(fresh, short) {
  const n = busN(), end = id => (CAST[id].name.charCodeAt(CAST[id].name.length - 1) - 44032) % 28, a = CAST[fresh[0]].name, b = fresh[1] !== undefined && CAST[fresh[1]].name;
  const who = !b ? a + (end(fresh[0]) ? '이' : '가') : a + (end(fresh[0]) ? '이랑 ' : '랑 ') + (fresh.length > 2 ? '친구 ' + (fresh.length - 1) + '명이' : b + (end(fresh[1]) ? '이' : '가'));
  return who + ' 버스에 탔다!' + (short ? '' : n >= BUS_GO && n - fresh.length < BUS_GO ? ' 소풍 출발!' : ' ' + busNum(n));
}

// 2층 버스 옆모습. 가로 390, 세로 128 칸에 그린다. 떠난 뒤에는 산과 바다 앞을 작게 달린다. leave는 막 떠나는 장면
function busArt(g, on, t, fresh, leave) {
  const Y = '#ffc933', full = busN(on) >= BUS_GO;
  if (full) {   // 소풍 길: 하늘, 산, 바다가 지나간다
    g.save(); rr2(g, 0, 0, 390, 122, 12); g.clip(); g.fillStyle = '#8fd0f5'; g.fillRect(0, 0, 390, 122); inkDots(g, [[352, 20]], 11, '#ffe27a');
    for (let i = -1; i < 6; i++) { const x = i * 96 - (t * 26) % 96; inkLine(g, [[x, 104], [x + 48, 8 + hash(i + Math.floor(t * 26 / 96)) * 26], [x + 96, 104]], 3, '#5fae7d', CAST_INK, 1.6); }
    g.fillStyle = '#3f79c4'; g.fillRect(0, 96, 390, 26); for (let i = -1; i < 9; i++) { const x = i * 50 - (t * 60) % 50; inkLine(g, [[x, 101], [x + 12, 98], [x + 25, 101]], 4, null, '#dff1ff', 2.4, true); }
    g.restore();
  }
  g.save(); if (full) { const far = leave ? Math.max(0, 1 - t / 2.2) ** 2 : 0; g.translate(50 - far * 380, 32); g.scale(0.74, 0.74); }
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
  for (const x of [84, 306]) { inkLine(g, inkRound(x, 110, 15, 14), 1, '#3d3753', CAST_INK, 2.6); g.save(); g.translate(x, 110); g.rotate(full ? t * 8 : 0); inkLine(g, inkRound(0, 0, 6, 8), 2, '#cfd6e6', CAST_INK, 1.6); inkLine(g, [[-6, 0], [6, 0]], 3, null, CAST_INK, 1.4, true); g.restore(); }
  g.restore(); g.restore();
}
function rr2(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

// 첫 화면과 명단의 버스. 새 친구가 있거나 다 탔을 때만 움직이고, 화면을 떠나면 멈춘다
let busRaf = 0;
function busShow(id, fresh, leave) {
  cancelAnimationFrame(busRaf); const c = $(id), on = busOn(), d = Math.min(devicePixelRatio || 1, 2), t0 = performance.now(), full = busN(on) >= BUS_GO;
  c.width = 390 * d; c.height = 132 * d; const g = c.getContext('2d');
  const go = now => { const t = Math.max(0, (now - t0) / 1000); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, 390, 132); busArt(g, on, t, fresh, leave); if (c.offsetParent && !calm && (full || fresh && fresh.length && t < 4)) busRaf = requestAnimationFrame(go); };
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
  $('bus').scrollTop = 0; $('crewsay').className = leave ? 'go' : ''; if (leave) buzz([30, 80, 30, 80, 60]);
}
