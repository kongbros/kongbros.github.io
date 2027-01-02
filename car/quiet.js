// 조용한 자리 게임(GAME.quiet)만 쓰는 부분. build.py가 common.js 다음, game.js 앞에 붙인다. 안내는 docs/quiet-api.md.
// 사람: roster = [{n, on}]은 이름표 전체, who는 오늘 켜진 이름만(2-5). 둘은 늘 syncWho()로 함께 저장한다.
let roster = [], fold = false;
const ROSTER_MAX = 8, NAMES_MORE = ['첫째', '둘째', '셋째', '넷째', '엄마', '아빠', '이모', '삼촌'];
const minWho = () => GAME.min ?? 2;
const crewNow = () => ({ all: [...who], seat: seatNow() });            // 판을 시작할 때 G에 펼쳐 넣는다: G = { ...crewNow(), … }

function syncWho() {
  who = roster.filter(p => p.on).map(p => p.n); const w = load('with', {}); w[who.length] = [...who];
  save('all', roster); save('who', who); save('with', w);
}
function quietAdd() {
  if (roster.length >= ROSTER_MAX) return;
  roster.push({ n: NAMES_MORE.find(n => !roster.some(p => p.n === n)) || `손님${roster.length + 1}`, on: who.length < 4 }); syncWho(); render();
}
function quietDrop(i) { if (roster.length < 2) return; roster.splice(i, 1); syncWho(); render(); }
function initQuiet() {
  roster = load('all', null);
  if (!Array.isArray(roster) || !roster.length) roster = who.map(n => ({ n, on: true }));      // 옛 게임이 적어 둔 who를 이어받는다
  if (['car.who', KEY + 'who'].some(k => localStorage.getItem(k) != null)) for (const n of who) if (!roster.some(p => p.n === n)) roster.push({ n, on: true });   // 다른 게임에서 적은 이름
  const hub = load('n', 0), want = hub && Math.min(4, Math.max(1, place() === 'car' ? hub - 1 : hub)), tag = place() + hub;   // 보드게임방에서 고른 수. 같은 선택은 한 번만 맞춘다
  if (want && load('fit', '') !== tag && roster.filter(p => p.on).length !== want) {
    const last = (load('with', {})[want] || []).filter(n => roster.some(p => p.n === n));
    if (last.length === want) roster.forEach(p => { p.on = last.includes(p.n); });
    else { roster.forEach(p => { p.on = false; }); while (roster.length < want) roster.push({ n: NAMES_MORE.find(n => !roster.some(p => p.n === n)) || `손님${roster.length + 1}`, on: false }); roster.slice(-want).forEach(p => { p.on = true; }); }
  }
  save('fit', tag); syncWho();
}
function quietCrew() {
  if (who.length < minWho()) { note = `${minWho()}명은 있어야 해요. 이름표를 눌러 켜요.`; render(); scrollTo(0, 0); return false; }
  const used = [...(GAME.taken || [])]; for (const p of roster) { const n = p.n.trim() || '손님'; let m = n, k = 2; while (used.includes(m)) m = n + k++; used.push(m); p.n = m; }
  syncWho(); return true;
}
function mounted() { if (home) { const el = document.getElementById('toy'); if (el) GAME.toyOn?.(el); } else if (over == null) GAME.mount?.(G.at, app); }

// ---- 시간이 드는 공통(common.js는 저절로 넘어가는 코드가 없어야 해서 여기 둔다)
// 1/60초 고정 걸음. 밀린 걸음은 한 장에 여섯까지만 따라잡는다. step이 false를 돌려주거나 화면이 가려지면 멈춘다. 멈추는 함수를 돌려준다.
// 화면을 다시 그리면(render) 모든 걸음이 멈추니, 돌릴 것은 GAME.mount·toyOn에서 시작한다
const loops = new Set(), running = () => loops.size;
function play(step) {
  const DT = 1000 / 60; let acc = 0, t0 = performance.now(), id = 0;
  const stop = () => { cancelAnimationFrame(id); loops.delete(stop); };
  const tick = t => {
    acc += Math.max(0, t - t0); t0 = t; let k = 0;
    while (acc >= DT && k < 6) { acc -= DT; k++; if (step() === false) return stop(); }
    if (acc >= DT) acc = 0; if (document.hidden) return stop(); id = requestAnimationFrame(tick);
  };
  loops.add(stop); id = requestAnimationFrame(tick); return stop;
}
const halt = () => [...loops].forEach(stop => stop());

// [폰이 정해 줘]: #picked에 이름이 0.8초 돌다 멈춘다. 직전에 뽑힌 사람은 몫을 반으로. 뽑힌 이름을 바로 돌려준다
function pickName() {
  const names = [...who], was = load('picked', ''), w = names.map(n => n === was ? 1 : 2); let r = rnd(w.reduce((a, b) => a + b)), at = 0;
  while (r >= w[at]) r -= w[at++];
  save('picked', names[at]); const el = document.getElementById('picked');
  if (el) { let k = 0; el.classList.remove('done'); const t = setInterval(() => { el.textContent = names[k++ % names.length]; }, 90); setTimeout(() => { clearInterval(t); el.textContent = names[at]; el.classList.add('done'); }, 800); }
  return names[at];
}

// ---- 첫 화면과 도움(2-5)
function quietHome() {
  const num = i => /^(아무 밤|섞어 공연|아무 용|아무거나)$/.test(GAME.chapters[i].name) ? '' : `${i + 1}번 · `;   // 다 본 뒤의 덤에는 번호를 안 붙인다
  const left = GAME.chapters.findIndex((_, i) => prog[i] == null), next = left < 0 ? GAME.again ?? 0 : left, ch = GAME.chapters[next], u = GAME.chUnit || '장', n = who.length, aisle = seatNow() === 'aisle';
  const [front, back] = sides(0), names = s => s.map(i => esc(who[i])).join(' · ');
  return `<a class="hub" href="../car/">‹ 보드게임방</a>${GAME.toy ? `<div id="toy" class="toy">${GAME.toy()}</div>` : ''}<h1>${GAME.title}</h1><p class="tagline">${TAG}</p><p class="soft small" id="off">${offline}</p>
    ${note ? `<p class="note">${esc(note)}</p>` : ''}${G ? btn('resume', '이어서 하기') : ''}${btn('begin', next || left < 0 ? `${num(next)}${ch.name}` : '시작', { i: next, c: G ? 'alt' : 'go' })}
    <h2>오늘 할 사람 <small>${n}명</small></h2><div class="tagrow">${roster.map((p, i) => `<button class="nmtag${p.on ? ' on' : ''}" data-a="tag" data-i="${i}" aria-pressed="${p.on}">${esc(p.n)}</button>`).join('')}</div>
    ${n > 2 ? `<h2>자리</h2><div class="row seg">${btn('seat', '나란히', { i: 0, c: 'alt' + (aisle ? '' : ' on') })}${btn('seat', '통로 사이', { i: 1, c: 'alt' + (aisle ? ' on' : '') })}</div>` : ''}
    ${aisle && n > 2 ? `<div class="seatmap"><span>${names(front)}</span><i>통로</i><span>${names(back)}</span></div>${btn('swap', '자리 바꾸기', { c: 'alt' })}` : ''}
    <details class="fold"${fold ? ' open' : ''}><summary>이름 고치기·더하기</summary><div class="roster">${roster.map((p, i) => `<div><input data-i="${i}" value="${esc(p.n)}" maxlength="8" aria-label="${i + 1}번째 이름">${roster.length > 1 ? `<button data-a="drop" data-i="${i}" aria-label="${esc(p.n)} 빼기">−</button>` : ''}</div>`).join('')}</div>${roster.length < ROSTER_MAX ? btn('add', '한 명 더', { c: 'alt' }) : ''}</details>
    ${HOW.length ? `<details class="chs"><summary>하는 법 보기</summary><ol>${HOW.map(t => `<li>${t}</li>`).join('')}</ol></details>` : ''}
    <details class="chs"><summary>${GAME.pickWord || '이야기'} 고르기</summary>${GAME.chapters.map((c, i) => `<button class="alt" data-a="begin" data-i="${i}">${c.pic} ${num(i)}${c.name}${prog[i] == null ? '' : ` <small>${GAME.medals[prog[i]]}</small>`}</button>`).join('')}</details>${GAME.foot ? GAME.foot() : ''}`;
}
function quietHelp() {
  return `<div class="top"><span>도움</span></div><h2>무엇을 도와드릴까요?</h2>${hasSecret() ? btn('who', '내 비밀 다시 보기', { c: 'alt' }) : ''}${canRedo() ? btn('redo', `이 ${GAME.unit} 새로 하기`, { c: 'alt' }) + '<p class="soft small">비밀을 들켰을 때 눌러요. 점수는 그대로예요.</p>' : ''}
    ${GAME.help?.() || ''}${btn('pick', '폰이 정해 줘', { c: 'alt', fast: 1 })}<div class="picked" id="picked" role="status"></div>${btn('dim', `화면 더 어둡게 · ${load('dim', false) ? '켜짐' : '꺼짐'}`, { c: 'alt' })}${btn('home', '그만하기, 나중에 이어서', { c: 'alt' })}${btn('back', '돌아가기', { c: 'go push' })}`;
}
Object.assign(BASE, {
  tag(i) {
    const p = roster[i], on = who.length;
    if (!p.on && on >= 4) note = '넷까지만 할 수 있어요.'; else if (p.on && on <= minWho()) note = `${minWho()}명은 있어야 해요.`; else { p.on = !p.on; note = ''; }
    syncWho(); render();
  },
  seat(i) { const s = load('seat', {}); s[who.length] = i ? 'aisle' : 'near'; save('seat', s); render(); },
  swap() {      // 앞뒤 짝을 돌린다. 넷은 짝이 셋 가지, 셋은 혼자 앉는 사람이 돌아간다
    const at = roster.flatMap((p, i) => p.on ? [i] : []), on = at.map(i => roster[i]), [a, b, c, d] = on;
    (on.length === 4 ? [a, c, d, b] : [b, c, a]).forEach((p, k) => { roster[at[k]] = p; }); syncWho(); render();
  },
  dim() { save('dim', !load('dim', false)); setDim(load('dim', false)); render(); },
  pick: () => pickName(),
});
app.addEventListener('input', e => { if (e.target.matches('.roster input')) { roster[+e.target.dataset.i].n = e.target.value; syncWho(); } });
app.addEventListener('toggle', e => { if (e.target.matches('.fold')) fold = e.target.open; }, true);

// ---- 넷이 같은 화면 조각. html을 돌려준다
const ruleNext = keys => keys.find(k => !seen.includes(k));                       // 아직 안 본 규칙. 보고 나면 learn([k])
const ruleScreen = (k, a = 'ruled', label = '알겠어요') => `<div class="top"><span>${GAME.title}</span><button data-a="help">도움</button></div><div class="rulebig"><small>새 규칙</small><h2>${RULES[k].name}</h2><p>${RULES[k].scr}</p></div>${btn(a, label, { c: 'go push' })}`;
const stamp = (t, bad) => `<div class="stamp${bad ? ' no' : ''}">${t}</div>`;
const prizeScreen = (list, foot, names = G.all || who) => `<h2 class="center">오늘의 상</h2><div class="prizes">${list.map((p, i) => `<div class="prize" style="--k:${i}"><small>${esc(names[i])}</small><b>${p.name}</b><p>${p.why}</p></div>`).join('')}</div>${foot}`;
const resultScreen = ({ head, big, rows = [], foot = '' }) => `<h2 class="center">${head}</h2>${big ? stamp(big) : ''}${rows.length ? `<dl class="tally">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>` : ''}${foot}`;

// ---- 처음 하는 사람을 위한 부품(review3 5-3). 글로 가르치지 않고 그 자리에서 보여 준다
const HAND = '<svg viewBox="0 0 40 52" aria-hidden="true"><path d="M14 30V8a5 5 0 0 1 10 0v15l9 3q5 2 4 8l-2 10q-1 6-7 6H19q-4 0-7-4L4 33q-2-4 1-6 3-1 6 2z" fill="#fff" stroke="#1d2233" stroke-width="2.500" stroke-linejoin="round"/></svg>';
// 손가락 본보기. box(position:relative인 요소) 안에서 from→to를 되풀이한다. moves = [[[x%,y%],[x%,y%]], …] 한 번에 여럿도 된다. 같은 자리면 꾹 누르는 모양.
// box에 손을 대면 사라지고 6초 동안 아무것도 안 하면 다시 나온다. 다시 그리면 저절로 없어진다
function handShow(box, moves, { again = true } = {}) {      // again:false면 한 번 대고 나면 다시 안 나온다
  const on = () => { if (!box.isConnected || box.querySelector('.hand-show')) return; for (const [a, b] of moves) { const s = a[0] === b[0] && a[1] === b[1], el = document.createElement('i'); el.className = 'hand-show' + (s ? ' press' : ''); el.style.cssText = `--ax:${a[0]}%;--ay:${a[1]}%;--bx:${b[0]}%;--by:${b[1]}%`; el.innerHTML = HAND; box.append(el); } };
  const off = () => box.querySelectorAll('.hand-show').forEach(e => e.remove()); let t;
  box.addEventListener('pointerdown', () => { off(); clearTimeout(t); }, true); for (const e of ['pointerup', 'pointercancel']) box.addEventListener(e, () => { clearTimeout(t); if (again) t = setTimeout(on, 6000); }, true);
  on(); return () => { clearTimeout(t); off(); };
}
// 놀이 화면 맨 위의 한 줄 목표, 점수 점(●●○○), 처음 한 번만 뜨는 한 줄 말풍선(누르면 닫히고 seen에 적힌다)
const goalLine = t => `<p class="goal-line">${t}</p>`;
const dotRow = (now, goal, pic = '') => `<span class="dot-row" role="img" aria-label="${now} / ${goal}">${pic}${Array.from({ length: Math.max(goal, now) }, (_, i) => `<i class="${i < now ? 'on' : ''}${i >= goal ? ' more' : ''}"></i>`).join('')}</span>`;
const tipOnce = (key, t) => seen.includes('tip.' + key) ? '' : `<button class="tip-once" data-a="tipok" data-tip="${key}"><span>${t}</span><b>알겠어요</b></button>`;
app.addEventListener('click', e => { const b = e.target.closest('.tip-once'); if (b) { e.stopPropagation(); learn(['tip.' + b.dataset.tip]); b.remove(); } }, true);
// 몰래 보기 칸: 아래를 누르면 위에 비밀이 뜬다(손가락이 글을 가리지 않는다). who: “첫째”. html(): 비밀. 떼면 DOM에서 지운다
const peekPad = (who, id = 'pad') => `<div class="peek-pad" id="${id}"><div class="peek-see"><b>${esc(who)}만 봐요</b></div><button class="peek-hold"><i>${HAND}</i>꾹 누르고 몰래 봐요</button></div>`;
function peekOn(html, seenIt, id = 'pad') {
  const pad = document.getElementById(id), see = pad.querySelector('.peek-see'), shut = see.innerHTML;
  return hold(pad.querySelector('.peek-hold'), { open() { pad.classList.add('on'); see.innerHTML = html(); }, shut() { pad.classList.remove('on'); see.innerHTML = shut; }, seen: seenIt });
}
// 끝 화면의 머리와 단추. 이기면 [다음 이야기], 지면 [한 번 더]가 크다
const winHead = (won, less = '') => `<h1 class="win-head${won ? '' : ' no'}">${won ? '성공!' : '아쉬워요!'}</h1>${!won && less ? `<p class="center">${less}</p>` : ''}`;
const endBtns = (won, next, again, nextText = '다음 이야기', againText = '한 번 더') => won ? btn(next, nextText, { c: 'go push' }) + btn(again, againText, { c: 'alt' }) : btn(again, againText, { c: 'go push' }) + btn(next, nextText, { c: 'alt' });
