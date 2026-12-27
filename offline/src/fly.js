// 숙제 격추: 종이 위 종이비행기. 밀어서 이동, 발사는 자동.
// 교시(스테이지)마다 새 적이 나온다. 첫 교시엔 드문드문, 다음 교시부터 흔하게. 체력과 방어력은 교시마다 오른다.
// 보스를 이기면 쉬는 시간: 우리 반 친구 한 명이 편대에 든다(열여섯). 기말고사를 이기면 방학. 시간표 화면은 맨 아래 plan().
const FLY_TASTE = ['mild', 'normal', 'hot'];
const FLY_NO = ['', '하나를', '둘을', '셋을', '넷을', '다섯을', '여섯을', '일곱을', '여덟을', '아홉을', '열을'];
const FLY_CNT = ['없이', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열하나', '열둘', '열셋', '열넷', '열다섯', '열여섯'];
// 교시마다 보스: 과목, 이름, 등장, 화남(35%), 질 때. 글꼴에 없는 낫표 대신 큰따옴표를 쓴다
const FLY_B = [
  ['국어', '받아쓰기', '띄어 쓰기 틀렸어!', '맞춤법!!', '참... 잘했어요'],
  ['수학', '연산왕', '풀이 과정 어디 갔어?', '식을 써! 식을!', '정답... 이다'],
  ['과학', '실험 보고서', '섞지 말라고 했지!', '폭발한다!', '결과: 졌음'],
  ['영어', '단어 시험', 'Hello! And goodbye!', 'Repeat after me!!', 'See you... again'],
  ['미술', '스케치북', '여백이 너무 많아!', '덧칠이다!', '작품 이름: 패배'],
  ['체육', '셔틀런', '삑! 출발!', '삑삑삑! 더 빨리!!', '삐익... 탈락'],
  ['사회', '백지도', '수도 이름 대 봐!', '지도를 접어 버린다!', '길을... 잃었다'],
  ['시험', '기말고사', '범위는 전부다!', '서술형이다!!', '방학... 잘 보내라'],
];
const FLY_BG = ['#ffffff', '#ffffff', '#d9f2e0', '#e9defa', '#ffe3ec', '#ffe9cf', '#dcefff', '#ffd9d9'];
// 우리 반 번호(CAST) → [도움 이름, 하는 일]. 처음 값은 plan.md 4-2
const FLY_HELP = {
  0: ['고함', '7초마다 나쁜 총알이 싹 날아간다'], 1: ['1등 총알', '내 총알이 25% 더 세진다'], 2: ['하품', '나쁜 총알이 느려진다'], 3: ['빠른 손', '더 빨리 쏜다'],
  4: ['살금살금', '나를 겨눈 총알이 빗나간다'], 5: ['신바람', '편대를 다 잡으면 선물이 둘'], 6: ['리코더', '음표 셋이 부채꼴로 나간다'], 7: ['또박또박', '종이학이 적을 따라간다'],
  8: ['약점 발견', '단단한 적도 잘 뚫린다'], 9: ['방방', '맞는 순간 둘레가 튕겨 나간다'], 10: ['이리 와', '아이템과 별이 나를 따라온다'], 11: ['한 입만', '나쁜 아이템을 별 다섯으로 바꾼다'],
  12: ['구름 방석', '방패가 12초 뒤 다시 생긴다'], 13: ['도시락', '교시가 끝나면 하트 하나'], 14: ['웃음 폭탄', '적이 터질 때 가끔 옆도 터진다'], 15: ['차분히', '좋은 아이템이 더 오래간다'],
};
// 친구가 붙은 만큼 적이 단단해진다(교시가 오를 때 힘이 맞도록). 봇 시험으로 맞춘다
// 합류할 때 하는 한마디(성격은 cast.js의 trait)
const FLY_QUIP = ['"가자!!!!"', '"1등은 내 거."', '"...졸려."', '"빨리 가자."', '"...응."', '"신난다! 가자!"', '"랄라~ 출발~"', '"출발 3초 전."', '"다 보여."', '"가만 못 있어!"', '"이리 와, 같이 가."', '"한 입만 먹고 가자."', '"구름이 예쁘다."', '"밥 먹고 가면 안 돼?"', '"하하! 가자!"', '"그래. 가자."'];
const FLY_HPF = { mild: 0.25, normal: 0.2, hot: 0.08 };

// ── 보스 얼굴(시험지). 시간표에서도 쓴다. (0,0)이 가운데, 가로 130 세로 150. n 교시 번호(0~7), o: s 씨앗, q 흔들림, mad 화남, ext 시험지가 아래로 길어진 만큼, flash 맞은 번쩍, stage 몇 교시째
function flyBoss(g, n, o) {
  const s = o.s || 7, q = o.q || 0, INK = '#2b3a67', RED = '#d9363e', mad = o.mad ? 6 : 0, ext = o.ext || 0, stg = o.stage || n + 1, col = c => o.flash ? '#fff8c9' : c;
  const L = (p, f, st, w, op, d) => inkLine(g, p, s + (d || 0), f, st, w, op, q);
  L(inkBox(-65, -75, 130, 150 + ext), col(FLY_BG[n]), INK, 3);
  const nm = FLY_B[n][1]; g.font = '700 ' + (nm.length > 4 ? 22 : 28) + 'px Gaegu,sans-serif'; g.textAlign = 'center'; g.fillStyle = INK; g.fillText(nm, 0, -46);
  const rows = 2 + Math.floor(ext / 14);
  for (let i = 0; i < rows; i++) L([[-48, 46 + i * 14], [i === rows - 1 ? 9.6 : 48, 46 + i * 14]], null, '#8fa0c4', 1.8, true, i);
  L([[-40, -22 - mad], [-14, -12 + mad / 2]], null, INK, 4, true); L([[40, -22 - mad], [14, -12 + mad / 2]], null, INK, 4, true, 2); inkDots(g, [[-25, -4], [25, -4]], 5, mad ? RED : INK);
  // 교시마다 차림이 바뀐다
  if (n === 1 || n === 5) { const c = n === 1 ? RED : '#3f9d6b'; L(inkBox(-66, -82, 132, 12), c, INK, 2); L([[66, -80], [82, -88], [80, -66], [66, -72]], c, INK, 2); }
  if (n === 2 || n === 6) { const c = n === 2 ? '#3f9d6b' : INK; for (const e of [-25, 25]) L(inkRound(e, -4, 15, 12), null, c, 4); L([[-10, -4], [10, -4]], null, c, 4, true); }
  if (n === 3) { g.beginPath(); g.arc(0, -40, 72, 3.5, 5.92); g.strokeStyle = INK; g.lineWidth = 7; g.stroke(); for (const e of [-68, 68]) L(inkBox(e - 9, -27, 18, 38), '#c9b6ea', INK); }
  if (n === 4) { L(inkRound(-14, -82, 44, 12, 14), '#c94f5d', INK); L([[-14, -95], [-10, -104]], null, INK, 4, true); }
  if (n === 6) L([[-7, 38], [7, 38], [4, 46], [11, 68], [0, 76], [-11, 68], [-4, 46]], RED, INK, 2);
  if (n === 7) L([[-46, -76], [-52, -112], [-24, -92], [0, -118], [24, -92], [52, -112], [46, -76]], '#ffb800', INK, 3);
  for (let i = 0; i < Math.min(3, Math.floor(stg / 2)); i++) { g.save(); g.translate([-54, 52, -50][i], [62, -58, 14][i]); g.rotate([0.7, 0.7, -0.6][i]); L(inkBox(-17, -5.5, 34, 11), '#b9c4d6', INK, 1.8, false, i); g.restore(); }
  L(mad ? [[-16, 18], [16, 18], [12, 32], [-12, 32]] : [[-16, 25], [-6, 17], [6, 17], [16, 25]], mad ? '#fff' : null, RED, 3.5, !mad);
}
// 친구 비행기(내 비행기의 45%). 그 아이의 옷 색. 캔버스 그림을 덧대면(drawImage) 느려서 바로 그린다
const flyTints = {};
function flyPlane(g, id, x, y, a) {
  const c = flyTints[id] || (flyTints[id] = [castTint(CAST[id]), castTint(CAST[id], 0.3)]);
  g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(0.45, 0.45); g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = CAST_INK;
  g.beginPath(); g.moveTo(0, -28); g.lineTo(21, 20); g.lineTo(0, 9); g.lineTo(-21, 20); g.closePath(); g.fillStyle = c[0]; g.fill(); g.stroke();
  g.beginPath(); g.moveTo(0, -28); g.lineTo(5, 16); g.lineTo(0, 9); g.closePath(); g.fillStyle = c[1]; g.fill(); g.stroke();
  g.restore();
}
// ── 저장. flybook: r 맛마다 가 본 가장 늦은 교시(1부터), s 교시마다 비트(1 순한 2 보통 4 매운 맛으로 이김, 8·16·32 그 맛으로 한 번도 안 맞고 이김). s는 bus.js도 읽는다
// 옛 최고 점수(fly-<맛>)로 어림하는 문턱: 3·4·5·6·7·8교시에 닿은 점수
const FLY_OLD = { mild: [4800, 8800, 14000, 20600, 28400, 37600], normal: [8700, 16200, 25700, 37400, 51600, 67900], hot: [18500, 32200, 53000, 77500, 100000, 130000] };
function flyGuess() {
  const r = {}, s = Array(8).fill(0); let any = false;
  FLY_TASTE.forEach((m, ti) => { const sc = record('fly-' + m); let n = 1; FLY_OLD[m].forEach((th, i) => { if (sc >= th) n = i + 3; }); r[m] = n; for (let k = 0; k < n - 1; k++) s[k] |= 1 << ti; if (sc > 0) any = true; });
  if (any) save.set('flybook', JSON.stringify({ r, s }));   // 한 번 셈하면 저장한다
  return { r, s };
}
function flyBook() {
  const raw = save.get('flybook'); if (raw === null || raw === undefined) return flyGuess();
  let b = null; try { b = JSON.parse(raw); } catch (e) {} b = b || {};
  const r = b.r || {}, s = Array.isArray(b.s) ? b.s : [], num = (v, a, z) => clamp(Math.floor(+v) || a, a, z);
  return { r: { mild: num(r.mild, 1, 8), normal: num(r.normal, 1, 8), hot: num(r.hot, 1, 8) }, s: Array.from({ length: 8 }, (_, i) => num(s[i], 0, 63)) };
}
const flyBookSave = b => save.set('flybook', JSON.stringify(b));
const flyStamps = b => b.s.reduce((a, m) => a + (m & 1) + (m >> 1 & 1) + (m >> 2 & 1), 0);
// flynow: 이어서 하기. m 맛, n 다음 교시, f 친구, lv 총알 단계, hp 하트, st 별, sc 점수, fm 시작 교시, l 급식이 남았나, c 쉬는 시간 카드부터
function flyNow() {
  let v = null; try { v = JSON.parse(save.get('flynow')); } catch (e) {}
  if (!v || typeof v !== 'object' || !TASTES[v.m]) return null;
  const n = Math.floor(+v.n), f = []; if (!(n >= 1 && n <= 99)) return null;
  if (Array.isArray(v.f)) for (const i of v.f) { const k = Math.floor(+i); if (k >= 0 && k < 16 && !f.includes(k)) f.push(k); }
  return { m: v.m, n, f, lv: clamp(Math.floor(+v.lv) || 1, 1, 6), hp: clamp(Math.floor(+v.hp) || 3, 1, 4), st: clamp(Math.floor(+v.st) || 0, 0, 99999), sc: clamp(Math.floor(+v.sc) || 0, 0, 1e9), fm: clamp(Math.floor(+v.fm) || 1, 1, 8), l: v.l ? 1 : 0, c: v.c ? 1 : 0 };
}
const flyNowClear = () => save.set('flynow', '');

Games.fly = function (mode, from) {
  const bare = from === undefined;   // 퍼즐 그림이나 시험이 맛만 주고 부를 때. 저장을 건드리지 않는다
  let rs = null;
  if (from === 'keep') { rs = flyNow(); if (rs) { mode = rs.m; if (taste !== mode) { taste = mode; save.set('taste', mode); } } else from = 1; }
  const first = rs ? rs.fm : clamp(Math.floor(+from) || 1, 1, 8);   // 시작 교시. 1이 아니면 점수 대신 도장을 크게 보여 준다
  if (rs) arg = first;   // 한 판 더는 시작 교시부터
  // 맛: v 총알 속도, hp 적 체력, gap 적 간격, cd 공격 간격, pt 점수 배율
  const M = { mild: { v: 0.78, hp: 0.8, gap: 1.3, cd: 1.35, pt: 1 }, normal: { v: 1.1, hp: 1.05, gap: 0.88, cd: 0.82, pt: 1.5 }, hot: { v: 1.42, hp: 1.35, gap: 0.6, cd: 0.5, pt: 2.5 } }[mode] || {};
  const INK = '#2b3a67', RED = '#d9363e', HI = '#ffe94a';
  let FIELD, X0, X1, lw = 0;
  const layout = () => { lw = W; FIELD = Math.min(W, 520); X0 = (W - FIELD) / 2; X1 = X0 + FIELD; };
  layout();

  // from 첫 등장 교시, wt 나오는 비율, ar 방어력(한 발 피해에서 빠지는 값), atk 공격하는 적, name 첫 등장 때 알림
  const TYPES = {
    sheet:   { hp: 2, w: 34, h: 42, pt: 10, from: 1, wt: 10, vy: 105 },
    clock:   { hp: 3, w: 38, h: 38, pt: 20, from: 1, wt: 6, vy: 90 },
    book:    { hp: 11, w: 52, h: 58, pt: 50, from: 1, wt: 4, vy: 50, big: 1 },
    sharp:   { hp: 5, w: 20, h: 60, pt: 40, from: 1, wt: 5, atk: 1, name: '샤프', vy: 58, cd: 1.7 },
    pen:     { hp: 4, w: 14, h: 64, pt: 30, from: 2, wt: 4, name: '빨간펜' },
    compass: { hp: 10, w: 44, h: 52, pt: 60, from: 2, wt: 4, atk: 1, name: '컴퍼스', big: 1, stay: 8, cd: 1.5 },
    flask:   { hp: 9, w: 40, h: 50, pt: 60, from: 3, wt: 4, atk: 1, name: '플라스크', big: 1, vy: 48, cd: 2.1 },
    tin:     { hp: 13, w: 72, h: 34, pt: 80, from: 3, wt: 3, ar: 0.4, name: '철필통', big: 1, vy: 52 },
    card:    { hp: 5, w: 46, h: 34, pt: 30, from: 4, wt: 5, name: '단어장', vy: 95 },
    speaker: { hp: 13, w: 46, h: 58, pt: 80, from: 4, wt: 4, atk: 1, name: '듣기평가', big: 1, stay: 8, cd: 2 },
    paint:   { hp: 11, w: 54, h: 30, pt: 80, from: 5, wt: 3, atk: 1, name: '물감', big: 1, cd: 0.95 },
    dict:    { hp: 22, w: 62, h: 66, pt: 120, from: 5, wt: 3, ar: 0.5, name: '국어사전', big: 1, vy: 38 },
    ball:    { hp: 12, w: 44, h: 44, pt: 80, from: 6, wt: 5, ar: 0.2, name: '피구공', big: 1 },
    globe:   { hp: 20, w: 52, h: 62, pt: 140, from: 7, wt: 3, ar: 0.3, atk: 1, name: '지구본', big: 1, stay: 10, cd: 1.6 },
    locker:  { hp: 32, w: 60, h: 84, pt: 180, from: 7, wt: 2, ar: 0.65, name: '사물함', big: 1, vy: 34 },
    calc:    { hp: 22, w: 48, h: 62, pt: 160, from: 8, wt: 4, ar: 0.4, atk: 1, name: '계산기', big: 1, stay: 12, cd: 1.4 },
    mini:    { hp: 2, w: 26, h: 20, pt: 10, from: 99 },
    crumb:   { hp: 2, w: 22, h: 22, pt: 5, from: 99, vy: 120 },
    boss:    { hp: 100, w: 130, h: 150, pt: 500, from: 99, big: 1 },
  };
  // 교시 이름, 단원평가의 공격 순서. 분필은 어느 교시든 던진다. 국어만 자기 공격(ㄱ 총알)이 있다
  const STAGES = [
    ['국어', ['fan', 'gi', 'chalk', 'gi']], ['수학', ['fan', 'ring', 'chalk']], ['과학', ['drops', 'fan', 'chalk']], ['영어', ['wave', 'chalk', 'fan']],
    ['미술', ['paint', 'ring', 'chalk']], ['체육', ['rain', 'chalk', 'fan']], ['사회', ['spiral', 'chalk', 'fan']], ['시험', ['rain', 'chalk', 'ring', 'spiral', 'chalk', 'drops']],
  ];
  const FAST = ['spiral', 'rain', 'chalk', 'ring', 'spiral', 'drops', 'rain', 'chalk'];   // 기말고사 서술형: 더 빠른 차례
  // 시간제 강화: 지속 초. 서로 겹쳐 쓸 수 있고, 또 먹으면 시간이 늘어난다.
  const BUFFS = { rapid: ['연사', 9], homing: ['유도', 10], ruler: ['관통', 10], wing: ['짝꿍', 14], legend: ['전설', 9] };
  const CURSES = { gum: ['느림', 6], sleep: ['졸음', 6] };
  const NAMES = { rapid: '스테이플러 연사!', homing: '종이학 유도탄!', ruler: '30cm 자 관통!', wing: '짝꿍 비행기!', legend: '전설의 황금 연필!!' };
  const ENDS = ['숙제가 이겼다', '비행기가 구겨졌다', '빨간펜은 강했다', '종이는 아직 많다'];
  const MAXLV = 6, MAXLIFE = 4;

  let px = W / 2, py = H * 0.74, lives = rs ? rs.hp : 3, safe = 1, level = rs ? rs.lv : 1, cool = 0, score = rs ? rs.sc : 0, t = 0, scroll = 0;
  let foes = [], shots = [], bad = [], items = [], texts = [], next = 1.6, boss = null, wipe = 0, last = null;
  let buff = {}, shield = false, dry = 0, coolBird = 0, coolRuler = 0;
  let curse = {}, stars = [], starN = rs ? rs.st : 0, spin = 0, squads = [];
  let stage = 1, st = 0, intro = [], banner = 2.4, bannerS = '';
  // 쉬는 시간·친구·급식·방학
  let ph = 'play';   // play 싸우는 중, clear 보스 뒤 1.1초, cards 고르는 화면, vac 방학 연출
  let friends = rs ? rs.f.slice() : [], F = {}, fp = {}, ck = '', ct = 0, held = false, pressed = -1, cardSet = [], pickLeft = 0, fxy = [0, 0];
  let press0 = [0, 0], quiet = -9, clearT = 0, vt = 0, lunchT = 0, lunchAte = false, snackT = 0, bag = [], got4 = [0, 0, 0, 0], bubs = [], fxs = [], newStamps = 0, hitsN = 0, bossHits = 0, hit8 = 1, munch = 1;
  let tShout = 7, tNote = 1.6, tCrane = 1.2, tCloud = 0;
  const vet = !bare && flyBook().s[0] > 0;   // 1교시를 이겨 본 아이는 처음 느슨한 구간이 짧다
  const hw = () => stage > 8;

  const info = () => STAGES[(stage - 1) % 8];
  const bi = () => (stage - 1) % 8;
  const title = () => stage <= 8 ? stage + '교시 ' + info()[0] : '방학 숙제 ' + (stage - 8) + ' ' + info()[0];
  const waveTime = () => 40;
  const fk = boss => 1 + (FLY_HPF[mode] ?? 0.2) * friends.length * (boss ? 0.5 : 1);   // 보스는 친구 보정이 절반
  const bulletSpeed = () => Math.min(290, 165 + stage * 14) * M.v;
  const armor = k => Math.min(0.8, (TYPES[k].ar || 0) + (TYPES[k].big ? 0.05 : 0.02) * (stage - 1));
  const shotPower = () => (level >= 6 ? 2 : level >= 5 ? 1.5 : 1) * (F[1] ? 1.25 : 1);
  const hurtBy = (f, d) => Math.max(0.25, d - (F[8] ? f.ar * 0.25 : f.ar)) * (f.k === 'boss' && f.t > 18 ? 1 + (f.t - 18) / 9 : 1);   // 보스는 오래 끌수록 지친다

  function add(k, x, y, o) {
    const T = TYPES[k], f = Object.assign({ k, x, y, w: T.w, h: T.h, hp: Math.max(1, Math.round(T.hp * (1 + 0.24 * (stage - 1)) * M.hp * fk(k === 'boss'))), ar: armor(k), t: 0, hit: 0, tink: 0, seed: Math.random() * 99, vy: (T.vy || 0) * (1 + 0.05 * (stage - 1)), cd: (T.cd || 0) * rnd(0.6, 1) * M.cd, n: 0 }, o);
    f.max = f.hp; foes.push(f); return f;
  }
  const say = (s, x, y, c) => texts.push({ s, x, y, t: 0.9, c: c || INK });
  const bub = (s, f) => bubs.push({ s, t: 1.6, f, x: f.x, y: f.y });
  const fire = (x, y, a, v, o) => { if (bad.length < 90) bad.push(Object.assign({ k: 'x', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 9, t: 0 }, o)); };
  const aim = f => Math.atan2(py - f.y, px - f.x);
  // 조용희가 있으면 나를 겨눈 총알이 ±0.35라디안 안에서 빗나간다
  const aimed = f => { const off = F[4] ? rnd(-0.35, 0.35) : 0; return [aim(f) + off, off ? { miss: 1 } : {}]; };
  const fan = (f, n, gap, a, v, o) => { for (let i = 0; i < n; i++) fire(f.x, f.y + f.h * 0.3, a + (i - (n - 1) / 2) * gap, v, o); };
  const ring = (x, y, n, a, v, o) => { for (let i = 0; i < n; i++) fire(x, y, a + i / n * 6.283, v, o); };
  const syncF = () => { F = {}; for (const id of friends) F[id] = 1; };
  const fpos = id => fp[id] || (fp[id] = { x: px, y: py + 30, a: 0 });
  syncF();

  function begin(n) {
    stage = n; st = 0; banner = 2.4; bannerS = title(); ph = 'play'; lunchT = 0; munch = 1; next = vet && n === 1 ? 0.9 : 2; squads = [9, 20, 31]; bossHits = 0;
    intro = Object.keys(TYPES).filter(k => TYPES[k].from === n && TYPES[k].name).map((k, i) => ({ k, at: (vet && n === 1 ? 2 : 4) + i * 8 }));
  }

  // 편대: 줄지어 들어온다. 하나도 놓치지 않고 다 잡으면 아이템
  function squad() {
    const k = stage >= 5 && Math.random() < 0.5 ? 'card' : stage >= 3 && Math.random() < 0.5 ? 'clock' : 'sheet', n = 5 + Math.min(3, Math.floor(stage / 2)), sq = { n, got: 0 };
    if (Math.random() < 0.6) { const cxx = rnd(X0 + 100, X1 - 100), amp = rnd(50, 80), d = Math.random() < 0.5 ? -1 : 1; for (let i = 0; i < n; i++) add(k, cxx, -30 - i * 46, { path: 'snake', cx: cxx, amp: amp * d, sq, vy: 125 }); }
    else { const c = rnd(X0 + 130, X1 - 130); for (let i = 0; i < n; i++) { const j = i - (n - 1) / 2; add(k, clamp(c + j * 42, X0 + 20, X1 - 20), -30 - Math.abs(j) * 40, { path: 'vee', sq, vy: 115 }); } }
  }
  const lostSq = f => { if (f.sq && !f.sq.lost) { f.sq.lost = 1; say('편대 놓침', clamp(f.x, X0 + 72, X1 - 72), Math.min(f.y, H - 120)); } };
  function put(k) {
    const x = X0 + rnd(34, FIELD - 34), T = TYPES[k];
    if (k === 'sheet') {
      const n = 1 + Math.floor(Math.random() * Math.min(4.9, 2 + stage * 0.6)), sx = X0 + rnd(30, Math.max(31, FIELD - 30 - (n - 1) * 50));
      for (let i = 0; i < n; i++) add('sheet', sx + i * 50, -30 - Math.abs(i - (n - 1) / 2) * 26);
    } else if (k === 'clock') add(k, x, -30, { cx: clamp(x, X0 + 80, X1 - 80) });
    else if (k === 'pen') add(k, clamp(px, X0 + 20, X1 - 20), -50, { wait: 0.75 });
    else if (k === 'paint') { const d = Math.random() < 0.5 ? -1 : 1; add(k, d > 0 ? X0 - 30 : X1 + 30, rnd(100, H * 0.27), { vx: d * 72 }); }
    else if (k === 'ball') add(k, x, -30, { vx: (Math.random() < 0.5 ? -1 : 1) * rnd(120, 190), vy: rnd(120, 160) });
    else if (T.stay) add(k, x, -45, { cx: clamp(x, X0 + 75, X1 - 75), ty: rnd(115, H * 0.36) });
    else add(k, clamp(x, X0 + T.w / 2 + 6, X1 - T.w / 2 - 6), -45);
  }
  function spawn() {
    next = Math.max(0.36, 0.98 - stage * 0.055) * (st < (vet && stage === 1 ? 3 : 8) ? 1.2 : st > 30 ? 0.68 : 1) * rnd(0.75, 1.2) * M.gap;
    const guns = foes.filter(f => TYPES[f.k].atk).length, bigs = foes.filter(f => TYPES[f.k].big && f.k !== 'boss').length;
    if (foes.length > 11 + stage) return;
    const pool = [];
    for (const k in TYPES) {
      const T = TYPES[k];
      if (T.from > stage || (T.atk && guns >= Math.min(5, 1 + Math.ceil(stage / 2))) || (T.big && bigs >= Math.min(7, 2 + stage))) continue;
      let w = T.wt;
      if (T.name && T.from === stage) w *= 0.35;                       // 첫 교시엔 중간중간
      else if (!T.name) w *= Math.max(0.25, 1 - 0.12 * (stage - 1));   // 순한 적은 점점 줄어든다
      pool.push([k, w]);
    }
    let r = Math.random() * pool.reduce((a, p) => a + p[1], 0);
    for (const [k, w] of pool) if ((r -= w) <= 0) return put(k);
  }

  // 이긴 도장과 가 본 교시를 그 순간 저장한다(연출 중에 나가도 남게)
  function winStamp() {
    const ti = FLY_TASTE.indexOf(mode); if (bare || stage > 8 || ti < 0) return;
    const b = flyBook(), had = b.s[stage - 1], gold = !bossHits;
    newStamps += (had & (1 << ti) ? 0 : 1) + (gold && !(had & (8 << ti)) ? 1 : 0);
    b.s[stage - 1] = had | (1 << ti) | (gold ? 8 << ti : 0); b.r[mode] = Math.max(b.r[mode], Math.min(8, stage + 1)); flyBookSave(b);
  }
  // 이어서 하기: 친구를 고른 순간 저장한다. n은 다음에 할 교시
  const saveNow = (n, l, c) => { if (!bare) save.set('flynow', JSON.stringify({ m: mode, n, f: friends, lv: level, hp: lives, st: starN, sc: score, fm: first, l: l ? 1 : 0, c: c ? 1 : 0 })); };

  function kill(f) {
    if (f.dead) return;
    const pt = Math.round(TYPES[f.k].pt * (f.k === 'boss' ? stage : 1) * M.pt); f.dead = true; score += pt; if (TYPES[f.k].big) say('+' + pt, f.x, f.y);
    for (let i = 0, n = Math.min(12, Math.ceil(TYPES[f.k].pt / 30)); i < n; i++) stars.push({ x: f.x + rnd(-f.w, f.w) / 2, y: f.y + rnd(-10, 10), vy: rnd(-150, -40) });
    if (f.sq && ++f.sq.got === f.sq.n) {
      score += Math.round(100 * M.pt); say('편대 전멸!', f.x, f.y - 20, RED); drop(f.x, f.y, pick()); dry = 0;
      if (F[5]) { drop(f.x + 40, f.y - 10, lives < 3 ? 'heart' : !shield ? 'shield' : level < MAXLV ? 'marker' : pick()); score += 200; say('신난다!', f.x, f.y - 52, castTint(CAST[5])); for (let i = 0; i < 16; i++) puff(f.x, f.y, rnd(-200, 200), rnd(-260, -60), ['#ff9eb8', '#ffd23e', '#8fd9a8', '#8cc9ec'][i % 4], 0.9, 7, INK); }
    }
    beep(f.k === 'boss' ? 160 : 260, 0.14, 'square', 0.05, 0.5);
    for (let i = 0; i < (f.k === 'boss' ? 40 : 9); i++) puff(f.x + rnd(-f.w, f.w) / 3, f.y + rnd(-f.h, f.h) / 3, rnd(-170, 170), rnd(-190, 90), i % 3 ? '#ffffff' : HI, 0.6, 7, INK);
    if (f.k === 'card') for (const d of [-1, 1]) add('mini', f.x + d * 12, f.y, { vx: d * 70, vy: 130 });
    if (F[14] && f.k !== 'boss' && f.k !== 'mini' && f.k !== 'crumb' && Math.random() < 0.35) boom(f);
    if (f.k === 'boss') {
      boss = null; bad = []; shake(12); curse = {}; hit8 = bossHits;
      if (stage !== 8) say(stage <= 8 ? stage + '교시 끝!' : title().replace(/ [^ ]+$/, '') + ' 끝!', W / 2, H * 0.42, RED);
      bub(FLY_B[bi()][4], f);
      for (const o of foes) if (!o.dead) { o.dead = true; score += TYPES[o.k].pt; for (let i = 0; i < 5; i++) puff(o.x, o.y, rnd(-120, 120), rnd(-140, 60), '#ffffff', 0.5, 7, INK); }
      drop(f.x - 34, f.y, lives < 3 ? 'heart' : 'shield'); drop(f.x + 34, f.y, level < MAXLV ? 'marker' : 'homing');
      winStamp();
      if (F[13]) { shield = true; if (level < MAXLV) level++; if (lives < MAXLIFE) { lives++; say('도시락! 하트 +1', W / 2, H * 0.5, castTint(CAST[13])); } else score += 100; }
      if (stage === 8) saveNow(9, 0);   // 방학 화면에서 나가도 이어 갈 수 있게
      ph = 'clear'; clearT = 1.1;
    } else if (f.k !== 'mini' && f.k !== 'crumb' && (++dry >= 9 || (dry >= 4 && Math.random() < (TYPES[f.k].big ? 0.4 : 0.14)))) { dry = 0; const r = Math.random(); drop(f.x, f.y, r < 0.012 ? 'legend' : r < 0.2 ? ['gum', 'sleep', 'minus'][Math.floor(Math.random() * 3)] : r < 0.42 ? 'random' : pick()); }
  }
  // 하하하의 웃음 폭탄: 터진 자리 둘레에 피해
  function boom(f) {
    fxs.push({ k: 'ring', x: f.x, y: f.y, t: 0.4, m: 0.4, r: 90, c: '#ffb800' }); say('하하!', f.x, f.y - 26, castTint(CAST[14]));
    for (const o of [...foes]) if (!o.dead && o !== f && o.y > -20 && Math.hypot(o.x - f.x, o.y - f.y) < 90 + o.w / 4) { o.hp -= 8 + stage * 2; o.hit = 0.05; if (o.hp <= 0) kill(o); }
  }
  // 지금 쓸모 있는 것만 뽑는다
  function pick() {
    const pool = ['rapid', 'homing', 'ruler', 'wing', 'eraser'];
    if (level < MAXLV) pool.push('marker', 'marker');
    if (!shield) pool.push('shield');
    if (lives < 3) pool.push('heart');
    return pool[Math.floor(Math.random() * pool.length)];
  }
  const lose = n => { level = Math.max(1, level - n); };
  const lim = () => F[15] ? 30 : 20, tm = s => F[15] ? s * 1.5 : s;   // 차분해: 좋은 아이템이 절반 더 오래간다
  // 뽑기: 좋은 것 절반, 나쁜 것 절반. 전설은 그냥 줍기보다 여기서 훨씬 잘 나온다
  function gamble() {
    const T = [[10, 'legend'], [10, 'all'], [10, 'up'], [10, 'heart'], [10, 'shield'], [12, 'life'], [14, 'down'], [8, 'gone'], [8, 'gum'], [8, 'sleep']];
    let r = Math.random() * 100, k = 'up'; for (const [w, n] of T) if ((r -= w) <= 0) { k = n; break; }
    if (k === 'life' && lives < 2) k = 'down';
    if ((k === 'life' || k === 'down' || k === 'gone') && F[11] && munch > 0) { munch--; say('냠! 별 다섯', px, py - 44, castTint(CAST[11])); for (let i = 0; i < 5; i++) stars.push({ x: px + rnd(-22, 22), y: py - rnd(10, 40), vy: -rnd(60, 150) }); return; }
    if (k === 'gone' && !Object.keys(buff).length) k = 'down';
    if (k === 'heart' && lives > 2) k = 'all';
    if (k === 'all') { for (const b of ['rapid', 'homing', 'ruler', 'wing']) buff[b] = Math.min(lim(), (buff[b] || 0) + tm(8)); say('대박! 전부 켜짐', W / 2, py - 60, RED); }
    else if (k === 'up') { level = Math.min(MAXLV, level + 2); say('대박! 형광펜 둘', W / 2, py - 60, RED); }
    else if (k === 'life') { lives--; shake(6); say('꽝! 목숨 -1', W / 2, py - 60); }
    else if (k === 'down') { lose(2); say('꽝! 총알 두 단계 감소', W / 2, py - 60); }
    else if (k === 'gone') { buff = {}; say('꽝! 강화가 날아갔다', W / 2, py - 60); }
    else return take(k);
    beep('allup'.includes(k) ? 800 : 150, 0.3, 'triangle', 0.08, 'allup'.includes(k) ? 2 : 0.5);
  }
  function take(k) {
    const pts = n => { score += n; say('+' + n, px, py - 40); };
    if ((CURSES[k] || k === 'minus') && F[11] && munch > 0) {   // 한입만이 대신 먹어 준다(교시마다 한 번)
      munch--; say('냠! 별 다섯', px, py - 44, castTint(CAST[11])); for (let i = 0; i < 5; i++) stars.push({ x: px + rnd(-22, 22), y: py - rnd(10, 40), vy: -rnd(60, 150) }); return;
    }
    beep(CURSES[k] || k === 'minus' ? 170 : 700, 0.18, 'triangle', 0.08, CURSES[k] || k === 'minus' ? 0.5 : 1.8);
    if (k === 'marker') { if (level < MAXLV) { level++; say(level >= 5 ? '형광펜! 더 세졌다' : '형광펜!', px, py - 40); } else pts(100); }
    else if (k === 'heart') { if (lives < 3) { lives++; say('목숨 +1', px, py - 40, RED); } else pts(100); }
    else if (BUFFS[k]) { buff[k] = Math.min(lim(), (buff[k] || 0) + tm(BUFFS[k][1])); say(NAMES[k], W / 2, py - 60, k === 'legend' ? RED : INK); if (F[15]) say('차분히~ 오래간다', W / 2, py - 24, castTint(CAST[15])); }
    else if (CURSES[k]) { curse[k] = CURSES[k][1]; say(k === 'gum' ? '껌 밟았다... 느려짐' : '졸려... 총알이 느려짐', W / 2, py - 60); }
    else if (k === 'minus') { if (level > 1) { lose(1); say('벌점! 총알 한 단계 감소', W / 2, py - 60); } else { score = Math.max(0, score - 100); say('벌점! -100', px, py - 40); } }
    else if (k === 'shield') { shield = true; say('비눗방울 방패!', px, py - 40); }
    else if (k === 'random') { spin = 0.9; }
    else { wipe = 1; bad = []; say('싹 지웠다!', W / 2, H * 0.45); for (const f of [...foes]) if (!f.dead && f.y > -20) { if (f.k === 'boss') { f.hp -= 25 + f.max * 0.08; if (f.hp <= 0) kill(f); } else kill(f); } }
  }
  const drop = (x, y, k) => items.push({ x: clamp(x, X0 + 24, X1 - 24), y, k });

  function hurt() {
    if (safe || over()) return;
    hitsN++; if (boss) bossHits++;
    if (F[9]) boing();
    if (shield) { shield = false; tCloud = 0; safe = 1.2; shake(5); say('비눗방울이 막았다!', px, py - 44); beep(240, 0.2, 'square', 0.06, 0.6); return; }
    lives--; safe = F[9] ? 3 : 1.8; level = Math.max(1, level - (F[9] ? 0 : 1)); shake(10); beep(150, 0.3, 'sawtooth', 0.08, 0.4); buzz(40);
    for (let i = 0; i < 12; i++) puff(px, py, rnd(-150, 150), rnd(-150, 150), '#ffffff', 0.6, 7, INK);
    if (lives <= 0) finish(false);
  }
  // 방방이: 맞는 순간 둘레의 적과 총알이 튕겨 나간다
  function boing() {
    fxs.push({ k: 'ring', x: px, y: py, t: 0.5, m: 0.5, r: 170, c: castTint(CAST[9]) }); say('방방!', px, py - 70, castTint(CAST[9]));
    bad = bad.filter(b => { const out = Math.hypot(b.x - px, b.y - py) < 170; if (out) puff(b.x, b.y, (b.x - px) * 3, (b.y - py) * 3, '#fff', 0.4, 6, RED); return !out; });
    for (const f of [...foes]) if (!f.dead && f.y > -20 && Math.hypot(f.x - px, f.y - py) < 170 + f.w / 3) { f.hp -= f.k === 'boss' ? 40 + stage * 12 : 60 + stage * 8; f.hit = 0.1; if (f.hp <= 0) kill(f); }
  }

  function shoot(dt) {
    cool -= dt;
    if (cool <= 0) {
      cool = (buff.rapid ? 0.07 : 0.13) * (curse.sleep ? 2.2 : 1) * (F[3] ? 0.85 : 1); const d = shotPower();
      const s = (dx, vx) => shots.push({ x: px + dx, y: py - 24, vx: vx || 0, d });
      if (level === 1) s(0); else { s(-7); s(7); }
      if (level >= 3) { s(-12, -110); s(12, 110); }
      if (level >= 4) s(0);
      if (buff.wing) { s(-38); s(38); }
    }
    for (const b of [buff, curse]) for (const k in b) if ((b[k] -= dt) <= 0) { delete b[k]; if (k === 'legend') safe = 1; }
    if (buff.legend) {
      safe = Math.max(safe, 0.1); bad = bad.filter(b => Math.abs(b.x - px) > 36 || b.y > py);
      for (const f of [...foes]) if (!f.dead && f.y > -20 && f.y < py && Math.abs(f.x - px) < f.w / 2 + 30) { f.hp -= 60 * dt; f.hit = 0.05; if (f.hp <= 0) kill(f); }
    }
    if (buff.homing && (coolBird -= dt) <= 0) { coolBird = 0.32; const d = Math.random() < 0.5 ? -1 : 1; shots.push({ k: 'bird', x: px + d * 16, y: py, vx: d * 160, vy: -260, d: 1 + shotPower() }); }
    if (buff.ruler && (coolRuler -= dt) <= 0) { coolRuler = 0.34; shots.push({ k: 'ruler', x: px, y: py - 34, vx: 0, d: 1.5 + shotPower(), seen: [] }); }
    for (const s of shots) {
      if (s.k === 'bird') {
        let to = null, near = 1e9;
        for (const f of foes) { const d = Math.hypot(f.x - s.x, f.y - s.y); if (!f.dead && f.y > 0 && d < near) { near = d; to = f; } }
        const a = to ? Math.atan2(to.y - s.y, to.x - s.x) : -Math.PI / 2, q = Math.min(1, dt * 9);
        s.vx += (Math.cos(a) * 460 - s.vx) * q; s.vy += (Math.sin(a) * 460 - s.vy) * q; s.y += s.vy * dt;
      } else if (s.k === 'note') s.y += s.vy * dt;
      else s.y -= 620 * dt;
      s.x += s.vx * dt;
    }
  }
  // 친구의 도움(총알을 쏘는 것과 때맞춰 일어나는 것)
  function helps(dt) {
    if (F[0] && (tShout -= dt) <= 0) {   // 고함찬: 나쁜 총알이 싹 날아간다
      tShout = 7; for (const b of bad.slice(0, 40)) puff(b.x, b.y, (b.x - px) * 2.2 + rnd(-60, 60), (b.y - py) * 2.2 - 60, '#fff', 0.5, 6, RED);
      bad = []; fxs.push({ k: 'shout', t: 1, m: 1, s: CAST[0].hi }); shake(5); buzz(30);
    }
    if (F[6] && (tNote -= dt) <= 0) { tNote = 1.1; const p = fpos(6); for (const a of [-0.3, 0, 0.3]) shots.push({ k: 'note', x: p.x, y: p.y - 10, vx: Math.sin(a) * 470, vy: -Math.cos(a) * 470, d: 4.5 * (F[1] ? 1.25 : 1) }); }
    if (F[7] && (tCrane -= dt) <= 0) { tCrane = 0.8; const p = fpos(7), d = Math.random() < 0.5 ? -1 : 1; shots.push({ k: 'bird', x: p.x, y: p.y, vx: d * 160, vy: -260, d: 3.5 + shotPower() }); }
    if (F[12]) { if (shield) tCloud = 0; else if ((tCloud += dt) >= 12) { tCloud = 0; shield = true; say('구름 방석!', px, py - 44, castTint(CAST[12])); for (let i = 0; i < 8; i++) puff(px + rnd(-30, 30), py + rnd(-20, 20), rnd(-40, 40), rnd(-60, -10), '#e6f2fb', 0.7, 9, INK); } }
  }

  // 적마다 다른 공격
  function attack(f, dt) {
    if (f.y < 20 || f.y > py - 70) return;
    const v = bulletSpeed();
    if (f.k === 'calc') {                       // 조준선을 그은 뒤 광선
      f.cd -= dt;
      if (f.cd <= 0) { f.beam = (f.beam || 0) + dt; if (f.beam > 1.35) { f.beam = 0; f.cd = 1.7; } else if (f.beam > 0.85) { if (!f.rang) { f.rang = 1; beep(90, 0.4, 'sawtooth', 0.06, 1.2); } if (Math.abs(px - f.x) < 20) hurt(); } }
      else { f.rang = 0; f.x += clamp(px - f.x, -95 * dt, 95 * dt); }
      return;
    }
    if (f.k === 'globe' && f.n > 0) { if ((f.gap -= dt) <= 0) { f.gap = 0.13; f.n--; f.a += 0.55; fire(f.x, f.y, f.a, v * 0.8); fire(f.x, f.y, f.a + Math.PI, v * 0.8); } return; }
    if ((f.cd -= dt) > 0) return;
    f.cd = TYPES[f.k].cd * Math.max(0.65, 1 - 0.04 * (stage - TYPES[f.k].from)) * rnd(0.9, 1.15) * M.cd * (F[2] ? 1.18 : 1);
    const [a, am] = aimed(f);
    if (f.k === 'sharp') fan(f, stage >= 5 ? 3 : 1, 0.2, a, v * 1.15, Object.assign({ k: 'lead', r: 7 }, am));
    else if (f.k === 'compass') { f.a = (f.a || 0) + 0.4; ring(f.x, f.y, stage >= 5 ? 6 : 4, f.a, v * 0.8); }
    else if (f.k === 'flask') fire(f.x, f.y + 20, Math.PI / 2, 150, { k: 'drop', r: 11, fuse: rnd(0.8, 1.4) });
    else if (f.k === 'speaker') fan(f, stage >= 6 ? 7 : 5, 0.26, a, v * 0.72, Object.assign({ k: 'wave', r: 9 }, am));
    else if (f.k === 'paint') fire(f.x, f.y + 14, Math.PI / 2, 150, { k: 'paint', r: 16, c: ['#ff9eb8', '#ffb35c', '#c79bff'][Math.floor(Math.random() * 3)] });
    else if (f.k === 'globe') { f.n = 12; f.gap = 0; f.a = rnd(0, 6); f.cd = 1.9; }
  }
  function bossAttack(f, dt) {
    const v = bulletSpeed(), wild = f.hp < f.max * 0.35, bn = FLY_B[bi()];
    if (!f.said && f.y > 90) { f.said = 1; bub(bn[2], f); }
    if (!f.mad && wild && stage % 8) { f.mad = 1; bub(bn[3], f); }
    if (stage % 8 === 0 && !f.p2 && f.hp < f.max * 0.5) { f.p2 = 1; bub(bn[3], f); shake(7); beep(120, 0.4, 'sawtooth', 0.06, 0.7); }   // 서술형이다!!
    if (f.p2) f.long = Math.min(1, f.long + dt * 1.6);
    if ((f.call -= dt) <= 0) {                  // 지우개 가루 졸개를 부른다. 교시가 오를수록 많이
      f.call = Math.max(3.2, 5.5 - stage * 0.3) * M.cd;
      const n = Math.min(6, 1 + Math.ceil(stage / 2), 9 - foes.filter(o => o.k === 'crumb').length);
      for (let i = 0; i < n; i++) add('crumb', clamp(f.x + (i - (n - 1) / 2) * 34, X0 + 14, X1 - 14), f.y + 40, { pop: rnd(0.3, 0.7) });
    }
    if (f.n > 0 && (f.gap -= dt) <= 0) { f.gap = 0.1; f.n--; f.a += 0.42; for (let i = 0; i < 3; i++) fire(f.x, f.y, f.a + i * 2.094, v * 0.75); }
    if ((f.cd -= dt) > 0) return;
    f.cd = Math.max(0.95, 1.55 - stage * 0.07) * (wild ? 0.72 : 1) * (f.p2 ? 0.85 : 1) * M.cd * (F[2] ? 1.18 : 1);
    const list = f.p2 ? FAST : info()[1], p = list[f.turn++ % list.length], [a, am] = aimed(f);
    if (p === 'fan') fan(f, 3 + Math.min(4, Math.floor(stage / 2)), 0.27, a, v, am);
    else if (p === 'chalk') { for (let i = 0; i < 1 + Math.floor(stage / 3); i++) fire(f.x + (i % 2 ? 50 : -50), f.y + 20, a + (i - 0.5) * 0.12 * i, v * (1.35 - i * 0.12), Object.assign({ k: 'chalk', r: 12, c: ['#fff', '#ffe08a', '#ffb3d1'][i % 3] }, am)); beep(500, 0.12, 'square', 0.04, 0.5); }
    else if (p === 'ring') ring(f.x, f.y, 11 + Math.min(7, stage), rnd(0, 1), v * 0.8);
    else if (p === 'wave') fan(f, 7, 0.27, a, v * 0.75, Object.assign({ k: 'wave' }, am));
    else if (p === 'drops') for (const d of [-1, 0, 1]) fire(f.x + d * 40, f.y + 50, Math.PI / 2 - d * 0.35, 165, { k: 'drop', r: 11, fuse: 0.9 + Math.abs(d) * 0.35 });
    else if (p === 'paint') for (const d of [-1, 0, 1]) fire(f.x + d * 30, f.y + 50, Math.PI / 2 - d * 0.55, 165, { k: 'paint', r: 16, c: ['#ff9eb8', '#ffb35c', '#c79bff'][d + 1] });
    else if (p === 'rain') { const hole = rnd(X0 + 60, X1 - 60); for (let x = X0 + 16; x < X1; x += 38) if (Math.abs(x - hole) > 62) fire(x, 60, Math.PI / 2, v * 0.72); f.cd += 0.5; }
    else if (p === 'spiral') { f.n = 16; f.gap = 0; f.a = rnd(0, 6); f.cd += 1.3; }
    else if (p === 'gi') for (const o of [rnd(-25, 25), (Math.random() < 0.5 ? -1 : 1) * rnd(55, 110)]) {   // ㄱ 총알: 옆으로 가다 내 줄 근처에서 꺾여 떨어진다
      const tx = clamp(px + o, X0 + 20, X1 - 20), dir = tx > f.x ? 1 : -1; fire(f.x, f.y + 40, 0, 0, { k: 'gi', r: 10, vx: dir * v * 0.9, vy: 0, tx, dir, vh: v * 0.9, drop: v * 1.25 });
    }
  }

  function move(f, dt) {
    const T = TYPES[f.k];
    if (f.k === 'boss') { f.y = Math.min(Math.max(172, H * 0.24), f.y + 90 * dt); f.x = W / 2 + Math.sin(f.t * (0.75 + stage * 0.04)) * (FIELD / 2 - 75); }
    else if (f.path === 'snake') { f.y += f.vy * dt; f.x = clamp(f.cx + Math.sin(f.y * 0.017) * f.amp, X0 + 16, X1 - 16); }
    else if (f.path) f.y += f.vy * dt;
    else if (f.k === 'crumb') { if (f.t < f.pop) f.y -= 60 * dt; else { f.y += f.vy * dt; f.x += clamp(px - f.x, -70 * dt, 70 * dt); } }
    else if (f.k === 'pen') { if ((f.wait -= dt) > 0) f.y = 6; else f.y += (500 + stage * 18) * dt; }
    else if (f.k === 'paint') { f.x += f.vx * dt; if ((f.vx > 0 && f.x > X1 + 40) || (f.vx < 0 && f.x < X0 - 40)) f.dead = true; }
    else if (f.k === 'ball') {
      f.x += f.vx * dt; f.y += f.vy * dt;
      if ((f.x < X0 + 22 && f.vx < 0) || (f.x > X1 - 22 && f.vx > 0)) f.vx *= -1;
      if (f.y > H * 0.62 && f.vy > 0 && f.n < 2) { f.vy *= -1; f.n++; } if (f.y < 90 && f.vy < 0) f.vy *= -1;
    } else if (T.stay) {
      if (f.t > T.stay && !f.beam) f.y += 150 * dt; else f.y += clamp(f.ty - f.y, -70 * dt, 70 * dt);
      if (f.k !== 'calc') f.x = f.cx + Math.sin(f.t * 0.9) * 48;
    } else { f.y += f.vy * dt; if (f.vx) f.x = clamp(f.x + f.vx * dt, X0 + 14, X1 - 14); if (f.k === 'clock') f.x = f.cx + Math.sin(f.t * 2.4) * 58; }
  }

  // ── 한 프레임. 쉬는 시간 카드가 떠 있는 동안은 게임 시간이 멈춘다
  function update(dt) {
    if (W !== lw) { layout(); px = clamp(px, X0 + 18, X1 - 18); py = clamp(py, 90, H - 40); }
    for (const b of bubs) { b.t -= dt; if (b.f && !b.f.dead) { b.x = b.f.x; b.y = b.f.y; } }
    bubs = bubs.filter(b => b.t > 0); for (const x of fxs) x.t -= dt; fxs = fxs.filter(x => x.t > 0);
    if (ph === 'cards') { ct += dt; return; }
    follow(dt);
    if (ph === 'vac') vacTick(dt); else if (ph === 'clear') clearTick(dt); else playTick(dt);
  }
  function follow(dt) {   // 친구 비행기: 내 옆에 V자로, 살짝 늦게 따라온다
    const n = friends.length, rows = Math.ceil(n / 2), k = 1 - Math.exp(-dt * 7);
    friends.forEach((id, i) => {
      const p = fpos(id), r = i >> 1, side = i % 2 ? 1 : -1, dx = side * (30 + r * Math.min(16, 100 / Math.max(1, rows - 1))), dy = 16 + r * Math.min(11, 66 / Math.max(1, rows - 1));
      if (ph === 'vac') return;
      p.x += (px + dx + Math.sin(t * 2.3 + i) * 2 - p.x) * k; p.y += (py + dy + Math.cos(t * 2.9 + i * 1.7) * 2 - p.y) * k; p.a *= 0.8;
    });
  }
  function pickups(dt) {
    for (const i of items) {
      i.y += (i.k === 'snack' ? 130 : 85) * dt;
      if (F[10] && !(CURSES[i.k] || i.k === 'minus' || i.k === 'random')) { const d = Math.hypot(px - i.x, py - i.y) || 1, v = Math.min(d, 20 * dt); i.x += (px - i.x) / d * v; i.y += (py - i.y) / d * v; }
      const grab = CURSES[i.k] || i.k === 'minus' ? 24 : 35;   // 나쁜 것은 스쳐도 봐준다
      if (Math.abs(i.x - px) < grab && Math.abs(i.y - py) < grab && !(i.k === 'random' && spin)) {
        i.dead = true;
        if (i.k === 'snack') eat(i); else take(i.k);
      }
    }
    for (const o of stars) {
      const d = Math.hypot(px - o.x, py - o.y); o.vy = Math.min(130, o.vy + 420 * dt); o.y += o.vy * dt;
      if (F[10]) { const v = Math.min(d, Math.max(110, d * 1.8) * dt); if (d > 1) { o.x += (px - o.x) / d * v; o.y += (py - o.y) / d * v; } }
      else if (d < 85) { o.x += (px - o.x) * Math.min(1, dt * 11); o.y += (py - o.y) * Math.min(1, dt * 11); }
      if (d < 24) { o.dead = true; score += Math.round(5 * M.pt); beep(1000, 0.04, 'sine', 0.03, 1.2); if (++starN % 50 === 0) { say('별 50개! 선물', W / 2, H * 0.45, RED); drop(W / 2, -20, pick()); } }
    }
  }
  function tidy(dt) {
    stars = stars.filter(o => !o.dead && o.y < H + 20);
    for (const x of texts) { x.t -= dt; x.y -= 34 * dt; }
    texts = texts.filter(x => x.t > 0); shots = shots.filter(s => !s.dead && s.y > -20 && s.y < H + 40 && s.x > -40 && s.x < W + 40);
    for (const f of foes) if (f.sq && !f.dead && f.y >= H + 60) lostSq(f);
    foes = foes.filter(f => !f.dead && f.y < H + 60); items = items.filter(i => !i.dead && i.y < H + 30);
    bad = bad.filter(b => !b.dead && b.y < H + 20 && b.y > -20 && b.x > -20 && b.x < W + 20);
    showHud();
  }
  function showHud() {
    const buffs = Object.keys(buff).map(k => BUFFS[k][0] + ' ' + Math.ceil(buff[k])).concat(Object.keys(curse).map(k => CURSES[k][0] + ' ' + Math.ceil(curse[k]))).join('  ');
    hud(score + '점', (lunchT > 0 ? '급식 ' : stage <= 8 ? stage + '교시 ' : '숙제' + (stage - 8) + ' ') + '♥'.repeat(lives) + '♡'.repeat(Math.max(0, 3 - lives)) + (friends.length ? '  친구 ' + friends.length : '') + '  별 ' + starN % 50 + '/50' + (buffs ? '\n' + buffs : ''));
  }

  function playTick(dt) {
    t += dt; st += dt; scroll += dt * 70; safe = Math.max(0, safe - dt); wipe = Math.max(0, wipe - dt * 2); banner = Math.max(0, banner - dt);
    shoot(dt); helps(dt);
    if (spin && (spin -= dt) <= 0) { spin = 0; gamble(); }
    if (lunchT > 0) lunch(dt);
    else {
      if (!boss && st >= waveTime()) {
        boss = add('boss', W / 2, -90, { hp: Math.round((190 + 48 * (stage - 1) + 3 * (stage - 1) ** 2) * (0.35 + 0.17 * level) * M.hp * fk(true)), ar: Math.min(0.45, 0.05 * (stage - 1)), cd: 2, call: 3.5, turn: 0, long: 0 }); boss.max = boss.hp; bossHits = 0;
        say(info()[0] + ' "' + FLY_B[bi()][1] + '" 등장', W / 2, H * 0.42, RED); beep(120, 0.5, 'sawtooth', 0.07, 1.4);
      }
      if (intro.length && st >= intro[0].at) { const k = intro.shift().k; put(k); say('새 적: ' + TYPES[k].name, W / 2, H * 0.4, RED); }
      if (!boss && squads.length && st >= squads[0]) { squads.shift(); squad(); }
      next -= dt * (boss ? 0.3 : 1); if (next <= 0) spawn();
    }
    const sv = F[2] ? 0.82 : 1;
    for (const f of [...foes]) {
      if (f.dead) continue;
      f.t += dt; f.hit = Math.max(0, f.hit - dt); f.tink = Math.max(0, f.tink - dt);
      move(f, dt);
      if (f.k === 'boss') bossAttack(f, dt); else if (TYPES[f.k].atk) attack(f, dt);
      if (over()) return;
      for (const s of shots) if (!s.dead && !f.dead && f.y > -20 && Math.abs(s.x - f.x) < f.w / 2 + (s.k === 'ruler' ? 24 : 4) && Math.abs(s.y - f.y) < f.h / 2 + 8) {
        if (s.seen) { if (s.seen.includes(f)) continue; s.seen.push(f); } else s.dead = true;
        f.hp -= hurtBy(f, s.d); f.hit = 0.05;
        if (f.ar >= 0.3 && !f.tink) { f.tink = 0.12; puff(s.x, f.y + f.h / 2, rnd(-90, 90), rnd(20, 90), '#9aa7bd', 0.25, 4); }
        if (f.hp <= 0) kill(f);
      }
      // 덩치 큰 적은 맞을수록 작아진다(맞는 범위도 같이)
      if (TYPES[f.k].big) { f.z = 0.6 + 0.4 * Math.max(0, f.hp / f.max); f.w = TYPES[f.k].w * f.z; f.h = (TYPES[f.k].h + (f.long || 0) * 14) * f.z; }
      if (!f.dead && Math.abs(px - f.x) < f.w / 2 + 6 && Math.abs(py - f.y) < f.h / 2 + 8 && !safe) { hurt(); if (f.k !== 'boss') { f.dead = true; lostSq(f); } if (over()) return; }
    }
    for (const b of [...bad]) {
      b.t += dt; if (b.k === 'paint') { const q = Math.min(1, dt * 1.6); b.vx -= b.vx * q; b.vy += (34 - b.vy) * q; if (b.t > 6) b.dead = true; }
      if (b.k === 'gi' && !b.fell) { const rem = (b.tx - b.x) * b.dir; if (rem <= 0) { b.fell = 1; b.vx = 0; b.vy = b.drop; } else b.warn = rem / (b.vh * sv) <= 0.5; }   // 꺾이기 0.5초 전에 떨어질 줄이 보인다
      b.x += b.vx * dt * sv; b.y += b.vy * dt * sv;
      if (b.fuse && b.t > b.fuse) { b.dead = true; if (b.y < py - 50) ring(b.x, b.y, stage >= 6 ? 8 : 6, rnd(0, 1), bulletSpeed() * 0.75); }
      if (!b.dead && !safe && Math.hypot(b.x - px, b.y - py) < b.r + 2) { b.dead = true; hurt(); if (over()) return; }
    }
    pickups(dt); tidy(dt);
  }
  function clearTick(dt) {   // 보스를 이긴 뒤 1.1초: 떨어진 아이템을 줍는다. 새 적은 나오지 않는다
    t += dt; scroll += dt * 70; safe = Math.max(0, safe - dt); wipe = Math.max(0, wipe - dt * 2); banner = Math.max(0, banner - dt);
    shoot(dt); pickups(dt); tidy(dt);
    if ((clearT -= dt) <= 0) toBreak();
  }

  // ── 급식 시간: 적도 총알도 없이 떡볶이, 붕어빵, 딸기우유, 귤이 쏟아진다. 넷을 다 먹으면 하트 하나
  function lunchStart() {
    ph = 'play'; lunchT = 15; lunchAte = false; snackT = 0.5; bag = []; got4 = [0, 0, 0, 0]; banner = 2.4; bannerS = '급식 시간!'; foes = []; bad = []; boss = null;
  }
  function lunch(dt) {
    if ((snackT -= dt) <= 0) {
      snackT = 0.42; if (!bag.length) bag = [0, 1, 2, 3].sort(() => Math.random() - 0.5);   // 골고루: 네 개를 섞어 한 줄씩
      items.push({ k: 'snack', s: bag.pop(), x: X0 + rnd(26, FIELD - 26), y: -20 });
    }
    if ((lunchT -= dt) <= 0) { lunchT = 0; items = items.filter(i => i.k !== 'snack'); saveNow(5, 0); begin(5); }
  }
  function eat(i) {
    score += 50; say('+50', px, py - 40, '#d9363e'); beep(800, 0.08, 'triangle', 0.05, 1.5); got4[i.s] = 1;
    if (got4.every(Boolean) && !lunchAte) {
      lunchAte = true;
      if (lives < MAXLIFE) lives++; else score += 100;
      say('골고루 먹었다! 하트 하나', W / 2, H * 0.4, RED); for (let k = 0; k < 14; k++) puff(px, py, rnd(-180, 180), rnd(-240, -60), ['#ff9eb8', '#ffd23e', '#8fd9a8', '#ff9d2e'][k % 4], 0.9, 7, INK);
    }
  }

  // ── 쉬는 시간 카드
  function toBreak() {
    if (stage === 8) { shots = []; items = []; stars = []; ph = 'vac'; vt = 0; for (let i = 0; i < 70; i++) puff(rnd(0, W), rnd(-80, H * 0.3), rnd(-40, 40), rnd(20, 140), ['#ff9eb8', '#ffd23e', '#8fd9a8', '#8cc9ec', '#c79bff'][i % 5], rnd(2, 3), rnd(6, 10), INK); safe = 0; return; }
    if (friends.length >= 16) return advance();
    saveNow(stage + 1, stage === 4, 1);   // 쉬는 시간에 폰을 꺼도 방금 이긴 교시가 남는다
    openCards('break');
  }
  function openCards(kind) {
    if (kind === 'start') showHud();
    ph = 'cards'; ck = kind; ct = 0; quiet = -9; held = !!last; pressed = -1; bubs = [];
    if (kind === 'vac') { cardSet = [0, 1]; return; }
    const rest = []; for (let i = 0; i < 16; i++) if (!F[i]) rest.push(i);
    cardSet = rest.sort(() => Math.random() - 0.5).slice(0, 3);
  }
  const ready = () => ct >= 0.5 && !held && ct - quiet >= 0.35;   // 밀던 손을 뗀 직후의 톡은 막는다
  function cardBox(i, n) {
    const w = Math.min(W - 28, 340), h = H < 700 ? 84 : 98, g = 10, tot = n * h + (n - 1) * g, y0 = Math.max(96, H * 0.46 - tot / 2);
    return { x: (W - w) / 2, y: y0 + i * (h + g), w, h };
  }
  const hitCard = (x, y) => { for (let i = 0; i < cardSet.length; i++) { const c = cardBox(i, cardSet.length); if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) return i; } return -1; };
  function joinFriend(id) {
    friends.push(id); syncF(); const p = fpos(id); p.x = W / 2; p.y = H * 0.5; say(CAST[id].name + ' 합류!', W / 2, H * 0.42, castTint(CAST[id], 0.3)); say(FLY_QUIP[id], W / 2, H * 0.42 + 36, castTint(CAST[id], 0.3)); buzz(25);
    for (let i = 0; i < 10; i++) puff(W / 2, H * 0.5, rnd(-140, 140), rnd(-160, 40), ['#ffd23e', '#fff', castTint(CAST[id])][i % 3], 0.6, 7, INK);
  }
  function choose(i) {
    if (ck === 'vac') { if (i === 0) return finish(true); ph = 'play'; for (const id of friends) fpos(id).a = 0; return begin(9); }
    if (cardSet[i] === undefined) return;
    joinFriend(cardSet[i]);
    if (ck === 'start') { if (--pickLeft > 0) return openCards('start'); saveNow(first, 0); ph = 'play'; return begin(first); }
    advance();
  }
  function advance() {   // 쉬는 시간이 끝났다. 4교시 뒤에는 급식
    const n = stage + 1, lun = stage === 4;
    saveNow(n, lun); ph = 'play';
    if (lun) lunchStart(); else begin(n);
  }

  // ── 방학: 꽃가루 속에 친구들이 한 바퀴 돌고, 그다음 둘 중 고른다
  function vacTick(dt) {
    t += dt; vt += dt; scroll += dt * 30; safe = 0; px += (W / 2 - px) * Math.min(1, dt * 3); py += (H * 0.6 - py) * Math.min(1, dt * 3);
    for (let i = 0; i < 2 && puffs.length < 260; i++) puff(rnd(0, W), -10, rnd(-40, 40), rnd(60, 160), ['#ff9eb8', '#ffd23e', '#8fd9a8', '#8cc9ec', '#c79bff'][Math.floor(Math.random() * 5)], 2.6, rnd(6, 10), INK);
    const n = friends.length;
    friends.forEach((id, i) => { const a = vt / 3 * 6.283 + i / n * 6.283, R = 70 + (i % 3) * 26, p = fpos(id); p.x = px + Math.cos(a) * R; p.y = py - 20 + Math.sin(a) * R * 0.85; p.a = a + Math.PI; });
    for (const x of texts) { x.t -= dt; x.y -= 34 * dt; } texts = texts.filter(x => x.t > 0); showHud();
    if (vt >= 3) openCards('vac');
  }
  // 끝낸다. 이어서 하기는 여기서 지운다
  function finish(win) {
    if (!bare) flyNowClear();
    const part = first > 1, news = newStamps ? '도장 ' + (FLY_NO[newStamps] || '여러 개를') + ' 더 받았다' : '';
    if (win) {
      const nm = friends.map(id => CAST[id].name), who = nm.length > 6 ? nm.slice(0, 5).join(', ') + ' 외 ' + (nm.length - 5) + '명과' : nm.join(', ') + ((nm[nm.length - 1].charCodeAt(nm[nm.length - 1].length - 1) - 44032) % 28 ? '과' : '와');
      end('방학이다!!', { win: true, next: -1, stars: [true, hit8 === 0, lives >= 3], tags: ['방학', '안 맞고', '하트 가득'], say: nm.length ? who + ' 함께 방학!' : '혼자서도 방학!', note: news, big: part ? '8교시까지' : undefined });
    } else end(title(), { big: part ? (stage <= 8 ? stage + '교시까지' : '방학 숙제 ' + (stage - 8) + '까지') : undefined, say: ENDS[Math.floor(Math.random() * ENDS.length)], note: news, also: stage >= 3 && stage <= 8 && stage > first ? [stage + '교시부터 다시', stage] : undefined });
  }

  // 손으로 그린 듯 조금씩 흔들리는 선
  function sketch(pts, seed, fill, stroke, w, open) {
    const q = Math.floor(t * 5) % 3; cx.beginPath();
    pts.forEach((p, i) => { const jx = (hash(seed + i * 7 + q * 3) - 0.5) * 2, jy = (hash(seed + i * 13 + q * 5) - 0.5) * 2; i ? cx.lineTo(p[0] + jx, p[1] + jy) : cx.moveTo(p[0] + jx, p[1] + jy); });
    if (!open) cx.closePath();
    if (fill) { cx.fillStyle = fill; cx.fill(); }
    if (stroke) { cx.strokeStyle = stroke; cx.lineWidth = w || 2.2; cx.stroke(); }
  }
  const box = (w, h) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  const circle = (r, n) => Array.from({ length: n || 12 }, (_, i) => [Math.cos(i / (n || 12) * 6.283) * r, Math.sin(i / (n || 12) * 6.283) * r]);
  const pen = (s, x, y, size, c) => { cx.font = `700 ${size}px Gaegu,sans-serif`; cx.textAlign = 'center'; cx.fillStyle = c || INK; cx.fillText(s, x, y); };

  function icon(k) {
    if (k === 'marker') sketch([[-6, -13], [6, -13], [6, 6], [3, 14], [-3, 14], [-6, 6]], 5, '#fff', INK);
    else if (k === 'eraser') { sketch(box(26, 15), 5, '#fff', INK); sketch([[-13, -7], [0, -7], [0, 7], [-13, 7]], 6, '#7fb2e5', INK); }
    else if (k === 'heart') pen('♥', 0, 10, 30, RED);
    else if (k === 'rapid') { sketch([[-13, -8], [12, -3], [13, 2], [-13, 0]], 5, RED, INK); sketch([[-13, 5], [14, 5], [14, 10], [-13, 10]], 6, '#fff', INK); }
    else if (k === 'homing') bird();
    else if (k === 'ruler') { cx.save(); cx.rotate(-0.6); rule(30); cx.restore(); }
    else if (k === 'wing') for (const d of [-7, 7]) sketch([[d, -11], [d + 7, 9], [d, 4], [d - 7, 9]], 5 + d, '#fff', INK, 2);
    else if (k === 'shield') bubble(13);
    else if (k === 'random') pen('?', 0, 11, 34, RED);
    else if (k === 'legend') { cx.save(); cx.rotate(0.6); sketch([[-6, -14], [6, -14], [6, 7], [0, 17], [-6, 7]], 5, '#ffb800', INK); sketch([[-6, -8], [6, -8]], 6, null, INK, 2, true); cx.restore(); }
    else if (k === 'gum') { sketch(circle(11, 9), 5, '#ff9eb8', INK); sketch([[8, 8], [13, 14]], 6, null, '#ff9eb8', 5, true); }
    else if (k === 'sleep') pen('zz', 0, 8, 26); else pen('-1', 0, 9, 27);
  }
  function bubble(q) { cx.beginPath(); cx.arc(0, 0, q, 0, 7); cx.fillStyle = 'rgba(140,205,240,.28)'; cx.fill(); cx.strokeStyle = '#5aa9d6'; cx.lineWidth = 2.4; cx.stroke(); cx.strokeStyle = '#fff'; cx.lineWidth = Math.max(2.5, q / 8); cx.beginPath(); cx.arc(0, 0, q * 0.72, 3.5, 4.5); cx.stroke(); }
  function bird() { sketch([[-3, 2], [-13, -8], [0, -4], [9, -12], [6, 0], [14, -2], [5, 8], [-6, 8]], 5, '#ffb3d1', INK, 2); }
  function rule(w) { sketch(box(w, 10), 5, '#ffcf6b', INK, 2); cx.strokeStyle = INK; cx.lineWidth = 1.4; cx.beginPath(); for (let x = -w / 2 + 6; x < w / 2 - 2; x += 6) { cx.moveTo(x, -5); cx.lineTo(x, 0); } cx.stroke(); }
  function note(c) { cx.save(); cx.lineJoin = cx.lineCap = 'round'; cx.beginPath(); cx.ellipse(0, 6, 5.5, 4, -0.4, 0, 7); cx.fillStyle = c; cx.fill(); cx.strokeStyle = INK; cx.lineWidth = 1.8; cx.stroke(); cx.beginPath(); cx.moveTo(4.6, 5); cx.lineTo(4.6, -10); cx.quadraticCurveTo(10, -8, 9, -2); cx.stroke(); cx.restore(); }
  // 남은 체력 막대와 지금 총알로 몇 발 남았는지. 방어력이 높으면 방패가 붙는다(왕눈이가 있으면 뚫린 방패)
  function gauge(f) {
    const w = f.k === 'boss' ? 130 : 52, y = -f.h / 2 - 15, left = Math.max(0, f.hp / f.max);
    sketch([[-w / 2, y - 4], [w / 2, y - 4], [w / 2, y + 4], [-w / 2, y + 4]], f.seed, '#fff', INK, 1.8);
    cx.fillStyle = left > 0.5 ? '#3f9d6b' : left > 0.25 ? '#f08a24' : RED; cx.fillRect(-w / 2 + 2, y - 2, (w - 4) * left, 4);
    if (f.ar >= 0.3) { const x = -w / 2 - 11; sketch([[x - 7, y - 8], [x + 7, y - 8], [x + 7, y + 2], [x, y + 9], [x - 7, y + 2]], f.seed, '#b9c4d6', INK, 1.8); if (F[8]) { cx.strokeStyle = RED; cx.lineWidth = 2.6; cx.beginPath(); cx.moveTo(x - 9, y - 10); cx.lineTo(x + 9, y + 10); cx.stroke(); } }
    cx.lineJoin = 'round'; cx.font = '700 19px Gaegu,sans-serif'; cx.textAlign = 'center'; cx.strokeStyle = '#fff'; cx.lineWidth = 5; const n = String(Math.max(0, Math.ceil(f.hp / hurtBy(f, shotPower()))));
    cx.strokeText(n, w / 2 + 15, y + 6); cx.fillStyle = INK; cx.fillText(n, w / 2 + 15, y + 6);
  }
  const lines = (s, y0, n, w, gap) => { for (let i = 0; i < n; i++) sketch([[-w, y0 + i * gap], [i === n - 1 ? w * 0.2 : w, y0 + i * gap]], s + i, null, '#8fa0c4', 1.8, true); };
  const dots = (pts, r, c) => { cx.fillStyle = c || INK; for (const p of pts) { cx.beginPath(); cx.arc(p[0], p[1], r, 0, 7); cx.fill(); } };

  function foe(f) {
    if (f.k === 'pen' && f.wait > 0) { cx.strokeStyle = 'rgba(217,54,62,.45)'; cx.lineWidth = 3; cx.setLineDash([10, 10]); cx.beginPath(); cx.moveTo(f.x, 0); cx.lineTo(f.x, H); cx.stroke(); cx.setLineDash([]); }
    if (f.beam) {
      const on = f.beam > 0.85; cx.lineCap = 'butt'; cx.strokeStyle = on ? RED : 'rgba(217,54,62,.45)'; cx.lineWidth = on ? 30 : 3; if (!on) cx.setLineDash([10, 10]);
      cx.beginPath(); cx.moveTo(f.x, f.y + 20); cx.lineTo(f.x, H + 20); cx.stroke(); cx.setLineDash([]);
      if (on) { cx.strokeStyle = '#ffd9d9'; cx.lineWidth = 12; cx.stroke(); } cx.lineCap = 'round';
    }
    cx.save(); cx.translate(f.x, f.y); const flash = f.hit > 0, col = c => flash ? (f.k === 'boss' ? '#fff8c9' : HI) : c, bg = col('#fff'), s = f.seed;
    if (f.z) { if (f.y > -10) gauge(f); cx.scale(f.z, f.z); }
    if (f.k === 'sheet') {
      cx.rotate(Math.sin(f.t * 3 + s) * 0.12); sketch(box(34, 42), s, bg, INK);
      for (let i = 0; i < 3; i++) sketch([[-11, -6 + i * 9], [i === 2 ? 3 : 11, -6 + i * 9]], s + i, null, '#8fa0c4', 1.8, true);
      sketch([[-11, -14], [-2, -14]], s + 9, null, RED, 2.4, true);
    } else if (f.k === 'clock') {
      cx.rotate(Math.sin(f.t * 22) * 0.07);
      sketch([[-15, -13], [-19, -20], [-10, -21]], s, HI, INK); sketch([[15, -13], [19, -20], [10, -21]], s + 4, HI, INK);
      sketch(circle(17), s, bg, INK); sketch([[0, -10], [0, 0], [7, 4]], s, null, RED, 2.4, true);
      sketch([[-10, 14], [-14, 21]], s, null, INK, 2.4, true); sketch([[10, 14], [14, 21]], s, null, INK, 2.4, true);
    } else if (f.k === 'book') {
      sketch(box(52, 58).map(p => [p[0] + 4, p[1] + 4]), s, '#dfe6ee', INK); sketch(box(52, 58), s, col('#a9d7c0'), INK); sketch([[-18, -29], [-18, 29]], s, null, INK, 2, true);
      pen('수학', 5, 0, 21); pen('익힘', 5, 18, 16);
    } else if (f.k === 'pen') {
      sketch([[-7, -32], [7, -32], [7, 20], [0, 32], [-7, 20]], s, col('#f3a2a2'), RED, 2.4); sketch([[-7, 20], [7, 20]], s, null, RED, 2, true); sketch([[-7, -22], [7, -22]], s, null, RED, 2, true);
    } else if (f.k === 'sharp') {
      cx.rotate(clamp((f.x - px) * 0.002, -0.4, 0.4));
      sketch([[-8, -22], [8, -22], [8, 14], [2, 24], [2, 31], [-2, 31], [-2, 24], [-8, 14]], s, col('#8fc7e8'), INK); sketch([[-4, -30], [4, -30], [4, -22], [-4, -22]], s + 3, '#fff', INK, 2); sketch([[-8, 6], [8, 6]], s, null, INK, 2, true); sketch([[8, -18], [12, -16], [12, -2]], s, null, INK, 2, true);
    } else if (f.k === 'compass') {
      cx.rotate(Math.sin(f.t * 2) * 0.25); sketch([[0, -18], [-17, 25]], s, null, INK, 5, true); sketch([[0, -18], [17, 25]], s + 2, null, col('#7f90ad'), 5, true);
      sketch([[-9, 6], [9, 6]], s, null, INK, 2, true); sketch(circle(9).map(p => [p[0], p[1] - 18]), s, bg, INK); dots([[-3, -19], [3, -19]], 1.6); sketch([[17, 25], [18, 31]], s, null, RED, 3, true);
    } else if (f.k === 'flask') {
      sketch([[-6, -25], [6, -25], [6, -8], [20, 20], [15, 25], [-15, 25], [-20, 20], [-6, -8]], s, bg, INK); const l = Math.sin(f.t * 4) * 2;
      sketch([[-12, 4 + l], [12, 4 - l], [18, 20], [14, 23], [-14, 23], [-18, 20]], s, '#8fd9a8', null); dots([[-6, 12], [6, 12]], 2.2); dots([[2, 0], [-3, -8]], 2.5, '#8fd9a8'); sketch([[-9, -26], [9, -26]], s, null, INK, 4, true);
    } else if (f.k === 'tin') {
      sketch(box(72, 34), s, col('#c3cbd9'), INK, 3.2); sketch([[-36, -5], [36, -5]], s, null, INK, 2, true); sketch(box(12, 8).map(p => [p[0], p[1] - 4]), s, HI, INK, 2); dots([[-30, 11], [30, 11], [-30, -12], [30, -12]], 2); sketch([[-20, 3], [-9, 6]], s, null, INK, 3, true); sketch([[20, 3], [9, 6]], s, null, INK, 3, true);
    } else if (f.k === 'card') { cx.rotate(Math.sin(f.t * 4) * 0.1); sketch(box(44, 32).map(p => [p[0] + 3, p[1] + 3]), s, '#ffd6e4', INK); sketch(box(44, 32), s, bg, INK); sketch(circle(4, 8).map(p => [p[0] - 15, p[1] - 9]), s, HI, INK, 1.8); pen('word', 3, 7, 18);
    } else if (f.k === 'crumb') { cx.rotate(Math.sin(f.t * 9 + s) * 0.3); sketch(circle(11, 7), s, col('#d9dde6'), INK); dots([[-4, -2], [4, -2]], 1.8); sketch([[-4, 5], [4, 5]], s, null, INK, 2, true);
    } else if (f.k === 'mini') { cx.rotate(f.t * 4); sketch(box(26, 20), s, col('#ffd6e4'), INK); pen('?', 0, 6, 17);
    } else if (f.k === 'speaker') {
      sketch(box(46, 58), s, col('#c9b6ea'), INK); sketch(circle(9).map(p => [p[0], p[1] - 15]), s, '#fff', INK); const q = 14 + Math.max(0, 0.3 - f.cd) * 12; sketch(circle(q).map(p => [p[0], p[1] + 10]), s, '#fff', INK); dots([[0, 10]], 5); dots([[-3, -16], [3, -16]], 1.8);
    } else if (f.k === 'paint') {
      cx.scale(f.vx > 0 ? 1 : -1, 1); sketch([[-26, -13], [14, -10], [14, 10], [-26, 13]], s, bg, INK); sketch([[-12, -12], [4, -11], [4, 11], [-12, 12]], s, '#ff9eb8', INK, 2); sketch([[14, -6], [22, -6], [22, 6], [14, 6]], s, HI, INK); dots([[8, -3], [8, 4]], 1.8);
    } else if (f.k === 'dict') {
      sketch(box(62, 66).map(p => [p[0] + 5, p[1] + 5]), s, '#e9e2cf', INK); sketch(box(62, 66), s, col('#b0524c'), INK, 3.2); sketch([[-20, -33], [-20, 33]], s, null, INK, 2.4, true); pen('국어', 6, -4, 23, '#fff'); pen('사전', 6, 19, 23, '#fff');
    } else if (f.k === 'ball') {
      cx.rotate(f.t * 5); sketch(circle(21, 16), s, col('#ffa94d'), INK, 2.6); sketch([[-21, 0], [21, 0]], s, null, INK, 2, true); sketch([[0, -21], [0, 21]], s, null, INK, 2, true); sketch([[-14, -15], [-7, 0], [-14, 15]], s, null, INK, 2, true); sketch([[14, -15], [7, 0], [14, 15]], s, null, INK, 2, true);
    } else if (f.k === 'globe') {
      sketch([[-14, 30], [14, 30]], s, null, INK, 5, true); sketch([[0, 18], [0, 30]], s, null, INK, 4, true); cx.beginPath(); cx.arc(0, -5, 27, -0.9, 2.2); cx.strokeStyle = INK; cx.lineWidth = 3; cx.stroke();
      sketch(circle(22, 16).map(p => [p[0], p[1] - 5]), s, col('#8cc9ec'), INK, 2.6); const m = Math.sin(f.t * 1.5) * 5; sketch([[-13 + m, -16], [-2 + m, -18], [2 + m, -7], [-6 + m, -1], [-13 + m, -6]], s, '#8fd9a8', INK, 1.8); sketch([[3 + m, 1], [11 + m, -2], [9 + m, 9], [4 + m, 9]], s, '#8fd9a8', INK, 1.8);
    } else if (f.k === 'locker') {
      sketch(box(60, 84), s, col('#9fb0c9'), INK, 3.6); sketch(box(48, 72), s + 3, null, INK, 2); lines(s, -26, 3, 14, 7); sketch(box(10, 14).map(p => [p[0] + 14, p[1] + 6]), s, HI, INK, 2); dots([[-14, 2], [-2, 2]], 2.6); sketch([[-14, 14], [-2, 14]], s, null, INK, 3, true);
    } else if (f.k === 'calc') {
      sketch(box(48, 62), s, col('#5b6b8c'), INK, 3); sketch(box(38, 15).map(p => [p[0], p[1] - 19]), s, '#cfe8c4', INK, 2); pen(f.beam ? '!!!' : '8282', 0, -13, 17); for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { cx.fillStyle = x === 2 ? '#ffa94d' : '#fff'; cx.fillRect(-18 + x * 13, -5 + y * 11, 9, 7); }
    } else flyBoss(cx, bi(), { s, q: Math.floor(t * 5) % 3, mad: f.hp < f.max * 0.35, ext: (f.long || 0) * 70, flash, stage });
    cx.restore();
  }

  function shotBad(b) {
    cx.save(); cx.translate(b.x, b.y);
    if (b.k === 'lead') { cx.rotate(Math.atan2(b.vy, b.vx)); cx.lineCap = 'round'; cx.strokeStyle = '#fff'; cx.lineWidth = 10; cx.beginPath(); cx.moveTo(-9, 0); cx.lineTo(6, 0); cx.stroke(); cx.strokeStyle = RED; cx.lineWidth = 5; cx.stroke(); }
    else if (b.k === 'wave') { cx.rotate(Math.atan2(b.vy, b.vx)); cx.lineCap = 'round'; for (const [c, w] of [['#fff', 9], [RED, 4]]) { cx.strokeStyle = c; cx.lineWidth = w; cx.beginPath(); cx.arc(-8, 0, 12, -0.9, 0.9); cx.stroke(); cx.beginPath(); cx.arc(-10, 0, 6, -0.9, 0.9); cx.stroke(); } }
    else if (b.k === 'gi') { cx.lineCap = cx.lineJoin = 'round'; cx.beginPath(); cx.moveTo(-16, -3); cx.lineTo(5, -3); cx.lineTo(5, 14); cx.strokeStyle = '#fff'; cx.lineWidth = 11; cx.stroke(); cx.strokeStyle = RED; cx.lineWidth = 5; cx.stroke(); }
    else if (b.k === 'chalk') { cx.rotate(b.t * 13); sketch(box(32, 11), 3, b.c, RED, 2.8); sketch([[-8, -5], [-8, 5]], 4, null, RED, 1.8, true); }
    else if (b.k === 'drop') sketch(circle(11 + Math.sin(b.t * 20) * 1.5, 10), 4, '#8fd9a8', RED, 2.6);
    else if (b.k === 'paint') { cx.globalAlpha = b.t > 5 ? 6 - b.t : 1; sketch(circle(17, 9), b.r, b.c, RED, 2.4); }
    else { cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(0, 0, 11, 0, 7); cx.fill(); sketch([[-7, -7], [7, 7]], 1, null, RED, 4, true); sketch([[7, -7], [-7, 7]], 2, null, RED, 4, true); }
    cx.restore();
  }

  // 교시마다 공책이 바뀐다: 원고지, 모눈, 점, 영어 4선, 스케치북, 체육관, 지도, 답안지
  function paper() {
    const n = (stage - 1) % 8;
    cx.fillStyle = ['#fbf6ee', '#f7f8f3', '#f2f8f3', '#f7f7fb', '#fbfaf5', '#fbf1df', '#f3f6ec', '#fdf3f1'][n]; cx.fillRect(-20, -20, W + 40, H + 40);
    const row = (g, c, skip, w) => { cx.strokeStyle = c; cx.lineWidth = w || 1; cx.beginPath(); for (let i = -1, o = scroll % (g * (skip || 1)); i * g < H + g * 5; i++) { const y = i * g + o - g; cx.moveTo(0, y); cx.lineTo(W, y); } cx.stroke(); };
    const col = (g, c) => { cx.strokeStyle = c; cx.lineWidth = 1; cx.beginPath(); for (let x = X0 % g; x < W; x += g) { cx.moveTo(x, 0); cx.lineTo(x, H); } cx.stroke(); };
    if (n === 0) { col(30, '#efcfc6'); row(40, '#efcfc6'); }
    else if (n === 1) { col(26, '#cfe0e8'); row(26, '#cfe0e8'); }
    else if (n === 2) { cx.fillStyle = '#b9d6c2'; for (let y = scroll % 26 - 26; y < H; y += 26) for (let x = X0 % 26; x < W; x += 26) cx.fillRect(x - 1, y - 1, 2.5, 2.5); }
    else if (n === 3) { for (let y = scroll % 80 - 80; y < H; y += 80) for (let i = 0; i < 4; i++) { cx.fillStyle = i === 2 ? '#f0b8bd' : '#cdd6ee'; cx.fillRect(0, y + i * 14, W, 1.2); } }
    else if (n === 4) { cx.globalAlpha = 0.35; for (let i = 0; i < 7; i++) { cx.fillStyle = ['#ffd3df', '#ffe7a8', '#cfe6ff'][i % 3]; cx.beginPath(); cx.ellipse(hash(i) * W, (hash(i + 9) * (H + 160) + scroll) % (H + 160) - 80, 46, 34, i, 0, 7); cx.fill(); } cx.globalAlpha = 1; }
    else if (n === 5) { col(65, '#f0dcb8'); cx.strokeStyle = '#eccb93'; cx.lineWidth = 4; const y = scroll % (H + 260) - 130; cx.beginPath(); cx.arc(W / 2, y, 90, 0, 7); cx.moveTo(0, y); cx.lineTo(W, y); cx.stroke(); }
    else if (n === 6) { row(70, '#d6dfc4'); cx.strokeStyle = '#d6dfc4'; for (let i = -3; i < 4; i++) { cx.beginPath(); cx.ellipse(W / 2, H / 2, Math.abs(i) * 80 + 1, H * 0.8, 0, 0, 7); cx.stroke(); } }
    else { cx.strokeStyle = '#f0c0ba'; cx.lineWidth = 1.2; for (let y = scroll % 44 - 44; y < H; y += 44) for (let x = X0 % 39 + 20; x < W; x += 39) { cx.beginPath(); cx.ellipse(x, y, 6, 11, 0, 0, 7); cx.stroke(); } }
  }

  // 말풍선: 보스 아래, 화면 위쪽 절반 안에서만
  function bubble2(b) {
    cx.font = '700 22px Gaegu,sans-serif'; const w = Math.min(FIELD - 12, cx.measureText(b.s).width + 24), h = 32, x = clamp(b.x, X0 + w / 2 + 6, X1 - w / 2 - 6), y = Math.min(b.y + 75 + 24, H / 2 - 22);
    cx.globalAlpha = Math.min(1, b.t * 4) * 0.94; cx.lineJoin = 'round';
    sketch([[x - w / 2, y - h / 2], [x - 10, y - h / 2], [clamp(b.x, x - w / 2 + 14, x + w / 2 - 14), y - h / 2 - 11], [x + 6, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]], 9, '#fffdf2', INK, 2.4);
    cx.textAlign = 'center'; cx.fillStyle = INK; cx.fillText(b.s, x, y + 7); cx.globalAlpha = 1;
  }

  function draw() {
    if (W !== lw) { layout(); px = clamp(px, X0 + 18, X1 - 18); py = clamp(py, 90, H - 40); }
    paper();
    if (X0 > 1) { cx.fillStyle = 'rgba(43,58,103,.12)'; cx.fillRect(0, 0, X0, H); cx.fillRect(X0 + FIELD, 0, X0, H); }
    for (const o of stars) { cx.fillStyle = '#ffb800'; cx.strokeStyle = INK; cx.lineWidth = 1.4; cx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * 0.628 - 1.57, q = i % 2 ? 3.6 : 8; cx.lineTo(o.x + Math.cos(a) * q, o.y + Math.sin(a) * q); } cx.closePath(); cx.fill(); cx.stroke(); }
    for (const i of items) {
      cx.save(); cx.translate(i.x, i.y); cx.rotate(Math.sin(t * 4) * 0.15);
      const evil = CURSES[i.k] || i.k === 'minus'; if (i.k === 'legend') { cx.globalAlpha = 0.5; sketch(circle(31 + Math.sin(t * 9) * 3, 9), 7, '#ffb800', null); cx.globalAlpha = 1; }
      if (i.k === 'snack') { sketch(circle(21, 12), 3, '#fffdf2', INK, 2.2); cx.scale(1.35, 1.35); castSnack(cx, i.s, 0, 0); }
      else { sketch(evil ? circle(23, 6) : circle(23, 14), 3, evil ? '#aaa3b8' : i.k === 'random' ? '#fff' : HI, i.k === 'random' ? RED : INK, i.k === 'random' ? 3 : 2.2); icon(i.k); }
      cx.restore();
    }
    cx.lineCap = 'round'; cx.lineJoin = 'round';
    cx.strokeStyle = F[1] ? '#ffb000' : HI; cx.lineWidth = (level > 1 ? 8 : 6) + (F[1] ? 1.5 : 0); cx.beginPath(); for (const s of shots) if (!s.k) { cx.moveTo(s.x, s.y); cx.lineTo(s.x - s.vx * 0.02, s.y + 12); } cx.stroke();
    cx.strokeStyle = INK; cx.lineWidth = level >= 5 ? 3.8 : 2.4; cx.stroke();
    for (const s of shots) if (s.k) { cx.save(); cx.translate(s.x, s.y); if (s.k === 'ruler') rule(48); else if (s.k === 'note') note(castTint(CAST[6])); else { cx.scale(0.8, 0.8); bird(); } cx.restore(); }
    foes.forEach(foe);
    if (buff.legend) { const w = 60 + Math.sin(t * 30) * 5; ['#ff9eb8', '#ffb35c', '#ffe94a', '#8fd9a8', '#8cc9ec', '#c79bff'].forEach((c, i) => { cx.fillStyle = c; cx.globalAlpha = 0.8; cx.fillRect(px - w / 2 + i * w / 6, -20, w / 6 + 0.5, py); }); cx.globalAlpha = 1; }
    for (const b of bubs) bubble2(b);
    for (const x of fxs) {
      const a = x.t / x.m;
      if (x.k === 'ring') { cx.globalAlpha = a * 0.8; cx.strokeStyle = x.c; cx.lineWidth = 6 * a + 1; cx.beginPath(); cx.arc(x.x, x.y, x.r * (1 - a * a), 0, 7); cx.stroke(); cx.globalAlpha = 1; }
      else if (x.k === 'shout') { cx.globalAlpha = a * 0.55; cx.font = `700 ${Math.round(34 + (1 - a) * 70)}px Gaegu,sans-serif`; cx.textAlign = 'center'; cx.lineJoin = 'round'; cx.lineWidth = 6; cx.strokeStyle = '#fff'; cx.strokeText(x.s, W / 2, H * 0.4); cx.fillStyle = castTint(CAST[0]); cx.fillText(x.s, W / 2, H * 0.4); cx.globalAlpha = 1; }
    }
    // 친구 비행기: 내 비행기 양옆, 총알보다 아래에
    cx.globalAlpha = 0.92; friends.forEach(id => { const p = fpos(id); flyPlane(cx, id, p.x, p.y, p.a); }); cx.globalAlpha = 1;
    if (!(safe && !buff.legend && Math.floor(t * 12) % 2)) {
      cx.save(); cx.translate(px, py); sketch([[0, -28], [21, 20], [0, 9], [-21, 20]], 1, '#fff', INK, 2.6); sketch([[0, -28], [5, 16], [0, 9]], 2, '#d5deea', INK, 2);
      if (buff.wing) for (const d of [-38, 38]) sketch([[d, -8], [d + 10, 16], [d, 10], [d - 10, 16]], 9 + d, '#fff', INK, 2.2);
      if (curse.gum) sketch([[-16, 18], [-9, 27], [0, 20], [9, 28], [16, 18]], 8, '#ff9eb8', INK, 2);
      if (curse.sleep) pen('zz', 26, -18, 22);
      if (shield) bubble(38);
      cx.restore();
    }
    drawPuffs();
    for (const b of bad) if (b.warn && !b.fell) { cx.strokeStyle = 'rgba(217,54,62,.55)'; cx.lineWidth = 3; cx.setLineDash([9, 9]); cx.beginPath(); cx.moveTo(b.tx, b.y); cx.lineTo(b.tx, H); cx.stroke(); cx.setLineDash([]); }
    for (const x of texts) { cx.globalAlpha = Math.min(1, x.t * 3); pen(x.s, x.x, x.y, x.s.length > 4 ? 32 : 25, x.c); } cx.globalAlpha = 1;
    bad.forEach(shotBad);
    if (F[2]) {   // 하품: 총알마다 z가 붙는다(한 번에 그린다)
      cx.lineJoin = cx.lineCap = 'round'; cx.beginPath(); for (const b of bad) { const x = b.x + 7, y = b.y - 20; cx.moveTo(x, y); cx.lineTo(x + 8, y); cx.lineTo(x, y + 8); cx.lineTo(x + 8, y + 8); }
      cx.strokeStyle = '#fff'; cx.lineWidth = 5.5; cx.stroke(); cx.strokeStyle = INK; cx.lineWidth = 2.2; cx.stroke();
    }
    if (spin) { cx.save(); cx.translate(px, py - 64); sketch(circle(26, 14), 3, '#fff', RED, 3); icon(['legend', 'minus', 'heart', 'gum', 'rapid', 'sleep'][Math.floor(t * 14) % 6]); cx.restore(); }
    if (wipe) { cx.fillStyle = `rgba(255,255,255,${wipe * 0.8})`; cx.fillRect(-20, -20, W + 40, H + 40); }
    if (banner && ph === 'play') { cx.globalAlpha = Math.min(1, banner * 2); pen(bannerS || title(), W / 2, H * 0.3, 46); cx.globalAlpha = 1; }
    if (t < 4 && ph === 'play' && !lunchT) pen('아무 데나 대고 밀어요', W / 2, Math.min(H - 40, H * 0.9), 25);
    if (lunchT > 0) for (let k = 0; k < 4; k++) { cx.save(); cx.translate(W / 2 + (k - 1.5) * 44, 128); cx.globalAlpha = got4[k] ? 1 : 0.35; sketch(circle(18, 10), 3, '#fffdf2', got4[k] ? '#3f9d6b' : INK, got4[k] ? 3 : 1.8); castSnack(cx, k, 0, 0); cx.restore(); }
    if (lunchT > 11) pen('넷 다 먹으면 하트!', W / 2, 176, 26);
    if (ph === 'vac') { const b = Math.abs(Math.sin(vt * 5)) * 8; pen('방학이다!!', W / 2, H * 0.27 - b, 66, RED); }
    if (ph === 'cards') drawCards();
  }
  function wrap(s, mw) { const L = []; let c = ''; for (const ch of s) { if (c && cx.measureText(c + ch).width > mw) { L.push(c); c = ch === ' ' ? '' : ch; } else c += ch; } if (c) L.push(c); return L; }
  function drawCards() {
    const a = Math.min(1, ct / 0.35), n = cardSet.length, ok = ready(), vac = ck === 'vac', c0 = cardBox(0, n);
    cx.fillStyle = `rgba(30,40,70,${0.4 * a})`; cx.fillRect(-20, -20, W + 40, H + 40);
    cx.globalAlpha = a; pen(vac ? '방학이다!!' : ck === 'start' ? '친구를 고르세요' : '쉬는 시간', W / 2, c0.y - 38, 50, '#fffdf2');
    if (!vac && !friends.length && ck !== 'start') pen('누구랑 같이 날까?', W / 2, c0.y - 14, 24, '#ffe94a');
    if (ck === 'start') pen(Math.min(3, first - 1) - pickLeft + 1 + ' / ' + Math.min(3, first - 1), W / 2, c0.y - 10, 24, '#ffe94a');
    for (let i = 0; i < n; i++) {
      const c = cardBox(i, n), id = cardSet[i], k = vac ? null : CAST[id], dy = (1 - a) * (1 - a) * 30 + i * 4 * (1 - a);
      cx.globalAlpha = (ok ? 1 : 0.65) * a; cx.save(); cx.translate(0, dy);
      rr(c.x, c.y, c.w, c.h, 14); cx.fillStyle = pressed === i ? '#fff3b0' : '#fffdf2'; cx.fill(); cx.strokeStyle = INK; cx.lineWidth = 3; cx.stroke();
      const fy = c.y + c.h / 2;
      if (vac) {
        cx.fillStyle = i ? '#cfe6ff' : '#ffe3ec'; cx.beginPath(); cx.arc(c.x + 40, fy, 27, 0, 7); cx.fill(); cx.strokeStyle = INK; cx.lineWidth = 2; cx.stroke();
        if (i) { cx.save(); cx.translate(c.x + 40, fy + 2); cx.scale(0.9, 0.9); sketch([[0, -28], [21, 20], [0, 9], [-21, 20]], 1, '#fff', INK, 2.6); sketch([[0, -28], [5, 16], [0, 9]], 2, '#d5deea', INK, 2); cx.restore(); }
        else castHead(cx, CAST[friends.length ? friends[0] : 0], c.x + 40, fy, 1.0, 7);
      } else { cx.fillStyle = k.col; cx.beginPath(); cx.arc(c.x + 40, fy, 28, 0, 7); cx.fill(); cx.strokeStyle = INK; cx.lineWidth = 2; cx.stroke(); castHead(cx, k, c.x + 40, fy + 1, 1.1); }
      const nm = vac ? ['방학하기', '방학 숙제 하기'][i] : k.name, hp = vac ? '' : FLY_HELP[id][0], ds = vac ? ['여기서 끝! 친구들과 방학이다', '그대로 계속 날아간다. 끝없이'][i] : FLY_HELP[id][1];
      cx.textAlign = 'left'; cx.fillStyle = INK; cx.font = "24px 'Do Hyeon',sans-serif"; cx.fillText(nm, c.x + 78, c.y + 31);
      if (hp) { const w = cx.measureText(nm).width; cx.font = '700 22px Gaegu,sans-serif'; cx.fillStyle = RED; cx.fillText(hp, c.x + 78 + w + 10, c.y + 31); }
      cx.font = "17px 'Do Hyeon',sans-serif"; cx.fillStyle = '#4a5d8c'; wrap(ds, c.w - 90).slice(0, 2).forEach((l, j) => cx.fillText(l, c.x + 78, c.y + 55 + j * 21));
      cx.restore();
    }
    cx.globalAlpha = 1;
  }

  const go = (dx, dy) => { const slow = curse.gum ? 0.45 : 1; dx *= slow; dy *= slow; px = clamp(px + dx, X0 + 18, X0 + FIELD - 18); py = clamp(py + dy, 90, H - 40); };
  // 퍼즐 그림용 정지 장면: [적, x, y] 목록과 [아이템, x, y] 목록
  function still(n, x, y, fs, its) {
    stage = n; banner = 0; t = 9; safe = 0; px = x; py = y; shots = []; stars = []; foes = [];
    for (const [k, a, b] of fs) { const f = add(k, a, b); f.t = 1 + a / 90; f.wait = 0; f.vx = f.vx || 1; }
    items = (its || []).map(i => ({ k: i[0], x: i[1], y: i[2] })); return { draw };
  }

  // 시작: 처음, 이어서, 늦은 교시(친구를 먼저 고른다)
  if (rs) {
    friends.forEach(id => fpos(id)); if (rs.c) { stage = rs.n - 1; openCards('break'); showHud(); } else if (rs.l) { stage = 4; lunchStart(); } else begin(rs.n);
  } else if (first > 1) {
    level = Math.min(4, 1 + Math.floor(first / 2)); stage = first; pickLeft = Math.min(3, first - 1); banner = 0; openCards('start');
  } else begin(1);
  if (!bare && !rs) flyNowClear();   // 새로 시작하면 이어서 하던 판은 없어진다

  return { update, draw, still, down(x, y) {
    last = [x, y]; fxy = [x, y]; press0 = [x, y];
    if (ph === 'cards') { const ok = ready(); pressed = ok ? hitCard(x, y) : -1; if (!ok) held = true; }
  }, up() {
    const was = pressed; held = false; pressed = -1; last = null; if (ph === 'cards' && was < 0) quiet = ct;
    if (ph === 'cards' && !over() && was >= 0 && hitCard(fxy[0], fxy[1]) === was) choose(was);
  }, move(x, y) {
    fxy = [x, y];
    if (ph === 'cards') { if (pressed >= 0 && (hitCard(x, y) !== pressed || Math.hypot(x - press0[0], y - press0[1]) > 16)) pressed = -1; return; }
    if (last) { go((x - last[0]) * 1.35, (y - last[1]) * 1.35); last = [x, y]; }
  },
    keys(k, dt) { if (ph === 'cards') return; go(((k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0)) * 380 * dt, ((k.ArrowDown ? 1 : 0) - (k.ArrowUp ? 1 : 0)) * 380 * dt); },
    key(k, d) { if (d && ph === 'cards' && ready() && /^[1-3]$/.test(k) && +k <= cardSet.length) choose(+k - 1); },
    score: () => score, unit: '점', get best() { return (first > 1 ? 'fly2p-' : 'fly2-') + mode; },
    test: { go, drop, take, gamble, begin, put, give: k => items.push({ x: px, y: py, k }), god: () => { lives = 3; safe = 0.5; }, set: (n, lv) => { level = lv; begin(n); }, jump: s => { st = s; }, waveTime,
      state: () => ({ px, py, lives, level, t, st, stage, foes, bad, items, boss, H, buff, shield, curse, stars, ph, ck, friends, lunchT, sv: F[2] ? 0.82 : 1, got4, newStamps, first, hitsN }),
      cards: () => ({ ph, ck, set: cardSet.slice(), ready: ready(), n: cardSet.length, box: cardSet.map((_, i) => cardBox(i, cardSet.length)) }), pick: i => choose(i), skip: () => advance(), join: id => { joinFriend(id); }, ct: () => ct, bossDie: () => { if (boss) { boss.hp = 0; kill(boss); } }, fk, F: () => F } };
};

// ── 시간표: 맛과 교시 고르기. 이어서 하기, 새로 시작, 가 본 교시부터 시작
let flyAsk = '';   // 이어할 판이 있을 때 한 번 더 눌러 확인하는 단추
function plan() {
  openPage('plan'); flyAsk = '';
  const b = flyBook(), now = flyNow(), r = b.r[taste];
  document.querySelectorAll('[data-taste]').forEach(x => x.setAttribute('aria-pressed', x.dataset.taste === taste));
  $('planstars').textContent = '도장 ' + flyStamps(b) + '/24';
  const sc = record('fly2-' + taste), old = record('fly-' + taste);
  $('planbest').textContent = (sc ? '최고 ' + sc + '점' : '') + (sc && old ? ' · ' : '') + (old ? '예전 최고 ' + old + '점' : '');
  $('plannew').classList.remove('ask');
  $('plango').textContent = now ? (now.m === taste ? '' : TASTES[now.m] + ' ') + now.n + '교시부터 이어서 (친구 ' + FLY_CNT[now.f.length] + ')' : '시작! 1교시부터';
  if (now && now.n > 8) $('plango').textContent = (now.m === taste ? '' : TASTES[now.m] + ' ') + '방학 숙제로 이어서 (친구 ' + FLY_CNT[now.f.length] + ')';
  $('plannew').hidden = !now; $('plannew').textContent = '새로 시작';
  $('periods').innerHTML = FLY_B.map((p, i) => { const open = i < r, m = b.s[i];
    return '<button class="per' + (open ? '' : ' lock') + '" data-p="' + (i + 1) + '"' + (open ? '' : ' disabled') + ' aria-label="' + (i + 1) + '교시 ' + p[0] + (open ? ' ' + p[1] : '') + '"><canvas width="96" height="112"></canvas><span class="pn"><b>' + (i + 1) + '교시 ' + p[0] + '</b><i>' + (open ? p[1] : '???') + '</i></span><span class="sts">'
      + ['순', '보', '매'].map((n, k) => '<u class="st' + (m >> k & 1 ? ' on' : '') + (m >> (k + 3) & 1 ? ' gold' : '') + '" title="' + TASTES[FLY_TASTE[k]] + '">' + n + '</u>').join('') + '</span></button>'; }).join('');
  [...$('periods').querySelectorAll('canvas')].forEach((c, i) => {
    const g = c.getContext('2d'); g.scale(2, 2); g.translate(24, 33); g.scale(0.27, 0.27); flyBoss(g, i, { s: i * 5 + 3, stage: i + 1 });
    if (i >= r) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#8796b4'; g.fillRect(0, 0, 96, 112); }
  });
}
// 이어할 판이 있으면 새로 시작은 한 번 더 눌러야 한다
function flyStartNew(n, el) {
  if (flyNow() && flyAsk !== n) { flyAsk = n; el.classList.add('ask'); (el.querySelector('i') || el).textContent = '새로 시작할까요?'; setTimeout(() => { if (flyAsk === n && !$('plan').hidden) plan(); }, 4000); return; }
  start('fly', n === 'new' ? 1 : +n);
}
$('plango').onclick = () => start('fly', flyNow() ? 'keep' : 1);
$('plannew').onclick = e => flyStartNew('new', e.currentTarget);
$('periods').onclick = e => { const b = e.target.closest('[data-p]'); if (b && !b.disabled) flyStartNew(b.dataset.p, b); };
$('planback').onclick = () => menu();
document.querySelectorAll('[data-taste]').forEach(b => b.onclick = () => { taste = b.dataset.taste; save.set('taste', taste); plan(); });
