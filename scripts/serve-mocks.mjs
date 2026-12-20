// Tiny static server for design/mocks (port 4300). Used by .claude/launch.json.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
const root = resolve(process.argv[2] ?? "design/mocks");
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".json": "application/json", ".mp4": "video/mp4" };
createServer(async (req, res) => {
  try {
    let p = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname));
    let f = join(root, p);
    if (!f.startsWith(root)) throw 0;
    if ((await stat(f)).isDirectory()) f = join(f, "index.html");
    const body = await readFile(f);
    const head = { "content-type": types[extname(f)] ?? "application/octet-stream", "cache-control": "no-store", "accept-ranges": "bytes" };
    // Byte ranges, so Safari will play the hero videos.
    const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range ?? "");
    if (m) {
      const start = m[1] ? +m[1] : body.length - +m[2], end = m[1] && m[2] ? Math.min(+m[2], body.length - 1) : body.length - 1;
      res.writeHead(206, { ...head, "content-range": `bytes ${start}-${end}/${body.length}`, "content-length": end - start + 1 });
      return res.end(body.subarray(start, end + 1));
    }
    res.writeHead(200, { ...head, "content-length": body.length });
    res.end(body);
  } catch { res.writeHead(404).end("Not found"); }
}).listen(Number(process.argv[3] ?? 4300), "127.0.0.1");
