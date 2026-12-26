"""src/의 조각과 글꼴을 합쳐 ../index.html 한 파일로 만든다.  실행: python3 -I build.py
글꼴은 화면에 쓰는 글자만 구글 글꼴(OFL)에서 받아 심는다. 글자가 바뀌지 않으면 받아 둔 것을 쓴다."""
import base64, hashlib, pathlib, re, urllib.parse, urllib.request

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC.parent
UA = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"}

page = (SRC / "page.html").read_text()
code = "\n".join((SRC / f).read_text() for f in ("core.js", "run.js", "fly.js", "puzzle.js", "brick.js"))
code = code.replace("\nmenu();\n", "\n", 1) + "\nmenu();\nif (location.hash === '#puzzle') album();\n"   # 첫 화면은 모두 읽은 뒤에
chars = "".join(sorted(set(re.sub(r"[^가-힣]", "", page + code)) | set(map(chr, range(32, 127))) | set("♥♡×")))


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30).read()


def font(family, spec, weight):
    key = hashlib.sha1((spec + chars).encode()).hexdigest()[:10]
    cache = SRC / "fonts" / f"{family.replace(' ', '')}-{key}.woff2"
    if not cache.exists():
        cache.parent.mkdir(exist_ok=True)
        sheet = get(f"https://fonts.googleapis.com/css2?family={spec}&text={urllib.parse.quote(chars)}").decode()
        for old in cache.parent.glob(family.replace(" ", "") + "-*"):
            old.unlink()
        cache.write_bytes(get(re.search(r"url\((https://[^)]+)\)", sheet)[1]))
    data = base64.b64encode(cache.read_bytes()).decode()
    return f"@font-face{{font-family:'{family}';font-weight:{weight};src:url(data:font/woff2;base64,{data}) format('woff2')}}"


fonts = font("Do Hyeon", "Do+Hyeon", 400) + "\n" + font("Gaegu", "Gaegu:wght@700", 700)
html = page.replace("/*FONTS*/", fonts).replace("/*SCRIPTS*/", code)
(OUT / "index.html").write_text(html)
version = hashlib.sha1(html.encode()).hexdigest()[:10]
(OUT / "sw.js").write_text((SRC / "sw.js").read_text().replace("__VERSION__", version))
print(f"index.html {len(html.encode()) / 1024:.0f}KB, 판 {version}")
