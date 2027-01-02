// 「로봇 곧이곧대로」의 셈을 노드에서 잰다. 합격 기준은 docs/games/robot.md 10장.
// 쓰기: node test/robot-sim.cjs          모든 기준(1분 안쪽)
//       node test/robot-sim.cjs why      까닭 글 표본만 보기
// 부스 번호는 셈 안에서 0~11이고, 글에 적을 때는 1~12번이다.
const fs = require('fs'), path = require('path');
const R = new Function(fs.readFileSync(path.join(__dirname, '../src/cast.js'), 'utf8') + '\n' + fs.readFileSync(path.join(__dirname, '../src/robot-sim.js'), 'utf8') +
  '\nreturn { CAST, RB_IF, RB_DO, RB_BOOTHS, RB_OOPS, RB_SECRET, RB_HEAD, rbLine, rbWant, rbMem, rbServe, rbWhyText, rbRun, rbRight, rbSize, rbSecret, rbSame, rbDull, rbJo, rbPace, rbRnd };')();
const { CAST, RB_IF, RB_DO, RB_BOOTHS: BO, RB_OOPS, RB_SECRET, rbLine, rbWant, rbMem, rbServe, rbWhyText, rbRun, rbRight, rbSize, rbSecret, rbSame, rbDull, rbJo, rbPace, rbRnd } = R;
let bad = 0; const ok = (yes, w) => { if (!yes) bad++; console.log((yes ? '통과 ' : '실패 ') + w); }, pc = v => Math.round(v * 1000) / 10 + '%', info = w => console.log('참고 ' + w);
const num = b => (b + 1) + '번 ' + BO[b].name, ALL = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const only = process.argv[2];

// ---- 명령 공간. 한 부스의 조각과 머리로 만들 수 있는 모든 명령
function space(b, o = {}) {
  const B = BO[b];
  const conds = []; for (const k of B.iff) for (const n of B.neg ? [false, true] : [false]) conds.push({ c: k, n });
  const rows = B.rows.map(Rw => {
    const opts = [null], heads = o.heads ? Rw.heads.filter(h => o.heads.includes(h)) : Rw.heads;
    const dos = B.dos.filter(d => d !== o.noDo), reps = [null, ...(Rw.rep ? B.reps.filter(x => x !== o.noRep) : [])];
    for (const h of heads) for (const a of dos) for (const r of reps) {
      if (h === 'al' || h === 'el') opts.push(rbW(h, 0, a, { r }));
      else for (const q of conds) {
        opts.push(rbW(h, q.c, a, { n: q.n, r }));
        if (Rw.two) for (const j of ['an', 'or']) for (const q2 of conds) opts.push(rbW(h, q.c, a, { n: q.n, j, d: q2.c, m: q2.n, r }));
      }
    }
    return opts;
  });
  const bx = B.box ? [0, 1, 2].map(() => [null, ...B.dos]) : [];
  const lens = [...rows.map(x => x.length), ...bx.map(x => x.length)], total = lens.reduce((a, b) => a * b, 1);
  const make = idx => ({ rows: rows.map((x, i) => x[idx[i]]), box: bx.length ? bx.map((x, i) => x[idx[rows.length + i]]) : [null, null, null] });
  return { rows, bx, lens, total, make };
}
function rbW(h, c, a, o) { return { h, c: c || null, n: !!(o && o.n), j: (o && o.j) || null, d: (o && o.d) || null, m: !!(o && o.m), a: a || null, r: (o && o.r) || null }; }
function each(sp, cap, seed, fn) {   // 다 돌리거나(작으면) cap개를 고르게 뽑는다
  if (sp.total <= cap) {
    const idx = sp.lens.map(() => 0);
    for (let t = 0; t < sp.total; t++) { fn(sp.make(idx)); for (let k = idx.length - 1; k >= 0; k--) { if (++idx[k] < sp.lens[k]) break; idx[k] = 0; } }
    return sp.total;
  }
  const r = rbRnd(seed);
  for (let t = 0; t < cap; t++) fn(sp.make(sp.lens.map(l => Math.floor(r() * l))));
  return cap;
}
const lineCache = {}, lineOf = (b, s) => lineCache[b * 1000 + s] || (lineCache[b * 1000 + s] = rbLine(b, s, false));
function wins(b, P, s) {   // 코는 늘 맞게 누른다
  const L = lineOf(b, s), mem = rbMem(); let w = 0;
  for (let i = 0; i < L.length; i++) if (!rbServe(P, L[i], mem, L[i].scared, b).ok && ++w > BO[b].miss) return false;
  return true;
}
function sig(b, P) {   // 글이 같은지 보는 이름표. 한 번도 안 켜지는 줄은 없는 줄로 친다
  const hit = new Set();
  for (let s = 1; s <= 4; s++) { const L = lineOf(b, s), mem = rbMem(); for (const g of L) rbServe(P, g, mem, g.scared, b).trace.forEach(t => { if (t.hit) hit.add(t.row); }); }
  const row = r => {
    if (r.h === 'al' || r.h === 'el') return [r.h, r.a, r.r].join(',');
    const cs = [[r.c, r.n]]; if (r.d && BO[b].rows[0] && BO[b].rows.some(x => x.two)) cs.push([r.d, r.m]);
    cs.sort((x, y) => (x[0] + x[1] < y[0] + y[1] ? -1 : 1));
    return [r.h, cs.map(x => (x[1] ? '!' : '') + x[0]).join(cs.length > 1 ? r.j || 'an' : ''), r.a, r.r].join(',');
  };
  const usedBox = P.rows.some((r, i) => r && hit.has(i) && r.a === 'bx');
  return P.rows.map((r, i) => (r && hit.has(i) ? row(r) : '')).join('|') + (usedBox ? '#' + P.box.join() : '');
}
const say = (b, P) => P.rows.map(r => r && r.a ? (RB_HEAD_T[r.h] + (r.h === 'if' || r.h === 'ei' ? ' ' + (r.n ? '!' : '') + r.c + (r.d ? ' ' + (r.j === 'or' ? '또는' : '그리고') + ' ' + (r.m ? '!' : '') + r.d : '') : '') + ' → ' + r.a + (r.r ? '×' + r.r : '')) : '-').join(' / ') + (P.box.some(Boolean) ? ' 묶음[' + P.box.filter(Boolean).join(' ') + ']' : '');
const RB_HEAD_T = { al: '늘', if: '만약', ei: '아니고', el: '아니면' };
// 이웃 명령: 본보기에서 한두 줄(과 묶음 한 칸)을 바꾼 것 가운데 이기는 것
function neighbors(b) {
  const sp = space(b), ans = BO[b].ans, out = new Map(); if (!sp.rows.length) return out;
  const add = P => { for (let s = 1; s <= 3; s++) if (!wins(b, P, s)) return; const k = sig(b, P); if (!out.has(k)) out.set(k, P); };
  const base = () => ({ rows: ans.rows.map(r => r), box: ans.box.slice() });
  for (let i = 0; i < sp.rows.length; i++) for (const a of sp.rows[i]) { const P = base(); P.rows[i] = a; add(P); }
  for (let i = 0; i < sp.rows.length; i++) for (let j = i + 1; j < sp.rows.length; j++) for (const a of sp.rows[i]) for (const c of sp.rows[j]) { const P = base(); P.rows[i] = a; P.rows[j] = c; add(P); }
  for (let k = 0; k < sp.bx.length; k++) for (const a of sp.bx[k]) { const P = base(); P.box[k] = a; add(P); }
  return out;
}

// ---- 0. 표가 제대로 섰나
function tables() {
  ok(BO.length === 12 && RB_OOPS.length === 12 && RB_SECRET.length === 3, '부스 열둘, 난리 열둘, 비밀 명령 세 단계');
  ok(BO.every(b => b.name && b.ask && b.hint && b.win && b.ans && CAST[b.who] && b.lines > 0 && b.rows.length > 0), '부스마다 이름·부탁·힌트·성공 글·본보기·주인이 있다');
  ok(BO.every(b => b.par === rbSize(b.ans)) && BO.map(b => b.par).join() === '2,2,3,5,4,3,4,6,5,6,5,9', '본보기의 par가 조각 수와 같다 (' + BO.map(b => b.par).join(' ') + ')');
  ok(BO.every(b => [...b.iff, ...b.dos].every(k => RB_IF[k] || RB_DO[k]) && b.ans.rows.every(r => !r.c || RB_IF[r.c]) && b.ans.rows.every(r => !r.a || RB_DO[r.a])), '조각 열쇠가 모두 표에 있다');
  ok(BO.every(b => b.ans.rows.filter(r => r.a).every(r => b.dos.includes(r.a) && (!r.c || b.iff.includes(r.c)) && (!r.d || b.iff.includes(r.d)))), '본보기는 그 부스의 조각만 쓴다');
  ok(BO[6].pre && !rbRun(6, BO[6].pre, 1).ok, '7번: 처음 짜여 있는 명령은 고장 나 있다');
}

// ---- 1. 풀리나
function solvable() {
  const bad0 = []; for (const b of ALL) { let w = 0; for (let s = 1; s <= 300; s++) if (rbRun(b, BO[b].ans, s, g => g.scared).ok) w++; if (w < 300) bad0.push(num(b) + ' ' + w + '/300'); }
  ok(!bad0.length, '본보기가 씨앗 300개에서 모두 성공(코는 맞게)' + (bad0.length ? ' - ' + bad0.join(', ') : ''));
  ok(ALL.every(b => rbRight(b, BO[b].ans)), '본보기는 rbRight가 참');
  const noNose = [5, 11].map(b => { let w = 0; for (let s = 1; s <= 100; s++) if (rbRun(b, BO[b].ans, s, () => false).ok) w++; return w; });
  ok(noNose.every(w => w === 0), '코를 안 누르면 6번과 12번은 진다(' + noNose.join(', ') + '/100)');
  for (const b of [5, 11]) {
    const a = [0, 0], c = [0, 0];
    for (let s = 1; s <= 300; s++) {
      const r1 = rbRnd(s * 7 + b), r2 = rbRnd(s * 13 + b);
      if (rbRun(b, BO[b].ans, s, g => (g.scared ? r1() >= 0.15 : false)).ok) a[0]++;   // 떠는 아이의 코를 15% 놓친다
      if (rbRun(b, BO[b].ans, s, g => (r2() < 0.15 ? !g.scared : g.scared)).ok) c[0]++; // 모든 아이에게 15%로 틀리게 누른다
    }
    ok(a[0] / 300 >= 0.85, num(b) + ': 코를 15% 놓치는 봇이 ' + pc(a[0] / 300) + ' 성공 (기준 85%)');
    info(num(b) + ': 아무에게나 15% 틀리게 누르는 봇은 ' + pc(c[0] / 300) + ' 성공. 둘까지 봐주면 12명 중 셋 이상 틀릴 확률이 26%라 85%에 못 미친다');
  }
}

// ---- 2, 3, 4, 5. 생각해야 풀리나, 운으로 통과하지 않나, 답이 하나가 아닌가, 앞 답으로 풀리지 않나
function thinking() {
  const LIMIT = [0.2, 0.2, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05], res = [];
  for (const b of ALL) {
    const sp = space(b); let n = 0, w = 0, lucky = 0, luckyN = 0;
    const cnt = each(sp, 200000, 1000 + b, P => {
      n++;
      if (!wins(b, P, 1)) return;
      w++;
      for (let s = 2; s <= 5; s++) { luckyN++; if (wins(b, P, s)) lucky++; }
    });
    res.push({ b, total: sp.total, n: cnt, w, rate: w / cnt, lucky: luckyN ? lucky / luckyN : 1 });
  }
  for (const r of res) {
    const lim = LIMIT[r.b];
    ok(r.rate <= lim, `${num(r.b)}: 이기는 명령 ${pc(r.rate)} (${r.w}/${r.n}, 전체 ${r.total}${r.total > r.n ? '에서 뽑음' : ''}) 기준 ${pc(lim)} 이하`);
  }
  const lucky = res.filter(r => r.w > 0), low = lucky.filter(r => r.lucky < 0.95);
  ok(!low.length, '한 씨앗에서 이긴 명령이 다른 씨앗에서도 이긴다: ' + lucky.map(r => (r.b + 1) + '번 ' + pc(r.lucky)).join(', ') + (low.length ? ' - 모자람: ' + low.map(r => r.b + 1).join(',') : ''));
  const few = res.filter(r => r.w === 0).map(r => r.b + 1);
  if (few.length) info('뽑은 명령 가운데 이긴 것이 없는 부스: ' + few.join(', ') + '번 (본보기 이웃으로 답이 여럿인지 따로 잰다)');
  // 답이 하나가 아닌가. 본보기에서 한두 줄을 바꾼 것 가운데 이기면서 글이 다른 것
  const alt = {};
  for (const b of [3, 4, 6, 7, 8, 9, 10, 11]) { const m = neighbors(b), ak = sig(b, BO[b].ans); alt[b] = [...m.entries()].filter(e => e[0] !== ak).map(e => e[1]); }
  ok([3, 4, 6, 7, 8, 9, 10, 11].every(b => alt[b].length >= 1), '4, 5, 7~12번에 글이 다른 답이 둘 이상: ' + [3, 4, 6, 7, 8, 9, 10, 11].map(b => (b + 1) + '번 +' + alt[b].length).join(', '));
  for (const b of [3, 4, 6, 7, 8, 9, 10, 11]) if (alt[b].length) info(num(b) + ' 다른 답 보기: ' + say(b, alt[b][0]));
  // 앞 답으로 풀리지 않나
  const z = (b, o) => { let w = 0; const cnt = each(space(b, o), 200000, 77, P => { if (wins(b, P, 1)) w++; }); return [w, cnt]; };
  let r = z(3, { heads: ['if'] }); ok(r[0] === 0, `4번: 만약만 셋이면 ${r[0]}/${r[1]} 이긴다`);
  r = z(9, { noDo: 'ze' }); ok(r[0] === 0, `10번: 주먹 없이는 ${r[0]}/${r[1]} 이긴다`);
  r = z(8, { noRep: 'fu' }); ok(r[0] === 0, `9번: 횟수만으로는 ${r[0]}/${r[1]} 이긴다`);
}

// ---- 6. 까닭이 맞나
const SEE = [   // 까닭 글 토막이 실제와 맞는지 보는 독립된 판정
  ['모자를 썼다', c => c.ac === 1], ['모자를 안 썼다', c => c.ac !== 1], ['안경을 썼다', c => c.ac === 0], ['안경을 안 썼다', c => c.ac !== 0],
  ['키가 크다', c => c.ta === 0], ['키가 작다', c => c.ta === 1], ['별 옷을 입었다', c => c.cl === 2], ['별 옷이 아니다', c => c.cl !== 2],
  ['물방울 옷을 입었다', c => c.cl === 1], ['물방울 옷이 아니다', c => c.cl !== 1], ['우산을 들었다', c => c.it === 1], ['우산이 없다', c => c.it !== 1],
  ['떡볶이를 들었다', c => c.sn === 0], ['떡볶이를 안 들었다', c => c.sn !== 0], ['붕어빵을 들었다', c => c.sn === 1], ['붕어빵을 안 들었다', c => c.sn !== 1]
];
const hasFinal = w => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return c >= 0 && c % 28 > 0; };
function reasons() {
  const NEED = ['인사', '문 열기', '문 닫기', '물', '사탕', '풍선', '사진', '놀래키기', '포옹', '우비', '솜사탕 감기', '국자', '건네기', '종소리'];
  let josaBad = CAST.filter(c => rbJo(c.name, '은는') !== (hasFinal(c.name) ? '은' : '는')).length + NEED.filter(w => rbJo(w, '이가') !== (hasFinal(w) ? '이' : '가')).length;
  ok(josaBad === 0, '조사 고르기가 받침과 맞다(이름 열여섯, 낱말 ' + NEED.length + ')');
  let tot = 0, bad1 = [], shown = {}, kinds = {};
  for (const b of ALL) {
    const sp = space(b), r = rbRnd(500 + b); let got = 0, tries = 0;
    while (got < 500 && tries < 20000) {
      tries++;
      const P = sp.make(sp.lens.map(l => Math.floor(r() * l))), L = lineOf(b, 1 + (tries % 7)), mem = rbMem();
      let anyWrong = false;
      L.forEach(g => {
        const o = rbServe(P, g, mem, g.scared, b), c = CAST[g.id];
        if (o.ok) { if (o.why) bad1.push(num(b) + ': 맞는데 why가 있다'); return; }
        anyWrong = true; tot++;
        const w = o.why, t = w && rbWhyText(b, g, w), F = o.acts.filter(a => a !== 'pl' && a !== 'ze'), fail = m => bad1.push(`${num(b)} ${c.name} ${m}: ${t}`);
        if (!w) return fail('why 없음');
        kinds[w.kind] = (kinds[w.kind] || 0) + 1;
        if (!['miss', 'extra', 'wrong', 'order', 'count'].includes(w.kind)) return fail('종류');
        if (w.got && !F.includes(w.got) && w.got !== 'bx') return fail('got가 한 일이 아니다');
        if (w.need && !o.want.includes(w.need)) return fail('need가 바라는 것이 아니다');
        if (w.kind === 'miss' && !(F.filter(a => a === w.need).length < o.want.filter(a => a === w.need).length)) return fail('miss인데 빠진 게 없다');
        if (w.kind === 'extra' && w.got !== 'bx' && !(F.filter(a => a === w.got).length > o.want.filter(a => a === w.got).length)) return fail('extra인데 더 한 게 아니다');
        if (w.kind === 'wrong' && !(F.includes(w.got) && !o.want.includes(w.got) || F.filter(a => a === w.got).length > o.want.filter(a => a === w.got).length)) return fail('wrong인데 엉뚱한 게 아니다');
        if (w.kind === 'order' && [...F].sort().join() !== [...o.want].sort().join()) return fail('order인데 구성이 다르다');
        if (w.kind === 'count' && !(w.gn === F.filter(a => a === w.got).length && w.nn === o.want.filter(a => a === w.got).length && w.gn !== w.nn)) return fail('count 수가 다르다');
        if (w.row >= 0 && !(o.trace[w.row] && o.trace[w.row].hit && o.trace[w.row].acts.includes(w.got))) return fail('탓한 줄이 그 일을 안 했다');
        if (!t || /undefined|NaN|null|\[object/.test(t) || !/\.$/.test(t) || (w.got !== 'bx' && !t.includes(c.name))) return fail('글이 이상하다');
        for (const s of SEE) if (t.includes(s[0]) && !s[1](c)) return fail('생김새와 어긋난다(' + s[0] + ')');
        if (t.includes('떨고 있었다') !== (t.includes('덜덜 떨고') && g.scared) && t.includes('덜덜')) return fail('떠는지 어긋난다');
        if (t.includes('떨지 않았다') && g.scared) return fail('떠는 아이인데 안 떤다고 한다');
        if (t.includes('세 번째 손님이다') && (mem.k) % 3 !== 0) return fail('세 번째가 아닌데 세 번째라 한다');
        // 조사: 이름 뒤와 낱말 뒤
        const m = t.match(new RegExp(c.name + '(은|는)'));
        if (m && m[1] !== (hasFinal(c.name) ? '은' : '는')) return fail('이름 조사');
        for (const nn of NEED) for (const jj of ['이', '가']) if (t.includes(' ' + nn + jj + ' ') && jj !== (hasFinal(nn) ? '이' : '가')) return fail('낱말 조사 ' + nn);
        const key = b + ':' + w.kind; if ((shown[key] = (shown[key] || 0) + 1) === 1) shown[key + 't'] = t;
      });
      if (anyWrong) got++;
    }
  }
  ok(tot > 0 && bad1.length === 0, `까닭이 맞다: 틀린 명령 부스마다 500개, 틀린 손님 ${tot}명 (${Object.entries(kinds).map(e => e[0] + ' ' + e[1]).join(', ')})` + (bad1.length ? ' - 어긋남 ' + bad1.length + '건, 처음 다섯: ' + bad1.slice(0, 5).join(' / ') : ''));
  console.log('-- 부스마다 나온 까닭 글 (눈으로 조사와 뜻을 본다)');
  for (const b of ALL) for (const k of ['extra', 'wrong', 'miss', 'order', 'count']) if (shown[b + ':' + k]) console.log(`  ${b + 1}번 ${k}: ${shown[b + ':' + k + 't']}`);
}

// ---- 7. 난리
function oops() {
  const where = { blank: 0, door: 0, flood: 1, both: 3, what: 3, spill: 8, stick: 7, hand: 9, hug: 5, scare: 5, loop: 11, coat: 6 };
  const seen = {};
  const sp = {}; for (const b of new Set(Object.values(where))) sp[b] = space(b);
  for (const b in sp) each(sp[b], 30000, 9 + +b, P => { for (let s = 1; s <= 2; s++) { const r = rbRun(+b, P, s, g => g.scared); for (const o of r.oops) (seen[o] = seen[o] || new Set()).add(+b); } });
  for (const b of [1, 2]) each(space(b), 30000, 5, P => { if (rbRun(b, P, 1, g => g.scared).oops.includes('flood')) (seen.flood = seen.flood || new Set()).add(b); });
  const miss = RB_OOPS.filter(o => !(seen[o.id] && [...seen[o.id]].some(b => b === where[o.id] || o.id === 'blank' || (o.id === 'flood' && b < 3) || (o.id === 'both' && (b === 3 || b === 10)) || (o.id === 'what' && sp[b])))).map(o => o.id);
  ok(!miss.length, '난리 열둘을 그 부스의 조각으로 볼 수 있다' + (miss.length ? ' - 못 본 것: ' + miss.join(',') : ': ' + RB_OOPS.map(o => o.id + '@' + [...seen[o.id]].map(x => x + 1).join('/')).join(' ')));
}

// ---- 줄 불변 조건
function lines() {
  const fail = [], cnt = b => { let n = 0; return () => n++; };
  const sa = (L, i) => i > 0 && CAST[L[i].id].cl === CAST[L[i - 1].id].cl;
  const stat = { sa: [99, 0], saha: [99, 0] };
  for (let s = 1; s <= 300; s++) for (const b of ALL) {
    const L = rbLine(b, s, false), ids = L.map(g => g.id);
    if (L.length !== BO[b].lines) fail.push(num(b) + ' 길이 ' + L.length);
    if (new Set(ids).size !== ids.length) fail.push(num(b) + ' 같은 아이가 둘');
    const sc = L.filter(g => g.scared).length;
    if (b === 5 && sc !== 4) fail.push('6번 떠는 아이 ' + sc);
    if (b === 11 && (sc !== 3 || !L.some(g => g.scared && CAST[g.id].cl === 2))) fail.push('12번 떠는 아이 ' + sc + ' 또는 별 옷 없음');
    if (b !== 5 && b !== 11 && sc) fail.push(num(b) + ' 떠는 아이가 있다');
    if (b === 8) { const c = [2, 3, 4].map(z => L.filter(g => g.cup === z).length); if (c.some(x => x < 3) || c.reduce((a, q) => a + q) !== 16) fail.push('9번 컵 ' + c); } else if (L.some(g => g.cup)) fail.push(num(b) + ' 컵');
    if (b === 10) { const a = L.filter((g, i) => sa(L, i)).length, h = L.filter((g, i) => sa(L, i) && CAST[g.id].ac === 1).length; stat.sa = [Math.min(stat.sa[0], a), Math.max(stat.sa[1], a)]; stat.saha = [Math.min(stat.saha[0], h), Math.max(stat.saha[1], h)]; if (a < 5 || h < 2) fail.push('11번 같은 옷 ' + a + ' 같은 옷+모자 ' + h); }
    if (b === 9 && L.filter((g, i) => (i + 1) % 3 === 0).length !== 4) fail.push('10번 종 수');
    if (JSON.stringify(rbLine(b, s, false)) !== JSON.stringify(L)) fail.push(num(b) + ' 씨앗이 같은데 줄이 다르다');
  }
  ok(!fail.length, '손님 줄: 길이(' + BO.map(b => b.lines).join(' ') + '), 중복 없음, 6번 넷·12번 셋이 떨고 12번엔 떠는 별 옷, 9번 컵 셋 이상씩, 10번 종 네 번, 11번 같은 옷 5 이상(' + stat.sa.join('~') + ')·같은 옷+모자 2 이상(' + stat.saha.join('~') + ')' + (fail.length ? ' - ' + fail.slice(0, 5).join(', ') : ''));
  const diff = new Set(); for (let s = 1; s <= 30; s++) diff.add(rbLine(0, s, false).map(g => g.id).join());
  ok(diff.size >= 25, '씨앗마다 줄이 다르다(' + diff.size + '/30)');
  const fl = new Set(); for (let s = 1; s <= 60; s++) fl.add(rbLine(5, s, false).filter(g => g.scared).map(g => g.id).join());
  ok(fl.size >= 40, '떠는 아이가 줄마다 바뀐다(' + fl.size + '/60)');
  // 연습 줄
  const pf = [];
  for (let s = 1; s <= 200; s++) for (const b of ALL) {
    const L = rbLine(b, s, true), C = L.map(g => CAST[g.id]), has = f => L.some((g, i) => f(C[i], g, i)), sa2 = i => i > 0 && C[i].cl === C[i - 1].cl;
    if (L.length !== (b === 4 ? 7 : 5)) pf.push(num(b) + ' 연습 길이 ' + L.length);
    if (b === 3 && !has(c => c.ac === 0 && c.ta === 0)) pf.push('4번 연습에 안경 쓴 큰 애가 없다');
    if (b === 10 && !has((c, g, i) => sa2(i) && c.ac === 1)) pf.push('11번 연습에 같은 옷+모자가 없다');
    const wants = L.map((g, i) => rbWant(b, g, i, i ? L[i - 1] : null).join());
    if (b !== 0 && b !== 9 && new Set(wants).size < 2) pf.push(num(b) + ' 연습 가지가 하나뿐');
    if (b === 5 && !(L.some(g => g.scared) && L.some(g => !g.scared))) pf.push('6번 연습 떠는 아이');
    if (b === 11 && !(L.some(g => g.scared) && L.some(g => !g.scared && CAST[g.id].cl === 2))) pf.push('12번 연습 가지');
    if (b === 4 && !(has(c => c.cl === 2 && c.ta === 1) && has(c => c.cl === 2 && c.ta === 0) && has(c => c.cl !== 2 && c.ta === 0) && has(c => c.cl !== 2 && c.ta === 1))) pf.push('5번 연습에 넷 다 나오지 않는다');
  }
  ok(!pf.length, '연습 줄: 다섯(5번은 일곱), 가지마다 한 명 이상, 4번은 안경 쓴 큰 애, 11번은 같은 옷+모자' + (pf.length ? ' - ' + pf.slice(0, 5).join(', ') : ''));
  // 줄이 오는 동안 mem이 제대로 이어지나
  const L = rbLine(9, 3, false), mem = rbMem(); L.forEach(g => rbServe(BO[9].ans, g, mem, false, 9));
  ok(mem.k === 14 && mem.n >= 0 && mem.n <= 2 && mem.prev === L[13], '10번: mem이 줄 끝에서 열네 번째, 손가락 ' + mem.n);
}

// ---- 규칙 몇 가지를 손으로 확인
function rules() {
  const run = (b, rows, g, o) => { const mem = rbMem(); if (o && o.prev) mem.prev = o.prev; if (o && o.n) mem.n = o.n; return rbServe({ rows, box: (o && o.box) || [null, null, null] }, g, mem, o && o.nose, b); };
  const G = id => ({ id, scared: false, cup: 0 });
  let r = run(3, [rbW('if', 'gl', 'ph'), rbW('if', 'ta', 'ba'), rbW('el', 0, 'ca')], G(4));   // 조용희 안경 작은 아이
  ok(r.acts.join() === 'ph,ca', '만약만 셋이면 안경 쓴 작은 애가 사진과 사탕을 받는다(' + r.acts + ')');
  r = run(3, [rbW('if', 'gl', 'ph'), rbW('if', 'ta', 'ba'), rbW('el', 0, 'ca')], G(6));   // 도레미 안경 없고 큼 모자 없음 -> ac=2 ta=0
  ok(r.acts.join() === 'ba', 'el은 바로 위 if만 본다: 큰 애는 풍선만(' + r.acts + ')');
  r = run(3, [rbW('el', 0, 'ca'), rbW('ei', 'ta', 'ba')], G(6));
  ok(r.acts.length === 0 && r.oops.includes('what') && r.trace[0].hit === false && r.trace[1].hit === false, '위에 만약이 없는 아니면·아니고 만약은 안 한다, 난리 what');
  r = run(3, [rbW('if', 'gl'), rbW('el', 0, 'ca')], G(6));
  ok(r.trace[0].hit === null && r.acts.length === 0, '반만 찬 줄은 hit null, 없는 줄로 친다');
  r = run(8, [rbW('al', 0, 'sc', { r: 'fu' })], { id: 0, scared: false, cup: 3 });
  ok(r.acts.join() === 'sc,sc,sc' && r.full === 3 && !r.spill, '찰 때까지: 컵 3칸이면 세 번');
  r = run(8, [rbW('al', 0, 'sc', { r: '3' }), rbW('al', 0, 'sc', { r: 'fu' })], { id: 0, scared: false, cup: 3 });
  ok(r.acts.length === 3 && !r.spill, '이미 꽉 찼으면 fu는 0번');
  r = run(8, [rbW('al', 0, 'sc', { r: '3' })], { id: 0, scared: false, cup: 2 });
  ok(r.spill && r.oops.includes('spill') && !r.ok, '컵보다 많이 담으면 넘친다');
  r = run(11, [rbW('al', 0, 'bx', { r: '2' })], { id: 0, scared: false, cup: 0 }, { box: ['hi', 'ca', 'ba'] });
  ok(r.acts.join() === 'hi,ca,ba,hi,ca,ba' && r.trace[0].acts[0] === 'bx', '묶음 두 번은 여섯 동작');
  r = run(11, [rbW('al', 0, 'bx')], { id: 0, scared: false, cup: 0 }, { box: ['bx', null, null] });
  ok(r.loop && r.oops.includes('loop') && !r.ok && r.why.got === 'bx', '묶음 안의 묶음은 빙빙 돌다 멈춘다');
  r = run(9, [rbW('al', 0, 'pl'), rbW('if', 'c3', 'be')], G(0), { n: 2 });
  ok(r.acts.join() === 'pl,be' && r.trace[0].n === 3, '손가락: 펴고 나서 셋이면 본다(같은 손님 안에서도 위에서 아래로)');
  r = run(9, [rbW('al', 0, 'pl')], G(0), { n: 5 });
  ok(r.oops.includes('hand'), '손가락을 다섯보다 많이 펴면 난리 hand');
  r = run(10, [rbW('if', 'sa', 'ph')], G(0), { prev: G(4) });   // 0번 줄무늬(cl0), 4번 cl0
  ok(r.acts.join() === 'ph', '앞사람과 같은 옷이면 참');
  r = run(10, [rbW('if', 'sa', 'ph')], G(0));
  ok(r.acts.length === 0, '첫 손님은 같은 옷이 거짓');
  r = run(4, [rbW('if', 'st', 'ba', { d: 'ta', m: true, j: 'or' }), rbW('el', 0, 'ca')], G(3));   // 금방가 별 작음
  ok(r.acts.join() === 'ba', '잇는 말 또는과 뒤집기(' + r.acts + ')');
  r = run(4, [rbW('if', 'st', 'ba', { d: 'ta', m: false, j: 'an' }), rbW('el', 0, 'ca')], G(3));
  ok(r.acts.join() === 'ca', '잇는 말 그리고(' + r.acts + ')');
  r = run(4, [rbW('if', 'st', 'ba', { d: null, j: 'an' }), rbW('el', 0, 'ca')], G(3));
  ok(r.acts.join() === 'ba', '둘째 조건이 비었으면 첫 조건만 본다');
  const e = rbRun(0, { rows: [], box: [null, null, null] }, 1);
  ok(!e.ok && e.oops.includes('blank'), '빈 명령서는 난리 blank');
  const mm = rbRun(1, { rows: [rbW('if', 'any', 'wa')], box: [] }, 1);
  ok(mm.oops.includes('flood') && mm.oops.includes('flood'), '누구든 쏘면 물난리');
  const d0 = rbRun(0, { rows: [rbW('al', 0, 'op'), rbW('al', 0, 'hi')], box: [] }, 1);
  ok(d0.oops.includes('door') && !d0.ok, '문한테 인사');
  const hg = rbRun(5, { rows: [rbW('al', 0, 'hu')], box: [] }, 1, g => g.scared);
  ok(hg.oops.includes('hug') && hg.oops.includes('scare') === false, '무조건 안으면 껴안기 대회');
}

// ---- 8. 비밀 명령
function secret() {
  const sameness = [rbSame(BO[0].ans, BO[0].ans) === -1, rbSame(BO[1].ans, BO[1].ans) === -1, rbSame(BO[1].ans, { rows: [rbW('if', 'gl', 'wa')] }) >= 0, rbDull({ rows: [rbW('al', 0, 'ca')] }), !rbDull(BO[1].ans)];
  ok(sameness.every(Boolean), 'rbSame과 rbDull이 맞다');
  const cut = (P, i, slot) => { const Q = JSON.parse(JSON.stringify(P)); Q.rows[i][slot] = null; if (slot === 'c' && Q.rows[i].d) { Q.rows[i].c = Q.rows[i].d; Q.rows[i].n = Q.rows[i].m; Q.rows[i].d = null; } return Q; };
  for (let lv = 0; lv < 3; lv++) {
    const S = RB_SECRET[lv], fails = [], Ps = []; let solved = 0, worst = 0;
    // 후보: 이 단계 꼴의 모든 명령
    const cands = [], dos = S.dos, iff = S.iff, ng = S.neg ? [false, true] : [false];
    const V = P => Array.from({ length: 16 }, (_, id) => rbSecretActs(P, id)).join('|');
    const rbSecretActs = (P, id) => rbServe(P, { id, scared: false, cup: 0 }, rbMem(), false, -1).acts.join();
    if (lv === 0) for (const A of iff) for (const x of dos) for (const y of dos) cands.push({ rows: [rbW('if', A, x), rbW('el', 0, y)], box: [] });
    if (lv === 1) for (const A of iff) for (const B2 of iff) for (const x of dos) for (const y of dos) for (const z of dos) cands.push({ rows: [rbW('if', A, x), rbW('ei', B2, y), rbW('el', 0, z)], box: [] });
    if (lv === 2) for (const A of iff) for (const B2 of iff) for (const n1 of ng) for (const n2 of ng) for (const j of ['an', 'or']) for (const x of dos) for (const y of dos) cands.push({ rows: [rbW('if', A, x, { n: n1, d: B2, m: n2, j }), rbW('el', 0, y)], box: [] });
    const vecs = new Map(); for (const c of cands) { const v = V(c); if (!vecs.has(v)) vecs.set(v, v.split('|')); }
    const classes = [...vecs.values()];
    for (let s = 1; s <= 200; s++) {
      const P = rbSecret(lv, s);
      if (!P) { fails.push(s + ' 문제 없음'); continue; }
      Ps.push(P);
      // 조건 지키기
      const hits = P.rows.map(() => 0); for (let id = 0; id < 16; id++) { const o = rbServe(P, { id, scared: false, cup: 0 }, rbMem(), false, -1), j = o.trace.findIndex(t => t.hit); if (j >= 0) hits[j]++; }
      if (hits.some(h => h < 3)) fails.push(s + ' 가지 ' + hits);
      P.rows.forEach((row, i) => { if ((row.h === 'if' || row.h === 'ei') && rbSame(P, cut(P, i, 'c')) < 0) fails.push(s + ' 조건 ' + i + ' 없어도 같다'); if (row.d && rbSame(P, cut(P, i, 'd')) < 0) fails.push(s + ' 둘째 조건 없어도 같다'); });
      if (rbDull(P)) fails.push(s + ' 다 똑같다');
      if (JSON.stringify(rbSecret(lv, s)) !== JSON.stringify(P)) fails.push(s + ' 씨앗 불안정');
      // 알아내는 봇: 남은 후보를 가장 잘 가르는 아이를 부른다
      const truth = V(P).split('|'); let rest = classes, calls = 0;
      while (rest.length > 1 && calls < S.calls) {
        let best = -1, bs = 1e9, bm = 0;
        for (let id = 0; id < 16; id++) { const g = {}; for (const v of rest) g[v[id]] = (g[v[id]] || 0) + 1; const m = Math.max(...Object.values(g)), k = Object.keys(g).length; if (m < bs || (m === bs && k > bm)) { best = id; bs = m; bm = k; } }
        rest = rest.filter(v => v[best] === truth[best]); calls++;
      }
      if (rest.length === 1) { solved++; worst = Math.max(worst, calls); }
    }
    ok(!fails.length, `비밀 명령 ${S.name}: 문제 200개가 조건을 지킨다(가지마다 셋 이상, 어느 조건도 뺄 수 없다)` + (fails.length ? ' - ' + fails.slice(0, 4).join(', ') : ''));
    ok(solved / 200 >= 0.9, `비밀 명령 ${S.name}: 알아내는 봇 ${pc(solved / 200)} (부를 수 ${S.calls}, 가장 많이 부른 것 ${worst}, 후보 ${cands.length}개가 행동 ${classes.length}가지)`);
  }
}

// ---- 9. 길이
function length() {
  const t = BO.map((b, i) => { let s = 0; for (let k = 0; k < b.lines; k++) s += rbPace(i, k); return s; });
  ok(t.every(x => x >= 10 && x <= 20), '진짜 줄 하나 10~20초(느리기 표 기준): ' + t.map((x, i) => (i + 1) + '번 ' + x.toFixed(1)).join(', '));
}

// ---- 부스마다 한 줄 요약
function summary() {
  console.log('-- 부스별 이기는 명령 비율은 위 「생각해야 풀리나」 줄, 본보기는 아래');
  for (const b of ALL) console.log(`  ${b + 1}번 ${BO[b].name} (par ${BO[b].par}): ${say(b, BO[b].ans)}`);
}

(function main() {
  if (only === 'why') { reasons(); return; }
  tables(); solvable(); lines(); rules(); thinking(); reasons(); oops(); secret(); length(); summary();
  if (bad) process.exitCode = 1;
})();
