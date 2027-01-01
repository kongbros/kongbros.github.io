# 조용한 자리 게임을 짓는 법 (half, feet, stroke, kind)

규칙과 셈은 `design2.md`의 2절과 제 게임의 절. 여기는 **뼈대 쓰는 법**만 적는다. 소스는 `common.js`(기존 두 게임도 씀)·`quiet.js`·`quiet.css`. 짓는 것은 제 폴더 `car/<이름>/`의 `data.js`, `game.js`, `page.html` 셋뿐이다. 다른 게임의 폴더와 공통 파일은 고치지 않는다(막히면 알린다).

## 짓고 시험하기
- `python3 -I car/build.py <이름>` → `/<이름>/index.html`·`sw.js`. 글꼴은 이미 정해 두었다. 아이콘·manifest는 `node car/icon.cjs <이름>`(data.js의 그림을 쓴다).
- 붙는 순서: `data.js`, `common.js`, `quiet.js`, `game.js`. `game.js`는 끝에서 `boot()`을 부른다.
- 시험 틀은 `test/common.cjs`를 본뜬다: 시험 크롬 `chromium.launch({channel:'chrome', args:['--disable-frame-rate-limit','--disable-gpu-vsync']})`, 사람은 `localStorage`의 `car.all`(`[{n,on}]`)·`car.who`로 넣고, 눌러야 하는 곳은 `last = -1e9` 뒤에 click(0.35초 안의 두 번째 누름은 버려진다). 두 손가락은 CDP `Input.dispatchTouchEvent`. 끝에 `line.cjs mafia.cjs hub.cjs common.cjs`가 그대로 통과해야 한다.

## page.html 틀
```html
<style>
/*FONTS*/
/*QUIET*/
:root { --q-bg:#2a0f16; --q-deep:#5c1620; --q-line:#8a3440; --q-text:#f3e3c7; --q-soft:#d4bfa2; --q-btn:#e0b04a; --q-btn-ink:#2a0f16; --q-gold:#e0b04a; --q-font:'Song Myung'; }
/* 이 게임만의 꾸밈 */
</style> … <main id="app"></main><script>/*SCRIPTS*/</script>
```
`quiet.css`가 바탕·단추(`.go` 큰 것, `.alt` 작은 것)·`.row`·`.top`·`.note`·`.peek`·`.bubble`을 이미 깐다. 변수는 `/*QUIET*/` 다음에 덮는다. 넓은 면은 밝기 30% 아래로.

## 게임이 주어야 하는 것
- `GAME = { quiet:1, title, art:'', unit:'막', chUnit?, chapters:[{pic,name,go}], medals:[도장 셋], taken:[], min?(기본 2, half는 1), foot()?, toy()?, toyOn(el)?, mount(at, app)?, sleepy()?, sameCrew(G)? }`
  - `toy()`는 첫 화면 맨 위 HTML, 그린 뒤 `toyOn(el)`. `mount(at)`은 **게임 화면을 그릴 때마다**(render 직후) 부른다. 끌기·`play`·`hold`는 여기서 건다.
  - `sameCrew(G)`가 참이면 사람이 바뀌어도 이어 한다(친절). `sleepy()`가 참이면 화면을 안 끈다.
- `V = {화면이름: () => html}`, `A = {data-a: i => …}`, `begin(ch)`, `redo()`, `canRedo()`, `hasSecret()`, `secret(i)`, `SHUT`.
- `begin`에서 `G = { ...crewNow(), ch, … }`로 사람(`G.all`)과 자리(`G.seat`)를 적는다. 이어 할 때 둘 중 하나가 바뀌었으면 `redo()`가 불린다(그 막부터 새 편으로, 점수는 `G`에 남아 있다). 화면을 옮길 땐 `go(at, {필드}, talk)`가 G를 저장한다.
- 보드게임방이 읽는 것: `<KEY>game`, `<KEY>prog`. 친절은 `G.stamps`(모은 도장)·`G.goal`(목표)을 `G`에 둔다(“작전 중 도장 3/8”).
- 소리는 없다. `say`는 아무것도 안 한다. 읽어 주기·`SAFE`·`speechSynthesis`를 쓰지 않는다.

## 쓸 수 있는 함수 (모두 전역)
| 함수 | 쓰임 |
|---|---|
| `who` / `roster` | 오늘 할 이름들 / 이름표 전체 `[{n,on}]`. `who`는 켜진 사람만, 순서가 자리다 |
| `sides(r)` | `[[번호…],[번호…]]` 두 편. `sides(G.r)[0]`이 지금 편. 번호는 `who` 안의 자리 |
| `team(편)`, `first()` | `team([0,1])` → “가와 나”. `first()`는 0·1을 판마다 번갈아 준다 |
| `handTo(편)` | `aisle`일 때만 건네기 한 줄. 다음 편이 누를 첫 단추 위에 `${handTo(sides(G.r)[1])}` |
| `place()`, `seatNow()` | `'air'|'car'|'room'`, `'near'|'aisle'` |
| `pointers(el, {down,move,up}, max=2)` | 손가락 둘까지. 콜백 `{i, x, y, cancel}`, x·y는 el의 논리 좌표(svg는 viewBox). 가장자리 20px에서 시작한 손가락은 버린다. `{count(), release()}`를 돌려준다 |
| `btn(a, 글, {c, i, now, fast})` | `now:1`이면 pointerdown에 듣는다(다른 손가락이 닿은 채 눌러야 하는 [됐어]·[끝]) |
| `hold(el, {open, shut, seen})` | 꾹 누르는 동안 `open`, 떼면 `shut` 뒤 `seen`. `secret`은 `open`에서만 DOM에 넣는다 |
| `play(step)` | 1/60초 고정 걸음. `false`를 돌려주면 멈춤. 멈추는 함수를 돌려준다. 다시 그리면 모두 멈추니 `mount`에서 시작 |
| `prizes(PRIZES, stats)` | `stats[사람][stat]` → 사람마다 겹치지 않는 `{name, why, n}` |
| `pickName()` | `#picked`에 이름이 돌다 멈춘다(도움 화면에 이미 있다) |
| `learn([k])`, `medal(ch, k)`, `finish()`, `draw`, `pool`, `fill`, `josa` | 옛 게임과 같다. 도장은 결과 화면에 들어서는 순간 `medal` |

## 화면 조각 (html을 돌려준다)
`ruleNext(['base','prop'])`(아직 안 본 규칙 이름) · `ruleScreen(k, 'ruled', '알겠어요')`(RULES[k]를 화면 가득) · `prizeScreen(prizes(...), 단추들)` · `resultScreen({head, big, rows:[[이름,값]], foot})` · `stamp('글', 틀림?)` · 꾹 보기는 `<button class="peek" id="box">`와 `hold(el, …)`(`id="peek"`는 옛 게임용이라 쓰지 않는다) · `top_('제목')` · `bubble()`(G.talk) · `.hand .tally .prizes .seatmap` 클래스는 `quiet.css`에.

## 처음 하는 사람을 위한 부품 (글로 가르치지 않는다. `review3.md` 5절)
`handShow(box, [[[x%,y%],[x%,y%]], …])` 움직이는 손가락 본보기(box는 position:relative, `mount`에서 부른다) · `goalLine('한 줄 목표')` · `dotRow(지금, 목표, '🪙')` · `tipOnce('열쇠', '한 줄')` 처음 한 번만 뜨는 말풍선(`next`가 아니라 그 자리에서 배운다) · `peekPad('첫째')`와 `mount`에서 `peekOn(() => 비밀html, 봤을때)` · `winHead(이겼나, '●개 모자라요')` · `endBtns(이겼나, '다음단추', '한번더단추')`

## 저장
`car.who car.all car.with car.n car.place car.seat car.dim`은 게임들이 함께 쓴다(`slot()`이 `car.`를 붙인다). 나머지는 `KEY`를 붙여 `load(k, 기본)`·`save(k, v)`.
