// 우리 반 소풍: 열두 명이 타면 열리는 게임방의 뒷이야기. 모은 친구 한 명이 짧은 놀이 하나가 되고, 놀이마다 사진이 남는다. 설계는 docs/games/picnic.md
// 차례: 기록과 내 얼굴, 그림 도구(글, 손, 버스, 바탕, 폴라로이드), 단체 사진의 사람들, Games.picnic(정류장 흐름과 장면), 소풍 지도와 타기 화면.
// 놀이 열여섯은 picnic-a.js, picnic-b.js가 PC_PLAY[번호]에 넣는다(약속은 설계서 「놀이의 약속」). 여기 이름은 pc·PC_로 시작한다.
const PC_PLAY = {};
const PC_STOPS = [
  { name: '휴게소', who: [3, 13, 11, 5], hi: '10분만 쉬기로 했다.', bye: '40분 쉬었다.' },
  { name: '바닷가', who: [1, 8, 9, 0], hi: '바다다! 기사님이 제일 놀랐다.', bye: '모래를 반쯤 싣고 떠났다.' },
  { name: '숲', who: [10, 7, 12, 15], hi: '기사님이 지도를 거꾸로 들고 있었다.', bye: '지도를 바로 들었다. 그래도 모르겠다.' },
  { name: '별밤', who: [6, 14, 4, 2], hi: '길을 잃었다. 그런데 여기가 제일 좋다.', bye: '별이 다 나왔다. 사진 찍자!' },
];
const PC_HAIR = ['#3a2430', '#8a5a2c', '#f6c945', '#e0564a', '#2a2a44'], PC_COLS = ['#ffd23e', '#7fe0c3', '#c5a8ff', '#ff6b7d', '#8cc9ff', '#ff9eb8', '#a9e07f', '#ffb36b'];
const PC_N = 33, PC_PAPER = '#fffdf3', PC_NAVY = '#2c2140';
// 몰래 탄 손님(bus.js의 GUEST 차례: 0 꼬물이, 1 자명종 대왕, 2 안바빠, 3 빵집 고양이, 4 곧이곧대로)이 소풍에서 하는 일. 비트로 센다(꼬물이 1, 자명종 2, 안바빠 4, 고양이 8, 로봇 16)
const PC_GU = [3, 2, 0, 1];   // 정류장마다 사진에 몰래 찍히는 손님: 휴게소 빵집 고양이, 바닷가 안바빠, 숲 꼬물이, 별밤 자명종 대왕
const pcGu = () => busGuBits(busGuCache), pcGuAt = s => pcGu() >> PC_GU[s] & 1, pcRbAt = s => s === 0 && pcGu() >> 4 & 1, pcStopOf = n => PC_STOPS.findIndex(x => x.who.includes(n));

// ── 기록 ──
const pcDefault = () => { const F = RUN_FITS[runBook().fit] || RUN_FITS[0]; return { hc: F[5], hs: 4, ac: 2, cl: 3, col: F[2] }; };   // 처음 얼굴은 지각이다!의 주인공
function pcBook() {
  let b = null; try { b = JSON.parse(save.get('picnicbook')); } catch (e) {}
  if (!b || typeof b !== 'object') b = {};
  const int = (v, hi) => clamp(Math.floor(+v) || 0, 0, hi), hexc = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v), d = pcDefault(), m = b.me && typeof b.me === 'object' ? b.me : null;
  return {
    me: m ? { hc: hexc(m.hc) ? m.hc : d.hc, hs: int(m.hs, 4), ac: int(m.ac, 2), cl: int(m.cl, 3), col: hexc(m.col) ? m.col : d.col } : null,
    got: Array.from({ length: 16 }, (_, i) => int(Array.isArray(b.got) ? b.got[i] : 0, 3)), seen: int(b.seen, 65535), done: int(b.done, 63),
    shot: Array.isArray(b.shot) && b.shot.some(v => +v > 0) ? Array.from({ length: 17 }, (_, i) => int(b.shot[i], 17)) : null,
    guest: Array.isArray(b.guest) ? [int(b.guest[0], 31), int(b.guest[1], 390), int(b.guest[2], 390)] : [0, 0, 0],   // 단체 사진을 찍을 때 탄 손님(비트)과 꼬물이의 자리. 옛 저장에는 없다
  };
}
let pcAll = false, pcLive = 0, pcFromMap = false;   // pcAll: 33장을 다 모은 끝 장면을 본 적이 있나(버스 옆면이 바뀐다). pcLive: 단체 사진 카드의 번호(판이 바뀌어도 이어 센다)
const pcSaveBook = b => { pcAll = !!(b.done >> 5 & 1); save.set('picnicbook', JSON.stringify(b)); }, pcCount = b => b.got.reduce((a, m) => a + (m & 1) + (m >> 1 & 1), 0) + (b.shot && b.shot.some(v => v) ? 1 : 0);
try { pcAll = !!(pcBook().done >> 5 & 1); } catch (e) {}
const pcCrew = () => { const on = busTry(busOn) || []; return BUS.filter((b, i) => on[i]).map(b => b[0]); };   // 타 있는 친구의 번호들
const pcBoarded = () => !!pcBook().me;
// 내 얼굴: 우리 반과 같은 붓으로 그린다. 머리 색만 따로 둔다(hc 'pc')
function pcChar(m) { m = m || pcBook().me || pcDefault(); CAST_HAIR.pc = m.hc; return { id: 16, name: '나', hc: 'pc', hs: m.hs, ac: m.ac, cl: m.cl, col: m.col, face: 1 }; }
function pcTail(g, c) {   // 높이 묶은 머리(hs 4): 머리 뒤로 날린다
  const x = -7, y = -16; inkLine(g, [[x + 3, y - 4], [x - 10, y - 12], [x - 24, y - 5], [x - 31, y + 13], [x - 20, y + 9], [x - 10, y + 5]], 4, CAST_HAIR[c.hc], CAST_INK, 2.2); dcOval(g, x - 1, y, 4.6, 5.4, '#ff6fa3');
}
function pcHead(g, c, x, y, s, look, body) {
  g.save(); g.translate(x, y); g.scale(s || 1, s || 1);
  if (c.hs === 4) pcTail(g, c); else castBack(g, c, 0, 0);
  if (body) { inkLine(g, [[-24, 44], [-20, 25], [-9, 19], [9, 19], [20, 25], [24, 44]], 3, c.col, CAST_INK, 2.2); }
  castFace(g, c, 0, 0, look); g.restore();
}
function pcWho(c) {
  const w = dcKid(c);
  if (c.hs === 4) { w.back = g => pcTail(g, c); w.rear = g => { dcEars(g); inkLine(g, DC_NAPE, 9, CAST_HAIR[c.hc], CAST_INK, 2.2); inkLine(g, [[-5, -13], [5, -13], [9, 2], [7, 20], [0, 32], [-7, 20], [-9, 2]], 6, CAST_HAIR[c.hc], CAST_INK, 2.2); dcOval(g, 0, -12, 6.4, 4.4, '#ff6fa3'); }; }
  return w;
}

// ── 그림 도구 ──
function pcInk(g, s, x, y, size, fill, edge, fam, align) {   // 글: 손글씨(Gaegu)나 굵은 글씨(do). 가장자리를 둘러 어디서나 읽힌다
  g.font = (fam === 'do' ? '' : '700 ') + size + 'px ' + (fam === 'do' ? "'Do Hyeon'" : 'Gaegu') + ",'Do Hyeon',sans-serif"; g.textAlign = align || 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (edge) { g.strokeStyle = edge; g.lineWidth = Math.max(3, size * 0.2); g.strokeText(s, x, y); } g.fillStyle = fill; g.fillText(s, x, y);
}
function pcWrap(g, s, w) {   // 글을 폭 w에 맞춰 줄로 나눈다. g.font를 먼저 정해 둔다
  const out = []; let line = ''; for (const word of s.split(' ')) { const t = line ? line + ' ' + word : word; if (line && g.measureText(t).width > w) { out.push(line); line = word; } else line = t; } out.push(line); return out;
}
function pcFitInk(g, s, x, y, size, w, fill, edge, fam) { g.font = (fam === 'do' ? '' : '700 ') + size + 'px ' + (fam === 'do' ? "'Do Hyeon'" : 'Gaegu'); pcInk(g, s, x, y, Math.min(size, size * w / Math.max(w, g.measureText(s).width)), fill, edge, fam); }
function pcHand(g, x, y, tap, a) {   // 손가락 본보기. 끝이 (x, y). tap은 0~1로 누르는 동안
  const q = tap ? 1 - Math.sin(tap * 3.1416) * 0.18 : 1; g.save(); g.globalAlpha *= a === undefined ? 1 : a; g.translate(x + 3, y + 8); g.scale(q, q); g.rotate(-0.35);
  if (tap && tap < 0.6) { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3; g.beginPath(); g.arc(0, -8, 8 + tap * 36, 0, 6.2832); g.stroke(); }
  g.fillStyle = '#ffe6d2'; g.strokeStyle = '#7a4a46'; g.lineWidth = 2.4; rr2(g, -9, 2, 18, 46, 9); g.fill(); g.stroke(); rr2(g, -9, -8, 18, 24, 9); g.fill(); g.stroke(); g.restore();
}
// 본보기 손가락 k: tap mash hold drag scrub off. 2.2초마다 되풀이한다
function pcHint(g, h, t) {
  const k = (t % 2.2) / 2.2, ease = f => f * f * (3 - 2 * f), x2 = h.x2 === undefined ? h.x : h.x2, y2 = h.y2 === undefined ? h.y : h.y2;
  if (h.k === 'tap') { const n = k < 0.45 ? 1 - Math.pow(1 - k / 0.45, 3) : 1; pcHand(g, h.x + 24 * (1 - n), h.y + 50 * (1 - n), k > 0.45 && k < 0.8 ? (k - 0.45) / 0.35 : 0); }
  else if (h.k === 'mash') { const q = (t % 0.55) / 0.55; pcHand(g, h.x, h.y + (q < 0.5 ? q * 18 : (1 - q) * 18), q < 0.7 ? q / 0.7 : 0); }
  else if (h.k === 'hold') { pcHand(g, h.x, h.y + 6, 0.5); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 5; g.beginPath(); g.arc(h.x, h.y, 24, -1.57, -1.57 + 6.28 * k); g.stroke(); }
  else if (h.k === 'off') { const a = k < 0.5 ? 1 : 0.25; pcHand(g, h.x + (k < 0.5 ? 0 : (k - 0.5) * 70), h.y + (k < 0.5 ? 0 : (k - 0.5) * 80), 0, a); g.strokeStyle = '#e5484d'; g.lineWidth = 6; g.globalAlpha = 0.9; g.beginPath(); g.arc(h.x, h.y - 6, 26, 0, 6.3); g.moveTo(h.x - 18, h.y - 24); g.lineTo(h.x + 18, h.y + 12); g.stroke(); g.globalAlpha = 1; }
  else {   // drag, scrub: 두 점 사이를 오간다
    const f = h.k === 'scrub' ? 0.5 - Math.cos(k * 12.566) / 2 : ease(k < 0.8 ? k / 0.8 : 1), px = h.x + (x2 - h.x) * f, py = h.y + (y2 - h.y) * f;
    g.save(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 5; g.setLineDash([2, 12]); g.lineCap = 'round'; g.beginPath(); g.moveTo(h.x, h.y); g.lineTo(x2, y2); g.stroke(); g.restore(); pcHand(g, px, py, 0.5);
  }
}
// 소풍 버스 옆모습. (x, y)가 바퀴 밑 가운데, 폭 300. o: t 바퀴, heads 창가 얼굴(CAST 모양 글) 여덟, night, door 문 열림 0~1, look 표정
function pcBus(g, x, y, s, o) {
  o = o || {}; g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = g.lineCap = 'round';
  inkLine(g, [[-150, -84], [-142, -98], [128, -98], [144, -84], [150, -44], [150, -14], [-150, -14]], 2, o.night ? '#caa03a' : '#ffc933', CAST_INK, 3);
  inkLine(g, [[-148, -48], [148, -48]], 5, null, o.night ? '#a87a20' : '#e09a12', 3, true);
  for (let i = 0; i < 8; i++) {
    const wx = -140 + i * 33; inkLine(g, inkBox(wx, -90, 28, 36), 7 + i, o.night ? '#2f3f72' : '#d8f0ff', CAST_INK, 2.2); const c = o.heads && o.heads[i];
    if (c) { g.save(); g.beginPath(); g.rect(wx, -90, 28, 36); g.clip(); castHead(g, c, wx + 14 + (o.sway ? Math.sin(o.t * 2 + i) * 3 : 0), -62 + (o.sway ? Math.sin(o.t * 2.6 + i * 2) * 2 : 0), 0.56, o.look); g.restore(); }
  }
  inkLine(g, inkBox(122, -92, 20, 38), 3, o.night ? '#2f3f72' : '#d8f0ff', CAST_INK, 2.2); inkDots(g, [[143, -26]], 5, '#fff3b0');
  const open = o.door || 0; inkLine(g, inkBox(92, -48, 28, 34), 4, open ? '#3a2a4a' : '#d8f0ff', CAST_INK, 2.2);   // 문
  if (open < 1) inkLine(g, inkBox(92 + open * 26, -48, 28 - open * 26, 34), 5, '#ffe9a0', CAST_INK, 2);
  for (const wx of [-92, 70]) { inkLine(g, inkRound(wx, -14, 17, 14), 1, '#3d3753', CAST_INK, 2.6); g.save(); g.translate(wx, -14); g.rotate((o.t || 0) * 8); inkLine(g, inkRound(0, 0, 6, 8), 2, '#cfd6e6', CAST_INK, 1.6); inkLine(g, [[-6, 0], [6, 0]], 3, null, CAST_INK, 1.4, true); g.restore(); }
  if (o.gu) PC_BUSG.forEach(([x, y, z], i) => { if (o.gu >> i & 1) guestPut(g, i, x, y, z, 0); });   // 손님: 앞 유리, 지붕 뒤, 뒤 범퍼, 지붕 앞, 지붕 가운데(로봇)
  g.restore();
}
const PC_BUSG = [[132, -66, 44], [-92, -121, 74], [-157, -40, 56], [66, -133, 84], [-14, -135, 80]];

// ── 바탕: 상자 밖까지 이어 칠하고, 한 번 그려 캔버스에 둔다 ──
const pcBgs = {};
function pcBackdrop(g, bg, key, deco) {
  const oy = (H - 560) / 2, gy = oy + bg[2], fill = q => {
    const sky = q.createLinearGradient(0, 0, 0, gy); sky.addColorStop(0, bg[0]); sky.addColorStop(1, css(mix(hex(bg[0].length === 7 ? bg[0] : '#ffffff'), [255, 255, 255], 0.28))); q.fillStyle = sky; q.fillRect(0, 0, W, gy); q.fillStyle = bg[1]; q.fillRect(0, gy, W, H - gy);
    q.fillStyle = 'rgba(0,0,0,.12)'; q.fillRect(0, gy, W, 3);
  };
  if (!deco) return fill(g);   // 놀이 바탕은 두 색뿐이라 바로 칠한다. 화면만 한 캔버스를 놀이마다 두면 태블릿에서 200MB가 넘는다
  const id = key + ':' + cv.width + 'x' + cv.height + ':' + bg[2]; let c = pcBgs[id];
  if (!c) {
    if (Object.keys(pcBgs).length > 3) for (const k in pcBgs) delete pcBgs[k];
    c = pcBgs[id] = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const q = c.getContext('2d'); q.scale(cv.width / W, cv.width / W); fill(q); q.translate((W - 390) / 2, oy); deco(q);
  }
  g.drawImage(c, 0, 0, W, H);
}
const pcTree = (g, x, y, s, k) => { inkLine(g, inkBox(x - 5 * s, y - 20 * s, 10 * s, 22 * s), k, '#9a6a3a', CAST_INK, 2); for (let i = 0; i < 3; i++) inkLine(g, [[x - (34 - i * 6) * s, y - (14 + i * 26) * s], [x, y - (58 + i * 26) * s], [x + (34 - i * 6) * s, y - (14 + i * 26) * s]], k + i, i % 2 ? '#2f7a43' : '#3f8f4f', CAST_INK, 2.2); };
const PC_PLACE = [
  { bg: ['#bfe3f7', '#a3a8b8', 330], deco(g) {   // 휴게소
    inkLine(g, inkBox(215, 205, 150, 125), 1, '#fff3d6', CAST_INK, 3); inkLine(g, [[205, 205], [290, 170], [375, 205]], 2, '#e5484d', CAST_INK, 3); inkLine(g, inkBox(248, 218, 84, 30), 3, '#2f6fd0', CAST_INK, 2.4); pcInk(g, '휴게소', 290, 233, 22, '#fff', null, 'do');
    inkLine(g, inkBox(232, 262, 36, 68), 4, '#bfe3f7', CAST_INK, 2.4); inkLine(g, inkBox(322, 258, 34, 72), 5, '#e5484d', CAST_INK, 2.4); for (const [x, y] of [[327, 266], [341, 266], [327, 282], [341, 282]]) inkLine(g, inkBox(x, y, 10, 11), 6, '#fff', CAST_INK, 1.4);
    inkLine(g, [[40, 330], [40, 200]], 3, null, CAST_INK, 5, true); inkDots(g, [[40, 196]], 10, '#fff3b0'); g.strokeStyle = CAST_INK; g.lineWidth = 2.4; g.beginPath(); g.arc(40, 196, 10, 0, 7); g.stroke();
    g.strokeStyle = '#fff'; g.lineWidth = 4; g.setLineDash([26, 16]); for (const x of [70, 150, 230, 310, 390]) { g.beginPath(); g.moveTo(x - 20, 352); g.lineTo(x - 50, 440); g.stroke(); } g.setLineDash([]);
  } },
  { bg: ['#9bd8f5', '#f2dca4', 300], deco(g) {   // 바닷가
    inkDots(g, [[320, 90]], 30, '#ffe27a'); g.strokeStyle = CAST_INK; g.lineWidth = 2.4; g.beginPath(); g.arc(320, 90, 30, 0, 7); g.stroke(); g.fillStyle = '#4a8fd6'; g.fillRect(-60, 215, 520, 85); g.fillStyle = CAST_INK; g.fillRect(-60, 213, 520, 3);
    for (let r = 0; r < 3; r++) for (let i = -1; i < 7; i++) inkLine(g, [[i * 64 + r * 22, 232 + r * 24], [i * 64 + 14 + r * 22, 226 + r * 24], [i * 64 + 32 + r * 22, 232 + r * 24]], 3 + i + r, null, '#e3f4ff', 3, true);
    inkLine(g, [[92, 380], [96, 300]], 2, null, '#8a5a2c', 5, true); inkLine(g, [[44, 304], [94, 266], [144, 304]], 3, '#ff7d6b', CAST_INK, 2.6); inkLine(g, [[70, 292], [94, 266], [118, 292]], 4, '#fff', CAST_INK, 1.6, true);
    for (const [x, y] of [[190, 120], [240, 150], [70, 140]]) inkLine(g, [[x - 12, y + 4], [x - 5, y - 4], [x, y + 2], [x + 5, y - 4], [x + 12, y + 4]], x, null, CAST_INK, 2.4, true);
    inkLine(g, inkRound(310, 390, 26, 12, 14), 5, '#f6a2a6', CAST_INK, 2.4); for (const [x, y] of [[270, 420], [350, 440]]) inkLine(g, [[x - 14, y], [x, y - 10], [x + 14, y]], x, null, '#c9a76a', 3, true);
  } },
  { bg: ['#c8ecd0', '#6fae67', 320], deco(g) {   // 숲
    for (let i = 0; i < 9; i++) pcTree(g, 20 + i * 46 + hash(i) * 16, 322 + hash(i + 9) * 10, 0.62 + hash(i + 3) * 0.3, i);
    inkLine(g, [[190, 372], [190, 270]], 1, null, '#8a5a2c', 7, true); inkLine(g, [[142, 252], [236, 252], [246, 270], [236, 286], [142, 286]], 2, '#f2d9a0', CAST_INK, 2.6); pcInk(g, '여기?', 192, 269, 24, CAST_INK, null);
    for (let i = 0; i < 12; i++) inkLine(g, [[40 + i * 30, 380 + hash(i) * 60], [44 + i * 30, 366 + hash(i) * 60], [50 + i * 30, 380 + hash(i) * 60]], i, null, '#3f8f4f', 2.4, true);
  } },
  { bg: ['#1b2150', '#26356c', 335], deco(g) {   // 별밤
    for (let i = 0; i < 40; i++) inkDots(g, [[hash(i) * 390, hash(i + 40) * 280]], 1 + hash(i + 80) * 1.8, '#fff6c8'); inkDots(g, [[310, 84]], 30, '#fff3b0'); inkDots(g, [[322, 76]], 26, '#1b2150');
    inkLine(g, [[-20, 335], [60, 280], [150, 300], [230, 262], [330, 300], [420, 270], [420, 335]], 6, '#1f2c5c', '#3b4a86', 2.4);
    for (let i = 0; i < 14; i++) inkDots(g, [[20 + hash(i + 5) * 350, 360 + hash(i + 25) * 120]], 2.2, '#ffe27a');
  } },
];

// ── 폴라로이드: 한 번 그려 캔버스에 둔다 ──
const pcCards = {};
function pcFrame(g, w, ph, caps, gold, draw) {   // 사진틀. 위 15에서 ph 정사각 칸에 draw가 그린다. 아래에 손글씨 한두 줄
  const h = ph + 30 + caps.length * 30 + 12; g.save(); g.fillStyle = 'rgba(40,30,70,.2)'; g.fillRect(5, 7, w, h); g.restore();
  inkLine(g, inkBox(0, 0, w, h), 3, gold ? '#ffe9a0' : PC_PAPER, gold ? '#d99a12' : '#5b5576', gold ? 6 : 2.4); g.save(); g.beginPath(); g.rect(15, 15, ph, ph); g.clip(); g.translate(15, 15); draw(g, ph); g.restore();
  g.strokeStyle = '#5b5576'; g.lineWidth = 1.6; g.strokeRect(15, 15, ph, ph); caps.forEach((s, i) => pcInk(g, s, w / 2, 15 + ph + 30 + i * 30, 26, '#3b3a5a'));
  g.save(); g.translate(w / 2, 4); g.rotate(-0.04); g.fillStyle = 'rgba(255,226,110,.78)'; g.fillRect(-30, -10, 60, 20); g.restore(); return h;
}
function pcCard(key, k, w, ph, capsOf, gold, draw) {   // 배율 k로 만든 사진 한 장 캔버스. 같은 것은 다시 그리지 않는다
  const id = key + '@' + k; if (pcCards[id]) return pcCards[id];
  const g0 = document.createElement('canvas').getContext('2d'); g0.font = '700 26px Gaegu'; const caps = capsOf(g0, w - 30), c = document.createElement('canvas'), h = ph + 30 + caps.length * 30 + 12;
  c.width = Math.ceil((w + 8) * k); c.height = Math.ceil((h + 10) * k); const g = c.getContext('2d'); g.scale(k, k); g.lineJoin = 'round'; pcFrame(g, w, ph, caps, gold, draw); pcCards[id] = c; return c;
}
const pcLines = s => (g, w) => pcWrap(g, s, w).slice(0, 2);
const PC_SNAP = [[54, 332, 96, 0], [300, 214, 56, 3], [330, 62, 66, 0], [62, 62, 78, 0]];   // 사진 칸(390) 안에서 손님이 몰래 찍히는 자리 [x, y, 크기]: 휴게소 구석, 바닷가 저 멀리, 숲 나뭇잎 위, 별밤 하늘
// 휴게소 사진 여덟 장마다 원래 그림(강아지, 상 위 음식, 막대, 아이스크림 …)을 피해 고른 로봇의 자리 [x, 발 y, 크기]. 고양이는 왼쪽 아래. 머리 위에 작은 「WC」 표지를 달아 화장실 줄의 맨 뒤임을 읽히게 한다
const PC_SNAPRB = { 3: { 1: [40, 250, 72], 0: [36, 282, 66] }, 13: { 1: [345, 332, 74], 0: [352, 342, 78] }, 11: { 1: [362, 360, 70], 0: [355, 240, 66] }, 5: { 1: [352, 372, 70], 0: [350, 320, 68] } };
function pcSnapRobot(g, n, won) {
  const [x, y, z] = PC_SNAPRB[n][won ? 1 : 0], top = y - 0.9 * z - 13;
  guestPut(g, 4, x, y - 0.46 * z, z, 0);
  inkLine(g, [[x, top + 9], [x, top + 15]], 1, null, CAST_INK, 2, true); inkDots(g, [[x, top]], 11, CAST_INK); inkDots(g, [[x, top]], 9, '#2f6fd0'); pcInk(g, 'WC', x, top + 1, 12, '#fff', null, 'do');
}
function pcSnapGuest(g, s, sn, rb, n, won) {   // 있던 사진 위에 얹어 그린다(놀이 파일의 still은 그대로). 난수와 시간을 쓰지 않는다
  if (rb) pcSnapRobot(g, n, won);
  if (!sn) return;
  let [x, y, z, k] = PC_SNAP[s];
  if (s === 2) { inkLine(g, [[x + 40, y - 70], [x + 14, y + 10]], 3, null, '#6a4a2a', 4, true); inkLine(g, [[x - 44, y + 22], [x - 26, y - 6], [x + 16, y - 6], [x + 46, y + 14], [x + 18, y + 38], [x - 22, y + 38]], 4, '#4fa85a', CAST_INK, 2.6); inkLine(g, [[x - 38, y + 24], [x + 40, y + 16]], 5, null, '#2f7a43', 2, true); y -= 20; }
  guestPut(g, PC_GU[s], x, y, z, k);
}
function pcShotCard(n, won, k) {   // 놀이 n의 기념사진(won)이나 웃긴 사진. 그 정류장의 손님이 타 있으면 몰래 찍혀 있다
  const P = PC_PLAY[n] || {}, s = pcStopOf(n), sn = s >= 0 && pcGuAt(s), rb = s >= 0 && pcRbAt(s);
  return pcCard('p' + n + (won ? 'w' : 'n') + (sn ? 'g' : '') + (rb ? 'r' : ''), k, 270, 240, pcLines((won ? P.win : P.ng) || ''), false, (g, sz) => {
    g.scale(sz / 390, sz / 390); try { P.still(g, won); } catch (e) { g.fillStyle = '#ddd'; g.fillRect(0, 0, 390, 390); }
    if (sn || rb) pcSnapGuest(g, s, sn, rb, n, won);
  });
}
function pcBlankCard(n, boarded, k) {   // 아직 안 찍은 칸: 얼굴 그림자. 안 탄 친구는 물음표
  return pcCard('b' + n + (boarded ? 1 : 0), k, 270, 240, () => [boarded ? '아직' : '???'], false, (g, s) => {
    g.fillStyle = boarded ? '#cfd6e6' : '#b8bfd0'; g.fillRect(0, 0, s, s);
    if (boarded) { const t = document.createElement('canvas'); t.width = t.height = s; const q = t.getContext('2d'); castHead(q, CAST[n], s / 2, s / 2 - 10, 3.2, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = '#6a739a'; q.fillRect(0, 0, s, s); g.globalAlpha = 0.6; g.drawImage(t, 0, 0); g.globalAlpha = 1; }
    else pcInk(g, '?', s / 2, s / 2, 150, '#fff', '#8a93ad', 'do');
  });
}
const pcGroupLine = (a, n) => a === n ? '기적이다. 다시는 못 찍는다.' : a >= 12 ? '이 정도면 성공이다.' : a >= 6 ? '우리 반답다.' : '누가 봐도 우리 반이다.';
const pcBits = n => { let k = 0; for (; n; n >>= 1) k += n & 1; return k; };
const pcGroupCaps = (n, a, gl) => (g0, w) => { const one = n + '명 중 ' + a + '명이 앞을 봤다'; return gl && gl[0] ? pcWrap(g0, one + '. 손님 ' + ['', '하나', '둘', '셋', '넷', '다섯'][pcBits(gl[0])] + '도 찍혔다.', w).slice(0, 2).concat(pcGroupLine(a, n)) : [one, pcGroupLine(a, n)]; };   // 글: 「17명 중 14명이 앞을 봤다. 손님 둘도 찍혔다.」와 한마디
function pcGroupCard(shot, k, gs) {   // 단체 사진. 몇 명이 앞을 봤나가 글로 붙고, 손님이 찍혔으면 따로 센다. gs는 [손님 비트, 꼬물이 x, y]
  const n = shot.filter(v => v).length, a = shot.filter(v => v === 1).length, gl = gs && gs[0] ? gs : null;
  return pcCard('g' + shot.join('-') + JSON.stringify(pcBook().me) + (gl ? '|' + gl.join('.') : ''), k, 330, 300, pcGroupCaps(n, a, gl), a === n && n > 0, (g, s) => { g.scale(s / 390, s / 390); pcCrowd(g, pcPeople(shot), 0, false, gl); });
}

// ── 단체 사진의 사람들 ──
// 줄(뒤에서 앞으로)과 자리. 딴짓 열네 가지는 자세(PC_DEV)와 덧그림(PC_PROP)이 저마다 달라 그림만 봐도 갈린다
const PC_ROWS = [[9, 1, 0, 12, 8], [10, 11, 13, 3], [2, 6, 7, 14], [5, 15, 16, 4]], PC_FEET = [134, 208, 286, 376], PC_SC = [0.78, 0.9, 1.0, 1.15], PC_OFF = [0, -21, 21, 0];
function pcSlot(id) {
  for (let r = 0; r < 4; r++) { const i = PC_ROWS[r].indexOf(id); if (i >= 0) { const n = PC_ROWS[r].length; return { r, i, x: n === 5 ? 195 + (i - 2) * 76 : 195 + (i - 1.5) * 84 + PC_OFF[r], y: PC_FEET[r], s: PC_SC[r] }; } }
}
const pcH = (a, b, c, d) => [[a, b], [c, d]], PC_FRONT = Object.assign({}, DC_STAND, { H: pcH(-12, -19, 12, -19), f: 1 });
const PC_SHY = 0.8;   // 풀린 아이는 이만큼은 다시 딴짓에 푹 빠져 있어서 누르지 못한다(한 명을 계속 붙잡을 수는 없다)
const PCW = Math.PI / 2;   // 딴짓의 움직임은 4초마다 되풀이된다(사진에 저장할 때 장면값을 0.25초 단위로 좁히려고). 빠르기는 PCW의 정수배
const PC_DEV = {
  0: t => ({ H: pcH(-9, -68, 9, -68), f: 5, h: [0, -3, -0.2], r: -0.08, wow: 1 }),
  1: t => ({ H: pcH(-11, -87, 11, -87), y: -9, l: [-6, -9], m: [6, -9], h: [0, -3, 0], f: 1 }),
  2: t => ({ H: pcH(-13, -30, 13, -30), r: 0.3, y: 4, h: [-3, 2, -0.3], f: 2, bubble: 0.5 + 0.5 * Math.sin(t * PCW) }),
  3: t => ({ H: pcH(-14 + Math.sin(t * PCW * 9) * 8, -50, 14 - Math.sin(t * PCW * 9) * 8, -50), r: 0.22, l: [-9, -Math.max(0, Math.sin(t * PCW * 9)) * 8], m: [9, -Math.max(0, -Math.sin(t * PCW * 9)) * 8], f: 5 }),
  5: t => ({ H: pcH(-17, -86 + Math.sin(t * PCW * 6) * 16, 17, -86 - Math.sin(t * PCW * 6) * 16), y: -Math.abs(Math.sin(t * PCW * 4)) * 7, h: [0, -2, Math.sin(t * PCW * 3) * 0.1], f: 7 }),
  6: t => ({ H: pcH(-4, -40, 4, -40), f: 6, h: [0, -2, Math.sin(t * PCW * 2) * 0.12], r: Math.sin(t * PCW * 2) * 0.05 }),
  7: t => ({ H: pcH(-12, -19, 25, -68), h: [Math.sin(t * PCW) * 3, 0, Math.sin(t * PCW) * 0.15], f: 1 }),
  8: t => ({ H: pcH(-12, -19, 12, -19), h: [6, -1, 0.3], r: 0.06, f: 4 }),
  9: t => ({ H: pcH(-15, -86, 15, -86), y: -30 - Math.sin(t * PCW * 2) * 4, l: [-7, -18], m: [7, -14], f: 7 }),
  10: t => ({ H: pcH(-12, -19, 30, -60 + Math.sin(t * PCW * 5) * 9), h: [3, 0, 0.15], f: 5 }),
  11: t => ({ H: pcH(-12, -19, 16, -34), r: 0.28, y: 2, h: [4, 2, 0.25], f: 5 }),
  12: t => ({ H: pcH(-12, -19, 12, -88), h: [0, -4, -0.28], r: -0.04, f: 0 }),
  13: t => ({ H: pcH(-8, -64, 12, -19), f: Math.sin(t * PCW * 6) > 0 ? 5 : 1 }),
  14: t => ({ H: pcH(-8, -38, 8, -38), y: 6, r: 0.18 + Math.sin(t * PCW * 9) * 0.04, h: [0, 4, 0.2], f: 7, sweat: 1 }),
};
const pcStarShape = (g, x, y, r, c) => inkLine(g, dcStar(x, y, r), 3, c, CAST_INK, 1.2);
const pcNote = (g, x, y, c) => { inkLine(g, inkRound(x, y, 5, 8, 3.6), 1, c, CAST_INK, 1.6); inkLine(g, [[x + 5, y], [x + 5, y - 16], [x + 11, y - 12]], 2, null, CAST_INK, 2, true); };
const PC_PROP = {   // 딴짓의 덧그림. 발 밑이 (0, 0)이고 사람의 몸 크기로 그린다. k는 딴짓의 정도
  0: (g, t, k) => { for (let i = 0; i < 3; i++) { const q = (t * 3 + i / 3) % 1; g.strokeStyle = '#e5484d'; g.lineWidth = 3.2; g.globalAlpha = k * (1 - q * 0.8); g.beginPath(); g.arc(0, -66, 14 + q * 22, -0.9, 0.9); g.stroke(); g.beginPath(); g.arc(0, -66, 14 + q * 22, 2.24, 4.04); g.stroke(); } g.globalAlpha = 1; pcInk(g, '으아악!', 0, -118 - Math.abs(Math.sin(t * PCW * 6)) * 4, 30, '#ff6b5e', CAST_INK); },
  1: (g, t, k) => { pcInk(g, '1', 30, -112 + Math.sin(t * PCW * 2) * 3, 40, '#ffc933', CAST_INK, 'do'); },
  2: (g, t, k) => { for (let i = 0; i < 3; i++) { const q = (t * 0.75 + i / 3) % 1; pcInk(g, 'Z', 24 + q * 14, -80 - q * 44, 22 + i * 6, '#dfe9ff', CAST_INK); } },
  3: (g, t, k) => { g.strokeStyle = 'rgba(44,33,64,.55)'; g.lineWidth = 3.4; g.lineCap = 'round'; for (const [y, l] of [[-30, 26], [-52, 34], [-72, 24]]) { g.beginPath(); g.moveTo(-26 - l, y); g.lineTo(-26, y); g.stroke(); } pcInk(g, '후다닥', -22, -112, 26, '#fff', CAST_INK); },
  5: (g, t, k) => { pcStarShape(g, -34, -84 + Math.sin(t * PCW * 3) * 6, 8, '#fff27a'); pcStarShape(g, 36, -96 + Math.sin(t * PCW * 2 + 1) * 6, 10, '#ff9ec2'); pcStarShape(g, 30, -52, 6, '#8cc9ff'); },
  6: (g, t, k) => { for (let i = 0; i < 3; i++) { const q = (t * 0.75 + i / 3) % 1; pcNote(g, -16 + i * 20, -84 - q * 40, ['#ff7eb0', '#4fb3ff', '#ffc933'][i]); } },
  7: (g, t, k) => { pcInk(g, String(1 + Math.floor(t * 2) % 8), 38, -92 + Math.sin(t * PCW * 4) * 3, 36, '#fff', CAST_INK, 'do'); },
  8: (g, t, k) => { g.strokeStyle = CAST_INK; g.lineWidth = 3; g.setLineDash([6, 7]); g.beginPath(); g.moveTo(14, -72); g.lineTo(58, -78); g.stroke(); g.setLineDash([]); pcInk(g, '?', 66, -88, 28, '#ffc933', CAST_INK, 'do'); },
  9: (g, t, k) => { g.strokeStyle = 'rgba(44,33,64,.5)'; g.lineWidth = 3; g.lineCap = 'round'; for (const x of [-12, 0, 12]) { g.beginPath(); g.moveTo(x, -8 + Math.sin(t * PCW * 4 + x) * 2); g.lineTo(x, -22); g.stroke(); } },
  10: (g, t, k) => { pcInk(g, '이리 와!', 42, -112, 26, '#fff', CAST_INK); },
  12: (g, t, k) => { inkLine(g, [[-34, -118], [-30, -130], [-14, -134], [-6, -126], [8, -130], [20, -118], [10, -108], [-28, -108]], 6, '#fff', CAST_INK, 2.2); },
  13: (g, t, k) => { g.save(); g.translate(-12, -66); g.scale(1.1, 1.1); castSnack(g, 1, 0, 0); g.restore(); },
  14: (g, t, k) => { pcInk(g, '하하하', 0, -116 + Math.abs(Math.sin(t * PCW * 8)) * -4, 28, '#fff27a', CAST_INK); },
};
const pcWhos = {};
// 사람 하나. o는 { k 딴짓의 정도(0 앞, 1 딴짓), x 자리 바꾸기, run 달리는 중 }, nb는 옆 아이가 소리를 지르고 있나
function pcPerson(g, id, o, t, me, nb) {
  const S = pcSlot(id), c = id === 16 ? me : CAST[id], dev = PC_DEV[id], kk = dev ? o.k : 0; t = o.t === undefined ? t : o.t; let who = id === 16 ? pcWho(me) : pcWhos[id] || (pcWhos[id] = dcKid(c)), x = o.x === undefined ? S.x : o.x, p;
  if (o.run) p = Object.assign({}, PC_FRONT, { r: 0.2, f: 5, H: pcH(-14 + Math.sin(t * 15) * 9, -48, 14 - Math.sin(t * 15) * 9, -48), l: [-9, -Math.max(0, Math.sin(t * 15)) * 9], m: [9, -Math.max(0, -Math.sin(t * 15)) * 9] });
  else if (dev && kk > 0.001) { const d = dev(t); p = dcMix(PC_FRONT, d, kk); p.f = kk > 0.5 ? d.f : 1; p.wow = kk > 0.5 ? d.wow : 0; p.sweat = kk > 0.5 ? t : 0; p.bubble = kk > 0.5 ? d.bubble : 0; }
  else p = Object.assign({}, PC_FRONT, id === 15 ? { f: 0 } : {});
  if (nb && kk < 0.5) { p.f = 6; p.up = [5, 5]; }
  if (id === 7 && kk > 0.5) who = Object.assign({}, who, { face: g => who.rear(g), back: null });   // 뒤돌아 선다
  if (id === 3) x += kk * 90;   // 화면 밖으로 반쯤 나간다
  g.save(); g.translate(x, S.y); g.scale(S.s, S.s);
  g.fillStyle = 'rgba(20,20,50,.28)'; g.beginPath(); g.ellipse(0, 1, id === 9 && kk > 0.5 ? 15 : 22, 6, 0, 0, 7); g.fill();
  if (o.dy) g.translate(0, -o.dy); dcDoll(g, who, p); if (kk > 0.3 && PC_PROP[id]) { g.globalAlpha = Math.min(1, (kk - 0.3) * 3); PC_PROP[id](g, t, kk); g.globalAlpha = 1; }
  if (o.sus && Math.floor(t * 6) % 2) pcInk(g, '…', 0, -104, 36, '#fff', CAST_INK);   // 풀리기 전의 움찔
  g.restore();
}
const pcPhase = t => Math.round(((t % 4 + 4) % 4) / 0.25) % 16;   // 딴짓의 장면을 0.25초 단위로
const pcPeople = shot => { const w = {}; shot.forEach((v, i) => { if (v) w[i] = v >= 2 ? { k: 1, t: (v - 2) * 0.25 } : { k: 0 }; }); return w; };   // 저장된 값(0 없음, 1 앞, 2~17 딴짓의 장면) → 모습
// 별밤 언덕: 별, 달, 언덕. 상자 밖까지 이어지게 옆으로 넓게 그린다
function pcNight(g) {
  for (let i = 0; i < 70; i++) inkDots(g, [[hash(i) * 790 - 200, hash(i + 40) * 300 - 120]], 0.8 + hash(i + 80) * 1.5, '#fff6c8');
  g.save(); g.beginPath(); g.arc(334, 36, 20, 0, 7); g.clip(); g.fillStyle = '#fff3b0'; g.beginPath(); g.rect(300, 10, 70, 60); g.arc(343, 30, 17, 0, 7); g.fill('evenodd'); g.restore();
  inkLine(g, [[-600, 96], [90, 70], [200, 88], [300, 64], [990, 92], [990, 500], [-600, 500]], 8, '#35508a', '#4a63a4', 2.4); inkLine(g, [[-600, 150], [120, 128], [260, 140], [990, 122], [990, 500], [-600, 500]], 9, '#2a6a5c', '#3f8f7a', 2.4); inkLine(g, [[-600, 232], [160, 218], [300, 228], [990, 214], [990, 500], [-600, 500]], 10, '#27604f', '#3f8f7a', 2.4);
}
// 단체 사진 한 장면(390×390). who는 {번호: pcPerson의 o}이고 없는 사람은 그리지 않는다. 같은 입력이면 늘 같은 그림이다. live면 바탕은 상자 밖까지 뼈대가 칠해 두었다
const PC_CROWDG = [null, [40, 34, 52], [30, 268, 40, 3], [24, 358, 48], [362, 351, 68]];   // 4 로봇: 맨 앞줄 오른쪽 끝에서 한 걸음 앞에 똑바로 서 있다(사람들 앞에 그린다). 안바빠는 왼쪽으로 비켜 준다   // 단체 사진 가장자리의 손님 [x, y, 크기]. 꼬물이는 손가락을 따라온다(gs의 자리)
function pcCrowd(g, who, t, live, gs, germ) {
  const me = pcChar(); g.save(); if (!live) { g.beginPath(); g.rect(0, 0, 390, 390); g.clip(); const sky = g.createLinearGradient(0, 0, 0, 160); sky.addColorStop(0, '#141a45'); sky.addColorStop(1, '#3a4a8c'); g.fillStyle = sky; g.fillRect(0, 0, 390, 390); pcNight(g); }
  const yell = who[0] && who[0].k > 0.5;
  if (gs && gs[0]) for (let i = 1; i < 4; i++) if (gs[0] >> i & 1) { const [x, y, z, k] = PC_CROWDG[i]; guestPut(g, i, x, y, z, k || 0); }   // 사람들 뒤: 하늘의 자명종 대왕, 가장자리의 안바빠와 고양이
  PC_ROWS.forEach(r => r.forEach((id, i) => { if (who[id]) pcPerson(g, id, who[id], t + id * 0.37, me, yell && Math.abs(i - r.indexOf(0)) === 1 && r.indexOf(0) >= 0); }));
  if (gs && gs[0] & 16) { const [x, y, z] = PC_CROWDG[4]; guestPut(g, 4, x, y, z, 0); }   // 로봇: 사람들 앞
  if (gs && gs[0] & 1) geGerm(g, gs[1], gs[2], 12, { id: 2, t: germ ? t : 0, dir: germ ? germ.dir : 0, v: germ ? germ.v : 0 });   // 꼬물이: 마지막에 누른 곳
  g.restore();
}

// ── 장면 도구 ──
PC_PLACE.push({ bg: ['#ffd9a8', '#a3a8b8', 340], deco(g) {   // 4: 학교 앞(타는 곳)
  inkLine(g, inkBox(30, 170, 210, 170), 1, '#fff3d6', CAST_INK, 3); inkLine(g, [[18, 170], [135, 120], [252, 170]], 2, '#e5484d', CAST_INK, 3); inkLine(g, inkBox(70, 190, 130, 30), 3, '#2f6fd0', CAST_INK, 2.4); pcInk(g, '모눈초등학교', 135, 205, 20, '#fff', null, 'do');
  for (const x of [50, 100, 150, 200]) inkLine(g, inkBox(x - 12, 236, 24, 30), x, '#bfe3f7', CAST_INK, 2.2); inkLine(g, inkBox(120, 290, 30, 50), 9, '#9a6a3a', CAST_INK, 2.4);
  inkLine(g, [[330, 340], [330, 150]], 4, null, CAST_INK, 5, true); inkLine(g, [[330, 154], [378, 168], [330, 184]], 5, '#ff7d6b', CAST_INK, 2.2);
} });
const pcHeadsOf = (crew, me) => crew.slice(0, 7).map(i => CAST[i]).concat([me]);   // 버스 창가의 얼굴 여덟
function pcLids(g, f) {   // 눈꺼풀: 위아래에서 감겨 온다(0 열림, 1 감김)
  if (f <= 0) return; const h = H / 2 * f, bow = Math.min(70, h * 0.6); g.fillStyle = '#05030c';
  g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, h); g.quadraticCurveTo(W / 2, h + bow, 0, h); g.fill();
  g.beginPath(); g.moveTo(0, H); g.lineTo(W, H); g.lineTo(W, H - h); g.quadraticCurveTo(W / 2, H - h - bow, 0, H - h); g.fill();
}
function pcLunch(g, x, y, ok) {   // 빵집 고양이가 싼 샌드위치(도시락 하나). 왼쪽 위가 (x, y), 폭 24. 엎어지면 뒤집혀 있다
  g.save(); g.translate(x + 11, y + 10); g.scale(0.92, 0.92); if (!ok) g.rotate(2.6); g.translate(-12, -11);
  inkLine(g, [[2, 14], [22, 14], [23, 19], [1, 19]], 3, '#e2a04e', CAST_INK, 1.6);
  inkLine(g, [[0, 10], [4, 13], [8, 10], [12, 13], [16, 10], [20, 13], [24, 10], [23, 14], [1, 14]], 4, '#7ccb45', CAST_INK, 1.4);
  inkLine(g, [[1, 7], [23, 7], [24, 11], [0, 11]], 5, '#ff9aa8', CAST_INK, 1.4);
  inkLine(g, [[1, 7], [2, 3], [8, 1], [16, 1], [22, 3], [23, 7]], 6, '#f3c983', CAST_INK, 1.6);
  g.restore();
}
function pcDriver(g, x, y, s, vest, mood, tt, lift) {   // 기사님: 파란 모자, 콧수염, 노란 조끼. vest면 어깨까지에 모자 스티커. mood 1 글썽(큰 눈에 눈물, 콧수염이 떨린다), 2 활짝(눈이 초승달). lift 0이면 챙이 눈을 가리고 1이면 올라가 있다(손이 챙을 쓱 올린다)
  g.save(); g.translate(x, y); g.scale(s, s); tt = tt || 0; lift = lift === undefined ? 1 : lift;
  if (vest) { inkLine(g, [[-27, 46], [-22, 20], [-9, 15], [9, 15], [22, 20], [27, 46]], 3, '#ffd23e', CAST_INK, 2.2); for (const d of [-11, 11]) inkLine(g, [[d, 18], [d * 1.1, 46]], 5, null, '#eef6ff', 3.2, true); inkLine(g, [[-3, 15], [0, 30], [3, 15]], 6, '#f4c9a0', CAST_INK, 1.8); }
  inkLine(g, inkRound(0, 0, 17, 16), 3, '#f4c9a0', CAST_INK, 2.2);
  if (mood === 2) { for (const d of [-1, 1]) inkLine(g, [[d * 7 - 4.6, 4], [d * 7, -1.4], [d * 7 + 4.6, 4]], 1, null, CAST_INK, 2.6, true); inkDots(g, [[-12, 8], [12, 8]], 3, 'rgba(255,120,140,.55)'); }
  else if (mood === 1) { for (const d of [-1, 1]) { const ex = d * 7; inkLine(g, inkRound(ex, 2, 4.8, 12, 5.4), 1, '#fff', CAST_INK, 1.5); inkDots(g, [[ex + d * 0.4, 2.6]], 2.7, CAST_INK); inkDots(g, [[ex - 1, 1.2]], 1.1, '#fff'); inkLine(g, [[ex - 4.4, 6.2], [ex, 8], [ex + 4.4, 6.2]], 1, null, '#8fd4ff', 2, true); const q = (tt * 0.8 + (d > 0 ? 0.5 : 0)) % 1; inkLine(g, [[ex, 8 + q * 10], [ex + 2.4, 12 + q * 10], [ex, 14.5 + q * 10], [ex - 2.4, 12 + q * 10]], 2, '#8fd4ff', CAST_INK, 1.2); } }
  else inkDots(g, [[-7, 2], [7, 2]], 2.4, CAST_INK);
  const dy = (1 - lift) * 8;   // 챙이 눈을 가린 만큼 내려와 있다
  inkLine(g, [[-19, -5 + dy * 0.4], [-17, -19], [0, -28], [17, -19], [19, -5 + dy * 0.4], [0, -8 + dy * 0.4]], 4, '#2f6fd0', CAST_INK, 2.2); inkLine(g, [[-21, -8 + dy], [22, -8 + dy], [28, -3 + dy], [-15, -3 + dy]], 5, '#1f4fa8', CAST_INK, 2);
  if (lift < 1 && lift > 0) { g.save(); g.translate(26, -10 + dy - 4); inkLine(g, inkRound(0, 0, 4.6, 10), 3, '#f4c9a0', CAST_INK, 1.8); g.restore(); }   // 챙을 올리는 손
  if (vest) { inkLine(g, inkRound(0, -17, 5.6, 12), 1, '#ffe27a', CAST_INK, 1.6); inkLine(g, dcStar(0, -17, 3.4), 2, '#e5484d', null, 0); } else inkDots(g, [[0, -17]], 3, '#ffd23e');
  const w = mood === 1 ? Math.sin(tt * 38) * 1.1 : 0; if (mood === 2) inkLine(g, [[-7, 15], [7, 15], [4.5, 22], [-4.5, 22]], 2, '#c8453a', CAST_INK, 1.4);
  inkLine(g, [[-11 + w, 11], [-4 + w, 6.5], [0, 9], [4 - w, 6.5], [11 - w, 11], [5, 13], [-5, 13]], 7, '#3d3753', CAST_INK, 1.6); g.restore();
}
function pcFour(c, ids, b, crew) {   // 정류장 결과창: 친구 네 명의 사진 두 칸씩(기념, 웃긴). 빈 쪽은 점선
  const g = c.getContext('2d'); c.width = 648; c.height = 128; g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, 324, 64);
  ids.forEach((id, i) => { const x0 = i * 81 + 4; [true, false].forEach((won, j) => { const x = x0 + j * 38, w = 34;
    if (crew.includes(id) && (b.got[id] >> (won ? 0 : 1) & 1)) { const cd = pcShotCard(id, won, 0.25); g.drawImage(cd, x, 2, w, w * cd.height / cd.width); }
    else { g.save(); g.setLineDash([4, 3]); g.strokeStyle = '#8fa3d3'; g.lineWidth = 2; rr2(g, x, 3, w, 40, 4); g.stroke(); g.restore(); } });
    pcInk(g, crew.includes(id) ? CAST[id].name : '???', x0 + 36, 55, 16, '#cfdcf7', null); });
}
function pcShade(c, ids, crew) {   // 다음 친구 네 명의 그림자
  const g = c.getContext('2d'); c.width = 648; c.height = 104; g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, 324, 52);
  ids.forEach((id, i) => { const x = i * 81 + 40; if (crew.includes(id)) { const t = document.createElement('canvas'); t.width = t.height = 80; const q = t.getContext('2d'); castHead(q, CAST[id], 40, 42, 1.1, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = '#3a4a7c'; q.fillRect(0, 0, 80, 80); g.drawImage(t, x - 26, 0, 52, 52); } else pcInk(g, '?', x, 26, 32, '#8fa3d3', null, 'do'); });
}
const pcRunPlace = n => n >= 40 ? '우주까지 갔다' : n >= 30 ? '별밤을 지났다' : n >= 20 ? '숲을 지났다' : n >= 10 ? '바닷가를 지났다' : '';
const PC_FLAG = ['#e5484d', '#ffc933', '#4fb3ff', '#7fe0c3', '#ff9ec2', '#c5a8ff'];
let pcDecorCards = null, pcDecorKey = -1;
function pcDecor(g, t, over) {   // 33장을 다 모은 버스: 차체에 금빛 테와 무지개 띠, 큰 사진 여덟 장, 지붕에 크고 알록달록한 깃발 줄(지붕 위의 내 얼굴과는 안 겹친다)
  if (!over) {
    inkLine(g, [[14, 14], [22, 6], [352, 6], [368, 18], [376, 62], [380, 70], [380, 108], [14, 108]], 2, null, '#ffcf3a', 4.5); inkLine(g, [[17, 17], [24, 9], [350, 9]], 2, null, '#fff3b0', 1.6, true);
    ['#e5484d', '#ffc933', '#4fc67f', '#4fb3ff'].forEach((c, i) => inkLine(g, [[16, 53 + i * 2.4], [376, 53 + i * 2.4]], 3, null, c, 2.6, true)); return;
  }
  if (!pcDecorCards || pcDecorKey !== pcGu()) { pcDecorKey = pcGu(); pcDecorCards = [0, 3, 5, 7, 9, 11, 13, 15].map(i => pcShotCard(i, true, 0.14)); }
  pcDecorCards.forEach((c, i) => { const x = [38, 108, 140, 172, 224, 256, 288, 350][i], w = 20, h = w * c.height / c.width; g.save(); g.translate(x, 58); g.rotate((hash(i + 5) - 0.5) * 0.4); g.drawImage(c, -w / 2, -h / 2, w, h); g.restore(); });
  for (const [x0, x1, y1] of [[24, 166, -2], [226, 350, -2]]) {   // 마스트에서 지붕 가운데까지 늘어진 줄 둘
    g.strokeStyle = CAST_INK; g.lineWidth = 1.6; inkLine(g, [[x0 < 100 ? x0 : x1, 6], [x0 < 100 ? x0 : x1, -16]], 1, null, CAST_INK, 2.2, true); const a0 = x0 < 100 ? x0 : x1, a1 = x0 < 100 ? x1 : x0; g.beginPath();
    for (let i = 0; i <= 16; i++) { const u = i / 16, x = a0 + (a1 - a0) * u, y = -14 + (y1 + 14) * u + Math.sin(u * Math.PI) * 9; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    for (let i = 0; i < 8; i++) { const u = (i + 0.5) / 8, x = a0 + (a1 - a0) * u, y = -14 + (y1 + 14) * u + Math.sin(u * Math.PI) * 9, w = Math.sin(t * 4 + i + x) * 1.2; inkLine(g, [[x - 6.5, y], [x + 6.5, y], [x + w, y + 15]], i + x, PC_FLAG[(i + (a0 < 100 ? 0 : 3)) % 6], CAST_INK, 1.3); }
  }
}

// ── 정류장 흐름과 장면 ──
let pcBoardNow = false;   // 타기 화면에서 막 타고 왔나(문이 열리고 올라타는 장면을 보여 준다)
Games.picnic = function (arg) {
  const book = pcBook(), crew = pcCrew(), me = pcChar(book.me), gu = busGuBits(busGuests()), mode = arg === -1 ? 'run' : arg === 4 ? 'end' : arg === 5 ? 'retake' : arg === 6 ? 'all' : arg >= 100 ? 'one' : 'stop', redo = arg >= 10 && arg <= 13, S = mode === 'stop' ? (redo ? arg - 10 : clamp(arg, 0, 3)) : -1;
  const boarding = pcBoardNow && S === 0; pcBoardNow = false;
  let ph = '', at = 0, t = 0, scene = '', lines = [], li = 0, hold = 1.8, after = null, flash = 0, shots = 0, last = null, lid = 0, hs = 0;
  let list = [], fi = -1, id = -1, P = null, G = null, lv = 0, fast = 1, T = 6, pt = 0, first = false, won = false, held = false, pass = false, offT = 0, buzzed = 0, heldT = 0, fx = 0, fy = 0;
  let banner = '', bannerT = 0, lives = 3, wins = 0, bag = [], lastId = -1, faster = 0, runLv = 0, runFast = 1;
  let gRb = -9, ft = 0, finCards = null, worse = false, gk = 0, gT = 0, gm = {}, gShot = null, lastShot = null, gcard = null, catT = 0, gg = { x: 195, y: 372, tx: 195, ty: 372, dir: 0, v: 0 };   // catT: 도시락이 엎어진 뒤 고양이가 고개를 젓는 시간, gg: 단체 사진에서 손가락을 따라오는 꼬물이
  const box = () => ({ ox: (W - 390) / 2, oy: (H - 560) / 2 });
  const go = p => { ph = p; at = 0; };
  const say = (L, then, h) => { lines = L; li = 0; hold = h || 1.8; after = then; go('talk'); };
  const adv = () => { li++; at = 0; if (li >= lines.length) { const f = after; after = null; if (f) f(); } };
  const fire = o => beep(o[0], o[1], o[2] || 'triangle', 0.08, o[3]);

  // 정류장: 도착, 친구마다(소개 → 놀이 → 찰칵 → 사진), 결과창
  function begin() {
    if (mode === 'stop') {
      const L = PC_STOPS[S].who.filter(i => crew.includes(i) && PC_PLAY[i]), none = L.filter(i => !book.got[i]), part = L.filter(i => book.got[i] !== 3);   // 다시 하기는 빈 사진이 있는 친구만, 다 있으면 네 명 모두
      list = redo ? (part.length ? part : L) : none.length ? none : L;
      if (boarding) { scene = 'board'; go('board'); } else arrive();
    } else if (mode === 'one') { list = [arg - 100]; scene = 'stage'; nextFriend(); }
    else if (mode === 'run') { scene = 'stage'; pick(); }
    else if (mode === 'all') { scene = 'finale'; go('finale'); }
    else if (mode === 'retake') gStart(3);
    else gStart(1);
  }
  function arrive() { scene = 'stop'; go('drive'); }
  function nextFriend() {
    fi++; if (fi >= list.length) return mode === 'stop' ? finish() : mode === 'one' ? finishOne() : null;
    id = list[fi]; P = PC_PLAY[id]; if (!P) return nextFriend(); open();
  }
  function open() {   // 놀이 하나를 차린다. 처음 하는 놀이는 맞는 손짓을 할 때까지 세상이 멈춰 있다
    scene = 'stage'; if (mode !== 'run') lv = book.got[id] ? 1 : 0; G = P.make(lv, fast);   // 다시 하는 놀이는 처음과 다르게 lv 1
     T = (G.T || 6) / fast; pt = 0; won = false; first = !(book.seen >> id & 1); offT = 0; go('intro'); if (G.done === undefined) G.done = null;
  }
  function launch(via) {   // 시계가 간다. via: 첫 손짓이 놀이에도 전해지는가
    go('play'); if (first) { book.seen |= 1 << id; pcSaveBook(book); } pass = !!via;
  }
  const grab = () => held && /^(hold|drag|scrub)$/.test(P.hint.k);   // 누르거나 끄는 놀이는 대고 있는 손가락을 그대로 이어받는다
  function take() { launch(true); G.down(fx, fy); }
  function settle() {   // 놀이가 끝났다
    won = !!G.done; go('after'); buzz(won ? [20, 40, 30] : 70); fire(won ? [660, 0.12, 'triangle', 1.6] : [200, 0.2, 'sawtooth', 0.6]);
  }
  function snap() {   // 찰칵: 사진 한 장마다 바로 저장한다
    book.got[id] |= won ? 1 : 2; pcSaveBook(book); shots++; last = { id, won }; pcShotCard(id, won, 1.6); flash = 0.15; go('photo'); fire([900, 0.06, 'square', 0.5]); buzz(25);
  }
  function afterPhoto() {
    if (mode === 'run') { if (won) { wins++; if (wins % 10 === 0 && wins <= 30) lives = Math.min(3, lives + 1); if (wins % 10 === 0 && wins <= 40) { banner = ['바닷가 통과!', '숲 통과!', '별밤 통과!', '우주?'][wins / 10 - 1]; bannerT = 1.2; buzz([20, 40, 20]); } } else { catT = 1; if (--lives <= 0) return finishRun(); } return pick(); }
    nextFriend();
  }
  function pick() {   // 쉬지 않고 소풍: 한 바퀴를 다 돌기 전에는 같은 놀이가 안 나오고, 바퀴가 바뀔 때도 연달아 안 나온다
    if (!bag.length) { bag = crew.filter(i => PC_PLAY[i]).sort(() => Math.random() - 0.5); if (!bag.length) return finishRun(); if (bag.length > 1 && bag[0] === lastId) bag.push(bag.shift()); }
    id = lastId = bag.shift(); P = PC_PLAY[id]; const l = Math.min(3, wins >> 3), f = Math.min(1.5, 1 + 0.05 * (wins >> 2)); faster = l > runLv ? 1.2 : 0; runLv = lv = l; runFast = fast = f; open();
  }
  // 33장을 다 모은 순간: 어느 길로 왔든 결과창의 노란 단추가 끝 장면이 된다
  function withAll(x) {
    if (pcCount(book) < PC_N || book.done >> 5 & 1) return x;
    const back = x.act ? x.also : x.next >= 0 ? [x.go || '다음 정류장으로', x.next] : x.also || [x.win ? '한 번 더' : '한 판 더', arg];
    return Object.assign(x, { win: true, act: () => start('picnic', 6), go: '사진 다 모았다!', also: back });
  }
  function finish() {   // 정류장 끝
    book.done |= 1 << S; pcSaveBook(book); const s = PC_STOPS[S], q = pcNext(book, crew), nx = PC_STOPS[q.s];   // 이미 끝낸 정류장으로 잇지 않는다. 지도의 노란 단추와 같은 곳으로 간다
    end(s.name + ' 끝', withAll({ win: true, next: q.s, act: q.s < 0 ? () => start('picnic', -1) : null, go: q.s < 0 ? '쉬지 않고 소풍' : q.s === 4 ? '단체 사진 찍으러' : '다음 정류장으로', also: ['이 정류장 다시', 10 + S], say: s.bye, big: ' ', note: '앨범 ' + pcCount(book) + '/' + PC_N, four: c => pcFour(c, s.who, book, crew), shade: nx && (c => pcShade(c, nx.who, crew)) }));
  }
  function finishOne() { end(CAST[id].name + ' 놀이 끝', withAll({ win: won, next: -1, say: won ? P.win : P.ng, big: won ? '기념사진' : '웃긴 사진', note: '앨범 ' + pcCount(book) + '/' + PC_N })); }
  function finishRun() { const pl = pcRunPlace(wins); end('쉬지 않고 소풍', withAll({ win: false, say: wins < 5 ? '도시락만 엎고 왔다.' : wins < 15 ? '꽤 멀리 갔다.' : wins < 30 ? '기사님이 지쳤다.' : '버스가 먼저 집에 갔다.', big: wins + '번', note: (pl ? pl + '\n' : '') + '찍은 사진 ' + shots + '장' })); }

  // 단체 사진: 첫 사진(가끔 찍는 연습) 다음에 타이머 사진이 진짜다
  function gStart(k) {
    gk = k; gT = 0; gRb = -9; gm = {}; gShot = null; scene = 'group'; gg = { x: 195, y: 372, tx: 195, ty: 372, dir: 0, v: 0 };
    const ids = crew.filter(i => i !== 4 || k === 3).concat([16]); for (const i of ids) gm[i] = { k: PC_DEV[i] ? 1 : 0, fs: -1, fe: -1, pop: -9 };   // fs·fe 앞을 보는 때(눌린 아이만)
    if (k === 3 && crew.includes(4)) gm[4] = { k: 0, fs: -1, fe: -1, pop: -9, run: true, gone: true };
    if (k === 3 && gu & 2) say(['자명종 대왕: 타이머? …내가 할게.'], () => go('group'), 2.2); else go('group');   // 자명종 대왕이 타이머를 맡는다
  }
  function gCount() { let a = 0, n = 0; for (const i in gm) { const m = gm[i]; if (m.gone) continue; n++; if (!PC_DEV[i] || m.k < 0.5) a++; } return [a, n]; }
  const gPos = i => { const S = pcSlot(+i), m = gm[i]; return [S.x + (+i === 3 ? 90 * m.k : 0), S.y - 50 * S.s]; };   // 아이의 몸 가운데(사진 칸 안)
  function gTap(px, py) {   // 누른 곳에서 가장 가까운, 딴짓하는 아이 한 명만 앞을 본다. 손가락 여유는 넉넉히. 꼬물이는 어디를 눌러도 그 곁으로 온다
    gg.tx = clamp(px, 14, 376); gg.ty = clamp(py + 34, 44, 372);
    let best = null, bd = 78; for (const i in gm) { const m = gm[i]; if (m.gone || !PC_DEV[i] || gT < m.fe + PC_SHY) continue; const [x, y] = gPos(i), d = Math.hypot(px - x, (py - y) * 0.9); if (d < bd) { bd = d; best = i; } }
    if (best) { const m = gm[best]; m.fs = gT + 0.05; m.fe = gT >= (gk === 1 ? 25 : 12) - 5 ? 1e9 : m.fs + rnd(6, 10);   // 마지막 5초에 누른 아이는 안 풀린다
      if (gu & 16 && gT - gRb > 3 && rnd(0, 1) < 0.4) gRb = gT;   // 줄 끝의 로봇이 누가 움직이면 가끔 한마디
      m.pop = m.fs; buzz(12); fire([520, 0.07, 'triangle', 1.5]); }
    return best;
  }
  function gUpdate(dt) {
    gT += dt;
    for (const i in gm) { const m = gm[i]; if (!PC_DEV[i]) continue; const now = gT >= m.fs && gT < m.fe; let want = now ? 0 : 1; if (now && gT > m.fe - 1.5) want = 0.3 + Math.sin(gT * 46) * 0.12; m.k += (want - m.k) * Math.min(1, dt * 14); }
    if (gm[4] && gm[4].run) { const u = clamp((gT - 10) / 1, 0, 1), s = pcSlot(4); gm[4].gone = gT < 10; gm[4].x = -40 + (s.x + 40) * (u * u * (3 - 2 * u)); gm[4].running = u > 0 && u < 1; }
    if (gu & 16 && gm[4] && gm[4].run && gT >= 10 && gRb < 9.9) gRb = gT;   // 조용희가 뛰어 들어와도 한마디
    if (gu & 1) { const dx = gg.tx - gg.x, dy = gg.ty - gg.y, d = Math.hypot(dx, dy); if (d > 1.5) { const st = Math.min(d, 80 * dt); gg.x += dx / d * st; gg.y += dy / d * st; gg.dir = Math.atan2(dy, dx); gg.v = 0.7; } else gg.v = 0; }
    if (gk === 1 ? gT >= 25 : gT >= 12) shoot();
  }
  function gWho() { const w = {}; for (const i in gm) { const m = gm[i]; if (m.gone) continue; const pop = gT - m.pop; w[i] = { k: m.k, x: m.x, run: m.running, sus: gT >= m.fs && gT < m.fe && gT > m.fe - 1.5, t: gT + i * 0.37, dy: pop >= 0 && pop < 0.4 ? 22 * Math.sin(pop / 0.4 * Math.PI) : 0 }; } return w; }
  function shoot() {   // 누른 순간의 멈춘 화면을 그대로 담고, 저장값은 아이마다 0 없음, 1 앞, 2~17 딴짓의 장면
    const arr = Array(17).fill(0), who = gWho(); for (const i in gm) { const m = gm[i]; if (m.gone) continue; arr[i] = PC_DEV[i] && m.k >= 0.5 ? 2 + pcPhase(who[i].t) : 1; }
    lastShot = arr; const n = arr.filter(v => v).length, a = arr.filter(v => v === 1).length, was = book.shot ? book.shot.filter(v => v === 1).length : -1; worse = false;
    const gs = [gu, gu & 1 ? Math.round(gg.x) : 0, gu & 1 ? Math.round(gg.y) : 0];
    if (gk === 3) { if (a >= was) { book.shot = arr; book.guest = gs; pcSaveBook(book); shots++; } else worse = true; }   // 더 잘 나온 사진(앞을 본 수가 많은 쪽)만 남긴다
    Object.values(who).forEach(o => { o.dy = 0; });
    delete pcCards['gl' + pcLive + '@1.6']; gcard = pcCard('gl' + (++pcLive), 1.6, 330, 300, pcGroupCaps(n, a, gs), a === n && n > 0, (g, sz) => { g.scale(sz / 390, sz / 390); pcCrowd(g, who, 0, false, gs); });
    flash = 0.15; go('gphoto'); fire([900, 0.06, 'square', 0.5]); buzz(30);
  }
  function afterGroup() {
    if (gk === 1) { const both = crew.includes(4) && crew.includes(7); return both ? say(['나또박: 하나 모자라.', '조용희: …내가 찍고 있었어.', '타이머로 한 번 더!'], () => gStart(3)) : say(['타이머로 한 번 더!'], () => gStart(3)); }
    if (mode === 'end') return goHome();
    end('사진 다시 찍음', withAll({ win: true, next: -1, say: pcGroupLine(lastShot.filter(v => v === 1).length, lastShot.filter(v => v).length), big: lastShot.filter(v => v === 1).length + '/' + lastShot.filter(v => v).length + '명', note: (worse ? '지난번 사진이 더 잘 나왔다\n' : '') + '앨범 ' + pcCount(book) + '/' + PC_N, redo: '또 찍기' }));
  }
  // 돌아오는 버스: 모두 잠들고, 눈꺼풀이 감기고, 깜깜한 데서 오졸려가 깨운다
  function goHome() { scene = 'home'; hs = 0; lid = 0; go('home'); }
  function homeEnd() {
    book.done |= 16; pcSaveBook(book);
    end('우리 반 소풍 끝', withAll({ win: true, next: -1, act: () => start2(-1), go: '쉬지 않고 소풍', also: ['사진 다시 찍기', 5], say: crew.includes(2) ? '오졸려가 깨워 줬다. 처음 있는 일이다.' : '아직도 거기가 어디였는지 모른다.', big: '사진 ' + pcCount(book) + '/' + PC_N, note: [worse ? '지난번 사진이 더 잘 나왔다' : '', gu & 4 ? '안바빠는 월요일에 도착했다.' : ''].filter(Boolean).join('\n') }));
  }
  const start2 = n => start('picnic', n);

  // ── 해 나가는 일 ──
  function update(dt) {
    t += dt; at += dt; if (scene === 'finale') ft += dt; if (bannerT > 0) bannerT -= dt; if (catT > 0) catT = Math.max(0, catT - dt); if (flash > 0) flash = Math.max(0, flash - dt); offT = held ? 0 : offT + dt; heldT = held ? heldT + dt : 0;
    if (ph === 'board') { if (at > 2.5) arrive(); }
    else if (ph === 'drive') { if (at > 1.2) say([PC_STOPS[S].hi], nextFriend); }
    else if (ph === 'talk') { if (at >= hold) adv(); }
    else if (ph === 'intro') {
      if (faster) faster = Math.max(0, faster - dt); if (first && G.demo) G.demo(at);   // 처음 기다리는 동안 놀이가 보여 줄 것이 있으면 부른다
      const k = P.begin; if (k === 'off') { if (at >= (first ? 1.2 : 0.9) && offT >= 0.6) launch(false); } else if (at >= (first ? 0.6 : 0.9)) { if (grab() && (!first || heldT >= 0.25)) take(); else if (!first) launch(false); }
    } else if (ph === 'play') {
      pt += dt; G.update(dt, pt);
      if (G.done !== null && G.done !== undefined) settle(); else if (pt >= T) { G.done = !!G.late; settle(); }
    } else if (ph === 'after') { pt += dt; G.update(dt, pt); if (at >= (won ? 0.6 : 0.9)) snap(); }   // done 뒤에도 놀이를 더 불러 이기고 지는 순간이 보이게
    else if (ph === 'finale') { if (ft >= 4.8) say(['기사님: 사실 나도 소풍은 처음이었다.', '다음엔 어디 가지?'], () => { scene = 'finale2'; go('finale2'); }, 2.3); }   // 사진이 쏟아지고, 운전석으로 당겨지고, 기사님이 말하고, 버스가 노을 속으로 떠난다
    else if (ph === 'finale2') { if (at >= 1.5) { book.done |= 32; pcSaveBook(book); picnic(); } }
    else if (ph === 'photo') { if (at >= (mode === 'run' ? 0.7 : 1.5)) afterPhoto(); }
    else if (ph === 'group') gUpdate(dt);
    else if (ph === 'gphoto') { if (at >= 2.8) afterGroup(); }
    else if (ph === 'home') {
      if (hs === 0 && at >= 5.2) { hs = 1; at = 0; } else if (hs === 1) { lid = clamp(at / 1.8, 0, 1); if (at >= 2.1) { hs = 2; scene = 'dark'; say(['…야.', '…다 왔어.'], () => { hs = 3; scene = 'wake'; go('home'); }, 1.8); } }
      else if (hs === 3) { lid = 1 - clamp(at / 0.9, 0, 1); if (at >= 1.3) { hs = 4; lid = 0; say(crew.includes(2) ? ['일어나. 내가 깨워 준다고 했잖아.', '…아, 네가 깨워 주기로 했나?'] : ['다 왔다. 진짜로 다 왔다.'], homeEnd, 4.5); } }
    }
  }
  function down(x, y) {
    const b = box(), px = x - b.ox, py = y - b.oy, rest = offT, calmHand = at >= 0.6 && rest >= 0.3; held = true; pass = false; offT = 0; heldT = 0; fx = px; fy = py;   // 두드리던 손이 사진·대사·소개를 삼키지 않게: 뜬 뒤 0.6초, 손이 0.3초 쉬어야 받는다
    if (ph === 'play') { pass = true; G.down(px, py); }
    else if (ph === 'intro' && first) { if (rest < 0.3 && !(P.hint.k === 'mash' && at >= 0.6)) return;   // 두드리는 놀이는 쉬지 않고 두드려도 시작한다
      const k = P.begin; if (k === 'off') return; if (k === 'use' || grab()) take(); else launch(false); }
    else if (ph === 'talk') { if (calmHand) adv(); } else if (ph === 'drive' || ph === 'board') { if (calmHand) { if (ph === 'board') arrive(); else say([PC_STOPS[S].hi], nextFriend); } }
    else if (ph === 'photo') { if (mode !== 'run' && calmHand) afterPhoto(); } else if (ph === 'gphoto') { if (calmHand) afterGroup(); }
    else if (ph === 'group') {
      if (gk === 1 && Math.hypot(px - 195, py - 494) < 62) return gT >= 0.6 ? shoot() : null;   // 결과창 단추를 두 번 톡 한 손이 바로 찍지 않게
      gTap(px, py - 36);
    }
  }
  function move(x, y) { const b = box(); fx = x - b.ox; fy = y - b.oy; if (pass && (ph === 'play' || ph === 'after')) G.move(fx, fy); }
  function up(cut) { held = false; if (pass) { pass = false; if (ph === 'play' || ph === 'after') (cut || over()) && G.cancel ? G.cancel() : G.up(); } }   // 멈춤이나 기기가 손을 끊은 것은 뗀 것이 아니다(cancel)

  // ── 그리기 ──
  function drawStage(g, b) {
    if (scene === 'stage') pcBackdrop(g, P.bg, 'p' + id, null);
    else if (scene === 'finale2') { const sk = g.createLinearGradient(0, 0, 0, b.oy + 340); sk.addColorStop(0, '#ff8d6e'); sk.addColorStop(1, '#ffd98a'); g.fillStyle = sk; g.fillRect(0, 0, W, b.oy + 340); g.fillStyle = '#5c3f5e'; g.fillRect(0, b.oy + 340, W, H); inkDots(g, [[b.ox + 290, b.oy + 330]], 70, '#fff0b0'); }
    else if (scene === 'stop' || scene === 'board' || scene === 'finale') { const k = scene === 'board' ? 4 : scene === 'finale' ? 4 : S; pcBackdrop(g, PC_PLACE[k].bg, 'a' + k, PC_PLACE[k].deco); }
    else if (scene === 'group') pcBackdrop(g, ['#141a45', '#27604f', 300], 'grp', q => { q.translate(0, 36); pcNight(q); });
  }
  function drawBox(g) {   // 상자 안
    if (scene === 'stop') {
      const u = clamp(at / 1.2, 0, 1), k = ph === 'drive' ? 1 - Math.pow(1 - u, 3) : 1, bx = -170 + (205 + 170) * k, gy = PC_PLACE[S].bg[2];
      pcBus(g, bx, gy + 78, 1.0, { t: at * (1 - k) * 3, heads: pcHeadsOf(crew, me), gu });
    } else if (scene === 'board') drawBoard(g);
    else if (scene === 'stage') drawStagePlay(g);
    else if (scene === 'group') drawGroup(g);
    else if (scene === 'finale' || scene === 'finale2') drawFinale(g);
  }
  function drawBoard(g) {
    const e = (a, c) => clamp((at - a) / (c - a), 0, 1), door = e(0.2, 0.9) - e(1.4, 1.7), run = e(1.7, 2.5), bx = 190 + run * run * 520, wx = 20 + e(0, 1) * 276;
    pcBus(g, bx, 430, 1.0, { t: at * 4 + run * 20, door, heads: pcHeadsOf(crew, me).slice(0, 7), gu });
    if (at < 1.5) { const hop = e(1, 1.5), sw = Math.sin(at * 13); g.save(); g.globalAlpha = 1 - hop; g.translate(wx, 472 - hop * 44); g.scale(1.1 - hop * 0.2, 1.1 - hop * 0.2); dcDoll(g, pcWho(me), { L: [-0.3 + sw * 0.5, -0.1], R: [0.3 - sw * 0.5, 0.1], l: [-8, -Math.max(0, sw) * 6], m: [8, -Math.max(0, -sw) * 6] }); g.restore(); }
  }
  const wordK = () => ph === 'intro' ? 1 : ph === 'play' ? clamp(1 - at / 0.2, 0, 1) : 0;   // 큰 낱말은 놀이가 시작하면 0.2초 안에 사라진다
  // 낱말과 안내: 처음 하는 놀이는 1초 뒤 작아져 위로 올라간다. 끝자리는 상자 위(자리가 있을 때)나 상자 맨 위의 크림색 판
  const wordAt = b => { const e = first && ph === 'intro' && at > 1 ? (f => f * f * (3 - 2 * f))(clamp((at - 1) / 0.35, 0, 1)) : 0, room = b.oy >= 62, y1 = room ? -36 : 22, a1 = room ? -13 : 52, z = (u, v) => u + (v - u) * e; return { y: z(108, y1), size: z(62, 28), ay: z(158, a1), asize: z(28, room ? 22 : 24), cx: z(195, 160), pw: z(358, 300), e, room }; };   // 올라간 글판은 멈춤 단추 왼쪽에 머문다
  const plateRect = (b, w) => ({ x: b.ox + w.cx - w.pw / 2, y: b.oy + w.y - w.size * 0.78, w: w.pw, h: w.ay - w.y + w.size * 0.78 + w.asize * 0.55 });
  function drawWord(g, b) {   // 상자로 자르지 않고 그린다
    const k = wordK(); if (k <= 0) return; const w = wordAt(b); g.save(); g.translate(b.ox, b.oy); g.globalAlpha = k;
    const pr = plateRect({ ox: 0, oy: 0 }, w); rr2(g, pr.x, pr.y, pr.w, pr.h, 16); g.fillStyle = w.e && !w.room ? 'rgba(255,253,243,.93)' : 'rgba(255,253,243,' + (0.3 + 0.35 * w.e) + ')'; g.fill();
    const light = w.e && !w.room; pcFitInk(g, P.word, w.cx, w.y, w.size * (1 + Math.sin(t * 5) * 0.03 * (1 - w.e)), w.pw - 28, light ? PC_NAVY : '#fff', light ? null : CAST_INK, 'do'); pcFitInk(g, P.ask, w.cx, w.ay, w.asize, w.pw - 28, light ? PC_NAVY : '#fff', light ? null : PC_NAVY); g.restore();
  }
  function drawStagePlay(g) { G.draw(g); if (ph === 'intro') pcHint(g, P.hint, t); }
  const chipShown = b => ph === 'intro' ? wordAt(b).e < 0.5 : b.oy >= 62 && (ph === 'play' || ph === 'after');
  function drawChip(g, b) {   // 이름표: 상자 밖 화면 맨 위 왼쪽(멈춤 단추와 같은 높이). 자리가 없으면 소개 때만
    g.save(); g.translate(14, 16); rr2(g, 0, 0, 132, 40, 20); g.fillStyle = PC_PAPER; g.fill(); g.strokeStyle = CAST_INK; g.lineWidth = 2.4; g.stroke(); castHead(g, CAST[id], 21, 22, 0.78); pcInk(g, CAST[id].name, 82, 21, 26, PC_NAVY); g.restore();
  }
  function drawGroup(g) {
    g.save(); g.translate(0, 36); pcCrowd(g, gWho(), gT, true, [gu, gg.x, gg.y], gg);
    if (gu & 16 && gT - gRb < 1.4) { const [x, y] = PC_CROWDG[4], bx = x - 4, by = y - 53, u = Math.min(1, (gT - gRb) * 8); g.translate(bx, by); g.scale(u, u); rr2(g, -22, -15, 44, 30, 9); g.fillStyle = PC_PAPER; g.fill(); g.strokeStyle = CAST_INK; g.lineWidth = 2.4; g.stroke(); inkLine(g, [[-8, 13], [-4, 25], [3, 13]], 2, PC_PAPER, CAST_INK, 2.2); rr2(g, -20, -13, 40, 25, 8); g.fillStyle = PC_PAPER; g.fill(); pcInk(g, '줄.', 0, 0, 22, PC_NAVY, null); }
    g.restore();
    const [a, n] = gCount(); pcInk(g, a + '/' + n, 195, 28, 50, a === n ? '#ffd23e' : '#fff', CAST_INK, 'do');
    if (gk === 1) { inkDots(g, [[195, 498]], 48, 'rgba(0,0,0,.25)'); inkDots(g, [[195, 494]], 46, '#ffd23e'); g.strokeStyle = CAST_INK; g.lineWidth = 4; g.beginPath(); g.arc(195, 494, 46, 0, 7); g.stroke(); pcInk(g, '찰칵', 195, 494, 32, PC_NAVY, null); pcInk(g, Math.max(0, Math.ceil(25 - gT)) + '초 뒤에 저절로 찍혀요', 195, 546, 20, '#fff', PC_NAVY); pcInk(g, '딴짓하는 아이를 톡! 다 보면 찰칵!', 195, 440, 26, '#fff', PC_NAVY); }
    else if (gu & 2) {   // 자명종 대왕이 타이머를 맡는다: 자다가 셋에 때르릉 울린다
      const c = Math.ceil(12 - gT), ring = gT >= 11, sh = ring ? Math.sin(gT * 90) * 4 : 0;
      g.strokeStyle = '#ffd23e'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.arc(195, 492, 52, -1.57, -1.57 + 6.283 * (gT / 12)); g.stroke(); guestPut(g, 1, 195 + sh, 492 + (ring ? Math.cos(gT * 70) * 3 : Math.sin(gT * 2) * 1.5), 90, ring ? 2 : 0);
      pcInk(g, String(Math.max(1, c)), 302, 492, 56, '#fff', PC_NAVY, 'do'); pcInk(g, ring ? '때르릉!' : '딴짓하는 아이를 톡! 앞을 볼 때 찍혀요', 195, ring ? 424 : 430, ring ? 46 : 24, ring ? '#ff6b5e' : '#fff', ring ? CAST_INK : PC_NAVY); if (gT >= 9) pcInk(g, ['하나', '둘', '셋'][Math.min(2, Math.floor(gT - 9))], 195, 250, 84, 'rgba(255,210,35,.85)', CAST_INK);
    }
    else { const c = Math.ceil(12 - gT); g.strokeStyle = '#ffd23e'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.arc(195, 494, 44, -1.57, -1.57 + 6.283 * (gT / 12)); g.stroke(); pcInk(g, String(Math.max(1, c)), 195, 494, 50, '#fff', PC_NAVY, 'do'); pcInk(g, '딴짓하는 아이를 톡! 앞을 볼 때 찍혀요', 195, 440, 24, '#fff', PC_NAVY); if (gT >= 9) pcInk(g, ['하나', '둘', '셋'][Math.min(2, Math.floor(gT - 9))], 195, 250, 84, 'rgba(255,210,35,.85)', CAST_INK); }
  }
  function drawHome(g, b, full) {   // 돌아오는 버스(밤)
    if (scene === 'wake') {
      g.fillStyle = '#3d3a6e'; g.fillRect(0, 0, W, H); const w = g.createLinearGradient(0, b.oy, 0, b.oy + 190); w.addColorStop(0, '#ffb98a'); w.addColorStop(1, '#ffe4b0'); inkLine(g, inkBox(b.ox + 44, b.oy + 40, 302, 150), 3, w, CAST_INK, 3);
      inkLine(g, [[b.ox + 80, b.oy + 190], [b.ox + 160, b.oy + 130], [b.ox + 250, b.oy + 190]], 4, '#5fae7d', CAST_INK, 2.4);
      if (crew.includes(2)) { inkLine(g, [[b.ox + 40, b.oy + 560], [b.ox + 70, b.oy + 420], [b.ox + 195, b.oy + 380], [b.ox + 320, b.oy + 420], [b.ox + 350, b.oy + 560]], 3, CAST[2].col, CAST_INK, 3); castHead(g, CAST[2], b.ox + 195, b.oy + 290, 6.2, 4); } else pcDriver(g, b.ox + 195, b.oy + 290, 6.2);
      g.strokeStyle = '#ffe27a'; g.lineWidth = 6; g.lineCap = 'round'; for (const a of [-1.2, -0.7, -0.25, 0.25, 0.7, 1.2]) { g.beginPath(); g.moveTo(b.ox + 195 + Math.sin(a) * 140, b.oy + 290 - Math.cos(a) * 140); g.lineTo(b.ox + 195 + Math.sin(a) * 168, b.oy + 290 - Math.cos(a) * 168); g.stroke(); }
    } else {
      const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#0d1238'); sky.addColorStop(1, '#2c3a78'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 40; i++) inkDots(g, [[hash(i) * W, hash(i + 50) * H * 0.55]], 0.8 + hash(i + 90) * 1.5, '#fff6c8'); inkDots(g, [[W * 0.78, H * 0.2]], 30, '#fff3b0'); inkDots(g, [[W * 0.78 + 12, H * 0.2 - 8]], 26, '#0f1540');
      const gy = b.oy + 400; for (let i = -1; i < 6; i++) { const x = ((i * 190 - t * 40) % 1140 + 1140) % 1140 - 200 + b.ox - 200; inkLine(g, [[x, gy], [x + 95, gy - 90 - hash(i) * 30], [x + 190, gy]], 6 + i, '#27396f', '#3b4f94', 2.4); }
      g.fillStyle = '#1d1f3f'; g.fillRect(0, gy, W, H - gy); g.strokeStyle = '#6a6f9c'; g.lineWidth = 4; g.setLineDash([26, 20]); g.lineDashOffset = t * 200; g.beginPath(); g.moveTo(0, gy + 40); g.lineTo(W, gy + 40); g.stroke(); g.setLineDash([]);
      for (let i = 0; i < 4; i++) { const x = ((i * 300 - t * 260) % 1200 + 1200) % 1200 - 160 + b.ox - 100; inkLine(g, [[x, gy], [x, gy - 110]], 1, null, '#6a6f9c', 5, true); inkDots(g, [[x, gy - 114]], 9, '#ffe27a'); }
      g.save(); g.translate(b.ox, b.oy); pcBus(g, 195, 410, 1.12, { night: true, t, heads: pcHeadsOf(crew, me), sway: true, look: 2, gu }); for (let i = 0; i < 3; i++) { const q = (t * 0.5 + i / 3) % 1; pcInk(g, 'Z', 100 + i * 90 + q * 14, 290 - q * 50, 24 + i * 5, '#dfe9ff', CAST_INK); }
      if (hs === 0) for (let i = 0; i < 8; i++) {   // 잠든 창문마다 이번 소풍의 사진이 하나씩 떠올라 지나간다
        const q = (at - 0.4 - i * 0.5) / 1.7; if (q <= 0 || q >= 1) continue; const who = crew.slice(0, 7)[i], m = i < 7 ? book.got[who] : 0, card = i < 7 ? m ? pcShotCard(who, !!(m & 1), 0.3) : null : book.shot ? pcGroupCard(book.shot, 0.3, book.guest) : null; if (!card) continue;
        const wx = 195 + (-140 + i * 33 + 14) * 1.12, w = 46, h = w * card.height / card.width; g.save(); g.globalAlpha = Math.sin(q * Math.PI); g.translate(wx, 330 - q * 110); g.rotate(Math.sin(q * 5 + i) * 0.12); g.drawImage(card, -w / 2, -h / 2, w, h); g.restore(); }
      g.restore();
    }
  }
  function drawTalk(g, b) {
    const s = lines[li]; if (s === undefined) return; if (scene === 'dark') { pcInk(g, s, W / 2, H / 2, 44, '#e9e4ff', null); if (Math.floor(t * 2) % 2 || calm) { g.fillStyle = '#e9e4ff'; g.beginPath(); g.moveTo(W / 2 - 9, H / 2 + 52); g.lineTo(W / 2 + 9, H / 2 + 52); g.lineTo(W / 2, H / 2 + 64); g.fill(); } return; }
    g.font = '700 30px Gaegu'; const L = pcWrap(g, s, 316), h = 22 + L.length * 36, y = b.oy + (scene === 'finale' ? 556 : 520) - h; rr2(g, b.ox + 20, y, 350, h, 18); g.fillStyle = PC_PAPER; g.fill(); g.strokeStyle = CAST_INK; g.lineWidth = 3; g.stroke();
    L.forEach((x, i) => pcInk(g, x, b.ox + 195, y + 29 + i * 36, 30, PC_NAVY, null));
    if (Math.floor(t * 2) % 2 || calm) { g.fillStyle = CAST_INK; g.beginPath(); g.moveTo(b.ox + 346, y + h - 20); g.lineTo(b.ox + 358, y + h - 20); g.lineTo(b.ox + 352, y + h - 11); g.fill(); }
  }
  const clockF = () => G.clock ? 1 - clamp(+G.clock() || 0, 0, 1) : clamp(pt / T, 0, 1);   // 놀이가 clock()을 주면 시계는 그 값(남은 몫 0~1)을 쓴다
  const clockRect = b => { const room = b.oy >= 62; return { x0: room ? 14 : b.ox + 10, x1: room ? W - 70 : Math.min(b.ox + 380, W - 70), h: room ? 9 : 6, y: room ? 62 : Math.max(4, b.oy - 9) }; };
  function drawClock(g, b) {   // 시계: 상자 밖 맨 위의 얇은 길. 작은 버스가 왼쪽에서 오른쪽 끝까지 간다. 자리가 없으면 상자 바로 위
    const { x0, x1, h, y } = clockRect(b), f = clockF();
    rr2(g, x0, y, x1 - x0, h, h / 2); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill(); g.strokeStyle = CAST_INK; g.lineWidth = 2; g.stroke();
    g.save(); rr2(g, x0, y, x1 - x0, h, h / 2); g.clip(); g.fillStyle = f > 0.8 ? '#e5484d' : f > 0.55 ? '#ffc933' : '#4fc67f'; g.fillRect(x0, y, (x1 - x0) * f, h); g.restore();
    const bx = x0 + (x1 - x0 - 20) * f; g.save(); g.translate(bx + 10, y + h / 2 - 3); g.scale(0.06, 0.06); pcBus(g, 0, 40, 1, { t }); g.restore();
  }
  function draw() {
    const g = cx, b = box(); g.fillStyle = '#0d1236'; g.fillRect(0, 0, W, H);
    if (scene === 'home' || scene === 'dark' || scene === 'wake') { if (scene !== 'dark') drawHome(g, b); else { g.fillStyle = '#05030c'; g.fillRect(0, 0, W, H); } pcLids(g, lid); if (ph === 'talk') drawTalk(g, b); return; }
    drawStage(g, b); g.save(); g.translate(b.ox, b.oy); if (scene !== 'stage' && scene !== 'finale' && scene !== 'finale2') { g.beginPath(); g.rect(0, 0, 390, 560); g.clip(); }   // 놀이는 상자로 자르지 않는다
    if (ph === 'photo' || ph === 'gphoto') { drawPhoto(g, b); } else drawBox(g);
    g.restore();
    if (scene === 'stage') drawWord(g, b);
    if (bannerT > 0 && scene === 'stage') { const u = 1 - bannerT / 1.2; pcBus(g, -140 + u * (W + 280), b.oy + 360, 0.55, { t: t * 2, gu }); pcInk(g, banner, W / 2, b.oy + 290, 52, '#fff27a', CAST_INK, 'do'); }
    const stage = scene === 'stage', cram = b.oy < 62, hx = stage && chipShown(b) ? 156 : 14;
    if (stage && (ph === 'play' || ph === 'after')) drawClock(g, b);   // 처음 기다리는 동안은 시계가 안 가니 그리지 않는다
    if (stage && chipShown(b)) drawChip(g, b);
    if (mode === 'run' && stage) { const y = 22; const cat = gu & 8, lx = hx + (cat ? 38 : 0), pitch = cat ? 23 : 28;   // 고양이가 있으면 고양이가 앞에 서고 도시락은 조금 좁게 놓는다(멈춤 단추를 피해서)
      if (cat) { g.save(); g.translate(hx + 18, 31); g.rotate(catT > 0 ? Math.sin(catT * 24) * 0.34 * Math.min(1, catT * 3) : 0); guestPut(g, 3, 0, 0, 38, 0); g.restore(); }
      for (let i = 0; i < 3; i++) { g.globalAlpha = i < lives ? 1 : 0.25; if (cat) pcLunch(g, lx + i * pitch, y - 2, i < lives); else { rr2(g, lx + i * pitch, y, 22, 15, 4); g.fillStyle = '#ff9d4a'; g.fill(); g.strokeStyle = CAST_INK; g.lineWidth = 2; g.stroke(); } } g.globalAlpha = 1; pcInk(g, wins + '번', cat ? lx + 3 * pitch + 24 : hx + 96, y + 9, cat ? 22 : 24, '#fff', CAST_INK);
      if (faster) pcInk(g, '빨라진다!', W / 2, b.oy + 250, 56, '#ffd23e', CAST_INK, 'do'); }   // 빵집 고양이가 싼 도시락: 엎어지면 고양이가 고개를 젓는다
    if (ph === 'talk') drawTalk(g, b);
    if (flash > 0) { g.fillStyle = '#fff'; g.globalAlpha = flash / 0.15; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  }
  function drawFinale(g) {   // 사진이 쏟아져 버스에 붙고 → 운전석으로 당겨지고 → 기사님 얼굴이 크게 → 버스가 사진을 단 채 노을 속으로
    if (!finCards) { finCards = []; for (let i = 0; i < 16; i++) for (const w of [true, false]) finCards.push(pcShotCard(i, w, 0.12)); finCards.push(book.shot ? pcGroupCard(book.shot, 0.12, book.guest) : pcBlankCard(0, false, 0.12)); }
    const ease = f => f * f * (3 - 2 * f), out = scene === 'finale2', u = out ? 0 : ease(clamp((ft - 3.1) / 1.2, 0, 1)), z = 1 + 1.6 * u, mv = out ? clamp(at / 1.5, 0, 1) : 0, bx = 195 + mv * mv * 480;
    g.save(); g.translate(317 * (1 - u) + 195 * u, 338 * (1 - u) + 300 * u); g.scale(z, z); g.translate(-317, -338);
    pcBus(g, bx, 410, 1.15, { t: out ? at * 6 : 0, door: out ? 0 : clamp((ft - 3.5) / 0.5, 0, 1), heads: pcHeadsOf(crew, me), gu });
    finCards.forEach((c, i) => { const t0 = 0.3 + 2.8 * (1 - Math.pow(1 - i / 32, 2)), v = out ? 1 : clamp((ft - t0) / 0.5, 0, 1); if (v <= 0) return; const row = i < 17 ? 0 : 1, j = row ? i - 17 : i, tx = (row ? 48 + j * 19.6 : 40 + i * 19.4) - 195 + bx, ty = row ? 372 : 358, y = -50 + (ty + 50) * v * v, w = 17, h = w * c.height / c.width; g.save(); g.translate(tx, y); g.rotate((1 - v) * Math.sin(i) * 0.9 + (hash(i) - 0.5) * 0.1); g.drawImage(c, -w / 2, -h / 2, w, h); g.restore(); });   // 처음엔 하나씩, 뒤로 갈수록 우수수
    g.restore();
    if (!out && ft > 4.0) {   // 운전석 가까이: 문이 열리고 기사님 얼굴이 화면 가운데에 크게(폭의 절반 이상)
      const v = clamp((ft - 4.0) / 0.45, 0, 1), o = clamp((ft - 4.3) / 0.5, 0, 1), mood = ph === 'talk' ? (li === 0 ? 1 : 2) : 0;
      g.save(); g.globalAlpha = v; g.fillStyle = '#35305a'; g.fillRect(-2000, -2000, 5000, 5000); const sky = g.createLinearGradient(0, 40, 0, 330); sky.addColorStop(0, '#ffb98a'); sky.addColorStop(1, '#ffe4b0'); inkLine(g, inkBox(24, 36, 342, 300), 3, sky, CAST_INK, 3.4);
      g.save(); g.globalAlpha = 1; const dp = 1 + 0.06 * Math.sin(Math.min(1, o) * Math.PI), tt = ft - 4.3;
      inkLine(g, [[-30, 600], [30, 520], [195, 480], [360, 520], [420, 600]], 2, '#ffd23e', CAST_INK, 3);   // 조끼 어깨
      pcDriver(g, 195, 232, 6.4 * o * dp, true, mood, tt, clamp((tt - 0.45) / 0.4, 0, 1));
      for (const d of [-1, 1]) inkLine(g, [[195 + d * 46, 336], [195 + d * 50, 372]], 1, null, '#5a3a2a', 9, true);   // 목끈
      rr2(g, 112, 364, 166, 80, 14); g.fillStyle = '#3d3a52'; g.fill(); g.strokeStyle = CAST_INK; g.lineWidth = 4; g.stroke(); rr2(g, 124, 356, 60, 16, 5); g.fillStyle = '#cfd6e6'; g.fill(); g.stroke();
      inkDots(g, [[195, 404]], 33, '#cfd6e6'); inkDots(g, [[195, 404]], 25, '#2a2845'); inkDots(g, [[187, 396]], 7, 'rgba(255,255,255,.7)');
      if (book.shot) { const cd = pcGroupCard(book.shot, 0.5, book.guest); g.save(); g.translate(318, 432); g.rotate(0.18); g.drawImage(cd, -42, -8, 84, 84 * cd.height / cd.width); g.restore(); }   // 목에 건 사진기에 이번 소풍의 단체 사진
      g.restore(); g.restore();
    }
  }
  function drawPhoto(g, b) {   // 폴라로이드가 떨어져 흔들린 뒤 멈춘다
    const card = ph === 'gphoto' ? gcard : pcShotCard(last.id, last.won, 1.6), k = ph === 'gphoto' ? 1.6 : 1.6, u = clamp(at / 0.5, 0, 1), drop = 1 - Math.pow(1 - u, 3), y = -260 + (290 + 260) * drop, sw = Math.sin(at * 7) * 0.09 * Math.max(0, 1 - at / 1.4) + (ph === 'gphoto' ? -0.02 : hash(id + 3) * 0.1 - 0.05);
    const zoom = ph === 'gphoto' ? 1.0 : 1.12; g.save(); g.translate(195, y); g.rotate(sw); g.drawImage(card, -card.width / k * zoom / 2, -card.height / k * zoom / 2, card.width / k * zoom, card.height / k * zoom);
    if (ph === 'photo' && at > 0.45) { const q = clamp((at - 0.45) / 0.3, 0, 1), e = 1 - Math.pow(1 - q, 3), ws = last.won; g.save(); g.translate(78, 38); g.rotate(-0.25); g.scale(2.4 - 1.4 * e, 2.4 - 1.4 * e); g.globalAlpha = Math.min(1, q * 2); const col = ws ? '#2fa35a' : '#f07a1a'; rr2(g, -46, -30, 92, 60, 10); g.strokeStyle = col; g.lineWidth = 6; g.stroke(); pcInk(g, ws ? '기념' : '웃긴', 0, 2, 44, col, null, 'do'); g.restore(); }   // 도장: 0.3초 안에 쾅
    g.restore();
    if (ph === 'gphoto' && gk === 3 && gu & 2) { const ring = at < 0.7; guestPut(g, 1, 318 + (ring ? Math.sin(at * 90) * 3 : 0), 526, 76, ring ? 2 : 0); if (at > 0.9) pcInk(g, '…5분만 더.', 150, 534, 26, '#fff', CAST_INK); }   // 때르릉 울리고 다시 잔다
  }

  hud(' ', ' '); begin();
  return {
    update, draw, down, move, up: () => up(), cancel: () => up(true), key() {}, unit: mode === 'run' ? '번' : '장', best: mode === 'run' ? 'picnic-run' : 'picnic-best', score: () => mode === 'run' ? wins : shots,
    mid: () => mode === 'run' ? wins + '번' : '사진 ' + pcCount(book) + '/' + PC_N,
    test: { layout: () => { const b = box(), w = wordAt(b), pb = $('pause').getBoundingClientRect(), c = clockRect(b); return { box: { x: b.ox, y: b.oy, w: 390, h: 560 }, plate: plateRect(b, w), clock: { x: c.x0, y: c.y, w: c.x1 - c.x0, h: c.h }, chip: chipShown(b) ? { x: 14, y: 16, w: 132, h: 40 } : null, pause: { x: pb.x / scale, y: pb.y / scale, w: pb.width / scale, h: pb.height / scale }, room: w.room, e: w.e }; }, rest: () => offT, who: gWho, clockF, banner: () => [banner, bannerT], word: wordK, wordAt: () => wordAt(box()), chip: () => chipShown(box()), box, pos: i => { const b = box(), q = gPos(i); return [b.ox + q[0], b.oy + 36 + q[1]]; }, count: gCount, st: () => ({ rest: offT, ph, at, t, scene, mode, S, list, fi, id, first, won, shots, pt, T, held, pass, lives, wins, lv, fast, gk, gT, li, lines, hs, lid, lastShot, book: pcBook(), crew, flash, faster, gu, catT, gRb, gg: { x: gg.x, y: gg.y, tx: gg.tx, ty: gg.ty } }), G: () => G, gm: () => gm, shoot, skip: () => { at = 99; } },
  };
};

// 달리는 버스의 지붕 창: 열일곱째 자리. 비었으면 점선 얼굴과 물음표가 깜빡이고, 탔으면 내 얼굴이 밖으로 나와 흔들린다. bus.js의 busArt가 부른다
function pcRoof(g, t) {
  const x = 196, y = 6, on = pcBoarded();
  if (on) { const c = pcChar(); g.save(); g.translate(x, y - 2); g.rotate(Math.sin(t * 4) * 0.16); pcHead(g, c, 0, -14, 0.82, 7); g.restore(); }
  else { const blink = calm || Math.floor(t * 1.6) % 2 === 0; g.save(); g.globalAlpha = blink ? 0.95 : 0.35; g.strokeStyle = '#fff'; g.lineWidth = 2.6; g.setLineDash([4, 4]); g.beginPath(); g.arc(x, y - 14, 14, 0, 7); g.stroke(); g.setLineDash([]); pcInk(g, '?', x, y - 13, 20, '#fff', CAST_INK, 'do'); g.restore(); }
  inkLine(g, inkBox(x - 22, y - 5, 44, 9), 5, '#e09a12', CAST_INK, 2.4);
}

// ── 소풍 지도(#picnic)와 타기 화면 ──
let pcDraft = null, pcEdit = false;
const pcBusUp = () => { const f = pcFromMap; pcFromMap = false; f ? picnic() : menu(); };   // 지도에서 연 명단의 뒤로 가기는 지도로
const pcUp = () => { if (!$('pcpop').hidden) { pcClose(); return guard(); } if (pcEdit) return picnic(); menu(); };
function picnic(edit) {
  openPage('picnic'); const b = pcBook(); pcEdit = !!edit; $('pcpop').hidden = true; $('pctitle').textContent = edit ? '내 얼굴' : '우리 반 소풍'; $('pcn').textContent = '';
  pcFromMap = false; if (b.me && !edit && pcCount(b) >= PC_N && !(b.done >> 5 & 1) && !(name === 'picnic' && arg === 6)) return start('picnic', 6);   // 33장을 이미 다 모았으면 처음 들어올 때 끝 장면
  if (b.me && !edit) pcMap(b); else pcBoard(b, !!edit); $('picnic').scrollTop = 0;
}
// 지금 할 일: 열린 정류장 → 새 친구와 놀기 → 단체 사진 → 쉬지 않고 소풍
function pcNext(b, crew) {
  for (let s = 0; s < 4; s++) if (!(b.done >> s & 1)) return { s, label: (PC_STOPS[s].who.some(i => b.got[i]) ? '이어 가기  ' : '출발!  ') + (s + 1) + ' ' + PC_STOPS[s].name };
  const late = PC_STOPS.findIndex(st => st.who.some(i => crew.includes(i) && !b.got[i]));
  if (late >= 0) { const who = PC_STOPS[late].who.find(i => crew.includes(i) && !b.got[i]); return { s: late, label: '새 친구와 놀기  ' + CAST[who].name }; }
  return b.done >> 4 & 1 ? { s: -1, label: '쉬지 않고 소풍' } : { s: 4, label: '단체 사진 찍으러' };
}
function pcTilt(g, card, x, y, w, a) { const h = w * card.height / card.width; g.save(); g.translate(x, y); g.rotate(a); g.drawImage(card, -w / 2, -h / 2, w, h); g.restore(); }
function pcThumb(c, id, b, crew) {   // 정류장 칸의 폴라로이드: 찍은 것만 붙이고, 둘 다 찍었으면 겹쳐 붙인다
  const g = c.getContext('2d'), m = b.got[id], tilt = (hash(id + 1) - 0.5) * 0.16; g.scale(2, 2);
  if (m === 1 || m === 2) { g.save(); g.translate(41, 47); g.rotate(tilt + 0.12); g.setLineDash([4, 3]); g.strokeStyle = '#7a7a98'; g.lineWidth = 1.6; g.strokeRect(-26, -30, 52, 62); g.restore(); }   // 빈 사진 자리
  if (!(m & 3)) pcTilt(g, pcBlankCard(id, crew.includes(id), 0.5), 37, 45, 62, tilt);
  else if (m === 3) { pcTilt(g, pcShotCard(id, false, 0.5), 33, 43, 56, tilt - 0.08); pcTilt(g, pcShotCard(id, true, 0.5), 41, 47, 56, tilt + 0.07); }
  else pcTilt(g, pcShotCard(id, m === 1, 0.5), 37, 45, 62, tilt);
}
function pcMap(b) {
  busGuests(); const crew = pcCrew(), n = pcCount(b), nx = pcNext(b, crew), open = s => !s || b.done >> (s - 1) & 1;
  $('pcn').textContent = '사진 ' + n + '/' + PC_N; $('pcn').className = n >= PC_N ? 'gold' : '';
  $('pcbody').innerHTML = '<canvas id="pcbus" class="busart" aria-label="소풍 버스"></canvas><button id="pcgo">' + nx.label + '</button>'
    + PC_STOPS.map((s, i) => { const got = s.who.reduce((a, id) => a + (b.got[id] & 1) + (b.got[id] >> 1 & 1), 0), all = s.who.filter(id => crew.includes(id)).length * 2;
      return '<div class="pcstop' + (open(i) ? '' : ' lock') + '">' + (all && got === all ? '<span class="pcstamp">완료</span>' : '') + '<h3><b>' + (i + 1) + '</b>' + s.name + '<em>' + (open(i) ? '사진 ' + got + '/' + all : '잠김') + '</em></h3><div class="pcrow">'
        + s.who.map(id => '<button class="pcc" data-n="' + id + '"' + (open(i) ? '' : ' disabled') + ' aria-label="' + (crew.includes(id) ? CAST[id].name : '아직 안 탄 친구') + '"><canvas width="148" height="176"></canvas><i>' + (crew.includes(id) ? CAST[id].name : '???') + '</i></button>').join('') + '</div></div>'; }).join('')
    + '<button id="pcgroup"' + (b.done >> 3 & 1 ? '' : ' disabled') + '><canvas width="240" height="260"></canvas><span><b>단체 사진</b><i>' + (b.shot ? '크게 보기' : b.done >> 3 & 1 ? '12초 타이머로 한 장' : '별밤을 끝내면 찍어요') + '</i></span></button>'
    + '<button id="pcrun"' + (b.done & 1 ? '' : ' disabled') + '><b>쉬지 않고 소풍</b><i>' + (b.done & 1 ? '도시락 셋, 지면 하나 엎는다' + (record('picnic-run') ? '  최고 ' + record('picnic-run') + '번' + (pcRunPlace(record('picnic-run')) ? ', ' + pcRunPlace(record('picnic-run')) : '') : '') : '휴게소를 끝내면 열려요') + '</i></button>'
    + (b.done >> 5 & 1 ? '<button id="pcfin">끝 장면 다시 보기</button>' : '') + '<div class="pcfoot"><button id="pcface">내 얼굴</button><button id="pclist">명단</button></div>';
  busShow('pcbus', []);
  document.querySelectorAll('#pcbody .pcc canvas').forEach(c => pcThumb(c, +c.parentNode.dataset.n, b, crew));
  const gc = $('pcgroup').firstChild.getContext('2d'); gc.scale(2, 2);
  if (b.shot) pcTilt(gc, pcGroupCard(b.shot, 0.5, b.guest), 60, 66, b.guest[0] ? 100 : 112, -0.04); else { gc.fillStyle = 'rgba(120,130,170,.18)'; rr2(gc, 6, 8, 108, 118, 6); gc.fill(); pcInk(gc, '?', 60, 66, 60, '#9aa3c4', null, 'do'); }
}
function pcClose() { $('pcpop').hidden = true; }
function pcOpen(n) {   // 정류장 칸을 누르면 크게 본다
  busGuests(); const b = pcBook(), crew = pcCrew(), P = PC_PLAY[n] || {}, here = crew.includes(n), s = PC_STOPS.findIndex(x => x.who.includes(n)), bi = BUS.findIndex(x => x[0] === n), m = b.got[n];
  $('pcpop').innerHTML = '<div class="pcbox"><h3>' + (here ? CAST[n].name : '???') + '<em>' + (s + 1) + ' ' + PC_STOPS[s].name + '</em></h3>'
    + (here ? '<div class="pcpair"><div><canvas></canvas><i>기념사진</i></div><div><canvas></canvas><i>웃긴 사진</i></div></div><p>' + (P.word ? '「' + P.word + '」 ' + (P.ask || '') : '') + '</p><button id="pcsolo"' + (PC_PLAY[n] ? '' : ' disabled') + '>이 놀이만 하기</button>'
      : '<div class="pcpair one"><div><canvas></canvas><i>아직 안 탔어요</i></div></div><p>' + (bi >= 0 ? '타는 때: ' + BUS[bi][1] : '') + '</p>') + '<button id="pcx">닫기</button></div>';
  const cs = [...$('pcpop').querySelectorAll('canvas')]; cs.forEach(c => { c.width = 264; c.height = 336; });   // 글이 두 줄인 사진까지 다 들어가는 높이
  const draw = (c, card) => { const g = c.getContext('2d'); g.clearRect(0, 0, 264, 336); g.drawImage(card, 0, 0, 264, 264 * card.height / card.width); };
  if (here) { draw(cs[0], m & 1 ? pcShotCard(n, true, 1) : pcBlankCard(n, true, 1)); draw(cs[1], m & 2 ? pcShotCard(n, false, 1) : pcBlankCard(n, true, 1)); } else draw(cs[0], pcBlankCard(n, false, 1));
  $('pcpop').dataset.n = n; $('pcpop').hidden = false;
}
function pcOpenGroup() {
  busGuests(); const b = pcBook(); if (!b.shot) return; $('pcpop').innerHTML = '<div class="pcbox"><h3>단체 사진<em>우리 반 소풍</em></h3><div class="pcpair one big"><div><canvas></canvas></div></div><button id="pcsave">그림으로 저장</button><button id="pcretake">타이머 사진만 다시</button><button id="pcx">닫기</button></div>';
  const c = $('pcpop').querySelector('canvas'), card = pcGroupCard(b.shot, 1.4, b.guest); c.width = card.width; c.height = card.height; c.getContext('2d').drawImage(card, 0, 0); $('pcpop').dataset.n = 'g'; $('pcpop').hidden = false;
}
function pcSavePic() {   // 단체 사진을 그림 파일로. 공유가 되는 기기는 공유 창으로, 아니면 내려받는다. 인터넷 없이 된다
  const b = pcBook(), card = pcGroupCard(b.shot, 1.4, b.guest); card.toBlob(async blob => {
    const f = new File([blob], 'our-class-picnic.png', { type: 'image/png' });
    try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });
}
// 타기 화면: 내 얼굴을 고르고 버스에 탄다
function pcPaintBoard() {
  const d = pcDraft, big = $('pcface').getContext('2d'); big.setTransform(2, 0, 0, 2, 0, 0); big.clearRect(0, 0, 132, 140); pcHead(big, pcChar(d), 76, 58, 1.8, 1, true);
  document.querySelectorAll('#pcbody [data-k=hs] canvas, #pcbody [data-k=ac] canvas').forEach(c => { const g = c.getContext('2d'), b = c.parentNode; g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, 50, 56); const m = Object.assign({}, d, { [b.dataset.k]: +b.dataset.v }); pcHead(g, pcChar(m), 25, 26, 0.8, 1); });
  pcChar(d); document.querySelectorAll('#pcbody [data-k]').forEach(b => b.setAttribute('aria-pressed', String(d[b.dataset.k] == b.dataset.v)));
}
function pcBoard(b, edit) {
  const crew = pcCrew(), d = pcDraft = Object.assign({}, b.me || pcDefault()), nato = crew.includes(7), sw = (k, v) => '<button data-k="' + k + '" data-v="' + v + '" style="--c:' + v + '" aria-label="' + (k === 'hc' ? '머리 색' : '옷 색') + '"><s></s></button>';
  $('pcbody').innerHTML = '<canvas id="pcbus" class="busart small" aria-label="소풍 버스"></canvas>'
    + '<div id="pcsay"><canvas id="pcface" width="264" height="280" aria-label="내 얼굴"></canvas><div class="pcbub"><canvas id="pcsayhead" width="88" height="88"></canvas><p><b>' + (nato ? '나또박' : '기사님') + '</b>' + (nato ? '좌석은 17개. 하나는 네 자리야.' : '한 자리 남았다. 네 자리다.') + '</p></div></div>'
    + '<div class="pcopt"><b>머리 모양</b><div class="pcrow5">' + [0, 1, 2, 3, 4].map(i => '<button data-k="hs" data-v="' + i + '" aria-label="머리 모양 ' + (i + 1) + '"><canvas width="100" height="112"></canvas></button>').join('') + '</div></div>'
    + '<div class="pcopt"><b>머리 색</b><div class="pcrow5 dots">' + PC_HAIR.map(c => sw('hc', c)).join('') + '</div></div>'
    + '<div class="pcopt"><b>쓴 것</b><div class="pcrow3">' + [[2, '맨머리'], [0, '안경'], [1, '모자']].map(([v, t]) => '<button data-k="ac" data-v="' + v + '" aria-label="' + t + '"><canvas width="100" height="112"></canvas></button>').join('') + '</div></div>'
    + '<div class="pcopt"><b>옷 색</b><div class="pcrow4 dots">' + PC_COLS.map(c => sw('col', c)).join('') + '</div></div>'
    + '<div class="pcbar"><button id="pcrand">아무거나</button><button id="pcride">' + (edit ? '이걸로 바꾸기' : '버스에 타기') + '</button></div>';
  busShow('pcbus', []);
  const g = $('pcsayhead').getContext('2d'); g.scale(2, 2); if (nato) castHead(g, CAST[7], 22, 24, 1.05); else pcDriver(g, 22, 25, 1.15);
  // 맨머리 고르는 칸은 얼굴만, 모자 칸은 쓰고 있다
  pcPaintBoard();
}
document.addEventListener('click', e => {
  const t = e.target.closest('#picnic button'); if (!t || $('picnic').hidden) return; const id = t.id;
  if (t.dataset.k) { pcDraft[t.dataset.k] = /^\d+$/.test(t.dataset.v) ? +t.dataset.v : t.dataset.v; return pcPaintBoard(); }
  if (id === 'pcrand') { const r = L => L[Math.floor(Math.random() * L.length)]; Object.assign(pcDraft, { hs: Math.floor(Math.random() * 5), hc: r(PC_HAIR), ac: r([0, 1, 2]), col: r(PC_COLS) }); return pcPaintBoard(); }
  if (id === 'pcride') { const b = pcBook(); b.me = Object.assign({ cl: 3 }, pcDraft); pcSaveBook(b); if (pcEdit) { pcEdit = false; return picnic(); } pcBoardNow = true; return start('picnic', 0); }
  if (id === 'pcgo') { const nx = pcNext(pcBook(), pcCrew()); return start('picnic', nx.s); }
  if (t.classList.contains('pcc')) return pcOpen(+t.dataset.n);
  if (id === 'pcgroup') return pcOpenGroup(); if (id === 'pcrun') return start('picnic', -1); if (id === 'pcface') return picnic(true); if (id === 'pclist') { pcFromMap = true; return busCrew(); } if (id === 'pcfin') return start('picnic', 6);
  if (id === 'pcx') return pcClose(); if (id === 'pcsolo') return start('picnic', 100 + +$('pcpop').dataset.n); if (id === 'pcsave') return pcSavePic(); if (id === 'pcretake') return start('picnic', 5);
  if (id === 'pcback') return pcUp();
});
$('pcpop').addEventListener('click', e => { if (e.target === $('pcpop')) pcClose(); });
