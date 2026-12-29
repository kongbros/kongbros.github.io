# 차 안 게임

운전하는 사람까지 3~5명이 폰 하나로 하는 말놀이 둘. 인터넷 없이도 된다. 버스 게임방(`offline/`)과는 별개다.

| 게임 | 하는 곳 | 소스 |
|---|---|---|
| 줄을 서시오 | https://kongbros.github.io/line/ | `car/line/` |
| 차 안의 도둑 | https://kongbros.github.io/mafia/ | `car/mafia/` |

## 지킬 것
- **운전자는 화면을 보거나 누르지 않는다.** 귀와 입으로만 한다. 시간 제한, 저절로 넘어가는 화면, 눈 감기, 긴 암기를 넣지 않는다.
- 비밀은 꾹 누르는 동안과 공개한 뒤에만 화면 코드(DOM)에 있다. 소리로 읽지 않는다.
- 읽어 주기는 폰에 한국어 목소리가 있을 때만 된다. 없어도 되게 같은 글을 말풍선에 늘 둔다.
- 공개 저장소다. 가족 이름을 넣지 않는다. 이름은 폰에서 고치고 그 폰에만 남는다.

## 고치기
- 규칙, 셈, 화면 상태, 합격 기준은 `docs/design.md`. 게임에 나오는 글은 게임마다 `data.js`에 있다.
- `common.js`(저장, 읽어 주기, 도움, 꾹 누르기, 이어 하기)는 두 게임이 함께 쓴다. 고치면 둘 다 시험한다.
- `python3 -I car/build.py [line|mafia]`가 `line/`과 `mafia/`의 `index.html`·`sw.js`를 만든다. 그 두 파일은 직접 고치지 않는다.
- 시험: `PLAYWRIGHT=<경로> node car/test/line.cjs <그림 폴더>`, `car/test/mafia.cjs`. 올린 뒤에는 `car/test/live.cjs`.
