// 「누구게?」에 나오는 글, 그림 묶음, 셈. 규칙과 화면은 docs/design4.md 6절.
// 그림은 폰에 들어 있는 그림 글자다(2018년까지 나온 것만. 글자를 다시 치지 말고 복사한다). 글꼴에 심지 않는다.
const KEY = 'guess1.';
const TITLE = '누구게?', TAG = '상자 속에 하나가 숨었다. 먼저 맞히기.';

// 첫 화면 아래에 접혀 있는 하는 법. 놀이 화면에서는 한 줄씩만 나온다
const HOW = [
  '그림 일곱 가운데 셋은 내 것, 셋은 상대 것, 하나는 상자 속이에요.',
  '번갈아 “너 이거 있어?” 하고 물어요. 있으면 내놓고, 없으면 “없다!”',
  '상자 속을 먼저 맞히면 내 별, 틀리게 열면 상대 별. 별 셋이면 이겨요.',
  '내가 가진 것을 물어봐도 돼요. 상대가 속아서 상자를 열면 내 별이에요.',
];
const RULES = {};

// ---- 그림 묶음. hand: 한 편이 갖는 수(상자 속은 늘 하나). 한 판(별 셋)에 쓸 그림 2×hand+1개를 묶음에서 뽑고(pickPics), 그 판 동안 그대로 쓴다
// sniff: 그림이 두 무리로 나뉜 묶음. 상자마다 한 번씩 저마다 혼자만 냄새를 맡아 상자 속이 어느 무리인지 안다(6-6). set의 셋째 칸이 무리(0·1)
const SETS = [
  { id: 'wood', name: '숲속 친구', pic: '🐻', go: '누가 숨었을까', hand: 3, set: [
    ['🐻', '곰'], ['🐰', '토끼'], ['🦊', '여우'], ['🐯', '호랑이'], ['🐷', '돼지'], ['🐸', '개구리'], ['🐧', '펭귄'], ['🐵', '원숭이'], ['🐶', '강아지'], ['🐱', '고양이'], ['🦉', '부엉이'], ['🐢', '거북이'] ] },
  { id: 'spook', name: '으스스한 손님', pic: '👻', go: '상자가 덜컹거린다', hand: 4, set: [
    ['👻', '유령'], ['👽', '외계인'], ['🤖', '로봇'], ['🧟', '좀비'], ['🧛', '흡혈귀'], ['🧙', '마법사'], ['🐲', '용'], ['🦖', '공룡'], ['🎃', '호박'], ['🦇', '박쥐'], ['🕷️', '거미'], ['🦑', '오징어'] ] },
  { id: 'nose', name: '킁킁 상자', pic: '👃', go: '냄새를 맡아 보자', hand: 4, sniff: ['향긋한 냄새', '고약한 냄새'], set: [
    ['🌹', '장미', 0], ['🍓', '딸기', 0], ['🍞', '빵', 0], ['🧼', '비누', 0], ['🍯', '꿀', 0], ['🍑', '복숭아', 0], ['💩', '똥', 1], ['🧦', '양말', 1], ['💨', '방귀', 1], ['🧀', '치즈', 1], ['🐟', '생선', 1], ['👟', '운동화', 1] ] },
  { id: 'any', name: '아무거나', pic: '🎲', go: '뭐가 들었을까', mix: ['wood', 'spook', 'nose'] },      // 판마다 다른 묶음
];
const STARS = 3;                 // 별 셋을 먼저 모으면 이긴다. 다음 상자는 별을 못 받은 쪽이 먼저 묻는다
// 판이 끝났을 때의 도장(prog). 이긴 쪽과 진 쪽의 별 차이로. 0이 가장 좋다
const MEDALS = ['⭐ 셋 대 영', '⭐ 셋 대 하나', '⭐ 셋 대 둘'];

// ---- 글. {편}은 그 편의 이름(둘이면 “첫째와 둘째”), {그림}은 그림 낱말. fill()로 채운다
const LINE = {
  look: '손으로 지붕을 만들고 꾹. 내 것 {n}을 봐요.',                // near. n은 '셋' 또는 '넷'
  lookOne: '{편}만 봐요. 꾹 누르면 내 것 {n}이 보여요.',              // aisle, 혼자 폰이랑
  ask: '{편}, 하나를 눌러 물어봐요',
  askFar: '{편}, 말로 물어봐요',                    // 통로: 폰이 건너편에 있을 때. 든 편이 눌러 준다
  q: '“{그림} 있어?”',                                                // 말풍선
  yes: '있다! {그림은} {편} 것이었어요',
  no: '없다!',
  call: '{편}, 상자 속이 {그림}일까요?',                               // “없다!” 바로 뒤, 대답한 쪽에게
  skip: '안 열었어요. 이제 {편} 차례',
  pick: '상자 속은 누구? 하나를 눌러요',
  sure: '{그림}! 상자를 열까요?',
  win: '맞혔다! 상자 속은 {그림}',
  lose: '앗, 상자 속은 {그림}!',
  fooled: '{편이} 가진 것을 물어본 거였어요. 뻥!',                     // 뻥에 속아 열었을 때 lose 아래에
  next: '별 하나! 다음은 {편}부터 물어요',
  sniff: '👃를 꾹 누르면 상자 냄새가 나요. 한 상자에 한 번, 혼자만!',      // 냄새 묶음에서 처음 한 번(tipOnce)
  cpu: '폰이 생각하는 중…',
};
const BTN = { open: '상자 열기', call: '열어 보자!', skip: '안 열래', yes: '연다!', no: '아직', got: '받았어요', next: '다음 상자', end: '누가 이겼나', again: '한 판 더', other: '다른 상자 고르기' };
const PAD = { look: '꾹 눌러 내 것 보기', again: '다시 보기' };
// 첫 상자가 열리면 딱 한 번(tipOnce 'bluff'). 아무도 뻥을 안 쳤으면 0, 누가 쳤으면 1
const TRICK = ['꼼수 하나. 내가 가진 것을 물어보면 어떻게 될까요?', '들켰지만 반칙이 아니에요. 가진 것을 물어봐도 돼요!'];
const END = {
  win: '{편} 승! 별 {a} 대 {b}',
  bluff: '뻥 {n}번', fool: '속인 것 {n}번',                            // 편마다 한 줄
};
// 끝 화면에서 편마다 붙는 별명. fool: 상대가 내 뻥에 속아 연 수, bluff: 가진 것을 물어본 수, wrong: 상자를 잘못 연 수
const nickOf = (fool, bluff, wrong) => fool > 1 ? '🎭 속이기 선수' : fool ? '😏 시치미 선수' : bluff > 1 ? '🤥 뻥쟁이(아무도 안 속았다)' : wrong > 1 ? '📦 손이 먼저 나가는 사람' : !bluff ? '😇 뻥을 못 치는 사람' : '🔍 눈치 빠른 사람';
const PHONE = '폰';                                                     // 혼자 할 때 상대의 이름

// ---- 셈
// 이 판에 쓸 그림 번호를 뽑는다(2×hand+1개). 냄새 묶음은 두 무리가 고르게 나온다. shuf는 common.js의 mixUp
const pickPics = (d, shuf) => { const n = 2 * d.hand + 1, all = shuf([...d.set.keys()]); if (!d.sniff) return all.slice(0, n); const g = k => all.filter(i => d.set[i][2] === k), a = g(0), b = g(1), h = n >> 1; return shuf([...a.slice(0, h), ...b.slice(0, h), a[h]].slice(0, n)); };
// 나눠 주기: pics를 섞어 [앞 편, 뒤 편, 상자 속]으로
const dealBox = (pics, hand, shuf) => { const a = shuf(pics); return { hands: [a.slice(0, hand), a.slice(hand, 2 * hand)], hid: a[2 * hand] }; };
// 이길 몫과 가장 좋은 섞기. m: 묻는 쪽이 가진 것 가운데 아직 안 드러난 수, n: 상대 쪽의 안 드러난 수. bluff: 가진 것을 물어볼 몫, call: “없다!”를 들은 쪽이 여는 몫
const ODDS = {};
function oddsOf(m, n) {
  if (n <= 0) return { v: 1, bluff: 0, call: 1, open: 1 };              // 상대 것이 다 드러났다. 남은 하나가 상자 속
  if (m <= 0) return { v: 1 / (n + 1), bluff: 0, call: 1, open: 1 };    // 내 것이 다 드러났다. 상대는 상자 속을 안다. 지금 찍어야 한다
  const k = m + '.' + n; if (ODDS[k]) return ODDS[k];
  const a = n / (n + 1) * (1 - oddsOf(n - 1, m).v), HC = a, HN = a + 1 / (n + 1), BN = 1 - oddsOf(n, m - 1).v;   // 정직+열림, 정직+안 열림, 뻥+안 열림(뻥+열림은 1)
  const p = (1 - BN) / (HN - HC + 1 - BN), q = (HN - BN) / (HN - BN + 1 - HC);
  return ODDS[k] = { v: p * HC + 1 - p, bluff: 1 - p, call: q, open: 0 };
}
// 폰의 꾀(혼자 할 때). 폰은 제 손·드러난 것·물어본 것만 본다. rand: 0 이상 1 미만 난수
// s = { mine:[폰의 것], all:[이 판의 그림], known:{그림:편}, asked:{그림:물어본 편}, me:1 }
function boxView(s) {
  const mineLeft = s.mine.filter(p => s.known[p] == null && s.asked[p] !== s.me);          // 아직 안 드러났고 물어본 적도 없는 내 것(뻥에 쓸 수 있다)
  const unk = s.all.filter(p => !s.mine.includes(p) && s.known[p] == null && s.asked[p] == null);   // 상대 것이거나 상자 속인 것
  return { mineLeft, unk };
}
function phoneAsk(s, rand, hab = { b: 1 }) {        // { open: 그림 } 또는 { ask: 그림 }. hab.b: 이 상자에서 폰의 뻥 버릇(1이 가장 좋은 몫의 배수)
  const { mineLeft, unk } = boxView(s), at = a => a[Math.floor(rand() * a.length)];
  const sure = s.all.find(p => s.asked[p] === s.me && !s.mine.includes(p)); if (sure != null) return { open: sure };   // 지난번에 “없다!”를 들었고 내 것이 아니면 그것이 상자 속
  if (unk.length <= 1) return { open: unk[0] }; const o = oddsOf(mineLeft.length, unk.length - 1); if (o.open) return { open: at(unk) };
  return { ask: rand() < Math.min(.9, o.bluff * hab.b) && mineLeft.length ? at(mineLeft) : at(unk) };
}
function phoneCall(s, rand, hab = { c: 1 }) {       // 사람이 물어본 것이 내게 없을 때 열 것인가. s.asked에 그 그림은 아직 안 넣은 상태. hab.c: 여는 버릇의 배수
  const { mineLeft, unk } = boxView(s), p = oddsOf(Math.max(0, unk.length - 1), mineLeft.length).call; return rand() < (p < 1 ? Math.min(1, p * hab.c) : 1);
}

// ---- 그림
const SIDE_COLORS = ['#ffcf70', '#7fd1c7'];                              // 앞 편(왼쪽), 뒤 편(오른쪽)
// 상자. viewBox 0 0 220 150. mood: 0 눈만 반짝, 1 깜짝(“없다!”), 2 열림(가운데 위 (110,62)에 그림 글자를 얹는다). look: -1 왼쪽, 1 오른쪽을 본다
const boxSvg = (mood = 0, look = 0) => `<svg viewBox="0 0 220 150" aria-hidden="true">
<ellipse cx="110" cy="142" rx="92" ry="7" fill="#0f0d1a"/>
${mood === 2 ? '<path d="M34 64L8 34l44-14 24 34z" fill="#d9a45b"/><path d="M186 64l26-30-44-14-24 34z" fill="#d9a45b"/><path d="M34 62h152v22H34z" fill="#120f1c"/><path d="M60 62l-16-50M110 58V4M160 62l16-50" stroke="#ffe7a8" stroke-width="5" stroke-linecap="round" opacity=".55"/>'
  : '<path d="M34 60l20-16h112l20 16v26H34z" fill="#120f1c"/><path d="M34 60l20-16h46l-8 16z" fill="#c48f4a"/><path d="M186 60l-20-16h-46l8 16z" fill="#c48f4a"/>'}
${mood === 2 ? '' : mood === 1 ? `<ellipse cx="92" cy="71" rx="12" ry="12" fill="#fff6dc"/><ellipse cx="128" cy="71" rx="12" ry="12" fill="#fff6dc"/><circle cx="92" cy="71" r="3.500" fill="#120f1c"/><circle cx="128" cy="71" r="3.500" fill="#120f1c"/>`
  : `<g class="eyes"><ellipse cx="94" cy="73" rx="10" ry="8" fill="#fff6dc"/><ellipse cx="126" cy="73" rx="10" ry="8" fill="#fff6dc"/><circle cx="${94 + look * 4}" cy="74" r="4" fill="#120f1c"/><circle cx="${126 + look * 4}" cy="74" r="4" fill="#120f1c"/></g>`}
<path d="M30 82h160l-8 58H38z" fill="#d9a45b"/><path d="M30 82h160l-1.500 11H31.500z" fill="#b97f3d"/><path d="M101 82h18v58h-18z" fill="#e9c081"/>
<path d="M52 118q8-10 16 0M60 113v16" stroke="#9a6630" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M150 112l8 8 8-8M158 120v10" stroke="#9a6630" stroke-width="3" fill="none" stroke-linecap="round"/>
</svg>`;
const BOX_ART = '<path fill="#191727" d="M0 0h100v80H0z"/><path d="M18 34l10-8h44l10 8v12H18z" fill="#0c0a14"/><ellipse cx="42" cy="38" rx="6" ry="5" fill="#fff6dc"/><ellipse cx="58" cy="38" rx="6" ry="5" fill="#fff6dc"/><circle cx="44" cy="38.500" r="2.500" fill="#0c0a14"/><circle cx="60" cy="38.500" r="2.500" fill="#0c0a14"/><path d="M15 44h70l-4 28H19z" fill="#d9a45b"/><path d="M15 44h70l-.8 6H15.800z" fill="#b97f3d"/><path d="M45 44h10v28H45z" fill="#e9c081"/><path d="M78 24q0-9 7-9t7 7q0 5-5 7t-3 5" stroke="#7fd1c7" stroke-width="3.500" fill="none" stroke-linecap="round"/><circle cx="84" cy="39" r="2.200" fill="#7fd1c7"/>';
const ICON_ART = '<path fill="#191727" d="M0 0h100v100H0z"/><path d="M20 42l11-9h38l11 9v14H20z" fill="#0c0a14"/><ellipse cx="41" cy="46" rx="7" ry="6" fill="#fff6dc"/><ellipse cx="59" cy="46" rx="7" ry="6" fill="#fff6dc"/><circle cx="43" cy="46.500" r="3" fill="#0c0a14"/><circle cx="61" cy="46.500" r="3" fill="#0c0a14"/><path d="M17 54h66l-4 30H21z" fill="#d9a45b"/><path d="M17 54h66l-.8 7H17.800z" fill="#b97f3d"/><path d="M45 54h10v30H45z" fill="#e9c081"/><path d="M42 20q0-8 8-8t8 7q0 5-5 7t-3 4" stroke="#7fd1c7" stroke-width="4" fill="none" stroke-linecap="round"/>';
// 보드게임방 hub/page.html의 BOX에 넣을 줄(그대로)
const BOX = { id: 'guess', name: TITLE, key: KEY, say: '상자 속에 숨은 하나. 물어보고, 속이고, 먼저 맞히기!', time: '2~3분', when: { air: 1, car: 0, room: 1 }, min: 1, by: { 1: '혼자면 폰이 상대예요.', 2: '둘이 겨뤄요. 상자마다 한 번 건네요.', 3: '한 명과 두 명이 겨뤄요.', 4: '두 편이 겨뤄요. 통로면 상자마다 한 번 건네요.' } };

// ---- 계산한 것 (docs/design4.md 6-5). 어림이 아니라 되부름으로 센 값이다
const SIM = {
  first: { 3: 55, 4: 54 },                         // 둘 다 가장 잘할 때 먼저 묻는 쪽이 이길 몫(%). 그래서 별을 못 받은 쪽이 먼저 묻는다
  bluff: { '3.3': 29, '4.4': 25 }, call: { '3.3': 28, '4.4': 23 },    // 가장 좋은 뻥 비율, 여는 비율(%)
  // 번갈아 먼저 할 때 왼쪽이 이길 몫(%). 셋씩. 꾀끼리 물고 물려서 늘 이기는 꾀가 없다. 가장 좋은 꾀도 뻥·열기 버릇만 다른 상대에게는 50, 끝내기까지 서툰 상대에게 59가 꼭대기다
  versus: { '정직하고 늘 여는 사람 : 정직하고 안 여는 사람': 94, '뻥을 자주 치는 사람 : 늘 여는 사람': 66, '정직하고 안 여는 사람 : 뻥을 자주 치는 사람': 62, '가장 좋은 꾀 : 서툰 사람': [50, 59] },
  turns: { 3: 3.7, 4: 4.4 },                       // 한 상자에 묻는 횟수 평균
};

if (typeof module !== 'undefined') module.exports = { KEY, TITLE, TAG, HOW, RULES, SETS, STARS, MEDALS, LINE, BTN, PAD, TRICK, END, PHONE, nickOf, pickPics, dealBox, oddsOf, boxView, phoneAsk, phoneCall, SIDE_COLORS, boxSvg, BOX_ART, ICON_ART, BOX, SIM };
