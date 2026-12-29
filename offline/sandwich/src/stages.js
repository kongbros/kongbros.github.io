// 단계, 메뉴 이름, 별점. 이야깃거리를 고칠 때는 이 파일만 본다.
// gap: 칸 사이(초), max: 최대 칸 수. order: 순서대로 쌓기, alt: 같은 것 연달아 금지, heat: 고추 두 칸 맞추기, melt: 부딪히면 녹음
const ST = [
  { food: '샌드위치', gap: 1.2, max: 30, v: 185, need: ['ham', 'cheese', 'lettuce', 'tomato', 'cheese', 'ham'], tip: '재료를 네 가지 다 모아요', rule: '네 가지 다 넣기' },
  { food: '햄버거', gap: 1.16, max: 25, v: 192, order: 1, need: ['patty', 'cheese', 'onion', 'pickle', 'patty', 'cheese'], tip: '위에 나온 순서대로 쌓아요', rule: '순서대로 쌓기' },
  { food: '피자', gap: 1.12, max: 24, v: 200, alt: 1, need: ['sauce', 'cheese', 'mush', 'ham', 'cheese', 'mush', 'ham'], tip: '방금 받은 재료를 또 받으면 안 돼요', rule: '연달아 안 받기' },
  { food: '떡볶이', gap: 1.1, max: 19, v: 196, heat: 1, need: ['tteok', 'odeng', 'paste', 'egg', 'tteok', 'odeng'], tip: '고추 두 칸에 딱 맞춰 도착해요', rule: '매운맛 두 칸' },
  { food: '빙수', gap: 1.06, max: 30, v: 206, melt: 1, need: ['bean', 'straw', 'mochi', 'condensed', 'straw', 'mochi'], tip: '부딪히면 얼음이 녹아요', rule: '얼음 지키기' },
  { food: '생일 케이크', gap: 1.04, max: 18, v: 206, order: 1, heat: 1, melt: 1, need: ['cream', 'straw', 'cream', 'choco', 'candle', 'candle'], tip: '순서대로, 고추 두 칸, 얼음도 지켜요', rule: '세 가지 다 지키기' },
];
const HOT = 2, HARD = .94;   // 알맞은 매운맛, 단골손님 판의 칸 사이
const MENU = [
  { good: '달리다 만든 샌드위치', poop: '샌드위치? 샌드응가!', fish: '비린내 폴폴 샌드', lack: '재료가 외출한 샌드위치', bare: '그냥 식빵' },
  { good: '층층이 아파트 버거', poop: '1층에 똥 있는 버거', fish: '고양이만 좋아하는 버거', lack: '빈집 많은 버거', bare: '그냥 빵' },
  { good: '동그라미 백 점 피자', poop: '토핑이 수상한 피자', fish: '파리 단골 피자', lack: '동그라미 빵점 피자', bare: '그냥 반죽' },
  { good: '입에서 불나 떡볶이', poop: '떡인 줄 알았지 떡볶이', fish: '코에서 불나 떡볶이', lack: '국물이 다 한 떡볶이', bare: '그냥 뜨거운 물' },
  { good: '머리가 띵 빙수', poop: '팥인 줄 알았지 빙수', fish: '바다가 상한 빙수', lack: '얼음 맛 빙수', bare: '그냥 얼음' },
  { good: '소원 두 개 케이크', poop: '초 꽂기 싫은 케이크', fish: '생일인데 다 집에 간 케이크', lack: '생일이 어제였던 케이크', bare: '그냥 빵, 생일 축하해' },
].map(m => ({ ...m, both: '손님, 도망치세요' }));
const KINDS = ['good', 'poop', 'fish', 'both', 'lack', 'bare'];
const SAY = ['(말없이 문을 닫고 나감)', '물 좀 주세요. 많이요.', '...배가 고프니까 먹을게요.', '맛있는데요?', '한 개 더 주세요!', '여기서 살래요.'];

// 쌓은 것을 살핀다. slots: 주문 칸이 찼나, next: 순서 단계에서 다음 재료, ok: 단계의 규칙을 지켰나
function look(s, stack, r) {
  const S = ST[s], ing = stack.filter(k => !JUNK.includes(k)), junk = stack.length - ing.length, slots = S.need.map(() => false); let bad = false, k = 0;
  if (S.order) for (const i of ing) { if (i === S.need[k]) slots[k++] = true; else bad = true; }
  else for (const i of ing) { const j = S.need.findIndex((n, q) => n === i && !slots[q]); if (j >= 0) slots[j] = true; }
  if (S.alt) bad = ing.some((i, j) => j && i === ing[j - 1]);
  if (s === 0) bad = new Set(ing).size < 4;
  if (S.heat && r.heat !== HOT) bad = true;
  if (S.melt && r.ice < .5) bad = true;
  const n = slots.filter(Boolean).length;
  return { ing, junk, slots, n, next: S.order ? S.need[k] : null, full: n === S.need.length, ok: !bad && ing.length > 0 };
}
function grade(s, stack, r) {
  const L = look(s, stack, r), mat = Math.floor(3 * L.n / ST[s].need.length), stars = !L.ing.length || L.junk > L.ing.length ? 0 : L.junk ? Math.min(3, mat + (L.ok ? 1 : 0)) : mat + (L.ok ? 1 : 0) + 1;
  const p = stack.includes('poop'), f = stack.includes('fish'), kind = p && f ? 'both' : p ? 'poop' : f ? 'fish' : !L.ing.length ? 'bare' : stars >= 3 ? 'good' : 'lack';
  return { ...L, mat, stars, kind, name: MENU[s][kind] };
}
// 손님의 말. 엉뚱한 것이 먼저, 그다음 어긴 규칙, 그다음 별
function words(s, G, r) {
  if (G.junk && G.ing.length) return G.kind === 'both' ? '사람 살려!' : G.kind === 'poop' ? '이거... 초콜릿 아니죠?' : '고양이한테 주세요!';
  if (G.stars >= 3 && !G.ok) { const S = ST[s]; if (S.melt && r.ice < .5) return s === 4 ? '빙수를 마셨어요.' : '크림이 다 녹았어요.'; if (S.heat && r.heat !== HOT) return r.heat > HOT ? '입에서 불이 나요!' : '하나도 안 매워요.'; if (S.order) return '순서가 좀 이상한데요?'; if (S.alt) return '똑같은 게 또 있네요?'; return '뭔가 하나 빠졌어요.'; }
  return SAY[G.stars];
}
const HINT = { good: '제대로 만들면?', poop: '길에서 뭔가 받은 것 같은데...', fish: '고양이가 따라온다', both: '최악의 요리사에게 도전!', lack: '조금만 받으면?', bare: '아무것도 안 받으면?' };
