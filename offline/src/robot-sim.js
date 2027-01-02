// 로봇 곧이곧대로: 셈. 그림도 화면도 모른다. 노드에서 그대로 돌아 봇이 잰다(test/robot-sim.cjs).
// DOM, core.js, Math.random을 쓰지 않는다. 우리 반은 cast.js의 CAST를 본다. 바깥 이름은 모두 RB_나 rb로 시작한다.
// 부스 번호는 0~11(설계 문서의 1~12번). 씨앗이 같으면 늘 같은 줄이 온다.

const RB_IF = {
  any: { w: '누구든', x: '아무도' },
  ha: { w: '모자 쓴', x: '모자 안 쓴' },
  gl: { w: '안경 쓴', x: '안경 안 쓴' },
  ta: { w: '키 큰', x: '키 안 큰' },
  st: { w: '별 옷', x: '별 옷 아닌' },
  do: { w: '물방울 옷', x: '물방울 옷 아닌' },
  um: { w: '우산 든', x: '우산 없는' },
  tt: { w: '떡볶이 든', x: '떡볶이 없는' },
  bu: { w: '붕어빵 든', x: '붕어빵 없는' },
  no: { w: '코 눌리면', x: '코 안 눌리면' },
  c3: { w: '손가락 셋이면', x: '셋 아니면' },
  sa: { w: '앞사람과 같은 옷', x: '앞사람과 다른 옷' }
};
const RB_DO = {
  hi: { w: '인사한다' }, op: { w: '문을 연다' }, sl: { w: '문을 닫는다' }, wa: { w: '물을 쏜다' }, ca: { w: '사탕을 준다' },
  ba: { w: '풍선을 준다' }, ph: { w: '사진을 찍는다' }, bo: { w: '왁! 놀래킨다' }, hu: { w: '안아 준다' }, co: { w: '우비를 씌운다' },
  sp: { w: '감는다' }, sc: { w: '한 국자 담는다' }, gi: { w: '내민다' }, be: { w: '종을 친다' }, pl: { w: '손가락 하나 편다' },
  ze: { w: '주먹 쥔다' }, bx: { w: '★묶음' }
};
const RB_REP = { 2: { w: '두 번' }, 3: { w: '세 번' }, fu: { w: '찰 때까지' } };
const RB_HEAD = { al: '늘', if: '만약', ei: '아니고 만약', el: '아니면' };

// 부스 줄 하나의 꼴. h 처음 머리, heads 바꿀 수 있는 머리들, two 조건을 둘까지 잇나, rep 몇 번 칸이 있나
const rbR = (h, heads, o) => ({ h, heads, two: !!(o && o.two), rep: !!(o && o.rep) });
// 본보기 명령의 한 줄: rbW(머리, 조건, 행동, { n, j, d, m, r })
const rbW = (h, c, a, o) => ({ h, c: c || null, n: !!(o && o.n), j: (o && o.j) || null, d: (o && o.d) || null, m: !!(o && o.m), a: a || null, r: (o && o.r) || null });
const rbP = (rows, box) => ({ rows, box: box || [null, null, null] });
const RB_BOOTHS = [
  {   // 1
    name: '어서 오세요', who: 7, ask: '먼저 인사, 그다음 문. 순서는 정확하게.',
    rows: [rbR('al', ['al']), rbR('al', ['al'])], iff: [], dos: ['hi', 'op', 'sl'], reps: [], neg: false, box: 0, pre: null,
    ans: rbP([rbW('al', 0, 'hi'), rbW('al', 0, 'op')]), hint: '문부터 열면 문에다 인사하게 돼.', hand: null,
    win: '두 가지를 순서대로. 정확하다.', nose: false, miss: 0, lines: 16, show: false, sky: 0
  },
  {   // 2
    name: '물총 놀이', who: 5, ask: '안경 쓴 애는 빼고 다 쏴 줘! 신난다!',
    rows: [rbR('if', ['if'])], iff: ['gl', 'ha', 'any'], dos: ['wa', 'hi'], reps: [], neg: true, box: 0, pre: null,
    ans: rbP([rbW('if', 'gl', 'wa', { n: true })]), hint: '안경을 끼우고 「반대」를 눌러 봐! 안경 안 쓴 애가 돼!', hand: null,
    win: '안경만 뽀송! 신난다!', nose: false, miss: 0, lines: 16, show: false, sky: 0
  },
  {   // 3
    name: '매운 입 식히기', who: 13, ask: '떡볶이 든 애는 매워. 물을 쏴 줘. 나머지는 사탕.',
    rows: [rbR('if', ['if']), rbR('el', ['el'])], iff: ['ha', 'tt', 'bu'], dos: ['wa', 'ca'], reps: [], neg: false, box: 0, pre: null,
    ans: rbP([rbW('if', 'tt', 'wa'), rbW('el', 0, 'ca')]), hint: '위에는 매운 애, 아래에는 나머지.', hand: null,
    win: '나도 떡볶이 들고 줄 설걸.', nose: false, miss: 0, lines: 16, show: false, sky: 0
  },
  {   // 4
    name: '하나씩만', who: 15, ask: '안경은 사진. 아니고 키가 크면 풍선. 남은 애는 사탕. 하나씩만.',
    rows: [rbR('if', ['if', 'ei', 'el']), rbR('if', ['if', 'ei', 'el']), rbR('if', ['if', 'ei', 'el'])], iff: ['gl', 'ta', 'ha', 'any'], dos: ['ph', 'ba', 'ca'], reps: [], neg: false, box: 0, pre: null,
    ans: rbP([rbW('if', 'gl', 'ph'), rbW('ei', 'ta', 'ba'), rbW('el', 0, 'ca')]), hint: '만약이 셋이면 셋 다 물어봐. 머리를 눌러 바꿔 봐.', hand: null,
    win: '하나씩. 봐, 안 싸우잖아.', nose: false, miss: 0, lines: 16, show: false, sky: 0
  },
  {   // 5
    name: '...보면 알아', who: 4, ask: '...보면 알아.',
    rows: [rbR('if', ['if'], { two: true }), rbR('el', ['el'])], iff: ['st', 'ta', 'ha', 'do'], dos: ['ba', 'ca'], reps: [], neg: true, box: 0, pre: null,
    ans: rbP([rbW('if', 'st', 'ba', { d: 'ta', m: true, j: 'an' }), rbW('el', 0, 'ca')]), hint: '...별. ...그리고 키.', hand: null,
    win: '...맞아.', nose: false, miss: 0, lines: 16, show: true, sky: 1
  },
  {   // 6
    name: '귀신의 집', who: 9, ask: '왁! 놀래켜 줘. 근데 덜덜 떠는 애는 안아 줘. 로봇은 그걸 못 봐. 네가 코를 눌러!',
    rows: [rbR('if', ['if']), rbR('el', ['el'])], iff: ['no', 'any', 'ha'], dos: ['bo', 'hu'], reps: [], neg: false, box: 0, pre: null,
    ans: rbP([rbW('if', 'no', 'hu'), rbW('el', 0, 'bo')]), hint: '코가 눌리면 뭘 할지 적어 줘야지!', hand: '떨면서 온다! 맨 앞에 왔을 때 코!',
    win: '나 세 번 들어갔어! 네 번!', nose: true, miss: 2, lines: 12, show: false, sky: 1
  },
  {   // 7
    name: '비 온다', who: 12, ask: '구름이 왔네. 우산도 모자도 없는 애만 우비를 씌워 줘. 나머지는 인사.',
    rows: [rbR('if', ['if'], { two: true }), rbR('el', ['el'])], iff: ['um', 'ha', 'ta'], dos: ['co', 'hi'], reps: [], neg: true, box: 0,
    pre: rbP([rbW('if', 'um', 'co', { d: 'ha', j: 'an' }), rbW('el', 0, 'hi')]),   // 누가 잘못 짜 놓았다
    ans: rbP([rbW('if', 'um', 'co', { n: true, d: 'ha', m: true, j: 'an' }), rbW('el', 0, 'hi')]), hint: '우산이 있는 애한테 씌우고 있어. 「반대」를 눌러 봐.', hand: null,
    win: '구름도 비켜 갔다.', nose: false, miss: 0, lines: 16, show: false, sky: 1
  },
  {   // 8
    name: '솜사탕', who: 11, ask: '큰 애는 세 번, 작은 애는 두 번 감고, 내밀어. 한 입은 내 거.',
    rows: [rbR('if', ['if', 'el', 'al'], { rep: true }), rbR('el', ['if', 'el', 'al'], { rep: true }), rbR('al', ['if', 'el', 'al'], { rep: true })], iff: ['ta', 'ha'], dos: ['sp', 'gi'], reps: ['2', '3'], neg: false, box: 0, pre: null,
    ans: rbP([rbW('if', 'ta', 'sp', { r: '3' }), rbW('el', 0, 'sp', { r: '2' }), rbW('al', 0, 'gi')]), hint: '감는 횟수는 다르고, 내미는 건 똑같아.', hand: null,
    win: '한 입만. 진짜 한 입만.', nose: false, miss: 0, lines: 16, show: false, sky: 1
  },
  {   // 9
    name: '떡볶이 컵', who: 8, ask: '컵이 다 달라. 꽉 차면 멈추고 내밀어. 붕어빵 든 애는 배불러. 한 국자만.',
    rows: [rbR('if', ['if', 'ei', 'el', 'al'], { rep: true }), rbR('if', ['if', 'ei', 'el', 'al'], { rep: true }), rbR('al', ['if', 'ei', 'el', 'al'], { rep: true })], iff: ['bu', 'ta', 'any'], dos: ['sc', 'gi'], reps: ['2', '3', 'fu'], neg: false, box: 0, pre: null,
    ans: rbP([rbW('if', 'bu', 'sc'), rbW('el', 0, 'sc', { r: 'fu' }), rbW('al', 0, 'gi')]), hint: '몇 번인지는 컵만 알아. 찰 때까지.', hand: null,
    win: '안 넘쳤어. 열여섯 컵 다 봤어.', nose: false, miss: 0, lines: 16, show: false, sky: 2
  },
  {   // 10
    name: '세 번째 손님', who: 14, ask: '세 번째마다 종을 쳐! 하하! 나머지는 사탕. 로봇은 손가락으로 세.',
    rows: [rbR('al', ['if', 'el', 'al']), rbR('if', ['if', 'el', 'al']), rbR('el', ['if', 'el', 'al']), rbR('if', ['if', 'el', 'al'])], iff: ['c3', 'ha'], dos: ['pl', 'ze', 'be', 'ca'], reps: [], neg: false, box: 0, pre: null,
    ans: rbP([rbW('al', 0, 'pl'), rbW('if', 'c3', 'be'), rbW('el', 0, 'ca'), rbW('if', 'c3', 'ze')]), hint: '종 치고 나서 주먹을 쥐어야 다시 하나부터 세지!', hand: null,
    win: '땡! 하하! 땡! 하하하!', nose: false, miss: 0, lines: 14, show: false, sky: 2
  },
  {   // 11
    name: '짝꿍 사진', who: 10, ask: '앞사람이랑 같은 옷이면 이리 와, 사진. 아니고 모자면 풍선. 남으면 사탕.',
    rows: [rbR('if', ['if', 'ei', 'el']), rbR('if', ['if', 'ei', 'el']), rbR('el', ['if', 'ei', 'el'])], iff: ['sa', 'ha', 'st', 'any'], dos: ['ph', 'ba', 'ca'], reps: [], neg: false, box: 0, pre: null,
    ans: rbP([rbW('if', 'sa', 'ph'), rbW('ei', 'ha', 'ba'), rbW('el', 0, 'ca')]), hint: '만약이 둘이면 사진도 찍고 풍선도 받아 가.', hand: null,
    win: '같은 옷끼리 친해졌다. 이리 와.', nose: false, miss: 0, lines: 14, show: false, sky: 2
  },
  {   // 12
    name: '마지막 줄', who: 0, ask: '인사, 사탕, 풍선이 한 묶음!!! 별 옷은 두 묶음!!! 떠는 애는 먼저 안아 줘!!!',
    rows: [rbR('if', ['if', 'ei', 'el'], { rep: true }), rbR('if', ['if', 'ei', 'el'], { rep: true }), rbR('el', ['if', 'ei', 'el'], { rep: true }), rbR('if', ['if', 'ei', 'el'], { rep: true })], iff: ['no', 'st', 'ha'], dos: ['hu', 'hi', 'ca', 'ba', 'bx'], reps: ['2', '3'], neg: false, box: 3, pre: null,
    ans: rbP([rbW('if', 'no', 'hu'), rbW('if', 'st', 'bx', { r: '2' }), rbW('el', 0, 'bx'), rbW()], ['hi', 'ca', 'ba']), hint: '안아 주는 건 따로!!! 별 옷은 묶음 두 번!!!', hand: '떨면 코!!!',
    win: '줄이 있길래 섰다.', nose: true, miss: 2, lines: 12, show: false, sky: 2
  }
];
RB_BOOTHS.forEach(b => { b.par = rbSize(b.ans); });

// 난리 수첩. 차례가 곧 기록의 비트다
const RB_OOPS = [
  { id: 'blank', name: '멀뚱멀뚱', tip: '아무것도 안 적으면?' },
  { id: 'door', name: '문한테 인사', tip: '순서를 바꾸면?' },
  { id: 'flood', name: '물난리', tip: '누구든 쏘면?' },
  { id: 'both', name: '두 손 가득', tip: '만약, 만약' },
  { id: 'what', name: '뭐가 아니면?', tip: '첫 줄이 아니면이면?' },
  { id: 'spill', name: '국물 폭포', tip: '컵보다 많이 담으면?' },
  { id: 'stick', name: '막대기 장사', tip: '빈손으로 내밀면?' },
  { id: 'hand', name: '손가락 부족', tip: '세기만 하고 안 접으면?' },
  { id: 'hug', name: '껴안기 대회', tip: '무조건 안아 주면?' },
  { id: 'scare', name: '눈물의 귀신', tip: '떠는 애한테 왁!' },
  { id: 'loop', name: '끝없는 상자', tip: '상자 속에 그 상자' },
  { id: 'coat', name: '우산 위 우비', tip: '이미 안 젖는데?' }
];
// 비밀 명령 세 단계. 명령 꼴은 rows에 적힌 대로(쉬움·보통·매움)
const RB_SECRET = [
  { name: '쉬움', rows: [rbR('if', ['if']), rbR('el', ['el'])], iff: ['ha', 'gl', 'ta', 'st', 'do', 'um', 'tt', 'bu'], dos: ['wa', 'ca', 'ba', 'ph'], neg: false, calls: 8 },
  { name: '보통', rows: [rbR('if', ['if']), rbR('ei', ['ei']), rbR('el', ['el'])], iff: ['ha', 'gl', 'ta', 'st', 'do', 'um', 'tt', 'bu'], dos: ['wa', 'ca', 'ba', 'ph'], neg: false, calls: 9 },
  { name: '매움', rows: [rbR('if', ['if'], { two: true }), rbR('el', ['el'])], iff: ['ha', 'gl', 'ta', 'st', 'do', 'um', 'tt', 'bu'], dos: ['wa', 'ca', 'ba', 'ph'], neg: true, calls: 10 }
];

function rbRnd(a) {   // 씨앗 난수(germ-sim과 같은 꼴)
  a = (a * 2654435761) >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const rbShuffle = (L, r) => { L = L.slice(); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
// 받침에 따라 조사를 고른다. k는 '은는' '이가' '을를'
const rbJo = (w, k) => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return k[c >= 0 && c < 11172 && c % 28 > 0 ? 0 : 1]; };
const rbKo = k => ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'][k] || String(k);

// ---- 누가 무엇을 받아야 하나
function rbWant(booth, g, i, prev) {
  const c = CAST[g.id], pc = prev ? CAST[prev.id] : null;
  switch (booth) {
    case 0: return ['hi', 'op'];
    case 1: return c.ac !== 0 ? ['wa'] : [];
    case 2: return [c.sn === 0 ? 'wa' : 'ca'];
    case 3: return [c.ac === 0 ? 'ph' : c.ta === 0 ? 'ba' : 'ca'];
    case 4: return [c.cl === 2 && c.ta === 1 ? 'ba' : 'ca'];
    case 5: return [g.scared ? 'hu' : 'bo'];
    case 6: return [c.it !== 1 && c.ac !== 1 ? 'co' : 'hi'];
    case 7: return c.ta === 0 ? ['sp', 'sp', 'sp', 'gi'] : ['sp', 'sp', 'gi'];
    case 8: { if (c.sn === 1) return ['sc', 'gi']; const w = []; for (let k = 0; k < (g.cup | 0); k++) w.push('sc'); w.push('gi'); return w; }
    case 9: return [(i + 1) % 3 === 0 ? 'be' : 'ca'];
    case 10: return [pc && pc.cl === c.cl ? 'ph' : c.ac === 1 ? 'ba' : 'ca'];
    case 11: { const b = c.cl === 2 ? ['hi', 'ca', 'ba', 'hi', 'ca', 'ba'] : ['hi', 'ca', 'ba']; return g.scared ? ['hu', ...b] : b; }
  }
  return [];
}
function rbMem() { return { n: 0, prev: null, k: 0 }; }   // k는 몇 번째 손님인가(10번이 쓴다). 화면은 rbMem()으로 만든 것을 그대로 넘기면 된다

// ---- 한 손님
const RB_SEEN = {   // 까닭 글에 쓰는 토막
  got: { hi: '인사를 받았다', op: '문이 열렸다', sl: '문에 코를 부딪혔다', wa: '물을 맞았다', ca: '사탕을 받았다', ba: '풍선을 받았다', ph: '사진을 찍혔다', bo: '왁! 하고 놀랐다', hu: '안겼다', co: '우비를 썼다', sp: '솜사탕이 감겼다', sc: '국자로 담겼다', gi: '빈손을 받았다', be: '종소리를 들었다' },
  need: { hi: '인사', op: '문 열기', sl: '문 닫기', wa: '물', ca: '사탕', ba: '풍선', ph: '사진', bo: '놀래키기', hu: '포옹', co: '우비', sp: '솜사탕 감기', sc: '국자', gi: '건네기', be: '종소리' },
  gotG: { gi: '내민 것을 받았다' }
};
function rbSee(key, c, scared) {   // 그 손님이 실제로 그런 것을 말하는 토막
  switch (key) {
    case 'ha': return c.ac === 1 ? '모자를 썼다' : '모자를 안 썼다';
    case 'gl': return c.ac === 0 ? '안경을 썼다' : '안경을 안 썼다';
    case 'ta': return c.ta === 0 ? '키가 크다' : '키가 작다';
    case 'st': return c.cl === 2 ? '별 옷을 입었다' : '별 옷이 아니다';
    case 'do': return c.cl === 1 ? '물방울 옷을 입었다' : '물방울 옷이 아니다';
    case 'um': return c.it === 1 ? '우산을 들었다' : '우산이 없다';
    case 'tt': return c.sn === 0 ? '떡볶이를 들었다' : '떡볶이를 안 들었다';
    case 'bu': return c.sn === 1 ? '붕어빵을 들었다' : '붕어빵을 안 들었다';
    case 'no': return scared ? '덜덜 떨고 있었다' : '떨지 않았다';
    case 'sa': return '앞사람과 같은 옷이다';
    case 'c3': return '세 번째 손님이다';
  }
  return null;
}
// 부스마다 그 손님의 갈림길이 된 특징(까닭 글에 쓴다)
function rbKey(booth, g, pc, want) {
  const c = CAST[g.id];
  switch (booth) {
    case 1: return 'gl'; case 2: return 'tt'; case 3: return c.ac === 0 ? 'gl' : 'ta';
    case 4: return c.cl !== 2 ? 'st' : 'ta'; case 5: return 'no';
    case 6: return c.it === 1 ? 'um' : c.ac === 1 ? 'ha' : 'um';
    case 7: return 'ta'; case 8: return 'bu';
    case 9: return want.indexOf('be') >= 0 ? 'c3' : null;
    case 10: return pc && pc.cl === c.cl ? 'sa' : 'ha';
    case 11: return g.scared ? 'no' : 'st';
  }
  return null;
}
const rbCnt = L => { const m = {}; for (const a of L) m[a] = (m[a] || 0) + 1; return m; };
function rbWhy(booth, g, pc, F, S, W, loopRow) {
  if (loopRow !== null) return { kind: 'extra', row: loopRow, c: null, got: 'bx', need: null };
  const key = rbKey(booth, g, pc, W);
  if (F.length === W.length && F.slice().sort().join() === W.slice().sort().join()) {
    let j = 0; while (F[j] === W[j]) j++;
    return { kind: 'order', row: S[j], c: null, got: F[j], need: W[j] };
  }
  const cg = rbCnt(F), cw = rbCnt(W), extra = [], miss = [];
  for (const a in cg) for (let k = (cw[a] || 0); k < cg[a]; k++) extra.push(a);
  for (const a in cw) for (let k = (cg[a] || 0); k < cw[a]; k++) miss.push(a);
  const lastRow = a => { for (let j = F.length - 1; j >= 0; j--) if (F[j] === a) return S[j]; return -1; };
  if (Object.keys(cg).sort().join() === Object.keys(cw).sort().join()) {
    const a = Object.keys(cw).sort().find(x => cg[x] !== cw[x]);
    return { kind: 'count', row: cg[a] > cw[a] ? lastRow(a) : -1, c: key, got: a, need: a, gn: cg[a], nn: cw[a] };
  }
  if (extra.length && miss.length) return { kind: 'wrong', row: lastRow(extra[0]), c: key, got: extra[0], need: miss[0] };
  if (extra.length) return { kind: 'extra', row: lastRow(extra[0]), c: key, got: extra[0], need: null };
  return { kind: 'miss', row: -1, c: key, got: null, need: miss[0] };
}
// 손님 한 명. mem을 고쳐 쓰고 결과를 돌려준다. booth가 없으면(비밀 명령) 줄 제한 없이 본다
function rbServe(P, g, mem, nose, booth) {
  const B = RB_BOOTHS[booth], c = CAST[g.id], pc = mem.prev ? CAST[mem.prev.id] : null, k = mem.k | 0, cup = g.cup | 0;
  const W = B ? rbWant(booth, g, k, mem.prev) : [];
  const rows = (P && P.rows) || [], nr = B ? B.rows.length : rows.length, box = (P && P.box) || [];
  const acts = [], src = [], trace = [], oops = [];
  let n = mem.n | 0, chain = null, filled = 0, spun = 0, boxes = 0, loop = false, loopRow = null, spill = false, what = false, stick = false, hand = false, row = 0;
  const cv = key => {
    switch (key) {
      case 'any': return true; case 'ha': return c.ac === 1; case 'gl': return c.ac === 0; case 'ta': return c.ta === 0;
      case 'st': return c.cl === 2; case 'do': return c.cl === 1; case 'um': return c.it === 1; case 'tt': return c.sn === 0;
      case 'bu': return c.sn === 1; case 'no': return !!nose; case 'c3': return n === 3; case 'sa': return !!pc && pc.cl === c.cl;
    }
    return false;
  };
  const doAct = (a, tr) => {
    if (a === 'bx') {
      tr.push('bx');
      if (++boxes > 50) { loop = true; loopRow = row; return; }
      for (const s of box) { if (loop) return; if (RB_DO[s]) doAct(s, tr); }
      return;
    }
    tr.push(a); acts.push(a); src.push(row);
    if (a === 'pl') { n = Math.min(n + 1, 9); if (n > 5) hand = true; }
    else if (a === 'ze') n = 0;
    else if (a === 'sc') { filled++; if (cup > 0 && filled > cup) spill = true; }
    else if (a === 'sp') spun++;
    else if (a === 'gi' && spun === 0) stick = true;
  };
  const ng = !B || B.neg;
  for (let i = 0; i < nr; i++) {
    const r = rows[i], t = { row: i, hit: null, c: null, d: null, acts: [], n };
    trace.push(t); row = i;
    if (!r) continue;
    const h = RB_HEAD[r.h] ? r.h : 'al', a = RB_DO[r.a] ? r.a : null, ck = RB_IF[r.c] ? r.c : null, needC = h === 'if' || h === 'ei';
    if (!a || (needC && !ck)) continue;   // 반만 찬 줄은 없는 줄. 사슬은 그대로
    const test = () => {
      let v = cv(ck); if (ng && r.n) v = !v; t.c = v;
      const dk = (!B || B.rows[i].two) && RB_IF[r.d] ? r.d : null;
      if (dk) { let w = cv(dk); if (ng && r.m) w = !w; t.d = w; v = r.j === 'or' ? v || w : v && w; }
      return v;
    };
    let hit;
    if (h === 'al') { hit = true; chain = null; }
    else if (h === 'if') { hit = test(); chain = { done: hit }; }
    else if (!chain) { hit = false; what = true; }
    else if (h === 'ei') { if (chain.done) hit = false; else { hit = test(); if (hit) chain.done = true; } }
    else { hit = !chain.done; chain = null; }
    t.hit = hit;
    if (hit) {
      const rv = B && !B.rows[i].rep ? null : r.r;
      const times = rv === 'fu' ? Math.max(0, cup - filled) : rv === '2' || rv === 2 ? 2 : rv === '3' || rv === 3 ? 3 : 1;
      for (let q = 0; q < times && !loop; q++) doAct(a, t.acts);
    }
    t.n = n;
  }
  mem.n = n; mem.prev = g; mem.k = k + 1;
  const F = [], S = [];
  acts.forEach((a, j) => { if (a !== 'pl' && a !== 'ze') { F.push(a); S.push(src[j]); } });
  const ok = !loop && F.length === W.length && F.every((a, j) => a === W[j]);
  if (B) {
    const has = a => acts.indexOf(a) >= 0;
    if (booth === 0 && (has('sl') || (has('op') && has('hi') && acts.indexOf('hi') > acts.indexOf('op')))) oops.push('door');
    if ((booth === 3 || booth === 10) && ['ph', 'ba', 'ca'].filter(has).length >= 2) oops.push('both');
    if (what) oops.push('what');
    if (booth === 8 && spill) oops.push('spill');
    if (booth === 7 && stick) oops.push('stick');
    if (booth === 9 && hand) oops.push('hand');
    if (g.scared && has('bo')) oops.push('scare');
    if (loop) oops.push('loop');
    if (booth === 6 && c.it === 1 && has('co')) oops.push('coat');
  }
  return { acts, trace, want: W, ok, full: Math.min(filled, cup), spill, loop, why: ok ? null : rbWhy(booth, g, pc, F, S, W, loop ? loopRow : null), oops };
}

// ---- 까닭 한 줄. 조사(은/는, 이/가, 을/를)를 맞춘다
function rbWhyText(booth, g, why) {
  if (!why) return '';
  const c = CAST[g.id], nm = c.name, n = nm + rbJo(nm, '은는'), seen = why.c ? rbSee(why.c, c, g.scared) : null;
  const G = why.got && RB_SEEN.got[why.got], N = why.need ? RB_SEEN.need[why.need] : '';
  const Np = k => RB_SEEN.need[k];
  if (booth === 4) {   // 5번(...보면 알아)은 규칙을 알아내는 부스라 까닭에 손님의 특징을 말하지 않는다. 바란 것과 받은 것만
    const nd = why.need || rbWant(booth, g, 0, null)[0], wn = Np(nd), want = `${n} ${wn}${rbJo(wn, '을를')} 바랐다.`, gn = why.got ? Np(why.got) : '';
    if (why.kind === 'miss') return `${want} 그런데 아무것도 받지 못했다.`;
    if (why.kind === 'extra') return `${want} 그런데 ${gn}도 받았다.`;
    if (why.kind === 'count') return `${want} 그런데 ${gn}${rbJo(gn, '을를')} ${rbKo(why.gn)} 번 받았다.`;
    return `${want} 그런데 ${gn}${rbJo(gn, '을를')} 받았다.`;
  }
  switch (why.kind) {
    case 'extra':
      if (why.got === 'bx') return '상자 속에 상자를 넣었더니 로봇이 빙빙 돌다 연기가 났다.';
      return seen ? `${n} ${seen}. 그런데 ${G}.` : `${n} ${G}. 그럴 까닭이 없었다.`;
    case 'wrong':
      return seen ? `${n} ${seen}. ${N}${rbJo(N, '이가')} 필요한데 ${G}.` : `${n} ${N}${rbJo(N, '이가')} 필요한데 ${G}.`;
    case 'miss':
      return seen ? `${n} ${seen}. ${N}${rbJo(N, '이가')} 빠졌다.` : `${n} ${N}${rbJo(N, '이가')} 빠졌다.`;
    case 'order':
      return `${n} ${Np(why.need)}부터여야 했다. 그런데 ${Np(why.got)}부터였다.`;
    case 'count': {
      if (why.got === 'sc') {
        if (booth === 8 && c.sn === 1) return `${nm}의 컵은 한 국자면 된다. 그런데 국자를 ${rbKo(why.gn)} 번 떴다.`;
        if (booth === 8) return `${nm}의 컵은 ${rbKo(g.cup)} 칸이다. 그런데 국자를 ${rbKo(why.gn)} 번 떴다${why.gn > g.cup ? '. 넘쳤다' : ''}.`;
      }
      const ac = Np(why.need);
      return `${n} ${seen ? seen + '. ' : ''}${ac}${rbJo(ac, '이가')} ${rbKo(why.nn)} 번이어야 하는데 ${rbKo(why.gn)} 번이었다.`;
    }
  }
  return '';
}

// ---- 줄
function rbLine(booth, seed, practice) {
  const B = RB_BOOTHS[booth], num = practice ? (B.show ? 7 : 5) : B.lines;
  for (let t = 0; ; t++) {
    const r = rbRnd(seed * 9973 + booth * 131 + t * 7 + (practice ? 1 : 2)), L = rbShuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], r).slice(0, num).map(id => ({ id, scared: false, cup: 0 }));
    if (booth === 5 || booth === 11) {
      const many = practice ? 1 + (r() < 0.5 ? 1 : 0) : booth === 5 ? 4 : 3;
      rbShuffle(L.map((_, i) => i), r).slice(0, many).forEach(i => { L[i].scared = true; });
    }
    if (booth === 8) {
      let sizes = practice ? L.map(() => 2 + Math.floor(r() * 3)) : [2, 2, 2, 3, 3, 3, 4, 4, 4];
      if (!practice) while (sizes.length < num) sizes.push(2 + Math.floor(r() * 3));
      rbShuffle(sizes, r).forEach((s, i) => { L[i].cup = s; });
    }
    const C = L.map(g => CAST[g.id]), sa = (i) => i > 0 && C[i].cl === C[i - 1].cl, has = f => L.some((g, i) => f(C[i], g, i));
    let ok = true;
    if (!practice) {
      if (booth === 10) ok = L.filter((g, i) => sa(i)).length >= 5 && L.filter((g, i) => sa(i) && C[i].ac === 1).length >= 2 && L.filter((g, i) => !sa(i) && C[i].ac === 1).length >= 2 && L.filter((g, i) => !sa(i) && C[i].ac !== 1).length >= 2;
      else if (booth === 11) ok = has((c, g) => g.scared && c.cl === 2);
      else if (booth === 8) ok = [2, 3, 4].every(s => L.filter(g => g.cup === s).length >= 3);
    } else {
      switch (booth) {
        case 1: ok = has(c => c.ac === 0) && has(c => c.ac !== 0); break;
        case 2: ok = has(c => c.sn === 0) && has(c => c.sn !== 0); break;
        case 3: ok = has(c => c.ac === 0 && c.ta === 0) && has(c => c.ac !== 0 && c.ta === 0) && has(c => c.ac !== 0 && c.ta !== 0); break;
        case 4: ok = [[2, 1], [2, 0], [0, 0], [0, 1]].every(p => has(c => (c.cl === 2) === (p[0] === 2) && c.ta === p[1])); break;
        case 6: ok = has(c => c.it !== 1 && c.ac !== 1) && has(c => c.it === 1) && has(c => c.it !== 1 && c.ac === 1); break;
        case 7: ok = has(c => c.ta === 0) && has(c => c.ta === 1); break;
        case 8: ok = has(c => c.sn === 1) && has(c => c.sn !== 1); break;
        case 10: ok = has((c, g, i) => sa(i) && c.ac === 1) && has((c, g, i) => !sa(i) && c.ac === 1) && has((c, g, i) => !sa(i) && c.ac !== 1); break;
        case 11: ok = has((c, g) => g.scared) && has((c, g) => !g.scared && c.cl === 2) && has((c, g) => !g.scared && c.cl !== 2); break;
      }
    }
    if (ok || t > 600) return L;
  }
}

// ---- 한 줄을 다 돌려 본다. noseFn(손님, i)→참거짓: 코를 눌렀나
function rbRun(booth, P, seed, noseFn) {
  const B = RB_BOOTHS[booth], L = rbLine(booth, seed, false), mem = rbMem(), out = [], seen = {};
  let wrong = 0, flood = 0, hug = 0, used = false;
  L.forEach((g, i) => {
    const o = rbServe(P, g, mem, noseFn ? !!noseFn(g, i) : false, booth);
    out.push(o);
    if (!o.ok) wrong++;
    if (o.trace.some(t => t.hit !== null)) used = true;
    for (const x of o.oops) seen[x] = 1;
    if ((booth === 1 || booth === 2) && o.acts.indexOf('wa') >= 0 && o.want.indexOf('wa') < 0) { if (++flood >= 3) seen.flood = 1; } else flood = 0;
    if (booth === 5 && !g.scared && o.acts.indexOf('hu') >= 0 && ++hug >= 3) seen.hug = 1;
  });
  if (!used) seen.blank = 1;
  return { ok: wrong <= B.miss, wrong, out, oops: RB_OOPS.map(x => x.id).filter(x => seen[x]) };
}
// 코를 늘 맞게 누르면 어느 줄이든 통하는 명령인가
function rbRight(booth, P) {
  for (let s = 1; s <= 8; s++) if (!rbRun(booth, P, s, g => g.scared).ok) return false;
  return true;
}
// 조각 수: 조건 + 행동 + 몇 번 + 묶음 안. 뒤집기와 잇는 말은 조각이 아니다
function rbSize(P) {
  let k = 0;
  for (const r of (P && P.rows) || []) {
    if (!r) continue;
    const need = r.h === 'if' || r.h === 'ei';
    if (need && RB_IF[r.c]) k++;
    if (need && RB_IF[r.d]) k++;
    if (RB_DO[r.a]) k++;
    if (r.r) k++;
  }
  for (const s of (P && P.box) || []) if (RB_DO[s]) k++;
  return k;
}
// 모든 CAST 번호에 대해(맨 처음 손님으로) 한 일을 본다
const rbActs = (P, id) => rbServe(P, { id, scared: false, cup: 0 }, rbMem(), false, -1).acts.join();
function rbSame(P, Q) {
  for (let id = 0; id < 16; id++) if (rbActs(P, id) !== rbActs(Q, id)) return id;
  return -1;
}
function rbDull(P) {
  const a = rbActs(P, 0);
  for (let id = 1; id < 16; id++) if (rbActs(P, id) !== a) return false;
  return true;
}
// 비밀 명령 문제. 가지마다 셋 이상이 걸리고 어느 조건을 빼도 결과가 달라진다
function rbSecret(level, seed) {
  const S = RB_SECRET[level], r = rbRnd(seed * 131 + level * 7 + 11), pick = L => L[Math.floor(r() * L.length)];
  const cut = (P, i, slot) => { const Q = JSON.parse(JSON.stringify(P)); Q.rows[i][slot] = null; if (slot === 'c' && Q.rows[i].d) { Q.rows[i].c = Q.rows[i].d; Q.rows[i].n = Q.rows[i].m; Q.rows[i].d = null; Q.rows[i].j = null; } return Q; };
  for (let t = 0; t < 2000; t++) {
    const A = pick(S.iff), Bc = pick(S.iff), x = pick(S.dos), y = pick(S.dos), z = pick(S.dos);
    let P;
    if (level === 0) P = rbP([rbW('if', A, x), rbW('el', 0, y)]);
    else if (level === 1) P = rbP([rbW('if', A, x), rbW('ei', Bc, y), rbW('el', 0, z)]);
    else P = rbP([rbW('if', A, x, { n: r() < 0.5, d: Bc, m: r() < 0.5, j: r() < 0.5 ? 'an' : 'or' }), rbW('el', 0, y)]);
    if (A === Bc && level > 0) continue;
    if (level === 0 && x === y) continue;
    if (level === 1 && (x === y || y === z)) continue;
    if (level === 2 && x === y) continue;
    const hits = [0, 0, 0];
    for (let id = 0; id < 16; id++) { const o = rbServe(P, { id, scared: false, cup: 0 }, rbMem(), false, -1); const j = o.trace.findIndex(q => q.hit); hits[j < 0 ? 0 : j]++; }
    const cnt = P.rows.map((_, i) => hits[i]);
    if (cnt.some((q, i) => q < 3 && i < P.rows.length)) continue;
    if (rbDull(P)) continue;
    let need = true;
    P.rows.forEach((row, i) => { if (row.h === 'if' || row.h === 'ei') { if (rbSame(P, cut(P, i, 'c')) < 0) need = false; if (row.d && rbSame(P, cut(P, i, 'd')) < 0) need = false; } });
    if (need) return P;
  }
  return null;
}
// 화면이 쓰는 느리기(초). 처음 네 명은 1.2초, 뒤는 0.65초까지 빨라진다. 코 부스는 내내 1.5초
function rbPace(booth, i) { return RB_BOOTHS[booth].nose ? 1.5 : i < 4 ? 1.2 : Math.max(0.65, 1.2 - (i - 3) * 0.07); }
