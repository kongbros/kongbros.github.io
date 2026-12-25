// 숙제 격추: 모눈종이 위 종이비행기. 밀어서 이동, 발사는 자동.
Games.fly = function () {
  const INK = '#2b3a67', RED = '#d9363e', HI = '#ffe94a';
  const FIELD = Math.min(W, 520), X0 = (W - FIELD) / 2;
  const TYPES = {
    sheet: { hp: 2, w: 34, h: 42, pt: 10 }, clock: { hp: 3, w: 38, h: 38, pt: 20 },
    book: { hp: 9, w: 52, h: 58, pt: 50 }, pen: { hp: 3, w: 14, h: 64, pt: 30 }, boss: { hp: 90, w: 130, h: 150, pt: 500 },
  };
  // 시간제 강화: 지속 초. 서로 겹쳐 쓸 수 있고, 또 먹으면 시간이 늘어난다.
  const BUFFS = { rapid: ['연사', 9], homing: ['유도', 10], ruler: ['관통', 10], wing: ['짝꿍', 14] };
  const NAMES = { rapid: '스테이플러 연사!', homing: '종이학 유도탄!', ruler: '30cm 자 관통!', wing: '짝꿍 비행기!' };
  const ENDS = ['숙제가 이겼다', '비행기가 구겨졌다', '빨간펜은 강했다', '종이는 아직 많다'];
  let px = W / 2, py = H * 0.74, lives = 3, safe = 1, level = 1, cool = 0, score = 0, t = 0, scroll = 0;
  let foes = [], shots = [], shotsBad = [], items = [], texts = [], next = 0.8, bossAt = 40, bossN = 0, boss = null, kills = 0, wipe = 0, last = null;
  let buff = {}, shield = false, dry = 0, coolBird = 0, coolRuler = 0;

  const add = (k, x, y, o) => { const T = TYPES[k], f = Object.assign({ k, x, y, w: T.w, h: T.h, hp: T.hp, t: 0, hit: 0, seed: Math.random() * 99 }, o); f.max = f.hp; foes.push(f); return f; };
  const say = (s, x, y, c) => texts.push({ s, x, y, t: 0.8, c: c || INK });

  function spawn() {
    const r = Math.random(), x = X0 + rnd(34, FIELD - 34), v = 1 + Math.min(1, t / 150);
    if (r < 0.42) {
      const n = 1 + Math.floor(Math.random() * Math.min(4, 1.6 + t / 25)), gap = 50, sx = X0 + rnd(30, Math.max(31, FIELD - 30 - (n - 1) * gap));
      for (let i = 0; i < n; i++) add('sheet', sx + i * gap, -30 - Math.abs(i - (n - 1) / 2) * 26, { vy: 95 * v });
    } else if (r < 0.7) add('clock', x, -30, { vy: 80 * v, cx: clamp(x, X0 + 80, X0 + FIELD - 80) });
    else if (r < 0.86 && t > 12) add('book', clamp(x, X0 + 40, X0 + FIELD - 40), -40, { vy: 46 * v, hp: 9 + Math.floor(t / 30) * 2 });
    else if (t > 20) add('pen', clamp(px, X0 + 20, X0 + FIELD - 20), -50, { vy: 0, wait: 0.8 });
    else add('sheet', x, -30, { vy: 110 * v });
    next = Math.max(0.42, 1.15 - t / 160) * rnd(0.7, 1.2);
  }

  function kill(f) {
    f.dead = true; score += TYPES[f.k].pt; kills++;
    say('+' + TYPES[f.k].pt, f.x, f.y); beep(f.k === 'boss' ? 160 : 260, 0.14, 'square', 0.05, 0.5);
    for (let i = 0; i < (f.k === 'boss' ? 40 : 9); i++) puff(f.x + rnd(-f.w, f.w) / 3, f.y + rnd(-f.h, f.h) / 3, rnd(-170, 170), rnd(-190, 90), i % 3 ? '#ffffff' : HI, 0.6, 7, INK);
    if (f.k === 'boss') { boss = null; bossAt = t + 45; shotsBad = []; shake(12); say('방학!', W / 2, H * 0.4, RED); drop(f.x - 30, f.y, 'heart'); drop(f.x + 30, f.y, 'marker'); }
    else if (++dry >= 10 || (dry >= 4 && Math.random() < (f.k === 'book' ? 0.5 : 0.18))) { dry = 0; drop(f.x, f.y, pick()); }
  }
  // 지금 쓸모 있는 것만 뽑는다
  function pick() {
    const pool = ['rapid', 'homing', 'ruler', 'wing', 'eraser'];
    if (level < 4) pool.push('marker', 'marker');
    if (!shield) pool.push('shield');
    if (lives < 3) pool.push('heart');
    return pool[Math.floor(Math.random() * pool.length)];
  }
  const drop = (x, y, k) => items.push({ x: clamp(x, X0 + 24, X0 + FIELD - 24), y, k });

  function hurt() {
    if (safe) return;
    if (shield) { shield = false; safe = 1.2; shake(5); say('포스트잇이 막았다!', px, py - 44); beep(240, 0.2, 'square', 0.06, 0.6); return; }
    lives--; safe = 1.8; level = Math.max(1, level - 1); shake(10); beep(150, 0.3, 'sawtooth', 0.08, 0.4);
    for (let i = 0; i < 12; i++) puff(px, py, rnd(-150, 150), rnd(-150, 150), '#ffffff', 0.6, 7, INK);
    if (lives <= 0) end(ENDS[Math.floor(Math.random() * ENDS.length)]);
  }

  function update(dt) {
    t += dt; scroll += dt * 70; safe = Math.max(0, safe - dt); wipe = Math.max(0, wipe - dt * 2);
    cool -= dt;
    if (cool <= 0) {
      cool = buff.rapid ? 0.07 : 0.13;
      const s = (dx, vx) => shots.push({ x: px + dx, y: py - 24, vx: vx || 0 });
      if (level === 1) s(0); else { s(-7); s(7); }
      if (level >= 3) { s(-12, -110); s(12, 110); }
      if (level >= 4) s(0);
      if (buff.wing) { s(-38); s(38); }
    }
    for (const k in buff) if ((buff[k] -= dt) <= 0) delete buff[k];
    if (buff.homing && (coolBird -= dt) <= 0) { coolBird = 0.32; const d = Math.random() < 0.5 ? -1 : 1; shots.push({ k: 'bird', x: px + d * 16, y: py, vx: d * 160, vy: -260, d: 2 }); }
    if (buff.ruler && (coolRuler -= dt) <= 0) { coolRuler = 0.34; shots.push({ k: 'ruler', x: px, y: py - 34, vx: 0, d: 2, seen: [] }); }
    if (!boss && t >= bossAt) {
      bossN++; const hp = 60 + bossN * 60;
      boss = add('boss', W / 2, -90, { hp, vy: 60, shoot: 1.5 }); say('단원평가 등장', W / 2, H * 0.36, RED); beep(120, 0.5, 'sawtooth', 0.07, 1.4);
    }
    next -= dt * (boss ? 0.35 : 1); if (next <= 0) spawn();

    for (const s of shots) {
      if (s.k === 'bird') {
        let aim = null, near = 1e9;
        for (const f of foes) { const d = Math.hypot(f.x - s.x, f.y - s.y); if (!f.dead && f.y > 0 && d < near) { near = d; aim = f; } }
        const a = aim ? Math.atan2(aim.y - s.y, aim.x - s.x) : -Math.PI / 2, q = Math.min(1, dt * 9);
        s.vx += (Math.cos(a) * 460 - s.vx) * q; s.vy += (Math.sin(a) * 460 - s.vy) * q; s.y += s.vy * dt;
      } else s.y -= 620 * dt;
      s.x += s.vx * dt;
    }
    for (const f of foes) {
      f.t += dt; f.hit = Math.max(0, f.hit - dt);
      if (f.k === 'pen') { if ((f.wait -= dt) > 0) f.y = 6; else f.y += 520 * dt; }
      else if (f.k === 'boss') {
        f.y = Math.min(Math.max(172, H * 0.24), f.y + 60 * dt); f.x = W / 2 + Math.sin(f.t * 0.8) * (FIELD / 2 - 75);
        if ((f.shoot -= dt) <= 0) {
          f.shoot = Math.max(0.75, 1.5 - bossN * 0.15);
          const n = 2 + Math.min(4, bossN), a = Math.atan2(py - f.y, px - f.x);
          for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * 0.32; shotsBad.push({ x: f.x, y: f.y + 50, vx: Math.cos(b) * 175, vy: Math.sin(b) * 175 }); }
        }
      } else { f.y += f.vy * dt; if (f.k === 'clock') f.x = f.cx + Math.sin(f.t * 2.4) * 58; }
      for (const s of shots) if (!s.dead && !f.dead && Math.abs(s.x - f.x) < f.w / 2 + (s.k === 'ruler' ? 24 : 4) && Math.abs(s.y - f.y) < f.h / 2 + 8) {
        if (s.seen) { if (s.seen.includes(f)) continue; s.seen.push(f); } else s.dead = true;
        f.hp -= s.d || 1; f.hit = 0.05; if (f.hp <= 0) kill(f);
      }
      // 덩치 큰 적은 맞을수록 작아진다(맞는 범위도 같이)
      if (f.k === 'book' || f.k === 'boss') { f.z = 0.55 + 0.45 * Math.max(0, f.hp / f.max); f.w = TYPES[f.k].w * f.z; f.h = TYPES[f.k].h * f.z; }
      if (!f.dead && Math.abs(px - f.x) < f.w / 2 + 6 && Math.abs(py - f.y) < f.h / 2 + 8 && !safe) { hurt(); if (f.k !== 'boss') f.dead = true; if (over()) return; }
    }
    for (const b of shotsBad) { b.x += b.vx * dt; b.y += b.vy * dt; if (!b.dead && Math.hypot(b.x - px, b.y - py) < 13 && !safe) { b.dead = true; hurt(); if (over()) return; } }
    for (const i of items) {
      i.y += 85 * dt;
      if (Math.abs(i.x - px) < 34 && Math.abs(i.y - py) < 36) {
        i.dead = true; beep(700, 0.18, 'triangle', 0.08, 1.8);
        if (i.k === 'marker') { if (level < 4) { level++; say('형광펜!', px, py - 40); } else { score += 100; say('+100', px, py - 40); } }
        else if (i.k === 'heart') { if (lives < 3) { lives++; say('목숨 +1', px, py - 40, RED); } else { score += 100; say('+100', px, py - 40); } }
        else if (BUFFS[i.k]) { buff[i.k] = Math.min(20, (buff[i.k] || 0) + BUFFS[i.k][1]); say(NAMES[i.k], px, py - 40); }
        else if (i.k === 'shield') { shield = true; say('포스트잇 방패!', px, py - 40); }
        else { wipe = 1; shotsBad = []; say('싹 지웠다!', W / 2, H * 0.45); for (const f of foes) if (!f.dead && f.y > -20) { if (f.k === 'boss') { f.hp -= 25; if (f.hp <= 0) kill(f); } else kill(f); } }
      }
    }
    for (const x of texts) { x.t -= dt; x.y -= 34 * dt; }
    texts = texts.filter(x => x.t > 0); shots = shots.filter(s => !s.dead && s.y > -20 && s.y < H + 40 && s.x > -40 && s.x < W + 40);
    foes = foes.filter(f => !f.dead && f.y < H + 60); items = items.filter(i => !i.dead && i.y < H + 30);
    shotsBad = shotsBad.filter(b => !b.dead && b.y < H + 20 && b.y > -20 && b.x > -20 && b.x < W + 20);
    hud(score + '점', '♥'.repeat(lives) + '♡'.repeat(3 - lives) + Object.keys(buff).map(k => '  ' + BUFFS[k][0] + ' ' + Math.ceil(buff[k])).join(''));
  }

  // 손으로 그린 듯 조금씩 흔들리는 선
  function sketch(pts, seed, fill, stroke, w, open) {
    const q = Math.floor(t * 5) % 3; cx.beginPath();
    pts.forEach((p, i) => { const jx = (hash(seed + i * 7 + q * 3) - 0.5) * 2, jy = (hash(seed + i * 13 + q * 5) - 0.5) * 2; i ? cx.lineTo(p[0] + jx, p[1] + jy) : cx.moveTo(p[0] + jx, p[1] + jy); });
    if (!open) cx.closePath();
    if (fill) { cx.fillStyle = fill; cx.fill(); }
    if (stroke) { cx.strokeStyle = stroke; cx.lineWidth = w || 2.2; cx.stroke(); }
  }
  const box = (w, h) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  const ring = (r, n) => Array.from({ length: n || 12 }, (_, i) => [Math.cos(i / (n || 12) * 6.283) * r, Math.sin(i / (n || 12) * 6.283) * r]);
  const pen = (s, x, y, size, c) => { cx.font = `700 ${size}px Gaegu,sans-serif`; cx.textAlign = 'center'; cx.fillStyle = c || INK; cx.fillText(s, x, y); };

  function icon(k) {
    if (k === 'marker') sketch([[-6, -13], [6, -13], [6, 6], [3, 14], [-3, 14], [-6, 6]], 5, '#fff', INK);
    else if (k === 'eraser') { sketch(box(26, 15), 5, '#fff', INK); sketch([[-13, -7], [0, -7], [0, 7], [-13, 7]], 6, '#7fb2e5', INK); }
    else if (k === 'heart') pen('♥', 0, 10, 30, RED);
    else if (k === 'rapid') { sketch([[-13, -8], [12, -3], [13, 2], [-13, 0]], 5, RED, INK); sketch([[-13, 5], [14, 5], [14, 10], [-13, 10]], 6, '#fff', INK); }
    else if (k === 'homing') bird();
    else if (k === 'ruler') { cx.save(); cx.rotate(-0.6); rule(30); cx.restore(); }
    else if (k === 'wing') for (const d of [-7, 7]) sketch([[d, -11], [d + 7, 9], [d, 4], [d - 7, 9]], 5 + d, '#fff', INK, 2);
    else { sketch(box(22, 22), 5, '#ffb3d1', INK); sketch([[11, 3], [3, 11], [3, 3]], 6, '#fff', INK, 1.8); }
  }
  function bird() { sketch([[-3, 2], [-13, -8], [0, -4], [9, -12], [6, 0], [14, -2], [5, 8], [-6, 8]], 5, '#ffb3d1', INK, 2); }
  function rule(w) { sketch(box(w, 10), 5, '#ffcf6b', INK, 2); cx.strokeStyle = INK; cx.lineWidth = 1.4; cx.beginPath(); for (let x = -w / 2 + 6; x < w / 2 - 2; x += 6) { cx.moveTo(x, -5); cx.lineTo(x, 0); } cx.stroke(); }
  // 남은 체력 막대와 앞으로 맞혀야 할 수
  function gauge(f) {
    const w = f.k === 'boss' ? 130 : 52, y = -f.h / 2 - 15, left = Math.max(0, f.hp / f.max);
    sketch([[-w / 2, y - 4], [w / 2, y - 4], [w / 2, y + 4], [-w / 2, y + 4]], f.seed, '#fff', INK, 1.8);
    cx.fillStyle = left > 0.5 ? '#3f9d6b' : left > 0.25 ? '#f08a24' : RED; cx.fillRect(-w / 2 + 2, y - 2, (w - 4) * left, 4);
    cx.lineJoin = 'round'; cx.font = '700 19px Gaegu,sans-serif'; cx.textAlign = 'center'; cx.strokeStyle = '#fff'; cx.lineWidth = 5; const n = String(Math.max(0, Math.ceil(f.hp)));
    cx.strokeText(n, w / 2 + 14, y + 6); cx.fillStyle = INK; cx.fillText(n, w / 2 + 14, y + 6);
  }

  function foe(f) {
    if (f.k === 'pen' && f.wait > 0) { cx.strokeStyle = 'rgba(217,54,62,.45)'; cx.lineWidth = 3; cx.setLineDash([10, 10]); cx.beginPath(); cx.moveTo(f.x, 0); cx.lineTo(f.x, H); cx.stroke(); cx.setLineDash([]); }
    cx.save(); cx.translate(f.x, f.y); const bg = f.hit ? (f.k === 'boss' ? '#fff8c9' : HI) : '#fff', s = f.seed;
    if (f.z) { if (f.y > -10) gauge(f); cx.scale(f.z, f.z); }
    if (f.k === 'sheet') {
      cx.rotate(Math.sin(f.t * 3 + s) * 0.12); sketch(box(34, 42), s, bg, INK);
      for (let i = 0; i < 3; i++) sketch([[-11, -6 + i * 9], [i === 2 ? 3 : 11, -6 + i * 9]], s + i, null, '#8fa0c4', 1.8, true);
      sketch([[-11, -14], [-2, -14]], s + 9, null, RED, 2.4, true);
    } else if (f.k === 'clock') {
      cx.rotate(Math.sin(f.t * 22) * 0.07);
      sketch([[-15, -13], [-19, -20], [-10, -21]], s, HI, INK); sketch([[15, -13], [19, -20], [10, -21]], s + 4, HI, INK);
      sketch(ring(17), s, bg, INK); sketch([[0, -10], [0, 0], [7, 4]], s, null, RED, 2.4, true);
      sketch([[-10, 14], [-14, 21]], s, null, INK, 2.4, true); sketch([[10, 14], [14, 21]], s, null, INK, 2.4, true);
    } else if (f.k === 'book') {
      sketch(box(52, 58).map(p => [p[0] + 4, p[1] + 4]), s, '#dfe6ee', INK); sketch(box(52, 58), s, f.hit ? HI : '#a9d7c0', INK); sketch([[-18, -29], [-18, 29]], s, null, INK, 2, true);
      pen('수학', 5, 0, 21); pen('익힘', 5, 18, 16);
    } else if (f.k === 'pen') {
      sketch([[-7, -32], [7, -32], [7, 20], [0, 32], [-7, 20]], s, f.hit ? HI : '#f3a2a2', RED, 2.4); sketch([[-7, 20], [7, 20]], s, null, RED, 2, true); sketch([[-7, -22], [7, -22]], s, null, RED, 2, true);
    } else {
      sketch(box(130, 150), s, bg, INK, 3); pen('단원평가', 0, -48, 28);
      for (let i = 0; i < 2; i++) sketch([[-48, 46 + i * 14], [i ? 10 : 48, 46 + i * 14]], s + i, null, '#8fa0c4', 2, true);
      sketch([[-40, -22], [-14, -12]], s, null, INK, 4, true); sketch([[40, -22], [14, -12]], s + 2, null, INK, 4, true);
      cx.fillStyle = INK; for (const e of [-25, 25]) { cx.beginPath(); cx.arc(e, -4, 5, 0, 7); cx.fill(); }
      sketch([[-16, 25], [-6, 17], [6, 17], [16, 25]], s, null, RED, 3.5, true);
    }
    cx.restore();
  }

  function draw() {
    cx.fillStyle = '#f7f8f3'; cx.fillRect(-20, -20, W + 40, H + 40);
    cx.strokeStyle = '#cfe0e8'; cx.lineWidth = 1; cx.beginPath();
    for (let x = X0 % 26; x < W; x += 26) { cx.moveTo(x, 0); cx.lineTo(x, H); }
    for (let y = scroll % 26 - 26; y < H + 26; y += 26) { cx.moveTo(0, y); cx.lineTo(W, y); } cx.stroke();
    if (X0 > 1) { cx.fillStyle = 'rgba(43,58,103,.12)'; cx.fillRect(0, 0, X0, H); cx.fillRect(X0 + FIELD, 0, X0, H); }
    for (const i of items) {
      cx.save(); cx.translate(i.x, i.y); cx.rotate(Math.sin(t * 4) * 0.15);
      sketch(ring(23, 14), 3, HI, INK);
      icon(i.k);
      cx.restore();
    }
    cx.lineCap = 'round'; cx.lineJoin = 'round';
    cx.strokeStyle = HI; cx.lineWidth = level > 1 ? 8 : 6; cx.beginPath(); for (const s of shots) if (!s.k) { cx.moveTo(s.x, s.y); cx.lineTo(s.x - s.vx * 0.02, s.y + 12); } cx.stroke();
    cx.strokeStyle = INK; cx.lineWidth = 2.4; cx.stroke();
    for (const s of shots) if (s.k) { cx.save(); cx.translate(s.x, s.y); if (s.k === 'ruler') rule(48); else { cx.scale(0.8, 0.8); bird(); } cx.restore(); }
    foes.forEach(foe);
    for (const b of shotsBad) { cx.save(); cx.translate(b.x, b.y); cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(0, 0, 11, 0, 7); cx.fill(); sketch([[-7, -7], [7, 7]], 1, null, RED, 4, true); sketch([[7, -7], [-7, 7]], 2, null, RED, 4, true); cx.restore(); }
    drawPuffs();
    if (!(safe && Math.floor(t * 12) % 2)) {
      cx.save(); cx.translate(px, py); sketch([[0, -28], [21, 20], [0, 9], [-21, 20]], 1, '#fff', INK, 2.6); sketch([[0, -28], [5, 16], [0, 9]], 2, '#d5deea', INK, 2);
      if (buff.wing) for (const d of [-38, 38]) sketch([[d, -8], [d + 10, 16], [d, 10], [d - 10, 16]], 9 + d, '#fff', INK, 2.2);
      if (shield) { cx.globalAlpha = 0.55; sketch(box(58, 58).map(p => [p[0], p[1] - 3]), 4, '#ffb3d1', INK, 2.4); cx.globalAlpha = 1; }
      cx.restore();
    }
    for (const x of texts) { cx.globalAlpha = Math.min(1, x.t * 3); pen(x.s, x.x, x.y, x.s.length > 4 ? 32 : 25, x.c); } cx.globalAlpha = 1;
    if (wipe) { cx.fillStyle = `rgba(255,255,255,${wipe * 0.8})`; cx.fillRect(-20, -20, W + 40, H + 40); }
    if (t < 4) pen('아무 데나 대고 밀어요', W / 2, Math.min(H - 40, H * 0.9), 25);
  }
  const go = (dx, dy) => { px = clamp(px + dx, X0 + 18, X0 + FIELD - 18); py = clamp(py + dy, 90, H - 40); };
  return { update, draw, down(x, y) { last = [x, y]; }, up() { last = null; }, move(x, y) { if (last) { go((x - last[0]) * 1.35, (y - last[1]) * 1.35); last = [x, y]; } },
    keys(k, dt) { go(((k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0)) * 380 * dt, ((k.ArrowDown ? 1 : 0) - (k.ArrowUp ? 1 : 0)) * 380 * dt); }, key() {},
    score: () => score, unit: '점', test: { go, state: () => ({ px, py, lives, level, t, foes, shotsBad, items, boss, H, buff, shield, bossN }), give: k => items.push({ x: px, y: py, k }), drop, skip: s => { t = s; } } };
};
