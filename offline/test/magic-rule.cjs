// 놀이의 셈은 그림이 없어서 src/magic.js의 앞쪽(획 읽기와 셈)을 그대로 떼어 와 노드에서 돌린다
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../src/magic.js'), 'utf8').split('// ---- 그림')[0];
module.exports = new Function(src + '\nreturn { mgNight, mgRnd, mgPick, MG_TEACH, MG_HOUR, mgHour, MG_TOP, MG_BED, mgRead, mgChoose, mgMeasure };')();
