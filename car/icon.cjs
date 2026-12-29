// 줄을 서시오의 아이콘을 만든다. PLAYWRIGHT=<경로> node car/icon.cjs
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), path = require('path');
(async () => { const b = await chromium.launch({ channel: 'chrome' });
  for (const s of [192, 512]) { const p = await b.newPage({ viewport: { width: s, height: s } });
    const tag = (x, h, c) => `<path d="M${x} ${80 - h}h17v${h - 6}q0 6-6 6h-5q-6 0-6-6z" fill="#e2b271"/><path d="M${x} ${76 - h}h17v7h-17z" fill="${c}"/><circle cx="${x + 5.5}" cy="${93 - h}" r="1.800" fill="#1d2233"/><circle cx="${x + 11.5}" cy="${93 - h}" r="1.800" fill="#1d2233"/>`;
    await p.setContent(`<body style="margin:0"><svg width="${s}" height="${s}" viewBox="0 0 100 100" style="display:block"><path fill="#0f5c52" d="M0 0h100v100H0z"/><path fill="#f6d36b" d="M16 80h68v5H16z"/>${tag(18, 24, '#3c6fb4')}${tag(41.5, 38, '#f6d36b')}${tag(65, 52, '#d8432f')}</svg>`);
    await p.screenshot({ path: path.join(__dirname, `../line/icon-${s}.png`) }); }
  await b.close(); })();
