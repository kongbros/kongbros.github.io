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
// 저장이 막힌 기기에서는 켜져 있는 동안만 기억한다
const memo = {}; let nosave = false;
const save = {
  get(k) { if (k in memo) return memo[k]; try { return localStorage.getItem('busgame.' + k); } catch (e) { nosave = true; return null; } },
  set(k, v) { try { localStorage.setItem('busgame.' + k, v); } catch (e) { nosave = true; memo[k] = String(v); } },
};
const record = k => Math.max(0, Math.floor(+save.get(k)) || 0);
function runBook() { let b = null; try { b = JSON.parse(save.get('runbook')); } catch (e) {} if (!b || !Array.isArray(b.stars)) b = { stars: [], fit: 0 };
  return { stars: Array.from(b.stars.slice(0, RUN_DAYS.length), m => m & 7), fit: RUN_FITS[b.fit] ? +b.fit : 0 }; }
const saveRunBook = b => save.set('runbook', JSON.stringify(b)), runStars = b => b.stars.reduce((a, m) => a + (m & 1) + (m >> 1 & 1) + (m >> 2 & 1), 0);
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

// 게임을 더하면 여기에 잇는다. SCREENS는 게임 밖 화면, LOBBY는 게임마다 [나가는 단추 글자, 고르는 화면]
const SCREENS = ['menu', 'map', 'album', 'desk', 'files'], hideScreens = () => { for (const s of SCREENS) $(s).hidden = true; };
const LOBBY = { run: ['달력으로', () => map()], puzzle: ['사진첩으로', () => album()], brick: ['낙서장으로', () => desk()], clue: ['수첩으로', () => files()] };
const lobby = () => LOBBY[name] ? LOBBY[name][1]() : menu();
let arg, nextArg;
function start(n, a) {
  name = n; arg = a; guard(); fit(); puffs = []; shook = 0; hudA = hudB = ''; for (const k in keys) keys[k] = false; game = Games[n](n === 'fly' ? taste : a); state = 'play';
  hideScreens(); $('panel').hidden = true; cv.hidden = $('hud').hidden = false; $('hud').className = n === 'fly' || n === 'brick' ? 'ink' : '';
  prev = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
}
function panel(title, big, best, go, x) {
  x = x || {}; $('pnote').textContent = x.note || ''; $('pstars').hidden = !x.stars; if (x.stars) x.stars.forEach((g, i) => { $('pstars').children[i].className = g ? 'on' : ''; });
  $('home').textContent = LOBBY[name] ? LOBBY[name][0] : '처음으로'; $('again').hidden = !(x.win && x.next >= 0); $('again').textContent = x.redo || '이 날 다시'; $('ptitle').textContent = title; $('pscore').textContent = big; $('pbest').textContent = best; $('go').textContent = go; $('panel').hidden = false; shownAt = performance.now(); $('panel').classList.toggle('late', state === 'over'); }
let shownAt = 0;
const ready = () => state === 'pause' || (!$('panel').hidden && performance.now() - shownAt > 750);   // 연타하던 손가락이 결과를 넘기지 않게
function end(msg, x) {
  x = x || {}; nextArg = x.win && x.next >= 0 ? x.next : arg;
  state = 'over';
  const s = game.score(), b = record(game.best);
  if (s > b) save.set(game.best, s);
  setTimeout(() => { if (state === 'over') { panel(msg, x.big || s + game.unit, x.big ? '' : s > b ? '최고 기록!' : '최고 ' + b + game.unit, x.win ? (x.next >= 0 ? x.go || '다음 날로' : '한 번 더') : name === 'run' && arg >= 0 ? '다시 뛰기' : '한 판 더', x); $('go').focus({ preventScroll: true }); } }, 450);
}
function pause() { if (state !== 'play') return; state = 'pause'; if (game.up) game.up(); panel('잠깐 멈춤', game.score() + game.unit, '', '이어서 하기'); }
function resume() { $('panel').hidden = true; state = 'play'; prev = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); }
function menu() {
  if (newer) return location.reload();
  state = 'menu'; cancelAnimationFrame(raf); hideScreens(); cv.hidden = $('hud').hidden = $('panel').hidden = true; $('menu').hidden = false;
  const tell = (id, f) => { try { $('best-' + id).textContent = f(); } catch (e) { $('best-' + id).textContent = '지금은 열 수 없어요'; } };
  tell('fly', () => { const b = record('fly-' + taste); return TASTES[taste] + ' ' + (b ? '최고 ' + b + '점' : '아직 기록 없음'); });
  tell('puzzle', () => '그림 ' + PZ_PICS.length + '장' + (pzPhotos().length ? ' + 내 사진 ' + pzPhotos().length + '장' : ' + 내 사진'));
  tell('clue', () => { const n = clBook().s.reduce((a, m) => a + clStars(m), 0); return n ? '별 ' + n + '/' + CL_CASES.length * 3 : '첫 사건'; });
  tell('brick', () => { const n = bkBook().reduce((a, b) => a + b, 0); return n ? '별 ' + n + '/' + BK_ART.length * 3 : '첫 낙서'; });
  tell('run', () => { const b = runBook(); return b.stars.some(m => m & 1) ? '별 ' + runStars(b) + '/' + RUN_DAYS.length * 3 : '첫 등교 날'; });
  document.querySelectorAll('[data-taste]').forEach(b => b.setAttribute('aria-pressed', b.dataset.taste === taste));
  $('sound').textContent = sound ? '소리 켜짐' : '소리 꺼짐';
}

// 등교 달력
function map() {
  guard();
  state = 'menu'; cancelAnimationFrame(raf); cv.hidden = $('hud').hidden = $('panel').hidden = $('menu').hidden = true; $('map').hidden = false;
  const b = runBook(), total = runStars(b), open = b.stars.findIndex((m, i) => !(m & 1)), upto = open < 0 ? b.stars.length : open;
  $('mapstars').textContent = '별 ' + total + '/' + RUN_DAYS.length * 3;
  $('days').innerHTML = RUN_DAYS.map((d, i) => { const m = b.stars[i] || 0, ok = i <= upto;
    return (i % 5 ? '' : '<h3>' + d.week + '주차</h3>') + '<button data-day="' + i + '"' + (ok ? '' : ' disabled') + (i === upto ? ' class="now"' : '') + ' aria-label="' + d.week + '주차 ' + d.name + '"><b>' + d.name[0] + '</b><i>' + [0, 1, 2].map(k => '<u' + (m >> k & 1 ? ' class="on"' : '') + '></u>').join('') + '</i></button>'; }).join('');
  $('fits').innerHTML = RUN_FITS.map((f, i) => '<button data-fit="' + i + '"' + (total >= f[0] ? '' : ' disabled') + ' aria-pressed="' + (b.fit === i) + '" aria-label="' + f[1] + ' 옷"><s style="background:' + f[2] + ';border-color:' + f[4] + '"></s>' + (total >= f[0] ? f[1] : '별 ' + f[0]) + '</button>').join('');
  $('endless').textContent = '무한 달리기' + (record('run3') ? '  최고 ' + record('run3') + '점' : '') + (nosave ? '\n이 기기에는 기록이 저장되지 않아요' : '');
  const now = $('days').querySelector('.now'); if (now) now.scrollIntoView({ block: 'nearest' });
}
$('days').onclick = e => { const b = e.target.closest('[data-day]'); if (b && !b.disabled) start('run', +b.dataset.day); };
$('fits').onclick = e => { const b = e.target.closest('[data-fit]'); if (b && !b.disabled) { const k = runBook(); k.fit = +b.dataset.fit; saveRunBook(k); map(); } };
$('endless').onclick = () => start('run', -1);
$('back').onclick = () => menu();
// 게임 단추는 링크다. 코드가 돌면 여기서 열고, 멈춘 저장본에서는 링크를 따라 진짜 게임방으로 간다
document.querySelectorAll('[data-game]').forEach(b => b.onclick = e => { e.preventDefault(); LOBBY[b.dataset.game] ? LOBBY[b.dataset.game][1]() : start(b.dataset.game); });
document.querySelectorAll('[data-taste]').forEach(b => b.onclick = () => { taste = b.dataset.taste; save.set('taste', taste); menu(); });
$('go').onclick = () => state === 'pause' ? resume() : ready() && start(name, nextArg);
$('panel').addEventListener('pointerdown', () => { if (!ready()) shownAt = performance.now() - 250; }, true);   // 연타가 이어지면 단추는 0.5초씩 더 잠들어 있다
$('again').onclick = () => ready() && start(name, arg);
$('home').onclick = () => { if (!ready()) return; if (state === 'pause') { const s = game.score(); if (s > record(game.best)) save.set(game.best, s); } lobby(); };
$('pause').onclick = pause; $('pause').addEventListener('pointerdown', pause);
// 뒤로 가기: 게임 중이면 멈춤, 멈춤·결과면 나가기, 달력이면 첫 화면
function guard() { try { if (!history.state || !history.state.g) history.pushState({ g: 1 }, ''); } catch (e) {} }
addEventListener('popstate', () => { if (state === 'play') { pause(); guard(); } else if (!cv.hidden) { if (state === 'over' && $('panel').hidden) return guard(); shownAt = 0; $('home').click(); } else if ($('menu').hidden) menu(); });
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

// 인터넷 없이 열리게 기기에 저장하고, 지금 상태를 첫 화면 맨 위 전광판(#ready)에 알린다. 파일로 직접 열면 이미 기기 안에 있으니 건너뛴다
let newer = false;   // 새 판을 받아 두었다. 첫 화면에 있을 때 갈아 끼운다
if (location.protocol.startsWith('http')) (() => {
  const sw = navigator.serviceWorker, ua = navigator.userAgent, app = matchMedia('(display-mode:standalone)').matches || !!navigator.standalone;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), inapp = /KAKAOTALK|NAVER\(|Instagram|FBAN|FBAV|Line\/|; wv\)/i.test(ua);
  const kept = async () => { try { return !!(await caches.match('./')); } catch (e) { return false; } };
  let invite = null, busy = false;
  // 맨 아래 「점검」 줄: 안 된다는 말이 나오면 이 줄이 보이게 찍어 달라고 한다
  const look = async () => {
    const st = navigator.storage || {}, safe = st.persisted ? await st.persisted().catch(() => false) : false, q = st.estimate ? await st.estimate().catch(() => null) : null;
    const by = inapp ? '다른 앱 속' : /SamsungBrowser/.test(ua) ? '삼성 인터넷' : /Chrome|CriOS/.test(ua) ? '크롬' : /Safari/.test(ua) ? '사파리' : '다른 브라우저';
    $('check').textContent = '점검: ' + [by + (app ? ' 앱' : ' 탭'), await kept() ? '저장 있음' : '저장 없음', sw && sw.controller ? '지킴이 있음' : '지킴이 없음', safe ? '보호됨' : '보호 안 됨', q && q.quota - q.usage < 2e7 ? '공간 부족' : '공간 있음', navigator.onLine ? '인터넷 됨' : '인터넷 없음'].join(', ');
  };
  const sign = (s, t, more, add) => { $('ready').hidden = false; $('ready').className = s; $('ready').textContent = t; $('more').textContent = more || ''; $('add').hidden = !add; $('add').textContent = add || ''; look(); };
  const good = () => sign('ok', navigator.onLine ? '저장 끝! 인터넷 없이도 열려요' : '인터넷 없이 하는 중이에요', app || invite ? '' : ios ? '공유 버튼에서 "홈 화면에 추가"를 누르고, 생긴 아이콘으로 한 번 열어 두세요.'
    : '메뉴에서 "홈 화면에 추가"를 고르면 앱처럼 열려요.\n페이지를 다운로드하면 게임이 안 돌아가요.', !app && invite && '홈 화면에 추가');
  if (inapp || !sw || !window.caches) {   // 다른 앱 속(카톡 등)은 저장 자리가 따로라 인터넷 없이는 못 연다
    const here = 'https://kongbros.github.io/offline/', to = /Android/.test(ua) ? 'intent://' + here.slice(8) + '#Intent;scheme=https;package=com.android.chrome;end' : /KAKAOTALK/i.test(ua) ? 'kakaotalk://web/openExternal?url=' + encodeURIComponent(here) : '';
    sign('bad', '여기서는 저장이 안 돼요', (ios ? '사파리' : '크롬') + '에서 열어야 인터넷 없이도 할 수 있어요.', to && (ios ? '사파리로 열기' : '크롬으로 열기'));
    $('add').onclick = () => { location.href = to; }; return;
  }
  const keep = async () => {
    if (busy) return; busy = true;
    try {
      if (sw.controller && await kept()) good(); else sign('wait', '저장하는 중이에요. 이 화면을 닫지 마세요');
      const r = await sw.register('sw.js'), w = r.installing || r.waiting;
      if (r.active) r.update().catch(() => {});
      else if (w) await new Promise((ok, no) => { const see = () => w.state === 'activated' ? ok() : w.state === 'redundant' && no(Error('저장 실패')); w.addEventListener('statechange', see); see(); });
      if (!(await kept())) await (await caches.open('busgame-' + $('ver').dataset.v)).add('./');   // 정말 저장됐는지 보고, 비어 있으면 채운다
      good();
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().then(look, () => {});
      if (location.pathname.endsWith('/offline/')) sw.register('../sw.js').catch(() => {});   // 대문과 /offline도 열리게
    } catch (e) { if (await kept()) good(); else sign('bad', '아직 저장하지 못했어요', '인터넷이 되는 곳에서 위 글을 누르면 다시 저장해요.'); }
    busy = false;
  };
  const old = sw.controller, is = s => $('ready').className === s;
  sw.addEventListener('controllerchange', () => { if (!old) return look(); newer = true; if (!$('menu').hidden) location.reload(); });
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); invite = e; if (is('ok')) good(); });
  addEventListener('appinstalled', () => { invite = null; if (is('ok')) good(); });
  $('add').onclick = () => { const i = invite; invite = null; if (i) i.prompt(); good(); };
  $('ready').onclick = () => { if (is('bad')) keep(); };
  addEventListener('online', () => is('ok') ? good() : keep()); addEventListener('offline', () => { if (is('ok')) good(); });
  keep();
})();
// 첫 화면의 판 표시: 인터넷이 되면 올라가 있는 판과 견준다. 안 되면 날짜만 보인다
if (location.protocol.startsWith('http')) fetch('sw.js', { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(s => {
  if (!s.includes('busgame-')) return; const same = s.includes($('ver').dataset.v);
  $('fresh').textContent = same ? ', 최신이에요' : ', 새 판을 받는 중이에요. 잠시 뒤 다시 열어 주세요'; $('fresh').className = same ? '' : 'new';
}).catch(() => {});
if (document.fonts) for (const f of ["700 20px Gaegu", "20px 'Do Hyeon'"]) document.fonts.load(f, '가');
// 모두 읽은 뒤 한 번 부른다(build.py). 저장본의 링크(?go=이름)나 #이름으로 왔으면 그 게임을 바로 연다
function boot() {
  hush = alive($('dead'), { visibility: 'hidden' }); alive($('live'), { visibility: 'visible', maxHeight: '600px' }); menu();
  const to = new URLSearchParams(location.search).get('go') || location.hash.slice(1), b = /^[a-z]+$/.test(to) && document.querySelector('[data-game=' + to + ']');
  if (location.search || location.hash) try { history.replaceState(null, '', location.pathname); } catch (e) {}
  if (b) b.click();
}
