// 범인은 이 안에: 단서로 태그를 알아내고, 태그로 용의자를 좁혀 범인을 지목한다. (선 그리기는 brick.js의 bkLine을 같이 쓴다)
// 태그 갈래: 이름, 조사할 곳, [값 이름, 단서 글들]. 단서 글은 태그를 바로 말하지 않고 짐작하게 쓴다
const CL_TAGS = {
  hc: ['머리 색', '바닥', [['검은 머리', ['김밥 김 색깔 머리카락이 떨어져 있다.', '까마귀 깃털인 줄 알았는데 머리카락이다.']], ['갈색 머리', ['초콜릿 색깔 머리카락이 떨어져 있다.', '나무 책상과 똑같은 색이라 못 볼 뻔한 머리카락.']], ['노란 머리', ['바나나 색깔 머리카락이 떨어져 있다.', '병아리 털인 줄 알았는데 머리카락이다.']], ['빨간 머리', ['딸기잼 색깔 머리카락이 떨어져 있다.', '소방차와 똑같은 색 머리카락 한 올.']]]],
  hs: ['머리 모양', '의자', [['짧은 머리', ['의자에 붙은 머리카락이 손톱만 하다.', '목격자: "머리 말리는 데 1분이면 될걸?"']], ['긴 머리', ['의자에 낀 머리카락이 팔 길이만 하다.', '목격자: "뒤에서 보니 커튼 같았어."']], ['양갈래', ['똑같은 머리끈이 두 개 떨어져 있다.', '목격자: "뛸 때 양쪽에서 뭐가 달랑거렸어."']], ['뽀글머리', ['용수철처럼 돌돌 말린 머리카락이다.', '목격자: "그림자가 꼭 브로콜리였어."']]]],
  ac: ['쓴 것', '거울', [['안경', ['거울 앞에 렌즈 닦는 천이 있다.', '목격자: "국 뚜껑을 열더니 앞이 하얘졌대."']], ['모자', ['목격자: "이마에 그늘이 져서 눈이 안 보였어."', '거울 앞에 머리 눌린 자국을 펴던 빗이 있다.']], ['안 쓴 얼굴', ['목격자: "얼굴에도 머리에도 걸친 게 없었어."', '목격자: "눈썹부터 정수리까지 훤히 다 보였어."']]]],
  cl: ['옷 무늬', '문고리', [['줄무늬 옷', ['문고리에 낀 천 조각이 횡단보도 같다.', '목격자: "얼룩말이 지나간 줄 알았어."']], ['물방울 옷', ['문고리에 낀 천에 동그라미가 가득하다.', '목격자: "무당벌레 같은 옷이었어."']], ['별무늬 옷', ['문고리에 낀 천이 꼭 밤하늘 같다.', '뾰족한 끝이 다섯 개인 무늬가 찍혀 있다.']]]],
  ta: ['키', '선반', [['큰 키', ['맨 위 선반에 손자국. 의자를 쓴 흔적은 없다.', '문틀 꼭대기에 이마를 찧은 자국이 있다.']], ['작은 키', ['낮은 선반인데도 의자를 끌어다 놓았다.', '책상 밑을 허리도 안 굽히고 지나갔다.']]]],
  it: ['소지품', '복도', [['축구공', ['복도 벽에 동그란 흙 자국이 통통통 찍혔다.', '목격자: "발로 뭘 톡톡 차면서 갔어."']], ['우산', ['해가 쨍쨍한데 복도에 물이 뚝뚝 떨어져 있다.', '바닥을 뾰족한 끝으로 콕콕 짚은 자국.']], ['책', ['책갈피가 떨어져 있다. 37쪽까지 읽었다.', '목격자: "뭘 읽으며 걷다가 기둥에 박았어."']], ['리코더', ['복도에서 "삑!" 하는 소리가 났다.', '구멍이 줄줄이 뚫린 길쭉한 그림자를 봤다.']]]],
  sn: ['간식', '쓰레기통', [['떡볶이', ['빨간 국물이 묻은 이쑤시개가 있다.', '너무 매워서 물을 세 컵이나 마신 흔적.']], ['붕어빵', ['팥이 묻은 종이봉투가 있다.', '물고기 모양인데 비린내가 안 난다.']], ['딸기우유', ['빨대가 꽂힌 분홍색 종이갑이 있다.', '분홍 콧수염을 닦은 휴지가 있다.']], ['귤', ['주황색 껍질이 꽃 모양으로 놓여 있다.', '손끝이 노래질 때까지 까먹은 흔적.']]]],
};
// 꽝 단서: [글, 꽝인 까닭]. "흔적이 없다"는 아무것도 말해 주지 않는다. 진짜 단서 글은 거꾸로 꼭 있는 흔적으로 쓴다
const CL_DUDS = {
  hc: [['바닥이 반짝반짝하다. 머리카락이 한 올도 없다.', '방금 청소한 것뿐이다. 누구든 그럴 수 있다.'], ['회색 먼지 뭉치가 굴러다닌다.', '그건 그냥 먼지다.']],
  hs: [['의자가 깨끗하다. 붙은 것이 없다.', '의자에 안 앉았을 수도 있다.'], ['의자 밑에 껌이 붙어 있다. 딱딱하다.', '작년 껌이다. 머리 모양과 상관없다.']],
  ac: [['거울에 손자국 하나 없다.', '거울을 안 봤을 수도 있다.'], ['거울에 "바보"라고 적혀 있다.', '누가 썼는지 아무도 모른다.']],
  cl: [['문고리가 멀쩡하다. 낀 천이 없다.', '옷이 안 걸린 것뿐이다. 무늬는 모른다.'], ['문고리가 조금 끈적하다.', '손은 누구나 끈적할 수 있다.']],
  ta: [['문틀이 멀쩡하다. 이마를 찧은 자국이 없다.', '키 큰 사람이 고개를 숙였을 수도 있다!'], ['맨 위 선반의 먼지가 그대로다.', '안 닿은 게 아니라 안 만진 것일 수도 있다.']],
  it: [['복도에서 아무 소리도 못 들었다고 한다.', '살금살금 걸었을 수도 있다.'], ['복도에 실내화 자국이 있다.', '모두 똑같은 실내화를 신는다.']],
  sn: [['쓰레기통이 텅 비어 있다.', '쓰레기를 집에 가져갔을 수도 있다.'], ['쓰레기통에 코 푼 휴지뿐이다.', '콧물은 간식이 아니다.']],
};
const CL_CATS = Object.keys(CL_TAGS);
// 등장인물: 이름, 쓴 것, 옷 무늬, 키, 옷 색, 표정. 머리·소지품·간식은 차례에서 정해져 누구든 넷 중 셋 이상이 다르다
const CL_CAST = [['고함찬', 1, 0, 1, '#ff9d7a', 3], ['최고봉', 2, 2, 0, '#8fc7e8', 0], ['오졸려', 0, 1, 0, '#b9c4f0', 2], ['금방가', 1, 2, 1, '#a9e07f', 1], ['조용희', 0, 0, 1, '#c9b6ea', 2], ['신나라', 1, 1, 0, '#ffd166', 1], ['도레미', 2, 0, 0, '#ffb3d1', 1], ['나또박', 0, 2, 1, '#8fd9a8', 0],
  ['왕눈이', 0, 1, 0, '#ffcf8a', 4], ['방방이', 2, 2, 1, '#ff9eb8', 1], ['이리와', 1, 0, 0, '#9fe3dc', 0], ['한입만', 2, 1, 1, '#ffe08a', 4], ['구르미', 2, 0, 1, '#bfe3f7', 2], ['배고파', 1, 1, 0, '#f0a8a8', 3], ['하하하', 0, 2, 1, '#d5e88a', 1], ['차분해', 2, 0, 0, '#c3cbd9', 0]].map((c, i) => {
  const a = i % 4, b = i >> 2; return { id: i, name: c[0], hc: a, hs: b, ac: c[1], cl: c[2], ta: c[3], it: a ^ b, sn: a ^ [0, 2, 3, 1][b], col: c[4], face: c[5] };
});
// 사건: 제목, 이야기, 범인의 한마디, 용의자 수, 흐릿한 단서 수, 거짓말이 섞인 진술(1이면 있음), 적어도 몇 번 조사해야 풀리는지, 꽝 단서 수
const CL_CASES = [
  ['사라진 푸딩', '급식 푸딩이 빈 통으로 발견됐다. 숟가락은 아직 따뜻하다.', '푸딩이 먼저 나를 불렀어.', 6, 0, 0, 2, 0],
  ['콧수염 사건', '교장 선생님 사진에 콧수염이 생겼다. 솔직히 잘 어울린다.', '빈 데가 있어서 채운 것뿐이야.', 8, 1, 0, 2, 0],
  ['빨라진 시계', '교실 시계가 10분 빨라졌다. 다들 집에 일찍 갈 뻔했다.', '10분만 일찍 집에 가고 싶었어.', 9, 2, 0, 2, 1],
  ['눈사람의 코', '눈사람 코가 없어졌다. 카레 냄새가 난다.', '당근이 남는 줄 알았지.', 9, 3, 0, 2, 1],
  ['슬리퍼 한 짝', '선생님 슬리퍼가 한 짝만 남았다. 선생님은 깡충깡충 뛰고 있다.', '한 짝은 남겨 뒀잖아.', 12, 3, 0, 3, 1],
  ['수상한 진술', '칠판지우개가 사라졌다. 본 사람이 셋인데 하나는 거짓말쟁이다.', '가루가 구름 같아서 그만.', 9, 2, 1, 2, 1],
  ['국물만 남은 떡볶이', '떡볶이에서 떡만 없어졌다. 국물은 그대로다.', '국물은 양보한 거야.', 12, 3, 0, 3, 2],
  ['도서관의 비밀', '추리 소설의 마지막 장이 없어졌다. 범인을 아무도 모른다.', '결말은 나만 알고 싶었어.', 12, 2, 1, 3, 1],
  ['거꾸로 체육복', '체육복이 전부 뒤집혀 있다. 줄 선 모습이 볼 만했다.', '안감도 햇빛을 봐야지.', 9, 3, 1, 2, 2],
  ['종이비행기 소동', '단원평가 시험지가 모두 종이비행기가 됐다. 3층까지 날았다.', '시험지도 날고 싶었을 거야.', 12, 3, 1, 3, 2],
  ['잠든 방송실', '점심 방송에서 코 고는 소리가 나왔다. 모두 따라 잤다.', '마이크가 켜진 줄 몰랐어.', 12, 3, 1, 3, 2],
  ['사라진 학교 종', '방학식 날 학교 종이 사라졌다. 종이 안 치면 방학도 안 온다.', '종이 안 치면 다 같이 더 놀 줄 알았어.', 12, 4, 1, 3, 3],
];
function clBook() { let b = null; try { b = JSON.parse(save.get('casebook')); } catch (e) {} b = b || {}; return { s: CL_CASES.map((_, i) => clamp(Math.floor(+(b.s || [])[i]) || 0, 0, 7)), got: Math.max(0, Math.floor(+b.got) || 0) & 65535 }; }
const clStars = m => (m & 1) + (m >> 1 & 1) + (m >> 2 & 1);

const CL_HAIR = ['#3d3753', '#a5683a', '#f6c945', '#e0564a'], CL_INK = '#2c2140';
function clDots(g, L, r, c) { g.fillStyle = c; for (const [x, y] of L) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }
const clRound = (x, y, r, n, ry) => Array.from({ length: n || 14 }, (_, i) => [x + Math.cos(i / (n || 14) * 6.283) * r, y + Math.sin(i / (n || 14) * 6.283) * (ry || r)]);
function clItem(g, k, x, y) {
  g.save(); g.translate(x, y);
  if (k === 0) { bkLine(g, clRound(0, 0, 9), 1, '#fff', CL_INK, 1.8); bkLine(g, clRound(0, 0, 3.6, 5), 2, CL_INK); for (let i = 0; i < 5; i++) { const a = i * 1.257; bkLine(g, [[Math.cos(a) * 4, Math.sin(a) * 4], [Math.cos(a) * 8, Math.sin(a) * 8]], 3, null, CL_INK, 1.4, true); } }
  else if (k === 1) { bkLine(g, [[-11, 0], [-7, -8], [0, -11], [7, -8], [11, 0]], 1, '#6f8fe0', CL_INK, 1.8); bkLine(g, [[0, 0], [0, 9], [4, 10], [5, 7]], 2, null, CL_INK, 1.9, true); }
  else if (k === 2) { bkLine(g, bkBox(-9, -9, 18, 18), 1, '#e98b5a', CL_INK, 1.8); bkLine(g, [[-5, -9], [-5, 9]], 2, null, CL_INK, 1.5, true); bkLine(g, [[-1, -3], [6, -3]], 3, null, '#fff', 2, true); }
  else { g.rotate(0.6); bkLine(g, bkBox(-3.5, -12, 7, 24), 1, '#fff3cf', CL_INK, 1.8); clDots(g, [[0, -4], [0, 1], [0, 6]], 1.4, CL_INK); }
  g.restore();
}
function clSnack(g, k, x, y) {
  g.save(); g.translate(x, y);
  if (k === 0) { bkLine(g, [[-10, -2], [10, -2], [7, 8], [-7, 8]], 1, '#fff', CL_INK, 1.8); for (const d of [-5, 0, 5]) bkLine(g, [[d - 2, -3], [d + 3, -8]], 3 + d, null, '#e23b2e', 4, true); }
  else if (k === 1) { bkLine(g, [[-10, 0], [-3, -7], [5, -4], [11, -7], [11, 7], [5, 4], [-3, 7]], 1, '#e0a052', CL_INK, 1.8); clDots(g, [[-5, -1]], 1.4, CL_INK); bkLine(g, [[0, -4], [0, 4]], 4, null, CL_INK, 1.2, true); }
  else if (k === 2) { bkLine(g, [[-6, -5], [0, -10], [6, -5], [6, 9], [-6, 9]], 1, '#ff9ec2', CL_INK, 1.8); bkLine(g, [[-6, -4], [6, -4]], 2, null, CL_INK, 1.4, true); bkLine(g, [[2, -8], [5, -13]], 3, null, '#e0564a', 2, true); }
  else { bkLine(g, clRound(0, 1, 8.5), 1, '#ff9d2e', CL_INK, 1.8); bkLine(g, [[0, -7], [5, -11], [7, -8]], 2, '#5dae5d', CL_INK, 1.4); }
  g.restore();
}
// 용의자 사진 한 장. 90×120
function clCard(g, c) {
  bkLine(g, bkBox(2, 2, 86, 116), c.id + 3, '#fff8e6', CL_INK, 2.4);
  g.strokeStyle = '#e4d6b8'; g.lineWidth = 1.4; g.beginPath(); for (const y of [16, 32, 48, 64]) { g.moveTo(6, y); g.lineTo(84, y); } g.stroke();   // 키 재는 줄
  const hy = c.ta ? 56 : 36, H = CL_HAIR[c.hc], x = 45;
  g.save(); g.beginPath(); g.rect(4, 4, 82, 90); g.clip();
  if (c.hs === 1) bkLine(g, [[x - 20, hy - 6], [x - 14, hy - 19], [x + 14, hy - 19], [x + 20, hy - 6], [x + 23, hy + 34], [x - 23, hy + 34]], 5, H, CL_INK, 2);
  if (c.hs === 3) for (let i = 0; i < 9; i++) { const a = 2.7 + i * 0.49; bkLine(g, clRound(x + Math.cos(a) * 18, hy + Math.sin(a) * 17, 8.5, 9), i, H, CL_INK, 1.8); }
  // 몸과 옷 무늬
  const by = hy + 20; bkLine(g, [[x - 9, by - 4], [x + 9, by - 4], [x + 21, by + 6], [x + 23, 100], [x - 23, 100], [x - 21, by + 6]], 7, c.col, CL_INK, 2.2);
  g.save(); g.beginPath(); g.moveTo(x - 9, by - 3); g.lineTo(x + 9, by - 3); g.lineTo(x + 20, by + 7); g.lineTo(x + 21, 100); g.lineTo(x - 21, 100); g.lineTo(x - 20, by + 7); g.clip();
  if (c.cl === 0) { g.strokeStyle = CL_INK; g.lineWidth = 3.4; g.beginPath(); for (let y = by + 4; y < 100; y += 9) { g.moveTo(x - 25, y); g.lineTo(x + 25, y); } g.stroke(); }
  else if (c.cl === 1) { const L = []; for (let y = by + 4, r = 0; y < 100; y += 9, r++) for (let d = -18; d <= 18; d += 12) L.push([x + d + (r % 2 ? 6 : 0), y]); clDots(g, L, 2.8, '#fff'); g.strokeStyle = CL_INK; g.lineWidth = 0.9; for (const [a, b] of L) { g.beginPath(); g.arc(a, b, 2.8, 0, 7); g.stroke(); } }
  else for (const [a, b, r] of [[x - 1, by + 13, 9], [x - 14, by + 24, 5], [x + 13, by + 25, 5.5]]) bkLine(g, Array.from({ length: 10 }, (_, i) => { const q = i * 0.628 - 1.571, z = i % 2 ? r * 0.45 : r; return [a + Math.cos(q) * z, b + Math.sin(q) * z]; }), 3, '#fff27a', CL_INK, 1.3);
  g.restore();
  if (c.hs === 2) for (const d of [-1, 1]) { bkLine(g, clRound(x + d * 24, hy + 3, 7.5, 10, 11), 6 + d, H, CL_INK, 2); clDots(g, [[x + d * 18.5, hy - 5]], 3, '#ff5f8f'); }
  bkLine(g, clRound(x, hy, 17, 16), 9, '#ffdfc0', CL_INK, 2.2);
  // 앞머리
  bkLine(g, [[x - 17, hy - 2], [x - 16, hy - 12], [x - 8, hy - 19], [x + 8, hy - 19], [x + 16, hy - 12], [x + 17, hy - 2], [x + 11, hy - 8], [x + 4, hy - 6], [x - 3, hy - 9], [x - 10, hy - 6]], 11, H, CL_INK, 2);
  // 표정: 0 보통, 1 웃음, 2 졸림, 3 심통, 4 왕눈
  const E = [[x - 6.5, hy + 1], [x + 6.5, hy + 1]];
  if (c.face === 4) { clDots(g, E, 4.4, '#fff'); g.strokeStyle = CL_INK; g.lineWidth = 1.5; for (const e of E) { g.beginPath(); g.arc(e[0], e[1], 4.4, 0, 7); g.stroke(); } clDots(g, E, 2, CL_INK); }
  else if (c.face === 2) for (const e of E) bkLine(g, [[e[0] - 3.4, e[1]], [e[0], e[1] + 1.6], [e[0] + 3.4, e[1]]], 1, null, CL_INK, 2, true); else clDots(g, E, 2.2, CL_INK);
  if (c.face === 3) { bkLine(g, [[x - 11, hy - 5], [x - 4, hy - 2.5]], 1, null, CL_INK, 2, true); bkLine(g, [[x + 11, hy - 5], [x + 4, hy - 2.5]], 1, null, CL_INK, 2, true); }
  bkLine(g, c.face === 1 ? [[x - 6, hy + 7], [x, hy + 12], [x + 6, hy + 7]] : c.face === 3 ? [[x - 5, hy + 11], [x, hy + 8], [x + 5, hy + 11]] : [[x - 4, hy + 9], [x + 4, hy + 9]], 2, null, '#c8453a', 2, true);
  if (c.ac === 0) { g.strokeStyle = '#2f62c9'; g.lineWidth = 2.6; for (const e of E) { g.beginPath(); g.arc(e[0], e[1], 6.2, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(x - 1, hy); g.lineTo(x + 1, hy); g.stroke(); }
  if (c.ac === 1) { bkLine(g, [[x - 18, hy - 9], [x - 15, hy - 21], [x, hy - 27], [x + 15, hy - 21], [x + 18, hy - 9]], 12, '#4aa3a0', CL_INK, 2.2); bkLine(g, bkBox(x - 21, hy - 11, 42, 5.5), 13, '#357d7b', CL_INK, 2); }
  g.restore();
  clItem(g, c.it, 15, 82); clSnack(g, c.sn, 75, 83);
  g.fillStyle = CL_INK; g.textAlign = 'center'; g.font = "18px 'Do Hyeon',sans-serif"; g.fillText(c.name, 45, 113);
}

// 사건 만들기: 다 조사하면 반드시 한 명만 남는 것만 쓴다
function clMake(no) {
  const [, , , n, blur, lie, least, dud] = CL_CASES[no], mixup = L => { L = [...L]; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
  let spare = null;   // 조건을 못 채우면 그때까지 가장 어려웠던 풀리는 사건을 쓴다
  for (let go = 0; go < 5000; go++) {
    if (go >= 600 && spare) return spare;
    const cast = mixup(CL_CAST).slice(0, n), bad = cast[Math.floor(Math.random() * n)], cats = mixup(CL_CATS).slice(0, no === 0 ? 5 : lie && dud < 2 ? 6 : 7);
    const spots = CL_CATS.filter(c => cats.includes(c)).map(cat => ({ cat, set: [bad[cat]], done: false, dud: false }));
    for (const s of mixup(spots).slice(0, dud)) s.dud = true; const real = spots.filter(s => !s.dud);
    for (const s of mixup(real.filter(s => CL_TAGS[s.cat][2].length > 2)).slice(0, blur - (go > 2000 ? 2 : 0))) { const o = mixup(CL_TAGS[s.cat][2].map((_, i) => i).filter(i => i !== bad[s.cat] && cast.some(c => c[s.cat] === i)))[0]; if (o !== undefined) s.set = mixup([bad[s.cat], o]); }
    let says = [];
    if (lie) says = mixup(CL_CATS).slice(0, 3).map((cat, i) => {
      const all = CL_TAGS[cat][2].map((_, k) => k), not = all.length > 2 && Math.random() < 0.35, truth = i > 0, v = truth !== not ? bad[cat] : mixup(all.filter(k => k !== bad[cat]))[0];
      return { cat, not, v, set: not ? all.filter(k => k !== v) : [v], ok: null };
    });
    says = mixup(says);
    const need = k => { let best = 99; for (let m = 0; m < 1 << real.length; m++) { const L = real.filter((_, i) => m >> i & 1); if (L.length < best && clLeft(cast, L, says).length === 1) best = L.length; } return best; };
    if (clLeft(cast, real, says).length !== 1) continue;
    const min = need(); const made = { cast, bad, spots, says, min, par: Math.min(spots.length, min + 1 + Math.ceil(dud / 2)) };
    if (min === least || min === least + 1) return made; if (!spare || min > spare.min) spare = made;
  }
}
// 진술은 셋 중 하나만 거짓. 조사로 하나가 거짓으로 드러나면 나머지는 참, 둘이 참이면 나머지가 거짓이다
function clJudge(facts, says) {
  const r = says.map(s => { const f = facts.find(f => f.cat === s.cat); return !f ? null : f.set.every(v => s.set.includes(v)) ? true : f.set.every(v => !s.set.includes(v)) ? false : null; });
  if (r.includes(false)) return r.map(v => v !== false); if (r.filter(v => v).length === 2) return r.map(v => v === true); return r;
}
function clLeft(cast, facts, says) { const J = clJudge(facts, says); return cast.filter(c => facts.every(f => f.set.includes(c[f.cat])) && says.every((s, i) => J[i] === null || J[i] === s.set.includes(c[s.cat]))); }
const clName = (cat, v) => CL_TAGS[cat][2][v][0];

Games.clue = function (no) {
  no = CL_CASES[no] ? no : 0;
  const [title, story, sorry] = CL_CASES[no], Q = clMake(no), { cast, bad, spots, says, par } = Q, facts = [];
  const cards = cast.map(c => ({ c, out: false, turn: 0, glow: 0, x: 0, y: 0, wait: 0 })), COLS = cast.length < 10 && cast.length % 3 === 0 ? 3 : 4, ROWS = Math.ceil(cast.length / COLS);
  let lw = 0, lh = 0, TOP = 90, B = {}, P = {}, S = 1, t = 0, lives = 3, used = 0, slips = 0, calm0 = 0, phase = 'intro', ask = null, press = null, texts = [], shot = 0, result = null, pic = [], picW = 0, note = '';

  function place() {
    if (W === lw && H === lh) return; lw = W; lh = H;
    TOP = ((parseFloat(getComputedStyle($('hud')).paddingTop) || 12) + 74) / scale; const wide = W > 760, x0 = wide ? W / 2 - 520 : W / 2 - 187, extra = 36 + (says.length ? 62 : 0);
    if (wide) { B = { x: x0, y: TOP + extra, w: 600, h: H - TOP - extra - 16 }; P = { x: x0 + 640, y: TOP, w: 400, h: H - TOP - 20 }; }
    else { const ph = 190; P = { x: x0, y: H - ph - 14, w: 374, h: ph }; B = { x: x0, y: TOP + extra, w: 374, h: P.y - 10 - TOP - extra }; }
    const cw = B.w / COLS, ch = B.h / ROWS; S = Math.min((cw - 4) / 90, (ch - 5) / 120, 1.5); const gx = Math.min(cw, 90 * S + 14), gy = Math.min(ch, 120 * S + 12);
    cards.forEach((k, i) => { k.x = B.x + B.w / 2 + (i % COLS - (COLS - 1) / 2) * gx; k.y = B.y + B.h / 2 + (Math.floor(i / COLS) - (ROWS - 1) / 2) * gy; }); pic = [];
  }
  place();
  const say = (s, c, y) => { texts = texts.filter(x => x.t < 0.9); texts.push({ s, t: 1.6, c: c || '#ffe27a', y: y || B.y + B.h / 2 }); };
  const left = () => cards.filter(k => !k.out);
  const duds = spots.filter(s => s.dud).length;
  const go = p => { phase = p; calm0 = performance.now() + 180; press = null; };

  // 누를 수 있는 것들. 위에서부터 먼저 찾는다
  function buttons() {
    const L = [], add = (id, x, y, w, h, f, o) => L.push(Object.assign({ id, x, y, w, h, f }, o));
    if (phase === 'reveal') return L;
    if (phase === 'intro') { add('go', P.x + 14, H - 84, P.w - 28, 62, () => { go('play'); beep(500, 0.12, 'triangle', 0.06, 1.5); }, { text: '수사 시작', big: 1 }); return L; }
    if (phase === 'ask') {
      if (ask.done) { add('ok', P.x + 14, H - 80, P.w - 28, 58, () => { go('play'); ask = null; }, { text: '좋아', big: 1 }); return L; }
      const n = ask.opts.length, w = (P.w - 20 - (n - 1) * 8) / n; ask.opts.forEach((v, i) => add('o' + v, P.x + 10 + i * (w + 8), H - 80, w, 58, () => answer(v), { text: v < 0 ? '꽝!' : clName(ask.s.cat, v), dull: v < 0, off: ask.no.includes(v), big: 1 })); return L;
    }
    const w = (P.w - 18) / 4; if (phase === 'play') spots.forEach((s, i) => add('s' + i, P.x + (i % 4) * (w + 6), P.y + Math.floor(i / 4) * 64, w, 58, () => search(s), { spot: s, off: s.done }));
    add('point', P.x, P.y + 132, P.w, 56, () => { go(phase === 'point' ? 'play' : 'point'); }, { text: phase === 'point' ? '아직 아니야' : '범인 지목!', red: phase !== 'point', big: 1 });
    cards.forEach((k, i) => add('c' + i, k.x - 45 * S, k.y - 60 * S, 90 * S, 120 * S, () => tap(k), { card: k }));
    return L;
  }
  const at = (x, y) => buttons().find(b => !b.off && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) || null;

  function search(s) {
    used++; s.done = true; const T = CL_TAGS[s.cat], v = bad[s.cat]; beep(320, 0.1, 'triangle', 0.05, 1.3);
    const bait = s.dud && CL_DUDS[s.cat][Math.floor(Math.random() * CL_DUDS[s.cat].length)];
    if (!bait && s.set.length > 1) { ask = { s, text: '단서가 반쯤 지워졌다. ' + clName(s.cat, s.set[0]) + ' 아니면 ' + clName(s.cat, s.set[1]) + '!', done: true, no: [] }; go('ask'); return learn(s); }
    const rest = T[2].map((_, i) => i).filter(i => i !== v).sort(() => Math.random() - 0.5).slice(0, 2);
    ask = { s, text: bait ? bait[0] : T[2][v][1][Math.floor(Math.random() * T[2][v][1].length)], why: bait && bait[1], opts: [v, ...rest].sort((a, b) => a - b), no: [], done: false }; if (duds) ask.opts.push(-1); go('ask');
  }
  function answer(v) {
    if (ask.why) {   // 꽝: 간파하면 그냥 지나가고, 속으면 하트를 잃고 까닭을 듣는다
      ask.done = true; if (v < 0) { say('꽝 간파!', '#8fd9a8'); beep(600, 0.14, 'triangle', 0.06, 1.4); ask.text = '맞다, 꽝! ' + ask.why; } else { ask.text = '속았다! ' + ask.why; slip('꽝이었다'); } calm0 = performance.now() + 350; return;
    }
    if (v === bad[ask.s.cat]) { beep(700, 0.16, 'triangle', 0.07, 1.6); const s = ask.s; go('play'); ask = null; learn(s); }
    else { ask.no.push(v); slip(v < 0 ? '진짜 단서였다' : '그건 아닌 것 같다'); calm0 = performance.now() + 180; }
  }
  // 새로 안 사실에 안 맞는 용의자를 차례로 덮는다
  function learn(s) {
    const was = clJudge(facts, says); facts.push(s); const now = clJudge(facts, says), ok = clLeft(cast, facts, says); let n = 0;
    says.forEach((x, i) => { x.ok = now[i]; }); if (was.some((v, i) => v === null && now[i] === false)) say('거짓말을 찾았다!', '#ff9a8a', B.y + 20);
    for (const k of cards) if (!ok.includes(k.c)) { if (!k.out) { k.out = true; k.wait = 0.25 + n++ * 0.09; } } else k.glow = 1.6;
    if (ok.length === 1) note = '이제 한 명뿐이다!';
  }
  function slip(s) { lives--; slips++; shake(7); beep(150, 0.25, 'sawtooth', 0.06, 0.5); say(s, '#ff9a8a'); if (lives <= 0) { cards.forEach(k => { k.out = k.c !== bad; }); end('범인이 도망쳤다', { big: '놓쳤다!', note: '범인은 바로 ' + bad.name + '. "' + sorry + '"' }); } }
  function tap(k) {
    if (phase === 'point') {
      if (k.c === bad) return caught(k);
      go('play'); k.out = true; k.wait = 0; return slip(k.c.name + ', 알리바이 있음!');
    }
    k.out = !k.out; k.wait = 0; k.glow = 0; beep(k.out ? 260 : 420, 0.05, 'triangle', 0.05, 1.1);   // 스스로 덮고 되돌리기
  }
  function caught(k) {
    go('reveal'); shot = 0; k.out = false; for (const o of cards) if (o !== k) { o.out = true; o.wait = 0; }
    const m = 1 | (slips ? 0 : 2) | (used <= par ? 4 : 0), b = clBook(), first = !(b.got >> bad.id & 1); b.s[no] |= m; b.got |= 1 << bad.id; save.set('casebook', JSON.stringify(b));
    result = { win: true, stars: [1, m & 2, m & 4], note: bad.name + ': "' + sorry + '"\n' + (slips ? '실수 없이 잡으면 별 하나 더' : '실수 없음!') + ', 조사 ' + used + '번 (' + par + '번 안이면 별)' + (first ? '\n검거 명단에 새로 올랐다!' : ''), next: no + 1 < CL_CASES.length ? no + 1 : -1, go: '다음 사건으로', redo: '범인 바꿔 다시' };
  }
  const score = () => phase === 'reveal' ? 300 + lives * 100 + (spots.length - used) * 100 : 0;

  function update(dt) {
    t += dt; place();
    for (const k of cards) { if (k.wait > 0) { k.wait -= dt; if (k.wait <= 0) beep(260, 0.04, 'triangle', 0.04, 0.8); } else k.turn = clamp(k.turn + (k.out ? 1 : -1) * dt * 5, 0, 1); k.glow = Math.max(0, k.glow - dt); }
    for (const x of texts) x.t -= dt; texts = texts.filter(x => x.t > 0);
    if (phase === 'reveal') { const was = shot; shot += dt; if (was < 1.3 && shot >= 1.3) { beep(520, 0.5, 'triangle', 0.09, 2); shake(8); for (let i = 0; i < 40; i++) puff(W / 2 + rnd(-80, 80), H * 0.42, rnd(-200, 200), rnd(-320, -40), ['#ffe27a', '#ff9eb8', '#8fd9a8', '#8cc9ff'][i % 4], 1.4, 8, CL_INK); } if (shot > 3.4) { end('사건 해결!', result); } }
    hud(title, '♥'.repeat(Math.max(0, lives)) + '♡'.repeat(3 - Math.max(0, lives)) + '  조사 ' + used + '번' + (used <= par ? ', ' + par + '번 안이면 별' : ''));
  }

  function wrap(s, w) { const out = []; let l = ''; for (const p of s.split(' ')) { const n = l ? l + ' ' + p : p; if (l && cx.measureText(n).width > w) { out.push(l); l = p; } else l = n; } out.push(l); return out; }
  function button(b) {
    const y = b.y + (press && press.id === b.id ? 2 : 0); cx.globalAlpha = b.off ? 0.4 : 1; rr(b.x, y, b.w, b.h, 13);
    cx.fillStyle = b.dull ? '#d3c8e6' : b.red ? '#e5484d' : b.spot ? '#5a4580' : '#ffe27a'; cx.fill();
    if (b.red && left().length === 1 && phase === 'play') { cx.strokeStyle = '#fff'; cx.lineWidth = 3 + Math.sin(t * 7) * 1.5; cx.stroke(); }
    cx.textAlign = 'center'; cx.fillStyle = b.red || b.spot ? '#fff' : CL_INK;
    if (b.spot) { cx.font = "20px 'Do Hyeon',sans-serif"; cx.fillText(CL_TAGS[b.spot.cat][1], b.x + b.w / 2, y + 26); cx.font = "15px 'Do Hyeon',sans-serif"; cx.fillStyle = '#ffe27a'; cx.fillText(CL_TAGS[b.spot.cat][0], b.x + b.w / 2, y + 46); }
    else { let z = 24; do cx.font = z + "px 'Do Hyeon',sans-serif"; while (cx.measureText(b.text).width > b.w - 12 && z-- > 13); cx.fillText(b.text, b.x + b.w / 2, y + b.h / 2 + z * 0.35); } cx.globalAlpha = 1;
  }
  function sheet(lines, size, h, head) {
    rr(P.x - 4, H - h - 10, P.w + 8, h + 40, 20); cx.fillStyle = '#fff8e6'; cx.fill(); cx.strokeStyle = CL_INK; cx.lineWidth = 3; cx.stroke(); cx.textAlign = 'center'; let y = H - h + 24;
    if (head) { cx.font = "18px 'Do Hyeon',sans-serif"; cx.fillStyle = '#a2562a'; cx.fillText(head, P.x + P.w / 2, y); y += 32; }
    cx.fillStyle = CL_INK; for (const l of lines) { cx.font = `700 ${size}px Gaegu,sans-serif`; cx.fillText(l, P.x + P.w / 2, y); y += size * 1.2; }
  }
  function chips(L, y) {
    cx.font = "17px 'Do Hyeon',sans-serif"; let z = 17, w; const sum = () => { cx.font = z + "px 'Do Hyeon',sans-serif"; w = L.map(c => cx.measureText(c.s).width + 16); return w.reduce((a, b) => a + b + 5, -5); }; let all = sum(); while (all > B.w && z > 9) { z--; all = sum(); }
    let x = B.x + B.w / 2 - all / 2; L.forEach((c, i) => { rr(x, y, w[i], 27, 9); cx.fillStyle = c.bg; cx.fill(); cx.fillStyle = c.fg || CL_INK; cx.textAlign = 'center'; cx.fillText(c.s, x + w[i] / 2, y + 19.5); if (c.cut) { cx.strokeStyle = '#e5484d'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(x + 5, y + 14); cx.lineTo(x + w[i] - 5, y + 14); cx.stroke(); } x += w[i] + 5; });
  }
  function drawCard(k, x, y, s) {
    const i = cards.indexOf(k), f = k.turn, sq = Math.abs(Math.cos(f * Math.PI)); cx.save(); cx.translate(x, y); cx.scale(Math.max(0.04, sq) * (f > 0.5 ? 0.92 : 1), f > 0.5 ? 0.92 : 1); if (f > 0.5) cx.globalAlpha = 0.24;
    if (k.glow > 0 && !k.out) { rr(-49 * s, -64 * s, 98 * s, 128 * s, 9); cx.fillStyle = `rgba(255,226,122,${Math.min(1, k.glow)})`; cx.fill(); }
    if (phase === 'point' && !k.out) { rr(-48 * s, -63 * s, 96 * s, 126 * s, 9); cx.strokeStyle = '#e5484d'; cx.lineWidth = 3 + Math.sin(t * 8); cx.stroke(); }
    cx.drawImage(pic[i], -46 * s, -61 * s, 92 * s, 122 * s); cx.restore();
  }
  function draw() {
    place(); const d = cv.width / W; if (!pic.length || picW !== cv.width) { picW = cv.width; const z = Math.max(S, 1.5) * d; pic = cards.map(k => { const c = document.createElement('canvas'); c.width = Math.ceil(92 * z); c.height = Math.ceil(122 * z); const g = c.getContext('2d'); g.setTransform(z, 0, 0, z, z, z); clCard(g, k.c); return c; }); }
    // 불 꺼진 학교, 손전등 불빛
    cx.fillStyle = '#2e2145'; cx.fillRect(-20, -20, W + 40, H + 40); const lx = B.x + B.w / 2 + Math.sin(t * 0.5) * B.w * 0.22, ly = B.y + B.h / 2 + Math.cos(t * 0.37) * B.h * 0.2, r = Math.max(B.w, B.h) * 0.62, gr = cx.createRadialGradient(lx, ly, 20, lx, ly, r); gr.addColorStop(0, 'rgba(255,226,122,.34)'); gr.addColorStop(0.7, 'rgba(255,226,122,.13)'); gr.addColorStop(1, 'rgba(255,226,122,0)'); cx.fillStyle = gr; cx.fillRect(-20, -20, W + 40, H + 40);
    let y = TOP;
    if (says.length) { cx.textAlign = 'center'; cx.font = "17px 'Do Hyeon',sans-serif"; cx.fillStyle = '#d9ccf2'; cx.fillText(says.some(s => s.ok === false) ? '거짓말은 줄 그은 것!' : '목격자 셋, 하나는 거짓말', B.x + B.w / 2, y + 17); chips(says.map(s => ({ s: clName(s.cat, s.v) + (s.not ? ' 아님' : ''), bg: s.ok === true ? '#8fd9a8' : s.ok === false ? '#cbb9b9' : '#fff8e6', cut: s.ok === false })), y + 27); y += 62; }
    if (facts.length) chips(facts.map(f => ({ s: f.set.map(v => clName(f.cat, v)).join('/'), bg: '#ffe27a' })), y + 2); else { cx.textAlign = 'center'; cx.font = "17px 'Do Hyeon',sans-serif"; cx.fillStyle = '#d9ccf2'; cx.fillText('범인의 태그: 아직 모름', B.x + B.w / 2, y + 20); }
    for (const k of cards) if (phase !== 'reveal' || k.c !== bad) drawCard(k, k.x, k.y, S);
    if (phase === 'reveal') {
      const f = clamp(shot / 1.3, 0, 1), k = cards.find(k => k.c === bad), e = f * f * (3 - 2 * f), bx = k.x + (W / 2 - k.x) * e, by = k.y + (H * 0.44 - k.y) * e; cx.fillStyle = `rgba(20,12,34,${0.72 * f})`; cx.fillRect(-20, -20, W + 40, H + 40);
      cx.fillStyle = 'rgba(255,226,122,.3)'; cx.beginPath(); cx.arc(bx + Math.sin(shot * 9) * 60 * (1 - f), by, 150, 0, 7); cx.fill(); drawCard(k, bx, by, S + (2 - S) * e); cx.textAlign = 'center';
      if (shot < 1.3) { cx.font = "32px 'Do Hyeon',sans-serif"; cx.fillStyle = '#fff'; cx.fillText('범인은 바로...', W / 2, H * 0.44 - 160); }
      else { cx.save(); cx.translate(W / 2, H * 0.44 + 20); cx.rotate(-0.16); const z = 1 + Math.max(0, 1.5 - shot) * 4; cx.scale(z, z); cx.strokeStyle = '#e5484d'; cx.lineWidth = 6; rr(-82, -36, 164, 66, 10); cx.fillStyle = 'rgba(255,248,230,.88)'; cx.fill(); cx.stroke(); cx.fillStyle = '#e5484d'; cx.font = "48px 'Do Hyeon',sans-serif"; cx.fillText('검거!', 0, 15); cx.restore(); cx.font = '700 26px Gaegu,sans-serif'; cx.fillStyle = '#fff'; wrap('"' + sorry + '"', 340).forEach((l, i) => cx.fillText(l, W / 2, H * 0.44 + 168 + i * 32)); }
    } else if (phase === 'intro') {
      cx.font = '700 24px Gaegu,sans-serif'; const L = wrap(story, P.w - 40), how = no === 0 ? ['1. 조사할 곳을 고른다', '2. 단서가 가리키는 태그를 맞힌다', '3. 범인을 지목한다'] : says.length && no === 5 ? ['위의 진술 셋 중 하나는 거짓말.', '조사하면 들통난다!'] : no === 2 ? ['이제 꽝 단서가 섞인다.', '흔적이 없는 건 단서가 아니다!'] : duds ? ['꽝 단서가 ' + duds + '개 숨어 있다.'] : ['적게 조사할수록 명탐정!']; sheet([...L, '', ...how], 24, 150 + (L.length + how.length + 1) * 29, '사건 ' + (no + 1) + '. 용의자 ' + cast.length + '명');
    } else if (phase === 'ask') { cx.font = '700 27px Gaegu,sans-serif'; const L = wrap(ask.text, P.w - 36); sheet(L, 27, 150 + L.length * 33, CL_TAGS[ask.s.cat][1] + ' 조사' + (ask.done ? '' : duds ? ': 어떤 태그? 아니면 꽝?' : ': 어떤 태그일까?')); }
    else if (phase === 'point') { cx.textAlign = 'center'; cx.font = "26px 'Do Hyeon',sans-serif"; cx.fillStyle = '#fff'; cx.fillText('범인을 톡 눌러!', P.x + P.w / 2, P.y + 60); cx.font = "17px 'Do Hyeon',sans-serif"; cx.fillStyle = '#d9ccf2'; cx.fillText('틀리면 하트가 줄어든다', P.x + P.w / 2, P.y + 90); }
    for (const b of buttons()) if (!b.card) button(b);
    drawPuffs(); cx.textAlign = 'center'; for (const x of texts) { cx.globalAlpha = Math.min(1, x.t * 2); cx.font = "30px 'Do Hyeon',sans-serif"; cx.fillStyle = x.c; outline(x.s, W / 2, x.y, CL_INK); } cx.globalAlpha = 1;
    if (note && phase === 'play' && left().length === 1) { cx.font = "22px 'Do Hyeon',sans-serif"; cx.fillStyle = '#ffe27a'; outline(note, P.x + P.w / 2, P.y - 6, CL_INK); }
  }
  return {
    update, draw, unit: '점', best: 'case-' + no, score,
    down(x, y) { press = performance.now() < calm0 ? null : at(x, y); }, move(x, y) { if (press && !(x >= press.x - 8 && x <= press.x + press.w + 8 && y >= press.y - 8 && y <= press.y + press.h + 8)) press = null; },
    up() { const b = press; press = null; if (b && !over()) b.f(); }, key() {},
    test: { Q, facts, buttons, cards, st: () => ({ phase, lives, used, slips, S, B, P, TOP }), press: id => { const b = buttons().find(b => b.id === id); if (b && !b.off) b.f(); return !!b; }, right: () => 'o' + (ask.why ? -1 : bad[ask.s.cat]), ask: () => ask, tap, caught: () => caught(cards.find(k => k.c === bad)) },
  };
};

// 사건 수첩: 사건 고르기와 검거 명단
function files() {
  guard(); state = 'menu'; cancelAnimationFrame(raf); for (const e of ['cv', 'hud', 'panel', 'map', 'album', 'desk', 'menu']) $(e).hidden = true; $('files').hidden = false;
  const b = clBook(), open = b.s.findIndex(m => !(m & 1)), upto = open < 0 ? b.s.length : open;
  $('filestars').textContent = '별 ' + b.s.reduce((a, m) => a + clStars(m), 0) + '/' + b.s.length * 3;
  $('cases').innerHTML = CL_CASES.map((c, i) => '<button data-case="' + i + '"' + (i <= upto ? '' : ' disabled') + (i === upto ? ' class="now"' : '') + '><s>' + (i + 1) + '</s><b>' + (i <= upto ? c[0] : '???') + '<em>' + c[3] + '명' + (c[4] ? ', 흐린 단서' : '') + (c[5] ? ', 거짓말' : '') + (c[7] ? ', 꽝 ' + c[7] : '') + '</em></b><i>' + [0, 1, 2].map(k => '<u' + (b.s[i] >> k & 1 ? ' class="on"' : '') + '></u>').join('') + '</i></button>').join('');
  $('gotn').textContent = '검거 명단 ' + CL_CAST.filter(c => b.got >> c.id & 1).length + '/' + CL_CAST.length;
  $('caught').innerHTML = CL_CAST.map(() => '<canvas width="180" height="240"></canvas>').join('');
  [...$('caught').children].forEach((c, i) => { const g = c.getContext('2d'); g.scale(2, 2); if (b.got >> i & 1) return clCard(g, CL_CAST[i]); bkLine(g, bkBox(2, 2, 86, 116), i, '#46356b', '#6d5a99', 2); g.fillStyle = '#8d79bd'; g.textAlign = 'center'; g.font = "52px 'Do Hyeon',sans-serif"; g.fillText('?', 45, 78); });
  const now = $('cases').querySelector('.now'); if (now) now.scrollIntoView({ block: 'nearest' });
}
$('cases').onclick = e => { const b = e.target.closest('[data-case]'); if (b && !b.disabled) start('clue', +b.dataset.case); };
$('filesback').onclick = () => menu();
