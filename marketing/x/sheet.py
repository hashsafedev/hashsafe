from PIL import Image, ImageDraw, ImageFont
import glob, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
W = 760
try:
    FT = ImageFont.truetype("arial.ttf", 16)
except Exception:
    FT = None


def grid(fs, ims, out, cols=2, tw=W):
    hs = [int(i.height * tw / i.width) for i in ims]
    rows = (len(ims) + cols - 1) // cols
    H = sum(max(hs[r * cols:(r + 1) * cols]) + 30 for r in range(rows))
    S = Image.new("RGB", (cols * tw + (cols + 1) * 10, H + 10), (30, 30, 30))
    d = ImageDraw.Draw(S)
    y = 5
    for r in range(rows):
        for c in range(cols):
            k = r * cols + c
            if k < len(ims):
                S.paste(ims[k].resize((tw, hs[k])), (10 + c * (tw + 10), y))
                d.text((12 + c * (tw + 10), y + hs[k] + 5), os.path.basename(fs[k]), fill=(170, 170, 170), font=FT)
        y += max(hs[r * cols:(r + 1) * cols]) + 30
    S.save(out)
    print(out, S.size)


bf = sorted(glob.glob("picks/banner-*.png"))
cf = sorted(glob.glob("picks/article-cover-*.png"))
grid(bf + cf, [Image.open(f).convert("RGB") for f in bf + cf], "sheet-banners-covers.png")

# banners mocked under the round pfp (x shows it over the bottom-left of the banner)
pfp = Image.open("src/pfp.png").convert("RGB").resize((170, 170))
m = Image.new("L", (170, 170), 0)
ImageDraw.Draw(m).ellipse((0, 0, 169, 169), fill=255)
mocks = []
for f in bf:
    b = Image.open(f).convert("RGB")
    S = Image.new("RGB", (1500, 640), (0, 0, 0))
    S.paste(b, (0, 0))
    ring = Image.new("RGB", (182, 182), (60, 60, 60))
    ImageDraw.Draw(ring).ellipse((0, 0, 181, 181), fill=(60, 60, 60))
    S.paste(ring, (34, 500 - 91 - 0), m.resize((182, 182)).point(lambda v: 255 if v else 0))
    S.paste(pfp, (40, 500 - 85), m)
    mocks.append(S)
grid(bf, mocks, "sheet-banners-under-pfp.png")

gf = sorted(glob.glob("posts/gif-*.png"))
grid(gf, [Image.open(f).convert("RGB") for f in gf], "sheet-gifs.png", cols=2)
