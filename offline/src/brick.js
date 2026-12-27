// 낙서 지우기: 벽돌깨기. 자를 밀어 지우개 공을 튕기고, 공책의 낙서를 칸칸이 지운다.
// 그림 한 칸이 벽돌 하나. 대문자는 한 번, 소문자는 두 번 맞아야 지워진다. # 클립(안 깨짐), * 물풍선(둘레까지), ? 선물(꼭 아이템)
const BK_C = { R: '#f27d7d', O: '#ffb066', Y: '#ffdf5e', G: '#8fd9a8', B: '#7fb2e5', S: '#bfe3f7', V: '#c9b6ea', P: '#ffb3d1', K: '#7886a8', W: '#ffffff', N: '#c99a6b' };
const BK_INK = '#2b3a67', BK_RED = '#d9363e';
// 쪽 자료: [이름, 도안, 보스 체력, 규칙, 눈 자리 둘 [칸, 줄]]
// 규칙: drive 그림이 좌우로 오간다, sway 줄마다 번갈아 흔들린다, float 위아래로 뜬다, melt 칸이 지워지면 위 칸이 내려온다, dark 공 둘레만 환하다
// 움직이는 쪽(drive, sway)은 벽 쪽에 공이 지나갈 틈이 남도록 그림이 가운데 아홉 칸 안에 있다
const BK_ART = [
  ['하트', ['..RR...RR..', '.RRRR.RRRR.', '.RPRR?RRRR.', '.RRRRRRRRR.', '..RRRRRRR..', '...RRRRR...', '....RRR....'], 0, '', [[3, 2], [7, 2]]],
  ['고양이', ['.O.......O.', '.OO.....OO.', '.OOOOOOOOO.', '.OKOO?OOKO.', '.OOOOPOOOO.', '.OWWWKWWWO.', '..OWWWWWO..'], 0, '', [[3, 3], [7, 3]]],
  ['떡볶이', ['...S...S...', '..S...S....', '.OROROROOR.', '.RYORROYRO.', 'BBBBB?BBBBB', '.WWWWWWWWW.', '.WPWPWPWPW.', '..BBBBBBB..'], 0, '', [[3, 3], [7, 3]]],
  ['학교 버스', ['..YYYYYY...', '.YSSYSSYS..', '.YSSYSSYS..', '.YyYy?yYy..', '.YYYYYYYR..', '..KKK.KKK..', '...K...K...'], 0, 'drive', [[2, 1], [5, 1]]],
  ['수박', ['....GGG....', '..GGRRRGG..', '.GRRKRKRRG.', '.GRKR*RKRG.', '.GRRKRKRRG.', '..gRR?RRg..', '...ggggg...'], 0, '', [[3, 2], [7, 2]]],
  ['단원평가', ['...........', '...........', '...........', '...........', '...........', '...........', 'SS.PP.PP.SS', '.YY.Y?Y.YY.'], 14],
  ['공룡', ['......GGGG.', '.....GGKGGG', '.....GGGGGG', '.O...GGGWW.', '.GO.OGGG...', '.GGOGGGGG..', '..GGG*GG...', '..gGGGGg...', '...G?.G....', '...gg.gg...'], 0, '', [[6, 1], [8, 1]]],
  ['문어', ['...VVVVV...', '..VVVVVVV..', '.VVWVVVWVV.', '.VVKV?VKVV.', '.VVVVPVVVV.', '..VvvvvvV..', '.V.V.V.V.V.', '.V..V.V..V.', '.#...#...#.'], 0, 'sway', [[3, 2], [7, 2]]],
  ['로켓', ['.....R.....', '....RRR....', '...WWWWW...', '...WSSSW...', '...WSBSW...', '...WW?WW...', '..RwWWWwR..', '.RRwW*WwRR.', '.R..OYO..R.', '....YOY....', '.....Y.....'], 0, 'float', [[4, 3], [6, 3]]],
  ['생일 케이크', ['..Y..Y..Y..', '..R..B..G..', '.PPPPPPPPP.', '.WPWWPWWPW.', '.NNN*?*NNN.', '.NPNPNPNPN.', '#SSSSSSSSS#'], 0, 'melt', [[3, 3], [7, 3]]],
  ['성', ['R....Y....R', 'K.K.KRK.K.K', 'KKK.KKK.KKK', 'KSK?KSK?KSK', '.KKKKkKKKK.', '.K*KKKKK*K.', '..K*NNN*K..', '...KNYNK...', '#..#...#..#'], 0, 'dark', [[4, 2], [6, 2]]],
  ['기말고사', ['...........', '...........', '...........', '...........', '...........', '...........', '#RR.ROR.RR#', '.oo.o?o.oo.', 'YY.Y*.*Y.YY'], 34],
];
// 그린 아이와 두 마디: [우리 반 번호(-1은 보스), 맡기며, 지운 뒤]
const BK_WHO = [
  [5, '좋아하는 마음을 그렸어!', '마음은 안 지워졌어!'],
  [4, '...고양이.', '...야옹.'],
  [13, '보기만 해도 배고파.', '다 먹은 거야?'],
  [3, '빨리 지워. 빨리.', '벌써 끝? 나보다 빠르네.'],
  [11, '한 입만 먹고 지우자.', '씨만 남았네.'],
  [-1, '몇 점인지 궁금하지?', '0점... 내가?'],
  [0, '크아아앙!!!!', '멸종했다!!!!'],
  [6, '다리가 여덟~ 도레미파솔라시도~', '먹물은 안 나왔네~'],
  [8, '달까지 다 보여!', '착륙한 거 봤어!'],
  [14, '내 생일 아님! 하하하!', '초는 누가 불었어? 하하하!'],
  [1, '이 성 주인이 나야.', '더 큰 성으로 이사 갈 거야.'],
  [-1, '범위는 이 공책 전부다.', '범위를... 잘못 냈다'],
];
const BK_LAST = '공책이 하얘졌다. 이제 내가 그릴 차례다.', BK_MERCY = '세 번 졌다. 그린 아이가 그냥 두자고 했다.';
// 내 낙서: 11×8칸 석 장. 글자는 BK_ART와 같고 선물은 하나, 물풍선은 둘까지
const BK_INKS = 'ROYGBSVPKN', BK_NAMES = { R: '빨강', O: '주황', Y: '노랑', G: '초록', B: '파랑', S: '하늘', V: '보라', P: '분홍', K: '남색', N: '갈색' }, BK_NEED = 8;
function bkClean(a) {
  if (!Array.isArray(a)) return null; let gift = 0, ball = 0;
  const rows = Array.from({ length: 8 }, (_, r) => Array.from({ length: 11 }, (_, c) => {
    const ch = typeof a[r] === 'string' ? a[r][c] : ''; if (!ch || !'ROYGBSVPKWN*?'.includes(ch)) return '.';
    if (ch === '?' && ++gift > 1) return '.'; if (ch === '*' && ++ball > 2) return '.'; return ch;
  }).join(''));
  return rows.some(s => /[^.]/.test(s)) ? rows : null;
}
function bkMine() { let b = null; try { b = JSON.parse(save.get('mydoodle')); } catch (e) {} return Array.from({ length: 3 }, (_, i) => bkClean(Array.isArray(b) ? b[i] : null)); }
const bkCount = rows => rows.reduce((a, s) => a + s.replace(/\./g, '').length, 0);
// 내 낙서의 눈: 맨 위쪽 칸 둘(같은 줄이면 그 줄의 양끝)
function bkTop(rows) {
  const L = []; rows.forEach((s, r) => [...s].forEach((ch, c) => { if (ch !== '.') L.push([c, r]); })); if (!L.length) return [];
  const row = L.filter(p => p[1] === L[0][1]); return row.length > 1 ? [row[0], row[row.length - 1]] : [L[0], L[1] || L[0]];
}

function bkCell(g, ch, hp, x, y, w, h, seed, edge) {
  const m = w / 34, two = ch >= 'a' && ch <= 'z';
  if (edge) { inkLine(g, inkBox(x + 1.5 * m, y + 1.5 * m, w - 3 * m, h - 3 * m), seed, null, edge, 1.8 * m); return; }   // 어두운 쪽에서 윤곽만 비치게
  if (ch === '#') { inkLine(g, inkBox(x + 1.5 * m, y + 2 * m, w - 3 * m, h - 4 * m), seed, '#aab6c9', BK_INK, 2.2 * m); g.lineWidth = 2 * m; g.beginPath(); g.moveTo(x + 9 * m, y + h * 0.4); g.lineTo(x + w - 8 * m, y + h * 0.4); g.moveTo(x + 9 * m, y + h * 0.65); g.lineTo(x + w - 13 * m, y + h * 0.65); g.stroke(); return; }
  inkLine(g, inkBox(x + 1.5 * m, y + 1.5 * m, w - 3 * m, h - 3 * m), seed, ch === '*' ? '#6cc7e8' : ch === '?' ? '#ffe94a' : BK_C[ch.toUpperCase()], BK_INK, (two && hp > 1 ? 3.4 : 1.8) * m);
  // 색연필로 칠한 결
  g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2 * m; g.beginPath(); for (let i = 0; i < 3; i++) { const a = x + (8 + i * 8 + hash(seed + i) * 3) * m; g.moveTo(a, y + h - 5 * m); g.lineTo(a + 5 * m, y + 5 * m); } g.stroke();
  if (two && hp > 1) { g.strokeStyle = BK_INK; g.lineWidth = 1.6 * m; g.strokeRect(x + 6 * m, y + 6 * m, w - 12 * m, h - 12 * m); }
  if (two && hp === 1) { g.strokeStyle = BK_INK; g.lineWidth = 1.8 * m; g.beginPath(); g.moveTo(x + w * 0.35, y + 2 * m); g.lineTo(x + w * 0.5, y + h * 0.5); g.lineTo(x + w * 0.42, y + h - 2 * m); g.stroke(); }
  if (ch === '*' || ch === '?') { g.fillStyle = BK_INK; g.textAlign = 'center'; g.font = `700 ${h * 0.95}px Gaegu,sans-serif`; g.fillText(ch === '?' ? '?' : '펑', x + w / 2, y + h * 0.82); }
}
// 도안을 칸 cw×ch로 그린다(낙서장, 퍼즐 장면)
function bkThumb(g, art, x, y, cw, ch) { art.forEach((row, r) => [...row].forEach((c, k) => { if (c !== '.') bkCell(g, c, 2, x + k * cw, y + r * ch, cw, ch, k * 17 + r * 31); })); }
// 눈: 흰자 위에 검은 눈동자. (lx, ly)는 보는 쪽, o.shut 감김, o.fear 겁먹음, o.sx·o.sy 찌그러짐
function bkEye(g, x, y, r, lx, ly, o) {
  g.save(); g.translate(x, y); if (o.sx) g.scale(o.sx, o.sy);
  if (o.shut) { g.strokeStyle = BK_INK; g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(-r * 0.8, 0); g.quadraticCurveTo(0, r * 0.55, r * 0.8, 0); g.stroke(); }
  else {
    g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.9; g.strokeStyle = BK_INK; g.stroke();
    const pr = r * (o.fear ? 0.3 : 0.5), d = Math.hypot(lx, ly) || 1, k = Math.min(r - pr - 1.2, d) / d, px = lx * k + (o.sh || 0), py = ly * k;
    g.beginPath(); g.arc(px, py, pr, 0, 7); g.fillStyle = BK_INK; g.fill(); g.beginPath(); g.arc(px - pr * 0.3, py - pr * 0.35, pr * 0.3, 0, 7); g.fillStyle = '#fff'; g.fill();
  }
  g.restore();
}
// 시험지 얼굴. (0,0)이 가운데, 폭 104, 높이 112
function bkFace(g, title, mad, flash, q) {
  const king = title === '기말고사';
  inkLine(g, inkBox(-52, -56, 104, 112), 3, flash ? '#fff8c9' : king ? '#ffd9d9' : '#ffffff', BK_INK, 3, false, q);
  if (king) inkLine(g, [[-36, -56], [-42, -84], [-19, -69], [0, -90], [19, -69], [42, -84], [36, -56]], 9, '#ffb800', BK_INK, 2.6, false, q);
  g.fillStyle = BK_INK; g.textAlign = 'center'; g.font = '700 24px Gaegu,sans-serif'; g.fillText(title, 0, -32);
  const m = mad ? 5 : 0;
  inkLine(g, [[-32, -18 - m], [-11, -10 + m / 2]], 4, null, BK_INK, 3.4, true, q); inkLine(g, [[32, -18 - m], [11, -10 + m / 2]], 6, null, BK_INK, 3.4, true, q);
  g.fillStyle = mad ? BK_RED : BK_INK; for (const e of [-20, 20]) { g.beginPath(); g.arc(e, -2, 4.4, 0, 7); g.fill(); }
  mad ? inkLine(g, inkBox(-13, 13, 26, 11), 7, '#fff', BK_RED, 3, false, q) : inkLine(g, [[-13, 20], [-5, 13], [5, 13], [13, 20]], 7, null, BK_RED, 3, true, q);
  for (const y of [34, 44]) inkLine(g, [[-38, y], [y > 40 ? 8 : 38, y]], y, null, '#8fa0c4', 1.6, true, q);
}
function bkBook() { let b = null; try { b = JSON.parse(save.get('brickbook')); } catch (e) {} return Array.from({ length: BK_ART.length }, (_, i) => Array.isArray(b) ? clamp(Math.floor(+b[i]) || 0, 0, 3) : 0); }
// 그린 아이의 얼굴은 한 번만 그려 두고 쓴다
const bkFaces = {};
function bkFaceImg(id, look) {
  const k = id + ':' + look; if (bkFaces[k]) return bkFaces[k];
  const c = document.createElement('canvas'); c.width = c.height = 140; castHead(c.getContext('2d'), CAST[id], 70, 70, 2, look); return bkFaces[k] = c;
}
// 글을 폭에 맞춰 줄로 나눈다
function bkWrap(g, s, maxW) {
  const out = []; let line = '';
  for (const w of s.split(' ')) { const t = line ? line + ' ' + w : w; if (line && g.measureText(t).width > maxW) { out.push(line); line = w; } else line = t; }
  out.push(line); return out;
}

Games.brick = function (no) {
  const mine = typeof no === 'string' && /^my[0-2]$/.test(no) && bkMine()[+no[2]] ? +no[2] : -1;
  if (mine < 0) no = BK_ART[no] ? no : 0;
  const rows = mine >= 0 ? bkMine()[mine] : null, lv = mine >= 0 ? 3 : no, cells = rows ? bkCount(rows) : 0;
  const [title, art, bossHp, rule, eyeAt] = mine >= 0 ? ['내 낙서', rows, 0, '', bkTop(rows)] : BK_ART[no];
  const who = mine >= 0 ? [7, '칸은 ' + cells + '개. 다 지워 보자.', cells + '칸, 전부 지웠어. 정확해.'] : BK_WHO[no];
  const COLS = 11, CW = 34, R = 7.5;
  // 약: [이름표, 지속 초, 외침]. bad는 나쁜 것
  const CAPS = { long: ['길게', 14, '긴 자!'], multi: ['공 셋', 0, '공이 셋!'], laser: ['연필', 8, '연필 발사!'], net: ['그물', 0, '바닥에 그물!'], slow: ['천천히', 10, '천천히~'], pierce: ['뻥뻥', 7, '뻥뻥 뚫는 공!'], heart: ['♥', 0, '목숨 +1'], short: ['짧게', 8, '자가 부러졌다!'], fast: ['빨리', 7, '으악, 빨라졌다!'] };
  const BAD = { short: 1, fast: 1 };
  const ENDS = ['지우개가 굴러갔다', '지우개는 책상 밑에', '낙서가 이겼다'];
  const PW = lv < 2 ? 100 : 92;
  let X0 = 0, X1 = 390, TOP = 84, PY = 500, CH = 22, lw = 0, lh = 0;
  let px = 0, lastX = null, pw = PW, t = 0, score = 0, lives = 3, net = lv < 2 || mine >= 0 || lv === 7 || lv === 9 ? 2 : 1, combo = 0, idle = 0, run = 0, dry = 0, lost = 0;
  let balls = [], caps = [], shots = [], chalk = [], texts = [], buff = {}, cool = 0, serve = true, wait = 0, won = 0, flat = 0, result = null;
  let layer = null, edge = null, dk = null, dirty = true, dust = 0, eyes = [];
  let dvx = 0, flo = 0, swx = 0;   // 규칙이 옮기는 만큼: 그림 전체 가로, 세로, 줄 가로
  const bricks = [], low = [];
  art.forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') { bricks.push({ c, r, r0: r, ch, hp: ch >= 'a' && ch <= 'z' ? 2 : 1, fuse: 0, sl: 0, seed: c * 17 + r * 31 }); low[c] = Math.max(low[c] || 0, r); } }));
  let boss = bossHp ? { hp: bossHp, max: bossHp, x: 0, y: 0, t: 0, hit: 0, cd: 3, grow: 11, safe: 0 } : null;
  // 벽 쪽에 공이 지나갈 틈(공 지름 15 + 2)을 남기는 그림의 이동 범위
  const minC = Math.min(...bricks.map(b => b.c)), maxC = Math.max(...bricks.map(b => b.c));
  const lo = 9 - minC * CW, hi = 365 - (maxC + 1) * CW, mid = (lo + hi) / 2, amp = rule === 'drive' ? Math.min(46, (hi - lo) / 2) : rule === 'sway' ? Math.max(0, Math.min(14, -lo, hi)) : 0;

  // 화면 크기가 바뀌면 자리를 다시 잡는다
  function place() {
    if (W === lw && H === lh) return;
    const ox = X0, first = !lw, oy = PY; lw = W; lh = H; X0 = (W - 390) / 2; X1 = X0 + 390; PY = H - 122;
    // 점수판은 아이템 시간까지 세 줄 자리를 늘 비워 둔다
    TOP = ((parseFloat(getComputedStyle($('hud')).paddingTop) || 12) + 90) / scale; CH = clamp((PY - TOP) * 0.045, 18, 26); dirty = true;
    if (first) px = W / 2; else { const d = X0 - ox; px += d; for (const o of [...balls, ...caps, ...shots, ...chalk, ...texts]) { o.x += d; o.y = Math.max(TOP + 10, o.y * PY / oy); } }
  }
  place();
  // 칸의 자리: 규칙이 옮기는 만큼과, 내려오는 중인 칸의 남은 거리를 더한다
  const bx = b => X0 + 8 + b.c * CW + (rule === 'drive' ? dvx : rule === 'sway' ? (b.r % 2 ? -swx : swx) : 0);
  const by = b => TOP + 22 + b.r * CH + (rule === 'float' ? flo : 0) - (b.sl ? (1 - (1 - b.sl) * (1 - b.sl)) * CH : 0);
  const left = () => bricks.reduce((a, b) => a + (b.hp > 0 && b.ch !== '#' ? 1 : 0), 0);
  const speed = () => Math.min(445, 262 + lv * 9 + run * 2) * (lv === 7 ? 0.94 : lv === 9 ? 0.92 : 1) * (buff.slow ? 0.68 : 1) * (buff.fast ? 1.28 : 1);
  const say = (s, x, y, c) => texts.push({ s, x: clamp(x, X0 + 60, X1 - 60), y, t: 1, c: c || BK_INK });
  const turn = (b, a) => { b.dx = Math.cos(a); b.dy = Math.sin(a); };
  const cellAt = (c, r) => bricks.find(b => b.hp > 0 && b.c === c && b.r === r);
  function ready() { balls = [{ x: px, y: PY - 14, dx: 0, dy: -1 }]; serve = true; wait = 0; run = 0; }
  function launch() { if (!serve || won) return; serve = false; turn(balls[0], -Math.PI / 2 + rnd(0.2, 0.45) * (Math.random() < 0.5 ? -1 : 1)); beep(520, 0.08, 'triangle', 0.06, 1.4); }
  ready();

  // 규칙이 옮기는 만큼은 한 프레임에 한 번만 정한다(공이 잘게 나눠 움직이는 동안은 그대로)
  function shift() {
    const k = calm ? 0.5 : 1;
    if (rule === 'drive') dvx = mid + amp * k * Math.sin(t * 6.283 / 9);
    else if (rule === 'sway') swx = amp * k * Math.sin(t * 6.283 / 6);
    else if (rule === 'float') flo = 20 * k * Math.sin(t * 6.283 / 5);
  }
  shift();

  // 눈: 칸에 붙어 공을 본다. 붙은 칸이 지워지면 가까운 남은 칸으로 폴짝 옮겨 간다
  const alive = b => b.hp > 0 && b.ch !== '#';
  function nearBrick(c0, r0, other) {
    let best = null, bs = 1e9;
    for (const b of bricks) {
      if (!alive(b) || (other && b === other.b)) continue;
      // 두 눈이 되도록 나란히(같은 줄, 두 칸 이상 떨어져서)
      const s = Math.hypot(b.c - c0, b.r - r0) + (other ? Math.abs(b.r - other.b.r) * 0.9 + (Math.abs(b.c - other.b.c) < 2 ? 1.5 : 0) : 0);
      if (s < bs) { bs = s; best = b; }
    }
    return best;
  }
  for (const [c, r] of eyeAt || []) { const b = nearBrick(c, r, eyes[0]); if (b) eyes.push({ b, x: 0, y: 0, fx: 0, fy: 0, hop: 0, blink: rnd(1.5, 4), shut: 0, gone: 0, i: eyes.length }); }
  function eyeStep(dt) {
    const n = left();
    for (const e of eyes) {
      if (e.gone) continue;
      if (e.b.hp <= 0) {
        const nb = nearBrick(e.b.c, e.b.r, eyes.find(o => o !== e && !o.gone));
        if (!nb) { e.gone = 1; for (let i = 0; i < 5; i++) puff(e.x, e.y, rnd(-70, 70), rnd(-90, 0), '#fff', 0.5, 5, BK_INK); continue; }
        e.fx = e.x; e.fy = e.y; e.b = nb; e.hop = 0.25;
      }
      const tx = bx(e.b) + CW / 2, ty = by(e.b) + CH / 2;
      if (e.hop > 0) {
        e.hop = Math.max(0, e.hop - dt); const p = 1 - e.hop / 0.25, s = p * p * (3 - 2 * p); e.x = e.fx + (tx - e.fx) * s; e.y = e.fy + (ty - e.fy) * s - Math.sin(p * Math.PI) * 15 * (calm ? 0.5 : 1);
        if (!e.hop) for (let i = 0; i < 3; i++) puff(tx + rnd(-8, 8), ty + CH / 2, rnd(-40, 40), rnd(-40, -5), '#fff', 0.3, 4, BK_INK);
      } else { e.x = tx; e.y = ty; }
      if ((e.blink -= dt) < 0) { e.shut = 0.13; e.blink = rnd(2.2, 5); } if (e.shut > 0) e.shut -= dt;
      e.fear = n < 5;
    }
  }

  function drop(x, y, k) { caps.push({ x: clamp(x, X0 + 30, X1 - 30), y, k }); }
  function pick() {
    const pool = ['long', 'long', 'multi', 'multi', 'laser', 'laser', 'pierce', 'slow'];
    if (net < 2) pool.push('net', 'net'); if (lives < 3) pool.push('heart');
    if (lv > 1) pool.push('short', 'fast');
    return pool[Math.floor(Math.random() * pool.length)];
  }
  // 케이크: 지워진 칸의 세로줄에서 위의 칸이 한 칸씩 내려온다. 클립은 그대로 있어 막고, 처음 맨 아래보다는 내려가지 않는다
  function fall(c, r) {
    for (let k = r - 1; k >= 0; k--) { const b = cellAt(c, k); if (!b || b.ch === '#' || k + 1 > low[c] || cellAt(c, k + 1)) continue; b.r = k + 1; b.sl = 1; dirty = true; }
  }
  // quiet: 1은 연쇄·자동이라 소리와 글을 줄이고, 2는 끝 정리라 선물도 안 나온다
  function erase(b, quiet) {
    if (b.hp <= 0) return; b.hp = 0; dirty = true; idle = 0; const x = bx(b) + CW / 2, y = by(b) + CH / 2;
    combo++; score += (b.ch >= 'a' && b.ch <= 'z' ? 20 : 10) * Math.min(5, 1 + Math.floor(combo / 4)); if (combo % 8 === 0 && !quiet) say(combo + '번 연속!', x, y, BK_RED);
    for (let i = 0; i < 6; i++) puff(x + rnd(-12, 12), y + rnd(-6, 6), rnd(-90, 90), rnd(-130, 20), i % 2 ? BK_C[b.ch.toUpperCase()] || '#fff' : '#fff', 0.5, 6, BK_INK);
    beep(420 + Math.min(12, combo) * 45, 0.07, 'triangle', 0.06, 1.2);
    if (rule === 'melt') fall(b.c, b.r);
    if (b.ch === '*') { shake(6); beep(110, 0.25, 'square', 0.06, 0.5); for (const o of bricks) if (o !== b && o.hp > 0 && o.ch !== '#' && Math.abs(o.c - b.c) < 2 && Math.abs(o.r - b.r) < 2) o.fuse = 0.09; for (let i = 0; i < 14; i++) puff(x, y, rnd(-220, 220), rnd(-220, 120), '#6cc7e8', 0.6, 7, BK_INK); }
    if (b.ch === '?' && quiet !== 2) { drop(x, y, ['multi', 'long', 'pierce', 'laser'][Math.floor(Math.random() * 4)]); dry = 0; }
    else if (!quiet && caps.length < 2 && (++dry >= 10 || (dry > 3 && Math.random() < 0.15))) { dry = 0; drop(x, y, pick()); }
  }
  // 클립은 아무것도 바꾸지 않는다(막판 보정 시간도 그대로 흐른다)
  function hit(b, power) {
    if (b.ch === '#') { beep(900, 0.04, 'square', 0.03, 0.8); return; }
    b.hp -= power; dirty = true; idle = Math.min(idle, 4);
    if (b.hp > 0) beep(300, 0.05, 'square', 0.04, 0.9); else { b.hp = 1; erase(b); }
  }
  function hitBoss(n) {
    if (!boss || boss.safe > 0 || won) return; boss.hp -= n; boss.hit = 0.12; boss.safe = 0.06; idle = 0; combo++; score += 30; shake(3); beep(200, 0.1, 'square', 0.05, 0.6);
    if (Math.ceil(boss.hp) % 7 === 0 && caps.length < 2) drop(boss.x, boss.y + 60, pick());
    if (boss.hp <= 0) { for (let i = 0; i < 40; i++) puff(boss.x + rnd(-40, 40), boss.y + rnd(-40, 40), rnd(-200, 200), rnd(-240, 80), i % 3 ? '#fff' : '#ffe94a', 0.9, 8, BK_INK); shake(12); score += 500; boss = null; for (const b of bricks) if (b.ch !== '#') erase(b, 2); }
  }
  function take(k) {
    beep(BAD[k] ? 170 : 700, 0.18, 'triangle', 0.08, BAD[k] ? 0.5 : 1.8); say(CAPS[k][2], px, PY - 50, BAD[k] ? BK_RED : BK_INK); score += BAD[k] ? 0 : 20;
    if (k === 'long') delete buff.short; if (k === 'short') delete buff.long; if (k === 'slow') delete buff.fast; if (k === 'fast') delete buff.slow;
    if (CAPS[k][1]) buff[k] = CAPS[k][1];
    if (k === 'net') net = Math.min(2, net + 1); if (k === 'heart') lives = Math.min(4, lives + 1);
    if (k === 'multi') { if (serve) launch(); for (const b of [...balls]) for (const d of [-0.4, 0.4]) if (balls.length < 9) { const n = { x: b.x, y: b.y }; turn(n, Math.atan2(b.dy, b.dx) + d); balls.push(n); } }
  }
  function win() {
    won = 1.9; $('hud').classList.remove('dim'); texts = []; caps = []; chalk = []; shots = []; buff = {}; const stars = lost ? lost > 1 ? 1 : 2 : 3, bonus = lives * 100; score += bonus;
    let first = false;
    if (mine < 0) { const book = bkBook(); first = !book[no]; book[no] = Math.max(book[no], stars); save.set('brickbook', JSON.stringify(book)); }   // 연출 중에 나가도 남도록 바로 저장
    result = {
      win: true, stars: [1, stars > 1, stars > 2], tags: ['다 지움', lost ? '놓침 ' + lost + '번' : '한 번 이하', '안 놓침'],
      say: no === BK_ART.length - 1 && mine < 0 && first ? BK_LAST : who[2], next: mine < 0 && no + 1 < BK_ART.length ? no + 1 : -1, go: '다음 낙서로', redo: '이 낙서 다시',
    };
    // 마지막 쪽을 처음 깬 아이에게는 내 낙서를 그리라고 바로 이어 준다
    if (mine < 0 && no === BK_ART.length - 1 && first) { const at = bkMine().findIndex(m => !m); Object.assign(result, { go: '내 낙서 그리기', act: () => sketch(at < 0 ? 0 : at, false) }); }
    dirty = true; beep(660, 0.4, 'triangle', 0.09, 2);
  }
  // 세 번 졌으면 별 없이 다음 낙서가 열린다(마지막 쪽과 내 낙서는 넘어갈 곳이 없다)
  function lose() {
    const over3 = mine < 0 && no + 1 < BK_ART.length && mercy('brick', no), x = { say: ENDS[Math.floor(Math.random() * ENDS.length)], note: boss ? title + ' 체력 ' + Math.ceil(boss.hp) + ' 남았다' : '낙서 ' + left() + '칸 남았다' };
    if (over3) Object.assign(x, { note: BK_MERCY, pass: no + 1, passGo: '다음 낙서로' });
    end(title + ' 못 지웠다', x);
  }

  function moveBall(b, d) {
    b.x += b.dx * d; b.y += b.dy * d;
    if (b.x < X0 + R) { b.x = X0 + R; b.dx = Math.abs(b.dx); flat++; } else if (b.x > X1 - R) { b.x = X1 - R; b.dx = -Math.abs(b.dx); flat++; }
    if (b.y < TOP + R) { b.y = TOP + R; b.dy = Math.abs(b.dy); }
    // 자: 맞은 자리에 따라 튀는 방향이 정해진다
    if (b.dy > 0 && b.y > PY - 6 - R && b.y < PY + 12 && Math.abs(b.x - px) < pw / 2 + R) {
      b.y = PY - 6 - R; turn(b, -Math.PI / 2 + clamp((b.x - px) / (pw / 2), -1, 1) * 1.05 + rnd(-0.04, 0.04)); combo = 0; flat = 0; beep(240, 0.05, 'triangle', 0.05, 1.1);
      // 몇 개 안 남아 헛돌면 남은 낙서로 보내 준다
      if (idle > 6) { const L = bricks.filter(o => o.hp > 0 && o.ch !== '#'), o = boss || L[Math.floor(Math.random() * L.length)]; if (o) turn(b, Math.atan2((boss ? o.y : by(o) + CH / 2) - b.y, (boss ? o.x : bx(o) + CW / 2) - b.x)); }
    }
    if (b.dy > 0 && b.y > H - 34 && net > 0) { net--; b.y = H - 35; b.dy = -Math.abs(b.dy); say('그물이 살렸다!', b.x, H - 60); beep(350, 0.15, 'triangle', 0.06, 1.6); }
    if (boss) { const qx = clamp(b.x, boss.x - 52, boss.x + 52), qy = clamp(b.y, boss.y - 56, boss.y + 56); if (Math.hypot(b.x - qx, b.y - qy) < R) { hitBoss(1); if (boss) { const ex = (b.x - boss.x) / 52, ey = (b.y - boss.y) / 56; if (Math.abs(ex) > Math.abs(ey)) { b.dx = Math.abs(b.dx) * Math.sign(ex); b.x = boss.x + Math.sign(ex) * (52 + R); } else { b.dy = Math.abs(b.dy) * (Math.sign(ey) || 1); b.y = boss.y + (Math.sign(ey) || 1) * (56 + R); } } } }
    let near = R, k = null, kx = 0, ky = 0;
    for (const o of bricks) { if (o.hp <= 0) continue; const x = bx(o), y = by(o), qx = clamp(b.x, x, x + CW), qy = clamp(b.y, y, y + CH), e = Math.hypot(b.x - qx, b.y - qy); if (e < near) { near = e; k = o; kx = b.x - qx; ky = b.y - qy; } }
    if (k) {
      if (buff.pierce && k.ch !== '#') erase(k);
      else {
        // 가장 가까운 면 쪽으로 밀어내고 그쪽으로 튕긴다. 칸이 움직여 공 가운데까지 파고들어도 위나 아래로 밀려 나온다
        if (!kx && !ky) { const up = b.y < by(k) + CH / 2; b.dy = up ? -Math.abs(b.dy) : Math.abs(b.dy); b.y = up ? by(k) - R : by(k) + CH + R; }
        else if (Math.abs(kx) > Math.abs(ky)) { b.dx = Math.abs(b.dx) * Math.sign(kx); b.x += Math.sign(kx) * (R - near); } else { b.dy = Math.abs(b.dy) * Math.sign(ky); b.y += Math.sign(ky) * (R - near); }
        if (k.ch === '#') flat++; hit(k, 1);
      }
    }
    // 옆으로만 오가거나 클립 사이에 갇히지 않게
    if (flat > 14) { flat = 0; turn(b, Math.atan2(b.dy, b.dx) + rnd(-0.5, 0.5)); }
    if (Math.abs(b.dy) < 0.24) { b.dy = 0.24 * (b.dy < 0 ? -1 : 1); b.dx = Math.sign(b.dx) * Math.sqrt(1 - b.dy * b.dy); }
  }

  function update(dt) {
    t += dt; place(); shift(); eyeStep(dt);
    for (const b of bricks) if (b.sl > 0) { b.sl = Math.max(0, b.sl - dt / 0.25); if (!b.sl) dirty = true; }
    // 버스 뒤로 가루가 날린다
    if (rule === 'drive' && !won && (dust -= dt) <= 0) { dust = 0.2; const w = bricks.find(b => b.hp > 0 && b.r0 === 5); if (w) { const dir = Math.cos(t * 6.283 / 9) >= 0 ? 1 : -1; puff(dir > 0 ? X0 + 8 + minC * CW + dvx : X0 + 8 + (maxC + 1) * CW + dvx, TOP + 22 + 6 * CH, -dir * 45, rnd(-30, -5), '#e8dcc6', 0.45, 6); } }
    for (const x of texts) { x.t -= dt; x.y -= 30 * dt; } texts = texts.filter(x => x.t > 0);
    const goal = buff.long ? 136 : buff.short ? 58 : PW; pw += clamp(goal - pw, -260 * dt, 260 * dt); px = clamp(px, X0 + pw / 2, X1 - pw / 2);
    if (won) { won -= dt; if (won <= 0) { won = 0.01; end(title + ' 싹 지웠다!', result); } return; }
    for (const k in buff) if ((buff[k] -= dt) <= 0) delete buff[k];
    for (const b of bricks) if (b.fuse > 0 && b.hp > 0 && (b.fuse -= dt) <= 0) erase(b, 1);
    if (boss) {
      boss.t += dt; boss.hit = Math.max(0, boss.hit - dt); boss.safe -= dt; boss.x = W / 2 + Math.sin(boss.t * (no > 8 ? 0.95 : 0.7)) * 125; boss.y = TOP + (no > 8 ? 92 : 68);
      if (!serve && (boss.cd -= dt) <= 0) { boss.cd = no > 8 ? rnd(1.6, 2.6) : rnd(2.6, 3.8); chalk.push({ x: boss.x, y: boss.y + 60, vx: clamp((px - boss.x) * 0.5, -90, 90), t: 0 }); beep(500, 0.12, 'square', 0.04, 0.5); }
      if ((boss.grow -= dt) <= 0) { boss.grow = 11; const L = bricks.filter(b => b.hp <= 0 && b.ch !== '#' && !balls.some(o => Math.abs(o.x - bx(b) - CW / 2) < 40 && Math.abs(o.y - by(b) - CH / 2) < 34)); for (let i = 0; i < 4 && L.length; i++) { const b = L.splice(Math.floor(Math.random() * L.length), 1)[0]; b.hp = 1; b.fuse = 0; } dirty = true; }
    }
    if (serve) { balls[0].x = px; balls[0].y = PY - 6 - R; if (lastX !== null || wait) wait += dt; if (wait > 2.2) launch(); }
    else {
      run += dt; idle += dt; const sp = speed(), n = Math.max(1, Math.ceil(sp * dt / 4.5));
      for (const b of balls) for (let i = 0; i < n; i++) moveBall(b, sp * dt / n);
      balls = balls.filter(b => b.y < H + 20);
      if (Math.random() < dt * 9) for (const b of balls) puff(b.x, b.y, rnd(-20, 20), rnd(-20, 20), buff.pierce ? '#ff8a3c' : '#f3b6c6', 0.35, 4);
      if (idle > 18 && !boss) { const o = bricks.find(b => b.hp > 0 && b.ch !== '#'); if (o) { say('저절로 지워졌다!', bx(o), by(o)); erase(o, 1); idle = 12; } }
    }
    if (buff.laser && !serve && (cool -= dt) <= 0) { cool = 0.42; for (const d of [-1, 1]) shots.push({ x: px + d * (pw / 2 - 8), y: PY - 14 }); beep(800, 0.04, 'square', 0.02, 0.6); }
    for (const s of shots) {
      s.y -= 520 * dt; if (boss && Math.abs(s.x - boss.x) < 52 && Math.abs(s.y - boss.y) < 56) { s.dead = true; hitBoss(0.5); continue; }
      const o = bricks.find(b => b.hp > 0 && s.x > bx(b) && s.x < bx(b) + CW && s.y > by(b) && s.y < by(b) + CH); if (o) { s.dead = true; hit(o, 1); }
    }
    shots = shots.filter(s => !s.dead && s.y > TOP);
    for (const c of caps) { c.y += 125 * dt; if (c.y > PY - 20 && c.y < PY + 22 && Math.abs(c.x - px) < pw / 2 + (BAD[c.k] ? 8 : 24)) { c.dead = true; take(c.k); } }
    caps = caps.filter(c => !c.dead && c.y < H + 20);
    for (const c of chalk) {
      c.t += dt; c.y += 190 * dt; c.x = clamp(c.x + c.vx * dt, X0 + 10, X1 - 10);
      if (balls.some(b => !serve && Math.hypot(b.x - c.x, b.y - c.y) < 20)) { c.dead = true; score += 20; say('탁!', c.x, c.y); for (let i = 0; i < 6; i++) puff(c.x, c.y, rnd(-90, 90), rnd(-90, 40), '#fff', 0.4, 5, BK_INK); }
      else if (c.y > PY - 12 && c.y < PY + 14 && Math.abs(c.x - px) < pw / 2 + 8) { c.dead = true; shake(6); delete buff.long; buff.short = 4; say('분필에 맞았다!', px, PY - 50, BK_RED); beep(150, 0.2, 'sawtooth', 0.06, 0.5); }
    }
    chalk = chalk.filter(c => !c.dead && c.y < H + 20);
    if (bossHp ? !boss : !left()) win();
    else if (!balls.length) {
      lives--; lost++; combo = 0; buff = {}; caps = []; chalk = []; shots = []; shake(8); beep(150, 0.3, 'sawtooth', 0.07, 0.4);
      if (lives <= 0) lose(); else { net = Math.max(net, 1); idle = 0; ready(); say('지우개 ' + lives + '개 남음', W / 2, PY - 60, BK_RED); }
    }
    hud(score + '점', '♥'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, 3 - lives)) + '  ' + (bossHp ? title : '낙서 ' + left() + '칸') + (Object.keys(buff).length ? '\n' + Object.keys(buff).map(k => CAPS[k][0] + ' ' + Math.ceil(buff[k])).join('  ') : ''));
  }

  // 낙서는 칸이 바뀔 때만 다시 그려 둔다. 내려오는 중인 칸은 빼고(칸별로 따로 그린다), 어두운 쪽은 윤곽만 담은 것도 만든다
  function paintLayer() {
    const d = cv.width / W; dirty = false;
    const paint = (img, line) => {
      img.width = Math.ceil(390 * d); img.height = Math.ceil(300 * d); const g = img.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
      for (const b of bricks) { const done = won && !bossHp; if (!(b.hp > 0 || done) || (b.sl > 0 && b.hp > 0)) continue; const r = done ? b.r0 : b.r; bkCell(g, b.ch, b.hp > 0 ? b.hp : 2, 8 + b.c * CW, 2 + r * CH, CW, CH, b.seed, line); }
    };
    layer = layer || document.createElement('canvas'); paint(layer);
    if (rule === 'dark') { edge = edge || document.createElement('canvas'); paint(edge, '#eaf1ff'); }
  }
  // 낙서 그림을 규칙이 옮긴 만큼 옮겨 그린다. 문어는 줄마다 따로
  function blit(img, z) {
    cx.save(); cx.translate(W / 2, TOP + 120); cx.scale(z, z);
    if (rule === 'sway') { const k = img.width / 390; for (let r = 0; r < art.length; r++) { const sy = 2 + r * CH; cx.save(); cx.beginPath(); cx.rect(-195 - 60, -100 + sy + 1, 390 + 120, CH - 2); cx.clip(); cx.drawImage(img, 0, sy * k, img.width, CH * k, -195 + (r % 2 ? -swx : swx), -100 + sy, 390, CH); cx.restore(); } }
    else cx.drawImage(img, 0, 0, img.width, img.height, -195 + (rule === 'drive' ? dvx : 0), -100 + (rule === 'float' ? flo : 0), 390, 300);
    cx.restore();
  }
  // 성: 공과 자 둘레만 환하다. 처음 2초는 다 보여 준다
  function drawDark() {
    const a = won ? 0 : clamp((t - 2) / 1.2, 0, 1); if (a <= 0) return;
    const k = 0.25, w = Math.ceil((W + 40) * k), h = Math.ceil((H + 40) * k); dk = dk || document.createElement('canvas'); if (dk.width !== w || dk.height !== h) { dk.width = w; dk.height = h; }
    const g = dk.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(10,16,42,' + 0.93 * a + ')'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-out';
    const hole = (x, y, rx, ry) => { g.save(); g.translate((x + 20) * k, (y + 20) * k); g.scale(1, ry / rx); const q = rx * k, gr = g.createRadialGradient(0, 0, q * 0.5, 0, 0, q); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, q, 0, 7); g.fill(); g.restore(); };
    for (const b of balls) hole(b.x, b.y, buff.pierce ? 160 : 120, buff.pierce ? 160 : 120);
    hole(px, PY, pw / 2 + 46, 46); for (const s of shots) hole(s.x, s.y, 56, 56); for (const c of caps) hole(c.x, c.y, 64, 44);
    cx.drawImage(dk, -20, -20, W + 40, H + 40); $('hud').classList.toggle('dim', a > 0.5);
    cx.globalAlpha = 0.28 * a; blit(edge, 1); cx.globalAlpha = 1;
  }
  // 말풍선: 꼬리를 주면 위쪽 (tx, ·)를 가리킨다
  function bubble(x, y, w, h, lines, tx, s) {
    cx.save(); rr(x, y, w, h, 14 * s); cx.fillStyle = '#fff'; cx.fill(); cx.lineWidth = 2.6; cx.strokeStyle = BK_INK; cx.stroke();
    if (tx !== undefined) { cx.beginPath(); cx.moveTo(tx - 7, y + 1); cx.lineTo(tx, y - 11); cx.lineTo(tx + 7, y + 1); cx.fillStyle = '#fff'; cx.fill(); cx.beginPath(); cx.moveTo(tx - 7, y); cx.lineTo(tx, y - 11); cx.lineTo(tx + 7, y); cx.stroke(); cx.fillStyle = '#fff'; cx.fillRect(tx - 6, y - 1, 12, 4); }
    cx.fillStyle = BK_INK; cx.textAlign = 'center'; cx.font = `700 ${Math.round(22 * s)}px Gaegu,sans-serif`; lines.forEach((l, i) => cx.fillText(l, x + w / 2, y + h / 2 + (i - (lines.length - 1) / 2) * 24 * s + 7 * s)); cx.restore();
  }
  // 그린 아이와 말풍선 한 줄. 얼굴은 왼쪽, 보스 쪽은 얼굴 없이 위의 보스를 가리킨다
  function talk(y0, y1, text, look) {
    const s = clamp((y1 - y0) / 68, 0.65, 1.3); cx.font = `700 ${Math.round(22 * s)}px Gaegu,sans-serif`;
    const face = who[0] >= 0, paper = !face && !boss, fw = face ? 62 * s : paper ? 60 * s : 0, lines = bkWrap(cx, text, Math.min(230 * s, W - 56 - 100 * s)), bw = Math.max(...lines.map(l => cx.measureText(l).width)) + 30 * s, bh = lines.length * 24 * s + 18 * s;
    const x = (W - (fw + (face || paper ? 8 : 0) + bw)) / 2, yc = (y0 + y1) / 2;
    if (face) cx.drawImage(bkFaceImg(who[0], look), x - 4 * s, yc - 38 * s, 70 * s, 70 * s);
    if (paper) { cx.save(); cx.translate(x + 26 * s, yc + 6 * s); cx.scale(0.5 * s, 0.5 * s); bkFace(cx, title, false, false, 0); cx.restore(); }   // 보스를 이긴 뒤엔 시험지가 조그맣게 말한다
    bubble(x + fw + (face || paper ? 8 : 0), yc - bh / 2, bw, bh, lines, !face && boss ? clamp(boss.x, X0 + 40, X1 - 40) : undefined, s);
  }
  function draw() {
    place(); const q = Math.floor(t * 5) % 3;
    cx.fillStyle = '#d9a66c'; cx.fillRect(-20, -20, W + 40, H + 40);                       // 책상
    cx.strokeStyle = '#c99258'; cx.lineWidth = 2; cx.beginPath(); for (let i = 0; i < 9; i++) { const y = hash(i + 3) * H; cx.moveTo(0, y); cx.bezierCurveTo(W * 0.3, y + 14, W * 0.6, y - 14, W, y + 6); } cx.stroke();
    cx.fillStyle = '#f7f8f3'; cx.fillRect(X0, -20, 390, H - 26 + 20);                       // 공책
    cx.strokeStyle = '#cfe0e8'; cx.lineWidth = 1; cx.beginPath(); for (let x = X0 + 13; x < X1; x += 26) { cx.moveTo(x, 0); cx.lineTo(x, H - 26); } for (let y = 13; y < H - 26; y += 26) { cx.moveTo(X0, y); cx.lineTo(X1, y); } cx.stroke();
    inkLine(cx, [[X0 + 2, H - 27], [X0 + 2, TOP], [X1 - 2, TOP], [X1 - 2, H - 27]], 2, null, BK_INK, 2.4, true);
    if (net > 0) for (let n = 0; n < net; n++) { cx.strokeStyle = '#3f9d6b'; cx.lineWidth = 2.6; cx.beginPath(); for (let x = X0 + 4, i = 0; x < X1; x += 13, i++) { const y = H - 32 + n * 7 + (i % 2 ? 4 : -4); i ? cx.lineTo(x, y) : cx.moveTo(x, y); } cx.stroke(); }
    if (dirty || !layer) paintLayer();
    const z = won ? 1 + Math.max(0, Math.sin((1.9 - won) * 5)) * 0.05 * (won > 1 ? 1 : 0) : 1; blit(layer, z);
    for (const b of bricks) if (b.sl > 0 && b.hp > 0) bkCell(cx, b.ch, b.hp, bx(b), by(b), CW, CH, b.seed);
    // 로켓 아래의 불꽃
    if (rule === 'float') { const f = bricks.filter(b => b.hp > 0 && b.c === 5 && b.r >= 8).sort((p, o) => o.r - p.r)[0]; if (f) { const fx = bx(f) + CW / 2, fy = by(f) + CH, n = 13 + Math.sin(t * 38) * 4 + Math.sin(t * 23) * 2; inkLine(cx, [[fx - 9, fy - 2], [fx, fy + n + 8], [fx + 9, fy - 2]], 4, '#ff9a3c', BK_INK, 2); inkLine(cx, [[fx - 4, fy - 2], [fx, fy + n * 0.6 + 2], [fx + 4, fy - 2]], 5, '#ffe94a', null); } }
    if (boss) {
      const mad = boss.hp < boss.max * 0.35; cx.save(); cx.translate(boss.x, boss.y); cx.rotate(Math.sin(boss.t * 3) * 0.04); bkFace(cx, title, mad, boss.hit > 0, q); cx.restore();
      inkLine(cx, inkBox(boss.x - 52, boss.y + 62, 104, 9), 8, '#fff', BK_INK, 1.8); cx.fillStyle = mad ? BK_RED : '#3f9d6b'; cx.fillRect(boss.x - 50, boss.y + 64, 100 * Math.max(0, boss.hp / boss.max), 5);
    }
    drawPuffs();
    for (const s of shots) inkLine(cx, [[s.x - 3, s.y + 8], [s.x - 3, s.y - 3], [s.x, s.y - 10], [s.x + 3, s.y - 3], [s.x + 3, s.y + 8]], 4, '#ffcf6b', BK_INK, 1.8);
    for (const c of chalk) { cx.save(); cx.translate(c.x, c.y); cx.rotate(c.t * 9); inkLine(cx, inkBox(-14, -5, 28, 10), 3, '#fff', BK_RED, 2.6); cx.restore(); }
    for (const c of caps) {
      cx.save(); cx.translate(c.x, c.y); cx.rotate(Math.sin(c.y * 0.05) * 0.12); rr(-29, -14, 58, 28, 13); cx.fillStyle = BAD[c.k] ? '#4a4f66' : '#fff'; cx.fill(); cx.strokeStyle = BAD[c.k] ? BK_RED : '#3f9d6b'; cx.lineWidth = 3; cx.stroke();
      cx.fillStyle = BAD[c.k] ? '#fff' : c.k === 'heart' ? BK_RED : BK_INK; cx.font = '700 20px Gaegu,sans-serif'; cx.textAlign = 'center'; cx.fillText(CAPS[c.k][0], 0, 6); cx.restore();
    }
    // 자
    inkLine(cx, inkBox(px - pw / 2, PY - 7, pw, 17), 5, buff.short ? '#f0b7a4' : '#ffcf6b', BK_INK, 2.6, false, q); cx.strokeStyle = BK_INK; cx.lineWidth = 1.5; cx.beginPath(); for (let x = 8, i = 1; x < pw - 5; x += 8, i++) { cx.moveTo(px - pw / 2 + x, PY - 6); cx.lineTo(px - pw / 2 + x, PY + (i % 5 ? -1 : 4)); } cx.stroke();
    if (buff.laser) for (const d of [-1, 1]) inkLine(cx, [[px + d * (pw / 2 - 8) - 4, PY - 6], [px + d * (pw / 2 - 8), PY - 17], [px + d * (pw / 2 - 8) + 4, PY - 6]], 6, '#ffb800', BK_INK, 2);
    // 지우개 공
    for (const b of balls) { cx.beginPath(); cx.arc(b.x, b.y, R, 0, 7); cx.fillStyle = buff.pierce ? '#ff8a3c' : '#ff9eb8'; cx.fill(); cx.lineWidth = 2.6; cx.strokeStyle = BK_INK; cx.stroke(); cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(b.x - 2.4, b.y - 2.6, 2, 0, 7); cx.fill(); }
    if (rule === 'dark') drawDark();
    // 눈은 어둠 위에서도 보인다
    const ball = balls[0];
    for (const e of eyes) {
      if (e.gone) continue; const r = Math.min(CW, CH) * 0.4, hopping = e.hop > 0, p = 1 - e.hop / 0.25;
      bkEye(cx, e.x, e.y, r, ball ? ball.x - e.x : 0, ball ? ball.y - e.y : 1, { shut: e.shut > 0 && !hopping, fear: e.fear, sh: e.fear ? Math.sin(t * 55 + e.i * 2) * 0.9 : 0, sx: hopping ? 1 - Math.sin(p * Math.PI) * 0.12 + (p > 0.8 ? 0.1 : 0) : 0, sy: hopping ? 1 + Math.sin(p * Math.PI) * 0.2 - (p > 0.8 ? 0.12 : 0) : 0 });
    }
    cx.textAlign = 'center';
    // 공이 자에 얹혀 있는 동안: 첫 판엔 쪽 이름, 그 아래 그린 아이의 한마디
    const band = TOP + 22 + art.length * CH + (rule === 'float' ? 24 : 0) + 14;
    if (serve && !won) {
      cx.font = '700 25px Gaegu,sans-serif'; cx.fillStyle = BK_INK; outline(lastX === null && !wait ? '아무 데나 대고 밀기' : '손을 떼면 출발!', W / 2, PY - 66, '#fff');
      let y0 = band; const y1 = PY - 98;
      if (t < 2.5 && !lost && mine < 0 && y1 - y0 > 100) { cx.font = '700 34px Gaegu,sans-serif'; outline((no + 1) + '쪽  ' + title, W / 2, y0 + 28, '#fff'); y0 += 38; }
      if (y1 - y0 >= 44) talk(y0, y1, who[1], undefined);
    }
    if (won) {
      cx.font = '700 40px Gaegu,sans-serif'; cx.fillStyle = BK_RED; outline(bossHp ? title + ' 끝!' : mine >= 0 ? '다 지웠다!' : title + ' 완성!', W / 2, band + 30, '#fff');
      talk(band + 46, band + 126, who[2], no % 2 ? 1 : 7);
    }
    for (const x of texts) { cx.globalAlpha = Math.min(1, x.t * 2); cx.font = '700 24px Gaegu,sans-serif'; cx.fillStyle = x.c; outline(x.s, x.x, x.y, '#fff'); } cx.globalAlpha = 1;
  }

  // 퍼즐 그림용 정지 장면: 부른 순간의 W×H에 낙서 여러 쪽이 빽빽이 붙고 눈이 달려 있다
  function still() {
    const L = [[1, 8, 6, -0.08], [6, 118, 2, 0.06], [7, 196, 10, -0.05], [9, -4, 92, 0.07], [10, 104, 84, -0.04], [3, 196, 96, 0.05], [8, 6, 178, -0.06], [0, 112, 172, 0.05], [2, 200, 180, -0.07], [4, 20, 262, 0.05], [1, 110, 268, -0.05], [10, 196, 264, 0.06], [7, 4, 336, 0.03], [9, 120, 340, -0.04], [6, 204, 338, 0.05]];
    return {
      draw() {
        cx.fillStyle = '#d9a66c'; cx.fillRect(0, 0, W, H);
        for (const [i, x, y, a] of L) {
          const [, pic, , , at] = BK_ART[i], cw = 9.4, ch = 7.4, w = 11 * cw + 12, h = pic.length * ch + 12;
          cx.save(); cx.translate(x + w / 2, y + h / 2); cx.rotate(a); cx.fillStyle = '#f7f8f3'; cx.fillRect(-w / 2, -h / 2, w, h); cx.strokeStyle = '#cfe0e8'; cx.lineWidth = 0.6; cx.beginPath(); for (let k = 8; k < h; k += 9) { cx.moveTo(-w / 2, -h / 2 + k); cx.lineTo(w / 2, -h / 2 + k); } cx.stroke();
          bkThumb(cx, pic, -w / 2 + 6, -h / 2 + 6, cw, ch);
          at.forEach(([c, r], k) => bkEye(cx, -w / 2 + 6 + (c + 0.5) * cw, -h / 2 + 6 + (r + 0.5) * ch, 4.2, 2.5 * (k ? -1 : 1) + a * 20, 3, {}));
          cx.restore();
        }
      },
    };
  }

  return {
    update, draw, still, unit: '점', best: 'brick-' + no, score: () => score,
    down(x) { lastX = x; }, move(x) { if (lastX === null) return; px = clamp(px + (x - lastX) * 1.35, X0 + pw / 2, X1 - pw / 2); lastX = x; },
    up() { lastX = null; if (!over()) launch(); },
    key(k, on) { if (on && (k === ' ' || k === 'ArrowUp')) launch(); },
    keys(k, dt) { px += ((k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0)) * 430 * dt; },
    test: { bricks, left, take, launch, balls: () => balls, caps: () => caps, chalk: () => chalk, to: x => { px = x; }, clear: () => { if (boss) { boss.safe = 0; hitBoss(999); } for (const b of bricks) if (b.ch !== '#') erase(b, 2); }, st: () => ({ px, pw, PY, TOP, X0, X1, lives, lost, net, serve, won, idle, t, buff, boss, score }),
      eyes: () => eyes, geo: () => ({ CW, CH, bx, by, dvx, flo, swx, amp, lo, hi }), erase, hit, rule, setIdle: v => { idle = v; } },
  };
};

// 낙서장: 쪽을 고르는 화면. 지운 낙서만 색이 칠해져 보인다. 맨 아래에 내 낙서 석 장
function desk() {
  openPage('desk');
  const book = bkBook(), op = opened('brick', book.map(s => s > 0)), now = op.reduce((a, o, i) => o && !book[i] ? i : a, -1), mine = bkMine();
  $('deskstars').textContent = '별 ' + book.reduce((a, b) => a + b, 0) + '/' + book.length * 3;
  $('pages').innerHTML = BK_ART.map((a, i) => '<button data-page="' + i + '"' + (op[i] ? '' : ' disabled') + (i === now ? ' class="now"' : '') + '><canvas width="220" height="170"></canvas><b>' + (book[i] ? a[0] : a[2] && op[i] ? a[0] + '!' : i + 1 + '쪽') + '</b><i>' + [1, 2, 3].map(k => '<u' + (book[i] >= k ? ' class="on"' : '') + '></u>').join('') + '</i></button>').join('');
  [...$('pages').querySelectorAll('canvas')].forEach((c, i) => {
    const g = c.getContext('2d'), [name, art, hp] = BK_ART[i];
    if (!op[i]) { g.fillStyle = '#c4a988'; g.textAlign = 'center'; g.font = '700 90px Gaegu,sans-serif'; g.fillText('?', 110, 115); return; }
    if (!book[i]) g.filter = 'grayscale(1) opacity(.45)';
    if (hp) { g.translate(110, 96); g.scale(1.15, 1.15); return bkFace(g, name, false, false, 0); }
    bkThumb(g, art, 11, (170 - art.length * 14) / 2, 18, 14);
  });
  $('mine').innerHTML = mine.map((m, i) => '<div class="my"><button data-my="' + i + '" aria-label="내 낙서 ' + (i + 1) + (m ? '' : ', 비어 있음') + '"><canvas width="220" height="170"></canvas><b>' + (m ? '내 낙서 ' + (i + 1) : '그리기') + '</b><em>' + (m && record('brick-my' + i) ? '최고 ' + record('brick-my' + i) + '점' : '') + '</em></button>'
    + (m ? '<button class="pen" data-pen="' + i + '" aria-label="내 낙서 ' + (i + 1) + ' 고치기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19z" fill="#ffcf6b" stroke="#2b3a67" stroke-width="1.6" stroke-linejoin="round"/><path d="M14 6l4 4" stroke="#2b3a67" stroke-width="1.6"/></svg></button>' : '') + '</div>').join('');
  [...$('mine').querySelectorAll('canvas')].forEach((c, i) => {
    const g = c.getContext('2d');
    if (mine[i]) return bkThumb(g, mine[i], 11, (170 - 8 * 14) / 2, 18, 14);
    g.strokeStyle = '#c4a988'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(110, 55); g.lineTo(110, 115); g.moveTo(80, 85); g.lineTo(140, 85); g.stroke();
  });
  const el = $('pages').querySelector('.now'); if (el) el.scrollIntoView({ block: 'nearest' });
}
$('pages').onclick = e => { const b = e.target.closest('[data-page]'); if (b && !b.disabled) start('brick', +b.dataset.page); };
$('mine').onclick = e => {
  const pen = e.target.closest('[data-pen]'), b = e.target.closest('[data-my]'), i = pen ? +pen.dataset.pen : b ? +b.dataset.my : -1; if (i < 0) return;
  const m = bkMine()[i]; if (m && !pen && bkCount(m) >= BK_NEED) start('brick', 'my' + i); else sketch(i, !!m && !pen);
};
$('deskback').onclick = () => menu();

// 내 낙서 그리기: 11×8칸 모눈에 손가락을 끌어 칠한다. 칠하는 대로 저장하니 나가도 남는다
const BK_GW = 60;   // 그리는 판의 칸 크기(안쪽 픽셀)
let bkSlot = 0, bkGrid = [], bkTool = 'R', bkSure = 0;
function sketch(i, short) {
  openPage('sketch'); bkSlot = i; bkGrid = (bkMine()[i] || Array(8).fill('.'.repeat(11))).map(s => [...s]);
  const g = $('sketchface').getContext('2d'); g.clearRect(0, 0, 140, 140); castHead(g, CAST[7], 70, 74, 2, 0);
  $('sketchmsg').textContent = short ? '여덟 칸은 칠해 줘.' : ''; $('sketchclear').textContent = '다 지우기'; bkSure = 0; sketchPaint();
}
function sketchPaint() {
  const c = $('sketchgrid'), g = c.getContext('2d'); if (c.width !== 11 * BK_GW) { c.width = 11 * BK_GW; c.height = 8 * BK_GW; }
  g.fillStyle = '#f7f8f3'; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = '#cfe0e8'; g.lineWidth = 2; g.beginPath(); for (let k = 0; k <= 11; k++) { g.moveTo(k * BK_GW, 0); g.lineTo(k * BK_GW, c.height); } for (let k = 0; k <= 8; k++) { g.moveTo(0, k * BK_GW); g.lineTo(c.width, k * BK_GW); } g.stroke();
  bkGrid.forEach((row, r) => row.forEach((ch, k) => { if (ch !== '.') bkCell(g, ch, 2, k * BK_GW, r * BK_GW, BK_GW, BK_GW, k * 17 + r * 31); }));
  if (!bkGrid.some(r => r.some(v => v !== '.'))) { g.fillStyle = 'rgba(43,58,103,.32)'; g.textAlign = 'center'; g.font = '700 ' + BK_GW * 0.62 + 'px Gaegu,sans-serif'; g.fillText('손가락으로 문질러 칠해 봐', c.width / 2, c.height / 2 + BK_GW * 0.2); }
  const all = bkGrid.flat().join(''), gift = (all.match(/\?/g) || []).length, ball = (all.match(/\*/g) || []).length;
  $('inkgift').lastChild.textContent = ' ' + gift + '/1'; $('inkball').lastChild.textContent = ' ' + ball + '/2'; $('sketchn').textContent = (bkSlot + 1) + '/3  ' + all.replace(/\./g, '').length + '칸';
}
// 지금 그림을 저장한다. 고쳤으면 그 낙서의 최고 점수는 지운다
function sketchSave() {
  const now = bkGrid.map(r => r.join('')), all = bkMine(), was = all[bkSlot] ? all[bkSlot].join('|') : '';
  if (now.join('|') === was || (!was && !bkCount(now))) return;
  all[bkSlot] = bkCount(now) ? now : null; save.set('mydoodle', JSON.stringify(all)); save.set('brick-my' + bkSlot, '0');
}
(function () {
  $('inks').innerHTML = [...BK_INKS].map(k => '<button data-ink="' + k + '" aria-label="' + BK_NAMES[k] + '" aria-pressed="' + (k === 'R') + '" style="background:' + BK_C[k] + '"></button>').join('')
    + '<button data-ink="." aria-label="지우개" aria-pressed="false" class="tool">지우개</button><button data-ink="?" id="inkgift" aria-pressed="false" class="tool">선물<small> 0/1</small></button><button data-ink="*" id="inkball" aria-pressed="false" class="tool">물풍선<small> 0/2</small></button>';
  $('inks').onclick = e => { const b = e.target.closest('[data-ink]'); if (!b) return; bkTool = b.dataset.ink; for (const o of $('inks').children) o.setAttribute('aria-pressed', o === b); $('sketchmsg').textContent = ''; };
  const g = $('sketchgrid'); let finger = null, last = null;
  // 손가락이 지나간 칸을 건너뛰지 않도록, 앞 점과 이어서 잘게 나눠 짚는다
  const at = e => { const r = g.getBoundingClientRect(); return [clamp((e.clientX - r.left) / r.width * 11, 0, 10.999), clamp((e.clientY - r.top) / r.height * 8, 0, 7.999)]; };
  function put(c, r, first) {
    c = Math.floor(c); r = Math.floor(r); const old = bkGrid[r][c], k = bkTool;
    if (k === '?' || k === '*') {
      if (!first) return;
      const n = bkGrid.flat().filter(v => v === k).length;
      if (old === k) bkGrid[r][c] = '.'; else if (k === '*' && n >= 2) { $('sketchmsg').textContent = '물풍선은 둘까지예요.'; return; } else { if (k === '?') bkGrid.forEach(row => row.forEach((v, i) => { if (v === '?') row[i] = '.'; })); bkGrid[r][c] = k; }
    } else bkGrid[r][c] = k;
    sketchPaint();
  }
  function stroke(e, first) {
    const p = at(e), from = last || p, n = Math.max(1, Math.ceil(Math.hypot(p[0] - from[0], p[1] - from[1]) * 3));
    for (let i = first ? 0 : 1; i <= n; i++) put(from[0] + (p[0] - from[0]) * i / n, from[1] + (p[1] - from[1]) * i / n, first && i === 0);
    last = p;
  }
  g.addEventListener('pointerdown', e => { e.preventDefault(); if (finger !== null) return; finger = e.pointerId; last = null; try { g.setPointerCapture(finger); } catch (x) {} $('sketchmsg').textContent = ''; stroke(e, true); });
  g.addEventListener('pointermove', e => { if (e.pointerId !== finger) return; e.preventDefault(); stroke(e, false); });
  for (const n of ['pointerup', 'pointercancel']) g.addEventListener(n, e => { if (e.pointerId !== finger) return; finger = null; last = null; sketchSave(); });
  $('sketchback').onclick = () => { sketchSave(); desk(); };
  $('sketchclear').onclick = () => {
    if (!bkSure) { bkSure = 1; $('sketchclear').textContent = '정말 지울까?'; setTimeout(() => { bkSure = 0; $('sketchclear').textContent = '다 지우기'; }, 2500); return; }
    bkSure = 0; $('sketchclear').textContent = '다 지우기'; bkGrid = Array.from({ length: 8 }, () => Array(11).fill('.')); sketchSave(); sketchPaint();
  };
  $('sketchgo').onclick = () => {
    sketchSave(); const m = bkMine()[bkSlot];
    if (!m || bkCount(m) < BK_NEED) { $('sketchmsg').textContent = '여덟 칸은 칠해 줘.'; return; }
    start('brick', 'my' + bkSlot);
  };
})();
