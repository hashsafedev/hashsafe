# hashsafe x banners (1500x500) and article covers (1500x600) as html cards -> png.
import asyncio, random
from playwright.async_api import async_playwright
from common import *

R = random.Random(11)
CSS = FONTS + """body{background:#000;color:#fff;font-family:S}
.c{position:relative;overflow:hidden;background:radial-gradient(ellipse at 70% 40%,#1d1d1d,#000 65%)}
.grain{position:absolute;inset:0;opacity:.14;mix-blend-mode:overlay;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='300' height='300' filter='url(%23n)'/%3E%3C/svg%3E");pointer-events:none}
.hex{position:absolute;inset:0;font:500 18px/22px M;letter-spacing:3px;opacity:.13;white-space:nowrap;overflow:hidden}
.h1{font-weight:900;letter-spacing:-.045em;line-height:1}
.ol{color:transparent;-webkit-text-stroke:2px #fff}
.k{font:500 22px/1 M;color:#a5a5a5;letter-spacing:.02em}
.sub{font:500 28px/1.3 S;color:#bdbdbd}
.chains{position:absolute;inset:0}.chains span{position:absolute;top:0;writing-mode:vertical-rl;text-orientation:upright;font:500 16px/18px M;color:#fff;letter-spacing:4px}
.wm{position:absolute}.wm svg{width:100%;height:auto;display:block}
.abs{position:absolute}"""


def hx(rows, cols):
    return hexrows(rows, cols, R)


def chains(n, w, h, keep_bl=False, lo=.2, hi=1.0):
    out = ""
    for i in range(n):
        x = 30 + i * (w - 60) / (n - 1)
        depth = R.uniform(lo, hi) * h
        if keep_bl and x < 430:
            depth = min(depth, 200)
        s = "".join(R.choice(HEXC) for _ in range(int(depth // 22)))
        out += f'<span style="left:{x:.0f}px;opacity:{R.uniform(.25, .9):.2f}">{s}</span>'
    return out


def curve(w=300, h=150):
    c = (f'<path d="M10 {h-10} C {w*.28} {h-10}, {w*.32} 12, {w/2} 12 S {w*.72} {h-10}, {w-10} {h-10}" fill="none" stroke="#fff" stroke-width="4" stroke-opacity=".5"/>'
         f'<path d="M{w/2+8} 0 L{w/2-10} {h*.35} L{w/2+18} {h*.55} L{w/2-6} {h*.8} L{w/2+10} {h}" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="6 6"/>')
    return f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}">{c}</svg>'


def lattice(w=300, h=150):
    d = ""
    cx = w / 2
    for i in range(9):
        for j in range(4):
            x, y = 22 + i * (w - 44) / 8, 18 + j * 38
            dx, dy = x - cx, y - 75
            dist = max((dx * dx + dy * dy) ** .5, 1)
            k = max(0, 1 - dist / 110) * 22
            x += dx / dist * k
            y += dy / dist * k
            d += f'<circle cx="{x:.0f}" cy="{y:.0f}" r="5" fill="#fff" fill-opacity=".7"/>'
    d += f'<path d="M{cx} 0 L{cx-12} 40 L{cx+12} 70 L{cx-10} 105 L{cx+6} 150" fill="none" stroke="#fff" stroke-width="3"/>'
    return f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}">{d}</svg>'


def stand(n=11, h=130):
    s = ""
    for i in range(n):
        d = R.randint(5, 9)
        s += (f'<span style="font:500 17px/19px M;writing-mode:vertical-rl;text-orientation:upright;letter-spacing:3px;color:#fff;'
              f'opacity:{R.uniform(.55, 1):.2f}">{"".join(R.choice(HEXC) for _ in range(d))}</span>')
    return f'<div style="display:flex;gap:14px;justify-content:center;align-items:flex-start;height:{h}px;overflow:hidden">{s}</div>'


PK = "04 " + " ".join("".join(R.choice(HEXC) for _ in range(4)) for _ in range(8))

B = {
    "banner-1-headline": f"""<div class="hex" style="left:620px;-webkit-mask:linear-gradient(270deg,#000,transparent 85%)">{hx(24, 70)}</div>
<div class="abs" style="right:80px;top:100px;text-align:right"><p class="h1" style="font-size:96px">RSA today.</p><p class="h1 ol" style="font-size:96px;margin-top:8px">Curve keys next?</p><p class="sub" style="margin-top:30px">Put your HYPE behind hashes.</p></div>""",
    "banner-2-three-locks": """<div class="abs" style="left:520px;right:90px;top:30px;display:grid;grid-template-rows:repeat(3,146px)">
<div style="display:flex;justify-content:space-between;align-items:center"><p class="k">Broken by quantum math</p><p class="h1 ol" style="font-size:104px;-webkit-text-stroke:2px #5a5a5a">Curves.</p></div>
<div style="display:flex;justify-content:space-between;align-items:center"><p class="k">Hit this week</p><p class="h1 ol" style="font-size:104px;-webkit-text-stroke:2px #909090">Lattices.</p></div>
<div style="display:flex;justify-content:space-between;align-items:center"><p class="k" style="color:#fff">Still standing</p><p class="h1" style="font-size:104px">Hashes.</p></div></div>""",
    "banner-3-chains": f"""<div class="chains">{chains(46, 1500, 500, keep_bl=True, lo=.12, hi=.5)}</div>
<div class="abs" style="right:70px;bottom:62px;text-align:right"><p class="k">Winternitz one-time key · Keccak-256</p><p class="h1" style="font-size:78px;margin-top:16px">A key made of hashes.</p></div>""",
    "banner-4-split": """<div class="abs" style="left:440px;top:70px;width:340px"><p class="k">Your wallet today</p><p class="h1" style="font-size:50px;margin-top:18px;white-space:nowrap">One curve key.</p></div>
<div class="abs" style="left:790px;top:0;right:0;bottom:0;background:#f2f2f2"></div>
<div class="abs" style="left:860px;top:70px;width:600px;color:#000"><p class="k" style="color:#555">A Hashsafe vault</p><p class="h1" style="font-size:78px;margin-top:18px">Only hashes.</p><p class="h1" style="font-size:60px;margin-top:10px;color:#6a6a6a">No curve to break.</p></div>""",
    "banner-5-wordmark": f"""<div class="hex" style="left:500px;-webkit-mask:radial-gradient(ellipse at 70% 45%,#000,transparent 60%)">{hx(24, 70)}</div>
<div class="wm" style="right:90px;top:90px;width:820px">{WM}</div><p class="k abs" style="right:96px;top:300px;font-size:30px">A vault for your HYPE with no curve key</p>""",
}
C = {
    "article-cover-1-title": f"""<div class="hex" style="-webkit-mask:radial-gradient(ellipse at 50% 50%,transparent 38%,#000 80%)">{hx(30, 80)}</div>
<div class="abs" style="inset:0;display:grid;place-content:center;text-align:center"><p class="k">If it's true</p><p class="h1" style="font-size:84px;margin-top:20px">Rumors say AI cracked RSA.</p><p class="h1 ol" style="font-size:84px;margin-top:6px">Here's a safe made of hashes.</p></div>""",
    "article-cover-2-three-locks": f"""<div class="abs" style="inset:0;display:grid;grid-template-columns:repeat(3,1fr);align-content:center;padding:0 190px">
<div style="text-align:center;padding:0 10px">{curve(330, 150)}<p class="h1" style="font-size:54px;margin-top:20px">Curves</p><p class="k" style="margin-top:12px">Quantum breaks them</p></div>
<div style="text-align:center;padding:0 10px;border-left:1px solid #2c2c2c;border-right:1px solid #2c2c2c">{lattice(330, 150)}<p class="h1" style="font-size:54px;margin-top:20px">Lattices</p><p class="k" style="margin-top:12px">Took a hit</p></div>
<div style="text-align:center;padding:0 10px">{stand(11, 150)}<p class="h1" style="font-size:54px;margin-top:20px">Hashes</p><p class="k" style="margin-top:12px;color:#fff">Still standing</p></div></div>""",
    "article-cover-3-versus": f"""<svg class="abs" style="left:0;top:0" width="750" height="600"><ellipse cx="300" cy="420" rx="520" ry="300" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="2"/><ellipse cx="300" cy="420" rx="420" ry="230" fill="none" stroke="#fff" stroke-opacity=".08" stroke-width="2"/></svg><div class="hex" style="left:750px;-webkit-mask:linear-gradient(90deg,transparent,#000 40%)">{hx(30, 40)}</div>
<div class="abs" style="inset:0;display:grid;grid-template-columns:auto auto;justify-content:center;align-content:center">
<div style="padding:0 50px 0 0;border-right:1px solid #333"><p class="k">Your wallet today</p><p class="h1" style="font-size:60px;margin-top:18px">One curve key.</p><p class="sub" style="margin-top:18px;line-height:1.35">Work it backwards and the wallet opens.</p></div>
<div style="padding:0 0 0 50px"><p class="k">A Hashsafe vault</p><p class="h1" style="font-size:60px;margin-top:18px">Only hashes.</p><p class="sub" style="margin-top:18px;line-height:1.35">No curve to work backwards.</p></div></div>""",
    "article-cover-4-chains": f"""<div class="chains" style="-webkit-mask:linear-gradient(180deg,#000 35%,transparent 75%)">{chains(54, 1500, 600, lo=.08, hi=.4)}</div>
<div class="abs" style="inset:0;display:grid;place-content:center;text-align:center;padding-top:30px"><p class="h1" style="font-size:80px">Your HYPE, behind hashes.</p><p class="k" style="margin-top:22px">30 hash chains. One signature. No curve.</p></div>""",
    "article-cover-5-exposed": f"""<div class="abs" style="inset:0;display:grid;place-content:center;justify-items:center;text-align:center">
<div style="border:2px solid #fff;border-radius:6px;padding:18px 26px;text-align:left;background:#0a0a0a"><p class="k">Public key · on chain after your first send</p><p style="font:500 24px/1 M;margin-top:14px;letter-spacing:.02em">{PK}</p></div>
<p class="h1" style="font-size:76px;margin-top:34px">One send, and it's public.</p><p class="sub" style="margin-top:16px">A vault made of hashes has no curve key to read.</p></div>""",
}


async def main():
    out = HERE / "picks"
    out.mkdir(exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--disable-lcd-text", "--font-render-hinting=none"])
        for group, (w, h) in ((B, (1500, 500)), (C, (1500, 600))):
            pg = await b.new_page(viewport={"width": w, "height": h})
            for name, body in group.items():
                f = HERE / "src" / f"{name}.html"
                f.write_text(f'<!doctype html><meta charset=utf-8><style>{CSS}</style><div class="c" style="width:{w}px;height:{h}px">{body}<div class="grain"></div></div>', encoding="utf-8")
                await pg.goto(f.as_uri())
                await pg.wait_for_timeout(500)
                await pg.screenshot(path=str(out / f"{name}.png"))
                bad = await pg.evaluate("[...document.images].filter(i=>i.naturalWidth===0).length")
                boxes = await pg.evaluate("""[...document.querySelectorAll('p,.wm')].filter(e=>!e.closest('.hex')&&!e.closest('.chains')).map(e=>{let r;if(e.tagName=='P'){const g=document.createRange();g.selectNodeContents(e);r=g.getBoundingClientRect()}else r=e.getBoundingClientRect();return [Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom)]})""")
                if h == 600:
                    ok = all(q[0] >= 190 and q[2] <= 1310 and q[1] >= 130 and q[3] <= 470 for q in boxes)
                    cx = (min(q[0] for q in boxes) + max(q[2] for q in boxes)) / 2
                    cy = (min(q[1] for q in boxes) + max(q[3] for q in boxes)) / 2
                    print(name, "broken", bad, "safe", ok, "centre", cx, cy, boxes)
                else:
                    bl = [q for q in boxes if q[0] < 400 and q[3] > 250]
                    print(name, "broken", bad, "bl-clear", not bl, boxes)
            await pg.close()
        await b.close()

asyncio.run(main())
