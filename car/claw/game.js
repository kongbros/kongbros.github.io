const TEN0 = .85;      // 줄의 당김이 이만큼을 넘으면 떨리기 시작한다(놓치는 기준은 RIG.TAUT)
const WAVE_T = 4, HELP_T = 7;      // 진짜 판에서 이만큼(초) 아무것도 못 잡으면: 바닥의 인형이 부른다, 화살표가 돌아온다
const WAVE = ['여기예요!', '나 좀 뽑아 줘요', '집게야, 내려와', '심심해요'];
const $ = id => document.getElementById(id), one = l => l[rnd(l.length)], F = fill, boothOf = id => BOOTHS.find(b => b.id === id);
const GAME = { quiet: 1, pickWord: '뽑기', title: TITLE, art: '', unit: '판', chUnit: '번', chapters: BOOTHS.map(({ pic, name, go }) => ({ pic, name, go })), medals: MEDALS, taken: [], min: 1, toy: () => '<svg id="st" class="toyst" viewBox="40 36 280 340"></svg>', toyOn: el => startRig(el.firstElementChild, { b: boothOf('home'), demo: 1 }), mount };
const SHUT = '', secret = () => '', hasSecret = () => false, canRedo = () => G.at === 'play', ruleText = () => '';
// 한 판 = 한 짝 또는 여러 짝이 차례로. runs: [[왼쪽 사람, 오른쪽 사람], …]. 혼자인 편은 둘 다 제 번호(두 손으로)
function begin(ch) {
  const b = BOOTHS[ch], n = who.length, near = seatNow() === 'near', r = load('r', 0); save('r', r + 1); const s = sides(r), f = load('f', 0);      // f: 지난 판에 폰을 마지막으로 든 편. 그 편이 먼저 한다
  G = { ...crewNow(), names: who.join(), ch, b: b.mix ? one(b.mix) : b.id, turn: 0, res: [], runs: n < 3 ? [[0, n - 1]] : n === 3 && near ? PAIRS3 : [s[f], s[1 - f]].map(a => [a[0], a[a.length - 1]]) }; if (n > 2 && !(n === 3 && near)) save('f', 1 - f); run();
}
const secs = () => G.runs.length === 3 ? ROUND_T3 : ROUND_T, duel = () => G.runs.length === 2, sum = r => r.a + r.b, par = k => Math.round(boothOf(G.b).par[k] * secs() / 60), kindOf = n => n >= par(0) ? 0 : n >= par(1) ? 1 : 2;
const pair = r => r[0] === r[1] ? who[r[0]] : team(r), run = () => { Object.assign(G, { t: secs(), pts: [0, 0], slip: 0, gold: 0, floor: null, got: [[], []] }); go('play'); }, redo = () => G.names === who.join() ? run() : begin(G.ch);
const pullers = () => G.runs[G.turn], learning = () => pullers().some(i => !load('pulled', []).includes(who[i]));      // 사람마다 한 번은 연습한다(통로 건너편도)
const baskets = r => `<svg viewBox="0 196 360 84">${BASKETS}${[0, 1].map(k => r.got[k].slice(-9).map((kind, j) => `<g transform="translate(${(k ? 276 : 0) + 14 + j % 5 * 14} ${j < 5 ? 200 : 188}) scale(.5)">${plushG(kind, kind === 'gold' ? '' : PULLERS[k], 2)}</g>`).join('')).join('')}${BASKETS}<text x="180" y="250" text-anchor="middle" font-size="30" font-weight="900" fill="#f6ead8">${r.a} · ${r.b}</text></svg>`;
// 끝 화면의 자랑: 뽑은 인형이 모두 신나서 줄지어 선다(왼쪽 바구니 것부터. 목도리는 넣은 바구니 색). 많으면 rows줄 안에 들게 줄인다
const shelf = (r, rows = 3) => {
  const all = r.got.flatMap((l, k) => l.map(kind => [kind, k])), n = all.length, per = Math.max(8, Math.ceil(n / rows)), s = Math.min(1, 8.8 / per), h = 58 * s, R = Math.ceil(n / per);
  return n ? `<svg class="shelf" viewBox="0 0 360 ${Math.round(R * h + 2)}" style="max-height:min(${Math.round(R * h + 2)}px, ${rows < 3 ? 13 : 30}vh)">${all.map(([kind, k], i) => { const row = i / per | 0, m = row === R - 1 ? n - row * per : per; return `<g class="pl" style="--i:${i}" transform="translate(${(180 + (i % per - (m - 1) / 2) * 40 * s).toFixed(1)} ${(row * h + 14 * s).toFixed(1)}) scale(${s.toFixed(2)})"><g>${plushG(kind, kind === 'gold' ? '' : PULLERS[k], 2)}</g></g>`; }).join('')}</svg>` : '';
};
const V = {
  play: () => `<div class="ctop"><b id="tm"></b><i id="bar"><u></u></i><span id="pt"></span>${who.length === 2 ? '<button data-a="flip" id="flip" data-now>↔ 자리</button>' : ''}<button data-a="help">도움</button></div><div class="cw"><svg id="st" viewBox="0 0 360 580"></svg><p id="msg"></p></div>`,
  mid() { const r = G.res[G.res.length - 1], nx = G.runs[G.turn + 1], o = { 편: pair(nx), n: secs() }; return `${top_(boothOf(G.b).name)}<h2 class="center">${esc(pair(pullers()))} ${sum(r)}점</h2>${baskets(r)}<p class="center">${esc(F(LINE.turn, o))}</p>${duel() ? `<p class="center soft">${F(LINE.beat, { n: sum(r) })}</p>` : ''}${duel() ? handTo(nx) : ''}${btn('nextrun', duel() && G.seat === 'aisle' ? BTN.got : BTN.next, { c: 'go push' })}`; },
  end() {
    const R = G.res, top = R.reduce((a, r, i) => sum(r) > sum(R[a]) ? i : a, 0), r = R[top], n = sum(r), d = Math.abs(r.a - r.b), b = boothOf(G.b), free = !b.match && who.length > 1 && !duel(), big = duel() ? sum(R[0]) === sum(R[1]) ? F(END.tie, { a: n, b: n }) : F(END.duel, { 편: pair(G.runs[top]), a: n, b: sum(R[1 - top]) }) : R.length === 3 ? F(END.pair, { 편: pair(G.runs[top]), n }) : who.length === 1 ? F(END.solo, { n }) : F(END.sum, { n });
    return `${top_(b.name)}<h1 class="win-head${big.length > 14 ? ' long' : ''}">${esc(big)}</h1>${stamp(MEDALS[kindOf(n)])}${R.map((x, i) => `${R.length > 1 ? `<p class="center soft one">${esc(pair(G.runs[i]))} ${sum(x)}점</p>` : ''}${R.length < 3 || i === top ? shelf(x, R.length > 1 ? 2 : 3) : ''}`).join('')}
      <p class="center">${n === 0 ? END.zero : free ? esc(F(d === 0 ? END.same : d < 3 ? END.near : END.far, { a: Math.max(r.a, r.b), b: Math.min(r.a, r.b), 많: who[G.runs[top][r.a > r.b ? 0 : 1]] })) : r.slip > 5 && r.slip > r.got[0].length + r.got[1].length ? F(END.fight, { n: r.slip }) : ''}</p><p class="center soft">${G.fresh ? END.fresh + ' ' : ''}${F(END.best, { n: G.best })}</p>${btn('again', BTN.again, { c: 'go push' })}${btn('other', BTN.other, { c: 'alt' })}`;
  },
};
// 둘이 앉은 자리가 반대일 때: 이름과 줄을 맞바꾼다(시작 전에만). 바닥의 인형은 그대로 둔다
function flip() {
  const on = roster.flatMap((p, i) => p.on ? [i] : []); if (on.length !== 2 || !N.K.canFlip()) return;
  [roster[on[0]], roster[on[1]]] = [roster[on[1]], roster[on[0]]]; syncWho(); Object.assign(G, crewNow(), { names: who.join(), floor: N.S.dolls.filter(d => d.on).map(({ x, c, kind, pt, heavy }) => ({ x, c, kind, pt, heavy })) }); save('game', G); render();
}
const A = { flip, nextrun() { G.turn++; run(); }, again: () => begin(G.ch), other() { finish(); BASE.home(); } };
function timeUp() {
  G.res.push({ a: G.pts[0], b: G.pts[1], slip: G.slip, got: G.got }); if (G.turn + 1 < G.runs.length) return go('mid');
  const n = Math.max(...G.res.map(sum)), key = G.b + secs(), best = load('best', {}), fresh = n > (best[key] || 0); if (fresh) { best[key] = n; save('best', best); } medal(G.ch, kindOf(n)); go('end', { best: best[key] || 0, fresh: fresh && n > 0 });
}
// 폰이 길면 기계는 그대로 두고 줄 칸만 화면 아래까지 늘인다(viewBox 높이 H). 글 줄도 같은 비율로 옮긴다
function fitH(el) {
  const inset = parseFloat(getComputedStyle(el.parentNode).paddingBottom) || 0, H = Math.round(Math.min(800, Math.max(540, (innerHeight - 44 - inset) * 360 / (el.clientWidth || 360))));
  el.setAttribute('viewBox', `0 0 360 ${H}`); Object.assign($('msg').style, { top: 364 / H * 100 + '%', height: 46 / H * 100 + '%' }); return H;
}
function mount(at) {
  if (at !== 'play') return; if (G.t <= 0) return void setTimeout(() => G.at === 'play' && G.t <= 0 && timeUp(), 0);      // “끝!” 사이에 도움을 열었거나 새로 고쳤으면 멈춘 판으로 돌아가지 않고 바로 끝낸다
  startRig($('st'), { b: boothOf(G.b), lesson: learning(), H: fitH($('st')) });
}
// ---- 기계 하나를 돌린다. o: { b, demo: 첫 화면 장난감, lesson: 연습 }
// 줄 옆 이름. 넉 자가 넘으면 두 줄(폭 76 안에 들어가게)
const nameG = (t, x, c) => { const h = Math.ceil(t.length / 2), a = t.length > 4 ? [t.slice(0, h), t.slice(h)] : [t]; return `<text text-anchor="middle" font-size="16" font-weight="700" fill="${c}">${a.map((s, i) => `<tspan x="${x}" y="${440 + i * 18}">${esc(s)}</tspan>`).join('')}</text>`; };
function startRig(el, o) {
  const b = o.b, dolls = !o.demo && G.floor || []; for (const x of SPOTS) if (!dolls.some(d => d.x === x)) dolls.push(newPlush(b, x, dolls, Math.random)); dolls.forEach(d => { d.on = 1; });
  el.innerHTML = `${BOOTH_BG}<g id="floor"></g><g id="aim"></g><g id="lines" stroke="#ffe7a8" stroke-width="3" fill="none"><path/><path/></g>${PULLEYS}<g id="claw"><g id="held" transform="translate(0 16)"></g><g id="cg"></g></g><g id="fly"></g>${b.dark && !o.demo ? DARK_G + '<g id="eyes"></g>' : ''}${BASKETS}<g id="rp"></g><g id="ar"></g><g id="pp"></g><g id="bub"></g>`;
  const q = s => el.querySelector(s), S = newRig(dolls), K = { off: [0, 0], clock: o.demo || o.lesson ? -1 : 0, idle: 9, still: 0, tgt: null, fx: [], msgT: 0, pulled: 0, look: null, wv: -1, aim: '', n: 0, sw: 0, sv: 0, px: 180, bub: null, lc: '', canFlip: () => !!o.lesson || K.clock === 0 && !G.pts[0] && !G.pts[1] }, rope = {}; window.N = { S, K, o };
  const name = k => o.demo ? '' : who[pullers()[k]], text = (t, s = 1.3) => { if (!o.demo) { $('msg').textContent = t; K.msgT = s; } }, side = d => d.c < 0 ? 0 : d.c, held = k => Object.values(rope).some(r => r.k === k), plush = (d, m = 0) => plushG(d.kind, d.c < 0 ? '' : PULLERS[d.c], m);
  pointers(el, {
    down({ id, x, y }) { const k = x < 180 ? 0 : 1; if (!o.demo && y < 412 || held(k)) return false; rope[id] = { k, y }; K.idle = 0; if (K.pulled < 0) K.pulled = 0; start(); },      // 연습을 끝낸 그 손으로는 시계가 안 간다(숨 돌릴 틈). 줄을 새로 잡으면 간다
    move({ id, y }) { const r = rope[id]; if (!r) return; const d = y - r.y; r.y = y; K.off[r.k] += d; K.pulled += Math.abs(d); tugRope(S, b.cross ? 1 - r.k : r.k, d); },
    up({ id }) { delete rope[id]; },
  }, 2);
  const paint = () => { const on = S.dolls.filter(d => d.on); q('#floor').innerHTML = on.map(d => `<g transform="translate(${d.x} 312)">${plush(d)}</g>`).join(''); if (q('#eyes')) q('#eyes').innerHTML = on.map(d => `<g transform="translate(${d.x} 312)">${eyesG(d.kind)}</g>`).join(''); };
  const fling = (d, from, to, sec, done, spin = 0) => { d.on = 0; K.fx.push({ d, from, to, sec, u: 0, done, spin }); };      // 인형이 from에서 to로 날아간다
  const keep = () => { if (!o.demo) { G.floor = S.dolls.map(({ x, c, kind, pt, heavy }) => ({ x, c, kind, pt, heavy })); save('game', G); } };
  const bubble = (t, x, y) => { if (!o.demo) K.bub = { t, x, y, sec: 1.4 }; };      // 인형의 한마디. x가 없으면 집게를 따라다닌다
  const pop = (s, pt) => {      // 바구니 위로 “+1”이 튀어 오른다
    if (o.demo) return; const g = q('#pp'); g.insertAdjacentHTML('beforeend', `<text class="pop" x="${s ? 318 : 42}" y="196" text-anchor="middle" font-size="${pt > 1 ? 38 : 30}" font-weight="900" fill="${pt > 1 ? '#ffe7a8' : PULLERS[s]}" stroke="#1c1030" stroke-width="6" paint-order="stroke">+${pt}</text>`); const t = g.lastChild; setTimeout(() => t.remove(), 1000);
    const bd = q(`.bk${s} .bd`); bd.classList.remove('bump'); void bd.getBoundingClientRect(); bd.classList.add('bump');
  };
  const landed = d => () => { d.on = 1; paint(); keep(); };
  if (o.lesson) { text(LINE.grip, 99); handShow(el.parentNode, [[[25, 78], [25, 95]], [[75, 78], [75, 95]]], { again: false }); } else text(`${b.line} ${LINE.start}`, 99);
  paint(); frame();
  let on = 0; const start = () => { if (!on) { on = 1; play(step); } };      // 아무도 안 잡고 아무것도 안 움직이면 돌리지 않는다(배터리). 줄을 잡으면 다시 돈다
  const step = () => {
    K.n++;
    for (const [k, d, s] of stepRig(S)) {
      if (k === 'grab') { navigator.vibrate?.(10); K.still = 0; K.tgt = d; if (K.pulled < 0) K.pulled = 7;      // 손을 안 떼고 다음 인형을 잡아도 시계는 간다
        text(o.lesson ? LINE.lift : d.kind === 'gold' ? b.match ? LINE.gold : LINE.goldWho : b.match ? F(LINE.bring, { 이름: name(d.c) }) : ''); }
      if (k === 'slip') { if (!o.demo) G.slip++; if (!K.told) text(LINE.tug, 2.6); bubble(one(PLOP), d.x, 300); K.told = 1; fling(d, [S.x, S.y + 16], [d.x, 312], .4, landed(d), 360); }
      if (k === 'home' && b.match && d.c >= 0 && d.c !== s) { bubble(one(NOPE), d.x, 300); K.tgt = null; fling(d, [S.x, S.y + 16], [d.x, 312], .55, landed(d), -360); }
      else if (k === 'home') { K.tgt = null; fling(d, [S.x, S.y + 16], [s ? 318 : 42, 232], .25, () => {
        S.dolls.splice(S.dolls.indexOf(d), 1); if (!o.demo) { G.pts[s] += d.pt; G.got[s].push(d.kind); } K.still = 0; pop(s, d.pt); const gold = !o.demo && !o.lesson && !G.gold && G.t <= GOLD_LEFT; if (gold) G.gold = 1;
        const nw = newPlush(b, d.x, S.dolls, Math.random, gold); S.dolls.push(nw); fling(nw, [nw.x, 60], [nw.x, 312], .5, landed(nw)); text(gold ? b.match ? LINE.gold : LINE.goldWho : one(YAY));
        if (o.lesson) { o.lesson = 0; save('pulled', [...new Set([...load('pulled', []), ...pullers().map(i => who[i])])]); G.pts = [0, 0]; G.got = [[], []]; G.slip = 0; K.clock = 0; K.pulled = -1e9; text(F(LINE.ready, { n: secs() }), 99); } }); }
      paint();
    }
    K.idle = held(0) || held(1) ? 0 : K.idle + 1 / 60; K.still += 1 / 60;
    const wv = S.hold || K.clock !== 1 ? -1 : Math.floor((K.still - WAVE_T) / 3.5); if (wv < 0) K.wv = -1; else if (wv !== K.wv) { K.wv = wv; const z = one(S.dolls.filter(d => d.on)); if (z) bubble(one(WAVE), z.x, 300); }      // 한참 못 잡으면 바닥의 인형이 부른다
    if (K.clock === 0 && !K.idle && K.pulled > 6) { K.clock = 1; if (K.msgT > 50) text('', 0); }      // 시계는 줄을 당기는 순간부터
    if (K.clock === 1) { if (K.idle < REST_T) { G.t -= 1 / 60; if (K.rest) { K.rest = 0; text('', 0); } if (K.n % 60 === 0) save('game', G); if (G.t <= 0) { G.t = 0; K.clock = 2; text(LINE.over, 99); setTimeout(() => el.isConnected && timeUp(), 900); } } else if (!K.rest) { K.rest = 1; text(LINE.rest, 99); } }
    if (!o.demo && K.msgT < 50 && (K.msgT -= 1 / 60) <= 0) $('msg').textContent = '';
    frame(); if (K.clock === 2 || K.idle > REST_T + 1 && !K.fx.length && !K.bub && !S.slip && Math.abs(K.sw) + Math.abs(K.sv) < .3 && S.want.every((w, i) => Math.abs(w - S.L[i]) < .5)) { on = 0; return false; }
  };
  start();
  function frame() {
    const d = S.hold, scare = d && S.slip > .04, ten = d ? Math.min(1, Math.max(0, (S.t - TEN0) / (RIG[d.heavy ? 'TAUT_HEAVY' : 'TAUT'] - TEN0))) : 0, jit = d ? Math.sin(K.n * 1.9) * (ten * 4 + (scare ? 4 : 0)) : 0, look = d ? d.kind + d.c + (scare ? '!' : '') : '';
    const dx = S.x - K.px; K.px = S.x; K.sv = (K.sv + dx * .55 - K.sw * .14) * .9; K.sw = Math.max(-16, Math.min(16, K.sw + K.sv));      // 집게는 줄 끝에 매달린 추처럼 흔들린다
    if (look !== K.look) { K.look = look; q('#cg').innerHTML = clawG(!d); q('#held').innerHTML = d ? plush(d, scare ? 1 : 0) : ''; if (scare) bubble(one(CRY)); [0, 1].forEach(k => q('.bk' + k).classList.toggle('glow', !!d && !!b.match && d.c === k)); }
    const lc = scare ? '#ff6b5a' : ten > .5 ? '#ffae7a' : '#ffe7a8'; if (lc !== K.lc) { K.lc = lc; q('#lines').setAttribute('stroke', lc); }
    q('#held').setAttribute('transform', `translate(0 16) rotate(${(K.sw * .8 + jit).toFixed(1)})`);
    const L = el.querySelectorAll('#lines path'), turn = b.cross && !o.demo; [[RIG.PL, 14, 90], [RIG.PR, 346, 270]].forEach(([[px, py], ex, rx], k) => L[k].setAttribute('d', `M${px} ${py}L${S.x} ${S.y}M${px} ${py - 11}Q${ex} ${py - 11} ${ex} ${py + 18}V${turn ? 372 : 398}Q${ex} ${turn ? 388 : 412} ${turn ? 180 : rx} ${turn ? 392 : 412}${turn ? `L${360 - rx} 412` : ''}`)); q('#claw').setAttribute('transform', `translate(${(S.x + jit * .3).toFixed(1)} ${S.y}) rotate(${K.sw.toFixed(1)})`);
    for (const f of [...K.fx]) { f.u += 1 / 60 / f.sec; if (f.u >= 1) { K.fx.splice(K.fx.indexOf(f), 1); f.done(); } } q('#fly').innerHTML = K.fx.map(f => `<g transform="translate(${f.from[0] + (f.to[0] - f.from[0]) * f.u} ${f.from[1] + (f.to[1] - f.from[1]) * f.u * f.u}) rotate(${f.spin * f.u} 0 20)">${plush(f.d, f.spin ? 1 : 0)}</g>`).join('');
    const bu = K.bub; if (bu) { const x = bu.x ?? S.x, y = bu.y ?? S.y + 16, w = bu.t.length * 15 + 24, r = x + 30 + w > 352 ? 1 : 0, bx = Math.max(4, r ? x - 30 - w : x + 30);
      q('#bub').innerHTML = `<g transform="translate(${bx} ${Math.max(46, y - 34)})"><rect width="${w}" height="32" rx="16" fill="#fff6e3"/><path d="${r ? `M${w - 8} 20L${w + 14} 38L${w - 24} 28z` : 'M8 20L-14 38L24 28z'}" fill="#fff6e3"/><text x="${w / 2}" y="22" text-anchor="middle" font-size="17" font-weight="700" fill="#1c1030">${esc(bu.t)}</text></g>`; if ((bu.sec -= 1 / 60) <= 0) K.bub = null; } else if (q('#bub').innerHTML) q('#bub').innerHTML = '';
    if (q('#lamp')) { q('#lamp').setAttribute('cx', S.x); q('#lamp').setAttribute('cy', S.y + 20); } if (o.demo) return;
    q('#rp').innerHTML = (o.H > 580 ? `<path d="M180 580V${o.H}" stroke="#4a2470" stroke-width="3" stroke-dasharray="6 8"/>` : '') + [0, 1].map(k => ropeG(k ? 270 : 90, PULLERS[k], K.off[k], held(k)) + (o.H > 580 ? ropeG(k ? 270 : 90, PULLERS[k], K.off[k], held(k)).replaceAll('412V580', `580V${o.H}`) : '') + nameG(name(k), k ? 318 : 42, PULLERS[k])).join('');
    if (!d && !(K.tgt && K.tgt.on)) K.tgt = S.dolls.filter(z => z.on).sort((a, c) => Math.abs(a.x - S.x) - Math.abs(c.x - S.x))[0] || null; const t = d || K.tgt, help = t && (o.lesson ? K.pulled > 40 : K.clock === 1 && K.still > HELP_T);      // 한참 아무 일도 없으면 화살표가 돌아온다
    const aim = help && !d ? `<circle cx="${t.x}" cy="334" r="27" fill="none" stroke="#fff6c9" stroke-width="3" stroke-dasharray="7 6"/><path d="M${t.x - 9} 278h18l-9 12z" fill="#fff6c9"/>` : ''; if (aim !== K.aim) q('#aim').innerHTML = K.aim = aim; if (aim) q('#aim').lastChild.setAttribute('transform', `translate(0 ${(Math.sin(K.n / 7) * 3).toFixed(1)})`);      // 화살표가 데려가려는 인형. 까딱임은 줄을 잡은 동안만(CSS로 돌리면 쉬는 동안에도 화면을 다시 그린다)
    if (help) { const h = pullHint(S, goalFor(S, t, side(t))); if (b.cross) h.reverse(); q('#ar').innerHTML = h.map((v, k) => arrowG(k ? 226 : 134, PULLERS[k], v)).join(''); if (o.lesson && !K.arrowed) { K.arrowed = 1; text(LINE.arrow, 99); } } else if (q('#ar').innerHTML) q('#ar').innerHTML = '';
    $('tm').parentNode.classList.toggle('started', !K.canFlip());
    $('tm').textContent = o.lesson ? '연습' : Math.ceil(G.t); $('bar').firstChild.style.width = (o.lesson ? 100 : G.t / secs() * 100) + '%'; $('pt').textContent = G.pts[0] + G.pts[1] + '점';
  }
}
boot();
