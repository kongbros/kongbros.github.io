// 아이콘을 만든다(보드게임방, 줄을 서시오). PLAYWRIGHT=<경로> node car/icon.cjs
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), path = require('path');
const tag = (x, h, c) => `<path d="M${x} ${80 - h}h17v${h - 6}q0 6-6 6h-5q-6 0-6-6z" fill="#e2b271"/><path d="M${x} ${76 - h}h17v7h-17z" fill="${c}"/><circle cx="${x + 5.5}" cy="${93 - h}" r="1.800" fill="#1d2233"/><circle cx="${x + 11.5}" cy="${93 - h}" r="1.800" fill="#1d2233"/>`;
const ART = {
  line: `<path fill="#0f5c52" d="M0 0h100v100H0z"/><path fill="#f6d36b" d="M16 80h68v5H16z"/>${tag(18, 24, '#3c6fb4')}${tag(41.5, 38, '#f6d36b')}${tag(65, 52, '#d8432f')}`,
  car: `<path fill="#ffc93c" d="M0 0h100v100H0z"/><path d="M18 66V54q0-6 7-7l10-15q2-3 6-3h22q4 0 6 3l9 14 4 1q6 1 6 8v11z" fill="#d8432f"/><path d="M34 46l6-10h9v10zM54 46V36h8l7 10z" fill="#fff6dc"/><g fill="#1d2233"><circle cx="34" cy="67" r="9"/><circle cx="68" cy="67" r="9"/></g><g fill="#fff"><circle cx="31" cy="64" r="1.800"/><circle cx="37" cy="70" r="1.800"/><circle cx="34" cy="67" r="1.800"/><circle cx="65" cy="64" r="1.800"/><circle cx="71" cy="70" r="1.800"/><circle cx="71" cy="64" r="1.800"/><circle cx="65" cy="70" r="1.800"/></g>`,
};
(async () => { const b = await chromium.launch({ channel: 'chrome' });
  for (const g in ART) for (const s of [192, 512]) { const p = await b.newPage({ viewport: { width: s, height: s } });
    await p.setContent(`<body style="margin:0"><svg width="${s}" height="${s}" viewBox="0 0 100 100" style="display:block">${ART[g]}</svg>`); await p.screenshot({ path: path.join(__dirname, '..', g, `icon-${s}.png`) }); await p.close(); }
  await b.close(); })();
