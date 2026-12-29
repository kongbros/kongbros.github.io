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
const app = document.getElementById('app');
const slot = k => k === 'who' ? 'car.who' : KEY + k;       // 같이 탄 사람 이름은 두 게임이 함께 쓴다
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

const korean = () => window.speechSynthesis ? (speechSynthesis.getVoices() || []).filter(v => /^ko/i.test(v.lang)) : [];
const mute = () => !sound || !korean().length;             // 폰이 못 읽어 주니 사람이 읽어야 한다
if (window.speechSynthesis) speechSynthesis.addEventListener?.('voiceschanged', () => document.body.classList.toggle('mute', mute()));
function say(t) {
  if (!sound || !window.speechSynthesis) return;
  try { speechSynthesis.cancel(); const vs = korean(), voice = vs.find(v => /yuna|유나|sora|heami|sunhi|female/i.test(v.name)) || vs[0] || null;
  for (const part of t.match(/[^.!?…]+[.!?…”"]*/g) || []) { if (!part.trim()) continue; const u = new SpeechSynthesisUtterance(part.trim()); u.lang = 'ko-KR'; u.rate = 0.95; u.voice = voice; speechSynthesis.speak(u); } } catch {}   // 못 읽어도 게임은 이어진다
}
const hush = () => { try { window.speechSynthesis && speechSynthesis.cancel(); } catch {} };
let lock; const awake = () => { if (navigator.wakeLock && !home) navigator.wakeLock.request('screen').then(l => { lock = l; }).catch(() => {}); };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { awake(); render(); } else { hush(); if (document.getElementById('peek')) render(); } });   // 꾹 누른 채 앱을 바꾸면 비밀을 치운다

// ---- 화면 조각
const btn = (a, t, o = {}) => `<button class="${o.c || 'go'}" data-a="${a}"${o.i == null ? '' : ` data-i="${o.i}"`}${o.off ? ' disabled' : ''}${o.fast ? ' data-fast' : ''}${o.id ? ` id="${o.id}"` : ''}>${t}</button>`;
// 말풍선: 폰이 읽는 글과 같다(G.talk). 다시 읽기가 붙어 있다. 목소리가 없으면 읽어 달라는 안내가 나온다
const bubble = () => G.talk ? `<div class="bubble"><span class="readme">소리 내어 읽어 주세요</span><p>${esc(G.talk)}</p><button class="again" data-a="read">🔊 다시 읽기</button></div>` : '';
const top_ = (t, mid = '') => `<div class="top"><span>${t}</span>${mid}<button data-a="help">도움</button></div>`;
const peekBox = () => `<button class="peek" id="peek" aria-label="꾹 누르면 비밀이 보여요"></button>`;

function homeView() {
  const next = Math.max(0, GAME.chapters.findIndex((_, i) => prog[i] == null)), ch = GAME.chapters[next];
  return `<a class="hub" href="../car/">‹ 보드게임방</a>${GAME.art}<h1>${GAME.title}</h1><p class="soft small" id="off">${offline}</p><p class="drive">${SAFE}</p>
    ${note ? `<p class="note">${esc(note)}</p>` : ''}${G ? btn('resume', '이어서 하기') : ''}${btn('begin', `${next + 1}${GAME.chUnit || '장'} ${ch.name}`, { i: next, c: G ? 'alt' : 'go' })}
    <h2>같이 탄 사람</h2><p class="soft small">운전자는 빼고 두 명부터 네 명까지예요.</p>
    <div class="names">${who.map((n, i) => `<div><input data-i="${i}" value="${esc(n)}" maxlength="8" aria-label="${i + 1}번째 사람 이름">${who.length > 1 ? `<button data-a="drop" data-i="${i}" aria-label="${esc(n)} 빼기">−</button>` : ''}</div>`).join('')}</div>
    <div class="row">${who.length < 4 ? btn('add', '한 명 더', { c: 'alt' }) : ''}${btn('sound', `읽어 주기 ${sound ? '켜짐' : '꺼짐'}`, { c: 'alt' })}</div>
    <h2>하는 법</h2><ol>${HOW.map(t => `<li>${t}</li>`).join('')}</ol>${btn('rules', '하는 법 들려주기', { c: 'alt' })}
    <details class="chs"><summary>이야기 고르기</summary>${GAME.chapters.map((c, i) => `<button class="alt" data-a="begin" data-i="${i}">${c.pic} ${i + 1}${GAME.chUnit || '장'} ${c.name}${prog[i] == null ? '' : ` <small>${GAME.medals[prog[i]]}</small>`}</button>`).join('')}</details>${GAME.foot ? GAME.foot() : ''}`;
}
function helpView() {
  if (typeof over === 'number') return `<div class="top"><span>다시 보기</span></div><h2>${esc(G.who[over])}만 봐요</h2>${peekBox()}<button id="next" hidden></button>${btn('back', '다 봤어요')}`;
  if (over === 'who') return `<div class="top"><span>다시 보기</span></div><h2>누가 볼까요?</h2><div class="pick">${G.who.map((n, i) => btn('again', esc(n), { c: 'alt', i })).join('')}</div>${btn('back', '돌아가기', { c: 'go push' })}`;
  return `<div class="top"><span>도움</span></div><h2>무엇을 도와드릴까요?</h2>${hasSecret() ? btn('who', '내 비밀 다시 보기', { c: 'alt' }) : ''}${canRedo() ? btn('redo', `이 ${GAME.unit} 새로 하기`, { c: 'alt' }) + '<p class="soft small">비밀을 말해 버렸거나 너무 어려울 때 눌러요. 점수는 그대로예요.</p>' : ''}${ruleText() ? btn('rule', '규칙 다시 듣기', { c: 'alt' }) : ''}${btn('sound', `읽어 주기 ${sound ? '켜짐' : '꺼짐'}`, { c: 'alt' })}${btn('home', '그만하기, 나중에 이어서', { c: 'alt' })}${over === 'rule' ? `<p class="note">${esc(ruleText())}</p>` : ''}${btn('back', '돌아가기', { c: 'go push' })}`;
}

// ---- 흐름
function render() {
  document.body.classList.toggle('mute', mute()); document.body.dataset.at = home ? 'home' : over != null ? 'help' : G.at;
  app.innerHTML = home ? homeView() : over != null ? helpView() : V[G.at]();
  if (document.getElementById('peek')) hold(typeof over === 'number' ? over : null);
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
  if (who.length < 2) { note = '둘은 있어야 해요. 깨면 이어서 해요.'; render(); scrollTo(0, 0); return false; }
  const used = [...(GAME.taken || [])]; who = who.map((n, i) => { n = n.trim() || `${i + 1}번`; let m = n, k = 2; while (used.includes(m)) m = n + k++; used.push(m); return m; }); save('who', who); return true;
}

// 꾹 누르는 동안만 비밀이 보인다. 손을 떼면 DOM에서도 지운다. i를 안 주면 secret()이 지금 차례(G.i)를 쓴다
function hold(i) {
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
  resume() { if (!crew()) return; const same = JSON.stringify(who) === JSON.stringify(G.who); enter(); if (same) { render(); if (G.talk) say(G.talk); } else { G.who = [...who]; redo(); } },
  home: () => history.state === 'play' ? history.back() : toHome(),
  add() { who.push(['첫째', '둘째', '셋째', '넷째', '엄마'].find(n => !who.includes(n)) || '손님'); save('who', who); render(); },
  drop(i) { who.splice(i, 1); save('who', who); render(); },
  sound() { sound = !sound; save('sound', sound); if (!sound) hush(); render(); if (sound) say('이렇게 읽어 드려요.'); },
  rules: () => say(RULES), read: () => say(G.talk),
  help() { hush(); over = 'help'; render(); scrollTo(0, 0); }, who() { over = 'who'; render(); }, again(i) { over = i; render(); },
  rule() { over = 'rule'; render(); say(ruleText()); }, back() { hush(); over = null; render(); if (G.talk) say(G.talk); }, redo() { over = null; redo(); },
};
addEventListener('popstate', () => { if (!home) toHome(); });
// 연달아 눌려 두 단계가 한꺼번에 넘어가지 않게 0.35초 안의 두 번째 누름은 버린다(data-fast는 빼고)
let last = -1e9;
app.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const now = performance.now(); if (!('fast' in b.dataset) && now - last < 350) return; last = now; const f = !home && over == null && A[b.dataset.a] || BASE[b.dataset.a] || A[b.dataset.a]; f(+b.dataset.i); });
app.addEventListener('input', e => { if (e.target.matches('.names input')) { who[+e.target.dataset.i] = e.target.value; save('who', who); } });

function boot() {
  if (history.state === 'play') history.replaceState(null, '');
  if (G && !(G.at in V)) finish();                        // 옛 판의 저장이 새 화면에 없으면 버린다
  render();
  const tell = t => { offline = t; const o = document.getElementById('off'); if (o) o.textContent = t; };
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    tell('인터넷 없이 열 수 있게 저장하는 중...');
    navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { tell('✅ 저장 끝. 인터넷 없이도 열려요.'); navigator.serviceWorker.register('../car/sw.js', { scope: '../car/' }).catch(() => {}); }).catch(() => tell('이 폰에 저장하지 못했어요. 이 화면을 닫지 말고 쓰세요.'));
  }
}
