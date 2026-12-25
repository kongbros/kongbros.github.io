// 지각이다!: 공룡 게임식 달리기. 톡=점프, 길게=높이, 공중에서 한 번 더.
Games.run = function () {
  const PX = 84, G = 2400;
  // 낮 → 노을 → 밤 → 새벽. [하늘 위, 하늘 아래, 먼 건물, 가까운 건물, 창문, 인도, 차도]
  const TIMES = [
    ['#7cc4de', '#e6f2df', '#a9ccd2', '#6f9aa8', '#d9ecec', '#c9c5b8', '#5c6480'],
    ['#ee7f58', '#fbd59b', '#d98d6c', '#8f5a63', '#ffd98a', '#c2a493', '#4b4664'],
    ['#151b3f', '#3f4079', '#2b2f60', '#20244c', '#ffdf7d', '#6b6d8c', '#282b49'],
    ['#5f73b3', '#f4c3bd', '#8f90bd', '#5b628f', '#ffeec2', '#a9a3b6', '#474c6e'],
  ].map(r => r.map(hex));
  const SIGNS = [['분식', '#e8552f'], ['문구', '#2f8f6b'], ['약국', '#2f6fd0'], ['빵집', '#c9822b'], ['만화방', '#8a4fbf'], ['꽃집', '#d64f86'], ['편의점', '#2a8c9e']];
  const PLACES = ['문구점 앞', '횡단보도 앞', '분식집 앞', '육교 아래', '학원 골목', '학원 정문', '3층 계단', '교실 뒷문'];
  const ENDS = ['선생님과 눈이 마주쳤다', '출석 부르는 소리가 들린다', '신발 끈이 풀렸다', '버스는 이미 떠났다', '숙제를 집에 두고 왔다', '아직 뛸 수 있다'];

  let y = 0, vy = 0, jumps = 0, held = false, dist = 0, speed = 235, t = 0;
  let things = [], nextGap = 520, boba = 0, shield = false, safe = 0, mark = 0, note = null, squash = 0;

  const lerpAll = () => {
    const p = dist / 23 / 500, i = Math.floor(p) % 4, f = Math.max(0, (p % 1 - 0.75) * 4);
    return TIMES[i].map((c, k) => mix(c, TIMES[(i + 1) % 4][k], f));
  };
  const ground = () => Math.round(H * 0.66);

  function spawn() {
    const m = dist / 23, r = Math.random(), x = W + 60;
    let o;
    if (r < 0.28) o = { k: 'cone', w: 24, h: 30 };
    else if (r < 0.46) o = { k: 'puddle', w: 74, h: 5 };
    else if (r < 0.62 && m > 80) o = { k: 'cones', w: 52, h: 30 };
    else if (r < 0.78 && m > 150) o = { k: 'board', w: 34, h: 50 };
    else if (r < 0.92 && m > 250) o = { k: 'bird', w: 28, h: 18, up: rnd(74, 100) };
    else o = { k: 'scooter', w: 62, h: 26 };
    o.x = x; o.up = o.up || 0; things.push(o);
    if (Math.random() < 0.6) {
      const n = 3, low = o.k === 'bird', step = Math.max(34, speed * 0.11);
      for (let i = 0; i < n; i++)
        things.push({ k: 'boba', w: 20, h: 26, x: x + o.w / 2 - 10 + (i - 1) * step, up: low ? 14 : o.h + 38 + (i === 1 ? 20 : 0) });
    }
    nextGap = o.w + speed * rnd(0.95, 1.7) + 40;
  }

  function jump() {
    held = true;
    if (jumps >= 2) return;
    vy = jumps ? 560 : 620; jumps++; squash = 0.12;
    beep(jumps === 1 ? 420 : 560, 0.09, 'square', 0.05, 1.5);
    if (y <= 0) for (let i = 0; i < 5; i++) puff(PX + rnd(-8, 8), ground(), rnd(-90, 10), rnd(-60, 0), '#ffffff', 0.35, 4);
  }

  function update(dt) {
    t += dt; safe = Math.max(0, safe - dt); squash = Math.max(0, squash - dt);
    speed = Math.min(470, 235 + dist / 23 * 0.16);
    const dx = speed * dt; dist += dx;
    vy -= (held && vy > 0 ? 1500 : G) * dt;
    y += vy * dt;
    if (y <= 0) { if (vy < -200) squash = 0.1; y = 0; vy = 0; jumps = 0; }
    nextGap -= dx; if (nextGap <= 0) spawn();

    for (const o of things) {
      o.x -= dx * (o.k === 'bird' ? 1.18 : 1);
      if (o.dead || o.x > PX + 13 || o.x + o.w < PX - 11) continue;
      if (o.k === 'boba') {
        if (y < o.up + o.h && y + 54 > o.up) {
          o.dead = true; boba++; beep(880, 0.08, 'sine', 0.07, 1.4);
          for (let i = 0; i < 6; i++) puff(o.x + 10, ground() - o.up - 12, rnd(-80, 80), rnd(-120, 20), '#ffd23e', 0.4, 4);
          if (boba >= 10 && !shield) { boba -= 10; shield = true; note = { s: '보호막!', t: 1.2 }; beep(660, 0.25, 'triangle', 0.08, 2); }
        }
      } else if (!safe) {
        const pad = 5;
        if (PX + 11 > o.x + pad && PX - 10 < o.x + o.w - pad && y < o.up + o.h - 4 && y + 50 > o.up + 2) {
          if (shield) { shield = false; safe = 1.1; o.dead = true; shake(6); beep(200, 0.2, 'square', 0.06, 0.6); }
          else { shake(10); beep(180, 0.4, 'sawtooth', 0.08, 0.3); return end(ENDS[Math.floor(Math.random() * ENDS.length)]); }
        }
      }
    }
    things = things.filter(o => !o.dead && o.x > -120);
    const m = Math.floor(dist / 23);
    if (Math.floor(m / 250) > mark) { mark = Math.floor(m / 250); note = { s: PLACES[(mark - 1) % PLACES.length], t: 1.8 }; beep(520, 0.2, 'triangle', 0.07, 1.5); }
    if (note && (note.t -= dt) <= 0) note = null;
    hud(m + 'm', shield ? '보호막 있음' : '버블티 ' + Math.min(boba, 10) + '/10');
  }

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
    const air = y > 0, a = t * speed * 0.052, sq = squash > 0 ? 0.92 : 1;
    cx.save(); cx.translate(PX, gy - y); cx.scale(1 / sq, sq);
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
    if (shield) { cx.strokeStyle = '#fff'; cx.lineWidth = 3; cx.globalAlpha = 0.8; cx.beginPath(); cx.ellipse(PX, gy - y - 30, 30, 39, 0, 0, 7); cx.stroke(); cx.globalAlpha = 1; }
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
    } else {
      const bob = Math.sin(t * 5 + x * 0.03) * 2, by = b - 26 + bob;
      cx.fillStyle = '#f3dcc0'; cx.beginPath(); cx.moveTo(x + 2, by + 5); cx.lineTo(x + 18, by + 5); cx.lineTo(x + 15, by + 26); cx.lineTo(x + 5, by + 26); cx.fill();
      cx.fillStyle = '#4a2b22'; for (const q of [[7, 23], [11, 23], [13, 20], [8.5, 19.5]]) { cx.beginPath(); cx.arc(x + q[0], by + q[1], 2, 0, 7); cx.fill(); }
      cx.fillStyle = '#d64f86'; cx.fillRect(x, by + 3, 20, 4); cx.fillRect(x + 10, by - 6, 3.5, 10);
    }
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

    for (const o of things) if (o.k === 'puddle') thing(o, gy);
    cx.fillStyle = 'rgba(0,0,0,.2)'; cx.beginPath(); cx.ellipse(PX, gy + 2, Math.max(8, 17 - y * 0.06), 4, 0, 0, 7); cx.fill();
    for (const o of things) if (o.k !== 'puddle') thing(o, gy);
    drawPuffs(); runner(gy);
    cx.textAlign = 'center'; cx.fillStyle = '#fff';
    if (note) { cx.font = "34px 'Do Hyeon',sans-serif"; cx.globalAlpha = Math.min(1, note.t * 3); outline(note.s, W / 2, H * 0.27, '#14264f'); cx.globalAlpha = 1; }
    if (dist < 900) { cx.font = "21px 'Do Hyeon',sans-serif"; cx.fillText('톡: 점프  /  길게: 높이 점프', W / 2, gy + 56 + (H - gy - 56) * 0.75); }
  }
  return { update, draw, down: jump, up() { held = false; }, move() {}, key(k, on) { if (k === ' ' || k === 'ArrowUp') on ? jump() : held = false; },
    score: () => Math.floor(dist / 23), unit: 'm', test: { things: () => things, y: () => y, speed: () => speed, jumps: () => jumps, set: m => { dist = m * 23; mark = Math.floor(m / 250); } } };
};
