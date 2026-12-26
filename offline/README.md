# 버스 게임방

인터넷 없이 여는 1인용 미니 게임. `index.html` 하나에 글꼴·그림까지 다 들어 있다.
버스에서 한 손 엄지로, 소리 끄고, 머리 비우고 하는 것이 기준이다. 광고·계정·서버는 없다.

하는 곳: https://kongbros.github.io/offline/

## 문서 지도

| 알고 싶은 것 | 어디 |
|---|---|
| 게임방 공통: 구성, 고치는 법, 새 게임 더하는 법 | 이 문서 |
| 게임마다의 설계, 조작, 기록, 시험 | `docs/games/<이름>.md` |
| 어떻게 바뀌어 왔나, 넣지 않은 것과 이유(모든 게임) | `docs/history.md` |
| 배운 규칙과 함정 | `docs/lessons.md` |
| 고친 뒤 돌릴 시험 | 아래 「시험」, `test/` |

## 구성

| 게임 | 갈래 | 소스 | 문서 |
|---|---|---|---|
| 지각이다! | 질주 | `src/run.js` | `docs/games/run.md` |
| 숙제 격추 | 슈팅 | `src/fly.js` | `docs/games/fly.md` |
| 낙서 지우기 | 벽돌깨기 | `src/brick.js` | `docs/games/brick.md` |
| 범인은 이 안에 | 추리 | `src/clue.js` | `docs/games/clue.md` |
| 직소 퍼즐 | 퍼즐 | `src/puzzle.js` | `docs/games/puzzle.md` |

- 고칠 때는 `src/`만 고치고 `python3 -I src/build.py`를 돌린다. `index.html`과 `sw.js`는 만들어지는 파일이다.
- 새 게임은 `src/<이름>.js`에 `Games.<이름>`으로 짓고 아래 자리에 잇는다.
  - `build.py`: 파일 목록
  - `page.html`: 첫 화면 단추, 고르는 화면(있으면)과 꾸밈
  - `core.js`: `SCREENS`(화면 이름), `LOBBY`(나가는 단추 글자와 고르는 화면), `menu()`의 기록 한 줄
  - `test/<이름>.cjs`와 `docs/games/<이름>.md`, 위 게임 표 한 줄. **게임의 설계는 이 문서에 적지 않는다.**
- 첫 화면 맨 아래에 판 날짜가 나온다. 인터넷이 되면 올라가 있는 `sw.js`의 판 번호와 견주어 최신인지 알린다. 날짜와 번호는 `build.py`가 넣고, 내용이 그대로면 날짜도 그대로다.
- 여는 길은 둘이다. 주소(https)로 한 번 열면 서비스 워커가 기기에 저장한다. 파일로 받아 크롬에서 바로 열어도 된다(아이폰은 파일로 열면 게임이 돌지 않아 주소 방식만 쓴다).
- `omok/engine.js`는 만들다 멈춘 오목의 두뇌다(3단계 난이도, 시험 통과). 화면은 아직 없다.

| 파일 | 하는 일 |
|---|---|
| `src/page.html` | 화면(첫 화면, 등교 달력, 낙서장, 사건 수첩, 퍼즐 사진첩, 점수판, 결과창)과 꾸밈 |
| `src/core.js` | 공통 뼈대: 입력, 소리, 저장, 멈춤, 달력, 뒤로 가기 |
| `src/<게임>.js` | 게임 하나씩 |
| `src/sw.js` | 기기에 저장하는 서비스 워커의 원본 |
| `src/build.py` | 위를 합치고 글꼴을 심어 `index.html`과 `sw.js`를 만든다 |

기기에 남는 기록은 `localStorage`에 `busgame.`을 앞에 붙여 둔다. 공통은 `sound` 하나이고 나머지는 게임 문서에 있다. 점수 계산을 바꾸면 기록 이름도 바꾼다.

## 시험

설치된 크롬과 playwright를 쓴다. 이 폴더에서 `PLAYWRIGHT=<playwright 모듈 경로> node test/<이름>.cjs`.

| 시험 | 언제 |
|---|---|
| `regress`, `mash` | 고칠 때마다. 결함 재발, 결과창 연타 |
| 게임마다의 시험 | 그 게임을 고쳤을 때. 목록은 `docs/games/<이름>.md`. `core.js`를 고쳤으면 모두 |

발행은 `master`에 push하면 GitHub Pages가 1분 안팎에 올린다. 공개 저장소이니 사람 이름과 개인 정보를 넣지 않는다.
