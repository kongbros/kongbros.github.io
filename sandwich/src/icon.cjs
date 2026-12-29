// 아이콘을 게임 그림으로 만든다. PLAYWRIGHT=<경로> node src/icon.cjs
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), path = require('path'), fs = require('fs');
(async () => { const b = await chromium.launch({ channel: 'chrome' }), art = fs.readFileSync(path.join(__dirname, 'art.js'), 'utf8');
  for (const s of [192, 512]) { const p = await b.newPage({ viewport: { width: s, height: s } });
    await p.setContent(`<body style="margin:0"><canvas id="k" width="${s}" height="${s}" style="display:block"></canvas><script>${art}
      const q = document.getElementById('k').getContext('2d'); q.scale(${s / 192}, ${s / 192}); q.fillStyle = '#ff8f7a'; q.fillRect(0, 0, 192, 192); cir(q, 96, 96, 82, '#ffeccf');
      at(q, 80, 158, 1.25, () => { chef(q, 0, { t: .35, pose: 'run' }); ell(q, 44, -36, 31, 5, '#fff', 2); pile(q, ['ham', 'cheese', 'lettuce', 'tomato'], 44, base(q, 0, 44, -38, 44), 42, 60); });<\/script>`);
    await p.screenshot({ path: path.join(__dirname, `../icon-${s}.png`) }); }
  await b.close(); })();
