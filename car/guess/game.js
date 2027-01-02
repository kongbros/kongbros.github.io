// 「누구게?」 화면과 흐름. 규칙과 셈은 docs/design4.md 6절, 글·그림·셈은 data.js.
// 화면은 하나(play)뿐이고 G.ph만 바뀐다: look(내 것 보기) → ask(묻기) → none(“없다!”에 대답) / pick→sure(상자 열기) → done
const $ = id => document.getElementById(id), F = fill, setOf = () => SETS.find(s => s.id === G.s), pic = p => setOf().set[p], HOWMANY = { 3: '셋', 4: '넷' };
const solo = () => G.all.length === 1, aisle = () => G.seat === 'aisle' && !solo();
const sideName = k => solo() && k ? PHONE : team(sides(G.r)[k]), sn = k => esc(sideName(k)), own = p => G.hands[0].includes(p) ? 0 : G.hands[1].includes(p) ? 1 : -1;
const activeOf = () => G.ph === 'none' ? 1 - G.q.by : G.turn;                // 지금 손을 쓰는 편
const GAME = { quiet: 1, pickWord: '상자', title: TITLE, art: '', unit: '상자', chUnit: '번', chapters: SETS.map(({ pic, name, go }) => ({ pic, name, go })), medals: MEDALS, taken: [PHONE], min: 1,
  toy: () => `<div class="tbox" role="button" aria-label="상자를 톡 두드려요">${boxSvg(0, 1)}</div>`, toyOn, mount };
const tipNow = (k, t) => `<button class="tip-once" data-a="tipok" data-tip="${k}"><span>${t}</span><b>알겠어요</b></button>`;   // 이미 본 것으로 적은 뒤에도 그 화면에서는 남아 있는 말풍선
const SHUT = '', secret = () => '', hasSecret = () => false, canRedo = () => G.at === 'play' && G.ph !== 'done', ruleText = () => '';

// 첫 화면의 상자: 누르면 덜컹하고 눈이 동그래진다
function toyOn(el) {
  const b = el.querySelector('.tbox'); let t;
  b.onclick = () => { clearTimeout(t); b.innerHTML = boxSvg(1, 0); b.classList.remove('rock'); void b.offsetWidth; b.classList.add('rock'); t = setTimeout(() => { b.innerHTML = boxSvg(0, 1); b.classList.remove('rock'); }, 900); };
}

function begin(ch) {
  const s = SETS[ch].mix ? SETS[ch].mix[rnd(SETS[ch].mix.length)] : SETS[ch].id, r = load('r', 0); save('r', r + 1);
  G = { ...crewNow(), names: who.join(), ch, s, r, pics: pickPics(SETS.find(x => x.id === s), mixUp), star: [0, 0], bluff: [0, 0], fool: [0, 0], wrong: [0, 0], f: first(), at2: 0 }; deal();   // at2: 통로·나란히에서 지금 폰을 든 편
}
// 새 상자. hab: 폰의 버릇은 상자마다 새로 뽑아서, 사람이 한 가지 버릇을 외워 이기지 못하게 한다
function deal() {
  const hab = { b: (40 + rnd(121)) / 100, c: (50 + rnd(101)) / 100 };
  Object.assign(G, dealBox(G.pics, setOf().hand, mixUp), { turn: G.f, ph: 'look', looked: [0, solo() ? 1 : 0], got: 1, known: {}, asked: {}, smelt: [0, solo() ? 1 : 0], q: null, msg: '', sub: '', hab, gain: -1, trick: '' }); go('play');
}
const redo = () => G.names === who.join() ? deal() : begin(G.ch);      // 사람이 바뀌었으면 별부터 다시

// ---- 묻고, 대답하고, 연다. 내 것을 물어도 남의 것을 물어도 “있다!”가 아니면 똑같이 none으로 간다
function askPic(p) {
  G.q = { p, by: G.turn }; if (own(p) === G.turn) G.bluff[G.turn]++; const o = 1 - G.turn;
  if (own(p) === o) { G.known[p] = o; G.turn = o; go('play', { ph: 'ask', msg: F(LINE.yes, { 그림: pic(p)[1], 편: sideName(o) }) }); } else go('play', { ph: 'none', msg: '' });
}
function openBox(p, by) {
  const hit = p === G.hid, w = hit ? by : 1 - by, fooled = !hit && G.ph === 'none' && own(p) === G.q.by; G.star[w]++; if (!hit) G.wrong[by]++; if (fooled) G.fool[G.q.by]++; G.f = 1 - w;
  const fin = G.star[w] >= STARS, first1 = !seen.includes('tip.bluff'); if (first1) learn(['tip.bluff']);      // 꼼수 글은 첫 상자 뒤에 딱 한 번
  go('play', { ph: 'done', gain: w, fooled, msg: F(hit ? LINE.win : LINE.lose, { 그림: pic(G.hid)[1] }), sub: fooled ? F(LINE.fooled, { 편: sideName(G.q.by) }) : fin ? '' : F(LINE.next, { 편: sideName(G.f) }), trick: first1 ? TRICK[G.bluff[0] + G.bluff[1] ? 1 : 0] : '' });
}

const V = {
  play() {
    const d = setOf(), ph = G.ph, look = ph === 'look', fin = ph === 'done', can = ph === 'ask' || ph === 'pick', active = activeOf(), h = G.at2;
    const free = G.pics.filter(p => G.known[p] == null && G.asked[p] == null), cpu = solo() && active === 1 && !fin && !look;
    const handing = look && !solo() && !G.got;                                     // 폰을 건네는 중: 그림 칸과 내 것 칸을 감춘다
    const live = k => !fin && !handing && (solo() ? k === 0 : look ? k === h : aisle() ? k === h : k === active);   // 지금 내 것을 다시 볼 수 있는 편
    const tile = p => {
      const k = fin ? own(p) : G.known[p] ?? -1, a = G.asked[p], off = !can || cpu || k >= 0 || ph === 'ask' && a != null;
      return `<button class="tl${k >= 0 ? ` kn s${k}` : fin ? ' hid' : a != null ? ` as s${a}` : ''}${ph === 'none' && G.q.p === p || ph === 'sure' && G.cand === p ? ' hot' : ''}" data-a="tile" data-i="${p}"${off ? ' disabled' : ''}><b>${pic(p)[0]}</b><span>${pic(p)[1]}</span>${a != null && k < 0 && !fin ? '<i>?</i>' : ''}</button>`;
    };
    const txt = look ? G.got ? solo() ? `꾹 누르면 내 것 ${HOWMANY[d.hand]}이 보여요.` : F(LINE.lookOne, { 편: sideName(h), n: HOWMANY[d.hand] }) : '' : cpu ? LINE.cpu : ph === 'ask' ? F(aisle() && G.turn !== h ? LINE.askFar : LINE.ask, { 편: sideName(G.turn) }) : ph === 'pick' ? LINE.pick : ph === 'sure' ? F(LINE.sure, { 그림: pic(G.cand)[1] }) : ph === 'none' ? F(LINE.call, { 편: sideName(1 - G.q.by), 그림: pic(G.q.p)[1] }) : G.msg;
    // 묻기의 [상자 열기]: 내 ?가 남아 있으면(누구나 보는 사실) 열 때라는 것을 큰 단추로 알린다
    const acts = fin ? btn(G.star.includes(STARS) ? 'end' : 'next', G.star.includes(STARS) ? BTN.end : BTN.next, { c: 'go' }) : cpu ? '' : ph === 'ask' ? btn('openit', BTN.open, { c: free.length && !G.pics.some(p => G.asked[p] === G.turn) ? 'alt' : 'go' }) : ph === 'pick' ? btn('back2', BTN.no, { c: 'alt' })
      : ph === 'sure' ? btn('sure', BTN.yes) + btn('openit', BTN.no, { c: 'alt' }) : ph === 'none' ? btn('call', BTN.call) + btn('skip', BTN.skip, { c: 'alt' }) : look && !solo() && G.got && G.looked[h] && !G.looked[1 - h] ? btn('passit', `${esc(sideName(1 - h))}에게 폰 주기`) : '';
    const padOf = k => solo() && k ? '' : `<div class="pdv s${k}${live(k) ? '' : ' off'}" id="pd${k}"><div class="see"><b>${sn(k)}</b></div><div class="hdr"><button class="hd">${G.looked[k] ? PAD.again : PAD.look}</button>${d.sniff && G.looked[k] && !fin ? `<button class="nz"${G.smelt[k] ? ' disabled' : ''} aria-label="냄새 맡기">👃<small>킁킁</small></button>` : ''}</div></div>`;
    const tip = fin ? G.trick && tipNow('bluff', G.trick) : d.sniff && (ph === 'ask' || look && G.got && G.looked[h]) ? tipOnce('sniff', LINE.sniff) : ph === 'none' && !cpu ? tipOnce('call', '맞으면 내 별, 틀리면 상대 별이에요.') : '';
    const star = k => Array.from({ length: STARS }, (_, i) => i < G.star[k] ? `<i class="on${fin && G.gain === k && i === G.star[k] - 1 ? ' new' : ''}">★</i>` : '<i>☆</i>').join('');
    return `<div class="top"><div class="sd s0"><b>${sn(0)}</b><span>${star(0)}</span></div><button data-a="help">도움</button><div class="sd s1"><b>${sn(1)}</b><span>${star(1)}</span></div></div>
      <div class="bx${ph === 'none' ? ' shake' : ''}${fin ? ' open' : ''}">${fin ? `<b class="pop">${pic(G.hid)[0]}</b>` : ''}${boxSvg(fin ? 2 : ph === 'none' ? 1 : 0, look || fin ? 0 : active ? 1 : -1)}${ph === 'none' ? `<em>${LINE.no}</em><q class="q${G.q.by}">${esc(F(LINE.q, { 그림: pic(G.q.p)[1] }).slice(1, -1))}</q>` : ''}${fin && G.fooled ? '<em class="lie">뻥!</em>' : ''}</div>
      <p class="pr${fin ? ' s' + G.gain : look ? '' : ' s' + active}">${esc(txt)}</p><p class="sub">${fin ? esc(G.sub) : ph === 'ask' ? esc(G.msg) : '&nbsp;'}</p>
      ${handing ? (aisle() ? handTo(sides(G.r)[h]) : `<p class="hand">${esc(sideName(h))}에게 폰을 줘요. 받으면 눌러요.</p>`) + btn('gotit', BTN.got) : `<div class="tw"><div class="tls n${G.pics.length}">${G.pics.map(tile).join('')}</div>${tip || ''}</div>`}
      <div class="acts">${acts}</div><div class="pads${solo() ? ' one' : ''}">${padOf(0)}${padOf(1)}</div>`;
  },
  end() {
    const w = G.star[0] > G.star[1] ? 0 : 1, l = 1 - w, lead = solo() && l ? '' : `<p class="center soft">${esc(josa(sideName(l), '이', '가'))} 다음 상자를 골라요</p>`;
    return `${top_(TITLE)}<div class="bx open end-box"><b class="pop">${pic(G.hid)[0]}</b>${boxSvg(2, 0)}</div><h1 class="win-head">${esc(F(END.win, { 편: sideName(w), a: G.star[w], b: G.star[l] }))}</h1>${stamp(MEDALS[G.star[l]])}<div class="ek">${[0, 1].map(k => `<div class="s${k}"><b>${sn(k)}</b><span>${nickOf(G.fool[k], G.bluff[k], G.wrong[k])}</span><small>${F(END.bluff, { n: G.bluff[k] })} · ${F(END.fool, { n: G.fool[k] })}</small></div>`).join('')}</div>${lead}${btn('again', BTN.again, { c: 'go push' })}${btn('other', BTN.other, { c: 'alt' })}`;
  },
};
const callIt = () => openBox(G.q.p, 1 - G.q.by);
const skipIt = () => { G.asked[G.q.p] = G.q.by; go('play', { ph: 'ask', turn: 1 - G.q.by, msg: F(LINE.skip, { 편: sideName(1 - G.q.by) }) }); };
const A = {
  tile(p) { if (G.ph === 'pick') return go('play', { ph: 'sure', cand: p }); askPic(p); }, openit: () => go('play', { ph: 'pick' }), back2: () => go('play', { ph: 'ask', msg: '' }), sure: () => openBox(G.cand, G.turn),
  call() { learn(['tip.call']); callIt(); }, skip() { learn(['tip.call']); skipIt(); },
  next: deal, end() { medal(G.ch, Math.min(...G.star)); go('end'); },
  again: () => begin(G.ch), other() { finish(); BASE.home(); }, passit() { G.at2 = 1 - G.at2; go('play', { got: 0 }); }, gotit: () => go('play', { got: 1 }),
};

// ---- 꾹 누르기와 폰의 차례
let wait_ = 0;
function mount(at) {
  clearTimeout(wait_); if (at !== 'play') return;
  for (const k of [0, 1]) {
    const pd = $('pd' + k); if (!pd) continue; const see = pd.querySelector('.see'), was = see.innerHTML, seal = f => ({ open() { see.innerHTML = f(); pd.classList.add('on'); }, shut() { see.innerHTML = was; pd.classList.remove('on'); } });
    if (pd.classList.contains('off')) continue;
    const mine = seal(() => G.hands[k].map(p => `<span>${pic(p)[0]}</span>`).join(''));
    hold(pd.querySelector('.hd'), { ...mine, open() { learn(['hand.hold']); mine.open(); },
      seen() { if (G.looked[k]) return; G.looked[k] = 1; go('play', G.looked[0] && G.looked[1] ? { ph: 'ask' } : {}); } });
    const nz = pd.querySelector('.nz'); if (nz && !nz.disabled) hold(nz, { ...seal(() => `<em>${setOf().sniff[pic(G.hid)[2]]}!</em>`), seen() { G.smelt[k] = 1; nz.disabled = true; learn(['tip.sniff']); save('game', G); } });
    if (G.ph === 'look' && !seen.includes('hand.hold')) handShow(pd, [[[50, 62], [50, 62]]]);   // 처음 한 번 “여기를 꾹” 손가락
  }
  if (!solo() || !['ask', 'none'].includes(G.ph) || activeOf() !== 1) return;
  wait_ = setTimeout(() => {      // 폰의 차례: 사람이 누른 뒤에만, 늘 1.1초 뒤에 온다
    if (home || over != null || G.at !== 'play') return;
    const s = { mine: G.hands[1], all: G.pics, known: G.known, asked: G.asked, me: 1 }, r = () => rnd(1e9) / 1e9;
    if (G.ph === 'none') return phoneCall(s, r, G.hab) ? callIt() : skipIt();
    const a = phoneAsk(s, r, G.hab); 'open' in a ? openBox(a.open, 1) : askPic(a.ask);
  }, 1100);
}
boot();
