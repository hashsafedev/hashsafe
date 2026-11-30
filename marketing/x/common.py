import random, pathlib
HERE = pathlib.Path(__file__).parent
FONTS = """@font-face{font-family:S;src:url(fonts/Satoshi-900.woff2);font-weight:900}
@font-face{font-family:S;src:url(fonts/Satoshi-700.woff2);font-weight:700}
@font-face{font-family:S;src:url(fonts/Satoshi-500.woff2);font-weight:500}
@font-face{font-family:M;src:url(fonts/JetBrainsMono-500.woff2)}
*{margin:0;box-sizing:border-box}"""
WM = (HERE / "src/wordmark.svg").read_text()
HEXC = "0123456789abcdef"


def hexrows(rows, cols, rnd):
    return "<br>".join("".join(rnd.choice(HEXC) for _ in range(cols)) for _ in range(rows))
