// 우리 반 소풍: 숲(이리와, 나또박, 구르미, 차분해)과 별밤(도레미, 하하하, 조용희, 오졸려)의 짧은 놀이 여덟. 약속은 docs/games/picnic.md
// 놀이마다 make(lv, fast)가 한 판을 돌려주고 still(g, won)이 사진을 그린다. 바깥 이름은 모두 pcb·PCB_로 시작한다.
const PCB_INK = CAST_INK, pcbE = f => f * f * (3 - 2 * f), pcbU = (a, b, t) => clamp((t - a) / (b - a), 0, 1);
const pcbPick = (L, n) => L[Math.floor(Math.random() * L.length) % L.length];
const pcbShuffle = L => { for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
// 칸 전체를 위아래 두 색으로 칠한다. 상자 밖은 뼈대가 같은 두 색으로 이어 칠한다
// 놀이 바탕(h 없음)은 상자 밖 위·옆·아래로 넘겨 칠한다. 상자 끝에서 칼로 자른 듯 끊기지 않게 한다
function pcbSky(g, a, b, h, ext) { const k = g.createLinearGradient(0, 0, 0, h || 560); k.addColorStop(0, a); k.addColorStop(1, b); g.fillStyle = k; if (h && !ext) g.fillRect(0, 0, 390, h); else g.fillRect(-130, -150, 650, (h || 560) + (h ? 150 : 310)); }
// 손글씨 한 낱말. 굵은 먹 테두리
function pcbWord(g, s, x, y, size, fill, rot) {
  g.save(); g.translate(x, y); g.rotate(rot || 0); g.font = `700 ${size}px Gaegu,sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = size * 0.28;
  g.strokeStyle = PCB_INK; g.strokeText(s, 0, 0); g.fillStyle = fill || '#fff'; g.fillText(s, 0, 0); g.restore();
}
// 낱알 효과: 가루(0), 별(1), 퍼지는 고리(2), 하트(3)
function pcbSpark(L, x, y, n, cols, sp, life, k) {
  for (let i = 0; i < n && L.length < 70; i++) { const a = i / n * 6.283 + hash(i + x) * 2, v = sp * (0.5 + hash(i * 3 + y)); L.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * 0.4, t: life, m: life, c: cols[i % cols.length], r: 3 + i % 3 * 1.5, k: k || 0 }); }
}
function pcbRing(L, x, y, c) { L.push({ x, y, vx: 0, vy: 0, t: 0.35, m: 0.35, c, r: 8, k: 2 }); }
function pcbStep(L, dt) { for (const p of L) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.k !== 2) p.vy += 420 * dt; } for (let i = L.length - 1; i >= 0; i--) if (L[i].t <= 0) L.splice(i, 1); }
function pcbFx(g, L) {
  for (const p of L) {
    g.globalAlpha = Math.min(1, p.t / p.m * 2);
    if (p.k === 2) { g.strokeStyle = p.c; g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y, p.r + (1 - p.t / p.m) * 34, 0, 7); g.stroke(); }
    else if (p.k === 1) inkLine(g, dcStar(p.x, p.y, p.r * 1.8), 3, p.c, PCB_INK, 1.4);
    else if (p.k === 3) inkLine(g, [[p.x, p.y + p.r * 1.6], [p.x - p.r * 1.8, p.y - p.r * 0.2], [p.x - p.r, p.y - p.r * 1.4], [p.x, p.y - p.r * 0.6], [p.x + p.r, p.y - p.r * 1.4], [p.x + p.r * 1.8, p.y - p.r * 0.2]], 2, p.c, PCB_INK, 1.4);
    else { g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fillStyle = p.c; g.fill(); g.strokeStyle = PCB_INK; g.lineWidth = 1.4; g.stroke(); }
  }
  g.globalAlpha = 1;
}
// 언덕: 위 선이 구불구불한 땅
function pcbHill(g, y, amp, c, q, ink) {
  const P = [[-140, 720]]; for (let i = -2; i <= 9; i++) P.push([i * 56 - 10, y + Math.sin(i * 1.7 + q) * amp]); P.push([530, 720]);
  inkLine(g, P, q, c, ink === undefined ? 'rgba(44,33,64,.4)' : ink, 2);
}
function pcbMush(g, x, y, s, c, q) {
  g.save(); g.translate(x, y); g.scale(s, s);
  inkLine(g, [[-5, 0], [-6, -14], [6, -14], [5, 0]], q, '#fff3df', PCB_INK, 2);
  inkLine(g, [[-20, -13], [-16, -27], [0, -34], [16, -27], [20, -13]], q + 1, c, PCB_INK, 2.2);
  inkDots(g, [[-9, -21], [5, -26], [10, -18]], 3, '#fff'); g.restore();
}
// 나무 밑동과 둥근 잎
function pcbTree(g, x, y, s, c1, c2, q) {
  g.save(); g.translate(x, y); g.scale(s, s);
  inkLine(g, [[-9, 0], [-7, -90], [7, -90], [9, 0]], q, c2, 'rgba(44,33,64,.45)', 2);
  for (const [dx, dy, r] of [[-26, -104, 34], [24, -112, 38], [0, -140, 36]]) inkLine(g, inkRound(dx, dy, r, 12), q + dx, c1, 'rgba(44,33,64,.45)', 2);
  g.restore();
}
// 별. 반짝임은 t로
function pcbStar(g, x, y, r, c, t) { const k = 1 + Math.sin(t * 3 + x) * 0.18; inkLine(g, dcStar(x, y, r * k), Math.floor(x), c || '#fff27a', PCB_INK, 1.5); }
// 별 보따리: 별밤의 볼거리. 밤하늘 한 장에 별을 흩뿌린다(노는 높이 위쪽은 작게)
function pcbSkyStars(g, t, n, top, bot) {
  for (let i = 0; i < Math.round(n * 1.45); i++) { const x = hash(i * 5.3) * 540 - 75, y = top - 110 + hash(i * 2.9 + 1) * (bot - top + 110), r = 2 + hash(i) * 2.6; g.globalAlpha = 0.65 + 0.35 * Math.sin(t * 2 + i); if (i % 4 === 0) pcbStar(g, x, y, r * 2.2, '#fff6b0', t + i); else { g.fillStyle = '#fff6d6'; g.beginPath(); g.arc(x, y, r * 0.8, 0, 7); g.fill(); } }
  g.globalAlpha = 1;
}
// 사람: 발 사이가 (x, y). s는 배율
function pcbKid(g, no, x, y, s, pose, rot) { g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(s, s); dcDoll(g, dcKid(CAST[no]), pose); g.restore(); }

// ── 동물: 0 다람쥐 1 토끼 2 곰 3 너구리. (x, y)가 얼굴 한가운데 ──
const PCB_R = [29, 27, 38, 31];
function pcbAnimal(g, k, x, y, s, look) {
  g.save(); g.translate(x, y); g.scale(s, s); const I = PCB_INK, f = look === undefined ? 0 : look;
  const eyes = (dx, dy, r) => { for (const d of [-1, 1]) { if (f === 1) inkLine(g, [[d * dx - 3.4, dy + 1], [d * dx, dy - 2], [d * dx + 3.4, dy + 1]], 1, null, I, 2, true); else { inkDots(g, [[d * dx, dy]], r * (f === 2 ? 1.5 : 1), f === 2 ? '#fff' : I); if (f === 2) { g.strokeStyle = I; g.lineWidth = 1.4; g.beginPath(); g.arc(d * dx, dy, r * 1.5, 0, 7); g.stroke(); inkDots(g, [[d * dx, dy]], r * 0.7, I); } else inkDots(g, [[d * dx + 1, dy - 1]], r * 0.35, '#fff'); } } };
  if (k === 0) {
    inkLine(g, [[22, 16], [46, 4], [58, -24], [48, -52], [32, -44], [40, -24], [24, -2]], 3, '#c98a45', I, 2.2); inkLine(g, [[46, -4], [52, -24], [46, -40]], 4, null, '#a86a2c', 2, true);
    for (const d of [-1, 1]) { inkLine(g, [[d * 9, -22], [d * 24, -50], [d * 27, -16]], 5 + d, '#b8742e', I, 2); inkLine(g, [[d * 24, -50], [d * 21, -57]], 6, null, I, 2.2, true); }
    inkLine(g, inkRound(0, 0, 29, 16), 1, '#dba15a', I, 2.2); inkLine(g, inkRound(0, 11, 17, 12, 12), 2, '#f8e5c0', null, 0); eyes(10, -5, 3.1); inkLine(g, inkRound(0, 4, 3, 6, 2.4), 7, '#d96a8a', I, 1.4);
    inkLine(g, [[-3.4, 9], [3.4, 9], [3.4, 17], [-3.4, 17]], 8, '#fff', I, 1.5); inkLine(g, [[0, 9], [0, 17]], 9, null, I, 1.2, true); inkDots(g, [[-18, 6], [18, 6]], 3.4, 'rgba(255,100,120,.4)');
  } else if (k === 1) {
    for (const d of [-1, 1]) { inkLine(g, inkRound(d * 11, -52, 8.5, 12, 30), 3 + d, '#f7f2ea', I, 2.2); inkLine(g, inkRound(d * 11, -50, 4.2, 8, 21), 4, '#ffb7c8', null, 0); }
    inkLine(g, inkRound(0, 0, 27, 16), 1, '#f9f4ec', I, 2.2); eyes(9.5, -4, 3); inkLine(g, [[-3, 4], [3, 4], [0, 8]], 2, '#ff8fab', I, 1.4); inkLine(g, [[0, 8], [0, 12], [-5, 15]], 5, null, I, 1.6, true); inkLine(g, [[0, 12], [5, 15]], 5, null, I, 1.6, true);
    inkDots(g, [[-17, 6], [17, 6]], 3.6, 'rgba(255,120,150,.4)'); for (const d of [-1, 1]) for (const dy of [0, 4]) inkLine(g, [[d * 12, 8 + dy], [d * 27, 6 + dy * 1.8]], 6, null, 'rgba(44,33,64,.55)', 1, true);
  } else if (k === 2) {
    for (const d of [-1, 1]) { inkLine(g, inkRound(d * 28, -29, 12.5, 10), 3 + d, '#7a4a2e', I, 2.2); inkLine(g, inkRound(d * 28, -28, 6, 8), 4, '#c99770', null, 0); }
    inkLine(g, inkRound(0, 0, 38, 18), 1, '#8d5c38', I, 2.4); inkLine(g, inkRound(0, 13, 18, 12, 14), 2, '#e0bb90', I, 1.8); inkLine(g, inkRound(0, 6, 7, 8, 5), 3, '#3b2a2a', null, 0); inkDots(g, [[-2, 4.5]], 1.6, '#fff');
    if (f === 1) { inkLine(g, [[-8, 14], [0, 22], [8, 14]], 4, '#c8453a', I, 1.8); for (const d of [-1, 1]) inkLine(g, [[d * 14 - 4, -8], [d * 14, -12], [d * 14 + 4, -8]], 5, null, I, 2.4, true); }
    else { inkLine(g, [[0, 11], [0, 16], [-6, 19]], 4, null, I, 1.8, true); inkLine(g, [[0, 16], [6, 19]], 5, null, I, 1.8, true); eyes(14, -9, 3.4); for (const d of [-1, 1]) inkLine(g, [[d * 22, -17], [d * 8, -13]], 6, null, '#4e2f1c', 3.2, true); }
  } else {
    for (const d of [-1, 1]) { inkLine(g, inkRound(d * 22, -26, 10, 10), 3 + d, '#8f94a3', I, 2.2); inkLine(g, inkRound(d * 22, -25, 5, 8), 4, '#3a3846', null, 0); }
    inkLine(g, inkRound(0, 0, 31, 16), 1, '#a8adbb', I, 2.2); inkLine(g, inkRound(0, 13, 19, 12, 14), 2, '#f3f3f6', null, 0);
    inkLine(g, [[-30, -9], [-14, -17], [0, -9], [14, -17], [30, -9], [27, 3], [14, 5], [0, -2], [-14, 5], [-27, 3]], 5, '#383545', null, 0);
    for (const d of [-1, 1]) { inkDots(g, [[d * 12, -5]], f === 2 ? 5 : 3.8, '#fff'); inkDots(g, [[d * 12, -5]], f === 2 ? 2.4 : 1.9, I); }
    inkLine(g, [[0, -31], [0, -19]], 6, null, '#5c5870', 3, true); inkLine(g, inkRound(0, 7, 4, 7, 3), 7, '#2c2140', null, 0); inkLine(g, f === 1 ? [[-6, 14], [0, 19], [6, 14]] : [[-4, 14], [4, 14]], 8, null, I, 1.7, true);
  }
  g.restore();
}
function pcbBush(g, x, y, s, q, dark) {
  const c = dark ? ['#3f8a52', '#49975a', '#52a463'] : ['#4f9d5c', '#58a964', '#62b66e'];
  for (const [dx, dy, r, i] of [[-40, -12, 28, 0], [38, -10, 30, 0], [0, -30, 38, 2], [-14, -8, 28, 1], [22, -6, 26, 1]]) inkLine(g, inkRound(x + dx * s, y + dy * s, r * s, 12, r * 0.8 * s), q + dx, c[i], PCB_INK, 2.2);
  for (const d of [-1, 0, 1]) inkLine(g, [[x + d * 24 * s, y - 14 * s], [x + d * 28 * s, y - 34 * s]], q + d, null, 'rgba(44,33,64,.35)', 1.6, true);
  inkDots(g, [[x - 34 * s, y - 24 * s], [x + 30 * s, y - 42 * s], [x + 46 * s, y - 20 * s]], 3 * s, '#e0564a');
}

// ── 10 이리와: 덤불에서 나온 얼굴을 보고 불러 앉힌다. 곰은 부르면 안 된다 ──
const PCB_BX = [[72, 352], [195, 372], [318, 352]];
const pcbForest = (g, t, hi) => {   // 숲 바탕: 먼 나무, 햇살, 땅의 버섯
  pcbSky(g, '#bfe7d6', '#6aa86f');
  for (const [x, y, s, i] of [[-40, 300, 1.1, 4], [40, 300, 1.0, 1], [350, 290, 1.1, 2], [200, 270, 0.8, 3], [430, 300, 1.0, 5]]) pcbTree(g, x, y, s, '#a5d9b6', '#8ec4a0', i);
  g.globalAlpha = 0.28; for (const x of [90, 190, 280]) { g.fillStyle = '#fff6c9'; g.beginPath(); g.moveTo(x - 50, -150); g.lineTo(x + 5, -150); g.lineTo(x + 130, 400); g.lineTo(x + 40, 400); g.fill(); } g.globalAlpha = 1;
  pcbHill(g, 392, 6, '#7bbb78', 2); pcbHill(g, 428, 5, '#69a966', 5);
};
PC_PLAY[10] = {
  word: '톡!', ask: '곰은 참아!', hint: { k: 'tap', x: 195, y: 318 }, begin: 'tap',
  bg: ['#bfe7d6', '#69a966', 400],
  win: '다 왔다. 자리가 없다.', ng: '너는 안 불렀는데.',
  make(lv, fast) {
    // 얼굴이 보이는 시간은 fast로 줄어든다(1.1 → 0.8초). 올라오는 시간은 "보고 나서 움직일 틈 0.7초"가 남게 줄인다
    const vis = Math.max(0.8, 1.1 - (fast - 1) * 0.6), rise = clamp(vis - 0.75, 0.05, 0.3), N = [5, 5, 6, 6][lv], bears = [1, 2, 2, 2][lv], racs = [0, 0, 1, 2][lv], MERCY = lv < 3 ? 1 : 0, seq = [];   // 가장 어려운 단계는 놓친 것을 봐주지 않는다
     let last = -1;
    const kinds = [...Array(bears).fill(2), ...Array(racs).fill(3)]; while (kinds.length < N) kinds.push(kinds.length % 2);
    for (const k of pcbShuffle(kinds)) { let b; do b = Math.floor(Math.random() * 3); while (b === last); last = b; seq.push({ k, b, u: 0, res: 0 }); }
    const FX = [], hops = [], bench = []; let i = -1, gap = 0.45 / fast, miss = 0, say = 0, lt = -1, wave = 0, mood = 1, cur = null, bad = null, gone = null, tt = 0;
    const o = {
      T: 16, late: false, done: null,
      update(dt) {
        tt += dt; pcbStep(FX, dt); say = Math.max(0, say - dt); wave = Math.max(0, wave - dt);
        for (const h of hops) h.t = Math.min(1, h.t + dt / 0.5);
        if (o.done !== null) { lt += dt; return; }
        if (cur) {
          cur.u += dt;
          if (cur.res === 0 && cur.u > vis) { cur.res = 3; if (cur.k !== 2 && ++miss > MERCY) { o.done = false; mood = 3; lt = 0; gone = { k: cur.k, b: cur.b }; beep(200, 0.3, 'sine', 0.1, 0.6); return; } }
          if (cur.u >= cur.end) { cur = null; gap = 0.25 / fast; }
        } else if (i >= N - 1) {
          if (!hops.some(h => h.t < 1)) { o.done = true; lt = 0; bench.forEach((k, n) => pcbSpark(FX, 150 + n * 52, 480, 3, ['#fff27a', '#ff8fab'], 120, 0.9, 1)); beep(880, 0.2, 'triangle', 0.12, 1.5); buzz(30); }
        } else if ((gap -= dt) <= 0) { cur = seq[++i]; cur.end = vis + 0.05; }
      },
      down(x, y) {
        if (o.done !== null) return; const c = cur;
        const hit = c && c.res === 0 && c.u > 0.05 && c.u < vis && Math.abs(x - PCB_BX[c.b][0]) < 62 && y > PCB_BX[c.b][1] - 130 && y < PCB_BX[c.b][1] + 14;
        pcbRing(FX, x, y, '#fff'); wave = 0.5; say = 0.7; beep(520, 0.08, 'triangle', 0.1);
        if (!hit) return;
        c.res = 1; c.end = c.u + 0.15; if (c.k === 2) { o.done = false; lt = 0; bad = c; shake(8); buzz(40); beep(110, 0.3, 'sawtooth', 0.14); mood = 3; return; }
        hops.push({ k: c.k, t: 0, x0: PCB_BX[c.b][0], y0: PCB_BX[c.b][1] - 56, to: bench.length }); bench.push(c.k); pcbSpark(FX, PCB_BX[c.b][0], PCB_BX[c.b][1] - 56, 6, ['#fff27a', '#ffb3d1'], 150, 0.5, 1); beep(780, 0.1, 'triangle', 0.12, 1.4); buzz(15);
      },
      move() {}, up() {},
      draw(g) {
        pcbForest(g, tt);
        pcbMush(g, 330, 474, 1.5, '#e0564a', 1); pcbMush(g, 358, 490, 1, '#ff9d7a', 4); pcbMush(g, 24, 440, 1.2, '#e0564a', 7);
        for (let b = 0; b < 3; b++) {
          const [bx, by] = PCB_BX[b];
          if (cur && cur.b === b && cur.res !== 1 && !(bad && bad === cur)) {
            const e = pcbE(pcbU(0, rise, cur.u)) * (1 - pcbU(vis - 0.1, vis, cur.u)); const hy = by + 16 - 76 * e;
            pcbAnimal(g, cur.k, bx + (cur.u > 0.35 ? Math.sin(cur.u * 14) * 1.5 : 0), hy, 1, cur.u > 0.5 && cur.k < 2 ? 1 : 0);
          } else if (cur && cur.b === b && cur.res === 1 && cur.u < 0.2 && cur.k !== 2) pcbAnimal(g, cur.k, bx, by - 60, 1, 1);
          // 놓쳐서 졌을 때: 놓친 동물이 "안 불러?" 하고 가고, 그 자리에 곰이 앉는다
          if (gone && gone.b === b && lt >= 0 && lt < 0.45) pcbAnimal(g, gone.k, bx, by - 60, 1, 0);
          else if (gone && gone.b === b && lt >= 0.45 && lt < 0.8) pcbAnimal(g, gone.k, bx - (lt - 0.45) * 520, by - 60 + Math.abs(Math.sin((lt - 0.45) * 20)) * -20, 1, 0);
          pcbBush(g, bx, by, 1, b * 9, false);
          if (gone && gone.b === b && lt >= 0.4) { const e2 = pcbE(pcbU(0.4, 0.7, lt)); pcbAnimal(g, 2, bx, by - 70 * e2 + 20, 0.4 + 0.8 * e2, 1); if (lt > 0.7) pcbWord(g, '쿵!', bx, by - 110, 40, '#ffd23e', -0.15); }
        }
        if (gone && lt >= 0 && lt < 0.5) dcSay(g, '안 불러?', PCB_BX[gone.b][0], PCB_BX[gone.b][1] - 128, 24, PCB_BX[gone.b][0], PCB_BX[gone.b][1] - 96);
        inkLine(g, inkBox(108, 530, 270, 18), 5, '#b9814a', PCB_INK, 2.4); inkLine(g, inkBox(108, 530, 270, 5), 6, '#d6a266', null, 0);
        bench.forEach((k, n) => { const h = hops[n]; if (h.t >= 1) pcbAnimal(g, k, 150 + n * 52, 512 + (o.done === true ? -Math.abs(Math.sin(tt * 9 + n)) * 12 : 0), 0.6, 1); });
        for (const h of hops) if (h.t < 1) { const e = pcbE(h.t); pcbAnimal(g, h.k, h.x0 + (150 + h.to * 52 - h.x0) * e, h.y0 + (512 - h.y0) * e - Math.sin(e * Math.PI) * 90, 1 - 0.4 * e, 1); }
        const e = lt >= 0 && bad ? pcbE(pcbU(0, 0.35, lt)) : 0, up = o.done === true ? -Math.abs(Math.sin(tt * 8)) * 14 : 0;
        g.save(); g.translate(64 - e * 40, 540 + up); g.rotate(-e * 0.7); g.scale(1.45, 1.45 * (1 - e * 0.35));
        dcDoll(g, dcKid(CAST[10]), { f: bad ? 5 : mood === 3 ? 3 : wave > 0 || o.done === true ? 7 : 1, R: [2.5 + (wave > 0 ? 0 : 0.2), 2.9 + (wave > 0 ? Math.sin(tt * 26) * 0.4 : 0)], L: [-0.3, -0.1], sweat: bad ? tt : undefined, wow: bad ? 1 : undefined }); g.restore();
        if (say > 0 && !bad && !gone) dcSay(g, '이리 와~', 150, 424, 22, 98, 462);
        if (lt >= 0 && bad) { const s = 1 + 2.5 * e; pcbAnimal(g, 2, PCB_BX[bad.b][0] + (112 - PCB_BX[bad.b][0]) * e, PCB_BX[bad.b][1] - 56 + (440 - PCB_BX[bad.b][1] + 56) * e, s, 1); if (lt > 0.2) pcbWord(g, '쿵!', 250, 330, 44, '#ffd23e', -0.2); if (lt > 0.55) dcSay(g, '곰은 안 불렀는데', 250, 250, 24, 200, 320); }
        pcbFx(g, FX);
      },
      test: { view: () => ({ a: cur && cur.res === 0 && cur.u > 0.05 && cur.u < vis ? { id: i, k: cur.u >= rise ? cur.k : -1, x: PCB_BX[cur.b][0], y: PCB_BX[cur.b][1] - 56, u: cur.u } : null }) },
    };
    return o;
  },
  still(g, won) {
    pcbForest(g, 0); g.save(); g.beginPath(); g.rect(0, 0, 390, 390); g.clip();
    if (won) {
      // 한 줄 통나무 벤치에 빽빽하다. 이리와가 가운데서 껴안고 있다
      inkLine(g, inkBox(14, 318, 362, 30), 5, '#b9814a', PCB_INK, 2.6); inkLine(g, inkBox(14, 318, 362, 8), 6, '#d6a266', null, 0);
      pcbKid(g, 10, 195, 330, 1.75, { f: 7, L: [-1.9, -1.6], R: [1.9, 1.6], y: 8 });
      for (const [k, x, y, s, l] of [[1, 82, 296, 1.2, 1], [0, 300, 292, 1.2, 1], [3, 128, 214, 0.95, 1], [1, 262, 208, 0.95, 1], [0, 195, 142, 0.9, 1], [3, 336, 318, 0.8, 1], [0, 44, 322, 0.8, 1]]) pcbAnimal(g, k, x, y, s, l);
      pcbMush(g, 28, 384, 1.3, '#e0564a', 2); pcbMush(g, 356, 386, 1.1, '#ff9d7a', 5);
      for (const [x, y] of [[160, 60], [250, 80], [112, 96], [300, 140]]) { g.globalAlpha = 0.9; inkLine(g, dcStar(x, y, 8), x, '#fff27a', PCB_INK, 1.4); } g.globalAlpha = 1;
    } else {
      // 곰의 얼굴이 가득. 이리와는 구석에 눌려 있다
      pcbAnimal(g, 2, 240, 200, 4.6, 1);
      inkLine(g, inkRound(54, 330, 48, 14, 46), 3, '#ffe8c4', null, 0);
      pcbKid(g, 10, 52, 392, 1.5, { f: 5, up: [0, 0], L: [-0.5, -0.4], R: [-1.0, -0.8], sweat: 1.2, wow: 1 }, -0.25);
      pcbWord(g, '곰', 330, 380, 40, '#ffd23e', 0.12);
    }
    g.restore();
  },
};

// ── 7 나또박: 모자에 떨어지는 도토리를 세어 맞는 숫자를 고른다 ──
function pcbAcorn(g, x, y, s, r) {
  g.save(); g.translate(x, y); g.rotate(r || 0); g.scale(s, s);
  inkLine(g, inkRound(0, 3, 8, 10, 10), 1, '#d79a4e', PCB_INK, 1.8); inkLine(g, [[-9, -1], [-8, -8], [0, -12], [8, -8], [9, -1]], 2, '#8a5a38', PCB_INK, 1.8); inkLine(g, [[0, -12], [1, -17]], 3, null, PCB_INK, 2.4, true); g.restore();
}
// 다람쥐 한 마리. dir은 보는 쪽(-1 왼쪽), carry면 도토리를 안고 있다
function pcbSquirrel(g, x, y, s, dir, carry, look) {
  g.save(); g.translate(x, y); g.scale(dir * s, s);
  inkLine(g, inkRound(-2, 30, 20, 12, 24), 4, '#d79a4e', PCB_INK, 2.2); inkLine(g, inkRound(2, 34, 11, 8, 16), 5, '#f8e5c0', null, 0);
  for (const d of [-1, 1]) inkLine(g, inkRound(d * 11, 54, 8, 8, 5), 6 + d, '#b8742e', PCB_INK, 2);
  pcbAnimal(g, 0, 0, 0, 1, look); if (carry) pcbAcorn(g, 12, 30, 1.2, 0.3); g.restore();
}
function pcbHat(g, x, y, part, sq) {
  g.save(); g.translate(x, y + (sq || 0) * 6); g.scale(1 + (sq || 0) * 0.05, 1 - (sq || 0) * 0.1);
  if (part === 0) { inkLine(g, inkRound(0, 0, 96, 22, 24), 1, '#ecd08a', PCB_INK, 2.4); inkLine(g, inkRound(0, 1, 62, 18, 15), 2, '#5d3f2a', PCB_INK, 2); }
  else {
    g.beginPath(); g.ellipse(0, 0, 96, 24, 0, 0, 3.1416); g.ellipse(0, 0, 62, 15, 0, 3.1416, 0, true); g.closePath(); g.fillStyle = '#ecd08a'; g.fill(); g.strokeStyle = PCB_INK; g.lineWidth = 2.4; g.stroke();
    inkLine(g, [[-62, 8], [-54, 56], [54, 56], [62, 8]], 3, '#e3c27a', PCB_INK, 2.4); inkLine(g, [[-58, 34], [58, 34], [56, 46], [-56, 46]], 4, '#e5584a', PCB_INK, 2);
    g.strokeStyle = 'rgba(120,80,30,.35)'; g.lineWidth = 1.6; g.beginPath(); for (let i = -3; i <= 3; i++) { g.moveTo(i * 16, 12); g.lineTo(i * 14, 32); } g.stroke();
  }
  g.restore();
}
const pcbWood = g => {   // 숲 속 햇살 아래의 풀밭
  pcbSky(g, '#cdeccf', '#5f9d62'); pcbHill(g, 372, 7, '#86c47c', 3); pcbHill(g, 440, 6, '#6aa966', 6);
};
PC_PLAY[7] = {
  word: '세어 봐!', ask: '몇 개 들어갔게?', hint: { k: 'tap', x: 215, y: 250 }, begin: 'tap',
  bg: ['#cdeccf', '#5f9d62', 400],
  win: '정확히 맞았다. 두 번 셌다.', ng: '다람쥐도 세어 버렸다.',
  make(lv, fast) {
    // 도토리는 4~6개로 시작해 어려울수록 늘고, 다람쥐는 처음부터 한 번 훔쳐 간다
    const n = [4 + Math.floor(Math.random() * 3), 5 + Math.floor(Math.random() * 3), 6 + Math.floor(Math.random() * 3), 8 + Math.floor(Math.random() * 3)][lv], iv = [0.62, 0.56, 0.5, 0.36][lv] / fast, fT = 0.48 / Math.sqrt(fast), steals = lv < 2 ? 1 : lv < 3 ? 2 : 3;
    const ev = []; let at = 0.5; const stealAfter = []; while (stealAfter.length < steals) { const a = 2 + Math.floor(Math.random() * (n - 3)); if (!stealAfter.includes(a)) stealAfter.push(a); }
    for (let i = 1; i <= n; i++) {
      ev.push({ k: 'plop', t: at + fT, t0: at, x: 215 + (hash(i * 7 + n) - 0.5) * 70 }); at += iv;
      if (stealAfter.includes(i)) { ev.push({ k: 'steal', t: at + 0.25 + 0.55, t0: at + 0.25 }); at += 1.25 / Math.sqrt(fast); }
    }
    const ans = n - steals, pickAt = at + 0.35, PICK = 3.0, FX = [], ACS = [], log = [];
    let tt = 0, plops = 0, taken = 0, sq = 0, pick = -1, chosen = -1, lt = -1, nod = 0, lock = 0, strays = 0;
    const c = [ans]; for (const d of pcbShuffle([-1, 1, 2, -2])) { if (c.length < 3 && ans + d > 0 && !c.includes(ans + d)) c.push(ans + d); }
    pcbShuffle(c); const btn = c.map((v, i) => ({ v, x: 80 + i * 115, y: 440, w: 90, h: 80 }));
    const finish = ok => { o.done = ok; lt = 0; for (let i = 0; i < ans && i < 9; i++) ACS.push({ x: 232, y: 318, vx: 40 + hash(i * 3 + n) * 150, vy: -140 - hash(i * 5) * 160, r: hash(i) * 6, w: 0 }); };
    const o = {
      T: 15, late: false, done: null,
      clock: () => pick < 0 ? 1 : clamp(1 - pick / PICK, 0, 1),   // 고르는 동안 시계가 맞게 보이도록 남은 몫을 알려 준다
      update(dt) {
        tt += dt; pcbStep(FX, dt); sq = Math.max(0, sq - dt * 7); nod = Math.max(0, nod - dt * 6); lock = Math.max(0, lock - dt);
        for (const a of ACS) if (!a.rest) { a.vy += 900 * dt; a.x += a.vx * dt; a.y += a.vy * dt; a.r += a.vx * dt * 0.05; const g0 = 392 + hash(a.vx) * 36; if (a.y > g0) { a.y = g0; a.vy *= -0.4; a.vx *= 0.6; if (Math.abs(a.vy) < 40) { a.vy = 0; a.rest = 1; } } }
        if (o.done !== null) { lt += dt; return; }
        for (const e of ev) if (!e.hit && tt >= e.t) { e.hit = 1; log.push([tt, e.k === 'plop' ? 1 : -1]); if (e.k === 'plop') { plops++; sq = 1; nod = 1; pcbSpark(FX, e.x, 322, 3, ['#ecd08a', '#fff3c4'], 90, 0.35); beep(300, 0.07, 'triangle', 0.1); buzz(8); } else { taken++; sq = 1; pcbSpark(FX, 215, 318, 5, ['#d79a4e', '#fff'], 120, 0.4); beep(200, 0.1, 'square', 0.08, 2); } }
        if (pick < 0 && tt >= pickAt) { pick = 0; beep(660, 0.1, 'triangle', 0.1, 1.3); }
        if (pick >= 0) { pick += dt; if (chosen < 0 && pick > PICK) finish(false); }
      },
      down(x, y) {
        if (o.done !== null || pick < 0.25 || chosen >= 0 || lock > 0) return;   // 단추가 뜨는 0.25초, 헛짚은 뒤 0.45초(거듭 헛짚으면 늘어난다)는 받지 않는다(마구 두드려 맞히는 것을 막는다)
        const i = btn.findIndex(b => x > b.x - b.w / 2 - 12 && x < b.x + b.w / 2 + 12 && y > b.y - b.h / 2 - 12 && y < b.y + b.h / 2 + 12); if (i < 0) { lock = Math.min(1.3, 0.45 + 0.3 * strays++); pcbRing(FX, x, y, '#ff8a7a'); buzz(15); return; }
        chosen = i; finish(btn[i].v === ans); pcbSpark(FX, btn[i].x, btn[i].y - 40, 10, o.done ? ['#fff27a', '#8fd9a8', '#ffb3d1'] : ['#ff8a7a', '#fff'], 220, 0.7, o.done ? 1 : 0);
        if (o.done) { beep(880, 0.18, 'triangle', 0.13, 1.5); buzz(30); } else { shake(7); beep(150, 0.25, 'sawtooth', 0.12); buzz(60); }
      },
      move() {}, up() {},
      draw(g) {
        pcbWood(g);
        for (const [x, y, r, c] of [[-50, 0, 74, '#5da46a'], [40, 0, 74, '#5da46a'], [140, -14, 70, '#67ae72'], [250, -6, 76, '#5da46a'], [352, 4, 70, '#67ae72'], [440, -4, 76, '#5da46a']]) inkLine(g, inkRound(x, y, r, 14, r * 0.75), x, c, PCB_INK, 2.2);
        inkLine(g, [[300, -150], [330, 90], [352, 150], [362, 90], [350, -150]], 3, '#8a5a38', PCB_INK, 2.2);
        pcbMush(g, 332, 392, 1.6, '#e0564a', 3); pcbMush(g, 362, 410, 1, '#ff9d7a', 5); pcbMush(g, 18, 470, 1.3, '#ff9d7a', 8);
        const flip = o.done !== null ? pcbE(pcbU(0, 0.35, lt)) * 2.5 : 0, drop = () => { for (const e of ev) if (e.k === 'plop' && tt < e.t && tt > e.t0 - 0.2) { const u = clamp((tt - e.t0) / fT, 0, 1); pcbAcorn(g, e.x + Math.sin(u * 5) * 2, 56 + u * u * 268, 1.7, u * 4 - 0.5); } };
        g.save(); g.translate(215, 345); g.rotate(flip); g.translate(-215, -345);
        pcbHat(g, 215, 330, 0, sq); g.save(); g.beginPath(); g.rect(-200, -200, 800, 530 + sq * 4); g.clip(); g.restore();
        g.restore(); g.save(); g.beginPath(); g.rect(0, 0, 390, 332 + sq * 4); g.clip(); drop(); g.restore();
        g.save(); g.translate(215, 345); g.rotate(flip); g.translate(-215, -345); pcbHat(g, 215, 330, 1, sq); g.restore();
        for (const a of ACS) pcbAcorn(g, a.x, a.y, 1.5, a.r);
        for (const e of ev) if (e.k === 'steal' && tt > e.t0 - 0.05 && tt < e.t0 + 1.0) {
          const s = tt - e.t0, x = s < 0.4 ? 450 - 200 * pcbE(s / 0.4) : s < 0.6 ? 250 : 250 + 220 * pcbE(clamp((s - 0.6) / 0.4, 0, 1)), j = s > 0.15 && s < 0.4 ? -Math.abs(Math.sin(s * 14)) * 24 : 0;
          pcbSquirrel(g, x, 324 + j - (s > 0.35 && s < 0.65 ? 14 : 0), 1.15, s < 0.55 ? -1 : 1, s > 0.52); if (s < 0.65 && s > 0.35) pcbAcorn(g, 215, 330 - (s - 0.35) * 60, 1.5, 0.6);
        }
        const jump = o.done === true ? -Math.abs(Math.sin(lt * 9)) * 26 : 0;
        g.save(); g.translate(66, 404 + jump + nod * 4); g.scale(1.45, 1.45);
        dcDoll(g, dcKid(CAST[7]), { f: o.done === true ? 7 : o.done === false ? 5 : pick >= 0 ? 4 : 0, y: nod * 3, L: o.done === true ? [-2.6, -2.9] : [-0.5, -0.3], R: o.done === true ? [2.6, 2.9] : pick >= 0 ? [2.2, 2.6] : [0.7, 1.2 + nod], sweat: o.done === false ? tt : undefined }); g.restore();
        if (pick >= 0 && o.done === null) dcSay(g, '몇 개?', 150, 250, 26, 120, 300);
        if (pick >= 0) for (let i = 0; i < 3; i++) {
          const b = btn[i], u = pcbE(pcbU(0, 0.2, pick)), sel = chosen === i, win = sel && o.done, lose = sel && o.done === false, right = o.done === false && b.v === ans && Math.sin(lt * 22) > -0.3;   // 졌으면 맞는 칸이 초록으로 번쩍한다
          g.save(); g.globalAlpha = lock > 0 ? 0.45 : 1; g.translate(b.x + (lose ? Math.sin(lt * 50) * 5 : 0) + (lock > 0.3 ? Math.sin(tt * 70) * 3 : 0), b.y + 30 * (1 - u)); g.scale(u * (sel || right ? 1.08 : 1), u * (sel || right ? 1.08 : 1));
          inkLine(g, [[-b.w / 2, -b.h / 2 + 10], [-b.w / 2 + 10, -b.h / 2], [b.w / 2 - 10, -b.h / 2], [b.w / 2, -b.h / 2 + 10], [b.w / 2, b.h / 2 - 10], [b.w / 2 - 10, b.h / 2], [-b.w / 2 + 10, b.h / 2], [-b.w / 2, b.h / 2 - 10]], 20 + i, win || right ? '#6fe08f' : lose ? '#ff8a7a' : '#fff6d9', PCB_INK, 3);
          g.font = '700 62px Gaegu,sans-serif'; g.textAlign = 'center'; g.fillStyle = PCB_INK; g.fillText(b.v, 0, 20); g.restore(); g.globalAlpha = 1;
        }
        if (o.done === false && lt > 0.3) pcbWord(g, '이게 정답!', 195, 360, 34, '#8fe0a8', -0.05);
        pcbFx(g, FX);
      },
      test: { view: () => ({ ph: pick < 0 ? 'drop' : 'pick', n: plops - taken, log: log.slice(), btn: pick > 0.25 && chosen < 0 ? btn.map(b => ({ v: b.v, x: b.x, y: b.y })) : null }) },
    };
    return o;
  },
  still(g, won) {
    pcbSky(g, '#cdeccf', '#5f9d62', 390); pcbHill(g, 250, 6, '#86c47c', 3);
    if (won) {
      // 정면. 도토리를 한 줄로 가지런히 놓고 손가락으로 센다
      pcbHill(g, 300, 4, '#6aa966', 5); for (let i = 0; i < 6; i++) pcbAcorn(g, 70 + i * 50, 372, 1.9, 0);
      pcbKid(g, 7, 195, 352, 2.05, { f: 7, R: [2.7, 3.0], L: [-0.4, -0.3] });
      g.save(); g.translate(300, 86); g.scale(0.62, 0.62); pcbHat(g, 0, 0, 0, 0); for (let i = 0; i < 5; i++) pcbAcorn(g, -50 + i * 25, -14, 1.7, i); pcbHat(g, 0, 0, 1, 0); g.restore();
      inkLine(g, [[44, 98], [66, 126], [112, 66]], 9, null, '#2fa85a', 9, true); inkLine(g, [[44, 98], [66, 126], [112, 66]], 10, null, '#8fe0a8', 5, true);
    } else {
      // 위에서 내려다본 모자. 다람쥐가 안에서 올려다본다
      inkLine(g, inkRound(195, 215, 176, 24, 170), 1, '#ecd08a', PCB_INK, 3); inkLine(g, inkRound(195, 218, 120, 20, 112), 2, '#5d3f2a', PCB_INK, 2.6);
      g.strokeStyle = 'rgba(120,80,30,.3)'; g.lineWidth = 3; for (const r of [145, 160]) { g.beginPath(); g.ellipse(195, 215, r, r * 0.97, 0, 0, 7); g.stroke(); }
      for (const [x, y, r] of [[120, 250, 0.4], [270, 260, 2.2], [150, 300, 1.3], [250, 160, 3], [130, 190, 5], [230, 310, 0.8]]) pcbAcorn(g, x, y, 2.2, r);
      pcbAnimal(g, 0, 195, 232, 2.3, 2); inkDots(g, [[150, 252], [240, 252]], 9, 'rgba(255,110,130,.45)');
      pcbKid(g, 7, 72, 392, 1.3, { f: 5, R: [2.4, 2.9], sweat: 1 }, -0.1); pcbWord(g, '9?', 86, 120, 44, '#ffd23e', -0.2);
    }
  },
};

// ── 12 구르미: 하늘의 구름이 왼쪽 위 그림과 같아지는 때에 누른다 ──
const pcbRR = (x, y, w, h, r) => { const P = []; for (const [cx, cy, a] of [[x + w - r, y + r, -1.5708], [x + w - r, y + h - r, 0], [x + r, y + h - r, 1.5708], [x + r, y + r, 3.1416]]) for (let i = 0; i <= 4; i++) { const t = a + i * 0.3927; P.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); } return P; };
const pcbOv = (x, y, a, b) => inkRound(x, y, a, 22, b);
// 구름 여섯 모양: p는 윤곽을 이루는 조각들, d는 안쪽 무늬. 조각들을 한 덩이로 합쳐 테두리를 두른다
const PCB_SH = [
  { p: [pcbRR(-100, -48, 200, 86, 20), pcbOv(-62, -50, 18, 12), pcbOv(0, -58, 22, 14), pcbOv(62, -50, 18, 12), pcbOv(-58, 42, 24, 24), pcbOv(58, 42, 24, 24)], d(g, c) {   // 버스
    for (let i = 0; i < 4; i++) inkLine(g, pcbRR(-88 + i * 43, -36, 34, 26, 6), i, '#cfe6fb', c, 2.4); inkLine(g, [[-100, 14], [100, 14]], 5, null, c, 2.4, true); inkLine(g, [[52, -36], [52, 30]], 6, null, c, 2.2, true);
    for (const x of [-58, 58]) { inkLine(g, pcbOv(x, 42, 13, 13), x, '#aebfdc', c, 2.4); inkDots(g, [[x, 42]], 4, '#fff'); } inkDots(g, [[90, 4]], 5, '#ffe27a'); } },
  { p: [pcbOv(-10, 0, 72, 44), [[56, -4], [104, -44], [92, 0], [104, 44], [56, 4]], [[-34, -38], [-8, -72], [22, -40]], [[-14, 38], [6, 60], [26, 38]]], d(g, c) {   // 물고기
    inkDots(g, [[-46, -10]], 8, '#fff'); inkDots(g, [[-48, -10]], 3.6, c); inkLine(g, [[-26, -26], [-16, 0], [-26, 26]], 1, null, c, 2.6, true); inkLine(g, [[-84, 8], [-70, 14], [-60, 8]], 2, null, c, 2.4, true);
    for (const [x, y] of [[8, -10], [26, 6], [6, 14], [30, -18]]) inkLine(g, [[x - 7, y - 4], [x, y + 4], [x + 7, y - 4]], x, null, '#aebfdc', 2.2, true); } },
  { p: [[[-98, 30], [-100, -50], [-62, -60], [-40, -48], [-26, -14], [24, -6], [72, 6], [102, 22], [104, 30]], pcbRR(-104, 26, 210, 26, 13)], d(g, c) {   // 신발
    for (let i = 0; i < 3; i++) inkLine(g, [[-16 + i * 22, -11 + i * 2.5], [-8 + i * 22, 8 + i * 2]], i, null, c, 3, true); inkLine(g, [[-104, 40], [106, 40]], 4, null, '#aebfdc', 2.4, true); inkLine(g, [[60, 8], [70, 28]], 5, null, c, 2.4, true);
    inkLine(g, dcStar(-62, -10, 12), 6, '#ffe27a', c, 2); inkLine(g, [[-100, -10], [-70, -22], [-40, -48]], 7, null, '#aebfdc', 2.2, true); } },
  { p: [[[-94, 50], [-99, 12], [-84, -24], [-52, -48], [-16, -58], [0, -62], [16, -58], [52, -48], [84, -24], [99, 12], [94, 50]], pcbOv(0, -64, 11, 9)], d(g, c) {   // 찐빵: 위는 꼭지로 모이고 아래는 평평하다
    for (const x of [-50, -26, 0, 26, 50]) inkLine(g, [[x * 0.15, -60], [x * 0.55, -44], [x * 0.9, -22]], x, null, c, 2.6, true); inkLine(g, [[-94, 38], [94, 38]], 9, null, '#aebfdc', 2.4, true);
    for (const [x, y, k] of [[-38, -88, 1], [4, -96, -1], [40, -86, 1]]) inkLine(g, [[x, y], [x + 8 * k, y - 10], [x - 2 * k, y - 20], [x + 8 * k, y - 30]], x, null, '#aebfdc', 3, true); } },
  { p: [pcbOv(12, 26, 70, 40), [[66, 14], [112, -14], [96, 34]], pcbOv(-46, -28, 32, 28), [[-72, -34], [-110, -26], [-72, -14]]], d(g, c) {   // 오리
    inkLine(g, [[-74, -34], [-108, -26], [-74, -14]], 1, '#ffc060', c, 2.4); inkDots(g, [[-56, -36]], 4.6, c); inkLine(g, [[-12, 14], [14, 4], [46, 20], [26, 38]], 2, null, '#aebfdc', 2.4, true);
    for (const [x, y] of [[-70, 82], [-20, 86], [30, 82]]) inkLine(g, [[x - 20, y], [x - 10, y - 5], [x, y], [x + 10, y - 5], [x + 20, y]], x, null, '#aebfdc', 2.6, true); } },
  { p: [(() => { const P = []; for (let i = 0; i <= 12; i++) { const a = 3.1416 + i * 0.2618; P.push([Math.cos(a) * 100, -8 + Math.sin(a) * 72]); } for (let j = 0; j < 4; j++) for (let i = 0; i <= 5; i++) { const t = i * 0.6283; P.push([75 - j * 50 + Math.cos(t) * 25, -8 + Math.sin(t) * 14]); } return P; })(), [[-6, -6], [6, -6], [6, 52], [14, 60], [24, 54], [34, 58], [26, 76], [8, 78], [-6, 60]]], d(g, c) {   // 우산
    for (const x of [-50, 0, 50]) inkLine(g, [[0, -78], [x * 0.9, -40], [x, -8]], x, null, c, 2.4, true); inkLine(g, [[0, -78], [0, -88]], 9, null, c, 4, true); } },
];
function pcbCloud(g, k, x, y, s, tint, sx, sy) {
  const S = PCB_SH[k], line = tint ? tint[0] : '#7d95c4', fill = tint ? tint[1] : '#ffffff';
  g.save(); g.translate(x, y); g.scale(s * (sx || 1), s * (sy || 1)); g.lineJoin = g.lineCap = 'round';
  const path = P => { g.beginPath(); P.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); };
  g.strokeStyle = line; g.lineWidth = 8 / Math.max(0.5, s * 0.7 + 0.3); for (const P of S.p) { path(P); g.stroke(); }
  g.fillStyle = fill; for (const P of S.p) { path(P); g.fill(); }
  g.save(); g.lineWidth = 0; g.fillStyle = 'rgba(160,185,225,.35)'; g.beginPath(); g.rect(-120, 22, 240, 70); g.clip(); for (const P of S.p) { path(P); g.fill(); } g.restore();   // 아랫배의 그늘
  S.d(g, line); g.restore();
}
// 숲 가지 사이로 올려다본 하늘
function pcbLookUp(g, t) {
  pcbSky(g, '#6ebfea', '#e2f4ff'); for (const [x, y, r] of [[390, 0, 96], [330, -14, 80], [390, 80, 60]]) inkLine(g, inkRound(x, y, r, 14), x + y, '#4f9d5c', PCB_INK, 2.4);
  for (const [x, y] of [[300, 30], [356, 70]]) inkLine(g, inkRound(x, y, 16, 9), x, '#62b66e', PCB_INK, 1.6);
  inkLine(g, [[340, 66], [348, 58], [356, 66]], 3, null, PCB_INK, 2, true); inkDots(g, [[352, 62]], 2.4, '#e0564a');   // 잎 위의 무당벌레
  for (const [x, y, s] of [[300, 120, 0], [330, 100, 1]]) { const w = Math.sin(t * 6 + s) * 3; inkLine(g, [[x - 9, y + w], [x - 4, y - 4], [x, y + 1], [x + 4, y - 4], [x + 9, y + w]], x, null, '#4a4a6a', 2, true); }   // 새
  pcbHill(g, 478, 6, '#6aae68', 4); pcbHill(g, 512, 5, '#5aa35e', 7);
  pcbMush(g, 40, 548, 1.5, '#e0564a', 4); pcbMush(g, 352, 552, 1.2, '#ff9d7a', 9);
}
const pcbBlades = (g, y0, k) => { g.strokeStyle = k ? '#3f7d44' : '#4a8a4e'; g.lineWidth = k ? 4 : 3; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 26; i++) { const x = i * 15.5 + hash(i + k) * 8, h = (k ? 14 : 16) + hash(i * 3) * 22; g.moveTo(x, y0 + 100); g.quadraticCurveTo(x + (i % 2 ? 6 : -6), y0 + 60 - h * 0.5, x + (i % 3 - 1) * 9, y0 + 56 - h); } g.stroke(); };
PC_PLAY[12] = {
  word: '기다려… 톡!', ask: '같은 구름이면!', hint: { k: 'tap', x: 195, y: 215 }, begin: 'tap',
  bg: ['#6ebfea', '#5aa35e', 400],
  win: '저 구름은 버스다.', ng: '저 구름은 방귀였다.',
  make(lv, fast) {
    const target = lv === 0 ? 0 : Math.floor(Math.random() * 6), dec = pcbShuffle([0, 1, 2, 3, 4, 5].filter(k => k !== target)).slice(0, [3, 4, 5, 5][lv]), L = (lv > 2 ? dec.push(dec[2]) : 0, dec.length + (lv > 2 ? 1 : 2));   // 정류장(lv 0)에서는 늘 버스를 찾는다. 가장 어려운 단계는 헛모양 하나가 두 번 나온다
    const p1 = 2 + Math.floor(Math.random() * (L - (lv > 2 ? 2 : 4))), p2 = lv > 2 ? -1 : p1 + 2 + Math.floor(Math.random() * (L - p1 - 2)), seq = []; let d = 0;   // 가장 어려운 단계는 찾는 모양이 한 번만 나온다
    for (let i = 0; i < L; i++) seq.push(i === p1 || i === p2 ? target : dec[d++]);
    const STEP = Math.max(0.7, 0.95 - (fast - 1) * 0.5), T0 = 0.25, FX = [] /* 한 모양이 머무는 시간: fast 1.5면 0.70초 */; let frozen = 0, tt = 0, last = -1, since = 0, lt = -1, how = 0, prevS = -1, prevAt = -9, blink = 0, found = false;
    const cur = () => { const i = Math.floor((tt - T0) / STEP); return i < 0 ? -1 : i; };
    const o = {
      T: 16, late: false, done: null,
      update(dt) {
        tt += dt; pcbStep(FX, dt); const i = cur();
        if (o.done !== null) { lt += dt; return; }
        if (i !== last) { prevS = last >= 0 ? seq[last] : -1; prevAt = tt; last = i; if (i >= seq.length) { o.done = false; lt = 0; how = 2; frozen = seq[seq.length - 1]; return; } if (i >= 0) { since = 0; pcbSpark(FX, 195 + (lv > 1 ? Math.sin(tt) * 18 : 0), 205, 6, ['#fff', '#cfe6fb'], 150, 0.5); beep(400 + i * 40, 0.06, 'sine', 0.08, 1.2); } }
        since = tt - (T0 + Math.max(0, i) * STEP);
      },
      down(x, y) {
        if (o.done !== null) return; const i = cur(); pcbRing(FX, x, y, '#fff'); if (i < 0 || i >= seq.length) return;
        const ok = seq[i] === target || (prevS === target && tt - prevAt < 0.1);
        o.done = ok; lt = 0; how = ok ? 1 : 3; frozen = seq[i]; if (ok) { pcbSpark(FX, 195, 205, 14, ['#fff27a', '#fff', '#ffb3d1'], 260, 0.8, 1); beep(880, 0.2, 'triangle', 0.13, 1.5); buzz(30); } else { pcbSpark(FX, 195, 215, 10, ['#cfe08a', '#e8f3c4'], 200, 0.7); shake(7); beep(110, 0.35, 'sawtooth', 0.12, 0.6); buzz(60); }
      },
      move() {}, up() {},
      draw(g) {
        const i = cur(), t = tt; pcbLookUp(g, t);
        // 생각 풍선: 찾는 모양
        inkDots(g, [[96, 128], [110, 146]], 4, '#fffbe8'); const bl = o.done === false ? 1 + Math.sin(lt * 20) * 0.08 : 1; g.save(); g.translate(64, 70); g.scale(bl, bl); inkLine(g, inkRound(0, 0, 54, 14, 48), 3, o.done === false ? '#ffd0d0' : '#fffbe8', PCB_INK, 2.6); pcbCloud(g, target, 0, 4, 0.3, null); g.restore();
        const drift = lv > 1 ? Math.sin(t * 0.9) * 22 : 0, bob = lv > 1 ? Math.sin(t * 1.3) * 9 : 0, pop = 1 + 0.13 * Math.exp(-since * 12) * Math.cos(since * 26), x = 200 + drift, y = 215 + bob;
        if (o.done === null) { if (i >= 0 && i < seq.length) pcbCloud(g, seq[i], x, y, 1.42 * pop, null, 1, 1 / pop * 1.0 + 0 * pop); }
        else if (o.done) { pcbCloud(g, target, x, y - pcbE(pcbU(0, 0.4, lt)) * 14, 1.42 + Math.sin(lt * 12) * 0.03, ['#e3a21a', '#fff8d0']); }
        else if (how === 3) { const e = pcbE(pcbU(0, 0.35, lt)); pcbCloud(g, frozen, x + e * 50, y - e * 30, 1.42 + e * 0.5, ['#8aab4a', '#e8f3c4'], 1 + e * 0.4, 1 - e * 0.25); if (lt > 0.4) pcbWord(g, '아니야!', 100, 150, 36, '#ffb0b0', -0.1); }
        else { const e = pcbE(pcbU(0.1, 0.9, lt)); g.globalAlpha = 1 - e * 0.6; pcbCloud(g, frozen, x + e * 230, y - e * 40, 1.42, null); g.globalAlpha = 1; pcbWord(g, '놓쳤다…', 200, 360, 40, '#fff', 0.05); }
        // 구르미: 풀밭에 누워 올려다본다
        const win = o.done === true, lose = o.done === false;
        pcbBlades(g, 452, 0); castHead(g, CAST[12], 195, 506, 2.2, win ? 7 : lose ? (how === 3 ? 6 : 2) : 1); pcbBlades(g, 498, 1);
        if (win) { inkLine(g, [[290, 540], [300, 480]], 4, null, PCB_INK, 17, true); inkLine(g, [[290, 540], [300, 480]], 5, null, '#bfe3f7', 12, true); inkLine(g, inkRound(300, 470, 12, 9), 3, '#ffdfc0', PCB_INK, 2.4); inkLine(g, [[300, 462], [298, 424]], 6, null, PCB_INK, 9, true); inkLine(g, [[300, 462], [298, 424]], 7, null, '#ffdfc0', 5, true); }
        if (lose) { pcbWord(g, how === 3 && lt > 0.05 ? '뿡!' : '', 130, 380, 54, '#d8e88a', -0.2); if (how === 3) inkLine(g, inkRound(204, 512, 14, 9, 11), 3, '#ffdfc0', PCB_INK, 2.4); }
        pcbFx(g, FX);
      },
      test: { view: () => { const i = cur(); return { s: i >= 0 && i < seq.length ? seq[i] : -1, target, since }; } },
    };
    return o;
  },
  still(g, won) {
    if (won) {
      // 멀리서: 풀밭의 작은 아이와 하늘 가득한 버스 구름
      pcbSky(g, '#6ebfea', '#e2f4ff', 390); pcbHill(g, 316, 5, '#6aae68', 4); pcbHill(g, 350, 4, '#5aa35e', 7);
      pcbCloud(g, 0, 195, 138, 1.5, null); for (const [x, y, r] of [[60, 270, 1], [340, 268, 2]]) pcbMush(g, x, y + 60, 1.2, '#e0564a', r);
      pcbKid(g, 12, 96, 356, 1.6, { f: 7, L: [-0.3, -0.2], R: [2.9, 3.0] }, 1.35);   // 누워서 손가락으로 가리킨다
      inkLine(g, [[300, 40], [316, 32], [332, 40]], 3, null, PCB_INK, 2, true); inkLine(g, [[50, 40], [60, 32], [70, 40]], 4, null, PCB_INK, 2, true);
    } else {
      // 코앞에서: 코를 막은 구르미와 방귀 구름
      pcbSky(g, '#9fd8ee', '#e2f4ff', 390);
      pcbCloud(g, 3, 98, 90, 0.9, ['#8aab4a', '#eaf4c8'], 1, 0.9); for (const [x, y, r] of [[186, 120, 12], [230, 104, 8], [262, 140, 15], [300, 108, 7]]) inkLine(g, inkRound(x, y, r, 9), x, '#eaf4c8', '#8aab4a', 2.4);
      castHead(g, CAST[12], 195, 262, 5.4, 6); inkLine(g, [[392, 430], [300, 360], [236, 306]], 4, null, PCB_INK, 44, true); inkLine(g, [[392, 430], [300, 360], [236, 306]], 5, null, '#bfe3f7', 36, true); inkLine(g, inkRound(214, 292, 26, 14, 20), 6, '#ffdfc0', PCB_INK, 4); for (const dy of [-8, 0, 8]) inkLine(g, [[196, 292 + dy], [218, 288 + dy]], 7 + dy, null, 'rgba(120,70,50,.6)', 3, true);
      pcbWord(g, '뿌우웅~', 118, 232, 44, '#d8e88a', -0.18);
      for (const [x, y] of [[330, 330], [352, 300], [60, 330]]) pcbWord(g, '~', x, y, 40, '#d8e88a', 0.4);
    }
  },
};

// ── 15 차분해: 화면 가득한 얼굴. 코에 나비가 앉았고, 손을 떼고 버틴다 ──
function pcbButterfly(g, x, y, s, flap, c, rot) {
  g.save(); g.translate(x, y); g.rotate(rot || 0); g.scale(s, s); const w = 0.18 + 0.82 * Math.abs(flap);
  for (const d of [-1, 1]) {
    g.save(); g.scale(d * w, 1);
    inkLine(g, [[3, -4], [20, -26], [38, -22], [40, -4], [22, 2]], 1, c[0], PCB_INK, 2.2); inkLine(g, [[3, 2], [24, 6], [34, 22], [22, 30], [8, 14]], 2, c[1], PCB_INK, 2.2); inkDots(g, [[27, -12], [22, 16]], 4.4, '#fff'); g.restore();
  }
  inkLine(g, [[0, -14], [0, 18]], 3, null, PCB_INK, 5, true); inkLine(g, [[0, -14], [-6, -26]], 4, null, PCB_INK, 2, true); inkLine(g, [[0, -14], [6, -26]], 5, null, PCB_INK, 2, true); g.restore();
}
function pcbBee(g, x, y, s, t) {
  g.save(); g.translate(x, y); g.scale(s, s); const w = Math.sin(t * 60) * 0.4;
  for (const d of [-1, 1]) { g.save(); g.rotate(d * (0.7 + w)); inkLine(g, inkRound(0, -16, 8, 9, 15), 1, 'rgba(235,245,255,.9)', PCB_INK, 1.6); g.restore(); }
  inkLine(g, inkRound(0, 0, 18, 12, 13), 2, '#ffd23e', PCB_INK, 2.2); g.save(); g.beginPath(); g.ellipse(0, 0, 18, 13, 0, 0, 7); g.clip(); inkLine(g, inkBox(-14, -14, 7, 28), 3, '#2c2140', null, 0); inkLine(g, inkBox(0, -14, 7, 28), 4, '#2c2140', null, 0); g.restore();
  inkLine(g, [[18, 0], [28, 0], [18, 3]], 5, '#2c2140', PCB_INK, 1.4); inkDots(g, [[-10, -3], [-10, 4]], 2.6, '#fff'); inkDots(g, [[-11, -3], [-11, 4]], 1.2, PCB_INK); g.restore();
}
function pcbBurr(g, x, y, r, rot) {
  g.save(); g.translate(x, y); g.rotate(rot || 0); g.strokeStyle = PCB_INK; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath();
  for (let i = 0; i < 16; i++) { const a = i * 0.3927; g.moveTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8); g.lineTo(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35); } g.stroke();
  inkLine(g, inkRound(0, 0, r, 14), 1, '#8fb04c', PCB_INK, 2.4); inkDots(g, [[-r * 0.3, -r * 0.3]], r * 0.22, '#b6d070'); g.restore();
}
function pcbZ(g, x, y, t, c) { for (let i = 0; i < 3; i++) { const u = (t * 0.7 + i / 3) % 1; g.globalAlpha = 1 - u; pcbWord(g, i === 2 ? 'Z' : 'z', x + u * 40 + i * 6, y - u * 70, 26 + i * 10 + u * 8, c || '#fff', 0.2); } g.globalAlpha = 1; }
const pcbLeafBg = (g, t) => {
  pcbSky(g, '#c6e5b8', '#98c78e'); g.globalAlpha = 0.35; g.fillStyle = '#fff8c4'; for (const [x, y, r] of [[40, 60, 50], [350, 90, 60], [320, 460, 46], [60, 480, 56]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.globalAlpha = 1;
  for (const [x, y, a] of [[18, 20, 0.6], [372, 40, 2.4], [20, 520, -0.5], [372, 530, 3.6]]) { g.save(); g.translate(x, y); g.rotate(a); inkLine(g, [[0, 0], [20, -30], [60, -34], [78, 0], [60, 34], [20, 30]], x, '#6fb872', PCB_INK, 2.4); inkLine(g, [[0, 0], [70, 0]], y, null, 'rgba(44,33,64,.4)', 2, true); g.restore(); }
};
PC_PLAY[15] = {
  word: '가만히!', ask: '손 떼고 버텨!', hint: { k: 'off', x: 195, y: 470 }, begin: 'off',
  bg: ['#c6e5b8', '#98c78e', 400],
  win: '나비가 잠들었다.', ng: '움직였구나. 나는 안 움직였어.',
  make(lv, fast) {
    const T = [5, 6, 6, 7][lv], Te = T / fast, kinds = [['btn', 'bee'], ['bee', 'btn', 'burr'], ['bee', 'burr', 'btn', 'bal'], ['bee', 'burr', 'btn', 'bal', 'bee']][lv], n = kinds.length, step = n > 1 ? Math.max(0.5, (Te - 0.45 - 1.4) / (n - 1)) : 0;
    const LU = kinds.map((k, i) => ({ k, s: 0.45 + i * step, d: k === 'btn' ? 1.6 : 1.4 })), FX = [], Z = [1, 1, 1.1, 1.3][lv];   // 어려운 단계일수록 유혹이 크다
    let tt = 0, lt = -1, away = 0, burr = -1;
    const o = {
      T, late: true, done: null,
      update(dt) {
        tt += dt; pcbStep(FX, dt);
        if (o.done !== null) { lt += dt; if (o.done === false) { away += dt; if (burr < 0 && lt > 0.1) burr = 0; if (burr >= 0) burr += dt; } return; }
        if (tt >= Te) { o.done = true; lt = 0; pcbSpark(FX, 195, 270, 6, ['#fff27a', '#ffb3d1'], 120, 0.8, 1); }
      },
      down(x, y) { if (o.done !== null) return; o.done = false; lt = 0; pcbRing(FX, x, y, '#fff'); shake(6); buzz(50); beep(180, 0.2, 'sawtooth', 0.1, 0.6); pcbSpark(FX, 195, 272, 5, ['#ff9d2e', '#ffd23e'], 160, 0.5); },
      move() {}, up() {},
      draw(g) {
        const t = tt, face = o.done === true ? 2 : (t % 2.6 > 2.45 ? 6 : 0); pcbLeafBg(g, t);
        castHead(g, CAST[15], 195, 245, 8, face);
        // 코. 나비가 앉는 자리
        inkLine(g, inkRound(195, 286, 15, 10, 11), 7, '#f5c0a0', PCB_INK, 3.4); inkDots(g, [[188, 290], [202, 290]], 2.6, '#c8453a');
        const slow = pcbU(0, Te, t), flap = o.done === false ? Math.sin(t * 40) : o.done === true ? 0.08 : Math.sin(t * (9 - 6 * slow)) * (1 - 0.5 * slow);
        if (o.done !== false) pcbButterfly(g, 195, 262 + (o.done === true ? 8 : 0), 1.7, flap, ['#ff9d2e', '#ffd23e']);
        else { const u = clamp(away / 0.9, 0, 1); pcbButterfly(g, 195 + u * 180 + Math.sin(u * 12) * 14, 262 - pcbE(u) * 250, 1.7 - u, Math.sin(t * 40), ['#ff9d2e', '#ffd23e'], u * 0.8); }
        if (o.done === true) pcbZ(g, 250, 240, lt);
        for (const L of LU) {
          const p = (t - L.s) / L.d; if (p < 0 || p > 1 || o.done === true) continue;
          if (L.k === 'btn') { const r = (42 + 70 * pcbE(p)) * Z, by = 476 + Math.sin(t * 16) * 2; g.save(); g.translate(195, by); g.fillStyle = `rgba(255,226,80,${0.5 + 0.5 * Math.sin(t * 14)})`; g.beginPath(); g.arc(0, 0, r + 14, 0, 7); g.fill(); inkLine(g, inkRound(0, 0, r, 18), 1, '#d9363e', PCB_INK, 4); inkLine(g, inkRound(-r * 0.2, -r * 0.3, r * 0.5, 12, r * 0.32), 2, 'rgba(255,255,255,.35)', null, 0); g.restore(); pcbWord(g, '눌러!', 195, by + r * 0.16, 28 + r * 0.45, '#fff'); }
          else if (L.k === 'bee') { const a = (p - 0.4) * 11, bx = p < 0.4 ? 420 - 215 * pcbE(p / 0.4) : p < 0.75 ? 205 + Math.cos(a) * 62 : 205 + 220 * pcbE((p - 0.75) / 0.25), by = p < 0.4 ? 90 + 170 * pcbE(p / 0.4) : p < 0.75 ? 258 + Math.sin(a) * 40 : 258 - 150 * pcbE((p - 0.75) / 0.25); pcbBee(g, bx, by, 1.9 * Z, t); pcbWord(g, '윙~', bx + 34, by - 36, 24, '#ffe27a', 0.2); }
          else if (L.k === 'burr') { const f = p < 0.3 ? p / 0.3 : 1, y0 = -40 + 156 * f * f, bn = p > 0.3 ? Math.abs(Math.sin((p - 0.3) * 9)) * 70 * Math.max(0, 1 - (p - 0.3) * 1.6) : 0; pcbBurr(g, 232 + (p > 0.3 ? (p - 0.3) * 260 : 0), (p > 0.6 ? 116 + (p - 0.6) * 1100 : y0 - bn), 28 * Z, p * 12); }
          else { const bx = 62 + Math.sin(t * 3) * 14, by = 640 - 330 * pcbE(Math.min(1, p * 1.2)); g.strokeStyle = PCB_INK; g.lineWidth = 2; g.beginPath(); g.moveTo(bx, by + 52); g.quadraticCurveTo(bx + 10, by + 90, bx - 4, by + 130); g.stroke(); inkLine(g, inkRound(bx, by, 46 * Z, 16, 54 * Z), 1, '#ff7eb0', PCB_INK, 3.4); inkLine(g, inkRound(bx - 16, by - 18, 12, 8, 18), 2, 'rgba(255,255,255,.4)', null, 0); pcbWord(g, '톡!', bx, by + 12, 40); }
        }
        if (o.done === false && burr >= 0) { const f = Math.min(1, burr / 0.28), y = -40 + 150 * f * f - (burr > 0.28 ? Math.abs(Math.sin((burr - 0.28) * 14)) * 22 * Math.max(0, 1 - (burr - 0.28) * 3) : 0); pcbBurr(g, 195, y, 34, burr * 2); }
        pcbFx(g, FX);
      },
      test: { view: () => { let pull = 0; for (const L of LU) { const p = (tt - L.s) / L.d; if (p >= 0 && p <= 1 && o.done === null) pull += (L.k === 'btn' ? 0.4 + 0.6 * p : L.k === 'bee' ? 0.5 : L.k === 'burr' ? 0.4 : 0.6) * Z * Z; } return { t: tt, pull }; } },
    };
    return o;
  },
  still(g, won) {
    if (won) {
      // 얼굴 가득. 눈을 감았고 나비가 코 위에서 날개를 접고 잔다
      pcbSky(g, '#c6e5b8', '#98c78e', 390); castHead(g, CAST[15], 195, 215, 9, 2);
      inkLine(g, inkRound(195, 262, 17, 10, 12), 7, '#f5c0a0', PCB_INK, 3.6); inkDots(g, [[187, 266], [203, 266]], 2.8, '#c8453a'); pcbButterfly(g, 195, 238, 1.9, 0.12, ['#ff9d2e', '#ffd23e']);
      pcbZ(g, 262, 196, 0.3); inkLine(g, [[160, 360], [170, 372]], 3, '#8fd4ff', null, 0); inkLine(g, [[212, 278], [214, 290]], 4, null, 'rgba(120,70,60,.5)', 2, true);
    } else {
      // 멀리서 전신: 앉아 있는 차분해 하나만 멀쩡하고 온 세상이 난리다
      pcbSky(g, '#c6e5b8', '#98c78e', 390); pcbHill(g, 300, 5, '#7bbb78', 3);
      pcbKid(g, 15, 170, 340, 1.9, { f: 0, y: 6, L: [-0.25, -0.1], R: [0.25, 0.1], l: [-14, 0], m: [14, 0] });
      pcbBurr(g, 170, 60, 22, 0.5); pcbBee(g, 220, 160, 1.7, 0.4); pcbWord(g, '윙윙', 262, 132, 28, '#ffe27a', 0.2);
      for (let i = 0; i < 5; i++) inkDots(g, [[200 + i * 36, 150 - i * 24]], 3 + i * 0.4, 'rgba(255,255,255,.7)'); pcbButterfly(g, 340, 40, 1.5, 0.9, ['#ff9d2e', '#ffd23e'], 0.5);
      inkLine(g, inkRound(320, 330, 52, 16), 5, '#d9363e', PCB_INK, 3.6); inkLine(g, inkRound(320, 336, 52, 16, 36), 6, '#b02a30', null, 0); pcbWord(g, '눌러!', 320, 340, 32);
      pcbMush(g, 40, 370, 1.4, '#e0564a', 3);
    }
  },
};

// ── 별밤 바탕: 너무 어둡지 않게(낮의 버스에서도 보이게) 남보라 하늘 ──
function pcbNight(g, a, b, t, n, top, bot, h) { pcbSky(g, a, b, h, true); pcbSkyStars(g, t, n, top, bot); }
function pcbMoon(g, x, y, r) { inkLine(g, inkRound(x, y, r, 18), 1, '#fff3c4', PCB_INK, 2.4); inkDots(g, [[x - r * 0.3, y - r * 0.2], [x + r * 0.35, y + r * 0.25], [x + r * 0.1, y - r * 0.5]], r * 0.14, '#f0dc9a'); }

// ── 6 도레미: 개구리 넷이 차례로 볼을 부풀린다. 그 차례대로 누른다 ──
const PCB_FC = ['#6fd06a', '#6fb7f0', '#ff9ec2', '#ffd24f'], PCB_FX = [59, 152, 245, 338], PCB_FY = 352, PCB_FN = [262, 330, 392, 523];
function pcbFrog(g, x, y, s, c, puff, k, hop) {
  g.save(); g.translate(x, y - (hop || 0)); g.scale(s * (1 + puff * 0.06), s * (1 - puff * 0.05));
  for (const d of [-1, 1]) inkLine(g, inkRound(d * 30, 18, 9, 8, 6), 1 + d, c, PCB_INK, 2.2);
  inkLine(g, inkRound(0, 0, 38, 18, 27), 2, c, PCB_INK, 2.6); inkLine(g, inkRound(0, 8, 24, 12, 16), 3, 'rgba(255,255,255,.35)', null, 0);
  for (const d of [-1, 1]) { inkLine(g, inkRound(d * 18, -24, 12.5, 10), 4 + d, c, PCB_INK, 2.4); inkDots(g, [[d * 18, -25]], 8.4, '#fff'); inkDots(g, [[d * 18 + d * -1, -24]], 4.2, PCB_INK); inkDots(g, [[d * 18 - 2, -27]], 1.4, '#fff'); }
  const sac = puff; if (sac > 0.02) { inkLine(g, inkRound(0, 18 + sac * 8, 14 + sac * 26, 16, 9 + sac * 24), 5, 'rgba(255,255,255,.88)', PCB_INK, 2.6); inkDots(g, [[0, 18 + sac * 8]], 3 + sac * 4, c); }
  inkLine(g, [[-18, 6], [0, 10], [18, 6]], 6, null, PCB_INK, 2.2, true);
  if (k === 0) inkDots(g, [[-8, -8], [10, -4], [0, 2]], 2.4, 'rgba(44,33,64,.3)'); if (k === 1) inkLine(g, [[-12, -14], [12, -14]], 7, null, 'rgba(44,33,64,.35)', 3, true);
  if (k === 2) inkLine(g, [[-12, -34], [-8, -44], [0, -36], [8, -44], [12, -34]], 8, '#ffd23e', PCB_INK, 2); if (k === 3) inkLine(g, inkRound(0, -30, 11, 8, 6), 9, '#e0564a', PCB_INK, 2);
  g.restore();
}
const pcbPond = (g, t, hi) => {
  pcbNight(g, '#3f4b94', '#6a67ae', t, 36, 8, 220, 260); pcbMoon(g, 336, 62, 26);
  g.save(); g.beginPath(); g.rect(-130, 254, 650, 470); g.clip(); const k = g.createLinearGradient(0, 254, 0, 560); k.addColorStop(0, '#5aa0c4'); k.addColorStop(1, '#2f6f95'); g.fillStyle = k; g.fillRect(-130, 254, 650, 470);
  g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 3; g.lineCap = 'round'; for (let i = 0; i < 7; i++) { const y = 280 + i * 38, x = hash(i * 4) * 300 + Math.sin(t + i) * 8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 20, y - 5, x + 44, y); g.stroke(); }
  g.fillStyle = 'rgba(255,243,196,.25)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(336 + Math.sin(t * 2 + i) * 6, 268 + i * 18, 26 - i * 3, 5, 0, 0, 7); g.fill(); } g.restore();
  for (const [x, h] of [[14, 130], [36, 100], [368, 120], [352, 90]]) { inkLine(g, [[x, 300], [x + 2, 300 - h]], x, null, '#5f9a5a', 4, true); inkLine(g, inkRound(x + 2, 300 - h - 14, 6, 8, 16), x, '#8a5a38', PCB_INK, 1.8); }   // 부들
  for (let i = 0; i < 4; i++) { const x = 40 + hash(i * 9) * 310, y = 120 + hash(i * 3) * 120 + Math.sin(t * 1.5 + i) * 6; g.globalAlpha = 0.5 + 0.5 * Math.sin(t * 4 + i); inkDots(g, [[x, y]], 3.2, '#d8ff7a'); } g.globalAlpha = 1;
};
PC_PLAY[6] = {
  word: '따라 해!', ask: '순서 그대로!', hint: { k: 'tap', x: 245, y: 352 }, begin: 'tap',
  bg: ['#3f4b94', '#2f6f95', 400],
  win: '별도 박자를 맞춘다~', ng: '개구리가 대신 불렀다~',
  make(lv, fast) {
    const n = [3, 4, 5, 7][lv], seq = []; for (let i = 0; i < n; i++) { let k; do k = Math.floor(Math.random() * 4); while (i > 1 && k === seq[i - 1] && k === seq[i - 2] || i && k === seq[i - 1] && Math.random() < 0.5); seq.push(k); } if (new Set(seq).size < 2) seq[n - 1] = (seq[0] + 1) % 4;
    const BEAT = Math.max(0.4, 0.55 - (fast - 1) * 0.3), Te = [8, 8, 8.8, 9.0][lv] / fast, FX = [], pf = [0, 0, 0, 0], hop = [0, 0, 0, 0];
    let tt = 0, ph = 'lead', pt = 0.5, pos = 0, mis = 0, heard = [], lt = -1, said = 0, shown = 0, bad = -1, big = 0;
    const puff = (i, v) => { pf[i] = Math.max(pf[i], v); hop[i] = 1; pcbSpark(FX, PCB_FX[i], PCB_FY - 40, 4, [PCB_FC[i], '#fff'], 110, 0.55, 1); beep(PCB_FN[i], 0.3, 'triangle', 0.14); buzz(12); };
    const o = {
      T: [8, 8, 8.8, 9.0][lv], late: false, done: null,   // 가만히 있어도 이 안에 끝난다(많이 외울수록 조금 더)
      update(dt) {
        tt += dt; pcbStep(FX, dt); said += dt; for (let i = 0; i < 4; i++) { pf[i] = Math.max(0, pf[i] - dt * 2.4); hop[i] = Math.max(0, hop[i] - dt * 5); } big = Math.max(0, big - dt * 2);
        if (o.done !== null) { lt += dt; if (lt < 0.5 && o.done === false) for (let i = 0; i < 4; i++) pf[i] = Math.min(1.2, lt * 4); return; }
        if (tt >= Te) { o.done = false; lt = 0; shake(6); beep(180, 0.3, 'sawtooth', 0.1, 0.6); return; }
        if (ph === 'lead' || ph === 'retry') { if ((pt -= dt) <= 0) { ph = 'listen'; pt = 0; heard = []; said = 0; shown = 0; } }
        else if (ph === 'listen') { pt += dt; const k = Math.floor(pt / BEAT); while (shown <= k && shown < n) { puff(seq[shown], 1); heard.push(seq[shown]); shown++; } if (pt > n * BEAT + 0.3) { ph = 'you'; pos = 0; said = 0; } }
      },
      down(x, y) {
        if (o.done !== null) return; let i = -1; for (let k = 0; k < 4; k++) if (Math.abs(x - PCB_FX[k]) < 47 && y > 275 && y < 430) i = k; pcbRing(FX, x, y, '#fff'); if (i < 0) return;
        if (ph !== 'you') { hop[i] = 1; return; }
        puff(i, 1);
        if (i === seq[pos]) { if (++pos >= n) { o.done = true; lt = 0; beep(988, 0.25, 'triangle', 0.14, 1.5); pcbSpark(FX, 195, 200, 14, ['#fff27a', '#ffb3d1', '#8fe0a8'], 240, 0.9, 1); } }
        else { bad = i; shake(5); buzz(50); if (++mis >= 2) { o.done = false; lt = 0; shake(8); } else { ph = 'retry'; pt = 0.7; pos = 0; said = 0; } }
      },
      move() {}, up() {},
      draw(g) {
        const t = tt; pcbPond(g, t);
        // 연잎과 개구리
        for (let i = 0; i < 4; i++) { const x = PCB_FX[i], y = PCB_FY + 30; inkLine(g, inkRound(x, y, 54, 18, 17), i, '#4f9d5c', PCB_INK, 2.4); inkLine(g, [[x, y], [x + 54, y - 2]], i + 9, null, 'rgba(44,33,64,.4)', 2, true); if (ph === 'you' && o.done === null) { g.globalAlpha = 0.5 + 0.5 * Math.sin(t * 8); inkLine(g, inkRound(x, y, 60, 18, 21), 33, null, '#fff27a', 3.4); g.globalAlpha = 1; } }
        for (let i = 0; i < 4; i++) { const sh = bad === i && ph === 'retry' ? Math.sin(t * 50) * 4 : 0; pcbFrog(g, PCB_FX[i] + sh, PCB_FY, 1.12, PCB_FC[i], pf[i], i, Math.sin(clamp(hop[i], 0, 1) * Math.PI) * 14); }
        // 순서 알림 점: 지금 몇 번째인지
        for (let i = 0; i < n; i++) { const x = 195 + (i - (n - 1) / 2) * 30, lit = ph === 'listen' ? i < heard.length : ph === 'you' || o.done !== null ? i < pos || o.done === true : false, c = lit ? PCB_FC[ph === 'listen' ? heard[i] : seq[i]] : 'rgba(255,255,255,.3)'; inkLine(g, inkRound(x, 276, 9, 10), i, c, PCB_INK, 2); }
        // 도레미
        const sing = ph === 'listen' || o.done === true, w = Math.sin(t * 9), win = o.done === true, lose = o.done === false;
        inkLine(g, [[130, 238], [260, 238], [252, 256], [138, 256]], 4, '#a8794a', PCB_INK, 2.4);
        g.save(); g.translate(195, 240 + (win ? -Math.abs(w) * 14 : 0)); g.scale(1.55, 1.55);
        dcDoll(g, dcKid(CAST[6]), { f: lose ? 5 : sing ? 7 : 1, L: win ? [-2.7, -2.9] : ph === 'listen' ? [-0.4 - Math.abs(w) * 0.6, -0.3] : [-0.4, -0.2], R: win ? [2.7, 2.9] : ph === 'listen' ? [0.4 + Math.abs(w) * 0.6, 0.3] : ph === 'you' ? [1.4, 1.6] : [0.3, 0.1], h: [0, 0, sing ? w * 0.08 : 0] }); g.restore();
        if (o.done === null) { if (ph === 'listen' || ph === 'lead') dcSay(g, '잘 봐~', 318, 146, 24, 250, 180); else if (ph === 'you' && said < 2.5) dcSay(g, '네 차례!', 318, 146, 24, 250, 180); else if (ph === 'retry') dcSay(g, '다시 한 번~', 318, 146, 24, 250, 180); }
        if (lose) { pcbWord(g, '개굴!', 100, 200, 46, '#8fe05a', -0.2); pcbWord(g, '개굴!', 300, 210, 40, '#8fe05a', 0.2); }
        pcbFx(g, FX);
      },
      test: { view: () => ({ ph, heard: heard.slice(), n, pos, mis, seq: o.done === null ? null : seq }) },
    };
    return o;
  },
  still(g, won) {
    if (won) {
      // 멀리서 전신: 개구리 넷을 세워 놓고 지휘한다. 별까지 같은 박자로 반짝인다
      pcbNight(g, '#3f4b94', '#6a67ae', 0, 24, 10, 180, 390); pcbMoon(g, 330, 56, 22); pcbSky(g, '#3f4b94', '#6a67ae', 250); g.save(); g.beginPath(); g.rect(0, 252, 390, 140); g.clip(); const k = g.createLinearGradient(0, 252, 0, 390); k.addColorStop(0, '#5aa0c4'); k.addColorStop(1, '#2f6f95'); g.fillStyle = k; g.fillRect(0, 252, 390, 140); g.restore();
      pcbSkyStars(g, 0, 28, 12, 230);
      for (let i = 0; i < 4; i++) { const x = 59 + i * 90, y = 330 + (i % 2) * 8; inkLine(g, inkRound(x, y + 28, 44, 16, 15), i, '#4f9d5c', PCB_INK, 2.4); pcbFrog(g, x, y, 0.95, PCB_FC[i], i === 1 ? 0.6 : 0.1, i); dcNote(g, x + 10, y - 66 - (i % 2) * 18, 1.4, PCB_FC[i], i % 2); }
      pcbKid(g, 6, 195, 252, 1.2, { f: 7, L: [-2.4, -2.7], R: [2.0, 1.6] }); for (const [x, y] of [[60, 120], [330, 130], [120, 40], [270, 40]]) { inkLine(g, dcStar(x, y, 12), x, '#fff27a', PCB_INK, 1.6); }
    } else {
      // 클로즈업: 커다란 개구리가 마이크를 물고 노래한다. 도레미는 옆에서 멍하다
      pcbNight(g, '#3f4b94', '#6a67ae', 0, 26, 8, 380, 390); pcbMoon(g, 52, 50, 20);
      pcbFrog(g, 210, 250, 3.6, PCB_FC[0], 0.1, 0); g.save(); g.translate(210, 250); g.scale(3.6, 3.6); inkLine(g, inkRound(0, 22, 21, 14, 13), 1, '#7a2a3a', PCB_INK, 2.4); inkLine(g, inkRound(0, 28, 11, 9, 6), 2, '#e07a8a', null, 0); g.restore();
      inkLine(g, [[160, 336], [250, 266]], 1, null, PCB_INK, 12, true); inkLine(g, [[160, 336], [250, 266]], 2, null, '#8a8aa6', 7, true); inkLine(g, inkRound(256, 262, 18, 10), 3, '#c8c8dc', PCB_INK, 3);
      castHead(g, CAST[6], 62, 316, 2.4, 5); for (const [x, y, c] of [[110, 100, 0], [300, 90, 1], [330, 190, 0]]) dcNote(g, x, y, 1.7, PCB_FC[c], c);
    }
  },
};

// ── 14 하하하: 커튼 뒤 웃긴 일이 나오면 누르고 참는다. 너무 오래 누르면 볼이 터진다 ──
// 웃긴 것 넷: 0 선글라스 닭, 1 춤추는 바나나, 2 프로펠러 콧수염, 3 튀튀 입은 오리
function pcbGag(g, k, x, y, t, s) {
  g.save(); g.translate(x, y); g.scale(s, s); const w = Math.sin(t * 14), I = PCB_INK;
  if (k === 0) {
    g.rotate(w * 0.08);
    for (const d of [-1, 1]) { inkLine(g, [[d * 12, 36], [d * 14 + w * d * 3, 62]], d, null, '#ff9d2e', 5, true); inkLine(g, [[d * 14 + w * d * 3 - 8, 64], [d * 14 + w * d * 3 + 10, 64]], d + 5, null, '#ff9d2e', 5, true); }
    inkLine(g, [[28, 0], [60, -22 - w * 4], [66, 2], [58, 24], [30, 22]], 2, '#f2f2f6', I, 2.4);
    inkLine(g, inkRound(0, 8, 36, 16, 32), 3, '#fff', I, 2.8);
    g.save(); g.translate(2, 10); g.rotate(-0.5 + w * 0.7); inkLine(g, inkRound(0, 0, 13, 10, 24), 4, '#eef0f6', I, 2.2); g.restore();
    inkLine(g, inkRound(-26, -30, 19, 12), 5, '#fff', I, 2.8); for (const d of [-1, 0, 1]) inkLine(g, inkRound(-26 + d * 9, -52 + Math.abs(d) * 3, 6.5, 8), 6 + d, '#e5484d', I, 2);
    inkLine(g, [[-43, -28], [-64, -22], [-43, -16]], 7, '#ff9d2e', I, 2.2); inkLine(g, inkRound(-42, -10, 4, 7, 7), 8, '#e5484d', I, 1.8);
    for (const d of [-1, 1]) { inkLine(g, inkRound(-33 + d * 10 + 4, -32, 8.5, 12), 9 + d, '#2c2140', I, 1.6); inkDots(g, [[-35 + d * 10 + 4, -35]], 2, '#fff'); } inkLine(g, [[-37, -33], [-29, -33]], 11, null, I, 2.4, true);
  } else if (k === 1) {
    g.rotate(w * 0.2); for (const d of [-1, 1]) { inkLine(g, [[d * 14, 36], [d * 22, 60 + w * d * 5]], d, null, I, 4.4, true); inkLine(g, [[d * 24, 4], [d * 44, -14 + w * 10 * d]], d + 3, null, I, 4.4, true); }
    inkLine(g, [[-36, -50], [-8, -64], [18, -42], [36, -4], [40, 34], [28, 58], [10, 60], [14, 32], [4, 2], [-14, -22], [-40, -34]], 2, '#ffe14a', I, 2.8); inkLine(g, [[-8, -64], [-14, -74]], 3, null, I, 5, true);
    inkLine(g, [[-18, -34], [-4, -34]], 4, null, '#2c2140', 7, true); inkLine(g, [[10, -22], [24, -16]], 5, null, '#2c2140', 7, true); inkDots(g, [[-2, -36], [-14, -34]], 1.2, '#fff'); inkLine(g, [[8, -8], [16, 2], [26, 2]], 6, null, I, 2.4, true);
  } else if (k === 2) {
    for (const d of [-1, 1]) inkLine(g, [[d * 34, -4], [d * 48, -12], [d * 46, 6], [d * 36, 10]], 20 + d, '#8a5a38', I, 2);
    inkLine(g, inkRound(0, 4, 38, 18), 1, '#f2c49a', I, 2.8); inkDots(g, [[-22, 14], [22, 14]], 7, 'rgba(255,110,120,.5)');
    inkLine(g, [[-36, -12], [-28, -38], [0, -46], [28, -38], [36, -12]], 2, '#4f7be0', I, 2.6); inkLine(g, [[-33, -22], [33, -22]], 3, null, '#ffd23e', 5, true);
    inkLine(g, [[0, -46], [0, -58]], 4, null, I, 3.4, true); g.save(); g.translate(0, -60); g.scale(Math.cos(t * 28), 1); inkLine(g, [[-34, -4], [-6, -2], [0, -9], [6, -2], [34, -4], [34, 3], [6, 1], [0, 8], [-6, 1], [-34, 3]], 5, '#ffd23e', I, 2.2); g.restore();
    for (const d of [-1, 1]) { inkDots(g, [[d * 14, -8]], 11, '#fff'); g.strokeStyle = I; g.lineWidth = 2.2; g.beginPath(); g.arc(d * 14, -8, 11, 0, 7); g.stroke(); inkDots(g, [[d * 14 + w * 3, -8]], 4.6, I); }
    inkLine(g, inkRound(0, 28, 11, 10, 7 + Math.abs(w) * 4), 6, '#7a2a3a', I, 2.2); inkLine(g, inkRound(2, 33, 6, 8, 4), 7, '#ff8a9a', null, 0);
    inkLine(g, [[-46, 6], [-40, -6], [-16, 6], [0, 2], [16, 6], [40, -6], [46, 6], [38, 20], [16, 16], [0, 14], [-16, 16], [-38, 20]], 8, '#2c2140', I, 2.2);
  } else {
    g.rotate(w * 0.08); for (const d of [-1, 1]) inkLine(g, [[d * 10, 30], [d * 12, 52]], d, null, '#ff9d2e', 4.4, true);
    inkLine(g, [[26, 4], [48, -10], [40, 18]], 2, '#ffe14a', I, 2.2); inkLine(g, inkRound(0, 2, 30, 14, 26), 3, '#ffe14a', I, 2.6); inkLine(g, inkRound(-20, -24, 17, 10), 4, '#ffe14a', I, 2.6);
    inkLine(g, [[-34, -26], [-52, -20], [-34, -14]], 5, '#ff9d2e', I, 2); inkDots(g, [[-26, -28]], 3.2, I);
    inkLine(g, [[-36, 18], [-24, 8], [-14, 14], [0, 6], [14, 14], [26, 8], [38, 18], [28, 26], [14, 22], [0, 28], [-14, 22], [-28, 26]], 6, '#ff9ec2', I, 2.4);
  }
  g.restore();
}
function pcbCurtain(g, x0, x1, t, w, bump) {
  // x0에서 x1까지의 휘장 한 폭. 위는 y 70, 아래는 y 340. w는 흔들림, bump는 안쪽에서 무언가 밀어 올리는 자리
  const dir = x1 > x0 ? 1 : -1, a = Math.min(x0, x1), b = Math.max(x0, x1); if (b - a < 2) return;
  inkLine(g, [[a, 66], [b, 66], [b + Math.sin(t * 40) * w, 205], [b, 340], [a, 340]], x0, '#c23b4a', PCB_INK, 2.6);
  g.save(); g.beginPath(); g.rect(a, 60, b - a, 290); g.clip(); g.strokeStyle = 'rgba(100,20,40,.4)'; g.lineWidth = 6; g.beginPath(); for (let x = a + 12; x < b; x += 24) { g.moveTo(x, 70); g.quadraticCurveTo(x + 6 * dir + Math.sin(t * 30 + x) * w, 200, x, 338); } g.stroke();
  g.strokeStyle = 'rgba(255,170,170,.3)'; g.lineWidth = 3; g.beginPath(); for (let x = a + 22; x < b; x += 24) { g.moveTo(x, 70); g.lineTo(x - 2, 338); } g.stroke();
  if (bump) { g.fillStyle = 'rgba(255,190,190,.32)'; g.beginPath(); g.ellipse(bump[0], bump[1], 24, 38, Math.sin(t * 20) * 0.3, 0, 7); g.fill(); } g.restore();
}
function pcbFace14(g, p, mood, t) {   // 아래 동그라미 창: 하하하의 얼굴. p는 숨(0~1), mood 0 숨 쉼 1 참음 2 터짐
  g.save(); g.translate(195, 488); const r = 66; g.beginPath(); g.arc(0, 0, r, 0, 7); g.clip();
  const k = g.createLinearGradient(0, -r, 0, r); k.addColorStop(0, '#9ad6f0'); k.addColorStop(1, '#d8f0ff'); g.fillStyle = k; g.fillRect(-r, -r, r * 2, r * 2);
  const sh = mood === 2 ? Math.sin(t * 60) * 3 : 0; g.translate(sh, 6); const s = 2.9; castHead(g, CAST[14], 0, 0, s, mood === 2 ? 7 : mood === 1 ? 6 : 1);
  if (mood === 1) { for (const d of [-1, 1]) { g.beginPath(); g.ellipse(d * 14 * s * 0.8, 8 * s, (5 + p * 9) * s * 0.7, (4.2 + p * 7) * s * 0.7, 0, 0, 7); g.fillStyle = `rgba(255,${150 - p * 80},${140 - p * 80},${0.45 + p * 0.3})`; g.fill(); g.strokeStyle = PCB_INK; g.lineWidth = 3; g.stroke(); } }
  if (p > 0.15) { g.beginPath(); g.ellipse(0, 3, 16 * s * 0.95, 16 * s, 0, 0, 7); g.fillStyle = `rgba(255,60,60,${p * 0.28})`; g.fill(); }
  g.restore(); g.save(); g.beginPath(); g.arc(195, 488, r, 0, 7); g.strokeStyle = PCB_INK; g.lineWidth = 5; g.stroke(); g.strokeStyle = mood === 2 ? '#e5484d' : '#fff'; g.lineWidth = 2; g.stroke(); g.restore();
}
PC_PLAY[14] = {
  word: '참아!', ask: '나오면 꾹 눌러!', hint: { k: 'hold', x: 195, y: 488 }, begin: 'off',
  bg: ['#3d4a8e', '#244a3a', 400],
  win: '참았다. 코에서만 조금 나왔다.', ng: '하하하! 하하하! 하하하!',
  make(lv, fast) {
    // 들썩임은 0.7초 아래로 줄이지 않는다. 빨라지는 것은 나오는 시간과 사이 간격이고, 어려움은 횟수와 거짓으로 올린다. 처음 하는 아이를 위해 lv 0의 첫 들썩임은 1.3초다
    const kinds = pcbShuffle([0, 1, 2, 3]), ev = [], TW = Math.max(0.7, 0.8 - (fast - 1) * 0.2), OUT = Math.max(0.6, 0.75 - (fast - 1) * 0.3), BURST = [2.7, 2.4, 2.2, 2.0][lv], GRACE = [0.4, 0.4, 0.4, 0.35][lv]; let at = 0.55;
    const order = [[true, true, true], [true, true, true], pcbShuffle([true, true, true, false]), pcbShuffle([true, false, true, true, false])][lv];
    order.forEach((r, i) => { const gap = (lv ? 0.4 + Math.random() * 0.25 : 0.6) / Math.sqrt(fast), tw = lv === 0 && i === 0 ? 1.3 : TW, calm = lv > 2 && r && i === 2 ? 0.35 : 0;   // 가장 어려운 단계: 한 번은 들썩이다 잠잠해진 뒤 불쑥 나온다
      ev.push({ real: r, ts: at, to: at + tw + calm, te: at + tw + calm + OUT, tw, k: kinds[i % 4] }); at += tw + calm + (r ? OUT : 0.1) + gap; });
    const END = ev[ev.length - 1].te + 0.4; let tt = 0, h = 0, pressed = false, unp = 0, lt = -1, how = 0, FX = [], exh = 0, cur = null, frozen = null;
    const phase = () => { for (const e of ev) { if (tt >= e.ts && tt < e.ts + e.tw) return { e, ph: 'twitch', u: (tt - e.ts) / e.tw }; if (e.real && tt >= e.to && tt < e.te) return { e, ph: 'out', u: (tt - e.to) / OUT }; } return { e: null, ph: 'idle', u: 0 }; };
    const o = {
      T: END * 1.5 + 3, late: false,   // 쉬지 않고 소풍에서 fast(최대 1.5)로 나뉘어도 끝까지 간다
      done: null,
      update(dt) {
        tt += dt; pcbStep(FX, dt); const P = phase(); cur = P;
        if (o.done !== null) { lt += dt; return; }
        h = Math.max(0, h + (pressed ? dt : -8 * dt));
        if (P.ph === 'out') { if (!pressed) { unp += dt; if (unp > GRACE) { o.done = false; how = 1; lt = 0; frozen = P.e; pcbSpark(FX, 195, 460, 10, ['#fff', '#ffe27a'], 240, 0.7); shake(8); buzz([30, 30, 60]); beep(300, 0.25, 'square', 0.12, 1.8); } } } else unp = 0;
        if (h >= BURST) { o.done = false; how = 2; lt = 0; shake(10); buzz(80); beep(120, 0.3, 'sawtooth', 0.14, 0.5); pcbSpark(FX, 195, 480, 14, ['#ffb3b3', '#fff'], 280, 0.8); }
        else if (tt >= END) { o.done = true; lt = 0; exh = 1; beep(500, 0.4, 'sine', 0.1, 0.5); pcbSpark(FX, 195, 440, 8, ['#fff', '#cfe6fb'], 130, 0.8); }
      },
      down() { if (o.done !== null) return; pressed = true; beep(220, 0.05, 'sine', 0.06); buzz(8); }, move() {},
      up() { pressed = false; },
      draw(g) {
        const t = tt, P = cur || phase(), open = o.done === false && how === 1 ? 1 : P.ph === 'out' ? pcbE(Math.min(1, P.u / 0.12)) * pcbE(Math.min(1, (1 - P.u) / 0.1)) : 0, tw = P.ph === 'twitch' ? 1 : 0;
        pcbNight(g, '#3d4a8e', '#4a5aa6', t, 22, 4, 60, 400); pcbSky(g, '#3d4a8e', '#244a3a'); g.save(); g.beginPath(); g.rect(0, 0, 390, 400); g.clip(); pcbSkyStars(g, t, 16, 6, 40); g.restore();
        // 무대 뒤 하늘, 휘장, 마룻바닥
        inkLine(g, inkBox(-120, 66, 630, 276), 1, '#2d3a78', null, 0); inkLine(g, inkRound(330, 150, 24, 16), 2, '#fff3c4', null, 0); pcbSkyStars(g, t, 7, 90, 200);
        const c = 195, gap = open * 80, bump = tw ? [c + Math.sin(t * 9) * 36, 230] : null;
        inkLine(g, [[-120, 338], [510, 338], [510, 400], [-120, 400]], 3, '#9a6c42', PCB_INK, 2.4); g.strokeStyle = 'rgba(60,30,10,.35)'; g.lineWidth = 2.4; g.beginPath(); for (let x = -96; x < 500; x += 48) { g.moveTo(x, 338); g.lineTo(x - 18, 400); } g.stroke();
        if (open > 0.05) { const e = P.e || frozen, y = 262 + (1 - open) * 70 + Math.sin(t * 13) * 5; pcbGag(g, e.k, c, y, t, 1.5); }
        pcbCurtain(g, -120, c - gap, t, tw * 3 + 0.5, bump); pcbCurtain(g, 510, c + gap, t, tw * 3 + 0.5, bump);
        if (tw) { pcbWord(g, '킥킥', c + Math.sin(t * 24) * 3, 120, 36, '#ffe27a', Math.sin(t * 20) * 0.12); pcbWord(g, '푸힛', c + 74, 156, 26, '#ffd6e0', 0.25); }
        // 위의 장식: 차양과 전구 줄
        inkLine(g, [[-120, -150], [510, -150], ...Array.from({ length: 17 }, (_, i) => [510 - i * 40, i % 2 ? 70 : 52])], 4, '#e5484d', PCB_INK, 2.6);
        g.strokeStyle = '#ffd23e'; g.lineWidth = 5; g.beginPath(); g.moveTo(-120, 52); for (let x = -80; x <= 510; x += 40) g.lineTo(x, x % 80 ? 70 : 52); g.stroke();
        for (let i = -2; i < 12; i++) { const x = 20 + i * 39; inkDots(g, [[x, 14]], 5.4, ['#fff27a', '#ff9d7a', '#9fe3dc'][i % 3]); g.globalAlpha = 0.25 + 0.2 * Math.sin(t * 4 + i); inkDots(g, [[x, 14]], 11, '#fff27a'); g.globalAlpha = 1; }
        inkLine(g, inkBox(-120, 400, 630, 320), 5, '#244a3a', null, 0); inkLine(g, inkBox(-124, 396, 638, 10), 6, '#6a4a2a', PCB_INK, 2);
        // 숨 막대
        const p = clamp(h / BURST, 0, 1); inkLine(g, pcbRR(98, 356, 194, 18, 9), 7, '#fff', PCB_INK, 2.4); if (p > 0.01) inkLine(g, pcbRR(100, 358, 190 * p, 14, 7), 8, p > 0.75 ? '#e5484d' : p > 0.45 ? '#ffb347' : '#8fe0a8', null, 0);
        pcbFace14(g, p, o.done === false ? 2 : pressed || P.ph === 'out' && o.done === null && h > 0.05 ? 1 : 0, t);
        if (o.done === true) { pcbWord(g, '푸우~', 290, 460, 40, '#cfe6fb', 0.2); inkLine(g, inkRound(214 + lt * 8, 502 - lt * 4, 3 + lt * 10, 10), 3, 'rgba(210,235,255,.8)', PCB_INK, 1.8); }
        if (o.done === false) { pcbWord(g, how === 1 ? '하하하!' : '뽕!', 195, 420 + Math.sin(t * 40) * 3, 64, '#ffd23e', Math.sin(t * 30) * 0.08); }
        else if (!pressed && P.ph === 'out' && unp > 0.1) pcbWord(g, '푸흡…', 290, 440, 32, '#ffd6e0', 0.2);
        pcbFx(g, FX);
      },
      test: { view: () => { const P = cur || phase(); return { ph: P.ph, h, pressed, left: END - tt }; } },
    };
    return o;
  },
  still(g, won) {
    if (won) {
      // 얼굴 가득. 볼이 빵빵하고 눈을 질끈 감았다. 콧구멍에서 방울이 하나
      pcbSky(g, '#9ad6f0', '#d8f0ff', 390); castHead(g, CAST[14], 195, 200, 9.2, 6); const s = 9.2;
      for (const d of [-1, 1]) { g.beginPath(); g.ellipse(d * 14 * s * 0.8 + 195, 200 + 8 * s, 8 * s * 0.75, 6.6 * s * 0.75, 0, 0, 7); g.fillStyle = 'rgba(255,100,100,.55)'; g.fill(); g.strokeStyle = PCB_INK; g.lineWidth = 6; g.stroke(); }
      inkLine(g, inkRound(238, 232, 20, 12), 3, 'rgba(210,235,255,.85)', PCB_INK, 3.4); inkLine(g, [[180, 52], [172, 78]], 4, null, '#8fd4ff', 8, true); inkLine(g, [[220, 40], [230, 70]], 5, null, '#8fd4ff', 8, true);
      for (const [x, y] of [[84, 62], [306, 54]]) pcbWord(g, '꾸욱', x, y, 34, '#ffd23e', x < 100 ? -0.3 : 0.3);
    } else {
      // 멀리서 옆모습: 무대 앞 바닥을 구르며 웃는다. 무대 위 오리는 아무 일 없다는 듯 춤춘다
      pcbSky(g, '#3d4a8e', '#4a5aa6', 390); pcbSkyStars(g, 0, 16, 8, 110); inkLine(g, inkBox(0, 190, 390, 200), 1, '#9a6c42', PCB_INK, 2.4); g.strokeStyle = 'rgba(60,30,10,.3)'; g.lineWidth = 2.4; g.beginPath(); for (let y = 230; y < 390; y += 44) { g.moveTo(0, y); g.lineTo(390, y); } g.stroke();
      inkLine(g, [[0, 190], [90, 190], [90, 40], [0, 50]], 2, '#c23b4a', PCB_INK, 2.6); inkLine(g, [[390, 190], [300, 190], [300, 40], [390, 50]], 3, '#c23b4a', PCB_INK, 2.6);
      pcbGag(g, 3, 195, 120, 0.4, 1.3); pcbKid(g, 14, 330, 330, 1.75, { f: 7, L: [-0.7, -1.6], R: [0.7, 1.6], l: [-18, -8], m: [20, -14] }, -1.5);
      for (let i = 0; i < 3; i++) pcbWord(g, '하하하!', 120 + i * 40, 290 - i * 52, 44 + i * 6, '#ffd23e', -0.18 + i * 0.1);
      for (const [x, y] of [[170, 270], [176, 296]]) { inkLine(g, [[x, y], [x - 10, y + 16]], x, null, '#8fd4ff', 6, true); } pcbMush(g, 40, 380, 1.3, '#e0564a', 3);
    }
  },
};

// ── 4 조용희: 깜깜한 숲을 손전등으로 비춰 조용희를 찾는다. 빛은 손가락이 간 만큼 움직인다 ──
// 물건 다섯: 0 부엉이 1 텐트 2 허수아비 3 조용희를 닮은 나무 4 덤불 뒤의 조용희
function pcbObj(g, k, x, y, t) {   // (x, y)는 발밑. 키는 약 80
  g.save(); g.translate(x, y); const I = PCB_INK;
  if (k === 0) { inkLine(g, [[-30, -22], [30, -26]], 1, null, '#6a4a2c', 7, true); inkLine(g, inkRound(0, -50, 22, 12, 28), 2, '#9a7650', I, 2.4); for (const d of [-1, 1]) inkLine(g, [[d * 10, -74], [d * 20, -88], [d * 20, -68]], 3 + d, '#9a7650', I, 2); for (const d of [-1, 1]) { inkLine(g, inkRound(d * 10, -56, 11, 10), 4 + d, '#fff', I, 2.2); inkDots(g, [[d * 10 + d * -1, -55]], 4.2, I); } inkLine(g, [[-4, -46], [0, -40], [4, -46]], 6, '#ffb04a', I, 1.8); inkLine(g, [[-12, -34], [0, -26], [12, -34]], 7, null, 'rgba(44,33,64,.4)', 2, true); }
  else if (k === 1) { inkLine(g, [[-36, 0], [0, -66], [36, 0]], 1, '#e8a24c', I, 2.6); inkLine(g, [[-12, 0], [0, -34], [12, 0]], 2, '#4a3350', I, 2); inkLine(g, [[0, -66], [0, -86], [16, -80], [0, -74]], 3, '#e5484d', I, 2); inkLine(g, [[-24, -10], [-6, -50]], 4, null, 'rgba(44,33,64,.3)', 2, true); }
  else if (k === 2) { inkLine(g, [[0, 0], [0, -70]], 1, null, '#6a4a2c', 6, true); inkLine(g, [[-34, -46], [34, -46]], 2, null, '#6a4a2c', 6, true); inkLine(g, [[-12, -30], [12, -30], [16, -2], [-16, -2]], 3, '#6f8fe0', I, 2.2); for (const d of [-1, 1]) inkLine(g, [[d * 34, -46], [d * 40, -36], [d * 30, -38], [d * 34, -32]], 4 + d, null, '#e8c46a', 3, true);
    inkLine(g, inkRound(0, -62, 12, 10), 5, '#f0d9a0', I, 2.2); inkLine(g, [[-20, -70], [20, -70], [10, -90], [-10, -90]], 6, '#d4a24a', I, 2.2); inkDots(g, [[-4, -62], [5, -62]], 2, I); inkLine(g, [[-4, -56], [0, -53], [4, -56]], 7, null, I, 1.6, true); }
  else if (k === 3) { inkLine(g, [[-12, 0], [-9, -48], [9, -48], [12, 0]], 1, '#8a5a38', I, 2.2); inkLine(g, inkRound(0, -66, 22, 12, 20), 2, '#4f9d5c', I, 2.4); inkLine(g, inkRound(0, -86, 12, 9), 3, '#58a964', I, 2.2);
    for (const d of [-1, 1]) { inkLine(g, inkRound(d * 8, -62, 7, 9), 4 + d, '#2f62c9', null, 0); inkLine(g, inkRound(d * 8, -62, 5, 8), 6 + d, '#c8f0f8', I, 1.6); } inkDots(g, [[-8, -62], [8, -62]], 1.6, I); inkLine(g, [[-5, -50], [0, -47], [5, -50]], 5, null, I, 1.6, true); }
  else if (k === 5) { inkLine(g, [[0, 0], [0, -62]], 1, null, '#6a4a2c', 6, true); inkLine(g, [[-20, 0], [0, -8], [20, 0]], 2, null, '#6a4a2c', 5, true); inkLine(g, [[-30, -44], [-12, -56], [12, -56], [30, -44], [26, -14], [-26, -14]], 3, '#8a6fc0', I, 2.4); inkLine(g, inkRound(0, -70, 13, 10), 4, '#f0d9a0', I, 2.2); inkLine(g, [[-17, -76], [17, -76], [9, -92], [-9, -92]], 5, '#d4a24a', I, 2.2); inkDots(g, [[-4, -70], [5, -70]], 1.8, I); }
  else { inkLine(g, [[-26, 0], [-20, -34], [20, -34], [26, 0]], 1, '#4f9d5c', I, 2.4); castHead(g, CAST[4], 0, -50, 1.05, 2); for (const [dx, dy, r] of [[-26, -18, 20], [24, -16, 22], [0, -22, 24]]) inkLine(g, inkRound(dx, dy, r, 11, r * 0.8), dx, '#58a964', I, 2.4); inkLine(g, [[10, -34], [22, -50]], 4, null, I, 7, true); inkLine(g, [[10, -34], [22, -50]], 5, null, '#ffdfc0', 4, true); }
  g.restore();
}
// 물건 그림은 한 번만 찍어 두고 쓴다. sil이면 어둠 속의 제 모양 실루엣
// 조용희의 바탕(하늘, 나무, 땅, 버섯, 가장자리의 조용희)은 안 움직이니 한 번만 찍어 둔다
// 미리 찍어 두는 그림의 배율: 화면 한 점이 기기 한 점이면 1배, 촘촘한 화면이면 2배(늘이고 줄이는 값이 안 들게 맞춘다)
const pcbQ = () => Math.max(1, Math.min(2, Math.round(window.devicePixelRatio || 1)));
let PCB_BG4 = null;
function pcbBg4() {
  if (PCB_BG4) return PCB_BG4; const c = document.createElement('canvas'); const q = pcbQ(); c.width = 650 * q; c.height = 810 * q; const g = c.getContext('2d'); g.scale(q, q); g.translate(130, 150);   // 상자 밖(위 150, 양옆 130)까지 같이 찍는다
  pcbSky(g, '#4d63a8', '#3f7a6a');
  for (const [x, y, s, i] of [[-70, 430, 1.3, 6], [440, 430, 1.3, 7], [28, 420, 1.2, 1], [138, 340, 0.9, 2], [262, 356, 1.0, 3], [356, 420, 1.2, 4], [200, 304, 0.7, 5]]) pcbTree(g, x, y, s, '#5aa06c', '#7a5a42', i);
  pcbHill(g, 392, 6, '#559a64', 4); pcbHill(g, 440, 5, '#47875a', 8); pcbMush(g, 70, 470, 1.4, '#e0564a', 3); pcbMush(g, 330, 480, 1.2, '#ff9d7a', 6); pcbMush(g, 220, 520, 1, '#e0564a', 9);
  g.save(); g.translate(2, 392); g.scale(1.3, 1.3); dcDoll(g, dcKid(CAST[4]), { f: 2, L: [-0.3, -0.1], R: [0.3, 0.1] }); g.restore(); return PCB_BG4 = c;
}
const PCB_SPR = {};
function pcbSpr(k, sil) {
  const key = k + (sil ? 's' : ''); if (PCB_SPR[key]) return PCB_SPR[key]; const c = document.createElement('canvas'); const q = pcbQ(); c.width = 140 * q; c.height = 170 * q; const h = c.getContext('2d');
  h.scale(q, q); pcbObj(h, k, 70, 150, 0); if (sil) { h.setTransform(1, 0, 0, 1, 0, 0); h.globalCompositeOperation = 'source-in'; h.fillStyle = '#222f6c'; h.fillRect(0, 0, 140 * q, 170 * q); } return PCB_SPR[key] = c;
}
PC_PLAY[4] = {
  word: '비춰 봐!', ask: '조용희를 찾아!', hint: { k: 'drag', x: 140, y: 300, x2: 250, y2: 240 }, begin: 'use',
  bg: ['#4d63a8', '#3f7a6a', 400],
  win: '…여기.', ng: '…계속 네 옆에 있었어.',
  make(lv, fast) {
    const R0 = [70, 62, 54, 48][lv], N = [5, 6, 7, 8][lv] + 1, Te = [9, 9, 8.4, 7.6][lv] / fast, spots = [], FX = [];
    let guard = 0; while (spots.length < N && guard++ < 800) { const x = 44 + Math.random() * 302, y = 150 + Math.random() * 235; if (spots.every(s => Math.hypot(s.x - x, s.y - y) > 70)) spots.push({ x, y, k: 0, id: spots.length }); }
    // 조용희는 처음 켠 빛에서 가장 먼 자리에 숨는다. 나머지는 머리·어깨처럼 보이는 것을 섞은 헛것
    const far = spots.reduce((a, b) => Math.hypot(a.x - 195, a.y - 306) > Math.hypot(b.x - 195, b.y - 306) ? a : b), dec = pcbShuffle([2, 3, 5, 0, 1, 2, 3, 5]); let di = 0;
    for (const sp of spots) sp.k = sp === far ? 4 : dec[di++ % dec.length];
    let layers = null, tt = 0, lx = 195, ly = 270, R = R0, fx = null, fy = null, dwell = 0, WAKE = 0.25, lt = -1, found = null, lastKid = -9;
    spots.forEach(s => s.w = 0);   // 빛을 받은 시간. 0.25초 지나야 제 모습이 켜진다
    const target = () => spots.find(s => s.k === 4);
    const lit = s => Math.hypot(s.x - lx, s.y - 36 - ly) < R * 0.86;
    const o = {
      T: [9, 9, 8.4, 7.6][lv], late: false, done: null,
      update(dt) {
        tt += dt; pcbStep(FX, dt);
        if (o.done !== null) { lt += dt; const e = pcbE(pcbU(0, 0.4, lt)); if (o.done === false) { lx += (40 - lx) * Math.min(1, dt * 7); ly += (338 - ly) * Math.min(1, dt * 7); R = R0 + e * 70; } else { R = R0 + e * 40; } return; }
        for (const sp of spots) sp.w = lit(sp) ? sp.w + dt : 0;
        const T = target(); if (lit(T) && Math.hypot(T.x - lx, T.y - 36 - ly) < R * 0.8) dwell += dt; else dwell = Math.max(0, dwell - dt * 2);
        if (dwell >= 0.4) { o.done = true; lt = 0; found = T; pcbSpark(FX, T.x, T.y - 50, 14, ['#fff27a', '#fff', '#c9b6ea'], 240, 0.9, 1); beep(880, 0.2, 'triangle', 0.13, 1.5); buzz(30); }
        else if (tt >= Te) { o.done = false; lt = 0; shake(4); beep(200, 0.3, 'sine', 0.1, 0.7); }
      },
      down(x, y) { fx = x; fy = y; pcbRing(FX, lx, ly, 'rgba(255,255,255,.8)'); },
      move(x, y) { if (fx === null || o.done !== null) return; lx = clamp(lx + (x - fx) * 1.15, 6, 384); ly = clamp(ly + (y - fy) * 1.15, 70, 420); fx = x; fy = y; },
      up() { fx = null; },
      draw(g) {
        const t = tt;
        if (!layers) {   // 안 움직이는 것(바탕, 물건, 어둠 속의 실루엣)은 한 장씩 미리 합쳐 둔다. 0은 환한 모습, 1은 어두운 모습
          const q = pcbQ(), mk = sil => { const c = document.createElement('canvas'); c.width = 650 * q; c.height = 810 * q; const h = c.getContext('2d'); h.drawImage(pcbBg4(), 0, 0, 650 * q, 810 * q); if (sil) { h.fillStyle = 'rgba(18,26,70,.46)'; h.fillRect(0, 0, 650 * q, 810 * q); } for (const s of spots) h.drawImage(pcbSpr(s.k, sil), (s.x - 70 + 130) * q, (s.y - 150 + 150) * q, 140 * q, 170 * q); return c; };
          layers = [mk(0), mk(1)];
        }
        // 어두운 판 위에, 빛 속만 환한 판을 오려 붙인다. 빛 둘레는 번지게 한다
        const q = layers[0].width / 650, x0 = lx - R, y0 = ly - R, x1 = lx + R, y1 = ly + R;
        g.drawImage(layers[1], -130, -150, 650, 810); pcbSkyStars(g, t, 22, 4, 110);
        g.save(); g.beginPath(); g.arc(lx, ly, R, 0, 7); g.clip(); g.drawImage(layers[0], (x0 + 130) * q, (y0 + 150) * q, (x1 - x0) * q, (y1 - y0) * q, x0, y0, x1 - x0, y1 - y0);
        // 빛 가까이의 물건은 비춘 지 0.25초 동안 실루엣이 천천히 걷힌다
        for (const s of spots) if (s.w < WAKE && Math.hypot(s.x - lx, s.y - 36 - ly) <= R + 70) { g.globalAlpha = 1 - s.w / WAKE; g.drawImage(pcbSpr(s.k, 1), s.x - 70, s.y - 150, 140, 170); } g.globalAlpha = 1;
        const kk = g.createRadialGradient(lx, ly, R * 0.82, lx, ly, R); kk.addColorStop(0, 'rgba(18,26,70,0)'); kk.addColorStop(1, 'rgba(18,26,70,.46)'); g.fillStyle = kk; g.fillRect(lx - R, ly - R, R * 2, R * 2); g.restore();
        // 누구를 찾는지: 처음 1초 동안 위쪽에 얼굴 쪽지를 보이고, 그 뒤에는 구석의 작은 얼굴로 남는다
        if (t < 1.4) { g.save(); g.globalAlpha = t < 1 ? 1 : 1 - (t - 1) / 0.4; g.translate(195, 70); g.rotate(-0.04); inkLine(g, inkBox(-78, -54, 156, 108), 31, '#fff8e0', PCB_INK, 3); castHead(g, CAST[4], 0, -8, 1.7, 2); pcbWord(g, '조용희를 찾아!', 0, 44, 26, '#ffd23e'); g.restore(); }
        else { inkLine(g, inkRound(34, 38, 22, 12), 32, '#fff8e0', PCB_INK, 2.6); castHead(g, CAST[4], 34, 40, 0.8, 2); }
        if (!(lit({ x: 6, y: 330 }) && 0)) { g.globalAlpha = 0.5 + 0.4 * Math.sin(t * 3); inkDots(g, [[17, 338], [31, 338]], 2.2, '#fff'); g.globalAlpha = 1; }
        // 손전등과 빛의 테두리
        g.globalAlpha = 0.14; g.fillStyle = '#fff6c0'; g.beginPath(); g.moveTo(lx - 14, ly + R + 38); g.lineTo(lx - R * 0.8, ly + R * 0.6); g.lineTo(lx + R * 0.8, ly + R * 0.6); g.lineTo(lx + 14, ly + R + 38); g.fill(); g.globalAlpha = 1;
        g.strokeStyle = 'rgba(255,248,200,.7)'; g.lineWidth = 3; g.beginPath(); g.arc(lx, ly, R, 0, 7); g.stroke();
        inkLine(g, [[lx - 9, ly + R + 18], [lx + 9, ly + R + 18], [lx + 6, ly + R + 56], [lx - 6, ly + R + 56]], 3, '#8a8aa6', PCB_INK, 2.2); inkLine(g, [[lx - 15, ly + R + 6], [lx + 15, ly + R + 6], [lx + 9, ly + R + 20], [lx - 9, ly + R + 20]], 4, '#e8c46a', PCB_INK, 2.2);
        const T = target(); if (dwell > 0.02 && o.done === null) { g.strokeStyle = '#fff27a'; g.lineWidth = 6; g.beginPath(); g.arc(T.x, T.y - 56, 40, -1.57, -1.57 + dwell / 0.4 * 6.283); g.stroke(); pcbStar(g, T.x - 8 + dwell * 10, T.y - 52, 6 + dwell * 12, '#fff', t * 4); }
        if (o.done === true) { pcbWord(g, '찾았다!', 195, 120, 52, '#fff27a', -0.08); }
        pcbFx(g, FX);
      },
      test: { view: () => ({ lx, ly, R, dwell, spots: spots.map(s => ({ id: s.id, x: s.x, y: s.y - 36, lit: lit(s), k: s.w >= WAKE ? s.k : -1 })) }) },
    };
    return o;
  },
  still(g, won) {
    pcbSky(g, '#2b3a72', '#2f5560', 390); pcbSkyStars(g, 0, 18, 6, 110);
    if (won) {
      // 동그란 빛 속의 조용희. 나머지는 캄캄하다
      for (const [x, y, s, i] of [[40, 360, 1.2, 1], [340, 350, 1.3, 2]]) pcbTree(g, x, y, s, '#3d6f5a', '#5a4030', i);
      g.save(); g.beginPath(); g.arc(195, 205, 150, 0, 7); g.clip(); pcbSky(g, '#a9c9e6', '#7fb878', 390); pcbHill(g, 290, 5, '#6fb06c', 4); pcbHill(g, 340, 4, '#5fa062', 7);
      for (const [x, y, r] of [[130, 340, 3], [286, 356, 6]]) pcbMush(g, x, y, 1.5, '#e0564a', r);
      castHead(g, CAST[4], 195, 215, 4.8, 2); inkLine(g, [[100, 300], [140, 330]], 1, null, PCB_INK, 1, true); g.restore();
      const k = g.createRadialGradient(195, 205, 120, 195, 205, 155); k.addColorStop(0, 'rgba(14,20,58,0)'); k.addColorStop(1, 'rgba(14,20,58,.8)'); g.fillStyle = k; g.fillRect(0, 0, 390, 390);
      g.strokeStyle = 'rgba(255,248,200,.8)'; g.lineWidth = 4; g.beginPath(); g.arc(195, 205, 150, 0, 7); g.stroke(); pcbStar(g, 262, 150, 14, '#fff', 1); inkLine(g, [[330, 300], [372, 270]], 1, null, PCB_INK, 7, true); inkLine(g, [[330, 300], [372, 270]], 2, null, '#e8c46a', 4, true);
    } else {
      // 뒤쪽 허수아비만 환하다. 정작 빛을 든 아이 바로 옆에 조용희가 서 있다
      for (const [x, y, s, i] of [[60, 250, 0.8, 1], [330, 240, 0.7, 2], [210, 232, 0.6, 3]]) pcbTree(g, x, y, s, '#3d6f5a', '#5a4030', i); pcbHill(g, 262, 4, '#3f7650', 3);
      g.save(); g.beginPath(); g.arc(238, 190, 62, 0, 7); g.clip(); pcbSky(g, '#a9c9e6', '#7fb878', 390); pcbHill(g, 218, 4, '#6fb06c', 4); pcbObj(g, 2, 238, 240, 0); g.restore();
      g.strokeStyle = 'rgba(255,248,200,.7)'; g.lineWidth = 3; g.beginPath(); g.arc(238, 190, 62, 0, 7); g.stroke();
      inkLine(g, [[-10, 400], [-10, 310], [20, 300], [60, 360], [60, 400]], 1, '#e5484d', PCB_INK, 2.4); inkLine(g, [[10, 340], [80, 316], [140, 302]], 2, null, PCB_INK, 36, true); inkLine(g, [[10, 340], [80, 316], [140, 302]], 3, null, '#e5484d', 29, true); inkLine(g, inkRound(146, 300, 15, 9), 7, '#ffdfc0', PCB_INK, 2.6);
      inkLine(g, [[150, 288], [196, 276], [200, 306], [152, 318]], 4, '#8a8aa6', PCB_INK, 2.4); inkLine(g, [[196, 276], [206, 272], [210, 312], [200, 306]], 5, '#e8c46a', PCB_INK, 2.2); g.globalAlpha = 0.18; g.fillStyle = '#fff6c0'; g.beginPath(); g.moveTo(208, 276); g.lineTo(300, 150); g.lineTo(190, 150); g.lineTo(208, 312); g.fill(); g.globalAlpha = 1;
      pcbKid(g, 4, 300, 420, 2.7, { f: 2, L: [-0.25, -0.1], R: [0.25, 0.1] }); inkDots(g, [[292, 224], [307, 224]], 1.8, 'rgba(255,255,255,.7)');
    }
  },
};

// ── 2 오졸려: 졸면서 마시멜로를 굽는다. 고개가 떨어지면 불로 내려가니 톡 쳐서 노릇한 띠에 머문다 ──
const PCB_FIRE = 330;
function pcbFlame(g, x, y, s, t, c) {
  const P = (w, h, q) => { const d = Math.sin(t * 11 + q) * 5 * s; return [[x - w, y], [x - w * 0.8 + d, y - h * 0.55], [x - w * 0.2, y - h * 0.8], [x + d * 1.4, y - h], [x + w * 0.3, y - h * 0.7], [x + w * 0.85 + d, y - h * 0.5], [x + w, y]]; };
  inkLine(g, P(38 * s, 78 * s, 0), 1, c ? c[0] : '#ff7a3c', PCB_INK, 2.4); inkLine(g, P(26 * s, 54 * s, 2), 2, c ? c[1] : '#ffc233', null, 0); inkLine(g, P(14 * s, 30 * s, 4), 3, '#fff3a0', null, 0);
}
PC_PLAY[2] = {
  word: '톡… 톡…', ask: '졸면 톡! 깨워!', hint: { k: 'tap', x: 195, y: 250 }, begin: 'use',
  bg: ['#3a4590', '#2d3a5e', 400],
  win: '노릇하다. 자면서 구웠다.', ng: '…이거 김이야?',
  make(lv, fast) {
    const h = [130, 110, 95, 80][lv], Te = 6.5 / fast,   /* 익는 속도는 fast가 커져도 이기도록 아래에서 맞춘다 */ top = PCB_FIRE - h, FX = [];
    let tt = 0, y = top - 26, dy = y, cook = 0, burn = 0, lt = -1, wake = 0, how = 0, charred = 0, st = 0, nodN = 0;
    const NODS = []; if (lv > 1) for (let k = 0, t0 = 1.0 + Math.random() * 0.6; k < 5; k++, t0 += 1.1 + Math.random() * 0.9) NODS.push(t0 / Math.min(fast, 1.25));   // 고개가 툭 떨어진다: 먼저 고개가 흔들린다
    const sink = () => (38 + 7 * tt) * (1 + 0.45 * Math.sin(tt * 2.1)) * (1 + (fast - 1) * 0.8);   // 고개가 떨어지는 속도도 fast로 빨라진다
    const o = {
      T: 6.5, late: false, done: null,
      update(dt) {
        tt += dt; pcbStep(FX, dt); wake = Math.max(0, wake - dt * 3.5); dy += (y - dy) * Math.min(1, dt * 26);
        if (o.done !== null) { lt += dt; if (how === 2 && lt > 0.3) { y = Math.min(PCB_FIRE + 34, y + 420 * dt); dy = y; charred = clamp((lt - 0.55) / 0.3, 0, 1); if (!o.pf && y > PCB_FIRE + 20) { o.pf = 1; pcbSpark(FX, 292, PCB_FIRE + 10, 10, ['#ff9d2e', '#2c2140', '#fff'], 200, 0.8); beep(140, 0.3, 'sawtooth', 0.1, 0.5); } } return; }
        if (nodN < NODS.length && tt >= NODS[nodN]) { y += lv > 2 ? 34 : 26; nodN++; wake = 0; pcbSpark(FX, 120, 190, 3, ['#cfe6fb'], 60, 0.4); }
        y += sink() * dt; const inb = y >= top && y <= PCB_FIRE; if (inb) { cook += dt / (0.9 * Te / Math.sqrt(fast)); st += dt; if (Math.random() < dt * 14) pcbSpark(FX, 290 + (Math.random() - 0.5) * 20, y - 22, 1, ['#fff', '#ffe27a'], 40, 0.5); }
        if (y > PCB_FIRE + 8) { burn += dt; charred = Math.min(1, burn / 0.5); if (burn > 0.5) { o.done = false; how = 1; lt = 0; shake(6); buzz([40, 30, 80]); beep(130, 0.4, 'sawtooth', 0.12, 0.5); pcbSpark(FX, 290, y, 10, ['#2c2140', '#6a6a7a'], 160, 0.9); return; } } else burn = Math.max(0, burn - dt * 2);
        if (tt >= Te) { if (cook >= 0.6) { o.done = true; lt = 0; beep(880, 0.2, 'triangle', 0.13, 1.5); pcbSpark(FX, 290, y - 30, 12, ['#fff27a', '#ffb3d1'], 220, 0.9, 1); } else { o.done = false; how = 2; lt = 0; beep(200, 0.3, 'sine', 0.1, 0.7); } }
      },
      down() { if (o.done !== null) return; y = Math.max(96, y - 42); wake = 1; pcbSpark(FX, 290, y + 6, 5, ['#fff', '#ffe27a'], 120, 0.4); beep(520, 0.07, 'triangle', 0.1, 1.3); buzz(12); }, move() {}, up() {},
      draw(g) {
        const t = tt; pcbNight(g, '#3a4590', '#4a4f9c', t, 30, 4, 250, 400); pcbMoon(g, 52, 58, 20);
        inkLine(g, [[-140, 720], [-140, 392], [-40, 380], [90, 378], [200, 392], [310, 380], [420, 388], [530, 392], [530, 720]], 3, '#2d3a5e', PCB_INK, 2.2); pcbHill(g, 440, 5, '#26324f', 6, null);
        pcbMush(g, 354, 520, 1.3, '#ff9d7a', 7);
        inkLine(g, [[10, 548], [96, 424], [182, 548]], 3, '#e8a24c', PCB_INK, 2.6); inkLine(g, [[70, 548], [96, 470], [122, 548]], 4, '#4a3350', PCB_INK, 2); inkLine(g, [[96, 424], [96, 404], [120, 412], [96, 418]], 5, '#e5484d', PCB_INK, 2);
        // 모닥불과 장작
        for (const d of [-1, 1]) inkLine(g, [[290 + d * 56, 428], [290 - d * 10, 396], [290 - d * 4, 414], [290 + d * 56, 440]], 7 + d, '#8a5a38', PCB_INK, 2.4);
        pcbFlame(g, 290, 410, 1.0, t); pcbFlame(g, 258, 412, 0.6, t + 1); pcbFlame(g, 322, 412, 0.6, t + 2);
        // 노릇한 높이 띠(온도계)
        inkLine(g, pcbRR(342, top - 4, 28, h + 12, 8), 4, 'rgba(255,255,255,.85)', PCB_INK, 2.4); inkLine(g, pcbRR(346, top, 20, h, 6), 5, '#ffcf5a', null, 0); inkLine(g, pcbRR(346, PCB_FIRE + 2, 20, 6, 3), 6, '#e5484d', null, 0);
        inkLine(g, [[346, top + h * 0.5], [366, top + h * 0.5]], 7, null, 'rgba(255,255,255,.7)', 2, true);
        // 오졸려: 졸수록 고개가 떨어지고 막대가 내려간다
        const my = clamp(dy, 96, 400), sleepy = pcbU(top, PCB_FIRE, my), win = o.done === true, lose = o.done === false;
        g.save(); g.translate(78, 334); g.scale(1.5, 1.5);
        dcDoll(g, dcKid(CAST[2]), { f: wake > 0 ? 5 : win ? 7 : 2, r: sleepy * 0.14, h: [sleepy * 8, sleepy * 6, 0.1 + sleepy * 0.6 - wake * 0.5 + (nodN < NODS.length && NODS[nodN] - tt < 0.35 && o.done === null ? Math.sin(t * 45) * 0.16 : 0)], H: [[26, -52 + sleepy * 10], [32, -48 + sleepy * 10]], y: sleepy * 4 }); g.restore();
        const hx = 78 + 1.5 * 28, hy = 334 + 1.5 * (-50 + sleepy * 10); inkLine(g, [[hx, hy], [292, my]], 8, null, PCB_INK, 7, true); inkLine(g, [[hx, hy], [292, my]], 9, null, '#a8794a', 4, true);
        if (!win && !lose && sleepy > 0.25 && wake <= 0) { pcbWord(g, 'zZ', 120, 150 - sleepy * 20 + Math.sin(t * 3) * 4, 30 + sleepy * 14, '#cfe6fb', 0.2); }
        if (wake > 0.5) pcbWord(g, '헉!', 130, 150, 34, '#ffd23e', -0.15);
        // 마시멜로
        const c = o.done === false && how === 1 ? 1 : 0, col = charred > 0 ? css(mix(hex('#c98a3a'), [44, 33, 40], Math.max(charred, c))) : cook < 0.6 ? css(mix([255, 255, 255], hex('#e9b45a'), clamp(cook / 0.6, 0, 1))) : css(mix(hex('#e9b45a'), hex('#b9722e'), clamp((cook - 0.6) / 0.5, 0, 1)));
        g.save(); g.translate(292, my); g.rotate(-0.15 + Math.sin(t * 5) * 0.03); inkLine(g, pcbRR(-24, -18, 48, 36, 14), 3, col, PCB_INK, 2.8); inkLine(g, [[-14, -8], [10, -8]], 4, null, 'rgba(255,255,255,.55)', 3, true); g.restore();
        if (cook > 0.04 && o.done === null) { g.strokeStyle = `rgba(255,255,255,${0.25 + clamp(cook, 0, 0.8) * 0.6})`; g.lineWidth = 3 + cook * 3; g.lineCap = 'round'; for (let k = -1; k <= 1; k++) { const ph = (t * 0.9 + k * 0.33) % 1; g.beginPath(); g.moveTo(292 + k * 14, my - 26 - ph * 10); g.bezierCurveTo(292 + k * 14 + 10, my - 40 - ph * 30, 292 + k * 14 - 10, my - 50 - ph * 40, 292 + k * 14, my - 70 - ph * 50); g.stroke(); } }
        if (lose && how === 1) pcbWord(g, '치익…', 292, my - 40, 34, '#ffd6e0', 0.1);
        if (lose && how === 2 && lt < 0.7) dcSay(g, '아직 하얘!', 210, 150, 30, 270, Math.min(my, 300) - 30);
        if (lose && how === 2 && lt > 0.6) pcbWord(g, '치익…', 292, PCB_FIRE - 30, 34, '#ffd6e0', 0.1);
        if (win) { pcbWord(g, '냠!', 292, my - 44, 40, '#fff27a', -0.1); }
        // 익은 정도는 막대 없이 마시멜로의 색(하양 → 노릇)과 김으로만 보여 준다
        pcbFx(g, FX);
      },
      test: { view: () => ({ y: dy, top, bottom: PCB_FIRE, cook, h, te: Te - tt }) },
    };
    return o;
  },
  still(g, won) {
    pcbNight(g, '#3a4590', '#4a4f9c', 0, 34, 6, 380, 390); pcbMoon(g, 330, 56, 24);
    if (won) {
      // 가까이에서: 졸고 있는 얼굴 옆에 노릇하게 구워진 마시멜로가 크게
      pcbHill(g, 330, 5, '#2d3a5e', 3); castHead(g, CAST[2], 112, 270, 4.4, 2); pcbZ(g, 190, 160, 0.4, '#cfe6fb');
      inkLine(g, [[190, 330], [316, 160]], 1, null, PCB_INK, 12, true); inkLine(g, [[190, 330], [316, 160]], 2, null, '#a8794a', 7, true);
      g.save(); g.translate(300, 150); g.rotate(-0.5); inkLine(g, pcbRR(-58, -44, 116, 88, 30), 3, '#e9b45a', PCB_INK, 4); inkLine(g, pcbRR(-44, -32, 80, 30, 14), 4, 'rgba(255,230,160,.7)', null, 0); inkLine(g, [[-40, 14], [38, 18]], 5, null, 'rgba(160,90,30,.4)', 4, true); g.restore();
      for (const [x, y] of [[350, 90], [260, 70], [352, 220]]) inkLine(g, dcStar(x, y, 11), x, '#fff27a', PCB_INK, 1.6);
    } else {
      // 올려다본 각도: 새까맣고 납작한 마시멜로가 김처럼 걸려 있다
      pcbHill(g, 346, 5, '#2d3a5e', 3); g.save(); g.translate(205, 130); g.rotate(-0.06);
      inkLine(g, [[-120, -64], [118, -70], [126, 62], [-112, 70]], 1, '#25222e', PCB_INK, 5); g.strokeStyle = 'rgba(160,170,200,.35)'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 7; i++) { g.moveTo(-104, -50 + i * 18); g.quadraticCurveTo(0, -56 + i * 18 + (i % 2) * 10, 108, -48 + i * 18); } g.stroke(); inkLine(g, [[-90, -50], [-30, -54]], 2, null, 'rgba(255,255,255,.4)', 5, true); g.restore();
      inkLine(g, [[205, 200], [205, 330]], 3, null, PCB_INK, 10, true); inkLine(g, [[205, 200], [205, 330]], 4, null, '#a8794a', 5, true);
      for (const x of [150, 236, 312]) { inkLine(g, [[x, 112], [x - 8, 80], [x + 8, 52], [x - 6, 22]], x, null, 'rgba(210,215,235,.6)', 8, true); }
      castHead(g, CAST[2], 92, 330, 3.4, 2); pcbFlame(g, 300, 380, 1.1, 0, ['#ff7a3c', '#ffc233']);
    }
  },
};

// 사진은 390×390 안에서 끝난다. 아래로 넘치는 땅은 잘라 낸다
for (const n of [10, 7, 12, 15, 6, 14, 4, 2]) { const f = PC_PLAY[n].still; PC_PLAY[n].still = (g, won) => { g.save(); g.beginPath(); g.rect(0, 0, 390, 390); g.clip(); f(g, won); g.restore(); }; }
