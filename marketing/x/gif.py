# html card -> animated gif. the page exposes window.frame(p) for p in [0,1) and draws that moment
# deterministically; we screenshot every frame and let ffmpeg build one shared palette.
# usage: python gif.py src/gif-chains.html posts/gif-chains.gif [--fps 15] [--secs 4] [--w 1200 --h 675]
import argparse, asyncio, pathlib, shutil, subprocess, tempfile
from playwright.async_api import async_playwright

ap = argparse.ArgumentParser()
ap.add_argument("html"); ap.add_argument("out")
ap.add_argument("--fps", type=int, default=15); ap.add_argument("--secs", type=float, default=4)
ap.add_argument("--w", type=int, default=1200); ap.add_argument("--h", type=int, default=675)
ap.add_argument("--scale", type=int, default=0, help="output width (0 = same as --w)")
a = ap.parse_args()


async def frames(tmp):
    n = int(a.fps * a.secs)
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--disable-lcd-text","--font-render-hinting=none"])
        pg = await b.new_page(viewport={"width": a.w, "height": a.h})
        await pg.goto(pathlib.Path(a.html).resolve().as_uri())
        await pg.wait_for_timeout(600)
        for i in range(n):
            await pg.evaluate(f"window.frame({i / n})")
            await pg.screenshot(path=str(tmp / f"f{i:04d}.png"))
        await b.close()
    return n


def main():
    tmp = pathlib.Path(tempfile.mkdtemp())
    n = asyncio.run(frames(tmp))
    w = a.scale or a.w
    vf = f"scale={w}:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=96:stats_mode=full[p];[s1][p]paletteuse=dither=bayer:bayer_scale=4"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(a.fps), "-i", str(tmp / "f%04d.png"),
                    "-vf", vf, "-loop", "0", a.out], check=True)
    shutil.rmtree(tmp)
    print(a.out, n, "frames", round(pathlib.Path(a.out).stat().st_size / 1e6, 2), "MB")


main()
