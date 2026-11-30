// the world under every glass panel: black, falling hex columns on the flanks (the site's hero sides),
// racing hash rows, and the chrome rings. all of it moves, so the glass always has light to bend.
import React from "react";
import { AbsoluteFill } from "remotion";
import { D } from "./data";
import { MONO, rnd } from "./kit";
import { HashRows, Rings } from "./objects";

const COLS = Array.from({ length: 22 }, (_, i) => {
  const side = i % 2 === 0 ? -1 : 1;
  const k = Math.floor(i / 2);
  const chain = D.chains[(i * 7) % 30] as string[];
  return {
    x: side < 0 ? 40 + k * 46 : 1920 - 64 - k * 46,
    speed: 60 + rnd(`cs${i}`) * 90,
    off: rnd(`co${i}`) * 1400,
    o: 0.16 + rnd(`cop${i}`) * 0.34,
    txt: (chain[0] + chain[1] + chain[2]).slice(0, 72),
  };
});

export const HexRain: React.FC<{ t: number; o?: number; spread?: number }> = ({ t, o = 1, spread = 1 }) => (
  <AbsoluteFill style={{ overflow: "hidden", pointerEvents: "none" }}>
    {COLS.map((c, i) => {
      const H = 72 * 26;
      const y = ((t * c.speed + c.off) % H) - H * 0.55;
      const x = c.x < 960 ? c.x * spread : 1920 - (1920 - c.x) * spread;
      return (
        <div
          key={i}
          style={{
            position: "absolute",
            left: x,
            top: 0,
            width: 20,
            transform: `translateY(${y}px)`,
            fontFamily: MONO,
            fontWeight: 500,
            fontSize: 19,
            lineHeight: "26px",
            textAlign: "center",
            color: "#fff",
            opacity: c.o * o,
            wordBreak: "break-all",
            WebkitMaskImage: "linear-gradient(180deg, transparent, #000 30%, #000 70%, transparent)",
          }}
        >
          {c.txt}
        </div>
      );
    })}
  </AbsoluteFill>
);

// a soft white light that drifts behind the glass, so frosted panels read as glass on black
export const Glow: React.FC<{ x: number; y: number; size: number; o?: number }> = ({ x, y, size, o = 0.18 }) => (
  <div
    style={{
      position: "absolute",
      left: x - size / 2,
      top: y - size / 2,
      width: size,
      height: size,
      borderRadius: "50%",
      background: `radial-gradient(circle, rgba(255,255,255,${o}) 0%, rgba(255,255,255,${o * 0.35}) 38%, transparent 68%)`,
      pointerEvents: "none",
    }}
  />
);

export const World: React.FC<{
  t: number;
  rings?: { size: number; x?: number; y?: number; lock?: number; spin?: number; o?: number; scale?: number };
  rows?: number;
  rain?: number;
  glow?: [number, number, number, number?][];
  lit?: number;
}> = ({ t, rings, rows = 0.22, rain = 1, glow = [], lit = 1 }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    {glow.map(([x, y, s, o], i) => (
      <Glow key={i} x={x} y={y} size={s} o={o} />
    ))}
    {rows > 0 ? <HashRows t={t} t0={0} opacity={rows} color="#9a9a9a" lit={lit} /> : null}
    {rain > 0 ? <HexRain t={t} o={rain} /> : null}
    {rings ? <Rings t={t} size={rings.size} x={rings.x} y={rings.y} lock={rings.lock} spin={rings.spin ?? 0.7} opacity={rings.o ?? 1} scale={rings.scale ?? 1} /> : null}
  </AbsoluteFill>
);
