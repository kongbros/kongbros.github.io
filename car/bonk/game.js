// 「공중 박치기」 화면과 흐름. 규칙·셈·글·그림은 data.js, 기획은 docs/design4.md 7절.
// 날아오르는 2초는 전부 CSS 움직임이다(시계·rAF 없음). 토끼마다 --a(닿는 때)·--t(오르는 시간)를 주고 CSS가 calc로 엮는다.
const $ = id => document.getElementById(id), F = fill, one = l => l[rnd(l.length)], nm = i => esc(who[i]), nightOf = id => NIGHTS.find(n => n.id === id);
const GAME = { quiet: 1, pickWord: '밤', title: TITLE, art: '', unit: '판', chUnit: '번', chapters: NIGHTS.map(({ pic, name, go }) => ({ pic, name, go })), medals: MEDALS, taken: [], min: 2,
  help: () => `<p class="note">${LINE.late}</p><p class="note">잘못 눌렀으면 [↩ 다시]로 그 별만 다시 해요.</p>`,
  toy: () => `<div class="tsky"><div class="rb" data-k="0">${rabbitSvg(RABBITS[0])}</div><div class="rb" data-k="1">${rabbitSvg(RABBITS[1])}</div><div class="bk" hidden>${BONK}</div></div>`, toyOn, mount: fitSky };
// 하늘은 폭 360으로 그린 것을 폰 폭에 맞춰 늘이거나 줄인다(--z). 그래도 화면 아래로 넘치면(작은 폰에 넷) 넘친 만큼 더 줄인다
function fitSky(at) {
  const st = document.documentElement.style, sky = document.querySelector('.sky'); if (at !== 'play' || !sky) return;
  let z = innerWidth / 360; st.setProperty('--z', z); const over = document.documentElement.scrollHeight - innerHeight; if (over > 0) st.setProperty('--z', Math.max(.6, z - over / 272));
}
const SHUT = '', secret = () => '', hasSecret = () => false, canRedo = () => false, ruleText = () => '';

// 봐주기(둘일 때만): 지난 판에 진 쪽이 별을 먼저 갖고 시작한다. 또 지면 하나 더(GIFT_MAX까지), 그 별을 갖고 이기면 하나 줄어든다. 비기면 그대로, 짝이 바뀌면 없던 일.
// 배울 규칙이 아니다: 끝 화면의 “다음 밤은 ○○가 골라요” 옆에 한마디, 다음 판의 별 수와 별을 안은 토끼로만 보인다
const GIFT_MAX = 3, GIFT = { pick: '. 별 {n}개도 먼저!', fact: '{이름은} 별 {n}개를 먼저 갖고 뛰었다' }, AISLE_TAP = '안 보이는 손은 작게 말해 줘요';      // AISLE_TAP: 통로 너머 어두운 자리(LINE.tap 대신)
const pairKey = () => [...who].sort().join(), giftNow = () => { const g = who.length === 2 && load('gift', null); return who.map(x => g && g.pair === pairKey() && x === g.to ? g.n : 0); };
function begin(ch) {
  const gift = giftNow(), d = NIGHTS[ch], id = d.from ? one(d.from) : d.id, n = who.length, list = nightOf(id).sky[n], sky = list[draw(`sky.${id}.${n}`, list.length)];
  G = { ...crewNow(), names: who.join(), ch, id, hide: d.hide ? 1 : 0, sky, k: 0, pile: 0, left: who.map(() => [1, 2, 3, 4, 5]), pts: [...gift], gift, hop: who.map(() => 0), hist: [], ph: 'pick', msg: '', extra: '', snap: null }; go('play');
}
const redo = () => begin(G.ch);      // 사람이 바뀐 채 이어 할 때만 불린다. 서로 겨루는 게임이라 점수를 물려주지 않는다

// ---- 날아오르는 2초의 시간표(초). 웅크림 CROUCH → 높이에 비례해 같은 빠르기로 오른다 → 닿는 때 a → 마지막 토끼가 닿은 뒤 별이 임자에게
const CROUCH = .18, riseT = h => .2 + .28 * h, arriveT = h => CROUCH + riseT(h);
const starPic = (s, c = '', st = '') => `<div class="st ${c}" style="${st}">${s.rock ? rockSvg(s.v) : starSvg(s.v)}</div>`;
const layer = (c, mood, k = '') => `<i class="ly ${k}">${rabbitSvg(c, mood)}</i>`;

function jumpAll() {
  const s = starOf(G.sky[G.k]), lastOne = G.k === 4, r = leap(G.hop, s, G.pile), v = s.v + (s.rock ? 0 : G.pile), o = r.who < 0 ? {} : { 이름: who[r.who], h: G.hop[r.who], v: s.rock ? '-' + s.v : v };
  const msg = s.rock ? r.who < 0 ? LINE.miss : F(one(LINE.rock), o) : r.who < 0 ? lastOne ? LINE.noneLast : one(LINE.none) : F(one(r.low ? LINE.low : LINE.top), o);
  const snap = { pts: [...G.pts], left: G.left.map(l => [...l]), pile: G.pile };      // [↩ 다시]가 이 별만 되돌린다
  r.got.forEach((x, i) => { G.pts[i] += x; }); G.hist.push({ hop: [...G.hop], v: s.rock ? -s.v : v, bonk: r.bonk, who: r.who, baby: r.baby }); G.hop.forEach((h, i) => { G.left[i] = G.left[i].filter(x => x !== h); });
  go('play', { ph: 'fly', pile: r.pile, msg, extra: r.baby < 0 ? '' : F(LINE.baby, { 이름: who[r.baby] }), snap, gain: r.got });
}
function finale() {
  const m = Math.max(...G.pts), top = G.pts.flatMap((p, i) => p === m ? [i] : []), all = G.sky.map(starOf).reduce((a, s) => a + (s.rock ? 0 : s.v), 0), med = top.length > 1 ? 2 : m >= all * MEDAL_HALF ? 0 : 1;
  if (who.length === 2 && top.length === 1) { const w = top[0], g = G.gift || [0, 0], to = g[w] ? w : 1 - w, n = g[w] ? g[w] - 1 : Math.min(GIFT_MAX, g[1 - w] + 1); save('gift', n ? { pair: pairKey(), to: who[to], n } : null); }
  const low = Math.min(...G.pts), lows = G.pts.flatMap((p, i) => p === low ? [i] : []);
  medal(G.ch, med); go('end', { top, med, picker: lows[rnd(lows.length)] });
}

const V = {
  play() {
    const fly = G.ph === 'fly', h = fly ? G.hist[G.k] : null, s = starOf(G.sky[G.k]), n = who.length, last5 = G.k === 4, pile = fly ? 0 : G.pile, next = G.sky.slice(G.k + 1).map(starOf);
    const home = who.map((_, i) => 360 * (i + .5) / n), X = [...home], groups = {};
    if (fly) h.bonk.forEach(i => (groups[h.hop[i]] ||= []).push(i));
    const gx = {};      // 부딪힌 토끼들은 그 높이에서 가운데로 모인다
    for (const [hp, g] of Object.entries(groups)) { const c = Math.min(300, Math.max(60, g.reduce((a, i) => a + home[i], 0) / g.length)); g.forEach((i, j) => { X[i] = c + (j - (g.length - 1) / 2) * 44; }); gx[hp] = c; }
    const tmax = fly ? Math.max(...h.hop.map(arriveT)) : 0, grab = tmax + .35, t0 = fly ? Math.min(...h.bonk.map(i => arriveT(h.hop[i])), 9) : 9;
    const puff = Object.entries(gx).map(([hp, c]) => `<div class="bk" style="left:${c - 36}px;top:${hopTop(+hp) - 4}px;--a:${arriveT(+hp).toFixed(2)}">${BONK}</div>`).join('');
    const tgt = i => ({ x: X[i] - 180, y: hopTop(h.hop[i]) + 20 });       // 별이 날아갈 자리(토끼 머리 위)
    const rabbit = i => {
      const c = RABBITS[i];
      if (!fly) return `<div class="rb${G.hop[i] ? ' rdy' : ''}" style="left:${X[i] - 30}px;top:${hopTop(0)}px"><div class="cr">${layer(c, G.k === 0 && G.gift?.[i] ? 3 : 0)}</div>${G.hop[i] ? '<b class="tk">✓</b>' : ''}</div>`;
      const hp = h.hop[i], bonk = h.bonk.includes(i), win = h.who === i, fin = bonk ? 2 : win ? (s.rock ? 4 : 3) : 0, a = arriveT(hp), t = riseT(hp), late = bonk ? a : grab + .45;
      const st = `left:${X[i] - 30}px;top:${hopTop(hp)}px;--d:${hp * 27}px;--dx:${home[i] - X[i]}px;--t:${t.toFixed(2)};--a:${a.toFixed(2)};--f:${(a + .8).toFixed(2)};--g:${late.toFixed(2)}`;
      return `<div class="rb fl${bonk ? ' bonked' : ''}" style="${st}"><div class="cr">${layer(c, 0, 'l0')}${layer(c, 1, 'l1' + (fin ? ' x' : ''))}${fin ? layer(c, fin, 'l2') : ''}</div>${bonk ? '<div class="orb">' + [0, 1, 2].map(k => `<i class="o1" style="--k:${k}"><i class="o2"><svg viewBox="-28 -28 56 56">${STAR_PATH}</svg></i></i>`).join('') + '</div>' : ''}</div>`;
    };
    // 별(또는 운석): 임자가 있으면 그 머리 위로, 없으면 제자리(마지막 별은 바다로)
    const sd = fly && h.who >= 0 ? tgt(h.who) : null, bd = fly && h.baby >= 0 ? tgt(h.baby) : null;
    const big = s.rock ? s : { ...s, v: fly ? Math.max(s.v, h.v) : s.v + G.pile };      // 얹힌 별이 있으면 별 그림의 수는 합이다
    const star = !fly ? starPic(big) : starPic(big, sd ? (s.rock ? 'hit' : 'grab') : s.rock || G.k === 4 ? 'sink' : 'stay', `--sx:${sd ? sd.x : 0}px;--sy:${sd ? sd.y : 0}px;--g:${grab.toFixed(2)}`);
    const baby = s.baby ? `<div class="bb${fly && bd ? ' grab' : ''}" style="--sx:${bd ? bd.x - 40 : 0}px;--sy:${bd ? bd.y - 38 : 0}px;--g:${(grab + .3).toFixed(2)}">${starSvg(s.baby)}</div>` : '';
    const pr = fly ? G.msg : last5 ? LINE.last : LINE.think, sub = fly ? G.extra : last5 ? '' : G.hop.some(Boolean) ? G.seat === 'aisle' ? AISLE_TAP : LINE.tap : LINE.show;
    const mine = (i, v) => (fly ? h.hop[i] : G.hop[i]) === v, usable = (i, v) => !fly && !last5 && G.left[i].includes(v);
    return `<div class="top"><span>${G.k + 1}/5</span><span class="nx">${G.hide ? '다음은 구름 뒤' : next.length ? '다음 ' + next.map(z => `<u class="${z.rock ? 'rk' : ''}">${z.rock ? '-' : ''}${z.v}</u>`).join('') : '마지막 별'}</span>${fly ? '<button data-a="undo">↩ 다시</button>' : ''}<button data-a="help">도움</button></div>
      <div class="sky${fly ? ' fly' : ''}"${fly && h.bonk.length ? ` style="--a:${t0.toFixed(2)}"` : ''}>${[1, 2, 3, 4, 5].map(v => `<i class="ln" style="top:${hopTop(v) + 78}px"><b>${v}</b></i>`).join('')}<svg class="mn" viewBox="0 0 360 60">${MOON}</svg>${who.map((_, i) => `<small class="nl" style="left:${home[i] - 45}px;color:${RABBITS[i]}">${nm(i)}</small>`).join('')}${star}${baby}${pile ? `<small class="pile">${s.rock ? F(LINE.pile, { n: pile }) : s.v + '+' + pile}</small>` : ''}${who.map((_, i) => rabbit(i)).join('')}${puff}</div>
      <p class="pr${fly ? ' late' : ''}" style="--g:${grab.toFixed(2)}">${esc(pr)}</p><p class="sub${fly ? ' late' : ''}" style="--g:${grab.toFixed(2)}">${esc(sub) || '&nbsp;'}</p>
      ${!fly && G.k === 0 && nightOf(G.id).tip ? tipOnce('n.' + G.id, nightOf(G.id).tip) : !fly && G.k === 1 ? tipOnce('used', LINE.used) : !fly && G.k === 2 ? tipOnce('talk', LINE.talk) : ''}
      <div class="rws" style="--n:${n}">${who.map((_, i) => `<div class="rw" style="--c:${RABBITS[i]}"><b>${nm(i)}</b>${[1, 2, 3, 4, 5].map(v => `<button data-a="hop" data-now data-fast data-i="${i * 10 + v}" class="${mine(i, v) ? 'on' : ''}"${usable(i, v) ? '' : ' disabled'} aria-label="${v}">${v}</button>`).join('')}${score(i, fly, grab)}</div>`).join('')}</div>
      ${fly ? `<button class="go push wait" style="--g:${grab.toFixed(2)}" data-a="${last5 ? 'done' : 'next'}">${last5 ? BTN.end : BTN.next}</button>` :      // 별이 닿을 때 나온다(날아오르는 동안 마구 눌러도 안 넘어간다)
         last5 ? btn('jump', BTN.last, { c: 'go push' }) : btn('jump', BTN.jump, { c: 'go push', off: G.hop.includes(0) })}`;
  },
  end() {
    const p = G.picker ?? 0, gn = giftNow(), cell = (h, i) => h.bonk.includes(i) ? 'bo' : h.who === i ? h.v < 0 ? 'hit' : 'won' : h.baby === i ? 'bab' : '';
    return `<div class="top"><span>${nightOf(G.id).pic} ${nightOf(G.id).name}</span><button data-a="help">도움</button></div>
      <div class="champ">${G.top.map(i => `<div class="rb" style="--c:${RABBITS[i]}">${rabbitSvg(RABBITS[i], G.top.length > 1 ? 2 : 3)}</div>`).join('')}</div>
      <h1 class="win-head${G.top.length === 1 && who[G.top[0]].length > 4 ? ' long' : ''}">${G.top.length > 1 ? END.tie : esc(F(END.win, { 이름: who[G.top[0]], n: G.pts[G.top[0]] }))}</h1>${stamp(MEDALS[G.med])}
      <p class="sub">${END.sheet}</p><div class="sh"><i></i>${G.hist.map(h => `<i class="${h.v < 0 ? 'rk' : ''}">${h.v < 0 ? '' : '★'}${h.v}</i>`).join('')}<i></i>${who.map((_, i) => `<b style="color:${RABBITS[i]}">${nm(i)}</b>${G.hist.map(h => `<u class="${cell(h, i)}">${h.hop[i]}</u>`).join('')}<em>${G.pts[i]}</em>`).join('')}</div>
      ${who.map((_, i) => G.top.includes(i) ? '' : (([t, n]) => `<p class="tl">${esc(F(t, { 이름: who[i], n }))}</p>`)(tale(G.hist, i))).join('')}${(G.gift || []).map((n, i) => n ? `<p class="sub">${esc(F(GIFT.fact, { 이름: who[i], n }))}</p>` : '').join('')}<p class="sub">${esc(F(END.pick, { 이름: who[p] }) + (gn[p] ? F(GIFT.pick, { n: gn[p] }) : ''))}</p>${btn('again', BTN.again, { c: 'go push' })}${btn('other', BTN.other, { c: 'alt' })}`;
  },
};
// 점수 칸: 날아오르는 동안은 옛 점수를 보여 주다가 별이 닿을 때 새 점수가 튄다
function score(i, fly, grab) {
  const now = G.pts[i], gain = fly && G.gain ? G.gain[i] : 0;
  return gain ? `<em class="sc" style="--g:${(grab + .55).toFixed(2)}"><s class="o">★${now - gain}</s><s class="n${gain < 0 ? ' neg' : ''}">★${now}</s></em>` : `<em class="${now < 0 ? 'neg' : ''}">★${now}</em>`;
}
const A = {
  // 수 단추는 누르는 순간 듣고(data-now) 잇달아 눌러도 버리지 않는다(data-fast): 저마다 제 수를 한꺼번에 누른다
  hop(v) { const i = v / 10 | 0, x = v % 10; G.hop[i] = G.hop[i] === x ? 0 : x; go('play'); },      // 같은 수를 다시 누르면 취소, 다른 수를 누르면 바뀐다
  jump() { if (G.k === 4) G.hop = G.left.map(l => l[0]); jumpAll(); },
  next() { go('play', { k: G.k + 1, hop: who.map(() => 0), ph: 'pick', msg: '', extra: '', snap: null, gain: null }); },
  undo() { const z = G.snap; if (!z) return; G.hist.pop(); go('play', { pts: z.pts, left: z.left, pile: z.pile, ph: 'pick', msg: '', extra: '', snap: null, gain: null }); },      // 수는 그대로 두고 틀린 것만 고친다
  done: finale, again: () => begin(G.ch), other() { finish(); BASE.home(); },
};
// 첫 화면: 토끼를 누르면 폴짝. 둘이 0.35초 안에 같이 누르면 공중에서 쿵
function toyOn(el) {
  const t = [0, 0], rb = [...el.querySelectorAll('.rb')], bk = el.querySelector('.bk');
  el.onpointerdown = e => {
    const r = e.target.closest('.rb'); if (!r) return; const k = +r.dataset.k; t[k] = performance.now(); const hit = Math.abs(t[0] - t[1]) < 350;
    for (const j of hit ? [0, 1] : [k]) { rb[j].innerHTML = rabbitSvg(RABBITS[j], hit ? 2 : 1); rb[j].classList.remove('up', 'hitup'); void rb[j].offsetWidth; rb[j].classList.add(hit ? 'hitup' : 'up'); rb[j].onanimationend = () => { rb[j].classList.remove('up', 'hitup'); rb[j].innerHTML = rabbitSvg(RABBITS[j]); bk.hidden = true; }; }
    bk.hidden = !hit; bk.classList.remove('pop'); void bk.offsetWidth; bk.classList.add('pop');
  };
}
boot();
