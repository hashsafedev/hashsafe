// the site's own font files, loaded once before any frame renders
import { continueRender, delayRender, staticFile } from "remotion";
import { MONO, SAT } from "./kit";
if (typeof document !== "undefined" && !(window as any).__hsFonts) {
  (window as any).__hsFonts = true;
  const h = delayRender("fonts");
  const faces: [string, string, string][] = [
    [SAT, "Satoshi-900.woff2", "900"],
    [SAT, "Satoshi-700.woff2", "700"],
    [SAT, "Satoshi-500.woff2", "500"],
    [MONO, "JetBrainsMono-500.woff2", "500"],
    ["Inter", "Inter-500.woff2", "500"],
    ["Inter", "Inter-600.woff2", "600"],
  ];
  Promise.all(
    faces.map(([fam, file, w]) =>
      new FontFace(fam, `url(${staticFile(`fonts/${file}`)}) format('woff2')`, { weight: w }).load().then((f) => {
        (document.fonts as any).add(f);
      }),
    ),
  ).then(() => continueRender(h));
}
export {};
