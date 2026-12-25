// 오목 두뇌. 화면과 무관한 순수 계산만 둔다(브라우저·node 공용).
// 규칙: 가로·세로·대각선으로 5개 이상 이으면 이긴다. 금수(33·44) 없음.
(function (root) {
  const N = 13, SIZE = N * N;
  const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];

  // ── 모양 표: 한 줄에서 돌 하나를 놓은 자리 양옆 4칸씩(3^8가지)을 미리 채점
  // 7 다섯, 6 열린 넷, 5 막힌 넷, 4 열린 셋, 3 막힌 셋, 2 열린 둘, 1 약함, 0 가망 없음
  const POW = [1, 3, 9, 27, 81, 243, 729, 2187];
  const SHAPE = new Int8Array(6561).fill(-1);
  function classify(code) {
    if (SHAPE[code] >= 0) return SHAPE[code];
    const line = [];
    for (let i = 0; i < 8; i++) line.push(Math.floor(code / POW[i]) % 3);
    line.splice(4, 0, 1);
    let run = 1;
    for (let i = 3; i >= 0 && line[i] === 1; i--) run++;
    for (let i = 5; i < 9 && line[i] === 1; i++) run++;
    let result = 0;
    if (run >= 5) result = 7;
    else {
      let wins = 0, best = 0;
      for (let i = 0; i < 8; i++) {
        if (Math.floor(code / POW[i]) % 3 !== 0) continue;
        const next = classify(code + POW[i]);
        if (next === 7) wins++;
        if (next > best) best = next;
      }
      if (wins >= 2) result = 6;
      else if (wins === 1) result = 5;
      else if (best === 6) result = 4;
      else if (best === 5) result = 3;
      else if (best === 4) result = 2;
      else if (best > 0) result = 1;
    }
    return (SHAPE[code] = result);
  }
  for (let i = 0; i < 6561; i++) classify(i);

  // 각 자리·방향의 이웃 8칸 번호(판 밖은 -1)
  const NEAR = new Int16Array(SIZE * 32);
  for (let p = 0; p < SIZE; p++) {
    const x = p % N, y = (p / N) | 0;
    DIRS.forEach(([dx, dy], d) => {
      [-4, -3, -2, -1, 1, 2, 3, 4].forEach((k, i) => {
        const nx = x + dx * k, ny = y + dy * k;
        NEAR[p * 32 + d * 8 + i] =
          nx >= 0 && ny >= 0 && nx < N && ny < N ? ny * N + nx : -1;
      });
    });
  }

  const VALUE = [0, 1, 6, 9, 30, 32, 0, 0];
  const FIVE = 1e6, FOUR_OPEN = 1e5, FOUR_THREE = 4e4, THREE_THREE = 1.5e4;

  // 빈자리 p에 c가 두면 얼마나 센가
  function power(board, p, c) {
    let fours = 0, threes = 0, sum = 0;
    for (let d = 0; d < 4; d++) {
      let code = 0;
      const base = p * 32 + d * 8;
      for (let i = 0; i < 8; i++) {
        const q = NEAR[base + i];
        if (q < 0) code += 2 * POW[i];
        else if (board[q]) code += (board[q] === c ? 1 : 2) * POW[i];
      }
      const s = SHAPE[code];
      if (s === 7) return FIVE;
      if (s === 6) fours += 2;
      else if (s === 5) fours++;
      else if (s === 4) threes++;
      sum += VALUE[s];
    }
    if (fours >= 2) return FOUR_OPEN + sum;
    if (fours && threes) return FOUR_THREE + sum;
    if (threes >= 2) return THREE_THREE + sum;
    return sum;
  }

  // 둘 만한 자리: 놓인 돌에서 두 칸 안쪽
  function candidates(board) {
    const out = [];
    for (let p = 0; p < SIZE; p++) {
      if (board[p]) continue;
      const x = p % N, y = (p / N) | 0;
      let near = false;
      for (let dy = -2; dy <= 2 && !near; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < N && ny < N && board[ny * N + nx]) { near = true; break; }
        }
      if (near) out.push(p);
    }
    return out;
  }

  function rank(board, c) {
    const mid = (N - 1) / 2;
    return candidates(board).map(p => {
      const mine = power(board, p, c), yours = power(board, p, 3 - c);
      const center = (mid * 2 - Math.abs(p % N - mid) - Math.abs(((p / N) | 0) - mid)) * 0.1;
      return { p, mine, yours, score: mine * 2.1 + yours + center };
    }).sort((a, b) => b.score - a.score);
  }

  // ── 어려움: 시간 안에서 점점 깊게 읽는다
  const WIN = 1e8;
  let deadline = 0, stopped = false;
  function search(board, c, depth, ply, alpha, beta) {
    if (stopped || Date.now() > deadline) { stopped = true; return 0; }
    const list = rank(board, c);
    if (!list.length) return 0;
    if (list.some(m => m.mine >= FIVE)) return WIN - ply;
    const mustBlock = list.filter(m => m.yours >= FIVE);
    if (mustBlock.length > 1) return -(WIN - ply - 1);
    if (!mustBlock.length && list[0].mine >= FOUR_OPEN) return WIN - ply - 2;
    if (depth <= 0 && (!mustBlock.length || ply > 14)) {
      let v = 0;
      for (const m of list) v += Math.min(m.mine, 400) * 1.3 - Math.min(m.yours, 400);
      return v;
    }
    const moves = mustBlock.length ? mustBlock : list.slice(0, 8);
    let best = -Infinity;
    for (const m of moves) {
      board[m.p] = c;
      const v = -search(board, 3 - c, mustBlock.length ? depth : depth - 1, ply + 1, -beta, -alpha);
      board[m.p] = 0;
      if (stopped) return 0;
      if (v > best) best = v;
      if (v > alpha) alpha = v;
      if (alpha >= beta) break;
    }
    return best;
  }

  function deepMove(board, c, ms) {
    const list = rank(board, c);
    const top = list[0];
    if (top.mine >= FIVE) return top.p;
    const block = list.find(m => m.yours >= FIVE);
    if (block) return block.p;
    let order = list.slice(0, 12), choice = top.p;
    deadline = Date.now() + ms; stopped = false;
    for (let depth = 1; depth <= 9 && !stopped; depth++) {
      let alpha = -Infinity;
      for (const m of order) {
        board[m.p] = c;
        const v = -search(board, 3 - c, depth, 1, -Infinity, -alpha);
        board[m.p] = 0;
        if (stopped) break;
        m.v = v;
        if (v > alpha) alpha = v;
      }
      if (stopped) break;
      order.sort((a, b) => b.v - a.v);
      choice = order[0].p;
      if (Math.abs(order[0].v) > WIN / 2) break;
    }
    return choice;
  }

  // level: easy | normal | hard. 원본 판은 건드리지 않는다.
  function chooseMove(source, c, level, ms) {
    const board = Int8Array.from(source);
    const stones = board.reduce((n, v) => n + (v ? 1 : 0), 0);
    if (!stones) return (SIZE - 1) / 2;
    const list = rank(board, c);
    if (!list.length) return board.indexOf(0);
    if (level === 'hard') return deepMove(board, c, ms || 600);
    if (level === 'normal') {
      const near = list.filter(m => m.score >= list[0].score * 0.93);
      return near[Math.floor(Math.random() * near.length)].p;
    }
    // 쉬움: 다섯은 거의 알아보지만 상대의 셋·함정은 자주 놓친다
    const awake = Math.random() < 0.88, careful = Math.random() < 0.45;
    let best = null, bestScore = -1;
    for (const m of list) {
      let s = Math.min(m.mine, 60);
      if (m.mine >= FIVE && awake) s = 9000;
      if (m.yours >= FIVE) s += awake ? 3000 : 0;
      else s += careful ? Math.min(m.yours, 60) : Math.min(m.yours, 12);
      s = s * (0.5 + Math.random() * 0.7) + Math.random() * 6;
      if (s > bestScore) { bestScore = s; best = m; }
    }
    return best.p;
  }

  // 방금 둔 p로 이겼으면 이어진 자리들을, 아니면 null
  function winLine(board, p) {
    const c = board[p], x = p % N, y = (p / N) | 0;
    for (const [dx, dy] of DIRS) {
      const line = [p];
      for (const s of [-1, 1]) {
        let nx = x + dx * s, ny = y + dy * s;
        while (nx >= 0 && ny >= 0 && nx < N && ny < N && board[ny * N + nx] === c) {
          s < 0 ? line.unshift(ny * N + nx) : line.push(ny * N + nx);
          nx += dx * s; ny += dy * s;
        }
      }
      if (line.length >= 5) return line;
    }
    return null;
  }

  const api = { N, SIZE, chooseMove, winLine };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Omok = api;
})(this);
