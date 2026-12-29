"""src/를 합쳐 ../index.html과 ../sw.js를 만든다.  실행: python3 -I build.py  (글자가 바뀌면 인터넷이 필요하다)"""
import base64, hashlib, pathlib, re, urllib.parse, urllib.request
SRC = pathlib.Path(__file__).resolve().parent; OUT = SRC.parent
UA = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"}
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=30).read()
page = (SRC / "page.html").read_text(); code = "\n".join((SRC / f).read_text() for f in ("art.js", "stages.js", "scene.js", "game.js"))
chars = "".join(sorted(set(re.findall(r"[가-힣]", page + code)) | set(map(chr, range(32, 127))) | set("★☆×")))
faces = []
for i in range(0, len(chars), 500):   # 한 번에 800자를 넘기면 구글이 엉뚱한 조각을 준다
    part = chars[i:i + 500]; f = SRC / "fonts" / (hashlib.sha1(part.encode()).hexdigest()[:10] + ".woff2")
    if not f.exists():
        f.parent.mkdir(exist_ok=True)
        urls = re.findall(r"url\((https://[^)]+)\)", get("https://fonts.googleapis.com/css2?family=Jua&text=" + urllib.parse.quote(part)).decode())
        if len(urls) != 1: raise SystemExit(f"글꼴 조각이 {len(urls)}개다")
        f.write_bytes(get(urls[0]))
    faces.append((f, ",".join(f"U+{ord(c):x}" for c in part)))
for old in (SRC / "fonts").glob("*"):
    if old not in [f for f, _ in faces]: old.unlink()
css = "\n".join(f"@font-face{{font-family:Jua;src:url(data:font/woff2;base64,{base64.b64encode(f.read_bytes()).decode()}) format('woff2');unicode-range:{u}}}" for f, u in faces)
html = page.replace("/*FONTS*/", css).replace("/*SCRIPTS*/", code); v = hashlib.sha1(html.encode()).hexdigest()[:10]
(OUT / "index.html").write_text(html.replace("__VERSION__", v, 1)); (OUT / "sw.js").write_text((SRC / "sw.js").read_text().replace("__VERSION__", v))
print(f"index.html {len(html.encode()) / 1024:.0f}KB, 판 {v}")
