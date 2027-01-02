// 「강아지가 먹었어!」에 나오는 글, 셈, 그림. 규칙과 화면은 docs/design4.md 5절.
// 차례로 혼자 냉장고를 열고 푸딩을 몰래 먹는다. 한 사람에 하나가 약속이다. 아침에 모자라면 저마다 본 수를 말하고(뻥도 된다) 수상한 쪽을 가리킨다.
const KEY = 'pudding1.';
const TITLE = '강아지가 먹었어!', TAG = '냉장고 푸딩을 몰래 먹고, 시치미 떼기.';

const HOW = [
  '푸딩은 한 사람에 하나! 혼자 냉장고를 열고 먹어요. 몰래 더 먹어도 아무도 몰라요.',
  '강아지 뭉치도 밤에 한 번 와서 0개에서 2개를 먹고 가요.',
  '아침에 모자라면, 열었을 때 몇 개였는지 말해요. 뻥이어도 돼요.',
  '다 같이 수상한 쪽을 가리켜요. 더 먹은 사람을 맞히면 더 먹은 사람은 모두 뱉어요. 엉뚱한 사람이면 그 사람이 사과 푸딩 2개를 받아요.',
];
const RULES = {};

// ---- 셈 (모의실험과 균형 계산으로 정한 값. 5-5)
const NEED = 4;                       // 아침에 남아 있어야 하는 수. 사람 수와 상관없이 늘 넷이라 외우기 쉽다
const fullOf = n => n + NEED;         // 밤마다 처음 넣는 푸딩
const MAX_EAT = 3;                    // 한 번에 먹을 수 있는 가장 많은 수
const CHEW = 900;                     // 하나 먹는 데 걸리는 시간(ms). 많이 먹으면 문이 오래 열려 있어 옆 사람이 눈치챈다
const DOG_EATS = [.4, .4, .2];         // 뭉치가 0·1·2개를 먹을 몫. 사람과 사람 사이에 한 번만 온다
const SORRY = 2, CALM = 1, GOLD = 3;  // 사과 푸딩, 모자라지 않은 밤과 뭉치를 맞힌 밤의 덤(모두에게), 손님 푸딩의 값
const LAST_X = 2;                     // 마지막 밤은 생크림 푸딩. 먹은 것이 2배로 친다(사과와 덤은 그대로)
const nightsOf = n => n === 3 ? 3 : 4;

// 밤마다 여는 차례(사람 번호). 폰이 멈춘 자리에서 다음 밤이 시작되고, 통로는 밤마다 한 번만 건넌다. 2·4명은 모두가 모든 차례를 고르게 한다
const ORDERS = {
  2: [[0, 1], [1, 0], [0, 1], [1, 0]],
  3: { near: [[0, 1, 2], [2, 0, 1], [1, 2, 0]], aisle: [[0, 1, 2], [2, 1, 0], [0, 2, 1]] },
  4: [[0, 1, 2, 3], [3, 2, 1, 0], [1, 0, 3, 2], [2, 3, 0, 1]],
};
const orderFor = (n, seat, night) => (n === 3 ? ORDERS[3][seat === 'aisle' ? 'aisle' : 'near'] : ORDERS[n])[night];
// 뭉치의 밤: gap째 사람이 열기 바로 앞에 와서(1부터 n-1) want개를 먹는다. gold: 그때 손님 푸딩이 남아 있으면 그것도 먹나(손님 푸딩이 있는 밤에만 쓴다). rand는 0 이상 1 미만
const DOG_GOLD = .3;
const dogPlan = (n, rand) => { const r = rand(); return { gap: 1 + Math.floor(rand() * (n - 1)), want: r < DOG_EATS[0] ? 0 : r < DOG_EATS[0] + DOG_EATS[1] ? 1 : 2, gold: rand() < DOG_GOLD }; };
// 하룻밤을 차례대로 셈한다. eat: 차례대로 먹은 수 → { saw: 차례대로 본 수, dog: 뭉치가 먹은 수, left: 아침에 남은 수 }
function nightSum(n, plan, eat) { let left = fullOf(n), dog = 0; const saw = []; for (let k = 0; k < eat.length; k++) { if (k === plan.gap) { dog = Math.min(plan.want, left); left -= dog; } saw.push(left); left -= eat[k]; } return { saw, dog, left }; }
// 말판: say는 차례대로 말한 본 수(첫 사람은 늘 처음 수). 그 사람이 연 뒤 사라진 수를 차례대로. 음수면 “늘었다?!”
const dropsOf = (n, say, left) => say.map((s, k) => s - (k + 1 < say.length ? say[k + 1] : left));
// 가린 것을 연다. ate: 사람마다 먹은 수, gold: 손님 푸딩을 먹은 사람(-1), pick: 가장 많이 가리킨 쪽(사람 번호, 'dog', 갈렸으면 null).
// 둘이면 pick = [0번이 가리킨 쪽, 1번이 가리킨 쪽]이고 저마다 따로 푼다(가리켜진 사람만 뱉는다). last: 마지막 밤인가
// → { kind, spit:[뱉은 사람], sorry:[사과 받은 사람], got:[사람마다 오늘 얻은 점수] }
function judge({ ate, gold = -1, pick, last = false }) {
  const n = ate.length, bad = ate.map((e, i) => e > 1 || i === gold), some = bad.includes(true), base = ate.map((e, i) => e * (last ? LAST_X : 1) + (i === gold ? GOLD : 0)), spit = [], sorry = []; let kind;
  if (pick === 'calm') return { kind: 'calm', spit, sorry, got: base.map(x => x + CALM) };
  if (Array.isArray(pick)) {
    pick.forEach((p, i) => { if (p !== 'dog') (bad[1 - i] ? spit : sorry).push(1 - i); }); const both = pick.every(p => p === 'dog');
    kind = spit.length ? 'hit' : sorry.length ? 'wrong' : some ? 'dogno' : 'dog'; return { kind, spit, sorry, got: base.map((x, i) => (spit.includes(i) ? 0 : x) + (sorry.includes(i) ? SORRY : 0) + (both && !some ? CALM : 0)) };
  }
  if (pick === 'dog') kind = some ? 'dogno' : 'dog'; else if (pick == null) kind = some ? 'split' : 'none'; else if (bad[pick]) { kind = 'hit'; bad.forEach((b, i) => b && spit.push(i)); } else { kind = 'wrong'; sorry.push(pick); }
  return { kind, spit, sorry, got: base.map((x, i) => (spit.includes(i) ? 0 : x) + (sorry.includes(i) ? SORRY : 0) + (kind === 'dog' ? CALM : 0)) };
}

// ---- 이야기. 새 규칙은 하나에 하나
const TALES = [
  { id: 'one', name: '한 사람에 하나씩', pic: '🍮', go: '불을 끄자', note: '한 사람에 하나씩!\n네 개는 꼭 남길 것.' },
  { id: 'tell', name: '냉장고가 봤다', pic: '❄️', go: '불을 끄자', note: '한 사람에 하나씩!\n냉장고가 보고 있음.', tell: 1, tip: '오늘은 냉장고가 본 것을 하나 일러바쳐요!' },   // 본 수를 다 말한 뒤, 가리키기 전에 참말 하나가 나온다
  { id: 'gold', name: '손님 푸딩', pic: '✨', go: '불을 끄자', note: '반짝이는 건 손님 것.\n절대 손대지 말 것!', gold: 1, tip: '반짝이는 손님 푸딩은 3개 값! 들키면 다 뱉어요' },       // 손님 푸딩 하나가 야채 칸에 더 있다. 먹은 사람은 하나만 먹었어도 더 먹은 사람이다. 뭉치가 먹을 때도 있다
  { id: 'any', name: '아무 밤', pic: '🎲', go: '불을 끄자', mix: ['one', 'tell', 'gold'] },                                                                             // 밤마다 다르다
];
const MEDALS = ['😇 착한 밤이 있었다', '🍮 배부르게 먹었다', '🐶 뭉치가 제일 배부르다'];   // 0: 모자라지 않은 밤이 한 번이라도, 2: 뭉치가 먹은 수가 1등의 점수보다 크거나 같다, 1: 그 밖

// ---- 글. {이름}은 사람. fill()로 채운다
const DOG_NAME = '뭉치';
const LINE = {
  turn: '{이름} 차례. 폰을 들고 혼자만 봐요',
  goal: '많이 먹는 사람이 이겨요.<br>하지만 들키면 다 뱉어요.',              // 첫 밤에만, 닫힌 문 아래
  hold: '손잡이를 꾹 잡으면 문이 열려요', holdOn: '다른 손으로 푸딩을 톡! 손을 떼면 닫혀요',
  see: '푸딩 {n}개', eatHint: '톡 누르면 먹어요',
  ate: ['아직 안 먹었다', '하나. 약속한 만큼!', '두 개째… 들키면 다 뱉어요', '세 개째! 배가 꽉 찼다'],          // 이미 먹은 수. 먹은 것은 되돌리지 못한다
  gold: '손님 푸딩을 먹어 버렸다!', empty: '텅 비었다! 누가 다 먹었지?',
  dawn: '아침이다! 푸딩 {n}개', short: '{n}개가 모자라요!', goldGone: '손님 푸딩도 사라졌다!',
  dogMaybe: '뭉치일까, 사람일까?', dogTip: '강아지 뭉치도 밤에 한 번 와서 0개에서 2개를 먹고 가요',   // dogTip은 처음 한 번(tipOnce)
  calm: '딱 맞는다! 착한 밤. 모두 하나씩 더', calmBut: '그런데… 사실은',       // 모자라지 않았지만 더 먹은 사람이 있었을 때(안 먹은 사람 덕분에) 밤에 있었던 일 위에
  say: '열었을 때 몇 개였나요?', sayFree: '뻥이어도 돼요',                 // sayFree는 처음 한 번(tipOnce)
  drop: '{이름} 때 {n}개 사라짐', grow: '늘었다고요?!', changed: '말을 바꿨다',
  tell: '냉장고가 입을 열었다! “{이름이} 열었을 때는 {n}개였어.”',
  tellDog: ['냉장고가 입을 열었다! “뭉치는 어젯밤에 쿨쿨 잤어.”', '냉장고가 입을 열었다! “뭉치가 왔다 갔어.”'],   // 둘이 할 때. 0: 뭉치가 0개, 1: 1개 이상
  point: '하나, 둘, 셋! 수상한 쪽을 가리켜요', pointDog: '뭉치 같으면 뭉치를 가리켜요', most: '손가락이 제일 많은 쪽은?', pointBy: '{이름이} 가리킨 쪽은?',
  belly: '{이름}의 배를 열어 보면…', sniffDog: '뭉치의 입 냄새를 맡아 보면…',
};
const BTN = { eatDone: '{이름}에게 주기', lastDone: '아침이 됐어요', say: '몇 개 봤는지 말하기', lock: '다 말했어요', point: '가리키기', split: '갈렸어요', open: '열어 보기', night: '밤에 있었던 일', next: '다음 밤', end: '누가 제일 배부르나', again: '한 판 더', other: '다른 이야기', award: '상 받기' };
// 밝혀진 뒤 크게 한 줄. judge의 kind마다
const SHOUT = {
  hit: ['잡았다! 더 먹은 사람은 모두 퉤!', '딱 걸렸다! 다 뱉어요, 퉤퉤!'],
  wrong: ['억울해! 사과 푸딩 2개', '엉뚱한 사람이었다! 사과 푸딩 2개'],
  dog: ['정말 뭉치였다! 숨겨 둔 것을 모두에게 하나씩', '범인은 뭉치! 모두 하나씩 더'],
  dogno: ['뭉치는 억울하다! 범인은 웃고 있다', '뭉치 탓이 통했다! 범인은 따로 있다'],
  split: ['손가락이 갈렸다! 범인이 웃는다', '못 정했다! 누군가 몰래 꺼억'],
  none: ['손가락이 갈렸다. 사실 사람은 아무도 더 안 먹었다'],
  calm: ['딱 맞는다! 모두 하나씩 더'],
};
// 밤에 있었던 일: 한 줄씩 차례로 나온다
const REPLAY = { open: '{s}개 보고 {e}개 먹음', lie: '“{c}개였어”라고 했다!', door: '문 {s}초', dog: '뭉치: {n}개 냠냠', sleep: '뭉치: 쿨쿨 잠만 잤다', dogGold: '손님 푸딩까지 먹었다!', spit: '퉤!', sorry: '사과 +2' };
const DOG_LINES = ['뭉치가 눈을 안 마주친다', '뭉치가 괜히 하품을 한다', '뭉치가 제 꼬리를 쫓는다', '뭉치가 꼬리만 친다', '뭉치가 방귀를 뀌었다', '뭉치가 벽을 보고 앉았다'];   // 아침 화면에서 뭉치 아래에(단서가 아니다)
const END = { win: '{이름} 승! 푸딩 {n}개', tie: '비겼다! 다들 배부르다', pick: '다음 이야기는 {이름이} 골라요' };      // pick은 푸딩이 가장 적은 사람
// 상: 사람마다 하나(common.js의 prizes). stat은 5-2
const PRIZES = [
  { stat: 'sly', name: '입 싹 닦기 상', why: '더 먹고도 {n}밤을 안 들켰다.' },
  { stat: 'lie', name: '시치미 상', why: '본 수를 {n}번 다르게 말했다.' },
  { stat: 'sorry', name: '억울 상', why: '안 더 먹었는데 {n}번 가리켜졌다.' },
  { stat: 'spit', name: '퉤퉤 상', why: '푸딩 {n}개를 도로 뱉었다.' },
  { stat: 'fair', name: '딱 하나 상', why: '{n}밤을 약속대로 먹었다.' },
  { stat: 'zero', name: '문만 연 상', why: '{n}번은 열어 보기만 했다.' },
  { stat: 'belly', name: '든든한 배 상', why: '모두 {n}개를 먹었다.' },
];

// ---- 그림
const EATERS = ['#ffcf70', '#7fd1c7', '#f29ca3', '#b6a4f0'];             // 사람 순서대로
// 푸딩. viewBox 0 0 60 52. kind: 0 보통, 1 생크림(마지막 밤), 2 손님 푸딩
const puddingSvg = (kind = 0) => `<svg viewBox="0 0 60 52" aria-hidden="true"><ellipse cx="30" cy="47" rx="27" ry="4" fill="#0e161d" opacity=".5"/><path d="M17 14h26l9 29q-22 7-44 0z" fill="${kind === 2 ? '#ffe9a0' : '#ffd65a'}"/><path d="M17 14q13-7 26 0l3 9q-4 5-8 0-4 6-8 0-4 6-8 0-4 5-8 0z" fill="${kind === 2 ? '#e8a91c' : '#b9671f'}"/><path d="M14 30q-3 7-3 11" stroke="#fff3c4" stroke-width="2.500" fill="none" stroke-linecap="round" opacity=".7"/><circle cx="24" cy="35" r="2" fill="#5a3206"/><circle cx="37" cy="35" r="2" fill="#5a3206"/><path d="M28 38q2.500 2.500 5 0" stroke="#5a3206" stroke-width="1.800" fill="none" stroke-linecap="round"/>${kind === 1 ? '<path d="M18 15q-3-8 5-8 2-6 8-5 7 0 7 6 7 1 4 7-12 4-24 0z" fill="#fff8ec"/><circle cx="31" cy="4" r="4" fill="#d8432f"/>' : kind === 2 ? '<path d="M8 6l1.500 4 4 1.500-4 1.500L8 17l-1.500-4-4-1.500 4-1.500zM52 2l1.300 3.500L57 7l-3.700 1.300L52 12l-1.300-3.700L47 7l3.700-1.500z" fill="#fff3c4"/>' : ''}</svg>`;
// 냉장고 속에 놓는 자리 여덟(선반 둘에 넷씩). 300×250 칸의 왼쪽 위 좌표. 밤마다 섞어 쓴다(누르는 자리로 몇 개째인지 드러나지 않게)
const SHELF = [[14, 34], [84, 34], [154, 34], [224, 34], [14, 144], [84, 144], [154, 144], [224, 144]];
// 냉장고 속. viewBox 0 0 300 250. 푸딩은 SHELF 자리에 62×54로 얹는다. 손님 푸딩은 가운데 아래 (119,198) 야채 칸
const FRIDGE_IN = '<svg viewBox="0 0 300 250" aria-hidden="true"><rect width="300" height="250" rx="14" fill="#a9bfcb"/><rect x="8" y="8" width="284" height="234" rx="10" fill="#c9dae3"/><path d="M8 8h284v26H8z" fill="#efe6bd"/><circle cx="150" cy="16" r="6" fill="#ffe27a"/><path d="M8 90h284v6H8zM8 200h284v6H8z" fill="#8fa8b5"/><path d="M14 210h272v28H14z" fill="#b6cdbd" stroke="#8fa8b5" stroke-width="2"/></svg>';
// 닫힌 문. viewBox 0 0 300 250. 쪽지 글(note)은 (36,68) 152×82 자리에 HTML로 얹는다(-3도 기울임, 17px). 손잡이는 오른쪽
const FRIDGE_DOOR = '<svg viewBox="0 0 300 250" aria-hidden="true"><rect width="300" height="250" rx="14" fill="#8fb3c4"/><rect x="6" y="6" width="288" height="238" rx="11" fill="#a9c9d8"/><path d="M6 17q0-11 11-11h266q11 0 11 11v6H6z" fill="#c3dde8"/><rect x="262" y="70" width="14" height="110" rx="7" fill="#eef6fa" stroke="#6d93a5" stroke-width="2"/><g transform="rotate(-3 112 106)"><path d="M28 54h168v100H28z" fill="#f3e6a6"/><path d="M28 54h168v10H28z" fill="#dcc667"/><circle cx="112" cy="56" r="7" fill="#d8432f"/></g><circle cx="228" cy="52" r="11" fill="#f29ca3"/><path d="M222 52h12M228 46v12" stroke="#fff" stroke-width="3"/><path d="M196 196l10-18 10 18z" fill="#7fd1c7"/><circle cx="40" cy="206" r="11" fill="#ffcf70"/></svg>';
// 뭉치 얼굴. viewBox 0 0 120 104. mood: 0 딴청(눈을 옆으로), 1 입가에 푸딩(정말 먹었다), 2 쿨쿨, 3 억울
const dogSvg = (mood = 0) => `<svg viewBox="0 0 120 104" aria-hidden="true"><path d="M26 30Q4 26 6 62q4 18 20 8z" fill="#9a6a3e"/><path d="M94 30q22-4 20 32-4 18-20 8z" fill="#9a6a3e"/><ellipse cx="60" cy="54" rx="40" ry="40" fill="#f2e3c8"/><path d="M62 15q32 2 36 34-16 6-28-6-8-10-8-28z" fill="#c8935a"/><ellipse cx="60" cy="72" rx="22" ry="17" fill="#fffaf0"/>
${mood === 2 ? '<path d="M36 50q7 6 14 0M70 50q7 6 14 0" stroke="#2c1d10" stroke-width="3.500" fill="none" stroke-linecap="round"/>' : mood === 3 ? '<circle cx="43" cy="49" r="6" fill="#2c1d10"/><circle cx="77" cy="49" r="6" fill="#2c1d10"/><circle cx="45" cy="47" r="2" fill="#fff"/><circle cx="79" cy="47" r="2" fill="#fff"/><path d="M33 38l14-5M87 38l-14-5" stroke="#2c1d10" stroke-width="3" stroke-linecap="round"/><path d="M36 60q-4 8 0 10 4-2 0-10z" fill="#7fc4e8"/>'
    : '<ellipse cx="43" cy="49" rx="8" ry="7" fill="#fff"/><ellipse cx="77" cy="49" rx="8" ry="7" fill="#fff"/><circle cx="48" cy="49" r="4.500" fill="#2c1d10"/><circle cx="82" cy="49" r="4.500" fill="#2c1d10"/>'}
<ellipse cx="60" cy="64" rx="7" ry="5" fill="#2c1d10"/><path d="M60 69v5M60 74q-7 7-13 2M60 74q7 7 13 2" stroke="#2c1d10" stroke-width="2.800" fill="none" stroke-linecap="round"/>${mood === 1 ? '<path d="M40 76q4 12 12 8M68 84q10 2 12-9" stroke="#ffd65a" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="85" cy="86" r="4" fill="#b9671f"/>' : ''}${mood === 2 ? '<g fill="#cfe0ea" font-size="16" font-weight="700"><text x="92" y="26">z</text><text x="103" y="14" font-size="20">z</text></g>' : ''}</svg>`;
// 배 속 그림. viewBox 0 0 200 130. n: 먹은 수(0~3), gold: 손님 푸딩도 먹었나, c: 그 사람 색
const bellySvg = (c, n, gold = false) => { const k = n + (gold ? 1 : 0), w = 52, x0 = 100 - k * w / 2; return `<svg viewBox="0 0 200 130" aria-hidden="true"><path d="M30 128q-16-70 20-100 50-30 100 0 36 30 20 100z" fill="${c}"/><ellipse cx="100" cy="82" rx="${60 + k * 9}" ry="${34 + k * 4}" fill="#0e161d" stroke="#fff3c4" stroke-width="4"/>${k ? Array.from({ length: k }, (_, i) => `<g class="inb" style="--k:${i}"><svg x="${x0 + i * w}" y="58" width="${w}" height="46">${puddingSvg(gold && i === k - 1 ? 2 : 0)}</svg></g>`).join('') : '<text x="100" y="90" text-anchor="middle" font-size="22" font-weight="700" fill="#9db4c0">꼬르륵</text>'}</svg>`; };
const BOX_ART = '<path fill="#16202a" d="M0 0h100v80H0z"/><rect x="8" y="6" width="44" height="70" rx="5" fill="#a9c9d8"/><rect x="44" y="26" width="4" height="26" rx="2" fill="#eef6fa"/><path d="M13 20h24v20H13z" fill="#fff3b8"/><path d="M16 26h18M16 31h14" stroke="#b98a2a" stroke-width="2"/><g transform="translate(50 26) scale(.42)"><path d="M26 30Q4 26 6 62q4 18 20 8zM94 30q22-4 20 32-4 18-20 8z" fill="#9a6a3e"/><ellipse cx="60" cy="54" rx="40" ry="40" fill="#f2e3c8"/><path d="M62 15q32 2 36 34-16 6-28-6-8-10-8-28z" fill="#c8935a"/><ellipse cx="60" cy="72" rx="22" ry="17" fill="#fffaf0"/><circle cx="48" cy="49" r="5.500" fill="#2c1d10"/><circle cx="82" cy="49" r="5.500" fill="#2c1d10"/><ellipse cx="60" cy="64" rx="7" ry="5" fill="#2c1d10"/><path d="M40 78q4 12 12 8M68 86q10 2 12-9" stroke="#ffd65a" stroke-width="8" fill="none" stroke-linecap="round"/></g>';
const ICON_ART = '<path fill="#16202a" d="M0 0h100v100H0z"/><g transform="translate(8 8) scale(.7)"><path d="M26 30Q4 26 6 62q4 18 20 8zM94 30q22-4 20 32-4 18-20 8z" fill="#9a6a3e"/><ellipse cx="60" cy="54" rx="40" ry="40" fill="#f2e3c8"/><path d="M62 15q32 2 36 34-16 6-28-6-8-10-8-28z" fill="#c8935a"/><ellipse cx="60" cy="72" rx="22" ry="17" fill="#fffaf0"/><circle cx="48" cy="49" r="5.500" fill="#2c1d10"/><circle cx="82" cy="49" r="5.500" fill="#2c1d10"/><ellipse cx="60" cy="64" rx="7" ry="5" fill="#2c1d10"/><path d="M60 69v5" stroke="#2c1d10" stroke-width="3"/><path d="M40 78q4 12 12 8M68 86q10 2 12-9" stroke="#ffd65a" stroke-width="8" fill="none" stroke-linecap="round"/></g><path d="M60 68h18l7 20q-16 6-32 0z" fill="#ffd65a"/><path d="M60 68q9-5 18 0l2 6q-3 4-6 0-2 4-5 0-3 4-5 0-3 4-6 0z" fill="#b9671f"/>';
// 보드게임방 hub/page.html의 BOX에 넣을 줄(그대로)
const BOX = { id: 'pudding', name: TITLE, key: KEY, say: '푸딩은 한 사람에 하나! 더 먹고 시치미 떼는 사람은 누구?', time: '4~8분', when: { air: 1, car: 0, room: 1 }, by: { 2: '둘이면 서로와 강아지를 의심해요.', 3: '셋부터 진짜 재미있어요. 폰을 돌려요.', 4: '넷이 가장 재미있어요. 통로는 밤마다 한 번 건네요.' } };

// ---- 계산한 것 (docs/design4.md 5-5). 사람의 말과 추리를 흉내 낸 값이라 서로 견주는 데만 쓴다
const SIM = {
  two: { one: 65, more: 35, caught: [19, 11], wrong: [11, 12], calm: 5 },      // 둘이(균형): 먼저 여는 사람이 하나만 먹는 밤 65%, 더 먹는 밤 35%. 걸림·억울은 [먼저, 나중] 여는 사람(%)
  three: { culprit: 47, hit: 21, dog: 38, dogno: 15, split: 1, wrong: 10, calm: 15 },                       // 범인이 있는 밤, 그리고 밤마다의 결과(%)
  four: { culprit: 68, hit: 40, dog: 19, dogno: 10, split: 11, wrong: 8, calm: 12, eat: { 0: 4, 1: 71, 2: 8, 3: 17 } },   // eat: 먹은 수의 몫(%)
  noDog: '뭉치가 없으면 셋일 때는 둘이 짜고 하나를 모는 밤(92%), 넷일 때는 아무 일도 없는 밤(76%)으로 굳는다',
};

if (typeof module !== 'undefined') module.exports = { KEY, TITLE, TAG, HOW, RULES, NEED, fullOf, MAX_EAT, CHEW, DOG_EATS, DOG_GOLD, SORRY, CALM, GOLD, LAST_X, nightsOf, ORDERS, orderFor, dogPlan, nightSum, dropsOf, judge, TALES, MEDALS, DOG_NAME, LINE, BTN, SHOUT, REPLAY, DOG_LINES, END, PRIZES, EATERS, puddingSvg, SHELF, FRIDGE_IN, FRIDGE_DOOR, dogSvg, bellySvg, BOX_ART, ICON_ART, BOX, SIM };
