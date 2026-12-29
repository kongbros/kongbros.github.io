// 흐름: 첫 화면 → run(달리기) → cook(완성 장면) → taste(손님) → 결과창
const $ = id => document.getElementById(id), cv = $('cv'), g = cv.getContext('2d');
const KEY = 'runsandwich.v1', D = Object.assign({ c: 0, sound: true, best: [0, 0, 0, 0, 0, 0], fails: [0, 0, 0, 0, 0, 0], crown: [0, 0, 0, 0, 0, 0], book: {} }, (() => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } })());
for (const k of ['best', 'fails', 'crown']) if (!Array.isArray(D[k]) || D[k].length !== 6) D[k] = [0, 0, 0, 0, 0, 0];
if (!D.book || typeof D.book !== 'object') D.book = {}; if (!(D.c >= 0 && D.c < 8)) D.c = 0;
// 다른 탭이 남긴 기록을 지우지 않게 좋은 쪽끼리 합쳐 저장한다
const save = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; for (const k of ['best', 'crown']) if (Array.isArray(o[k])) D[k] = D[k].map((v, i) => Math.max(v, o[k][i] || 0)); for (const k in o.book || {}) if (!D.book[k] || o.book[k].st > D.book[k].st) D.book[k] = o.book[k]; } catch {} try { localStorage.setItem(KEY, JSON.stringify(D)); } catch {} };
const open_ = s => s === 0 || D.best[s - 1] >= 3 || D.fails[s - 1] >= 3;
let W = 390, H = 700, K = 1, GY = 520, sat = 0, mode = 'home', R = null, F = null, paused = false, clock = 0;
function size() { const w = innerWidth, h = innerHeight; K = Math.min(w / 390, h / 600); if (w / K > 470) W = 470; else W = w / K; H = h / K; const r = Math.min(3, devicePixelRatio || 1); cv.width = W * K * r; cv.height = h * r; cv.style.width = W * K + 'px'; cv.style.left = (w - W * K) / 2 + 'px'; g.setTransform(K * r, 0, 0, K * r, 0, 0); GY = H * .74; sat = (parseFloat(getComputedStyle($('bar')).paddingTop) || 0) / K; if (F && mode === 'result') F.top_ = $('result').offsetTop / K - 16; }
addEventListener('resize', size);

// 소리: 짧은 음 몇 개를 그때그때 만든다
let ac; const note = (f, d = 0, l = .12, ty = 'triangle', v = .16, to) => { if (!D.sound || !ac) return; const o = ac.createOscillator(), a = ac.createGain(), T = ac.currentTime + d; o.type = ty; o.frequency.setValueAtTime(f, T); if (to) o.frequency.exponentialRampToValueAtTime(to, T + l); a.gain.setValueAtTime(v, T); a.gain.exponentialRampToValueAtTime(.001, T + l); o.connect(a).connect(ac.destination); o.start(T); o.stop(T + l); };
const wakeAudio = () => { if (!ac && window.AudioContext) ac = new AudioContext(); if (ac && ac.state !== 'running') ac.resume().catch(() => {}); };
const SND = { jump: () => note(330, 0, .14, 'triangle', .1, 620), get: n => { note(523 * 2 ** (Math.min(n, 9) / 12), 0, .1); note(784 * 2 ** (Math.min(n, 9) / 12), .06, .14); }, bad: () => note(220, 0, .3, 'sawtooth', .09, 90), hit: () => { note(130, 0, .2, 'square', .1, 60); }, hot: () => note(500, 0, .3, 'sawtooth', .06, 1300), cool: () => note(900, 0, .3, 'sine', .12, 400), thud: () => note(110, 0, .18, 'sine', .3, 50), star: i => note(523 * 2 ** ([0, 4, 7, 12, 16][i] / 12), 0, .3, 'triangle', .2), pop: () => [0, .08, .16, .24].forEach((d, i) => note(660 + i * 130, d, .16)) };
const buzz = n => { try { navigator.vibrate && navigator.vibrate(n); } catch {} };

/* ── 달리기 ── */
const PX = 86, GR = 2390, JV = 789, LO = 27, HI = 140, gapOf = r => r.hard ? HARD : ST[r.s].gap;   // 점프는 0.66초, 높이 130
const pick = a => a[Math.floor(Math.random() * a.length)];
function start(s, hard) {
  R = { s, hard: !!hard, hz: 0, iv: 1, wet: 0, prog: 0, c: D.c, dist: 0, t: 0, y: 0, vy: 0, air: false, buf: 0, stack: [], cols: [], next: 470, beat: 0, last: '', tail: 0, end: 0, heat: 0, ice: 1, hits: 0, hurt: 0, pops: [], fly: [], squash: 0, sq: 0 };
  mode = 'run'; paused = false; show(''); deep();
}
const pace = r => ST[r.s].v * (r.hard ? 1.18 : 1) * (r.beat > 7 ? 1.08 : 1);   // 뒤로 갈수록, 단골손님 판은 더 빠르게. 칸 사이 시간은 그대로다
const speed = r => pace(r) * (1 + .15 * r.heat) * (r.hurt > .75 ? .45 : 1);
const view = r => look(r.s, r.stack, r);
// 재료 한 칸: 주문에 필요한 것이 반드시 들어간다. 옆자리(위나 아래)에는 규칙을 어기게 하는 것이 온다
function ingredient(r) {
  const S = ST[r.s], L = view(r), top = L.ing[L.ing.length - 1], kinds = [...new Set(S.need)], left = S.need.filter((k, i) => !L.slots[i]); let good, other = null;
  if (S.order) good = L.next; else { let a = left; if (S.alt) { a = left.filter(k => k !== top); if (!a.length) a = kinds.filter(k => k !== top); } good = pick(a.length ? a : kinds); }
  if (!good) return null;
  const hard = r.beat > 3, much = r.hard ? 1.3 : 1;
  if (S.order && hard && Math.random() < .7 * much) other = pick(kinds.filter(k => k !== good));
  if (S.alt && top && hard && Math.random() < .75 * much) other = top;
  if (S.heat && hard && Math.random() < (S.order ? .25 : .4)) other = r.heat > HOT || Math.random() < .3 ? 'milk' : 'chili';
  if (!other && hard && Math.random() < .35 * (r.hard ? 2 : 1)) other = pick(JUNK);
  const hi = r.beat > 1 && Math.random() < .5;
  return [{ k: good, hi }, ...(other ? [{ k: other, hi: !hi }] : [])];
}
function spawn(r) {
  const x = r.dist + PX + 0 + Math.max(W - PX + 40, 330), S = ST[r.s], L = view(r), ahead = r.cols.some(c => c.ing && !c.used && c.x > r.dist + PX - 24);
  if (L.full) r.tail++;
  if ((r.tail > 3 && !(S.heat && r.heat !== HOT)) || r.beat >= S.max) { r.end = x + 60; return; }
  r.beat++; let items = null, ob = false;
  const two = r.s === 4 && r.beat > 5 && r.last === 'hz' && r.hz < 2 && Math.random() < .5;   // 빙수는 장애물 달리기
  if (!ahead && r.last !== 'ing' && !two && !(L.full && S.order)) items = ingredient(r);
  if (items) { r.last = 'ing'; r.hz = 0; }
  else {
    r.last = 'hz'; r.hz++; const q = Math.random(), top = r.stack[r.stack.length - 1], want = r.heat < HOT ? 'chili' : r.heat > HOT ? 'milk' : pick(['chili', 'milk']), hi = Math.random() < .5;
    const spice = !S.heat || r.beat < 3 ? 0 : r.heat === HOT ? .16 : L.full ? 1 : r.s === 5 ? .4 : .5;
    if (q < spice) items = [{ k: want, hi }];
    else if (JUNK.includes(top) && Math.random() < .7) ob = true;   // 털어 낼 기회
    else if (r.beat <= 2 || Math.random() < (S.melt ? .8 : .7)) ob = true;
    else items = [{ k: pick(JUNK), hi: Math.random() < .35 }];
  }
  if (ob && !items && !ahead && r.beat > 6 && !(L.full && S.order) && Math.random() < .3) { const it = ingredient(r); if (it) { items = [{ k: it[0].k, hi: true }]; r.last = 'ing'; r.hz = 0; } }   // 뛰어넘으며 받는 칸
  r.cols.push({ x, ob, items: items || [], ing: r.last === 'ing', used: !items, hit: false, a: 1, oa: 1 });
}
const popup = (r, s, bad) => { r.pops.push({ s, bad, t: 0 }); if (r.pops.length > 2) r.pops.shift(); };
function take(r, it) {
  const k = it.k;
  if (k === 'chili') { r.heat = Math.min(3, r.heat + 1); popup(r, r.heat === HOT ? '딱 좋은 매운맛!' : r.heat > HOT ? '너무 매워!' : '매콤!', r.heat > HOT); SND.hot(); return; }
  if (k === 'milk') { r.heat = Math.max(0, r.heat - 1); popup(r, r.heat === HOT ? '딱 좋은 매운맛!' : '시원해~'); SND.cool(); return; }
  const S = ST[r.s], L = view(r), junk = JUNK.includes(k), top = L.ing[L.ing.length - 1], wrong = !junk && ((S.order && k !== L.next) || (S.alt && k === top));
  r.stack.push(k); r.wrong = wrong; r.sq = 1; r.fly.push({ k, hi: it.hi, t: 0, in: 1 });
  if (junk) { popup(r, k === 'poop' ? '으악, 개똥!' : '윽, 썩은 생선!', 1); SND.bad(); buzz(40); } else if (wrong) { popup(r, S.order ? '순서가 달라요' : '또 ' + NAME[k] + '?', 1); SND.bad(); } else { popup(r, NAME[k] + '!'); SND.get(L.ing.length); }
}
function crash(r) { const was = view(r), k = r.stack.pop(), now = view(r), junk = JUNK.includes(k), lucky = junk || (k && now.n === was.n && (r.wrong || (ST[r.s].order && was.ing.length > was.n))); r.wrong = false; r.hits++; r.hurt = 1; if (ST[r.s].melt) { r.ice = Math.max(0, r.ice - .25); r.wet = 1; } if (k) r.fly.push({ k, t: 0, big: junk }); popup(r, junk ? NAME[k] + ' 털었다!' : lucky ? '잘 떨어졌다!' : k ? NAME[k] + ' 떨어짐!' : '쿵!', !lucky); SND.hit(); if (lucky) SND.pop(); buzz(60); }
function jump() { if (R) R.buf = .13; }
function step(r, dt) {
  r.t += dt; const v = speed(r) * dt; r.dist += v; r.buf -= dt; r.hurt = Math.max(0, r.hurt - dt); r.sq = Math.max(0, r.sq - dt * 5); r.squash = Math.max(0, r.squash - dt * 6); r.iv += (r.ice - r.iv) * Math.min(1, dt * 6); r.wet = Math.max(0, r.wet - dt * 1.6);
  { const g_ = pace(r) * gapOf(r), full = view(r).full, goal = r.end || r.next + g_ * (full ? Math.min(4 - r.tail, ST[r.s].max - r.beat) : ST[r.s].max - r.beat) + 330; r.prog = Math.max(r.prog, r.prog + (clamp(r.dist / goal) - r.prog) * Math.min(1, dt * 3)); }
  if (r.buf > 0 && !r.air) { r.air = true; r.vy = JV; r.buf = 0; r.jumps = (r.jumps || 0) + 1; SND.jump(); }
  if (r.air) { r.y += r.vy * dt - GR * dt * dt / 2; r.vy -= GR * dt; if (r.y <= 0) { r.y = 0; r.air = false; r.squash = 1; } }
  const px = r.dist + PX;
  for (const c of r.cols) {
    if (c.hit) c.oa -= dt * 4; else if (c.ob && Math.abs(c.x - px) < 23 && r.y < 25 && !r.hurt) { c.hit = true; crash(r); }
    if (c.used) { c.a -= dt * 4; continue; }
    for (const it of c.items) { const junk = JUNK.includes(it.k), h = it.hi ? HI : LO; if (Math.abs(c.x - px - 8) < (junk ? 19 : 27) && h > r.y - 7 && h < r.y + 92) { c.used = true; it.got = true; take(r, it); break; } }
  }
  r.cols = r.cols.filter(c => c.x > r.dist - 80);
  for (const p of r.pops) p.t += dt; r.pops = r.pops.filter(p => p.t < 1.1); for (const f of r.fly) f.t += dt; r.fly = r.fly.filter(f => f.t < (f.in ? .16 : .9));
  if (!r.end && r.dist > r.next) { spawn(r); r.next += pace(r) * gapOf(r); }
  if (r.end && px > r.end) finishRun(r);
}
function finishRun(r) { if (mode !== 'run') return; const G = grade(r.s, r.stack, r); F = { r, G, t: 0, fish: r.stack.includes('fish'), poop: r.stack.includes('poop'), cue: {}, who: pick(WHO.map((_, i) => i).filter(i => i !== r.c)) }; F.dur = F.fish && r.s < 2 ? 6.2 : 4.9; mode = 'cook'; $('bar').hidden = true; record(F); SND.thud(); }

const T = (s, x, y, z, c, al = 'center', out) => { g.font = z + 'px Jua,sans-serif'; g.textAlign = al; g.textBaseline = 'middle'; if (out) { g.strokeStyle = out; g.lineWidth = z / 4.5; g.lineJoin = 'round'; g.strokeText(s, x, y); } g.fillStyle = c; g.fillText(s, x, y); };
function plate(r, x, y) { const sq = 1 + .1 * r.sq; ell(g, x, y, 31, 5, '#fff', 2); const by = base(g, r.s, x, y - 2, r.s === 2 ? 48 : 44, r.iv); const inn = r.fly.some(f => f.in); at(g, x, by, [sq, 2 - sq], () => pile(g, inn ? r.stack.slice(0, -1) : r.stack, 0, 0, 42, 92, r.t)); return by; }
function drawRun() {
  const r = R, s = r.s, S = ST[s], L = view(r); g.save(); if (r.hurt > .75) g.translate(Math.sin(r.t * 70) * 5, 0);
  road(g, s, W, H, GY, r.dist, r.t);
  for (const c of r.cols) { const x = c.x - r.dist; g.globalAlpha = clamp(c.oa);
    if (c.ob) { at(g, x, GY + 3, 1, OBS[s], c.hit ? (1 - c.oa) * 1.4 : 0); if (s === 0 && !r.jumps && !D.best[0] && x > PX) { g.globalAlpha = 1; T('톡 눌러 점프!', Math.max(x, 80), GY - 66, 24, '#c5322b', 'center', '#fff'); } }
    if (c.a > 0) for (const it of c.items) { if (it.got) continue; const y = GY - (it.hi ? HI : LO) + Math.sin(r.t * 4 + c.x) * 2.5, bad = JUNK.includes(it.k); if (!bad) { g.globalAlpha = clamp(c.a) * .8; cir(g, x, y, 23, it.k === 'chili' ? '#ffd2c4' : s === 4 ? '#fff0a8' : '#fff', s === 4 ? 1.8 : 0, '#e0a93a'); g.globalAlpha = clamp(c.a); } icon(g, it.k, x, y, bad ? 1.15 : 1.08, r.t); } g.globalAlpha = 1; }
  if (r.end) { const x = r.end - r.dist + 40; rr(g, x - 30, GY - 190, 130, 193, 8, '#ffeccf', 3); rr(g, x - 10, GY - 116, 62, 118, [30, 30, 0, 0], '#8a5630', 3); for (let j = 0; j < 7; j++) { g.beginPath(); g.roundRect(x - 40 + j * 21, GY - 196, 21, 34, [0, 0, 10, 10]); fin(g, j % 2 ? '#fff' : '#ff6f5c', 2); } T('도착!', x + 21, GY - 139, 24, INK); }
  const fl = r.hurt && r.hurt < .75 && Math.sin(r.t * 40) > 0; ell(g, PX, GY + 4, 22 - r.y * .06, 5, 'rgba(60,30,20,.22)');
  g.globalAlpha = fl ? .45 : 1; const q = r.squash * .12;
  at(g, PX, GY - r.y, [1 + q, 1 - q], () => { chef(g, r.c, { t: r.t * (.75 + speed(r) / 760), pose: 'run', air: r.air, mood: r.hurt || r.heat > HOT ? -1 : r.heat === HOT ? 2 : 1 }); plate(r, 44, -36); }); g.globalAlpha = 1;
  if (r.heat) for (let i = 0; i < r.heat * 2; i++) { const z = (r.t * 2 + i / 5) % 1; at(g, PX - 22 - z * 26, GY - r.y - 52 + Math.sin(i * 9) * 10, .5 + r.heat * .12, () => pa(g, 'M0 8Q-9 0 0 -14Q9 0 0 8Z', z < .5 ? '#ff6a1f' : '#ffb822')); }
  for (const f of r.fly) if (f.in) icon(g, f.k, PX + 8 + 36 * f.t / .16, GY - (f.hi ? HI : LO) + ((f.hi ? HI : LO) - r.y - 70) * f.t / .16, .8, r.t); else icon(g, f.k, PX + 44 - f.t * 130, GY - r.y - 90 - (f.big ? 420 : 190) * f.t + 420 * f.t * f.t, f.big ? 1.3 : .8, r.t, -f.t * 9);
  if (r.wet) for (let i = 0; i < 9; i++) { const u = 1 - r.wet, a = -2.8 + i * .31; g.globalAlpha = r.wet; ell(g, PX + 44 + Math.cos(a) * 90 * u, GY - r.y - 50 + Math.sin(a) * 90 * u + 120 * u * u, 4, 5.5, '#6cc5e8', 1.5); g.globalAlpha = 1; }
  r.pops.forEach((p, i) => { g.globalAlpha = clamp((1.1 - p.t) * 3); T(p.s, PX + 56, GY - r.y - 178 - p.t * 26 - (r.pops.length - 1 - i) * 26, 23, p.bad ? '#d8321f' : '#2f7d3a', 'center', '#fff'); }); g.globalAlpha = 1; g.restore();
  hud(r, S, L);
}
function hud(r, S, L) {
  { const x1 = 26, x2 = W - 78, y = sat + 28, x = x1 + (x2 - x1) * r.prog; rr(g, x1, y - 5, x2 - x1, 10, 5, 'rgba(255,253,245,.94)', 2); rr(g, x1, y - 5, Math.max(10, x - x1), 10, 5, '#ff8f7a', 2); cir(g, x, y, 9, '#fff', 2); rr(g, x2 - 6, y - 9, 20, 19, 3, '#ffeccf', 2); pa1(g, x2 - 9, y - 9, x2 + 17, y - 9); rr(g, x2, y - 1, 8, 11, 2, '#8a5630', 1.5); if (r.hard) crown(g, x2 + 4, y - 16, .7); }
  const n = S.need.length, w = Math.min(44, (W - 32) / n), x0 = W / 2 - w * n / 2, y = sat + 84; rr(g, x0 - 8, y - 27, w * n + 16, 54, 16, 'rgba(255,253,245,.94)', 2.5);
  S.need.forEach((k, i) => { const x = x0 + w * (i + .5), nx = S.order && !L.slots[i] && L.slots.indexOf(false) === i; if (nx) { rr(g, x - w / 2 + 1, y - 23, w - 2, 46, 10, '#ffe08a'); pa3(g, x, y + 33 + Math.sin(r.t * 7) * 3); } g.globalAlpha = L.slots[i] || nx ? 1 : .42; icon(g, k, x, y, .92); g.globalAlpha = 1; if (L.slots[i]) { cir(g, x + 11, y + 12, 8, '#3f9a48', 1.5); pa(g, 'M0 0', null); g.beginPath(); g.moveTo(x + 7, y + 12); g.lineTo(x + 10, y + 15); g.lineTo(x + 15, y + 9); fin(g, null, 2.4, '#fff'); } });
  let gx = W / 2 - ((S.heat && S.melt) ? 82 : 0), gy = y + 56;
  if (S.heat) { rr(g, gx - 62, gy - 17, 124, 34, 17, 'rgba(255,253,245,.94)', 2); for (let i = 0; i < 3; i++) { if (i === HOT - 1) cir(g, gx, gy, 16, r.heat === HOT ? '#bfe8a8' : '#ffe08a', 2.5, r.heat === HOT ? '#3f9a48' : '#e08a00'); g.globalAlpha = i < r.heat ? 1 : .25; icon(g, 'chili', gx - 36 + i * 36, gy, .8); g.globalAlpha = 1; } g.globalAlpha = 1; gx += 164; }
  if (S.melt) { rr(g, gx - 62, gy - 17, 124, 34, 17, 'rgba(255,253,245,.94)', 2); for (let i = 0; i < 4; i++) { g.globalAlpha = i < Math.round(r.ice * 4) ? 1 : .2; rr(g, gx - 47 + i * 25, gy - 9, 19, 18, 4, '#8fd6f5', 2); } g.globalAlpha = 1; }
  if (S.alt && L.ing.length) { const k = L.ing[L.ing.length - 1]; rr(g, gx - 74, gy - 18, 148, 36, 18, 'rgba(255,253,245,.94)', 2); icon(g, k, gx - 50, gy, .8); T('또 받지 않기', gx + 14, gy + 1, 17, '#c5322b'); }
  if (r.t < 3) { const a = clamp(r.t * 5) * clamp((3 - r.t) * 3); g.globalAlpha = a; rr(g, 18, GY * .5 - 48, W - 36, 96, 18, '#fffdf5', 3); T(ST[r.s].tip, W / 2, GY * .5 - 16, Math.min(23, (W - 60) / ST[r.s].tip.length * 1.25), INK); T(r.hard ? '단골손님 판! 더 빨라요' : '화면을 톡 누르면 점프!', W / 2, GY * .5 + 20, 18, '#c5322b'); g.globalAlpha = 1; }
}
const crown = (g, x, y, s) => at(g, x, y, s, () => pa(g, 'M-14 8L-16 -9L-7 -2L0 -13L7 -2L16 -9L14 8Z', '#ffd23e', 2.4));
const pa3 = (g, x, y) => { g.beginPath(); g.moveTo(x, y - 7); g.lineTo(x + 8, y + 4); g.lineTo(x - 8, y + 4); g.closePath(); fin(g, '#ff6f5c', 2); };

/* ── 완성 장면 ── */
const once = (k, on, fn) => { if (on && !F.cue[k]) { F.cue[k] = 1; fn(); } };
function lid(t) { if (F.r.s > 1 || !F.fish) return bounce(seg(t, 1.5, 2.4)); return t < 2.1 ? .82 * ease(seg(t, 1.4, 1.9)) : t < 3.2 ? .82 - .4 * ease(seg(t, 2.1, 2.6)) : .42 + .58 * bounce(seg(t, 3.2, 4)); }
function drawCook() {
  const { r, t } = F, s = r.s, C = H * .74, X = W * .6, Z = Math.min(1.5, W / 270, H / 470), lamp = r.stack.includes('candle'), late = F.dur - 4.9, p = seg(t, 1.2 + late, 4.1 + late), cov = lid(t);
  if (t < .4) { drawRun(); doors(g, W, H, ease(t / .4)); return; }
  kitchen(g, s, W, H, C, t, p);
  const leap = F.fish && s < 2 ? ease(seg(t, 2.6, 2.95)) * (1 - ease(seg(t, 4, 4.3))) : 0, drag = leap > .5, bad = F.fish || F.poop, done = p > .8;
  const cx0 = W * .14 - 96 * (1 - ease(seg(t, .4, .9))), cx = cx0 + (X - 62 * Z - 12 - cx0) * leap, cy = C + 8 + ((F.lid || C) + 62 - C - 8) * leap - Math.sin(Math.PI * seg(t, 2.6, 2.95)) * 30; at(g, cx, cy, 1.3, () => chef(g, r.c, { t, pose: drag ? 'hang' : bad && t > 2 ? 'nose' : done ? 'cheer' : t < 1 ? 'hold' : 'idle', mood: bad ? -1 : 2 }));
  if (leap < .05) counter(g, s, W, H, C);
  const land = seg(t, .9, 1.1), dy = -120 * (1 - land) ** 2, sq = land === 1 ? .12 * Math.max(0, 1 - (t - 1.1) * 5) : 0; once('land', t > 1.08, () => { SND.thud(); buzz(20); });
  const lit = lamp && t < 3.4 ? seg(t, 1.5, 2.8) : 0;
  if (s === 5 && t > 1.1) { g.globalAlpha = t < 3.4 ? .74 * seg(t, 1.1, 1.5) : .74 * (1 - seg(t, 3.5, 3.7)); g.fillStyle = '#1a1030'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; if (lit) { const q = g.createRadialGradient(X, C - 150, 10, X, C - 150, 210); q.addColorStop(0, `rgba(255,200,90,${.5 * lit})`); q.addColorStop(1, 'rgba(255,200,90,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H); } }
  const press = s === 1 ? .2 * (seg(t, 2.6 + late, 2.75 + late) - ease(seg(t, 3.1 + late, 3.25 + late))) : 0, sy = Z * (1 - sq - press);
  if (t > .75) at(g, X, C + 13 + dy, [Z * (1 + sq + press * .5), sy], () => { F.lid = C + 13 + dy + sy * dish(g, s, r.stack, p, { t, cover: s === 4 ? seg(t, 2.2, 3.8) : cov, ice: r.ice, lit }); });
  if (s === 1) { const u = bounce(seg(t, 3.25 + late, 3.6 + late)); once('press', t > 2.65 + late, () => { SND.thud(); buzz(20); }); if (u > 0) at(g, X, F.lid - 44 * Z - (1 - u) * 160, 1.4, () => { pa1(g, 0, 10, 0, -30); pa(g, 'M0 -30L22 -23L0 -15Z', bad ? '#9ccc4f' : '#ff6f5c', 2); }); if (press > .02) for (const d of [-1, 1]) for (let i = 0; i < 3; i++) ell(g, X + d * (66 + i * 5) * Z, C - (34 + i * 16) * Z, 7, 4 + press * 30, '#ffc93c', 2); }
  if (s === 5 && !lamp && t > 1.9 && t < 3.3) T('초가 없네...', X, C - 210, 28, '#fff', 'center', INK);
  once('lid', s < 2 && cov > .97 && t > 2, SND.thud); once('snap', s === 0 && p > .64, () => note(1800, 0, .1, 'square', .05, 700)); once('sizzle', t > 1.3 && s > 0 && s < 4, () => { for (let i = 0; i < 9; i++) note(180 + Math.random() * 240, i * .13, .09, 'triangle', .05); }); once('blow', s === 5 && lamp && t > 3.4, () => { note(600, 0, .3, 'sine', .08, 180); SND.pop(); buzz([30, 40, 30]); }); once('done', p >= 1 && s !== 5, SND.pop);
  if (s === 0 && p > .54 && p < .74) { const q = seg(p, .56, .67); at(g, X, C - 190 * Z + 180 * Z * q, 1.4, () => { pa(g, 'M-3 4L3 4L3 -58Q-16 -44 -3 4Z', '#eef3f7', 2.2); rr(g, -3, -86, 9, 30, 4, '#8a5630', 2.2); }); }
  if (s === 5 && lamp && t > 3.4) for (let i = 0; i < 46; i++) { const u = t - 3.4, a = hs(i) * TAU, v = 90 + hs(i + 60) * 230; at(g, X + Math.cos(a) * v * u, C - 150 + Math.sin(a) * v * u + 190 * u * u, 1, () => { g.fillStyle = ['#ffd23e', '#6cc5e8', '#ff6f91', '#8fd694'][i % 4]; g.fillRect(-4, -3, 8, 6); }, i + u * 8); }
  if (bad && t > 1.6) for (let i = 0; i < 6; i++) { const q = (t * .45 + i / 6) % 1; g.globalAlpha = (1 - q) * .55; cir(g, X + (i - 2.5) * 26 + Math.sin(t * 3 + i) * 10, C - 60 - q * 190, 10 + q * 24, '#9ccc4f'); g.globalAlpha = 1; }
  if (F.fish && s < 2 && t > 2 && t < 3) T('으악, 냄새!', X, C - 150 * Z, 26, '#d8321f', 'center', '#fff');
  if (p >= 1) { const a = bounce(seg(t, F.dur - .8, F.dur - .45)); g.save(); g.translate(W / 2, sat + 74); g.scale(a, a); T(F.G.name, 0, 0, Math.min(34, (W - 30) / F.G.name.length * 1.12), '#fff', 'center', INK); g.restore(); }
  if (t < .8) doors(g, W, H, 1 - ease((t - .4) / .4));
}

/* ── 손님 ── */
let off; function bitten(s, stack, ice, bite, t, Z) { off = off || document.createElement('canvas'); const r = Math.min(3, 2 * K), w = Math.round(320 * r), o = off.getContext('2d'); if (off.width !== w) { off.width = w; off.height = Math.round(360 * r); } o.setTransform(r, 0, 0, r, 0, 0); o.clearRect(0, 0, 320, 360); o.translate(160, 330); o.scale(Z, Z); dish(o, s, stack, 1, { t, ice, bite, cover: 1, lit: 0, bare: 1 }); return off; }
const tasteEnd = () => F.G.junk || !F.G.stars ? 3.3 : 2.4;
function drawTaste() {
  const { r, t, G } = F, C0 = H * .66, C = mode === 'result' ? C0 + (Math.min(C0, F.top_) - C0) * ease(seg(t, F.rt, F.rt + .35)) : C0, Z = .78, X = W * .47, junk = G.junk > 0, st = G.stars, go = junk || !st; shop(g, W, H, C, t);
  if (F.party && mode === 'result') { WHO.forEach((_, i) => at(g, W * (.12 + .253 * (i % 4)), i < 4 ? C - 70 : C + 8, .95, () => chef(g, i, { t: t + i * .13, pose: 'cheer' }))); counter(g, 0, W, H, C); T('왕관 여섯 개! 최고의 빵집!', W / 2, sat + 44, 27, '#fff', 'center', INK); return; }
  at(g, W * .13, C + 8, 1.15, () => chef(g, r.c, { t, pose: junk && t > 1.7 ? 'nose' : t > 1.7 && st >= 3 ? 'cheer' : 'idle', mood: st < 3 || junk ? -1 : 2 }));
  // 엉뚱한 것이 들었으면: 냠 → 굳음 → 코 막고 펄쩍 → 도망
  const run = go && t > 2.2, hop = go && t > 1.9 && !run ? Math.sin(seg(t, 1.9, 2.2) * Math.PI) * 46 : 0, x = run ? W * .8 + (t - 2.2) * 200 : W * .8 + 120 * (1 - ease(seg(t, 0, .6))), shy = go && t > 1.3 && t < 1.9 ? Math.sin(t * 60) * 1.5 : 0;
  at(g, x + shy, C + 8 - hop, [run ? 1.15 : -1.15, 1.15], () => chef(g, F.who, { t, hat: false, pose: run ? (junk ? 'flee' : 'run') : t < .6 ? 'run' : go ? (t > 1.9 && junk ? 'nose' : 'idle') : t > 1.7 && st >= 4 ? 'cheer' : 'idle', mood: go ? (t > 1.3 ? -1 : 1) : t < 1.7 ? 1 : st >= 3 ? 2 : -1 }));
  if (ST[r.s].heat && r.heat > HOT && !go && t > 1.7) for (let i = 0; i < 5; i++) { const q = (t * 2.2 + i / 5) % 1; at(g, x - 30 - q * 44, C - 54 - q * 14, .7 + q * .7, () => pa(g, 'M0 8Q-9 0 0 -14Q9 0 0 8Z', q < .5 ? '#ff6a1f' : '#ffb822')); }
  counter(g, 0, W, H, C); at(g, X, C + 13, Z, dishPlate);
  g.drawImage(bitten(r.s, r.stack, r.ice, t > .95 ? 1 : 0, t, Z), X - 160, C + 13 - 330, 320, 360);
  if (t > .95 && t < (go ? 1.28 : 1.6)) T('냠!', x - 16, C - 136, 32, '#ff6f5c', 'center', '#fff'); if (go && t > 1.3 && t < 1.9) T('...', x - 8, C - 136, 40, INK, 'center', '#fff');
  once('bite', t > .95, () => { note(260, 0, .07, 'square', .07); note(190, .08, .07, 'square', .07); }); once('react', t > (go ? 1.9 : 1.7), () => !go && st >= 3 ? SND.pop() : SND.bad());
}

/* ── 기록과 결과 ── */
function record(f) { const { r, G } = f, k = r.s + '-' + G.kind, was = D.book[k], opened = open_(r.s + 1); f.fresh = !was; f.top = G.stars > D.best[r.s]; if (!was || G.stars > was.st) D.book[k] = { l: r.stack.slice(0, 14), st: G.stars, ice: r.ice }; D.best[r.s] = Math.max(D.best[r.s], G.stars); if (r.hard && G.stars === 5) { f.crown = !D.crown[r.s]; D.crown[r.s] = 1; f.party = f.crown && D.crown.every(Boolean); } D.fails[r.s] = G.stars < 3 ? D.fails[r.s] + 1 : 0; f.opened = r.s < 5 && !opened && open_(r.s + 1); save(); }
let timers = []; const later = (fn, ms) => timers.push(setTimeout(fn, ms)), stopTimers = () => { timers.forEach(clearTimeout); timers = []; };
function result() {
  if (mode !== 'taste') return; mode = 'result'; F.t = Math.max(F.t, tasteEnd()); const { r, G } = F, S = ST[r.s], n = S.need.length; stopTimers();
  $('stars').innerHTML = [0, 1, 2, 3, 4].map(i => `<i class="${i < G.stars ? 'on' : ''}" style="animation-delay:${.15 + i * .28}s">★</i>`).join(''); $('stars').setAttribute('aria-label', `별 ${G.stars}개`);
  for (let i = 0; i < G.stars; i++) later(() => { SND.star(i); buzz(15); }, 180 + i * 280);
  $('rname').textContent = G.name; $('rsay').textContent = G.stars || (G.junk && G.ing.length) ? `“${words(r.s, G, r)}”` : SAY[0]; $('rnew').hidden = !F.fresh && !F.crown; $('rnew').textContent = F.crown ? '👑 단골손님이 왕관을 줬어요!' : `메뉴판에 새로 올랐어요! ${Object.keys(D.book).length}/36`; $('rtip').hidden = !G.junk; $('bhard').hidden = D.best[r.s] < 5; $('bhard').textContent = `👑 단골손님 판 ${D.crown.filter(Boolean).length}/6`; $('bhard').className = r.s === 5 && G.stars === 5 && !D.crown.every(Boolean) ? 'go' : 'alt';
  $('why').innerHTML = [[`재료 ${G.n}/${n}`, G.mat ? '★'.repeat(G.mat) : '−'], [S.rule, G.stars && G.ok ? '★' : '−'], ['깨끗하게', G.stars && !G.junk ? '★' : '−']].map(([a, b]) => `<li><span>${a}</span><b>${b}</b></li>`).join('');
  const nx = r.s < 5 && open_(r.s + 1); $('bnext').hidden = !nx; $('bnext').textContent = nx ? `다음: ${ST[r.s + 1].food}` : ''; $('bnext').className = G.stars >= 3 ? 'go' : 'alt'; $('bagain').className = (nx && G.stars >= 3) || $('bhard').className === 'go' ? 'alt' : 'go';
  $('ropen').hidden = !(F.opened && G.stars < 3); show('result'); F.rt = F.t; F.top_ = $('result').offsetTop / K - 16;
  // 별이 다 찍히고 손이 0.45초 쉬어야 단추가 산다. 달리며 누르던 손이 다음 판을 눌러 버리지 않게
  $('result').classList.add('lock'); const ready = performance.now() + 480 + G.stars * 280, free = () => performance.now() > ready && performance.now() - lastDown > 450 ? $('result').classList.remove('lock') : later(free, 80); free();
}

/* ── 화면 ── */
function show(id) { for (const k of ['home', 'result', 'book', 'pause']) $(k).hidden = k !== id; $('bar').hidden = !(mode === 'run' && id !== 'pause'); }
const thumb = (c, w, h, fn) => { const r = 2, q = c.getContext('2d'); if (c.width !== w * r) { c.width = w * r; c.height = h * r; } q.setTransform(r, 0, 0, r, 0, 0); q.clearRect(0, 0, w, h); fn(q); };
let homeAt = -1e9, tick = 0;
function home() {
  stopTimers(); mode = 'home'; R = F = null; homeAt = performance.now(); show('home');
  $('who').innerHTML = WHO.map((w, i) => `<button data-c="${i}" aria-pressed="${i === D.c}"><canvas></canvas>${w.n}</button>`).join('');
  $('list').innerHTML = ST.map((s, i) => { const o = open_(i); return `<button data-s="${i}" ${o ? '' : 'disabled'}><canvas></canvas><span><b>${i + 1}. ${s.food}</b><small>${o ? s.tip : `${ST[i - 1].food}에서 별 3개를 받으면 열려요`}</small></span><em aria-label="별 ${D.best[i]}개">${o ? '★'.repeat(D.best[i]) + '<u>' + '★'.repeat(5 - D.best[i]) + '</u>' : '잠김'}</em></button>${D.best[i] === 5 ? `<button class="hard" data-s="${i}" data-h="1">${D.crown[i] ? '👑 왕관 받음! 또 달리기' : '👑 단골손님 판: 더 빨라요'}</button>` : ''}`; }).join('');
  document.querySelectorAll('#list canvas').forEach((c, i) => thumb(c, 64, 56, q => { q.translate(32, 48); q.scale(.3, .3); dish(q, i, ST[i].need, 1, { cover: 1, lit: 1 }); }));
  $('bbook').textContent = `내 메뉴판 ${Object.keys(D.book).length}/36`; $('bsound').textContent = D.sound ? '소리 켜짐' : '소리 꺼짐';
}
function drawHome() { tick++; document.querySelectorAll('#who canvas').forEach((c, i) => (i === D.c || tick % 8 === 1) && thumb(c, 76, 84, q => { q.translate(38, 80); q.scale(.72, .72); chef(q, i, { t: clock, pose: i === D.c ? 'cheer' : 'idle' }); })); }
function book() {
  mode = 'book'; show('book'); $('pages').innerHTML = ST.map((s, i) => `<h3>${s.food}</h3><div class="grid">${KINDS.map(k => { const e = D.book[i + '-' + k]; return `<div class="${e ? '' : 'no'}">${e ? `<canvas data-k="${i}-${k}"></canvas><b>${k === 'good' && D.crown[i] ? '👑 ' : ''}${MENU[i][k]}</b><em>${'★'.repeat(e.st) || '별 없음'}</em>` : `<p>?</p><b>${HINT[k]}</b>`}</div>`; }).join('')}</div>`).join('');
  document.querySelectorAll('#pages canvas').forEach(c => { const e = D.book[c.dataset.k]; thumb(c, 130, 104, q => { q.translate(65, 94); q.scale(.5, .5); dish(q, +c.dataset.k[0], e.l, 1, { t: .4, cover: 1, ice: e.ice }); }); });
}
const pause = () => { if (mode === 'run' && !paused) { paused = true; show('pause'); } };
// 뒤로 가기: 누르는 손짓 안에서만 기록을 쌓는다(손짓 없이 쌓으면 크롬이 건너뛰어 게임 밖으로 나간다). guard, play 두 칸이라 첫 뒤로는 멈춤, 둘째는 첫 화면이다
let backing = false; const deep = () => { if (!history.state) history.pushState('guard', ''); if (history.state === 'guard') history.pushState('play', ''); };
const shallow = () => { const n = history.state === 'play' ? 2 : history.state === 'guard' ? 1 : 0; if (n) { backing = true; history.go(-n); } };
const leave = () => { shallow(); home(); };
addEventListener('popstate', () => { if (backing) { backing = false; return; } if (mode === 'run' && !paused && history.state === 'guard') pause(); else if (mode !== 'home') leave(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
let lastDown = -1e9; document.addEventListener('pointerdown', () => { lastDown = performance.now(); wakeAudio(); }, true);
function tap() { if (mode === 'run' && !paused) jump(); else if (mode === 'cook' && F.t > (F.fresh ? F.dur - 2.5 : 1) && F.t < F.dur - .8) { F.t = F.dur - .8; } else if (mode === 'taste' && F.t > (F.G.junk || !F.G.stars ? 2.7 : 1.9)) result(); }
document.addEventListener('pointerdown', e => { if (e.target === cv || e.target === document.body || e.target === document.documentElement) { e.preventDefault(); tap(); } });
addEventListener('keydown', e => { if (e.code === 'Escape') { pause(); return; } if (e.target.closest && e.target.closest('button') && e.code !== 'ArrowUp') return; if (e.repeat || !/^(Space|ArrowUp|Enter)$/.test(e.code) || !['run', 'cook', 'taste'].includes(mode) || paused) return; e.preventDefault(); wakeAudio(); tap(); });
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled || b.closest('.lock') || (b.closest('#home') && performance.now() - homeAt < 400)) return; b.blur();   // 두 번 톡 눌러 밑의 단추까지 눌리지 않게
  const d = b.dataset;
  if (d.c) { D.c = +d.c; save(); document.querySelectorAll('#who button').forEach((x, i) => x.setAttribute('aria-pressed', i === D.c)); note(660, 0, .1); }
  else if (d.s) start(+d.s, d.h);
  else ({ broom: toRoom, bbook: () => { if (!history.state) history.pushState('guard', ''); book(); }, bsound: () => { D.sound = !D.sound; save(); $('bsound').textContent = D.sound ? '소리 켜짐' : '소리 꺼짐'; note(660); }, bback: leave, bhome: leave, bquit: leave, bpause: pause, bresume: () => { deep(); paused = false; show(''); }, bnext: () => { stopTimers(); start(R.s + 1); }, bagain: () => { stopTimers(); start(R.s, R.hard); }, bhard: () => { stopTimers(); start(R.s, true); } })[b.id]?.();
});
function frame(dt) {
  clock += dt; if (mode === 'home') { drawHome(); return; } if (mode === 'book') return;
  if (mode === 'run') { if (!paused) for (let n = Math.ceil(dt / .012), i = 0; i < n && mode === 'run'; i++) step(R, dt / n); if (mode === 'run') drawRun(); }
  else { F.t += dt; if (mode === 'cook') { drawCook(); if (F.t >= F.dur) { mode = 'taste'; F.t = 0; F.cue = {}; } } else { drawTaste(); if (mode === 'taste' && F.t > tasteEnd()) result(); } }
}
let prev = 0; const loop = now => { const dt = clamp((now - prev) / 1000, 0, .05); prev = now; try { frame(dt); } catch (e) { console.error(e); } requestAnimationFrame(loop); };
shallow();   // 새로고침으로 남은 칸을 물린다
size(); home(); requestAnimationFrame(loop);
// 저장은 버스 게임방(../sw.js)이 맡는다. 옛 주소(/sandwich/)로 저장한 폰에서도 게임방을 가리키게 한다
const ROOM = location.pathname.startsWith('/sandwich/') ? '/offline/' : '../', tell = t => { $('off').textContent = t; };
const toRoom = () => { const n = window.navigation, was = n && n.currentEntry && n.entries()[n.currentEntry.index - 1]; if (was && /\/offline\/(index\.html)?$/.test(new URL(was.url).pathname)) history.back(); else location.replace(ROOM + (location.protocol === 'file:' ? 'index.html' : '')); };
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) (async () => {
  tell('인터넷 없이 열 수 있게 저장하는 중...');
  const r = await navigator.serviceWorker.register(ROOM + 'sw.js'), w = r.installing || r.waiting;
  if (!r.active && w) await new Promise((ok, no) => { const see = () => w.state === 'activated' ? ok() : w.state === 'redundant' && no(Error('저장 실패')); w.addEventListener('statechange', see); see(); });
  if (!(await caches.match(ROOM + 'sandwich/')) && !(await new Promise(v => { const m = new MessageChannel(); m.port1.onmessage = e => v(e.data); setTimeout(v, 40000); r.active ? r.active.postMessage('sandwich', [m.port2]) : v(); }))) throw Error('저장 실패');
  tell('저장 끝! 이제 인터넷 없이도 열려요.');
})().catch(() => tell('이 폰에 저장하지 못했어요. 인터넷이 있을 때 다시 열어 주세요.'));
