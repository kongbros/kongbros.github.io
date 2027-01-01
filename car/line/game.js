// 「줄을 서시오」 흐름. 글은 전부 data.js, 공통 뼈대는 common.js. 규칙·셈·화면은 docs/design.md 3절.
// 운전자(사또)는 듣고 말로만 한다. 누르는 것은 폰을 든 사람이다.
// place()가 car가 아니면(비행기·방) 운전자 대신 한 사람이 사또를 맡아 폰을 들고 누르고, 소리로 하던 것은 몸짓·손짓으로 한다(design2.md 7절). car에서는 아래 AIR 쪽이 하나도 켜지지 않는다.
const TONE = ['빨간', '파란'], NUMW = ['일', '이', '삼'], LIST = { TOPICS, SOUNDS, THINGS };
const KIND = { TOPICS: 'word', SOUNDS: 'sound', THINGS: 'thing' }, LINE_AT = ['pick', 'scale', 'peek', 'line', 'mine', 'torn', 'satto'];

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
// 숫자 패 주인(말하는 순서). i번째 주인은 (start+i) % 인원. 2명인 작은 줄은 한 사람이 패 두 개를 받지 않게 돌쇠가 기준으로 선다
const owners = (w, start, size) => Array.from({ length: size === 'big' ? 4 : size === 'boss' ? (w === 2 ? 3 : w) : w }, (_, i) => (start + i) % w);
const hasDol = (L, w) => L.size === 'small' && w === 2;

// ---- 글 고르기
const chap = () => CHAPTERS[G.ch], line = () => chap().lines[G.l], tp = () => LIST[line().list][G.t];
const title = (t, say) => t.what.replace('{n} ', '').replace('{w}', say ? '그 물건' : '○○');
const asked = (t, n, say) => t.what.replace('{n}', n + '만큼').replace('{w}', say ? '그 물건' : '○○');
// 이름은 호패를 나눌 때의 것(G.names). 뒤집는 중에 한 명이 내려도 선 줄은 그대로다
const lab = c => c.o === -1 ? '새치기 대감' : c.o === -2 ? '돌쇠' : ((G.names || G.who)[c.o] || '백성') + (c.d == null ? '' : ` ${TONE[c.d]} 패`);
const LAB = c => c.o === -2 && c.n === 50 ? `돌쇠 50${c.w ? ' · ' + c.w : ''}` : lab(c);      // 줄에서는 돌쇠의 숫자(50)가 보인다. 옛 저장의 돌쇠는 숫자가 숨은 채 줄에 선다
const speaker = h => G.who[(G.s + G.l + h) % G.who.length];
const topicSay = t => fill(TOPICSAY, { 주제: title(t, true), lo: t.lo, hi: t.hi });
const callOf = name => fill(pool('call', TALK.call), { 이름: name });
const callCard = ci => { const c = G.cards[ci];
  return c.o === -1 ? (line().list === 'SOUNDS' ? '비켜라! ' : TALK.callBoss[0] + ' ') + tp().boss[0] : callOf(lab(c)); };   // 옛 저장에는 줄을 기다리는 돌쇠가 있을 수 있다
const dolSay = () => { const c = G.cards.find(c => c.o === -2); return c ? fill(TALK.dol[0], { 말: c.w ? ', ' + c.w : '' }) + ' ' : ''; };
const mineTotal = () => G.who.length === 2 ? 4 : G.who.length;
const aired = () => place() !== 'car';
// 사또는 화면을 못 본다. 지금 줄, 엽전, 정답은 반드시 소리로도 나온다
const rowSay = row => `지금 줄은, 작은 쪽부터 ${row.map(i => LAB(G.cards[i])).join(', ')}.`;
const fullTalk = row => [rowSay(row), line().cry ? TALK.cryAsk[0] : '', line().bet ? betSay() : '', TALK[line().bet ? 'bet' : 'flip'][0]].filter(Boolean).join(' ');
// 장담은 지금 엽전을 알아야 고를 수 있다
const betSay = () => `지금 엽전은 ${COUNT[G.coin] || '하나도 없고'}, 목표는 ${COUNT[G.goal[0]]}.`;
const titlesSay = () => G.set.map((s, i) => `${NUMW[i]} 번, ${s}.`).join(' ');
function coinSay(got) {
  const c = G.coin + got, [a, b] = G.goal, now = got ? `엽전 ${COUNT[got]}!` : '엽전은 못 얻었습니다.';
  if (G.l + 1 >= chap().lines.length) return now;                 // 마지막 줄의 결과는 장 끝 화면이 말한다
  return `${now} ${c < a ? `목표까지 ${COUNT[a - c]} 남았습니다.` : c < b ? `목표는 채웠고, 명사또까지 ${COUNT[b - c]} 남았습니다.` : '벌써 명사또감입니다!'}`;
}
// 줄 세우기의 주제와 눈금은 숫자를 나누기 전 눈금 화면에서 읽는다(scale). 비행기에서는 화면에 눈금이 있으니 글은 짧게
const goalSay = () => `엽전 ${josa(COUNT[G.goal[0]], '이면', '면')} 이깁니다.`;
const scaleTalk = t => { const kind = KIND[line().list], first = G.ch === 0 && G.l === 0;
  const head = first ? `사또 나리, ${aired() ? '' : '한마디씩 듣고 작은 것부터 '}줄을 세워 주십시오! ${goalSay()} ` : '';       // 차의 사또는 할 일을 귀로만 안다
  return aired() ? (head + (t.ex ? '' : AIR.mid[kind])).trim() : head + (t.ex ? fill(EASYSAY, { 주제: title(t, true), a: t.ex[0], b: t.ex[1], c: t.ex[2] }) : `${topicSay(t)} ${fill(MID[kind], { 주제: asked(t, 50, true) })}`); };
const peekTalk = () => { const m = line().mode; return m === 'torn' ? `${titlesSay()} ${TALK.tornAgain[0]}` : m === 'line' ? '' : topicSay(tp()); };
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
// 조용한 자리: 폰이 마지막 사람에게서 사또에게로 건너가는 한 줄
const handLead = () => aired() && G.ti + 1 >= G.turn.length ? `<p class="hand">다 봤으면 사또 ${esc(G.lead)}에게 건네요. 사또는 이 화면을 보지 않아요.</p>` : '';
// 막히면 보는 글감. 숫자 패 화면 밑의 작은 단추로 연다(비밀이 아니다)
const stuckText = () => { const t = tp(); return KIND[line().list] === 'thing' ? `${CARD.eg}(양말이라면): ${t.eg}. ${CARD.stuck}: ${G.mods.join(', ')}` : t.seeds ? `${CARD.stuck}: ${t.seeds.join(', ')}` : ''; };
const stuckBtn = () => G.at === 'peek' && line().mode !== 'torn' && stuckText() && line().mode !== 'mine' ? (G.stuck ? `<p class="note small">${esc(stuckText())}</p>` : btn('stuck', '생각이 안 나요', { c: 'alt', fast: 1 })) : '';
const stamp = (t, no) => `<div class="stamp ${no ? 'no' : ''}">${esc(t)}</div>`;

// 꾹 누르는 동안만 보이는 비밀. i는 사람 번호
const SHUT = '<span class="big">꾹 누르고 몰래 봐요</span><span class="small">손을 떼면 가려져요</span>';
function secret(i) {
  const L = line(); if (L.mode === 'torn') return `<span class="small">${CARD.torn}</span><span class="real">${esc(G.set[G.real])}</span>`;
  const t = tp(), mine = L.mode === 'mine', kind = KIND[L.list], cs = mine ? [{ n: G.num, d: null }] : G.cards.filter(c => c.o === i), [a, b] = t.what.replace('{w}', '○○').split('{n}');
  const hint = [mine ? '' : CARD.think, CARD[mine ? 'mine' : kind], mine && kind === 'sound' ? CARD.sound : '', cs.length > 1 ? CARD.two : ''].filter(Boolean).join(' ');
  return cs.map(c => `<span class="card t${c.d ?? 2}"><span class="q">${c.d == null ? '' : `<small>${TONE[c.d]} 패 </small>`}${esc(a)}<b>${c.n}</b>만큼${esc(b)}</span>${rail(c.n)}</span>`).join('')
    + `${ends(t)}<span class="small">${esc(hint)}</span>`;
}

// ---- 줄 만들기
function twoTopics() {
  const L = line(), set = LIST[L.list], name = 'T' + L.list, n = set.length, easy = x => !L.easy || set[x].easy;
  if ((L.size === 'big' || L.size === 'boss') && L.list === 'TOPICS') { const a = draw(name, n, x => set[x].satto), b = draw(name, n, x => x !== a && !set[x].satto); return mixUp([a, b]); }   // 큰 줄과 대감 줄에는 사또를 놀리는 주제가 하나 든다
  const a = draw(name, n, easy); return [a, draw(name, n, x => x !== a && easy(x))];
}
function deal(t) {
  const L = line(), w = G.who.length, own = owners(w, G.s + G.l, L.size), seen = {};
  const extra = [L.size === 'boss' ? { o: -1, n: t.boss[1] } : null, hasDol(L, w) ? { o: -2, n: 50, w: t.ex?.[1] } : null].filter(Boolean);
  const want = GAPS[Math.max(0, G.lv - (L.list === 'SOUNDS' || own.length + extra.length >= 5 ? 1 : 0))], { nums, gap } = makeNums(own.length, want, extra.map(c => c.n));
  G.cards = [...own.map((o, i) => { seen[o] = (seen[o] ?? -1) + 1; return { o, n: nums[i], d: own.filter(x => x === o).length > 1 ? seen[o] : null }; }), ...extra.map(c => ({ ...c, d: null }))];
  G.names = [...G.who]; G.want = want; G.gap = gap; G.mods = mixUp(MODS).slice(0, 3);
}
function startLine() {
  const L = line(), need = [...(G.ch && L.mode === 'line' ? ['base'] : []), ...L.needs].filter(n => !seen.includes(n));      // 1장을 건너뛴 사람은 기본 규칙부터
  need.length ? go('rule', { need }, RULE[need[0]].say) : newLine();
}
function newLine() {
  const L = line(); Object.assign(G, { row: [], q: [], lift: null, bet: 0, r: 0, got: 0, h: 0, key: '', ans: 0, rec: '', stuck: 0, fixed: 0 });
  if (L.mode === 'torn') { const set = mixUp(TORN[draw('torn', TORN.length, i => TORN[i].lv === L.lv)].opts); Object.assign(G, { set, real: rnd(3), ns: [...mixUp([5 + rnd(21), 35 + rnd(31)]), 80 + rnd(18)] });   // 마지막만 늘 큰 수
    return go('pick', {}, `${L.scene} ${titlesSay()}`); }
  if (L.fix != null && !seen.includes('base')) { G.fixed = 1; draw('T' + L.list, LIST[L.list].length, x => x === L.fix); return A.topic(L.fix); }      // 처음 켠 폰의 첫 줄은 “무서운 것”으로 정해져 있다
  const two = twoTopics(); go('pick', { two }, `${L.scene} ${pool('pick', TALK.pick)} ${two.map((t, i) => `${NUMW[i]} 번, ${title(LIST[L.list][t], true)}.`).join(' ')}`);
}
const goalOf = (ch, n) => { const { goal: [a, b], lines } = CHAPTERS[ch]; return [a - (n >= 4 && lines.some(l => l.mode === 'line') ? 1 : 0), b]; };
// 조용한 자리에서는 먼저 사또를 맡을 사람을 고른다. 폰을 돌려 보는 것은 사또를 뺀 나머지(G.who)이고, 전체는 G.all
const begin = ch => aired() ? pickLead(ch) : start(ch, who);
function pickLead(ch) {
  const pick = (who.indexOf(load('lead', '')) + 1) % who.length;       // 지난번 사또의 다음 사람이 눌려 있다
  G = { air: 1, all: [...who], who: [...who], ch, pick }; go('lead', {}, '');
}
function start(ch, ws, lead) {
  const c = CHAPTERS[ch];
  G = { who: [...ws], ch, l: 0, s: rnd(ws.length), coin: 0, lv: Math.max(0, load('lv', 0) - 1), goal: goalOf(ch, ws.length) };
  if (lead) Object.assign(G, { air: 1, all: [...who], lead });
  if (ch === 0) return A.start();                                   // 첫 이야기는 글 화면 없이 바로 첫 줄로
  go('intro', {}, `${c.intro.join(' ')} 엽전 ${josa(COUNT[G.goal[0]], '을', '를')} 모으면 이깁니다.`);
}
// 인원이 바뀌어 이어서 할 때도 온다. 목표를 지금 인원에 맞춘다
function redo() {
  if (aired()) { if (G.at === 'lead' || !who.includes(G.lead)) return pickLead(G.ch); G.all = [...who]; G.who = who.filter(n => n !== G.lead); }   // 사또가 그대로면 나머지만 새 인원으로
  if (G.at === 'intro') return begin(G.ch); if (G.at === 'rule' || LINE_AT.includes(G.at)) G.goal = goalOf(G.ch, G.who.length); if (LINE_AT.includes(G.at)) newLine(); else { render(); if (G.talk) say(G.talk); } }
const canRedo = () => LINE_AT.includes(G.at), hasSecret = () => ['peek', 'line', 'mine', 'torn'].includes(G.at);
const ruleText = () => LINE_AT.includes(G.at) ? line().needs.map(n => RULE[n].say).join(' ') || RULE.base.say : '';

// ---- 화면
// 새 사람을 세울 때는 겹누름을 막는다(톡톡 누르면 아직 말 안 한 다음 사람까지 선다). 옮길 때만 data-fast
const lane = () => {
  const open = G.q.length || G.lift != null, cur = G.q[0], g = p => `<button class="gapb" data-a="gap" data-i="${p}"${G.lift != null ? ' data-fast' : ''}${G.lift != null && (p === G.lift || p === G.lift + 1) ? ' disabled' : ''}>${!G.row.length ? `${esc(josa(lab(G.cards[cur]), '이', '가'))} 말했어요` : p === 0 ? '맨 위' : p === G.row.length ? '맨 아래' : `${esc(LAB(G.cards[G.row[p - 1]]))} 아래`}</button>`;
  const tag = (ci, k) => G.cards[ci].o === -2 ? `<div class="tag dol">${esc(LAB(G.cards[ci]))}</div>` : `<button class="tag ${tagC(G.cards[ci])}${G.lift === k ? ' lift' : ''}" data-a="lift" data-i="${k}" data-fast>${esc(lab(G.cards[ci]))}</button>`;
  return `<div class="lane"><span class="laneend">↑ 1 ${esc(tp().lo)}</span>${G.row.map((ci, k) => (open ? g(k) : '') + tag(ci, k)).join('')}${open ? g(G.row.length) : ''}<span class="laneend">↓ 100 ${esc(tp().hi)}</span></div>`;
};
const V = {
  lead: () => `${top_(`${G.ch + 1}장`)}<h2>누가 사또를 할까요?</h2><p class="soft"><b>사또 = 줄 세우는 사람.</b> 숫자를 안 받아요. 폰을 들고 눌러요.</p><div class="pick2">${G.all.map((n, i) => btn('leadPick', esc(n), { c: 'alt' + (G.pick === i ? ' on' : ''), i, fast: 1 })).join('')}</div>${btn('leadRnd', '폰이 정해 줘', { c: 'alt', fast: 1 })}${btn('leadGo', `사또 ${esc(G.all[G.pick])}, 시작!`, { c: 'go push' })}`,
  intro: () => `${top_(`${G.ch + 1}장`)}<div class="pic">${chap().pic}</div><h2>${chap().name}</h2>${bubble()}<p class="soft">엽전 ${G.goal[0]}닢을 모으면 이겨요.</p>${G.lead ? `<p class="soft">오늘의 사또: <b>${esc(G.lead)}</b></p>` : ''}${btn('start', chap().go, { c: 'go push' })}`,
  rule: () => `${top_(`${G.ch + 1}장`)}<h2>새 규칙: ${RULE[G.need[0]].name}</h2><p class="rulebig">${RULE[G.need[0]].scr}</p>${hushed() ? '' : `<span class="readme">소리 내어 읽어 주세요</span>${btn('read', '🔊 다시 읽기', { c: 'alt' })}`}${btn('ok', '알겠소', { c: 'go push' })}`,
  pick: () => { const L = line(), last = L.needs.length ? RULE[L.needs.at(-1)].scr : '';
    if (L.mode === 'torn') return `${bar()}${bubble()}<p class="soft small">${last}</p><div class="titles">${G.set.map(s => `<div class="tag t2">${esc(s)}</div>`).join('')}</div>${btn('look', '진짜 제목 보기', { c: 'go push' })}`;
    return `${bar()}${bubble()}${last ? `<p class="soft small">${last}</p>` : ''}<div class="pick">${G.two.map((t, i) => `<button data-a="topic" data-i="${t}"><span class="emo">${LIST[L.list][t].pic}</span><span>${i + 1}. ${esc(title(LIST[L.list][t]))}</span></button>`).join('')}</div>`; },
  scale: () => { const t = tp(), L = line(), ex = t.ex, rows = [[1, ex ? ex[0] : t.lo], [50, ex ? ex[1] : '사또가 정해요'], [100, ex ? ex[2] : t.hi]];
    return `${bar()}<div class="topic big"><span class="emo">${t.pic}</span><h2>${esc(title(t))}</h2></div>${bubble()}<div class="scale">${rows.map(([n, w]) => `<div class="${n === 50 ? 'mid' : ''}"><b>${n}</b><span>${esc(w)}</span></div>`).join('')}</div>${btn('deal', '숫자 받기', { c: 'go push' })}`; },
  peek: () => { const m = line().mode, thing = line().list === 'THINGS' && G.ti === 0;
    return `${bar()}<h2>${esc(G.who[G.i])}만 봐요</h2>${m === 'line' ? '' : '<p class="soft small">돌려 보기, 사또만 빼고</p>'}${bubble()}${thing ? btn('rec', '물건 추천', { c: 'alt' }) : ''}${G.rec ? `<p class="note">${esc(G.rec)}</p>` : ''}${peekBox()}${stuckBtn()}${handLead()}<button class="go" id="next" data-a="next" disabled>${G.ti + 1 < G.turn.length ? esc(G.who[G.turn[G.ti + 1]]) + '에게 폰을 줘요' : '다 봤어요'}</button>`; },
  line: () => { const t = tp(), L = line(), cur = G.q[0], full = cur == null;
    return `${bar()}${topicRow(t)}${bubble()}${full ? '' : `<div class="now">▶ ${esc(lab(G.cards[cur]))}</div>`}<p class="soft small">${G.lift != null ? '옮길 곳을 눌러요.' : full ? '자리를 옮기려면 선 사람을 눌러요.' : G.row.length ? `${esc(josa(lab(G.cards[cur]), '이', '가'))} 말하면, 그 말은 어디쯤? 1에 가까우면 위, 100에 가까우면 아래 자리를 눌러요.` : '한마디 하면 눌러요.'}</p>${lane()}
    ${full ? (L.bet ? `<div class="row">${btn('flip', '틀림없다!', { i: 1 })}${btn('flip', '이만하면 됐다', { i: 0, c: 'go dim' })}</div>` : btn('flip', '숫자 패를 뒤집어라!', { i: 0 })) : G.ch > 0 && G.cards[cur].o >= 0 && G.q.slice(1).some(i => G.cards[i].o >= 0) ? btn('later', '나중에', { c: 'alt' }) : ''}`; },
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
  leadPick(i) { go('lead', { pick: i }, '', true); },
  leadRnd() { const was = G.all.indexOf(load('lead', '')), w = G.all.map((_, i) => i === was ? 1 : 2); let r = rnd(w.reduce((a, b) => a + b)), i = 0; while (r >= w[i]) r -= w[i++]; A.leadPick(i); },   // 지난번 사또는 몫을 반으로
  leadGo() { const lead = G.all[G.pick]; save('lead', lead); start(G.ch, G.all.filter(n => n !== lead), lead); },
  read() { say(G.talk + (G.at === 'line' && G.q.length && G.row.length ? ' ' + rowSay(G.row) : '')); },
  start() { G.l = 0; G.coin = 0; startLine(); },
  ok() { learn([G.need[0]]); const need = G.need.slice(1); need.length ? go('rule', { need }, RULE[need[0]].say) : newLine(); },
  topic(t) {
    const L = line(), T = LIST[L.list][t]; G.t = t; G.mods = mixUp(MODS).slice(0, 3);
    if (L.mode === 'line') { deal(T); return go('scale', {}, scaleTalk(T)); }                    // 숫자를 나누기 전에 다 같이 눈금을 본다
    if (L.mode === 'mine') G.num = 1 + rnd(100);
    if (L.mode === 'satto') return go('satto', { h: 0, key: '', ans: 0 }, `${topicSay(T)} ${TALK.satto[0]}`);
    const turn = Array.from({ length: G.who.length }, (_, j) => (G.s + G.l + j) % G.who.length);
    go('peek', { turn, ti: 0, i: turn[0], rec: '', stuck: 0 }, peekTalk());
  },
  deal() { const turn = [...new Set(G.cards.filter(c => c.o >= 0).map(c => c.o))]; go('peek', { turn, ti: 0, i: turn[0], rec: '', stuck: 0 }, peekTalk()); },
  stuck() { G.stuck = 1; save('game', G); document.querySelector('[data-a=stuck]')?.replaceWith(Object.assign(document.createElement('p'), { className: 'note small', textContent: stuckText() })); },   // 화면을 다시 그리면 이미 본 비밀이 다시 잠겨 [다음] 단추가 꺼진다
  look() { const turn = Array.from({ length: G.who.length }, (_, j) => (G.s + G.l + j) % G.who.length); go('peek', { turn, ti: 0, i: turn[0] }, peekTalk()); },
  rec() { G.rec = pool('goods', GOODS); save('game', G); render(); say(G.rec); },
  next() {                                                            // 줄 세우기에서 돌쇠는 기준으로 먼저 서 있다(row)
    const ti = G.ti + 1, m = line().mode; if (ti < G.turn.length) return go('peek', { ti, i: G.turn[ti], rec: '', stuck: 0 }, peekTalk(), true);
    if (m === 'line') { const all = G.cards.map((_, i) => i), row = all.filter(i => G.cards[i].o === -2), q = all.filter(i => !row.includes(i)); go('line', { q, row }, dolSay() + callCard(q[0])); } else if (m === 'mine') go('mine', { h: 0, key: '' }, mineTalk(0)); else go('torn', { h: 0 }, tornTalk(0));
  },
  gap(p) {
    const row = [...G.row]; if (G.lift != null) { const [c] = row.splice(G.lift, 1); row.splice(p > G.lift ? p - 1 : p, 0, c); return go('line', { row, lift: null }, G.q.length ? G.talk : fullTalk(row), G.q.length > 0); }
    row.splice(p, 0, G.q[0]); const q = G.q.slice(1); go('line', { row, q }, q.length ? callCard(q[0]) : fullTalk(row));
  },
  lift(k) { if (G.row.length < 2 || G.cards[G.row[k]].o === -2) return; go('line', { lift: G.lift === k ? null : k }, G.talk, true); },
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
    go('res', { got: c, coin: G.coin + c, rs: { big: String(G.num), small: d ? `${josa(G.key, '이라고', '라고')} 하셨어요. 차이는 ${d}.` : '딱 맞혔어요!' } }, `정답은 ${G.num}! ${d ? `차이는 ${d}. ` : ''}${pool(d === 0 ? 'mineExact' : 'mine' + c, TALK[d === 0 ? 'mineExact' : 'mine' + c])} ${coinSay(c)}`);
  },
  pickT(i) { const ok = i === G.real, c = tornCoin(G.h, ok);
    go('res', { got: c, coin: G.coin + c, rs: { big: G.set[G.real], small: ok ? '맞았다!' : `${josa(G.set[i], '이라고', '라고')} 하셨어요.`, no: !ok } }, `${pool(ok ? 'tornYes' : 'tornNo', TALK[ok ? 'tornYes' : 'tornNo'])} 진짜 제목은, ${G.set[G.real]}. ${coinSay(c)}`); },
  stand() {
    if (!G.h) return go('satto', { h: 1, ans: +G.key, key: '' }, fill(TALK.sattoAsk[0], { 수: G.key }));
    const n = +G.key, d = Math.abs(G.ans - n), c = nearCoin(d), k = 'satto' + c;
    go('res', { got: c, coin: G.coin + c, num: n, rs: { big: String(n), small: d ? `백성의 숫자는 ${G.ans}. 차이는 ${d}.` : '딱 맞혔어요!' } }, `정답은 ${n}! ${d ? `차이는 ${d}. ` : '딱 맞혔습니다! '}${pool(k, TALK[k])} ${coinSay(c)}`);
  },
  after() { if (G.ch === 0 && G.l === 0) learn(['base']); G.l++; if (G.l < chap().lines.length) startLine(); else if (chap().last) go('quiz', {}, `${QUIZ.ask} ${QUIZ.opts.map((o, i) => `${NUMW[i]} 번, ${o}.`).join(' ')}`); else A.end(); },
  qz(i) { go('quiz2', { qa: i }, `${i === QUIZ.right ? QUIZ.yes : QUIZ.no} ${QUIZ.tell} ${QUIZ.after}`); },
  fin() { A.end(); },
  end() { const k = medalOf(G.coin, G.goal); medal(G.ch, k); save('lv', G.lv); go('end', { medal: k }, `${G.coin ? `모두 엽전 ${COUNT[G.coin]}.` : '엽전은 하나도 없습니다.'} ${STAMP.end[k]} ${chap().end[k]}${chap().clue ? ' ' + chap().clue : ''}`); },
  prize() { go('award', { aw: null }, TALK.award[0]); },
  award(i) { go('award', { aw: i }, `${i < 0 ? pool('awardedAll', TALK.awardedAll) : fill(pool('awarded', TALK.awarded), { 이름: G.who[i] })} ${chap().next || ''}`.trim()); },
  nextch() { const c = G.ch + 1; finish(); begin(c); }, more() { const c = G.ch; finish(); begin(c); }, done() { finish(); BASE.home(); },
};

// ---- 조용한 자리(place가 car가 아님)에서 바뀌는 글과 집·도움 화면. 자료는 한 번 고쳐 쓰고(applyAir), 차에서는 아무것도 안 건드린다
const AIR = {
  safe: '사또는 한 명 정해요. 사또는 비밀이 적힌 화면만 보지 않으면 돼요. 목소리는 작게, 몸짓은 크게!',
  who: '셋부터 넷까지예요. 한 명은 사또를 맡아요.',
  few: '셋부터 할 수 있어요. 둘이면 이런 게임이 있어요',
  mid: { word: '사또는 “딱 가운데인 50”은 무엇인지 하나 정해서 모두에게 말해 주세요. 그다음 숫자를 받아요.',
    sound: '사또는 “딱 가운데인 50”은 어떤 얼굴과 손짓인지 하나 정해서 직접 보여 주세요. 그다음 숫자를 받아요.',
    thing: '사또는 물건을 하나 골라서 본보기를 말해 주세요. 이를테면 구멍 난 양말! 그다음 숫자를 받아요.' },
  rule: { cry: ['줄이 이상하면 딱 한 번, 손을 들고 작게 “억울하옵니다!”라고만 해요. 사또는 듣고 줄을 고칠 수 있어요.', '이번부터 억울한 백성은 손을 들 수 있습니다. 작게, 억울하옵니다! 딱 이 말만 됩니다. 왜 억울한지는 말하면 안 됩니다. 사또 나리는 보고 줄을 고치셔도 됩니다.'],
    sound: ['소리도 안 나와요. 얼굴과 손으로만 알려요. 몸짓은 크게!', '오늘은 소리도 안 납니다. 얼굴과 손으로만 알려 주십시오. 몸짓은 크게 해 주십시오.'],
    hush: ['사또의 숫자를 몸짓으로만 알려요. 소리도 안 나요. 얼굴과 손으로만! 사또도 몸짓으로 “이것보다 더?” 하고 물어요.', '이번엔 사또 나리의 숫자를 몸짓으로만 알려 드립니다. 소리는 내지 않고, 얼굴과 손으로 해 주십시오. 사또 나리도 되물으실 땐 몸짓으로 물으십시오.'] },
  flip: '다 되셨으면, 숫자 패를 뒤집으십시오.', cryAsk: '억울한 자는 손을 드시오!', cardSound: '소리 없이 얼굴과 손으로만 해요. 실감 나게!',
};
// 소리의 크기로만 견줄 수 있는 소리 주제(loud)는 빼고, 차의 말(운전·차)이 든 글을 바꾼다
function applyAir() {
  const swap = { '운전': '낮잠', '차 타기': '긴 이동' }, by = (pic, o) => Object.assign(TOPICS.find(t => t.pic === pic), o);
  for (const t of TOPICS) if (t.seeds) t.seeds = t.seeds.map(x => swap[x] ?? x);
  by('🛑', { hi: '당장 멈춰야 한다' }); by('😮', { hi: '의자에서 떨어진다' }); by('🚗', { what: '여기서 하면 {n} 혼나는 일', hi: '쫓겨난다' });
  SOUNDS.splice(0, SOUNDS.length, ...SOUNDS.filter(t => !t.loud)); for (const t of SOUNDS) t.what = t.what.replace(/내는 소리$/, '내는 얼굴').replace(/웃음소리$/, '웃는 얼굴').replace(/부르는 콧노래$/, '짓는 얼굴');
  for (const k in AIR.rule) [RULE[k].scr, RULE[k].say] = AIR.rule[k];
  TALK.flip = [AIR.flip]; TALK.cryAsk = [AIR.cryAsk]; CARD.sound = AIR.cardSound;
}
const fewAir = () => aired() && who.length < 3;
const fewNote = () => { note = AIR.few + ' ›'; render(); scrollTo(0, 0); };
const homeCar = homeView, helpCar = helpView;
// 첫 화면: 한 문장 목표를 제목 밑에, 하는 법 석 줄은 접고, 처음 누르는 단추는 “시작”
const easyHome = h => h.replace('</h1>', `</h1><p class="goal">${GOAL}</p>`)
  .replace(/<h2>하는 법<\/h2>(<ol>.*?<\/ol>)(<button class="alt" data-a="rules">.*?<\/button>)?/s, '<details class="how"><summary>하는 법 보기</summary>$1$2</details>')
  .replace(/(<button class="(?:go|alt)" data-a="begin" data-i="(\d+)">)[^<]*</, (_, open, i) => `${open}${Object.keys(prog).length ? `${+i + 1}번 이야기 · ${CHAPTERS[i].name}` : G ? '새로 시작' : '시작'}<`);
homeView = () => {
  if (!aired()) return easyHome(homeCar());
  const h = easyHome(homeCar()).replace(SAFE, AIR.safe).replace('같이 탄 사람', '같이 하는 사람').replace('운전자는 빼고 두 명부터 네 명까지예요.', AIR.who).replace(/<button class="alt" data-a="rules">.*?<\/button>/, '');
  const quiet = hushed() ? h.replace(/<button class="alt" data-a="sound">.*?<\/button>/, '') : h;      // 소리가 없는 곳에는 읽어 주기 단추도 없다
  return !fewAir() ? quiet : quiet.replace(/(<button class="go" data-a="resume">.*?<\/button>)?<button class="(?:go|alt)" data-a="begin" data-i="\d+">.*?<\/button>/, note ? '' : `<a class="note" href="../car/">${AIR.few} ›</a>`);   // 눌러서 안내가 이미 떴으면 한 번만
};
helpView = () => !aired() || !hushed() ? helpCar() : helpCar().replace(/<button class="alt" data-a="sound">.*?<\/button>/, '');
const baseBegin = BASE.begin, baseResume = BASE.resume;
Object.assign(BASE, { begin(i) { if (fewAir()) return fewNote(); baseBegin(i); }, resume() { if (fewAir()) return fewNote(); baseResume(); } });
if (aired()) applyAir();
if (G && !!G.air !== aired()) finish();                  // 차에서 하던 판을 비행기에서 이어 하지 않는다(그 반대도)

const ART = `<svg class="art" viewBox="0 0 400 176" aria-hidden="true"><path d="M0 150H400V176H0Z" fill="#e8b84a"/><path d="M20 30Q200 6 380 30L366 52H34Z" fill="#26324d"/><path d="M34 52H366V62H34Z" fill="#d8432f"/><path d="M34 62H366V70H34Z" fill="#f6d36b"/><path d="M46 70H62V150H46ZM338 70H354V150H338Z" fill="#b5341f"/>
${[[105, 60, '#3c6fb4'], [172, 44, '#d8432f'], [235, 54, '#e8b84a'], [298, 36, '#8a5bb0']].map(([x, h, c]) => `<path d="M${x - 19} 152L${x - 13} ${146 - h}H${x + 13}L${x + 19} 152Z" fill="${c}"/><circle cx="${x}" cy="${136 - h}" r="15" fill="#ffdfc0"/><path d="M${x - 24} ${128 - h}H${x + 24}V${132 - h}H${x - 24}ZM${x - 11} ${128 - h}V${112 - h}H${x + 11}V${128 - h}Z" fill="#1d2233"/><circle cx="${x - 5}" cy="${138 - h}" r="2" fill="#1d2233"/><circle cx="${x + 5}" cy="${138 - h}" r="2" fill="#1d2233"/><path d="M${x - 4} ${144 - h}Q${x} ${148 - h} ${x + 4} ${144 - h}" stroke="#1d2233" stroke-width="1.8" fill="none"/>`).join('')}</svg>`;
const GAME = { title: '줄을 서시오', art: ART, unit: '줄', chapters: CHAPTERS.map(({ pic, name, go }) => ({ pic, name, go })), medals: STAMP.end, taken: ['사또', '이방', '돌쇠', '대감'], foot: () => '' };
boot();
