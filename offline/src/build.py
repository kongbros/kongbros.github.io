"""src/의 조각과 글꼴을 합쳐 ../index.html 한 파일로 만든다.  실행: python3 -I build.py
글꼴은 화면에 쓰는 글자만 구글 글꼴(OFL)에서 받아 심는다. 글자가 바뀌지 않으면 받아 둔 것을 쓴다."""
import base64, datetime, hashlib, pathlib, re, urllib.parse, urllib.request

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC.parent
UA = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"}

page = (SRC / "page.html").read_text()
FILES = ("core.js", "cast.js", "run.js", "fly.js", "puzzle.js", "brick.js", "clue.js", "dance.js", "roll.js", "dash.js", "magic.js", "germ-sim.js", "germ.js", "robot-sim.js", "robot.js", "picnic.js", "picnic-a.js", "picnic-b.js", "bus.js")
code = "\n</script>\n<script>\n".join((SRC / f).read_text() for f in FILES)
code += "\n</script>\n<script>\nboot();\n"   # 첫 화면은 모두 읽은 뒤에
chars = "".join(sorted(set(re.sub(r"[^가-힣]", "", page + code)) | set(map(chr, range(32, 127))) | set("♥♡×")))


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30).read()


CHUNK = 500   # 한 번에 800자를 넘게 청하면 구글이 고른 글자를 무시하고 엉뚱한 조각을 준다. 나눠 받아 unicode-range로 잇는다


def font(family, spec, weight):
    name, faces, keep = family.replace(" ", ""), [], set()
    for i in range(0, len(chars), CHUNK):
        part = chars[i:i + CHUNK]
        cache = SRC / "fonts" / f"{name}-{hashlib.sha1((spec + part).encode()).hexdigest()[:10]}.woff2"
        keep.add(cache.name)
        if not cache.exists():
            cache.parent.mkdir(exist_ok=True)
            urls = re.findall(r"url\((https://[^)]+)\)", get(f"https://fonts.googleapis.com/css2?family={spec}&text={urllib.parse.quote(part)}").decode())
            if len(urls) != 1:
                raise SystemExit(f"{family}: 고른 글자만 담긴 글꼴을 받지 못했다(조각 {len(urls)}개). CHUNK를 줄인다")
            cache.write_bytes(get(urls[0]))
        data, span = base64.b64encode(cache.read_bytes()).decode(), ",".join(f"U+{ord(c):x}" for c in part)
        faces.append(f"@font-face{{font-family:'{family}';font-weight:{weight};src:url(data:font/woff2;base64,{data}) format('woff2');unicode-range:{span}}}")
    for old in (SRC / "fonts").glob(name + "-*"):
        if old.name not in keep:
            old.unlink()
    return "\n".join(faces)


fonts = font("Do Hyeon", "Do+Hyeon", 400) + "\n" + font("Gaegu", "Gaegu:wght@700", 700)
html = page.replace("/*FONTS*/", fonts).replace("/*SCRIPTS*/", code)
# 샌드위치는 따로 만든 파일이다(sandwich/src/build.py). 그것만 바뀌어도 새 판이 되게 번호를 섞는다
sand = re.search(r'data-v="(\w+)"', (OUT / "sandwich/index.html").read_text())[1]
version = hashlib.sha1((html + sand).encode()).hexdigest()[:10]
# 첫 화면에 적는 판 날짜. 내용이 그대로면 다시 만들어도 날짜를 바꾸지 않는다
old = re.search(r'data-v="(\w+)">(.+?) 판<', (OUT / "index.html").read_text()) if (OUT / "index.html").exists() else None
now = datetime.datetime.now()
stamp = old[2] if old and old[1] == version else f"{now.month}월 {now.day}일 {now.hour}시 {now.minute}분"
html = html.replace("__VERSION__", version, 1).replace("__STAMP__", stamp, 1)
(OUT / "index.html").write_text(html)
(OUT / "sw.js").write_text((SRC / "sw.js").read_text().replace("__VERSION__", version).replace("__SAND__", sand))
print(f"index.html {len(html.encode()) / 1024:.0f}KB, 판 {version}, {stamp}")
