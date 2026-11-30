// local preview: serves web/site and runs netlify/functions/*.mjs for /api/<name>. node dev.mjs [port]
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const SITE = join(here, "site"), FN = join(here, "netlify", "functions");
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".ico": "image/x-icon" };
const port = Number(process.argv[2] || 8831);

createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${port}`);
  try {
    const api = url.pathname.match(/^\/api\/([\w-]+)$/);
    if (api) {
      const mod = await import(pathToFileURL(join(FN, api[1] + ".mjs")).href + "?t=" + Date.now());
      const body = ["GET", "HEAD"].includes(req.method) ? undefined : await new Promise((ok) => { const c = []; req.on("data", (d) => c.push(d)); req.on("end", () => ok(Buffer.concat(c))); });
      const r = await mod.default(new Request(url, { method: req.method, headers: req.headers, body }));
      res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer())); return;
    }
    let p = normalize(join(SITE, decodeURIComponent(url.pathname)));
    if (!p.startsWith(SITE)) throw 0;
    if ((await stat(p).catch(() => null))?.isDirectory()) p = join(p, "index.html");
    const buf = await readFile(p);
    res.writeHead(200, { "content-type": TYPES[extname(p)] || "application/octet-stream" });
    res.end(buf);
  } catch {
    if (!res.headersSent) { res.writeHead(404, { "content-type": "text/plain" }); res.end("not found"); }
  }
}).listen(port, "127.0.0.1", () => console.log("hashsafe dev on http://127.0.0.1:" + port));
