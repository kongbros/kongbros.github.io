# 보드게임방 (차 안 게임)

운전하는 사람까지 3~5명이 폰 하나로 하는 말놀이 둘. 인터넷 없이도 된다. 버스 게임방(`offline/`)과는 별개다.

| 게임 | 하는 곳 | 소스 |
|---|---|---|
| **보드게임방** (모아 보는 첫 화면) | https://kongbros.github.io/car/ | `car/hub/` |
| 줄을 서시오 | https://kongbros.github.io/line/ | `car/line/` |
| 차 안의 도둑 | https://kongbros.github.io/mafia/ | `car/mafia/` |

## 지킬 것
- **운전자는 화면을 보거나 누르지 않는다.** 귀와 입으로만 한다. 시간 제한, 저절로 넘어가는 화면, 눈 감기, 긴 암기를 넣지 않는다.
- 비밀은 꾹 누르는 동안과 공개한 뒤에만 화면 코드(DOM)에 있다. 소리로 읽지 않는다.
- 읽어 주기는 폰에 한국어 목소리가 있을 때만 된다. 없어도 되게 같은 글을 말풍선에 늘 둔다.
- 공개 저장소다. 가족 이름을 넣지 않는다. 이름은 폰에서 고치고 그 폰에만 남는다.

## 보드게임방
- 한 번 열면 자기와 두 게임을 모두 폰에 저장한다(서비스 워커는 셋이 따로다). 게임을 먼저 연 폰에는 게임이 보드게임방을 저장해 둔다.
- 상자의 “하던 판 이어서”와 “이야기 n개”는 게임의 저장(`game`, `prog`)을 읽어 보여 준다. 저장 이름(KEY)을 바꾸면 `hub/page.html`의 `data-key`도 바꾼다.
- 같이 탄 사람 이름은 `car.who` 하나를 두 게임이 함께 쓴다.
- 새 게임을 더할 때: `hub/page.html`의 상자와 저장 목록, `car/manifest.webmanifest`의 바로가기, `build.py`, 첫 폴더 `sw.js`의 이름 목록, `test/hub.cjs`.
- 들어오는 길은 대문의 카드와 버스 게임방 첫 화면 아래의 노란 단추(`offline/src/page.html`의 `#party`)다.

## 고치기
- 규칙, 셈, 화면 상태, 합격 기준은 `docs/design.md`. 게임에 나오는 글은 게임마다 `data.js`에 있다.
- `common.js`(저장, 읽어 주기, 도움, 꾹 누르기, 이어 하기)는 두 게임이 함께 쓴다. 고치면 둘 다 시험한다.
- `python3 -I car/build.py [line|mafia|hub]`가 `line/`, `mafia/`, `car/`의 `index.html`·`sw.js`를 만든다. 만들어진 파일은 직접 고치지 않는다.
- 시험: `PLAYWRIGHT=<경로> node car/test/line.cjs <그림 폴더>`, `car/test/mafia.cjs`, `car/test/hub.cjs`. 올린 뒤에는 `car/test/live.cjs`.
