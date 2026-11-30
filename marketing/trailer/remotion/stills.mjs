// bundle once, render stills at given seconds: node stills.mjs out/dir 0.1 1.2 ...
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
import fs from "node:fs";
const [, , outDir, ...times] = process.argv;
fs.mkdirSync(outDir, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const composition = await selectComposition({ serveUrl, id: process.env.COMP || "Trailer" });
for (const s of times) {
  const frame = Math.min(composition.durationInFrames - 1, Math.round(parseFloat(s) * composition.fps));
  const out = path.join(outDir, `f${String(frame).padStart(4, "0")}.jpg`);
  await renderStill({ composition, serveUrl, frame, output: out, imageFormat: "jpeg", jpegQuality: 85, scale: parseFloat(process.env.SCALE || "0.5") });
  process.stdout.write(".");
}
console.log(" done");
