// 그림 도구, 재료, 음식, 캐릭터. 모두 코드로 그린다(그림 파일 없음).
const INK = '#4a2c1d', TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), seg = (p, a, b) => clamp((p - a) / (b - a));
const ease = p => 1 - (1 - p) ** 3, bounce = p => p < .6 ? (p / .6) ** 2 : 1 - .18 * Math.sin((p - .6) / .4 * Math.PI) * (1 - p) * 2.5;
const mixc = (a, b, p) => { const f = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), x = f(a), y = f(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * p))})`; };
function fin(g, fill, lw, st) { if (fill) { g.fillStyle = fill; g.fill(); } if (lw) { g.strokeStyle = st || INK; g.lineWidth = lw; g.lineJoin = g.lineCap = 'round'; g.stroke(); } }
const cir = (g, x, y, r, f, lw = 0, st) => { g.beginPath(); g.arc(x, y, r, 0, TAU); fin(g, f, lw, st); };
const ell = (g, x, y, a, b, f, lw = 0, st, rot = 0) => { g.beginPath(); g.ellipse(x, y, a, b, rot, 0, TAU); fin(g, f, lw, st); };
const rr = (g, x, y, w, h, r, f, lw = 0, st) => { g.beginPath(); g.roundRect(x, y, w, h, r); fin(g, f, lw, st); };
const pt = {}, pa = (g, d, f, lw = 0, st) => { const p = pt[d] || (pt[d] = new Path2D(d)); if (f) { g.fillStyle = f; g.fill(p); } if (lw) { g.strokeStyle = st || INK; g.lineWidth = lw; g.lineJoin = g.lineCap = 'round'; g.stroke(p); } };
const at = (g, x, y, s, fn, rot = 0) => { g.save(); g.translate(x, y); if (rot) g.rotate(rot); Array.isArray(s) ? g.scale(s[0], s[1]) : g.scale(s, s); fn(g); g.restore(); };

const NAME = { ham: '햄', cheese: '치즈', lettuce: '상추', tomato: '토마토', patty: '고기', onion: '양파', pickle: '피클', sauce: '소스', mush: '버섯', tteok: '떡', odeng: '어묵', paste: '고추장', egg: '달걀', bean: '팥', straw: '딸기', mochi: '인절미', condensed: '연유', cream: '크림', choco: '초콜릿', candle: '초', chili: '고추', milk: '우유', poop: '개똥', fish: '썩은 생선' };
const JUNK = ['poop', 'fish'];
// 재료 그림. 가운데가 0,0이고 반지름 16 안팎
const ICON = {
  ham: g => { ell(g, 0, 0, 16, 13, '#ff8f9f', 2); ell(g, 0, 0, 11, 8, '#ffb9c2'); cir(g, 3, 1, 3, '#fff'); },
  cheese: g => { pa(g, 'M-16 3L9 -11Q17 -6 16 3V11H-16Z', '#ffc93c', 2); pa(g, 'M-16 3H16', null, 2); cir(g, -7, 7, 2.2, '#e8a41c'); cir(g, 5, 7, 2.8, '#e8a41c'); cir(g, 7, -3, 2, '#e8a41c'); },
  lettuce: g => { pa(g, 'M0 16Q-6 13 -13 11Q-11 5 -17 0Q-11 -4 -12 -11Q-5 -10 0 -16Q5 -10 12 -11Q11 -4 17 0Q11 5 13 11Q6 13 0 16Z', '#7ccb45', 2); pa(g, 'M0 13V-9M0 3L-8 -3M0 3L8 -3', null, 2, '#dff5bf'); },
  tomato: g => { cir(g, 0, 0, 15, '#ef4b3a', 2); for (let i = 0; i < 4; i++) at(g, 0, 0, 1, () => { ell(g, 0, -7.5, 4.2, 4, '#ff9a80'); ell(g, 0, -7, 1.2, 1.8, '#ffe9a8'); }, i * TAU / 4); },
  patty: g => { ell(g, 0, 1, 17, 11, '#7a4526', 2); pa(g, 'M-9 -2L-3 -4M2 3L9 1M-6 5L-1 4M5 -4L8 -5', null, 2.4, '#4f2914'); },
  onion: g => { cir(g, 0, 0, 15, '#f7ecfb', 2); cir(g, 0, 0, 10.5, null, 2.5, '#b98bd0'); cir(g, 0, 0, 5, null, 2.5, '#b98bd0'); },
  pickle: g => { cir(g, 0, 0, 14, '#5f9a2c', 2); cir(g, 0, 0, 10.5, '#b6d96a'); for (let i = 0; i < 6; i++) cir(g, Math.cos(i * TAU / 6) * 5.5, Math.sin(i * TAU / 6) * 5.5, 1.5, '#eef7c4'); },
  sauce: g => { rr(g, -11, -13, 22, 27, 4, '#d8321f', 2); rr(g, -11, -6, 22, 13, 0, '#fff3d6', 1.5); cir(g, 0, .5, 4.5, '#ef4b3a'); pa(g, 'M-2 -4L0 -2L3 -4', null, 2, '#4f9a35'); ell(g, 0, -13, 11, 3, '#ff7a5c', 2); },
  mush: g => { rr(g, -5, -1, 10, 15, 4, '#fff3df', 2); pa(g, 'M-16 2Q-15 -14 0 -14Q15 -14 16 2Q0 7 -16 2Z', '#c98f5c', 2); cir(g, -6, -5, 2.6, '#f2d2ac'); cir(g, 5, -7, 2, '#f2d2ac'); },
  tteok: g => { for (const [x, y] of [[-3, -6], [2, 6]]) at(g, x, y, 1, () => { rr(g, -14, -5, 28, 10, 5, '#fffaf0', 2); ell(g, 10, 0, 2.6, 4, '#eadfc9'); }, -.35); },
  odeng: g => { pa(g, 'M-14 15L13 -15', null, 3, '#b98a52'); pa(g, 'M-13 8Q-16 2 -9 3Q-2 5 -7 -3Q-8 -9 -1 -5Q6 -1 2 -9Q3 -15 9 -10Q15 -4 9 -2Q3 -1 6 4Q6 10 -1 6Q-6 4 -5 10Q-8 14 -13 8Z', '#e6b06a', 2); },
  paste: g => { pa(g, 'M-13 -7H13L10 14H-10Z', '#c81f14', 2); rr(g, -15, -13, 30, 7, 3, '#e8483a', 2); pa(g, 'M-1 -3Q8 1 1 9Q-6 5 -1 -3Z', '#ffd766'); },
  egg: g => { ell(g, 0, 0, 13, 16, '#fff', 2); cir(g, 0, 3, 7, '#ffb822'); cir(g, -2, 1, 2, '#ffe08a'); },
  bean: g => { for (const [x, y] of [[-8, 4], [8, 4], [0, 7], [-4, -4], [5, -5]]) { ell(g, x, y, 7, 6, '#8c2f35', 2); cir(g, x - 2, y - 2, 1.4, '#d98a8a'); } },
  straw: g => { pa(g, 'M0 16Q-15 6 -13 -5Q-9 -12 0 -8Q9 -12 13 -5Q15 6 0 16Z', '#ef3b4f', 2); pa(g, 'M-9 -9L-4 -14L0 -9L4 -14L9 -9L0 -5Z', '#5dae3d', 1.6); for (const [x, y] of [[-6, 0], [0, 2], [6, 0], [-3, 7], [3, 7]]) ell(g, x, y, 1, 1.6, '#ffe08a'); },
  mochi: g => { rr(g, -15, -3, 16, 15, 4, '#e6c37f', 2); rr(g, -1, -11, 16, 15, 4, '#f0d69c', 2); for (const [x, y] of [[-10, 3], [-5, 7], [5, -6], [9, -1], [4, 0]]) cir(g, x, y, 1.2, '#b98a45'); },
  condensed: g => { rr(g, -8, -7, 16, 21, 4, '#fff', 2); pa(g, 'M-8 0H8V8H-8Z', '#5aa9e6'); pa(g, 'M-5 -7L-2 -15H2L5 -7Z', '#5aa9e6', 2); },
  cream: g => { pa(g, 'M-15 12Q-18 3 -9 2Q-12 -6 -3 -6Q-3 -12 3 -16Q3 -9 6 -6Q13 -3 9 2Q18 4 15 12Q0 17 -15 12Z', '#fffdf5', 2); pa(g, 'M-7 3Q1 7 8 3M-2 -5Q2 -3 5 -5', null, 1.8, '#e3cfb0'); },
  choco: g => { rr(g, -14, -11, 28, 22, 3, '#6b3a22', 2); pa(g, 'M-5 -10V10M5 -10V10M-13 0H13', null, 2, '#48230f'); },
  candle: g => { rr(g, -4, -6, 8, 21, 2, '#fff', 2); pa(g, 'M-3 2L3 -2M-3 8L3 4M-3 14L3 10', null, 2.4, '#ff6f91'); pa(g, 'M0 -7Q-6 -11 0 -17Q6 -11 0 -7Z', '#ffb822', 1.5); },
  chili: g => { pa(g, 'M-9 -9Q3 -13 6 -2Q9 9 15 13Q-1 17 -7 5Q-10 -1 -9 -9Z', '#ef2b1d', 2); pa(g, 'M-9 -9Q-10 -14 -14 -15', null, 3.5, '#4f9a35'); pa(g, 'M-3 -6Q1 -4 2 2', null, 2, '#ff9a80'); },
  milk: g => { pa(g, 'M-10 -6L-6 -14H6L10 -6V15H-10Z', '#fff', 2); pa(g, 'M-10 3Q-5 -1 0 3T10 3V15H-10Z', '#5aa9e6', 1.5); pa(g, 'M-10 -6H10', null, 1.6); },
  poop: (g, t = 0) => { pa(g, 'M-14 13Q-19 5 -11 3Q-14 -3 -6 -5Q-7 -11 2 -15Q1 -10 5 -7Q11 -3 8 2Q18 4 14 13Q0 17 -14 13Z', '#8a5630', 2); pa(g, 'M-8 3Q0 7 7 2M-4 -5Q0 -3 4 -6', null, 2, '#5f371b'); cir(g, -4, 7, 1.7, INK); cir(g, 4, 7, 1.7, INK); stink(g, t, 0); },
  fish: (g, t = 0) => { pa(g, 'M8 0L18 -8V8Z', '#7f9a4a', 2); ell(g, -3, 0, 14, 9, '#a3b85e', 2); pa(g, 'M-1 -5V5M3 -4V4M7 -2V2', null, 1.8, '#6b7f38'); pa(g, 'M-12 -4L-8 0M-8 -4L-12 0', null, 2); stink(g, t, 3); at(g, Math.sin(t * 5) * 15, -13 + Math.cos(t * 7) * 4, 1, () => { cir(g, 0, 0, 2.2, INK); ell(g, -2, -2, 2.4, 1.3, '#fff', .6); ell(g, 2, -2, 2.4, 1.3, '#fff', .6); }); },
};
function stink(g, t, o) { for (let i = -1; i < 2; i++) { const y = -17 - ((t * 9 + i * 3 + o + 9) % 9); g.beginPath(); g.moveTo(i * 9, y + 7); g.quadraticCurveTo(i * 9 + 5, y + 3, i * 9, y); g.quadraticCurveTo(i * 9 - 5, y - 4, i * 9, y - 8); g.globalAlpha *= .75; fin(g, null, 2.2, '#79b13c'); g.globalAlpha /= .75; } }
const icon = (g, k, x, y, s = 1, t = 0, rot = 0) => at(g, x, y, s, () => ICON[k](g, t), rot);

// 쌓였을 때 옆에서 본 모양: [모양, 색, 두께]
const LAY = { ham: ['slab', '#ff9aa8', 8], cheese: ['drip', '#ffc93c', 7], lettuce: ['wave', '#7ccb45', 8], tomato: ['slab', '#ef4b3a', 8], patty: ['slab', '#7a4526', 14], onion: ['slab', '#f3e3fa', 6], pickle: ['dots', '#8fbf45', 7], sauce: ['drip', '#d8321f', 6], mush: ['dots', '#d6a878', 11], tteok: ['dots', '#fffaf0', 11], odeng: ['wave', '#e6b06a', 9], paste: ['drip', '#c81f14', 7], egg: ['dots', '#ffffff', 12], bean: ['dots', '#8c2f35', 9], straw: ['dots', '#ef3b4f', 12], mochi: ['dots', '#ecd096', 11], condensed: ['drip', '#fffbe8', 6], cream: ['wave', '#fffdf5', 12], choco: ['slab', '#6b3a22', 9], candle: ['icon', '', 24], poop: ['icon', '', 19], fish: ['icon', '', 17] };
function layer(g, k, x, y, w, s, t) {
  const [f, c, h0] = LAY[k], h = h0 * s, l = x - w / 2;
  if (f === 'icon') icon(g, k, x, y - h / 2, h / (k === 'candle' ? 32 : 26), t);
  else if (f === 'slab') rr(g, l, y - h, w, h, Math.min(4, h / 2), c, 1.8);
  else if (f === 'dots') { const n = Math.max(3, Math.round(w / 13)); for (let i = 0; i < n; i++) { const cx = l + (i + .5) * w / n; rr(g, cx - w / n / 2, y - h, w / n, h, Math.min(5, h / 2), c, 1.6); if (k === 'egg') ell(g, cx, y - h / 2, w / n * .24, h * .28, '#ffb822'); } }
  else { const n = Math.max(3, Math.round(w / 15)), wd = w / n; g.beginPath(); g.moveTo(l - 2, y - h); g.lineTo(l + w + 2, y - h); for (let i = n; i > 0; i--) { const d = f === 'drip' ? (i % 2 ? 7 : 1) * s : 3 * s; g.quadraticCurveTo(l + (i - .5) * wd, y + d, l + (i - 1) * wd - (i === 1 ? 2 : 0), y - h * .45); } g.closePath(); fin(g, c, 1.8); }
  return h;
}
function pile(g, list, x, y, w, maxH, t = 0) { const tot = list.reduce((a, k) => a + LAY[k][2], 0), s = Math.min(w / 62, 1.9, maxH / (tot || 1)); for (const k of list) y -= layer(g, k, x, y, w, s, t); return y; }

// 바탕: 식빵, 아래 빵, 반죽, 냄비, 얼음 그릇, 케이크 빵. 바닥 가운데가 (x, y). 위쪽 높이를 돌려준다
function base(g, s, x, y, w, ice = 1) {
  const k = w / 56, l = x - w / 2;
  if (s === 0) { rr(g, l, y - 11 * k, w, 11 * k, 4 * k, '#c98544', 2); rr(g, l + 3 * k, y - 9 * k, w - 6 * k, 7 * k, 3 * k, '#fbe3b4'); return y - 11 * k; }
  if (s === 1) { rr(g, l, y - 12 * k, w, 12 * k, [3 * k, 3 * k, 10 * k, 10 * k], '#e2a04e', 2); rr(g, l + 3 * k, y - 11 * k, w - 6 * k, 3 * k, 1, '#fbe3b4'); return y - 12 * k; }
  if (s === 2) { rr(g, l - 3 * k, y - 8 * k, w + 6 * k, 8 * k, 4 * k, '#f8e8c8', 2); return y - 8 * k; }
  if (s === 3) { rr(g, l - 6 * k, y - 17 * k, w + 12 * k, 6 * k, 3 * k, '#3d434f', 2); rr(g, l, y - 21 * k, w, 21 * k, [2, 2, 9 * k, 9 * k], '#59616f', 2); ell(g, x, y - 21 * k, w / 2, 4 * k, '#ffd9b0', 2); return y - 20 * k; }
  if (s === 4) { const h = 15 * k * ice; g.beginPath(); g.moveTo(l + 2, y - 15 * k); g.quadraticCurveTo(x, y - 15 * k - h * 2, l + w - 2, y - 15 * k); g.closePath(); fin(g, '#eefaff', 2, '#7fb4cf'); pa2(g, l, y, w, k); return y - 14 * k - h * .75; }
  rr(g, l, y - 17 * k, w, 17 * k, 4 * k, '#f3c983', 2); rr(g, l + 2, y - 10 * k, w - 4, 3 * k, 1, '#d99a4e'); return y - 17 * k;
}
function pa2(g, l, y, w, k) { g.beginPath(); g.moveTo(l, y - 16 * k); g.lineTo(l + w, y - 16 * k); g.quadraticCurveTo(l + w - 5 * k, y - 3 * k, l + w * .64, y - 3 * k); g.lineTo(l + w * .7, y); g.lineTo(l + w * .3, y); g.lineTo(l + w * .36, y - 3 * k); g.quadraticCurveTo(l + 5 * k, y - 3 * k, l, y - 16 * k); g.closePath(); fin(g, '#a9dcf2', 2, INK); }
const cherry = (g, x, y, s, r = 0) => at(g, x, y, s, () => { pa(g, 'M0 -6Q3 -15 11 -17', null, 2.4, '#4f9a35'); cir(g, 0, 0, 8, '#e0213a', 2); cir(g, -3, -3, 2, '#ffb3bd'); }, r);

// 완성 음식. p는 조리가 얼마나 됐나(0~1), cover는 빵 뚜껑·체리의 자리(0 멀리 ~ 1 얹힘)
function dish(g, s, list, p = 1, o = {}) {
  const { t = 0, cover = p, bite = 0 } = o, W = 124; let y, ice = o.ice === undefined ? 1 : o.ice, lid = 0;
  if (!o.bare) dishPlate(g);
  if (bite && s > 2 && s < 5) { list = list.slice(0, Math.max(0, list.length - 2)); ice *= .45; }   // 냄비와 그릇은 베지 않고 속만 준다
  if (s < 2) {
    const body = () => { y = base(g, s, 0, -3, W); y = pile(g, list, 0, y, W - 8, 120, t); const ty = lid = y - (1 - cover) * 260;
      if (s === 0) { rr(g, -W / 2, ty - 24, W, 24, 9, '#c98544', 2.5); rr(g, -W / 2 + 6, ty - 19, W - 12, 15, 6, '#fbe3b4'); }
      else { g.beginPath(); g.moveTo(-W / 2 - 3, ty); g.quadraticCurveTo(-W / 2 - 4, ty - 46, 0, ty - 48); g.quadraticCurveTo(W / 2 + 4, ty - 46, W / 2 + 3, ty); g.closePath(); fin(g, '#e2a04e', 2.5); for (const [a, b] of [[-32, -30], [-12, -38], [14, -36], [34, -27], [2, -24], [-22, -18]]) ell(g, a, ty + b, 3.4, 2, '#fff3d6'); } };
    const cut = s === 0 ? ease(seg(p, .66, .85)) : 0;
    if (cut > 0) for (const d of [-1, 1]) { g.save(); g.translate(d * 13 * cut, 0); g.rotate(d * .05 * cut); g.beginPath(); g.rect(d < 0 ? -200 : 0, -400, 200, 420); g.clip(); body(); g.restore(); } else body();
  } else if (s === 2) {
    const c = -34, puff = 1 + .1 * p, A = 88 * puff, B = 44 * puff, lift = ease(seg(p, .74, .95));
    const pie = () => { ell(g, 0, c + 7, A, B, mixc('#e8d3a8', '#a8642a', p), 2.5); ell(g, 0, c, A, B, mixc('#f8e8c8', '#e0a050', p), 2.5); ell(g, 0, c, A * .84, B * .82, mixc('#fff3df', '#ffd257', list.includes('cheese') ? p : p * .3));
      if (list.includes('sauce')) ell(g, 0, c, A * .84, B * .82, null, 5, 'rgba(216,50,31,.75)');
      list.filter(k => k !== 'sauce').forEach((k, i) => { const a = i * 2.4 - 1.2, r = .22 + .48 * Math.sqrt(((i * 5) % 9 + .5) / 9); icon(g, k, Math.cos(a) * A * r, c + Math.sin(a) * B * r - (JUNK.includes(k) ? 5 : 0), JUNK.includes(k) ? .95 : .72, t, i); });
      if (p > .4) for (let i = 0; i < 9; i++) ell(g, Math.cos(i * .7 + .2) * A * .92, c + Math.sin(i * .7 + .2) * B * .91, 6, 3, `rgba(130,70,25,${(p - .4) * .7})`); };
    const wedge = inv => { g.beginPath(); if (inv) g.rect(-220, -300, 440, 340); g.moveTo(0, c); g.lineTo(-52, -160); g.lineTo(52, -160); g.closePath(); g.clip(inv ? 'evenodd' : 'nonzero'); };
    if (!lift) pie(); else { g.save(); wedge(true); pie(); g.restore(); const u = 46 * lift; for (let i = -2; i < 3; i++) { g.beginPath(); g.moveTo(i * 5, c - 8 - Math.abs(i) * 6); g.quadraticCurveTo(i * 3, c - u * .4, i * 5, c - 10 - u - Math.abs(i) * 4); fin(g, null, 4, '#ffd257'); } g.save(); g.translate(0, -u); wedge(); pie(); g.restore(); }
  } else if (s === 3) {
    const broth = mixc('#ffe3c4', '#d3240f', p), c = -62;
    rr(g, -104, -48, 208, 13, 6, '#3d434f', 2.5); pa(g, 'M-82 -62H82Q82 -4 56 -4H-56Q-82 -4 -82 -62Z', '#59616f', 2.5); ell(g, 0, c, 82, 25, '#8d97a6', 2.5); ell(g, 0, c + (bite ? 6 : 2), bite ? 66 : 74, bite ? 16 : 20, broth);
    for (let i = 0; i < 9 * p; i++) { const q = (t * 1.6 + i * .37) % 1; cir(g, Math.cos(i * 2.4) * 60, c + 2 + Math.sin(i * 2.4) * 13, 3 + q * 5, null, 1.8, `rgba(255,220,190,${1 - q})`); }
    list.forEach((k, i) => { const a = i * 2.4, r = .25 + .55 * Math.sqrt(((i * 5) % 9 + .5) / 9); if (k === 'paste' && p > .5) return; icon(g, k, Math.cos(a) * 62 * r, c - 3 + Math.sin(a) * 15 * r + Math.sin(t * 6 + i) * 1.5 * p, .82, t, JUNK.includes(k) ? 0 : i * .6); });
  } else if (s === 4) {
    const h = 74 * (.4 + .6 * ice) * (.75 + .25 * p); g.beginPath(); g.moveTo(-78, -52); g.bezierCurveTo(-60, -52 - h * .8, -26, -52 - h * 1.15, 0, -52 - h * 1.15); g.bezierCurveTo(26, -52 - h * 1.15, 60, -52 - h * .8, 78, -52); g.closePath(); fin(g, '#f2fbff', 2.5, '#7fb4cf');
    if (list.includes('condensed')) { g.save(); g.clip(); for (let i = -2; i < 3; i++) { g.beginPath(); g.moveTo(i * 9, -60 - h); g.quadraticCurveTo(i * 24, -50 - h * .5, i * 30, -52 - h * (.12 + .1 * Math.abs(i % 2))); fin(g, null, 7, '#fff3c9'); } g.restore(); }
    const L = list.filter(k => k !== 'condensed'); L.forEach((k, i) => { const u = (i + .5) / L.length * 2 - 1; icon(g, k, u * 58, -52 - h * (1 - u * u) * .82 + (i % 2 ? 14 : 2), .85, t, JUNK.includes(k) ? 0 : u * .5); });
    pa(g, 'M-84 -56H84Q74 -14 22 -14L28 -2H-28L-22 -14Q-74 -14 -84 -56Z', '#a9dcf2', 2.5); pa(g, 'M-66 -46Q-58 -28 -40 -22', null, 5, '#e3f6fd');
    const top = -58 - h * 1.15, q = cover; if (q > 0) { const roll = clamp(q / .7), hop = seg(q, .7, 1); cherry(g, 150 - 60 * roll - 90 * hop, (hop ? -9 + (top + 9) * hop - Math.sin(hop * Math.PI) * 46 : -9), 1.2, -roll * 8 - hop * (TAU * 2 - 8)); }
  } else {
    const body = list.filter(k => k !== 'candle'), n = list.length - body.length; y = base(g, 5, 0, -3, 134); y = pile(g, body, 0, y, 126, 118, t);
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * Math.min(26, 110 / n); rr(g, x - 4, y - 27, 8, 28, 2, i % 2 ? '#ff8fab' : '#7cc7f2', 2); const lit = o.lit === undefined ? 1 : clamp(o.lit * n - i); if (lit > 0) { at(g, x, y - 29, lit * (1 + .1 * Math.sin(t * 12 + i)), () => pa(g, 'M0 0Q-7 -7 0 -17Q7 -7 0 0Z', '#ffb822', 1.6)); } }
  }
  if (bite && (s < 3 || s === 5)) for (const [a, b, r] of s === 2 ? [[92, -30, 30], [74, -52, 20], [84, -8, 20]] : [[74, -46, 26], [62, -18, 20], [84, -72, 22]]) { g.save(); g.globalCompositeOperation = 'destination-out'; cir(g, a, b, r * bite, '#000'); g.restore(); }
  return lid;
}
const dishPlate = g => { ell(g, 0, 1, 92, 13, '#fff', 2.5); ell(g, 0, -1, 70, 8, '#e9eef2'); };

// 캐릭터 여덟. 발 가운데가 0,0이고 키는 모자까지 95 안팎. 모두 하얀 제빵사 모자와 앞치마
const WHO = [
  { n: '강아지', f: '#e3a860', s: '#4f9bd9', dance: 0 }, { n: '고양이', f: '#f5a64a', s: '#7a63c7', dance: 1 }, { n: '토끼', f: '#fff6f2', s: '#ff8fab', dance: 2 }, { n: '펭귄', f: '#39466b', s: '#39466b', dance: 3 },
  { n: '양 갈래', f: '#ffdcbb', s: '#ffc93c', h: '#7a4526', dance: 4 }, { n: '모자 소년', f: '#ffdcbb', s: '#5fb56a', h: '#2f2a35', dance: 5 }, { n: '할머니', f: '#ffd6b3', s: '#b06fc0', h: '#d9dde4', dance: 6 }, { n: '주방장', f: '#f7c79c', s: '#d8503f', h: '#4a2c1d', dance: 7 }];
// pose: run, idle, cheer, nose(코 막기). hat이 false면 손님
function chef(g, c, o = {}) {
  const { t = 0, pose = 'idle', air = 0, hat = true, mood = 1 } = o, C = WHO[c], run = pose === 'run' || pose === 'flee', peng = c === 3; g.save();
  if (pose === 'cheer') { const b = Math.abs(Math.sin(t * 7)); [() => { g.translate(0, -b * 14); g.rotate(Math.sin(t * 14) * .08); }, () => { g.rotate(Math.sin(t * 7) * .22); }, () => { g.translate(0, -b * 34); }, () => { g.rotate(Math.sin(t * 9) * .3); }, () => { g.scale(Math.cos(t * 7), 1); }, () => { g.translate(Math.sin(t * 7) * 12, -b * 8); }, () => { g.translate(0, -b * 20); g.rotate(Math.sin(t * 3.5) * .35); }, () => { g.scale(1 + .08 * Math.sin(t * 14), 1 - .08 * Math.sin(t * 14)); g.translate(0, -b * 6); }][C.dance](); }
  if (run && !air) { g.translate(0, -Math.abs(Math.sin(t * 13)) * (peng ? 2 : c === 2 ? 7 : 3.5)); g.rotate(peng ? Math.sin(t * 13) * .13 : .05); }
  const ph = air ? .9 : run ? Math.sin(t * 13) : 0, L = peng ? 7 : 13, foot = peng ? '#ffa53c' : '#6b4a35';
  if (c === 0) at(g, -13, -24, 1, () => pa(g, 'M0 0Q-13 -2 -14 -14', null, 6, C.f), Math.sin(t * 16) * .3);
  if (c === 1) at(g, -12, -20, 1, () => pa(g, 'M0 0Q-18 2 -17 -16Q-16 -26 -24 -26', null, 5.5, C.f), Math.sin(t * 5) * .2);
  if (c === 2) cir(g, -15, -20, 6, '#fff', 2);
  for (const d of [-1, 1]) { const a = d * ph * .75; at(g, d * 6, -15, 1, () => { pa(g, `M0 0V${L}`, null, 7, peng ? foot : c < 3 ? C.f : '#51607e'); ell(g, 3, L + 1, 7, 4, foot, 1.8); }, a); }
  const armA = pose === 'cheer' ? -2.5 : run ? ph * .8 : .15;
  at(g, -11, -36, 1, () => { pa(g, 'M0 0L-8 15', null, 8, C.s); cir(g, -8, 16, 4.4, peng ? C.f : C.f, 1.6); }, pose === 'cheer' || pose === 'hang' ? 2.3 : armA);
  rr(g, -15, -43, 30, 31, 11, C.s, 2.2); pa(g, 'M-8 -39H10L14 -13Q3 -9 -10 -13Z', '#fff', 1.8); pa(g, 'M-3 -24H7V-18Q2 -15 -3 -18Z', '#f1ece4', 1.4);
  // 머리
  const y = -57;
  if (c === 4) for (const d of [-1, 1]) at(g, d * 17, y - 1, 1, () => { ell(g, d * 6, 6, 6, 11, C.h, 2); cir(g, 0, -2, 3.4, '#ff6f91', 1.4); }, Math.sin(t * 13 + d) * .25 * (run ? 1 : .3));
  if (c === 6) cir(g, -15, y - 9, 8, C.h, 2);
  if (c === 1) for (const d of [-1, 1]) pa(g, d < 0 ? 'M-17 -62L-17 -80L-4 -71Z' : 'M17 -62L17 -80L4 -71Z', C.f, 2);
  if (c > 3) cir(g, 0, y - 2, 19, C.h, 2);
  ell(g, 0, y, 18, 17, C.f, 2.2);
  if (peng) ell(g, 3, y + 3, 13, 12, '#fff');
  if (c === 0) ell(g, 5, y + 6, 10, 7.5, '#fbe3c4');
  const E = c === 5 && hat ? [] : [[-3, y - 1], [9, y - 1]], sad = mood < 0 || pose === 'nose' || pose === 'flee';
  for (const [i, e] of E.entries()) if (sad) pa(g, i ? 'M12 -61L7 -58L12 -55' : 'M-6 -61L-1 -58L-6 -55', null, 2.3); else if (pose === 'cheer' || mood > 1) pa(g, i ? 'M6 -57Q9 -62 12 -57' : 'M-6 -57Q-3 -62 0 -57', null, 2.4); else { ell(g, e[0], e[1], 2.4, 3.1, INK); cir(g, e[0] + .8, e[1] - 1, .9, '#fff'); }
  if (c === 6) for (const e of E) cir(g, e[0], e[1], 5.6, null, 1.8, '#b06fc0');
  if (c === 0) ell(g, 7, y + 3, 3.6, 2.8, INK); if (c === 1 || c === 2) pa(g, 'M1 -54H6L3.500 -51.500Z', '#e8677c', 1.2); if (c === 1) pa(g, 'M-9 -52L-19 -54M-9 -49L-18 -47M14 -52L22 -54M14 -49L21 -47', null, 1.4);
  if (peng) pa(g, 'M0 -56H12L6 -48Z', '#ffa53c', 1.8);
  else if (c === 7) { pa(g, 'M3.500 -51Q-3 -56 -10 -47Q-3 -45 3.500 -48Q10 -45 17 -47Q10 -56 3.500 -51Z', C.h, 1.4); pa(g, 'M-7 -64L0 -63M6 -63L13 -64', null, 3); }
  else if (sad) pa(g, 'M-1 -45Q3.500 -50 8 -45', null, 2.2); else if (mood > 1 || pose === 'cheer') pa(g, 'M-2 -50H9Q8 -42 3.500 -42Q-1 -42 -2 -50Z', '#c8453a', 1.6); else pa(g, 'M-1 -48Q3.500 -44 8 -48', null, 2.2);
  if (c > 3 || c === 2) { cir(g, -8, y + 6, 2.8, 'rgba(255,110,120,.4)'); cir(g, 14, y + 6, 2.6, 'rgba(255,110,120,.4)'); }
  if (c === 0) for (const d of [-1, 1]) at(g, d * 16, y - 9, 1, () => ell(g, d * 3, 8, 6, 11, '#a8703a', 2), d * -.2 - (run ? Math.abs(ph) * d * .6 : 0));
  if (c === 4 || c === 7) pa(g, 'M-18 -62Q-8 -72 0 -66Q10 -72 18 -62Q14 -77 0 -77Q-14 -77 -18 -62Z', C.h, 1.8);
  if (c === 5 && !hat) pa(g, 'M-18 -60Q-6 -70 18 -61Q16 -78 0 -78Q-16 -78 -18 -60Z', C.h, 1.8);
  if (hat) { const h = c === 5 ? 10 : 0, e = c === 5 ? 1.15 : 1; at(g, 0, y - 12 + h, [e, e], () => { cir(g, -10, -14, 9, '#fff', 2.2); cir(g, 10, -14, 9, '#fff', 2.2); cir(g, 0, -19, 11, '#fff', 2.2); pa(g, 'M-13 -14H13V-2H-13Z', '#fff'); rr(g, -16, -8, 32, 10, 4, '#fff', 2.2); }); }
  if (c === 2) for (const d of [-1, 1]) at(g, d * 7, y - (hat ? 33 : 13), 1, () => { ell(g, 0, -12, 5.5, 15, C.f, 2); ell(g, 0, -11, 2.4, 10, '#ffc0cb'); }, d * .16 + (run ? -Math.abs(ph) * .3 : 0));
  // 앞쪽 팔: 접시를 들거나, 만세, 코 막기
  if (pose === 'run' || pose === 'hold') { pa(g, 'M10 -34Q20 -26 28 -31', null, 8, C.s); cir(g, 29, -31, 4.6, C.f, 1.8); }
  else if (pose === 'nose' || pose === 'flee') { pa(g, 'M12 -33Q25 -40 13 -50', null, 8, C.s); cir(g, 9, -52, 5, C.f, 1.8); }
  else at(g, 11, -36, 1, () => { pa(g, 'M0 0L8 15', null, 8, C.s); cir(g, 8, 16, 4.4, C.f, 1.6); }, pose === 'cheer' || pose === 'hang' ? -2.3 : 0);
  g.restore();
}
