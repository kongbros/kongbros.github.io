// 「쉿! 용 깬다」에 나오는 글, 셈, 그림. 규칙과 화면은 docs/design3.md 3절.
// 글은 그대로 쓴다. {이름} 꼴은 common.js의 fill()로 채운다.
const KEY = 'dragon1.';
const TITLE = '쉿! 용 깬다', TAG = '꾹 누르면 금화가 쌓인다. 용이 눈 뜨기 전에 떼라.';

// 첫 화면 아래의 하는 법. 규칙 화면(RULES)은 없다. 놀이 화면의 한 줄(LINE.rule)이 전부다
const HOW = [
  '제 자리를 꾹 누르고 있으면 금화가 쌓여요.',
  '손을 떼면 그만큼 내 것. 용이 눈을 뜰 때까지 못 떼면 그 밤에 모은 것은 꽝!',
  '세 밤 동안 가장 많이 챙긴 사람이 이겨요.',
];
const RULES = {};

// ---- 셈 (모의실험으로 정한 값. 아래 SIM)
// 용이 깨는 때 T초 = t0 + m × (−ln U), 가장 늦어도 cap. U는 0~1의 고른 수. 밤을 시작할 때 한 번 정하고 화면·저장 어디에도 적지 않는다
// later: 둘째 밤부터 쓰는 t0(첫 밤만 느긋하다. 뒤 밤도 길면 일찍 떼는 아이가 더 진다)
// rate: 쥐고 있는 사람마다 1초에 쌓이는 금화. 같이 시작한 사람이 다 떼고 혼자 남으면 × ALONE
// 진짜 조짐: real 확률로 T − lead초부터 눈꺼풀이 떨린다(깰 때까지). 가짜 조짐: 1초에 fake번꼴로 0.6초 떨다 만다(T − 1.2초 뒤로는 안 나온다)
// gem: 보석이 떨어지는 용. 밤마다 chance 확률로, 시작 뒤 at[0]~at[1]초 사이에 천장에 보이고 fall초 뒤 그때 쥐고 있는 사람 모두에게 +worth
const ALONE = 1.5;          // 혼자 남으면 금화가 굵어진다
const HANDFUL = 5;          // 누르자마자 쥐는 한 줌. 일찍 떼는 아이도 빈손이 아니고 따라갈 만하다
const BOUNCE = 250;         // 떼었다가 이 시간(ms) 안에 같은 자리를 다시 누르면 안 뗀 것으로 친다(비행기가 흔들려 손가락이 튄 것)
const SOLO = 1.15;          // 통로에서 제 편이 혼자일 때(처음부터 혼자). 둘이 할 때의 한 사람 몫과 같아지는 값
const NIGHTS = [1, 1, 2];   // 밤마다 금화 값. 마지막 밤은 금화 대신 보석(하나가 2개 몫). 챙긴 수 × 값을 자루에 더한다
const NIGHT_NAMES = ['첫째 밤', '둘째 밤', '마지막 밤'];
const DRAGONS = [
  { id: 'sleepy', name: '잠꾸러기 용', pic: '😴', go: '살금살금 들어가자', say: '한번 잠들면 잘 안 깬다. 잘 안 깰 뿐이다.',
    t0: 2.5, later: 1.2, m: 3, cap: 13, rate: 3, real: 0.7, lead: 1.1, fake: 0.3, body: '#3f7a4a', head: '#4f9159', belly: '#c9c07a' },
  { id: 'light', name: '선잠 자는 용', pic: '👀', go: '숨을 참고 들어가자', say: '금방 깬다. 대신 금화가 와르르 쏟아진다.',
    t0: 0.8, m: 2, cap: 9, rate: 6, real: 0.6, lead: 0.8, fake: 0.2, body: '#8a4a3a', head: '#a65a44', belly: '#e0b98a' },
  { id: 'sly', name: '자는 척하는 용', pic: '😏', go: '속지 말고 들어가자', say: '눈꺼풀을 자꾸 실룩거린다. 진짜일까, 장난일까.',
    t0: 1.2, m: 3.4, cap: 14, rate: 4, real: 0.35, lead: 0.9, fake: 0.55, body: '#5a4a8a', head: '#6e5ca6', belly: '#c9b8e0' },
  { id: 'gem', name: '보석을 깔고 자는 용', pic: '💎', go: '천장을 보며 들어가자', say: '가끔 천장에서 큰 보석이 떨어진다. 그때까지 버티면 내 것.',
    t0: 1.2, m: 3, cap: 13, rate: 4, real: 0.6, lead: 0.9, fake: 0.2, gem: { chance: 0.7, at: [1.5, 5], fall: 1.4, worth: 8 }, body: '#2f6a7a', head: '#3b8396', belly: '#a9d6dc' },
  { id: 'any', name: '아무 용', pic: '🎲', go: '누가 자나 들어가 보자', say: '밤마다 다른 용이 잔다.', mix: ['sleepy', 'light', 'sly', 'gem'] },
];
// 판이 끝났을 때 이긴 사람의 금화로 찍는 도장(prog). 0이 가장 좋다
const MEDALS = ['👑 금화 60개를 넘겼다', '💰 금화 40개를 넘겼다', '🪙 한 판 했다'], MEDAL_AT = [60, 40];

// ---- 글. 한 화면에 한 줄씩만 쓴다
const LINE = {
  rule: '꾹 누르고 있으면 금화가 쌓여요. 용이 눈 뜨기 전에 떼요!',     // 첫째 밤, 밤이 시작되기 전에만
  wait: '다 같이 꾹 누르면 시작',                                       // 아직 안 누른 자리가 있을 때
  alone: '혼자 남았다! 금화가 굵어져요',                                 // 혼자 남는 순간(그 판에서 처음 한 번만 글로, 그 뒤는 굵은 금화 그림만)
  last: '마지막 밤! 보석 하나는 금화 두 개',
  next: '다시 꾹 누르면 다음 밤',
  woke: ['용이 깼다! 푸우—', '들켰다! 콧김 한 방', '용이 한쪽 눈을 떴다. 그걸로 끝났다', '“누구냐…” 푸우—'],
  safe: '용은 {s}초 뒤에 깼을 거예요',                                   // 모두 떼고 끝났을 때. s는 소수 한 자리
  close: '아슬아슬! 눈 깜짝할 사이였어요',                               // 남은 시간이 0.5초 안
  far: '용은 아직 한참 더 잤을 거예요',                                   // 남은 시간이 4초 넘게
  turn: '{편} 차례. 세 밤을 해요',                                        // 통로
  beat: '{n}개를 넘기면 이겨요',                                          // 통로에서 뒤에 하는 편에게
};
const PAD = { idle: '꾹', out: '챙겼다!', bust: '들켰다!', wait: '기다려요' };       // 자리(누르는 칸)에 뜨는 글. 쥐고 있는 동안은 숫자만 크게
const END = {
  win: '{이름} 승! 금화 {n}개',
  tie: '비겼다! 손해 본 건 용뿐',
  zero: '아무도 못 챙겼다. 용이 이겼다',                                  // 모두 0개
  lose: ['{이름}의 금화는 용이 도로 깔고 잔다', '{이름}{은} 콧김에 머리가 다 섰다', '{이름}{은} 한 밤만 더 있었으면 이겼다(고 한다)', '{이름}{은} 용이랑 눈이 마주쳤다'],
  best: '우리 기록: 금화 {n}개',                                          // 이 용에서 지금까지 이긴 사람이 챙긴 가장 큰 수(사람 이름은 남기지 않는다)
  again: '한 판 더', other: '다른 용 고르기', show: '건너편에도 보여 주기',
};

// ---- 그림
const COLORS = ['#ffcf70', '#7fd1c7', '#f29ca3', '#b6a4f0'];             // 자리 색(사람 순서대로). 어두운 바탕에서 서로 갈린다
// 용. viewBox -24 0 344 230(왼쪽 24는 콧김 자리). eye: 0 잔다, 1 눈꺼풀이 떨린다(조짐), 2 깼다. d는 DRAGONS의 한 줄. zz는 잘 때만, puff는 깼을 때만
const dragonSvg = (d, eye = 0) => `<svg viewBox="-24 0 344 230" aria-hidden="true">
<path d="M14 214q46-70 146-72t146 72z" fill="#b8841f"/><path d="M40 214q40-44 120-46t120 46z" fill="#d9a93a"/>
<g fill="#f3d36b"><circle cx="58" cy="204" r="7"/><circle cx="96" cy="196" r="7"/><circle cx="232" cy="198" r="7"/><circle cx="268" cy="206" r="7"/><circle cx="160" cy="208" r="7"/></g>
<path d="M246 150q56 4 52 42-12-20-56-14z" fill="${d.body}"/>
<path d="M150 70l12-22 10 20 12-22 10 24 12-18 8 24z" fill="${d.belly}"/>
<path d="M74 168q-14-92 92-98t108 74q2 40-40 44H104q-26-2-30-20z" fill="${d.body}"/>
<path d="M120 178q40-22 110 0-40 14-110 0z" fill="${d.belly}" opacity=".85"/>
<path d="M150 112q34-30 70 0-36-10-70 0z" fill="${d.head}" opacity=".6"/>
<path d="M118 120l12-30 8 32z" fill="#e8d9b0"/>
<ellipse cx="96" cy="152" rx="58" ry="36" fill="${d.head}"/><ellipse cx="50" cy="160" rx="28" ry="21" fill="${d.head}"/>
<circle cx="36" cy="154" r="3.500" fill="#1a0d08"/><path d="M34 172q16 8 34 2" stroke="#1a0d08" stroke-width="3" fill="none" stroke-linecap="round"/>
${eye === 2 ? '<ellipse cx="100" cy="142" rx="15" ry="13" fill="#ffe9a0"/><ellipse cx="100" cy="142" rx="3.500" ry="11" fill="#1a0d08"/><path d="M82 124l36 9" stroke="#1a0d08" stroke-width="5" stroke-linecap="round"/><g class="puff" fill="#e8e2d0"><circle cx="16" cy="150" r="12"/><circle cx="2" cy="140" r="9"/><circle cx="4" cy="160" r="8"/></g>'
  : eye === 1 ? '<ellipse class="lid" cx="100" cy="144" rx="13" ry="3.500" fill="#ffe9a0"/><path d="M86 142q14 -9 28 0" stroke="#1a0d08" stroke-width="4" fill="none" stroke-linecap="round"/>'
  : '<path d="M86 142q14 9 28 0" stroke="#1a0d08" stroke-width="4" fill="none" stroke-linecap="round"/><g class="zz" fill="#e8e2d0" font-size="22" font-weight="700"><text x="126" y="104">z</text><text x="142" y="84" font-size="28">z</text><text x="162" y="60" font-size="34">Z</text></g>'}
</svg>`;
const COIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#f3d36b" stroke="#b8841f" stroke-width="2"/><path d="M12 6v12" stroke="#b8841f" stroke-width="2"/></svg>';
const GEM = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12l4 6-10 11L2 10z" fill="#8fd8ee" stroke="#3b8396" stroke-width="2" stroke-linejoin="round"/><path d="M2 10h20M9 4l3 17 3-17" stroke="#3b8396" stroke-width="1.500" fill="none"/></svg>';
// 보드게임방 상자(viewBox 0 0 100 80)와 홈 화면 아이콘(0 0 100 100)
const BOX_ART = '<path fill="#14101c" d="M0 0h100v80H0z"/><path d="M6 76q20-30 44-30t44 30z" fill="#d9a93a"/><path d="M26 58q-4-34 28-36t30 28q0 12-12 12H36q-8 0-10-4z" fill="#3f7a4a"/><ellipse cx="34" cy="50" rx="20" ry="13" fill="#4f9159"/><path d="M28 47q6 4 12 0" stroke="#1a0d08" stroke-width="2.500" fill="none" stroke-linecap="round"/><g fill="#e8e2d0" font-size="12" font-weight="700"><text x="50" y="30">z</text><text x="60" y="20" font-size="16">Z</text></g>';
const ICON_ART = '<path fill="#14101c" d="M0 0h100v100H0z"/><path d="M4 94q22-36 46-36t46 36z" fill="#d9a93a"/><path d="M24 72q-4-40 30-42t32 34q0 14-14 14H36q-10 0-12-6z" fill="#3f7a4a"/><ellipse cx="34" cy="62" rx="24" ry="16" fill="#4f9159"/><path d="M26 58q8 6 16 0" stroke="#1a0d08" stroke-width="3" fill="none" stroke-linecap="round"/><g fill="#e8e2d0" font-size="16" font-weight="700"><text x="54" y="34">z</text><text x="66" y="22" font-size="22">Z</text></g>';
// 보드게임방 hub/page.html의 BOX에 넣을 줄(그대로)
const BOX = { id: 'dragon', name: TITLE, key: KEY, say: '꾹 누르면 금화가 쌓인다. 용이 눈 뜨기 전에 떼!', time: '30초', when: { air: 1, car: 0, room: 1 }, by: { 2: '둘이 같이 눌러요. 안 건네요.', 3: '셋이 같이 눌러요.', 4: '넷이 같이. 통로면 두 편이 번갈아, 건네기 한 번.' } };

// ---- 시험한 셈 (docs/design3.md 3-5). 사람을 “금화 몇 개에서 떼는가”와 “조짐에 놀라 떼는 확률”로 흉내 낸 값이다. 절대값이 아니라 서로 견주는 데 쓴다
const SIM = {
  base: 'sleepy, 둘이, 밤값 1·1·2, 8000판씩',
  worst: { 겁쟁이: 19, 조심: 37, 보통: 44, 욕심: 43, 왕욕심: 28 },      // 가장 나쁜 상대를 만났을 때 이길 몫(%). 1.5·2.5·3.5·5·7.5초에서 떼는 사람(조짐만 보고 떼는 사람까지 견줌)
  bustPerNight: 22,                                                      // 보통으로 하는 사람이 밤마다 꽝이 되는 비율(%)
  winnerCoins: { mean: 43, over40: 60, over60: 19 },                     // 이긴 사람의 금화
  nightSeconds: 2.9,                                                     // 한 밤의 길이 평균(보통과 욕심이 할 때)
};

if (typeof module !== 'undefined') module.exports = { KEY, TITLE, TAG, HOW, RULES, ALONE, HANDFUL, BOUNCE, SOLO, NIGHTS, NIGHT_NAMES, DRAGONS, MEDALS, MEDAL_AT, LINE, PAD, END, COLORS, dragonSvg, COIN, GEM, BOX_ART, ICON_ART, BOX, SIM };
