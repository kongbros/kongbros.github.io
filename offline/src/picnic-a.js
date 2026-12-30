// 우리 반 소풍 놀이 여덟: 1 휴게소(금방가 배고파 한입만 신나라), 2 바닷가(최고봉 왕눈이 방방이 고함찬). 설계는 docs/games/picnic.md
// 바깥 이름은 pca·PCA_로 시작한다. PC_PLAY는 picnic.js가 선언하고 여기서는 넣기만 한다.
const PCA_INK = CAST_INK, pcaKids = {};
const pcaKid = n => pcaKids[n] || (pcaKids[n] = dcKid(CAST[n]));
const pcaEase = f => f * f * (3 - 2 * f), pcaSin = (a, b, t) => a + (b - a) * (0.5 + 0.5 * Math.sin(t));
// 전신 인형. (x, y)가 두 발 사이. 뼈 자리를 돌려준다
function pcaDoll(g, n, x, y, s, pose, flip, who) {
  g.save(); g.translate(x, y); g.scale(flip ? -s : s, s); dcDoll(g, who || pcaKid(n), pose); g.restore();
  return dcBones(Object.assign({}, DC_STAND, pose));
}
// 손글씨 한 낱말. 흰 테두리를 둘러 어느 바탕에서도 읽힌다
function pcaWord(g, s, x, y, size, c, rot, alpha) {
  g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (alpha !== undefined) g.globalAlpha = alpha;
  g.font = `700 ${size}px Gaegu,sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = Math.max(3, size * 0.26); g.strokeStyle = '#fff'; g.strokeText(s, 0, 0); g.fillStyle = c || PCA_INK; g.fillText(s, 0, 0); g.restore();
}
// 말풍선. dcSay는 전역 W로 자리를 잡아 상자 폭과 어긋나서 따로 둔다
function pcaSay(g, s, x, y, size, tx, ty) {
  g.font = `700 ${size}px Gaegu,sans-serif`; g.textAlign = 'center'; const w = g.measureText(s).width + size, h = size * 1.5, l = x - w / 2, r = x + w / 2, top = y - h / 2, low = y + h / 2, under = ty > y, e = under ? low : top, a = clamp(tx, l + 14, r - 14);
  const tail = (d, k) => { g.beginPath(); g.moveTo(a - k, e + d); g.lineTo(tx, ty); g.lineTo(a + k, e + d); };
  g.lineJoin = 'round'; tail(0, 7); g.strokeStyle = PCA_INK; g.lineWidth = 5; g.stroke();
  inkLine(g, [[l + 9, top], [r - 9, top], [r, top + 9], [r, low - 9], [r - 9, low], [l + 9, low], [l, low - 9], [l, top + 9]], 5, '#fff', PCA_INK, 2.6);
  tail(under ? -3 : 3, 6); g.fillStyle = '#fff'; g.fill(); g.fillStyle = PCA_INK; g.fillText(s, x, y + size * 0.3);
}
const pcaShadow = (g, x, y, rx, a) => { g.beginPath(); g.ellipse(x, y, rx, rx * 0.26, 0, 0, 7); g.fillStyle = `rgba(44,33,64,${a === undefined ? 0.16 : a})`; g.fill(); };
function pcaCloud(g, x, y, s, c) {
  const B = [[0, 0, 22], [24, -8, 28], [52, 0, 22], [26, 8, 20]];
  for (const pass of [0, 1]) for (const [dx, dy, r] of B) { g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, 7); if (pass) { g.fillStyle = c || '#fff'; g.fill(); } else { g.strokeStyle = PCA_INK; g.lineWidth = 3.4; g.stroke(); } }
}
// 가루·글자·반짝임. 놀이마다 배열 하나를 쥐고 update에서 pcaStep, draw에서 pcaFx
function pcaPut(P, x, y, vx, vy, c, t, r, k, s) { P.push({ x, y, vx, vy, c, t, m: t, r, k: k || 'sq', s, a: Math.random() * 6 }); }
function pcaBurst(P, x, y, n, c, sp, t, r, k) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = sp * (0.35 + Math.random() * 0.65); pcaPut(P, x, y, Math.cos(a) * v, Math.sin(a) * v - sp * 0.35, c, t * (0.6 + Math.random() * 0.4), r * (0.7 + Math.random() * 0.6), k); } }
function pcaStep(P, dt) {
  for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t -= dt; if (p.t <= 0) { P.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; if (p.k === 'feather') { p.vy += 160 * dt; p.vx *= 0.99; } else if (p.k !== 'txt' && p.k !== 'ring' && p.k !== 'air') p.vy += 700 * dt; p.a += dt * 6; }
}
function pcaFx(g, P) {
  for (const p of P) {
    const f = p.t / p.m; g.globalAlpha = Math.min(1, f * 2.2);
    if (p.k === 'txt') pcaWord(g, p.s, p.x, p.y, p.r * (1 + (1 - f) * 0.25), p.c, 0, g.globalAlpha);
    else if (p.k === 'ring') { g.beginPath(); g.arc(p.x, p.y, p.r * (2 - f), 0, 7); g.strokeStyle = p.c; g.lineWidth = 4 * f + 1; g.stroke(); }
    else if (p.k === 'star') inkLine(g, dcStar(p.x, p.y, p.r * (0.5 + f * 0.5)), 3, p.c, PCA_INK, 1.4);
    else if (p.k === 'feather') { g.save(); g.translate(p.x, p.y); g.rotate(Math.sin(p.a) * 0.9 + 0.5); g.beginPath(); g.ellipse(0, 0, p.r, p.r * 0.32, 0, 0, 7); g.fillStyle = p.c; g.fill(); g.strokeStyle = PCA_INK; g.lineWidth = 1.2; g.stroke(); g.restore(); }
    else if (p.k === 'dot' || p.k === 'air') { g.beginPath(); g.arc(p.x, p.y, p.r * (0.4 + f * 0.6), 0, 7); g.fillStyle = p.c; g.fill(); g.strokeStyle = PCA_INK; g.lineWidth = 1.3; g.stroke(); }
    else { g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-p.r / 2, -p.r / 2, p.r, p.r); g.strokeStyle = PCA_INK; g.lineWidth = 1.2; g.strokeRect(-p.r / 2, -p.r / 2, p.r, p.r); g.restore(); }
  }
  g.globalAlpha = 1;
}
// 끝난 뒤 흐른 시간. 끝나기 전에는 -1. 뼈대가 done을 넣은 때를 처음 본 순간부터 잰다
function pcaTail(o, t) { if (o.done === null) return -1; if (o.te === undefined) o.te = t; return t - o.te; }

// 개: 달릴 때는 ph가 뛰는 박자, sit이면 앉아서 올려다본다
function pcaDog(g, x, y, s, dir, ph, sit) {
  g.save(); g.translate(x, y); g.scale(dir * s, s); g.lineJoin = g.lineCap = 'round';
  const C = '#e3b377', D = '#a9703c', a = Math.sin(ph) * 7, b = Math.abs(Math.cos(ph)) * 4;
  inkLine(g, [[-17, -20 - b], [-27, -33 + a * 0.5 - b], [-22, -36 + a * 0.5 - b], [-12, -26 - b]], 1, C, PCA_INK, 2);
  if (sit) { inkLine(g, inkRound(-3, -16, 16, 12, 17), 2, C, PCA_INK, 2); for (const x0 of [-4, 6]) dcTube(g, [[x0, -8], [x0 + 2, -1]], 5, C); }
  else { for (const [x0, d] of [[-13, 1], [-6, -1], [8, -1], [15, 1]]) dcTube(g, [[x0, -14 - b], [x0 + d * a, -2 - Math.max(0, -d * a) * 0.5]], 4.4, C); inkLine(g, inkRound(0, -22 - b, 19, 14, 11), 2, C, PCA_INK, 2); }
  const hy = sit ? -36 : -32 - b;
  inkLine(g, inkRound(19, hy, 11, 12), 3, C, PCA_INK, 2);
  inkLine(g, [[24, hy + 1], [34, hy + 3], [33, hy + 9], [23, hy + 10]], 4, '#f3d3a0', PCA_INK, 2);
  dcOval(g, 34, hy + 3.5, 2.6, 2, PCA_INK, 0); dcOval(g, 13, hy - 8, 4, 8, D, 2, 0.4); inkDots(g, [[21, hy - 3]], 1.9, PCA_INK);
  if (!sit) inkLine(g, [[26, hy + 10], [27, hy + 15 + Math.abs(a) * 0.4], [30, hy + 11]], 5, '#ff7b8f', PCA_INK, 1.4);
  g.restore();
}
// 할아버지: 달팽이만큼 느리다. 지팡이는 손 자리를 따라 그린다
const PCA_OLD = {
  col: '#a8b8a2', sl: '#a8b8a2', pant: '#6b6a73', cl: 3,
  face(g) {
    for (const d of [-1, 1]) dcOval(g, d * 16, 1, 5, 6, '#f4f1ea');
    dcOval(g, 0, 0, 17, 17, '#f1cfb0', 2.2); inkLine(g, [[-17, -4], [-15, -14], [-6, -19], [6, -19], [15, -14], [17, -4], [10, -9], [0, -7], [-10, -9]], 1, '#f4f1ea', PCA_INK, 2);
    for (const d of [-1, 1]) inkLine(g, [[d * 3, -6], [d * 10, -8]], 2, null, '#f4f1ea', 3.6, true);
    inkDots(g, [[-6, 0], [6, 0]], 1.9, PCA_INK); inkLine(g, [[-9, 8], [0, 6], [9, 8], [5, 12], [-5, 12]], 4, '#f4f1ea', PCA_INK, 1.5);
    inkLine(g, [[-17, -9], [-12, -22], [6, -23], [17, -10], [10, -12], [-8, -12]], 3, '#7a8aa6', PCA_INK, 2);
  },
  rear(g) { dcOval(g, 0, 0, 17, 17, '#f1cfb0', 2.2); inkLine(g, [[-17, -4], [-12, -22], [6, -23], [17, -4], [14, 6], [-14, 6]], 3, '#7a8aa6', PCA_INK, 2); },
};

PC_PLAY[3] = {
  word: '톡톡톡!', ask: '빨리 두드려!', hint: { k: 'mash', x: 195, y: 430 }, begin: 'use',
  bg: ['#cfeaf7', '#c4bfb2', 262], win: '다녀왔다. 넌 아직이야?', ng: '문 앞에서 멈췄다. 아무 말도 안 했다.',
  make(lv, fast) {
    const GOAL = Math.min([14, 16, 17, 20][lv], Math.floor((lv === 3 ? 20 : 17) / fast)), X0 = 58, X1 = 312, SP = (X1 - X0) / GOAL, P = [];
    let n = 0, x = X0, tx = X0, last = -9, lastB = -9, now = 0, gx = 175, gph = 0;
    const BACK = [0, 0, 0.5, 0.26][lv], o = {
      T: 5, late: false, done: null,
      update(dt) {
        const t = now += dt, e = pcaTail(o, t);
        if (BACK && n > 0 && o.done === null && t - last > BACK && t - lastB > BACK) { n--; tx = X0 + n * SP; lastB = t; pcaBurst(P, x - 14, 372, 2, '#e4ddcb', 60, 0.3, 6); }
        if (o.done === false && e > 0.3 && gx < 320) gx += dt * 250; if (o.done === false && gx >= 300 && !o.gd) { o.gd = 1; pcaPut(P, 322, 150, 0, -30, '#7a8aa6', 0.8, 50, 'txt', '쾅…'); }
        x += (tx - x) * Math.min(1, dt * 16); gx += dt * 7; gph += dt * 2;
        if (e < 0 && t - last > 0.22 && x < tx - 0.5) last = t - 0.2;
        pcaStep(P, dt);
        if (e >= 0.17 && !o.sl) { o.sl = 1; pcaBurst(P, 322, 340, 8, '#d9d2c2', 150, 0.5, 8); if (o.done) { shake(5); buzz(30); beep(120, 0.14, 'square', 0.1); pcaPut(P, 322, 150, 0, -30, '#e5484d', 0.8, 52, 'txt', '쾅!'); } }
      },
      down() {
        if (o.done !== null) return; n++; tx = Math.min(X1, X0 + n * SP); last = now;
        pcaBurst(P, x - 14, 372, 3, '#e4ddcb', 90, 0.35, 8); if (n % 4 === 0) pcaPut(P, x + 6, 180, 18, -42, '#fff', 0.5, 20, 'txt', '톡'); beep(260 + (n % 6) * 40, 0.05, 'square', 0.05); buzz(6);
        if (n >= GOAL) o.done = true;
      },
      move() {}, up() {},
      draw(g) {
        pcaGoGround(g, o.done === true ? Math.max(0, now - (o.te === undefined ? now : o.te)) : -1, o.done === false);
        const e = o.te === undefined ? -1 : now - o.te, run = now - last < 0.2 && o.done === null, par = n & 1, out = o.done && e > 0.12;
        // 할아버지와 개
        const gp = Math.floor(gph) & 1;
        if (gx < 300) pcaDoll(g, 0, gx, 300, 1.3, { r: 0.3, h: [6, 4, 0.1], f: 0, L: [0.1, 0.3], R: [0.5, 0.2], l: gp ? [-10, 0] : [-6, -3], m: gp ? [10, -3] : [8, 0], y: gp ? 0 : 1 }, false, PCA_OLD);
        if (gx < 300) { g.strokeStyle = PCA_INK; g.lineWidth = 3; g.beginPath(); g.moveTo(gx + 34, 262); g.lineTo(gx + 38, 300); g.stroke(); pcaShadow(g, gx, 301, 30); }
        const dd = (now * 0.43) % 2, dx = 70 + (dd < 1 ? dd : 2 - dd) * 260, dir = dd < 1 ? 1 : -1;
        if (o.done === false && e >= 0) { pcaShadow(g, dx, 397, 42); pcaDog(g, 330, 396, 1.6, -1, 0, true); } else { pcaShadow(g, dx, 397, 42); pcaDog(g, dx, 396, 1.6, dir, now * 16, false); }
        // 금방가
        const k = 1.8, sk = o.done === false && e >= 0.1;
        pcaShadow(g, x, 378, 38);
        if (!out) {
          const pose = sk ? { y: 3, l: [3, 0], m: [-3, 0], H: [[-9, -30], [9, -30]], f: 6, sweat: now * 0.9, h: [0, 2, 0] } : run || o.done ? { r: 0.2, y: -Math.abs(Math.sin(now * 40)) * 5, l: par ? [-16, 0] : [-17, -9], m: par ? [18, -9] : [14, 0], L: par ? [-1, -1.7] : [-1.1, -1.9], R: par ? [1.2, 1.9] : [0.9, 1.4], f: 5 } : { f: 6, sweat: now * 0.9, y: Math.abs(Math.sin(now * 16)) * 2, r: -0.05, l: [-5, 0], m: [5, 0], H: [[-9, -30], [9, -30]], h: [0, 1, 0] };
          pcaDoll(g, 3, x, 376, k, pose);
          if (sk) pcaSay(g, '…', x + 10, 150, 34, x + 4, 188);
        }
        pcaFx(g, P);
      },
      test: { snap: () => ({ n, goal: GOAL, x }) },
    };
    return o;
  },
  still(g, won) { pcaGoStill(g, won); },
};
// 휴게소: 화장실 건물과 뽑기 기계. 노는 높이는 가라앉힌 색
function pcaGoGround(g, e, lost) {
  for (const [x, w, c] of [[-20, 190, '#c4e2b4'], [120, 170, '#b6dba5'], [250, 190, '#c4e2b4']]) { g.beginPath(); g.ellipse(x + w / 2, 262, w / 2, 46, 0, Math.PI, 0); g.fillStyle = c; g.fill(); }
  g.fillStyle = '#c4bfb2'; g.fillRect(0, 262, 390, 140);
  g.strokeStyle = '#d6d1c4'; g.lineWidth = 4; g.setLineDash([22, 18]); for (const y of [290, 332, 372]) { g.beginPath(); g.moveTo(0, y); g.lineTo(390, y); g.stroke(); } g.setLineDash([]);
  // 뽑기 기계
  inkLine(g, inkBox(22, 218, 52, 44), 2, '#e0675f', PCA_INK, 2.2); inkLine(g, inkBox(30, 244, 20, 10), 3, '#5a4a5e', PCA_INK, 1.6); dcOval(g, 63, 236, 5, 5, '#ffd23e', 1.6);
  dcOval(g, 48, 202, 24, 22, 'rgba(230,246,255,.9)', 2.2); inkDots(g, [[38, 208], [50, 212], [58, 202], [44, 196], [54, 190], [36, 198]], 5.4, '#7fb2e5'); inkDots(g, [[50, 205], [42, 210], [60, 210]], 5.4, '#ffd23e'); inkDots(g, [[44, 203], [57, 196]], 5.4, '#ff8fb0');
  // 화장실
  inkLine(g, inkBox(262, 150, 122, 112), 3, '#efe4cf', PCA_INK, 2.4); inkLine(g, [[254, 152], [323, 124], [392, 152]], 4, '#a07c62', PCA_INK, 2.4);
  dcOval(g, 323, 143, 16, 16, '#4f8fe0', 2.2); g.fillStyle = '#fff'; g.font = '700 17px Gaegu,sans-serif'; g.textAlign = 'center'; g.fillText('WC', 323, 149);
  inkLine(g, inkBox(274, 186, 22, 20), 5, '#cfe9f7', PCA_INK, 1.8); inkLine(g, inkBox(350, 186, 22, 20), 6, '#cfe9f7', PCA_INK, 1.8);
  const open = e >= 0 && e < 0.2 && !lost;
  inkLine(g, inkBox(300, 190, 42, 72), 7, open ? '#ffe9a8' : '#6aa7a0', PCA_INK, 2.2);
  if (!open) { inkLine(g, inkBox(305, 196, 32, 26), 8, '#8fc7c0', PCA_INK, 1.4); dcOval(g, 335, 232, 2.6, 2.6, '#ffd23e', 1.2); }
  else { inkLine(g, [[300, 190], [316, 196], [316, 258], [300, 262]], 9, '#4f8a84', PCA_INK, 2.2); inkLine(g, [[322, 200], [336, 200], [336, 258], [322, 258]], 10, '#fff7c9', 0); }
  const red = lost || (e >= 0.2);
  dcOval(g, 321, 181, 7, 4.2, red ? '#e5484d' : '#6fd08c', 1.8);
}
function pcaGoStill(g, won) {
  g.fillStyle = won ? '#d9eef8' : '#e7e3da'; g.fillRect(0, 0, 390, 390); g.fillStyle = won ? '#c9c4b6' : '#bdb7a9'; g.fillRect(0, 300, 390, 90);
  if (won) {
    for (const [x, w, c] of [[40, 220, '#c4e2b4'], [250, 200, '#b6dba5']]) { g.beginPath(); g.ellipse(x + w / 2, 170, w / 2, 40, 0, Math.PI, 0); g.fillStyle = c; g.fill(); }
    inkLine(g, inkBox(250, 60, 150, 240), 3, '#efe4cf', PCA_INK, 2.6); inkLine(g, [[240, 64], [325, 28], [410, 64]], 4, '#a07c62', PCA_INK, 2.6);
    dcOval(g, 325, 78, 20, 20, '#4f8fe0', 2.4); g.fillStyle = '#fff'; g.font = '700 22px Gaegu,sans-serif'; g.textAlign = 'center'; g.fillText('WC', 325, 86);
    inkLine(g, [[290, 120], [296, 300], [352, 300], [352, 120]], 7, '#fff7c9', PCA_INK, 2.4); inkLine(g, [[352, 120], [376, 130], [376, 296], [352, 300]], 9, '#4f8a84', PCA_INK, 2.4); dcOval(g, 322, 108, 8, 5, '#6fd08c', 2);
    // 줄 선 할아버지와 개
    pcaDoll(g, 0, 70, 300, 1.0, { r: 0.3, h: [6, 4, 0.1], f: 0, L: [0.1, 0.3], R: [0.5, 0.2] }, false, PCA_OLD); g.strokeStyle = PCA_INK; g.lineWidth = 3; g.beginPath(); g.moveTo(98, 266); g.lineTo(101, 300); g.stroke();
    pcaDog(g, 150, 300, 0.9, 1, 0, true); pcaSay(g, '…', 70, 190, 26, 70, 230);
    // 휴지를 끌고 나온 금방가
    g.lineJoin = g.lineCap = 'round'; for (const [c, w] of [[PCA_INK, 14], ['#fff', 10]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(262, 352); g.bezierCurveTo(300, 372, 322, 330, 324, 306); g.bezierCurveTo(326, 292, 340, 318, 336, 346); g.stroke(); }
    g.strokeStyle = '#b9b2c9'; g.lineWidth = 2; for (const [x, y] of [[286, 364], [304, 362], [316, 344], [324, 322], [326, 300], [330, 304], [336, 322]]) { g.beginPath(); g.moveTo(x - 5, y - 4); g.lineTo(x + 5, y + 4); g.stroke(); }
    pcaDoll(g, 3, 232, 352, 2.2, { f: 7, h: [3, 0, -0.1], r: -0.06, H: [[-26, -34], [26, -34]], l: [-12, 0], m: [18, 0] });
    for (const [x, y, r] of [[160, 150, 5], [172, 120, 4], [300, 190, 6]]) inkLine(g, dcStar(x, y, r + 4), 1, '#fff3a3', PCA_INK, 1.4);
  } else {
    inkLine(g, inkBox(200, 0, 190, 330), 3, '#efe4cf', PCA_INK, 2.6);
    inkLine(g, inkBox(238, 26, 112, 300), 7, '#6aa7a0', PCA_INK, 3); inkLine(g, inkBox(252, 44, 84, 90), 8, '#8fc7c0', PCA_INK, 1.8); dcOval(g, 326, 190, 6, 6, '#ffd23e', 1.6);
    inkLine(g, inkBox(250, 150, 90, 36), 2, '#fff', PCA_INK, 2.4); g.fillStyle = '#e5484d'; g.font = '700 28px Gaegu,sans-serif'; g.textAlign = 'center'; g.fillText('사용 중', 295, 177); dcOval(g, 295, 20, 11, 7, '#e5484d', 2.4);
    pcaDog(g, 330, 345, 1.4, -1, 0, true); pcaDoll(g, 3, 150, 352, 2.5, { y: 5, l: [4, 0], m: [-4, 0], H: [[-9, -26], [9, -26]], f: 6, sweat: 0.6, h: [0, 4, 0], r: 0.02 });
    pcaSay(g, '…', 150, 70, 34, 150, 118);
  }
}

// ── 배고파: 받아먹기 ──
// 먹거리: 0 핫바 1 호두과자 2 떡 3 귤 4 냅킨 5 슬리퍼. (x, y)가 가운데, 한 칸이 대략 지름 28
function pcaFood(g, k, x, y, s, rot) {
  g.save(); g.translate(x, y); g.rotate(rot || 0); g.scale(s, s); g.lineJoin = g.lineCap = 'round';
  if (k === 0) { inkLine(g, [[-2.4, 8], [-2.4, 24], [2.4, 24], [2.4, 8]], 1, '#e8d2a0', PCA_INK, 1.6); inkLine(g, [[-8, -20], [8, -20], [10, -14], [10, 6], [6, 11], [-6, 11], [-10, 6], [-10, -14]], 2, '#d8573c', PCA_INK, 2); inkLine(g, [[-4, -14], [-4, 3]], 3, null, '#f59a7f', 2.4, true); }
  else if (k === 1) { inkLine(g, inkRound(0, 0, 13, 12, 11), 2, '#d79a45', PCA_INK, 2); inkLine(g, [[-8, -4], [0, 1], [8, -4]], 3, null, '#a36a28', 1.8, true); inkLine(g, [[-6, 6], [0, 2], [6, 6]], 4, null, '#a36a28', 1.8, true); }
  else if (k === 2) { inkLine(g, [[-15, -8], [15, -8], [18, -4], [18, 4], [15, 8], [-15, 8], [-18, 4], [-18, -4]], 3, '#fffaf2', PCA_INK, 2); inkLine(g, [[-4, -8], [-4, 8]], 4, null, '#ff9eb8', 5, true); inkDots(g, [[-11, -2], [-9, 3], [6, -3], [11, 2]], 1.4, '#8a6a52'); }
  else if (k === 3) { g.scale(1.3, 1.3); castSnack(g, 3, 0, 0); }
  else if (k === 4) { inkLine(g, [[-14, -9], [12, -12], [14, 8], [-12, 11]], 5, '#fff', PCA_INK, 2); inkLine(g, [[-12, -2], [13, -2]], 6, null, '#d5d9e8', 1.4, true); inkDots(g, [[7, 5]], 2.6, '#e5484d'); }
  else { inkLine(g, inkRound(0, 0, 12, 12, 17), 5, '#4f8fe0', PCA_INK, 2); inkLine(g, [[-8, -3], [0, -11], [8, -3]], 6, null, '#ffd23e', 4.6, true); inkDots(g, [[0, 7]], 2, '#fff'); }
  g.restore();
}
// 배고파의 큰 얼굴. (x, y)가 얼굴 한가운데, s는 배율, mouth는 입이 열린 정도(0~1), cheek는 볼이 부푼 만큼
function pcaBigFace(g, n, x, y, s, look, mouth, cheek) {
  const c = CAST[n], sk = '#ffdfc0';
  if (cheek) for (const d of [-1, 1]) { g.save(); g.translate(x + d * (30 * s * 0.55 + cheek * 0.5), y + 6 * s); inkLine(g, inkRound(0, 0, 9 * s * 0.55 + cheek, 14, 10 * s * 0.55 + cheek * 0.8), 3, sk, PCA_INK, 2.2); g.restore(); }
  castHead(g, c, x, y, s, look);
  if (mouth > 0) {
    const my = y + 9.5 * s, rx = 9 * s * (0.8 + mouth * 0.3), ry = 2 * s + 8.5 * s * mouth;
    inkLine(g, inkRound(x, my, rx, 16, ry), 4, '#6b1f2e', PCA_INK, 2.4); g.save(); g.beginPath(); g.ellipse(x, my, rx, ry, 0, 0, 7); g.clip(); dcOval(g, x, my + ry * 0.75, rx * 0.7, ry * 0.5, '#ff8fa3', 0); g.restore();
    if (mouth > 0.4) inkLine(g, inkBox(x - rx * 0.62, my - ry + 1, rx * 1.24, ry * 0.3), 5, '#fff', 0, 0);
  }
}
PC_PLAY[13] = {
  word: '쓱쓱!', ask: '입을 옮겨 받아!', hint: { k: 'drag', x: 140, y: 430, x2: 250, y2: 430 }, begin: 'tap',
  bg: ['#ffe9c7', '#c99660', 394], win: '이제 간식 먹을 차례다.', ng: '냅킨도 먹을 만했다.',
  make(lv, fast) {
    const SPD = fast * [1, 1, 1.2, 1.45][lv], NF = [5, 6, 7, 8][lv], NEED = [4, 5, 6, 7][lv], ND = [0, 1, 2, 3][lv], FALL = 1.05 / SPD, GAP = [0.78, 0.74, 0.53, 0.52][lv] / SPD, MY = 369, FY = 338, HW = 33, GX = 1.25, P = [];
    // 순서: 먹거리 NF개 사이에 방해꾼. 방해꾼 바로 뒤의 것은 0.35초 뒤에 떨어져 퉤퉤하면 놓친다
    const kinds = Array.from({ length: NF }, (_, i) => ({ k: [0, 1, 2, 3][i % 4], bad: false })); const dpos = [2, 4, 6].slice(0, ND);
    dpos.forEach((p, i) => kinds.splice(Math.min(p + i, kinds.length), 0, { k: i % 2 ? 4 : 5, bad: true }));
    let at = 0.4 / SPD, px = 195; const items = kinds.map((q, i) => {
      const prevBad = i && kinds[i - 1].bad; if (i) at += prevBad ? 0.38 / SPD : GAP;
      let x; for (let tries = 0; tries < 30; tries++) { x = rnd(64, 326); const dx = Math.abs(x - px); if (dx <= [190, 220, 250, 250][lv] && (!prevBad || dx >= 90) && (i === 0 || dx >= 50)) break; }
      px = x; return Object.assign(q, { x, spawn: at, land: at + FALL, st: 0, y: -40, rot: rnd(-1, 1), spin: rnd(-3, 3), vx: 0, vy: 0 });
    });
    const o = { T: (items[items.length - 1].land + 0.6) * fast, late: false, done: null }, S = { mx: 195, fx: 195, eaten: 0, miss: 0, chew: 0, block: 0, now: 0, bulge: 0, pose: 0 };
    const tell = () => { const left = items.filter(it => !it.bad && it.st === 0).length; if (S.eaten >= NEED) o.done = true; else if (S.eaten + left < NEED) o.done = false; };
    o.update = (dt) => {
      const t = S.now += dt, e = pcaTail(o, t); S.chew = Math.max(0, S.chew - dt); S.block = Math.max(0, S.block - dt); S.bulge += (S.eaten * 5 - S.bulge) * Math.min(1, dt * 12);
      for (const it of items) {
        if (it.st === 0 && t >= it.spawn) {
          const p = Math.min(1, (t - it.spawn) / FALL); it.y = -40 + (MY + 40) * p * p; it.rot += it.spin * dt;
          if (p >= 1 && e < 0) {
            if (Math.abs(it.x - S.mx) < HW && S.block <= 0) {
              if (it.bad) { it.st = 3; it.vx = rnd(-120, 120); it.vy = -420; S.block = 0.4; S.chew = 0.3; S.pose = -1; pcaPut(P, it.x, MY - 50, 0, -40, '#e5484d', 0.6, 40, 'txt', '퉤!'); shake(4); buzz([20, 40, 20]); beep(150, 0.12, 'sawtooth', 0.08, 0.6); }
              else { it.st = 1; S.eaten++; S.chew = 0.28; S.pose = 1; pcaBurst(P, it.x, MY - 6, 4, '#ffe08a', 140, 0.4, 6); buzz(12); beep(380 + S.eaten * 60, 0.09, 'triangle', 0.1); tell(); }
            } else { it.st = 2; it.vy = -200 - rnd(0, 120); it.vx = rnd(-60, 60); if (!it.bad) { S.miss++; pcaBurst(P, it.x, MY + 20, 3, '#e8c9a0', 90, 0.4, 6); tell(); } }
          }
        } else if (it.st === 2 || it.st === 3) { it.vy += 1500 * dt; it.y += it.vy * dt; it.x += it.vx * dt; it.rot += it.spin * 3 * dt; if (it.st === 2 && it.y > 392) { it.y = 392; it.vy *= -0.35; if (Math.abs(it.vy) < 40) it.vy = 0; } }
      }
      pcaStep(P, dt);
      if (e >= 0 && !o.fx) { o.fx = 1; if (o.done) { pcaPut(P, S.mx + 20, FY - 70, 0, -50, '#e5484d', 0.9, 44, 'txt', '꺼억~'); pcaBurst(P, S.mx, FY - 40, 7, '#ffd23e', 220, 0.7, 14, 'star'); buzz([30, 30, 30]); beep(520, 0.2, 'triangle', 0.12, 1.6); } else { pcaPut(P, S.mx, FY - 80, 0, -30, '#7a8aa6', 1.0, 40, 'txt', '꼬르륵'); buzz(60); beep(140, 0.3, 'sawtooth', 0.07, 0.7); } }
    };
    o.down = (x) => { if (o.done !== null) return; S.fx = x; };
    o.move = (x) => { if (o.done !== null) return; S.mx = clamp(S.mx + (x - S.fx) * GX, 56, 334); S.fx = x; };
    o.up = () => {};
    o.draw = g => {
      const t = S.now, e = o.te === undefined ? -1 : t - o.te;
      // 가게 벽: 가로등 전구와 칠판 메뉴판
      for (let i = 0; i < 13; i++) { const x = i * 33 - 4, y = 14 + Math.sin(i * 0.5 + 1) * 3 + (i % 2) * 8; if (i) { g.strokeStyle = 'rgba(44,33,64,.4)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - 33, 14 + Math.sin((i - 1) * 0.5 + 1) * 3 + ((i - 1) % 2) * 8); g.lineTo(x, y); g.stroke(); } dcOval(g, x, y + 5, 4.6, 5.6, ['#ffd23e', '#ffb35c', '#fff2a6'][i % 3], 1.4); }
      inkLine(g, inkBox(14, 56, 96, 74), 1, '#3f5a50', '#b98a52', 5); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2.2; g.lineCap = 'round';
      for (const L of [[[28, 74], [60, 74]], [[28, 90], [50, 90]], [[28, 106], [66, 106]]]) { g.beginPath(); g.moveTo(...L[0]); g.lineTo(...L[1]); g.stroke(); } inkDots(g, [[86, 76]], 6, 'rgba(255,255,255,.75)'); inkLine(g, [[80, 98], [96, 98], [96, 114], [80, 114]], 3, null, 'rgba(255,200,160,.9)', 2.4);
      // 떨어질 자리의 그림자
      for (const it of items) if (it.st === 0 && t >= it.spawn - 0.5 / SPD) { const p = clamp((t - it.spawn) / FALL, 0, 1); pcaShadow(g, it.x, MY + 12, 14 + p * 22, 0.12 + p * 0.3); }
      // 얼굴: 먹을 때마다 볼이 커진다
      const chew = S.chew > 0, m = e >= 0 ? (o.done ? 0.25 + Math.abs(Math.sin(t * 14)) * 0.3 : 0.1) : chew ? Math.abs(Math.sin(S.chew * 22)) * 0.7 : 0.78 + Math.sin(t * 6) * 0.06;
      const look = e >= 0 ? (o.done ? 7 : 3) : S.block > 0 ? 6 : chew && S.pose > 0 ? 7 : 4, by = FY + (chew ? Math.sin(S.chew * 22) * 2 : 0);
      pcaShadow(g, S.mx, 398, 46, 0.14); pcaBigFace(g, 13, S.mx, by, 3.3, look, m, S.bulge);
      for (const it of items) if (it.st !== 1 && it.y > -34) { if (it.st === 0 && it.y > MY + 2) continue; pcaFood(g, it.k, it.x, it.y, 1.35, it.rot); }
      if (S.block > 0) { g.save(); g.translate(S.mx, MY); inkDots(g, [[-36, -2], [36, -4]], 3, '#bfe3f7'); g.restore(); }
      pcaFx(g, P);
    };
    o.test = { snap: () => ({ mx: S.mx, need: NEED, eaten: S.eaten, block: S.block, hw: HW, gx: GX, items: items.filter(it => it.st === 0 && S.now >= it.spawn - 0.5 / SPD).map(it => ({ x: it.x, rem: it.land - S.now, bad: S.now >= it.spawn ? it.bad : false })) }) };
    return o;
  },
  still(g, won) {
    g.fillStyle = '#ffe9c7'; g.fillRect(0, 0, 390, 390);
    for (let i = 0; i < 9; i++) { const x = i * 46 - 6, y = 16 + (i % 2) * 8; dcOval(g, x, y + 5, 5.4, 6.4, ['#ffd23e', '#ffb35c', '#fff2a6'][i % 3], 1.4); }
    if (won) {
      // 턱받이를 두르고 포크와 나이프를 든 배고파. 탁자 위는 간식 더미
      const K = 2.5, FY0 = 408; g.fillStyle = '#ead7b6'; g.fillRect(0, 0, 390, 390);
      pcaDoll(g, 13, 195, FY0, K, { f: 7, H: [[-27, -78], [27, -78]], len: 1.2, l: [-12, 0], m: [12, 0], h: [0, -1, 0] });
      inkLine(g, [[155, 266], [235, 266], [195, 338]], 4, '#fff', PCA_INK, 2.4); inkDots(g, [[195, 292]], 3, '#e5484d');
      for (const [d, k] of [[-1, 0], [1, 1]]) { g.save(); g.translate(195 + d * 27 * K, FY0 - 78 * K); inkLine(g, [[0, 8], [0, -52]], 1, null, PCA_INK, 7, true); inkLine(g, [[0, 8], [0, -52]], 1, null, '#dfe6f2', 3.6, true); if (k) inkLine(g, [[-8, -52], [-8, -72], [-3, -72], [-3, -56], [0, -56], [0, -72], [4, -72], [4, -56], [8, -56], [8, -52]], 2, '#dfe6f2', PCA_INK, 2); else inkLine(g, [[0, -52], [12, -66], [12, -36], [4, -34]], 2, '#dfe6f2', PCA_INK, 2); g.restore(); }
      inkLine(g, inkBox(-10, 336, 410, 24), 5, '#e9c28a', PCA_INK, 3); g.fillStyle = '#d9b27a'; g.fillRect(0, 361, 390, 29);
      for (const [k, x, y, r] of [[0, 40, 340, 0.5], [1, 100, 350, 0], [2, 292, 350, 0.2], [3, 352, 342, 0], [1, 330, 376, 0.4], [2, 60, 380, 0], [0, 235, 372, -0.7]]) pcaFood(g, k, x, y, 1.7, r);
      for (const [x, y] of [[84, 160], [310, 150], [195, 40]]) inkLine(g, dcStar(x, y, 9), 1, '#fff3a3', PCA_INK, 1.4);
    } else {
      g.fillStyle = '#d9b27a'; g.fillRect(0, 340, 390, 50);
      pcaBigFace(g, 13, 195, 190, 5, 7, 0, 22);
      const s = 5, mx = 195 - 8, my = 190 + 9.5 * s;
      inkLine(g, [[mx - 22, my - 10], [mx + 20, my - 14], [mx + 28, my + 36], [mx + 14, my + 98], [mx + 40, my + 130], [mx - 8, my + 138], [mx - 18, my + 70], [mx - 30, my + 30]], 6, '#fff', PCA_INK, 3);
      inkLine(g, [[mx - 6, my + 20], [mx + 20, my + 24]], 1, null, '#d5d9e8', 2, true); inkLine(g, [[mx - 8, my + 62], [mx + 12, my + 64]], 1, null, '#d5d9e8', 2, true); inkDots(g, [[mx + 18, my + 96], [mx + 6, my + 110]], 5, '#e5484d');
      pcaFood(g, 5, 345, 70, 1.3, 0.4); inkLine(g, dcStar(60, 70, 9), 1, '#fff3a3', PCA_INK, 1.4);
    }
  },
};

// ── 한입만: 크기 맞추기 ──
// 손이 든 핫도그를 입 쪽에서 본다. 입이 점선 동그라미만큼 열렸을 때 떼면 한 입
function pcaDogEnd(g, x, y, R, bit) {
  inkLine(g, [[x - R, y], [x + R, y], [x + R * 0.78, y + R * 1.3], [x - R * 0.78, y + R * 1.3]], 3, '#d39645', PCA_INK, 2.4);
  inkLine(g, [[x - R * 0.7, y + R * 0.55], [x - R * 0.35, y + R * 0.35], [x, y + R * 0.6], [x + R * 0.35, y + R * 0.35], [x + R * 0.7, y + R * 0.55]], 5, null, '#ffd23e', 3.4, true); inkLine(g, [[x - R * 0.6, y + R * 0.95], [x - R * 0.3, y + R * 0.8], [x, y + R * 1.0], [x + R * 0.3, y + R * 0.8], [x + R * 0.6, y + R * 0.95]], 6, null, '#e5484d', 3, true);
  inkLine(g, [[x - 4.5, y + R * 1.25], [x + 4.5, y + R * 1.25], [x + 4, y + R * 2.2], [x - 4, y + R * 2.2]], 4, '#e8d2a0', PCA_INK, 2);
  if (bit) return;
  inkLine(g, inkRound(x, y, R, 18), 5, '#e7aa58', PCA_INK, 2.6); inkLine(g, inkRound(x, y, R * 0.55, 14), 6, '#d8573c', PCA_INK, 2);
  inkLine(g, [[x - R * 0.7, y - R * 0.1], [x - R * 0.35, y - R * 0.45], [x, y - R * 0.05], [x + R * 0.35, y - R * 0.45], [x + R * 0.7, y - R * 0.1]], 7, null, '#ffd23e', 4.4, true);
  inkDots(g, [[x - R * 0.8, y + R * 0.42], [x + R * 0.78, y + R * 0.5], [x + R * 0.1, y + R * 0.82]], 2, '#a36a28');
}
function pcaFriendHand(g, x, y, R, red, shake) {
  const sx = shake || 0; dcTube(g, [[x + 58 + sx, 440], [x + 28 + sx, 340], [x + 6 + sx, y + 20]], 26, '#c3cbd9');
  dcOval(g, x + sx, y, R * 0.62, R * 0.5, red ? '#ff9a8a' : '#ffdfc0', 2.4); for (const d of [-1, 0, 1]) dcOval(g, x + sx + d * R * 0.42, y - R * 0.34, 5.4, 7, red ? '#ff9a8a' : '#ffdfc0', 2); dcOval(g, x + sx - R * 0.7, y + R * 0.05, 5, 8, red ? '#ff9a8a' : '#ffdfc0', 2, 0.5);
}
function pcaLips(g, x, y, r, w) {
  if (r < 3) { inkLine(g, inkRound(x, y, 10, 10, 6), 2, '#e0566e', PCA_INK, 2.4); return; }
  g.lineJoin = g.lineCap = 'round';
  const n = Math.max(10, Math.round(r / 3.4)), tw = Math.min(9, r * 0.28);
  for (let i = 0; i < n; i++) { const a = i / n * 6.283; g.save(); g.translate(x + Math.cos(a) * (r - 7), y + Math.sin(a) * (r - 7)); g.rotate(a + 1.571); g.fillStyle = '#fff'; g.fillRect(-tw * 0.46, -tw * 0.7, tw * 0.92, tw * 1.2); g.strokeStyle = PCA_INK; g.lineWidth = 1.1; g.strokeRect(-tw * 0.46, -tw * 0.7, tw * 0.92, tw * 1.2); g.restore(); }
  g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = PCA_INK; g.lineWidth = (w || 12) + 4; g.stroke(); g.strokeStyle = '#e0566e'; g.lineWidth = w || 12; g.stroke(); g.beginPath(); g.arc(x, y, r + 2, 3.6, 4.8); g.strokeStyle = '#ff9fb2'; g.lineWidth = 3; g.stroke();
}
// 막대 핫도그. tx는 왼쪽 끝, 굵기는 2R, 길이 len. 막대와 손과 옷소매까지 한 덩이로 그린다
function pcaCornAsm(g, tx, y, R, len, ang, bite, red) {
  g.save(); g.translate(tx, y); g.rotate(ang); g.lineJoin = g.lineCap = 'round';
  dcTube(g, [[len + 20, 0], [len + 70, 34], [len + 190, 60]], 28, '#c3cbd9');
  inkLine(g, [[len - (bite ? 90 : 6), -4.5], [len + 30, -4.5], [len + 30, 4.5], [len - (bite ? 90 : 6), 4.5]], 3, '#e8d2a0', PCA_INK, 2);
  if (!bite) {
    g.beginPath(); g.moveTo(R, -R); g.lineTo(len - 6, -R); g.lineTo(len - 6, R); g.lineTo(R, R); g.arc(R, 0, R, Math.PI / 2, Math.PI * 1.5); g.closePath(); g.fillStyle = '#e7aa58'; g.fill(); g.strokeStyle = PCA_INK; g.lineWidth = 3; g.stroke();
    inkLine(g, [[R, -R * 0.55], [len - 16, -R * 0.55]], 1, null, '#f6cf86', R * 0.26, true);
    const zz = (yy, c) => inkLine(g, Array.from({ length: 9 }, (_, i) => [R * 0.9 + i * (len - R * 0.9 - 18) / 8, yy + (i & 1 ? 4 : -4)]), 1, null, c, 3.6, true); zz(-R * 0.12, '#e5484d'); zz(R * 0.3, '#ffd23e');
    inkDots(g, [[R * 1.1, R * 0.7], [R * 1.9, -R * 0.78], [R * 2.6, R * 0.74], [R * 3.2, -R * 0.7]], 1.8, '#fff');
  }
  const hc = red ? '#ff9a8a' : '#ffdfc0'; dcOval(g, len + 16, 0, 15, 20, hc, 2.4); for (const d of [-1, 0, 1]) dcOval(g, len + 8 + d * 1, d * 11, 9, 5.6, hc, 2);
  g.restore();
}
function pcaAwning(g, e) {
  inkLine(g, inkBox(-10, 0, 410, 40), 2, '#e5484d', PCA_INK, 2.4); for (let i = 0; i < 9; i++) if (i % 2) g.fillStyle = '#fff', g.fillRect(i * 46 - 10, 1, 46, 38);
  for (let i = 0; i < 9; i++) inkLine(g, inkRound(i * 46 + 13, 40, 23, 8, 9).filter(p => p[1] >= 40), 3, i % 2 ? '#fff' : '#e5484d', PCA_INK, 2.2);
  for (const x of [26, 364]) dcOval(g, x, 70, 11, 13, '#ff7b5a', 2.2);
  // 어묵 통: 구석의 볼거리
  inkLine(g, [[8, 420], [14, 384], [84, 384], [90, 420]], 7, '#cfd6e6', PCA_INK, 2.4); inkLine(g, inkBox(16, 386, 66, 9), 8, '#e8c37a', PCA_INK, 1.8);
  for (const [x, c] of [[30, '#e0a052'], [48, '#d9d2c2'], [66, '#e0a052']]) { inkLine(g, [[x, 386], [x + 2, 346]], 1, null, '#e8d2a0', 4, true); inkLine(g, [[x - 3, 354], [x + 4, 354], [x + 5, 368], [x - 4, 368]], 2, c, PCA_INK, 1.6); }
  for (let i = 0; i < 3; i++) { const q = (e * 0.4 + i * 0.33) % 1; g.globalAlpha = 0.55 * (1 - q); inkLine(g, inkRound(44 + Math.sin(q * 9 + i) * 8, 336 - q * 46, 6 + q * 6, 10), 1, '#fff', 0, 0); } g.globalAlpha = 1;
}
PC_PLAY[11] = {
  word: '꾹~ 떼!', ask: '점선만큼 벌려!', hint: { k: 'hold', x: 195, y: 430 }, begin: 'use',
  bg: ['#f6d49a', '#f2c98a', 560], win: '한 입이었다. 막대만 남았다.', ng: '손은 음식이 아니다.',
  make(lv, fast) {
    const TOL = [0.22, 0.17, 0.12, 0.08][lv], OT = 1.6 / fast, CX = 140, FYc = 232, SS = 4.6, MY = 276, LEN = 125, P = [];
    const S = { ph: 'ready', R: rnd(27, 32), r: 8, held: 0, tries: 0, res: '', rs: 0, now: 0, rel: -1, rr: 0 };
    const o = { T: 7, late: false, done: null };
    const rmax = () => S.R * 2.2;
    o.update = (dt) => {
      const t = S.now += dt; pcaTail(o, t);
      if (S.ph === 'open') { S.held += dt; S.r = 8 + (rmax() - 8) * Math.min(1, S.held / OT); }
      else if (S.ph === 'rest') { S.rs -= dt; if (S.rs <= 0 && o.done === null) { S.ph = 'ready'; S.R = rnd(27, 32); S.r = 8; S.held = 0; S.res = ''; S.rel = -1; } }
      else if (S.ph === 'ready') S.r = 8 + Math.sin(t * 5) * 1.2;
      pcaStep(P, dt);
    };
    o.down = () => { if (o.done !== null || S.ph !== 'ready') return; S.ph = 'open'; S.held = 0; beep(220, 0.08, 'sine', 0.05, 1.5); buzz(5); };
    o.move = () => {};
    o.cancel = () => { if (S.ph === 'open') { S.ph = 'ready'; S.held = 0; S.r = 8; } };   // 멈춤: 벌리던 입을 다물 뿐 문 것으로 치지 않는다
    o.up = () => {
      if (S.ph !== 'open') return; const q = S.r / S.R; S.tries++; S.rel = S.now; S.rr = S.r;
      if (Math.abs(q - 1) <= TOL) { S.ph = 'chew'; S.res = 'ok'; pcaBurst(P, CX + 40, MY, 9, '#e7aa58', 210, 0.6, 9); pcaPut(P, CX + 40, MY - 120, 0, -50, '#e5484d', 0.9, 46, 'txt', '냠!'); shake(6); buzz([30, 20, 30]); beep(300, 0.16, 'square', 0.12, 0.5); o.done = true; }
      else {
        S.res = q < 1 ? 'small' : 'big'; S.ph = 'rest'; S.rs = 1.0; shake(q < 1 ? 4 : 7); buzz(q < 1 ? 14 : [40, 30, 40]); beep(q < 1 ? 330 : 120, 0.14, q < 1 ? 'triangle' : 'sawtooth', 0.1, 0.7);
        if (q < 1) pcaPut(P, CX + 60, S.rr < S.R * 0.5 ? 130 : MY - 80, 0, -34, '#e5484d', 0.8, 46, 'txt', '콩!'); else pcaPut(P, CX + 70, MY - 70, 0, -40, '#e5484d', 0.8, 46, 'txt', '앗!');
        if (S.tries >= 2) o.done = false;
      }
    };
    o.draw = g => {
      const t = S.now, R = S.R, a = S.rel >= 0 ? t - S.rel : -1, ok = S.res === 'ok', small = S.res === 'small', big = S.res === 'big', TX0 = CX + rmax() + 18, fore = S.rr < R * 0.5;
      g.fillStyle = '#f6d49a'; g.fillRect(0, 0, 390, 400); g.fillStyle = '#e9b97a'; g.fillRect(0, 400, 390, 160); pcaAwning(g, t);
      // 입 크기와 핫도그 위치. 떼고 나서의 움직임이 결과를 갈라 보여 준다
      let rShow = S.r, tx = TX0, ty = MY, ang = 0, eaten = false, cheek = 0, look = 4, lump = false;
      if (a >= 0) {
        if (ok) { const p = a < 0.16 ? pcaEase(a / 0.16) : a < 0.3 ? 1 : 1 - pcaEase(Math.min(1, (a - 0.3) / 0.3)); tx = TX0 + (CX - 0.2 * R - TX0) * p; eaten = a >= 0.18; rShow = a < 0.18 ? S.rr : S.rr * (1 - pcaEase(Math.min(1, (a - 0.18) / 0.14))); look = a >= 0.2 ? 7 : 4; cheek = eaten ? 20 : 0; }
        else if (small) { const Bx = CX + (fore ? 24 : 58), By = fore ? 168 : MY - 22, p = a < 0.14 ? pcaEase(a / 0.14) : Math.max(0, 1 - pcaEase(Math.min(1, (a - 0.14) / 0.36))); tx = TX0 + (Bx - TX0) * p; ty = MY + (By - MY) * p; ang = (fore ? 0.6 : 0.1) * p; rShow = a < 0.14 ? S.rr : Math.max(6, S.rr * (1 - pcaEase(Math.min(1, (a - 0.14) / 0.2)))); look = a >= 0.14 ? 5 : 4; lump = a >= 0.14; }
        else if (big) { const dx = (CX + 0.2 * R) - (TX0 + LEN + 16), p = a < 0.2 ? pcaEase(a / 0.2) : a < 0.7 ? 1 : 1 - pcaEase(Math.min(1, (a - 0.7) / 0.28)); tx = TX0 + dx * p; eaten = a >= 0.34 && a < 0.7; rShow = a < 0.34 || a >= 0.7 ? S.rr : S.rr + (24 - S.rr) * pcaEase(Math.min(1, (a - 0.34) / 0.14)); if (a >= 0.7) rShow = 24 + (S.rr - 24) * 0; look = a >= 0.1 ? 5 : 4; }
      }
      const q = S.ph === 'open' ? S.r / R : 0;
      // 얼굴
      pcaBigFace(g, 11, CX, FYc, SS, look, 0, cheek);
      if (lump) { const bx = CX + (fore ? 24 : 70), by = fore ? 150 : MY - 40; dcOval(g, bx, by, 15, 14, '#ff9a8a', 2.4); for (let i = 0; i < 3; i++) { const an = t * 8 + i * 2.1; inkLine(g, dcStar(bx + Math.cos(an) * 30, by + Math.sin(an) * 22 - 8, 7), 1, '#ffd23e', PCA_INK, 1.3); } }
      // 핫도그와 팔: 입 구멍 안쪽으로 들어간 부분은 보이지 않는다
      g.save(); if (a >= 0 && !small) { g.beginPath(); g.rect(CX, 0, 390 - CX, 560); g.clip(); }
      pcaCornAsm(g, tx, ty, R, LEN, ang, ok ? eaten : big ? eaten : false, big && a >= 0.2);
      g.restore();
      // 입 안쪽
      if (rShow > 4) { g.beginPath(); g.arc(CX, MY, rShow, 0, 7); g.fillStyle = '#6b1f2e'; g.fill(); g.save(); g.clip(); dcOval(g, CX, MY + rShow * 0.7, rShow * 0.7, rShow * 0.45, '#ff8fa3', 0); g.restore(); }
      // 점선: 입이 가까워지면 노랗게, 맞는 폭이면 초록, 넘치면 빨갛게
      if (a < 0.1) { const col = S.ph !== 'open' ? '#ffffff' : q > 1 + TOL ? '#ff4d4d' : q >= 1 - TOL ? '#3ddc84' : q > 0.7 ? '#ffd23e' : '#ffffff'; g.save(); g.lineCap = 'butt'; g.setLineDash([9, 7]); g.lineDashOffset = -t * 16; g.beginPath(); g.arc(CX, MY, R, 0, 7); g.strokeStyle = PCA_INK; g.lineWidth = 8; g.stroke(); g.strokeStyle = col; g.lineWidth = col === '#3ddc84' ? 6 : 4; g.stroke(); g.restore(); }
      pcaLips(g, CX, MY, Math.max(rShow, ok && a >= 0.32 ? 0 : 5), 12);
      pcaFx(g, P);
    };
    o.test = { snap: () => ({ ph: S.ph, r: S.r, R: S.R, tol: TOL, rate: (rmax() - 8) / OT, held: S.held, tries: S.tries }) };
    return o;
  },
  still(g, won) {
    g.fillStyle = '#f6d49a'; g.fillRect(0, 0, 390, 390);
    if (won) {
      g.fillStyle = '#ffe9b5'; g.fillRect(0, 0, 390, 390); for (let i = 0; i < 6; i++) { g.save(); g.translate(195, 390); g.rotate(-1.2 + i * 0.48); g.fillStyle = i % 2 ? 'rgba(255,255,255,.35)' : 'rgba(255,220,120,.25)'; g.fillRect(-14, -520, 28, 520); g.restore(); }
      pcaBigFace(g, 11, 125, 225, 3.4, 7, 0, 16); inkDots(g, [[170, 262], [92, 270]], 5, '#e5484d');
      inkLine(g, [[300, 340], [296, 120]], 1, null, PCA_INK, 12, true); inkLine(g, [[300, 340], [296, 120]], 1, null, '#e8d2a0', 7, true); inkLine(g, [[289, 136], [304, 132], [303, 150], [290, 154]], 2, '#e7aa58', PCA_INK, 2);
      dcTube(g, [[360, 420], [330, 350], [305, 332]], 30, '#ffe08a'); dcOval(g, 300, 336, 22, 17, '#ffdfc0', 2.4); for (const d of [-1, 0, 1]) dcOval(g, 300 + d * 12, 322, 6, 8, '#ffdfc0', 2);
      for (const [x, y, r] of [[250, 120, 7], [60, 100, 8], [330, 70, 6], [270, 215, 4]]) inkLine(g, dcStar(x, y, r + 4), 1, '#fff3a3', PCA_INK, 1.4);
      for (const [x, y] of [[226, 300], [236, 314], [214, 322]]) { g.fillStyle = '#e7aa58'; g.fillRect(x, y, 6, 6); }
    } else {
      g.save(); g.translate(195, 195); g.rotate(-0.12); g.translate(-195, -195);
      pcaBigFace(g, 11, 135, 220, 3.6, 7, 0.95, 0);
      pcaFx(g, []); dcTube(g, [[430, 400], [350, 320], [260, 275]], 36, '#ffe08a'); dcOval(g, 238, 272, 30, 24, '#ff9a8a', 2.6); for (const d of [-1, 0, 1]) dcOval(g, 232 + d * 14, 250, 7, 10, '#ff9a8a', 2);
      for (const x of [214, 232, 250]) inkLine(g, [[x - 5, 295], [x, 285], [x + 5, 295]], 1, null, '#c8453a', 2, true);
      pcaLips(g, 150, 256, 64, 13);
      g.restore();
      castHead(g, CAST[15], 330, 100, 1.7, 5); for (const a of [-0.9, -0.3, 0.3, 0.9]) inkLine(g, [[330 + Math.sin(a) * 40, 100 - Math.cos(a) * 40 - 8], [330 + Math.sin(a) * 54, 100 - Math.cos(a) * 54 - 8]], 1, null, '#ff8a3c', 3.4, true);
      g.save(); g.translate(78, 78); g.rotate(-0.7); pcaDogEnd(g, 0, 0, 30, false); g.restore();
      for (const [x, y, r] of [[240, 200, 5], [210, 160, 6]]) inkLine(g, dcStar(x, y, r + 3), 1, '#ff9a8a', PCA_INK, 1.4);
    }
  },
};

// ── 신나라: 균형 잡기 ──
const PCA_SCOOP = ['#ff9eb8', '#9fe3dc', '#b07a4a', '#fff3cf', '#ffb35c'];
// 아이스크림 한 덩이. (x, y)가 가운데. 아랫단에 물결 모양 치마
function pcaScoop(g, x, y, r, c, ang, drip) {
  g.save(); g.translate(x, y); g.rotate(ang || 0); const w = r;
  inkLine(g, [[-w, 4], [-w * 0.98, -r * 0.5], [-w * 0.6, -r * 0.95], [0, -r * 1.1], [w * 0.6, -r * 0.95], [w * 0.98, -r * 0.5], [w, 4], [w * 0.7, 9], [w * 0.35, 4], [0, 10], [-w * 0.35, 4], [-w * 0.7, 9]], 7, c, PCA_INK, 2.4);
  inkLine(g, [[-w * 0.55, -r * 0.62], [-w * 0.25, -r * 0.82]], 1, null, 'rgba(255,255,255,.7)', 3.4, true);
  if (drip) inkLine(g, [[w * 0.3, 8], [w * 0.3, 20], [w * 0.3 + 5, 20], [w * 0.3 + 5, 8]], 2, c, PCA_INK, 1.8);
  g.restore();
}
function pcaCone(g, x, y, s, ang) {
  g.save(); g.translate(x, y); g.rotate(ang || 0); g.scale(s, s);
  inkLine(g, [[-17, -56], [17, -56], [0, 0]], 3, '#e3b06a', PCA_INK, 2.4); g.strokeStyle = 'rgba(120,70,20,.45)'; g.lineWidth = 1.6; g.beginPath(); for (const [a, b, c, d] of [[-10, -50, 8, -26], [10, -50, -8, -26], [-4, -56, 3, -34], [4, -56, -3, -34], [-16, -42, 4, -14], [16, -42, -4, -14]]) { g.moveTo(a, b); g.lineTo(c, d); } g.stroke();
  g.restore();
}
function pcaPark(g, t, sway) {
  // 웃는 해. 노는 높이에서 먼 위쪽에 둔다
  g.save(); g.translate(62, 66); g.rotate(t * 0.3); for (let i = 0; i < 10; i++) { g.rotate(0.628); inkLine(g, [[26, -4], [38 + (i & 1) * 6, 0], [26, 4]], 1, '#ffd23e', PCA_INK, 1.8); } g.restore();
  dcOval(g, 62, 66, 22, 22, '#ffe27a', 2.4); inkDots(g, [[54, 62], [70, 62]], 2.2, PCA_INK); inkLine(g, [[52, 72], [62, 80], [72, 72]], 1, null, '#e5484d', 2.2, true);
  for (const [x, y, s] of [[258, 70, 0.8], [330, 120, 0.6]]) pcaCloud(g, x, y, s, '#fffbe8');
  g.beginPath(); g.ellipse(120, 332, 200, 46, 0, Math.PI, 0); g.fillStyle = '#c8e8a0'; g.fill(); g.beginPath(); g.ellipse(360, 332, 160, 62, 0, Math.PI, 0); g.fillStyle = '#b9de8e'; g.fill();
  inkLine(g, inkBox(341, 250, 14, 84), 3, '#a07050', PCA_INK, 2.4); for (const [x, y, r] of [[348, 232, 34], [326, 252, 26], [372, 254, 26], [348, 204, 24]]) { g.beginPath(); g.arc(x + sway, y, r, 0, 7); g.fillStyle = '#7cc46a'; g.fill(); g.strokeStyle = PCA_INK; g.lineWidth = 2.4; g.stroke(); }
  g.fillStyle = '#b9de8e'; g.fillRect(0, 330, 390, 60);
}
PC_PLAY[5] = {
  word: '살살!', ask: '기우는 쪽으로 밀어!', hint: { k: 'drag', x: 150, y: 430, x2: 240, y2: 430 }, begin: 'use',
  bg: ['#fff0b8', '#b9de8e', 332], win: '다섯 층! 신난다!', ng: '머리가 시원하다! 신난다!',
  make(lv, fast) {
    const WINDS = [[3.0], [2.4, 4.6], [1.6, 3.1, 4.6], [1.8, 3.0, 4.2]][lv].map(w => w / fast), A1 = [1.15, 1.2, 1.85, 2.5][lv], C = 0.0035, LIM = 0.62, HY = 268, FEET = 418, K = 1.5, SC = 31, P = [];
    const S = { phi: (Math.random() < 0.5 ? -1 : 1) * rnd(0.04, 0.07), v: 0, hx: 0, now: 0, gust: 0, gd: 1, wi: 0, lean: 0, fall: null, jump: 0, last: 0, leaf: null };
    const o = { T: 6, late: true, done: null };
    const pos = (i, ph) => { const h = 55 + SC * (i + 0.5), a = ph * (0.55 + 0.45 * h / 240), x = S.hx * 1 + CX0 - Math.sin(a) * 0 + Math.sin(a) * h * 1, y = HY - Math.cos(a) * h; return [x, y, a]; };
    const CX0 = 195;
    o.update = (dt) => {
      const t = S.now += dt, e = pcaTail(o, t); S.jump = Math.max(0, S.jump - dt);
      S.hx *= Math.exp(-dt * 9);
      if (o.done === null || o.done === true) {
        const a = 0.5 + (A1 - 0.5) * Math.min(1, t * fast / 5.5); let w = 0;
        while (S.wi < WINDS.length && t >= WINDS[S.wi] - 0.8 && !S.leaf) { S.gd = S.phi < 0 ? -1 : 1; S.leaf = { t0: WINDS[S.wi] - 0.8 }; }
        if (S.leaf && t >= WINDS[S.wi] && t < WINDS[S.wi] + 0.35) w = S.gd * 0.95 * (lv < 2 || lv === 3 ? 1 : 0.5 + 0.5 * fast); if (S.leaf && t >= WINDS[S.wi] + 0.35) { S.leaf = null; S.wi++; }
        if (o.done === null) { S.phi += (a * S.phi + w + Math.sin(t * 7.3) * 0.02) * dt - C * S.v; S.v = 0; S.lean += (S.phi - S.lean) * Math.min(1, dt * 20); if (Math.abs(S.phi) > LIM) { o.done = false; S.fall = []; for (let i = 0; i < 5; i++) { const [x, y, an] = pos(i, S.phi); S.fall.push({ x, y, an, vx: Math.sign(S.phi) * (80 + i * 40) + rnd(-30, 30), vy: -150 - i * 30, w: rnd(-5, 5), st: 0 }); } buzz([20, 30, 20]); beep(200, 0.2, 'sawtooth', 0.08, 0.5); shake(5); } }
        if (e >= 0 && o.done === true) S.phi *= Math.exp(-dt * 10);
      }
      if (o.done === true && !o.fx) { o.fx = 1; S.jump = 0.45; pcaBurst(P, 195, 140, 8, '#ffd23e', 230, 0.8, 14, 'star'); pcaPut(P, 195, 100, 0, -40, '#e5484d', 0.9, 46, 'txt', '신난다!'); buzz([30, 30, 30]); beep(660, 0.25, 'triangle', 0.1, 1.5); }
      if (S.fall) for (const b of S.fall) {
        if (b.st) continue; b.vy += 1700 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.an += b.w * dt;
        if (b.vy > 0 && b.y > 268 && Math.abs(b.x - 195) < 30 && !S.hit1) { b.st = 1; b.y = 268; S.hit1 = 1; b.on = true; pcaBurst(P, b.x, b.y, 5, '#fff', 120, 0.4, 7); }
        else if (b.y > 392) { b.y = 392; b.st = 2; pcaBurst(P, b.x, b.y, 5, b.c || '#ffd5e0', 140, 0.4, 7); }
      }
      pcaStep(P, dt);
    };
    o.down = (x) => { S.last = x; }; 
    o.move = (x) => { if (o.done !== null) return; const dx = x - S.last; S.last = x; S.v += dx; S.hx = clamp(S.hx + dx * 0.5, -34, 34); if (Math.abs(dx) > 1) pcaBurst(P, 195 + S.hx, HY + 6, 1, '#fff', 40, 0.25, 4, 'air'); };
    o.up = () => {};
    o.draw = g => {
      const t = S.now, e = o.te === undefined ? -1 : t - o.te, wind = S.leaf && t >= S.leaf.t0;
      pcaPark(g, t, Math.sin(t * 3) * (wind ? 6 : 1.5));
      const jy = o.done === true ? -Math.abs(Math.sin(e * 9)) * 16 * Math.max(0, 1 - e) : 0;
      // 나뭇잎이 바람을 먼저 알린다
      if (wind) { const q = (t - S.leaf.t0) / 0.8, lx = S.gd > 0 ? -30 + q * 440 : 420 - q * 440, ly = 150 + Math.sin(q * 9) * 24; g.save(); g.translate(lx, ly); g.rotate(q * 12); inkLine(g, [[0, -10], [7, -3], [6, 7], [0, 11], [-6, 7], [-7, -3]], 1, '#7cc46a', PCA_INK, 2); inkLine(g, [[0, -10], [0, 11]], 1, null, PCA_INK, 1.4, true); g.restore(); for (let k = 1; k < 4; k++) inkLine(g, [[lx - S.gd * k * 22, ly + k * 6], [lx - S.gd * (k * 22 + 18), ly + k * 6]], 1, null, 'rgba(255,255,255,.8)', 3, true); }
      const bend = S.lean;
      // 신나라: 두 손을 위로
      pcaShadow(g, 195, FEET + 2, 36);
      const hx = 195 + S.hx, f = o.done === true || e >= 0 && o.done ? 7 : Math.abs(S.phi) > 0.32 ? 5 : 1, rr = clamp(S.hx * 0.006 + (o.done === true ? 0 : 0), -0.3, 0.3);
      pcaDoll(g, 5, 195, FEET + jy, K, { f, len: 1.3, r: rr, H: [[(hx - 195) / K - 8, -101], [(hx - 195) / K + 8, -101]], h: [0, 0, rr * 0.5], l: [-9, 0], m: [9, 0], y: o.done === true ? Math.sin(e * 9) * 0 : 0 });
      const py = HY + jy;
      if (!S.fall) {
        g.save(); g.translate(0, jy); pcaCone(g, hx, HY, 1, S.phi * 0.55);
        for (let i = 0; i < 5; i++) { const h = 55 + SC * (i + 0.5), a = S.lean * (0.55 + 0.45 * h / 240), x = hx + Math.sin(a) * h, y = HY - Math.cos(a) * h; pcaScoop(g, x, y + 8, 23, PCA_SCOOP[i], a + Math.sin(t * 8 + i) * (Math.abs(S.phi) > 0.3 ? 0.06 : 0.015), i === 1); }
        { const h = 55 + SC * 4.5 + 22, a = S.lean * 0.98, x = hx + Math.sin(a) * h, y = HY - Math.cos(a) * h; dcOval(g, x, y, 7, 7, '#e5484d', 2); inkLine(g, [[x, y - 6], [x + 4, y - 15]], 1, null, '#5dae5d', 2, true); }
        g.restore();
      } else {
        pcaCone(g, hx + S.fall[0].vx * 0.02 * Math.min(1, (e < 0 ? 0 : e)), HY + 40, 1, 0.3);
        for (let i = 0; i < 5; i++) { const b = S.fall[i]; pcaScoop(g, b.x, b.st === 2 ? b.y : b.y, b.st === 2 ? 26 : 23, PCA_SCOOP[i], b.an, true); }
      }
      pcaFx(g, P);
    };
    o.test = { snap: () => ({ phi: S.phi, hx: S.hx, lim: LIM }) };
    return o;
  },
  still(g, won) {
    g.fillStyle = '#fff0b8'; g.fillRect(0, 0, 390, 390); g.fillStyle = '#b9de8e'; g.fillRect(0, 320, 390, 70);
    if (won) {
      for (let i = 0; i < 14; i++) { g.save(); g.translate(300, 60); g.rotate(i * 0.45); g.fillStyle = i % 2 ? 'rgba(255,255,255,.35)' : 'rgba(255,210,100,.25)'; g.fillRect(-12, 0, 24, 520); g.restore(); }
      pcaCone(g, 292, 350, 1.25, -0.03); for (let i = 0; i < 5; i++) pcaScoop(g, 292 - (i % 2) * 2, 350 - 70 - 40 * i + 8, 29, PCA_SCOOP[i], 0, i === 1); dcOval(g, 292, 350 - 70 - 40 * 4 - 32, 9, 9, '#e5484d', 2.2);
      inkLine(g, [[40, 392], [62, 312], [178, 312], [200, 392]], 5, '#ffd166', PCA_INK, 2.6); dcTube(g, [[176, 340], [232, 360], [280, 352]], 15, '#ffd166'); dcOval(g, 284, 352, 8, 8, '#ffdfc0', 2);
      pcaBigFace(g, 5, 120, 250, 3.3, 7, 0, 0); for (const d of [-1, 1]) inkLine(g, [[120 + d * 50, 238], [120 + d * 78, 215]], 1, null, PCA_INK, 3, true);
      for (const [x, y, r] of [[60, 120, 8], [210, 100, 6], [350, 190, 7], [214, 210, 5], [30, 220, 5]]) inkLine(g, dcStar(x, y, r + 4), 1, '#fff', PCA_INK, 1.4);
    } else {
      pcaDoll(g, 5, 195, 372, 2.0, { f: 7, L: [-2.6, -2.9], R: [2.6, 2.9], h: [0, 0, 0.05], l: [-12, 0], m: [12, 0], y: 0 });
      pcaCone(g, 175, 160, 0.9, 2.2 + 3.14 * 0); pcaCone(g, 318, 372, 1.0, 1.35);
      const L = [[-18, 160, 0.4, 0], [34, 138, -0.5, 1], [-5, 118, 0.3, 2], [30, 96, -0.4, 3], [4, 74, 0.2, 4]];
      for (const [dx, y, a, i] of L) pcaScoop(g, 195 + dx, y + 36, 33, PCA_SCOOP[i], a, true);
      dcOval(g, 199, 76, 8, 8, '#e5484d', 2.2); pcaScoop(g, 322, 352, 28, '#ffd5e0', 0.3, true);
      for (const [x, y, r] of [[80, 120, 8], [320, 110, 6], [60, 250, 5]]) inkLine(g, dcStar(x, y, r + 4), 1, '#fff', PCA_INK, 1.4);
    }
  },
};

// ── 최고봉: 쌓기 ──
const PCA_SAND = ['#e8c27a', '#f1d28f'];
function pcaBlock(g, x, y, w, h, i, top) {
  inkLine(g, [[x - w / 2 - 2, y + h / 2], [x + w / 2 + 2, y + h / 2], [x + w / 2 - 2, y - h / 2], [x - w / 2 + 2, y - h / 2]], 3 + i, PCA_SAND[i & 1], PCA_INK, 2.4);
  g.strokeStyle = 'rgba(150,100,40,.4)'; g.lineWidth = 1.6; g.beginPath(); for (const d of [-0.28, 0.05, 0.3]) { g.moveTo(x + w * d, y + h * 0.1); g.lineTo(x + w * d + 3, y + h * 0.35); } g.stroke();
  if (top) for (const d of [-1, 0, 1]) if (w > 60 || d === 0) inkLine(g, inkBox(x + d * w * 0.3 - 5, y - h / 2 - 7, 10, 8), 5 + d, PCA_SAND[i & 1], PCA_INK, 2);
}
function pcaFlag(g, x, y, h, t) {
  inkLine(g, [[x, y], [x, y - h]], 1, null, PCA_INK, 6, true); inkLine(g, [[x, y], [x, y - h]], 1, null, '#fff', 3, true);
  const w = Math.sin(t * 6) * 3; inkLine(g, [[x, y - h], [x + 30, y - h + 4 + w], [x + 28, y - h + 22 + w], [x, y - h + 26]], 2, '#e5484d', PCA_INK, 2.4);
  g.fillStyle = '#fff'; g.font = '700 22px Gaegu,sans-serif'; g.textAlign = 'center'; g.fillText('1', x + 14, y - h + 20 + w * 0.5);
}
function pcaCrab(g, x, y, s, look, up, hide) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = g.lineCap = 'round'; const c = '#e5584a';
  for (const d of [-1, 1]) { for (const k of [0, 1, 2]) inkLine(g, [[d * 12, -2], [d * (20 + k * 3), 3 + k * 2], [d * (24 + k * 3), 9 + k * 2]], 1, null, PCA_INK, 3.4, true);
    dcTube(g, [[d * 15, -9], [d * 25, up ? -26 : -14], [d * 24, up ? -38 : -22]], 4, c); inkLine(g, [[d * 24, up ? -34 : -18], [d * 17, up ? -46 : -30], [d * 28, up ? -44 : -29]], 3, c, PCA_INK, 2.2); }
  inkLine(g, inkRound(0, -8, 19, 14, 12), 2, c, PCA_INK, 2.4);
  for (const d of [-1, 1]) { inkLine(g, [[d * 7, -18], [d * 7, -25]], 1, null, PCA_INK, 3, true); dcOval(g, d * 7, -28, 5.4, 5.4, '#fff', 2); inkDots(g, [[d * 7 + look * 2, -28]], 2.2, PCA_INK); }
  inkLine(g, [[-5, -6], [0, -3], [5, -6]], 1, null, PCA_INK, 2, true);
  g.restore();
}
PC_PLAY[1] = {
  word: '톡!', ask: '가운데서 톡!', hint: { k: 'tap', x: 195, y: 430 }, begin: 'tap',
  bg: ['#bfe6f5', '#f2dca0', 300], win: '세계에서 제일 높다. 내 키만 하다.', ng: '무너진 것 중에는 1등이다.',
  make(lv, fast) {
    const NL = [3, 4, 4, 5][lv], PER = [2.2, 1.9, 1.6, 1.4][lv] / Math.pow(fast, 0.15), A = 98, GY = 386, BH = 38, P = [];
    const S = { ph0: rnd(0, 6), bx: 195, vx: 0, layers: [{ x: 195, w: 148 }], drop: null, now: 0, wait: 0, rub: null, flag: 0, dust: 0 };
    const o = { T: 8, late: false, done: null };
    o.update = (dt) => {
      const t = S.now += dt, e = pcaTail(o, t), px = S.bx; S.bx = 195 + A * Math.sin(t * 6.283 / PER + S.ph0); S.vx = (S.bx - px) / Math.max(dt, 1e-3); S.wait = Math.max(0, S.wait - dt);
      const d = S.drop;
      if (d && !d.landed) {
        d.vy += 2600 * dt; d.y += d.vy * dt; const top = S.layers[S.layers.length - 1], ty = GY - BH * S.layers.length;
        if (d.y + BH / 2 >= ty) {
          d.landed = true; const dx = d.x - top.x;
          if (Math.abs(dx) > top.w / 2) { S.rub = S.layers.slice(1).concat([{ x: d.x, w: d.w, y: ty - BH / 2 }]).map((L, i) => ({ x: L.x, w: L.w, y: GY - BH * (i + 1) - BH / 2 + (i === S.layers.length - 1 ? 0 : 0), vx: Math.sign(dx || 1) * (60 + i * 50) + rnd(-30, 30), vy: -rnd(100, 260), vr: rnd(-3, 3) + Math.sign(dx) * 2, r: 0, i })); S.rub[S.rub.length - 1].y = d.y; o.done = false; shake(8); buzz([60, 30, 60]); beep(90, 0.3, 'sawtooth', 0.12, 0.4); pcaBurst(P, d.x, ty, 14, '#e8c27a', 260, 0.9, 12); pcaPut(P, d.x, ty - 40, 0, -40, '#e5484d', 0.9, 44, 'txt', '와르르'); }
          else { const nw = top.w - Math.abs(dx), nx = top.x + dx / 2; S.layers.push({ x: nx, w: nw }); S.wait = 0.12; shake(3); buzz(15); beep(200 + S.layers.length * 50, 0.08, 'square', 0.08); pcaBurst(P, d.x, ty, 6, '#f1d28f', 150, 0.4, 7); if (Math.abs(dx) > 2) for (const sgn of [Math.sign(dx)]) pcaBurst(P, d.x + sgn * (top.w / 2 + nw / 2 - 20) / 1, ty - 6, 4, '#e8c27a', 120, 0.6, 9); if (S.layers.length - 1 >= NL) { o.done = true; S.flag = t; pcaPut(P, nx, GY - BH * S.layers.length - 80, 0, -30, '#e5484d', 0.9, 46, 'txt', '1등!'); buzz([30, 30, 30]); beep(700, 0.25, 'triangle', 0.1, 1.4); } }
          S.drop = null;
        }
      }
      if (S.rub) for (const b of S.rub) { b.vy += 1800 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt; if (b.y > GY - BH / 2) { b.y = GY - BH / 2; b.vy *= -0.3; b.vx *= 0.7; b.vr *= 0.6; } }
      pcaStep(P, dt);
    };
    o.down = () => { if (o.done !== null || S.drop || S.wait > 0) return; S.drop = { x: S.bx, y: 104, vy: 0, w: S.layers[S.layers.length - 1].w, landed: false }; beep(500, 0.05, 'sine', 0.06, 0.6); buzz(6); pcaBurst(P, S.bx, 120, 4, '#e8c27a', 70, 0.3, 6); };
    o.move = () => {}; o.up = () => {};
    o.draw = g => {
      const t = S.now, e = o.te === undefined ? -1 : t - o.te, lost = o.done === false;
      // 바다와 멀리 뜬 배. 해변은 가라앉힌 색
      g.fillStyle = '#8fcfe8'; g.fillRect(0, 196, 390, 104); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2.2; g.lineCap = 'round'; for (let k = 0; k < 6; k++) { const y = 214 + k * 15, x0 = (k * 61 + t * 12 * (1 + k % 2)) % 130 - 50; for (let x = x0; x < 400; x += 130) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 14, y - 6, x + 28, y); g.stroke(); } }
      inkLine(g, [[304, 200], [334, 200], [326, 210], [310, 210]], 1, '#fff', PCA_INK, 1.8); inkLine(g, [[318, 198], [318, 172], [334, 198]], 2, '#e5484d', PCA_INK, 1.8);
      g.fillStyle = '#f2dca0'; g.fillRect(0, 300, 390, 100); g.beginPath(); g.ellipse(195, 300, 260, 12, 0, 0, 7); g.fillStyle = '#e6d19a'; g.fill();
      // 모래 기중기 레일과 양동이
      g.strokeStyle = PCA_INK; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 58); g.lineTo(390, 58); g.stroke(); g.strokeStyle = '#b8c0d0'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 58); g.lineTo(390, 58); g.stroke();
      const bx = S.drop || o.done !== null && !lost && false ? S.bx : S.bx, tip = S.drop ? 0.65 : 0;
      inkLine(g, [[bx - 5, 52], [bx + 5, 52], [bx + 5, 64], [bx - 5, 64]], 1, '#8a96b0', PCA_INK, 2);
      g.strokeStyle = PCA_INK; g.lineWidth = 2; g.beginPath(); g.moveTo(bx, 64); g.lineTo(bx, 78); g.stroke();
      g.save(); g.translate(bx, 98); g.rotate((bx - 195) * 0.0008 + (S.drop ? -0.45 : 0) * Math.sign(S.vx || 1)); const bw = S.layers[S.layers.length - 1].w + 12; inkLine(g, [[-bw / 2, -18], [bw / 2, -18], [bw / 2 - 8, 20], [-bw / 2 + 8, 20]], 4, '#4f8fe0', PCA_INK, 2.6); inkLine(g, [[-bw / 2 - 3, -22], [bw / 2 + 3, -22], [bw / 2 + 3, -15], [-bw / 2 - 3, -15]], 5, '#7fb0f0', PCA_INK, 2.2); inkLine(g, [[-bw / 2 + 12, -4], [bw / 2 - 12, -4]], 1, null, 'rgba(255,255,255,.55)', 3, true); inkLine(g, [[-6, 4], [-2, 14], [8, 4]], 1, '#ffd23e', PCA_INK, 1.8); g.restore();
      if (!S.drop && o.done === null) { g.globalAlpha = 0.18; pcaShadow(g, bx, 392, 30, 0.2); g.globalAlpha = 1; }
      // 구경하는 게
      pcaCrab(g, 66, GY + 6, 1.15, clamp((S.bx - 66) / 150, -1, 1), o.done === true, lost && e > 0.1);
      // 탑
      const win = o.done === true;
      if (!S.rub) { S.layers.forEach((L, i) => { if (i) pcaBlock(g, L.x, GY - BH * (i + 1) + BH / 2, L.w, BH, i, i === S.layers.length - 1 && !win); }); }
      pcaBlock(g, S.layers[0].x, GY - BH / 2, S.layers[0].w, BH, 0, S.layers.length === 1);
      if (S.rub) for (const b of S.rub) { g.save(); g.translate(b.x, b.y); g.rotate(b.r); pcaBlock(g, 0, 0, b.w, BH, b.i + 1, false); g.restore(); }
      if (S.drop && !S.drop.landed) pcaBlock(g, S.drop.x, S.drop.y, S.drop.w, BH, S.layers.length, false);
      if (win) pcaFlag(g, S.layers[S.layers.length - 1].x, GY - BH * S.layers.length - 8, 56, t);
      // 최고봉: 맨 앞자리는 내 거
      pcaShadow(g, 330, GY + 2, 24);
      pcaDoll(g, 1, 330, GY, 1.05, win ? { f: 7, L: [-0.3, -0.1], R: [2.7, 3.0], y: -Math.abs(Math.sin(e * 10)) * 8 } : lost ? { f: 5, wow: e > 0.1, L: [-2.5, -2.9], R: [2.5, 2.9], r: 0.05 } : { f: 0, H: [[-18, -34], [18, -34]], l: [-8, 0], m: [10, 0] }, true);
      pcaFx(g, P);
    };
    o.test = { snap: () => { const top = S.layers[S.layers.length - 1]; return { bx: S.bx, vx: S.vx, top: top.x, tw: top.w, n: S.layers.length - 1, need: NL, busy: !!S.drop || S.wait > 0 }; } };
    return o;
  },
  still(g, won) {
    g.fillStyle = '#bfe6f5'; g.fillRect(0, 0, 390, 390); g.fillStyle = '#8fcfe8'; g.fillRect(0, 170, 390, 90); g.fillStyle = '#f2dca0'; g.fillRect(0, 260, 390, 130);
    pcaCloud(g, 40, 70, 1, '#fff'); pcaCloud(g, 270, 40, 0.8, '#fff');
    if (won) {
      const GYs = 360, BHs = 40;
      for (let i = 0; i < 5; i++) pcaBlock(g, 292, GYs - BHs * i - BHs / 2, 104 - i * 4, BHs, i, i === 4);
      pcaFlag(g, 292, GYs - BHs * 5 - 6, 64, 0.5);
      pcaDoll(g, 1, 190, GYs, 2.2, { f: 7, H: [[-22, -34], [22, -94]], l: [-10, 0], m: [12, 0], len: 1.3, h: [3, 0, -0.1] }, false);
      pcaCrab(g, 60, GYs + 14, 1.4, 1, true, false);
      for (const [x, y, r] of [[120, 120, 7], [250, 90, 6], [60, 200, 5]]) inkLine(g, dcStar(x, y, r + 4), 1, '#fff3a3', PCA_INK, 1.4);
    } else {
      // 무너진 모래 더미 위에서 1등
      const pieces = [[110, 352, 96, 0.2], [190, 358, 110, -0.1], [280, 350, 100, 0.15], [150, 322, 90, -0.25], [240, 318, 94, 0.3], [196, 286, 84, 0.1], [60, 372, 70, 0.5], [340, 372, 70, -0.4], [200, 380, 90, 0.05]];
      pieces.forEach(([x, y, w, r], i) => { g.save(); g.translate(x, y); g.rotate(r); pcaBlock(g, 0, 0, w, 36, i, false); g.restore(); });
      pcaDoll(g, 1, 198, 270, 1.5, { f: 7, H: [[-18, -34], [22, -34]], R: [2.7, 3.0], l: [-9, 0], m: [10, 0] }, true); pcaFlag(g, 252, 214, 70, 0.9);
      for (const [x, y, r] of [[40, 320, 30], [300, 330, 36], [150, 380, 28]]) { g.globalAlpha = 0.5; pcaCloud(g, x - r, y, r / 28, '#f6e7c0'); } g.globalAlpha = 1;
      pcaCrab(g, 330, 376, 1.2, -1, true, false);
    }
  },
};

// ── 왕눈이: 찾기 ──
// 갈매기가 문 것: 0 과자 봉지 1 조개 2 물고기 3 슬리퍼. (x, y)가 부리 끝, dir이 부리 방향
function pcaGullItem(g, k, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = g.lineCap = 'round';
  if (k === 0) { inkLine(g, [[-10, -12], [10, -13], [11, 10], [-11, 11]], 3, '#e5484d', PCA_INK, 2); inkLine(g, [[-10, -12], [-7, -16], [-3, -12], [1, -16], [5, -12], [9, -16], [10, -13]], 4, '#ffd23e', PCA_INK, 1.6); inkLine(g, dcStar(0, 0, 6.4), 5, '#ffd23e', PCA_INK, 1.4); }
  else if (k === 1) { inkLine(g, [[0, 9], [-12, -3], [-8, -10], [0, -12], [8, -10], [12, -3]], 5, '#ffb3d1', PCA_INK, 2); inkLine(g, [[0, 9], [-6, -9]], 1, null, PCA_INK, 1.3, true); inkLine(g, [[0, 9], [6, -9]], 1, null, PCA_INK, 1.3, true); inkLine(g, [[0, 9], [0, -11]], 1, null, PCA_INK, 1.3, true); }
  else if (k === 2) { inkLine(g, [[-14, 0], [-6, -7], [6, -6], [12, 0], [18, -7], [18, 7], [12, 0], [6, 6], [-6, 7]], 4, '#7fb2e5', PCA_INK, 2); inkDots(g, [[-8, -1]], 1.6, PCA_INK); inkLine(g, [[-3, -5], [-3, 5]], 1, null, PCA_INK, 1.2, true); }
  else if (k === 4) { inkLine(g, [[0, 9], [-12, -3], [-8, -10], [0, -12], [8, -10], [12, -3]], 5, '#e5484d', PCA_INK, 2); for (const d of [-6, 0, 6]) inkLine(g, [[0, 9], [d, -9]], 1, null, '#8a1f2a', 1.3, true); }
  else if (k === 5) { inkLine(g, [[-9, -6], [9, -6], [7, 10], [-7, 10]], 3, '#e5484d', PCA_INK, 2); inkLine(g, [[-8, -6], [-5, -13], [5, -13], [8, -6]], 1, null, PCA_INK, 1.8, true); inkLine(g, [[-8, 0], [8, 0]], 1, null, '#fff', 2.4, true); }
  else { g.rotate(0.5); inkLine(g, inkRound(0, 0, 8, 12, 12), 3, '#ff9d2e', PCA_INK, 2); inkLine(g, [[-6, -3], [0, -9], [6, -3]], 4, null, '#fff', 3.2, true); }
  g.restore();
}
// 갈매기 뒷모습: 시작 전에는 문 것이 안 보인다
function pcaGullBack(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = g.lineCap = 'round';
  for (const lx of [-6, 6]) inkLine(g, [[lx, -9], [lx, 0], [lx + 3, 0]], 1, null, '#ff9d2e', 2.6, true);
  inkLine(g, inkRound(0, -22, 17, 14, 17), 3, '#fff', PCA_INK, 2.2); inkLine(g, [[-12, -26], [0, -34], [12, -26], [9, -10], [-9, -10]], 4, '#cdd5e6', PCA_INK, 2); inkLine(g, [[-4, -10], [0, -3], [4, -10]], 1, '#e8ecf4', PCA_INK, 1.8);
  inkLine(g, inkRound(0, -43, 10, 12), 3, '#fff', PCA_INK, 2.2);
  g.restore();
}
// 갈매기. (x, y)가 발, s 배율, dir 보는 쪽(1 오른쪽), mood 0 보통 1 화남 2 날개짓
function pcaGull(g, x, y, s, dir, item, mood, t) {
  g.save(); g.translate(x, y); g.scale(dir * s, s); g.lineJoin = g.lineCap = 'round';
  const bob = mood === 2 ? 0 : Math.sin(t * 3 + x) * 0.8, sh = mood === 1 ? Math.sin(t * 70) * 2.4 : 0; g.translate(sh, bob);
  if (mood !== 2) for (const lx of [-5, 5]) inkLine(g, [[lx, -9], [lx, 0], [lx + 4, 0]], 1, null, '#ff9d2e', 2.6, true);
  inkLine(g, [[-19, -22], [-34, -26], [-30, -16], [-18, -14]], 2, '#e8ecf4', PCA_INK, 2);
  inkLine(g, inkRound(0, -22, 22, 16, 15), 3, mood === 1 ? '#ffd5d0' : '#fff', PCA_INK, 2.2);
  if (mood === 2) { const a = Math.sin(t * 28) * 0.9; g.save(); g.translate(-2, -28); g.rotate(-1.1 + a); inkLine(g, [[0, 0], [-28, -12], [-30, 4], [-8, 8]], 4, '#cdd5e6', PCA_INK, 2); g.restore(); }
  else inkLine(g, [[-12, -24], [4, -28], [14, -20], [-4, -12]], 3, '#cdd5e6', PCA_INK, 2);
  inkLine(g, inkRound(17, -36, 11, 12), 4, mood === 1 ? '#ffd5d0' : '#fff', PCA_INK, 2.2);
  inkLine(g, [[25, -38], [38, -34], [25, -31]], 5, '#ff9d2e', PCA_INK, 1.8); inkDots(g, [[20, -39]], 2.2, PCA_INK);
  if (mood === 1) { inkLine(g, [[14, -46], [25, -42]], 1, null, '#e5484d', 3, true); }
  if (item >= 0) pcaGullItem(g, item, 36, -26, 1.0);
  g.restore();
}
PC_PLAY[8] = {
  word: '찾아!', ask: '봉지 문 갈매기를 세 번!', hint: { k: 'tap', x: 195, y: 440 }, begin: 'tap',
  bg: ['#bfe6f5', '#e6cf9c', 110], win: '범인은 갈매기 7번. 다 봤다.', ng: '과자는 갔다. 갈매기도 갔다.',
  make(lv, fast) {
    // 천천히 걸어 다니는 갈매기 가운데 과자 봉지를 문 한 마리를 세 번 눌러야 잡힌다. 눌릴 때마다 깃털이 빠지고 옆으로 도망간다
    const ROWS_N = [[4, 4, 3], [4, 4, 4], [4, 4, 4, 4], [5, 5, 5, 5]][lv], ROWS = ROWS_N.length, N = ROWS_N.reduce((a, b) => a + b, 0), LOOK = [2, 3, 4, 3][lv], TM = 8 / fast, P = [];
    const ys = ROWS === 3 ? [190, 278, 364] : [158, 230, 302, 374], SC = ROWS === 3 ? (lv === 0 ? [1.1, 1.25, 1.4] : [0.95, 1.07, 1.2]) : (lv === 2 ? [0.8, 0.9, 1.0, 1.1] : [0.7, 0.8, 0.9, 1.0]), WALK = [[12, 18], [18, 26], [26, 36], [28, 38]][lv];
    const gulls = []; ROWS_N.forEach((cn, r) => { for (let c = 0; c < cn; c++) { const x = (c + 0.5) * 390 / cn + (r % 2 ? 14 : -8) + rnd(-6, 6), hx = clamp(x, 46, 346); gulls.push({ hx, hxT: hx, y: ys[r] + rnd(-6, 6), sc: SC[r] * rnd(0.95, 1.05), item: 1 + (gulls.length % 3), mood: 0, ph: rnd(0, 6), sp: rnd(WALK[0], WALK[1]) * fast, wob: rnd(0, 6), mt: 0, fly: null, fl: 0, imm: 0 }); } });
    const tgt = gulls[Math.floor(rnd(0, N))]; tgt.item = 0; const others = gulls.filter(q => q !== tgt); for (let i = others.length - 1; i > 0; i--) { const j = Math.floor(rnd(0, i + 1)); [others[i], others[j]] = [others[j], others[i]]; }
    others.slice(0, LOOK).forEach((q, i) => { q.item = 4 + (i & 1); });
    const S = { now: 0, wrong: 0, pen: 0, hits: 0, fly: 0, go: false };
    gulls.forEach(q => { q.turn = 0.04 + rnd(0, 0.26); });
    const gx = q => q.hx + Math.sin(S.now * q.sp / 14 + q.wob) * 30, dirOf = q => Math.cos(S.now * q.sp / 14 + q.wob) >= 0 ? 1 : -1;
    const o = { T: 8, late: false, done: null };
    const lose = () => { if (o.done === null) { o.done = false; S.fly = S.now; for (const q of gulls) { q.fly = { vx: rnd(-90, 90), vy: -rnd(200, 360) }; q.fx = gx(q); q.fy = q.y; } pcaPut(P, 195, 240, 0, -30, '#7a8aa6', 1.2, 46, 'txt', '푸드덕'); buzz([40, 30, 80]); beep(140, 0.3, 'sawtooth', 0.08, 0.5); } };
    o.update = (dt) => {
      S.go = true; const t = S.now += dt; pcaTail(o, t); if (o.done === null && t + S.pen >= TM) lose();
      for (const q of gulls) { q.hx += (q.hxT - q.hx) * Math.min(1, dt * 9); if (q.mt > 0) { q.mt -= dt; if (q.mt <= 0) q.mood = 0; } if (q.fly) { q.fx += q.fly.vx * dt; q.fy += q.fly.vy * dt; q.fly.vy -= 300 * dt; } }
      if (o.done === true && !o.fl) { o.fl = 1; pcaBurst(P, gx(tgt), tgt.y - 40 * tgt.sc, 10, '#ffd23e', 240, 0.7, 12, 'star'); pcaPut(P, clamp(gx(tgt), 100, 290), tgt.y - 110, 0, -30, '#e5484d', 0.9, 46, 'txt', '찾았다!'); buzz([30, 30, 30]); beep(740, 0.2, 'triangle', 0.1, 1.5); }
      pcaStep(P, dt);
    };
    o.down = (x, y) => {
      if (o.done !== null || S.now < 0.3) return; let best = null, bd = 1e9;
      for (const q of gulls) { const dx = x - gx(q), dy = y - (q.y - 26 * q.sc), d = Math.hypot(dx * 0.85, dy); if (d < 30 * q.sc && d < bd) { bd = d; best = q; } }
      if (!best) return; const bx = gx(best);
      if (best === tgt) {
        if (S.now < tgt.imm) return; S.hits++; tgt.imm = S.now + 0.3; pcaBurst(P, bx, tgt.y - 30 * tgt.sc, 7, '#fff', 150, 1.0, 9, 'feather'); shake(3); buzz(15); beep(300 + S.hits * 150, 0.1, 'square', 0.08);
        if (S.hits >= 3) { o.done = true; pcaPut(P, clamp(bx, 80, 310), tgt.y - 110, 0, -20, '#e5484d', 0.6, 40, 'txt', '들켰다!!'); return; }
        tgt.mood = 1; tgt.mt = 0.45; tgt.fl = S.now + 0.4; let d = x < bx ? 1 : -1, to = tgt.hx + d * rnd(80, 120); if (to < 46 || to > 346) { d = -d; to = tgt.hx + d * rnd(80, 120); } tgt.hxT = clamp(to, 46, 346);
        pcaPut(P, clamp(bx, 104, 286), tgt.y - 90 * tgt.sc, 0, -40, '#e5484d', 0.8, S.hits === 1 ? 42 : 36, 'txt', S.hits === 1 ? '들켰다!' : '또 들켰다!'); return;
      }
      S.wrong++; S.pen += 1; best.mood = 1; best.mt = 0.7; shake(4); buzz([25, 20, 25]); beep(160, 0.15, 'sawtooth', 0.09, 0.6); pcaPut(P, bx, best.y - 80 * best.sc, 0, -40, '#e5484d', 0.7, 40, 'txt', '꽥!'); pcaPut(P, bx + 40, best.y - 140, 0, -30, '#e5484d', 0.6, 26, 'txt', '-1');
      if (S.wrong >= 3) lose();
    };
    o.move = () => {}; o.up = () => {};
    o.draw = g => {
      const t = S.now, e = o.te === undefined ? -1 : t - o.te;
      // 바닷가 나무 데크와 멀리 뜬 풍선 가게. 노는 높이는 가라앉힌 색
      g.fillStyle = '#8fcfe8'; g.fillRect(0, 74, 390, 36); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; for (let k = 0; k < 8; k++) { const x = (k * 53 + t * 10) % 440 - 30; g.beginPath(); g.moveTo(x, 92 + (k % 3) * 6); g.quadraticCurveTo(x + 12, 87 + (k % 3) * 6, x + 24, 92 + (k % 3) * 6); g.stroke(); }
      g.fillStyle = '#e1c690'; g.fillRect(0, 110, 390, 290); g.strokeStyle = 'rgba(120,80,40,.22)'; g.lineWidth = 2; for (let y = 140; y < 400; y += 44) { g.beginPath(); g.moveTo(0, y); g.lineTo(390, y); g.stroke(); }
      inkLine(g, inkBox(-10, 106, 410, 8), 2, '#c99a5c', PCA_INK, 2.2); for (let x = 10; x < 390; x += 62) inkLine(g, inkBox(x, 90, 8, 20), 3, '#c99a5c', PCA_INK, 2);
      for (const [x, c] of [[300, '#e5484d'], [316, '#ffd23e'], [332, '#4f8fe0']]) { inkLine(g, [[x, 78], [x + 2, 56]], 1, null, PCA_INK, 1.4, true); dcOval(g, x + 2, 48, 9, 11, c, 2); }
      // 머리말: 왕눈이가 찾을 것을 보여 준다
      pcaCloud(g, 120, 24, 0.5, '#fff');
      castHead(g, CAST[8], 44, 46, 1.25, S.wrong >= 2 ? 5 : 4); g.save(); g.translate(68, 56); inkLine(g, inkRound(0, 0, 12, 14), 1, 'rgba(230,246,255,.7)', PCA_INK, 2.6); inkLine(g, [[9, 9], [20, 20]], 1, null, PCA_INK, 4.4, true); g.restore();
      inkLine(g, [[96, 24], [252, 24], [260, 32], [260, 56], [252, 64], [96, 64], [88, 56], [88, 32]], 7, '#fff', PCA_INK, 2.6); pcaGullItem(g, 0, 116, 44, 1.45); g.font = '700 30px Gaegu,sans-serif'; g.textAlign = 'left'; g.fillStyle = PCA_INK; g.fillText('이 봉지!', 142, 54);
      for (let i = 0; i < 3; i++) { const ex = 300 + i * 28, c = S.wrong > i; dcOval(g, ex, 40, 9, 11, c ? '#cfc7c0' : '#fff7d9', 2); if (c) inkLine(g, [[ex - 5, 36], [ex, 41], [ex - 2, 44], [ex + 5, 48]], 1, null, PCA_INK, 1.6, true); else inkDots(g, [[ex - 2, 38], [ex + 3, 44]], 1.4, '#c9a86a'); }
      for (let i = 0; i < 3; i++) { g.save(); g.translate(304 + i * 28, 72); g.rotate(0.6); g.beginPath(); g.ellipse(0, 0, 9, 3.4, 0, 0, 7); g.fillStyle = S.hits > i ? '#fff' : 'rgba(255,255,255,.25)'; g.fill(); g.strokeStyle = PCA_INK; g.lineWidth = 1.4; g.stroke(); g.restore(); }
      // 갈매기: 앞줄이 위에 온다. 걷는 쪽을 본다
      for (const q of gulls) pcaShadow(g, q.fly ? q.fx : gx(q), q.y + 3, 24 * q.sc, q.fly ? 0.06 : 0.14);
      for (const q of gulls) {
        if (q.fly) { pcaGull(g, q.fx, q.fy, q.sc, 1, q.item, 2, t); continue; }
        const win = o.done === true && q === tgt, x = gx(q);
        const tu = S.go ? (t - q.turn) / 0.1 : -1;
        if (tu < 0) pcaGullBack(g, x, q.y, q.sc); else if (tu < 1) { g.save(); g.translate(x, 0); g.scale(Math.max(0.05, Math.abs(tu - 0.5) * 2), 1); g.translate(-x, 0); if (tu < 0.5) pcaGullBack(g, x, q.y, q.sc); else pcaGull(g, x, q.y, q.sc, dirOf(q), q.item, q.mood, t); g.restore(); } else
        pcaGull(g, x, q.y, q.sc, dirOf(q), win ? -1 : q.item, q.mood, t);
        if (win) { const bw = Math.min(1, e * 6); g.save(); g.translate(x, q.y - 14 * q.sc); g.scale(bw, bw); inkLine(g, inkBox(-18, -78 * q.sc, 36, 30), 2, '#fff', PCA_INK, 2.4); g.fillStyle = PCA_INK; g.font = '700 32px Gaegu,sans-serif'; g.textAlign = 'center'; g.fillText('7', 0, -78 * q.sc + 26); g.restore(); }
      }
      pcaFx(g, P);
    };
    o.test = { snap: () => ({ g: gulls.map(q => ({ x: q.fly ? q.fx : gx(q), y: q.y - 26 * q.sc, item: q.item, sc: q.sc, fl: S.now < q.fl })), wrong: S.wrong, hits: S.hits }), items: () => gulls.map(q => q.item), setItems: a => gulls.forEach((q, i) => { q.item = a[i]; }) };
    return o;
  },
  still(g, won) {
    if (won) {
      g.fillStyle = '#dfe6f2'; g.fillRect(0, 0, 390, 390); g.fillStyle = '#c3cbd9'; g.fillRect(0, 330, 390, 60);
      g.strokeStyle = 'rgba(44,33,64,.35)'; g.lineWidth = 2; g.fillStyle = 'rgba(44,33,64,.55)'; g.font = '700 20px Gaegu,sans-serif'; g.textAlign = 'left'; for (let i = 0; i < 8; i++) { const y = 330 - i * 40; g.beginPath(); g.moveTo(0, y); g.lineTo(390, y); g.stroke(); g.fillText(String(i + 1) + '0', 8, y - 4); }
      pcaGull(g, 262, 336, 2.3, -1, 0, 0, 0); inkLine(g, [[218, 214], [306, 214], [310, 292], [214, 292]], 4, '#fff', PCA_INK, 3); g.fillStyle = PCA_INK; g.font = '700 70px Gaegu,sans-serif'; g.textAlign = 'center'; g.fillText('7', 262, 276);
      pcaDoll(g, 8, 90, 350, 2.0, { f: 4, H: [[-20, -34], [50, -76]], len: 1.2, h: [4, 0, 0.1], l: [-9, 0], m: [12, 0] }); g.save(); g.translate(150, 205); inkLine(g, inkRound(0, 0, 17, 14), 1, 'rgba(230,246,255,.75)', PCA_INK, 3.4); inkLine(g, [[12, 12], [34, 34]], 1, null, PCA_INK, 6, true); g.restore();
      for (const [x, y, r] of [[330, 130, 7], [350, 250, 5], [40, 120, 6]]) inkLine(g, dcStar(x, y, r + 4), 1, '#fff3a3', PCA_INK, 1.4);
    } else {
      g.fillStyle = '#bfe6f5'; g.fillRect(0, 0, 390, 390); g.fillStyle = '#e1c690'; g.fillRect(0, 290, 390, 100); pcaCloud(g, 30, 60, 0.9, '#fff'); pcaCloud(g, 230, 120, 0.7, '#fff');
      pcaGull(g, 312, 100, 0.5, -1, 0, 2, 0.3); for (const [x, y, a] of [[250, 120, 0.5], [180, 180, -0.4], [330, 190, 0.9], [290, 250, 0.2], [100, 160, 1.1]]) { g.save(); g.translate(x, y); g.rotate(a); inkLine(g, [[0, -8], [4, 0], [0, 10], [-4, 0]], 1, '#fff', PCA_INK, 1.8); g.restore(); }
      pcaDoll(g, 8, 150, 350, 2.2, { f: 5, L: [-2.3, -2.7], R: [0.4, 0.2], h: [0, -1, -0.2], l: [-9, 0], m: [10, 0], r: -0.04 }); g.save(); g.translate(300, 350); g.rotate(0.3); pcaGullItem(g, 3, 0, 0, 1.3); g.restore();
      for (const [x, y, r] of [[60, 250, 6], [350, 290, 5]]) inkLine(g, dcStar(x, y, r + 4), 1, '#e8ecf4', PCA_INK, 1.4);
    }
  },
};

// ── 방방이: 때맞춰 뛰기 ──
// 튜브. sq는 눌린 정도(0~1)
function pcaTube(g, x, y, sq, front) {
  const ry = 21 * (1 - sq * 0.35), rx = 80 + sq * 6;
  if (front) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI); g.ellipse(x, y + 1, rx - 28, ry * 0.5, 0, Math.PI, 0, true); g.closePath(); g.fillStyle = '#ff7ea0'; g.fill(); g.strokeStyle = PCA_INK; g.lineWidth = 2.6; g.stroke(); return; }
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fillStyle = '#ff7ea0'; g.fill(); g.strokeStyle = PCA_INK; g.lineWidth = 2.8; g.stroke();
  g.beginPath(); g.ellipse(x, y + 1, rx - 28, ry * 0.5, 0, 0, 7); g.fillStyle = '#9b4b66'; g.fill(); g.lineWidth = 2.4; g.stroke();
  g.strokeStyle = '#fff'; g.lineWidth = 6; g.lineCap = 'butt'; for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.2; g.beginPath(); g.ellipse(x, y, rx - 12, ry * 0.76, 0, a, a + 0.28); g.stroke(); }
}
function pcaPlane(g, x, y, s, faces) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = g.lineCap = 'round';
  inkLine(g, [[40, -4], [78, -30], [92, -30], [74, 0]], 2, '#e5484d', PCA_INK, 2.2); inkLine(g, [[10, 6], [-20, 44], [-6, 46], [30, 8]], 3, '#cfd6e6', PCA_INK, 2.2);
  inkLine(g, [[-70, -4], [-60, -22], [30, -26], [80, -14], [86, 0], [60, 14], [-50, 14]], 6, '#fff', PCA_INK, 2.6); inkLine(g, [[-66, 4], [78, 6]], 1, null, '#4f8fe0', 4, true);
  inkLine(g, [[-70, -4], [-60, -22], [-48, -22], [-54, 2]], 4, '#ff9d2e', PCA_INK, 2);
  faces.forEach((id, i) => { const wx = -30 + i * 26; dcOval(g, wx, -6, 11, 11, '#cfe9f7', 2); g.save(); g.beginPath(); g.arc(wx, -6, 10, 0, 7); g.clip(); castHead(g, CAST[id], wx, -3, 0.5, 7); g.restore(); });
  g.restore();
}
PC_PLAY[9] = {
  word: '톡!', ask: '동그라미가 모이면!', hint: { k: 'tap', x: 195, y: 430 }, begin: 'tap',
  bg: ['#8fd0f2', '#f0d9a0', 392], win: '비행기한테 인사했다.', ng: '모래 속은 시원하다. 꺼내 줘.',
  make(lv, fast) {
    const W = [0.23, 0.2, 0.21, 0.205][lv], G0 = 900, G1 = 900 * fast * fast, NH = [3, 3, 3, 4][lv], MISS = [3, 2, 3, 2][lv], FY = 358, TX = 195, HI = [200, 285, 320], LOW = 0.5 * G1 * 0.35 * 0.35, SEE = 0.7, P = []; let G = G0;
    const S = { y: FY - 300, vy: 0, ph: 'fall', tc: Math.sqrt(2 * 300 / G0), res: null, hits: 0, miss: 0, now: 0, sq: 0, spin: 0, dive: 0, gr: null, low: false };
    const o = { T: 8, late: false, done: null };
    const bounce = (H, t) => { G = G1; S.vy = -Math.sqrt(2 * G * H); S.ph = 'rise'; S.tc = t + 2 * Math.sqrt(2 * H / G); S.res = null; S.low = false; S.sq = 1; };
    o.update = (dt) => {
      S.dm = undefined; const t = S.now += dt, e = pcaTail(o, t); S.sq = Math.max(0, S.sq - dt * 7);
      if (o.done === null) {
        S.vy += G * dt; S.y += S.vy * dt; if (S.ph === 'rise' && S.vy > 0) S.ph = 'fall';
        if (S.y >= FY && S.vy > 0) {
          S.y = FY; pcaBurst(P, TX + rnd(-30, 30), FY + 14, 5, '#f0d9a0', 120, 0.4, 6);
          if (S.res === 'hit') { S.hits++; S.hitT = t; S.gr = null; if (S.hits >= NH) o.done = true; else { bounce(HI[S.hits - 1], t); pcaBurst(P, TX, FY, 6, '#ffd23e', 200, 0.5, 11, 'star'); pcaPut(P, TX + 50, FY - 80, 20, -50, '#e5484d', 0.6, 30, 'txt', S.hits === 1 ? '좋아!' : '최고!'); shake(3); buzz(18); beep(420 + S.hits * 120, 0.12, 'triangle', 0.1, 1.5); } }
          else {
            const spoiled = S.res === 'early'; S.miss++; S.gr = { t0: t, ok: !spoiled, used: false };
            if (S.miss >= MISS) { o.done = false; S.dive = t; shake(6); buzz([40, 30, 80]); beep(100, 0.3, 'sawtooth', 0.12, 0.4); }
            else { bounce(LOW, t); S.low = true; pcaPut(P, TX + 40, FY - 40, 0, -40, '#7a8aa6', 0.6, 30, 'txt', '앗!'); beep(180, 0.1, 'square', 0.07, 0.6); buzz(10); }
          }
        }
      }
      if (o.done === true && !o.fx) { o.fx = 1; pcaBurst(P, TX, 90, 12, '#fff', 260, 0.8, 16); pcaPut(P, 195, 150, 0, -30, '#e5484d', 0.9, 46, 'txt', '뻥!'); shake(5); buzz([30, 30, 60]); beep(800, 0.3, 'triangle', 0.12, 1.6); }
      pcaStep(P, dt);
    };
    o.down = () => {
      if (o.done !== null) return; const t = S.now, ph = S.tc - t, gr = S.gr;
      // 맞는 틈 바로 뒤에 눌러도(안 눌러서 낮게 튄 직후) 번쩍 들어 올린다
      if (gr && gr.ok && !gr.used && t - gr.t0 <= W * 1.5 && S.ph === 'rise') {
        gr.used = true; S.hits++; S.miss--; S.res = null; S.gr = null; S.low = false; const H = HI[Math.min(2, S.hits - 1)]; S.vy = -Math.sqrt(Math.max(1, 2 * G * (H - (FY - S.y)))); S.tc = t + -S.vy / G + Math.sqrt(2 * H / G); S.sq = 0;
        pcaBurst(P, TX, S.y + 10, 6, '#ffd23e', 180, 0.5, 11, 'star'); buzz(8); beep(660, 0.05, 'sine', 0.06); if (S.hits >= NH) o.done = true; return;
      }
      if (S.res !== null) return;
      if (ph > W) { S.res = 'early'; S.spin = 0.5; pcaPut(P, TX - 50, S.y - 90, 0, -40, '#7a8aa6', 0.6, 28, 'txt', '엇!'); buzz(8); beep(240, 0.06, 'square', 0.05, 0.7); }
      else if (ph >= -W) { S.res = 'hit'; pcaBurst(P, TX, S.y + 10, 3, '#fff', 90, 0.3, 6, 'dot'); buzz(6); beep(660, 0.04, 'sine', 0.06); }
    };
    o.move = () => {}; o.up = () => {};
    o.draw = g => {
      const t = S.now, e = o.te === undefined ? -1 : t - o.te, win = o.done === true, lost = o.done === false;
      // 하늘: 구름 층과 지나가는 비행기, 바다와 야자수
      g.fillStyle = '#cdeefa'; g.fillRect(0, 86, 390, 180); const px = 440 - (t * 38) % 560; pcaPlane(g, px, 190, 0.42, [3, 12]);
      pcaCloud(g, 40, 230, 0.8, '#f6fcff'); pcaCloud(g, 260, 280, 1.0, '#f6fcff');
      g.fillStyle = '#7fc6e8'; g.fillRect(0, 336, 390, 56); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; for (let k = 0; k < 6; k++) { const x = (k * 70 + t * 14) % 440 - 30, y = 350 + (k % 3) * 12; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - 5, x + 20, y); g.stroke(); }
      g.beginPath(); g.ellipse(60, 336, 70, 12, 0, Math.PI, 0); g.fillStyle = '#e8d49a'; g.fill();
      inkLine(g, [[352, 392], [356, 300], [360, 260], [364, 300], [366, 392]], 1, '#a9703c', PCA_INK, 2.4); for (const [a, l] of [[-0.3, 50], [-1.1, 46], [-2.0, 44], [0.5, 46], [1.3, 40]]) { g.save(); g.translate(360, 262); g.rotate(a); inkLine(g, [[0, 0], [l * 0.5, -10], [l, 6], [l * 0.5, 0]], 1, '#59b86a', PCA_INK, 2.2); g.restore(); }
      g.fillStyle = '#f0d9a0'; g.fillRect(0, 392, 390, 8);
      const hole = win ? Math.min(1, e / 0.35) : 0;
      // 맨 위 구름 층
      for (let i = 0; i < 7; i++) { const x = i * 66 - 8, hx = Math.abs(x + 22 - TX); if (hole > 0 && hx < 70) continue; pcaCloud(g, x, 52 + (i % 2) * 8, 1.25, '#fff'); }
      if (hole > 0) pcaFx(g, []);
      // 튜브와 방방이
      pcaShadow(g, TX, 380, 66, 0.12);
      pcaTube(g, TX, FY + 14, S.sq, false);
      const ring = !lost && !win && S.tc - t < SEE && S.res === null;
      if (ring) { const f = clamp((S.tc - t) / SEE, 0, 1.2), r = 22 + 44 * f; g.save(); g.lineWidth = 6; g.strokeStyle = PCA_INK; g.beginPath(); g.ellipse(TX, FY + 8, r * 1.1, r * 0.5, 0, 0, 7); g.stroke(); g.lineWidth = 3.4; g.strokeStyle = f < W / SEE + 0.12 ? '#6fd08c' : '#ffd23e'; g.stroke(); g.setLineDash([5, 6]); g.lineWidth = 3; g.strokeStyle = '#fff'; g.beginPath(); g.ellipse(TX, FY + 8, 24 * 1.1, 12, 0, 0, 7); g.stroke(); g.restore(); }
      const k = 1.15; let ky = S.y, pose, rot = 0, cy = null;
      if (win) { const q = pcaEase(clamp(e / 0.4, 0, 1)); ky = FY - (FY - 70) * q; pose = { f: 5, L: [-2.7, -2.9], R: [2.7, 2.9], l: [-5, -7], m: [5, -7], r: 0, h: [0, 0, 0] }; }
      else if (lost) { const q = clamp((t - S.dive) / 0.8, 0, 1); cy = FY - 46 * k + (FY + 14 - 27 * k - (FY - 46 * k)) * q - Math.sin(q * 3.14) * 34; rot = 3.14 * Math.min(1, q * 1.4); pose = { f: 5, L: [-2.7, -2.9], R: [2.7, 2.9], l: [-6, -6], m: [6, -6] }; }
      else if (S.ph === 'rise') pose = { f: S.low ? 5 : 7, L: [-2.4, -2.9], R: [2.4, 2.9], l: [-6, -9], m: [6, -9], y: 0 };
      else pose = { f: S.res === 'early' ? 5 : 1, L: [-1.5, -1.3], R: [1.5, 1.3], l: [-8, 0], m: [8, 0], r: S.res === 'early' ? Math.sin(t * 30) * 0.2 : 0, y: S.sq > 0 ? 7 * S.sq : 0 };
      if (S.sq > 0.1 && !win && !lost) pose.y = 8 * S.sq;
      g.save(); if (lost) { g.beginPath(); g.rect(0, 0, 390, FY + 8); g.clip(); }
      if (cy !== null) { g.translate(TX, cy); g.rotate(rot); g.translate(0, 46 * k); } else g.translate(TX, ky);
      g.scale(k, k); dcDoll(g, pcaKid(9), pose); g.restore();
      if (lost || S.sq > 0.5) pcaTube(g, TX, FY + 14, S.sq, true);
      if (S.dm !== undefined && S.dm >= 0.88 && S.dm < 1.3) { const f = (S.dm - 0.88) / 0.42; g.save(); g.strokeStyle = '#3ddc84'; g.lineWidth = 7 * (1 - f) + 1; g.beginPath(); g.ellipse(TX, FY + 8, 24 + f * 60, 12 + f * 26, 0, 0, 7); g.stroke(); g.restore(); inkLine(g, dcStar(TX, FY - 6, 20 * (1 - f) + 6), 1, '#fff27a', PCA_INK, 2); pcaWord(g, '딱!', TX + 64, FY - 52 - f * 20, 40, '#e5484d', 0, 1 - f); }
      pcaFx(g, P);
      // 구름 구멍 가장자리
      if (hole > 0) pcaFx(g, []);
    };
    // 처음 기다리는 동안: 동그라미가 모이고 딱 맞는 순간 번쩍하는 모습을 되풀이한다
    o.demo = (tt) => {
      const u = tt % 1.8; S.now = tt; S.res = null; S.ph = u < 0.9 ? 'fall' : 'rise'; S.low = false; S.dm = u;
      if (u < 0.9) { S.y = FY - 200 * (1 - u / 0.9) * (1 - u / 0.9); S.tc = tt + (0.9 - u); S.sq = 0; }
      else { const v = (u - 0.9) / 0.9; S.y = FY - 200 * Math.sin(v * 3.14); S.tc = tt + 99; S.sq = u < 1.05 ? 1 - (u - 0.9) / 0.15 : 0; }
    };
    o.test = { snap: () => ({ ph: S.tc - S.now < SEE && S.res === null ? S.tc - S.now : null, busy: S.res !== null, dbg: S.tc }) };
    return o;
  },
  still(g, won) {
    if (won) {
      const gr = g.createLinearGradient(0, 0, 0, 390); gr.addColorStop(0, '#8fd0f2'); gr.addColorStop(1, '#e4f5fd'); g.fillStyle = gr; g.fillRect(0, 0, 390, 390);
      for (let i = 0; i < 8; i++) pcaCloud(g, i * 56 - 20 + (i % 2) * 10, 330 + (i % 3) * 10, 1.3, '#fff');
      pcaCloud(g, 30, 60, 0.9, '#fff');
      pcaPlane(g, 262, 150, 1.0, [3, 12, 5]);
      pcaDoll(g, 9, 112, 330, 1.9, { f: 7, L: [-2.4, -2.8], R: [2.5, 3.1], l: [-8, -6], m: [8, -10], h: [0, -1, 0.1], r: 0.05 });
      for (const [x, y, r] of [[40, 160, 7], [190, 60, 6], [350, 60, 7], [200, 250, 5]]) inkLine(g, dcStar(x, y, r + 4), 1, '#fff3a3', PCA_INK, 1.4);
    } else {
      g.fillStyle = '#8fd0f2'; g.fillRect(0, 0, 390, 250); g.fillStyle = '#f0d9a0'; g.fillRect(0, 250, 390, 140); pcaCloud(g, 40, 70, 1.0, '#fff'); pcaCloud(g, 250, 100, 0.8, '#fff');
      g.beginPath(); g.ellipse(195, 340, 200, 40, 0, 0, 7); g.fillStyle = '#e6c882'; g.fill();
      pcaTube(g, 195, 330, 0, false);
      for (const d of [-1, 1]) { dcTube(g, [[195 + d * 14, 322], [195 + d * 18 + d * 6, 232], [195 + d * 30, 168]], 15, '#46568c'); }
      for (const [d, a] of [[-1, 0.4], [1, -0.5]]) { g.save(); g.translate(195 + d * 36, 160); g.rotate(a * -d + d * 0.2); dcOval(g, 0, 0, 14, 9, '#fff', 2.4); inkLine(g, [[-10, 4], [10, 4]], 1, null, '#e5484d', 3, true); g.restore(); }
      pcaTube(g, 195, 330, 0, true);
      for (const [x, y, r] of [[120, 350, 30], [280, 354, 36]]) { g.globalAlpha = 0.9; g.beginPath(); g.ellipse(x, y, r, r * 0.35, 0, Math.PI, 0); g.fillStyle = '#ead29a'; g.fill(); g.strokeStyle = PCA_INK; g.lineWidth = 2.2; g.stroke(); g.globalAlpha = 1; }
      pcaSay(g, '…', 100, 110, 30, 150, 150); for (const [x, y, a] of [[130, 130, -0.4], [250, 126, 0.5]]) { g.save(); g.translate(x, y); g.rotate(a); inkLine(g, [[0, 0], [6, -14]], 1, null, PCA_INK, 3, true); g.restore(); }
    }
  },
};

// ── 고함찬: 문지르기 ──
function pcaSeaweed(g, x, y, len, ph, w) {
  for (const [c, lw] of [[PCA_INK, (w || 7) + 3.4], ['#4fa36a', w || 7]]) { g.strokeStyle = c; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 8; i++) { const q = i / 8, px = x + Math.sin(q * 6 + ph) * 7 * q, py = y + q * len; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); }
}
PC_PLAY[0] = {
  word: '비벼!', ask: '좌우로 쓱쓱 비벼!', hint: { k: 'scrub', x: 120, y: 430, x2: 270, y2: 430 }, begin: 'use',
  bg: ['#bfe6f5', '#f2dca0', 342], win: '파도가 돌아갔다.', ng: '입에서 미역이 나왔다.',
  make(lv, fast) {
    const R = Math.min([7, 9, 11, 13][lv], Math.floor(10 / fast)), NEED = 200 * R, SURG = [[], [], [], [1.0, 1.8, 2.6]][lv].map(w => w / fast), MINRUN = 30, CAP = 120, DECAY = 0.3, YF0 = 322, YF1 = 40, P = [];
    const S = { lx: null, dir: 0, run: 0, bank: 0.28 * NEED, now: 0, last: -9, si: 0, warn: 0, yf: 0, fill: 0.28, pulse: 0, shout: 0, hx: 0, fl: [] };
    S.yf = YF0 - (YF0 - YF1) * S.fill;
    for (let i = 0; i < 3; i++) S.fl.push({ k: i % 2 ? 'fish' : 'tube', ox: 70 + i * 110 + rnd(-14, 14), oy: 14 + (i % 2) * 22, ph: rnd(0, 6), vx: 0, vy: 0, air: false, x: 0, y: 0, r: 0 });
    const o = { T: 5, late: false, done: null };
    o.update = (dt) => {
      const t = S.now += dt, e = pcaTail(o, t); S.pulse = Math.max(0, S.pulse - dt * 6); S.hx *= Math.exp(-dt * 12);
      if (o.done === null) {
        if (t - S.last > 0.25) S.bank = Math.max(0, S.bank - DECAY * NEED * dt);
        if (S.si < SURG.length) { if (!S.warn && t >= SURG[S.si] - 0.8) { S.warn = 1; pcaPut(P, 195, 180, 0, -10, '#e5484d', 0.9, 54, 'txt', '큰 파도!'); beep(120, 0.3, 'sawtooth', 0.06, 0.8); } if (t >= SURG[S.si]) { S.bank = Math.max(0, S.bank - 0.15 * NEED); S.warn = 0; S.si++; shake(5); buzz(30); pcaBurst(P, 195, S.yf, 8, '#fff', 200, 0.6, 10, 'dot'); } }
        const live = S.run >= MINRUN ? Math.min(S.run, CAP) : 0; S.fill = clamp((S.bank + live) / NEED, 0, 1); if (S.fill >= 1) o.done = true;
      }
      const tgt = o.done === true ? 1.15 : o.done === false ? -0.4 : S.fill, speed = o.done === false ? 4 : o.done === true ? 12 : 16; S.fill2 = (S.fill2 === undefined ? S.fill : S.fill2); S.fill2 += (tgt - S.fill2) * Math.min(1, dt * speed); S.yf = YF0 - (YF0 - YF1) * S.fill2;
      for (const f of S.fl) { if (f.air) { f.vy += 900 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.r += f.vx * dt * 0.02; } }
      if (e >= 0 && !o.fx) { o.fx = 1; if (o.done) { for (const f of S.fl) { f.air = true; f.x = f.ox + 20; f.y = S.yf - f.oy; f.vx = rnd(-70, 70); f.vy = -rnd(520, 700); } pcaPut(P, 195, 200, 0, -20, '#ff6b4a', 0.9, 70, 'txt', '고함!'); pcaBurst(P, 195, 150, 14, '#fff', 300, 0.9, 12, 'dot'); buzz([30, 30, 60]); beep(700, 0.3, 'triangle', 0.12, 1.8); } else { pcaBurst(P, 195, 400, 16, '#bfe6f5', 380, 0.9, 12, 'dot'); shake(9); buzz([60, 40, 100]); beep(90, 0.5, 'sawtooth', 0.14, 0.5); } }
      pcaStep(P, dt);
    };
    o.down = (x) => { if (o.done !== null) return; S.lx = x; };
    o.move = (x) => {
      if (o.done !== null || S.lx === null) { S.lx = x; return; } const dx = x - S.lx; S.lx = x; if (Math.abs(dx) < 0.4) return; const d = Math.sign(dx);
      if (S.dir === 0 || d === S.dir) { S.run += Math.abs(dx); S.dir = d; }
      else { if (S.run >= MINRUN) { S.bank += Math.min(S.run, CAP); S.pulse = 1; pcaBurst(P, 195 + rnd(-90, 90), S.yf + 4, 3, '#fff', 120, 0.35, 8, 'dot'); beep(180 + S.fill * 300, 0.04, 'square', 0.05); buzz(6); if (S.fill > 0.6) shake(2); } S.run = Math.abs(dx); S.dir = d; }
      S.last = S.now; S.hx = clamp(S.hx + dx * 0.12, -9, 9);
    };
    o.up = () => { if (S.run >= MINRUN && o.done === null) S.bank += Math.min(S.run, CAP); S.run = 0; S.dir = 0; S.lx = null; };
    o.draw = g => {
      const t = S.now, e = o.te === undefined ? -1 : t - o.te, win = o.done === true, lose = o.done === false, yf = S.yf, HZ = 98;
      // 먼 바다는 잔잔하고 파도는 아래(해변) 쪽으로 밀려온다
      g.fillStyle = '#8fd0f2'; g.fillRect(0, HZ, 390, 244); g.fillStyle = 'rgba(255,255,255,.5)'; for (let k = 0; k < 8; k++) { const x = (k * 71 + t * 6) % 420 - 20, y = HZ + 14 + k * 11; g.fillRect(x, y, 22, 2.4); }
      pcaCloud(g, 40, 40, 0.8, '#fff'); pcaCloud(g, 270, 62, 0.65, '#fff'); inkLine(g, [[330, HZ], [340, HZ - 16], [356, HZ - 16], [366, HZ]], 1, '#9fb6c9', 0, 0);
      // 파도 몸통: 앞쪽(yf)이 거품 띠
      const top = Math.max(HZ, yf - 190);
      if (yf > HZ + 2) {
        const gr = g.createLinearGradient(0, top, 0, yf); gr.addColorStop(0, '#5eb4dc'); gr.addColorStop(1, '#2f86bd'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, top); g.lineTo(390, top); for (let x = 390; x >= 0; x -= 15) g.lineTo(x, yf + Math.sin(x * 0.07 + t * 3) * 6 - (lose ? 0 : 0)); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 2.4; for (let k = 1; k < 5; k++) { const y = top + (yf - top) * k / 5; g.beginPath(); for (let x = 0; x <= 390; x += 15) { const yy = y + Math.sin(x * 0.05 + t * 2 + k) * 4; x ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke(); }
        g.lineJoin = 'round'; g.beginPath(); for (let x = 0; x <= 390; x += 13) { const yy = yf + Math.sin(x * 0.07 + t * 3) * 6 + Math.abs(Math.sin(x * 0.19 + t * 2)) * 6; x ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.strokeStyle = PCA_INK; g.lineWidth = 12; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 8; g.stroke();
        // 떠밀리는 물고기와 튜브
        for (const f of S.fl) { const x = f.air ? f.x : f.ox, y = f.air ? f.y : yf - f.oy + Math.sin(t * 4 + f.ph) * 3; if (f.k === 'fish') { g.save(); g.translate(x, y); g.rotate(f.air ? f.r : Math.sin(t * 5 + f.ph) * 0.15); g.scale(1.5, 1.5); pcaGullItem(g, 2, 0, 0, 1); g.restore(); } else { g.beginPath(); g.ellipse(x, y, 24, 12, f.air ? f.r : 0, 0, 7); g.fillStyle = '#ffd23e'; g.fill(); g.strokeStyle = PCA_INK; g.lineWidth = 2.6; g.stroke(); g.beginPath(); g.ellipse(x, y, 10, 4.6, f.air ? f.r : 0, 0, 7); g.fillStyle = '#6fb6d8'; g.fill(); g.lineWidth = 2; g.stroke(); } }
      } else if (win) for (const f of S.fl) if (f.air) { g.save(); g.translate(f.x, f.y); g.rotate(f.r); if (f.k === 'fish') { g.scale(1.5, 1.5); pcaGullItem(g, 2, 0, 0, 1); } else { g.beginPath(); g.ellipse(0, 0, 24, 12, 0, 0, 7); g.fillStyle = '#ffd23e'; g.fill(); g.strokeStyle = PCA_INK; g.lineWidth = 2.6; g.stroke(); } g.restore(); }
      // 해변과 아주 가까운 거품
      g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); for (let x = 0; x <= 390; x += 15) { const yy = 338 + Math.sin(x * 0.09 + t * 2) * 3; x ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.lineTo(390, 346); g.lineTo(0, 346); g.fill();
      // 고함 글자: 파도 앞을 따라 오르며 커진다
      const sz = 30 + 120 * Math.min(1, S.fill2 < 0 ? 0 : S.fill2) + S.pulse * 10, ty = clamp((350 + yf) / 2 + 20, 140, 330); if (!lose || e < 0.2) { g.save(); g.globalAlpha = win ? Math.max(0, 1 - e * 2) : 1; pcaWord(g, '고함!', 195 + S.hx * 2, ty, sz, '#ff6b4a', Math.sin(t * 40) * 0.03 * (S.now - S.last < 0.2 ? 1 : 0)); g.restore(); }
      if (S.now - S.last < 0.3 && o.done === null) for (let i = 1; i <= 3; i++) { g.strokeStyle = `rgba(255,255,255,${0.7 - i * 0.18})`; g.lineWidth = 5; g.beginPath(); g.arc(195, 392, 40 + i * 30 + (t * 120) % 20, 4.0, 5.42); g.stroke(); }
      // 고함찬 뒷모습: 두 손을 입에 모으고
      const bx = 195 + S.hx, by = 398 + (S.now - S.last < 0.2 ? Math.sin(t * 60) * 1.4 : 0);
      inkLine(g, [[bx - 52, by + 100], [bx - 40, by + 28], [bx - 8, by + 18], [bx + 8, by + 18], [bx + 40, by + 28], [bx + 52, by + 100]], 7, '#ff9d7a', PCA_INK, 2.6);
      for (const d of [-1, 1]) { dcTube(g, [[bx + d * 42, by + 36], [bx + d * 56, by + 6], [bx + d * 32, by - 18]], 14, castTint(CAST[0], 0.12)); dcOval(g, bx + d * 28, by - 20, 8, 8, '#ffdfc0', 2.2); }
      g.save(); g.translate(bx, by - 4); g.scale(1.75, 1.75); dcRear(g, CAST[0]); g.restore();
      if (win) { for (const d of [-1, 1]) { dcOval(g, bx + d * 70, by - 40 - Math.abs(Math.sin(e * 12)) * 12, 9, 9, '#ffdfc0', 2.4); } }
      if (lose) { const q = clamp(e / 0.6, 0, 1); g.fillStyle = '#3f9ccf'; g.beginPath(); g.moveTo(0, yf + 10); for (let x = 0; x <= 390; x += 15) g.lineTo(x, yf + 10 + Math.sin(x * 0.08 + t * 6) * 7); g.lineTo(390, 560); g.lineTo(0, 560); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); for (let x = 0; x <= 390; x += 15) { const yy = yf + 10 + Math.sin(x * 0.08 + t * 6) * 7; x ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke(); if (q > 0.5) { pcaSeaweed(g, bx - 14, by - 40, 34, 0, 6); pcaSeaweed(g, bx + 10, by - 44, 28, 2, 6); } }
      pcaFx(g, P);
    };
    o.test = { snap: () => ({ fill: S.fill, run: S.run, dir: S.dir }) };
    return o;
  },
  still(g, won) {
    if (won) {
      g.fillStyle = '#bfe6f5'; g.fillRect(0, 0, 390, 390); g.fillStyle = '#8fd0f2'; g.fillRect(0, 210, 390, 100); g.fillStyle = '#f2dca0'; g.fillRect(0, 310, 390, 80);
      for (let i = 0; i < 14; i++) { g.save(); g.translate(195, 330); g.rotate(i * 0.45); g.fillStyle = i % 2 ? 'rgba(255,255,255,.3)' : 'rgba(255,230,160,.22)'; g.fillRect(-12, -480, 24, 480); g.restore(); }
      g.strokeStyle = '#fff'; g.lineWidth = 8; g.beginPath(); for (let x = 0; x <= 390; x += 15) { const yy = 214 + Math.sin(x * 0.07) * 4; x ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke();
      pcaWord(g, '고함!', 195, 130, 120, '#ff6b4a', -0.05);
      for (const [x, y, a] of [[70, 60, -0.5], [320, 80, 0.7]]) { g.save(); g.translate(x, y); g.rotate(a); g.scale(1.7, 1.7); pcaGullItem(g, 2, 0, 0, 1); g.restore(); } g.beginPath(); g.ellipse(330, 200, 26, 13, 0.3, 0, 7); g.fillStyle = '#ffd23e'; g.fill(); g.strokeStyle = PCA_INK; g.lineWidth = 2.8; g.stroke();
      pcaDoll(g, 0, 195, 372, 2.1, { f: 7, L: [-2.7, -2.9], R: [2.7, 2.9], l: [-10, 0], m: [10, 0] });
      for (const [x, y, r] of [[100, 200, 6], [290, 280, 5]]) inkLine(g, dcStar(x, y, r + 4), 1, '#fff3a3', PCA_INK, 1.4);
    } else {
      g.fillStyle = '#9fd8ee'; g.fillRect(0, 0, 390, 390); g.fillStyle = '#6fb6d8'; g.fillRect(0, 300, 390, 90);
      pcaBigFace(g, 0, 195, 190, 4.6, 5, 0.95, 0);
      for (const [x, y, ph] of [[170, 238, 0], [205, 250, 1.6], [232, 232, 3]]) pcaSeaweed(g, x, y, 110 + ph * 12, ph, 9);
      pcaSeaweed(g, 120, 100, 70, 2, 8); pcaSeaweed(g, 265, 96, 80, 4, 8);
      g.save(); g.translate(250, 54); g.rotate(0.5); g.scale(1.7, 1.7); pcaGullItem(g, 2, 0, 0, 1); g.restore();
      for (const [x, y] of [[90, 270], [310, 280], [340, 190], [60, 180]]) { g.beginPath(); g.moveTo(x, y - 12); g.quadraticCurveTo(x + 9, y + 2, x, y + 8); g.quadraticCurveTo(x - 9, y + 2, x, y - 12); g.fillStyle = '#bfe6f5'; g.fill(); g.strokeStyle = PCA_INK; g.lineWidth = 1.8; g.stroke(); }
    }
  },
};
