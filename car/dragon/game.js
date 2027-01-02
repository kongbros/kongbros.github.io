// 「쉿! 용 깬다」: 꾹 눌러 금화를 쌓고 용이 눈 뜨기 전에 뗀다. 규칙·셈·화면은 docs/design3.md 3절, 뼈대는 docs/quiet-api.md.
// 깨는 때 T는 밤을 시작할 때 메모리(N)에만 둔다(DOM·저장에 없다). 셈은 프레임이 아니라 실제 시각(performance.now, 손가락 이벤트의 timeStamp)으로 한다.
// 그래서 프레임이 밀려도 먼저 뗀 사람이 손해 보지 않는다. 밤 동안에는 render()를 부르지 않고 숫자·용·금화만 고친다.
const $ = id => document.getElementById(id);
const dragonOf = n => DRAGONS.find(d => d.id === G.dr[n]);
const cur = () => G.seat === 'aisle' ? sides(0)[(G.order + G.turn) % 2] : who.map((_, i) => i);      // 이번 편(사람 번호들)
const frontSide = () => sides(0)[G.order % 2];
const unit = () => (rnd(1e9) + 0.5) / 1e9;                                                            // 0~1 사이 고른 수
const rollT = (d, n = 0) => Math.min(d.cap, (n && d.later || d.t0) + d.m * -Math.log(unit()));                                    // 3-3: t0 + m × (−ln U), 가장 늦어도 cap
const nm = (s, name) => fill(s.replace(/\{이름\}\{(.)\}/g, '{이름$1}'), { 이름: esc(name) });            // 자료의 {이름}{은}을 조사로 채운다

// 조짐: real의 확률로 T−lead초부터 떨림. 가짜는 1초에 fake번꼴로 0.6초, T−1.2초 뒤로는 없다
function planSigns(d, T) {
  const fakes = []; for (let t = -Math.log(unit()) / d.fake; t < T - 1.2; t += -Math.log(unit()) / d.fake) fakes.push([t, t + 0.6]);
  return { real: unit() < d.real, fakes };
}
const eyeAt = (N0, t) => N0.signs.real && t >= N0.T - N0.d.lead || N0.signs.fakes.some(([a, b]) => t >= a && t < b) ? 1 : 0;
const planGem = d => d.gem && unit() < d.gem.chance ? { at: d.gem.at[0] + unit() * (d.gem.at[1] - d.gem.at[0]), fall: d.gem.fall, worth: d.gem.worth } : null;

// ---- 그림
const FP = '<svg class="fp" viewBox="0 0 48 48" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round"><path d="M9 32q0-18 15-18t15 18"/><path d="M15 36q-1-14 9-14t9 14"/><path d="M21 40q-1-8 3-8t3 8"/><path d="M24 46v-8"/></g></svg>';
const signSvg = d => dragonSvg(d, 1).replace('</svg>', '<circle class="halo" cx="100" cy="142" r="20" fill="none" stroke="#ffe9a0" stroke-width="4"/><path class="glint" d="M72 124l-8-8M128 124l8-8M100 112v-12" stroke="#ffe9a0" stroke-width="4" stroke-linecap="round"/></svg>');
const COINI = COIN.replace('<svg ', '<svg class="coin" ');
const moons = () => [0, 1, 2].map(i => `<i class="${i === G.n ? 'now' : ''}">${i < G.n ? '●' : i === 2 ? '◆' : '○'}</i>`).join('');
const padHtml = i => `<div class="pad" data-p="${i}" style="--c:${COLORS[i % COLORS.length]}"><b class="nm">${esc(who[i])}</b>${FP}<span class="num">${PAD.idle}</span><small class="bag">${COINI}<b>${G.bag[i]}</b></small></div>`;

const padsCls = n => `pads p${n}${G.n === 2 ? ' gems' : ''}`;       // 마지막 밤은 더미도 숫자도 보석 색, 더미 옆에 💎×2

// ---- 글. 한 화면에 한 줄(결과 한 줄 + 다음 한 줄)
function mainLine() {
  if (G.n > 0) return esc(G.last);
  return G.turn === 1 ? fill(LINE.turn, { 편: esc(team(cur())) }) : LINE.rule;
}
function subLine() {
  if (G.n > 0) return G.n === 2 ? LINE.last : LINE.next;
  const n = G.turn === 1 ? Math.max(...frontSide().map(i => G.bag[i])) : 0; return n > 0 ? fill(LINE.beat, { n }) : '';
}
function setLine() {
  if (!alive()) return; const all = N.down.size >= N.n, some = N.down.size > 0 && N.phase === 'ready' && !all;
  $('line').innerHTML = some ? LINE.wait : mainLine(); $('sub').innerHTML = some ? '' : subLine();
}

// ---- 화면
const V = {
  den() {
    const S = cur(), d = dragonOf(G.n), front = G.turn === 1 && G.n === 0;
    return `<div class="top"><span class="moons" id="moons">${moons()}</span><button data-a="help">도움</button></div>${front ? handTo(S) : ''}
      ${front ? `<div class="front">${frontSide().map(i => `<span style="--c:${COLORS[i % COLORS.length]}">${esc(who[i])} ${COINI}<b>${G.bag[i]}</b></span>`).join('')}</div>` : ''}
      <div class="cave${G.n === 2 ? ' gems' : ''}" id="cave"><div id="dragon">${dragonSvg(d)}</div><div class="gem" id="gem">${GEM}</div></div>
      <p class="line" id="line">${mainLine()}</p><p class="sub" id="sub">${subLine()}</p>
      <div class="${padsCls(S.length)}" id="pads">${S.map(padHtml).join('')}</div><canvas id="fx"></canvas><div id="gust"><i></i><i></i><i></i></div>`;
  },
  end() {
    const rows = G.bag.map((b, i) => [i, b]).sort((a, b) => b[1] - a[1]).map(([i, b]) => [`<span class="sw" style="background:${COLORS[i % COLORS.length]}"></span>${esc(who[i])}`, `${COINI}${b}`]);
    const head = G.mx === 0 ? END.zero : G.top.length > 1 ? END.tie : fill(END.win, { 이름: esc(who[G.top[0]]), n: G.mx });
    return `<div class="top"><span class="moons">●●●</span><button data-a="help">도움</button></div>${G.show ? handTo(frontSide()) : ''}
      <div class="mini">${dragonSvg(DRAGONS.find(d => d.id === G.dr[2]))}</div>
      ${resultScreen({ head, big: MEDALS[G.k], rows })}
      ${G.lose ? `<p class="lose">${nm(G.lose[1], who[G.lose[0]])}</p>` : ''}<p class="best">${fill(END.best, { n: G.best })}</p>
      ${G.show ? btn('show', '돌려받았어요', { c: 'go push' }) : btn('again', END.again, { c: 'go push' }) + btn('other', END.other, { c: 'alt' }) + (G.seat === 'aisle' ? btn('show', END.show, { c: 'alt' }) : '')}`;
  },
};
const A = {
  again() { begin(G.ch); },
  other() { finish(); BASE.home(); },
  show() { G.show = !G.show; save('game', G); render(); },
};
const SHUT = '', secret = () => '', hasSecret = () => false, canRedo = () => G.at === 'den' || G.at === 'end', ruleText = () => '';

function begin(ch) {
  const d = DRAGONS[ch];
  G = { ...crewNow(), ch, n: 0, bag: who.map(() => 0), turn: 0, order: first(), last: '', hist: [], busts: 0, alone: 0, show: 0, dr: [0, 1, 2].map(() => d.mix ? d.mix[rnd(d.mix.length)] : d.id) };
  go('den');
}
function redo() { G = { ...G, ...crewNow(), n: 0, bag: who.map(() => 0), turn: 0, order: first(), last: '', hist: [], busts: 0, alone: 0, show: 0, scored: 0, lose: null }; go('den'); }

// 판이 끝나는 순간: 이긴 사람·도장·우리 기록·진 사람 하나
function score() {
  const mx = Math.max(...G.bag), top = G.bag.flatMap((b, i) => b === mx ? [i] : []), low = Math.min(...G.bag), losers = G.bag.flatMap((b, i) => b === low && b < mx ? [i] : []);
  const best = load('best', {}), id = DRAGONS[G.ch].id; if (mx > (best[id] || 0)) { best[id] = mx; save('best', best); }
  const k = mx >= MEDAL_AT[0] ? 0 : mx >= MEDAL_AT[1] ? 1 : 2;
  Object.assign(G, { mx, top, k, best: best[id] || 0, scored: 1, lose: losers.length ? [losers[rnd(losers.length)], pool('dlose', END.lose)] : null }); medal(G.ch, k);
}

// ---- 밤 한 번의 메모리. 다시 그리면 사라진다(같은 밤의 준비로 돌아간다)
let N = null;
const alive = () => !!N && !N.dead && N.board.isConnected;
const evT = e => { const t = e.timeStamp, now = performance.now(); return t > 0 && t <= now + 5 && t >= (N.t0 || 0) - 1000 ? t : now; };      // 손가락이 실제로 뗀 시각
const holding = pi => [...N.down.values()].includes(pi);
const vibe = () => navigator.vibrate?.(15);
const later = (f, ms) => N.timers.push(setTimeout(() => alive() && f(), ms));

function mount(at) {
  if (N) { N.dead = true; N.timers.forEach(clearTimeout); } N = null;
  if (at !== 'den') return;
  const board = $('pads'), cv = $('fx'), dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
  N = { board, ctx, n: cur().length, phase: 'ready', down: new Map(), timers: [], dead: false, fx: [], t0: 0 };
  if (!seen.includes('held')) N.hands = [...board.children].map(el => handShow(el, [[[72, 36], [72, 36]]]));      // 처음 하는 폰: 자리마다 꾹 누르는 손
  board.addEventListener('pointerdown', down);
  board.addEventListener('pointerup', up);
  board.addEventListener('pointercancel', cancel);
  board.addEventListener('lostpointercapture', up);       // 끌림이 풀려도 손가락이 떨어진 것으로(챙긴 것, 3-9)
}
{
  // 화면이 가려지거나 창이 빠지면 그 밤은 없던 일이다(쥔 것은 버리고 자루는 그대로, 같은 밤을 새 T로 다시)
  const lose = () => { if (alive() && N.phase === 'night') { N.dead = true; N.timers.forEach(clearTimeout); halt(); render(); } };
  document.addEventListener('visibilitychange', () => document.hidden && lose()); addEventListener('blur', lose); addEventListener('pagehide', lose);
}
const cancel = e => { if (!alive() || !N.down.has(e.pointerId)) return; if (N.phase === 'night') { N.dead = true; N.timers.forEach(clearTimeout); halt(); render(); } else up(e); };

function down(e) {
  const el = e.target.closest?.('.pad'); if (!alive() || !el) return; e.preventDefault();
  const pi = +el.dataset.p;
  if (N.phase === 'after') { if (N.final) return; prep(); }         // 지난 밤의 결과 화면에서 곧바로 다음 밤의 준비로
  if (N.phase === 'night') return resume(pi, e);
  if (N.phase !== 'ready' || holding(pi)) return;                  // 밤 도중에 새로 댄 손가락, 한 자리의 둘째 손가락은 세지 않는다
  try { el.setPointerCapture(e.pointerId); } catch {}
  N.down.set(e.pointerId, pi); el.classList.add('down'); el.querySelector('.num').textContent = PAD.wait; setLine();
  if (N.down.size >= N.n) { clearTimeout(N.timer); N.timer = setTimeout(() => alive() && start(), 300); N.timers.push(N.timer); }
}
function up(e) {
  if (!alive()) return; const pi = N.down.get(e.pointerId); if (pi == null) return; N.down.delete(e.pointerId);
  if (N.phase === 'ready') { clearTimeout(N.timer); const el = N.board.querySelector(`[data-p="${pi}"]`); el.classList.remove('down'); el.querySelector('.num').textContent = PAD.idle; setLine(); }
  else if (N.phase === 'night' || N.phase === 'woke') release(pi, evT(e));
}
function prep() {       // 결과 화면 그대로 다음 밤의 준비로(손가락이 닿은 자리를 다시 그리지 않는다)
  N.phase = 'ready'; N.P = null; N.board.className = padsCls(N.n); $('cave').className = G.n === 2 ? 'cave gems' : 'cave'; $('gust').className = ''; const d = dragonOf(G.n);
  $('moons').innerHTML = moons(); $('dragon').className = ''; $('dragon').innerHTML = dragonSvg(d); $('gem').className = 'gem';
  for (const el of N.board.children) { el.className = 'pad'; el.querySelector('.num').textContent = PAD.idle; el.querySelector('.bag b').textContent = G.bag[+el.dataset.p]; }
  setLine();
}

// ---- 밤
function start() {
  if (!alive() || N.phase !== 'ready' || N.down.size < N.n) return;
  const d = dragonOf(G.n), now = performance.now(), T = rollT(d, G.n), solo = N.n === 1; N.hands?.forEach(off => off()); N.hands = null; learn(['held']);
  Object.assign(N, { phase: 'night', d, T, t0: now, wakeAt: now + T * 1000, solo, alone: 0, eye: 0, gemNight: G.n === 2, signs: planSigns(d, T), gem: planGem(d) });
  N.P = [...N.board.children].map(el => ({ i: +el.dataset.p, el, num: el.querySelector('.num'), acc: HANDFUL, since: now, rate: d.rate * (solo ? SOLO : 1), items: 0, bonus: 0, shown: -1, out: 0, bust: 0, val: 0 }));
  N.board.classList.add('night'); for (const p of N.P) p.num.textContent = 0;
  $('line').innerHTML = ''; $('sub').innerHTML = ''; $('dragon').className = 'night'; N.stop = play(step);
}
const accAt = (p, t) => p.acc + p.rate * Math.max(0, t - p.since) / 1000;
const worth = p => p.items * NIGHTS[G.n] + p.bonus;

function step() {
  if (!alive()) return false; const now = performance.now();
  if (N.phase === 'night') {
    if (now >= N.wakeAt && N.P.some(p => !p.out)) wake();
    else {
      const t = (now - N.t0) / 1000;
      for (const p of N.P) if (!p.out) {
        const items = Math.floor(accAt(p, now)); if (items > p.items) { for (let k = 0; k < Math.min(3, items - p.items); k++) coin(p); p.items = items; }
        const v = worth(p); if (v !== p.shown) { p.shown = v; p.num.textContent = v; }
      }
      const eye = eyeAt(N, t); if (eye !== N.eye) { N.eye = eye; $('dragon').innerHTML = eye ? signSvg(N.d) : dragonSvg(N.d); }
      const g = N.gem;
      if (g && !g.shown && t >= g.at) { g.shown = 1; const el = $('gem'); el.style.animationDuration = g.fall + 's'; el.style.setProperty('--h', $('cave').clientHeight * 0.62 + 'px'); el.className = 'gem drop'; }
      if (g && !g.done && t >= g.at + g.fall) { g.done = 1; $('gem').className = 'gem'; for (const p of N.P) if (!p.out) { p.bonus += g.worth; p.el.classList.add('gemhit'); later(() => p.el.classList.remove('gemhit'), 600); } vibe(); }
    }
  }
  fxDraw(now); return N.phase === 'night' || N.phase === 'woke' || N.fx.length > 0;
}
function wake() {       // 용이 깼다: 모습은 바로, 셈은 0.15초 뒤(그 사이에 온 “깨기 전에 뗀” 손가락 이벤트를 받아 준다)
  N.phase = 'woke'; $('dragon').className = 'woke'; $('dragon').innerHTML = dragonSvg(N.d, 2); $('cave').classList.add('shake'); $('gust').className = 'on'; vibe();
  N.board.classList.add('gusted'); later(settle, 150);
}
function settle() {
  for (const p of N.P) if (!p.out) {
    p.bust = 1; p.el.classList.remove('alone'); p.el.classList.add('bust'); p.num.textContent = PAD.bust; fly(p, p.shown, 'blow'); G.busts++;
    const r = p.el.getBoundingClientRect(); for (let k = 0; k < Math.min(16, p.items + 4); k++) N.fx.push({ kind: 'blow', x: r.left + r.width / 2, y: r.top + r.height / 2, vx: -240 - rnd(420), vy: rnd(300) - 200, t: performance.now(), life: 1.3, spin: 4 + rnd(8), big: p.el.classList.contains('alone') });
  }
  N.P.some(p => p.bust) ? end('woke') : end('safe', 0);          // 깨는 순간 다들 뗐으면 아무도 안 들켰다
}
function release(pi, ts) {
  const p = N.P.find(q => q.i === pi); if (!p || p.out || p.bust || ts >= N.wakeAt) return;     // 용이 깬 뒤에 뗀 것은 늦었다
  p.items = Math.floor(accAt(p, ts)); p.val = worth(p); p.out = 1; p.el.classList.add('out'); p.num.textContent = PAD.out; p.el.querySelector('.bag b').textContent = G.bag[p.i] + p.val; fly(p, p.val, 'up');
  fatten(ts); if (N.phase !== 'night') return;
  p.tm = setTimeout(() => { p.tm = 0; if (alive() && N.phase === 'night' && N.P.every(q => q.out && !q.tm)) end('safe', (N.wakeAt - ts) / 1000); }, BOUNCE); N.timers.push(p.tm);
}
// 혼자 남은 사람은 그때부터 ALONE배, 금화가 굵어진다. 튄 손가락이 돌아와 혼자가 아니게 되면 되돌린다
function fatten(ts) {
  const rem = N.P.filter(q => !q.out), q = rem.length === 1 && N.P.length > 1 ? rem[0] : null, was = N.P.find(x => x.fat); if (!rem.length || q === was) return;
  const turn = (x, on) => { x.acc = accAt(x, ts); x.since = Math.max(ts, x.since); x.rate *= on ? ALONE : 1 / ALONE; x.fat = on; x.el.classList.toggle('alone', on); };
  if (was) turn(was, false); if (q) turn(q, true); N.alone = q ? 1 : 0;
  if (q && !G.alone) { G.alone = N.said = 1; $('line').innerHTML = LINE.alone; } else if (!q && N.said) { G.alone = N.said = 0; $('line').innerHTML = ''; }
}
function resume(pi, e) {       // BOUNCE 안에 같은 자리로 돌아온 손가락: 안 뗀 것으로 잇는다
  const p = N.P.find(q => q.i === pi), now = evT(e); if (!p || !p.out || !p.tm || now >= N.wakeAt) return;
  clearTimeout(p.tm); p.tm = 0; p.out = 0; p.shown = -1; p.el.classList.remove('out'); p.el.querySelectorAll('.fly').forEach(f => f.remove()); p.el.querySelector('.bag b').textContent = G.bag[pi];
  try { p.el.setPointerCapture(e.pointerId); } catch {} N.down.set(e.pointerId, pi); fatten(now);
}
function fly(p, v, how) { const s = document.createElement('span'); s.className = 'fly ' + how; s.textContent = v; s.onanimationend = () => s.remove(); p.el.append(s); }

function end(kind, remain) {       // 한 밤이 끝났다. 결과는 그 화면에 그대로 두고 자루만 더한다
  N.phase = 'after'; N.down.clear();
  const gains = N.P.map(p => p.out ? p.val : 0);
  N.P.forEach((p, k) => { G.bag[p.i] += gains[k]; }); G.hist.push(N.P.map((p, k) => [p.i, gains[k]]));
  G.last = kind === 'woke' ? pool('dwoke', LINE.woke) : remain < 0.5 ? LINE.close : remain > 4 ? LINE.far : fill(LINE.safe, { s: remain.toFixed(1) });
  G.n++; N.final = 0;
  if (G.n >= 3) {
    N.final = 1; if (G.seat === 'aisle' && G.turn === 0) { G.turn = 1; G.n = 0; } else { G.at = 'end'; score(); }
    $('moons').innerHTML = '<i>●</i><i>●</i><i>●</i>'; $('line').innerHTML = esc(G.last); $('sub').innerHTML = '';
    later(() => { go(G.at); last = performance.now() + 700; }, 1800);      // 자리를 두드리던 손가락이 막 나타난 단추를 누르지 않게
  } else { $('moons').innerHTML = moons(); setLine(); }
  save('game', G);
}

// ---- 금화 그림(캔버스). 쥔 동안 용 밑의 금화 더미에서 자리로 굴러오고, 들키면 콧김에 날아간다
const pile = () => { const r = $('dragon').getBoundingClientRect(), s = Math.min(r.width / 344, r.height / 230); return [r.left + r.width / 2 + (160 + 24 - 172) * s, r.top + r.height / 2 + (188 - 115) * s]; };
function coin(p) {
  const [x, y] = pile(), r = p.el.getBoundingClientRect(); N.fx.push({ kind: 'roll', x: x + rnd(60) - 30, y, tx: r.left + r.width / 2, ty: r.top + r.height / 2, t: performance.now(), life: 0.5, spin: 6, big: p.el.classList.contains('alone') });
}
function drawCoin(c, x, y, r, a, gem) {
  c.save(); c.translate(x, y);
  if (gem) { c.rotate(Math.sin(a) * .5); c.fillStyle = '#8fd8ee'; c.strokeStyle = '#3b8396'; c.lineWidth = 2; c.beginPath(); c.moveTo(-r, -r * .3); c.lineTo(-r * .55, -r); c.lineTo(r * .55, -r); c.lineTo(r, -r * .3); c.lineTo(0, r); c.closePath(); c.fill(); c.stroke(); }
  else { c.scale(Math.max(.25, Math.abs(Math.cos(a))), 1); c.fillStyle = '#f3d36b'; c.strokeStyle = '#b8841f'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(0, -r * .5); c.lineTo(0, r * .5); c.stroke(); }
  c.restore();
}
function fxDraw(now) {
  const c = N.ctx; c.clearRect(0, 0, innerWidth, innerHeight);
  N.fx = N.fx.filter(f => {
    const a = (now - f.t) / 1000; if (a >= f.life) return false; const r = f.big ? 11 : 7;
    if (f.kind === 'roll') { const u = a / f.life; drawCoin(c, f.x + (f.tx - f.x) * u, f.y + (f.ty - f.y) * u - Math.sin(Math.PI * u) * 34, r, a * f.spin * 3, N.gemNight); }
    else drawCoin(c, f.x + f.vx * a, f.y + f.vy * a + 620 * a * a, r, a * f.spin * 3, N.gemNight);
    return true;
  });
}

// ---- 첫 화면: 자는 용을 콕 누르면 한쪽 눈을 떴다 감는다
const toy = () => `<div id="dz">${dragonSvg(DRAGONS[0])}</div>`;
function toyOn(el) {
  const z = el.firstElementChild;
  z.onpointerdown = () => { z.innerHTML = signSvg(DRAGONS[0]); clearTimeout(z.t); z.t = setTimeout(() => { z.innerHTML = dragonSvg(DRAGONS[0]); }, 600); };
}

const GAME = { quiet: 1, pickWord: '용', title: TITLE, art: '', unit: '판', chUnit: '번', chapters: DRAGONS.map(({ pic, name, go }) => ({ pic, name, go })), medals: MEDALS, taken: [], min: 2, toy, toyOn, mount };
boot();
