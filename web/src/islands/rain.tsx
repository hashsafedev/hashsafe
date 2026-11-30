import TerminalRain from "@rb/terminal-rain";
import { narrow } from "./narrow";
export default (paused: boolean) => (
  <TerminalRain
    colors={["#ffffff", "#5c5c5c"]} backgroundColor="#000000"
    glyphs="0123456789abcdef" fontFamily="JetBrains Mono" glyphSize={narrow() ? 13 : 15}
    density={narrow() ? 0.45 : 0.6} trail={0.82} speed={0.55} glow={0.35} intensity={0.7}
    interactive={!narrow()} paused={paused}
  />
);
