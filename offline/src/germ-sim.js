// 꼬물이는 시키는 대로: 셈. 그림도 화면도 모른다. 노드에서 그대로 돌아 봇이 잰다(test/germ-sim.cjs).
// 접시는 360×400, 한 걸음은 1/30초. 씨앗이 같으면 늘 같은 일이 난다. 바깥 이름은 모두 GE_나 ge로 시작한다.
const GE_W = 360, GE_H = 400, GE_DT = 1 / 30, GE_R = 9, GE_MAX = 80;
const GE_WHEN = { al: { w: '늘' }, li: { w: '빛 옆이면' }, re: { w: '빨강 옆이면' }, bl: { w: '파랑 옆이면' }, fr: { w: '친구 옆이면' }, st: { w: '낯선 것 옆이면' }, fu: { w: '배부르면' } };
const GE_DO = { go: { w: '따라간다' }, ru: { w: '도망간다' }, ea: { w: '먹는다' }, di: { w: '나눈다' }, mr: { w: '빨강 뿜는다' }, mb: { w: '파랑 뿜는다' }, ro: { w: '돌이 된다' }, gl: { w: '빛난다' } };
// 얼마나 멀리서 아나. 대상의 가장자리까지 잰다. 한번 알아챈 것은 그보다 조금 멀어져도 안 놓친다(GE_KEEP). 불이 깜빡이지 않게
const GE_SEE = { li: 110, re: 80, bl: 48, fr: 60, st: 80 }, GE_GLOW = 45, GE_KEEP = 1.18;
const GE_GO = 56, GE_RUN = 74, GE_SPIN = 5.6;   // 따라가는 빠르기, 도망가는 빠르기, 꼬리를 쫓아 도는 빠르기(라디안)
const GE_CHEW = 0.55, GE_GULP = 8, GE_PUFF = 0.6, GE_SMELL = 3.6, GE_LINGER = 6, GE_PACK = 1;   // 한 입 씹는 시간, 세균을 통째로 삼키는 시간, 향기를 뿜는 사이, 향기가 남는 시간, 받은 불이 남는 시간, 친구 몇과 붙어 있으면 남이 못 먹나
// 실패 까닭
const GE_WHY = {
  still: '아무도 안 움직였다. 시킨 게 없다.',
  idle: '시킨 일이 있는데, 그럴 일이 없었다.',
  soap: '비누 쪽으로 씩씩하게 걸어갔다.',
  stone: '전부 그 자리에서 돌이 됐다.',
  hungry: '배고파서 못 나눴다.',
  time: '다 하기 전에 종이 쳤다.',
  bell: '다 먹기 전에 종이 쳤다.',
  bite: '친구를 먹어 버렸다. 시킨 대로.',
  flood: '접시가 넘쳤다. 펑펑쌤이 뛰어온다.',
  mold: '곰팡이가 이겼다.',
  sprout: '새싹이 거품을 먹었다.',
  dark: '한꺼번에 켜진 적이 없다.',
  few: '남은 꼬물이가 모자란다.',
  tail: '모두 자기 꼬리를 쫓느라 바빴다.',
  mouth: '눈앞에 두고 입만 벌렸다.',
  lamp: '빛을 기다리다가 꾸벅 졸았다.',
  quiet: '한참 멈춰 있어서 정리했다.',
  blink: '혼자 켠 불은 금방 꺼졌다.',
  less: '세어 보니 저쪽이 더 많다.',
  draw: '세어 보니 똑같다.',
  stiff: '너무 많이 굳어서 모자란다.',
  bump: '피하다가 비누에 부딪혔다.',
  dim: '다 켜졌는데 오래 못 버텼다.',
  roam: '한참 돌아다녔는데 아무 일이 없었다.'
};
// 사고 일지. 차례가 곧 기록의 비트다
const GE_OOPS = [
  { id: 'tail', name: '꼬리잡기', tip: '따라갈 것이 없으면?' },
  { id: 'stone', name: '전원 정지', tip: '다 같이 굳으면' },
  { id: 'bite', name: '한 입 친구', tip: '친구 옆에서 하면 안 되는 일' },
  { id: 'soap', name: '비누 행진', tip: '파란 것을 좋아하면' },
  { id: 'flood', name: '접시 넘침', tip: '먹고 나누고 먹고 나누고' },
  { id: 'fast', name: '단식 투쟁', tip: '빈속으로는' },
  { id: 'snot', name: '콧물바다', tip: '뿜고 또 뿜으면' },
  { id: 'cheer', name: '무한 응원', tip: '부르고 따라가고' },
  { id: 'apart', name: '서로 도망', tip: '친구가 무서우면' },
  { id: 'night', name: '밤새 불', tip: '끄는 사람이 없으면' },
  { id: 'jail', name: '돌벽 감옥', tip: '너무 가까이서 굳으면' },
  { id: 'rest', name: '열중쉬어', tip: '아무것도 안 시키면' }
];
function geRnd(a) {   // 씨앗 난수
  a = (a * 2654435761) >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const GE_KEY = {}; for (const k of [...Object.keys(GE_WHEN), ...Object.keys(GE_DO)]) GE_KEY[k] = k;   // 저장이나 다른 일꾼에게서 온 글자는 견주는 데 느려서 같은 뜻의 붙박이 글자로 바꾼다
const geClean = p => (Array.isArray(p) ? p : []).map(r => (r && GE_WHEN[r[0]] && GE_DO[r[1]] ? [GE_KEY[r[0]], GE_KEY[r[1]]] : null));   // 반쪽 줄은 없는 줄. 줄 번호는 그대로 둔다
const geRows = p => geClean(p).filter(Boolean).length;
const geClamp = (v, a, b) => Math.max(a, Math.min(b, v));
const geBend = a => { a %= 6.2832; return a > 3.1416 ? a - 6.2832 : a < -3.1416 ? a + 6.2832 : a; };

// ---- 실험 열둘. make는 배치, rule은 한 걸음마다 목표를 재는 일. 자리는 모두 접시 칸
const geBlob = (s, n, x, y, w, more) => { for (let i = 0; i < n; i++) { const a = i * 2.4 + s.r(), d = w * Math.sqrt((i + 0.5) / n); s.cell({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, ...more }); } };
const geSec = v => v.toFixed(1) + '초';
const GE_DRIP = 1.5;   // 3번에서 국물이 저절로 떨어지는 사이(초)
// use: 이 실험에서 손이 하는 일. k: light 빛, tap 톡, free 써도 되고 안 써도 됨, none 안 씀. path는 시범을 보이는 빛의 길
const GE_LABS = [
  {
    name: '첫 꼬물이', use: { k: 'light', w: '빛으로 병까지 끌고 간다', path: [[140, 287], [200, 60]] }, who: 8, open: '움직였다! 아니, 안 움직였다.', goal: '세 마리를 병에 넣기', rows: 1, spin: 9.4, when: ['al', 'li'], do: ['go'], ans: [['li', 'go']],
    win: '시키는 대로 했다. 딱 그대로.', hint: '늘 따라가라니까 따라갈 게 없대. 불빛은 있는데.', time: 40,
    hand: '고리는 맞아. 빛을 꼬물이 옆에 켜고 천천히 끌어 봐.',
    bonus: { w: '셋을 2초 안에 한꺼번에 넣기', ok: s => s.last - s.first <= 2, now: s => s.gone ? geSec(s.last - s.first) : '' },
    make(s) { s.need = 3; s.cell({ x: 55, y: 170 }); s.cell({ x: 60, y: 345 }); s.cell({ x: 305, y: 345 }); s.goal('jar', 200, 52, 28); }
  },
  {
    name: '떡볶이 국물', use: { k: 'free', w: '손은 안 써도 된다. 빛으로 몰아도 된다' }, who: 13, open: '책상에 흘렸다. 아깝다.', goal: '빨간 얼룩 다 먹기', rows: 2, when: ['al', 'li', 're'], do: ['go', 'ea'], ans: [['re', 'go'], ['re', 'ea']],
    win: '나보다 잘 먹는다.', hint: '입만 있으면 뭐 해. 거기까지 가야 먹지.', time: 40,
    hand: '고리는 맞아. 배고프니까 조금만 더 기다려.', also: [[['re', 'go'], ['al', 'ea']], [['li', 'go'], ['al', 'ea']], [['li', 'go'], ['re', 'ea']]],
    bonus: { w: '다섯 마리 다 다섯 입 넘게 먹기', ok: s => s.m.every(m => m.ate >= 5), now: s => s.m.filter(m => m.ate >= 5).length + '/5마리' },
    make(s) {
      geBlob(s, 5, 76, 326, 24);
      for (const [x, y] of [[112, 300], [172, 322], [234, 318], [290, 286], [288, 226], [230, 200], [168, 206], [108, 184], [84, 126], [134, 84], [196, 78], [258, 74]]) for (const d of [-13, 13]) s.spot('r', x + d + s.r() * 10 - 5, y + d + s.r() * 10 - 5, { food: 2 });
      s.need = 48;
    },
    rule(s) { s.got = s.ate; if (!s.spots.some(p => p.food)) s.end(1); }, late: 'bell'
  },
  {
    name: '스물네 마리', use: { k: 'tap', w: '손은 안 써도 된다. 톡톡 치면 빨라진다' }, who: 7, open: '우리 반은 열여섯. 여덟이 더 필요해.', goal: '스물네 마리로 늘리기', rows: 3, tap: true, when: ['al', 're', 'fu'], do: ['go', 'ea', 'di'], ans: [['re', 'go'], ['re', 'ea'], ['al', 'di']],
    win: '세 번 셌다. 스물넷 맞아.', hint: '먹어야 나눈대. 찾아가고, 먹고, 나누고.', time: 45,
    hand: '고리는 맞아. 배고픈 애 옆을 톡톡 치면 더 빨라.', also: [[['re', 'go'], ['al', 'ea'], ['al', 'di']], [['re', 'go'], ['re', 'ea'], ['fu', 'di']], [['re', 'go'], ['al', 'ea'], ['fu', 'di']], [['re', 'go'], ['re', 'ea'], ['re', 'di']], [['re', 'go'], ['al', 'ea'], ['re', 'di']]],
    bonus: { w: '31초 남기기', ok: s => s.left >= 31, now: s => '남은 ' + Math.floor(s.left) + '초' },
    make(s) {
      s.need = 24; geBlob(s, 8, 180, 200, 130); for (let i = 0; i < 2; i++) s.spot('r', 120 + i * 120, 130 + s.r() * 140, { food: 1 });
    },
    // 국물은 저절로도 떨어진다. 고리만 맞으면 손 없이 끝까지 간다. 톡 치면 더 빨라 별을 받는다
    rule(s, T) {
      s.got = s.live(0); if (s.got >= s.need) return s.end(1);
      T.drip = (T.drip === undefined ? 1 : T.drip) - GE_DT; if (T.drip > 0) return; T.drip = GE_DRIP;
      let x, y, k = 0; do { x = 30 + s.r() * 300; y = 40 + s.r() * 320; } while (k++ < 12 && s.m.some(m => (m.x - x) ** 2 + (m.y - y) ** 2 < 40 * 40));
      s.spot('r', x, y, { food: 1 }); s.ev.push({ k: 'drop', x, y, id: 0, auto: 1 });
    }
  },
  {
    name: '비누 조심', use: { k: 'light', w: '빛으로 비누 사이를 끌고 간다', path: [[72, 340], [70, 190], [190, 60], [318, 46]] }, who: 15, open: '비누다. 침착해.', goal: '비누 사이를 지나 병까지 여덟 마리', rows: 2, when: ['al', 'li', 'bl'], do: ['go', 'ru'], ans: [['bl', 'ru'], ['li', 'go']],
    win: '봐, 괜찮잖아.', hint: '위에 있는 줄부터 듣는대. 뭐가 더 급한지 봐.', time: 45,
    hand: '고리는 맞아. 비누가 지나간 다음에 빛을 옮겨. 천천히.',
    bonus: { w: '여덟 마리를 3초 안에 몰아넣기', ok: s => s.last - s.first <= 3, now: s => s.gone ? geSec(s.last - s.first) : '' },
    make(s) {
      s.need = 8; geBlob(s, 12, 70, 345, 40); s.goal('jar', 322, 38, 32);
      const b = (x, y, vx, vy, box) => s.soap.push({ x, y, r: 12, vx: vx || 0, vy: vy || 0, box, id: 900 + s.soap.length });
      for (const i of [0, 2, 3, 4]) b((i % 2 ? 180 : 25) + s.r() * 155, 290 - (i >> 1) * 105, (i & 2 ? -1 : 1) * 30, 0);
    }
  },
  {
    name: '이리 와', use: { k: 'none', w: '손은 안 쓴다. 지켜본다' }, who: 10, open: '하나가 찾으면 다 같이 와야지.', goal: '숨은 파란 우유 다 먹기', rows: 4, quiet: 30, when: ['al', 're', 'bl'], do: ['go', 'ru', 'ea', 'mr'], ans: [['bl', 'ea'], ['bl', 'mr'], ['re', 'go'], ['al', 'ru']],
    win: '부르니까 다 왔다.', hint: '찾은 애가 혼자 먹고 있어. 불러야 오지.', time: 45,
    hand: '고리는 맞아. 찾을 때까지 기다리면 돼. 이리 와서 기다려.',
    also: [[['bl', 'go'], ['bl', 'ea'], ['al', 'ru']], [['bl', 'go'], ['al', 'ea'], ['al', 'ru']], ...['al mr', 'bl mr', 're go'].flatMap(x => ['al', 'bl'].map(e => [['bl', 'go'], x.split(' '), [e, 'ea'], ['al', 'ru']])), [['al', 'ea'], ['bl', 'mr'], ['re', 'go'], ['al', 'ru']]],
    bonus: { w: '우유 하나에 여섯 마리 모으기', ok: s => s.crowd >= 6, now: s => (s.crowd || 0) + '/6마리' },
    make(s) {
      geBlob(s, 12, 180, 200, 40); const at = [[62, 70], [298, 78], [292, 330], [64, 326]], k = Math.floor(s.r() * 4);
      for (let i = 0; i < 3; i++) { const p = at[(k + i) % 4]; s.spot('b', p[0] + s.r() * 20 - 10, p[1] + s.r() * 20 - 10, { food: 20, r: 18, a: 0.35, see: 0.3, faint: 1, heavy: 3 }); }
      s.need = 60; s.crowd = 0;
    },
    rule(s) {
      if (s.n % 5 === 0) for (const p of s.spots) if (p.food) s.crowd = Math.max(s.crowd, s.m.filter(m => (m.x - p.x) ** 2 + (m.y - p.y) ** 2 < 3600).length);
      s.got = s.ate; if (!s.spots.some(p => p.food)) s.end(1); }, late: 'bell'
  },
  {
    name: '낯선 손님', use: { k: 'light', w: '빛으로 손님을 꾀어 개수구로', path: [[72, 329], [150, 125], [290, 318]] }, who: 11, open: '내 과자에 누가 있어. 한 입만 먹으라고 했는데.', goal: '낯선 세균 열 마리를 개수구로', rows: 2, when: ['al', 'li', 'st'], do: ['go', 'ru', 'mr'], ans: [['li', 'go'], ['al', 'mr']],
    win: '줄 서서 나갔다.', hint: '손님을 눌러 봐. 빨간 걸 따라간다고 써 있어.', time: 45, foe: [['re', 'go']],
    hand: '고리는 맞아. 손님이 따라붙을 때까지 기다렸다 가.', also: [[['li', 'go'], ['li', 'mr']], [['li', 'go'], ['st', 'mr']], [['li', 'ru'], ['li', 'mr']]],
    bonus: { w: '한 줄로 세워 3초 안에 열 마리 내보내기', ok: s => s.last - s.first <= 3, now: s => s.gone ? geSec(s.last - s.first) : '' },
    make(s) { s.need = 10; geBlob(s, 3, 70, 330, 18); geBlob(s, 6, 90, 110, 42, { team: 1 }); geBlob(s, 4, 250, 90, 34, { team: 1 }); s.goal('drain', 292, 322, 30, { take: 1 }); s.props.push({ k: 'snack', x: 170, y: 100 }); },
    rule(s) { if (s.got >= s.need) s.end(1); }
  },
  {
    name: '벽의 금', use: { k: 'light', w: '빛으로 벽의 금까지 끌고 간다', path: [[183, 330], [180, 172]] }, who: 0, open: '소리 안 질렀어!!!!!', goal: '벽돌 벽의 금 메우기', rows: 2, when: ['al', 'li', 're', 'fr'], do: ['go', 'ru', 'ro'], ans: [['li', 'go'], ['re', 'ro']],
    win: '벽이 튼튼해졌다!!!!!', hint: '굳는 건 한 번뿐이야!!! 금 안은 빨갛던데!!!', time: 45, rocks: 1,
    hand: '고리는 맞아!!! 금 앞에서 빛을 잠깐 멈춰!!!', also: [[['li', 'ru'], ['re', 'ro']], [['al', 'ru'], ['re', 'ro']]],
    bonus: { w: '한 마리는 벽 너머로 보내기', ok: s => s.m.some(m => !m.stone && m.y < 150), now: s => s.m.filter(m => !m.stone && m.y < 150).length + '/1마리' },
    make(s) {
      const G = [70, 180, 290], h = 34, y = 150; let x = 0; geBlob(s, 14, 180, 330, 46); s.need = 6;
      for (const g of G) { s.walls.push({ x, y, w: g - 20 - x, h, c: 'brick' }); x = g + 20; s.goal('crack', g, y + h / 2, 46, { need: 2 }); s.spot('r', g, y + h / 2, { r: 7, a: 0.45, see: 0.4, faint: 1, nail: 1 }); }
      s.walls.push({ x, y, w: GE_W - x, h, c: 'brick' });
    },
    rule(s) {
      s.got = 0;
      for (const g of s.goals) { g.got = Math.min(g.need, s.m.filter(m => m.stone && (m.x - g.x) ** 2 + (m.y - g.y) ** 2 < g.r * g.r).length); s.got += g.got; if (g.got >= g.need && !g.done) { g.done = 1; s.ev.push({ k: 'goal', x: g.x, y: g.y, id: 0 }); s.spots = s.spots.filter(p => !(p.nail && p.x === g.x)); } }
      if (s.got >= s.need) s.end(1); else if (s.got + s.live(0) < s.need) s.doom('stone');
    }
  },
  {
    name: '정전', use: { k: 'light', w: '빛으로 어두운 애를 비춘다', path: [[60, 70], [300, 70], [300, 320], [60, 320]] }, who: 2, open: '불 꺼졌어? 자도 돼?', goal: '온 접시를 한꺼번에 밝히기', rows: 2, when: ['al', 'li', 'fr'], do: ['go', 'ru', 'gl'], ans: [['li', 'gl'], ['al', 'ru']],
    win: '눈부셔서 못 자겠다...', hint: '혼자 켠 불은 금방 꺼져... 옮겨 붙은 건 오래가던데...', time: 40, dark: 1,
    hand: '고리는 맞아... 어두운 애부터 하나씩 비춰...', also: [[['li', 'go'], ['li', 'gl']]],
    bonus: { w: '손전등은 5초만 켜기', ok: s => s.lampT <= 5, now: s => geSec(s.lampT) + '/5초' },
    make(s) { s.need = 20; for (let i = 0; i < 20; i++) s.cell({ x: 42 + (i % 4) * 92 + s.r() * 12 - 6, y: 40 + (i >> 2) * 80 + s.r() * 12 - 6, slow: 0.6 }); },
    rule(s, T) { s.got = s.m.filter(m => m.glow).length; T.hold = s.got >= s.need ? T.hold + GE_DT : 0; if (T.hold) T.full = 1; s.hold = T.hold ? Math.max(0, 1.5 - T.hold) : 0; if (T.hold > 1.5) s.end(1); }, late: 'dark'
  },
  {
    name: '곰팡이', use: { k: 'light', w: '빛으로 곰팡이를 몰아 준다', path: [[310, 60], [230, 100], [190, 90]] }, who: 1, open: '내 빵에 핀 곰팡이가 제일 크다. 좋은 거 아니야?', goal: '곰팡이 모두 없애기', rows: 3, when: ['al', 'li', 'st', 'fr'], do: ['go', 'ru', 'ea', 'di'], ans: [['st', 'go'], ['st', 'ea'], ['al', 'di']],
    win: '없애는 것도 내가 1등.', hint: '저건 빛을 싫어해. 몰아 주면 내 꼬물이가 1등으로 먹지.', time: 45, foe: [['li', 'ru'], ['fr', 'ru'], ['al', 'di']],
    hand: '고리는 맞아. 곰팡이 뒤에서 비춰서 내 쪽으로 몰아. 1등으로.', also: [[['st', 'go'], ['al', 'ea'], ['al', 'di']], [['st', 'go'], ['st', 'ea'], ['st', 'di']], [['st', 'go'], ['al', 'ea'], ['st', 'di']]],
    bonus: { w: '25초 남기기', ok: s => s.left >= 25, now: s => '남은 ' + Math.floor(s.left) + '초' },
    make(s) { geBlob(s, 5, 180, 230, 28); for (const [x, y] of [[50, 50], [165, 60], [285, 60], [75, 160], [270, 165], [170, 135]]) s.cell({ x: x + s.r() * 20, y: y + s.r() * 20, team: 1, feed: 29, fed: -s.r() * 6, slow: 0.7 }); s.need = 6; s.props.push({ k: 'bread', x: 180, y: 140 }); },
    rule(s) { const n = s.live(1); s.need = s.ate + n; s.got = s.ate; if (!n) s.end(1); else if (s.m.length >= 30) { s.oops.push('flood'); s.ev.push({ k: 'oops', x: 180, y: 60, id: 'flood' }); s.end(-1, n > s.m.length / 2 ? 'mold' : 'flood'); } }, late: 'mold'
  },
  {
    name: '새싹 지키기', use: { k: 'light', w: '빛으로 새싹 위에 모은다', path: [[81, 209], [180, 290]] }, who: 12, open: '비누 구름이 몰려온다. 새싹이 하나 있는데.', goal: '비누 물결에서 새싹 지키기', rows: 3, when: ['al', 'li', 'bl', 'fr'], do: ['go', 'ru', 'ro'], ans: [['li', 'go'], ['bl', 'ro']],
    win: '새싹은 몰랐다.', hint: '구름은 산에 걸리잖아. 미리 굳으면 산이 엉뚱한 데 생겨.', time: 40, rocks: 1,
    hand: '고리는 맞아. 새싹 바로 위에 모아 두고 구름을 기다려.', also: ['al go', 'al ru', 'fr go', 'fr ru', 'bl go', 'bl ru', 'li ro', 'fr ro'].map(x => [['li', 'go'], x.split(' '), ['bl', 'ro']]),   // 남는 줄에 무엇을 더해도 통한다
    bonus: { w: '세 마리는 안 굳고 남기기', ok: s => s.live(0) >= 3, now: s => s.live(0) + '/3마리' },
    make(s) { geBlob(s, 16, 80, 210, 42); s.props.push({ k: 'sprout', x: 180, y: 345 }); s.wave = 0; s.waves = 3; s.need = 15; },
    rule(s) {
      const P = s.props[0];
      if (s.wave < 3 && s.t > 8 + s.wave * 7) { for (let i = 0; i < 5; i++) { const x = 30 + i * 75 + s.r() * 20 - 10, y = -14 - s.r() * 40, d = Math.hypot(P.x - x, P.y - y); s.soap.push({ x, y, r: 13, vx: (P.x - x) / d * 44, vy: (P.y - y) / d * 44, wave: 1, id: 900 + s.wave * 5 + i }); } s.wave++; s.ev.push({ k: 'wave', x: 180, y: 0, id: s.wave }); }
      s.got = s.wave * 5 - s.soap.length;
      if (s.soap.some(p => (p.x - P.x) ** 2 + (p.y - P.y) ** 2 < 26 * 26)) s.end(-1, 'sprout'); else if (s.wave > 2 && !s.soap.length) s.end(1);
    }
  },
  {
    name: '길잡이와 일꾼', use: { k: 'light', w: '빛으로 길잡이를 끌고 다닌다', path: [[180, 330], [64, 215], [180, 85], [298, 190]] }, who: 6, open: '높은음~ 낮은음~ 둘이 불러야 노래지~', goal: '얼룩 세 곳 지우기', kinds: 2, rows: [2, 2], when: [['al', 'li'], ['re', 'bl', 'fr']], do: [['go', 'mr'], ['go', 'ea']], ans: [[['li', 'go'], ['al', 'mr']], [['bl', 'ea'], ['re', 'go']]],
    win: '둘이라서 됐다~', hint: '일꾼은 빛을 못 봐~ 길잡이가 뭘 흘리면 따라갈 텐데~', time: 45,
    hand: '고리는 맞아~ 길잡이를 얼룩 위에 세워 두고 기다려~', also: [[[['li', 'go'], ['li', 'mr']], [['bl', 'ea'], ['re', 'go']]]],
    bonus: { w: '27초 남기기', ok: s => s.left >= 27, now: s => '남은 ' + Math.floor(s.left) + '초' },
    make(s) { geBlob(s, 2, 180, 300, 12); geBlob(s, 9, 180, 340, 34, { kind: 1 }); for (const [x, y] of [[64, 210], [180, 70], [300, 190]]) s.spot('b', x, y, { food: 9, r: 20 }); s.need = 27; },
    rule(s) { s.got = s.ate; if (!s.spots.some(p => p.food)) s.end(1); }
  },
  {
    name: '대청소 날', use: { k: 'light', w: '빛으로 창문까지 끌고 간다', path: [[286, 320], [80, 300], [80, 165], [288, 60]] }, who: 8, open: '내일 과학실을 소독한대. 보내 줘야 해.', goal: '서른 마리 가운데 스무 마리를 창문으로', rows: 3, when: ['al', 'li', 're', 'bl', 'fr', 'st', 'fu'], do: ['go', 'ru', 'ea', 'di', 'mr', 'mb', 'ro', 'gl'], ans: [['bl', 'ru'], ['li', 'go']],
    win: '스무 마리. 두 번 셌어.', hint: '비누 조심하고, 빛 따라가고. 전에 다 해 본 거야.', time: 45, last: 1,
    hand: '고리는 맞아. 물결이 오면 빛을 멈추고, 지나가면 움직여.', also: [[['li', 'go'], ['bl', 'ro']]],
    bonus: { w: '셋까지만 잃기', ok: s => s.popped + s.stones + s.bitten <= 3, now: s => '잃은 꼬물이 ' + (s.popped + s.stones + s.bitten) + '/3' },
    make(s) {
      s.need = 20; s.wave = 0; s.waves = 3; geBlob(s, 30, 282, 322, 56, { slow: 0.75 }); s.goal('window', 292, 50, 36, { take: 0 }); s.walls.push({ x: 210, y: 208, w: 150, h: 14, c: 'desk' });
    },
    // 비누 물결 셋. 바닥에서 두 번, 마지막은 창문 앞을 가로지른다. 잔거품이라 가까이 와야 보이고, 무리가 있는 쪽으로 천천히 휜다
    rule(s) {
      const A = s.m.filter(m => !m.stone), cx = A.reduce((a, m) => a + m.x, 0) / (A.length || 1), cy = A.reduce((a, m) => a + m.y, 0) / (A.length || 1), at = [4, 9, 17], t0 = Math.min(s.lit0 === undefined ? s.t : s.lit0, 8);   // 물결은 빛을 처음 켠 때부터 센다. 생각하는 아이를 8초까지 기다려 준다
      if (s.wave < 3 && s.t - t0 > at[s.wave]) {
        const last = s.wave === 2;
        for (let i = 0; i < 4; i++) { const f = (i - 1.5) * 30 + s.r() * 16 - 8, x = last ? -14 - s.r() * 50 : geClamp(cx + f, 16, GE_W - 16), y = last ? geClamp(70 + f * 0.7, 14, 180) : GE_H + 14 + s.r() * 50; s.soap.push({ x, y, r: 8, see: 0.6, vx: last ? 46 : 0, vy: last ? 0 : -46, wave: 1, id: 901 + s.wave * 10 + i }); }
        s.wave++; s.ev.push({ k: 'wave', x: last ? 0 : 180, y: last ? 60 : GE_H, id: s.wave });
      }
      for (const p of s.soap) { const a = Math.atan2(p.vy, p.vx), d = geBend(Math.atan2(cy - p.y, cx - p.x) - a); if (Math.abs(d) < 1.5) { const b = a + geClamp(d, -0.3, 0.3) * GE_DT; p.vx = Math.cos(b) * 46; p.vy = Math.sin(b) * 46; } }
      if (s.got >= s.need) s.end(1); else if (s.got + s.live(0) < s.need) s.doom();
    }
  }
];
// 대회용 고리는 네 줄이고, 아래 두 줄(GE_BASE)은 누구나 이미 끼워져 있다. 위의 GE_CUP.rows줄로 성격을 짠다. geSim의 duel에는 위의 줄만 넘긴다
const GE_CUP = { rows: 2, when: ['al', 're', 'bl', 'fr', 'st'], do: ['go', 'ru', 'mr', 'ro'] }, GE_BASE = [['al', 'ea'], ['al', 'di']];
// 배양 대회의 친구들. id는 우리 반 번호. dish: { c: 떨어지는 국물 'r' 빨강 'b' 파랑 'rb' 번갈아, soap: 떠다니는 비누 }, tip: 접시를 알리는 한 줄, weak: 약점 귀띔, bit: 이긴 친구 기록의 비트. 쉬운 친구부터 늘어놓는다. 차례를 바꿔도 bit는 그대로 둔다(저장이 이어진다)
const GE_PALS = [
  [6, 'al ru,fr mr', 'rb', 0, '빨강은 높은음~ 파랑은 낮은음~', '발길 닿는 대로 다닌다. 비누도 없는데 국물을 자주 지나친다.', 15],
  [1, 'st go,al go', 'rb', 0, '두 국물 다 자기 거라고 한다.', '따라올 상대가 없으면 제자리에서 돈다.', 3],
  [10, 'al mr,fr go', 'b', 0, '파란 우유 접시. 빨간 냄새는 부르는 소리다.', '모여서 냄새만 피운다. 우유 쪽은 안 본다.', 8],
  [14, 'fr go,st go', 'rb', 1, '비누 하나가 굴러다닌다. 그게 웃기대.', '몰려다니느라 멀리 있는 국물은 못 본다.', 5],
  [2, 'fr go,st mr', 'b', 0, '파란 우유 접시. 자기 전에 마신다.', '친구 옆에서 잠만 잔다. 우유가 떨어져도 안 일어난다.', 1],
  [7, 'al go,fr mr', 'rb', 0, '빨강 하나, 파랑 하나. 정확히 번갈아.', '정확히 제자리만 돈다. 국물이 앞에 떨어져야 마신다.', 13],
  [12, 'al ru', 'b', 2, '비누 둘이 구름처럼 떠다닌다. 국물은 파랑.', '아무 데나 떠다닌다. 우유를 찾아가지는 않는다.', 9],
  [4, 'st ro,re go', 'r', 3, '...빨간 국물. 비누 셋.', '돌은 세지 않는다. 낯선 애가 오면 저 혼자 굳는다.', 11],
  [13, 're go,al ru', 'r', 1, '빨간 국물에 비누 하나. 비누도 먹고 싶다.', '빨간 것이면 냄새에도 달려간다. 싸움은 안 한다.', 4],
  [3, 'bl go,al ru', 'b', 0, '파란 우유 접시. 이미 반은 마셨다.', '빠르지만 싸울 줄 모른다. 뒤를 조심하지 않는다.', 0],
  [0, 're go,st mr', 'r', 0, '빨간 국물 접시. 매워서 소리친다.', '빨간 국물만 본다. 빨간 냄새에도 달려간다.', 2],
  [11, 'st go,fr ru', 'r', 0, '빨간 국물 접시. 남의 것부터 한 입.', '국물이 옆에 있어도 남의 것만 본다. 뭉쳐 있으면 못 문다.', 14],
  [8, 'bl go,st ru', 'b', 0, '파란 우유 접시. 벌써 다 봐 뒀다.', '겁이 많다. 다가가면 마시다가도 도망간다.', 10],
  [15, 'st ru,re go', 'r', 2, '비누 둘. 침착하면 안 닿는다.', '침착하게 피하느라 못 마신다. 자꾸 다가가 봐.', 12],
  [5, 'st go,al ru', 'r', 2, '빨간 국물에 비누 둘. 미끄러져도 신난다.', '혼자 다니는 애만 노린다. 뭉치면 못 문다.', 6],
  [9, 're go,fr ru', 'r', 3, '빨간 국물에 비누 셋. 가만히 있을 수가 없다.', '친구를 피해 다녀서 늘 혼자다. 혼자면 물기 쉽다.', 7]
].map(p => ({ id: p[0], prog: p[1].split(',').map(r => r.split(' ')), dish: { c: p[2], soap: p[3] }, tip: p[4], weak: p[5], bit: p[6] }));
// 고리가 이미 정답인가. 본보기(ans)와, 재서 통하는 것을 확인한 다른 답(also)과 하는 짓이 같으면 참이다. 움직임 줄은 차례까지 같아야 하고 나머지 줄은 차례를 따지지 않는다
function geMean(p) {
  const mv = [], ac = []; for (const R of geClean(p)) if (R) { const k = R.join(''); if (R[1] === 'go' || R[1] === 'ru') { if (!mv.some(q => q.slice(0, 2) === R[0] || q.slice(0, 2) === 'al')) mv.push(k); } else if (!ac.includes(k)) ac.push(k); }
  return mv.join() + '|' + ac.sort().join();
}
function geRight(lab, prog) {
  const L = GE_LABS[lab], key = p => (L.kinds === 2 ? [0, 1].map(k => geMean(p && p[k])).join('/') : geMean(p)), k = key(prog); return [L.ans, ...(L.also || [])].some(a => key(a) === k);
}

// ---- 셈
function geSim(o) {
  const L = o.duel || o.play ? null : GE_LABS[o.lab], two = !!(L && L.kinds === 2), r = geRnd((o.seed || 0) * 7 + 3);
  const pro = p => [...geClean(p), ...GE_BASE];
  const mine = o.duel ? [pro(o.duel[0])] : two ? [0, 1].map(k => geClean(o.prog && o.prog[k])) : [geClean(o.prog)], other = [o.duel ? pro(o.duel[1]) : geClean(L && L.foe)];
  const s = {
    r, t: 0, left: 0, time: o.duel ? 45 : L ? L.time : 1e9, done: 0, why: '', got: 0, need: 1, light: null, m: [], spots: [], soap: [], walls: [], goals: [], props: [], ev: [], oops: [],
    lab: L, duel: !!o.duel, play: !!o.play, progs: [mine, other], ate: 0, split: 0, popped: 0, bitten: 0, gone: 0, stones: 0, cnt: [0, 0], n: 0, hear: [], taps: 0, lampT: 0, at: [], hold: 0, bonus: '', tally: [0, 1].map(() => ({ ate: 0, bit: 0, born: 0, popped: 0 }))
  };
  s.hear = two ? mine.map(p => p.map(() => 0)) : mine[0].map(() => 0);
  s.left = s.time; s.dish = o.duel ? { c: 'rb', soap: 0, ...o.dish } : null;
  let ids = 1, smell = 0;
  const lamp = { x: 0, y: 0, lamp: 1 }, S = { glow: 0, r: [], b: [], bin: Array.from({ length: 72 }, () => []) }, pops = [], T = { cheer: 0, apart: 0, night: 0, hold: 0, act: 0, off: 0, doom: 0, gulp: -9, tap: -9 };
  s.cell = q => {
    const team = q.team || 0, kind = q.kind || 0, m = { id: ids++, team, kind, x: 0, y: 0, dir: r() * 6.283, v: 0, full: false, stone: false, glow: false, on: [], say: '', born: s.t, bite: 0, ate: 0, spin: 0, wob: r() * 6.283, w: 0, puff: r() * GE_PUFF, fed: 0, hard: 0, lit: 0, cry: 0, r: GE_R, gape: 0, big: 1, cut: false, prog: s.progs[team][kind], ...q };
    m.tg = m.prog.map(() => null); m.hot = m.prog.map(() => -9); m.acts = m.prog.some(Boolean);
    m.x = geClamp(m.x, GE_R, GE_W - GE_R); m.y = geClamp(m.y, GE_R, GE_H - GE_R); s.m.push(m); return m;
  };
  // 색 얼룩. food는 남은 입 수(0이면 향기). see는 얼마나 멀리서 보이나(옅은 색은 가까이서만)
  s.spot = (c, x, y, q) => { const p = { x, y, c, food: 0, r: 9, a: 1, see: 1, by: 0, end: 0, id: ids++, ...q }; if (p.food) { p.full = p.food; p.big = p.r; } s.spots.push(p); return p; };
  s.goal = (kind, x, y, rad, q) => { const g = { kind, x, y, r: rad, got: 0, ...q }; s.goals.push(g); return g; };
  s.live = team => { let n = 0; for (const m of s.m) if (m.team === team && !m.stone) n++; return n; };
  // 까닭은 본 것과 맞아야 한다. 산 꼬물이가 있으면 전부 돌이 아니고, 피하던 꼬물이는 비누로 걸어간 것이 아니다
  const fact = w => { const P = mine.flat(), on = a => P.some(R => R && R[0] === 'bl' && R[1] === a); return w === 'stone' && s.live(0) ? 'stiff' : w === 'soap' && on('ru') && !on('go') ? 'bump' : L && L.dark && /dark|idle|quiet/.test(w) && T.full ? 'dim' : w === 'idle' && T.glown ? 'dark' : w === 'quiet' && s.m.some(m => !m.team && !m.stone && m.v > 20 && !m.spin) ? 'roam' : w; };
  s.end = (d, why) => { if (s.done) return; if (L) s.bonus = L.bonus.now(s); s.hold = 0; s.done = d; s.why = d > 0 ? '' : fact(why || 'time'); s.ev.push({ k: d > 0 ? 'win' : 'fail', x: 180, y: 200, id: 0 }); };
  const ev = (k, x, y, id) => { s.ev.push({ k, x, y, id }); if (k !== 'oops' && k !== 'lick') T.act = s.t; };   // 무슨 일이 났으면 아직 볼 것이 있다
  // 목표를 못 이루게 됐다. 무슨 일이 났는지 볼 틈(1.5초)을 주고 끝낸다
  s.doom = why => { if (!T.doom) { T.doom = s.t; T.why = why; } };
  const oops = id => { if (!s.oops.includes(id)) { s.oops.push(id); ev('oops', 180, 60, id); } };
  // 톡 치면 국물 한 방울. 1초에 하나. 놓았으면 그 방울을, 아직이면 null을 준다. 꼬물이 머리 위에서는 옆으로 튄다(입 앞에 떠먹여 주면 따라갈 까닭이 없다)
  s.tap = (x, y) => { if (s.done || !L || !L.tap || s.t - T.tap < 1) return null; T.tap = s.t; T.act = s.t; s.taps++;
    for (let k = 0; k < 6; k++) { const m = s.m.find(m => (m.x - x) * (m.x - x) + (m.y - y) * (m.y - y) < 35 * 35); if (!m) break; const a = Math.atan2(y - m.y, x - m.x) + (k > 2 ? 1 : 0); x = m.x + Math.cos(a) * 36; y = m.y + Math.sin(a) * 36; if (x < 12 || x > GE_W - 12) x = 2 * m.x - x; if (y < 12 || y > GE_H - 12) y = 2 * m.y - y; }
    ev('drop', x, y, 0); return s.spot('r', geClamp(x, 12, GE_W - 12), geClamp(y, 12, GE_H - 12), { food: 1 }); };
  s.put = (kind, x, y) => {
    x = geClamp(x, 12, GE_W - 12); y = geClamp(y, 12, GE_H - 12);
    if (kind === 'r' || kind === 'b') { if (s.spots.length < 160) return s.spot(kind, x, y, { food: 3 }); }
    else if (kind === 'soap') { if (s.soap.length < 12) { const p = { x, y, r: 13, vx: 0, vy: 0, id: ids++ }; s.soap.push(p); return p; } }
    else if (kind === 'st') { if (s.m.length < GE_MAX) { const P = [[['re', 'go']], [['al', 'ru']], [['st', 'go'], ['st', 'ea']], [['al', 'mr']], [['st', 'ru']]]; return s.cell({ x, y, team: 1, prog: P[Math.floor(r() * P.length)] }); } }
    else if (s.m.length < GE_MAX) return s.cell({ x, y });
    return null;
  };

  // m이 조건 w로 보는 가장 가까운 것. 보던 것은 더 가까운 것이 확실히 생길 때까지 놓지 않는다
  function see(m, w, was) {
    let best = null, bd = 1e9;
    const look = (q, R, e) => { const dx = q.x - m.x, dy = q.y - m.y, far = R * GE_KEEP + e; if (dx > far || dx < -far || dy > far || dy < -far) return; let d = Math.sqrt(dx * dx + dy * dy) - e; if (q.end) { if (d > R) return; d = d * 0.3 + (s.t + GE_SMELL - q.end) * 40; } else if (q === was) { if (d > R * GE_KEEP) return; d *= 0.75; } else if (d > R) return; if (d < bd) { bd = d; best = q; } };
    if (w === 'li') { if (s.light) look(lamp, GE_SEE.li, 0); if (S.glow) for (const q of s.m) if (q.glow && q !== m) look(q, GE_GLOW, 0); }
    else if (w === 're' || w === 'bl') {
      const c = w === 're' ? 'r' : 'b';
      for (const p of S[c]) if (p.by !== m.id) look(p, GE_SEE[w] * p.see, p.r);
      if (w === 'bl') for (const p of s.soap) look(p, GE_SEE.bl * (p.see || 1), p.r);
    } else for (const q of s.m) if (q !== m && (w === 'fr') === (q.team === m.team)) look(q, GE_SEE[w], 0);
    return best;
  }
  function mouth(m, q, front) {   // 입에 닿았나. 세균끼리는 앞을 보고 있어야 문다. 친구와 붙어 있으면 서로 봐 줘서, 남에게 안 먹히고 뒤에서 온 것도 문다
    const dx = q.x - m.x, dy = q.y - m.y, R = m.r + q.r + 4; if (dx > R || dx < -R) return false; const d = Math.sqrt(dx * dx + dy * dy);
    return d < R && (!front || dx * Math.cos(m.dir) + dy * Math.sin(m.dir) > d * 0.25);
  }
  function bite(m, w, tg) {
    let q = null, bd = 1e9; const near = p => { const dx = p.x - m.x, dy = p.y - m.y, d = dx * dx + dy * dy; if (d < bd) { bd = d; q = p; } }, any = w === 'al' || w === 'fu';
    if (any || w === 're' || w === 'bl') for (const p of S.bin[(m.y / 45 | 0) * 8 + (m.x / 45 | 0)]) if (!p.dead && p.by !== m.id && (any || p.c === (w === 're' ? 'r' : 'b')) && !p.nail && mouth(m, p)) { if (p.heavy && p.crew < p.heavy) m.solo = s.t; else near(p); }
    if (any || w === 'st' || w === 'fr' || w === 'li') for (const c of s.m) if (c !== m && !c.dead && !c.stone && (w === 'li' ? c.glow : (c.team === m.team) === (w === 'fr')) && (c.team === m.team || c.pack < GE_PACK) && mouth(m, c, m.pack < GE_PACK)) near(c);
    if (!q) return false;
    if (q.prog && q.team === m.team) {   // 친구는 입을 0.5초 벌렸다가 삼킨다. 접시 전체에서 0.25초에 한 마리만
      m.wide = s.t; m.gape = Math.min(1, m.gape + GE_DT * 2); if (m.gape < 1 || s.t - T.gulp < 0.25) return false;
      T.gulp = s.t; m.gape = 0; m.big = Math.min(2, m.big * 1.15); m.say = '방금 누구였지?'; m.hush = s.t + 1.6;
    }
    m.bite = q.prog && q.team !== m.team ? GE_GULP : GE_CHEW; m.ate++;
    if (q.prog) {
      q.dead = 1; if (q.team === m.team || (m.half = !m.half) === false) m.full = true; m.fed = s.t; ev('eat', q.x, q.y, m.id); if (q.team !== m.team) s.tally[m.team].bit++;
      if (q.team === m.team) { if (!m.team) { s.bitten++; oops('bite'); } } else if (!m.team) s.ate++;
    } else if (q.food) {
      q.food--; q.r = q.big * (0.55 + 0.45 * q.food / q.full); if (!q.food) q.dead = 1; m.full = true; m.fed = s.t; s.tally[m.team].ate++; if (!m.team) s.ate++; ev('eat', q.x, q.y, m.id);
    } else { q.dead = 1; ev('lick', q.x, q.y, m.id); }
    return true;
  }
  function pop(m) { if (m.dead) return; m.dead = 1; ev('pop', m.x, m.y, m.id); s.tally[m.team].popped++; if (!m.team) { s.popped++; pops.push(s.t); if (pops.length > 4 && s.t - pops[pops.length - 5] < 3) oops('soap'); } }

  function think(m) {
    const P = m.prog; let mv = -1, tg = null; m.on.length = 0; m.cry = 0; m.miss = -1; if (m.gape && s.t - m.wide > 0.1) m.gape = 0;
    for (let i = 0; i < P.length; i++) {
      const R = P[i]; if (!R) continue;
      const w = R[0], a = R[1], free = w === 'al' || w === 'fu'; let q = null, yes = w === 'al' || (w === 'fu' && m.full);
      if (!free) { q = m.tg[i] = see(m, w, m.tg[i]); yes = !!q; }
      let lit = yes, more = 0;
      if (a === 'go' || a === 'ru') { if (yes && mv < 0) { mv = i; tg = q; } else lit = false; }
      else if (a === 'ea') { lit = yes && m.bite <= 0 && bite(m, w, q); more = 0.15; if (q && m.bite <= 0 && !m.gape) m.miss = i; }   // 정말 문 순간에만 켠다
      else if (a === 'di') { if (yes && m.full && s.t - m.fed > 0.35) half(m); else { if (yes && !m.full && !m.cut) m.cry = m.cry || 1; lit = yes && m.full; } }
      else if (a === 'mr' || a === 'mb') { if (yes && m.puff <= 0 && smell < 100) { m.puff = GE_PUFF; s.spot(a === 'mr' ? 'r' : 'b', m.x - Math.cos(m.dir) * 8, m.y - Math.sin(m.dir) * 8, { by: m.id, end: s.t + GE_SMELL, team: m.team, r: 7 }); smell++; } }
      else if (a === 'ro') { if (yes) { m.hard += GE_DT; if (m.hard > 0.2) { m.stone = true; m.v = 0; m.glow = false; m.full = false; if (!m.team) s.stones++; ev('stone', m.x, m.y, m.id); m.on.push(i); m.cry = 2; return; } } else m.hard = 0; }
      else if (a === 'gl' && yes) {   // 빛을 받아 켠 불은 오래가고, 저 혼자 켠 불은 1초 켜졌다 3초 쉰다
        if (w === 'li') { m.warm = (m.warm || 0) + GE_DT; if (m.glow || m.warm > 1.1) m.lit = s.t + GE_LINGER; else lit = false; } else if (s.t - (m.flash === undefined ? -9 : m.flash) > 4) { m.flash = s.t; m.lit = Math.max(m.lit, s.t + 1); m.blink = (m.blink || 0) + 1; } else { lit = s.t < m.lit; if (!lit) m.cry = 7; }
      }
      if (a === 'gl' && !yes) m.warm = 0;
      if (lit) m.hot[i] = s.t + more;
      if (s.t - m.hot[i] < 0.25 && !((a === 'go' || a === 'ru') && mv !== i)) m.on.push(i);
    }
    if (m.miss >= 0 && mv < 0) m.cry = 6;
    const glow = s.t < m.lit; if (glow && !m.glow && L && L.dark) T.glown = 1; if (glow && !m.glow) ev('glow', m.x, m.y, m.id); m.glow = glow;
    // 움직임. 방향은 천천히 돌고 빠르기는 부드럽게 붙는다
    let want = 0, to = m.dir, turn = 7;
    if (mv >= 0) {
      const go = P[mv][1] === 'go';
      if (go && !tg) { to = m.dir + 1; turn = GE_SPIN; want = 34; m.spin += GE_SPIN * GE_DT; if (m.spin > (L && L.spin || 31.4) && !m.team) oops('tail'); m.cry = 3; }
      else if (go) {
        const dx = tg.x - m.x, dy = tg.y - m.y, d = Math.sqrt(dx * dx + dy * dy), stop = tg.lamp ? 8 : tg.prog ? 17 : 4;
        to = Math.atan2(dy, dx); want = GE_GO * geClamp((d - stop) / 16, 0, 1); m.spin = 0;
      } else {
        want = GE_RUN; m.spin = 0;
        if (tg) {
          let vx = 0, vy = 0; const add = (q, R) => { const dx = m.x - q.x, dy = m.y - q.y, d2 = dx * dx + dy * dy + 1; if (d2 < R * R) { vx += dx / d2; vy += dy / d2; } };
          if (P[mv][0] === 'bl') { for (const p of s.soap) add(p, p.see ? 60 : 90); for (const p of s.spots) if (p.c === 'b' && p.by !== m.id) add(p, 80); }
          if (!vx && !vy) add(tg, 1e4);
          // 벽에 몰리면 벽을 따라 미끄러진다
          const e = 24; if ((m.x < e && vx < 0) || (m.x > GE_W - e && vx > 0)) { vx = 0; vy = vy || 0.01; vy += Math.sign(vy) * 0.01; } if ((m.y < e && vy < 0) || (m.y > GE_H - e && vy > 0)) { vy = 0; if (!vx) vx = m.id % 2 ? 0.01 : -0.01; }
          to = Math.atan2(vy, vx);
        } else { m.w = geClamp(m.w + (r() - 0.5) * 1.1, -2.2, 2.2); to = m.dir + m.w * GE_DT; turn = 9; m.cry = m.cry || 4; }
      }
    } else m.spin = 0;
    m.dir = geBend(m.dir + geClamp(geBend(to - m.dir), -turn * GE_DT, turn * GE_DT));
    m.v += (want * (m.slow || 1) - m.v) * 0.2;
  }
  function half(m) {
    if (s.m.length + born.length >= GE_MAX) { if (!s.duel) { oops('flood'); if (L) s.end(-1, 'flood'); } return; }
    m.full = false; m.cut = true; m.fed = s.t; const a = m.dir + 1.57; s.tally[m.team].born++; if (!m.team) s.split++;
    born.push({ pack: 0, cut: true, x: m.x + Math.cos(a) * 8, y: m.y + Math.sin(a) * 8, team: m.team, kind: m.kind, prog: m.prog, dir: m.dir + 0.8, slow: m.slow, feed: m.feed, from: m.id }); m.x -= Math.cos(a) * 6; m.y -= Math.sin(a) * 6; m.born = s.t; ev('split', m.x, m.y, m.id);
  }
  const born = [];
  const SAY = { 1: '배고파서 못 나눠', 2: '돌이 됐다', 3: '꼬리다! 잡아라', 4: '일단 뛰어', 6: '입이 안 닿아', 7: '헉헉, 쉬는 중' }, MISS = { li: '빛이 안 보여', re: '빨강이 없네', bl: '파랑이 없네', fr: '다들 어디 갔어?', st: '낯선 애 없는데', fu: '배고파' };
  // 옅은 색이 보일 듯 말 듯한 데(보이는 거리에서 60 더)까지 왔나
  const far = m => s.spots.some(p => { if (!p.faint || !m.prog.some((R, k) => R && R[0] === (p.c === 'r' ? 're' : 'bl') && !m.tg[k])) return false; const d = Math.hypot(p.x - m.x, p.y - m.y) - p.r, v = GE_SEE[p.c === 'r' ? 're' : 'bl'] * p.see; return d > v && d < v + 60; });
  function talk() {   // 혼잣말. 한 번에 둘까지
    let n = 0; for (const m of s.m) if (m.say) { if (s.t > m.hush) m.say = ''; else n++; }
    if (n > 1 || s.n % 24 || !s.m.length) return;
    const m = s.m[Math.floor(r() * s.m.length)]; if (m.say || m.team || m.dead) return;
    let w = !m.acts ? '...' : SAY[m.cry] || ''; if (m.cry === 3 && r() < 0.5) w = '누구를 따라가?';
    if (m.solo && s.t - m.solo < 1) w = '혼자선 못 마시겠어';
    else if ((!w || m.cry === 4) && !m.stone && far(m)) w = '너무 멀어서 안 보여';
    if (!w && !m.stone) { const i = m.on[0], R = i === undefined ? null : m.prog[i], q = R && m.tg[i]; if (!R) { const n = m.prog.find((p, k) => p && p[0] !== 'al' && !(p[0] === 'fu' ? m.full : m.tg[k])); w = n && r() < 0.5 ? MISS[n[0]] : ''; } else if (q && q.vx !== undefined && R[1] === 'go') w = '비누 냄새 좋다'; else if (q && q.vx !== undefined && R[1] === 'ru') w = '비누다!'; else if (R[1] === 'gl') w = '내가 전구다'; else if (R[1] === 'go' && q && q.lamp && r() < 0.4) w = '빛이다'; }
    if (w) { m.say = w; m.hush = s.t + 1.6; }
  }

  s.step = () => {
    if (s.done) return;
    const M = s.m; s.n++; s.t = s.n * GE_DT; s.left = Math.max(0, s.time - s.t);
    if (s.light) { lamp.x = s.light.x; lamp.y = s.light.y; T.off = s.t; if (!T.lit) { T.lit = 1; s.lit0 = s.t; } s.lampT += GE_DT; }
    // 얼룩을 색깔별로, 그리고 입이 닿을 만한 칸(45×45)별로 미리 나눠 둔다. 80마리가 모든 얼룩을 다 훑지 않게
    S.r.length = S.b.length = 0; for (const b of S.bin) b.length = 0;
    for (const p of s.spots) { S[p.c].push(p); if (p.heavy) { p.crew = 0; for (const m of M) { const dx = m.x - p.x, dy = m.y - p.y, R = m.r + p.r + 10; if (!m.team && !m.stone && dx * dx + dy * dy < R * R) p.crew++; } } const R = p.r + 14, x1 = Math.min(7, (p.x + R) / 45 | 0), y1 = Math.min(8, (p.y + R) / 45 | 0); for (let y = Math.max(0, (p.y - R) / 45 | 0); y <= y1; y++) for (let x = Math.max(0, (p.x - R) / 45 | 0); x <= x1; x++) S.bin[y * 8 + x].push(p); }
    S.glow = 0; for (const m of M) if (m.glow) { S.glow = 1; break; }
    // 누가 먼저 움직이는지로 유리해지지 않게 걸음마다 거꾸로 돈다
    for (let k = 0; k < M.length; k++) {
      const m = M[s.n % 2 ? k : M.length - 1 - k]; if (m.dead || m.stone) continue;
      m.bite = Math.max(0, m.bite - GE_DT); m.puff -= GE_DT; if (m.feed && !m.full && s.t - m.fed > m.feed) { m.full = true; m.fed = s.t; }
      think(m); if (m.stone) continue;
      const wx = Math.sin(s.t * 1.7 + m.wob) * 2.2, wy = Math.cos(s.t * 1.3 + m.wob * 2) * 2.2, a = m.dir + Math.sin(s.t * 8 + m.wob) * 0.28;   // 물살과 꼬물거림
      m.x += (Math.cos(a) * m.v + wx) * GE_DT; m.y += (Math.sin(a) * m.v + wy) * GE_DT;
    }
    // 서로 살짝 밀어낸다. 돌은 안 밀린다. pack은 붙어 있는 친구 수
    for (const m of M) m.pack = 0;
    for (let i = 0; i < M.length; i++) {
      const a = M[i]; if (a.dead) continue;
      for (let j = i + 1; j < M.length; j++) {
        const b = M[j], dx = b.x - a.x; if (dx > 22 || dx < -22 || b.dead) continue; const dy = b.y - a.y; if (dy > 22 || dy < -22) continue;
        const d2 = dx * dx + dy * dy; if (d2 < 484 && a.team === b.team && !a.stone && !b.stone) { a.pack++; b.pack++; } if (d2 > 324) continue; const d = Math.sqrt(d2) || 0.1, f = (18 - d) * (a.stone || b.stone ? 0.5 : 0.16) / d;
        if (!a.stone) { a.x -= dx * f; a.y -= dy * f; } if (!b.stone) { b.x += dx * f; b.y += dy * f; }
      }
    }
    for (const p of s.soap) {
      if (p.wave) { if (p.y < -60 || p.y > GE_H + 90 || p.x < -90 || p.x > GE_W + 40) p.dead = 1; for (const w of s.walls) if (p.x > w.x - p.r && p.x < w.x + w.w + p.r && p.y > w.y - p.r && p.y < w.y + w.h + p.r) { p.dead = 1; ev('block', p.x, p.y, 0); } if (p.dead) continue; }
      if (p.vx || p.vy) {
        p.x += p.vx * GE_DT; p.y += p.vy * GE_DT;
        if (!p.wave) { const X = p.box || [p.r, p.r, GE_W - p.r, GE_H - p.r]; if (p.x < X[0]) { p.x = X[0]; p.vx = Math.abs(p.vx); } if (p.x > X[2]) { p.x = X[2]; p.vx = -Math.abs(p.vx); } if (p.y < X[1]) { p.y = X[1]; p.vy = Math.abs(p.vy); } if (p.y > X[3]) { p.y = X[3]; p.vy = -Math.abs(p.vy); } }
      }
      for (const m of M) {
        if (m.dead) continue; const dx = m.x - p.x, dy = m.y - p.y, R = p.r + m.r - 3; if (dx * dx + dy * dy > R * R) continue;
        if (!m.stone) pop(m); else if (p.wave) { p.dead = 1; ev('block', p.x, p.y, m.id); break; } else { const d = Math.sqrt(dx * dx + dy * dy) || 1, k = (p.vx * dx + p.vy * dy) / d; if (k > 0) { p.vx -= 2 * k * dx / d; p.vy -= 2 * k * dy / d; } }
      }
    }
    for (const m of M) {
      if (m.stone || m.dead) continue;
      for (const w of s.walls) { const x = geClamp(m.x, w.x, w.x + w.w), y = geClamp(m.y, w.y, w.y + w.h), dx = m.x - x, dy = m.y - y, d = Math.sqrt(dx * dx + dy * dy); if (d >= m.r) continue; if (d > 0.01) { m.x = x + dx / d * m.r; m.y = y + dy / d * m.r; } else m.y = m.y < w.y + w.h / 2 ? w.y - m.r : w.y + w.h + m.r; }
      const q = m.r; if (m.x < q || m.x > GE_W - q) { m.x = geClamp(m.x, q, GE_W - q); if (Math.cos(m.dir) * (m.x - 180) > 0 && m.v > 60) { m.dir = geBend(3.1416 - m.dir); m.w = 0; } } if (m.y < q || m.y > GE_H - q) { m.y = geClamp(m.y, q, GE_H - q); if (Math.sin(m.dir) * (m.y - 200) > 0 && m.v > 60) { m.dir = -m.dir; m.w = 0; } }
      for (const g of s.goals) if (g.take !== undefined ? g.take === m.team : g.kind === 'jar' && !m.team) { const dx = m.x - g.x, dy = m.y - g.y; if (dx * dx + dy * dy < g.r * g.r) { m.dead = 2; g.got++; s.got++; s.gone++; s.last = s.t; s.at.push(s.t); if (s.gone === 1) s.first = s.t; ev('goal', m.x, m.y, m.id); break; } }
    }
    smell = 0; let snot = 0;
    for (const p of s.spots) if (p.end) { const k = (p.end - s.t) / GE_SMELL; if (k <= 0) p.dead = 1; else { p.a = Math.min(1, k * 1.6); p.see = 0.45 + 0.55 * p.a; smell++; if (!p.team) snot++; } }
    if (snot >= 60) oops('snot');
    if (M.some(m => m.dead)) s.m = M.filter(m => !m.dead);
    if (s.spots.some(p => p.dead)) s.spots = s.spots.filter(p => !p.dead);
    if (s.soap.some(p => p.dead)) s.soap = s.soap.filter(p => !p.dead);
    for (const b of born) s.cell(b); born.length = 0;
    const H = s.hear; if (two) for (const h of H) h.fill(0); else H.fill(0);
    for (const m of s.m) if (!m.team && !m.stone) { const h = two ? H[m.kind] : H; for (const i of m.on) h[i]++; if (m.glow) T.act = s.t; }
    talk(); if (s.n % 10 === 0) mishap(10 * GE_DT);
    judge();
  };

  function mishap(dt) {   // 사고. 0.33초마다 한 번 본다
    const A = s.m.filter(m => !m.team), on = A.filter(m => !m.stone), P = mine.flat(), has = (w, a) => P.some(R => R && (!w || R[0] === w) && R[1] === a);
    if (!P.some(Boolean)) { if (s.t > 2) oops('rest'); return; }
    if (A.length > 2 && !on.length) oops('stone');
    if (has('', 'di') && !s.split && !s.ate && !s.bitten && s.t > 7) oops('fast');
    if (has('re', 'go') && on.length > 3) {   // 서로의 향기만 따라 한 덩어리
      const f = on.filter(m => m.tg.some((q, i) => q && q.end && q.team === 0 && m.prog[i][1] === 'go')), x = f.reduce((a, m) => a + m.x, 0) / (f.length || 1), y = f.reduce((a, m) => a + m.y, 0) / (f.length || 1), c = f.filter(m => Math.hypot(m.x - x, m.y - y) < 60);
      T.cheer = c.length > 3 && c.length > on.length * 0.6 ? T.cheer + dt : 0; if (T.cheer > 5) oops('cheer');
    }
    if (has('fr', 'ru') && on.length > 3) { T.apart = on.filter(m => m.x < 60 || m.x > GE_W - 60 || m.y < 60 || m.y > GE_H - 60).length >= on.length * 0.8 ? T.apart + dt : 0; if (T.apart > 1.5 && s.t > 4) oops('apart'); }
    T.night = A.filter(m => m.glow).length >= 20 ? T.night + dt : 0; if (T.night > 8) oops('night');
    if (A.length - on.length > 3) for (const m of on) {
      const g = A.filter(q => q.stone && (q.x - m.x) ** 2 + (q.y - m.y) ** 2 < 1600).map(q => Math.atan2(q.y - m.y, q.x - m.x)).sort((a, b) => a - b);
      if (g.length > 3 && g.every((a, i) => (i ? a - g[i - 1] : a - g[g.length - 1] + 6.283) < 1.75)) { oops('jail'); break; }
    }
  }
  function judge() {
    s.cnt = [s.live(0), s.live(1)];
    if (s.play || s.done) return;
    if (s.duel) {
      if (s.n % 30 === 1 && s.left > 4 && s.spots.reduce((n, p) => n + (p.food ? 1 : 0), 0) < 40) for (let i = s.n === 1 ? 6 : 1; i--;) { const c = s.dish.c === 'rb' ? 'rb'[(T.drop = (T.drop || 0) + 1) % 2] : s.dish.c, x = 24 + r() * (GE_W - 48), y = 24 + r() * (GE_H - 48); s.spot(c, x, y, { food: 1 }); s.spot(c, GE_W - x, GE_H - y, { food: 1 }); }   // 국물 방울은 늘 마주 보는 자리에 짝으로 떨어진다
      s.got = s.cnt[0]; s.need = s.cnt[1] + 1; const d = s.cnt[0] - s.cnt[1];
      if (s.left <= 0 || !s.cnt[0] || !s.cnt[1]) s.end(d > 0 ? 1 : -1, d ? 'less' : 'draw'); return;
    }
    if (s.n % 5 === 1) s.bonus = L.bonus.now(s);
    if (L.rule) L.rule(s, T);
    else if (s.got >= s.need) s.end(1);
    if (s.done) return;
    if (!mine.flat().some(Boolean) && s.t > 4) return s.end(-1, 'still');
    const why = () => (s.bitten > 2 ? 'bite' : s.popped >= Math.max(3, s.stones) ? 'soap' : s.stones ? 'stone' : s.popped ? 'soap' : 'few');
    if ((!L.rule && s.got + s.cnt[0] < s.need) || (!s.cnt[0] && !L.rocks)) s.doom();
    if (T.doom && s.t - T.doom >= 1.5) return s.end(-1, T.why || why());
    const P = mine.flat().filter(Boolean), has = (w, a) => P.some(R => (!w || R[0] === w) && (!a || R[1] === a));
    const A = s.m.filter(m => !m.team && !m.stone), tail = A.length && A.filter(m => m.spin > 6).length * 2 >= A.length;
    const dull = () => (tail ? 'tail' : A.some(m => m.miss >= 0 && m.v < 5) ? 'mouth' : has('', 'di') && !s.split && !s.gone ? 'hungry' : has('li') && !T.lit && L.when.flat().includes('li') ? 'lamp' : !s.ate && !s.gone && !s.popped && !s.stones && A.every(m => m.v < 5) ? 'idle' : L.late || 'time');
    if (s.left <= 0) return s.end(-1, s.bitten > 2 ? 'bite' : dull());
    // 더 볼 것이 없으면 종을 기다리지 않는다. 올 물결이 남았으면 기다린다. 빛을 보는 고리(남의 고리도)는 아직 빛을 안 켰으면 15초까지 기다려 준다
    if (T.doom || s.n % 5 || (s.waves && (s.wave < s.waves || s.soap.some(p => p.wave)))) return;
    const soon = () => { const w = dull(); return w === 'time' || w === L.late ? 'quiet' : w; };   // 시간이 남았으면 종이 쳤다고 하지 않는다
    if (L.dark && !has('li', 'gl') && A.length && A.every(m => m.blink > 1 && !m.glow)) return s.end(-1, 'blink');
    const eye = has('li') || (L.foe || []).some(R => R[0] === 'li'), rest = s.t - T.act;
    if (rest > 8 && A.every(m => m.v < 5 || m.spin > 0) && (!eye || (T.lit ? s.t - T.off > (s.got > 0 ? 10 : 4) && (!s.got || rest > 10) : s.t > 15))) s.end(-1, soon());
    else if (rest > (L.quiet || 12) && !L.when.flat().includes('li')) s.end(-1, soon());
  }

  if (L) L.make(s);
  else if (s.duel) {
    for (let i = 0; i < 10; i++) { const x = 50 + (i % 5) * 34 + r() * 10, y = 70 + (i >> 1) * 24 + r() * 10; s.cell({ x, y: GE_H - y }); s.cell({ x: GE_W - x, y, team: 1 }); }
    for (let i = 0; i < s.dish.soap; i++) { const y = GE_H / 2 + (i - (s.dish.soap - 1) / 2) * 60; s.soap.push({ x: i % 2 ? 100 : 260, y, r: 12, vx: i % 2 ? 30 : -30, vy: 0, id: 900 + i }); }   // 비누는 가운데를 가로지른다
  } else geBlob(s, 8, 180, 200, 50);
  return s;
}
