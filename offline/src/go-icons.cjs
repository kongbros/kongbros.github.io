// 홈 화면 바로가기(아이콘을 길게 누르면 나오는 목록)의 그림을 만든다. 첫 화면의 정류장 그림을 192px PNG로 뽑는다(안드로이드는 SVG를 못 쓴다).
// 실행: PLAYWRIGHT=<playwright 모듈 경로> node src/go-icons.cjs   대상은 manifest.webmanifest의 shortcuts
const { chromium } = require('../test/lib.cjs'), fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..'), page = fs.readFileSync(path.join(__dirname, 'page.html'), 'utf8'), list = JSON.parse(fs.readFileSync(path.join(OUT, 'manifest.webmanifest'), 'utf8')).shortcuts;
(async () => {
  const b = await chromium.launch({ channel: 'chrome' }), p = await (await b.newContext({ viewport: { width: 192, height: 192 } })).newPage();
  for (const s of list) {
    const g = s.url.split('go=')[1], i = page.indexOf('data-game="' + g + '"'), svg = page.slice(i).match(/<svg.*?<\/svg>/s)[0];
    await p.setContent('<style>*{margin:0;box-sizing:border-box}div{width:192px;height:192px;border:18px solid #14264f;border-radius:50%;overflow:hidden;background:#fff}svg{display:block;width:100%;height:100%}</style><div>' + svg + '</div>');
    await p.screenshot({ path: path.join(OUT, s.icons[0].src), omitBackground: true }); console.log(s.name, s.icons[0].src);
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
