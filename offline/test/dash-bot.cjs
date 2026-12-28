// 런의 셈(src/dash.js의 '// ---- 그림' 앞쪽)을 그림 없이 노드에서 그대로 돌리는 봇.
// 봇은 사람이 아니니 서로 견주는 데만 쓴다. e 놓침(간격 1.2초 기준), s 때의 어긋남(초), greed 옆 갈래 코인을 노릴 확률, dare 아슬하게 피하려는 비율, save 능력으로 살려 보려는 비율, late 보인 지 몇 초 뒤에야 아는가.
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../src/dash.js'), 'utf8').split('// ---- 그림')[0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const D = new Function('clamp', 'hash', 'save', 'record', src + '\nreturn { dhRun, DH_PALS, DH_PLACES, DH_HIT, DH_TXT, DH_PNAME, DH_V, DH_G, DH_KIND, dhLerp, dhBook, DH_SPD, DH_JT, DH_JA, DH_LT, DH_HT, DH_CN, DH_LOW, DH_TALL, DH_DEEP, DH_SEE, DH_PLACE_M, dhPrice, DH_DIG_S };')(clamp, hash, { get: () => null, set() {} }, () => 0);
const BOTS = {
  perfect: { e: 0, s: 0, greed: 0, dare: 0, save: 0 },
  weak: { e: 0.16, s: 0.12, greed: 0.2, dare: 0.05, save: 0.15 },
  first: { e: 0.1, s: 0.095, greed: 0.35, dare: 0.15, save: 0.3 },
  mid: { e: 0.05, s: 0.075, greed: 0.5, dare: 0.3, save: 0.5 },
  good: { e: 0.02, s: 0.055, greed: 0.65, dare: 0.45, save: 0.65 },
};
// 한 판. o는 dhRun의 o, how는 봇. 돌려주는 것: 판 끝의 상태(S)와 부딪힌 자리
function play(o, how, max) {
  const S = D.dhRun(o), R = S.R, rnd = (a, b) => a + R() * (b - a), gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += R(); return (u - 3) / 0.7071; };
  const p = S.params, q = [], seen = new Set(), since = {}; let now = 0, plan = null, late = how.late || 0, dt = 1 / 60, t = 0; const hits = [];
  const ln = (x, k) => x; const mash = how.mash;
  function think(r) {
    const v = S.vNow(), tr = (r.z - S.dist) / v, press = Math.pow(1.2 / Math.max(0.5, r.g), 1.6), e = how.e * press; let at0 = now + rnd(0.1, 0.24);
    let from = S.lane;
    if (r.hole !== undefined && R() < (how.hole === undefined ? 0.8 : how.hole)) { const l = r.hole === 'all' ? S.lane : r.hole; if (l !== S.lane) q.push({ at: at0, k: 'L', l }); r.dive = 1; return q.sort((a, b) => a.at - b.at); }
    if (r.pud !== undefined && R() < (how.pud === undefined ? 0.5 : how.pud)) { if (r.pud !== S.lane) q.push({ at: at0, k: 'L', l: r.pud }); return q.sort((a, b) => a.at - b.at); }
    if (r.pat === 'side' && R() < how.greed && Math.abs(r.sl - S.lane) === 1) { q.push({ at: at0, k: 'L', l: r.sl }); from = r.sl; at0 = Math.max(at0 + 0.2, now + tr - 0.36 + gauss() * how.s * 0.7); r.greedy = 1; if (R() < e * 0.5) at0 += rnd(0.15, 0.5); }
    if (from !== r.p || r.greedy) { let d = at0; if (!r.greedy && r.cells[from + 1] !== '.' && R() < how.dare) d = Math.max(at0, now + tr - 0.36 + gauss() * how.s * 0.6); if (R() < e) d = now + tr - rnd(-0.25, 0.22); q.push({ at: d, k: 'L', l: r.p, row: r }); }
    const bite = S.P.ab.on === 'bite' && S.ab.cd <= 0 && R() < how.save;
    if (r.act === 'J' && !bite) { let d = now + tr - p.JT / 2 + gauss() * how.s; if (R() < e) d += rnd(0.12, 0.5); q.push({ at: Math.max(d, now + 0.02), k: 'J', row: r }); }
    if (r.act === 'D') { let d = now + tr - 0.27 + gauss() * how.s; if (R() < e) d += rnd(0.12, 0.5); q.push({ at: Math.max(d, now + 0.02), k: 'D', row: r }); }
    for (const a of q) if (a.row && a.tr === undefined) a.tr = tr - (a.at - now);
    q.sort((a, b) => a.at - b.at);
  }
  const due = a => a.row ? (a.row.z - S.dist) / S.vNow() <= a.tr + 1e-9 : a.at <= now;
  let wasAir = false;
  while (!S.over && t < (max || 600)) {
    now += dt; t += dt;
    if (how.mash) { if (now > (S.mashAt || 1)) { S.mashAt = now + rnd(how.mash[3], how.mash[4]); const u = R(); if (u < how.mash[0]) S.jump(); else if (u < how.mash[0] + how.mash[1]) S.duckDo(); else if (how.mash[2]) { const d = S.lane === 0 ? (R() < 0.5 ? -1 : 1) : -S.lane; S.move(d); } } }
    else if (how.idle) { }
    else {
      const nx = S.rows.find(r => !r.done && !r.endRow && r.kind !== 'chest');
      for (const r of S.rows) if (!(r.id in since)) since[r.id] = now;
      if (nx && !seen.has(nx.id) && now - since[nx.id] >= late) { seen.add(nx.id); if (!nx.tut || how.tut) think(nx); }
      if (how.tutBot) how.tutBot(S, nx);
      if (S.hold > 0.4 && S.tut.row) { const b = S.tut.row.tut; if (b === 1) S.move(S.tut.row.p - S.lane || 1); else if (b === 2) S.jump(); else S.duckDo(); }   // 배우는 장애물 앞에서 세상이 멈추면 화살표대로 한다
      for (;;) { const w = q.findIndex(due); if (w < 0) break; const a = q.splice(w, 1)[0]; if (a.k === 'L') { const d = a.l - S.lane; if (d) { S.move(Math.sign(d)); if (Math.abs(d) === 2) q.unshift({ at: now + 0.12, k: 'L', l: a.l }); } } else if (a.k === 'J') S.jump(); else S.duckDo(); }
      // 능력으로 살려 보기: 비킬 틈을 놓쳐 막힌 갈래에 서 있으면 손으로 켜는 능력을 쓴다
      { const r = S.rows.find(r => !r.done && !r.endRow && r.kind !== 'chest'), A = S.P.ab;
        if (r && !r.eye && (r.z - S.dist) / S.vNow() < 0.62) { r.eye = 1; const c = r.cells[S.lane + 1], going = q.some(a => a.k === 'L' && a.row === r && (r.z - S.dist) / S.vNow() > 0.4);
          if ((c === 'X' || c === 'H' || c === 'F') && !going && S.lx === S.lane && R() < how.save) {
            if (A.on === 'air' && !S.airUsed) { S.jump(); q.push({ at: now + 0.16, k: 'J' }); }
            else if (A.on === 'duck' && S.ab.cd <= 0) S.duckDo();
            else if (A.on === 'jump' && A.fx === 'fly' && S.ab.cd <= 0) S.jump();
            else if (A.on === 'jump' && A.every && S.ab.n % A.every === A.every - 1) S.jump();
            else if (A.fx === 'swap' && S.fx.swap > 0 && c !== 'F') S.jump(); } } }
      // 방방이의 한 번 더
      if (how.hop2 && S.P.ab.on === 'air') { const nx2 = S.rows.find(r => !r.done); if (nx2 && S.y > 40 && (nx2.z - S.dist) / S.vNow() < 0.3) S.jump(); }
    }
    S.update(dt); if (S.ev.length) { for (const e of S.ev) if (how.on) how.on(e, S); S.ev.length = 0; }
  }
  return S;
}
module.exports = { D, BOTS, play };
