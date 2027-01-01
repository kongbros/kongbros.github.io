// 발연기 극장: 화면과 흐름. 글·그림·셈은 data.js, 규칙과 상태표는 docs/design2.md 3절, 뼈대 쓰는 법은 docs/quiet-api.md.
const q = s => document.querySelector(s), sh = ch => ch < 5 ? SHOWS[ch] : MIX, KINDS = ['base', 'prop', 'dark', 'one'];
const r1 = v => Math.round(v * 10) / 10, SHUT = '<span>꾹 누르고 다시 봐요</span>';
const FEET = [0, 1], CURTAIN_UP = 'translateY(-270px)';

// =============================================================== 무대 그림 (SVG는 한 번 짓고, 걸음마다 transform과 다리 d만 고친다)
const BOX = [2, 4, 6, 8, 10, 2];                     // 공연마다 상자 틀이 조금씩 두꺼워져 무대가 작아 보인다
const hem = y => Array.from({ length: 20 }, (_, i) => `Q${351 - i * 18} ${y + 16} ${342 - i * 18} ${y}`).join('');      // 막 아랫단 물결
function bgSvg(kind, ch, pad) {
  if (kind === 'dark') return `<defs>${GLOW.map((c, i) => `<radialGradient id="gl${i}"><stop offset="0" stop-color="${c}" stop-opacity=".6"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('')}</defs><rect width="360" height="${300 + pad}" fill="#0b0709"/><path d="M0 254H360" stroke="#1d1218" stroke-width="2"/><path d="M0 300H360" stroke="#1d1218" stroke-width="3"/>`;
  return `<defs><radialGradient id="sg" cx=".5" cy=".55" r=".7"><stop offset="0" stop-color="#8a3440"/><stop offset=".6" stop-color="#5c1c28"/><stop offset="1" stop-color="#33101a"/></radialGradient></defs>
    <rect width="360" height="300" fill="url(#sg)"/><path d="M0 0H360V26Q330 44 300 26Q270 44 240 26Q210 44 180 26Q150 44 120 26Q90 44 60 26Q30 44 0 26Z" fill="#7a1f2b"/>
    <path d="M0 0H30Q36 130 12 255H0ZM360 0H330Q324 130 348 255H360Z" fill="#6a1a25"/><path d="M0 255H360V300H0Z" fill="#6b4a36"/><path d="M0 255H360M0 272H360" stroke="#7d5941" stroke-width="2"/>
    ${pad ? `<rect y="300" width="360" height="${pad}" fill="#44301f"/><path d="M0 300H360" stroke="#2a0f16" stroke-width="3"/><path d="M0 ${300 + pad / 3}H360M0 ${300 + pad * 2 / 3}H360" stroke="#563f2b" stroke-width="2"/>` : ''}<rect x="0" y="0" width="360" height="300" fill="none" stroke="#8c6a44" stroke-width="${(BOX[ch] ?? 2) * 2}"/>`;
}
const curtainSvg = up => `<g class="cur" style="transition:transform .6s ease-in;transform:${up ? CURTAIN_UP : 'none'}"><path d="M0 0H360V236${hem(236)}Z" fill="#7a1f2b"/><path d="M36 0V232M72 0V232M108 0V232M144 0V232M180 0V232M216 0V232M252 0V232M288 0V232M324 0V232" stroke="#5c1620" stroke-width="3"/><path d="M0 232H360" stroke="#e0b04a" stroke-width="3" stroke-dasharray="3 6"/></g>`;
const PROP_SVG = {
  ball: '<g><circle r="17" fill="#efe6d2" stroke="#2a0f16" stroke-width="2"/><path d="M-6-4L0-9L6-4L4 4H-4Z" fill="#2a0f16"/><path d="M0-9V-17M6-4L15-7M4 4L10 12M-4 4L-10 12M-6-4L-15-7" stroke="#2a0f16" stroke-width="2"/></g>',
  peel: '<g><path d="M-20 4Q0-16 20 4Q0-4-20 4Z" fill="#f0d24a" stroke="#a88a1c" stroke-width="2" stroke-linejoin="round"/><path d="M-12 2Q-16 12-8 14M0 0Q2 12 8 12M10 2Q18 8 14 14" fill="none" stroke="#f0d24a" stroke-width="5" stroke-linecap="round"/></g>',
  bed: (S) => `<g><g><rect x="${S.x}" y="244" width="${S.w}" height="18" rx="7" fill="#9a5a8a"/><rect x="${S.x}" y="244" width="${S.w}" height="7" rx="3" fill="#c488b4"/><rect x="${S.x + 8}" y="236" width="38" height="12" rx="6" fill="#f3e3c7"/></g><rect x="${S.x - 2}" y="256" width="9" height="16" fill="#5a3a2a"/><rect x="${S.x + S.w - 7}" y="256" width="9" height="16" fill="#5a3a2a"/></g>`,
  puddle: (S) => `<ellipse cx="${S.x + S.w / 2}" cy="${FLOOR + 10}" rx="${S.w / 2}" ry="10" fill="#4f86a8"/><ellipse cx="${S.x + S.w / 2 - 14}" cy="${FLOOR + 7}" rx="${S.w / 4}" ry="3" fill="#a8d4ea" opacity=".6"/><g class="dp"></g>`,
};

// 무대를 짓는다. o = {kind, ch, prop, pad, up(막을 걷은 채로), pups: [{a(배우), x(처음 자리), rec(녹화. 없으면 손가락)}]}
function makeStage(svg, o) {
  const dark = o.kind === 'dark', one = o.kind === 'one', pad = o.pad || 0, hist = [[], []];
  let pr = o.prop && newProp(o.prop); svg.setAttribute('viewBox', `0 0 360 ${300 + pad}`);
  const pups = o.pups.map(u => ({ ...u, p: newPuppet(u.x, one) }));
  svg.innerHTML = bgSvg(o.kind, o.ch, pad) + `<g class="pr">${o.prop ? (typeof PROP_SVG[o.prop] === 'function' ? PROP_SVG[o.prop](pr.s) : PROP_SVG[o.prop]) : ''}</g>` + pups.map(() => '<g class="pp"></g>').join('')
    + '<g class="tr"></g><g class="fg"><circle r="18" cx="-99" cy="-99" fill="#f3e3c7" opacity=".3"/><circle r="18" cx="-99" cy="-99" fill="#f3e3c7" opacity=".3"/></g>' + (dark ? '' : curtainSvg(o.up)) + '<g class="ov"></g>';
  const gp = svg.querySelectorAll('.pp'), pg = svg.querySelector('.pr').firstElementChild, trail = svg.querySelector('.tr'), fg = svg.querySelectorAll('.fg circle'), cur = svg.querySelector('.cur'), ov = svg.querySelector('.ov');
  const fit = (u, j, a) => {      // 배우를 입힌다. 팔 둘, 다리 둘, 몸, 신발 둘 순서(정전은 신발만)
    u.a = a; gp[j].innerHTML = dark ? FEET.map(i => `<g><circle r="30" fill="url(#gl${i})"/>${shoeSvg({ ...a, shoe: GLOW[i], sole: GLOW[i], heel: 0 })}</g>`).join('')
      : FEET.map(() => `<g><path d="M0 0V32" stroke="${a.limb}" stroke-width="6" stroke-linecap="round"/><circle cy="34" r="5" fill="${a.limb}"/></g>`).join('') + FEET.map(() => `<path fill="none" stroke="${a.limb}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`).join('') + `<g>${a.svg}</g>` + FEET.map(() => `<g>${shoeSvg(a)}</g>`).join('');
    u.k = [...gp[j].children]; if (one && !dark) { u.k[2].style.display = u.k[5].style.display = 'none'; }
  };
  pups.forEach((u, j) => fit(u, j, u.a));
  const drawPup = u => {
    const p = u.p, a = u.a, k = u.k;
    if (dark) { p.f.forEach((f, i) => k[i].setAttribute('transform', `translate(${r1(f.x)} ${r1(f.y)}) rotate(${r1(-p.face * 20 * clampN((FLOOR - f.y) / 60, 0, 1))})`)); return; }
    const x = r1(p.x), y = r1(p.y + 6), ang = r1(p.a * 57.3), sy = 1 + Math.min(.15, Math.abs(p.vy) * .00025);
    p.arm.forEach((r, i) => k[i].setAttribute('transform', `translate(${x} ${y}) rotate(${ang}) translate(${(i ? 1 : -1) * a.arm} -44) rotate(${r1((r + (i ? -.25 : .25)) * 57.3)})`));
    p.f.forEach((f, i) => {
      const hx = p.x + (i ? 10 : -10), ax = f.x, ay = f.y - 8, [kx0, ky0] = knee(hx, p.y, ax, ay, Math.abs(p.vx) > 60 ? -p.face : i ? 1 : -1), mx = (hx + ax) / 2, my = (p.y + ay) / 2, kx = mx + (kx0 - mx) * .6, ky = my + (ky0 - my) * .6;      // 서 있으면 무릎이 바깥으로. 너무 휘지 않게 .6
      k[2 + i].setAttribute('d', `M${r1(hx)} ${r1(p.y)}L${r1(kx)} ${r1(ky)}L${r1(f.x)} ${r1(f.y - 8)}`);
      k[5 + i].setAttribute('transform', `translate(${r1(f.x)} ${r1(f.y)}) rotate(${r1(-p.face * 20 * clampN((FLOOR - f.y) / 60, 0, 1))}) scale(${p.face} 1)`);
    });
    k[4].setAttribute('transform', `translate(${x} ${y}) rotate(${ang}) scale(${r1(1 / Math.sqrt(sy))} ${r1(sy)})`);
  };
  const drawProp = () => {
    if (!pr) return; const S = pr.s;
    if (pr.id === 'ball') pg.setAttribute('transform', `translate(${r1(S.x)} ${r1(S.y)}) rotate(${r1(S.rot * 57.3)})`);
    else if (pr.id === 'peel') pg.setAttribute('transform', `translate(${r1(S.x)} ${r1(S.y)}) rotate(${S.used ? r1(S.vy * 14) : 0})`);
    else if (pr.id === 'bed') pg.firstElementChild.setAttribute('transform', `translate(0 ${r1(S.dip * 7)})`);
    else if (pr.id === 'puddle') pg.parentNode.querySelector('.dp').innerHTML = S.drops.map(d => `<circle cx="${r1(d.x)}" cy="${r1(d.y)}" r="3" fill="#9fd0ea"/>`).join('');
  };
  const kit = {
    pups, el: svg,
    reset() { pups.forEach(u => { u.p = newPuppet(u.x, one); }); pr = o.prop && newProp(o.prop); hist[0].length = hist[1].length = 0; },
    tick(n, live) {      // 걸음 하나. 녹화가 있으면 녹화를, 없으면 손가락(live)을 따른다
      pups.forEach((u, j) => step(u.p, u.rec ? recAt(u.rec, n) : live || [null, null], j ? null : pr));
      if (dark && !(n & 1)) pups[0].p.f.forEach((f, i) => { hist[i].push([r1(f.x), r1(f.y)]); if (hist[i].length > 12) hist[i].shift(); });
    },
    draw() {
      pups.forEach(drawPup); drawProp();
      if (dark) trail.innerHTML = hist.map((h, i) => h.length > 1 ? `<path d="M${h.map(v => v.join(' ')).join('L')}" fill="none" stroke="${GLOW[i]}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity=".2"/>` : '').join('');
    },
    calm() { if (!pr) return true; const S = pr.s; return pr.id === 'ball' ? Math.abs(S.vx) < .05 && Math.abs(S.vy) < .2 && S.y >= FLOOR - 9.1 : pr.id === 'peel' ? !S.used : pr.id === 'bed' ? S.dip < .01 : !S.drops.length; },
    seek(n) { kit.reset(); for (let i = 0; i < n; i++) kit.tick(i); kit.draw(); },    // 처음부터 n걸음 뒤의 모습
    curtain(up) { if (cur) cur.style.transform = up ? CURTAIN_UP : 'none'; },
    big(t) { ov.innerHTML = t ? `<text x="180" y="170" text-anchor="middle" font-size="96" fill="#f3e3c7" style="font-family:var(--q-font)">${t}</text>` : ''; },
    tips(on) { ov.innerHTML = on ? pups.at(-1).p.f.map((f, i) => one && !i ? '' : `<circle class="tip" cx="${f.x}" cy="262" r="18"/>`).join('') : ''; },      // 여기를 짚으라는 고리
    mark(i, pt) { fg[i].setAttribute('cx', pt ? pt.x : -99); fg[i].setAttribute('cy', pt ? pt.y : -99); },
    setActor(j, a) { fit(pups[j], j, a); kit.draw(); },
  };
  kit.draw(); return kit;
}
// 손가락 → 신발. 가까운 신발부터 하나씩 잡는다. 신발은 손가락 끝에서 26 위. h[신발] = 신발이 갈 자리
// 신발을 바로 짚으면(바닥 둘레) 그 자리를 '서 있는 높이'로 친다. 안 그러면 짚기만 해도 인형이 26만큼 떠 버린다. 40쯤 들면 도로 26 위
const GRIP = FLOOR + 26, gripOf = y => y > GRIP - 40 && y < GRIP ? y : GRIP;
const soleY = (y, g) => y >= GRIP ? y - 26 : y >= g ? FLOOR : FLOOR - (g - y + (GRIP - g) * Math.min(1, (g - y) / 40));
function hands(svg, kit, j, o = {}) {
  const u = kit.pups[j], one = u.p.one, h = [null, null], own = [-1, -1], grip = [GRIP, GRIP], since = [0, 0], put = (s, e) => { h[s] = { x: e.x, y: soleY(e.y, grip[s]) }; }, near = (e, s) => Math.hypot(e.x - u.p.f[s].x, e.y - 26 - u.p.f[s].y);
  const ptr = pointers(svg, {
    down: e => {
      if (o.skip?.(e)) { own[e.i] = -3; return; }      // 첫 화면에서는 무대 안에서 시작한 손가락만 따라간다
      if (o.tap?.(e, u)) { own[e.i] = -2; return; }
      const s = FEET.filter(s => !h[s] && !(one && !s)).sort((a, b) => near(e, a) - near(e, b))[0]; if (s == null) return;
      own[e.i] = s; grip[s] = gripOf(e.y); since[s] = performance.now(); put(s, e); const t = 1 - s;
      if (h[t] && since[s] - since[t] < 250 && (h[0].x - h[1].x) > 0) { h.reverse(); grip.reverse(); own.forEach((v, i) => { if (v >= 0) own[i] = 1 - v; }); }      // 두 손가락을 함께 짚었는데 다리가 꼬이면 바꿔 잡는다
      kit.mark(e.i, e); o.down?.(e);
    },
    move: e => { const s = own[e.i]; if (s >= 0) { put(s, e); kit.mark(e.i, e); o.move?.(e); } },
    up: e => { const s = own[e.i]; own[e.i] = -1; kit.mark(e.i, null); if (s === -2) o.tapEnd?.(e); else if (s >= 0) { h[s] = null; o.up?.(e); } },
  }, one ? 1 : 2);
  return { h, ptr };
}
const snap = h => [h[0] ? Math.round(h[0].x) : -1, h[0] ? Math.round(h[0].y) : -1, h[1] ? Math.round(h[1].x) : -1, h[1] ? Math.round(h[1].y) : -1];
const span = kit => Math.max(...kit.pups.map(u => (u.rec?.length || 0) * 2)) + 20;     // 녹화를 다 돌리는 걸음 수
// 녹화를 처음부터 다시 돌린다. speed=1은 실제 속도. 멈추는 함수를 돌려준다
function replay(kit, speed, onEnd) {
  kit.reset(); kit.curtain(true); kit.draw(); let n = 0, acc = 0; const total = span(kit);
  return play(() => { acc += speed; while (acc >= 1) { acc--; kit.tick(n++); } kit.draw(); if (n >= total) { onEnd?.(); return false; } });
}
const actKit = (svg, e, pad = 0, up = 0) => makeStage(svg, { kind: e.kind, ch: e.ch, prop: e.prop, pad, up, pups: [{ a: ACTORS[e.actor], x: e.kind === 'duet' ? 110 : 150, rec: e.rec }, ...(e.rec2 ? [{ a: ACTORS[e.actor2], x: 250, rec: e.rec2 }] : [])] });
// 쉬는지: 사람이 안 만지고 인형·물건이 다 멈췄으면 rAF를 멈춘다
const rest = kit => kit.calm() && kit.pups.every(({ p }) => Math.abs(p.vx) < 2 && Math.abs(p.vy) < 2 && Math.abs(p.va) < .02 && p.varm.every(v => Math.abs(v) < .02) && p.f.every(f => f.y >= FLOOR && !f.vy && !(f.slip > 0)));

// =============================================================== 첫 화면의 인형. 만지면 장난감이고, 다섯 가지를 해내면 몸풀기가 끝난다
let toyHop = false;
function toyOn(el) {
  const svg = el.querySelector('svg'), say = el.querySelector('.say'), kit = makeStage(svg, { kind: 'base', ch: 0, pad: 90, up: 1, pups: [{ a: ACTORS[load('toyActor', 0) % ACTORS.length], x: 150 }] }), u = kit.pups[0], p = u.p;
  let at = load('learnAt', 0), n = 0, stop = null, j0 = 0, x0 = null, tap = null, tip = null;
  if (!at) shoeHands(svg);
  if (!at) { tip = svg.querySelector('.ov'); tip.innerHTML = '<circle class="tip" cx="136" cy="262" r="18"/><circle class="tip" cx="164" cy="262" r="18" style="animation-delay:.5s"/>'; }
  const tell = () => { say.textContent = at < LEARN.length ? LEARN[at].say : '다 했어요! ' + ACTOR_TIP; say.classList.toggle('done', at >= LEARN.length); say.classList.toggle('squat', LEARN[at]?.do === 'squat'); };
  const did = { drag: () => p.f.some((f, i) => Math.abs(f.x - x0[i]) > 60), kick: () => p.f.some(f => f.y < FLOOR - 60), squat: () => p.under >= 25, jump: () => p.jumps > j0, split: () => Math.abs(p.f[0].x - p.f[1].x) >= 150 };
  const run = () => { stop ||= play(() => { kit.tick(n++, hd.h); kit.draw(); if (at < LEARN.length && did[LEARN[at].do]()) { at++; save('learnAt', at); j0 = p.jumps; x0 = p.f.map(f => f.x); tell(); } if (!hd.ptr.count() && rest(kit)) { stop = null; return false; } }); };
  const hd = hands(svg, kit, 0, {
    down: () => { if (tip) { tip.innerHTML = ''; tip = null; } run(); }, move: run, skip: e => e.y > 300,
    tap: e => { if (e.y < p.y + 20 && e.y > p.y - 110 && Math.abs(e.x - p.x) < 36 && p.f.every(f => Math.hypot(e.x - f.x, e.y - f.y) > 44)) { tap = { x: e.x, y: e.y, t: performance.now() }; return true; } },
    tapEnd: e => { if (tap && performance.now() - tap.t < 500 && Math.hypot(e.x - tap.x, e.y - tap.y) < 14) { const i = (load('toyActor', 0) + 1) % ACTORS.length; save('toyActor', i); kit.setActor(0, ACTORS[i]); } tap = null; },
  });
  j0 = p.jumps; x0 = p.f.map(f => f.x); tell(); window.toy = { kit, hd, get at() { return at; } };
  if (!toyHop) { toyHop = true; p.f.forEach(f => { f.vy = -7; f.y -= 1; }); run(); }     // 처음 한 번 폴짝 인사
}
// 손가락 본보기: 두 손가락이 신발 두 짝을 끈다. 무대·인형 위에 덮는 판은 손을 안 받고, 처음 손을 대면 걷힌다(타이머 없음)
function shoeHands(svg, xs = [136, 164]) {      // xs: 신발 자리(무대 너비 360)
  const r = svg.getBoundingClientRect(), pr = svg.parentElement.getBoundingClientRect(), ov = document.createElement('div'); ov.style.cssText = `position:absolute;pointer-events:none;left:${r.left - pr.left}px;top:${r.top - pr.top}px;width:${r.width}px;height:${r.height}px`; svg.parentElement.append(ov);
  handShow(ov, xs.map((x, i) => [[x / 3.6, 62], [x / 3.6 + (xs.length < 2 || i ? 12 : -12), 48]])); svg.addEventListener('pointerdown', () => ov.remove(), { once: true });
}
const toyHtml = () => '<svg id="toySvg" class="stg toysvg"></svg><div class="say" id="say"></div>';

// =============================================================== 한 막의 준비
const actsOf = ch => ch === 4 ? (seatNow() !== 'aisle' && who.length === 3 ? ACTS.duet3 : ACTS.duet) : seatNow() === 'aisle' ? ACTS.aisle : ACTS.near[who.length];
const keysOf = k => k === 'base' ? ['base'] : k === 'duet' ? ['base', 'duet'] : ['base', k];
const sceneText = (i, k = G.k, kind = G.kind) => { const s = SETS[kind][k].s[i]; return kind === 'duet' ? s[0] : s; };
const ids = side => side.map(i => who[i]);
const byTurn = side => side.map(i => who[i]).sort((a, b) => (G.did?.[a] || 0) - (G.did?.[b] || 0));      // 덜 나선 사람부터. 첫 사람이 왼발(한 발 공연이면 혼자)
const cast = () => { const e = byTurn(G.S[G.A]); return G.kind === 'one' ? e.slice(0, 1) : e; };      // 이 막의 배우
const second = () => {      // 두 짝의 둘째 배우. 3명이 나란히면 이름표에서 다음 사람 하나
  const g = G.S[1 - G.A], me = G.S[G.A][0]; return byTurn(G.seat !== 'aisle' && who.length === 3 ? [g.find(i => (i - me + 3) % 3 === 1)] : g);
};
const names = l => l.length > 1 ? josa(l[0], '과', '와') + ' ' + l[1] : l[0];
function pickSet(kind) {      // 맞힐 사람의 lv로 묶음(h)을 고른다. 한 공연에 같은 묶음은 두 번 안 나온다
  const list = SETS[kind], low = Math.min(...G.S[1 - G.A].map(i => G.lv[who[i]] ?? 1)), want = G.ch === 0 ? 1 : low === 0 ? 1 : low === 2 ? 2 : 1 + rnd(2);
  const fresh = i => !G.used.includes(kind + i), kid = i => G.ch !== 0 || list[i].kid;      // 1공연은 kid 묶음만
  for (const ok of [i => list[i].h === want && kid(i) && fresh(i), i => kid(i) && fresh(i), fresh, () => true]) { try { return draw('set.' + kind, list.length, ok); } catch {} }
}
function startAct() {
  const kind = G.ch === 4 ? 'duet' : G.ch === 5 ? KINDS[draw('mixkind', 4)] : sh(G.ch).kind, aisle = G.seat === 'aisle', S = sides(G.r), A = who.length === 3 && !aisle ? 0 : (G.r + G.f) % 2;
  Object.assign(G, { kind, S, A }); const k = pickSet(kind); G.used.push(kind + k);
  const a = rnd(6), shown = G.ch === 0 ? [a, ...mixUp([0, 1, 2, 3, 4, 5].filter(i => i !== a)).slice(0, 3)] : [0, 1, 2, 3, 4, 5];      // 1공연은 보기 넷
  let order; do order = mixUp(shown); while (order.every((v, i) => v === shown.slice().sort()[i]));      // 고르기 차례는 대본과 다르다
  const actor = draw('actor', ACTORS.length);
  Object.assign(G, { k, a, order, actor, actor2: (actor + 3) % ACTORS.length, prop: SETS[kind][k].prop || null, rec: null, rec2: null, view: aisle ? 0 : 1, pick: null, tries: 0, autoplay: 0, say: '', peeked: 0 });
  go('script');
}
function redo() {      // 이 막을 새 대본으로. 사람이나 자리가 바뀌어 이을 때도 온다
  G.who = [...who]; G.n = actsOf(G.ch);
  if (G.at === 'award') return toAward(); if (G.at === 'last') return G.ls === 'd' ? go('last', { dn: 0, dr: [] }) : go('last');      // 상과 춤은 지금 사람들로 다시
  if (['call', 'end', 'open'].includes(G.at)) return go(G.at);
  if (G.r >= G.n) return toEnd(); startAct();
}
function begin(ch) {
  G = { ...crewNow(), who: [...who], ch, f: first(), r: 0, come: 0, lv: load('lv', {}), acts: [], used: [], passes: 0, n: actsOf(ch) }; startAct();
}

// =============================================================== 점수와 상
const goal = () => GOAL[G.n];
function score() {
  const duet = G.kind === 'duet', ok = G.pick === G.a, firstLook = G.view <= 1, pf = cast(), gu = ids(G.S[1 - G.A]), r2 = G.rec2 && second();
  const come = ok ? (firstLook ? COME.first : COME.again) : duet ? COME.duetMiss : COME.miss, key = duet ? (ok ? 'match' : 'clash') : ok ? (firstLook ? 'first' : 'again') : 'miss';
  G.come += come; gu.forEach(n => { G.lv[n] = clampN((G.lv[n] ?? 1) + (!ok ? -1 : firstLook ? 1 : 0), 0, 2); }); save('lv', G.lv);
  G.acts.push({ ch: G.ch, kind: G.kind, prop: G.prop, k: G.k, a: G.a, pick: G.pick, come, first: ok && firstLook, late: ok && !firstLook, looks: G.view - 1, actor: G.actor, actor2: G.actor2, rec: G.rec, rec2: G.rec2, P: pf, Q: gu, R: r2 });
  G.did ||= {}; for (const n of [pf[0], r2?.[0]]) if (n) G.did[n] = (G.did[n] || 0) + 1;
  G.say = pool('say.' + key, SAY[key]); G.lastLine = ok ? `지난 막은 통했어요! 손님 ${come}명.` : `지난 막, 건너편 눈에는 〈${sceneText(G.pick)}〉.`; G.rec = G.rec2 = null;
}
function metrics(e, rec, who_, x0) {      // 녹화를 다시 돌려 센다(상의 근거)
  const p = newPuppet(x0, e.kind === 'one'), pr = e.prop && newProp(e.prop), m = { far: 0, high: 0, wide: 0 }, px = p.f.map(f => f.x);
  for (let n = 0; n < rec.length * 2; n++) { step(p, recAt(rec, n), pr); p.f.forEach((f, i) => { m.far += Math.abs(f.x - px[i]); px[i] = f.x; m.high = Math.max(m.high, FLOOR - f.y); }); m.wide = Math.max(m.wide, Math.abs(p.f[0].x - p.f[1].x)); }
  who_.forEach(n => { const s = G.stats[who.indexOf(n)]; if (!s) return; s.far += m.far; s.high = Math.max(s.high, m.high); s.jump += p.jumps; s.wide = Math.max(s.wide, m.wide); s.dist += m.far; s.acted = 1; });
}
function toAward() {
  G.stats = who.map(() => ({ first: 0, firstBy: 0, again: 0, far: 0, high: 0, jump: 0, wide: 0, dist: 0, acted: 0 }));
  for (const e of G.acts) {
    e.Q.forEach(n => { const s = G.stats[who.indexOf(n)]; if (s) { s.first += e.first; s.again += e.late ? e.looks : 0; } }); e.P.forEach(n => { const s = G.stats[who.indexOf(n)]; if (s) s.firstBy += e.first; });
    metrics(e, e.rec, e.P, e.kind === 'duet' ? 110 : 150); if (e.rec2) metrics({ ...e, kind: 'duet' }, e.rec2, e.R, 250);
  }
  const st = G.stats.map(s => ({ first: s.first, firstBy: s.firstBy, again: s.again, far: Math.ceil(s.far / 360), high: Math.round(s.high / LEG * 100), jump: s.jump, wide: Math.round(s.wide), still: s.acted ? Math.round(s.dist) : 99999 }));
  go('award', { list: prizes(PRIZES, st) });
}
function toEnd() {
  const k = G.come >= goal()[1] ? 0 : G.come >= goal()[0] ? 1 : 2; medal(G.ch, k); go('end', { k });
}

// =============================================================== 화면
const footHint = () => {      // 한 편이 둘이면 왼발·오른발을 한 짝씩 맡고 막마다 바꾼다. 한 발 공연은 번갈아 한 사람이
  const [x, y] = G.kind === 'duet' && G.rec ? second() : cast(); if (!y) return G.kind === 'one' && G.S[G.A].length > 1 ? `이번 발은 ${josa(x, '이에요', '예요')}. ` : ''; return `${josa(x, '은', '는')} 왼발, ${josa(y, '은', '는')} 오른발을 맡아요. `;
};
const hdr = () => top_(`${G.r + 1}/${G.n}`, `<span>${dotRow(Math.min(G.come, goal()[0]), goal()[0], '👥')}</span>`);
const sceneHtml = () => {
  const duet = G.kind === 'duet', s = SETS[G.kind][G.k].s, others = G.order.filter(i => i !== G.a).map(i => sceneText(i));      // 헷갈리는 것 = 상대가 고를 보기
  return `<b class="sec">${esc(sceneText(G.a))}</b>${duet ? `<span class="role">${esc(s[G.a][1])}</span>` : ''}<small class="soft oth">헷갈리는 것: ${others.map(esc).join(' · ')}</small>`;
};
const ruleTip = () => G.kind !== 'base' && RULES[G.kind]?.tip ? tipOnce(G.kind, RULES[G.kind].tip) : '';      // 새 규칙은 카드 대신 그 자리에서 한 줄, 처음 한 번만
const hasSecret = () => G.at === 'script' || G.at === 'stage' && !G.rec;
const secret = i => G.S[G.A].includes(i) ? (G.peeked = 1, sceneHtml()) : '<span>연기하는 사람만 봐요</span>';
const canRedo = () => ['script', 'stage', 'check', 'pick', 'role'].includes(G.at);
const ruleText = () => '';
const guestSvg = (n, from = n, per = 13) => {      // 객석. 새로 온 손님(from부터)은 뒤뚱뒤뚱 들어온다
  const rows = Math.max(1, Math.ceil(n / per)), k = 13 / per;
  return `<svg class="gst" viewBox="0 0 360 ${rows * 30 * k + 6}">${Array.from({ length: n }, (_, i) => `<g transform="translate(${20 * k + (i % per) * 26.6 * k} ${20 * k + Math.floor(i / per) * 30 * k}) scale(${.78 * k})"><g class="${i >= from ? 'new' : ''}" style="animation-delay:${(i - from) * .18}s">${GUEST(i)}</g></g>`).join('')}</svg>`;
};
const actorSvg = i => { const a = ACTORS[i]; return `<svg viewBox="-70 -140 140 236">${FEET.map(k => `<path d="M${k ? 10 : -10} 0L${k ? 24 : -24} 38L${k ? 14 : -14} 78" fill="none" stroke="${a.limb}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(${k ? 14 : -14} 86)">${shoeSvg(a)}</g>`).join('')}${a.svg}</svg>`; };
const boxSvg = ch => {      // 신발 상자 극장. 공연마다 조금씩 커진다
  const k = .74 + (ch % 5) * .065; return `<svg viewBox="0 0 316 170"><g transform="translate(158 166) scale(${k}) translate(-158 -166)"><path d="M28 34H288V166H28Z" fill="#8c6a44"/><path d="M42 46H274V156H42Z" fill="#33101a"/><clipPath id="bx"><path d="M42 20H274V156H42Z"/></clipPath><g clip-path="url(#bx)">${[ch, ch + 2, ch + 4].map((a, i) => `<g transform="translate(${95 + i * 63} 158) scale(.72)">${ACTORS[a % 6].svg}</g>`).join('')}</g><path d="M42 46H274V60Q255 74 235 60Q216 74 197 60Q177 74 158 60Q139 74 119 60Q100 74 81 60Q61 74 42 60Z" fill="#7a1f2b"/><path d="M20 10H296V36H20Z" fill="#a67f54"/><path d="M20 36H296" stroke="#6b4a36" stroke-width="3"/></g></svg>`;
};
const V = {
  script: () => { const a = names(cast()), other = G.seat !== 'aisle' ? josa(team(G.S[1 - G.A]), '은', '는') : '건너편은'; return `${hdr()}<p class="center ask"><b>${esc(josa(a, '이', '가'))}</b> 연기해요. ${esc(other)} 보지 않아요.</p>${ruleTip()}${peekPad(a)}${btn('toStage', '무대로', { c: 'go push', id: 'toStage', off: !G.peeked })}`; },
  stage: () => {
    const aisle = G.seat === 'aisle', duet2 = G.kind === 'duet' && G.rec, mate = team(G.S[1 - G.A]);
    return `${hdr()}<div class="stbox" id="stbox"><svg id="stage" class="stg"></svg></div><div class="bar"><i id="bar"></i></div><p id="hint" class="center">${esc(footHint() + (aisle ? '신발을 만지며 연습해요. 다 됐으면 [녹화]를 눌러요.' : duet2 ? '신발을 짚으면 둘 다 처음부터 시작해요.' : `${josa(mate, '을', '를')} 불러요. 신발에 손가락을 대면 시작! 10초.`))}</p>
      ${aisle && !duet2 ? `<div class="row"><button class="peek mini" id="box">${SHUT}</button>${btn('rec', '녹화', { c: 'go', id: 'recBtn' })}</div>` : aisle ? btn('rec', '녹화', { c: 'go', id: 'recBtn' }) : ''}${btn('stop', '끝', { now: 1, c: 'alt', id: 'endBtn', off: 1 })}`;
  },
  check: () => `${hdr()}<div class="stw"><svg id="stage" class="stg"></svg>${btn('replay', '다시 보기', { c: 'again', fast: 1 })}</div><p class="center">마음에 들면 건너편에 보내요.</p>${btn('send', '이걸로 보낸다', { c: 'go push' })}${G.tries < 1 ? btn('retry', '한 번만 다시', { c: 'alt' }) : ''}`,
  pick: () => {
    const aisle = G.seat === 'aisle', fresh = aisle && G.view < 1, left = 1 + AGAIN - G.view, pf = G.S[G.A];
    return `${hdr()}${fresh ? handTo(G.S[1 - G.A]) : ''}${aisle && G.lastLine && G.r ? `<p class="soft small center">${esc(G.lastLine)}</p>` : ''}<p class="center ask"><b>${esc(josa(team(G.S[1 - G.A]), '이', '가'))}</b> 골라요. 무슨 장면이었을까요?</p><p class="soft small center">${esc(josa(team(pf), '은', '는'))} 모른 척!</p>
      <div class="stw"><svg id="stage" class="stg"></svg>${fresh ? btn('look', '막을 올린다', { c: 'go mid' }) : left > 0 ? btn('again', `다시 보기 ${left}`, { c: 'again', fast: 1 }) : ''}</div>
      <div class="opts">${G.order.map(i => btn('opt', esc(sceneText(i)), { c: 'opt' + (G.pick === i ? ' on' : ''), i, off: fresh, fast: 1 })).join('')}</div>${btn('sure', '이 장면이다!', { id: 'sure', off: G.pick == null })}`;
  },
  role: () => `${hdr()}<div class="boxpic lit">${actorSvg(G.actor2)}</div><p class="center">이번에는 ${esc(names(second()))} 차례. 맡은 역할은</p><h2 class="center big2">${esc(SETS.duet[G.k].s[G.pick][2])}</h2><p class="soft center">앞사람 옆에서 함께 연기해요. 맞았는지는 아직 비밀이에요.</p>${btn('toStage2', '무대로', { c: 'go push' })}`,
  open: () => {
    const e = G.acts.at(-1), s = SETS[e.kind][e.k].s, duet = e.kind === 'duet', ok = e.pick === e.a;
    return `${hdr()}<p class="verdict${ok ? '' : ' no'}">${ok ? (e.first ? '맞혔다!' : '다시 보고 맞혔다!') : duet ? '연극이 둘이 됐다!' : '엉뚱한 연극이 됐다!'} <b>손님 +${e.come}</b></p><h2 class="ttl">〈${esc(duet ? s[e.a][0] : s[e.a])}〉</h2>
      ${ok ? (duet ? `<p class="soft small center">${esc(s[e.a][1])} + ${esc(s[e.a][2])}</p>` : '') : `<p class="soft small center">${duet ? `대본: ${esc(s[e.a][0])} / ${esc(names(e.Q))}의 생각: ${esc(s[e.pick][0])}` : `${esc(names(e.Q))} 눈에는: ${esc(s[e.pick])}`}</p>`}
      <svg id="stage" class="stg low"></svg><div class="crit"><svg viewBox="-56 -52 120 90">${CRITIC(false)}</svg><p>${esc(G.say)}</p></div>
      <div class="guests">${guestSvg(G.come, G.come - e.come, 20)}</div>${btn('next', G.r + 1 < G.n ? '다음 막' : '커튼콜', { c: 'go push' })}`;
  },
  call: () => `${top_('커튼콜')}<h2 class="ttl" id="ctitle"></h2><svg id="stage" class="stg"></svg><p id="cwho" class="center soft"></p><p class="center small soft">무대를 톡 누르면 다음 막으로 넘어가요.</p>${btn('skip', '건너뛰기', { c: 'alt push', id: 'skipBtn' })}`,
  end: () => {
    const s = sh(G.ch), [a, b] = goal(), aisle = G.seat === 'aisle', won = G.k < 2, toL = G.ch === 4, tale = `<p class="note">${s.intro.split('\n').map(esc).join('<br>')}</p>`, clue = s.clue ? `<p class="note">${esc(s.clue)}</p>` : '';
    return `${top_(`${s.pic} ${s.name}`)}${G.sh_end ? handTo(sides(0)[1]) : ''}${winHead(won, `손님 ${a - G.come}명 모자라요`)}${G.k === 1 ? '' : stamp(G.k ? '썰렁했다' : '꽉 찼다!', G.k === 2)}<div class="guests">${guestSvg(Math.min(G.come, 39), 99)}</div>
      <dl class="tally"><div><dt>손님</dt><dd>${G.come}명</dd></div><div><dt>성공 목표</dt><dd>${a}명</dd></div>${won ? `<div><dt>꽉 찬 객석</dt><dd>${b}명</dd></div>` : ''}</dl>
      ${endBtns(won, toL ? 'toLast' : 'toAward', 'again1', toL ? '마지막 이야기' : '상 받기')}${aisle && !G.sh_end ? btn('share', '건너편에도 보여 주기', { c: 'alt' }) : ''}
      ${won ? tale + `<p>${esc(s.end[G.k])}</p>` + clue : `<p>${esc(s.end[G.k])}</p><details class="chs"><summary>이야기 읽기</summary>${tale}${clue}</details>`}`;      // 지면 얼른 다시 하게 이야기는 접어 둔다
  },
  last: () => {
    const [i, j] = dancePairs()[G.dn || 0] || [0, 0], art = right => `<svg class="pair" viewBox="0 0 260 96"><g transform="translate(70 58)">${CRITIC(false)}</g>${right ? `<g transform="translate(190 58)">${CRITIC(true)}</g>` : '<path d="M164 86V70H216V86M170 70H210" stroke="#6b4a36" stroke-width="8" fill="none"/><path d="M168 66H212M176 66V44H204V66" stroke="#d4bfa2" stroke-width="4" fill="#3a2a30"/>'}</svg>`, line = (t, b) => `<div class="story">${esc(t)}</div>${btn('lnext', b, { c: 'go push' })}`;
    if (G.ls === 'b') return `${top_('마지막 이야기')}${art(G.li > 0)}${line(LAST.before[G.li], G.li + 1 < LAST.before.length ? '다음' : '춤추러 가자')}`;
    if (G.ls === 'r') return `${top_('마지막 춤')}<svg id="stage" class="stg"></svg>${line(LAST.after[G.li], G.li + 1 < LAST.after.length ? '다음' : '상 받기')}`;
    return `${top_(`마지막 춤 ${(G.dn || 0) + 1}/${dancePairs().length}`)}<svg id="stage" class="stg"></svg><div class="bar"><i id="bar"></i></div><p class="center" id="hint">${esc(LAST.dance)}</p><p class="soft small center">${i === j ? `${esc(josa(who[i], '이', '가'))} 두 짝을 춰요` : `${esc(who[i])} 왼짝 · ${esc(who[j])} 오른짝`}</p>${G.seat === 'aisle' && G.dn ? handTo([i, j]) : ''}`;
  },
  award: () => top_(TITLE) + (G.sh_award ? handTo(sides(0)[1]) : '') + prizeScreen(G.list, `${G.ch < 5 ? btn('nextShow', `다음 공연: ${sh(G.ch + 1).name}`, { c: 'go push' }) : ''}${btn('again1', '한 번 더', { c: G.ch < 5 ? 'alt' : 'go push' })}${btn('quit', '여기까지', { c: 'alt' })}${G.seat === 'aisle' && !G.sh_award ? btn('share', '건너편에도 보여 주기', { c: 'alt' }) : ''}`),
};
const dancePairs = () => who.length === 2 ? (G.seat === 'aisle' ? [[0, 0]] : [[0, 1]]) : who.length === 3 ? [[0, 1], [2, 0]] : [[0, 1], [2, 3]];

// =============================================================== 단추
const next = () => { if (G.r + 1 < G.n) { G.r++; startAct(); } else go('call'); };
const A = {
  toStage: () => go('stage'),
  toStage2: () => go('stage'),
  rec: () => perf?.rec(), stop: () => perf?.end(),
  replay: () => perf?.replay(),
  retry: () => go('stage', { tries: 1, rec: null }),
  send() { G.passes++; go('pick'); },
  look() { G.view = 1; G.autoplay = 1; go('pick'); },
  again() { if (G.view < 1 + AGAIN) { G.view++; G.autoplay = 1; go('pick'); } },
  opt(i) { G.pick = i; save('game', G); document.querySelectorAll('.opt').forEach(b => b.classList.toggle('on', +b.dataset.i === i)); q('#sure').disabled = false; },
  sure() { if (G.pick == null) return; if (G.kind === 'duet') return go('role'); score(); go('open'); },
  next,
  skip: () => toEnd(),
  share: () => go(G.at, { ['sh_' + G.at]: 1 }),
  toLast: () => go('last', { ls: 'b', li: 0, dn: 0, dr: [] }),
  lnext() {
    if (G.ls === 'b') return G.li + 1 < LAST.before.length ? go('last', { li: G.li + 1 }) : go('last', { ls: 'd', dn: 0 });
    if (G.ls === 'r') return G.li + 1 < LAST.after.length ? go('last', { li: G.li + 1 }) : toAward();
  },
  toAward,
  nextShow() { const ch = G.ch + 1; finish(); BASE.begin(ch); },
  again1() { const ch = G.ch; finish(); BASE.begin(ch); },
  quit() { finish(); toHome(); },
};

// =============================================================== 무대에 올라 녹화한다
let perf = null;
const peekMini = box => box && hold(box, { open: () => { box.classList.add('on'); box.innerHTML = sceneHtml(); if (G.at === 'script' && !G.peeked) { G.peeked = 1; save('game', G); const b = q('#toStage'); if (b) b.disabled = false; } }, shut: () => { box.classList.remove('on'); box.innerHTML = SHUT; } });
function mountStage() {
  const svg = q('#stage'), aisle = G.seat === 'aisle', duet2 = G.kind === 'duet' && G.rec, bar = q('#bar'), endB = q('#endBtn'), hint = q('#hint');
  const kit = makeStage(svg, { kind: G.kind === 'duet' ? 'duet' : G.kind, ch: G.ch, prop: G.prop, pad: 90, pups: duet2 ? [{ a: ACTORS[G.actor], x: 110, rec: G.rec }, { a: ACTORS[G.actor2], x: 250 }] : [{ a: ACTORS[G.actor], x: G.kind === 'duet' ? 110 : 150 }] });
  const live = kit.pups.length - 1; let ph = 'ready', n = 0, rec = [], endAt = REC_STEPS, travel = 0, last = null;
  const reset = () => { ph = 'ready'; n = 0; rec = []; endAt = REC_STEPS; travel = 0; kit.reset(); kit.curtain(false); kit.draw(); kit.tips(true); bar.style.width = '0'; endB.disabled = true; };
  const fin = () => {
    ph = 'done'; hd.ptr.release();
    if (duet2) { G.rec2 = rec; score(); return go('open'); }
    G.rec = rec; aisle ? go('check') : go('pick');
  };
  const tick = () => {
    if (!(n & 1)) rec.push(snap(hd.h));
    kit.tick(n, recAt(rec, n)); n++; kit.draw();      // 적은 값으로 센다. 그래야 다시 볼 때 똑같다
    if (!(n % 6)) bar.style.width = n / REC_STEPS * 100 + '%';
    if (!(n % 60) && n < REC_STEPS) hint.textContent = `발로만! ${(REC_STEPS - n) / 60}초 남았어요`;
    if (n === 180) endB.disabled = false;
    if (n >= endAt) { fin(); return false; }
  };
  const begin_ = () => { learn(['hand']); ph = 'rec'; kit.tips(false); kit.curtain(true); hint.textContent = '발로만! 10초 남았어요'; play(tick); };
  let drill = false, m = 0; const practice = () => {      // 통로: 건너편이 못 보니 녹화 전에 마음껏 만져 본다
    if (drill || ph !== 'ready') return; drill = true; kit.tips(false); kit.curtain(true); if (duet2) { m = 0; kit.reset(); }
    play(() => { if (ph !== 'ready') return drill = false; kit.tick(m++, hd.h); kit.draw(); if (!hd.ptr.count() && rest(kit) && (!duet2 || m > span(kit))) return drill = false; });
  };
  const hd = hands(svg, kit, live, {
    down: e => { last = e; if (ph === 'ready') aisle ? practice() : begin_(); },
    move: e => { if (last) travel += Math.hypot(e.x - last.x, e.y - last.y); last = e; },
    up: () => { if (ph === 'rec' && !aisle && !hd.ptr.count() && n < 60 && travel < 24) { halt(); reset(); hint.textContent = '신발을 짚으면 막이 올라가요.'; } },     // 대자마자 뗐으면 막을 도로 내린다
  });
  endB.disabled = true; kit.tips(true); if (!aisle && !duet2 && !seen.includes('hand')) shoeHands(svg, kit.pups[0].p.f.map(f => f.x).slice(G.kind === 'one' ? 1 : 0));
  perf = {
    rec() {      // 통로: 셋, 둘, 하나 뒤에 시작
      if (ph !== 'ready') return; halt(); drill = false; reset(); ph = 'count'; kit.tips(false); q('#recBtn').disabled = true; hint.textContent = '곧 막이 올라가요.'; let cd = 180; kit.big(3);
      play(() => { cd--; if (!(cd % 60)) kit.big(cd / 60 || ''); if (cd <= 0) { begin_(); return false; } });
    },
    end() { if (ph === 'rec' && n >= 180 && endAt === REC_STEPS) endAt = Math.min(REC_STEPS, n + 30); },     // 마지막 자세로 0.5초 더
    get n() { return n; }, get ph() { return ph; }, kit,
  };
  peekMini(q('#box'));
}
function mountScript() {      // 몰래 보기: 아래를 누르면 위에 대본이 뜬다
  peekOn(() => { G.peeked = 1; save('game', G); const b = q('#toStage'); if (b) b.disabled = false; return sceneHtml(); });
}
function mountCheck() { const kit = actKit(q('#stage'), G); perf = { replay: () => { halt(); replay(kit, 1); } }; replay(kit, 1); }
function mountPick() {
  const aisle = G.seat === 'aisle', fresh = aisle && G.view < 1, play1 = G.autoplay, kit = actKit(q('#stage'), G, 0, !fresh && !play1);
  perf = { kit };      // 다 돌 때까지 autoplay를 남겨 둔다. 보다가 화면이 꺼져도 첫눈을 잃지 않게
  if (fresh) kit.draw(); else if (play1) replay(kit, 1, () => { G.autoplay = 0; save('game', G); }); else kit.seek(span(kit));
}
function mountOpen() {
  const e = G.acts.at(-1), kit = actKit(q('#stage'), e); replay(kit, 1);
}
function mountCall() {
  let i = 0, tok = 0, kit; const svg = q('#stage');
  const show = () => {
    halt(); const e = G.acts[i], me = ++tok; if (!e) return;
    kit = actKit(svg, e); const s = SETS[e.kind][e.k].s[e.a];
    q('#ctitle').textContent = `${i + 1}막 〈${e.kind === 'duet' ? s[0] : s}〉`; q('#cwho').textContent = `${e.P.join(' · ')}${e.rec2 ? ' + ' + e.R.join(' · ') : ''}의 발`;
    replay(kit, 1.6, () => setTimeout(() => { if (me !== tok || G?.at !== 'call') return; if (i + 1 < G.acts.length) { i++; show(); } else { const b = q('#skipBtn'); b.textContent = '끝으로'; b.className = 'go push'; } }, 700));
  };
  svg.onclick = () => { if (i + 1 < G.acts.length) { i++; show(); } };
  show();
}

// =============================================================== 마지막 춤: 뒷굽 선생의 왼짝과 오른짝
const TINT = [s => s, s => s.replaceAll('#6e4a31', '#3f6a76').replaceAll('#8c7461', '#6a8c94')];
function danceKit(svg, recs, pad) {
  svg.setAttribute('viewBox', `0 0 360 ${300 + pad}`);
  svg.innerHTML = bgSvg('base', 4, pad) + recs.map((_, k) => `<g class="dp">${[0, 1].map(i => `<g>${TINT[k % 2](CRITIC(!!i))}</g>`).join('')}</g>`).join('') + '<g class="fg"><circle r="18" cx="-99" cy="-99" fill="#f3e3c7" opacity=".3"/><circle r="18" cx="-99" cy="-99" fill="#f3e3c7" opacity=".3"/></g>';
  const gs = [...svg.querySelectorAll('.dp')], fg = svg.querySelectorAll('.fg circle'), pairs = recs.map(() => [110, 250].map(x => ({ x, y: FLOOR, vx: 0, vy: 0, t: 0 })));
  const kit = {
    pups: [{ p: { f: pairs[0] || [], one: false } }], mark: (i, pt) => { fg[i].setAttribute('cx', pt ? pt.x : -99); fg[i].setAttribute('cy', pt ? pt.y : -99); },
    tick(n, live) { pairs.forEach((d, k) => { const hold = recs[k] ? recAt(recs[k], n) : live || [null, null]; d.forEach((s, i) => { const h = hold[i];
      if (h) { s.vx = (h.x - s.x) * .3; s.vy = (Math.min(h.y, FLOOR) - s.y) * .3; s.x += s.vx; s.y += s.vy; } else { s.vy += .5; s.y += s.vy; s.x += s.vx; s.vx *= .97; if (s.y > FLOOR) { s.y = FLOOR; s.vy = s.vy > 3 ? -s.vy * .45 : 0; } }
      s.x = clampN(s.x, 30, 330); s.t += (clampN(s.vx * .05, -.4, .4) - s.t) * .25; }); }); },
    draw() { pairs.forEach((d, k) => d.forEach((s, i) => gs[k].children[i].setAttribute('transform', `translate(${r1(s.x)} ${r1(s.y - 21)}) rotate(${r1(s.t * 57.3)}) scale(.65)`))); },
    reset() { pairs.forEach(d => d.forEach((s, i) => Object.assign(s, { x: i ? 250 : 110, y: FLOOR, vx: 0, vy: 0, t: 0 }))); },
  };
  kit.draw(); return kit;
}
function mountLast() {
  const svg = q('#stage'); if (!svg) return;
  if (G.ls === 'r') { const kit = danceKit(svg, G.dr, 0), total = Math.max(...G.dr.map(r => r.length * 2)) + 20; let n = 0; return void play(() => { kit.tick(n++); kit.draw(); return n < total; }); }
  const kit = danceKit(svg, [null], 90), bar = q('#bar'); let ph = 'ready', n = 0, rec = [];
  const hd = hands(svg, kit, 0, { down: () => { if (ph !== 'ready') return; ph = 'rec'; q('#hint').textContent = '춤춰요!'; play(() => {
    if (!(n & 1)) rec.push(snap(hd.h)); kit.tick(n, recAt(rec, n)); n++; kit.draw(); if (!(n % 6)) bar.style.width = n / 9 + '%';
    if (n >= 900) { hd.ptr.release(); const dn = (G.dn || 0) + 1; G.dr = [...G.dr, rec]; go('last', dn < dancePairs().length ? { ls: 'd', dn } : { ls: 'r', li: 0, dn }); return false; } }); } });
  perf = { hd, kit };
}

const GAME = {
  quiet: 1, title: TITLE, art: '', unit: '막', chUnit: '공연', again: SHOWS.length, chapters: [...SHOWS, MIX].map(s => ({ pic: s.pic, name: s.name, go: s.go })), medals: ['꽉 찼다', '성공', '썰렁'], taken: [],
  toy: toyHtml, toyOn,
  mount(at) { ({ script: mountScript, stage: mountStage, check: mountCheck, pick: mountPick, open: mountOpen, call: mountCall, last: mountLast, })[at]?.(); },
};
if (G?.S && ['rule', 'warm'].includes(G.at)) G.at = 'script';      // 옛 판의 규칙 카드·몸풀기에서 멈춘 저장은 그 막의 대본부터
boot();
