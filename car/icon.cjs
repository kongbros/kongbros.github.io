// 아이콘을 만든다(보드게임방, 줄을 서시오, 새 게임 넷). 새 게임 넷은 결과 폴더(../half/ …)에 manifest.webmanifest도 쓴다.
// 그림은 각 data.js의 것을 쓴다. PLAYWRIGHT=<경로> node car/icon.cjs [이름 …]
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), path = require('path'), fs = require('fs');
const D = g => { try { return require(`./${g}/data.js`); } catch { return null; } };   // 그 게임의 data.js가 없으면 건너뛴다
const tag = (x, h, c) => `<path d="M${x} ${80 - h}h17v${h - 6}q0 6-6 6h-5q-6 0-6-6z" fill="#e2b271"/><path d="M${x} ${76 - h}h17v7h-17z" fill="${c}"/><circle cx="${x + 5.5}" cy="${93 - h}" r="1.800" fill="#1d2233"/><circle cx="${x + 11.5}" cy="${93 - h}" r="1.800" fill="#1d2233"/>`;
const ART = {
  line: `<path fill="#0f5c52" d="M0 0h100v100H0z"/><path fill="#f6d36b" d="M16 80h68v5H16z"/>${tag(18, 24, '#3c6fb4')}${tag(41.5, 38, '#f6d36b')}${tag(65, 52, '#d8432f')}`,
  car: `<path fill="#ffc93c" d="M0 0h100v100H0z"/><path d="M18 66V54q0-6 7-7l10-15q2-3 6-3h22q4 0 6 3l9 14 4 1q6 1 6 8v11z" fill="#d8432f"/><path d="M34 46l6-10h9v10zM54 46V36h8l7 10z" fill="#fff6dc"/><g fill="#1d2233"><circle cx="34" cy="67" r="9"/><circle cx="68" cy="67" r="9"/></g><g fill="#fff"><circle cx="31" cy="64" r="1.800"/><circle cx="37" cy="70" r="1.800"/><circle cx="34" cy="67" r="1.800"/><circle cx="65" cy="64" r="1.800"/><circle cx="71" cy="70" r="1.800"/><circle cx="71" cy="64" r="1.800"/><circle cx="65" cy="70" r="1.800"/></g>`,
};
// 새 게임: 색은 design2의 게임마다 「색」, 그림은 data.js에서 가져온다. 아이콘은 가장자리 12%가 잘려도 되게 가운데에 모은다
const NEW = {
  half: { name: '네 게 더 커!', color: '#12172b', art: d => `<path fill="#12172b" d="M0 0h100v100H0z"/><path d="M0 30L50 8l50 22v-6H0z" fill="#b9501f"/><g transform="translate(6 34) scale(.44)">${d.TWIN('kong', 'calm')}</g><g transform="translate(50 34) scale(.44)">${d.TWIN('pat', 'calm')}</g><path d="M14 84h72" stroke="#ffcf70" stroke-width="3.500" stroke-linecap="round"/><circle cx="14" cy="84" r="5" fill="#ffcf70"/><circle cx="86" cy="84" r="5" fill="#ffcf70"/>` },
  feet: { name: '발연기 극장', color: '#2a0f16', art: d => { const a = d.ACTORS[0], f = (x, r) => `<g transform="translate(${x} 0) scale(${r} 1)">${d.shoeSvg(a)}</g>`;
    return `<defs><radialGradient id="g" cx=".5" cy=".6" r=".6"><stop offset="0" stop-color="#8a3440"/><stop offset="1" stop-color="#33101a"/></radialGradient></defs><path fill="url(#g)" d="M0 0h100v100H0z"/><path fill="#6b4a36" d="M0 84h100v16H0z"/><path fill="#7a1f2b" d="M0 0h14v84H0zM86 0h14v84H86z"/><g transform="translate(50 82) scale(.8)">${a.svg}${f(-16, 1)}${f(16, -1)}</g>`; } },
  stroke: { name: '딱 한 획', color: '#0c1210', art: d => `<path fill="#0c1210" d="M0 0h100v100H0z"/><rect x="10" y="12" width="80" height="50" rx="4" fill="#1f2f28" stroke="#4a3524" stroke-width="4"/><path d="M20 50q12-30 24-6t22-16 14 6" stroke="#e8eadf" stroke-width="3.500" fill="none" stroke-linecap="round"/><g transform="translate(25 66) scale(.42)">${d.ERASER('eat')}</g>` },
  kind: { name: '수상한 친절', color: '#14120f', art: d => `<path fill="#14120f" d="M0 0h100v100H0z"/><g transform="translate(23 6) scale(.38)">${d.BOSS('work')}</g><path d="M14 52h72v36H14z" fill="#8a6b45"/><path d="M14 52l36 24 36-24z" fill="#7a5d3a"/><g transform="translate(39 56) scale(.36)">${d.SEAL}</g>` },
  dragon: { name: '쉿! 용 깬다', color: '#14101c', art: d => d.ICON_ART },
  same: { name: '통했다!', color: '#10212b', art: d => d.ICON_ART },
  claw: { name: '밀당 뽑기', color: '#2a1546', art: d => d.ICON_ART },
  pudding: { name: '강아지가 먹었어!', color: '#16202a', art: d => d.ICON_ART },
  guess: { name: '누구게?', color: '#191727', art: d => d.ICON_ART },
  bonk: { name: '공중 박치기', color: '#0d1530', art: d => d.ICON_ART },
};
const MANIFEST = (g, n) => ({ name: n.name, short_name: n.name, lang: 'ko', id: './', start_url: './', scope: './', display: 'standalone', background_color: n.color, theme_color: n.color,
  icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }] });
(async () => { const b = await chromium.launch({ channel: 'chrome' }), want = process.argv.slice(2), art = { ...ART };
  for (const g in NEW) { const d = D(g); if (d) art[g] = NEW[g].art(d); }
  for (const g in art) { if (want.length && !want.includes(g)) continue;
    for (const s of [192, 512]) { const p = await b.newPage({ viewport: { width: s, height: s } });
      await p.setContent(`<body style="margin:0"><svg width="${s}" height="${s}" viewBox="0 0 100 100" style="display:block">${art[g]}</svg>`); await p.screenshot({ path: path.join(__dirname, '..', g, `icon-${s}.png`) }); await p.close(); }
    if (NEW[g]) fs.writeFileSync(path.join(__dirname, '..', g, 'manifest.webmanifest'), JSON.stringify(MANIFEST(g, NEW[g]), null, 1) + '\n'); }
  await b.close(); })();
