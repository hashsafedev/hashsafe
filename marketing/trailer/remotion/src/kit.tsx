// motion kit: everything is a pure function of time t (seconds), so any frame renders on its own.
import React from "react";
import { random, staticFile } from "remotion";

export const FPS = 30;
export const B = 0.4841; // one beat of "Approach" at 123.9 bpm
export const bt = (b: number) => b * B;
export const TOTAL = bt(62);

export const c01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const pr = (t: number, t0: number, d: number) => c01((t - t0) / d);
export const eo = (p: number) => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p)); // expo out
export const ei = (p: number) => (p <= 0 ? 0 : Math.pow(2, 10 * p - 10)); // expo in
export const co = (p: number) => 1 - Math.pow(1 - p, 3); // cubic out
export const cio = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const rnd = (s: string | number) => random(String(s));

export const WHITE = "#ffffff";
export const INK = "#000000";
export const SAT = "Satoshi";
export const MONO = "JBM";

export type FX = { s: number; b: number; o: number };
export const ID: FX = { s: 1, b: 0, o: 1 };
export const slam = (t: number, t0: number, from = 2.2, blur = 20, d = 0.26): FX => {
  if (t < t0) return { s: from, b: blur, o: 0 };
  const e = eo(pr(t, t0, d));
  return { s: lerp(from, 1, e), b: blur * (1 - e), o: Math.min(1, (t - t0) / (d * 0.3)) };
};
export const exitBlur = (t: number, t1: number, d = 0.14): FX => {
  if (t < t1) return ID;
  const p = pr(t, t1, d);
  return { s: 1 + 0.25 * p * p, b: 16 * p, o: 1 - p };
};
export const comb = (a: FX, b: FX): FX => ({ s: a.s * b.s, b: a.b + b.b, o: a.o * b.o });
export const fxStyle = (a: FX, extra = ""): React.CSSProperties => ({
  opacity: a.o,
  transform: `${extra} scale(${a.s})`,
  filter: a.b > 0.25 ? `blur(${a.b.toFixed(2)}px)` : undefined,
});

// camera punch on a list of times
export const punch = (t: number, times: number[], s = 1.05, d = 0.32) => {
  let v = 1;
  for (const t0 of times) if (t >= t0 && t < t0 + d) v = 1 + (s - 1) * (1 - eo(pr(t, t0, d)));
  return v;
};
// stepped camera shake (30 Hz steps), decaying
export const shake = (t: number, t0: number, amp = 28, n = 8, seed = 7): [number, number] => {
  const i = Math.floor((t - t0) * 30);
  if (i < 0 || i >= n) return [0, 0];
  const k = amp * (1 - i / n);
  return [(rnd(`${seed}x${i}`) - 0.5) * 2 * k, (rnd(`${seed}y${i}`) - 0.5) * 2 * k];
};
export const shakes = (t: number, list: [number, number, number?][]): [number, number] =>
  list.reduce<[number, number]>(
    (acc, [t0, amp, n], i) => {
      const [x, y] = shake(t, t0, amp, n ?? 8, i * 13 + 3);
      return [acc[0] + x, acc[1] + y];
    },
    [0, 0],
  );

export const typed = (s: string, t: number, t0: number, per: number) =>
  t < t0 ? "" : s.slice(0, Math.min(s.length, Math.floor((t - t0) / per) + 1));

const HEX = "0123456789abcdef";
const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
// characters settle left to right; before settling they flicker (seeded per 30 Hz step)
export const scramble = (to: string, t: number, t0: number, per = 0.012, settle = 0.06, from?: string, set = HEX) =>
  [...to]
    .map((ch, i) => {
      const at = t0 + settle + i * per;
      if (t >= at) return ch;
      if (t < t0) return from ? from[i] ?? ch : ch;
      if (!/[0-9a-zA-Z]/.test(ch)) return ch;
      const k = Math.floor(t * 30);
      return set[Math.floor(rnd(`sc${i}-${k}`) * set.length)];
    })
    .join("");
export const SET_B58 = B58;

// a centered hero word: slams in at a, leaves at b (hard cut or blur)
export const Word: React.FC<{
  t: number;
  a: number;
  b: number;
  size: number;
  color?: string;
  mono?: boolean;
  weight?: number;
  x?: number;
  y?: number;
  from?: number;
  blur?: number;
  cut?: boolean;
  dim?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ t, a, b, size, color = WHITE, mono, weight, x = 0, y = 0, from = 2.2, blur = 20, cut = true, dim = 1, children, style }) => {
  if (t < a || t >= b + (cut ? 0 : 0.14)) return null;
  const fx = comb(slam(t, a, from, blur), cut ? ID : exitBlur(t, b));
  fx.o *= dim;
  return (
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", transform: `translate(${x}px, ${y}px)`, pointerEvents: "none" }}>
      <div
        style={{
          ...fxStyle(fx),
          fontFamily: mono ? MONO : SAT,
          fontWeight: weight ?? (mono ? 500 : 900),
          fontSize: size,
          color,
          letterSpacing: mono ? "-0.03em" : "-0.045em",
          lineHeight: 1,
          whiteSpace: "nowrap",
          ...style,
        }}
      >
        {children}
      </div>
    </div>
  );
};

// glitch: the same content in 4 horizontal bands, bands slid sideways for a few frames
export const Slices: React.FC<{ t: number; t0: number; d?: number; amp?: number; seed?: number; children: React.ReactNode }> = ({ t, t0, d = 0.15, amp = 70, seed = 1, children }) => {
  const on = t >= t0 && t < t0 + d;
  if (!on) return <>{children}</>;
  const k = Math.floor((t - t0) * 30);
  const bands = [0, 22, 47, 71, 100];
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      {bands.slice(0, -1).map((top, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            inset: 0,
            clipPath: `inset(${top}% 0 ${100 - bands[i + 1]}% 0)`,
            transform: `translateX(${(rnd(`sl${seed}-${i}-${k}`) - 0.5) * 2 * amp}px)`,
          }}
        >
          {children}
        </div>
      ))}
    </div>
  );
};

// outline type strip running across the frame
export const Strip: React.FC<{ text: string; y: number; x: number; stroke: string; size?: number }> = ({ text, y, x, stroke, size = 190 }) => (
  <div
    style={{
      position: "absolute",
      left: 0,
      top: y,
      transform: `translateX(${x}px)`,
      fontFamily: SAT,
      fontWeight: 900,
      fontSize: size,
      lineHeight: 1,
      letterSpacing: "-0.04em",
      whiteSpace: "nowrap",
      color: "transparent",
      WebkitTextStroke: `2px ${stroke}`,
    }}
  >
    {text}
  </div>
);

export const img = (p: string) => staticFile(`img/${p}`);
