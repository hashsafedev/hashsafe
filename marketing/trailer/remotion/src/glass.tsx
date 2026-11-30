// v3 ui kit: the site's .fg frosted glass, buttons, chips, the cursor, click ripples, the spring camera.
// rule: a glass element never sits under an ancestor with opacity<1, filter, clip-path or mask (that stops the
// backdrop sampling). entrance fades go on the glass element itself; wrappers get transforms only.
import React from "react";
import { Img } from "remotion";
import { MONO, SAT, c01, eo, img, lerp, pr } from "./kit";

export const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .05 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

// the 1px light edge of .fg::before (gradient border through a mask)
const Edge: React.FC<{ r: number; strong?: number }> = ({ r, strong = 1 }) => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      padding: 1.5,
      borderRadius: r,
      pointerEvents: "none",
      background: `linear-gradient(158deg, rgba(255,255,255,${0.6 * strong}), rgba(255,255,255,${0.16 * strong}) 24%, rgba(255,255,255,${0.04 * strong}) 56%, rgba(255,255,255,${0.22 * strong}))`,
      WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
      WebkitMaskComposite: "xor",
      maskComposite: "exclude",
    }}
  />
);

export const Glass: React.FC<{
  x: number;
  y: number;
  w: number;
  h?: number;
  r?: number;
  tint?: number;
  o?: number;
  s?: number;
  blur?: number;
  style?: React.CSSProperties;
  children?: React.ReactNode;
  pad?: number | string;
}> = ({ x, y, w, h, r = 28, tint = 0.34, o = 1, s = 1, blur = 30, style, children, pad }) => {
  if (o <= 0.001) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        height: h,
        borderRadius: r,
        padding: pad,
        boxSizing: "border-box",
        opacity: o,
        transform: s !== 1 ? `scale(${s})` : undefined,
        backgroundColor: `rgba(14,14,16,${tint})`,
        backgroundImage: `${GRAIN}, linear-gradient(180deg, rgba(255,255,255,.13), rgba(255,255,255,.02) 46%)`,
        WebkitBackdropFilter: `blur(${blur}px) saturate(120%) brightness(1.15)`,
        backdropFilter: `blur(${blur}px) saturate(120%) brightness(1.15)`,
        boxShadow: "inset 0 1px 0 rgba(255,255,255,.45), 0 30px 70px -24px rgba(0,0,0,.75)",
        color: "#fff",
        ...style,
      }}
    >
      <Edge r={r} />
      {children}
    </div>
  );
};

// the site's buttons: white pill (primary) and glass pill (ghost)
export const Btn: React.FC<{ children: React.ReactNode; ghost?: boolean; disabled?: boolean; press?: number; h?: number; fs?: number; style?: React.CSSProperties; icon?: React.ReactNode }> = ({
  children,
  ghost,
  disabled,
  press = 0,
  h = 66,
  fs = 21,
  style,
  icon,
}) => (
  <div
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 12,
      height: h,
      padding: `0 ${h * 0.45}px`,
      borderRadius: 999,
      fontFamily: SAT,
      fontWeight: 700,
      fontSize: fs,
      letterSpacing: "-0.01em",
      whiteSpace: "nowrap",
      background: disabled ? "rgba(255,255,255,.12)" : ghost ? "rgba(14,14,16,.3)" : "#fff",
      color: disabled ? "rgba(255,255,255,.5)" : ghost ? "#fff" : "#000",
      boxShadow: ghost ? "inset 0 0 0 1.5px rgba(255,255,255,.28), inset 0 1px 0 rgba(255,255,255,.4)" : "0 10px 30px -12px rgba(255,255,255,.35)",
      transform: `scale(${1 - 0.07 * press})`,
      ...style,
    }}
  >
    {children}
    {icon}
  </div>
);

// a click: squish amount for a press that happens at t0 (0..1..0 over ~0.22 s)
export const pressAt = (t: number, t0: number) => {
  const d = t - t0;
  if (d < -0.07 || d > 0.2) return 0;
  return d < 0 ? (d + 0.07) / 0.07 : 1 - eo(d / 0.2);
};

// ring that expands from a click point
export const Ripple: React.FC<{ t: number; t0: number; x: number; y: number; size?: number; dark?: boolean }> = ({ t, t0, x, y, size = 120, dark }) => {
  const p = pr(t, t0, 0.5);
  if (p <= 0 || p >= 1) return null;
  const e = eo(p);
  const d = lerp(12, size, e);
  return (
    <div
      style={{
        position: "absolute",
        left: x - d / 2,
        top: y - d / 2,
        width: d,
        height: d,
        borderRadius: "50%",
        border: `${lerp(5, 1.5, e)}px solid ${dark ? "rgba(0,0,0,.6)" : "rgba(255,255,255,.85)"}`,
        background: dark ? "rgba(0,0,0,.08)" : "rgba(255,255,255,.12)",
        opacity: 1 - p,
        pointerEvents: "none",
      }}
    />
  );
};

// the arrow cursor (white with a black edge), squishes on clicks
export const Cursor: React.FC<{ x: number; y: number; press?: number; s?: number; o?: number; grab?: boolean }> = ({ x, y, press = 0, s = 1, o = 1 }) => (
  <svg
    width={44}
    height={44}
    viewBox="0 0 24 24"
    style={{
      position: "absolute",
      left: x - 6,
      top: y - 3,
      transform: `scale(${s * (1 - 0.18 * press)})`,
      transformOrigin: "6px 3px",
      opacity: o,
      overflow: "visible",
      filter: "drop-shadow(0 6px 10px rgba(0,0,0,.55))",
      pointerEvents: "none",
    }}
  >
    <path d="M5.5 2.5 L5.5 19.2 L9.6 15.3 L12.3 21.4 L15.1 20.2 L12.4 14.2 L18.2 14.2 Z" fill="#fff" stroke="#000" strokeWidth={1.4} strokeLinejoin="round" />
  </svg>
);

// ---------- spring camera + cursor path ----------
// keys: [time, x, y, zoom]; the target steps at each key, a critically damped spring follows it.
export type CamKey = [number, number, number, number];
export const springCam = (t: number, keys: CamKey[], w = 9.5) => {
  let [, x, y, z] = keys[0];
  let vx = 0, vy = 0, vz = 0;
  let ti = keys[0][0];
  const dt = 1 / 120;
  let k = 0;
  while (ti < t) {
    while (k + 1 < keys.length && keys[k + 1][0] <= ti) k++;
    const [, tx, ty, tz] = keys[k];
    // critically damped: a = w^2 (target - x) - 2 w v
    vx += (w * w * (tx - x) - 2 * w * vx) * dt;
    vy += (w * w * (ty - y) - 2 * w * vy) * dt;
    vz += (w * w * (tz - z) - 2 * w * vz) * dt;
    x += vx * dt;
    y += vy * dt;
    z += vz * dt;
    ti += dt;
  }
  return { x, y, z };
};

// the camera transform: (x, y) lands on the frame centre at zoom z; tilted at overview, flat once zoomed
export const camStyle = (c: { x: number; y: number; z: number }, tilt = 1): React.CSSProperties => {
  const flat = c01((c.z - 1) / 0.55);
  const rx = 7 * (1 - flat) * tilt;
  const ry = -9 * (1 - flat) * tilt;
  return {
    position: "absolute",
    inset: 0,
    transformOrigin: "0 0",
    transform: `translate(960px, 540px) perspective(2600px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${c.z}) translate(${-c.x}px, ${-c.y}px)`,
  };
};

// cursor path: [time, x, y]; between keys the cursor glides (cubic in-out, slight arc)
export type CurKey = [number, number, number];
export const cursorAt = (t: number, keys: CurKey[], glide = 0.42) => {
  if (t <= keys[0][0]) return { x: keys[0][1], y: keys[0][2] };
  for (let i = keys.length - 1; i >= 0; i--) {
    const [t0, x0, y0] = keys[i];
    if (t >= t0) {
      if (i === keys.length - 1) return { x: x0, y: y0 };
      const [t1, x1, y1] = keys[i + 1];
      // the cursor holds, then leaves `glide` seconds before the next key
      const start = Math.max(t0, t1 - glide);
      const p = c01((t - start) / (t1 - start));
      const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      const arc = Math.sin(Math.PI * e) * Math.min(80, Math.hypot(x1 - x0, y1 - y0) * 0.12);
      return { x: lerp(x0, x1, e), y: lerp(y0, y1, e) - arc };
    }
  }
  return { x: keys[0][1], y: keys[0][2] };
};

// a mono note line like the app's .note
export const Note: React.FC<{ children: React.ReactNode; size?: number; color?: string; style?: React.CSSProperties }> = ({ children, size = 18, color = "rgba(255,255,255,.72)", style }) => (
  <div style={{ fontFamily: MONO, fontWeight: 500, fontSize: size, lineHeight: 1.5, color, ...style }}>{children}</div>
);

// an icon from the site's set, drawn as a mask in the current colour
export const Icon: React.FC<{ name: string; size?: number; color?: string; rot?: number }> = ({ name, size = 22, color = "currentColor", rot = 0 }) => (
  <span
    style={{
      display: "inline-block",
      width: size,
      height: size,
      background: color,
      WebkitMaskImage: `url(${img(`icons/${name}.svg`)})`,
      maskImage: `url(${img(`icons/${name}.svg`)})`,
      WebkitMaskSize: "contain",
      maskSize: "contain",
      WebkitMaskRepeat: "no-repeat",
      maskRepeat: "no-repeat",
      WebkitMaskPosition: "center",
      transform: rot ? `rotate(${rot}deg)` : undefined,
    }}
  />
);

export const Pfp: React.FC<{ src: string; size: number }> = ({ src, size }) => <Img src={img(src)} style={{ width: size, height: size, borderRadius: "50%", display: "block", flex: "none" }} />;
