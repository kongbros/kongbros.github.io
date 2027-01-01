// 「네 게 더 커!」: 둘이 줄의 양 끝을 하나씩 끌어 똑같이 자른다. 규칙·셈·화면은 docs/design2.md 5절, 뼈대 쓰는 법은 docs/quiet-api.md.
// 글·그림·모양은 data.js. 여기는 셈(넓이 재기)과 화면. 소리는 없고, 손을 안 대면 아무것도 안 돈다(requestAnimationFrame 없이 CSS 전환만).
const r0 = Math.round, $ = id => document.getElementById(id), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), f1 = v => (Math.round(v * 10) / 10).toFixed(1);
const kindNow = () => G.duel ? 'duel' : G.fin ? 'half' : NIGHTS[G.ch].kind;     // 덤과 마지막 붕어빵은 줄 하나로 반
const NK = () => G.duel ? DUEL : NIGHTS[G.ch];
const KOLOR = { kong: '#9cbf63', pat: '#bb6456', nokdu: '#d6cf6a' }, WHO = ['kong', 'pat'];
const inDish = () => G.at === 'dish' || G.at === 'finale' && G.fph === 'dish';
const freshStats = () => who.map(() => ({ mv: 0, first: 0, last: 0, judge: 0 }));
let T = [];                                                  // 이 화면의 타이머(김). 다시 그리면 모두 끈다
const put = (el, h) => { if (el && el._h !== h) { el._h = h; el.innerHTML = h; } };   // 달라졌을 때만 다시 그린다(끄는 동안 가볍게)
const later = (f, ms) => T.push(setTimeout(f, ms)), clearT = () => { T.forEach(clearTimeout); T = []; };

// ---- 셈: 접시를 돌려 260×260 캔버스에 칠하고 점을 센다. 좌표는 접시 상자(0~200) 안, 돌린 뒤의 것
const cv = document.createElement('canvas'), c2 = (cv.width = cv.height = 260, cv.getContext('2d', { willReadFrequently: true })), PX = {};
function pixels(id, rot = 0, flip = 1) {
  const key = `${id}|${rot}|${flip}`; if (PX[key]) return PX[key];
  c2.clearRect(0, 0, 260, 260); c2.save(); c2.translate(130, 130); c2.rotate(rot * Math.PI / 180); c2.scale(flip, 1); c2.translate(-100, -100);
  c2.fill(new Path2D(DISHES[id].d), 'evenodd'); c2.restore();
  const a = c2.getImageData(0, 0, 260, 260).data, xs = [], ys = [];
  for (let i = 0; i < 67600; i++) if (a[i * 4 + 3] > 127) { xs.push(i % 260 - 29.5); ys.push((i / 260 | 0) - 29.5); }
  return PX[key] = { xs: Float32Array.from(xs), ys: Float32Array.from(ys), n: xs.length };
}
const rotPt = ([x, y], rot, flip) => { const a = rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), px = flip * (x - 100), py = y - 100; return [100 + c * px - s * py, 100 + s * px + c * py]; };
function disc(t, j, rot, flip) {                                // 고명 하나의 점들
  const key = `d|${t}|${j}|${rot}|${flip}`; if (PX[key]) return PX[key];
  const T0 = TOPPED[t], [cx, cy] = rotPt(T0.at[j], rot, flip), xs = [], ys = [];
  for (let y = -T0.r; y <= T0.r; y += 1.5) for (let x = -T0.r; x <= T0.r; x += 1.5) if (x * x + y * y <= T0.r * T0.r) { xs.push(cx + x); ys.push(cy + y); }
  return PX[key] = { xs: Float32Array.from(xs), ys: Float32Array.from(ys), n: xs.length };
}
// 반평면 [ax,ay,bx,by,s]들을 모두 만족하는 점: 개수, 무게중심, 상자. s=+1은 (a→b)의 오른쪽(화면 아래쪽) 곱이 양수인 쪽
function region(px, hps) {
  let n = 0, sx = 0, sy = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const { xs, ys } = px, L = hps.length;
  for (let i = 0; i < px.n; i++) {
    const x = xs[i], y = ys[i]; let ok = true;
    for (let j = 0; j < L; j++) { const h = hps[j]; if (((h[2] - h[0]) * (y - h[1]) - (h[3] - h[1]) * (x - h[0])) * h[4] <= 0) { ok = false; break; } }
    if (ok) { n++; sx += x; sy += y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  return { n, x: n ? sx / n : 100, y: n ? sy / n : 100, x0, x1, y0, y1 };
}
// 줄 a→b로 가른다. 콩이 몫이 첫째: 세로에 가까운 줄은 왼쪽 조각, 가로에 가까운 줄은 위쪽 조각(9절 5-2)
function cutLine(a, b, px) {
  const P = region(px, [[a[0], a[1], b[0], b[1], 1]]), M = region(px, [[a[0], a[1], b[0], b[1], -1]]);
  const vert = Math.abs(b[0] - a[0]) <= Math.abs(b[1] - a[1]), pk = !P.n || !M.n ? true : vert ? P.x < M.x : P.y < M.y, s = pk ? 1 : -1;
  return { hps: [[[a[0], a[1], b[0], b[1], s]], [[a[0], a[1], b[0], b[1], -s]]], sh: [100 * (pk ? P : M).n / px.n, 100 * (pk ? M : P).n / px.n] };
}
const shapeBox = id => region(pixels(id), []);
const dishPx = (D = G.dish) => pixels(D.id, D.rot, D.flip);

// ---- 판의 좌표: 무대(360×380) ↔ 접시 상자
const frameOf = D => D.three ? { cx: 180, cy: 238, k: 1.45 } : { cx: 180, cy: 244, k: 1.05 };
const toL = ([X, Y], D = G.dish) => { const f = frameOf(D); return [(X - f.cx) / f.k + 100, (Y - f.cy) / f.k + 100]; };
const toS = ([u, v], D = G.dish) => { const f = frameOf(D); return [f.cx + (u - 100) * f.k, f.cy + (v - 100) * f.k]; };
function lineLocal() {                                         // 두 고리를 지나는 줄. 고리가 24px보다 가까우면 줄 방향은 앞의 것
  const D = G.dish, [a, b] = D.ends.map(e => toL(e));
  if (Math.hypot(b[0] - a[0], b[1] - a[1]) * frameOf(D).k < 24) return [a, [a[0] + Math.cos(D.dir) * 100, a[1] + Math.sin(D.dir) * 100]];
  D.dir = Math.atan2(b[1] - a[1], b[0] - a[0]); return [a, b];
}
function measure() {                                           // 지금 줄이 가른 조각들: hps, sh(%), bb(상자)
  const D = G.dish, px = dishPx(D); let hps;
  if (D.three) { const [x1, x2] = D.ends.map(e => toL(e)[0]); hps = [[[x1, 0, x1, 200, 1]], [[x1, 0, x1, 200, -1], [x2, 0, x2, 200, 1]], [[x2, 0, x2, 200, -1]]]; }
  else if (kindNow() === 'trim') hps = [D.L, D.R];
  else hps = cutLine(...lineLocal(), px).hps;
  const m = hps.map(h => region(px, h)); return { hps, sh: m.map(r => 100 * r.n / px.n), bb: m, px };
}

// ---- 한 접시 만들기
function pickIds(ch) {
  const N = NIGHTS[ch], lv = load('lv', 0), ids = [];
  if (N.kind === 'top') { const t = [0]; while (t.length < 6) t.push(draw('topped', TOPPED.length, i => !t.includes(i))); return t; }     // 첫 접시는 밤 이름대로 딸기
  const all = Object.keys(DISHES).filter(id => N.kind !== 'three' || LONG.includes(id));
  for (const h of N.hs) ids.push(dishFor(clamp(h + lv, 1, 4), all, ids));
  return ids;
}
function dishFor(h, all, used) {
  for (const hh of [h, h - 1, h + 1, h - 2, h + 2]) {
    const list = all.filter(id => DISHES[id].h === hh); if (!list.length) continue;
    try { return list[draw(`half.${all.length}.${hh}`, list.length, i => !used.includes(list[i]))]; } catch {}
  }
  return all.find(id => !used.includes(id)) || all[0];
}
const dishSpec = D => D.t == null ? DISHES[D.id] : { ...DISHES[D.id], deco: '', ...TOPPED[D.t] };
function newDish() {
  const k = kindNow(), id = G.fin ? FINALE.dish : G.duel ? G.ids[G.d] : G.ids[G.d], D = { three: k === 'three', dir: 0, clears: 0, bites: 0 };
  if (k === 'top') { D.t = id; D.id = TOPPED[id].base; } else D.id = id;
  const bx = shapeBox(D.id), w = bx.x1 - bx.x0, h = bx.y1 - bx.y0, turn = DISHES[D.id].turn;
  D.flip = rnd(2) ? 1 : -1;
  D.rot = D.three ? 0 : (w > h * 1.5 ? 90 : 0) + (turn === 180 ? rnd(360) : rnd(2 * turn + 1) - turn);   // 길쭉한 것은 세워서 줄이 가로지르게
  if (k === 'more') D.ask = (G.d + G.f) % 2 ? 'pat' : 'kong';
  if (k === 'more') D.askText = fill(pool('moreask', MORE.ask), { a: NAMES[D.ask], b: NAMES[D.ask === 'kong' ? 'pat' : 'kong'] });
  if (k === 'trim') startTrim(D); else startEnds(D);
  return D;
}
function startEnds(D) {                                        // 첫 줄은 반에서 10~20%p 빗나가고 25°까지 기운 자리
  const px = dishPx(D);
  if (D.three) {                                               // 1/6과 5/6 자리. 세로줄이고 고리는 아래에서 옆으로만
    const xs = Array.from(px.xs).sort((a, b) => a - b), q = p => xs[Math.floor(px.n * p)];
    D.ends = [[toS([q(1 / 6), 0], D)[0], 352], [toS([q(5 / 6), 0], D)[0], 352]]; return;
  }
  const th = (rnd(51) - 25) * Math.PI / 180, u = [Math.cos(th), Math.sin(th)], ok = [];
  for (let o = -90; o <= 90; o += 2) {
    const p0 = [180, 244 + o], a = toL([p0[0] - 150 * u[0], p0[1] - 150 * u[1]], D), b = toL([p0[0] + 150 * u[0], p0[1] + 150 * u[1]], D), d = Math.abs(cutLine(a, b, px).sh[0] - 50);
    if (d >= 10 && d <= 20) ok.push(o);
  }
  const o = ok.length ? ok[rnd(ok.length)] : 40; D.ends = [52, 308].map(x => [x, 244 + o + (x - 180) * Math.tan(th)]);
}
function startTrim(D) {                                        // 54~60%로 잘려 벌어진 접시
  const px = dishPx(D), big = 54 + rnd(7), flipSide = rnd(2);
  for (let tries = 0; tries < 20; tries++) {
    const ph = (rnd(37) - 18) * Math.PI / 180, dir = [Math.sin(ph), Math.cos(ph)];
    for (let o = -70; o <= 70; o += 1) {
      const c = [100 + o * Math.cos(ph), 100 - o * Math.sin(ph)], a = [c[0] - dir[0] * 150, c[1] - dir[1] * 150], b = [c[0] + dir[0] * 150, c[1] + dir[1] * 150], cl = cutLine(a, b, px);
      if (Math.abs(cl.sh[flipSide] - big) < .8) { D.L = cl.hps[0].map(h => [...h]); D.R = cl.hps[1].map(h => [...h]); D.eaten = 0; D.need = Math.abs(cl.sh[0] - cl.sh[1]); D.draft = null; D.ends = []; return; }
    }
  }
  D.L = [[100, 0, 100, 200, 1]]; D.R = [[100, 0, 100, 200, -1]]; D.eaten = 0; D.need = 0; D.ends = [];   // 못 찾을 일은 없다
}

// ---- 누가 어디서 무엇을 하나 (2-1)
const turn = k => Math.floor((k + 1) / 2);                       // 통로: 1·2·2·1 접시씩. 두 편이 똑같이 자르고, 기다림은 둘을 넘지 않는다
function plan() {
  const n = who.length, k = G.d, near = G.seat === 'near';
  if (G.duel) return { cut: [k % 2] };
  if (n < 3) return { cut: n === 1 ? [0] : [0, 1] };
  if (n === 3) {
    if (near) { const [a, b] = sides(k); return { cut: b, judge: kindNow() === 'trim' || G.fin ? null : a[0], all3: kindNow() === 'trim' }; }
    return { cut: sides(0)[(turn(k) + G.f) % 2] };
  }
  return { cut: near ? sides(G.ch)[(k + G.f) % 2] : sides(0)[(turn(k) + G.f) % 2] };
}
function owners() {                                            // [왼쪽 고리(단추)의 사람, 오른쪽의 사람]
  const P = plan().cut; return P.length === 1 ? [P[0], P[0]] : G.flip ? [P[1], P[0]] : [P[0], P[1]];
}
const bonus = () => !G.duel && !G.fin && who.length === 3 && G.seat === 'near' && NIGHTS[G.ch].kind !== 'trim' ? 2 : 0;
const nDishes = () => G.ids.length;

// ---- 그림 조각
const awning = (() => { let p = 'M0 0H360V26'; for (let x = 360; x > 0; x -= 30) p += `Q${x - 15} 42 ${x - 30} 26`; return `<path d="${p}Z" fill="#b9501f"/><path d="${[0, 60, 120, 180, 240, 300].map(x => `M${x} 0h30v26q-15 16-30 0z`).join('')}" fill="#8f3b16"/>`; })();
const bgSvg = (three, plate = true) => `<defs><radialGradient id="lg" cx=".5" cy=".2" r=".8"><stop offset="0" stop-color="#4a3040"/><stop offset="1" stop-color="#12172b"/></radialGradient></defs><rect width="360" height="380" fill="url(#lg)"/>${awning}<rect y="112" width="360" height="268" fill="#5b3a24"/><rect y="112" width="360" height="7" fill="#7a5233"/>` +
  (!plate ? '' : three ? '<g class="bigplate"><ellipse cx="180" cy="238" rx="176" ry="104" fill="#645f53"/><ellipse cx="180" cy="235" rx="168" ry="98" fill="#857f70"/></g>' : '<g class="bigplate"><ellipse cx="180" cy="244" rx="138" ry="134" fill="#645f53"/><ellipse cx="180" cy="241" rx="130" ry="128" fill="#857f70"/></g>');
const twin = (i, who_, mood, x, y, s) => `<g id="tw${i}" transform="translate(${x} ${y}) scale(${s})">${TWIN(who_, mood)}</g>`;
const twins = (m = ['doubt', 'calm', 'calm'], three) => twin(0, 'kong', m[0], 22, 22, .85) + twin(1, 'pat', m[1], 252, 22, .85) + (three ? twin(2, 'nokdu', m[2], 140, 40, .75) : '');
const T_ = D => `translate(100 100) rotate(${D.rot}) scale(${D.flip} 1) translate(-100 -100)`, fx = D => { const f = frameOf(D); return `translate(${f.cx} ${f.cy}) scale(${f.k}) translate(-100 -100)`; };
function dishArt(D, flat) {                                    // 접시 한 장. flat이면 한 색으로 칠한 모양(물들이기·흐리기)
  const s = dishSpec(D), tp = D.t == null ? '' : TOPPED[D.t].at.map(([x, y]) => `<text x="${x}" y="${y}" font-size="${TOPPED[D.t].r * 2.1}" text-anchor="middle" dominant-baseline="central">${TOPPED[D.t].pic}</text>`).join('');
  return `<g transform="${T_(D)}"><path d="${s.d}" fill="${flat || s.fill}" fill-rule="evenodd" ${flat ? '' : `stroke="${s.edge}" stroke-width="5" stroke-linejoin="round"`}/>${flat ? '' : `<g clip-path="url(#dc)">${s.deco}</g>${tp}`}</g>`;
}
const dcDef = D => `<clipPath id="dc"><path d="${dishSpec(D).d}" clip-rule="evenodd"/></clipPath>`;
function poly([ax, ay, bx, by, s], D = G.dish) {               // 반평면을 무대 좌표의 큰 네모로
  const A = toS([ax, ay], D), B = toS([bx, by], D); let ux = B[0] - A[0], uy = B[1] - A[1]; const l = Math.hypot(ux, uy) || 1; ux /= l; uy /= l;
  const nx = -uy * s * 2500, ny = ux * s * 2500, Lx = ux * 2500, Ly = uy * 2500;
  return [[A[0] - Lx, A[1] - Ly], [A[0] + Lx, A[1] + Ly], [A[0] + Lx + nx, A[1] + Ly + ny], [A[0] - Lx + nx, A[1] - Ly + ny]].map(p => p.map(v => v.toFixed(1)).join(',')).join(' ');
}
const nest = (hps, id, inner) => hps.reduce((s, hp, j) => `<g clip-path="url(#${id}${j})">${s}</g>`, inner);
const nestDefs = (hps, id, D) => hps.map((hp, j) => `<clipPath id="${id}${j}"><polygon points="${poly(hp, D)}"/></clipPath>`).join('');

// ---- 첫 화면의 장난감: 쌍둥이를 톡톡 누르면 얼굴이 바뀐다
const MOODS = ['calm', 'doubt', 'mad', 'cry', 'glad', 'shy'], toyMood = [0, 1];
const toyHtml = () => `<svg viewBox="0 0 360 170" role="img" aria-label="쌍둥이 도깨비"><rect width="360" height="170" rx="14" fill="#1b2140"/>${awning}<rect y="112" width="360" height="58" fill="#5b3a24"/><rect y="112" width="360" height="6" fill="#7a5233"/>
    <g data-tw="0" id="tt0" transform="translate(30 36) scale(1.1)">${TWIN('kong', 'doubt')}</g><g data-tw="1" id="tt1" transform="translate(220 36) scale(1.1)">${TWIN('pat', 'calm')}</g></svg><p class="toyline" id="tl">쌍둥이를 톡톡 눌러 보세요.</p>`;

const GAME = {
  quiet: 1, min: 1, title: TITLE, art: '', unit: '접시', chUnit: '밤', medals: ['금도장', '은도장', '동도장'], taken: ['콩이', '팥이', '녹두'],
  chapters: NIGHTS.map(n => ({ pic: n.pic, name: n.name, go: n.go })),
  toy: toyHtml, help: () => inDish() ? btn('redo', '이 접시 새로 하기', { c: 'alt' }) + (flipOk() ? btn('flip', '내 고리가 반대쪽이에요', { c: 'alt' }) : '') : '',
  toyOn(el) {
    el.querySelectorAll('[data-tw]').forEach(g => g.addEventListener('click', () => {
      const i = +g.dataset.tw; toyMood[i] = (toyMood[i] + 1 + rnd(5)) % 6; g.innerHTML = TWIN(WHO[i], MOODS[toyMood[i]]);
      const pair = LITTLE[rnd(LITTLE.length)]; $('tl').innerHTML = `<b style="color:${KOLOR[WHO[i]]}">${NAMES[WHO[i]]}</b> “${esc(pair[0])}”`;
    }));
  },
  mount(at) { clearT(); if (inDish()) { if (kindNow() === 'trim') mountTrim(); else mountDish(); } else if (at === 'cut' || at === 'finale') mountCut(); },
};
const flipOk = () => who.length >= 2 && !G.fin && !G.duel && kindNow() !== 'trim' && G.d === 0;
const SHUT = '', secret = () => '', hasSecret = () => false, canRedo = () => false, ruleText = () => '';

// ---- 시작과 이야기
function begin(ch) {
  G = { ...crewNow(), crew: who.join(), ch, d: 0, coin: 0, ids: pickIds(ch), log: [], flip: 0, f: first(), stats: freshStats(), ok: [0, 0], ord: [] };
  startDish();
}
function beginDuel() {
  const used = [], ids = DUEL.hs.map(h => { const id = dishFor(h, Object.keys(DISHES), used); used.push(id); return id; });
  G = { ...crewNow(), crew: who.join(), duel: 1, ch: 0, d: 0, coin: 0, ids, log: [], flip: 0, f: first(), stats: freshStats(), ok: [0, 0], ord: [], dl: [], dh: [0, 0] };
  startDish();
}
function startDish() { G.dish = newDish(); G.ok = [0, 0]; G.ord = []; go('dish', { res: null, judged: null }); }
function redo() {                                              // 사람이나 자리가 바뀐 채 이었을 때: 이 접시부터 새 편으로
  const crew = who.join(); if (G.duel && (who.length !== 2 || G.crew !== crew)) return who.length === 2 ? beginDuel() : begin(Math.max(0, NIGHTS.findIndex((_, i) => prog[i] == null)));
  if (G.crew !== crew) { G.crew = crew; G.stats = freshStats(); }
  G.ok = [0, 0]; G.ord = []; if (G.at === 'award') return A.award();
  if (inDish()) { G.dish = newDish(); go(G.at); } else if (G.at === 'cut') A.next(); else go(G.at);
}
const headPlay = () => G.fin || G.duel ? head() : top_(dotRow(G.coin, NK().goal + bonus(), '🪙'), `<span>${G.d + 1}/${nDishes()}</span>`);
const head = (mid = '') => top_(G.fin ? '마지막 붕어빵' : G.duel ? `${DUEL.pic} ${DUEL.name}` : `${NIGHTS[G.ch].pic} ${G.ch + 1}밤 ${NIGHTS[G.ch].name}`, mid);
const V = {
  dish: () => dishView(),
  cut: () => cutView(),
  finale: () => G.fph === 'before' ? `${head()}<p class="fin">${esc(FINALE.before[G.fi])}</p>${btn('fnext', '다음', { c: 'go push' })}` : G.fph === 'dish' ? dishView() : cutView(),
  end: () => {
    const N = NK(), win = G.k < 2, goal = N.goal + bonus(), last = G.ch === 5, tale = N.intro.split('\n').map(p => `<p>${esc(p)}</p>`).join(''), clue = N.clue ? `<p class="clue">${esc(N.clue)}</p>` : '';
    return `${winHead(win, `엽전 ${goal - G.coin}닢 모자라요`)}<p class="center night">${N.pic} ${G.ch + 1}밤 ${N.name}</p>${win ? stamp(GAME.medals[G.k]) : ''}<dl class="tally"><div><dt>엽전</dt><dd>${G.coin}닢 / 목표 ${goal}닢</dd></div>${G.best ? `<div><dt>가장 똑같은 접시</dt><dd>${G.best.n} ${r0(G.best.a)} 대 ${100 - r0(G.best.a)}</dd></div>` : ''}</dl>${G.rec ? '<p class="rec">✨ 이 포장마차 새 기록!</p>' : ''}${replay()}${endBtns(win, last ? 'fin' : 'award', 'again', last ? '마지막 붕어빵' : '상 받기')}
      <div class="story">${win ? tale + `<p><b>${esc(N.win)}</b></p>` + clue : `<p><b>${esc(N.lose)}</b></p><details class="chs"><summary>이야기 읽기</summary>${tale}${clue}</details>`}</div>`;      // 지면 얼른 다시 하게 이야기는 접어 둔다
  },
  award: () => prizeScreen(G.prz, `${replay()}${G.ch < 5 ? btn('nextNight', `다음 밤: ${NIGHTS[G.ch + 1].name}`, { c: 'go' }) : ''}${btn('again', '한 번 더', { c: G.ch < 5 ? 'alt' : 'go' })}${who.length === 2 && G.seat === 'near' ? btn('duel', '사장님들끼리 ⚔️', { c: 'alt' }) : ''}${btn('stop', '여기까지', { c: 'alt' })}`),
  duelend: () => { const [kn, ey] = duelEnd(); return `<h2 class="center">${DUEL.pic} ${DUEL.name}</h2><div class="prizes">${[kn, ey].map((p, i) => `<div class="prize" style="--k:${i}"><small>${i ? '눈썰미' : '칼솜씨'}</small><b>${esc(p)}</b></div>`).join('')}</div><p class="story">${esc(DUEL.intro.replace('\n', ' '))}</p>${replay()}${btn('again', '한 번 더', { c: 'go' })}${btn('stop', '여기까지', { c: 'alt' })}`; },
};
const replay = () => seatNow() === 'aisle' && who.length > 2 ? btn('replay', '건너편에도 보여 주기', { c: 'alt' }) : '';

// ---- 맞추기 화면
function dishView() {
  const D = G.dish, k = kindNow(), P = plan(), own = owners(), N = NK(), aisle = G.seat === 'aisle' && who.length >= 3;
  const hand = aisle && !G.fin && !G.duel && G.d > 0 && turn(G.d) !== turn(G.d - 1) && !G.ok[0] && !G.ok[1] ? `<div id="hand">${handTo(P.cut)}<p class="soft small center">건너편 접시: 엽전 ${G.log.filter((_, i) => turn(i) === turn(G.d - 1)).join(', ')}닢</p></div>` : '';
  const tip = G.d === 0 && k !== 'half' && RULES[k] ? tipOnce(k, RULES[k].tip) : '';
  if (k === 'trim') return trimView(headPlay() + tip, hand, tip ? 70 : 0);
  const single = own[0] === own[1], steam = k === 'steam', rest = 262 + (steam ? 54 : 0) + (hand ? 70 : 0) + (tip ? 70 : 0);
  return `${headPlay()}${goalLine(GOALLINE[k] || GOALLINE.half)}${tip}<div class="stbox" id="stbox">${stageDish(rest)}</div><div class="stat" id="stat"></div>${hand}${steam ? `<div class="okrow small">${[0, 1].map(i => single && i ? '' : btn('blow', `후~ ${single ? '' : esc(who[own[i]])}`, { c: 'go', i, now: 1, fast: 1, id: `bl${i}`, off: 1 })).join('')}</div>` : ''}
    <div class="okrow">${[0, 1].map(i => single && i ? '' : btn('ok', '', { c: 'go', i, now: 1, fast: 1 })).join('')}</div>`;
}
function stageDish(rest) {
  const D = G.dish, k = kindNow(), three = D.three, asker = D.ask ? WHO.indexOf(D.ask) : -1, tp = [0, 1, 2].map(i => i === asker ? 'shy' : i ? 'calm' : 'doubt');
  const tint = (three ? [KOLOR.kong, KOLOR.nokdu, KOLOR.pat] : [KOLOR.kong, KOLOR.pat]).map((c, i) => `<g clip-path="url(#hp${i})" opacity=".42"><g transform="${fx(D)}">${dishArt(D, c)}</g></g>`).join('');
  const own = owners(), tag = i => own[0] === own[1] ? '' : `<text id="rn${i}" class="rname" text-anchor="middle" y="46">${esc(who[own[i]])}</text>`;   // 고리마다 임자 이름
  return `<svg id="stg" class="stg" style="--rest:${rest}px" viewBox="0 0 360 380" role="img" aria-label="접시와 줄"><defs>${dcDef(D)}${[0, 1, 2].map(i => `<clipPath id="hp${i}"><polygon points="0,0"/></clipPath>`).join('')}<clipPath id="cnt"><rect y="112" width="360" height="268"/></clipPath></defs>
    ${bgSvg(three)}${scaleBar()}${twins(tp, three)}<g transform="${fx(D)}">${dishArt(D)}</g>${tint}
    ${k === 'steam' ? `<g id="fog" class="fog" style="opacity:0" pointer-events="none"><ellipse cx="180" cy="244" rx="140" ry="136" fill="#cfcbbf"/><circle cx="110" cy="190" r="56" fill="#dedad0"/><circle cx="240" cy="210" r="62" fill="#dedad0"/><circle cx="170" cy="300" r="60" fill="#dedad0"/><circle cx="230" cy="150" r="40" fill="#e6e2d8"/></g>` : ''}
    <g id="lgrp" ${k === 'steam' ? 'style="display:none"' : ''}><g clip-path="url(#cnt)"><line id="ln" stroke="#fff3c9" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round"/>${three ? '<line id="ln1" stroke="#fff3c9" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round"/>' : ''}</g>
    ${[0, 1].map(i => `<g id="r${i}" class="ring"><circle r="26" fill="#12172b" fill-opacity=".55" stroke="#ffcf70" stroke-width="5"/><circle r="4" fill="#ffcf70"/>${tag(i)}</g>`).join('')}</g>
    ${k === 'steam' ? `<g id="lid" class="lid"><ellipse cx="180" cy="250" rx="140" ry="134" fill="#4a4e57"/><ellipse cx="180" cy="238" rx="128" ry="120" fill="#5f646e"/><ellipse cx="150" cy="200" rx="60" ry="30" fill="#7c828d" opacity=".5"/><rect x="164" y="122" width="32" height="26" rx="10" fill="#3b3e46"/><text x="180" y="250" text-anchor="middle" font-size="26" fill="#f3e3c7" font-family="Jua">톡! 눌러서 뚜껑 열기</text></g>` : ''}</svg>`;
}
const GOALLINE = { half: '똑같이 반으로!', top: '크기도 반, 딸기도 반!', steam: '기억해서 똑같이 반으로!', three: '똑같이 셋으로!', trim: '깎아서 똑같이!', more: '몰래 조금 더 크게!', duel: '똑같이 잘라요. 남이 큰 쪽을 가져가요' };
const scaleBar = () => !seen.includes('hand') && !G.fin && !G.duel && G.d === 0 && ['half', 'top'].includes(kindNow()) ? `<g pointer-events="none"><rect x="60" y="5" width="240" height="14" rx="7" fill="#12172b" opacity=".75"/><rect id="scl" x="62" y="7" width="118" height="10" rx="5" fill="${KOLOR.kong}"/><rect id="scr" x="180" y="7" width="118" height="10" rx="5" fill="${KOLOR.pat}"/><path d="M180 2v20" stroke="#fff3c9" stroke-width="3"/></g>` : '';
const blocked = () => kindNow() === 'steam' && steam.ph === 'lid';
let steam = { ph: 'lid', blown: [0, 0], clear: 0 };             // 한 번 덮인 김과 다 쓴 [후~]는 접시(D)에 적어 두어 다시 그려도 엿볼 수 없다
const H = {};                                                  // 손가락 → 고리
function mountDish() {
  const D = G.dish, svg = $('stg'); if (!svg) return; Object.keys(H).forEach(k => delete H[k]); D.born = performance.now();
  steam = { ph: D.fogged ? 'fog' : 'lid', blown: D.blown ||= [0, 0], clear: 0 }; D.valid = true;
  pointers(svg, { down: grab, move: drag, up: lift }, 2);
  if (kindNow() === 'steam') { const lid = $('lid'); lid.addEventListener('pointerdown', e => { e.stopPropagation(); openLid(); }); lid.addEventListener('click', () => openLid()); if (D.fogged) { lid.style.display = 'none'; $('lgrp').style.display = ''; fogTo(1); blowUi(); } }
  paint(); okUi(); if (!seen.includes('hand') && !G.fin && !G.duel && !D.three && !D.moved && kindNow() !== 'steam') showHands(D);
}
// 손가락 본보기: 두 고리가 줄을 가운데로 옮기는 모습. 처음 한 판을 자를 때까지만 나온다
function goodEnds(D) {
  const px = dishPx(D), [a, b] = D.ends, th = Math.atan2(b[1] - a[1], b[0] - a[0]); let best = [1e9, 0];
  for (let o = -90; o <= 90; o += 2) {
    const p = [[52, 244 + o + (52 - 180) * Math.tan(th)], [308, 244 + o + (308 - 180) * Math.tan(th)]];
    const cl = cutLine(toL(p[0], D), toL(p[1], D), px), e = Math.abs(cl.sh[0] - 50); if (e < best[0]) best = [e, o, p];
  }
  return best[2];
}
function showHands(D) {
  const box = $('stbox'), svg = $('stg'); if (!box || !svg) return; const r = svg.getBoundingClientRect(), q = box.getBoundingClientRect();
  const at = ([X, Y]) => [(r.left - q.left + X / 360 * r.width) / q.width * 100, (r.top - q.top + Y / 380 * r.height) / q.height * 100], to = goodEnds(D);
  const ov = document.createElement('div'); ov.style.cssText = 'position:absolute;inset:0;pointer-events:none'; box.append(ov);      // 손을 대면 걷는다. 타이머 없이(손 떼고 다시 나오지 않는다. 2-9 6)
  handShow(ov, D.ends.map((e, i) => [at(e), at(to[i])])); paint(); svg.addEventListener('pointerdown', () => { ov.remove(); paint(); }, { once: true });      // 손가락이 떠 있는 동안 이름은 고리 위로 비켜 있는다
}
function grab({ i, x, y }) {
  const D = G.dish; if (!inDish() || blocked()) return false;
  const free = [0, 1].filter(k => !Object.values(H).some(h => h.k === k)), c = free.map(k => [Math.hypot(D.ends[k][0] - x, D.ends[k][1] - y), k]).filter(([d]) => d < 46).sort((a, b) => a[0] - b[0])[0];
  if (!c) return false;                                         // 고리 밖을 짚은 손가락(손바닥)은 세지 않는다
  const k = c[1]; H[i] = { k, fx: x, fy: y, lx: x, ly: y, rx: D.ends[k][0], ry: D.ends[k][1], mv: false }; $('r' + k)?.classList.add('hold');
}
function drag({ i, x, y }) {
  const h = H[i], D = G.dish; if (!h || !inDish()) return; h.lx = x; h.ly = y;
  if (!h.mv) {                                                 // 불이 켜져 있으면 6px 안의 떨림은 움직임이 아니다. 넘으면 거기서부터 따라가 줄이 튀지 않는다
    const lit = G.ok[0] || G.ok[1]; if (Math.hypot(x - h.fx, y - h.fy) < (lit ? 6 : 2)) return;
    h.mv = true; if (lit) { const f = 5 / Math.hypot(x - h.fx, y - h.fy); h.fx += (x - h.fx) * f; h.fy += (y - h.fy) * f; }
  }
  let X = clamp(h.rx + x - h.fx, 34, 326), Y = D.three ? D.ends[h.k][1] : clamp(h.ry + y - h.fy, 126, 372);
  if (D.three) X = h.k === 0 ? Math.min(X, D.ends[1][0] - 56) : Math.max(X, D.ends[0][0] + 56);
  const [px, py] = D.ends[h.k], dd = Math.hypot(X - px, Y - py);
  if (!dd) return; unok(); D.moved = 1; D.ends[h.k] = [X, Y]; G.stats[owners()[h.k]].mv += dd; paint();
}
function lift({ i }) { const h = H[i]; if (!h) return; delete H[i]; $('r' + h.k)?.classList.remove('hold'); save('game', G); }
const rebase = () => { for (const h of Object.values(H)) { h.fx = h.lx; h.fy = h.ly; h.rx = G.dish.ends[h.k][0]; h.ry = G.dish.ends[h.k][1]; h.mv = false; } };   // 불을 켠 뒤엔 얹은 손가락을 다시 쉬는 손가락으로
const BOSS = 7;                                               // 이만큼 풀리면 폰이 마지막 손질할 사람을 뽑는다(한 판 안에서는 번갈아)
function unok() {
  const D = G.dish; if (!G.ok[0] && !G.ok[1]) return; G.ok = [0, 0]; G.ord = []; D.clears++; D.off = 1;
  if (D.clears >= BOSS && D.boss == null) { const own = owners(), was = own.indexOf(G.boss); D.boss = was < 0 ? rnd(2) : 1 - was; G.boss = own[D.boss]; }
  okUi();
}
function paint() {                                             // 끄는 동안 바로 고친다(다시 그리지 않는다)
  const D = G.dish, svg = $('stg'); if (!svg) return;
  D.ends.forEach((e, i) => $('r' + i)?.setAttribute('transform', `translate(${e[0].toFixed(1)} ${e[1].toFixed(1)})`));
  D.ends.forEach(([x, y], i) => { const t = $('rn' + i); if (!t) return; const w = t.textContent.length * 8.5 + 5; t.setAttribute('x', clamp(x, w, 360 - w) - x); t.setAttribute('y', y > 326 || document.querySelector('.hand-show') ? -34 : 46); });   // 이름은 늘 판 안에
  if (D.three) {
    [0, 1].forEach(i => { const l = $(i ? 'ln1' : 'ln'); l.setAttribute('x1', D.ends[i][0]); l.setAttribute('x2', D.ends[i][0]); l.setAttribute('y1', 100); l.setAttribute('y2', 380); });
    polys3(D); D.valid = true;
  } else {
    const [a, b] = lineLocal(), A = toS(a), B = toS(b), l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, ux = (B[0] - A[0]) / l, uy = (B[1] - A[1]) / l, ln = $('ln');
    ln.setAttribute('x1', A[0] - 700 * ux); ln.setAttribute('y1', A[1] - 700 * uy); ln.setAttribute('x2', A[0] + 700 * ux); ln.setAttribute('y2', A[1] + 700 * uy);
    const cl = cutLine(a, b, dishPx(D)); if ($('scl')) { const w = 232 * cl.sh[0] / 100; $('scl').setAttribute('width', w); $('scr').setAttribute('x', 62 + w); $('scr').setAttribute('width', 232 - w); } cl.hps.forEach((h, i) => $(`hp${i}`).firstChild.setAttribute('points', poly(h[0], D)));
    D.valid = cl.sh[0] > .2 && cl.sh[0] < 99.8; ln.setAttribute('stroke', D.valid ? '#fff3c9' : '#ff7b5c');
  }
  okUi();
}
function polys3(D) {                                           // 셋으로: 왼쪽 / 가운데 / 오른쪽 조각을 한 겹씩 물들인다(가운데는 두 반평면이라 네모를 따로)
  const [x1, x2] = D.ends.map(e => e[0]), r = (a, b) => `${a},0 ${b},0 ${b},380 ${a},380`;
  $('hp0').firstChild.setAttribute('points', r(-100, x1)); $('hp1').firstChild.setAttribute('points', r(x1, x2)); $('hp2').firstChild.setAttribute('points', r(x2, 500));
}
function okUi() {
  const D = G.dish, own = owners(), single = own[0] === own[1], k = kindNow(), N = NK(), bl = blocked();
  document.querySelectorAll('.okrow:not(.small) button').forEach(b => { const i = +b.dataset.i, on = single ? G.ok[0] : G.ok[i]; b.classList.toggle('lit', !!on); b.disabled = !D.valid || bl || !single && D.boss === 1 - i; put(b, single ? (G.duel ? `자른다 · ${esc(who[own[0]])}` : '자른다') : `${esc(who[own[i]])} 됐어`); });
  const st = $('stat'); if (!st) return;
  const lit = single ? [] : [0, 1].filter(i => G.ok[i]), sub = G.fin ? '' : G.duel ? `${G.d + 1}/${nDishes()}번째 접시 · ${esc(josa(who[plan().cut[0]], '이', '가'))} 자르고 ${esc(josa(who[1 - plan().cut[0]], '이', '가'))} 골라요` : bl ? '' : dishSpec(D).name;
  const ask = k === 'more' ? `<b><i style="color:${KOLOR[D.ask === 'kong' ? 'pat' : 'kong']}">${esc(NAMES[D.ask === 'kong' ? 'pat' : 'kong'])}</i> 걸 조금 더 크게!</b>` : '';
  const nm = esc(dishSpec(D).name), todo = single ? (G.duel ? '두 끝을 옮겨요. 똑같을수록 덜 뺏겨요.' : D.three ? '한 사람이 두 손으로 두 줄을 옮겨요.' : '한 사람이 두 손으로 두 끝을 옮겨요.') : D.three ? '줄을 하나씩 옆으로! 세 조각이 똑같게.' : D.moved ? '똑같아 보이면 내 [됐어]를 눌러요. 둘 다 누르면 잘려요.' : '내 고리를 끌어요.';
  const hint = bl ? '뚜껑을 톡 눌러 열어요.' : !D.valid ? '줄이 접시를 지나가야 해요.' : D.boss != null && !single ? `폰이 정했어요. 마지막 손질은 ${esc(josa(who[own[D.boss]], '이', '가'))}!` : lit.length ? `${esc(josa(who[own[lit[0]]], '은', '는'))} 됐대요. ${esc(josa(who[own[1 - lit[0]]], '은', '는'))}?` : k === 'steam' && steam.ph === 'show' ? `${nm}! 잘 봐 둬요.` : D.clears >= 5 ? '콩이: 사장님들, 우리보다 더 싸우네요.' : D.off ? '줄이 움직였어요. 다시 [됐어]!' : k === 'steam' ? `아까 본 ${nm}, 기억해서 반으로!` : todo;
  put(st, `${ask}<b id="hint">${hint}</b><span>${sub}</span>` + (k === 'more' ? `<span class="talk">“${esc(D.askText)}”</span>` : '') + (G.talk ? `<span class="talk">${esc(G.talk)}</span>` : ''));
  [0, 1].forEach(i => { if (!D.ask) put($('tw' + i), TWIN(WHO[i], single ? 'doubt' : G.ok[i] ? 'glad' : i ? 'calm' : 'doubt')); $('r' + i)?.classList.toggle('off', !single && D.boss === 1 - i); });
}
const okPress = i => {
    const D = G.dish; if (!inDish() || !D.valid || blocked() || !D.moved && performance.now() - D.born < 800) return;      // 새 접시가 뜬 0.8초 안에 손도 안 댄 채 눌린 것은 앞 접시에서 연달아 눌린 손이다
    const own = owners(), single = own[0] === own[1];
    if (single) { G.ok = [1, 1]; G.ord = [own[0], own[0]]; return doCut(); }
    if (D.boss != null) { if (i !== D.boss) return; G.ok = [1, 1]; G.ord = [own[1 - i], own[i]]; return doCut(); }
    if (G.ok[i]) return;
    G.ok[i] = 1; G.ord.push(own[i]); D.off = 0; rebase(); $('hand')?.remove();
    if (G.ok[0] && G.ok[1]) return doCut();
    okUi(); save('game', G);
};
// 김: 뚜껑을 열면 2.5초 보이고 김이 덮는다. 사람마다 [후~] 한 번, 1초 동안 걷힌다
function openLid() {
  if (steam.ph !== 'lid') return; steam.ph = 'show'; $('lid').style.display = 'none'; $('lgrp').style.display = ''; paint();
  later(() => { steam.ph = 'fog'; G.dish.fogged = 1; fogTo(1); blowUi(); okUi(); save('game', G); }, 2500);
}
const fogTo = o => { const f = $('fog'); if (f) f.style.opacity = o; };
const blowUi = () => [0, 1].forEach(i => { const b = $('bl' + i); if (b) b.disabled = steam.ph !== 'fog' || !!steam.blown[i]; });
function blowOn(i) {
  if (steam.ph !== 'fog' || steam.blown[i]) return; steam.blown[i] = 1; steam.clear++; blowUi(); fogTo(0); save('game', G);
  later(() => { if (--steam.clear <= 0) fogTo(1); }, 1000);
}

// ---- 자르기
const halfCuts = () => !G.duel && !G.fin && NIGHTS[G.ch]?.cuts || CUTS.half, areaCut = () => !G.duel && NIGHTS[G.ch]?.area || CUTS.top.area;     // 밤마다 문턱을 따로 둘 수 있다
const tierOf = (d, C = CUTS.half) => d <= C[0] ? ['FAIR', 2] : d <= C[1] ? ['SMALL', 1] : d <= C[2] ? ['MID', 0] : ['BIG', 0];   // 반에서 벗어난 몫 d → 말과 엽전
function cutRes() {
  const D = G.dish, k = kindNow(), M = measure(), tot = M.sh.reduce((a, b) => a + b, 0), s = M.sh.map(v => 100 * v / tot), names = D.three ? ['kong', 'nokdu', 'pat'] : WHO;
  const R = { sh: s, hps: M.hps, bb: M.bb.map(r => ({ x0: r.x0, x1: r.x1, y0: r.y0, y1: r.y1 })), coins: 0, lines: [], moods: [], type: 'FAIR', d: Math.abs(s[0] - 50) };
  const tier = d => tierOf(d, halfCuts())[0], LIST = { SMALL: LITTLE, MID, BIG }, MOOD = { FAIR: ['glad', 'glad'], SMALL: ['doubt', 'calm'], MID: ['mad', 'shy'], BIG: ['cry', 'glad'] };
  const pair = (type, small, extra) => { const [a, b] = extra || pool(type.toLowerCase(), LIST[type]), who0 = small ? 'pat' : 'kong', who1 = small ? 'kong' : 'pat'; R.lines = [{ w: who0, t: a }, { w: who1, t: b }]; R.moods = small ? [MOOD[type][1], MOOD[type][0]] : MOOD[type]; };
  const smallOne = s[0] < s[1] ? 0 : 1;
  if (k === 'three') {
    const C = CUTS.three, d = Math.max(...s.map(v => Math.abs(v - 100 / 3))), sm = s.indexOf(Math.min(...s)); R.d = d; R.small = sm; R.coins = d <= C[0] ? 2 : d <= C[1] ? 1 : 0; R.type = R.coins === 2 ? 'FAIR' : d <= C[2] ? 'MID' : 'BIG';
    R.lines = R.coins === 2 ? [{ t: pool('fair', FAIR) }] : sm === 1 ? [{ w: 'nokdu', t: pool('three0', THREE.nokdu) }] : [{ w: names[sm], t: pool('three1', THREE.twin) }];
    R.moods = R.coins === 2 ? ['glad', 'glad', 'glad'] : [sm === 0 ? 'cry' : 'glad', sm === 1 ? 'cry' : 'glad', sm === 2 ? 'cry' : 'glad'];
  } else if (k === 'more') {
    const a = D.ask, b = a === 'kong' ? 'pat' : 'kong', sb = s[WHO.indexOf(b)], C = CUTS.more, o = { a: NAMES[a], b: NAMES[b] };
    const [ty, list, co] = sb > C[2] ? ['over', MORE.over, 0] : sb >= C[1] ? ['good', MORE.good, 2] : sb >= C[0] ? ['even', MORE.even, 1] : ['back', MORE.back, 0];
    R.coins = co; R.type = ty; R.lines = [{ t: fill(pool('more' + ty, list), o) }]; R.moods = ty === 'good' ? ['glad', 'glad'] : ty === 'even' ? ['shy', 'shy'] : ty === 'over' ? (b === 'kong' ? ['mad', 'shy'] : ['shy', 'mad']) : (a === 'kong' ? ['cry', 'glad'] : ['glad', 'cry']);
  } else if (k === 'top') {
    const T0 = TOPPED[D.t], items = T0.at.reduce((n, _, j) => { const p = disc(D.t, j, D.rot, D.flip); return n + region(p, M.hps[0]).n / p.n; }, 0), aOk = R.d <= areaCut(), iOk = Math.abs(items - T0.at.length / 2) <= CUTS.top.item;
    R.coins = (aOk ? 1 : 0) + (iOk ? 1 : 0); R.items = items; const ty = tier(R.d);
    if (aOk && iOk) { R.type = 'FAIR'; R.lines = [{ t: pool('fair', FAIR) }]; R.moods = ['glad', 'glad']; }
    else if (aOk) { const sm = items < T0.at.length / 2 ? 0 : 1, [a, b] = pool('top', TOP).map(t => fill(t, { top: T0.top })); R.type = 'TOP'; R.lines = [{ w: WHO[sm], t: a }, { w: WHO[1 - sm], t: b }]; R.moods = sm ? ['calm', 'doubt'] : ['doubt', 'calm']; }
    else { R.type = ty; pair(ty === 'FAIR' ? 'SMALL' : ty, smallOne); }
  } else {                                                      // half, steam, duel, 마지막 붕어빵
    const [ty, co] = tierOf(R.d, k === 'steam' ? CUTS.steam : halfCuts()); R.type = ty; R.coins = co;
    if (ty === 'FAIR') { R.lines = [{ t: pool('fair', FAIR) }]; R.moods = ['glad', 'glad']; } else pair(ty, smallOne);
  }
  if (!R.moods.length) R.moods = ['calm', 'calm'];
  R.judge = plan().judge != null && !G.fin && !G.duel && k !== 'trim'; R.pick = !!G.duel;
  return R;
}
const D3 = R => R.hps.length === 3;
function doCut() {
  learn(['hand']); const R = cutRes(); G.stats[G.ord[0]].first++; G.stats[G.ord[1]].last++;
  navigator.vibrate?.(15);
  if (G.fin) return go('finale', { fph: 'after', fi: 0, res: R });
  if (!G.duel && !D3(R) && kindNow() !== 'more' && (!G.best || R.d < Math.abs(G.best.a - 50))) G.best = { n: DISHES[G.dish.id].name, a: R.sh[0] };
  if (!G.duel) { G.coin += R.coins; G.log.push(R.coins); }
  if (G.duel) G.dl.push({ c: plan().cut[0], d: R.d });
  go('cut', { res: R, judged: null });
}

// ---- 자른 뒤: 두 조각이 양옆 접시로 미끄러지고, 가운데 저울이 흔들리다 선다
const CALM = ['calm', 'calm', 'calm'];                         // 저울이 서기 전에는 얼굴이 결과를 흘리지 않는다
const COIN = '<svg class="coin" viewBox="0 0 24 24" aria-label="엽전 한 닢"><circle cx="12" cy="12" r="10.5" fill="#ffcf70" stroke="#b98a35" stroke-width="2"/><path d="M8.5 8.5h7v7h-7z" fill="#12172b"/></svg>';
function cutView() {
  const R = G.res, D = G.dish, f = frameOf(D), n = R.hps.length, three = n === 3, pend = (R.judge || R.pick) && !G.judged, trim = kindNow() === 'trim', still = !!G.judged || G.at === 'finale' && G.fi > 0;   // still: 이미 갈라 놓은 뒤라 저울만 움직인다
  const bandOn = !pend && !G.duel && !G.fin && !trim && !three && ['half', 'steam'].includes(kindNow());
  const PX_ = three ? [64, 180, 296] : [88, 272], PY = three ? 236 : 246, rad = three ? 56 : 78;
  const eq = R.d <= halfCuts()[0] && !three, tilt = three || pend || eq ? 0 : (R.sh[0] > R.sh[1] ? -1 : 1) * Math.min(13, 2 + Math.abs(R.sh[0] - R.sh[1]) * .8), w = three || pend || G.at === 'finale' && G.fi > 0 ? 0 : 10;
  const s = Math.min(1, (rad * 2 - 8) / (f.k * Math.max(1, ...R.bb.map(b => .9 * Math.hypot(b.x1 - b.x0, b.y1 - b.y0)))));   // 조각마다 같은 비율로 줄여야 눈으로 크기를 견줄 수 있다
  const mid = R.bb.map(b => toS([(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2], D));
  const pans = R.hps.map((hps, i) => {
    const sh = trim ? (i ? 12 : -12) * f.k : 0, c = [mid[i][0] + sh, mid[i][1]], gx = three ? (i - 1) * 12 : c[0] - (mid[0][0] + mid[1][0]) / 2, gy = three ? 0 : c[1] - (mid[0][1] + mid[1][1]) / 2, gl = Math.hypot(gx, gy) || 1, P = [PX_[i], PY];
    return `<defs>${nestDefs(hps, `c${i}_`, D)}</defs><g class="bob" style="--y:${((i ? 1 : -1) * tilt * 1.6).toFixed(1)}px;--w:${((i ? 1 : -1) * w * 1.6).toFixed(1)}px"><g class="sp pan">${three ? '' : `<path d="M${P[0]} 146L${P[0] - 46} 186M${P[0]} 146L${P[0] + 46} 186" stroke="#c9b9a0" stroke-width="3"/>`}<circle cx="${P[0]}" cy="${P[1] + 3}" r="${rad}" fill="#645f53"/><circle cx="${P[0]}" cy="${P[1]}" r="${rad - 6}" fill="#857f70"/></g></g>
      <g class="bob" style="--y:${((i ? 1 : -1) * tilt * 1.6).toFixed(1)}px;--w:${((i ? 1 : -1) * w * 1.6).toFixed(1)}px"><g class="pan"><g class="pc" style="--g:translate(${(gx / gl * 11).toFixed(1)}px,${(gy / gl * 11).toFixed(1)}px);--t:translate(${(P[0] - c[0]).toFixed(1)}px,${(P[1] - c[1]).toFixed(1)}px) scale(${s.toFixed(3)});transform-origin:${c[0].toFixed(1)}px ${c[1].toFixed(1)}px"><g transform="translate(${sh} 0)">${nest(hps, `c${i}_`, `<g transform="${fx(D)}">${dishArt(D)}</g>`)}</g></g></g></g>`;
  });
  const slash = still || trim ? '' : (three ? [R.hps[0][0], R.hps[2][0]] : [R.hps[0][0]]).map(h => { const A = toS([h[0], h[1]], D), B = toS([h[2], h[3]], D), l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, u = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], m = (180 - A[0]) * u[0] + (244 - A[1]) * u[1], at = t => [A[0] + u[0] * (m + t), A[1] + u[1] * (m + t)].map(v => v.toFixed(1)).join(' '); return `<path class="slash" pathLength="1" d="M${at(-190)}L${at(190)}"/>`; }).join('');   // 칼이 지나간 자리
  const beam = three ? '' : `<path class="sp" d="M180 146V336M150 338H210" stroke="#c9b9a0" stroke-width="7" stroke-linecap="round"/><g class="beam" style="--a:${tilt.toFixed(1)}deg;--w:${w}deg;transform-origin:180px 146px"><path d="M88 146H272" stroke="#e8c070" stroke-width="8" stroke-linecap="round"/><circle cx="180" cy="146" r="8" fill="#ffcf70"/></g>`;
  const lab = three ? ['kong', 'nokdu', 'pat'].map((w, i) => `<text x="${PX_[i]}" y="318" text-anchor="middle" font-size="19" fill="${KOLOR[w]}" font-family="Jua">${NAMES[w]}</text>`).join('') : '';
  const nums = pend ? '' : three ? R.sh.map((v, i) => `<text class="late num" x="${PX_[i]}" y="350" font-size="26">${r0(v)}</text>`).join('') : `<text class="late num" x="180" y="370" font-size="32">${r0(R.sh[0])} 대 ${100 - r0(R.sh[0])}</text>` + (D.t == null ? '' : [R.items, TOPPED[D.t].at.length - R.items].map((v, i) => `<text class="late num" x="${i ? 318 : 42}" y="368" font-size="22">${TOPPED[D.t].pic}${Math.round(v * 10) / 10}</text>`).join(''));   // 위에 얹은 것도 몇 개씩인지
  const top = R.coins === 2 && !pend && !G.fin && !G.duel || G.duel && !pend && eq, cheer = top ? `<g class="late" transform="translate(180 ${three ? 158 : 78})"><g class="cheer"><path d="M-62 -14l-12 -8M-66 4h-14M62 -14l12 -8M66 4h14M0 -30v-12" stroke="#ffcf70" stroke-width="4" stroke-linecap="round"/><text text-anchor="middle" y="6" font-size="31" fill="#ffcf70" stroke="#12172b" stroke-width="6" paint-order="stroke" font-family="Jua">${kindNow() === 'more' ? '감쪽같이!' : '칼같이!'}</text></g></g>` : '';
  const svg = `<svg id="stg" class="stg cutting${still ? ' still' : ''}" style="--rest:${trim ? 240 : 304 + (bandOn ? 16 : 0)}px" viewBox="0 0 360 380" role="img" aria-label="잘린 접시와 저울"><defs>${dcDef(D)}</defs>${bgSvg(D.three, !still)}${pend ? twins(CALM, three) : `<g class="before">${twins(CALM, three)}</g><g class="late">${twins(R.moods, three)}</g>`}${beam}${pans.join('')}${slash}${lab}${nums}${cheer}</svg>`, late = still ? 'late soon' : 'late';
  const last = G.fin || G.d + 1 >= nDishes(), goal = G.duel || G.fin ? 0 : NK().goal + bonus();
  const says = G.at === 'finale' ? `<p class="say">${esc(finaleLines()[G.fi])}</p>` : pend ? '' : (G.duel && G.judged ? `<p class="say ${late}">${esc(duelLine())}</p>` : '') + R.lines.map(l => `<p class="say ${late}">${l.w ? `<b style="color:${KOLOR[l.w]}">${NAMES[l.w]}</b>` : ''}${esc(l.t)}</p>`).join('') + (G.judged && R.judge ? `<p class="say ${late}">${JUDGE[G.judged.hit ? 'hit' : 'miss']}</p>` : '');
  const got = R.coins + (G.judged?.hit && R.judge ? 1 : 0);
  const more = pend ? '' : trim && R.waste > CUTS.trim.waste[0] && R.type === 'FAIR' ? `<p class="why ${late}">사장님이 조금 많이 드셨어요.</p>` : '';
  const coin = G.duel || G.fin || pend ? '' : bandOn ? bandView(R, late, got) : `<p class="coinline ${late}">${got ? COIN.repeat(got) : '엽전 없음'}</p>`;
  let ctl;
  if (G.at === 'finale') ctl = btn('fnext', G.fi + 1 < finaleLines().length ? '다음' : '상 받기', { c: 'go push', now: 1, fast: 1, id: 'nx', off: 1 });
  else if (pend && R.pick) ctl = `<p class="ask">${esc(josa(who[1 - plan().cut[0]], '이', '가'))} 큰 쪽을 가져가요. 어느 접시일까요?</p><div class="row3">${btn('pick', '◀ 왼쪽 접시', { c: 'go', i: 0, now: 1, fast: 1 })}${btn('pick', '오른쪽 접시 ▶', { c: 'go', i: 1, now: 1, fast: 1 })}</div>`;
  else if (pend) ctl = `<p class="ask"><b>${esc(josa(who[plan().judge], '이', '가'))}</b> 골라요. ${n === 3 ? JUDGE.askThree : JUDGE.ask}</p><div class="row3">${(n === 3 ? ['콩이', '녹두', '팥이'] : ['콩이 쪽', '똑같다', '팥이 쪽']).map((t, i) => btn('judge', t, { c: 'go', i, now: 1, fast: 1 })).join('')}</div>`;
  else ctl = btn('next', last ? '다음 이야기' : '다음 접시', { c: 'go push', now: 1, fast: 1, id: 'nx', off: 1 });
  return `${headPlay()}${svg}<div class="says">${says}</div>${more}${coin}${ctl}`;
}
// 눈금 띠: 어디까지가 2닢·1닢인지. 화살표가 이번 자리. 가운데서 벗어난 만큼(e)을 다섯 칸에 옮겨 놓는다
function bandView(R, late, got) {
  const k = kindNow(); if (!(k === 'half' || k === 'steam') || R.hps.length !== 2) return '';
  const [c0, c1] = k === 'steam' ? CUTS.steam : halfCuts(), e = R.sh[0] - 50, a = Math.abs(e);
  const f = a <= c0 ? .1 * a / c0 : a <= c1 ? .1 + .2 * (a - c0) / (c1 - c0) : .3 + .2 * Math.min(1, (a - c1) / c1), x = .5 + (e < 0 ? -f : f);
  return `<div class="band ${late}" role="img" aria-label="${got}닢"><div class="cells">${['0닢', '1닢', '2닢', '1닢', '0닢'].map((t, i) => `<i${i === 2 ? ' class="mid"' : ''}>${t}</i>`).join('')}</div><b style="left:${(x * 100).toFixed(1)}%">▼</b></div>`;
}
const finaleLines = () => { const R = G.res, o = { a: f1(R.sh[0]), b: f1(R.sh[1]) }; return FINALE.after.map(s => fill(s, o)); };
function mountCut() {
  const nx = $('nx'); if (nx) later(() => { nx.disabled = false; }, !$('stg').classList.contains('still') ? 1600 : G.at === 'finale' ? 400 : 1000);   // 저울이 선 뒤에 살아난다. 새로 누른 것만 받는다
}
const duelLine = () => { const R = G.res, i = G.judged.i, s = R.sh[i], big = R.sh[0] > R.sh[1] ? 0 : 1, n = f1(2 * Math.abs(s - 50)); return R.d < .5 ? DUEL.equal : i === big ? fill(DUEL.pick, { n }) : fill(DUEL.cut, { n }); };
function duelEnd() {
  const c = [0, 1].map(p => G.dl.filter(x => x.c === p).map(x => x.d)), avg = c.map(a => a.reduce((s, v) => s + v, 0) / (a.length || 1)), knife = avg[0] <= avg[1] ? 0 : 1, eye = G.dh;
  let eyeWin = eye[0] > eye[1] ? 0 : eye[1] > eye[0] ? 1 : 1 - knife; if (eyeWin === knife) eyeWin = 1 - knife;   // 한 사람이 둘 다 이기면 눈썰미는 다른 사람에게
  return [fill(DUEL.end[0], { a: who[knife], n: f1(2 * avg[knife]) + '%' }), fill(eye[eyeWin] ? DUEL.end[1] : DUEL.none, { a: who[eyeWin], n: eye[eyeWin] })];
}

// ---- 한입(5밤): 번갈아 큰 쪽에 줄을 긋고, 잘린 작은 조각을 먹는다
const cnt = (px, h) => region(px, h).n;
function trimShares() { const px = dishPx(), A = cnt(px, G.dish.L), B = cnt(px, G.dish.R); return { A, B, rel: 100 * A / (A + B), left: 100 * (A + B) / px.n, px }; }
function trimView(topbar, hand, extra = 0) {
  const D = G.dish, { rel } = trimShares(), d = Math.abs(rel - 50), big = rel > 50 ? 0 : 1, tier = d <= 3 ? 0 : d <= 8 ? 1 : 2, P = plan(), drawers = P.all3 ? [0, 1, 2] : P.cut, who0 = drawers[(D.bites + G.d) % drawers.length], f = frameOf(D);
  const tilt = (big ? 1 : -1) * [6, 13, 20][tier], sh = i => (i ? 12 : -12) * f.k;
  const defs = [0, 1].map(i => nestDefs(i ? D.R : D.L, `tp${i}_`, D)).join(''), pcs = [0, 1].map(i => `<g transform="translate(${sh(i)} 0)">${nest(i ? D.R : D.L, `tp${i}_`, `<g transform="${fx(D)}">${dishArt(D)}</g>`)}</g>`).join('');
  return `${topbar}<svg id="stg" class="stg" style="--rest:${232 + (hand ? 70 : 0) + extra}px" viewBox="0 0 360 380" role="img" aria-label="두 조각과 저울"><defs>${dcDef(D)}${defs}<clipPath id="cnt"><rect y="112" width="360" height="268"/></clipPath><g id="gdef"></g></defs>
    ${bgSvg(false)}${twins(['calm', 'calm'])}<g transform="translate(180 70)"><path d="M0 0v34M-14 38h28" stroke="#c9b9a0" stroke-width="5" stroke-linecap="round"/><g transform="rotate(${tilt})"><path d="M-34 0H34" stroke="#e8c070" stroke-width="5" stroke-linecap="round"/><ellipse cx="-34" cy="9" rx="13" ry="4" fill="#e8c070"/><ellipse cx="34" cy="9" rx="13" ry="4" fill="#e8c070"/></g></g>
    ${pcs}<g id="gh" transform="translate(${sh(big)} 0)"></g><g clip-path="url(#cnt)"><line id="dl" stroke="#fff3c9" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round" x1="0" y1="0" x2="0" y2="0"/></g></svg>
    <div class="stat" id="stat"><b>${esc(who[who0])} 차례. ${NAMES[WHO[big]]} 쪽이 ${['조금', '꽤', '많이'][tier]} 커요.</b><span>큰 쪽에 줄을 쭉 그어요. 흐려진 조각을 [냠]!</span>${G.talk ? `<span class="talk">${esc(G.talk)}</span>` : ''}</div>${hand}
    ${btn('bite', '냠', { c: 'go push', now: 1, fast: 1, off: 1, id: 'bt' })}`;
}
function mountTrim() {
  const D = G.dish, svg = $('stg'), P = plan(), drawers = P.all3 ? [0, 1, 2] : P.cut, me = drawers[(D.bites + G.d) % drawers.length]; let p0 = null;
  D.draft = null;
  pointers(svg, {
    down: e => { if (e.y < 112) return false; p0 = [e.x, e.y]; },
    move: e => { if (p0 && Math.hypot(e.x - p0[0], e.y - p0[1]) >= 10) trimDraft(p0, [e.x, e.y]); },
    up: e => { if (p0 && D.draft) G.stats[me].mv += Math.hypot(e.x - p0[0], e.y - p0[1]); p0 = null; },
  }, 1);
}
function trimDraft(p, q) {
  const D = G.dish, { A, B, px } = trimShares(), pi = A >= B ? 0 : 1, hps = pi ? D.R : D.L, sh = pi ? 12 : -12, a = toL(p), b = toL(q); a[0] -= sh; b[0] -= sh;
  const Ps = region(px, [...hps, [a[0], a[1], b[0], b[1], 1]]), Ms = region(px, [...hps, [a[0], a[1], b[0], b[1], -1]]), e = Ps.n <= Ms.n ? 1 : -1;
  D.draft = { pi, a, b, e, amt: 100 * Math.min(Ps.n, Ms.n) / px.n };
  const dl = $('dl'), S0 = p, S1 = q, l = Math.hypot(S1[0] - S0[0], S1[1] - S0[1]), ux = (S1[0] - S0[0]) / l, uy = (S1[1] - S0[1]) / l;
  dl.setAttribute('x1', S0[0] - 600 * ux); dl.setAttribute('y1', S0[1] - 600 * uy); dl.setAttribute('x2', S0[0] + 600 * ux); dl.setAttribute('y2', S0[1] + 600 * uy);
  const eat = [...hps, [a[0], a[1], b[0], b[1], e]];
  $('gdef').innerHTML = nestDefs(eat, 'gp', D); $('gh').innerHTML = nest(eat, 'gp', `<g transform="${fx(D)}">${dishArt(D, '#857f70')}</g>`).replace('<g ', '<g opacity=".78" ');
  $('bt').disabled = D.draft.amt < .4;
}
function bite() {
  const D = G.dish, d = D.draft; if (!d || d.amt < .4 || !inDish()) return;
  (d.pi ? D.R : D.L).push([d.a[0], d.a[1], d.b[0], d.b[1], -d.e]); D.eaten += d.amt; D.bites++; D.draft = null;
  const { rel, left } = trimShares(), dev = Math.abs(rel - 50);
  if (dev <= CUTS.trim.even) return finishTrim('even');
  if (left < 40 || D.bites >= 8) return finishTrim('much');
  go('dish', {}, pool('trimb', TRIM.bite));
}
function finishTrim(why) {
  const D = G.dish, M = measure(), tot = M.sh[0] + M.sh[1], s = M.sh.map(v => 100 * v / tot), waste = Math.max(0, D.eaten - D.need), W = CUTS.trim.waste;
  const R = { sh: s, hps: M.hps, bb: M.bb.map(r => ({ x0: r.x0, x1: r.x1, y0: r.y0, y1: r.y1 })), d: Math.abs(s[0] - 50), type: why === 'even' ? 'FAIR' : 'BIG', coins: why === 'even' ? (waste <= W[0] ? 2 : waste <= W[1] ? 1 : 0) : 0, judge: false, pick: false, waste };
  R.lines = [{ t: pool('trim' + why, TRIM[why]) }]; R.moods = why === 'even' ? ['glad', 'glad'] : ['cry', 'mad'];
  G.coin += R.coins; G.log.push(R.coins); go('cut', { res: R, judged: null });
}

const A = {
  go: () => startDish(),
  ok: okPress, blow: blowOn, bite,
  flip() { G.flip = 1 - G.flip; if (G.dish.boss != null) G.dish.boss = 1 - G.dish.boss; G.ok = [0, 0]; G.ord = []; over = null; render(); },
  judge(i) {
    const R = G.res; if (G.judged) return; const hit = R.hps.length === 3 ? i === R.small : i === (R.d <= halfCuts()[0] ? 1 : R.sh[0] > R.sh[1] ? 0 : 2);
    if (hit) { G.coin++; G.stats[plan().judge].judge++; } go('cut', { judged: { i, hit } });
  },
  pick(i) {
    const R = G.res; if (G.judged) return; const big = R.sh[0] > R.sh[1] ? 0 : 1; 
    if (R.d >= .5 && i === big) G.dh[1 - plan().cut[0]]++; go('cut', { judged: { i } });
  },
  next() {
    if (G.at !== 'cut') return;
    if (G.d + 1 >= nDishes()) return G.duel ? go('duelend') : endNight();
    G.d++; startDish();
  },
  fnext() {
    if (G.fph === 'before') { if (G.fi + 1 < FINALE.before.length) return go('finale', { fi: G.fi + 1 }); G.dish = newDish(); G.ok = [0, 0]; G.ord = []; return go('finale', { fph: 'dish' }); }
    if (G.fi + 1 < finaleLines().length) return go('finale', { fi: G.fi + 1 }); A.award();
  },
  fin() { go('finale', { fin: 1, fph: 'before', fi: 0 }); },
  award() { go('award', { prz: prizes(PRIZES, G.stats.map(s => ({ calm: s.mv, fine: s.mv, first: s.first, last: s.last, judge: s.judge }))) }); },
  replay() { render(); },
  nextNight() { begin(G.ch + 1); }, again() { G.duel ? beginDuel() : begin(G.ch); }, duel() { beginDuel(); }, stop() { finish(); BASE.home(); },
};
function endNight() {
  const N = NK(), b = bonus(), k = G.coin >= N.gold + b ? 0 : G.coin >= N.goal + b ? 1 : 2;
  const d = G.best ? Math.abs(G.best.a - 50) : 9; G.rec = d < load('best', 9); if (G.rec) save('best', d); medal(G.ch, k); save('lv', clamp(load('lv', 0) + (k === 0 ? 1 : k === 2 ? -1 : 0), -1, 1)); go('end', { k });
}
boot();
