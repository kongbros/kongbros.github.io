// 「통했다!」: 둘이 엄지를 제 자리에 대고 고를 그림 쪽으로 몰래 밀었다 떼면, 함께 공개한다. 규칙·화면은 docs/design3.md 4절, 뼈대는 docs/quiet-api.md.
// 글·그림·셈의 값은 data.js. 소리는 없고, 움직임은 CSS뿐이다(requestAnimationFrame 없음).
const $ = id => document.getElementById(id);
let mem = [null, null];                         // 먼저 고른 답(그림 번호). 메모리에만 둔다: DOM에도 저장에도 없다
let revAt = 0;                                  // 공개한 때. REST 동안은(그림이 튀어나오고 글이 뜰 때까지) 다음 그림으로 안 넘어간다
const REST = 1000;
const deckOf = id => DECKS.find(d => d.id === id);
const nextR = () => { const v = load('r', 0); save('r', v + 1); return v; };   // 판 수. 4명이 나란히일 때 짝이 돌고 3명일 때 혼자 앉는 사람이 돈다
const cur = () => G.qs[G.q], rowOf = q => deckOf(q.d).set[q.i];
const near = () => G.seat === 'near';

// ---- 문제: 묶음에서 겹치지 않게 뽑고, 그림의 자리(왼·위·오른)는 나올 때마다 섞는다
function newQ(deck) {
  const d = deck.mix ? deckOf(deck.mix[draw('any.pick', deck.mix.length)]) : deck;
  return { d: d.id, i: draw('deck.' + d.id, d.set.length), o: mixUp([...Array(d.pick).keys()]) };     // o[자리] = 그 자리에 놓인 그림 번호
}
function round() {                              // 새 다섯 문제. 같은 묶음
  const deck = DECKS[G.ch]; mem = [null, null];
  Object.assign(G, { qs: Array.from({ length: ROUND }, () => newQ(deck)), q: 0, picks: [], rev: 0, turn: 0, recv: 0, show: 0, f: first() });
  go(near() ? 'play' : 'turn');
}
function begin(ch) { G = { ...crewNow(), ch, r: nextR() }; round(); }
const redo = () => round();
const canRedo = () => G.at === 'play' || G.at === 'turn', hasSecret = () => false, SHUT = '', secret = () => '';

// ---- 그림 조각
const lampsHtml = () => Array.from({ length: ROUND }, (_, j) => {
  const shown = near() && G.picks[j] && (j < G.q || G.rev && j === G.q), hit = shown && G.picks[j][0] === G.picks[j][1];
  return `<i class="${shown ? (hit ? 'hit' : 'miss') : !near() && j < G.q ? 'done' : ''}${j === G.q && !G.rev ? ' now' : ''}">${shown && !hit ? '✕' : ''}</i>`;
}).join('');
function cardsHtml(tap) {                       // 자리 순서대로. 공개한 뒤에는 누가 골랐는지가 붙는다
  const q = cur(), r = rowOf(q), p = G.rev ? G.picks[G.q] : null;
  return q.o.map((k, s) => {
    const by = p ? [0, 1].filter(i => p[i] === k) : [], cls = !p ? '' : by.length === 2 ? ' hit' : by.length ? ' p' + by[0] : ' dim';
    const chips = by.map(i => `<u class="chip p${i}">${esc(team(sides(G.r)[i]))}</u>`).join(''), inner = `<b>${r[2 * k]}</b><span>${r[2 * k + 1]}</span>${chips && `<div class="chips">${chips}</div>`}`;
    return tap ? `<button class="card" data-a="tap" data-i="${s}" data-s="${s}">${inner}</button>` : `<div class="card${cls}" data-s="${s}">${inner}</div>`;
  }).join('');
}
function msgHtml() {
  if (G.rev) return `<div class="ban ${G.picks[G.q][0] === G.picks[G.q][1] ? 'hit' : 'miss'}">${(G.picks[G.q][0] === G.picks[G.q][1] ? HIT : MISS)[G.w]}</div><small>${LINE.next}</small>`;
  return mem.some(v => v != null) ? `<small>${PAD.wait}</small>` : seen.includes('slid') ? '' : `<small>${LINE.how}</small>`;
}
const padHtml = i => `<div class="pad" id="pad${i}" style="--c:${COLORS[i]}" data-st="idle"><b class="pn">${esc(team(sides(G.r)[i]))}</b><span class="arr l">◀</span><span class="arr r">▶</span><span class="arr u">▲</span><span class="thumb">${THUMB}</span><em class="pt">${PAD.idle}</em></div>`;
const padSet = (i, st) => { const el = $('pad' + i); el.dataset.st = st; el.classList.remove('far'); el.querySelector('.pt').textContent = PAD[st]; };
const arenaCls = () => `arena c${cur().o.length}${seen.includes('slid') ? '' : ' how'}`;
const title = () => `${DECKS[G.ch].pic} ${DECKS[G.ch].name}`;

// 공개할 때 자리에서 고른 그림으로 제 색 줄이 뻗는다
function drawLines() {
  const svg = $('fx'); if (!svg) return; if (!G.rev) { svg.innerHTML = ''; return; }
  const a = $('arena').getBoundingClientRect(), p = G.picks[G.q], hit = p[0] === p[1]; svg.setAttribute('viewBox', `0 0 ${a.width} ${a.height}`);
  svg.innerHTML = [0, 1].map(i => {
    const pd = $('pad' + i).getBoundingClientRect(), c = $('cards').children[cur().o.indexOf(p[i])].getBoundingClientRect();
    return `<path class="ln" pathLength="1" d="M${pd.left + pd.width / 2 - a.left} ${pd.top - a.top} L${c.left + c.width / 2 - a.left + (hit ? (i ? 14 : -14) : 0)} ${c.bottom - a.top - 6}" stroke="${COLORS[i]}"/>`;
  }).join('');
}
function fillQ() {                              // 손가락이 닿아 있으니 render() 없이 카드와 불만 고친다
  $('arena').className = arenaCls(); $('cards').className = 'cards c' + cur().o.length; $('cards').innerHTML = cardsHtml();
  $('lamps').innerHTML = lampsHtml(); $('msg').innerHTML = msgHtml(); [0, 1].forEach(i => padSet(i, 'idle')); drawLines();
}

// ---- 고르기: 처음 댄 자리에서 뗀 자리까지. 가로가 길면 왼·오른, 셋 중 하나는 세로가 길고 위쪽이면 가운데 그림
function slotOf(dx, dy) {
  const n = cur().o.length, ax = Math.abs(dx), ay = Math.abs(dy);
  if (n === 2 || ax >= ay) return ax >= PUSH ? (dx < 0 ? 0 : n - 1) : null;      // 둘 중 하나는 가로만 본다(조금 비스듬해도 받아 준다)
  return dy < 0 && ay >= PUSH ? 1 : null;
}
function wirePad(i) {
  const el = $('pad' + i); let x0 = 0, y0 = 0, fresh = false, far = 0;
  // 밀지 않고 화살표를 톡 눌러도 그쪽(아홉 살은 화살표를 누른다). 가운데를 대기만 한 것, 다음 그림으로 넘긴 누름은 치지 않는다
  const tapped = () => { const r = el.getBoundingClientRect(), n = cur().o.length, u = (x0 - r.left) / r.width; return !fresh || far > 8 ? null : u < .28 ? 0 : u > .72 ? n - 1 : n === 3 && y0 - r.top < r.height * .42 ? 1 : null; };
  pointers(el, {
    down({ e }) {
      fresh = !G.rev; far = 0;
      if (G.rev) { if (performance.now() - revAt < REST) return false; nextQ(); if (G.at !== 'play') return false; }   // 엄지를 다시 대면 다음 그림이고, 그 누름이 곧 다음 고르기다
      if (mem[i] != null) return false;                                        // 뗀 뒤에는 못 바꾼다
      x0 = e.clientX; y0 = e.clientY; padSet(i, 'on');
    },
    move({ e }) { far = Math.max(far, Math.hypot(e.clientX - x0, e.clientY - y0)); el.classList.toggle('far', slotOf(e.clientX - x0, e.clientY - y0) != null); },     // 어느 쪽인지는 안 나온다
    up({ e, cancel }) {
      if (mem[i] != null || el.dataset.st !== 'on') return;
      const s = cancel ? null : slotOf(e.clientX - x0, e.clientY - y0) ?? tapped();
      if (s == null) { padSet(i, 'idle'); return fresh && !cancel && nudge([el.querySelector('.thumb')]); }
      mem[i] = cur().o[s]; learn(['slid']); padSet(i, 'done');
      if (mem.every(v => v != null)) reveal(); else $('msg').innerHTML = msgHtml();
    },
  }, 1);
}
function reveal() {
  G.picks[G.q] = [...mem]; mem = [null, null]; G.rev = 1; G.w = rnd(G.picks[G.q][0] === G.picks[G.q][1] ? HIT.length : MISS.length); save('game', G); revAt = performance.now(); fillQ();
}
function nextQ() {
  G.q++; G.rev = 0; mem = [null, null];
  if (G.q >= ROUND) return endRound(); save('game', G); fillQ();
}
// 다섯 번 다 같은 쪽으로 통했다: 짠 것이다(우연이면 백에 하나도 안 된다). 막지 않고 들켰다고만 한다
function plotted() {
  const at = G.picks.map((p, j) => { const o = G.qs[j].o, s = o.indexOf(p[0]); return p[0] !== p[1] ? '' : s === 0 ? '왼쪽' : s === o.length - 1 ? '오른쪽' : '위쪽'; });
  return at.every(s => s && s === at[0]) ? at[0] : '';
}
function endRound() {
  const d = DECKS[G.ch], n = G.picks.filter(p => p[0] === p[1]).length, best = load('best', {}), plot = plotted();
  medal(G.ch, n >= d.gold && !plot ? 0 : n >= d.silver ? 1 : 2); if (!plot) { best[d.id] = Math.max(best[d.id] || 0, n); save('best', best); } go('end', { n, plot });
  last = performance.now() + 1200;         // 엄지를 댄 순간 결과 화면이 떠서, 뗄 때의 click이 그 자리의 단추를 누르는 것을 막는다(1.5초)
}
const nudge = (els = document.querySelectorAll('.pad[data-st=idle] .thumb')) => els.forEach(t => { t.classList.remove('nudge'); void t.offsetWidth; t.classList.add('nudge'); });

// ---- 화면
const V = {
  play: () => `${top_(title(), `<span class="lamps" id="lamps">${lampsHtml()}</span>`)}<p class="rule">${LINE.rule}</p>
    <div class="${arenaCls()}" id="arena"><svg id="fx" aria-hidden="true"></svg><div class="stage"><div class="cards c${cur().o.length}" id="cards">${cardsHtml()}</div></div><div class="msg" id="msg">${msgHtml()}</div><div class="pads">${padHtml(0)}${padHtml(1)}</div></div>`,
  turn() {                                      // 통로: 카드를 톡. 고른 표시 없이 바로 다음 문제
    const sd = (G.f + G.turn) % 2, side = sides(G.r)[sd];
    if (G.turn && !G.recv) return `${top_(title())}${handTo(side)}<div class="pass">${DECKS[G.ch].pic}</div>${btn('recv', LINE.got, { c: 'go push' })}`;
    return `${top_(title(), `<span class="lamps">${lampsHtml()}</span>`)}<p class="rule">${fill(LINE.turn, { 편: esc(team(side)) })}</p><div class="arena c${cur().o.length}"><div class="stage"><div class="cards c${cur().o.length} big">${cardsHtml(true)}</div></div></div>`;
  },
  end() {
    const d = DECKS[G.ch], n = G.n, sd = sides(G.r), k = n >= d.gold && !G.plot ? 0 : n >= d.silver ? 1 : 2, best = load('best', {})[d.id];
    if (G.show === 1) return `${top_(title())}${handTo(sd[G.f])}${btn('shown', LINE.got, { c: 'go push' })}`;
    const rows = G.picks.map((p, j) => { const r = rowOf(G.qs[j]), hit = p[0] === p[1], pk = i => `<u class="pk p${i}">${r[2 * p[i]]}</u>`;
      return `<div class="rw${hit ? ' hit' : ''}" style="--d:${near() ? 0 : j * .3}s">${pk(0)}${hit ? '' : pk(1)}<b>${hit ? '●' : '✕'}</b></div>`; }).join('');
    return `<h2 class="center">${title()}</h2>${stamp(`다섯 번 중 ${n}번`)}<p class="endtxt">${G.plot ? '🤨 ' + fill(PLOT, { 쪽: G.plot }) : `${MEDALS[k]} · ${END[Math.min(5, d.id === 'three' ? n + 1 : n)]}`}</p>
      <p class="lg"><span class="p0">${esc(team(sd[0]))}</span><span class="p1">${esc(team(sd[1]))}</span></p><div class="rows">${rows}</div><p class="best">${fill(BEST, { n: best || 0 })}</p>
      ${btn('again', LINE.again, { c: 'go' })}${near() ? '' : btn('show', LINE.show, { c: 'alt' })}${btn('other', LINE.other, { c: 'alt' })}`;
  },
};
const A = {
  tap(s) {
    const sd = (G.f + G.turn) % 2, p = G.picks[G.q] ||= [null, null]; p[sd] = cur().o[s];
    if (G.q + 1 < ROUND) return go('turn', { q: G.q + 1 });
    if (!G.turn) return go('turn', { turn: 1, q: 0, recv: 0 });
    endRound();
  },
  recv: () => go('turn', { recv: 1 }), show: () => go('end', { show: 1 }), shown: () => go('end', { show: 2 }),
  again() { G.r = nextR(); round(); }, other() { finish(); BASE.home(); },
};

// ---- 첫 화면의 장난감: 엄지를 대고 옆으로 밀면 그쪽 그림으로 “쓱!”
const GAME = {
  quiet: 1, pickWord: '그림', title: TITLE, art: '', unit: '판', chUnit: '번', medals: MEDALS, taken: [], min: 2,
  chapters: DECKS.map(({ pic, name, go }) => ({ pic, name, go })),
  toy: () => `<div class="tcards"><span>🍕</span><span>🍗</span></div><div class="tpad"><span class="arr l">◀</span><span class="thumb">${THUMB}</span><span class="arr r">▶</span></div><div class="dart">쓱!</div>`,
  toyOn(el) {
    const pad = el.querySelector('.tpad'), dart = el.querySelector('.dart'); let x0 = 0;
    pointers(pad, {
      down: ({ e }) => { x0 = e.clientX; pad.classList.add('on'); },
      up({ e, cancel }) {
        pad.classList.remove('on'); const dx = e.clientX - x0; if (cancel || Math.abs(dx) < PUSH) return;
        const card = el.querySelectorAll('.tcards span')[dx < 0 ? 0 : 1];
        dart.style.setProperty('--x', dx < 0 ? -1 : 1); for (const n of [dart, card]) { n.classList.remove('fly'); void n.offsetWidth; n.classList.add('fly'); }
      },
    }, 1);
  },
  mount(at) { if (at === 'play') { wirePad(0); wirePad(1); $('cards').onclick = () => G.rev || nudge(); drawLines(); } },
};
boot();
