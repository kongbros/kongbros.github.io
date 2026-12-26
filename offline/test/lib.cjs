// playwright 자리는 PLAYWRIGHT 환경 변수로 알려 준다. 브라우저는 설치된 크롬을 쓴다.
const pw = require(process.env.PLAYWRIGHT || 'playwright');
module.exports = { chromium: pw.chromium, devices: pw.devices, PAGE: require('url').pathToFileURL(require('path').join(__dirname, '../index.html')).href };
