// 찍은 화면 여러 장을 이름과 함께 한 장으로 모은다. 그린 것을 처음 보는 눈으로 늘어놓고 볼 때 쓴다.
// 쓰기: PLAYWRIGHT=... node test/sheet.cjs 나갈파일.png 칸수 칸너비 그림.png ...
const { chromium } = require('./lib.cjs'), fs = require('fs'), path = require('path'), [, , out, cols, w, ...pics] = process.argv;
(async () => {
  const b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage({ viewport: { width: cols * (+w + 8) + 8, height: 400 } });
  await p.setContent('<body style="margin:0;padding:4px;background:#fff;font:14px sans-serif"><div style="display:grid;grid-template-columns:repeat(' + cols + ',' + w + 'px);gap:8px">' + pics.map(f => '<figure style="margin:0"><img style="width:100%;display:block" src="data:image/png;base64,' + fs.readFileSync(f).toString('base64') + '"><figcaption>' + path.basename(f, '.png') + '</figcaption></figure>').join('') + '</div>');
  await p.waitForTimeout(200); await p.screenshot({ path: out, fullPage: true }); await b.close();
})();
