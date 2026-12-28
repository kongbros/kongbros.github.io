// 런의 봇을 일꾼 여럿으로 나눠 많이 돌린다(test/dash.cjs가 부른다). 한 묶음의 씨앗은 나 한 명이 운 좋게 걸려도 친구 모두가 약해 보이므로, 서로 떨어진 씨앗 묶음 여럿의 평균을 쓴다.
// 들어오는 것(표준 입력): [{ how, pal, seeds: [시작, 걸음, 판 수], max }]. 나가는 것: 차례대로 [거리, 코인, 초, 능력이 켜진 비율]의 평균
const { Worker, isMainThread, parentPort } = require('worker_threads');
if (!isMainThread) {
  const { play } = require('./dash-bot.cjs');
  parentPort.on('message', ([k, j]) => { const [a, st, n] = j.seeds, r = [0, 0, 0, 0]; for (let i = 0; i < n; i++) { const S = play({ seed: a + i * st, pal: j.pal, tip: 15, runs: 5, dug: 5 }, j.how, j.max); r[0] += S.dist / n; r[1] += S.coin / n; r[2] += S.t / n; if (S.used > 0) r[3] += 1 / n; } parentPort.postMessage([k, r]); });
} else if (require.main === module) {
  const jobs = JSON.parse(require('fs').readFileSync(0, 'utf8')), out = []; let next = 0, left = jobs.length;
  for (let w = 0; w < Math.max(1, Math.min(jobs.length, require('os').cpus().length - 1)); w++) { const k = new Worker(__filename), give = () => { if (next < jobs.length) { k.postMessage([next, jobs[next]]); next++; } else k.terminate(); }; k.on('error', e => { console.error(e); process.exit(1); }); k.on('message', ([i, r]) => { out[i] = r; if (!--left) process.stdout.write(JSON.stringify(out)); give(); }); give(); }
} else module.exports = jobs => JSON.parse(require('child_process').execFileSync(process.execPath, [__filename], { input: JSON.stringify(jobs), maxBuffer: 1e9 }));
