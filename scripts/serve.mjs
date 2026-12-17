// dist/ papkasini mahalliy serverda ochish: node scripts/serve.mjs [port]
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const dist = path.join(path.dirname(path.dirname(fileURLToPath(import.meta.url))), "dist");
const port = Number(process.argv[2] || process.env.PORT || 5173);
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".webmanifest": "application/manifest+json", ".png": "image/png",
  ".svg": "image/svg+xml", ".woff2": "font/woff2", ".woff": "font/woff", ".map": "application/json", ".ico": "image/x-icon"
};

createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url || "/", "http://x").pathname);
    if (p.endsWith("/")) p += "index.html";
    const file = path.join(dist, path.normalize(p).replace(/^([/\\])+/, ""));
    if (!file.startsWith(dist)) { res.writeHead(403).end(); return; }
    if (!(await stat(file)).isFile()) throw new Error("not file");
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-cache" });
    res.end(await readFile(file));
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Topilmadi");
  }
}).listen(port, "127.0.0.1", () => console.log(`Server: http://localhost:${port}/  (admin: http://localhost:${port}/admin.html)`));
