import React from "react";
import { Composition } from "remotion";
import { Trailer, TOTAL_FRAMES } from "./Trailer";
import { FPS } from "./kit";

export const Root: React.FC = () => (
  <>
    <Composition id="Trailer" component={Trailer} durationInFrames={TOTAL_FRAMES} fps={FPS} width={1920} height={1080} />
  </>
);
