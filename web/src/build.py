#!/usr/bin/env python3
"""build web/src -> web/site for hashsafe.
pages/<name>.html -> site/<name>/index.html (index -> site/index.html); partials via <!--@name-->.
assets are copied by allowlist. utf-8 everywhere (this runs on windows too)."""
import datetime, html, json, os, pathlib, re, shutil, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / "src", ROOT / "site"
U8 = {"encoding": "utf-8"}


def short(n):
    """x's short count format: 8863 -> 8.8K, 4249276 -> 4.2M (x truncates, never rounds up)."""
    for div, suf in ((1_000_000, "M"), (1_000, "K")):
        if n >= div:
            v = int(n / div * 10) / 10
            return (f"{v:.1f}".rstrip("0").rstrip(".")) + suf
    return str(n)


def miami(utc_str):
    """x's created_at (utc) -> miami time. november is est, utc-5."""
    dt = datetime.datetime.strptime(utc_str, "%a %b %d %H:%M:%S %z %Y") - datetime.timedelta(hours=5)
    hour = dt.strftime("%I").lstrip("0")
    return f"{hour}:{dt.strftime('%M %p')} · {dt.strftime('%b')} {dt.day}, {dt.year}"


VERIFIED = '<svg class="vf" viewBox="0 0 22 22" aria-label="verified"><path d="M20.4 11c0-1.3-.8-2.5-2-3 .4-1.3.1-2.7-.8-3.6-.9-.9-2.3-1.2-3.6-.8-.5-1.2-1.7-2-3-2s-2.5.8-3 2c-1.3-.4-2.7-.1-3.6.8-.9.9-1.2 2.3-.8 3.6-1.2.5-2 1.7-2 3s.8 2.5 2 3c-.4 1.3-.1 2.7.8 3.6.9.9 2.3 1.2 3.6.8.5 1.2 1.7 2 3 2s2.5-.8 3-2c1.3.4 2.7.1 3.6-.8.9-.9 1.2-2.3.8-3.6 1.2-.5 2-1.7 2-3Zm-10.6 4.4-3.7-3.7 1.4-1.4 2.3 2.3 4.9-5.4 1.5 1.3-6.4 6.9Z"/></svg>'


def thread_cards():
    """the real posts as x cards, as posted (handles in replies kept). which ones show is set by SHOW."""
    data = json.loads((ROOT / "assets" / "x" / "thread.json").read_text(**U8))["tweets"]
    by = {t["handle"]: t for t in data}
    show = [by[h] for h in SHOW if h in by]
    out = []
    for i, t in enumerate(show):
        text = t["text"]
        if t.get("reply_to") and text.startswith("@" + t["reply_to"] + " "):
            text = text[len(t["reply_to"]) + 2:]  # x shows the mention as "Replying to", not in the text
        cut = len(text) > CUT
        if cut:
            text = text[:CUT].rsplit(" ", 1)[0].rstrip(" ,.;:-") + "…"
        body = html.escape(text).replace("\n\n", "\n").replace("\n", "<br>")
        body = re.sub(r"@(\w+)", r'<span class="at">@\1</span>', body)
        if cut:
            body += f' <a class="more" href="{t["url"]}" target="_blank" rel="noopener">Show more</a>'
        rep = f'<p class="rto">Replying to <span class="at">@{t["reply_to"]}</span></p>' if t.get("reply_to") else ""
        out.append(f'''<article class="post" data-i="{i}">
  <header class="who"><img class="pfp" src="/assets/x/pfp-{t["handle"]}.jpg" alt="" width="48" height="48" loading="lazy"><div><b>{html.escape(t["name"])}{VERIFIED if t.get("verified") else ""}</b><span>@{t["handle"]}</span></div><img class="xm" src="/assets/brand/x-white.svg" alt="" width="20" height="20"></header>
  {rep}<p class="txt">{body}</p>
  <p class="meta"><time>{miami(t["created_at_utc"])}</time> <span>Miami time</span></p>
  <footer class="pa"><span><b>{short(t["replies"])}</b> Replies</span><span><b>{short(t["reposts"])}</b> Reposts</span><span><b>{short(t["likes"])}</b> Likes</span><span><b>{short(t["views"])}</b> Views</span></footer>
  <a class="src" href="{t["url"]}" target="_blank" rel="noopener" aria-label="Open the post on X"></a>
</article>''')
    return "\n".join(out)


def wall_stats():
    """the wall's view total (millions, x-style truncated to one decimal) and its date span in miami time, from thread.json."""
    data = json.loads((ROOT / "assets" / "x" / "thread.json").read_text(**U8))["tweets"]
    shown = [t for t in data if t["handle"] in SHOW]
    total = sum(t["views"] for t in shown)
    days = sorted(datetime.datetime.strptime(t["created_at_utc"], "%a %b %d %H:%M:%S %z %Y") - datetime.timedelta(hours=5) for t in shown)
    a, z = days[0], days[-1]
    span = f"{a.strftime('%b')} {a.day} to {z.day}" if a.month == z.month else f"{a.strftime('%b')} {a.day} to {z.strftime('%b')} {z.day}"
    v = f"{int(total / 100_000) / 10:.1f}".removesuffix(".0")
    return {"views": v, "span": span}


# the posts on the landing, in this order (the sceptics are linked from the docs page)
SHOW = ("franzbruckhoff", "elonmusk", "AndrewCurran_", "Polymarket", "sweis", "P3b7_", "Cointelegraph", "IIICapital")
CUT = 330


def islands():
    """react bits webgl islands, built with the shared workspace's vite (web/node_modules is a link to it)."""
    vite = ROOT / "node_modules" / ".bin" / ("vite.cmd" if os.name == "nt" else "vite")
    env = {**os.environ}
    if os.name != "nt":
        env["TMPDIR"] = str(pathlib.Path.home() / ".cache" / "tmp")
    subprocess.run([str(vite), "build", "--config", str(SRC / "islands" / "vite.config.mjs")], cwd=ROOT, check=True, env=env, shell=os.name == "nt")


def build(run_islands=True):
    if run_islands:
        islands()
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.iterdir():  # clear only the build output folder
        shutil.rmtree(old) if old.is_dir() else old.unlink()
    parts = {p.stem: p.read_text(**U8) for p in (SRC / "partials").glob("*.html")}
    parts["thread"] = thread_cards()
    parts.update(wall_stats())
    for page in sorted((SRC / "pages").glob("*.html")):
        doc = page.read_text(**U8)
        for _ in range(3):
            doc = re.sub(r"<!--@([\w-]+)-->", lambda m: parts[m.group(1)], doc)
        dest = OUT / "index.html" if page.stem == "index" else OUT / page.stem / "index.html"
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(doc, **U8)
    for d in ["css", "js"]:
        shutil.copytree(SRC / d, OUT / d)
    # the app bundle: app-src/app.ts + the hashsafe client (../contracts/client), bundled with the client's esbuild and viem.
    cl = ROOT.parent / "contracts" / "client"
    esb = cl / "node_modules" / ".bin" / ("esbuild.cmd" if os.name == "nt" else "esbuild")
    if not esb.exists():
        raise SystemExit("app bundle needs ../contracts/client/node_modules (run npm install there)")
    subprocess.run([str(esb), str(ROOT / "app-src" / "app.ts"), "--bundle", "--minify", "--platform=browser", "--format=iife",
                    "--target=es2020", "--log-level=warning", f"--outfile={OUT / 'js' / 'app.js'}"],
                   cwd=ROOT, check=True, shell=os.name == "nt", env={**os.environ, "NODE_PATH": str(cl / "node_modules")})
    shutil.copytree(ROOT / ".islands", OUT / "islands")
    A = ROOT / "assets"
    allow = ["fonts/Satoshi-*.woff2", "fonts/JetBrainsMono-*.woff2", "fonts/Inter-*.woff2", "fonts/fonts.css", "icons/*.svg", "logos/*.svg", "x/pfp-*.jpg",
             "brand/*.svg", "brand/*.png", "brand.json", "og.png"]
    for pat in allow:
        for f in A.glob(pat):
            t = OUT / "assets" / f.relative_to(A)
            t.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(f, t)
    (OUT / "vendor").mkdir(exist_ok=True)
    for f in ["gsap.min.js", "ScrollTrigger.min.js", "lenis.min.js", "lenis.css"]:
        shutil.copy2(ROOT / "vendor" / f, OUT / "vendor" / f)
    for f in (ROOT / "assets" / "favicon").glob("*") if (ROOT / "assets" / "favicon").exists() else []:
        shutil.copy2(f, OUT / f.name)
    print("built", sum(1 for f in OUT.rglob("*") if f.is_file()), "files")


if __name__ == "__main__":
    build(run_islands="--no-islands" not in sys.argv)
