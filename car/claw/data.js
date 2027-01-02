// 「밀당 뽑기」에 나오는 글, 집게의 셈, 그림. 규칙과 화면은 docs/design4.md 4절.
// 집게 하나가 줄 둘에 매달려 있고, 두 사람이 줄을 하나씩 잡는다. 당기면 내 쪽으로 올라오고 놓으면 내려간다. 같이 움직여야 인형이 뽑힌다.
const KEY = 'claw1.';
const TITLE = '밀당 뽑기', TAG = '줄을 하나씩 잡고, 집게 하나를 같이 움직인다.';

const HOW = [
  '줄을 하나씩 잡아요. 아래로 당기면 집게가 내 쪽으로 올라오고, 위로 풀어 주면 내려가요. 여러 번 나눠 당겨도 돼요.',
  '집게가 인형 머리에 닿으면 저절로 잡아요. 바구니 위로 데려가면 쏙!',
  '둘이 서로 세게 당기면 인형이 찢어질까 봐 떨어져요. 한 사람이 당기면 한 사람은 놓아줘요.',
  '1분 동안 둘이 합쳐 몇 개 뽑나 봐요.',
];
const RULES = {};

// ---- 무대. svg viewBox 0 0 360 580. 위 412까지가 뽑기 기계, 그 아래가 줄을 당기는 칸(왼쪽 반이 왼쪽 사람, 오른쪽 반이 오른쪽 사람)
const RIG = {
  PL: [36, 58], PR: [324, 58],        // 도르래. 줄이 여기서 내려와 집게에 묶인다
  LONG: 392, SHORT: 88, START: 190,   // 줄의 가장 긴 길이, 짧은 길이, 처음 길이
  PULL: 1.4,                          // 손가락을 1 끌면 줄이 이만큼 감기거나 풀린다. 칸 아래까지 당겼으면 손을 떼고 위를 다시 잡아 또 당긴다(우물 두레박처럼). 떼면 줄은 그 자리에 멈춘다
  SPD: 620, CARRY: 400, HEAVY: 200,   // 줄이 1초에 감기는 가장 빠른 길이: 빈 집게, 인형을 들었을 때, 하마를 들었을 때
  FLOOR: 356, TALL: 44, TIP: 16,      // 바닥, 인형 키, 집게 매듭에서 집는 곳까지
  GRAB_X: 21, GRAB_Y: 18, GRAB_T: .08, // 인형 머리에서 이만큼 안에 이만큼(초) 있으면 잡는다
  RIM: 212, WALL: 88,                 // 바구니 테의 높이와 바구니가 차지한 폭(왼쪽 0~88, 오른쪽 272~360). 테보다 낮으면 벽에 막힌다
  TAUT: 1.55, TAUT_HEAVY: 1.25, SLIP_T: .45,   // 줄의 당김이 (인형 무게의) TAUT배를 이만큼(초) 넘으면 놓친다
};
const SPOTS = [108, 144, 180, 216, 252];     // 바닥에 인형 다섯이 앉는 가로 자리
const ROUND_T = 60, ROUND_T3 = 45, GOLD_LEFT = 15, GOLD_PT = 3, HIPPO_PT = 3;   // 한 번의 시간(초. 셋이 돌아가며 하면 45초), 남은 시간이 이 아래면 다음에 나오는 인형이 황금 인형(한 번만), 값
const REST_T = 2;                            // 두 줄 모두 손이 떨어진 지 이만큼(초) 지나면 시계가 멈춘다. 줄을 잡으면 다시 간다(카트, 기내식, 안내 방송)
const PAIRS3 = [[0, 1], [1, 2], [0, 2]];     // 셋이 나란히: 짝을 바꿔 가며 세 번. [왼쪽 줄, 오른쪽 줄]

// 두 줄의 길이 → 집게 매듭의 자리와 당김(무게의 몇 배인가). 줄이 남으면 한쪽 도르래 밑에 그냥 매달리고, 둘을 더해도 모자라면 팽팽한 일직선이다
function clawAt(l1, l2) {
  const D = RIG.PR[0] - RIG.PL[0]; if (l1 + l2 < D + 2) { const k = (D + 2) / (l1 + l2); l1 *= k; l2 *= k; }
  const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D); if (x <= 0) return { x: RIG.PL[0], y: RIG.PL[1] + l1, t: 1 }; if (x >= D) return { x: RIG.PR[0], y: RIG.PR[1] + l2, t: 1 };
  const h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), c1 = x / l1, s1 = h / l1, c2 = (D - x) / l2, s2 = h / l2, z = s1 * c2 + c1 * s2; return { x: RIG.PL[0] + x, y: RIG.PL[1] + h, t: z < 1e-3 ? 99 : Math.max(c1, c2) / z };
}
// 집게의 처음. dolls: [{ x(SPOTS 가운데), c(목도리: 0 왼쪽, 1 오른쪽, -1 아무나), kind, pt, heavy, on:1 }]. L 지금 줄 길이, want 손이 바라는 줄 길이
const newRig = dolls => { const L = [RIG.START, RIG.START], p = clawAt(...L); return { L, want: [...L], ...p, hold: null, slip: 0, near: 0, dolls }; };
// 손가락을 dy만큼 끌었다(아래가 +, 당긴다). i: 어느 줄(0 왼쪽, 1 오른쪽. 줄이 꼬인 판은 부르는 쪽에서 1-i를 준다)
const tugRope = (S, i, dy) => { S.want[i] = Math.min(RIG.LONG, Math.max(RIG.SHORT, S.want[i] - dy * RIG.PULL)); };
// 한 걸음(1/60초). S를 바꾸고 일어난 일을 돌려준다: ['grab', d] ['slip', d](제자리로 돌아간다) ['home', d, 편]
function stepRig(S, dt = 1 / 60) {
  const d0 = S.hold, sp = (d0 ? d0.heavy ? RIG.HEAVY : RIG.CARRY : RIG.SPD) * dt, ev = [], W = RIG.WALL, L = S.L;
  for (let i = 0; i < 2; i++) L[i] += Math.min(sp, Math.max(-sp, S.want[i] - L[i]));
  let { x, y, t } = clawAt(L[0], L[1]); const foot = y + (d0 ? RIG.TIP + RIG.TALL * .55 : 18), stuck = foot > RIG.RIM + 14 && (x < W || x > 360 - W);
  if (stuck) x = x < 180 ? W : 360 - W;                                                              // 바구니 벽에 막힌다
  if (y > RIG.FLOOR - 20) y = RIG.FLOOR - 20; Object.assign(S, { x, y, t });
  [RIG.PL, RIG.PR].forEach(([px, py], i) => { const r = Math.hypot(px - x, py - y) + 4; if (L[i] > r) { L[i] = r; if (S.want[i] > r) S.want[i] = r; } });       // 늘어진 줄은 바로 거둔다. 그래야 당기자마자 움직인다
  if (!d0) {
    const head = RIG.FLOOR - RIG.TALL, c = S.dolls.filter(d => d.on && Math.abs(d.x - x) < RIG.GRAB_X && Math.abs(head - y - RIG.TIP) < RIG.GRAB_Y).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
    S.near = c ? S.near + dt : Math.min(0, S.near + dt); if (c && S.near > RIG.GRAB_T) { S.hold = c; c.on = 0; S.slip = S.near = 0; ev.push(['grab', c]); }
  } else {
    S.slip = t > (d0.heavy ? RIG.TAUT_HEAVY : RIG.TAUT) ? S.slip + dt : Math.max(0, S.slip - dt * 1.5);
    if (S.slip > RIG.SLIP_T) { S.hold = null; d0.on = 1; S.slip = 0; S.near = -.5; ev.push(['slip', d0]); }
    else if (foot <= RIG.RIM + 14 && (x < W - 6 || x > 366 - W)) { S.hold = null; S.near = -.3; ev.push(['home', d0, x < 180 ? 0 : 1]); }
  }
  return ev;
}
// 화살표 도우미: 지금 어디로 가야 하나(goalFor)와 그러려면 줄을 저마다 어느 쪽으로(pullHint: 1 당긴다 ↓, -1 놓는다 ↑, 0 가만히). side: 데려갈 바구니
function goalFor(S, target, side) {
  if (S.hold) return S.y > 192 ? [Math.min(236, Math.max(124, S.x)), 165] : [side ? 316 : 44, 150];
  const head = RIG.FLOOR - RIG.TALL - RIG.TIP; return [target.x, Math.abs(S.x - target.x) > 17 ? head - 44 : head + 6];
}
const pullHint = (S, [gx, gy]) => [RIG.PL, RIG.PR].map(([px, py]) => { const dx = px - S.x, dy = py - S.y, w = ((gx - S.x) * dx + (gy - S.y) * dy) / Math.hypot(dx, dy); return w > 10 ? 1 : w < -10 ? -1 : 0; });

// ---- 뽑기 다섯 가지. match: 목도리 색과 같은 바구니만 받는다(틀리면 제자리로). 없으면 아무 바구니나, 넣은 쪽 것. par: 1분에 이만큼이면 [금, 은](값의 합. 45초면 3/4)
const BOOTHS = [
  { id: 'home', name: '제집 찾기', pic: '🧸', go: '줄을 잡자', match: 1, par: [12, 7], line: '목도리와 같은 색 바구니로!' },
  { id: 'mine', name: '먼저 넣는 사람 것', pic: '🧺', go: '줄을 꽉 잡자', par: [12, 7], line: '아무 바구니나! 넣은 쪽 것이 돼요' },      // 밀고 당기기. 메달은 둘의 합으로, 자랑은 저마다의 수로
  { id: 'hippo', name: '하마가 왔다', pic: '🦛', go: '조심조심', match: 1, hippo: .35, par: [18, 10], line: '하마는 3점! 무거우니 천천히' },
  { id: 'dark', name: '불이 꺼졌다', pic: '🔦', go: '눈을 크게 뜨자', match: 1, dark: 1, par: [10, 6], line: '집게 등불과 반짝이는 눈만 보여요' },
  { id: 'cross', name: '줄이 꼬였다', pic: '🧶', go: '머리를 꼬자', match: 1, cross: 1, par: [9, 5], line: '내 줄이 반대쪽에 묶였어요' },
  { id: 'any', name: '아무거나', pic: '🎲', go: '뭐가 나올까', mix: ['home', 'mine', 'hippo', 'dark', 'cross'] },
];
const KINDS = ['bear', 'rabbit', 'chick', 'frog', 'pig', 'cat'];
// 새 인형. have: 지금 바닥에 있는 인형들(색이 한쪽으로 쏠리지 않게, 둘씩은 있게), rand: 0 이상 1 미만. gold: 황금 인형인가
function newPlush(b, x, have, rand, gold = false) {
  if (gold) return { x, c: -1, kind: 'gold', pt: GOLD_PT, heavy: 0, on: 1 };
  const n = [0, 1].map(k => have.filter(d => d.c === k).length), c = !b.match ? -1 : n[0] < 2 ? 0 : n[1] < 2 ? 1 : rand() < .5 ? 0 : 1, heavy = b.hippo && rand() < b.hippo ? 1 : 0;
  return { x, c, kind: heavy ? 'hippo' : KINDS[Math.floor(rand() * KINDS.length)], pt: heavy ? HIPPO_PT : 1, heavy, on: 1 };
}
const MEDALS = ['🥇 뽑기 기계가 텅 비겠다', '🥈 손발이 척척', '🧸 그래도 뽑았다'];

// ---- 글
const LINE = {
  grip: '내 줄을 잡고 아래로 당겨 봐요', arrow: '화살표대로 당기고 풀어요',          // 처음 하는 폰에서만(연습). 저마다 줄 옆에 화살표가 뜬다
  lift: '잡았다! 같이 당겨 올려요', bring: '{이름} 바구니로!', ready: '잘했어요! 이제 진짜 {n}초', start: '줄을 당기면 시작',
  tug: '둘 다 당기면 떨어져요! 한 사람은 풀어 줘요',                          // 처음 팽팽해졌을 때 한 번(tipOnce가 아니라 그 자리에 1.5초)
  gold: '황금 인형이다! 3점', goldWho: '황금 인형 3점! 누구 바구니로?',        // goldWho는 mine에서
  rest: '멈춤. 줄을 잡으면 이어서', over: '끝!', turn: '{편} 차례. {n}초 동안 뽑아요', beat: '{n}점을 넘겨 봐요',
};
const HINT = { '1': '당겨요', '-1': '풀어요', '0': '가만히' };                         // 화살표 밑의 말(연습에서만)
const CRY = ['찢어져요!', '내 팔!', '살살요!', '으아아', '한쪽만요!'];                       // 줄이 팽팽할 때 들린 인형의 말풍선
const PLOP = ['엉덩방아!', '툭. 떨어졌다', '아이고 허리야', '다시 집어 줘요'];               // 놓쳤을 때
const YAY = ['폭신!', '내 집이다!', '안녕!', '드디어!', '좋은 바구니네'];                    // 바구니에 들어갔을 때
const NOPE = ['여긴 옆집인데요', '우리 집 아니에요', '목도리를 봐 주세요'];                   // 색이 다른 바구니에 넣었을 때. 인형이 튀어나와 제자리로 간다
const END = {
  sum: '둘이 합쳐 {n}점', solo: '{n}점', best: '우리 기록: {n}점', fresh: '새 기록!',
  // mine의 둘째 줄. d: 두 바구니의 차이. 많: 많이 넣은 사람, 적: 적게 넣은 사람
  same: '{a} 대 {b}. 똑같이 나눴다!', near: '{a} 대 {b}. 거의 똑같다', far: '{a} 대 {b}. {많} 바구니가 터지겠다',
  duel: '{편} 승! {a} 대 {b}', tie: '{a} 대 {b}. 비겼다!', pair: '오늘의 짝꿍: {편} {n}점',                         // 넷(두 편), 셋(짝이 돌아간다)
  zero: '하나도 못 뽑았다. 줄만 튼튼해졌다', fight: '줄다리기만 {n}번 했다',                                          // fight: 놓친 횟수가 뽑은 수보다 많고 5번을 넘었을 때
};
const BTN = { again: '한 번 더', other: '다른 뽑기', got: '받았어요', next: '다음 짝' };

// ---- 그림. 색은 왼쪽 사람·오른쪽 사람
const PULLERS = ['#ffb84d', '#58c7bd'];
// 봉제 인형(svg 조각). 머리 꼭대기 가운데가 (0,0), 키 44·폭 40. c: 목도리 색(없으면 회색), mood: 0 얌전, 1 비명, 2 신남
function plushG(kind, c, mood = 0) {
  const P = { bear: ['#b98352', '#e9c9a3'], rabbit: ['#f2ece0', '#f2b9c0'], chick: ['#f6d257', '#f29a3c'], frog: ['#7cb85c', '#d8efb8'], pig: ['#f0a6ae', '#d9747f'], cat: ['#8e93a8', '#e3e5ee'], hippo: ['#9a8fb8', '#cfc6e2'], gold: ['#f5c93a', '#fff0b0'] }[kind], [a, b] = P;
  const ears = { bear: `<circle cx="-13" cy="5" r="6.500" fill="${a}"/><circle cx="13" cy="5" r="6.500" fill="${a}"/><circle cx="-13" cy="5" r="3" fill="${b}"/><circle cx="13" cy="5" r="3" fill="${b}"/>`, rabbit: `<path d="M-12 8q-6-22 1-22 6 2 6 20zM12 8q6-22-1-22-6 2-6 20z" fill="${a}"/><path d="M-10 4q-3-13 0-14 3 2 3 13zM10 4q3-13 0-14-3 2-3 13z" fill="${b}"/>`, chick: `<path d="M-3 3q-4-8 1-9 2 3 2 7 1-5 5-5 1 4-3 8z" fill="${b}"/>`, frog: `<circle cx="-9" cy="3" r="7" fill="${a}"/><circle cx="9" cy="3" r="7" fill="${a}"/>`, pig: `<path d="M-16 10l1-12 10 6zM16 10l-1-12-10 6z" fill="${b}"/>`, cat: `<path d="M-17 11l0-14 11 7zM17 11l0-14-11 7z" fill="${a}"/><path d="M-14 7l0-6 5 3zM14 7l0-6-5 3z" fill="#e7a9b4"/>`, hippo: `<circle cx="-13" cy="4" r="4.500" fill="${a}"/><circle cx="13" cy="4" r="4.500" fill="${a}"/>`, gold: `<path d="M-11 4l-2-13 7 6 6-9 6 9 7-6-2 13z" fill="#fff0b0" stroke="#c98d12" stroke-width="1.500" stroke-linejoin="round"/>` }[kind];
  const eye = kind === 'frog' ? 3 : 15, ex = kind === 'frog' ? 9 : 7, face = mood === 1 ? `<circle cx="${-ex}" cy="${eye}" r="4.500" fill="#fff"/><circle cx="${ex}" cy="${eye}" r="4.500" fill="#fff"/><circle cx="${-ex}" cy="${eye}" r="1.800" fill="#2b2030"/><circle cx="${ex}" cy="${eye}" r="1.800" fill="#2b2030"/><ellipse cx="0" cy="24" rx="4.500" ry="4" fill="#5c1f2a"/>`
    : mood === 2 ? `<path d="M${-ex - 3.500} ${eye + 1}q3.500-5 7 0M${ex - 3.500} ${eye + 1}q3.500-5 7 0" stroke="#2b2030" stroke-width="2.200" fill="none" stroke-linecap="round"/><path d="M-5 20q5 8 10 0z" fill="#5c1f2a"/>`
    : `<circle cx="${-ex}" cy="${eye}" r="2.400" fill="#2b2030"/><circle cx="${ex}" cy="${eye}" r="2.400" fill="#2b2030"/><path d="M-4 21q4 3.500 8 0" stroke="#2b2030" stroke-width="1.800" fill="none" stroke-linecap="round"/>`;
  const nose = { pig: `<ellipse cx="0" cy="19" rx="5.500" ry="4" fill="${b}"/><circle cx="-2" cy="19" r="1" fill="#7a3a42"/><circle cx="2" cy="19" r="1" fill="#7a3a42"/>`, chick: `<path d="M-3.500 17h7l-3.500 4z" fill="${b}"/>`, bear: `<ellipse cx="0" cy="20" rx="6.500" ry="5" fill="${b}"/><ellipse cx="0" cy="17.500" rx="2.200" ry="1.600" fill="#2b2030"/>`, hippo: `<ellipse cx="0" cy="22" rx="13" ry="7" fill="${b}"/><circle cx="-5" cy="20" r="1.500" fill="#4d4468"/><circle cx="5" cy="20" r="1.500" fill="#4d4468"/>`, gold: '', rabbit: '<path d="M-2 18h4l-2 2z" fill="#d9747f"/>', cat: '<path d="M-2 18h4l-2 2z" fill="#d9747f"/>', frog: '' }[kind];
  return `${kind === 'hippo' ? `<ellipse cx="0" cy="35" rx="18" ry="11" fill="${a}"/>` : `<ellipse cx="0" cy="34" rx="13" ry="11" fill="${a}"/><ellipse cx="0" cy="36" rx="7.500" ry="7" fill="${b}" opacity=".8"/>`}${ears}<ellipse cx="0" cy="15" rx="${kind === 'hippo' ? 19 : 17.500}" ry="14" fill="${a}"/>${nose}${kind === 'hippo' && mood !== 1 ? face.replace('M-4 21q4 3.500 8 0', 'M-6 25q6 3 12 0') : face}${kind === 'gold' ? '' : `<path d="M-13 27q13 7 26 0v5q-13 7-26 0z" fill="${c || '#8c86a0'}"/><path d="M5 31l7 1-1 9-6-1z" fill="${c || '#8c86a0'}"/>`}`;
}
// 집게(svg 조각). 줄이 묶인 매듭이 (0,0), 집는 곳이 (0,16). open: 벌림
const clawG = (open = true) => `<circle r="6" fill="#dfe3f2"/><path d="M-4 2h8v8h-8z" fill="#aab0cc"/>${open ? '<path d="M-4 8q-20 2-18 16l6 8M4 8q20 2 18 16l-6 8M0 9v12" stroke="#dfe3f2" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' : '<path d="M-4 8q-19 4-16 18l8 6M4 8q19 4 16 18l-8 6M0 9v10" stroke="#dfe3f2" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'}`;
// 당기는 줄(svg 조각). 칸(0~180 또는 180~360, 412~580) 가운데 x에 굵은 줄이 세로로 지나간다. 무늬를 off만큼 밀어 손가락을 따라 흐르게 한다(off는 지금까지 끈 거리의 합). on: 잡고 있나
const ropeG = (x, c, off = 0, on = false) => { const m = ((off % 28) + 28) % 28; return `<path d="M${x} 412V580" stroke="${on ? '#fff0c9' : '#d9c08a'}" stroke-width="${on ? 24 : 20}"/><path d="M${x} 412V580" stroke="${c}" stroke-width="${on ? 24 : 20}" stroke-dasharray="12 16" stroke-dashoffset="${-m}"/><path d="M${x - 6} 412V580" stroke="#fff" stroke-width="3" opacity=".25"/>`; };
// 기계의 안 움직이는 부분(svg 조각, 0 0 360 580). 바구니 앞면(BASKETS)은 인형이 들어간 뒤 가리게 맨 위에 따로 얹는다
const BOOTH_BG = '<defs><linearGradient id="bg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a2470"/><stop offset="1" stop-color="#2a1546"/></linearGradient></defs><rect width="360" height="412" fill="url(#bg1)"/><path d="M0 0h360v34H0z" fill="#d94f86"/><path d="M0 34h360v6H0z" fill="#9c2f5f"/><g fill="#ffe7a8"><circle cx="24" cy="17" r="5"/><circle cx="76" cy="17" r="5"/><circle cx="128" cy="17" r="5"/><circle cx="180" cy="17" r="5"/><circle cx="232" cy="17" r="5"/><circle cx="284" cy="17" r="5"/><circle cx="336" cy="17" r="5"/></g><g fill="#5b3486" opacity=".6"><path d="M150 90l6 13 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2z"/><circle cx="96" cy="150" r="9"/><circle cx="262" cy="140" r="7"/><path d="M232 210l5 10 11 1-8 8 2 11-10-6-10 6 2-11-8-8 11-1z"/></g><path d="M0 356h360v56H0z" fill="#6b3f9c"/><path d="M0 356h360v7H0z" fill="#8a58bd"/><path d="M0 412h360v168H0z" fill="#1c1030"/><path d="M180 420v152" stroke="#4a2470" stroke-width="3" stroke-dasharray="6 8"/>';
// 연습에서 줄 옆에 뜨는 화살표(svg 조각). 가운데 (x, 496). dir: pullHint의 값
const arrowG = (x, c, dir) => `<g transform="translate(${x} 486)"><circle r="27" fill="#1c1030" stroke="${c}" stroke-width="3"/>${dir ? `<path transform="scale(1 ${dir})" d="M0-14V12M-11 2L0 13L11 2" stroke="${c}" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` : `<path d="M-6-9V9M6-9V9" stroke="${c}" stroke-width="6" stroke-linecap="round"/>`}<text y="48" text-anchor="middle" font-size="17" font-weight="700" fill="${c}">${HINT[dir]}</text></g>`;
// 불이 꺼진 판: 기계 위에 덮는 어둠(집게 둘레만 밝다. #lamp의 cx·cy를 집게 자리로 옮긴다)과 그 위에 반짝이는 인형 눈
const DARK_G = '<defs><radialGradient id="lamp" gradientUnits="userSpaceOnUse" cx="180" cy="200" r="100"><stop offset=".4" stop-color="#0b0614" stop-opacity="0"/><stop offset="1" stop-color="#0b0614" stop-opacity=".97"/></radialGradient></defs><rect y="40" width="360" height="372" fill="url(#lamp)"/>';
const eyesG = kind => { const y = kind === 'frog' ? 3 : 15, x = kind === 'frog' ? 9 : 7; return `<circle cx="${-x}" cy="${y}" r="3" fill="#fff6c9"/><circle cx="${x}" cy="${y}" r="3" fill="#fff6c9"/>`; };
const PULLEYS = [RIG.PL, RIG.PR].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="#dfe3f2"/><circle cx="${x}" cy="${y}" r="4" fill="#5b3486"/>`).join('');
const BASKETS = PULLERS.map((c, i) => `<g class="bk bk${i}" transform="translate(${i ? 276 : 0} 0)"><path class="bd" d="M4 212h76l-7 62H11z" fill="${c}"/><path d="M4 212h76l-1.500 12H5.500z" fill="#fff" opacity=".35"/><path d="M12 236h61M14 252h57M28 226v46M44 226v46M60 226v46" stroke="#1c1030" stroke-width="2.500" opacity=".3"/></g>`).join('');
const BOX_ART = `<path fill="#2a1546" d="M0 0h100v80H0z"/><path fill="#d94f86" d="M0 0h100v9H0z"/><path fill="#6b3f9c" d="M0 68h100v12H0z"/><path d="M12 14L50 34L88 14" stroke="#ffe7a8" stroke-width="2.500" fill="none"/><circle cx="12" cy="14" r="4" fill="#dfe3f2"/><circle cx="88" cy="14" r="4" fill="#dfe3f2"/><path d="M0 46h20l-2 20H2zM80 46h20l-2 20H82z" fill="#ffb84d"/><path d="M80 46h20l-2 20H82z" fill="#58c7bd"/><g transform="translate(50 34) scale(.8)"><path d="M-4 2q-19 4-16 18l8 6M4 2q19 4 16 18l-8 6" stroke="#dfe3f2" stroke-width="5" fill="none" stroke-linecap="round"/></g><g transform="translate(50 44) scale(.78)">${'<circle cx="-13" cy="5" r="6.500" fill="#b98352"/><circle cx="13" cy="5" r="6.500" fill="#b98352"/><ellipse cx="0" cy="34" rx="13" ry="11" fill="#b98352"/><ellipse cx="0" cy="15" rx="17.500" ry="14" fill="#b98352"/><ellipse cx="0" cy="20" rx="6.500" ry="5" fill="#e9c9a3"/><circle cx="-7" cy="14" r="2.600" fill="#2b2030"/><circle cx="7" cy="14" r="2.600" fill="#2b2030"/><path d="M-13 27q13 7 26 0v5q-13 7-26 0z" fill="#58c7bd"/>'}</g>`;
const ICON_ART = `<path fill="#2a1546" d="M0 0h100v100H0z"/><path fill="#d94f86" d="M0 0h100v12H0z"/><path d="M14 20L50 38L86 20" stroke="#ffe7a8" stroke-width="3.500" fill="none"/><circle cx="14" cy="20" r="5" fill="#dfe3f2"/><circle cx="86" cy="20" r="5" fill="#dfe3f2"/><path d="M46 40q-22 5-18 22l9 7M54 40q22 5 18 22l-9 7" stroke="#dfe3f2" stroke-width="5.500" fill="none" stroke-linecap="round"/><g transform="translate(50 50) scale(1.02)"><circle cx="-13" cy="5" r="6.500" fill="#b98352"/><circle cx="13" cy="5" r="6.500" fill="#b98352"/><ellipse cx="0" cy="34" rx="13" ry="11" fill="#b98352"/><ellipse cx="0" cy="15" rx="17.500" ry="14" fill="#b98352"/><ellipse cx="0" cy="20" rx="6.500" ry="5" fill="#e9c9a3"/><circle cx="-7" cy="14" r="2.600" fill="#2b2030"/><circle cx="7" cy="14" r="2.600" fill="#2b2030"/><path d="M-13 27q13 7 26 0v5q-13 7-26 0z" fill="#58c7bd"/></g>`;
// 보드게임방 hub/page.html의 BOX에 넣을 줄(그대로)
const BOX = { id: 'claw', name: TITLE, key: KEY, say: '줄을 하나씩 잡고 같이 뽑는 인형 뽑기. 밀고 당기기!', time: '1분', when: { air: 1, car: 0, room: 1 }, min: 1, by: { 1: '혼자면 두 손으로 줄 둘을 잡아요.', 2: '줄을 하나씩 잡아요. 안 건네요.', 3: '둘이 뽑고, 짝을 바꿔 가며 세 번.', 4: '둘씩 편. 1분씩 겨뤄요. 통로면 한 번 건네요.' } };

// ---- 시험한 셈 (docs/design4.md 4-5). 저마다 제 줄만 움직이는 두 사람을 흉내 냈다. 사람은 이보다 느리게 배운다
const SIM = {
  perMin: { '처음 하는 손': 18, '아이 손': 24, '익숙한 손': 34 },      // 둘 다 무엇을 할지 알 때 1분에 뽑는 수(목표가 아니라 꼭대기. 사람은 그 반쯤으로 어림해 par를 정했다)
  firstDoll: 2.5, fight: { dolls: 0, slips: 20 },                    // 첫 인형까지(초). 한 사람이 늘 당기기만 하면 1분에 0개, 놓치기만 20번
};

if (typeof module !== 'undefined') module.exports = { KEY, TITLE, TAG, HOW, RULES, RIG, SPOTS, ROUND_T, ROUND_T3, GOLD_LEFT, GOLD_PT, HIPPO_PT, REST_T, PAIRS3, clawAt, newRig, tugRope, stepRig, goalFor, pullHint, BOOTHS, KINDS, newPlush, MEDALS, LINE, HINT, BTN, CRY, PLOP, YAY, NOPE, END, PULLERS, plushG, clawG, ropeG, BOOTH_BG, arrowG, DARK_G, eyesG, PULLEYS, BASKETS, BOX_ART, ICON_ART, BOX, SIM };
