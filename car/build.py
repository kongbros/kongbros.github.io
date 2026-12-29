"""car/의 소스를 합쳐 ../line/, ../mafia/ 와 보드게임방(car/)의 index.html·sw.js를 만든다.  실행: python3 -I car/build.py [line|mafia|hub]  (쓰는 글자가 바뀌면 인터넷이 필요하다)"""
import base64, hashlib, pathlib, re, sys, urllib.parse, urllib.request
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
            f.write_bytes(get(urls[0]))
        css.append(f"@font-face{{font-family:'{family}';src:url(data:font/woff2;base64,{base64.b64encode(f.read_bytes()).decode()}) format('woff2');unicode-range:{','.join(f'U+{ord(c):x}' for c in part)}}}")
    return "\n".join(css)

for name, families, out in (("line", ["Yeon Sung"], ROOT / "line"), ("mafia", ["Black Han Sans"], ROOT / "mafia"), ("hub", ["Black Han Sans", "Yeon Sung"], SRC)):
    if sys.argv[1:] and name not in sys.argv[1:]: continue
    page = (SRC / name / "page.html").read_text(); code = "" if name == "hub" else "\n".join(f.read_text() for f in (SRC / name / "data.js", SRC / "common.js", SRC / name / "game.js"))
    text = "".join(re.findall(r"<h[12]>(.*?)</h[12]>", page)) if name == "hub" else page + code   # 보드게임방은 제목 글자만 심는다
    html = page.replace("/*FONTS*/", "\n".join(fonts(f, text) for f in families)).replace("/*SCRIPTS*/", code)
    sw = (SRC / "sw.tpl.js").read_text().replace("__NAME__", name); v = hashlib.sha1((html + sw).encode()).hexdigest()[:10]
    out.mkdir(exist_ok=True); (out / "index.html").write_text(html.replace("__VERSION__", v, 1)); (out / "sw.js").write_text(sw.replace("__VERSION__", v))
    print(f"{out.name}/index.html {len(html.encode()) / 1024:.0f}KB, 판 {v}")
if not sys.argv[1:]:   # 모두 지었을 때만 안 쓰는 글꼴을 치운다
  for old in (SRC / "fonts").glob("*"):
      if old not in used: old.unlink()
