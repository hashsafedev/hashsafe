// the film's objects: chrome rings, real hash chains, the real 840-byte signature, the curve, the glass mark, the wordmark.
import React from "react";
import { Img } from "remotion";
import { D } from "./data";
import { MONO, c01, cio, co, eo, img, lerp, pr, rnd } from "./kit";

// ---------- chrome rings (the vault): a gimbal that can slam flat and concentric ----------
const CHROME = (a: number) =>
  `conic-gradient(from ${a}deg, #ffffff, #6d6d6d 9%, #f2f2f2 18%, #2b2b2b 31%, #dcdcdc 44%, #575757 58%, #ffffff 70%, #3a3a3a 84%, #ffffff)`;
export const Rings: React.FC<{ t: number; size: number; lock?: number; spin?: number; opacity?: number; scale?: number; x?: number; y?: number }> = ({
  t,
  size,
  lock = 0,
  spin = 1,
  opacity = 1,
  scale = 1,
  x = 0,
  y = 0,
}) => {
  const L = eo(c01(lock));
  return (
    <div style={{ position: "absolute", left: 960 + x - size / 2, top: 540 + y - size / 2, width: size, height: size, perspective: 2400, opacity, transform: `scale(${scale})` }}>
      {[0, 1, 2, 3].map((k) => {
        const d = size * (1 - k * 0.15);
        const th = Math.max(14, size * 0.03);
        const rx = (62 + k * 21) * (1 - L) + Math.sin(t * 1.1 * spin + k * 1.7) * 14 * (1 - L);
        const ry0 = t * (48 + k * 17) * spin + k * 47;
        const ry = lerp(ry0, Math.round(ry0 / 180) * 180, L);
        const rz = k * 33 * (1 - L) + t * 9 * L;
        return (
          <div
            key={k}
            style={{
              position: "absolute",
              left: (size - d) / 2,
              top: (size - d) / 2,
              width: d,
              height: d,
              borderRadius: "50%",
              transform: `rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)`,
              background: CHROME(t * 70 + k * 40),
              WebkitMaskImage: `radial-gradient(circle closest-side, transparent calc(100% - ${th + 1}px), #000 calc(100% - ${th}px), #000 calc(100% - 1px), transparent 100%)`,
              maskImage: `radial-gradient(circle closest-side, transparent calc(100% - ${th + 1}px), #000 calc(100% - ${th}px), #000 calc(100% - 1px), transparent 100%)`,
            }}
          />
        );
      })}
    </div>
  );
};

// ---------- 30 real Keccak-256 hash chains as racing rows ----------
const ROW_TEXT = D.chains.map((c: string[]) => c.join("  ›  ") + "  ›  " + c.join("  ›  "));
export const HashRows: React.FC<{ t: number; t0: number; opacity?: number; expand?: number; collapse?: number; color?: string; lit?: number }> = ({
  t,
  t0,
  opacity = 1,
  expand = 1,
  collapse = 0,
  color = "#4d4d4d",
  lit = 1,
}) => {
  const E = eo(c01(expand));
  const C = c01(collapse);
  return (
    <div style={{ position: "absolute", inset: 0, opacity, overflow: "hidden" }}>
      {ROW_TEXT.map((txt: string, i: number) => {
        const yi = 18 + i * 36;
        const y = lerp(540, yi, E);
        const cEach = cio(c01((C - (Math.abs(i - 14.5) / 14.5) * 0.35) / 0.65));
        const yy = lerp(y, 540, cEach);
        const speed = 380 + rnd(`rs${i}`) * 900;
        const off = rnd(`ro${i}`) * 2400;
        const x = -((t - t0) * speed + off) % 6000;
        const on = lit >= (i + 1) / 30;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 0,
              top: yy - 13,
              transform: `translateX(${x}px) scaleX(${1 - cEach})`,
              transformOrigin: `${960 - x}px 50%`,
              fontFamily: MONO,
              fontWeight: 500,
              fontSize: 22,
              lineHeight: "26px",
              letterSpacing: "0.02em",
              whiteSpace: "nowrap",
              color: on ? (i % 5 === 2 ? "#e6e6e6" : color) : "#333333",
            }}
          >
            {txt}
          </div>
        );
      })}
    </div>
  );
};

// ---------- the real 840-byte signature: 40 x 21 cells, grey = byte value ----------
const SIG_BYTES: number[] = [];
for (let i = 0; i < D.sig.length; i += 2) SIG_BYTES.push(parseInt(D.sig.slice(i, i + 2), 16));
export const SigGrid: React.FC<{ t: number; t0: number; fill?: number; cell?: number; gap?: number; ink?: boolean }> = ({ t, t0, fill = 0.55, cell = 30, gap = 5 }) => {
  const P = cell + gap;
  const W = 40 * P - gap;
  const H = 21 * P - gap;
  return (
    <div style={{ position: "relative", width: W, height: H }}>
      {SIG_BYTES.map((v, i) => {
        const col = i % 40;
        const row = Math.floor(i / 40);
        const at = t0 + (i / 840) * fill + rnd(`sg${i}`) * 0.06;
        const p = co(pr(t, at, 0.09));
        if (p <= 0) return null;
        const g = Math.round(34 + v * 0.866);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: col * P,
              top: row * P,
              width: cell,
              height: cell,
              background: `rgb(${g},${g},${g})`,
              transform: `scale(${p})`,
            }}
          />
        );
      })}
    </div>
  );
};

// ---------- the curve: y^2 = x^3 - x + 1, morphs into a straight line ----------
const ROOT = -1.3247;
const XMAX = 2.45;
const N = 260;
const curvePts: [number, number][] = [];
const linePts: [number, number][] = [];
{
  const sx = 1560 / (XMAX - ROOT);
  const sy = 128;
  const up: [number, number][] = [];
  for (let k = 0; k <= N; k++) {
    const u = k / N;
    const x = ROOT + (XMAX - ROOT) * u * u;
    const y = Math.sqrt(Math.max(0, x * x * x - x + 1));
    up.push([180 + (x - ROOT) * sx, 540 - y * sy]);
  }
  const down = up.map(([x, y]) => [x, 1080 - y] as [number, number]).reverse();
  const all = [...up.slice().reverse(), ...down.slice(1)];
  all.forEach((p, i) => {
    curvePts.push(p);
    linePts.push([-120 + (2160 * i) / (all.length - 1), 540]);
  });
}
export const Curve: React.FC<{ t: number; draw: number; morph: number; ink?: boolean; width?: number; flash?: number }> = ({ t, draw, morph, ink, width = 16, flash = 0 }) => {
  const m = cio(c01(morph));
  const d = curvePts.map((p, i) => `${i ? "L" : "M"}${lerp(p[0], linePts[i][0], m).toFixed(1)} ${lerp(p[1], linePts[i][1], m).toFixed(1)}`).join(" ");
  const sh = (t * 520) % 1920;
  const stops = ink ? ["#000", "#5c5c5c", "#000", "#2a2a2a", "#000"] : ["#ffffff", "#707070", "#f4f4f4", "#3d3d3d", "#ffffff"];
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      <defs>
        <linearGradient id="chromeStroke" gradientUnits="userSpaceOnUse" x1={-1920 + sh} y1={0} x2={sh} y2={0} spreadMethod="repeat">
          {stops.map((c, i) => (
            <stop key={i} offset={i / (stops.length - 1)} stopColor={c} />
          ))}
        </linearGradient>
      </defs>
      <path d={d} fill="none" stroke={flash > 0 ? (ink ? "#000" : "#fff") : "url(#chromeStroke)"} strokeWidth={width} strokeLinecap="square" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - c01(draw)} />
    </svg>
  );
};

// ---------- the key: flat geometry (bow, shaft, 4 teeth = chain depths) building up ----------
// r2-5 diagonal: rects in an 80 x 45 box, rotated -45 degrees around its centre
const KEY_RECTS: [number, number, number, number][] = [
  [0, 0, 36, 36],
  [36, 13, 44, 10],
  [42, 23, 6, 14],
  [52, 23, 6, 22],
  [62, 23, 6, 9],
  [72, 23, 6, 17],
];
export const KeyFlat: React.FC<{ t: number; t0: number; size: number; color?: string }> = ({ t, t0, size, color = "#fff" }) => {
  const u = (size * 0.9051) / 100; // px per key unit (same scale as the svg)
  return (
    <div style={{ position: "absolute", left: 960, top: 540, width: 0, height: 0 }}>
      <div style={{ position: "absolute", left: -40 * u, top: -22.5 * u, width: 80 * u, height: 45 * u, transform: "rotate(-45deg)", transformOrigin: `${40 * u}px ${22.5 * u}px` }}>
        {KEY_RECTS.map(([x, y, w, h], i) => {
          const p = eo(pr(t, t0 + i * 0.035, 0.12));
          const vertical = i >= 2;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: x * u,
                top: y * u,
                width: w * u,
                height: h * u,
                background: color,
                transform: vertical ? `scaleY(${p})` : `scaleX(${p})`,
                transformOrigin: vertical ? "50% 0%" : "0% 50%",
              }}
            />
          );
        })}
        {/* the bow's square hole */}
        <div style={{ position: "absolute", left: 11 * u, top: 11 * u, width: 14 * u, height: 14 * u, background: "#000", opacity: eo(pr(t, t0 + 0.05, 0.1)) }} />
      </div>
    </div>
  );
};

// ---------- the glass mark (12 bars = hash chains cut at different depths) with a glint ----------
export const GlassMark: React.FC<{ t: number; size: number; x?: number; y?: number; glint?: number; rotY?: number; rotX?: number; s?: number; blur?: number; o?: number; rz?: number }> = ({
  t,
  size,
  x = 0,
  y = 0,
  glint = -1,
  rotY = 0,
  rotX = 0,
  s = 1,
  blur = 0,
  o = 1,
  rz = 0,
}) => {
  const g = c01(glint);
  return (
    <div style={{ position: "absolute", left: 960 + x - size / 2, top: 540 + y - size / 2, width: size, height: size, perspective: 1800, opacity: o }}>
      <div style={{ width: size, height: size, transform: `rotateX(${rotX}deg) rotateY(${rotY}deg) rotateZ(${rz}deg) scale(${s})`, filter: blur > 0.25 ? `blur(${blur}px)` : undefined }}>
        <Img src={img("mark-glass.png")} style={{ width: size, height: size, position: "absolute", inset: 0 }} />
        {glint >= 0 && glint <= 1 ? (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: `linear-gradient(115deg, transparent ${g * 140 - 40}%, rgba(255,255,255,.95) ${g * 140 - 30}%, transparent ${g * 140 - 20}%)`,
              WebkitMaskImage: `url(${img("mark-glass.png")})`,
              maskImage: `url(${img("mark-glass.png")})`,
              WebkitMaskSize: "100% 100%",
              maskSize: "100% 100%",
              mixBlendMode: "screen",
            }}
          />
        ) : null}
      </div>
    </div>
  );
};

// ---------- the hairline wordmark (brand/final/wordmark.svg), drawn on by its own stroke; stroke raised from 3 for the screen ----------
const WM_PATH =
  "M0.0 -92.0 L0.0 0.0 M0.0 -48.0 L12.0 -60.0 L28.0 -60.0 L40.0 -48.0 L40.0 0.0 M120.0 -60.0 L120.0 0.0 M120.0 -60.0 L92.0 -60.0 L80.0 -48.0 L80.0 -12.0 L92.0 0.0 L120.0 0.0 M200.0 -60.0 L170.0 -60.0 L160.0 -50.0 L160.0 -38.0 L168.0 -30.0 L192.0 -30.0 L200.0 -22.0 L200.0 -10.0 L190.0 0.0 L160.0 0.0 M240.0 -92.0 L240.0 0.0 M240.0 -48.0 L252.0 -60.0 L268.0 -60.0 L280.0 -48.0 L280.0 0.0 M360.0 -60.0 L330.0 -60.0 L320.0 -50.0 L320.0 -38.0 L328.0 -30.0 L352.0 -30.0 L360.0 -22.0 L360.0 -10.0 L350.0 0.0 L320.0 0.0 M440.0 -60.0 L440.0 0.0 M440.0 -60.0 L412.0 -60.0 L400.0 -48.0 L400.0 -12.0 L412.0 0.0 L440.0 0.0 M514.0 -92.0 L502.0 -92.0 L490.0 -80.0 L490.0 0.0 M480.0 -60.0 L512.0 -60.0 M552.0 -30.0 L592.0 -30.0 L592.0 -48.0 L580.0 -60.0 L564.0 -60.0 L552.0 -48.0 L552.0 -12.0 L564.0 0.0 L590.0 0.0";
export const WM_VB = { x: -6, y: -98, w: 604, h: 104 };
export const Wordmark: React.FC<{ width: number; draw: number; chrome?: number; stroke?: number }> = ({ width, draw, chrome = 0, stroke = 6 }) => {
  const h = (width * WM_VB.h) / WM_VB.w;
  return (
    <svg width={width} height={h} viewBox={`${WM_VB.x} ${WM_VB.y} ${WM_VB.w} ${WM_VB.h}`} style={{ overflow: "visible", display: "block" }}>
      <defs>
        <linearGradient id="wmc" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".42" stopColor="#d9d9d9" />
          <stop offset=".5" stopColor="#3a3a3a" />
          <stop offset=".58" stopColor="#7a7a7a" />
          <stop offset=".85" stopColor="#e8e8e8" />
          <stop offset="1" stopColor="#9a9a9a" />
        </linearGradient>
      </defs>
      <path d={WM_PATH} fill="none" stroke="#fff" strokeWidth={stroke} strokeLinecap="square" strokeMiterlimit={4} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - c01(draw)} />
      <path d={WM_PATH} fill="none" stroke="url(#wmc)" strokeWidth={stroke} strokeLinecap="square" strokeMiterlimit={4} opacity={c01(chrome)} />
    </svg>
  );
};

// the HYPE mark: hyperliquid's own logo (web/assets/logos/hyperliquid.svg), drawn white
export const HypeMark: React.FC<{ size: number; style?: React.CSSProperties }> = ({ size, style }) => (
  <Img src={img("hyperliquid-white.svg")} style={{ width: size, height: (size * 115) / 154, display: "block", ...style }} />
);
