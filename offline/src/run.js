// 지각이다!: 횡스크롤 질주. 오른쪽=점프(길게 높이, 공중에서 한 번 더), 왼쪽=슬라이드.
// 코인은 어디에나 있고, 많은 코인일수록 위험한 자리에 있다. 땅으로만 가면 안전하지만 점수가 낮다.
// 목숨 대신 지각 시계가 줄어든다. 부딪히면 크게 깎이고, 알람시계를 먹으면 는다.
Games.run = function () {
  const PX = 84, G = 2400, FULL = 30;
  // 낮 → 노을 → 밤 → 새벽. [하늘 위, 하늘 아래, 먼 건물, 가까운 건물, 창문, 인도, 차도]
  const TIMES = [
    ['#7cc4de', '#e6f2df', '#a9ccd2', '#6f9aa8', '#d9ecec', '#c9c5b8', '#5c6480'],
    ['#ee7f58', '#fbd59b', '#d98d6c', '#8f5a63', '#ffd98a', '#c2a493', '#4b4664'],
    ['#151b3f', '#3f4079', '#2b2f60', '#20244c', '#ffdf7d', '#6b6d8c', '#282b49'],
    ['#5f73b3', '#f4c3bd', '#8f90bd', '#5b628f', '#ffeec2', '#a9a3b6', '#474c6e'],
  ].map(r => r.map(hex));
  const SIGNS = [['분식', '#e8552f'], ['문구', '#2f8f6b'], ['약국', '#2f6fd0'], ['빵집', '#c9822b'], ['만화방', '#8a4fbf'], ['꽃집', '#d64f86'], ['편의점', '#2a8c9e']];
  const PLACES = ['문구점 앞', '횡단보도 앞', '분식집 앞', '육교 아래', '학원 골목', '학원 정문', '3층 계단', '교실 뒷문'];
  const ENDS = ['선생님과 눈이 마주쳤다', '출석 부르는 소리가 들린다', '신발 끈이 풀렸다', '버스는 이미 떠났다', '숙제를 집에 두고 왔다', '교문이 닫혔다', '코인은 많이 벌었다'];

  const POWER = { magnet: ['자석', 8], giant: ['버블티 거인', 6], dash: ['번개 질주', 4], twice: ['코인 두 배', 9] };
  let y = 0, vy = 0, on = true, jumps = 0, held = false, slide = false, zoom = 1, dist = 0, speed = 270, t = 0, squash = 0;
  let things = [], gap = 0.7, id = 0, left = FULL, safe = 0, mark = 0, note = null, pts = 0, coins = 0, streak = 0, fever = 0, juice = 0;
  let sinceClock = 0, sincePower = 4, lastChunk = -1, hits = 0, solo = null, taught = false;
  const buff = {}; let idle = 0;
  const meters = () => dist / 23, hard = () => Math.min(1, meters() / 2200);
  const fast = () => buff.dash || fever, tough = () => fever || buff.dash || buff.giant, sliding = () => slide && on;
  const tall = () => (sliding() ? 25 : 52) * (buff.giant ? 1.5 : 1);
  const lerpAll = () => { const p = meters() / 500, i = Math.floor(p) % 4, f = Math.max(0, (p % 1 - 0.75) * 4); return TIMES[i].map((c, k) => mix(c, TIMES[(i + 1) % 4][k], f)); };
  const ground = () => Math.round(H * 0.66), tell = (s, d) => { note = { s, t: d || 1.5 }; };

  // ── 길 조각. 자리는 모두 초 단위라 빨라져도 뛸 틈은 그대로다. [나오는 거리m, 비중, 길이(초), 그리기]
  const SIZE = { cone: [24, 30], cones: [52, 30], puddle: [74, 5], board: [34, 50], scooter: [62, 26], bird: [28, 18], banner: [44, 70] };
  let base = 0;
  const X = s => base + s * speed;
  const put = (k, s, up) => { const [w, h] = SIZE[k]; things.push({ k, x: X(s) - w / 2, w, h, up: up || 0, id: id++ }); };
  const span = (k, s, len, up) => things.push({ k, x: X(s), w: len * speed, h: 0, up: up || 0, id: id++ });
  const coin = (s, up) => things.push({ k: 'coin', x: X(s) - 9, w: 18, h: 18, up, id: id++ });
  const gem = (s, up) => things.push({ k: 'gem', x: X(s) - 14, w: 28, h: 28, up, id: id++ });   // 큰 코인: 위험한 자리에만
  const line = (a, b, up) => { const n = Math.max(1, Math.round((b - a) * speed / 34)); for (let i = 0; i <= n; i++) coin(a + (b - a) * i / n, up); };
  const arc = (s, high) => { const T = high ? 0.74 : 0.517, n = high ? 5 : 3; for (let i = 0; i < n; i++) { const q = T * (i + 0.8) / (n + 0.6); const h = high ? (q < 0.413 ? 620 * q - 750 * q * q : 128 - 1200 * (q - 0.413) ** 2) : 620 * q - 1200 * q * q; coin(s + q, h + 14); } };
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
  ];
  function spawn() {
    base = W + 50;
    if (fever > 1) { for (let i = 0; i < 14; i++) for (const lane of [0, 1]) coin(i * 0.075, 16 + lane * 46 + (Math.sin((id + i) * 0.5) + 1) * 34); gap = 1.08; return; }
    const m = meters(); let pool = CHUNKS.map((c, i) => [i, c[1] * (i === lastChunk ? 0.2 : 1)]).filter(p => CHUNKS[p[0]][0] <= m);
    let r = Math.random() * pool.reduce((a, p) => a + p[1], 0), k = 0; for (const [i, w] of pool) if ((r -= w) <= 0) { k = i; break; }
    if (m >= 250 && !taught) { k = 6; taught = true; tell('왼쪽을 눌러 슬라이드!', 2.4); }
    if (solo !== null) k = solo;
    lastChunk = k; const c = CHUNKS[k]; c[3]();
    gap = c[2] + 0.42 - hard() * 0.27;
    if (solo !== null) return;
    if (sinceClock > 8) { sinceClock = 0; things.push({ k: 'clock', x: X(c[2] + 0.05), w: 30, h: 30, up: 8, id: id++ }); }     // 시계는 안전한 자리
    if (sincePower > 12) { sincePower = 0; const ks = Object.keys(POWER); things.push({ k: ks[Math.floor(Math.random() * 4)], x: X(c[2] - 0.15), w: 30, h: 30, up: 128, id: id++ }); }  // 강화는 두 번 뛰어야 닿는 자리
  }

  function jump() {
    held = true; slide = false; if (jumps >= 2) return;
    if (on) for (let i = 0; i < 5; i++) puff(PX + rnd(-8, 8), ground() - y, rnd(-90, 10), rnd(-60, 0), '#ffffff', 0.35, 4);
    vy = jumps ? 560 : 620; jumps++; on = false; squash = 0.12; beep(jumps === 1 ? 420 : 560, 0.09, 'square', 0.05, 1.5);
  }
  function hit(o) {
    if (safe) return;
    hits++; left -= 6.5; safe = 1.4; streak = 0; shake(9); beep(180, 0.3, 'sawtooth', 0.08, 0.4); tell('아야! 콤보 끊김', 0.9);
    if (o.k === 'pit') { y = 1; vy = 760; on = false; jumps = 1; } else o.fly = 1;
  }
  const mult = () => Math.min(5, 1 + Math.floor(streak / 25)) * (buff.twice ? 2 : 1);

  function update(dt) {
    t += dt; safe = Math.max(0, safe - dt); squash = Math.max(0, squash - dt); sinceClock += dt; sincePower += dt;
    if (streak >= 25 && (idle += dt) > 2) { idle = 0.6; streak = Math.floor(streak / 25) * 25 - 1; }   // 코인을 안 먹으면 배수가 식는다
    for (const k in buff) if ((buff[k] -= dt) <= 0) { delete buff[k]; if (k === 'giant' || k === 'dash') safe = 0.9; }
    if (fever && (fever -= dt) <= 0) { fever = 0; safe = 1; }
    zoom += ((buff.giant ? 1.7 : 1) - zoom) * Math.min(1, dt * 10);
    if (solo === null) speed = Math.min(520, 270 + meters() * 0.13);
    const dx = speed * (buff.dash ? 1.55 : fever ? 1.2 : 1) * dt; dist += dx;
    if (!fever) left -= dt * (1 + Math.min(1.2, meters() / 2500));
    const was = y;
    if (!on) { vy -= (held && vy > 0 ? 1500 : slide ? G * 2.2 : G) * dt; y += vy * dt; }

    for (const o of things) { o.x -= dx; if (o.fly) { o.fly += dt; o.x += dx * 2.2; o.up += (420 - o.fly * 500) * dt; if (o.fly > 1.9) o.dead = true; } }
    // 발 디딜 곳: 정류장 지붕은 위에서만 밟힌다
    const under = things.find(o => o.k === 'roof' && o.x < PX + 12 && o.x + o.w > PX - 12 && was >= o.up - 1 && y <= o.up + 0.5);
    if (under && vy <= 0) { if (!on) { squash = 0.1; } y = under.up; vy = 0; on = true; jumps = 0; }
    else if (y <= 0) {
      const pit = !tough() && things.find(o => o.k === 'pit' && o.x + 5 < PX && o.x + o.w - 5 > PX);
      if (pit && !safe) hit(pit); else { if (!on) squash = 0.1; y = 0; vy = 0; on = true; jumps = 0; }
    } else if (on) { on = false; vy = 0; jumps = 1; }

    gap -= dx / speed; if (gap <= 0) spawn();
    const h = tall();
    for (const o of things) {
      if (o.dead || o.fly || o.k === 'roof' || o.k === 'pit') continue;
      const good = !SIZE[o.k];
      if ((o.k === 'coin' || o.k === 'gem') && (buff.magnet || fever)) { const ox = PX - 9 - o.x, oy = y + 18 - o.up, d = Math.hypot(ox, oy); if (d < 170) { const q = Math.min(1, dt * 14); o.x += ox * q; o.up += oy * q; } }
      const pad = good ? -7 : 5;
      if (PX + 11 < o.x + pad || PX - 10 > o.x + o.w - pad || y > o.up + o.h - (good ? -8 : 4) || y + h < o.up + (good ? -8 : 2)) continue;
      if (o.k === 'coin' || o.k === 'gem') {
        const big = o.k === 'gem', had = Math.floor(streak / 25); o.dead = true; idle = 0; coins++; streak += big ? 5 : 1; pts += (big ? 100 : 10) * mult(); if (big) { juice = Math.min(99, juice + 4); for (let i = 0; i < 8; i++) puff(o.x + 14, ground() - o.up - 14, rnd(-120, 120), rnd(-160, 20), '#ffd23e', 0.5, 5); } beep(760 + Math.min(12, streak % 25) * 35, 0.05, 'sine', 0.05, 1.2); puff(o.x + 9, ground() - o.up - 9, rnd(-40, 40), rnd(-80, 0), '#fff3b8', 0.3, 4);
        if (Math.floor(streak / 25) > had && streak < 125) tell('코인 x' + Math.min(5, 1 + Math.floor(streak / 25)), 0.9);
        if (!fever && ++juice >= 100) { juice = 0; fever = 7; tell('피버 타임!!', 1.6); beep(500, 0.5, 'triangle', 0.09, 2.5); for (const q of things) if (SIZE[q.k]) { q.k = 'coin'; q.w = q.h = 18; } things = things.filter(q => q.k !== 'pit'); gap = Math.min(gap, 0.1); }
      } else if (o.k === 'clock') { o.dead = true; left = Math.min(FULL, left + 7); tell('+7초', 0.9); beep(660, 0.2, 'triangle', 0.08, 1.6); }
      else if (POWER[o.k]) { o.dead = true; buff[o.k] = POWER[o.k][1]; tell(POWER[o.k][0] + '!', 1.2); beep(520, 0.3, 'triangle', 0.08, 2); }
      else if (tough()) { o.fly = 1; pts += 20; shake(3); beep(220, 0.1, 'square', 0.05, 0.6); }
      else hit(o);
    }
    things = things.filter(o => !o.dead && o.x + o.w > -120);
    if (left <= 0) { left = 0; shake(8); return end(Math.floor(meters()) + 'm, ' + ENDS[Math.floor(Math.random() * ENDS.length)]); }
    const m = Math.floor(meters());
    if (Math.floor(m / 250) > mark) { mark = Math.floor(m / 250); if (!note) tell(PLACES[(mark - 1) % PLACES.length], 1.6); }
    if (note && (note.t -= dt) <= 0) note = null;
    hud(total() + '점', m + 'm  코인 x' + mult() + (Object.keys(buff).length ? '\n' + Object.keys(buff).map(k => POWER[k][0] + ' ' + Math.ceil(buff[k])).join('  ') : ''));
  }
  const total = () => Math.floor(meters()) + pts;

  function skyline(par, base, col, win, near) {
    const step = near ? 118 : 74, off = dist * par, i0 = Math.floor(off / step);
    for (let i = i0 - 1; i < i0 + W / step + 2; i++) {
      const x = i * step - off, r = hash(i + (near ? 500 : 0)), h = near ? 110 + r * 90 : 170 + r * 170;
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
  }

  function runner(gy) {
    const air = !on, a = t * speed * 0.052, sq = squash > 0 ? 0.92 : 1;
    cx.save(); cx.translate(PX, gy - y); const big = zoom; cx.scale(big / sq, big * sq); if (sliding()) { cx.translate(-16, -9); cx.rotate(-1.15); }
    if (safe && Math.floor(t * 14) % 2) cx.globalAlpha = 0.35;
    cx.lineCap = 'round'; cx.lineJoin = 'round';
    const limb = (c, w, pts) => { cx.strokeStyle = c; cx.lineWidth = w; cx.beginPath(); pts.forEach((p, i) => i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1])); cx.stroke(); };
    const leg = (ph, c) => {
      const s = air ? (ph ? -0.9 : 0.8) : Math.sin(a + ph), l = air ? 0.7 : Math.max(0, Math.cos(a + ph));
      const kx = s * 8 + 2, ky = -10 - l * 3, fx = s * 13 - l * 5, fy = -2 - l * 9;
      limb(c, 7, [[-1, -20], [kx, ky], [fx, fy]]); limb('#fff', 6, [[fx, fy], [fx + 5, fy]]);
    };
    const arm = ph => { const s = air ? 1 : Math.sin(a + ph); limb('#e9b321', 6, [[0, -34], [-s * 7, -26], [-s * 7 + 8, -27 - s * 5]]); };
    leg(Math.PI, '#26305c'); arm(0);
    cx.fillStyle = '#d64f86'; rr(-17, -40, 12, 20, 5); cx.fill();
    cx.fillStyle = '#ffd23e'; rr(-8, -41, 16, 24, 6); cx.fill();
    leg(0, '#35427a'); arm(Math.PI);
    const hair = '#3a2430', sw = air ? clamp(vy / 90, -7, 7) : Math.sin(a * 2) * 3;
    limb(hair, 7, [[-7, -55], [-15, -53 + sw * 0.4], [-21, -46 + sw]]);
    cx.fillStyle = '#ffdcc2'; cx.beginPath(); cx.arc(2, -51, 10, 0, 7); cx.fill();
    cx.fillStyle = hair; cx.beginPath(); cx.arc(0, -53, 11, Math.PI * 0.72, Math.PI * 1.86); cx.closePath(); cx.fill();
    cx.fillStyle = '#26203a'; cx.beginPath(); cx.arc(7, -50, 1.7, 0, 7); cx.fill();
    cx.restore();
    if (fast()) { cx.strokeStyle = 'rgba(255,255,255,.75)'; cx.lineWidth = 3; for (let i = 0; i < 4; i++) { const ly = gy - y - 8 - i * 14, lx = PX - 26 - (t * 700 + i * 37) % 40; cx.beginPath(); cx.moveTo(lx, ly); cx.lineTo(lx - 26, ly); cx.stroke(); } }
  }

  function thing(o, gy) {
    const x = o.x, b = gy - o.up;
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
    } else item(o.k, x + 15, b - 15 + Math.sin(t * 5) * 2);
  }
  function item(k, x, y, s) {
    cx.save(); cx.translate(x, y); cx.scale(s || 1, s || 1); cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(0, 0, 19, 0, 7); cx.fill(); cx.strokeStyle = k === 'clock' ? '#d9363e' : '#d64f86'; cx.lineWidth = 3; cx.stroke(); cx.lineCap = 'round';
    if (k === 'clock') { cx.fillStyle = '#d9363e'; cx.beginPath(); cx.arc(0, 1, 11, 0, 7); cx.fill(); cx.beginPath(); cx.arc(-8, -9, 4, 0, 7); cx.arc(8, -9, 4, 0, 7); cx.fill(); cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(0, 1, 8, 0, 7); cx.fill(); cx.strokeStyle = '#14264f'; cx.lineWidth = 2.2; cx.beginPath(); cx.moveTo(0, -4); cx.lineTo(0, 1); cx.lineTo(4, 3); cx.stroke(); }
    else if (k === 'magnet') { cx.strokeStyle = '#d9363e'; cx.lineWidth = 6; cx.lineCap = 'butt'; cx.beginPath(); cx.arc(0, -1, 7.5, Math.PI, 0, true); cx.moveTo(-7.5, -1); cx.lineTo(-7.5, -8); cx.moveTo(7.5, -1); cx.lineTo(7.5, -8); cx.stroke(); cx.fillStyle = '#9aa7bd'; cx.fillRect(-10.5, -11, 6, 4); cx.fillRect(4.5, -11, 6, 4); }
    else if (k === 'giant') { cx.translate(-10, -11); cx.fillStyle = '#e6b98a'; cx.beginPath(); cx.moveTo(2, 3); cx.lineTo(18, 3); cx.lineTo(15, 24); cx.lineTo(5, 24); cx.fill(); cx.fillStyle = '#4a2b22'; for (const q of [[7, 21], [11, 21], [13, 17], [8.5, 17]]) { cx.beginPath(); cx.arc(q[0], q[1], 2, 0, 7); cx.fill(); } cx.fillStyle = '#d64f86'; cx.fillRect(0, 1, 20, 4); cx.fillRect(10, -5, 3.5, 8); }
    else if (k === 'dash') { cx.fillStyle = '#ffb800'; cx.beginPath(); cx.moveTo(3, -13); cx.lineTo(-8, 3); cx.lineTo(-1, 3); cx.lineTo(-3, 13); cx.lineTo(8, -3); cx.lineTo(1, -3); cx.closePath(); cx.fill(); }
    else { cx.fillStyle = '#2f8f6b'; cx.font = "20px 'Do Hyeon',sans-serif"; cx.textAlign = 'center'; cx.fillText('x2', 0, 7); }
    cx.restore();
  }

  function draw() {
    const c = lerpAll().map(css), gy = ground(), sky = cx.createLinearGradient(0, 0, 0, gy);
    sky.addColorStop(0, c[0]); sky.addColorStop(1, c[1]); cx.fillStyle = sky; cx.fillRect(-20, -20, W + 40, gy + 20);
    // 해와 달은 500m마다 한 번 진다
    const p = (dist / 23 / 500) % 1, night = Math.floor(dist / 23 / 500) % 4 === 2;
    cx.fillStyle = night ? '#fff3c9' : '#fffbe6'; cx.beginPath(); cx.arc(W * (0.82 - p * 0.25), gy * (0.3 + p * 0.4), night ? 24 : 32, 0, 7); cx.fill();
    skyline(0.12, gy - 6, c[2], c[4], false);
    skyline(0.42, gy - 6, c[3], c[4], true);
    cx.fillStyle = c[5]; cx.fillRect(-20, gy - 6, W + 40, 62);
    // 점자블록
    const off = dist % 34;
    cx.fillStyle = '#e8b52c'; cx.fillRect(-20, gy + 20, W + 40, 15);
    cx.fillStyle = 'rgba(90,60,0,.28)'; for (let x = -off - 34; x < W + 34; x += 34) cx.fillRect(x, gy + 20, 2, 15);
    cx.fillStyle = 'rgba(0,0,0,.18)'; cx.fillRect(-20, gy + 50, W + 40, 6);
    cx.fillStyle = c[6]; cx.fillRect(-20, gy + 56, W + 40, H);
    cx.fillStyle = 'rgba(255,255,255,.55)'; const lo = (dist * 1.25) % 130;
    for (let x = -lo - 130; x < W + 130; x += 130) cx.fillRect(x, gy + 56 + (H - gy - 56) * 0.42, 66, 7);

    if (fever) { const g = cx.createLinearGradient(0, 0, 0, gy); g.addColorStop(0, 'rgba(255,126,176,.75)'); g.addColorStop(1, 'rgba(255,226,120,.45)'); cx.globalAlpha = Math.min(1, fever); cx.fillStyle = g; cx.fillRect(-20, -20, W + 40, gy + 14); cx.globalAlpha = 1; }
    const flat = o => o.k === 'puddle' || o.k === 'pit';
    for (const o of things) if (flat(o) || o.k === 'roof') thing(o, gy);
    cx.fillStyle = 'rgba(0,0,0,.2)'; cx.beginPath(); cx.ellipse(PX, gy + 2, Math.max(8, 17 - y * 0.06) * zoom, 4, 0, 0, 7); cx.fill();
    for (const o of things) if (!flat(o) && o.k !== 'roof') { if (o.fly) { cx.save(); cx.translate(o.x + o.w / 2, gy - o.up - o.h / 2); cx.rotate(o.fly * 9); cx.translate(-o.x - o.w / 2, -gy + o.up + o.h / 2); thing(o, gy); cx.restore(); } else thing(o, gy); }
    drawPuffs(); runner(gy);
    // 길바닥: 지각 시계와 피버 막대, 조작 자리
    const ry = gy + 78, bw = W - 84, q = left / FULL, hurry = left < 8;
    cx.fillStyle = 'rgba(12,20,44,.55)'; rr(58, ry, bw, 20, 10); cx.fill();
    if (q > 0.03) { cx.fillStyle = hurry ? (Math.floor(t * 6) % 2 ? '#ff6b5e' : '#d9363e') : '#ffd23e'; rr(61, ry + 3, Math.max(14, (bw - 6) * q), 14, 7); cx.fill(); }
    item('clock', 34, ry + 10, hurry ? 1 + Math.sin(t * 20) * 0.08 : 1);
    cx.fillStyle = 'rgba(12,20,44,.55)'; rr(58, ry + 26, bw, 9, 4.5); cx.fill(); const jq = fever ? fever / 7 : juice / 100;
    if (jq > 0.02) { cx.fillStyle = '#ff7eb0'; rr(58, ry + 26, Math.max(9, bw * jq), 9, 4.5); cx.fill(); }
    cx.textAlign = 'center'; cx.font = "23px 'Do Hyeon',sans-serif"; const ky = Math.min(H - 26, gy + 56 + (H - gy - 56) * 0.78);
    cx.fillStyle = slide ? '#ffd23e' : 'rgba(255,255,255,.72)'; cx.fillText('슬라이드', W * 0.2, ky); cx.fillStyle = held ? '#ffd23e' : 'rgba(255,255,255,.72)'; cx.fillText('점프', W * 0.7, ky);
    cx.fillStyle = 'rgba(255,255,255,.25)'; cx.fillRect(W * 0.4 - 1, ky - 24, 2, 34);
    if (note) { cx.fillStyle = '#fff'; cx.font = "34px 'Do Hyeon',sans-serif"; cx.globalAlpha = Math.min(1, note.t * 3); outline(note.s, W / 2, H * 0.27, '#14264f'); cx.globalAlpha = 1; }
  }
  return { update, draw, down(x) { if (x < W * 0.4) slide = true; else jump(); }, up() { held = slide = false; }, move() {},
    key(k, on) { if (k === ' ' || k === 'ArrowUp') on ? jump() : held = false; else if (k === 'ArrowDown') slide = on; },
    score: total, unit: '점', best: 'run2',
    test: { things: () => things, st: () => ({ y, vy, on, speed, left, hits, coins, pts, streak, fever, buff, m: meters(), slide, jumps }), slide: v => { slide = v; }, chunks: CHUNKS, SIZE, solo: (k, v) => { solo = k; speed = v; dist = 0; }, set: m => { dist = m * 23; mark = Math.floor(m / 250); taught = m > 250; }, power: k => { buff[k] = POWER[k][1]; }, fever: () => { juice = 99; } } };
};
