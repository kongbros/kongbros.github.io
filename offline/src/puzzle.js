// 직소 퍼즐: 커팅매트 위의 종이 조각. 조각 맞추기(끌어다 놓기)와 빈칸 밀기 두 가지.
const PZ_SIZES = [[3, 4], [4, 5], [5, 6]], PZ_MODES = { jig: '조각 맞추기', slide: '빈칸 밀기' };
// 기본 그림은 게임 속 장면을 그 자리에서 그린다(그림 파일이 없다). [열쇠, 이름, 폭, 높이, 장면, 잘라 낼 위쪽]
const PZ_PICS = [
  ['test', '단원평가', 300, 400, () => Games.fly('normal').still(2, 150, 352, [['boss', 150, 165], ['sharp', 38, 150], ['book', 262, 120], ['clock', 48, 262], ['compass', 258, 235], ['sheet', 90, 322], ['pen', 280, 330], ['sheet', 212, 318], ['clock', 262, 36], ['crumb', 30, 60], ['crumb', 206, 268], ['crumb', 26, 365]])],
  ['final', '기말고사', 300, 400, () => Games.fly('normal').still(8, 150, 350, [['boss', 150, 190], ['calc', 44, 130], ['globe', 258, 140], ['dict', 46, 258], ['locker', 256, 262], ['card', 40, 40], ['speaker', 262, 45], ['card', 84, 345], ['ball', 222, 350], ['crumb', 26, 330], ['crumb', 280, 350]])],
  ['pals', '숙제 친구들', 390, 520, () => Games.fly('normal').still(5, -99, -99, ['sheet', 'clock', 'book', 'sharp', 'compass', 'flask', 'tin', 'card', 'speaker', 'paint', 'dict', 'ball', 'globe', 'locker', 'calc', 'crumb', 'book', 'clock', 'flask', 'mini'].map((k, i) => [k, 52 + i % 4 * 96, 54 + (i >> 2) * 103]))],
  ['gift', '아이템 상자', 300, 400, () => Games.fly('normal').still(1, 150, 214, [], ['marker', 'rapid', 'homing', 'ruler', 'wing', 'eraser', 'heart', 'shield', 'random', 'legend', 'gum', 'sleep', 'minus', 'heart', 'marker', 'homing', 'random', 'eraser'].map((k, i) => [k, i < 8 ? 42 + i % 4 * 72 : i < 10 ? [48, 252][i - 8] : 42 + (i - 10) % 4 * 72, i < 8 ? 42 + (i >> 2) * 70 : i < 10 ? 205 : 290 + ((i - 10) >> 2) * 70]))],
  ['way', '등굣길', 300, 800, () => Games.run(-1).still(180, 0, [['roof', 150, 88, 170], ['coin', 160, 100], ['coin', 192, 100], ['gem', 226, 104], ['cone', 168, 0], ['clock', 206, 6], ['scooter', 238, 0], ['bird', 120, 190], ['giant', 20, 150], ['magnet', 236, 210], ['coin', 112, 12], ['coin', 138, 12], ['twice', 66, 250]]), 194],
  ['night', '밤길 점프', 300, 800, () => Games.run(9).still(420, 74, [['pit', 130, 0, 80], ['coin', 124, 116], ['gem', 156, 136], ['coin', 196, 110], ['board', 240, 0], ['bird', 218, 196], ['magnet', 256, 126], ['dash', 24, 196], ['coin', 268, 70], ['clock', 130, 236], ['coin', 24, 30], ['coin', 50, 12]]), 194],
];
const pzCache = {};
function pzDraw(key) {
  if (pzCache[key]) return pzCache[key];
  const P = PZ_PICS.find(p => p[0] === key); if (!P) return null;
  const old = [W, H], hold = puffs, k = 600 / P[2], out = document.createElement('canvas'); out.width = 600; out.height = 800;
  W = P[2]; H = P[3]; puffs = []; cv.width = 600; cv.height = Math.round(P[3] * k); cx.setTransform(k, 0, 0, k, 0, 0);
  P[4]().draw(); out.getContext('2d').drawImage(cv, 0, -(P[5] || 0) * k); [W, H] = old; puffs = hold;
  return (pzCache[key] = out);
}

Games.puzzle = function (o) {
  const [C, R] = PZ_SIZES[o.size], N = C * R, jig = o.mode === 'jig', S = Math.floor(Math.min((W - 32) / C, (H - 92 - (jig ? 176 : 96)) / R));
  const BX = (W - S * C) / 2, BY = 92 + Math.max(0, H - 92 - S * R - (jig ? 176 : 96)) * (jig ? 0.4 : 0.3), TY = BY + S * R + 14, TS = Math.min(1, (Math.min(W, 440) - 30) / 4 / (S * 1.36), 134 / (S * 1.4)), PAD = S * 0.26, INK = '#14264f';
  const DENS = scale * Math.min(devicePixelRatio || 1, 2), src = o.img, zoom = Math.max(C / src.width, R / src.height), ox = (src.width * zoom - C) / 2, oy = (src.height * zoom - R) / 2;
  let t = 0, clock = 0, moves = 0, won = 0, peek = false, hold = null, queue = [], ready = false, shakeId = -1, shakeT = 0, pops = [], good = 0;
  const pieces = [], at = [];                         // at[자리] = 조각 번호, 밀기의 빈칸은 마지막 조각

  // 조각 모양: 이웃한 두 조각이 같은 혹을 나눠 가진다
  const knob = (a, b) => hash(a * 7 + b * 13 + N) > 0.5 ? 1 : -1;
  function outline2(g, i, s) {
    const c = i % C, r = Math.floor(i / C);
    const side = (ax, ay, bx, by, k) => {
      const dx = bx - ax, dy = by - ay, P = (u, v) => [ax + dx * u + dy * v * k, ay + dy * u - dx * v * k];
      if (k) { g.lineTo(...P(0.37, 0)); g.bezierCurveTo(...P(0.46, 0), ...P(0.32, 0.23), ...P(0.5, 0.23)); g.bezierCurveTo(...P(0.68, 0.23), ...P(0.54, 0), ...P(0.63, 0)); }
      g.lineTo(bx, by);
    };
    g.beginPath(); g.moveTo(0, 0);
    side(0, 0, s, 0, jig && r ? knob(i - C, i) : 0); side(s, 0, s, s, jig && c < C - 1 ? -knob(i, i + 1) : 0);
    side(s, s, 0, s, jig && r < R - 1 ? -knob(i, i + C) : 0); side(0, s, 0, 0, jig && c ? knob(i - 1, i) : 0); g.closePath();
  }
  function picture(g, x, y, w) { g.drawImage(src, ox / zoom, oy / zoom, C / zoom, R / zoom, x, y, w, w * R / C); }
  for (let i = 0; i < N; i++) {
    const m = document.createElement('canvas'), g = m.getContext('2d'); m.width = m.height = Math.ceil((S + PAD * 2) * DENS); g.scale(DENS, DENS); g.translate(PAD, PAD);
    outline2(g, i, S); g.save(); g.clip(); picture(g, -(i % C) * S, -Math.floor(i / C) * S, S * C); g.restore();
    g.lineJoin = 'round'; g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2; g.stroke(); g.strokeStyle = 'rgba(20,38,79,.55)'; g.lineWidth = 0.9; g.stroke();
    const [x, y] = [BX + i % C * S, BY + Math.floor(i / C) * S]; pieces.push({ i, m, x, y, z: 1, done: false }); at.push(i);
  }
  const home = p => [BX + p % C * S, BY + Math.floor(p / C) * S], where = i => at.indexOf(i);
  const near = (p, q) => Math.abs(p % C - q % C) + Math.abs(Math.floor(p / C) - Math.floor(q / C)) === 1;
  const say = (s, x, y) => pops.push({ s, x, y, t: 0.8 });

  function mix2() {
    ready = true; beep(300, 0.3, 'triangle', 0.06, 1.8);
    if (jig) { const a = pieces.map(p => p.i); for (let i = N - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } queue = a; return; }
    let e = N - 1, last = -1;
    for (let k = 0; k < N * 14 || e !== N - 1; k++) { const opt = [...Array(N).keys()].filter(q => near(q, e) && q !== last), q = opt[Math.floor(Math.random() * opt.length)]; at[e] = at[q]; at[q] = N - 1; last = e; e = q; }
    if (at.every((v, i) => v === i)) mix2(); else count();
  }
  const count = () => { good = jig ? pieces.filter(p => p.done).length : at.filter((v, i) => v === i && v !== N - 1).length; };
  function star(x, y, n) { for (let i = 0; i < n; i++) puff(x, y, rnd(-130, 130), rnd(-190, 10), ['#ffd23e', '#ffffff', '#ff9eb8'][i % 3], 0.55, 6); }
  function win() { won = 0.01; for (let i = 0; i < 40; i++) star(BX + rnd(0, S * C), BY + rnd(0, S * R * 0.6), 1); beep(520, 0.5, 'triangle', 0.1, 2); }
  const slots = () => queue.slice(0, 4);
  const spot = k => [W / 2 + (k - (Math.min(4, queue.length) - 1) / 2) * (S * 1.36 * TS) - S * TS / 2, TY + 76 - S * TS / 2];

  function down(x, y) {
    if (won || !ready) return;
    if (y < 82 && x > W / 2 - 20 && x < W / 2 + 60) { peek = true; return; }
    if (jig) {
      const k = slots().findIndex((i, k) => { const [a, b] = spot(k), q = S * TS; return x > a - q * 0.18 && x < a + q * 1.18 && y > b - q * 0.3 && y < b + q * 1.3; });
      if (k >= 0) { hold = { p: pieces[queue[k]], x, y }; beep(500, 0.05, 'sine', 0.05, 1.2); }
      return;
    }
    const c = Math.floor((x - BX) / S), r = Math.floor((y - BY) / S); if (c < 0 || r < 0 || c >= C || r >= R) return;
    // 빈칸과 같은 줄이면 사이의 조각을 한꺼번에 민다
    const e = where(N - 1), ec = e % C, er = Math.floor(e / C), q = r * C + c; if (q === e) return;
    if (c !== ec && r !== er) { shakeId = at[q]; shakeT = 0.25; return; }
    const d = c === ec ? Math.sign(r - er) * C : Math.sign(c - ec), moved = []; for (let p = e; p !== q; p += d) { at[p] = at[p + d]; moved.push(p); } at[q] = N - 1;
    moves++; const was = good; count(); beep(440, 0.07, 'sine', 0.07, 1.1);
    if (good > was) for (const p of moved) if (at[p] === p) star(home(p)[0] + S / 2, home(p)[1] + S / 2, 6);
    if (at.every((v, i) => v === i)) win();
  }
  function move(x, y) { if (hold) { hold.x = x; hold.y = y; } }
  function up() {
    peek = false; if (!hold) return;
    const p = hold.p, [hx, hy] = home(p.i), dx = p.x - hx, dy = p.y - hy; hold = null; if (p.z < 0.9 * TS + 0.05 && TS < 0.95 && p.y > TY - S * 0.4) return;
    if (Math.hypot(dx, dy) < S * 0.48) { moves++; p.done = true; queue.splice(queue.indexOf(p.i), 1); count(); star(hx + S / 2, hy + S / 2, 10); beep(700, 0.12, 'triangle', 0.09, 1.5); if (good === N) win(); else if (good === Math.floor(N / 2)) say('절반 왔다!', W / 2, BY + S * R / 2); }
    else if (p.y < TY - S * 0.5) { moves++; shakeId = p.i; shakeT = 0.3; beep(200, 0.12, 'square', 0.04, 0.7); }
  }
  const span = s => (s >= 60 ? Math.floor(s / 60) + '분 ' : '') + Math.floor(s % 60) + '초';
  const score = () => won ? Math.max(10, N * 500 - Math.floor(clock) * 10 - moves * 20) : 0;

  function update(dt) {
    t += dt; if (!ready && t > 1.1) mix2(); if (ready && !won) clock += dt; shakeT = Math.max(0, shakeT - dt);
    const q = Math.min(1, dt * 16);
    for (const p of pieces) {
      let x, y, z = 1;
      if (hold && hold.p === p) { x = hold.x - S / 2; y = hold.y - S * 0.95; z = 1.04; }        // 손가락에 가리지 않게 위로 띄운다
      else if (jig && ready && !p.done) { const k = queue.indexOf(p.i); z = TS; [x, y] = k < 4 ? spot(k) : [W + 40, TY + 76 - S * TS / 2]; }
      else [x, y] = home(jig ? p.i : where(p.i));
      const w = hold && hold.p === p ? Math.min(1, dt * 30) : q; p.x += (x - p.x) * w; p.y += (y - p.y) * w; p.z += (z - p.z) * w;
    }
    for (const s of pops) { s.t -= dt; s.y -= 30 * dt; } pops = pops.filter(s => s.t > 0);
    hud(span(clock), jig ? '맞춘 조각 ' + good + '/' + N : '움직임 ' + moves + '번');
    if (won && (won += dt) > 1.5) end(o.title + ' 완성!', { note: PZ_MODES[o.mode] + ' ' + N + '조각, ' + span(clock) + ', ' + moves + '번 움직임' });
  }

  function piece(p, lift) {
    const s = S + PAD * 2, sx = shakeId === p.i && shakeT ? Math.sin(shakeT * 60) * 4 : 0;
    if (lift) { cx.fillStyle = 'rgba(8,40,34,.28)'; cx.save(); cx.translate(p.x + 5, p.y + (lift > 1 ? 14 : 4)); cx.scale(p.z, p.z); outline2(cx, p.i, S); cx.fill(); cx.restore(); }
    cx.drawImage(p.m, p.x - PAD * p.z + sx, p.y - PAD * p.z, s * p.z, s * p.z);
  }
  function draw() {
    // 커팅매트
    cx.fillStyle = '#1f7a6b'; cx.fillRect(-20, -20, W + 40, H + 40); cx.lineWidth = 1; cx.strokeStyle = 'rgba(255,255,255,.13)'; cx.beginPath();
    for (let x = W / 2 % 20; x < W; x += 20) { cx.moveTo(x, 0); cx.lineTo(x, H); } for (let y = 10; y < H; y += 20) { cx.moveTo(0, y); cx.lineTo(W, y); } cx.stroke();
    cx.strokeStyle = 'rgba(255,255,255,.26)'; cx.beginPath(); for (let x = W / 2 % 100; x < W; x += 100) { cx.moveTo(x, 0); cx.lineTo(x, H); } for (let y = 10; y < H; y += 100) { cx.moveTo(0, y); cx.lineTo(W, y); } cx.stroke();
    const bw = S * C, bh = S * R;
    cx.fillStyle = '#fff6dc'; rr(BX - 7, BY - 7, bw + 14, bh + 14, 8); cx.fill(); cx.strokeStyle = INK; cx.lineWidth = 2; cx.stroke();
    cx.fillStyle = '#efe2ba'; cx.fillRect(BX, BY, bw, bh);
    if (jig) { cx.globalAlpha = 0.2; picture(cx, BX, BY, bw); cx.globalAlpha = 1; cx.strokeStyle = 'rgba(20,38,79,.16)'; cx.lineWidth = 1; cx.beginPath(); for (let i = 1; i < C; i++) { cx.moveTo(BX + i * S, BY); cx.lineTo(BX + i * S, BY + bh); } for (let i = 1; i < R; i++) { cx.moveTo(BX, BY + i * S); cx.lineTo(BX + bw, BY + i * S); } cx.stroke(); }
    // 다 맞추면 이음매가 사라진 그림 한 장
    if (won > 0.35) picture(cx, BX, BY, bw);
    else if (jig) { for (const p of pieces) if (p.done || !ready) piece(p, 0); }
    else for (const p of pieces) if (p.i !== N - 1 || !ready || won) { piece(p, 0); if (ready && !won) { cx.fillStyle = at[p.i] === p.i ? '#ffd23e' : 'rgba(255,255,255,.88)'; cx.strokeStyle = INK; cx.lineWidth = 1.2; cx.beginPath(); cx.arc(p.x + S - 12, p.y + 12, 9, 0, 7); cx.fill(); cx.stroke(); cx.fillStyle = INK; cx.font = "13px 'Do Hyeon',sans-serif"; cx.textAlign = 'center'; cx.fillText(p.i + 1, p.x + S - 12, p.y + 16.5); } }
    if (won > 0.35) { const g = (won - 0.35) / 0.7 * (bw + bh); cx.save(); cx.beginPath(); cx.rect(BX, BY, bw, bh); cx.clip(); cx.strokeStyle = 'rgba(255,255,255,.5)'; cx.lineWidth = 34; cx.beginPath(); cx.moveTo(BX + g, BY - 10); cx.lineTo(BX + g - bh, BY + bh + 10); cx.stroke(); cx.restore(); }
    if (jig && ready && !won) {
      cx.fillStyle = 'rgba(8,48,41,.45)'; rr(10, TY, W - 20, 152, 16); cx.fill();
      for (const p of pieces) if (!p.done && !(hold && hold.p === p) && p.x < W + 20) piece(p, 1);
      if (moves < 4 && !hold) { cx.fillStyle = '#fff'; cx.font = "19px 'Do Hyeon',sans-serif"; cx.textAlign = 'center'; cx.fillText(moves < 2 ? '끌어서 제자리에 놓기' : '맨 위 그림을 누르면 크게 보여요', W / 2, TY + 146); }
      if (hold) piece(hold.p, 2);
    }
    if (!jig && moves < 8 && ready && !won) { cx.fillStyle = '#fff'; cx.font = "19px 'Do Hyeon',sans-serif"; cx.textAlign = 'center'; cx.fillText(moves < 3 ? '빈칸 옆 조각을 톡! 줄째로도 밀려요' : '맨 위 그림을 누르면 크게 보여요', W / 2, TY + 30); }
    // 본보기: 누르고 있으면 크게
    const tw = 44, th = tw * R / C; cx.fillStyle = '#fff'; cx.fillRect(W / 2 - 1, 11, tw + 6, th + 6); picture(cx, W / 2 + 2, 14, tw); cx.strokeStyle = INK; cx.lineWidth = 1.5; cx.strokeRect(W / 2 - 1, 11, tw + 6, th + 6);
    if (peek) { picture(cx, BX, BY, bw); cx.strokeStyle = '#ffd23e'; cx.lineWidth = 5; cx.strokeRect(BX, BY, bw, bh); }
    drawPuffs();
    cx.textAlign = 'center'; cx.fillStyle = '#fff'; for (const s of pops) { cx.globalAlpha = Math.min(1, s.t * 3); cx.font = "34px 'Do Hyeon',sans-serif"; outline(s.s, s.x, s.y, INK); } cx.globalAlpha = 1;
  }
  return { update, draw, down, move, up, key() {}, score, unit: '점', best: 'pz-' + o.key + '-' + o.mode + '-' + N,
    test: { at, pieces, spot, home, near, S, N, C, R, BX, BY, state: () => ({ ready, won, queue, good, moves, hold: !!hold, peek }) } };
};

// ── 사진첩
let pzPick = null;
const pzSize = () => { const v = record('pz-size'); return save.get('pz-size') !== null && PZ_SIZES[v] ? v : 0; }, pzMode = () => PZ_MODES[save.get('pz-mode')] ? save.get('pz-mode') : 'jig';
const pzPhotos = () => { try { const a = JSON.parse(save.get('photos')); return Array.isArray(a) ? a.filter(p => p && /^data:image\/jpeg;base64,/.test(p.d) && /^[a-z0-9]+$/.test(p.k)).slice(0, 5) : []; } catch (e) { return []; } };
async function album() {
  guard(); state = 'menu'; cancelAnimationFrame(raf); cv.hidden = $('hud').hidden = $('panel').hidden = $('menu').hidden = $('map').hidden = true; $('album').hidden = false;
  document.querySelectorAll('[data-pzmode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pzmode === pzMode()));
  document.querySelectorAll('[data-pzsize]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.pzsize === pzSize()));
  const [C, R] = PZ_SIZES[pzSize()], best = k => record('pz-' + k + '-' + pzMode() + '-' + C * R);
  const tile = (k, name, mine) => '<div class="pic"><button data-pic="' + k + '"><canvas width="225" height="300"></canvas><b>' + name + '</b>' + (best(k) ? '<em>완성 ' + best(k) + '점</em>' : '<em>아직</em>') + '</button>' + (mine ? '<button class="del" data-del="' + k + '" aria-label="이 사진 지우기">×</button>' : '') + '</div>';
  const mine = pzPhotos(); $('pics').innerHTML = mine.map((p, i) => tile(p.k, '내 사진 ' + (i + 1), true)).join('') + PZ_PICS.map(p => tile(p[0], p[1])).join('');
  $('addpic').hidden = mine.length >= 5;
  try { if (document.fonts) await Promise.all(["700 20px Gaegu", "20px 'Do Hyeon'"].map(f => document.fonts.load(f, '가'))); } catch (e) {}
  for (const b of $('pics').querySelectorAll('[data-pic]')) { const im = await pzImage(b.dataset.pic); if (state !== 'menu' || !b.isConnected) return; if (im) { const c = b.firstChild, g = c.getContext('2d'), z = Math.max(225 / im.width, 300 / im.height); g.drawImage(im, (225 - im.width * z) / 2, (300 - im.height * z) / 2, im.width * z, im.height * z); } }
}
async function pzImage(k) {
  if (pzCache[k]) return pzCache[k]; const p = pzPhotos().find(p => p.k === k); if (!p) return pzDraw(k);
  const im = new Image(); im.src = p.d; try { await im.decode(); } catch (e) { return null; } return (pzCache[k] = im);
}
$('pics').onclick = async e => {
  const del = e.target.closest('[data-del]');
  if (del) { if (!del.classList.contains('sure')) { del.classList.add('sure'); del.textContent = '지울까요?'; setTimeout(() => { if (del.isConnected) { del.classList.remove('sure'); del.textContent = '×'; } }, 2500); return; } save.set('photos', JSON.stringify(pzPhotos().filter(p => p.k !== del.dataset.del))); return album(); }
  const b = e.target.closest('[data-pic]'); if (!b) return; const img = await pzImage(b.dataset.pic); if (!img || $('album').hidden) return;
  start('puzzle', { key: b.dataset.pic, title: b.querySelector('b').textContent, img, size: pzSize(), mode: pzMode() });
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
