import ConcentricTides from "@rb/concentric-tides";
import { narrow } from "./narrow";
export default (paused: boolean) => (
  <ConcentricTides
    colors={["#ffffff", "#7a7a7a"]} backgroundColor="#000000"
    lineCount={narrow() ? 28 : 44} thickness={1} glow={0.5} intensity={0.75} speed={0.5} breathe={0.4}
    hueShift={0} colorCycle={0} interactive={!narrow()} paused={paused} quality={narrow() ? 0.7 : 0.9}
  />
);
