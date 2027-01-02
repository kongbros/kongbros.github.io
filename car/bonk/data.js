// 「공중 박치기」에 나오는 글, 별 순서, 셈, 그림. 규칙과 화면은 docs/design4.md 7절.
// 저마다 손가락 1~5를 한 번씩만 쓴다. 혼자 제일 높이 뛴 토끼가 별을 갖고, 같은 높이는 공중에서 쿵(무효).
const KEY = 'bonk1.';
const TITLE = '공중 박치기', TAG = '혼자 제일 높이 뛴 토끼가 별을 갖는다. 같은 높이면 쿵!';

const HOW = [
  '손가락 1부터 5까지 몰래 정하고, 하나, 둘, 셋에 다 같이 펴요.',
  '혼자 제일 높은 수가 별을 가져요. 같은 수를 낸 토끼들은 쿵! 못 가져요.',
  '한 번 쓴 수는 또 못 써요. 마지막 별은 남은 수로 저절로 뛰어요.',
  '“나 다섯 낼 거야” 같은 말은 마음대로 해요. 뻥이어도 돼요.',
];
const RULES = {};

// ---- 밤하늘. 한 줄이 한 판의 별 다섯. 수: 그 값의 별, 음수: 운석(혼자 제일 낮은 토끼가 맞고 그만큼 잃는다), [큰, 꼬마]: 둘째로 높은 혼자가 꼬마별을 갖는다
// 줄은 아무렇게나 적은 것이 아니다. 2명 줄은 균형을 풀어 비김이 20% 아래이고 마지막 별까지 안 정해지는 것만, 3·4명 줄은 어떤 뻔한 꾀도 크게 유리하지 않고 허탕이 적은 것만 골랐다(7-5). 더할 때는 그 시험을 다시 한다
const NIGHTS = [
  { id: 'first', name: '첫 별밤', pic: '🌙', go: '토끼를 깨우자', tip: '',
    sky: { 2: [[2, 1, 3, 4, 5], [2, 1, 4, 3, 5], [3, 2, 2, 5, 3], [2, 3, 2, 5, 3], [3, 1, 2, 4, 5], [1, 3, 2, 5, 4], [2, 3, 1, 3, 4], [4, 2, 1, 5, 3]],
      3: [[4, 3, 2, 2, 4], [3, 2, 4, 2, 4], [3, 4, 2, 2, 4], [2, 4, 3, 2, 4], [4, 3, 2, 5, 3], [2, 3, 4, 2, 4], [4, 2, 3, 2, 4], [3, 3, 5, 2, 2]],
      4: [[3, 2, 4, 2, 4], [3, 4, 2, 2, 4], [4, 3, 2, 2, 4], [2, 4, 3, 2, 4], [4, 2, 3, 2, 4], [4, 3, 3, 5, 2], [4, 3, 2, 5, 3], [3, 4, 2, 4, 2]] } },
  { id: 'rock', name: '운석 주의', pic: '☄️', go: '머리 조심', tip: '빨간 것은 운석! 혼자 제일 낮게 뛴 토끼가 맞아요',
    sky: { 2: [[-2, -4, 4, 3, 3], [-4, -2, 4, 3, 3], [-3, -3, 4, 2, 5], [-3, -3, 5, 4, 2]],
      3: [[-3, -3, 5, 2, 4], [-3, 5, -3, 2, 4], [5, -3, -3, 2, 4], [-3, 5, -3, 4, 2], [5, 3, -4, -2, 3], [3, -4, 5, -2, 3]],
      4: [[4, 3, -3, -2, 4], [4, -3, -2, 3, 4], [-3, -3, 4, 5, 2], [-3, 4, 3, -2, 4], [4, -3, 3, -2, 4], [-3, 3, 4, -2, 4]] } },
  { id: 'baby', name: '꼬마별도 온다', pic: '🌟', go: '둘째도 괜찮아', tip: '둘째로 높은 토끼는 옆의 꼬마별을 주워요',
    sky: { 2: [[[3, 1], [4, 1], [5, 2], [7, 2], [6, 2]], [[3, 1], [4, 1], [4, 1], [6, 1], [5, 1]], [[4, 1], [5, 1], [4, 1], [6, 1], [3, 1]], [[6, 1], [3, 1], [7, 2], [5, 2], [4, 2]]],
      3: [[[4, 1], [3, 1], [6, 2], [5, 2], [4, 2]], [[4, 2], [5, 2], [4, 1], [6, 2], [3, 1]], [[6, 2], [4, 2], [3, 1], [5, 2], [4, 1]], [[4, 1], [6, 2], [3, 1], [5, 2], [4, 2]]],
      4: [[[5, 2], [4, 2], [3, 1], [6, 2], [4, 1]], [[5, 2], [4, 2], [6, 2], [3, 1], [4, 1]], [[5, 2], [4, 1], [6, 2], [3, 1], [4, 2]], [[5, 2], [4, 1], [6, 2], [4, 2], [3, 1]]] } },
  { id: 'cloud', name: '구름 낀 밤', pic: '☁️', go: '뭐가 올까', tip: '구름 때문에 다음 별이 안 보여요', hide: 1, from: ['first', 'rock'] },   // 줄은 from의 것에서 뽑고, 지금 별만 보인다
  { id: 'mix', name: '아무 밤', pic: '🎲', go: '아무 밤이나', tip: '', from: ['first', 'rock', 'baby'] },
];
// 판이 끝났을 때의 도장(prog). 이긴 사람이 모은 별로 정한다. 0이 가장 좋다
const MEDALS = ['🌟 별 싹쓸이', '⭐ 별을 잡았다', '🌙 비겼다'], MEDAL_HALF = .55;    // 0: 별 값을 모두 더한 것의 55% 이상, 1: 이긴 사람이 하나, 2: 비김

// ---- 글. fill()로 채운다. 결과 한 줄은 이름을 넣고도 20자 안쪽이라야 한 줄에 들어간다
const LINE = {
  think: '1부터 5까지, 손가락 수를 몰래 정해요',
  show: '하나, 둘, 셋에 다 같이 펴요!',
  tap: '편 수를 저마다 눌러요',
  used: '한 번 쓴 수는 또 못 써요',                        // 둘째 별에서 한 번(tipOnce)
  talk: '말은 마음대로 해요. “나 다섯 낼 거야.” 뻥도 돼요',      // 셋째 별에서 한 번(tipOnce)
  top: ['{이름} 혼자 {h}칸! 별 {v}', '쭉 뻗은 {이름}! 별 {v}', '{이름이} 별을 낚아챘다! 별 {v}'],
  low: ['다들 쿵! {이름이} 폴짝 주웠다. 별 {v}', '머리 위에서 쿵쿵. {이름이} 슬쩍 별 {v}', '박치기 덕분에 {이름이} 별 {v}'],     // 더 높이 뛴 토끼들이 부딪혀 떨어졌을 때
  none: ['쿵! 아무도 못 잡았다. 별이 얹힌다', '다 같이 박치기! 별이 쌓인다'],
  noneLast: '쿵! 마지막 별은 바다에 빠졌다',
  rock: ['{이름이} 맨 아래에서 콩! {v}', '운석이 {이름을} 골랐다. {v}'],               // v는 '-3' 꼴
  miss: '다들 쿵! 운석이 비켜 갔다',
  baby: '꼬마별은 {이름} 것',
  last: '마지막! 남은 수로 저절로 뛰어요',
  pile: '얹힌 별 +{n}',
  late: '늦게 폈거나 이미 쓴 수를 폈으면, 남은 수 가운데 가장 작은 수로 쳐요.',      // 도움 화면에
};
const BTN = { jump: '뛰어!', next: '다음 별', last: '마지막 점프', end: '누가 이겼나', again: '한 판 더', other: '다른 밤 고르기' };
const END = {
  win: '{이름} 승! 별 {n}', tie: '비겼다! 머리만 아프다', sheet: '누가 언제 뭘 냈나', pick: '다음 밤은 {이름이} 골라요',      // pick은 별이 가장 적은 사람
};
// 진 사람마다 한 줄. 까닭을 사실로 말한다. hist: [{ hop:[사람마다 낸 수], v(별 값, 운석은 음수), bonk:[부딪힌 사람들] }], i: 사람
function tale(hist, i) {
  const b = hist.filter(h => h.bonk.includes(i)).length, five = hist.find(h => h.hop[i] === 5), near = hist.filter(h => h.v > 0 && !h.bonk.includes(i) && h.hop.some((x, j) => j !== i && x === h.hop[i] + 1 && !h.bonk.includes(j))).length;
  return b > 2 ? ['{이름은} 박치기를 {n}번 했다. 머리가 돌이다', b] : five && five.v > 0 && five.v < 3 ? ['{이름은} 아까운 다섯을 {n}짜리 별에 썼다', five.v] : near ? ['{이름은} 딱 한 칸 차이로 {n}번 놓쳤다', near] : b ? ['{이름은} 박치기를 {n}번 했다', b] : ['{이름은} 달빛만 구경했다', 0];
}

// ---- 셈
// 별 하나를 풀어 쓴다: 수·음수·[큰, 꼬마] → { v, rock, baby }
const starOf = s => Array.isArray(s) ? { v: s[0], rock: 0, baby: s[1] } : s < 0 ? { v: -s, rock: 1, baby: 0 } : { v: s, rock: 0, baby: 0 };
// 한 번의 점프. hop: 사람마다 낸 수, s: starOf의 결과, pile: 앞에서 얹혀 온 별 값
// → { bonk:[부딪힌 사람들], who:(별을 갖거나 운석을 맞은 사람, 없으면 -1), got:[사람마다 더할 수], baby:(꼬마별 임자, -1), low:(부딪힌 토끼들보다 낮은데 가졌나), pile:(다음으로 넘어갈 얹힌 값) }
function leap(hop, s, pile = 0) {
  const same = x => hop.filter(y => y === x).length > 1, bonk = hop.flatMap((x, i) => same(x) ? [i] : []), lone = hop.map((x, i) => i).filter(i => !same(hop[i])).sort((a, b) => hop[b] - hop[a]), got = hop.map(() => 0);
  if (s.rock) { const w = lone.length ? lone[lone.length - 1] : -1; if (w >= 0) got[w] = -s.v; return { bonk, who: w, got, baby: -1, low: false, pile }; }
  if (!lone.length) return { bonk, who: -1, got, baby: -1, low: false, pile: pile + s.v };
  const w = lone[0], b = s.baby && lone.length > 1 ? lone[1] : -1; got[w] = s.v + pile; if (b >= 0) got[b] = s.baby;
  return { bonk, who: w, got, baby: b, low: bonk.some(i => hop[i] > hop[w]), pile: 0 };
}
// 이미 쓴 수를 또 폈거나 늦게 편 사람의 수: 남은 것 가운데 가장 작은 수
const lateHop = left => Math.min(...left);

// ---- 그림. 토끼는 viewBox -6 -12 72 96(폭 60으로 그리면 높이 80), 발끝이 맨 아래
// 하늘 칸 360×272에 놓는 자리: 토끼 그림의 위 = hopTop(뛴 칸 수, 0이면 달 위). 별은 가운데 맨 위 58×58, 달은 맨 아래(360×60을 14만큼 내려서)
const SKY_H = 272, hopTop = h => 168 - h * 27;
const RABBITS = ['#ffcf70', '#7fd1c7', '#f29ca3', '#b6a4f0'];             // 사람 순서대로. 목도리와 이름표 색
// mood: 0 웅크림, 1 쭉 뻗음, 2 어질어질, 3 별을 안음, 4 운석에 맞아 혹
const rabbitFace = (m, y) => m === 2 || m === 4 ? `<path d="M20 ${y - 3}l6 5M26 ${y - 3}l-6 5M34 ${y - 3}l6 5M40 ${y - 3}l-6 5" stroke="#2a2440" stroke-width="2.400" stroke-linecap="round"/><ellipse cx="30" cy="${y + 8}" rx="3.500" ry="2.500" fill="#2a2440"/>${m === 4 ? `<circle cx="35" cy="${y - 13}" r="6" fill="#e4677a"/>` : ''}`
  : `<circle cx="23" cy="${y}" r="2.600" fill="#2a2440"/><circle cx="37" cy="${y}" r="2.600" fill="#2a2440"/><path d="M28 ${y + 5}h4l-2 2.500z" fill="#d98a8a"/><path d="M26 ${y + 9}q4 ${m ? 5 : 2} 8 0" stroke="#2a2440" stroke-width="1.800" fill="none" stroke-linecap="round"/>`;
const EAR = (x, y, r, k = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(1 ${k})"><ellipse cx="0" cy="-14" rx="5.500" ry="16" fill="#f4efe4"/><ellipse cx="0" cy="-13" rx="2.600" ry="11" fill="#eab7b7"/></g>`;
const rabbitSvg = (c, mood = 0) => {
  const up = mood === 1, sad = mood === 2 || mood === 4, hy = up ? 32 : 42;         // hy: 머리 가운데
  return `<svg viewBox="-6 -12 72 96" aria-hidden="true">${sad ? EAR(19, hy - 8, -70) + EAR(41, hy - 8, 64) : EAR(23, hy - 9, up ? -4 : -14) + EAR(37, hy - 9, up ? 5 : 16)}
${up ? '<path d="M17 50L5 30M43 50L55 30" stroke="#f4efe4" stroke-width="7" stroke-linecap="round"/><path d="M20 42h20l3 26q-13 8-26 0z" fill="#f4efe4"/><path d="M22 66l-5 14M38 66l5 14" stroke="#f4efe4" stroke-width="8" stroke-linecap="round"/>'
  : '<ellipse cx="30" cy="65" rx="18" ry="15" fill="#f4efe4"/><ellipse cx="18" cy="77" rx="9" ry="4.500" fill="#dcd4c3"/><ellipse cx="42" cy="77" rx="9" ry="4.500" fill="#dcd4c3"/>'}
<ellipse cx="30" cy="${hy}" rx="17" ry="14" fill="#f4efe4"/>${rabbitFace(mood, hy - 1)}<path d="M15 ${hy + 11}q15 8 30 0v7q-15 8-30 0z" fill="${c}"/>${mood === 3 ? `<g transform="translate(30 69) scale(.6)">${STAR_PATH}</g>` : ''}</svg>`;
};
// 가운데가 (0,0)인 별과 운석. 반지름 24 안팎
const STAR_PATH = '<path d="M0-24l7 15 16 2-12 11 3 17-14-8-14 8 3-17-12-11 16-2z" fill="#ffe27a" stroke="#c9952a" stroke-width="2.500" stroke-linejoin="round"/>';
const starSvg = n => `<svg viewBox="-28 -28 56 56" aria-hidden="true">${STAR_PATH}<text y="9" text-anchor="middle" font-size="22" font-weight="900" fill="#5a3b00">${n}</text></svg>`;
const rockSvg = n => `<svg viewBox="-28 -28 56 56" aria-hidden="true"><path d="M-6-24l18 2 12 14-2 18-14 14-20-2-12-14 4-20z" fill="#b5483f" stroke="#6e211c" stroke-width="2.500" stroke-linejoin="round"/><circle cx="-10" cy="-8" r="4" fill="#8f332c"/><circle cx="10" cy="14" r="3" fill="#8f332c"/><text y="8" text-anchor="middle" font-size="20" font-weight="900" fill="#ffe9e2">-${n}</text></svg>`;
// 쿵 자국(부딪힌 자리에 0.5초)
const BONK = '<svg viewBox="-40 -28 80 56" aria-hidden="true"><path d="M0-26l8 12 16-8-4 14 18 6-16 8 6 14-16-6-12 14-6-14-18 4 8-14-20-8 18-6-4-14 14 8z" fill="#fff3c4" stroke="#e0613f" stroke-width="3" stroke-linejoin="round"/><text y="7" text-anchor="middle" font-size="19" font-weight="900" fill="#c23b1f">쿵!</text></svg>';
const MOON = '<path d="M0 30Q180-14 360 30V60H0z" fill="#8d93ad"/><path d="M0 36Q180-6 360 36V60H0z" fill="#767c98"/><ellipse cx="80" cy="36" rx="16" ry="4" fill="#656b87"/><ellipse cx="250" cy="28" rx="22" ry="5" fill="#656b87"/><ellipse cx="310" cy="44" rx="10" ry="3" fill="#656b87"/>';      // viewBox 0 0 360 60
const BOX_ART = '<path fill="#0d1530" d="M0 0h100v80H0z"/><path d="M0 70q50-14 100 0v10H0z" fill="#767c98"/><g transform="translate(50 16) scale(.55)"><path d="M0-24l7 15 16 2-12 11 3 17-14-8-14 8 3-17-12-11 16-2z" fill="#ffe27a"/></g><g fill="#f4efe4"><ellipse cx="33" cy="44" rx="10" ry="9"/><path d="M24 38Q12 26 16 24q5 0 12 11zM31 36q-6-15-1-15 5 2 5 14z"/><path d="M26 51l14 2 2 12-14 2z"/><ellipse cx="67" cy="44" rx="10" ry="9"/><path d="M76 38q12-12 8-14-5 0-12 11zM69 36q6-15 1-15-5 2-5 14z"/><path d="M74 51l-14 2-2 12 14 2z"/></g><path d="M50 32l3 6 6-3-2 6 7 2-6 3 2 6-6-2-4 6-3-6-7 1 3-6-7-3 7-2-2-6 6 3z" fill="#fff3c4" stroke="#e0613f" stroke-width="1.500"/><path d="M27 53h12v4H28zM61 53h12l-1 4H61z" fill="#ffcf70"/>';
const ICON_ART = '<path fill="#0d1530" d="M0 0h100v100H0z"/><path d="M0 88q50-16 100 0v12H0z" fill="#767c98"/><g transform="translate(50 22) scale(.62)"><path d="M0-24l7 15 16 2-12 11 3 17-14-8-14 8 3-17-12-11 16-2z" fill="#ffe27a"/></g><g fill="#f4efe4"><ellipse cx="31" cy="56" rx="12" ry="11"/><path d="M20 49Q6 35 11 32q6 0 14 13zM29 46q-7-18-1-18 6 2 6 17z"/><path d="M22 64l17 3 2 14-17 3z"/><ellipse cx="69" cy="56" rx="12" ry="11"/><path d="M80 49q14-14 9-17-6 0-14 13zM71 46q7-18 1-18-6 2-6 17z"/><path d="M78 64l-17 3-2 14 17 3z"/></g><path d="M50 42l4 7 7-3-2 7 8 2-7 4 2 7-7-2-5 7-4-7-8 1 4-7-8-3 8-3-2-7 7 4z" fill="#fff3c4" stroke="#e0613f" stroke-width="2"/><path d="M23 67h15v5H24zM62 67h15l-1 5H62z" fill="#ffcf70"/>';
// 보드게임방 hub/page.html의 BOX에 넣을 줄(그대로)
const BOX = { id: 'bonk', name: TITLE, key: KEY, say: '손가락 수만큼 폴짝! 혼자 제일 높아야 별을 갖는다.', time: '2분', when: { air: 1, car: 0, room: 1 }, by: { 2: '마주 보고 수를 읽어요.', 3: '셋이 같이. 폰은 가운데.', 4: '넷이 가장 재미있어요. 통로 너머도 손만 보이면 돼요. 안 건네요.' } };

// ---- 계산한 것 (docs/design4.md 7-5)
const SIM = {
  // 2명, 첫 별밤 [2,1,3,4,5]의 균형: 첫 별에 1·2·3을 37·25·38로 섞는다. 늘 이기는 차례가 없다. 비김 15%, 마지막 별이 뒤집을 수 있는 판 83%
  two: { sky: [2, 1, 3, 4, 5], first: [37, 25, 38, 0, 0], tie: 15, flip: 83 },
  // 4명 [3,4,2,2,4]: 뻔한 꾀들의 이길 몫(고르면 25). 어느 것도 크게 유리하지 않다
  four: { sky: [3, 4, 2, 2, 4], share: { '별만큼 낸다': 24, '한 칸 아래로 낸다': 27, '아무렇게나': 26, '큰 별에 몽땅': 26, '작은 별만 줍기': 23 }, none: .9, low: 1.5, tie: 5 },   // none: 아무도 못 잡는 별, low: 부딪힌 토끼들 밑에서 줍는 별(한 판에)
};

if (typeof module !== 'undefined') module.exports = { KEY, TITLE, TAG, HOW, RULES, NIGHTS, MEDALS, MEDAL_HALF, LINE, BTN, END, tale, starOf, leap, lateHop, SKY_H, hopTop, RABBITS, rabbitSvg, STAR_PATH, starSvg, rockSvg, BONK, MOON, BOX_ART, ICON_ART, BOX, SIM };
