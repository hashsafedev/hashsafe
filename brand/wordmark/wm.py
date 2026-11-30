# hashsafe wordmark: lastkey's system (straight strokes + 45-degree cuts, no curve) with new glyphs h and f,
# plus a "cut" version where each vertical breaks once at its own depth, like the chain-door mark.
import asyncio, base64, pathlib
from playwright.async_api import async_playwright
HERE = pathlib.Path(__file__).parent
C = 12
G = {
 "h": (40, [[(0,-92),(0,0)], [(0,-48),(C,-60),(40-C,-60),(40,-48),(40,0)]]),
 "a": (40, [[(40,-60),(40,0)], [(40,-60),(C,-60),(0,-60+C),(0,-C),(C,0),(40,0)]]),
 "s": (40, [[(40,-60),(C-2,-60),(0,-50),(0,-38),(8,-30),(32,-30),(40,-22),(40,-10),(30,0),(0,0)]]),
 "f": (32, [[(34,-92),(22,-92),(10,-80),(10,0)], [(0,-60),(32,-60)]]),
 "e": (40, [[(0,-30),(40,-30),(40,-60+C),(40-C,-60),(C,-60),(0,-60+C),(0,-C),(C,0),(38,0)]]),
}
CUTS = [-70, -22, -40, -14, -50, -30, -44, -18]  # one gap per letter, on its main vertical, at its own height
def word(text="hashsafe", sw=6, track=24, cut=False):
    x = 0; paths = []; gaps = []
    for i, ch in enumerate(text):
        adv, lines = G[ch]
        for ln in lines:
            paths.append(" ".join(("M" if j == 0 else "L") + f"{px+x:.1f} {py:.1f}" for j, (px, py) in enumerate(ln)))
        if cut:
            vx = {"h": 0, "a": 40, "s": None, "f": 10, "e": 0}[ch]
            if vx is not None:
                y = CUTS[i] if ch in "hf" else max(CUTS[i], -48)
                gaps.append((x + vx - sw, y - 3, sw * 2, 6))
        x += adv + track
    w = x - track; pad = sw
    return f"{-pad} {-92-pad} {w+2*pad} {92+2*pad}", paths, gaps
def svg(vb, paths, gaps, sw, color, uid, chrome=False):
    defs = ""; stroke = color
    if chrome:
        defs += f'''<linearGradient id="{uid}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".42" stop-color="#d9d9d9"/><stop offset=".5" stop-color="#3a3a3a"/><stop offset=".58" stop-color="#7a7a7a"/><stop offset=".85" stop-color="#e8e8e8"/><stop offset="1" stop-color="#9a9a9a"/></linearGradient>'''
        stroke = f"url(#{uid}g)"
    mask = ""
    if gaps:
        defs += f'<mask id="{uid}m" maskUnits="userSpaceOnUse" x="-50" y="-150" width="2000" height="300"><rect x="-50" y="-150" width="2000" height="300" fill="#fff"/>' + "".join(f'<rect x="{a:.1f}" y="{b:.1f}" width="{c:.1f}" height="{d:.1f}" fill="#000"/>' for a, b, c, d in gaps) + "</mask>"
        mask = f' mask="url(#{uid}m)"'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}"><defs>{defs}</defs><path{mask} d="{" ".join(paths)}" fill="none" stroke="{stroke}" stroke-width="{sw}" stroke-linecap="square" stroke-linejoin="miter" stroke-miterlimit="4"/></svg>'
V = {"1-light": dict(sw=6, track=24), "2-regular": dict(sw=9, track=24), "3-light-cut": dict(sw=6, track=24, cut=True), "4-hairline-wide": dict(sw=3, track=40)}
async def main():
    mark = base64.b64encode((HERE / "../logos/finish/spins/2-frost-streaks.png").read_bytes()).decode()
    rows = ""
    for name, v in V.items():
        vb, paths, gaps = word(sw=v["sw"], track=v["track"], cut=v.get("cut", False))
        flat = svg(vb, paths, gaps, v["sw"], "#fff", "f" + name[0]); ink = svg(vb, paths, gaps, v["sw"], "#000", "i" + name[0]); ch = svg(vb, paths, gaps, v["sw"], "#fff", "c" + name[0], True)
        for suf, s in (("", flat), ("-ink", ink), ("-chrome", ch)): (HERE / f"wm-{name}{suf}.svg").write_text(s)
        lock = f'<div class=lock><img src="data:image/png;base64,{mark}"><div class=lk>{flat}</div></div>'
        rows += f'<div class=r><div class="cell blk">{ch}</div><div class="cell blk">{lock}</div><div class="cell wht sm">{ink}</div><p>{name[0]} · {name}</p></div>'
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 1800, "height": 900})
        await pg.set_content(f'''<style>body{{margin:0;background:#151515;padding:20px;font:15px monospace;color:#aaa}}
.r{{display:grid;grid-template-columns:700px 700px 340px;gap:14px;align-items:center;margin-bottom:14px}}
.cell{{height:170px;display:grid;place-items:center;padding:34px;overflow:hidden}}.sm{{padding:58px 30px}}.blk{{background:radial-gradient(circle at 50% 40%,#2a2a2a,#000 70%)}}.wht{{background:#fff}}
svg{{width:100%;height:100%}}.lock{{display:flex;align-items:center;gap:22px;height:100%}}.lock img{{height:110px;border-radius:50%}}.lk{{height:64px}}.lk svg{{width:auto;height:100%}}p{{grid-column:span 3;margin:0}}</style>{rows}''')
        await pg.screenshot(path=str(HERE / "wordmark-r1.png"), full_page=True); await b.close()
asyncio.run(main())
