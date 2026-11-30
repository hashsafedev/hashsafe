# animated post cards (1200x675) as html with a deterministic window.frame(p); each renders to posts/<name>.gif + a png still.
# usage: python gifs.py [name ...]
import pathlib, subprocess, sys, asyncio
from playwright.async_api import async_playwright
from common import FONTS

HERE = pathlib.Path(__file__).parent
SRC = HERE / "src"

BASE = "<!doctype html><meta charset=utf-8><style>" + FONTS + """
body{width:1200px;height:675px;overflow:hidden;background:radial-gradient(ellipse at 50% 42%,#1c1c1c,#000 64%);color:#fff;font-family:S;position:relative}
.k{font:500 22px/1 M;color:#9a9a9a;letter-spacing:.03em}
.h1{font-weight:900;letter-spacing:-.045em;line-height:1.02}
.ol{color:transparent;-webkit-text-stroke:2px #fff}
.sub{font:500 28px/1.3 S;color:#b0b0b0}
.abs{position:absolute}.c{left:0;right:0;text-align:center}
</style>"""
JS = """<script>
let s = 9; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
const cl = (x) => Math.min(Math.max(x, 0), 1), ease = (x) => 1 - Math.pow(1 - cl(x), 3), io = (x) => { x = cl(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const $ = (q) => document.querySelector(q);
const HX = '0123456789abcdef', hx = (n) => { let t = ''; for (let i = 0; i < n; i++) t += HX[Math.floor(rnd() * 16)]; return t; };
const fadeLoop = (p) => p > .9 ? 1 - (p - .9) / .1 : 1;
"""
CARDS = {}

# 1 how it works: four steps light up along one line
STEPS = [("1", "Make a key", "Built in your browser. It never leaves it."), ("2", "Save the file", "Load it back so the app knows you have it."),
         ("3", "Fund the vault", "Your wallet sends the HYPE in."), ("4", "Withdraw", "One signature sends it all to the address you name.")]
st = "".join(f'<div class="st" id="s{i}"><b>{n}</b><p class="h1" style="font-size:36px">{h}</p><p class="sub" style="font-size:22px;margin-top:12px;line-height:1.35">{d}</p></div>' for i, (n, h, d) in enumerate(STEPS))
CARDS["gif-how"] = (BASE + f"""<style>
.row{{position:absolute;left:70px;right:70px;top:190px;display:grid;grid-template-columns:repeat(4,1fr);gap:30px}}
.st b{{display:grid;place-items:center;width:56px;height:56px;border-radius:50%;border:2px solid #fff;font:500 24px M;margin-bottom:26px;background:#000}}
.line{{position:absolute;left:98px;right:300px;top:218px;height:2px;background:#333}}.line i{{display:block;height:100%;background:#fff;width:0}}
</style>
<p class="abs c k" style="top:84px">How Hashsafe works</p>
<div class="line"><i id="ln"></i></div><div class="row">{st}</div>
<div class="abs c" id="w" style="top:500px"><p class="h1" style="font-size:56px">Your wallet pays in.</p><p class="h1 ol" style="font-size:56px;margin-top:4px">Only the key takes out.</p></div>
""" + JS + """
window.frame = (p) => {
  const f = fadeLoop(p);
  $('#ln').style.width = (io(p / .5) * 100) + '%';
  [0, 1, 2, 3].forEach((i) => { const t = ease((p - .04 - i * .12) / .12); const e = $('#s' + i); e.style.opacity = (.15 + .85 * t) * f; e.style.transform = `translateY(${(1 - t) * 20}px)`; });
  const w = ease((p - .58) / .14); $('#w').style.opacity = w * f; $('#w').style.transform = `translateY(${(1 - w) * 24}px)`;
};
window.frame(0);</script>""", 7)

# 2 curves, lattices, hashes: three rows
CARDS["gif-rumor"] = (BASE + """<style>
.row{position:absolute;left:70px;right:70px;height:150px;border:2px solid transparent;border-radius:6px}
.row .n{position:absolute;left:30px;top:0;bottom:0;display:flex;align-items:center;font-weight:900;font-size:68px;letter-spacing:-.045em}
.row .v{position:absolute;left:400px;top:0;width:340px;height:146px;display:flex;align-items:center;justify-content:center}
.row .t{position:absolute;left:780px;right:20px;top:0;bottom:0;display:flex;align-items:center;font:500 26px/1.25 S;color:#c8c8c8}
</style>
<p class="abs c k" style="top:42px">Three kinds of locks guard crypto</p>
<div class="row" id="r0" style="top:90px"><div class="n">Curves</div><div class="v"><svg id="sv0" width="300" height="130" viewBox="0 0 300 130"><path id="cv" d="M10 120 C 85 120, 95 12, 150 12 S 215 120, 290 120" fill="none" stroke="#fff" stroke-width="4"/><path id="cr" d="M158 0 L140 45 L168 72 L146 105 L160 130" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="6 6"/></svg></div><div class="t">Quantum math breaks them.</div></div>
<div class="row" id="r1" style="top:262px"><div class="n">Lattices</div><div class="v"><svg id="sv1" width="300" height="130" viewBox="0 0 300 130"></svg></div><div class="t">A paper this week took a swing.</div></div>
<div class="row" id="r2" style="top:434px"><div class="n">Hashes</div><div class="v" id="v2" style="gap:12px;align-items:flex-start"></div><div class="t" style="color:#fff;font-weight:700">Still standing.</div></div>
""" + JS + """
const NS = 'http://www.w3.org/2000/svg', sv1 = $('#sv1'), dots = [];
for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { const c = document.createElementNS(NS, 'circle'); const x = 20 + i * 32.5, y = 15 + j * 33; c.setAttribute('r', 5); c.setAttribute('fill', '#fff'); sv1.appendChild(c); dots.push([c, x, y]); }
const lc = document.createElementNS(NS, 'path'); lc.setAttribute('d', 'M150 0 L138 34 L162 62 L142 92 L156 130'); lc.setAttribute('fill', 'none'); lc.setAttribute('stroke', '#fff'); lc.setAttribute('stroke-width', 3); sv1.appendChild(lc);
const LL = lc.getTotalLength();
const v2 = $('#v2'), cols = [];
for (let i = 0; i < 12; i++) { const sp = document.createElement('span'); sp.style.cssText = 'font:500 17px/19px M;writing-mode:vertical-rl;text-orientation:upright;letter-spacing:3px;color:#fff'; sp.dataset.t = hx(5); v2.appendChild(sp); cols.push([sp, .6 + rnd() * .4]); }
const cv = $('#cv'), cr = $('#cr'), L = cv.getTotalLength(), CR = cr.getTotalLength();
window.frame = (p) => {
  const f = fadeLoop(p);
  [0, 1, 2].forEach((i) => { const a = ease((p - .03 - i * .16) / .12); const e = $('#r' + i); e.style.opacity = a * f; e.style.transform = `translateX(${(1 - a) * -40}px)`; });
  const d = io((p - .05) / .2), k = ease((p - .24) / .1);
  cv.style.strokeDasharray = L; cv.style.strokeDashoffset = L * (1 - d); cv.style.opacity = 1 - k * .5;
  cr.style.strokeDasharray = `${CR * k} ${CR}`;
  const h = ease((p - .42) / .14);
  dots.forEach(([c, x, y]) => { const dx = x - 150, dy = y - 65, dist = Math.max(Math.hypot(dx, dy), 1), m = Math.max(0, 1 - dist / 105) * 20 * h; c.setAttribute('cx', x + dx / dist * m); c.setAttribute('cy', y + dy / dist * m); c.setAttribute('fill-opacity', 1 - .35 * h * Math.max(0, 1 - dist / 105)); });
  lc.style.strokeDasharray = `${LL * h} ${LL}`;
  cols.forEach(([sp, dep], i) => { const g = ease((p - .58 - i * .012) / .2); sp.textContent = sp.dataset.t.slice(0, Math.round(5 * dep * g)); });
  const box = ease((p - .78) / .08); $('#r2').style.borderColor = `rgba(255,255,255,${box})`;
};
window.frame(0);</script>""", 7)

# 3 exposed key: before / after the first send
CARDS["gif-exposed"] = (BASE + """<style>
.pn{position:absolute;top:84px;width:490px;height:300px;border:2px solid #333;border-radius:8px;padding:26px 28px;background:#0b0b0b}
.pn .k{display:block}.rw{margin-top:22px}.rw p.l{font:500 22px/1 M;color:#8a8a8a}.rw p.v{font:500 24px/1.2 M;margin-top:10px;word-break:break-all}
.bar{display:block;height:30px;margin-top:10px;background:#2a2a2a;border-radius:2px}
</style>
<div class="pn" style="left:70px" id="pa"><p class="k">Before your first send</p>
 <div class="rw"><p class="l">Address</p><p class="v">0x7a3c9f41e2b86d05</p></div>
 <div class="rw"><p class="l">Public key</p><span class="bar"></span></div></div>
<svg class="abs" style="left:571px;top:218px" width="58" height="30" viewBox="0 0 58 30"><path d="M2 15 H50 M38 4 L52 15 L38 26" fill="none" stroke="#fff" stroke-width="3"/></svg>
<div class="pn" style="left:640px;border-color:#fff" id="pb"><p class="k" style="color:#fff">After it</p>
 <div class="rw"><p class="l">Address</p><p class="v">0x7a3c9f41e2b86d05</p></div>
 <div class="rw"><p class="l">Public key</p><p class="v" id="pk" style="color:#fff"></p></div></div>
<div class="abs c" id="t" style="top:446px"><p class="h1" style="font-size:66px">Your public key goes on chain.</p><p class="sub" style="margin-top:18px">Quantum math works it backwards.</p></div>
""" + JS + """
const PK = '04' + hx(24), pk = $('#pk');
window.frame = (p) => {
  const f = fadeLoop(p), a = ease(p / .15), b = ease((p - .22) / .12), n = ease((p - .3) / .3), t = ease((p - .56) / .14);
  $('#pa').style.opacity = a * f; $('#pb').style.opacity = b * f; $('#pb').style.transform = `translateX(${(1 - b) * 30}px)`;
  pk.textContent = PK.slice(0, Math.round(PK.length * n));
  $('#t').style.opacity = t * f; $('#t').style.transform = `translateY(${(1 - t) * 24}px)`;
};
window.frame(0);</script>""", 6)

# 4 chains: 30 chains hash down to their depths
CARDS["gif-chains"] = (BASE + """<style>
.grid{position:absolute;left:50%;top:96px;transform:translateX(-50%);display:flex;gap:10px}
.col{display:flex;flex-direction:column;gap:4px}
.col b{display:block;width:24px;height:19px;font:500 15px/19px M;text-align:center;color:#2a2a2a}
.col b.on{color:#fff}.col b.tip{color:#000;background:#fff}
.h{position:absolute;left:0;right:0;top:400px;text-align:center}
.h p{font-weight:900;font-size:74px;letter-spacing:-.045em;line-height:1}
.h span{display:block;margin-top:18px;font:500 28px/1.2 S;color:#b0b0b0}
</style>
<p class="abs c k" style="top:50px">30 hash chains · Keccak-256</p>
<div class="grid" id="g"></div>
<div class="h" id="h"><p>A key made of hashes.</p><span>Each chain gives up one step to sign.</span></div>
""" + JS + """
const N = 30, D = 12, g = $('#g'), h = $('#h'), depth = [], cells = [];
for (let i = 0; i < N; i++) { const c = document.createElement('div'); c.className = 'col'; depth.push(2 + Math.floor(rnd() * (D - 2))); const col = [];
  for (let j = 0; j < D; j++) { const b = document.createElement('b'); b.textContent = HX[Math.floor(rnd() * 16)]; c.appendChild(b); col.push(b); } g.appendChild(c); cells.push(col); }
window.frame = (p) => {
  const fade = p > .88 ? 1 - (p - .88) / .12 : 1;
  for (let i = 0; i < N; i++) { const start = (i % 10) * .018 + Math.floor(i / 10) * .03; const k = Math.floor(ease((p - start) / .3) * depth[i]);
    cells[i].forEach((b, j) => { b.className = j < k ? 'on' : j === k && k < depth[i] && p > start ? 'tip' : ''; }); }
  g.style.opacity = fade; const t = ease((p - .45) / .15); h.style.opacity = t * fade; h.style.transform = `translateY(${(1 - t) * 30}px)`;
};
window.frame(0);</script>""", 6)

# 5 versus
CARDS["gif-versus"] = (BASE + """<style>.half{position:absolute;top:0;bottom:0;width:600px}.lab{position:absolute;left:0;right:0;bottom:100px;text-align:center}
#ch{position:absolute;left:150px;right:150px;top:110px;display:flex;justify-content:space-between}#ch span{writing-mode:vertical-rl;text-orientation:upright;font:500 18px/1 M;letter-spacing:6px;color:#fff}</style>
<div class="half" style="left:0;border-right:1px solid #2a2a2a">
  <svg class="abs" style="left:60px;top:90px" width="480" height="330" viewBox="0 0 480 330"><path id="cv" d="M20 300 C 120 300, 150 40, 240 40 S 360 300, 460 300" fill="none" stroke="#fff" stroke-width="4"/>
  <path id="cr" d="M250 20 L232 110 L262 160 L238 230 L258 320" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="6 6"/></svg>
  <div class="lab"><p class="k">Your wallet today</p><p class="h1" style="font-size:54px;margin-top:14px">One curve key.</p></div></div>
<div class="half" style="left:600px"><div id="ch"></div>
  <div class="lab"><p class="k">A Hashsafe vault</p><p class="h1" style="font-size:54px;margin-top:14px">Only hashes.</p></div></div>
""" + JS + """
const ch = $('#ch'); const cols = [];
for (let i = 0; i < 9; i++) { const sp = document.createElement('span'); sp.dataset.t = hx(11); ch.appendChild(sp); cols.push([sp, .35 + rnd() * .65]); }
const cv = $('#cv'), cr = $('#cr'), L = cv.getTotalLength(), C = cr.getTotalLength();
window.frame = (p) => {
  const f = fadeLoop(p), d = io(p / .3), k = ease((p - .36) / .16);
  cv.style.strokeDasharray = L; cv.style.strokeDashoffset = L * (1 - d); cv.style.opacity = f * (1 - k * .55);
  cr.style.strokeDasharray = `${C * k} ${C}`; cr.style.opacity = f;
  cols.forEach(([sp, dep], i) => { const g = ease((p - .1 - i * .025) / .35); sp.textContent = sp.dataset.t.slice(0, Math.round(11 * dep * g)); sp.style.opacity = f; });
};
window.frame(0);</script>""", 6)

# 6 dex paid
CARDS["gif-dex-paid"] = (BASE + """<style>
.med{position:absolute;left:50%;top:80px;width:330px;height:330px;margin-left:-165px;border-radius:50%;
 background:conic-gradient(from 210deg,#fff,#8a8a8a,#f2f2f2,#3a3a3a,#d9d9d9,#7a7a7a,#fff);padding:14px}
.med i{display:grid;place-items:center;width:100%;height:100%;border-radius:50%;background:radial-gradient(circle at 50% 38%,#2a2a2a,#050505 70%);overflow:hidden;position:relative}
.med img{width:52%}
.gl{position:absolute;inset:-20%;background:linear-gradient(105deg,transparent 40%,rgba(255,255,255,.35) 50%,transparent 60%)}
</style>
<div class="med" id="m"><i><img src="eagle-white.png" alt=""><span class="gl" id="g"></span></i></div>
<div class="abs c" id="t" style="top:456px"><p class="h1" style="font-size:92px">Dex paid.</p></div>
""" + JS + """
window.frame = (p) => {
  const f = fadeLoop(p), a = ease(p / .25), t = ease((p - .2) / .15);
  $('#m').style.transform = `scale(${.85 + .15 * a}) rotate(${(1 - a) * -25}deg)`; $('#m').style.opacity = a * f;
  $('#g').style.transform = `translateX(${(io((p - .35) / .3) * 2 - 1) * 70}%)`;
  $('#t').style.opacity = t * f; $('#t').style.transform = `translateY(${(1 - t) * 22}px)`;
};
window.frame(0);</script>""", 4)

# 7 dev supply locked
CARDS["gif-dev-locked"] = (BASE + """<style>#bg{position:absolute;inset:0;font:500 18px/24px M;color:#fff;opacity:.08;letter-spacing:3px;white-space:pre;overflow:hidden}</style>
<div id="bg"></div>
<svg id="lk" class="abs" style="left:50%;top:70px;margin-left:-130px" width="260" height="350" viewBox="0 0 260 350"><defs>
<linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#d6d6d6"/><stop offset=".5" stop-color="#3a3a3a"/><stop offset=".6" stop-color="#8a8a8a"/><stop offset=".9" stop-color="#efefef"/><stop offset="1" stop-color="#9a9a9a"/></linearGradient></defs>
<path id="sh" d="M70 170 V95 L130 35 L190 95 V170" fill="none" stroke="url(#cg)" stroke-width="26" stroke-linejoin="miter"/>
<rect x="20" y="160" width="220" height="180" fill="url(#cg)"/><rect x="117" y="215" width="26" height="70" fill="#111"/></svg>
<div class="abs c" id="t" style="top:470px"><p class="h1" style="font-size:88px">Dev supply locked.</p></div>
""" + JS + """
let tt = ''; for (let r = 0; r < 30; r++) { for (let c = 0; c < 90; c++) tt += HX[Math.floor(rnd() * 16)]; tt += '\\n'; } $('#bg').textContent = tt;
window.frame = (p) => {
  const f = fadeLoop(p), d = io((p - .08) / .22), t2 = ease((p - .32) / .14);
  $('#sh').setAttribute('transform', `translate(0 ${(1 - d) * -46})`); $('#lk').style.opacity = f;
  $('#t').style.opacity = t2 * f; $('#t').style.transform = `translateY(${(1 - t2) * 22}px)`;
};
window.frame(0);</script>""", 4)


async def still(name, at=.8):
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--disable-lcd-text", "--font-render-hinting=none"])
        pg = await b.new_page(viewport={"width": 1200, "height": 675})
        await pg.goto((SRC / f"{name}.html").resolve().as_uri())
        await pg.wait_for_timeout(500)
        await pg.evaluate(f"window.frame({at})")
        await pg.screenshot(path=str(HERE / "posts" / f"{name}.png"))
        bad = await pg.evaluate("[...document.images].filter(i=>i.naturalWidth===0).length")
        await b.close()
        return bad

# the rumor card is the RSA one again (owner, 2026-11-30: the rumor is the whole angle): the real Polymarket + Elon posts, then the line
CARDS["gif-rumor"] = ((SRC / "gif-rumor-rsa.html").read_text(encoding="utf-8"), 6)


def main(names):
    for name, (doc, secs) in CARDS.items():
        if names and name not in names:
            continue
        (SRC / f"{name}.html").write_text(doc, encoding="utf-8")
        subprocess.run([sys.executable, str(HERE / "gif.py"), str(SRC / f"{name}.html"), str(HERE / "posts" / f"{name}.gif"), "--secs", str(secs)], check=True)
        print(name, "broken images:", asyncio.run(still(name)))


if __name__ == "__main__":
    main(sys.argv[1:])
