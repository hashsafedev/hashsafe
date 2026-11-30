import { useEffect, useRef } from "react";
import ChromeOrbit, { type ChromeOrbitHandle } from "@rb/chrome-orbit";
import { narrow } from "./narrow";

function Orbit({ paused }: { paused: boolean }) {
  const ref = useRef<ChromeOrbitHandle>(null);
  useEffect(() => {
    // the checker and the app close the vault: the rings align (locked), then let go
    const lock = () => ref.current?.align();
    const free = () => ref.current?.release();
    addEventListener("hashsafe:lock", lock);
    addEventListener("hashsafe:free", free);
    return () => { removeEventListener("hashsafe:lock", lock); removeEventListener("hashsafe:free", free); };
  }, []);
  return (
    <ChromeOrbit
      ref={ref}
      colors={["#f2f2f2", "#6a6a6a"]} studio="dark"
      rings={4} size={narrow() ? 0.92 : 0.98} spacing={0.12} bandWidth={0.1} bandThickness={0.035}
      roughness={0.18} iridescence={0} speed={0.55} tilt={0.35} lightDrift={0.6}
      interactive parallax={0.4} clickAlign alignHold={2.4} intro={false} paused={paused}
      quality={narrow() ? 0.8 : 1}
    />
  );
}
export default (paused: boolean) => <Orbit paused={paused} />;
