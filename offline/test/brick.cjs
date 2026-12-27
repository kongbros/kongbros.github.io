// 낙서 지우기: 12쪽을 봇으로 돌려 성공률·걸린 시간·끼임을 재고, 쪽마다의 규칙(달리는 버스, 흐느적 문어, 뜨는 로켓, 무너지는 케이크, 꺼지는 성)과
// 살아 있는 눈, 세 번 지면 넘어가기, 내 낙서 그리기(터치로 끌기)부터 깨기까지, 저장·회전·멈춤·뒤로 가기를 본다.
// 봇의 실수율은 "공이 내려올 때 자를 엉뚱한 곳에 둘 확률"이다. SHOTS=<폴더>를 주면 화면도 남긴다. N=<판 수>(기본 100)
const { chromium, devices, PAGE } = require('./lib.cjs');
(async () => {
  const b = await chromium.launch({ channel: 'chrome' }), err = [], shots = process.env.SHOTS, N = +process.env.N || 100, ok = (n, v, x) => { if (!v) process.exitCode = 1; console.log(v ? '통과' : '실패', n, x === undefined ? '' : x); };
  const mk = async (init, vp) => { const c = await b.newContext({ ...devices['Galaxy S9+'], viewport: vp || { width: 360, height: 780 } }), p = await c.newPage(); p.on('pageerror', e => err.push(e.stack.slice(0, 300))); if (init) await p.addInitScript(init); await p.goto(PAGE); return p; };
  const S = async (p, n) => { if (shots) await p.screenshot({ path: shots + '/' + n + '.png' }); };
  let p = await mk(); await S(p, 'b0'); await p.tap('[data-game=brick]'); await p.waitForTimeout(300); await S(p, 'b1');
  ok('첫 쪽만 열림', await p.evaluate(() => document.querySelectorAll('#pages [data-page]:not(:disabled)').length === 1));
  ok('낙서장 맨 위 글과 내 낙서 석 장', await p.evaluate(() => document.getElementById('deskhint').textContent === '내일은 공책 검사 날. 친구들 낙서를 대신 지워 주자.' && document.querySelectorAll('#mine .my').length === 3));

  // 실제 터치: 밀면 자가 따라오고, 떼면 출발
  await p.tap('[data-page="0"]'); await p.waitForTimeout(250); await S(p, 'b2');
  const cd = await p.context().newCDPSession(p), T = (type, x, y) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const x0 = await p.evaluate(() => game.test.st().px); await T('touchStart', 180, 700); for (let i = 1; i <= 6; i++) await T('touchMove', 180 + i * 10, 700); await p.waitForTimeout(60);
  const a = await p.evaluate(() => game.test.st()); ok('밀기', a.px - x0 > 60 && a.serve, Math.round(a.px - x0)); await T('touchEnd'); await p.waitForTimeout(80); ok('떼면 출발', !(await p.evaluate(() => game.test.st().serve)));
  // 멈춤이 공을 내보내지 않는다
  await p.evaluate(() => { start('brick', 0); game.down(100); pause(); }); ok('멈춤 중 출발 안 함', await p.evaluate(() => game.test.st().serve && state === 'pause')); await p.evaluate(() => resume());

  // 봇: 쪽마다 실수율별 성공률. 공이 칸 가운데까지 파고든 채로 남는 것(끼임)도 센다
  const bot = (no, rates) => p.evaluate(({ no, rates, N }) => {
    const keep = paint; paint = () => {}; const out = [];
    for (const miss of rates) {
      let w = 0, time = 0, stuck = 0, star = 0, long = 0;
      for (let k = 0; k < N; k++) {
        start('brick', no); cancelAnimationFrame(raf); const G = game.test; G.launch(); let aim = 0, low = null, run = 0;
        for (let i = 0; i < 60 * 600 && state === 'play'; i++) {
          const s = G.st(); if (s.won) break; if (s.serve) G.launch();
          const d = G.balls().filter(o => o.dy > 0 && o.y < s.PY).sort((p, q) => q.y - p.y)[0];
          if (d && d !== low) { low = d; aim = Math.random() < miss ? (Math.random() < 0.5 ? -1 : 1) * (s.pw / 2 + 25) : (Math.random() - 0.5) * s.pw * 0.8; } if (!d) low = null;
          if (d) G.to(s.px + Math.max(-9, Math.min(9, d.x + aim - s.px))); step(1 / 60);
          // 칸 안쪽 4px 넘게 파고든 채로 세 프레임 이어지면 끼임
          let inside = false; const g = G.geo(); for (const o of G.balls()) for (const c of G.bricks) { if (c.hp <= 0) continue; const x = g.bx(c), y = g.by(c); if (o.x > x + 4 && o.x < x + g.CW - 4 && o.y > y + 4 && o.y < y + g.CH - 4) inside = true; }
          run = inside ? run + 1 : 0; if (run === 3) long++;
        }
        const s = G.st(); time += s.t; if (s.won) { w++; star += s.lost ? 0 : 1; } else if (state === 'play') stuck++; state = 'menu';
      }
      out.push({ miss, win: Math.round(w / N * 100), sec: Math.round(time / N), star: Math.round(star / N * 100), stuck, long });
    }
    paint = keep; return out;
  }, { no, rates, N });
  const rows = []; for (let no = 0; no < 12; no++) rows.push(await bot(no, [0, 0.1, 0.2, 0.3]));
  console.log('쪽  실수율별 성공%(평균 초, 별셋%)  쪽마다 ' + N + '판');
  rows.forEach((r, n) => console.log(String(n + 1).padStart(2), r.map(o => `${o.miss * 100}%: ${o.win}(${o.sec}초,${o.star})`).join('  ')));
  // 봇은 판마다 흔들려 N이 작으면 기준 바로 위의 쪽이 떨어질 수 있다. 시험은 기준에서 7점을 너그럽게 보고(N<300), 기준 그대로는 N=300으로 따로 잰다
  const slack = N >= 300 ? 0 : 7;
  ok('끝나지 않는 판 없음', rows.every(r => r.every(o => !o.stuck)));
  ok('실수 없으면 모두 성공', rows.every(r => r[0].win === 100));
  ok('실수 20% 봇 55% 이상(모든 쪽)', rows.every(r => r[2].win >= 55 - slack), rows.map(r => r[2].win).join(' '));
  ok('실수 30% 봇 25% 이상(모든 쪽)', rows.every(r => r[3].win >= 25 - slack), rows.map(r => r[3].win).join(' '));
  ok('공이 칸에 끼지 않음', rows.every(r => r.every(o => !o.long)), rows.map(r => r.reduce((a, o) => a + o.long, 0)).join(' '));
  ok('앞쪽보다 뒤쪽이 어려운 흐름(20% 봇 앞 여섯 쪽 평균 > 뒤 여섯 쪽 평균)', rows.slice(0, 6).reduce((a, r) => a + r[2].win, 0) > rows.slice(6).reduce((a, r) => a + r[2].win, 0));

  // 규칙: 움직이는 칸이 벽 쪽 틈을 지키고, 문어는 줄마다 반대로, 로켓은 ±20, 케이크는 한 칸씩, 성은 어두워진다
  const run = (no, f) => p.evaluate(({ no, f }) => { const keep = paint; paint = () => {}; start('brick', no); cancelAnimationFrame(raf); const r = eval('(' + f + ')')(game.test); paint = keep; return r; }, { no, f: f.toString() });
  ok('4쪽 버스: 9초에 한 번 오가고 그림이 벽에서 17px 안으로 안 들어옴', await run(3, G => {
    let lo = 1e9, hi = -1e9, seen = []; for (let i = 0; i < 60 * 9; i++) { step(1 / 60); const g = G.geo(), s = G.st(); lo = Math.min(lo, ...G.bricks.map(c => g.bx(c) - s.X0)); hi = Math.max(hi, ...G.bricks.map(c => g.bx(c) + g.CW - s.X0)); seen.push(g.dvx); }
    return lo >= 16.9 && hi <= 373.1 && Math.max(...seen) - Math.min(...seen) > 70 && Math.abs(seen[539] - seen[0]) < 3;
  }));
  ok('8쪽 문어: 이웃한 줄이 반대로, 폭 ±14, 벽 안쪽 17px', await run(7, G => {
    let mx = 0, opp = true, inside = true; const off = (g, s, c) => g.bx(c) - s.X0 - 8 - c.c * g.CW;
    for (let i = 0; i < 60 * 6; i++) { step(1 / 60); const g = G.geo(), s = G.st(); mx = Math.max(mx, Math.abs(g.swx)); const a = G.bricks.find(c => c.r === 2), c2 = G.bricks.find(c => c.r === 3); if (Math.abs(off(g, s, a) + off(g, s, c2)) > 0.01 || Math.abs(off(g, s, a)) < 0 ) opp = false; for (const c of G.bricks) if (g.bx(c) < s.X0 + 16.9 || g.bx(c) + g.CW > s.X1 - 16.9) inside = false; }
    return mx > 13 && mx <= 14.01 && opp && inside;
  }));
  ok('9쪽 로켓: 위아래 ±20', await run(8, G => { let mx = 0; for (let i = 0; i < 60 * 5; i++) { step(1 / 60); mx = Math.max(mx, Math.abs(G.geo().flo)); } return mx > 19 && mx <= 20.01; }));
  ok('10쪽 케이크: 지운 칸 위 칸이 0.25초에 한 칸 내려오고, 클립은 그대로, 처음보다 아래로는 안 감', await run(9, G => {
    const low = {}; for (const c of G.bricks) low[c.c] = Math.max(low[c.c] || 0, c.r);
    const col = G.bricks.filter(c => c.c === 3).sort((p, q) => q.r - p.r), bot = col[0], up = col[1], r0 = up.r; G.erase(bot, 2); step(1 / 60);
    const mid = up.sl > 0 && up.r === r0 + 1; for (let i = 0; i < 20; i++) step(1 / 60);
    for (let k = 0; k < 6; k++) { const c = G.bricks.filter(c => c.c === 3 && c.hp > 0 && c.ch !== '#').sort((p, q) => q.r - p.r)[0]; if (c) G.erase(c, 2); for (let i = 0; i < 20; i++) step(1 / 60); }
    const clips = G.bricks.filter(c => c.ch === '#'); return mid && up.sl === 0 && G.bricks.every(c => c.r <= low[c.c]) && clips.every(c => c.r === c.r0 && c.hp > 0);
  }));
  ok('케이크: 물풍선이 터뜨린 선물 칸에서도 아이템이 나옴', await run(9, G => { const s = G.bricks.find(c => c.ch === '*'); G.erase(s, 0); for (let i = 0; i < 30; i++) step(1 / 60); return G.caps().length >= 1 && G.bricks.filter(c => c.ch === '?')[0].hp <= 0; }));
  ok('클립을 맞혀도 막판 보정 시간이 안 깎임', await run(7, G => { G.setIdle(10); const c = G.bricks.find(c => c.ch === '#'); for (let i = 0; i < 5; i++) G.hit(c, 1); return G.st().idle === 10 && c.hp === 1; }));
  const dark = await p.evaluate(() => { start('brick', 10); cancelAnimationFrame(raf); const G = game.test; G.launch(); for (let i = 0; i < 60 * 3.5; i++) { const d = G.balls()[0]; if (d) G.to(d.x); step(1 / 60); } const d = G.balls()[0], dpr = cv.width / W, px = (x, y) => cx.getImageData(Math.round(x * dpr), Math.round(y * dpr), 1, 1).data, lum = c => c[0] + c[1] + c[2];
    return { near: lum(px(d.x + 8, d.y + 40)), far: lum(px(W - 30, 330)), ball: [d.x, d.y] }; });
  ok('11쪽 성: 처음 2초 뒤 공 둘레만 환하다', dark.near > dark.far * 1.5 && dark.far < 200, JSON.stringify(dark));
  ok('11쪽 성: 처음 2초는 다 보인다', await p.evaluate(() => { start('brick', 10); cancelAnimationFrame(raf); for (let i = 0; i < 60; i++) step(1 / 60); const c = cx.getImageData(Math.round(20 * cv.width / W), Math.round(330 * cv.width / W), 1, 1).data; return c[0] + c[1] + c[2] > 300; }));

  // 눈: 쪽마다 둘, 보스 쪽엔 없음. 눈이 얹힌 칸이 지워지면 가까운 남은 칸으로 0.25초에 옮겨 가고, 다섯 칸 아래면 겁먹고, 마지막엔 사라진다
  ok('눈이 쪽마다 둘(보스 쪽은 없음)', await p.evaluate(() => { const keep = paint; paint = () => {}; let good = true; for (let no = 0; no < 12; no++) { start('brick', no); cancelAnimationFrame(raf); const n = game.test.eyes().length; if (n !== ([5, 11].includes(no) ? 0 : 2)) good = false; } paint = keep; return good; }));
  const eye = await run(1, G => {
    step(1 / 60); const e = G.eyes()[0], was = e.b, bad = G.eyes().every(o => o.b.hp > 0); G.erase(was, 2); step(1 / 60); const hopped = e.b !== was && e.hop > 0, other = G.eyes()[1];
    const dist = Math.hypot(e.b.c - was.c, e.b.r - was.r); for (let i = 0; i < 18; i++) step(1 / 60); const landed = e.hop === 0 && Math.abs(e.x - (G.geo().bx(e.b) + 17)) < 1 && e.b !== other.b;
    for (const c of G.bricks) if (c !== e.b && c !== other.b && c.ch !== '#') G.erase(c, 2); step(1 / 60); const fear = e.fear && other.fear; G.clear(); step(1 / 60); step(1 / 60);
    return { bad, hopped, near: dist < 3, landed, fear, gone: e.gone && other.gone };
  });
  ok('눈이 폴짝 옮겨 가 나란히 앉고, 다섯 칸 아래면 겁먹고, 다 지우면 사라짐', eye.bad && eye.hopped && eye.near && eye.landed && eye.fear && eye.gone, JSON.stringify(eye));

  // 글: 결과창 글(별 이유·say), 12쪽 처음 깰 때의 끝 글
  await p.evaluate(() => { localStorage.clear(); start('brick', 0); game.test.launch(); game.test.clear(); step(1 / 60); }); ok('지운 순간 저장', await p.evaluate(() => bkBook()[0] === 3)); await p.waitForTimeout(700); await S(p, 'b3');
  await p.waitForFunction(() => !document.getElementById('panel').hidden, {}, { timeout: 15000 }); await p.waitForTimeout(300); await S(p, 'b4');
  ok('결과창 글', await p.evaluate(() => document.getElementById('go').textContent === '다음 낙서로' && document.getElementById('home').textContent === '낙서장으로' && document.getElementById('psay').textContent === '마음은 안 지워졌어!' && [...document.querySelectorAll('#pstars small')].map(e => e.textContent).join() === '다 지움,한 번 이하,안 놓침'));
  await p.waitForTimeout(900); await p.tap('#go'); await p.waitForTimeout(100); ok('다음 낙서로', await p.evaluate(() => state === 'play' && arg === 1));
  const clearAt = async no => { await p.evaluate(no => { start('brick', no); game.test.launch(); game.test.clear(); step(1 / 60); }, no); await p.waitForFunction(() => !document.getElementById('panel').hidden, {}, { timeout: 15000 }); await p.waitForTimeout(100); };
  await p.evaluate(() => localStorage.clear()); await clearAt(11);
  ok('12쪽을 처음 깨면 결과창에 "공책이 하얘졌다. 이제 내가 그릴 차례다."', await p.evaluate(() => document.getElementById('psay').textContent === '공책이 하얘졌다. 이제 내가 그릴 차례다.' && document.getElementById('again').hidden && document.getElementById('go').textContent === '내 낙서 그리기'));
  await clearAt(11); ok('12쪽 다시 깨면 보스의 말', await p.evaluate(() => document.getElementById('psay').textContent === '범위를... 잘못 냈다'));

  // 세 번 지면 다음 낙서가 열린다(별은 안 준다). 마지막 쪽은 안 열린다
  const lose = async no => { await p.evaluate(no => { start('brick', no); cancelAnimationFrame(raf); const G = game.test; for (let k = 0; k < 3; k++) { G.launch(); G.balls().splice(0); step(1 / 60); } }, no); await p.waitForFunction(() => !document.getElementById('panel').hidden, {}, { timeout: 5000 }); await p.waitForTimeout(80); };
  await p.evaluate(() => { localStorage.clear(); });
  await lose(1); await lose(1); ok('두 번 져서는 안 열림', await p.evaluate(() => !opened('brick', bkBook().map(s => s > 0))[2] && document.getElementById('again').hidden));
  await lose(1); const m3 = await p.evaluate(() => ({ open: opened('brick', bkBook().map(s => s > 0))[2], btn: document.getElementById('go').textContent, hidden: document.getElementById('again').hidden, note: document.getElementById('pnote').textContent, say: document.getElementById('psay').textContent, stars: bkBook().reduce((a, s) => a + s, 0) }));
  ok('세 번 지면 다음 낙서가 열리고 단추와 글이 나옴', m3.open && m3.btn === '다음 낙서로' && m3.note === '세 번 졌다. 그린 아이가 그냥 두자고 했다.' && ['지우개가 굴러갔다', '지우개는 책상 밑에', '낙서가 이겼다'].includes(m3.say) && !m3.stars, JSON.stringify(m3));
  await S(p, 'b4b'); await p.waitForTimeout(900); await p.tap('#go'); await p.waitForTimeout(100); ok('"다음 낙서로"가 3쪽을 연다', await p.evaluate(() => state === 'play' && arg === 2));
  await p.evaluate(() => { localStorage.clear(); }); for (let k = 0; k < 3; k++) await lose(11); ok('마지막 쪽은 세 번 져도 넘어갈 곳이 없음', await p.evaluate(() => document.getElementById('again').hidden));
  ok('낙서장: 봐준 쪽이 열려 보임', await p.evaluate(() => { localStorage.clear(); mercy('brick', 3); mercy('brick', 3); mercy('brick', 3); desk(); return !document.querySelector('[data-page="4"]').disabled && document.querySelector('[data-page="5"]').disabled; }));
  // 옛 저장값에서 별이 그대로
  ok('옛 저장값의 별이 그대로', await p.evaluate(() => { const old = [3, 2, 3, 1, 3, 2, 3, 3, 0, 0, 0, 0]; localStorage.clear(); save.set('brickbook', JSON.stringify(old)); const same = JSON.stringify(bkBook()) === JSON.stringify(old); start('brick', 3); game.test.launch(); game.test.clear(); step(1 / 60); const b = bkBook(); return same && b[3] === 3 && b.slice(0, 3).join() === '3,2,3' && b[4] === 3; }));
  ok('옛 저장값(여덟 쪽짜리)도 열림', await p.evaluate(() => { localStorage.clear(); save.set('brickbook', JSON.stringify([3, 2, 3, 1, 3, 2, 3, 3])); desk(); const o = [...document.querySelectorAll('#pages button')].map(e => !e.disabled); return bkBook().length === 12 && o.slice(0, 9).every(v => v) && !o[9] && document.getElementById('deskstars').textContent === '별 20/36'; }));

  // 내 낙서: 터치로 끌어 그리기, 깨기, 저장, 고치기
  await p.evaluate(() => { localStorage.clear(); desk(); document.getElementById('desk').scrollTo(0, 9999); }); await p.waitForTimeout(100);
  await p.tap('[data-my="0"]'); await p.waitForTimeout(150); await S(p, 'b11');
  const g = await p.evaluate(() => { const r = document.getElementById('sketchgrid').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }), cell = (c, r) => [g[0] + (c + 0.5) * g[2] / 11, g[1] + (r + 0.5) * g[3] / 8];
  ok('그리는 칸이 폰에서 30px쯤', g[2] / 11 > 27 && g[2] / 11 < 36, (g[2] / 11).toFixed(1));
  ok('나또박의 안내', await p.evaluate(() => document.querySelector('#sketchsay p').textContent === '모눈 한 칸도 삐져나오면 안 돼.'));
  let [cx0, cy0] = cell(1, 1); await T('touchStart', cx0, cy0); for (const c of [4, 7, 10]) { [cx0, cy0] = cell(c, 1); await T('touchMove', cx0, cy0); } await T('touchEnd');
  ok('빨리 끌어도 칸을 건너뛰지 않음', await p.evaluate(() => bkGrid[1].join('') === '.RRRRRRRRRR'));
  ok('그리는 동안 화면이 밀리지 않음', await p.evaluate(() => document.getElementById('sketch').scrollTop === 0 && scrollY === 0));
  await p.tap('[data-ink="B"]'); [cx0, cy0] = cell(2, 2); await T('touchStart', cx0, cy0); for (const [c, r] of [[5, 4], [8, 6], [10, 3]]) { [cx0, cy0] = cell(c, r); await T('touchMove', cx0, cy0); } await T('touchEnd');
  ok('비스듬히 끌어도 끊기지 않음', await p.evaluate(() => { const L = []; bkGrid.forEach((row, r) => row.forEach((v, c) => { if (v === 'B') L.push([c, r]); })); const set = new Set(L.map(v => v.join())); let good = L.length > 10; for (const [c, r] of L) { let n = 0; for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) if ((dc || dr) && set.has((c + dc) + ',' + (r + dr))) n++; if (!n) good = false; } return good; }));
  await p.tap('[data-ink="?"]'); await p.touchscreen.tap(...cell(5, 0)); await p.touchscreen.tap(...cell(6, 0));
  ok('선물은 하나까지(두 번째는 옮겨 감)', await p.evaluate(() => bkGrid.flat().filter(v => v === '?').length === 1 && bkGrid[0][6] === '?'));
  await p.tap('[data-ink="*"]'); for (const c of [1, 2, 3]) await p.touchscreen.tap(...cell(c, 7));
  ok('물풍선은 둘까지', (await p.evaluate(() => bkGrid.flat().filter(v => v === '*').length === 2)) && (await p.textContent('#sketchmsg')) === '물풍선은 둘까지예요.');
  await p.tap('[data-ink="."]'); await p.touchscreen.tap(...cell(10, 1)); ok('지우개', await p.evaluate(() => bkGrid[1][10] === '.'));
  await S(p, 'b12');
  ok('그린 대로 바로 저장됨', await p.evaluate(() => { const m = bkMine()[0]; return !!m && m[1] === '.RRRRRRRRR.' && m[0][6] === '?'; }));
  await p.evaluate(() => { save.set('brick-my0', '1234'); });
  await p.tap('#sketchback'); await p.waitForTimeout(100); ok('뒤로 가면 낙서장, 그린 칸이 보임', await p.evaluate(() => !document.getElementById('desk').hidden && !!document.querySelector('[data-pen="0"]') && document.querySelectorAll('[data-my]').length === 3));
  await p.tap('[data-pen="0"]'); await p.waitForTimeout(100); await p.tap('[data-ink="R"]'); await p.touchscreen.tap(...cell(0, 4));
  ok('고치면 그 낙서의 최고 점수가 지워짐', await p.evaluate(() => record('brick-my0') === 0 && bkMine()[0][4][0] === 'R'));
  await p.tap('#sketchback'); await p.waitForTimeout(100); await p.tap('[data-my="0"]'); await p.waitForTimeout(150);
  const my = await p.evaluate(() => ({ s: state, a: arg, eyes: game.test.eyes().length, n: game.test.bricks.length, best: game.best }));
  ok('그린 칸을 누르면 깨기(눈이 붙음, 최고 점수는 brick-my0)', my.s === 'play' && my.a === 'my0' && my.eyes === 2 && my.n >= 8 && my.best === 'brick-my0', JSON.stringify(my));
  await S(p, 'b13');
  await p.evaluate(() => { game.test.launch(); game.test.clear(); cancelAnimationFrame(raf); for (let i = 0; i < 300 && state === 'play'; i++) step(1 / 60); }); await p.waitForFunction(() => !document.getElementById('panel').hidden, {}, { timeout: 20000 }); await p.waitForTimeout(900);
  const mr = await p.evaluate(() => ({ again: document.getElementById('again').hidden, go: document.getElementById('go').textContent, home: document.getElementById('home').textContent, book: JSON.stringify(bkBook()), best: record('brick-my0'), stars: !document.getElementById('pstars').hidden }));
  ok('내 낙서 결과창: 낙서장으로, 별은 결과창에만, brickbook은 그대로', mr.again && mr.home === '낙서장으로' && mr.stars && mr.book === '[0,0,0,0,0,0,0,0,0,0,0,0]' && mr.best > 0, JSON.stringify(mr));
  await S(p, 'b14');
  await p.tap('#home'); await p.waitForTimeout(100); ok('결과창에서 낙서장으로', await p.evaluate(() => !document.getElementById('desk').hidden));
  ok('내 낙서가 지면 mercy를 안 부름', await p.evaluate(() => { const before = JSON.stringify(mercyAt('brick')); start('brick', 'my0'); cancelAnimationFrame(raf); const G = game.test; for (let k = 0; k < 3; k++) { G.launch(); G.balls().splice(0); step(1 / 60); } return JSON.stringify(mercyAt('brick')) === before; }));
  // 8칸보다 적으면 깨기를 시작하지 않고 알려 준다
  await p.evaluate(() => { save.set('mydoodle', JSON.stringify([['.R.........', '...........', '...........', '...........', '...........', '...........', '...........', '...........'], null, null])); desk(); });
  await p.tap('[data-my="0"]'); await p.waitForTimeout(150); ok('여덟 칸이 안 되면 알려 줌', await p.evaluate(() => state === 'menu' && !document.getElementById('sketch').hidden && document.getElementById('sketchmsg').textContent === '여덟 칸은 칠해 줘.'));
  await p.tap('#sketchgo'); await p.waitForTimeout(100); ok('"저장하고 깨기"도 시작하지 않음', await p.evaluate(() => state === 'menu' && !document.getElementById('sketch').hidden));
  await p.tap('#sketchclear'); await p.tap('#sketchclear'); ok('"다 지우기"는 두 번 눌러야 지워짐', await p.evaluate(() => bkMine()[0] === null && bkGrid.every(r => r.every(v => v === '.'))));
  // 뒤로 가기: 그리기 -> 낙서장 -> 첫 화면, 게임 -> 멈춤 -> 낙서장 -> 첫 화면
  const back = async () => { await p.evaluate(() => history.back()); await p.waitForTimeout(250); return p.evaluate(() => state + (document.getElementById('desk').hidden ? '' : ' 낙서장') + (document.getElementById('sketch').hidden ? '' : ' 그리기') + (document.getElementById('menu').hidden ? '' : ' 첫화면')); };
  await p.evaluate(() => { desk(); sketch(1); }); const sb = [await back(), await back()].join('>'); ok('뒤로 가기(그리기)', sb === 'menu 낙서장>menu 첫화면', sb);
  await p.evaluate(() => { start('brick', 0); }); const seq = [await back(), await back(), await back()].join('>'); ok('뒤로 가기', seq === 'pause>menu 낙서장>menu 첫화면', seq);
  // 회전해도 자리가 맞는다
  await p.evaluate(() => { start('brick', 6); game.test.launch(); }); await p.setViewportSize({ width: 780, height: 360 }); await p.waitForTimeout(150); await S(p, 'b5'); ok('회전', await p.evaluate(() => { if (state === 'pause') resume(); step(1 / 60); const s = game.test.st(); return s.px >= s.X0 && s.px <= s.X1 && s.PY < H && game.test.balls().every(o => o.x > s.X0 && o.x < s.X1); })); await p.setViewportSize({ width: 360, height: 780 }); await p.waitForTimeout(150);
  // 화면 크기마다: 그림이 벽 안에 있고 오류가 없다
  for (const [w, h] of [[360, 640], [360, 780], [390, 844], [780, 360]]) {
    const q = await mk(null, { width: w, height: h }); const r = await q.evaluate(() => { let good = true, msg = ''; for (const no of [0, 3, 7, 8, 9, 10, 5, 11]) { start('brick', no); cancelAnimationFrame(raf); for (let i = 0; i < 10; i++) step(1 / 60); const s = game.test.st(), g = game.test.geo(); for (const c of game.test.bricks) if (g.bx(c) < s.X0 - 1 || g.bx(c) + g.CW > s.X1 + 1) { good = false; msg += ' 밖' + no; } if (s.PY > H) good = false; } return { good, msg, W: Math.round(W), H: Math.round(H) }; });
    ok('화면 ' + w + '×' + h, r.good && !r.msg, JSON.stringify(r)); if (shots) { await q.evaluate(() => { start('brick', 3); cancelAnimationFrame(raf); for (let i = 0; i < 20; i++) step(1 / 60); }); await q.screenshot({ path: shots + '/size-' + w + 'x' + h + '.png' }); } await q.context().close();
  }
  // 퍼즐용 정지 장면
  ok('퍼즐 장면 still()', await p.evaluate(() => { const w = W, h = H; W = 300; H = 400; cv.width = 300; cv.height = 400; cx.setTransform(1, 0, 0, 1, 0, 0); const s = Games.brick(0).still(); s.draw(); const d = cx.getImageData(0, 0, 300, 400).data; let paper = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 240 && d[i + 1] > 240 && d[i + 2] > 235) paper++; W = w; H = h; return typeof s.draw === 'function' && paper > 8000; }));
  // 그리기 속도: 헤드리스 크롬에서 draw 한 번의 평균(ms)
  // 끝에 한 픽셀을 읽어 그리기를 다 끝내고 잰다
  const perf = await p.evaluate(() => { const out = []; for (const no of [0, 3, 7, 8, 9, 10, 11]) { start('brick', no); cancelAnimationFrame(raf); const G = game.test; G.launch(); G.take('multi'); for (let i = 0; i < 90; i++) { const d = G.balls().sort((p, q) => q.y - p.y)[0]; if (d) G.to(d.x); step(1 / 60); } cx.getImageData(0, 0, 1, 1); const t0 = performance.now(); for (let i = 0; i < 100; i++) game.draw(); cx.getImageData(0, 0, 1, 1); out.push(no + 1 + '쪽 ' + ((performance.now() - t0) / 100).toFixed(2)); } return out; });
  console.log('draw 한 번 평균(ms):', perf.join(', ')); ok('draw 평균 4ms 이하', perf.every(s => +s.split(' ')[1] <= 4));
  // 화면 모음
  if (shots) {
    for (const [n, no] of [['b6', 5], ['b7', 11], ['b8', 9], ['b9', 6]]) { await p.evaluate(v => { start('brick', v); cancelAnimationFrame(raf); const G = game.test; G.launch(); G.take('multi'); G.take('laser'); for (let i = 0; i < 420 && state === 'play'; i++) { const d = G.balls().sort((x, y) => y.y - x.y)[0]; if (d) G.to(d.x + 12); step(1 / 60); } }, no); await S(p, n); }
    await p.evaluate(() => { save.set('brickbook', JSON.stringify([3, 2, 3, 1, 3, 2, 3, 3])); desk(); }); await p.waitForTimeout(200); await S(p, 'b10');
  }
  p = await mk("localStorage.setItem('busgame.brickbook','{\"a\":1}')"); ok('망가진 저장값', await p.evaluate(() => bkBook().every(v => v === 0)));
  for (const bad of ['{"a":1}', '[1,2]', '"xx"', 'null', '[["R","S"],5,{"a":1}]', '[["RRRRRRRRRRRRRRRRR","zzzzzzzzzzz?"],["??????????? ","***********"],["........","........","........","........","........","........","........","........"]]', 'not json']) {
    p = await mk("localStorage.setItem('busgame.mydoodle'," + JSON.stringify(bad) + ")");
    const r = await p.evaluate(() => { const m = bkMine(); desk(); const okAll = m.length === 3 && m.every(v => v === null || (v.length === 8 && v.every(s => s.length === 11 && /^[.ROYGBSVPKWN*?]+$/.test(s)) && v.join('').split('?').length <= 2 && v.join('').split('*').length <= 3)); return { okAll, n: m.map(v => v ? bkCount(v) : 0).join() }; });
    ok('망가진 mydoodle 걸러 냄 ' + bad.slice(0, 24), r.okAll, r.n);
  }
  p = await mk("localStorage.setItem('busgame.mydoodle',JSON.stringify([['RRRRRRRR...','...........','...........','...........','...........','...........','...........','...........'],null,null]))");
  ok('저장값이 있는 내 낙서를 열면 바로 시작', await p.evaluate(() => { start('brick', 'my0'); return state === 'play' && game.test.bricks.length === 8; }));
  ok('없는 내 낙서(my2)를 불러도 멈추지 않음', await p.evaluate(() => { start('brick', 'my2'); cancelAnimationFrame(raf); step(1 / 60); return state === 'play'; }));
  p = await mk("Object.defineProperty(window,'localStorage',{get(){throw new Error('x')}})"); ok('저장 불가 기기', await p.evaluate(() => { start('brick', 0); game.test.clear(); step(1 / 60); return bkBook()[0] > 0; }));
  ok('저장 불가 기기에서도 그려서 깰 수 있음', await p.evaluate(() => { sketch(0); bkGrid[0] = [...'RRRRRRRRRRR']; bkGrid[1] = [...'RRRRRRRRRRR']; sketchSave(); const m = bkMine()[0]; if (!m) return false; start('brick', 'my0'); return state === 'play' && game.test.bricks.length === 22; }));
  ok('화면 오류 없음', !err.length, err.join('\n')); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
