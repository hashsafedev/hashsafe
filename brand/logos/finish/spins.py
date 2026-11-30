# hashsafe: 8 finished spins of the chain-door mark (12 bars = 6 hash chains, each cut at its own depth).
# bars are html divs so frosted glass can use a real backdrop-filter over the ground behind it.
import asyncio, base64, pathlib, random, re
from playwright.async_api import async_playwright
HERE = pathlib.Path(__file__).parent
FONT = base64.b64encode((HERE / "JetBrainsMono-400.woff2").read_bytes()).decode()
D = (HERE / "../r1-1-chain-door.svg").read_text()
BARS = [tuple(map(float, m)) for m in re.findall(r"M([\d.]+) ([\d.]+)h([\d.]+)v([\d.]+)", D)]  # x, y, w, h in a 100 box
S, DY = 10.24, -1.0  # 100 -> 1024, nudge up so the group sits on the optical centre
random.seed(11)
def hexrows(rows=40, cols=60): return "<br>".join("".join(random.choice("0123456789abcdef") for _ in range(cols)) for _ in range(rows))
def rain():
    out = ""
    for c in range(20):
        n = random.randint(12, 30); top = random.randint(-500, 400); op = random.uniform(.05, .28)
        out += f'<span style="opacity:{op:.2f};transform:translateY({top}px)">{"".join(random.choice("0123456789abcdef") for _ in range(n))}</span>'
    return f'<div class="rain">{out}</div>'
def bars(cls, style=lambda i: ""):
    return "".join(f'<b class="{cls}" style="left:{x*S:.1f}px;top:{(y+DY)*S:.1f}px;width:{w*S:.1f}px;height:{h*S:.1f}px;{style(i)}"></b>' for i, (x, y, w, h) in enumerate(BARS))
CSS = f'''@font-face{{font-family:jb;src:url(data:font/woff2;base64,{FONT})}}
*{{margin:0;box-sizing:border-box}} body{{background:transparent}}
.pf{{position:relative;width:1024px;height:1024px;overflow:hidden;isolation:isolate}}
.l{{position:absolute;inset:0}}
.hex{{position:absolute;inset:-10px;font:400 24px/27px jb;letter-spacing:2px;color:#fff;white-space:nowrap;overflow:hidden;
 -webkit-mask:radial-gradient(circle at 50% 50%,#000 0,rgba(0,0,0,.6) 45%,transparent 80%)}}
.rain{{position:absolute;inset:0;display:flex;justify-content:space-between;padding:0 20px;font:600 24px/26px jb;color:#fff}}
.rain span{{writing-mode:vertical-rl;text-orientation:upright}}
.grain{{position:absolute;inset:0;opacity:.16;mix-blend-mode:overlay;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='300' height='300' filter='url(%23n)'/%3E%3C/svg%3E")}}
b{{position:absolute;display:block}}
/* frosted glass: blur what's behind, light fill, bright top-left edge, soft inner shade */
.glass{{background:linear-gradient(160deg,rgba(255,255,255,.72),rgba(255,255,255,.30) 50%,rgba(255,255,255,.46));
 backdrop-filter:blur(22px) saturate(1.2);-webkit-backdrop-filter:blur(22px) saturate(1.2);
 box-shadow:inset 3px 3px 0 #fff,inset -2px -2px 0 rgba(255,255,255,.5),inset 0 -22px 34px rgba(0,0,0,.14),0 0 34px rgba(255,255,255,.16),0 24px 50px rgba(0,0,0,.55)}}
.smoke{{background:linear-gradient(160deg,rgba(10,10,10,.92),rgba(0,0,0,.72));backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);
 box-shadow:inset 1.5px 1.5px 0 rgba(255,255,255,.9),inset -1px -1px 0 rgba(255,255,255,.25),0 20px 40px rgba(0,0,0,.35)}}
.chrome{{background:linear-gradient(135deg,#fff 0,#e4e4e4 26%,#9a9a9a 44%,#2b2b2b 50%,#5c5c5c 56%,#d2d2d2 74%,#8c8c8c 88%,#f4f4f4 100%);
 background-size:1024px 1024px;background-attachment:fixed;box-shadow:inset 1px 1px 0 rgba(255,255,255,.9),inset -1px -1px 0 rgba(0,0,0,.5),0 18px 36px rgba(0,0,0,.6)}}
.solid{{background:linear-gradient(180deg,#fff,#dcdcdc);box-shadow:inset 0 2px 0 #fff,inset 0 -3px 0 rgba(0,0,0,.12),0 20px 40px rgba(0,0,0,.6)}}
.mint{{background:linear-gradient(160deg,rgba(190,255,238,.75),rgba(151,252,228,.32) 50%,rgba(151,252,228,.5));backdrop-filter:blur(22px);-webkit-backdrop-filter:blur(22px);
 box-shadow:inset 1.5px 1.5px 0 rgba(220,255,245,.95),inset -1px -1px 0 rgba(151,252,228,.25),0 0 40px rgba(151,252,228,.25),0 24px 50px rgba(0,0,0,.5)}}
.sheen{{position:absolute;inset:0;background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.22) 44%,transparent 52%);mix-blend-mode:screen}}'''
# grounds: something bright behind the glass so the frost has light to bend
def ground(kind):
    if kind == "hexglow":
        return ('<div class="l" style="background:radial-gradient(circle at 50% 50%,#3c3c3c 0,#111 40%,#000 72%)"></div>'
                f'<div class="hex" style="opacity:.2">{hexrows()}</div>'
                '<div class="l" style="background:radial-gradient(circle at 50% 46%,rgba(255,255,255,.55) 0,rgba(255,255,255,.12) 24%,transparent 46%)"></div>')
    if kind == "streaks":
        return ('<div class="l" style="background:#050505"></div>'
                '<div class="l" style="background:linear-gradient(115deg,transparent 28%,rgba(255,255,255,.75) 38%,transparent 44%,transparent 54%,rgba(255,255,255,.45) 60%,transparent 66%)"></div>'
                '<div class="l" style="background:radial-gradient(circle at 50% 50%,transparent 30%,#000 80%)"></div>')
    if kind == "rain":
        return ('<div class="l" style="background:linear-gradient(180deg,#000,#141414 55%,#262626)"></div>' + rain() +
                '<div class="l" style="background:radial-gradient(circle at 50% 55%,rgba(255,255,255,.4) 0,transparent 42%)"></div>')
    if kind == "rings":
        r = "".join(f'<i style="position:absolute;left:50%;top:50%;width:{s}px;height:{s}px;margin:-{s//2}px;border:2px solid rgba(255,255,255,{.16-k*.02:.2f});transform:rotate(45deg)"></i>' for k, s in enumerate((460, 600, 740, 880, 1020, 1160)))
        return ('<div class="l" style="background:radial-gradient(circle at 50% 45%,#4a4a4a 0,#1a1a1a 45%,#040404 80%)"></div>' + r +
                '<div class="l" style="background:radial-gradient(circle at 50% 48%,rgba(255,255,255,.35) 0,transparent 40%)"></div>')
    if kind == "silver":
        return ('<div class="l" style="background:radial-gradient(circle at 50% 40%,#ffffff 0,#d9d9d9 45%,#9a9a9a 100%)"></div>'
                f'<div class="hex" style="opacity:.22;color:#000">{hexrows()}</div>')
    if kind == "mint":
        return ('<div class="l" style="background:radial-gradient(circle at 50% 50%,#0f2a25 0,#06110f 45%,#000 78%)"></div>'
                f'<div class="hex" style="opacity:.18;color:#97fce4">{hexrows()}</div>'
                '<div class="l" style="background:radial-gradient(circle at 50% 46%,rgba(151,252,228,.5) 0,rgba(151,252,228,.1) 26%,transparent 48%)"></div>')
SPINS = {
 "1-frost-hexglow": ("hexglow", bars("glass")),
 "2-frost-streaks": ("streaks", bars("glass") + '<div class="sheen"></div>'),
 "3-frost-rain": ("rain", bars("glass")),
 "4-chrome-rings": ("rings", bars("chrome")),
 "6-smoke-on-silver": ("silver", bars("smoke")),
 "7-solid-glow": ("rain", bars("solid")),
 "8-mint-glass": ("mint", bars("mint")),
}
# 5: top segment of each chain is glass, bottom segment solid white (the revealed part vs the hidden part)
SPINS["5-split-glass-solid"] = ("hexglow", "".join(f'<b class="{"glass" if i % 2 == 0 else "solid"}" style="left:{x*S:.1f}px;top:{(y+DY)*S:.1f}px;width:{w*S:.1f}px;height:{h*S:.1f}px"></b>' for i, (x, y, w, h) in enumerate(BARS)))
def page(k):
    g, m = SPINS[k]
    return f'<style>{CSS}</style><div class="pf">{ground(g)}{m}<div class="grain"></div></div>'
def uri(f): return "data:image/png;base64," + base64.b64encode(pathlib.Path(f).read_bytes()).decode()
async def main():
    out = HERE / "spins"; out.mkdir(exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--enable-gpu-rasterization"]); pg = await b.new_page(viewport={"width": 1024, "height": 1024})
        for k in SPINS:
            await pg.set_content(page(k)); await pg.wait_for_timeout(250)
            await pg.screenshot(path=str(out / f"{k}.png"))
        await b.close()
asyncio.run(main())
