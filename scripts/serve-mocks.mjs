// Tiny static server for design/mocks (port 4300). Used by .claude/launch.json.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
const root = resolve(process.argv[2] ?? "design/mocks");
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".json": "application/json" };
createServer(async (req, res) => {
  try {
    let p = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname));
    let f = join(root, p);
    if (!f.startsWith(root)) throw 0;
    if ((await stat(f)).isDirectory()) f = join(f, "index.html");
    res.writeHead(200, { "content-type": types[extname(f)] ?? "application/octet-stream", "cache-control": "no-store" });
    res.end(await readFile(f));
  } catch { res.writeHead(404).end("Not found"); }
}).listen(Number(process.argv[3] ?? 4300), "127.0.0.1");
