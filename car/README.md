# 보드게임방

차 안에서 운전하는 사람까지 3~5명이 하는 말놀이 둘(`line`, `mafia`)과, 비행기처럼 조용하고 좁은 자리에서 2~4명이 폰 하나로 하는 새 게임 넷(`half`, `feet`, `stroke`, `kind`). 인터넷 없이도 된다. 버스 게임방(`offline/`)과는 별개다. 새 게임 넷의 기획은 `docs/design2.md`, 짓는 법은 `docs/quiet-api.md`.

| 게임 | 하는 곳 | 소스 |
|---|---|---|
| **보드게임방** (모아 보는 첫 화면) | https://kongbros.github.io/car/ | `car/hub/` |
| 줄을 서시오 | https://kongbros.github.io/line/ | `car/line/` |
| 차 안의 도둑 | https://kongbros.github.io/mafia/ | `car/mafia/` |
| 밀당 뽑기 · 강아지가 먹었어! · 누구게? · 공중 박치기 | `/claw/` · `/pudding/` · `/guess/` · `/bonk/` | `car/claw/` · `car/pudding/` · `car/guess/` · `car/bonk/` |
| 쉿! 용 깬다 · 통했다! | `/dragon/` · `/same/` | `car/dragon/` · `car/same/` |
| 네 게 더 커! · 발연기 극장 · 딱 한 획 · 수상한 친절 | `/half/` · `/feet/` · `/stroke/` · `/kind/` | `car/half/` · `car/feet/` · `car/stroke/` · `car/kind/` |
| 네 게 더 커! · 발연기 극장 · 딱 한 획 · 수상한 친절 | `/half/` `/feet/` `/stroke/` `/kind/` | `car/<이름>/` (`hub/page.html`의 `READY`에 넣어야 상자가 열린다) |

## 지킬 것
- **운전자는 화면을 보거나 누르지 않는다.** 귀와 입으로만 한다. 시간 제한, 저절로 넘어가는 화면, 눈 감기, 긴 암기를 넣지 않는다.
- 비밀은 꾹 누르는 동안과 공개한 뒤에만 화면 코드(DOM)에 있다. 소리로 읽지 않는다.
- 읽어 주기는 폰에 한국어 목소리가 있을 때만 된다. 없어도 되게 같은 글을 말풍선에 늘 둔다.
- 공개 저장소다. 가족 이름을 넣지 않는다. 이름은 폰에서 고치고 그 폰에만 남는다.

## 보드게임방
- 한 번 열면 자기와 두 게임을 모두 폰에 저장한다(서비스 워커는 셋이 따로다). 게임을 먼저 연 폰에는 게임이 보드게임방을 저장해 둔다.
- 상자의 “하던 판 이어서”와 “이야기 n개”는 게임의 저장(`game`, `prog`)을 읽어 보여 준다. 저장 이름(KEY)을 바꾸면 `hub/page.html`의 `data-key`도 바꾼다.
- 같이 탄 사람 이름은 `car.who` 하나를 두 게임이 함께 쓴다.
- 새 게임이 다 지어지면: `hub/page.html`의 `READY`(상자와 저장 목록이 이것을 따른다)와 `test/live.cjs`의 `READY`에 이름을 더한다. 상자의 글·그림·인원별 한 줄은 `hub/page.html`의 `BOX`. 바로가기(`manifest.webmanifest`), 첫 폴더 `sw.js`의 이름 목록, `build.py`의 `GAMES`는 여섯 모두 들어 있다.
- 보드게임방에서 고른 곳·인원·어둡게는 `car.place`·`car.n`·`car.dim`에 적고, 모든 게임이 읽는다. `air`를 고르면 첫 화면이 어두운 바탕이 된다.
- 들어오는 길은 대문의 카드와 버스 게임방 첫 화면 아래의 노란 단추(`offline/src/page.html`의 `#party`)다.

## 문서
- `docs/design.md`: 차에서 하는 두 게임. `docs/design2.md`: 조용한 자리의 네 게임, 비행기에서 하는 두 게임, 보드게임방 첫 화면.
- `docs/design3.md`: 설명 없이 되는 30초 게임 둘(용, 통했다). `docs/design4.md`: 두뇌 승부와 소셜 게임 넷(밀당, 강아지, 누구게, 박치기). `docs/review3.md`: 어렵다는 말을 듣고 한 검토. **새 게임과 고침은 그 5절(원칙, 낱말표, 공통 부품)을 따른다**: 손을 대기 전의 글은 한 장 두 문장까지, 규칙은 그 일이 처음 일어나는 화면에서 한 줄로, 이야기는 결과 화면으로.
- `docs/quiet-api.md`: 새 게임이 쓰는 공통(`quiet.js`, `quiet.css`)과 새 게임 짓는 법.
- 올라간 게임은 `hub/page.html`과 `test/live.cjs`의 `READY`에 있다.

## 고치기
- 규칙, 셈, 화면 상태, 합격 기준은 `docs/design.md`. 게임에 나오는 글은 게임마다 `data.js`에 있다.
- `common.js`(저장, 읽어 주기, 도움, 꾹 누르기, 이어 하기)는 여섯 게임이 함께 쓴다. 고치면 모두 시험한다. 새 게임(`GAME.quiet`)에만 켜지는 것은 `quiet.js`, `quiet.css`.
- `common.js`에는 `setTimeout`·`requestAnimationFrame`을 쓰지 않는다(`line.cjs`가 막는다). 시간이 드는 공통은 `quiet.js`에.
- `python3 -I car/build.py [이름 …]`가 각 폴더(`line/ mafia/ half/ feet/ stroke/ kind/`)와 `car/`의 `index.html`·`sw.js`를 만든다. 게임마다 따로 동시에 돌려도 된다. `game.js`·`page.html`이 없는 게임은 건너뛴다. 만들어진 파일은 직접 고치지 않는다.
- 아이콘과 새 게임의 `manifest.webmanifest`: `node car/icon.cjs [이름 …]`.
- 시험: `PLAYWRIGHT=<경로> node car/test/line.cjs <그림 폴더>`, `mafia.cjs`, `hub.cjs`, `common.cjs`(공통 뼈대를 시험용 작은 게임으로). 올린 뒤에는 `car/test/live.cjs`.
- `test/old-saves.json`은 고치기 전 두 게임에서 화면마다 모은 하던 판의 저장이다. `line.cjs`·`mafia.cjs`가 불러와 이어서 끝까지 가는지 본다. 자료의 장면 이름·판 모양을 바꾸면 이것으로 옛 저장이 깨지지 않는지 먼저 본다.
- 시험은 하나씩 차례로 돌린다. 함께 돌리면 CPU가 붐벼 멀쩡한 것이 실패로 나온다. 전체는 20분 남짓이다.
