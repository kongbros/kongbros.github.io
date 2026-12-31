// 우리 반 소풍 놀이 여덟(src/picnic-a.js): 금방가 배고파 한입만 신나라 최고봉 왕눈이 방방이 고함찬.
// 설계서(docs/games/picnic.md)의 봇 다섯을 놀이마다 lv 0·1·2로 N판(기본 200) 돌려 기준과 견주고, 그리기 시간·눈속임·끝 연출도 본다.
// 봇은 놀이가 내놓는 test.snap()(화면에 보이는 것만)을 보고 반응 시간 뒤에 움직인다. 뼈대(src/picnic.js)가 없어도 돈다: 상자(390×560)에 직접 그린다.
// 쓰기: PLAYWRIGHT=<playwright 자리> [N=200] [ONLY=3,13] [SHOTS=<폴더>] node test/picnic-a.cjs
const { chromium, PAGE } = require('./lib.cjs');
const fs = require('fs'), path = require('path');
const N = +(process.env.N || 200), shots = process.env.SHOTS, ONLY = process.env.ONLY ? process.env.ONLY.split(',').map(Number) : null;
const NOS = [3, 13, 11, 5, 1, 8, 9, 0], NAMES = { 3: '금방가', 13: '배고파', 11: '한입만', 5: '신나라', 1: '최고봉', 8: '왕눈이', 9: '방방이', 0: '고함찬' };

// 페이지 안에서 돌리는 도구
const TOOLS = String.raw`
window.tst = { ai: {} };
(() => {
const rnd = (a, b) => a + Math.random() * (b - a), nrm = sd => { let s = 0; for (let i = 0; i < 6; i++) s += Math.random(); return (s - 3) * sd * 1.41; };
tst.nrm = nrm;
tst.bg = (g, no) => { const [a, b, y] = PC_PLAY[no].bg; g.fillStyle = a; g.fillRect(0, 0, 390, y); g.fillStyle = b; g.fillRect(0, y, 390, 560 - y); };
tst.cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
// 놀이 한 판. B: { kind: good slow still mash hold, react, ... }. cap: { at: [초...], endAt: [끝난 뒤 초...], draw: true }이면 그 순간의 그림을 모은다
tst.play = (no, lv, B, cap, fast) => {
  fast = fast || 1; if (B.jit) B = Object.assign({}, B, { react: Math.max(0.15, B.react + nrm(B.jit)), rate: B.rate * (1 + nrm(0.12)) });
  const P = PC_PLAY[no], O = P.make(lv, fast), dt = 1 / 60, A = { down: (x, y) => O.down(x, y), move: (x, y) => O.move(x, y), up: () => O.up() };
  const ai = tst.ai[no], hist = [], env = { O, B, A, mem: {}, no, lv, t: 0, snap: null, see: d => hist[Math.max(0, hist.length - 1 - Math.round(d * 60))] || hist[0] };
  const frames = [], grab = () => { const c = tst.cv(390, 560), g = c.getContext('2d'); tst.bg(g, no); O.draw(g); frames.push(c); };
  let mashAcc = 0, upIn = -1, t = 0, te = -1, got = {}, ended = false;
  hist.push(O.test.snap()); env.snap = hist[0];
  // 뼈대는 처음 한 번만 첫 손짓을 기다리고 그 뒤로는 0.9초 뒤 저절로 시작한다. 봇은 늘 저절로 시작하는 길(어려운 쪽)로 시험한다
  if (B.kind === 'hold') A.down(195, 430);
  for (let i = 0; i < 60 * 40; i++) {
    env.t = t; const s = O.test.snap(); hist.push(s); env.snap = s;
    if (O.done === null) {
      if (B.kind === 'mash') { mashAcc += dt * 6; if (upIn > 0 && --upIn === 0) A.up(); while (mashAcc >= 1) { mashAcc--; A.down(rnd(20, 370), rnd(40, 520)); upIn = 3; } }
      else if (B.kind === 'good' || B.kind === 'slow') ai.step(env);
    }
    O.update(dt, t); t += dt;
    if (cap) { for (const a of cap.at || []) if (!got['a' + a] && t >= a && O.done === null) { got['a' + a] = 1; grab(); } if (O.done !== null && te < 0) te = t; if (te >= 0) for (const a of cap.endAt || []) if (!got['e' + a] && t - te >= a) { got['e' + a] = 1; grab(); } }
    if (O.done === null && t >= O.T / fast) O.done = O.late;
    if (O.done !== null) { if (te < 0) te = t; if (t - te >= 0.5 || (!cap && t - te >= 0.46)) { ended = true; break; } }
  }
  return { win: O.done === true, t: te < 0 ? t : te, frames, ended: ended || O.done !== null };
};
// 그리기 시간: 한 판의 여러 순간(처음, 한참, 끝난 뒤)에서 한 장이 걸린 평균 ms와 가장 큰 값
tst.drawTime = (no, lv) => {
  const O = PC_PLAY[no].make(lv, 1), c = tst.cv(390, 560), g = c.getContext('2d'), out = [];
  const one = () => { tst.bg(g, no); const a = performance.now(); O.draw(g); g.getImageData(0, 0, 1, 1); out.push(performance.now() - a); };
  for (let i = 0; i < 30; i++) { O.update(1 / 60, i / 60); one(); }
  for (let i = 0; i < 40; i++) one();
  out.sort((a, b) => a - b); return { mid: out[out.length >> 1], p95: out[Math.floor(out.length * 0.95)], max: out[out.length - 1] };
};
tst.still = (no, won) => { const c = tst.cv(390, 390), g = c.getContext('2d'); PC_PLAY[no].still(g, won); return c; };
tst.BAD = { kind: 'good', react: 0.6, sd: 0.25, aim: 55, slip: 0.35, rate: 2.5, speed: 350 };
// 사진판: 위 줄은 이긴 판(중간 둘, 끝난 뒤 0.15초·0.4초), 아래 줄은 진 판(중간, 끝난 뒤 0.1·0.25·0.42초)
tst.sheet = no => {
  const w0 = tst.play(no, 0, tst.GOOD), td = w0.t, w = tst.play(no, 0, tst.GOOD, { at: [td * 0.3, td * 0.7], endAt: [0.15, 0.4] });
  let l = null, tl = 0; for (let i = 0; i < 60 && !l; i++) { const r = tst.play(no, 0, tst.BAD); if (!r.win) { tl = r.t; l = tst.play(no, 0, tst.BAD, { at: [tl * 0.5], endAt: [0.1, 0.25, 0.42] }); if (l.win) l = null; } }
  if (!l) l = tst.play(no, 0, { kind: 'still' }, { at: [2], endAt: [0.1, 0.25, 0.42] });
  const S = tst.cv(1560, 1120), g = S.getContext('2d'); g.fillStyle = '#555'; g.fillRect(0, 0, 1560, 1120);
  w.frames.slice(0, 4).forEach((c, i) => g.drawImage(c, i * 390, 0)); l.frames.slice(0, 4).forEach((c, i) => g.drawImage(c, i * 390, 560));
  return S.toDataURL('image/png');
};

// 같은 설정으로 n판. 이긴 비율(%)을 돌려준다
tst.rate = (no, lv, B, n, fast) => { let w = 0; for (let i = 0; i < n; i++) if (tst.play(no, lv, B, null, fast).win) w++; return w / n * 100; };
// 씨앗 난수: 두 판이 같은 길을 가게 해 손짓이 있고 없고만 견준다
tst.seed = a => { Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
tst.px = (O, no) => { const c = tst.cv(390, 560), g = c.getContext('2d'); tst.bg(g, no); O.draw(g); const d = g.getImageData(0, 0, 390, 560).data; let h = 0; for (let i = 0; i < d.length; i += 4) h = (h * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7) | 0; return h; };
// 손짓 한 번 뒤 0.05초(3프레임) 안에 그림이 달라지는가. 손짓 없는 판과 같은 씨앗으로 견준다
tst.react = (no, lv) => {
  const G = {
    3: O => O.down(195, 430), 13: O => { O.down(150, 430); O.move(200, 430); O.move(240, 430); }, 11: O => O.down(195, 430), 5: O => { O.down(195, 430); O.move(215, 430); O.move(235, 430); },
    1: O => O.down(195, 430), 9: O => O.down(195, 430), 0: O => { O.down(150, 430); O.move(190, 430); O.move(150, 430); },
    8: O => { const s = O.test.snap(), q = s.g.find(q => q.item !== 0); O.down(q.x, q.y); },
  };
  const run = (act) => { tst.seed(7 + no * 13 + lv); const O = PC_PLAY[no].make(lv, 1); let t = 0; for (let i = 0; i < 20; i++) { O.update(1 / 60, t); t += 1 / 60; } if (act) G[no](O); for (let i = 0; i < 3; i++) { O.update(1 / 60, t); t += 1 / 60; } return tst.px(O, no); };
  const r = run(false), a = run(true); const rr = run(false); const same = r === rr; return { same, diff: r !== a };
};
// still은 난수와 시간을 쓰지 않는다: 쓰면 셈하고, 두 번 그려 같은 그림이고 칸을 다 칠했는지
tst.stillPure = (no, won) => {
  const R = Math.random, N = Date.now, PN = performance.now.bind(performance); let used = 0;
  Math.random = () => { used++; return 0.5; }; Date.now = () => { used++; return 0; }; performance.now = () => { used++; return 0; };
  const a = tst.still(no, won), b = tst.still(no, won); Math.random = R; Date.now = N; performance.now = PN;
  const da = a.getContext('2d').getImageData(0, 0, 390, 390).data, db = b.getContext('2d').getImageData(0, 0, 390, 390).data; let same = true; for (let i = 0; i < da.length; i++) if (da[i] !== db[i]) { same = false; break; }
  let blank = 0; for (let i = 3; i < da.length; i += 4) if (da[i] < 255) blank++;
  return { used, same, blank };
};
// draw가 g 대신 전역 cx에 그리는지: cx의 그리기 호출을 세어 본다
tst.cxUse = (no) => {
  let n = 0; const P = CanvasRenderingContext2D.prototype, names = ['fill', 'stroke', 'fillRect', 'strokeRect', 'fillText', 'strokeText', 'drawImage', 'arc', 'ellipse', 'lineTo', 'moveTo'], old = {};
  for (const k of names) { old[k] = P[k]; P[k] = function (...a) { if (this === cx) n++; return old[k].apply(this, a); }; }
  const O = PC_PLAY[no].make(1, 1), c = tst.cv(390, 560), g = c.getContext('2d'); for (let i = 0; i < 40; i++) { O.update(1 / 60, i / 60); O.draw(g); }
  for (const k of names) P[k] = old[k]; return n;
};


// 왕눈이: 놀이가 시작하기 전(update가 한 번도 안 불린 상태)에는 문 것이 하나도 안 보인다. 문 것을 바꿔 그려도 그림이 같아야 하고, 시작하면 달라진다
tst.hidden = lv => {
  tst.seed(11 + lv); const O = PC_PLAY[8].make(lv, 1), h0 = tst.px(O, 8), it = O.test.items(); O.test.setItems(it.slice(1).concat(it.slice(0, 1)).map((v, i) => i % 2 ? it[(i + 3) % it.length] : v)); const h1 = tst.px(O, 8);
  O.test.setItems(it); for (let i = 0; i < 30; i++) O.update(1 / 60, i / 60); const h2 = tst.px(O, 8); O.test.setItems(it.slice(1).concat(it.slice(0, 1))); const h3 = tst.px(O, 8);
  return { same: h0 === h1, started: h2 !== h3 };
};
tst.stills = no => { const S = tst.cv(780, 390), g = S.getContext('2d'); g.drawImage(tst.still(no, true), 0, 0); g.drawImage(tst.still(no, false), 390, 0); return S.toDataURL('image/png'); };
tst.GOOD = { kind: 'good', react: 0.3, jit: 0.08, sd: 0.05, aim: 10, slip: 0, rate: 5.2, speed: 700 };
tst.SLOW = { kind: 'slow', react: 0.55, sd: 0.09, aim: 16, slip: 0.1, rate: 4.5, speed: 600 };
window.rnd2 = rnd;
})();
`;
// 놀이마다 봇. first는 begin이 use일 때 놀이에 전해지는 첫 손짓, step은 매 프레임
const BOTS = String.raw`
(() => {
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), nrm = tst.nrm, rnd = (a, b) => a + Math.random() * (b - a), tap = (e, x, y) => { e.A.down(x, y); e.A.up(); };
// 금방가: 두드린다
tst.ai[3] = { step(e) { if (e.t < e.B.react) return; e.mem.acc = (e.mem.acc || 0) + e.B.rate / 60 * Math.max(0.2, 1 + nrm(0.35)); while (e.mem.acc >= 1) { e.mem.acc--; if (Math.random() >= e.B.slip) tap(e, 195, 430); } } };
// 배고파: 떨어질 자리의 그림자를 보고 입을 옮긴다. 방해꾼(냅킨, 슬리퍼)은 피한다
tst.ai[13] = {
  step(e) {
    const B = e.B, m = e.mem, s = e.snap, sn = e.see(B.react) || s; if (e.t < B.react) return; if (m.fx === undefined) { m.fx = 150; m.err = {}; e.A.down(150, 430); }
    const L = sn.items.filter(it => it.rem - B.react > -0.05).sort((a, b) => a.rem - b.rem); let tgt = s.mx;
    const aim = it => { const k = Math.round(it.x * 10); if (!(k in m.err)) m.err[k] = [nrm(B.aim), Math.random() < B.slip]; return m.err[k]; };
    const good = L.filter(it => !it.bad), f = L[0];
    if (f) {
      if (!f.bad) { const [er, sl] = aim(f); if (!sl) tgt = f.x + er; else if (good[1]) tgt = good[1].x; }
      else { const G = good[0]; tgt = G && Math.abs(G.x - f.x) >= 62 ? G.x : f.x + (s.mx >= f.x ? 80 : -80); }
    }
    const dm = clamp(tgt - s.mx, -B.speed / 60, B.speed / 60); m.fx += dm / s.gx; e.A.move(m.fx, 430);
  },
};

// 한입만: 눌러서 입을 벌리고, 점선 동그라미에 닿을 때쯤 뗀다. 예측해서 뗀다(보고 나서 뗄 틈이 없는 놀이)
tst.ai[11] = {
  step(e) {
    const B = e.B, m = e.mem, s = e.snap;
    if (s.ph === 'ready') { m.goal = null; m.wait = (m.wait === undefined ? B.react : m.wait) - 1 / 60; if (m.wait <= 0) { m.wait = undefined; e.A.down(195, 430); } return; }
    if (s.ph !== 'open') { m.wait = B.react; return; }
    if (m.goal === null || m.goal === undefined) m.goal = s.R + nrm(B.sd) * s.rate + (Math.random() < B.slip ? rnd(-1, 1) * s.R * 0.5 : 0);
    if (s.r >= m.goal) { e.A.up(); m.goal = null; }
  },
};

// 신나라: 탑이 기우는 쪽으로 손가락을 민다. 반응 시간 전의 기울기를 보고 밀기 속도를 정한다(비례). 손이 서툴면 가끔 멈칫하고 세기가 들쭉날쭉하다
tst.ai[5] = {
  step(e) {
    const B = e.B, m = e.mem, sn = e.see(B.react) || e.snap; if (e.t < B.react) return; if (m.fx === undefined) { m.fx = 195; e.A.down(195, 430); } if (m.hold > 0) { m.hold -= 1 / 60; return; }
    if (B.slip && Math.random() < B.slip / 12) { m.hold = 0.12; return; }
    const k = (B.kind === 'slow' ? 600 : 820) * (1 + nrm(B.kind === 'slow' ? 0.18 : 0.05)), v = clamp(sn.phi * k, -900, 900);
    m.fx += v / 60; e.A.move(m.fx, 430);
  },
};

// 최고봉: 양동이가 탑 가운데를 지나는 때를 읽어 누른다(지나갈 시각을 어림해 sd만큼 어긋나게)
tst.ai[1] = {
  step(e) {
    const B = e.B, m = e.mem, s = e.snap; if (e.t < B.react) return; if (s.busy) { m.plan = null; return; }
    if (m.plan === null || m.plan === undefined) {
      const d = s.top + nrm(B.aim * (B.kind === 'slow' ? 0.5 : 0.3)) - s.bx;
      if (s.vx * d > 0) { const tau = d / s.vx; if (tau < 0.12) m.plan = e.t + Math.max(0, tau + nrm(B.sd)); }
    }
    if (m.plan && e.t >= m.plan) { if (Math.random() >= B.slip * 0.5) e.A.down(195, 430), e.A.up(); m.plan = null; m.cool = e.t + 0.3; }
  },
};

// 왕눈이: 과자 봉지를 문 갈매기를 찾아 누른다. 찾는 데 갈매기 수에 비례한 시간이 걸리고, 서툴면 비껴 누르거나 헛짚는다
tst.ai[8] = {
  step(e) {
    const B = e.B, m = e.mem, s = e.snap; if (m.at === undefined) m.at = B.react + 0.035 * s.g.length * (B.kind === 'slow' ? 1.5 : 1);
    if (e.t < m.at) return; const T = s.g.find(q => q.item === 0); if (!T || T.fl) return;
    const pv = e.see(0.1), pT = pv && pv.g.find(q => q.item === 0), vel = pT ? (T.x - pT.x) / 0.1 : 0;
    let x = T.x + vel * B.react * 0.8 + nrm(B.aim * 0.5), y = T.y + nrm(B.aim * 0.5);
    if (Math.random() < B.slip) { const o = s.g[Math.floor(Math.random() * s.g.length)]; x = o.x; y = o.y; }
    e.A.down(x, y); e.A.up(); m.at = e.t + B.react * 0.8 + 0.2;
  },
};

// 방방이: 조여드는 동그라미가 맞는 자리에 닿는 때를 어림해 누른다. 보이기 시작한 뒤 반응 시간이 지나야 알아챈다
tst.ai[9] = {
  step(e) {
    const B = e.B, m = e.mem, s = e.snap; if (e.t < B.react) return;
    if (m.plan && e.t >= m.plan && m.plan < 9e8) { e.A.down(195, 430); e.A.up(); m.plan = null; m.prev = null; return; }
    if (s.busy || s.ph === null || s.ph === undefined) { m.plan = null; m.prev = null; return; }
    if (m.prev !== null && m.prev !== undefined && s.ph > m.prev + 0.1) m.plan = null; m.prev = s.ph;
    if (s.ph !== null && s.ph !== undefined && (m.plan === null || m.plan === undefined)) {
      const sn = e.see(B.react); if (!sn || sn.ph === null || sn.ph === undefined) return; const remain = sn.ph - B.react;
      if (remain > -0.05 && Math.random() >= B.slip) m.plan = e.t + Math.max(0, remain + nrm(B.sd) + (B.kind === 'slow' ? 0.02 : 0)); else m.plan = 1e9;
    }
  },
};

// 고함찬: 좌우로 비빈다. 한 번에 L픽셀씩 오가며 1초에 rate번 방향을 바꾼다. 서툴면 길이가 들쭉날쭉하고 가끔 멈칫한다
tst.ai[0] = {
  step(e) {
    const B = e.B, m = e.mem; if (e.t < B.react) return; if (m.fx === undefined) { m.fx = 195; m.dir = 1; m.run = 0; m.len = 100 + nrm(B.aim); m.hold = 0; e.A.down(195, 430); }
    if (m.hold > 0) { m.hold -= 1 / 60; return; }
    const sp = (B.kind === 'slow' ? 4 : 4.8) * 110 / 60; m.fx += m.dir * sp; m.run += sp; e.A.move(m.fx, 430);
    if (m.run >= m.len) { m.dir = -m.dir; m.run = 0; m.len = clamp(110 + nrm(B.aim * (B.kind === 'slow' ? 1.6 : 0.7)), 30, 200); if (Math.random() < B.slip * 0.6) m.hold = 0.15 + Math.random() * 0.2; }
  },
};

})();
`;

(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] }), err = [];
  let bad = 0;
  const ok = (n, v, x) => { if (!v) { process.exitCode = 1; bad++; } console.log(v ? '통과' : '실패', n, x === undefined ? '' : x); };
  const c = await b.newContext({ viewport: { width: 420, height: 700 } }), p = await c.newPage(); p.on('pageerror', e => err.push(String(e.stack || e).slice(0, 400))); p.on('console', m => { if (m.type() === 'error') err.push(m.text().slice(0, 300)); });
  await p.goto(PAGE);
  // 뼈대가 이미 들어 있는 빌드(옛 놀이가 이미 들어 있을 수 있다)에서도 지금의 src를 시험하도록, 함수로 감싸 이름이 겹치지 않게 얹고 PC_PLAY에만 덮어쓴다
  if (!(await p.evaluate(() => typeof PC_PLAY !== 'undefined'))) await p.addScriptTag({ content: 'const PC_PLAY = {};' });
  await p.addScriptTag({ content: '(() => {\n' + fs.readFileSync(path.join(__dirname, '../src/picnic-a.js'), 'utf8') + '\n})();' });
  await p.addScriptTag({ content: TOOLS }); await p.addScriptTag({ content: BOTS });
  const nos = NOS.filter(n => !ONLY || ONLY.includes(n));
  const have = await p.evaluate(nos => nos.filter(n => PC_PLAY[n]), nos);
  ok('놀이가 PC_PLAY에 들어 있다', have.length === nos.length, have.join(','));
  for (const no of have) {
    const sh = shots && fs.existsSync(shots) ? shots : null;
    if (shots && !sh) fs.mkdirSync(shots, { recursive: true });
    if (shots) {
      const d = await p.evaluate(no => tst.sheet(no), no), d2 = await p.evaluate(no => tst.stills(no), no);
      fs.writeFileSync(`${shots}/${String(no).padStart(2, '0')}-${NAMES[no]}.png`, Buffer.from(d.split(',')[1], 'base64')); fs.writeFileSync(`${shots}/${String(no).padStart(2, '0')}-${NAMES[no]}-사진.png`, Buffer.from(d2.split(',')[1], 'base64'));
    }
  }

  // ── 봇 ──
  const HANDS = { '잘하는 손': 'tst.GOOD', '느린 손': 'tst.SLOW', '가만히 있는 손': "({ kind: 'still', react: 0 })", '마구 두드리는 손': "({ kind: 'mash', react: 0 })", '누르고만 있는 손': "({ kind: 'hold', react: 0 })" };
  const table = {};
  for (const no of have) {
    table[no] = {};
    for (const lv of [0, 1, 2, 3]) for (const [name, expr] of Object.entries(HANDS)) { table[no][lv + name] = await p.evaluate(([no, lv, expr, n]) => tst.rate(no, lv, eval(expr), n), [no, lv, expr, N]); }
  }
  console.log(`\n봇 ${N}판씩, 이긴 비율(%)`);
  console.log('놀이      lv 잘하는 손  느린 손  가만히  마구 두드림  누르고만');
  for (const no of have) for (const lv of [0, 1, 2, 3]) { const r = k => String(Math.round(table[no][lv + k])).padStart(5); console.log(`${String(no).padStart(2)} ${NAMES[no].padEnd(4, '　')} ${lv}  ${r('잘하는 손')}    ${r('느린 손')}   ${r('가만히 있는 손')}   ${r('마구 두드리는 손')}     ${r('누르고만 있는 손')}`); }
  for (const no of have) {
    const T = table[no], L = NAMES[no];
    ok(`${L}: 잘하는 손 lv 0·1·2 모두 95% 이상`, [0, 1, 2].every(lv => T[lv + '잘하는 손'] >= 95), [0, 1, 2].map(lv => Math.round(T[lv + '잘하는 손'])).join('/'));
    ok(`${L}: 느린 손 lv 0에서 70% 이상`, T['0느린 손'] >= 70, Math.round(T['0느린 손']));
    ok(`${L}: 가만히 있는 손 5% 이하`, [0, 1, 2, 3].every(lv => T[lv + '가만히 있는 손'] <= 5), [0, 1, 2, 3].map(lv => Math.round(T[lv + '가만히 있는 손'])).join('/'));
    if (no !== 3) ok(`${L}: 마구 두드리는 손 30% 이하`, [0, 1, 2, 3].every(lv => T[lv + '마구 두드리는 손'] <= 30), [0, 1, 2, 3].map(lv => Math.round(T[lv + '마구 두드리는 손'])).join('/'));
    ok(`${L}: 누르고만 있는 손 10% 이하`, [0, 1, 2, 3].every(lv => T[lv + '누르고만 있는 손'] <= 10), [0, 1, 2, 3].map(lv => Math.round(T[lv + '누르고만 있는 손'])).join('/'));
  }

  // ── 쉬지 않고 소풍에서 실제로 나오는 조합: (lv 1, fast 1.1) (lv 2, 1.2) (lv 3, 1.3) (lv 3, 1.5) ──
  const COMBOS = [[1, 1.1, 95, 100, '잘하는 손 95% 이상'], [2, 1.2, 86, 100, '잘하는 손 90% 안팎(200판의 흔들림 4)'], [3, 1.3, 66, 98, '잘하는 손 70~95%(200판의 흔들림 3~4)'], [3, 1.5, 61, 94, '잘하는 손 65~90%(200판의 흔들림 4)']];
  for (const no of have) {
    const L = NAMES[no];
    for (const [lv, f, lo, hi, txt] of COMBOS) { const g = await p.evaluate(([no, lv, f, n]) => tst.rate(no, lv, tst.GOOD, n, f), [no, lv, f, N]); ok(`${L}: lv ${lv}·fast ${f}에서 ${txt}`, g >= lo - 1 && g <= hi, Math.round(g)); }
    if (no === 3 || no === 0) { const sl = await p.evaluate(([no, n]) => tst.rate(no, 2, tst.SLOW, n, 1.2), [no, N]); ok(`${L}: lv 2·fast 1.2에서 느린 손 40% 이상`, sl >= 40, Math.round(sl)); }
  }
  { const need = await p.evaluate(() => [1, 1.25, 1.5].map(f => { const o = PC_PLAY[3].make(2, f), n = o.test.snap().goal; return n * f / 5; })); ok('금방가: 어떤 fast에서도 필요한 두드림이 초당 4.0번 이하', need.every(v => v <= 4.0 + 1e-9), need.map(v => v.toFixed(2)).join('/')); }

  if (have.includes(8)) for (const lv of [0, 1, 2, 3]) { const r = await p.evaluate(lv => tst.hidden(lv), lv); ok(`왕눈이 lv${lv}: 시작 전에는 문 것이 안 보이고 시작하면 보인다`, r.same && r.started, JSON.stringify(r)); }
  // ── 그림과 반응 ──
  for (const no of have) {
    const L = NAMES[no];
    const dt = await p.evaluate(([no]) => [0, 1, 2, 3].map(lv => tst.drawTime(no, lv)), [no]);
    const worst = Math.max(...dt.map(d => d.p95)); ok(`${L}: draw 한 장 3ms 안쪽(95%)`, worst < 3, dt.map(d => `${d.mid.toFixed(2)}/${d.p95.toFixed(2)}/${d.max.toFixed(1)}`).join('  '));
    const cxn = await p.evaluate(no => tst.cxUse(no), no); ok(`${L}: draw가 cx를 직접 쓰지 않는다`, cxn === 0, cxn);
    for (const lv of [0, 1, 2, 3]) { const r = await p.evaluate(([no, lv]) => tst.react(no, lv), [no, lv]); ok(`${L} lv${lv}: 손짓 0.05초 안에 그림이 바뀐다`, r.same && r.diff, JSON.stringify(r)); }
    for (const won of [true, false]) { const r = await p.evaluate(([no, w]) => tst.stillPure(no, w), [no, won]); ok(`${L}: still(${won ? '이김' : '짐'}) 난수·시간 안 쓰고 같은 그림, 칸을 다 칠함`, r.used === 0 && r.same && r.blank === 0, JSON.stringify(r)); }
  }

  // ── 사진 글: 폴라로이드 안(폭 240, 26px 손글씨)에서 두 줄 안에 들어가는가 ──
  await p.evaluate(() => document.fonts.load('700 26px Gaegu', '가나다라마바사'));
  for (const no of have) {
    const r = await p.evaluate(no => { const g = document.createElement('canvas').getContext('2d'); g.font = '700 26px Gaegu'; const P = PC_PLAY[no], wrap = (s, w) => { const out = []; let line = ''; for (const word of s.split(' ')) { const t = line ? line + ' ' + word : word; if (line && g.measureText(t).width > w) { out.push(line); line = word; } else line = t; } out.push(line); return out; }; return [P.win, P.ng].map(s => { const L = wrap(s, 240); return { n: L.length, w: Math.max(...L.map(l => g.measureText(l).width)) }; }); }, no);
    ok(`${NAMES[no]}: 사진 글이 두 줄, 폭 240 안`, r.every(x => x.n <= 2 && x.w <= 240), JSON.stringify(r.map(x => [x.n, Math.round(x.w)])));
  }
  if (err.length) console.log('페이지 오류', err.slice(0, 5));
  ok('페이지 오류 없음', !err.length);
  await b.close();
})();
