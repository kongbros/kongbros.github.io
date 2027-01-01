// 「수상한 친절」 흐름. 글·그림은 data.js, 뼈대는 common.js·quiet.js. 규칙·화면은 docs/design2.md 6절.
// 비밀(할 일·금지 낱말)은 G(저장)에 있고, DOM에는 꾹 누르는 동안(#pad의 .peek-see, 도움의 #peek)에만 들어간다.
// 요원(agent)은 봉투 하나의 주인이다. 한 명이거나(2·3명, 4명 따로따로) 두 명(4명 두 편). 빠진 요원은 out으로 표시만 하고 지우지 않는다(기록이 번호로 가리킨다).
const WHERE = { a: '비행기에서', c: '차에서', r: '방에서', e: '밥 먹는 곳에서', x: '그 밖의 곳에서' }, WHERE_ORDER = ['a', 'c', 'r', 'e', 'x'], WHERE_OF = { air: 'a', car: 'c', room: 'r' };
const SLEEPY = ['live', 'mine', 'seal', 'pick', 'stop', 'goal', 'people'];       // 폰을 내려놓는 화면: 화면 켜 두기를 하지 않는다
const FALLBACK = [PRIZES.find(p => p.stat === 'none'), { name: '발소리 없는 요원', why: '이번에는 조용히 지켜보았다.' }, { name: '꼬리를 감춘 요원', why: '아직 아무도 정체를 모른다.' }, { name: '수염이 길어진 요원', why: '다음 작전을 기다리는 중이다.' }];   // 해낸 것이 하나도 없는 요원의 상
const SHUT = '<span class="eye">🤫</span><span class="hint">꾹 누르는 동안만 보여요<br>폰을 내 쪽으로 세워요</span>';

// ---- 작은 도구
const pick_ = l => l[rnd(l.length)];
const OP = () => OPS[G.ch], alive = () => G.agents.filter(a => !a.out), idx = a => G.agents.indexOf(a), cur = () => G.agents[G.ag], sv = () => save('game', G);
const nm = a => a.n.length > 1 ? josa(a.n[0], '과', '와') + ' ' + a.n[1] : a.n[0];
const quip = k => pool('say.' + k, SAY[k]);
const total = a => Object.values(a.done).reduce((x, y) => x + y, 0);
const when = t => { const d = new Date(t), s = d.toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' }); return d.toDateString() === new Date().toDateString() ? s : `${d.getMonth() + 1}/${d.getDate()} ${s}`; };
const fillOrder = h => fill(ORDERS[h.o][4], { 상대: G.S ? '건너편' : h.to == null ? '' : G.agents[h.to].n[0] });
const syncWho_ = () => { G.who = alive().flatMap(a => a.n); };
const goalNow = () => OP().quota[G.S ? 2 : G.who.length === 2 ? 0 : 1];
const stip = (k, t) => seen.includes(k) ? '' : tipOnce(k, t);       // 한 번만 뜨는 한 줄 말풍선
const padFor = ag => peekPad(nm(ag)).replace('class="peek-pad"', ag.hold.length > 1 ? 'class="peek-pad multi"' : 'class="peek-pad"');      // 할 일이 여럿이면 꾹 누르는 동안 비밀이 화면 가득(엄지에 안 가린다)
const handAcross = () => `<p class="hand">건너편에 천천히 건네요. 통로가 비었는지 먼저 봐요.</p>`;

// ---- 명령 고르기. 곳·자리·사람 수에 맞는 것만. 다 나올 때까지 되풀이하지 않는다(draw)
const needTo = o => ORDERS[o][4].includes('{상대');
const across = (a, b) => G.seat === 'aisle' && G.agents[a].side !== G.agents[b].side;
const targets = (a, o) => alive().map(idx).filter(t => t !== a && (ORDERS[o][2] === 'f' || !across(a, t)));
// 1작전(G.ch 0)은 lv 1까지 EASY의 쉬운 할 일만. lv 0 모든 조건 · 1 첫 명령은 '*' 곳이어야 한다와 첫 봉투 도장 1을 푼다 · 2 이미 나온 것도 된다
function newHold(a, slot, pref, old) {
  const ag = G.agents[a], first = G.ch === 0 && !total(ag), dry = slot === 'b' && !alive().some(x => x !== ag && x.tickets > 0), kinds = slot === 'sm' ? mixUp(['s', 'm']) : dry ? ['o'] : [slot];      // 물을 사람이 없으면 미끼는 소용없다
  const ok = (kind, lv) => i => { const [k, st, seat, where] = ORDERS[i];
    return k === kind && (where === '*' || where === G.where) && (lv > 1 || !G.used.includes(i)) && (G.ch !== 0 || lv > 1 || EASY.includes(i)) && (lv > 0 || ((!first || st === 1) && (!pref || where === '*'))) && (G.S ? seat === 'f' : !needTo(i) || targets(a, i).length > 0); };
  let o = null;
  for (let lv = 0; lv < 3 && o == null; lv++) for (const kind of kinds) { try { o = draw('ord', ORDERS.length, ok(kind, lv)); break; } catch { /* 이 단계엔 맞는 것이 없다 */ } }
  if (o == null) o = ORDERS.findIndex(x => x[0] === kinds[0]);
  G.used.push(o);
  const mine = ag.hold.map(h => h.seal), free = SEALS.filter(s => !mine.includes(s) && s !== old), any = SEALS.filter(s => !mine.includes(s)), list = free.length ? free : any;
  return { o, slot, seal: list.length ? list[rnd(list.length)] : old, to: !needTo(o) ? null : G.S ? 1 - a : pick_(targets(a, o)) ?? null, ty: ORDERS[o][0] === 'o' ? rnd(TYPO.length) : null };
}
function newWord(a) { const others = G.S ? [1 - a] : alive().map(idx).filter(t => t !== a); return { w: draw('word', WORDS.length), to: others[rnd(others.length)] }; }
function dealEnv(i) { const ag = G.agents[i]; ag.hold = []; ag.news = 0; (G.S ? OP().team : OP().mix).forEach((slot, k) => ag.hold.push(newHold(i, slot, k === 0))); ag.word = OP().word ? newWord(i) : null; }        // words(금지 낱말로 받은 몫)는 새 봉투를 받아도 그대로
function newCode() { for (let t = 0; t < 40; t++) { const c = pool('code', CODES); if (!G.agents.some(a => a.code === c)) return c; } return pick_(CODES) + '2'; }
const blank = (n, side) => ({ n, side, code: newCode(), hold: [], word: null, words: 0, tickets: G.ch === 3 || G.ch === 0 ? null : TICKETS, opened: 0, nose: 0, caught: 0, swaps: 0, done: { k: 0, s: 0, m: 0, o: 0, b: 0, d: 0, z: 0 }, out: false });
function makeAgents() {
  const sd = sides(G.ch), at = i => sd[0].includes(i) ? 0 : 1; G.agents = []; G.used = []; G.log = []; G.stamps = 0; G.more = 0;
  (G.S ? sd : G.who.map((_, i) => [i])).forEach((g, k) => G.agents.push(blank(g.map(i => G.who[i]), G.S ? k : at(g[0]))));
  G.agents.forEach((_, i) => dealEnv(i)); G.goal = goalNow();
}
const dealOrder = ags => ags.map(idx).sort((a, b) => G.agents[a].side - G.agents[b].side || a - b);     // 같은 편이 이어져야 통로를 한 번만 건넌다

// ---- 봉투의 속: 꾹 누르는 동안만 만든다
const envHTML = (ag, only) => `<h3>요원 ${esc(ag.code)}</h3>${(only == null ? ag.hold : [ag.hold[only]]).map(h => `<p class="ord${ag.hold.length === 1 ? ' big' : ''}">${ag.hold.length === 1 ? '' : `<b>${h.seal}</b> `}${ORDERS[h.o][0] === 'b' ? '<em>미끼! “임무지?”를 들으면 성공.</em> ' : ''}${esc(fillOrder(h))}${h.ty == null ? '' : `<i class="typo">${esc(TYPO[h.ty])}</i>`}${ag.hold.length === 1 ? '' : `<small>도장 ${ORDERS[h.o][1]}</small>`}</p>`).join('')}`
  + (only == null && ag.word ? (ag.words >= WORD_MAX ? '<p class="ord word">금지 낱말은 다 모았어요.</p>' : `<p class="ord word">🤐 ${esc(fill('{상대가} 이 말을 하면 도장!', { 상대: G.S ? '건너편' : G.agents[ag.word.to].n[0] }))} <b>“${esc(WORDS[ag.word.w])}”</b></p>`) : '') ;
const tix = a => a.tickets == null ? (G.ch === 3 ? '들켜도 돼요' : '') : `<span aria-label="물어볼 기회 ${a.tickets}">${'●'.repeat(a.tickets)}<s>${'○'.repeat(TICKETS - a.tickets)}</s></span>`;
const ENV = '<svg viewBox="0 0 80 56" aria-hidden="true"><rect x="2" y="4" width="76" height="48" rx="4" fill="#8a6b45"/><path d="M2 7L40 33L78 7" fill="#7a5d3a" stroke="#6a4f30" stroke-width="2.500"/><g transform="translate(28 20) scale(.4)">' + SEAL + '</g></svg>';

// ---- 규칙은 봉투를 다 받은 뒤, 처음 볼 때 한 번만
function afterDeal() { const k = ruleNext([G.ch === 3 ? 'last' : 'catch']); if (k) go('rule', { rk: k }); else go('live', {}, G.log.length ? quip('idle') : SAY.start[0]); }
const dealAll = () => go('deal', { dq: dealOrder(alive()), k: 0, sawk: 0 });

// ---- 고른 뒤: 도장, 의심 표, 기록, 새 명령
const hurt = by => { const t = by == null ? null : G.agents[by]; if (t && t.tickets > 0) t.tickets--; };
const one = () => cur().hold.length === 1;        // 봉투에 할 일이 하나뿐이면(1작전) 봉투를 연 자리에서 한 번 눌러 끝나고 작전 중 화면으로 돌아간다
const back = talk => G.stamps >= G.goal && !G.more ? go('goal', { sel: null, pend: null }, talk) : go(one() ? 'live' : 'mine', { sel: null, pend: null }, talk);
function settle(how, by) {       // seal 화면: done 해냈다 · caught 들켰다 · bait 미끼가 먹혔다
  const ag = cur(), k = G.sel, h = ag.hold[k], [kind, full] = ORDERS[h.o], g = how === 'bait' ? 2 : how === 'done' || G.ch === 3 ? full : 0;
  G.stamps += g; if (g) ag.done[kind]++;
  if (how === 'caught') { ag.caught++; if (by != null) { const t = G.agents[by]; t.nose++; if (t.tickets != null) t.tickets = Math.min(TICKETS, t.tickets + 1); } }     // 맞히면 잃은 표가 한 장 돌아온다
  if (how === 'bait') hurt(by);
  G.log.push({ t: Date.now(), a: G.ag, o: h.o, to: h.to, by, how, g });
  ag.hold[k] = newHold(G.ag, h.slot, k === 0, h.seal); G.fresh = ag.hold[k].seal; ag.news = one() ? 1 : 0;      // news: 봉투에 아직 안 본 새 할 일(1작전)
  back(quip(how === 'caught' ? 'caught' : 'done'));
}
function wrongGuess(by) { hurt(by); G.log.push({ t: Date.now(), a: G.ag, by, how: 'wrong', g: 0 }); back(quip('wrong')); }
const ask = (how, cands) => cands.length > 1 ? go('pick', { pend: { how, cands } }) : how === 'wrong' ? wrongGuess(cands[0]) : settle(how, cands[0] ?? null);
const others = () => alive().map(idx).filter(t => t !== G.ag);

// ---- 상
function givePrizes() {
  const ags = alive(), got = prizes(PRIZES, ags.map(a => ({ ...a.done, nose: a.nose, caught: a.caught }))), spare = FALLBACK.filter(f => !got.some(g => g.name === f.name));
  return got.map(g => g.n > 0 || g.stat === 'none' ? g : { ...spare.shift(), n: 0 });      // 0번 한 것으로는 상을 주지 않는다
}
const endPages = () => {
  const svg = (vb, body) => `<svg viewBox="${vb}" aria-hidden="true">${body}</svg>`, boss = m => svg('0 -4 140 128', BOSS(m)), can = svg('0 0 60 50', CAN), o = OP();
  const wow = G.log.filter(e => e.react === 0).length, head = G.stamps < G.goal ? EARLY.map(t => ({ t: fill(t, { n: G.stamps }), a: boss('nap') })) : [{ t: o.end, a: boss('proud') }];   // 못 채워도 이야기는 이어진다
  if (wow) head[0].s = fill(REPORT.count, { n: wow });
  head[0].win = true;        // 첫 쪽에 성공!/아쉬워요! 머리를 크게
  const tale = (G.ch === 0 ? o.intro.split('\n') : o.intro.split('\n').slice(1)).map(t => ({ t, a: boss(G.ch === 2 ? 'nap' : 'work') }));      // 작전 앞에 있던 이야기는 끝 화면 대사로
  return [...head, ...tale, ...(o.clue ? [{ t: o.clue, a: G.ch === 1 ? boss('work') : can }] : []), ...(G.ch === 3 ? FINALE.map((t, i) => ({ t, a: [boss('rain'), can, boss('proud'), boss('proud'), svg('0 0 60 60', SEAL)][i] })) : [])];
};
const logText = e => {
  if (e.how === 'wrong') return fill('{요원이} “임무지?” 하고 물었다. 그런데 아무 명령도 아니었다.', { 요원: '요원 ' + G.agents[e.by].code });
  if (e.how === 'word') return fill('{상대가} “' + WORDS[e.w] + '”라고 말했다.', { 상대: G.S ? '건너편' : G.agents[e.to].n[0] });
  return fillOrder(e);
};

// ---- 화면
const V = {
  intro: () => { const o = OP(), p0 = o.intro.split('\n')[0], said = G.ch === 0 ? '착한 일을 몰래 해라. 들키면 꽝이다.' : p0;      // 준비: 국장 한마디, 도장 목표, [봉투 받기]. 나머지 이야기는 끝 화면에
    return `${top_(`${G.ch + 1}작전`)}<div class="boss"><svg viewBox="0 -4 140 128" aria-hidden="true">${BOSS(G.ch === 2 ? 'nap' : 'work')}</svg><p class="say">${esc(said)}</p></div>
    <div class="center">${dotRow(0, goalNow(), '🐾')}</div>${goalLine(`도장 ${goalNow()}개면 성공`)}${G.ch === 0 ? `<p class="cap">${MANNERS[0]}</p>` : ''}
    ${G.old ? `<div class="note"><p>하던 작전이 있어요. 봉투를 받으면 그 작전은 사라져요.</p>${btn('undo', '하던 작전으로 돌아가기', { c: 'alt' })}</div>` : ''}
    <div class="foot">${btn('start', G.ch === 0 ? '봉투 받기' : o.go, { c: 'go' })}</div>`; },
  rule: () => `${top_(`${G.ch + 1}작전`)}<div class="rulebig"><h2>${RULES[G.rk].name}</h2><ol>${RULES[G.rk].scr.map(t => `<li>${t}</li>`).join('')}</ol></div>${btn('ruled', '시작', { c: 'go push' })}`,
  deal: () => { const ag = G.agents[G.dq[G.k]], prev = G.k ? G.agents[G.dq[G.k - 1]] : null;
    return `${top_(`봉투 받기 ${G.k + 1}/${G.dq.length}`)}${prev && G.seat === 'aisle' && prev.side !== ag.side ? `<p class="hand">${esc(nm(ag))}에게 천천히 건네요. 통로가 비었는지 먼저 봐요.</p>` : ''}${G.S ? '<p class="cap">둘이 한편이에요. 건너편을 속여요.</p>' : ''}${padFor(ag)}${btn('memo', ag.hold.length === 1 ? '봤어요' : '외웠어요', { c: 'go', off: !G.sawk })}`; },
  live: () => `${top_(`${OP().name} · 작전 중`)}<div class="boss"><svg viewBox="0 -4 140 128" aria-hidden="true">${BOSS(G.stamps >= G.goal ? 'proud' : 'work')}</svg><p class="say">${esc(G.talk)}</p></div>
    <div class="meter"><b>도장</b>${dotRow(G.stamps, G.goal, '🐾')}</div>${alive().some(a => a.news) ? '<p class="cap fresh">봉투에 새 할 일이 왔어요.</p>' : ''}${G.ch > 0 && G.ch < 3 ? stip('chance', RULES.chance.scr[0]) : ''}
    <div class="envs">${alive().map(a => `<button class="env" data-a="env" data-i="${idx(a)}">${ENV}<b>${esc(a.n.join('·'))}<i>요원 ${esc(a.code)}</i></b>${a.tickets == null && G.ch !== 3 ? '' : `<span class="tix">${tix(a)}</span>`}</button>`).join('')}</div>
    <div class="row push">${btn('people', '사람·곳 바꾸기', { c: 'alt' })}${G.more ? btn('toReport', '보고회 열기', { c: 'alt on' }) : btn('stop', '작전 끝내기', { c: 'alt' })}</div>`,
  mine: () => { const ag = cur(), word = OP().word && ag.words < WORD_MAX, any = others().some(t => G.agents[t].tickets > 0);
    if (one()) return `${top_(`요원 ${esc(ag.code)}`)}${G.fresh ? '<p class="cap fresh">새 할 일이에요. 꾹 누르고 몰래 봐요.</p>' : ''}${padFor(ag)}${btn('done', '해냈다', { c: 'go' })}${btn('caught', '들켰다', { c: 'alt' })}${btn('exch', '다른 걸로 바꿔 줘', { c: 'alt' })}${btn('close', '닫기', { c: 'alt push' })}`;
    return `${top_(`요원 ${esc(ag.code)}`)}${G.fresh ? `<p class="cap fresh">새 할 일 ${G.fresh} 도착! 꾹 눌러 확인해요.</p>` : ''}${G.talk ? `<p class="say">${esc(G.talk)}</p>` : ''}
      ${padFor(ag)}
      <p class="cap">끝낸 할 일의 그림을 눌러요. 싫으면 바꿔요.</p><div class="seals">${ag.hold.map((h, k) => `<button class="alt" data-a="seal" data-i="${k}" aria-label="할 일 ${h.seal}">${h.seal}</button>`).join('')}</div>
      ${G.ch === 3 && !OP().word ? '' : `<div class="row">${G.ch === 3 ? '' : btn('wrong', '할 일도 아닌데 물었다', { c: 'alt', off: !any })}${OP().word ? btn('word', '금지 낱말을 말했다', { c: 'alt', off: !word }) : ''}</div>`}${btn('close', '닫기', { c: 'go push' })}`; },
  seal: () => { const ag = cur(), h = ag.hold[G.sel], bait = ORDERS[h.o][0] === 'b';
    return `${top_(`${esc(nm(ag))}의 할 일`)}<div class="bigseal">${h.seal}</div><h2 class="center">이 할 일은 어떻게 됐나요?</h2>${peekPad(nm(ag))}
      ${bait ? btn('done', '미끼를 물었다', { c: 'go' }) : btn('done', '해냈다', { c: 'go' }) + btn('caught', G.ch === 3 ? '들켰다, 그래도 성공' : '들켰다', { c: 'alt' })}${btn('exch', '다른 걸로 바꿔 줘', { c: 'alt' })}${btn('unseal', '뒤로', { c: 'alt push' })}`; },
  pick: () => `${top_('고르기')}<h2 class="center">${G.pend.how === 'caught' ? '누가 알아챘나요?' : '누가 물었나요?'}</h2><p class="soft center">${G.pend.how === 'caught' ? '“임무지?” 하고 알아챈 사람을 골라요.' : '“임무지?” 하고 물은 사람을 골라요.'}</p><div class="pickrow">${G.pend.cands.map((c, k) => btn('by', esc(nm(G.agents[c])), { c: 'alt', i: k })).join('')}</div>${btn('unseal', '뒤로', { c: 'alt push' })}`,
  people: () => { const ags = alive(), free = freeNames(), head = `${top_('사람·곳 바꾸기')}<p class="soft small">새 사람은 새 봉투를 받아요. 도장과 기록은 그대로예요.</p>${G.ps ? '' : `<button class="alt where" data-a="where">${WHERE[G.where]} <b>바꾸기</b> <small>새 명령부터 바뀌어요</small></button>`}`;
    if (G.ps) return `${head}<h2 class="center">누구로 바꿀까요?</h2><div class="pickrow">${free.map((n, k) => btn('into', esc(n), { c: 'alt', i: k })).join('')}</div>${btn('people', '뒤로', { c: 'alt push' })}`;
    if (G.S) return `${head}<div class="pickrow">${ags.flatMap(a => a.n.map((n, p) => btn('swp', `${esc(n)} 바꾸기`, { c: 'alt', i: idx(a) * 2 + p }))).join('')}</div>${btn('close', '돌아가기', { c: 'go push' })}`;
    return `${head}<div class="pickrow two">${ags.map(a => btn('out', `${esc(a.n[0])} 빼기`, { c: 'alt', i: idx(a), off: ags.length <= 2 })).join('')}${free.map((n, k) => btn('into', `+ ${esc(n)}`, { c: 'alt', i: k, off: ags.length >= 4 })).join('')}</div>${btn('close', '돌아가기', { c: 'go push' })}`; },
  stop: () => `${top_('작전 끝내기')}<h2 class="center">보고회를 열까요?</h2><p class="story center">도장은 지금 ${G.stamps}개예요. 목표는 ${G.goal}개. 보고회에서는 한 일이 모두 밝혀지니 다 모였을 때 열어요.</p>${btn('toReport', '보고회 열기', { c: 'go' })}${btn('close', '더 하기', { c: 'alt push' })}`,
  goal: () => `${top_('목표 달성')}<div class="endp"><svg viewBox="0 -4 140 128" aria-hidden="true">${BOSS('proud')}</svg><h1 class="win-head">성공!</h1><h2 class="up">도장 ${G.stamps}개! 목표를 채웠어요</h2>${G.talk ? `<p class="say">${esc(G.talk)}</p>` : ''}<p>다 모였을 때 보고회를 열어요. 누가 무엇을 했는지 다 밝혀져요.</p></div>${btn('toReport', '보고회 열기', { c: 'go' })}${btn('more', '조금 더 하기', { c: 'alt push' })}`,
  report: () => { const e = G.log[G.r], hand = G.again && !G.r ? handAcross() : '';
    if (!e) return `${top_('보고회')}${hand}<div class="card"><p class="big">${esc(REPORT.none)}</p></div>${btn('endsoon', '끝으로', { c: 'go push' })}`;
    const ag = G.agents[e.a], by = e.by == null ? null : G.agents[e.by], lab = fill(e.how === 'caught' && e.g ? REPORT.freed : REPORT[e.how], { 말: e.w == null ? '' : WORDS[e.w] });
    return `${top_(`보고회 ${G.r + 1} / ${G.log.length}`)}${hand}<div class="card"><small>${esc(fill(REPORT.head, { 때: when(e.t), 코드: ag.code }))} · ${esc(ag.n.join(', '))}</small><p class="big">${esc(logText(e))}</p>
      <div class="res">${stamp(lab, !e.g)}<span>${e.g ? `도장 +${e.g}` : ''}</span></div>${by && e.how !== 'wrong' ? `<small>${e.how === 'caught' ? '알아챈' : '물은'} 요원 ${esc(by.code)}</small>` : ''}</div>
      <p class="cap">상대는 눌러요</p><div class="row">${REPORT.react.map((t, i) => btn('react', t, { c: 'alt', i })).join('')}</div>`; },
  end: () => { const pages = endPages(), p = pages[G.f];
    return `${top_('작전 끝')}<div class="endp">${p.win ? winHead(G.stamps >= G.goal, `도장 ${G.goal - G.stamps}개 모자라요`) : ''}${p.a}<p>${esc(p.t)}</p>${p.s ? `<p class="cap">${esc(p.s)}</p>` : ''}</div>${btn('endnext', G.f >= pages.length - 1 ? '상 받기' : '다음', { c: 'go push' })}`; },
  award: () => `${top_('수상한 친절')}<div class="aw n${G.pz.length}">${prizeScreen(G.pz, `<div class="foot">${G.seat === 'aisle' && !G.again ? btn('share', '건너편에도 보여 주기', { c: 'alt' }) : ''}${G.ch < 3 ? endBtns(G.stamps >= G.goal, 'nextop', 'repeat', `다음 작전 (${OPS[G.ch + 1].name})`) : btn('repeat', '한 번 더', { c: 'go' })}${btn('leave', '여기까지', { c: 'alt' })}</div>`, alive().map(nm))}</div>`,
};
let shownAt = -1e9, shownAt_ = '';                                        // 이 화면이 나온 때. 앞 화면에서 마구 누르던 손이 상을 지나치지 않게 한다
const early = () => performance.now() - shownAt < 1200;
const freeNames = () => { const f = roster.map(p => p.n).filter(n => !G.who.includes(n)); let m = '손님', k = 2; while (G.who.includes(m) || f.includes(m)) m = '손님' + k++; return [...f, m]; };

// ---- 단추
const A = {
  where() { const w = WHERE_ORDER[(WHERE_ORDER.indexOf(G.where) + 1) % WHERE_ORDER.length]; save('where', { p: place(), w }); G.where = w; sv(); render(); },
  team() { G.S = !G.S; save('teams', G.S); sv(); render(); },
  side() { const s = load('seat', {}); s[2] = G.seat = G.seat === 'aisle' ? 'near' : 'aisle'; save('seat', s); sv(); render(); },      // 둘은 첫 화면에 자리 고르기가 없다
  undo() { G = G.old; sv(); render(); },
  start() { delete G.old; makeAgents(); dealAll(); },
  ruled() { learn([G.rk]); afterDeal(); },
  memo() { G.agents[G.dq[G.k]].opened = Date.now(); if (G.k + 1 < G.dq.length) go('deal', { k: G.k + 1, sawk: 0 }); else afterDeal(); },
  env(i) { const ag = G.agents[i], prev = ag.opened, fresh = ag.news ? ag.hold[0].seal : null; ag.opened = Date.now(); ag.news = 0; go('mine', { ag: i, prev, sel: ag.hold.length === 1 ? 0 : null, fresh }); },
  seal(k) { go('seal', { sel: k }); }, unseal() { go('mine', { sel: null, pend: null }); }, close() { go('live', { ps: null }, quip('idle')); },
  done() { if (ORDERS[cur().hold[G.sel].o][0] === 'b') ask('bait', others()); else settle('done', null); },
  caught() { ask('caught', others()); },
  exch() { const ag = cur(), h = ag.hold[G.sel]; ag.swaps++; ag.hold[G.sel] = newHold(G.ag, h.slot, G.sel === 0, h.seal); go('mine', { sel: one() ? 0 : null, fresh: ag.hold[G.sel].seal }, quip('swap')); },
  wrong() { const c = others().filter(t => G.agents[t].tickets > 0); if (c.length) ask('wrong', c); },
  word() { const ag = cur(); if (!ag.word || ag.words >= WORD_MAX) return; G.stamps++; ag.words++; G.log.push({ t: Date.now(), a: G.ag, w: ag.word.w, to: ag.word.to, how: 'word', g: 1 }); ag.word = newWord(G.ag); back(quip('word')); },
  by(k) { const P = G.pend; if (P.how === 'wrong') wrongGuess(P.cands[k]); else settle(P.how, P.cands[k]); },
  stop() { go('stop'); }, more() { go('live', { more: 1 }, quip('idle')); },
  toReport() { medal(G.ch, G.stamps >= G.goal ? 0 : G.stamps ? 1 : 2); go('report', { r: 0, again: 0 }); },
  react(i) { G.log[G.r].react = i; A.nextCard(); }, endsoon() { A.nextCard(); },
  nextCard() { if (G.r + 1 < G.log.length) go('report', { r: G.r + 1 }); else if (G.again) go('award'); else go('end', { f: 0 }); },
  endnext() { if (G.f + 1 < endPages().length) go('end', { f: G.f + 1 }); else go('award', { pz: givePrizes() }); },
  share() { go('report', { again: 1, r: 0 }); },
  nextop() { if (early()) return; const c = G.ch + 1; finish(); BASE.begin(c); }, repeat() { if (early()) return; const c = G.ch; finish(); BASE.begin(c); }, leave() { if (early()) return; finish(); BASE.home(); },
  people() { go('people', { ps: null }); },
  out(i) { G.agents[i].out = true; syncWho_(); retarget(i); go('people'); },
  swp(i) { go('people', { ps: { a: i >> 1, p: i & 1 } }); },
  into(k) {      // 새 요원(따로)이거나 두 편의 한 자리 바꾸기. 새 사람에게 새 봉투를 준다
    const name = freeNames()[k]; let i;
    if (G.ps) { i = G.ps.a; G.agents[i].n[G.ps.p] = name; } else if ((i = G.agents.findIndex(a => a.out && a.n[0] === name)) >= 0) G.agents[i].out = false;      // 뺐던 사람이 돌아오면 하던 일을 잇는다
    else { const s = [0, 1].map(x => alive().filter(a => a.side === x).length); G.agents.push(blank([name], s[0] <= s[1] ? 0 : 1)); i = G.agents.length - 1; }
    syncWho_(); dealEnv(i); go('deal', { dq: [i], k: 0, sawk: 0, ps: null });
  },
};
// 빠진 요원을 가리키던 명령·금지 낱말은 다른 상대로 옮기고, 옮길 데가 없으면 그 명령만 새로 받는다
function retarget(gone) {
  for (const a of alive()) { const i = idx(a);
    a.hold.forEach((h, k) => { if (h.to !== gone) return; const t = needTo(h.o) ? targets(i, h.o) : []; if (t.length) h.to = t[rnd(t.length)]; else a.hold[k] = newHold(i, h.slot, k === 0, h.seal); });
    if (a.word && a.word.to === gone) a.word = newWord(i); }
}

// ---- 그리고 이어 붙이기
const secret = i => { const ag = alive().find(a => a.n.includes(G.who[i])); return ag ? envHTML(ag) : ''; };
const hasSecret = () => ['deal', 'live', 'mine', 'seal'].includes(G.at), canRedo = hasSecret, ruleText = () => '';
function begin(ch) {
  const wk = load('where', null), old = !G ? null : G.at === 'intro' ? G.old : G.agents.length && !['end', 'award'].includes(G.at) ? G : null;      // 하던 작전은 새 봉투를 받을 때까지 버리지 않는다
  G = { ...crewNow(), ch, who: [...who], where: wk && wk.p === place() ? wk.w : WHERE_OF[place()] || 'a', S: who.length === 4 && load('teams', true), agents: [], used: [], log: [], stamps: 0, goal: 0, more: 0, ...(old ? { old } : {}) };
  go('intro');
}
function redo() { alive().forEach(a => dealEnv(idx(a))); dealAll(); }     // 비밀이 보였을 때: 모두 새 봉투. 도장과 기록은 그대로
Object.assign(BASE, {
  resume() { enter(); render(); },                                   // 작전은 다른 게임의 이름표와 상관없다
  again(i) { const ag = alive().find(a => a.n.includes(G.who[i])); if (ag) { ag.opened = Date.now(); sv(); } over = i; render(); },   // 도움에서 다시 본 것도 '열림'으로 남긴다
});
document.addEventListener('visibilitychange', () => { if (document.hidden && !home && document.querySelector('.peek-pad.on')) render(); });      // 꾹 누른 채 앱을 바꾸면 비밀을 치운다

// ---- 첫 화면 장난감: 국장이 타자를 친다. 누를 때마다 꾹꾹
let toyN = 0, toyLines = ['ㅏㅏㅏㅏ', 'ㅁㅁㅁㅁㅁ'];
const GAME = { quiet: 1, title: TITLE, art: '', unit: '작전', chUnit: '작전', chapters: OPS.map(o => ({ pic: o.pic, name: o.name, go: o.go })), medals: ['🐾 목표를 채웠다', '✉️ 도장이 있다', '… 아직'], taken: [],
  help: () => G?.at !== 'intro' ? '' : `<div class="row"><button class="alt where" data-a="where">${WHERE[G.where]}<br><b>바꾸기</b></button>${G.who.length === 2 ? `<button class="alt where" data-a="side">${G.seat === 'aisle' ? '통로 사이' : '나란히'}<br><b>바꾸기</b></button>` : ''}${G.who.length === 4 ? `<button class="alt where" data-a="team">${G.S ? '두 편으로' : '따로따로'}<br><b>바꾸기</b></button>` : ''}</div>`,      // 곳·자리·편 바꾸기는 도움 안으로
  toy: () => `<svg viewBox="0 -4 300 132" role="img" aria-label="타자를 치는 고양이 국장" style="height:150px"><g id="tboss" style="transition:transform .1s">${BOSS('work')}</g><rect x="150" y="12" width="140" height="102" rx="4" fill="#cdbf9f"/><text id="ttext" x="160" y="36" font-size="16" fill="#2a2118" font-family="Nanum Gothic Coding,monospace"></text><text x="220" y="108" font-size="16" fill="#5a4630" text-anchor="middle">톡톡 눌러 봐요</text></svg>`,
  toyOn(el) {
    const boss = el.querySelector('#tboss'), txt = el.querySelector('#ttext'), paint = () => { txt.innerHTML = toyLines.map((l, i) => `<tspan x="160" dy="${i ? 20 : 0}">${esc(l)}</tspan>`).join(''); };
    paint(); el.onpointerdown = () => { toyN++; toyLines.push(TYPO[rnd(TYPO.length)]); if (toyLines.length > 4) toyLines.shift(); paint();
      boss.style.transform = 'translateY(4px)'; setTimeout(() => { boss.style.transform = ''; }, 110); const m = toyN % 12 >= 10 ? 'nap' : toyN % 12 >= 5 && toyN % 12 < 8 ? 'proud' : 'work'; boss.innerHTML = BOSS(m); };
  },
  mount(at) {
    if (at !== shownAt_) { shownAt_ = at; shownAt = performance.now(); }
    if (SLEEPY.includes(at)) { if (lock) lock.release().catch(() => {}); lock = null; } else if (!lock && !home) awake();
    if (!document.getElementById('pad')) return;
    const ag = at === 'deal' ? G.agents[G.dq[G.k]] : cur(), only = at === 'seal' ? G.sel : null;
    peekOn(() => envHTML(ag, only), () => { if (at === 'deal') { G.sawk = 1; sv(); const b = document.querySelector('[data-a=memo]'); if (b) b.disabled = false; } });
  },
  sleepy: () => !home && !!G && SLEEPY.includes(G.at), sameCrew: () => true };
boot();
