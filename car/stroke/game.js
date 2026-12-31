// 딱 한 획: 규칙·셈·화면. 기획은 docs/design2.md 4절, 뼈대 쓰는 법은 docs/quiet-api.md.
// 쓰는 글은 data.js. 이 파일은 data.js, common.js, quiet.js 다음에 붙는다.
const TOOL_KEYS = ['chalk', 'ruler', 'color', 'dots', 'blind'], RULER_OK = 'itzvlxq', CHALK = '#e8eadf';
const DROP_COLORS = [];                                  // 어두운 화면에서 헷갈려 뺀 색(그림으로 확인해서 정한다)
const COLS = COLORS.filter(c => !DROP_COLORS.includes(c[0]));
const COLNAME = { 빨: '빨강', 주: '주황', 노: '노랑', 초: '초록', 파: '파랑', 보: '보라', 분: '분홍', 갈: '갈색', 회: '회색', 하: '하양', 검: '검정' };
const NUM = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), $ = id => document.getElementById(id);

// ---- 이모지가 안 그려지는 폰: 빈 네모와 같으면 쓰지 않는다
const emojiOk = (() => {
  try {
    const x = Object.assign(document.createElement('canvas'), { width: 40, height: 40 }).getContext('2d', { willReadFrequently: true });
    const ink = s => { x.clearRect(0, 0, 40, 40); x.font = '28px sans-serif'; x.textBaseline = 'top'; x.fillText(s, 2, 2); const d = x.getImageData(0, 0, 40, 40).data; let h = 0; for (let i = 0; i < d.length; i += 4) h = (h * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7 + d[i + 3] * 11) | 0; return h; };
    const none = ink('\u{10FFFF}'); return s => ink(s) !== none;
  } catch { return () => true; }
})();
const USABLE = PICS.filter(p => emojiOk(p[0]));
const DIMMED = ['🌰', '🍃', '🍊'];                        // 색을 빼면 무엇인지 모르는 그림. 색이 켜지는 밤에만 쓴다
// 폰마다 이모지 색이 다르다(털실이 빨갛기도 파랗기도 하다). 이 폰에서 정말 그 색(이나 이웃한 색)으로 보이는 그림만 색의 밤에 쓴다
const KIN = { 빨: '빨주분', 주: '주빨노갈', 노: '노주갈', 초: '초', 파: '파보', 보: '보파분', 분: '분빨보', 갈: '갈주노', 회: '회하검', 하: '하회', 검: '검회' }, trueColor = {};
function colorOk(p) {
  if (p[0] in trueColor) return trueColor[p[0]];
  let hit = 0, all = 0;
  try {
    const x = Object.assign(document.createElement('canvas'), { width: 40, height: 40 }).getContext('2d'); x.font = '28px sans-serif'; x.textBaseline = 'top'; x.fillText(p[0], 2, 2);
    const d = x.getImageData(0, 0, 40, 40).data, rgb = COLORS.map(([k, h]) => [k, ...[1, 3, 5].map(j => parseInt(h.slice(j, j + 2), 16))]);
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { let k, best = 1e9; for (const c of rgb) { const v = (c[1] - d[i]) ** 2 + (c[2] - d[i + 1]) ** 2 + (c[3] - d[i + 2]) ** 2; if (v < best) best = v, k = c[0]; } all++; if (KIN[p[3]].includes(k)) hit++; }
  } catch {}
  return trueColor[p[0]] = !all || hit / all >= .35;
}
const em = i => PICS[G.cells[i].pi][0], never = i => em(i) === NEVER;

// ---- 판 만들기(4-4)
const two = p => [...p[2]].slice(0, 2), sameShape = (a, b) => two(a).some(c => two(b).includes(c)), sameColor = (a, b) => a[3] === b[3];
function poolFor(tool) {
  let l = USABLE; if (tool === 'ruler') l = l.filter(p => two(p).some(c => RULER_OK.includes(c)));
  if (tool === 'color' || tool === 'all') l = l.filter(p => COLS.some(c => c[0] === p[3]) && colorOk(p));
  if (tool !== 'color') l = l.filter(p => !DIMMED.includes(p[0]));
  return l;
}
function makeBoard({ n, per }, tool) {
  const same = tool === 'color' || tool === 'all' ? sameColor : sameShape, recent = load('recent', []).flat();
  let pool = poolFor(tool); const fresh = pool.filter(p => !recent.includes(p[0])); if (fresh.length >= n * 2) pool = fresh;     // 최근 두 칠판의 그림은 뺀다
  const pairs = (cs, s) => { const m = cs.filter(c => c.own === s).map(c => PICS[c.pi]); let q = 0; for (let i = 0; i < m.length; i++) for (let j = i + 1; j < m.length; j++) if (same(m[i], m[j])) q++; return q; };
  for (let need = 2; ; need--) for (let k = 0; k < 300; k++) {                  // 300번 안에 못 찾으면 짝을 하나씩 줄인다
    const cs = mixUp(mixUp(pool).slice(0, n).map((p, i) => ({ pi: PICS.indexOf(p), own: i < per ? 0 : i < 2 * per ? 1 : -1, st: 'live' }))).map((c, i) => ({ ...c, slot: i, ps: i }));
    if (pairs(cs, 0) >= need && pairs(cs, 1) >= need) return cs;
  }
}

// ---- 판의 셈
const chap = () => G.ch === 6 ? NIGHT : CHAPTERS[G.ch], board = () => chap().boards[G.b];
const live = (own) => G.cells.filter(c => c.st === 'live' && (own == null ? c.own >= 0 : c.own === own));
const boardOver = () => !live().length;
const nextD = () => live(1 - G.D).length ? 1 - G.D : G.D;                       // 한 편이 끝나면 다른 편만 긋는다
const blankStat = () => ({ combo: 0, right: 0, clean: 0, snatch: 0, long: 0, short: 999, brave: 0 });
const fitStat = () => who.map((_, i) => G.stat?.[i] || blankStat());
const colorOn = () => (G.res ? G.mark?.tool : G.tool) === 'color';

function startBoard() {
  const c = chap(), b = board(), kind = c.tool === 'any' ? TOOL_KEYS[rnd(5)] : c.tool, cells = makeBoard(b, kind);
  save('recent', [cells.map(x => PICS[x.pi][0]), ...load('recent', [])].slice(0, 2));
  Object.assign(G, { S: sides(G.r), D: first(), kind, tool: kind === 'all' ? null : kind, left: Object.fromEntries(TOOL_KEYS.map(k => [k, 2])), cells, t: 1, sleep: b.sleep, saved: 0, marks: [], said: ['', ''], sel: [], mark: null, undo: 0, peeked: false, hint: 0, res: null, anim: 0, show: 0, col: G.col || 0 });
  G.holder = G.D; G.dust = b.sleep ? -1 : nextDust();
}
// 먼지는 다음에 먹을 그림. lv가 높을수록 깨어난 그림에 앉기 쉽다. 똥에 앉으면 곧 옮긴다
function nextDust() {
  G.nv = 0; const L = G.cells.flatMap((c, i) => c.st === 'live' ? [i] : []), E = L.filter(i => !never(i)); if (!E.length) return -1;
  const A = E.filter(i => G.cells[i].own >= 0), from = A.length && rnd(1000) < load('lv', 0) * 100 ? A : L; let i = from[rnd(from.length)];
  if (never(i)) { G.nv = 1; i = E[rnd(E.length)]; } return i;
}
// 고른 그림을 판정하고 먹는다. 틀린 수가 k면 k+1입(먼지 앉은 그림을 살렸거나 지우개가 잘 땐 k입). 부르는 쪽이 G.res에 담는다
function judge(sel) {
  const D = G.D, cs = G.cells, sleeping = G.t <= G.sleep, right = sel.filter(i => cs[i].own === D), bad = sel.length - right.length, hit = right.includes(G.dust), ate = [], dust0 = G.dust;
  right.forEach(i => { cs[i].st = 'saved'; }); G.saved += right.length;
  const edible = () => cs.flatMap((c, i) => c.st === 'live' && !never(i) ? [i] : []), eat = i => { cs[i].st = 'eaten'; ate.push(i); };
  let bites = bad + (!sleeping && !hit ? 1 : 0);
  if (bites > bad && dust0 >= 0 && cs[dust0].st === 'live') { eat(dust0); bites--; }
  for (; bites > 0 && edible().length; bites--) { const e = edible(); eat(e[rnd(e.length)]); }
  const dust1 = G.t >= G.sleep ? nextDust() : -1; G.dust = dust1;
  return { D, sel: [...sel], right, bad, hit: hit && !sleeping, ate, dust0, dust1, sleeping, wake: !!G.sleep && G.t === G.sleep, never: G.nv };
}
function talkOf(r) {                                    // [지우개 표정, 말, 먹힌 칸]
  const T = [], k = r.right.length, up = r.sleeping ? 'sleep' : 'look';                // 여럿을 먹어도 말은 첫 입만 한다(나머지는 한꺼번에 꿀꺽)
  if (k >= 2) T.push(['eat', pool('combo' + Math.min(k, 4), COMBO[Math.min(k, 4)])]); else if (!k) T.push([up, pool('none', NONE)]);
  if (r.hit) T.push(['eat', pool('snatch', SNATCH)]); if (r.bad && k) T.push(['chew', pool('miss', MISS)]);
  r.ate.forEach((i, n) => T.push(['chew', n ? '' : EAT[em(i)] || pool('any', ANY), i]));
  if (r.never) T.push(['look', NEVER_SAY]); if (r.wake) T.push(['look', WAKE]);
  if (!T.some(t => t[1])) T.push([up, r.sleeping ? '쿨… 쿨…' : '꼬르륵.']);
  return T;
}

// ---- 획(100×54): 모양 정보와 그림
const r1 = v => Math.round(v), lineLen = pts => pts.reduce((s, p, i) => i ? s + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0, 0);
const lenOf = m => !m ? 0 : m.pts ? lineLen(m.pts) : m.lines ? m.lines.reduce((s, l) => s + Math.hypot(l[2] - l[0], l[3] - l[1]), 0) : 0;
const valid = m => !!m && !m.open && (m.pts ? lenOf(m) >= 8 : m.lines ? m.lines.length > 0 : m.dots ? m.dots.length > 0 : !!m.r);
const INK = 320;                                         // 몽당분필 하나로 그을 수 있는 길이. 판을 까맣게 칠하거나 글씨를 이어 쓰지 못하게
const stub = m => { const w = 24 * (1 - lenOf(m) / INK); return w < 1 ? '<text x="50" y="51" font-size="6" text-anchor="middle" fill="#f0d77a">분필이 다 닳았어요!</text>' : `<rect x="3" y="48" width="${w}" height="3" rx="1" fill="${CHALK}" opacity=".6"/>`; };
const blotZ = r => r <= 13 ? 1 : r <= 21 ? 2 : 3;
function markSvg(m, o = {}) {
  if (!m) return ''; const f = o.live ? '' : ' filter="url(#chalk)"', st = `fill="none" stroke="${CHALK}" stroke-linecap="round" stroke-linejoin="round"${f}`;
  if (m.pts) return m.pts.length < 2 ? `<circle cx="${m.pts[0][0]}" cy="${m.pts[0][1]}" r="2.5" fill="${CHALK}"/>` : `<path pathLength="1" d="M${m.pts.map(p => p.join(' ')).join('L')}" stroke-width="5" ${st}/>`;
  if (m.lines) return `<path d="${m.lines.map(l => `M${l[0]} ${l[1]}L${l[2]} ${l[3]}`).join('')}" stroke-width="4" ${st}/>`;
  if (m.dots) return m.dots.map(d => `<circle cx="${d[0]}" cy="${d[1]}" r="4" fill="${CHALK}"/>`).join('');
  return `<circle cx="50" cy="27" r="${m.r}" fill="${m.c}" opacity=".92" filter="url(#smudge)"/>`;
}
const rulerGfx = l => { const L = Math.hypot(l[2] - l[0], l[3] - l[1]), a = Math.atan2(l[3] - l[1], l[2] - l[0]) * 180 / Math.PI; return `<g transform="translate(${l[0]} ${l[1]}) rotate(${a})"><rect x="-3" y="1.500" width="${L + 6}" height="6" rx="1" fill="#d8c48a" opacity=".55"/><path d="${Array.from({ length: Math.floor(L / 4) + 1 }, (_, i) => `M${i * 4} 1.500v2`).join('')}" stroke="#7a6838" stroke-width=".5"/></g>`; };
const padHtml = (cls = '', o = {}) => `<div class="padw ${cls}"><svg id="pad" viewBox="0 0 100 54"><g id="prev" opacity=".4">${o.prev || ''}</g><g id="ink">${cls.includes('dark') ? '' : markSvg(G.mark, { live: o.live })}</g><g id="rg"></g></svg></div>`;
const frameSvg = m => `<svg viewBox="0 0 100 54"><rect width="100" height="54" fill="#1f2f28"/>${markSvg(m)}</svg>`;

// ---- 칠판 그림
const dustSvg = '<svg class="dust" viewBox="0 0 100 100">' + DUST + '</svg>';
const eraserSvg = (m, cls = 'er', id = 'er') => `<svg class="${cls}" id="${id}" viewBox="0 0 120 80" aria-hidden="true">${ERASER(m)}</svg>`;
const sleepMood = () => G.t <= G.sleep ? 'sleep' : 'look';
function boardHtml(view) {
  const b = board(), cols = b.n === 9 ? 3 : b.n === 20 ? 5 : 4, a = view === 'result' && G.anim ? G.res : null, bySlot = Array(b.n).fill(null);
  G.cells.forEach((c, i) => { if (c.st === 'live' || a && (a.right.includes(i) || a.ate.includes(i))) bySlot[view === 'draw' ? c.slot : c.ps] = i; });
  const dust = a ? a.dust0 : G.dust, tone = view !== 'draw' ? '' : G.cells.length > 16 ? ' tighter' : colorOn() ? ' tight' : '';
  return `<div class="bd${view === 'draw' ? ' draw' : ''}${colorOn() ? ' col' : ''}${tone}" style="--cols:${cols}">${bySlot.map(i => {
    if (i == null) return '<div class="c gone"></div>';
    const inner = `<span class="e">${em(i)}</span>${i === dust ? dustSvg : ''}`, sel = view === 'pick' && G.sel.includes(i) || a && a.sel.includes(i), miss = view === 'result' && !a && G.res.sel.includes(i);
    return view === 'pick' ? btn('cell', inner, { i, c: 'c' + (sel ? ' sel' : ''), fast: 1 }) : `<div class="c${sel ? ' sel' : ''}${miss ? ' bad' : ''}" data-i="${i}">${inner}</div>`;
  }).join('')}</div>`;
}
const ledgeHtml = () => { const a = G.anim && G.res ? G.res.right : []; return `<div class="ledge" id="ledge">${G.cells.flatMap((c, i) => c.st === 'saved' ? [`<span class="s${a.includes(i) ? ' ph' : ''}">${em(i)}</span>`] : []).join('')}<small>${G.saved ? '' : '살릴 그림 '}<b id="sv">${G.saved - a.length}</b>/${board().goal}</small></div>`; };
const statusRow = (mood, noEr) => `<div class="stat">${ledgeHtml()}${noEr ? '' : eraserSvg(mood || sleepMood())}</div>`;
const sideName = (s, a, b2) => josa(team(G.S[s]), a, b2);
const handLine = side => G.seat === 'aisle' ? handTo(G.S[side]) : '';
const showBtn = () => G.seat === 'aisle' ? btn('show', G.show ? '돌려받았어요' : '건너편에도 보여 주기', { c: 'alt' }) : '';
const showHead = () => G.show ? handTo(G.S[1 - (G.holder ?? 0)]) : '';

// ---- 규칙 차례
function ruleList() {
  const b = board(), L = [];
  if (G.t === 1) { L.push('draw'); if (TOOL_KEYS.includes(G.kind) && G.kind !== 'chalk' || G.kind === 'all') L.push(G.kind); if (b.move) L.push('move'); }
  if (G.t === (G.sleep ? G.sleep + 1 : 1)) L.push('dust');
  return L;
}
function toDraw() { const k = ruleNext(ruleList()); k ? go('rule', { rk: k, then: 'draw' }) : go('draw'); }
function toPick() { const k = ruleNext(['pick']); k ? go('rule', { rk: k, then: 'pick' }) : go('pick'); }
function shufflePlaces() {
  const l = live(null).concat(G.cells.filter(c => c.st === 'live' && c.own < 0)), slots = l.map(c => c.slot);
  if (!board().move || l.length < 2) return l.forEach(c => { c.ps = c.slot; });
  let p; do p = mixUp(slots); while (p.some((s, i) => s === slots[i])); l.forEach((c, i) => { c.ps = p[i]; });
}

// ---- 첫 화면 장난감: 칠판에 한 획을 그으면 싹싹이가 먹는다. 지우지 마시오 그림은 안 먹는다
function toy() {
  const pr = load('portrait', null), inner = (pr || []).map(m => markSvg(m)).join('');
  return `<svg id="toysvg" viewBox="0 0 320 160" role="img" aria-label="칠판과 지우개"><rect x="2" y="2" width="316" height="156" rx="12" fill="#4a3524"/><rect x="10" y="10" width="300" height="140" rx="6" fill="#1f2f28"/>
    ${pr ? `<g transform="translate(18 16) scale(1.12)"><rect width="100" height="54" fill="#26382f" stroke="#e8eadf" stroke-opacity=".5"/>${inner}</g><text x="74" y="92" text-anchor="middle" fill="#9cc7d8" font-size="17" font-family="Gamja Flower,sans-serif">지우지 마시오</text>` : ''}
    <g id="tink"></g><text id="tip" x="${pr ? 232 : 160}" y="${pr ? 60 : 70}" text-anchor="middle" fill="#b4c0b7" font-size="22" font-family="Gamja Flower,sans-serif">여기에 한 획!</text>
    <g id="ter" style="transform:translate(196px,76px)"><svg id="terf" width="108" height="72" viewBox="0 0 120 80">${ERASER('look')}</svg></g></svg>`;
}
function toyOn(el) {
  const svg = el.querySelector('svg'), ink = svg.querySelector('#tink'), er = svg.querySelector('#ter'), face = svg.querySelector('#terf'), tip = svg.querySelector('#tip');
  const mood = m => { face.innerHTML = ERASER(m); }, wait = ms => new Promise(r => setTimeout(r, ms)), slide = async (x, y) => { er.style.transition = 'transform .6s ease-in-out'; er.style.transform = `translate(${x}px,${y}px)`; await wait(640); };
  let path = null, pts = [], busy = 0;
  const eatAll = async () => {
    busy = 1;
    while (ink.children.length) {
      const all = [...ink.children], b = ink.getBBox(); mood('eat');
      await slide(clamp(b.x + b.width / 2 - 54, 10, 202), clamp(b.y + b.height / 2 - 36, 10, 78)); mood('chew'); navigator.vibrate?.(15);
      all.forEach(p => { p.style.transition = 'opacity .5s'; p.style.opacity = 0; }); await wait(800); all.forEach(p => p.remove());
    }
    mood('full'); await slide(196, 76); await wait(500); mood('look'); busy = 0;
  };
  pointers(svg, {
    down: e => { pts = [[r1(e.x), r1(e.y)]]; path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); path.setAttribute('fill', 'none'); path.setAttribute('stroke', CHALK); path.setAttribute('stroke-width', 5); path.setAttribute('stroke-linecap', 'round'); path.setAttribute('stroke-linejoin', 'round'); ink.append(path); tip.remove?.(); },
    move: e => { if (!path) return; pts.push([r1(e.x), r1(e.y)]); path.setAttribute('d', 'M' + pts.map(p => p.join(' ')).join('L')); },
    up: () => { if (!path) return; if (lineLen(pts) < 6) path.remove(); path = null; if (!busy && ink.children.length) eatAll(); },
  }, 1);
}

// ---- 게임 화면
const GAME = {
  quiet: 1, title: TITLE, art: '', unit: '칠판', chUnit: '밤', again: 6, medals: ['금도장', '은도장', '꼬르륵 도장'], taken: [],
  get chapters() { return CHAPTERS.every((_, i) => prog[i] != null) ? [...CHAPTERS, NIGHT] : CHAPTERS; },     // 여섯 밤을 다 보면 「아무 밤」이 큰 단추
  toy, toyOn,
  mount(at) { fit(); if (at === 'draw') mountDraw(); else if (at === 'finale' && G.f.k === 'draw') mountDraw(1); else if (at === 'pick') mountPick(); else if (at === 'result') mountResult(); },
};
const SHUT = '', secret = () => '', hasSecret = () => false, canRedo = () => ['draw', 'pick', 'result'].includes(G.at), ruleText = () => '';

// 규칙 글의 {그리는}·{맞힐}을 이름으로 채운다
const scrOf = k => fill(RULES[k].scr, { 그리는: esc(team(G.S[G.D])), 맞힐: esc(team(G.S[1 - G.D])), n: live(G.D).length });
const example = () => `<div class="eg"><svg viewBox="0 0 100 100"><path d="${SHAPE.w[1]}" fill="none" stroke="${CHALK}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg><b>→</b>${['🐍', '🌊', '🐛'].map(e => `<i>${e}</i>`).join('')}</div>`;
// 도움에 끼우는 것: 지금 할 일 한 줄과 규칙 다시 보기. 힌트는 그리는 화면에 있으니 자리를 알려 준다
GAME.help = () => {
  if (!canRedo()) return ''; const ks = [...ruleList(), G.at === 'draw' ? 'draw' : 'pick', G.sleep && G.t <= G.sleep ? '' : 'dust', G.kind !== 'chalk' ? G.kind : ''].filter((k, i, a) => k && a.indexOf(k) === i);
  const now = G.at === 'draw' ? `깨어난 그림을 닮은 획을 그어요. 안 떠오르면 돌아가서 💭 힌트를 눌러요.` : G.at === 'pick' ? `획과 닮은 그림을 ${live(G.D).length}개까지 골라요.` : '닮은 그림은 살아났고, 틀린 수만큼 지우개가 먹었어요.';
  return `<p class="bubble"><b>지금은</b> ${now}</p><details class="chs"><summary>규칙 다시 보기</summary>${ks.map(k => `<p class="bubble"><b>${RULES[k].name}</b><br>${scrOf(k)}</p>`).join('')}</details>`;
};

const recvView = (side, what) => `${top_(GAME.title)}${eraserSvg(sleepMood(), 'erbig', 'er')}${what === 'pick' && G.said[side] ? `<p class="said">${G.said[side]}</p>` : ''}${handLine(side)}${btn('got', what === 'pick' ? '받았어요, 고르러 가요' : '받았어요, 그리러 가요', { c: 'go push', now: 1 })}`;
const peekIdle = () => `<span>${G.hint ? '꾹 누르면 본보기도 함께 보여요' : '꾹 누르면 깨어난 그림이 보여요'}${G.seat === 'aisle' || !G.S ? '' : `<br><small class="soft">${esc(sideName(1 - G.D, '은', '는'))} 눈을 감아요.</small>`}</span>`;
// 힌트는 지금 도구로 할 수 있는 것만 보여 준다: 자는 곧은 모양, 점은 점 다섯, 색분필은 색
const hintTile = () => {
  const p = PICS[G.cells[G.hintFor].pi], t = G.tool, k = t === 'ruler' && [...p[2]].find(c => RULER_OK.includes(c)) || p[2][0], pic = `<i class="pk">${p[0]}</i>`;
  if (t === 'color') return `<span class="hs">${pic}<b class="hb" style="background:${COLS.find(c => c[0] === p[3])[1]};width:${10 + p[4] * 6}px;height:${10 + p[4] * 6}px"></b></span>`;
  return `<span class="hs">${pic}<svg viewBox="0 0 100 100"><path d="${SHAPE[k][1]}" fill="none" stroke="${CHALK}" stroke-width="${t === 'dots' ? 17 : 9}" stroke-linecap="round" stroke-linejoin="round"${t === 'dots' ? ' pathLength="4" stroke-dasharray="0 1"' : ''}/></svg></span>`;
};
// 단추 안에 제 그림을 보인다. 먼지 앉은 것(곧 먹힐 것)은 여기서도 먼지가 보인다
const peekHtml = () => {
  const a = live(G.D).map(c => G.cells.indexOf(c)), hi = G.hint ? G.hintFor : -1, size = Math.min(40, Math.floor((216 - 6 * a.length - (hi >= 0 ? 34 : 0)) / a.length));
  return `<span class="pks" style="--pk:${size}px">${a.map(i => i === hi ? hintTile() : `<i class="pk${i === G.dust ? ' dusty' : ''}">${em(i)}</i>`).join('')}</span>`;
};
const toolRow = () => {
  const open = TOOL_KEYS.filter(k => G.left[k] > 0), ks = open.length ? open : ['chalk'];
  return `<div class="tl">${ks.map(k => `<button class="alt${G.tool === k ? ' on' : ''}" data-a="tool" data-i="${TOOL_KEYS.indexOf(k)}"${G.mark ? ' disabled' : ''}>${TOOLS[k].pic}<small>${open.length ? G.left[k] : '∞'}</small></button>`).join('')}</div>`;
};
const swatches = () => `<div class="sw">${COLS.map(([k, hex], i) => `<button class="swb${G.col === i ? ' on' : ''}" data-a="col" data-i="${i}" style="--c:${hex};--ink:${/[노하]|분|회/.test(k) ? '#1b2320' : '#f6f2e6'}" aria-label="${COLNAME[k]}">${k}</button>`).join('')}</div>`;
const blindText = () => valid(G.mark) ? '그었어요! 뭐가 나올까?' : '깜깜해요. 그래도 한 획!';
const lockText = () => !G.tool ? '도구를 골라요' : !G.peeked ? '먼저 아래 단추를 꾹 눌러<br>깨어난 그림을 봐요' : '';

const V = {
  intro: () => { const c = chap(), b = c.boards[0]; return `${top_(GAME.title)}${eraserSvg('look', 'erbig', 'er')}<h2 class="center">${G.ch + 1 > 6 ? c.name : `${G.ch + 1}밤 · ${c.name}`}</h2>${c.intro.split('\n').map(t => `<p>${esc(t)}</p>`).join('')}<p class="soft small">그림 ${b.goal}개를 살리면 이겨요. ${b.gold}개면 금도장.</p>${btn('start', c.go, { c: 'go push' })}`; },
  rule: () => ruleScreen(G.rk).replace(RULES[G.rk].scr, () => scrOf(G.rk)).replace('</p></div>', () => `</p>${G.rk === 'draw' ? example() : ''}</div>`),
  draw: () => {
    const D = G.D, near = G.seat !== 'aisle'; if (!near && G.holder !== D) return recvView(D, 'draw');
    const b = board(), blind = G.tool === 'blind', n = live(D).length, lock = lockText();
    return `${top_(`${esc(sideName(D, '이', '가'))} 그려요`)}${statusRow()}${G.kind === 'all' ? toolRow() : ''}${boardHtml('draw')}
      <div style="position:relative">${padHtml((G.tool === 'color' ? 'cs ' : 'mid ') + (blind ? 'dark' : ''), { live: 1 })}${lock || blind ? `<div class="lock" id="lock">${lock || blindText()}</div>` : ''}</div>
      ${G.tool === 'color' ? swatches() : ''}<div class="pr"><button class="peek" id="box" aria-label="꾹 누르면 깨어난 그림 ${n}개가 보여요">${peekIdle()}</button><button class="hintb" data-a="hint">💭<br>${G.hint ? '다른 힌트' : '힌트'}</button></div>
      <div class="row">${G.tool && TOOLS[G.tool].undo ? btn('undo', '다시 긋기', { c: 'alt', now: 1, off: !G.mark || G.undo >= TOOLS[G.tool].undo }) : ''}${btn('done', '다 그었어요', { c: 'go', now: 1, off: !valid(G.mark) || !G.peeked, id: 'go' })}</div>`;
  },
  pick: () => {
    const g = 1 - G.D, near = G.seat !== 'aisle'; if (!near && G.holder !== g) return recvView(g, 'pick');
    const cap = live(G.D).length;
    return `${top_(`${esc(sideName(g, '이', '가'))} 살려요`)}${statusRow()}<p class="eyes">${esc(sideName(G.D, '은', '는'))} 아무것도 모르는 얼굴을 해요.</p>
      ${padHtml('sm')}${boardHtml('pick')}<p class="cnt" id="cnt">${cntText()}</p>${btn('save', '살려 줘!', { off: !G.sel.length, id: 'go' })}`;
  },
  result: () => {
    const r = G.res, last = r.talk.findLast(t => t[1]), end = boardOver();
    return `${top_('지우개 시간')}${statusRow('', 1)}${boardHtml('result')}<div class="eat">${eraserSvg(G.anim ? sleepMood() : r.over ? 'full' : G.t < G.sleep ? 'sleep' : 'look', 'erbig', 'er')}<div class="bub" id="bub">${G.anim ? (r.sleeping ? '쿨… 쿨…' : '어디 보자…') : esc(last ? last[1] : '')}</div></div>
      ${G.anim ? btn('next', '빨리 보기', { c: 'alt push', id: 'go' }) : sumHtml(r) + btn('next', end ? '끝' : `${esc(josa(team(G.S[nextD()]), '이', '가'))} 그을 차례`, { c: 'go push', id: 'go' })}`;
  },
  wall: () => `${top_('획 모음')}<h2 class="center">오늘의 획 모음</h2>${statusRow('moved')}${showHead()}${lostHtml()}<div class="wall">${G.marks.map(m => `<figure>${frameSvg(m.m)}<figcaption>〈${esc(m.title)}〉</figcaption></figure>`).join('')}</div>${showBtn()}${btn('wallNext', G.b < chap().boards.length - 1 ? '이어서 큰 칠판으로' : '다음', { c: 'go push stick' })}`,
  end: () => { const c = chap(), b = board(); return `${top_(c.name)}${showHead()}${resultScreen({ head: G.win ? '창틀이 꽉 찼어요' : '지우개가 배불러요', big: GAME.medals[G.k], rows: [['살린 그림', `${G.saved}개`], ['목표', `${b.goal}개`]], foot: `${eraserSvg(G.win ? 'moved' : 'full', 'erbig', 'er')}<p class="tale">${esc(G.win ? c.win : c.lose)}</p>${c.clue ? `<p class="clue">${esc(c.clue)}</p>` : ''}${showBtn()}${btn(G.ch === 5 ? 'fin' : 'award', G.ch === 5 ? '싹싹이에게 가요' : '상 받기', { c: 'go push stick' })}` })}`; },
  finale: () => {
    const f = G.f, n = G.all.length;
    if (f.k === 'draw') return `${top_(GAME.title)}<h2 class="center">${esc(G.all[f.i])}, 한 획!</h2><p class="said">${FINALE.draw}</p>${eraserSvg('look', 'er', 'er').replace('class="er"', 'class="er" style="margin:auto;width:84px;height:56px"')}${padHtml('', { live: 1, prev: G.portrait.map(m => markSvg(m)).join('') })}<p class="cnt">${f.i + 1} / ${n}</p><div class="row">${btn('fundo', '다시 긋기', { c: 'alt', now: 1 })}${btn('fdone', f.i + 1 < n ? '다 그었어요' : '다 그렸어요', { c: 'go', now: 1, off: !valid(G.mark), id: 'go' })}</div>`;
    const L = FINALE[f.k], last = f.i + 1 >= L.length;
    return `${top_(GAME.title)}${eraserSvg(f.k === 'before' ? (f.i < 2 ? 'look' : 'sleep') : f.i ? 'moved' : 'look', 'erbig', 'er')}<p class="line">${esc(L[f.i])}</p>${btn('fnext', last ? (f.k === 'before' ? '싹싹이를 그려요' : '상 받기') : '다음', { c: 'go push' })}`;
  },
  award: () => `${top_(GAME.title)}${showHead()}${prizeScreen(G.list, `${showBtn()}${btn('nextNight', G.ch >= 5 ? '아무 밤으로' : '다음 밤', { c: 'go push' })}<div class="row">${btn('again', '한 번 더', { c: 'alt' })}${btn('stop', '여기까지', { c: 'alt' })}</div>`)}`,
};
// 결과 한 줄과 목표를 넘긴 순간. 먹힌 것이 깨어난 그림이었는지는 말하지 않는다
const sumHtml = r => { const b = board(), was = G.saved - r.right.length, hit = g => was < g && G.saved >= g; return `<p class="sum">${hit(b.gold) ? '<b>금도장이에요!</b><br>' : hit(b.goal) ? `<b>목표를 채웠어요!</b> ${b.gold - G.saved}개 더 살리면 금도장.<br>` : ''}살린 그림 ${r.right.length} · 틀린 그림 ${r.bad} · 먹힌 그림 ${r.ate.length}</p>`; };
// 끝나면 밝힌다: 깨어났는데 먹힌 그림들
const lostHtml = () => { const l = G.cells.flatMap((c, i) => c.own >= 0 && c.st === 'eaten' ? [em(i)] : []); return l.length ? `<p class="lost"><small>깨어났지만 먹힌 그림</small> ${l.map(e => `<i>${e}</i>`).join('')}</p>` : ''; };
const cntText = () => G.sel.length ? `${G.sel.map(i => PICS[G.cells[i].pi][1]).join(', ')}<br>지금 ${G.sel.length}개 · ${live(G.D).length}개까지 골라요` : `하나는 골라요. 틀려도 하나 더 먹힐 뿐이에요. (${live(G.D).length}개까지)`;

// ---- 단추
const A = {
  ruled() { learn([G.rk]); G.then === 'pick' ? toPick() : toDraw(); },
  start() { startBoard(); toDraw(); },
  tool(i) { if (G.mark) return; G.tool = TOOL_KEYS[i]; save('game', G); render(); },
  col(i) { G.col = i; if (G.mark?.tool === 'color') G.mark.c = COLS[i][1]; save('game', G); render(); },
  hint() {                                              // 누를 때마다 제 그림을 차례로. 닮은 짝이 많은 그림부터(한 획에 여럿을 배우게)
    const a = G.cells.flatMap((c, i) => c.own === G.D && c.st === 'live' ? [i] : []), P = i => PICS[G.cells[i].pi], same = colorOn() ? sameColor : sameShape, kin = i => a.filter(j => same(P(i), P(j))).length;
    a.sort((i, j) => kin(j) - kin(i)); G.hint++; G.hintFor = a[(G.hint - 1) % a.length]; save('game', G); render();
  },
  undo() { const T = TOOLS[G.tool]; if (!G.mark || G.undo >= T.undo) return; G.undo++; G.mark = null; save('game', G); render(); },
  got() { G.holder = G.at === 'pick' ? 1 - G.D : G.D; save('game', G); render(); },
  done() {
    const m = G.mark; if (!valid(m) || !G.peeked) return; G.tool = m.tool; G.left[m.tool] = Math.max(0, G.left[m.tool] - 1);
    const len = lenOf(m); for (const i of G.S[G.D]) { const s = G.stat[i]; if (len) { s.long = Math.max(s.long, Math.max(len / 100, .5)); s.short = Math.min(s.short, len); } }
    shufflePlaces(); G.sel = []; toPick();
  },
  cell(i) {
    const cap = live(G.D).length, at = G.sel.indexOf(i), el = app.querySelector(`[data-a=cell][data-i="${i}"]`);
    if (at < 0 && G.sel.length >= cap) { el?.animate([{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], 200); return; }
    at < 0 ? G.sel.push(i) : G.sel.splice(at, 1); el?.classList.toggle('sel', at < 0); el?.setAttribute('aria-pressed', at < 0);
    $('cnt').innerHTML = cntText(); $('go').disabled = !G.sel.length; save('game', G);
  },
  save() {
    if (!G.sel.length) return; const m = G.mark, r = judge(G.sel), D = G.S[G.D], g = G.S[1 - G.D], k = r.right.length;
    for (const i of D) G.stat[i].combo = Math.max(G.stat[i].combo, k);
    for (const i of g) { const s = G.stat[i]; s.right += k; s.clean += r.bad ? 0 : 1; s.snatch += r.hit ? 1 : 0; s.brave = Math.max(s.brave, r.sel.length); }
    const names = r.right.map(i => PICS[G.cells[i].pi][1]);
    G.marks.push({ m, title: names.length ? names.join('이자 ') : pool('notitle', NOTITLE) });
    G.said[G.D] = k ? `지난 획으로 ${josa(NUM[k] || k + '개', '을', '를')} 살렸대요.` : '지난 획에서는 살아난 그림이 없었대요.';
    r.talk = talkOf(r); r.over = boardOver(); G.res = r; G.holder = 1 - G.D; navigator.vibrate?.(r.ate.length ? 15 : 0); go('result', { anim: 1 });
  },
  next() {
    if (G.anim) { if (performance.now() - animT0 < 1200) return; document.querySelectorAll('.fly').forEach(e => e.remove()); G.anim = 0; save('game', G); return render(); }      // 빨리 보기. 연달아 누른 손가락에 결과가 날아가지 않게
    if (boardOver()) { G.r++; save('r', G.r); return go('wall'); }
    Object.assign(G, { t: G.t + 1, D: nextD(), sel: [], mark: null, undo: 0, peeked: false, hint: 0, hintFor: null, res: null, anim: 0, tool: G.kind === 'all' ? null : G.kind }); toDraw();
  },
  show() { G.show = G.show ? 0 : 1; G.holder = 1 - (G.holder ?? 0); save('game', G); render(); scrollTo(0, 0); },
  wallNext() {
    const c = chap(), b = board(), win = G.saved >= b.goal; if (!b.sleep) save('lv', clamp(load('lv', 0) + (win ? 1 : -1), 0, 4));   // 첫 칠판은 배우는 자리라 lv에 안 넣는다
    if (G.b < c.boards.length - 1) { G.b++; startBoard(); return toDraw(); }
    const k = G.saved >= b.gold ? 0 : win ? 1 : 2; if (G.ch < 6) medal(G.ch, k); go('end', { win, k, show: 0 });
  },
  fin() { go('finale', { f: { k: 'before', i: 0 }, portrait: [], mark: null, show: 0 }); },
  fnext() { const f = G.f; if (f.i + 1 < FINALE[f.k].length) return go('finale', { f: { k: f.k, i: f.i + 1 } }); if (f.k === 'before') return go('finale', { f: { k: 'draw', i: 0 }, mark: null }); A.award(); },
  fundo() { G.mark = null; save('game', G); render(); },
  fdone() { if (!valid(G.mark)) return; G.portrait.push(G.mark); const i = G.f.i + 1; if (i < G.all.length) return go('finale', { f: { k: 'draw', i }, mark: null }); save('portrait', G.portrait); go('finale', { f: { k: 'after', i: 0 }, mark: null }); },
  award() { G.list = prizes(PRIZES, G.stat); go('award'); },
  nextNight() { const c = Math.min(6, G.ch + 1); finish(); begin(c); },
  again() { const c = G.ch; finish(); begin(c); },
  stop() { finish(); toHome(); },
};

function begin(ch) { G = { ...crewNow(), ch, b: 0, r: load('r', 0), stat: who.map(blankStat), col: 0 }; go('intro'); }
function redo() { G.stat = fitStat(); startBoard(); toDraw(); }

// ---- 칸 크기: 화면에 남는 만큼 키우고 모자라면 줄인다. 그림이 커야 무엇인지 알아본다
function fit() {
  const bd = app.querySelector('.bd'); if (!bd) return; bd.style.removeProperty('--ch');
  const now = parseFloat(getComputedStyle(bd).getPropertyValue('--ch')), rows = Math.ceil(bd.children.length / getComputedStyle(bd).gridTemplateColumns.split(' ').length);
  app.style.minHeight = '0'; const free = innerHeight - app.offsetHeight; app.style.minHeight = '';
  const ch = clamp(Math.floor(now + (free - 2) / rows), G.at === 'pick' ? 48 : 30, G.at === 'result' ? 64 : 76); bd.style.setProperty('--ch', ch + 'px');
  bd.style.setProperty('--ef', Math.floor(Math.min(ch * .8, bd.children[0].offsetWidth * .72)) + 'px');
}
addEventListener('resize', () => { if (!home && over == null) fit(); });

// ---- 그리는 판. 손을 대는 동안만 움직이고, 획은 G.mark에 적는다
function mountDraw(fin) {
  const svg = $('pad'); if (!svg) return;
  if (G.mark && !valid(G.mark)) { if (G.mark.open) { G.mark.lines.pop(); delete G.mark.open; } if (!valid(G.mark)) G.mark = null; }      // 긋다가 끊긴 획은 버린다. 남으면 더 못 긋는다
  const ink = svg.querySelector('#ink'), rg = svg.querySelector('#rg'), tool = fin ? 'chalk' : G.tool, go_ = $('go'), undo = document.querySelector('[data-a=undo]'), lock = $('lock');
  const ready = () => fin || G.tool && G.peeked, blind = tool === 'blind';
  const paint = () => { if (!blind) ink.innerHTML = markSvg(G.mark, { live: 1 }); else if (G.peeked) lock.textContent = blindText(); if (tool === 'chalk' || blind) rg.innerHTML = stub(G.mark); go_.disabled = !valid(G.mark) || !ready(); if (undo) undo.disabled = !G.mark || G.undo >= TOOLS[G.tool].undo; };
  const finish_ = () => { if (G.mark?.pts && lenOf(G.mark) < 8) G.mark = null; rg.innerHTML = ''; paint(); save('game', G); };
  let t0 = 0, stop = null, on = 0;                         // on: 지금 이 손가락이 획을 긋는 중
  pointers(svg, {
    down: e => {
      if (!ready() || e.i) return; const p = [r1(e.x), r1(e.y)], had = G.mark;
      if (tool === 'chalk' || tool === 'blind') { if (G.mark) return; G.mark = { tool, pts: [p] }; }
      else if (tool === 'ruler') { const L = G.mark?.lines || []; if (L.length >= 3) return; G.mark = { tool, lines: [...L, [...p, ...p]], open: 1 }; }
      else if (tool === 'dots') { const D = G.mark?.dots || []; if (D.length >= 5) return; G.mark = { tool, dots: [...D, p] }; navigator.vibrate?.(6); save('game', G); }
      else if (tool === 'color') { if (G.mark) return; t0 = performance.now(); G.mark = { tool, c: COLS[G.col][1], r: BLOT.small, z: 1 }; stop = play(() => { const t = performance.now() - t0; G.mark.r = Math.round((BLOT.small + (BLOT.big - BLOT.small) * Math.min(1, t / BLOT.ms)) * 10) / 10; paint(); return t < BLOT.ms; }); }
      on = G.mark !== had; paint();
    },
    move: e => {
      const m = G.mark; if (!m || e.i || !on) return;
      if (m.pts) { const l = m.pts.at(-1), x = r1(e.x), y = r1(e.y); if (Math.abs(x - l[0]) + Math.abs(y - l[1]) >= 1) { const far = Math.hypot(x - l[0], y - l[1]), room = INK - .5 - lenOf(m); if (room <= 2) return; if (far > room) { m.pts.push([r1(l[0] + (x - l[0]) * (room - 1) / far), r1(l[1] + (y - l[1]) * (room - 1) / far)]); return paint(); } m.pts.push([x, y]); if (m.pts.length > 200) m.pts = m.pts.filter((_, i, a) => i % 2 === 0 || i === a.length - 1); } }
      else if (m.open) { const l = m.lines.at(-1); l[2] = r1(e.x); l[3] = r1(e.y); rg.innerHTML = rulerGfx(l); }
      paint();
    },
    up: e => {
      const m = G.mark; if (!m || !on) return; on = 0;
      if (m.open) { const l = m.lines.at(-1); delete m.open; if (Math.hypot(l[2] - l[0], l[3] - l[1]) < 8) { m.lines.pop(); if (!m.lines.length) G.mark = null; } }
      if (m.tool === 'color') { stop?.(); m.r = Math.round((BLOT.small + (BLOT.big - BLOT.small) * Math.min(1, (performance.now() - t0) / BLOT.ms)) * 10) / 10; m.z = blotZ(m.r); }
      finish_();
    },
  }, 1);
  if (fin) return paint();
  const box = $('box');
  paint();
  hold(box, {
    open: () => { box.classList.add('on'); box.innerHTML = peekHtml(); },
    shut: () => { box.classList.remove('on'); box.innerHTML = peekIdle(); },
    seen: () => { if (!G.peeked) { G.peeked = true; save('game', G); if (G.tool && !blind) lock?.remove(); paint(); } },
  });
}
document.addEventListener('visibilitychange', () => { if (document.hidden && $('box')?.classList.contains('on')) render(); });   // 꾹 누른 채 앱을 바꾸면 비밀을 치운다

// ---- 고르기: 그림이 자리를 바꾸고 획이 다시 그려진다
function mountPick() {
  const bd = app.querySelector('.bd'), p = app.querySelector('#ink path[pathLength]'); if (!bd) return;
  if (board().move) [...bd.children].forEach((el, k) => {
    const i = el.dataset.i; if (i == null) return; const c = G.cells[i], from = bd.children[c.slot].getBoundingClientRect(), to = el.getBoundingClientRect();
    if (c.slot !== k) el.animate([{ transform: `translate(${from.left - to.left}px,${from.top - to.top}px)` }, { transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.3,.7,.3,1)' });
  });
  p?.animate([{ strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDasharray: 1, strokeDashoffset: 0 }], { duration: 700 });
  app.querySelectorAll('#ink circle').forEach(c => c.animate([{ opacity: 0 }, { opacity: 1 }], 500));
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && G?.at === 'pick') render(); });

// ---- 결과: 맞으면 색이 돌아와 창틀로 뛰어오르고, 틀리면 부르르, 지우개가 먹는다
function seq(list, done) {
  let t = 0, k = 0; list.sort((a, b) => a[0] - b[0]);
  return play(() => { t += 1000 / 60; while (k < list.length && list[k][0] <= t) list[k++][1](); if (k >= list.length) { done(); return false; } });
}
let animT0 = 0;
function mountResult() {
  if (!G.anim) return; animT0 = performance.now(); const r = G.res, cellEl = i => app.querySelector(`.c[data-i="${i}"]`), er = $('er'), bub = $('bub'), ledge = $('ledge'), slots = [...ledge.querySelectorAll('.ph')];
  const mood = m => { er.innerHTML = ERASER(m); }, say = s => { bub.textContent = s; };
  const fly = (el, to, o) => {
    const a = el.getBoundingClientRect(), b = to.getBoundingClientRect(), f = document.createElement('div'), size = a.height * .7; f.className = 'fly'; f.innerHTML = el.querySelector('.e').outerHTML; const e = f.firstChild;
    Object.assign(f.style, { left: a.left + a.width / 2 - size / 2 + 'px', top: a.top + a.height / 2 - size / 2 + 'px', width: size + 'px', height: size + 'px' }); e.style.fontSize = size + 'px'; if (o.color) e.style.filter = 'none';
    document.body.append(f); el.style.visibility = 'hidden'; const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    f.animate(o.jump ? [{ transform: 'none' }, { transform: `translate(${dx * .5}px,${dy * .5 - 50}px) scale(1.35) rotate(-12deg)`, offset: .5 }, { transform: `translate(${dx}px,${dy}px) scale(${24 / size})` }] : [{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px,${dy}px) scale(.15)`, opacity: .2 }], { duration: o.jump ? 650 : 480, easing: 'ease-in' }).onfinish = () => { f.remove(); o.then?.(); };
  };
  const steps = []; let t = 350, jump = 0;
  mood(sleepMood());
  for (const i of r.sel) { const ok = r.right.includes(i), n = jump; if (ok) jump++; steps.push([t, () => { const el = cellEl(i); if (!el) return; if (ok) { el.classList.remove('sel'); fly(el, slots[n], { jump: 1, color: 1, then: () => { slots[n]?.classList.remove('ph'); if ($('sv')) $('sv').textContent = G.saved - r.right.length + n + 1; } }); } else { el.classList.remove('sel'); el.classList.add('bad'); navigator.vibrate?.(8); el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-5px) rotate(-4deg)' }, { transform: 'translateX(5px) rotate(4deg)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], 380); } }]); t += r.sel.length > 3 ? 280 : 380; }
  t += 350;
  for (const [m, s, i] of r.talk) {
    steps.push([t, () => { mood(m); if (s) say(s); }]);
    if (i != null) { steps.push([t + 250, () => { const el = cellEl(i); navigator.vibrate?.(15); if (el) fly(el, er, {}); }]); t += s ? 1000 : 180; } else t += 1000;
  }
  steps.push([t, () => { const d = cellEl(r.dust1); if (d && !d.querySelector('.dust')) { d.insertAdjacentHTML('beforeend', dustSvg); d.querySelector('.dust').animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], 400); } cellEl(r.dust0)?.querySelector('.dust')?.remove(); mood(r.over ? 'full' : G.t < G.sleep ? 'sleep' : 'look'); }]);
  steps.push([t + 450, () => {}]); seq(steps, () => { G.anim = 0; save('game', G); render(); });
}

boot();
