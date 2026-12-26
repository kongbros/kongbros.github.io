// 숙제 격추: 종이 위 종이비행기. 밀어서 이동, 발사는 자동.
// 교시(스테이지)마다 새 적이 나온다. 첫 교시엔 드문드문, 다음 교시부터 흔하게. 체력과 방어력은 교시마다 오른다.
Games.fly = function (mode) {
  // 맛: v 총알 속도, hp 적 체력, gap 적 간격, cd 공격 간격, pt 점수 배율
  const M = { mild: { v: 0.78, hp: 0.8, gap: 1.3, cd: 1.35, pt: 1 }, normal: { v: 1.1, hp: 1.05, gap: 0.88, cd: 0.82, pt: 1.5 }, hot: { v: 1.42, hp: 1.35, gap: 0.6, cd: 0.5, pt: 2.5 } }[mode] || {};
  const INK = '#2b3a67', RED = '#d9363e', HI = '#ffe94a';
  const FIELD = Math.min(W, 520), X0 = (W - FIELD) / 2, X1 = X0 + FIELD;

  // from 첫 등장 교시, wt 나오는 비율, ar 방어력(한 발 피해에서 빠지는 값), atk 공격하는 적, name 첫 등장 때 알림
  const TYPES = {
    sheet:   { hp: 2, w: 34, h: 42, pt: 10, from: 1, wt: 10, vy: 105 },
    clock:   { hp: 3, w: 38, h: 38, pt: 20, from: 1, wt: 6, vy: 90 },
    book:    { hp: 11, w: 52, h: 58, pt: 50, from: 1, wt: 4, vy: 50, big: 1 },
    sharp:   { hp: 5, w: 20, h: 60, pt: 40, from: 1, wt: 5, atk: 1, name: '샤프', vy: 58, cd: 1.7 },
    pen:     { hp: 4, w: 14, h: 64, pt: 30, from: 2, wt: 4, name: '빨간펜' },
    compass: { hp: 10, w: 44, h: 52, pt: 60, from: 2, wt: 4, atk: 1, name: '컴퍼스', big: 1, stay: 8, cd: 1.5 },
    flask:   { hp: 9, w: 40, h: 50, pt: 60, from: 3, wt: 4, atk: 1, name: '플라스크', big: 1, vy: 48, cd: 2.1 },
    tin:     { hp: 13, w: 72, h: 34, pt: 80, from: 3, wt: 3, ar: 0.4, name: '철필통', big: 1, vy: 52 },
    card:    { hp: 5, w: 46, h: 34, pt: 30, from: 4, wt: 5, name: '단어장', vy: 95 },
    speaker: { hp: 13, w: 46, h: 58, pt: 80, from: 4, wt: 4, atk: 1, name: '듣기평가', big: 1, stay: 8, cd: 2 },
    paint:   { hp: 11, w: 54, h: 30, pt: 80, from: 5, wt: 3, atk: 1, name: '물감', big: 1, cd: 0.95 },
    dict:    { hp: 22, w: 62, h: 66, pt: 120, from: 5, wt: 3, ar: 0.5, name: '국어사전', big: 1, vy: 38 },
    ball:    { hp: 12, w: 44, h: 44, pt: 80, from: 6, wt: 5, ar: 0.2, name: '피구공', big: 1 },
    globe:   { hp: 20, w: 52, h: 62, pt: 140, from: 7, wt: 3, ar: 0.3, atk: 1, name: '지구본', big: 1, stay: 10, cd: 1.6 },
    locker:  { hp: 32, w: 60, h: 84, pt: 180, from: 7, wt: 2, ar: 0.65, name: '사물함', big: 1, vy: 34 },
    calc:    { hp: 22, w: 48, h: 62, pt: 160, from: 8, wt: 4, ar: 0.4, atk: 1, name: '계산기', big: 1, stay: 12, cd: 1.4 },
    mini:    { hp: 2, w: 26, h: 20, pt: 10, from: 99 },
    crumb:   { hp: 2, w: 22, h: 22, pt: 5, from: 99, vy: 120 },
    boss:    { hp: 100, w: 130, h: 150, pt: 500, from: 99, big: 1 },
  };
  // 교시 이름, 단원평가의 공격 순서. 분필은 어느 교시든 던진다
  const STAGES = [
    ['국어', ['fan', 'chalk']], ['수학', ['fan', 'ring', 'chalk']], ['과학', ['drops', 'fan', 'chalk']], ['영어', ['wave', 'chalk', 'fan']],
    ['미술', ['paint', 'ring', 'chalk']], ['체육', ['rain', 'chalk', 'fan']], ['사회', ['spiral', 'chalk', 'fan']], ['시험', ['rain', 'chalk', 'ring', 'spiral', 'chalk', 'drops']],
  ];
  const bossName = () => stage % 8 === 0 ? '기말고사' : '단원평가';
  // 시간제 강화: 지속 초. 서로 겹쳐 쓸 수 있고, 또 먹으면 시간이 늘어난다.
  const BUFFS = { rapid: ['연사', 9], homing: ['유도', 10], ruler: ['관통', 10], wing: ['짝꿍', 14], legend: ['전설', 9] };
  const CURSES = { gum: ['느림', 6], sleep: ['졸음', 6] };
  const NAMES = { rapid: '스테이플러 연사!', homing: '종이학 유도탄!', ruler: '30cm 자 관통!', wing: '짝꿍 비행기!', legend: '전설의 황금 연필!!' };
  const ENDS = ['숙제가 이겼다', '비행기가 구겨졌다', '빨간펜은 강했다', '종이는 아직 많다'];
  const MAXLV = 6;

  let px = W / 2, py = H * 0.74, lives = 3, safe = 1, level = 1, cool = 0, score = 0, t = 0, scroll = 0;
  let foes = [], shots = [], bad = [], items = [], texts = [], next = 1.6, boss = null, wipe = 0, last = null;
  let buff = {}, shield = false, dry = 0, coolBird = 0, coolRuler = 0;
  let curse = {}, stars = [], starN = 0, spin = 0, squads = [];
  let stage = 1, st = 0, intro = [], banner = 2.4;

  const info = () => STAGES[(stage - 1) % 8];
  const title = () => stage <= 8 ? stage + '교시 ' + info()[0] : '보충 ' + (stage - 8) + ' ' + info()[0];
  const waveTime = () => 40;
  const bulletSpeed = () => Math.min(290, 165 + stage * 14) * M.v;
  const armor = k => Math.min(0.8, (TYPES[k].ar || 0) + (TYPES[k].big ? 0.05 : 0.02) * (stage - 1));
  const shotPower = () => level >= 6 ? 2 : level >= 5 ? 1.5 : 1;
  const hurtBy = (f, d) => Math.max(0.25, d - f.ar) * (f.k === 'boss' && f.t > 18 ? 1 + (f.t - 18) / 9 : 1);   // 보스는 오래 끌수록 지친다

  function add(k, x, y, o) {
    const T = TYPES[k], f = Object.assign({ k, x, y, w: T.w, h: T.h, hp: Math.max(1, Math.round(T.hp * (1 + 0.24 * (stage - 1)) * M.hp)), ar: armor(k), t: 0, hit: 0, tink: 0, seed: Math.random() * 99, vy: (T.vy || 0) * (1 + 0.05 * (stage - 1)), cd: (T.cd || 0) * rnd(0.6, 1) * M.cd, n: 0 }, o);
    f.max = f.hp; foes.push(f); return f;
  }
  const say = (s, x, y, c) => texts.push({ s, x, y, t: 0.9, c: c || INK });
  const fire = (x, y, a, v, o) => { if (bad.length < 90) bad.push(Object.assign({ k: 'x', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 9, t: 0 }, o)); };
  const aim = f => Math.atan2(py - f.y, px - f.x);
  const fan = (f, n, gap, a, v, o) => { for (let i = 0; i < n; i++) fire(f.x, f.y + f.h * 0.3, a + (i - (n - 1) / 2) * gap, v, o); };
  const ring = (x, y, n, a, v, o) => { for (let i = 0; i < n; i++) fire(x, y, a + i / n * 6.283, v, o); };

  function begin(n) {
    stage = n; st = 0; banner = 2.4; next = 2; squads = [9, 20, 31];
    intro = Object.keys(TYPES).filter(k => TYPES[k].from === n && TYPES[k].name).map((k, i) => ({ k, at: 4 + i * 8 }));
  }
  begin(1);

  // 편대: 줄지어 들어온다. 하나도 놓치지 않고 다 잡으면 아이템
  function squad() {
    const k = stage >= 5 && Math.random() < 0.5 ? 'card' : stage >= 3 && Math.random() < 0.5 ? 'clock' : 'sheet', n = 5 + Math.min(3, Math.floor(stage / 2)), sq = { n, got: 0 };
    if (Math.random() < 0.6) { const cxx = rnd(X0 + 100, X1 - 100), amp = rnd(50, 80), d = Math.random() < 0.5 ? -1 : 1; for (let i = 0; i < n; i++) add(k, cxx, -30 - i * 46, { path: 'snake', cx: cxx, amp: amp * d, sq, vy: 125 }); }
    else { const c = rnd(X0 + 130, X1 - 130); for (let i = 0; i < n; i++) { const j = i - (n - 1) / 2; add(k, clamp(c + j * 42, X0 + 20, X1 - 20), -30 - Math.abs(j) * 40, { path: 'vee', sq, vy: 115 }); } }
  }
  function put(k) {
    const x = X0 + rnd(34, FIELD - 34), T = TYPES[k];
    if (k === 'sheet') {
      const n = 1 + Math.floor(Math.random() * Math.min(4.9, 2 + stage * 0.6)), sx = X0 + rnd(30, Math.max(31, FIELD - 30 - (n - 1) * 50));
      for (let i = 0; i < n; i++) add('sheet', sx + i * 50, -30 - Math.abs(i - (n - 1) / 2) * 26);
    } else if (k === 'clock') add(k, x, -30, { cx: clamp(x, X0 + 80, X1 - 80) });
    else if (k === 'pen') add(k, clamp(px, X0 + 20, X1 - 20), -50, { wait: 0.75 });
    else if (k === 'paint') { const d = Math.random() < 0.5 ? -1 : 1; add(k, d > 0 ? X0 - 30 : X1 + 30, rnd(100, H * 0.27), { vx: d * 72 }); }
    else if (k === 'ball') add(k, x, -30, { vx: (Math.random() < 0.5 ? -1 : 1) * rnd(120, 190), vy: rnd(120, 160) });
    else if (T.stay) add(k, x, -45, { cx: clamp(x, X0 + 75, X1 - 75), ty: rnd(115, H * 0.36) });
    else add(k, clamp(x, X0 + T.w / 2 + 6, X1 - T.w / 2 - 6), -45);
  }
  function spawn() {
    next = Math.max(0.36, 0.98 - stage * 0.055) * (st < 8 ? 1.2 : st > 30 ? 0.68 : 1) * rnd(0.75, 1.2) * M.gap;
    const guns = foes.filter(f => TYPES[f.k].atk).length, bigs = foes.filter(f => TYPES[f.k].big && f.k !== 'boss').length;
    if (foes.length > 11 + stage) return;
    const pool = [];
    for (const k in TYPES) {
      const T = TYPES[k];
      if (T.from > stage || (T.atk && guns >= Math.min(5, 1 + Math.ceil(stage / 2))) || (T.big && bigs >= Math.min(7, 2 + stage))) continue;
      let w = T.wt;
      if (T.name && T.from === stage) w *= 0.35;                       // 첫 교시엔 중간중간
      else if (!T.name) w *= Math.max(0.25, 1 - 0.12 * (stage - 1));   // 순한 적은 점점 줄어든다
      pool.push([k, w]);
    }
    let r = Math.random() * pool.reduce((a, p) => a + p[1], 0);
    for (const [k, w] of pool) if ((r -= w) <= 0) return put(k);
  }

  function kill(f) {
    if (f.dead) return;
    const pt = Math.round(TYPES[f.k].pt * (f.k === 'boss' ? stage : 1) * M.pt); f.dead = true; score += pt; if (TYPES[f.k].big) say('+' + pt, f.x, f.y);
    for (let i = 0, n = Math.min(12, Math.ceil(TYPES[f.k].pt / 30)); i < n; i++) stars.push({ x: f.x + rnd(-f.w, f.w) / 2, y: f.y + rnd(-10, 10), vy: rnd(-150, -40) });
    if (f.sq && ++f.sq.got === f.sq.n) { score += Math.round(100 * M.pt); say('편대 전멸!', f.x, f.y - 20, RED); drop(f.x, f.y, pick()); dry = 0; }
    beep(f.k === 'boss' ? 160 : 260, 0.14, 'square', 0.05, 0.5);
    for (let i = 0; i < (f.k === 'boss' ? 40 : 9); i++) puff(f.x + rnd(-f.w, f.w) / 3, f.y + rnd(-f.h, f.h) / 3, rnd(-170, 170), rnd(-190, 90), i % 3 ? '#ffffff' : HI, 0.6, 7, INK);
    if (f.k === 'card') for (const d of [-1, 1]) add('mini', f.x + d * 12, f.y, { vx: d * 70, vy: 130 });
    if (f.k === 'boss') {
      boss = null; bad = []; shake(12); curse = {}; say(stage === 8 ? '방학이다!!' : stage + '교시 끝!', W / 2, H * 0.42, RED);
      for (const o of foes) if (!o.dead) { o.dead = true; score += TYPES[o.k].pt; for (let i = 0; i < 5; i++) puff(o.x, o.y, rnd(-120, 120), rnd(-140, 60), '#ffffff', 0.5, 7, INK); }
      drop(f.x - 34, f.y, lives < 3 ? 'heart' : 'shield'); drop(f.x + 34, f.y, level < MAXLV ? 'marker' : 'homing'); begin(stage + 1);
    } else if (f.k !== 'mini' && f.k !== 'crumb' && (++dry >= 9 || (dry >= 4 && Math.random() < (TYPES[f.k].big ? 0.4 : 0.14)))) { dry = 0; const r = Math.random(); drop(f.x, f.y, r < 0.012 ? 'legend' : r < 0.2 ? ['gum', 'sleep', 'minus'][Math.floor(Math.random() * 3)] : r < 0.42 ? 'random' : pick()); }
  }
  // 지금 쓸모 있는 것만 뽑는다
  function pick() {
    const pool = ['rapid', 'homing', 'ruler', 'wing', 'eraser'];
    if (level < MAXLV) pool.push('marker', 'marker');
    if (!shield) pool.push('shield');
    if (lives < 3) pool.push('heart');
    return pool[Math.floor(Math.random() * pool.length)];
  }
  const lose = n => { level = Math.max(1, level - n); };
  // 뽑기: 좋은 것 절반, 나쁜 것 절반. 전설은 그냥 줍기보다 여기서 훨씬 잘 나온다
  function gamble() {
    const T = [[10, 'legend'], [10, 'all'], [10, 'up'], [10, 'heart'], [10, 'shield'], [12, 'life'], [14, 'down'], [8, 'gone'], [8, 'gum'], [8, 'sleep']];
    let r = Math.random() * 100, k = 'up'; for (const [w, n] of T) if ((r -= w) <= 0) { k = n; break; }
    if (k === 'life' && lives < 2) k = 'down';
    if (k === 'gone' && !Object.keys(buff).length) k = 'down';
    if (k === 'heart' && lives > 2) k = 'all';
    if (k === 'all') { for (const b of ['rapid', 'homing', 'ruler', 'wing']) buff[b] = Math.min(20, (buff[b] || 0) + 8); say('대박! 전부 켜짐', W / 2, py - 60, RED); }
    else if (k === 'up') { level = Math.min(MAXLV, level + 2); say('대박! 형광펜 둘', W / 2, py - 60, RED); }
    else if (k === 'life') { lives--; shake(6); say('꽝! 목숨 -1', W / 2, py - 60); }
    else if (k === 'down') { lose(2); say('꽝! 총알 두 단계 감소', W / 2, py - 60); }
    else if (k === 'gone') { buff = {}; say('꽝! 강화가 날아갔다', W / 2, py - 60); }
    else return take(k);
    beep('allup'.includes(k) ? 800 : 150, 0.3, 'triangle', 0.08, 'allup'.includes(k) ? 2 : 0.5);
  }
  function take(k) {
    const pts = n => { score += n; say('+' + n, px, py - 40); };
    beep(CURSES[k] || k === 'minus' ? 170 : 700, 0.18, 'triangle', 0.08, CURSES[k] || k === 'minus' ? 0.5 : 1.8);
    if (k === 'marker') { if (level < MAXLV) { level++; say(level >= 5 ? '형광펜! 더 세졌다' : '형광펜!', px, py - 40); } else pts(100); }
    else if (k === 'heart') { if (lives < 3) { lives++; say('목숨 +1', px, py - 40, RED); } else pts(100); }
    else if (BUFFS[k]) { buff[k] = Math.min(20, (buff[k] || 0) + BUFFS[k][1]); say(NAMES[k], W / 2, py - 60, k === 'legend' ? RED : INK); }
    else if (CURSES[k]) { curse[k] = CURSES[k][1]; say(k === 'gum' ? '껌 밟았다... 느려짐' : '졸려... 총알이 느려짐', W / 2, py - 60); }
    else if (k === 'minus') { if (level > 1) { lose(1); say('벌점! 총알 한 단계 감소', W / 2, py - 60); } else { score = Math.max(0, score - 100); say('벌점! -100', px, py - 40); } }
    else if (k === 'shield') { shield = true; say('비눗방울 방패!', px, py - 40); }
    else if (k === 'random') { spin = 0.9; }
    else { wipe = 1; bad = []; say('싹 지웠다!', W / 2, H * 0.45); for (const f of [...foes]) if (!f.dead && f.y > -20) { if (f.k === 'boss') { f.hp -= 25 + f.max * 0.08; if (f.hp <= 0) kill(f); } else kill(f); } }
  }
  const drop = (x, y, k) => items.push({ x: clamp(x, X0 + 24, X1 - 24), y, k });

  function hurt() {
    if (safe || over()) return;
    if (shield) { shield = false; safe = 1.2; shake(5); say('비눗방울이 막았다!', px, py - 44); beep(240, 0.2, 'square', 0.06, 0.6); return; }
    lives--; safe = 1.8; level = Math.max(1, level - 1); shake(10); beep(150, 0.3, 'sawtooth', 0.08, 0.4);
    for (let i = 0; i < 12; i++) puff(px, py, rnd(-150, 150), rnd(-150, 150), '#ffffff', 0.6, 7, INK);
    if (lives <= 0) end(title() + ', ' + ENDS[Math.floor(Math.random() * ENDS.length)]);
  }

  function shoot(dt) {
    cool -= dt;
    if (cool <= 0) {
      cool = (buff.rapid ? 0.07 : 0.13) * (curse.sleep ? 2.2 : 1); const d = shotPower();
      const s = (dx, vx) => shots.push({ x: px + dx, y: py - 24, vx: vx || 0, d });
      if (level === 1) s(0); else { s(-7); s(7); }
      if (level >= 3) { s(-12, -110); s(12, 110); }
      if (level >= 4) s(0);
      if (buff.wing) { s(-38); s(38); }
    }
    for (const b of [buff, curse]) for (const k in b) if ((b[k] -= dt) <= 0) { delete b[k]; if (k === 'legend') safe = 1; }
    if (buff.legend) {
      safe = Math.max(safe, 0.1); bad = bad.filter(b => Math.abs(b.x - px) > 36 || b.y > py);
      for (const f of [...foes]) if (!f.dead && f.y > -20 && f.y < py && Math.abs(f.x - px) < f.w / 2 + 30) { f.hp -= 60 * dt; f.hit = 0.05; if (f.hp <= 0) kill(f); }
    }
    if (buff.homing && (coolBird -= dt) <= 0) { coolBird = 0.32; const d = Math.random() < 0.5 ? -1 : 1; shots.push({ k: 'bird', x: px + d * 16, y: py, vx: d * 160, vy: -260, d: 1 + shotPower() }); }
    if (buff.ruler && (coolRuler -= dt) <= 0) { coolRuler = 0.34; shots.push({ k: 'ruler', x: px, y: py - 34, vx: 0, d: 1.5 + shotPower(), seen: [] }); }
    for (const s of shots) {
      if (s.k === 'bird') {
        let to = null, near = 1e9;
        for (const f of foes) { const d = Math.hypot(f.x - s.x, f.y - s.y); if (!f.dead && f.y > 0 && d < near) { near = d; to = f; } }
        const a = to ? Math.atan2(to.y - s.y, to.x - s.x) : -Math.PI / 2, q = Math.min(1, dt * 9);
        s.vx += (Math.cos(a) * 460 - s.vx) * q; s.vy += (Math.sin(a) * 460 - s.vy) * q; s.y += s.vy * dt;
      } else s.y -= 620 * dt;
      s.x += s.vx * dt;
    }
  }

  // 적마다 다른 공격
  function attack(f, dt) {
    if (f.y < 20 || f.y > py - 70) return;
    const v = bulletSpeed();
    if (f.k === 'calc') {                       // 조준선을 그은 뒤 광선
      f.cd -= dt;
      if (f.cd <= 0) { f.beam = (f.beam || 0) + dt; if (f.beam > 1.35) { f.beam = 0; f.cd = 1.7; } else if (f.beam > 0.85) { if (!f.rang) { f.rang = 1; beep(90, 0.4, 'sawtooth', 0.06, 1.2); } if (Math.abs(px - f.x) < 20) hurt(); } }
      else { f.rang = 0; f.x += clamp(px - f.x, -95 * dt, 95 * dt); }
      return;
    }
    if (f.k === 'globe' && f.n > 0) { if ((f.gap -= dt) <= 0) { f.gap = 0.13; f.n--; f.a += 0.55; fire(f.x, f.y, f.a, v * 0.8); fire(f.x, f.y, f.a + Math.PI, v * 0.8); } return; }
    if ((f.cd -= dt) > 0) return;
    f.cd = TYPES[f.k].cd * Math.max(0.65, 1 - 0.04 * (stage - TYPES[f.k].from)) * rnd(0.9, 1.15) * M.cd;
    if (f.k === 'sharp') fan(f, stage >= 5 ? 3 : 1, 0.2, aim(f), v * 1.15, { k: 'lead', r: 7 });
    else if (f.k === 'compass') { f.a = (f.a || 0) + 0.4; ring(f.x, f.y, stage >= 5 ? 6 : 4, f.a, v * 0.8); }
    else if (f.k === 'flask') fire(f.x, f.y + 20, Math.PI / 2, 150, { k: 'drop', r: 11, fuse: rnd(0.8, 1.4) });
    else if (f.k === 'speaker') fan(f, stage >= 6 ? 7 : 5, 0.26, aim(f), v * 0.72, { k: 'wave', r: 9 });
    else if (f.k === 'paint') fire(f.x, f.y + 14, Math.PI / 2, 150, { k: 'paint', r: 16, c: ['#ff9eb8', '#ffb35c', '#c79bff'][Math.floor(Math.random() * 3)] });
    else if (f.k === 'globe') { f.n = 12; f.gap = 0; f.a = rnd(0, 6); f.cd = 1.9; }
  }
  function bossAttack(f, dt) {
    const v = bulletSpeed(), wild = f.hp < f.max * 0.35;
    if ((f.call -= dt) <= 0) {                  // 지우개 가루 졸개를 부른다. 교시가 오를수록 많이
      f.call = Math.max(3.2, 5.5 - stage * 0.3) * M.cd;
      const n = Math.min(6, 1 + Math.ceil(stage / 2), 9 - foes.filter(o => o.k === 'crumb').length);
      for (let i = 0; i < n; i++) add('crumb', clamp(f.x + (i - (n - 1) / 2) * 34, X0 + 14, X1 - 14), f.y + 40, { pop: rnd(0.3, 0.7) });
    }
    if (f.n > 0 && (f.gap -= dt) <= 0) { f.gap = 0.1; f.n--; f.a += 0.42; for (let i = 0; i < 3; i++) fire(f.x, f.y, f.a + i * 2.094, v * 0.75); }
    if ((f.cd -= dt) > 0) return;
    f.cd = Math.max(0.95, 1.55 - stage * 0.07) * (wild ? 0.72 : 1) * M.cd;
    const list = info()[1], p = list[f.turn++ % list.length];
    if (p === 'fan') fan(f, 3 + Math.min(4, Math.floor(stage / 2)), 0.27, aim(f), v);
    else if (p === 'chalk') { for (let i = 0; i < 1 + Math.floor(stage / 3); i++) fire(f.x + (i % 2 ? 50 : -50), f.y + 20, aim(f) + (i - 0.5) * 0.12 * i, v * (1.35 - i * 0.12), { k: 'chalk', r: 12, c: ['#fff', '#ffe08a', '#ffb3d1'][i % 3] }); beep(500, 0.12, 'square', 0.04, 0.5); }
    else if (p === 'ring') ring(f.x, f.y, 11 + Math.min(7, stage), rnd(0, 1), v * 0.8);
    else if (p === 'wave') fan(f, 7, 0.27, aim(f), v * 0.75, { k: 'wave' });
    else if (p === 'drops') for (const d of [-1, 0, 1]) fire(f.x + d * 40, f.y + 50, Math.PI / 2 - d * 0.35, 165, { k: 'drop', r: 11, fuse: 0.9 + Math.abs(d) * 0.35 });
    else if (p === 'paint') for (const d of [-1, 0, 1]) fire(f.x + d * 30, f.y + 50, Math.PI / 2 - d * 0.55, 165, { k: 'paint', r: 16, c: ['#ff9eb8', '#ffb35c', '#c79bff'][d + 1] });
    else if (p === 'rain') { const hole = rnd(X0 + 60, X1 - 60); for (let x = X0 + 16; x < X1; x += 38) if (Math.abs(x - hole) > 62) fire(x, 60, Math.PI / 2, v * 0.72); f.cd += 0.5; }
    else if (p === 'spiral') { f.n = 16; f.gap = 0; f.a = rnd(0, 6); f.cd += 1.3; }
  }

  function move(f, dt) {
    const T = TYPES[f.k];
    if (f.k === 'boss') { f.y = Math.min(Math.max(172, H * 0.24), f.y + 90 * dt); f.x = W / 2 + Math.sin(f.t * (0.75 + stage * 0.04)) * (FIELD / 2 - 75); }
    else if (f.path === 'snake') { f.y += f.vy * dt; f.x = clamp(f.cx + Math.sin(f.y * 0.017) * f.amp, X0 + 16, X1 - 16); }
    else if (f.path) f.y += f.vy * dt;
    else if (f.k === 'crumb') { if (f.t < f.pop) f.y -= 60 * dt; else { f.y += f.vy * dt; f.x += clamp(px - f.x, -70 * dt, 70 * dt); } }
    else if (f.k === 'pen') { if ((f.wait -= dt) > 0) f.y = 6; else f.y += (500 + stage * 18) * dt; }
    else if (f.k === 'paint') { f.x += f.vx * dt; if ((f.vx > 0 && f.x > X1 + 40) || (f.vx < 0 && f.x < X0 - 40)) f.dead = true; }
    else if (f.k === 'ball') {
      f.x += f.vx * dt; f.y += f.vy * dt;
      if ((f.x < X0 + 22 && f.vx < 0) || (f.x > X1 - 22 && f.vx > 0)) f.vx *= -1;
      if (f.y > H * 0.62 && f.vy > 0 && f.n < 2) { f.vy *= -1; f.n++; } if (f.y < 90 && f.vy < 0) f.vy *= -1;
    } else if (T.stay) {
      if (f.t > T.stay && !f.beam) f.y += 150 * dt; else f.y += clamp(f.ty - f.y, -70 * dt, 70 * dt);
      if (f.k !== 'calc') f.x = f.cx + Math.sin(f.t * 0.9) * 48;
    } else { f.y += f.vy * dt; if (f.vx) f.x = clamp(f.x + f.vx * dt, X0 + 14, X1 - 14); if (f.k === 'clock') f.x = f.cx + Math.sin(f.t * 2.4) * 58; }
  }

  function update(dt) {
    t += dt; st += dt; scroll += dt * 70; safe = Math.max(0, safe - dt); wipe = Math.max(0, wipe - dt * 2); banner = Math.max(0, banner - dt);
    shoot(dt);
    if (!boss && st >= waveTime()) {
      boss = add('boss', W / 2, -90, { hp: Math.round((190 + 48 * (stage - 1) + 3 * (stage - 1) ** 2) * (0.35 + 0.17 * level) * M.hp), ar: Math.min(0.45, 0.05 * (stage - 1)), cd: 2, call: 3.5, turn: 0 }); boss.max = boss.hp;
      say(info()[0] + ' ' + bossName() + ' 등장', W / 2, H * 0.42, RED); beep(120, 0.5, 'sawtooth', 0.07, 1.4);
    }
    if (intro.length && st >= intro[0].at) { const k = intro.shift().k; put(k); say('새 적: ' + TYPES[k].name, W / 2, H * 0.4, RED); }
    if (!boss && squads.length && st >= squads[0]) { squads.shift(); squad(); }
    if (spin && (spin -= dt) <= 0) { spin = 0; gamble(); }
    next -= dt * (boss ? 0.3 : 1); if (next <= 0) spawn();

    for (const f of [...foes]) {
      if (f.dead) continue;
      f.t += dt; f.hit = Math.max(0, f.hit - dt); f.tink = Math.max(0, f.tink - dt);
      move(f, dt);
      if (f.k === 'boss') bossAttack(f, dt); else if (TYPES[f.k].atk) attack(f, dt);
      if (over()) return;
      for (const s of shots) if (!s.dead && !f.dead && f.y > -20 && Math.abs(s.x - f.x) < f.w / 2 + (s.k === 'ruler' ? 24 : 4) && Math.abs(s.y - f.y) < f.h / 2 + 8) {
        if (s.seen) { if (s.seen.includes(f)) continue; s.seen.push(f); } else s.dead = true;
        f.hp -= hurtBy(f, s.d); f.hit = 0.05;
        if (f.ar >= 0.3 && !f.tink) { f.tink = 0.12; puff(s.x, f.y + f.h / 2, rnd(-90, 90), rnd(20, 90), '#9aa7bd', 0.25, 4); }
        if (f.hp <= 0) kill(f);
      }
      // 덩치 큰 적은 맞을수록 작아진다(맞는 범위도 같이)
      if (TYPES[f.k].big) { f.z = 0.6 + 0.4 * Math.max(0, f.hp / f.max); f.w = TYPES[f.k].w * f.z; f.h = TYPES[f.k].h * f.z; }
      if (!f.dead && Math.abs(px - f.x) < f.w / 2 + 6 && Math.abs(py - f.y) < f.h / 2 + 8 && !safe) { hurt(); if (f.k !== 'boss') f.dead = true; if (over()) return; }
    }
    for (const b of [...bad]) {
      b.t += dt; if (b.k === 'paint') { const q = Math.min(1, dt * 1.6); b.vx -= b.vx * q; b.vy += (34 - b.vy) * q; if (b.t > 6) b.dead = true; }
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.fuse && b.t > b.fuse) { b.dead = true; if (b.y < py - 50) ring(b.x, b.y, stage >= 6 ? 8 : 6, rnd(0, 1), bulletSpeed() * 0.75); }
      if (!b.dead && !safe && Math.hypot(b.x - px, b.y - py) < b.r + 2) { b.dead = true; hurt(); if (over()) return; }
    }
    for (const i of items) {
      i.y += 85 * dt;
      const grab = CURSES[i.k] || i.k === 'minus' ? 24 : 35;   // 나쁜 것은 스쳐도 봐준다
      if (Math.abs(i.x - px) < grab && Math.abs(i.y - py) < grab && !(i.k === 'random' && spin)) { i.dead = true; take(i.k); }
    }
    for (const o of stars) {
      const d = Math.hypot(px - o.x, py - o.y); o.vy = Math.min(130, o.vy + 420 * dt); o.y += o.vy * dt;
      if (d < 85) { o.x += (px - o.x) * Math.min(1, dt * 11); o.y += (py - o.y) * Math.min(1, dt * 11); }
      if (d < 24) { o.dead = true; score += Math.round(5 * M.pt); beep(1000, 0.04, 'sine', 0.03, 1.2); if (++starN % 50 === 0) { say('별 50개! 선물', W / 2, H * 0.45, RED); drop(W / 2, -20, pick()); } }
    }
    stars = stars.filter(o => !o.dead && o.y < H + 20);
    for (const x of texts) { x.t -= dt; x.y -= 34 * dt; }
    texts = texts.filter(x => x.t > 0); shots = shots.filter(s => !s.dead && s.y > -20 && s.y < H + 40 && s.x > -40 && s.x < W + 40);
    foes = foes.filter(f => !f.dead && f.y < H + 60); items = items.filter(i => !i.dead && i.y < H + 30);
    bad = bad.filter(b => !b.dead && b.y < H + 20 && b.y > -20 && b.x > -20 && b.x < W + 20);
    hud(score + '점', (stage <= 8 ? stage + '교시 ' : '보충' + (stage - 8) + ' ') + '♥'.repeat(lives) + '♡'.repeat(3 - lives) + '  별 ' + starN % 50 + '/50' + (Object.keys(buff).length + Object.keys(curse).length ? '\n' : '') + Object.keys(buff).map(k => BUFFS[k][0] + ' ' + Math.ceil(buff[k])).concat(Object.keys(curse).map(k => CURSES[k][0] + ' ' + Math.ceil(curse[k]))).join('  '));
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
  const circle = (r, n) => Array.from({ length: n || 12 }, (_, i) => [Math.cos(i / (n || 12) * 6.283) * r, Math.sin(i / (n || 12) * 6.283) * r]);
  const pen = (s, x, y, size, c) => { cx.font = `700 ${size}px Gaegu,sans-serif`; cx.textAlign = 'center'; cx.fillStyle = c || INK; cx.fillText(s, x, y); };

  function icon(k) {
    if (k === 'marker') sketch([[-6, -13], [6, -13], [6, 6], [3, 14], [-3, 14], [-6, 6]], 5, '#fff', INK);
    else if (k === 'eraser') { sketch(box(26, 15), 5, '#fff', INK); sketch([[-13, -7], [0, -7], [0, 7], [-13, 7]], 6, '#7fb2e5', INK); }
    else if (k === 'heart') pen('♥', 0, 10, 30, RED);
    else if (k === 'rapid') { sketch([[-13, -8], [12, -3], [13, 2], [-13, 0]], 5, RED, INK); sketch([[-13, 5], [14, 5], [14, 10], [-13, 10]], 6, '#fff', INK); }
    else if (k === 'homing') bird();
    else if (k === 'ruler') { cx.save(); cx.rotate(-0.6); rule(30); cx.restore(); }
    else if (k === 'wing') for (const d of [-7, 7]) sketch([[d, -11], [d + 7, 9], [d, 4], [d - 7, 9]], 5 + d, '#fff', INK, 2);
    else if (k === 'shield') bubble(13);
    else if (k === 'random') pen('?', 0, 11, 34, RED);
    else if (k === 'legend') { cx.save(); cx.rotate(0.6); sketch([[-6, -14], [6, -14], [6, 7], [0, 17], [-6, 7]], 5, '#ffb800', INK); sketch([[-6, -8], [6, -8]], 6, null, INK, 2, true); cx.restore(); }
    else if (k === 'gum') { sketch(circle(11, 9), 5, '#ff9eb8', INK); sketch([[8, 8], [13, 14]], 6, null, '#ff9eb8', 5, true); }
    else if (k === 'sleep') pen('zz', 0, 8, 26); else pen('-1', 0, 9, 27);
  }
  function bubble(q) { cx.beginPath(); cx.arc(0, 0, q, 0, 7); cx.fillStyle = 'rgba(140,205,240,.28)'; cx.fill(); cx.strokeStyle = '#5aa9d6'; cx.lineWidth = 2.4; cx.stroke(); cx.strokeStyle = '#fff'; cx.lineWidth = Math.max(2.5, q / 8); cx.beginPath(); cx.arc(0, 0, q * 0.72, 3.5, 4.5); cx.stroke(); }
  function bird() { sketch([[-3, 2], [-13, -8], [0, -4], [9, -12], [6, 0], [14, -2], [5, 8], [-6, 8]], 5, '#ffb3d1', INK, 2); }
  function rule(w) { sketch(box(w, 10), 5, '#ffcf6b', INK, 2); cx.strokeStyle = INK; cx.lineWidth = 1.4; cx.beginPath(); for (let x = -w / 2 + 6; x < w / 2 - 2; x += 6) { cx.moveTo(x, -5); cx.lineTo(x, 0); } cx.stroke(); }
  // 남은 체력 막대와 지금 총알로 몇 발 남았는지. 방어력이 높으면 방패가 붙는다
  function gauge(f) {
    const w = f.k === 'boss' ? 130 : 52, y = -f.h / 2 - 15, left = Math.max(0, f.hp / f.max);
    sketch([[-w / 2, y - 4], [w / 2, y - 4], [w / 2, y + 4], [-w / 2, y + 4]], f.seed, '#fff', INK, 1.8);
    cx.fillStyle = left > 0.5 ? '#3f9d6b' : left > 0.25 ? '#f08a24' : RED; cx.fillRect(-w / 2 + 2, y - 2, (w - 4) * left, 4);
    if (f.ar >= 0.3) { const x = -w / 2 - 11; sketch([[x - 7, y - 8], [x + 7, y - 8], [x + 7, y + 2], [x, y + 9], [x - 7, y + 2]], f.seed, '#b9c4d6', INK, 1.8); }
    cx.lineJoin = 'round'; cx.font = '700 19px Gaegu,sans-serif'; cx.textAlign = 'center'; cx.strokeStyle = '#fff'; cx.lineWidth = 5; const n = String(Math.max(0, Math.ceil(f.hp / hurtBy(f, shotPower()))));
    cx.strokeText(n, w / 2 + 15, y + 6); cx.fillStyle = INK; cx.fillText(n, w / 2 + 15, y + 6);
  }
  const lines = (s, y0, n, w, gap) => { for (let i = 0; i < n; i++) sketch([[-w, y0 + i * gap], [i === n - 1 ? w * 0.2 : w, y0 + i * gap]], s + i, null, '#8fa0c4', 1.8, true); };
  const dots = (pts, r, c) => { cx.fillStyle = c || INK; for (const p of pts) { cx.beginPath(); cx.arc(p[0], p[1], r, 0, 7); cx.fill(); } };

  function foe(f) {
    if (f.k === 'pen' && f.wait > 0) { cx.strokeStyle = 'rgba(217,54,62,.45)'; cx.lineWidth = 3; cx.setLineDash([10, 10]); cx.beginPath(); cx.moveTo(f.x, 0); cx.lineTo(f.x, H); cx.stroke(); cx.setLineDash([]); }
    if (f.beam) {
      const on = f.beam > 0.85; cx.lineCap = 'butt'; cx.strokeStyle = on ? RED : 'rgba(217,54,62,.45)'; cx.lineWidth = on ? 30 : 3; if (!on) cx.setLineDash([10, 10]);
      cx.beginPath(); cx.moveTo(f.x, f.y + 20); cx.lineTo(f.x, H + 20); cx.stroke(); cx.setLineDash([]);
      if (on) { cx.strokeStyle = '#ffd9d9'; cx.lineWidth = 12; cx.stroke(); } cx.lineCap = 'round';
    }
    cx.save(); cx.translate(f.x, f.y); const flash = f.hit > 0, col = c => flash ? (f.k === 'boss' ? '#fff8c9' : HI) : c, bg = col('#fff'), s = f.seed;
    if (f.z) { if (f.y > -10) gauge(f); cx.scale(f.z, f.z); }
    if (f.k === 'sheet') {
      cx.rotate(Math.sin(f.t * 3 + s) * 0.12); sketch(box(34, 42), s, bg, INK);
      for (let i = 0; i < 3; i++) sketch([[-11, -6 + i * 9], [i === 2 ? 3 : 11, -6 + i * 9]], s + i, null, '#8fa0c4', 1.8, true);
      sketch([[-11, -14], [-2, -14]], s + 9, null, RED, 2.4, true);
    } else if (f.k === 'clock') {
      cx.rotate(Math.sin(f.t * 22) * 0.07);
      sketch([[-15, -13], [-19, -20], [-10, -21]], s, HI, INK); sketch([[15, -13], [19, -20], [10, -21]], s + 4, HI, INK);
      sketch(circle(17), s, bg, INK); sketch([[0, -10], [0, 0], [7, 4]], s, null, RED, 2.4, true);
      sketch([[-10, 14], [-14, 21]], s, null, INK, 2.4, true); sketch([[10, 14], [14, 21]], s, null, INK, 2.4, true);
    } else if (f.k === 'book') {
      sketch(box(52, 58).map(p => [p[0] + 4, p[1] + 4]), s, '#dfe6ee', INK); sketch(box(52, 58), s, col('#a9d7c0'), INK); sketch([[-18, -29], [-18, 29]], s, null, INK, 2, true);
      pen('수학', 5, 0, 21); pen('익힘', 5, 18, 16);
    } else if (f.k === 'pen') {
      sketch([[-7, -32], [7, -32], [7, 20], [0, 32], [-7, 20]], s, col('#f3a2a2'), RED, 2.4); sketch([[-7, 20], [7, 20]], s, null, RED, 2, true); sketch([[-7, -22], [7, -22]], s, null, RED, 2, true);
    } else if (f.k === 'sharp') {
      cx.rotate(clamp((f.x - px) * 0.002, -0.4, 0.4));
      sketch([[-8, -22], [8, -22], [8, 14], [2, 24], [2, 31], [-2, 31], [-2, 24], [-8, 14]], s, col('#8fc7e8'), INK); sketch([[-4, -30], [4, -30], [4, -22], [-4, -22]], s + 3, '#fff', INK, 2); sketch([[-8, 6], [8, 6]], s, null, INK, 2, true); sketch([[8, -18], [12, -16], [12, -2]], s, null, INK, 2, true);
    } else if (f.k === 'compass') {
      cx.rotate(Math.sin(f.t * 2) * 0.25); sketch([[0, -18], [-17, 25]], s, null, INK, 5, true); sketch([[0, -18], [17, 25]], s + 2, null, col('#7f90ad'), 5, true);
      sketch([[-9, 6], [9, 6]], s, null, INK, 2, true); sketch(circle(9).map(p => [p[0], p[1] - 18]), s, bg, INK); dots([[-3, -19], [3, -19]], 1.6); sketch([[17, 25], [18, 31]], s, null, RED, 3, true);
    } else if (f.k === 'flask') {
      sketch([[-6, -25], [6, -25], [6, -8], [20, 20], [15, 25], [-15, 25], [-20, 20], [-6, -8]], s, bg, INK); const l = Math.sin(f.t * 4) * 2;
      sketch([[-12, 4 + l], [12, 4 - l], [18, 20], [14, 23], [-14, 23], [-18, 20]], s, '#8fd9a8', null); dots([[-6, 12], [6, 12]], 2.2); dots([[2, 0], [-3, -8]], 2.5, '#8fd9a8'); sketch([[-9, -26], [9, -26]], s, null, INK, 4, true);
    } else if (f.k === 'tin') {
      sketch(box(72, 34), s, col('#c3cbd9'), INK, 3.2); sketch([[-36, -5], [36, -5]], s, null, INK, 2, true); sketch(box(12, 8).map(p => [p[0], p[1] - 4]), s, HI, INK, 2); dots([[-30, 11], [30, 11], [-30, -12], [30, -12]], 2); sketch([[-20, 3], [-9, 6]], s, null, INK, 3, true); sketch([[20, 3], [9, 6]], s, null, INK, 3, true);
    } else if (f.k === 'card') { cx.rotate(Math.sin(f.t * 4) * 0.1); sketch(box(44, 32).map(p => [p[0] + 3, p[1] + 3]), s, '#ffd6e4', INK); sketch(box(44, 32), s, bg, INK); sketch(circle(4, 8).map(p => [p[0] - 15, p[1] - 9]), s, HI, INK, 1.8); pen('word', 3, 7, 18);
    } else if (f.k === 'crumb') { cx.rotate(Math.sin(f.t * 9 + s) * 0.3); sketch(circle(11, 7), s, col('#d9dde6'), INK); dots([[-4, -2], [4, -2]], 1.8); sketch([[-4, 5], [4, 5]], s, null, INK, 2, true);
    } else if (f.k === 'mini') { cx.rotate(f.t * 4); sketch(box(26, 20), s, col('#ffd6e4'), INK); pen('?', 0, 6, 17);
    } else if (f.k === 'speaker') {
      sketch(box(46, 58), s, col('#c9b6ea'), INK); sketch(circle(9).map(p => [p[0], p[1] - 15]), s, '#fff', INK); const q = 14 + Math.max(0, 0.3 - f.cd) * 12; sketch(circle(q).map(p => [p[0], p[1] + 10]), s, '#fff', INK); dots([[0, 10]], 5); dots([[-3, -16], [3, -16]], 1.8);
    } else if (f.k === 'paint') {
      cx.scale(f.vx > 0 ? 1 : -1, 1); sketch([[-26, -13], [14, -10], [14, 10], [-26, 13]], s, bg, INK); sketch([[-12, -12], [4, -11], [4, 11], [-12, 12]], s, '#ff9eb8', INK, 2); sketch([[14, -6], [22, -6], [22, 6], [14, 6]], s, HI, INK); dots([[8, -3], [8, 4]], 1.8);
    } else if (f.k === 'dict') {
      sketch(box(62, 66).map(p => [p[0] + 5, p[1] + 5]), s, '#e9e2cf', INK); sketch(box(62, 66), s, col('#b0524c'), INK, 3.2); sketch([[-20, -33], [-20, 33]], s, null, INK, 2.4, true); pen('국어', 6, -4, 23, '#fff'); pen('사전', 6, 19, 23, '#fff');
    } else if (f.k === 'ball') {
      cx.rotate(f.t * 5); sketch(circle(21, 16), s, col('#ffa94d'), INK, 2.6); sketch([[-21, 0], [21, 0]], s, null, INK, 2, true); sketch([[0, -21], [0, 21]], s, null, INK, 2, true); sketch([[-14, -15], [-7, 0], [-14, 15]], s, null, INK, 2, true); sketch([[14, -15], [7, 0], [14, 15]], s, null, INK, 2, true);
    } else if (f.k === 'globe') {
      sketch([[-14, 30], [14, 30]], s, null, INK, 5, true); sketch([[0, 18], [0, 30]], s, null, INK, 4, true); cx.beginPath(); cx.arc(0, -5, 27, -0.9, 2.2); cx.strokeStyle = INK; cx.lineWidth = 3; cx.stroke();
      sketch(circle(22, 16).map(p => [p[0], p[1] - 5]), s, col('#8cc9ec'), INK, 2.6); const m = Math.sin(f.t * 1.5) * 5; sketch([[-13 + m, -16], [-2 + m, -18], [2 + m, -7], [-6 + m, -1], [-13 + m, -6]], s, '#8fd9a8', INK, 1.8); sketch([[3 + m, 1], [11 + m, -2], [9 + m, 9], [4 + m, 9]], s, '#8fd9a8', INK, 1.8);
    } else if (f.k === 'locker') {
      sketch(box(60, 84), s, col('#9fb0c9'), INK, 3.6); sketch(box(48, 72), s + 3, null, INK, 2); lines(s, -26, 3, 14, 7); sketch(box(10, 14).map(p => [p[0] + 14, p[1] + 6]), s, HI, INK, 2); dots([[-14, 2], [-2, 2]], 2.6); sketch([[-14, 14], [-2, 14]], s, null, INK, 3, true);
    } else if (f.k === 'calc') {
      sketch(box(48, 62), s, col('#5b6b8c'), INK, 3); sketch(box(38, 15).map(p => [p[0], p[1] - 19]), s, '#cfe8c4', INK, 2); pen(f.beam ? '!!!' : '8282', 0, -13, 17); for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { cx.fillStyle = x === 2 ? '#ffa94d' : '#fff'; cx.fillRect(-18 + x * 13, -5 + y * 11, 9, 7); }
    } else {
      const c = ['#ffffff', '#ffffff', '#d9f2e0', '#e9defa', '#ffe3ec', '#ffe9cf', '#dcefff', '#ffd9d9'][(stage - 1) % 8];
      sketch(box(130, 150), s, col(c), INK, 3); pen(bossName(), 0, -46, 28);
      lines(s, 46, 2, 48, 14); const mad = f.hp < f.max * 0.35 ? 6 : 0;
      sketch([[-40, -22 - mad], [-14, -12 + mad / 2]], s, null, INK, 4, true); sketch([[40, -22 - mad], [14, -12 + mad / 2]], s + 2, null, INK, 4, true); dots([[-25, -4], [25, -4]], 5, mad ? RED : INK);
      // 교시마다 차림이 바뀐다
      const n = (stage - 1) % 8;
      if (n === 1 || n === 5) { sketch([[-66, -82], [66, -82], [66, -70], [-66, -70]], s, n === 1 ? RED : '#3f9d6b', INK, 2); sketch([[66, -80], [82, -88], [80, -66], [66, -72]], s, n === 1 ? RED : '#3f9d6b', INK, 2); }
      if (n === 2 || n === 6) { for (const e of [-25, 25]) sketch(circle(15).map(p => [p[0] + e, p[1] - 4]), s, null, n === 2 ? '#3f9d6b' : INK, 4); sketch([[-10, -4], [10, -4]], s, null, n === 2 ? '#3f9d6b' : INK, 4, true); }
      if (n === 3) { cx.beginPath(); cx.arc(0, -40, 72, 3.5, 5.92); cx.strokeStyle = INK; cx.lineWidth = 7; cx.stroke(); for (const e of [-68, 68]) sketch(box(18, 38).map(p => [p[0] + e, p[1] - 8]), s, '#c9b6ea', INK); }
      if (n === 4) { sketch(circle(34, 12).map(p => [p[0] * 1.3 - 14, p[1] * 0.42 - 82]), s, '#c94f5d', INK); sketch([[-14, -95], [-10, -104]], s, null, INK, 4, true); }
      if (n === 6) sketch([[-7, 38], [7, 38], [4, 46], [11, 68], [0, 76], [-11, 68], [-4, 46]], s, RED, INK, 2);
      if (n === 7) sketch([[-46, -76], [-52, -112], [-24, -92], [0, -118], [24, -92], [52, -112], [46, -76]], s, '#ffb800', INK, 3);
      for (let i = 0; i < Math.min(3, Math.floor(stage / 2)); i++) { cx.save(); cx.translate([-54, 52, -50][i], [62, -58, 14][i]); cx.rotate([0.7, 0.7, -0.6][i]); sketch(box(34, 11), s + i, '#b9c4d6', INK, 1.8); cx.restore(); }
      sketch(mad ? [[-16, 18], [16, 18], [12, 32], [-12, 32]] : [[-16, 25], [-6, 17], [6, 17], [16, 25]], s, mad ? '#fff' : null, RED, 3.5, !mad);
    }
    cx.restore();
  }

  function shotBad(b) {
    cx.save(); cx.translate(b.x, b.y);
    if (b.k === 'lead') { cx.rotate(Math.atan2(b.vy, b.vx)); cx.lineCap = 'round'; cx.strokeStyle = '#fff'; cx.lineWidth = 10; cx.beginPath(); cx.moveTo(-9, 0); cx.lineTo(6, 0); cx.stroke(); cx.strokeStyle = RED; cx.lineWidth = 5; cx.stroke(); }
    else if (b.k === 'wave') { cx.rotate(Math.atan2(b.vy, b.vx)); cx.lineCap = 'round'; for (const [c, w] of [['#fff', 9], [RED, 4]]) { cx.strokeStyle = c; cx.lineWidth = w; cx.beginPath(); cx.arc(-8, 0, 12, -0.9, 0.9); cx.stroke(); cx.beginPath(); cx.arc(-10, 0, 6, -0.9, 0.9); cx.stroke(); } }
    else if (b.k === 'chalk') { cx.rotate(b.t * 13); sketch(box(32, 11), 3, b.c, RED, 2.8); sketch([[-8, -5], [-8, 5]], 4, null, RED, 1.8, true); }
    else if (b.k === 'drop') sketch(circle(11 + Math.sin(b.t * 20) * 1.5, 10), 4, '#8fd9a8', RED, 2.6);
    else if (b.k === 'paint') { cx.globalAlpha = b.t > 5 ? 6 - b.t : 1; sketch(circle(17, 9), b.r, b.c, RED, 2.4); }
    else { cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(0, 0, 11, 0, 7); cx.fill(); sketch([[-7, -7], [7, 7]], 1, null, RED, 4, true); sketch([[7, -7], [-7, 7]], 2, null, RED, 4, true); }
    cx.restore();
  }

  // 교시마다 공책이 바뀐다: 원고지, 모눈, 점, 영어 4선, 스케치북, 체육관, 지도, 답안지
  function paper() {
    const n = (stage - 1) % 8;
    cx.fillStyle = ['#fbf6ee', '#f7f8f3', '#f2f8f3', '#f7f7fb', '#fbfaf5', '#fbf1df', '#f3f6ec', '#fdf3f1'][n]; cx.fillRect(-20, -20, W + 40, H + 40);
    const row = (g, c, skip, w) => { cx.strokeStyle = c; cx.lineWidth = w || 1; cx.beginPath(); for (let i = -1, o = scroll % (g * (skip || 1)); i * g < H + g * 5; i++) { const y = i * g + o - g; cx.moveTo(0, y); cx.lineTo(W, y); } cx.stroke(); };
    const col = (g, c) => { cx.strokeStyle = c; cx.lineWidth = 1; cx.beginPath(); for (let x = X0 % g; x < W; x += g) { cx.moveTo(x, 0); cx.lineTo(x, H); } cx.stroke(); };
    if (n === 0) { col(30, '#efcfc6'); row(40, '#efcfc6'); }
    else if (n === 1) { col(26, '#cfe0e8'); row(26, '#cfe0e8'); }
    else if (n === 2) { cx.fillStyle = '#b9d6c2'; for (let y = scroll % 26 - 26; y < H; y += 26) for (let x = X0 % 26; x < W; x += 26) cx.fillRect(x - 1, y - 1, 2.5, 2.5); }
    else if (n === 3) { for (let y = scroll % 80 - 80; y < H; y += 80) for (let i = 0; i < 4; i++) { cx.fillStyle = i === 2 ? '#f0b8bd' : '#cdd6ee'; cx.fillRect(0, y + i * 14, W, 1.2); } }
    else if (n === 4) { cx.globalAlpha = 0.35; for (let i = 0; i < 7; i++) { cx.fillStyle = ['#ffd3df', '#ffe7a8', '#cfe6ff'][i % 3]; cx.beginPath(); cx.ellipse(hash(i) * W, (hash(i + 9) * (H + 160) + scroll) % (H + 160) - 80, 46, 34, i, 0, 7); cx.fill(); } cx.globalAlpha = 1; }
    else if (n === 5) { col(65, '#f0dcb8'); cx.strokeStyle = '#eccb93'; cx.lineWidth = 4; const y = scroll % (H + 260) - 130; cx.beginPath(); cx.arc(W / 2, y, 90, 0, 7); cx.moveTo(0, y); cx.lineTo(W, y); cx.stroke(); }
    else if (n === 6) { row(70, '#d6dfc4'); cx.strokeStyle = '#d6dfc4'; for (let i = -3; i < 4; i++) { cx.beginPath(); cx.ellipse(W / 2, H / 2, Math.abs(i) * 80 + 1, H * 0.8, 0, 0, 7); cx.stroke(); } }
    else { cx.strokeStyle = '#f0c0ba'; cx.lineWidth = 1.2; for (let y = scroll % 44 - 44; y < H; y += 44) for (let x = X0 % 39 + 20; x < W; x += 39) { cx.beginPath(); cx.ellipse(x, y, 6, 11, 0, 0, 7); cx.stroke(); } }
  }

  function draw() {
    paper();
    if (X0 > 1) { cx.fillStyle = 'rgba(43,58,103,.12)'; cx.fillRect(0, 0, X0, H); cx.fillRect(X0 + FIELD, 0, X0, H); }
    for (const o of stars) { cx.fillStyle = '#ffb800'; cx.strokeStyle = INK; cx.lineWidth = 1.4; cx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * 0.628 - 1.57, q = i % 2 ? 3.6 : 8; cx.lineTo(o.x + Math.cos(a) * q, o.y + Math.sin(a) * q); } cx.closePath(); cx.fill(); cx.stroke(); }
    for (const i of items) {
      cx.save(); cx.translate(i.x, i.y); cx.rotate(Math.sin(t * 4) * 0.15);
      const evil = CURSES[i.k] || i.k === 'minus'; if (i.k === 'legend') { cx.globalAlpha = 0.5; sketch(circle(31 + Math.sin(t * 9) * 3, 9), 7, '#ffb800', null); cx.globalAlpha = 1; }
      sketch(evil ? circle(23, 6) : circle(23, 14), 3, evil ? '#aaa3b8' : i.k === 'random' ? '#fff' : HI, i.k === 'random' ? RED : INK, i.k === 'random' ? 3 : 2.2);
      icon(i.k);
      cx.restore();
    }
    cx.lineCap = 'round'; cx.lineJoin = 'round';
    cx.strokeStyle = HI; cx.lineWidth = level > 1 ? 8 : 6; cx.beginPath(); for (const s of shots) if (!s.k) { cx.moveTo(s.x, s.y); cx.lineTo(s.x - s.vx * 0.02, s.y + 12); } cx.stroke();
    cx.strokeStyle = INK; cx.lineWidth = level >= 5 ? 3.8 : 2.4; cx.stroke();
    for (const s of shots) if (s.k) { cx.save(); cx.translate(s.x, s.y); if (s.k === 'ruler') rule(48); else { cx.scale(0.8, 0.8); bird(); } cx.restore(); }
    foes.forEach(foe);
    bad.forEach(shotBad);
    drawPuffs();
    if (buff.legend) { const w = 60 + Math.sin(t * 30) * 5; ['#ff9eb8', '#ffb35c', '#ffe94a', '#8fd9a8', '#8cc9ec', '#c79bff'].forEach((c, i) => { cx.fillStyle = c; cx.globalAlpha = 0.8; cx.fillRect(px - w / 2 + i * w / 6, -20, w / 6 + 0.5, py); }); cx.globalAlpha = 1; }
    if (spin) { cx.save(); cx.translate(px, py - 64); sketch(circle(26, 14), 3, '#fff', RED, 3); icon(['legend', 'minus', 'heart', 'gum', 'rapid', 'sleep'][Math.floor(t * 14) % 6]); cx.restore(); }
    if (!(safe && !buff.legend && Math.floor(t * 12) % 2)) {
      cx.save(); cx.translate(px, py); sketch([[0, -28], [21, 20], [0, 9], [-21, 20]], 1, '#fff', INK, 2.6); sketch([[0, -28], [5, 16], [0, 9]], 2, '#d5deea', INK, 2);
      if (buff.wing) for (const d of [-38, 38]) sketch([[d, -8], [d + 10, 16], [d, 10], [d - 10, 16]], 9 + d, '#fff', INK, 2.2);
      if (curse.gum) sketch([[-16, 18], [-9, 27], [0, 20], [9, 28], [16, 18]], 8, '#ff9eb8', INK, 2);
      if (curse.sleep) pen('zz', 26, -18, 22);
      if (shield) bubble(38);
      cx.restore();
    }
    for (const x of texts) { cx.globalAlpha = Math.min(1, x.t * 3); pen(x.s, x.x, x.y, x.s.length > 4 ? 32 : 25, x.c); } cx.globalAlpha = 1;
    if (wipe) { cx.fillStyle = `rgba(255,255,255,${wipe * 0.8})`; cx.fillRect(-20, -20, W + 40, H + 40); }
    if (banner) { cx.globalAlpha = Math.min(1, banner * 2); pen(title(), W / 2, H * 0.3, 46); cx.globalAlpha = 1; }
    if (t < 4) pen('아무 데나 대고 밀어요', W / 2, Math.min(H - 40, H * 0.9), 25);
  }
  const go = (dx, dy) => { const slow = curse.gum ? 0.45 : 1; dx *= slow; dy *= slow; px = clamp(px + dx, X0 + 18, X0 + FIELD - 18); py = clamp(py + dy, 90, H - 40); };
  // 퍼즐 그림용 정지 장면: [적, x, y] 목록과 [아이템, x, y] 목록
  function still(n, x, y, fs, its) {
    stage = n; banner = 0; t = 9; safe = 0; px = x; py = y; shots = []; stars = []; foes = [];
    for (const [k, a, b] of fs) { const f = add(k, a, b); f.t = 1 + a / 90; f.wait = 0; f.vx = f.vx || 1; }
    items = (its || []).map(i => ({ k: i[0], x: i[1], y: i[2] })); return { draw };
  }
  return { update, draw, still, down(x, y) { last = [x, y]; }, up() { last = null; }, move(x, y) { if (last) { go((x - last[0]) * 1.35, (y - last[1]) * 1.35); last = [x, y]; } },
    keys(k, dt) { go(((k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0)) * 380 * dt, ((k.ArrowDown ? 1 : 0) - (k.ArrowUp ? 1 : 0)) * 380 * dt); }, key() {},
    score: () => score, unit: '점', best: 'fly-' + mode, test: { go, drop, take, gamble,  begin, state: () => ({ px, py, lives, level, t, st, stage, foes, bad, items, boss, H, buff, shield, curse, stars }), put, give: k => items.push({ x: px, y: py, k }), god: () => { lives = 3; safe = 0.5; }, set: (n, lv) => { level = lv; begin(n); }, jump: s => { st = s; }, waveTime } };
};
