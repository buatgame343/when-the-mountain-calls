// Tiny static server for local play and screenshot renders.
//
// Run with Node 22, standard library only:  node serve.ts [port]
// Serves this entry directory on 127.0.0.1 so game/index.html can be
// opened (and screenshotted) exactly as the static files ship.
// The game itself makes no network requests; this server is only a
// convenience for the author's machine and is not part of game/.

import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const port = Number(process.argv[2] ?? 8123);

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".md": "text/plain; charset=utf-8",
};

const server = createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://127.0.0.1");
  let path = decodeURIComponent(url.pathname);
  if (path === "/") path = "/game/index.html";

  // Keep every request inside the entry directory.
  const file = resolve(join(root, normalize(path)));
  if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    res.end("not found: " + path + "\n");
    return;
  }

  res.writeHead(200, {
    "content-type": TYPES[extname(file).toLowerCase()] ?? "application/octet-stream",
    "cache-control": "no-store",
  });
  res.end(readFileSync(file));
});

server.listen(port, "127.0.0.1", () => {
  console.log("serving " + root + " at http://127.0.0.1:" + port + "/game/index.html");
});
