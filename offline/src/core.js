// 공통 뼈대: 화면 크기, 입력, 소리, 기록, 멈춤
const Games = {}, $ = id => document.getElementById(id), cv = $('cv'), cx = cv.getContext('2d');
const TASTES = { mild: '순한맛', normal: '보통맛', hot: '매운맛' };
let W = 390, H = 700, scale = 1, game = null, name = '', state = 'menu', raf = 0, prev = 0, shook = 0, puffs = [];
const keys = {}, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f), css = c => `rgb(${c.map(Math.round)})`;
const over = () => state !== 'play';
const shake = n => { if (!calm) shook = n; };
const save = { get(k) { try { return localStorage.getItem('busgame.' + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('busgame.' + k, v); } catch (e) {} } };
function rr(x, y, w, h, r) { cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); }
function outline(s, x, y, c) { cx.lineJoin = 'round'; cx.strokeStyle = c; cx.lineWidth = 7; cx.strokeText(s, x, y); cx.fillText(s, x, y); }
function puff(x, y, vx, vy, c, t, r, line) { puffs.push({ x, y, vx, vy, c, t, m: t, r, line }); }
function drawPuffs() {
  for (const p of puffs) { cx.globalAlpha = p.t / p.m; cx.fillStyle = p.c; cx.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r); if (p.line) { cx.strokeStyle = p.line; cx.lineWidth = 1.5; cx.strokeRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r); } }
  cx.globalAlpha = 1;
}

// 버스 안을 생각해 소리는 꺼진 채로 시작한다
let taste = TASTES[save.get('taste')] ? save.get('taste') : 'normal';
let sound = save.get('sound') === '1', ac = null;
function beep(f, d, type, vol, slide) {
  if (!sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime;
    o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(f * (slide || 1), n + d);
    g.gain.setValueAtTime(vol, n); g.gain.exponentialRampToValueAtTime(0.0001, n + d); o.connect(g).connect(ac.destination); o.start(n); o.stop(n + d);
  } catch (e) {}
}
let hudA = '', hudB = '';
function hud(a, b) { if (a !== hudA) $('score').textContent = hudA = a; if (b !== hudB) $('extra').textContent = hudB = b; }

function fit() {
  const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 2);
  scale = Math.min(w / 390, h / 600); W = w / scale; H = h / scale;
  cv.width = Math.round(w * d); cv.height = Math.round(h * d); cx.setTransform(d * scale, 0, 0, d * scale, 0, 0);
}
function frame(now) {
  if (state !== 'play') return;
  const dt = clamp((now - prev) / 1000 || 0, 0, 0.034); prev = now;
  step(dt); raf = requestAnimationFrame(frame);
}
function step(dt) {
  if (game.keys) game.keys(keys, dt);
  game.update(dt);
  for (const p of puffs) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; }
  puffs = puffs.filter(p => p.t > 0); shook = Math.max(0, shook - dt * 40); paint();
}
function paint() { cx.save(); if (shook && state === 'play') cx.translate(rnd(-shook, shook), rnd(-shook, shook)); game.draw(); cx.restore(); }

function start(n) {
  name = n; fit(); puffs = []; shook = 0; hudA = hudB = ''; for (const k in keys) keys[k] = false; game = Games[n](taste); state = 'play';
  $('menu').hidden = $('panel').hidden = true; cv.hidden = $('hud').hidden = false; $('hud').className = n === 'fly' ? 'ink' : '';
  prev = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
}
function panel(title, big, best, go) { $('ptitle').textContent = title; $('pscore').textContent = big; $('pbest').textContent = best; $('go').textContent = go; $('panel').hidden = false; }
let endAt = 0;
function end(msg) {
  state = 'over'; endAt = performance.now();
  const s = game.score(), b = +save.get(game.best) || 0;
  if (s > b) save.set(game.best, s);
  setTimeout(() => { if (state === 'over') { panel(msg, s + game.unit, s > b ? '최고 기록!' : '최고 ' + b + game.unit, '한 판 더'); $('go').focus({ preventScroll: true }); } }, 450);
}
function pause() { if (state !== 'play') return; state = 'pause'; if (game.up) game.up(); panel('잠깐 멈춤', game.score() + game.unit, '', '이어서 하기'); }
function resume() { $('panel').hidden = true; state = 'play'; prev = performance.now(); raf = requestAnimationFrame(frame); }
function menu() {
  state = 'menu'; cancelAnimationFrame(raf); cv.hidden = $('hud').hidden = $('panel').hidden = true; $('menu').hidden = false;
  for (const [n, k] of [['run', 'run2'], ['fly', 'fly-' + taste]]) { const b = save.get(k); $('best-' + n).textContent = (n === 'fly' ? TASTES[taste] + ' ' : '') + (b ? '최고 ' + b + '점' : '아직 기록 없음'); }
  document.querySelectorAll('[data-taste]').forEach(b => b.setAttribute('aria-pressed', b.dataset.taste === taste));
  $('sound').textContent = sound ? '소리 켜짐' : '소리 꺼짐';
}

document.querySelectorAll('[data-game]').forEach(b => b.onclick = () => start(b.dataset.game));
document.querySelectorAll('[data-taste]').forEach(b => b.onclick = () => { taste = b.dataset.taste; save.set('taste', taste); menu(); });
$('go').onclick = () => state === 'pause' ? resume() : performance.now() - endAt > 600 && start(name);
$('home').onclick = () => { if (state === 'pause') { const s = game.score(); if (s > (+save.get(game.best) || 0)) save.set(game.best, s); } menu(); };
$('pause').onclick = pause;
$('sound').onclick = () => { sound = !sound; save.set('sound', sound ? '1' : '0'); beep(600, 0.15, 'triangle', 0.08, 1.5); menu(); };
let finger = null;
cv.addEventListener('pointerdown', e => { e.preventDefault(); if (state !== 'play') return; finger = e.pointerId; try { cv.setPointerCapture(finger); } catch (x) {} game.down(e.clientX / scale, e.clientY / scale); });
cv.addEventListener('pointermove', e => { if (state === 'play' && e.pointerId === finger) game.move(e.clientX / scale, e.clientY / scale); });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (e.pointerId === finger) { finger = null; if (game) game.up(); } });
addEventListener('keydown', e => { if (state !== 'play') return; if (e.key === 'Escape') return pause(); if (/^( |Arrow)/.test(e.key)) e.preventDefault(); if (!e.repeat) { keys[e.key] = true; game.key(e.key, true); } });
addEventListener('keyup', e => { keys[e.key] = false; if (state === 'play') game.key(e.key, false); });
addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
addEventListener('blur', pause);
addEventListener('resize', () => { if (state === 'menu') return; pause(); fit(); paint(); });

// 인터넷 주소로 열었을 때만 기기에 저장한다. 파일로 직접 열면 이미 기기 안에 있다.
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  $('ready').textContent = '기기에 저장하는 중';
  // 새 판이 받아지면 첫 화면에 있을 때 바로 갈아 끼운다(게임 중이면 다음에 열 때)
  const old = navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (old && state === 'menu') location.reload(); });
  navigator.serviceWorker.register('sw.js').then(r => { r.update().catch(() => {}); return navigator.serviceWorker.ready; }).then(() => {
    const app = matchMedia('(display-mode:standalone)').matches || navigator.standalone;
    $('ready').textContent = app ? '저장 끝. 비행기 모드에서도 열려요.' : '저장 끝. 공유 버튼이나 메뉴에서 "홈 화면에 추가"를 누르면 앱처럼 열려요.';
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  }).catch(() => { $('ready').textContent = '저장하지 못했어요. 인터넷이 될 때 다시 열어 주세요.'; });
}
if (document.fonts) for (const f of ["700 20px Gaegu", "20px 'Do Hyeon'"]) document.fonts.load(f, '가');
menu();
