# final renders: transparent glass mark (no ground), favicon set (glass mark on transparent; apple-touch on the pfp ground)
import asyncio, pathlib, re
from playwright.async_api import async_playwright
from PIL import Image
HERE = pathlib.Path(__file__).parent
D = (HERE / "mark.svg").read_text()
BARS = [tuple(map(float, m)) for m in re.findall(r"M([\d.]+) ([\d.]+)h([\d.]+)v([\d.]+)", D)]
def page(size, pad=0.0):
    s = size / (100 - 2 * pad * 100 / size) if pad else size / 100
    s = size / 72  # mark spans ~69.2 x 69.65 units -> fill the square
    ox, oy = -15.4 * s + (size - 69.2 * s) / 2, -16.35 * s + (size - 69.65 * s) / 2
    b = "".join(f'<b style="left:{ox+x*s:.2f}px;top:{oy+y*s:.2f}px;width:{w*s:.2f}px;height:{h*s:.2f}px"></b>' for x, y, w, h in BARS)
    e = max(1, size / 340)
    return f'''<style>*{{margin:0}}body{{background:transparent}}.f{{position:relative;width:{size}px;height:{size}px}}
b{{position:absolute;display:block;background:linear-gradient(160deg,#fff 0,#d8d8d8 38%,#8f8f8f 52%,#cfcfcf 70%,#f2f2f2 100%);
box-shadow:inset {e}px {e}px 0 #fff,inset -{e}px -{e}px 0 rgba(0,0,0,.25)}}
.sh{{position:absolute;inset:0;background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.55) 44%,transparent 52%);mix-blend-mode:screen}}</style><div class=f>{b}</div>'''
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(); pg = await br.new_page()
        for size, name in ((1024, "mark-glass-transparent.png"), (512, "icon-512.png"), (192, "icon-192.png"), (48, "favicon-48.png"), (32, "favicon-32.png"), (16, "favicon-16.png")):
            await pg.set_viewport_size({"width": size, "height": size}); await pg.set_content(page(size)); await pg.wait_for_timeout(100)
            await pg.screenshot(path=str(HERE / name), omit_background=True)
        await br.close()
    Image.open(HERE / "favicon-48.png").save(HERE / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
    Image.open(HERE / "pfp.png").convert("RGB").resize((180, 180), Image.LANCZOS).save(HERE / "apple-touch-icon.png")
asyncio.run(main())
