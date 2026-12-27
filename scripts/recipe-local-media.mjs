import { createReadStream, existsSync, readdirSync, statSync } from "node:fs";
import { extname, resolve, sep } from "node:path";

const MIME_TYPES = {
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg"
};

const EXT_PRIORITY = [".mp4", ".webm", ".gif", ".webp", ".png", ".jpg", ".jpeg"];

function scanLocalMedia(root) {
  if (!existsSync(root)) return {};
  const map = {};
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const ext = extname(entry.name).toLowerCase();
    if (!MIME_TYPES[ext]) continue;
    const id = entry.name.slice(0, -ext.length);
    if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(id)) continue;
    const current = map[id];
    const rank = EXT_PRIORITY.indexOf(ext);
    if (!current || rank < current.rank) {
      map[id] = {
        rank,
        fileName: entry.name,
        kind: ext === ".mp4" || ext === ".webm" ? "video" : "image",
        url: `/__recipe-media__/${encodeURIComponent(entry.name)}`
      };
    }
  }
  return Object.fromEntries(
    Object.entries(map).map(([id, { fileName, kind, url }]) => [id, { fileName, kind, url }])
  );
}

// 本机灵感动图/无声视频仅通过 .local-cache/recipe-media/ 在本机预览提供，不随 Git 或组件包分发。
export function recipeLocalMedia() {
  const root = resolve(".local-cache/recipe-media");

  return {
    name: "recipe-local-media",
    configureServer(server) {
      server.middlewares.use("/__recipe-media__", (request, response) => {
        const local = ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(request.socket.remoteAddress);
        if (!local) {
          response.writeHead(404);
          response.end();
          return;
        }

        const pathname = decodeURIComponent((request.url || "").split("?")[0]);
        if (pathname === "/index.json") {
          const payload = JSON.stringify(scanLocalMedia(root));
          response.setHeader("Content-Type", "application/json; charset=utf-8");
          response.setHeader("Cache-Control", "no-store");
          response.end(payload);
          return;
        }

        const target = resolve(root, "." + pathname);
        const ext = extname(target).toLowerCase();
        if (
          !target.startsWith(root + sep) ||
          !/^\/[a-z0-9][a-z0-9.-]*\.(?:mp4|webm|gif|webp|png|jpg|jpeg)$/i.test(pathname) ||
          !MIME_TYPES[ext] ||
          !existsSync(target)
        ) {
          response.writeHead(404);
          response.end();
          return;
        }

        const stats = statSync(target);
        const total = stats.size;
        const mime = MIME_TYPES[ext];
        response.setHeader("Content-Type", mime);
        response.setHeader("Accept-Ranges", "bytes");
        response.setHeader("Cache-Control", "no-store");

        const range = request.headers.range;
        if (range) {
          const match = /^bytes=(\d*)-(\d*)$/.exec(range);
          if (!match) {
            response.writeHead(416, { "Content-Range": `bytes */${total}` });
            response.end();
            return;
          }
          const start = match[1] ? Number(match[1]) : 0;
          const end = match[2] ? Math.min(total - 1, Number(match[2])) : total - 1;
          if (start >= total || start > end) {
            response.writeHead(416, { "Content-Range": `bytes */${total}` });
            response.end();
            return;
          }
          response.writeHead(206, {
            "Content-Range": `bytes ${start}-${end}/${total}`,
            "Content-Length": String(end - start + 1)
          });
          createReadStream(target, { start, end }).pipe(response);
          return;
        }

        response.writeHead(200, { "Content-Length": String(total) });
        createReadStream(target).pipe(response);
      });
    }
  };
}
