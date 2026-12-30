// 꼬물이는 시키는 대로: 그림과 화면. 셈(germ-sim.js)은 DOM도 core.js도 모른다. 여기서만 화면에 그린다.
// 게임 안의 좌표는 모두 CSS 픽셀이다(그릴 때 core의 배율을 되돌린다). 그래야 누를 것이 어느 폰에서나 44px 이상이다.

// ---- 기록: 별 비트(1 성공 2 특별 4 줄 아끼기), 사고 비트, 이긴 친구 비트, 실험마다 마지막 고리, 끝을 보았나
const GE_FREE = 12, GE_CUPK = 13;   // 놀이 접시, 대회·겨루기가 쓰는 고리 자리
function gePack(p, cfg) {   // 망가진 고리는 고쳐서 돌려준다. 고리마다 [[언제, 무엇], ...] 줄 수만큼
  if (!Array.isArray(p)) return null;
  return cfg.map((c, k) => { const q = Array.isArray(p[k]) ? p[k] : []; return Array.from({ length: c.rows }, (_, i) => { const r = q[i]; return Array.isArray(r) ? [GE_WHEN[r[0]] && c.when.includes(r[0]) ? r[0] : null, GE_DO[r[1]] && c.do.includes(r[1]) ? r[1] : null] : [null, null]; }); });
}
function geCfg(no) {   // 고리마다 {rows, when, do, ans}. 고리가 둘인 실험은 둘, 아니면 하나
  if (no === GE_CUPK) return [{ rows: GE_CUP.rows, when: GE_CUP.when, do: GE_CUP.do, ans: [] }];
  if (no >= GE_LABS.length) { const w = Object.keys(GE_WHEN), d = Object.keys(GE_DO); return [{ rows: 3, when: w, do: d, ans: [] }]; }
  const L = GE_LABS[no];
  return L.kinds === 2 ? [0, 1].map(k => ({ rows: L.rows[k], when: L.when[k], do: L.do[k], ans: L.ans[k] })) : [{ rows: L.rows, when: L.when, do: L.do, ans: L.ans }];
}
function geBook() {
  let b = null; try { b = JSON.parse(save.get('germbook')); } catch (e) {}
  if (!b || typeof b !== 'object') b = {};
  const num = (v, hi) => clamp(Math.floor(+v) || 0, 0, hi), s = Array.isArray(b.s) ? b.s : [], prog = {};
  if (b.prog && typeof b.prog === 'object') for (let i = 0; i <= GE_CUPK; i++) { const p = gePack(b.prog[i], geCfg(i)); if (p) prog[i] = p; }
  return { s: GE_LABS.map((_, i) => num(s[i], 7)), oops: num(b.oops, (1 << GE_OOPS.length) - 1), pals: num(b.pals, (1 << GE_PALS.length) - 1), prog, end: b.end ? 1 : 0 };
}
const geSaveBook = b => save.set('germbook', JSON.stringify(b));
const geStarN = m => (m & 1) + (m >> 1 & 1) + (m >> 2 & 1), geBits = n => { let k = 0; while (n) { k += n & 1; n >>= 1; } return k; };
const geDone = b => b.s.filter(m => m & 1).length;

// ---- 조각의 모습. [짧은 글, 색]. 언제 조각은 파랑 계열 바탕에 오른쪽이 튀어나오고, 무엇을 조각은 살구 바탕에 왼쪽이 파인다
const GE_PW = { al: ['늘', '#7e96b5'], li: ['빛', '#f0b400'], re: ['빨강', '#e5503a'], bl: ['파랑', '#3f86e8'], fr: ['친구', '#3fae6b'], st: ['낯선', '#9a63d8'], fu: ['배불러', '#ef8a2f'] };
const GE_PX = { go: ['따라', '#e5628a'], ru: ['도망', '#1f9f90'], ea: ['먹기', '#ef8a2f'], di: ['나눠', '#3fae6b'], mr: ['빨강뿜', '#e5503a'], mb: ['파랑뿜', '#3f86e8'], ro: ['돌', '#7f8591'], gl: ['반짝', '#f0b400'] };
const GE_INK = '#16233f', GE_CREAM = '#fff3df';
const geNote = (k, d) => (d ? GE_PX[k] : GE_PW[k]);
function geDot(g, x, y, r, f, s, lw) { g.beginPath(); g.arc(x, y, r, 0, 6.2832); if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = s; g.lineWidth = lw || 1.6; g.stroke(); } }
// 조각 그림 하나. (x, y)가 가운데, s는 반쪽 크기
function geIcon(g, d, k, x, y, s) {
  const c = geNote(k, d)[1]; g.save(); g.translate(x, y); g.lineCap = g.lineJoin = 'round'; g.lineWidth = Math.max(1.4, s * 0.13); g.strokeStyle = GE_INK;
  if (!d && k === 'al') { g.strokeStyle = c; g.lineWidth = s * 0.24; g.beginPath(); g.arc(-s * 0.46, 0, s * 0.46, 0, 6.2832); g.moveTo(s * 0.92, 0); g.arc(s * 0.46, 0, s * 0.46, 0, 6.2832); g.stroke(); }
  else if (!d && k === 'li') { g.strokeStyle = c; for (let i = 0; i < 8; i++) { const a = i * 0.785; g.beginPath(); g.moveTo(Math.cos(a) * s * 0.62, Math.sin(a) * s * 0.62); g.lineTo(Math.cos(a) * s * 0.98, Math.sin(a) * s * 0.98); g.stroke(); } geDot(g, 0, 0, s * 0.45, c, GE_INK, s * 0.12); }
  else if (!d && k === 're') { geDot(g, 0, s * 0.08, s * 0.7, c, GE_INK, s * 0.12); geDot(g, -s * 0.25, -s * 0.12, s * 0.17, 'rgba(255,255,255,.85)'); geDot(g, s * 0.38, s * 0.42, s * 0.13, '#fff7'); }
  else if (!d && k === 'bl') { geDot(g, 0, 0, s * 0.74, c, GE_INK, s * 0.12); geDot(g, -s * 0.2, -s * 0.18, s * 0.26, null, '#fff', s * 0.12); geDot(g, s * 0.3, s * 0.28, s * 0.16, null, '#fff', s * 0.1); }
  else if (!d && k === 'fr') { for (const q of [-1, 1]) { geDot(g, q * s * 0.42, s * 0.05, s * 0.44, c, GE_INK, s * 0.12); geDot(g, q * s * 0.42 - s * 0.1, -s * 0.05, s * 0.07, GE_INK); geDot(g, q * s * 0.42 + s * 0.12, -s * 0.05, s * 0.07, GE_INK); } }
  else if (!d && k === 'st') { geDot(g, 0, s * 0.12, s * 0.62, c, GE_INK, s * 0.12); geDot(g, 0, 0, s * 0.3, '#fff', GE_INK, s * 0.09); geDot(g, s * 0.06, 0, s * 0.13, GE_INK); g.beginPath(); g.moveTo(-s * 0.25, -s * 0.5); g.lineTo(-s * 0.4, -s * 0.9); g.moveTo(s * 0.25, -s * 0.5); g.lineTo(s * 0.4, -s * 0.9); g.stroke(); }
  else if (!d && k === 'fu') { geDot(g, 0, s * 0.1, s * 0.72, c, GE_INK, s * 0.12); geDot(g, s * 0.12, s * 0.2, s * 0.22, '#ffd7a0'); geDot(g, -s * 0.5, -s * 0.62, s * 0.1, c); geDot(g, s * 0.5, -s * 0.66, s * 0.1, c); }
  else if (d && k === 'go') { g.strokeStyle = c; g.lineWidth = s * 0.26; g.beginPath(); g.moveTo(-s * 0.95, s * 0.18); g.quadraticCurveTo(-s * 0.65, -s * 0.4, -s * 0.35, s * 0.1); g.quadraticCurveTo(-s * 0.1, s * 0.5, s * 0.25, 0); g.stroke(); g.fillStyle = c; g.beginPath(); g.moveTo(s * 0.2, -s * 0.5); g.lineTo(s * 0.98, 0); g.lineTo(s * 0.2, s * 0.5); g.closePath(); g.fill(); g.stroke(); }
  else if (d && k === 'ru') { g.strokeStyle = c; g.lineWidth = s * 0.26; for (const q of [-0.45, 0, 0.45]) { g.beginPath(); g.moveTo(-s * 0.2, q * s); g.lineTo(s * 0.9, q * s); g.stroke(); } g.fillStyle = c; g.beginPath(); g.moveTo(-s * 0.1, -s * 0.62); g.lineTo(-s * 0.98, 0); g.lineTo(-s * 0.1, s * 0.62); g.closePath(); g.fill(); g.strokeStyle = GE_INK; g.lineWidth = s * 0.12; g.stroke(); }
  else if (d && k === 'ea') { g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, s * 0.92, 0.55, 6.2832 - 0.55); g.closePath(); g.fill(); g.stroke(); geDot(g, -s * 0.12, -s * 0.46, s * 0.12, GE_INK); }
  else if (d && k === 'di') { geDot(g, -s * 0.42, 0, s * 0.5, c, GE_INK, s * 0.12); geDot(g, s * 0.42, 0, s * 0.5, c, GE_INK, s * 0.12); g.strokeStyle = '#fff'; g.lineWidth = s * 0.14; g.beginPath(); g.moveTo(0, -s * 0.3); g.lineTo(0, s * 0.3); g.stroke(); }
  else if (d && (k === 'mr' || k === 'mb')) { g.fillStyle = '#d9d3c4'; g.fillRect(-s * 0.24, -s * 0.05, s * 0.48, s * 0.8); g.strokeRect(-s * 0.24, -s * 0.05, s * 0.48, s * 0.8); geDot(g, 0, -s * 0.34, s * 0.3, c, GE_INK, s * 0.1); geDot(g, s * 0.34, -s * 0.74, s * 0.2, c); geDot(g, -s * 0.3, -s * 0.78, s * 0.16, c); }
  else if (d && k === 'ro') { g.fillStyle = c; g.beginPath(); g.moveTo(-s * 0.9, s * 0.55); g.lineTo(-s * 0.7, -s * 0.2); g.lineTo(-s * 0.2, -s * 0.8); g.lineTo(s * 0.5, -s * 0.6); g.lineTo(s * 0.95, s * 0.1); g.lineTo(s * 0.7, s * 0.7); g.closePath(); g.fill(); g.stroke(); g.strokeStyle = '#fff8'; g.lineWidth = s * 0.1; g.beginPath(); g.moveTo(-s * 0.2, -s * 0.5); g.lineTo(0, 0); g.lineTo(-s * 0.3, s * 0.4); g.stroke(); }
  else if (d && k === 'gl') { g.strokeStyle = c; g.lineWidth = s * 0.14; for (let i = 0; i < 7; i++) { const a = -2.7 + i * 0.4; g.beginPath(); g.moveTo(Math.cos(a) * s * 0.7, -s * 0.15 + Math.sin(a) * s * 0.7); g.lineTo(Math.cos(a) * s * 1, -s * 0.15 + Math.sin(a) * s * 1); g.stroke(); } geDot(g, 0, -s * 0.15, s * 0.5, c, GE_INK, s * 0.12); g.fillStyle = '#9aa3b0'; g.fillRect(-s * 0.22, s * 0.35, s * 0.44, s * 0.4); g.strokeRect(-s * 0.22, s * 0.35, s * 0.44, s * 0.4); }
  g.restore();
}
// 조각의 몸. 언제(d=false)는 오른쪽이 튀어나오고 무엇을(d=true)은 왼쪽이 파인다. (x, y) 왼쪽 위
function gePath(g, d, x, y, w, h, r, b) {
  g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.arcTo(x + w, y, x + w, y + r, r);
  if (!d) { g.lineTo(x + w, y + h / 2 - b); g.arc(x + w, y + h / 2, b, -1.5708, 1.5708, false); }
  g.lineTo(x + w, y + h - r); g.arcTo(x + w, y + h, x + w - r, y + h, r); g.lineTo(x + r, y + h); g.arcTo(x, y + h, x, y + h - r, r);
  if (d) { g.lineTo(x, y + h / 2 + b); g.arc(x, y + h / 2, b, 1.5708, -1.5708, true); }
  g.lineTo(x, y + r); g.arcTo(x, y, x + r, y, r); g.closePath();
}
// 조각 하나(바탕, 그림, 글). big이면 고리 칸에 낀 큰 모습(그림 옆에 글), 아니면 그림 밑에 글
function gePiece(g, d, k, x, y, w, h, o) {
  o = o || {}; const n = geNote(k, d), c = n[1], b = Math.min(6, h * 0.14);
  g.save(); if (o.sc && o.sc !== 1) { g.translate(x + w / 2, y + h / 2); g.scale(o.sc, o.sc); g.translate(-x - w / 2, -y - h / 2); }
  gePath(g, d, x, y, w, h, 9, b); g.fillStyle = d ? '#ffe9c9' : '#d8ecfb'; g.fill(); g.strokeStyle = o.hot ? '#ffd23e' : GE_INK; g.lineWidth = o.hot ? 3.4 : 2; g.stroke();
  g.fillStyle = c; g.globalAlpha = 0.9; gePath(g, d, x + 2, y + h - 5, w - 4, 3.5, 1.5, 0); g.fill(); g.globalAlpha = 1;   // 색 띠
  g.fillStyle = GE_INK; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (o.row) { geIcon(g, d, k, x + (d ? 11 : 6) + h * 0.3, y + h / 2 - 1, h * 0.27); let f = 15; g.font = f + 'px "Do Hyeon"'; const room = w - h * 0.6 - 18; while (g.measureText(n[0]).width > room && f > 10) g.font = --f + 'px "Do Hyeon"'; g.textAlign = 'left'; g.fillText(n[0], x + (d ? 11 : 6) + h * 0.62, y + h / 2 - 1); }
  else { geIcon(g, d, k, x + w / 2 + (d ? 2 : -1), y + h * 0.33, Math.min(w, h) * 0.22); let f = 13; g.font = f + 'px "Do Hyeon"'; while (g.measureText(n[0]).width > w - 6 && f > 9) g.font = --f + 'px "Do Hyeon"'; g.fillText(n[0], x + w / 2 + (d ? 2 : -1), y + h * 0.68); }
  g.restore();
}

// ---- 꼬물이의 모습. 끼운 행동에 따라 생김새가 바뀐다
const geLooks = new WeakMap();
function geLook(P) {
  let L = geLooks.get(P); if (L) return L;
  const R = P.filter(Boolean), has = k => R.some(r => r[1] === k);
  L = { n: R.length, tail: has('go'), feet: has('ru'), mouth: has('ea'), pinch: has('di'), mr: has('mr'), mb: has('mb'), stone: has('ro'), bulb: has('gl'), cols: R.map(r => GE_PX[r[1]][1]) };
  geLooks.set(P, L); return L;
}
const geNone = [];   // 고리가 비었다
// 이름은 첫 줄에서만 저절로 지어진다
function geName(P) {
  const r = (P || []).find(r => r && r[0] && r[1]); if (!r) return '아직 아무것도 모르는 꼬물이';
  const A = { li: '빛', re: '빨강', bl: '파랑', fr: '친구', st: '낯선 애', fu: '배부르면' }[r[0]] || '', al = r[0] === 'al', d = r[1];
  if (d === 'go') return al ? '늘 빙빙 꼬물이' : A + ' 졸졸이';
  if (d === 'ru') return al ? '늘 뛰는 꼬물이' : A + ' 무서워하는 꼬물이';
  if (d === 'ea') return al ? '아무거나 먹보' : A + ' 먹보';
  if (d === 'di') return al ? '늘 나누는 꼬물이' : r[0] === 'fu' ? '배부르면 나누는 꼬물이' : A + ' 보면 나누는 꼬물이';
  if (d === 'mr') return '빨강 방귀쟁이';
  if (d === 'mb') return '파랑 방귀쟁이';
  if (d === 'ro') return al ? '늘 굳는 꼬물이' : A + ' 보면 굳는 꼬물이';
  return r[0] === 'li' ? '빛 받으면 켜지는 꼬물이' : al ? '혼자 켜지는 꼬물이' : A + ' 보면 켜지는 꼬물이';
}
// 사고마다 일지에 적는 한 줄
const GE_OOPSLINE = { tail: '빙빙 돌았다. 못 잡았다.', stone: '다 같이 굳었다. 아무도 못 움직인다.', bite: '친구를 먹어 버렸다. 시킨 대로.', soap: '파란 데로 줄줄이 갔다. 펑.', flood: '접시가 넘쳤다.', fast: '배고픈데 나누라고만 했다.', snot: '콧물이 접시에 가득 찼다.', cheer: '서로 부르며 한 덩어리가 됐다.', apart: '서로 무서워 가장자리로 갔다.', night: '불이 밤새 안 꺼졌다.', jail: '돌이 둘러싸서 갇혔다.', rest: '아무것도 안 시켰다. 열중쉬어.' };
const GE_BODY = '#ffc7a6', GE_ROCK = '#a4a9b4';
// 꼬물이 하나. (x, y) 가운데, R 반지름. o: dir 보는 쪽, v 빠르기(0~1), look, col, t 시각, id, gaze [dx,dy], full, bite, stone, glow, hop(0~1 폴짝), eyes 0 보통 1 감김 2 놀람, on [켜진 줄], dim
function geGerm(g, x, y, R, o) {
  R *= o.big || 1; const fr = o.fresh || {}, fz = k => (fr[k] ? 1 + 0.8 * Math.sin(Math.min(1, fr[k]) * 1.5708) : 1);
  const L = o.look || geLook(geNone), t = o.t || 0, id = o.id || 0, sp = clamp(o.v || 0, 0, 1), hop = o.hop > 0 && o.hop < 1 ? Math.sin(o.hop * 3.1416) : 0, stone = o.stone;
  const blink = !stone && ((t * 0.9 + id * 1.37) % 3.1) > 3.0, face = [Math.cos(o.dir || 0) * 0.16 * R, Math.sin(o.dir || 0) * 0.1 * R];
  g.save(); g.translate(x, y - hop * R * 0.9); g.scale(1 - hop * 0.12 + (o.full ? 0.06 : 0), 1 + hop * 0.3 + (o.full ? 0.05 : 0)); g.lineJoin = g.lineCap = 'round';
  const lw = Math.max(1, R * 0.14), ink = 'rgba(122,70,70,.62)';
  // 꼬리: 따라간다를 끼우면 긴 꼬리가 달리고 걸을 때 살랑인다
  if (L.tail && !stone) {
    const a = (o.dir || 0) + 3.1416, sx = Math.cos(a), sy = Math.sin(a), px = -sy, py = sx; g.beginPath();
    for (let i = 0; i <= 8; i++) { const u = i / 8, w = Math.sin(t * 9 - i * 0.9 + id) * R * 0.32 * u * (0.5 + sp); g.lineTo(sx * (R * 0.8 + u * R * 1.5 * fz('tail')) + px * w, sy * (R * 0.8 + u * R * 1.5 * fz('tail')) + py * w); }
    g.strokeStyle = ink; g.lineWidth = lw * 2.4; g.stroke(); g.strokeStyle = o.col || GE_BODY; g.lineWidth = lw * 1.3; g.stroke();
  }
  // 발 여섯: 도망간다를 끼우면 아래에 자잘한 발이 나와 달린다
  if (L.feet && !stone) for (let i = 0; i < 6; i++) { const side = i % 2 ? 1 : -1, row = (i >> 1) - 1, ph = Math.sin(t * (8 + sp * 14) + i * 2.1) * R * 0.18, fx = side * R * 0.62 + side * R * 0.18 * fz('feet'), fy = row * R * 0.46 + R * 0.45 * fz('feet'); g.beginPath(); g.moveTo(side * R * 0.5, row * R * 0.42 + R * 0.35); g.lineTo(fx + side * R * 0.2, fy + ph); g.strokeStyle = ink; g.lineWidth = lw * 2.2; g.stroke(); g.strokeStyle = GE_CREAM; g.lineWidth = lw * 0.9; g.stroke(); }
  // 몸: 가는 쪽으로 늘어나고, 나눈다를 끼우면 허리가 잘록하다
  const N = 14, sx = 1 + sp * 0.22 + (o.bite > 0 ? 0.05 : 0), sy = 1 / sx, dr = o.dir || 0, cd = Math.cos(dr), sd = Math.sin(dr), P = [];
  for (let i = 0; i < N; i++) {
    const a = i / N * 6.2832, aw = a + dr, wob = 1 + 0.045 * Math.sin(t * 2.4 + i * 1.9 + id), pin = L.pinch ? 1 + 0.14 * fz('pinch') * Math.cos(2 * a) : 1, belly = o.full && Math.sin(aw) > 0.2 ? 1.13 : 1, ch = o.bite > 0 && Math.abs(Math.sin(a)) > 0.7 ? 1.1 : 1;
    const r = R * wob * pin * belly * ch, lx = Math.cos(a) * r * sx, ly = Math.sin(a) * r * sy; P.push([lx * cd - ly * sd, lx * sd + ly * cd]);   // 몸은 가는 쪽으로 늘어난다. 얼굴은 늘 똑바로
  }
  g.beginPath(); for (let i = 0; i <= N; i++) { const p = P[i % N], q = P[(i + 1) % N], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; if (!i) g.moveTo(mx, my); else g.quadraticCurveTo(p[0], p[1], mx, my); } g.closePath();
  g.fillStyle = stone ? GE_ROCK : o.col || GE_BODY; g.fill(); g.strokeStyle = ink; g.lineWidth = lw * 2.2; g.stroke(); g.strokeStyle = stone ? '#e9ecf2' : GE_CREAM; g.lineWidth = lw * 1.1; g.stroke();
  if (!stone) { g.fillStyle = 'rgba(255,255,255,.36)'; g.beginPath(); g.ellipse(-R * 0.3, -R * 0.42, R * 0.32, R * 0.17, -0.5, 0, 6.2832); g.fill(); }
  else { g.strokeStyle = '#6e7480'; g.lineWidth = lw * 0.8; g.beginPath(); g.moveTo(R * 0.1, -R * 0.2); g.lineTo(-R * 0.1, R * 0.15); g.lineTo(R * 0.2, R * 0.4); g.stroke(); }
  // 속이 비쳐 보이는 구슬 고리. 지금 듣는 줄의 구슬이 커지고 밝아진다
  if (R > 7 && L.n && !stone) { const n = Math.min(L.n, 4); for (let i = 0; i < n; i++) { const a = -1.5708 + i / n * 6.2832 + t * 0.4, on = o.on && o.on.includes(i); geDot(g, Math.cos(a) * R * 0.42, R * 0.2 + Math.sin(a) * R * 0.3, R * (on ? 0.17 : 0.11), on ? '#fff3a0' : L.cols[i] || '#fff', 'rgba(60,40,60,.5)', 0.7); } }
  // 볼: 빨강·파랑을 뿜는다를 끼우면 그 색 볼이 생긴다
  if (L.mr || L.mb) { g.save(); g.translate(0, R * 0.22); g.scale(fz('mr'), fz('mr')); g.translate(0, -R * 0.22); if (L.mr) geDot(g, -R * 0.62, R * 0.22, R * 0.2, 'rgba(229,80,58,.75)'); if (L.mb) geDot(g, R * 0.62, R * 0.22, R * 0.2, 'rgba(63,134,232,.75)'); if (L.mr && !L.mb) geDot(g, R * 0.62, R * 0.22, R * 0.2, 'rgba(229,80,58,.75)'); if (L.mb && !L.mr) geDot(g, -R * 0.62, R * 0.22, R * 0.2, 'rgba(63,134,232,.75)'); g.restore(); }
  // 굴뚝
  if ((L.mr || L.mb) && !stone) { g.save(); g.translate(0, -R * 0.9); g.scale(fz('mr'), fz('mr')); g.translate(0, R * 0.9); const c = L.mr && L.mb ? '#a55bd4' : L.mr ? '#e5503a' : '#3f86e8'; g.fillStyle = '#c9c2b2'; g.strokeStyle = ink; g.lineWidth = lw; g.fillRect(-R * 0.18, -R * 1.42, R * 0.36, R * 0.55); g.strokeRect(-R * 0.18, -R * 1.42, R * 0.36, R * 0.55); g.fillStyle = c; g.fillRect(-R * 0.18, -R * 1.2, R * 0.36, R * 0.12); const u = (t * 1.3 + id * 0.37) % 1; if (!calm) geDot(g, Math.sin(u * 6) * R * 0.2, -R * (1.5 + u * 0.8), R * 0.2 * (1 - u * 0.5), c); g.restore(); }
  // 돌 모자
  if (L.stone) { g.save(); g.translate(0, -R * 0.8); g.scale(fz('stone'), fz('stone')); g.translate(0, R * 0.8); g.fillStyle = GE_ROCK; g.strokeStyle = ink; g.lineWidth = lw; g.beginPath(); g.moveTo(-R * 0.55, -R * 0.78); g.quadraticCurveTo(-R * 0.45, -R * 1.5, R * 0.1, -R * 1.42); g.quadraticCurveTo(R * 0.6, -R * 1.3, R * 0.58, -R * 0.78); g.closePath(); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(-R * 0.25, -R * 1.2, R * 0.2, R * 0.1); g.restore(); }
  // 더듬이와 전구
  if (o.flag && !stone) { g.strokeStyle = ink; g.lineWidth = lw * 1.1; g.beginPath(); g.moveTo(-R * 0.2, -R * 0.85); g.lineTo(-R * 0.2, -R * 1.75); g.stroke(); g.fillStyle = '#ff7a59'; g.beginPath(); g.moveTo(-R * 0.2, -R * 1.75); g.lineTo(R * 0.6, -R * 1.5); g.lineTo(-R * 0.2, -R * 1.25); g.closePath(); g.fill(); g.stroke(); }
  if (L.bulb && !stone) { g.save(); g.translate(R * 0.4, -R * 1); g.scale(fz('bulb'), fz('bulb')); g.translate(-R * 0.4, R * 1); g.strokeStyle = ink; g.lineWidth = lw * 1.2; g.beginPath(); g.moveTo(R * 0.25, -R * 0.9); g.quadraticCurveTo(R * 0.7, -R * 1.2, R * 0.62, -R * 1.5); g.stroke(); const lit = o.glow; if (lit) geDot(g, R * 0.62, -R * 1.6, R * 0.62, 'rgba(255,225,90,.38)'); geDot(g, R * 0.62, -R * 1.6, R * 0.3, lit ? '#fff0a0' : '#e6e0c0', ink, lw * 0.8); g.restore(); }
  // 눈과 입
  const ex = R * 0.34, ey = -R * 0.12, fx = face[0], fy = face[1];
  if (stone || blink || o.eyes === 1) { g.strokeStyle = GE_INK; g.lineWidth = lw * 1.1; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(q * ex + fx - R * 0.14, ey + fy); g.lineTo(q * ex + fx + R * 0.14, ey + fy + (stone ? R * 0.08 : 0)); g.stroke(); } }
  else for (const q of [-1, 1]) { const big = o.eyes === 2 ? 1.25 : 1; geDot(g, q * ex + fx, ey + fy, R * 0.25 * big, '#fff', 'rgba(60,40,60,.6)', 0.9); const gz = o.gaze || [cd * 0.7, sd * 0.7], gl = Math.hypot(gz[0], gz[1]) || 1, k = Math.min(1, gl) * R * 0.1; geDot(g, q * ex + fx + gz[0] / gl * k, ey + fy + gz[1] / gl * k, R * 0.13 * big, GE_INK); }
  const my = R * 0.34 + fy;
  if (stone) { g.strokeStyle = GE_INK; g.lineWidth = lw; g.beginPath(); g.moveTo(-R * 0.1 + fx, my); g.lineTo(R * 0.1 + fx, my); g.stroke(); }
  else if (o.gape > 0) { const q = o.gape, w = R * 0.42 * (0.7 + 0.5 * q), hh = R * (0.1 + 0.42 * q); g.fillStyle = '#7a2e3a'; g.strokeStyle = GE_INK; g.lineWidth = lw * 0.9; g.beginPath(); g.ellipse(fx, my + R * 0.06, w, hh, 0, 0, 6.2832); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-w * 0.6 + fx, my + R * 0.06 - hh * 0.8); g.lineTo(-w * 0.2 + fx, my + R * 0.06 - hh * 0.8); g.lineTo(-w * 0.4 + fx, my + R * 0.06 - hh * 0.2); g.closePath(); g.fill(); }
  else if (o.bite > 0 || (L.mouth && (o.eyes !== 1))) {   // 큰 입. 먹는 중에는 짝짝 벌어진다
    const open = o.bite > 0 ? 0.55 + 0.45 * Math.abs(Math.sin(t * 16)) : 0.12, w = R * (o.bite > 0 ? 0.38 : 0.3) * fz('mouth');
    g.fillStyle = '#7a2e3a'; g.strokeStyle = GE_INK; g.lineWidth = lw * 0.9; g.beginPath(); g.ellipse(fx, my + R * 0.04, w, R * 0.2 * open + R * 0.06, 0, 0, 6.2832); g.fill(); g.stroke(); if (L.mouth) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-w * 0.5 + fx, my - R * 0.1); g.lineTo(-w * 0.2 + fx, my - R * 0.1); g.lineTo(-w * 0.35 + fx, my + R * 0.04); g.closePath(); g.fill(); }
  } else { g.strokeStyle = GE_INK; g.lineWidth = lw; g.beginPath(); if (o.eyes === 2) g.arc(fx, my + R * 0.06, R * 0.1, 0, 6.2832); else { g.moveTo(-R * 0.16 + fx, my); g.quadraticCurveTo(fx, my + R * 0.16, R * 0.16 + fx, my); } g.stroke(); }
  g.restore();
}

// ---- 접시: 바탕은 한 번 그려 두고 쓴다. 좌표는 모두 접시 칸(360×400)
let geDishPic = null;
function geDishBase() {
  if (geDishPic) return geDishPic;
  const d = 2, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 380 * d; c.height = 420 * d; g.scale(d, d); g.translate(10, 10);
  g.fillStyle = 'rgba(0,0,0,.28)'; rr2(g, -4, 2, 368, 408, 30); g.fill();   // 그림자
  g.fillStyle = '#eaf6fb'; rr2(g, -6, -6, 372, 412, 32); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.stroke();   // 접시 가장자리
  const gr = g.createLinearGradient(0, 0, 360, 400); gr.addColorStop(0, '#dcebf3'); gr.addColorStop(1, '#bfd5e3'); g.fillStyle = gr; rr2(g, 0, 0, 360, 400, 24); g.fill();
  g.save(); rr2(g, 0, 0, 360, 400, 24); g.clip(); g.globalAlpha = 0.5;
  for (let i = 0; i < 90; i++) geDot(g, hash(i * 3.1) * 360, hash(i * 7.7 + 2) * 400, 1 + hash(i + 9) * 2.2, i % 3 ? 'rgba(255,255,255,.55)' : 'rgba(120,160,190,.25)');   // 한천의 알갱이
  g.globalAlpha = 1; g.strokeStyle = 'rgba(70,110,140,.28)'; g.lineWidth = 8; rr2(g, 0, 0, 360, 400, 24); g.stroke();   // 안쪽 그늘
  g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(20, 150); g.quadraticCurveTo(14, 36, 120, 14); g.lineTo(150, 22); g.quadraticCurveTo(48, 54, 52, 150); g.closePath(); g.fill();   // 유리의 번쩍임
  g.restore(); geDishPic = c; return c;
}
function geBlobPath(g, x, y, r, n, seed, t) {
  g.beginPath();
  for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, q = r * (1 + 0.14 * Math.sin(a * 3 + seed) + 0.06 * Math.sin(a * 5 + seed * 2 + (t || 0))), px = x + Math.cos(a) * q, py = y + Math.sin(a) * q; i ? g.lineTo(px, py) : g.moveTo(px, py); }
  g.closePath();
}
// 얼룩. 빨강은 동그란 방울, 파랑은 거품 무늬라서 색만으로 가르지 않는다
function geSpot(g, p, t) {
  const red = p.c === 'r', a = p.a === undefined ? 1 : p.a, r = p.r || 9;
  g.save(); g.globalAlpha = clamp(a, 0, 1);
  if (p.end) {   // 뿜은 향기: 조각조각 번지는 구름
    g.globalAlpha = clamp(a, 0, 1) * 0.55; geDot(g, p.x, p.y, 12 + (1 - a) * 8, red ? 'rgba(229,80,58,.55)' : 'rgba(63,134,232,.55)');
    g.globalAlpha = clamp(a, 0, 1) * 0.9; g.strokeStyle = red ? '#e5503a' : '#3f86e8'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 14; i++) { const u = i / 13 * 7 + t * 2, q = 2 + i * 0.7; g.lineTo(p.x + Math.cos(u) * q, p.y + Math.sin(u) * q); } g.stroke();
  } else {
    geBlobPath(g, p.x, p.y, r, 16, p.id * 1.7, t * 1.5); g.fillStyle = red ? 'rgba(226,72,52,.9)' : 'rgba(64,126,230,.86)'; g.fill(); g.strokeStyle = red ? '#a8301f' : '#2a5db0'; g.lineWidth = 1.6; g.stroke();
    if (red) { for (let i = 0; i < 3; i++) geDot(g, p.x + Math.cos(i * 2.1 + p.id) * r * 0.45, p.y + Math.sin(i * 2.1 + p.id) * r * 0.4, r * 0.2, 'rgba(255,170,150,.9)'); geDot(g, p.x - r * 0.28, p.y - r * 0.3, r * 0.17, 'rgba(255,255,255,.8)'); }
    else { for (let i = 0; i < 3; i++) geDot(g, p.x + Math.cos(i * 2.3 + p.id) * r * 0.42, p.y + Math.sin(i * 2.3 + p.id) * r * 0.4, r * (0.22 - i * 0.03), null, 'rgba(255,255,255,.9)', 1.5); }
  }
  g.restore();
}
function geSoap(g, p, t) {
  const r = p.r * (1 + 0.03 * Math.sin(t * 3 + p.id));
  g.save(); const gr = g.createRadialGradient(p.x - r * 0.3, p.y - r * 0.3, r * 0.1, p.x, p.y, r); gr.addColorStop(0, 'rgba(255,255,255,.75)'); gr.addColorStop(0.7, 'rgba(190,225,255,.35)'); gr.addColorStop(1, 'rgba(120,180,255,.6)');
  geDot(g, p.x, p.y, r, gr, 'rgba(255,255,255,.95)', 2); g.lineWidth = 2; g.strokeStyle = 'rgba(255,150,210,.7)'; g.beginPath(); g.arc(p.x, p.y, r - 3, 0.3, 1.2); g.stroke(); g.strokeStyle = 'rgba(120,230,230,.8)'; g.beginPath(); g.arc(p.x, p.y, r - 3, 3.4, 4.3); g.stroke(); g.restore();
}
function geWall(g, w) {
  g.save(); g.beginPath(); g.rect(w.x, w.y, w.w, w.h); g.clip(); g.fillStyle = '#c9785a'; g.fillRect(w.x, w.y, w.w, w.h); g.strokeStyle = '#eed9c2'; g.lineWidth = 2;
  for (let y = w.y, j = 0; y < w.y + w.h; y += 17, j++) { g.beginPath(); g.moveTo(w.x, y); g.lineTo(w.x + w.w, y); g.stroke(); for (let x = w.x + (j % 2 ? 0 : 20); x < w.x + w.w; x += 40) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 17); g.stroke(); } }
  g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(w.x, w.y, w.w, 4); g.fillStyle = 'rgba(60,20,10,.22)'; g.fillRect(w.x, w.y + w.h - 5, w.w, 5); g.restore();
  g.strokeStyle = '#7a3f2c'; g.lineWidth = 2; g.strokeRect(w.x, w.y, w.w, w.h);
}
// 목표 자리: 병, 개수구, 창문, 벽의 금
function geGoal(g, o, t) {
  g.save();
  if (o.kind === 'jar') {
    const w = o.r * 1.5, h = o.r * 1.7; g.fillStyle = 'rgba(255,255,255,.55)'; g.strokeStyle = '#5b86a8'; g.lineWidth = 2.4; rr2(g, o.x - w / 2, o.y - h / 2 + 5, w, h - 5, 9); g.fill(); g.stroke();
    g.fillStyle = '#d6a15f'; g.fillRect(o.x - w * 0.34, o.y - h / 2 - 2, w * 0.68, 9); g.strokeRect(o.x - w * 0.34, o.y - h / 2 - 2, w * 0.68, 9);
    g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(o.x - w * 0.34, o.y - h * 0.1, 4, h * 0.38); g.fillStyle = '#ffe9a8'; rr2(g, o.x - w * 0.3, o.y + 2, w * 0.6, h * 0.26, 4); g.fill();
    for (let i = 0; i < Math.min(o.got, 8); i++) geDot(g, o.x - w * 0.22 + (i % 4) * w * 0.15, o.y + h * 0.28 - (i >> 2) * 8, 4, '#ffc7a6', '#7a4a46', 1);
  } else if (o.kind === 'drain') {
    geDot(g, o.x, o.y, o.r, '#6f7f92', '#3d4a5a', 3); geDot(g, o.x, o.y, o.r * 0.78, '#3d4a5a'); g.strokeStyle = '#a9b6c4'; g.lineWidth = 3; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(o.x + i * o.r * 0.3, o.y - o.r * 0.7); g.lineTo(o.x + i * o.r * 0.3, o.y + o.r * 0.7); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2; g.beginPath(); g.arc(o.x, o.y, o.r + 4 + Math.sin(t * 3) * 1.5, 0.2, 5); g.stroke();
  } else if (o.kind === 'window') {
    const w = o.r * 1.5, h = o.r * 1.7, x = o.x - w / 2, y = o.y - h / 2, gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#8fd0f5'); gr.addColorStop(1, '#d8f1ff');
    g.fillStyle = gr; g.fillRect(x, y, w, h); geDot(g, x + w * 0.35, y + h * 0.32, 7, '#fff'); geDot(g, x + w * 0.5, y + h * 0.3, 9, '#fff'); geDot(g, x + w * 0.64, y + h * 0.34, 6, '#fff');
    g.strokeStyle = '#e8d6b8'; g.lineWidth = 5; g.strokeRect(x, y, w, h); g.beginPath(); g.moveTo(o.x, y); g.lineTo(o.x, y + h); g.moveTo(x, o.y); g.lineTo(x + w, o.y); g.lineWidth = 3; g.stroke(); g.strokeStyle = '#7a5a3a'; g.lineWidth = 1.6; g.strokeRect(x - 2.5, y - 2.5, w + 5, h + 5);
  } else if (o.kind === 'crack') {
    const w = 40, h = 34, x = o.x - w / 2, y = o.y - h / 2;
    if (o.done) { g.fillStyle = '#c9785a'; g.fillRect(x, y, w, h); g.strokeStyle = '#eed9c2'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + 17); g.lineTo(x + w, y + 17); g.moveTo(x + 20, y); g.lineTo(x + 20, y + 17); g.moveTo(x + 10, y + 17); g.lineTo(x + 10, y + h); g.moveTo(x + 30, y + 17); g.lineTo(x + 30, y + h); g.stroke(); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x, y, w, 4); }
    else { g.fillStyle = 'rgba(40,60,90,.55)'; g.fillRect(x, y, w, h); g.strokeStyle = '#fff'; g.lineWidth = 2; g.setLineDash([5, 4]); g.strokeRect(x, y, w, h); g.setLineDash([]); for (let i = 0; i < o.need; i++) { g.fillStyle = i < o.got ? GE_ROCK : 'rgba(255,255,255,.25)'; g.beginPath(); g.ellipse(x + w * (0.3 + i * 0.4), y + h / 2, 7, 6, 0, 0, 6.2832); g.fill(); } }
  }
  g.restore();
}
function geProp(g, o, t) {
  g.save();
  if (o.k === 'sprout') { g.fillStyle = '#7a4a2e'; g.beginPath(); g.ellipse(o.x, o.y + 12, 18, 7, 0, 0, 6.2832); g.fill(); g.strokeStyle = '#3d7a3f'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(o.x, o.y + 10); g.quadraticCurveTo(o.x + Math.sin(t * 2) * 2, o.y - 2, o.x, o.y - 12); g.stroke(); for (const q of [-1, 1]) { g.fillStyle = '#6fcf6a'; g.strokeStyle = '#2f6a3a'; g.lineWidth = 2; g.beginPath(); g.ellipse(o.x + q * 9, o.y - 12 + Math.sin(t * 2 + q) * 1.5, 9, 5, q * -0.5, 0, 6.2832); g.fill(); g.stroke(); } }
  else if (o.k === 'snack') { geDot(g, o.x, o.y, 15, '#e0a458', '#7a4a2e', 2); for (const [a, b] of [[-5, -4], [4, -6], [5, 5], [-6, 5], [0, 0]]) geDot(g, o.x + a, o.y + b, 1.8, '#5a3420'); geDot(g, o.x + 9, o.y - 6, 3, '#e0a458', '#7a4a2e', 1.4); }
  else if (o.k === 'bread') { g.fillStyle = '#f0d49a'; g.strokeStyle = '#7a5a2e'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(o.x - 38, o.y + 4); g.quadraticCurveTo(o.x - 46, o.y - 36, o.x - 12, o.y - 34); g.quadraticCurveTo(o.x, o.y - 42, o.x + 12, o.y - 34); g.quadraticCurveTo(o.x + 46, o.y - 36, o.x + 38, o.y + 4); g.lineTo(o.x + 38, o.y + 30); g.lineTo(o.x - 38, o.y + 30); g.closePath(); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(o.x - 26, o.y - 22, 20, 6); }
  g.restore();
}

// ---- 글을 칸에 맞춰 줄바꿈
function geWrap(g, s, w) {
  const out = []; let line = '';
  for (const ch of s) { if (g.measureText(line + ch).width > w && line && !/[.,!?;:)…~。]/.test(ch)) { out.push(line); line = ch === ' ' ? '' : ch; } else line += ch; }
  if (line) out.push(line); return out;
}
const geSentence = r => (r && r[0] && r[1] ? GE_WHEN[r[0]].w + ' ' + GE_DO[r[1]].w : '');
const geRev = a => a.slice().reverse();

const gePrac = {};   // 연습 중 병에 닿으면 알려 준 실험(한 번씩)
Games.germ = function (arg) {
  const book = geBook(), mode = arg >= 200 ? 'two' : arg >= 100 ? 'cup' : arg >= 40 ? 'play' : 'lab';
  const no = mode === 'lab' ? clamp(arg | 0, 0, GE_LABS.length - 1) : mode === 'play' ? GE_FREE : GE_CUPK, L = mode === 'lab' ? GE_LABS[no] : null, cfg = geCfg(no), fr = mode === 'cup' ? GE_PALS[clamp(arg - 100, 0, GE_PALS.length - 1)] : null;
  const asker = L ? CAST[L.who] : fr ? CAST[fr.id] : null, SIDE = [['분홍 편', '#ffb0c8'], ['초록 편', '#a8e2a0']];
  const saved = mode === 'two' ? null : book.prog[no], baseRows = mode === 'cup' || mode === 'two' ? GE_BASE : [];
  const blank = () => cfg.map(c => Array.from({ length: c.rows }, () => [null, null]));
  let rings = blank(); if (saved) rings = rings.map((r, k) => r.map((x, i) => (saved[k] && saved[k][i] ? [saved[k][i][0], saved[k][i][1]] : x)));
  const clone = () => rings.map(r => r.map(x => x.slice())), full = r => !!(r[0] && r[1]);
  const rowsUsed = () => rings.reduce((a, r) => a + r.filter(full).length, 0);
  const sig = () => JSON.stringify(rings.map(r => r.map(x => (full(x) ? x : null))));
  const sentFor = k => rings[k].map(geSentence);
  let phase = 'edit', phaseT = 0, sel = 0, side = 0, progA = null, t = 0, sim = null, acc = 0, loops = 0, lightOn = false, lightAt = null, touched = false, popAt = -9, trayOff = 0, runs = 0, fails = 0, finMade = 0;
  let toast = null, peek = null, tool = '', drag = null, rowDrag = null, press = null, lastBuzz = -9, fx = [], pad = null, lit = cfg.map(c => Array(c.rows + baseRows.length).fill(0)), hearTot = [], topRow = [], hearN = cfg.map(c => Array(c.rows + baseRows.length).fill(0)), liAt = -9, freshAt = {}, lastUp = -9, showAt = -9, acts = [], prevAct = {}, zoom = null, bothAt = -1, tailSeen = false, parade = null, relAt = -9, guideT = 0, slotPop = {}, hintT = 0, say = '', sayT = 0, fin = null, prevSig = sig();
  let LY = null, shake1 = 0, ratioT = 0, tapsDone = 0, btnPulse = -9, lastTapT = -9, waveArrow = null, autoAt = -9, demoDone = false, demoT = 0;
  const seesLight = () => rings.some(R => R.some(q => q[0] === 'li' && q[1])), wantsLight = L && cfg.some(c => c.ans.some(a => a[0] === 'li'));
  // 빛을 쓰는 실험을 아직 못 깼으면, 풀어놓은 뒤 손을 댈 때까지 시간을 멈추고 끄는 손을 보여 준다. 빛을 보는 줄이 없는 고리는 멈추지 않는다(손을 대도 소용없다)
  const demoOn = () => mode === 'lab' && phase === 'run' && !demoDone && !!L.use.path && !(book.s[no] & 1) && (!wantsLight || seesLight());
  const okMercy = () => { const m = mercyAt('germ'); return m[0] === no ? m[1] : 0; };
  if (L && !book.s[no]) toast = { text: L.open, face: L.who, t: 0, ttl: 3, kind: 'say' };
  const tut = () => mode === 'lab' && no === 0 && !book.s[0];
  let liOut = !tut() || rings[0][0][0] === 'li' || book.s[0] > 0;
  if (!liOut && rings[0][0][0] === 'al' && rings[0][0][1] === 'go') bothAt = 0;   // 「늘→따라간다」까지 끼우고 나갔다 왔다. 여기서 세지 않으면 「빛」 조각이 영영 안 나온다
  const colors = () => (mode === 'two' ? [SIDE[phase === 'edit' || phase === 'bridge' ? side : 0][1], SIDE[1][1]] : mode === 'cup' ? [GE_BODY, '#b9e3a4'] : [GE_BODY, no === 8 ? '#a9c77a' : '#cdb5ee']);
  const mkSim = (sd, real) => {
    const P = clone().map(r => r.map(x => x.slice()));
    if (mode === 'lab') return geSim({ lab: no, prog: cfg.length > 1 ? P : P[0], seed: sd });
    if (mode === 'cup') return geSim({ duel: [P[0], fr.prog], dish: fr.dish, seed: sd });
    if (mode === 'two' && real) return geSim({ duel: [progA, P[0]], seed: sd });
    return geSim({ play: true, prog: P[0], seed: sd });
  };
  const restart = () => { sim = mkSim(no * 31 + 7); acc = 0; if (L && L.dark) sim.light = null; };
  restart();

  // ---- 배치(CSS 픽셀). 해마다 같은 모양: 위에서 미션 줄 → 접시 → 고리 → 조각
  const zoomOut = () => (innerWidth >= 560 && innerWidth > innerHeight * 1.15 ? Math.min(1, innerWidth / 730, innerHeight / 376) : 1);   // 눕힌 폰은 높이가 300쯤이라 조각 칸이 화면 밖으로 나간다. 그때만 통째로 줄인다
  function lay() {
    const K = zoomOut(), Wc = innerWidth / K, Hc = innerHeight / K, land = Wc >= 560 && Wc > Hc * 1.15, nr = cfg.length, big = phase === 'final' && fin && fin.k === 0, pitch = big ? 58 : 46, edge = 8, colW = Math.min(Wc - edge * 2, 424);
    const rowsOf = k => cfg[k].rows, tp = nr > 1 ? 18 : 6, ringH = k => (rowsOf(k) + baseRows.length) * pitch + tp + 6, rightW = 112;
    const nW = Math.max(...cfg.map(c => c.when.length)), nD = Math.max(...cfg.map(c => c.do.length)), panelW = land ? Math.min(Wc - 400, 430) : colW;
    const one = nW + nD <= 7 && Math.floor((panelW - 20 - 3 * (nW + nD - 1)) / (nW + nD)) >= 44, n = one ? nW + nD : Math.max(nW, nD), pw = Math.min(56, Math.floor((panelW - 3 * (n - 1) - (one ? 14 : 0)) / n)), trayRows = one ? 1 : 2, trayH = trayRows * 50 - 4;
    const ringsH = cfg.reduce((a, c, k) => a + ringH(k), 0) + (nr - 1) * 4, area = mode === 'play' ? Math.max(ringsH, 132) : Math.max(ringsH, 124);
    const Y = { Wc, Hc, land, pitch, pw, one, big };
    Y.bar = { x: edge, y: 8, w: Wc - edge - 72, h: 48 };
    let px, py, ps, ax, ay, tx, ty, aw;
    if (land) {
      const gap = 18, top = 8 + 48 + 8, avail = Hc - top - 10; ps = Math.min(avail / 400, 1.6, (Wc - panelW - gap - 20) / 360); const pwid = 360 * ps, group = pwid + gap + panelW; px = (Wc - group) / 2; py = top + (avail - 400 * ps) / 2; ax = px + pwid + gap; aw = panelW;
      const blockH = area + 10 + trayH, y0 = py + (400 * ps - blockH) / 2; ay = Math.max(top, y0); ty = ay + area + 10; tx = ax; Y.bar = { x: px, y: 8, w: Math.min(Math.max(200, group), Wc - 72 / K - px), h: 48 };
    } else {
      const bottom = Hc - 12, top = Y.bar.y + Y.bar.h + 6; ty = bottom - trayH; ay = ty - 8 - area; const room = ay - 8 - top; ps = Math.min(room / 400, colW / 360, 1.3); px = (Wc - 360 * ps) / 2; py = top + (room - 400 * ps) / 2; ax = (Wc - colW) / 2; aw = colW; tx = ax;
    }
    Y.plate = { x: px, y: py, w: 360 * ps, h: 400 * ps, s: ps };
    if (phase === 'final' && fin && fin.z > 0.001) { const z = fin.z, bs = Math.min(colW / 360, (Hc - 150) / 400, 1.5), bw = 360 * bs, by = Math.max(70, (Hc - 400 * bs) / 2 - 10), q = (a, b) => a + (b - a) * z; Y.plate = { x: q(px, (Wc - bw) / 2), y: q(py, by), w: q(360 * ps, bw), h: q(400 * ps, 400 * bs), s: q(ps, bs) }; }
    const rw = big ? aw : aw - rightW - 6; let yy = ay; Y.rings = [];
    cfg.forEach((c, k) => { const h = ringH(k), R = { x: ax, y: yy, w: rw, h, rows: [] }, sw = Math.floor((rw - 16 - 26 - 4) / 2); for (let i = 0; i < c.rows; i++) { const ry = yy + tp + i * pitch, x0 = ax + 8; R.rows.push({ y: ry, h: pitch - 2, gx: x0, wx: x0 + 26, dx: x0 + 26 + sw + 2, sw }); } R.base = baseRows.map((_, j) => ({ y: yy + tp + (c.rows + j) * pitch, h: pitch - 2, gx: ax + 8, wx: ax + 34, dx: ax + 34 + sw + 2, sw })); Y.rings.push(R); yy += h + 4; });
    Y.side = { x: ax + rw + 6, y: ay, w: rightW, h: area }; Y.btn = { x: Y.side.x, y: ay, w: rightW, h: 56 };
    Y.tools = ['r', 'b', 'soap', 'st'].map((k, i) => ({ k, x: Y.side.x + (i % 2) * 57, y: ay + 62 + (i >> 1) * 50, w: 55, h: 46 })); Y.teach = { x: Y.side.x, y: ay + 62, w: rightW, h: 46 };
    // 조각 칸. 고른 고리의 조각만 보인다
    const c0 = cfg[sel], c = tut() && !liOut ? { when: c0.when.filter(k => k !== 'li'), do: c0.do } : c0, items = []; let x = tx + (panelW - (one ? (nW + nD) * pw + 3 * (nW + nD - 1) + 14 : Math.max(nW, nD) * pw + 3 * (Math.max(nW, nD) - 1))) / 2, y0 = ty;
    const put = (list, d, xx, yy2) => list.forEach((key, i) => items.push({ key, d, x: xx + i * (pw + 3), y: yy2, w: pw, h: 46 }));
    if (one) { put(c.when, 0, x, y0); put(c.do, 1, x + c.when.length * (pw + 3) + 14, y0); } else { const x2 = tx + (panelW - (nW * pw + 3 * (nW - 1))) / 2, x3 = tx + (panelW - (nD * pw + 3 * (nD - 1))) / 2; put(c.when, 0, x2, y0); put(c.do, 1, x3, y0 + 50); }
    Y.tray = { items, x: tx, y: ty, w: panelW, h: trayH }; return Y;
  }
  const toPlate = (x, y) => [(x - LY.plate.x) / LY.plate.s, (y - LY.plate.y) / LY.plate.s];
  const inRect = (x, y, r, m) => x >= r.x - (m || 0) && x <= r.x + r.w + (m || 0) && y >= r.y - (m || 0) && y <= r.y + r.h + (m || 0);

  // ---- 일이 났을 때
  const bz = (p, gap) => { if (t - lastBuzz > (gap || 0)) { buzz(p); lastBuzz = t; } };
  function spark(x, y, c, n, sp, life) { if (calm) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = (0.4 + Math.random()) * (sp || 60); fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, t: 0, m: life || 0.6, r: 2 + Math.random() * 2.5, c, k: 'dot' }); } if (fx.length > 160) fx.splice(0, fx.length - 160); }
  function ring(x, y, c, r1) { if (!calm) fx.push({ x, y, vx: 0, vy: 0, t: 0, m: 0.45, r: r1 || 26, c, k: 'ring' }); }
  const screen = (px, py) => [LY.plate.x + px * LY.plate.s, LY.plate.y + py * LY.plate.s];
  function onEv(e) {
    const [x, y] = screen(e.x, e.y), k = e.k;
    if (k === 'eat') { spark(x, y, '#ff9d8a', 4, 40, 0.4); bz(8, 0.35); }
    else if (k === 'drop') { if (e.auto) ring(x, y, '#ff9d8a', 14); else { ring(x, y, '#ff9d8a', 20); spark(x, y, '#ff9d8a', 6, 60, 0.45); bz(8, 0.2); } }
    else if (k === 'lick') spark(x, y, '#ffffff', 3, 30, 0.3);
    else if (k === 'split') { ring(x, y, '#ffffff', 22); spark(x, y, '#ffe9a8', 5, 60, 0.5); bz(10, 0.3); beep(520, 0.07, 'triangle', 0.04, 1.4); }
    else if (k === 'pop') { for (let i = 0; i < 8; i++) { const a = i * 0.785, v = 50 + Math.random() * 40; fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, m: 0.55, r: 3 + Math.random() * 3, c: 'rgba(255,255,255,.95)', k: 'bub' }); } ring(x, y, '#bfe3ff', 24); if (phase === 'run') { shake(4); bz(25, 0.15); beep(180, 0.1, 'sine', 0.06, 0.5); } }
    else if (k === 'stone') { spark(x, y, '#c9ced6', 7, 50, 0.6); bz(12, 0.3); beep(140, 0.12, 'square', 0.04, 0.6); }
    else if (k === 'glow') { ring(x, y, '#ffe27a', 28); beep(880, 0.1, 'sine', 0.04, 1.3); }
    else if (k === 'goal') { if (phase === 'edit' && mode === 'lab' && !gePrac[no]) { gePrac[no] = 1; btnPulse = t; toast = { text: '연습이야. 풀어놓기를 눌러!', face: -1, t: 0, ttl: 4, kind: 'say' }; } spark(x, y, '#ffe27a', 7, 60, 0.7); beep(780, 0.12, 'triangle', 0.06, 1.5); bz(10, 0.2); }
    else if (k === 'wave') { const side = e.x <= 8 ? 'L' : e.x >= 352 ? 'R' : e.y <= 20 ? 'T' : 'B'; waveArrow = { side, t: 0 }; toast = { text: '비누 구름이 ' + { L: '왼쪽', R: '오른쪽', T: '위', B: '아래' }[side] + '에서 몰려온다!', face: -1, t: 0, ttl: 2.4, kind: 'say' }; }
    else if (k === 'oops' && e.id === 'rest' && phase !== 'run') ;   // 조각을 고르는 동안은 열중쉬어가 아니다
    else if (k === 'oops') { const i = GE_OOPS.findIndex(o => o.id === e.id); if (e.id === 'tail' && bothAt >= 0 && !tailSeen) { tailSeen = true; bothAt = t; }
      if (i >= 0 && !(book.oops >> i & 1) && mode !== 'cup' && mode !== 'two') { if (!calm) { const me = sim.m.filter(m => m.team === 0); if (me.length) zoom = { x: me.reduce((a, m) => a + m.x, 0) / me.length, y: me.reduce((a, m) => a + m.y, 0) / me.length, t: 0 }; } book.oops |= 1 << i; geSaveBook(book); toast = { text: GE_OOPS[i].name, line: GE_OOPSLINE[GE_OOPS[i].id] || '', face: -1, t: 0, ttl: 3.4, kind: 'oops', id: GE_OOPS[i].id }; beep(330, 0.14, 'square', 0.05, 1.5); bz([20, 40, 20], 0); } }
  }
  function pump(dt) {
    acc += Math.min(dt, 0.1); const s = sim;
    while (acc >= 1 / 30 && !s.done) {
      for (const m of s.m) { m.px = m.x; m.py = m.y; }
      s.light = lightOn && lightAt ? { x: lightAt[0], y: lightAt[1] } : null; s.step(); acc -= 1 / 30;
      for (const e of s.ev) onEv(e); s.ev.length = 0;
    }
    if (s.done) acc = 0;
  }

  // ---- 끼우기와 빼기
  const feats = () => { const L0 = geLook(rings[sel].map(r => (full(r) ? r : null))); return { tail: L0.tail, feet: L0.feet, mouth: L0.mouth, pinch: L0.pinch, mr: L0.mr || L0.mb, stone: L0.stone, bulb: L0.bulb }; };
  let prevFeat = feats();
  const retarget = () => {   // 놀이 접시: 접시를 비우지 않고 꼬물이의 고리만 바꾼다
    const P = geClean(rings[0]); sim.progs[0][0] = P; for (const m of sim.m) if (m.team === 0) { m.prog = P; m.tg = P.map(() => null); m.hot = P.map(() => -9); m.acts = P.some(Boolean); m.on = []; }
  };
  function changed(k, i, d, tip) {
    slotPop[k + ',' + i + ',' + d] = t; popAt = t;
    if (mode !== 'two' && phase !== 'final') { book.prog[no] = clone(); geSaveBook(book); }   // 마지막 장면에서 빼는 것은 이긴 고리를 지우지 않는다
    const nf = feats(); for (const f in nf) if (nf[f] && !prevFeat[f]) freshAt[f] = t; prevFeat = nf; showAt = t;
    const g = sig(); if (g !== prevSig) { prevSig = g; if (phase === 'edit') { if (sim.play) retarget(); else restart(); } }
    if (tut() && !liOut && rings[0][0][0] === 'al' && rings[0][0][1] === 'go' && bothAt < 0) bothAt = t;
    const R = LY.rings[k].rows[i], X = d ? R.dx + R.sw / 2 : R.wx + R.sw / 2; spark(X, R.y + R.h / 2, '#ffe9a8', 6, 70, 0.5); beep(d ? 720 : 560, 0.07, 'triangle', 0.05, 1.3); bz(8, 0);
  }
  function setSlot(k, i, d, key) { if (rings[k][i][d] === key) return; rings[k][i][d] = key; changed(k, i, d); }
  function addPiece(key, d) {
    const R = rings[sel]; let i = R.findIndex(r => !r[d] && r[1 - d]); if (i < 0) i = R.findIndex(r => !r[d]); if (i < 0) i = R.length - 1;   // 꽉 찼으면 마지막 칸이 바뀐다
    setSlot(sel, i, d, key);
  }
  const slotAt = (x, y) => { for (let k = 0; k < LY.rings.length; k++) for (let i = 0; i < LY.rings[k].rows.length; i++) { const r = LY.rings[k].rows[i]; for (const d of [0, 1]) { const sx = d ? r.dx : r.wx; if (x >= sx && x <= sx + r.sw && y >= r.y && y <= r.y + r.h) return { k, i, d }; } } return null; };
  const gripAt = (x, y) => { for (let k = 0; k < LY.rings.length; k++) for (let i = 0; i < LY.rings[k].rows.length; i++) { const r = LY.rings[k].rows[i]; if (x >= r.gx - 4 && x < r.wx && y >= r.y && y <= r.y + r.h) return { k, i }; } return null; };
  const near = (x, y) => { let best = null, bd = 56 * 56; for (let k = 0; k < LY.rings.length; k++) for (let i = 0; i < LY.rings[k].rows.length; i++) { const r = LY.rings[k].rows[i]; for (const d of [0, 1]) { const dx = (d ? r.dx : r.wx) + r.sw / 2 - x, dy = r.y + r.h / 2 - y, q = dx * dx + dy * dy; if (q < bd) { bd = q; best = { k, i, d }; } } } return best; };
  const allowed = (k, d, key) => cfg[k][d ? 'do' : 'when'].includes(key);
  function teach() { liOut = true; cfg.forEach((c, k) => { c.ans.forEach((a, i) => { if (i < rings[k].length) { rings[k][i] = [a[0], a[1]]; slotPop[k + ',' + i + ',0'] = slotPop[k + ',' + i + ',1'] = t; } }); }); popAt = t; if (mode !== 'two') { book.prog[no] = clone(); geSaveBook(book); } prevSig = sig(); prevFeat = feats(); restart(); }

  // ---- 풀어놓기, 고치기, 이기고 지기
  function release() {
    if (mode === 'play') return;
    if (mode === 'two' && side === 0) { progA = clone()[0].map(x => x.slice()); phase = 'bridge'; phaseT = 0; side = 1; rings = blank(); prevSig = sig(); restart(); return; }
    if (mode !== 'two') { book.prog[no] = clone(); geSaveBook(book); }
    phase = 'run'; phaseT = 0; sim = mkSim(Math.floor(Math.random() * 9000) + 1, true); acc = 0; runs++; lightOn = false; peek = null; toast = null; buzz(30); beep(440, 0.12, 'triangle', 0.06, 1.6);
    if (L && L.dark) sim.light = null;
  }
  function fix() { phase = 'edit'; phaseT = 0; toast = null; say = ''; restart(); lightOn = false; lastUp = -9; }
  function failNow() {
    phase = 'fail'; phaseT = 0; fails++; shake(6); buzz(60); beep(180, 0.2, 'sawtooth', 0.05, 0.5);
    let k = 0, open = false; if (mode === 'lab') { open = mercy('germ', no); k = okMercy(); }
    const right = mode === 'lab' && typeof geRight === 'function' && !!geRight(no, cfg.length > 1 ? clone() : clone()[0]);
    let why = GE_WHY[sim.why] || '잘 안 됐다.', hint = mode === 'lab' ? (right && L.hand ? L.hand : k >= 2 && L.hint ? L.hint : '') : '';
    if (mode === 'cup') { const T = sim.tally; if (T && T[0] && T[1]) why += ' 먹힌 꼬물이 ' + (T[1].bit | 0) + ', 마신 국물 ' + (T[0].ate | 0); if (fails >= 2 && fr.weak) hint = fr.weak; }
    toast = { text: why, face: asker ? asker.id : -1, t: 0, ttl: 99, kind: 'fail', hint, right, who: asker ? asker.name : '' }; if (open) toast.open = 1;
  }
  function winNow() {
    const s = sim, o = book.s.slice();
    if (mode === 'lab') {
      const bonus = !!L.bonus.ok(s), used = rowsUsed(), lim = cfg.reduce((a, c) => a + c.ans.length, 0), thrift = used <= lim;
      book.s[no] |= 1 | (bonus ? 2 : 0) | (thrift ? 4 : 0); geSaveBook(book); winInfo = { bonus, thrift, used, lim, left: Math.round(s.left) };
    } else if (mode === 'cup') { book.pals |= 1 << fr.bit; geSaveBook(book); }
    phase = 'win'; phaseT = 0; for (let i = 0; i < 24; i++) { const [x, y] = screen(180, 120); fx.push({ x, y, vx: (Math.random() - 0.5) * 240, vy: -Math.random() * 200 - 40, t: 0, m: 1.3, r: 3 + Math.random() * 3, c: ['#ffd23e', '#ff7aa8', '#6fd0ff', '#8be28b'][i % 4], k: 'dot' }); } beep(660, 0.12, 'triangle', 0.07, 1.5); setTimeout(() => beep(880, 0.2, 'triangle', 0.07, 1.4), 120);
    toast = null;
  }
  let winInfo = null;
  function afterWin() {
    if (mode === 'lab') {
      if (L.last) return startParade();
      const w = winInfo, st = [1, w.bonus, w.thrift];
      return end(L.name + ', 성공!', { win: 1, big: sim.got + '/' + sim.need, say: asker.name + ': ' + L.win, stars: st, tags: ['성공', L.bonus.w, '줄 ' + w.used + '/' + w.lim], next: no + 1, go: '다음 실험으로', redo: '이 실험 다시' });
    }
    if (mode === 'cup') return end(asker.name + '한테 이겼다!', { win: 1, big: sim.cnt[0] + ' : ' + sim.cnt[1], say: asker.name + '의 병이 선반에 놓였다.', next: -1, go: '다른 친구와', act: () => geLab('cup'), also: ['다시 겨루기', arg] });
    const a = sim.cnt[0], b = sim.cnt[1], w = a > b ? 0 : b > a ? 1 : -1;
    end(w < 0 ? '비겼다' : SIDE[w][0] + ' 승리!', { win: 1, big: a + ' : ' + b, say: w < 0 ? '세어 보니 똑같다.' : SIDE[w][0] + ' 꼬물이가 더 많이 남았다.', next: -1, go: '한 번 더', act: () => start('germ', 200) });
  }

  // ---- 마지막 장면: 조각을 하나씩 빼고, 아무것도 안 시켰는데 따라온다
  // 이긴 뒤: 나머지는 줄지어 창문으로 나가고, 한 마리만 돌아서 남는다
  function startParade() {
    const W0 = { x: 292, y: 50 }, ms = sim.m.filter(m => m.team === 0 && !m.stone).sort((a, b) => Math.hypot(b.x - W0.x, b.y - W0.y) - Math.hypot(a.x - W0.x, a.y - W0.y));
    phase = 'parade'; phaseT = 0; toast = null; parade = { t: 0, keep: ms[0] || null, ms: ms.slice(1), left: ms.length };
  }
  function paradeUpdate(dt) {
    const P = parade; P.t += dt;
    P.ms.forEach((m, i) => { if (m.gone) return; if (P.t < i * 0.07) return; const dx = 292 - m.x, dy = 56 - m.y, d = Math.hypot(dx, dy); m.dir = Math.atan2(dy, dx); m.v = 90; if (d < 14) { m.gone = 1; spark(...screen(292, 50), '#ffe27a', 3, 40, 0.5); } else { m.x += dx / d * 95 * dt; m.y += dy / d * 95 * dt; } m.px = m.x; m.py = m.y; });
    sim.m = sim.m.filter(m => !m.gone);
    if (P.keep) { const k = P.keep; k.v = 0; k.px = k.x; k.py = k.y; if (P.t > 1.0) k.dir = 1.57; }
    if (P.t > 2.2) { const k = P.keep || { x: 180, y: 250 }; parade = null; startFinal(k.x, k.y); }
  }
  function startFinal(x0, y0) {
    phase = 'final'; phaseT = 0; toast = null; peek = null; fin = { k: 0, t: 0, x: x0 === undefined ? 180 : x0, y: y0 === undefined ? 250 : y0, dir: -1.57, v: 0, came: false, sat: false, still: 0, tx: 90, ty: 320, gone: 0, say: '', sayT: 0, left: 0, hand: null, held: false, hold: 0 };
    sim = { m: [], spots: [], soap: [], walls: [], goals: [{ kind: 'window', x: 292, y: 50, r: 36, got: 0 }], props: [], light: null, done: 0, t: 0 }; acc = 0; sel = 0;
    book.end = book.end || 0; geSaveBook(book);
  }
  let finP = null, finSig = '';
  function finProg() { const q = sig(); if (q !== finSig) { finSig = q; finP = rings[0].map(r => (full(r) ? r : null)); } return finP; }
  function finalRemove(k, i, d) { if (!rings[k][i][d]) return; rings[k][i][d] = null; changed(k, i, d); fin.say = ''; if (!rings.every(r => r.every(x => !x[0] && !x[1]))) return; fin.k = 1; fin.t = 0; fin.say = ''; }
  function finalEnd() {
    book.end = 1; geSaveBook(book);
    end('방학 잘 보내', { win: 1, big: '방학', say: '꼬물이는 창밖으로 갔다. 아무도 시키지 않았는데.', stars: [1, !!winInfo && winInfo.bonus, !!winInfo && winInfo.thrift], tags: ['성공', L.bonus.w, '줄 ' + (winInfo ? winInfo.used + '/' + winInfo.lim : '')], next: -1, go: '과학실로', act: () => geLab(), also: ['다시 보기', no] });
  }
  function finalUpdate(dt) {
    fin.t += dt; fin.sayT += dt; const f = fin;
    if (f.k === 0) { f.say = f.say || '이제 안 시켜도 돼.'; }
    else if (f.k === 1) { if (f.t > 3.2 && !f.hand) f.hand = 1; if (f.held) { f.k = 2; f.t = 0; f.say = ''; f.hand = null; } }
    else if (f.k === 2) {
      const dx = f.tx - f.x, dy = f.ty - f.y, d = Math.hypot(dx, dy);
      if (f.held && !f.sat) { const sp = Math.min(70, d * 2.2 + 8); if (d > 30) { f.dir = Math.atan2(dy, dx); f.x += dx / d * sp * dt; f.y += dy / d * sp * dt; f.v = sp / 74; f.came = true; f.still = 0; } else { f.v *= 0.8; f.still += dt; if (f.still > 0.7) { f.sat = true; f.say = '아무것도 안 시켰는데.'; f.sayT = 0; } } }
      else if (f.sat && f.held) { if (d > 62) { f.sat = false; f.say = ''; } f.v *= 0.8; }
      else if (!f.held && f.sat) { f.k = 3; f.t = 0; f.look = 0; f.sat = false; }
      else { f.v *= 0.9; if (!f.held && !f.sat && f.relAt !== undefined && f.t - f.relAt > 2) f.hand = 1; }
    } else if (f.k === 3) {
      if (f.t < 1.1) { f.v = 0; f.dir = f.dir; }   // 한 번 돌아본다
      else { const dx = 292 - f.x, dy = 62 - f.y, d = Math.hypot(dx, dy); f.dir = Math.atan2(dy, dx); f.v = 0.55; f.x += dx / d * 42 * dt; f.y += dy / d * 42 * dt; if (d < 16) { f.k = 4; f.t = 0; f.v = 0; spark(...screen(292, 50), '#ffe27a', 10, 60, 1); ring(...screen(292, 50), '#fff', 30); } }
    } else if (f.k === 4) { f.gone = Math.min(1, f.t / 0.5); if (f.t > 1.8 && phase === 'final') { phase = 'done'; finalEnd(); } }
  }

  // ---- 입력
  function press0(x, y) {
    x *= scale / zoomOut(); y *= scale / zoomOut(); LY = lay(); pad = { x, y }; const P = LY.plate;
    if (phase === 'bridge') { if (phaseT > 0.4) { phase = 'edit'; phaseT = 0; restart(); } return; }
    if (phase === 'final') { fin && finalDown(x, y); return; }
    if (phase === 'win' || phase === 'parade' || phase === 'done') return;
    if (phase === 'fail') { if (inRect(x, y, LY.btn, 4) || inRect(x, y, P, 0)) fix(); else { fix(); } if (!inRect(x, y, LY.btn, 4)) press = null; if (!inRect(x, y, P)) return; }
    if (inRect(x, y, LY.btn, 4)) { if ((phase === 'run' && phaseT < 0.35) || (phase === 'edit' && t - autoAt < 0.35)) return; press = { k: 'btn', ph: phase }; return; }   // 연타가 풀어놓자마자 거두거나, 저절로 돌아온 순간 다시 풀어놓지 않게
    if (phase === 'edit') {
      if (L && book.s[no] === 0 && okMercy() >= 3 && inRect(x, y, LY.teach, 3)) { press = { k: 'teach' }; return; }
      if (mode === 'play') for (const b of LY.tools) if (inRect(x, y, b, 2)) { press = { k: 'tool', v: b.k }; return; }
      if (cfg.length > 1) for (let k = 0; k < LY.rings.length; k++) if (sel !== k && inRect(x, y, LY.rings[k], 3)) { const sl = slotAt(x, y); if (!sl || !rings[sl.k][sl.i][sl.d]) { sel = k; return; } }
      for (const it of LY.tray.items) if (inRect(x, y, it, 1)) { press = { k: 'piece', key: it.key, d: it.d, x0: x, y0: y, moved: false, from: 'tray' }; drag = { key: it.key, d: it.d, x, y, from: 'tray' }; return; }
      const gp = gripAt(x, y); if (gp) { rowDrag = { k: gp.k, i: gp.i, y0: y, dy: 0, to: gp.i }; press = { k: 'row' }; return; }
      const sl = slotAt(x, y); if (sl) { const key = rings[sl.k][sl.i][sl.d]; if (key) { press = { k: 'slot', sl, x0: x, y0: y, moved: false, key }; drag = { key, d: sl.d, x, y, from: 'slot' }; sel = sl.k; return; } }
    }
    if (inRect(x, y, { x: P.x, y: P.y, w: P.w, h: P.h + 50 }, 6) && (phase === 'edit' || phase === 'run') && !((mode === 'cup' || mode === 'two') && phase === 'run')) {
      const [px, py] = toPlate(x, y); touched = true; sayT = 0;
      if (mode === 'play' && tool) { if (tool === 'st') sim.put('st', px, py); else sim.put(tool, px, py); spark(x, y, '#fff', 4, 40, 0.3); return; }
      if (phase === 'edit' && mode === 'lab') { let best = null, bd = 22 * 22; for (const m of sim.m) if (m.team === 1) { const d = (m.x - px) ** 2 + (m.y - py) ** 2; if (d < bd) { bd = d; best = m; } } if (best) { peek = { m: best, t: 0 }; sayT = 0; toast = null; } else peek = null; }
      if (L && L.tap && sim.tap) { sim.tap(px, py); tapsDone++; lastTapT = t; }
      lightOn = true; lightAt = [clamp(px, 0, 360), clamp(py - 46, 0, 400)]; press = { k: 'light' };
    }
  }
  function move0(x, y) {
    x *= scale / zoomOut(); y *= scale / zoomOut(); if (!LY) return;
    if (phase === 'final') { finalMove(x, y); return; } if (!press) return;   // 마지막 장면은 press를 쓰지 않는다
    if ((press.k === 'piece' || press.k === 'slot')) { if (!press.moved && Math.hypot(x - press.x0, y - press.y0) > 9) press.moved = true; drag.x = x; drag.y = y; }
    else if (press.k === 'row' && rowDrag) { rowDrag.dy = y - rowDrag.y0; const R = LY.rings[rowDrag.k]; rowDrag.to = clamp(Math.round(rowDrag.i + rowDrag.dy / LY.pitch), 0, R.rows.length - 1); }
    else if (press.k === 'light') { const [px, py] = toPlate(x, y); lightAt = [clamp(px, 0, 360), clamp(py - 46, 0, 400)]; }
  }
  function up0() {
    if (!LY) return; const x = pad ? pad.x : 0, y = pad ? pad.y : 0;
    if (phase === 'final') { finalUp(); press = null; return; }
    const p = press; press = null; lightOn = false;
    if (!p) return; if (p.k === 'light') lastUp = t;
    if (p.k === 'btn') { if (mode === 'play') { restart(); spark(...screen(180, 200), '#fff', 6, 60, 0.4); return; } if (phase === 'edit' && p.ph === 'edit') release(); else if ((phase === 'run' || phase === 'fail') && p.ph !== 'edit') fix(); return; }
    if (p.k === 'teach') { teach(); return; }
    if (p.k === 'tool') { tool = tool === p.v ? '' : p.v; return; }
    if (p.k === 'piece') {
      const d0 = drag; drag = null; if (!p.moved) { addPiece(p.key, p.d); return; }
      const sl = near(d0.x, d0.y - 34); if (sl && sl.d === p.d && allowed(sl.k, p.d, p.key)) { sel = sl.k; setSlot(sl.k, sl.i, sl.d, p.key); } return;
    }
    if (p.k === 'slot') {
      const d0 = drag; drag = null; const { k, i, d } = p.sl; if (!p.moved) { rings[k][i][d] = null; changed(k, i, d); return; }
      const sl = near(d0.x, d0.y - 34); if (sl && sl.d === d && !(sl.k === k && sl.i === i) && allowed(sl.k, d, p.key)) { rings[k][i][d] = null; changed(k, i, d); setSlot(sl.k, sl.i, sl.d, p.key); }
      else if (sl && sl.k === k && sl.i === i) { /* 제자리 */ } else if (!inRect(d0.x, d0.y, LY.rings[k], 6)) { rings[k][i][d] = null; changed(k, i, d); } return;
    }
    if (p.k === 'row' && rowDrag) { const { k, i, to } = rowDrag; rowDrag = null; if (to !== i) { const r = rings[k], [a] = r.splice(i, 1); r.splice(to, 0, a); changed(k, to, 0); changed(k, to, 1); } return; }
  }
  // 멈춤이나 터치 취소는 누름이 아니다. 들고 있던 것을 제자리에 내려놓기만 한다
  function drop0() { if (phase === 'final') finalUp(); if (press && press.k === 'light') lastUp = t; press = drag = rowDrag = null; lightOn = false; }
  const finalDown = (x, y) => {
    const f = fin, P = LY.plate; if (f.k === 0) { const sl = slotAt(x, y); if (sl) finalRemove(sl.k, sl.i, sl.d); return; }
    if ((f.k === 1 || f.k === 2) && inRect(x, y, P, 8)) { const [px, py] = toPlate(x, y); f.held = true; f.tx = clamp(px, 20, 340); f.ty = clamp(py, 20, 380); f.hand = null; f.still = 0; }
  };
  const finalMove = (x, y) => { const f = fin; if (f && f.held) { const [px, py] = toPlate(x, y); f.tx = clamp(px, 20, 340); f.ty = clamp(py, 20, 380); } };
  const finalUp = () => { if (fin) { if (fin.held && !fin.sat) { fin.relAt = fin.t; fin.hand = null; } fin.held = false; } };

  // ---- 한 걸음
  function update(dt) {
    t += dt; phaseT += dt; hintT += dt; sayT += dt; LY = lay(); hud(' ', ' ');
    if (toast) { toast.t += dt; if (toast.t > toast.ttl) toast = null; }
    if (peek && (peek.t += dt) > 5) peek = null;
    for (const p of fx) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.k === 'bub' ? -30 : 240) * dt; } fx = fx.filter(p => p.t < p.m);
    const hide = phase === 'edit' || phase === 'bridge' || phase === 'fail' && false ? 0 : 1; trayOff += (hide - trayOff) * Math.min(1, dt * 9);
    // 고리의 불: 줄마다 지금 듣는 마릿수. 밝기는 그 비율이고, 가장 많이 듣는 줄만 노란 테가 둘린다
    const live = sim && sim.m && (phase === 'edit' || phase === 'run');
    cfg.forEach((c, k) => {
      const n = c.rows + baseRows.length, arr = Array(n).fill(0); let tot = 0;
      if (live) { const own = sim.progs ? (cfg.length > 1 ? sim.progs[0][k] : sim.progs[0][0]) : null, H = Array.isArray(sim.hear) ? (cfg.length > 1 ? sim.hear[k] : sim.hear) : null;
        if (mode === 'two' && phase === 'run') { for (const m of sim.m) if (m.team === 1) { tot++; if (m.on && !m.stone) for (const i of m.on) if (i < n) arr[i]++; } }   // 겨루기에서 보이는 고리는 나중에 짠 초록 편의 것이다
        else for (const m of sim.m) if (m.team === 0 && m.prog === own) { tot++; if (!H && m.on) for (const i of m.on) if (i < n) arr[i]++; } if (H && !(mode === 'two' && phase === 'run')) for (let i = 0; i < n; i++) arr[i] = H[i] | 0; }
      hearN[k] = arr; hearTot[k] = tot; const mx = Math.max(...arr); topRow[k] = mx > 0 ? arr.indexOf(mx) : -1;
      for (let i = 0; i < n; i++) { const on = tot && arr[i] ? Math.max(0.35, arr[i] / tot) : 0; lit[k][i] += (on - lit[k][i]) * Math.min(1, dt * (on > lit[k][i] ? 18 : 6)); }
    });
    // 행동이 바뀌면 머리 위에 행동 그림이 잠깐 뜬다
    if (live && sim.t > 0.8) { for (const m of sim.m) if (m.team === 0 && m.prog) { const r = m.on && m.on.length ? m.prog[m.on[0]] : null, key = r ? r[1] : ''; if (key !== (prevAct[m.id] || '') && key && acts.length < 6) acts.push({ id: m.id, key, t: 0 }); prevAct[m.id] = key; } }
    for (const a of acts) a.t += dt; acts = acts.filter(a => a.t < 0.6);
    if (zoom && (zoom.t += dt) > 0.8) zoom = null; if (waveArrow && (waveArrow.t += dt) > 1.6) waveArrow = null;
    if (tut() && !liOut && bothAt >= 0 && t - bothAt > (tailSeen ? 1.5 : 4)) { liOut = true; liAt = t; toast = { text: '늘 따라가래. 뭘?', face: 8, t: 0, ttl: 4, kind: 'say' }; }
    if (phase === 'edit') { pump(dt); if (sim.done || (sim.t >= 6 && mode !== 'play' && !lightOn && t - lastUp > 3)) { restart(); loops++; } }
    else if (demoOn()) { if (lightOn) demoDone = true; else demoT += dt; }
    else if (phase === 'run') {
      pump(dt);
      if ((mode === 'two' || mode === 'cup') && sim.cnt) { const a = sim.cnt[0], b = sim.cnt[1]; ratioT = a > 0 && b > 0 && (a > 5 * b || b > 5 * a) ? ratioT + dt : 0; if (ratioT > 5) sim.end(a > b ? 1 : -1, 'less'); }
      if (sim.done) { if (mode === 'two' || sim.done > 0) winNow(); else failNow(); }
    } else if (phase === 'fail') { if (phaseT > (toast && toast.hint ? 3.6 : 2.5)) { fix(); autoAt = t; } }
    else if (phase === 'win') { if (phaseT > (mode === 'lab' && L.last ? 1.4 : 1.7)) { phase = 'done'; afterWin(); } }
    else if (phase === 'parade') paradeUpdate(dt);
    else if (phase === 'final') { fin.z = (fin.z || 0) + ((fin.k >= 1 ? 1 : 0) - (fin.z || 0)) * Math.min(1, dt * 2.5); finalUpdate(dt); }
  }

  // ---- 그리기
  const star = (g, x, y, r, c) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -1.5708 + i * 0.6283, q = i % 2 ? r * 0.42 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fillStyle = c; g.fill(); };
  function pill(g, x, y, w, h, f, s) { rr2(g, x, y, w, h, Math.min(14, h / 2)); g.fillStyle = f; g.fill(); if (s) { g.strokeStyle = s; g.lineWidth = 2; g.stroke(); } }
  function geHand(g, x, y, tap) {   // 손가락 본보기: 톡 누르는 모양
    const q = tap ? 1 - Math.abs(Math.sin(tap * 3.1416)) * 0.2 : 1; g.save(); g.translate(x, y); g.scale(q, q); g.rotate(-0.35);
    if (tap && tap < 0.5) { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 12 + tap * 40, 0, 6.2832); g.stroke(); }
    g.fillStyle = '#ffe6d2'; g.strokeStyle = '#7a4a46'; g.lineWidth = 2.4; rr2(g, -9, 2, 18, 46, 9); g.fill(); g.stroke(); rr2(g, -9, -8, 18, 24, 9); g.fill(); g.stroke(); g.restore();
  }
  function drawPlate(g, s, st) {
    const P = LY.plate, ps = P.s, A = Math.min(1, acc * 30), cols = colors(), dark = L && L.dark || false;
    g.drawImage(geDishBase(), P.x - 10 * ps, P.y - 10 * ps, 380 * ps, 420 * ps);
    g.save(); g.translate(P.x, P.y); g.scale(ps, ps); rr2(g, 0, 0, 360, 400, 24); g.clip();
    if (zoom) { const z = 1 + 0.6 * Math.sin(zoom.t / 0.8 * 3.1416); g.translate(zoom.x, zoom.y); g.scale(z, z); g.translate(-zoom.x, -zoom.y); }
    for (const p of s.spots) geSpot(g, p, t);
    for (const w of s.walls) geWall(g, w);
    for (const o of s.goals) geGoal(g, o, t);
    for (const o of s.props) geProp(g, o, t);
    for (const p of s.soap) geSoap(g, p, t);
    const hold = lightOn && lightAt && (phase === 'edit' || phase === 'run');
    if (hold) { const [x, y] = lightAt, gr = g.createRadialGradient(x, y, 4, x, y, 110); gr.addColorStop(0, 'rgba(255,244,170,.5)'); gr.addColorStop(0.6, 'rgba(255,236,140,.18)'); gr.addColorStop(1, 'rgba(255,236,140,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 110, 0, 6.2832); g.fill(); }   // 빛의 바탕은 꼬물이보다 먼저
    const L2 = s.m.slice().sort((a, b) => a.y - b.y), n = s.m.length, BR = n <= 5 ? 19 : n <= 12 ? 16 : n <= 20 ? 14 : 12.5, two = s.lab && s.lab.kinds === 2, still = phase === 'fail' || phase === 'win';
    const fresh = {}; for (const f in freshAt) { const q = 1 - (t - freshAt[f]) / 0.45; if (q > 0 && !calm) fresh[f] = q; }
    for (const m of L2) {
      const ix = m.px === undefined || still ? m.x : m.px + (m.x - m.px) * A, iy = m.px === undefined || still ? m.y : m.py + (m.y - m.py) * A;
      const look = geLook(m.prog), tg = m.on && m.on.length && m.tg[m.on[0]] || m.tg.find(Boolean) || (!m.acts && s.light ? s.light : null), q = m.team === 0 ? (t - popAt - (m.id % 6) * 0.018) / 0.3 : 2, born = (s.t - m.born) / 0.3;
      geGerm(g, ix, iy, BR, { dir: m.dir, v: m.v / 74, look, col: m.team ? cols[1] : two ? (m.kind ? '#ffd6a0' : '#a9d8f0') : m.kind ? '#ffd6a0' : cols[0], flag: two && !m.kind && m.team === 0, big: m.big, gape: m.gape, fresh: m.team === 0 ? fresh : null, t, id: m.id, gaze: tg ? [tg.x - m.x, tg.y - m.y] : null, full: m.full, bite: m.bite, stone: m.stone, glow: m.glow, eyes: m.stone ? 1 : m.cry === 3 || m.cry === 1 ? 2 : 0, on: m.on, hop: !calm && q >= 0 && q < 1 ? q : !calm && born >= 0 && born < 1 && s.t > 0.5 ? born : 0 });
    }
    for (const a of acts) { const m = s.m.find(q => q.id === a.id); if (!m) continue; const k = a.t / 0.6, x = m.x, y = m.y - BR * (m.big || 1) - 14 - k * 8; g.globalAlpha = 1 - k * k; geDot(g, x, y, 9 / ps, '#fff', GE_INK, 1.2 / ps); geIcon(g, 1, a.key, x, y, 6 / ps); g.globalAlpha = 1; }
    const sw = t - showAt;   // 끼운 순간 맨 앞 하나가 접시 가운데에 크게 나온다
    if (sw >= 0 && sw < 0.6 && !calm && phase === 'edit' && s.m.some(m => m.team === 0)) { const m0 = s.m.find(m => m.team === 0), a = Math.sin(sw / 0.6 * 3.1416); g.globalAlpha = a * 0.9; geDot(g, 180, 200, 64, 'rgba(255,255,255,.35)'); g.globalAlpha = Math.min(1, a * 1.6); geGerm(g, 180, 200, 44, { dir: 0.3, v: 0, look: geLook(m0.prog), col: two ? (m0.kind ? '#ffd6a0' : '#a9d8f0') : cols[0], flag: two && !m0.kind, fresh, t, id: 7, eyes: 0, on: m0.on, hop: 0 }); g.globalAlpha = 1; }
    if (dark) {   // 정전: 불이 켜진 곳만 보인다
      if (!geDark) { geDark = document.createElement('canvas'); geDark.width = 360; geDark.height = 400; } const d = geDark.getContext('2d'); d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, 360, 400); d.fillStyle = 'rgba(8,14,34,.8)'; d.fillRect(0, 0, 360, 400); d.globalCompositeOperation = 'destination-out';
      const hole = (x, y, r) => { const gr = d.createRadialGradient(x, y, 4, x, y, r); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.65, 'rgba(0,0,0,.75)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = gr; d.beginPath(); d.arc(x, y, r, 0, 6.2832); d.fill(); };
      for (const m of s.m) if (m.glow) hole(m.x, m.y, 74); if (s.light) hole(s.light.x, s.light.y, 60); g.drawImage(geDark, 0, 0);
      for (const m of s.m) if (m.glow) { g.globalAlpha = 0.35; geDot(g, m.x, m.y, 26, '#ffe27a'); g.globalAlpha = 1; }
    }
    if (hold) { const [x, y] = lightAt; geDot(g, x, y, 9, '#fffbe0', '#e0a800', 2.4); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.5; g.setLineDash([4, 6]); g.beginPath(); g.arc(x, y, 110, 0, 6.2832); g.stroke(); g.setLineDash([]); }
    g.restore();
    if (waveArrow) {   // 물결이 오는 쪽 가장자리에 화살표
      const W2 = waveArrow, a = Math.sin(Math.min(1, W2.t / 1.6) * 3.1416), dx = { L: 1, R: -1, T: 0, B: 0 }[W2.side], dy = { L: 0, R: 0, T: 1, B: -1 }[W2.side], cx0 = { L: P.x + 18, R: P.x + P.w - 18, T: P.x + P.w / 2, B: P.x + P.w / 2 }[W2.side], cy0 = { L: P.y + P.h * 0.3, R: P.y + P.h * 0.3, T: P.y + 18, B: P.y + P.h - 18 }[W2.side];
      g.save(); g.globalAlpha = a; g.fillStyle = '#ff7a59'; g.strokeStyle = '#fff'; g.lineWidth = 2.5; for (let i = 0; i < 3; i++) { const o = i * 14 + (W2.t * 40) % 14, x = cx0 + dx * o + (dy ? (i - 1) * 40 : 0), y = cy0 + dy * o + (dx ? (i - 1) * 40 : 0); g.beginPath(); g.moveTo(x + dx * 14, y + dy * 14); g.lineTo(x - dy * 11 - dx * 6, y + dx * 11 - dy * 6); g.lineTo(x + dy * 11 - dx * 6, y - dx * 11 - dy * 6); g.closePath(); g.fill(); g.stroke(); } g.restore();
    }
    // 혼잣말 풍선(접시 밖에 글자 크기를 지켜 그린다)
    for (const m of s.m) if (m.say && phase !== 'win') {
      const [x, y] = screen(m.x, m.y); g.font = '700 15px Gaegu'; const w = Math.min(g.measureText(m.say).width + 16, P.w - 10), bx = clamp(x - w / 2, P.x + 4, P.x + P.w - w - 4), by = y - 34;
      pill(g, bx, by, w, 24, '#fff', '#16233f'); g.beginPath(); g.moveTo(x - 4, by + 23); g.lineTo(x, by + 30); g.lineTo(x + 4, by + 23); g.fillStyle = '#fff'; g.fill(); g.fillStyle = GE_INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(m.say, bx + w / 2, by + 13);
    }
  }
  let geDark = null;
  function drawRing(g, k, a) {
    const R = LY.rings[k], act = cfg.length === 1 || sel === k, pitch = LY.pitch, mine = sim && (phase === 'run' || phase === 'edit');
    const tint = cfg.length > 1 ? (k ? ['#f0b48a', '#ffd9b8'] : ['#7fc3e6', '#c4e8fa']) : baseRows.length ? ['#e8a77a', '#ffcfa6'] : ['#c9a56e', '#c9a56e'];
    g.save(); g.globalAlpha = a * (act || phase === 'run' || phase === 'parade' ? 1 : 0.66);
    g.fillStyle = 'rgba(10,22,48,.66)'; rr2(g, R.x, R.y, R.w, R.h, 16); g.fill();
    rr2(g, R.x + 3, R.y + 3, R.w - 6, R.h - 6, 14); g.lineWidth = 5; g.strokeStyle = act ? tint[1] : tint[0]; g.stroke(); g.setLineDash([2.5, 5]); g.strokeStyle = 'rgba(122,86,40,.8)'; g.stroke();
    if (mine) { const per = 2 * (R.w + R.h); g.setLineDash([22, per - 22]); g.lineDashOffset = -t * 90; g.lineWidth = 3; g.strokeStyle = 'rgba(255,248,200,.85)'; g.stroke(); }
    g.setLineDash([]);
    if (cfg.length > 1) { const nm = ['길잡이', '일꾼'][k] || '고리'; g.font = '13px "Do Hyeon"'; const w = g.measureText(nm).width + 14; pill(g, R.x + 22, R.y + 2, w, 16, tint[1]); g.fillStyle = GE_INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nm, R.x + 22 + w / 2, R.y + 10); }
    const off = i => { if (!rowDrag || rowDrag.k !== k) return 0; if (i === rowDrag.i) return rowDrag.dy; const a0 = rowDrag.i, to = rowDrag.to; return to > a0 && i > a0 && i <= to ? -pitch : to < a0 && i < a0 && i >= to ? pitch : 0; };
    const order = R.rows.map((_, i) => i).sort((p, q) => (rowDrag && rowDrag.k === k && p === rowDrag.i ? 1 : 0) - (rowDrag && rowDrag.k === k && q === rowDrag.i ? 1 : 0));
    for (const i of order) {
      const r = R.rows[i], y = r.y + off(i), lv = lit[k][i], row = rings[k][i];
      if (lv > 0.03) { rr2(g, r.gx - 3, y - 1, r.dx + r.sw - r.gx + 6, r.h + 2, 11); g.fillStyle = 'rgba(255,226,110,' + 0.34 * lv + ')'; g.fill(); const top = topRow[k] === i; g.strokeStyle = top ? 'rgba(255,214,60,.98)' : 'rgba(255,238,150,' + 0.4 * lv + ')'; g.lineWidth = top ? 3.4 : 1.6; g.stroke(); }
      const beadX = R.x + 3, beadY = y + r.h / 2; if (lv > 0.03) geDot(g, beadX, beadY, 11, 'rgba(255,240,150,' + 0.5 * lv + ')'); geDot(g, beadX, beadY, 5.5, lv > 0.3 ? '#fff3a0' : '#8b6a3a', '#3d2a14', 1.4);
      if (hearN[k][i] > 0 && sim && (phase === 'run' || phase === 'edit')) { g.fillStyle = lv > 0.5 ? '#ffe9a8' : '#cdb88f'; g.font = '19px "Do Hyeon"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(hearN[k][i], r.gx + 13, y + r.h / 2 - 5); g.font = '10px "Do Hyeon"'; g.fillText('마리', r.gx + 13, y + r.h / 2 + 9); } else { g.strokeStyle = 'rgba(205,184,143,.9)'; g.lineWidth = 3; g.lineCap = 'round'; for (let j = -1; j <= 1; j++) { g.beginPath(); g.moveTo(r.gx + 6, y + r.h / 2 + j * 6); g.lineTo(r.gx + 20, y + r.h / 2 + j * 6); g.stroke(); } }
      for (const d of [0, 1]) {
        const key = row[d], x = d ? r.dx : r.wx, hid = drag && drag.from === 'slot' && press && press.sl && press.sl.k === k && press.sl.i === i && press.sl.d === d;
        if (key && !hid) { const at = slotPop[k + ',' + i + ',' + d], q = at === undefined ? 1 : (t - at) / 0.32; gePiece(g, d, key, x, y, r.sw, r.h, { row: true, hot: lv > 0.5, sc: !calm && q >= 0 && q < 1 ? 1 + 0.3 * Math.sin(q * 3.1416) * (1 - q * 0.4) : 1 }); }
        else { gePath(g, d, x, y, r.sw, r.h, 9, 6); g.fillStyle = 'rgba(255,255,255,.07)'; g.fill(); g.setLineDash([5, 4]); g.strokeStyle = 'rgba(190,210,240,.65)'; g.lineWidth = 2; g.stroke(); g.setLineDash([]); g.fillStyle = 'rgba(190,210,240,.7)'; g.font = '14px "Do Hyeon"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(d ? '무엇을' : '언제', x + r.sw / 2 + (d ? 3 : -2), y + r.h / 2); }
      }
    }
    if (R.base) R.base.forEach((r, j) => { const lv = lit[k][cfg[k].rows + j] || 0, row = baseRows[j]; g.globalAlpha = a * 0.8; if (lv > 0.03) { rr2(g, r.gx - 3, r.y - 1, r.dx + r.sw - r.gx + 6, r.h + 2, 11); g.fillStyle = 'rgba(255,226,110,' + 0.3 * lv + ')'; g.fill(); }
      g.fillStyle = '#9fb2cf'; rr2(g, r.gx + 6, r.y + r.h / 2 - 2, 14, 11, 3); g.fill(); g.strokeStyle = '#9fb2cf'; g.lineWidth = 2.4; g.beginPath(); g.arc(r.gx + 13, r.y + r.h / 2 - 3, 4.5, 3.14, 6.28); g.stroke();
      gePiece(g, 0, row[0], r.wx, r.y, r.sw, r.h, { row: true, hot: lv > 0.5 }); gePiece(g, 1, row[1], r.dx, r.y, r.sw, r.h, { row: true, hot: lv > 0.5 }); g.fillStyle = 'rgba(40,50,80,.28)'; rr2(g, r.wx, r.y, r.dx + r.sw - r.wx, r.h, 9); g.fill(); });
    g.restore();
  }
  const trayPress = it => press && press.k === 'piece' && press.key === it.key && press.d === it.d;
  function drawTray(g, a) {
    const T = LY.tray; if (a < 0.02) return; const dy = (1 - a) * (T.h + 30);
    g.save(); g.globalAlpha = a; g.translate(0, dy);
    g.fillStyle = 'rgba(255,255,255,.05)'; const ys = [...new Set(T.items.map(i => i.y))]; for (const y of ys) { rr2(g, T.x, y - 2, T.w, 50, 14); g.fill(); }
    for (const it of T.items) { const pr = trayPress(it) && drag ? 0.3 : 1; g.globalAlpha = a * pr; gePiece(g, it.d, it.key, it.x, it.y, it.w, it.h, { sc: trayPress(it) && !drag ? 1.08 : it.key === 'li' && t - liAt < 0.5 && !calm ? 1 + 0.45 * Math.sin((t - liAt) / 0.5 * 3.1416) : 1 }); }
    g.restore();
  }
  function drawSide(g) {
    const B = LY.btn, sd = LY.side, run = phase === 'run' || phase === 'fail', hidden = phase === 'bridge';
    let label = phase === 'edit' ? (mode === 'two' && side === 0 ? '가리기' : '풀어놓기!') : phase === 'win' || phase === 'done' ? '성공!' : '고치기', col = phase === 'edit' ? '#ffd23e' : phase === 'win' ? '#8be28b' : '#ff8a65';
    if (mode === 'two' && side === 0 && phase === 'edit') col = '#c8b6ff';
    if (mode === 'play') { label = '비우기'; col = '#cfe6f3'; }
    const pl = btnPulse > 0 && t - btnPulse < 4 && phase === 'edit' && !calm ? 1 + 0.09 * Math.abs(Math.sin((t - btnPulse) * 7)) : 1, dn = (press && press.k === 'btn' ? 0.95 : 1) * pl; g.save(); g.translate(B.x + B.w / 2, B.y + B.h / 2); g.scale(dn, dn); rr2(g, -B.w / 2, -B.h / 2, B.w, B.h, 16); g.fillStyle = col; g.fill(); g.strokeStyle = GE_INK; g.lineWidth = 3; g.stroke(); g.fillStyle = 'rgba(255,255,255,.35)'; rr2(g, -B.w / 2 + 6, -B.h / 2 + 5, B.w - 12, 10, 5); g.fill();
    g.fillStyle = GE_INK; g.font = '25px "Do Hyeon"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, 0, 3); g.restore();
    if (hidden) return;
    g.textAlign = 'center'; g.textBaseline = 'top';
    if (mode === 'lab') {
      const k = okMercy(), done = book.s[no] & 1;
      if (!done && k >= 3 && phase === 'edit') { const b = LY.teach; pill(g, b.x, b.y, b.w, b.h, '#cfe6f3', GE_INK); g.fillStyle = GE_INK; g.font = '19px "Do Hyeon"'; g.textBaseline = 'middle'; g.fillText('본보기 끼우기', b.x + b.w / 2, b.y + b.h / 2); if (no + 1 < GE_LABS.length && !book.s[no + 1]) { g.fillStyle = '#ffdcb8'; g.font = '12px "Do Hyeon"'; g.fillText('다음 실험도 열렸다', b.x + b.w / 2, b.y + b.h + 9); } }
      else { g.textAlign = 'left'; g.font = '13px "Do Hyeon"'; let y = B.y + 64; const lim = cfg.reduce((a, c) => a + c.ans.length, 0), got = book.s[no];
        for (const [n, tx] of [[2, L.bonus.w], [3, '줄 ' + lim + '개 이하']]) { star(g, sd.x + 7, y + 8, 7, got >> (n - 1) & 1 ? '#ffd23e' : '#5a7099'); g.fillStyle = got >> (n - 1) & 1 ? '#ffe9a8' : '#a9c0e0'; const lines = geWrap(g, tx, sd.w - 20), pr = n === 2 && sim.bonus && (phase === 'run' || phase === 'fail') ? String(sim.bonus) : ''; lines.slice(0, 3).forEach((l, j) => g.fillText(l, sd.x + 18, y + j * 15)); let cnt = Math.max(1, Math.min(3, lines.length)); if (pr) { g.fillStyle = '#ffe27a'; g.fillText('· ' + pr, sd.x + 18, y + cnt * 15); cnt++; } y += cnt * 15 + 6; } }
    } else if (mode === 'play') { for (const b of LY.tools) { const on = tool === b.k; rr2(g, b.x, b.y, b.w, b.h, 12); g.fillStyle = on ? '#ffd23e' : 'rgba(255,255,255,.12)'; g.fill(); g.strokeStyle = on ? GE_INK : 'rgba(190,210,240,.6)'; g.lineWidth = 2; g.stroke(); const cx0 = b.x + b.w / 2, cy0 = b.y + 18; if (b.k === 'r') geIcon(g, 0, 're', cx0, cy0, 11); else if (b.k === 'b') geIcon(g, 0, 'bl', cx0, cy0, 11); else if (b.k === 'st') geIcon(g, 0, 'st', cx0, cy0, 11); else { geSoap(g, { x: cx0, y: cy0, r: 10, id: 1 }, t); } g.fillStyle = on ? GE_INK : '#dfeaf7'; g.font = '12px "Do Hyeon"'; g.textBaseline = 'alphabetic'; g.fillText({ r: '빨강', b: '파랑', soap: '비누', st: '낯선 것' }[b.k], cx0, b.y + b.h - 4); } }
    else { g.fillStyle = '#a9c0e0'; g.font = '14px "Do Hyeon"'; g.textBaseline = 'top'; const ls = geWrap(g, mode === 'cup' ? '손은 못 댄다. 45초 안에 더 많이 살아남자.' : '손은 못 댄다. 보기만 한다.', sd.w - 4); ls.forEach((l, j) => g.fillText(l, sd.x + sd.w / 2, B.y + 64 + j * 17)); }
  }
  function drawBar(g) {
    const b = LY.bar; if (phase === 'bridge') return; g.save();
    // 꼬물이 얼굴: 조각을 끼우면 폴짝 바뀐다
    const cp = mode === 'two' ? SIDE[side][1] : cfg.length > 1 ? (sel ? '#ffc7a6' : '#a9d8f0') : GE_BODY, P = rings[sel].map(r => (full(r) ? r : null)), hop = (t - popAt) / 0.3;
    geDot(g, b.x + 24, b.y + 24, 24, 'rgba(120,170,220,.22)', '#4d6a96', 2.5); g.save(); g.beginPath(); g.arc(b.x + 24, b.y + 24, 23, 0, 6.2832); g.clip();
    geGerm(g, b.x + 24, b.y + 27, 15, { dir: Math.sin(t) * 0.3, v: 0, look: geLook(P), col: cp, t, id: 3, hop: !calm && hop >= 0 && hop < 1 ? hop : 0, flag: cfg.length > 1 && !sel, fresh: (() => { const o = {}; for (const f in freshAt) { const q = 1 - (t - freshAt[f]) / 0.45; if (q > 0 && !calm) o[f] = q; } return o; })(), eyes: phase === 'fail' ? 2 : 0, full: false, gaze: [Math.sin(t * 0.7) * 4, 0] }); g.restore();
    const x0 = b.x + 56; let goal = mode === 'lab' ? L.goal : mode === 'cup' ? asker.name + '의 꼬물이를 이겨라' : mode === 'two' ? (phase === 'run' || phase === 'win' ? '45초 뒤 더 많이 남은 편이 이긴다' : SIDE[side][0] + ' 차례. 둘이 하나씩 짠다') : '놀이 접시. 마음대로 해 본다';
    const run = phase === 'run' || phase === 'win', pw = run ? (mode === 'two' || mode === 'cup' ? 84 : 62) : 0;
    const said = toast && toast.kind === 'say'; if (said) { const T = toast, a = Math.min(1, T.t * 5, (T.ttl - T.t) * 3); g.globalAlpha = a; pill(g, b.x + 52, b.y + 2, b.w - 52 - pw, 44, '#fff', GE_INK); if (T.face >= 0) { g.save(); g.beginPath(); g.arc(b.x + 72, b.y + 24, 18, 0, 6.2832); g.fillStyle = '#e8f4fb'; g.fill(); g.clip(); castHead(g, CAST[T.face], b.x + 72, b.y + 26, 0.78); g.restore(); } g.fillStyle = GE_INK; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = '700 17px Gaegu'; const tw = b.w - 52 - pw - (T.face >= 0 ? 58 : 20); let tl = geWrap(g, T.text, tw); for (let q = 16; tl.length > 2 && q > 11; q--) { g.font = '700 ' + q + 'px Gaegu'; tl = geWrap(g, T.text, tw); } tl.slice(0, 2).forEach((l, i) => g.fillText(l, b.x + (T.face >= 0 ? 96 : 66), b.y + 24 + (i - (Math.min(2, tl.length) - 1) / 2) * 18)); g.globalAlpha = 1; } else { g.fillStyle = '#e4f2fb'; g.textAlign = 'left'; g.textBaseline = 'middle'; let f = 17; g.font = f + 'px "Do Hyeon"'; const w = b.w - 56 - pw - 4;
    let lines = geWrap(g, goal, w); if (lines.length > 1) { f = 15; g.font = f + 'px "Do Hyeon"'; lines = geWrap(g, goal, w); }
    if (lines.length === 1) { g.fillText(lines[0], x0, b.y + 16); g.font = '700 15px Gaegu'; g.fillStyle = '#ffdcb8'; g.fillText(geName(rings[sel]), x0, b.y + 37, w); } else lines.slice(0, 3).forEach((l, i) => g.fillText(l, x0, b.y + 12 + i * 17)); }
    if (run) { const sc = sim.got + '/' + sim.need, tm = Math.ceil(sim.left); pill(g, b.x + b.w - pw, b.y + 3, pw, 42, 'rgba(10,22,48,.7)', '#4d6a96'); g.textAlign = 'center'; g.fillStyle = '#fff3a0'; g.font = '20px "Do Hyeon"'; if (mode === 'two' || mode === 'cup') { const cl = colors(); g.fillStyle = cl[0]; g.textAlign = 'right'; g.fillText(sim.cnt[0], b.x + b.w - pw / 2 - 6, b.y + 18); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(':', b.x + b.w - pw / 2, b.y + 17); g.fillStyle = cl[1]; g.textAlign = 'left'; g.fillText(sim.cnt[1], b.x + b.w - pw / 2 + 6, b.y + 18); g.textAlign = 'center'; } else g.fillText(mode === 'lab' ? (sim.hold > 0 ? '그대로!' : sc) : sim.cnt[0] + ':' + sim.cnt[1], b.x + b.w - pw / 2, b.y + 18); g.fillStyle = tm <= 8 ? '#ff9c8a' : '#a9c0e0'; g.font = '14px "Do Hyeon"'; if (sim.hold > 0) { g.fillStyle = '#ffe27a'; g.fillText(sim.hold.toFixed(1) + '초', b.x + b.w - pw / 2, b.y + 36); } else g.fillText(tm + '초', b.x + b.w - pw / 2, b.y + 36); }
    g.restore();
  }
  function drawToast(g) {
    const P = LY.plate, T = toast; if (!T || phase === 'final' || T.kind === 'say') return; const a = Math.min(1, T.t * 5, T.kind === 'fail' ? 1 : (T.ttl - T.t) * 3), w = LY.land ? P.w - 16 : Math.max(P.w - 16, Math.min(LY.Wc - 16, 344)); let lines, hh;   // 접시가 작아지는 화면에서도 글은 화면 폭을 쓴다
    g.save(); g.globalAlpha = a; g.font = '700 ' + (T.kind === 'oops' ? 21 : 19) + 'px Gaegu'; const tw = w - (T.face >= 0 ? 56 : 30);
    lines = geWrap(g, T.text, tw); const hl = T.hint ? geWrap(g, T.who + ': ' + T.hint, tw) : []; hh = 14 + lines.length * 24 + (hl.length ? hl.length * 20 + 6 : 0); hh = Math.max(hh, T.face >= 0 ? 52 : 0);
    const x = LY.land ? P.x + 8 : (LY.Wc - w) / 2, y = Math.max(6, P.y + P.h - hh - (T.kind === 'oops' ? 46 : 12)) + (1 - Math.min(1, T.t * 6)) * 14;
    if (T.kind === 'oops') { pill(g, x, y, w, hh + 22 + (T.line ? 16 : 0), '#fff3a8', '#b88a1a'); g.fillStyle = '#d96b5a'; g.fillRect(x + 14, y + 4, 3, hh + 14 + (T.line ? 16 : 0)); g.fillStyle = '#7a6420'; g.font = '14px "Do Hyeon"'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText('사고 일지에 적었다', x + 26, y + 6); g.fillStyle = GE_INK; g.font = '700 22px Gaegu'; g.fillText(T.text, x + 26, y + 22); if (T.line) { g.fillStyle = '#7a6b64'; g.font = '700 16px Gaegu'; g.fillText(T.line, x + 26, y + 46); } }
    else { pill(g, x, y, w, hh, T.kind === 'fail' ? 'rgba(14,26,56,.94)' : 'rgba(255,255,255,.96)', GE_INK); if (T.face >= 0) { g.save(); g.beginPath(); g.arc(x + 28, y + 28, 22, 0, 6.2832); g.fillStyle = '#e8f4fb'; g.fill(); g.clip(); castHead(g, CAST[T.face], x + 28, y + 30, 0.95, T.kind === 'fail' ? 5 : undefined); g.restore(); }
      g.fillStyle = T.kind === 'fail' ? '#fff3df' : GE_INK; g.textAlign = 'left'; g.textBaseline = 'top'; g.font = '700 19px Gaegu'; lines.forEach((l, i) => g.fillText(l, x + (T.face >= 0 ? 56 : 14), y + 8 + i * 24)); if (hl.length) { g.fillStyle = '#ffdcb8'; g.font = '700 17px Gaegu'; hl.forEach((l, i) => g.fillText(l, x + 56, y + 14 + lines.length * 24 + i * 20)); } }
    g.restore();
  }
  function drawFoeRing(g) {   // 대회: 상대의 고리도 같은 모양(위 두 줄은 짠 것, 아래 두 줄은 잠긴 것). 풀어놓으면 접고 조각 칸 자리에 나란히 보인다
    const P = LY.plate, run = phase !== 'edit', rows = [...fr.prog.map(r => [r, 0]), ...GE_BASE.map(r => [r, 1])], tip = !run && fr.tip;
    if (run) {
      const T = LY.tray, rh = 29, pw = Math.floor((T.w - 40) / 4), x = T.x, y = T.y + T.h - (rh * 2 + 26);
      g.save(); rr2(g, x, y, T.w, rh * 2 + 24, 14); g.fillStyle = 'rgba(10,22,48,.66)'; g.fill(); rr2(g, x + 3, y + 3, T.w - 6, rh * 2 + 18, 12); g.lineWidth = 4; g.strokeStyle = '#9ad28a'; g.stroke();
      g.fillStyle = '#c9f0b8'; g.font = '13px "Do Hyeon"'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(asker.name + '의 고리', x + 12, y + 5);
      rows.forEach(([r, lock], i) => { const col = i >> 1, row = i & 1, xx = x + 10 + col * (pw * 2 + 8), yy = y + 20 + row * rh; g.globalAlpha = lock ? 0.7 : 1; gePiece(g, 0, r[0], xx, yy, pw, rh - 3, { row: true }); gePiece(g, 1, r[1], xx + pw + 2, yy, pw + 2, rh - 3, { row: true }); });
      g.restore(); return;
    }
    const pw = 46, rh = 24, w = pw * 2 + 36; g.font = '700 14px Gaegu'; const tl = tip ? geWrap(g, '접시: ' + tip, w - 14) : [], th = tl.length ? tl.length * 15 + 2 : 0, h = rows.length * rh + 22 + th, x = P.x + 6, y = P.y + 6;
    g.save(); g.globalAlpha = 0.94; pill(g, x, y, w, h, 'rgba(10,22,48,.86)', '#9ad28a'); g.fillStyle = '#c9f0b8'; g.font = '13px "Do Hyeon"'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(asker.name + '의 고리', x + 10, y + 5);
    rows.forEach(([r, lock], i) => { const yy = y + 21 + i * rh; g.globalAlpha = lock ? 0.7 : 0.95; gePiece(g, 0, r[0], x + 8, yy, pw, rh - 2, { row: true }); gePiece(g, 1, r[1], x + 8 + pw + 3, yy, pw + 8, rh - 2, { row: true }); });
    if (tip) { g.globalAlpha = 1; g.fillStyle = '#cfe6f3'; g.font = '700 14px Gaegu'; tl.forEach((l, i) => g.fillText(l, x + 9, y + h - th + i * 15)); }
    g.restore();
  }
  function drawPeek(g) {
    const P = LY.plate, sh = []; let m = null, title = '', rows = [];
    if (fr && mode === 'cup') { drawFoeRing(g); return; } else if (peek && peek.m && phase === 'edit' && sim.m.includes(peek.m)) { m = peek.m; title = '낯선 세균의 고리'; rows = m.prog.map(geSentence).filter(Boolean); if (!rows.length) rows = ['(비었다)']; } else return;
    const w = 190, h = 24 + rows.length * 21, x = mode === 'cup' ? P.x + 8 : clamp(screen(m.x, m.y)[0] - w / 2, P.x + 6, P.x + P.w - w - 6), y = mode === 'cup' ? P.y + 8 : clamp(screen(m.x, m.y)[1] - h - 20, P.y + 6, P.y + P.h - h - 6);
    g.save(); g.globalAlpha = 0.95; pill(g, x, y, w, h, '#f2ead2', '#7a6b64'); g.fillStyle = '#d96b5a'; g.fillRect(x + 8, y + 4, 3, h - 8); g.fillStyle = '#7a6b64'; g.font = '13px "Do Hyeon"'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(title, x + 16, y + 5); g.fillStyle = GE_INK; g.font = '700 17px Gaegu'; rows.forEach((r, i) => g.fillText(r, x + 16, y + 22 + i * 21)); g.restore();
  }
  function drawRibbon(g) {
    const P = LY.plate; if (phase !== 'run' && phase !== 'edit' || !sim || !sim.m || mode === 'cup' && phase === 'edit' && P.h < 230) return; let text = '';
    for (let k = 0; k < cfg.length && !text; k++) if (topRow[k] >= 0 && hearN[k][topRow[k]] > 0) { const i = topRow[k], r = i < rings[k].length ? rings[k][i] : baseRows[i - rings[k].length]; text = '지금 ' + hearN[k][i] + '마리: ' + geSentence(r); }
    if (!text) return;
    g.save(); g.font = '700 16px Gaegu'; const w = Math.min(LY.Wc - 16, g.measureText(text).width + 26); pill(g, P.x + (P.w - w) / 2, P.y + P.h - 28, w, 22, 'rgba(255,226,110,.95)'); g.fillStyle = GE_INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, P.x + P.w / 2, P.y + P.h - 16); g.restore();
  }
  function tutor() {
    if (mode !== 'lab' || no !== 0 || book.s[0] || phase === 'fail' || touchedOnce) return null; const r0 = rings[0][0], T = LY.tray.items, at = (d, key) => { const it = T.find(i => !!i.d === !!d && i.key === key); return it && [it.x + it.w / 2, it.y + 26]; };
    if (phase === 'edit') { if (!liOut) { if (!r0[0]) return at(0, 'al'); if (!r0[1]) return at(1, 'go'); return null; } if (r0[0] !== 'li') return at(0, 'li'); if (!r0[1]) return at(1, 'go'); return [LY.btn.x + LY.btn.w / 2, LY.btn.y + 34]; }
    if (phase === 'run' && !demoOn()) { const m = sim.m[0]; if (!m) return null; const [x, y] = screen(m.x, m.y); return [x, y + 46 * LY.plate.s + 6, 1]; }
    return null;
  }
  let touchedOnce = false;
  function tapHint(g) {   // 3번: 접시를 안 치면 꼬물이 옆 빈 곳을 톡톡 치는 손가락. 두 번 치면 사라진다
    if (!(mode === 'lab' && L.tap && (phase === 'edit' || phase === 'run')) || tapsDone >= 2 || sim.t < 1.5 || t - lastTapT < 1.5 || press && press.k === 'light') return;
    const m = sim.m.find(q => q.team === 0); if (!m) return; const [x, y] = screen(clamp(m.x + 34, 20, 340), clamp(m.y + 26, 20, 380)), k = (t % 1.2) / 1.2;
    geHand(g, x + 6, y + 30 - (k < 0.4 ? 14 * (1 - k / 0.4) : 0), k > 0.4 && k < 0.8 ? (k - 0.4) / 0.4 : 0);
  }
  // 이 실험에서 손이 하는 일. 접시 위 가장자리에 늘 붙어 있다
  function useText() { const R = rings.flat(); return wantsLight && !seesLight() && R.some(full) && liOut ? '빛을 보는 줄이 아직 없다' : L.use.w; }
  function drawUse(g) {
    if (mode !== 'lab' || phase === 'parade' || phase === 'win' || phase === 'fail') return; const P = LY.plate, k = L.use.k, tx = useText(), hot = k === 'light' || k === 'tap';
    g.save(); let f = 17; do g.font = '700 ' + f + 'px Gaegu'; while (g.measureText(tx).width > P.w - 62 && f-- > 12); const w = g.measureText(tx).width + 46, x = P.x + 10, y = Math.max(LY.bar.y + LY.bar.h + 1, P.y - 9), h = 25;
    pill(g, x, y, w, h, hot ? '#fff3a8' : '#dfeaf3', GE_INK); g.save(); g.beginPath(); g.rect(x, y + 1, 32, h - 2); g.clip(); g.translate(x + 17, y + 10); g.scale(0.42, 0.42); g.globalAlpha = k === 'none' ? 0.45 : 1; geHand(g, 0, 0, 0); g.restore();
    if (k === 'none') { g.strokeStyle = '#d9534a'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x + 9, y + 20); g.lineTo(x + 26, y + 5); g.stroke(); }
    g.fillStyle = GE_INK; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(tx, x + 34, y + h / 2 + 1); g.restore();
  }
  // 시범: 빛이 갈 길을 점선으로 긋고, 손가락이 그 길을 끈다
  function drawDemo(g) {
    if (!demoOn() || lightOn) return; const W2 = L.use.path, len = W2.slice(1).map((p, i) => Math.hypot(p[0] - W2[i][0], p[1] - W2[i][1])), all = len.reduce((a, b) => a + b, 0), T = Math.max(1.6, all / 150), u = demoT % (T + 0.9);
    let d = clamp((u - 0.4) / T, 0, 1) * all, i = 0; while (i < len.length - 1 && d > len[i]) d -= len[i++]; const q = d / len[i], px = W2[i][0] + (W2[i + 1][0] - W2[i][0]) * q, py = W2[i][1] + (W2[i + 1][1] - W2[i][1]) * q, [x, y] = screen(px, py), P = LY.plate;
    g.save(); g.strokeStyle = 'rgba(214,150,20,.75)'; g.lineWidth = 3; g.setLineDash([3, 9]); g.lineCap = 'round'; g.beginPath(); W2.forEach((p, n) => g[n ? 'lineTo' : 'moveTo'](...screen(p[0], p[1]))); g.stroke(); g.setLineDash([]);
    geDot(g, x, y, 34 * P.s, 'rgba(255,226,110,.5)'); geDot(g, x, y, 7, '#fffbe0', '#e0a21a', 2.5); geHand(g, x + 4, y + 46 * P.s, 0);
    g.font = '700 18px Gaegu'; g.textAlign = 'center'; g.textBaseline = 'middle'; const tx = '손을 대고 이렇게 끌면 시작한다', w = Math.min(P.w - 12, g.measureText(tx).width + 28); pill(g, P.x + (P.w - w) / 2, P.y + P.h - 38, w, 30, '#fff', GE_INK); g.fillStyle = GE_INK; g.fillText(tx, P.x + P.w / 2, P.y + P.h - 22, w - 12); g.restore();
  }
  function draw() {
    const g = cx; g.save(); g.scale(zoomOut() / scale, zoomOut() / scale); LY = lay(); const Wc = LY.Wc, Hc = LY.Hc;
    const bg = g.createLinearGradient(0, 0, 0, Hc); bg.addColorStop(0, '#1d3158'); bg.addColorStop(1, '#101b34'); g.fillStyle = bg; g.fillRect(0, 0, Wc, Hc); g.strokeStyle = 'rgba(140,180,225,.06)'; g.lineWidth = 1; for (let x = 0; x < Wc; x += 26) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, Hc); g.stroke(); } for (let y = 0; y < Hc; y += 26) { g.beginPath(); g.moveTo(0, y); g.lineTo(Wc, y); g.stroke(); }
    if (phase === 'bridge') { drawBridge(g, Wc, Hc); g.restore(); return; }
    if (phase === 'final') { drawFinal(g, Wc, Hc); g.restore(); return; }
    drawBar(g); drawPlate(g, sim); if (!demoOn()) drawRibbon(g); drawUse(g); drawDemo(g); drawPeek(g); drawToast(g);
    const ra = phase === 'edit' ? 1 : phase === 'fail' ? 1 : 1; for (let k = 0; k < cfg.length; k++) drawRing(g, k, ra); drawTray(g, 1 - trayOff); drawSide(g);
    if (drag && (drag.from === 'tray' || press && press.moved)) { const pw = LY.pw + 8, sl = near(drag.x, drag.y - 34); if (sl && sl.d === drag.d && allowed(sl.k, drag.d, drag.key)) { const r = LY.rings[sl.k].rows[sl.i], x = drag.d ? r.dx : r.wx; gePath(g, drag.d, x, r.y, r.sw, r.h, 9, 6); g.strokeStyle = '#ffd23e'; g.lineWidth = 3.5; g.stroke(); } if (press && press.moved) gePiece(g, drag.d, drag.key, drag.x - pw / 2, drag.y - 34 - 25, pw, 50, { sc: 1.1, row: false }); }
    tapHint(g); const h = tutor(); if (h && !drag && !lightOn) { const k = (hintT % 2.2) / 2.2, near2 = k < 0.45 ? 1 - Math.pow(1 - k / 0.45, 3) : 1; geHand(g, h[0] + 26 * (1 - near2), h[1] + 56 * (1 - near2), k > 0.45 && k < 0.8 ? (k - 0.45) / 0.35 : 0); }
    for (const p of fx) { g.globalAlpha = 1 - p.t / p.m; if (p.k === 'ring') { g.strokeStyle = p.c; g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y, p.r * (0.3 + p.t / p.m), 0, 6.2832); g.stroke(); } else if (p.k === 'bub') { geDot(g, p.x, p.y, p.r, 'rgba(255,255,255,.35)', 'rgba(255,255,255,.95)', 1.5); } else geDot(g, p.x, p.y, p.r, p.c); } g.globalAlpha = 1;
    g.restore();
  }
  function drawBridge(g, Wc, Hc) {
    const w = Math.min(Wc - 40, 360), x = (Wc - w) / 2, y = Math.min(Hc * 0.28, Hc - 290), put = (s, f, font, yy) => { do g.font = font.replace('#', f); while (g.measureText(s).width > w - 10 && f-- > 12); g.fillText(s, Wc / 2, yy); }; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#e4f2fb'; g.font = '26px "Do Hyeon"'; g.fillText('고리를 가렸다', Wc / 2, y);
    geGerm(g, Wc / 2, y + 90, 36, { dir: 0, v: 0, look: geLook(geNone), col: SIDE[0][1], t, id: 4, eyes: 1, hop: 0 }); g.fillStyle = '#ffdcb8'; put('분홍 편 꼬물이는 고리를 숨겼다', 28, '700 #px Gaegu', y + 160);
    pill(g, x, y + 200, w, 74, SIDE[1][1], GE_INK); g.fillStyle = GE_INK; put('초록 편 차례. 폰을 넘기고 누르세요', 27, '#px "Do Hyeon"', y + 237);
  }
  function drawFinal(g, Wc, Hc) {
    const f = fin, P = LY.plate, a = f.k === 4 ? 1 - f.gone : 1;
    // 접시: 처음엔 평소 크기, 조각이 다 빠지면 화면 가운데로 커진다
    drawPlate(g, sim); g.save(); g.translate(P.x, P.y); g.scale(P.s, P.s); const L0 = geLook(finProg());
    g.globalAlpha = a; geGerm(g, f.x, f.y, 22, { dir: f.dir, v: f.v, look: L0, col: GE_BODY, t, id: 1, hop: f.k === 3 && f.t > 0.2 && f.t < 0.6 ? (f.t - 0.2) / 0.4 : f.sat ? 0 : 0, eyes: f.sat ? 1 : 0, gaze: f.k === 3 && f.t < 1.1 ? [0, 8] : f.held ? [f.tx - f.x, f.ty - f.y] : null, glow: false, on: [] }); g.globalAlpha = 1;
    if (f.hand) { const q = (t % 2) / 2; g.strokeStyle = 'rgba(255,255,255,' + 0.5 * (1 - q) + ')'; g.lineWidth = 3; g.beginPath(); g.arc(90, 320, 20 + q * 40, 0, 6.2832); g.stroke(); }
    if (f.held) geDot(g, f.tx, f.ty, 40, 'rgba(255,244,170,.25)');
    g.restore();
    if (f.k === 0 || f.k === 1) { const ra = f.k === 0 ? 1 : Math.max(0, 1 - f.t * 1.4); if (ra > 0) { for (let k = 0; k < cfg.length; k++) drawRing(g, k, ra); } }
    if (f.say) { g.save(); g.globalAlpha = Math.min(1, f.sayT * 1.2); g.fillStyle = '#fff3df'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 30px Gaegu'; g.fillText(f.say, Wc / 2, P.y - 22 > 28 ? P.y - 22 : P.y + P.h + 24); g.restore(); }
    if (f.hand) { const [sx, sy] = screen(90, 320); g.globalAlpha = 0.5 + 0.3 * Math.sin(t * 3); geHand(g, sx + 6, sy + 30, 0); g.globalAlpha = 1; }
    for (const p of fx) { g.globalAlpha = 1 - p.t / p.m; if (p.k === 'ring') { g.strokeStyle = p.c; g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y, p.r * (0.3 + p.t / p.m), 0, 6.2832); g.stroke(); } else geDot(g, p.x, p.y, p.r, p.c); } g.globalAlpha = 1;
  }

  const api = {
    update, draw, score: () => 0, unit: '', best: 'germbest', mid: () => (L ? L.name : '꼬물이'), key() {},
    down(x, y) { press0(x, y); if (press && press.k === 'light') touchedOnce = true; },
    move: move0, up: () => (over() ? drop0() : up0()), cancel: drop0,
    test: { demo: demoOn, use: () => (L ? useText() : ''), tapHint: () => mode === 'lab' && !!L.tap && (phase === 'edit' || phase === 'run') && tapsDone < 2 && sim.t >= 1.5 && t - lastTapT >= 1.5, light: () => lightOn, pulse: () => btnPulse > 0 && t - btnPulse < 4, hand: (x, y) => { lightOn = x != null; lightAt = x == null ? null : [x, y]; if (x != null) touchedOnce = true; }, get phase() { return phase; }, get sim() { return sim; }, rings: () => rings, lay: () => (LY = lay()), cfg, book: () => book, sel: () => sel, setSel: k => { sel = k; }, release, fix, fin: () => fin, toast: () => toast, lit: () => lit, drag: () => drag, fails: () => fails, mode, no, dump: () => ({ phase, t, fx: fx.length }), winNow, failNow, afterWin, startFinal, sigOf: sig },
  };
  return api;
};

// ---- 고르는 화면: 과학실
function geDish(g, x, y, r, lit) {
  const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r); gr.addColorStop(0, lit ? '#eaf7fd' : '#5c7194'); gr.addColorStop(1, lit ? '#b5d0e2' : '#33466b');
  geDot(g, x, y, r, gr, lit ? '#ffffff' : '#4d6a96', r * 0.07); g.strokeStyle = lit ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.14)'; g.lineWidth = r * 0.06; g.beginPath(); g.arc(x, y, r * 0.78, 3.4, 4.6); g.stroke();
}
function geLabSay(b, n) {
  return b.end ? '아무것도 안 시켰는데. 그래도 오네.' : n >= 11 ? '내일은 대청소 날이야. 보내 줘야 해.' : n >= 4 ? '배양 대회가 열렸어. 친구 고리를 먼저 읽어 봐.' : n >= 1 ? '조각을 끼우면 딱 그대로만 해. 딱.' : '현미경에 한 마리 찾았어. 근데 아무것도 안 해.';
}
function geLab(to) {
  openPage('lab');
  const b = geBook(), n = geDone(b), open = opened('germ', b.s.map(m => m & 1)), now = b.s.findIndex((m, i) => open[i] && !(m & 1)), stars = b.s.reduce((a, m) => a + geStarN(m), 0);
  $('labstars').textContent = '별 ' + stars + '/' + GE_LABS.length * 3; $('labsay').textContent = geLabSay(b, n);
  { const c = $('labface'), g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.save(); g.scale(2, 2); geDish(g, 33, 33, 31, true); castHead(g, CAST[8], 33, 36, 0.98, b.end ? 7 : 4); g.restore(); }
  $('labs').innerHTML = GE_LABS.map((L, i) => '<button data-lab="' + i + '"' + (open[i] ? '' : ' disabled') + ' class="' + (b.s[i] & 1 ? 'lit' : '') + (i === now ? ' now' : '') + '" aria-label="실험 ' + (i + 1) + (open[i] ? ' ' + L.name : ' 잠김') + '"><canvas width="184" height="184"></canvas><b>' + (open[i] ? L.name : (i + 1) + '번 실험') + '</b><i>' + [0, 1, 2].map(k => '<u' + (b.s[i] >> k & 1 ? ' class="on"' : '') + '></u>').join('') + '</i></button>').join('');
  [...$('labs').querySelectorAll('canvas')].forEach((c, i) => {
    const g = c.getContext('2d'); g.scale(2, 2); geDish(g, 46, 46, 43, open[i] && true);
    if (open[i]) { castHead(g, CAST[GE_LABS[i].who], 46, 50, 1.25, b.s[i] & 1 ? 7 : undefined); geGerm(g, 72, 72, 11, { dir: 0.4, v: 0, look: geLook(b.s[i] & 1 ? GE_LABS[i].ans.length && !Array.isArray(GE_LABS[i].ans[0][0]) ? GE_LABS[i].ans : geNone : geNone), col: GE_BODY, t: 1 + i, id: i + 2, eyes: 0 }); }
    else { g.fillStyle = 'rgba(255,255,255,.22)'; g.font = '36px "Do Hyeon"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 46, 48); }
  });
  const seen = geBits(b.oops); $('oopshd').textContent = '사고 일지 ' + seen + '/' + GE_OOPS.length;
  $('oops').innerHTML = GE_OOPS.map((o, i) => b.oops >> i & 1 ? '<li class="yes"><canvas width="88" height="88" data-oops="' + o.id + '"></canvas><div><b>' + o.name + '</b><span>' + (GE_OOPSLINE[o.id] || o.tip) + '</span></div></li>' : '<li class="no"><b>' + '가'.repeat(o.name.length) + '</b><span>' + o.tip + '</span></li>').join('');
  for (const c of $('oops').querySelectorAll('canvas')) { const g = c.getContext('2d'), id = c.dataset.oops, P = { tail: [['al', 'go']], stone: [['al', 'ro']], bite: [['fr', 'ea']], soap: [['bl', 'go']], flood: [['al', 'di']], fast: [['al', 'di']], snot: [['al', 'mr']], cheer: [['re', 'go']], apart: [['fr', 'ru']], night: [['al', 'gl']], jail: [['fr', 'ro']], rest: [] }[id] || []; g.scale(2, 2); geGerm(g, 22, 25, 15, { dir: 0.5, v: 0.3, look: geLook(P), col: GE_BODY, t: 1.3, id: 5, eyes: id === 'rest' || id === 'stone' ? 1 : 2, stone: id === 'stone', gape: id === 'bite' ? 1 : 0, full: id === 'flood' || id === 'fast', glow: id === 'night' }); }
  const cupOpen = n >= 4; $('cuphd').textContent = '배양 대회 ' + geBits(b.pals) + '/' + GE_PALS.length;
  $('cupsay').textContent = cupOpen ? '친구의 고리를 먼저 읽고, 거기에 맞춰 내 것을 짠다. 이기면 병이 선반에 놓인다.' : '실험 넷을 끝내면 우리 반이 도전해 온다.';
  $('cup').innerHTML = GE_PALS.map((p, i) => '<button data-pal="' + i + '"' + (cupOpen ? '' : ' disabled') + ' class="' + (b.pals >> GE_PALS[i].bit & 1 ? 'won' : '') + '" aria-label="' + CAST[p.id].name + ' 꼬물이와 겨루기"><canvas width="124" height="124"></canvas><b>' + CAST[p.id].name + '</b></button>').join('');
  [...$('cup').querySelectorAll('canvas')].forEach((c, i) => { const g = c.getContext('2d'), k = CAST[GE_PALS[i].id]; g.scale(2, 2); if (!cupOpen) g.globalAlpha = 0.5; castHead(g, k, 31, 33, 0.95); if (b.pals >> GE_PALS[i].bit & 1) { g.globalAlpha = 1; g.fillStyle = '#ffd23e'; g.strokeStyle = GE_INK; g.lineWidth = 2; rr2(g, 44, 40, 15, 18, 4); g.fill(); g.stroke(); g.fillStyle = '#ffc7a6'; g.fillRect(46, 48, 11, 8); } });
  $('labplay').disabled = n < 3; $('labduel').disabled = n < 3; $('labplay').textContent = n < 3 ? '실험 셋을 끝내면' : '놀이 접시'; $('labduel').textContent = n < 3 ? '실험 셋을 끝내면' : '둘이 겨루기';
  $('lab').scrollTop = 0; if (to === 'cup') $('lab').scrollTop = Math.max(0, $('cuphd').offsetTop - 12);
}
$('labback').onclick = () => menu();
$('labs').onclick = e => { const b = e.target.closest('[data-lab]'); if (b && !b.disabled) start('germ', +b.dataset.lab); };
$('cup').onclick = e => { const b = e.target.closest('[data-pal]'); if (b && !b.disabled) start('germ', 100 + +b.dataset.pal); };
$('labplay').onclick = () => { if (!$('labplay').disabled) start('germ', 40); };
$('labduel').onclick = () => { if (!$('labduel').disabled) start('germ', 200); };
