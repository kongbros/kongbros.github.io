// 범인은 이 안에: 단서로 태그를 알아내고, 태그로 용의자를 좁혀 범인을 지목한다.
// 태그 갈래: 이름, 조사할 곳, [값 이름, 단서 글들]. 단서 글은 태그를 바로 말하지 않고 짐작하게 쓴다
const CL_TAGS = {
  hc: ['머리 색', '바닥', [['검은 머리', ['김밥 김 색깔 머리카락이 떨어져 있다.', '까마귀 깃털인 줄 알았는데 머리카락이다.', '먹물 같은 머리카락이 지우개에 붙어 있다.']], ['갈색 머리', ['초콜릿 색깔 머리카락이 떨어져 있다.', '나무 책상과 똑같은 색이라 못 볼 뻔한 머리카락.', '식빵 껍질 색 머리카락이다. 먹으면 안 된다.']], ['노란 머리', ['바나나 색깔 머리카락이 떨어져 있다.', '병아리 털인 줄 알았는데 머리카락이다.', '단무지 색깔 머리카락이 떨어져 있다.']], ['빨간 머리', ['딸기잼 색깔 머리카락이 떨어져 있다.', '소방차와 똑같은 색 머리카락 한 올.', '고추장 색깔 머리카락이다. 맵지는 않다.']]]],
  hs: ['머리 모양', '의자', [['짧은 머리', ['의자에 붙은 머리카락이 손톱만 하다.', '목격자: "머리 말리는 데 1분이면 될걸?"', '목격자: "목덜미가 시원해 보였어."']], ['긴 머리', ['의자에 낀 머리카락이 팔 길이만 하다.', '목격자: "뒤에서 보니 커튼 같았어."', '문틈에 긴 머리카락이 낀 자국이 있다.']], ['양갈래', ['똑같은 머리끈이 두 개 떨어져 있다.', '목격자: "뛸 때 양쪽에서 뭐가 달랑거렸어."', '목격자: "그림자에 귀가 달린 줄 알았어."']], ['뽀글머리', ['용수철처럼 돌돌 말린 머리카락이다.', '목격자: "그림자가 꼭 브로콜리였어."', '머리카락 속에서 떨어진 연필이 세 자루다.']]]],
  ac: ['쓴 것', '거울', [['안경', ['거울 앞에 렌즈 닦는 천이 있다.', '목격자: "국 뚜껑을 열더니 앞이 하얘졌대."', '목격자: "콧등에 눌린 자국이 두 개 있었어."']], ['모자', ['목격자: "이마에 그늘이 져서 눈이 안 보였어."', '거울 앞에 머리 눌린 자국을 펴던 빗이 있다.', '거울에 챙이 콩 부딪힌 자국이 있다.']], ['안 쓴 얼굴', ['목격자: "얼굴도 머리도 맨 그대로였어."', '목격자: "눈썹부터 정수리까지 훤히 다 보였어."', '목격자: "이마가 반짝 빛났어."']]]],
  cl: ['옷 무늬', '문고리', [['줄무늬 옷', ['문고리에 낀 천 조각이 횡단보도 같다.', '목격자: "얼룩말이 지나간 줄 알았어."', '천 조각에 같은 굵기의 줄이 나란하다.']], ['물방울 옷', ['문고리에 낀 천에 동그라미가 가득하다.', '목격자: "무당벌레 같은 옷이었어."', '천 조각에 동글동글한 점이 줄을 섰다.']], ['별무늬 옷', ['문고리에 낀 천이 꼭 밤하늘 같다.', '뾰족한 끝이 다섯 개인 무늬가 찍혀 있다.', '반짝이는 모양이 그려진 천이다. 소원을 빌 뻔했다.']]]],
  ta: ['키', '선반', [['큰 키', ['맨 위 선반 끝까지 손자국이 있다.', '문틀 꼭대기에 이마를 찧은 자국이 있다.', '높은 칸의 과자만 없어졌다.']], ['작은 키', ['낮은 선반인데도 의자를 끌어다 놓았다.', '책상 밑을 허리도 안 굽히고 지나갔다.', '낮은 칸의 과자만 없어졌다.']]]],
  it: ['소지품', '복도', [['축구공', ['복도 벽에 동그란 흙 자국이 통통통 찍혔다.', '목격자: "발로 뭘 톡톡 차면서 갔어."', '화분이 쓰러져 있고 옆에 둥근 자국이 있다.']], ['우산', ['해가 쨍쨍한데 복도에 물이 뚝뚝 떨어져 있다.', '바닥을 뾰족한 끝으로 콕콕 짚은 자국.', '목격자: "맑은 날인데 펴고 가더라."']], ['책', ['책갈피가 떨어져 있다. 37쪽까지 읽었다.', '목격자: "뭘 읽으며 걷다가 기둥에 박았어."', '복도에서 책장 넘기는 소리가 났다.']], ['리코더', ['복도에서 "삑!" 하는 소리가 났다.', '구멍이 줄줄이 뚫린 길쭉한 그림자를 봤다.', '복도에 동요가 삑삑 울렸다.']]]],
  sn: ['간식', '쓰레기통', [['떡볶이', ['빨간 국물이 묻은 이쑤시개가 있다.', '너무 매워서 물을 세 컵이나 마신 흔적.', '입가를 닦은 휴지가 빨갛다. 매운 냄새가 난다.']], ['붕어빵', ['팥이 묻은 종이봉투가 있다.', '물고기 모양인데 비린내가 안 난다.', '꼬리만 남은 종이봉투가 있다.']], ['딸기우유', ['빨대가 꽂힌 분홍색 종이갑이 있다.', '분홍 콧수염을 닦은 휴지가 있다.', '분홍 방울이 똑똑 떨어져 있다.']], ['귤', ['주황색 껍질이 꽃 모양으로 놓여 있다.', '손끝이 노래질 때까지 까먹은 흔적.', '작은 스티커가 붙은 주황 껍질이 있다.']]]],
};
// 꽝 단서: [글, 꽝인 까닭]. "흔적이 없다"는 아무것도 말해 주지 않는다. 진짜 단서 글은 거꾸로 꼭 있는 흔적으로 쓴다
const CL_DUDS = {
  hc: [['바닥이 반짝반짝하다. 머리카락이 한 올도 없다.', '방금 청소한 것뿐이다. 누구든 그럴 수 있다.'], ['회색 먼지 뭉치가 굴러다닌다.', '그건 그냥 먼지다.'], ['빗자루가 세워져 있다. 방금 쓴 것 같다.', '청소 당번이 다녀간 것뿐이다.']],
  hs: [['의자가 깨끗하다. 붙은 것이 없다.', '의자에 안 앉았을 수도 있다.'], ['의자 밑에 껌이 붙어 있다. 딱딱하다.', '작년 껌이다. 머리 모양과 상관없다.'], ['의자가 삐걱거린다.', '의자가 낡은 것뿐이다.']],
  ac: [['거울에 손자국 하나 없다.', '거울을 안 봤을 수도 있다.'], ['거울에 "바보"라고 적혀 있다.', '누가 썼는지 아무도 모른다.'], ['거울에 김이 서려 있다.', '누가 하품했을 수도 있다.']],
  cl: [['문고리가 멀쩡하다. 낀 천이 없다.', '옷이 안 걸린 것뿐이다. 무늬는 모른다.'], ['문고리가 조금 끈적하다.', '손은 누구나 끈적할 수 있다.'], ['문고리가 반짝반짝하다.', '누가 닦아 놓은 것뿐이다.']],
  ta: [['문틀이 멀쩡하다. 이마를 찧은 자국이 없다.', '키 큰 사람이 고개를 숙였을 수도 있다!'], ['맨 위 선반의 먼지가 그대로다.', '안 닿은 게 아니라 안 만진 것일 수도 있다.'], ['선반이 가지런하다.', '정리와 키는 상관없다.']],
  it: [['복도에서 아무 소리도 못 들었다고 한다.', '살금살금 걸었을 수도 있다.'], ['복도에 실내화 자국이 있다.', '모두 똑같은 실내화를 신는다.'], ['복도 전등이 깜빡거린다.', '전구가 오래된 것뿐이다.']],
  sn: [['쓰레기통이 텅 비어 있다.', '쓰레기를 집에 가져갔을 수도 있다.'], ['쓰레기통에 코 푼 휴지뿐이다.', '콧물은 간식이 아니다.'], ['쓰레기통 뚜껑이 열려 있다.', '바람이 그랬을 수도 있다.']],
};
const CL_CATS = Object.keys(CL_TAGS);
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
  ['사라진 학교 종', '방학식 날 학교 종이 사라졌다. 종이 안 치면 방학도 안 온다.', '종이 안 치면 다 같이 더 놀 줄 알았어.', 12, 3, 1, 3, 2],
  ['쪽지를 쓴 사람', '쪽지를 쓴 사람이 우리 반에 있다. 한 번도 안 잡힌 아이가 수상하다.', '', 16, 3, 1, 4, 2],
];
const CL_LAST = 12;   // 마지막 사건. 열두 사건을 모두 풀어야 열리고, 봐주기로는 안 열린다
// 우리 반 번호 차례로 [잡혔을 때, 잘못 지목했을 때]. 괄호 글은 말이 아니라 모습이다
const CL_VOICE = [
  ['(온 학교가 다 들었다)', '나 아니야!!!!!'], ['말썽도 내가 1등이지.', '나였으면 더 멋지게 했지.'], ['(말하다가 잠들었다)', '나 그때 자고 있었어. 지금도.'], ['(벌써 도망치는 중이다)', '난 그때 집이었는데?'],
  ['...응. 나야.', '...아니.'], ['잡혔다! 신난다!', '나 의심받은 거야? 신기하다!'], ['자백도 노래로~', '아니야~ 2절도 아니야~'], ['정확히 11초 걸렸어.', '내 알리바이는 세 장짜리야.'],
  ['들킬 줄 알았어. 내가 봤거든.', '난 범인을 봤는데. 말 안 해 줘.'], ['(자백하면서 계속 뛴다)', '난 그때 공중에 있었어.'], ['이리 와 봐. 같이 하자니까.', '이리 와서 사과해.'], ['딱 한 번만이었어.', '사과는 한 입만 받을게.'],
  ['구름 보다가 그만.', '난 구름이랑 있었어.'], ['배고파서 그랬어.', '난 급식실에 있었어. 늘.'], ['하하하! 들켰다!', '하하하하! 나라고?'], ['그렇게 됐네.', '아니야. 화 안 났어.'],
];
const clSay = t => t[0] === '(' ? t : '"' + t + '"';
// 수상한 쪽지: 읽는 차례의 열두 조각. 사건 1~12를 풀면 CL_PIECE의 차례(1부터)에 놓이는 조각이 나온다. 따로 저장하지 않고 푼 사건에서 셈한다
const CL_NOTE = ['탐정에게.', '푸딩도', '콧수염도', '눈사람 코도', '다 풀었더라?', '그럼 이것도', '풀어 봐.', '이 쪽지를', '쓴 사람은', '누구게?', '힌트는', '우리 반이야.'];
const CL_PIECE = [10, 7, 2, 8, 3, 11, 4, 6, 5, 9, 1, 12];
const clSolved = b => b.s.slice(0, CL_LAST).every(m => m & 1);
// 사건마다 열렸는지. 마지막 사건만은 봐주기로 안 열린다
const clOpen = b => { const o = opened('clue', b.s.map(m => m & 1)); o[CL_LAST] = clSolved(b); return o; };
// 수첩: s는 사건마다 별 비트(1 잡음, 2 실수 없음, 4 목표 안), got는 잡아 본 인물 비트, last는 마지막 사건의 범인 번호(없으면 -1). 옛 저장값은 칸이 모자라도 그대로 읽는다
function clBook() { let b = null; try { b = JSON.parse(save.get('casebook')); } catch (e) {} b = b || {}; const l = Math.floor(+b.last); return { s: CL_CASES.map((_, i) => clamp(Math.floor(+(b.s || [])[i]) || 0, 0, 7)), got: Math.max(0, Math.floor(+b.got) || 0) & 65535, last: l >= 0 && l < 16 ? l : -1 }; }
const clStars = m => (m & 1) + (m >> 1 & 1) + (m >> 2 & 1);

// 용의자 사진 한 장. 90×120
function clCard(g, c) {
  inkLine(g, inkBox(2, 2, 86, 116), c.id + 3, '#fff8e6', CAST_INK, 2.4);
  g.strokeStyle = '#e4d6b8'; g.lineWidth = 1.4; g.beginPath(); for (const y of [16, 32, 48, 64]) { g.moveTo(6, y); g.lineTo(84, y); } g.stroke();   // 키 재는 줄
  const hy = c.ta ? 56 : 36, x = 45;
  g.save(); g.beginPath(); g.rect(4, 4, 82, 90); g.clip();
  castBack(g, c, x, hy);
  // 몸과 옷 무늬
  const by = hy + 20; inkLine(g, [[x - 9, by - 4], [x + 9, by - 4], [x + 21, by + 6], [x + 23, 100], [x - 23, 100], [x - 21, by + 6]], 7, c.col, CAST_INK, 2.2);
  g.save(); g.beginPath(); g.moveTo(x - 9, by - 3); g.lineTo(x + 9, by - 3); g.lineTo(x + 20, by + 7); g.lineTo(x + 21, 100); g.lineTo(x - 21, 100); g.lineTo(x - 20, by + 7); g.clip();
  if (c.cl === 0) { g.strokeStyle = CAST_INK; g.lineWidth = 3.4; g.beginPath(); for (let y = by + 4; y < 100; y += 9) { g.moveTo(x - 25, y); g.lineTo(x + 25, y); } g.stroke(); }
  else if (c.cl === 1) { const L = []; for (let y = by + 4, r = 0; y < 100; y += 9, r++) for (let d = -18; d <= 18; d += 12) L.push([x + d + (r % 2 ? 6 : 0), y]); inkDots(g, L, 2.8, '#fff'); g.strokeStyle = CAST_INK; g.lineWidth = 0.9; for (const [a, b] of L) { g.beginPath(); g.arc(a, b, 2.8, 0, 7); g.stroke(); } }
  else for (const [a, b, r] of [[x - 1, by + 13, 9], [x - 14, by + 24, 5], [x + 13, by + 25, 5.5]]) inkLine(g, Array.from({ length: 10 }, (_, i) => { const q = i * 0.628 - 1.571, z = i % 2 ? r * 0.45 : r; return [a + Math.cos(q) * z, b + Math.sin(q) * z]; }), 3, '#fff27a', CAST_INK, 1.3);
  g.restore();
  castFace(g, c, x, hy);
  g.restore();
  castItem(g, c.it, 15, 82); castSnack(g, c.sn, 75, 83);
  g.fillStyle = CAST_INK; g.textAlign = 'center'; g.font = "18px 'Do Hyeon',sans-serif"; g.fillText(c.name, 45, 113);
}

// 사건 만들기: 다 조사하면 반드시 한 명만 남는 것만 쓴다. forced는 범인을 미리 정할 때(마지막 사건), soft는 끝내 못 만들 때의 쉬운 차선
function clMake(no, forced, soft) {
  let [, , , n, blur, lie, least, dud] = CL_CASES[no]; const mixup = L => { L = [...L]; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
  if (soft) blur = lie = dud = 0;   // 모든 갈래를 곧이곧대로 보여 주면 16명 모두가 서로 달라 늘 풀린다
  let spare = null;   // 조건을 못 채우면 그때까지 가장 어려웠던 풀리는 사건을 쓴다
  for (let go = 0; go < (soft ? 800 : 5000); go++) {
    if (go >= 600 && spare) return spare;
    const cast = forced ? mixup([forced, ...mixup(CAST.filter(c => c !== forced)).slice(0, n - 1)]) : mixup(CAST).slice(0, n), bad = forced || cast[Math.floor(Math.random() * n)], cats = mixup(CL_CATS).slice(0, soft ? 7 : no === 0 ? 5 : lie && dud < 2 ? 6 : 7);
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
    if (soft || min === least || min === least + 1) return made; if (!spare || min > spare.min) spare = made;
  }
  return spare || (soft ? null : clMake(no, forced, true));
}
// 진술은 셋 중 하나만 거짓. 조사로 하나가 거짓으로 드러나면 나머지는 참, 둘이 참이면 나머지가 거짓이다
function clJudge(facts, says) {
  const r = says.map(s => { const f = facts.find(f => f.cat === s.cat); return !f ? null : f.set.every(v => s.set.includes(v)) ? true : f.set.every(v => !s.set.includes(v)) ? false : null; });
  if (r.includes(false)) return r.map(v => v !== false); if (r.filter(v => v).length === 2) return r.map(v => v === true); return r;
}
function clLeft(cast, facts, says) { const J = clJudge(facts, says); return cast.filter(c => facts.every(f => f.set.includes(c[f.cat])) && says.every((s, i) => J[i] === null || J[i] === s.set.includes(c[s.cat]))); }
const clName = (cat, v) => CL_TAGS[cat][2][v][0];

// 그림 단서: 하얀 테두리 사진 한 장(112×112, 안쪽 104×104). 갈래와 값이 같으면 늘 같은 그림이고, 그 갈래의 값 말고는 아무것도 새지 않게 그린다
let CL_PIC = 0.4;   // 조사했을 때 글 대신 사진이 뜰 확률
const CL_SHOT = { hc: '돋보기로 본 머리카락', hs: '의자 뒤 그림자', ac: '거울 속 그림자', cl: '떨어진 천 조각', ta: '문틀 옆', it: '복도 바닥의 그림자', sn: '쓰레기통 속' };
const CL_BAD = [['복도 CCTV', '찍힌 것은 고양이뿐이다.'], ['흔들린 사진', '너무 흔들려서 안 보인다.'], ['렌즈 뚜껑을 안 열고 찍었다.', '아무것도 안 찍혔다. 다시 찍을 수도 없다.']];
function clBg(g, a, b) { const r = g.createRadialGradient(52, 48, 8, 52, 52, 82); r.addColorStop(0, a); r.addColorStop(1, b); g.fillStyle = r; g.fillRect(0, 0, 104, 104); }
// 그림자: f로 그린 것을 어두운 한 가지 색으로 칠해 붙인다(a는 짙기). 머리 색, 옷 색 같은 것이 새지 않는다
function clDark(g, z, f, a) {
  const t = document.createElement('canvas'); t.width = t.height = Math.ceil(104 * z); const q = t.getContext('2d'); q.setTransform(z, 0, 0, z, 0, 0); f(q);
  q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(36,26,56,' + a + ')'; q.fillRect(0, 0, t.width, t.height); g.drawImage(t, 0, 0, 104, 104);
}
// 복도 CCTV: 머리 모양을 물을 땐 모자·안경이 없고, 쓴 것을 물을 땐 짧은 머리다
function clHead(g, z, hs, ac, mark) {
  clBg(g, '#f1e8cf', '#cbbd99'); g.strokeStyle = 'rgba(60,45,20,.07)'; g.lineWidth = 1; g.beginPath(); for (let y = 3; y < 104; y += 4) { g.moveTo(0, y); g.lineTo(104, y); } g.stroke();
  const m = { hc: 0, hs, ac, col: '#ffffff' };
  clDark(g, z, q => { q.translate(52, 58); q.scale(1.6, 1.6); castBack(q, m, 0, 0); castFace(q, m, 0, 0, 0); }, 1);
  if (ac === 0) {   // 까만 얼굴에서는 안경이 렌즈 반짝임과 다리로만 보인다
    g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(52 - 3, 58); g.lineTo(52 + 3, 58); g.moveTo(52 - 21, 58); g.lineTo(52 - 33, 55); g.moveTo(52 + 21, 58); g.lineTo(52 + 33, 55); g.stroke();
    for (const d of [-11, 11]) { g.fillStyle = 'rgba(190,220,250,.85)'; g.beginPath(); g.arc(52 + d, 60, 9, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(52 + d - 3, 57, 2.2, 0, 7); g.fill(); }
  }
  if (mark && ac === 2) {   // 아무것도 안 썼다: 모자와 안경에 빨간 가위표, 이마는 반짝
    g.strokeStyle = 'rgba(40,30,20,.7)'; g.lineWidth = 2.2; g.setLineDash([4, 3]); g.beginPath(); g.arc(17, 22, 9, 3.14, 6.28); g.moveTo(6, 22); g.lineTo(28, 22); g.moveTo(79, 22); g.arc(86, 23, 4.5, 0, 7); g.moveTo(103, 23); g.arc(95, 23, 4.5, 0, 7); g.stroke(); g.setLineDash([]);
    g.strokeStyle = '#e5484d'; g.lineWidth = 3; g.beginPath(); for (const x of [17, 90]) { g.moveTo(x - 11, 10); g.lineTo(x + 11, 34); g.moveTo(x + 11, 10); g.lineTo(x - 11, 34); } g.stroke();
    g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(46, 38, 9, 4, -0.3, 0, 7); g.fill();
  }
  inkDots(g, [[93, 96]], 4, '#e5484d');
}
const CL_DRAW = {
  hc(g, v) {   // 머리카락 올은 늘 같은 모양이다. 곱슬인지 곧은지가 새면 안 된다
    clBg(g, '#e8dcc0', '#cdbd98'); g.save(); g.beginPath(); g.arc(50, 50, 40, 0, 7); g.fillStyle = '#f6f3ea'; g.fill(); g.clip(); g.lineCap = 'round';
    for (const [a, b, c, d, e, f, h, i] of [[8, 66, 24, 20, 44, 84, 70, 30], [18, 30, 40, 58, 56, 20, 88, 62], [30, 84, 40, 50, 64, 44, 92, 20], [10, 48, 30, 40, 50, 66, 80, 80]]) for (const [w, k] of [[5.8, CAST_INK], [3.2, CAST_HAIR[v]]]) { g.strokeStyle = k; g.lineWidth = w; g.beginPath(); g.moveTo(a, b); g.bezierCurveTo(c, d, e, f, h, i); g.stroke(); }
    g.restore(); g.strokeStyle = CAST_INK; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(80, 80); g.lineTo(97, 97); g.stroke(); g.lineWidth = 5; g.beginPath(); g.arc(50, 50, 40, 0, 7); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 3; g.beginPath(); g.arc(50, 50, 31, 3.6, 4.6); g.stroke();
  },
  hs: (g, v, z) => clHead(g, z, v, 2, false),
  ac: (g, v, z) => clHead(g, z, 0, v, true),
  cl(g, v) {   // 천은 늘 같은 색이다. 옷 색이 새지 않게
    clBg(g, '#efe6cc', '#cdbf9c'); g.save(); g.translate(52, 54); g.rotate(-0.1);
    const zig = i => (i % 2 ? 4 : -2) + (hash(i * 3 + v) - 0.5) * 3, P = [];
    for (let i = 0; i <= 10; i++) P.push([-40 + i * 8, -32 + zig(i)]); for (let j = 1; j <= 5; j++) P.push([40 + (j % 2 ? 3 : -3), -32 + j * 11]);
    for (let i = 10; i >= 0; i--) P.push([-40 + i * 8, 32 + zig(i + 11)]); for (let j = 5; j >= 1; j--) P.push([-40 + (j % 2 ? -3 : 3), -32 + j * 11]);
    inkLine(g, P, 3 + v, '#9ec6ee', CAST_INK, 2.4);
    g.save(); g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.clip();
    if (v === 0) { g.strokeStyle = CAST_INK; g.lineWidth = 6; g.beginPath(); for (let y = -28; y < 40; y += 14) { g.moveTo(-50, y); g.lineTo(50, y); } g.stroke(); }
    else if (v === 1) for (let r = 0, y = -26; y < 36; y += 17, r++) for (let x = -34 + (r % 2) * 11; x < 44; x += 22) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.strokeStyle = CAST_INK; g.lineWidth = 1.2; g.stroke(); }
    else for (const [a, b] of [[-24, -12], [14, -16], [-4, 12], [28, 14], [-32, 18]]) inkLine(g, Array.from({ length: 10 }, (_, i) => { const q = i * 0.628 - 1.571, r = i % 2 ? 4.6 : 11; return [a + Math.cos(q) * r, b + Math.sin(q) * r]; }), 3, '#fff27a', CAST_INK, 1.5);
    g.restore(); g.restore();
  },
  ta(g, v) {   // 문틀 옆 눈금: 손자국이 보통 키 선보다 위면 큰 키, 아래면 작은 키
    clBg(g, '#ece3c9', '#d6c9a5'); g.fillStyle = '#b98a58'; g.fillRect(0, 0, 26, 104); g.strokeStyle = CAST_INK; g.lineWidth = 2.4; g.beginPath(); g.moveTo(26, 0); g.lineTo(26, 104); g.stroke();
    g.lineWidth = 1.6; g.beginPath(); for (let y = 8, i = 0; y < 104; y += 8, i++) { g.moveTo(26, y); g.lineTo(26 - (i % 5 ? 8 : 15), y); } g.stroke();
    g.strokeStyle = '#e5484d'; g.lineWidth = 2; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(30, 56); g.lineTo(104, 56); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#e5484d'; g.textAlign = 'center'; g.font = "14px 'Do Hyeon',sans-serif"; g.fillText('보통 키', 88, 50);
    const x = 58, y = v === 0 ? 30 : 82; g.fillStyle = '#4f86e0';
    for (const [dx, dy, r] of [[-10, -9, -0.3], [-3.5, -13, -0.08], [3.5, -13, 0.08], [10, -9, 0.3]]) { g.beginPath(); g.ellipse(x + dx, y + dy, 3.6, 9, r, 0, 7); g.fill(); }
    g.beginPath(); g.ellipse(x, y, 12.5, 11, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x - 14, y + 2, 3.8, 8, -0.9, 0, 7); g.fill();
  },
  it(g, v, z) { clBg(g, '#f1e8cf', '#cbbd99'); clDark(g, z, q => { q.translate(52, 52); q.scale(3.6, 3.6); castItem(q, v, 0, 0); }, 0.92); },
  sn(g, v) {
    clBg(g, '#767d90', '#424858'); g.fillStyle = '#f1e2b6'; for (const [a, b, r] of [[14, 20, 2.4], [88, 16, 2], [92, 78, 2.6], [10, 84, 2], [30, 94, 1.8], [78, 94, 2.2], [96, 44, 1.8], [8, 52, 2.2]]) { g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); }
    g.save(); g.translate(52, 54); g.rotate(v % 2 ? 0.2 : -0.2); g.scale(3.4, 3.4); castSnack(g, v, 0, 0); g.restore();
  },
  bad(g, k) {
    if (k === 0) {   // 고양이만 찍힌 CCTV
      clBg(g, '#3c4c45', '#1f2a26'); g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = 1; g.beginPath(); for (let y = 3; y < 104; y += 4) { g.moveTo(0, y); g.lineTo(104, y); } g.stroke();
      g.fillStyle = '#b9c9be'; g.strokeStyle = '#b9c9be'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(80, 76); g.quadraticCurveTo(100, 70, 96, 48); g.stroke();
      g.beginPath(); g.ellipse(58, 78, 27, 15, 0, 0, 7); g.fill(); g.beginPath(); g.arc(33, 58, 15, 0, 7); g.fill(); g.beginPath(); g.moveTo(21, 50); g.lineTo(22, 33); g.lineTo(33, 45); g.fill(); g.beginPath(); g.moveTo(45, 50); g.lineTo(44, 33); g.lineTo(33, 45); g.fill();
      g.fillStyle = '#ffe27a'; for (const d of [-6, 6]) { g.beginPath(); g.ellipse(33 + d, 58, 2.4, 3.4, 0, 0, 7); g.fill(); } inkDots(g, [[93, 11]], 4, '#e5484d');
    } else if (k === 1) {   // 흔들림: 아무 모양도 아닌 덩어리가 번진다
      clBg(g, '#e3e9ec', '#b9c4ca');
      for (let i = 0; i < 8; i++) { g.globalAlpha = 0.16; g.fillStyle = '#5d6684'; const o = i * 6 - 20; g.beginPath(); g.ellipse(52 + o, 36, 14, 14, 0, 0, 7); g.fill(); g.fillRect(36 + o, 48, 32, 56); }
      g.globalAlpha = 1; g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3; g.beginPath(); for (const y of [18, 40, 62, 84]) { g.moveTo(0, y); g.lineTo(104, y + 6); } g.stroke();
    } else {   // 렌즈 뚜껑을 안 열고 찍어 새까맣다. 뚜껑 테두리만 옅게 보인다
      g.fillStyle = '#0d0b14'; g.fillRect(0, 0, 104, 104); g.strokeStyle = 'rgba(190,180,220,.22)'; g.lineWidth = 3; g.beginPath(); g.arc(52, 52, 38, 0, 7); g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.arc(52, 52, 30, 0, 7); g.stroke();
      g.lineWidth = 2; g.beginPath(); for (const a of [0.5, 2.1, 3.7, 5.3]) { g.moveTo(52 + Math.cos(a) * 38, 52 + Math.sin(a) * 38); g.lineTo(52 + Math.cos(a) * 44, 52 + Math.sin(a) * 44); } g.stroke();
    }
  },
};
const CL_PW = 112;
function clShot(cat, v, z) {
  const c = document.createElement('canvas'); c.width = c.height = Math.ceil(CL_PW * z); const g = c.getContext('2d'); g.setTransform(z, 0, 0, z, 0, 0);
  g.fillStyle = '#fff'; g.fillRect(0, 0, CL_PW, CL_PW); g.save(); g.translate(4, 4); g.beginPath(); g.rect(0, 0, 104, 104); g.clip(); CL_DRAW[cat](g, v, z); g.restore();
  g.strokeStyle = '#8d7f66'; g.lineWidth = 1.4; g.strokeRect(4, 4, 104, 104); return c;
}

let CL_PREV = [], CL_CUR = [], CL_WAS = -1;   // 바로 앞 사건과 이번 사건에서 쓴 글(되도록 또 안 나오게), 마지막으로 연 사건
function clPick(L, key) { key = key || (x => x); const fresh = L.filter(x => !CL_PREV.includes(key(x)) && !CL_CUR.includes(key(x))), M = fresh.length ? fresh : L.filter(x => !CL_CUR.includes(key(x))), P = M.length ? M : L, x = P[Math.floor(Math.random() * P.length)]; CL_CUR.push(key(x)); return x; }

Games.clue = function (no) {
  no = CL_CASES[no] ? no : 0;
  const fin = no === CL_LAST, b0 = clBook(), retry = state === 'over' && CL_WAS === no; CL_WAS = no; CL_PREV = CL_CUR; CL_CUR = [];
  if (fin && b0.last < 0) { const pool = CAST.filter(c => !(b0.got >> c.id & 1)); b0.last = (pool.length ? pool : CAST)[Math.floor(Math.random() * (pool.length || CAST.length))].id; save.set('casebook', JSON.stringify(b0)); }   // 놓치거나 다시 해도 같은 아이
  const [title, story] = CL_CASES[no], Q = clMake(no, fin ? CAST[b0.last] : null), { cast, bad, spots, says, par } = Q, facts = [];
  const sorry = fin ? (b0.got >> bad.id & 1 ? '벌써 잡아 봤다고 안심했지?' : '한 번도 안 잡힌 게 수상했지?') + '\n심심할까 봐 만든 사건이었어.' : CL_CASES[no][2];
  // 한마디: 마지막 사건은 줄이 둘이고 그 아이의 자백을 덧붙이지 않는다
  const said = () => { const L = sorry.split('\n'); L[0] = '"' + L[0]; L[L.length - 1] += '"'; return fin ? L : [...L, clSay(CL_VOICE[bad.id][0])]; };
  const cards = cast.map(c => ({ c, out: false, turn: 0, glow: 0, x: 0, y: 0, wait: 0 }));
  let COLS = 4, ROWS = 4, lw = 0, lh = 0, TOP = 90, B = {}, P = {}, S = 1, t = 0, lives = 3, used = 0, slips = 0, calm0 = 0, phase = retry ? 'play' : 'intro', ask = null, press = null, texts = [], shot = 0, result = null, pic = [], picW = 0, note = '', bub = null, over3 = false, done = false;

  function place() {
    if (W === lw && H === lh) return; lw = W; lh = H;
    TOP = ((parseFloat(getComputedStyle($('hud')).paddingTop) || 12) + 74) / scale; const wide = W > 760, x0 = wide ? W / 2 - 520 : W / 2 - 187, extra = 36 + (says.length ? 62 : 0) + (spots.filter(s => !s.dud).length > 6 ? 30 : 0);
    if (wide) { B = { x: x0, y: TOP + extra, w: 600, h: H - TOP - extra - 16 }; P = { x: x0 + 640, y: TOP, w: 400, h: H - TOP - 20 }; }
    else { const ph = 190; P = { x: x0, y: H - ph - 14, w: 374, h: ph }; B = { x: x0, y: TOP + extra, w: 374, h: P.y - 10 - TOP - extra }; }
    // 카드가 가장 크게 보이는 줄 수를 고른다. 열여섯 장이 작은 화면에서도 눌리게 6줄까지 눕힌다
    let best = 0; for (const k of [3, 4, 5, 6]) { if (k > cast.length && k > 3) continue; const r = Math.ceil(cast.length / k), z = Math.min((B.w / k - 4) / 90, (B.h / r - 5) / 120, 1.5); if (z > best * 1.04) { best = z; COLS = k; ROWS = r; } }
    const cw = B.w / COLS, ch = B.h / ROWS; S = best; const gx = Math.min(cw, 90 * S + 14), gy = Math.min(ch, 120 * S + 12);
    cards.forEach((k, i) => { const r = Math.floor(i / COLS), m = Math.min(COLS, cast.length - r * COLS); k.x = B.x + B.w / 2 + (i % COLS - (m - 1) / 2) * gx; k.y = B.y + B.h / 2 + (r - (ROWS - 1) / 2) * gy; }); pic = [];
  }
  place();
  const say = (s, c, y) => { texts = texts.filter(x => x.t < 0.9); texts.push({ s, t: 1.6, c: c || '#ffe27a', y: y || B.y + B.h / 2 }); };
  const left = () => cards.filter(k => !k.out);
  const duds = spots.filter(s => s.dud).length;
  const go = p => { phase = p; calm0 = performance.now() + 180; press = null; };

  // 누를 수 있는 것들. 위에서부터 먼저 찾는다
  function buttons() {
    const L = [], add = (id, x, y, w, h, f, o) => L.push(Object.assign({ id, x, y, w, h, f }, o));
    if (phase === 'reveal' || phase === 'miss') return L;
    if (phase === 'intro') { add('go', P.x + 14, H - 84, P.w - 28, 62, () => { go('play'); beep(500, 0.12, 'triangle', 0.06, 1.5); }, { text: '수사 시작', big: 1 }); return L; }
    if (phase === 'ask') {
      if (ask.done) { add('ok', P.x + 14, H - 80, P.w - 28, 58, () => { go('play'); ask = null; }, { text: '좋아', big: 1 }); return L; }
      const n = ask.opts.length, w = (P.w - 20 - (n - 1) * 8) / n; ask.opts.forEach((v, i) => add('o' + v, P.x + 10 + i * (w + 8), H - 80, w, 58, () => answer(v), { text: v < 0 ? '꽝!' : clName(ask.s.cat, v), dull: v < 0, off: ask.no.includes(v), big: 1, dot: ask.s.cat === 'hc' && v >= 0 ? CAST_HAIR[v] : '' })); return L;   // 머리 색은 단추에도 색 점
    }
    const w = (P.w - 18) / 4; if (phase === 'play') spots.forEach((s, i) => add('s' + i, P.x + (i % 4) * (w + 6), P.y + Math.floor(i / 4) * 64, w, 58, () => search(s), { spot: s, off: s.done }));
    add('point', P.x, P.y + 132, P.w, 56, () => { go(phase === 'point' ? 'play' : 'point'); }, { text: phase === 'point' ? '아직 아니야' : '범인 지목!', red: phase !== 'point', big: 1, off: no === 0 && !facts.length });
    cards.forEach((k, i) => add('c' + i, k.x - 45 * S, k.y - 60 * S, 90 * S, 120 * S, () => tap(k), { card: k }));
    return L;
  }
  const at = (x, y) => buttons().find(b => !b.off && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) || null;

  function search(s) {
    used++; s.done = true; const T = CL_TAGS[s.cat], v = bad[s.cat], z = Math.max(1.5, cv.width / W), photo = Math.random() < CL_PIC; beep(320, 0.1, 'triangle', 0.05, 1.3);
    if (!s.dud && s.set.length > 1) { ask = { s, text: '단서가 반쯤 지워졌다. ' + clName(s.cat, s.set[0]) + ' 아니면 ' + clName(s.cat, s.set[1]) + '!', done: true, no: [] }; go('ask'); return learn(s); }
    const rest = T[2].map((_, i) => i).filter(i => i !== v).sort(() => Math.random() - 0.5).slice(0, 2); let text, why, img, cap;
    if (s.dud && photo) { const k = Math.floor(Math.random() * CL_BAD.length); img = clShot('bad', k, z); cap = CL_BAD[k][0]; why = CL_BAD[k][1]; }
    else if (s.dud) { const d = clPick(CL_DUDS[s.cat], d => d[0]); text = d[0]; why = d[1]; }
    else if (photo) { img = clShot(s.cat, v, z); cap = CL_SHOT[s.cat]; }
    else text = clPick(T[2][v][1]);
    ask = { s, text: text || cap, why, img, cap, opts: [v, ...rest].sort((a, b) => a - b), no: [], done: false, auto: 0 }; if (duds) ask.opts.push(-1); go('ask');
  }
  function answer(v) {
    if (ask.why) {   // 꽝: 간파하면 0.9초 뒤 저절로 넘어가고, 속으면 하트를 잃고 까닭을 듣는다
      ask.done = true; if (v < 0) { say('꽝 간파!', '#8fd9a8'); beep(600, 0.14, 'triangle', 0.06, 1.4); ask.text = '맞다, 꽝! ' + ask.why; ask.auto = 0.9; } else { ask.text = '속았다! ' + ask.why; slip('꽝이었다'); } calm0 = performance.now() + 350; return;
    }
    if (v === bad[ask.s.cat]) { beep(700, 0.16, 'triangle', 0.07, 1.6); const s = ask.s; go('play'); ask = null; learn(s); }
    else { ask.no.push(v); slip(v < 0 ? '진짜 단서였다' : '그건 아닌 것 같다'); calm0 = performance.now() + 180; }
  }
  // 새로 안 사실에 안 맞는 용의자를 차례로 덮는다
  function learn(s) {
    const was = clJudge(facts, says); facts.push(s); const now = clJudge(facts, says), ok = clLeft(cast, facts, says); let n = 0;
    says.forEach((x, i) => { x.ok = now[i]; }); if (was.some((v, i) => v === null && now[i] === false)) say('거짓말을 찾았다!', '#ff9a8a', B.y + 20);
    for (const k of cards) if (!ok.includes(k.c)) { if (!k.out) { k.out = true; k.wait = 0.25 + n++ * 0.09; } } else { k.out = false; k.wait = 0; k.glow = 1.6; }   // 손으로 덮은 아이가 단서에 맞으면 도로 켠다
    if (ok.length === 1) note = '이제 한 명뿐이다!';
  }
  function slip(s) { lives--; slips++; shake(7); beep(150, 0.25, 'sawtooth', 0.06, 0.5); if (s) say(s, '#ff9a8a'); if (lives <= 0) lose(); }
  // 놓쳤다: 범인 말고 모두 덮이고, 범인 얼굴이 크게 보인 뒤 결과창이 뜬다. 지는 순간 센다(봐주기)
  function lose() {
    over3 = no < CL_LAST - 1 && mercy('clue', no); go('miss'); shot = 0; ask = null; texts = [];
    for (const k of cards) if (k.c === bad) k.out = false; else if (!k.out) { k.out = true; k.wait = 0.1 + Math.random() * 0.25; }
  }
  function tap(k) {
    if (phase === 'point') {
      if (k.out) return;   // 덮인 얼굴은 하트를 깎지 않고 무시한다
      if (k.c === bad) return caught(k);
      bub = { k, s: CL_VOICE[k.c.id][1], t: 1.6 }; go('play'); k.out = true; k.wait = 0; return slip('');   // 억울한 아이의 항변이 말풍선으로 뜬다
    }
    if (!facts.length) { say('먼저 조사해 보자!', '#ffe27a', k.y); return; }   // 단서도 없이 덮으면 범인이 사라진다
    k.out = !k.out; k.wait = 0; k.glow = 0; beep(k.out ? 260 : 420, 0.05, 'triangle', 0.05, 1.1);   // 스스로 덮고 되돌리기
  }
  function caught(k) {
    go('reveal'); shot = 0; k.out = false; for (const o of cards) if (o !== k) { o.out = true; o.wait = 0; }
    const m = 1 | (slips ? 0 : 2) | (used <= par ? 4 : 0), b = clBook(), first = !(b.s[no] & 1), fresh = !(b.got >> bad.id & 1); b.s[no] |= m; b.got |= 1 << bad.id; if (fin) b.last = -1; save.set('casebook', JSON.stringify(b));
    const piece = first && !fin ? '쪽지 조각을 주웠다: ' + CL_NOTE[CL_PIECE[no] - 1] + (clSolved(b) ? '\n마지막 사건이 열렸다!' : '') : fresh ? '검거 명단에 새로 올랐다!' : '';
    result = { win: true, stars: [1, m & 2, m & 4], tags: ['검거', slips ? '실수 ' + slips + '번' : '실수 없음', used <= par ? '조사 ' + used + '번' : par + '번 안에'], say: said().join('\n'), note: piece, title: bad.name + ' 검거!', next: no + 1 < CL_CASES.length && (no + 1 < CL_LAST || clSolved(b)) ? no + 1 : -1, go: '다음 사건으로', redo: '범인 바꿔 다시' };
  }
  const score = () => phase === 'reveal' ? 300 + lives * 100 + (spots.length - used) * 100 : 0;

  function update(dt) {
    t += dt; place();
    for (const k of cards) { if (k.wait > 0) { k.wait -= dt; if (k.wait <= 0) beep(260, 0.04, 'triangle', 0.04, 0.8); } else k.turn = clamp(k.turn + (k.out ? 1 : -1) * dt * 5, 0, 1); k.glow = Math.max(0, k.glow - dt); }
    for (const x of texts) x.t -= dt; texts = texts.filter(x => x.t > 0); if (bub && (bub.t -= dt) <= 0) bub = null;
    if (phase === 'ask' && ask.auto > 0 && (ask.auto -= dt) <= 0) { go('play'); ask = null; }
    if (phase === 'reveal') { const was = shot; shot += dt; if (was < 1.3 && shot >= 1.3) { beep(520, 0.5, 'triangle', 0.09, 2); shake(8); for (let i = 0; i < 40; i++) puff(W / 2 + rnd(-80, 80), H * 0.42, rnd(-200, 200), rnd(-320, -40), ['#ffe27a', '#ff9eb8', '#8fd9a8', '#8cc9ff'][i % 4], 1.4, 8, CAST_INK); } if (shot > 3.4 && !done) { done = true; end(result.title, result); } }
    if (phase === 'miss') { shot += dt; if (shot > 3 && !done) { done = true; end('범인이 도망쳤다', Object.assign({ big: '놓쳤다!', say: '범인은 바로 ' + bad.name + '.\n"' + sorry.split('\n')[0] + '"', note: over3 ? '세 번 놓쳤다. 다음 사건이 먼저 들어왔다.' : '' }, over3 ? { pass: no + 1, passGo: '다음 사건으로' } : {})); } }
    hud(title, '♥'.repeat(Math.max(0, lives)) + '♡'.repeat(3 - Math.max(0, lives)) + '  조사 ' + used + '번' + (used <= par ? ', ' + par + '번 안이면 별' : ''));
  }

  function wrap(s, w) { const out = []; let l = ''; for (const p of s.split(' ')) { const n = l ? l + ' ' + p : p; if (l && cx.measureText(n).width > w) { out.push(l); l = p; } else l = n; } out.push(l); return out; }
  function button(b) {
    const y = b.y + (press && press.id === b.id ? 2 : 0); cx.globalAlpha = b.off ? 0.4 : 1; rr(b.x, y, b.w, b.h, 13);
    cx.fillStyle = b.dull ? '#d3c8e6' : b.red ? '#e5484d' : b.spot ? '#5a4580' : '#ffe27a'; cx.fill();
    if (b.red && !b.off && facts.length && clLeft(cast, facts, says).length === 1 && phase === 'play') { cx.strokeStyle = '#fff'; cx.lineWidth = 3 + Math.sin(t * 7) * 1.5; cx.stroke(); }
    cx.textAlign = 'center'; cx.fillStyle = b.red || b.spot ? '#fff' : CAST_INK;
    if (b.spot) { cx.font = "20px 'Do Hyeon',sans-serif"; cx.fillText(CL_TAGS[b.spot.cat][1], b.x + b.w / 2, y + 26); cx.font = "15px 'Do Hyeon',sans-serif"; cx.fillStyle = '#ffe27a'; cx.fillText(CL_TAGS[b.spot.cat][0], b.x + b.w / 2, y + 46); }
    else { let z = 24; do cx.font = z + "px 'Do Hyeon',sans-serif"; while (cx.measureText(b.text).width > b.w - 12 && z-- > 13); cx.fillText(b.text, b.x + b.w / 2, y + b.h / 2 + z * 0.35); }
    if (b.dot) { cx.beginPath(); cx.arc(b.x + 12, y + 12, 6.5, 0, 7); cx.fillStyle = b.dot; cx.fill(); cx.strokeStyle = CAST_INK; cx.lineWidth = 1.6; cx.stroke(); } cx.globalAlpha = 1;
  }
  function sheet(lines, size, h, head) {
    rr(P.x - 4, H - h - 10, P.w + 8, h + 40, 20); cx.fillStyle = '#fff8e6'; cx.fill(); cx.strokeStyle = CAST_INK; cx.lineWidth = 3; cx.stroke(); cx.textAlign = 'center'; let y = H - h + 24;
    if (head) { cx.font = "18px 'Do Hyeon',sans-serif"; cx.fillStyle = '#a2562a'; cx.fillText(head, P.x + P.w / 2, y); y += 32; }
    cx.fillStyle = CAST_INK; for (const l of lines) { cx.font = `700 ${size}px Gaegu,sans-serif`; cx.fillText(l, P.x + P.w / 2, y); y += size * 1.2; }
  }
  function chips(L, y) {
    if (L.length > 6) { const h = Math.ceil(L.length / 2); chips(L.slice(0, h), y); return chips(L.slice(h), y + 31); }   // 여섯을 넘으면 두 줄로
    cx.font = "17px 'Do Hyeon',sans-serif"; let z = 17, w; const sum = () => { cx.font = z + "px 'Do Hyeon',sans-serif"; w = L.map(c => cx.measureText(c.s).width + 16); return w.reduce((a, b) => a + b + 5, -5); }; let all = sum(); while (all > B.w && z > 9) { z--; all = sum(); }
    let x = B.x + B.w / 2 - all / 2; L.forEach((c, i) => { rr(x, y, w[i], 27, 9); cx.fillStyle = c.bg; cx.fill(); cx.fillStyle = c.fg || CAST_INK; cx.textAlign = 'center'; cx.fillText(c.s, x + w[i] / 2, y + 19.5); if (c.cut) { cx.strokeStyle = '#e5484d'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(x + 5, y + 14); cx.lineTo(x + w[i] - 5, y + 14); cx.stroke(); } x += w[i] + 5; });
  }
  function drawCard(k, x, y, s) {
    const i = cards.indexOf(k), f = k.turn, sq = Math.abs(Math.cos(f * Math.PI)); cx.save(); cx.translate(x, y); cx.scale(Math.max(0.04, sq) * (f > 0.5 ? 0.92 : 1), f > 0.5 ? 0.92 : 1); if (f > 0.5) cx.globalAlpha = 0.24;
    if (k.glow > 0 && !k.out) { rr(-49 * s, -64 * s, 98 * s, 128 * s, 9); cx.fillStyle = `rgba(255,226,122,${Math.min(1, k.glow)})`; cx.fill(); }
    if (phase === 'point' && !k.out) { rr(-48 * s, -63 * s, 96 * s, 126 * s, 9); cx.strokeStyle = '#e5484d'; cx.lineWidth = 3 + Math.sin(t * 8); cx.stroke(); }
    cx.drawImage(pic[i], -46 * s, -61 * s, 92 * s, 122 * s);
    if (fin && phase !== 'reveal' && phase !== 'miss' && b0.got >> k.c.id & 1) { const w = 40 * s, h = 17 * s; cx.save(); cx.translate(-30 * s, -50 * s); cx.rotate(-0.2); rr(-w / 2, -h / 2, w, h, 4); cx.fillStyle = '#e5484d'; cx.fill(); cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.font = Math.round(13 * s) + "px 'Do Hyeon',sans-serif"; cx.fillText('검거', 0, 4.6 * s); cx.restore(); }
    cx.restore();
  }
  // 억울한 아이 얼굴 위 말풍선
  function bubble() {
    const k = bub.k; cx.font = '700 22px Gaegu,sans-serif'; const L = wrap(bub.s, 190), w = Math.min(214, Math.max(...L.map(l => cx.measureText(l).width)) + 24), h = L.length * 24 + 16, x = clamp(k.x - w / 2, 8, W - w - 8), y = Math.max(TOP, k.y - 60 * S - h - 10);
    cx.globalAlpha = Math.min(1, bub.t * 3); rr(x, y, w, h, 12); cx.fillStyle = '#fff8e6'; cx.fill(); cx.strokeStyle = CAST_INK; cx.lineWidth = 2.4; cx.stroke();
    const tx = clamp(k.x, x + 16, x + w - 16); cx.beginPath(); cx.moveTo(tx - 7, y + h - 1); cx.lineTo(k.x, y + h + 9); cx.lineTo(tx + 7, y + h - 1); cx.fillStyle = '#fff8e6'; cx.fill(); cx.stroke(); cx.fillRect(tx - 6, y + h - 3, 12, 4);
    cx.fillStyle = CAST_INK; cx.textAlign = 'center'; L.forEach((l, i) => cx.fillText(l, x + w / 2, y + 22 + i * 24)); cx.globalAlpha = 1;
  }
  function draw() {
    place(); const d = cv.width / W; if (!pic.length || picW !== cv.width) { picW = cv.width; const z = Math.max(S, 1.5) * d; pic = cards.map(k => { const c = document.createElement('canvas'); c.width = Math.ceil(92 * z); c.height = Math.ceil(122 * z); const g = c.getContext('2d'); g.setTransform(z, 0, 0, z, z, z); clCard(g, k.c); return c; }); }
    // 불 꺼진 학교, 손전등 불빛
    cx.fillStyle = '#2e2145'; cx.fillRect(-20, -20, W + 40, H + 40); const lx = B.x + B.w / 2 + Math.sin(t * 0.5) * B.w * 0.22, ly = B.y + B.h / 2 + Math.cos(t * 0.37) * B.h * 0.2, r = Math.max(B.w, B.h) * 0.62, gr = cx.createRadialGradient(lx, ly, 20, lx, ly, r); gr.addColorStop(0, 'rgba(255,226,122,.34)'); gr.addColorStop(0.7, 'rgba(255,226,122,.13)'); gr.addColorStop(1, 'rgba(255,226,122,0)'); cx.fillStyle = gr; cx.fillRect(-20, -20, W + 40, H + 40);
    let y = TOP;
    if (says.length) { cx.textAlign = 'center'; cx.font = "17px 'Do Hyeon',sans-serif"; cx.fillStyle = '#d9ccf2'; cx.fillText(says.some(s => s.ok === false) ? '거짓말은 줄 그은 것!' : '목격자 셋, 하나는 거짓말', B.x + B.w / 2, y + 17); chips(says.map(s => ({ s: clName(s.cat, s.v) + (s.not ? ' 아님' : ''), bg: s.ok === true ? '#8fd9a8' : s.ok === false ? '#cbb9b9' : '#fff8e6', cut: s.ok === false })), y + 27); y += 62; }
    if (facts.length) chips(facts.map(f => ({ s: f.set.map(v => clName(f.cat, v)).join('/'), bg: '#ffe27a' })), y + 2); else { cx.textAlign = 'center'; cx.font = "17px 'Do Hyeon',sans-serif"; cx.fillStyle = '#d9ccf2'; cx.fillText('범인의 태그: 아직 모름', B.x + B.w / 2, y + 20); }
    const fin2 = phase === 'reveal' || phase === 'miss';
    for (const k of cards) if (!fin2 || k.c !== bad) drawCard(k, k.x, k.y, S);
    if (fin2) {
      const f = clamp(shot / 1.3, 0, 1), k = cards.find(k => k.c === bad), e = f * f * (3 - 2 * f), bx = k.x + (W / 2 - k.x) * e, by = k.y + (H * 0.44 - k.y) * e, win = phase === 'reveal'; cx.fillStyle = `rgba(20,12,34,${0.72 * f})`; cx.fillRect(-20, -20, W + 40, H + 40);
      cx.fillStyle = 'rgba(255,226,122,.3)'; cx.beginPath(); cx.arc(bx + Math.sin(shot * 9) * 60 * (1 - f), by, 150, 0, 7); cx.fill(); drawCard(k, bx, by, S + (2 - S) * e); cx.textAlign = 'center';
      if (shot < 1.3) { cx.font = "32px 'Do Hyeon',sans-serif"; cx.fillStyle = '#fff'; cx.fillText(win ? '범인은 바로...' : '범인이 도망친다!', W / 2, H * 0.44 - 160); }
      else { cx.save(); cx.translate(W / 2 + 62, H * 0.44 + 52); cx.rotate(-0.16); const z = 0.68 + Math.max(0, 1.5 - shot) * 4; cx.scale(z, z); cx.strokeStyle = win ? '#e5484d' : '#8d79bd'; cx.lineWidth = 6; rr(-82, -36, 164, 66, 10); cx.fillStyle = 'rgba(255,248,230,.88)'; cx.fill(); cx.stroke(); cx.fillStyle = win ? '#e5484d' : '#6d5a99'; cx.font = "48px 'Do Hyeon',sans-serif"; cx.fillText(win ? '검거!' : '놓침!', 0, 15); cx.restore();
        cx.font = '700 26px Gaegu,sans-serif'; cx.fillStyle = '#fff'; let n = 0; for (const t of win ? said() : ['"' + sorry.split('\n')[0] + '"']) for (const l of wrap(t, 340)) cx.fillText(l, W / 2, H * 0.44 + 168 + n++ * 32); }
    } else if (phase === 'intro') {
      cx.font = '700 24px Gaegu,sans-serif'; const L = wrap(fin ? CL_NOTE.join(' ') : story, P.w - 40), how = no === 0 ? ['1. 조사할 곳을 고른다', '2. 단서가 가리키는 태그를 맞힌다', '3. 범인을 지목한다'] : fin ? [b0.got === 65535 ? '모두 한 번씩은 잡혀 봤다. 그래도 있다.' : '한 번도 안 잡힌 아이가 수상하다.'] : says.length && no === 5 ? ['위의 진술 셋 중 하나는 거짓말.', '조사하면 들통난다!'] : no === 2 ? ['이제 꽝 단서가 섞인다.', '태그와 상관없는 것도 있다!'] : duds ? ['꽝 단서가 ' + duds + '개 숨어 있다.'] : ['적게 조사할수록 명탐정!']; sheet([...L, '', ...how], 24, 150 + (L.length + how.length + 1) * 29, '사건 ' + (no + 1) + '. 용의자 ' + cast.length + '명');
    } else if (phase === 'ask') {
      if (ask.img && !ask.done) {   // 사진이 뜨면 글은 사진 이름 한 줄뿐이다
        sheet([], 27, 272, CL_TAGS[ask.s.cat][1] + ' 조사' + (duds ? ': 어떤 태그? 아니면 꽝?' : ': 어떤 태그일까?')); const top = H - 272 + 38; cx.save(); cx.translate(P.x + P.w / 2, top + CL_PW / 2); cx.rotate(-0.03); cx.drawImage(ask.img, -CL_PW / 2, -CL_PW / 2, CL_PW, CL_PW); cx.restore();
        cx.font = "17px 'Do Hyeon',sans-serif"; cx.textAlign = 'center'; cx.fillStyle = '#7a6a54'; cx.fillText(ask.cap, P.x + P.w / 2, top + CL_PW + 22);
      } else { cx.font = '700 27px Gaegu,sans-serif'; const L = wrap(ask.text, P.w - 36); sheet(L, 27, 150 + L.length * 33, CL_TAGS[ask.s.cat][1] + ' 조사' + (ask.done ? '' : duds ? ': 어떤 태그? 아니면 꽝?' : ': 어떤 태그일까?')); }
    }
    else if (phase === 'point') { cx.textAlign = 'center'; cx.font = "26px 'Do Hyeon',sans-serif"; cx.fillStyle = '#fff'; cx.fillText('범인을 톡 눌러!', P.x + P.w / 2, P.y + 60); cx.font = "17px 'Do Hyeon',sans-serif"; cx.fillStyle = '#d9ccf2'; cx.fillText('틀리면 하트가 줄어든다', P.x + P.w / 2, P.y + 90); }
    for (const b of buttons()) if (!b.card) button(b);
    if (bub) bubble();
    drawPuffs(); cx.textAlign = 'center'; for (const x of texts) { cx.globalAlpha = Math.min(1, x.t * 2); cx.font = "30px 'Do Hyeon',sans-serif"; cx.fillStyle = x.c; outline(x.s, W / 2, x.y, CAST_INK); } cx.globalAlpha = 1;
    if (no === 0 && !facts.length && phase === 'play') { cx.font = "22px 'Do Hyeon',sans-serif"; cx.fillStyle = '#ffe27a'; cx.textAlign = 'center'; outline('어디부터 조사할까?', P.x + P.w / 2, P.y - 6, CAST_INK); }
    if (note && phase === 'play' && left().length === 1) { cx.font = "22px 'Do Hyeon',sans-serif"; cx.fillStyle = '#ffe27a'; outline(note, P.x + P.w / 2, P.y - 6, CAST_INK); }
  }
  return {
    update, draw, unit: '점', best: 'case-' + no, score, mid: () => '조사 ' + used + '번',
    down(x, y) { press = performance.now() < calm0 ? null : at(x, y); }, move(x, y) { if (press && !(x >= press.x - 8 && x <= press.x + press.w + 8 && y >= press.y - 8 && y <= press.y + press.h + 8)) press = null; },
    up() { const b = press; press = null; if (b && !over()) b.f(); }, key() {},
    test: { Q, facts, buttons, cards, st: () => ({ phase, lives, used, slips, S, B, P, TOP, COLS, ROWS, over3, retry }), press: id => { const b = buttons().find(b => b.id === id); if (b && !b.off) b.f(); return !!b; }, right: () => 'o' + (ask.why ? -1 : bad[ask.s.cat]), ask: () => ask, tap, caught: () => caught(cards.find(k => k.c === bad)), bub: () => bub, result: () => result },
  };
};

// 사건 수첩: 사건 고르기, 수상한 쪽지, 검거 명단
function files() {
  guard(); state = 'menu'; cancelAnimationFrame(raf); for (const e of ['cv', 'hud', 'panel', 'map', 'album', 'desk', 'menu']) $(e).hidden = true; $('files').hidden = false;
  const b = clBook(), open = clOpen(b), now = b.s.reduce((a, m, i) => open[i] && !(m & 1) ? i : a, -1);
  $('filestars').textContent = '별 ' + b.s.reduce((a, m) => a + clStars(m), 0) + '/' + b.s.length * 3; $('ace').hidden = !(b.s[CL_LAST] & 1);
  $('cases').innerHTML = CL_CASES.map((c, i) => '<button data-case="' + i + '"' + (open[i] ? '' : ' disabled') + (i === now ? ' class="now"' : '') + '><s>' + (i + 1) + '</s><b>' + (open[i] ? c[0] : '???') + '<em>' + (open[i] ? c[3] + '명' + (c[4] ? ', 흐린 단서' : '') + (c[5] ? ', 거짓말' : '') + (c[7] ? ', 꽝 ' + c[7] : '') : i === CL_LAST ? '쪽지를 다 모으면' : c[3] + '명' + (c[4] ? ', 흐린 단서' : '') + (c[5] ? ', 거짓말' : '') + (c[7] ? ', 꽝 ' + c[7] : '')) + '</em></b><i>' + [0, 1, 2].map(k => '<u' + (b.s[i] >> k & 1 ? ' class="on"' : '') + '></u>').join('') + '</i></button>').join('');
  const found = CL_NOTE.map((_, p) => !!(b.s[CL_PIECE.indexOf(p + 1)] & 1));   // 푼 사건이 곧 조각이다
  $('notehd').textContent = '수상한 쪽지 ' + found.filter(Boolean).length + '/' + CL_NOTE.length;
  $('scrap').innerHTML = CL_NOTE.map((w, p) => found[p] ? '<span class="on" style="--r:' + ((hash(p + 5) - 0.5) * 3).toFixed(1) + 'deg">' + w + '</span>' : '<span></span>').join('');
  $('gotn').textContent = '검거 명단 ' + CAST.filter(c => b.got >> c.id & 1).length + '/' + CAST.length;
  $('caught').innerHTML = CAST.map(() => '<canvas width="180" height="240"></canvas>').join('');
  [...$('caught').children].forEach((c, i) => { const g = c.getContext('2d'); g.scale(2, 2); if (b.got >> i & 1) return clCard(g, CAST[i]); inkLine(g, inkBox(2, 2, 86, 116), i, '#46356b', '#6d5a99', 2); g.fillStyle = '#8d79bd'; g.textAlign = 'center'; g.font = "52px 'Do Hyeon',sans-serif"; g.fillText('?', 45, 78); });
  const cur = $('cases').querySelector('.now'); if (cur) cur.scrollIntoView({ block: 'nearest' });
}
$('cases').onclick = e => { const b = e.target.closest('[data-case]'); if (b && !b.disabled) start('clue', +b.dataset.case); };
$('filesback').onclick = () => menu();
