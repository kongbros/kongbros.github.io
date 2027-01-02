"""car/의 소스를 합쳐 ../line/, ../mafia/, ../half/, ../feet/, ../stroke/, ../kind/ 와 보드게임방(car/)의 index.html·sw.js를 만든다.
실행: python3 -I car/build.py [line|mafia|half|feet|stroke|kind|dragon|same|claw|pudding|guess|bonk|hub ...]  (쓰는 글자가 바뀌면 인터넷이 필요하다)
게임마다 따로 돌려도 서로 부딪히지 않는다: 각자 제 폴더에만 쓰고, 글꼴 저장소는 한 번에 바꿔 쓴다. game.js나 page.html이 아직 없으면 건너뛴다."""
import base64, hashlib, os, pathlib, re, sys, urllib.parse, urllib.request
SRC = pathlib.Path(__file__).resolve().parent; ROOT = SRC.parent
UA = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"}
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=30).read()
used = set()

def fonts(family, text):
    chars = "".join(sorted(set(re.findall(r"[가-힣]", text)) | set(map(chr, range(32, 127))))); css = []
    for i in range(0, len(chars), 500):   # 한 번에 800자를 넘기면 구글이 엉뚱한 조각을 준다
        part = chars[i:i + 500]; f = SRC / "fonts" / (hashlib.sha1((family + part).encode()).hexdigest()[:10] + ".woff2"); used.add(f)
        if not f.exists():
            f.parent.mkdir(exist_ok=True)
            urls = re.findall(r"url\((https://[^)]+)\)", get(f"https://fonts.googleapis.com/css2?family={family.replace(' ', '+')}&text=" + urllib.parse.quote(part)).decode())
            if len(urls) != 1: raise SystemExit(f"{family} 글꼴 조각이 {len(urls)}개다")
            tmp = f.with_name(f"{f.name}.{os.getpid()}.tmp"); tmp.write_bytes(get(urls[0])); os.replace(tmp, f)   # 동시에 돌아도 반쯤 쓴 파일이 보이지 않게
        css.append(f"@font-face{{font-family:'{family}';src:url(data:font/woff2;base64,{base64.b64encode(f.read_bytes()).decode()}) format('woff2');unicode-range:{','.join(f'U+{ord(c):x}' for c in part)}}}")
    return "\n".join(css)

# 이름: (글꼴, 조용한 자리 게임인가). 조용한 게임은 data.js + common.js + quiet.js + game.js를 붙이고 page.html의 QUIET 자리에 quiet.css를 넣는다
GAMES = {"line": (["Yeon Sung"], 0), "mafia": (["Black Han Sans"], 0), "half": (["Jua"], 1), "feet": (["Song Myung"], 1), "stroke": (["Gamja Flower"], 1), "kind": (["Gowun Batang", "Nanum Gothic Coding"], 1), "dragon": (["Black Han Sans"], 1), "same": (["Jua"], 1), "claw": (["Bagel Fat One"], 1), "pudding": (["Single Day"], 1), "guess": (["Gugi"], 1), "bonk": (["Do Hyeon"], 1)}
HUB_FONTS = ["Black Han Sans", "Yeon Sung", "Jua", "Song Myung", "Gamja Flower", "Gowun Batang", "Bagel Fat One", "Single Day", "Gugi", "Do Hyeon"]   # 보드게임방 상자의 제목마다
skipped = 0
for name, families, quiet, out in [(n, f, q, ROOT / n) for n, (f, q) in GAMES.items()] + [("hub", HUB_FONTS, 0, SRC)]:
    if sys.argv[1:] and name not in sys.argv[1:]: continue
    need = [SRC / name / "page.html"] + ([] if name == "hub" else [SRC / name / "data.js", SRC / name / "game.js"])
    if not all(f.exists() for f in need): print(f"{name}: 아직 {', '.join(f.name for f in need if not f.exists())}가 없어 건너뜀"); skipped += 1; continue
    page = (SRC / name / "page.html").read_text()
    if quiet: page = page.replace("/*QUIET*/", (SRC / "quiet.css").read_text())
    parts = [SRC / name / "data.js", SRC / "common.js"] + ([SRC / "quiet.js"] if quiet else []) + [SRC / name / "game.js"]
    code = "" if name == "hub" else "\n".join(f.read_text() for f in parts)
    text = "".join(a or b for a, b in re.findall(r"<h1>(.*?)</h1>|\bname: '([^']*)'", page)) if name == "hub" else page + code   # 보드게임방은 제목 글자만 심는다
    html = page.replace("/*FONTS*/", "\n".join(fonts(f, text) for f in families)).replace("/*SCRIPTS*/", code)
    sw = (SRC / "sw.tpl.js").read_text().replace("__NAME__", name); v = hashlib.sha1((html + sw).encode()).hexdigest()[:10]
    out.mkdir(exist_ok=True)
    for f, body in (("index.html", html.replace("__VERSION__", v, 1)), ("sw.js", sw.replace("__VERSION__", v))):
        tmp = out / f".{f}.{os.getpid()}.tmp"; tmp.write_text(body); os.replace(tmp, out / f)
    print(f"{out.name}/index.html {len(html.encode()) / 1024:.0f}KB, 판 {v}")
if not sys.argv[1:] and not skipped:   # 모두 지었을 때만 안 쓰는 글꼴을 치운다
  for old in (SRC / "fonts").glob("*.woff2"):
      if old not in used: old.unlink()
