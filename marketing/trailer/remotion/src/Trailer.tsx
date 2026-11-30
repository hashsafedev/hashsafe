// Hashsafe launch trailer: the product, in our glass. beat sheet in ../SPEC.md. all motion is a function of t (seconds).
// every glass panel follows the site's .fg recipe (glass.tsx). no glass sits under an ancestor with opacity/filter/clip/mask.
import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame } from "remotion";
import "./fonts";
import { F } from "./facts";
import { B, FPS, MONO, SAT, TOTAL, bt, c01, cio, co, ei, eo, img, lerp, pr, punch, rnd, scramble, shakes, slam, typed } from "./kit";
import { Btn, CamKey, CurKey, Cursor, Glass, Icon, Pfp, Ripple, camStyle, cursorAt, pressAt, springCam } from "./glass";
import { GlassMark, HashRows, HypeMark, Rings, SigGrid, WM_VB, Wordmark } from "./objects";
import { HexRain, Glow } from "./world";

export const TOTAL_FRAMES = Math.ceil(TOTAL * FPS);

// scene starts (beats)
export const S = { rumor: 0, check: 8, make: 16, save: 24, lock: 32, wd: 40, rej: 48, back: 50, end: 52.5 };

const W = "#fff";
const DIM = "rgba(255,255,255,.78)";
const MUTE = "rgba(255,255,255,.6)";

// ---------------- shared pieces ----------------
const Black: React.FC = () => <AbsoluteFill style={{ background: "#000" }} />;

// screen-space background: hash rows + the falling hex columns (never zoomed by the ui camera)
const Back: React.FC<{ t: number; rows?: number; rain?: number }> = ({ t, rows = 0.1, rain = 0.85 }) => (
  <>
    <Black />
    {rows > 0 ? <HashRows t={t} t0={0} opacity={rows} color="#8a8a8a" /> : null}
    {rain > 0 ? <HexRain t={t} o={rain} /> : null}
  </>
);

// a slammed line inside glass: transform-only entrance on the text (never on a glass ancestor)
const SlamText: React.FC<{ t: number; a: number; size: number; color?: string; weight?: number; mono?: boolean; from?: number; blur?: number; style?: React.CSSProperties; children: React.ReactNode }> = ({
  t,
  a,
  size,
  color = W,
  weight = 900,
  mono,
  from = 1.9,
  blur = 16,
  style,
  children,
}) => {
  if (t < a) return null;
  const fx = slam(t, a, from, blur, 0.26);
  return (
    <div
      style={{
        fontFamily: mono ? MONO : SAT,
        fontWeight: mono ? 500 : weight,
        fontSize: size,
        lineHeight: 1,
        letterSpacing: mono ? "-0.02em" : "-0.045em",
        color,
        whiteSpace: "nowrap",
        opacity: fx.o,
        transform: `scale(${fx.s})`,
        filter: fx.b > 0.25 ? `blur(${fx.b.toFixed(2)}px)` : undefined,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

// glass entrance: scale + fade on the glass element itself
const enter = (t: number, a: number, d = 0.28) => ({ o: t >= a ? 1 : 0, e: eo(pr(t, a, d)) }); // glass lands opaque on its first frame (nothing shows through the type)

// a title card: big glass slab over the spinning chrome rings, the step number in a glass chip
const Title: React.FC<{ t: number; a: number; n: string; children: React.ReactNode; size?: number }> = ({ t, a, n, children, size = 230 }) => {
  const s = punch(t, [a], 1.06, 0.4);
  const [sx, sy] = shakes(t, [[a, 22, 6]]);
  const g = enter(t, a, 0.3);
  return (
    <>
      <Back t={t} rows={0.06} rain={0.6} />
      <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px) scale(${s})` }}>
        <Glow x={960} y={540} size={1500} o={0.16} />
        <Rings t={t} size={1080} spin={1.1} />
        <Glass x={190} y={300} w={1540} h={480} r={44} tint={0.28} o={g.o} s={lerp(1.12, 1, g.e)}>
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 44 }}>
            <div
              style={{
                width: 132,
                height: 132,
                borderRadius: "50%",
                border: "4px solid #fff",
                display: "grid",
                placeItems: "center",
                fontFamily: MONO,
                fontWeight: 500,
                fontSize: 56,
                color: W,
                flex: "none",
                transform: `scale(${lerp(0.4, 1, eo(pr(t, a + 0.05, 0.3)))})`,
              }}
            >
              {n}
            </div>
            <SlamText t={t} a={a} size={size}>
              {children}
            </SlamText>
          </div>
        </Glass>
      </AbsoluteFill>
    </>
  );
};

// ---------------- the app ui (real copy from web/src/pages/app.html) ----------------
const CX = [150, 700, 1250];
const CY = 240;
const CW = 520;
const CH = 560;
const IX = 96; // content column inside a card
const IW = CW - IX - 30;

type St = "open" | "off" | "done";
// the glass stays opaque (a faded glass lets the unblurred backdrop through); a disabled step dims its contents instead,
// and `hide` (0..1) clears the contents while an overlay panel sits on the card, so nothing reads through that panel.
// safe because no Glass ever sits inside a card.
const Card: React.FC<{ i: number; n: string; title: string; text: string; st: St; o?: number; dy?: number; hide?: number; children?: React.ReactNode }> = ({ i, n, title, text, st, o = 1, dy = 0, hide = 0, children }) => {
  const dim = (st === "off" ? 0.42 : 1) * (1 - c01(hide));
  return (
  <Glass x={CX[i]} y={CY + dy} w={CW} h={CH} r={28} tint={0.34} o={o}>
    {dim > 0.001 ? (
    <div style={{ position: "absolute", inset: 0, opacity: dim < 1 ? dim : undefined }}>
    <div
      style={{
        position: "absolute",
        left: 28,
        top: 30,
        width: 50,
        height: 50,
        borderRadius: "50%",
        border: "2px solid #fff",
        display: "grid",
        placeItems: "center",
        fontFamily: MONO,
        fontWeight: 500,
        fontSize: 19,
        background: st === "done" ? "#fff" : "transparent",
        color: st === "done" ? "#000" : "#fff",
      }}
    >
      {n}
    </div>
    <div style={{ position: "absolute", left: IX, top: 34, width: IW, fontFamily: SAT, fontWeight: 900, fontSize: 34, lineHeight: 1.02, letterSpacing: "-0.04em", color: W }}>{title}</div>
    <div style={{ position: "absolute", left: IX, top: title.length > 20 ? 116 : 84, width: IW, fontFamily: SAT, fontWeight: 500, fontSize: 18, lineHeight: 1.5, color: DIM }}>{text}</div>
    {children}
    </div>
    ) : null}
  </Glass>
  );
};
// a control placed in a card's content column
const At: React.FC<{ top: number; left?: number; w?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ top, left = IX, w, children, style }) => (
  <div style={{ position: "absolute", left, top, width: w, ...style }}>{children}</div>
);
const Drop: React.FC<{ txt: string; ready?: boolean; over?: number; filled?: number }> = ({ txt, ready, over = 0, filled = 0 }) => (
  <div
    style={{
      height: 100,
      borderRadius: 18,
      border: `1.5px ${over > 0.5 || filled > 0.5 ? "solid" : "dashed"} rgba(255,255,255,${ready || over > 0 ? 0.6 : 0.3})`,
      background: `rgba(255,255,255,${0.06 * over + 0.08 * filled})`,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      textAlign: "center",
      padding: "0 18px",
      fontFamily: SAT,
      fontWeight: 700,
      fontSize: 16,
      color: ready || over > 0 ? W : MUTE,
    }}
  >
    {txt}
  </div>
);
const Field: React.FC<{ children?: React.ReactNode; ph?: string; h?: number; mono?: boolean; fs?: number; focus?: number; caret?: boolean; t?: number }> = ({ children, ph, h = 56, mono = true, fs = 15, focus = 0, caret, t = 0 }) => (
  <div
    style={{
      height: h,
      borderRadius: 16,
      border: `1px solid rgba(255,255,255,${0.16 + 0.5 * focus})`,
      background: "rgba(0,0,0,.35)",
      display: "flex",
      alignItems: "center",
      padding: "0 16px",
      fontFamily: mono ? MONO : SAT,
      fontWeight: 500,
      fontSize: fs,
      color: children ? W : "rgba(255,255,255,.5)",
      whiteSpace: "nowrap",
      overflow: "hidden",
    }}
  >
    {children || ph}
    {caret && Math.floor(t * 3) % 2 === 0 ? <span style={{ display: "inline-block", width: 2, height: fs * 1.2, background: "#fff", marginLeft: 2 }} /> : null}
  </div>
);
const Out: React.FC<{ children: React.ReactNode; o?: number; fs?: number }> = ({ children, o = 1, fs = 18 }) => (
  <div style={{ fontFamily: SAT, fontWeight: 500, fontSize: fs, lineHeight: 1.45, color: W, opacity: o }}>{children}</div>
);
const MonoNote: React.FC<{ children: React.ReactNode; o?: number }> = ({ children, o = 1 }) => (
  <div style={{ fontFamily: MONO, fontWeight: 500, fontSize: 15, lineHeight: 1.5, color: "rgba(255,255,255,.72)", opacity: o }}>{children}</div>
);
const Link: React.FC<{ children: React.ReactNode; mono?: boolean }> = ({ children, mono }) => (
  <span style={{ textDecoration: "underline", textUnderlineOffset: 3, fontFamily: mono ? MONO : undefined }}>{children}</span>
);

// the app's chrome: wordmark top left, tabs under it
const AppTop: React.FC<{ tab: number }> = ({ tab }) => (
  <>
    <div style={{ position: "absolute", left: 150, top: 70 }}><Wordmark width={210} draw={1} stroke={9} /></div>
    <Glass x={150} y={146} w={318} h={66} r={999} tint={0.3}>
      <div
        style={{
          position: "absolute",
          top: 6,
          left: lerp(6, 182, tab),
          width: lerp(170, 130, tab),
          height: 54,
          borderRadius: 999,
          background: "#fff",
        }}
      />
      <div style={{ position: "absolute", top: 6, left: 6, width: 170, height: 54, display: "grid", placeItems: "center", fontFamily: SAT, fontWeight: 700, fontSize: 17, color: tab < 0.5 ? "#000" : "rgba(255,255,255,.7)" }}>Open a vault</div>
      <div style={{ position: "absolute", top: 6, left: 182, width: 130, height: 54, display: "grid", placeItems: "center", fontFamily: SAT, fontWeight: 700, fontSize: 17, color: tab >= 0.5 ? "#000" : "rgba(255,255,255,.7)" }}>Withdraw</div>
    </Glass>
  </>
);

// click targets (ui space)
const P = {
  make: [347, 462],
  dl: [903, 552],
  drop: [993, 650],
  connect: [1468, 406],
  amt: [1500, 492],
  lockBtn: [1418, 578],
  confirm: [1672, 752],
  tabWd: [397, 179],
  wdDrop: [443, 518],
  wdTo: [993, 504],
  wdGo: [1473, 462],
} as const;

// =====================================================================================
// 1. rumour opener (b0-8): glass post cards, then "Rumor or not," on glass
// =====================================================================================
const VERIFIED = "M20.4 11c0-1.3-.8-2.5-2-3 .4-1.3.1-2.7-.8-3.6-.9-.9-2.3-1.2-3.6-.8-.5-1.2-1.7-2-3-2s-2.5.8-3 2c-1.3-.4-2.7-.1-3.6.8-.9.9-1.2 2.3-.8 3.6-1.2.5-2 1.7-2 3s.8 2.5 2 3c-.4 1.3-.1 2.7.8 3.6.9.9 2.3 1.2 3.6.8.5 1.2 1.7 2 3 2s2.5-.8 3-2c1.3.4 2.7.1 3.6-.8.9-.9 1.2-2.3.8-3.6 1.2-.5 2-1.7 2-3Zm-10.6 4.4-3.7-3.7 1.4-1.4 2.3 2.3 4.9-5.4 1.5 1.3-6.4 6.9Z";
const Post: React.FC<{ x: number; y: number; w: number; o: number; s: number; rot?: number; pfp: string; name: string; handle: string; reply?: string; children: React.ReactNode }> = ({
  x,
  y,
  w,
  o,
  s,
  rot = 0,
  pfp,
  name,
  handle,
  reply,
  children,
}) => (
  <Glass x={x} y={y} w={w} r={30} tint={0.42} o={o} s={s} pad="34px 40px 38px" style={{ transform: `rotate(${rot}deg) scale(${s})` }}>
    <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
      <Pfp src={pfp} size={84} />
      <div style={{ fontFamily: "Inter", lineHeight: 1.2 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 600, fontSize: 30, color: W }}>
          {name}
          <svg width={30} height={30} viewBox="0 0 22 22">
            <path d={VERIFIED} fill="#fff" />
          </svg>
        </div>
        <div style={{ fontWeight: 500, fontSize: 24, color: MUTE }}>@{handle}</div>
      </div>
      <Img src={img("x-white.svg")} style={{ marginLeft: "auto", width: 34, height: 34 }} />
    </div>
    {reply ? <div style={{ marginTop: 22, fontFamily: "Inter", fontWeight: 500, fontSize: 24, color: MUTE }}>Replying to <span style={{ color: W }}>@{reply}</span></div> : null}
    <div style={{ marginTop: reply ? 10 : 24, fontFamily: "Inter", fontWeight: 600, letterSpacing: "-0.015em", color: W }}>{children}</div>
  </Glass>
);

const Rumor: React.FC<{ t: number }> = ({ t }) => {
  const b0 = bt(S.rumor);
  const A = { word: b0, elon: bt(1.5), poly: bt(3), not: bt(5.5), line2: bt(6.75) };
  const cards = t >= A.elon && t < A.not;
  const cam = springCam(t, [
    [A.elon, 720, 480, 1.0],
    [A.poly, 960, 560, 0.96],
    [bt(4.3), 1290, 690, 1.42],
  ]);
  const [sx, sy] = shakes(t, [
    [0, 18, 6],
    [A.not, 26, 7],
  ]);
  if (t < A.elon) {
    // "Rumors." on glass over the rings
    const g = enter(t, 0, 0.3);
    return (
      <>
        <Back t={t} rows={0.06} rain={0.6} />
        <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px) scale(${punch(t, [0.02], 1.06, 0.4)})` }}>
          <Glow x={960} y={540} size={1500} o={0.16} />
          <Rings t={t} size={1100} spin={1.3} />
          <Glass x={260} y={300} w={1400} h={480} r={44} tint={0.26} o={g.o} s={lerp(1.15, 1, g.e)}>
            <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center" }}>
              <SlamText t={t} a={0} size={330}>
                Rumors.
              </SlamText>
            </div>
          </Glass>
        </AbsoluteFill>
      </>
    );
  }
  if (cards) {
    const ge = enter(t, A.elon, 0.32);
    const gp = enter(t, A.poly, 0.32);
    const hl = c01((t - bt(4.1)) / 0.25);
    return (
      <>
        <Back t={t} rows={0.12} rain={0.85} />
        <div style={{ ...camStyle(cam, 0.8), transform: `translate(${sx}px, ${sy}px) ${camStyle(cam, 0.8).transform}` }}>
          <Glow x={760} y={420} size={1200} o={0.2} />
          <Glow x={1300} y={760} size={1100} o={0.16} />
          <Rings t={t} size={900} x={-60} y={-20} spin={0.9} />
          <Post x={lerp(-260, 170, ge.e)} y={170} w={1000} o={ge.o} s={1} rot={lerp(-6, -2, ge.e)} pfp="pfp-elonmusk.jpg" name="Elon Musk" handle="elonmusk" reply="franzbruckhoff">
            <span style={{ fontSize: 66, lineHeight: 1.12 }}>I’ve heard this from a few people</span>
          </Post>
          {t >= A.poly ? (
            <Post x={lerp(2000, 780, gp.e)} y={470} w={1040} o={gp.o} s={1} rot={lerp(5, 1.5, gp.e)} pfp="pfp-Polymarket.jpg" name="Polymarket" handle="Polymarket">
              <span style={{ fontSize: 40, lineHeight: 1.3, color: "rgba(255,255,255,.8)" }}>
                BREAKING: Elon Musk reveals he’s heard from multiple people that a frontier AI lab{" "}
                <span style={{ color: W, background: `linear-gradient(90deg, rgba(255,255,255,.22) ${hl * 100}%, transparent ${hl * 100}%)`, borderRadius: 6, padding: "0 4px" }}>may have cracked 2048-bit RSA</span>{" "}
                encryption.
              </span>
            </Post>
          ) : null}
        </div>
      </>
    );
  }
  // "Rumor or not," + "check your wallet." on one glass slab
  const g = enter(t, A.not, 0.3);
  return (
    <>
      <Back t={t} rows={0.06} rain={0.7} />
      <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px) scale(${punch(t, [A.not, A.line2], 1.05, 0.36)})` }}>
        <Glow x={960} y={540} size={1600} o={0.18} />
        <Rings t={t} size={1160} spin={1.6} y={0} />
        <Glass x={200} y={270} w={1520} h={540} r={48} tint={0.26} o={g.o} s={lerp(1.12, 1, g.e)}>
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 46 }}>
            <SlamText t={t} a={A.not} size={210}>
              Rumor or not,
            </SlamText>
            <div style={{ height: 96 }}>
              <SlamText t={t} a={A.line2} size={96} weight={700} color="rgba(255,255,255,.86)" from={1.5} blur={10}>
                check your wallet.
              </SlamText>
            </div>
          </div>
        </Glass>
      </AbsoluteFill>
    </>
  );
};

// =====================================================================================
// 2. the wallet checker (b8-17): the site's hero checker under the rings, a live read
// =====================================================================================
const Checker: React.FC<{ t: number }> = ({ t }) => {
  const T = (b: number) => bt(S.check + b);
  const clickIn = T(0.75);
  const paste = T(1.2);
  const clickGo = T(2.5);
  const result = T(3.75);
  const cam = springCam(t, [
    [T(0), 960, 610, 1.0],
    [T(0.55), 760, 740, 1.6],
    [T(2.05), 1080, 745, 1.62],
    [T(3.6), 920, 800, 1.75],
    [T(6.0), 960, 650, 1.18],
  ]);
  const cur = cursorAt(t, [
    [T(0), 1640, 1060],
    [clickIn, 700, 742],
    [clickGo - 0.05, 1262, 742],
    [T(4.6), 1340, 900],
  ]);
  const lock = pr(t, clickGo + 0.08, 0.55);
  const reading = t >= clickGo && t < result;
  const g = enter(t, T(0), 0.3);
  const addr = t < paste ? "" : scramble(F.check.address, t, paste, 0.004, 0.03);
  const [sx, sy] = shakes(t, [[result, 12, 5]]);
  return (
    <>
      <Back t={t} rows={0.07} rain={0.9} />
      <div style={{ ...camStyle(cam), transform: `translate(${sx}px, ${sy}px) ${camStyle(cam).transform}` }}>
        <Glow x={960} y={380} size={1100} o={0.22 + 0.12 * eo(lock)} />
        <Glow x={960} y={760} size={1300} o={0.12} />
        <Rings t={t} size={560} y={-190} lock={lock} spin={0.9} />
        <Glass x={520} y={612} w={880} h={t >= result ? 262 : 232} r={28} tint={0.3} o={g.o} s={lerp(1.08, 1, g.e)} pad="22px 22px 18px 26px">
          <div style={{ fontFamily: SAT, fontWeight: 700, fontSize: 19, color: "rgba(255,255,255,.86)", marginBottom: 14 }}>See what one curve key is guarding</div>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                flex: 1,
                height: 62,
                borderRadius: 999,
                border: `1px solid rgba(255,255,255,${t >= clickIn ? 0.6 : 0.16})`,
                background: "rgba(0,0,0,.35)",
                display: "flex",
                alignItems: "center",
                padding: "0 22px",
                fontFamily: MONO,
                fontWeight: 500,
                fontSize: 17.5,
                color: addr ? W : "rgba(255,255,255,.5)",
                whiteSpace: "nowrap",
                overflow: "hidden",
              }}
            >
              {addr || "Paste an Elysium address, 0x…"}
              {t >= clickIn && t < clickGo && Math.floor(t * 3) % 2 === 0 ? <span style={{ display: "inline-block", width: 2, height: 22, background: "#fff", marginLeft: 2 }} /> : null}
            </div>
            <div style={{ width: 62, height: 62, borderRadius: "50%", background: "#fff", display: "grid", placeItems: "center", color: "#000", flex: "none", transform: `scale(${1 - 0.1 * pressAt(t, clickGo)})` }}>
              <Icon name="arrow-up" size={24} rot={90} />
            </div>
          </div>
          <div style={{ marginTop: 14, display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: "6px 16px" }}>
            {t < clickGo ? (
              <span style={{ fontFamily: MONO, fontSize: 15, color: "rgba(255,255,255,.62)" }}>No wallet connection needed. Read only.</span>
            ) : reading ? (
              <span style={{ fontFamily: MONO, fontSize: 15, color: "rgba(255,255,255,.62)" }}>Reading the chain…</span>
            ) : (
              <>
                <SlamText t={t} a={result} size={56} from={1.6} blur={10} style={{ letterSpacing: "-0.04em" }}>
                  {F.check.usd}
                </SlamText>
                <span style={{ fontFamily: SAT, fontWeight: 700, fontSize: 21, color: W, opacity: c01((t - result - 0.08) / 0.1) }}>behind one curve key</span>
                <span style={{ fontFamily: MONO, fontWeight: 500, fontSize: 15, color: "rgba(255,255,255,.62)", opacity: c01((t - result - 0.16) / 0.1) }}>{F.check.hype} HYPE</span>
              </>
            )}
          </div>
        </Glass>
        <div style={{ position: "absolute", left: 0, right: 0, top: 902, display: "flex", justifyContent: "center", gap: 14, opacity: g.o }}>
          <Btn icon={<Icon name="lock-simple" size={22} />}>Open a vault</Btn>
          <Btn ghost>How it works</Btn>
        </div>
        <Ripple t={t} t0={clickIn} x={700} y={742} />
        <Ripple t={t} t0={clickGo} x={1262} y={742} />
        <Cursor x={cur.x} y={cur.y} press={Math.max(pressAt(t, clickIn), pressAt(t, clickGo))} s={1 / Math.sqrt(cam.z)} />
      </div>
      {t >= result ? (
        <div style={{ position: "absolute", left: 60, bottom: 46, fontFamily: MONO, fontWeight: 500, fontSize: 22, color: "rgba(255,255,255,.7)", opacity: c01((t - result - 0.3) / 0.15) }}>{F.check.when}</div>
      ) : null}
    </>
  );
};

// =====================================================================================
// the app, open tab (b16-40): make your key, back it up, lock your HYPE
// =====================================================================================
const T_MAKE = (b: number) => bt(S.make + b);
const T_SAVE = (b: number) => bt(S.save + b);
const T_LOCK = (b: number) => bt(S.lock + b);
// event times
const E = {
  makeClick: T_MAKE(2.5),
  keySlam: T_MAKE(4.6),
  vaultShown: T_MAKE(5.2),
  dlClick: T_SAVE(2.3),
  saved: T_SAVE(3.3),
  grab: T_SAVE(4.0),
  dropIn: T_SAVE(5.0),
  matches: T_SAVE(5.2),
  connect: T_LOCK(1.85),
  amtClick: T_LOCK(2.35),
  lockClick: T_LOCK(3.25),
  sheetIn: T_LOCK(3.45),
  confirm: T_LOCK(4.75),
  locked: T_LOCK(5.0),
  lockOut: T_LOCK(6.6),
};

const OpenTab: React.FC<{ t: number; phase: "make" | "save" | "lock" }> = ({ t, phase }) => {
  const st1: St = t >= E.vaultShown ? "done" : "open";
  const st2: St = t < E.vaultShown ? "off" : t >= E.matches ? "done" : "open";
  const st3: St = t < E.matches ? "off" : t >= E.locked ? "done" : "open";
  // file chip: pops from the download button, saves, gets dragged into the drop zone
  const chipT = t - E.dlClick;
  const chipOn = t >= E.dlClick + 0.05 && t < E.dropIn + 0.25;
  const curSave: CurKey[] = [
    [T_SAVE(1.5), 1020, 760],
    [E.dlClick, P.dl[0], P.dl[1]],
    [E.grab - 0.02, 1004, 222],
    [E.dropIn, P.drop[0], P.drop[1]],
    [T_SAVE(7.5), 1150, 760],
  ];
  const cs = cursorAt(t, curSave, 0.4);
  // while dragging, the chip rides the cursor
  const dragging = t >= E.grab && t < E.dropIn;
  const chipPos = dragging ? { x: cs.x - 4, y: cs.y - 26 } : t >= E.dropIn ? { x: P.drop[0] - 4, y: P.drop[1] - 26 } : { x: 1004, y: lerp(P.dl[1] - 10, 196, eo(pr(t, E.dlClick + 0.05, 0.35))) };
  const chipScale = t >= E.dropIn ? lerp(1, 0.4, eo(pr(t, E.dropIn, 0.22))) : lerp(0.5, 1, eo(pr(t, E.dlClick + 0.05, 0.3)));
  const chipO = t >= E.dropIn ? 1 - pr(t, E.dropIn + 0.05, 0.18) : c01((t - E.dlClick - 0.05) / 0.08);
  const saveBar = cio(pr(t, E.dlClick + 0.25, E.saved - E.dlClick - 0.25));
  // amount: "1" (the app default) is replaced by 0.1
  const amt = t < E.amtClick + 0.12 ? "1" : typed(F.lock, t, E.amtClick + 0.12, 0.07);
  const connected = t >= E.connect + 0.15;
  // the vault locking: rings slam flat around the chrome key
  const lockP = pr(t, E.locked, 0.3);
  // hash chains burst out of "Make my key"
  const burst = phase === "make" && t >= E.makeClick && t < E.keySlam + 0.05;
  const collapse = pr(t, E.keySlam - 0.36, 0.36);
  // card 3 under the approve panel, then under the locked panel: cleared within 3 frames of the panel arriving,
  // back as the locked panel fades (same window as its fade below)
  const hide3 = phase === "lock" && t >= E.sheetIn ? pr(t, E.sheetIn, 0.1) * (1 - pr(t, E.lockOut - 0.32, 0.26)) : 0;
  return (
    <>
      <AppTop tab={0} />
      {burst ? (
        <div style={{ position: "absolute", left: -400, top: 0, width: 2720, height: 1080 }}>
          <HashRows t={t} t0={E.makeClick} expand={pr(t, E.makeClick, 0.32)} collapse={collapse} opacity={0.75} lit={c01((t - E.makeClick) / 0.12)} />
        </div>
      ) : null}
      <Card i={0} n="1" title="Make your key" text="A one-time key built from hashes, made right here in your browser, with no curve and no seed phrase." st={st1}>
        <At top={192}>
          <Btn h={60} fs={19} disabled={t >= E.vaultShown} press={pressAt(t, E.makeClick)} icon={<Icon name="key" size={22} />}>
            Make my key
          </Btn>
        </At>
        {t >= E.vaultShown ? (
          <At top={278} w={IW}>
            <Out o={c01((t - E.vaultShown) / 0.1)}>
              Your vault: <Link mono>{F.vaultShort}</Link>
            </Out>
          </At>
        ) : null}
      </Card>
      <Card i={1} n="2" title="Back it up, then prove it" text="Download the key file, then drop it back in. The deposit step opens once the backup checks out." st={st2}>
        <At top={214} w={IW}>
          <div style={{ height: 52, borderRadius: 16, border: "1px solid rgba(255,255,255,.16)", display: "flex", alignItems: "center", padding: "0 16px", fontFamily: SAT, fontWeight: 700, fontSize: 16 }}>Add a password (optional)</div>
        </At>
        <At top={282}>
          <Btn h={60} fs={19} press={pressAt(t, E.dlClick)} icon={<Icon name="arrow-up" size={22} rot={180} />}>
            Download key file
          </Btn>
        </At>
        <At top={360} w={IW}>
          <Drop txt="Drop the key file here, or tap to choose it" ready={t >= E.saved} over={t >= E.dropIn - 0.25 && t < E.dropIn + 0.1 ? 1 : 0} filled={t >= E.matches ? 1 : 0} />
        </At>
        <At top={476} w={IW}>
          {t >= E.matches ? (
            <MonoNote o={c01((t - E.matches) / 0.08)}>Matches. Your key file is ready.</MonoNote>
          ) : t >= E.saved ? (
            <MonoNote o={c01((t - E.saved) / 0.08)}>Saved? Now drop that file back in to prove it.</MonoNote>
          ) : null}
        </At>
      </Card>
      <Card i={2} n="3" title="Lock your HYPE" text="Your wallet sends HYPE into your vault." st={st3} hide={hide3}>
        <At top={136}>
          <Btn h={60} fs={19} ghost press={pressAt(t, E.connect)} style={connected ? { boxShadow: "inset 0 0 0 1.5px rgba(255,255,255,.55)" } : undefined}>
            Connect your wallet {connected ? <span style={{ fontFamily: MONO, fontWeight: 500, fontSize: 15, opacity: c01((t - E.connect - 0.15) / 0.08) }}>{F.short(F.you)}</span> : null}
          </Btn>
        </At>
        <At top={216} w={IW}>
          <div style={{ height: 72, borderRadius: 18, border: `1px solid rgba(255,255,255,${t >= E.amtClick && t < E.lockClick ? 0.6 : 0.16})`, background: "rgba(0,0,0,.35)", display: "flex", alignItems: "center", gap: 10, padding: "0 20px" }}>
            <span style={{ flex: 1, fontFamily: SAT, fontWeight: 900, fontSize: 36, letterSpacing: "-0.03em", color: W, background: t >= E.amtClick && t < E.amtClick + 0.12 ? "rgba(255,255,255,.25)" : undefined }}>{amt}</span>
            <span style={{ fontFamily: MONO, fontWeight: 500, fontSize: 16, color: MUTE }}>HYPE</span>
          </div>
        </At>
        <At top={308}>
          <Btn h={60} fs={19} disabled={t >= E.lockClick && t < E.locked} press={pressAt(t, E.lockClick)} icon={<Icon name="lock-simple" size={22} />}>
            Lock it
          </Btn>
        </At>
        <At top={392} w={IW}>
          {t >= E.lockOut - 0.3 ? (
            <Out o={c01((t - E.lockOut + 0.3) / 0.1)}>
              <b style={{ fontWeight: 900 }}>{F.lock} HYPE is in your vault.</b> <Link>See it on the explorer ↗</Link>
            </Out>
          ) : null}
        </At>
      </Card>
      {/* the key file, as a glass chip */}
      {chipOn ? (
        <div style={{ position: "absolute", left: chipPos.x - 210, top: chipPos.y - 40, transform: `scale(${chipScale})`, transformOrigin: "210px 40px" }}>
          <Glass x={0} y={0} w={420} h={80} r={20} tint={0.5} o={chipO}>
            <div style={{ position: "absolute", left: 18, top: 16, display: "flex", alignItems: "center", gap: 12 }}>
              <Icon name="key" size={22} color="#fff" />
              <span style={{ fontFamily: MONO, fontWeight: 500, fontSize: 19, color: W }}>{F.file}</span>
            </div>
            <div style={{ position: "absolute", left: 18, right: 18, bottom: 14, height: 5, borderRadius: 3, background: "rgba(255,255,255,.18)" }}>
              <div style={{ width: `${saveBar * 100}%`, height: "100%", borderRadius: 3, background: "#fff" }} />
            </div>
          </Glass>
        </div>
      ) : null}
      {/* 30 chains collapse into the key; the key stands on card 1 for a beat */}
      {phase === "make" && t >= E.keySlam ? (
        (() => {
          const k = slam(t, E.keySlam, 1.8, 12, 0.3);
          const away = ei(pr(t, E.vaultShown - 0.05, 0.25));
          return <GlassMark t={t} size={lerp(220, 100, away)} x={CX[0] + 260 - 960} y={240 + 420 - 540} s={k.s} blur={k.b} o={k.o * (1 - away)} glint={pr(t, E.keySlam + 0.1, 0.5)} />;
        })()
      ) : null}
      {phase === "make" && t >= E.keySlam - 0.6 && t < E.keySlam ? (
        <>
          <Glass x={CX[0] + 150} y={590} w={330} h={70} r={999} tint={0.45} o={c01((t - E.makeClick - 0.3) / 0.08)}>
            <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontFamily: MONO, fontWeight: 500, fontSize: 24 }}>30 hash chains</div>
          </Glass>
        </>
      ) : null}
      {/* locking: a frosted panel covers card 3, the rings slam concentric around the chrome key on it */}
      {phase === "lock" && t >= E.locked && t < E.lockOut ? (
        (() => {
          const fade = 1 - pr(t, E.lockOut - 0.32, 0.26);
          return (
            <>
              <Glass x={CX[2] + 10} y={CY + 10} w={CW - 20} h={CH - 20} r={24} tint={0.62} o={c01((t - E.locked) / 0.05) * fade} s={lerp(1.06, 1, eo(lockP))} />
              <Rings t={t} size={430} x={CX[2] + CW / 2 - 960} y={CY + CH / 2 - 540} lock={lockP} spin={0.6} scale={lerp(1.7, 1, eo(lockP))} opacity={fade} />
              <GlassMark t={t} size={180} x={CX[2] + CW / 2 - 960} y={CY + CH / 2 - 540} s={lerp(2, 1, eo(lockP))} o={fade} glint={pr(t, E.locked + 0.1, 0.5)} />
            </>
          );
        })()
      ) : null}
    </>
  );
};

const MakeScene: React.FC<{ t: number }> = ({ t }) => {
  const a = T_MAKE(1.5);
  const cam = springCam(t, [
    [a, 960, 560, 0.94],
    [T_MAKE(2.0), 420, 500, 1.85],
    [E.keySlam - 0.3, 520, 520, 1.25],
    [E.vaultShown, 420, 470, 1.85],
    [T_MAKE(7.0), 760, 520, 1.15],
  ]);
  const cur = cursorAt(t, [
    [a, 900, 980],
    [E.makeClick, P.make[0], P.make[1]],
    [T_MAKE(4.0), 520, 700],
    [T_MAKE(7.6), 760, 760],
  ]);
  const [sx, sy] = shakes(t, [
    [E.makeClick, 10, 4],
    [E.keySlam, 30, 8],
  ]);
  const flash = t >= E.keySlam ? 1 - pr(t, E.keySlam, 0.12) : 0;
  return (
    <>
      <Back t={t} rows={0.07} rain={0.8} />
      <div style={{ ...camStyle(cam), transform: `translate(${sx}px, ${sy}px) ${camStyle(cam).transform}` }}>
        <Glow x={960} y={560} size={1700} o={0.13} />
        <Glow x={420} y={480} size={900} o={0.2} />
        <Rings t={t} size={980} y={20} spin={0.5} opacity={0.75} />
        <OpenTab t={t} phase="make" />
        <Ripple t={t} t0={E.makeClick} x={P.make[0]} y={P.make[1]} dark />
        <Cursor x={cur.x} y={cur.y} press={pressAt(t, E.makeClick)} s={1 / Math.sqrt(cam.z)} />
      </div>
      {flash > 0 ? <AbsoluteFill style={{ background: "#fff", opacity: flash * 0.85 }} /> : null}
    </>
  );
};

const SaveScene: React.FC<{ t: number }> = ({ t }) => {
  const a = T_SAVE(1.5);
  const cam = springCam(t, [
    [a, 900, 560, 1.0],
    [T_SAVE(1.8), 960, 520, 1.65],
    [E.dlClick + 0.15, 990, 440, 1.55],
    [E.matches, 960, 690, 2.05],
  ]);
  const cur = cursorAt(t, [
    [a, 1020, 820],
    [E.dlClick, P.dl[0], P.dl[1]],
    [E.grab - 0.02, 1004, 222],
    [E.dropIn, P.drop[0], P.drop[1]],
    [T_SAVE(7.5), 1150, 760],
  ], 0.4);
  const dragging = t >= E.grab && t < E.dropIn;
  const [sx, sy] = shakes(t, [[E.matches, 12, 5]]);
  return (
    <>
      <Back t={t} rows={0.07} rain={0.8} />
      <div style={{ ...camStyle(cam), transform: `translate(${sx}px, ${sy}px) ${camStyle(cam).transform}` }}>
        <Glow x={960} y={560} size={1700} o={0.13} />
        <Glow x={960} y={520} size={900} o={0.22} />
        <Rings t={t} size={980} y={20} spin={0.5} opacity={0.75} />
        <OpenTab t={t} phase="save" />
        <Ripple t={t} t0={E.dlClick} x={P.dl[0]} y={P.dl[1]} dark />
        <Ripple t={t} t0={E.dropIn} x={P.drop[0]} y={P.drop[1]} size={200} />
        <Cursor x={cur.x} y={cur.y} press={Math.max(pressAt(t, E.dlClick), dragging ? 1 : 0, pressAt(t, E.grab))} s={1 / Math.sqrt(cam.z)} />
      </div>
    </>
  );
};

// the wallet's approve sheet: a generic evm confirm panel in our glass (no wallet brand)
const Sheet: React.FC<{ t: number }> = ({ t }) => {
  const inP = eo(pr(t, E.sheetIn, 0.2));
  const outP = Math.pow(pr(t, E.confirm + 0.02, 0.1), 2); // gone by the time the vault locks
  if (t < E.sheetIn || t >= E.locked || outP >= 1) return null;
  const x = lerp(2000, 1240, inP) + outP * 900;
  return (
    <Glass x={x} y={170} w={500} h={660} r={30} tint={0.55} o={1} style={{ transform: `rotate(${lerp(6, 0, inP)}deg)` }}>
      <div style={{ position: "absolute", left: 30, right: 30, top: 44, textAlign: "center", fontFamily: SAT, fontWeight: 700, fontSize: 30 }}>Confirm transaction</div>
      <div style={{ position: "absolute", left: 60, right: 60, top: 116, height: 54, borderRadius: 999, border: "1px solid rgba(255,255,255,.18)", display: "grid", placeItems: "center", fontFamily: MONO, fontSize: 18, color: DIM }}>{F.site}</div>
      <div style={{ position: "absolute", left: 20, right: 20, top: 236, display: "flex", alignItems: "center", justifyContent: "center", gap: 16 }}>
        <HypeMark size={60} />
        <span style={{ fontFamily: SAT, fontWeight: 900, fontSize: 66, letterSpacing: "-0.04em", whiteSpace: "nowrap" }}>−{F.lock} HYPE</span>
      </div>
      <div style={{ position: "absolute", left: 30, right: 30, top: 352, textAlign: "center", fontFamily: MONO, fontSize: 17, color: MUTE }}>to your vault {F.vaultShort}</div>
      <div style={{ position: "absolute", left: 30, right: 30, top: 392, textAlign: "center", fontFamily: MONO, fontSize: 17, color: MUTE }}>Elysium</div>
      <div style={{ position: "absolute", left: 30, right: 30, bottom: 34, display: "flex", gap: 16 }}>
        <div style={{ flex: 1, height: 64, borderRadius: 999, boxShadow: "inset 0 0 0 1.5px rgba(255,255,255,.3)", display: "grid", placeItems: "center", fontFamily: SAT, fontWeight: 700, fontSize: 20 }}>Cancel</div>
        <div style={{ flex: 1, height: 64, borderRadius: 999, background: "#fff", color: "#000", display: "grid", placeItems: "center", fontFamily: SAT, fontWeight: 700, fontSize: 20, transform: `scale(${1 - 0.08 * pressAt(t, E.confirm)})` }}>Confirm</div>
      </div>
    </Glass>
  );
};

const LockScene: React.FC<{ t: number }> = ({ t }) => {
  const a = T_LOCK(1.5);
  const cam = springCam(t, [
    [a, 1250, 540, 1.2],
    [Math.max(a, E.connect - 0.3), 1500, 480, 1.72],
    [E.lockClick - 0.05, 1480, 560, 1.6],
    [E.sheetIn + 0.1, 1500, 520, 1.42],
    [E.locked, 1510, 520, 1.5],
    [E.lockOut - 0.3, 1500, 640, 2.0],
  ]);
  const cur = cursorAt(t, [
    [a, 1400, 540],
    [E.connect, P.connect[0], P.connect[1]],
    [E.amtClick, P.amt[0], P.amt[1]],
    [E.lockClick, P.lockBtn[0], P.lockBtn[1]],
    [E.confirm, P.confirm[0], P.confirm[1]],
    [T_LOCK(7.5), 1700, 880],
  ], 0.36);
  const [sx, sy] = shakes(t, [[E.locked, 34, 9]]);
  const flash = t >= E.locked ? 1 - pr(t, E.locked, 0.12) : 0;
  const clicks = [E.connect, E.amtClick, E.lockClick, E.confirm];
  return (
    <>
      <Back t={t} rows={0.07} rain={0.8} />
      <div style={{ ...camStyle(cam), transform: `translate(${sx}px, ${sy}px) ${camStyle(cam).transform}` }}>
        <Glow x={960} y={560} size={1700} o={0.13} />
        <Glow x={1500} y={520} size={1000} o={0.22} />
        <Rings t={t} size={980} y={20} spin={0.5} opacity={t >= E.locked && t < E.lockOut - 0.3 ? 0.2 : 0.75} />
        <OpenTab t={t} phase="lock" />
        <Sheet t={t} />
        {clicks.map((c, i) => (
          <Ripple key={i} t={t} t0={c} x={[P.connect, P.amt, P.lockBtn, P.confirm][i][0]} y={[P.connect, P.amt, P.lockBtn, P.confirm][i][1]} dark={i === 2 || i === 3} />
        ))}
        <Cursor x={cur.x} y={cur.y} press={Math.max(...clicks.map((c) => pressAt(t, c)))} s={1 / Math.sqrt(cam.z)} />
      </div>
      {flash > 0 ? <AbsoluteFill style={{ background: "#fff", opacity: flash * 0.8 }} /> : null}
    </>
  );
};

// =====================================================================================
// 6. withdraw (b40-50): load the key, name the wallet, sign once; a copy is rejected
// =====================================================================================
const T_WD = (b: number) => bt(S.wd + b);
const W6 = {
  tab: T_WD(0.6),
  dropIn: T_WD(1.9),
  bal: T_WD(2.1),
  toClick: T_WD(3.05),
  paste: T_WD(3.3),
  goClick: T_WD(4.2),
  sig: T_WD(4.5),
  copy: T_WD(6.5),
  rej: bt(S.rej),
  back: bt(S.back),
  sent: bt(S.back) + 0.02,
};

const WdTab: React.FC<{ t: number }> = ({ t }) => {
  const swap = eo(pr(t, W6.tab + 0.05, 0.3));
  const s1: St = t >= W6.bal ? "done" : "open";
  const s2: St = t < W6.bal ? "off" : t >= W6.paste ? "done" : "open";
  const s3: St = t < W6.bal ? "off" : t >= W6.sent ? "done" : "open";
  const dragging = t >= W6.tab + 0.35 && t < W6.dropIn;
  const cur = wdCursor(t);
  const to = t < W6.paste ? "" : scramble(F.you, t, W6.paste, 0.004, 0.03);
  if (t < W6.tab + 0.05) return <OpenTabStatic t={t} />;
  return (
    <>
      <AppTop tab={swap} />
      <Card i={0} n="1" title="Load your key file" text="It stays in this browser. We only read which vault it opens." st={s1} o={swap} dy={(1 - swap) * 40}>
        <At top={150} w={IW}>
          <Field ph="Key file password, if you set one" />
        </At>
        <At top={222} w={IW}>
          <Drop txt="Drop your key file here, or tap to choose it" ready over={dragging && t > W6.dropIn - 0.25 ? 1 : 0} filled={t >= W6.dropIn ? 1 : 0} />
        </At>
        {t >= W6.bal ? (
          <At top={344} w={IW}>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: "6px 12px", opacity: c01((t - W6.bal) / 0.1) }}>
              <span style={{ fontFamily: SAT, fontWeight: 900, fontSize: 48, letterSpacing: "-0.04em" }}>{F.inside}</span>
              <span style={{ fontFamily: MONO, fontWeight: 500, fontSize: 15, color: MUTE }}>HYPE inside</span>
              <span style={{ fontFamily: MONO, fontWeight: 500, fontSize: 15, textDecoration: "underline", textUnderlineOffset: 3 }}>{F.vaultShort}</span>
            </div>
          </At>
        ) : null}
      </Card>
      <Card i={1} n="2" title="Where should it go?" text="Any Elysium address. Everything inside goes there." st={s2} o={swap} dy={(1 - swap) * 60}>
        <At top={156}>
          <Btn h={60} fs={19} ghost>
            Connect your wallet
          </Btn>
        </At>
        <At top={236} w={IW}>
          <Field ph="Address, 0x…" focus={t >= W6.toClick && t < W6.goClick ? 1 : 0} caret={t >= W6.toClick && t < W6.paste} t={t} fs={13.4}>
            {to}
          </Field>
        </At>
      </Card>
      <Card i={2} n="3" title="Sign and withdraw" text="Your key signs once. Your wallet only pays the gas." st={s3} o={swap} dy={(1 - swap) * 80}>
        <At top={192}>
          <Btn h={60} fs={19} disabled={t >= W6.goClick && t < W6.sent} press={pressAt(t, W6.goClick)} icon={<Icon name="arrow-up" size={22} />}>
            Withdraw everything
          </Btn>
        </At>
        <At top={276} w={IW}>
          {t >= W6.sent ? (
            <Out o={c01((t - W6.sent) / 0.08)}>
              <b style={{ fontWeight: 900 }}>
                {F.inside} HYPE sent to {F.short(F.you)}.
              </b>{" "}
              <Link>See it on the explorer ↗</Link>
            </Out>
          ) : null}
        </At>
      </Card>
      {dragging || (t >= W6.dropIn && t < W6.dropIn + 0.25) ? (
        <div style={{ position: "absolute", left: (dragging ? cur.x : P.wdDrop[0]) - 4 - 210, top: (dragging ? cur.y : P.wdDrop[1]) - 26 - 40, transform: `scale(${t >= W6.dropIn ? lerp(1, 0.4, eo(pr(t, W6.dropIn, 0.2))) : 1})`, transformOrigin: "210px 40px" }}>
          <Glass x={0} y={0} w={420} h={80} r={20} tint={0.5} o={t >= W6.dropIn ? 1 - pr(t, W6.dropIn + 0.04, 0.16) : 1}>
            <div style={{ position: "absolute", left: 18, top: 0, bottom: 0, display: "flex", alignItems: "center", gap: 12 }}>
              <Icon name="key" size={22} color="#fff" />
              <span style={{ fontFamily: MONO, fontWeight: 500, fontSize: 19 }}>{F.file}</span>
            </div>
          </Glass>
        </div>
      ) : null}
    </>
  );
};
// the open tab as it stands after the lock (all three steps done), before the withdraw tab is clicked
const OpenTabStatic: React.FC<{ t: number }> = ({ t }) => <OpenTab t={Math.max(t, E.lockOut + 0.5)} phase="save" />;

const wdCursor = (t: number) =>
  cursorAt(
    t,
    [
      [T_WD(0), 700, 700],
      [W6.tab, P.tabWd[0], P.tabWd[1]],
      [W6.tab + 0.35, 260, 760],
      [W6.dropIn, P.wdDrop[0], P.wdDrop[1]],
      [W6.toClick, P.wdTo[0], P.wdTo[1]],
      [W6.goClick, P.wdGo[0], P.wdGo[1]],
      [T_WD(6), 1600, 860],
    ],
    0.36,
  );

// the signature card: the real 840-byte signature from the demo key, to the named wallet
const SigCard: React.FC<{ t: number; x: number; y: number; o: number; to: string; ghost?: boolean; s?: number }> = ({ t, x, y, o, to, ghost, s = 1 }) => (
  <Glass x={x} y={y} w={1460} h={820} r={36} tint={ghost ? 0.5 : 0.36} o={o} s={s}>
    <div style={{ position: "absolute", left: 60, right: 60, top: 40, display: "flex", justifyContent: "space-between", alignItems: "baseline", fontFamily: MONO, fontWeight: 500 }}>
      <span style={{ fontSize: 36 }}>840-byte signature</span>
      <span style={{ fontSize: 34, color: ghost ? W : DIM }}>to {to}</span>
    </div>
    <div style={{ position: "absolute", left: (1460 - (40 * 30 - 4)) / 2, top: 120 }}>
      <SigGrid t={t} t0={ghost ? -10 : W6.sig} fill={0.5} cell={26} gap={4} />
    </div>
  </Glass>
);

const WdScene: React.FC<{ t: number }> = ({ t }) => {
  const cam = springCam(t, [
    [T_WD(0), 760, 520, 1.0],
    [W6.tab - 0.2, 600, 420, 1.35],
    [W6.tab + 0.35, 520, 560, 1.5],
    [W6.bal + 0.05, 430, 560, 1.9],
    [W6.toClick - 0.3, 990, 520, 1.75],
    [W6.goClick - 0.3, 1450, 470, 1.75],
    [W6.sig - 0.05, 960, 540, 1.0],
  ]);
  const cur = wdCursor(t);
  const sigOn = t >= W6.sig;
  const g = enter(t, W6.sig, 0.3);
  const copyP = eo(pr(t, W6.copy, 0.35));
  const toThem = t >= W6.copy + 0.2 ? scramble(F.short(F.them), t, W6.copy + 0.2, 0.03, 0.05, F.short(F.you)) : F.short(F.you);
  const [sx, sy] = shakes(t, [
    [W6.goClick, 10, 4],
    [W6.sig, 18, 6],
    [W6.copy, 22, 6],
  ]);
  const clicks = [W6.tab, W6.toClick, W6.goClick];
  return (
    <>
      <Back t={t} rows={0.07} rain={0.8} />
      <div style={{ ...camStyle(cam), transform: `translate(${sx}px, ${sy}px) ${camStyle(cam).transform}` }}>
        <Glow x={960} y={560} size={1700} o={0.13} />
        <Glow x={700} y={500} size={1000} o={0.2} />
        <Rings t={t} size={980} y={20} spin={0.5} opacity={0.75} />
        {!sigOn || t < W6.sig + 0.3 ? <WdTab t={t} /> : null}
        {sigOn ? (
          <>
            <Glow x={960} y={540} size={1600} o={0.2} />
            {t >= W6.copy ? <SigCard t={t} x={230 + copyP * 150} y={130 + copyP * 110} o={1} to={toThem} ghost s={1} /> : null}
            <SigCard t={t} x={230 - copyP * 120} y={130 + copyP * 40} o={g.o} s={lerp(1.08, 1, g.e)} to={F.short(F.you)} />
          </>
        ) : null}
        {clicks.map((c, i) => (
          <Ripple key={i} t={t} t0={c} x={[P.tabWd, P.wdTo, P.wdGo][i][0]} y={[P.tabWd, P.wdTo, P.wdGo][i][1]} dark={i === 2} />
        ))}
        {!sigOn ? <Cursor x={cur.x} y={cur.y} press={Math.max(...clicks.map((c) => pressAt(t, c)), t >= W6.tab + 0.35 && t < W6.dropIn ? 1 : 0)} s={1 / Math.sqrt(cam.z)} /> : null}
      </div>
      {t >= W6.copy ? (
        <Glass x={385} y={36} w={1150} h={96} r={999} tint={0.5} o={c01((t - W6.copy) / 0.08)}>
          <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center" }}>
            <SlamText t={t} a={W6.copy} size={44} weight={700} from={1.3} blur={6}>
              Someone copies it and swaps the address.
            </SlamText>
          </div>
        </Glass>
      ) : null}
    </>
  );
};

// "Rejected." over the forged copy; the beat drops out under it
const Rejected: React.FC<{ t: number }> = ({ t }) => {
  const a = W6.rej;
  const [sx, sy] = shakes(t, [[a, 44, 10]]);
  const s = 1 + 0.035 * pr(t, a, W6.back - a);
  const g = enter(t, a, 0.22);
  const k = Math.floor((t - a) * 30);
  const glitch = t - a < 0.14;
  return (
    <>
      <Back t={t} rows={0.05} rain={0.5} />
      <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px) scale(${s})` }}>
        <Glow x={960} y={540} size={1500} o={0.12} />
        <SigCard t={t} x={380} y={170} o={0.9} to={F.short(F.them)} ghost />
        <Glass x={250} y={290} w={1420} h={500} r={44} tint={0.62} o={g.o} s={lerp(1.15, 1, g.e)}>
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 40 }}>
            <div style={{ transform: glitch ? `translateX(${(rnd(`rj${k}`) - 0.5) * 60}px)` : undefined }}>
              <SlamText t={t} a={a} size={250} from={1.6} blur={10}>
                Rejected.
              </SlamText>
            </div>
            <div style={{ fontFamily: MONO, fontWeight: 500, fontSize: 36, color: DIM, opacity: c01((t - a - 0.22) / 0.06) }}>{F.log}</div>
          </div>
        </Glass>
      </AbsoluteFill>
    </>
  );
};

// the drop returns: the real one lands
const Payout: React.FC<{ t: number }> = ({ t }) => {
  const a = W6.back;
  const cam = springCam(t, [[a, 1460, 560, 2.05]]);
  const [sx, sy] = shakes(t, [[a, 40, 10]]);
  const flash = 1 - pr(t, a, 0.12);
  const lock = pr(t, a, 0.28);
  const solY = lerp(-420, 0, eo(pr(t, a + 0.3, 0.22)));
  return (
    <>
      <Back t={t} rows={0.07} rain={0.8} />
      <div style={{ ...camStyle(cam), transform: `translate(${sx}px, ${sy}px) ${camStyle(cam).transform}` }}>
        <Glow x={1500} y={520} size={1000} o={0.26} />
        <Rings t={t} size={620} x={1500 - 960} y={420 - 540} lock={lock} scale={lerp(1.7, 1, eo(lock))} spin={0.6} />
        <WdTab t={t} />
        {t >= a + 0.3 ? (
          <div style={{ position: "absolute", left: CX[2] + 30, top: CY + 276, transform: `translateY(${solY}px)` }}>
            <HypeMark size={58} />
          </div>
        ) : null}
      </div>
      {flash > 0 ? <AbsoluteFill style={{ background: "#fff", opacity: flash * 0.8 }} /> : null}
    </>
  );
};

// =====================================================================================
// 7. end card (b53.5-63)
// =====================================================================================
const End: React.FC<{ t: number }> = ({ t }) => {
  const a = bt(S.end);
  const push = 1 + 0.03 * cio(pr(t, a + 0.5, TOTAL - a));
  const [sx, sy] = shakes(t, [[a, 26, 7]]);
  const fall = eo(pr(t, a - 0.26, 0.3));
  const draw = co(pr(t, a + bt(0.7), 0.75));
  const urlA = a + bt(2.3);
  const url = typed(F.site, t, urlA, 0.055);
  const logos = eo(pr(t, a + bt(4), 0.3));
  const plate = enter(t, urlA - 0.2, 0.3);
  // mark (300) + gap 44 + wordmark (800) centred; both centred on y 400
  const MS = 300, WW = 800, GAP = 44;
  const L = (1920 - (MS + GAP + WW)) / 2;
  const wmH = (WW * WM_VB.h) / WM_VB.w;
  const wmTop = 400 - ((-46 - WM_VB.y) / WM_VB.h) * wmH;
  return (
    <>
      <Back t={t} rows={0.1} rain={0.85} />
      <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px) scale(${push})` }}>
        <Glow x={960} y={430} size={1500} o={0.14} />
        <GlassMark t={t} size={MS} x={L + MS / 2 - 960} y={400 - 540 + (1 - fall) * -900} rotX={(1 - fall) * 70} glint={pr(t, a + bt(1.5), 0.6)} />
        <div style={{ position: "absolute", left: L + MS + GAP, top: wmTop }}>
          <Wordmark width={WW} draw={draw} chrome={pr(t, a + bt(1.8), 0.4)} stroke={7} />
        </div>
        <Glass x={560} y={640} w={800} h={150} r={999} tint={0.32} o={plate.o} s={lerp(1.08, 1, plate.e)}>
          <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontFamily: MONO, fontWeight: 500, fontSize: 92, letterSpacing: "-0.02em", whiteSpace: "nowrap" }}>
            <div>
              {url}
              <span style={{ display: "inline-block", width: "0.55em", height: "0.85em", marginLeft: 8, verticalAlign: "-0.08em", background: "#fff", opacity: t < urlA ? 0 : Math.floor(t * 3.2) % 2 === 0 ? 1 : 0 }} />
            </div>
          </div>
        </Glass>
        <div style={{ position: "absolute", left: 0, right: 0, top: 860, display: "flex", justifyContent: "center", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20, transform: `scale(${logos})` }}>
            <Img src={img("x-white.svg")} style={{ height: 58, width: 57 }} />
            <span style={{ fontFamily: MONO, fontWeight: 500, fontSize: 40, color: "#cfcfcf" }}>{F.xHandle}</span>
          </div>
        </div>
      </AbsoluteFill>
    </>
  );
};

// =====================================================================================
// sound: [file, picture time (s), volume, peak offset in file (s)]. placed one frame after the picture.
// =====================================================================================
const GLITCH_PEAK = 0.121;
const CLICK = "k-click_003.wav";
const SFX: [string, number, number, number][] = [
  ["impact-a.wav", 0.02, 0.5, 0.005],
  ["whoosh-a.wav", bt(1.5), 0.4, 0.311],
  ["whoosh-b.wav", bt(3), 0.38, 0.355],
  ["impact-a.wav", bt(5.5), 0.5, 0.005],
  ["k-select_002.wav", bt(6.75), 0.4, 0.0],
  ["whoosh-long.wav", bt(8) - 0.05, 0.4, 0.664],
  // checker
  [CLICK, bt(S.check + 0.75), 0.55, 0.0],
  ["k-select_002.wav", bt(S.check + 1.2), 0.35, 0.0],
  [CLICK, bt(S.check + 2.5), 0.55, 0.0],
  ["k-pluck_002.wav", bt(S.check + 3.75), 0.42, 0.001],
  // make
  ["impact-a.wav", bt(S.make), 0.55, 0.005],
  [CLICK, E.makeClick, 0.55, 0.0],
  ["whoosh-long.wav", E.makeClick + 0.05, 0.36, 0.664],
  ["impact-b.wav", E.keySlam, 0.6, 0.008],
  ["k-pluck_002.wav", E.vaultShown, 0.35, 0.001],
  // save
  ["impact-a.wav", bt(S.save), 0.55, 0.005],
  [CLICK, E.dlClick, 0.55, 0.0],
  ["k-select_002.wav", E.saved, 0.35, 0.0],
  [CLICK, E.grab, 0.4, 0.0],
  ["k-drop_002.wav", E.dropIn, 0.45, 0.0],
  ["k-pluck_002.wav", E.matches, 0.4, 0.001],
  // lock
  ["impact-a.wav", bt(S.lock), 0.55, 0.005],
  [CLICK, E.connect, 0.55, 0.0],
  [CLICK, E.amtClick, 0.45, 0.0],
  [CLICK, E.lockClick, 0.55, 0.0],
  ["whoosh-a.wav", E.sheetIn, 0.34, 0.311],
  [CLICK, E.confirm, 0.55, 0.0],
  ["impact-b.wav", E.locked, 0.65, 0.008],
  ["k-pluck_002.wav", E.lockOut - 0.3, 0.35, 0.001],
  // withdraw
  [CLICK, W6.tab, 0.55, 0.0],
  ["k-drop_002.wav", W6.dropIn, 0.42, 0.0],
  [CLICK, W6.toClick, 0.45, 0.0],
  ["k-select_002.wav", W6.paste, 0.35, 0.0],
  [CLICK, W6.goClick, 0.55, 0.0],
  ["whoosh-b.wav", W6.sig, 0.36, 0.355],
  ["glitch.wav", W6.copy, 0.32, GLITCH_PEAK],
  ["riser.wav", W6.rej - 0.02, 0.42, 2.399],
  ["impact-a.wav", W6.rej, 0.7, 0.005],
  ["impact-b.wav", W6.back, 0.75, 0.008],
  ["k-drop_002.wav", W6.back + 0.5, 0.42, 0.0],
  // end
  ["impact-b.wav", bt(S.end), 0.55, 0.008],
  ["whoosh-long.wav", bt(S.end) + bt(0.9), 0.3, 0.664],
  ["k-pluck_002.wav", bt(S.end) + bt(4), 0.35, 0.001],
];

export const Trailer: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const b = t / B;
  const scene =
    b < S.check ? <Rumor t={t} /> :
    b < S.make ? <Checker t={t} /> :
    b < S.make + 1.5 ? <Title t={t} a={bt(S.make)} n="1">Make your key.</Title> :
    b < S.save ? <MakeScene t={t} /> :
    b < S.save + 1.5 ? <Title t={t} a={bt(S.save)} n="2">Back it up.</Title> :
    b < S.lock ? <SaveScene t={t} /> :
    b < S.lock + 1.5 ? <Title t={t} a={bt(S.lock)} n="3" size={200}>Lock your HYPE.</Title> :
    b < S.wd ? <LockScene t={t} /> :
    b < S.rej ? <WdScene t={t} /> :
    b < S.back ? <Rejected t={t} /> :
    b < S.end ? <Payout t={t} /> :
    <End t={t} />;
  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden", fontVariantLigatures: "none", WebkitFontSmoothing: "antialiased" }}>
      {scene}
      <Audio src={staticFile("music/bed.wav")} volume={0.42} />
      {SFX.map(([file, at, vol, peak], i) => {
        const start = at + 1 / FPS - peak;
        const from = Math.max(0, Math.round(start * FPS));
        const trimBefore = Math.max(0, Math.round(-start * FPS));
        return (
          <Sequence key={i} from={from} durationInFrames={3 * FPS} layout="none">
            <Audio src={staticFile(`sfx/${file}`)} trimBefore={trimBefore} volume={vol * 0.8} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
