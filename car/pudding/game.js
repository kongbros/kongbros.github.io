// 「강아지가 먹었어!」: 규칙과 화면은 docs/design4.md 5절. 글·셈·그림은 data.js.
// 비밀(누가 몇 개 먹었나)은 G에 글자로 두지 않는다. 메모리의 SEC에만 두고, 저장은 길이가 늘 같은 봉한 덩이(G.sx) 하나다(눈길만 막는 봉인).
const $ = id => document.getElementById(id), F = fill, one = l => l[rnd(l.length)], nm = i => esc(who[i]), tn = (i, x = '') => `<b class="tn${x}" style="color:${EATERS[i]}">${nm(i)}</b>`;
// {이름}·{이름이} 자리에 색 이름표를 넣는다. 조사는 받침을 보고 고른다
const nf = (s, i, o = {}) => F(s, o).replace(/\{이름([은는이가을를과와]?)\}/g, (_, j) => tn(i) + (j ? JOSA[j][+!jong(who[i])] : ''));

// ---- 이 밤의 비밀. 저장은 sync()가 한다
let SEC = {};
const xor = (s, k) => Array.from(s, (c, i) => String.fromCharCode(c.charCodeAt(0) ^ k.charCodeAt(i % k.length))).join('');
const seal = o => btoa(xor(JSON.stringify(o).padEnd(900), G.key)), sync = () => { G.sx = seal(SEC); save('game', G); };

// 처음 한 번만 나오는 말과, 손가락이 모자랄 때 쓰는 다른 길(문을 열어 둔 채 먹고 [닫기]). 도움에 스위치가 있다
const LINE2 = {
  latch: '여기를 톡 누르면 문이 열려요', latchOn: '푸딩을 톡! 다 먹으면 여기를 눌러 문을 닫아요', shut: '문 닫기',
  helpDoor: on => on ? '지금은 톡 눌러 문 여닫기 · 꾹 누르기로 바꾸기' : '손가락이 모자라요? 톡 눌러 문 여닫기로 바꾸기',
  say: '이렇게 말해 봐요', sayOf: '먼저 돌아가며 말하고, 말한 수를 눌러요',
  // 말로 겨루는 화면에서 폰이 건네는 한 줄. 재촉하지 않는다
  talk: {
    dawn: ['“누가 먹었는지 눈을 보고 말해 봐.”', '“나는 약속대로 하나만 먹었어.”', '“뭉치가 수상하지 않아?”', '“다들 시치미 떼는 얼굴인데…”'],
    say: ['“내가 열었을 땐 ○개였어.”', '“나는 ○개 봤어. 진짜야.”', '“열어 보니 ○개였는데?”', '“내 앞에서 벌써 ○개였어.”'],
    point: ['“나는 ○○가 수상해. 왜냐하면…”', '“말이 안 맞는 사람이 있어.”', '“뭉치 탓은 아닌 것 같은데?”', '“하나, 둘, 셋 하고 같이 가리키자.”'],
  },
  talkHead: { dawn: '먼저 한마디 해 봐요', say: '이렇게 말해 봐요', point: '이유를 말하고 가리켜요' },
  biggest: '가장 큰 뻥은 {이름}! “{c}개였어”라더니 사실은 {s}개',
};
const REPLAY2 = { title: '🌙 밤에 있었던 일…' };
const talkLine = k => `<p class="tkl"><small>${LINE2.talkHead[k]}</small>${LINE2.talk[k][(G.night + G.ch) % LINE2.talk[k].length]}</p>`;

const GAME = { quiet: 1, title: TITLE, art: '', unit: '밤', chUnit: '번', chapters: TALES.map(({ pic, name, go }) => ({ pic, name, go })), medals: MEDALS, taken: [DOG_NAME], min: 2, toy: () => `<div class="fr toyf">${FRIDGE_DOOR}</div>`, toyOn, mount, help: () => btn('door', LINE2.helpDoor(latch()), { c: 'alt' }) };
const SHUT = '', secret = () => '', hasSecret = () => false, canRedo = () => ['open', 'dawn', 'say', 'told', 'point'].includes(G.at), ruleText = () => '';
const now_ = () => TALES.find(t => t.id === G.t), lastN = () => G.night === nightsOf(who.length) - 1, two = () => who.length === 2, look = k => puddingSvg(k === 'gold' ? 2 : lastN() ? 1 : 0), latch = () => load('door', 0);

function begin(ch) {
  G = { ...crewNow(), names: who.join(), ch, night: 0, key: Array.from({ length: 16 }, () => String.fromCharCode(33 + rnd(90))).join(''), pts: who.map(() => 0), dogAte: 0, calmN: 0, stats: who.map(() => ({ sly: 0, lie: 0, sorry: 0, spit: 0, fair: 0, zero: 0, belly: 0 })) };
  newNight();
}
function newNight() {
  const n = who.length, t = TALES[G.ch]; G.t = t.mix ? one(t.mix) : t.id;
  Object.assign(G, { ord: orderFor(n, G.seat, G.night), k: 0, seen1: 0, morn: 0, goldLost: 0, say: null, edit: [], told: null, pick: null, picks: [], opened: 0, prize: null });
  SEC = { plan: dogPlan(n, () => rnd(1e9) / 1e9), left: fullOf(n), ate: 0, took: 0, gone: [], eat: [], dur: [], sec: 0, gold: -1, goldOn: now_().gold ? 1 : 0, dogGold: 0, slots: mixUp([...SHELF.keys()]) };
  G.sx = seal(SEC); go('open');
}
const redo = () => G.names === who.join() ? newNight() : begin(G.ch);      // 도움의 [이 밤 새로 하기]는 이 밤만. 사람이 바뀌었으면 처음부터

const top3 = () => `<div class="top"><span>🌙 ${G.night + 1}/${nightsOf(who.length)}밤${lastN() ? ' · 생크림은 2배' : ''}</span><button data-a="help">도움</button></div>`;
// 냉장고 속. 푸딩마다 제 자리(slots)가 있고 먹은 것(gone)만 사라진다. 자리는 사람마다 섞는다
const shelves = () => `<div class="in">${FRIDGE_IN}${Array.from({ length: SEC.left }, (_, p) => p).filter(p => !SEC.gone.includes(p)).map(p => { const [x, y] = SHELF[SEC.slots[p]]; return `<button class="pd" data-p="${p}" style="left:${x}px;top:${y}px" aria-label="푸딩">${look()}</button>`; }).join('')}${SEC.goldOn && !SEC.took ? `<button class="pd gd" style="left:119px;top:192px" aria-label="손님 푸딩">${look('gold')}</button>` : ''}</div>`;
const nextBtn = (a, t, c = 'go push') => btn(a, t, { c });
const door = () => `<div class="door">${FRIDGE_DOOR}<p class="nt">${now_().note}</p></div>${!G.k && now_().tip ? tipOnce('t.' + G.t, now_().tip) : ''}`;      // 닫힌 문. 새 규칙 한 줄은 문에 붙어 있고, 문을 열면 본 것이 된다
const grip = () => `<button class="grip" id="grip">${HAND}<span>${latch() ? LINE2.latch : LINE.hold}</span></button>`;

// 말판: 사람마다 본 수, 그 밑에 사라진 수. 본 수 단추는 많으면 다섯씩 줄을 바꾼다(누르는 칸을 키운다)
function board(lock) {
  const n = who.length, v = fullOf(n) + 1, cols = v <= 7 ? v : 5, nw = Math.min(110, Math.max(52, 17 * Math.max(...who.map(x => x.length)))), tk = lock && G.told > 0 ? G.told : -1, say = G.say.map((x, k) => k === tk ? SEC.sum.saw[k] : x),      // 냉장고가 일러바친 줄은 참말로 고쳐 그린다(G.say는 그대로 둔다)
    dr = dropsOf(n, say, G.morn).map((d, k) => say[k] == null || k + 1 < n && say[k + 1] == null ? null : d), mx = Math.max(...dr.map(d => d ?? 0));
  return `<div class="bd" style="--nw:${nw}px">${G.ord.map((i, k) => `<div class="cl${G.told === k ? ' true' : ''}">${tn(i)}${k ? `<span class="nums${cols === 5 ? " two" : ""}" style="--cols:${cols}">${Array.from({ length: v }, (_, x) => `<button data-a="num" data-i="${k * 20 + x}" class="${say[k] === x ? 'on' : k === tk && G.say[k] === x ? 'was' : ''}"${lock ? ' disabled' : ''}>${x}</button>`).join('')}</span>` : `<span class="first">처음에 ${fullOf(n)}개</span>`}</div><div class="dr${dr[k] != null && dr[k] === mx && mx > 1 ? ' big' : ''}">${dr[k] == null ? '…' : dr[k] < 0 ? LINE.grow : `${'▼'.repeat(dr[k])} ${nf(LINE.drop, i, { n: dr[k] })}`}${G.edit[k] > 1 ? ` <s>${LINE.changed}</s>` : ''}</div>`).join('')}<div class="cl"><b class="tn">아침</b><span class="first">${G.morn}개</span></div></div>`;
}
const pudIcons = (n, i) => `<span class="pi" style="--i:${i}">${Array.from({ length: n }, (_, j) => `<span style="--j:${j};display:contents">${puddingSvg(0)}</span>`).join('')}</span>`;

const V = {
  open() {
    const i = G.ord[G.k], end = G.k === who.length - 1, aisle = G.seat === 'aisle' && G.k && sides(0).findIndex(s => s.includes(i)) !== sides(0).findIndex(s => s.includes(G.ord[G.k - 1]));
    return `${top3()}${aisle ? handTo([i]) : ''}<p class="goal-line">${nf(LINE.turn, i)}</p><div class="fr" id="fr">${door()}</div><p class="bt" id="bt">${G.night || G.k ? '&nbsp;' : LINE.goal}</p><div class="gw" id="gw">${grip()}</div>${btn('pass', end ? BTN.lastDone : F(BTN.eatDone, { 이름: nm(G.ord[G.k + 1]) }), { c: 'go push', off: !G.seen1, id: 'nx' })}`;
  },
  dawn() {
    const m = NEED - G.morn, calm = m <= 0 && !G.goldLost;
    return `${top3()}<h2 class="center"><span class="sun">☀️</span> ${F(LINE.dawn, { n: G.morn })}</h2><div class="morn">${FRIDGE_IN}${Array.from({ length: Math.max(4, G.morn) }, (_, i) => `<div class="pd${i < G.morn ? '' : ' no'}" style="left:${SHELF[i][0]}px;top:${SHELF[i][1]}px">${look()}</div>`).join('')}</div><p class="short${calm ? ' ok' : ''}">${calm ? LINE.calm : [m > 0 ? F(LINE.short, { n: m }) : '', G.goldLost ? LINE.goldGone : ''].filter(Boolean).join(' ')}</p><div class="dg">${dogSvg(0)}</div>${calm ? '' : tipOnce('dog', LINE.dogTip) || `<p class="center soft">${G.dogLine}. ${LINE.dogMaybe}</p>`}${calm ? '' : talkLine('dawn')}${calm ? nextBtn('calm', BTN.night) : nextBtn('tosay', BTN.say)}`;
  },
  say() { return `<div class="top"><span><b>${LINE.say}</b></span><button data-a="help">도움</button></div>${tipOnce('free', LINE.sayFree)}${talkLine('say')}${board()}${btn('lock', BTN.lock, { c: 'go push', off: G.say.includes(null) })}`; },
  told() { const k = G.told; return `<div class="top"><span>❄️</span><button data-a="help">도움</button></div><h2 class="center tell">${k === -1 ? LINE.tellDog[SEC.sum.dog ? 1 : 0] : nf(LINE.tell, G.ord[k], { n: SEC.sum.saw[k] })}</h2>${board(1)}${nextBtn('topoint', BTN.point)}`; },
  point() {
    const i = two() ? G.picks.length : -1, opt = () => who.map((_, j) => two() && j === i ? '' : `<button data-a="acc" data-i="${j}" style="--c:${EATERS[j]}"><b>${nm(j)}</b></button>`).join('');
    return `<div class="top"><span></span><button data-a="help">도움</button></div><h2 class="center">${LINE.point}</h2><p class="center soft">${LINE.pointDog}</p><p class="center">${two() ? nf(LINE.pointBy, i) : LINE.most}</p>${talkLine('point')}<div class="who${two() ? ' w1' : ''}">${opt()}<button data-a="acc" data-i="9" class="dog">${dogSvg(0)}<b>${DOG_NAME}</b></button></div>${two() ? '' : btn('acc', BTN.split, { i: 8, c: 'alt' })}`;
  },
  belly() {
    const ps = two() ? [...new Set(G.picks)] : [G.pick], un = G.opened, r = SEC.res, by = SEC.by, dogAte = SEC.sum.dog || SEC.dogGold;
    const one1 = p => p == null ? `<div>${dogSvg(0)}</div>` : p === 'dog' ? `<div><p class="center">${LINE.sniffDog}</p><div class="dg2">${dogSvg(un ? dogAte ? 1 : 3 : 0)}</div></div>`
      : `<div><p class="center">${nf(LINE.belly, p)}</p><div class="bl${un && r.spit.includes(p) ? ' spit' : ''}">${un ? bellySvg(EATERS[p], by[p], SEC.gold === p) : bellySvg(EATERS[p], 0).replace('꼬르륵', '?')}</div></div>`;
    const sorry = un ? r.sorry.length ? `<div class="sorry">${[0, 1].map(k => `<span style="--k:${k};display:contents">${puddingSvg(0)}</span>`).join('')}</div>` : '' : '';
    return `<div class="top"><span></span><button data-a="help">도움</button></div><div class="bys">${ps.map(one1).join('')}</div>${un || ps[0] == null ? `${sorry}<p class="shout${ps[0] == null ? ' now' : ''}">${SHOUT[SEC.res.kind][SEC.sh]}</p>${nextBtn('night', BTN.night)}` : nextBtn('reveal', BTN.open)}`;
  },
  replay() {
    const r = SEC.res, by = SEC.by, s = SEC.sum, n = who.length, calm = r.kind === 'calm'; let row = 0;
    const lies = G.ord.map((_, k) => Math.abs(G.say ? G.say[k] - s.saw[k] : 0));
    const rows = G.ord.flatMap((i, k) => [
      ...(k === SEC.plan.gap ? [`<div class="d" style="--i:${row++}"><div class="l1">${dogSvg(s.dog ? 1 : 2).replace('<svg ', '<svg class="dogi" ')}<span>${s.dog ? F(REPLAY.dog, { n: s.dog }) : REPLAY.sleep}${SEC.dogGold ? ` <em>${REPLAY.dogGold}</em>` : ''}</span>${pudIcons(s.dog, row - 1)}${SEC.dogGold ? `<span class="pi" style="--i:${row - 1}">${puddingSvg(2)}</span>` : ''}</div></div>`] : []),
      `<div style="--i:${row++}"><div class="l1"><span>${tn(i)}${F(REPLAY.open, { s: s.saw[k], e: SEC.eat[k] })}${SEC.gold === i ? ' + ✨' : ''}</span>${pudIcons(SEC.eat[k] + (SEC.gold === i ? 1 : 0), row - 1)}<small>${F(REPLAY.door, { s: SEC.dur[k] })}</small></div>${(G.say && G.say[k] !== s.saw[k]) || r.spit.includes(i) || r.sorry.includes(i) ? `<div class="tags">${G.say && G.say[k] !== s.saw[k] ? `<em class="lie"><b>뻥!</b>${F(REPLAY.lie, { c: G.say[k] })}</em>` : ''}${r.spit.includes(i) ? `<strong>${REPLAY.spit}</strong>` : r.sorry.includes(i) ? `<strong>${REPLAY.sorry}</strong>` : ''}</div>` : ''}</div>`]);
    const big = lies.indexOf(Math.max(...lies)), bigRow = lies[big] > 0 ? `<div class="big" style="--i:${row++}">🤥 ${nf(LINE2.biggest, G.ord[big], { c: G.say[big], s: s.saw[big] })}</div>` : '';
    return `${top3()}<h2 class="center rt">${REPLAY2.title}</h2>${calm ? `<p class="shout now">${SHOUT[SEC.res.kind][SEC.sh]}</p>${by.some((e, i) => e > 1 || i === SEC.gold) ? `<p class="calm-but">${LINE.calmBut}</p>` : ''}` : ''}<div class="rp">${rows.join('')}${bigRow}</div><div class="sc" style="--i:${row}">${who.map((_, i) => `<span style="--c:${EATERS[i]}">${nm(i)} <b>${G.pts[i]}</b><small>+${r.got[i]}</small></span>`).join('')}</div>${nextBtn('next', lastN() ? BTN.end : BTN.next)}`;
  },
  end() {
    const m = Math.max(...G.pts), tp = G.pts.flatMap((p, i) => p === m ? [i] : []), low = G.pts.indexOf(Math.min(...G.pts)), top = Math.max(1, m, G.dogAte);
    return `<h1 class="win-head">${tp.length > 1 ? END.tie : esc(F(END.win, { 이름: who[tp[0]], n: m }))}</h1>${stamp(MEDALS[G.med])}<div class="bars" style="--nw:${Math.min(110, Math.max(58, 17 * Math.max(...who.map(x => x.length))))}px">${who.map((_, i) => `<div>${tn(i)}<i style="width:${Math.max(4, 62 * G.pts[i] / top)}%;background:${EATERS[i]}"></i><b>${G.pts[i]}</b></div>`).join('')}<div><b class="tn">🐶</b><i style="width:${Math.max(4, 62 * G.dogAte / top)}%;background:#9a6a3e"></i><b>${G.dogAte}</b></div></div><p class="center soft">${esc(F(END.pick, { 이름: who[low] }))}</p>${btn('award', BTN.award, { c: 'alt push' })}${btn('again', BTN.again)}${btn('other', BTN.other, { c: 'alt' })}`;
  },
  award: () => prizeScreen(G.prize, btn('again', BTN.again, { c: 'go push' }) + btn('other', BTN.other, { c: 'alt' })),
};

// 가리킨 쪽을 열어 점수를 셈한다. 비밀이 밝혀지는 것은 이 뒤의 belly·replay 화면이다
function settle(pick) {
  const by = []; G.ord.forEach((p, k) => { by[p] = SEC.eat[k]; });
  const r = judge({ ate: by, gold: SEC.gold, pick, last: lastN() }), bad = by.map((e, i) => e > 1 || i === SEC.gold);
  r.got.forEach((x, i) => { G.pts[i] += x; }); G.dogAte += SEC.sum.dog + SEC.dogGold; if (r.kind === 'calm') G.calmN++;
  who.forEach((_, i) => { const s = G.stats[i], k = G.ord.indexOf(i); s.belly += by[i]; if (by[i] === 1 && i !== SEC.gold) s.fair++; if (!by[i]) s.zero++; if (bad[i] && !r.spit.includes(i)) s.sly++; if (r.spit.includes(i)) s.spit += by[i]; if (r.sorry.includes(i)) s.sorry++; if (G.say && G.say[k] !== SEC.sum.saw[k]) s.lie++; });
  Object.assign(SEC, { by, res: r, sh: two() && r.kind === 'hit' ? 1 : rnd(SHOUT[r.kind].length) });      // 둘이면 가리켜진 사람만 뱉으니 “모두 퉤”를 안 쓴다
}
const A = {
  pass() {
    const i = G.ord[G.k]; SEC.eat[G.k] = SEC.ate; SEC.dur[G.k] = Math.max(1, Math.round(SEC.sec / 1000)); SEC.left -= SEC.ate; if (SEC.took) { SEC.gold = i; SEC.goldOn = 0; }
    G.k++; if (G.k === SEC.plan.gap) { SEC.left -= Math.min(SEC.plan.want, SEC.left); if (SEC.plan.gold && SEC.goldOn) { SEC.goldOn = 0; SEC.dogGold = 1; } }      // 뭉치가 사람과 사람 사이에 온다
    Object.assign(SEC, { ate: 0, took: 0, gone: [], sec: 0, slots: mixUp([...SHELF.keys()]) });
    if (G.k < who.length) { G.seen1 = 0; sync(); return go('open'); }
    SEC.sum = nightSum(who.length, SEC.plan, SEC.eat); G.morn = SEC.sum.left; G.goldLost = SEC.gold >= 0 || SEC.dogGold ? 1 : 0; G.dogLine = one(DOG_LINES); sync(); go('dawn');
  },
  calm() { settle('calm'); sync(); go('replay'); }, tosay() { G.say = G.ord.map((_, k) => k ? null : fullOf(who.length)); G.edit = G.ord.map(() => 0); go('say'); },
  num(v) { const k = v / 20 | 0; if (G.say[k] !== v % 20) { G.say[k] = v % 20; G.edit[k]++; } go('say'); },
  lock() { if (now_().tell) return go('told', { told: two() ? -1 : 1 + rnd(who.length - 1) }); go('point'); }, topoint: () => go('point'),
  acc(j) { const p = j === 9 ? 'dog' : j === 8 ? null : j; if (two()) { G.picks.push(p); if (G.picks.length < 2) return go('point'); settle(G.picks); } else { G.pick = p; settle(p); } sync(); go('belly', { opened: 0 }); },
  reveal: () => go('belly', { opened: 1 }), night: () => go('replay'),
  next() { if (lastN()) { const m = Math.max(...G.pts), k = G.calmN ? 0 : G.dogAte >= m ? 2 : 1; medal(G.ch, k); return go('end', { med: k }); } G.night++; newNight(); },
  award() { if (!G.prize) G.prize = prizes(PRIZES, G.stats); go('award'); }, again: () => begin(G.ch), other() { finish(); BASE.home(); },
  door() { save('door', latch() ? 0 : 1); render(); },
};

// 문 앞. 꾹 누르는 동안(또는 톡으로 열어 둔 동안)만 냉장고 속이 DOM에 있다. 누르는 순간 먹은 것이다
// 밝히는 장면(배, 밤에 있었던 일)은 다 나온 뒤에 다음 단추가 켜진다. 연달아 눌러 가장 웃긴 장면을 건너뛰지 않게
let late_ = 0;
function lateBtn(ms) { const b = app.querySelector('.go.push'); if (!b) return; b.disabled = true; b.classList.add('late'); b.style.setProperty('--late', ms + 'ms'); late_ = setTimeout(() => { if (b.isConnected) b.disabled = false; }, ms); }
function mount(at) {
  clearTimeout(late_); if (at === 'belly' && G.opened) lateBtn(1500); if (at === 'replay') lateBtn(Math.min(4200, 600 * (app.querySelectorAll('.rp > div').length + 1)));
  if (at !== 'open') return; const fr = $('fr'), bt = $('bt'), gp = $('grip'), nx = $('nx'), said = bt.innerHTML, tap = latch(); let busy = 0, t0 = 0, gdNow = 0;      // gdNow: 방금 먹은 것이 손님 푸딩인가
  const tell = () => { const n = SEC.left - SEC.ate; bt.innerHTML = `${n ? F(LINE.see, { n }) : LINE.empty}<br>${gdNow || SEC.took && !SEC.ate ? LINE.gold : SEC.ate ? LINE.ate[SEC.ate] : n ? LINE.eatHint : ''}`; };
  const open = () => { t0 = performance.now(); if (!G.k && now_().tip) learn(['tip.t.' + G.t]); fr.innerHTML = shelves(); fr.classList.add('on'); gp.classList.add('on'); gp.lastChild.textContent = tap ? LINE2.latchOn : LINE.holdOn; if (tap) nx.disabled = true; tell(); };
  const shut = () => { SEC.sec += Math.round(performance.now() - t0);  fr.innerHTML = door(); fr.classList.remove('on'); gp.classList.remove('on'); bt.innerHTML = said; gp.lastChild.textContent = tap ? LINE2.latch : LINE.hold; };
  const seen = () => { G.seen1 = 1; nx.disabled = false; sync(); };
  if (tap) gp.onclick = () => { if (fr.classList.contains('on')) { shut(); seen(); } else open(); };
  else hold(gp, { open, shut, seen });
  fr.addEventListener('pointerdown', e => {
    const b = e.target.closest('.pd'); if (!b || busy || !fr.classList.contains('on')) return; e.preventDefault();
    const gd = b.classList.contains('gd'); if (gd ? SEC.took : SEC.ate >= MAX_EAT) return;
    busy = 1; gdNow = gd; b.classList.add('eat'); if (gd) SEC.took = 1; else { SEC.ate++; SEC.gone.push(+b.dataset.p); } sync(); tell();
    setTimeout(() => { busy = 0; if (fr.isConnected && fr.classList.contains('on')) { fr.innerHTML = shelves(); tell(); } }, CHEW);
  });
}
function toyOn(el) { const f = el.firstElementChild, was = f.innerHTML; const open = on => { f.innerHTML = on ? `<div class="in">${FRIDGE_IN}<div class="pd" style="left:14px;top:34px">${puddingSvg()}</div><div class="td">${dogSvg(1)}</div></div>` : was; }; f.onpointerdown = () => open(1); f.onpointerup = f.onpointerleave = f.onpointercancel = () => open(0); }
if (G?.sx) try { SEC = JSON.parse(xor(atob(G.sx), G.key)); } catch { G = null; save('game', null); }      // 저장에서 비밀을 되살린다
boot();
