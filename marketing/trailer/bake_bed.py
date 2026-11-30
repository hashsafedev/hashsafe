# builds hf/assets/music/bed.wav from cc0 "Approach" (Ruskerdax): body from the drop, ducked build tail under "Rejected.", the drop back on b36.
import subprocess, numpy as np
B = 0.4841; SR = 48000; SRC = "src-music/approach-src.mp3"; TOTAL = 62 * B
def grab(t0, dur):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t0}", "-t", f"{dur}", "-i", SRC, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()
def fade(a, fin=0.006, fout=0.006):
    n1, n2 = int(fin * SR), int(fout * SR)
    if n1: a[:n1] *= np.linspace(0, 1, n1)[:, None]
    if n2: a[-n2:] *= np.linspace(1, 0, n2)[:, None]
    return a
b34, b36 = 48 * B, 50 * B  # v3: "Rejected." at b48, the drop back at b50
body = fade(grab(77.465, b34))[: int(b34 * SR)]
duck = fade(grab(216.825 - 2 * B, 2 * B), 0.004, 0.004)[: int(2 * B * SR)] * 10 ** (-6 / 20)
tail = grab(216.825, TOTAL - b36 + 0.05)
n = int((TOTAL - b36) * SR); tail = tail[:n]
fo = int(1.4 * SR); tail[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 1.5
tail = fade(tail, 0.003, 0)
out = np.concatenate([body, duck, tail])
out = np.clip(out, -1, 1)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "pcm_s16le", "remotion/public/music/bed.wav"], input=out.astype(np.float32).tobytes())
print("bed", out.shape[0] / SR, "s")
