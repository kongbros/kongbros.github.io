// 로봇 곧이곧대로: 그림과 화면. 셈(robot-sim.js)은 DOM도 core.js도 모른다. 여기서만 화면에 그린다.
// 게임 안의 좌표는 모두 CSS 픽셀이다(그릴 때 core의 배율을 되돌린다). 그래야 누를 것이 어느 폰에서나 44px 이상이다.
// 바깥 이름은 RB_·rb로 시작한다. 게임 안에서 core.js의 이름(shake, puff, end, start …)을 가리지 않는다.

// ---- 기록: 별 비트(1 성공 2 한 번에 4 짧게), 난리 비트, 비밀 명령 푼 수, 부스마다 마지막 명령, 끝을 보았나
const rbBlank = cfg => ({ rows: cfg.rows.map(r => ({ h: r.h, c: null, n: false, j: 'an', d: null, m: false, a: null, r: null })), box: [null, null, null] });
const rbClone = P => ({ rows: P.rows.map(r => Object.assign({}, r)), box: P.box.slice() });
// 부스 표를 화면이 쓰기 좋게 고른다(빠진 칸은 기본값)
function rbCfg(B) {
  return { name: B.name, rows: B.rows.map(r => ({ h: r.h, heads: r.heads && r.heads.length ? r.heads : [r.h], two: !!r.two, rep: !!r.rep })), iff: B.iff || [], dos: B.dos || [], reps: B.reps || [], neg: !!B.neg, box: B.box | 0, calls: B.calls | 0 };
}
// 기기에 남은 명령을 그 부스의 칸에 맞게 고쳐서 돌려준다(망가진 값은 버린다)
function rbPack(p, cfg) {
  if (!p || typeof p !== 'object' || !Array.isArray(p.rows)) return null;
  const P = rbBlank(cfg), has = (k, L) => typeof k === 'string' && L.includes(k);
  cfg.rows.forEach((R, i) => {
    const r = p.rows[i], o = P.rows[i]; if (!r || typeof r !== 'object') return;
    if (R.heads.includes(r.h)) o.h = r.h;
    if (has(r.c, cfg.iff)) { o.c = r.c; o.n = !!r.n && cfg.neg; }
    if (R.two && has(r.d, cfg.iff)) { o.d = r.d; o.m = !!r.m && cfg.neg; }
    if (R.two && (r.j === 'an' || r.j === 'or')) o.j = r.j;
    if (has(r.a, cfg.dos)) o.a = r.a;
    if (R.rep && has(r.r, cfg.reps)) o.r = r.r;
  });
  if (cfg.box && Array.isArray(p.box)) for (let i = 0; i < 3; i++) if (has(p.box[i], cfg.dos)) P.box[i] = p.box[i];
  return P;
}
function rbBook() {
  let b = null; try { b = JSON.parse(save.get('robotbook')); } catch (e) {}
  if (!b || typeof b !== 'object') b = {};
  const num = (v, hi) => clamp(Math.floor(+v) || 0, 0, hi), s = Array.isArray(b.s) ? b.s : [], sec = Array.isArray(b.sec) ? b.sec : [], prog = {};
  if (b.prog && typeof b.prog === 'object') RB_BOOTHS.forEach((B, i) => { const p = rbPack(b.prog[i], rbCfg(B)); if (p) prog[i] = p; });
  return { s: RB_BOOTHS.map((_, i) => num(s[i], 7)), oops: num(b.oops, (1 << RB_OOPS.length) - 1), sec: [0, 1, 2].map(i => num(sec[i], 99999)), prog, end: b.end ? 1 : 0 };
}
const rbSaveBook = b => save.set('robotbook', JSON.stringify(b));
const rbStarN = m => (m & 1) + (m >> 1 & 1) + (m >> 2 & 1), rbBits = n => { let k = 0; while (n) { k += n & 1; n >>= 1; } return k; };
const rbDone = b => b.s.filter(m => m & 1).length;

// ---- 글씨
const RB_INK = '#3a2a1c', RB_KRAFT = '#d9b283', RB_DARK = '#b98b57', RB_PAPER = '#fff6e2', RB_CAP = '#e23b2e';
const RB_F = px => px + 'px "Do Hyeon"', RB_G = px => '700 ' + px + 'px Gaegu';
const RB_KC = { c: ['#a6dcf2', '#4f9fc9'], a: ['#ffb995', '#e07a4b'], r: ['#ffe07a', '#c9961a'] };   // 쪽지 파랑, 스티커 주황, 도장 노랑
// 조각 칸에 들어가는 짧은 글. 줄 칸에는 설계의 긴 글(RB_IF, RB_DO, RB_REP)을 쓴다
const RB_SHORT = { any: '누구든', ha: '모자', gl: '안경', ta: '키 큰', st: '별 옷', do: '물방울', um: '우산', tt: '떡볶이', bu: '붕어빵', no: '코 눌림', c3: '손가락 셋', sa: '같은 옷',
  hi: '인사', op: '문 열기', sl: '문 닫기', wa: '물총', ca: '사탕', ba: '풍선', ph: '사진', bo: '놀래킴', hu: '안기', co: '우비', sp: '감기', sc: '담기', gi: '내밀기', be: '종', pl: '손가락', ze: '주먹', bx: '★묶음',
  '2': '두 번', '3': '세 번', fu: '찰 때까지', line: '줄 있음', stand: '맨 뒤에' };
const RB_SCENE = { line: { w: '줄이 있으면', x: '줄이 없으면' }, stand: { w: '맨 뒤에 선다' } };   // 마지막 장면의 두 조각
function rbText(kind, k, neg) {
  const T = kind === 'c' ? RB_IF[k] || RB_SCENE[k] : kind === 'a' ? RB_DO[k] || RB_SCENE[k] : RB_REP[k];
  return T ? (neg && T.x ? T.x : T.w) : '';
}
function rbWrap(g, s, w) {   // 낱말 사이에서 줄을 바꾼다. 낱말이 칸보다 길면 글자 사이에서
  const out = []; let line = '';
  for (const ch of s) {
    if (g.measureText(line + ch).width > w && line && !/[.,!?;:)…~]/.test(ch)) {
      const sp = line.lastIndexOf(' ');
      if (ch !== ' ' && sp > 0) { out.push(line.slice(0, sp)); line = line.slice(sp + 1) + ch; } else { out.push(line); line = ch === ' ' ? '' : ch; }
    } else line += ch;
  }
  if (line) out.push(line); return out;
}
// 칸에 맞춰 글을 가운데로 쓴다. 한 줄로 줄여 보고, 안 되면 두 줄
function rbTxt(g, s, cx, cy, w, px, min, ff, maxL) {
  ff = ff || RB_F; maxL = maxL || 2; let L, f = px; g.textAlign = 'center'; g.textBaseline = 'middle';
  const lo = Math.max(min, Math.ceil(px * 0.78));
  for (f = px; f >= lo; f--) { g.font = ff(f); if (g.measureText(s).width <= w) break; }
  if (f >= lo) L = [s];
  else { for (f = px; f >= min; f--) { g.font = ff(f); L = rbWrap(g, s, w); if (L.length <= maxL) break; } }
  const lh = f * 1.14, y0 = cy - (L.length - 1) * lh / 2;
  L.slice(0, maxL).forEach((l, i) => g.fillText(l, cx, y0 + i * lh, w));
  return L.length;
}
function rbDot(g, x, y, r, f, s, lw) { g.beginPath(); g.arc(x, y, r, 0, 6.2832); if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = s; g.lineWidth = lw || 1.5; g.stroke(); } }
function rbRound(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function rbPoly(g, P, f, s, lw) { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = s; g.lineWidth = lw || 1.5; g.stroke(); } }
const rbStar = (g, x, y, r, f, s) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -1.5708 + i * 0.6283, q = i % 2 ? r * 0.44 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = s; g.lineWidth = 1.4; g.stroke(); } };
const rbHeart = (g, x, y, r, f) => { g.beginPath(); g.moveTo(x, y + r * 0.9); g.bezierCurveTo(x - r * 1.5, y - r * 0.2, x - r * 0.7, y - r * 1.1, x, y - r * 0.4); g.bezierCurveTo(x + r * 0.7, y - r * 1.1, x + r * 1.5, y - r * 0.2, x, y + r * 0.9); g.fillStyle = f; g.fill(); };

// ---- 조각 그림. 모두 -10~10 안에 그린다(s는 반쪽 크기)
function rbIcon(g, kind, k, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s / 10, s / 10); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = RB_INK; g.lineWidth = 1.5;
  const I = RB_INK;
  if (kind === 'r') {
    if (k === 'fu') { rbPoly(g, [[-6, -5], [6, -5], [4, 8], [-4, 8]], '#fff', I); rbPoly(g, [[-5.2, 0], [5.2, 0], [4, 8], [-4, 8]], '#e23b2e'); g.beginPath(); g.moveTo(9, 6); g.lineTo(9, -8); g.moveTo(5.5, -4.5); g.lineTo(9, -8.5); g.lineTo(12.5, -4.5); g.stroke(); }
    else { g.fillStyle = I; g.font = '19px "Do Hyeon"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(k, 0, 1); }
  } else if (kind === 'c') {
    if (k === 'any') { for (const [a, b] of [[-6, 3], [6, 3], [0, -3]]) { rbDot(g, a, b - 2, 3.4, '#ffdfc0', I, 1.3); g.beginPath(); g.arc(a, b + 6.5, 4.4, 3.4, 6.0); g.stroke(); } }
    else if (k === 'ha') { g.beginPath(); g.moveTo(-7, 2); g.quadraticCurveTo(-7, -9, 0, -9); g.quadraticCurveTo(7, -9, 7, 2); g.closePath(); g.fillStyle = '#f2a03a'; g.fill(); g.stroke(); g.fillStyle = '#e07a4b'; g.fillRect(-10, 2, 20, 4); g.strokeRect(-10, 2, 20, 4); }
    else if (k === 'gl') { g.strokeStyle = '#2f62c9'; g.lineWidth = 2.2; for (const d of [-1, 1]) { g.beginPath(); g.arc(d * 5, 0, 4.2, 0, 6.3); g.stroke(); } g.beginPath(); g.moveTo(-1, -1); g.lineTo(1, -1); g.stroke(); }
    else if (k === 'ta') { g.beginPath(); g.moveTo(6, -9); g.lineTo(6, 9); g.moveTo(3, -6); g.lineTo(6, -9.5); g.lineTo(9, -6); g.moveTo(3, 6); g.lineTo(6, 9.5); g.lineTo(9, 6); g.stroke(); rbDot(g, -4, -5, 3, '#ffdfc0', I, 1.3); g.beginPath(); g.moveTo(-4, -2); g.lineTo(-4, 5); g.moveTo(-8, 0); g.lineTo(0, 0); g.moveTo(-4, 5); g.lineTo(-7, 9); g.moveTo(-4, 5); g.lineTo(-1, 9); g.stroke(); }
    else if (k === 'st') rbStar(g, 0, 0, 10, '#ffcf3e', I);
    else if (k === 'do') { rbDot(g, 0, 0, 8.5, '#9fd0ff', I); rbDot(g, -3, -2, 1.6, '#fff'); rbDot(g, 3, -3, 1.6, '#fff'); rbDot(g, 0, 3, 1.6, '#fff'); rbDot(g, 4, 3, 1.3, '#fff'); }
    else if (k === 'um') castItem(g, 1, 0, 0);
    else if (k === 'tt') castSnack(g, 0, 0, 0);
    else if (k === 'bu') castSnack(g, 1, 0, 0);
    else if (k === 'no') { rbDot(g, 0, 0, 8, RB_CAP, I); rbDot(g, 0, 0, 5, '#ff6a52'); rbDot(g, -2.4, -2.6, 1.6, '#fff'); }
    else if (k === 'c3') { for (const d of [-5.5, 0, 5.5]) { rbRound(g, d - 2.2, -9, 4.4, 13, 2.2); g.fillStyle = '#ffdfc0'; g.fill(); g.stroke(); } rbRound(g, -8, 1, 16, 8, 3); g.fillStyle = '#ffdfc0'; g.fill(); g.stroke(); }
    else if (k === 'sa') { rbDot(g, -6.5, 0, 4.6, '#ffd166', I); rbDot(g, 6.5, 0, 4.6, '#ffd166', I); g.beginPath(); g.moveTo(-1.8, -1.6); g.lineTo(1.8, -1.6); g.moveTo(-1.8, 1.6); g.lineTo(1.8, 1.6); g.stroke(); }
    else if (k === 'line') { for (const [a, c] of [[-6, '#ffb3d1'], [0, '#8fd9a8'], [6, '#ffd166']]) { rbDot(g, a, -4, 3.2, '#ffdfc0', I, 1.2); rbRound(g, a - 3, -0.5, 6, 8, 2.4); g.fillStyle = c; g.fill(); g.stroke(); } }
    else rbDot(g, 0, 0, 4, '#fff', I);
  } else {
    if (k === 'hi') { rbDot(g, -5, -3, 3.4, '#ffdfc0', I, 1.3); g.beginPath(); g.moveTo(-3, 0); g.lineTo(6, 2); g.lineTo(5, 9); g.moveTo(6, 2); g.lineTo(9, 9); g.stroke(); }
    else if (k === 'op') { g.fillStyle = '#4a3523'; g.fillRect(-7, -9, 14, 18); rbPoly(g, [[-7, -9], [-1, -7], [-1, 7], [-7, 9]], '#c99a5e', I); g.strokeRect(-7, -9, 14, 18); }
    else if (k === 'sl') { g.fillStyle = '#c99a5e'; g.fillRect(-7, -9, 14, 18); g.strokeRect(-7, -9, 14, 18); rbDot(g, 3.5, 1, 1.5, I); g.beginPath(); g.moveTo(-10, -4); g.lineTo(-8, -2); g.moveTo(-10, 3); g.lineTo(-8, 1); g.moveTo(10, -6); g.lineTo(8, -4); g.stroke(); }
    else if (k === 'wa') { g.beginPath(); g.moveTo(0, -9); g.bezierCurveTo(8, 0, 7, 8, 0, 8); g.bezierCurveTo(-7, 8, -8, 0, 0, -9); g.fillStyle = '#4f9fe0'; g.fill(); g.stroke(); rbDot(g, -2.4, 2, 1.6, '#fff'); }
    else if (k === 'ca') { rbPoly(g, [[-10, -4], [-5, 0], [-10, 4]], '#ff8fb0', I, 1.3); rbPoly(g, [[10, -4], [5, 0], [10, 4]], '#ff8fb0', I, 1.3); rbDot(g, 0, 0, 6, '#ff8fb0', I); g.beginPath(); g.arc(0, 0, 3, -0.6, 2.2); g.strokeStyle = '#fff'; g.stroke(); }
    else if (k === 'ba') { g.beginPath(); g.ellipse(0, -3, 6.5, 7.5, 0, 0, 6.3); g.fillStyle = '#e8523f'; g.fill(); g.strokeStyle = I; g.stroke(); rbPoly(g, [[-1.5, 5], [1.5, 5], [0, 7]], '#e8523f', I, 1.2); g.beginPath(); g.moveTo(0, 7); g.quadraticCurveTo(-3, 9, 1, 11); g.stroke(); rbDot(g, -2.4, -6, 1.5, '#fff'); }
    else if (k === 'ph') { rbRound(g, -9, -4, 18, 12, 2.5); g.fillStyle = '#8a94a6'; g.fill(); g.stroke(); g.fillStyle = '#ffe27a'; g.fillRect(-5, -8, 6, 4); rbDot(g, 0, 2, 4.2, '#dff3ff', I); rbDot(g, 0, 2, 1.8, '#4f9fe0'); }
    else if (k === 'bo') { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * 0.3927, q = i % 2 ? 5 : 10; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fillStyle = '#ffd23e'; g.fill(); g.stroke(); rbDot(g, -2.4, -1, 1.2, I); rbDot(g, 2.4, -1, 1.2, I); }
    else if (k === 'hu') rbHeart(g, 0, 0, 7.5, '#ff6f8f'), g.stroke();
    else if (k === 'co') { rbPoly(g, [[0, -9], [7, -3], [9, 9], [-9, 9], [-7, -3]], '#ffd23e', I); rbDot(g, 0, -1, 3, '#a56b15'); g.beginPath(); g.moveTo(0, 2); g.lineTo(0, 9); g.stroke(); }
    else if (k === 'sp') { g.beginPath(); g.moveTo(0, 2); g.lineTo(0, 10); g.strokeStyle = '#b98b57'; g.lineWidth = 2.4; g.stroke(); g.strokeStyle = I; g.lineWidth = 1.5; for (const [a, b, r] of [[-4, -1, 4.6], [4, -1, 4.6], [0, -5, 5]]) rbDot(g, a, b, r, '#ffaac8', I, 1.3); rbDot(g, 0, 0, 4.2, '#ffaac8'); }
    else if (k === 'sc') { g.beginPath(); g.arc(-2, 1, 6.2, 0, 3.14); g.closePath(); g.fillStyle = '#c0c8d0'; g.fill(); g.stroke(); g.beginPath(); g.moveTo(2, -2); g.lineTo(9, -9); g.lineWidth = 2.2; g.stroke(); rbDot(g, -4, 2, 1.3, '#e23b2e'); }
    else if (k === 'gi') { rbDot(g, 5, 0, 4.5, '#ffaac8', I); g.beginPath(); g.moveTo(-10, 0); g.lineTo(-1, 0); g.moveTo(-4, -3.5); g.lineTo(0, 0); g.lineTo(-4, 3.5); g.stroke(); }
    else if (k === 'be') { g.beginPath(); g.moveTo(-8, 6); g.quadraticCurveTo(-8, -9, 0, -9); g.quadraticCurveTo(8, -9, 8, 6); g.closePath(); g.fillStyle = '#ffcf3e'; g.fill(); g.stroke(); rbDot(g, 0, 8, 2.2, '#c9961a', I, 1.2); g.beginPath(); g.moveTo(-10, 6); g.lineTo(10, 6); g.stroke(); }
    else if (k === 'pl') { rbRound(g, -2.6, -9, 5.2, 14, 2.6); g.fillStyle = '#ffdfc0'; g.fill(); g.stroke(); rbRound(g, -6, 2, 12, 8, 3); g.fill(); g.stroke(); g.beginPath(); g.moveTo(8, -3); g.lineTo(8, 3); g.moveTo(5, 0); g.lineTo(11, 0); g.strokeStyle = '#2f9e5b'; g.lineWidth = 2; g.stroke(); }
    else if (k === 'ze') { rbRound(g, -7, -5, 14, 12, 4); g.fillStyle = '#ffdfc0'; g.fill(); g.stroke(); g.beginPath(); g.moveTo(-3.5, -5); g.lineTo(-3.5, 0); g.moveTo(0, -5); g.lineTo(0, 0); g.moveTo(3.5, -5); g.lineTo(3.5, 0); g.stroke(); }
    else if (k === 'bx') { g.fillStyle = '#c99a5e'; g.fillRect(-8, -6, 16, 14); g.strokeRect(-8, -6, 16, 14); rbPoly(g, [[-9, -6], [9, -6], [7, -10], [-7, -10]], '#dcb274', I, 1.3); rbStar(g, 0, 1, 5.2, '#ffd23e', I); }
    else if (k === 'stand') { for (const [a, c] of [[-6, '#8fd9a8'], [2, '#ffd166']]) { rbDot(g, a, -5, 2.8, '#ffdfc0', I, 1.2); rbRound(g, a - 2.6, -2, 5.2, 7, 2); g.fillStyle = c; g.fill(); g.stroke(); } rbDot(g, 8, -5, 2.8, '#ffdfc0', I, 1.2); rbRound(g, 5.4, -2, 5.2, 7, 2); g.fillStyle = '#c99a5e'; g.fill(); g.stroke(); g.beginPath(); g.moveTo(9, 9); g.lineTo(9, 6); g.stroke(); rbPoly(g, [[6, 7], [12, 7], [9, 11]], RB_CAP, I, 1.2); }
    else rbDot(g, 0, 0, 4, '#fff', I);
  }
  g.restore();
}

// ---- 조각의 몸. 쪽지는 왼쪽이 둥글고 오른쪽이 제비꼬리, 스티커는 모서리가 동그랗고, 도장은 물결 동그라미
function rbPath(g, kind, x, y, w, h) {
  g.beginPath();
  if (kind === 'c') { const r = Math.min(14, h / 2), nb = Math.min(9, w * 0.13); g.moveTo(x + r, y); g.lineTo(x + w, y); g.lineTo(x + w - nb, y + h / 2); g.lineTo(x + w, y + h); g.lineTo(x + r, y + h); g.arcTo(x, y + h, x, y + h - r, r); g.lineTo(x, y + r); g.arcTo(x, y, x + r, y, r); }
  else if (kind === 'a') { const r = Math.min(15, h / 2.4); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); }
  else { const cx = x + w / 2, cy = y + h / 2, n = 12; for (let i = 0; i <= 96; i++) { const a = i / 96 * 6.2832, q = 1 - 0.055 * (1 + Math.cos(a * n)) / 2 * 2; const px = cx + Math.cos(a) * w / 2 * q, py = cy + Math.sin(a) * h / 2 * q; i ? g.lineTo(px, py) : g.moveTo(px, py); } }
  g.closePath();
}
// 조각 하나. o: row(그림 옆에 긴 글) neg(뒷면) hot(지금 읽는 줄) sc(커졌다 작아짐) pad(오른쪽에 비워 둘 자리)
function rbPiece(g, kind, k, x, y, w, h, o) {
  o = o || {}; const C = RB_KC[kind], neg = !!o.neg;
  g.save(); if (o.sc && o.sc !== 1) { g.translate(x + w / 2, y + h / 2); g.scale(o.sc, o.sc); g.translate(-x - w / 2, -y - h / 2); }
  rbPath(g, kind, x + 1.5, y + 2.5, w, h); g.fillStyle = 'rgba(58,42,28,.3)'; g.fill();
  rbPath(g, kind, x, y, w, h); g.fillStyle = neg ? '#d2d5d9' : C[0]; g.fill();
  if (neg) { g.save(); rbPath(g, kind, x, y, w, h); g.clip(); g.strokeStyle = '#b4b9c0'; g.lineWidth = 3; for (let q = -h; q < w; q += 9) { g.beginPath(); g.moveTo(x + q, y + h); g.lineTo(x + q + h, y); g.stroke(); } g.restore(); }
  else { g.save(); rbPath(g, kind, x, y, w, h); g.clip(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x, y, w, Math.min(8, h * 0.18)); g.restore(); }
  rbPath(g, kind, x, y, w, h); g.lineWidth = o.hot ? 3.4 : 2; g.strokeStyle = o.hot ? '#ffcf1a' : RB_INK; g.stroke();
  if (kind === 'a' && !neg) { rbPoly(g, [[x + w - 12, y + h - 1], [x + w - 1, y + h - 12], [x + w - 1, y + h - 1]], 'rgba(255,255,255,.55)', null); }
  g.fillStyle = RB_INK;
  const text = o.row ? rbText(kind, k, neg) : RB_SHORT[k] || '';
  if (o.row) {
    const off = w < 130 ? 30 : 36, ix = x + (kind === 'r' ? w / 2 : off / 2 + 3), is = Math.min(11, h * 0.27, off / 2 - 3);
    if (kind === 'r') { rbIcon(g, kind, k, x + w / 2, y + h / 2, Math.min(h, w) * 0.3); }
    else { rbIcon(g, kind, k, ix, y + h / 2, is); if (neg) { g.strokeStyle = '#d9363e'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(ix - is, y + h / 2 + is * 0.85); g.lineTo(ix + is, y + h / 2 - is * 0.85); g.stroke(); }
      g.fillStyle = RB_INK; rbTxt(g, text, x + off + (w - off - 6 - (o.pad || 0) - (kind === 'c' ? 6 : 0)) / 2, y + h / 2 + 1, w - off - 6 - (o.pad || 0) - (kind === 'c' ? 6 : 0), 15, 10, RB_F, 2); }
  } else {
    const is = Math.min(w * 0.22, h * 0.3), iy = y + h * 0.36;
    rbIcon(g, kind, k, x + w / 2, iy, is); if (neg) { g.strokeStyle = '#d9363e'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x + w / 2 - is, iy + is * 0.85); g.lineTo(x + w / 2 + is, iy - is * 0.85); g.stroke(); }
    g.fillStyle = RB_INK; rbTxt(g, text, x + w / 2 + (kind === 'c' ? -1 : 0), y + h * 0.79, w - (kind === 'r' ? 14 : 8), 13, 9, RB_F, 2);
  }
  g.restore();
}

// ---- 로봇: 네모난 상자 머리, 병뚜껑 코, 마커 눈, 은박지 더듬이, 주름 호스 팔, 배에 붙은 명령서. 왼쪽(손님 쪽)을 본다
// (x, y)는 발밑 가운데, s=1이면 키 100. o는 모두 없어도 된다: t 시각, fingers 편 손가락 수, nose 코 눌림(0~1), beat 코가 뛰는 정도(0~1), look 눈이 보는 쪽(-1~1), walk 걷는 중,
// bow 허리 숙임(0~1), arm 앞팔 뻗음, arm2 뒷팔, door 배 문 열림, pop 머리 튀김, hold { k, n, fill, cap } 앞손에 든 것, smoke 연기, shake 떨림, brow 눈썹(-1 걱정~1 화), read 명령서 몇째 줄에 불(-1 없음)
function rbHand(o, back) {   // 손의 자리(발밑 기준, s=1). 버스와 화면이 같이 쓴다
  const bow = clamp(o.bow || 0, 0, 1), a = clamp(back ? o.arm2 || 0 : o.arm || 0, 0, 1);
  let hx, hy;
  if (back) { hx = 32 - 88 * a; hy = -10 - 16 * a; if (o.fingers !== undefined && o.fingers !== null) { hx = 35; hy = -53; } }
  else { hx = -32 - 32 * a; hy = -10 - 20 * a; }
  const th = -bow * 1.5708, c = Math.cos(th), s = Math.sin(th);
  return [hx * c - hy * s, hx * s + hy * c - 14];
}
function rbBody(g, x, y, s, o) {
  o = o || {}; const t = o.t || 0, bow = clamp(o.bow || 0, 0, 1), I = RB_INK, K = '#c99a5e', K2 = '#dcb274', pop = clamp(o.pop || 0, 0, 1);
  g.save(); g.translate(x + (o.shake && !calm ? Math.sin(t * 70) * o.shake : 0), y); g.scale(s, s); g.lineJoin = g.lineCap = 'round'; g.lineWidth = 2; g.strokeStyle = I;
  for (const d of [-1, 1]) {   // 다리
    const up = o.walk ? Math.max(0, Math.sin(t * 9 + (d > 0 ? 3.14 : 0))) * 5 : 0;
    g.fillStyle = '#9a7244'; g.fillRect(d * 9 - 4.5, -15 - up, 9, 13); g.strokeRect(d * 9 - 4.5, -15 - up, 9, 13);
    rbRound(g, d * 9 - 10, -5 - up, 15, 5, 2); g.fillStyle = '#7a5a36'; g.fill(); g.stroke();
  }
  const hose = (ax, ay, bx, by) => {
    const n = 6, dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L; g.beginPath();
    for (let i = 0; i <= n; i++) { const u = i / n, w = i && i < n ? (i % 2 ? 3.2 : -3.2) : 0, px = ax + dx * u + nx * w, py = ay + dy * u + ny * w; i ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.lineWidth = 7.4; g.strokeStyle = I; g.stroke(); g.lineWidth = 4; g.strokeStyle = '#c9d1d8'; g.stroke(); g.lineWidth = 2; g.strokeStyle = I;
  };
  g.save(); g.translate(0, -14); g.rotate(-bow * 1.5708);
  const hb = rbHand(Object.assign({}, o, { bow: 0 }), true), hf = rbHand(Object.assign({}, o, { bow: 0 }), false), hy0 = 14;   // 이 안(허리 기준)의 손 자리
  // 뒷팔
  hose(24, -28, hb[0], hb[1] + hy0); rbDot(g, hb[0], hb[1] + hy0, 4.6, '#eef0f2', I);
  if (o.fingers !== undefined && o.fingers !== null) {   // 세는 손: 폄 = 위로 길게, 접음 = 짧게
    const n = clamp(o.fingers | 0, 0, 5), bx = hb[0], by = hb[1] + hy0;
    rbRound(g, bx - 6.5, by - 5, 13, 11, 5); g.fillStyle = '#eef0f2'; g.fill(); g.stroke();
    for (let i = 0; i < 5; i++) { const fx = bx - 5 + i * 2.5, len = i < n ? 10 : 2.4; rbRound(g, fx - 1.4, by - 5 - len, 2.8, len + 2, 1.4); g.fillStyle = '#eef0f2'; g.fill(); g.stroke(); }
  }
  // 몸통
  rbRound(g, -23, -36, 46, 36, 4); g.fillStyle = K; g.fill(); g.stroke();
  g.fillStyle = 'rgba(255,246,220,.5)'; g.fillRect(-4, -36, 8, 36); g.fillStyle = 'rgba(58,42,28,.12)'; g.fillRect(-23, -6, 46, 6);
  const dr = clamp(o.door || 0, 0, 1);
  g.fillStyle = '#2e2014'; g.fillRect(-13, -31, 26, 26);
  g.save(); g.translate(-13, 0); g.scale(1 - dr * 0.86, 1);   // 배 문: 명령서가 붙은 쪽문. 열리면 옆으로 접힌다
  g.fillStyle = '#fff8e8'; g.fillRect(0, -31, 26, 26); g.strokeRect(0, -31, 26, 26);
  for (let i = 0; i < 4; i++) { const on = o.read === i; if (on) { g.fillStyle = '#ffe14a'; g.fillRect(1.5, -28 + i * 5.6 - 1.5, 23, 4.4); } g.strokeStyle = on ? '#3a2a1c' : '#a89a86'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(3, -27 + i * 5.6); g.lineTo(23, -27 + i * 5.6); g.stroke(); }
  g.strokeStyle = I; g.lineWidth = 2; g.restore();
  rbRound(g, -23, -36, 46, 36, 4); g.stroke();
  // 머리
  g.save(); g.translate(0, -pop * 7); g.rotate(pop * 0.14);
  if (pop > 0.05) { g.beginPath(); for (let i = 0; i <= 6; i++) g.lineTo(i % 2 ? -7 : 7, -36 - i * (5 + pop * 3)); g.lineWidth = 2.4; g.strokeStyle = '#8b94a0'; g.stroke(); g.strokeStyle = I; g.lineWidth = 2; }
  g.beginPath(); g.moveTo(-10, -76); g.lineTo(-13, -86); g.moveTo(10, -76); g.lineTo(14, -85); g.strokeStyle = '#9aa3ad'; g.lineWidth = 2.2; g.stroke(); g.strokeStyle = I; g.lineWidth = 2;
  rbDot(g, -13, -87, 2.8, '#eef3f7', I, 1.4); rbDot(g, 14, -86, 2.8, '#eef3f7', I, 1.4);
  rbRound(g, -22, -76, 44, 34, 5); g.fillStyle = K2; g.fill(); g.stroke();
  g.fillStyle = 'rgba(255,246,220,.6)'; rbPoly(g, [[-22, -76], [-12, -76], [-22, -66]], 'rgba(255,246,220,.7)', null); rbPoly(g, [[22, -42], [12, -42], [22, -52]], 'rgba(255,246,220,.7)', null);
  const lk = clamp(o.look || 0, -1, 1), blink = !calm && ((t * 0.8) % 3.3) > 3.2, br = clamp(o.brow || 0, -1, 1);
  for (const d of [-1, 1]) {
    const ex = d * 9 + lk * 2.6;
    if (blink) { g.beginPath(); g.moveTo(ex - 3.4, -63); g.lineTo(ex + 3.4, -63); g.lineWidth = 2.4; g.stroke(); }
    else { g.beginPath(); g.ellipse(ex, -63, 2.4, 3.4, 0, 0, 6.3); g.fillStyle = I; g.fill(); }
    g.beginPath(); g.moveTo(ex - d * 6, -70 + d * br * 3); g.lineTo(ex + d * 5, -70 - d * br * 3); g.lineWidth = 5; g.strokeStyle = I; g.stroke(); g.lineWidth = 3; g.strokeStyle = '#fff3c8'; g.stroke(); g.lineWidth = 2; g.strokeStyle = I;
  }
  const nz = clamp(o.nose || 0, 0, 1), bt = clamp(o.beat || 0, 0, 1), nr = 6.4 * (1 - 0.28 * nz) * (1 + 0.32 * bt);
  if (bt > 0.05) { g.strokeStyle = 'rgba(255,214,60,' + 0.9 * bt + ')'; g.lineWidth = 3; g.beginPath(); g.arc(0, -52, nr + 4 + bt * 3, 0, 6.3); g.stroke(); g.strokeStyle = I; g.lineWidth = 2; }
  g.beginPath(); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832, q = nr * (i % 2 ? 0.88 : 1.04); g.lineTo(Math.cos(a) * q, -52 + Math.sin(a) * q); } g.closePath(); g.fillStyle = nz > 0.4 ? '#ff8a6a' : RB_CAP; g.fill(); g.stroke();
  rbDot(g, 0, -52, nr * 0.6, nz > 0.4 ? '#ffb199' : '#f2604a'); rbDot(g, -nr * 0.3, -52 - nr * 0.32, nr * 0.2, 'rgba(255,255,255,.85)');
  g.restore();
  // 앞팔과 든 것
  const ax = hf[0], ay = hf[1] + hy0;
  hose(-24, -28, ax, ay); rbDot(g, ax, ay, 4.6, '#eef0f2', I);
  const H = o.hold;
  if (H) {
    g.save(); g.translate(ax, ay);
    if (H.k === 'gun') { rbRound(g, -16, -8, 20, 8, 2.5); g.fillStyle = '#4f9fe0'; g.fill(); g.stroke(); g.fillStyle = '#2f62c9'; g.fillRect(-19, -6, 4, 4); rbRound(g, -2, -2, 6, 10, 2); g.fillStyle = '#2f62c9'; g.fill(); g.stroke(); }
    else if (H.k === 'cotton') { const r = 6 + Math.min(4, H.n || 0) * 3; g.beginPath(); g.moveTo(0, 2); g.lineTo(0, -8); g.lineWidth = 3; g.strokeStyle = '#c9a26a'; g.stroke(); g.strokeStyle = I; g.lineWidth = 1.6; for (const [qx, qy, qr] of [[-r * 0.5, -10 - r * 0.6, r * 0.7], [r * 0.5, -10 - r * 0.6, r * 0.7], [0, -10 - r * 0.9, r * 0.75], [0, -8 - r * 0.5, r * 0.8]]) rbDot(g, qx, qy, qr, '#ffaac8', I, 1.4); rbDot(g, -r * 0.3, -12 - r * 0.9, r * 0.2, 'rgba(255,255,255,.7)'); }
    else if (H.k === 'cup') { const cap = H.cap || 3, h2 = 10 + cap * 3; rbPoly(g, [[-9, -h2 - 4], [9, -h2 - 4], [7, 4], [-7, 4]], '#fff8e8', I); const fl = clamp(H.fill || 0, 0, cap); if (fl > 0) { const fh = (h2 + 8) * fl / cap; rbPoly(g, [[-8.4, -4 - fh], [8.4, -4 - fh], [6.8, 3], [-6.8, 3]], '#e23b2e', null); }
      for (let i = 1; i < cap; i++) { const yy = 4 - (h2 + 8) * i / cap; g.beginPath(); g.moveTo(-8, yy); g.lineTo(-5, yy); g.lineWidth = 1.2; g.stroke(); } if (H.over) { rbDot(g, 9, -h2 - 1, 3, '#e23b2e'); rbDot(g, -10, -h2 + 2, 2.4, '#e23b2e'); } g.lineWidth = 2; }
    else if (H.k === 'bell') { g.rotate(Math.sin(t * 28) * (H.ring || 0) * 0.5); g.beginPath(); g.moveTo(-8, 0); g.quadraticCurveTo(-8, -15, 0, -15); g.quadraticCurveTo(8, -15, 8, 0); g.closePath(); g.fillStyle = '#ffcf3e'; g.fill(); g.stroke(); rbDot(g, 0, 2, 2.6, '#c9961a', I, 1.2); }
    else if (H.k === 'candy') { rbDot(g, -2, -4, 5, '#ff8fb0', I, 1.4); }
    g.restore();
  }
  g.restore();
  if (o.smoke) { for (let i = 0; i < 4; i++) { const u = ((t * 0.9 + i * 0.27) % 1), r = 4 + u * 7; g.globalAlpha = (1 - u) * 0.85; rbDot(g, (i - 1.5) * 7 + Math.sin(t * 3 + i) * 3, -98 - u * 24, r, '#8c8f96'); } g.globalAlpha = 1; }
  g.restore();
}

// ---- 손님: 우리 반 얼굴(castHead)에 짧은 몸. feat로 그 부스의 조건에 나오는 특징만 크게 그린다
// (x, y)는 발밑, s=1이면 키 70쯤. o: feat, look, bow, hop, wet, candy, balloon, coat, hold, alpha, dx, scared, t, ring, shake, squash, v, cheer
function rbGuest(g, c, x, y, s, o) {
  o = o || {}; const F = o.feat || { pat: 1, tall: 1, item: 1, snack: 1 }, t = o.t || 0, bh = F.tall ? (c.ta === 0 ? 33 : 21) : 27, hy = -8 - bh - 11, hs = 0.86, I = CAST_INK;
  g.save(); g.globalAlpha *= o.alpha === undefined ? 1 : o.alpha;
  const jx = (o.scared && !calm ? Math.sin(t * 55 + c.id) * 1.3 : 0) + (o.shake && !calm ? Math.sin(t * 70) * o.shake : 0);
  g.translate(x + (o.dx || 0) + jx, y - (o.hop || 0) * 9); g.scale(s, s * (1 - (o.squash || 0) * 0.16)); g.lineJoin = g.lineCap = 'round';
  for (const d of [-1, 1]) inkLine(g, [[d * 5 - 2.6, -9], [d * 5 + 2.6, -9], [d * 5 + 2.6, -1], [d * 5 - 2.6, -1]], 20 + d + c.id, '#5b4a63', I, 1.8);
  g.save(); g.translate(0, -8); g.rotate((o.bow || 0) * 0.95); g.translate(0, 8);
  g.save(); g.translate(0, hy); g.scale(hs, hs); castBack(g, c, 0, 0); g.restore();   // 긴 머리는 몸 뒤로. 앞에 그리면 단서인 옷 무늬를 덮는다
  // 팔: 위로 든 팔(cheer)이거나 옆구리
  const arm = (d, ex, ey) => { g.beginPath(); g.moveTo(d * 10, -8 - bh + 5); g.lineTo(ex, ey); g.lineWidth = 6; g.strokeStyle = I; g.stroke(); g.lineWidth = 3.4; g.strokeStyle = c.col; g.stroke(); rbDot(g, ex, ey, 2.6, '#ffdfc0', I, 1.2); };
  if (!o.cheer) { arm(-1, -16, -8 - bh * 0.35); arm(1, o.v ? 17 : 16, o.v ? hy + 2 : -8 - bh * 0.35); } else { arm(-1, -15, hy - 8); arm(1, 15, hy - 8); }
  if (F.snack) { g.save(); g.translate(-18, -8 - bh * 0.42); g.scale(1.25, 1.25); castSnack(g, c.sn, 0, 0); g.restore(); }
  if (F.item && !o.hold) { g.save(); g.translate(20, -8 - bh * 0.5); g.scale(1.25, 1.25); castItem(g, c.it, 0, 0); g.restore(); }
  inkLine(g, [[-12, -8], [12, -8], [10, -8 - bh], [-10, -8 - bh]], 3 + c.id, c.col, I, 2);
  if (F.pat) {
    if (c.cl === 0) for (let i = 1; i <= 3; i++) inkLine(g, [[-11 + i * 0.4, -8 - bh * i / 4], [11 - i * 0.4, -8 - bh * i / 4]], i, null, castTint(c, 0.4), 2.4, true);
    else if (c.cl === 1) inkDots(g, [[-5, -8 - bh * 0.75], [4, -8 - bh * 0.62], [-3, -8 - bh * 0.4], [6, -8 - bh * 0.28], [-6, -8 - bh * 0.18]], 2.2, castTint(c, 0.5));
    else for (const [qx, qy] of [[-4, -8 - bh * 0.72], [5, -8 - bh * 0.5], [-3, -8 - bh * 0.27]]) rbStar(g, qx, qy, 3.8, '#ffd23e', I);
  }
  const look = o.look !== undefined ? o.look : o.scared ? 5 : undefined;
  g.save(); g.translate(0, hy); g.scale(hs, hs); castFace(g, c, 0, 0, look); g.restore();
  if (o.scared) { g.globalAlpha *= 0.5; rbDot(g, 0, hy + 1, 14.6, '#86b8ff'); g.globalAlpha /= 0.5; for (const [qx, qy] of calm ? [[-19, hy - 6], [19, hy - 2], [-17, hy + 8]] : [[-19, hy - 6 + Math.sin(t * 6) * 2], [19, hy - 2 + Math.cos(t * 5) * 2]]) { g.beginPath(); g.moveTo(qx, qy - 5); g.quadraticCurveTo(qx + 4, qy + 1, qx, qy + 3); g.quadraticCurveTo(qx - 4, qy + 1, qx, qy - 5); g.fillStyle = '#5ab0ff'; g.fill(); g.strokeStyle = I; g.lineWidth = 1; g.stroke(); } }
  if (o.candy) rbDot(g, 9 * hs + 1, hy + 4.5, 5.2 * o.candy, '#ffdfc0', I, 1.5);
  if (o.wet) { g.globalAlpha *= 0.34 * o.wet; g.fillStyle = '#4f9fe0'; g.fillRect(-13, -8 - bh, 26, bh); rbDot(g, 0, hy, 15, '#4f9fe0'); g.globalAlpha /= (0.34 * o.wet); g.fillStyle = '#4f9fe0'; for (const qx of [-8, 0, 9]) { const dy = calm ? 0 : ((t * 40 + qx * 7) % 14); g.fillRect(qx - 0.8, -8 - bh + dy * 0.5, 1.6, 4); } }
  if (o.coat) { g.globalAlpha *= 0.55 * o.coat; g.beginPath(); g.ellipse(0, (hy - 8) / 2 - 2, 20, (8 - hy) / 2 + 12, 0, 0, 6.3); g.fillStyle = '#ffd23e'; g.fill(); g.globalAlpha /= (0.55 * o.coat); g.strokeStyle = '#a56b15'; g.lineWidth = 1.6; g.stroke(); }
  if (o.hold) { g.save(); g.translate(15, -8 - bh * 0.45); g.scale(0.9, 0.9); const H = o.hold; if (H.k === 'cotton') { const r = 6 + Math.min(4, H.n || 0) * 3; g.beginPath(); g.moveTo(0, 2); g.lineTo(0, -8); g.lineWidth = 3; g.strokeStyle = '#c9a26a'; g.stroke(); for (const [qx, qy, qr] of [[-r * 0.5, -10 - r * 0.6, r * 0.7], [r * 0.5, -10 - r * 0.6, r * 0.7], [0, -10 - r * 0.9, r * 0.75], [0, -8 - r * 0.5, r * 0.8]]) rbDot(g, qx, qy, qr, '#ffaac8', I, 1.4); }
    else if (H.k === 'cup') { const cap = H.cap || 3, h2 = 10 + cap * 3; rbPoly(g, [[-9, -h2 - 4], [9, -h2 - 4], [7, 4], [-7, 4]], '#fff8e8', I); const fl = clamp(H.fill || 0, 0, cap); if (fl > 0) { const fh = (h2 + 8) * fl / cap; rbPoly(g, [[-8.4, -4 - fh], [8.4, -4 - fh], [6.8, 3], [-6.8, 3]], '#e23b2e', null); } if (H.over) { rbDot(g, 9, -h2 - 1, 3, '#e23b2e'); } }
    else { g.beginPath(); g.moveTo(0, 2); g.lineTo(0, -8); g.lineWidth = 2.4; g.strokeStyle = '#c9a26a'; g.stroke(); }
    g.restore(); }
  if (o.balloon) { const bx = 17 + Math.sin(t * 2 + c.id) * (calm ? 0 : 1.5), by = hy - 22 - o.balloon * 13; g.beginPath(); g.moveTo(16, -8 - bh * 0.4); g.quadraticCurveTo(12, (by + 12 - 8 - bh * 0.4) / 2, bx, by + 11); g.strokeStyle = I; g.lineWidth = 1.2; g.stroke(); g.beginPath(); g.ellipse(bx, by, 9, 11, 0, 0, 6.3); g.fillStyle = '#e8523f'; g.fill(); g.lineWidth = 1.8; g.stroke(); rbDot(g, bx - 3, by - 4, 2.2, 'rgba(255,255,255,.8)'); }
  g.restore();
  if (o.ring) { g.beginPath(); g.ellipse(0, -38, 23, 43, 0, 0, 6.3); g.lineWidth = 3; g.strokeStyle = 'rgba(217,54,62,' + o.ring + ')'; g.stroke(); }
  g.restore();
}

// ---- 하늘과 골판지 장터: 낮(0) → 노을(1) → 밤과 전구(2). 만국기가 걸려 있다
const RB_SKY = [['#79c6ec', '#d7f0fb', '#ffe27a'], ['#ef7f68', '#fbd9a4', '#ff9a4a'], ['#181d4d', '#3c4785', '#f4ecc4']];
const RB_FLAG = ['#e8523f', '#ffd23e', '#4fb0e0', '#7ed07a', '#ff9ec0', '#b98ae0'];
function rbSky(g, S, sky, t) {
  const C = RB_SKY[sky], gr = g.createLinearGradient(0, S.y, 0, S.y + S.h * 0.8); gr.addColorStop(0, C[0]); gr.addColorStop(1, C[1]); g.fillStyle = gr; g.fillRect(S.x, S.y, S.w, S.h);
  g.save(); g.beginPath(); g.rect(S.x, S.y, S.w, S.h); g.clip();
  if (sky === 2) { for (let i = 0; i < 26; i++) { const a = calm ? 0.8 : 0.45 + 0.5 * Math.sin(t * 1.6 + i * 2.3); g.globalAlpha = a; rbDot(g, S.x + hash(i * 3.3) * S.w, S.y + 8 + hash(i * 5.1 + 1) * S.h * 0.5, 0.9 + hash(i + 7) * 0.9, '#fff'); } g.globalAlpha = 1; rbDot(g, S.x + S.w * 0.2, S.y + S.h * 0.28, 12, C[2]); rbDot(g, S.x + S.w * 0.2 + 5, S.y + S.h * 0.28 - 3, 10, C[0]); }
  else if (sky === 1) { rbDot(g, S.x + S.w * 0.24, S.y + S.h * 0.66, 18, C[2]); g.globalAlpha = 0.35; rbDot(g, S.x + S.w * 0.24, S.y + S.h * 0.66, 30, C[2]); g.globalAlpha = 1; }
  else { rbDot(g, S.x + S.w * 0.16, S.y + S.h * 0.3, 12, C[2]); g.strokeStyle = C[2]; g.lineWidth = 2; for (let i = 0; i < 8; i++) { const a = i * 0.785; g.beginPath(); g.moveTo(S.x + S.w * 0.16 + Math.cos(a) * 16, S.y + S.h * 0.3 + Math.sin(a) * 16); g.lineTo(S.x + S.w * 0.16 + Math.cos(a) * 22, S.y + S.h * 0.3 + Math.sin(a) * 22); g.stroke(); } }
  if (sky < 2) { g.fillStyle = sky ? 'rgba(255,230,210,.7)' : 'rgba(255,255,255,.85)'; for (const [cx, cy, k] of [[0.42, 0.24, 1], [0.78, 0.4, 0.8]]) { const px = S.x + ((S.w * cx + (calm ? 0 : t * 3 * k)) % (S.w + 60)) - 30, py = S.y + S.h * cy; for (const [dx, dy, r] of [[0, 0, 9], [10, -3, 11], [22, 0, 8]]) rbDot(g, px + dx, py + dy, r, g.fillStyle); } }
  // 멀리 학교 건물
  const bx = S.x + S.w * 0.04, by = S.y + S.h * 0.76; g.fillStyle = sky === 2 ? '#262c60' : sky === 1 ? '#b7604f' : '#a8b7c9'; g.fillRect(bx, by - 34, 78, 34); g.fillRect(bx + 26, by - 46, 26, 12);
  g.fillStyle = sky === 2 ? '#ffe27a' : 'rgba(255,255,255,.55)'; for (let i = 0; i < 6; i++) g.fillRect(bx + 6 + (i % 3) * 24, by - 28 + (i >> 1 & 1) * 14 * (i > 2 ? 1 : 0), 10, 8);
  g.restore();
  // 만국기: 줄이 처지고 깃발이 매달린다. 밤에는 전구
  const n = Math.max(7, Math.floor(S.w / 30)), y0 = S.y + 3, sag = 13;
  for (let row = 0; row < 1; row++) {
    g.beginPath(); for (let i = 0; i <= 30; i++) { const u = i / 30, px = S.x + S.w * u, py = y0 + 3 + sag * 4 * u * (1 - u); i ? g.lineTo(px, py) : g.moveTo(px, py); } g.strokeStyle = sky === 2 ? '#6a5a44' : '#7a5a36'; g.lineWidth = 1.6; g.stroke();
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, px = S.x + S.w * u, py = y0 + 3 + sag * 4 * u * (1 - u), w = 13, sw = calm ? 0 : Math.sin(t * 2 + i) * 1.4;
      if (sky === 2) { const on = calm || Math.sin(t * 2.4 + i * 1.7) > -0.5; g.globalAlpha = on ? 1 : 0.55; rbDot(g, px, py + 4, 9, 'rgba(255,226,110,.25)'); rbDot(g, px, py + 4, 3.6, '#fff0a0', '#8a6a18', 1); g.globalAlpha = 1; }
      else { g.beginPath(); g.moveTo(px - w / 2, py); g.lineTo(px + w / 2, py); g.lineTo(px + sw, py + 15); g.closePath(); g.fillStyle = RB_FLAG[i % RB_FLAG.length]; g.fill(); g.strokeStyle = 'rgba(58,42,28,.55)'; g.lineWidth = 1; g.stroke(); } }
  }
  // 바닥: 크래프트지
  const gy = S.y + S.h - 22, gg = g.createLinearGradient(0, gy, 0, S.y + S.h); gg.addColorStop(0, sky === 2 ? '#a88558' : RB_KRAFT); gg.addColorStop(1, sky === 2 ? '#8a6a42' : '#c49a64'); g.fillStyle = gg; g.fillRect(S.x, gy, S.w, 22);
  g.strokeStyle = 'rgba(58,42,28,.25)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(S.x, gy); g.lineTo(S.x + S.w, gy); g.stroke();
  g.strokeStyle = 'rgba(255,246,220,.2)'; g.lineWidth = 1; for (let q = 0; q < S.w; q += 26) { g.beginPath(); g.moveTo(S.x + q, gy + 6); g.lineTo(S.x + q + 14, gy + 6); g.moveTo(S.x + q + 8, gy + 15); g.lineTo(S.x + q + 22, gy + 15); g.stroke(); }
}
// 부스: 뒤판(골판지)과 차양, 간판. 로봇은 이 앞에 서고 탁자가 로봇 다리를 가린다
function rbBooth(g, bx, by, bw, bh, name, sky, t) {
  // (bx, by) 왼쪽 위, 뒤판. 위에 줄무늬 차양
  g.save(); rbRound(g, bx, by, bw, bh, 4); g.fillStyle = sky === 2 ? '#a07a48' : '#c4955c'; g.fill(); g.strokeStyle = RB_INK; g.lineWidth = 2; g.stroke();
  g.strokeStyle = 'rgba(58,42,28,.14)'; g.lineWidth = 2; for (let q = 6; q < bw; q += 7) { g.beginPath(); g.moveTo(bx + q, by + 14); g.lineTo(bx + q, by + bh); g.stroke(); }
  const aw = bw + 10, ax = bx - 5, ay = by - 2, n = Math.floor(aw / 14);
  for (let i = 0; i < n; i++) { const x0 = ax + aw * i / n, w0 = aw / n; g.beginPath(); g.moveTo(x0, ay); g.lineTo(x0 + w0, ay); g.lineTo(x0 + w0, ay + 13); g.arc(x0 + w0 / 2, ay + 13, w0 / 2, 0, 3.1416); g.closePath(); g.fillStyle = i % 2 ? '#fff6e2' : '#e8523f'; g.fill(); g.strokeStyle = RB_INK; g.lineWidth = 1.6; g.stroke(); }
  g.restore();
  if (!name) return;
  g.save(); const sw = Math.min(bw + 8, 120), sx = bx + (bw - sw) / 2, sy = by - 27;
  g.strokeStyle = RB_INK; g.lineWidth = 1.6; g.beginPath(); g.moveTo(sx + 12, sy + 20); g.lineTo(sx + 12, by - 2); g.moveTo(sx + sw - 12, sy + 20); g.lineTo(sx + sw - 12, by - 2); g.stroke();
  rbRound(g, sx, sy, sw, 22, 5); g.fillStyle = RB_PAPER; g.fill(); g.lineWidth = 2; g.stroke(); g.fillStyle = RB_INK; rbTxt(g, name, sx + sw / 2, sy + 12, sw - 10, 15, 10, RB_F, 1); g.restore();
}
function rbCounter(g, cx, gy, w) {   // 로봇 앞 탁자
  rbRound(g, cx - w / 2, gy - 24, w, 30, 3); g.fillStyle = '#e6c58f'; g.fill(); g.strokeStyle = RB_INK; g.lineWidth = 2; g.stroke();
  g.fillStyle = 'rgba(255,246,220,.5)'; g.fillRect(cx - w / 2 + 3, gy - 22, w - 6, 5); g.strokeStyle = 'rgba(58,42,28,.18)'; g.lineWidth = 2; for (let q = 8; q < w - 4; q += 9) { g.beginPath(); g.moveTo(cx - w / 2 + q, gy - 14); g.lineTo(cx - w / 2 + q, gy + 4); g.stroke(); }
}

// ---- 명령서 편집기: 배에 붙은 명령서(줄마다 머리·조건·행동·몇 번)와 아래 조각 칸. 부스와 비밀 명령과 마지막 장면이 같이 쓴다
// 끼우기: 조각을 톡 누르면 맞는 첫 빈칸에 들어간다. 끌어서 원하는 칸에 놓을 수도 있다. 끼운 조각을 톡 누르면 빠진다. 꽉 찼으면 마지막 칸이 바뀐다
const RB_PH = 44;   // 누르는 칸의 세로
function rbEditor(cfg, P, cb) {
  const E = { P, cfg }; let G = null, press = null, drag = null; const pop = {};
  const needC = h => h === 'if' || h === 'ei', rowOf = s => P.rows[s.i];
  const val = s => s.f === 'c' ? rowOf(s).c : s.f === 'd' ? rowOf(s).d : s.f === 'a' ? rowOf(s).a : s.f === 'r' ? rowOf(s).r : s.f === 'b' ? P.box[s.i] : null;
  const kindOf = s => s.f === 'c' || s.f === 'd' ? 'c' : s.f === 'a' || s.f === 'b' ? 'a' : s.f === 'r' ? 'r' : '';
  const active = s => {
    if (s.f === 'h') return cfg.rows[s.i].heads.length > 1;
    if (s.f === 'c') return needC(rowOf(s).h); if (s.f === 'd' || s.f === 'j') return needC(rowOf(s).h);
    return true;
  };
  const neg = s => s.f === 'c' ? rowOf(s).n : s.f === 'd' ? rowOf(s).m : false;
  const items = () => [...cfg.iff.map(k => ['c', k]), ...cfg.dos.map(k => ['a', k]), ...cfg.reps.map(k => ['r', k])];
  E.rowH = i => cfg.rows[i].two ? RB_PH * 2 + 3 : RB_PH;
  E.measure = w => {
    const n = items().length, per = n <= 7 ? n : Math.ceil(n / 2), rows = Math.ceil(n / Math.max(1, per));
    return { sh: 10 + cfg.rows.reduce((a, r, i) => a + E.rowH(i) + 2, 0) + (cfg.box ? RB_PH + 6 : 0) + 4, th: rows * 48 - 2, pw: clamp(Math.floor((w - (per - 1) * 4) / Math.max(1, per)), 44, 74), per };
  };
  E.place = (sx, sy, w, tx, ty, tw) => {
    const x0 = sx + 10, wi = w - 20, slots = [], hw = 52, rw = 50, jw = 46, gap = 4; let y = sy + 10;
    const add = (f, i, x, yy, ww) => { const s = { f, i, x, y: yy, w: ww, h: RB_PH }; slots.push(s); return s; };
    const rows = cfg.rows.map((R, i) => {
      const y1 = y; add('h', i, x0, y, hw);
      if (R.two) {
        const cw = Math.floor((wi - hw - jw - 3 * gap) / 2); add('c', i, x0 + hw + gap, y, cw); add('j', i, x0 + hw + gap + cw + gap, y, jw); add('d', i, x0 + hw + gap + cw + gap + jw + gap, y, cw);
        const aw = wi - hw - gap - (R.rep ? rw + gap : 0), y2 = y + RB_PH + 3; add('a', i, x0 + hw + gap, y2, aw); if (R.rep) add('r', i, x0 + hw + gap + aw + gap, y2, rw);
      } else {
        const avail = wi - hw - gap - 14 - (R.rep ? rw + gap : 0), cw = Math.floor(avail * 0.5), aw = avail - cw;
        add('c', i, x0 + hw + gap, y, cw); add('a', i, x0 + hw + gap + cw + 14, y, aw); if (R.rep) add('r', i, x0 + hw + gap + cw + 14 + aw + gap, y, rw);
      }
      y += E.rowH(i) + 2; return { i, y: y1, h: E.rowH(i) };
    });
    let box = null;
    if (cfg.box) { const cw = Math.floor((wi - 58 - 3 * gap) / 3); box = { x: x0, y: y + 2, w: wi, h: RB_PH }; for (let k = 0; k < 3; k++) add('b', k, x0 + 58 + gap + k * (cw + gap), y + 2, cw); }
    const m = E.measure(tw), its = items(), tr = [];
    its.forEach(([kind, key], j) => { const r = Math.floor(j / m.per), c = j % m.per, inRow = Math.min(m.per, its.length - r * m.per), rowW = inRow * m.pw + (inRow - 1) * 4; tr.push({ kind, key, x: tx + (tw - rowW) / 2 + c * (m.pw + 4), y: ty + r * 48, w: m.pw, h: 46 }); });
    G = { sheet: { x: sx, y: sy, w, h: m.sh }, rows, slots, box, tray: { x: tx, y: ty, w: tw, h: m.th, items: tr }, wi, x0 };
    return G;
  };
  E.geo = () => G;
  E.slot = (f, i) => G.slots.find(s => s.f === f && s.i === i);
  const foldOf = s => ({ x: s.x + s.w - 44, y: s.y, w: 44, h: s.h });
  const inR = (x, y, r, m) => x >= r.x - (m || 0) && x <= r.x + r.w + (m || 0) && y >= r.y - (m || 0) && y <= r.y + r.h + (m || 0);
  const mark = s => { pop[s.f + s.i] = E.t || 0; };
  function set(s, key) {
    const r = rowOf(s);
    if (s.f === 'c') { r.c = key; r.n = false; } else if (s.f === 'd') { r.d = key; r.m = false; } else if (s.f === 'a') { r.a = key; if (REPS[key]) lastRep = s.i; } else if (s.f === 'r') r.r = key; else if (s.f === 'b') P.box[s.i] = key;
    mark(s); cb({ k: 'set', s, key });
  }
  function take(s) {
    const r = rowOf(s);
    if (s.f === 'c') { r.c = null; r.n = false; } else if (s.f === 'd') { r.d = null; r.m = false; } else if (s.f === 'a') r.a = null; else if (s.f === 'r') r.r = null; else if (s.f === 'b') P.box[s.i] = null;
    cb({ k: 'take', s });
  }
  // 조각이 들어갈 칸: 골라 둔 빈칸 → (골라 둔 줄의 같은 종류 빈칸) → 맨 위 빈칸. 「몇 번」은 되풀이할 일(감기, 담기, 묶음)을 방금 넣은 줄이 먼저다
  let sel = null, lastRep = -1; E.selUsed = save.get('robotsel') === '1';
  const REPS = { sp: 1, sc: 1, bx: 1 }, selSlot = () => { const s = sel && G && E.slot(sel.f, sel.i); return s && active(s) && !val(s) ? s : null; };
  E.target = kind => {
    const S = G.slots.filter(s => kindOf(s) === kind && active(s)), free = S.filter(s => !val(s)), q = selSlot(); if (!S.length) return null;
    if (q && kindOf(q) === kind) return q;
    const same = q && q.f !== 'b' && free.find(s => s.f !== 'b' && s.i === q.i); if (same) return same;
    if (kind === 'r') { const can = free.filter(s => REPS[P.rows[s.i].a]); return can.find(s => s.i === lastRep) || can[0] || free[0] || S.find(s => s.i === lastRep) || S[S.length - 1]; }
    return free[0] || S[S.length - 1];
  };
  E.pick = s => { sel = sel && sel.f === s.f && sel.i === s.i ? null : { f: s.f, i: s.i }; if (sel && !E.selUsed) { E.selUsed = true; save.set('robotsel', '1'); } buzz(6); };
  E.sel = () => selSlot();
  E.put = (kind, key) => {
    const s = E.target(kind); if (!s) return false; const q = selSlot(); if (q && q.f === s.f && q.i === s.i) sel = null;
    set(s, key); return s;
  };
  E.load = Q => { const C = rbClone(Q); P.rows = C.rows; P.box = C.box; cb({ k: 'load' }); };
  E.clear = () => { const Q = rbBlank(cfg); P.rows = Q.rows; P.box = Q.box; cb({ k: 'load' }); };
  E.empty = () => P.rows.every(r => !r.a) && P.box.every(a => !a);
  const near = (x, y, kind) => { let best = null, bd = 56 * 56; for (const s of G.slots) if (kindOf(s) === kind && active(s)) { const dx = s.x + s.w / 2 - x, dy = s.y + s.h / 2 - y, q = dx * dx + dy * dy; if (q < bd) { bd = q; best = s; } } return best; };
  E.down = (x, y) => {
    if (!G || E.locked) return false;
    for (const it of G.tray.items) if (inR(x, y, it, 1)) { press = { k: 'piece', kind: it.kind, key: it.key, x0: x, y0: y, moved: false }; drag = { kind: it.kind, key: it.key, x, y }; return true; }
    for (const s of G.slots) if (inR(x, y, s)) {
      if (s.f === 'h' || s.f === 'j') { if (active(s)) { press = { k: s.f, s }; return true; } return false; }
      if (!active(s)) return false;
      const key = val(s), fold = cfg.neg && (s.f === 'c' || s.f === 'd') && key && inR(x, y, foldOf(s));
      if (key) { press = { k: 'slot', s, key, fold, x0: x, y0: y, moved: false }; drag = { kind: kindOf(s), key, x, y, from: s, neg: neg(s) }; return true; }
      press = { k: 'empty', s }; return true;
    }
    return false;
  };
  E.move = (x, y) => { if (!press || !drag) return; if (!press.moved && Math.hypot(x - press.x0, y - press.y0) > 9) press.moved = true; drag.x = x; drag.y = y; };
  E.up = () => {
    const p = press, d = drag; press = drag = null; if (!p) return;
    if (p.k === 'h') { const L = cfg.rows[p.s.i].heads, r = rowOf(p.s); r.h = L[(L.indexOf(r.h) + 1) % L.length]; if (!needC(r.h)) { r.c = r.d = null; r.n = r.m = false; } mark(p.s); cb({ k: 'head', s: p.s }); return; }
    if (p.k === 'j') { const r = rowOf(p.s); r.j = r.j === 'or' ? 'an' : 'or'; mark(p.s); cb({ k: 'join', s: p.s }); return; }
    if (p.k === 'piece') { if (!p.moved) { E.put(p.kind, p.key); return; } const s = near(d.x, d.y - 34, p.kind); if (s) set(s, p.key); return; }
    if (p.k === 'empty') { E.pick(p.s); return; }
    if (p.k === 'slot') {
      const s = p.s;
      if (!p.moved) { if (p.fold) { const r = rowOf(s); if (s.f === 'c') r.n = !r.n; else r.m = !r.m; mark(s); cb({ k: 'neg', s }); } else { take(s); sel = { f: s.f, i: s.i }; } return; }   // 뺀 자리는 골라 둔 칸이 된다. 다음 조각이 바로 그 자리로
      const t = near(d.x, d.y - 34, kindOf(s));
      if (t && !(t.f === s.f && t.i === s.i)) { const n0 = neg(s); take(s); set(t, p.key); if (n0) { const r = rowOf(t); if (t.f === 'c') r.n = true; else if (t.f === 'd') r.m = true; } }
      else if (!t && !inR(d.x, d.y, G.sheet, 6)) take(s);
    }
  };
  E.cancel = () => { press = drag = null; };   // 멈춤이나 터치 취소는 누름이 아니다. 들고 있던 것을 제자리에 둔다
  E.busy = () => !!press;
  E.dragging = () => !!(drag && press && (press.k === 'piece' || press.moved));

  // ---- 그리기. v: t, lit(읽는 줄) litK(0~1), hit(줄마다 참·거짓·null), marks(줄마다 {c, d}), boxLit, q(물음표 줄)
  const dashed = (g, s, kind, text) => {
    g.save(); rbPath(g, kind, s.x, s.y + 2, s.w, s.h - 4); g.fillStyle = 'rgba(58,42,28,.07)'; g.fill(); g.setLineDash([5, 4]); g.strokeStyle = 'rgba(58,42,28,.5)'; g.lineWidth = 1.8; g.stroke(); g.setLineDash([]);
    g.fillStyle = 'rgba(58,42,28,.5)'; rbTxt(g, text, s.x + s.w / 2, s.y + s.h / 2, s.w - 16, 14, 10, RB_F, 1); g.restore();
  };
  const OX = (g, x, y, ok) => { g.save(); rbDot(g, x, y, 9, '#fff', null); g.lineWidth = 3.4; if (ok) { g.strokeStyle = '#2f9e5b'; g.beginPath(); g.arc(x, y, 5.4, 0, 6.3); g.stroke(); } else { g.strokeStyle = '#d9363e'; g.beginPath(); g.moveTo(x - 5, y - 5); g.lineTo(x + 5, y + 5); g.moveTo(x + 5, y - 5); g.lineTo(x - 5, y + 5); g.stroke(); } g.restore(); };
  E.draw = (g, v) => {
    if (!G) return; v = v || {}; const t = v.t || 0; E.t = t; const S = G.sheet;
    g.save();
    // 종이
    rbRound(g, S.x + 2, S.y + 4, S.w, S.h, 8); g.fillStyle = 'rgba(58,42,28,.32)'; g.fill();
    rbRound(g, S.x, S.y, S.w, S.h, 8); g.fillStyle = RB_PAPER; g.fill(); g.strokeStyle = RB_INK; g.lineWidth = 2.2; g.stroke();
    g.strokeStyle = 'rgba(79,159,201,.16)'; g.lineWidth = 1; for (let q = S.y + 22; q < S.y + S.h - 4; q += 14) { g.beginPath(); g.moveTo(S.x + 6, q); g.lineTo(S.x + S.w - 6, q); g.stroke(); }
    g.save(); g.translate(S.x + S.w / 2, S.y + 1); g.rotate(-0.03); g.fillStyle = 'rgba(255,226,110,.85)'; g.fillRect(-26, -6, 52, 13); g.strokeStyle = 'rgba(58,42,28,.4)'; g.lineWidth = 1; g.strokeRect(-26, -6, 52, 13); g.fillStyle = RB_INK; g.font = RB_F(11); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('명령서', 0, 1); g.restore();
    for (const R of G.rows) {
      const i = R.i, hit = v.hit ? v.hit[i] : undefined, lit = v.lit === i;
      if (lit) { g.fillStyle = 'rgba(255,225,60,.6)'; rbRound(g, G.x0 - 5, R.y - 2, (G.wi + 10) * clamp(v.litK === undefined ? 1 : v.litK, 0, 1), R.h + 4, 7); g.fill(); }
      else if (hit === true) { g.fillStyle = 'rgba(255,225,60,.26)'; rbRound(g, G.x0 - 5, R.y - 2, G.wi + 10, R.h + 4, 7); g.fill(); }
      g.globalAlpha = hit === false && !lit ? 0.5 : 1;
      for (const s of G.slots) if (s.i === i && s.f !== 'b') E.slotDraw(g, s, v);
      g.globalAlpha = 1;
      if (v.q && v.q[i]) { rbDot(g, G.x0 + 5, R.y + 6, 8, '#ffcf1a', RB_INK, 1.6); g.fillStyle = RB_INK; g.font = RB_F(13); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', G.x0 + 5, R.y + 7); }
      const mk = v.marks && v.marks[i]; if (mk) { for (const f of ['c', 'd']) { const s = E.slot(f, i); if (s && mk[f] !== null && mk[f] !== undefined) OX(g, s.x + s.w - 8, s.y + 8, mk[f]); } }
    }
    if (G.box) {
      const b = G.box; if (v.boxLit) { g.fillStyle = 'rgba(255,225,60,.5)'; rbRound(g, b.x - 5, b.y - 2, b.w + 10, b.h + 4, 7); g.fill(); }
      rbPath(g, 'a', b.x, b.y + 1, 54, b.h - 2); g.fillStyle = '#e9c98e'; g.fill(); g.strokeStyle = RB_INK; g.lineWidth = 2; g.stroke();
      rbIcon(g, 'a', 'bx', b.x + 27, b.y + 16, 9); g.fillStyle = RB_INK; g.font = RB_F(12); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('★묶음', b.x + 27, b.y + 34);
      for (const s of G.slots) if (s.f === 'b') E.slotDraw(g, s, v);
    }
    g.restore();
  };
  E.slotDraw = (g, s, v) => {
    const r = rowOf(s) || {}, key = val(s), t = v.t || 0, pa = pop[s.f + s.i] !== undefined ? (t - pop[s.f + s.i]) / 0.32 : 1, sc = !calm && pa >= 0 && pa < 1 ? 1 + 0.22 * Math.sin(pa * 3.1416) : 1;
    const hidden = drag && press && press.k === 'slot' && press.s === s && press.moved;
    if (s.f === 'h') {
      const can = active(s); rbRound(g, s.x + (can ? 0 : 1), s.y + 3 + (can ? 0 : 1), s.w, s.h - 6, 9); if (can) { g.fillStyle = 'rgba(58,42,28,.3)'; g.fill(); }
      rbRound(g, s.x, s.y + 2, s.w, s.h - 6, 9); g.fillStyle = can ? '#f5e3b0' : '#ebd9ad'; g.fill(); g.strokeStyle = RB_INK; g.lineWidth = can ? 2 : 1.6; g.stroke();
      g.fillStyle = RB_INK; rbTxt(g, RB_HEAD[r.h] || '', s.x + s.w / 2 - (can ? 3 : 0), s.y + s.h / 2 - 1, s.w - (can ? 18 : 8), 15, 10, RB_F, 2);
      if (can) { rbPoly(g, [[s.x + s.w - 9, s.y + 17], [s.x + s.w - 5, s.y + 22], [s.x + s.w - 13, s.y + 22]], RB_INK); rbPoly(g, [[s.x + s.w - 9, s.y + 31], [s.x + s.w - 5, s.y + 26], [s.x + s.w - 13, s.y + 26]], RB_INK); }
      return;
    }
    if (s.f === 'j') {
      const on = active(s); g.globalAlpha *= on ? 1 : 0.4; rbRound(g, s.x + 1, s.y + 5, s.w - 2, s.h - 10, 8); g.fillStyle = '#f5e3b0'; g.fill(); g.strokeStyle = RB_INK; g.lineWidth = 1.8; g.stroke(); g.fillStyle = RB_INK; rbTxt(g, r.j === 'or' ? '또는' : '그리고', s.x + s.w / 2, s.y + s.h / 2, s.w - 8, 14, 10, RB_F, 1); g.globalAlpha /= on ? 1 : 0.4; return;
    }
    if (s.f === 'a' && !cfg.rows[s.i].two || s.f === 'c' && !cfg.rows[s.i].two) {   // 한 줄 꼴에서 조건과 행동 사이의 화살표
      if (s.f === 'c') { const ax = s.x + s.w + 7, ay = s.y + s.h / 2; rbPoly(g, [[ax - 4, ay - 5], [ax + 4, ay], [ax - 4, ay + 5]], 'rgba(58,42,28,.75)'); }
    }
    const kind = kindOf(s);
    if (!active(s)) { if (s.f === 'c') dashed(g, s, 'c', r.h === 'al' ? '언제나' : '나머지'); else dashed(g, s, 'c', ''); return; }
    if (s.f === 'a' && cfg.rows[s.i].two) { const ax = s.x - 7, ay = s.y + s.h / 2; rbPoly(g, [[ax - 4, ay - 5], [ax + 4, ay], [ax - 4, ay + 5]], 'rgba(58,42,28,.75)'); }
    if (!key || hidden) {
      const q = selSlot(), on = q === s, next = !q && kind === 'r' && !E.locked && REPS[r.a] && E.target('r') === s, k = calm ? 0.7 : 0.55 + 0.45 * Math.sin(t * 5);
      if (on) { rbPath(g, kind, s.x, s.y + 2, s.w, s.h - 4); g.fillStyle = '#fff0a0'; g.fill(); }
      dashed(g, s, kind, kind === 'c' ? '조건' : kind === 'r' ? (r.a ? '한 번' : '몇 번') : '할 일');
      if (on || next) { g.save(); rbPath(g, kind, s.x, s.y + 2, s.w, s.h - 4); g.strokeStyle = on ? '#e59a00' : 'rgba(229,154,0,' + k * 0.8 + ')'; g.lineWidth = on ? 3.4 : 2.4; g.stroke(); g.restore(); }
      return;
    }
    const ng = neg(s);
    rbPiece(g, kind, key, s.x, s.y + 1, s.w, s.h - 2, { row: true, neg: ng, sc, pad: cfg.neg && kind === 'c' ? 36 : 0, hot: false });
    if (cfg.neg && kind === 'c') {   // 「반대」 단추: 누르면 「아닌」으로 켜진다(조각 색이 죽고 글이 「…안 쓴」으로)
      const w = 36, h = 26, x = s.x + s.w - w - 8, y = s.y + s.h / 2 - h / 2; rbRound(g, x + 1, y + 2, w, h, 9); g.fillStyle = 'rgba(58,42,28,.35)'; g.fill(); rbRound(g, x, y, w, h, 9); g.fillStyle = ng ? '#d9363e' : '#fff'; g.fill(); g.strokeStyle = RB_INK; g.lineWidth = 1.8; g.stroke();
      g.fillStyle = ng ? '#fff' : '#d9363e'; g.font = RB_F(14); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ng ? '아닌' : '반대', x + w / 2, y + h / 2 + 1);
    }
  };
  E.drawTray = (g, a, v) => {
    if (!G || a < 0.02) return; const T = G.tray; g.save(); g.globalAlpha = a; g.translate(0, (1 - a) * (T.h + 30));
    const ys = [...new Set(T.items.map(i => i.y))]; g.fillStyle = 'rgba(58,42,28,.2)'; for (const y of ys) { rbRound(g, T.x, y - 2, T.w, 48, 12); g.fill(); }
    for (const it of T.items) { const dn = press && press.k === 'piece' && press.key === it.key && press.kind === it.kind; g.globalAlpha = a * (dn && E.dragging() ? 0.3 : 1); rbPiece(g, it.kind, it.key, it.x, it.y, it.w, it.h, { sc: dn && !E.dragging() ? 1.07 : 1 }); }
    g.restore();
  };
  E.drawDrag = g => {
    if (!drag || !E.dragging()) return; const s = near(drag.x, drag.y - 34, drag.kind);
    if (s) { rbPath(g, kindOf(s), s.x, s.y + 1, s.w, s.h - 2); g.strokeStyle = '#ffcf1a'; g.lineWidth = 4; g.stroke(); }
    const w = 62, h = 48; rbPiece(g, drag.kind, drag.key, drag.x - w / 2, drag.y - 34 - h / 2, w, h, { sc: 1.1, neg: drag.neg });
  };
  return E;
}

// ---- 한 부스: 연습 줄이 살아 있고, 줄 열기를 누르면 진짜 줄이 온다
const rbGS = () => ({ wet: 0, candy: 0, balloon: 0, coat: 0, hold: null, enter: 0, ring: 0, look: undefined, v: 0, calmed: 0, done: 0, bow: 0, hop: 0, squash: 0, shake: 0, cheer: 0, leave: 0 });   // 손님 한 명이 겪은 일
const rbRS = fing => ({ door: 0, hold: null, sp: 0, sc: 0, fing: fing | 0, nose: 0, smoke: 0 });   // 로봇이 그 손님에게 하는 동안의 상태
const rbFeat = cfg => { const has = (...a) => a.some(k => cfg.iff.includes(k)); return { pat: has('st', 'do', 'sa'), tall: has('ta'), item: has('um'), snack: has('tt', 'bu') }; };
const rbEase = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
// 한 손님의 한 일을 장면 순서로 옮긴다. 줄을 읽는 장면과 행동 장면이 번갈아 온다(반만 찬 줄은 건너뛰고 물음표)
function rbScript(res, P) {
  const st = [], q = {};
  res.trace.forEach(T => {
    if (T.hit === null) { q[T.row] = 1; return; }
    st.push({ k: 'read', row: T.row, hit: T.hit, c: T.c, d: T.d, w: 1 });
    if (T.hit) for (const a of T.acts) st.push({ k: 'act', a, row: T.row, w: a === 'bx' ? 0.8 : 1.4, box: !!(P.rows[T.row] && P.rows[T.row].a === 'bx'), n: T.n });
  });
  return { st, q };
}
// 로봇이 행동 하나를 하는 동안(k 0~1)의 몸짓. rp(로봇)와 gs(손님)를 고친다. 끝난 뒤 남는 것은 gs에 쌓는다
function rbActFrame(a, k, e, rp, g) {
  const gs = e.gs, rs = e.rs, sn = Math.sin(k * 3.1416), m = Math.max;
  switch (a) {
    case 'hi': rp.bow = sn; gs.bow = Math.sin(clamp((k - 0.2) / 0.8, 0, 1) * 3.1416); break;
    case 'op': rp.door = m(rs.door, rbEase(k * 3)); gs.enter = m(gs.enter, rbEase((k - 0.3) / 0.7)); break;
    case 'sl': rp.door = 1 - rbEase(k * 4); rp.shake = k > 0.2 && k < 0.6 ? 1.6 : 0; gs.squash = k > 0.25 && k < 0.7 ? 1 : 0; break;
    case 'wa': rp.arm = rbEase(k * 3); if (!rs.hold) rp.hold = { k: 'gun' }; gs.wet = m(gs.wet, rbEase((k - 0.4) / 0.4)); if (k > 0.5) gs.look = 5; break;
    case 'ca': rp.arm = 0.6 * sn + 0.3; if (!rs.hold) rp.hold = { k: 'candy' }; gs.candy = m(gs.candy, rbEase((k - 0.6) / 0.3)); break;
    case 'ba': rp.arm = 0.5 * sn + 0.2; gs.balloon = m(gs.balloon, rbEase((k - 0.25) / 0.55)); gs.hop = 0.5 * sn; break;
    case 'ph': rp.arm2 = 0; rp.brow = k > 0.3 && k < 0.6 ? 1 : 0; gs.v = k > 0.45 ? 1 : gs.v; if (k > 0.45) gs.look = 7; break;
    case 'bo': rp.pop = Math.sin(clamp(k * 1.6, 0, 1) * 3.1416); rp.brow = 1; gs.hop = Math.sin(clamp((k - 0.2) * 1.6, 0, 1) * 3.1416); gs.look = g && g.scared ? 6 : 7; gs.shake = g && g.scared ? 1.4 : 0; break;
    case 'hu': rp.arm = rbEase(k * 2.4); rp.arm2 = rbEase(k * 2.4); gs.calmed = 1; gs.look = 7; break;
    case 'co': rp.arm = 0.5 * sn; gs.coat = m(gs.coat, rbEase(k * 1.5)); break;
    case 'sp': rp.arm = 0.15 * sn; break;
    case 'sc': rp.arm = 0.25 * sn; break;
    case 'gi': rp.arm = rbEase(k * 2.2); if (k > 0.6 && !gs.hold) { gs.hold = rs.hold ? Object.assign({}, rs.hold) : { k: 'stick' }; rs.hold = null; } break;
    case 'be': rp.arm = 0.4; rp.hold = { k: 'bell', ring: sn }; gs.cheer = k > 0.3 ? 1 : 0; gs.hop = k > 0.3 ? sn : 0; gs.look = 7; break;
    case 'pl': case 'ze': rp.brow = 0; break;
    case 'bx': rp.door = m(rs.door, 0); rp.brow = -0.5 * sn; break;
  }
}
// 한 단계가 끝나는 순간 남는 것
function rbActDone(a, e, g) {
  const rs = e.rs;
  if (a === 'op') rs.door = 1; else if (a === 'sl') rs.door = 0;
  else if (a === 'sp') { rs.sp++; rs.hold = { k: 'cotton', n: rs.sp }; }
  else if (a === 'sc') { rs.sc++; rs.hold = { k: 'cup', fill: rs.sc, cap: g.cup || 3, over: rs.sc > (g.cup || 3) }; }
  else if (a === 'pl') rs.fing = Math.min(9, rs.fing + 1); else if (a === 'ze') rs.fing = 0;
}

function rbBoothGame(arg) {
  const book = rbBook(), no = clamp(arg | 0, 0, RB_BOOTHS.length - 1), B = RB_BOOTHS[no], cfg = rbCfg(B), owner = CAST[B.who], feat = rbFeat(cfg), miss = B.miss | 0;
  const P = rbPack(book.prog[no], cfg) || (B.pre ? rbPack(B.pre, cfg) : null) || rbBlank(cfg);
  let t = 0, phase = 'edit', phaseT = 0, runs = 0, fails = 0, eng = null, toast = null, popAt = -9, btnPulse = -9, ff = false, noseNext = false, firstNose = false, note = null, noteShown = false, press = null, fin = null;
  let LY = null, lead = null, taught = false, ffUsed = save.get('robotff') === '1', trayOff = 0, fx = [], whyLine = null, whyAt = -9, lastWhy = '', closeT = -1, winInfo = null, pad = null, sig0 = '', loops = 0, hintNote = false, missed = [], tried = {}, triedOnce = save.get('robottry') === '1', flipOnce = save.get('robotflip') === '1';   // missed·tried: 5번의 가만히 서 있는 판(틀렸던 손님, 눌러 본 손님)
 
  const PSEED = B.show ? 5 : no === 1 ? 2 : 7, okMercy = () => { const m = mercyAt('robot'); return m[0] === no ? m[1] : 0; };
  const sig = () => JSON.stringify(P);
  const E = rbEditor(cfg, P, info => {
    popAt = t; const s = info.s; whyLine = null; if (!flipOnce && P.rows.some(r => r.n || r.m) && info.k !== 'load') { flipOnce = true; save.set('robotflip', '1'); }
    if (info.k !== 'load' || true) { book.prog[no] = rbClone(P); rbSaveBook(book); }
    if (phase === 'edit') restartPrac();
    if (s && LY) spark(s.x + s.w / 2, s.y + s.h / 2, '#ffe9a8', 6, 70, 0.45);
    beep(info.k === 'take' ? 420 : 620, 0.07, 'triangle', 0.05, 1.3); buzz(8);
  });
  // ---- 작은 반짝임
  function spark(x, y, c, n, sp, life) { if (calm) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = (0.4 + Math.random()) * (sp || 60); fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, t: 0, m: life || 0.6, r: 2 + Math.random() * 2.5, c }); } if (fx.length > 120) fx.splice(0, fx.length - 120); }
  const seat = () => book.s[no] & 1;
  // ---- 줄과 엔진
  const pracLine = () => { const L = rbLine(no, PSEED, true); return lead ? [...lead.guests, ...L] : L; };
  const baseMem = () => lead ? { n: lead.mem.n, prev: lead.mem.prev, k: lead.mem.k } : rbMem();
  const hasRow = () => P.rows.some(r => r.a && (r.h === 'al' || r.h === 'el' || r.c));   // 완성된 줄이 하나라도 있나
  function newEng(kind, guests, at) {
    return { kind, guests, i: at | 0, ph: 'come', pt: 0, mem: kind === 'real' ? rbMem() : baseMem(), snap: [], badI: -1, slide: 1, cd: cdOf(kind, at | 0), res: null, st: [], si: 0, sk: 0, unit: 0.15, gs: rbGS(), rs: rbRS(0), rp: {}, wrong: 0, served: 0, lit: -1, litK: 0, hit: {}, marks: {}, q: {}, boxLit: false, stopD: 0.6, waiting: false, waterRun: 0, hugRun: 0, gapT: 0, bad: null, clean: true };
  }
  const beatOf = e => e.kind === 'real' ? rbPace(no, e.i) : e.kind === 'probe' ? 3 : 1;
  const cdOf = (kind, i) => B.nose && kind === 'real' ? 0.3 : 0.2 * (kind === 'real' ? rbPace(no, i) / 1.2 : 0.8);
  const still = () => !!B.show && phase === 'edit';   // 알아내는 부스(5번)는 짜는 동안 손님이 안 움직인다. 줄을 열어야 들어온다
  // 짜는 동안 손님은 서서 기다린다(ph 'wait'). 누른 손님 한 명만 천천히 해 보고, 그다음 손님이 앞에 서서 또 기다린다. 틀린 손님이 있으면 그 손님부터(11번은 견줄 앞사람부터)
  function restartPrac(at) {
    tried = {}; const L = pracLine(), i = at !== undefined ? at : lead ? Math.max(0, lead.guests.length - (no === 10 ? 2 : 1)) : 0;
    eng = newEng('prac', L, i); eng.clean = true; eng.ph = 'wait'; eng.slide = 0; upTo(eng, i); eng.rs = rbRS(eng.mem.n);
  }
  const upTo = (e, j) => { for (let k = 0; k < j; k++) rbServe(P, e.guests[k], e.mem, !!(B.nose && e.guests[k].scared), no); };
  function probe(j) {
    const L = eng.guests, e = newEng('probe', L, j); e.mem = baseMem(); e.cd = 0.25; e.slide = 0.6;
    upTo(e, j); e.clean = eng.clean; e.wrong = eng.wrong; e.served = eng.served; whyLine = null;
    if (!triedOnce) { triedOnce = true; save.set('robottry', '1'); }
    eng = e;
  }
  function readGuest() {
    const e = eng, g = e.guests[e.i], auto = e.kind !== 'real', nose = auto ? !!(B.nose && g.scared) : noseNext;
    if (!auto) { noseNext = false; e.late = g.scared && !nose; if (g.scared) firstNose = false; }
    e.rs = rbRS(e.mem.n); e.gs = rbGS(); if (nose && auto) e.rs.nose = 1; e.hit = {}; e.marks = {}; e.lit = -1; e.boxLit = false;
    e.snap[e.i] = { n: e.mem.n, prev: e.mem.prev, k: e.mem.k };
    e.res = rbServe(P, g, e.mem, nose, no);
    const S = rbScript(e.res, P); e.st = S.st; e.q = S.q; e.si = 0; e.sk = 0;
    const U = S.st.reduce((a, s) => a + s.w, 0) || 1, D = beatOf(e), avail = D - e.cd - 0.12 - (B.nose && e.kind === 'real' ? 0.25 : 0);
    e.unit = e.kind === 'probe' ? 0.55 : clamp(avail / U, 0.07, B.nose ? 0.25 : 0.3); e.ph = 'steps'; startStep();
    if (e.res.loop) e.rs.smoke = 1;
  }
  function startStep() { const e = eng, s = e.st[e.si]; if (!s) return; e.lit = s.row; e.litK = 0; e.boxLit = s.k === 'act' && s.box; }
  function stepDone() {
    const e = eng, s = e.st[e.si], g = e.guests[e.i]; if (!s) return;
    if (s.k === 'read') { e.hit[s.row] = s.hit; e.marks[s.row] = { c: s.c, d: s.d }; } else rbActDone(s.a, e, g);
    e.si++; e.sk = 0; if (e.si < e.st.length) startStep(); else { e.lit = -1; e.boxLit = false; endGuest(); }
  }
  function endGuest() {
    const e = eng, g = e.guests[e.i], R = e.res, real = e.kind === 'real';
    e.served++; oopsSeen(R.oops);
    const wantsW = R.want.indexOf('wa') >= 0;
    if ((no === 1 || no === 2) && R.acts.indexOf('wa') >= 0 && !wantsW) { if (++e.waterRun >= 3) oopsSeen(['flood']); } else e.waterRun = 0;
    if (no === 5 && !g.scared && R.acts.indexOf('hu') >= 0) { if (++e.hugRun >= 3) oopsSeen(['hug']); }
    if (R.ok) { e.gs.hop = 0; e.gs.done = 1; if (e.gs.look === undefined) e.gs.look = 7; e.ph = 'leave'; e.pt = 0; return; }
    e.wrong++; e.clean = false; if (real && B.show && !missed.includes(g.id)) missed.push(g.id);
    if (!hasRow()) {   // 완성된 줄이 없으면 까닭도 붉은 테도 없다. 손님은 멀뚱히 로봇을 보다 지나간다
      if (real) { e.ph = 'stop'; e.pt = 0; e.stopD = 0.35; } else { e.ph = 'leave'; e.pt = 0; }
      if (real && e.wrong >= 3) closeT = 0; return;
    }
    e.gs.ring = 1; e.gs.look = 5;
    if (real && !e.bad) {   // 틀린 손님과 그 앞의 손님들(10번은 줄의 처음부터, 11번은 바로 앞사람)을 함께 연습 줄 앞에 세운다
      e.bad = g; const st = no === 9 ? 0 : no === 10 ? Math.max(0, e.i - 1) : e.i, m = e.snap[st] || { n: 0, prev: null, k: 0 };
      e.lead = { guests: e.guests.slice(st, e.i + 1), mem: { n: 0, prev: m.prev, k: no === 9 ? 0 : m.k } };   // 손가락 수는 틀린 명령이 만든 값이라 이어받지 않는다. 이어받으면 맞게 고쳐도 틀렸다고 한다
    }
    const txt = rbWhyText(no, g, R.why); whyLine = { text: txt, guest: g.id, t: 0 }; whyAt = t; lastWhy = txt;
    e.ph = 'stop'; e.pt = 0; e.stopD = real ? 0.9 : 0.55; shake(real ? 3 : 0); if (real) { buzz(40); beep(190, 0.16, 'sawtooth', 0.04, 0.6); }
    if (real && e.wrong >= 3) { closeT = 0; }
  }
  function engUpdate(dt) {
    const e = eng; if (!e) return; const mul = e.kind === 'real' && ff && !B.nose ? 2 : 1; dt *= mul;
    const g = e.guests[e.i];
    e.rs.nose = Math.max(0, e.rs.nose - dt * 3);
    if (e.ph === 'wait') return;
    if (e.ph === 'gap') { e.gapT += dt; if (e.gapT > 0.7) { loops++; restartPrac(0); } return; }
    if (e.ph === 'come') { e.pt += dt; e.slide = Math.max(0, 1 - e.pt / e.cd); if (e.pt >= e.cd) { e.slide = 0; e.ph = e.kind === 'prac' ? 'wait' : 'hold'; e.pt = 0; } return; }
    if (e.ph === 'hold') {
      e.pt += dt;
      if (e.kind === 'real' && B.nose) {
        const need = firstNose && g.scared;
        if (need && !noseNext) { e.waiting = true; return; }
        if (need && e.waiting) { e.waiting = false; e.pt = 0.12; }
        if (!need && e.pt < (g.scared && !noseNext ? 0.95 : 0.25)) return;   // 떠는 손님은 맨 앞에서 1초쯤 기다려 준다. 누르면 바로 읽는다
        if (need && e.pt < 0.3) return;
      }
      readGuest(); return;
    }
    if (e.ph === 'steps') {
      const s = e.st[e.si]; if (!s) { e.lit = -1; endGuest(); return; }
      e.sk += dt; const d = e.unit * s.w; e.litK = s.k === 'read' ? Math.min(1, e.sk / d) : 1;
      if (e.sk >= d) stepDone(); return;
    }
    if (e.ph === 'stop') { e.pt += dt; if (e.pt >= e.stopD) { if (closeT >= 0) { e.ph = 'shut'; e.pt = 0; } else { e.ph = 'leave'; e.pt = 0; } } return; }
    if (e.ph === 'shut') { e.pt += dt; closeT = e.pt; if (e.pt > 0.9) { finishRun(true); } return; }
    if (e.ph === 'leave') {
      e.pt += dt; const ld = 0.14; e.gs.leave = Math.min(1, e.pt / ld);
      if (e.pt >= ld) {
        e.i++;
        if (e.i >= e.guests.length) {
          if (e.kind === 'real') { finishRun(false); return; }
          { if (e.clean && !hintNote && !noteShown && !E.empty()) maybeNote(); e.ph = 'gap'; e.gapT = 0; e.i = e.guests.length - 1; e.gs.leave = 1; return; }
        }
        if (e.kind === 'probe') e.kind = 'prac';
        e.ph = 'come'; e.pt = 0; e.slide = 1; e.cd = cdOf(e.kind, e.i); e.gs = rbGS(); e.rs = rbRS(e.mem.n); e.lit = -1; e.hit = {}; e.marks = {}; e.q = {}; e.boxLit = false;
      }
    }
  }
  function maybeNote() {   // 연습은 다섯뿐이라 다 맞아도 진짜 줄에서는 틀릴 수 있다
    hintNote = true; let real = true; try { real = rbRun(no, P, 5, g => g.scared).ok; } catch (x) {}
    if (!real) { note = { t: 0, ttl: 6, text: '연습은 다섯 명뿐. 진짜 줄에는 우리 반이 다 온다' }; noteShown = true; }
  }
  function oopsSeen(ids) {
    for (const id of ids) { const i = RB_OOPS.findIndex(o => o.id === id); if (i < 0 || (book.oops >> i & 1)) continue; book.oops |= 1 << i; rbSaveBook(book); toast = { text: '난리 수첩: ' + RB_OOPS[i].name, t: 0, ttl: 3.2 }; beep(330, 0.14, 'square', 0.05, 1.5); buzz([20, 40, 20]); }
  }
  // ---- 줄 열기, 고치기, 이기고 지기
  function release() {
    if (phase !== 'edit') return;
    book.prog[no] = rbClone(P); rbSaveBook(book);
    phase = 'run'; phaseT = 0; runs++; noseNext = false; ff = false; closeT = -1; whyLine = null; firstNose = B.nose && !(book.s[5] & 1);
    const line = rbLine(no, Math.floor(Math.random() * 9000) + 1, false); eng = newEng('real', line, 0); buzz(30); beep(440, 0.12, 'triangle', 0.06, 1.6);
    try { if (rbRun(no, P, 1, g => g.scared).oops.includes('blank')) oopsSeen(['blank']); } catch (x) {}
  }
  function fix() {
    if (eng && eng.lead) lead = eng.lead;
    phase = 'edit'; phaseT = 0; toast = toast && toast.kind === 'fail' ? null : toast; fin = null; whyLine = null; closeT = -1; ff = false; noseNext = false; hintNote = false; restartPrac();
  }
  function finishRun(closed) { if (closed || eng.wrong > miss) failNow(); else winNow(); }
  function failNow() {
    phase = 'fail'; phaseT = 0; fails++; shake(6); buzz(60); beep(180, 0.2, 'sawtooth', 0.05, 0.5);
    const open = mercy('robot', no), k = okMercy(), right = B.nose && rbRight(no, P);
    let hint = right && B.hand ? B.hand : k >= 2 && B.hint ? B.hint : '';
    fin = { text: lastWhy || '문을 닫았다.', hint, open: open && no < RB_BOOTHS.length - 1, who: owner.name, guest: eng && eng.bad ? eng.bad.id : -1 }; toast = null;
  }
  function winNow() {
    const used = rbSize(P), same = taught && sig() === JSON.stringify(rbPack(B.ans, cfg)), once = !same && runs === 1, short = !same && used <= B.par, w = eng.wrong;
    book.s[no] |= 1 | (once ? 2 : 0) | (short ? 4 : 0); rbSaveBook(book);   // 성공은 그 순간 저장
    winInfo = { used, once, short, wrong: w }; phase = 'win'; phaseT = 0; buzz([25, 60, 25]);
    for (let i = 0; i < 26; i++) fx.push({ x: LY ? LY.S.x + LY.S.w * (0.2 + 0.6 * Math.random()) : 180, y: LY ? LY.S.y + 30 : 100, vx: (Math.random() - 0.5) * 200, vy: -Math.random() * 120, t: 0, m: 1.4, r: 3 + Math.random() * 3, c: ['#ffd23e', '#ff7aa8', '#6fd0ff', '#8be28b'][i % 4] });
    beep(660, 0.12, 'triangle', 0.07, 1.5); setTimeout(() => beep(880, 0.2, 'triangle', 0.07, 1.4), 120);
  }
  function afterWin() {
    const w = winInfo;
    if (no === RB_BOOTHS.length - 1 && !book.end) { setTimeout(() => { if (state === 'play') start('robot', 12); }, 0); return; }   // 12번을 이기면 바로 마지막 장면
    end(B.name + ', 성공!', { win: 1, big: B.lines + '명', say: owner.name + ': ' + B.win, stars: [1, w.once, w.short], tags: ['성공', '한 번에', '조각 ' + w.used + '/' + B.par], next: no + 1 < RB_BOOTHS.length ? no + 1 : -1, go: '다음 부스로', redo: '이 부스 다시', also: no === RB_BOOTHS.length - 1 ? ['마지막 장면 다시', 12] : null });
  }
  function teach() { taught = true; E.load(rbPack(B.ans, cfg)); if (LY) spark(LY.btn.x + 40, LY.btn.y, '#ffe9a8', 10, 90, 0.7); }
  restartPrac();
  if (B.show === undefined) B.show = false;

  // ---- 배치(CSS 픽셀). 위에서 부탁 → 줄과 로봇 → 명령서 → 조각 → 줄 열기
  function lay() {
    const Wc = innerWidth, Hc = innerHeight, land = Wc >= 560 && Wc > Hc * 1.15, edge = 8, Y = { Wc, Hc, land };
    const colW = land ? Math.min(440, Wc * 0.5) : Math.min(Wc - edge * 2, 424), m = E.measure(colW), BTN = 50;
    if (land) {
      const rx = Wc - 66 - colW, leftW = rx - edge * 2, h0 = m.sh + 4 + m.th, sy = Math.max(2, Math.min((Hc - h0) / 2, Hc - 6 - h0 + 2));
      Y.bar = { x: edge, y: 8, w: leftW, h: 48 }; Y.btn = { x: edge, y: Hc - 8 - BTN, w: leftW, h: BTN }; Y.S = { x: 0, y: 60, w: rx - edge, h: Hc - 60 - BTN - 14 };
      E.place(rx, sy, colW, rx, sy + m.sh + 4, colW); Y.sheetY = sy;
    } else {
      Y.bar = { x: edge, y: 8, w: Wc - edge - 72, h: 48 }; const bx = (Wc - colW) / 2; Y.btn = { x: bx, y: Hc - 8 - BTN, w: colW, h: BTN };
      const ty = Y.btn.y - 6 - m.th, sy = ty - 6 - m.sh, top = Y.bar.y + Y.bar.h + 4, sh = Math.min(sy - 6 - top, 1200);
      Y.S = { x: 0, y: top, w: Wc, h: sh }; E.place(bx, sy, colW, bx, ty, colW);
    }
    Y.teach = !seat() && okMercy() >= 3 && phase === 'edit' ? { x: Y.btn.x, y: Y.btn.y, w: Y.btn.w * 0.36, h: BTN } : null;
    if (Y.teach) Y.go = { x: Y.btn.x + Y.btn.w * 0.38, y: Y.btn.y, w: Y.btn.w * 0.62, h: BTN }; else Y.go = Y.btn;
    Y.G = E.geo(); return Y;
  }
  const geom = rbGeom, showHint = () => phase === 'run' && !B.nose && !ffUsed && eng && eng.kind === 'real' && eng.i < 2;   // 진짜 줄 첫 두 손님 동안 작게 알린다. 한 번이라도 써 봤으면 안 나온다
  const guestX = (e, G, j) => G.front - (j - e.i + e.slide) * G.gap;
  // ---- 입력
  const inR = (x, y, r, m) => r && x >= r.x - (m || 0) && x <= r.x + r.w + (m || 0) && y >= r.y - (m || 0) && y <= r.y + r.h + (m || 0);
  function down0(x, y) {
    x *= scale; y *= scale; LY = lay(); pad = { x, y };
    if (phase === 'fail') { fix(); press = null; return; }
    if (phase === 'win') return;
    if (LY.teach && inR(x, y, LY.teach, 3)) { press = { k: 'teach' }; return; }
    if (inR(x, y, LY.go, 3)) { if ((phase === 'run' && phaseT < 0.35)) return; press = { k: 'btn', ph: phase }; return; }
    if (phase === 'edit') {
      if (E.down(x, y)) { press = { k: 'edit' }; return; }
      if (still()) { const q = board(LY.S).kids.find(k => inR(x, y, k)); if (q) press = { k: 'try', id: q.id }; return; }
      if (inR(x, y, LY.S) && eng) { const G = geom(LY.S), e = eng; for (let j = e.i; j < Math.min(e.guests.length, e.i + 6); j++) { const gx = guestX(e, G, j); if (Math.abs(x - gx) < 24 * G.gsc + 4 && y > LY.S.y + 16) { press = { k: 'probe', j }; return; } } }
      return;
    }
    if (phase === 'run') {
      const G = geom(LY.S);
      if (B.nose && Math.hypot(x - G.nx, y - G.ny) <= 60) { press = { k: 'nose' }; return; }
      if (!B.nose) { ff = true; press = { k: 'ff' }; }
    }
  }
  function move0(x, y) { if (!LY) return; x *= scale; y *= scale; if (press && press.k === 'edit') E.move(x, y); }
  function up0() {
    const p = press; press = null; ff = false; if (!p) { E.up(); return; }
    if (p.k === 'edit') { E.up(); return; }
    if (p.k === 'btn') { if (phase === 'edit' && p.ph === 'edit') release(); else if (phase === 'run' && p.ph === 'run') fix(); return; }
    if (p.k === 'teach') { teach(); return; }
    if (p.k === 'try') { if (still() && hasRow()) { const R = rbServe(P, { id: p.id, scared: false, cup: 0 }, rbMem(), false, no); tried[p.id] = { a: R.acts, ok: R.ok }; buzz(8); beep(520, 0.07, 'triangle', 0.05, 1.3); } return; }
    if (p.k === 'probe') { if (eng && (eng.kind === 'prac' || eng.kind === 'probe')) probe(p.j); return; }
    if (p.k === 'nose' && phase === 'run') { if (!(eng && eng.late && (eng.ph === 'steps' || eng.ph === 'stop'))) noseNext = true;   // 떠는 손님에게 늦게 누른 것은 다음 손님에게 넘기지 않는다
       if (eng) eng.rs.nose = Math.max(eng.rs.nose, 0.6); spark(geom(LY.S).nx, geom(LY.S).ny, '#ffd23e', 7, 60, 0.5); buzz(12); beep(700, 0.08, 'triangle', 0.05, 1.2); }
  }
  // 멈춤이나 터치 취소는 누름이 아니다. 들고 있던 것을 제자리에 내려놓기만 한다
  function drop0() { press = null; ff = false; E.cancel(); }
  // ---- 한 걸음
  function update(dt) {
    t += dt; phaseT += dt; LY = lay(); hud(' ', ' ');
    for (const p of fx) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 240 * dt; } fx = fx.filter(p => p.t < p.m);
    if (toast) { toast.t += dt; if (toast.t > toast.ttl) toast = null; }
    if (note) { note.t += dt; if (note.t > note.ttl) note = null; }
    if (whyLine) { whyLine.t += dt; if (phase === 'edit') whyLine.t = Math.min(whyLine.t, 2.8); else if (whyLine.t > 2.8 && phase !== 'fail') whyLine = null; }
    const hide = phase === 'edit' ? 0 : 1; trayOff += (hide - trayOff) * Math.min(1, dt * 9);
    E.locked = phase !== 'edit'; if (ff && phase === 'run' && !ffUsed) { ffUsed = true; save.set('robotff', '1'); }
    if (phase === 'run' || phase === 'edit' && !still()) engUpdate(dt);
    if (phase === 'fail' && phaseT > (fin && fin.hint ? 4 : 3)) fix();
    if (phase === 'win' && phaseT > 1.7) { phase = 'done'; afterWin(); }
  }

  // ---- 그리기
  function pose() {   // 이 걸음의 로봇·손님 몸짓
    const e = eng; if (!e) return; const rp = {}, gs = e.gs; gs.bow = gs.hop = gs.squash = gs.shake = gs.cheer = 0;
    if (e.ph === 'steps') { const s = e.st[e.si]; if (s && s.k === 'act') rbActFrame(s.a, clamp(e.sk / (e.unit * s.w), 0, 1), e, rp, e.guests[e.i]); }
    else if (e.ph === 'leave' && gs.done && !calm) gs.hop = 0.7 * Math.sin(clamp(e.pt / 0.14, 0, 1) * 3.1416);
    else if (e.ph === 'stop' || e.ph === 'shut') { gs.shake = calm ? 0 : 1.6; rp.brow = -1; }
    e.rp = rp;
  }
  function rbBlock(g, s, x, y, w, h, px, min, ff, col) {   // 칸에 맞는 가장 큰 글자로 왼쪽 정렬
    ff = ff || RB_G; let f = px, L; g.textAlign = 'left'; g.textBaseline = 'middle';
    for (; f >= min; f--) { g.font = ff(f); L = rbWrap(g, s, w); if (L.length * f * 1.16 <= h) break; }
    const lh = f * 1.16, y0 = y + h / 2 - (L.length - 1) * lh / 2; g.fillStyle = col || RB_INK; L.forEach((l, i) => g.fillText(l, x, y0 + i * lh));
  }
  function drawBar(g) { rbBar(g, LY, B.ask, owner); }   // 부탁은 늘 보인다. 까닭은 무대 위쪽 띠(drawWhy)로 뜬다
  function drawWhy(g, S) {
    const w = whyLine; if (!w || phase === 'edit' && !eng) return; const a = Math.min(1, w.t * 6, (3.2 - w.t) * 3), x = S.x + 6, y = S.y + 30, ww = S.w - 12, h = 26;
    g.save(); g.globalAlpha = Math.max(0, a); rbRound(g, x, y, ww, h, 9); g.fillStyle = '#fff1ea'; g.fill(); g.strokeStyle = '#d9363e'; g.lineWidth = 2.4; g.stroke();
    g.save(); rbDot(g, x + 15, y + h / 2, 11, '#ffd9d2', RB_INK, 1.2); g.clip(); castHead(g, CAST[w.guest], x + 15, y + h / 2 + 3, 0.42, 5); g.restore();
    g.fillStyle = RB_INK; g.textBaseline = 'middle'; g.textAlign = 'left'; let f = 16; do g.font = RB_G(f); while (g.measureText(w.text).width > ww - 40 && --f > 10); g.fillText(w.text, x + 32, y + h / 2 + 1, ww - 38); g.restore();
  }
  function drawQueue(g, Y) {
    const S = Y.S, G = geom(S), e = eng; if (!e) return;
    for (let j = Math.min(e.guests.length - 1, e.i + 5); j >= e.i; j--) {
      const x = guestX(e, G, j); if (x < -50 || e.ph === 'gap' && j === e.i && e.gs.leave >= 1) continue;
      const g0 = e.guests[j], c = CAST[g0.id], front = j === e.i, gs = front ? e.gs : null;
      const enter = front ? gs.enter : 0, dx = enter * (G.rx - 6 * G.rs - x), o = { feat, t, scared: g0.scared && !(gs && gs.calmed), id: j };
      if (front) Object.assign(o, { look: gs.look, bow: gs.bow, hop: gs.hop, wet: gs.wet, candy: gs.candy, balloon: gs.balloon, coat: gs.coat, hold: gs.hold, v: gs.v, cheer: gs.cheer, squash: gs.squash, shake: gs.shake, ring: gs.ring, dx, alpha: (1 - Math.pow(enter, 2)) * (1 - gs.leave) });
      rbGuest(g, c, x, G.gy + (front ? gs.leave * 6 : 0), G.gsc, o);
    }
  }
  function drawActFx(g, Y) {
    const e = eng; if (!e) return; const G = geom(Y.S), x0 = guestX(e, G, e.i); rbActFx(g, e, G, x0 + e.gs.enter * (G.rx - 6 * G.rs - x0));
  }
  // 5번의 판: 바란 것끼리 나눠 세운다. 연습 손님 일곱에, 진짜 줄에서 틀렸던 손님이 더해진다(빨간 테). 누르면 지금 명령이 그 아이에게 무엇을 주는지 발밑에 붙는다
  function board(S) {
    const ids = [...new Set([...rbLine(no, PSEED, true).map(q => q.id), ...missed])], gr = {}, rows = [], per = S.w > 480 ? 7 : 6, kids = [], top = S.y + 4, H = S.h - 8;
    for (const id of ids) { const a = rbWant(no, { id, scared: false, cup: 0 }, 0, null)[0]; (gr[a] = gr[a] || []).push(id); }
    const ks = B.dos.filter(a => gr[a]); for (const a of ks) for (let i = 0; i < gr[a].length; i += per) rows.push({ a, ids: gr[a].slice(i, i + per), first: !i, last: i + per >= gr[a].length });
    const LH = 26, GAP = 6, rh = (H - ks.length * LH - (ks.length - 1) * GAP) / rows.length, most = Math.max(...rows.map(r => r.ids.length)), s = Math.min(1.9, (rh - 12) / 86, (S.w - 24) / most / 46), panels = []; let y = top;
    for (const r of rows) {
      if (r.first) { panels.push({ a: r.a, y, h: LH }); y += LH; } const w = Math.min((S.w - 24) / r.ids.length, 46 * s * 1.5), x0 = S.x + (S.w - w * r.ids.length) / 2;
      r.ids.forEach((id, i) => kids.push({ id, x: x0 + i * w, y, w, h: rh, s, gy: y + rh - 8 })); y += rh; panels[panels.length - 1].h += rh; if (r.last) y += GAP;
    }
    return { panels, kids };
  }
  function drawBoard(g) {
    const S = LY.S, D = board(S);
    for (const q of D.panels) {
      const x = S.x + 6, w = S.w - 12; rbRound(g, x + 1.5, q.y + 3, w, q.h, 12); g.fillStyle = 'rgba(58,42,28,.25)'; g.fill(); rbRound(g, x, q.y, w, q.h, 12); g.fillStyle = q.a === 'ba' ? '#ffe9e4' : '#fff3d6'; g.fill(); g.strokeStyle = RB_INK; g.lineWidth = 2; g.stroke();
      rbIcon(g, 'a', q.a, x + 20, q.y + 15, 8.5); g.fillStyle = RB_INK; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = RB_F(16); g.fillText(q.a === 'ba' ? '풍선을 바란 아이' : '사탕을 바란 아이', x + 36, q.y + 16);
    }
    for (const k of D.kids) {
      const r = tried[k.id], cx0 = k.x + k.w / 2; rbGuest(g, CAST[k.id], cx0, k.gy, k.s, { feat, t: 0, id: k.id, ring: missed.includes(k.id) ? 1 : 0 });
      if (!r) continue; const n = Math.max(1, r.a.length), bw = n * 20 + 8, x = cx0 - bw / 2, y = k.gy - 17; rbRound(g, x, y, bw, 24, 8); g.fillStyle = r.ok ? '#dff5d8' : '#ffd9d2'; g.fill(); g.strokeStyle = r.ok ? '#2f9e5b' : '#d9363e'; g.lineWidth = 2.4; g.stroke();
      if (r.a.length) r.a.forEach((a, i) => rbIcon(g, 'a', a, x + 14 + i * 20, y + 12, 7.5)); else { g.fillStyle = RB_INK; g.font = RB_F(16); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', cx0, y + 13); }
    }
  }
  function drawStage(g) {
    if (still()) return drawBoard(g);
    const S = LY.S, G = geom(S), e = eng; g.save(); g.beginPath(); g.rect(S.x, S.y, S.w, S.h); g.clip();
    rbSky(g, S, B.sky, t);
    const top = G.ry - 100 * G.rs - 8; rbBooth(g, G.pl, top, G.panelW, G.ry - top + 2, '', B.sky, t);
    drawQueue(g, LY);
    const rp = e ? e.rp || {} : {}, rs = e ? e.rs : rbRS(0), lit = e && e.lit >= 0 ? e.lit : -1, pulse = calm ? 0.55 : 0.5 + 0.5 * Math.sin(t * 6), look = e && e.gs ? -0.8 : 0;
    const ns = B.nose && (phase === 'run' || (phase === 'edit' && e && e.kind === 'probe' && e.guests[e.i] && e.guests[e.i].scared));
    rbBody(g, G.rx, G.ry, G.rs, { t, fingers: cfg.dos.includes('pl') ? rs.fing : undefined, nose: Math.max(rs.nose, noseNext && phase === 'run' ? 0.7 : 0), beat: ns ? (noseNext ? 1 : pulse) : 0, look, bow: rp.bow, arm: rp.arm, arm2: rp.arm2, door: rp.door !== undefined ? rp.door : rs.door, pop: rp.pop, hold: rp.hold || rs.hold, smoke: rs.smoke, shake: rp.shake, brow: rp.brow, read: lit >= 0 ? lit % 4 : -1, walk: false });
    const cw = 96 * G.rs; rbCounter(g, G.rx, G.gy, cw);
    g.fillStyle = RB_PAPER; rbRound(g, G.rx - cw / 2 + 6, G.gy - 16, cw - 12, 15, 4); g.fill(); g.strokeStyle = RB_INK; g.lineWidth = 1.2; g.stroke(); g.fillStyle = RB_INK; rbTxt(g, B.name, G.rx, G.gy - 8, cw - 20, 12, 8, RB_F, 1);
    drawActFx(g, LY);
    if (B.nose && (phase === 'run' || phase === 'edit')) {   // 코 누르는 자리(지름 120)
      const on = phase === 'run', a = on ? 0.35 + 0.3 * pulse : 0.12; g.strokeStyle = 'rgba(226,59,46,' + a + ')'; g.lineWidth = 3; g.setLineDash([6, 6]); g.beginPath(); g.arc(G.nx, G.ny, 60, 0, 6.3); g.stroke(); g.setLineDash([]);
    }
    if (e && e.waiting) { const k = (t % 1.4) / 1.4; g.strokeStyle = 'rgba(255,255,255,' + (0.9 - k * 0.7) + ')'; g.lineWidth = 3; g.beginPath(); g.arc(G.nx, G.ny, 16 + k * 30, 0, 6.3); g.stroke(); rbHandHint(g, G.nx + 6, G.ny + 28 - (k < 0.45 ? 10 * (1 - k / 0.45) : 0), k > 0.45 && k < 0.8 ? (k - 0.45) / 0.35 : 0); }
    // 닫힌 문(세 번 불평)
    if (closeT >= 0) { const u = rbEase(closeT / 0.6); g.fillStyle = '#c4955c'; g.fillRect(S.x, S.y, S.w, S.h * u); g.strokeStyle = 'rgba(58,42,28,.3)'; g.lineWidth = 3; for (let y = S.y + 14; y < S.y + S.h * u; y += 14) { g.beginPath(); g.moveTo(S.x, y); g.lineTo(S.x + S.w, y); g.stroke(); } g.fillStyle = RB_PAPER; if (u > 0.9) { rbRound(g, S.x + S.w / 2 - 50, S.y + S.h / 2 - 17, 100, 34, 6); g.fill(); g.strokeStyle = RB_INK; g.lineWidth = 2; g.stroke(); g.fillStyle = RB_INK; g.font = RB_F(20); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('문 닫음', S.x + S.w / 2, S.y + S.h / 2 + 1); } }
    g.restore();
    // 손님 수와 불평(무대 위 왼쪽)
    if (e) {
      const real = e.kind === 'real', txt = real ? '손님 ' + Math.min(e.served, e.guests.length) + '/' + e.guests.length : e.kind === 'probe' ? '한 명만' : '기다리는 줄';
      g.font = RB_F(14); const w = g.measureText(txt).width + 18 + (real ? 3 * 14 + 4 : 0);
      rbRound(g, S.x + 8, S.y + 3, w, 22, 8); g.fillStyle = 'rgba(255,246,226,.92)'; g.fill(); g.strokeStyle = RB_INK; g.lineWidth = 1.6; g.stroke();
      g.fillStyle = RB_INK; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(txt, S.x + 15, S.y + 15);
      if (real) for (let i = 0; i < 3; i++) rbDot(g, S.x + 15 + g.measureText(txt).width + 12 + i * 14, S.y + 14, 5, i < e.wrong ? '#d9363e' : 'rgba(58,42,28,.18)', RB_INK, 1.2);
    }
    if (!whyLine && showHint()) { g.save(); g.font = RB_G(16); const txt = '누르고 있으면 빨라진다', w = g.measureText(txt).width + 22; rbRound(g, S.x + 8, S.y + 30, w, 24, 8); g.fillStyle = 'rgba(255,246,226,.92)'; g.fill(); g.strokeStyle = RB_INK; g.lineWidth = 1.6; g.stroke(); g.fillStyle = RB_INK; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(txt, S.x + 19, S.y + 43); g.restore(); }
    const tellSel = phase === 'edit' && cfg.reps.length && !E.selUsed && P.rows.some(r => r.a);   // 칸을 고를 수 있다는 것을 먼저 알린다
    if (phase === 'edit' && (tellSel || !triedOnce) && !whyLine && !note && hasRow()) { g.save(); g.font = RB_G(16); const txt = tellSel ? '빈칸을 먼저 누르면 거기에 들어간다' : '손님을 누르면 한 명만 해 본다', w = g.measureText(txt).width + 22; rbRound(g, S.x + 8, S.y + 30, w, 24, 8); g.fillStyle = 'rgba(255,246,226,.92)'; g.fill(); g.strokeStyle = RB_INK; g.lineWidth = 1.6; g.stroke(); g.fillStyle = RB_INK; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(txt, S.x + 19, S.y + 43); g.restore(); }
    drawWhy(g, S);
    if (note) { const a = whyLine ? 0 : Math.min(1, note.t * 4, (note.ttl - note.t) * 3); g.save(); g.globalAlpha = a; g.font = RB_G(16); const w = Math.min(S.w - 16, g.measureText(note.text).width + 24), x = S.x + (S.w - w) / 2, y = S.y + 30; rbRound(g, x, y, w, 28, 9); g.fillStyle = '#fff3a8'; g.fill(); g.strokeStyle = RB_INK; g.lineWidth = 1.8; g.stroke(); g.fillStyle = RB_INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(note.text, x + w / 2, y + 15, w - 12); g.restore(); }
    if (toast) { const a = Math.min(1, toast.t * 5, (toast.ttl - toast.t) * 3); g.save(); g.globalAlpha = a; g.font = RB_F(19); const w = Math.min(S.w - 16, g.measureText(toast.text).width + 34), x = S.x + (S.w - w) / 2, y = S.y + S.h - 34 - (1 - Math.min(1, toast.t * 6)) * 10; rbRound(g, x, y, w, 30, 8); g.fillStyle = '#fff3a8'; g.fill(); g.strokeStyle = '#b88a1a'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#d96b5a'; g.fillRect(x + 8, y + 4, 3, 22); g.fillStyle = RB_INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(toast.text, x + w / 2 + 5, y + 16, w - 26); g.restore(); }
  }
  // 뒤집기 안내: 한 번도 안 뒤집어 본 아이가 조건을 끼우면 손가락이 「반대」를 가리킨다
  const flipAt = () => phase === 'edit' && cfg.neg && !flipOnce && !P.rows.some(r => r.n || r.m) && !E.dragging() && LY && LY.G.slots.find(s => s.f === 'c' && P.rows[s.i].c && P.rows[s.i].h !== 'al' && P.rows[s.i].h !== 'el') || null;
  function drawFlip(g) {
    const s = flipAt(); if (!s) return; const k = calm ? 0.6 : (t % 1.4) / 1.4, x = s.x + s.w - 26, y = s.y + s.h / 2, c = P.rows[s.i].c, txt = '「반대」를 누르면 「' + rbText('c', c, true) + '」';
    g.save(); g.strokeStyle = 'rgba(217,54,62,' + (0.9 - k * 0.7) + ')'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 18 + k * 16, 0, 6.3); g.stroke();
    g.font = RB_G(17); const w = g.measureText(txt).width + 22, bx = clamp(x - w / 2, 8, LY.Wc - w - 8), by = s.y - 34; rbRound(g, bx, by, w, 27, 8); g.fillStyle = '#fff3a8'; g.fill(); g.strokeStyle = RB_INK; g.lineWidth = 1.8; g.stroke(); g.fillStyle = RB_INK; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(txt, bx + 11, by + 14);
    g.restore(); rbHandHint(g, x + 6, y + 14 + (k < 0.45 ? 10 * (1 - k / 0.45) : 0), k > 0.45 && k < 0.8 ? (k - 0.45) / 0.35 : 0);
  }
  function rbHandHint(g, x, y, tap) {   // 톡 누르는 손가락
    const q = tap ? 1 - Math.abs(Math.sin(tap * 3.1416)) * 0.2 : 1; g.save(); g.translate(x, y); g.scale(q, q); g.rotate(-0.35);
    g.fillStyle = '#ffe6d2'; g.strokeStyle = '#7a4a46'; g.lineWidth = 2.4; rbRound(g, -8, 2, 16, 40, 8); g.fill(); g.stroke(); rbRound(g, -8, -8, 16, 22, 8); g.fill(); g.stroke(); g.restore();
  }
  function drawBtn(g) {
    const B0 = LY.go, label = phase === 'edit' ? '줄 열기!' : phase === 'win' || phase === 'done' ? '성공!' : '고치기', col = phase === 'edit' ? '#ffd23e' : phase === 'win' ? '#8be28b' : '#ff9a70';
    const pl = btnPulse > 0 && t - btnPulse < 4 && phase === 'edit' && !calm ? 1 + 0.06 * Math.abs(Math.sin((t - btnPulse) * 7)) : 1, dn = (press && press.k === 'btn' ? 0.96 : 1) * pl;
    g.save(); g.translate(B0.x + B0.w / 2, B0.y + B0.h / 2); g.scale(dn, dn); rbRound(g, -B0.w / 2 + 1.5, -B0.h / 2 + 3, B0.w, B0.h, 14); g.fillStyle = 'rgba(58,42,28,.3)'; g.fill();
    rbRound(g, -B0.w / 2, -B0.h / 2, B0.w, B0.h, 14); g.fillStyle = col; g.fill(); g.strokeStyle = RB_INK; g.lineWidth = 3; g.stroke(); g.fillStyle = 'rgba(255,255,255,.4)'; rbRound(g, -B0.w / 2 + 6, -B0.h / 2 + 5, B0.w - 12, 9, 4); g.fill();
    g.fillStyle = RB_INK; g.font = RB_F(26); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, 0, 3); g.restore();
    if (LY.teach) { const T = LY.teach; g.save(); rbRound(g, T.x + 1.5, T.y + 3, T.w, T.h, 14); g.fillStyle = 'rgba(58,42,28,.3)'; g.fill(); rbRound(g, T.x, T.y, T.w, T.h, 14); g.fillStyle = '#cfe6f3'; g.fill(); g.strokeStyle = RB_INK; g.lineWidth = 3; g.stroke(); g.fillStyle = RB_INK; rbTxt(g, '본보기 끼우기', T.x + T.w / 2, T.y + T.h / 2, T.w - 12, 17, 12, RB_F, 2); g.restore(); }
  }
  function drawFail(g) {
    if (phase !== 'fail' || !fin) return; const S = LY.G.sheet, a = Math.min(1, phaseT * 6);
    g.save(); g.globalAlpha = a; g.font = RB_G(19); const w = Math.min(LY.Wc - 16, LY.land ? S.w : 344), x = LY.land ? S.x : (LY.Wc - w) / 2, tw = w - 66, L = rbWrap(g, fin.text, tw), hl = fin.hint ? (g.font = RB_G(17), rbWrap(g, fin.who + ': ' + fin.hint, tw)) : [];
    const h = 16 + L.length * 24 + (hl.length ? hl.length * 21 + 8 : 0) + (fin.open ? 22 : 0), y = Math.max(LY.S.y + 6, LY.go.y - 8 - h);
    rbRound(g, x + 1.5, y + 3, w, h, 12); g.fillStyle = 'rgba(58,42,28,.35)'; g.fill(); rbRound(g, x, y, w, h, 12); g.fillStyle = '#fff1ea'; g.fill(); g.strokeStyle = '#d9363e'; g.lineWidth = 3; g.stroke();
    g.save(); rbDot(g, x + 28, y + 30, 21, '#ffd9d2', RB_INK, 1.6); g.clip(); castHead(g, fin.guest >= 0 ? CAST[fin.guest] : owner, x + 28, y + 33, 0.78, 5); g.restore();
    g.fillStyle = RB_INK; g.textAlign = 'left'; g.textBaseline = 'top'; g.font = RB_G(19); L.forEach((l, i) => g.fillText(l, x + 58, y + 9 + i * 24));
    if (hl.length) { g.fillStyle = '#8a4a1a'; g.font = RB_G(17); hl.forEach((l, i) => g.fillText(l, x + 58, y + 14 + L.length * 24 + i * 21)); }
    if (fin.open) { g.fillStyle = '#2f9e5b'; g.font = RB_F(15); g.fillText('다음 부스가 열렸다', x + 58, y + h - 22); }
    g.restore();
  }
  function drawBg(g, W2, H2) {
    g.fillStyle = RB_KRAFT; g.fillRect(0, 0, W2, H2); g.strokeStyle = 'rgba(58,42,28,.07)'; g.lineWidth = 2; for (let y = 6; y < H2; y += 9) { g.beginPath(); g.moveTo(0, y); g.lineTo(W2, y); g.stroke(); }
    const v = g.createRadialGradient(W2 / 2, H2 / 2, Math.min(W2, H2) * 0.3, W2 / 2, H2 / 2, Math.max(W2, H2) * 0.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(58,42,28,.22)'); g.fillStyle = v; g.fillRect(0, 0, W2, H2);
  }
  function draw() {
    const g = cx; g.save(); g.scale(1 / scale, 1 / scale); LY = lay(); pose();
    drawBg(g, LY.Wc, LY.Hc);
    drawStage(g); drawBar(g);
    const e = eng, hitMap = e ? e.hit : {}, v = { t, lit: e ? e.lit : -1, litK: e ? e.litK : 1, hit: e && (e.ph === 'steps' || e.ph === 'stop' || e.ph === 'leave') ? hitMap : null, marks: e && e.kind === 'probe' ? e.marks : null, boxLit: e ? e.boxLit : false, q: e ? e.q : null };
    E.draw(g, v); E.drawTray(g, 1 - trayOff, v); drawBtn(g); drawFlip(g); drawFail(g); E.drawDrag(g);
    for (const p of fx) { g.globalAlpha = 1 - p.t / p.m; rbDot(g, p.x, p.y, p.r, p.c); } g.globalAlpha = 1;
    g.restore();
  }
  const api = {
    update, draw, score: () => 0, unit: '', best: 'robotbest', mid: () => B.name, key() {},
    down: down0, move: move0, up: () => (over() ? drop0() : up0()), cancel: drop0,
    test: { get phase() { return phase; }, eng: () => eng, P: () => P, E, B, cfg, no, book: () => book, lay: () => (LY = lay()), geom: () => geom((LY = lay()).S), release, fix, teach, winNow, failNow, toast: () => toast, fin: () => fin, noseNext: () => noseNext, firstNose: () => firstNose, ff: () => ff, note: () => note, runs: () => runs, fails: () => fails, closeT: () => closeT, board: () => board((LY = lay()).S), tried: () => tried, missed: () => missed, flipAt: () => (LY = lay(), flipAt()), poke: () => { if (phase === 'edit' && !B.show && eng.ph === 'wait') probe(eng.i); }, why: () => whyLine, restartPrac, guests: () => pracLine(), sig, showHint, lead: () => lead, hasRow, strip: () => { const S = LY.S, G = geom(S); return { stripBottom: S.y + 56, headTop: G.gy - 77 * G.gsc, rs: G.rs, gsc: G.gsc, stageBottom: S.y + S.h, sheetTop: LY.G.sheet.y }; } },
  };
  return api;
}

// ---- 무대 자리와 몸짓 그림(부스·비밀 명령이 같이 쓴다)
function rbGeom(S) {
  const rs = clamp(Math.min((S.h - 40) / 100, S.w / 232), 0.55, 1.6), gsc = clamp(Math.min((S.h - 30) / 78, (S.h - 67) / 77, (S.w - 110 * rs - 8) / 150), 0.5, 1.65), gy = S.y + S.h - 9, rx = S.x + S.w - 54 * rs - 8, panelW = 112 * rs, pl = rx - panelW / 2;
  return { rs, gsc, gy, rx, ry: gy - 2, pl, panelW, front: pl - 20 * gsc - 8, gap: Math.max(46, 50 * gsc), nx: rx, ny: gy - 2 - 52 * rs };
}
function rbActFx(g, e, G, gx) {
  if (e.ph !== 'steps') return; const s = e.st[e.si]; if (!s || s.k !== 'act') return;
  const k = clamp(e.sk / (e.unit * s.w), 0, 1), rp = e.rp || {}, H = rbHand({ arm: rp.arm || 0, bow: rp.bow || 0 }), hx = G.rx + H[0] * G.rs, hy = G.ry + H[1] * G.rs;
  const gtop = G.gy - 62 * G.gsc, gmid = G.gy - 34 * G.gsc, hdx = G.rx - 10 * G.rs, hdy = G.ry - 70 * G.rs;
  g.save(); g.lineCap = g.lineJoin = 'round';
  switch (s.a) {
    case 'wa': for (let i = 0; i < 9; i++) { const u = clamp(k * 1.7 - i * 0.07, 0, 1); if (u <= 0 || u >= 1) continue; const px = hx + (gx - hx) * u, py = hy + (gmid - hy) * u - Math.sin(u * 3.1416) * 14 * G.rs; rbDot(g, px, py, 3, '#8ecbff', '#3b86c9', 1); } break;
    case 'ca': { const u = clamp(k * 1.6, 0, 1); if (u < 1) { const px = hx + (gx + 6 - hx) * u, py = hy + (gtop + 10 - hy) * u - Math.sin(u * 3.1416) * 16; rbIcon(g, 'a', 'ca', px, py, 8); } break; }
    case 'ph': if (k > 0.3 && k < 0.7) { const u = (k - 0.3) / 0.4; g.globalAlpha = 1 - u; rbDot(g, hdx, hdy + 12, 10 + u * 26, '#fff'); g.globalAlpha = 1; g.strokeStyle = '#fff'; g.lineWidth = 3; const L = 20 * G.gsc, cy = gtop + 22 * G.gsc; for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.beginPath(); g.moveTo(gx + sx * L, cy + sy * L * 1.5 - sy * 7); g.lineTo(gx + sx * L, cy + sy * L * 1.5); g.lineTo(gx + sx * (L - 7), cy + sy * L * 1.5); g.stroke(); } } break;
    case 'bo': { const u = Math.sin(clamp(k * 1.5, 0, 1) * 3.1416); if (u > 0.05) { g.save(); g.translate(hdx - 6, hdy - 16); g.beginPath(); for (let i = 0; i < 18; i++) { const a = i * 0.349, q = (i % 2 ? 10 : 22) * u * G.rs; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fillStyle = '#ffd23e'; g.fill(); g.strokeStyle = RB_INK; g.lineWidth = 2; g.stroke(); g.restore(); g.fillStyle = '#d9363e'; g.font = RB_G(22 * Math.max(0.7, u)); g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeText('왁!', hdx - 40 * G.rs, hdy - 28); g.fillText('왁!', hdx - 40 * G.rs, hdy - 28); } break; }
    case 'hu': for (let i = 0; i < 3; i++) { const u = clamp(k * 1.3 - i * 0.16, 0, 1); if (u > 0 && u < 1) { g.globalAlpha = 1 - u * u; rbHeart(g, gx + (i - 1) * 14, gtop - u * 26, 5 + i, '#ff6f8f'); } } g.globalAlpha = 1; break;
    case 'be': { const u = Math.sin(k * 3.1416); g.strokeStyle = '#ffcf3e'; g.lineWidth = 3; for (let i = 0; i < 5; i++) { const a = -2.6 + i * 0.5, r0 = 16 * G.rs, r1 = r0 + 10 * u * G.rs; g.beginPath(); g.moveTo(hx + Math.cos(a) * r0, hy - 12 * G.rs + Math.sin(a) * r0); g.lineTo(hx + Math.cos(a) * r1, hy - 12 * G.rs + Math.sin(a) * r1); g.stroke(); } if (u > 0.3) { g.font = RB_G(21); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#c9961a'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeText('땡', hx - 6, hy - 36 * G.rs); g.fillText('땡', hx - 6, hy - 36 * G.rs); } break; }
    case 'sp': { g.strokeStyle = '#ff8fb0'; g.lineWidth = 2.4; const r = 12 * G.rs; for (let i = 0; i < 2; i++) { g.beginPath(); g.arc(hx, hy - 22 * G.rs, r + i * 6, k * 6 + i, k * 6 + i + 2.2); g.stroke(); } break; }
    case 'sc': if (k < 0.7) rbDot(g, hx + 2, hy - 30 * G.rs + k * 30 * G.rs, 3, '#e23b2e'); break;
    case 'sl': if (k > 0.2 && k < 0.6) { g.strokeStyle = RB_INK; g.lineWidth = 2.4; const bx = G.rx - 28 * G.rs, by = G.ry - 36 * G.rs; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(bx - 4 - i * 2, by - 10 + i * 7); g.lineTo(bx - 12 - i * 2, by - 14 + i * 9); g.stroke(); } } break;
    case 'bx': { const u = Math.sin(k * 3.1416); rbStar(g, G.rx, G.ry - 30 * G.rs, 8 + 12 * u, '#ffd23e', RB_INK); break; }
  }
  g.restore();
}
// 한 손님에게 명령을 해 보는 장면(비밀 명령). 줄도 불평도 없다
function rbPerf(P, id) {
  const g = { id, scared: false, cup: 0 }, res = rbServe(P, g, rbMem(), false, -1), S = rbScript(res, P);
  return { guests: [g], i: 0, slide: 0, ph: 'steps', gs: rbGS(), rs: rbRS(0), rp: {}, st: S.st, q: S.q, si: 0, sk: 0, unit: 0.34, lit: -1, litK: 0, hit: {}, marks: {}, boxLit: false, res, done: !S.st.length, t: 0 };
}
function rbPerfStep(e, dt) {
  if (e.done) { e.t += dt; return; } const s = e.st[e.si], gs = e.gs; gs.bow = gs.hop = gs.squash = gs.shake = gs.cheer = 0; e.rp = {};
  if (!s) { e.done = true; return; }
  e.sk += dt; const d = e.unit * s.w; e.lit = s.row; e.litK = s.k === 'read' ? Math.min(1, e.sk / d) : 1; e.boxLit = s.k === 'act' && s.box;
  if (s.k === 'act') rbActFrame(s.a, clamp(e.sk / d, 0, 1), e, e.rp, e.guests[0]);
  if (e.sk >= d) { if (s.k === 'read') e.hit[s.row] = s.hit; else rbActDone(s.a, e, e.guests[0]); e.si++; e.sk = 0; if (e.si >= e.st.length) { e.done = true; e.lit = -1; e.boxLit = false; e.gs.done = 1; } }
}
function rbPerfDraw(g, S, e, t, sky, name) {
  const G = rbGeom(S); g.save(); g.beginPath(); g.rect(S.x, S.y, S.w, S.h); g.clip(); rbSky(g, S, sky, t);
  const top = G.ry - 100 * G.rs - 8; rbBooth(g, G.pl, top, G.panelW, G.ry - top + 2, '', sky, t);
  const all = { pat: 1, tall: 1, item: 1, snack: 1 }, gx = G.front;
  if (e) { const gs = e.gs, c = CAST[e.guests[0].id], dx = gs.enter * (G.rx - 6 * G.rs - gx); rbGuest(g, c, gx, G.gy, G.gsc * 1.08, { feat: all, t, look: gs.look, bow: gs.bow, hop: gs.hop, wet: gs.wet, candy: gs.candy, balloon: gs.balloon, coat: gs.coat, hold: gs.hold, v: gs.v, cheer: gs.cheer, squash: gs.squash, shake: gs.shake, dx, alpha: 1 - gs.enter * gs.enter }); }
  const rp = e ? e.rp || {} : {}, rs = e ? e.rs : rbRS(0);
  rbBody(g, G.rx, G.ry, G.rs, { t, look: -0.8, bow: rp.bow, arm: rp.arm, arm2: rp.arm2, door: rp.door !== undefined ? rp.door : rs.door, pop: rp.pop, hold: rp.hold || rs.hold, shake: rp.shake, brow: rp.brow, read: e && e.lit >= 0 ? e.lit % 4 : -1 });
  const cw = 96 * G.rs; rbCounter(g, G.rx, G.gy, cw); g.fillStyle = RB_PAPER; rbRound(g, G.rx - cw / 2 + 6, G.gy - 16, cw - 12, 15, 4); g.fill(); g.strokeStyle = RB_INK; g.lineWidth = 1.2; g.stroke(); g.fillStyle = RB_INK; rbTxt(g, name, G.rx, G.gy - 8, cw - 20, 12, 8, RB_F, 1);
  if (e) rbActFx(g, e, G, gx + e.gs.enter * (G.rx - 6 * G.rs - gx));
  g.restore();
}
// 명령을 글로 푼다(세 번 틀려 답을 보여 줄 때)
function rbSentence(P, cfg) {
  return P.rows.map((r, i) => { const need = r.h === 'if' || r.h === 'ei', ct = (k, n) => rbText('c', k, n); let s = RB_HEAD[r.h];
    if (need && r.c) s += ' ' + ct(r.c, r.n) + (cfg.rows[i].two && r.d ? (r.j === 'or' ? ' 또는 ' : ' 그리고 ') + ct(r.d, r.m) : '');
    return r.a ? s + ' → ' + rbText('a', r.a) : ''; }).filter(Boolean).join(' / ');
}
// ---- 공통 틀: 위에서 부탁 → 무대 → (얼굴 칸) → 명령서 → 조각 → 단추
function rbFrame(E, o) {
  const Wc = innerWidth, Hc = innerHeight, land = Wc >= 560 && Wc > Hc * 1.15, edge = 8, Y = { Wc, Hc, land }, colW = land ? Math.min(440, Wc * 0.5) : Math.min(Wc - edge * 2, 424), m = E.measure(colW), BTN = o.btn ? 50 : 0;
  const grid = (w, y) => { const cols = Math.min(8, Math.floor(w / 44)), rows = Math.ceil(16 / cols), cw = w / cols, ch = 54; return { x: (land ? edge : (Wc - w) / 2), y, w, h: rows * ch, cols, rows, cw, ch }; };
  if (land) {
    const rx = Wc - 66 - colW, leftW = rx - edge * 2, h0 = m.sh + 4 + m.th, sy = Math.max(2, Math.min((Hc - h0) / 2, Hc - 6 - h0 + 2));
    Y.bar = { x: edge, y: 8, w: leftW, h: 48 }; let y = Hc - 8; if (BTN) { Y.btn = { x: edge, y: y - BTN, w: leftW, h: BTN }; y -= BTN + 6; }
    if (o.grid) { Y.grid = grid(leftW, 0); y -= Y.grid.h; Y.grid.y = y; y -= 6; }
    Y.S = { x: 0, y: 60, w: rx - edge, h: Math.max(80, y - 60) }; E.place(rx, sy, colW, rx, sy + m.sh + 4, colW);
  } else {
    Y.bar = { x: edge, y: 8, w: Wc - edge - 72, h: 48 }; const bx = (Wc - colW) / 2; let y = Hc - 8;
    if (BTN) { Y.btn = { x: bx, y: y - BTN, w: colW, h: BTN }; y -= BTN + 6; }
    const ty = y - m.th; y = ty - 6; const sy = y - m.sh; y = sy - 6; E.place(bx, sy, colW, bx, ty, colW);
    if (o.grid) { Y.grid = grid(Wc - edge, 0); Y.grid.y = y - Y.grid.h; y = Y.grid.y - 6; }
    const top = Y.bar.y + Y.bar.h + 4; Y.S = { x: 0, y: top, w: Wc, h: Math.max(80, Math.min(y - top, o.cap || 1200)) };
  }
  return Y;
}
function rbBar(g, Y, text, face, look, red) {
  const b = Y.bar; rbRound(g, b.x + 1.5, b.y + 3, b.w, b.h, 11); g.fillStyle = 'rgba(58,42,28,.3)'; g.fill(); rbRound(g, b.x, b.y, b.w, b.h, 11); g.fillStyle = red ? '#fff1ea' : RB_PAPER; g.fill(); g.strokeStyle = red ? '#d9363e' : RB_INK; g.lineWidth = red ? 3 : 2.2; g.stroke();
  let tx = b.x + 12;
  if (face) { g.save(); rbDot(g, b.x + 25, b.y + 24, 20, '#e8f4fb', RB_INK, 1.6); g.clip(); castHead(g, face, b.x + 25, b.y + 27, 0.74, look); g.restore(); rbDot(g, b.x + 25, b.y + 24, 20, null, RB_INK, 1.6); tx = b.x + 52; }
  let f = 18, L; g.textAlign = 'left'; g.textBaseline = 'middle'; const w = b.w - (tx - b.x) - 8;
  for (; f >= 12; f--) { g.font = RB_G(f); L = rbWrap(g, text, w); if (L.length * f * 1.16 <= b.h - 4) break; }
  const lh = f * 1.16, y0 = b.y + b.h / 2 - (L.length - 1) * lh / 2; g.fillStyle = RB_INK; L.forEach((l, i) => g.fillText(l, tx, y0 + i * lh));
}
function rbButton(g, r, label, col, dn) {
  g.save(); g.translate(r.x + r.w / 2, r.y + r.h / 2); g.scale(dn || 1, dn || 1); rbRound(g, -r.w / 2 + 1.5, -r.h / 2 + 3, r.w, r.h, 14); g.fillStyle = 'rgba(58,42,28,.3)'; g.fill();
  rbRound(g, -r.w / 2, -r.h / 2, r.w, r.h, 14); g.fillStyle = col; g.fill(); g.strokeStyle = RB_INK; g.lineWidth = 3; g.stroke(); g.fillStyle = 'rgba(255,255,255,.4)'; rbRound(g, -r.w / 2 + 6, -r.h / 2 + 5, r.w - 12, 9, 4); g.fill();
  g.fillStyle = RB_INK; g.font = RB_F(26); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, 0, 3); g.restore();
}
function rbBg(g, W2, H2) {
  g.fillStyle = RB_KRAFT; g.fillRect(0, 0, W2, H2); g.strokeStyle = 'rgba(58,42,28,.07)'; g.lineWidth = 2; for (let y = 6; y < H2; y += 9) { g.beginPath(); g.moveTo(0, y); g.lineTo(W2, y); g.stroke(); }
  const v = g.createRadialGradient(W2 / 2, H2 / 2, Math.min(W2, H2) * 0.3, W2 / 2, H2 / 2, Math.max(W2, H2) * 0.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(58,42,28,.22)'); g.fillStyle = v; g.fillRect(0, 0, W2, H2);
}
// ---- 마지막 장면: 불꽃이 잦아든 밤, 버스 앞에 줄이 섰고 로봇 혼자 부스에 남았다. 카메라가 로봇을 따라 부스에서 버스까지 간다
// 버스는 첫 화면의 노란 버스(busArt)와 같은 모양이다. 탄 아이는 창에 얼굴이 뜬다
function rbBus(g, x0, gy, s, t, open, faces, robotIn) {
  const Y = '#ffc933'; g.save(); g.translate(x0, gy - 125 * s); g.scale(s, s); g.lineJoin = g.lineCap = 'round';
  g.strokeStyle = '#fff'; g.lineWidth = 4; g.setLineDash([22, 14]); g.beginPath(); g.moveTo(-200, 124); g.lineTo(600, 124); g.stroke(); g.setLineDash([]);
  inkLine(g, [[14, 14], [22, 6], [352, 6], [368, 18], [376, 62], [380, 70], [380, 108], [14, 108]], 2, Y, CAST_INK, 3);
  inkLine(g, [[16, 58], [376, 58]], 5, null, '#e09a12', 3, true);
  rr2(g, 20, 14, 40, 92, 6); g.fillStyle = open > 0.05 ? '#fff2b0' : '#e0a820'; g.fill(); g.strokeStyle = CAST_INK; g.lineWidth = 2.4; g.stroke();   // 문(맨 뒤 칸). 열리면 안쪽 불빛이 보인다
  if (open > 0.05) inkLine(g, [[20, 14], [20 + 40 * (1 - open * 0.85), 18], [20 + 40 * (1 - open * 0.85), 102], [20, 106]], 3, Y, CAST_INK, 2.4);
  else { g.strokeStyle = CAST_INK; g.lineWidth = 1.8; g.beginPath(); g.moveTo(40, 16); g.lineTo(40, 104); g.stroke(); }
  for (let i = 0; i < 14; i++) {
    const x = 24 + (1 + i % 7) * 41, y = i < 7 ? 14 : 64, f = faces[i];
    if (x > 330) continue; g.save(); rr2(g, x, y, 36, 38, 7); g.fillStyle = f !== undefined || (robotIn && i === faces.length) ? '#ffe9a8' : '#3a4a8a'; g.fill(); g.clip();
    if (f !== undefined) castHead(g, CAST[f], x + 18, y + 24, 0.78, 7);
    g.restore(); rr2(g, x, y, 36, 38, 7); g.strokeStyle = CAST_INK; g.lineWidth = 2.4; g.stroke();
  }
  if (robotIn) { const x = 24 + (1 + faces.length % 7) * 41, y = faces.length < 7 ? 14 : 64; g.save(); rr2(g, x, y, 36, 38, 7); g.clip(); rbBody(g, x + 18, y + 64, 0.6, { t, look: 0 }); g.restore(); }
  inkLine(g, inkBox(354, 26, 14, 26), 7, '#d8f0ff', CAST_INK, 2.2); inkDots(g, [[374, 92]], 5, '#fff3b0');
  for (const x of [84, 306]) { inkLine(g, inkRound(x, 110, 15, 14), 1, '#3d3753', CAST_INK, 2.6); inkLine(g, inkRound(x, 110, 6, 8), 2, '#cfd6e6', CAST_INK, 1.6); }
  g.restore();
}
function rbFire(g, S, t) {   // 불꽃이 하나씩 잦아든다
  if (calm) return;
  for (let k = 0; k < 5; k++) {
    const t0 = 0.25 + k * 0.9, u = (t - t0) / 1.7; if (u < 0 || u > 1) continue;
    const cx0 = S.x + S.w * (0.16 + 0.17 * k + 0.05 * hash(k)), cy0 = S.y + S.h * (0.2 + 0.1 * hash(k + 3)), r = (10 + 40 * (1 - (1 - u) * (1 - u))) * (1 - 0.1 * k), n = 14 - 2 * k;
    g.globalAlpha = Math.pow(1 - u, 1.5);
    for (let i = 0; i < n; i++) { const a = i / n * 6.2832, c = ['#ffd23e', '#ff7aa8', '#6fd0ff', '#8be28b', '#ffb05a'][(i + k) % 5]; g.strokeStyle = c; g.lineWidth = 2.4; g.beginPath(); g.moveTo(cx0 + Math.cos(a) * r * 0.55, cy0 + Math.sin(a) * r * 0.55 + u * 8); g.lineTo(cx0 + Math.cos(a) * r, cy0 + Math.sin(a) * r + u * 14); g.stroke(); rbDot(g, cx0 + Math.cos(a) * r, cy0 + Math.sin(a) * r + u * 14, 1.8, c); }
  }
  g.globalAlpha = 1;
  if (t > 3) for (let i = 0; i < 9; i++) { const u = ((t * 0.12 + hash(i * 2.3)) % 1); g.globalAlpha = 0.35 * (1 - u); rbDot(g, S.x + S.w * hash(i * 4.1 + 1), S.y + 40 + u * S.h * 0.5, 1.6, '#ffd9a0'); }
  g.globalAlpha = 1;
}
function rbSceneGame() {
  const cfg = { name: '마지막 줄', rows: [{ h: 'if', heads: ['if'], two: false, rep: false }], iff: ['line'], dos: ['stand'], reps: [], neg: false, box: 0, calls: 0 };
  const P = rbBlank(cfg), N = 7, IDS = [3, 5, 8, 12, 1, 14, 9], PER = 0.55;
  let t = 0, T = -1, Y = null, saved = false, ended = false, cam = 0, Q = null;
  const E = rbEditor(cfg, P, info => { beep(info.k === 'take' ? 420 : 620, 0.07, 'triangle', 0.05, 1.3); buzz(8); if (T < 0 && P.rows[0].c === 'line' && P.rows[0].a === 'stand') { T = 0; buzz([20, 40, 20]); } });
  const bd = u => rbEase(u);
  function geo() {
    const S = Y.S, rs = clamp((S.h - 40) / 100, 0.6, 1.8), gsc = rs * 0.95, sb = clamp(rs * 0.82, 0.5, 1.5), gy = S.y + S.h - 9, gap = 34 * gsc, r0 = S.w * 0.3;
    const walkD = Math.max(S.w * 0.95, 300), front = r0 + walkD + N * gap, DX = front + 34 * gsc, bx = DX - 40 * sb, worldW = bx + 390 * sb + 20;
    return { S, rs, gsc, sb, gy, gap, r0, walkD, front, DX, bx, worldW, camMax: Math.max(0, worldW - S.w) };
  }
  const TW = () => Q.walkD / 80, TB0 = () => TW() + 0.8, TH = () => TB0() + N * PER + 0.25;
  const boarded = () => { let b = 0; for (let k = 0; k < N; k++) b += bd((T - TB0() - k * PER) / 0.4); return b; };
  function robotX() {
    if (T < 0) return Q.r0; if (T < TW()) return Q.r0 + Q.walkD * (T / TW());
    const th = TH(), slot = Q.front - (N - boarded()) * Q.gap;
    if (T < th) return slot; if (T < th + 0.9) return Q.front - 7 * Math.sin(clamp((T - th) / 0.45, 0, 1) * 3.1416);   // 문 앞에서 한 번 멈칫
    return Q.front + (Q.DX - Q.front) * bd((T - th - 0.9) / 0.8);
  }
  function update(dt) {
    t += dt; Y = rbFrame(E, { cap: 1200 }); Q = geo(); hud(' ', ' '); E.locked = T >= 0; if (T >= 0) T += dt;
    const target = T < 0 ? (t < 0.4 ? 0 : t < 1.9 ? Q.camMax * 0.8 * bd((t - 0.4) / 1.5) : t < 2.7 ? Q.camMax * 0.8 : Q.camMax * 0.8 * (1 - bd((t - 2.7) / 1.4))) : clamp(robotX() - Q.S.w * 0.4, 0, Q.camMax);
    cam = T < 0 ? target : cam + (target - cam) * Math.min(1, dt * 5);
    const end0 = TH() + 1.9;
    if (T >= end0 && !saved) { saved = true; const b = rbBook(); b.end = 1; rbSaveBook(b); buzz([25, 60, 25]); beep(660, 0.12, 'triangle', 0.07, 1.5); setTimeout(() => beep(880, 0.2, 'triangle', 0.07, 1.4), 120); }
    if (T >= end0 + 1.2 && !ended && state === 'play') { ended = true; end('로봇이 버스에 탔다', { win: 1, big: '막차', say: '줄이 있길래 섰다.', next: -1, go: '마지막 장면 다시', act: () => start('robot', 12) }); }
  }
  function draw() {
    const g = cx; g.save(); g.scale(1 / scale, 1 / scale); Y = rbFrame(E, { cap: 1200 }); Q = geo(); rbBg(g, Y.Wc, Y.Hc); const S = Q.S;
    g.save(); g.beginPath(); g.rect(S.x, S.y, S.w, S.h); g.clip(); rbSky(g, S, 2, t); rbFire(g, S, t);
    g.save(); g.translate(-cam, 0);
    const b = T < 0 ? 0 : boarded(), th = TH(), open = T < 0 ? 0 : T < TB0() - 0.3 ? 0 : T < th + 1.9 ? 1 : Math.max(0, 1 - (T - th - 1.9) / 0.4);
    for (const f of [0.38, 0.72]) {   // 불 꺼진 부스들
      const cxb = Q.r0 + Q.walkD * f, rs2 = Q.rs * 0.85, top2 = Q.gy - 2 - 100 * rs2 - 8, w2 = 112 * rs2; rbBooth(g, cxb - w2 / 2, top2, w2, Q.gy - 2 - top2 + 2, '', 2, t);
      g.fillStyle = 'rgba(10,14,40,.66)'; g.fillRect(cxb - w2 / 2 - 6, top2 - 4, w2 + 12, Q.gy - top2 + 6); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3; for (let y = top2 + 24; y < Q.gy - 8; y += 12) { g.beginPath(); g.moveTo(cxb - w2 / 2 + 6, y); g.lineTo(cxb + w2 / 2 - 6, y); g.stroke(); }
    }
    for (let x = Q.r0 + 60; x < Q.worldW; x += 90) { g.fillStyle = '#4a3a2a'; g.fillRect(x - 2, Q.gy - 26 * Q.gsc, 4, 26 * Q.gsc); }
    const rs = Q.rs, top = Q.gy - 2 - 100 * rs - 8, w = 112 * rs; rbBooth(g, Q.r0 - w / 2, top, w, Q.gy - 2 - top + 2, '', 2, t);   // 로봇의 부스만 불이 켜져 있다
    const lg = g.createRadialGradient(Q.r0, Q.gy - 60 * rs, 6, Q.r0, Q.gy - 60 * rs, 90 * rs); lg.addColorStop(0, 'rgba(255,226,130,.38)'); lg.addColorStop(1, 'rgba(255,226,130,0)'); g.fillStyle = lg; g.fillRect(Q.r0 - 100 * rs, top - 20, 200 * rs, 200 * rs);
    const faces = []; for (let k = 0; k < N; k++) if (T >= 0 && T > TB0() + k * PER + 0.4) faces.push(IDS[k]);
    rbBus(g, Q.bx, Q.gy, Q.sb, t, open, faces, T >= th + 1.7);
    for (let i = N - 1; i >= 0; i--) {
      const go = T < 0 ? 0 : bd((T - TB0() - i * PER) / 0.4); if (go >= 1) continue;
      const x = i < b ? Q.front + (Q.DX - Q.front) * go : Q.front - (i - b) * Q.gap;
      rbGuest(g, CAST[IDS[i]], x, Q.gy, Q.gsc, { feat: { pat: 1, tall: 1, item: 0, snack: 0 }, t, alpha: 1 - go * go, hop: go > 0 && go < 1 ? 0.25 : 0 });
    }
    const rx = robotX(), walking = T >= 0 && (T < TW() || (T >= th + 0.9 && T < th + 1.7)), inb = T >= th + 0.9 ? bd((T - th - 0.9 - 0.3) / 0.5) : 0, hes = T >= th && T < th + 0.9;
    const idle = T < 0 ? (t % 2 < 0.8 ? Math.sin((t % 2) / 0.8 * 6.283) : 0) : T < th ? 0.9 : hes ? 0.3 * Math.sin((T - th) * 9) - 0.2 : 0.7;   // 기다리면 2초마다 둘레를 한 번 본다
    g.save(); g.globalAlpha = 1 - inb; rbBody(g, rx, Q.gy - 2, rs * 0.95, { t, walk: walking, look: idle, shake: walking && !calm ? 0.5 : 0, brow: T < 0 ? -0.5 : hes ? -1 : 0 }); g.restore();
    if (T < 0) { const cw = 96 * rs; rbCounter(g, Q.r0, Q.gy, cw); g.fillStyle = RB_PAPER; rbRound(g, Q.r0 - cw / 2 + 6, Q.gy - 16, cw - 12, 15, 4); g.fill(); g.strokeStyle = RB_INK; g.lineWidth = 1.2; g.stroke(); g.fillStyle = RB_INK; rbTxt(g, '마지막 줄', Q.r0, Q.gy - 8, cw - 20, 12, 8, RB_F, 1); }
    g.restore(); g.restore();
    rbBar(g, Y, T < 0 ? '「손님이 오면」만 적혀 있다. 손님은 없다.' : T < TW() ? '로봇이 줄 쪽으로 걸어간다.' : T < TH() ? '맨 뒤에 섰다.' : T < TH() + 0.9 ? '로봇 차례다.' : '적힌 대로 했다.', null);
    E.draw(g, { t }); E.drawTray(g, 1 - (T >= 0 ? 1 : 0) * Math.min(1, T * 5), { t }); E.drawDrag(g);
    g.restore();
  }
  function down0(x, y) { if (T >= 0) return; Y = rbFrame(E, { cap: 1200 }); E.down(x * scale, y * scale); }
  const api = {
    update, draw, score: () => 0, unit: '', best: 'robotbest', mid: () => '마지막 줄', key() {},
    down: down0, move: (x, y) => E.move(x * scale, y * scale), up: () => (over() ? E.cancel() : E.up()), cancel: () => E.cancel(),
    test: { get T() { return T; }, P: () => P, E, geo: () => (Y = rbFrame(E, { cap: 1200 }), Q = geo()), N, get TR() { return Q ? TH() + 1.9 : 0; }, saved: () => saved, cam: () => cam, robotX: () => (Q = Q || geo(), robotX()) },
  };
  return api;
}

// ---- 비밀 명령(20~22)과 둘이 하기(30): 우리 반 열여섯 중 누구든 불러서 로봇이 뭘 하는지 보고, 똑같은 명령을 짠다
const RB_TRIES = 3;
function rbSecretGame(arg) {
  const two = arg >= 30, level = two ? 1 : clamp(arg - 20, 0, RB_SECRET.length - 1), SC = RB_SECRET[level], cfg = rbCfg({ name: SC.name, rows: SC.rows, iff: SC.iff, dos: SC.dos, reps: [], neg: SC.neg, box: 0, calls: SC.calls });
  const book = rbBook(), ALL = { pat: 1, tall: 1, item: 1, snack: 1 };
  let secret = two ? rbBlank(cfg) : (rbSecret(level, Math.floor(Math.random() * 90000) + 1) || rbBlank(cfg)), phase = two ? 'write' : 'guess', t = 0, Y = null, perf = null, called = {}, used = 0, tries = 0, toast = null, press = null, hideT = 0, reveal = null, picked = -1, wrongId = -1, dull = false, done = null, fx = [];
  const Pw = two ? secret : null, Pg = rbBlank(cfg);
  const cb = info => { beep(info.k === 'take' ? 420 : 620, 0.07, 'triangle', 0.05, 1.3); buzz(8); if (phase === 'write') { called = {}; perf = null; dull = false; } };
  const Ew = two ? rbEditor(cfg, Pw, cb) : null, Eg = rbEditor(cfg, Pg, info => { beep(info.k === 'take' ? 420 : 620, 0.07, 'triangle', 0.05, 1.3); buzz(8); });
  const ed = () => phase === 'write' ? Ew : Eg;
  const left = () => SC.calls - used;
  const frame = () => rbFrame(ed(), { btn: true, grid: phase !== 'hide' });
  // 부르기: 그 아이에게 로봇이 하는 일을 본다. 쓰는 동안(둘이 하기의 첫째)은 무제한, 알아맞히는 중에는 부를 수 있는 수가 있다
  function call(id) {
    const fresh = called[id] === undefined; if (phase === 'guess' && fresh && left() <= 0) { toast = { text: '더 부를 수 없다. 이제 알아맞혀 보자.', t: 0 }; return; }
    perf = rbPerf(secret, id); picked = id; if (fresh) { called[id] = perf.res.acts.filter(a => a !== 'pl' && a !== 'ze'); if (phase === 'guess') used++; } buzz(10);
  }
  function check() {
    const E = ed();
    if (phase === 'write') { if (rbDull(Pw)) { dull = true; toast = { text: '다 똑같잖아. 하나만 더 꼬아 봐', t: 0 }; buzz(40); return; } phase = 'hide'; hideT = 0; perf = null; called = {}; used = 0; picked = -1; beep(500, 0.1, 'triangle', 0.05, 1.4); return; }
    if (phase === 'hide') { phase = 'guess'; return; }
    if (phase !== 'guess') return;
    const d = rbSame(secret, Pg);
    if (d < 0) return win();
    tries++; wrongId = d; perf = rbPerf(secret, d); picked = d; buzz(50); beep(200, 0.16, 'sawtooth', 0.05, 0.6);
    if (tries >= RB_TRIES) { reveal = rbSentence(secret, cfg); phase = 'lose'; hideT = 0; }
    else toast = { text: CAST[d].name + '한테는 다르게 나온다. 다시 짜 보자.', t: 0, ttl: 3.2 };
  }
  function win() {
    phase = 'win'; hideT = 0; const n = used;
    if (!two) { book.sec[level] = Math.min(99999, book.sec[level] + 1); rbSaveBook(book); }   // 성공은 그 순간 저장
    beep(660, 0.12, 'triangle', 0.07, 1.5); setTimeout(() => beep(880, 0.2, 'triangle', 0.07, 1.4), 120); buzz([25, 60, 25]);
    done = { n };
  }
  function finish() {
    if (phase === 'lose') { phase = 'done'; return end('답은 이것이었다', { big: '세 번 틀렸다', say: reveal, next: -1, go: '한 번 더', act: () => start('robot', two ? 30 : arg) }); }
    phase = 'done'; const n = done.n;
    const more = !two && level + 1 < RB_SECRET.length;
    end(two ? '맞혔다!' : SC.name + ' 비밀 명령', { win: 1, big: n + '번 불렀다', say: two ? '이번엔 서로 바꿔서.' : '열여섯 모두에게 똑같이 한다. 정답.', next: more ? arg + 1 : -1, go: two ? '서로 바꿔서' : '다음 단계', act: two ? () => start('robot', 30) : null, also: more ? ['한 번 더', arg] : null });
  }
  // ---- 입력
  const inR = (x, y, r, m) => r && x >= r.x - (m || 0) && x <= r.x + r.w + (m || 0) && y >= r.y - (m || 0) && y <= r.y + r.h + (m || 0);
  function down0(x, y) {
    x *= scale; y *= scale; Y = frame(); if (phase === 'win' || phase === 'done') return;
    if (phase === 'lose') { if (hideT > 0.8) finish(); return; }
    if (inR(x, y, Y.btn, 3)) { press = { k: 'btn' }; return; }
    if (phase === 'hide') return;
    if (ed().down(x, y)) { press = { k: 'edit' }; return; }
    if (Y.grid && inR(x, y, Y.grid)) { const G = Y.grid, c = Math.floor((x - G.x) / G.cw), r = Math.floor((y - G.y) / G.ch), id = r * G.cols + c; if (id >= 0 && id < 16) press = { k: 'cell', id }; }
  }
  function move0(x, y) { if (press && press.k === 'edit') ed().move(x * scale, y * scale); }
  function up0() {
    const p = press; press = null; if (!p) return;
    if (p.k === 'edit') ed().up(); else if (p.k === 'btn') check(); else if (p.k === 'cell') call(p.id);
  }
  function drop0() { press = null; if (Ew) Ew.cancel(); Eg.cancel(); }   // 멈춤이나 터치 취소는 누름이 아니다
  function update(dt) {
    t += dt; hideT += dt; Y = frame(); hud(' ', ' '); if (Ew) Ew.locked = phase !== 'write'; Eg.locked = phase !== 'guess';
    if (toast) { toast.t += dt; if (toast.t > (toast.ttl || 2.6)) toast = null; }
    if (perf) rbPerfStep(perf, dt);
    for (const p of fx) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 240 * dt; } fx = fx.filter(p => p.t < p.m);
    if (phase === 'win' && hideT > 1.4) finish();
  }
  function drawGrid(g) {
    const G = Y.grid; if (!G) return;
    for (let id = 0; id < 16; id++) {
      const c = id % G.cols, r = Math.floor(id / G.cols), x = G.x + c * G.cw, y = G.y + r * G.ch, on = called[id] !== undefined, bad = wrongId === id && phase !== 'win', sel = picked === id;
      rbRound(g, x + 2, y + 2, G.cw - 4, G.ch - 4, 8); g.fillStyle = on ? 'rgba(255,246,226,.92)' : 'rgba(255,246,226,.5)'; g.fill(); g.strokeStyle = bad ? '#d9363e' : sel ? '#ffcf1a' : RB_INK; g.lineWidth = bad || sel ? 3 : 1.4; g.stroke();
      rbGuest(g, CAST[id], x + G.cw / 2, y + G.ch - 5, 0.5, { feat: ALL, t: 0 });
      if (on) { const A = called[id].slice(0, 2); A.forEach((a, i) => { rbDot(g, x + G.cw - 9 - i * 13, y + 9, 7, '#fff', RB_INK, 1); rbIcon(g, 'a', a, x + G.cw - 9 - i * 13, y + 9, 5); }); if (!A.length) { rbDot(g, x + G.cw - 9, y + 9, 6, '#fff', RB_INK, 1); g.strokeStyle = RB_INK; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x + G.cw - 12, y + 9); g.lineTo(x + G.cw - 6, y + 9); g.stroke(); } }
    }
  }
  function draw() {
    const g = cx; g.save(); g.scale(1 / scale, 1 / scale); Y = frame(); rbBg(g, Y.Wc, Y.Hc);
    if (phase === 'hide') { rbBar(g, Y, '폰을 넘기세요', null); const W2 = Y.Wc, H2 = Y.Hc; rbRound(g, W2 / 2 - 140, H2 * 0.3, 280, 150, 16); g.fillStyle = RB_PAPER; g.fill(); g.strokeStyle = RB_INK; g.lineWidth = 3; g.stroke(); g.fillStyle = RB_INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = RB_F(26); g.fillText('명령을 가렸다', W2 / 2, H2 * 0.3 + 44); g.font = RB_G(22); g.fillText('둘째에게 폰을 넘기세요', W2 / 2, H2 * 0.3 + 92); rbButton(g, Y.btn, '받았다', '#ffd23e'); g.restore(); return; }
    const text = phase === 'write' ? '몰래 명령을 짜서 가리자. 불러 보면 확인할 수 있다.' : phase === 'lose' ? '세 번 틀렸다. 답은 이것이었다.' : two ? '누구든 불러서 알아맞히자. 남은 ' + left() + '번' : '로봇이 몰래 명령을 받았다. 불러서 알아맞히자. 남은 ' + left() + '번';
    rbPerfDraw(g, Y.S, perf, t, level === 2 ? 2 : 1, SC.name); drawGrid(g); rbBar(g, Y, text, null);
    const E = ed(); E.draw(g, { t, lit: perf ? perf.lit : -1, litK: perf ? perf.litK : 1, hit: perf && !perf.done ? perf.hit : null, boxLit: false }); E.drawTray(g, phase === 'win' || phase === 'lose' ? 0 : 1, { t }); E.drawDrag(g);
    rbButton(g, Y.btn, phase === 'write' ? '가리기' : '이거지!', phase === 'write' ? '#c8b6ff' : '#ffd23e', press && press.k === 'btn' ? 0.96 : 1);
    if (phase === 'lose' && reveal) { const w = Math.min(Y.Wc - 16, 344), x = (Y.Wc - w) / 2, y = Y.S.y + 10; g.font = RB_G(19); const L = rbWrap(g, reveal, w - 20), h = 20 + L.length * 24; rbRound(g, x, y, w, h, 12); g.fillStyle = '#fff3a8'; g.fill(); g.strokeStyle = RB_INK; g.lineWidth = 2.4; g.stroke(); g.fillStyle = RB_INK; g.textAlign = 'left'; g.textBaseline = 'top'; L.forEach((l, i) => g.fillText(l, x + 10, y + 10 + i * 24)); }
    if (toast) { const a = Math.min(1, toast.t * 5); g.save(); g.globalAlpha = a; g.font = RB_F(19); const w = Math.min(Y.Wc - 16, g.measureText(toast.text).width + 34), x = (Y.Wc - w) / 2, y = Y.S.y + Y.S.h - 40; rbRound(g, x, y, w, 32, 9); g.fillStyle = '#fff3a8'; g.fill(); g.strokeStyle = '#b88a1a'; g.lineWidth = 2; g.stroke(); g.fillStyle = RB_INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(toast.text, x + w / 2, y + 17, w - 20); g.restore(); }
    g.restore();
  }
  const api = {
    update, draw, score: () => 0, unit: '', best: 'robotbest', mid: () => SC.name + ' 비밀 명령', key() {},
    down: down0, move: move0, up: () => (over() ? drop0() : up0()), cancel: drop0,
    test: { get phase() { return phase; }, secret: () => secret, guess: () => Pg, write: () => Pw, frame, call, check, used: () => used, left, tries: () => tries, SC, E: () => ed(), called: () => called, perf: () => perf, cfg, two, level, wrongId: () => wrongId, dull: () => dull },
  };
  return api;
}

Games.robot = function (arg) {
  arg = arg | 0;
  if (arg === 12) return rbSceneGame();
  if (arg >= 20) return rbSecretGame(arg);
  return rbBoothGame(arg);
};

// ---- 고르는 화면: 장터
function rbFairSay(b) {
  const n = rbDone(b);
  return b.end ? '버스에 탔다. 그래도 장터는 남아 있다.' : n >= 11 ? '해가 졌다. 마지막 줄만 남았다.' : n >= 4 ? '로봇이 몰래 명령을 받았대. 알아맞혀 봐.' : n >= 1 ? '적힌 그대로만 한다. 더도 덜도 안 한다.' : '장터 날이다. 로봇에게 할 일을 적어 주자.';
}
function rbFair(to) {
  openPage('fair');
  const b = rbBook(), n = rbDone(b), open = opened('robot', b.s.map(m => m & 1)), now = b.s.findIndex((m, i) => open[i] && !(m & 1)), stars = b.s.reduce((a, m) => a + rbStarN(m), 0), last = b.s[11] & 1 && !b.end;
  $('fairstars').textContent = '별 ' + stars + '/' + RB_BOOTHS.length * 3; $('fairsay').textContent = rbFairSay(b);
  { const c = $('fairface'), g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.save(); g.scale(2, 2); rbDot(g, 33, 33, 31, '#e6c58f', RB_INK, 2.4); rbBody(g, 33, 60, 0.6, { t: 0, look: -0.5 }); g.restore(); }
  $('booths').innerHTML = RB_BOOTHS.map((B, i) => '<button data-booth="' + i + '"' + (open[i] ? '' : ' disabled') + ' class="' + (b.s[i] & 1 ? 'lit' : '') + (i === now ? ' now' : '') + '" aria-label="' + (i + 1) + '번 부스 ' + (open[i] ? B.name : '잠김') + '"><canvas width="184" height="184"></canvas><b>' + (open[i] ? B.name : (i + 1) + '번 부스') + '</b><i>' + (i === 11 && last ? '<em>막차</em>' : [0, 1, 2].map(k => '<u' + (b.s[i] >> k & 1 ? ' class="on"' : '') + '></u>').join('')) + '</i></button>').join('');
  [...$('booths').querySelectorAll('canvas')].forEach((c, i) => {
    const g = c.getContext('2d'), B = RB_BOOTHS[i]; g.scale(2, 2); const sky = RB_SKY[B.sky]; g.save(); rbRound(g, 2, 2, 88, 88, 12); g.clip();
    const gr = g.createLinearGradient(0, 0, 0, 90); gr.addColorStop(0, open[i] ? sky[0] : '#8d7a5e'); gr.addColorStop(1, open[i] ? sky[1] : '#a89270'); g.fillStyle = gr; g.fillRect(0, 0, 92, 92); g.fillStyle = open[i] ? RB_KRAFT : '#9a845f'; g.fillRect(0, 70, 92, 22);
    for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(8 + k * 19, 4); g.lineTo(20 + k * 19, 4); g.lineTo(14 + k * 19, 15); g.closePath(); g.fillStyle = open[i] ? RB_FLAG[k] : '#86745a'; g.fill(); }
    if (open[i]) { castHead(g, CAST[B.who], 32, 52, 1.0); rbBody(g, 66, 78, 0.5, { t: 1 + i, look: -0.6 }); } else { g.fillStyle = 'rgba(255,246,226,.5)'; g.font = '36px "Do Hyeon"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 46, 48); }
    g.restore(); rbRound(g, 2, 2, 88, 88, 12); g.strokeStyle = RB_INK; g.lineWidth = 2.4; g.stroke();
    if (open[i]) { rbDot(g, 13, 13, 10, '#fff6e2', RB_INK, 1.6); g.fillStyle = RB_INK; g.font = '14px "Do Hyeon"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i + 1, 13, 14); }
  });
  const seen = rbBits(b.oops); $('rboopshd').textContent = '난리 수첩 ' + seen + '/' + RB_OOPS.length;
  $('rboops').innerHTML = RB_OOPS.map((o, i) => b.oops >> i & 1 ? '<li class="yes"><b>' + o.name + '</b></li>' : '<li class="no"><b>' + '가'.repeat(o.name.length) + '</b><span>' + o.tip + '</span></li>').join('');
  const secOpen = n >= 4;
  $('secsay').textContent = secOpen ? '로봇이 몰래 받은 명령을 알아맞힌다. 누구든 불러 보면 된다.' : '부스 넷을 끝내면 로봇이 몰래 명령을 받는다.';
  $('secs').innerHTML = RB_SECRET.map((S, i) => '<button data-sec="' + i + '"' + (secOpen ? '' : ' disabled') + ' aria-label="비밀 명령 ' + S.name + '"><b>' + S.name + '</b><span>' + (secOpen ? (b.sec[i] ? b.sec[i] + '번 풀었다' : '부를 수 ' + S.calls) : '잠김') + '</span></button>').join('');
  $('fairtwo').disabled = !secOpen; $('fairtwo').textContent = secOpen ? '둘이 하기' : '부스 넷을 끝내면'; $('fair').scrollTop = 0;
}
$('fairback').onclick = () => menu();
$('booths').onclick = e => { const b = e.target.closest('[data-booth]'); if (!b || b.disabled) return; const i = +b.dataset.booth, bk = rbBook(); start('robot', i === 11 && bk.s[11] & 1 && !bk.end ? 12 : i); };
$('secs').onclick = e => { const b = e.target.closest('[data-sec]'); if (b && !b.disabled) start('robot', 20 + +b.dataset.sec); };
$('fairtwo').onclick = () => { if (!$('fairtwo').disabled) start('robot', 30); };
