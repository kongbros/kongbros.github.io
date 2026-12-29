// 「줄을 서시오」 흐름. 글은 전부 data.js, 공통 뼈대는 common.js. 규칙·셈·화면은 docs/design.md 3절.
// 운전자(사또)는 듣고 말로만 한다. 누르는 것은 폰을 든 사람이다.
const TONE = ['빨간', '파란'], NUMW = ['일', '이', '삼'], LIST = { TOPICS, SOUNDS, THINGS };
const KIND = { TOPICS: 'word', SOUNDS: 'sound', THINGS: 'thing' }, LINE_AT = ['pick', 'peek', 'line', 'mine', 'torn', 'satto'];

// ---- 셈 (화면과 따로 시험하려고 순수 함수로 둔다)
const lineScore = (ns, bet) => { const bad = ns.filter((n, k) => k && n < ns[k - 1]).length; return { bad, coin: bet ? (bad ? 0 : 3) : bad === 0 ? 2 : bad === 1 ? 1 : 0 }; };
const nextLv = (lv, bad) => Math.min(5, Math.max(0, lv + (bad === 0 ? 1 : bad === 1 ? -1 : -2)));
const nearCoin = d => d <= 5 ? 3 : d <= 12 ? 2 : d <= 20 ? 1 : 0;
const tornCoin = (h, ok) => ok ? 5 - h : 0;                       // 한마디(h) 듣고 맞히면 4·3·2닢
const medalOf = (coin, goal) => coin >= goal[1] ? 0 : coin >= goal[0] ? 1 : 2;
// 서로, 그리고 fixed(대감·돌쇠)와도 gap 이상 떨어진 숫자 k개. 300번 안에 못 찾으면 간격을 1씩 줄인다
function makeNums(k, gap, fixed = []) {
  for (let g = gap; g >= 1; g--) for (let t = 0; t < 300; t++) {
    const a = [...fixed], far = n => a.every(x => Math.abs(x - n) >= g);
    for (let j = 0; j < k; j++) { let n = 1 + rnd(100); for (let f = 0; f < 60 && !far(n); f++) n = 1 + rnd(100); if (!far(n)) break; a.push(n); }
    if (a.length === fixed.length + k) return { nums: a.slice(fixed.length), gap: g };
  }
}
// 호패 주인(말하는 순서). i번째 주인은 (start+i) % 인원
const owners = (w, start, size, easy) => Array.from({ length: size === 'big' ? 4 : size === 'boss' ? (w === 2 ? 3 : w) : w === 2 ? (easy ? 2 : 3) : w }, (_, i) => (start + i) % w);

// ---- 글 고르기
const chap = () => CHAPTERS[G.ch], line = () => chap().lines[G.l], tp = () => LIST[line().list][G.t];
const title = (t, say) => t.what.replace('{n} ', '').replace('{w}', say ? '그 물건' : '○○');
const asked = (t, n, say) => t.what.replace('{n}', n + '만큼').replace('{w}', say ? '그 물건' : '○○');
// 이름은 호패를 나눌 때의 것(G.names). 뒤집는 중에 한 명이 내려도 선 줄은 그대로다
const lab = c => c.o === -1 ? '새치기 대감' : c.o === -2 ? '돌쇠' : ((G.names || G.who)[c.o] || '백성') + (c.d == null ? '' : ` ${TONE[c.d]} 패`);
const speaker = h => G.who[(G.s + G.l + h) % G.who.length];
const topicSay = t => fill(TOPICSAY, { 주제: title(t, true), lo: t.lo, hi: t.hi });
const callOf = name => fill(pool('call', TALK.call), { 이름: name });
const callCard = ci => { const c = G.cards[ci];
  return c.o === -1 ? (line().list === 'SOUNDS' ? '비켜라! ' : TALK.callBoss[0] + ' ') + tp().boss[0] : c.o === -2 ? `${TALK.dol[0]} ${TALK.callDol[0]} ${tp().dol[0]}` : callOf(lab(c)); };
const mineTotal = () => G.who.length === 2 ? 4 : G.who.length;
// 사또는 화면을 못 본다. 지금 줄, 엽전, 정답은 반드시 소리로도 나온다
const rowSay = row => `지금 줄은, 작은 쪽부터 ${row.map(i => lab(G.cards[i])).join(', ')}.`;
const fullTalk = row => [rowSay(row), line().cry ? TALK.cryAsk[0] : '', line().bet ? betSay() : '', TALK[line().bet ? 'bet' : 'flip'][0]].filter(Boolean).join(' ');
// 장담은 지금 엽전을 알아야 고를 수 있다
const betSay = () => `지금 엽전은 ${COUNT[G.coin] || '하나도 없고'}, 목표는 ${COUNT[G.goal[0]]}.`;
const titlesSay = () => G.set.map((s, i) => `${NUMW[i]} 번, ${s}.`).join(' ');
function coinSay(got) {
  const c = G.coin + got, [a, b] = G.goal, now = got ? `엽전 ${COUNT[got]}!` : '엽전은 못 얻었습니다.';
  if (G.l + 1 >= chap().lines.length) return now;                 // 마지막 줄의 결과는 장 끝 화면이 말한다
  return `${now} ${c < a ? `목표까지 ${COUNT[a - c]} 남았습니다.` : c < b ? `목표는 채웠고, 명사또까지 ${COUNT[b - c]} 남았습니다.` : '벌써 명사또감입니다!'}`;
}
const peekTalk = ti => { const m = line().mode; if (m === 'torn') return `${titlesSay()} ${TALK.tornAgain[0]}`;
  return topicSay(tp()) + (m === 'line' && ti === 0 ? ' ' + fill(MID[KIND[line().list]], { 주제: asked(tp(), 50, true) }) : ''); };
const tornTalk = h => h < 3 ? `${h ? `지금 맞히면 엽전 ${COUNT[tornCoin(h, 1)]}. 더 들으시려면, ` : ''}${callOf(speaker(h))} 숫자는 ${G.ns[h]}.` : `${TALK.tornLast[0]} 맞히면 엽전 ${COUNT[tornCoin(h, 1)]}. ${titlesSay()}`;
const mineTalk = h => h < mineTotal() ? callOf(speaker(h)) : TALK[line().ask ? 'mineAsk1' : 'mineAsk'][0];

// ---- 화면 조각
const coinsum = () => `<span class="coinsum"><i></i>${G.coin}<small>/${G.goal[0]}</small></span>`;
const bar = () => top_(`${G.ch + 1}장 ${G.l + 1}/${chap().lines.length}`, coinsum());
const rail = n => `<span class="rail">${n ? `<i style="left:${n}%"></i>` : ''}</span>`;
const ends = t => `<span class="ends"><span>1 ${esc(t.lo)}</span><span>100 ${esc(t.hi)}</span></span>`;
const topicRow = t => `<div class="topic"><span class="emo">${t.pic}</span><h2>${esc(title(t))}</h2></div>`;
const tagC = c => c.o === -1 ? 'boss' : c.o === -2 ? 'dol' : 't' + (c.d ?? 2);
const pad = ok => `<div class="shown">${G.key || '?'}</div><div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => btn('dig', d, { c: 'alt', i: d, fast: 1 })).join('')}${btn('del', '지우기', { c: 'alt', fast: 1 })}${btn('dig', 0, { c: 'alt', i: 0, fast: 1 })}${btn('guess', ok, { c: 'go', off: !(+G.key >= 1 && +G.key <= 100) })}</div>`;
const stamp = (t, no) => `<div class="stamp ${no ? 'no' : ''}">${esc(t)}</div>`;

// 꾹 누르는 동안만 보이는 비밀. i는 사람 번호
const SHUT = '<span class="big">꾹 누르기</span><span class="small">손을 떼면 가려져요</span>';
function secret(i) {
  const L = line(); if (L.mode === 'torn') return `<span class="small">${CARD.torn}</span><span class="real">${esc(G.set[G.real])}</span>`;
  const t = tp(), mine = L.mode === 'mine', kind = KIND[L.list], cs = mine ? [{ n: G.num, d: null }] : G.cards.filter(c => c.o === i), [a, b] = t.what.replace('{w}', '○○').split('{n}');
  const hint = [CARD[mine ? 'mine' : kind], mine && kind === 'sound' ? CARD.sound : '', cs.length > 1 ? CARD.two : ''].filter(Boolean).join(' ');
  const more = kind === 'thing' ? `${CARD.eg}(양말이라면): ${t.eg}. ${CARD.stuck}: ${G.mods.join(', ')}` : t.seeds && !mine ? `${CARD.stuck}: ${t.seeds.join(', ')}` : '';
  const eg = L.easy && t.eg ? `${CARD.eg}: ${t.eg[0]}은 ${t.eg[1]}` : '';
  return cs.map(c => `<span class="card t${c.d ?? 2}"><span class="q">${c.d == null ? '' : `<small>${TONE[c.d]} 패 </small>`}${esc(a)}<b>${c.n}</b>만큼${esc(b)}</span>${rail(c.n)}</span>`).join('')
    + `${ends(t)}<span class="small">${esc([hint, eg, more].filter(Boolean).join(' · '))}</span>`;
}

// ---- 줄 만들기
function twoTopics() {
  const L = line(), set = LIST[L.list], name = 'T' + L.list, n = set.length;
  if (L.size === 'big' && L.list === 'TOPICS') { const a = draw(name, n, x => set[x].satto), b = draw(name, n, x => x !== a && !set[x].satto); return mixUp([a, b]); }
  const a = draw(name, n); return [a, draw(name, n, x => x !== a)];
}
function deal(t) {
  const L = line(), w = G.who.length, own = owners(w, G.s + G.l, L.size, L.easy), seen = {};
  const extra = [L.size === 'boss' ? { o: -1, n: t.boss[1] } : null, L.easy && w === 2 ? { o: -2, n: t.dol[1] } : null].filter(Boolean);
  const want = GAPS[Math.max(0, G.lv - (L.list === 'SOUNDS' || own.length + extra.length >= 5 ? 1 : 0))], { nums, gap } = makeNums(own.length, want, extra.map(c => c.n));
  G.cards = [...own.map((o, i) => { seen[o] = (seen[o] ?? -1) + 1; return { o, n: nums[i], d: own.filter(x => x === o).length > 1 ? seen[o] : null }; }), ...extra.map(c => ({ ...c, d: null }))];
  G.names = [...G.who]; G.want = want; G.gap = gap; G.mods = mixUp(MODS).slice(0, 3);
}
function startLine() {
  const need = line().needs.filter(n => !seen.includes(n));
  need.length ? go('rule', { need }, RULE[need[0]].say) : newLine();
}
function newLine() {
  const L = line(); Object.assign(G, { row: [], q: [], lift: null, bet: 0, r: 0, got: 0, h: 0, key: '', ans: 0, rec: '' });
  if (L.mode === 'torn') { const set = mixUp(TORN[draw('torn', TORN.length, i => TORN[i].lv === L.lv)].opts); Object.assign(G, { set, real: rnd(3), ns: [...mixUp([5 + rnd(21), 35 + rnd(31)]), 80 + rnd(18)] });   // 마지막만 늘 큰 수
    return go('pick', {}, `${L.scene} ${titlesSay()}`); }
  if (L.easy) return A.topic(draw('TTOPICS', TOPICS.length, x => TOPICS[x].easy));
  const two = twoTopics(); go('pick', { two }, `${L.scene} ${pool('pick', TALK.pick)} ${two.map((t, i) => `${NUMW[i]} 번, ${title(LIST[L.list][t], true)}.`).join(' ')}`);
}
const goalOf = ch => { const { goal: [a, b], lines } = CHAPTERS[ch]; return [a - (who.length >= 4 && lines.some(l => l.mode === 'line') ? 1 : 0), b]; };
function begin(ch) {
  const c = CHAPTERS[ch];
  G = { who: [...who], ch, l: 0, s: rnd(who.length), coin: 0, lv: Math.max(0, load('lv', 0) - 1), goal: goalOf(ch) };
  go('intro', {}, `${c.intro.join(' ')} 엽전 ${josa(COUNT[G.goal[0]], '을', '를')} 모으면 이깁니다.`);
}
// 인원이 바뀌어 이어서 할 때도 온다. 목표를 지금 인원에 맞춘다
function redo() { if (G.at === 'intro') return begin(G.ch); if (G.at === 'rule' || LINE_AT.includes(G.at)) G.goal = goalOf(G.ch); if (LINE_AT.includes(G.at)) newLine(); else { render(); if (G.talk) say(G.talk); } }
const canRedo = () => LINE_AT.includes(G.at), hasSecret = () => ['peek', 'line', 'mine', 'torn'].includes(G.at);
const ruleText = () => LINE_AT.includes(G.at) ? line().needs.map(n => RULE[n].say).join(' ') : '';

// ---- 화면
// 새 사람을 세울 때는 겹누름을 막는다(톡톡 누르면 아직 말 안 한 다음 사람까지 선다). 옮길 때만 data-fast
const lane = () => {
  const open = G.q.length || G.lift != null, g = p => `<button class="gapb" data-a="gap" data-i="${p}"${G.lift != null ? ' data-fast' : ''}${G.lift != null && (p === G.lift || p === G.lift + 1) ? ' disabled' : ''}>${!G.row.length ? '한마디 했어요. 첫 자리에 서기' : p === 0 ? '맨 앞' : p === G.row.length ? '맨 뒤' : `${esc(lab(G.cards[G.row[p - 1]]))} 뒤`}</button>`;
  return `<div class="lane">${G.row.map((ci, k) => (open ? g(k) : '') + `<button class="tag ${tagC(G.cards[ci])}${G.lift === k ? ' lift' : ''}" data-a="lift" data-i="${k}" data-fast>${esc(lab(G.cards[ci]))}</button>`).join('')}${open ? g(G.row.length) : ''}</div>`;
};
const V = {
  intro: () => `${top_(`${G.ch + 1}장`)}<div class="pic">${chap().pic}</div><h2>${chap().name}</h2>${bubble()}<p class="soft">엽전 ${G.goal[0]}닢을 모으면 이겨요.</p>${btn('start', chap().go, { c: 'go push' })}`,
  rule: () => `${top_(`${G.ch + 1}장`)}<h2>새 규칙: ${RULE[G.need[0]].name}</h2><p class="rulebig">${RULE[G.need[0]].scr}</p><span class="readme">소리 내어 읽어 주세요</span>${btn('read', '🔊 다시 읽기', { c: 'alt' })}${btn('ok', '알겠소', { c: 'go push' })}`,
  pick: () => { const L = line(), last = RULE[L.needs.at(-1)].scr;
    if (L.mode === 'torn') return `${bar()}${bubble()}<p class="soft small">${last}</p><div class="titles">${G.set.map(s => `<div class="tag t2">${esc(s)}</div>`).join('')}</div>${btn('look', '진짜 제목 보기', { c: 'go push' })}`;
    return `${bar()}${bubble()}<p class="soft small">${last}</p><div class="pick">${G.two.map((t, i) => `<button data-a="topic" data-i="${t}"><span class="emo">${LIST[L.list][t].pic}</span><span>${i + 1}. ${esc(title(LIST[L.list][t]))}</span></button>`).join('')}</div>`; },
  peek: () => { const m = line().mode, thing = line().list === 'THINGS' && G.ti === 0;
    return `${bar()}<h2>${esc(G.who[G.i])} 차례</h2>${m === 'line' ? '' : '<p class="soft small">돌려 보기, 사또만 빼고</p>'}${bubble()}${thing ? btn('rec', '물건 추천', { c: 'alt' }) : ''}${G.rec ? `<p class="note">${esc(G.rec)}</p>` : ''}${peekBox()}<button class="go" id="next" data-a="next" disabled>${G.ti + 1 < G.turn.length ? '다음 사람에게' : '다 봤어요'}</button>`; },
  line: () => { const t = tp(), L = line(), cur = G.q[0], full = cur == null;
    return `${bar()}${topicRow(t)}${bubble()}${full ? '' : `<div class="now">▶ ${esc(lab(G.cards[cur]))}</div>`}<p class="soft small">${G.lift != null ? '옮길 곳을 눌러요.' : full ? '자리를 옮기려면 선 사람을 눌러요.' : G.row.length ? '사또가 부르는 틈을 눌러요. 위가 작은 쪽.' : '한마디 하면 첫 자리에 서요.'}</p>${lane()}
    ${full ? (L.bet ? `<div class="row">${btn('flip', '틀림없다!', { i: 1 })}${btn('flip', '이만하면 됐다', { i: 0, c: 'go dim' })}</div>` : btn('flip', '호패를 뒤집어라!', { i: 0 })) : G.cards[cur].o >= 0 && G.q.slice(1).some(i => G.cards[i].o >= 0) ? btn('later', '나중에', { c: 'alt' }) : ''}`; },
  show: () => { const done = G.r === G.row.length, ns = G.row.map(i => G.cards[i].n), s = lineScore(ns, G.bet);
    return `${bar()}<div class="topic"><span class="emo">${tp().pic}</span><h2>${esc(title(tp()))}</h2></div><div class="col">${G.row.map((ci, k) => { const up = k < G.r; return `<div class="hopae${up ? ' up' : ''}${up && k && ns[k] < ns[k - 1] ? ' bad' : ''}${k === G.r - 1 ? ' now' : ''}"><span>${esc(lab(G.cards[ci]))}</span><b>${up ? ns[k] : '?'}</b></div>`; }).join('')}</div>${bubble()}
    ${done ? `<div class="verdict">${stamp(STAMP.line[Math.min(s.bad, 2)], s.bad)}<span>엽전 +${G.got}</span></div>${btn('after', '다음', { c: 'go push' })}` : btn('turn', `${G.r + 1}번째 뒤집기`, { c: 'go push' })}`; },
  mine: () => { const t = tp(), done = G.h >= mineTotal();
    return `${bar()}${topicRow(t)}${bubble()}${done ? pad('이 숫자다!')
      : `<h2>${esc(speaker(G.h))} 차례</h2><p class="soft">${G.h + 1} / ${mineTotal()}번째 한마디</p>${btn('said', '한마디 했어요', { c: 'go push' })}`}`; },
  torn: () => `${bar()}<h2>${RULE.torn.name}</h2>${bubble()}${G.h < 3 ? `<div class="say"><span>${esc(speaker(G.h))}</span><b>숫자 ${G.ns[G.h]}</b></div>` : ''}
    <div class="titles">${G.set.map((s, i) => btn('pickT', esc(s), { c: 'alt big', i, off: G.h < 1 })).join('')}</div>${G.h ? `<p class="center">지금 맞히면 엽전 ${tornCoin(G.h, 1)}닢</p>` : '<p class="soft small center">한마디를 들어야 맞힐 수 있어요.</p>'}${G.h < 3 ? btn('said', '한마디 했어요', { c: 'go push' }) : ''}`,
  // 백성은 의논해 숫자 하나, 다음은 사또의 정답. 차이는 폰이 셈한다
  satto: () => `${bar()}${topicRow(tp())}${bubble()}<p class="soft small">${G.h ? `백성의 숫자는 ${G.ans}. 사또가 밝힌 정답을 눌러요.` : '의논해서 정한 숫자 하나를 눌러요.'}</p>${pad(G.h ? '정답!' : '이 숫자요!')}`,
  res: () => `${bar()}${stamp(G.rs.big, G.rs.no)}<p class="center">${esc(G.rs.small)}</p><p class="center">엽전 +${G.got}</p>${bubble()}${btn('after', '다음', { c: 'go push' })}`,
  quiz: () => `${top_('임금님은 누구?')}${bubble()}<div class="titles">${QUIZ.opts.map((o, i) => btn('qz', o, { c: 'alt big', i })).join('')}</div>`,
  quiz2: () => `${top_('임금님 행차')}<div class="pic">👑</div>${bubble()}${btn('fin', '다음', { c: 'go push' })}`,
  end: () => `${top_(`${G.ch + 1}장`)}${stamp(STAMP.end[G.medal], G.medal === 2)}<p class="center">엽전 ${G.coin} / ${G.goal[0]}</p>${bubble()}${btn('prize', '사또의 상', { c: 'go push' })}`,
  award: () => `${top_('사또의 상')}${bubble()}${G.aw == null ? `<div class="pick2">${G.who.map((n, i) => btn('award', esc(n), { c: 'alt', i })).join('')}${btn('award', '모두', { c: 'alt', i: -1 })}</div>`
    : `${G.ch + 1 < GAME.chapters.length ? btn('nextch', `다음 장: ${CHAPTERS[G.ch + 1].name}`, { c: 'go push' }) : '<p class="push"></p>'}<div class="row">${btn('more', '한 번 더', { c: 'alt' })}${btn('done', '여기까지', { c: 'alt' })}</div>`}`,
};

// ---- 단추
const A = {
  read() { say(G.talk + (G.at === 'line' && G.q.length && G.row.length ? ' ' + rowSay(G.row) : '')); },
  start() { G.l = 0; G.coin = 0; startLine(); },
  ok() { learn([G.need[0]]); const need = G.need.slice(1); need.length ? go('rule', { need }, RULE[need[0]].say) : newLine(); },
  topic(t) {
    const L = line(), T = LIST[L.list][t]; G.t = t; G.mods = mixUp(MODS).slice(0, 3);
    if (L.mode === 'line') deal(T); if (L.mode === 'mine') G.num = 1 + rnd(100);
    if (L.mode === 'satto') return go('satto', { h: 0, key: '', ans: 0 }, `${topicSay(T)} ${TALK.satto[0]}`);
    const turn = L.mode === 'line' ? [...new Set(G.cards.filter(c => c.o >= 0).map(c => c.o))] : Array.from({ length: G.who.length }, (_, j) => (G.s + G.l + j) % G.who.length);
    go('peek', { turn, ti: 0, i: turn[0], rec: '' }, peekTalk(0));
  },
  look() { const turn = Array.from({ length: G.who.length }, (_, j) => (G.s + G.l + j) % G.who.length); go('peek', { turn, ti: 0, i: turn[0] }, peekTalk(0)); },
  rec() { G.rec = pool('goods', GOODS); save('game', G); render(); say(G.rec); },
  next() {
    const ti = G.ti + 1, m = line().mode; if (ti < G.turn.length) return go('peek', { ti, i: G.turn[ti], rec: '' }, peekTalk(ti), true);
    if (m === 'line') { const q = G.cards.map((_, i) => i); go('line', { q }, callCard(q[0])); } else if (m === 'mine') go('mine', { h: 0, key: '' }, mineTalk(0)); else go('torn', { h: 0 }, tornTalk(0));
  },
  gap(p) {
    const row = [...G.row]; if (G.lift != null) { const [c] = row.splice(G.lift, 1); row.splice(p > G.lift ? p - 1 : p, 0, c); return go('line', { row, lift: null }, G.q.length ? G.talk : fullTalk(row), G.q.length > 0); }
    row.splice(p, 0, G.q[0]); const q = G.q.slice(1); go('line', { row, q }, q.length ? callCard(q[0]) : fullTalk(row));
  },
  lift(k) { if (G.row.length < 2) return; go('line', { lift: G.lift === k ? null : k }, G.talk, true); },
  later() { const q = G.q.slice(1), at = q.findLastIndex(i => G.cards[i].o >= 0); q.splice(at + 1, 0, G.q[0]); go('line', { q }, callCard(q[0])); },
  flip(bet) { Object.assign(G, { r: 0, bet }); A.turn(); },
  turn() {
    const r = G.r + 1, ns = G.row.map(i => G.cards[i].n), c = G.cards[G.row[r - 1]], bad = r > 1 && c.n < ns[r - 2];
    let t = `${lab(c)}, ${c.n}. ${bad ? '새치기! ' + (c.o >= 0 && r < ns.length ? fill(pool('bad', TALK.bad), { 이름: (G.names || G.who)[c.o] || '백성' }) : '') : ''}${c.o === -1 ? tp().boss[2] : ''}`, o = { r };
    if (r === ns.length) { const s = lineScore(ns, G.bet); o = { r, got: s.coin, coin: G.coin + s.coin, lv: nextLv(G.lv, s.bad) };
      t += ' ' + (G.bet ? pool(s.bad ? 'betLose' : 'betWin', s.bad ? TALK.betLose : TALK.betWin) : (k => pool(k, TALK[k]))(['perfect', 'one', 'mess'][Math.min(s.bad, 2)])) + ' ' + coinSay(s.coin); }
    go('show', o, t.trim());
  },
  said() { const h = G.h + 1; go(line().mode, { h }, line().mode === 'mine' ? mineTalk(h) : tornTalk(h)); },
  dig(d) { const key = (G.key + d).replace(/^0+/, '').slice(0, 3); go(G.at, { key }, G.talk, true); },
  del() { go(G.at, { key: G.key.slice(0, -1) }, G.talk, true); },
  guess() {
    if (G.at === 'satto') return A.stand();
    const d = Math.abs(+G.key - G.num), c = nearCoin(d);
    go('res', { got: c, coin: G.coin + c, rs: { big: String(G.num), small: d ? `${G.key}라고 하셨어요. 차이는 ${d}.` : '딱 맞혔어요!' } }, `정답은 ${G.num}! ${d ? `차이는 ${d}. ` : ''}${pool(d === 0 ? 'mineExact' : 'mine' + c, TALK[d === 0 ? 'mineExact' : 'mine' + c])} ${coinSay(c)}`);
  },
  pickT(i) { const ok = i === G.real, c = tornCoin(G.h, ok);
    go('res', { got: c, coin: G.coin + c, rs: { big: G.set[G.real], small: ok ? '맞았다!' : `${josa(G.set[i], '이라고', '라고')} 하셨어요.`, no: !ok } }, `${pool(ok ? 'tornYes' : 'tornNo', TALK[ok ? 'tornYes' : 'tornNo'])} 진짜 제목은, ${G.set[G.real]}. ${coinSay(c)}`); },
  stand() {
    if (!G.h) return go('satto', { h: 1, ans: +G.key, key: '' }, fill(TALK.sattoAsk[0], { 수: G.key }));
    const n = +G.key, d = Math.abs(G.ans - n), c = nearCoin(d), k = 'satto' + c;
    go('res', { got: c, coin: G.coin + c, num: n, rs: { big: String(n), small: d ? `백성의 숫자는 ${G.ans}. 차이는 ${d}.` : '딱 맞혔어요!' } }, `정답은 ${n}! ${d ? `차이는 ${d}. ` : '딱 맞혔습니다! '}${pool(k, TALK[k])} ${coinSay(c)}`);
  },
  after() { G.l++; if (G.l < chap().lines.length) startLine(); else if (chap().last) go('quiz', {}, `${QUIZ.ask} ${QUIZ.opts.map((o, i) => `${NUMW[i]} 번, ${o}.`).join(' ')}`); else A.end(); },
  qz(i) { go('quiz2', { qa: i }, `${i === QUIZ.right ? QUIZ.yes : QUIZ.no} ${QUIZ.tell} ${QUIZ.after}`); },
  fin() { A.end(); },
  end() { const k = medalOf(G.coin, G.goal); medal(G.ch, k); save('lv', G.lv); go('end', { medal: k }, `${G.coin ? `모두 엽전 ${COUNT[G.coin]}.` : '엽전은 하나도 없습니다.'} ${STAMP.end[k]} ${chap().end[k]}${chap().clue ? ' ' + chap().clue : ''}`); },
  prize() { go('award', { aw: null }, TALK.award[0]); },
  award(i) { go('award', { aw: i }, `${i < 0 ? pool('awardedAll', TALK.awardedAll) : fill(pool('awarded', TALK.awarded), { 이름: G.who[i] })} ${chap().next || ''}`.trim()); },
  nextch() { const c = G.ch + 1; finish(); begin(c); }, more() { const c = G.ch; finish(); begin(c); }, done() { finish(); BASE.home(); },
};

const ART = `<svg class="art" viewBox="0 0 400 176" aria-hidden="true"><path d="M0 150H400V176H0Z" fill="#e8b84a"/><path d="M20 30Q200 6 380 30L366 52H34Z" fill="#26324d"/><path d="M34 52H366V62H34Z" fill="#d8432f"/><path d="M34 62H366V70H34Z" fill="#f6d36b"/><path d="M46 70H62V150H46ZM338 70H354V150H338Z" fill="#b5341f"/>
${[[105, 60, '#3c6fb4'], [172, 44, '#d8432f'], [235, 54, '#e8b84a'], [298, 36, '#8a5bb0']].map(([x, h, c]) => `<path d="M${x - 19} 152L${x - 13} ${146 - h}H${x + 13}L${x + 19} 152Z" fill="${c}"/><circle cx="${x}" cy="${136 - h}" r="15" fill="#ffdfc0"/><path d="M${x - 24} ${128 - h}H${x + 24}V${132 - h}H${x - 24}ZM${x - 11} ${128 - h}V${112 - h}H${x + 11}V${128 - h}Z" fill="#1d2233"/><circle cx="${x - 5}" cy="${138 - h}" r="2" fill="#1d2233"/><circle cx="${x + 5}" cy="${138 - h}" r="2" fill="#1d2233"/><path d="M${x - 4} ${144 - h}Q${x} ${148 - h} ${x + 4} ${144 - h}" stroke="#1d2233" stroke-width="1.8" fill="none"/>`).join('')}</svg>`;
const GAME = { title: '줄을 서시오', art: ART, unit: '줄', chapters: CHAPTERS.map(({ pic, name, go }) => ({ pic, name, go })), medals: STAMP.end, taken: ['사또', '이방', '돌쇠', '대감'], foot: () => '' };
boot();
