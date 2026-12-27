// 직소 퍼즐: 커팅매트 위의 종이 조각. 돌려 맞추기(톡), 조각 맞추기(끌어다 놓기), 빈칸 밀기(톡) 세 가지.
// 그림마다 세 방식을 하나씩 완성하면 별이 하나씩 붙고, 다 맞추면 액자에 든다. 하다 만 판은 pz-now에 남는다.
const PZ_SIZES = [[3, 4], [4, 5], [5, 6]];
const PZ_MODES = { turn: '돌려 맞추기', jig: '조각 맞추기', slide: '빈칸 밀기' }, PZ_TAGS = { turn: '돌려', jig: '조각', slide: '빈칸' };
// 다 맞추면 액자 밑에 적히는 한 줄. 내 사진은 열쇠가 my로 시작한다
const PZ_LINES = { test: '오늘의 천적', final: '왕관은 벗고 오라고 했다', pals: '다 같이 찍은 건 처음', gift: '물음표는 아무도 모른다', way: '5분 남았다', night: '학원 끝나고 집에 가는 길',
  class: '눈 감은 사람 한 명', desk: '지우기 전에 찍어 둔 사진', roll: '책상이 좁아졌다', dance: '돌아보기 1초 전', my: '참 잘 나왔다' };
// 기본 그림은 게임 속 장면을 그 자리에서 그린다(그림 파일이 없다). [열쇠, 이름, 폭, 높이, 장면, 잘라 낼 위쪽, 있어야 쓰는 장면]
// 마지막 칸이 있는 그림은 다른 게임이 그려 주는 장면이다. 그 게임이 탈 나서 still()이 없으면 사진첩에서 그 그림만 빠진다
const PZ_ALL = [
  ['test', '단원평가', 300, 400, () => Games.fly('normal').still(2, 150, 352, [['boss', 150, 165], ['sharp', 38, 150], ['book', 262, 120], ['clock', 48, 262], ['compass', 258, 235], ['sheet', 90, 322], ['pen', 280, 330], ['sheet', 212, 318], ['clock', 262, 36], ['crumb', 30, 60], ['crumb', 206, 268], ['crumb', 26, 365]])],
  ['final', '기말고사', 300, 400, () => Games.fly('normal').still(8, 150, 350, [['boss', 150, 190], ['calc', 44, 130], ['globe', 258, 140], ['dict', 46, 258], ['locker', 256, 262], ['card', 40, 40], ['speaker', 262, 45], ['card', 84, 345], ['ball', 222, 350], ['crumb', 26, 330], ['crumb', 280, 350]])],
  ['pals', '숙제 친구들', 390, 520, () => Games.fly('normal').still(5, -99, -99, ['sheet', 'clock', 'book', 'sharp', 'compass', 'flask', 'tin', 'card', 'speaker', 'paint', 'dict', 'ball', 'globe', 'locker', 'calc', 'crumb', 'book', 'clock', 'flask', 'mini'].map((k, i) => [k, 52 + i % 4 * 96, 54 + (i >> 2) * 103]))],
  ['gift', '아이템 상자', 300, 400, () => Games.fly('normal').still(1, 150, 214, [], ['marker', 'rapid', 'homing', 'ruler', 'wing', 'eraser', 'heart', 'shield', 'random', 'legend', 'gum', 'sleep', 'minus', 'heart', 'marker', 'homing', 'random', 'eraser'].map((k, i) => [k, i < 8 ? 42 + i % 4 * 72 : i < 10 ? [48, 252][i - 8] : 42 + (i - 10) % 4 * 72, i < 8 ? 42 + (i >> 2) * 70 : i < 10 ? 205 : 290 + ((i - 10) >> 2) * 70]))],
  ['way', '등굣길', 300, 800, () => Games.run(-1).still(180, 0, [['roof', 150, 88, 170], ['coin', 160, 100], ['coin', 192, 100], ['gem', 226, 104], ['cone', 168, 0], ['clock', 206, 6], ['scooter', 238, 0], ['bird', 120, 190], ['giant', 20, 150], ['magnet', 236, 210], ['coin', 112, 12], ['coin', 138, 12], ['twice', 66, 250]]), 194],
  ['night', '밤길 점프', 300, 800, () => Games.run(9).still(420, 74, [['pit', 130, 0, 80], ['coin', 124, 116], ['gem', 156, 136], ['coin', 196, 110], ['board', 240, 0], ['bird', 218, 196], ['magnet', 256, 126], ['dash', 24, 196], ['coin', 268, 70], ['clock', 130, 236], ['coin', 24, 30], ['coin', 50, 12]]), 194],
  ['class', '우리 반', 300, 400, () => ({ draw: pzClass })],
  ['desk', '낙서장', 300, 400, () => Games.brick(0).still(), 0, () => Games.brick(0)],
  ['roll', '지우개똥 대왕', 300, 400, () => Games.roll(0).still(), 0, () => Games.roll(0)],
  ['dance', '쌤 몰래 댄스', 300, 400, () => Games.dance(11).still(), 0, () => Games.dance(11)],
];
// 지금 쓸 수 있는 그림. 장면이 아직 없는 것은 빠진다. 이 배열은 자리를 바꾸지 않고 내용만 갈아 끼운다(core.js가 길이를 센다)
const PZ_PICS = [], pzHave = {}, pzBad = {};   // pzBad: 그리다 탈 난 장면
function pzSync() {
  const ok = P => { if (pzBad[P[0]]) return false; if (!P[6] || pzHave[P[0]]) return true; try { return (pzHave[P[0]] = typeof P[6]().still === 'function'); } catch (e) { return false; } };
  const now = PZ_ALL.filter(ok); if (now.length !== PZ_PICS.length || now.some((P, i) => P !== PZ_PICS[i])) { PZ_PICS.length = 0; PZ_PICS.push(...now); }
  return PZ_PICS;
}
pzSync();

// 우리 반 단체 사진: 칠판 앞 네 줄, 한 줄에 네 명. 얼굴 열여섯이 머리·옷 무늬·옷 색으로 서로 달라 조각마다 누구 조각인지 보인다. 눈을 감은 건 오졸려뿐
function pzClass() {
  const g = cx, FL = '#e9d6a6';
  g.fillStyle = '#f3e6c4'; g.fillRect(0, 0, 300, 400); g.fillStyle = FL; g.fillRect(0, 372, 300, 28);
  // 칠판과 분필
  inkLine(g, inkBox(8, 6, 284, 82), 1, '#2f6b55', '#9a6a33', 6); inkLine(g, inkBox(14, 12, 272, 70), 2, '#3a7c64', null);
  g.fillStyle = 'rgba(255,255,255,.92)'; g.textAlign = 'center'; g.font = "700 25px Gaegu,'Do Hyeon',sans-serif"; g.fillText('모눈초등학교 우리 반', 150, 40);
  inkLine(g, [[40, 62], [96, 62]], 3, null, 'rgba(255,255,255,.8)', 2.4, true); inkLine(g, [[204, 62], [262, 62]], 4, null, 'rgba(255,255,255,.8)', 2.4, true);
  inkDots(g, [[120, 62], [150, 64], [180, 62]], 3.2, '#ffd23e'); inkLine(g, inkRound(150, 64, 5, 8), 6, null, '#ff9eb8', 2);
  g.fillStyle = '#9a6a33'; g.fillRect(190, 88, 90, 5); g.fillStyle = '#fff'; g.fillRect(200, 85, 14, 4); g.fillStyle = '#ffd23e'; g.fillRect(222, 85, 12, 4);
  // 깃발 줄
  for (let i = 0; i < 12; i++) { const x = 6 + i * 25, y = 92 + Math.sin(i / 11 * 3.14) * 6; inkLine(g, [[x, y], [x + 17, y], [x + 8.5, y + 12]], 20 + i, ['#ff9eb8', '#ffd23e', '#8fd9a8', '#8fc7e8'][i % 4], CAST_INK, 1.3); }
  // 아이들: 가로로 같은 머리 색이 이어지지 않게 격자를 엇갈려 앉힌다
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
    const a = (k + r) % 4, b = (k + 2 * r) % 4, c = CAST[a + 4 * b], s = 1.08 + r * 0.06, x = 38 + k * 75 + (hash(c.id * 3) - 0.5) * 6, y = 130 + r * 68 + (hash(c.id * 5 + 1) - 0.5) * 4, look = c.id === 2 ? 2 : c.face === 2 ? 1 : c.face;
    castBack(g, c, x, y);   // 긴 머리·뽀글머리는 몸 뒤에서 어깨 위로 흘러야 해서 몸보다 먼저
    pzBody(g, c, x, y, s, r === 3); g.save(); g.translate(x, y); g.scale(s, s); castFace(g, c, 0, 0, look); g.restore();
  }
}
// 어깨까지의 몸. 옷 색 위에 무늬(줄, 물방울, 별)를 얹고 이름표를 단다
function pzBody(g, c, x, y, s, tag) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round';
  g.beginPath(); g.moveTo(-8, 15); g.quadraticCurveTo(-30, 19, -33, 46); g.lineTo(-33, 70); g.lineTo(33, 70); g.lineTo(33, 46); g.quadraticCurveTo(30, 19, 8, 15); g.quadraticCurveTo(0, 24, -8, 15); g.closePath();
  g.fillStyle = c.col; g.fill(); g.save(); g.clip(); const dk = castTint(c, 0.35), lt = 'rgba(255,255,255,.85)';
  if (c.cl === 0) { g.fillStyle = dk; for (let i = 0; i < 6; i++) g.fillRect(-36, 26 + i * 9, 72, 3.6); }
  else if (c.cl === 1) { g.fillStyle = lt; for (let i = 0; i < 18; i++) { g.beginPath(); g.arc(-27 + (i % 6) * 11 + (i >> 2 & 1) * 5, 28 + Math.floor(i / 6) * 13, 2.6, 0, 7); g.fill(); } }
  else { g.fillStyle = dk; for (let i = 0; i < 10; i++) { const px = -26 + (i % 5) * 13 + (i >> 2 & 1) * 5, py = 29 + Math.floor(i / 5) * 17; g.beginPath(); for (let q = 0; q < 10; q++) { const rr = q % 2 ? 2 : 5.2, an = q / 10 * 6.283 - 1.57; g.lineTo(px + Math.cos(an) * rr, py + Math.sin(an) * rr); } g.fill(); } }
  g.restore(); g.strokeStyle = CAST_INK; g.lineWidth = 2; g.stroke();
  if (tag) { g.fillStyle = '#fff'; g.strokeStyle = CAST_INK; g.lineWidth = 1.2; g.fillRect(-14, 40, 28, 12); g.strokeRect(-14, 40, 28, 12); g.fillStyle = CAST_INK; g.font = "9.5px 'Do Hyeon',sans-serif"; g.textAlign = 'center'; g.fillText(c.name, 0, 49.4); }
  g.restore();
}

const pzCache = {};
function pzDraw(key) {
  if (pzCache[key]) return pzCache[key];
  const P = pzSync().find(p => p[0] === key); if (!P) return null;
  const old = [W, H], hold = puffs, k = 600 / P[2], out = document.createElement('canvas'); out.width = 600; out.height = 800;
  try {
    W = P[2]; H = P[3]; puffs = []; cv.width = 600; cv.height = Math.round(P[3] * k); cx.setTransform(k, 0, 0, k, 0, 0);
    P[4]().draw(); out.getContext('2d').drawImage(cv, 0, -(P[5] || 0) * k);
  } catch (e) { pzBad[key] = 1; return null; } finally { [W, H] = old; puffs = hold; }   // 장면 하나가 탈 나도 사진첩은 열리고, 그 그림만 빠진다
  return (pzCache[key] = out);
}

// 섞은 빈칸 밀기가 풀리는 판인지(홀짝). 저장에서 되살릴 때 망가진 값을 거른다
function pzSolvable(at, C) {
  const N = at.length, L = at.filter(v => v !== N - 1); let inv = 0; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (L[i] > L[j]) inv++;
  const row = Math.floor((N - 1 - at.indexOf(N - 1)) / C); return C % 2 ? inv % 2 === 0 : (inv + row) % 2 === 0;
}

Games.puzzle = function (o) {
  const [C, R] = PZ_SIZES[o.size] || PZ_SIZES[0], N = C * R, mode = PZ_MODES[o.mode] ? o.mode : 'turn', TRAY = mode === 'jig', RES = TRAY ? 176 : 96;
  const S = Math.floor(Math.min((W - 32) / C, (H - 92 - RES) / R)), free = Math.max(0, H - 92 - S * R - RES);
  // 쟁반이 없는 방식은 판을 남는 자리의 한가운데로 내린다
  const BX = (W - S * C) / 2, BY = 92 + free * (TRAY ? 0.4 : 0.5), TY = BY + S * R + 14, TS = Math.min(1, (Math.min(W, 440) - 30) / 4 / (S * 1.36), 134 / (S * 1.4)), PAD = TRAY ? S * 0.26 : 3, INK = '#14264f';
  const DENS = scale * Math.min(devicePixelRatio || 1, 2), src = o.img, zoom = Math.max(C / src.width, R / src.height), ox = (src.width * zoom - C) / 2, oy = (src.height * zoom - R) / 2;
  const rs = o.resume; o.resume = null;   // 되살리는 건 한 번만. 한 번 더 하기가 옛 저장을 다시 불러오지 않게
  const TW = 56, TH = TW * R / C;   // 본보기
  let peeked = false, nudge = null, idle = 0, rows0 = 0;
  let t = 0, clock = rs ? Math.max(0, +rs.c || 0) : 0, moves = rs ? Math.max(0, +rs.v || 0) : 0, won = 0, peek = false, hold = null, queue = [], ready = false, shakeId = -1, shakeT = 0, pops = [], good = 0, ended = false, newBest = false, saveT = 0;
  const pieces = [], at = [], per = [], lockT = Array(R).fill(-1);   // at[자리] = 조각 번호(밀기), per = 돌려서 같아 보이는 정도(1 어떻게 돌려도 같다, 2 반 바퀴, 4), lockT = 줄이 붙은 뒤 시간(-1 아직)

  // 조각 모양: 이웃한 두 조각이 같은 혹을 나눠 가진다(조각 맞추기만)
  const knob = (a, b) => hash(a * 7 + b * 13 + N) > 0.5 ? 1 : -1;
  function outline2(g, i, s) {
    const c = i % C, r = Math.floor(i / C);
    const side = (ax, ay, bx, by, k) => {
      const dx = bx - ax, dy = by - ay, P = (u, v) => [ax + dx * u + dy * v * k, ay + dy * u - dx * v * k];
      if (k) { g.lineTo(...P(0.37, 0)); g.bezierCurveTo(...P(0.46, 0), ...P(0.32, 0.23), ...P(0.5, 0.23)); g.bezierCurveTo(...P(0.68, 0.23), ...P(0.54, 0), ...P(0.63, 0)); }
      g.lineTo(bx, by);
    };
    g.beginPath(); g.moveTo(0, 0);
    side(0, 0, s, 0, TRAY && r ? knob(i - C, i) : 0); side(s, 0, s, s, TRAY && c < C - 1 ? -knob(i, i + 1) : 0);
    side(s, s, 0, s, TRAY && r < R - 1 ? -knob(i, i + C) : 0); side(0, s, 0, 0, TRAY && c ? knob(i - 1, i) : 0); g.closePath();
  }
  function picture(g, x, y, w) { g.drawImage(src, ox / zoom, oy / zoom, C / zoom, R / zoom, x, y, w, w * R / C); }
  for (let i = 0; i < N; i++) {
    const m = document.createElement('canvas'), g = m.getContext('2d'); m.width = m.height = Math.ceil((S + PAD * 2) * DENS); g.scale(DENS, DENS); g.translate(PAD, PAD);
    outline2(g, i, S); g.save(); g.clip(); picture(g, -(i % C) * S, -Math.floor(i / C) * S, S * C); g.restore();
    g.lineJoin = 'round'; g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2; g.stroke(); g.strokeStyle = 'rgba(20,38,79,.55)'; g.lineWidth = 0.9; g.stroke();
    const [x, y] = [BX + i % C * S, BY + Math.floor(i / C) * S]; pieces.push({ i, m, x, y, z: 1, done: false, a: 0, ta: 0 }); at.push(i); per.push(4);
  }
  const home = p => [BX + p % C * S, BY + Math.floor(p / C) * S], where = i => at.indexOf(i);
  const near = (p, q) => Math.abs(p % C - q % C) + Math.abs(Math.floor(p / C) - Math.floor(q / C)) === 1;
  const say = (s, x, y) => pops.push({ s, x, y, t: 0.8 });
  function star(x, y, n) { for (let i = 0; i < n; i++) puff(x, y, rnd(-130, 130), rnd(-190, 10), ['#ffd23e', '#ffffff', '#ff9eb8'][i % 3], 0.55, 6); }
  // 조각 하나가 돌려도 같아 보이는지: 작게 줄여 네 방향을 견준다. 밋밋한 하늘 같은 조각이 틀렸다고 판정되면 억울하다
  function sym(i) {
    try {
      const n = 14, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, n, n);
      picture(g, -(i % C) * n, -Math.floor(i / C) * n, n * C); const d = g.getImageData(0, 0, n, n).data, px = (x, y, k) => d[(y * n + x) * 4 + k];
      const diff = q => { let s = 0; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const [a, b] = q === 1 ? [n - 1 - y, x] : [n - 1 - x, n - 1 - y]; for (let k = 0; k < 3; k++) s += Math.abs(px(x, y, k) - px(a, b, k)); } return s / (n * n * 3); };
      return diff(1) < 14 ? 1 : diff(2) < 14 ? 2 : 4;   // 문턱 11은 기말고사 30조각의 한 칸처럼 거의 같은 조각(12쯤)을 틀렸다고 쳤다
    } catch (e) { return 4; }
  }

  // ── 방식마다 다른 곳. 이름이 같은 일꾼 하나씩: mix(섞기), load(저장에서 되살리기), snap(저장할 모양), down, update, body(판 위 그리기), hint(한 줄 안내), prog(진행)
  const rowOk = r => pieces.slice(r * C, r * C + C).every(p => Math.round(p.ta / 90) % per[p.i] === 0 && Math.abs(p.a - p.ta) < 1), rowsLocked = () => lockT.filter(v => v >= 0).length;
  const TURN = {
    // 가로 한 줄이 다 맞아야 붙는다. 조각 하나하나가 맞았는지는 알려 주지 않으니 안 보고 두드려서는 못 푼다
    mix() {
      for (const p of pieces) { const k = per[p.i]; p.ta = (k === 1 ? 0 : k === 2 ? 1 + 2 * Math.floor(Math.random() * 2) : 1 + Math.floor(Math.random() * 3)) * 90; p.a = 0; }
      TURN.seal(); if (lockT.every(v => v >= 0)) { per[0] = 4; pieces[0].ta = 90; lockT[0] = -1; }   // 온통 밋밋한 사진이라도 한 조각은 돌려 둔다
    },
    seal() { for (let r = 0; r < R; r++) lockT[r] = pieces.slice(r * C, r * C + C).every(p => Math.round(p.ta / 90) % per[p.i] === 0) ? 9 : -1; },
    load(s) {
      if (!Array.isArray(s) || s.length !== N || s.some(v => !(v >= 0 && v <= 3 && v === Math.floor(v)))) return false;
      pieces.forEach((p, i) => { p.ta = p.a = s[i] * 90; }); TURN.seal(); return !lockT.every(v => v >= 0);
    },
    snap: () => pieces.map(p => Math.round(p.ta / 90) % 4),
    prog: () => [rowsLocked(), R, '줄'],
    hint: () => moves < 5 ? '톡! 한 줄이 다 맞으면 딱 붙어요' : '맨 위 그림을 누르면 크게 보여요',
    down(x, y) {
      const c = Math.floor((x - BX) / S), r = Math.floor((y - BY) / S); if (c < 0 || r < 0 || c >= C || r >= R || lockT[r] >= 0) return;
      const p = pieces[r * C + c]; p.ta += 90; moves++; beep(360 + c * 30, 0.06, 'sine', 0.06, 1.1); buzz(8); snap();
    },
    update(dt) {
      // 15초 동안 새 줄이 안 붙으면 틀린 조각 하나를 살짝 흔든다(급하게 하지 않는 도움)
      if (ready && !won) { const n = rowsLocked(); if (n !== rows0) { rows0 = n; idle = 0; } else if ((idle += dt) > 15) { idle = 0; const w = pieces.filter(p => lockT[Math.floor(p.i / C)] < 0 && Math.round(p.ta / 90) % per[p.i] !== 0); if (w.length) nudge = { p: w[Math.floor(Math.random() * w.length)], t: 0 }; } }
      if (nudge && (nudge.t += dt) > 0.9) nudge = null;
      for (const p of pieces) { const d = p.ta - p.a; p.a += Math.sign(d) * Math.min(Math.abs(d), 750 * dt); p.z += ((ready ? 0.94 : 1) - p.z) * Math.min(1, dt * 14); }
      for (let r = 0; r < R; r++) {
        if (lockT[r] >= 0) { lockT[r] += dt; continue; }
        if (ready && !won && rowOk(r)) { lockT[r] = 0; for (let k = 0; k < C; k++) star(BX + (k + 0.5) * S, BY + (r + 0.5) * S, 3); beep(620 + r * 40, 0.14, 'triangle', 0.08, 1.4); buzz(30); snap(); if (lockT.every(v => v >= 0)) win(); }
      }
    },
    body() {
      for (let r = 0; r < R; r++) {
        if (lockT[r] >= 0) {
          cx.save(); cx.beginPath(); cx.rect(BX, BY + r * S, S * C, S); cx.clip(); picture(cx, BX, BY, S * C);
          if (lockT[r] < 0.6) { const f = lockT[r] / 0.6; cx.globalAlpha = 1 - f; cx.fillStyle = '#fff'; cx.fillRect(BX, BY + r * S, S * C, S); cx.globalAlpha = 0.85 * (1 - f); cx.strokeStyle = '#ffd23e'; cx.lineWidth = 5; cx.strokeRect(BX + 2, BY + r * S + 2, S * C - 4, S - 4); cx.globalAlpha = 1; cx.strokeStyle = 'rgba(255,255,255,.75)'; cx.lineWidth = 24; cx.beginPath(); const gx = BX + f * (S * C + S); cx.moveTo(gx, BY + r * S + S + 6); cx.lineTo(gx + S, BY + r * S - 6); cx.stroke(); }
          cx.restore(); continue;
        }
        for (let k = 0; k < C; k++) {
          const p = pieces[r * C + k], s2 = S + PAD * 2;
          cx.fillStyle = 'rgba(8,40,34,.2)'; cx.fillRect(p.x + S * 0.03 + 2, p.y + S * 0.03 + 3, S * 0.94, S * 0.94);
          const nd = nudge && nudge.p === p ? Math.sin(nudge.t / 0.9 * 12.57) : 0; cx.save(); cx.translate(p.x + S / 2, p.y + S / 2); cx.rotate((p.a + (calm ? 0 : nd * 4)) * Math.PI / 180); cx.scale(p.z, p.z); cx.drawImage(p.m, -s2 / 2, -s2 / 2, s2, s2); cx.restore();
          if (calm && nd > 0) { cx.strokeStyle = '#ffd23e'; cx.lineWidth = 4; cx.strokeRect(p.x + 2, p.y + 2, S - 4, S - 4); }   // 흔들림 줄이기: 테두리를 두 번 밝힌다
        }
      }
    },
  };
  const count = () => { good = TRAY ? pieces.filter(p => p.done).length : at.filter((v, i) => v === i && v !== N - 1).length; };
  const JIG = {
    mix() { const a = pieces.map(p => p.i); for (let i = N - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } queue = a; count(); },
    load(s) {
      if (!Array.isArray(s) || s.length < 1 || s.length > N || new Set(s).size !== s.length || s.some(v => !(v >= 0 && v < N && v === Math.floor(v)))) return false;
      queue = s.slice(); for (const p of pieces) p.done = !queue.includes(p.i); count(); return true;
    },
    snap: () => queue.slice(), prog: () => [good, N, ''], hint: () => moves < 2 ? '끌어서 제자리에 놓기' : '맨 위 그림을 누르면 크게 보여요',
    down(x, y) {
      const k = queue.slice(0, 4).findIndex((i, k) => { const [a, b] = spot(k), q = S * TS; return x > a - q * 0.18 && x < a + q * 1.18 && y > b - q * 0.3 && y < b + q * 1.3; });
      if (k >= 0) { hold = { p: pieces[queue[k]], x, y }; beep(500, 0.05, 'sine', 0.05, 1.2); }
    },
    update(dt, q) {
      for (const p of pieces) {
        let x, y, z = 1;
        if (hold && hold.p === p) { x = hold.x - S / 2; y = hold.y - S * 0.95; z = 1.04; }        // 손가락에 가리지 않게 위로 띄운다
        else if (ready && !p.done) { const k = queue.indexOf(p.i); z = TS; [x, y] = k < 4 ? spot(k) : [W + 40, TY + 76 - S * TS / 2]; }
        else [x, y] = home(p.i);
        const w = hold && hold.p === p ? Math.min(1, dt * 30) : q; p.x += (x - p.x) * w; p.y += (y - p.y) * w; p.z += (z - p.z) * w;
      }
    },
    drop() {
      const p = hold.p, [hx, hy] = home(p.i), dx = p.x - hx, dy = p.y - hy; hold = null; if (p.z < 0.9 * TS + 0.05 && TS < 0.95 && p.y > TY - S * 0.4) return;
      if (Math.hypot(dx, dy) < S * 0.48) { moves++; p.done = true; queue.splice(queue.indexOf(p.i), 1); count(); star(hx + S / 2, hy + S / 2, 10); beep(700, 0.12, 'triangle', 0.09, 1.5); buzz(10); snap(); if (good === N) win(); else if (good === Math.floor(N / 2)) say('절반 왔다!', W / 2, BY + S * R / 2); }
      else if (p.y < TY - S * 0.5) { moves++; shakeId = p.i; shakeT = 0.3; beep(200, 0.12, 'square', 0.04, 0.7); }
    },
    body() {
      for (const p of pieces) if (p.done || !ready) piece(p, 0);
      if (ready && !won) {
        cx.fillStyle = 'rgba(8,48,41,.45)'; rr(10, TY, W - 20, 152, 16); cx.fill();
        for (const p of pieces) if (!p.done && !(hold && hold.p === p) && p.x < W + 20) piece(p, 1);
        if (hold) piece(hold.p, 2);
      }
    },
  };
  const SLIDE = {
    mix() {
      let e = N - 1, last = -1;
      for (let k = 0; k < N * 14 || e !== N - 1; k++) { const opt = [...Array(N).keys()].filter(q => near(q, e) && q !== last), q = opt[Math.floor(Math.random() * opt.length)]; at[e] = at[q]; at[q] = N - 1; last = e; e = q; }
      if (at.every((v, i) => v === i)) SLIDE.mix(); else count();
    },
    load(s) {
      if (!Array.isArray(s) || s.length !== N || new Set(s).size !== N || s.some(v => !(v >= 0 && v < N && v === Math.floor(v))) || !pzSolvable(s, C) || s.every((v, i) => v === i)) return false;
      s.forEach((v, i) => { at[i] = v; }); count(); return true;
    },
    snap: () => at.slice(), prog: () => [good, N, ''], hint: () => moves < 3 ? '빈칸 옆 조각을 톡! 줄째로도 밀려요' : '맨 위 그림을 누르면 크게 보여요',
    down(x, y) {
      const c = Math.floor((x - BX) / S), r = Math.floor((y - BY) / S); if (c < 0 || r < 0 || c >= C || r >= R) return;
      // 빈칸과 같은 줄이면 사이의 조각을 한꺼번에 민다
      const e = where(N - 1), ec = e % C, er = Math.floor(e / C), q = r * C + c; if (q === e) return;
      if (c !== ec && r !== er) { shakeId = at[q]; shakeT = 0.25; return; }
      const d = c === ec ? Math.sign(r - er) * C : Math.sign(c - ec), moved = []; for (let p = e; p !== q; p += d) { at[p] = at[p + d]; moved.push(p); } at[q] = N - 1;
      moves++; const was = good; count(); beep(440, 0.07, 'sine', 0.07, 1.1); buzz(8); snap();
      if (good > was) for (const p of moved) if (at[p] === p) star(home(p)[0] + S / 2, home(p)[1] + S / 2, 6);
      if (at.every((v, i) => v === i)) win();
    },
    update(dt, q) { for (const p of pieces) { const [x, y] = home(where(p.i)); p.x += (x - p.x) * q; p.y += (y - p.y) * q; p.z += (1 - p.z) * q; } },
    body() {
      for (const p of pieces) if (p.i !== N - 1 || !ready || won) {
        piece(p, 0);
        if (ready && !won) { cx.fillStyle = at[p.i] === p.i ? '#ffd23e' : 'rgba(255,255,255,.88)'; cx.strokeStyle = INK; cx.lineWidth = 1.2; cx.beginPath(); cx.arc(p.x + S - 12, p.y + 12, 9, 0, 7); cx.fill(); cx.stroke(); cx.fillStyle = INK; cx.font = "13px 'Do Hyeon',sans-serif"; cx.textAlign = 'center'; cx.fillText(p.i + 1, p.x + S - 12, p.y + 16.5); }
      }
    },
  };
  const M = { turn: TURN, jig: JIG, slide: SLIDE }[mode];
  if (mode === 'turn') for (let i = 0; i < N; i++) per[i] = sym(i);
  const spot = k => [W / 2 + (k - (Math.min(4, queue.length) - 1) / 2) * (S * 1.36 * TS) - S * TS / 2, TY + 76 - S * TS / 2];

  // 하던 판: 멈춤·나가기·화면 꺼짐 때, 그리고 손을 댈 때마다 적는다. 다 맞추면 지운다
  function snap() {
    if (!ready || won || ended) return;
    const all = pzRaw(); all[o.key] = rec(); const keep = Object.keys(all).sort((a, b) => (all[b].t || 0) - (all[a].t || 0)).slice(0, 6), out = {}; for (const k of keep) out[k] = all[k];   // 많아야 여섯, 가장 오래된 것부터 버린다
    save.set('pz-now', JSON.stringify(out));
  }
  const rec = () => ({ k: o.key, m: mode, z: PZ_SIZES[o.size] ? o.size : 0, s: M.snap(), c: Math.floor(clock), v: moves, p: M.prog(), t: Date.now() });
  function mix2() {
    ready = true; beep(300, 0.3, 'triangle', 0.06, 1.8);
    if (rs && M.load(rs.s)) { snap(); return; }
    M.mix(); snap();
  }
  const span = s => (s >= 60 ? Math.floor(s / 60) + '분 ' : '') + Math.floor(s % 60) + '초';
  const score = () => won ? Math.max(10, N * 500 - Math.floor(clock) * 10 - moves * 20) : 0;
  // 다 맞춘 순간에 기록과 별을 저장하고(연출 중에 나가도 남게) 하던 판을 지운다
  function win() {
    won = 0.01; for (let i = 0; i < 40; i++) star(BX + rnd(0, S * C), BY + rnd(0, S * R * 0.6), 1); beep(520, 0.5, 'triangle', 0.1, 2); buzz([25, 60, 25, 60, 45]);
    const s = score(), b = record(best); newBest = s > b; if (s > b) save.set(best, s); const all = pzRaw(); delete all[o.key]; save.set('pz-now', Object.keys(all).length ? JSON.stringify(all) : '');
  }
  const best = 'pz-' + o.key + '-' + mode + '-' + N, line = PZ_LINES[/^my/.test(o.key) ? 'my' : o.key] || '';
  function fin() {
    if (ended) return; ended = true; const g = pzGot(o.key);
    const nx = pzNext(o.key, mode);   // 큰 단추는 다음 그림, 작은 단추는 한 번 더
    end(o.title + ' 완성!', { win: true, next: 0, say: line ? o.title + ': ' + line : '', stars: g, tags: Object.keys(PZ_MODES).map(m => PZ_TAGS[m]), note: newBest ? '최고 기록!' : '', go: '다음 그림으로', redo: '한 번 더', act: () => pzGo(nx, PZ_SIZES[o.size] ? o.size : 0, mode) });
  }

  function down(x, y) {
    if (!ready) return;
    if (won) { if (won > 0.6) fin(); return; }
    if (y < 11 + TH + 14 && x > W / 2 - 20 && x < W / 2 + TW + 16) { peek = peeked = true; return; }
    M.down(x, y);
  }
  function move(x, y) { if (hold) { hold.x = x; hold.y = y; } }
  function up() { peek = false; if (hold) M.drop(); snap(); }

  const W0 = W, H0 = H;
  function update(dt) {
    // 화면이 돌면 판 크기가 달라지니 하던 판을 적어 두고 새 크기로 다시 연다
    if ((W !== W0 || H !== H0) && !won && !ended) { up(); return start('puzzle', Object.assign({}, o, { resume: ready ? rec() : rs })); }
    t += dt; if (!ready && t > (rs ? 0.15 : 1.1)) mix2(); if (ready && !won) clock += dt; shakeT = Math.max(0, shakeT - dt);
    M.update(dt, Math.min(1, dt * 16));
    if (ready && !won && (saveT += dt) > 4) { saveT = 0; snap(); }
    for (const s of pops) { s.t -= dt; s.y -= 30 * dt; } pops = pops.filter(s => s.t > 0);
    const [a, b, u] = M.prog(); hud(span(clock), mode === 'turn' ? '맞춘 줄 ' + a + '/' + b : mode === 'jig' ? '맞춘 조각 ' + a + '/' + b : '움직임 ' + moves + '번');
    if (won && (won += dt) > 1.8) fin();
  }

  function piece(p, lift) {
    const s = S + PAD * 2, sx = shakeId === p.i && shakeT ? (calm ? 0 : Math.sin(shakeT * 60) * 4) : 0;
    if (lift) { cx.fillStyle = 'rgba(8,40,34,.28)'; cx.save(); cx.translate(p.x + 5, p.y + (lift > 1 ? 14 : 4)); cx.scale(p.z, p.z); outline2(cx, p.i, S); cx.fill(); cx.restore(); }
    cx.drawImage(p.m, p.x - PAD * p.z + sx, p.y - PAD * p.z, s * p.z, s * p.z);
  }
  // 나무 액자: 판 둘레에 끼워지는 테. 다 맞춘 뒤 0.25~0.7초에 바깥에서 들어와 자리를 잡는다
  function frame(f) {
    const F = 15, bw = S * C, bh = S * R, k = 1 + (calm ? 0 : (1 - f) * 0.22);
    cx.save(); cx.translate(BX + bw / 2, BY + bh / 2); cx.scale(k, k); cx.globalAlpha = f; cx.translate(-BX - bw / 2, -BY - bh / 2);
    cx.beginPath(); rr(BX - F, BY - F, bw + F * 2, bh + F * 2, 5); cx.rect(BX, BY, bw, bh); cx.fillStyle = '#a9702f'; cx.fill('evenodd');
    cx.strokeStyle = '#d4a05a'; cx.lineWidth = 2.4; cx.strokeRect(BX - F + 3, BY - F + 3, bw + F * 2 - 6, bh + F * 2 - 6); cx.strokeStyle = '#6b3f14'; cx.lineWidth = 2; cx.strokeRect(BX - 1, BY - 1, bw + 2, bh + 2); rr(BX - F, BY - F, bw + F * 2, bh + F * 2, 5); cx.stroke();
    cx.restore();
  }
  function draw() {
    // 커팅매트
    cx.fillStyle = '#1f7a6b'; cx.fillRect(-20, -20, W + 40, H + 40); cx.lineWidth = 1; cx.strokeStyle = 'rgba(255,255,255,.13)'; cx.beginPath();
    for (let x = W / 2 % 20; x < W; x += 20) { cx.moveTo(x, 0); cx.lineTo(x, H); } for (let y = 10; y < H; y += 20) { cx.moveTo(0, y); cx.lineTo(W, y); } cx.stroke();
    cx.strokeStyle = 'rgba(255,255,255,.26)'; cx.beginPath(); for (let x = W / 2 % 100; x < W; x += 100) { cx.moveTo(x, 0); cx.lineTo(x, H); } for (let y = 10; y < H; y += 100) { cx.moveTo(0, y); cx.lineTo(W, y); } cx.stroke();
    const bw = S * C, bh = S * R;
    cx.fillStyle = '#fff6dc'; rr(BX - 7, BY - 7, bw + 14, bh + 14, 8); cx.fill(); cx.strokeStyle = INK; cx.lineWidth = 2; cx.stroke();
    cx.fillStyle = '#efe2ba'; cx.fillRect(BX, BY, bw, bh);
    if (TRAY) { cx.globalAlpha = 0.2; picture(cx, BX, BY, bw); cx.globalAlpha = 1; cx.strokeStyle = 'rgba(20,38,79,.16)'; cx.lineWidth = 1; cx.beginPath(); for (let i = 1; i < C; i++) { cx.moveTo(BX + i * S, BY); cx.lineTo(BX + i * S, BY + bh); } for (let i = 1; i < R; i++) { cx.moveTo(BX, BY + i * S); cx.lineTo(BX + bw, BY + i * S); } cx.stroke(); }
    // 다 맞추면 이음매가 사라진 그림 한 장이 되고 액자가 끼워지고 빛이 지나간다
    if (won > 0.25) { frame(Math.min(1, (won - 0.25) / 0.45)); picture(cx, BX, BY, bw); }
    else M.body();
    if (won > 0.7) { const g = (won - 0.7) / 0.8 * (bw + bh + 60); cx.save(); cx.beginPath(); cx.rect(BX - 15, BY - 15, bw + 30, bh + 30); cx.clip(); cx.strokeStyle = 'rgba(255,255,255,.5)'; cx.lineWidth = 34; cx.beginPath(); cx.moveTo(BX + g - 30, BY - 20); cx.lineTo(BX + g - bh - 30, BY + bh + 20); cx.stroke(); cx.restore(); }
    if (won > 1) { cx.globalAlpha = Math.min(1, (won - 1) / 0.4); cx.fillStyle = '#fff6dc'; cx.textAlign = 'center'; cx.font = "700 27px Gaegu,'Do Hyeon',sans-serif"; cx.strokeStyle = '#0e4a41'; cx.lineWidth = 6; cx.lineJoin = 'round'; const cap = line ? o.title + ': ' + line : o.title; cx.strokeText(cap, W / 2, BY + bh + 15 + 32); cx.fillText(cap, W / 2, BY + bh + 15 + 32); cx.globalAlpha = 1; }
    if (ready && !won) { cx.fillStyle = '#fff'; cx.font = "19px 'Do Hyeon',sans-serif"; cx.textAlign = 'center'; if (TRAY) { if ((moves < 4 || !peeked) && !hold) cx.fillText(M.hint(), W / 2, TY + 146); } else if (moves < 8 || !peeked) cx.fillText(M.hint(), W / 2, TY + 30); }
    // 본보기: 누르고 있으면 크게
    const tw = TW, th = TH; cx.fillStyle = '#fff'; cx.fillRect(W / 2 - 1, 11, tw + 6, th + 6); picture(cx, W / 2 + 2, 14, tw); cx.strokeStyle = INK; cx.lineWidth = 1.5; cx.strokeRect(W / 2 - 1, 11, tw + 6, th + 6);
    if (peek) { picture(cx, BX, BY, bw); cx.strokeStyle = '#ffd23e'; cx.lineWidth = 5; cx.strokeRect(BX, BY, bw, bh); }
    drawPuffs();
    cx.textAlign = 'center'; cx.fillStyle = '#fff'; for (const s of pops) { cx.globalAlpha = Math.min(1, s.t * 3); cx.font = "34px 'Do Hyeon',sans-serif"; outline(s.s, s.x, s.y, INK); } cx.globalAlpha = 1;
  }
  return { update, draw, down, move, up, key() {}, score, unit: '점', best, mid: () => { const [a, b, u] = M.prog(); return u === '줄' ? a + '/' + b + '줄' : a + '/' + b + ' 조각'; },
    test: { at, pieces, per, lockT, spot, home, near, S, N, C, R, BX, BY, mode, state: () => ({ ready, won, queue, good, moves, hold: !!hold, peek, rows: rowsLocked(), rot: pieces.map(p => Math.round(p.ta / 90) % 4), ended }) } };
};

// ── 사진첩
let pzPick = null;
const pzSize = () => { const v = record('pz-size'); return save.get('pz-size') !== null && PZ_SIZES[v] ? v : 0; };
// 처음 하는 사람은 돌려 맞추기. 이미 방식을 골라 둔 사람은 그대로
const pzMode = () => PZ_MODES[save.get('pz-mode')] ? save.get('pz-mode') : 'turn';
const pzPhotos = () => { try { const a = JSON.parse(save.get('photos')); return Array.isArray(a) ? a.filter(p => p && /^data:image\/jpeg;base64,/.test(p.d) && /^[a-z0-9]+$/.test(p.k)).slice(0, 5) : []; } catch (e) { return []; } };
// 별: 그림마다 방식을 하나씩 완성하면 하나씩(크기는 무엇이든). 따로 저장하지 않고 남은 기록에서 셈한다
const pzKeys = () => [...pzSync().map(p => p[0]), ...pzPhotos().map(p => p.k)], pzGot = k => Object.keys(PZ_MODES).map(m => PZ_SIZES.some(([c, r]) => record('pz-' + k + '-' + m + '-' + c * r) > 0) ? 1 : 0);
const pzStars = () => pzSync().reduce((a, p) => a + pzGot(p[0]).reduce((x, y) => x + y, 0), 0), pzDone = () => pzKeys().filter(k => pzGot(k).some(v => v)).length;
const pzName = k => { const P = PZ_ALL.find(p => p[0] === k); if (P) return P[1]; const i = pzPhotos().findIndex(p => p.k === k); return i < 0 ? '' : '내 사진 ' + (i + 1); };
// 하던 판은 그림마다 따로: pz-now = { 그림: 상태 }. 옛 모양(상태 하나)도 읽는다
function pzRaw() {
  let n = null; try { n = JSON.parse(save.get('pz-now')); } catch (e) {}
  if (!n || typeof n !== 'object' || Array.isArray(n)) return {};
  if (typeof n.k === 'string' && Array.isArray(n.s)) return { [n.k]: n };
  const out = {}; for (const k in n) if (n[k] && typeof n[k] === 'object' && n[k].k === k) out[k] = n[k]; return out;
}
// 그림이 없어졌거나 값이 망가진 것은 없던 일로 한다. 그림을 주면 그 그림의 것, 안 주면 가장 최근 것
function pzNow(key) {
  const all = pzRaw(), keys = pzKeys(), ok = n => PZ_MODES[n.m] && PZ_SIZES[n.z] && Array.isArray(n.s) && Array.isArray(n.p) && keys.includes(n.k);
  if (key) return all[key] && ok(all[key]) ? all[key] : null;
  return Object.values(all).filter(ok).sort((a, b) => (b.t || 0) - (a.t || 0))[0] || null;
}
// 같은 방식의 별이 아직 없는 다음 그림. 다 있으면 다음 차례 그림
function pzNext(key, mode) {
  const K = pzKeys(), i = K.indexOf(key), L = K.slice(i + 1).concat(K.slice(0, Math.max(0, i + 1))).filter(k => k !== key), m = Object.keys(PZ_MODES).indexOf(mode);
  return L.find(k => !pzGot(k)[m]) || L[0] || key;
}
async function pzGo(key, size, mode) {
  const img = await pzImage(key); if (!img) return album();
  start('puzzle', { key, title: pzName(key), img, size, mode });
}
async function album() {
  guard(); state = 'menu'; cancelAnimationFrame(raf); cv.hidden = $('hud').hidden = $('panel').hidden = $('menu').hidden = $('map').hidden = true; $('album').hidden = false;
  document.querySelectorAll('[data-pzmode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pzmode === pzMode()));
  document.querySelectorAll('[data-pzsize]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.pzsize === pzSize()));
  const [C, R] = PZ_SIZES[pzSize()], best = k => record('pz-' + k + '-' + pzMode() + '-' + C * R), now = pzNow();
  $('pznow').hidden = !now; if (now) $('pznow').textContent = '이어서 맞추기: ' + pzName(now.k) + ' ' + (+now.p[0] || 0) + '/' + (+now.p[1] || 0) + (now.p[2] === '줄' ? '줄' : '');
  const ing = k => { const n = pzNow(k); return n && n.m === pzMode() && n.z === pzSize() ? '<em class="ing">' + (+n.p[0] || 0) + '/' + (+n.p[1] || 0) + (n.p[2] === '줄' ? '줄' : '') + ' 하던 중</em>' : ''; };
  const tile = (k, name, mine) => { const g = pzGot(k), n = g.reduce((a, b) => a + b, 0);
    return '<div class="pic' + (n ? ' framed' : '') + '"><button data-pic="' + k + '"><canvas width="225" height="300"></canvas><b>' + name + '</b><i class="st" aria-label="별 ' + n + '개">' + g.map(v => '<u' + (v ? ' class="on"' : '') + '></u>').join('') + '</i>' + (best(k) ? '<em>완성 ' + best(k) + '점</em>' : '<em>아직</em>') + ing(k) + '</button>' + (mine ? '<button class="del" data-del="' + k + '" aria-label="이 사진 지우기">×</button>' : '') + '</div>'; };
  const mine = pzPhotos(); $('pics').innerHTML = mine.map((p, i) => tile(p.k, '내 사진 ' + (i + 1), true)).join('') + pzSync().map(p => tile(p[0], p[1])).join('');
  $('addpic').hidden = mine.length >= 5;
  await fontsReady;
  for (const b of $('pics').querySelectorAll('[data-pic]')) { const im = await pzImage(b.dataset.pic); if (state !== 'menu' || !b.isConnected) return; if (!im && pzBad[b.dataset.pic]) { pzSync(); b.closest('.pic').remove(); continue; } if (im) { const c = b.firstChild, g = c.getContext('2d'), z = Math.max(225 / im.width, 300 / im.height); g.drawImage(im, (225 - im.width * z) / 2, (300 - im.height * z) / 2, im.width * z, im.height * z); } }
}
async function pzImage(k) {
  if (pzCache[k]) return pzCache[k]; const p = pzPhotos().find(p => p.k === k); if (!p) return pzDraw(k);
  const im = new Image(); im.src = p.d; try { await im.decode(); } catch (e) { return null; } return (pzCache[k] = im);
}
$('pics').onclick = async e => {
  const del = e.target.closest('[data-del]');
  if (del) { if (!del.classList.contains('sure')) { del.classList.add('sure'); del.textContent = '지울까요?'; setTimeout(() => { if (del.isConnected) { del.classList.remove('sure'); del.textContent = '×'; } }, 2500); return; } save.set('photos', JSON.stringify(pzPhotos().filter(p => p.k !== del.dataset.del))); return album(); }
  const b = e.target.closest('[data-pic]'); if (!b) return; const img = await pzImage(b.dataset.pic); if (!img || $('album').hidden) return;
  const n = pzNow(b.dataset.pic), same = n && n.m === pzMode() && n.z === pzSize();   // 같은 방식과 크기면 이어서, 바꿨으면 새로
  start('puzzle', { key: b.dataset.pic, title: pzName(b.dataset.pic), img, size: pzSize(), mode: pzMode(), resume: same ? n : null });
};
$('pznow').onclick = async () => {
  const n = pzNow(); if (!n) return album(); const img = await pzImage(n.k); if (!img || $('album').hidden) return;
  start('puzzle', { key: n.k, title: pzName(n.k), img, size: n.z, mode: n.m, resume: n });
};
document.querySelectorAll('[data-pzmode]').forEach(b => b.onclick = () => { save.set('pz-mode', b.dataset.pzmode); album(); });
document.querySelectorAll('[data-pzsize]').forEach(b => b.onclick = () => { save.set('pz-size', b.dataset.pzsize); album(); });
$('albumback').onclick = () => menu();
// 고른 사진은 줄여서 이 기기에만 둔다
$('photo').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; const url = URL.createObjectURL(f), im = new Image(); im.src = url; $('photomsg').textContent = '';
  try {
    await im.decode(); const z = Math.max(600 / im.naturalWidth, 800 / im.naturalHeight), c = document.createElement('canvas'); c.width = 600; c.height = 800; const w = im.naturalWidth * z, h = im.naturalHeight * z;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 600, 800); g.drawImage(im, (600 - w) / 2, (800 - h) / 2, w, h);
    save.set('photos', JSON.stringify([{ k: 'my' + Date.now().toString(36), d: c.toDataURL('image/jpeg', 0.82) }, ...pzPhotos()].slice(0, 5))); album();
  } catch (x) { $('photomsg').textContent = '이 사진은 열 수 없어요. 다른 사진을 골라 주세요.'; }
  URL.revokeObjectURL(url);
};
