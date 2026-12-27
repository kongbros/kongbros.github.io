// 지각이다!의 시험용 봇 둘. p.evaluate(bot)로 화면 안에 심는다. 봇은 사람보다 훨씬 잘하니 수치는 서로 견줄 때만 쓴다.
module.exports = () => {
  paint = () => {}; window.R = null; end = (m, x) => { R = { m, x: x || {} }; state = 'menu'; };
  const hung = o => o.k === 'banner' || o.k === 'wash', block = o => game.test.SIZE[o.k] || o.k === 'pit', live = () => game.test.things().filter(o => !o.fly && !o.dead && !o.pet);
  const order = (a, b) => game.test.place(a) - game.test.place(b), sec = (o, v) => (o.x - 95) / (v * (1 + (o.r || 0)));   // 몸 앞에서 물건 앞까지 몇 초
  const bridged = (o, loons) => o.k === 'pit' && loons.some(l => l.x > o.x && l.x < o.x + o.w);

  // go(날, 실수율, 욕심): 한 판을 끝까지 달린다. 실수율은 장애물 하나를 아예 못 본 셈 칠 확률
  window.go = (day, err, greedy, each) => {
    R = null; start('run', day); cancelAnimationFrame(raf); let up = 0, i = 0; const miss = new Set(), seen = new Set();
    for (; i < 60 * 400 && state === 'play'; i++) {
      const T = game.test, s = T.st(), v = s.speed, th = live(), gap = o => sec(o, v), obs = th.filter(o => block(o) && o.x + o.w > 74).sort(order);
      for (const o of obs) if (!seen.has(o.id)) { seen.add(o.id); if (Math.random() < err) miss.add(o.id); }
      const a = obs.find(o => !miss.has(o.id) && !hung(o) && (o.land ? !o.high : o.up < 60 && s.y < o.up + o.h + 4)), ban = obs.find(o => hung(o) && !miss.has(o.id));
      if (ban && gap(ban) < 0.1 && ban.x + ban.w > 70) T.slide(true); else if (s.slide) T.slide(false);
      if (up > 0 && --up === 0) game.up();
      if (a && !(ban && gap(ban) < 0.35 && ban.x < a.x)) {
        const e = gap(a), loons = th.filter(o => o.k === 'loon' && !o.used), bridge = bridged(a, loons), long = a.k === 'pit' && a.w > v * 0.5 && !bridge;
        if (s.on && e < (a.k === 'tower' ? 0.2 : bridge ? 0.17 : 0.13) && e > -0.06) { T.jump(); up = !bridge && (a.w > 60 || a.h > 40) ? 16 : 4; }
        else if (!s.on && s.vy < 0 && s.jumps < 2 && e < 0.12 && s.y < 60 && a.x + a.w > 70 && !(bridge && loons.some(o => o.x < 84 + v * 0.13 && o.x + o.w > 58))) { T.jump(); up = long ? 20 : 6; }
      }
      // 욕심: 높은 코인과 지붕에 몸이 닿도록 때를 맞춰 길게 뛴다. 매트리스가 앞에 있으면 그것을 밟는다
      if (greedy && s.on && !up && !s.slide && !th.some(o => o.k === 'mat' && !o.used && o.x > 60 && o.x - 84 < v * 0.6)) {
        const rise = o => { const q = Math.min(126, o.up - s.y - (o.k === 'roof' ? -6 : 14)); return (620 - Math.sqrt(384400 - 3000 * q)) / 1500 + (o.k === 'roof' ? 0.05 : 0); };
        const c = th.find(o => ['coin', 'roof', 'gem'].includes(o.k) && o.up > s.y + 66 && o.up < s.y + 230 && o.x > 84); if (c && (c.x - 84) / v < rise(c) && !(ban && ban.x - 84 < v * 0.8)) { T.jump(); up = 22; }
      }
      step(1 / 60); if (each) each(game, i);
    }
    const s = game.test.st(), x = game.test.extra(); return { win: !!(R && R.x.win), sec: i / 60, hits: s.hits, score: game.score(), m: s.m, near: x.near, ratio: x.gotCoins / Math.max(1, x.seenCoins), x, R };
  };

  // react(조각, 빠르기, 반응, 어긋남, 느낌표를 못 본 셈): 화면이나 느낌표로 보인 지 반응 초 뒤에야 알고 움직인다. 누르는 때가 어긋남 초만큼 흔들린다. 부딪힌 수를 돌려준다
  const gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += Math.random(); return (u - 3) / 0.7071; };
  window.react = (k, v, wait, sway, blind) => {
    start('run', -1); cancelAnimationFrame(raf); const T = game.test, seen = new Map(), off = new Map(); T.solo(k, v); let up = 0, tt = 0, mine = null;
    // 넘기 가장 넉넉한 때 [몇 초 앞에서, 몇 프레임 누르나]
    const best = (o, loons) => {
      const w = v * (1 + (o.r || 0)); if (o.k === 'pit') { const d = (o.w - 10) / v, b = 11 / v; return bridged(o, loons) ? [0.2 - b, 3] : d < 0.33 ? [(0.5 - d) / 2 - b, 3] : d < 0.5 ? [(0.66 - d) / 2 - b, 24] : [0.13 - b, 24]; }
      if (o.k === 'tower') return [0.15 + (0.47 - (o.w + 11) / w) / 2, 24]; const h = o.h + o.up - 4, [t1, t2] = h < 10 ? [0.02, 0.53] : h < 30 ? [0.05, 0.49] : [0.09, 0.44]; return [Math.max(0.06, t1 + (t2 - t1 - (o.w + 11) / w) / 2), 3];
    };
    for (; tt < 0.7 + (W - 34) / v + T.chunks[k][2] + 0.35 && state === 'play'; tt += 1 / 60) {
      const s = T.st(), all = live(), L = T.things(), gap = o => sec(o, v), loons = all.filter(o => o.k === 'loon' && !o.used);
      if (!mine && all.length) mine = new Set(all.map(o => o.id)); if (mine) for (let i = L.length - 1; i >= 0; i--) if (!mine.has(L[i].id)) L.splice(i, 1);   // 첫 조각만 본다
      for (const o of all) if (block(o) && !seen.has(o.id) && ((o.air ? T.eta(o) < o.land + 0.6 : o.x < W) || !blind && T.soon(o))) { seen.set(o.id, tt); off.set(o.id, gauss() * sway); }
      const obs = all.filter(o => block(o) && seen.has(o.id) && tt - seen.get(o.id) >= wait && (o.land ? T.eta(o) > -0.1 : o.x + o.w > 74)).sort(order), ban = obs.find(hung);
      if (ban && gap(ban) < 0.1 + off.get(ban.id) && ban.x + ban.w > 72) T.slide(true); else if (s.slide) T.slide(false);
      if (up > 0 && --up === 0) game.up();
      const a = obs.find(o => !hung(o) && (o.land ? !o.high : o.up < 60 && s.y < o.up + o.h + 4)); if (a && !(ban && gap(ban) < 0.35 && ban.x < a.x)) {
        const e = gap(a), [lead, hold] = best(a, loons);
        if (s.on && e < lead + off.get(a.id) && e > -0.06) { T.jump(); up = hold; }
        else if (!s.on && s.vy < 0 && s.jumps < 2 && s.y < 60 && a.x + a.w > 70 && e < 0.1 && !(bridged(a, loons) && loons.some(l => l.x < 84 + v * 0.13 && l.x + l.w > 58))) { T.jump(); up = a.k === 'pit' && a.w > v * 0.4 ? 20 : 3; }
      }
      step(1 / 60);
    }
    const n = T.st().hits; state = 'menu'; return n;
  };
};
