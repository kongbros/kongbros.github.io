// 낙서 지우기: 벽돌깨기. 자를 밀어 지우개 공을 튕기고, 공책의 낙서를 칸칸이 지운다.
// 그림 한 칸이 벽돌 하나. 대문자는 한 번, 소문자는 두 번 맞아야 지워진다. # 클립(안 깨짐), * 물풍선(둘레까지), ? 선물(꼭 아이템)
const BK_C = { R: '#f27d7d', O: '#ffb066', Y: '#ffdf5e', G: '#8fd9a8', B: '#7fb2e5', S: '#bfe3f7', V: '#c9b6ea', P: '#ffb3d1', K: '#7886a8', W: '#ffffff', N: '#c99a6b' };
const BK_INK = '#2b3a67', BK_RED = '#d9363e';
const BK_ART = [
  ['하트', ['..RR...RR..', '.RRRR.RRRR.', '.RPRR?RRRR.', '.RRRRRRRRR.', '..RRRRRRR..', '...RRRRR...', '....RRR....']],
  ['고양이', ['.O.......O.', '.OO.....OO.', '.OOOOOOOOO.', '.OKOO?OOKO.', '.OOOOPOOOO.', '.OWWWKWWWO.', '..OWWWWWO..']],
  ['떡볶이', ['...S...S...', '..S...S....', '.OROROROOR.', '.RYORROYRO.', 'BBBBB?BBBBB', '.WWWWWWWWW.', '.WPWPWPWPW.', '..BBBBBBB..']],
  ['학교 버스', ['.YYYYYYYYY.', 'YSSYSSYSSYY', 'YSSYSSYSSYS', 'YyYyY?YyYyY', 'YYYYYYYYYYR', '.KKK...KKK.', '..K.....K..']],
  ['수박', ['....GGG....', '..GGRRRGG..', '.GRRKRKRRG.', '.GRKR*RKRG.', '.GRRKRKRRG.', '..gRR?RRg..', '...ggggg...']],
  ['단원평가', ['...........', '...........', '...........', '...........', '...........', '...........', 'SS.PP.PP.SS', '.YY.Y?Y.YY.'], 14],
  ['공룡', ['......GGGG.', '.....GGKGGG', '.....GGGGGG', '.O...GGGWW.', '.GO.OGGG...', '.GGOGGGGG..', '..GGG*GG...', '..gGGGGg...', '...G?.G....', '...gg.gg...']],
  ['문어', ['...VVVVV...', '..VVVVVVV..', '.VVWVVVWVV.', '.VVKV?VKVV.', '.VVVVPVVVV.', '..vvvvvvv..', '.V.V.V.V.V.', 'V..V.V.V..V', '#....#....#']],
  ['로켓', ['.....R.....', '....RRR....', '...WWWWW...', '...WSSSW...', '...WSBSW...', '...WW?WW...', '..RwWWWwR..', '.RRwW*WwRR.', '.R..OYO..R.', '....YOY....', '.....Y.....']],
  ['생일 케이크', ['..Y..Y..Y..', '..R..B..G..', '.PPPPPPPPP.', '.WPWWPWWPW.', 'NNNN*?*NNNN', 'NPnPNPNPnPN', 'NNNNNNNNNNN', '#SSSSSSSSS#']],
  ['성', ['R....Y....R', 'K.K.KRK.K.K', 'KKK.KKK.KKK', 'KSK?KSK?KSK', 'kKkKkKkKkKk', 'KK*KKKKK*KK', 'KKK*NNN*KKK', 'KKKKNYNKKKK', '#..#...#..#']],
  ['기말고사', ['...........', '...........', '...........', '...........', '...........', '...........', '#RR.ROR.RR#', '.oo.o?o.oo.', 'YY.Y*.*Y.YY'], 34],
];

// 손으로 그린 듯한 선. q가 바뀌면 조금 흔들린다
function bkLine(g, pts, seed, fill, stroke, w, open, q) {
  g.beginPath();
  pts.forEach((p, i) => { const x = p[0] + (hash(seed + i * 7 + (q || 0) * 3) - 0.5) * 2, y = p[1] + (hash(seed + i * 13 + (q || 0) * 5) - 0.5) * 2; i ? g.lineTo(x, y) : g.moveTo(x, y); });
  if (!open) g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.lineJoin = g.lineCap = 'round'; g.strokeStyle = stroke; g.lineWidth = w || 2; g.stroke(); }
}
const bkBox = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
function bkCell(g, ch, hp, x, y, w, h, seed) {
  const m = w / 34, two = ch >= 'a' && ch <= 'z';
  if (ch === '#') { bkLine(g, bkBox(x + 1.5 * m, y + 2 * m, w - 3 * m, h - 4 * m), seed, '#aab6c9', BK_INK, 2.2 * m); g.lineWidth = 2 * m; g.beginPath(); g.moveTo(x + 9 * m, y + h * 0.4); g.lineTo(x + w - 8 * m, y + h * 0.4); g.moveTo(x + 9 * m, y + h * 0.65); g.lineTo(x + w - 13 * m, y + h * 0.65); g.stroke(); return; }
  bkLine(g, bkBox(x + 1.5 * m, y + 1.5 * m, w - 3 * m, h - 3 * m), seed, ch === '*' ? '#6cc7e8' : ch === '?' ? '#ffe94a' : BK_C[ch.toUpperCase()], BK_INK, (two && hp > 1 ? 3.4 : 1.8) * m);
  // 색연필로 칠한 결
  g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2 * m; g.beginPath(); for (let i = 0; i < 3; i++) { const a = x + (8 + i * 8 + hash(seed + i) * 3) * m; g.moveTo(a, y + h - 5 * m); g.lineTo(a + 5 * m, y + 5 * m); } g.stroke();
  if (two && hp > 1) { g.strokeStyle = BK_INK; g.lineWidth = 1.6 * m; g.strokeRect(x + 6 * m, y + 6 * m, w - 12 * m, h - 12 * m); }
  if (two && hp === 1) { g.strokeStyle = BK_INK; g.lineWidth = 1.8 * m; g.beginPath(); g.moveTo(x + w * 0.35, y + 2 * m); g.lineTo(x + w * 0.5, y + h * 0.5); g.lineTo(x + w * 0.42, y + h - 2 * m); g.stroke(); }
  if (ch === '*' || ch === '?') { g.fillStyle = BK_INK; g.textAlign = 'center'; g.font = `700 ${h * 0.95}px Gaegu,sans-serif`; g.fillText(ch === '?' ? '?' : '펑', x + w / 2, y + h * 0.82); }
}
// 시험지 얼굴. (0,0)이 가운데, 폭 104, 높이 112
function bkFace(g, title, mad, flash, q) {
  const king = title === '기말고사';
  bkLine(g, bkBox(-52, -56, 104, 112), 3, flash ? '#fff8c9' : king ? '#ffd9d9' : '#ffffff', BK_INK, 3, false, q);
  if (king) bkLine(g, [[-36, -56], [-42, -84], [-19, -69], [0, -90], [19, -69], [42, -84], [36, -56]], 9, '#ffb800', BK_INK, 2.6, false, q);
  g.fillStyle = BK_INK; g.textAlign = 'center'; g.font = '700 24px Gaegu,sans-serif'; g.fillText(title, 0, -32);
  const m = mad ? 5 : 0;
  bkLine(g, [[-32, -18 - m], [-11, -10 + m / 2]], 4, null, BK_INK, 3.4, true, q); bkLine(g, [[32, -18 - m], [11, -10 + m / 2]], 6, null, BK_INK, 3.4, true, q);
  g.fillStyle = mad ? BK_RED : BK_INK; for (const e of [-20, 20]) { g.beginPath(); g.arc(e, -2, 4.4, 0, 7); g.fill(); }
  mad ? bkLine(g, bkBox(-13, 13, 26, 11), 7, '#fff', BK_RED, 3, false, q) : bkLine(g, [[-13, 20], [-5, 13], [5, 13], [13, 20]], 7, null, BK_RED, 3, true, q);
  for (const y of [34, 44]) bkLine(g, [[-38, y], [y > 40 ? 8 : 38, y]], y, null, '#8fa0c4', 1.6, true, q);
}
function bkBook() { let b = null; try { b = JSON.parse(save.get('brickbook')); } catch (e) {} return Array.from({ length: BK_ART.length }, (_, i) => Array.isArray(b) ? clamp(Math.floor(+b[i]) || 0, 0, 3) : 0); }

Games.brick = function (no) {
  no = BK_ART[no] ? no : 0;
  const [title, art, bossHp] = BK_ART[no], COLS = 11, CW = 34, R = 7.5;
  // 약: [이름표, 지속 초, 외침]. bad는 나쁜 것
  const CAPS = { long: ['길게', 14, '긴 자!'], multi: ['공 셋', 0, '공이 셋!'], laser: ['연필', 8, '연필 발사!'], net: ['그물', 0, '바닥에 그물!'], slow: ['천천히', 10, '천천히~'], pierce: ['뻥뻥', 7, '뻥뻥 뚫는 공!'], heart: ['♥', 0, '목숨 +1'], short: ['짧게', 8, '자가 부러졌다!'], fast: ['빨리', 7, '으악, 빨라졌다!'] };
  const BAD = { short: 1, fast: 1 };
  const ENDS = ['지우개가 굴러갔다', '지우개는 책상 밑에', '낙서가 이겼다'];
  let X0 = 0, X1 = 390, TOP = 84, PY = 500, CH = 22, lw = 0, lh = 0;
  let px = 0, lastX = null, pw = no < 2 ? 100 : 92, t = 0, score = 0, lives = 3, net = no < 2 ? 2 : 1, combo = 0, idle = 0, run = 0, dry = 0, lost = 0;
  let balls = [], caps = [], shots = [], chalk = [], texts = [], buff = {}, cool = 0, serve = true, wait = 0, won = 0, flat = 0, result = null;
  let layer = null, dirty = true;
  const bricks = [];
  art.forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') bricks.push({ c, r, ch, hp: ch >= 'a' && ch <= 'z' ? 2 : 1, fuse: 0 }); }));
  let boss = bossHp ? { hp: bossHp, max: bossHp, x: 0, y: 0, t: 0, hit: 0, cd: 3, grow: 11, safe: 0 } : null;

  // 화면 크기가 바뀌면 자리를 다시 잡는다
  function place() {
    if (W === lw && H === lh) return;
    const ox = X0, first = !lw, oy = PY; lw = W; lh = H; X0 = (W - 390) / 2; X1 = X0 + 390; PY = H - 122;
    // 점수판은 아이템 시간까지 세 줄 자리를 늘 비워 둔다
    TOP = ((parseFloat(getComputedStyle($('hud')).paddingTop) || 12) + 90) / scale; CH = clamp((PY - TOP) * 0.045, 18, 26); dirty = true;
    if (first) px = W / 2; else { const d = X0 - ox; px += d; for (const o of [...balls, ...caps, ...shots, ...chalk, ...texts]) { o.x += d; o.y = Math.max(TOP + 10, o.y * PY / oy); } }
  }
  place();
  const bx = b => X0 + 8 + b.c * CW, by = b => TOP + 22 + b.r * CH;
  const left = () => bricks.reduce((a, b) => a + (b.hp > 0 && b.ch !== '#' ? 1 : 0), 0);
  const speed = () => Math.min(445, 262 + no * 9 + run * 2) * (buff.slow ? 0.68 : 1) * (buff.fast ? 1.28 : 1);
  const say = (s, x, y, c) => texts.push({ s, x: clamp(x, X0 + 60, X1 - 60), y, t: 1, c: c || BK_INK });
  const turn = (b, a) => { b.dx = Math.cos(a); b.dy = Math.sin(a); };
  function ready() { balls = [{ x: px, y: PY - 14, dx: 0, dy: -1 }]; serve = true; wait = 0; run = 0; }
  function launch() { if (!serve || won) return; serve = false; turn(balls[0], -Math.PI / 2 + rnd(0.2, 0.45) * (Math.random() < 0.5 ? -1 : 1)); beep(520, 0.08, 'triangle', 0.06, 1.4); }
  ready();

  function drop(x, y, k) { caps.push({ x: clamp(x, X0 + 30, X1 - 30), y, k }); }
  function pick() {
    const pool = ['long', 'long', 'multi', 'multi', 'laser', 'laser', 'pierce', 'slow'];
    if (net < 2) pool.push('net', 'net'); if (lives < 3) pool.push('heart');
    if (no > 1) pool.push('short', 'fast');
    return pool[Math.floor(Math.random() * pool.length)];
  }
  function erase(b, quiet) {
    if (b.hp <= 0) return; b.hp = 0; dirty = true; idle = 0; const x = bx(b) + CW / 2, y = by(b) + CH / 2;
    combo++; score += (b.ch >= 'a' && b.ch <= 'z' ? 20 : 10) * Math.min(5, 1 + Math.floor(combo / 4)); if (combo % 8 === 0 && !quiet) say(combo + '번 연속!', x, y, BK_RED);
    for (let i = 0; i < 6; i++) puff(x + rnd(-12, 12), y + rnd(-6, 6), rnd(-90, 90), rnd(-130, 20), i % 2 ? BK_C[b.ch.toUpperCase()] || '#fff' : '#fff', 0.5, 6, BK_INK);
    beep(420 + Math.min(12, combo) * 45, 0.07, 'triangle', 0.06, 1.2);
    if (b.ch === '*') { shake(6); beep(110, 0.25, 'square', 0.06, 0.5); for (const o of bricks) if (o !== b && o.hp > 0 && o.ch !== '#' && Math.abs(o.c - b.c) < 2 && Math.abs(o.r - b.r) < 2) o.fuse = 0.09; for (let i = 0; i < 14; i++) puff(x, y, rnd(-220, 220), rnd(-220, 120), '#6cc7e8', 0.6, 7, BK_INK); }
    if (quiet) return;
    if (b.ch === '?') { drop(x, y, ['multi', 'long', 'pierce', 'laser'][Math.floor(Math.random() * 4)]); dry = 0; }
    else if (caps.length < 2 && (++dry >= 10 || (dry > 3 && Math.random() < 0.15))) { dry = 0; drop(x, y, pick()); }
  }
  function hit(b, power) {
    if (b.ch === '#') { beep(900, 0.04, 'square', 0.03, 0.8); return; }
    b.hp -= power; dirty = true; idle = Math.min(idle, 4);
    if (b.hp > 0) beep(300, 0.05, 'square', 0.04, 0.9); else { b.hp = 1; erase(b); }
  }
  function hitBoss(n) {
    if (!boss || boss.safe > 0 || won) return; boss.hp -= n; boss.hit = 0.12; boss.safe = 0.06; idle = 0; combo++; score += 30; shake(3); beep(200, 0.1, 'square', 0.05, 0.6);
    if (Math.ceil(boss.hp) % 7 === 0 && caps.length < 2) drop(boss.x, boss.y + 60, pick());
    if (boss.hp <= 0) { for (let i = 0; i < 40; i++) puff(boss.x + rnd(-40, 40), boss.y + rnd(-40, 40), rnd(-200, 200), rnd(-240, 80), i % 3 ? '#fff' : '#ffe94a', 0.9, 8, BK_INK); shake(12); score += 500; boss = null; for (const b of bricks) if (b.ch !== '#') erase(b, true); }
  }
  function take(k) {
    beep(BAD[k] ? 170 : 700, 0.18, 'triangle', 0.08, BAD[k] ? 0.5 : 1.8); say(CAPS[k][2], px, PY - 50, BAD[k] ? BK_RED : BK_INK); score += BAD[k] ? 0 : 20;
    if (k === 'long') delete buff.short; if (k === 'short') delete buff.long; if (k === 'slow') delete buff.fast; if (k === 'fast') delete buff.slow;
    if (CAPS[k][1]) buff[k] = CAPS[k][1];
    if (k === 'net') net = Math.min(2, net + 1); if (k === 'heart') lives = Math.min(4, lives + 1);
    if (k === 'multi') { if (serve) launch(); for (const b of [...balls]) for (const d of [-0.4, 0.4]) if (balls.length < 9) { const n = { x: b.x, y: b.y }; turn(n, Math.atan2(b.dy, b.dx) + d); balls.push(n); } }
  }
  function win() {
    won = 1.9; texts = []; caps = []; chalk = []; shots = []; buff = {}; const stars = lost ? lost > 1 ? 1 : 2 : 3, bonus = lives * 100; score += bonus;
    const book = bkBook(); book[no] = Math.max(book[no], stars); save.set('brickbook', JSON.stringify(book));   // 연출 중에 나가도 남도록 바로 저장
    result = { win: true, stars: [1, stars > 1, stars > 2], note: (lost ? '공을 안 놓치면 별 셋' : '한 번도 안 놓쳤다!') + '\n낙서장에 "' + title + '" 저장', next: no + 1 < BK_ART.length ? no + 1 : -1, go: '다음 낙서로', redo: '이 낙서 다시' };
    dirty = true; beep(660, 0.4, 'triangle', 0.09, 2);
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
        if (!kx && !ky) { b.dy = -b.dy; b.y += b.dy * R; } else if (Math.abs(kx) > Math.abs(ky)) { b.dx = Math.abs(b.dx) * Math.sign(kx); b.x += Math.sign(kx) * (R - near); } else { b.dy = Math.abs(b.dy) * Math.sign(ky); b.y += Math.sign(ky) * (R - near); }
        if (k.ch === '#') flat++; hit(k, 1);
      }
    }
    // 옆으로만 오가거나 클립 사이에 갇히지 않게
    if (flat > 14) { flat = 0; turn(b, Math.atan2(b.dy, b.dx) + rnd(-0.5, 0.5)); }
    if (Math.abs(b.dy) < 0.24) { b.dy = 0.24 * (b.dy < 0 ? -1 : 1); b.dx = Math.sign(b.dx) * Math.sqrt(1 - b.dy * b.dy); }
  }

  function update(dt) {
    t += dt; place();
    for (const x of texts) { x.t -= dt; x.y -= 30 * dt; } texts = texts.filter(x => x.t > 0);
    const goal = buff.long ? 136 : buff.short ? 58 : no < 2 ? 100 : 92; pw += clamp(goal - pw, -260 * dt, 260 * dt); px = clamp(px, X0 + pw / 2, X1 - pw / 2);
    if (won) { won -= dt; if (won <= 0) { won = 0.01; end(title + ' 싹 지웠다!', result); } return; }
    for (const k in buff) if ((buff[k] -= dt) <= 0) delete buff[k];
    for (const b of bricks) if (b.fuse > 0 && b.hp > 0 && (b.fuse -= dt) <= 0) erase(b, true);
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
      if (idle > 18 && !boss) { const o = bricks.find(b => b.hp > 0 && b.ch !== '#'); if (o) { say('저절로 지워졌다!', bx(o), by(o)); erase(o, true); idle = 12; } }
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
      if (lives <= 0) end(ENDS[Math.floor(Math.random() * ENDS.length)], { note: boss ? title + ' 체력 ' + Math.ceil(boss.hp) + ' 남았다' : '낙서 ' + left() + '칸 남았다' }); else { net = Math.max(net, 1); idle = 0; ready(); say('지우개 ' + lives + '개 남음', W / 2, PY - 60, BK_RED); }
    }
    hud(score + '점', '♥'.repeat(lives) + '♡'.repeat(Math.max(0, 3 - lives)) + '  ' + (bossHp ? title : '낙서 ' + left() + '칸') + (Object.keys(buff).length ? '\n' + Object.keys(buff).map(k => CAPS[k][0] + ' ' + Math.ceil(buff[k])).join('  ') : ''));
  }

  // 낙서는 칸이 바뀔 때만 다시 그려 둔다
  function paintLayer() {
    const d = cv.width / W; layer = layer || document.createElement('canvas'); layer.width = Math.ceil(390 * d); layer.height = Math.ceil(300 * d); const g = layer.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); dirty = false;
    for (const b of bricks) if (b.hp > 0 || (won && !bossHp)) bkCell(g, b.ch, b.hp > 0 ? b.hp : 2, 8 + b.c * CW, 2 + b.r * CH, CW, CH, b.c * 17 + b.r * 31);
  }
  function draw() {
    place(); const q = Math.floor(t * 5) % 3;
    cx.fillStyle = '#d9a66c'; cx.fillRect(-20, -20, W + 40, H + 40);                       // 책상
    cx.strokeStyle = '#c99258'; cx.lineWidth = 2; cx.beginPath(); for (let i = 0; i < 9; i++) { const y = hash(i + 3) * H; cx.moveTo(0, y); cx.bezierCurveTo(W * 0.3, y + 14, W * 0.6, y - 14, W, y + 6); } cx.stroke();
    cx.fillStyle = '#f7f8f3'; cx.fillRect(X0, -20, 390, H - 26 + 20);                       // 공책
    cx.strokeStyle = '#cfe0e8'; cx.lineWidth = 1; cx.beginPath(); for (let x = X0 + 13; x < X1; x += 26) { cx.moveTo(x, 0); cx.lineTo(x, H - 26); } for (let y = 13; y < H - 26; y += 26) { cx.moveTo(X0, y); cx.lineTo(X1, y); } cx.stroke();
    bkLine(cx, [[X0 + 2, H - 27], [X0 + 2, TOP], [X1 - 2, TOP], [X1 - 2, H - 27]], 2, null, BK_INK, 2.4, true);
    if (net > 0) for (let n = 0; n < net; n++) { cx.strokeStyle = '#3f9d6b'; cx.lineWidth = 2.6; cx.beginPath(); for (let x = X0 + 4, i = 0; x < X1; x += 13, i++) { const y = H - 32 + n * 7 + (i % 2 ? 4 : -4); i ? cx.lineTo(x, y) : cx.moveTo(x, y); } cx.stroke(); }
    if (dirty || !layer) paintLayer();
    const z = won ? 1 + Math.max(0, Math.sin((1.9 - won) * 5)) * 0.05 * (won > 1 ? 1 : 0) : 1; cx.save(); cx.translate(W / 2, TOP + 120); cx.scale(z, z); cx.drawImage(layer, -195, -100, layer.width * W / cv.width, layer.height * W / cv.width); cx.restore();
    if (boss) {
      const mad = boss.hp < boss.max * 0.35; cx.save(); cx.translate(boss.x, boss.y); cx.rotate(Math.sin(boss.t * 3) * 0.04); bkFace(cx, title, mad, boss.hit > 0, q); cx.restore();
      bkLine(cx, bkBox(boss.x - 52, boss.y + 62, 104, 9), 8, '#fff', BK_INK, 1.8); cx.fillStyle = mad ? BK_RED : '#3f9d6b'; cx.fillRect(boss.x - 50, boss.y + 64, 100 * Math.max(0, boss.hp / boss.max), 5);
    }
    drawPuffs();
    for (const s of shots) bkLine(cx, [[s.x - 3, s.y + 8], [s.x - 3, s.y - 3], [s.x, s.y - 10], [s.x + 3, s.y - 3], [s.x + 3, s.y + 8]], 4, '#ffcf6b', BK_INK, 1.8);
    for (const c of chalk) { cx.save(); cx.translate(c.x, c.y); cx.rotate(c.t * 9); bkLine(cx, bkBox(-14, -5, 28, 10), 3, '#fff', BK_RED, 2.6); cx.restore(); }
    for (const c of caps) {
      cx.save(); cx.translate(c.x, c.y); cx.rotate(Math.sin(c.y * 0.05) * 0.12); rr(-29, -14, 58, 28, 13); cx.fillStyle = BAD[c.k] ? '#4a4f66' : '#fff'; cx.fill(); cx.strokeStyle = BAD[c.k] ? BK_RED : '#3f9d6b'; cx.lineWidth = 3; cx.stroke();
      cx.fillStyle = BAD[c.k] ? '#fff' : c.k === 'heart' ? BK_RED : BK_INK; cx.font = '700 20px Gaegu,sans-serif'; cx.textAlign = 'center'; cx.fillText(CAPS[c.k][0], 0, 6); cx.restore();
    }
    // 자
    bkLine(cx, bkBox(px - pw / 2, PY - 7, pw, 17), 5, buff.short ? '#f0b7a4' : '#ffcf6b', BK_INK, 2.6, false, q); cx.strokeStyle = BK_INK; cx.lineWidth = 1.5; cx.beginPath(); for (let x = 8, i = 1; x < pw - 5; x += 8, i++) { cx.moveTo(px - pw / 2 + x, PY - 6); cx.lineTo(px - pw / 2 + x, PY + (i % 5 ? -1 : 4)); } cx.stroke();
    if (buff.laser) for (const d of [-1, 1]) bkLine(cx, [[px + d * (pw / 2 - 8) - 4, PY - 6], [px + d * (pw / 2 - 8), PY - 17], [px + d * (pw / 2 - 8) + 4, PY - 6]], 6, '#ffb800', BK_INK, 2);
    // 지우개 공
    for (const b of balls) { cx.beginPath(); cx.arc(b.x, b.y, R, 0, 7); cx.fillStyle = buff.pierce ? '#ff8a3c' : '#ff9eb8'; cx.fill(); cx.lineWidth = 2.6; cx.strokeStyle = BK_INK; cx.stroke(); cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(b.x - 2.4, b.y - 2.6, 2, 0, 7); cx.fill(); }
    cx.textAlign = 'center';
    if (serve && !won) { cx.font = '700 25px Gaegu,sans-serif'; cx.fillStyle = BK_INK; outline(lastX === null && !wait ? '아무 데나 대고 밀기' : '손을 떼면 출발!', W / 2, PY - 66, '#fff'); if (t < 2.5 && !lost) { cx.font = '700 34px Gaegu,sans-serif'; outline((no + 1) + '쪽  ' + title, W / 2, PY - 100, '#fff'); } }
    if (won) { cx.font = '700 40px Gaegu,sans-serif'; cx.fillStyle = BK_RED; outline(bossHp ? title + ' 끝!' : title + ' 완성!', W / 2, PY - 80, '#fff'); }
    for (const x of texts) { cx.globalAlpha = Math.min(1, x.t * 2); cx.font = '700 24px Gaegu,sans-serif'; cx.fillStyle = x.c; outline(x.s, x.x, x.y, '#fff'); } cx.globalAlpha = 1;
  }

  return {
    update, draw, unit: '점', best: 'brick-' + no, score: () => score,
    down(x) { lastX = x; }, move(x) { if (lastX === null) return; px = clamp(px + (x - lastX) * 1.35, X0 + pw / 2, X1 - pw / 2); lastX = x; },
    up() { lastX = null; if (!over()) launch(); },
    key(k, on) { if (on && (k === ' ' || k === 'ArrowUp')) launch(); },
    keys(k, dt) { px += ((k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0)) * 430 * dt; },
    test: { bricks, left, take, launch, balls: () => balls, caps: () => caps, chalk: () => chalk, to: x => { px = x; }, clear: () => { if (boss) { boss.safe = 0; hitBoss(999); } for (const b of bricks) if (b.ch !== '#') erase(b, true); }, st: () => ({ px, pw, PY, TOP, X0, X1, lives, lost, net, serve, won, idle, t, buff, boss, score }) },
  };
};

// 낙서장: 쪽을 고르는 화면. 지운 낙서만 색이 칠해져 보인다
function desk() {
  guard(); state = 'menu'; cancelAnimationFrame(raf); for (const e of ['cv', 'hud', 'panel', 'map', 'album', 'menu']) if ($(e)) $(e).hidden = true; $('desk').hidden = false;
  const book = bkBook(), open = book.findIndex(s => !s), upto = open < 0 ? book.length : open;
  $('deskstars').textContent = '별 ' + book.reduce((a, b) => a + b, 0) + '/' + book.length * 3;
  $('pages').innerHTML = BK_ART.map((a, i) => '<button data-page="' + i + '"' + (i <= upto ? '' : ' disabled') + (i === upto ? ' class="now"' : '') + '><canvas width="220" height="170"></canvas><b>' + (book[i] ? a[0] : a[2] && i <= upto ? a[0] + '!' : i + 1 + '쪽') + '</b><i>' + [1, 2, 3].map(k => '<u' + (book[i] >= k ? ' class="on"' : '') + '></u>').join('') + '</i></button>').join('');
  [...$('pages').querySelectorAll('canvas')].forEach((c, i) => {
    const g = c.getContext('2d'), [name, art, hp] = BK_ART[i];
    if (i > upto) { g.fillStyle = '#c4a988'; g.textAlign = 'center'; g.font = '700 90px Gaegu,sans-serif'; g.fillText('?', 110, 115); return; }
    if (!book[i]) g.filter = 'grayscale(1) opacity(.45)';
    if (hp) { g.translate(110, 96); g.scale(1.15, 1.15); return bkFace(g, name, false, false, 0); }
    const w = 18, h = 14, y0 = (170 - art.length * h) / 2; art.forEach((row, r) => [...row].forEach((ch, k) => { if (ch !== '.') bkCell(g, ch, 2, 11 + k * w, y0 + r * h, w, h, k * 17 + r * 31); }));
  });
  const now = $('pages').querySelector('.now'); if (now) now.scrollIntoView({ block: 'nearest' });
}
$('pages').onclick = e => { const b = e.target.closest('[data-page]'); if (b && !b.disabled) start('brick', +b.dataset.page); };
$('deskback').onclick = () => menu();
