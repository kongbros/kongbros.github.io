// 배경: 단계마다 달리는 길, 음식이 완성되는 곳, 가게
const PAL = [
  { sky: ['#a9e0fb', '#fff4da'], far: '#b9dfa0', mid: ['#ffd6c9', '#fff0c4', '#cfe8d5'], roof: ['#e2725b', '#5aa9a0', '#e9a03b'], g: '#ecca94', g2: '#d9ae70', txt: INK },
  { sky: ['#ffd1a1', '#fff0cf'], far: '#f3bd8b', mid: ['#e98b6d', '#f6cf8a', '#a7c4d6'], roof: ['#b5493b', '#3f6f8c', '#8a5a9c'], g: '#c9c2b8', g2: '#aaa297', txt: INK },
  { sky: ['#8fd0f2', '#fdf1cf'], far: '#c5cf8d', mid: ['#f7e2b7', '#f2c48d', '#fbeed3'], roof: ['#cf6a45', '#c45a3a', '#d98550'], g: '#e0bd84', g2: '#c99c5e', txt: INK },
  { sky: ['#1c2048', '#5d4376'], far: '#2b2b59', mid: ['#a5443f', '#3f5f8f', '#8a6a2f'], roof: ['#ffcf5c', '#ff8b6a', '#8fe0c8'], g: '#6d5b78', g2: '#574763', txt: '#fff' },
  { sky: ['#b5dcf3', '#f2fbff'], far: '#dff0fa', mid: ['#c98f6b', '#a9bfd2', '#d9b48f'], roof: ['#fff', '#fff', '#fff'], g: '#f3faff', g2: '#d5e8f3', txt: INK },
  { sky: ['#f98f86', '#ffe3a6'], far: '#f0a486', mid: ['#c9a2dd', '#ffd0dd', '#a8dcd3'], roof: ['#7a63c7', '#e8678a', '#3f9a92'], g: '#f2c5a0', g2: '#dda27a', txt: INK }];
const hs = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
function sky(g, a, b, W, H) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, W, H); }
const tile = (d, w, W, fn) => { for (let i = Math.floor(d / w) - 1; i * w - d < W + w; i++) fn(i * w - d, i); };

function road(g, s, W, H, Y, d, t) {
  const P = PAL[s]; sky(g, P.sky[0], P.sky[1], W, Y);
  if (s === 3) { cir(g, W * .78, Y * .3, 24, '#fff2c2'); for (let i = 0; i < 26; i++) cir(g, hs(i) * W, hs(i + 40) * Y * .6, 1 + hs(i + 9), `rgba(255,255,255,${.4 + .4 * Math.sin(t * 2 + i)})`); }
  else { cir(g, W * .8, Y * .32, 26, s === 5 ? '#fff0b8' : '#fffbe6'); tile(d * .06, 190, W, (x, i) => { const y = Y * (.28 + .2 * hs(i)); g.globalAlpha = .75; ell(g, x, y, 34, 11, '#fff'); ell(g, x + 14, y - 9, 18, 12, '#fff'); g.globalAlpha = 1; }); }
  // 먼 언덕이나 건물
  if (s === 1 || s === 3) tile(d * .15, 62, W, (x, i) => { const h = 90 + hs(i) * 110; g.fillStyle = P.far; g.fillRect(x, Y - h, 56, h); if (s === 3) for (let k = 0; k < 6; k++) if (hs(i * 7 + k) > .5) { g.fillStyle = '#ffd98a'; g.fillRect(x + 9 + (k % 2) * 24, Y - h + 14 + (k >> 1) * 26, 9, 11); } });
  else tile(d * .15, 210, W, (x, i) => { ell(g, x + 90, Y + 12, 150, 72 + hs(i) * 60, P.far); if (s === 2) for (const q of [40, 66, 128]) ell(g, x + q, Y - 72 - hs(i + q) * 20, 7, 26, '#6f9150'); });
  // 가까운 집과 나무, 달리는 높이라 연하게
  g.globalAlpha = .62;
  tile(d * .42, 150, W, (x, i) => {
    const k = ((i % 3) + 3) % 3, h = 84 + hs(i + 3) * 40, c = P.mid[k], r = P.roof[k];
    if (s === 4 && hs(i + 20) > .55) { for (let j = 0; j < 3; j++) { g.beginPath(); g.moveTo(x + 55, Y - 128 + j * 26); g.lineTo(x + 55 - 24 - j * 9, Y - 74 + j * 26); g.lineTo(x + 55 + 24 + j * 9, Y - 74 + j * 26); g.closePath(); fin(g, ['#fff', '#6fae93', '#5f9d84'][j]); } return; }
    g.fillStyle = c; g.fillRect(x, Y - h, 112, h); g.fillStyle = '#fff'; g.globalAlpha = .4; g.fillRect(x + 12, Y - h + 40, 40, 30); g.globalAlpha = .62; g.fillStyle = s === 3 ? '#ffe39a' : '#8a6a55'; g.fillRect(x + 68, Y - 50, 28, 50);
    if (s === 2 || s === 4 || s === 0) { g.beginPath(); g.moveTo(x - 9, Y - h + 2); g.lineTo(x + 56, Y - h - 38); g.lineTo(x + 121, Y - h + 2); g.closePath(); fin(g, r); }
    if (s !== 4) for (let j = 0; j < 7; j++) { g.fillStyle = j % 2 ? '#fff' : r; g.beginPath(); g.roundRect(x - 4 + j * 17.200, Y - h + 14, 17.200, 20, [0, 0, 8, 8]); g.fill(); }
  });
  g.globalAlpha = 1;
  if (s === 3 || s === 5) tile(d * .42, 46, W, (x, i) => { const y = Y - 172 + Math.sin(i * .9) * 9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 46, Y - 172 + Math.sin((i + 1) * .9) * 9); fin(g, null, 1.6, s === 3 ? '#8d7fae' : '#a8605a'); if (s === 3) { ell(g, x, y + 11, 8, 10, i % 2 ? '#ff7a5c' : '#ffcf5c'); } else { g.beginPath(); g.moveTo(x + 6, y); g.lineTo(x + 26, y); g.lineTo(x + 16, y + 18); g.closePath(); fin(g, ['#ffd23e', '#6cc5e8', '#ff8fab', '#8fd694'][((i % 4) + 4) % 4]); } });
  g.fillStyle = P.g; g.fillRect(0, Y, W, H - Y); g.fillStyle = P.g2; g.fillRect(0, Y, W, 5); tile(d, 92, W, (x, i) => { rr(g, x + 10, Y + 24, 44, 6, 3, P.g2); rr(g, x + 56, Y + 62 + hs(i) * 30, 30, 5, 3, P.g2); });
  if (s === 4) for (let i = 0; i < 24; i++) cir(g, ((hs(i) * W * 1.4 - d * .3 - t * 14) % W + W) % W, (hs(i + 30) * Y + t * (22 + 16 * hs(i))) % Y, 1.6 + hs(i) * 1.6, '#fff');
}
// 부딪히는 것. 높이 34
const OBS = [
  g => { rr(g, -16, -30, 32, 30, 7, '#f4e2bd', 2.2); pa(g, 'M-10 -30L-14 -37H14L10 -30Z', '#e6cd9b', 2.2); pa(g, 'M0 -21V-8M0 -15L-5 -19M0 -15L5 -19M0 -9L-5 -13M0 -9L5 -13', null, 2.2, '#c98544'); },
  g => { pa(g, 'M-6 -34H6L13 -5H-13Z', '#ff7a3c', 2.2); pa(g, 'M-9 -22H9L11 -14H-11Z', '#fff'); rr(g, -18, -6, 36, 6, 2, '#ff7a3c', 2.2); },
  g => { pa(g, 'M-13 -34H13Q21 -17 13 0H-13Q-21 -17 -13 -34Z', '#a8683a', 2.2); pa(g, 'M-16 -25H16M-16 -9H16', null, 3.2, '#4d5563'); },
  g => { rr(g, -17, -34, 34, 9, 4, '#ff6f5c', 2.2); pa(g, 'M-12 -25L-15 0M12 -25L15 0M-13 -12H13', null, 4); },
  g => { pa(g, 'M-19 0L-15 -21L-8 -17L-1 -37L7 -20L14 -26L19 0Z', '#3f8fd6', 2.4); pa(g, 'M-1 -33L-5 -14M14 -21L12 -10', null, 2.4, '#a9d8f7'); pa(g, 'M-9 -13L-3 -10M9 -13L3 -10', null, 2.4); cir(g, -5, -7, 1.8, INK); cir(g, 5, -7, 1.8, INK); },
  g => { rr(g, -16, -28, 32, 28, 3, '#6cc5e8', 2.2); pa(g, 'M0 -28V0M-16 -15H16', null, 5, '#ff6f91'); pa(g, 'M0 -28Q-13 -42 -13 -31Q-9 -27 0 -28Q13 -42 13 -31Q9 -27 0 -28Z', '#ff6f91', 2); }];

// 음식이 완성되는 곳. C는 상판 높이, p는 조리가 얼마나 됐나
function kitchen(g, s, W, H, C, t, p) {
  if (s === 0) { sky(g, '#fff0cf', '#ffd9a0', W, H); rr(g, W * .52, C - 250, W * .4, 150, 10, '#bfe9ff', 5, '#c98544'); pa2w(g, W * .72, C - 250, 150); g.save(); g.globalAlpha = .28; g.beginPath(); g.moveTo(W * .52, C - 250); g.lineTo(W * .92, C - 250); g.lineTo(W * .6, C); g.lineTo(0, C); g.closePath(); fin(g, '#fff'); g.restore(); for (let i = 0; i < 3; i++) { rr(g, 18, C - 270 + i * 46, W * .4, 7, 3, '#b9783d'); for (let j = 0; j < 3; j++) ell(g, 40 + j * W * .12, C - 279 + i * 46, 17, 10, '#d99a4e', 1.8); } }
  if (s === 1) { sky(g, '#5d3a3a', '#a85a3c', W, H); pa2v(g, W, C, t); for (let i = 0; i < 7; i++) { const q = (t * .5 + i / 7) % 1; g.globalAlpha = (1 - q) * .5; cir(g, W * (.2 + .1 * i) + Math.sin(t * 2 + i) * 8, C - q * 230, 16 + q * 26, '#fff'); } g.globalAlpha = 1; }
  if (s === 2) { sky(g, '#5b2413', '#a8431d', W, H); for (let r = 0; r < 12; r++) for (let i = -1; i < 9; i++) rr(g, i * 56 + (r % 2) * 28, C - 340 + r * 28, 52, 24, 4, r % 3 ? '#8f4526' : '#9c5030'); g.beginPath(); g.moveTo(-10, C); g.lineTo(-10, C - 120); g.quadraticCurveTo(W / 2, C - 330, W + 10, C - 120); g.lineTo(W + 10, C); g.closePath(); fin(g, '#2d0f08'); for (let i = 0; i < 9; i++) { const h = 70 + 34 * Math.sin(t * 9 + i * 1.7); for (const [k, c] of [[1, '#ff6a1f'], [.62, '#ffb822'], [.3, '#fff0a8']]) { const x = W * i / 8, w = 30 * k; g.beginPath(); g.moveTo(x - w, C); g.quadraticCurveTo(x - w, C - h * k * .7, x + Math.sin(t * 7 + i) * 6, C - h * k * 1.5); g.quadraticCurveTo(x + w, C - h * k * .7, x + w, C); g.closePath(); fin(g, c); } } }
  if (s === 3) { sky(g, '#171a3d', '#3d2f5e', W, H); for (let j = 0; j < 9; j++) { g.beginPath(); g.roundRect(j * W / 9, C - 330, W / 9, 60, [0, 0, 18, 18]); fin(g, j % 2 ? '#fff' : '#e0453a', 2); } for (let i = 0; i < 3; i++) { const x = W * (.2 + .3 * i), sw = Math.sin(t * 1.5 + i) * 5; pa1(g, x, C - 270, x + sw, C - 236); g.globalAlpha = .25; cir(g, x + sw, C - 216, 40, '#ffcf5c'); g.globalAlpha = 1; ell(g, x + sw, C - 216, 17, 21, '#ff8b4a', 2.2); } for (let i = 0; i < 6; i++) { const q = (t * .4 + i / 6) % 1; g.globalAlpha = (1 - q) * .35; cir(g, W * .58 + (i - 2.5) * 22, C - 70 - q * 140, 12 + q * 22, '#fff'); } g.globalAlpha = 1; }
  if (s === 4) { sky(g, '#8fcdf0', '#eefaff', W, H); for (let i = 0; i < 5; i++) { const x = W * (i + .3) / 4.6, h = 130 + hs(i) * 90; g.beginPath(); g.moveTo(x - 50, C); g.lineTo(x, C - h); g.lineTo(x + 50, C); g.closePath(); fin(g, i % 2 ? '#c4e8fa' : '#dcf3fd'); } for (let i = 0; i < 46; i++) cir(g, (hs(i) * W + Math.sin(t + i) * 12), C - 340 + (hs(i + 50) * 340 + t * (50 + 40 * hs(i))) % 340, 2 + hs(i) * 3, '#fff'); }
  if (s === 5) { sky(g, '#ffd0dd', '#fff0cf', W, H); for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(W * i / 7, C - 290 + (i % 2) * 8); g.lineTo(W * (i + 1) / 7, C - 290 + ((i + 1) % 2) * 8); g.lineTo(W * (i + .5) / 7, C - 250); g.closePath(); fin(g, ['#ffd23e', '#6cc5e8', '#ff8fab', '#8fd694'][i % 4], 1.6); } for (let i = 0; i < 4; i++) { const x = [.1, .3, .84, .95][i] * W, y = C - 190 + Math.sin(t * 1.4 + i) * 8 + i * 12; pa1(g, x, y + 20, x + 4, C); ell(g, x, y, 19, 23, ['#7cc7f2', '#ff8fab', '#ffd23e', '#8fd694'][i], 2); } }
  counter(g, s, W, H, C);
}
const pa2v = (g, W, C, t) => { g.beginPath(); g.moveTo(W * .3, C - 330); g.lineTo(W * .9, C - 330); g.lineTo(W * .98, C - 278); g.lineTo(W * .22, C - 278); g.closePath(); fin(g, '#8d97a6', 3); for (let i = 0; i < 9; i++) pa1(g, W * (.29 + .078 * i), C - 288, W * (.31 + .073 * i), C - 320); rr(g, 0, C - 120, W, 10, 0, '#4a2c2c'); for (let i = 0; i < 4; i++) { const x = W * (.1 + .27 * i); pa1(g, x, C - 116, x, C - 84); ell(g, x, C - 68, 11, 17, '#c9ced6', 2.2); } };
const pa1 = (g, a, b, c, d) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); fin(g, null, 1.8); };
const pa2w = (g, x, y, h) => { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + h); fin(g, null, 5, '#c98544'); };
function counter(g, s, W, H, C) { const [a, b] = [['#d99a5b', '#b9783d'], ['#59616f', '#3d434f'], ['#7a3a22', '#4f2413'], ['#8a5a3a', '#5f3b24'], ['#dff3fc', '#a9d5ea'], ['#fff', '#ff9db5']][s]; g.fillStyle = b; g.fillRect(0, C, W, H - C); g.fillStyle = a; g.fillRect(0, C, W, 26); g.fillStyle = INK; g.fillRect(0, C - 1, W, 2.5); }
function shop(g, W, H, C, t) { sky(g, '#ffeccf', '#ffd9ae', W, H); for (let i = 0; i * 40 < W + 40; i++) { g.fillStyle = i % 2 ? '#fff' : '#ff8f7a'; g.beginPath(); g.roundRect(i * 40, C - 350, 40, 62, [0, 0, 20, 20]); g.fill(); } rr(g, W * .7, C - 230, 100, 240, 6, '#a8683a', 3); rr(g, W * .7 + 14, C - 214, 72, 80, 6, '#bfe9ff', 3); rr(g, 24, C - 244, 120, 74, 8, '#4a5a4c', 4, '#b9783d'); g.fillStyle = '#fff'; g.font = '20px Jua,sans-serif'; g.textAlign = 'center'; g.fillText('오늘의 메뉴', 84, C - 200); counter(g, 0, W, H, C); }
function doors(g, W, H, k) { if (k <= 0) return; const w = W / 2 * k; for (const d of [0, 1]) { const x = d ? W - w : w - W / 2; g.fillStyle = '#c98544'; g.fillRect(x, 0, W / 2 + 1, H); rr(g, x + 16, 26, W / 2 - 32, H * .4, 8, '#e2a860', 3); rr(g, x + 16, H * .4 + 50, W / 2 - 32, H * .6 - 80, 8, '#e2a860', 3); cir(g, d ? x + 22 : x + W / 2 - 22, H * .5, 9, '#ffd23e', 2.5); g.fillStyle = INK; g.fillRect(d ? x : x + W / 2 - 2, 0, 3, H); } }
