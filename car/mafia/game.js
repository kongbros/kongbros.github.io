// 「차 안의 도둑」: 집 → 파일(장) → [규칙 → 판] × 2~4 → 결과 → 상. 설계 docs/design.md 4절.
// place()가 car가 아니면(비행기·방) 운전자 대신 한 사람이 탐정을 맡아 폰을 들고 누르고, 동시에 말하던 것은 손가락으로 답한다(design2.md 7절). car에서는 아래 AIR 쪽이 하나도 켜지지 않는다.
// 판 종류(mode): thief 도둑 찾기, odd 잠결 도둑, fool 탐정만 모른다, lie 참말 거짓말, dad 탐정 차례, gang 한패
const DET = '탐정';
const aired = () => place() !== 'car';
const ART = `<svg class="art" viewBox="0 0 400 170" aria-hidden="true"><path d="M0 170V120Q90 70 180 108T400 84V170Z" fill="#1d2540"/><circle cx="338" cy="38" r="17" fill="#f4e8c9"/><path d="M286 128L400 98V166Z" fill="#ffd766" opacity=".45"/><path d="M0 152H400" stroke="#4a567e" stroke-width="4" stroke-dasharray="26 18"/>
<path d="M62 142V104Q64 94 76 93L104 60Q109 54 118 54H212Q221 54 227 61L252 92L280 100Q290 104 290 114V142Z" fill="#c5322b"/><path d="M92 92L113 67H158V92Z M168 67H209L231 92H168Z" fill="#ffe9a8"/>
<path d="M118 92Q115 74 124 70L130 75H142L148 70Q157 74 154 92Z" fill="#7d8597"/><path d="M119 80H153V87H119Z" fill="#23283a"/><circle cx="129" cy="83.500" r="2.600" fill="#fff"/><circle cx="143" cy="83.500" r="2.600" fill="#fff"/>
<circle cx="203" cy="81" r="8" fill="#ffdfc0"/><path d="M190 78H216M194 77Q196 67 204 67Q212 68 212 77" stroke="#6b4a2b" stroke-width="4" fill="#6b4a2b"/><circle cx="282" cy="113" r="6" fill="#fff3c4"/>
<g fill="#0d101c" stroke="#8d98bb" stroke-width="5"><circle cx="112" cy="143" r="16"/><circle cx="236" cy="143" r="16"/></g></svg>`;
const GAME = { title: '차 안의 도둑', art: ART, unit: '판', chUnit: '번 파일', chapters: FILES.map(f => ({ pic: f.pic, name: f.name, go: f.go })), medals: STAMP.end, taken: [DET, PARROT], foot: () => '' };
const SHUT = '<span style="font-size:56px">✉️</span><span class="big">꾹 누르고 몰래 봐요</span><span class="small">손을 떼면 가려져요</span>';

// ---- 장소표와 질문 (순수 함수: 시험이 직접 부른다)
const ans = (p, k) => PLACES[p][2].includes(k) ? 0 : PLACES[p][3].includes(k) ? 1 : null;      // 0 첫째 답, 1 둘째 답, null 갈림
const keysOf = p => Object.keys(TWO).filter(k => ans(p, k) != null);
const ratio = (p, k) => PLACES.filter((_, q) => ans(q, k) === ans(p, k)).length / PLACES.length;   // 같은 답인 장소의 비율
const pidx = nm => PLACES.findIndex(x => x[1] === nm);
const PL = p => `${PLACES[p][0]} ${PLACES[p][1]}`;
// 도둑 찾기 질문 셋: 62% 아래 둘 + 62~82% 하나. 잠결(p2)은 두 곳이 같은 답 하나(첫 질문) + 갈리는 하나 + 아무거나
// old는 요즘 쓴 열쇠. 될 수 있으면 뒤로 미뤄 같은 질문이 잇달아 나오지 않게 한다
function pickQs(p, p2 = null, old = []) {
  const fresh = ks => { ks = mixUp(ks); return [...ks.filter(k => !old.includes(k)), ...ks.filter(k => old.includes(k))]; };
  if (p2 != null) {
    const ks = keysOf(p).filter(k => ans(p2, k) != null), sm = fresh(ks.filter(k => ans(p, k) === ans(p2, k))), df = fresh(ks.filter(k => ans(p, k) !== ans(p2, k)));
    const rest = fresh(ks.filter(k => k !== sm[0] && k !== df[0]));
    return [sm[0], ...mixUp([df[0], rest[0]])];
  }
  const ks = fresh(keysOf(p)), r = k => ratio(p, k), lo = ks.filter(k => r(k) < .62), mid = ks.filter(k => r(k) >= .62 && r(k) <= .82);
  const mids = mid.slice(0, 1), picks = [...lo.slice(0, 3 - mids.length), ...mids];
  return mixUp(picks);
}
// 지난 도둑의 몫은 1, 나머지는 2. 처음(prev 없음)에는 humans명 가운데서 똑같이
function pickThief(m, prev, humans) {
  if (prev == null) return rnd(humans);
  let x = rnd(2 * m - 1); return Array.from({ length: m }, (_, i) => i === prev ? 1 : 2).findIndex(v => (x -= v) < 0);
}
// 앵무새가 도둑일 때 아는 척하는 곳. 사람 도둑이 틀리는 만큼만 틀리게 고른다(MISS: 셋 가운데 몇 번 틀릴지의 몫). 아무 데나 고르면 “앵무새가 다르면 앵무새”로 굳는다
const MISS = [0, 0, 0, 1, 1, 1, 1, 1, 2, 2];
function decoy(p, qs) {
  const all = PLACES.map((_, q) => q).filter(q => q !== p), full = all.filter(q => qs.every(k => ans(q, k) != null)), ok = full.length ? full : all;
  const off = q => qs.reduce((s, k) => s + (ans(q, k) == null ? .5 : +(ans(q, k) !== ans(p, k))), 0);
  const want = MISS[rnd(MISS.length)], gap = q => Math.abs(off(q) - want), best = Math.min(...ok.map(gap)), c = ok.filter(q => gap(q) === best); return c[rnd(c.length)];
}
// 잡힌 앵무새가 대는 곳. 다섯에 둘은 맞히고, 틀려도 들은 답과 맞는 그럴듯한 곳을 댄다
function parrotGuess(p, qs) {
  if (rnd(5) < 2) return p;
  const all = PLACES.map((_, q) => q).filter(q => q !== p), n = q => qs.filter(k => ans(q, k) === ans(p, k)).length, best = Math.max(...all.map(n)), c = all.filter(q => n(q) === best); return c[rnd(c.length)];
}
// 네 곳은 모두 STAGE이거나 모두 아니다. 섞이면 첫 판은 STAGE인 곳 하나만 골라내면 된다
const similar = p => mixUp(PLACES.map((_, q) => q).filter(q => q !== p && STAGE.includes(PN(q)) === STAGE.includes(PN(p)))).map(q => [q, Object.keys(TWO).reduce((s, k) => ans(p, k) == null || ans(q, k) == null ? s : s + (ans(p, k) === ans(q, k) ? 1 : -1), 0)]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]);

// ---- 판 정보
// 끝까지 해 본 파일을 다시 하면(again) 둘째 사건은 새 사건이고, 귀띔 없이 첫 판부터 도둑의 마지막 기회가 있다
const rounds = () => G.extra ? [{ ...FILES[G.ch].rounds[1], case: null, hint: 0 }] : !G.again ? FILES[G.ch].rounds
  : FILES[G.ch].rounds.map((r, i) => r.case ? { ...r, case: i ? null : r.case, hint: 0, escape: 1, needs: [...new Set([...r.needs, 'escape'])] } : r);
const T = k => pool('t.' + k, TALK[k]);
const gneed = () => Math.max(1, Math.min(GANGSUM[G.who.length].need + 1, GANGSUM[G.who.length].need + (G.gd || 0)));
const gfill = () => ({ 셈: GANGSUM[G.who.length].text, n: gneed() });
const ruleSay = n => fill(RULE[n].say, gfill());
const ruleText = () => { const r = G && rounds()[G.l]; return r ? r.needs.map(ruleSay).join(' ') || (r.mode === 'thief' ? ruleSay('thief') : '') : ''; };
const canRedo = () => ['brief', 'practice', 'peek', 'ask', 'judge', 'lieq', 'tell', 'mark', 'fool'].includes(G.at);
const hasSecret = () => ['ask', 'judge', 'reveal', 'tell', 'mark', 'fool'].includes(G.at);
const bar = t => top_(t);
// 운전자는 화면을 못 본다. 고를 것, 물을 것, 밝혀진 것은 모두 말(talk)에 넣는다. 그림 글자는 폰이 읽어 버리므로 이름만 쓴다
const PN = p => PLACES[p][1];
const two = l => `하나, ${l[0]} 둘, ${l[1]}`;
const askSay = q => `${['첫 질문!', '둘째 질문!', '마지막 질문!'][q]} ${TWO[G.qs[q]][0]}${aired() ? ' ' + AIR.count : ''}`;
const FINGER = ['☝️ 하나', '✌️ 둘'];
// 첫 사건에는 쪽지 위 탐정 잡담을 넣지 않는다
const idleT = () => G.ch === 0 && G.l === 0 ? '' : T('idle');
const whereSay = () => rounds()[G.l].mode === 'odd' ? `모두가 있던 곳은 ${PN(G.p)}, ${josa(G.S[G.t], '은', '는')} ${PN(G.p2)}!` : `모두가 있던 곳은 ${PN(G.p)}! ${PN(G.p)}!`;
const lineup = () => { const c = G.S.map((n, i) => [n, G.odd.filter(x => x === i).length]).filter(x => x[1]); return c.length ? `혼자 달랐던 사람! ${c.map(([n, k]) => `${n} ${['한', '두', '세'][k - 1]} 번`).join(', ')}.` : '혼자 달랐던 사람은 없습니다.'; };
const gangSay = g => rounds()[G.l].free ? T(G.at === 'gask' ? 'gangMore' : 'gangFree') : `${T('choose')} ${two(g.map(q => GANG[q][1]))}`;
const star = nm => { G.star[nm] = (G.star[nm] || 0) + 1; };

function secret(i) {
  const r = rounds()[G.l], m = r.mode; let c, hint = '';
  if (m === 'lie') c = (G.lie[i] ? CARD.lie : CARD.truth).map(s => fill(s, { 질문: LIES[G.q] }));
  else if (m === 'fool') c = CARD.fool.map(s => fill(s, { 장소: PL(G.p) }));
  else {
    c = (m === 'thief' && i === G.t ? CARD.thief : m === 'odd' ? CARD.odd : CARD.inn).map(s => fill(s, { 장소: PL(G.pl[i] ?? G.p) }));
    if (G.hint) { const a = ans(G.p, G.qs[0]), w = TWO[G.qs[0]][1 + a]; hint = `<span class="small">${esc(fill(CARD.hint, { 답: (aired() ? `${FINGER[a]}(${w})` : `“${w}”`) + (jong(w) ? '이에요' : '예요') }))}</span>`; }
  }
  return `<span class="small">${esc(c[0])}</span><span class="big">${esc(c[1])}</span><span class="small">${esc(c[2])}</span>${hint}`;
}

// ---- 시작과 끝
const SHAPE = 1;                                             // G의 모양을 바꾸면 올린다. 다른 판의 저장은 버린다
// 조용한 자리에서는 먼저 탐정을 맡을 사람을 고른다. 용의자는 탐정을 뺀 나머지(G.who)이고, 전체는 G.all
const begin = (ch, extra = false) => aired() ? pickLead(ch, extra) : start(ch, extra, who);
function pickLead(ch, extra) {
  const pick = (who.indexOf(load('lead', '')) + 1) % who.length;       // 지난번 탐정의 다음 사람이 눌려 있다
  G = { v: SHAPE, air: 1, all: [...who], who: [...who], ch, extra, pick, talk: '' }; go('lead', {}, '');
}
// 한패 파일(셋째)은 한 낱말을 귀에 대고 말해야 해서 통로를 사이에 두면 못 한다
const folded = ch => aired() && ch === 2 && seatNow() === 'aisle';
GAME.skip = folded;                                                   // 접힌 파일은 “다음 이야기”로 권하지 않는다
function start(ch, extra, ws, lead) {
  G = { v: SHAPE, nm: [...ws], who: [...ws], ch, l: 0, s: rnd(ws.length), star: {}, win: 0, tot: 0, clean: 0, lean: 0, prev: null, extra, again: prog[ch] != null, talk: '' };
  if (lead) Object.assign(G, { air: 1, all: [...who], lead });
  if (lead && folded(ch)) return go('fold', {}, '');
  if (ch === 0) return A.go();                                          // 첫 파일은 사무소 이야기 없이 바로 첫 사건으로
  go('intro', {}, FILES[ch].intro.join(' '));
}
function redo() {
  if (aired()) { if (G.at === 'lead' || !who.includes(G.lead)) return pickLead(G.ch, G.extra); G.all = [...who]; G.who = who.filter(n => n !== G.lead); }   // 탐정이 그대로면 나머지만 새 인원으로
  // 이름만 고친 사람은 별을 가지고 간다
  if (G.nm.length === G.who.length) G.nm.forEach((o, i) => { const n = G.who[i]; if (G.star[o] && !G.who.includes(o) && !G.nm.includes(n)) { G.star[n] = G.star[o]; delete G.star[o]; } });
  G.nm = [...G.who];
  if (['intro', 'fold', 'end', 'party', 'award', 'prized'].includes(G.at)) return render();
  if (['res', 'rs', 'open'].includes(G.at)) G.l++;             // 공개가 시작된 판은 다시 하지 않는다
  G.s %= G.who.length; setup();
}
function setup() {
  const rs = rounds(); while (rs[G.l] && rs[G.l].only && rs[G.l].only !== G.who.length) G.l++;
  const r = rs[G.l]; if (!r) return done();
  const need = r.needs.find(x => !seen.includes(x));
  if (need) return go('rule', { rule: need }, ruleSay(need));
  START[r.mode](r);
}
// 이긴 몫 등급. 사건 파일(1·4)은 깨끗이 해결한 판의 수로 가른다
function grade() {
  const f = FILES[G.ch];
  if (f.rounds.every(r => r.mode === 'thief' || r.mode === 'odd')) return G.clean === f.rounds.length ? 0 : G.clean === 0 ? 2 : 1;
  const x = G.tot ? G.win / G.tot : 0; return x >= 2 / 3 ? 0 : x >= 1 / 3 ? 1 : 2;
}
function done() {
  if (G.extra) return go('award', {}, T('award'));
  const k = grade(), f = FILES[G.ch]; medal(G.ch, k); go('end', { k }, f.end[k] + (f.clue ? ' ' + f.clue : ''));
}
const fin = (st, talk, info = '') => go('rs', { st, info }, talk);

// ---- 판 시작
const START = {
  thief: r => hunt(r), odd: r => hunt(r),
  lie() { const a = draw('lie', LIES.length), b = draw('lie', LIES.length, i => i !== a); go('lieq', { lq: [a, b], lie: G.who.map(() => rnd(2) === 1), guess: [], k: 0, re: rounds()[G.l].once ? 1 : 0, i: 0 }, `${T('choose')} ${two([LIES[a], LIES[b]])}`); },
  dad() { const d0 = draw('dad', DAD.length), dd = [d0, draw('dad', DAD.length, i => i !== d0)]; go('dad', { dd, dsel: null, mk: [] }, `탐정님, 무슨 이야기를 하시겠습니까? ${two(dd.map(d => DAD[d] + '!'))}`); },
  gang() { const g = twoGang(), al = ALIBI[draw('alibi', ALIBI.length)]; go('gang', { al, stamps: 0, ex: 2, gn: 0, gq: g }, `${fill(T('alibi'), { 장소: al[1] })} ${gangSay(g)}`); },
  fool() {
    const names = G.l === 0 ? STAGE : PLACES.map(x => x[1]).filter(x => !STAGE.includes(x)), p = pidx(names[draw('fool' + G.l, names.length)]);
    go('peek', { p, i: 0, n: 0, miss: 0, fc: draw('fool', FOOL.length) }, pool('t.idle', TALK.idle));
  },
};
const nextFool = () => draw('fool', FOOL.length, i => i !== G.fc);
function twoGang() { const a = draw('gang', GANG.length); return [a, draw('gang', GANG.length, i => GANG[i][0] !== GANG[a][0])]; }
function hunt(r) {
  const n = G.who.length, odd = r.mode === 'odd', S = n === 2 ? [...G.who, PARROT] : [...G.who], par = n;
  let p, p2 = null;
  if (odd) { [p, p2] = mixUp(PAIRS[draw('pair', PAIRS.length)].map(pidx)); } else p = draw('place', PLACES.length);
  // 생애 첫 사건만 도둑이 꼭 사람이다. 다른 파일의 첫 판까지 그러면 앵무새의 답이 정답지가 된다
  const debut = G.ch === 0 && G.l === 0 && !G.again && !G.extra;
  const t = pickThief(S.length, G.prev, debut ? n : S.length), old = load('oldq', []), qs = pickQs(p, p2, old), pl = S.map((_, i) => i === t ? (odd ? p2 : null) : p);
  save('oldq', [...qs, ...old].slice(0, 6));
  const dec = S.length > n && t === par && !odd ? decoy(p, qs) : null;
  const pans = S.length > n ? qs.map(k => ans(pl[par] ?? dec, k) ?? rnd(2)) : [];
  const hl = !odd && G.lean >= 2 ? 1 : 0, wl = G.lean <= -2 ? 1 : 0, hint = !odd && (r.hint || hl) ? 1 : 0;
  const wc = G.who.map((_, i) => i).filter(i => i !== t), wit = wl && wc.length ? wc[rnd(wc.length)] : null;
  const c = r.case || CASES[draw('case', CASES.length)], hs = S.map((_, i) => i).filter(i => i !== par && i !== wit);   // 방금 아니라고 한 사람은 이르지 않는다
  const first = !odd && !seen.includes('thief'), parrot = (first && !aired() ? '저는 조수 앵무새 두말이입니다. ' : '') + (S.length > n ? (first && aired() ? '저는 앵무새 두말이, ' : '') + T('parrotIn') : '');   // 사무소 이야기를 뺐으니 말하는 새는 여기서 한 번 소개한다
  go('brief', { S, t, p, p2, qs, pl, dec, pans, hint, hl, wl, wit, c, first, i: 0, q: 0, step: 0, odd: [], pick: null, show: 0, pacc: S.length > n && !debut ? hs[rnd(hs.length)] : null },   // 첫 사건에서는 앵무새가 엉뚱한 사람을 짚지 않는다
    first ? `${fill(aired() ? EXPLAIN_AIR : EXPLAIN, { 사건: c[1] })} ${parrot}`.trim() : `${T('brief')} ${c[2]} ${parrot}`.trim());
}
// 판이 끝났을 때(도둑 찾기·잠결)
function resolve(kind, talk) {
  const th = G.S[G.t];
  if (kind === 'clean') { star(DET); G.S.forEach((x, i) => i !== G.t && star(x)); G.clean++; } else { star(th); if (kind === 'miss') star(th); }
  G.win += kind === 'clean' ? 1 : kind === 'fled' ? .5 : 0; G.tot++;
  if (G.hl || G.wl) G.lean = 0;
  G.lean = Math.max(-2, Math.min(2, G.lean + (G.pick === G.t ? 1 : -1))); G.prev = G.t;
  go('res', { kind }, talk);
}

// ---- 화면
// fast는 이미 고른 것을 고칠 때만 준다. 막 바뀐 화면에서 주면 앞 단추를 두 번 누른 손이 답까지 눌러 버린다
const names = (a, list, o = {}) => `<div class="pick two">${list.map((n, i) => btn(a, esc(n), { c: (o.on?.(i) ? 'on ' : '') + 'alt', i, fast: o.fast, off: o.off?.(i) })).join('')}</div>`;
const starRows = () => { const nm = [DET, ...G.who, ...(G.star[PARROT] ? [PARROT] : [])]; return `<div class="chips">${nm.map(n => `<span>${esc(n === DET && G.lead ? `${DET} ${G.lead}` : n)} ${G.star[n] > 3 ? '⭐×' + G.star[n] : '⭐'.repeat(G.star[n] || 0) || '-'}</span>`).join('')}</div>`; };
// 조용한 자리의 화면 조각: 건네는 한 줄, 손가락으로 답하는 안내
const handLead = () => aired() ? `<p class="hand">다 봤으면 탐정 ${esc(G.lead)}에게 건네요. 탐정은 이 화면을 보지 않아요.</p>` : '';
const undoBtn = () => aired() ? btn('unodd', '잘못 눌렀어요', { c: 'alt' }) : '';     // 비행기는 고르면 바로 넘어가니 한 걸음 되돌린다
const fingers = (a, b) => aired() ? `<div class="fingers"><span>☝️ 손가락 하나<b>${esc(a)}</b></span><span>✌️ 손가락 둘<b>${esc(b)}</b></span></div>` : '';
const V = {
  lead: () => `${bar(`${G.ch + 1}번째 사건 파일`)}<h2>누가 탐정을 할까요?</h2><p class="soft"><b>탐정 = 도둑을 찾는 사람.</b> 쪽지를 안 받아요. 폰을 들고 눌러요.</p><div class="pick two">${G.all.map((n, i) => btn('leadPick', esc(n), { c: 'alt' + (G.pick === i ? ' on' : ''), i, fast: 1 })).join('')}</div>${btn('leadRnd', '폰이 정해 줘', { c: 'alt', fast: 1 })}${btn('leadGo', `탐정 ${esc(G.all[G.pick])}, 시작!`, { c: 'go push' })}`,
  fold: () => `${bar('땅에서 해요')}<div class="pic">${FILES[G.ch].pic}</div><h2>${FILES[G.ch].name}</h2><p class="rulebig">이 파일은 통로 너머로는 못 해요. 한 낱말을 귀에 대고 말해야 하거든요. 나란히 앉으면 할 수 있어요. 땅에서 해요!</p>${btn('fold', '다음 파일로', { c: 'go push' })}`,
  intro: () => `${bar(`${G.ch + 1}번째 사건 파일`)}<div class="pic">${FILES[G.ch].pic}</div><h2>${FILES[G.ch].name}</h2>${bubble()}${G.lead ? `<p class="soft">오늘의 탐정: <b>${esc(G.lead)}</b></p>` : ''}${btn('go', FILES[G.ch].go, { c: 'go push' })}`,
  rule: () => `${bar('새 규칙')}<h2>${RULE[G.rule].name}</h2><div class="say rule">${bubble()}</div>${btn('ok', '알겠습니다', { c: 'go push' })}`,
  brief: () => G.first
    ? `${bar('사건 발생')}<div class="pic">${G.c[0]}</div>${bubble()}<div class="notes"><i>🏖️</i><i>🏖️</i><i>❓</i></div>${aired() ? '<p class="soft center">도둑의 쪽지에만 어딘지 안 적혀 있어요.</p>' : ''}${btn('practice', aired() ? '손가락 연습' : '말 연습', { c: 'go push' })}`
    : `${bar('사건 발생')}<div class="pic">${G.c[0]}</div><h2>${G.c[1]}</h2>${bubble()}${btn('deal', '쪽지 돌리기', { c: 'go push' })}`,
  practice: () => `${bar('연습')}<div class="paper q">${esc(PRACTICE.q)}</div>${bubble()}${fingers(...PRACTICE.a)}<div style="flex:1"></div>${btn('practiced', aired() ? '다 폈어요' : '다 말했어요', { c: 'go' })}`,
  peek: () => { const fool = rounds()[G.l].mode === 'fool', n = G.who.length, end = fool || G.i + 1 >= n;
    return `${bar(fool ? '돌려 보기' : `쪽지 ${G.i + 1} / ${n}`)}<h2>${fool ? '탐정만 빼고 돌려 보기' : esc(G.who[G.i]) + '만 봐요'}</h2>${bubble()}${peekBox()}${end ? handLead() : ''}${btn('next', end ? '다 봤어요' : `${esc(G.who[G.i + 1])}에게 폰을 줘요`, { id: 'next', off: 1, c: 'go' })}`; },
  ask: () => { const t = TWO[G.qs[G.q]], ch = G.odd[G.q], two = G.S.length > G.who.length;
    // 비행기: 다 폈으면 바로 혼자 다른 사람을 고르고, 고르면 다음 질문으로 간다(두말이의 답은 그때 화면에 뜬다). 차: 운전자가 귀로 따라가도록 한 걸음씩
    const air = aired() && ch == null, par = aired() && two ? `<p class="note">${PARROT}는 ${FINGER[G.pans[G.q]]}(${esc(t[1 + G.pans[G.q]])})!</p>` : '';
    const mid = G.step === 0 ? btn('count', aired() ? '다 폈어요' : '하나, 둘, 셋!', { c: 'go push', fast: 1 }) : G.step === 1 ? btn('parrot', `${PARROT}도 대답해!`, { c: 'go push' })
      : `${par}<h3 class="sub">혼자 다르게 ${aired() ? '편' : '말한'} 사람은?</h3>${names('odd', G.S, { fast: ch != null, on: i => ch === i })}<div class="row">${btn('odd', '모두 같았다', { c: 'alt' + (ch === -1 ? ' on' : ''), i: -1, fast: ch != null })}${G.who.length === 4 ? btn('odd', '반반', { c: 'alt' + (ch === -2 ? ' on' : ''), i: -2, fast: ch != null }) : ''}</div>${air ? '' : `${ch != null && two && !aired() ? btn('pwhy', `${PARROT}에게 왜?`, { c: 'alt' }) : ''}${btn('nextq', G.q < 2 ? '다음 질문' : '질문 끝', { c: 'go push', off: ch == null })}`}`;
    return `${bar(`질문 ${G.q + 1} / 3`)}${G.step === 0 ? `${aired() && G.why ? `<p class="note">${esc(G.why)}</p>` : ''}<div class="say">${bubble()}</div>` : `<div class="paper q">${esc(t[0])}</div>${bubble()}`}${fingers(t[1], t[2])}${G.step === 0 && G.q ? undoBtn() : ''}${mid}`; },
  judge: () => `${bar('판결')}<h2>수상한 사람은?</h2><div class="chips">${G.S.map((n, i) => `<span>${esc(n)} 혼자 달랐던 ${G.odd.filter(x => x === i).length}번</span>`).join('')}</div>${bubble()}${names('name', G.S, { off: i => i === G.wit })}${undoBtn()}`,
  reveal: () => `${bar('정체 공개')}<h2>${esc(G.S[G.pick])}</h2>${bubble()}${btn('rev', '정체 공개!', { c: 'go push' })}${btn('repick', '다시 고르기', { c: 'alt' })}`,
  last: () => `${bar('마지막 기회')}<h2>${esc(G.S[G.t])}, 모두가 있던 곳은?</h2>${bubble()}${G.show ? `<div class="paper q"><span class="big">${PL(G.p)}</span></div><div class="choice">${btn('lres', '맞혔다', { c: 'alt', i: 1 })}${btn('lres', '틀렸다', { c: 'alt', i: 0 })}</div>` : btn('show', '답 보기', { c: 'go push' })}`,
  res: () => { const th = G.S[G.t], odd = rounds()[G.l].mode === 'odd';
    return `${bar('결과')}<div class="stamp big">${STAMP[G.kind]}</div><p>도둑은 <b>${esc(th)}</b>. ${odd ? `나머지는 <b>${PL(G.p)}</b>, ${esc(josa(th, '은', '는'))} <b>${PL(G.p2)}</b>에 있었어요.` : `모두가 있던 곳은 <b>${PL(G.p)}</b>.`}</p>${bubble()}${starRows()}${btn('nround', '다음', { c: 'go push' })}`; },
  lieq: () => `${bar('질문 고르기')}<h2>어느 것을 물을까요?</h2>${bubble()}<div class="pick push">${G.lq.map((q, i) => btn('lq', esc(LIES[q]), { c: 'alt', i })).join('')}</div>`,
  tell: () => { const w = G.who[(G.s + G.k) % G.who.length], o = rounds()[G.l].once; return `${bar(`대답 ${G.k + 1} / ${G.who.length}`)}<div class="paper q">${esc(LIES[G.q])}</div><h2>${esc(w)}</h2>${bubble()}<p class="soft small">${o ? `탐정이 되물을 수 있는 횟수: ${G.re}` : '탐정은 한 명에 한 번 되물을 수 있어요.'}</p>${o ? btn('reask', '되물었어요', { c: 'alt', off: !G.re }) : ''}${btn('told', '대답했어요', { c: 'go push' })}`; },
  mark: () => `${bar('판정')}<h2>누가 거짓말?</h2>${bubble()}<div class="marks">${G.who.map((n, i) => `<div><b>${esc(n)}</b>${btn('mk', STAMP.yes, { c: 'alt' + (G.guess[i] === 0 ? ' on' : ''), i: i * 2, fast: G.guess.length })}${btn('mk', STAMP.no, { c: 'alt' + (G.guess[i] === 1 ? ' on' : ''), i: i * 2 + 1, fast: G.guess.length })}</div>`).join('')}</div>${btn('reveal2', '공개하기', { c: 'go push', off: G.who.some((_, i) => G.guess[i] == null) })}`,
  open: () => { const lie = G.lie[G.r], g = G.guess[G.r] === 1;
    return `${bar(`공개 ${G.r + 1} / ${G.who.length}`)}<h2>${esc(G.who[G.r])}</h2><div class="stamp big">${lie ? STAMP.no : STAMP.yes}</div><p>탐정의 판정은 <b>${g ? STAMP.no : STAMP.yes}</b> → ${g === lie ? '맞았어요' : '속았어요'}</p>${bubble()}${starRows()}${btn('onext', G.r + 1 < G.who.length ? '다음 사람' : '다음', { c: 'go push' })}`; },
  dad: () => `${bar('탐정 차례')}<h2>이야깃거리를 고르세요</h2>${bubble()}<div class="pick">${G.dd.map((d, i) => btn('dd', esc(DAD[d]), { c: 'alt' + (G.dsel === i ? ' on' : ''), i, fast: G.dsel != null })).join('')}</div>${btn('dend', '이야기 끝', { c: 'go push', off: G.dsel == null })}`,
  dadg: () => `${bar('맞혀 보기')}<h2>맞힌 사람은?</h2>${bubble()}${fingers('참말', '거짓말')}<p class="soft small">맞힌 사람을 모두 눌러요.</p>${names('dg', G.who, { fast: G.mk.length, on: i => G.mk.includes(i) })}${btn('dgo', G.mk.length ? '이대로 정했어요' : '아무도 못 맞혔어요', { c: 'go push' })}${starRows()}`,
  gang: () => { const r = rounds()[G.l]; return `${bar(`질문 ${G.gn + 1} / 6`)}<p class="paper">우리는 그때 ${G.al[0]} ${G.al[1]}에 있었다</p><div class="stamps">${Array.from({ length: gneed() }, (_, i) => `<i${i < G.stamps ? ' class="on"' : ''}></i>`).join('')}</div><p class="soft small">도장 ${G.stamps} / ${gneed()} · 남은 변명 ${G.ex}번</p>${bubble()}<div class="pick push">${r.free ? btn('gfree', aired() ? '탐정이 물었다! 한 명씩 귀에!' : '탐정이 물었다! 하나, 둘, 셋!', { c: 'go' }) : ''}${G.gq.map((q, i) => btn('gq', esc(GANG[q][1]), { c: 'alt', i })).join('')}</div>`; },
  gask: () => { const n = G.who.length, s = GANGSUM[n].same, all = n === 2 ? ['같다', 2] : ['모두 같다', 2];
    const mid = G.step === 0 ? btn('gcount', aired() ? '한 명씩 귀에 말했어요' : '하나, 둘, 셋!', { c: 'go push', fast: 1 }) : G.step === 1 ? `<div class="pick push">${btn('gs', all[0], { c: 'alt', i: 2 })}${n > 2 ? btn('gs', `${s}명 같다`, { c: 'alt', i: 1 }) : ''}${btn('gs', '다르다', { c: 'alt', i: 0 })}</div>`
      : G.step === 2 ? `<div class="pick push">${G.ex ? btn('gex', '변명하기', { c: 'go' }) : ''}${btn('gskip', '넘어가기', { c: 'alt' })}</div>` : `<div class="choice push">${btn('gok', '도장이다!', { c: 'go', i: 1 })}${btn('gok', '안 통한다', { c: 'alt', i: 0 })}</div>`;
    return `${bar(`질문 ${G.gn + 1} / 6`)}${G.step === 0 ? `<div class="say">${bubble()}</div>` : `<div class="paper q">${esc(G.cur)}</div>${bubble()}`}${mid}`; },
  fool: () => `${bar(`물음 ${G.n + 1} / 6`)}<h2>${esc(G.who[(G.s + G.n) % G.who.length])} 차례</h2><div class="paper q">${esc(FOOL[G.fc])}</div>${bubble()}<p class="soft small">대답을 듣고 다 같이 ${aired() ? '작게 말한' : '외친'} 다음 눌러요. 탐정이 맞힐 기회는 ${3 - G.miss}번.</p><div class="row">${btn('fq', '다른 질문', { c: 'alt' })}${btn('fgo', '탐정이 장소를 댔다', { c: 'alt' })}</div><div class="choice push">${btn('fans', '그럴 수도 있죠!', { c: 'go', i: 0 })}${btn('fans', '수상한데요?', { c: 'go', i: 1 })}</div>`,
  foolg: () => `${bar('장소 맞히기')}<h2>탐정이 댄 곳은?</h2>${bubble()}<div class="choice push">${btn('fres', '맞혔다!', { c: 'go', i: 1 })}${btn('fres', '땡!', { c: 'alt', i: 0 })}</div>${btn('fback', '돌아가기', { c: 'alt' })}`,
  fool4: () => `${bar('네 곳 가운데')}<h2>탐정이 있던 곳은?</h2>${bubble()}<div class="pick two push">${G.f4.map(q => btn('f4', PL(q), { c: 'alt', i: q })).join('')}</div>`,
  rs: () => `${bar('결과')}<div class="stamp big">${esc(G.st)}</div>${G.info ? `<p>${G.info}</p>` : ''}${bubble()}${Object.keys(G.star).length ? starRows() : ''}${btn('nround', '다음', { c: 'go push' })}`,
  end: () => `${bar('파일 끝')}<div class="stamp big">${STAMP.end[G.k]}</div>${bubble()}${[0, 1, 3].includes(G.ch) ? starRows() : ''}${btn('toparty', G.ch === FILES.length - 1 ? '트렁크를 열자' : '오늘의 배우상', { c: 'go push' })}`,
  party: () => `${bar('깜짝 잔치')}<div class="pic">🎉</div>${bubble()}${btn('pnext', G.pi + 1 < PARTY.length ? '다음' : '오늘의 배우상', { c: 'go push' })}`,
  award: () => `${bar('오늘의 배우상')}<h2>제일 감쪽같았던 사람은?</h2>${bubble()}<div class="pick push">${G.who.map((n, i) => btn('prize', esc(n), { c: 'alt', i })).join('')}${btn('prize', '모두', { c: 'alt', i: -1 })}</div>`,
  prized: () => `${bar('오늘의 배우상')}<div class="pic">🏆</div>${bubble()}${!G.extra && FILES[G.ch].next ? `<p>다음 이야기: ${FILES[G.ch].next}</p>` : ''}<div class="pick push">${G.ch + 1 < FILES.length && !G.extra ? btn('nextfile', '다음 파일', { c: 'go' }) : ''}${[0, 3].includes(G.ch) ? btn('more', '한 사건 더', { c: 'alt' }) : ''}${btn('stop', '여기까지', { c: 'alt' })}</div>`,
};

// ---- 단추
const A = {
  leadPick(i) { go('lead', { pick: i }, '', true); },
  leadRnd() { const was = G.all.indexOf(load('lead', '')), w = G.all.map((_, i) => i === was ? 1 : 2); let r = rnd(w.reduce((a, b) => a + b)), i = 0; while (r >= w[i]) r -= w[i++]; A.leadPick(i); },   // 지난번 탐정은 몫을 반으로
  leadGo() { const lead = G.all[G.pick]; save('lead', lead); start(G.ch, G.extra, G.all.filter(n => n !== lead), lead); },
  fold() { start(G.ch + 1, false, G.who, G.lead); },                    // 같은 탐정으로 다음 파일
  go() { G.l = 0; setup(); },
  ok() { learn([G.rule]); setup(); },
  deal() { go('peek', { i: 0 }, idleT()); },
  practice() { go('practice', {}, aired() ? `연습입니다! ${AIR.count}` : `연습입니다! ${PRACTICE.q} 하나, 둘, 셋! 다 같이 말해 보십시오.`); },
  practiced() { learn(['thief']); A.deal(); },
  next() {
    const m = rounds()[G.l].mode;
    if (m !== 'fool' && G.i + 1 < G.who.length) return go('peek', { i: G.i + 1 }, idleT());
    if (m === 'lie') return go('tell', { k: 0 }, LIES[G.q] + ' ' + fill(T('tell'), { 이름: G.who[G.s % G.who.length] }));
    if (m === 'fool') return go('fool', {}, fill(T('foolAsk'), { 이름: G.who[G.s % G.who.length] }));
    go('ask', { q: 0, step: 0, odd: [] }, askSay(0));
  },
  count() { go('ask', { step: G.S.length > G.who.length && !aired() ? 1 : 2, why: '' }, aired() ? '' : T('count')); },
  parrot() { const k = G.qs[G.q]; go('ask', { step: 2 }, `${TWO[k][1 + G.pans[G.q]]}! ${TWO[k][1 + G.pans[G.q]]}!`); },
  odd(i) {
    const fresh = G.odd[G.q] == null; G.odd[G.q] = i; const said = (i === -1 ? T('same') : i === -2 ? T('half') : fill(T('odd'), { 이름: G.S[i] })) + ' ' + T('why');
    if (aired() && fresh) return A.nextq(said);         // 비행기: 고르면 바로 다음 질문(마지막이면 판결). 옛 저장에서 고쳐 누르는 것만 그 자리에 머문다
    go('ask', {}, said);
  },
  unodd() { const q = G.at === 'judge' ? 2 : G.q - 1; go('ask', { q, step: 2, odd: G.odd.slice(0, q), why: '' }); },
  pwhy() { go('ask', {}, T('parrotWhy')); },
  nextq(said) {
    said = typeof said === 'string' ? said : '';
    if (G.q < 2) return aired() ? go('ask', { q: G.q + 1, step: 0, why: said }, askSay(G.q + 1)) : go('ask', { q: G.q + 1, step: 0 }, `${said} ${askSay(G.q + 1)}`.trim());   // 비행기: 까닭 묻기는 질문 위 노란 칸에
    // 비행기에서는 누가 몇 번 달랐는지 화면의 칩이 보여 준다
    let tk = `${said} ${aired() ? '' : lineup()} ${T('accuse')}`.replace(/\s+/g, ' ').trim(); if (G.wit != null) tk += ' ' + fill(T('witness'), { 이름: G.who[G.wit] }); if (G.pacc != null) tk += ' ' + fill(T('parrotAccuse'), { 이름: G.S[G.pacc] });
    go('judge', {}, tk);
  },
  name(i) { go('reveal', { pick: i }, fill(T(rounds()[G.l].mode === 'odd' ? 'drumOdd' : 'drum'), { 이름: G.S[i] })); },
  repick() { go('judge', {}, T('pick')); },
  rev() {
    const th = G.S[G.t], r = rounds()[G.l];
    if (G.pick !== G.t) return resolve('miss', fill(T('miss'), { 이름: th }) + ' ' + whereSay() + ' ' + fill(T(G.t === G.who.length ? 'parrotBye' : 'bye'), { 이름: th }));
    if (!r.escape) return resolve('clean', T('caught') + ' ' + whereSay());
    if (G.t === G.who.length) { const g = parrotGuess(G.p, G.qs), ok = g === G.p; return resolve(ok ? 'fled' : 'clean', `${fill(T('escape'), { 이름: th })} ${PN(g)}! ${T(ok ? 'fled' : 'clean')}${ok ? '' : ' ' + whereSay()}`); }
    go('last', { show: 0 }, T('caught') + ' ' + fill(T('escape'), { 이름: th }));
  },
  show() { go('last', { show: 1 }, fill(T('answer'), { 장소: PN(G.p) })); },
  lres(i) { resolve(i ? 'fled' : 'clean', T(i ? 'fled' : 'clean')); },
  nround() { G.l++; setup(); },
  // 참말 거짓말
  lq(i) { go('peek', { q: G.lq[i], i: 0 }, T('idle')); },
  told() { const n = G.who.length; if (G.k + 1 < n) go('tell', { k: G.k + 1 }, fill(T('tell'), { 이름: G.who[(G.s + G.k + 1) % n] })); else go('mark', {}, T('mark')); },
  reask() { G.re--; go('tell', {}, G.talk, true); },
  mk(i) { G.guess[i >> 1] = i & 1; go('mark', {}, G.talk, true); },
  reveal2() { G.hit = true; opening(0); },
  onext() { if (G.r + 1 < G.who.length) opening(G.r + 1); else { G.l++; setup(); } },
  dd(i) { G.dsel = i; go('dad', {}, fill(T('dadGo'), { 이야기: DAD[G.dd[i]] })); },
  dend() { go('dadg', { mk: [] }, T('dadGuess')); },
  dg(i) { G.mk = G.mk.includes(i) ? G.mk.filter(x => x !== i) : [...G.mk, i]; go('dadg', {}, G.talk, true); },
  dgo() {
    G.who.forEach((n, i) => { if (G.mk.includes(i)) star(n); else G.win++; }); G.tot += G.who.length; if (!G.mk.length) star(DET);
    const hit = G.who.filter((_, i) => G.mk.includes(i)).join(', '); fin(hit ? '들켰다!' : '감쪽같다!', hit ? fill(T('dadHit'), { 이름: hit }) : T('dadWin')); },
  // 한패
  gq(i) { go('gask', { cur: GANG[G.gq[i]][1], step: 0 }, GANG[G.gq[i]][1]); },
  gfree() { go('gask', { cur: '탐정님이 지은 질문', step: 1 }, gcountSay()); },
  gcount() { go('gask', { step: 1 }, gcountSay()); },
  gs(i) {
    const n = G.who.length, gain = i === 2 ? (n === 2 ? 1 : 2) : i === 1 ? 1 : 0;
    if (gain) { G.stamps += gain; gnext(T(gain === 2 ? 'gangTwo' : 'gangYes')); } else go('gask', { step: 2 }, T('gangNo'));
  },
  gex() { go('gask', { step: 3 }, T('excuse')); },
  gskip() { gnext(''); },
  gok(i) { G.ex--; if (i) G.stamps++; gnext(i ? T('gangYes') : T('gangNo')); },
  // 탐정만 모른다
  fq() { go('fool', { fc: nextFool() }, G.talk, true); },
  fans(i) { const n = G.n + 1, re = T(i ? 'foolHmm' : 'foolOk') + ' '; if (n >= 6) return four({ n }, re); go('fool', { n, fc: nextFool() }, re + fill(T('foolAsk'), { 이름: G.who[(G.s + n) % G.who.length] })); },
  fgo() { go('foolg', {}, T('foolSure')); },
  fback() { go('fool', {}, fill(T('foolAsk'), { 이름: G.who[(G.s + G.n) % G.who.length] })); },
  fres(i) {
    if (i) { G.win++; G.tot++; return fin('맞혔다!', foolSay('foolYes'), PL(G.p)); }
    const miss = G.miss + 1; if (miss >= 3) four({ miss }, T('foolNo') + ' '); else go('fool', { miss }, T('foolNo'));
  },
  f4(q) { G.tot++; if (q === G.p) { G.win += .5; fin('맞혔다!', foolSay('foolYes'), PL(G.p)); } else fin('땡!', foolSay('foolEnd'), PL(G.p)); },
  // 끝
  toparty() { if (G.ch === FILES.length - 1) go('party', { pi: 0 }, PARTY[0]); else go('award', {}, T('award')); },
  pnext() { if (G.pi + 1 < PARTY.length) go('party', { pi: G.pi + 1 }, PARTY[G.pi + 1]); else go('award', {}, T('award')); },
  prize(i) { go('prized', {}, (i < 0 ? T('awardedAll') : fill(T('awarded'), { 이름: G.who[i] }))); },
  nextfile() { const c = G.ch; finish(); begin(c + 1); },
  more() { const c = G.ch; finish(); begin(c, true); },
  stop() { finish(); BASE.home(); },
};
const gcountSay = () => aired() ? AIR.whisper : T('count');
const foolSay = k => `${fill(T(k), { 장소: PN(G.p) })} ${T('foolBest')}`;
// 네 곳을 소리로 불러 준다. 탐정은 화면을 못 본다
function four(o, talk) { const f4 = mixUp([G.p, ...similar(G.p)]); go('fool4', { ...o, f4 }, `${talk}${T('foolLast')} ${f4.map(q => PN(q) + '!').join(' ')}`); }
function opening(r) {
  const lie = G.lie[r], right = (G.guess[r] === 1) === lie, nm = G.who[r];
  if (right) G.win++; else { star(nm); G.hit = false; } G.tot++; if (r + 1 === G.who.length && G.hit) star(DET);
  go('open', { r }, fill(T(lie ? 'lieFalse' : 'lieTrue'), { 이름: nm }) + ' ' + T(right ? 'lieRight' : 'lieWrong') + (lie ? ' ' + fill(T('lieFess'), { 이름: nm }) : ''));
}
function gnext(talk) {
  const n = G.who.length, gn = G.gn + 1, mx = n === 2 ? 1 : 2, need = gneed();
  Object.assign(G, { gn });
  if (G.stamps >= need) return gangEnd(true);
  if (gn >= 6 || G.stamps + (6 - gn) * mx < need) return gangEnd(false);
  const g = twoGang(); go('gang', { gq: g }, `${talk} ${gangSay(g)}`.trim());
}
function gangEnd(ok) { G.gd = ok ? 1 : -1; if (!ok) G.win++; G.tot++; fin(ok ? '풀려났다!' : '한패 들통!', T(ok ? 'gangWin' : 'gangLose')); }
// ---- 조용한 자리(place가 car가 아님)에서 바뀌는 글과 집·도움 화면. 자료는 한 번 고쳐 쓰고(applyAir), 차에서는 아무것도 안 건드린다
// 동시에 말하던 두 갈래 대답은 손가락으로(하나·둘), 한 낱말로 동시에 대답하던 한패 파일은 탐정 귀에 한 명씩 작게
const AIR = {
  safe: '탐정은 한 명 정해요. 탐정은 비밀이 적힌 쪽지 화면만 보지 않으면 돼요. 목소리는 작게!',
  who: '셋부터 넷까지예요. 한 명은 탐정을 맡아요.',
  few: '셋부터 할 수 있어요. 둘이면 이런 게임이 있어요',
  how: '앵무새가 물으면 손가락 하나나 둘로 다 같이 대답해요.',
  count: '탐정님이 고개를 세 번 끄덕이면, 다 같이 손가락을 펴십시오!',
  accuse: '질문이 끝났습니다. 한 명씩 수상한 사람을 손가락으로 가리키십시오. 탐정님이 정하십시오.',
  whisper: '한 명씩 탐정님 귀에 대고 작게, 한 낱말만! 다른 사람은 듣지 말고 고개를 돌리십시오. 다 듣고 나면 탐정님이 판정하십시오.',
  say: {
    thief: '모두 같은 곳에 있었습니다. 도둑만 그곳이 어딘지 모릅니다. 제가 물으면 손가락 하나 아니면 둘로, 다 같이 동시에 답하십시오. 장소 이름은 비밀입니다. 탐정님은, 왜? 하고 캐물으십시오.',
    odd: '범인은 자다가 훔쳐서 자기가 범인인 줄도 모릅니다. 쪽지에는 저마다 있던 곳이 적혀 있습니다. 딱 한 명만 다른 곳입니다. 제가 물으면 손가락 하나 아니면 둘로 다 같이 답하십시오. 그게 나일 수도 있습니다. 나일 수도 있습니다.',
    gang: '오늘은 용의자 모두가 한패입니다. 제가 질문을 하면 한 명씩 탐정님 귀에 대고 작게 한 낱말만 말하십시오. {셈} 도장 {n}개면 풀려납니다. 한 번 도장받은 대답은 다시 못 씁니다. 말이 다르면 두 번까지 변명할 수 있습니다.',
    dad: '이번에는 탐정님 차례입니다. 옛날이야기를 하나 해 주십시오. 참말로 할지 거짓말로 할지는 마음속으로만 정하십시오. 용의자 여러분은 듣고 손가락으로 맞히십시오.',
  },
};
function applyAir() {
  FILES[0].intro[0] = '여기는 조용한 탐정 사무소! 사무소는 이 자리, 탐정님은 우리 가운데 한 명!';
  FILES[4].intro = ['찾았습니다! 없어진 물건이 모두 한곳에서 나왔습니다. 바로 이 자리 밑 가방입니다!', '그 가방의 주인은… 탐정님입니다. 용의자 여러분, 오늘은 여러분이 탐정입니다!'];
  PARTY[6] = '오늘은 탐정 역을 맡아 주신 분께 고마운 날입니다. 고마운 날입니다.';
  PARTY[8] = '이제 사라졌던 노래 끝 소절을 돌려 드립니다. 아는 노래의 끝 소절을 입 모양으로만, 소리 없이 다 같이! 하나, 둘, 셋!';
  DAD[DAD.indexOf('처음 운전한 날 있었던 일')] = '처음 자전거 탄 날 있었던 일';
  for (const k in AIR.say) RULE[k].say = AIR.say[k];
  TALK.count = [AIR.count]; TALK.accuse = [AIR.accuse]; TALK.same[1] = '손가락이 하나입니다! 하나입니다!';
  TALK.drum = ['{이름}, 정체를 밝히십시오! 두근두근두근!']; TALK.drumOdd = ['{이름}, 그날 있던 곳을 밝히십시오! 두근두근두근!'];
  TALK.dadGuess = ['용의자 여러분, 참말인지 거짓말인지 손가락으로 답하십시오. 하나는 참말, 둘은 거짓말. 탐정님이 고개를 세 번 끄덕이면 동시에 펴십시오. 그다음 탐정님이 정답을 밝히십시오.'];
  TALK.gangFree = ['탐정님, 아무거나 물으십시오! 한 명씩 귀에 대고 작게 한 낱말로 답합니다.']; HOW[1] = AIR.how;
}
const fewAir = () => aired() && who.length < 3;
const fewNote = () => { note = AIR.few + ' ›'; render(); scrollTo(0, 0); };
const homeCar = homeView, helpCar = helpView;
// 첫 화면: 한 문장 목표를 제목 밑에, 하는 법 석 줄은 접고, 처음 누르는 단추는 “시작”
const easyHome = h => h.replace('</h1>', `</h1><p class="goal">${GOAL}</p>`)
  .replace(/<h2>하는 법<\/h2>(<ol>.*?<\/ol>)(<button class="alt" data-a="rules">.*?<\/button>)?/s, '<details class="how"><summary>하는 법 보기</summary>$1$2</details>')
  .replace(/(<button class="(?:go|alt)" data-a="begin" data-i="(\d+)">)[^<]*</, (_, open, i) => `${open}${Object.keys(prog).length ? `${+i + 1}${GAME.chUnit} · ${FILES[i].name}` : G ? '새로 시작' : '시작'}<`);
homeView = () => {
  if (!aired()) return easyHome(homeCar());
  const near = seatNow() === 'near', seat = who.length < 3 ? '' : `<h2>자리</h2><div class="row">${btn('seat', '나란히', { i: 0, c: 'alt' + (near ? ' on' : '') })}${btn('seat', '통로 사이', { i: 1, c: 'alt' + (near ? '' : ' on') })}</div><p class="soft small">한패 파일은 나란히 앉았을 때만 해요.</p>`;
  const h = easyHome(homeCar().replace('<h2>하는 법</h2>', seat + '<h2>하는 법</h2>')).replace(SAFE, AIR.safe).replace('같이 탄 사람', '같이 하는 사람').replace('운전자는 빼고 두 명부터 네 명까지예요.', AIR.who).replace(/<button class="alt" data-a="rules">.*?<\/button>/, '');
  const quiet = hushed() ? h.replace(/<button class="alt" data-a="sound">.*?<\/button>/, '') : h;      // 소리가 없는 곳에는 읽어 주기 단추도 없다
  return !fewAir() ? quiet : quiet.replace(/(<button class="go" data-a="resume">.*?<\/button>)?<button class="(?:go|alt)" data-a="begin" data-i="\d+">.*?<\/button>/, note ? '' : `<a class="note" href="../car/">${AIR.few} ›</a>`);   // 눌러서 안내가 이미 떴으면 한 번만
};
helpView = () => !aired() || !hushed() ? helpCar() : helpCar().replace(/<button class="alt" data-a="sound">.*?<\/button>/, '');
const baseBegin = BASE.begin, baseResume = BASE.resume;
Object.assign(BASE, {
  begin(i) { if (fewAir()) return fewNote(); baseBegin(i); }, resume() { if (fewAir()) return fewNote(); baseResume(); },
  seat(i) { save('seat', { ...load('seat', {}), [who.length]: i ? 'aisle' : 'near' }); render(); },
});
if (aired()) applyAir();
if (G && !!G.air !== aired()) finish();                  // 차에서 하던 판을 비행기에서 이어 하지 않는다(그 반대도)
// 앞 판이 남긴 저장은 모양이 달라 화면을 못 그린다. 그려 보고 안 되면 버린다
if (G) try { if (G.v !== SHAPE) throw 0; V[G.at](); } catch { finish(); }
boot();
