// webgl islands over a css base that already moves. each island mounts when its host comes near the
// viewport, pauses when it leaves the screen, unmounts when it is far away (keeps webgl contexts low),
// and fades in (.on on the host) a few frames after its canvas appears. reduced motion: nothing mounts.
// greys only: every host also has filter:grayscale(1).
import { createRoot, type Root } from "react-dom/client";
import { useEffect, useState, type ReactElement } from "react";
import "./islands.css";

// one chunk per island: a page only downloads the pieces it actually shows
type Render = (paused: boolean) => ReactElement;
const loaders: Record<string, () => Promise<{ default: Render }>> = {
  orbit: () => import("./orbit"),
  tides: () => import("./tides"),
  rain: () => import("./rain"),
  waves: () => import("./waves"),
};

function Island({ host, name, render }: { host: HTMLElement; name: string; render: Render }) {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setPaused(!e.isIntersecting));
    io.observe(host);
    let n = 0, raf = 0;
    const tick = () => {
      if (host.querySelector("canvas") && ++n > 8) {
        host.classList.add("on");
        document.documentElement.dataset[`island${name[0].toUpperCase()}${name.slice(1)}`] = "ready";
      } else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { io.disconnect(); cancelAnimationFrame(raf); host.classList.remove("on"); };
  }, []);
  return render(paused);
}

if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  document.querySelectorAll<HTMLElement>("[data-island]").forEach((host) => {
    const name = host.dataset.island!;
    const load = loaders[name];
    if (!load) return;
    let root: Root | null = null, want = false;
    const io = new IntersectionObserver(([e]) => {
      want = e.isIntersecting;
      if (want && !root) {
        load().then(({ default: render }) => {
          if (!want || root) return;
          const mountPoint = document.createElement("div");
          mountPoint.className = "island-root";
          host.appendChild(mountPoint);
          root = createRoot(mountPoint);
          root.render(<Island host={host} name={name} render={render} />);
        });
      } else if (!want && root) {
        root.unmount(); root = null;
        host.querySelector(".island-root")?.remove();
      }
    }, { rootMargin: "50% 0px" });
    io.observe(host);
  });
}
