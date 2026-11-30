import DottedWaves from "@rb/dotted-waves";
export default (paused: boolean) => (
  <DottedWaves colors={["#ffffff", "#4a4a4a"]} backgroundColor="#000000" speed={0.5} paused={paused} />
);
