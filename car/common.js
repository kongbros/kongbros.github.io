// 차 안 게임의 공통 뼈대. data.js(KEY, SAFE, HOW, RULES …) 다음, game.js 앞에 붙는다.
// 운전자는 어느 단계에서도 화면을 보거나 누르지 않는다. 시간 제한도, 저절로 넘어가는 화면도 두지 않는다.
//
// 게임(game.js)이 주어야 하는 것
//   GAME  { title, art, start:'이야기 시작' 앞말, unit:'줄'|'판', chapters:[{pic,name,go}], medals:[도장 셋], taken:[게임이 쓰는 이름], foot() }
//   V     화면: { [G.at]: () => html }          A  단추: { [data-a]: i => … }
//   secret(i)  i번째 사람의 비밀 HTML(꾹 누르는 동안만 DOM에 들어간다)     SHUT  가려진 모습
//   begin(ch)  ch번째 장을 새로 시작(G를 만들고 go)       redo()  지금 줄(판)을 새 비밀로 다시. 이름이 바뀐 뒤 이어서 할 때도 부른다(G.who는 이미 새 이름)
//   canRedo()  새로 하기를 해도 되는 화면인가       hasSecret()  다시 볼 비밀이 있는 화면인가     ruleText()  지금 줄의 규칙(읽어 주기용)
// 끝나면 boot()을 부른다.
// 새 게임(GAME.quiet: 조용한 자리 게임)이면 아래가 더해진다. 안내는 docs/quiet-api.md, 쓰는 것은 quiet.js.
//   GAME  { quiet:1, min:(처음 켤 수 있는 최소 인원, 기본 2), toy()?:첫 화면 장난감 HTML, toyOn(el)?:그린 뒤 부른다, mount(at)?:게임 화면을 그릴 때마다 부른다, sleepy()?:참이면 화면을 안 끈다, sameCrew(G)?:참이면 사람이 바뀌어도 이어 한다 }
//   G.all = 시작할 때의 사람들, G.seat = 시작할 때의 자리(crewNow()가 준다). 둘 중 하나가 바뀐 채 이으면 redo()를 부른다
const app = document.getElementById('app');
const SHARED = ['who', 'all', 'with', 'n', 'place', 'seat', 'dim'];   // 게임들이 함께 쓰는 저장 열쇠. 나머지는 게임마다 KEY를 붙인다
let Q = false;                                              // GAME.quiet. boot()이 켠다
const slot = k => SHARED.includes(k) ? 'car.' + k : KEY + k;
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(slot(k)) ?? localStorage.getItem(KEY + k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(slot(k), JSON.stringify(v)); } catch {} };
const rnd = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
const mixUp = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const jong = s => { if (/[013678]$/.test(s)) return true; const c = s.charCodeAt(s.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 > 0; };
const josa = (s, a, b) => s + (jong(s) ? a : b);           // josa('엄마', '이', '가')
// 다 나올 때까지 같은 것이 다시 나오지 않는 뽑기. 목록 길이가 바뀐 새 판에서는 다시 섞는다. ok(번호)를 주면 맞는 것 가운데 하나
function draw(name, n, ok = () => true) {
  let d = load('deck.' + name, {}); if (d.n !== n || !d.left) d = { n, left: [] };
  let at = d.left.findLastIndex(ok); if (at < 0) { d.left = [...mixUp([...Array(n).keys()].filter(x => !d.left.includes(x))), ...d.left]; at = d.left.findLastIndex(ok); }
  if (at < 0) throw Error('뽑을 것이 없다: ' + name);
  const [v] = d.left.splice(at, 1); save('deck.' + name, d); return v;
}
const pool = (name, list) => list[draw(name, list.length)];
// '{이름}', '{이름은}'처럼 빈자리를 채운다. 조사는 받침을 보고 고른다
const JOSA = { 은: ['은', '는'], 는: ['은', '는'], 이: ['이', '가'], 가: ['이', '가'], 을: ['을', '를'], 를: ['을', '를'], 과: ['과', '와'], 와: ['과', '와'] };
const fill = (s, o) => s.replace(/\{([^{}]+)\}/g, (all, k) => k in o ? o[k] : JOSA[k.at(-1)] && k.slice(0, -1) in o ? josa(String(o[k.slice(0, -1)]), ...JOSA[k.at(-1)]) : all);

let who = load('who', ['엄마', '첫째', '둘째']), sound = load('sound', true), seen = load('seen', []), prog = load('prog', {}), G = load('game', null);
let home = true, offline = '', note = '', over = null;    // over: 도움 창. null | 'help' | 'who' | 0부터의 사람 번호

const korean = () => { try { return (speechSynthesis.getVoices() || []).filter(v => /^ko/i.test(v.lang)); } catch { return []; } };
const place = () => { const v = load('place', Q ? 'air' : 'car'); return ['car', 'air', 'room'].includes(v) ? v : Q ? 'air' : 'car'; };   // 어디서 하나
const hushed = () => Q || place() === 'air';                // 소리 없이 눈으로만
const mute = () => !sound || !korean().length;             // 폰이 못 읽어 주니 사람이 읽어야 한다
if (window.speechSynthesis) speechSynthesis.addEventListener?.('voiceschanged', () => document.body.classList.toggle('mute', mute()));
function say(t) {
  if (hushed() || !sound || !window.speechSynthesis) return;
  try { speechSynthesis.cancel(); const vs = korean(), voice = vs.find(v => /yuna|유나|sora|heami|sunhi|female/i.test(v.name)) || vs[0] || null;
  for (const part of t.match(/[^.!?…]+[.!?…”"]*/g) || []) { if (!part.trim()) continue; const u = new SpeechSynthesisUtterance(part.trim()); u.lang = 'ko-KR'; u.rate = 0.95; u.voice = voice; speechSynthesis.speak(u); } } catch {}   // 못 읽어도 게임은 이어진다
}
const hush = () => { try { window.speechSynthesis && speechSynthesis.cancel(); } catch {} };
let lock; const awake = () => { if (navigator.wakeLock && !home && !(Q && GAME.sleepy?.())) navigator.wakeLock.request('screen').then(l => { lock = l; }).catch(() => {}); };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { awake(); render(); } else { hush(); if (document.getElementById('peek')) render(); } });   // 꾹 누른 채 앱을 바꾸면 비밀을 치운다

// ---- 화면 조각
const btn = (a, t, o = {}) => `<button class="${o.c || 'go'}" data-a="${a}"${o.i == null ? '' : ` data-i="${o.i}"`}${o.off ? ' disabled' : ''}${o.fast ? ' data-fast' : ''}${o.now ? ' data-now' : ''}${o.id ? ` id="${o.id}"` : ''}>${t}</button>`;
// 말풍선: 폰이 읽는 글과 같다(G.talk). 다시 읽기가 붙어 있다. 목소리가 없으면 읽어 달라는 안내가 나온다
const bubble = () => !G.talk ? '' : hushed() ? `<div class="bubble"><p>${esc(G.talk)}</p></div>` : `<div class="bubble"><span class="readme">소리 내어 읽어 주세요</span><p>${esc(G.talk)}</p><button class="again" data-a="read">🔊 다시 읽기</button></div>`;
const top_ = (t, mid = '') => `<div class="top"><span>${t}</span>${mid}<button data-a="help">도움</button></div>`;
const peekBox = () => `<button class="peek" id="peek" aria-label="꾹 누르면 비밀이 보여요"></button>`;

function homeView() {
  if (Q) return quietHome();
  const next = Math.max(0, GAME.chapters.findIndex((_, i) => prog[i] == null && !GAME.skip?.(i))), ch = GAME.chapters[next];
  return `<a class="hub" href="../car/">‹ 보드게임방</a>${GAME.art}<h1>${GAME.title}</h1><p class="soft small" id="off">${offline}</p><p class="drive">${SAFE}</p>
    ${note ? `<p class="note">${esc(note)}</p>` : ''}${G ? btn('resume', '이어서 하기') : ''}${btn('begin', `${next + 1}${GAME.chUnit || '장'} ${ch.name}`, { i: next, c: G ? 'alt' : 'go' })}
    <h2>같이 탄 사람</h2><p class="soft small">운전자는 빼고 두 명부터 네 명까지예요.</p>
    <div class="names">${who.map((n, i) => `<div><input data-i="${i}" value="${esc(n)}" maxlength="8" aria-label="${i + 1}번째 사람 이름">${who.length > 1 ? `<button data-a="drop" data-i="${i}" aria-label="${esc(n)} 빼기">−</button>` : ''}</div>`).join('')}</div>
    <div class="row">${who.length < 4 ? btn('add', '한 명 더', { c: 'alt' }) : ''}${btn('sound', `읽어 주기 ${sound ? '켜짐' : '꺼짐'}`, { c: 'alt' })}</div>
    <h2>하는 법</h2><ol>${HOW.map(t => `<li>${t}</li>`).join('')}</ol>${btn('rules', '하는 법 들려주기', { c: 'alt' })}
    <details class="chs"><summary>이야기 고르기</summary>${GAME.chapters.map((c, i) => `<button class="alt" data-a="begin" data-i="${i}">${c.pic} ${i + 1}${GAME.chUnit || '장'} ${c.name}${prog[i] == null ? '' : ` <small>${GAME.medals[prog[i]]}</small>`}</button>`).join('')}</details>${GAME.foot ? GAME.foot() : ''}`;
}
function helpView() {
  if (Q && over === 'help') return quietHelp();
  if (typeof over === 'number') return `<div class="top"><span>다시 보기</span></div><h2>${esc(G.who[over])}만 봐요</h2>${peekBox()}<button id="next" hidden></button>${btn('back', '다 봤어요')}`;
  if (over === 'who') return `<div class="top"><span>다시 보기</span></div><h2>누가 볼까요?</h2><div class="pick">${G.who.map((n, i) => btn('again', esc(n), { c: 'alt', i })).join('')}</div>${btn('back', '돌아가기', { c: 'go push' })}`;
  return `<div class="top"><span>도움</span></div><h2>무엇을 도와드릴까요?</h2>${hasSecret() ? btn('who', '내 비밀 다시 보기', { c: 'alt' }) : ''}${canRedo() ? btn('redo', `이 ${GAME.unit} 새로 하기`, { c: 'alt' }) + '<p class="soft small">비밀을 말해 버렸거나 너무 어려울 때 눌러요. 점수는 그대로예요.</p>' : ''}${ruleText() ? btn('rule', '규칙 다시 듣기', { c: 'alt' }) : ''}${btn('sound', `읽어 주기 ${sound ? '켜짐' : '꺼짐'}`, { c: 'alt' })}${btn('home', '그만하기, 나중에 이어서', { c: 'alt' })}${over === 'rule' ? `<p class="note">${esc(ruleText())}</p>` : ''}${btn('back', '돌아가기', { c: 'go push' })}`;
}

// ---- 조용한 자리 공통(2-7). 새 게임이 쓴다. 기존 두 게임은 place()·dim·say만 건드린다
const setDim = on => document.documentElement.classList.toggle('dim', !!on);
const darken = pct => document.head.append(Object.assign(document.createElement('style'), { textContent: `html.dim::after{content:'';position:fixed;inset:0;z-index:99;background:#000;opacity:${pct / 100};pointer-events:none}` }));
const seatNow = (n = who.length) => load('seat', {})[n] || (n > 2 && place() === 'air' ? 'aisle' : 'near');   // 'near' 나란히 | 'aisle' 통로 사이
// 2-1 표대로 [[번호…],[번호…]]. r은 돌려 가며 셀 번호(막·접시·칠판 수·판 수). 번호는 who 안의 자리다
function sides(r = 0) {
  const n = who.length, aisle = seatNow() === 'aisle';
  if (n < 2) return [[0], [0]];
  if (n === 2) return [[0], [1]];
  if (n === 3) { const s = aisle ? 0 : r % 3; return [[s], [0, 1, 2].filter(i => i !== s)]; }
  return [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]][aisle ? 0 : r % 3];
}
const team = side => { const [a, b, ...rest] = side.map(i => who[i]); return b == null ? a : rest.length ? [a, b, ...rest].join(', ') : josa(a, '과', '와') + ' ' + b; };   // “첫째와 둘째”
const first = () => { const v = 1 - load('first', 1); save('first', v); return v; };     // 0, 1, 0, 1 … 판마다 먼저 할 편
const handTo = side => seatNow() === 'aisle' ? `<p class="hand">${esc(team(side))}에게 천천히 건네요. 통로가 비었는지 먼저 봐요.</p>` : '';

// 손가락 둘까지 다룬다. cb: down·move·up({i: 0|1 손가락 번호, id, x, y, e, cancel}). x·y는 요소의 논리 좌표(svg면 viewBox, 아니면 CSS 크기), x는 요소 안으로 묶는다
const touching = new Set();                                 // 지금 손가락이 닿은 pointers들. 화면이 가려지면 모두 뗀다
function pointers(el, cb = {}, max = 2) {
  const live = new Map(); el.style.touchAction = 'none';
  const at = e => { const r = el.getBoundingClientRect(), vb = el.viewBox?.baseVal, w = vb?.width || el.clientWidth || r.width, h = vb?.height || el.clientHeight || r.height;
    return { x: (vb?.x || 0) + Math.min(w, Math.max(0, (e.clientX - r.left) * w / (r.width || 1))), y: (vb?.y || 0) + (e.clientY - r.top) * h / (r.height || 1) }; };
  const end = (e, cancel) => { const a = live.get(e.pointerId); if (!a) return; live.delete(e.pointerId); if (!live.size) touching.delete(all); cb.up?.({ i: a.i, id: e.pointerId, ...at(e), e, cancel }); };
  const all = () => { for (const [id, a] of [...live]) end({ pointerId: id, clientX: a.cx, clientY: a.cy }, true); };
  el.addEventListener('pointerdown', e => {
    if (live.size >= max || e.clientX < 20 || e.clientX > innerWidth - 20) return;     // 셋째 손가락과 화면 가장자리(뒤로 가기 손짓)는 버린다
    e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch {}
    const i = [...Array(max).keys()].find(k => ![...live.values()].some(a => a.i === k)); live.set(e.pointerId, { i, cx: e.clientX, cy: e.clientY }); touching.add(all);
    if (cb.down?.({ i, id: e.pointerId, ...at(e), e }) === false) { live.delete(e.pointerId); if (!live.size) touching.delete(all); }   // false를 돌려주면 이 손가락은 세지 않는다
  });
  el.addEventListener('pointermove', e => { const a = live.get(e.pointerId); if (a) { a.cx = e.clientX; a.cy = e.clientY; cb.move?.({ i: a.i, id: e.pointerId, ...at(e), e }); } });
  el.addEventListener('pointerup', e => end(e, false));
  el.addEventListener('pointercancel', all); el.addEventListener('lostpointercapture', e => end(e, true));
  return { count: () => live.size, release: all };
}
const letGo = () => { for (const f of [...touching]) { f(); touching.delete(f); } };
addEventListener('blur', letGo); document.addEventListener('visibilitychange', () => document.hidden && letGo());

// 꾹 누르기를 어느 요소에서든. open·shut은 누르는 동안과 뗄 때, seen은 한 번 보고 떼었을 때
function holdEl(el, o = {}) {
  let on = 0; const open = () => { if (!on) { on = 1; o.open?.(); } }, shut = () => { if (on) { on = 0; o.shut?.(); o.seen?.(); } };
  el.style.touchAction = 'none'; el.onpointerdown = e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch {} open(); };
  el.onpointerup = el.onpointercancel = el.onlostpointercapture = shut;
  el.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) open(); } }; el.onkeyup = el.onblur = shut;
  return shut;
}

// 상: 사람마다 하나, 겹치지 않게. stats[사람][stat]. 단위가 달라 비율 (1등+1)/(2등+1)이 큰 상부터 준다. SMALL은 작은 쪽이 임자.
// 모두 0인 값으로는 주지 않고, 그 사람이 지난번에 받은 상은 뒤로 미룬다. 남은 사람은 제 순위가 높은 남은 상을 받는다. [{stat, name, why(채움), n}]를 돌려준다
const SMALL = ['still', 'short', 'calm'];
function prizes(list, stats) {
  const past = load('prize', {}), v = (p, s) => stats[p][s.stat] ?? 0, low = s => SMALL.includes(s.stat), P = stats.map((_, i) => i);
  const rank = (p, s) => P.filter(q => low(s) ? v(q, s) < v(p, s) : v(q, s) > v(p, s)).length;
  const live = list.filter(s => P.some(p => v(p, s) > 0));
  const cand = live.flatMap(s => P.filter(p => rank(p, s) === 0).slice(0, 1).map(p => {
    const o = P.filter(q => q !== p).map(q => v(q, s)), b = o.length ? (low(s) ? Math.min(...o) : Math.max(...o)) : 0;
    return { s, p, ratio: low(s) ? (b + 1) / (v(p, s) + 1) : (v(p, s) + 1) / (b + 1), late: past[who[p]] === s.stat };
  })).sort((a, b) => a.late - b.late || b.ratio - a.ratio);
  const got = [], used = new Set();
  for (const c of cand) if (!got[c.p] && !used.has(c.s)) { got[c.p] = c.s; used.add(c.s); }
  const share = (p, s) => low(s) ? 1 / (v(p, s) + 1) : v(p, s);
  for (const p of P) if (!got[p]) {       // 남은 사람: 남은 상 가운데 제 순위가 가장 높고, 같으면 제 몫이 큰 것
    const left = [live, list].map(l => l.filter(s => !used.has(s))).find(l => l.length) || list, s = left.sort((a, b) => rank(p, a) - rank(p, b) || share(p, b) - share(p, a))[0];
    got[p] = s; used.add(s);
  }
  save('prize', Object.fromEntries(got.map((s, p) => [who[p], s.stat])));
  return got.map((s, p) => { const n = Math.round(v(p, s)); return { stat: s.stat, name: s.name, why: fill(s.why, { n }), n }; });
}

// ---- 흐름
function render() {
  if (Q) halt();
  document.body.classList.toggle('mute', mute()); document.body.dataset.at = home ? 'home' : over != null ? 'help' : G.at;
  app.innerHTML = home ? homeView() : over != null ? helpView() : V[G.at]();
  if (document.getElementById('peek')) hold(typeof over === 'number' ? over : null);
  if (Q) mounted();
}
// 다음 화면으로. talk을 주면 말풍선에 넣고 읽는다. 주지 않으면 말풍선을 비운다(같은 화면에서 이어 둘 때는 G.talk을 넘긴다)
function go(at, o = {}, talk = '', quiet = false) { hush(); over = null; Object.assign(G, o, { at, talk }); save('game', G); render(); scrollTo(0, 0); if (talk && !quiet) say(talk); }
function toHome() { home = true; over = null; hush(); if (lock) lock.release().catch(() => {}); lock = null; render(); scrollTo(0, 0); }
function enter() { home = false; note = ''; if (history.state !== 'play') history.pushState('play', ''); awake(); }
function finish() { G = null; save('game', null); }        // 상을 준 뒤에만
function learn(names) { seen = [...new Set([...seen, ...names])]; save('seen', seen); }
function medal(ch, k) { if (prog[ch] == null || k < prog[ch]) { prog[ch] = k; save('prog', prog); } }   // 0이 가장 좋은 도장
// 빈 이름과 겹친 이름을 고친다. 두 명이 안 되면 false
function crew() {
  if (Q) return quietCrew();
  if (who.length < 2) { note = '둘은 있어야 해요. 깨면 이어서 해요.'; render(); scrollTo(0, 0); return false; }
  const used = [...(GAME.taken || [])]; who = who.map((n, i) => { n = n.trim() || `${i + 1}번`; let m = n, k = 2; while (used.includes(m)) m = n + k++; used.push(m); return m; }); save('who', who); return true;
}

// 꾹 누르는 동안만 비밀이 보인다. 손을 떼면 DOM에서도 지운다. hold(el, {open, shut, seen}): 어느 요소에서든 쓴다. seen은 한 번 보고 뗐을 때. i를 안 주면 secret()이 지금 차례(G.i)를 쓴다
function hold(a, o) { return a instanceof Element ? holdEl(a, o) : holdSecret(a); }   // hold(el, {open, shut, seen}) 또는 옛 hold(번호)
function holdSecret(i) {
  const b = document.getElementById('peek'); let at = 0;
  const shut = () => { if (b.classList.contains('on') || !b.innerHTML) { b.className = 'peek'; b.innerHTML = SHUT; if (at) document.getElementById('next').disabled = false; } };
  const open = () => { at = 1; b.className = 'peek on'; b.innerHTML = secret(i ?? G.i); };
  b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} open(); };
  b.onpointerup = b.onpointercancel = b.onlostpointercapture = shut;
  b.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) open(); } }; b.onkeyup = b.onblur = shut;
  shut();
}
addEventListener('contextmenu', e => { if (e.target.closest('.peek')) e.preventDefault(); });

const BASE = {
  begin(i) { if (!crew()) return; enter(); begin(i); },
  resume() {
    if (!crew()) return; const same = JSON.stringify(who) === JSON.stringify(G.all || G.who) && (!Q || G.seat === seatNow()) || Q && GAME.sameCrew?.(G); enter();
    if (same) { render(); if (G.talk) say(G.talk); } else { G.who = [...who]; if (Q) Object.assign(G, crewNow()); redo(); }   // 사람이나 자리가 바뀌면 그 막부터 새 편으로
  },
  home: () => history.state === 'play' ? history.back() : toHome(),
  add() { if (Q) return quietAdd(); who.push(['첫째', '둘째', '셋째', '넷째', '엄마'].find(n => !who.includes(n)) || '손님'); save('who', who); render(); },
  drop(i) { if (Q) return quietDrop(i); who.splice(i, 1); save('who', who); render(); },
  sound() { sound = !sound; save('sound', sound); if (!sound) hush(); render(); if (sound) say('이렇게 읽어 드려요.'); },
  rules: () => say(RULES), read: () => say(G.talk),
  help() { hush(); over = 'help'; render(); scrollTo(0, 0); }, who() { over = 'who'; render(); }, again(i) { over = i; render(); },
  rule() { over = 'rule'; render(); say(ruleText()); }, back() { hush(); over = null; render(); if (G.talk) say(G.talk); }, redo() { over = null; redo(); },
};
addEventListener('pageshow', e => e.persisted && location.reload());      // 보드게임방에서 곳을 바꾸고 ‘뒤로’ 오면 옛 화면이 살아나지 않게
addEventListener('popstate', () => { if (!home) toHome(); });
// 연달아 눌려 두 단계가 한꺼번에 넘어가지 않게 0.35초 안의 두 번째 누름은 버린다(data-fast는 빼고)
let last = -1e9;
function act(b) { const now = performance.now(), fast = 'fast' in b.dataset; if (!fast && now - last < 350) return; if (!fast || !GAME.quiet) last = now; const f = !home && over == null && A[b.dataset.a] || BASE[b.dataset.a] || A[b.dataset.a]; f(+b.dataset.i); }
// data-now 단추는 누르는 순간 화면이 바뀐다. 그 손가락을 뗄 때 오는 click이 새 화면의 단추(같은 자리의 [상 받기])를 누르지 않게 삼킨다
let ghost = false;
addEventListener('pointerdown', e => { ghost = !!e.target.closest?.('[data-now]'); }, true);
addEventListener('click', e => { if (ghost && e.detail && !e.target.closest?.('[data-now]')) { e.stopPropagation(); e.preventDefault(); } ghost = false; }, true);
app.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled || ('now' in b.dataset && e.detail)) return; act(b); });   // data-now는 손으로 누르면 pointerdown에서 이미 했다
// 다른 손가락이 화면에 닿아 있으면 click이 오지 않는다. 그래도 눌러야 하는 단추는 pointerdown에 듣는다
app.addEventListener('pointerdown', e => { const b = e.button === 0 && e.target.closest('[data-now]'); if (b && !b.disabled) act(b); });
app.addEventListener('input', e => { if (e.target.matches('.names input')) { who[+e.target.dataset.i] = e.target.value; save('who', who); } });

function boot() {
  Q = !!GAME.quiet; if (Q) initQuiet(); else darken(55);
  setDim(load('dim', false));
  if (history.state === 'play') history.replaceState(null, '');
  if (G && !(G.at in V)) finish();                        // 옛 판의 저장이 새 화면에 없으면 버린다
  render();
  const tell = t => { offline = t; const o = document.getElementById('off'); if (o) o.textContent = t; };
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    tell('인터넷 없이 열 수 있게 저장하는 중...');
    navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { tell('✅ 저장 끝. 인터넷 없이도 열려요.'); navigator.serviceWorker.register('../car/sw.js', { scope: '../car/' }).catch(() => {}); }).catch(() => tell('이 폰에 저장하지 못했어요. 이 화면을 닫지 말고 쓰세요.'));
  }
}
