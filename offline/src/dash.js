// 런: 뒤에서 보며 세 갈래 길을 끝없이 달린다. 설계는 docs/games/dash.md.
// 파일의 짜임: ① 표 ② 길 만들기와 셈(그림이 없고 씨앗을 받는다. 봇이 노드에서 그대로 돌린다) ③ 그림 ④ Games.dash ⑤ 아지트.
// 바깥 이름은 DH_, dh, dashDen만 쓴다. 시험(test/dash*.cjs)이 아래 그림 표지 앞쪽만 떼어 돌리므로 그 앞에는 그림과 화면을 건드리는 줄을 두지 않는다.

// ── ① 표 ──
const DH_LANE = 104;   // 갈래 사이(발 높이에서)
const DH_V = [[0, 10], [12, 10.8], [40, 12.5], [80, 15.1], [110, 17], [140, 17], [220, 17]];   // 난이도 시계 T(초) → 빠르기(초속 m)
const DH_G = [[0, 1.6], [12, 1.5], [40, 1.2], [80, 1.0], [110, 0.95], [140, 0.9], [220, 0.82]];   // → 가로줄 간격(초)
const DH_KIND = [   // 가로줄의 모양과 T에 따른 비중
  ['rest', [[0, 40], [12, 22], [40, 10], [90, 6]]], ['one', [[0, 50], [12, 34], [40, 18], [90, 10]]], ['two', [[0, 0], [12, 12], [40, 26], [90, 30]]],
  ['low', [[0, 10], [12, 17], [40, 17], [90, 15]]], ['hang', [[0, 0], [12, 15], [40, 15], [90, 13]]], ['mix', [[0, 0], [20, 0], [40, 14], [90, 26]]]];
const DH_LINE = [[35, 1], [90, 0]];   // 분필 줄의 진하기
const DH_SPD = [0, 0.92, 1, 1.08], DH_JT = [0, 0.58, 0.62, 0.68], DH_JA = [0, 80, 90, 104], DH_LT = [0, 0.23, 0.17, 0.12], DH_HT = [0, 0.42, 0.38, 0.34], DH_CN = [0, 0, 10, 5];   // 기본능력 한~세 칸
const DH_SEE = 3.2, DH_LOW = 26, DH_TALL = 112, DH_DEEP = 0.04, DH_TUTG = 2.0, DH_DUCK = 0.65, DH_PLACE_M = 300, DH_HOLE_M = 140, DH_DIG_S = 13, DH_BACK = 12;
const DH_PLACES = {   // 장소: 이름, 문, 하늘·땅·모눈, 분필, 부류마다 놓이는 것(low 뛰어넘기, hang 숙이기, tall 비켜가기, mov 다가오는 것)
  yard: { name: '운동장', gate: '교문', sky: '#cfe9f5', gr: '#ead0a0', ln: '#cfae77', chalk: '#ffffff', low: ['cones', 'hurdle'], hang: ['flags'], tall: ['hoop', 'vault'], mov: 'soccer', movLow: 1, side: ['tree', 'swing', 'slide', 'seesaw', 'bench'], far: ['school'] },
  town: { name: '동네', gate: '동네 문', sky: '#ffe9d2', gr: '#c6ccd9', ln: '#a3adc2', chalk: '#ffffff', low: ['pots', 'box'], hang: ['awn'], tall: ['pole', 'mailbox'], mov: 'bike', movLow: 0, side: ['store', 'house', 'lamp', 'bunsik'], far: ['apart', 'office'] },
  hill: { name: '뒷산', gate: '등산로 문', sky: '#e2f5ea', gr: '#b5da95', ln: '#8fbd70', chalk: '#ffffff', low: ['log', 'mush'], hang: ['twig'], tall: ['tree', 'rock'], mov: 'boar', movLow: 0, side: ['tree', 'cloud'], far: ['mount'] },
  lunch: { name: '급식실', gate: '급식실 문', sky: '#fff1cf', gr: '#d5ebe3', ln: '#a9cdc1', chalk: '#ff9db8', low: ['tan', 'tray'], hang: ['ladle'], tall: ['waterer', 'fridge'], mov: 'cart', movLow: 0, side: ['table', 'stool', 'cooker', 'kettle'], far: [] },
  dig: { name: '땅속', gate: '굴', sky: '#3a2a2e', gr: '#8f6a50', ln: '#ad8566', chalk: '#fff6c9', wall: '#4d3630', low: ['stones', 'worm'], hang: ['root'], tall: ['rockd', 'gem'], mov: 'ball', movLow: 1, side: [], far: [] },
};
const DH_PNAME = ['yard', 'town', 'hill', 'lunch'];
// 부딪힌 것: [이름, 결과창의 한마디]
const DH_HIT = {
  cones: ['고깔', '고깔이 셋인데 셋 다 못 봤다'], hurdle: ['허들', '허들은 넘으라고 세워 둔 것이다'], flags: ['만국기', '온 나라 국기에 걸렸다'], hoop: ['농구대', '농구대에 머리로 골을 넣었다'], vault: ['뜀틀', '뜀틀은 돌아가는 게 빨랐다'], soccer: ['축구공', '공이 비켜 주기를 기다렸다'],
  pots: ['화분', '꽃이 더 놀랐다'], box: ['상자', '상자에 "깨지는 것"이라고 쓰여 있었다'], awn: ['차양', '떡볶이 냄새에 고개를 들었다'], pole: ['전봇대', '전봇대한테 이마로 인사했다'], mailbox: ['우체통', '하마터면 나를 부칠 뻔했다'], bike: ['자전거', '따르릉은 나한테 한 말이었다'], fence: ['울타리', '공사 중이라고 크게 쓰여 있었다'],
  log: ['통나무', '통나무는 누워서 쉬던 중이었다'], mush: ['버섯', '버섯이 모자인 줄 알았다'], twig: ['가지', '벌집이랑 눈이 마주쳤다'], tree: ['나무', '나무가 안 비켰다. 나무니까.'], rock: ['바위', '바위가 이겼다'], boar: ['멧돼지', '아기 멧돼지도 달리기 중이었다'],
  tan: ['귤', '귤은 하나씩만 가져가라고 했다'], tray: ['식판', '설거지가 늘었다'], ladle: ['국자', '국자가 이마를 떠먹었다'], waterer: ['정수기', '정수기에도 줄을 서야 한다'], fridge: ['냉장고', '냉장고 문은 닫혀 있었다'], cart: ['급식차', '오늘 급식은 나였다'],
  stones: ['돌멩이', '돌멩이가 여기 먼저 살았다'], worm: ['지렁이', '지렁이 허리를 밟을 뻔했다'], root: ['뿌리', '나무 발가락을 간지럽혔다'], rockd: ['바위', '땅속 바위는 이사를 안 간다'], gem: ['보석', '눈으로만 보라고 했다'], ball: ['둥근 돌', '돌도 데굴데굴 운동 중이었다'],
};
// 달리는 동안의 글 [머리글, 글, 우선순위(작을수록 먼저)]
const DH_TXT = {
  first: ['호각쌤', '줄 따라 한 바퀴만 뛰고 와', 0], second: ['이어 달리기', '넘어진 데서부터 이어 뛴다', 2],
  enter: [   // 첫째, 둘째, 셋째 바퀴의 동네, 뒷산, 급식실
    { town: '어? 줄이 교문 밖으로 나간다', hill: '줄이 산으로 올라간다', lunch: '줄이 급식실 뒷문으로 들어간다' },
    { town: '떡볶이집 손님들이 줄인 줄 알고 줄을 섰다', hill: '다람쥐가 줄넘기 줄인 줄 알고 넘는다', lunch: '배식 줄보다 긴 줄은 처음 본다' },
    { town: '분필 가루가 아직 따끈하다', hill: '저 앞에서 누가 부른다', lunch: '이리... 뭐라고?' }],
  lap: [['한 바퀴!', '그런데 줄이 또 있다'], ['두 바퀴!', '줄이 아직도 안 끝났다']],
  dig: ['땅속에도 줄이 있다', '두더지가 줄 밟지 말라고 한다', '땅속 분필은 야광이다'],
  end: ['이리와', '이리 와! 목이 쉬어서 글씨로 썼어', '끝에다 처음을 이어 놨어. 계속 뛰어!'],
};
const DH_PICKS = { horn: '확성기', star: '별사탕', whistle: '호루라기', bubble: '비눗방울' };

// 친구 스물넷: st 기본능력 [빠르기, 점프, 옆걸음, 코인](칸), price 값, ab 특수능력(켜지는 때 on과 효과 fx와 숫자), sp "이름: 한 줄", say 데려올 때 하는 말
// 같은 때에 같은 일을 하는 친구는 없다. 번호는 저장에 쓰니 바꾸지 않고 뒤에만 더한다. cast는 우리 반 번호(뒷모습), an은 동물 틀
const DH_PALS = [
  { n: '나', st: [2, 2, 2, 2], price: 0, cast: -1, ab: { on: 'time', first: 20, every: 60, fx: 'rush', len: 2.5 }, sp: '지각이다!: 1분에 한 번 깜짝 놀라 질주한다', say: '' },
  { n: '고함찬', st: [2, 3, 2, 1], price: 960, cast: 0, ab: { on: 'time', first: 18, every: 18, fx: 'clear', len: 2 }, sp: '비켜!!!!!: 18초마다 소리쳐 앞길을 치운다', say: '다 비켜!!!!! 아, 인사였어.' },
  { n: '최고봉', st: [3, 2, 1, 2], price: 3200, cast: 1, ab: { on: 'always', big: 20 }, sp: '큰 건 내 거: 큰 코인을 두 배로 친다', say: '내가 제일 비싸지? 그럴 줄 알았어.' },
  { n: '오졸려', st: [1, 2, 2, 3], price: 1760, cast: 2, ab: { on: 'idle', n: 3, again: 8, fx: 'sleep', len: 5 }, sp: '몽유병: 3초 가만있으면 자면서 다 통과한다', say: '자면서 뛰면... 안 돼...?' },
  { n: '금방가', st: [3, 1, 3, 1], price: 160, cast: 3, ab: { on: 'lane', again: 1.2, fx: 'thru', len: 0.6, short: 1, pull: 0.6 }, sp: '벌써 갔다: 옆으로 비키는 순간엔 안 부딪힌다', say: '벌써 출발했어. 따라와.' },
  { n: '조용희', st: [2, 2, 3, 1], price: 2240, cast: 4, ab: { on: 'duck', again: 9, fx: 'thru', len: 0.65, short: 1, per: 5 }, sp: '쉿: 숙이면 그림자가 되어 다 통과한다', say: '...뛸게.' },
  { n: '신나라', st: [2, 3, 1, 2], price: 480, cast: 5, ab: { on: 'band', fx: 'coin', v: 8, rate: 1.5 }, sp: '오히려 좋아: 반창고를 붙이면 그때부터 코인 1.5배', say: '넘어져도 신난다!' },
  { n: '도레미', st: [2, 2, 1, 3], price: 1440, cast: 6, ab: { on: 'chain', n: 8, gap: 1.5, fx: 'coin', v: 5 }, sp: '도레미파솔: 코인 여덟 개를 이어 먹으면 다섯 개 더', say: '발소리도~ 박자 맞춰~' },
  { n: '나또박', st: [1, 2, 3, 2], price: 1797, cast: 7, ab: { on: 'near', fx: 'coin', v: 5 }, sp: '0.1초 차이: 아슬하게 피할 때마다 코인 다섯 개', say: '1797개 맞네. 반올림은 안 해.' },
  { n: '왕눈이', st: [2, 1, 3, 2], price: 2400, cast: 8, ab: { on: 'always', keep: 1, line: 0.68 }, sp: '다 보여: 숨은 코인이 보인다. 분필 줄도 안 지워진다', say: '저기 저 끝까지 다 보여.' },
  { n: '방방이', st: [1, 3, 3, 1], price: 320, cast: 9, ab: { on: 'air', fx: 'hop', dy: 80, v: 8, low: 2 }, sp: '방방: 공중에서 한 번 더 톡! 나무도 넘는다', say: '서 있는 건 못 해. 뛰는 건 잘해!' },
  { n: '이리와', st: [2, 1, 2, 3], price: 0, cast: 10, ab: { on: 'time', first: 14, every: 14, fx: 'pull', len: 7, reach: 40 }, sp: '이리 와!: 14초마다 코인이 다 날아온다', say: '이리 와! 아니, 이제 내가 갈게.' },
  { n: '한입만', st: [1, 3, 1, 3], price: 1920, cast: 11, ab: { on: 'bite', again: 14, fx: 'coin', v: 8 }, sp: '한 입만: 낮은 것은 먹어 버린다', say: '저 통나무 한 입만.' },
  { n: '구르미', st: [1, 3, 2, 2], price: 2080, cast: 12, ab: { on: 'jump', again: 18, fx: 'fly', len: 2.2, v: 8 }, sp: '구름 타기: 구름이 뜨면 다음 점프로 올라탄다', say: '구름은 안 부딪혀.' },
  { n: '배고파', st: [3, 1, 1, 3], price: 1120, cast: 13, ab: { on: 'always', pick: 0.46 }, sp: '맛있는 냄새: 줍는 것이 두 배 자주 나온다', say: '저쪽에서 떡볶이 냄새 나.' },
  { n: '하하하', st: [3, 2, 2, 1], price: 1600, cast: 14, ab: { on: 'time', first: 14, every: 14, fx: 'swap', len: 5, v: 4 }, sp: '웃음보: 14초마다 높은 것이 웃다가 주저앉는다', say: '하하하! 달리기래! 하하하!' },
  { n: '차분해', st: [2, 2, 2, 2], price: 2560, cast: 15, ab: { on: 'pre', again: 30, grow: 1.25, fx: 'slow', v: 12, len: 0.8, k: 0.45 }, sp: '침착: 부딪히기 직전에 시간이 느려진다', say: '부딪혀도 괜찮아. 안 부딪히면 더 괜찮고.' },
  { n: '반가워', st: [3, 1, 2, 2], price: 240, an: 'dog', ab: { on: 'time', first: 10, every: 10, fx: 'bone', v: 14 }, sp: '킁킁: 10초마다 뼈다귀를 찾아낸다', say: '반가워! 또 반가워! 계속 반가워!' },
  { n: '왜불러', st: [2, 3, 2, 1], price: 1280, an: 'cat', ab: { on: 'land', again: 5, fx: 'thru', len: 1.2, short: 1 }, sp: '사뿐: 뛰었다 내려앉으면 잠깐 안 부딪힌다', say: '왜 불러. ...간식은 두고 가.' },
  { n: '또뛰어', st: [3, 3, 1, 1], price: 800, an: 'rabbit', ab: { on: 'jump', every: 3, fx: 'leap', apex: 170, dur: 1, v: 5 }, sp: '셋째는 높이: 세 번째 점프마다 나무보다 높이 뛴다', say: '한 번 뛰었으면 또 뛰어.' },
  { n: '안바빠', st: [1, 2, 2, 3], price: 1600, an: 'turtle', ab: { on: 'always', clock: 0.75, line: 0.42 }, sp: '안 바빠: 길이 남들보다 천천히 어려워진다', say: '천천히 가자. 어차피 끝이 없대.' },
  { n: '다모아', st: [2, 1, 3, 2], price: 1760, an: 'squirrel', ab: { on: 'place', fx: 'cheek' }, sp: '볼주머니: 새 장소에 닿으면 모은 코인의 4할을 더', say: '볼에 아직 자리 있어.' },
  { n: '지하실', st: [1, 3, 3, 1], price: 640, an: 'mole', ab: { on: 'always', home: 1 }, sp: '우리 집: 두더지 굴이 빠짐없이 나온다', say: '위에는 처음 와 봐. 너무 밝다.' },
  { n: '꿀단지', st: [2, 2, 1, 3], price: 2080, an: 'bear', ab: { on: 'coin', n: 70, fx: 'big', len: 4 }, sp: '꿀 힘: 코인 일흔 개마다 커져서 다 밀고 간다', say: '꿀 먹고 하자. 하나, 둘, 꿀!' },
];
const DH_SNACK = ['떡볶이', '붕어빵', '딸기우유', '귤'], DH_ASNACK = { dog: '뼈다귀', mole: '지렁이 젤리', rabbit: '당근', cat: '생선', turtle: '상추', squirrel: '도토리', bear: '꿀' };
const dhPrice = i => DH_PALS[i].price, dhSpName = i => DH_PALS[i].sp.split(': ')[0], dhSpLine = i => DH_PALS[i].sp.split(': ')[1];
const dhLerp = (L, x) => { if (x <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (x <= L[i][0]) return L[i - 1][1] + (L[i][1] - L[i - 1][1]) * (x - L[i - 1][0]) / (L[i][0] - L[i - 1][0]); return L[L.length - 1][1]; };
const dhPlaceOf = pn => DH_PLACES[DH_PNAME[((pn % 4) + 4) % 4]];

// 기록: coin 남은 코인, got 데려온 친구, me 고른 친구, lap 다 돈 바퀴, at [장소, 그 안의 m], tip 배운 것(1 옆 2 뛰기 4 숙이기 8 반창고), dug 땅속에 간 횟수, hi 아직 첫 판을 안 뛴 친구, runs 뛴 판
function dhBook() {
  let b = null; try { b = JSON.parse(save.get('dashbook')); } catch (e) {} b = b && typeof b === 'object' ? b : {};
  const n = DH_PALS.length, got = [...new Set((Array.isArray(b.got) ? b.got : []).map(v => Math.floor(+v)).filter(v => v > 0 && v < n))], at = Array.isArray(b.at) && DH_PNAME.includes(b.at[0]) ? [b.at[0], clamp(Math.floor(+b.at[1]) || 0, 0, DH_PLACE_M - 1)] : ['yard', 0];
  got.unshift(0); const k = { coin: clamp(Math.floor(+b.coin) || 0, 0, 9999999), got, me: got.includes(+b.me) ? +b.me : 0, lap: clamp(Math.floor(+b.lap) || 0, 0, 999), at, tip: (Math.floor(+b.tip) || 0) & 15, dug: Math.max(0, Math.floor(+b.dug) || 0),
    hi: (Array.isArray(b.hi) ? b.hi : []).map(v => Math.floor(+v)).filter(v => got.includes(v) && v > 0), runs: Math.max(0, Math.floor(+b.runs) || 0) };
  k.hi = [...new Set(k.hi)]; if (k.lap >= 3 && !got.includes(11)) { k.lap = 2; k.at = ['lunch', 270]; }   // 끝 장면을 못 보고 세 바퀴가 된 저장(마지막 굴 안에서 끝남)은 끝 바로 앞으로 돌린다. 안 그러면 이리와가 영영 안 온다
  return k;
}
const dhKeep = b => save.set('dashbook', JSON.stringify(b)), dhBest = i => record('dash-' + i);

// ── ② 길 만들기와 셈 ──
// 한 판. o: { seed, pal 친구, tip 배운 것, runs 뛴 판, dug 땅속 횟수, lap 다 돈 바퀴, at [장소, m], T 처음 시계, first 데려온 뒤 첫 판, best 그 친구의 기록, top 가장 먼 기록, noAb 능력 끔, noItems 줍는 것 끔 }
// 몸의 입력은 jump() duck() move(±1) touch()뿐이고, 일어난 일은 ev에 쌓인다.
function dhRun(o) {
  o = o || {};
  const P = DH_PALS[o.pal || 0], A = o.noAb ? {} : P.ab, [sp, jp, ln, cn] = o.st || P.st, SPD = DH_SPD[sp], JT = DH_JT[jp], JA = DH_JA[jp], LT = DH_LT[ln], HT = DH_HT[ln], CNN = DH_CN[cn];
  let seed = ((o.seed === undefined ? 1 : o.seed) >>> 0) || 1;
  const R = () => { seed = (seed * 1664525 + 1013904223) >>> 0; let x = seed; x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d); x ^= x >>> 12; x = Math.imul(x, 0x297a2d39); x ^= x >>> 15; return (x >>> 0) / 4294967296; };
  const rnd = (a, b) => a + R() * (b - a), pick = L => L[Math.floor(R() * L.length)], gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += R(); return (u - 3) / 0.7071; };
  const M0 = o.at ? o.at[1] : 0, I0 = o.at ? Math.max(0, DH_PNAME.indexOf(o.at[0])) : 0, PN0 = (o.lap || 0) * 4 + I0;
  const S = {
    P, pal: o.pal || 0, t: 0, T: o.T !== undefined ? o.T : (o.runs >= 3 ? 12 : 0), dist: 0, over: null, ev: [], pn: PN0, at: M0, lap: o.lap || 0, rows: [], coinsL: [], things: [], segs: [], lastZ: 0, path: 0, id: 0,
    lane: 0, lx: 0, y: 0, vy: 0, g: 0, duck: 0, jumpBig: false, arc: null, hov: 0, safe: 0, hurt: 0, tilt: 0, idle: 0, airUsed: false, buf: -9, landT: 9,
    fx: { rush: 0, big: 0, thru: 0, pull: 0, twice: 0, slow: 0, swap: 0, sleep: 0 }, thruShort: false, band: true, guard: 0, dig: null,
    coin: 0, coinF: 0, eatN: 0, carry: 0, extra: 0, pc: 0, rate: 1, mult: o.first ? 2 : 1, near: 0, used: 0, digs: 0, jumps: 0, unjumps: 0, ducks: 0, moves: 0, items: 0, digCoin: 0, digTotal: 0, bigs: 0, pops: 0, puds: 0, hits: 0,
    leftAt: -9, leftLane: 9, chain: 0, chainT: 9, ab: { cd: 0, n: 0, next: 0, scale: 1 }, runs: o.runs || 0, tut: null, fin: null, said: {}, meterMax: 1,
  };
  const ev = (k, x) => { S.ev.push(Object.assign({ k }, x)); };
  const paper = (head, text, pri, dur) => ev('paper', { head, text: text || '', pri: pri === undefined ? 9 : pri, dur: dur || (text ? 2.3 : 1.2) }), note = (text, x) => ev('note', Object.assign({ text }, x));
  const vq = () => dhLerp(DH_V, S.T) * SPD * (A.clock ? 1 : 1), vNow = () => vq() * (S.fx.rush > 0 ? 1.5 : 1);   // 길의 빠르기: 질주와 느려짐은 그리는 쪽에서 넣지 않는다
  const lineA = () => A.keep ? 1 : dhLerp(DH_LINE, S.T);
  const strong = () => S.fx.rush > 0 || S.fx.big > 0, invuln = () => S.safe > 0 || strong() || S.fx.thru > 0 || S.fx.sleep > 0 || S.hov > 0 || !!S.arc;
  const clockRate = () => (S.runs < 3 ? 0.8 : 1) * (A.clock || 1);

  // ── 장소 조각 ── 가는 길을 300m씩 끊은 조각. 땅속도 조각이다
  const segAt = z => { let s = S.segs[0]; for (const q of S.segs) if (q.z0 <= z) s = q; else break; return s; };
  let holeMiss = 0;
  function newSeg(z0, pn, first) {
    const pi = ((pn % 4) + 4) % 4, s = { z0, pn, pi, id: DH_PNAME[pi], end: z0 + DH_PLACE_M, dig: false, hole: null, holeZ: z0 + DH_HOLE_M, holeDone: false, zone: null, pud: [], fin: false, lap: Math.floor(pn / 4) };
    const m0 = first ? M0 : 0;
    if (!(first && m0 > DH_HOLE_M)) {
      const forced = o.dug === 0 && !o.runs && first && !o.noFirstHole;
      s.hole = forced ? 'all' : A.home || holeMiss >= 2 ? 'yes' : R() < 0.5 ? 'yes' : null; holeMiss = s.hole ? 0 : holeMiss + 1;
    }
    if (pi === 1 && m0 <= 40) s.zone = { type: 'works', at: 40, left: 5, on: false, z0: 0, z1: Infinity, lane: 0 };
    if (pi === 2 && m0 <= 40) s.zone = { type: 'bridge', at: 40, left: 5, on: false, z0: 0, z1: Infinity, lane: 0 };
    if (pi === 3) s.pud = (R() < 0.5 ? [58, 205] : [58, 130, 238]).map(m => m + Math.floor(rnd(-6, 8))).filter(m => m >= m0 + 8 && Math.abs(m - DH_HOLE_M) > 22);
    if (pn === 12 && (o.lap || 0) < 3) s.fin = true;
    S.segs.push(s); return s;
  }
  const lastSeg = () => S.segs[S.segs.length - 1];
  function ensureSegs(z) { while (lastSeg().end <= z && !lastSeg().dig) newSeg(lastSeg().end, lastSeg().pn + 1); }
  newSeg(-M0, PN0, true);

  // ── 가로줄 만들기 ──
  S.quietZ = 0;
  const quiet = (z, v) => {
    if (z < S.quietZ) return true;
    for (const s of S.segs) {
      if (s.z0 > S.dist && Math.abs(z - s.z0) < 1.2 * v) return true;   // 장소가 바뀌는 앞뒤
      if (s.fin && z > s.z0 - 1.6 * v && z < s.z0 + 5.5 * v) return true;
      if (s.hole && !s.holeDone && !s.dig && z > s.holeZ - 1.5 * v && z < s.holeZ + 0.001 && S.tutDone()) return true;   // 굴 앞
    }
    return false;
  };
  const pickKind = () => { const L = DH_KIND.map(k => [k[0], dhLerp(k[1], S.T)]); let q = R() * L.reduce((a, k) => a + k[1], 0); for (const k of L) if ((q -= k[1]) <= 0) return k[0]; return 'rest'; };
  const lineLane = (was, p, q) => was + (p - was) * clamp((q - 0.15) / 0.4, 0, 1);   // 줄이 가로줄 0.15초 뒤부터 0.4초에 걸쳐 옮긴다
  let run = 0, sinceRest = 0, sinceBig = 0, noLane = -9, prevKind = '';
  S.lastZ = 2.4 * vq();
  S.tutDone = () => !S.tut || S.tut.done;
  // 처음 배우기: 저장 tip에 없는 것만 한 가지씩, 2.0초 간격으로. 사이마다 코인 다섯
  const TUT = [[1, 'side', '옆으로 쓱'], [2, 'low', '톡! 뛰어넘기'], [4, 'hang', '아래로 쓱! 숙이기']];
  S.tut = { list: o.noTut ? [] : TUT.filter(t => !((o.tip || 0) & t[0])), i: 0, tries: 0, row: null, done: false };
  S.tut.done = !S.tut.list.length;
  const mk = (z, g, extra) => Object.assign({ id: ++S.id, z, g, cells: ['.', '.', '.'], keys: [null, null, null], p: S.path, was: S.path, act: '.', kind: 'rest', v: 0, z0: z - g * vq(), place: segAt(z).id, pn: segAt(z).pn, dig: !!segAt(z).dig, vv: [0, 0, 0].map(() => Math.floor(R() * 2)), done: false, hit: false }, extra);
  function addCoin(z, l, w, up, h) { S.coinsL.push({ z, l, w: w || 1, up: !!up, got: false, fly: 0, id: ++S.id, h }); }
  function tutRow() {
    const T = S.tut;
    if (T.row) return 'wait';
    if (T.i >= T.list.length) { T.done = true; return false; }
    const [bit, kind, text] = T.list[T.i], v = vq(), z = Math.max(S.lastZ, S.dist) + DH_TUTG * v, r = mk(z, DH_TUTG);
    r.kind = 'tut-' + kind; r.tut = bit; S.path = S.path;
    if (kind === 'side') { const bl = S.lane; r.cells[bl + 1] = 'X'; r.keys[bl + 1] = pick(dhPlaceOf(r.pn).tall); r.was = bl; r.p = bl === 0 ? (R() < 0.5 ? -1 : 1) : 0; }
    else { const c = kind === 'low' ? 'J' : 'D'; r.cells = [c, c, c]; r.act = c; r.p = S.path; r.keys = [0, 1, 2].map(() => pick(dhPlaceOf(r.pn)[kind])); r.was = S.path; }
    S.path = r.p; S.lastZ = z; r.z0 = z - DH_TUTG * v; r.v = v; S.rows.push(r); T.row = r;
    for (let i = 0; i < 5; i++) { const q = 0.45 + i * 0.14; addCoin(r.z0 + q * v, lineLane(r.was, r.p, q), 1); }   // 손동작을 가리지 않게 앞쪽에
    note(text, { dur: 2.2, hint: 1 }); S.hintText = text; S.hintAt = S.t; return true;
  }
  // 새 가로줄 하나를 lastZ 뒤에 놓는다. 만들었으면 참
  function spawn() {
    const v = vq(), T0 = S.T;
    if (!S.tut.done) { const q = tutRow(); if (q === 'wait') return false; if (q) return true; }
    const prevSeg = segAt(S.lastZ);
    let g = dhLerp(DH_G, S.T) * (prevSeg.dig ? 1.3 : 1), z = Math.max(S.lastZ, S.dist) + g * v;
    ensureSegs(z + 1); let seg = segAt(z);
    // 땅속의 끝: 보물 상자와 용수철 버섯
    if (seg.dig && !seg.chest && seg.end > 0) {
      const cz = seg.end - 1.2 * v; if (z >= cz) {
        seg.chest = true; const r = mk(Math.max(cz, S.lastZ + 0.5 * v), g, { kind: 'chest', chest: S.path }); r.p = S.path; r.v = v; r.z0 = S.lastZ; S.rows.push(r); addCoin(r.z, S.path, 15, false);
        const e = mk(seg.end, 1.2, { kind: 'end', endRow: true }); e.v = v; e.z0 = r.z; S.rows.push(e); S.lastZ = seg.end; S.quietZ = Math.max(S.quietZ, seg.end + 2.3 * v); return true;
      }
    }
    if (z >= seg.end && seg.dig) { S.lastZ = seg.end; return true; }
    let was = S.path; const qz = quiet(z, v); let kind = qz ? 'rest' : pickKind();
    const lesson = S.tut.after && !qz && !(seg.zone && seg.zone.on && seg.zone.left > 0); if (lesson) { kind = 'one'; was = S.path = S.lane; }   // 셋을 배운 직후엔 멈춰 주지 않는 진짜 장애물 하나: 내 갈래가 막힌다
    const zn = seg.zone;
    let cells = ['.', '.', '.'], act = '.', special = null;
    // 푸딩, 굴
    if (!qz && seg.id === 'lunch' && !seg.dig && seg.pud.length && z >= seg.z0 + seg.pud[0] && S.tutDone()) { seg.pud.shift(); special = 'pud'; kind = 'rest'; }
    else if (!seg.dig && seg.hole && !seg.holeDone && z >= seg.holeZ && S.tutDone()) { seg.holeDone = true; special = 'hole'; kind = 'rest'; }
    // 공사 중과 외나무다리: 장소에 들어서 40m부터 가로줄 다섯
    if (zn && !zn.on && zn.left > 0 && !special && z >= seg.z0 + zn.at && !qz) { zn.on = true; zn.z0 = S.lastZ; if (zn.type === 'works') { zn.lane = was === 0 ? (R() < 0.5 ? -1 : 1) : -was; } else zn.lane = 0; S.zones.push(zn); }
    const zon = zn && zn.on && zn.left > 0 && !special ? zn : null;
    if (zon && zon.type === 'bridge') { const L = [['rest', 45], ['low', 30], ['hang', 25]]; let q = R() * 100; kind = 'rest'; for (const k of L) if ((q -= k[1]) <= 0) { kind = k[0]; break; } if (qz) kind = 'rest'; }
    if (prevKind === kind && (kind === 'low' || kind === 'hang') && run >= 1) kind = 'rest';
    if (sinceRest >= 10 && !special && !lesson && kind !== 'rest') kind = 'rest';
    run = prevKind === kind ? run + 1 : 0; prevKind = kind; sinceRest = kind === 'rest' ? 0 : sinceRest + 1;
    const mvLow = DH_PLACES[seg.dig ? 'dig' : seg.id].movLow;
    const move = () => { if (zon && zon.type === 'works') S.path = S.path === 0 ? -zon.lane : 0; else if (zon && zon.type === 'bridge') S.path = 0; else S.path = S.path === 0 ? (R() < 0.5 ? -1 : 1) : 0; };
    const side = () => { const q = R(); return q < 0.5 ? 'X' : q < 0.72 ? 'J' : q < 0.9 ? 'D' : mvLow ? 'L' : 'H'; };
    const mov = () => mvLow ? 'L' : 'H';
    if (kind === 'one') { move(); cells[was + 1] = lesson || R() < 0.75 ? 'X' : mov(); }
    if (kind === 'two') { if (R() < 0.75) move(); for (const k of [-1, 0, 1]) if (k !== S.path) cells[k + 1] = k === was ? 'X' : side(); }
    if (kind === 'low') { cells = ['J', 'J', 'J']; act = 'J'; }
    if (kind === 'hang') { cells = ['D', 'D', 'D']; act = 'D'; }
    if (kind === 'mix') { if (S.T > 60 && R() < 0.5) move(); act = R() < 0.55 ? 'J' : 'D'; for (const k of [-1, 0, 1]) cells[k + 1] = k === S.path ? act : R() < 0.7 ? 'X' : side(); }
    if (zon && zon.type === 'bridge') { S.path = 0; for (const k of [-1, 1]) cells[k + 1] = '.'; if (cells[1] !== 'J' && cells[1] !== 'D') cells[1] = '.'; act = cells[1] === '.' ? '.' : cells[1]; }
    if (zon && zon.type === 'works') cells[zon.lane + 1] = 'F';
    if (special) { cells = ['.', '.', '.']; act = '.'; }
    if (noLane > -2 && !special) { if (cells[noLane + 1] !== 'F') cells[noLane + 1] = '.'; }
    noLane = -9;
    act = cells[S.path + 1] === 'J' || cells[S.path + 1] === 'D' ? cells[S.path + 1] : '.';
    if (cells[S.path + 1] === 'X' || cells[S.path + 1] === 'L' || cells[S.path + 1] === 'H' || cells[S.path + 1] === 'F') { cells = ['.', '.', '.']; act = '.'; }   // 열린 갈래는 빈칸, 뛰어넘기, 숙이기만
    if (cells.some(c => c === 'L' || c === 'H')) { const k = cells.findIndex(c => c === 'L' || c === 'H'); noLane = k - 1; }
    const both = act !== '.' && S.path !== was; if (both) { g += 0.2; z = Math.max(S.lastZ, S.dist) + g * v; }
    const r = mk(z, g, { cells, p: S.path, was, act, kind: special || kind, v, z0: S.lastZ });
    r.place = segAt(z).id; r.pn = segAt(z).pn; r.dig = !!segAt(z).dig; if (seg.dig) r.place = 'dig';
    const pl = DH_PLACES[r.dig ? 'dig' : r.place];
    for (let k = 0; k < 3; k++) { const c = cells[k]; r.keys[k] = c === 'J' ? pick(pl.low) : c === 'D' ? pick(pl.hang) : c === 'X' ? pick(pl.tall) : c === 'L' || c === 'H' ? pl.mov : c === 'F' ? 'fence' : null; }
    if (special === 'hole') { const all = seg.hole === 'all'; r.hole = all ? 'all' : (() => { const L = [was - 1, was + 1].filter(k => Math.abs(k) <= 1); return pick(L); })(); S.holeRow = r; }
    if (special === 'pud') { const L = [was - 1, was + 1].filter(k => Math.abs(k) <= 1); r.pud = pick(L); S.quietZ = Math.max(S.quietZ, z + 2.3 * v); }
    if (zon) { zon.left--; if (!zon.left) { zon.z1 = z; } }
    if (zon && zon.type === 'bridge') r.bridge = true;
    S.lastZ = z; S.rows.push(r); if (lesson && cells[was + 1] === 'X') S.tut.after = false;
    // 코인: 앞 가로줄과 이 가로줄 사이. on 줄 위, side 옆 갈래(욕심), arc 뛰는 길
    const dg = !!r.dig, u = R(), onP = dg ? 0.64 : 0.34 + (A.line ? A.line - 0.34 : 0), sideP = 0.3;
    if (r.bridge) { for (let i = 0; i < 4; i++) addCoin(r.z0 + (0.3 + i * 0.13) * v, 0, 1); r.pat = 'bridge'; }
    else if (!special && u < onP) { r.pat = 'on'; const n = Math.min(dg ? 5 : 3, Math.floor((g - 0.6) / 0.13) + 1); for (let i = 0; i < n; i++) { const q = 0.3 + i * 0.13; addCoin(r.z0 + q * v, lineLane(was, r.p, q), 1); } }
    else if (!special && u < onP + sideP && (S.T > 6 || dg)) {
      const opt = [-1, 0, 1].filter(k => Math.abs(k - was) === 1 && Math.abs(k - r.p) <= 1 && !(zon && zon.type === 'works' && k === zon.lane)); if (opt.length && !zon || opt.length && zon && zon.type !== 'bridge') { r.pat = 'side'; r.sl = pick(opt); const n = Math.min(6, Math.max(2, Math.floor((g - 0.52) / 0.13))); r.sideN = n; for (let i = 0; i < n; i++) addCoin(r.z0 + (0.26 + i * 0.13) * v, r.sl, 1); }
    }
    if (act === 'J' && R() < 0.5 && !r.bridge) for (let i = 0; i < 4; i++) addCoin(r.z0 + (g - 0.2 + i * 0.13) * v, r.p, 1, true, 24 + JA * 0.75 * 4 * ((i + 0.5) / 4) * (1 - (i + 0.5) / 4));
    sinceBig += g;
    if (r.pat === 'side' && sinceBig > (dg ? 6 : 13)) { sinceBig = 0; const c = S.coinsL[S.coinsL.length - 1]; c.w = A.big || 10; c.big = 1; }
    // 줍는 것
    if (!o.noItems && !dg && r.pat === 'side' && S.t + (z - S.dist) / v >= S.itemAt) { const c = S.coinsL.splice(S.coinsL.length - 1 - Math.floor(r.sideN / 2), 1)[0], u2 = R() * 9; S.itemAt = S.t + rnd(20, 30) * (A.pick || 1) + (z - S.dist) / v - (S.t - S.t); const kind2 = u2 < 3 ? 'horn' : u2 < 6 ? 'star' : u2 < 8 ? 'whistle' : 'bubble'; S.things.push({ z: c.z, l: c.l, k: kind2, got: false, id: ++S.id }); }
    return true;
  }
  S.zones = []; S.itemAt = rnd(16, 24) * (A.pick || 1);
  S.first = o.runs === 0 && !(o.dug > 0);

  // ── 손 ──
  const wake = () => { if (S.fx.sleep > 0) { S.fx.sleep = 0; S.fx.thru = 0; S.fx.pull = 0; S.safe = Math.max(S.safe, 1); ev('wake'); } };
  S.touch = () => { S.idle = 0; wake(); };
  function inWorks(l) { return S.zones.some(z => z.type === 'works' && z.lane === l && S.dist >= z.z0 && S.dist <= z.z1 + 0.04 * vq()); }
  function inBridge() { return S.zones.some(z => z.type === 'bridge' && S.dist >= z.z0 + 0.15 * vq() && S.dist <= z.z1 + 0.04 * vq()); }
  // 배우는 장애물을 지나는 0.1초 남짓은 몸을 바꾸지 않는다: 옳게 해낸 뒤 이어 누른 손이 넘던 몸을 떨어뜨리면 멈춰 줄 틈이 없다
  const passing = () => { const r = S.tut.row; return !!r && !r.done && (r.z - S.dist) / vNow() <= DH_DEEP + 0.02; };
  S.move = d => {
    if (S.over || passing()) return false; S.touch(); const to = S.lane + d;
    if (to < -1 || to > 1 || inWorks(to) || inBridge()) { S.tilt = 0.25; ev('tilt', { d }); return false; }
    const again = S.t - S.leftAt < 0.4; S.leftAt = S.t; S.leftLane = S.lane; S.lane = to; S.moves++; ev('lane', { d }); if (!again) trig('lane'); return true;   // 좌우로 마구 문지르는 손에는 켜지지 않는다(한 번 비키면 켜진다)
  };
  const landIn = () => { const g = S.g || 1, vy = S.vy; return (vy + Math.sqrt(vy * vy + 2 * g * S.y)) / g; };
  S.snap = null;
  S.jump = () => {
    if (S.over || passing()) return false; S.touch();
    if (S.arc || S.hov > 0) return false;
    if (S.y > 0 || S.vy > 0) {   // 공중: 방방이의 한 번 더, 아니면 땅에 닿기 직전의 톡을 모아 둔다
      if (A.on === 'air' && !S.airUsed) { S.airUsed = true; S.g = S.g || 8 * JA / (JT * JT); S.vy = Math.sqrt(2 * S.g * A.dy + Math.max(0, S.vy) * Math.max(0, S.vy)); S.jumpBig = true; S.used++; abName(); ev('hop'); S.shake = 15; return true; }
      if (landIn() <= 0.14) S.buf = S.t; return false;
    }
    const ab0 = Object.assign({}, S.ab), jumps0 = S.jumps, coin0 = S.coinF;
    S.duck = 0; S.g = 8 * JA / (JT * JT); S.vy = 4 * JA / JT; S.y = 0.001; S.jumpBig = false; S.airUsed = false; S.jumps++; S.jumpAt = S.t; ev('jump'); trig('jump'); S.snap = { ab: A.on === 'jump' ? ab0 : null, jumps: jumps0, gain: S.coinF - coin0 }; return true;   // 되돌릴 것은 이 점프가 켠 것뿐이다. 그사이 먹은 코인과 때가 되어 켜진 능력은 그대로 둔다
  };
  S.unjump = () => { if (!passing() && S.snap && (S.y > 0 || S.vy > 0) && !S.arc && S.hov <= 0) { const sn = S.snap; if (sn.ab) S.ab = sn.ab; S.jumps = sn.jumps; S.jumpBig = false; S.coinF -= sn.gain; S.coin = Math.floor(S.coinF + 1e-9); S.vy = -Math.max(300, S.y / 0.06); S.drop = true; S.snap = null; S.unjumps++; ev('unjump'); } };
  S.duckDo = () => {
    if (S.over || passing()) return false; S.touch(); if (S.arc) return false;
    if (S.hov > 0) { S.hov = 0; endFx('hov'); }
    if (S.y > 0.5 || S.vy > 0) land(true);
    S.duck = DH_DUCK; S.ducks++; ev('duck'); trig('duck'); return true;
  };
  function land(quick) { const drop = S.drop; S.y = 0; S.vy = 0; S.drop = false; const bigJ = S.jumpBig; S.jumpBig = false; S.landT = 0; ev('land'); if (!drop) trig('land'); if (bigJ) S.safe = Math.max(S.safe, 0.6); if (S.t - S.buf <= 0.14 && !quick) { S.buf = -9; S.jump(); } }
  S.duckPress = S.duckDo;

  // ── 능력 ──
  function abName() { ev('ab', { name: S.P.sp.split(': ')[0] }); }
  function meter() {   // 점수판의 딱지가 얼마나 찼나(0~1)와 손으로 켜는 것이 준비됐나
    if (!A.on || A.on === 'always') return -1;
    if (A.on === 'time') return clamp(1 - S.ab.cd / A.every, 0, 1);
    if (A.on === 'coin') return clamp((S.eatN - (S.ab.next - A.n)) / A.n, 0, 1);
    if (A.on === 'chain') return clamp(S.ab.n / A.n, 0, 1);
    if (A.on === 'near') return 1; if (A.on === 'band') return S.band ? 0 : 1;
    if (A.on === 'idle') return S.ab.cd > 0 ? clamp(1 - S.ab.cd / A.again, 0, 1) : clamp(S.idle / A.n, 0, 1);
    return S.ab.cd > 0 ? clamp(1 - S.ab.cd / (A.again * S.ab.scale), 0, 1) : 1;
  }
  S.meter = meter; S.ready = () => A.on && !['always', 'time', 'coin', 'chain', 'near', 'band', 'place', 'idle'].includes(A.on) && S.ab.cd <= 0;
  function gain(n, how, big) {   // how: eat 길에서 먹음, 나머지는 덤
    if (how === 'eat') { S.eatN += n; S.pc += n; S.carry += n; while (CNN && S.carry >= CNN) { S.carry -= CNN; S.extra++; add(1 * S.rate); } }
    add(n * (S.fx.twice > 0 ? 2 : 1) * S.rate); if (S.dig) { S.digCoin += n; S.digTotal += n; }
    if (how === 'eat') { ev('coin', { n, big: !!big }); if (A.on === 'coin' && S.eatN >= S.ab.next) { S.ab.next += A.n; fire(); } }
    else ev('gain', { n: Math.round(n * (S.fx.twice > 0 ? 2 : 1) * S.rate * S.mult) });
  }
  function add(n) { S.coinF += n * S.mult; S.coin = Math.floor(S.coinF + 1e-9); }
  const blow = r => { r.blow = { t: S.t, cells: r.cells }; r.cells = ['.', '.', '.']; r.cleared = true; };   // 앞길이 치워진다. 치워지는 것이 날아가는 모습을 그리게 옛 칸을 남긴다
  function fire(info) {
    S.used++; abName(); const f = A.fx, v = vq();
    if (f === 'rush') S.fx.rush = Math.max(S.fx.rush, A.len);
    else if (f === 'big') S.fx.big = Math.max(S.fx.big, A.len);
    else if (f === 'thru') { S.fx.thru = Math.max(S.fx.thru, A.len); S.thruShort = !!A.short; if (A.pull) S.fx.pull = Math.max(S.fx.pull, A.pull); S.pullReach = 14; }
    else if (f === 'sleep') { S.fx.sleep = A.len; S.fx.thru = A.len; S.fx.pull = A.len; S.thruShort = false; S.pullReach = 14; }
    else if (f === 'clear') { for (const r of S.rows) if (!r.tut && r.z > S.dist && r.z < S.dist + A.len * v) blow(r); ev('clear'); }
    else if (f === 'pull') { S.fx.pull = Math.max(S.fx.pull, A.len); S.pullReach = A.reach; }
    else if (f === 'swap') S.fx.swap = Math.max(S.fx.swap, A.len);
    else if (f === 'slow') { S.fx.slow = A.len; gain(A.v, 'extra'); }
    else if (f === 'coin') { gain(A.v, 'extra'); if (A.rate) { S.rate = A.rate; note('코인 ' + A.rate + '배!'); } }
    else if (f === 'bone') { const l = clamp(S.lane + (S.lane === 0 ? (R() < 0.5 ? -1 : 1) : -S.lane), -1, 1); S.coinsL.push({ z: S.dist + 2 * v, l, w: A.v, up: false, got: false, fly: 0, id: ++S.id, bone: 1 }); }
    else if (f === 'fly') { S.hov = A.len; S.hovBig = 1; S.duck = 0; for (let i = 0; i < 8; i++) S.coinsL.push({ z: S.dist + (0.35 + i * 0.24) * v, l: S.lane, w: 1, up: true, got: false, fly: 0, id: ++S.id, fixed: 1, h: 150 }); S.vy = 0; S.g = 8 * JA / (JT * JT); }
    else if (f === 'leap') { S.g = 8 * A.apex / (A.dur * A.dur); S.vy = 4 * A.apex / A.dur; S.jumpBig = true; gain(A.v, 'extra'); }
    else if (f === 'cheek') { const n = Math.floor(S.placeBack * 0.4); if (n > 0) gain(n, 'extra'); }
  }
  function trig(on, info) {
    if (S.over || !A.on || A.on !== on) return;
    const ab = S.ab;
    if (on === 'time') return;
    if (on === 'jump' && A.every) { ab.n++; if (ab.n % A.every === 0) fire(); return; }
    if (ab.cd > 0) return;
    if (on === 'bite') return;
    if (on === 'near' || on === 'band') return fire(info);
    if (on === 'place') return fire(info);
    if (on === 'lane' || on === 'duck' || on === 'land' || on === 'jump') { ab.cd = (A.again || 0) * ab.scale; fire(info); if (on === 'duck' && A.per) S.perOn = true; }
  }
  function endFx(k) {
    if (k === 'thru' && !S.thruShort) S.safe = Math.max(S.safe, 1);
    else if (k === 'rush' || k === 'big' || k === 'hov') S.safe = Math.max(S.safe, 1);
    ev('fxend', { fx: k });
  }

  // ── 한 걸음 ──
  S.update = dt => { let left = dt; while (left > 1e-9 && !S.over) { const h = Math.min(left, 1 / 60); left -= h; tick(h); } };
  function onSeg(s) {   // 새 조각에 들어섰다
    const old = S.cur; S.cur = s; S.pn = s.pn; if (s.dig) return;
    if (old && !old.dig && old.pn === s.pn) return;
    const lapNew = Math.floor(s.pn / 4); S.lap = lapNew; S.at = 0;
    ev('place', { pn: s.pn, id: s.id, lap: lapNew });
    if (A.on === 'place') { S.placeBack = S.pc; S.pc = 0; fire(); } else S.pc = 0;
    if (S.pn > PN0 || old) {
      const T = DH_TXT, first = !S.said.start;
      if (s.id === 'yard' && s.pn > 0) { if (s.fin) { ev('finish'); S.fin = { t: 0 }; } else if (lapNew <= 2) paper(T.lap[lapNew - 1][0], T.lap[lapNew - 1][1], 4); else paper(lapNew + '바퀴!', '', 4); }
      else { const t = lapNew <= 2 ? T.enter[lapNew][s.id] : ''; paper(DH_PLACES[s.id].name, t || '', 4); }
    }
  }
  function enterDig(r) {
    const v = vq(), s = { z0: S.dist, pn: S.pn, pi: S.pn % 4, id: 'dig', end: S.dist + DH_DIG_S * (v + 0.5), dig: true, lap: S.lap, hole: null, pud: [], zone: null };
    S.segs = S.segs.filter(q => q.z0 <= S.dist); S.segs.push(s); newSeg(s.end, S.pn + 1);
    S.rows = S.rows.filter(q => q.z <= S.dist); S.coinsL = S.coinsL.filter(c => c.z <= S.dist); S.things = S.things.filter(c => c.z <= S.dist);
    S.lastZ = S.dist + 0.9 * v; S.safe = Math.max(S.safe, 1.4); S.quietZ = 0; S.dig = s; S.digs++; S.digCoin = 0; S.tilt = 0; run = 0; S.zones = []; noLane = -9;
    ev('dig', { all: r.hole === 'all' }); ev('save', { why: 'dig' }); S.cur = s; S.pn = s.pn;
    const dn = (o.dug || 0) + S.digs - 1, T = DH_TXT.dig; paper('땅속', dn < 3 ? T[dn] : '', 6, dn < 3 ? 2.3 : 1.2);
  }
  function popOut() {   // 뿅: 굴 끝에서 솟아 다음 장소의 첫머리로
    const v = vq(), s = lastSeg(); S.dig = null; S.pops++; S.arc = { t: 0, dur: 1.05, apex: 150, after: 1.2 }; S.vy = 0; S.jumpBig = false; S.drop = false; S.duck = 0; S.hov = 0; S.pc = S.pc;
    for (let i = 0; i < 6; i++) S.coinsL.push({ z: S.dist + (0.15 + i * 0.15) * v, l: S.lane, w: 1, up: true, got: false, fly: 0, id: ++S.id, fixed: 1, h: 150 });
    S.quietZ = Math.max(S.quietZ, S.dist + (1.05 + 1.2 + 0.4) * v); ev('pop'); note('뿅!');
  }
  function body(dt) {
    if (S.lx !== S.lane) { const d = dt / LT; S.lx = Math.abs(S.lane - S.lx) <= d ? S.lane : S.lx + Math.sign(S.lane - S.lx) * d; }
    if (S.arc) { const a = S.arc; a.t += dt; if (a.t >= a.dur) { S.safe = Math.max(S.safe, a.after); S.arc = null; S.y = 0; S.landT = 0; ev('land', { soft: 1 }); } else { const u = a.t / a.dur; S.y = 4 * a.apex * u * (1 - u); } }
    else if (S.hov > 0) { S.hov -= dt; S.y = Math.min(150, S.y + 900 * dt); S.vy = 0; if (S.hov <= 0) { S.hov = 0; S.vy = 0; endFx('hov'); } }
    else if (S.y > 0 || S.vy > 0) { const g = S.g || 1; S.y += S.vy * dt - 0.5 * g * dt * dt; S.vy -= g * dt; if (S.drop) S.y = Math.max(0, S.y); if (S.y <= 0) land(); }
    if (S.duck > 0) S.duck = Math.max(0, S.duck - dt);
  }
  // 배우는 장애물 앞: 이대로면 부딪힐 때 세상만 멈추고 맞는 손동작을 기다린다. 부딪혀도 되는 구간은 어디에도 두지 않는다
  // 장애물에는 앞뒤 0.04초의 두께가 있다. 한가운데만 보면 이르게 뛴 발끝이 뒷전에 걸려 배우다가 부딪힌다
  function willHit(r, s) { for (let k = -4; k <= 4; k++) if (predict(r, Math.max(0, s + k * 0.015))) return true; return false; }
  function holding() { const r = S.tut.row; if (!r || r.done || r.hit || S.over) return false; const s = (r.z - S.dist) / vNow(); return s <= 0.36 && s > DH_DEEP && willHit(r, s); }
  // 멈추기 0.8초 앞부터 서서히 느려져 0.36초 앞에서 선다(이대로면 부딪힐 때만). 가는 것은 몸도 길도 같은 시간으로 느려지므로 셈이 어긋나지 않는다
  function easeK() { const r = S.tut.row; if (!r || r.done || r.hit || S.over) return 1; const s = (r.z - S.dist) / vNow(); if (s > 0.8 || s <= 0.36 || !willHit(r, s)) return 1; return 0.1 + 0.9 * (s - 0.36) / 0.44; }
  function tick(h) {
    S.hold = holding() ? (S.hold || 0) + h : 0;
    if (S.hold) { S.t += h; body(h); if (S.t - S.hintAt > 2.4) { S.hintAt = S.t; note(S.hintText, { dur: 2.2, hint: 1 }); } return; }
    const slowOn = S.fx.slow > 0, hurt = S.hurt > 0, dt = h * (slowOn ? S.P.ab.k || 0.45 : 1) * (hurt ? 0.5 : 1) * easeK(), v = vNow();
    S.t += dt; S.T += dt * clockRate(); S.dist += v * dt; S.at += v * dt; S.idle += dt; S.landT += dt; S.chainT += dt; S.tilt = Math.max(0, S.tilt - dt);
    for (const k in S.fx) { const was = S.fx[k]; S.fx[k] = Math.max(0, was - (k === 'slow' ? h : dt)); if (was > 0 && S.fx[k] === 0) endFx(k); }
    S.safe = Math.max(0, S.safe - dt); S.hurt = Math.max(0, S.hurt - h);
    if (S.fx.thru > 0 && S.fx.sleep > 0 && S.fx.sleep <= 0) S.fx.thru = 0;
    // 능력의 때
    if (A.on === 'time') { S.ab.cd -= dt; if (S.ab.cd <= 0) { S.ab.cd = A.every; fire(); } }
    else if (A.on === 'idle') { if (S.ab.cd > 0) S.ab.cd -= dt; else if (S.idle >= A.n && S.fx.sleep <= 0 && S.y <= 0 && !S.arc) { S.ab.cd = A.again + A.len; fire(); } }
    else if (S.ab.cd > 0) S.ab.cd -= dt;
    if (S.chainT > (A.gap || 1.5) && S.ab.n && A.on === 'chain') S.ab.n = 0;
    // 장소와 땅속
    const cs = segAt(S.dist); if (cs !== S.cur) onSeg(cs); if (S.cur && !S.cur.dig) S.at = S.dist - S.cur.z0;
    if (S.fin) { S.fin.t += dt; if (S.fin.t > 4.5 + 0.5) S.fin = null; }
    // 굴 끝
    if (S.dig && S.dist >= S.dig.end) popOut();
    // 다리: 닿으면 저절로 가운데로
    for (const z of S.zones) if (z.type === 'bridge' && S.dist >= z.z0 + 0.15 * vq() && S.dist <= z.z1 && S.lane !== 0) { S.lane = 0; S.leftAt = S.t; ev('autolane'); }
    while (S.lastZ < S.dist + DH_SEE * vq()) if (!spawn()) break;
    // 몸
    body(dt);
    // 코인과 줍는 것
    const wide = S.fx.pull > 0 ? S.pullReach || 6 : 0;
    for (const c of S.coinsL) {
      if (c.got) continue;
      if (c.fly > 0) { c.fly -= dt; if (c.fly <= 0) { c.got = true; eatCoin(c); } continue; }
      if (wide && c.z - S.dist <= wide && c.z > S.dist - 0.5) { c.fly = 0.2; c.from = [c.z - S.dist, c.l, c.up]; continue; }
      if (c.z > S.dist + 0.02 * v) continue; if (c.z < S.dist - 0.06 * v) { c.got = true; c.miss = 1; continue; }
      if (c.fixed ? Math.abs(S.lx - c.l) < 0.5 : Math.abs(S.lx - c.l) < 0.5 && (c.up ? S.y > 12 : S.y < 60)) { c.got = true; eatCoin(c); }
    }
    for (const q of S.things) { if (q.got || q.z > S.dist + 0.02 * v) continue; if (q.z < S.dist - 0.06 * v) { q.got = true; continue; } if (Math.abs(S.lx - q.l) < 0.5 && S.y < 60) { q.got = true; pickUp(q); } }
    S.coinsL = S.coinsL.filter(c => !c.got || c.z > S.dist - 3 * vq());
    // 가로줄
    const r = S.rows.find(r => !r.done);
    if (r && !r.endRow) rowCheck(r, v); else if (r && r.endRow) { if (S.dist >= r.z) r.done = true; }
    if (r && r.chest !== undefined && S.dist >= r.z) r.done = true;
    if (S.rows.length > 30) S.rows = S.rows.filter((q, i) => !q.done || q.z > S.dist - 12 * vq() / 10 - 8);
    S.near2 = 0;
    // 기록 알림
    if (!S.said.best && o.best > 0 && S.dist > o.best) { S.said.best = 1; note('내 기록 넘었다!'); }
    if (!S.said.top && o.top > 0 && S.dist > o.top && o.top > (o.best || 0)) { S.said.top = 1; note('지금까지 제일 멀리 왔다!'); }
  }
  function eatCoin(c) {
    if (c.bone) { ev('bone'); }
    gain(c.w, 'eat', c.w > 1); if (c.w >= 10 || c.big) S.bigs++;
    S.chain = S.chainT < (A.gap || 1.5) ? S.chain + 1 : 1; S.chainT = 0; if (A.on === 'chain') { S.ab.n = S.chain; if (S.ab.n >= A.n) { S.ab.n = 0; S.chain = 0; fire(); } }
  }
  function pickUp(q) {
    S.items++; ev('item', { kind: q.k });
    if (q.k === 'horn') { S.fx.pull = Math.max(S.fx.pull, 7); S.pullReach = 40; note('코인이 온다!'); }
    else if (q.k === 'star') { S.fx.twice = Math.max(S.fx.twice, 8); note('코인 두 배!'); }
    else if (q.k === 'whistle') { S.fx.rush = Math.max(S.fx.rush, 3); note('삑! 질주'); }
    else if (q.k === 'bubble') { S.guard = 1; note('한 번 막아 준다!'); }
  }
  // 몸 상태(lxv, yv, duckv)로 가로줄 r에서 부딪히는 칸을 말한다. 아무 일이 없으면 ''
  function bad(r, lxv, yv, duckv, swap) {
    const k = [-1, 0, 1].find(k => Math.abs(lxv - k) < HT); if (k === undefined) return '';
    let c = r.cells[k + 1]; if (c === '.') return ''; if (swap && (c === 'X' || c === 'H' || c === 'F')) c = 'L';
    if (c === 'J' || c === 'L') return yv < DH_LOW ? c : '';
    if (c === 'D') return (duckv > 0 && yv < 10) || yv > 118 ? '' : c;
    return yv > DH_TALL ? '' : c;
  }
  S.bad = bad;
  function predict(r, s) {   // 이대로 s초 뒤에 부딪히나
    let lxp = S.lx; const st = s / LT; if (lxp !== S.lane) lxp = Math.abs(S.lane - lxp) <= st ? S.lane : lxp + Math.sign(S.lane - lxp) * st;
    let yp = S.y; if (S.arc) yp = S.y; else if (S.hov > 0) yp = 150; else if (S.y > 0 || S.vy > 0) yp = Math.max(0, S.y + S.vy * s - 0.5 * (S.g || 1) * s * s);
    return bad(r, lxp, yp, S.duck > s ? 1 : 0, S.fx.swap > 0);
  }
  function rowCheck(r, v) {
    const s = (r.z - S.dist) / v;
    if (r.hole !== undefined && s <= 0 && !r.holeDone) { r.holeDone = true; if (r.hole === 'all' || Math.abs(S.lx - r.hole) < 0.5) { r.done = true; enterDig(r); return; } ev('holemiss'); }
    if (r.pud !== undefined && s <= 0 && !r.pudDone) { r.pudDone = true; if (Math.abs(S.lx - r.pud) < 0.5 && S.y < 40 && !S.arc && S.hov <= 0) { S.arc = { t: 0, dur: 1.15, apex: 190, after: 0.6 }; S.duck = 0; S.puds++; S.vy = 0; ev('pud'); for (let i = 0; i < 6; i++) S.coinsL.push({ z: S.dist + (0.15 + i * 0.17) * v, l: r.pud, w: 1, up: true, got: false, fly: 0, id: ++S.id, fixed: 1, h: 150 }); S.quietZ = Math.max(S.quietZ, S.dist + 2.6 * v); } }
    // 능력으로 살려 보기: 이대로면 0.3초 뒤에 부딪힐 때
    if (A.on === 'pre' && S.ab.cd <= 0 && !invuln() && s < 0.24 && s > 0.1 && predict(r, s)) { S.ab.cd = A.again * S.ab.scale; S.ab.scale *= A.grow; fire(); }
    if ((S.fx.thru > 0 || S.fx.sleep > 0) && !strong() && s > DH_DEEP && s < 0.35) { const k = [-1, 0, 1].find(k => Math.abs(S.lx - k) < HT); r.ghost = k !== undefined && bad(r, S.lx, S.y, S.duck, S.fx.swap > 0) ? k : undefined; }   // 능력으로 뚫고 지나는 장애물은 반투명하게
    if (s <= DH_DEEP && !r.hit) {
      const c = bad(r, S.lx, S.y, S.duck, S.fx.swap > 0);
      if (c) hitRow(r, c);
    }
    if (s <= -DH_DEEP) {
      r.done = true;
      if (!r.hit && !r.cleared) {
        let nr = false;
        for (const k of [-1, 0, 1]) { const c = r.cells[k + 1]; if (c === '.' || c === 'F') continue; const d = Math.abs(S.lx - k); if (k === S.leftLane && d >= HT && S.t - S.leftAt < 0.5) nr = true; if (d < HT && (c === 'J' || c === 'L') && S.y >= DH_LOW && S.y < 48) nr = true; if (d < HT && c === 'D' && S.duck > DH_DUCK - 0.2 && S.duck > 0) nr = true; }
        if (nr) { S.near++; ev('near'); gain(o.nearCoin === undefined ? 2 : o.nearCoin, 'extra'); trig('near'); }   // 아슬한 것은 가로줄마다 한 번(r.done 뒤라 두 번 안 온다)
        const kk = [-1, 0, 1].find(k => Math.abs(S.lx - k) < HT);
        if (kk !== undefined) { const c = r.cells[kk + 1]; if (A.on === 'air' && S.y >= DH_LOW && c !== '.') gain(c === 'X' ? A.v : A.low, 'extra');   // 방방이: 뛰어넘은 것마다 덤, 나무만 한 것은 더
          if (S.fx.thru > 0 && A.per && c !== '.') gain(A.per, 'extra'); if (S.fx.swap > 0 && A.v && c !== '.' && S.y >= DH_LOW && !strong()) gain(A.v, 'extra'); }
        if (r.tut) { S.tut.row = null; S.tut.i++; S.tut.tries = 0; ev('learn', { bit: r.tut }); note('좋아!'); S.tut.done = S.tut.i >= S.tut.list.length; if (S.tut.done) S.tut.after = true; }
      } else if (r.tut && r.tutFail) { S.tut.row = null; S.tut.tries++; }
    }
  }
  function hitRow(r, c) {
    r.hit = true; S.hits++;
    const k = [-1, 0, 1].find(k => Math.abs(S.lx - k) < HT);
    if (r.tut) r.tutFail = true;   // 멈춰 기다리므로 여기 올 일은 거의 없다. 와도 봐주지 않고 같은 것을 다시 배운다
    if (r.ghost !== undefined && (S.fx.thru > 0 || S.fx.sleep > 0) && !strong()) ev('ghost', { lane: r.ghost });
    if (strong()) { gain(1, 'extra'); r.flung = { lane: k, t: S.t, dir: R() < 0.5 ? -1 : 1 }; ev('fling', { lane: k, key: r.keys[k + 1] }); return; }
    if (invuln()) return;
    if (A.on === 'bite' && S.ab.cd <= 0 && (c === 'J' || c === 'L')) { S.ab.cd = A.again; gain(A.v, 'extra'); S.used++; abName(); r.flung = { lane: k, t: S.t, dir: 1 }; ev('bite', { lane: k, key: r.keys[k + 1] }); S.safe = Math.max(S.safe, 0.5); return; }
    if (S.guard) { S.guard = 0; S.safe = 1; ev('bubble'); note('톡! 막았다'); return; }
    if (S.band) {
      S.band = false; S.safe = 2; S.hurt = 0.5; S.T = Math.max(Math.min(S.T, 12), S.T - DH_BACK); S.freeze = 0.07;
      for (const q of S.rows) if (q.z > S.dist && q.z < S.dist + 1.6 * vq()) blow(q);
      ev('band', { lane: k, key: r.keys[k + 1] }); ev('save', { why: 'band' }); trig('band');
      const first = !((o.tip || 0) & 8) && !S.said.band; if (first) { S.said.band = 1; paper('반창고!', '한 번은 괜찮아', 1, 2.0); ev('learn', { bit: 8 }); } else note('반창고!');
      return;
    }
    S.over = { key: r.keys[k + 1], cell: c, place: r.dig ? 'dig' : r.place, pn: r.pn, rowkind: r.kind }; ev('over', S.over);
  }
  S.hint = () => S.tut && !S.tut.done;
  S.rec = [o.best > 0 ? { z: o.best, name: '내 최고', k: 'me' } : null, o.top > 0 && o.top > (o.best || 0) ? { z: o.top, name: o.topName || '제일 멀리', k: 'top' } : null].filter(Boolean);   // 길을 가로지르는 기록 줄
  S.cur = segAt(0); S.pn = S.cur.pn; S.said.start = 0;
  // 시작의 글
  if (!o.runs) paper(DH_TXT.first[0], DH_TXT.first[1], 0);
  if (o.first) paper(P.n + ' 첫 판! 코인 두 배', dhSpLine(o.pal), 1, 2.3);
  if (o.runs === 1) paper(DH_TXT.second[0], DH_TXT.second[1], 2);
  if (o.runs > 1 && !o.first) paper(DH_PLACES[S.cur.id].name, '', 3, 1.2);
  if (A.on === 'time') S.ab.cd = A.first; if (A.on === 'coin') S.ab.next = A.n; S.placeBack = 0;
  S.R = R; S.vq = vq; S.vNow = vNow; S.lineA = lineA; S.segAt = segAt; S.invuln = invuln; S.params = { JT, JA, LT, HT, SPD };
  return S;
}
// ---- 그림

// ── ③ 그림 ── 모눈종이 위에 세워 놓은 종이 인형. 장애물은 흰 테를 두른 스티커(roPut)나 한 번 그려 두는 손그림, 긋는 것은 분필.
const DH_INK = '#2b3a67', DH_FONT = "700 27px Gaegu,'Do Hyeon',sans-serif", DH_GOLD = '#ffc933', DH_CHALK = { J: '#ffc21a', D: '#3f8cf0', X: '#ee4b4b' };
const dhCan = {}, DH_ART = {};
// 손그림은 그린 것을 한 번 담아 두고 쓴다. DH_ART[key] = [x0, y0, x1, y1, 그리는 함수(g, 선굵기, 담는 배율)]. 발밑 한가운데가 (0, 0), 위가 마이너스
function dhPic(key, px) {
  const A = DH_ART[key], mip = [0.3, 0.6, 1.2, 2].find(v => v >= px * 0.88) || 2, id = key + '/' + mip; if (dhCan[id]) return dhCan[id];
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = Math.ceil((A[2] - A[0]) * mip); c.height = Math.ceil((A[3] - A[1]) * mip);
  g.scale(mip, mip); g.translate(-A[0], -A[1]); g.lineJoin = g.lineCap = 'round'; A[4](g, Math.max(2.4, 1.3 / mip), mip); return (dhCan[id] = c);
}
function dhPut(g, key, x, y, s, dev, alpha) {
  const A = DH_ART[key]; if (!A) return; const c = dhPic(key, s * dev), was = g.globalAlpha; if (alpha !== undefined && alpha < 1) g.globalAlpha = was * alpha;
  g.drawImage(c, x + A[0] * s, y + A[1] * s, (A[2] - A[0]) * s, (A[3] - A[1]) * s); g.globalAlpha = was;
}
const dhSt = (g, k, x, w, mip) => { const B = RO_THINGS[k], h = (B[2] || B[1]) / 100 * w; roPut(g, k, x, -h, w, mip, 0); };   // 스티커의 밑이 땅에 닿게
(() => {
  const L = (g, a, w, c) => inkLine(g, a, 1, null, c || DH_INK, w, true), poly = (g, a, seed, fill, lw) => inkLine(g, a, seed, fill, DH_INK, lw);
  const frame = (key, col, deco) => { DH_ART[key] = [-54, -138, 54, 4, (g, lw, mip) => { for (const x of [-42, 42]) poly(g, [[x - 3.5, 0], [x - 3.5, -126], [x + 3.5, -126], [x + 3.5, 0]], 1, col, lw); deco(g, -42, 42, lw, mip); }]; };
  const set3 = (key, k, w) => { DH_ART[key] = [-52, -w * 1.2, 52, 6, (g, lw, mip) => { for (const x of [-28, 0, 28]) dhSt(g, k, x, w, mip); }]; };
  for (const [k, w] of [['hoop', 112], ['vault', 108], ['pole', 116], ['mailbox', 112], ['tree', 118], ['waterer', 112], ['fridge', 110]]) { const B = RO_THINGS[k], h = (B[2] || B[1]) / 100 * w * 2; DH_ART[k] = [-w * 0.6, -h - 8, w * 0.6, 6, (g, lw, mip) => dhSt(g, k, 0, w, mip)]; }
  set3('cones', 'cone', 36); set3('pots', 'plant', 37); set3('tan', 'tangerine', 34);
  DH_ART.hurdle = [-50, -42, 50, 4, (g, lw) => { for (const x of [-38, 38]) L(g, [[x, 0], [x, -34]], lw * 2.2); poly(g, [[-46, -38], [46, -38], [46, -22], [-46, -22]], 2, '#fff', lw); for (let i = -3; i < 4; i++) L(g, [[i * 12 - 4, -22], [i * 12 + 6, -38]], lw * 1.1, '#e5484d'); }];
  DH_ART.box = [-50, -42, 50, 4, (g, lw) => { poly(g, [[-42, 0], [42, 0], [42, -34], [-42, -34]], 2, '#e0b070', lw); poly(g, [[-42, -34], [-34, -42], [50, -42], [42, -34]], 3, '#efc78e', lw); L(g, [[-6, -42], [-6, 0]], lw * 3, '#fff3d6'); g.fillStyle = DH_INK; g.font = "700 15px 'Do Hyeon'"; g.textAlign = 'center'; g.fillText('깨짐', 22, -13); inkDots(g, [[-26, -17]], 5, '#fff'); }];
  DH_ART.log = [-50, -38, 54, 4, (g, lw) => { poly(g, [[-42, 0], [-42, -32], [42, -32], [42, 0]], 2, '#b98350', lw); L(g, [[-30, -22], [10, -22]], lw * 0.7, '#8a5a2c'); L(g, [[-20, -10], [24, -10]], lw * 0.7, '#8a5a2c'); poly(g, inkRound(42, -16, 9, 12, 17), 3, '#f0d2a0', lw); poly(g, inkRound(42, -16, 4, 8, 9), 4, null, lw * 0.6); }];
  DH_ART.mush = [-52, -44, 52, 6, (g, lw) => { [[-30, 30], [0, 34], [28, 28]].forEach(([x, h], i) => { poly(g, [[x - 4, 0], [x - 5, -h * 0.55], [x + 5, -h * 0.55], [x + 4, 0]], 1, '#fff3d6', lw); poly(g, inkRound(x, -h * 0.62, 14, 12, 11), 2 + i, '#e5484d', lw); inkDots(g, [[x - 5, -h * 0.7], [x + 5, -h * 0.55], [x + 1, -h * 0.9]], 2.4, '#fff'); }); }];
  DH_ART.tray = [-50, -40, 50, 4, (g, lw) => { for (let i = 0; i < 5; i++) poly(g, [[-40 + i * 2, -i * 6], [40 - i * 2, -i * 6], [38 - i * 2, -i * 6 - 8], [-38 + i * 2, -i * 6 - 8]], 1 + i, i % 2 ? '#a6d8f0' : '#8fcbe8', lw); inkDots(g, [[-18, -30], [0, -30], [18, -30]], 3, '#fff'); }];
  DH_ART.stones = [-52, -40, 52, 6, (g, lw) => { [[-28, 15, '#b9b3c4'], [2, 18, '#cdc7d6'], [30, 14, '#a9a2b8']].forEach(([x, r, c], i) => poly(g, inkRound(x, -r * 0.8, r, 9, r * 0.85), i, c, lw)); }];
  DH_ART.worm = [-50, -32, 50, 6, (g, lw) => { const P = []; for (let i = 0; i <= 14; i++) P.push([-42 + i * 6, -10 + Math.sin(i * 0.9) * 7]); g.lineCap = 'round'; g.strokeStyle = DH_INK; g.lineWidth = 18 + lw; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.strokeStyle = '#ffa3c4'; g.lineWidth = 16; g.stroke(); L(g, [[-47, -17], [-41, -14]], lw * 0.6); L(g, [[-47, -9], [-41, -11]], lw * 0.6); }];
  frame('flags', '#8fb4e8', (g, a, b, lw) => { L(g, [[a, -112], [b, -112]], lw * 0.8); for (let i = 0; i < 4; i++) { const x = a + (b - a) * (i + 0.08) / 4, w = (b - a) / 4.6; poly(g, [[x, -112], [x + w, -112], [x + w * 0.5, -66]], i, ['#ff6b6b', '#ffd23e', '#5fb6ff', '#6fcf7f'][i], lw); } });
  frame('awn', '#8fb4e8', (g, a, b, lw) => { poly(g, [[a - 4, -122], [b + 4, -122], [b + 4, -72], [a - 4, -72]], 3, '#ff7a5c', lw); for (let i = 0; i < 6; i++) { const x = a - 4 + (b - a + 8) * (i + 0.5) / 6; poly(g, inkRound(x, -72, (b - a + 8) / 12, 8, 7), 4 + i, '#ff7a5c', lw * 0.8); } g.fillStyle = '#fff'; g.font = "26px 'Do Hyeon'"; g.textAlign = 'center'; g.fillText('떡볶이', 0, -88); });
  frame('twig', '#9a6b42', (g, a, b, lw) => { poly(g, [[a - 6, -118], [0, -104], [b + 6, -120], [b + 4, -100], [0, -84], [a - 4, -98]], 3, '#9a6b42', lw); poly(g, inkRound(8, -78, 13, 10, 16), 5, '#f2c14e', lw); L(g, [[-1, -88], [17, -88]], lw * 0.6); L(g, [[-3, -78], [19, -78]], lw * 0.6); inkDots(g, [[-12, -70], [22, -66]], 4, '#ffd23e'); });
  frame('ladle', '#8fb4e8', (g, a, b, lw) => { poly(g, [[a - 4, -120], [b + 4, -120], [b + 4, -108], [a - 4, -108]], 3, '#c3cfe0', lw); for (let i = 0; i < 3; i++) { const x = a + (b - a) * (i + 0.5) / 3; L(g, [[x, -108], [x, -82]], lw * 1.2, '#cfd6e6'); poly(g, inkRound(x, -76, 9, 10, 8), i, '#cfd6e6', lw); } });
  frame('root', '#c79a6b', (g, a, b, lw) => { for (let i = 0; i < 4; i++) { const x = a + (b - a) * (i + 0.5) / 4; poly(g, [[x - 8, -130], [x + 8, -130], [x + 2, -(64 + i % 2 * 12)]], i, '#c79a6b', lw); } });
  DH_ART.rock = [-50, -116, 50, 4, (g, lw) => { poly(g, [[-42, 0], [-38, -62], [-14, -112], [18, -104], [40, -54], [42, 0]], 4, '#9a94ad', lw); L(g, [[-20, -40], [-4, -70], [10, -44]], lw * 0.8, '#bdb7cc'); inkDots(g, [[12, -88]], 4, '#ffe27a'); }];
  DH_ART.rockd = DH_ART.rock;
  DH_ART.gem = [-44, -122, 44, 4, (g, lw) => { poly(g, [[-26, 0], [-18, -90], [0, -118], [18, -90], [26, 0]], 4, '#8fd8f0', lw); poly(g, [[-30, 0], [-34, -50], [-22, -62], [-14, 0]], 5, '#6fc3e6', lw); poly(g, [[14, 0], [22, -66], [34, -54], [30, 0]], 6, '#6fc3e6', lw); L(g, [[-6, -100], [-10, -60]], lw * 0.8, '#fff'); }];
  DH_ART.fence = [-52, -116, 52, 4, (g, lw) => { for (const x of [-40, 40]) poly(g, [[x - 5, 0], [x - 5, -100], [x + 5, -100], [x + 5, 0]], 1, '#fff', lw); for (const y of [-92, -62]) { poly(g, [[-46, y], [46, y], [46, y + 22], [-46, y + 22]], 2, '#fff', lw); for (let i = -4; i < 4; i++) L(g, [[i * 12 + 2, y + 22], [i * 12 + 14, y]], lw * 1.3, '#ff8a3c'); } inkDots(g, [[0, -108]], 7, '#ffd23e'); }];
  DH_ART.soccer = [-26, -48, 26, 4, (g, lw, mip) => dhSt(g, 'soccer', 0, 44, mip)];
  DH_ART.cart = [-60, -112, 60, 4, (g, lw, mip) => dhSt(g, 'lunchcart', 0, 104, mip)];
  DH_ART.ball = [-26, -48, 26, 4, (g, lw) => { poly(g, inkRound(0, -22, 22, 12, 21), 3, '#a9a2b8', lw); L(g, [[-12, -28], [-4, -32]], lw, DH_INK); L(g, [[6, -32], [14, -28]], lw); L(g, [[-8, -12], [0, -9], [8, -12]], lw); }];
  DH_ART.bike = [-34, -118, 34, 4, (g, lw) => { for (const x of [-18, 18]) poly(g, inkRound(x, -12, 12, 12), 2, null, lw * 1.3); L(g, [[-18, -12], [0, -30], [18, -12]], lw * 1.2, '#e5484d'); L(g, [[0, -30], [6, -44]], lw); poly(g, [[-12, -56], [12, -56], [14, -90], [-14, -90]], 5, '#7fb2e5', lw); L(g, [[-10, -60], [0, -30]], lw * 1.4, '#46568c'); castHead(g, CAST[8], 0, -106, 0.62); }];
  DH_ART.boar = [-44, -118, 44, 4, (g, lw) => { for (const x of [-22, 22]) poly(g, [[x - 7, 0], [x - 7, -22], [x + 7, -22], [x + 7, 0]], 1, '#5a3a24', lw); poly(g, inkRound(0, -58, 38, 16, 42), 3, '#7d5233', lw); poly(g, [[-24, -92], [-20, -108], [-12, -98], [-6, -116], [0, -100], [6, -116], [12, -98], [20, -108], [24, -92]], 4, '#46301f', lw); for (const d of [-1, 1]) poly(g, [[d * 20, -88], [d * 38, -100], [d * 34, -78]], 5, '#5a3a24', lw); inkDots(g, [[-15, -72], [15, -72]], 4.4, '#fff'); inkDots(g, [[-14, -71], [14, -71]], 2.6, DH_INK); L(g, [[-22, -82], [-8, -77]], lw, '#2c1c12'); L(g, [[22, -82], [8, -77]], lw, '#2c1c12'); poly(g, inkRound(0, -48, 19, 14, 14), 7, '#f2a7a0', lw); inkDots(g, [[-7, -48], [7, -48]], 3.4, '#7a3b3b'); for (const d of [-1, 1]) poly(g, [[d * 17, -38], [d * 29, -44], [d * 27, -62], [d * 21, -50]], 8, '#fff', lw); }];
  DH_ART.chest = [-34, -50, 34, 6, (g, lw) => { poly(g, [[-30, 0], [30, 0], [30, -26], [-30, -26]], 2, '#c98b52', lw); poly(g, [[-30, -26], [-30, -38], [30, -38], [30, -26]], 3, '#e0a864', lw); inkDots(g, [[0, -26]], 5, DH_GOLD); L(g, [[-30, -13], [30, -13]], lw * 0.8, '#7a4f2a'); }];
  DH_ART.spring = [-170, -78, 170, 6, (g, lw) => { for (let i = 0; i < 3; i++) { const x = (i - 1) * 104; L(g, [[x - 14, 0], [x + 12, -10], [x - 12, -20], [x + 12, -30], [x, -38]], lw * 1.4, '#b7bdd0'); poly(g, [[x - 40, -34], [x - 30, -64], [x, -76], [x + 30, -64], [x + 40, -34]], 7 + i, '#e5484d', lw); inkDots(g, [[x - 16, -52], [x + 10, -62], [x + 22, -46]], 5, '#fff'); } }];
  const art2 = (key, w, f) => { DH_ART[key] = [-24, -48, 24, 4, (g, lw, mip) => { g.translate(0, -22); f(g, lw); }]; };
  art2('horn', 40, (g, lw) => { poly(g, [[-12, -6], [-12, 6], [2, 6], [16, 16], [16, -16], [2, -6]], 2, '#ffd23e', lw); poly(g, [[-18, -6], [-12, -6], [-12, 6], [-18, 6]], 3, '#e5484d', lw); L(g, [[22, -8], [26, -12]], lw, '#e5484d'); L(g, [[22, 8], [26, 12]], lw, '#e5484d'); });
  art2('star', 40, (g, lw) => poly(g, dcStar(0, 0, 19), 2, '#ff9ec2', lw));
  art2('whistle', 40, (g, lw) => { poly(g, inkRound(2, 3, 10, 10), 2, '#cfd6e6', lw); poly(g, [[-18, -5], [2, -7], [2, 0], [-18, 2]], 3, '#e5484d', lw); inkDots(g, [[2, 3]], 3, DH_INK); });
  art2('bubble', 40, (g, lw) => { poly(g, inkRound(0, 0, 17, 14, 17), 2, 'rgba(160,220,255,.5)', lw); L(g, [[-8, -8], [-3, -11]], lw, '#fff'); });
  art2('bone', 40, (g, lw) => { poly(g, [[-14, -4], [-18, -9], [-12, -12], [-8, -7], [8, -7], [12, -12], [18, -9], [14, -4], [14, 4], [18, 9], [12, 12], [8, 7], [-8, 7], [-12, 12], [-18, 9], [-14, 4]], 2, '#fff8e6', lw); });
  DH_ART.coin = [-14, -26, 14, 2, (g, lw) => { g.translate(0, -12); inkLine(g, inkRound(0, 0, 12, 14, 13), 1, DH_GOLD, DH_INK, lw * 0.8); inkLine(g, inkRound(0, 0, 8, 12, 9), 1, null, '#e29a10', 1.4); }];
  DH_ART.bigcoin = [-26, -50, 26, 4, (g, lw, mip) => { g.translate(0, -22); inkLine(g, inkRound(0, 0, 21, 16, 23), 1, DH_GOLD, DH_INK, lw); inkLine(g, inkRound(0, 0, 14, 14, 16), 1, null, '#e29a10', 2); g.fillStyle = '#b8760a'; g.font = "24px 'Do Hyeon'"; g.textAlign = 'center'; g.fillText('10', 0, 8); }];
  DH_ART.hole = [-60, -30, 60, 8, (g, lw) => { for (const [r, c] of [[56, '#ff8fb8'], [49, '#ffd23e'], [42, '#7fd6ff'], [35, '#3a2a2e']]) { g.fillStyle = c; g.beginPath(); g.ellipse(0, -8, r, r * 0.42, 0, 0, 7); g.fill(); } g.strokeStyle = DH_INK; g.lineWidth = lw * 0.8; g.beginPath(); g.ellipse(0, -8, 56, 56 * 0.42, 0, 0, 7); g.stroke(); }];
  DH_ART.mole = [-26, -50, 26, 4, (g, lw) => { poly(g, [[-22, 0], [-20, -26], [-10, -42], [10, -42], [20, -26], [22, 0]], 2, '#7a6276', lw); inkDots(g, [[-8, -30], [8, -30]], 2.6, '#fff'); inkDots(g, [[-8, -30], [8, -30]], 1.2, DH_INK); poly(g, inkRound(0, -22, 4.4, 8, 3.4), 3, '#ff9ec2', lw * 0.7); L(g, [[22, -20], [30, -34]], lw * 2.4, '#7a6276'); }];
  DH_ART.sign = [-40, -64, 40, 4, (g, lw) => { L(g, [[0, 0], [0, -34]], lw * 2.6, '#8a5a2c'); poly(g, [[-36, -34], [36, -34], [36, -62], [-36, -62]], 2, '#ffd23e', lw); }];
})();

// 동물 일곱: 같은 뼈대에 몸 색을 칠하고 귀, 꼬리, 무늬만 갈아 끼운다
const DH_AN = {
  dog: { c: '#eebd7f', d: '#b9793f', ear: 'flop', tail: 'curl' }, cat: { c: '#9aa1b8', d: '#6f7690', ear: 'point', tail: 'hook', mark: 'stripe' }, rabbit: { c: '#fff4f4', d: '#ffc2d0', ear: 'long', tail: 'puff' },
  turtle: { c: '#8fce8a', d: '#4f9a5f', ear: 'none', tail: 'tiny', mark: 'shell' }, squirrel: { c: '#d9894a', d: '#8a4f2a', ear: 'tuft', tail: 'plume', mark: 'three' }, mole: { c: '#7a6276', d: '#54414f', ear: 'none', tail: 'tiny', mark: 'helmet' }, bear: { c: '#a9764a', d: '#7a5030', ear: 'round', tail: 'puff' },
};
// 뒤에서 본 동물: rear는 머리(귀 포함), tail은 꼬리, back은 등의 무늬
function dhAnimal(o) {
  return { col: o.c, sl: o.c, pant: o.c, cl: 9, foot: o.d, an: o, rear(g) {
    const L = (a, w, c) => inkLine(g, a, 1, null, c, w, true);
    if (o.ear === 'long') for (const d of [-1, 1]) { inkLine(g, [[d * 4, -14], [d * 3, -36], [d * 9, -44], [d * 14, -36], [d * 12, -13]], 3 + d, o.c, CAST_INK, 2.2); L([[d * 8.5, -18], [d * 8.5, -36]], 3, o.d); }
    if (o.ear === 'point' || o.ear === 'tuft') for (const d of [-1, 1]) inkLine(g, [[d * 4, -14], [d * 13, -31], [d * 17, -8]], 3 + d, o.c, CAST_INK, 2.2);
    if (o.ear === 'round') for (const d of [-1, 1]) inkLine(g, inkRound(d * 13, -15, 7, 10), 3 + d, o.c, CAST_INK, 2.2);
    inkLine(g, inkRound(0, 0, 18, 16, 17), 9, o.c, CAST_INK, 2.2);
    if (o.ear === 'flop') for (const d of [-1, 1]) inkLine(g, [[d * 10, -15], [d * 19, -12], [d * 24, 4], [d * 18, 9], [d * 13, -2]], 5 + d, o.d, CAST_INK, 2.2);
    if (o.mark === 'stripe') for (const y of [-11, -4]) L([[-8, y], [0, y + 3], [8, y]], 3, o.d);
    if (o.mark === 'helmet') { inkLine(g, [[-19, -3], [-17, -15], [0, -23], [17, -15], [19, -3]], 5, '#ffd23e', CAST_INK, 2.2); L([[-20, -3], [20, -3]], 4.4, '#e9a51e'); }
  }, tail(g, a) {
    const w = Math.sin(a) * 4, T = (L, r, c) => { g.lineCap = g.lineJoin = 'round'; dcTube(g, L, r, c); };
    if (o.tail === 'curl') T([[0, -30], [6 + w, -36], [11 + w, -44], [5 + w, -49]], 5.5, o.d); if (o.tail === 'hook') T([[0, -29], [10 + w, -32], [17 + w, -44], [13 + w, -56], [20 + w, -60]], 4.6, o.c);
    if (o.tail === 'puff') inkLine(g, inkRound(0, -29, 7, 10), 3, o.d === '#ffc2d0' ? '#fff' : o.c, CAST_INK, 2); if (o.tail === 'tiny') inkLine(g, [[-3, -27], [0, -19], [3, -27]], 2, o.c, CAST_INK, 2);
    if (o.tail === 'plume') { inkLine(g, [[-3, -26], [-15 + w, -34], [-19 + w, -54], [-9 + w, -72], [7 + w, -70], [10 + w, -58], [2 + w, -52], [6, -36], [4, -26]], 6, '#c06f35', CAST_INK, 2.2); inkLine(g, [[-6 + w, -40], [-9 + w, -54], [-1 + w, -64]], 6, null, '#e9b27a', 5, true); }
  }, back(g) {
    if (o.mark === 'shell') { inkLine(g, inkRound(0, -38, 17, 14, 17), 4, '#6f9a52', CAST_INK, 2.4); inkLine(g, inkRound(0, -38, 8, 6, 8), 4, '#a9c46f', CAST_INK, 1.8); for (let i = 0; i < 6; i++) inkLine(g, [[Math.cos(i * 1.047) * 8, -38 + Math.sin(i * 1.047) * 8], [Math.cos(i * 1.047) * 16, -38 + Math.sin(i * 1.047) * 16]], i, null, CAST_INK, 1.6, true); }
    if (o.mark === 'three') for (const x of [-5, 0, 5]) inkLine(g, [[x, -49], [x, -28]], 3, null, o.d, 2.6, true);
    if (o.mark === 'helmet') { dcOval(g, 0, -52, 7, 3.6, '#fff6c9', 1.6); }
  } };
}
// 앞에서 본 동물의 얼굴(아지트의 얼굴 칸과 돌아선 모습). (x, y)가 얼굴 한가운데이고 s는 배율
function dhAnimalFace(g, o, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s || 1, s || 1); g.lineJoin = g.lineCap = 'round';
  const L = (a, w, c) => inkLine(g, a, 1, null, c || CAST_INK, w, true);
  if (o.ear === 'long') for (const d of [-1, 1]) { inkLine(g, [[d * 5, -12], [d * 3, -36], [d * 9, -46], [d * 14, -36], [d * 13, -10]], 3 + d, o.c, CAST_INK, 2.2); L([[d * 8.5, -16], [d * 8.5, -36]], 3, o.d); }
  if (o.ear === 'point' || o.ear === 'tuft') for (const d of [-1, 1]) inkLine(g, [[d * 4, -14], [d * 13, -31], [d * 17, -8]], 3 + d, o.c, CAST_INK, 2.2);
  if (o.ear === 'round') for (const d of [-1, 1]) inkLine(g, inkRound(d * 13, -15, 7.5, 10), 3 + d, o.c, CAST_INK, 2.2);
  if (o.ear === 'flop') for (const d of [-1, 1]) inkLine(g, [[d * 12, -15], [d * 22, -10], [d * 26, 8], [d * 19, 12], [d * 14, 0]], 5 + d, o.d, CAST_INK, 2.2);
  inkLine(g, inkRound(0, 0, 18, 16, 17), 9, o.c, CAST_INK, 2.2);
  if (o.mark === 'helmet') { inkLine(g, [[-19, -3], [-17, -15], [0, -23], [17, -15], [19, -3]], 5, '#ffd23e', CAST_INK, 2.2); inkDots(g, [[0, -17]], 3, '#fff6c9'); }
  if (o.mark === 'stripe') for (const d of [-1, 1]) L([[d * 5, -15], [d * 3, -9]], 3, o.d);
  if (o.mark === 'shell') L([[-8, -16], [0, -19], [8, -16]], 3, '#6f9a52');
  inkLine(g, inkRound(0, 6, 8.5, 12, 6.5), 4, o.ear === 'flop' || o.mark === 'shell' ? '#fff2dc' : '#ffe9d6', CAST_INK, 1.6);
  inkDots(g, [[-6.5, -2], [6.5, -2]], 2.2, CAST_INK); inkLine(g, inkRound(0, 3, 2.4, 7, 1.8), 6, CAST_INK, CAST_INK, 1);
  L([[0, 5], [0, 8]], 1.6); L([[-3.4, 9], [0, 11], [3.4, 9]], 1.6);
  g.restore();
}
// 달리는 뒷모습. (x, y)가 발이고 k는 배율, o: a 걸음(라디안), up 발이 뜬 높이, duck 숙임(0~1), fall 넘어짐(0~1), flip 앞모습(0~1), t 시각
function dhRunner(g, who, x, y, k, o) {
  const a = o.a || 0, s = Math.sin(a), du = o.duck || 0, up = o.up || 0, fall = o.fall || 0, air = up > 6 ? 1 : 0;
  g.save(); g.translate(x, y); g.scale(k, k); g.lineJoin = g.lineCap = 'round';
  if (fall) { g.translate(fall * 24, -fall * 8); g.rotate(fall * 1.5); }
  const hip = -27 + du * 17, neck = -51 + du * 25, lean = o.lean || 0;
  g.save(); g.translate(0, -up / k * 0); g.translate(lean * 8, 0);
  for (const [d, q] of [[-1, s], [1, -s]]) { const l = air ? 1 : Math.max(0, q), fold = air ? 14 : l * 12; const kn = du ? 6 : 0; dcTube(g, [[d * 5, hip], [d * (7 + kn), -14 - l * 3 + du * 8], [d * 6, -3 - fold]], 7.4, who.pant); dcOval(g, d * 6, -1.5 - (air ? 14 : l * 13), 6.4, 4.4, who.foot || '#fff'); }
  for (const [d, q0] of [[-1, -s], [1, s]]) { const q = air ? 0.6 * d : q0; dcTube(g, [[d * 10, neck + 6], [d * 18, neck + 15 - q * 2], [d * (14 + q * 2), neck + 21 - q * 9 - (air ? 6 : 0)]], 6, who.sl); if (!who.an) dcOval(g, d * (14 + q * 2), neck + 21 - q * 9 - (air ? 6 : 0), 4, 4, '#ffdfc0'); }
  inkLine(g, [[-6, neck], [6, neck], [12, neck + 5], [11, hip + 3], [-11, hip + 3], [-12, neck + 5]], 7, who.col, CAST_INK, 2.2);
  const top = neck + 8, bot = hip - 1;
  if (who.cl === 0) { g.strokeStyle = CAST_INK; g.lineWidth = 2; g.beginPath(); for (const v of [0.3, 0.55, 0.8]) { const yy = top + (bot - top) * v; g.moveTo(-10, yy); g.lineTo(10, yy); } g.stroke(); }
  if (who.cl === 1) inkDots(g, [[-5, top + 3], [5, top + 3], [0, top + 9], [-5, top + 15], [5, top + 15]].map(p => [p[0], Math.min(p[1], bot - 2)]), 1.9, '#fff');
  if (who.cl === 2) inkLine(g, dcStar(0, (top + bot) / 2 + 1, 6.2), 3, '#fff27a', CAST_INK, 1.3);
  if (who.me) inkLine(g, inkRound(0, (top + bot) / 2 + 4, 9, 12, 10), 4, RUN_FITS[0][4], CAST_INK, 2);   // 책가방
  if (who.back && who.an) who.back(g);
  g.save(); g.translate(0, neck - 15 + du * 6); who.rear(g); g.restore();
  if (who.tail) who.tail(g, o.t * 7 || 0);
  g.restore(); g.restore();
}

// 지도의 줄(324×116 칸). 한붓으로 "이리와"가 읽힌다
const DH_MAP = [
  [[14, 98], [20, 84], [34, 76], [48, 70], [55, 56], [52, 38], [40, 28], [26, 30], [17, 42], [17, 58], [26, 70], [40, 74], [54, 66], [66, 40], [76, 14], [77, 50], [77, 92]],
  [[77, 92], [88, 98], [100, 84], [106, 50], [112, 24], [130, 22], [148, 22], [148, 44], [130, 46], [113, 48], [112, 72], [130, 73], [152, 68], [162, 40], [171, 12], [172, 50], [172, 92]],
  [[172, 92], [184, 98], [198, 80], [214, 60], [229, 52], [244, 44], [246, 28], [236, 17], [222, 17], [212, 28], [214, 44], [229, 52], [229, 70], [206, 73], [232, 71], [256, 68], [268, 40], [276, 12], [277, 50], [277, 94], [277, 52], [298, 50], [312, 66], [310, 92], [296, 105], [200, 107], [100, 107], [26, 107], [14, 98]]];
// 모눈종이 지도 그리기. u는 줄을 어디까지 그었나(0~3 바퀴 몫), face가 있으면 그 자리에 얼굴
function dhMap(g, w, h, u, face) {
  g.save(); g.fillStyle = '#fff8e6'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,160,200,.35)'; g.lineWidth = 1; g.beginPath(); for (let x = 0; x <= w; x += 18) { g.moveTo(x, 0); g.lineTo(x, h); } for (let y = 0; y <= h; y += 18) { g.moveTo(0, y); g.lineTo(w, y); } g.stroke();
  g.translate((w - 324 * Math.min(1, w / 324)) / 2, (h - 116 * Math.min(1, w / 324)) / 2); const k = Math.min(1, w / 324, h / 116); g.scale(k, k); g.lineJoin = g.lineCap = 'round';
  const pts = DH_MAP.flat(), n = pts.length - 1; let drawn = 0;
  g.strokeStyle = '#2f62c9'; g.lineWidth = 5; g.globalAlpha = 0.28; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.globalAlpha = 1;
  const lim = Math.min(1, u / 3) * n; g.beginPath(); let end = pts[0];
  for (let i = 0; i < n; i++) { const t = clamp(lim - i, 0, 1); if (t <= 0) break; const a = pts[i], b = pts[i + 1], q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; if (!i) g.moveTo(a[0], a[1]); g.lineTo(q[0], q[1]); end = q; }
  g.strokeStyle = '#2b3a67'; g.lineWidth = 9; g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 5.4; g.stroke();
  if (face) face(g, end[0], end[1]);
  g.restore();
}
const dhLapOf = (b, at) => b.lap + (DH_PNAME.indexOf(at ? at[0] : b.at[0]) + (at ? at[1] : b.at[1]) / DH_PLACE_M) / 4;   // 지금 어디까지: 바퀴(소수)

Games.dash = function (arg) {
  arg = arg || {};
  const book0 = dhBook(), pal = arg.pal !== undefined ? arg.pal : book0.me, first = arg.first !== undefined ? arg.first : book0.hi.includes(pal);
  const top = Math.max(0, ...DH_PALS.map((_, i) => dhBest(i))), topName = (DH_PALS.find((_, i) => dhBest(i) === top) || {}).n, fit = (() => { try { return runBook().fit; } catch (e) { return 0; } })();
  const P = DH_PALS[pal], who = P.an ? dhAnimal(DH_AN[P.an]) : P.cast < 0 ? dcMe(fit) : dcKid(CAST[P.cast]);
  const S = dhRun(Object.assign({ seed: (Math.random() * 2 ** 31) | 0, pal, tip: book0.tip, runs: book0.runs, dug: book0.dug, lap: book0.lap, at: book0.at, first, best: dhBest(pal), top, topName }, arg.o || {}));
  { const b = dhBook(); b.runs++; b.hi = b.hi.filter(v => v !== pal); dhKeep(b); }
  const dev0 = () => cv.width / W;
  let banked = 0, digBanked = 0, ramp = 1, over = 0, t = 0, run = 0, dPrev = 0, holdE = 0, stag = null, edge = null, dust = [], endT = 9, freeze = 0, stars = 0, letter = null, fallT = 0;
  let queue = [], card = null, alert = null, said = 0, abShow = null, abLast = -9, sweep = null, skyF = null, skyT = 1, lastPlace = S.cur.dig ? 'dig' : S.cur.id, confetti = [], plus = null, lap0 = book0.lap, finished = false, fin = null, wow = 0;
  let finClock = 0, finLines = [];
  const calmMode = calm;

  // ── 저장 ──
  function bank(why) {
    const b = dhBook(); b.coin += S.coin - banked; banked = S.coin; b.dug += S.digs - digBanked; digBanked = S.digs;
    const sg = S.segAt(S.dist), pn = S.dig ? S.pn + 1 : S.pn; b.at = [DH_PNAME[pn % 4], S.dig ? 0 : Math.floor(clamp(S.at, 0, DH_PLACE_M - 1))]; b.lap = Math.max(b.lap, Math.floor(pn / 4));
    if (finished && !b.got.includes(11)) { b.got.push(11); b.hi.push(11); }
    dhKeep(b); return b;
  }
  function learn(bit) { const b = dhBook(); if (!(b.tip & bit)) { b.tip |= bit; dhKeep(b); } }

  // ── 글 ──
  function say(x) { queue.push(x); queue.sort((p, q) => p.pri - q.pri); }
  function pump(dt) {
    if (alert) { alert.t += dt; if (alert.t > alert.dur) alert = null; }
    if (card) { card.t += dt; if (card.t > card.dur) card = null; }
    if (!card) { const i = queue.findIndex(q => !q.big); if (i >= 0) { const q = queue.splice(i, 1)[0]; card = { head: q.head, text: q.text, t: 0, dur: q.dur }; } }
    const i = queue.findIndex(q => q.big); if (i >= 0 && (!alert || alert.pri === -2 || queue[i].pri < alert.pri && queue[i].pri === -3)) { const q = queue.splice(i, 1)[0]; alert = { text: q.text, t: 0, dur: q.dur || 0.9, pri: q.pri }; }   // 큰 글은 하나씩. 배우는 글(-3)만 끼어들고, "아슬!"(-2)은 비켜 준다
  }
  function crumbs(n, x, y, cols) { if (calmMode) return; for (let i = 0; i < n; i++) confetti.push({ x, y, vx: rnd(-120, 120), vy: rnd(-260, -60), c: cols[i % cols.length], t: 0, life: rnd(0.8, 1.4), r: rnd(3, 6) }); }
  // 일어난 일을 화면에 옮긴다
  function events() {
    for (const e of S.ev) {
      if (e.k === 'paper') say({ head: e.head, text: e.text, pri: e.pri, dur: e.dur });
      else if (e.k === 'note') { if (e.pre) continue; say({ text: e.text, big: 1, pri: e.hint ? -3 : -1, dur: e.dur || 0.9 }); }
      else if (e.k === 'ab') { if (t - abLast > 1.6) { abShow = { name: e.name, t: 0 }; abLast = t; } else if (!abShow) abShow = null; }
      else if (e.k === 'jump') beep(520, 0.07, 'triangle', 0.05, 1.3);
      else if (e.k === 'coin') { beep(e.big ? 880 : 1100, 0.05, 'square', 0.025, 1.2); }
      else if (e.k === 'near') { bump(3); if (!alert && !queue.some(q => q.big)) say({ text: '아슬!', big: 1, pri: -2, dur: 0.5 }); buzz(12); }
      else if (e.k === 'gain') plus = { n: e.n + (plus && plus.t < 0.15 ? plus.n : 0), t: 0 };
      else if (e.k === 'bubble') { bump(6); buzz(30); beep(900, 0.08, 'sine', 0.05, 1.6); }
      else if (e.k === 'band') { bump(10); freeze = 0.15; stag = { t: 0 }; edge = { t: 0, dur: 0.15 }; buzz([30, 40, 30]); bank('band'); }
      else if (e.k === 'fling') { bump(5); }
      else if (e.k === 'ghost') { for (let i = 0; i < 7; i++) dust.push({ x: W / 2 + S.lx * DH_LANE * 0.7 + rnd(-26, 26), y: H * 0.72 - S.y - rnd(4, 40), vx: rnd(-40, 40), vy: rnd(-70, -20), t: 0, life: rnd(0.3, 0.5), r: rnd(5, 10) }); }
      else if (e.k === 'learn') learn(e.bit);
      else if (e.k === 'save') bank(e.why);
      else if (e.k === 'place') { lastPlace = S.segAt(S.dist).dig ? 'dig' : e.id; skyF = { from: skyKey, t: 0 }; bump(4); bank('place'); }
      else if (e.k === 'dig') { sweep = { t: 0, dir: 1 }; bump(6); buzz([20, 30, 20]); say({ text: '쏙!', big: 1, pri: -1, dur: 0.8 }); }
      else if (e.k === 'pop') { if (!S.dig && S.pops) { sweep = { t: 0, dir: -1 }; bump(6); buzz([30, 40, 30]); } }
      else if (e.k === 'finish') { finished = true; fin = { t: 0 }; finClock = 0; finLines = [[2.6, DH_TXT.end[1], 2.1], [4.8, DH_TXT.end[2], 2.3]]; bank('finish'); crumbs(40, W / 2, H * 0.5, ['#ff6b6b', '#ffd23e', '#5fb6ff', '#6fcf7f']); buzz([25, 60, 25, 60, 45]); }
          }
    S.ev.length = 0;
  }
  let skyKey = lastPlace;
  const bump = n => { if (n) shk2 = Math.max(shk2, n); }; let shk2 = 0;   // 떨림은 core의 shake로 넘긴다(이름이 같아 가려지면 한 번도 안 난다)

  // ── 손 ── 톡이나 위로 밀기=점프, 옆으로 밀기=갈래, 아래로 밀기=숙이기. 시간은 실제 시각으로 잰다
  let fg = null;   // 손가락: { x, y, ax, ay, at 기준점을 옮긴 때, t0, state, jumpAt, lock, calm, cx, cy }
  const TH = 16, WATCH = 45, UNDO = 160, ANCHOR = 120, QUIET = 80, TURN = 26;
  const now = () => performance.now();
  function decide(dx, dy, was) {
    const ax = Math.abs(dx), ay = Math.abs(dy); let dir;
    if (ax >= ay) dir = dx > 0 ? 'r' : 'l'; else dir = dy < 0 ? 'u' : 'd';
    if (dir === 'u') { if (fg.state !== 'jumped') { S.jump(); fg.jumpAt = now(); } }
    else { if (fg.state === 'jumped' && now() - fg.jumpAt < UNDO) S.unjump(); if (dir === 'l') S.move(-1); else if (dir === 'r') S.move(1); else S.duckDo(); }
    fg.state = 'locked'; fg.lock = dir; fg.ax = fg.x; fg.ay = fg.y; fg.at = now(); fg.mx = fg.x; fg.my = fg.y; fg.qt = now(); fg.lm = now(); fg.ex = fg.x; fg.ey = fg.y;
  }
  function down(x, y) {
    const tt = now(); S.touch(); fg = { x, y, ax: x, ay: y, at: tt, t0: tt, state: 'watch', jumpAt: -1e9, lock: '', mx: x, my: y, qt: tt, lm: tt };
  }
  function move(x, y) {
    if (!fg || over) return; const tt = now(); if (fg.state === 'locked' && Math.hypot(x - fg.x, y - fg.y) > 1) fg.lm = tt; fg.x = x; fg.y = y;
    // 기준점은 0.12초마다 지금 자리로 옮긴다: 천천히 흘러내린 손가락은 민 것이 아니다. (한꺼번에 몰려온 빠른 움직임은 흘러내림이 아니니 그대로 본다)
    let dx = x - fg.ax, dy = y - fg.ay, d = Math.hypot(dx, dy); const gap = tt - fg.at;
    if (gap >= ANCHOR && fg.state !== 'locked' && d / gap < TH / ANCHOR) { fg.ax = x; fg.ay = y; fg.at = tt; dx = dy = d = 0; }
    if (fg.state === 'watch') { if (d > TH) decide(dx, dy); }
    else if (fg.state === 'jumped') { if (d > TH && tt - fg.jumpAt < UNDO) { if (Math.abs(dy) > Math.abs(dx) && dy < 0) { fg.ax = x; fg.ay = y; } else decide(dx, dy); } else if (tt - fg.jumpAt >= UNDO) fg.state = 'free'; }
    if (fg.state === 'free') { if (d > TH) decide(dx, dy); }
    else if (fg.state === 'locked') {
      // 이어 밀려면 0.08초 멈추거나(6 아래로 움직임), 다른 쪽으로 26 넘게 꺾는다. 꺾는 길이는 가장 멀리 간 자리에서 잰다
      const L = fg.lock; fg.ex = L === 'r' ? Math.max(fg.ex, x) : L === 'l' ? Math.min(fg.ex, x) : fg.ex; fg.ey = L === 'd' ? Math.max(fg.ey, y) : L === 'u' ? Math.min(fg.ey, y) : fg.ey;
      const mv = Math.hypot(x - fg.mx, y - fg.my); if (tt - fg.qt >= QUIET) { if (mv < 6) { fg.state = 'free'; fg.ax = x; fg.ay = y; fg.at = tt; } fg.mx = x; fg.my = y; fg.qt = tt; }
      const back = { l: x - fg.ex, r: fg.ex - x, u: y - fg.ey, d: fg.ey - y }[L];
      if (fg.state === 'locked' && back > TURN) { fg.state = 'free'; fg.ax = L === 'l' || L === 'r' ? fg.ex : x; fg.ay = L === 'u' || L === 'd' ? fg.ey : y; fg.at = tt; decide(x - fg.ax, y - fg.ay); }
    }
  }
  function watch() {   // 대고 0.045초가 지나도 안 움직였으면 점프. 밀던 손가락이 0.08초 멈추면 이어 밀 수 있다
    if (!fg) return; const tt = now();
    if (fg.state === 'watch' && tt - fg.t0 >= WATCH) { S.jump(); fg.jumpAt = tt; fg.state = 'jumped'; }
    else if (fg.state === 'jumped' && tt - fg.jumpAt >= UNDO) { fg.state = 'free'; fg.ax = fg.x; fg.ay = fg.y; fg.at = tt; }
    else if (fg.state === 'locked' && tt - fg.lm >= QUIET) { fg.state = 'free'; fg.ax = fg.x; fg.ay = fg.y; fg.at = tt; }
  }
  function up() {
    if (state === 'pause') { ramp = 0; bank('pause'); fg = null; return; }
    if (fg && fg.state === 'watch' && !over) { S.jump(); }
    fg = null;
  }
  const cancel = () => { fg = null; };
  function key(k, d) {
    if (!d || over) return;
    if (k === 'ArrowLeft') S.move(-1); else if (k === 'ArrowRight') S.move(1); else if (k === 'ArrowUp' || k === ' ') S.jump(); else if (k === 'ArrowDown') S.duckDo();
  }

  // ── 한 걸음 ──
  function update(dt) {
    watch(); ramp = Math.min(1, ramp + dt / 1.2); const sc = 0.35 + 0.65 * ramp; dt *= sc; t += dt;
    if (edge) { edge.t += dt; if (edge.t > edge.dur) edge = null; }
    if (freeze > 0) { freeze -= dt; pump(dt); return; }
    if (stag) { stag.t += dt; if (stag.t > 0.35) stag = null; }
    for (const d of dust) { d.t += dt; d.x += d.vx * dt; d.y += d.vy * dt; } dust = dust.filter(d => d.t < d.life);
    if (!over) { S.update(dt); } run += (S.dist - dPrev) * 0.8; dPrev = S.dist; holdE = clamp(holdE + (S.hold ? 1 : -1) * dt / 0.18, 0, 1);
    events(); pump(dt);
    if (shk2) { shake(shk2); shk2 = 0; }
    if (skyF) { skyF.t += dt; if (skyF.t >= 1) { skyKey = lastPlace; skyF = null; } }
    if (sweep) { sweep.t += dt; if (sweep.t > 0.9) sweep = null; }
    if (abShow) { abShow.t += dt; if (abShow.t > 0.8) abShow = null; }
    if (plus) { plus.t += dt; if (plus.t > 0.9) plus = null; }
    if (fin) { fin.t += dt; if (fin.t > 4.7) fin = null; }
    if (finLines.length) { finClock += dt; if (finClock >= finLines[0][0]) { const l = finLines.shift(); say({ head: DH_TXT.end[0], text: l[1], pri: -1.5, dur: l[2] }); } }
    for (const c of confetti) { c.t += dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 500 * dt; } confetti = confetti.filter(c => c.t < c.life);
    if (S.over && !over) { over = 1; finish(); }
    hud(Math.floor(S.dist) + 'm', '코인 ' + S.coin); $('hud').classList.toggle('dim', !!S.dig);
  }

  // ── 그림 ──
  function skyColor() { const to = lastPlace, from = skyF ? skyF.from : to; return css(mix(hex(DH_PLACES[from].sky), hex(DH_PLACES[to].sky), skyF ? clamp(skyF.t, 0, 1) : 1)); }
  function draw() {
    if (over && endT < 0.3 && !calmMode) { const sh = 12 * (1 - endT / 0.3); cx.translate(rnd(-sh, sh), rnd(-sh, sh)); }   // 끝나는 순간의 떨림(core는 끝난 뒤엔 안 흔든다)
    let far = 3.4; const dev = dev0(), cxt = cx, hz = H * 0.25, fy = H * 0.72, vq = S.vq(), dist = S.dist, sway = S.lx * DH_LANE * 0.3, near = -0.62;
    const sOf = q => 0.7 / (q + 0.7), X = (l, s) => W / 2 + (l * DH_LANE - sway) * s, Y = (s, up) => hz + (fy - hz) * s - (up || 0) * s, qOf = z => (z - dist) / vq;
    const seg = S.segAt(dist), pk = seg.dig ? 'dig' : seg.id, PL = DH_PLACES[pk], dig = pk === 'dig', now2 = performance.now() / 1000;
    cxt.fillStyle = PL.gr; cxt.fillRect(-20, -20, W + 40, H + 40);   // 떨릴 때 가장자리에 앞 장면이 남지 않게 바탕을 넓게 깐다
    // 하늘
    cxt.fillStyle = skyColor(); cxt.fillRect(-20, -20, W + 40, hz + 20);
    if (!dig) { cxt.strokeStyle = 'rgba(120,160,200,.16)'; cxt.lineWidth = 1; cxt.beginPath(); for (let i = 0; i < W; i += 18) { cxt.moveTo(i, 0); cxt.lineTo(i, hz); } for (let i = 0; i < hz; i += 18) { cxt.moveTo(0, i); cxt.lineTo(W, i); } cxt.stroke();
      const ps = DH_PLACES[pk].far; ps.forEach((k, i) => { const w = k === 'mount' ? 150 : 96, x = [W * 0.22, W * 0.8, W * 0.5][i % 3]; const B = RO_THINGS[k], h = (B[2] || B[1]) / 100 * w; cxt.globalAlpha = 0.55; roPut(cxt, k, x, hz - h + 3, w, dev, 0); cxt.globalAlpha = 1; });
    } else { const g2 = cxt.createLinearGradient(0, 0, 0, hz); g2.addColorStop(0, '#3a2a2e'); g2.addColorStop(1, '#5a4040'); cxt.fillStyle = g2; cxt.fillRect(-20, -20, W + 40, hz + 20);
      for (let i = 0; i < 9; i++) { const x = hash(i * 3.1) * W, y = hash(i * 7.7) * hz * 0.8; cxt.fillStyle = 'rgba(255,246,201,.35)'; cxt.beginPath(); cxt.arc(x, y, 1.6 + hash(i) * 1.6, 0, 7); cxt.fill(); } }
    // 땅: 장소 조각마다 색을 달리 칠한다. 지평선까지 모눈을 잇고 그 너머는 그 곳의 땅 색으로
    const far0 = far; far = 9; { const sgF = S.segAt(dist + far * vq), pF = DH_PLACES[sgF.dig ? 'dig' : sgF.id]; cxt.fillStyle = pF.gr; cxt.fillRect(-5, hz, W + 10, Y(sOf(far)) - hz + 2); }
    const cuts = [near]; for (const sg of S.segs) if (!sg.first) { const q = qOf(sg.z0); if (q > near + 0.05 && q < far - 0.05) cuts.push(q); } cuts.push(far); cuts.sort((a, b) => a - b);
    for (let i = 0; i < cuts.length - 1; i++) {
      const qa = cuts[i], qb = cuts[i + 1], sg = S.segAt(dist + (qa + qb) / 2 * vq), p2 = DH_PLACES[sg.dig ? 'dig' : sg.id], ya = Y(sOf(qb)), yb = Math.min(H + 4, Y(sOf(qa)));
      cxt.save(); cxt.beginPath(); cxt.rect(-5, ya, W + 10, yb - ya + 1); cxt.clip(); cxt.fillStyle = p2.gr; cxt.fillRect(-5, ya, W + 10, yb - ya + 1);
      cxt.strokeStyle = p2.ln; cxt.lineWidth = 1.4; const z0 = dist + qa * vq, z1 = dist + qb * vq;
      for (let zl = Math.ceil(z0 / 2) * 2; zl <= z1; zl += 2) { const q = (zl - dist) / vq, s = sOf(q); cxt.globalAlpha = Math.min(1, s * 2.4); const y = Y(s); cxt.beginPath(); cxt.moveTo(0, y); cxt.lineTo(W, y); cxt.stroke(); }
      cxt.globalAlpha = 0.75; cxt.beginPath(); for (let k = -13; k <= 13; k++) { const sa = sOf(Math.min(far, qb)), sb = sOf(Math.max(near, qa)); cxt.moveTo(X(k * 0.5, sa), Y(sa)); cxt.lineTo(X(k * 0.5, sb), Y(sb)); } cxt.stroke(); cxt.globalAlpha = 1; cxt.restore();
    }
    far = far0;
    if (dig) for (const e of [-1, 1]) { cxt.fillStyle = DH_PLACES.dig.wall; cxt.beginPath(); cxt.moveTo(X(e * 1.62, sOf(far)), Y(sOf(far))); cxt.lineTo(X(e * 1.62, sOf(near)), Y(sOf(near))); cxt.lineTo(e < 0 ? 0 : W, H); cxt.lineTo(e < 0 ? 0 : W, 0); cxt.lineTo(X(e * 1.62, sOf(far)), Y(sOf(far), 180)); cxt.fill(); }
    // 길 가장자리와 분필 줄
    const strip = (lane, w, col, qa, qb) => { cxt.beginPath(); const Ls = [], Rs = []; for (let q = qb; q >= qa - 1e-6; q -= 0.05) { const s = sOf(q), l = lane(q); Ls.push([X(l - w, s), Y(s)]); Rs.unshift([X(l + w, s), Y(s)]); } [...Ls, ...Rs].forEach((p, i) => i ? cxt.lineTo(p[0], p[1]) : cxt.moveTo(p[0], p[1])); cxt.fillStyle = col; cxt.fill(); };
    for (const z of S.zones) if (z.type === 'bridge') { const qa = Math.max(near + 0.1, qOf(z.z0 + 0.1 * vq)), qb = Math.min(far, z.z1 === Infinity ? far : qOf(z.z1 + 0.35 * vq)); if (qb > qa) { for (const e of [-1, 1]) strip(() => e, 0.5, '#9fd6ea', qa, qb); strip(() => 0, 0.21, '#b98350', qa, qb); strip(() => 0, 0.012, '#8a5a2c', qa, qb); for (let zz = Math.ceil((dist + qa * vq) / 3) * 3; zz < dist + qb * vq; zz += 3) { const q = (zz - dist) / vq, s2 = sOf(q), y = Y(s2); cxt.strokeStyle = '#fff'; cxt.globalAlpha = 0.6; cxt.lineWidth = Math.max(1, 2.4 * s2); for (const e of [-1, 1]) { cxt.beginPath(); cxt.moveTo(X(e * 0.8, s2) - 10 * s2, y); cxt.lineTo(X(e * 0.8, s2) + 10 * s2, y); cxt.stroke(); } cxt.globalAlpha = 1; } } }
    for (const e of [-1.5, 1.5]) strip(() => e, 0.02, dig ? '#c79a78' : '#fff', near + 0.1, far);
    const rows = S.rows.filter(r => !r.endRow); const pathAt = (() => {
      const L = []; let cur = rows.length ? rows[0].was : S.lane; for (const r of rows) { if (r.z0 < dist - 40) { cur = r.p; continue; } L.push([r.z0 + 0.15 * vq, r.z0 + 0.55 * vq, cur, r.p]); cur = r.p; }
      return z => { let c = L.length ? L[0][2] : S.lane; for (const [a, b, f, tt] of L) { if (z < a) return f; if (z < b) { const u = (z - a) / (b - a); return f + (tt - f) * u * u * (3 - 2 * u); } c = tt; } return c; };
    })();
    const la = S.lineA();
    if (la > 0.02) {
      cxt.globalAlpha = la * 0.9; const gaps = rows.filter(r => r.act === 'J').map(r => [qOf(r.z) - 0.5, qOf(r.z) + 0.08]); const a0 = near + 0.1;
      let prev = a0; for (const g of [...gaps.sort((p, q) => p[0] - q[0]).filter(g => g[1] > near && g[0] < far), [far, far]]) { if (g[0] > prev) strip(q => pathAt(dist + q * vq), 0.055, PL.chalk, prev, Math.min(far, g[0])); prev = Math.max(prev, g[1]); } cxt.globalAlpha = 1;
    }
    // 그릴 것을 모아 먼 것부터
    const items = [], alphaOf = q => q > 2.8 ? clamp((3.2 - q) / 0.4, 0, 1) : q < 0 ? clamp(1 + q / 0.06, 0, 1) : 1;
    // 길가 물건과 문
    const sideSet = pk === 'dig' ? [] : PL.side;
    if (sideSet.length) for (let i = Math.floor((dist - 6) / 9); i <= Math.ceil((dist + far * vq) / 9); i++) { const z = i * 9 + hash(i * 1.7) * 4, q = qOf(z); if (q < -0.3 || q > far) continue; const sgp = S.segAt(z); if (sgp.dig) continue; const ks = DH_PLACES[sgp.id].side; if (!ks.length) continue; const k = ks[Math.floor(hash(i * 3.3) * ks.length)], side = i % 2 ? 1 : -1, xl = side * (2.6 + hash(i * 5.1) * 0.7), w = k === 'tree' ? 74 : k === 'lamp' ? 56 : k === 'cloud' ? 80 : 70; items.push({ q, f: () => { const s = sOf(q), B = RO_THINGS[k], h = (B[2] || B[1]) / 100 * w * s; cxt.globalAlpha = 0.72 * alphaOf(q); roPut(cxt, k, X(xl, s), Y(s) - h, w * s, dev, 0); cxt.globalAlpha = 1; } }); }
    for (const sg of S.segs) if (!sg.dig && sg.z0 > dist - 3 && !sg.first) { const q = qOf(sg.z0); if (q > far) continue; const pn = sg.id; items.push({ q, f: () => gate(q, sg) }); }
    function gate(q, sg) {
      const s = sOf(q), x0 = X(-1.8, s), x1 = X(1.8, s), y = Y(s), lw = Math.max(1.2, 2.4 * s), nm = DH_PLACES[sg.id].gate; cxt.globalAlpha = alphaOf(q);
      for (const x of [x0, x1]) inkLine(cxt, [[x - 6 * s, y], [x - 6 * s, y - 200 * s], [x + 6 * s, y - 200 * s], [x + 6 * s, y]], 1, '#cfd6e6', DH_INK, lw);
      inkLine(cxt, [[x0 - 8 * s, y - 200 * s], [x1 + 8 * s, y - 200 * s], [x1 + 8 * s, y - 160 * s], [x0 - 8 * s, y - 160 * s]], 2, '#fff8e6', DH_INK, lw);
      cxt.fillStyle = DH_INK; cxt.font = Math.max(8, 30 * s) + "px 'Do Hyeon'"; cxt.textAlign = 'center'; cxt.fillText(nm, (x0 + x1) / 2, y - 169 * s);
      if (sg.fin && fin !== null && q > -0.2) { /* 테이프는 아래에서 */ } cxt.globalAlpha = 1;
    }
    for (const z of S.zones) if (z.type === 'works') { const q = (z.z0 + 0.45 * vq - dist) / vq; if (q < 1.6 && q > -0.3 && z.lane) items.push({ q, f: () => { const s = sOf(q), x = X(z.lane * 1.0, s), y = Y(s); cxt.globalAlpha = alphaOf(q); dhPut(cxt, 'sign', x, y, s, dev); cxt.fillStyle = DH_INK; cxt.font = Math.max(8, 15 * s) + "px 'Do Hyeon'"; cxt.textAlign = 'center'; cxt.fillText('공사 중', x, y - 42 * s); cxt.globalAlpha = 1; } }); }
    // 가로줄
    const mark = (lane, q, k) => { const a = q - 0.14, z = q - 0.02; if (a < near || a > far) return; const Q = (x, u) => { const qq = a + (z - a) * u; return [X(lane + x, sOf(qq)), Y(sOf(qq))]; }; cxt.fillStyle = DH_CHALK[k]; cxt.beginPath(); [Q(-0.42, 0), Q(0.42, 0), Q(0.42, 1), Q(-0.42, 1)].forEach((p, i) => i ? cxt.lineTo(p[0], p[1]) : cxt.moveTo(p[0], p[1])); cxt.fill();
      cxt.strokeStyle = '#fff'; cxt.lineWidth = Math.max(1.5, 3 * sOf(q)); cxt.lineCap = 'round'; cxt.beginPath(); const c = Q(0, 0.5), w = 0.15 * DH_LANE * sOf(q), h = Math.max(3, 9 * sOf(q) * 1.8);
      if (k === 'J') { cxt.moveTo(c[0] - w, c[1] + h * 0.5); cxt.lineTo(c[0], c[1] - h * 0.5); cxt.lineTo(c[0] + w, c[1] + h * 0.5); } else if (k === 'D') { cxt.moveTo(c[0] - w, c[1] - h * 0.5); cxt.lineTo(c[0], c[1] + h * 0.5); cxt.lineTo(c[0] + w, c[1] - h * 0.5); } else { cxt.moveTo(c[0] - w, c[1] - h * 0.5); cxt.lineTo(c[0] + w, c[1] + h * 0.5); cxt.moveTo(c[0] + w, c[1] - h * 0.5); cxt.lineTo(c[0] - w, c[1] + h * 0.5); } cxt.stroke(); };
    for (const r of rows) {
      const q = qOf(r.z); if (q > far + 0.3 || q < -0.3) continue;
      if (r.hole !== undefined) items.push({ q, f: () => hole(r, q) });
      if (r.pud !== undefined && !r.pudDone) items.push({ q, f: () => { const s = sOf(q); roPut(cxt, 'pudding', X(r.pud, s), Y(s) - 0.38 * 74 * s, 74 * s, dev, Math.sin(now2 * 5) * 0.06); } });
      if (r.chest !== undefined) items.push({ q, f: () => { const s = sOf(q); dhPut(cxt, 'chest', X(r.chest, s), Y(s), s, dev, alphaOf(q)); } });
      for (let k = 0; k < 3; k++) {
        const c = r.cells[k]; const key = r.keys[k], bl = r.blow && r.blow.cells[k] !== '.' ? r.blow.cells[k] : '', fl = r.flung && r.flung.lane === k - 1 ? r.flung : bl ? { t: r.blow.t, dir: k ? 1 : -1 } : null; if (c === '.' && !fl) continue; if (!key) continue;
        const lane = k - 1, mv = c === 'L' || c === 'H' || bl === 'L' || bl === 'H', qq = mv ? q * 1.35 : q; if (qq > far + 0.2 && !mv) continue;
        items.push({ q: qq, f: () => {
          const a = alphaOf(qq), s = sOf(qq); if (a <= 0) return; if (qq > far) return;
          if (fl) { const ft = S.t - fl.t; if (ft > 0.7) return; const up = ft * 520 - ft * ft * 300; cxt.save(); cxt.globalAlpha = a * (1 - ft / 0.7); cxt.translate(X(lane, s) + fl.dir * ft * 160 * s, Y(s) - up * s); cxt.rotate(ft * 7 * fl.dir); dhPut(cxt, key, 0, 0, s, dev); cxt.restore(); return; }
          const laugh = S.fx.swap > 0 && (c === 'X' || c === 'H' || c === 'F');   // 웃다가 주저앉은 것은 뛰어넘는다: 표시도 노랑으로
          if (c === 'J' || c === 'L' || laugh) mark(lane, qq, 'J'); else if (c === 'D') mark(lane, qq, 'D'); else mark(lane, qq, 'X');
          cxt.globalAlpha = r.ghost === lane ? a * 0.38 : a;
          if (laugh) { cxt.save(); cxt.translate(X(lane, s), Y(s)); cxt.scale(1.15, 0.3 + Math.sin(now2 * 14) * 0.05); dhPut(cxt, key, 0, 0, s, dev); cxt.restore(); } else dhPut(cxt, key, X(lane, s), Y(s), s, dev);
          cxt.globalAlpha = 1;
        } });
        if (mv && !fl && qq > 3.1 - 0.7 && qq < 3.6 + 0.7 && q * 1.35 > 2.2) items.push({ q: 3.3, f: () => { const s = sOf(3.2), x = X(lane, s), y = Y(s); cxt.fillStyle = Math.floor(now2 * 6) % 2 ? '#e5484d' : '#ff8a3c'; cxt.beginPath(); cxt.arc(x, y - 22 * 1, 11, 0, 7); cxt.fill(); cxt.strokeStyle = '#fff'; cxt.lineWidth = 2; cxt.stroke(); cxt.fillStyle = '#fff'; cxt.font = "bold 16px 'Do Hyeon'"; cxt.textAlign = 'center'; cxt.fillText('!', x, y - 16); } });
      }
    }
    function hole(r, q) {
      const s = sOf(q), all = r.hole === 'all', lanes = all ? [-1, 0, 1] : [r.hole], a = alphaOf(q); cxt.globalAlpha = a;
      for (const l of lanes) dhPut(cxt, 'hole', X(l, s), Y(s), s * (all ? 1 : 1), dev);
      if (!all) { dhPut(cxt, 'mole', X(r.hole, s), Y(s) - 6 * s, s, dev); }
      if (q < 1.6 && q > -0.1) { const l = all ? 0 : r.hole, x = X(l, s), y = Y(s) - 66 * s; cxt.save(); cxt.translate(x, y - 20 * s); cxt.scale(Math.max(0.6, s * 1.4), Math.max(0.6, s * 1.4)); cxt.fillStyle = '#ffd23e'; rr(-22, -16, 44, 28, 8); cxt.fill(); cxt.strokeStyle = DH_INK; cxt.lineWidth = 2.4; cxt.stroke(); cxt.fillStyle = DH_INK; cxt.font = "22px 'Do Hyeon'"; cxt.textAlign = 'center'; cxt.fillText('쏙!', 0, 6); cxt.restore();
        if (!all) { cxt.fillStyle = '#fff'; for (let i = 1; i <= 4; i++) { const u = i / 5, sx = X(S.lane + (r.hole - S.lane) * u, sOf(q * (1 - u * 0.3)) ), sy = Y(sOf(q * (1 - u * 0.3))); cxt.beginPath(); cxt.arc(sx, sy, 3.4 * s + 1, 0, 7); cxt.fill(); } } }
      cxt.globalAlpha = 1;
    }
    // 기록 줄: 이 친구의 내 최고와 가장 멀리 간 친구의 기록을 그 거리에 가로로 긋는다
    for (const rc of S.rec) {
      const q = qOf(rc.z); if (q > far || q < -0.3) continue;
      items.push({ q, f: () => {
        const s = sOf(q), s2 = sOf(q + 0.12), a = alphaOf(q), col = rc.k === 'me' ? '#ffd23e' : '#ff7ab0', xl = -1.75, xr = 1.75; cxt.globalAlpha = a;
        inkLine(cxt, [[X(xl, s), Y(s)], [X(xr, s), Y(s)], [X(xr, s2), Y(s2)], [X(xl, s2), Y(s2)]], 2, col, DH_INK, Math.max(1.2, 2.2 * s));
        for (const x of [xl, xr]) inkLine(cxt, [[X(x, s), Y(s)], [X(x, s), Y(s) - 96 * s]], 1, null, DH_INK, Math.max(1.6, 4 * s), true);
        if (q < 2.4) { const txt = rc.name + ' ' + Math.floor(rc.z) + 'm', fs = Math.max(13, 34 * s); cxt.font = "700 " + fs + "px Gaegu,'Do Hyeon',sans-serif"; cxt.textAlign = 'center'; const w = cxt.measureText(txt).width + 18 * s + 10, y = Y(s) - 96 * s, h = fs + 8;
          cxt.fillStyle = col; cxt.strokeStyle = DH_INK; cxt.lineWidth = Math.max(1.5, 2.6 * s); rr(W / 2 - w / 2 - S.lx * DH_LANE * 0.3 * s, y - h * 0.5, w, h, 6); cxt.fill(); cxt.stroke(); cxt.fillStyle = DH_INK; cxt.fillText(txt, W / 2 - S.lx * DH_LANE * 0.3 * s, y + fs * 0.32); }
        cxt.globalAlpha = 1;
      } });
    }
    // 코인
    const spin = Math.abs(Math.cos(now2 * 6));
    for (const c of S.coinsL) {
      if (c.got && !c.fly) continue; const q = qOf(c.z); if (q > far || q < -0.4) continue;
      items.push({ q, f: () => {
        let s = sOf(q), x = X(c.l, s), y = Y(s, 24 + (c.up ? (c.fixed ? (c.h || 120) : 60) : 0)), a = alphaOf(q);
        if (c.fly > 0 && c.from) { const u = 1 - c.fly / 0.2; const q0 = c.from[0] / vq, s0 = sOf(q0), x0 = X(c.from[1], s0), y0 = Y(s0, 24); x = x0 + (W / 2 + S.lx * DH_LANE * 0.7 - x0) * u; y = y0 + (Y(1, 40 + S.y) - y0) * u; s = s0 + (1 - s0) * u; a = 1; }
        cxt.globalAlpha = a; if (c.bone) { cxt.fillStyle = 'rgba(255,210,62,.6)'; cxt.beginPath(); cxt.arc(x, y, 30 * s, 0, 7); cxt.fill(); dhPut(cxt, 'bone', x, y + 32 * s, s * 1.5, dev); cxt.globalAlpha = 1; return; } const sz = c.w >= 10 ? 1.9 : 1; cxt.save(); cxt.translate(x, y); cxt.scale(s * sz * (0.35 + 0.65 * Math.abs(Math.cos(now2 * 6 + c.id))), s * sz); cxt.fillStyle = DH_GOLD; cxt.strokeStyle = DH_INK; cxt.lineWidth = 2.4 / Math.max(0.3, s * sz); cxt.beginPath(); cxt.ellipse(0, 0, 11, 13, 0, 0, 7); cxt.fill(); cxt.stroke(); cxt.strokeStyle = '#e29a10'; cxt.lineWidth = 1.5; cxt.beginPath(); cxt.ellipse(0, 0, 6.5, 8.5, 0, 0, 7); cxt.stroke(); if (c.w >= 10) { cxt.fillStyle = '#b8760a'; cxt.font = "13px 'Do Hyeon'"; cxt.textAlign = 'center'; cxt.fillText(c.w, 0, 4.5); } cxt.restore(); cxt.globalAlpha = 1;
      } });
    }
    for (const c of S.things) { if (c.got) continue; const q = qOf(c.z); if (q > far || q < -0.4) continue; items.push({ q, f: () => { const s = sOf(q), a = alphaOf(q); cxt.globalAlpha = a; const bob = Math.sin(now2 * 4 + c.id) * 6; cxt.fillStyle = 'rgba(255,255,255,.55)'; cxt.beginPath(); cxt.ellipse(X(c.l, s), Y(s) - 22 * s + bob * s, 24 * s, 24 * s, 0, 0, 7); cxt.fill(); dhPut(cxt, c.k, X(c.l, s), Y(s) - (10 + bob) * s, s * 1.0, dev); cxt.globalAlpha = 1; } }); }
    // 땅속 끝의 용수철 버섯과 빛
    if (S.dig) { const endq = qOf(S.dig.end), left = (S.dig.end - dist) / vq; items.push({ q: endq, f: () => { const s = sOf(endq); if (endq > far) { return; } dhPut(cxt, 'spring', X(0, s), Y(s), s, dev); } });
      if (left < 5 && left > 0) { const k = (1 - left / 5), s0 = sOf(far), x = X(0, s0), y = Y(s0) - 26; const g2 = cxt.createRadialGradient(x, y, 2, x, y, 20 + 140 * k * k); g2.addColorStop(0, 'rgba(255,255,230,.95)'); g2.addColorStop(1, 'rgba(255,246,201,0)'); items.push({ q: far + 0.05, f: () => { cxt.fillStyle = g2; cxt.fillRect(x - 220, y - 220, 440, 440); } }); } }
    // 끝 장면의 이리와와 테이프
    if (fin) items.push({ q: -0.05, f: () => finScene() });
    items.sort((a, b) => b.q - a.q);
    let drewMe = false; const meQ = 0;
    for (const it of items) { if (!drewMe && it.q < meQ) { me(); drewMe = true; } it.f(); }
    if (!drewMe) me();
    // 몸
    function me() {
      const x = X(S.lx, 1), y = Y(1) - S.y * 1, k = 1.18, st = over ? 0 : Math.asin(Math.sin(run * 1.7) * (1 - holdE)), fl = over ? Math.min(1, fallT / 0.25) : stag ? 0.5 * Math.sin(Math.PI * stag.t / 0.35) : 0; let alpha = 1;
      cxt.fillStyle = 'rgba(43,58,103,.22)'; cxt.beginPath(); cxt.ellipse(x, Y(1) + 1, 25 * (1 - Math.min(0.4, S.y / 300)), 7, 0, 0, 7); cxt.fill();
      cxt.save(); const th = S.fx.thru > 0 || S.fx.sleep > 0, stg = S.fx.rush > 0 || S.fx.big > 0; if (th) { cxt.globalAlpha = 0.5; } else if (S.safe > 0 && !stg && Math.floor(now2 * 14) % 2) cxt.globalAlpha = 0.55;
      const bigK = S.fx.big > 0 ? 1.5 : 1;
      if (stg) { cxt.fillStyle = 'rgba(255,210,62,.45)'; cxt.strokeStyle = '#ffd23e'; cxt.lineWidth = 3; cxt.beginPath(); cxt.ellipse(x, y - 44 * bigK, 38 * bigK, 56 * bigK, 0, 0, 7); cxt.fill(); cxt.stroke(); }
      if (S.hov > 0) { cxt.globalAlpha = 1; inkLine(cxt, inkRound(x, Y(1) - S.y + 4, 36, 14, 14), 3, '#fff', DH_INK, 2.4); inkDots(cxt, [[x - 26, Y(1) - S.y + 8], [x + 24, Y(1) - S.y + 10]], 12, '#fff'); }
      if (S.arc || S.jumpBig && S.y > 20) { cxt.strokeStyle = '#ffd23e'; cxt.lineWidth = 3; cxt.beginPath(); cxt.ellipse(x, y + 2, 26, 8, 0, 0, 7); cxt.stroke(); }
      dhRunner(cxt, who, x, y, k * bigK, { a: st, up: S.y, duck: S.duck > 0 ? 1 : 0, fall: fl, t: now2, lean: S.tilt > 0 ? Math.sin(now2 * 40) * 0.8 : 0 });
      cxt.restore();
      if (S.guard) { cxt.fillStyle = 'rgba(160,220,255,.28)'; cxt.strokeStyle = 'rgba(255,255,255,.8)'; cxt.lineWidth = 2; cxt.beginPath(); cxt.ellipse(x, y - 34, 36, 48, 0, 0, 7); cxt.fill(); cxt.stroke(); }
      if (!S.band) { cxt.save(); cxt.translate(x + 8, y - 80 * k * bigK + 4); cxt.rotate(0.3); inkLine(cxt, [[-8, -4], [8, -4], [8, 4], [-8, 4]], 2, '#f7c9a0', DH_INK, 1.6); cxt.restore(); }
      if (over) { for (let i = 0; i < 3; i++) { const a = now2 * 6 + i * 2.1; inkLine(cxt, dcStar(x + Math.cos(a) * 30, y - 90 + Math.sin(a) * 8, 7), 3, '#ffe27a', DH_INK, 1.4); } }
      if (S.fx.sleep > 0) { cxt.fillStyle = DH_INK; cxt.font = "22px 'Do Hyeon'"; cxt.textAlign = 'left'; cxt.fillText('z z', x + 20, y - 100 - Math.sin(now2 * 3) * 6); }
      if (abShow) { const f = 1 - abShow.t / 0.8; cxt.globalAlpha = Math.min(1, f * 3); cxt.font = "700 24px Gaegu,'Do Hyeon',sans-serif"; cxt.textAlign = 'center'; cxt.lineJoin = 'round'; cxt.strokeStyle = '#fff'; cxt.lineWidth = 6; cxt.strokeText(abShow.name, x, y - 108 * bigK - abShow.t * 24); cxt.fillStyle = '#c2410c'; cxt.fillText(abShow.name, x, y - 108 * bigK - abShow.t * 24); cxt.globalAlpha = 1; }
      if (plus) { cxt.globalAlpha = Math.min(1, (0.9 - plus.t) * 4); cxt.font = "700 28px Gaegu,'Do Hyeon',sans-serif"; cxt.textAlign = 'center'; cxt.lineJoin = 'round'; cxt.strokeStyle = DH_INK; cxt.lineWidth = 6; const px = x + (S.lx > 0.5 ? -56 : 56), py = y - 40 - plus.t * 30; cxt.strokeText('+' + plus.n, px, py); cxt.fillStyle = '#ffd23e'; cxt.fillText('+' + plus.n, px, py); cxt.globalAlpha = 1; }
      // 멈춰 기다리는 동안: 해야 할 손동작을 화살표로 보여 준다
      if (S.hold && S.tut.row) { const side = S.tut.row.tut === 1, d = S.tut.row.tut === 4 ? 1 : -1, m = (now2 * 1.6 % 1) * 16; for (const e of side ? [-1, 1].filter(e => Math.abs(S.lane + e) <= 1) : [0]) { cxt.save(); cxt.translate(side ? x + e * (58 + m) : x, side ? y - 44 : y + (d > 0 ? 34 + m : -128 - m)); cxt.rotate(side ? (e > 0 ? Math.PI / 2 : -Math.PI / 2) : d > 0 ? Math.PI : 0); inkLine(cxt, [[0, -20], [20, 2], [8, 2], [8, 20], [-8, 20], [-8, 2], [-20, 2]], 4, '#ffd23e', DH_INK, 2.6); cxt.restore(); } }
      // 손동작으로 켜는 능력이 준비됐다
      if (S.ready()) { const b = Math.sin(now2 * 6) * 3; cxt.save(); cxt.translate(x + 30, y - 84 + b); cxt.fillStyle = '#fff'; cxt.strokeStyle = DH_INK; cxt.lineWidth = 2; cxt.beginPath(); cxt.arc(0, 0, 11, 0, 7); cxt.fill(); cxt.stroke(); glyph(cxt, 0, 0, 0.5); cxt.restore(); }
    }
    function finScene() {
      const f = fin.t, s0 = sOf(0 + 0.0), xx = W / 2;
      if (f < 0.6) { inkLine(cxt, [[xx - 150, fy - 12], [xx + 150, fy - 12]], 1, null, '#ff6b6b', 3, true); }
      // 이리와와 수레
      const ox = Math.max(44, W / 2 - 150), oy = fy + 10; cxt.save(); const c = CAST[10]; cxt.translate(ox, oy); inkLine(cxt, inkBox(-20, -34, 40, 28), 2, '#e0a052', DH_INK, 2.4); inkDots(cxt, [[-12, -4], [12, -4]], 7, '#cfd6e6'); inkLine(cxt, [[-4, -50], [34, -44], [26, -60]], 3, null, '#fff', 4, true); castHead(cxt, c, 0, -82 + Math.sin(f * 12) * 2, 1); inkLine(cxt, [[14, -64], [40, -92 + Math.sin(f * 12) * 10]], 5, null, '#9fe3dc', 7, true); cxt.restore();
    }
    // 능력이 켜진 동안 화면 전체로 알린다: 느려짐은 파란 빛, 질주는 바람 줄
    if (S.fx.slow > 0) { cxt.fillStyle = 'rgba(60,120,255,.2)'; cxt.fillRect(-20, -20, W + 40, H + 40); }
    if (S.fx.rush > 0 && !calmMode) { cxt.strokeStyle = 'rgba(255,255,255,.75)'; cxt.lineWidth = 4; cxt.lineCap = 'round'; cxt.beginPath(); for (let i = 0; i < 12; i++) { const u = (now2 * 2.2 + hash(i * 2.3)) % 1, a = 0.25 + hash(i * 5.9) * 1.1, e = i % 2 ? 1 : -1, r0 = 150 + u * 330, dx = Math.cos(a) * e, dy = Math.sin(a); cxt.moveTo(W / 2 + dx * r0, hz + dy * r0); cxt.lineTo(W / 2 + dx * (r0 + 60), hz + dy * (r0 + 60)); } cxt.stroke(); }
    // 빠를수록 바람 줄: 초속 13m부터 옅게, 17m에서 가장 진하게
    { const vn = S.vNow(); if (!calmMode && vn > 13 && !(S.fx.rush > 0)) { const f = clamp((vn - 13) / 4, 0, 1); cxt.strokeStyle = 'rgba(255,255,255,' + (0.14 + 0.4 * f).toFixed(2) + ')'; cxt.lineWidth = 2 + f; cxt.lineCap = 'round'; cxt.beginPath(); for (let i = 0; i < 7 + Math.round(f * 7); i++) { const u = (now2 * (1.5 + f) + hash(i * 2.3)) % 1, a = 0.2 + hash(i * 5.9) * 1.0, e = i % 2 ? 1 : -1, r0 = 170 + u * 330, dx = Math.cos(a) * e, dy = Math.sin(a), ln = 36 + f * 36; cxt.moveTo(W / 2 + dx * r0, hz + dy * r0); cxt.lineTo(W / 2 + dx * (r0 + ln), hz + dy * (r0 + ln)); } cxt.stroke(); } }
    // 날씨처럼 쓸리는 도화지
    if (sweep) { const u = clamp(sweep.t / 0.9, 0, 1), cover = u < 0.35 ? u / 0.35 : 1 - (u - 0.35) / 0.65; cxt.fillStyle = '#c9a77a'; if (sweep.dir > 0) cxt.fillRect(-5, H * (1 - cover), W + 10, H * cover + 5); else cxt.fillRect(-5, -5, W + 10, H * cover + 5); cxt.strokeStyle = 'rgba(120,80,40,.5)'; cxt.lineWidth = 3; const ey = sweep.dir > 0 ? H * (1 - cover) : H * cover; cxt.beginPath(); cxt.moveTo(0, ey); cxt.lineTo(W, ey); cxt.stroke(); }
    // 색종이
    for (const c of confetti) { cxt.globalAlpha = Math.max(0, 1 - c.t / c.life); cxt.fillStyle = c.c; cxt.fillRect(c.x, c.y, c.r, c.r * 0.6); } cxt.globalAlpha = 1;
    // 끝 장면의 지도
    if (fin && fin.t > 0.5 && fin.t < 3.2) { const f = fin.t - 0.5, drop = f < 0.4 ? f / 0.4 : f > 2.1 ? Math.max(0, 1 - (f - 2.1) / 0.5) : 1, w = W - 40, h = 190, y = -h + (hz * 0.55 + h) * (drop * drop * (3 - 2 * drop)) - 6; cxt.save(); cxt.translate(20, y); cxt.fillStyle = 'rgba(16,20,44,.25)'; cxt.fillRect(4, 5, w, h); dhMap(cxt, w, h, clamp((f - 0.4) / 1.5, 0, 1) * 3, null); cxt.strokeStyle = DH_INK; cxt.lineWidth = 3; cxt.strokeRect(0, 0, w, h);
      if (f > 1.9) { cxt.fillStyle = '#d9363e'; cxt.font = "700 44px Gaegu,'Do Hyeon',sans-serif"; cxt.textAlign = 'center'; cxt.fillText('이리 와', w / 2, h - 20); } cxt.restore(); }
    // 먼지(능력으로 뚫고 지날 때)와 부딪힘의 붉은 테
    for (const d of dust) { cxt.globalAlpha = 0.65 * (1 - d.t / d.life); cxt.fillStyle = '#f3e6cf'; cxt.beginPath(); cxt.arc(d.x, d.y, d.r * (0.6 + d.t / d.life), 0, 7); cxt.fill(); } cxt.globalAlpha = 1;
    if (edge) { const a = 1 - edge.t / edge.dur, g3 = cxt.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) / 2); g3.addColorStop(0, 'rgba(217,54,62,0)'); g3.addColorStop(1, 'rgba(217,54,62,' + (0.85 * a).toFixed(2) + ')'); cxt.fillStyle = g3; cxt.fillRect(-20, -20, W + 40, H + 40); }
    cxt.font = DH_FONT; paper(); notice();
    // 하단 가림 표시 대신 가운데 안내
    meter();
    if (S.zones.length) for (const z of S.zones) { const q = (z.z0 + 0.5 * vq - dist) / vq; if (z.type === 'bridge' && q < 1.2 && q > -0.6) { cxt.globalAlpha = Math.min(1, (q + 0.6) * 3); cxt.fillStyle = '#fff'; cxt.strokeStyle = DH_INK; cxt.lineJoin = 'round'; cxt.lineWidth = 6; cxt.font = "700 40px Gaegu,'Do Hyeon',sans-serif"; cxt.textAlign = 'center'; cxt.strokeText('가운데로!', W / 2, H * 0.34); cxt.fillText('가운데로!', W / 2, H * 0.34); cxt.globalAlpha = 1; } }
  }
  // 쪽지 한 장. 넘치면 두 줄의 길이가 가장 비슷한 띄어쓰기에서 나눈다
  function paper() {
    if (!card) return; const f = Math.min(1, card.t * 6 + 0.1, (card.dur - card.t) * 5); if (f <= 0) return;
    const wide = Math.min(W, 460) - 80; cx.font = DH_FONT; cx.textAlign = 'center'; const wd = s => cx.measureText(s).width;
    const rows = card.text ? (wd(card.text) <= wide ? [card.text] : (() => { const w2 = card.text.split(' '), cuts = w2.slice(1).map((_, i) => [w2.slice(0, i + 1).join(' '), w2.slice(i + 1).join(' ')]); return cuts.length ? cuts.reduce((a, c) => Math.max(wd(c[0]), wd(c[1])) < Math.max(wd(a[0]), wd(a[1])) ? c : a) : [card.text]; })()) : [];
    const w = Math.max(170, wd(card.head) + 40, ...rows.map(wd)) + 44, h = 42 + rows.length * 30;
    cx.save(); cx.globalAlpha = f; cx.translate(W / 2, H * 0.145 - (calmMode ? 0 : (1 - f) * 14)); cx.rotate(-0.012); cx.fillStyle = 'rgba(16,20,44,.28)'; cx.fillRect(3 - w / 2, 4, w, h); cx.fillStyle = '#fffdf2'; cx.fillRect(-w / 2, 0, w, h); cx.fillStyle = '#d9363e'; cx.fillRect(-w / 2, 0, w, 5);
    cx.font = "700 18px Gaegu,'Do Hyeon',sans-serif"; cx.fillStyle = '#c2410c'; cx.fillText(card.head, 0, 28); cx.font = DH_FONT; cx.fillStyle = '#14264f'; rows.forEach((s, i) => cx.fillText(s, 0, 57 + i * 30)); if (!rows.length) { cx.restore(); return; } cx.restore();
  }
  function notice() {
    if (!alert) return; const f = Math.min(1, alert.t * 8 + 0.2, (alert.dur - alert.t) * 6), y = H * 0.145 + 30 + (card ? 96 : 0) - (calmMode ? 0 : alert.t * 12); if (f <= 0) return;
    cx.save(); cx.globalAlpha = f; cx.font = "700 44px Gaegu,'Do Hyeon',sans-serif"; cx.textAlign = 'center'; cx.lineJoin = 'round'; cx.lineWidth = 8; cx.strokeStyle = '#fff'; cx.strokeText(alert.text, W / 2, y); cx.fillStyle = '#d9363e'; cx.fillText(alert.text, W / 2, y); cx.restore();
  }
  // 점수판 옆의 반창고와 능력 딱지: 멈춤 단추의 한가운데 높이에 맞춘다
  function glyph(g, x, y, k) {
    g.save(); g.translate(x, y); g.scale(k * 2, k * 2); g.strokeStyle = DH_INK; g.fillStyle = DH_INK; g.lineWidth = 2; g.lineCap = g.lineJoin = 'round'; const f = P.ab.fx || P.ab.on;
    if (f === 'rush') { g.beginPath(); g.moveTo(2, -9); g.lineTo(-5, 1); g.lineTo(0, 1); g.lineTo(-2, 9); g.lineTo(6, -2); g.lineTo(1, -2); g.closePath(); g.fill(); }
    else if (f === 'clear') { g.font = "bold 16px 'Do Hyeon'"; g.textAlign = 'center'; g.fillText('!!', 0, 5); }
    else if (f === 'thru' || f === 'sleep') { g.beginPath(); g.arc(0, -2, 6, Math.PI, 0); g.lineTo(6, 8); g.lineTo(3, 5); g.lineTo(0, 8); g.lineTo(-3, 5); g.lineTo(-6, 8); g.closePath(); g.stroke(); }
    else if (f === 'pull') { g.beginPath(); g.arc(0, 0, 3, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, 8, 0, 7); g.stroke(); }
    else if (f === 'coin') { g.beginPath(); g.ellipse(0, 0, 6, 8, 0, 0, 7); g.stroke(); g.font = "bold 9px 'Do Hyeon'"; g.textAlign = 'center'; g.fillText('$', 0, 3.5); }
    else if (f === 'fly') { g.beginPath(); g.arc(-4, 2, 4, 0, 7); g.arc(1, -2, 5, 0, 7); g.arc(6, 2, 4, 0, 7); g.stroke(); }
    else if (f === 'slow') { g.beginPath(); g.arc(0, 0, 8, 0, 7); g.moveTo(0, -5); g.lineTo(0, 0); g.lineTo(4, 3); g.stroke(); }
    else if (f === 'big') { g.beginPath(); g.moveTo(-7, 6); g.lineTo(0, -8); g.lineTo(7, 6); g.closePath(); g.stroke(); }
    else { g.beginPath(); g.moveTo(-6, 5); g.lineTo(0, -7); g.lineTo(6, 5); g.stroke(); }
    g.restore();
  }
  function meter() {
    const b = $('pause').getBoundingClientRect(), x0 = b.left / scale, cy = (b.top + b.height / 2) / scale; let x = x0 - 28;
    if (S.band || true) { cx.save(); cx.translate(x, cy); cx.globalAlpha = S.band ? 1 : 0.28; cx.rotate(-0.25); inkLine(cx, [[-17, -8], [17, -8], [17, 8], [-17, 8]], 2, '#f7c9a0', DH_INK, 2); inkLine(cx, inkBox(-6, -6, 12, 12), 3, '#fff3e0', DH_INK, 1.4); cx.restore(); x -= 40; }
    const m = S.meter(); if (m >= 0) { cx.save(); cx.translate(x, cy); cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(0, 0, 17, 0, 7); cx.fill(); const ready = m >= 0.999; cx.fillStyle = ready ? '#ffd23e' : '#ffe27a'; cx.beginPath(); cx.moveTo(0, 0); cx.arc(0, 0, 17, -1.571, -1.571 + 6.283 * Math.max(0.02, m)); cx.closePath(); cx.fill(); cx.strokeStyle = DH_INK; cx.lineWidth = 2.2; cx.beginPath(); cx.arc(0, 0, 17, 0, 7); cx.stroke(); glyph(cx, 0, 0, 0.55); cx.restore(); }
  }

  // ── 끝 ──
  function finish() {
    fallT = 0; endT = 0; edge = { t: 0, dur: 0.42 }; stag = null; afterglow(); const b = bank('end'), c = S.over, pl = DH_PLACES[c.place] || DH_PLACES.yard, hit = DH_HIT[c.key] || ['', ''];
    const lines = [];
    if (finished && book0.lap < 3) lines.push('이리와가 같이 달린다!');
    const buy = DH_PALS.map((p, i) => [i, p.price]).filter(([i, p]) => p > 0 && !b.got.includes(i)).sort((x, y) => x[1] - y[1])[0];
    let act = null, go = '', crossed = false;
    if (buy) {
      if (book0.coin < buy[1] && b.coin >= buy[1]) { lines.push(DH_PALS[buy[0]].n + '에게 간식을 사 줄 수 있다'); crossed = true; act = () => dashDen(buy[0]); go = '간식 사 주러 가기'; }
      else if (b.coin < buy[1] && buy[1] - b.coin <= 150) lines.push(DH_PALS[buy[0]].n + '까지 코인 ' + (buy[1] - b.coin) + '개');
    }
    const lapDone = Math.floor((S.dig ? S.pn + 1 : S.pn) / 4);
    lines.push((lapDone + 1) + '바퀴까지 ' + Math.max(0, Math.round(((lapDone + 1) * 4 - (S.dig ? S.pn + 1 : S.pn)) * DH_PLACE_M - (S.dig ? 0 : S.at))) + 'm');
    const x = { say: finished ? '줄을 위에서 보니 글씨였다. 이리 와.' : hit[1], note: '코인 +' + S.coin + ', 모은 코인 ' + b.coin + (lines.length ? '\n' + lines[0] : '') };
    if (finished) Object.assign(x, { win: true, act: () => dashDen(), go: '지도 보러 가기', also: ['한 판 더'] });
    else if (crossed) Object.assign(x, { win: true, act, go, also: ['한 판 더'] });
    end(finished ? '줄 끝까지 갔다!' : pl.name + '에서 넘어졌다', x);
  }
  // 끝나면 core는 더 그리지 않는다. 결과창(0.45초 뒤)이 뜨기 전까지 넘어지는 모습과 붉은 테를 직접 그린다
  let last = 0;
  function afterglow() {
    last = performance.now();
    const go = tt => { if (state !== 'over' || game !== self || endT > 0.6) return; const dt = clamp((tt - last) / 1000 || 0, 0, 0.034); last = tt; fallT += dt; endT += dt; if (edge) { edge.t += dt; if (edge.t > edge.dur) edge = null; } for (const d of dust) { d.t += dt; d.x += d.vx * dt; d.y += d.vy * dt; } dust = dust.filter(d => d.t < d.life); cx.save(); draw(); cx.restore(); requestAnimationFrame(go); };
    requestAnimationFrame(go);
  }
  // 지금 어디까지: 시험이 본다
  const test = { S: () => S, say: x => say(x), card: () => card, alert: () => alert, queue: () => queue, now: () => ({ ramp, over, fg: fg && fg.state, sweep: !!sweep }), bank, finished: () => finished, hudDim: () => !!S.dig };
  const self = { update, draw, down, move, up, cancel, key, mid: () => Math.floor(S.dist) + 'm, 코인 ' + S.coin, unit: 'm', best: 'dash-' + pal, score: () => Math.floor(S.dist), test };
  return self;
};

// ── ⑤ 아지트 ── 달리기 전에 친구를 고르고 간식을 사 주는 곳
// 친구 한 명의 얼굴(머리만). (x, y)가 얼굴 한가운데
function dhFace(g, id, x, y, s) {
  const P = DH_PALS[id];
  if (P.an) dhAnimalFace(g, DH_AN[P.an], x, y, s);
  else if (P.cast < 0) { const m = dcMe(runBook().fit); g.save(); g.translate(x, y); g.scale(s, s); m.back(g, null); m.face(g, 1); g.restore(); }
  else castHead(g, CAST[P.cast], x, y, s);
}
const dhWho = id => { const P = DH_PALS[id]; return P.an ? dhAnimal(DH_AN[P.an]) : P.cast < 0 ? dcMe(runBook().fit) : dcKid(CAST[P.cast]); };
// 앞모습 인형(돌아선 모습)
function dhFront(g, id, x, y, k) {
  const P = DH_PALS[id], w = dhWho(id); g.save(); g.translate(x, y); g.scale(k, k);
  if (P.an) { const o = DH_AN[P.an]; dcDoll(g, { col: o.c, sl: o.c, pant: o.c, cl: 9, back: null, face: g2 => dhAnimalFace(g2, o, 0, 0, 1) }, {}); } else dcDoll(g, w, {});
  g.restore();
}
const dhSnack = id => { const P = DH_PALS[id]; return P.an ? DH_ASNACK[P.an] : DH_SNACK[CAST[P.cast].it]; };
function dhSnackArt(g, id, x, y) {   // 간식 그림(아주 작게)
  const P = DH_PALS[id]; if (!P.an) return castSnack(g, CAST[P.cast].it, x, y);
  g.save(); g.translate(x, y); const k = P.an;
  if (k === 'dog') { inkLine(g, [[-9, -2], [-6, -6], [-3, -3], [3, -3], [6, -6], [9, -2], [6, 3], [3, 0], [-3, 0], [-6, 3]], 1, '#fff8e6', CAST_INK, 1.6); }
  else if (k === 'mole') { inkLine(g, [[-10, 0], [-4, -5], [4, 3], [10, -2], [10, 3], [4, 7], [-4, 0], [-10, 5]], 1, '#ff8fb8', CAST_INK, 1.6); }
  else if (k === 'rabbit') { inkLine(g, [[-9, -4], [9, 0], [-9, 4]], 1, '#ff9d2e', CAST_INK, 1.6); inkLine(g, [[-9, -2], [-13, -7], [-6, -7]], 2, '#5dae5d', CAST_INK, 1.2); }
  else if (k === 'cat') { inkLine(g, [[-11, 0], [-4, -6], [6, -5], [11, -8], [11, 8], [6, 5], [-4, 6]], 1, '#9fc3e8', CAST_INK, 1.6); inkDots(g, [[-6, -1]], 1.3, CAST_INK); }
  else if (k === 'turtle') { inkLine(g, inkRound(0, 0, 8, 10, 9), 1, '#8fce8a', CAST_INK, 1.6); inkLine(g, [[-4, -6], [-1, 0], [-5, 4]], 2, null, '#4f9a5f', 1.2, true); }
  else if (k === 'squirrel') { inkLine(g, [[-6, -3], [6, -3], [7, 4], [0, 9], [-7, 4]], 1, '#b9793f', CAST_INK, 1.6); inkLine(g, [[-7, -3], [0, -8], [7, -3]], 2, '#8a4f2a', CAST_INK, 1.4); }
  else { inkLine(g, [[-7, -4], [7, -4], [7, 7], [-7, 7]], 1, '#ffc933', CAST_INK, 1.6); inkLine(g, [[-8, -4], [8, -4]], 2, null, '#a9764a', 3, true); }
  g.restore();
}
const DH_DENLINES = [   // 지도 밑의 한 줄: 호각쌤과 이리와의 말
  b => b.runs === 0 ? '호각쌤: 줄 따라 한 바퀴만 뛰고 와' : null,
  b => b.got.length >= DH_PALS.length ? '이리와: 다 왔다! 그런데 왜 불렀더라' : null,
  b => b.lap >= 3 ? '이리와: 친구들도 데리고 와!' : null,
  b => b.lap === 2 ? '"이리"? 늑대가 그었나?' : null,
  b => b.lap === 1 ? '지도를 보니 글씨 같다. "이"?' : null,
  b => '호각쌤: 아직도 한 바퀴를 못 돌았어?'];
let dhView = -1, dhArm = -1, dhSay = null, dhRaf = 0, dhTurn = 0, dhTurnTo = 0;
function dashDen(view) {
  openPage('den'); const b = dhBook(); dhView = view !== undefined && view !== null && DH_PALS[view] ? view : b.me; dhArm = -1; dhSay = null; dhTurn = dhTurnTo = 0;
  dhDenPaint(); const ma = $('den'); ma.scrollTop = 0; cancelAnimationFrame(dhRaf); dhRaf = requestAnimationFrame(dhDenLoop);
}
function dhDenLoop(t) {
  if ($('den').hidden) return; const c = $('denme'), g = c.getContext('2d'), d = Math.min(devicePixelRatio || 1, 2); if (c.width !== 132 * d) { c.width = 132 * d; c.height = 160 * d; }
  dhTurn += (dhTurnTo - dhTurn) * 0.2; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, 132, 160); const e = Math.abs(Math.cos(dhTurn * Math.PI)), front = dhTurn > 0.5;
  g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(66, 146, 30, 8, 0, 0, 7); g.fill(); g.save(); g.translate(66, 0); g.scale(Math.max(0.05, e), 1); g.translate(-66, 0);
  if (front) dhFront(g, dhView, 66, 146, 1.2); else dhRunner(g, dhWho(dhView), 66, 148, 1.45, { a: t / 1000 * 11, t: t / 1000, up: Math.max(0, Math.sin(t / 1000 * 11)) * 0 });
  g.restore(); dhRaf = requestAnimationFrame(dhDenLoop);
}
function dhDenPaint() {
  const b = dhBook(), v = dhView, P = DH_PALS[v], own = b.got.includes(v), pal = DH_PALS;
  $('dencoin').textContent = '코인 ' + b.coin;
  $('denname').textContent = P.n + (b.me === v ? '' : own ? '' : '');
  const lab = ['빠르기', '점프', '옆걸음', '코인'];
  $('denstat').innerHTML = lab.map((n, i) => '<div><em>' + n + '</em><i>' + [1, 2, 3].map(k => '<u' + (k <= P.st[i] ? ' class="on"' : '') + '></u>').join('') + '</i></div>').join('');
  $('densp').innerHTML = '<b>' + dhSpName(v) + '</b><span>' + dhSpLine(v) + '</span>';
  const buy = $('denbuy'), locked = !own && P.price === 0;
  buy.hidden = own; if (!own) { const need = P.price - b.coin; buy.disabled = locked || need > 0; buy.className = dhArm === v ? 'arm' : need <= 0 && !locked ? 'ok' : ''; buy.textContent = locked ? '세 바퀴를 돌면 와요' : dhArm === v ? '정말 사 줄까? 한 번 더 눌러요' : need <= 0 ? dhSnack(v) + ' 사 주기 ' + P.price : '코인 ' + need + '개 더'; }
  $('denrun').textContent = '달리기: ' + pal[b.me].n;
  $('densay').textContent = dhSay ? P.n + ': ' + dhSay : '';
  // 지도
  const mc = $('denmapc'), d = Math.min(devicePixelRatio || 1, 2), w = 324, h = 116; mc.width = w * d; mc.height = h * d; const g = mc.getContext('2d'); g.scale(d, d); const u = dhLapOf(b), around = u >= 3;
  dhMap(g, w, h, Math.min(3, u), (g2, x, y) => { let X = x, Y = y; if (around) { const pts = DH_MAP.flat(), f = (u - 3) % 1 * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), a = pts[i], c = pts[i + 1]; X = a[0] + (c[0] - a[0]) * (f - i); Y = a[1] + (c[1] - a[1]) * (f - i); } g2.fillStyle = 'rgba(255,255,255,.9)'; g2.beginPath(); g2.arc(X, Y, 13, 0, 7); g2.fill(); g2.strokeStyle = DH_INK; g2.lineWidth = 2; g2.stroke(); dhFace(g2, b.me, X, Y + 1, 0.55); });
  $('denmapsay').textContent = DH_DENLINES.map(f => f(b)).find(s => s); $('denlap').textContent = b.lap + '바퀴';
  // 친구 칸
  const cells = (ids, host, title, count) => { $(title).textContent = count + ' ' + ids.filter(i => b.got.includes(i)).length + '/' + ids.length;
    $(host).innerHTML = ids.map(i => { const p = pal[i], has = b.got.includes(i), aff = !has && p.price > 0 && b.coin >= p.price, rec = dhBest(i);
      return '<button data-pal="' + i + '" class="' + (has ? 'has' : '') + (aff ? ' aff' : '') + (v === i ? ' sel' : '') + (b.me === i ? ' me' : '') + '" aria-label="' + p.n + '"><canvas width="96" height="96"></canvas><b>' + (has || true ? p.n : '?') + '</b><span>' + (has ? (rec ? rec + 'm' : '아직') : p.price > 0 ? p.price : '세 바퀴') + '</span></button>'; }).join('');
    [...$(host).querySelectorAll('canvas')].forEach((c, k) => { const i = ids[k], g2 = c.getContext('2d'), has = b.got.includes(i); g2.scale(2, 2); if (!has) g2.globalAlpha = 0.35; dhFace(g2, i, 24, 26, pal[i].an ? 0.95 : 0.9); g2.globalAlpha = 1; if (!has && pal[i].price > 0) { g2.save(); g2.translate(39, 38); g2.globalAlpha = 0.9; g2.scale(0.9, 0.9); dhSnackArt(g2, i, 0, 0); g2.restore(); } }); };
  const byPrice = L => L.slice().sort((x, y) => (x === 0 ? -1 : pal[x].price || 1e9) - (y === 0 ? -1 : pal[y].price || 1e9) || x - y);
  cells(byPrice(pal.map((p, i) => i).filter(i => !pal[i].an)), 'denpals', 'denclass', '우리 반'); cells(byPrice(pal.map((p, i) => i).filter(i => pal[i].an)), 'denani', 'denanin', '동물');
  const rank = b.got.map(i => [i, dhBest(i)]).filter(r => r[1] > 0).sort((a, c) => c[1] - a[1]).slice(0, 5);
  $('denrec').innerHTML = rank.length ? rank.map(r => '<li><b>' + pal[r[0]].n + '</b><span>' + r[1] + 'm</span></li>').join('') : '<li class="none">아직 기록이 없어요</li>';
}
$('denback').onclick = () => menu();
$('denrun').onclick = () => start('dash');
$('den').addEventListener('click', e => {
  const c = e.target.closest('[data-pal]'); if (c) { const i = +c.dataset.pal, b = dhBook(); dhView = i; dhArm = -1; dhSay = null; dhTurn = dhTurnTo = 0; if (b.got.includes(i) && b.me !== i) { b.me = i; dhKeep(b); } dhDenPaint(); return; }
  if (e.target.closest('#denme')) { dhTurnTo = dhTurnTo ? 0 : 1; return; }
  if (e.target.closest('#denbuy')) {
    const b = dhBook(), i = dhView, P = DH_PALS[i]; if (b.got.includes(i) || P.price <= 0 || b.coin < P.price) return;
    if (dhArm !== i) { dhArm = i; dhDenPaint(); setTimeout(() => { if (dhArm === i) { dhArm = -1; if (!$('den').hidden) dhDenPaint(); } }, 3500); return; }
    b.coin -= P.price; b.got.push(i); b.hi.push(i); b.me = i; dhKeep(b); dhArm = -1; dhSay = P.say; beep(660, 0.12, 'triangle', 0.06, 1.5); buzz([20, 40, 20]); dhDenPaint();
  }
});
