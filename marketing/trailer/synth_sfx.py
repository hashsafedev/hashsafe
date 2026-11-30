# synthesised sound effects for the trailer (made here, no licence needed): impacts, whooshes, a riser.
# writes remotion/public/sfx/*.wav and prints each file's peak time.
import numpy as np, subprocess, os
SR = 48000
OUT = "remotion/public/sfx"
rng = np.random.default_rng(7)

def write(name, L, R=None):
    R = L if R is None else R
    x = np.stack([L, R], 1).astype(np.float32)
    x /= np.abs(x).max() / 10 ** (-1 / 20)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "pcm_s16le", f"{OUT}/{name}.wav"], input=x.tobytes(), check=True)
    m = np.abs(x).max(1); print(f"{name}: {len(m)/SR:.2f}s peak@{m.argmax()/SR:.3f}s")

def bandpass(x, fc, q):
    # state-variable filter with a per-sample centre frequency
    lo = bp = 0.0; out = np.empty_like(x); qs = np.broadcast_to(1 / np.asarray(q, float), x.shape)
    f = 2 * np.sin(np.pi * np.minimum(fc, SR / 6) / SR)
    for i in range(len(x)):
        hi = x[i] - lo - qs[i] * bp
        bp += f[i] * hi; lo += f[i] * bp
        out[i] = bp
    return out

def lowpass1(x, fc):
    a = np.exp(-2 * np.pi * fc / SR); y = np.empty_like(x); s = 0.0
    for i in range(len(x)): s = (1 - a) * x[i] + a * s; y[i] = s
    return y

def t_(d): return np.arange(int(d * SR)) / SR

def impact(name, f0, f1, tau, ring=False):
    t = t_(1.6)
    f = f1 + (f0 - f1) * np.exp(-t / 0.055)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / tau) * np.minimum(1, t / 0.002)
    sub = np.sin(2 * np.pi * 38 * t) * np.exp(-t / (tau * 1.8)) * 0.55 * np.minimum(1, t / 0.01)
    trans = lowpass1(rng.standard_normal(len(t)), 2600) * np.exp(-t / 0.012) * 2.2
    x = body + sub + trans
    if ring:  # a short chrome clank on top
        x += sum(np.sin(2 * np.pi * fr * t) * a for fr, a in [(1180, 0.10), (1733, 0.07), (2417, 0.05), (3310, 0.03)]) * np.exp(-t / 0.09)
    x = np.tanh(1.7 * x)
    write(name, x)

def whoosh(name, T, Tp, f_lo, f_hi):
    t = t_(T); n = rng.standard_normal(len(t))
    p = t / T
    fc = np.where(t < Tp, f_lo * (f_hi / f_lo) ** (t / Tp), f_hi * (f_lo * 1.6 / f_hi) ** ((t - Tp) / (T - Tp)))
    x = bandpass(n, fc, 1.6)
    env = np.where(t < Tp, (t / Tp) ** 2.2, np.exp(-(t - Tp) / (0.09 * T / 0.45)))
    x = x * env
    write(name, x * (1.15 - p), x * (0.15 + p))  # pans left to right

def riser(name, T):
    t = t_(T); n = rng.standard_normal(len(t))
    fc = 260 * (7200 / 260) ** (t / T)
    x = bandpass(n, fc, 2.2 + 6 * t / T)
    ph = 2 * np.pi * np.cumsum(110 * (8 ** (t / T))) / SR
    tone = (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph)) * 0.18
    env = (t / T) ** 3
    write(name, (x + tone) * env)

def glitch(name):
    parts = []
    for k in range(8):
        d = rng.uniform(0.018, 0.04); t = t_(d)
        hold = int(SR / rng.choice([400, 900, 1800, 3500]))
        v = np.repeat(rng.standard_normal(len(t) // hold + 1), hold)[: len(t)]
        sq = np.sign(np.sin(2 * np.pi * rng.choice([180, 440, 1250]) * t)) * 0.5
        parts.append((v * 0.8 + sq) * rng.uniform(0.4, 1.0))
        if k % 2: parts.append(np.zeros(int(0.012 * SR)))
    write(name, np.concatenate(parts))

os.makedirs(OUT, exist_ok=True)
impact("impact-a", 140, 44, 0.32)
impact("impact-b", 170, 50, 0.42, ring=True)
whoosh("whoosh-a", 0.45, 0.30, 350, 3800)
whoosh("whoosh-b", 0.55, 0.36, 250, 2600)
whoosh("whoosh-long", 0.95, 0.66, 200, 4200)
riser("riser", 2.4)
glitch("glitch")
